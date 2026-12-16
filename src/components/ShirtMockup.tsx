import { useEffect, useRef, useState } from 'react';
import type { ShirtColor } from '../data';
import type { PlacementId } from '../data';
import { PRINT_ZONES } from '../data';

export const VB_W = 400;
export const VB_H = 440;

// Torso rectangle in viewBox units (used for the clip path)
const TORSO = { x: 104, y: 60, w: 192, h: 360 };

interface ShirtMockupProps {
  color: ShirtColor;
  view: 'Frente' | 'Espalda';
  placement: PlacementId;
  scale: number; // 15..100
  rotation?: number; // degrees, -45..45
  offsetX?: number; // -1..1 fraction of zone width
  offsetY?: number; // -1..1 fraction of zone height
  text: string;
  font: string;
  ink: string;
  image?: string | null;
  showGuides: boolean;
  onImagePointerDown?: (e: React.PointerEvent) => void;
  onTextPointerDown?: (e: React.PointerEvent) => void;
  onPointerMove?: (e: React.PointerEvent) => void;
  onPointerUp?: (e: React.PointerEvent) => void;
}

function zoneRect(id: PlacementId) {
  const z = PRINT_ZONES[id];
  return {
    x: z.x * VB_W,
    y: z.y * VB_H,
    w: z.w * VB_W,
    h: z.h * VB_H,
  };
}

/**
 * T-shirt silhouette with the DTF design rendered INSIDE the same SVG so the
 * design and the garment always share one coordinate system.
 */
