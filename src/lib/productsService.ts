import {
  collection,
  deleteDoc,
  doc,
  getDoc,
  limit,
  onSnapshot,
  query,
  serverTimestamp,
  setDoc,
  updateDoc,
  where,
  writeBatch,
  DocumentData,
} from 'firebase/firestore';
import { User } from 'firebase/auth';
import { INITIAL_PRODUCTS } from '../data/catalog';
import { Category, Product, Unit } from '../types/store';
import { BOOTSTRAP_OWNER_EMAIL, db, handleFirestoreError, OperationType } from './firebase';
import {
  ProductInput,
  StoreConfigData,
  validateProductInput,
  validateStoreConfig,
} from './validation';

const PRODUCTS_PATH = 'products';
const ADMINS_PATH = 'admins';
const CONFIG_PATH = 'storeConfig';
const CONFIG_DOC_ID = 'main';

function mapDocToProduct(id: string, data: DocumentData): Product {
  return {
    id,
    cat: (data.cat as Category) || 'vegetables',
    unit: (data.unit as Unit) || 'kg',
    price: Number(data.price) || 0,
    stock: Boolean(data.stock),
    hidden: Boolean(data.hidden),
    img: String(data.img || '/assets/stitch/images/prod_spinach.jpg'),
    names: {
      en: String(data.nameEn || ''),
      ta: String(data.nameTa || ''),
      hi: String(data.nameHi || ''),
    },
  };
}

export async function checkIsAdminUser(user: User | null): Promise<boolean> {
  if (!user || !user.emailVerified) return false;
  if (user.email === BOOTSTRAP_OWNER_EMAIL) return true;
  const adminRef = doc(db, ADMINS_PATH, user.uid);
  try {
    const snap = await getDoc(adminRef);
    return snap.exists();
  } catch {
    return false;
  }
}

export function subscribeProducts(
  isAdmin: boolean,
  onData: (products: Product[]) => void,
  onError: (err: unknown) => void
): () => void {
  const colRef = collection(db, PRODUCTS_PATH);
  const q = isAdmin
    ? query(colRef, limit(100))
    : query(colRef, where('hidden', '==', false), limit(100));

  return onSnapshot(
    q,
    (snapshot) => {
      const list = snapshot.docs.map((d) => mapDocToProduct(d.id, d.data()));
      onData(list);
    },
    (error) => {
      try {
        handleFirestoreError(error, OperationType.LIST, PRODUCTS_PATH);
      } catch (wrapped) {
        onError(wrapped);
      }
    }
  );
}

export function subscribeStoreConfig(
  onData: (config: StoreConfigData | null) => void,
  onError?: (err: unknown) => void
): () => void {
  const ref = doc(db, CONFIG_PATH, CONFIG_DOC_ID);
  return onSnapshot(
    ref,
    (snap) => {
      if (!snap.exists()) {
        onData(null);
        return;
      }
      const d = snap.data();
      onData({
        deliveryFee: Number(d.deliveryFee),
        freeDeliveryThreshold: Number(d.freeDeliveryThreshold),
        whatsappDigits: String(d.whatsappDigits),
      });
    },
    (error) => {
      try {
        handleFirestoreError(error, OperationType.GET, `${CONFIG_PATH}/${CONFIG_DOC_ID}`);
      } catch (wrapped) {
        onError?.(wrapped);
      }
    }
  );
}

export async function createProductInFirestore(
  user: User,
  input: ProductInput,
  customId?: string
): Promise<string> {
  const check = validateProductInput(input);
  if (!check.valid) throw new Error(check.error || 'Invalid product data.');

  const productId = customId || `prod_${Date.now()}_${Math.random().toString(36).slice(2, 6)}`;
  const docRef = doc(db, PRODUCTS_PATH, productId);
  try {
    await setDoc(docRef, {
      cat: input.cat,
      unit: input.unit,
      price: Math.round(input.price),
      stock: input.stock,
      hidden: input.hidden,
      img: input.img.trim(),
      nameEn: input.nameEn.trim(),
      nameTa: input.nameTa.trim(),
      nameHi: input.nameHi.trim(),
      createdBy: user.uid,
      createdAt: serverTimestamp(),
      updatedAt: serverTimestamp(),
    });
    return productId;
  } catch (error) {
    handleFirestoreError(error, OperationType.CREATE, `${PRODUCTS_PATH}/${productId}`);
  }
}

export async function updateProductInFirestore(
  productId: string,
  patch: Partial<Pick<ProductInput, 'cat' | 'unit' | 'price' | 'stock' | 'hidden' | 'img' | 'nameEn' | 'nameTa' | 'nameHi'>>
): Promise<void> {
  const cleanPatch: Record<string, unknown> = {
    ...patch,
    updatedAt: serverTimestamp(),
  };
  const docRef = doc(db, PRODUCTS_PATH, productId);
  try {
    await updateDoc(docRef, cleanPatch);
  } catch (error) {
    handleFirestoreError(error, OperationType.UPDATE, `${PRODUCTS_PATH}/${productId}`);
  }
}

export async function deleteProductInFirestore(productId: string): Promise<void> {
  const docRef = doc(db, PRODUCTS_PATH, productId);
  try {
    await deleteDoc(docRef);
  } catch (error) {
    handleFirestoreError(error, OperationType.DELETE, `${PRODUCTS_PATH}/${productId}`);
  }
}

export async function seedStarterCatalogInFirestore(user: User): Promise<void> {
  const batch = writeBatch(db);
  for (const p of INITIAL_PRODUCTS) {
    const ref = doc(db, PRODUCTS_PATH, p.id);
    batch.set(ref, {
      cat: p.cat,
      unit: p.unit,
      price: p.price,
      stock: p.stock,
      hidden: p.hidden,
      img: p.img,
      nameEn: p.names.en,
      nameTa: p.names.ta,
      nameHi: p.names.hi,
      createdBy: user.uid,
      createdAt: serverTimestamp(),
      updatedAt: serverTimestamp(),
    });
  }
  try {
    await batch.commit();
  } catch (error) {
    handleFirestoreError(error, OperationType.WRITE, PRODUCTS_PATH);
  }
}

export async function saveStoreConfigInFirestore(config: StoreConfigData): Promise<void> {
  const check = validateStoreConfig(config);
  if (!check.valid) throw new Error(check.error || 'Invalid store configuration.');

  const ref = doc(db, CONFIG_PATH, CONFIG_DOC_ID);
  try {
    await setDoc(ref, {
      deliveryFee: Math.round(config.deliveryFee),
      freeDeliveryThreshold: Math.round(config.freeDeliveryThreshold),
      whatsappDigits: config.whatsappDigits.trim(),
      updatedAt: serverTimestamp(),
    });
  } catch (error) {
    handleFirestoreError(error, OperationType.WRITE, `${CONFIG_PATH}/${CONFIG_DOC_ID}`);
  }
}
