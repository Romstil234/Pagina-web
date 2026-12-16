import { useEffect, useRef, useState } from 'react';
import { ImagePlus, Type, Upload, Trash2, ShoppingBag, Check, RotateCcw, FlipHorizontal2, Eye, EyeOff, Move, Maximize2 } from 'lucide-react';
import type { PlacementId, ShirtColor, Size } from '../data';
import { ALL_SIZES, DTF_FONTS, INK_COLORS, PLACEMENT_ORDER, PRINT_ZONES, formatPrice } from '../data';
import ShirtMockup, { VB_H, VB_W } from './ShirtMockup';
import { renderShirtToDataUrl } from './mockupSvg';

export interface DesignSideState {
  image: string | null;
  text: string;
  font: string;
  ink: string;
  scale: number; // 15..100 % of zone
  rotation: number; // -45..45 deg
  offsetX: number; // -1..1 fraction of zone width
  offsetY: number; // -1..1 fraction of zone height
}

interface SideDesign {
  front: DesignSideState;
  back: DesignSideState;
}

interface CustomizerProps {
  currency: 'COP' | 'USD';
  colors: ShirtColor[];
  onAdd: (item: {
    name: string;
    detail: string;
    price: number;
    qty: number;
    preview?: string;
    mockup: { base: string; image?: string; text: string; font: string; ink: string };
  }) => void;
}

const BASE_PRICE = 69900;
const BACK_PRICE = 15000;

const emptySide = (): DesignSideState => ({
  image: null,
  text: '',
  font: DTF_FONTS[0].css,
  ink: INK_COLORS[0],
  scale: 45,
  rotation: 0,
  offsetX: 0,
  offsetY: 0,
});

const initialSides = (): SideDesign => ({
  front: { ...emptySide(), text: 'ROMSTIL' },
  back: emptySide(),
});

