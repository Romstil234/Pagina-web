/*
# Catalog, colors, homepage settings, stock and sales tables

1. New Tables
- `products`: full catalog (id text, name, category, price_cop, promo_price_cop, tag, image,
  colors jsonb array of color names, sizes jsonb array, rating, reviews, available, position).
- `shirt_colors`: editable color list (id uuid, name, hex, position).
- `site_settings`: key/value jsonb store for homepage config ("portada" hero mode).
- `stock`: inventory per product/color/size, qty >= 0, cascade delete with product.
- `sales`: sales registry (channel tienda/web, product snapshot, payment, voided flag, created_by).

2. Security
- RLS enabled on all tables.
- products, shirt_colors, site_settings: public read (all visitors browse the catalog),
  writes only for authenticated admin.
- stock, sales: authenticated only.
- register_sale / void_sale SECURITY DEFINER functions: prevent negative stock, revoke anon.

3. Notes
- Seeded with the 4 default colors and the 6 initial products.
- Idempotent: safe to re-run.
*/

CREATE TABLE IF NOT EXISTS products (
  id text PRIMARY KEY,
  name text NOT NULL,
  category text NOT NULL DEFAULT 'Urbano',
  price_cop integer NOT NULL CHECK (price_cop >= 0),
  promo_price_cop integer CHECK (promo_price_cop IS NULL OR promo_price_cop >= 0),
  tag text,
  image text NOT NULL DEFAULT '',
  colors jsonb NOT NULL DEFAULT '[]'::jsonb,
  sizes jsonb NOT NULL DEFAULT '["S","M","L","XL"]'::jsonb,
  rating numeric NOT NULL DEFAULT 4.8,
  reviews integer NOT NULL DEFAULT 0,
  available boolean NOT NULL DEFAULT true,
  position integer NOT NULL DEFAULT 0,
  updated_at timestamptz NOT NULL DEFAULT now()
);

CREATE TABLE IF NOT EXISTS shirt_colors (
  id uuid PRIMARY KEY DEFAULT gen_random_uuid(),
  name text NOT NULL UNIQUE,
  hex text NOT NULL,
  position integer NOT NULL DEFAULT 0
);

CREATE TABLE IF NOT EXISTS site_settings (
  key text PRIMARY KEY,
  value jsonb NOT NULL,
  updated_at timestamptz NOT NULL DEFAULT now()
);

CREATE TABLE IF NOT EXISTS stock (
  product_id text NOT NULL REFERENCES products(id) ON DELETE CASCADE,
  color text NOT NULL,
  size text NOT NULL CHECK (size IN ('S','M','L','XL')),
  qty integer NOT NULL DEFAULT 0 CHECK (qty >= 0),
  updated_at timestamptz NOT NULL DEFAULT now(),
  PRIMARY KEY (product_id, color, size)
);

CREATE TABLE IF NOT EXISTS sales (
  id uuid PRIMARY KEY DEFAULT gen_random_uuid(),
  sold_at timestamptz NOT NULL DEFAULT now(),
  channel text NOT NULL CHECK (channel IN ('tienda','web')),
  product_id text REFERENCES products(id) ON DELETE SET NULL,
  product_name text NOT NULL,
  color text NOT NULL,
  size text NOT NULL CHECK (size IN ('S','M','L','XL')),
  qty integer NOT NULL CHECK (qty > 0),
  unit_price_cop integer NOT NULL CHECK (unit_price_cop >= 0),
  payment text NOT NULL,
  note text,
  from_stock integer NOT NULL DEFAULT 0 CHECK (from_stock >= 0),
  voided boolean NOT NULL DEFAULT false,
  created_by uuid DEFAULT auth.uid()
);

CREATE INDEX IF NOT EXISTS sales_sold_at_idx ON sales (sold_at DESC);

ALTER TABLE products ENABLE ROW LEVEL SECURITY;
ALTER TABLE shirt_colors ENABLE ROW LEVEL SECURITY;
ALTER TABLE site_settings ENABLE ROW LEVEL SECURITY;
ALTER TABLE stock ENABLE ROW LEVEL SECURITY;
ALTER TABLE sales ENABLE ROW LEVEL SECURITY;

DROP POLICY IF EXISTS "products public read" ON products;
CREATE POLICY "products public read" ON products FOR SELECT TO anon, authenticated USING (true);
DROP POLICY IF EXISTS "products admin insert" ON products;
CREATE POLICY "products admin insert" ON products FOR INSERT TO authenticated WITH CHECK (true);
DROP POLICY IF EXISTS "products admin update" ON products;
CREATE POLICY "products admin update" ON products FOR UPDATE TO authenticated USING (true) WITH CHECK (true);
DROP POLICY IF EXISTS "products admin delete" ON products;
CREATE POLICY "products admin delete" ON products FOR DELETE TO authenticated USING (true);

