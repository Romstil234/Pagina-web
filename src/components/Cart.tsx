import { useEffect, useState } from 'react';
import { X, Trash2, Minus, Plus, Copy, Check, MessageCircle, Banknote, Smartphone, KeyRound, Building2, Shirt as ShirtIcon, Download, FileText, Briefcase } from 'lucide-react';
import type { CartItem, Currency } from '../data';
import { BREB_KEY, NEQUI_PHONE, formatPrice, whatsappLink } from '../data';
import type { ShirtColor } from '../data';
import { supabase } from '../lib/supabase';
import QRCode from './QRCode';

type PayMethod = 'nequi' | 'breb' | 'efectivo';

interface CartProps {
  open: boolean;
  onClose: () => void;
  items: CartItem[];
  currency: Currency;
  subtotal: number;
  colors: ShirtColor[];
  setQty: (key: string, qty: number) => void;
  remove: (key: string) => void;
  clear: () => void;
}

function CopyButton({ value }: { value: string }) {
  const [copied, setCopied] = useState(false);
  return (
    <button
      onClick={() => {
        navigator.clipboard?.writeText(value).catch(() => {});
        setCopied(true);
        setTimeout(() => setCopied(false), 1500);
      }}
      className={`flex items-center gap-1.5 rounded-full px-3 py-1.5 text-xs font-bold transition-colors ${
        copied ? 'bg-olive text-white' : 'bg-espresso text-bone hover:bg-brand'
      }`}
    >
      {copied ? <Check className="w-3.5 h-3.5" /> : <Copy className="w-3.5 h-3.5" />}
      {copied ? 'Copiado' : 'Copiar'}
    </button>
  );
}

