export type Size = 'S' | 'M' | 'L' | 'XL';
export type CategoryName = 'Urbano' | 'Minimalista' | 'Anime / Geek' | 'Retro' | 'Personalizables';
export type Currency = 'COP' | 'USD';

export interface ShirtColor {
  id: string;
  name: string;
  hex: string;
}

export interface Product {
  id: string;
  name: string;
  category: CategoryName;
  price: number; // COP
  tag?: string;
  image: string;
  colors: string[]; // color names, ordered; first one is the default selection
  size: string; // small size hint for tag
  sizes: Size[];
  rating: number;
  reviews: number;
  available: boolean;
  promoPrice?: number | null;
}

/** What the homepage top section shows: default design, a featured product, or a promo banner. */
export type HeroConfig =
  | { mode: 'default' }
  | { mode: 'producto'; productId: string }
  | { mode: 'promocion'; image: string; title: string; text: string };

export interface CartItem {
  key: string;
  name: string;
  detail: string;
  price: number; // COP
  qty: number;
  image?: string;
  preview?: string; // rendered snapshot of the customized design (data URL)
  mockup?: { base: string; image?: string; text: string; font: string; ink: string };
}

// Print zones as fractions of the shirt SVG viewBox (400 x 440).
// The design is rendered inside the SVG itself, centered on each zone.
export type PlacementId = 'pecho-central' | 'bolsillo' | 'espalda-completa';

export interface PrintZone {
  id: PlacementId;
  label: string;
  view: 'Frente' | 'Espalda';
  factor: number;
  x: number; // fraction of viewBox width
  y: number; // fraction of viewBox height
  w: number; // fraction of viewBox width
  h: number; // fraction of viewBox height
}

export const PRINT_ZONES: Record<PlacementId, PrintZone> = {
  'pecho-central': { id: 'pecho-central', label: 'Pecho Central', view: 'Frente', factor: 1, x: 0.32, y: 0.26, w: 0.36, h: 0.40 },
  'bolsillo': { id: 'bolsillo', label: 'Bolsillo Izquierdo', view: 'Frente', factor: 0.6, x: 0.56, y: 0.27, w: 0.14, h: 0.14 },
  'espalda-completa': { id: 'espalda-completa', label: 'Espalda Completa', view: 'Espalda', factor: 1.35, x: 0.29, y: 0.22, w: 0.42, h: 0.52 },
};

export const PLACEMENT_ORDER: PlacementId[] = ['pecho-central', 'bolsillo', 'espalda-completa'];

export const DTF_FONTS = [
  { id: 'display', label: 'Fraunces', css: '"Fraunces", serif' },
  { id: 'body', label: 'Outfit', css: '"Outfit", sans-serif' },
  { id: 'mono', label: 'Mono', css: '"Courier New", monospace' },
];

export const INK_COLORS = ['#2C241E', '#E85D04', '#F48C06', '#F5F2EA', '#6B705C', '#7A5637'];

export const ALL_SIZES: Size[] = ['S', 'M', 'L', 'XL'];

export const CATEGORIES = ['Todos', 'Urbano', 'Minimalista', 'Anime / Geek', 'Retro', 'Personalizables'] as const;

export const USD_RATE = 4000;
export const WHATSAPP_NUMBER = '573001234567';
export const NEQUI_PHONE = '300 123 4567';
export const BREB_KEY = '@ROMSTIL';

export function formatPrice(cop: number, currency: Currency): string {
  if (currency === 'USD') {
    const usd = cop / USD_RATE;
    return `US$${usd.toLocaleString('en-US', { minimumFractionDigits: 2, maximumFractionDigits: 2 })}`;
  }
  return `$${Math.round(cop).toLocaleString('es-CO')}`;
}

export function whatsappLink(message: string): string {
  return `https://wa.me/${WHATSAPP_NUMBER}?text=${encodeURIComponent(message)}`;
}

/** Perceived luminance of a hex color: true when white text reads better on it. */
export function hexIsDark(hex: string): boolean {
  const clean = hex.replace('#', '');
  const full = clean.length === 3 ? clean.split('').map(c => c + c).join('') : clean;
  const r = parseInt(full.slice(0, 2), 16) || 0;
  const g = parseInt(full.slice(2, 4), 16) || 0;
  const b = parseInt(full.slice(4, 6), 16) || 0;
  return 0.299 * r + 0.587 * g + 0.114 * b < 140;
}
