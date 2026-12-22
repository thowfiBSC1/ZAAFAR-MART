import { CATEGORIES, Dictionary } from '../data/catalog';
import { Category, Product } from '../types/store';
import { SafeImage } from './SafeImage';

interface CategorySectionProps {
  dict: Dictionary;
  products: Product[];
  activeCategory: 'all' | Category;
  onSelectCategory: (cat: 'all' | Category) => void;
}

const FLOAT_DELAYS = ['float-delay-1', 'float-delay-2', 'float-delay-3', 'float-delay-4'];

export function CategorySection({
  dict,
  products,
  activeCategory,
  onSelectCategory,
}: CategorySectionProps) {
  const visibleProducts = products.filter((p) => !p.hidden);

  return (
    <section id="categories" className="max-w-7xl mx-auto px-4 lg:px-6 py-8 lg:py-10">
      <div className="flex flex-wrap items-end justify-between gap-4 mb-6">
        <div>
          <h2 className="font-headline text-2xl sm:text-3xl font-bold text-on-forest-bg">
            {dict.catHeading}
          </h2>
          <p className="text-sm text-sage-muted mt-1">{dict.catSub}</p>
        </div>
        <button
          type="button"
          onClick={() => onSelectCategory('all')}
          className={`px-4 py-2.5 min-h-[44px] rounded-full text-xs font-semibold whitespace-nowrap cursor-pointer ${
            activeCategory === 'all' ? 'glass-btn-primary' : 'glass-btn'
          }`}
        >
          {dict.catAll} ({visibleProducts.length})
        </button>
      </div>

      <div className="grid grid-cols-2 lg:grid-cols-4 gap-3 sm:gap-4 items-stretch">
        {CATEGORIES.map((cat, idx) => {
          const count = visibleProducts.filter((p) => p.cat === cat.id).length;
          const isSelected = activeCategory === cat.id;
          const delayClass = FLOAT_DELAYS[idx % FLOAT_DELAYS.length];
          return (
            <button
              key={cat.id}
              type="button"
              onClick={() => onSelectCategory(isSelected ? 'all' : cat.id)}
              aria-pressed={isSelected}
              className={`rounded-3xl p-2.5 sm:p-4 flex flex-col items-start gap-2.5 sm:gap-3 text-left h-full cursor-pointer ${
                isSelected
                  ? 'glass-btn ring-2 ring-lime-cta border-lime-cta'
                  : 'glass-btn'
              }`}
            >
              <div className="w-full aspect-[4/3] bg-product-surface rounded-2xl overflow-hidden flex items-center justify-center p-1.5 sm:p-2">
                <div className={`w-full h-full flex items-center justify-center float-img ${delayClass} pointer-events-none`}>
                  <SafeImage
                    src={cat.img}
                    alt={dict[cat.labelKey]}
                    className="w-full h-full object-contain mix-blend-multiply rounded-xl"
                  />
                </div>
              </div>
              <div className="flex flex-wrap items-center justify-between gap-1.5 w-full pt-0.5">
                <span className="font-headline text-sm sm:text-lg font-bold text-on-emerald-card truncate">
                  {dict[cat.labelKey]}
                </span>
                <span className="px-2.5 py-0.5 rounded-full bg-forest-bg/70 border border-emerald-border/60 text-lime-cta font-mono text-[10px] sm:text-[11px] tabular-nums whitespace-nowrap shrink-0">
                  {count} {count === 1 ? dict.itemSingular : dict.itemPlural}
                </span>
              </div>
            </button>
          );
        })}
      </div>
    </section>
  );
}
