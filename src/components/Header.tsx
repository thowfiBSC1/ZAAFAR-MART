import { FormEvent, useEffect, useRef, useState } from 'react';
import {
  ArrowDown,
  BadgeCheck,
  Banknote,
  Clock,
  Menu,
  PartyPopper,
  Search,
  ShieldCheck,
  ShoppingBag,
  Truck,
  X,
} from 'lucide-react';
import { Dictionary, STORE_INFO } from '../data/catalog';
import { CalcState, Lang, Product } from '../types/store';
import { ProductCard } from './ProductCard';
import { SafeImage } from './SafeImage';

interface HeaderProps {
  lang: Lang;
  dict: Dictionary;
  cartCount: number;
  searchQuery: string;
  searchResults: Product[];
  calcMap: Record<string, CalcState>;
  freeDeliveryThreshold: number;
  onChangeLang: (lang: Lang) => void;
  onSearchChange: (q: string) => void;
  onUpdateCalc: (id: string, next: CalcState) => void;
  onAddToCart: (product: Product, calc: CalcState) => void;
  onOpenCart: () => void;
  onOpenAdmin: () => void;
}

const LANG_OPTIONS: { id: Lang; label: string }[] = [
  { id: 'en', label: 'EN' },
  { id: 'ta', label: 'தமிழ்' },
  { id: 'hi', label: 'हिन्दी' },
];

function getDefaultCalc(product: Product): CalcState {
  return product.unit === 'kg' ? { val: 500, mode: 'g' } : { val: 1, mode: 'piece' };
}

