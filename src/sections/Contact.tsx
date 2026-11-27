import { useI18n } from '../i18n/I18nProvider';
import { site } from '../config/site';
import { images } from '../config/content';
import { FadeUp, RevealText } from '../components/motion';
import { BookingForm } from '../booking/BookingForm';

export function Contact() {
  const { t } = useI18n();
  const rows: { label: string; value: React.ReactNode }[] = [
    {
      label: t.contact.labels.phone,
      value: (
        <a href={site.phone.href} className="tabular-nums transition-colors hover:text-leaf">
          {site.phone.display}
        </a>
      ),
    },
    {
      label: t.contact.labels.email,
      value: (
        <a href={`mailto:${site.email}`} className="transition-colors hover:text-leaf">
          {site.email}
        </a>
      ),
    },
    {
      label: t.contact.labels.address,
      value: (
        <a href={site.mapUrl} target="_blank" rel="noopener noreferrer" className="transition-colors hover:text-leaf">
          {t.contact.address}
        </a>
      ),
    },
    {
      label: t.contact.labels.hours,
      value: (
        <>
          {t.contact.hours.map((h) => (
            <span key={h} className="block tabular-nums">
              {h}
            </span>
          ))}
        </>
      ),
    },
  ];

  return (
    <section id="contact" aria-labelledby="contact-title" className="relative py-24 md:py-28 lg:py-32">
      <div className="container-x grid gap-10 md:grid-cols-2 lg:gap-12 xl:grid-cols-[0.95fr_1.1fr_0.85fr] xl:gap-8">
        <div className="flex flex-col">
          <FadeUp as="p" className="eyebrow mb-4">
            <span className="mr-3 inline-block h-px w-8 translate-y-[-3px] bg-white/60 align-middle" />
            {t.contact.eyebrow}
          </FadeUp>
          <RevealText id="contact-title" lines={t.contact.title} className="display text-[clamp(36px,10vw,58px)] md:text-[min(5.2vw,60px)] xl:text-[min(3.5vw,64px)]" />
          <FadeUp as="p" className="mt-7 max-w-[440px] text-[15px] leading-relaxed text-white/80 text-pretty">
            {t.contact.lead}
          </FadeUp>
          <FadeUp as="dl" stagger={0.07} className="mt-9 grid grid-cols-1 gap-x-6 gap-y-6 sm:grid-cols-2 md:grid-cols-1 xl:mt-auto xl:pt-10">
            {rows.map((r) => (
              <div key={r.label} className="border-t border-white/15 pt-4">
                <dt className="eyebrow text-[10px] text-white/60">{r.label}</dt>
                <dd className="mt-2 text-[15px] leading-snug text-white">{r.value}</dd>
              </div>
            ))}
          </FadeUp>
        </div>

        <FadeUp className="glass p-5 sm:p-7 md:row-span-2 xl:row-span-1">
          <BookingForm />
        </FadeUp>

        <FadeUp className="relative min-h-[360px] overflow-hidden rounded-[28px] border border-white/15 shadow-[0_40px_90px_-40px_rgba(0,0,0,0.7)] md:min-h-[300px] xl:min-h-0">
          <img src={images.interior} alt={t.contact.interiorAlt} loading="lazy" decoding="async" width={1000} height={1400} className="absolute inset-0 h-full w-full object-cover" />
        </FadeUp>
      </div>
    </section>
  );
}
