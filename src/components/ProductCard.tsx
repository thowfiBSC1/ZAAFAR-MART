import { Dictionary } from '../data/catalog';
import { CalcState, Lang, Product } from '../types/store';
import { calcItemPrice, convertWeightMode, formatQtyLabel } from '../utils/pricing';
import { SafeImage } from './SafeImage';

interface ProductCardProps {
  product: Product;
  lang: Lang;
  dict: Dictionary;
  calc: CalcState;
  onUpdateCalc: (next: CalcState) => void;
  onAddToCart: (product: Product, calc: CalcState) => void;
}

const PRESET_GRAMS = [250, 500, 1000, 2000];

export function ProductCard({
  product,
  lang,
  dict,
  calc,
  onUpdateCalc,
  onAddToCart,
}: ProductCardProps) {
  const previewPrice = calcItemPrice(product, calc.val, calc.mode);
  const previewQtyLabel = formatQtyLabel(product.unit, calc.val, calc.mode);
  const localizedName = product.names[lang] || product.names.en;

  const handleWeightInput = (raw: string) => {
    const num = parseFloat(raw);
    onUpdateCalc({ ...calc, val: Number.isNaN(num) || num < 0 ? 0 : num });
  };

  const handlePieceStep = (delta: number) => {
    onUpdateCalc({ mode: 'piece', val: Math.max(1, (calc.val || 1) + delta) });
  };

  return (
    <article
      data-testid={`product-card-${product.id}`}
      className="bg-product-card text-on-product-card rounded-3xl p-4 flex flex-col justify-between gap-3 h-full border border-emerald-border/20 shadow-sm hover:-translate-y-0.5 transition-transform duration-150"
    >
      <div className="flex flex-col gap-3">
        <div className="relative w-full h-40 bg-product-surface rounded-2xl overflow-hidden flex items-center justify-center">
          <SafeImage src={product.img} alt={localizedName} className="w-full h-full object-cover" />
          <div className="absolute top-2 left-2">
            {product.stock ? (
              <span className="px-2.5 py-0.5 rounded-full bg-product-surface/95 text-on-product-card text-[11px] font-semibold border border-emerald-border/15">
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
                    className={`py-1.5 rounded-full font-mono text-[11px] font-medium transition-colors duration-150 ${
                      !product.stock
                        ? 'bg-product-surface text-product-muted/60 cursor-not-allowed'
                        : isSel
                        ? 'bg-light-primary text-light-on-primary cursor-pointer'
                        : 'bg-product-surface text-on-product-card hover:bg-lime-cta/40 cursor-pointer'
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
              <div className="inline-flex rounded-xl border border-emerald-border/30 bg-product-surface p-0.5 shrink-0">
                <button
                  type="button"
                  disabled={!product.stock}
                  onClick={() => onUpdateCalc(convertWeightMode(calc, 'g'))}
                  className={`px-2.5 py-1 rounded-lg font-mono text-[11px] font-medium transition-colors ${
                    calc.mode === 'g'
                      ? 'bg-light-primary text-light-on-primary'
                      : 'text-product-muted hover:text-on-product-card'
                  } ${product.stock ? 'cursor-pointer' : 'cursor-not-allowed'}`}
                >
                  g
                </button>
                <button
                  type="button"
                  disabled={!product.stock}
                  onClick={() => onUpdateCalc(convertWeightMode(calc, 'kg'))}
                  className={`px-2.5 py-1 rounded-lg font-mono text-[11px] font-medium transition-colors ${
                    calc.mode === 'kg'
                      ? 'bg-light-primary text-light-on-primary'
                      : 'text-product-muted hover:text-on-product-card'
                  } ${product.stock ? 'cursor-pointer' : 'cursor-not-allowed'}`}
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
              className="w-9 h-9 rounded-lg bg-product-card border border-emerald-border/30 text-on-product-card font-bold text-base flex items-center justify-center hover:bg-lime-cta/25 cursor-pointer disabled:opacity-50"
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
              className="w-9 h-9 rounded-lg bg-product-card border border-emerald-border/30 text-on-product-card font-bold text-base flex items-center justify-center hover:bg-lime-cta/25 cursor-pointer disabled:opacity-50"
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
          className={`w-full py-2.5 px-4 rounded-full font-semibold text-sm transition-colors duration-150 ${
            product.stock && calc.val > 0
              ? 'bg-lime-cta hover:bg-lime-soft text-on-lime-cta cursor-pointer'
              : 'bg-product-surface text-product-muted cursor-not-allowed'
          }`}
        >
          {product.stock ? dict.addToCart : dict.outStock}
        </button>
      </div>
    </article>
  );
}
