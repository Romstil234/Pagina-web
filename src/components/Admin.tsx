import { useEffect, useRef, useState } from 'react';
import { X, Lock, LogOut, Mail, Plus, Trash2, Tag, RotateCcw, Upload, Percent, Eye, EyeOff, Receipt, Boxes, BarChart3, Shirt as ShirtIcon, FileText, FileCheck2, RefreshCw } from 'lucide-react';
import type { CategoryName, Product } from '../data';
import { CATEGORIES } from '../data';
import { INITIAL_PRODUCTS } from '../store';
import { supabase } from '../lib/supabase';
import SalesTab from './admin/SalesTab';
import InventoryTab from './admin/InventoryTab';
import SummaryTab from './admin/SummaryTab';

interface AdminProps {
  open: boolean;
  onClose: () => void;
  products: Product[];
  setProducts: (p: Product[]) => void;
}

interface AdminPanelProps {
  products: Product[];
  setProducts: (p: Product[]) => void;
  onClose: () => void;
  onSignOut: () => void;
}

type Mode = 'login' | 'panel';
type TabId = 'ventas' | 'inventario' | 'resumen' | 'catalogo' | 'certificado';

const TABS: { id: TabId; label: string; icon: typeof Receipt }[] = [
  { id: 'ventas', label: 'Ventas', icon: Receipt },
  { id: 'inventario', label: 'Inventario', icon: Boxes },
  { id: 'resumen', label: 'Resumen', icon: BarChart3 },
  { id: 'catalogo', label: 'Catálogo', icon: ShirtIcon },
  { id: 'certificado', label: 'Certificado', icon: FileText },
];

const CERT_PATH = 'certificado-bancario.pdf';

