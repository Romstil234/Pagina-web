import { useCallback, useEffect, useRef, useState } from 'react';
import type { HeroConfig, Product, ShirtColor } from './data';
import { fetchCatalog, fetchColors, fetchSetting } from './lib/adminApi';
import type { ColorRow } from './lib/adminApi';

export const DEFAULT_HERO: HeroConfig = { mode: 'default' };

export const FALLBACK_COLORS: ShirtColor[] = [
  { id: 'c-negro', name: 'Negro', hex: '#111111' },
  { id: 'c-blanco', name: 'Blanco', hex: '#FFFFFF' },
  { id: 'c-hueso', name: 'Blanco Hueso', hex: '#F2EDE3' },
  { id: 'c-rojo', name: 'Rojo', hex: '#C1121F' },
];

export const INITIAL_PRODUCTS: Product[] = [
  {
    id: 'seed-urb-1',
    name: 'Urbana Sunset',
    category: 'Urbano',
    price: 74900,
    promoPrice: 59900,
    tag: 'Más vendida',
    image: 'https://images.pexels.com/photos/15258903/pexels-photo-15258903.png?auto=compress&cs=tinysrgb&h=900&w=700',
    colors: ['Negro', 'Blanco Hueso', 'Rojo'],
    size: 'Urbano',
    sizes: ['S', 'M', 'L', 'XL'],
    rating: 4.9,
    reviews: 132,
    available: true,
  },
  {
    id: 'seed-urb-2',
    name: 'Street Glow',
    category: 'Urbano',
    price: 79900,
    image: 'https://images.pexels.com/photos/13020610/pexels-photo-13020610.jpeg?auto=compress&cs=tinysrgb&h=900&w=700',
    colors: ['Negro', 'Rojo'],
    size: 'Urbano',
    sizes: ['M', 'L', 'XL'],
    rating: 4.8,
    reviews: 87,
    available: true,
  },
  {
    id: 'seed-min-1',
    name: 'Lino Minimal',
    category: 'Minimalista',
    price: 69900,
    image: 'https://images.pexels.com/photos/16770638/pexels-photo-16770638.jpeg?auto=compress&cs=tinysrgb&h=900&w=700',
    colors: ['Blanco', 'Blanco Hueso'],
    size: 'Minimalista',
    sizes: ['S', 'M', 'L', 'XL'],
    rating: 4.7,
    reviews: 64,
    available: true,
  },
  {
    id: 'seed-geek-1',
    name: 'Neon Kult',
    category: 'Anime / Geek',
    price: 82900,
    image: 'https://images.pexels.com/photos/12990935/pexels-photo-12990935.jpeg?auto=compress&cs=tinysrgb&h=900&w=700',
    colors: ['Negro', 'Blanco', 'Rojo'],
    size: 'Geek',
    sizes: ['S', 'M', 'L'],
    rating: 5.0,
    reviews: 41,
    available: false,
  },
  {
    id: 'seed-retro-1',
    name: 'Retro Vhs',
    category: 'Retro',
    price: 77900,
    promoPrice: 64900,
    image: 'https://images.pexels.com/photos/33755033/pexels-photo-33755033.jpeg?auto=compress&cs=tinysrgb&h=900&w=700',
    colors: ['Blanco Hueso', 'Negro'],
    size: 'Retro',
    sizes: ['M', 'L', 'XL'],
    rating: 4.6,
    reviews: 58,
    available: true,
  },
  {
    id: 'seed-pers-1',
    name: 'Tu Idea Aquí',
    category: 'Personalizables',
    price: 84900,
    tag: 'Hecha por ti',
    image: 'https://images.pexels.com/photos/32587147/pexels-photo-32587147.png?auto=compress&cs=tinysrgb&h=900&w=700',
    colors: ['Negro', 'Blanco', 'Blanco Hueso', 'Rojo'],
    size: 'Personalizable',
    sizes: ['S', 'M', 'L', 'XL'],
    rating: 4.9,
    reviews: 210,
    available: true,
  },
];

export interface StoreData {
  products: Product[];
  setProducts: (p: Product[]) => void;
  colors: ShirtColor[];
  setColors: (c: ShirtColor[]) => void;
  hero: HeroConfig;
  setHero: (h: HeroConfig) => void;
  loading: boolean;
  error: string | null;
  /** Refetches everything from Supabase (used after admin sign-in). */
  reload: () => Promise<void>;
}

export function useStore(): StoreData {
  const [products, setProductsState] = useState<Product[]>(INITIAL_PRODUCTS);
  const [colors, setColorsState] = useState<ShirtColor[]>(FALLBACK_COLORS);
  const [hero, setHeroState] = useState<HeroConfig>(DEFAULT_HERO);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState<string | null>(null);
  const loaded = useRef(false);

  const reload = useCallback(async () => {
    try {
      const [dbProducts, colorRows, heroSetting] = await Promise.all([
        fetchCatalog(),
        fetchColors(),
        fetchSetting<HeroConfig>('portada'),
      ]);
      if (dbProducts.length > 0) setProductsState(dbProducts);
      if (colorRows.length > 0) {
        setColorsState(colorRows.map((r: ColorRow) => ({ id: r.id, name: r.name, hex: r.hex })));
      }
      if (heroSetting) setHeroState(heroSetting);
      setError(null);
    } catch {
      setError('No se pudo cargar el catálogo desde la base de datos. Se muestran los datos de ejemplo.');
    } finally {
      setLoading(false);
    }
  }, []);

  useEffect(() => {
    if (loaded.current) return;
    loaded.current = true;
    reload();
  }, [reload]);

  // Local setters: the admin panel calls these, then persists through adminApi.
  const setProducts = useCallback((p: Product[]) => setProductsState(p), []);
  const setColors = useCallback((c: ShirtColor[]) => setColorsState(c), []);
  const setHero = useCallback((h: HeroConfig) => setHeroState(h), []);

  return { products, setProducts, colors, setColors, hero, setHero, loading, error, reload };
}
