import { useCallback, useEffect, useState } from 'react';
import type { HeroConfig, Product } from './data';
import { fetchSetting, saveSetting } from './lib/adminApi';

const STORAGE_KEY = 'romstil_catalog_v1';

export const INITIAL_PRODUCTS: Product[] = [
  {
    id: 'seed-urb-1',
    name: 'Urbana Sunset',
    category: 'Urbano',
    price: 74900,
    promoPrice: 59900,
    tag: 'Más vendida',
    image: 'https://images.pexels.com/photos/15258903/pexels-photo-15258903.png?auto=compress&cs=tinysrgb&h=900&w=700',
    colors: ['Beige Arena', 'Negro', 'Naranja'],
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
    colors: ['Negro', 'Verde Oliva'],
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
    colors: ['Blanco', 'Beige Arena', 'Café Tostado'],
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
    colors: ['Blanco', 'Negro', 'Naranja'],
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
    colors: ['Café Tostado', 'Beige Arena'],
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
    colors: ['Blanco', 'Beige Arena', 'Negro', 'Naranja', 'Café Tostado', 'Verde Oliva'],
    size: 'Personalizable',
    sizes: ['S', 'M', 'L', 'XL'],
    rating: 4.9,
    reviews: 210,
    available: true,
  },
];

function isValidProduct(p: unknown): p is Product {
  if (!p || typeof p !== 'object') return false;
  const obj = p as Record<string, unknown>;
  return typeof obj.id === 'string' && typeof obj.name === 'string' && typeof obj.price === 'number';
}

export function loadProducts(): Product[] {
  try {
    const raw = localStorage.getItem(STORAGE_KEY);
    if (!raw) return INITIAL_PRODUCTS;
    const parsed = JSON.parse(raw);
    if (!Array.isArray(parsed)) return INITIAL_PRODUCTS;
    const valid = parsed.filter(isValidProduct);
    return valid.length > 0 ? valid : INITIAL_PRODUCTS;
  } catch {
    return INITIAL_PRODUCTS;
  }
}

export function useProducts() {
  const [products, setProducts] = useState<Product[]>(() => loadProducts());
  const [hero, setHero] = useState<HeroConfig>({ mode: 'default' });
  const [heroLoaded, setHeroLoaded] = useState(false);

  useEffect(() => {
    localStorage.setItem(STORAGE_KEY, JSON.stringify(products));
  }, [products]);

  // Portada config lives in Supabase so every visitor sees the same homepage.
  useEffect(() => {
    let active = true;
    fetchSetting<HeroConfig>('portada')
      .then(v => {
        if (active && v) setHero(v);
      })
      .catch(() => {})
      .finally(() => {
        if (active) setHeroLoaded(true);
      });
    return () => {
      active = false;
    };
  }, []);

  const saveHero = useCallback(async (h: HeroConfig) => {
    setHero(h);
    await saveSetting('portada', h);
  }, []);

  return { products, setProducts, hero, setHero: saveHero, heroLoaded };
}
