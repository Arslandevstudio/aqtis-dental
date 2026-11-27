import { useEffect, useLayoutEffect, useRef, useState } from 'react';
import { gsap } from 'gsap';
import { ScrollTrigger } from 'gsap/ScrollTrigger';
import { useI18n } from '../i18n/I18nProvider';
import { useSmoothScroll } from '../scroll/SmoothScroll';
import { site, LANGS, type Lang } from '../config/site';
import { ToothMark } from './Icons';

const SECTIONS = ['treatments', 'team', 'pricing', 'contact'] as const;
type SectionId = (typeof SECTIONS)[number];

const LANG_LABEL: Record<Lang, string> = { ru: 'RU', kk: 'KZ' };

export function Logo({ className = '' }: { className?: string }) {
  return (
    <span className={`inline-flex items-center gap-2 font-display text-[13px] tracking-[0.34em] ${className}`} style={{ fontWeight: 700 }}>
      <ToothMark size={17} className="opacity-90" />
      <span className="translate-y-[0.5px]">{site.name}</span>
    </span>
  );
}

function LangSwitch({ compact = false }: { compact?: boolean }) {
  const { lang, setLang, t } = useI18n();
  return (
    <div role="group" aria-label={t.a11y.lang} className={`relative flex items-center rounded-full border border-white/15 bg-white/5 p-[3px] ${compact ? '' : ''}`}>
      <span
        aria-hidden
        className="absolute top-[3px] bottom-[3px] w-[calc(50%-3px)] rounded-full bg-white transition-transform duration-500 ease-[cubic-bezier(.16,1,.3,1)]"
        style={{ transform: `translateX(${lang === 'ru' ? 0 : 100}%)` }}
      />
      {LANGS.map((l) => (
        <button
          key={l}
          type="button"
          lang={l}
          aria-pressed={lang === l}
          onClick={() => setLang(l)}
          className={`relative z-10 h-8 w-10 rounded-full text-[11px] font-semibold tracking-[0.12em] transition-colors duration-300 ${lang === l ? 'text-graphite' : 'text-white/75 hover:text-white'}`}
        >
          {LANG_LABEL[l]}
        </button>
      ))}
    </div>
  );
}

