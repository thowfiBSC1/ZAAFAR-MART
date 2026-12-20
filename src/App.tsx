import { useEffect, useMemo, useState } from 'react';
import { onAuthStateChanged, User } from 'firebase/auth';
import { Calculator, MessageCircle } from 'lucide-react';
import { I18N, INITIAL_PRODUCTS, STORE_INFO } from './data/catalog';
import { auth, testConnection } from './lib/firebase';
import {
  checkIsAdminUser,
  subscribeProducts,
  subscribeStoreConfig,
} from './lib/productsService';
import { StoreConfigData } from './lib/validation';
import { AppView, CalcState, CartItem, Category, Lang, Product } from './types/store';
import { calculateCartSummary, filterProducts } from './utils/pricing';
import { loadCart, loadLang, saveCart, saveLang } from './utils/storage';
import { AdminPanel } from './components/AdminPanel';
import { CartDrawer } from './components/CartDrawer';
import { CategorySection } from './components/CategorySection';
import { ErrorBoundary } from './components/ErrorBoundary';
import { Footer } from './components/Footer';
import { Header } from './components/Header';
import { Hero } from './components/Hero';
import { LoadingScreen } from './components/LoadingScreen';
import { ProductCard } from './components/ProductCard';
import { WhyChooseUs } from './components/WhyChooseUs';

const DEFAULT_CONFIG: StoreConfigData = {
  deliveryFee: STORE_INFO.deliveryFee,
  freeDeliveryThreshold: STORE_INFO.freeDeliveryThreshold,
  whatsappDigits: STORE_INFO.whatsappDigits,
};

function getDefaultCalc(product: Product): CalcState {
  return product.unit === 'kg' ? { val: 500, mode: 'g' } : { val: 1, mode: 'piece' };
}

