import { supabase } from './supabase';
import type { Product } from '../data';

export interface StockRow {
  product_id: string;
  color: string;
  size: 'S' | 'M' | 'L' | 'XL';
  qty: number;
}

export interface SaleRow {
  id: string;
  sold_at: string;
  channel: 'tienda' | 'web';
  product_id: string | null;
  product_name: string;
  color: string;
  size: 'S' | 'M' | 'L' | 'XL';
  qty: number;
  unit_price_cop: number;
  payment: string;
  note: string | null;
  from_stock: number;
  voided: boolean;
}

export class NotConfiguredError extends Error {
  constructor() {
    super('Supabase no está conectado a este proyecto todavía.');
  }
}

function client() {
  if (!supabase) throw new NotConfiguredError();
  return supabase;
}

// ---------- Catalog ----------

function toRow(p: Product) {
  return {
    id: p.id,
    name: p.name,
    category: p.category,
    price_cop: p.price,
    promo_price_cop: p.promoPrice ?? null,
    tag: p.tag ?? null,
    image: p.image,
    colors: p.colors,
    sizes: p.sizes,
    rating: p.rating,
    reviews: p.reviews,
    available: p.available,
  };
}

function fromRow(row: Record<string, unknown>): Product {
  return {
    id: String(row.id),
    name: String(row.name),
    category: String(row.category) as Product['category'],
    price: Number(row.price_cop),
    promoPrice: row.promo_price_cop == null ? null : Number(row.promo_price_cop),
    tag: row.tag == null ? undefined : String(row.tag),
    image: String(row.image),
    colors: Array.isArray(row.colors) ? (row.colors as string[]) : [],
    sizes: Array.isArray(row.sizes) ? (row.sizes as Product['sizes']) : ['S', 'M', 'L', 'XL'],
    rating: Number(row.rating ?? 4.8),
    reviews: Number(row.reviews ?? 0),
    available: row.available !== false,
  };
}

export async function fetchCatalog(): Promise<Product[]> {
  const { data, error } = await client()
    .from('products')
    .select('*')
    .order('position')
    .order('name');
  if (error) throw error;
  return (data ?? []).map(fromRow);
}

export async function saveCatalog(products: Product[]): Promise<void> {
  const rows = products.map((p, i) => ({ ...toRow(p), position: i }));
  const { error } = await client().from('products').upsert(rows);
  if (error) throw error;
}

export async function deleteProductRow(id: string): Promise<void> {
  const { error } = await client().from('products').delete().eq('id', id);
  if (error) throw error;
}

// ---------- Shirt colors ----------

export interface ColorRow {
  id: string;
  name: string;
  hex: string;
  position: number;
}

export async function fetchColors(): Promise<ColorRow[]> {
  const { data, error } = await client()
    .from('shirt_colors')
    .select('*')
    .order('position');
  if (error) throw error;
  return (data ?? []) as ColorRow[];
}

export async function saveColors(
  rows: { id?: string; name: string; hex: string; position: number }[]
): Promise<ColorRow[]> {
  const sb = client();
  const clean = rows.map((r, i) => ({
    id: r.id,
    name: r.name.trim(),
    hex: r.hex,
    position: i,
  }));
  const { data, error } = await sb.from('shirt_colors').upsert(clean).select();
  if (error) throw error;
  return (data ?? []) as ColorRow[];
}

export async function deleteColor(id: string): Promise<void> {
  const { error } = await client().from('shirt_colors').delete().eq('id', id);
  if (error) throw error;
}

// ---------- Site settings (portada) ----------

export async function fetchSetting<T>(key: string): Promise<T | null> {
  const { data, error } = await client()
    .from('site_settings')
    .select('value')
    .eq('key', key)
    .maybeSingle();
  if (error) throw error;
  return data ? (data.value as T) : null;
}

export async function saveSetting(key: string, value: unknown): Promise<void> {
  const { error } = await client().upsert({ key, value, updated_at: new Date().toISOString() }).from('site_settings');
  if (error) throw error;
}

// ---------- Stock ----------

export async function fetchStock(): Promise<StockRow[]> {
  const { data, error } = await client()
    .from('stock')
    .select('product_id, color, size, qty');
  if (error) throw error;
  return (data ?? []) as StockRow[];
}

export async function upsertStock(productId: string, color: string, size: StockRow['size'], qty: number): Promise<void> {
  const { error } = await client()
    .from('stock')
    .upsert(
      { product_id: productId, color, size, qty: Math.max(0, qty), updated_at: new Date().toISOString() },
      { onConflict: 'product_id,color,size' }
    );
  if (error) throw error;
}

// ---------- Sales ----------

export async function fetchRecentSales(limit = 40): Promise<SaleRow[]> {
  const { data, error } = await client()
    .from('sales')
    .select('*')
    .order('sold_at', { ascending: false })
    .limit(limit);
  if (error) throw error;
  return (data ?? []) as SaleRow[];
}

export async function fetchAllSales(): Promise<SaleRow[]> {
  const { data, error } = await client()
    .from('sales')
    .select('*')
    .order('sold_at', { ascending: false })
    .range(0, 999);
  if (error) throw error;
  return (data ?? []) as SaleRow[];
}

export interface RegisterSaleInput {
  productId: string;
  color: string;
  size: StockRow['size'];
  qty: number;
  unitPriceCop: number;
  channel: 'tienda' | 'web';
  payment: string;
  note?: string;
  soldAt: string; // ISO
}

export async function registerSale(input: RegisterSaleInput): Promise<SaleRow> {
  const { data, error } = await client().rpc('register_sale', {
    p_product_id: input.productId,
    p_color: input.color,
    p_size: input.size,
    p_qty: input.qty,
    p_unit_price: input.unitPriceCop,
    p_channel: input.channel,
    p_payment: input.payment,
    p_note: input.note?.trim() ? input.note.trim() : null,
    p_sold_at: input.soldAt,
  });
  if (error) throw error;
  return data as SaleRow;
}

export async function voidSale(saleId: string): Promise<void> {
  const { error } = await client().rpc('void_sale', { p_sale_id: saleId });
  if (error) throw error;
}

// ---------- Media uploads ----------

export async function uploadPromoImage(file: File): Promise<string> {
  const ext = file.name.split('.').pop() || 'jpg';
  const path = `promo-${Date.now()}.${ext}`;
  const { error } = await client().storage
    .from('media')
    .upload(path, file, { upsert: true });
  if (error) throw error;
  return client().storage.from('media').getPublicUrl(path).data.publicUrl;
}
