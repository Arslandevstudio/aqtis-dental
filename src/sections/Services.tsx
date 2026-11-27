import { useEffect, useLayoutEffect, useRef, useState } from 'react';
import { gsap } from 'gsap';
import { ScrollTrigger } from 'gsap/ScrollTrigger';
import { useI18n } from '../i18n/I18nProvider';
import { services, formatTenge } from '../config/content';
import { FadeUp, RevealText } from '../components/motion';
import { ArrowLeft, ArrowRight } from '../components/Icons';
import { requestBooking } from '../booking/prefill';
import { useSmoothScroll } from '../scroll/SmoothScroll';

const pad = (n: number) => String(n).padStart(2, '0');

export function Services() {
  const { t } = useI18n();
  const { scrollTo, reduced } = useSmoothScroll();
  const section = useRef<HTMLElement>(null);
  const track = useRef<HTMLDivElement>(null);
  const bar = useRef<HTMLDivElement>(null);
  const [current, setCurrent] = useState(1);
  const [pinned, setPinned] = useState(false);

  // desktop: pin + horizontal scroll; cards focus in the centre
  useLayoutEffect(() => {
    const mm = gsap.matchMedia();
    mm.add('(min-width: 1024px) and (prefers-reduced-motion: no-preference)', () => {
      setPinned(true);
      const tr = track.current!;
      const cards = Array.from(tr.children) as HTMLElement[];
      const distance = () => Math.max(0, tr.scrollWidth - window.innerWidth + parseFloat(getComputedStyle(document.documentElement).getPropertyValue('--gutter') || '48'));

      let progress = 0;
      const focus = () => {
        // focus point glides from the first card slot to the last one as the strip scrolls
        const w = cards[0]?.offsetWidth ?? 400;
        const g = parseFloat(getComputedStyle(document.documentElement).getPropertyValue('--gutter') || '48');
        const cx = g + w / 2 + (window.innerWidth - 2 * g - w) * progress;
        let best = 0;
        let bestD = Infinity;
        cards.forEach((c, i) => {
          const r = c.getBoundingClientRect();
          const d = Math.abs(r.left + r.width / 2 - cx);
          const n = Math.min(1, d / (window.innerWidth * 0.62));
          c.style.setProperty('--focus', (1 - n).toFixed(3));
          if (d < bestD) {
            bestD = d;
            best = i;
          }
        });
        setCurrent(best + 1);
      };

      const tween = gsap.to(tr, {
        x: () => -distance(),
        ease: 'none',
        scrollTrigger: {
          trigger: section.current,
          start: 'top top',
          end: () => `+=${distance() * 1.15}`,
          pin: true,
          scrub: 0.9,
          invalidateOnRefresh: true,
          anticipatePin: 1,
          onUpdate: (st) => {
            progress = st.progress;
            focus();
            if (bar.current) bar.current.style.transform = `scaleX(${st.progress})`;
          },
          onRefresh: focus,
        },
      });
      focus();
      return () => {
        tween.scrollTrigger?.kill();
        tween.kill();
        cards.forEach((c) => c.style.removeProperty('--focus'));
        setPinned(false);
      };
    });
    return () => mm.revert();
  }, []);

  // mobile / reduced motion: native swipe slider with counter
  useEffect(() => {
    const tr = track.current;
    if (!tr || pinned) return;
    const onScroll = () => {
      const cards = Array.from(tr.children) as HTMLElement[];
      const max = Math.max(1, tr.scrollWidth - tr.clientWidth);
      const p = tr.scrollLeft / max;
      const w = cards[0]?.offsetWidth ?? 300;
      const cx = tr.scrollLeft + w / 2 + (tr.clientWidth - w) * p;
      let best = 0;
      let bestD = Infinity;
      cards.forEach((c, i) => {
        const d = Math.abs(c.offsetLeft + c.offsetWidth / 2 - cx);
        if (d < bestD) {
          bestD = d;
          best = i;
        }
      });
      setCurrent(best + 1);
      if (bar.current) bar.current.style.transform = `scaleX(${tr.scrollLeft / Math.max(1, tr.scrollWidth - tr.clientWidth)})`;
    };
    onScroll();
    tr.addEventListener('scroll', onScroll, { passive: true });
    return () => tr.removeEventListener('scroll', onScroll);
  }, [pinned]);

  const step = (dir: 1 | -1) => {
    const tr = track.current;
    if (!tr) return;
    const card = tr.children[0] as HTMLElement | undefined;
    tr.scrollBy({ left: dir * ((card?.offsetWidth ?? 300) + 16), behavior: reduced ? 'auto' : 'smooth' });
  };

  const book = (id: (typeof services)[number]['id']) => (e: React.MouseEvent) => {
    e.preventDefault();
    requestBooking({ service: id });
    scrollTo('#contact', { duration: 1.8 });
  };

  useEffect(() => {
    ScrollTrigger.refresh();
  }, [t]);

  return (
    <section ref={section} id="treatments" aria-labelledby="treatments-title" className="relative lg:h-[100svh] lg:overflow-hidden">
      <div className="flex h-full flex-col pb-10 pt-24 md:pt-28 lg:pb-[max(28px,4vh)] lg:pt-[calc(var(--nav-h)+max(28px,4.5vh))]">
        <div className="container-x flex flex-col gap-6 lg:flex-row lg:items-end lg:justify-between">
          <div>
            <FadeUp as="p" className="eyebrow mb-4">
              <span className="mr-3 inline-block h-px w-8 translate-y-[-3px] bg-white/60 align-middle" />
              {t.services.eyebrow}
            </FadeUp>
            <RevealText id="treatments-title" lines={t.services.title} className="display text-[clamp(33px,10.5vw,60px)] md:text-[min(6.6vw,76px)] lg:text-[min(4.9vw,8.6vh)]" />
          </div>
          <div className="flex flex-col gap-5 lg:max-w-[360px] lg:items-end lg:text-right">
            <div className="flex items-baseline gap-2 font-display tabular-nums" aria-live="polite" aria-atomic="true">
              <span className="text-[44px] font-extrabold leading-none tracking-[-0.03em] md:text-[56px]">{pad(current)}</span>
              <span className="text-[18px] font-semibold text-white/55">/ {pad(services.length)}</span>
            </div>
            <FadeUp as="p" className="muted text-[14px] leading-relaxed">
              {t.services.lead}
            </FadeUp>
          </div>
        </div>

        <div
          ref={track}
          className={`mt-8 flex gap-4 lg:mt-auto lg:gap-5 lg:pt-6 ${pinned ? 'pl-[var(--gutter)] will-change-transform' : 'snap-x-slider overflow-x-auto px-[var(--gutter)] pb-2'}`}
          role="list"
        >
          {services.map((s, i) => {
            const item = t.services.items[s.id];
            return (
              <div
                key={s.id}
                role="listitem"
                className="flex w-[82vw] max-w-[380px] shrink-0 sm:w-[340px] lg:w-[clamp(300px,min(27vw,46vh),420px)] lg:max-w-none"
                style={pinned ? { transform: 'scale(calc(0.93 + var(--focus, 1) * 0.07))', opacity: 'calc(0.55 + var(--focus, 1) * 0.45)' } : undefined}
              >
              <article aria-label={item.title} className="glass lift group flex w-full flex-col p-2.5">
                <div className="relative aspect-[16/11] overflow-hidden rounded-[16px] bg-white/10 [@media(min-height:880px)]:aspect-[4/3]">
                  <img
                    src={s.image}
                    alt=""
                    loading="lazy"
                    decoding="async"
                    width={840}
                    height={630}
                    className="h-full w-full object-cover transition-transform duration-[1.2s] ease-[cubic-bezier(.16,1,.3,1)] group-hover:scale-[1.06]"
                  />
                  <span className="absolute left-3 top-3 rounded-full border border-white/30 bg-black/20 px-2.5 py-1 text-[10px] font-semibold tracking-[0.2em] backdrop-blur-md">
                    {pad(i + 1)}
                  </span>
                </div>
                <div className="flex flex-1 flex-col px-2.5 pb-2 pt-5">
                  <h3 className="font-display text-[21px] font-extrabold uppercase leading-[1.02] tracking-[-0.015em] text-balance">{item.title}</h3>
                  <p className="mt-3 text-[13.5px] leading-relaxed text-white/75 text-pretty">{item.text}</p>
                  <div className="mt-auto flex flex-wrap items-center justify-between gap-x-4 gap-y-2 pt-5">
                    <a href="#contact" onClick={book(s.id)} className="link-arrow">
                      {t.services.cta} <ArrowRight />
                    </a>
                    <span className="text-[12px] font-medium tabular-nums text-white/70">{t.priceFrom(formatTenge(s.priceFrom))}</span>
                  </div>
                </div>
              </article>
              </div>
            );
          })}
        </div>

        <div className="container-x mt-6 flex items-center gap-4 lg:mt-5">
          <div className="h-px flex-1 overflow-hidden bg-white/15">
            <div ref={bar} className="h-full w-full origin-left bg-white/80" style={{ transform: 'scaleX(0)' }} />
          </div>
          {!pinned && (
            <div className="flex gap-2">
              <button type="button" onClick={() => step(-1)} aria-label={t.a11y.prev} className="flex h-11 w-11 items-center justify-center rounded-full border border-white/25 bg-white/5 transition-colors hover:bg-white/15">
                <ArrowLeft />
              </button>
              <button type="button" onClick={() => step(1)} aria-label={t.a11y.next} className="flex h-11 w-11 items-center justify-center rounded-full border border-white/25 bg-white/5 transition-colors hover:bg-white/15">
                <ArrowRight />
              </button>
            </div>
          )}
        </div>
      </div>
    </section>
  );
}