export default function ShirtMockup({
  color,
  view,
  placement,
  scale,
  rotation = 0,
  offsetX = 0,
  offsetY = 0,
  text,
  font,
  ink,
  image,
  showGuides,
  onImagePointerDown,
  onTextPointerDown,
  onPointerMove,
  onPointerUp,
}: ShirtMockupProps) {
  const fill = color.hex;
  const seam = color.dark ? 'rgba(255,255,255,0.18)' : 'rgba(0,0,0,0.14)';
  const edge = color.dark ? 'rgba(0,0,0,0.35)' : 'rgba(0,0,0,0.16)';
  const collar = color.dark ? 'rgba(0,0,0,0.30)' : 'rgba(0,0,0,0.20)';

  const bodyPath = [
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
    view === 'Frente'
      ? 'C 232 52, 168 52, 158 24'
      : 'C 228 34, 172 34, 158 24',
    'Z',
  ].join(' ');

  const zone = zoneRect(placement);
  const cx = zone.x + zone.w / 2;
  const cy = zone.y + zone.h / 2;

  // Design box: scale fraction of the zone, capped to the zone itself,
  // centered on the zone center + the user's drag offset.
  const s = scale / 100;
  const boxW = zone.w * s;
  const boxH = zone.h * s;
  const ccx = cx + (offsetX * zone.w) / 2;
  const ccy = cy + (offsetY * zone.h) / 2;
  const boxX = ccx - boxW / 2;
  const boxY = ccy - boxH / 2;

  // For image + text together: image ~70% height on top, text ~30% below
  const hasImage = Boolean(image);
  const hasText = text.trim().length > 0;
  const imgH = hasImage && hasText ? boxH * 0.7 : boxH;
  const textH = hasImage && hasText ? boxH * 0.3 : 0;
  const textY = boxY + imgH;

  const textRef = useRef<SVGTextElement>(null);
  const [textMetrics, setTextMetrics] = useState({ width: 0, height: 0 });

  useEffect(() => {
    if (textRef.current) {
      try {
        const bbox = textRef.current.getBBox();
        setTextMetrics({ width: bbox.width, height: bbox.height });
      } catch {
        // getBBox can fail if the element is not rendered
      }
    }
  }, [text, font, scale, boxW, imgH]);

  // Shrink font until the text fits inside the design box
  const fits = textMetrics.width > 0 && textMetrics.width <= boxW * 0.98 && textMetrics.height <= boxH * 0.98;
  const fontRatio = fits || textMetrics.width === 0 ? 1 : Math.min((boxW * 0.98) / textMetrics.width, (boxH * 0.98) / textMetrics.height);

  const maxFontSize = 44;
  const baseFontSize = Math.min(maxFontSize, imgH * 0.4, textH > 0 ? textH * 0.8 : boxH * 0.4);
  const fontSize = baseFontSize * (fits ? 1 : Math.max(0.05, fontRatio));

  const grabStyle = { cursor: 'grab' } as const;

  return (
    <div className="relative mx-auto w-full max-w-sm" style={{ aspectRatio: `${VB_W} / ${VB_H}`, containerType: 'inline-size' }}>
      <svg
        viewBox={`0 0 ${VB_W} ${VB_H}`}
        className="absolute inset-0 w-full h-full transition-colors duration-300 touch-none"
        role="img"
        aria-label={`Camiseta color ${color.name}, vista ${view}`}
        style={{ filter: 'drop-shadow(0 14px 22px rgba(44,36,30,0.22))' }}
        onPointerMove={onPointerMove}
        onPointerUp={onPointerUp}
        onPointerLeave={onPointerUp}
      >
        <defs>
          <linearGradient id="shirtShade" x1="0" y1="0" x2="1" y2="0">
            <stop offset="0" stopColor="rgba(0,0,0,0.10)" />
            <stop offset="0.18" stopColor="rgba(0,0,0,0)" />
            <stop offset="0.82" stopColor="rgba(0,0,0,0)" />
            <stop offset="1" stopColor="rgba(0,0,0,0.12)" />
          </linearGradient>
          <clipPath id="torso-clip">
            <rect x={TORSO.x} y={TORSO.y} width={TORSO.w} height={TORSO.h} />
          </clipPath>
        </defs>

        <path d={bodyPath} fill={fill} stroke={edge} strokeWidth="3" strokeLinejoin="round" />
        <path d={bodyPath} fill="url(#shirtShade)" />

        {/* collar ribbing */}
        <path
          d={
            view === 'Frente'
              ? 'M158 24 C 168 52, 232 52, 242 24'
              : 'M158 24 C 172 34, 228 34, 242 24'
          }
          fill="none"
          stroke={collar}
          strokeWidth="9"
          strokeLinecap="round"
        />
        {view === 'Espalda' && (
          <path
            d="M118 62 C 160 74, 240 74, 282 62"
            fill="none"
            stroke={seam}
            strokeWidth="3"
            strokeLinecap="round"
          />
        )}

        {/* sleeve seams */}
        <path d="M104 170 C 98 130, 100 88, 112 40" fill="none" stroke={seam} strokeWidth="3" />
        <path d="M296 170 C 302 130, 300 88, 288 40" fill="none" stroke={seam} strokeWidth="3" />

        {/* hem stitching */}
        <path d="M108 408 L292 408" fill="none" stroke={seam} strokeWidth="2.5" />

        {/* DTF design, clipped to the torso */}
        <g clipPath="url(#torso-clip)">
          {showGuides && (
            <rect
              x={zone.x}
              y={zone.y}
              width={zone.w}
              height={zone.h}
              fill="none"
              stroke="rgba(232,93,4,0.55)"
              strokeWidth="1.5"
              strokeDasharray="5 4"
            />
          )}
          <g transform={rotation ? `rotate(${rotation} ${ccx} ${ccy})` : undefined}>
            {hasImage && (
              <image
                href={image ?? undefined}
                x={boxX}
                y={boxY}
                width={boxW}
                height={imgH}
                preserveAspectRatio="xMidYMid meet"
                style={grabStyle}
                onPointerDown={onImagePointerDown}
              />
            )}
            {hasText && (
              <text
                ref={textRef}
                x={ccx}
                y={hasImage ? textY + textH / 2 : ccy}
                textAnchor="middle"
                dominantBaseline="central"
                style={{
                  fontFamily: font,
                  fill: ink,
                  fontSize,
                  fontWeight: 700,
                  whiteSpace: 'pre',
                  cursor: onTextPointerDown ? 'grab' : undefined,
                }}
                onPointerDown={onTextPointerDown}
              >
                {text}
              </text>
            )}
          </g>
        </g>
      </svg>
    </div>
  );
}
