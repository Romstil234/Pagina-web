import { supabase } from './supabase';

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

export interface ProductRow {
  id: string;
  name: string;
  category: string;
  price_cop: number;
  promo_price_cop: number | null;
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

export async function fetchProducts(): Promise<ProductRow[]> {
  const { data, error } = await client()
    .from('products')
    .select('id, name, category, price_cop, promo_price_cop')
    .order('name');
  if (error) throw error;
  return (data ?? []) as ProductRow[];
}

/** Upserts the local catalog into the products mirror and returns rows keyed by name. */
export async function syncCatalog(catalog: { id: string; name: string; category: string; price: number; promoPrice?: number | null }[]): Promise<ProductRow[]> {
  const sb = client();
  const rows = catalog.map(p => ({
    name: p.name,
    category: p.category,
    price_cop: p.price,
    promo_price_cop: p.promoPrice ?? null,
  }));
  const { error } = await sb.from('products').upsert(rows, { onConflict: 'name' });
  if (error) throw error;
  return fetchProducts();
}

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
