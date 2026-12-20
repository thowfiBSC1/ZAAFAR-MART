import { CalendarCheck2, Leaf, MessageCircle, Truck } from 'lucide-react';
import { Dictionary } from '../data/catalog';

interface WhyChooseUsProps {
  dict: Dictionary;
}

export function WhyChooseUs({ dict }: WhyChooseUsProps) {
  const cards = [
    {
      icon: Leaf,
      iconColor: 'text-lime-cta',
      title: dict.why1Title,
      desc: dict.why1Desc,
    },
    {
      icon: CalendarCheck2,
      iconColor: 'text-orange-accent',
      title: dict.why2Title,
      desc: dict.why2Desc,
    },
    {
      icon: Truck,
      iconColor: 'text-lime-cta',
      title: dict.why3Title,
      desc: dict.why3Desc,
    },
    {
      icon: MessageCircle,
      iconColor: 'text-whatsapp',
      title: dict.why4Title,
      desc: dict.why4Desc,
    },
  ];

  return (
    <section id="offers" className="max-w-7xl mx-auto px-4 lg:px-6 py-8 lg:py-12">
      <div className="mb-6">
        <h2 className="font-headline text-2xl sm:text-3xl font-bold text-on-forest-bg">
          {dict.whyHeading}
        </h2>
      </div>
      <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-4 gap-4 items-stretch">
        {cards.map(({ icon: Icon, iconColor, title, desc }) => (
          <div
            key={title}
            className="bg-emerald-card border border-emerald-border rounded-3xl p-6 flex flex-col gap-3 h-full"
          >
            <span
              className={`w-10 h-10 rounded-full bg-forest-surface border border-emerald-border ${iconColor} flex items-center justify-center shrink-0`}
            >
              <Icon className="w-5 h-5" aria-hidden="true" />
            </span>
            <h3 className="font-headline text-lg font-bold text-on-emerald-card">{title}</h3>
            <p className="text-sm text-sage-muted leading-relaxed">{desc}</p>
          </div>
        ))}
      </div>
    </section>
  );
}
