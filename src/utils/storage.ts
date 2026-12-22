import { CartItem, Lang, Product } from '../types/store';
import { INITIAL_PRODUCTS } from '../data/catalog';

const PRODUCTS_KEY = 'zaafar_mart_products_v1';
const CART_KEY = 'zaafar_mart_cart_v2'; // v2 clears legacy seeded v1 carts from first-time/returning sessions
const LEGACY_CART_KEY = 'zaafar_mart_cart_v1';
const LANG_KEY = 'zaafar_mart_lang_v1';

function isValidCartItem(item: unknown): item is CartItem {
  if (!item || typeof item !== 'object') return false;
  const candidate = item as Record<string, unknown>;
  const validMode = candidate.mode === 'g' || candidate.mode === 'kg' || candidate.mode === 'piece';
  return (
    typeof candidate.id === 'string' &&
    candidate.id.trim().length > 0 &&
    typeof candidate.qty === 'number' &&
    Number.isFinite(candidate.qty) &&
    candidate.qty > 0 &&
    validMode
  );
}

export function loadProducts(): Product[] {
  try {
    const raw = window.localStorage.getItem(PRODUCTS_KEY);
    if (!raw) return INITIAL_PRODUCTS;
    const parsed = JSON.parse(raw);
    if (Array.isArray(parsed) && parsed.length > 0) return parsed as Product[];
  } catch {
    // ignore storage errors
  }
  return INITIAL_PRODUCTS;
}

export function saveProducts(products: Product[]): void {
  try {
    window.localStorage.setItem(PRODUCTS_KEY, JSON.stringify(products));
  } catch {
    // ignore storage errors
  }
}

export function loadCart(): CartItem[] {
  try {
    // Clear legacy pre-seeded cart key so visitors always start clean.
    if (window.localStorage.getItem(LEGACY_CART_KEY) !== null) {
      window.localStorage.removeItem(LEGACY_CART_KEY);
    }
    const raw = window.localStorage.getItem(CART_KEY);
    if (!raw) return [];
    const parsed = JSON.parse(raw);
    if (Array.isArray(parsed)) {
      return parsed.filter(isValidCartItem);
    }
  } catch {
    // ignore storage errors
  }
  return [];
}

export function saveCart(cart: CartItem[]): void {
  try {
    if (cart.length === 0) {
      window.localStorage.removeItem(CART_KEY);
      return;
    }
    window.localStorage.setItem(CART_KEY, JSON.stringify(cart));
  } catch {
    // ignore storage errors
  }
}

export function loadLang(): Lang {
  try {
    const raw = window.localStorage.getItem(LANG_KEY);
    if (raw === 'en' || raw === 'ta' || raw === 'hi') return raw;
  } catch {
    // ignore storage errors
  }
  return 'en';
}

export function saveLang(lang: Lang): void {
  try {
    window.localStorage.setItem(LANG_KEY, lang);
  } catch {
    // ignore storage errors
  }
}
