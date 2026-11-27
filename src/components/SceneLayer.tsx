import { lazy, Suspense, useEffect, useState, forwardRef } from 'react';
import { hasWebGL, initialTier, staticSettings, type Tier } from '../scene/quality';
import { prefetch, sceneAssets } from '../scene/assets';
import { images } from '../config/content';
import { useI18n } from '../i18n/I18nProvider';
import { sceneState } from '../scene/sceneState';

const Experience = lazy(() => import('../scene/Experience'));

const params = typeof window !== 'undefined' ? new URLSearchParams(window.location.search) : new URLSearchParams();
/** dev/debug modes boot the scene straight away */
const EAGER = params.has('studio') || params.has('capture') || params.has('eager');
/** without any interaction the live scene still boots after this delay */
const IDLE_BOOT_MS = 5000;

type Props = {
  onProgress: (p: number) => void;
  /** assets are downloaded (or WebGL is unavailable) — the preloader may leave */
  onReady: () => void;
};

/**
 * Fixed background stack:
 *   pre-rendered frame (instant, also the no-WebGL fallback)
 *   → live WebGL scene, booted on first interaction / idle, cross-fades in when ready
 *   → frosted veil that blurs and brightens the scene as you scroll.
 * Assets are prefetched right away (that's what the preloader tracks), so booting is quick.
 */
export const SceneLayer = forwardRef<HTMLDivElement, Props>(function SceneLayer({ onProgress, onReady }, veilRef) {
  const { t } = useI18n();
  const [webgl] = useState(() => hasWebGL());
  const [tier] = useState<Tier>(() => (webgl ? initialTier() : 0));
  const [boot, setBoot] = useState(EAGER);
  const [live, setLive] = useState(false);

  // 1) prefetch assets → preloader progress
  useEffect(() => {
    if (!webgl) {
      onProgress(1);
      onReady();
      return;
    }
    let cancelled = false;
    prefetch(sceneAssets(staticSettings(tier).hiRes), (p) => !cancelled && onProgress(0.1 + p * 0.9)).then(() => {
      if (!cancelled) onReady();
    });
    return () => {
      cancelled = true;
    };
  }, [webgl, tier, onProgress, onReady]);

  // 2) boot WebGL on first interaction, or after a quiet moment
  useEffect(() => {
    if (!webgl || boot) return;
    const go = () => setBoot(true);
    const events = ['pointermove', 'pointerdown', 'wheel', 'touchstart', 'keydown'] as const;
    events.forEach((e) => window.addEventListener(e, go, { once: true, passive: true }));
    const id = window.setTimeout(go, IDLE_BOOT_MS);
    return () => {
      events.forEach((e) => window.removeEventListener(e, go));
      window.clearTimeout(id);
    };
  }, [webgl, boot]);

  // pointer → normalised mouse for camera parallax (desktop only)
  useEffect(() => {
    if (!window.matchMedia('(hover: hover) and (pointer: fine)').matches) return;
    const onMove = (e: PointerEvent) => {
      sceneState.mouseX = (e.clientX / window.innerWidth) * 2 - 1;
      sceneState.mouseY = -((e.clientY / window.innerHeight) * 2 - 1);
    };
    window.addEventListener('pointermove', onMove, { passive: true });
    return () => window.removeEventListener('pointermove', onMove);
  }, []);

  return (
    <>
      <div className="scene-fixed" role="img" aria-label={t.a11y.scene}>
        <img
          src={images.fallbackHero}
          srcSet={`/fallback/hero-mobile.webp 900w, ${images.fallbackHero} 1920w`}
          sizes="(max-aspect-ratio: 1/1) 900px, 100vw"
          alt=""
          fetchPriority="high"
          decoding="async"
          className="absolute inset-0 h-full w-full object-cover object-[64%_50%]"
        />
        {webgl && boot && (
          <div className="absolute inset-0 transition-opacity duration-[1600ms] ease-out" style={{ opacity: live ? 1 : 0 }}>
            <Suspense fallback={null}>
              <Experience startTier={tier} onReady={() => setLive(true)} />
            </Suspense>
          </div>
        )}
        {/* soft legibility gradient for the hero copy */}
        <div className="absolute inset-0 bg-[linear-gradient(90deg,rgba(6,12,18,0.42)_0%,rgba(6,12,18,0.18)_38%,transparent_62%)] max-md:bg-[linear-gradient(180deg,rgba(6,12,18,0.42)_0%,rgba(6,12,18,0.12)_45%,transparent_70%)]" />
        <div className="absolute inset-x-0 bottom-0 h-40 bg-gradient-to-t from-black/25 to-transparent" />
      </div>
      <div ref={veilRef} className="scene-veil" aria-hidden />
    </>
  );
});
