import { useEffect, useRef, useState } from 'react';
import { gsap } from 'gsap';
import { useI18n } from '../i18n/I18nProvider';
import { Logo } from './Nav';

type Props = { progress: number; ready: boolean; onDone: () => void };

/** Logo + hairline progress bar. Leaves when the scene is ready (or after a safety timeout). */
export function Preloader({ progress, ready, onDone }: Props) {
  const { t } = useI18n();
  const root = useRef<HTMLDivElement>(null);
  const bar = useRef<HTMLDivElement>(null);
  const [gone, setGone] = useState(false);
  const shown = useRef({ p: 0 });
  const [timedOut, setTimedOut] = useState(false);
  const started = useRef(performance.now());

  useEffect(() => {
    const id = window.setTimeout(() => setTimedOut(true), 2400);
    return () => window.clearTimeout(id);
  }, []);

  useEffect(() => {
    const target = ready || timedOut ? 1 : Math.min(progress, 0.96);
    gsap.to(shown.current, {
      p: target,
      duration: target === 1 ? 0.6 : 0.9,
      ease: 'power2.out',
      overwrite: true,
      onUpdate: () => {
        if (bar.current) bar.current.style.transform = `scaleX(${shown.current.p})`;
      },
    });
  }, [progress, ready, timedOut]);

  useEffect(() => {
    if (!(ready || timedOut) || gone) return;
    const minShow = Math.max(0, 900 - (performance.now() - started.current));
    const tl = gsap.timeline({ delay: minShow / 1000 + 0.55 });
    tl.to(root.current, {
      clipPath: 'inset(0 0 100% 0)',
      duration: 1.1,
      ease: 'expo.inOut',
      onStart: onDone,
      onComplete: () => setGone(true),
    });
    return () => {
      tl.kill();
    };
  }, [ready, timedOut, gone, onDone]);

  if (gone) return null;
  return (
    <div
      ref={root}
      className="fixed inset-0 z-[80] flex flex-col items-center justify-center bg-[radial-gradient(120%_90%_at_50%_10%,#1b2126_0%,#0e1113_60%)]"
      style={{ clipPath: 'inset(0 0 0% 0)' }}
      role="status"
      aria-live="polite"
    >
      <Logo className="text-[15px]" />
      <div className="mt-7 h-px w-[min(240px,60vw)] overflow-hidden bg-white/15">
        <div ref={bar} className="h-full w-full origin-left bg-white" style={{ transform: 'scaleX(0)' }} />
      </div>
      <p className="mt-4 text-[10px] font-semibold uppercase tracking-[0.3em] text-white/55">{t.preloader.loading}</p>
    </div>
  );
}