export default function Cart({ open, onClose, items, currency, subtotal, colors, setQty, remove, clear }: CartProps) {
  const [method, setMethod] = useState<PayMethod>('nequi');
  const [isCompany, setIsCompany] = useState(false);
  const [companyName, setCompanyName] = useState('');
  const [companyNit, setCompanyNit] = useState('');
  const [certExists, setCertExists] = useState(false);
  const CERT_PATH = 'certificado-bancario.pdf';

  useEffect(() => {
    if (!open) return;
    let active = true;
    supabase.storage
      .from('certificados')
      .list('', { search: CERT_PATH })
      .then(({ data }) => {
        if (active) setCertExists(!!data && data.some(f => f.name === CERT_PATH));
      })
      .catch(() => {
        if (active) setCertExists(false);
      });
    return () => {
      active = false;
    };
  }, [open]);

  const companyLines =
    isCompany && companyName.trim() && companyNit.trim()
      ? `\n\nDatos de empresa:\n- Razón social: ${companyName.trim()}\n- NIT: ${companyNit.trim()}`
      : '';

  const orderLines = items.map(i => `• ${i.qty} x ${i.name} (${i.detail}) — ${formatPrice(i.price * i.qty, 'COP')} COP`).join('\n');
  const summary = `Hola Romstil, quiero hacer este pedido:\n${orderLines}\n\nSubtotal: ${formatPrice(subtotal, 'COP')} COP${companyLines}`;

  const companyValid = !isCompany || (companyName.trim().length > 0 && companyNit.trim().length > 0);

  const methods: { id: PayMethod; label: string; icon: typeof Smartphone }[] = [
    { id: 'nequi', label: 'Nequi', icon: Smartphone },
    { id: 'breb', label: 'Llave (Bre-B)', icon: KeyRound },
    { id: 'efectivo', label: 'Efectivo', icon: Banknote },
  ];

  return (
    <>
      {open && <div className="fixed inset-0 bg-espresso/50 z-50 animate-fade-in" onClick={onClose} />}
      <aside
        className={`fixed top-0 right-0 h-full w-full max-w-md bg-bone z-50 shadow-soft transition-transform duration-300 ${
          open ? 'translate-x-0' : 'translate-x-full'
        }`}
        role="dialog"
        aria-label="Carrito de compras"
      >
        <div className="flex items-center justify-between px-5 h-16 border-b border-border bg-bone">
          <h2 className="font-display text-xl font-bold">Tu carrito</h2>
          <button onClick={onClose} className="p-2 rounded-full hover:bg-sand transition-colors" aria-label="Cerrar">
            <X className="w-5 h-5" />
          </button>
        </div>

        <div className="flex flex-col h-[calc(100%-4rem)]">
          <div className="flex-1 overflow-y-auto px-5 py-4 space-y-3">
            {items.length === 0 ? (
              <p className="text-center text-mocha py-16 text-sm">
                Tu carrito está vacío. Explora el catálogo o crea tu diseño DTF.
              </p>
            ) : (
              items.map(item => (
                <div key={item.key} className="bg-white rounded-2xl border border-border p-3 flex gap-3">
                  <div className="w-14 h-16 rounded-lg bg-sand overflow-hidden shrink-0 grid place-items-center">
                    {item.preview ? (
                      <img src={item.preview} alt={`Vista previa ${item.name}`} className="w-full h-full object-cover" />
                    ) : item.image ? (
                      <img src={item.image} alt={item.name} className="w-full h-full object-cover" />
                    ) : item.mockup ? (
                      <span
                        className="w-8 h-10 rounded border border-black/10"
                        style={{ backgroundColor: colors.find(c => c.name === item.mockup!.base)?.hex ?? '#CCCCCC' }}
                      />
                    ) : (
                      <ShirtIcon className="w-6 h-6 text-mocha/50" />
                    )}
                  </div>
                  <div className="flex-1 min-w-0">
                    <p className="font-semibold text-sm leading-tight truncate">{item.name}</p>
                    <p className="text-xs text-mocha truncate">{item.detail}</p>
                    <div className="flex items-center justify-between mt-2">
                      <div className="flex items-center gap-1 border border-border rounded-full">
                        <button
                          onClick={() => setQty(item.key, item.qty - 1)}
                          className="p-1.5 text-mocha hover:text-brand"
                          aria-label="Restar"
                        >
                          <Minus className="w-3 h-3" />
                        </button>
                        <span className="text-sm font-semibold w-6 text-center">{item.qty}</span>
                        <button
                          onClick={() => setQty(item.key, item.qty + 1)}
                          className="p-1.5 text-mocha hover:text-brand"
                          aria-label="Sumar"
                        >
                          <Plus className="w-3 h-3" />
                        </button>
                      </div>
                      <span className="font-display font-bold">{formatPrice(item.price * item.qty, currency)}</span>
                    </div>
                  </div>
                  <button
                    onClick={() => remove(item.key)}
                    className="self-start p-1.5 text-mocha hover:text-red-600 transition-colors"
                    aria-label="Eliminar"
                  >
                    <Trash2 className="w-4 h-4" />
                  </button>
                </div>
              ))
            )}
          </div>

          {items.length > 0 && (
            <div className="border-t border-border bg-white px-5 py-4 space-y-4">
              <div className="flex items-center justify-between">
                <span className="text-sm text-mocha">Subtotal</span>
                <span className="font-display text-2xl font-bold">{formatPrice(subtotal, currency)}</span>
              </div>

              <div className="rounded-2xl bg-linen border border-peach p-4 space-y-3">
                <p className="text-xs font-semibold uppercase tracking-wider text-mocha">Datos de envío</p>
                <label className="flex items-center gap-2.5 text-sm font-semibold cursor-pointer">
                  <input
                    type="checkbox"
                    checked={isCompany}
                    onChange={e => setIsCompany(e.target.checked)}
                    className="w-4 h-4 accent-[#E85D04]"
                  />
                  <Briefcase className="w-4 h-4 text-brand" />
                  Soy empresa (necesito factura o certificado bancario)
                </label>

                {isCompany && (
                  <div className="space-y-2.5 animate-fade-in">
                    <div>
                      <label htmlFor="razon-social" className="block text-xs font-semibold text-mocha mb-1">
                        Razón social <span className="text-brand">*</span>
                      </label>
                      <input
                        id="razon-social"
                        type="text"
                        required
                        value={companyName}
                        onChange={e => setCompanyName(e.target.value)}
                        placeholder="Nombre legal de la empresa"
                        className="w-full rounded-xl border border-border bg-white px-3 py-2 text-sm focus:outline-none focus:border-brand"
                      />
                    </div>
                    <div>
                      <label htmlFor="nit" className="block text-xs font-semibold text-mocha mb-1">
                        NIT <span className="text-brand">*</span>
                      </label>
                      <input
                        id="nit"
                        type="text"
                        required
                        value={companyNit}
                        onChange={e => setCompanyNit(e.target.value)}
                        placeholder="Ej: 900.123.456-7"
                        className="w-full rounded-xl border border-border bg-white px-3 py-2 text-sm focus:outline-none focus:border-brand"
                      />
                    </div>

                    {companyValid ? (
                      certExists ? (
                        <a
                          href={supabase.storage.from('certificados').getPublicUrl(CERT_PATH).data.publicUrl}
                          download="certificado-bancario-romstil.pdf"
                          target="_blank"
                          rel="noopener noreferrer"
                          className="flex items-center justify-center gap-2 rounded-xl py-2.5 text-sm font-bold bg-espresso text-bone hover:bg-brand transition-colors"
                        >
                          <Download className="w-4 h-4" /> Descargar certificado bancario
                        </a>
                      ) : (
                        <a
                          href={whatsappLink('Hola Romstil, soy cliente empresa y necesito el certificado bancario.')}
                          target="_blank"
                          rel="noopener noreferrer"
                          className="flex items-center justify-center gap-2 rounded-xl py-2.5 text-sm font-bold bg-espresso text-bone hover:bg-brand transition-colors"
                        >
                          <MessageCircle className="w-4 h-4" /> Solicítalo por WhatsApp
                        </a>
                      )
                    ) : (
                      <p className="text-xs text-mocha flex items-center gap-1.5">
                        <FileText className="w-3.5 h-3.5 shrink-0" />
                        Completa razón social y NIT para obtener el certificado bancario.
                      </p>
                    )}
                  </div>
                )}
              </div>

              <div>
                <p className="text-xs font-semibold uppercase tracking-wider text-mocha mb-2">Método de pago</p>
                <div className="grid grid-cols-3 gap-1.5">
                  {methods.map(({ id, label, icon: Icon }) => (
                    <button
                      key={id}
                      onClick={() => setMethod(id)}
                      className={`flex flex-col items-center gap-1 rounded-xl border py-2.5 text-[11px] font-semibold transition-colors ${
                        method === id
                          ? 'bg-espresso text-bone border-espresso'
                          : 'bg-bone text-espresso border-border hover:border-brand'
                      }`}
                    >
                      <Icon className="w-4 h-4" />
                      {label}
                    </button>
                  ))}
                </div>
              </div>

              {method === 'nequi' && (
                <div className="rounded-2xl bg-linen border border-peach p-4 animate-fade-in space-y-3">
                  <div className="flex items-center justify-between">
                    <p className="font-bold text-sm flex items-center gap-2">
                      <Smartphone className="w-4 h-4 text-brand" /> Paga con Nequi
                    </p>
                    <span className="font-display font-bold text-brand">{formatPrice(subtotal, currency)}</span>
                  </div>
                  <div className="flex gap-4 items-center">
                    <div className="w-28 h-28 rounded-xl overflow-hidden border border-border bg-white shrink-0">
                      <QRCode label="nequi-romstil" />
                    </div>
                    <div className="text-sm space-y-1.5">
                      <p className="text-mocha">Celular Nequi:</p>
                      <div className="flex items-center gap-2">
                        <span className="font-bold tracking-wide">{NEQUI_PHONE}</span>
                        <CopyButton value={NEQUI_PHONE} />
                      </div>
                      <p className="text-xs text-mocha">Escanea el QR o envía al celular.</p>
                    </div>
                  </div>
                  <a
                    href={whatsappLink(`${summary}\n\nMétodo de pago: Nequi. Adjunto el comprobante de pago.`)}
                    target="_blank"
                    rel="noopener noreferrer"
                    className="w-full flex items-center justify-center gap-2 rounded-xl py-2.5 text-sm font-bold bg-[#25D366] text-white hover:brightness-95 transition"
                  >
                    <MessageCircle className="w-4 h-4" /> Enviar comprobante por WhatsApp
                  </a>
                </div>
              )}

              {method === 'breb' && (
                <div className="rounded-2xl bg-linen border border-peach p-4 animate-fade-in space-y-3">
                  <div className="flex items-center justify-between">
                    <p className="font-bold text-sm flex items-center gap-2">
                      <KeyRound className="w-4 h-4 text-brand" /> Paga con tu Llave Bre-B
                    </p>
                    <span className="font-display font-bold text-brand">{formatPrice(subtotal, currency)}</span>
                  </div>
                  <div className="flex gap-4 items-center">
                    <div className="w-28 h-28 rounded-xl overflow-hidden border border-border bg-white shrink-0">
                      <QRCode label="breb-romstil" />
                    </div>
                    <div className="text-sm space-y-1.5">
                      <p className="text-mocha">Llave de destino:</p>
                      <div className="flex items-center gap-2">
                        <span className="font-bold tracking-wide text-brand">{BREB_KEY}</span>
                        <CopyButton value={BREB_KEY} />
                      </div>
                      <p className="text-xs text-mocha">Copia la llave o escanea el QR desde tu banco.</p>
                    </div>
                  </div>
                  <a
                    href={whatsappLink(`${summary}\n\nMétodo de pago: Llave Bre-B ${BREB_KEY}. Confirmo el pago desde mi app bancaria.`)}
                    target="_blank"
                    rel="noopener noreferrer"
                    className="w-full flex items-center justify-center gap-2 rounded-xl py-2.5 text-sm font-bold bg-[#25D366] text-white hover:brightness-95 transition"
                  >
                    <MessageCircle className="w-4 h-4" /> Confirmar pago por WhatsApp
                  </a>
                </div>
              )}

              {method === 'efectivo' && (
                <div className="rounded-2xl bg-linen border border-peach p-4 animate-fade-in space-y-3">
                  <div className="flex items-center justify-between">
                    <p className="font-bold text-sm flex items-center gap-2">
                      <Banknote className="w-4 h-4 text-brand" /> Pago en efectivo
                    </p>
                    <span className="font-display font-bold text-brand">{formatPrice(subtotal, currency)}</span>
                  </div>
                  <div className="text-sm space-y-2">
                    <p className="flex items-start gap-2 text-mocha">
                      <Building2 className="w-4 h-4 text-brand shrink-0 mt-0.5" />
                      Pago contra entrega o directamente en nuestro punto/taller.
                    </p>
                  </div>
                  <a
                    href={whatsappLink(`${summary}\n\nMétodo de pago: EFECTIVO (contra entrega / en punto-taller).`)}
                    target="_blank"
                    rel="noopener noreferrer"
                    className="w-full flex items-center justify-center gap-2 rounded-xl py-2.5 text-sm font-bold bg-[#25D366] text-white hover:brightness-95 transition"
                  >
                    <MessageCircle className="w-4 h-4" /> Enviar pedido por WhatsApp
                  </a>
                </div>
              )}

              <button
                onClick={clear}
                className="w-full text-xs font-semibold text-mocha hover:text-red-600 transition-colors"
              >
                Vaciar carrito
              </button>
            </div>
          )}
        </div>
      </aside>
    </>
  );
}
