import { useEffect, useLayoutEffect, useRef, type ElementType, type ReactNode } from 'react';
import { gsap } from 'gsap';
import { ScrollTrigger } from 'gsap/ScrollTrigger';
import { prefersReducedMotion } from '../scroll/SmoothScroll';

gsap.registerPlugin(ScrollTrigger);

const useIso = typeof window !== 'undefined' ? useLayoutEffect : useEffect;

type RevealTextProps = {
  lines: string[];
  as?: ElementType;
  className?: string;
  /** play immediately (hero) instead of on scroll */
  immediate?: boolean;
  delay?: number;
  id?: string;
  /** with `immediate`: hold hidden until true */
  play?: boolean;
};

/** Headline that reveals line by line: each line slides up from behind a mask */
export function RevealText({ lines, as: Tag = 'h2', className = '', immediate, delay = 0, id, play = true }: RevealTextProps) {
  const ref = useRef<HTMLElement>(null);
  const key = lines.join('|');

  useIso(() => {
    const el = ref.current;
    if (!el) return;
    const inner = el.querySelectorAll<HTMLElement>('.line-mask > span');
    const reduced = prefersReducedMotion();
    const ctx = gsap.context(() => {
      if (immediate && !play) {
        gsap.set(inner, reduced ? { opacity: 0 } : { yPercent: 112 });
        return;
      }
      if (reduced) {
        gsap.fromTo(inner, { opacity: 0 }, { opacity: 1, duration: 0.6, delay, scrollTrigger: immediate ? undefined : { trigger: el, start: 'top 88%', once: true } });
        return;
      }
      gsap.fromTo(
        inner,
        { yPercent: 112, rotate: 2.5 },
        {
          yPercent: 0,
          rotate: 0,
          duration: 1.25,
          ease: 'expo.out',
          stagger: 0.085,
          delay,
          scrollTrigger: immediate ? undefined : { trigger: el, start: 'top 86%', once: true },
        },
      );
    }, el);
    return () => ctx.revert();
  }, [key, immediate, delay, play]);

  return (
    <Tag ref={ref} className={className} id={id}>
      {lines.map((l, i) => (
        <span className="line-mask" key={i}>
          <span style={{ transformOrigin: '0% 100%' }}>{l}</span>
        </span>
      ))}
    </Tag>
  );
}

type FadeUpProps = {
  children: ReactNode;
  className?: string;
  as?: ElementType;
  /** stagger direct children instead of the wrapper */
  stagger?: number;
  delay?: number;
  y?: number;
  immediate?: boolean;
  start?: string;
  play?: boolean;
} & Record<string, unknown>;

/** Fade-up on enter; with `stagger` animates direct children one after another */
export function FadeUp({ children, className = '', as: Tag = 'div', stagger, delay = 0, y = 28, immediate, start = 'top 88%', play = true, ...rest }: FadeUpProps) {
  const ref = useRef<HTMLElement>(null);
  useIso(() => {
    const el = ref.current;
    if (!el) return;
    const targets = stagger ? Array.from(el.children) : [el];
    const reduced = prefersReducedMotion();
    const ctx = gsap.context(() => {
      if (immediate && !play) {
        gsap.set(targets, { opacity: 0 });
        return;
      }
      gsap.fromTo(
        targets,
        { opacity: 0, y: reduced ? 0 : y },
        {
          opacity: 1,
          y: 0,
          duration: reduced ? 0.5 : 1.1,
          ease: 'expo.out',
          stagger: stagger ?? 0,
          delay,
          clearProps: 'transform',
          scrollTrigger: immediate ? undefined : { trigger: el, start, once: true },
        },
      );
    }, el);
    return () => ctx.revert();
  }, [stagger, delay, y, immediate, start, play]);
  return (
    <Tag ref={ref} className={className} {...rest}>
      {children}
    </Tag>
  );
}

/** Counts from 0 to `value` when scrolled into view */
export function Counter({ value, suffix = '', className = '' }: { value: number; suffix?: string; className?: string }) {
  const ref = useRef<HTMLSpanElement>(null);
  useIso(() => {
    const el = ref.current;
    if (!el) return;
    const fmt = (n: number) => Math.round(n).toLocaleString('ru-RU').replace(/\s/g, ' ') + suffix;
    if (prefersReducedMotion()) {
      el.textContent = fmt(value);
      return;
    }
    const obj = { n: 0 };
    el.textContent = fmt(0);
    const tween = gsap.to(obj, {
      n: value,
      duration: 2.2,
      ease: 'power3.out',
      onUpdate: () => {
        el.textContent = fmt(obj.n);
      },
      scrollTrigger: { trigger: el, start: 'top 90%', once: true },
    });
    return () => {
      tween.scrollTrigger?.kill();
      tween.kill();
    };
  }, [value, suffix]);
  return (
    <span ref={ref} className={className} aria-label={`${value}${suffix}`}>
      {value.toLocaleString('ru-RU').replace(/\s/g, ' ')}
      {suffix}
    </span>
  );
}
