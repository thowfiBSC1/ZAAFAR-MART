import { CalcState, CartItem, CheckoutForm, Product, WeightMode } from '../types/store';

export const FREE_DELIVERY_THRESHOLD = 1000;
export const FLAT_DELIVERY_FEE = 40;

export function calcItemPrice(product: Pick<Product, 'price' | 'unit'>, val: number, mode: WeightMode): number {
  if (!Number.isFinite(val) || val <= 0) return 0;
  if (product.unit === 'piece') {
    return Math.round(product.price * Math.max(1, val));
  }
  const kgs = mode === 'g' ? val / 1000 : val;
  return Math.round(product.price * Math.max(0, kgs));
}

export function convertWeightMode(current: CalcState, nextMode: 'g' | 'kg'): CalcState {
  if (current.mode === nextMode) return current;
  if (nextMode === 'kg') {
    return { val: Number((current.val / 1000).toFixed(2)), mode: 'kg' };
  }
  return { val: Math.round(current.val * 1000), mode: 'g' };
}

export function formatQtyLabel(unit: Product['unit'], val: number, mode: WeightMode): string {
  if (unit === 'piece') {
    return `${val} pc`;
  }
  return `${val}${mode}`;
}

export interface CartSummary {
  subtotal: number;
  delivery: number;
  total: number;
  remainingForFree: number;
  progressPct: number;
  isFreeDeliveryUnlocked: boolean;
  itemCount: number;
}

export function calculateCartSummary(
  cart: CartItem[],
  products: Product[],
  options?: { deliveryFee?: number; freeDeliveryThreshold?: number }
): CartSummary {
  const fee = options?.deliveryFee ?? FLAT_DELIVERY_FEE;
  const threshold = options?.freeDeliveryThreshold ?? FREE_DELIVERY_THRESHOLD;
  const productMap = new Map(products.map((p) => [p.id, p]));
  let subtotal = 0;
  let itemCount = 0;

  for (const item of cart) {
    const product = productMap.get(item.id);
    if (!product) continue;
    subtotal += calcItemPrice(product, item.qty, item.mode);
    itemCount += 1;
  }

  const isFree = threshold === 0 || subtotal >= threshold;
  const delivery = isFree || subtotal === 0 ? 0 : fee;
  const total = subtotal + delivery;
  const remainingForFree = Math.max(0, threshold - subtotal);
  const progressPct = threshold === 0 ? 100 : Math.min(100, Math.round((subtotal / threshold) * 100));

  return {
    subtotal,
    delivery,
    total,
    remainingForFree,
    progressPct,
    isFreeDeliveryUnlocked: isFree && subtotal > 0,
    itemCount,
  };
}

export function filterProducts(
  products: Product[],
  category: string,
  searchQuery: string
): Product[] {
  const q = searchQuery.trim().toLowerCase();
  return products.filter((p) => {
    if (p.hidden) return false;
    const matchCat = category === 'all' || p.cat === category;
    if (!matchCat) return false;
    if (!q) return true;
    return (
      p.names.en.toLowerCase().includes(q) ||
      p.names.ta.toLowerCase().includes(q) ||
      p.names.hi.toLowerCase().includes(q) ||
      p.cat.toLowerCase().includes(q)
    );
  });
}

export function buildWhatsAppOrderMessage(
  cart: CartItem[],
  products: Product[],
  form: CheckoutForm,
  options?: { deliveryFee?: number; freeDeliveryThreshold?: number }
): string {
  const productMap = new Map(products.map((p) => [p.id, p]));
  const summary = calculateCartSummary(cart, products, options);
  const lines = cart
    .map((item) => {
      const p = productMap.get(item.id);
      if (!p) return null;
      const lineTotal = calcItemPrice(p, item.qty, item.mode);
      return `• ${p.names.en} (${item.qty}${item.mode}) - ₹${lineTotal}`;
    })
    .filter((l): l is string => l !== null);

  const parts = [
    '*ZAAFAR MART Order*',
    `Name: ${form.name.trim()}`,
    `Address: ${form.address.trim()}`,
  ];
  if (form.gps.trim()) {
    parts.push(`Map: ${form.gps.trim()}`);
  }
  parts.push('Items:', ...lines);
  parts.push(`Subtotal: ₹${summary.subtotal}`);
  parts.push(`Delivery: ${summary.delivery === 0 ? 'FREE' : `₹${summary.delivery}`}`);
  parts.push(`Total (COD): ₹${summary.total}`);
  if (form.note.trim()) {
    parts.push(`Note: ${form.note.trim()}`);
  }
  return parts.join('\n');
}

export function buildWhatsAppUrl(phoneDigits: string, message: string): string {
  return `https://wa.me/${phoneDigits}?text=${encodeURIComponent(message)}`;
}