DROP POLICY IF EXISTS "colors public read" ON shirt_colors;
CREATE POLICY "colors public read" ON shirt_colors FOR SELECT TO anon, authenticated USING (true);
DROP POLICY IF EXISTS "colors admin insert" ON shirt_colors;
CREATE POLICY "colors admin insert" ON shirt_colors FOR INSERT TO authenticated WITH CHECK (true);
DROP POLICY IF EXISTS "colors admin update" ON shirt_colors;
CREATE POLICY "colors admin update" ON shirt_colors FOR UPDATE TO authenticated USING (true) WITH CHECK (true);
DROP POLICY IF EXISTS "colors admin delete" ON shirt_colors;
CREATE POLICY "colors admin delete" ON shirt_colors FOR DELETE TO authenticated USING (true);

DROP POLICY IF EXISTS "settings public read" ON site_settings;
CREATE POLICY "settings public read" ON site_settings FOR SELECT TO anon, authenticated USING (true);
DROP POLICY IF EXISTS "settings admin insert" ON site_settings;
CREATE POLICY "settings admin insert" ON site_settings FOR INSERT TO authenticated WITH CHECK (true);
DROP POLICY IF EXISTS "settings admin update" ON site_settings;
CREATE POLICY "settings admin update" ON site_settings FOR UPDATE TO authenticated USING (true) WITH CHECK (true);
DROP POLICY IF EXISTS "settings admin delete" ON site_settings;
CREATE POLICY "settings admin delete" ON site_settings FOR DELETE TO authenticated USING (true);

DROP POLICY IF EXISTS "stock admin select" ON stock;
CREATE POLICY "stock admin select" ON stock FOR SELECT TO authenticated USING (true);
DROP POLICY IF EXISTS "stock admin insert" ON stock;
CREATE POLICY "stock admin insert" ON stock FOR INSERT TO authenticated WITH CHECK (true);
DROP POLICY IF EXISTS "stock admin update" ON stock;
CREATE POLICY "stock admin update" ON stock FOR UPDATE TO authenticated USING (true) WITH CHECK (true);
DROP POLICY IF EXISTS "stock admin delete" ON stock;
CREATE POLICY "stock admin delete" ON stock FOR DELETE TO authenticated USING (true);

DROP POLICY IF EXISTS "sales admin select" ON sales;
CREATE POLICY "sales admin select" ON sales FOR SELECT TO authenticated USING (true);
DROP POLICY IF EXISTS "sales admin insert" ON sales;
CREATE POLICY "sales admin insert" ON sales FOR INSERT TO authenticated WITH CHECK (true);
DROP POLICY IF EXISTS "sales admin update" ON sales;
CREATE POLICY "sales admin update" ON sales FOR UPDATE TO authenticated USING (true) WITH CHECK (true);
DROP POLICY IF EXISTS "sales admin delete" ON sales;
CREATE POLICY "sales admin delete" ON sales FOR DELETE TO authenticated USING (true);

GRANT SELECT ON products, shirt_colors, site_settings TO anon, authenticated;
GRANT INSERT, UPDATE, DELETE ON products, shirt_colors, site_settings TO authenticated;
GRANT SELECT, INSERT, UPDATE, DELETE ON stock, sales TO authenticated;

CREATE OR REPLACE FUNCTION register_sale(
  p_product_id text,
  p_color text,
  p_size text,
  p_qty integer,
  p_unit_price integer,
  p_channel text,
  p_payment text,
  p_note text,
  p_sold_at timestamptz
) RETURNS sales
LANGUAGE plpgsql
SECURITY DEFINER
SET search_path = public
AS $$
DECLARE
  v_stock integer;
  v_from integer;
  v_row sales;
BEGIN
  IF p_qty <= 0 THEN
    RAISE EXCEPTION 'La cantidad debe ser mayor a cero';
  END IF;

  SELECT qty INTO v_stock FROM stock
    WHERE product_id = p_product_id AND color = p_color AND size = p_size;

  IF v_stock IS NOT NULL AND v_stock < p_qty THEN
    RAISE EXCEPTION 'Stock insuficiente: quedan % unidades', v_stock;
  END IF;

  IF v_stock IS NOT NULL THEN
    UPDATE stock SET qty = qty - p_qty, updated_at = now()
      WHERE product_id = p_product_id AND color = p_color AND size = p_size;
    v_from := p_qty;
  ELSE
    v_from := 0;
  END IF;

  INSERT INTO sales (sold_at, channel, product_id, product_name, color, size, qty, unit_price_cop, payment, note, from_stock, created_by)
  VALUES (
    COALESCE(p_sold_at, now()),
    p_channel,
    p_product_id,
    COALESCE((SELECT name FROM products WHERE id = p_product_id), 'Producto'),
    p_color,
    p_size,
    p_qty,
    p_unit_price,
    p_payment,
    p_note,
    v_from,
    auth.uid()
  )
  RETURNING * INTO v_row;

  RETURN v_row;
