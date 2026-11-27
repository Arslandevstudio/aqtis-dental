import { useI18n } from '../i18n/I18nProvider';
import { useSmoothScroll } from '../scroll/SmoothScroll';
import { FadeUp, RevealText } from '../components/motion';
import { ArrowRight } from '../components/Icons';

export function Hero({ play }: { play: boolean }) {
  const { t, lang } = useI18n();
  const { scrollTo } = useSmoothScroll();

  return (
    <section id="top" aria-labelledby="hero-title" className="relative h-[100svh] min-h-[620px]">
      <div className="container-x relative flex h-full flex-col pb-7 pt-[calc(var(--nav-h)+40px)] md:pb-10 md:pt-[calc(var(--nav-h)+56px)]">
        <RevealText
          key={lang}
          as="h1"
          id="hero-title"
          immediate
          play={play}
          delay={0.05}
          lines={t.hero.title}
          className="display text-[clamp(40px,12.2vw,64px)] drop-shadow-[0_2px_30px_rgba(0,20,40,0.18)] md:text-[min(7.6vw,12.6vh)] lg:text-[min(6.5vw,13vh)]"
        />

        <FadeUp immediate play={play} delay={0.55} stagger={0.08} className="mt-6 flex flex-col items-start gap-3 md:mt-8">
          <p className="eyebrow text-white/85">{t.hero.kicker}</p>
          <a
            href="#contact"
            onClick={(e) => {
              e.preventDefault();
              scrollTo('#contact', { duration: 2 });
            }}
            className="link-arrow text-white"
          >
            {t.hero.cta} <ArrowRight />
          </a>
        </FadeUp>

        <div className="mt-auto flex items-end justify-between gap-6">
          <FadeUp immediate play={play} delay={0.9} className="hidden items-center gap-3 md:flex">
            <span className="relative block h-10 w-[22px] rounded-full border border-white/50" aria-hidden>
              <span className="absolute left-1/2 top-2 h-2 w-[2px] -translate-x-1/2 animate-bounce rounded-full bg-white" />
            </span>
            <span className="eyebrow">{t.hero.scroll}</span>
          </FadeUp>
          <FadeUp immediate play={play} delay={0.75} as="p" className="max-w-[310px] text-[14px] leading-relaxed text-white/90 [text-shadow:0_1px_16px_rgba(0,20,30,0.35)] md:ml-auto md:max-w-[300px] md:text-right lg:absolute lg:right-[var(--gutter)] lg:top-[calc(var(--nav-h)+64px)] lg:max-w-[260px]">
            {t.hero.lead}
          </FadeUp>
        </div>
      </div>
    </section>
  );
}
