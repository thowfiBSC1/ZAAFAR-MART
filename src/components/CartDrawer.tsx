import { FormEvent, useState } from 'react';
import {
  Check,
  Copy,
  ExternalLink,
  MapPin,
  MessageCircle,
  ShoppingBag,
  Trash2,
  X,
} from 'lucide-react';
import { Dictionary, STORE_INFO } from '../data/catalog';
import { CartItem, CheckoutForm, Lang, Product } from '../types/store';
import {
  buildWhatsAppOrderMessage,
  buildWhatsAppUrl,
  calcItemPrice,
  calculateCartSummary,
} from '../utils/pricing';
import { SafeImage } from './SafeImage';

interface CartDrawerProps {
  open: boolean;
  lang: Lang;
  dict: Dictionary;
  cart: CartItem[];
  products: Product[];
  deliveryFee: number;
  freeDeliveryThreshold: number;
  whatsappDigits: string;
  onClose: () => void;
  onUpdateCartQty: (index: number, qty: number) => void;
  onRemoveCartItem: (index: number) => void;
}

export function CartDrawer({
  open,
  lang,
  dict,
  cart,
  products,
  deliveryFee,
  freeDeliveryThreshold,
  whatsappDigits,
  onClose,
  onUpdateCartQty,
  onRemoveCartItem,
}: CartDrawerProps) {
  const [form, setForm] = useState<CheckoutForm>({
    name: '',
    address: '',
    gps: '',
    note: '',
  });
  const [orderPreview, setOrderPreview] = useState<{ message: string; url: string } | null>(null);
  const [copied, setCopied] = useState(false);

  if (!open) return null;

  const productMap = new Map(products.map((p) => [p.id, p]));
  const options = { deliveryFee, freeDeliveryThreshold };
  const summary = calculateCartSummary(cart, products, options);

  const handleSubmit = (e: FormEvent) => {
    e.preventDefault();
    if (cart.length === 0) return;
    if (!form.name.trim() || !form.address.trim()) return;
    const message = buildWhatsAppOrderMessage(cart, products, form, options);
    const url = buildWhatsAppUrl(whatsappDigits, message);
    setOrderPreview({ message, url });
    setCopied(false);
  };

  const handleCopy = async () => {
    if (!orderPreview) return;
    try {
      await navigator.clipboard.writeText(orderPreview.message);
      setCopied(true);
      setTimeout(() => setCopied(false), 2000);
    } catch {
      setCopied(false);
    }
  };

  const handleFillGps = () => {
    setForm((prev) => ({ ...prev, gps: STORE_INFO.defaultGps }));
  };

  return (
    <>
      <div
        className="fixed inset-0 z-40 bg-forest-bg/80 backdrop-blur-[2px]"
        onClick={onClose}
        aria-hidden="true"
      />
      <aside
        role="dialog"
        aria-modal="true"
        aria-label={dict.cartTitle}
        className="fixed inset-y-0 right-0 z-50 w-full max-w-md bg-forest-surface border-l border-emerald-border flex flex-col shadow-2xl"
      >
        {/* Drawer Header */}
        <div className="px-5 py-4 border-b border-emerald-border flex items-center justify-between gap-3">
          <div className="flex items-center gap-2.5 min-w-0">
            <ShoppingBag className="w-5 h-5 text-lime-cta shrink-0" aria-hidden="true" />
            <h2 className="font-headline text-lg font-bold text-on-forest-surface truncate">
              {dict.cartTitle}
            </h2>
          </div>
          <button
            type="button"
            onClick={onClose}
            aria-label="Close Cart"
            className="w-9 h-9 rounded-full bg-emerald-card border border-emerald-border text-on-emerald-card flex items-center justify-center shrink-0 hover:border-lime-cta cursor-pointer"
          >
            <X className="w-4 h-4" />
          </button>
        </div>

        {/* Scrollable Drawer Body */}
        <div className="flex-1 overflow-y-auto px-5 py-4 flex flex-col gap-4">
          {cart.length === 0 ? (
            <div className="bg-emerald-card border border-emerald-border rounded-2xl p-6 text-center flex flex-col items-center gap-2">
              <ShoppingBag className="w-8 h-8 text-sage-muted" aria-hidden="true" />
              <h3 className="font-headline text-base font-bold text-on-emerald-card">
                {dict.emptyCartTitle}
              </h3>
              <p className="text-sm text-sage-muted">{dict.emptyCartDesc}</p>
            </div>
          ) : (
            <div className="flex flex-col gap-2.5">
              {cart.map((item, idx) => {
                const product = productMap.get(item.id);
                if (!product) return null;
                const lineTotal = calcItemPrice(product, item.qty, item.mode);
                const name = product.names[lang] || product.names.en;
                return (
                  <div
                    key={`${item.id}-${item.mode}-${idx}`}
                    className="bg-emerald-card border border-emerald-border rounded-2xl p-3 flex items-center gap-3"
                  >
                    <div className="w-12 h-12 rounded-xl overflow-hidden bg-product-card shrink-0">
                      <SafeImage src={product.img} alt={name} className="w-full h-full object-cover" />
                    </div>
                    <div className="flex-1 min-w-0">
                      <div className="font-headline text-sm font-semibold text-on-emerald-card truncate">
                        {name}
                      </div>
                      <div className="flex items-center gap-1.5 mt-1">
                        <input
                          type="number"
                          step="any"
                          min="0.1"
                          value={item.qty}
                          onChange={(e) => {
                            const next = parseFloat(e.target.value);
                            if (!Number.isNaN(next) && next > 0) {
                              onUpdateCartQty(idx, next);
                            }
                          }}
                          aria-label={`Quantity for ${product.names.en}`}
                          className="w-16 rounded-lg bg-forest-bg border border-emerald-border text-on-forest-bg font-mono text-xs px-2 py-1 tabular-nums focus:border-lime-cta focus:outline-none"
                        />
                        <span className="font-mono text-xs text-sage-muted">{item.mode}</span>
                      </div>
                    </div>
                    <div className="flex flex-col items-end gap-1.5 shrink-0">
                      <span className="font-mono text-sm font-medium text-lime-cta tabular-nums">
                        ₹{lineTotal}
                      </span>
                      <button
                        type="button"
                        onClick={() => onRemoveCartItem(idx)}
                        aria-label={`Remove ${product.names.en}`}
                        className="text-sage-muted hover:text-orange-accent transition-colors p-1 cursor-pointer"
                      >
                        <Trash2 className="w-4 h-4" />
                      </button>
                    </div>
                  </div>
                );
              })}
            </div>
          )}

          {/* Live Bill Breakdown */}
          <div className="bg-emerald-card border border-emerald-border rounded-2xl p-4 flex flex-col gap-2.5">
            <div className="flex items-center justify-between text-sm text-sage-muted">
              <span>{dict.billSubtotal}</span>
              <span data-testid="bill-subtotal" className="font-mono text-on-emerald-card tabular-nums">
                ₹{summary.subtotal}
              </span>
            </div>
            <div className="flex items-center justify-between text-sm text-sage-muted">
              <span>{dict.billDelivery}</span>
              <span data-testid="bill-delivery" className="font-mono text-on-emerald-card tabular-nums">
                {summary.isFreeDeliveryUnlocked ? (
                  <span className="px-2.5 py-0.5 rounded-full bg-lime-cta text-on-lime-cta font-sans text-[11px] font-bold">
                    {dict.freeLabel}
                  </span>
                ) : (
                  `₹${summary.delivery}`
                )}
              </span>
            </div>

            <div className="flex flex-col gap-1.5 pt-1">
              <div className="w-full h-2 rounded-full bg-forest-bg overflow-hidden">
                <div
                  className="h-full bg-lime-cta rounded-full transition-all duration-200"
                  style={{ width: `${summary.progressPct}%` }}
                />
              </div>
              <p className="text-xs font-semibold text-lime-cta">
                {summary.remainingForFree > 0
                  ? dict.addMoreForFree(summary.remainingForFree)
                  : dict.unlockedFree}
              </p>
            </div>

            <div className="border-t border-emerald-border pt-2.5 flex items-center justify-between">
              <span className="font-headline text-base font-bold text-on-emerald-card">
                {dict.billTotal}
              </span>
              <span
                data-testid="bill-total"
                className="font-headline text-2xl font-bold text-lime-cta tabular-nums"
              >
                ₹{summary.total}
              </span>
            </div>
          </div>

          {/* WhatsApp Order Ready Preview (iframe-safe instead of window.open) */}
          {orderPreview && (
            <div
              data-testid="order-ready-card"
              className="bg-forest-bg border border-whatsapp rounded-2xl p-4 flex flex-col gap-3"
            >
              <div className="flex items-start justify-between gap-2">
                <div>
                  <h3 className="font-headline text-sm font-bold text-whatsapp">
                    {dict.orderReadyTitle}
                  </h3>
                  <p className="text-xs text-sage-muted mt-0.5">{dict.orderReadyDesc}</p>
                </div>
                <button
                  type="button"
                  onClick={() => setOrderPreview(null)}
                  aria-label="Dismiss order preview"
                  className="text-sage-muted hover:text-on-forest-bg p-0.5 cursor-pointer"
                >
                  <X className="w-4 h-4" />
                </button>
              </div>
              <pre className="whitespace-pre-wrap break-words font-mono text-[11px] text-on-forest-bg bg-emerald-card border border-emerald-border rounded-xl p-3 max-h-40 overflow-y-auto">
                {orderPreview.message}
              </pre>
              <div className="flex items-center gap-2">
                <a
                  href={orderPreview.url}
                  target="_blank"
                  rel="noopener noreferrer"
                  className="flex-1 inline-flex items-center justify-center gap-1.5 bg-whatsapp text-on-whatsapp font-semibold text-xs py-2.5 px-3 rounded-full"
                >
                  <ExternalLink className="w-3.5 h-3.5" aria-hidden="true" />
                  <span>{dict.openWhatsappBtn}</span>
                </a>
                <button
                  type="button"
                  onClick={handleCopy}
                  className="inline-flex items-center justify-center gap-1.5 bg-emerald-card border border-emerald-border text-on-emerald-card font-semibold text-xs py-2.5 px-3 rounded-full hover:border-lime-cta cursor-pointer"
                >
                  {copied ? <Check className="w-3.5 h-3.5 text-lime-cta" /> : <Copy className="w-3.5 h-3.5" />}
                  <span>{copied ? dict.copiedLabel : dict.copyMessageBtn}</span>
                </button>
              </div>
            </div>
          )}

          {/* Checkout Form */}
          <form onSubmit={handleSubmit} className="flex flex-col gap-3 pb-4">
            <h3 className="font-headline text-base font-bold text-on-forest-surface">
              {dict.checkoutTitle}
            </h3>

            <div>
              <label htmlFor="cust-name" className="block text-xs font-semibold text-sage-muted mb-1">
                {dict.lblName}
              </label>
              <input
                id="cust-name"
                type="text"
                required
                value={form.name}
                onChange={(e) => setForm((prev) => ({ ...prev, name: e.target.value }))}
                placeholder="e.g., Karthik Raja"
                className="w-full rounded-xl bg-emerald-card border border-emerald-border text-on-emerald-card placeholder:text-sage-muted/70 text-sm px-3.5 py-2.5 focus:border-lime-cta focus:outline-none"
              />
            </div>

            <div>
              <label htmlFor="cust-address" className="block text-xs font-semibold text-sage-muted mb-1">
                {dict.lblAddress}
              </label>
              <input
                id="cust-address"
                type="text"
                required
                value={form.address}
                onChange={(e) => setForm((prev) => ({ ...prev, address: e.target.value }))}
                placeholder="8/361, Shrinagar, Pitchampalayam Pudur..."
                className="w-full rounded-xl bg-emerald-card border border-emerald-border text-on-emerald-card placeholder:text-sage-muted/70 text-sm px-3.5 py-2.5 focus:border-lime-cta focus:outline-none"
              />
            </div>

            <div>
              <label htmlFor="cust-gps" className="block text-xs font-semibold text-sage-muted mb-1">
                {dict.lblGps}
              </label>
              <div className="flex items-center gap-2">
                <input
                  id="cust-gps"
                  type="url"
                  value={form.gps}
                  onChange={(e) => setForm((prev) => ({ ...prev, gps: e.target.value }))}
                  placeholder="https://maps.google.com/?q=..."
                  className="flex-1 min-w-0 rounded-xl bg-emerald-card border border-emerald-border text-on-emerald-card placeholder:text-sage-muted/70 text-sm px-3.5 py-2.5 focus:border-lime-cta focus:outline-none"
                />
                <button
                  type="button"
                  onClick={handleFillGps}
                  className="px-3.5 py-2.5 rounded-xl bg-forest-bg border border-emerald-border hover:border-lime-cta text-lime-cta text-xs font-semibold inline-flex items-center gap-1.5 shrink-0 whitespace-nowrap cursor-pointer"
                >
                  <MapPin className="w-3.5 h-3.5" aria-hidden="true" />
                  <span>{dict.btnGps}</span>
                </button>
              </div>
            </div>

            <div>
              <label htmlFor="cust-note" className="block text-xs font-semibold text-sage-muted mb-1">
                {dict.lblNote}
              </label>
              <textarea
                id="cust-note"
                rows={2}
                value={form.note}
                onChange={(e) => setForm((prev) => ({ ...prev, note: e.target.value }))}
                placeholder="Call on arrival, fresh green chilies if available..."
                className="w-full rounded-xl bg-emerald-card border border-emerald-border text-on-emerald-card placeholder:text-sage-muted/70 text-sm px-3.5 py-2.5 focus:border-lime-cta focus:outline-none"
              />
            </div>

            <button
              type="submit"
              disabled={cart.length === 0}
              className="w-full mt-1 py-3 px-5 rounded-full bg-whatsapp text-on-whatsapp font-semibold text-sm inline-flex items-center justify-center gap-2 transition-opacity disabled:opacity-50 cursor-pointer disabled:cursor-not-allowed"
            >
              <MessageCircle className="w-4 h-4 shrink-0" aria-hidden="true" />
              <span className="truncate">{dict.btnWhatsapp}</span>
            </button>
          </form>
        </div>
      </aside>
    </>
  );
}