function CertificateTab() {
  const [exists, setExists] = useState<boolean | null>(null);
  const [busy, setBusy] = useState(false);
  const [notice, setNotice] = useState<{ type: 'ok' | 'error'; text: string } | null>(null);
  const fileRef = useRef<HTMLInputElement>(null);

  const checkExists = () => {
    supabase.storage
      .from('certificados')
      .list('', { search: CERT_PATH })
      .then(({ data, error }) => {
        if (error) {
          setExists(null);
          setNotice({ type: 'error', text: 'No se pudo verificar el certificado. Intenta de nuevo.' });
          return;
        }
        setExists(!!data && data.some(f => f.name === CERT_PATH));
      })
      .catch(() => {
        setExists(null);
        setNotice({ type: 'error', text: 'No se pudo verificar el certificado. Intenta de nuevo.' });
      });
  };

  useEffect(() => {
    checkExists();
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, []);

  const upload = async (file: File) => {
    setBusy(true);
    setNotice(null);
    const { error } = await supabase.storage
      .from('certificados')
      .upload(CERT_PATH, file, { contentType: 'application/pdf', upsert: true });
    setBusy(false);
    if (error) {
      setNotice({ type: 'error', text: 'No se pudo subir el PDF. Verifica que sea un archivo PDF válido.' });
      return;
    }
    setNotice({ type: 'ok', text: 'Certificado actualizado. Los clientes ya pueden descargarlo.' });
    setExists(true);
  };

  const remove = async () => {
    setBusy(true);
    setNotice(null);
    const { error } = await supabase.storage.from('certificados').remove([CERT_PATH]);
    setBusy(false);
    if (error) {
      setNotice({ type: 'error', text: 'No se pudo eliminar el certificado. Intenta de nuevo.' });
      return;
    }
    setExists(false);
    setNotice({ type: 'ok', text: 'Certificado eliminado.' });
  };

  const onFile = (e: React.ChangeEvent<HTMLInputElement>) => {
    const file = e.target.files?.[0];
    if (file) upload(file);
    if (fileRef.current) fileRef.current.value = '';
  };

  return (
    <div className="space-y-4">
      <h3 className="font-display text-xl font-bold">Certificado bancario</h3>
      <p className="text-sm text-mocha">
        Sube el certificado bancario de la empresa en PDF. Los clientes empresa podrán descargarlo
        desde el carrito al hacer su pedido.
      </p>

      <div className="rounded-2xl border border-border bg-white p-4 space-y-3">
        <div className="flex items-center gap-2">
          {exists === null ? (
            <p className="text-sm text-mocha">Verificando certificado…</p>
          ) : exists ? (
            <p className="text-sm font-semibold text-olive flex items-center gap-1.5">
              <FileCheck2 className="w-4 h-4" /> Certificado cargado
            </p>
          ) : (
            <p className="text-sm font-semibold text-mocha flex items-center gap-1.5">
              <FileText className="w-4 h-4" /> Aún no hay certificado subido
            </p>
          )}
        </div>

        <input
          ref={fileRef}
          type="file"
          accept="application/pdf"
          onChange={onFile}
          disabled={busy}
          className="hidden"
          id="cert-upload"
        />
        <label
          htmlFor="cert-upload"
          className={`flex items-center justify-center gap-2 w-full rounded-xl py-2.5 text-sm font-bold transition-colors ${
            busy
              ? 'bg-mocha/30 text-bone cursor-wait'
              : exists
                ? 'bg-espresso text-bone hover:bg-brand cursor-pointer'
                : 'bg-brand text-white hover:bg-brand-light cursor-pointer'
          }`}
        >
          {busy ? <RefreshCw className="w-4 h-4 animate-spin" /> : <Upload className="w-4 h-4" />}
          {busy ? 'Procesando…' : exists ? 'Reemplazar certificado (PDF)' : 'Subir certificado (PDF)'}
        </label>

        {exists && (
          <div className="flex gap-2">
            <a
              href={supabase.storage.from('certificados').getPublicUrl(CERT_PATH).data.publicUrl}
              target="_blank"
              rel="noopener noreferrer"
              className="flex-1 flex items-center justify-center gap-2 rounded-xl border border-border bg-bone py-2 text-sm font-semibold text-espresso hover:border-brand hover:text-brand transition-colors"
            >
              <FileText className="w-4 h-4" /> Ver PDF actual
            </a>
            <button
              onClick={remove}
              disabled={busy}
              className="flex items-center justify-center gap-2 rounded-xl border border-red-200 bg-red-50 px-3 py-2 text-sm font-semibold text-red-600 hover:bg-red-100 transition-colors disabled:opacity-50"
            >
              <Trash2 className="w-4 h-4" /> Eliminar
            </button>
          </div>
        )}
      </div>

      {notice && (
        <p className={`text-sm ${notice.type === 'ok' ? 'text-olive' : 'text-red-600'}`}>{notice.text}</p>
      )}
    </div>
  );}

function EmailLogin({ onUnlock, onClose }: { onUnlock: () => void; onClose: () => void }) {
  const [email, setEmail] = useState('');
  const [password, setPassword] = useState('');
  const [error, setError] = useState<string | null>(null);
  const [loading, setLoading] = useState(false);

  const submit = async () => {
    if (!supabase) {
      setError('La base de datos no está conectada a este proyecto todavía.');
      return;
    }
    setLoading(true);
    setError(null);
    const { error: err } = await supabase.auth.signInWithPassword({ email, password });
    setLoading(false);
    if (err) {
      setError('Correo o contraseña incorrectos');
      return;
    }
    onUnlock();
  };

  return (
    <div className="p-6 space-y-4">
      <div className="w-12 h-12 rounded-full bg-linen border border-peach grid place-items-center text-brand mx-auto">
        <Lock className="w-5 h-5" />
      </div>
      <h3 className="font-display text-xl font-bold text-center">Panel de administración</h3>
      <p className="text-sm text-mocha text-center">Ingresa con tu cuenta de administrador.</p>
      <div>
        <label htmlFor="admin-email" className="block text-xs font-semibold text-mocha mb-1">Correo</label>
        <input
          id="admin-email"
          type="email"
          autoComplete="email"
          autoFocus
          value={email}
          onChange={e => { setEmail(e.target.value); setError(null); }}
          onKeyDown={e => e.key === 'Enter' && submit()}
          placeholder="admin@romstil.co"
          className={`w-full rounded-xl border-2 bg-bone px-3 py-2.5 text-base focus:outline-none focus:ring-2 focus:ring-brand/40 ${
            error ? 'border-red-400' : 'border-border'
          }`}
        />
      </div>
      <div>
        <label htmlFor="admin-password" className="block text-xs font-semibold text-mocha mb-1">Contraseña</label>
        <input
          id="admin-password"
          type="password"
          autoComplete="current-password"
          value={password}
          onChange={e => { setPassword(e.target.value); setError(null); }}
          onKeyDown={e => e.key === 'Enter' && submit()}
          placeholder="••••••••"
          className={`w-full rounded-xl border-2 bg-bone px-3 py-2.5 text-base focus:outline-none focus:ring-2 focus:ring-brand/40 ${
            error ? 'border-red-400' : 'border-border'
          }`}
        />
      </div>
      {error && <p className="text-sm text-red-600 text-center">{error}</p>}
      <button
        onClick={submit}
        disabled={loading || !email || !password}
        className="w-full min-h-[48px] bg-brand text-white rounded-xl py-3 font-bold hover:bg-brand-light transition-colors disabled:opacity-50"
      >
        {loading ? 'Ingresando…' : 'Ingresar'}
      </button>
      <button onClick={onClose} className="w-full text-sm text-mocha hover:text-espresso">
        Cancelar
      </button>
    </div>
  );
}

const EMPTY_DRAFT = {
  name: '',
  category: 'Urbano' as CategoryName,
  price: '',
  tag: '',
  image: '',
  promo: false,
  promoPrice: '',
};

function AdminPanel({ products, setProducts, onSignOut }: AdminPanelProps) {
  const [tab, setTab] = useState<TabId>('ventas');
  const [draft, setDraft] = useState(EMPTY_DRAFT);
  const [confirmReset, setConfirmReset] = useState(false);
  const fileRef = useRef<HTMLInputElement>(null);

  const addProduct = () => {
    const price = Number(draft.price);
    if (!draft.name.trim() || !price || price <= 0) return;
    const p: Product = {
      id: `adm-${Date.now()}`,
      name: draft.name.trim(),
      category: draft.category,
      price,
      tag: draft.tag.trim() || undefined,
      image: draft.image || 'https://images.pexels.com/photos/15258903/pexels-photo-15258903.png?auto=compress&cs=tinysrgb&h=900&w=700',
      colors: ['Blanco', 'Negro', 'Beige Arena'],
      size: draft.category,
      sizes: ['S', 'M', 'L', 'XL'],
      rating: 4.8,
      reviews: 0,
      available: true,
      promoPrice: draft.promo && Number(draft.promoPrice) > 0 ? Number(draft.promoPrice) : null,
    };
    setProducts([p, ...products]);
    setDraft(EMPTY_DRAFT);
    if (fileRef.current) fileRef.current.value = '';
  };

  const update = (id: string, patch: Partial<Product>) => {
    setProducts(products.map(p => (p.id === id ? { ...p, ...patch } : p)));
  };

  const removeProduct = (id: string) => {
    setProducts(products.filter(p => p.id !== id));
  };

  const onFile = (e: React.ChangeEvent<HTMLInputElement>) => {
    const file = e.target.files?.[0];
    if (!file) return;
    const reader = new FileReader();
    reader.onload = () => setDraft(d => ({ ...d, image: reader.result as string }));
    reader.readAsDataURL(file);
  };

  const resetCatalog = () => {
    setProducts(INITIAL_PRODUCTS);
    setConfirmReset(false);
  };

  return (
    <div className="p-5 space-y-5 overflow-y-auto max-h-[80vh]">
      <div role="tablist" aria-label="Secciones del panel" className="grid grid-cols-5 gap-1.5 sticky top-0 bg-bone z-10 pt-1 pb-2">
        {TABS.map(({ id, label, icon: Icon }) => (
          <button
            key={id}
            role="tab"
            aria-selected={tab === id}
            onClick={() => setTab(id)}
            className={`flex flex-col items-center gap-1 min-h-[52px] rounded-xl text-[11px] font-bold border transition-colors ${
              tab === id ? 'bg-espresso text-bone border-espresso' : 'bg-white text-espresso border-border hover:border-brand'
            }`}
          >
            <Icon className="w-4 h-4" />
            {label}
          </button>
        ))}
      </div>

      {tab === 'catalogo' && (
      <>
      <div className="flex items-center justify-between">
        <h3 className="font-display text-xl font-bold">Gestión de catálogo</h3>
        <button
          onClick={resetCatalog}
          className="flex items-center gap-1.5 text-xs font-semibold text-mocha hover:text-brand transition-colors"
        >
          <RotateCcw className="w-3.5 h-3.5" />
          {confirmReset ? 'Confirmar restauración' : 'Restaurar catálogo inicial'}
        </button>
      </div>

      {/* Add product (catalog tab content) */}
      <div className="rounded-2xl border border-border bg-bone p-4 space-y-3">
        <p className="text-xs font-semibold uppercase tracking-wider text-mocha flex items-center gap-1.5">
          <Plus className="w-3.5 h-3.5" /> Agregar nueva camiseta
        </p>
        <input
          value={draft.name}
          onChange={e => setDraft(d => ({ ...d, name: e.target.value }))}
          placeholder="Nombre de la camiseta"
          className="w-full rounded-xl border border-border bg-white px-3 py-2 text-sm focus:outline-none focus:ring-2 focus:ring-brand/40"
        />
        <div className="grid grid-cols-2 gap-2">
          <select
            value={draft.category}
            onChange={e => setDraft(d => ({ ...d, category: e.target.value as CategoryName }))}
            className="rounded-xl border border-border bg-white px-3 py-2 text-sm focus:outline-none focus:ring-2 focus:ring-brand/40"
          >
            {CATEGORIES.filter(c => c !== 'Todos').map(c => (
              <option key={c} value={c}>{c}</option>
            ))}
          </select>
          <input
            value={draft.price}
            onChange={e => setDraft(d => ({ ...d, price: e.target.value.replace(/\D/g, '') }))}
            placeholder="Precio COP"
            inputMode="numeric"
            className="rounded-xl border border-border bg-white px-3 py-2 text-sm focus:outline-none focus:ring-2 focus:ring-brand/40"
          />
        </div>
        <input
          value={draft.tag}
          onChange={e => setDraft(d => ({ ...d, tag: e.target.value }))}
          placeholder="Etiqueta (opcional, ej: Nueva)"
          className="w-full rounded-xl border border-border bg-white px-3 py-2 text-sm focus:outline-none focus:ring-2 focus:ring-brand/40"
        />
        <div className="flex gap-2">
          <input
            value={draft.image.startsWith('data:') ? 'Imagen cargada desde archivo' : draft.image}
            onChange={e => setDraft(d => ({ ...d, image: e.target.value }))}
            placeholder="URL de imagen"
            readOnly={draft.image.startsWith('data:')}
            className="flex-1 rounded-xl border border-border bg-white px-3 py-2 text-sm focus:outline-none focus:ring-2 focus:ring-brand/40"
          />
          <input ref={fileRef} type="file" accept="image/*" onChange={onFile} className="hidden" id="admin-upload" />
          <label
            htmlFor="admin-upload"
            className="shrink-0 flex items-center gap-1.5 rounded-xl border border-border bg-white px-3 text-sm font-semibold text-mocha hover:text-brand hover:border-brand cursor-pointer transition-colors"
          >
            <Upload className="w-4 h-4" /> Archivo
          </label>
        </div>
        <div className="flex items-center gap-3">
          <label className="flex items-center gap-2 text-sm font-semibold">
            <input
              type="checkbox"
              checked={draft.promo}
              onChange={e => setDraft(d => ({ ...d, promo: e.target.checked }))}
              className="accent-[#E85D04] w-4 h-4"
            />
            Activar promo
          </label>
          {draft.promo && (
            <input
              value={draft.promoPrice}
              onChange={e => setDraft(d => ({ ...d, promoPrice: e.target.value.replace(/\D/g, '') }))}
              placeholder="Precio rebajado COP"
              inputMode="numeric"
              className="flex-1 rounded-xl border border-border bg-white px-3 py-2 text-sm focus:outline-none focus:ring-2 focus:ring-brand/40"
            />
          )}
        </div>
        <button
          onClick={addProduct}
          disabled={!draft.name.trim() || !Number(draft.price)}
          className="w-full bg-espresso text-bone rounded-xl py-2.5 text-sm font-bold hover:bg-brand transition-colors disabled:opacity-40 disabled:cursor-not-allowed"
        >
          Agregar al catálogo
        </button>
      </div>

      {/* Product list */}
      <div className="space-y-2">
        {products.map(p => {
          const hasPromo = p.promoPrice != null && p.promoPrice < p.price;
          return (
            <div key={p.id} className="rounded-xl border border-border bg-white p-3 flex gap-3 items-center">
              <img src={p.image} alt="" className="w-12 h-14 rounded-lg object-cover bg-sand shrink-0" />
              <div className="flex-1 min-w-0">
                <p className="font-semibold text-sm truncate">{p.name}</p>
                <p className="text-xs text-mocha">{p.category} · ${p.price.toLocaleString('es-CO')} COP</p>
                <div className="flex items-center gap-2 mt-1.5">
                  <button
                    onClick={() => update(p.id, { promoPrice: hasPromo ? null : Math.round(p.price * 0.8) })}
                    className={`flex items-center gap-1 text-[11px] font-bold rounded-full px-2 py-0.5 transition-colors ${
                      hasPromo ? 'bg-brand text-white' : 'bg-linen text-brand border border-peach hover:bg-peach/50'
                    }`}
                  >
                    <Percent className="w-3 h-3" /> {hasPromo ? `-${Math.round((1 - p.promoPrice! / p.price) * 100)}% activa` : 'Activar promo -20%'}
                  </button>
                  {hasPromo && (
                    <input
                      value={p.promoPrice ?? ''}
                      onChange={e => update(p.id, { promoPrice: Number(e.target.value.replace(/\D/g, '')) || 0 })}
                      inputMode="numeric"
                      className="w-24 rounded-lg border border-peach bg-linen px-2 py-0.5 text-xs font-semibold focus:outline-none focus:ring-2 focus:ring-brand/40"
                      aria-label={`Precio promocional de ${p.name}`}
                    />
                  )}
                </div>
              </div>
              <div className="flex flex-col gap-1.5 items-end shrink-0">
                <button
                  onClick={() => update(p.id, { available: !p.available })}
                  className={`flex items-center gap-1 text-[11px] font-bold rounded-full px-2.5 py-1 transition-colors ${
                    p.available ? 'bg-olive/10 text-olive border border-olive/30' : 'bg-red-50 text-red-600 border border-red-200'
                  }`}
                >
                  {p.available ? <Eye className="w-3 h-3" /> : <EyeOff className="w-3 h-3" />}
                  {p.available ? 'Disponible' : 'No disponible'}
                </button>
                <button
                  onClick={() => removeProduct(p.id)}
                  className="p-1.5 rounded-lg text-mocha hover:text-red-600 hover:bg-red-50 transition-colors"
                  aria-label={`Eliminar ${p.name}`}
                >
                  <Trash2 className="w-4 h-4" />
                </button>
              </div>
            </div>
          );
        })}
      </div>

      <p className="text-xs text-mocha flex items-center gap-1.5 pb-2">
        <Tag className="w-3.5 h-3.5" /> Los cambios se guardan automáticamente en este dispositivo.
      </p>
      </>
      )}

      {tab === 'ventas' && <SalesTab products={products} configured={true} />}
      {tab === 'inventario' && <InventoryTab products={products} configured={true} />}
      {tab === 'resumen' && <SummaryTab products={products} configured={true} />}
      {tab === 'certificado' && <CertificateTab />}

      <button
        onClick={onSignOut}
        className="w-full min-h-[48px] flex items-center justify-center gap-2 rounded-xl border border-border bg-white text-espresso font-bold hover:border-brand hover:text-brand transition-colors"
      >
        <LogOut className="w-4 h-4" /> Cerrar sesión
      </button>
    </div>
  );
}

export default function Admin({ open, onClose, products, setProducts }: AdminProps) {
  const [mode, setMode] = useState<Mode | null>(null);

  // Track the Supabase session: keep the panel open across reloads and on sign-out.
  useEffect(() => {
    if (!supabase) {
      setMode('login');
      return;
    }
    supabase.auth.getSession().then(({ data: { session } }) => {
      setMode(session ? 'panel' : 'login');
    });
    const { data: { subscription } } = supabase.auth.onAuthStateChange((_event, session) => {
      setMode(session ? 'panel' : 'login');
    });
    return () => subscription.unsubscribe();
  }, []);

  if (!open || mode === null) return null;

  const signOut = async () => {
    if (supabase) await supabase.auth.signOut();
    setMode('login');
  };

  return (
    <div className="fixed inset-0 z-[60] bg-espresso/60 backdrop-blur-sm grid place-items-center p-4 animate-fade-in" onClick={onClose}>
      <div
        className="bg-bone rounded-3xl shadow-soft w-full max-w-md max-h-[90vh] overflow-hidden animate-pop-in relative"
        onClick={e => e.stopPropagation()}
      >
        <button
          onClick={onClose}
          className="absolute top-4 right-4 p-2 rounded-full hover:bg-sand transition-colors z-10"
          aria-label="Cerrar"
        >
          <X className="w-5 h-5" />
        </button>
        {mode === 'login' ? (
          <EmailLogin onUnlock={() => setMode('panel')} onClose={onClose} />
        ) : (
          <AdminPanel products={products} setProducts={setProducts} onClose={onClose} onSignOut={signOut} />
        )}
      </div>
    </div>
  );
}
