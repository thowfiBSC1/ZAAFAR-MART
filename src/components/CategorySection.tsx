import { CATEGORIES, Dictionary } from '../data/catalog';
import { Category, Product } from '../types/store';
import { SafeImage } from './SafeImage';

interface CategorySectionProps {
  dict: Dictionary;
  products: Product[];
  activeCategory: 'all' | Category;
  onSelectCategory: (cat: 'all' | Category) => void;
}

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
          className={`px-4 py-2 rounded-full text-xs font-semibold whitespace-nowrap transition-colors duration-150 cursor-pointer ${
            activeCategory === 'all'
              ? 'bg-lime-cta text-on-lime-cta'
              : 'bg-emerald-card border border-emerald-border text-on-emerald-card hover:border-lime-cta'
          }`}
        >
          {dict.catAll} ({visibleProducts.length})
        </button>
      </div>

      <div className="grid grid-cols-2 lg:grid-cols-4 gap-4 items-stretch">
        {CATEGORIES.map((cat) => {
          const count = visibleProducts.filter((p) => p.cat === cat.id).length;
          const isSelected = activeCategory === cat.id;
          return (
            <button
              key={cat.id}
              type="button"
              onClick={() => onSelectCategory(isSelected ? 'all' : cat.id)}
              aria-pressed={isSelected}
              className={`bg-emerald-card border rounded-3xl p-3 sm:p-4 flex flex-col items-start gap-3 text-left h-full transition-colors duration-150 cursor-pointer ${
                isSelected ? 'border-lime-cta ring-1 ring-lime-cta' : 'border-emerald-border hover:border-lime-cta'
              }`}
            >
              <div className="w-full h-28 sm:h-36 bg-product-card rounded-2xl overflow-hidden p-1.5 flex items-center justify-center">
                <SafeImage
                  src={cat.img}
                  alt={dict[cat.labelKey]}
                  className="w-full h-full object-cover rounded-xl"
                />
              </div>
              <div className="flex items-center justify-between gap-2 w-full pt-0.5">
                <span className="font-headline text-base sm:text-lg font-bold text-on-emerald-card truncate">
                  {dict[cat.labelKey]}
                </span>
                <span className="px-2.5 py-0.5 rounded-full bg-forest-surface text-lime-cta font-mono text-[11px] tabular-nums whitespace-nowrap shrink-0">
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
