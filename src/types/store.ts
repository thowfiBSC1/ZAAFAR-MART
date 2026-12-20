export type Lang = 'en' | 'ta' | 'hi';

export type Category = 'vegetables' | 'fruits' | 'staples' | 'dairy';

export type Unit = 'kg' | 'piece';

export type WeightMode = 'g' | 'kg' | 'piece';

export interface LocalizedText {
  en: string;
  ta: string;
  hi: string;
}

export interface Product {
  id: string;
  cat: Category;
  unit: Unit;
  price: number;
  stock: boolean;
  hidden: boolean;
  img: string;
  names: LocalizedText;
}

export interface CalcState {
  val: number;
  mode: WeightMode;
}

export interface CartItem {
  id: string;
  qty: number;
  mode: WeightMode;
}

export interface CheckoutForm {
  name: string;
  address: string;
  gps: string;
  note: string;
}

export interface CategoryMeta {
  id: Category;
  img: string;
  labelKey: 'catVeg' | 'catFruits' | 'catStaples' | 'catDairy';
}

export type AppView = 'storefront' | 'admin';
