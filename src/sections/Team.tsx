import { useLayoutEffect, useRef } from 'react';
import { gsap } from 'gsap';
import { useI18n } from '../i18n/I18nProvider';
import { images, team } from '../config/content';
import { FadeUp, RevealText } from '../components/motion';
import { Check } from '../components/Icons';
import { prefersReducedMotion } from '../scroll/SmoothScroll';

export function Team() {
  const { t } = useI18n();
  const photo = useRef<HTMLImageElement>(null);
  const frame = useRef<HTMLDivElement>(null);

  // slow parallax zoom on the photo
  useLayoutEffect(() => {
    if (prefersReducedMotion() || !photo.current) return;
    const tw = gsap.fromTo(
      photo.current,
      { scale: 1.16, yPercent: -4 },
      { scale: 1.02, yPercent: 4, ease: 'none', scrollTrigger: { trigger: frame.current, start: 'top bottom', end: 'bottom top', scrub: true } },
    );
    return () => {
      tw.scrollTrigger?.kill();
      tw.kill();
    };
  }, []);

  return (
    <section id="team" aria-labelledby="team-title" className="relative py-24 md:py-28 lg:py-32">
      <div className="container-x grid items-stretch gap-12 lg:grid-cols-[1.02fr_1fr] lg:gap-16">
        <div className="flex flex-col">
          <FadeUp as="p" className="eyebrow mb-4">
            <span className="mr-3 inline-block h-px w-8 translate-y-[-3px] bg-white/60 align-middle" />
            {t.team.eyebrow}
          </FadeUp>
          <RevealText id="team-title" lines={t.team.title} className="display text-[clamp(36px,9.6vw,58px)] md:text-[min(6.4vw,72px)] lg:text-[min(4.6vw,84px)]" />
          <FadeUp as="p" className="mt-7 max-w-[560px] text-[15px] leading-relaxed text-white/80 text-pretty">
            {t.team.lead}
          </FadeUp>

          <FadeUp as="ul" stagger={0.07} className="mt-8 flex flex-col gap-3.5">
            {t.team.perks.map((p) => (
              <li key={p} className="flex items-start gap-3 text-[14px] leading-snug text-white/90">
                <span className="mt-[1px] flex h-5 w-5 shrink-0 items-center justify-center rounded-full border border-white/30 bg-white/10 text-leaf">
                  <Check size={10} />
                </span>
                {p}
              </li>
            ))}
          </FadeUp>

          <FadeUp stagger={0.08} className="mt-10 grid grid-cols-1 gap-3 xs:grid-cols-2 lg:mt-auto lg:pt-10">
            {team.map((m) => (
              <div key={m.id} className="glass-dark lift p-5">
                <p className="eyebrow text-[10px] text-white/60">{t.team.roles[m.id]}</p>
                <p className="mt-3 font-display text-[18px] font-semibold leading-tight tracking-[-0.01em]">{m.name}</p>
                <p className="mt-1 text-[12.5px] text-white/60">{m.years ? t.team.years(m.years) : t.team.coordinatorNote}</p>
              </div>
            ))}
          </FadeUp>
        </div>

        <div ref={frame} className="relative aspect-[4/3] overflow-hidden rounded-[28px] border border-white/15 shadow-[0_40px_90px_-40px_rgba(0,0,0,0.7)] lg:sticky lg:top-[calc(var(--nav-h)+56px)] lg:aspect-[4/4.2] lg:self-start">
          <img
            ref={photo}
            src={images.team}
            alt={t.team.photoAlt}
            loading="lazy"
            decoding="async"
            width={1600}
            height={1200}
            className="absolute inset-0 h-full w-full object-cover"
          />
          <div className="absolute inset-0 bg-gradient-to-t from-black/35 via-transparent to-transparent" />
        </div>
      </div>
    </section>
  );
}
