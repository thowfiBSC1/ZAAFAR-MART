import { Category, Unit } from '../types/store';

// Synchronized directly with firebase-blueprint.json constraints
export const PRODUCT_CONSTRAINTS = {
  categories: ['vegetables', 'fruits', 'staples', 'dairy'] as readonly Category[],
  units: ['kg', 'piece'] as readonly Unit[],
  priceMin: 1,
  priceMax: 100000,
  nameEnMax: 100,
  nameTaMax: 120,
  nameHiMax: 120,
  imgMax: 500,
  imgPattern: /^(\/assets\/|https:\/\/)/,
} as const;

export const CONFIG_CONSTRAINTS = {
  deliveryFeeMin: 0,
  deliveryFeeMax: 1000,
  thresholdMin: 0,
  thresholdMax: 50000,
  whatsappPattern: /^[0-9]{10,15}$/,
} as const;

export interface ProductInput {
  cat: Category;
  unit: Unit;
  price: number;
  stock: boolean;
  hidden: boolean;
  img: string;
  nameEn: string;
  nameTa: string;
  nameHi: string;
}

export function validateProductInput(input: ProductInput): { valid: boolean; error?: string } {
  if (!PRODUCT_CONSTRAINTS.categories.includes(input.cat)) {
    return { valid: false, error: 'Select a valid category.' };
  }
  if (!PRODUCT_CONSTRAINTS.units.includes(input.unit)) {
    return { valid: false, error: 'Select a valid unit (kg or piece).' };
  }
  if (!Number.isFinite(input.price) || input.price < PRODUCT_CONSTRAINTS.priceMin || input.price > PRODUCT_CONSTRAINTS.priceMax) {
    return { valid: false, error: `Price must be between ₹${PRODUCT_CONSTRAINTS.priceMin} and ₹${PRODUCT_CONSTRAINTS.priceMax}.` };
  }
  const en = input.nameEn.trim();
  const ta = input.nameTa.trim();
  const hi = input.nameHi.trim();
  if (en.length < 1 || en.length > PRODUCT_CONSTRAINTS.nameEnMax) {
    return { valid: false, error: `English name must be 1–${PRODUCT_CONSTRAINTS.nameEnMax} characters.` };
  }
  if (ta.length < 1 || ta.length > PRODUCT_CONSTRAINTS.nameTaMax) {
    return { valid: false, error: `Tamil name must be 1–${PRODUCT_CONSTRAINTS.nameTaMax} characters.` };
  }
  if (hi.length < 1 || hi.length > PRODUCT_CONSTRAINTS.nameHiMax) {
    return { valid: false, error: `Hindi name must be 1–${PRODUCT_CONSTRAINTS.nameHiMax} characters.` };
  }
  const img = input.img.trim();
  if (img.length < 1 || img.length > PRODUCT_CONSTRAINTS.imgMax || !PRODUCT_CONSTRAINTS.imgPattern.test(img)) {
    return { valid: false, error: 'Image path must start with /assets/ or https://.' };
  }
  return { valid: true };
}

export function sanitizeImageUrl(url: string): string {
  const trimmed = url.trim();
  return PRODUCT_CONSTRAINTS.imgPattern.test(trimmed) ? trimmed : '/assets/stitch/images/prod_spinach.jpg';
}

export interface StoreConfigData {
  deliveryFee: number;
  freeDeliveryThreshold: number;
  whatsappDigits: string;
}

export function validateStoreConfig(input: StoreConfigData): { valid: boolean; error?: string } {
  if (
    !Number.isFinite(input.deliveryFee) ||
    input.deliveryFee < CONFIG_CONSTRAINTS.deliveryFeeMin ||
    input.deliveryFee > CONFIG_CONSTRAINTS.deliveryFeeMax
  ) {
    return { valid: false, error: 'Delivery fee must be between ₹0 and ₹1,000.' };
  }
  if (
    !Number.isFinite(input.freeDeliveryThreshold) ||
    input.freeDeliveryThreshold < CONFIG_CONSTRAINTS.thresholdMin ||
    input.freeDeliveryThreshold > CONFIG_CONSTRAINTS.thresholdMax
  ) {
    return { valid: false, error: 'Free delivery threshold must be between ₹0 and ₹50,000.' };
  }
  if (!CONFIG_CONSTRAINTS.whatsappPattern.test(input.whatsappDigits.trim())) {
    return { valid: false, error: 'WhatsApp number must be 10–15 digits (no + or spaces).' };
  }
  return { valid: true };
}
