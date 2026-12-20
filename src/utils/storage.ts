import { INITIAL_CART, INITIAL_PRODUCTS } from '../data/catalog';
import { CartItem, Lang, Product } from '../types/store';

const PRODUCTS_KEY = 'zaafar_mart_products_v1';
const CART_KEY = 'zaafar_mart_cart_v1';
const LANG_KEY = 'zaafar_mart_lang_v1';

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
    const raw = window.localStorage.getItem(CART_KEY);
    if (!raw) return INITIAL_CART;
    const parsed = JSON.parse(raw);
    if (Array.isArray(parsed)) return parsed as CartItem[];
  } catch {
    // ignore storage errors
  }
  return INITIAL_CART;
}

export function saveCart(cart: CartItem[]): void {
  try {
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
