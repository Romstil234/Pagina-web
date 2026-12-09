# Project memory

## Product intent & audience

- **Romstil**: Spanish-language (Colombian) e-commerce web app for custom DTF-printed t-shirts.
- Audiences: retail buyers (catalog + live customizer), wholesale clients (volume quote calculator), and store owner (admin panel).
- Selling points: durable DTF printing, heavy cotton, no minimum order quantities.

## Brand personality & voice

- Warm, editorial, clean; friendly commercial Spanish with WhatsApp-first customer flow.

## Visual design & UX direction

- Palette: off-white `#FAF7F2`, white `#FFFFFF`, sand beige `#F3ECE1`, soft borders `#E5D9C5`, dark espresso text `#2C241E`, orange accents `#E85D04` / `#F48C06` / `#FFF3E6` / `#FFD8B8`.
- Orange badges for promos/featured items; CSS-stylized QR codes (no QR library).
- Product-card pattern: shirt color swatches (Beige Arena, Blanco, Negro, Naranja, Café Tostado, Verde Oliva), size selector (S–XL), auto-calculated discount % with struck-through old price, disabled state for sold-out items.
- Sliding side cart; header contains currency toggle (COP/USD), cart button with counter, Admin button.
- DTF studio preview: dedicated `TshirtSilhouette` SVG component (mangas, hombros, cuello, bastas; sombra suave, costuras) fills with the selected base color; front = cuello escotado, back = cuello más alto + costura superior.
- **Print rendering architecture**: designs render as native SVG elements inside the same `ShirtMockup` SVG, sharing one coordinate system with the garment (no HTML overlay).
  - Placement zones (Pecho Central, Bolsillo Izquierdo, Espalda Completa) are fixed rectangles in SVG viewBox coordinates; designs center mathematically at each zone's center.
  - A torso-shaped `clipPath` clips all artwork (nothing escapes even at 100% scale).
  - Text overflow: measured; font size shrinks proportionally if wider than the zone.
  - Scale slider recalculates width/height/font from zone center (no CSS transforms); image+text stack (image top 70%, text bottom 30%).
  - Active zone shows dashed orange guide with note "La línea punteada no aparece en la prenda final".
  - View/placement linkage: Espalda Completa ↔ back view, others ↔ front; toggling one auto-switches the other.

## Decisions, constraints & rationale

- Stack: Vite + React + Tailwind; state via React hooks; no extra UI/icon packages beyond template defaults; `@/` path alias.
- **Deployment**: site hosted on GitHub Pages at `https://romstil234.github.io/Pagina-web/`. Do NOT set `base` in `vite.config.ts` (it breaks Bolt's local preview); instead the GitHub Actions workflow (`.github/workflows/deploy.yml`) builds with `npm run build -- --base=/Pagina-web/` on push to `main`, installs with `npm ci`, and publishes `dist` via Pages (source = GitHub Actions). Keep `vite.config.ts`, design, features, and Bolt preview config untouched.
- Admin PIN `1234` gates a management panel: add shirts (name, category, COP price, tag, image via URL or upload), toggle promos with editable sale price, toggle availability, delete, restore initial catalog.
- Catalog + admin changes persist in `localStorage`; restore option re-seeds initial data.
- Payments: Nequi (QR, exact amount, copyable phone, WhatsApp receipt), Llave Bre-B (separate QR, key `@ROMSTIL` copy button, WhatsApp confirm), Efectivo (cash on delivery or at shop; WhatsApp order summary).
- Wholesale quote: 1–500 units, automatic volume discounts, per-unit + total breakdown, prefilled WhatsApp message.
- DTF studio: base color, front/back view toggle, image upload via FileReader, custom text with font/ink color, placement, live scale slider, price computed by size/placement, add-to-cart.
- Customizer print system was rebuilt from HTML overlay to in-SVG rendering to eliminate cross-screen misalignment between design and garment.

## Open questions & assumptions

- Real WhatsApp business number not yet provided.
- Payment identifiers (Nequi phone, Bre-B key) are demo values; QR codes are stylized, not scannable.
- Exchange rate COP↔USD source/rate unspecified; currently a fixed assumption.
- Shipping costs, tax handling, and order persistence beyond localStorage are undefined.
- GitHub repo must be named `Pagina-web` with Pages source set to GitHub Actions; assumed user will configure this.