function ZaafarMartApp() {
  const [view, setView] = useState<AppView>('storefront');
  const [lang, setLang] = useState<Lang>(loadLang);
  const [cart, setCart] = useState<CartItem[]>(loadCart);
  const [activeCategory, setActiveCategory] = useState<'all' | Category>('all');
  const [searchQuery, setSearchQuery] = useState('');
  const [cartOpen, setCartOpen] = useState(false);

  const [authReady, setAuthReady] = useState(false);
  const [user, setUser] = useState<User | null>(null);
  const [isAdmin, setIsAdmin] = useState(false);

  const [firestoreProducts, setFirestoreProducts] = useState<Product[] | null>(null);
  const [storeConfig, setStoreConfig] = useState<StoreConfigData>(DEFAULT_CONFIG);

  const [calcMap, setCalcMap] = useState<Record<string, CalcState>>(() => {
    const initial: Record<string, CalcState> = {};
    for (const p of INITIAL_PRODUCTS) {
      initial[p.id] = getDefaultCalc(p);
    }
    return initial;
  });

  // Startup connectivity check + Auth state listener
  useEffect(() => {
    void testConnection();
    const unsub = onAuthStateChanged(auth, async (nextUser) => {
      setUser(nextUser);
      const adminFlag = await checkIsAdminUser(nextUser);
      setIsAdmin(adminFlag);
      setAuthReady(true);
    });
    return unsub;
  }, []);

  // Subscribe to Firestore products catalog (public visible items vs full admin view)
  useEffect(() => {
    const unsub = subscribeProducts(
      isAdmin,
      (list) => setFirestoreProducts(list),
      (err) => {
        console.warn('Catalog subscription error:', err);
        setFirestoreProducts([]);
      }
    );
    return unsub;
  }, [isAdmin]);

  // Subscribe to live store delivery configuration
  useEffect(() => {
    const unsub = subscribeStoreConfig(
      (cfg) => {
        if (cfg) setStoreConfig(cfg);
      },
      (err) => {
        console.warn('Store config fallback to defaults:', err);
      }
    );
    return unsub;
  }, []);

  useEffect(() => {
    saveCart(cart);
  }, [cart]);

  useEffect(() => {
    saveLang(lang);
  }, [lang]);

  useEffect(() => {
    // Always land on the storefront homepage on initial load/refresh, even if #admin was left in the URL.
    if (window.location.hash === '#admin') {
      window.history.replaceState(null, '', window.location.pathname + window.location.search);
    }
    const onHash = () => {
      setView(window.location.hash === '#admin' ? 'admin' : 'storefront');
    };
    window.addEventListener('hashchange', onHash);
    return () => window.removeEventListener('hashchange', onHash);
  }, []);

  // Use Firestore products once seeded; gracefully display starter preview items before initial seed
  const isFirestoreBacked = Boolean(firestoreProducts && firestoreProducts.length > 0);
  const products = isFirestoreBacked ? firestoreProducts! : INITIAL_PRODUCTS;

  const openAdmin = () => {
    setCartOpen(false);
    setView('admin');
    window.location.hash = 'admin';
    window.scrollTo({ top: 0, behavior: 'auto' });
  };

  const openStorefront = () => {
    setView('storefront');
    window.history.replaceState(null, '', window.location.pathname + window.location.search);
    window.scrollTo({ top: 0, behavior: 'auto' });
  };

  const dict = I18N[lang];

  // Instant search across ALL visible products (ignores active category filter so searching "apple" always finds it!)
  const liveSearchResults = useMemo(
    () => (searchQuery.trim() ? filterProducts(products, 'all', searchQuery) : []),
    [products, searchQuery]
  );

  // Catalog grid respects category filter + search query
  const visibleProducts = useMemo(
    () => filterProducts(products, searchQuery.trim() ? 'all' : activeCategory, searchQuery),
    [products, activeCategory, searchQuery]
  );

  const summary = useMemo(
    () =>
      calculateCartSummary(cart, products, {
        deliveryFee: storeConfig.deliveryFee,
        freeDeliveryThreshold: storeConfig.freeDeliveryThreshold,
      }),
    [cart, products, storeConfig.deliveryFee, storeConfig.freeDeliveryThreshold]
  );

  const handleUpdateCalc = (id: string, next: CalcState) => {
    setCalcMap((prev) => ({ ...prev, [id]: next }));
  };

  const handleAddToCart = (product: Product, calc: CalcState) => {
    if (!product.stock || calc.val <= 0) return;
    setCart((prev) => {
      const idx = prev.findIndex((c) => c.id === product.id && c.mode === calc.mode);
      if (idx >= 0) {
        return prev.map((item, i) =>
          i === idx ? { ...item, qty: Number((item.qty + calc.val).toFixed(2)) } : item
        );
      }
      return [...prev, { id: product.id, qty: calc.val, mode: calc.mode }];
    });
    setCartOpen(true);
  };

  const handleUpdateCartQty = (idx: number, qty: number) => {
    setCart((prev) => prev.map((item, i) => (i === idx ? { ...item, qty } : item)));
  };

  const handleRemoveCartItem = (idx: number) => {
    setCart((prev) => prev.filter((_, i) => i !== idx));
  };

  if (view === 'admin') {
    return (
      <AdminPanel
        authReady={authReady}
        user={user}
        isAdmin={isAdmin}
        isFirestoreBacked={isFirestoreBacked}
        products={firestoreProducts ?? []}
        storeConfig={storeConfig}
        onBackToStorefront={openStorefront}
      />
    );
  }

  return (
    <div className="min-h-screen flex flex-col bg-forest-bg text-on-forest-bg pb-20 md:pb-0">
      <Header
        lang={lang}
        dict={dict}
        cartCount={summary.itemCount}
        searchQuery={searchQuery}
        searchResults={liveSearchResults}
        calcMap={calcMap}
        freeDeliveryThreshold={storeConfig.freeDeliveryThreshold}
        onChangeLang={setLang}
        onSearchChange={setSearchQuery}
        onUpdateCalc={handleUpdateCalc}
        onAddToCart={handleAddToCart}
        onOpenCart={() => setCartOpen(true)}
        onOpenAdmin={openAdmin}
      />

      <main className="flex-1">
        <Hero
          dict={dict}
          freeDeliveryThreshold={storeConfig.freeDeliveryThreshold}
          onOpenCart={() => setCartOpen(true)}
        />

        <CategorySection
          dict={dict}
          products={products}
          activeCategory={activeCategory}
          onSelectCategory={setActiveCategory}
        />

        {/* Product Catalog with Smart Weight & Quantity Calculator */}
        <section id="shop" className="max-w-7xl mx-auto px-4 lg:px-6 py-8 lg:py-10">
          <div className="flex flex-wrap items-end justify-between gap-4 mb-6">
            <div>
              <h2 className="font-headline text-2xl sm:text-3xl font-bold text-on-forest-bg">
                {dict.catalogHeading}
              </h2>
              <p className="text-sm text-sage-muted mt-1">{dict.catalogSub}</p>
            </div>
            <span className="inline-flex items-center gap-2 px-4 py-2 rounded-full bg-emerald-card border border-emerald-border text-xs font-semibold text-lime-cta whitespace-nowrap">
              <Calculator className="w-4 h-4 shrink-0" aria-hidden="true" />
              <span>{dict.calcBadge}</span>
            </span>
          </div>

          {visibleProducts.length === 0 ? (
            <div className="bg-emerald-card border border-emerald-border rounded-3xl p-10 text-center flex flex-col items-center gap-3">
              <p className="text-base font-semibold text-on-emerald-card">{dict.noProductsFound}</p>
              <button
                type="button"
                onClick={() => {
                  setActiveCategory('all');
                  setSearchQuery('');
                }}
                className="px-5 py-2.5 rounded-full bg-lime-cta text-on-lime-cta text-sm font-semibold cursor-pointer"
              >
                {dict.resetFilters}
              </button>
            </div>
          ) : (
            <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-3 xl:grid-cols-4 gap-4 items-stretch">
              {visibleProducts.map((product) => (
                <ProductCard
                  key={product.id}
                  product={product}
                  lang={lang}
                  dict={dict}
                  calc={calcMap[product.id] ?? getDefaultCalc(product)}
                  onUpdateCalc={(next) => handleUpdateCalc(product.id, next)}
                  onAddToCart={handleAddToCart}
                />
              ))}
            </div>
          )}
        </section>

        <WhyChooseUs dict={dict} />
      </main>

      <Footer
        dict={dict}
        whatsappDigits={storeConfig.whatsappDigits}
        onOpenAdmin={openAdmin}
      />

      {/* Sticky Bottom Mobile Cart Bar */}
      <div className="md:hidden fixed bottom-0 left-0 right-0 z-30 bg-forest-surface border-t border-emerald-border px-4 py-2.5 flex items-center justify-between gap-3">
        <div className="flex flex-col min-w-0">
          <span className="text-[11px] font-medium text-sage-muted tabular-nums truncate">
            {summary.itemCount} {summary.itemCount === 1 ? dict.itemSingular : dict.itemPlural} ·{' '}
            {summary.isFreeDeliveryUnlocked
              ? `${dict.freeLabel} ${dict.deliverySuffix}`
              : `+₹${summary.delivery} ${dict.deliverySuffix}`}
          </span>
          <span className="font-headline text-lg font-bold text-lime-cta tabular-nums leading-tight">
            ₹{summary.total}
          </span>
        </div>
        <button
          type="button"
          onClick={() => setCartOpen(true)}
          className="px-4 py-2.5 rounded-full bg-whatsapp text-on-whatsapp font-semibold text-xs inline-flex items-center gap-1.5 whitespace-nowrap shrink-0 cursor-pointer"
        >
          <MessageCircle className="w-4 h-4 shrink-0" aria-hidden="true" />
          <span>{dict.whatsappCheckoutShort}</span>
        </button>
      </div>

      <CartDrawer
        open={cartOpen}
        lang={lang}
        dict={dict}
        cart={cart}
        products={products}
        deliveryFee={storeConfig.deliveryFee}
        freeDeliveryThreshold={storeConfig.freeDeliveryThreshold}
        whatsappDigits={storeConfig.whatsappDigits}
        onClose={() => setCartOpen(false)}
        onUpdateCartQty={handleUpdateCartQty}
        onRemoveCartItem={handleRemoveCartItem}
      />
    </div>
  );
}

export default function App() {
  return (
    <ErrorBoundary>
      <LoadingScreen />
      <ZaafarMartApp />
    </ErrorBoundary>
  );
}