export function Header({
  lang,
  dict,
  cartCount,
  searchQuery,
  searchResults,
  calcMap,
  freeDeliveryThreshold,
  onChangeLang,
  onSearchChange,
  onUpdateCalc,
  onAddToCart,
  onOpenCart,
  onOpenAdmin,
}: HeaderProps) {
  const [searchOpen, setSearchOpen] = useState(false);
  const [mobileNavOpen, setMobileNavOpen] = useState(false);
  const [activeNav, setActiveNav] = useState('home');
  const searchInputRef = useRef<HTMLInputElement>(null);

  const hasQuery = searchQuery.trim().length > 0;
  const showResultsPanel = searchOpen && hasQuery;

  useEffect(() => {
    if (searchOpen) {
      searchInputRef.current?.focus();
    }
  }, [searchOpen]);

  useEffect(() => {
    const onKeyDown = (e: KeyboardEvent) => {
      if (e.key === 'Escape' && (searchOpen || hasQuery)) {
        onSearchChange('');
        setSearchOpen(false);
      }
    };
    window.addEventListener('keydown', onKeyDown);
    return () => window.removeEventListener('keydown', onKeyDown);
  }, [searchOpen, hasQuery, onSearchChange]);

  const handleClearSearch = () => {
    onSearchChange('');
    setSearchOpen(false);
  };

  const handleSearchSubmit = (e: FormEvent) => {
    e.preventDefault();
    if (!hasQuery) return;
    setSearchOpen(false);
    document.getElementById('shop')?.scrollIntoView({ behavior: 'smooth' });
  };

  const navItems = [
    { id: 'home', href: '#home', label: dict.navHome },
    { id: 'shop', href: '#shop', label: dict.navShop },
    { id: 'categories', href: '#categories', label: dict.navCategories },
    { id: 'offers', href: '#offers', label: dict.navOffers },
    { id: 'contact', href: '#contact', label: dict.navContact },
  ];

  const thresholdLabel = `₹${freeDeliveryThreshold.toLocaleString('en-IN')}+`;

  return (
    <>
      {/* Top Announcement Strip */}
      <div className="bg-forest-surface border-b border-emerald-border">
        <div className="max-w-7xl mx-auto px-4 lg:px-6 py-2 flex flex-wrap items-center justify-center gap-x-4 md:gap-x-6 gap-y-1 text-xs font-semibold text-on-forest-surface text-center">
          <span className="inline-flex items-center gap-1.5 whitespace-nowrap">
            <Clock className="w-3.5 h-3.5 text-lime-cta shrink-0" aria-hidden="true" />
            <span className="hidden sm:inline">{dict.ruleOrder}</span>
            <span className="sm:hidden">{dict.ruleOrderShort}</span>
          </span>
          <span className="text-emerald-border hidden sm:inline" aria-hidden="true">
            |
          </span>
          <span className="inline-flex items-center gap-1.5 whitespace-nowrap">
            <Truck className="w-3.5 h-3.5 text-lime-cta shrink-0" aria-hidden="true" />
            <span className="hidden sm:inline">{dict.ruleDelivery}</span>
            <span className="sm:hidden">{dict.ruleDeliveryShort}</span>
          </span>
          <span className="text-emerald-border hidden md:inline" aria-hidden="true">
            |
          </span>
          <span className="inline-flex items-center gap-1.5 whitespace-nowrap">
            <Banknote className="w-3.5 h-3.5 text-orange-accent shrink-0" aria-hidden="true" />
            <span className="hidden sm:inline">{dict.ruleCod}</span>
            <span className="sm:hidden">{dict.ruleCodShort}</span>
          </span>
          <span className="text-emerald-border hidden lg:inline" aria-hidden="true">
            |
          </span>
          <span className="inline-flex items-center gap-1.5 whitespace-nowrap">
            <PartyPopper className="w-3.5 h-3.5 text-lime-cta shrink-0" aria-hidden="true" />
            <span className="hidden sm:inline">
              {dict.freeSealTop}: {thresholdLabel}
            </span>
            <span className="sm:hidden">FREE {thresholdLabel}</span>
          </span>
        </div>
      </div>

      {/* Sticky Main Header */}
      <header className="sticky top-0 z-30 bg-forest-bg/95 backdrop-blur-sm border-b border-emerald-border">
        <div className="max-w-7xl mx-auto px-3 sm:px-4 lg:px-6 py-3 flex items-center justify-between gap-2 sm:gap-3 lg:gap-6">
          {/* Brand Logo Badge + Location */}
          <a
            href="#home"
            onClick={() => {
              setActiveNav('home');
              setSearchOpen(false);
            }}
            className="flex items-center gap-2 sm:gap-2.5 min-w-0 shrink-0"
          >
            <div className="bg-product-card rounded-xl p-1 border border-emerald-border flex items-center justify-center shrink-0 w-10 h-10 lg:w-12 lg:h-12 overflow-hidden">
              <SafeImage
                src={STORE_INFO.logo}
                alt="ZAAFAR MART Logo"
                className="w-full h-full object-contain rounded-lg"
              />
            </div>
            <div className="flex flex-col min-w-0">
              <span className="font-headline text-sm sm:text-base lg:text-lg font-bold text-on-forest-bg tracking-tight leading-tight whitespace-nowrap">
                {STORE_INFO.brand}
              </span>
              <span className="font-body text-[11px] sm:text-xs text-sage-muted truncate max-w-[140px] sm:max-w-[200px] lg:max-w-[220px]">
                {dict.brandLoc}
              </span>
            </div>
          </a>

          {/* Center Floating White Pill Navigation (Desktop) */}
          <nav
            aria-label="Primary Navigation"
            className="hidden lg:flex items-center bg-light-surface text-light-on-surface rounded-full p-1 gap-1 shadow-sm shrink-0"
          >
            {navItems.map((item) => {
              const isActive = activeNav === item.id;
              return (
                <a
                  key={item.id}
                  href={item.href}
                  onClick={() => {
                    setActiveNav(item.id);
                    setSearchOpen(false);
                  }}
                  className={`px-4 py-2 rounded-full text-sm font-semibold whitespace-nowrap shrink-0 transition-colors duration-150 ${
                    isActive
                      ? 'bg-light-primary text-light-on-primary'
                      : 'text-light-on-surface hover:bg-product-surface'
                  }`}
                >
                  {item.label}
                </a>
              );
            })}
          </nav>

          {/* Right Utilities */}
          <div className="flex items-center gap-1.5 sm:gap-2 shrink-0">
            {/* Desktop 3-Language Switcher Pill */}
            <div
              role="group"
              aria-label="Language Switcher"
              className="hidden md:inline-flex items-center bg-emerald-card border border-emerald-border rounded-full p-1 gap-0.5"
            >
              {LANG_OPTIONS.map((opt) => {
                const active = lang === opt.id;
                return (
                  <button
                    key={opt.id}
                    type="button"
                    onClick={() => onChangeLang(opt.id)}
                    aria-pressed={active}
                    className={`px-2.5 py-1 rounded-full text-xs font-semibold whitespace-nowrap transition-colors duration-150 cursor-pointer ${
                      active
                        ? 'bg-lime-cta text-on-lime-cta'
                        : 'text-on-emerald-card hover:bg-forest-surface'
                    }`}
                  >
                    {opt.label}
                  </button>
                );
              })}
            </div>

            <button
              type="button"
              onClick={() => setSearchOpen((prev) => !prev)}
              title="Search Products"
              aria-label="Search Products"
              aria-expanded={searchOpen}
              className={`w-9 h-9 lg:w-10 lg:h-10 rounded-full border flex items-center justify-center transition-colors duration-150 cursor-pointer ${
                searchOpen || hasQuery
                  ? 'bg-lime-cta border-lime-cta text-on-lime-cta'
                  : 'bg-emerald-card border-emerald-border hover:border-lime-cta text-on-emerald-card'
              }`}
            >
              <Search className="w-4 h-4 lg:w-[18px] lg:h-[18px]" aria-hidden="true" />
            </button>

            <button
              type="button"
              onClick={onOpenAdmin}
              title={dict.adminLink}
              aria-label="Admin Panel"
              className="w-9 h-9 lg:w-10 lg:h-10 rounded-full bg-emerald-card border border-emerald-border hover:border-orange-accent hover:ring-2 hover:ring-orange-accent/60 text-on-emerald-card flex items-center justify-center transition-all duration-150 cursor-pointer"
            >
              <ShieldCheck className="w-4 h-4 lg:w-[18px] lg:h-[18px]" aria-hidden="true" />
            </button>

            <button
              type="button"
              onClick={onOpenCart}
              aria-label={`Open Cart (${cartCount} items)`}
              className="relative w-9 h-9 lg:w-10 lg:h-10 rounded-full bg-emerald-card border border-emerald-border hover:border-lime-cta text-on-emerald-card flex items-center justify-center transition-colors duration-150 cursor-pointer"
            >
              <ShoppingBag className="w-4 h-4 lg:w-[18px] lg:h-[18px]" aria-hidden="true" />
              <span
                data-testid="header-cart-badge"
                className="absolute -top-1 -right-1 min-w-5 h-5 px-1 rounded-full bg-lime-cta text-on-lime-cta font-mono text-[11px] font-medium flex items-center justify-center tabular-nums"
              >
                {cartCount}
              </span>
            </button>

            <button
              type="button"
              onClick={() => setMobileNavOpen((prev) => !prev)}
              aria-label="Toggle Menu"
              aria-expanded={mobileNavOpen}
              className="lg:hidden w-9 h-9 rounded-full bg-emerald-card border border-emerald-border text-on-emerald-card flex items-center justify-center cursor-pointer"
            >
              {mobileNavOpen ? <X className="w-4 h-4" /> : <Menu className="w-4 h-4" />}
            </button>
          </div>
        </div>

        {/* Mobile Language Switcher + Quick Search Row */}
        <div className="md:hidden px-4 pb-2.5 flex items-center justify-between gap-2">
          <div
            role="group"
            aria-label="Language Switcher"
            className="inline-flex items-center bg-emerald-card border border-emerald-border rounded-full p-0.5 gap-0.5"
          >
            {LANG_OPTIONS.map((opt) => {
              const active = lang === opt.id;
              return (
                <button
                  key={opt.id}
                  type="button"
                  onClick={() => onChangeLang(opt.id)}
                  aria-pressed={active}
                  className={`px-2.5 py-1 rounded-full text-xs font-semibold whitespace-nowrap transition-colors duration-150 ${
                    active ? 'bg-lime-cta text-on-lime-cta' : 'text-on-emerald-card'
                  }`}
                >
                  {opt.label}
                </button>
              );
            })}
          </div>
          <span className="text-xs font-semibold text-orange-accent inline-flex items-center gap-1 whitespace-nowrap">
            <BadgeCheck className="w-3.5 h-3.5" aria-hidden="true" />
            <span>Tiruppur</span>
          </span>
        </div>

        {/* Always-accessible Active Search Bar when open or query active */}
        {(searchOpen || hasQuery) && (
          <div className="border-t border-emerald-border bg-forest-surface">
            <form
              onSubmit={handleSearchSubmit}
              className="max-w-7xl mx-auto px-4 lg:px-6 py-2.5 flex items-center gap-2"
            >
              <Search className="w-4 h-4 text-lime-cta shrink-0" aria-hidden="true" />
              <div className="relative flex-1 min-w-0">
                <input
                  ref={searchInputRef}
                  type="text"
                  inputMode="search"
                  enterKeyHint="search"
                  value={searchQuery}
                  onFocus={() => setSearchOpen(true)}
                  onChange={(e) => {
                    onSearchChange(e.target.value);
                    if (!searchOpen) setSearchOpen(true);
                  }}
                  placeholder={dict.searchPlaceholder}
                  aria-label="Search products"
                  data-testid="product-search-input"
                  className="w-full bg-emerald-card border border-emerald-border rounded-full text-on-emerald-card placeholder:text-sage-muted text-sm pl-4 pr-9 py-2 focus:border-lime-cta focus:outline-none"
                />
                {hasQuery && (
                  <button
                    type="button"
                    onClick={() => {
                      onSearchChange('');
                      searchInputRef.current?.focus();
                    }}
                    aria-label="Clear search text"
                    className="absolute right-2.5 top-1/2 -translate-y-1/2 w-5 h-5 rounded-full bg-forest-surface text-sage-muted hover:text-lime-cta flex items-center justify-center cursor-pointer"
                  >
                    <X className="w-3 h-3" aria-hidden="true" />
                  </button>
                )}
              </div>
              {hasQuery && (
                <button
                  type="submit"
                  className="hidden sm:inline-flex items-center gap-1 px-3.5 py-2 rounded-full bg-lime-cta text-on-lime-cta text-xs font-semibold whitespace-nowrap shrink-0 cursor-pointer"
                >
                  <span>View in Shop</span>
                  <ArrowDown className="w-3.5 h-3.5" aria-hidden="true" />
                </button>
              )}
              <button
                type="button"
                onClick={handleClearSearch}
                aria-label="Clear and close search"
                className="w-9 h-9 rounded-full bg-emerald-card border border-emerald-border text-sage-muted hover:text-on-emerald-card flex items-center justify-center shrink-0 cursor-pointer"
              >
                <X className="w-4 h-4" />
              </button>
            </form>

            {/* Instant Live Search Results Front-and-Center */}
            {showResultsPanel && (
              <div
                data-testid="live-search-results"
                role="region"
                aria-label="Live search results"
                className="border-t border-emerald-border bg-forest-bg/98 shadow-2xl max-h-[72vh] overflow-y-auto"
              >
                <div className="max-w-7xl mx-auto px-4 lg:px-6 py-5">
                  <div className="flex flex-wrap items-center justify-between gap-2 mb-4">
                    <p className="text-sm font-semibold text-on-forest-bg">
                      {searchResults.length === 0
                        ? `${dict.noProductsFound}`
                        : `Showing ${searchResults.length} ${
                            searchResults.length === 1 ? 'result' : 'results'
                          } for "${searchQuery.trim()}"`}
                    </p>
                    <button
                      type="button"
                      onClick={handleClearSearch}
                      className="text-xs font-semibold text-lime-cta hover:underline cursor-pointer"
                    >
                      {dict.resetFilters}
                    </button>
                  </div>

                  {searchResults.length === 0 ? (
                    <div className="bg-emerald-card border border-emerald-border rounded-2xl p-6 text-center">
                      <p className="text-sm text-sage-muted">
                        Try searching for Apple, Carrot, Tomato, Onion, Banana, Rice, Toor Dal, or Milk.
                      </p>
                    </div>
                  ) : (
                    <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-4 gap-4 items-stretch">
                      {searchResults.map((product) => (
                        <ProductCard
                          key={product.id}
                          product={product}
                          lang={lang}
                          dict={dict}
                          calc={calcMap[product.id] ?? getDefaultCalc(product)}
                          onUpdateCalc={(next) => onUpdateCalc(product.id, next)}
                          onAddToCart={(p, c) => {
                            onAddToCart(p, c);
                            setSearchOpen(false);
                          }}
                        />
                      ))}
                    </div>
                  )}
                </div>
              </div>
            )}
          </div>
        )}

        {/* Collapsible Mobile Menu Drawer */}
        {mobileNavOpen && (
          <div className="lg:hidden border-t border-emerald-border bg-forest-surface px-4 py-3">
            <nav aria-label="Mobile Navigation" className="flex flex-col gap-1.5">
              {navItems.map((item) => {
                const isActive = activeNav === item.id;
                return (
                  <a
                    key={item.id}
                    href={item.href}
                    onClick={() => {
                      setActiveNav(item.id);
                      setMobileNavOpen(false);
                    }}
                    className={`px-4 py-2.5 rounded-full text-sm font-semibold ${
                      isActive
                        ? 'bg-lime-cta text-on-lime-cta'
                        : 'text-on-forest-surface hover:bg-emerald-card'
                    }`}
                  >
                    {item.label}
                  </a>
                );
              })}
            </nav>
          </div>
        )}
      </header>

      {/* Backdrop dim while live search results panel is open */}
      {showResultsPanel && (
        <div
          className="fixed inset-0 z-20 bg-forest-bg/70 backdrop-blur-[2px]"
          onClick={() => setSearchOpen(false)}
          aria-hidden="true"
        />
      )}
    </>
  );
}
