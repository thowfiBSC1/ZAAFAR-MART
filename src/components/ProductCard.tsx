import { Dictionary } from '../data/catalog';
import { CalcState, Lang, Product } from '../types/store';
import { calcItemPrice, convertWeightMode, formatQtyLabel } from '../utils/pricing';
import { SafeImage } from './SafeImage';

interface ProductCardProps {
  product: Product;
  lang: Lang;
  dict: Dictionary;
  calc: CalcState;
  compact?: boolean;
  floatIndex?: number;
  onUpdateCalc: (next: CalcState) => void;
  onAddToCart: (product: Product, calc: CalcState) => void;
}

const PRESET_GRAMS = [250, 500, 1000, 2000];
const FLOAT_DELAYS = ['float-delay-1', 'float-delay-2', 'float-delay-3', 'float-delay-4'];

export function ProductCard({
  product,
  lang,
  dict,
  calc,
  compact = false,
  floatIndex = 0,
  onUpdateCalc,
  onAddToCart,
}: ProductCardProps) {
  const previewPrice = calcItemPrice(product, calc.val, calc.mode);
  const previewQtyLabel = formatQtyLabel(product.unit, calc.val, calc.mode);
  const localizedName = product.names[lang] || product.names.en;
  const delayClass = FLOAT_DELAYS[floatIndex % FLOAT_DELAYS.length];

  const handleWeightInput = (raw: string) => {
    const num = parseFloat(raw);
    onUpdateCalc({ ...calc, val: Number.isNaN(num) || num < 0 ? 0 : num });
  };

  const handlePieceStep = (delta: number) => {
    onUpdateCalc({ mode: 'piece', val: Math.max(1, (calc.val || 1) + delta) });
  };

  // Compact card layout designed specifically for the mobile 3-items-per-view swipeable row.
  if (compact) {
    return (
      <article
        data-testid={`product-card-mobile-${product.id}`}
        className="bg-product-card text-on-product-card rounded-2xl p-2 flex flex-col justify-between gap-2 h-full border border-emerald-border/20 shadow-sm min-w-0"
      >
        <div className="flex flex-col gap-1.5 min-w-0">
          <div className="relative w-full aspect-square bg-product-surface rounded-xl overflow-hidden flex items-center justify-center p-1">
            <div className={`w-full h-full flex items-center justify-center float-img ${delayClass} pointer-events-none`}>
              <SafeImage
                src={product.img}
                alt={localizedName}
                className="w-full h-full object-contain mix-blend-multiply rounded-lg"
              />
            </div>
            {!product.stock && (
              <span className="absolute top-1 left-1 px-1.5 py-0.5 rounded-full bg-orange-accent text-on-orange-accent text-[9px] font-bold leading-none">
                Out
              </span>
            )}
          </div>

          <div className="min-w-0">
            <h3 className="font-headline text-xs font-bold text-on-product-card leading-tight line-clamp-1">
              {localizedName}
            </h3>
            <p className="font-mono text-[11px] font-semibold text-product-muted tabular-nums leading-tight mt-0.5">
              ₹{product.price}/{product.unit === 'piece' ? 'pc' : 'kg'}
            </p>
          </div>
        </div>

        <div className="flex flex-col gap-1">
          <span className="font-mono text-[10px] text-product-muted tabular-nums leading-none text-center truncate">
            {previewQtyLabel} · <strong className="text-on-product-card">₹{previewPrice}</strong>
          </span>
          <button
            type="button"
            disabled={!product.stock || calc.val <= 0}
            onClick={() => onAddToCart(product, calc)}
            className={`w-full min-h-[44px] px-1.5 py-2 rounded-full font-semibold text-[11px] leading-tight ${
              product.stock && calc.val > 0
                ? 'glass-btn-primary cursor-pointer'
                : 'glass-btn-light opacity-55 cursor-not-allowed'
            }`}
          >
            {product.stock ? 'Add' : 'Out'}
          </button>
        </div>
      </article>
    );
  }

  return (
    <article
      data-testid={`product-card-${product.id}`}
      className="bg-product-card text-on-product-card rounded-3xl p-4 flex flex-col justify-between gap-3 h-full border border-emerald-border/20 shadow-sm hover:-translate-y-0.5 transition-transform duration-150"
    >
      <div className="flex flex-col gap-3">
        <div className="relative w-full h-40 bg-product-surface rounded-2xl overflow-hidden flex items-center justify-center p-2">
          <div className={`w-full h-full flex items-center justify-center float-img ${delayClass} pointer-events-none`}>
            <SafeImage
              src={product.img}
              alt={localizedName}
              className="w-full h-full object-contain mix-blend-multiply rounded-xl"
            />
          </div>
          <div className="absolute top-2 left-2 pointer-events-none">
            {product.stock ? (
              <span className="px-2.5 py-0.5 rounded-full bg-product-card/90 text-on-product-card text-[11px] font-semibold border border-emerald-border/15 backdrop-blur-sm">
                {dict.inStock}
              </span>
            ) : (
              <span className="px-2.5 py-0.5 rounded-full bg-orange-accent text-on-orange-accent text-[11px] font-semibold">
                {dict.outStock}
              </span>
            )}
          </div>
        </div>

        <div className="flex items-start justify-between gap-2">
          <div className="min-w-0">
            <span className="text-[11px] font-semibold text-product-muted uppercase tracking-wide">
              {product.cat}
            </span>
            <h3 className="font-headline text-lg font-bold text-on-product-card leading-snug truncate">
              {localizedName}
            </h3>
          </div>
          <span className="font-mono text-sm font-medium text-on-product-card tabular-nums shrink-0 pt-1">
            ₹{product.price}/{product.unit}
          </span>
        </div>

        {product.unit === 'kg' ? (
          <div className="flex flex-col gap-2">
            <div className="grid grid-cols-4 gap-1">
              {PRESET_GRAMS.map((g) => {
                const isSel = calc.mode === 'g' && calc.val === g;
                const label = g >= 1000 ? `${g / 1000}kg` : `${g}g`;
                return (
                  <button
                    key={g}
                    type="button"
                    disabled={!product.stock}
                    onClick={() => onUpdateCalc({ val: g, mode: 'g' })}
                    aria-pressed={isSel}
                    className={`py-1.5 rounded-full font-mono text-[11px] font-medium ${
                      !product.stock
                        ? 'glass-btn-light opacity-50 cursor-not-allowed'
                        : isSel
                        ? 'glass-btn-dark cursor-pointer'
                        : 'glass-btn-light cursor-pointer'
                    }`}
                  >
                    {label}
                  </button>
                );
              })}
            </div>

            <div className="flex items-center gap-1.5">
              <input
                type="number"
                step="any"
                min="0"
                value={calc.val === 0 ? '' : calc.val}
                placeholder="0"
                disabled={!product.stock}
                onChange={(e) => handleWeightInput(e.target.value)}
                aria-label={`Custom weight for ${product.names.en}`}
                className="w-full min-w-0 rounded-xl border border-emerald-border/30 bg-product-surface text-on-product-card font-mono text-xs px-3 py-2 tabular-nums focus:border-light-primary focus:outline-none disabled:opacity-60"
              />
              <div className="inline-flex rounded-xl border border-emerald-border/30 bg-product-surface p-0.5 shrink-0 gap-0.5">
                <button
                  type="button"
                  disabled={!product.stock}
                  onClick={() => onUpdateCalc(convertWeightMode(calc, 'g'))}
                  className={`px-2.5 py-1 rounded-lg font-mono text-[11px] font-medium ${
                    calc.mode === 'g' ? 'glass-btn-dark' : 'glass-btn-light text-product-muted'
                  } ${product.stock ? 'cursor-pointer' : 'cursor-not-allowed opacity-50'}`}
                >
                  g
                </button>
                <button
                  type="button"
                  disabled={!product.stock}
                  onClick={() => onUpdateCalc(convertWeightMode(calc, 'kg'))}
                  className={`px-2.5 py-1 rounded-lg font-mono text-[11px] font-medium ${
                    calc.mode === 'kg' ? 'glass-btn-dark' : 'glass-btn-light text-product-muted'
                  } ${product.stock ? 'cursor-pointer' : 'cursor-not-allowed opacity-50'}`}
                >
                  kg
                </button>
              </div>
            </div>
          </div>
        ) : (
          <div className="flex items-center justify-between gap-2 bg-product-surface rounded-xl p-1.5 border border-emerald-border/20">
            <button
              type="button"
              disabled={!product.stock}
              onClick={() => handlePieceStep(-1)}
              aria-label={`Decrease quantity for ${product.names.en}`}
              className="w-10 h-10 rounded-lg glass-btn-light font-bold text-base flex items-center justify-center cursor-pointer disabled:opacity-50"
            >
              −
            </button>
            <input
              type="number"
              min="1"
              disabled={!product.stock}
              value={calc.val}
              onChange={(e) => {
                const n = parseInt(e.target.value, 10);
                onUpdateCalc({ mode: 'piece', val: Number.isNaN(n) || n < 1 ? 1 : n });
              }}
              aria-label={`Custom quantity for ${product.names.en}`}
              className="w-16 text-center bg-transparent border-0 text-on-product-card font-mono text-sm font-medium tabular-nums focus:outline-none"
            />
            <button
              type="button"
              disabled={!product.stock}
              onClick={() => handlePieceStep(1)}
              aria-label={`Increase quantity for ${product.names.en}`}
              className="w-10 h-10 rounded-lg glass-btn-light font-bold text-base flex items-center justify-center cursor-pointer disabled:opacity-50"
            >
              +
            </button>
          </div>
        )}
      </div>

      <div className="flex flex-col gap-2 pt-2.5 border-t border-emerald-border/15">
        <div className="flex items-center justify-between font-mono text-xs text-product-muted">
          <span data-testid={`preview-label-${product.id}`}>{previewQtyLabel}</span>
          <span
            data-testid={`preview-price-${product.id}`}
            className="text-on-product-card font-headline text-base font-bold tabular-nums"
          >
            ₹{previewPrice}
          </span>
        </div>
        <button
          type="button"
          disabled={!product.stock || calc.val <= 0}
          onClick={() => onAddToCart(product, calc)}
          className={`w-full min-h-[44px] py-2.5 px-4 rounded-full font-semibold text-sm ${
            product.stock && calc.val > 0
              ? 'glass-btn-primary cursor-pointer'
              : 'glass-btn-light opacity-55 cursor-not-allowed'
          }`}
        >
          {product.stock ? dict.addToCart : dict.outStock}
        </button>
      </div>
    </article>
  );
}