export default function Customizer({ currency, colors, onAdd }: CustomizerProps) {
  const [base, setBase] = useState<string>(colors[0]?.name ?? 'Blanco Hueso');
  const [view, setView] = useState<'Frente' | 'Espalda'>('Frente');
  const [sides, setSides] = useState<SideDesign>(initialSides);
  const [size, setSize] = useState<Size>('M');
  const [added, setAdded] = useState(false);
  const [showGuides, setShowGuides] = useState(true);
  const [dragTarget, setDragTarget] = useState<'image' | 'text' | null>(null);
  const fileRef = useRef<HTMLInputElement>(null);
  const wrapRef = useRef<HTMLDivElement>(null);

  const side = view === 'Frente' ? sides.front : sides.back;
  const setSide = (patch: Partial<DesignSideState>) =>
    setSides(prev => ({ ...prev, [view === 'Frente' ? 'front' : 'back']: { ...prev[view === 'Frente' ? 'front' : 'back'], ...patch } }));

  const frontZone = PRINT_ZONES['pecho-central'];
  const placement: PlacementId =
    view === 'Frente' ? 'pecho-central' : 'espalda-completa';
  const current = PRINT_ZONES[placement];

  const changeView = (v: 'Frente' | 'Espalda') => setView(v);

  // Pricing: front design + back design (two-sided adds a flat surcharge)
  const unit =
    BASE_PRICE +
    (frontUsed ? priceForSide(sides.front, frontZone.factor) : 0) +
    (backUsed ? priceForSide(sides.back, PRINT_ZONES['espalda-completa'].factor) + BACK_PRICE : 0);
  const finalUnit = unit;

  const onFile = (e: React.ChangeEvent<HTMLInputElement>) => {
    const file = e.target.files?.[0];
    if (!file || !file.type.startsWith('image/')) return;
    const reader = new FileReader();
    reader.onload = () => setSide({ image: reader.result as string });
    reader.readAsDataURL(file);
  };

  const reset = () => {
    setSides(initialSides());
    setView('Frente');
    if (fileRef.current) fileRef.current.value = '';
  };

  // Drag-to-move: pointer events over the mockup wrapper move the active element.
  const dragState = useRef<{ x: number; y: number; startX: number; startY: number } | null>(null);

  const onPointerDown = (e: React.PointerEvent, target: 'image' | 'text') => {
    (e.target as Element).setPointerCapture?.(e.pointerId);
    dragState.current = { x: e.clientX, y: e.clientY, startX: side.offsetX, startY: side.offsetY };
    setDragTarget(target);
  };

  const onPointerMove = (e: React.PointerEvent) => {
    if (!dragState.current || !wrapRef.current) return;
    const rect = wrapRef.current.getBoundingClientRect();
    const dzW = current.w * VB_W * (rect.width / VB_W);
    const dzH = current.h * VB_H * (rect.height / VB_H);
    const dx = (e.clientX - dragState.current.x) / dzW;
    const dy = (e.clientY - dragState.current.y) / dzH;
    const clamp = (v: number) => Math.max(-0.9, Math.min(0.9, v));
    setSide({
      offsetX: clamp(dragState.current.startX + dx),
      offsetY: clamp(dragState.current.startY + dy),
    });
  };

  const onPointerUp = () => {
    dragState.current = null;
    setDragTarget(null);
  };

  const handleAdd = async () => {
    const preview = await renderShirtToDataUrl({
      baseHex: colors.find(c => c.name === base)?.hex ?? '#CCCCCC',
      sides,
    });
    const parts = [base, view === 'Frente' ? 'Diseño frente' : 'Diseño espalda'];
    if (frontUsed && backUsed) parts[1] = 'Frente + espalda';
    if (side.image) parts.push('con imagen');
    if (side.text.trim()) parts.push(`"${side.text.trim()}"`);
    onAdd({
      name: 'Diseño DTF personalizado',
      detail: `${parts.join(' · ')} · Talla ${size}`,
      price: finalUnit,
      qty: 1,
      preview,
      mockup: { base, image: side.image ?? undefined, text: side.text, font: side.font, ink: side.ink },
    });
    setAdded(true);
    setTimeout(() => setAdded(false), 1200);
  };

  return (
    <section id="personalizador" className="bg-sand/60 border-y border-border">
      <div className="max-w-6xl mx-auto px-4 sm:px-6 py-14">
        <div className="text-center mb-10">
          <p className="text-xs font-semibold uppercase tracking-widest text-brand mb-1">Estudio DTF en vivo</p>
          <h2 className="font-display text-3xl sm:text-4xl font-bold">Crea tu camiseta, pieza por pieza</h2>
          <p className="text-mocha mt-2 max-w-xl mx-auto">
            Sube tu arte, escribe tu frase, arrástralo y gíralo. Lo que ves es lo que estampamos.
          </p>
        </div>

        <div className="grid lg:grid-cols-[1.1fr_1fr] gap-8 items-start">
          {/* Mockup preview */}
          <div className="bg-white rounded-3xl border border-border shadow-card p-5 sm:p-8">
            <div className="flex items-center justify-between mb-5 gap-2 flex-wrap">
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
                    {v === 'Espalda' && backUsed && <span className="w-1.5 h-1.5 rounded-full bg-brand" />}
                    {v === 'Frente' && frontUsed && <span className="w-1.5 h-1.5 rounded-full bg-brand" />}
                  </button>
                ))}
              </div>
              <div className="flex gap-3">
                <button
                  onClick={() => setShowGuides(s => !s)}
                  className="flex items-center gap-1.5 text-xs font-semibold text-mocha hover:text-brand transition-colors"
                >
                  {showGuides ? <EyeOff className="w-3.5 h-3.5" /> : <Eye className="w-3.5 h-3.5" />}
                  {showGuides ? 'Ver como quedaría' : 'Mostrar guías'}
                </button>
                <button
                  onClick={reset}
                  className="flex items-center gap-1.5 text-xs font-semibold text-mocha hover:text-brand transition-colors"
                >
                  <RotateCcw className="w-3.5 h-3.5" /> Reiniciar
                </button>
              </div>
            </div>

            <div ref={wrapRef} className="touch-none select-none">
              <ShirtMockup
                color={{ name: base, hex: colors.find(c => c.name === base)?.hex ?? '#CCCCCC' }}
                view={view}
                placement={placement}
                scale={side.scale}
                rotation={side.rotation}
                offsetX={side.offsetX}
                offsetY={side.offsetY}
                text={side.text}
                font={side.font}
                ink={side.ink}
                image={side.image}
                showGuides={showGuides}
                onImagePointerDown={side.image ? e => onPointerDown(e, 'image') : undefined}
                onTextPointerDown={side.text.trim() ? e => onPointerDown(e, 'text') : undefined}
                onPointerMove={onPointerMove}
                onPointerUp={onPointerUp}
              />
            </div>

            <p className="text-center text-xs text-mocha/80 mt-2">
              {showGuides ? 'Arrastra la imagen o el texto para moverlos. La línea punteada no aparece en la prenda final.' : 'Vista previa real: sin línea punteada.'}
            </p>

            <div className="mt-6 grid grid-cols-2 gap-3 text-sm">
              <div className="rounded-xl bg-bone border border-border p-3 text-center">
                <p className="text-xs text-mocha">Precio estimado</p>
                <p className="font-display text-xl font-bold text-brand">{formatPrice(finalUnit, currency)}</p>
              </div>
              <div className="rounded-xl bg-bone border border-border p-3 text-center">
                <p className="text-xs text-mocha">Lados usados</p>
                <p className="font-semibold">
                  {frontUsed && backUsed ? 'Frente + espalda' : backUsed ? 'Solo espalda' : 'Solo frente'}
                </p>
              </div>
            </div>
            {backUsed && (
              <p className="text-[11px] text-mocha text-center mt-2">
                Diseño a dos lados: +{formatPrice(BACK_PRICE, currency)} por el estampado de la espalda.
              </p>
            )}
          </div>

          {/* Controls */}
          <div className="space-y-5">
            <div className="bg-white rounded-2xl border border-border p-5">
              <p className="text-xs font-semibold uppercase tracking-wider text-mocha mb-2">1. Color base</p>
              <div className="flex flex-wrap gap-2">
                {colors.map(c => (
                  <button
                    key={c.id}
                    onClick={() => setBase(c.name)}
                    title={c.name}
                    className={`w-9 h-9 rounded-full border-2 transition-all ${
                      base === c.name ? 'border-brand scale-110 shadow-card' : 'border-border hover:scale-105'
                    }`}
                    style={{ backgroundColor: c.hex }}
                  />
                ))}
                <span className="self-center text-sm text-mocha ml-1">{base}</span>
              </div>
            </div>

            <div className="bg-white rounded-2xl border border-border p-5">
              <p className="text-xs font-semibold uppercase tracking-wider text-mocha mb-2">
                2. Tu imagen {frontUsed && backUsed ? '' : `(lado actual: ${view === 'Frente' ? 'frente' : 'espalda'})`}
              </p>
              <input ref={fileRef} type="file" accept="image/*" onChange={onFile} className="hidden" id="dtf-upload" />
              <div className="flex gap-2">
                <label
                  htmlFor="dtf-upload"
                  className="flex-1 flex items-center justify-center gap-2 rounded-xl border-2 border-dashed border-border py-3 text-sm font-semibold text-mocha hover:border-brand hover:text-brand cursor-pointer transition-colors"
                >
                  <Upload className="w-4 h-4" />
                  {side.image ? 'Cambiar imagen' : 'Subir desde mi dispositivo'}
                </label>
                {side.image && (
                  <button
                    onClick={() => setSide({ image: null })}
                    className="px-3 rounded-xl border border-border text-mocha hover:text-brand transition-colors"
                    aria-label="Quitar imagen"
                  >
                    <Trash2 className="w-4 h-4" />
                  </button>
                )}
              </div>
              <p className="text-xs text-mocha mt-2 flex items-center gap-1">
                <ImagePlus className="w-3.5 h-3.5" /> PNG o JPG. Puedes usar imagen y texto a la vez.
              </p>
            </div>

            <div className="bg-white rounded-2xl border border-border p-5">
              <p className="text-xs font-semibold uppercase tracking-wider text-mocha mb-2">3. Texto y tipografía</p>
              <input
                type="text"
                value={side.text}
                onChange={e => setSide({ text: e.target.value })}
                placeholder="Escribe tu frase"
                maxLength={24}
                className="w-full rounded-xl border border-border bg-bone px-3 py-2 text-sm focus:outline-none focus:ring-2 focus:ring-brand/40"
              />
              <div className="mt-3 grid grid-cols-2 gap-3">
                <select
                  value={side.font}
                  onChange={e => setSide({ font: e.target.value })}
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
                      onClick={() => setSide({ ink: c })}
                      aria-label={`Tinta ${c}`}
                      className={`w-6 h-6 rounded-full border-2 transition-all ${
                        side.ink === c ? 'border-brand scale-110' : 'border-border'
                      }`}
                      style={{ backgroundColor: c }}
                    />
                  ))}
                </div>
              </div>
            </div>

            <div className="bg-white rounded-2xl border border-border p-5">
              <p className="text-xs font-semibold uppercase tracking-wider text-mocha mb-3 flex items-center gap-1.5">
                <Move className="w-3.5 h-3.5" /> Ajustar diseño (lado actual: {view === 'Frente' ? 'frente' : 'espalda'})
              </p>
              <label className="text-xs font-semibold text-mocha flex items-center justify-between mb-1">
                <span className="flex items-center gap-1"><Maximize2 className="w-3 h-3" /> Tamaño</span>
                <span className="text-espresso">{Math.round(side.scale)}%</span>
              </label>
              <input
                type="range"
                min={15}
                max={100}
                value={side.scale}
                onChange={e => setSide({ scale: Number(e.target.value) })}
                className="w-full accent-[#E85D04]"
              />
              <label className="text-xs font-semibold text-mocha flex items-center justify-between mb-1 mt-3">
                Rotación
                <span className="text-espresso">{Math.round(side.rotation)}°</span>
              </label>
              <input
                type="range"
                min={-45}
                max={45}
                value={side.rotation}
                onChange={e => setSide({ rotation: Number(e.target.value) })}
                className="w-full accent-[#E85D04]"
              />
              <p className="text-[11px] text-mocha mt-2">
                Arrastra el diseño sobre la camiseta para moverlo a tu gusto.
              </p>
            </div>

            <div className="bg-white rounded-2xl border border-border p-5">
              <p className="text-xs font-semibold uppercase tracking-wider text-mocha mb-2">4. Talla</p>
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
                  <Type className="w-5 h-5" /> Agregar diseño al carrito · {formatPrice(finalUnit, currency)}
                </>
              )}
            </button>
          </div>
        </div>
      </div>
    </section>
  );
}

function priceForSide(s: DesignSideState, factor: number): number {
  if (s.image == null && s.text.trim() === '') return 0;
  return Math.round((3500 * ((s.scale + Math.abs(s.rotation) / 3) / 25) * factor) / 100) * 100;
}