END;
$$;

CREATE OR REPLACE FUNCTION void_sale(p_sale_id uuid)
RETURNS void
LANGUAGE plpgsql
SECURITY DEFINER
SET search_path = public
AS $$
DECLARE
  s sales;
BEGIN
  SELECT * INTO s FROM sales WHERE id = p_sale_id;
  IF NOT FOUND THEN
    RAISE EXCEPTION 'Venta no encontrada';
  END IF;
  IF s.voided THEN
    RETURN;
  END IF;
  IF s.from_stock > 0 AND s.product_id IS NOT NULL THEN
    INSERT INTO stock (product_id, color, size, qty)
    VALUES (s.product_id, s.color, s.size, s.from_stock)
    ON CONFLICT (product_id, color, size)
    DO UPDATE SET qty = stock.qty + EXCLUDED.qty, updated_at = now();
  END IF;
  UPDATE sales SET voided = true WHERE id = p_sale_id;
END;
$$;

REVOKE EXECUTE ON FUNCTION register_sale(text, text, text, integer, integer, text, text, text, timestamptz) FROM PUBLIC, anon;
REVOKE EXECUTE ON FUNCTION void_sale(uuid) FROM PUBLIC, anon;
GRANT EXECUTE ON FUNCTION register_sale(text, text, text, integer, integer, text, text, text, timestamptz) TO authenticated;
GRANT EXECUTE ON FUNCTION void_sale(uuid) TO authenticated;

INSERT INTO shirt_colors (id, name, hex, position) VALUES
  ('11111111-1111-1111-1111-111111111111', 'Negro', '#111111', 0),
  ('22222222-2222-2222-2222-222222222222', 'Blanco', '#FFFFFF', 1),
  ('33333333-3333-3333-3333-333333333333', 'Blanco Hueso', '#F2EDE3', 2),
  ('44444444-4444-4444-4444-444444444444', 'Rojo', '#C1121F', 3)
ON CONFLICT (id) DO NOTHING;

INSERT INTO products (id, name, category, price_cop, promo_price_cop, tag, image, colors, sizes, rating, reviews, available, position) VALUES
  ('seed-urb-1', 'Urbana Sunset', 'Urbano', 74900, 59900, 'Más vendida', 'https://images.pexels.com/photos/15258903/pexels-photo-15258903.png?auto=compress&cs=tinysrgb&h=900&w=700', '["Negro","Blanco Hueso","Rojo"]', '["S","M","L","XL"]', 4.9, 132, true, 0),
  ('seed-urb-2', 'Street Glow', 'Urbano', 79900, NULL, NULL, 'https://images.pexels.com/photos/13020610/pexels-photo-13020610.jpeg?auto=compress&cs=tinysrgb&h=900&w=700', '["Negro","Rojo"]', '["M","L","XL"]', 4.8, 87, true, 1),
  ('seed-min-1', 'Lino Minimal', 'Minimalista', 69900, NULL, NULL, 'https://images.pexels.com/photos/16770638/pexels-photo-16770638.jpeg?auto=compress&cs=tinysrgb&h=900&w=700', '["Blanco","Blanco Hueso"]', '["S","M","L","XL"]', 4.7, 64, true, 2),
  ('seed-geek-1', 'Neon Kult', 'Anime / Geek', 82900, NULL, NULL, 'https://images.pexels.com/photos/12990935/pexels-photo-12990935.jpeg?auto=compress&cs=tinysrgb&h=900&w=700', '["Negro","Blanco","Rojo"]', '["S","M","L"]', 5.0, 41, false, 3),
  ('seed-retro-1', 'Retro Vhs', 'Retro', 77900, 64900, NULL, 'https://images.pexels.com/photos/33755033/pexels-photo-33755033.jpeg?auto=compress&cs=tinysrgb&h=900&w=700', '["Blanco Hueso","Negro"]', '["M","L","XL"]', 4.6, 58, true, 4),
  ('seed-pers-1', 'Tu Idea Aquí', 'Personalizables', 84900, NULL, 'Hecha por ti', 'https://images.pexels.com/photos/32587147/pexels-photo-32587147.png?auto=compress&cs=tinysrgb&h=900&w=700', '["Negro","Blanco","Blanco Hueso","Rojo"]', '["S","M","L","XL"]', 4.9, 210, true, 5)
ON CONFLICT (id) DO NOTHING;
