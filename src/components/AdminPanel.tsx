import { FormEvent, useEffect, useState } from 'react';
import { signInWithPopup, signOut, User } from 'firebase/auth';
import {
  ArrowLeft,
  Check,
  Database,
  Eye,
  EyeOff,
  Lock,
  LogOut,
  Settings,
  ShieldAlert,
  ShieldCheck,
  Trash2,
} from 'lucide-react';
import { IMAGE_PRESETS, STORE_INFO } from '../data/catalog';
import {
  fetchAdminStatus,
  ServerAdminStatus,
  submitAdminLogin,
  submitAdminLogout,
  submitAdminSetup,
} from '../lib/adminAuthClient';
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

function formatLockout(totalSeconds: number): string {
  const safe = Math.max(0, Math.floor(totalSeconds));
  const mins = Math.floor(safe / 60);
  const secs = safe % 60;
  return mins > 0 ? `${mins}m ${String(secs).padStart(2, '0')}s` : `${secs}s`;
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
  const [serverReady, setServerReady] = useState(false);
  const [serverStatus, setServerStatus] = useState<ServerAdminStatus>({
    authMode: 'setup_required',
    authenticated: false,
    username: null,
    csrfToken: null,
    expiresAt: null,
    lockoutRemainingSec: 0,
  });
  const [loginUser, setLoginUser] = useState('');
  const [loginPass, setLoginPass] = useState('');
  const [showPass, setShowPass] = useState(false);
  const [lockoutSec, setLockoutSec] = useState(0);
  const [serverError, setServerError] = useState<string | null>(null);
  const [serverBusy, setServerBusy] = useState(false);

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
    let cancelled = false;
    fetchAdminStatus()
      .then((status) => {
        if (cancelled) return;
        setServerStatus(status);
        setLockoutSec(status.lockoutRemainingSec || 0);
        setServerError(null);
      })
      .catch((err) => {
        if (cancelled) return;
        setServerError(
          err instanceof Error ? err.message : 'Unable to connect to the admin authentication server.'
        );
      })
      .finally(() => {
        if (!cancelled) setServerReady(true);
      });
    return () => {
      cancelled = true;
    };
  }, []);

  useEffect(() => {
    if (lockoutSec <= 0) return;
    const timer = window.setInterval(() => {
      setLockoutSec((prev) => (prev <= 1 ? 0 : prev - 1));
    }, 1000);
    return () => window.clearInterval(timer);
  }, [lockoutSec > 0]);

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

  const handleServerSetup = async (e: FormEvent) => {
    e.preventDefault();
    setServerError(null);
    setServerBusy(true);
    try {
      const result = await submitAdminSetup(loginUser.trim(), loginPass);
      if (!result.ok || !result.data) {
        setServerError(result.error || 'Could not complete admin setup.');
        return;
      }
      setServerStatus({
        authMode: 'configured',
        authenticated: true,
        username: result.data.username,
        csrfToken: result.data.csrfToken,
        expiresAt: result.data.expiresAt,
        lockoutRemainingSec: 0,
      });
      setLoginPass('');
      setLockoutSec(0);
      showToast('ok', `Admin account "${result.data.username}" configured and signed in.`);
    } catch {
      setServerError('Network error while setting up admin access.');
    } finally {
      setServerBusy(false);
    }
  };

  const handleServerLogin = async (e: FormEvent) => {
    e.preventDefault();
    if (lockoutSec > 0) return;
    setServerError(null);
    setServerBusy(true);
    try {
      const result = await submitAdminLogin(loginUser.trim(), loginPass);
      if (!result.ok || !result.data) {
        if (result.lockoutRemainingSec && result.lockoutRemainingSec > 0) {
          setLockoutSec(result.lockoutRemainingSec);
        }
        const suffix =
          typeof result.remainingAttempts === 'number' && result.remainingAttempts > 0
            ? ` (${result.remainingAttempts} attempt${result.remainingAttempts === 1 ? '' : 's'} remaining)`
            : '';
        setServerError(`${result.error || 'Invalid username or password.'}${suffix}`);
        return;
      }
      setServerStatus((prev) => ({
        ...prev,
        authenticated: true,
        username: result.data!.username,
        csrfToken: result.data!.csrfToken,
        expiresAt: result.data!.expiresAt,
        lockoutRemainingSec: 0,
      }));
      setLoginPass('');
      setLockoutSec(0);
      showToast('ok', `Signed in as ${result.data.username}.`);
    } catch {
      setServerError('Network error while signing in.');
    } finally {
      setServerBusy(false);
    }
  };

  const handleServerLogout = async () => {
    setServerBusy(true);
    try {
      await submitAdminLogout(serverStatus.csrfToken);
    } catch {
      // Clear local session state regardless of network hiccup.
    } finally {
      setServerStatus((prev) => ({
        ...prev,
        authenticated: false,
        username: null,
        csrfToken: null,
        expiresAt: null,
      }));
      setLoginPass('');
      setServerError(null);
      setServerBusy(false);
    }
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

  const handleFirebaseSignOut = async () => {
    setAuthError(null);
    await signOut(auth);
  };

  const canWriteFirestore = Boolean(serverStatus.authenticated && user && isAdmin);

  const handleSeedCatalog = async () => {
    if (!canWriteFirestore || !user) return;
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
    if (!canWriteFirestore || !user) return;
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
    if (!canWriteFirestore) return;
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
    if (!canWriteFirestore) return;
    try {
      await updateProductInFirestore(item.id, { stock: !item.stock });
      showToast('ok', `${item.names.en} marked ${!item.stock ? 'In Stock' : 'Out of Stock'}.`);
    } catch (err) {
      showToast('err', err instanceof Error ? err.message : 'Failed to update stock status.');
    }
  };

  const handleToggleHidden = async (item: Product) => {
    if (!canWriteFirestore) return;
    try {
      await updateProductInFirestore(item.id, { hidden: !item.hidden });
      showToast('ok', `${item.names.en} is now ${!item.hidden ? 'hidden' : 'visible'} on storefront.`);
    } catch (err) {
      showToast('err', err instanceof Error ? err.message : 'Failed to toggle visibility.');
    }
  };

  const handleDelete = async (item: Product) => {
    if (!canWriteFirestore) return;
    try {
      await deleteProductInFirestore(item.id);
      showToast('ok', `Deleted "${item.names.en}" from Firestore.`);
    } catch (err) {
      showToast('err', err instanceof Error ? err.message : 'Failed to delete product.');
    }
  };

  const handleSaveConfig = async (e: FormEvent) => {
    e.preventDefault();
    if (!canWriteFirestore) return;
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

  const isSetupMode = serverStatus.authMode === 'setup_required';

  return (
    <div className="min-h-screen flex flex-col bg-forest-bg text-on-forest-bg">
      {/* Admin Header */}
      <header className="sticky top-0 z-30 bg-forest-bg/90 backdrop-blur-md border-b border-emerald-border">
        <div className="max-w-7xl mx-auto px-4 lg:px-6 py-3 flex flex-wrap items-center justify-between gap-3">
          <button
            type="button"
            onClick={onBackToStorefront}
            className="flex items-center gap-3 text-left cursor-pointer min-w-0 min-h-[44px]"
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
            {serverStatus.authenticated && (
              <button
                type="button"
                disabled={serverBusy}
                onClick={handleServerLogout}
                data-testid="admin-logout-btn"
                className="glass-btn glass-btn-dark rounded-full inline-flex items-center gap-1.5 px-4 py-2 min-h-[44px] text-xs font-semibold whitespace-nowrap disabled:opacity-60"
              >
                <LogOut className="w-3.5 h-3.5" aria-hidden="true" />
                <span>Sign Out</span>
              </button>
            )}
            <button
              type="button"
              onClick={onBackToStorefront}
              className="glass-btn glass-btn-light rounded-full inline-flex items-center gap-1.5 px-4 py-2 min-h-[44px] font-semibold text-xs sm:text-sm whitespace-nowrap"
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
            className={`glass-surface rounded-2xl px-4 py-3 text-sm font-semibold border ${
              notice.type === 'ok'
                ? 'border-lime-cta/60 text-lime-cta'
                : 'border-orange-accent text-orange-accent'
            }`}
          >
            {notice.text}
          </div>
        )}

        {/* Server Route Guard: Never render admin controls before server session is verified */}
        {!serverReady ? (
          <section className="max-w-lg w-full mx-auto glass-surface rounded-3xl p-8 text-center">
            <p className="text-sm text-sage-muted">Verifying secure admin session…</p>
          </section>
        ) : !serverStatus.authenticated ? (
          <section
            data-testid="admin-auth-gate"
            className="max-w-lg w-full mx-auto glass-surface rounded-3xl p-6 sm:p-8 flex flex-col gap-5"
          >
            <div className="flex items-start justify-between gap-3">
              <div>
                <h1 className="font-headline text-2xl font-bold text-on-emerald-card">
                  {isSetupMode ? 'First-Time Admin Setup' : 'Admin Sign In'}
                </h1>
                <p className="text-sm text-sage-muted mt-1">
                  {isSetupMode
                    ? 'Create your store admin credentials to lock this dashboard.'
                    : 'Enter your store admin credentials to open the dashboard.'}
                </p>
              </div>
              <Lock className="w-7 h-7 text-lime-cta shrink-0 mt-0.5" aria-hidden="true" />
            </div>

            <div className="bg-forest-surface/80 border border-emerald-border rounded-2xl p-4 text-xs text-sage-muted leading-relaxed">
              {isSetupMode ? (
                <>
                  Choose an admin username (4–40 characters, case-insensitive) and a password
                  (minimum 6 characters, case-sensitive). Credentials are hashed with salted scrypt
                  on the server and cannot be overwritten after setup. You can also configure{' '}
                  <span className="font-mono text-on-emerald-card">ADMIN_USERNAME</span> and{' '}
                  <span className="font-mono text-on-emerald-card">ADMIN_PASSWORD</span> in your
                  environment secrets.
                </>
              ) : (
                <>
                  Protected by salted scrypt password verification, HttpOnly session cookies, CSRF
                  protection, and automatic temporary lockout after 5 failed attempts.
                </>
              )}
            </div>

            {lockoutSec > 0 && (
              <div
                role="alert"
                data-testid="admin-lockout-banner"
                className="bg-forest-surface border border-orange-accent rounded-2xl px-4 py-3 text-xs text-orange-accent flex items-center gap-2"
              >
                <ShieldAlert className="w-4 h-4 shrink-0" aria-hidden="true" />
                <span>
                  Too many failed attempts. Sign-in is temporarily locked for{' '}
                  <strong className="font-mono tabular-nums">{formatLockout(lockoutSec)}</strong>.
                </span>
              </div>
            )}

            {serverError && lockoutSec === 0 && (
              <div
                role="alert"
                data-testid="admin-auth-error"
                className="bg-forest-surface border border-orange-accent rounded-2xl px-4 py-3 text-xs text-orange-accent"
              >
                {serverError}
              </div>
            )}

            <form
              onSubmit={isSetupMode ? handleServerSetup : handleServerLogin}
              className="flex flex-col gap-4"
            >
              <div>
                <label
                  htmlFor="admin-username"
                  className="block text-xs font-semibold text-sage-muted mb-1.5"
                >
                  Admin Username
                </label>
                <input
                  id="admin-username"
                  type="text"
                  autoComplete="username"
                  required
                  minLength={isSetupMode ? 4 : 1}
                  maxLength={64}
                  disabled={serverBusy || lockoutSec > 0}
                  value={loginUser}
                  onChange={(e) => setLoginUser(e.target.value)}
                  placeholder="zaafarthowfi"
                  className="w-full rounded-xl bg-forest-bg border border-emerald-border text-on-forest-bg placeholder:text-sage-muted/60 text-sm px-4 py-3 min-h-[44px] focus:border-lime-cta focus:outline-none disabled:opacity-60"
                />
              </div>

              <div>
                <label
                  htmlFor="admin-password"
                  className="block text-xs font-semibold text-sage-muted mb-1.5"
                >
                  Password
                </label>
                <div className="relative">
                  <input
                    id="admin-password"
                    type={showPass ? 'text' : 'password'}
                    autoComplete={isSetupMode ? 'new-password' : 'current-password'}
                    required
                    minLength={isSetupMode ? 6 : 1}
                    maxLength={128}
                    disabled={serverBusy || lockoutSec > 0}
                    value={loginPass}
                    onChange={(e) => setLoginPass(e.target.value)}
                    placeholder={isSetupMode ? 'Minimum 6 characters' : 'Enter password'}
                    className="w-full rounded-xl bg-forest-bg border border-emerald-border text-on-forest-bg placeholder:text-sage-muted/60 text-sm pl-4 pr-12 py-3 min-h-[44px] focus:border-lime-cta focus:outline-none disabled:opacity-60"
                  />
                  <button
                    type="button"
                    onClick={() => setShowPass((v) => !v)}
                    aria-label={showPass ? 'Hide password' : 'Show password'}
                    className="absolute right-1.5 top-1/2 -translate-y-1/2 w-9 h-9 rounded-lg flex items-center justify-center text-sage-muted hover:text-on-forest-bg cursor-pointer"
                  >
                    {showPass ? (
                      <EyeOff className="w-4 h-4" aria-hidden="true" />
                    ) : (
                      <Eye className="w-4 h-4" aria-hidden="true" />
                    )}
                  </button>
                </div>
              </div>

              <button
                type="submit"
                disabled={serverBusy || lockoutSec > 0}
                data-testid="admin-submit-btn"
                className="glass-btn glass-btn-primary rounded-full w-full py-3 px-5 min-h-[48px] font-semibold text-sm flex items-center justify-center gap-2 disabled:opacity-60"
              >
                <ShieldCheck className="w-4 h-4" aria-hidden="true" />
                <span>
                  {serverBusy
                    ? isSetupMode
                      ? 'Saving credentials…'
                      : 'Verifying…'
                    : isSetupMode
                      ? 'Create Admin Account & Enter'
                      : 'Sign In to Admin Panel'}
                </span>
              </button>
            </form>
          </section>
        ) : (
          <>
            {/* Verified Admin Top Row: Session + Cloud Sync Card + Add New Product Form */}
            <div className="grid grid-cols-1 lg:grid-cols-12 gap-5 items-stretch">
              <div className="lg:col-span-4 flex flex-col gap-5">
                {/* Verified Admin Session + Firestore Cloud Sync */}
                <section
                  data-testid="admin-verified-card"
                  className="glass-surface rounded-3xl p-5 flex flex-col gap-3"
                >
                  <div className="flex items-center justify-between gap-2">
                    <h1 className="font-headline text-lg font-bold text-on-emerald-card">
                      Admin Verified
                    </h1>
                    <ShieldCheck className="w-5 h-5 text-lime-cta shrink-0" aria-hidden="true" />
                  </div>
                  <p className="text-xs text-sage-muted break-all font-mono">
                    Session: {serverStatus.username}
                  </p>
                  <div className="flex items-center gap-2 text-xs text-lime-cta">
                    <Database className="w-4 h-4 shrink-0" aria-hidden="true" />
                    <span>
                      {isFirestoreBacked
                        ? 'Live Firestore catalog connected'
                        : 'Firestore empty — ready to seed'}
                    </span>
                  </div>

                  {/* Firestore Cloud Sync (Google Auth gate preserves Firestore security rules) */}
                  <div className="mt-1 pt-3 border-t border-emerald-border/70 flex flex-col gap-2.5">
                    <div className="text-[11px] font-semibold text-sage-muted uppercase tracking-wide">
                      Firestore Cloud Sync
                    </div>
                    {!authReady ? (
                      <p className="text-xs text-sage-muted">Checking Google auth status…</p>
                    ) : !user ? (
                      <>
                        <p className="text-xs text-sage-muted leading-relaxed">
                          Connect the authorized Google account to save product and delivery updates
                          to Firestore.
                        </p>
                        {authError && (
                          <p role="alert" className="text-xs text-orange-accent">
                            {authError}
                          </p>
                        )}
                        <button
                          type="button"
                          disabled={busy}
                          onClick={handleGoogleSignIn}
                          className="glass-btn glass-btn-light rounded-full w-full py-2.5 px-4 min-h-[44px] font-semibold text-xs flex items-center justify-center gap-2 disabled:opacity-60"
                        >
                          <ShieldCheck className="w-4 h-4" aria-hidden="true" />
                          <span>{busy ? 'Opening Google Sign-In…' : 'Connect Google Account'}</span>
                        </button>
                      </>
                    ) : !isAdmin ? (
                      <>
                        <p className="text-xs text-orange-accent leading-relaxed">
                          Signed in as <span className="font-mono">{user.email}</span>, which lacks
                          Firestore write permissions.
                        </p>
                        <button
                          type="button"
                          onClick={handleFirebaseSignOut}
                          className="glass-btn glass-btn-dark rounded-full self-start px-4 py-2 min-h-[44px] font-semibold text-xs"
                        >
                          Switch Google Account
                        </button>
                      </>
                    ) : (
                      <div className="flex flex-wrap items-center justify-between gap-2">
                        <span className="text-xs font-mono text-on-emerald-card truncate">
                          {user.email}
                        </span>
                        <button
                          type="button"
                          onClick={handleFirebaseSignOut}
                          className="glass-btn glass-btn-dark rounded-full px-3 py-1.5 text-[11px] font-semibold"
                        >
                          Disconnect
                        </button>
                      </div>
                    )}
                  </div>

                  {!isFirestoreBacked && canWriteFirestore && (
                    <button
                      type="button"
                      disabled={busy}
                      onClick={handleSeedCatalog}
                      className="glass-btn glass-btn-primary rounded-full w-full mt-1 py-2.5 px-4 min-h-[44px] font-semibold text-xs disabled:opacity-60"
                    >
                      Seed Starter Catalog (8 items)
                    </button>
                  )}
                </section>

                {/* Storefront Settings Editor */}
                <section className="glass-surface rounded-3xl p-5 flex flex-col gap-3 flex-1">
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
                          disabled={!canWriteFirestore}
                          value={cfgDeliveryFee}
                          onChange={(e) => setCfgDeliveryFee(e.target.value)}
                          className="w-full rounded-xl bg-forest-bg border border-emerald-border text-on-forest-bg font-mono text-xs px-3 py-2 tabular-nums focus:border-lime-cta focus:outline-none disabled:opacity-60"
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
                          disabled={!canWriteFirestore}
                          value={cfgThreshold}
                          onChange={(e) => setCfgThreshold(e.target.value)}
                          className="w-full rounded-xl bg-forest-bg border border-emerald-border text-on-forest-bg font-mono text-xs px-3 py-2 tabular-nums focus:border-lime-cta focus:outline-none disabled:opacity-60"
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
                        disabled={!canWriteFirestore}
                        value={cfgWhatsapp}
                        onChange={(e) => setCfgWhatsapp(e.target.value)}
                        className="w-full rounded-xl bg-forest-bg border border-emerald-border text-on-forest-bg font-mono text-xs px-3 py-2 tabular-nums focus:border-lime-cta focus:outline-none disabled:opacity-60"
                      />
                    </div>
                    <button
                      type="submit"
                      disabled={busy || !canWriteFirestore}
                      className="glass-btn glass-btn-dark rounded-full w-full py-2.5 px-4 min-h-[44px] font-semibold text-xs text-lime-cta disabled:opacity-60"
                    >
                      Save Settings
                    </button>
                  </form>
                </section>
              </div>

              {/* Add New Product Form */}
              <section className="lg:col-span-8 glass-surface rounded-3xl p-5 sm:p-6 flex flex-col justify-between gap-4 h-full">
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
                      disabled={!canWriteFirestore}
                      value={nameEn}
                      onChange={(e) => setNameEn(e.target.value)}
                      placeholder="e.g., Curry Leaves"
                      className="w-full rounded-xl bg-forest-bg border border-emerald-border text-on-forest-bg placeholder:text-sage-muted/70 text-sm px-3.5 py-2.5 focus:border-lime-cta focus:outline-none disabled:opacity-60"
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
                      disabled={!canWriteFirestore}
                      value={nameTa}
                      onChange={(e) => setNameTa(e.target.value)}
                      placeholder="e.g., கறிவேப்பிலை"
                      className="w-full rounded-xl bg-forest-bg border border-emerald-border text-on-forest-bg placeholder:text-sage-muted/70 text-sm px-3.5 py-2.5 focus:border-lime-cta focus:outline-none disabled:opacity-60"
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
                      disabled={!canWriteFirestore}
                      value={nameHi}
                      onChange={(e) => setNameHi(e.target.value)}
                      placeholder="e.g., करी पत्ता"
                      className="w-full rounded-xl bg-forest-bg border border-emerald-border text-on-forest-bg placeholder:text-sage-muted/70 text-sm px-3.5 py-2.5 focus:border-lime-cta focus:outline-none disabled:opacity-60"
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
                      disabled={!canWriteFirestore}
                      value={cat}
                      onChange={(e) => setCat(e.target.value as Category)}
                      className="w-full rounded-xl bg-forest-bg border border-emerald-border text-on-forest-bg text-sm px-3.5 py-2.5 focus:border-lime-cta focus:outline-none disabled:opacity-60"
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
                      disabled={!canWriteFirestore}
                      value={price}
                      onChange={(e) => setPrice(e.target.value)}
                      placeholder="45"
                      className="w-full rounded-xl bg-forest-bg border border-emerald-border text-on-forest-bg font-mono text-sm px-3.5 py-2.5 tabular-nums focus:border-lime-cta focus:outline-none disabled:opacity-60"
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
                      disabled={!canWriteFirestore}
                      value={unit}
                      onChange={(e) => setUnit(e.target.value as Unit)}
                      className="w-full rounded-xl bg-forest-bg border border-emerald-border text-on-forest-bg text-sm px-3.5 py-2.5 focus:border-lime-cta focus:outline-none disabled:opacity-60"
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
                      disabled={!canWriteFirestore}
                      value={img}
                      onChange={(e) => setImg(e.target.value)}
                      className="w-full rounded-xl bg-forest-bg border border-emerald-border text-on-forest-bg font-mono text-xs px-3.5 py-2.5 focus:border-lime-cta focus:outline-none disabled:opacity-60"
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
                      disabled={!canWriteFirestore}
                      value={IMAGE_PRESETS.some((p) => p.path === img) ? img : ''}
                      onChange={(e) => {
                        if (e.target.value) setImg(e.target.value);
                      }}
                      className="w-full rounded-xl bg-forest-bg border border-emerald-border text-on-forest-bg text-sm px-3 py-2.5 focus:border-lime-cta focus:outline-none disabled:opacity-60"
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
                    <label className="inline-flex items-center gap-2 cursor-pointer min-h-[44px]">
                      <input
                        type="checkbox"
                        disabled={!canWriteFirestore}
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
                      disabled={busy || !canWriteFirestore}
                      className="glass-btn glass-btn-primary rounded-full px-6 py-2.5 min-h-[44px] font-semibold text-sm whitespace-nowrap shrink-0 disabled:opacity-60"
                    >
                      Add Product
                    </button>
                  </div>
                </form>
              </section>
            </div>

            {/* Product Inventory — Table on Desktop (md+), Stacked Cards on Mobile */}
            <section className="glass-surface rounded-3xl p-5 sm:p-6 flex flex-col gap-4">
              <div className="flex flex-wrap items-center justify-between gap-3">
                <div>
                  <h2 className="font-headline text-xl sm:text-2xl font-bold text-on-emerald-card">
                    Catalog Inventory
                  </h2>
                  <p className="text-xs sm:text-sm text-sage-muted">
                    Update prices (click check or blur), toggle stock, hide, or delete items live in
                    Firestore.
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
                    Your Firestore catalog is currently empty.{' '}
                    {canWriteFirestore
                      ? 'Seed the 8 starter items or add a new product above to begin storing data in Firestore.'
                      : 'Connect your authorized Google account above to seed or manage catalog items in Firestore.'}
                  </p>
                  {canWriteFirestore && (
                    <button
                      type="button"
                      disabled={busy}
                      onClick={handleSeedCatalog}
                      className="glass-btn glass-btn-primary rounded-full px-5 py-2.5 min-h-[44px] font-semibold text-sm disabled:opacity-60"
                    >
                      Seed Starter Catalog (8 items)
                    </button>
                  )}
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
                                    disabled={!canWriteFirestore}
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
                                    className="w-20 rounded-lg bg-forest-bg border border-emerald-border text-on-forest-bg font-mono text-xs px-2.5 py-1.5 tabular-nums focus:border-lime-cta focus:outline-none disabled:opacity-60"
                                  />
                                  {isDirty && canWriteFirestore && (
                                    <button
                                      type="button"
                                      onClick={() => handleSavePrice(item)}
                                      aria-label={`Save price for ${item.names.en}`}
                                      className="glass-btn glass-btn-primary p-1.5 rounded-lg"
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
                                  disabled={!canWriteFirestore}
                                  onClick={() => handleToggleStock(item)}
                                  className={`glass-btn rounded-full px-3 py-1.5 text-xs font-semibold whitespace-nowrap disabled:opacity-60 ${
                                    item.stock ? 'glass-btn-primary' : 'glass-btn-danger'
                                  }`}
                                >
                                  {item.stock ? 'In Stock' : 'Out of Stock'}
                                </button>
                              </td>
                              <td className="py-3 pl-4 text-right">
                                <div className="inline-flex items-center gap-1.5">
                                  <button
                                    type="button"
                                    disabled={!canWriteFirestore}
                                    onClick={() => handleToggleHidden(item)}
                                    title={
                                      item.hidden ? 'Show on storefront' : 'Hide from storefront'
                                    }
                                    aria-label={
                                      item.hidden
                                        ? `Show ${item.names.en}`
                                        : `Hide ${item.names.en}`
                                    }
                                    className="glass-btn glass-btn-dark p-2 rounded-lg disabled:opacity-60"
                                  >
                                    {item.hidden ? (
                                      <EyeOff className="w-4 h-4" />
                                    ) : (
                                      <Eye className="w-4 h-4" />
                                    )}
                                  </button>
                                  <button
                                    type="button"
                                    disabled={!canWriteFirestore}
                                    onClick={() => handleDelete(item)}
                                    title={`Delete ${item.names.en}`}
                                    aria-label={`Delete ${item.names.en}`}
                                    className="glass-btn glass-btn-danger p-2 rounded-lg disabled:opacity-60"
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
                                disabled={!canWriteFirestore}
                                value={draftValue}
                                onChange={(e) =>
                                  setPriceDrafts((prev) => ({
                                    ...prev,
                                    [item.id]: e.target.value,
                                  }))
                                }
                                onBlur={() => handleSavePrice(item)}
                                aria-label={`Edit price for ${item.names.en}`}
                                className="w-20 rounded-lg bg-forest-bg border border-emerald-border text-on-forest-bg font-mono text-xs px-2.5 py-2 tabular-nums disabled:opacity-60"
                              />
                              {isDirty && canWriteFirestore && (
                                <button
                                  type="button"
                                  onClick={() => handleSavePrice(item)}
                                  aria-label={`Save price for ${item.names.en}`}
                                  className="glass-btn glass-btn-primary p-2 rounded-lg min-w-[44px] min-h-[44px] flex items-center justify-center"
                                >
                                  <Check className="w-3.5 h-3.5" />
                                </button>
                              )}
                            </div>

                            <div className="flex items-center gap-1.5">
                              <button
                                type="button"
                                disabled={!canWriteFirestore}
                                onClick={() => handleToggleStock(item)}
                                className={`glass-btn rounded-full px-3 py-2 min-h-[44px] text-xs font-semibold whitespace-nowrap disabled:opacity-60 ${
                                  item.stock ? 'glass-btn-primary' : 'glass-btn-danger'
                                }`}
                              >
                                {item.stock ? 'In Stock' : 'Out'}
                              </button>
                              <button
                                type="button"
                                disabled={!canWriteFirestore}
                                onClick={() => handleToggleHidden(item)}
                                aria-label={
                                  item.hidden ? `Show ${item.names.en}` : `Hide ${item.names.en}`
                                }
                                className="glass-btn glass-btn-dark p-2.5 min-w-[44px] min-h-[44px] rounded-lg flex items-center justify-center disabled:opacity-60"
                              >
                                {item.hidden ? (
                                  <EyeOff className="w-4 h-4" />
                                ) : (
                                  <Eye className="w-4 h-4" />
                                )}
                              </button>
                              <button
                                type="button"
                                disabled={!canWriteFirestore}
                                onClick={() => handleDelete(item)}
                                aria-label={`Delete ${item.names.en}`}
                                className="glass-btn glass-btn-danger p-2.5 min-w-[44px] min-h-[44px] rounded-lg flex items-center justify-center disabled:opacity-60"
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
