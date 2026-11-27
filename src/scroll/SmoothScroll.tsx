import { createContext, useContext, useEffect, useMemo, useState, type ReactNode } from 'react';
import Lenis from 'lenis';
import { gsap } from 'gsap';
import { ScrollTrigger } from 'gsap/ScrollTrigger';

gsap.registerPlugin(ScrollTrigger);

export const prefersReducedMotion = () =>
  typeof window !== 'undefined' && window.matchMedia('(prefers-reduced-motion: reduce)').matches;

type Ctx = {
  lenis: Lenis | null;
  reduced: boolean;
  /** smooth-scroll to a selector / element / y */
  scrollTo: (target: string | HTMLElement | number, opts?: { offset?: number; duration?: number }) => void;
};
const ScrollCtx = createContext<Ctx>({ lenis: null, reduced: false, scrollTo: () => {} });

declare global {
  interface Window {
    __lenis?: Lenis;
  }
}

/** Lenis smooth scroll synced with GSAP ScrollTrigger (native scroll when reduced motion is on) */
export function SmoothScroll({ children }: { children: ReactNode }) {
  const [lenis, setLenis] = useState<Lenis | null>(null);
  const [reduced, setReduced] = useState(prefersReducedMotion);

  useEffect(() => {
    const mq = window.matchMedia('(prefers-reduced-motion: reduce)');
    const onChange = () => setReduced(mq.matches);
    mq.addEventListener('change', onChange);
    return () => mq.removeEventListener('change', onChange);
  }, []);

  useEffect(() => {
    if (reduced) return;
    const l = new Lenis({ lerp: 0.085, wheelMultiplier: 1, smoothWheel: true, syncTouch: false });
    l.on('scroll', ScrollTrigger.update);
    const tick = (time: number) => l.raf(time * 1000);
    gsap.ticker.add(tick);
    gsap.ticker.lagSmoothing(0);
    window.__lenis = l;
    setLenis(l);
    return () => {
      gsap.ticker.remove(tick);
      l.destroy();
      delete window.__lenis;
      setLenis(null);
    };
  }, [reduced]);

  const value = useMemo<Ctx>(
    () => ({
      lenis,
      reduced,
      scrollTo: (target, opts = {}) => {
        const offset = opts.offset ?? 0;
        if (lenis) {
          lenis.scrollTo(target, { offset, duration: opts.duration ?? 1.6, easing: (t) => 1 - Math.pow(1 - t, 4) });
          return;
        }
        let y = 0;
        if (typeof target === 'number') y = target;
        else {
          const el = typeof target === 'string' ? document.querySelector(target) : target;
          if (!el) return;
          y = el.getBoundingClientRect().top + window.scrollY;
        }
        window.scrollTo({ top: y + offset, behavior: reduced ? 'auto' : 'smooth' });
      },
    }),
    [lenis, reduced],
  );

  return <ScrollCtx.Provider value={value}>{children}</ScrollCtx.Provider>;
}

export const useSmoothScroll = () => useContext(ScrollCtx);
export { gsap, ScrollTrigger };
