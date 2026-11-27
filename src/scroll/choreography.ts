import { ScrollTrigger } from 'gsap/ScrollTrigger';
import { emitVeil, sceneState } from '../scene/sceneState';

const clamp01 = (v: number) => Math.min(1, Math.max(0, v));
const smooth = (a: number, b: number, v: number) => {
  const t = clamp01((v - a) / (b - a));
  return t * t * (3 - 2 * t);
};
const easeInOut = (t: number) => (t < 0.5 ? 4 * t * t * t : 1 - Math.pow(-2 * t + 2, 3) / 2);

/**
 * One scroll-driven choreography for the whole page.
 *  hero → (tooth turns ~180° with a tilt, rises & shrinks, camera pulls back, scene blurs/brightens)
 *  middle → (scene stays as a soft frosted backdrop, tooth keeps drifting)
 *  footer → (everything returns to the hero pose, the veil clears)
 * The scene damps towards these targets every frame, so motion stays buttery.
 */
export function setupChoreography(opts: { hero: HTMLElement; footer: HTMLElement; veil: HTMLElement | null; reduced: boolean }) {
  const { hero, footer, veil, reduced } = opts;
  sceneState.reducedMotion = reduced;
  let pHero = 0;
  let pFooter = 0;
  let pMid = 0;

  const apply = () => {
    const out = easeInOut(pHero);
    const back = easeInOut(pFooter);
    const away = out * (1 - back);

    if (reduced) {
      sceneState.spin = sceneState.tiltX = sceneState.tiltZ = sceneState.lift = sceneState.dolly = sceneState.pitch = 0;
      sceneState.scale = 1;
    } else {
      // full turn over the page: half in the hero exit, a slow drift in the middle, the rest on return
      sceneState.spin = Math.PI * (out + 0.5 * pMid + 0.5 * back);
      sceneState.tiltX = 0.42 * away;
      sceneState.tiltZ = -0.28 * away;
      sceneState.lift = 3.4 * away;
      sceneState.scale = 1 - 0.38 * away;
      sceneState.dolly = 2.6 * away;
      sceneState.pitch = 0.2 * away + 0.06 * Math.sin(pMid * Math.PI) * (1 - back);
    }

    const v = smooth(0.18, 0.85, pHero) * (1 - smooth(0.05, 0.7, pFooter));
    sceneState.veil = v;
    if (veil) veil.style.opacity = v.toFixed(3);
    emitVeil();
  };

  const triggers = [
    ScrollTrigger.create({
      trigger: hero,
      start: 'top top',
      end: 'bottom top',
      onUpdate: (st) => {
        pHero = st.progress;
        apply();
      },
      onRefresh: (st) => {
        pHero = st.progress;
        apply();
      },
    }),
    ScrollTrigger.create({
      trigger: hero,
      start: 'bottom top',
      endTrigger: footer,
      end: 'top bottom',
      onUpdate: (st) => {
        pMid = st.progress;
        apply();
      },
    }),
    ScrollTrigger.create({
      trigger: footer,
      start: 'top bottom',
      end: 'bottom bottom',
      onUpdate: (st) => {
        pFooter = st.progress;
        apply();
      },
      onRefresh: (st) => {
        pFooter = st.progress;
        apply();
      },
    }),
  ];
  apply();
  return () => triggers.forEach((t) => t.kill());
}
