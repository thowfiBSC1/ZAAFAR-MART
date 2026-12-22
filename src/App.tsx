import { useEffect, useMemo, useRef, useState } from 'react';
import { onAuthStateChanged, User } from 'firebase/auth';
import {
  Calculator,
  CheckCircle2,
  ChevronLeft,
  ChevronRight,
  ShoppingBag,
  X,
} from 'lucide-react';
import { I18N, INITIAL_PRODUCTS, STORE_INFO } from './data/catalog';
import { auth, testConnection } from './lib/firebase';
import {
  checkIsAdminUser,
  subscribeProducts,
  subscribeStoreConfig,
} from './lib/productsService';
import { StoreConfigData } from './lib/validation';
import { AppView, CalcState, CartItem, Category, Lang, Product } from './types/store';
import { calculateCartSummary, filterProducts, formatQtyLabel } from './utils/pricing';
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

interface CartToast {
  id: number;
  message: string;
}

function ZaafarMartApp() {
  const [view, setView] = useState<AppView>('storefront');
  const [lang, setLang] = useState<Lang>(loadLang);
  const [cart, setCart] = useState<CartItem[]>(loadCart);
  const [activeCategory, setActiveCategory] = useState<'all' | Category>('all');
  const [searchQuery, setSearchQuery] = useState('');
  const [cartOpen, setCartOpen] = useState(false);
  const [toast, setToast] = useState<CartToast | null>(null);
  const toastTimerRef = useRef<number | null>(null);
  const mobileCarouselRef = useRef<HTMLDivElement>(null);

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
    if (window.location.hash === '#admin') {
      window.history.replaceState(null, '', window.location.pathname + window.location.search);
    }
    const onHash = () => {
      setView(window.location.hash === '#admin' ? 'admin' : 'storefront');
    };
    window.addEventListener('hashchange', onHash);
    return () => window.removeEventListener('hashchange', onHash);
  }, []);

  useEffect(() => {
    return () => {
      if (toastTimerRef.current !== null) {
        window.clearTimeout(toastTimerRef.current);
      }
    };
  }, []);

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

  const liveSearchResults = useMemo(
    () => (searchQuery.trim() ? filterProducts(products, 'all', searchQuery) : []),
    [products, searchQuery]
  );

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

  // Add to Cart stays on the current page, updates count, and shows a confirmation toast.
  // Only the Buy button opens the Cart & Checkout drawer.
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

    const label = formatQtyLabel(product.unit, calc.val, calc.mode);
    const localizedName = product.names[lang] || product.names.en;
    const toastId = Date.now();
    setToast({ id: toastId, message: dict.addedToast(localizedName, label) });

    if (toastTimerRef.current !== null) {
      window.clearTimeout(toastTimerRef.current);
    }
    toastTimerRef.current = window.setTimeout(() => {
      setToast((prev) => (prev?.id === toastId ? null : prev));
      toastTimerRef.current = null;
    }, 3500);
  };

  const handleUpdateCartQty = (idx: number, qty: number) => {
    setCart((prev) => prev.map((item, i) => (i === idx ? { ...item, qty } : item)));
  };

  const handleRemoveCartItem = (idx: number) => {
    setCart((prev) => prev.filter((_, i) => i !== idx));
  };

  const scrollCarousel = (dir: -1 | 1) => {
    const el = mobileCarouselRef.current;
    if (!el) return;
    el.scrollBy({ left: dir * el.clientWidth, behavior: 'smooth' });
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
    <div className="min-h-screen flex flex-col bg-forest-bg text-on-forest-bg pb-24 md:pb-0">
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

        {/* Product Catalog */}
        <section id="shop" className="max-w-7xl mx-auto px-4 lg:px-6 py-8 lg:py-10">
          <div className="flex flex-wrap items-end justify-between gap-4 mb-5 sm:mb-6">
            <div>
              <h2 className="font-headline text-2xl sm:text-3xl font-bold text-on-forest-bg">
                {dict.catalogHeading}
              </h2>
              <p className="text-sm text-sage-muted mt-1">{dict.catalogSub}</p>
            </div>
            <span className="inline-flex items-center gap-2 px-4 py-2 rounded-full glass-surface text-xs font-semibold text-lime-cta whitespace-nowrap">
              <Calculator className="w-4 h-4 shrink-0" aria-hidden="true" />
              <span>{dict.calcBadge}</span>
            </span>
          </div>

          {visibleProducts.length === 0 ? (
            <div className="glass-surface rounded-3xl p-10 text-center flex flex-col items-center gap-3">
              <p className="text-base font-semibold text-on-emerald-card">{dict.noProductsFound}</p>
              <button
                type="button"
                onClick={() => {
                  setActiveCategory('all');
                  setSearchQuery('');
                }}
                className="px-5 py-2.5 min-h-[44px] rounded-full glass-btn-primary text-sm font-semibold cursor-pointer"
              >
                {dict.resetFilters}
              </button>
            </div>
          ) : (
            <>
              {/* Mobile 3-items-per-view Horizontal Swipeable Carousel */}
              <div className="sm:hidden flex flex-col gap-2.5">
                <div className="flex items-center justify-between text-xs text-sage-muted">
                  <span className="font-medium">{dict.swipeHint} →</span>
                  <div className="inline-flex items-center gap-1.5">
                    <button
                      type="button"
                      onClick={() => scrollCarousel(-1)}
                      aria-label="Scroll products left"
                      className="w-8 h-8 rounded-full glass-btn flex items-center justify-center cursor-pointer"
                    >
                      <ChevronLeft className="w-4 h-4" />
                    </button>
                    <button
                      type="button"
                      onClick={() => scrollCarousel(1)}
                      aria-label="Scroll products right"
                      className="w-8 h-8 rounded-full glass-btn flex items-center justify-center cursor-pointer"
                    >
                      <ChevronRight className="w-4 h-4" />
                    </button>
                  </div>
                </div>
                <div
                  ref={mobileCarouselRef}
                  data-testid="mobile-product-carousel"
                  className="flex overflow-x-auto snap-x snap-mandatory gap-2.5 pb-2 no-scrollbar"
                >
                  {visibleProducts.map((product, idx) => (
                    <div
                      key={product.id}
                      className="w-[calc((100%-1.25rem)/3)] min-w-[calc((100%-1.25rem)/3)] snap-start shrink-0"
                    >
                      <ProductCard
                        product={product}
                        lang={lang}
                        dict={dict}
                        compact
                        floatIndex={idx}
                        calc={calcMap[product.id] ?? getDefaultCalc(product)}
                        onUpdateCalc={(next) => handleUpdateCalc(product.id, next)}
                        onAddToCart={handleAddToCart}
                      />
                    </div>
                  ))}
                </div>
              </div>

              {/* Tablet & Desktop Responsive Multi-Column Grid */}
              <div className="hidden sm:grid sm:grid-cols-2 lg:grid-cols-3 xl:grid-cols-4 gap-4 items-stretch">
                {visibleProducts.map((product, idx) => (
                  <ProductCard
                    key={product.id}
                    product={product}
                    lang={lang}
                    dict={dict}
                    floatIndex={idx}
                    calc={calcMap[product.id] ?? getDefaultCalc(product)}
                    onUpdateCalc={(next) => handleUpdateCalc(product.id, next)}
                    onAddToCart={handleAddToCart}
                  />
                ))}
              </div>
            </>
          )}
        </section>

        <WhyChooseUs dict={dict} />
      </main>

      <Footer
        dict={dict}
        whatsappDigits={storeConfig.whatsappDigits}
        onOpenAdmin={openAdmin}
      />

      {/* Add-to-Cart Confirmation Toast (stays on page; quick Buy Now button opens checkout) */}
      {toast && (
        <div
          role="status"
          aria-live="polite"
          data-testid="cart-toast"
          className="fixed bottom-20 md:bottom-6 left-4 right-4 md:left-auto md:right-6 md:max-w-sm z-40 glass-surface rounded-2xl px-4 py-3 flex items-center justify-between gap-3"
        >
          <div className="flex items-center gap-2 min-w-0">
            <CheckCircle2 className="w-5 h-5 text-lime-cta shrink-0" aria-hidden="true" />
            <span className="text-xs sm:text-sm font-semibold text-on-forest-bg truncate">
              {toast.message}
            </span>
          </div>
          <div className="flex items-center gap-1.5 shrink-0">
            <button
              type="button"
              onClick={() => {
                setToast(null);
                setCartOpen(true);
              }}
              className="px-3 py-1.5 rounded-full glass-btn-primary text-xs font-bold whitespace-nowrap cursor-pointer"
            >
              {dict.buyNowBtn}
            </button>
            <button
              type="button"
              onClick={() => setToast(null)}
              aria-label="Dismiss notification"
              className="w-7 h-7 rounded-full glass-btn flex items-center justify-center cursor-pointer"
            >
              <X className="w-3.5 h-3.5" />
            </button>
          </div>
        </div>
      )}

      {/* Sticky Bottom Mobile Buy Bar */}
      <div
        data-testid="mobile-sticky-buy-bar"
        className="md:hidden fixed bottom-0 left-0 right-0 z-30 bg-forest-surface/92 backdrop-blur-md border-t border-emerald-border px-4 py-2.5 flex items-center justify-between gap-3 shadow-2xl"
      >
        <div className="flex flex-col min-w-0">
          <span className="text-[11px] font-medium text-sage-muted tabular-nums truncate">
            {summary.itemCount} {summary.itemCount === 1 ? dict.itemSingular : dict.itemPlural}
            {summary.itemCount > 0
              ? summary.isFreeDeliveryUnlocked
                ? ` · ${dict.freeLabel} ${dict.deliverySuffix}`
                : ` · +₹${summary.delivery} ${dict.deliverySuffix}`
              : ''}
          </span>
          <span className="font-headline text-lg font-bold text-lime-cta tabular-nums leading-tight">
            ₹{summary.total}
          </span>
        </div>
        <button
          type="button"
          onClick={() => setCartOpen(true)}
          data-testid="mobile-sticky-buy-btn"
          className="px-5 py-2.5 min-h-[44px] rounded-full glass-btn-primary font-bold text-sm inline-flex items-center gap-2 whitespace-nowrap shrink-0 cursor-pointer"
        >
          <ShoppingBag className="w-4 h-4 shrink-0" aria-hidden="true" />
          <span>
            {summary.itemCount > 0 ? `${dict.buyNowBtn} (${summary.itemCount})` : dict.buyNowBtn}
          </span>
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
