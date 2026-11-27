import { useI18n } from '../i18n/I18nProvider';
import { plans, stats, formatTenge, type PlanId } from '../config/content';
import { Counter, FadeUp, RevealText } from '../components/motion';
import { ArrowRight, Check } from '../components/Icons';
import { requestBooking } from '../booking/prefill';
import { useSmoothScroll } from '../scroll/SmoothScroll';

export function Pricing() {
  const { t } = useI18n();
  const { scrollTo } = useSmoothScroll();

  const choose = (id: PlanId) => () => {
    requestBooking({ plan: id });
    scrollTo('#contact', { duration: 1.8 });
  };

  return (
    <section id="pricing" aria-labelledby="pricing-title" className="relative py-24 md:py-28 lg:py-32">
      <div className="container-x">
        <div className="mx-auto flex max-w-[980px] flex-col items-center text-center">
          <FadeUp as="p" className="eyebrow mb-4">
            {t.pricing.eyebrow}
          </FadeUp>
          <RevealText id="pricing-title" lines={t.pricing.title} className="display text-[clamp(34px,9.4vw,58px)] md:text-[min(6.4vw,72px)] lg:text-[min(5vw,88px)]" />
          <FadeUp as="p" className="mt-6 max-w-[520px] text-[15px] leading-relaxed text-white/80 text-pretty">
            {t.pricing.lead}
          </FadeUp>
        </div>

        <FadeUp stagger={0.1} as="dl" className="mx-auto mt-14 grid max-w-[1100px] grid-cols-1 divide-y divide-white/15 sm:grid-cols-3 sm:divide-x sm:divide-y-0 md:mt-20">
          {stats.map((s) => (
            <div key={s.id} className="flex flex-col items-center px-4 py-6 text-center sm:py-2">
              <dt className="order-2 mt-2 max-w-[220px] text-[13px] leading-snug text-white/70">{t.pricing.stats[s.id]}</dt>
              <dd className="order-1 font-display text-[clamp(56px,13vw,72px)] font-extrabold leading-none tracking-[-0.045em] tabular-nums md:text-[min(7vw,104px)]">
                <Counter value={s.value} suffix={s.suffix} />
              </dd>
            </div>
          ))}
        </FadeUp>

        <FadeUp stagger={0.12} className="mx-auto mt-14 grid max-w-[560px] grid-cols-1 gap-4 md:mt-20 lg:max-w-none lg:grid-cols-3 lg:gap-5">
          {plans.map((p) => {
            const plan = t.pricing.plans[p.id];
            const price = formatTenge(p.price);
            return (
              <article
                key={p.id}
                aria-labelledby={`plan-${p.id}`}
                className={`${p.featured ? 'glass lg:-translate-y-3 border-white/40 bg-white/[0.14]' : 'glass-dark'} lift flex flex-col p-6 md:p-7 lg:p-8`}
              >
                <div className="flex min-h-[28px] flex-wrap items-center justify-between gap-x-3 gap-y-2">
                  <h3 id={`plan-${p.id}`} className="font-display text-[19px] font-extrabold uppercase leading-tight tracking-[-0.01em]">
                    {plan.name}
                  </h3>
                  {p.featured && <span className="whitespace-nowrap rounded-full bg-leaf px-3 py-1 text-[10px] font-bold uppercase tracking-[0.14em] text-graphite">{t.pricing.featured}</span>}
                </div>
                <p className="mt-3 min-h-[44px] text-[13.5px] leading-relaxed text-white/72 text-pretty">{plan.text}</p>
                <p className="mt-6 text-[11px] font-semibold uppercase tracking-[0.18em] text-white/60">{p.from ? t.pricing.priceFromLabel : t.pricing.priceLabel}</p>
                <p className="mt-2 whitespace-nowrap font-display text-[clamp(32px,3.5vw,46px)] font-extrabold leading-none tracking-[-0.035em] tabular-nums">{price}</p>
                <ul className="mt-7 flex flex-col gap-3 border-t border-white/12 pt-6">
                  {plan.items.map((it) => (
                    <li key={it} className="flex items-start gap-3 text-[13.5px] leading-snug text-white/85">
                      <span className={`mt-[2px] flex h-4 w-4 shrink-0 items-center justify-center rounded-full ${p.featured ? 'bg-white text-graphite' : 'bg-white/12 text-white'}`}>
                        <Check size={9} />
                      </span>
                      {it}
                    </li>
                  ))}
                </ul>
                <div className="mt-auto pt-8">
                <button type="button" onClick={choose(p.id)} className={`btn w-full ${p.featured ? 'btn-solid' : 'btn-ghost'}`}>
                  {t.pricing.choose} <ArrowRight />
                </button>
                </div>
              </article>
            );
          })}
        </FadeUp>

        <FadeUp as="p" className="mx-auto mt-8 max-w-[640px] text-center text-[12.5px] leading-relaxed text-white/65">
          {t.pricing.note}
        </FadeUp>
      </div>
    </section>
  );
}