export function Nav() {
  const { t } = useI18n();
  const { scrollTo, lenis } = useSmoothScroll();
  const [active, setActive] = useState<SectionId | null>(null);
  const [open, setOpen] = useState(false);
  const linksRef = useRef<HTMLUListElement>(null);
  const pillRef = useRef<HTMLSpanElement>(null);
  const sheetRef = useRef<HTMLDivElement>(null);
  const burgerRef = useRef<HTMLButtonElement>(null);

  // active section tracking
  useEffect(() => {
    const triggers = SECTIONS.map((id) => {
      const el = document.getElementById(id);
      if (!el) return null;
      return ScrollTrigger.create({
        trigger: el,
        start: 'top 55%',
        end: 'bottom 55%',
        onToggle: (st) => {
          if (st.isActive) setActive(id);
          else setActive((cur) => (cur === id ? null : cur));
        },
      });
    });
    return () => triggers.forEach((tr) => tr?.kill());
  }, []);

  // sliding highlight under the active link
  useLayoutEffect(() => {
    const pill = pillRef.current;
    const list = linksRef.current;
    if (!pill || !list) return;
    const link = active ? list.querySelector<HTMLElement>(`[data-id="${active}"]`) : null;
    if (!link) {
      gsap.to(pill, { opacity: 0, duration: 0.3 });
      return;
    }
    gsap.to(pill, { x: link.offsetLeft, width: link.offsetWidth, opacity: 1, duration: 0.6, ease: 'expo.out' });
  }, [active, t]);

  // mobile sheet
  useEffect(() => {
    const sheet = sheetRef.current;
    if (!sheet) return;
    if (open) {
      lenis?.stop();
      gsap.fromTo(sheet, { clipPath: 'inset(0 0 100% 0 round 24px)', opacity: 1 }, { clipPath: 'inset(0 0 0% 0 round 24px)', duration: 0.7, ease: 'expo.out' });
      gsap.fromTo(sheet.querySelectorAll('[data-item]'), { y: 24, opacity: 0 }, { y: 0, opacity: 1, duration: 0.7, stagger: 0.05, ease: 'expo.out', delay: 0.08 });
      sheet.querySelector<HTMLElement>('a,button')?.focus();
    } else {
      lenis?.start();
      gsap.to(sheet, { clipPath: 'inset(0 0 100% 0 round 24px)', duration: 0.45, ease: 'expo.in' });
    }
  }, [open, lenis]);

  useEffect(() => {
    if (!open) return;
    const onKey = (e: KeyboardEvent) => {
      if (e.key === 'Escape') {
        setOpen(false);
        burgerRef.current?.focus();
      }
    };
    window.addEventListener('keydown', onKey);
    return () => window.removeEventListener('keydown', onKey);
  }, [open]);

  const go = (id: string) => (e: React.MouseEvent) => {
    e.preventDefault();
    setOpen(false);
    scrollTo(`#${id}`, { duration: 1.8 });
    history.replaceState(null, '', `#${id}`);
  };

  const labels: Record<SectionId, string> = {
    treatments: t.nav.treatments,
    team: t.nav.team,
    pricing: t.nav.pricing,
    contact: t.nav.contact,
  };

  return (
    <header className="fixed inset-x-0 top-0 z-50 px-3 pt-3 md:px-5 md:pt-4">
      <a href="#main" className="sr-only focus:not-sr-only focus:absolute focus:left-4 focus:top-4 focus:z-[60] focus:rounded-full focus:bg-white focus:px-4 focus:py-2 focus:text-graphite">
        {t.a11y.skip}
      </a>
      <nav
        aria-label="Main"
        className="mx-auto flex h-[var(--nav-h)] max-w-[1440px] items-center justify-between gap-4 rounded-full border border-white/14 bg-[rgba(14,17,19,0.42)] pl-5 pr-2 shadow-[0_20px_50px_-20px_rgba(0,0,0,0.5),inset_0_1px_0_rgba(255,255,255,0.12)] backdrop-blur-xl backdrop-saturate-150 md:pl-7"
      >
        <a href="#top" onClick={go('top')} className="shrink-0 rounded-full" aria-label={site.name}>
          <Logo />
        </a>

        <ul ref={linksRef} className="relative hidden items-center lg:flex">
          <span ref={pillRef} aria-hidden className="absolute left-0 top-0 h-full rounded-full bg-white/12 opacity-0 shadow-[inset_0_1px_0_rgba(255,255,255,0.18)]" />
          {SECTIONS.map((id, i) => (
            <li key={id} className="flex items-center">
              {i > 0 && <span aria-hidden className="mx-0.5 h-1 w-1 rounded-full bg-white/25" />}
              <a
                data-id={id}
                href={`#${id}`}
                onClick={go(id)}
                aria-current={active === id ? 'true' : undefined}
                className={`relative z-10 block rounded-full px-4 py-2.5 text-[12px] font-semibold uppercase tracking-[0.16em] transition-colors duration-300 ${active === id ? 'text-white' : 'text-white/70 hover:text-white'}`}
              >
                {labels[id]}
              </a>
            </li>
          ))}
        </ul>

        <div className="flex items-center gap-2">
          <div className="hidden sm:block">
            <LangSwitch />
          </div>
          <a href="#contact" onClick={go('contact')} className="btn btn-outline hidden h-11 px-6 sm:inline-flex">
            {t.nav.book}
          </a>
          <button
            ref={burgerRef}
            type="button"
            className="relative flex h-11 w-11 items-center justify-center rounded-full border border-white/20 bg-white/5 lg:hidden"
            aria-expanded={open}
            aria-controls="mobile-menu"
            aria-label={open ? t.a11y.menuClose : t.a11y.menuOpen}
            onClick={() => setOpen((o) => !o)}
          >
            <span aria-hidden className={`absolute h-[1.5px] w-4 bg-white transition-transform duration-500 ease-[cubic-bezier(.16,1,.3,1)] ${open ? 'rotate-45' : '-translate-y-[4px]'}`} />
            <span aria-hidden className={`absolute h-[1.5px] w-4 bg-white transition-transform duration-500 ease-[cubic-bezier(.16,1,.3,1)] ${open ? '-rotate-45' : 'translate-y-[4px]'}`} />
          </button>
        </div>
      </nav>

      {/* mobile glass sheet */}
      <div
        id="mobile-menu"
        ref={sheetRef}
        className="glass-dark mx-auto mt-2 max-w-[1440px] overflow-hidden p-6 lg:hidden"
        style={{ clipPath: 'inset(0 0 100% 0 round 24px)', visibility: open ? 'visible' : 'hidden', transition: open ? 'none' : 'visibility 0s .45s' }}
        aria-hidden={!open}
      >
        <ul className="flex flex-col">
          {SECTIONS.map((id, i) => (
            <li key={id} data-item className="border-b border-white/10 last:border-0">
              <a href={`#${id}`} onClick={go(id)} tabIndex={open ? 0 : -1} className="flex items-baseline justify-between py-4">
                <span className="display text-[34px]">{labels[id]}</span>
                <span className="text-[11px] tracking-[0.2em] text-white/50">0{i + 1}</span>
              </a>
            </li>
          ))}
        </ul>
        <div data-item className="mt-6 flex items-center justify-between gap-3">
          <LangSwitch compact />
          <a href="#contact" onClick={go('contact')} tabIndex={open ? 0 : -1} className="btn btn-solid flex-1">
            {t.nav.book}
          </a>
        </div>
        <a data-item href={site.phone.href} tabIndex={open ? 0 : -1} className="mt-5 block text-center text-[13px] tracking-[0.08em] text-white/70">
          {site.phone.display}
        </a>
      </div>
    </header>
  );
}
