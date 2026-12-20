import { Banknote, Clock, Phone, ShieldCheck } from 'lucide-react';
import { Dictionary, STORE_INFO } from '../data/catalog';
import { SafeImage } from './SafeImage';

interface FooterProps {
  dict: Dictionary;
  whatsappDigits: string;
  onOpenAdmin: () => void;
}

export function Footer({ dict, whatsappDigits, onOpenAdmin }: FooterProps) {
  const displayPhone = whatsappDigits.startsWith('91') && whatsappDigits.length === 12
    ? `+91 ${whatsappDigits.slice(2)}`
    : `+${whatsappDigits}`;

  return (
    <footer id="contact" className="bg-forest-surface border-t border-emerald-border mt-6">
      <div className="max-w-7xl mx-auto px-4 lg:px-6 py-10">
        <div className="grid grid-cols-1 md:grid-cols-12 gap-8 items-start">
          <div className="md:col-span-5 flex flex-col gap-3">
            <div className="flex items-center gap-3">
              <div className="bg-product-card rounded-xl p-1.5 border border-emerald-border w-14 h-14 flex items-center justify-center shrink-0 overflow-hidden">
                <SafeImage
                  src={STORE_INFO.logo}
                  alt="ZAAFAR MART Logo"
                  className="w-full h-full object-contain rounded-lg"
                />
              </div>
              <div>
                <h3 className="font-headline text-xl font-bold text-on-forest-surface">
                  {STORE_INFO.brand}
                </h3>
                <p className="text-xs text-lime-cta font-medium">{dict.heroTagline}</p>
              </div>
            </div>
            <p className="text-sm text-sage-muted max-w-prose leading-relaxed">
              {STORE_INFO.address}
            </p>
          </div>

          <div className="md:col-span-4 flex flex-col gap-2.5">
            <h4 className="text-sm font-semibold text-on-forest-surface">{dict.footerDetails}</h4>
            <a
              href={`https://wa.me/${whatsappDigits}`}
              target="_blank"
              rel="noopener noreferrer"
              className="text-sm text-sage-muted hover:text-on-forest-surface inline-flex items-center gap-2 transition-colors"
            >
              <Phone className="w-4 h-4 text-whatsapp shrink-0" aria-hidden="true" />
              <span className="tabular-nums">WhatsApp: {displayPhone}</span>
            </a>
            <p className="text-sm text-sage-muted inline-flex items-center gap-2">
              <Clock className="w-4 h-4 text-lime-cta shrink-0" aria-hidden="true" />
              <span>{dict.footerSchedule}</span>
            </p>
            <p className="text-sm text-sage-muted inline-flex items-center gap-2">
              <Banknote className="w-4 h-4 text-orange-accent shrink-0" aria-hidden="true" />
              <span>{dict.footerPayment}</span>
            </p>
          </div>

          <div className="md:col-span-3 flex flex-col items-start md:items-end gap-3">
            <button
              type="button"
              onClick={onOpenAdmin}
              className="inline-flex items-center gap-2 px-4 py-2.5 rounded-full bg-emerald-card border border-emerald-border hover:border-orange-accent text-sage-muted hover:text-on-emerald-card text-xs font-semibold transition-colors cursor-pointer"
            >
              <ShieldCheck className="w-4 h-4 text-orange-accent" aria-hidden="true" />
              <span>{dict.adminLink}</span>
            </button>
          </div>
        </div>
      </div>
    </footer>
  );
}
