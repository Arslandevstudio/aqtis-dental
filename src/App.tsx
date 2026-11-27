import { useCallback, useEffect, useLayoutEffect, useRef, useState } from 'react';
import { ScrollTrigger } from 'gsap/ScrollTrigger';
import { SmoothScroll, useSmoothScroll } from './scroll/SmoothScroll';
import { setupChoreography } from './scroll/choreography';
import { SceneLayer } from './components/SceneLayer';
import { Preloader } from './components/Preloader';
import { Nav } from './components/Nav';
import { Cursor } from './components/Cursor';
import { Hero } from './sections/Hero';
import { Services } from './sections/Services';
import { Team } from './sections/Team';
import { Pricing } from './sections/Pricing';
import { Contact } from './sections/Contact';
import { Footer } from './sections/Footer';
import { useI18n } from './i18n/I18nProvider';

function Page() {
  const { reduced, lenis } = useSmoothScroll();
  const { lang } = useI18n();
  const veil = useRef<HTMLDivElement>(null);
  const [progress, setProgress] = useState(0.05);
  const [ready, setReady] = useState(false);
  const [entered, setEntered] = useState(false);

  const onReady = useCallback(() => setReady(true), []);
  const onDone = useCallback(() => setEntered(true), []);

  // lock scrolling while the preloader is up
  useEffect(() => {
    if (entered) {
      lenis?.start();
      document.documentElement.style.overflow = '';
    } else {
      lenis?.stop();
      document.documentElement.style.overflow = 'hidden';
    }
  }, [entered, lenis]);

  useLayoutEffect(() => {
    const hero = document.getElementById('top');
    const footer = document.getElementById('footer');
    if (!hero || !footer) return;
    return setupChoreography({ hero, footer, veil: veil.current, reduced });
  }, [reduced]);

  // re-measure triggers after language switch (text lengths change) and when fonts land
  useEffect(() => {
    const id = requestAnimationFrame(() => ScrollTrigger.refresh());
    return () => cancelAnimationFrame(id);
  }, [lang]);
  useEffect(() => {
    document.fonts?.ready.then(() => ScrollTrigger.refresh());
  }, []);

  return (
    <>
      <SceneLayer ref={veil} onProgress={setProgress} onReady={onReady} />
      <Nav />
      <main id="main" className="relative z-10">
        <Hero play={entered} />
        <div className="relative">
          <div aria-hidden className="pointer-events-none absolute inset-0 bg-[linear-gradient(180deg,rgba(14,18,22,0)_0,rgba(14,18,22,0.3)_40vh,rgba(14,18,22,0.34)_calc(100%-40vh),rgba(14,18,22,0)_100%)]" />
          <Services />
          <Team />
          <Pricing />
          <Contact />
        </div>
      </main>
      <div className="relative z-10">
        <Footer />
      </div>
      <Cursor />
      <Preloader progress={progress} ready={ready} onDone={onDone} />
    </>
  );
}

export default function App() {
  return (
    <SmoothScroll>
      <Page />
    </SmoothScroll>
  );
}
