import { ArrowRight, Banknote, CalendarDays, Clock, MessageCircle } from 'lucide-react';
import { Dictionary } from '../data/catalog';
import { SafeImage } from './SafeImage';

interface HeroProps {
  dict: Dictionary;
  freeDeliveryThreshold: number;
  onOpenCart: () => void;
}

const HERO_MOSAIC = [
  { src: '/assets/stitch/images/prod_carrots.jpg', alt: 'Fresh carrots', delay: 'float-delay-1' },
  { src: '/assets/stitch/images/prod_apples.jpg', alt: 'Crisp red apples', delay: 'float-delay-2' },
  { src: '/assets/stitch/images/prod_spinach.jpg', alt: 'Green spinach leaves', delay: 'float-delay-3' },
  { src: '/assets/stitch/images/prod_milk.jpg', alt: 'Fresh farm milk', delay: 'float-delay-4' },
];

export function Hero({ dict, freeDeliveryThreshold, onOpenCart }: HeroProps) {
  return (
    <section id="home" className="max-w-7xl mx-auto px-4 lg:px-6 py-8 lg:py-12">
      <div className="grid grid-cols-1 lg:grid-cols-12 gap-8 items-center">
        {/* Left Editorial Column */}
        <div className="lg:col-span-6 flex flex-col items-start gap-5 lg:gap-6">
          <div className="inline-flex items-center gap-2 glass-surface rounded-full px-4 py-1.5">
            <span className="w-2 h-2 rounded-full bg-orange-accent shrink-0" aria-hidden="true" />
            <span className="text-xs font-semibold text-sage-muted">{dict.heroTagline}</span>
          </div>

          <h1 className="font-headline text-4xl sm:text-5xl font-bold leading-[1.12] tracking-tight text-on-forest-bg text-balance">
            <span>{dict.heroTitle1}</span>
            <span className="font-script text-4xl sm:text-[54px] font-bold text-lime-cta block leading-[1.08] mt-1">
              {dict.heroTitle2}
            </span>
          </h1>

          <p className="text-base text-sage-muted max-w-prose leading-relaxed">
            {dict.heroSubtitle}
          </p>

          <div className="flex flex-wrap items-center gap-3">
            <a
              href="#shop"
              className="inline-flex items-center gap-2 glass-btn-primary font-semibold text-sm px-6 py-3 min-h-[44px] rounded-full whitespace-nowrap"
            >
              <span>{dict.shopNow}</span>
              <ArrowRight className="w-4 h-4" aria-hidden="true" />
            </a>
            <button
              type="button"
              onClick={onOpenCart}
              className="inline-flex items-center gap-2 glass-btn font-semibold text-sm px-6 py-3 min-h-[44px] rounded-full whitespace-nowrap cursor-pointer"
            >
              <MessageCircle className="w-4 h-4 text-whatsapp" aria-hidden="true" />
              <span>{dict.viewCartBtn}</span>
            </button>
          </div>

          {/* 3 Compact Trust Highlights */}
          <div className="grid grid-cols-1 sm:grid-cols-3 gap-2.5 w-full pt-1">
            <div className="glass-surface rounded-2xl px-4 py-3 flex items-center gap-2.5">
              <Clock className="w-4 h-4 text-lime-cta shrink-0" aria-hidden="true" />
              <span className="text-xs font-semibold text-on-emerald-card whitespace-nowrap">
                {dict.badge247}
              </span>
            </div>
            <div className="glass-surface rounded-2xl px-4 py-3 flex items-center gap-2.5">
              <CalendarDays className="w-4 h-4 text-orange-accent shrink-0" aria-hidden="true" />
              <span className="text-xs font-semibold text-on-emerald-card whitespace-nowrap">
                {dict.badgeSatSun}
              </span>
            </div>
            <div className="glass-surface rounded-2xl px-4 py-3 flex items-center gap-2.5">
              <Banknote className="w-4 h-4 text-lime-cta shrink-0" aria-hidden="true" />
              <span className="text-xs font-semibold text-on-emerald-card whitespace-nowrap">
                {dict.badgeCod}
              </span>
            </div>
          </div>
        </div>

        {/* Right Hero Fresh Produce Mosaic with Glowing Lime Halo & Circular Seal */}
        <div className="lg:col-span-6 relative flex items-center justify-center">
          <div className="relative w-full max-w-[460px] aspect-square flex items-center justify-center p-3 sm:p-5">
            <div className="absolute inset-0 hero-halo rounded-full pointer-events-none" aria-hidden="true" />
            <div className="relative w-full h-full grid grid-cols-2 gap-3 p-3 rounded-3xl glass-surface">
              {HERO_MOSAIC.map((tile) => (
                <div
                  key={tile.src}
                  className={`rounded-2xl bg-product-card p-2 flex items-center justify-center overflow-hidden shadow-sm float-img ${tile.delay}`}
                >
                  <SafeImage
                    src={tile.src}
                    alt={tile.alt}
                    loading="eager"
                    className="w-full h-full object-contain mix-blend-multiply"
                  />
                </div>
              ))}
            </div>
            <div className="absolute bottom-1 right-1 sm:bottom-3 sm:right-3 w-24 h-24 sm:w-28 sm:h-28 rounded-full bg-lime-cta text-on-lime-cta border-2 border-orange-accent flex flex-col items-center justify-center text-center p-2 shadow-lg float-item float-delay-2">
              <span className="text-[10px] sm:text-[11px] font-bold uppercase tracking-wider leading-tight">
                {dict.freeSealTop}
              </span>
              <span className="font-headline text-base sm:text-lg font-bold tabular-nums leading-tight mt-0.5">
                ₹{freeDeliveryThreshold.toLocaleString('en-IN')}+
              </span>
            </div>
          </div>
        </div>
      </div>
    </section>
  );
}
