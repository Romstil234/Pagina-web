import { Shirt, ShoppingBag, ShieldCheck, Coins } from 'lucide-react';
import type { Currency } from '../data';

interface HeaderProps {
  currency: Currency;
  onCurrencyChange: (c: Currency) => void;
  cartCount: number;
  onOpenCart: () => void;
  onOpenAdmin: () => void;
}

export default function Header({ currency, onCurrencyChange, cartCount, onOpenCart, onOpenAdmin }: HeaderProps) {
  return (
    <header className="sticky top-0 z-40 bg-bone/90 backdrop-blur border-b border-border">
      <div className="max-w-6xl mx-auto px-4 sm:px-6 h-16 flex items-center justify-between gap-3">
        <a href="#top" className="flex items-center gap-2 shrink-0">
          <span className="w-9 h-9 rounded-full bg-brand grid place-items-center text-white">
            <Shirt className="w-5 h-5" />
          </span>
          <span className="font-display font-bold text-xl tracking-tight">Romstil</span>
          <span className="hidden sm:inline text-[10px] font-semibold uppercase tracking-widest text-brand bg-linen border border-peach rounded-full px-2 py-0.5">
            DTF
          </span>
        </a>

        <nav className="hidden md:flex items-center gap-6 text-sm font-medium text-mocha">
          <a href="#catalogo" className="hover:text-brand transition-colors">Catálogo</a>
          <a href="#personalizador" className="hover:text-brand transition-colors">Personalizador</a>
          <a href="#mayorista" className="hover:text-brand transition-colors">Mayorista</a>
        </nav>

        <div className="flex items-center gap-2 sm:gap-3">
          <div className="flex items-center rounded-full border border-border bg-white p-0.5" role="group" aria-label="Moneda">
            <Coins className="w-3.5 h-3.5 text-mocha ml-1.5 hidden sm:block" />
            {(['COP', 'USD'] as Currency[]).map(c => (
              <button
                key={c}
                onClick={() => onCurrencyChange(c)}
                className={`px-2.5 py-1 rounded-full text-xs font-semibold transition-colors ${
                  currency === c ? 'bg-espresso text-bone' : 'text-mocha hover:text-espresso'
                }`}
              >
                {c === 'COP' ? 'COP $' : 'USD $'}
              </button>
            ))}
          </div>

          <button
            onClick={onOpenAdmin}
            className="p-2 rounded-full border border-border bg-white text-mocha hover:text-brand hover:border-brand transition-colors"
            title="Admin"
            aria-label="Panel de administración"
          >
            <ShieldCheck className="w-4.5 h-4.5" />
          </button>

          <button
            onClick={onOpenCart}
            className="relative flex items-center gap-2 bg-espresso text-bone rounded-full pl-4 pr-5 py-2 text-sm font-semibold hover:bg-brand transition-colors"
          >
            <ShoppingBag className="w-4 h-4" />
            <span className="hidden sm:inline">Carrito</span>
            {cartCount > 0 && (
              <span className="absolute -top-1.5 -right-1.5 w-5 h-5 rounded-full bg-brand-light text-white text-[11px] font-bold grid place-items-center animate-pop-in">
                {cartCount}
              </span>
            )}
          </button>
        </div>
      </div>
    </header>
  );
}
