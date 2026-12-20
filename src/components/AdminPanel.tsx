import { FormEvent, useEffect, useState } from 'react';
import { signInWithPopup, signOut, User } from 'firebase/auth';
import {
  ArrowLeft,
  Check,
  Database,
  Eye,
  EyeOff,
  LogOut,
  Settings,
  ShieldCheck,
  Trash2,
} from 'lucide-react';
import { IMAGE_PRESETS, STORE_INFO } from '../data/catalog';
import { auth, googleProvider } from '../lib/firebase';
import {
  createProductInFirestore,
  deleteProductInFirestore,
  saveStoreConfigInFirestore,
  seedStarterCatalogInFirestore,
  updateProductInFirestore,
} from '../lib/productsService';
import {
  sanitizeImageUrl,
  StoreConfigData,
  validateProductInput,
  validateStoreConfig,
} from '../lib/validation';
import { Category, Product, Unit } from '../types/store';
import { SafeImage } from './SafeImage';

interface AdminPanelProps {
  authReady: boolean;
  user: User | null;
  isAdmin: boolean;
  isFirestoreBacked: boolean;
  products: Product[];
  storeConfig: StoreConfigData;
  onBackToStorefront: () => void;
}

export function AdminPanel({
  authReady,
  user,
  isAdmin,
  isFirestoreBacked,
  products,
  storeConfig,
  onBackToStorefront,
}: AdminPanelProps) {
  const [nameEn, setNameEn] = useState('');
  const [nameTa, setNameTa] = useState('');
  const [nameHi, setNameHi] = useState('');
  const [cat, setCat] = useState<Category>('vegetables');
  const [price, setPrice] = useState('');
  const [unit, setUnit] = useState<Unit>('kg');
  const [img, setImg] = useState<string>(IMAGE_PRESETS[0].path);
  const [stock, setStock] = useState(true);

  const [priceDrafts, setPriceDrafts] = useState<Record<string, string>>({});
  const [cfgDeliveryFee, setCfgDeliveryFee] = useState(String(storeConfig.deliveryFee));
  const [cfgThreshold, setCfgThreshold] = useState(String(storeConfig.freeDeliveryThreshold));
  const [cfgWhatsapp, setCfgWhatsapp] = useState(storeConfig.whatsappDigits);

  const [busy, setBusy] = useState(false);
  const [notice, setNotice] = useState<{ type: 'ok' | 'err'; text: string } | null>(null);
  const [authError, setAuthError] = useState<string | null>(null);

  useEffect(() => {
    setCfgDeliveryFee(String(storeConfig.deliveryFee));
    setCfgThreshold(String(storeConfig.freeDeliveryThreshold));
    setCfgWhatsapp(storeConfig.whatsappDigits);
  }, [storeConfig.deliveryFee, storeConfig.freeDeliveryThreshold, storeConfig.whatsappDigits]);

  const showToast = (type: 'ok' | 'err', text: string) => {
    setNotice({ type, text });
    window.setTimeout(() => {
      setNotice((prev) => (prev?.text === text ? null : prev));
    }, 3500);
  };

  const handleGoogleSignIn = async () => {
    setAuthError(null);
    setBusy(true);
    try {
      await signInWithPopup(auth, googleProvider);
    } catch (err) {
      const msg = err instanceof Error ? err.message : 'Unable to sign in with Google.';
      if (!msg.includes('popup-closed-by-user')) {
        setAuthError(msg);
      }
    } finally {
      setBusy(false);
    }
  };

  const handleSignOut = async () => {
    setAuthError(null);
    await signOut(auth);
  };

  const handleSeedCatalog = async () => {
    if (!user || !isAdmin) return;
    setBusy(true);
    try {
      await seedStarterCatalogInFirestore(user);
      showToast('ok', 'Starter catalog (8 products) saved to Firestore.');
    } catch (err) {
      showToast('err', err instanceof Error ? err.message : 'Failed to seed catalog.');
    } finally {
      setBusy(false);
    }
  };

  const handleAddSubmit = async (e: FormEvent) => {
    e.preventDefault();
    if (!user || !isAdmin) return;
    const numericPrice = Number(price);
    const input = {
      cat,
      unit,
      price: numericPrice,
      stock,
      hidden: false,
      img: sanitizeImageUrl(img),
      nameEn,
      nameTa,
      nameHi,
    };
    const check = validateProductInput(input);
    if (!check.valid) {
      showToast('err', check.error || 'Please check product details.');
      return;
    }

    setBusy(true);
    try {
      await createProductInFirestore(user, input);
      setNameEn('');
      setNameTa('');
      setNameHi('');
      setPrice('');
      setUnit('kg');
      setImg(IMAGE_PRESETS[0].path);
      setStock(true);
      showToast('ok', `Added "${input.nameEn.trim()}" to Firestore.`);
    } catch (err) {
      showToast('err', err instanceof Error ? err.message : 'Failed to add product.');
    } finally {
      setBusy(false);
    }
  };

  const handleSavePrice = async (item: Product) => {
    const draft = priceDrafts[item.id];
    if (draft === undefined) return;
    const next = Math.round(Number(draft));
    if (!Number.isFinite(next) || next < 1 || next > 100000 || next === item.price) {
      setPriceDrafts((prev) => {
        const copy = { ...prev };
        delete copy[item.id];
        return copy;
      });
      return;
    }
    try {
      await updateProductInFirestore(item.id, { price: next });
      setPriceDrafts((prev) => {
        const copy = { ...prev };
        delete copy[item.id];
        return copy;
      });
      showToast('ok', `Updated ${item.names.en} price to ₹${next}/${item.unit}.`);
    } catch (err) {
      showToast('err', err instanceof Error ? err.message : 'Failed to update price.');
    }
  };

  const handleToggleStock = async (item: Product) => {
    try {
      await updateProductInFirestore(item.id, { stock: !item.stock });
      showToast('ok', `${item.names.en} marked ${!item.stock ? 'In Stock' : 'Out of Stock'}.`);
    } catch (err) {
      showToast('err', err instanceof Error ? err.message : 'Failed to update stock status.');
    }
  };

  const handleToggleHidden = async (item: Product) => {
    try {
      await updateProductInFirestore(item.id, { hidden: !item.hidden });
      showToast('ok', `${item.names.en} is now ${!item.hidden ? 'hidden' : 'visible'} on storefront.`);
    } catch (err) {
      showToast('err', err instanceof Error ? err.message : 'Failed to toggle visibility.');
    }
  };

  const handleDelete = async (item: Product) => {
    try {
      await deleteProductInFirestore(item.id);
      showToast('ok', `Deleted "${item.names.en}" from Firestore.`);
    } catch (err) {
      showToast('err', err instanceof Error ? err.message : 'Failed to delete product.');
    }
  };

  const handleSaveConfig = async (e: FormEvent) => {
    e.preventDefault();
    if (!user || !isAdmin) return;
    const nextConfig: StoreConfigData = {
      deliveryFee: Number(cfgDeliveryFee),
      freeDeliveryThreshold: Number(cfgThreshold),
      whatsappDigits: cfgWhatsapp.trim(),
    };
    const check = validateStoreConfig(nextConfig);
    if (!check.valid) {
      showToast('err', check.error || 'Please check store settings.');
      return;
    }
    setBusy(true);
    try {
      await saveStoreConfigInFirestore(nextConfig);
      showToast('ok', 'Store delivery settings saved to Firestore.');
    } catch (err) {
      showToast('err', err instanceof Error ? err.message : 'Failed to save settings.');
    } finally {
      setBusy(false);
    }
  };

  return (
    <div className="min-h-screen flex flex-col bg-forest-bg text-on-forest-bg">
      {/* Admin Header */}
      <header className="sticky top-0 z-30 bg-forest-bg/95 backdrop-blur-sm border-b border-emerald-border">
        <div className="max-w-7xl mx-auto px-4 lg:px-6 py-3 flex flex-wrap items-center justify-between gap-3">
          <button
            type="button"
            onClick={onBackToStorefront}
            className="flex items-center gap-3 text-left cursor-pointer min-w-0"
          >
            <div className="bg-product-card rounded-xl p-1 border border-emerald-border w-10 h-10 sm:w-11 sm:h-11 flex items-center justify-center shrink-0 overflow-hidden">
              <SafeImage
                src={STORE_INFO.logo}
                alt="ZAAFAR MART Logo"
                className="w-full h-full object-contain rounded-lg"
              />
            </div>
            <div className="flex flex-col min-w-0">
              <span className="font-headline text-base sm:text-lg font-bold text-on-forest-bg leading-tight truncate">
                {STORE_INFO.brand} Admin
              </span>
              <span className="text-xs text-sage-muted truncate">
                Pitchampalayam Pudur, Tiruppur
              </span>
            </div>
          </button>

          <div className="flex items-center gap-2 shrink-0">
            {user && (
              <button
                type="button"
                onClick={handleSignOut}
                className="inline-flex items-center gap-1.5 px-3.5 py-2 rounded-full bg-emerald-card border border-emerald-border hover:border-orange-accent text-xs font-semibold text-on-emerald-card whitespace-nowrap cursor-pointer"
              >
                <LogOut className="w-3.5 h-3.5" aria-hidden="true" />
                <span>Sign Out</span>
              </button>
            )}
            <button
              type="button"
              onClick={onBackToStorefront}
              className="inline-flex items-center gap-1.5 px-4 py-2 rounded-full bg-light-surface text-light-on-surface font-semibold text-xs sm:text-sm hover:bg-lime-cta transition-colors whitespace-nowrap cursor-pointer"
            >
              <ArrowLeft className="w-4 h-4" aria-hidden="true" />
              <span>Back to Storefront</span>
            </button>
          </div>
        </div>
      </header>

      <main className="flex-1 max-w-7xl w-full mx-auto px-4 lg:px-6 py-6 sm:py-8 flex flex-col gap-6">
        {/* Global Status Toast */}
        {notice && (
          <div
            role="status"
            className={`rounded-2xl px-4 py-3 text-sm font-semibold border ${
              notice.type === 'ok'
                ? 'bg-emerald-card border-lime-cta/60 text-lime-cta'
                : 'bg-forest-surface border-orange-accent text-orange-accent'
            }`}
          >
            {notice.text}
          </div>
        )}

        {/* Auth Gate: Not Signed In or Not Authorized */}
        {!authReady ? (
          <section className="max-w-lg w-full mx-auto bg-emerald-card border border-emerald-border rounded-3xl p-8 text-center">
            <p className="text-sm text-sage-muted">Checking Firebase authentication status…</p>
          </section>
        ) : !user ? (
          <section className="max-w-lg w-full mx-auto bg-emerald-card border border-emerald-border rounded-3xl p-6 sm:p-8 flex flex-col gap-5">
            <div className="flex items-center justify-between gap-2">
              <div>
                <h1 className="font-headline text-2xl font-bold text-on-emerald-card">
                  Admin Access
                </h1>
                <p className="text-sm text-sage-muted mt-1">
                  Protected by Firebase Authentication &amp; Firestore security rules.
                </p>
              </div>
              <ShieldCheck className="w-7 h-7 text-lime-cta shrink-0" aria-hidden="true" />
            </div>

            <div className="bg-forest-surface border border-emerald-border rounded-2xl p-4 text-xs text-sage-muted leading-relaxed">
              Sign in with the verified store owner Google account or an authorized admin account to
              manage products, stock, pricing, and delivery settings.
            </div>

            {authError && (
              <div
                role="alert"
                className="bg-forest-surface border border-orange-accent rounded-2xl px-4 py-3 text-xs text-orange-accent"
              >
                {authError}
              </div>
            )}

            <button
              type="button"
              disabled={busy}
              onClick={handleGoogleSignIn}
              className="w-full py-3 px-5 rounded-full bg-lime-cta hover:bg-lime-soft text-on-lime-cta font-semibold text-sm flex items-center justify-center gap-2 transition-colors disabled:opacity-60 cursor-pointer"
            >
              <ShieldCheck className="w-4 h-4" aria-hidden="true" />
              <span>{busy ? 'Opening Google Sign-In…' : 'Sign in with Google'}</span>
            </button>
          </section>
        ) : !isAdmin ? (
          <section className="max-w-lg w-full mx-auto bg-emerald-card border border-orange-accent/60 rounded-3xl p-6 sm:p-8 flex flex-col gap-4">
            <h1 className="font-headline text-2xl font-bold text-orange-accent">
              Access Restricted
            </h1>
            <p className="text-sm text-on-emerald-card leading-relaxed">
              Signed in as <span className="font-mono text-lime-cta">{user.email}</span>, which is
              not authorized to manage ZAAFAR MART. Please sign out and switch to an authorized
              store admin account.
            </p>
            <button
              type="button"
              onClick={handleSignOut}
              className="self-start px-5 py-2.5 rounded-full bg-light-surface text-light-on-surface font-semibold text-sm cursor-pointer"
            >
              Sign Out &amp; Switch Account
            </button>
          </section>
        ) : (
          <>
            {/* Verified Admin Top Row: Session Card + Add New Product Form */}
            <div className="grid grid-cols-1 lg:grid-cols-12 gap-5 items-stretch">
              {/* Signed-In Admin Summary + Store Settings */}
              <div className="lg:col-span-4 flex flex-col gap-5">
                <section className="bg-emerald-card border border-emerald-border rounded-3xl p-5 flex flex-col gap-3">
                  <div className="flex items-center justify-between gap-2">
                    <h1 className="font-headline text-lg font-bold text-on-emerald-card">
                      Admin Verified
                    </h1>
                    <ShieldCheck className="w-5 h-5 text-lime-cta shrink-0" aria-hidden="true" />
                  </div>
                  <p className="text-xs text-sage-muted break-all font-mono">{user.email}</p>
                  <div className="flex items-center gap-2 text-xs text-lime-cta">
                    <Database className="w-4 h-4 shrink-0" aria-hidden="true" />
                    <span>
                      {isFirestoreBacked
                        ? 'Live Firestore catalog connected'
                        : 'Firestore empty — ready to seed'}
                    </span>
                  </div>
                  {!isFirestoreBacked && (
                    <button
                      type="button"
                      disabled={busy}
                      onClick={handleSeedCatalog}
                      className="w-full mt-1 py-2.5 px-4 rounded-full bg-lime-cta hover:bg-lime-soft text-on-lime-cta font-semibold text-xs transition-colors cursor-pointer disabled:opacity-60"
                    >
                      Seed Starter Catalog (8 items)
                    </button>
                  )}
                </section>

                {/* Storefront Settings Editor */}
                <section className="bg-emerald-card border border-emerald-border rounded-3xl p-5 flex flex-col gap-3 flex-1">
                  <div className="flex items-center gap-2">
                    <Settings className="w-4 h-4 text-orange-accent shrink-0" aria-hidden="true" />
                    <h2 className="font-headline text-base font-bold text-on-emerald-card">
                      Delivery Settings
                    </h2>
                  </div>
                  <form onSubmit={handleSaveConfig} className="flex flex-col gap-2.5">
                    <div className="grid grid-cols-2 gap-2.5">
                      <div>
                        <label
                          htmlFor="cfg-fee"
                          className="block text-[11px] font-semibold text-sage-muted mb-1"
                        >
                          Flat Fee (₹)
                        </label>
                        <input
                          id="cfg-fee"
                          type="number"
                          min="0"
                          max="1000"
                          required
                          value={cfgDeliveryFee}
                          onChange={(e) => setCfgDeliveryFee(e.target.value)}
                          className="w-full rounded-xl bg-forest-bg border border-emerald-border text-on-forest-bg font-mono text-xs px-3 py-2 tabular-nums focus:border-lime-cta focus:outline-none"
                        />
                      </div>
                      <div>
                        <label
                          htmlFor="cfg-threshold"
                          className="block text-[11px] font-semibold text-sage-muted mb-1"
                        >
                          Free At (₹)
                        </label>
                        <input
                          id="cfg-threshold"
                          type="number"
                          min="0"
                          max="50000"
                          required
                          value={cfgThreshold}
                          onChange={(e) => setCfgThreshold(e.target.value)}
                          className="w-full rounded-xl bg-forest-bg border border-emerald-border text-on-forest-bg font-mono text-xs px-3 py-2 tabular-nums focus:border-lime-cta focus:outline-none"
                        />
                      </div>
                    </div>
                    <div>
                      <label
                        htmlFor="cfg-wa"
                        className="block text-[11px] font-semibold text-sage-muted mb-1"
                      >
                        WhatsApp Number (digits)
                      </label>
                      <input
                        id="cfg-wa"
                        type="text"
                        required
                        pattern="[0-9]{10,15}"
                        value={cfgWhatsapp}
                        onChange={(e) => setCfgWhatsapp(e.target.value)}
                        className="w-full rounded-xl bg-forest-bg border border-emerald-border text-on-forest-bg font-mono text-xs px-3 py-2 tabular-nums focus:border-lime-cta focus:outline-none"
                      />
                    </div>
                    <button
                      type="submit"
                      disabled={busy}
                      className="w-full py-2 px-4 rounded-full bg-forest-surface border border-emerald-border hover:border-lime-cta text-lime-cta font-semibold text-xs transition-colors cursor-pointer disabled:opacity-60"
                    >
                      Save Settings
                    </button>
                  </form>
                </section>
              </div>

              {/* Add New Product Form */}
              <section className="lg:col-span-8 bg-emerald-card border border-emerald-border rounded-3xl p-5 sm:p-6 flex flex-col justify-between gap-4 h-full">
                <div className="flex flex-wrap items-center justify-between gap-2">
                  <h2 className="font-headline text-xl sm:text-2xl font-bold text-on-emerald-card">
                    Add New Product
                  </h2>
                  <span className="text-xs font-semibold text-lime-cta">
                    Trilingual Catalog (EN / தமிழ் / हिन्दी)
                  </span>
                </div>

                <form
                  onSubmit={handleAddSubmit}
                  className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-3 gap-4"
                >
                  <div>
                    <label
                      htmlFor="new-en"
                      className="block text-xs font-semibold text-sage-muted mb-1"
                    >
                      Name (English)
                    </label>
                    <input
                      id="new-en"
                      type="text"
                      required
                      maxLength={100}
                      value={nameEn}
                      onChange={(e) => setNameEn(e.target.value)}
                      placeholder="e.g., Curry Leaves"
                      className="w-full rounded-xl bg-forest-bg border border-emerald-border text-on-forest-bg placeholder:text-sage-muted/70 text-sm px-3.5 py-2.5 focus:border-lime-cta focus:outline-none"
                    />
                  </div>

                  <div>
                    <label
                      htmlFor="new-ta"
                      className="block text-xs font-semibold text-sage-muted mb-1"
                    >
                      Name (தமிழ்)
                    </label>
                    <input
                      id="new-ta"
                      type="text"
                      required
                      maxLength={120}
                      value={nameTa}
                      onChange={(e) => setNameTa(e.target.value)}
                      placeholder="e.g., கறிவேப்பிலை"
                      className="w-full rounded-xl bg-forest-bg border border-emerald-border text-on-forest-bg placeholder:text-sage-muted/70 text-sm px-3.5 py-2.5 focus:border-lime-cta focus:outline-none"
                    />
                  </div>

                  <div>
                    <label
                      htmlFor="new-hi"
                      className="block text-xs font-semibold text-sage-muted mb-1"
                    >
                      Name (हिन्दी)
                    </label>
                    <input
                      id="new-hi"
                      type="text"
                      required
                      maxLength={120}
                      value={nameHi}
                      onChange={(e) => setNameHi(e.target.value)}
                      placeholder="e.g., करी पत्ता"
                      className="w-full rounded-xl bg-forest-bg border border-emerald-border text-on-forest-bg placeholder:text-sage-muted/70 text-sm px-3.5 py-2.5 focus:border-lime-cta focus:outline-none"
                    />
                  </div>

                  <div>
                    <label
                      htmlFor="new-cat"
                      className="block text-xs font-semibold text-sage-muted mb-1"
                    >
                      Category
                    </label>
                    <select
                      id="new-cat"
                      value={cat}
                      onChange={(e) => setCat(e.target.value as Category)}
                      className="w-full rounded-xl bg-forest-bg border border-emerald-border text-on-forest-bg text-sm px-3.5 py-2.5 focus:border-lime-cta focus:outline-none"
                    >
                      <option value="vegetables">Vegetables</option>
                      <option value="fruits">Fruits</option>
                      <option value="staples">Staples</option>
                      <option value="dairy">Dairy</option>
                    </select>
                  </div>

                  <div>
                    <label
                      htmlFor="new-price"
                      className="block text-xs font-semibold text-sage-muted mb-1"
                    >
                      Price (₹)
                    </label>
                    <input
                      id="new-price"
                      type="number"
                      min="1"
                      max="100000"
                      required
                      value={price}
                      onChange={(e) => setPrice(e.target.value)}
                      placeholder="45"
                      className="w-full rounded-xl bg-forest-bg border border-emerald-border text-on-forest-bg font-mono text-sm px-3.5 py-2.5 tabular-nums focus:border-lime-cta focus:outline-none"
                    />
                  </div>

                  <div>
                    <label
                      htmlFor="new-unit"
                      className="block text-xs font-semibold text-sage-muted mb-1"
                    >
                      Unit
                    </label>
                    <select
                      id="new-unit"
                      value={unit}
                      onChange={(e) => setUnit(e.target.value as Unit)}
                      className="w-full rounded-xl bg-forest-bg border border-emerald-border text-on-forest-bg text-sm px-3.5 py-2.5 focus:border-lime-cta focus:outline-none"
                    >
                      <option value="kg">per kg</option>
                      <option value="piece">per piece</option>
                    </select>
                  </div>

                  <div className="sm:col-span-2">
                    <label
                      htmlFor="new-img"
                      className="block text-xs font-semibold text-sage-muted mb-1"
                    >
                      Image Path (/assets/...) or HTTPS URL
                    </label>
                    <input
                      id="new-img"
                      type="text"
                      maxLength={500}
                      value={img}
                      onChange={(e) => setImg(e.target.value)}
                      className="w-full rounded-xl bg-forest-bg border border-emerald-border text-on-forest-bg font-mono text-xs px-3.5 py-2.5 focus:border-lime-cta focus:outline-none"
                    />
                  </div>

                  <div>
                    <label
                      htmlFor="new-preset"
                      className="block text-xs font-semibold text-sage-muted mb-1"
                    >
                      Or Choose Preset
                    </label>
                    <select
                      id="new-preset"
                      value={IMAGE_PRESETS.some((p) => p.path === img) ? img : ''}
                      onChange={(e) => {
                        if (e.target.value) setImg(e.target.value);
                      }}
                      className="w-full rounded-xl bg-forest-bg border border-emerald-border text-on-forest-bg text-sm px-3 py-2.5 focus:border-lime-cta focus:outline-none"
                    >
                      <option value="">Custom path…</option>
                      {IMAGE_PRESETS.map((preset) => (
                        <option key={preset.path} value={preset.path}>
                          {preset.label}
                        </option>
                      ))}
                    </select>
                  </div>

                  <div className="sm:col-span-2 lg:col-span-3 flex flex-wrap items-center justify-between gap-3 pt-1">
                    <label className="inline-flex items-center gap-2 cursor-pointer">
                      <input
                        type="checkbox"
                        checked={stock}
                        onChange={(e) => setStock(e.target.checked)}
                        className="w-4 h-4 rounded accent-lime-cta"
                      />
                      <span className="text-xs font-semibold text-on-emerald-card">
                        Available In Stock
                      </span>
                    </label>
                    <button
                      type="submit"
                      disabled={busy}
                      className="px-6 py-2.5 rounded-full bg-lime-cta hover:bg-lime-soft text-on-lime-cta font-semibold text-sm whitespace-nowrap shrink-0 cursor-pointer disabled:opacity-60"
                    >
                      Add Product
                    </button>
                  </div>
                </form>
              </section>
            </div>

            {/* Product Inventory — Table on Desktop (md+), Stacked Cards on Mobile */}
            <section className="bg-emerald-card border border-emerald-border rounded-3xl p-5 sm:p-6 flex flex-col gap-4">
              <div className="flex flex-wrap items-center justify-between gap-3">
                <div>
                  <h2 className="font-headline text-xl sm:text-2xl font-bold text-on-emerald-card">
                    Catalog Inventory
                  </h2>
                  <p className="text-xs sm:text-sm text-sage-muted">
                    Update prices (click check or blur), toggle stock, hide, or delete items live in Firestore.
                  </p>
                </div>
                <span
                  data-testid="inv-count"
                  className="px-3.5 py-1.5 rounded-full bg-forest-surface border border-emerald-border font-mono text-xs text-lime-cta tabular-nums whitespace-nowrap"
                >
                  {products.length} {products.length === 1 ? 'Product' : 'Products'}
                </span>
              </div>

              {!isFirestoreBacked ? (
                <div className="bg-forest-surface border border-emerald-border rounded-2xl p-6 text-center flex flex-col items-center gap-3">
                  <p className="text-sm text-sage-muted">
                    Your Firestore catalog is currently empty. Seed the 8 starter items or add a new product above to begin storing data in Firestore.
                  </p>
                  <button
                    type="button"
                    disabled={busy}
                    onClick={handleSeedCatalog}
                    className="px-5 py-2.5 rounded-full bg-lime-cta text-on-lime-cta font-semibold text-sm cursor-pointer disabled:opacity-60"
                  >
                    Seed Starter Catalog (8 items)
                  </button>
                </div>
              ) : (
                <>
                  {/* Desktop Table */}
                  <div className="hidden md:block overflow-x-auto">
                    <table className="w-full text-left border-collapse">
                      <thead>
                        <tr className="border-b border-emerald-border text-xs font-semibold text-sage-muted">
                          <th className="py-3 pr-4">Product</th>
                          <th className="py-3 px-4">Category</th>
                          <th className="py-3 px-4">Price (₹)</th>
                          <th className="py-3 px-4">Unit</th>
                          <th className="py-3 px-4">In-Stock</th>
                          <th className="py-3 pl-4 text-right">Actions</th>
                        </tr>
                      </thead>
                      <tbody className="divide-y divide-emerald-border/60">
                        {products.map((item) => {
                          const draftValue = priceDrafts[item.id] ?? String(item.price);
                          const isDirty =
                            priceDrafts[item.id] !== undefined &&
                            Number(priceDrafts[item.id]) !== item.price;
                          return (
                            <tr key={item.id} className={item.hidden ? 'opacity-50' : ''}>
                              <td className="py-3 pr-4">
                                <div className="flex items-center gap-3">
                                  <div className="w-10 h-10 rounded-xl overflow-hidden bg-product-card shrink-0">
                                    <SafeImage
                                      src={item.img}
                                      alt={item.names.en}
                                      className="w-full h-full object-cover"
                                    />
                                  </div>
                                  <div className="min-w-0">
                                    <div className="font-headline text-sm font-semibold text-on-emerald-card">
                                      {item.names.en}
                                    </div>
                                    <div className="text-xs text-sage-muted truncate">
                                      {item.names.ta} · {item.names.hi}
                                    </div>
                                  </div>
                                </div>
                              </td>
                              <td className="py-3 px-4 text-xs font-semibold text-sage-muted uppercase tracking-wide">
                                {item.cat}
                              </td>
                              <td className="py-3 px-4">
                                <div className="inline-flex items-center gap-1.5">
                                  <input
                                    type="number"
                                    min="1"
                                    max="100000"
                                    value={draftValue}
                                    onChange={(e) =>
                                      setPriceDrafts((prev) => ({
                                        ...prev,
                                        [item.id]: e.target.value,
                                      }))
                                    }
                                    onBlur={() => handleSavePrice(item)}
                                    onKeyDown={(e) => {
                                      if (e.key === 'Enter') {
                                        e.preventDefault();
                                        handleSavePrice(item);
                                      }
                                    }}
                                    aria-label={`Edit price for ${item.names.en}`}
                                    className="w-20 rounded-lg bg-forest-bg border border-emerald-border text-on-forest-bg font-mono text-xs px-2.5 py-1.5 tabular-nums focus:border-lime-cta focus:outline-none"
                                  />
                                  {isDirty && (
                                    <button
                                      type="button"
                                      onClick={() => handleSavePrice(item)}
                                      aria-label={`Save price for ${item.names.en}`}
                                      className="p-1.5 rounded-lg bg-lime-cta text-on-lime-cta cursor-pointer"
                                    >
                                      <Check className="w-3.5 h-3.5" />
                                    </button>
                                  )}
                                </div>
                              </td>
                              <td className="py-3 px-4 font-mono text-xs text-sage-muted">
                                /{item.unit}
                              </td>
                              <td className="py-3 px-4">
                                <button
                                  type="button"
                                  onClick={() => handleToggleStock(item)}
                                  className={`px-3 py-1 rounded-full text-xs font-semibold whitespace-nowrap cursor-pointer transition-colors ${
                                    item.stock
                                      ? 'bg-lime-cta text-on-lime-cta hover:bg-lime-soft'
                                      : 'bg-orange-accent text-on-orange-accent'
                                  }`}
                                >
                                  {item.stock ? 'In Stock' : 'Out of Stock'}
                                </button>
                              </td>
                              <td className="py-3 pl-4 text-right">
                                <div className="inline-flex items-center gap-1.5">
                                  <button
                                    type="button"
                                    onClick={() => handleToggleHidden(item)}
                                    title={
                                      item.hidden ? 'Show on storefront' : 'Hide from storefront'
                                    }
                                    aria-label={
                                      item.hidden
                                        ? `Show ${item.names.en}`
                                        : `Hide ${item.names.en}`
                                    }
                                    className="p-2 rounded-lg bg-forest-bg border border-emerald-border text-sage-muted hover:text-on-forest-bg cursor-pointer"
                                  >
                                    {item.hidden ? (
                                      <EyeOff className="w-4 h-4" />
                                    ) : (
                                      <Eye className="w-4 h-4" />
                                    )}
                                  </button>
                                  <button
                                    type="button"
                                    onClick={() => handleDelete(item)}
                                    title={`Delete ${item.names.en}`}
                                    aria-label={`Delete ${item.names.en}`}
                                    className="p-2 rounded-lg bg-forest-bg border border-emerald-border text-sage-muted hover:text-orange-accent cursor-pointer"
                                  >
                                    <Trash2 className="w-4 h-4" />
                                  </button>
                                </div>
                              </td>
                            </tr>
                          );
                        })}
                      </tbody>
                    </table>
                  </div>

                  {/* Mobile Inventory Cards */}
                  <div className="md:hidden flex flex-col gap-3">
                    {products.map((item) => {
                      const draftValue = priceDrafts[item.id] ?? String(item.price);
                      const isDirty =
                        priceDrafts[item.id] !== undefined &&
                        Number(priceDrafts[item.id]) !== item.price;
                      return (
                        <div
                          key={item.id}
                          className={`bg-forest-surface border border-emerald-border rounded-2xl p-3.5 flex flex-col gap-3 ${
                            item.hidden ? 'opacity-60' : ''
                          }`}
                        >
                          <div className="flex items-center gap-3">
                            <div className="w-12 h-12 rounded-xl overflow-hidden bg-product-card shrink-0">
                              <SafeImage
                                src={item.img}
                                alt={item.names.en}
                                className="w-full h-full object-cover"
                              />
                            </div>
                            <div className="min-w-0 flex-1">
                              <div className="font-headline text-sm font-bold text-on-emerald-card truncate">
                                {item.names.en}
                              </div>
                              <div className="text-xs text-sage-muted truncate">
                                {item.names.ta} · {item.names.hi}
                              </div>
                              <div className="text-[11px] text-lime-cta uppercase font-semibold mt-0.5">
                                {item.cat} · /{item.unit}
                              </div>
                            </div>
                          </div>

                          <div className="flex flex-wrap items-center justify-between gap-2 pt-2 border-t border-emerald-border/60">
                            <div className="inline-flex items-center gap-1.5">
                              <span className="text-xs text-sage-muted">₹</span>
                              <input
                                type="number"
                                min="1"
                                max="100000"
                                value={draftValue}
                                onChange={(e) =>
                                  setPriceDrafts((prev) => ({
                                    ...prev,
                                    [item.id]: e.target.value,
                                  }))
                                }
                                onBlur={() => handleSavePrice(item)}
                                aria-label={`Edit price for ${item.names.en}`}
                                className="w-20 rounded-lg bg-forest-bg border border-emerald-border text-on-forest-bg font-mono text-xs px-2.5 py-2 tabular-nums"
                              />
                              {isDirty && (
                                <button
                                  type="button"
                                  onClick={() => handleSavePrice(item)}
                                  aria-label={`Save price for ${item.names.en}`}
                                  className="p-2 rounded-lg bg-lime-cta text-on-lime-cta"
                                >
                                  <Check className="w-3.5 h-3.5" />
                                </button>
                              )}
                            </div>

                            <div className="flex items-center gap-1.5">
                              <button
                                type="button"
                                onClick={() => handleToggleStock(item)}
                                className={`px-3 py-1.5 rounded-full text-xs font-semibold whitespace-nowrap ${
                                  item.stock
                                    ? 'bg-lime-cta text-on-lime-cta'
                                    : 'bg-orange-accent text-on-orange-accent'
                                }`}
                              >
                                {item.stock ? 'In Stock' : 'Out'}
                              </button>
                              <button
                                type="button"
                                onClick={() => handleToggleHidden(item)}
                                aria-label={
                                  item.hidden ? `Show ${item.names.en}` : `Hide ${item.names.en}`
                                }
                                className="p-2 rounded-lg bg-forest-bg border border-emerald-border text-sage-muted"
                              >
                                {item.hidden ? (
                                  <EyeOff className="w-4 h-4" />
                                ) : (
                                  <Eye className="w-4 h-4" />
                                )}
                              </button>
                              <button
                                type="button"
                                onClick={() => handleDelete(item)}
                                aria-label={`Delete ${item.names.en}`}
                                className="p-2 rounded-lg bg-forest-bg border border-emerald-border text-sage-muted"
                              >
                                <Trash2 className="w-4 h-4" />
                              </button>
                            </div>
                          </div>
                        </div>
                      );
                    })}
                  </div>
                </>
              )}
            </section>
          </>
        )}
      </main>

      <footer className="bg-forest-surface border-t border-emerald-border">
        <div className="max-w-7xl mx-auto px-4 lg:px-6 py-5 flex flex-wrap items-center justify-between gap-3">
          <div className="flex items-center gap-2.5">
            <div className="bg-product-card rounded-lg p-1 border border-emerald-border w-8 h-8 flex items-center justify-center overflow-hidden">
              <SafeImage
                src={STORE_INFO.logo}
                alt="ZAAFAR MART Logo"
                className="w-full h-full object-contain"
              />
            </div>
            <span className="text-xs text-sage-muted">
              {STORE_INFO.brand} · {STORE_INFO.address}
            </span>
          </div>
          <span className="font-mono text-xs text-sage-muted">
            WhatsApp: +{storeConfig.whatsappDigits}
          </span>
        </div>
      </footer>
    </div>
  );
}
