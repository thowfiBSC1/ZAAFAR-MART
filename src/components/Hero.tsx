import { ArrowRight, Banknote, CalendarDays, Clock, MessageCircle } from 'lucide-react';
import { Dictionary, STORE_INFO } from '../data/catalog';
import { SafeImage } from './SafeImage';

interface HeroProps {
  dict: Dictionary;
  freeDeliveryThreshold: number;
  onOpenCart: () => void;
}

export function Hero({ dict, freeDeliveryThreshold, onOpenCart }: HeroProps) {
  return (
    <section id="home" className="max-w-7xl mx-auto px-4 lg:px-6 py-8 lg:py-12">
      <div className="grid grid-cols-1 lg:grid-cols-12 gap-8 items-center">
        {/* Left Editorial Column */}
        <div className="lg:col-span-6 flex flex-col items-start gap-5 lg:gap-6">
          <div className="inline-flex items-center gap-2 bg-emerald-card border border-emerald-border rounded-full px-4 py-1.5">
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
              className="inline-flex items-center gap-2 bg-lime-cta hover:bg-lime-soft text-on-lime-cta font-semibold text-sm px-6 py-3 rounded-full transition-colors duration-150 whitespace-nowrap"
            >
              <span>{dict.shopNow}</span>
              <ArrowRight className="w-4 h-4" aria-hidden="true" />
            </a>
            <button
              type="button"
              onClick={onOpenCart}
              className="inline-flex items-center gap-2 bg-emerald-card border border-emerald-border hover:border-lime-cta text-on-emerald-card font-semibold text-sm px-6 py-3 rounded-full transition-colors duration-150 whitespace-nowrap cursor-pointer"
            >
              <MessageCircle className="w-4 h-4 text-whatsapp" aria-hidden="true" />
              <span>{dict.viewCartBtn}</span>
            </button>
          </div>

          {/* 3 Compact Trust Highlights */}
          <div className="grid grid-cols-1 sm:grid-cols-3 gap-2.5 w-full pt-1">
            <div className="bg-emerald-card border border-emerald-border rounded-2xl px-4 py-3 flex items-center gap-2.5">
              <Clock className="w-4 h-4 text-lime-cta shrink-0" aria-hidden="true" />
              <span className="text-xs font-semibold text-on-emerald-card whitespace-nowrap">
                {dict.badge247}
              </span>
            </div>
            <div className="bg-emerald-card border border-emerald-border rounded-2xl px-4 py-3 flex items-center gap-2.5">
              <CalendarDays className="w-4 h-4 text-orange-accent shrink-0" aria-hidden="true" />
              <span className="text-xs font-semibold text-on-emerald-card whitespace-nowrap">
                {dict.badgeSatSun}
              </span>
            </div>
            <div className="bg-emerald-card border border-emerald-border rounded-2xl px-4 py-3 flex items-center gap-2.5">
              <Banknote className="w-4 h-4 text-lime-cta shrink-0" aria-hidden="true" />
              <span className="text-xs font-semibold text-on-emerald-card whitespace-nowrap">
                {dict.badgeCod}
              </span>
            </div>
          </div>
        </div>

        {/* Right Hero Media with Glowing Lime Halo & Circular Seal */}
        <div className="lg:col-span-6 relative flex items-center justify-center">
          <div className="relative w-full max-w-[480px] aspect-square flex items-center justify-center p-4 sm:p-6">
            <div className="absolute inset-0 hero-halo rounded-full pointer-events-none" aria-hidden="true" />
            <div className="relative w-full h-full rounded-3xl overflow-hidden border border-emerald-border bg-emerald-card shadow-sm">
              <SafeImage
                src={STORE_INFO.heroImage}
                alt="Heart-shaped woven basket overflowing with fresh vegetables and fruits"
                className="w-full h-full object-cover"
              />
            </div>
            <div className="absolute bottom-2 right-2 sm:bottom-5 sm:right-5 w-24 h-24 sm:w-28 sm:h-28 rounded-full bg-lime-cta text-on-lime-cta border-2 border-orange-accent flex flex-col items-center justify-center text-center p-2 shadow-md">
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
