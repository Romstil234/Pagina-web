import { ArrowRight, Sparkles, Layers, Ruler, Infinity as InfinityIcon, Star, ShoppingBag, Check } from 'lucide-react';
import { useState } from 'react';
import type { HeroConfig, Product, ShirtColorName, Size } from '../data';
import { SHIRT_COLORS, formatPrice } from '../data';

interface HeroProps {
  config: HeroConfig;
  featured: Product;
  products: Product[];
  currency: 'COP' | 'USD';
  onBuyNow: (product: Product, color: ShirtColorName, size: Size) => void;
}

export default function Hero({ config, featured, products, currency, onBuyNow }: HeroProps) {
  const heroProduct = config.mode === 'producto' ? products.find(p => p.id === config.productId) : undefined;
  const product = heroProduct ?? featured;
  const [size, setSize] = useState<Size>(product.sizes[0]);
  const [added, setAdded] = useState(false);
  const finalPrice = product.promoPrice != null && product.promoPrice < product.price ? product.promoPrice : product.price;

  const buy = () => {
    onBuyNow(product, product.colors[0], size);
    setAdded(true);
    setTimeout(() => setAdded(false), 1200);
  };

  const features = [
    { icon: Sparkles, label: 'Impresión DTF de alta durabilidad' },
    { icon: Layers, label: 'Algodón pesado premium 100%' },
    { icon: Ruler, label: 'Tallas S, M, L y XL' },
    { icon: InfinityIcon, label: 'Sin mínimos: desde 1 unidad' },
  ];

  const promo = config.mode === 'promocion' ? config : null;

  return (
    <section id="top" className="relative overflow-hidden">
      <div className="absolute -top-24 -right-24 w-96 h-96 rounded-full bg-linen blur-3xl pointer-events-none" />
      <div className="absolute top-40 -left-32 w-80 h-80 rounded-full bg-peach/50 blur-3xl pointer-events-none" />

      <div className="max-w-6xl mx-auto px-4 sm:px-6 py-14 sm:py-20 grid lg:grid-cols-2 gap-12 items-center">
        <div className="animate-fade-up">
          <span className="inline-flex items-center gap-2 text-xs font-semibold uppercase tracking-widest text-brand bg-linen border border-peach rounded-full px-3 py-1 mb-5">
            <Sparkles className="w-3.5 h-3.5" />
            Estudio DTF · Estilo urbano
          </span>
          <h1 className="font-display text-4xl sm:text-5xl lg:text-6xl font-bold leading-[1.1] tracking-tight">
            {promo ? (
              promo.title
            ) : (
              <>Camisetas que <span className="text-brand">cuentan tu historia</span>, estampadas para durar.</>
            )}
          </h1>
          <p className="mt-5 text-lg text-mocha leading-relaxed max-w-lg">
            {promo ? (
              promo.text
            ) : (
              <>
                Impresión DTF (Direct to Film) con colores vivos que resisten lavada tras lavada.
                Diseña la tuya desde una unidad, sin mínimos y con entrega rápida en toda Colombia.
              </>
            )}
          </p>
          <div className="mt-8 flex flex-wrap gap-3">
            {promo ? (
              <a
                href="#catalogo"
                className="inline-flex items-center gap-2 bg-brand text-white rounded-full px-6 py-3 font-semibold hover:bg-brand-light transition-colors shadow-soft"
              >
                Ver catálogo
                <ArrowRight className="w-4 h-4" />
              </a>
            ) : (
              <>
                <a
                  href="#catalogo"
                  className="inline-flex items-center gap-2 bg-brand text-white rounded-full px-6 py-3 font-semibold hover:bg-brand-light transition-colors shadow-soft"
                >
                  Ver catálogo
                  <ArrowRight className="w-4 h-4" />
                </a>
                <a
                  href="#personalizador"
                  className="inline-flex items-center gap-2 bg-white border border-border text-espresso rounded-full px-6 py-3 font-semibold hover:border-brand hover:text-brand transition-colors"
                >
                  Personalizar la mía
                </a>
              </>
            )}
          </div>
          {!promo && (
            <ul className="mt-10 grid grid-cols-1 sm:grid-cols-2 gap-3 text-sm text-mocha">
              {features.map(({ icon: Icon, label }) => (
                <li key={label} className="flex items-center gap-2">
                  <span className="w-7 h-7 rounded-full bg-white border border-border grid place-items-center text-brand shrink-0">
                    <Icon className="w-3.5 h-3.5" />
                  </span>
                  {label}
                </li>
              ))}
            </ul>
          )}
        </div>

        <div className="relative animate-fade-up" style={{ animationDelay: '0.15s' }}>
          {promo ? (
            <div className="relative rounded-3xl overflow-hidden border border-border shadow-soft bg-sand">
              <img src={promo.image} alt={promo.title} className="w-full aspect-[4/5] object-cover" loading="eager" />
              <span className="absolute top-4 left-4 bg-brand text-white text-xs font-bold uppercase tracking-wider rounded-full px-3 py-1.5 shadow-soft">
                Promoción
              </span>
            </div>
          ) : (
            <div className="relative rounded-3xl overflow-hidden border border-border shadow-soft bg-sand">
              <img src={product.image} alt={product.name} className="w-full aspect-[4/5] object-cover" loading="eager" />
              <span className="absolute top-4 left-4 bg-brand text-white text-xs font-bold uppercase tracking-wider rounded-full px-3 py-1.5 shadow-soft">
                Destacada
              </span>
              <div className="absolute bottom-0 inset-x-0 bg-gradient-to-t from-espresso/90 to-transparent p-5 pt-14">
                <div className="flex items-end justify-between gap-4">
                  <div>
                    <p className="text-bone font-display text-2xl font-bold">{product.name}</p>
                    <div className="flex items-center gap-2 text-peach text-sm mt-1">
                      <span className="font-display text-lg font-bold">{formatPrice(finalPrice, currency)}</span>
                      {finalPrice < product.price && (
                        <span className="line-through opacity-70">{formatPrice(product.price, currency)}</span>
                      )}
                    </div>
                    <div className="flex items-center gap-1.5 text-peach text-xs mt-0.5">
                      <Star className="w-3.5 h-3.5 fill-peach" />
                      {product.rating} · {product.reviews} reseñas
                    </div>
                  </div>
                  <div className="flex flex-col items-end gap-2 shrink-0">
                    <div className="flex gap-1">
                      {product.sizes.map(s => (
                        <button
                          key={s}
                          onClick={() => setSize(s)}
                          className={`min-w-8 px-2 py-1 rounded-lg text-xs font-bold border transition-colors ${
                            size === s
                              ? 'bg-bone text-espresso border-bone'
                              : 'bg-white/10 text-bone border-bone/40 hover:bg-white/20'
                          }`}
                        >
                          {s}
                        </button>
                      ))}
                    </div>
                    <button
                      onClick={buy}
                      disabled={!product.available}
                      className={`flex items-center gap-2 rounded-full px-4 py-2 text-sm font-bold transition-colors ${
                        product.available
                          ? added
                            ? 'bg-olive text-white'
                            : 'bg-bone text-espresso hover:bg-white'
                          : 'bg-white/20 text-bone/60 cursor-not-allowed'
                      }`}
                    >
                      {added ? <Check className="w-4 h-4" /> : <ShoppingBag className="w-4 h-4" />}
                      {added ? '¡Agregada!' : product.available ? 'Comprar ahora' : 'Agotada'}
                    </button>
                  </div>
                </div>
              </div>
            </div>
          )}
        </div>
      </div>
    </section>
  );
}
