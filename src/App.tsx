import { useMemo, useState } from 'react';
import Header from './components/Header';
import Hero from './components/Hero';
import Catalog from './components/Catalog';
import Customizer from './components/Customizer';
import Wholesale from './components/Wholesale';
import Cart from './components/Cart';
import Admin from './components/Admin';
import { useProducts } from './store';
import { useCart } from './useCart';
import type { Currency, ShirtColorName, Size } from './data';
import { formatPrice } from './data';

export default function App() {
  const { products, setProducts, hero, setHero } = useProducts();
  const { items, add, setQty, remove, clear, subtotal } = useCart();
  const [currency, setCurrency] = useState<Currency>('COP');
  const [cartOpen, setCartOpen] = useState(false);
  const [adminOpen, setAdminOpen] = useState(false);

  const featured = useMemo(() => products.find(p => p.available) ?? products[0], [products]);

  const addProduct = (product: (typeof products)[number], color: ShirtColorName, size: Size) => {
    const finalPrice = product.promoPrice != null && product.promoPrice < product.price ? product.promoPrice : product.price;
    add({
      key: `${product.id}-${color}-${size}`,
      name: product.name,
      detail: `${color} · Talla ${size}`,
      price: finalPrice,
      qty: 1,
      image: product.image,
    });
  };

  const cartCount = items.reduce((n, i) => n + i.qty, 0);

  if (!featured) {
    return (
      <div className="min-h-screen grid place-items-center text-mocha">
        No hay productos en el catálogo. Usa el panel Admin para restaurarlo.
      </div>
    );
  }

  return (
    <div className="min-h-screen">
      <Header
        currency={currency}
        onCurrencyChange={setCurrency}
        cartCount={cartCount}
        onOpenCart={() => setCartOpen(true)}
        onOpenAdmin={() => setAdminOpen(true)}
      />
      <main>
        <Hero
          config={hero}
          featured={featured}
          products={products}
          currency={currency}
          onBuyNow={p => addProduct(p, p.colors[0], p.sizes[0])}
        />
        <Catalog products={products} currency={currency} onAdd={addProduct} />
        <Customizer
          currency={currency}
          onAdd={item => add({ ...item, key: `dtf-${Date.now()}` })}
        />
        <Wholesale currency={currency} />
      </main>

      <footer className="border-t border-border bg-sand/60">
        <div className="max-w-6xl mx-auto px-4 sm:px-6 py-10 grid sm:grid-cols-3 gap-8 text-sm">
          <div>
            <p className="font-display font-bold text-lg mb-2">Romstil</p>
            <p className="text-mocha">Estudio de estampado DTF. Camisetas de algodón pesado hechas para durar.</p>
          </div>
          <div>
            <p className="font-semibold mb-2">Contacto</p>
            <p className="text-mocha">WhatsApp: +57 300 123 4567</p>
            <p className="text-mocha">hola@romstil.co</p>
          </div>
          <div>
            <p className="font-semibold mb-2">Horario</p>
            <p className="text-mocha">Lun a Sáb · 9 am – 6 pm</p>
            <p className="text-mocha">Entregas en toda Colombia</p>
          </div>
        </div>
        <div className="border-t border-border py-4 text-center text-xs text-mocha">
          © {new Date().getFullYear()} Romstil · Estampado DTF de alta durabilidad
        </div>
      </footer>

      <Cart
        open={cartOpen}
        onClose={() => setCartOpen(false)}
        items={items}
        currency={currency}
        subtotal={subtotal}
        setQty={setQty}
        remove={remove}
        clear={clear}
      />
      <Admin
        open={adminOpen}
        onClose={() => setAdminOpen(false)}
        products={products}
        setProducts={setProducts}
        hero={hero}
        setHero={setHero}
      />

      {cartCount > 0 && !cartOpen && (
        <button
          onClick={() => setCartOpen(true)}
          className="fixed bottom-5 right-5 z-40 bg-brand text-white rounded-full shadow-soft px-5 py-3 text-sm font-bold flex items-center gap-2 hover:bg-brand-light transition-colors animate-pop-in"
        >
          {formatPrice(subtotal, currency)} · Ver carrito ({cartCount})
        </button>
      )}
    </div>
  );
}
