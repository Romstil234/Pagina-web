# Project memory

## Product intent & audience

- **Romstil**: Spanish-language (Colombian) e-commerce web app for custom DTF-printed t-shirts.
- Audiences: retail buyers (catalog + live customizer), wholesale clients (volume quote calculator), and store owner (admin panel).
- Selling points: durable DTF printing, heavy cotton, no minimum order quantities.
- Sales channels: web + physical store; admin tracks both.

## Brand personality & voice

- Warm, editorial, clean; friendly commercial Spanish with WhatsApp-first customer flow.
- Admin panel designed mobile-first for phone use.

## Visual design & UX direction

- Palette: off-white `#FAF7F2`, white `#FFFFFF`, sand beige `#F3ECE1`, soft borders `#E5D9C5`, dark espresso text `#2C241E`, orange accents `#E85D04` / `#F48C06` / `#FFF3E6` / `#FFD8B8`.
- Orange badges for promos/featured items; CSS-stylized QR codes (no QR library).
- Product-card pattern: shirt color swatches (Beige Arena, Blanco, Negro, Naranja, Café Tostado, Verde Oliva), size selector (S–XL), auto-calculated discount % with struck-through old price, disabled state for sold-out items.
- Sliding side cart; header contains currency toggle (COP/USD), cart button with counter, Admin button.
- DTF studio preview: dedicated `TshirtSilhouette` SVG component (mangas, hombros, cuello, bastas; sombra suave, costuras) fills with the selected base color; front = cuello escotado, back = cuello más alto + costura superior.
- **Print rendering architecture**: designs render as native SVG elements inside the same `ShirtMockup` SVG, sharing one coordinate system with the garment (no HTML overlay).
  - Placement zones (Pecho Central, Bolsillo Izquierdo, Espalda Completa) are fixed rectangles in SVG viewBox coordinates; designs center mathematically at each zone's center.
  - A torso-shaped `clipPath` clips all artwork; text overflow shrinks font proportionally; scale recalculates from zone center (no CSS transforms); image+text stack (image top 70%, text bottom 30%).
  - Active zone shows dashed orange guide with note "La línea punteada no aparece en la prenda final".
  - View/placement linkage: Espalda Completa ↔ back view, others ↔ front; toggling one auto-switches the other.
- Admin panel uses four tabs: Ventas (default), Inventario, Resumen, Catálogo.

## Decisions, constraints & rationale

- Stack: Vite + React + Tailwind; state via React hooks; no extra UI/icon packages beyond template defaults; `@/` path alias.
- **Deployment**: GitHub Pages at `https://romstil234.github.io/Pagina-web/`. Do NOT set `base` in `vite.config.ts` (breaks Bolt preview); the GitHub Actions workflow (`.github/workflows/deploy.yml`) builds with `npm run build -- --base=/Pagina-web/` on push to `main`, `npm ci`, publishes `dist` via Pages (source = GitHub Actions).
- **Admin auth via Supabase Auth** (PIN login fully removed):
  - `src/lib/supabase.ts` exports the shared `supabase` client. Per user request, Supabase URL + publishable key are now **hardcoded directly in this file** (env-file approach removed); these are committed source values, not secrets to restate here.
  - No "base de datos no conectada" check or Bolt-Database URL-format validation remains; all admin tabs always attempt live connection (errors still show friendly inline notices).
  - Login uses `supabase.auth.signInWithPassword`; bad credentials show "Correo o contraseña incorrectos". Session via `getSession` + `onAuthStateChange`; "Cerrar sesión" calls `signOut`. No signup: admin user must already exist in Supabase.
  - User was informed that hardcoding exposes the key publicly on GitHub Pages; acceptable as long as RLS is correct.
  - Previously referenced (now deleted) exported constant from the client file had three usages; these were fixed so type-check and build pass.
- Catalog + admin catalog changes persist in `localStorage`; restore option re-seeds initial data.
- **Supabase migration (pending, not applied)**: SQL exists as fallback files in the project. Schema: `stock` (product_id, color, size S–XL, qty ≥ 0, PK composite, cascade on product delete) and `sales` (channel tienda/web, product ref nullable with product_name snapshot, color, size, qty, unit_price_cop, payment method incl. Efectivo/Nequi/Llave Bre-B/Transferencia/Tarjeta/Otro, note, from_stock, voided flag, created_by auth.uid(), index on sold_at desc). RLS enabled; policies allow all to authenticated users only.
- Admin data layer (ventas, inventario, resumen) built against Supabase with shared CSV/format module (semicolon-separated, Excel-in-Spanish friendly downloads).
- **Ventas tab**: register store/web sales with design, color, size, qty, unit price prefilled from current price (promo price if active), payment method, date, note; live stock warning; last 40 sales with two-tap "Anular" (void); Excel download.
- **Inventario tab**: stock totals, low-stock "Reponer pronto" box, per-design totals, colors × sizes matrix with instant-save +/- buttons; Excel download.
- **Resumen tab**: totals by period (hoy/semana/mes/todo) in Colombia timezone, big total-sold card, channel breakdown, top sellers/payments/colors/sizes bars.
- Sell/void flows use DB functions to prevent negative stock.
- Payments: Nequi (QR, exact amount, copyable phone, WhatsApp receipt), Llave Bre-B (separate QR, copy button, WhatsApp confirm), Efectivo (cash on delivery or at shop; WhatsApp order summary).
- Wholesale quote: 1–500 units, automatic volume discounts, per-unit + total breakdown, prefilled WhatsApp message.
- DTF studio: base color, front/back view toggle, image upload via FileReader, custom text with font/ink color, placement, live scale slider, price computed by size/placement, add-to-cart.
- Customizer print system rebuilt from HTML overlay to in-SVG rendering to eliminate cross-screen misalignment.

## Open questions & assumptions

- Tables (and admin account) may still not exist in the new Supabase project; confirm before assuming the admin data layer works end-to-end. If the panel shows no data, the cause is the DB itself, not the client connection.
- Real WhatsApp business number not yet provided.
- Payment identifiers (Nequi phone, Bre-B key) are demo values; QR codes are stylized, not scannable.
- Exchange rate COP↔USD source/rate unspecified; currently a fixed assumption.
- Shipping costs and tax handling undefined; catalog still on localStorage while sales/stock were being moved to Supabase — eventual unification undecided.
- GitHub repo must be named `Pagina-web` with Pages source set to GitHub Actions; assumed user will configure this.