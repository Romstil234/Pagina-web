import type { DesignSideState } from './Customizer';
import { PRINT_ZONES } from '../data';

export { VB_W, VB_H } from './ShirtMockup';

const TORSO = { x: 104, y: 60, w: 192, h: 360 };
const FRONT = PRINT_ZONES['pecho-central'];
const BACK = PRINT_ZONES['espalda-completa'];

const VB_W = 400;
const VB_H = 440;

const bodyPath = (back: boolean) =>
  [
    'M158 24',
    'L112 36',
    'C 88 44, 70 58, 58 78',
    'L26 152',
    'C 24 158, 26 164, 32 167',
    'L84 188',
    'C 90 190, 96 188, 99 182',
    'L104 170',
    'L104 414',
    'C 104 418, 106 420, 110 420',
    'L290 420',
    'C 294 420, 296 418, 296 414',
    'L296 170',
    'L301 182',
    'C 304 188, 310 190, 316 188',
    'L368 167',
    'C 374 164, 376 158, 374 152',
    'L342 78',
    'C 330 58, 312 44, 288 36',
    'L242 24',
    back ? 'C 228 34, 172 34, 158 24' : 'C 232 52, 168 52, 158 24',
    'Z',
  ].join(' ');

interface SideVisual {
  image: string | null;
  text: string;
  font: string;
  ink: string;
  scale: number;
  rotation: number;
  offsetX: number;
  offsetY: number;
  zone: typeof FRONT;
}

function sideSvg(side: SideVisual): string {
  const z = side.zone;
  const zx = z.x * VB_W;
  const zy = z.y * VB_H;
  const zw = z.w * VB_W;
  const zh = z.h * VB_H;
  const s = side.scale / 100;
  const boxW = zw * s;
  const boxH = zh * s;
  const ccx = zx + zw / 2 + (side.offsetX * zw) / 2;
  const ccy = zy + zh / 2 + (side.offsetY * zh) / 2;
  const boxX = ccx - boxW / 2;
  const boxY = ccy - boxH / 2;
  const hasImage = Boolean(side.image);
  const hasText = side.text.trim().length > 0;
  const imgH = hasImage && hasText ? boxH * 0.7 : boxH;
  const textH = hasImage && hasText ? boxH * 0.3 : 0;
  const textY = boxY + imgH;
  const maxFontSize = 44;
  const baseFontSize = Math.min(maxFontSize, imgH * 0.4, textH > 0 ? textH * 0.8 : boxH * 0.4);

  // In the exported snapshot we can't measure text with getBBox, so approximate
  // the character width and shrink the same way the live mockup does.
  const approxCharW = baseFontSize * 0.62;
  const approxW = side.text.length * approxCharW;
  const ratio = hasText && approxW > boxW * 0.98 ? (boxW * 0.98) / approxW : 1;
  const fontSize = Math.max(6, baseFontSize * ratio);

  const img = hasImage
    ? `<image href="${side.image}" x="${boxX}" y="${boxY}" width="${boxW}" height="${imgH}" preserveAspectRatio="xMidYMid meet"/>`
    : '';
  const txt = hasText
    ? `<text x="${ccx}" y="${hasImage ? textY + textH / 2 : ccy}" textAnchor="middle" dominantBaseline="central" fontFamily="${side.font.replace(/"/g, "'")}" fill="${side.ink}" fontSize="${fontSize}" fontWeight="700">${side.text.replace(/&/g, '&amp;').replace(/</g, '&lt;')}</text>`
    : '';
  const rot = side.rotation ? ` transform="rotate(${side.rotation} ${ccx} ${ccy})"` : '';
  return `<g clipPath="url(#torso-clip)"><g${rot}>${img}${txt}</g></g>`;
}

function shirtSvg(baseHex: string, front: SideVisual, back: SideVisual | null): string {
  const collar = 'rgba(0,0,0,0.20)';
  const seam = 'rgba(0,0,0,0.14)';
  const edge = 'rgba(0,0,0,0.16)';
  const backPart = back
    ? `<g transform="translate(430 0)">${shirtHalf(baseHex, true, back)}</g>`
    : '';
  return `<svg xmlns="http://www.w3.org/2000/svg" viewBox="0 0 ${back ? 860 : VB_W} ${VB_H}">
  <defs><clipPath id="torso-clip"><rect x="${TORSO.x}" y="${TORSO.y}" width="${TORSO.w}" height="${TORSO.h}"/></clipPath></defs>
  ${shirtHalf(baseHex, false, front)}
  ${backPart}
</svg>`;
}

function shirtHalf(baseHex: string, isBack: boolean, side: SideVisual): string {
  const collarPath = isBack
    ? 'M158 24 C 172 34, 228 34, 242 24'
    : 'M158 24 C 168 52, 232 52, 242 24';
  return `<path d="${bodyPath(isBack)}" fill="${baseHex}" stroke="${edge}" strokeWidth="3" strokeLinejoin="round"/>
  <path d="${bodyPath(isBack)}" fill="url(#shirtShade)"/>
  <path d="${collarPath}" fill="none" stroke="${collar}" strokeWidth="9" strokeLinecap="round"/>
  ${isBack ? `<path d="M118 62 C 160 74, 240 74, 282 62" fill="none" stroke="${seam}" strokeWidth="3" strokeLinecap="round"/>` : ''}
  <path d="M104 170 C 98 130, 100 88, 112 40" fill="none" stroke="${seam}" strokeWidth="3"/>
  <path d="M296 170 C 302 130, 300 88, 288 40" fill="none" stroke="${seam}" strokeWidth="3"/>
  <path d="M108 408 L292 408" fill="none" stroke="${seam}" strokeWidth="2.5"/>
  ${sideSvg(side)}`;
}

/** Renders the customized shirt (front + back when both are used) to a PNG data URL. */
export async function renderShirtToDataUrl(opts: {
  baseHex: string;
  sides: { front: DesignSideState; back: DesignSideState };
}): Promise<string> {
  const { baseHex, sides } = opts;
  const frontUsed = sides.front.image != null || sides.front.text.trim().length > 0;
  const backUsed = sides.back.image != null || sides.back.text.trim().length > 0;

  const front: SideVisual = { ...sides.front, zone: FRONT };
  const back = backUsed ? { ...sides.back, zone: BACK } : null;
  const svg = shirtSvg(baseHex, front, back);

  const scale = 2;
  const width = (backUsed ? 860 : VB_W) * scale;
  const height = VB_H * scale;

  const img = new Image();
  const blob = new Blob([svg], { type: 'image/svg+xml' });
  const url = URL.createObjectURL(blob);

  try {
    await new Promise<void>((resolve, reject) => {
      img.onload = () => resolve();
      img.onerror = () => reject(new Error('svg load failed'));
      img.src = url;
    });
    const canvas = document.createElement('canvas');
    canvas.width = width;
    canvas.height = height;
    const ctx = canvas.getContext('2d');
    if (!ctx) throw new Error('no ctx');
    ctx.drawImage(img, 0, 0, width, height);
    return canvas.toDataURL('image/png');
  } catch {
    // Fallback: if the canvas path fails (e.g. tainted by a data-URL image), show the front only.
    return frontUsed ? (sides.front.image ?? '') : '';
  } finally {
    URL.revokeObjectURL(url);
  }
}
