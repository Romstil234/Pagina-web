import { useRef, useState } from 'react';
import { ImagePlus, Type, Upload, Trash2, ShoppingBag, Check, RotateCcw, FlipHorizontal2 } from 'lucide-react';
import type { PlacementId, ShirtColorName, Size } from '../data';
import { ALL_SIZES, DTF_FONTS, INK_COLORS, PLACEMENT_ORDER, PRINT_ZONES, SHIRT_COLORS, formatPrice } from '../data';
import ShirtMockup from './ShirtMockup';

interface CustomizerProps {
  currency: 'COP' | 'USD';
  onAdd: (item: {
    name: string;
    detail: string;
    price: number;
    qty: number;
    mockup: { base: ShirtColorName; image?: string; text: string; font: string; ink: string };
  }) => void;
}

const BASE_PRICE = 69900;
const COLOR_OPTIONS: ShirtColorName[] = ['Blanco', 'Beige Arena', 'Naranja', 'Negro', 'Café Tostado', 'Verde Oliva'];

export default function Customizer({ currency, onAdd }: CustomizerProps) {
  const [base, setBase] = useState<ShirtColorName>('Beige Arena');
  const [view, setView] = useState<'Frente' | 'Espalda'>('Frente');
  const [upload, setUpload] = useState<string | null>(null);
  const [text, setText] = useState('ROMSTIL');
  const [font, setFont] = useState(DTF_FONTS[0].css);
  const [ink, setInk] = useState(INK_COLORS[0]);
  const [placement, setPlacement] = useState<PlacementId>('pecho-central');
  const [scale, setScale] = useState(45);
  const [size, setSize] = useState<Size>('M');
  const [added, setAdded] = useState(false);
  const fileRef = useRef<HTMLInputElement>(null);

  const current = PRINT_ZONES[placement];

  // Keep placement valid for the active view: Espalda Completa only on the back,
  // Pecho Central and Bolsillo only on the front.
  const changeView = (v: 'Frente' | 'Espalda') => {
    setView(v);
    if (current.view !== v) {
      const fallback = PLACEMENT_ORDER.find(id => PRINT_ZONES[id].view === v);
      if (fallback) setPlacement(fallback);
    }
  };

  const choosePlacement = (id: PlacementId) => {
    setPlacement(id);
    setView(PRINT_ZONES[id].view);
  };

  // Pricing: base + scale/size factor by placement
  const designPrice = Math.round(
    (3500 * (scale / 25) * current.factor) / 100
  ) * 100;
  const unit = BASE_PRICE + designPrice;

  const onFile = (e: React.ChangeEvent<HTMLInputElement>) => {
    const file = e.target.files?.[0];
    if (!file || !file.type.startsWith('image/')) return;
    const reader = new FileReader();
    reader.onload = () => setUpload(reader.result as string);
    reader.readAsDataURL(file);
  };

  const handleAdd = () => {
    onAdd({
      name: 'Diseño DTF personalizado',
      detail: `${base} · ${current.label} · Talla ${size}${text ? ` · "${text}"` : ''}`,
      price: unit,
      qty: 1,
      mockup: { base, image: upload ?? undefined, text, font, ink },
    });
    setAdded(true);
    setTimeout(() => setAdded(false), 1200);
  };

  const reset = () => {
    setUpload(null);
    setText('ROMSTIL');
    setView('Frente');
    setPlacement('pecho-central');
    setScale(45);
    if (fileRef.current) fileRef.current.value = '';
  };

  return (
    <section id="personalizador" className="bg-sand/60 border-y border-border">
      <div className="max-w-6xl mx-auto px-4 sm:px-6 py-14">
        <div className="text-center mb-10">
          <p className="text-xs font-semibold uppercase tracking-widest text-brand mb-1">Estudio DTF en vivo</p>
          <h2 className="font-display text-3xl sm:text-4xl font-bold">Crea tu camiseta, pieza por pieza</h2>
          <p className="text-mocha mt-2 max-w-xl mx-auto">
            Sube tu arte, escribe tu frase y ajusta cada detalle. Lo que ves es lo que estampamos.
          </p>
        </div>

        <div className="grid lg:grid-cols-[1.1fr_1fr] gap-8 items-start">
          {/* Mockup preview */}
          <div className="bg-white rounded-3xl border border-border shadow-card p-5 sm:p-8">
            <div className="flex items-center justify-between mb-5">
              <div className="flex rounded-full border border-border bg-bone p-0.5">
                {(['Frente', 'Espalda'] as const).map(v => (
                  <button
                    key={v}
                    onClick={() => changeView(v)}
                    className={`flex items-center gap-1.5 px-4 py-1.5 rounded-full text-sm font-semibold transition-colors ${
                      view === v ? 'bg-espresso text-bone' : 'text-mocha hover:text-espresso'
                    }`}
                  >
                    {v === 'Espalda' && <FlipHorizontal2 className="w-3.5 h-3.5" />}
                    {v}
                  </button>
                ))}
              </div>
              <button
                onClick={reset}
                className="flex items-center gap-1.5 text-xs font-semibold text-mocha hover:text-brand transition-colors"
              >
                <RotateCcw className="w-3.5 h-3.5" /> Reiniciar
              </button>
            </div>

            <ShirtMockup
              color={SHIRT_COLORS[base]}
              view={view}
              placement={placement}
              scale={scale}
              text={text}
              font={font}
              ink={ink}
              image={upload}
              showGuides
            />

            <p className="text-center text-xs text-mocha/80 mt-2">
              La línea punteada no aparece en la prenda final.
            </p>

            <div className="mt-6 grid grid-cols-2 gap-3 text-sm">
              <div className="rounded-xl bg-bone border border-border p-3 text-center">
                <p className="text-xs text-mocha">Precio estimado</p>
                <p className="font-display text-xl font-bold text-brand">{formatPrice(unit, currency)}</p>
              </div>
              <div className="rounded-xl bg-bone border border-border p-3 text-center">
                <p className="text-xs text-mocha">Estampado</p>
                <p className="font-semibold">{current.label}</p>
              </div>
            </div>
          </div>

          {/* Controls */}
          <div className="space-y-5">
            <div className="bg-white rounded-2xl border border-border p-5">
              <p className="text-xs font-semibold uppercase tracking-wider text-mocha mb-2">1. Color base</p>
              <div className="flex flex-wrap gap-2">
                {COLOR_OPTIONS.map(c => (
                  <button
                    key={c}
                    onClick={() => setBase(c)}
                    title={c}
                    className={`w-9 h-9 rounded-full border-2 transition-all ${
                      base === c ? 'border-brand scale-110 shadow-card' : 'border-border hover:scale-105'
                    }`}
                    style={{ backgroundColor: SHIRT_COLORS[c].hex }}
                  />
                ))}
                <span className="self-center text-sm text-mocha ml-1">{base}</span>
              </div>
            </div>

            <div className="bg-white rounded-2xl border border-border p-5">
              <p className="text-xs font-semibold uppercase tracking-wider text-mocha mb-2">2. Tu imagen</p>
              <input ref={fileRef} type="file" accept="image/*" onChange={onFile} className="hidden" id="dtf-upload" />
              <div className="flex gap-2">
                <label
                  htmlFor="dtf-upload"
                  className="flex-1 flex items-center justify-center gap-2 rounded-xl border-2 border-dashed border-border py-3 text-sm font-semibold text-mocha hover:border-brand hover:text-brand cursor-pointer transition-colors"
                >
                  <Upload className="w-4 h-4" />
                  {upload ? 'Cambiar imagen' : 'Subir desde mi dispositivo'}
                </label>
                {upload && (
                  <button
                    onClick={() => setUpload(null)}
                    className="px-3 rounded-xl border border-border text-mocha hover:text-brand transition-colors"
                    aria-label="Quitar imagen"
                  >
                    <Trash2 className="w-4 h-4" />
                  </button>
                )}
              </div>
              <p className="text-xs text-mocha mt-2 flex items-center gap-1">
                <ImagePlus className="w-3.5 h-3.5" /> PNG o JPG. Se previsualiza al instante sobre la prenda.
              </p>
            </div>

            <div className="bg-white rounded-2xl border border-border p-5">
              <p className="text-xs font-semibold uppercase tracking-wider text-mocha mb-2">3. Texto y tipografía</p>
              <input
                type="text"
                value={text}
                onChange={e => setText(e.target.value)}
                placeholder="Escribe tu frase"
                maxLength={24}
                className="w-full rounded-xl border border-border bg-bone px-3 py-2 text-sm focus:outline-none focus:ring-2 focus:ring-brand/40"
              />
              <div className="mt-3 grid grid-cols-2 gap-3">
                <select
                  value={font}
                  onChange={e => setFont(e.target.value)}
                  className="rounded-xl border border-border bg-bone px-3 py-2 text-sm focus:outline-none focus:ring-2 focus:ring-brand/40"
                >
                  {DTF_FONTS.map(f => (
                    <option key={f.id} value={f.css}>{f.label}</option>
                  ))}
                </select>
                <div className="flex items-center gap-1.5 flex-wrap">
                  {INK_COLORS.map(c => (
                    <button
                      key={c}
                      onClick={() => setInk(c)}
                      aria-label={`Tinta ${c}`}
                      className={`w-6 h-6 rounded-full border-2 transition-all ${
                        ink === c ? 'border-brand scale-110' : 'border-border'
                      }`}
                      style={{ backgroundColor: c }}
                    />
                  ))}
                </div>
              </div>
            </div>

            <div className="bg-white rounded-2xl border border-border p-5">
              <p className="text-xs font-semibold uppercase tracking-wider text-mocha mb-2">4. Ubicación y tamaño</p>
              <div className="grid grid-cols-3 gap-1.5 mb-4">
                {PLACEMENT_ORDER.map(id => {
                  const p = PRINT_ZONES[id];
                  return (
                    <button
                      key={id}
                      onClick={() => choosePlacement(id)}
                      className={`px-2 py-2 rounded-xl text-xs font-semibold border transition-colors ${
                        placement === id
                          ? 'bg-espresso text-bone border-espresso'
                          : 'bg-bone text-espresso border-border hover:border-brand'
                      }`}
                    >
                      {p.label}
                    </button>
                  );
                })}
              </div>
              <label className="text-xs font-semibold text-mocha flex items-center justify-between mb-1">
                Escala del diseño <span className="text-espresso">{Math.round(scale)}%</span>
              </label>
              <input
                type="range"
                min={15}
                max={100}
                value={scale}
                onChange={e => setScale(Number(e.target.value))}
                className="w-full accent-[#E85D04]"
              />
            </div>

            <div className="bg-white rounded-2xl border border-border p-5">
              <p className="text-xs font-semibold uppercase tracking-wider text-mocha mb-2">5. Talla</p>
              <div className="flex gap-2">
                {ALL_SIZES.map(s => (
                  <button
                    key={s}
                    onClick={() => setSize(s)}
                    className={`flex-1 py-2 rounded-xl text-sm font-semibold border transition-colors ${
                      size === s
                        ? 'bg-espresso text-bone border-espresso'
                        : 'bg-bone text-espresso border-border hover:border-brand'
                    }`}
                  >
                    {s}
                  </button>
                ))}
              </div>
            </div>

            <button
              onClick={handleAdd}
              className={`w-full flex items-center justify-center gap-2 rounded-2xl py-3.5 font-bold shadow-soft transition-all ${
                added ? 'bg-olive text-white' : 'bg-brand text-white hover:bg-brand-light'
              }`}
            >
              {added ? (
                <>
                  <Check className="w-5 h-5" /> ¡Diseño agregado!
                </>
              ) : (
                <>
                  <Type className="w-5 h-5" /> Agregar diseño al carrito · {formatPrice(unit, currency)}
                </>
              )}
            </button>
          </div>
        </div>
      </div>
    </section>
  );
}
