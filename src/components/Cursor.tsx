import { useEffect, useRef, useState } from 'react';
import { gsap } from 'gsap';
import { prefersReducedMotion } from '../scroll/SmoothScroll';

/** Soft glass cursor that grows over interactive elements. Desktop (fine pointer) only. */
export function Cursor() {
  const ref = useRef<HTMLDivElement>(null);
  const [enabled] = useState(
    () => typeof window !== 'undefined' && window.matchMedia('(hover: hover) and (pointer: fine)').matches && !prefersReducedMotion(),
  );

  useEffect(() => {
    if (!enabled || !ref.current) return;
    const el = ref.current;
    const xTo = gsap.quickTo(el, 'x', { duration: 0.45, ease: 'power3.out' });
    const yTo = gsap.quickTo(el, 'y', { duration: 0.45, ease: 'power3.out' });
    let visible = false;
    const move = (e: PointerEvent) => {
      if (!visible) {
        visible = true;
        el.style.opacity = '1';
        gsap.set(el, { x: e.clientX, y: e.clientY });
      }
      xTo(e.clientX);
      yTo(e.clientY);
      const target = e.target as HTMLElement | null;
      const interactive = !!target?.closest('a,button,select,label,[data-cursor]');
      const typing = !!target?.closest('input,textarea');
      el.classList.toggle('is-hover', interactive && !typing);
      el.style.opacity = typing ? '0' : '1';
    };
    const leave = () => {
      visible = false;
      el.style.opacity = '0';
    };
    window.addEventListener('pointermove', move, { passive: true });
    document.documentElement.addEventListener('pointerleave', leave);
    return () => {
      window.removeEventListener('pointermove', move);
      document.documentElement.removeEventListener('pointerleave', leave);
    };
  }, [enabled]);

  if (!enabled) return null;
  return <div ref={ref} className="cursor-dot" style={{ opacity: 0 }} aria-hidden />;
}
