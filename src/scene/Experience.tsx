import { Suspense, useEffect, useLayoutEffect, useRef, useState } from 'react';
import { Canvas, useFrame, useThree } from '@react-three/fiber';
import { OrbitControls, PerformanceMonitor } from '@react-three/drei';
import * as THREE from 'three';
import { Tooth } from './Tooth';
import { Grass } from './Grass';
import { Flowers } from './Flowers';
import { Lighting, Panorama } from './Sky';
import { CameraRig, ToothShadow } from './Rig';
import { Effects } from './Effects';
import { TIERS, initialTier, staticSettings, type Tier } from './quality';
import { onVeil, sceneState } from './sceneState';

const params = typeof window !== 'undefined' ? new URLSearchParams(window.location.search) : new URLSearchParams();
export const STUDIO = params.has('studio');
const CLAY = params.get('studio') === 'clay';
const YAW = Number(params.get('yaw') || 0);
const CAPTURE = params.get('capture');

/** Stops continuous rendering while the scene is fully hidden behind the frosted veil */
function FrameGate() {
  const setFrameloop = useThree((s) => s.setFrameloop);
  const invalidate = useThree((s) => s.invalidate);
  const mode = useRef<'always' | 'demand'>('always');
  useEffect(
    () =>
      onVeil((v) => {
        if (v > 0.995) {
          if (mode.current !== 'demand') {
            mode.current = 'demand';
            setFrameloop('demand');
          }
          invalidate();
        } else if (mode.current !== 'always') {
          mode.current = 'always';
          setFrameloop('always');
        }
      }),
    [setFrameloop, invalidate],
  );
  return null;
}

/** Dev helper: ?capture=name.png saves a frame via the Vite dev endpoint */
function Capture({ name }: { name: string }) {
  const gl = useThree((s) => s.gl);
  const frames = useRef(0);
  const done = useRef(false);
  useFrame(() => {
    frames.current++;
    if (done.current || frames.current < 240) return;
    done.current = true;
    // preserveDrawingBuffer is on in capture mode, so read after this frame has been drawn
    setTimeout(() => {
      const data = gl.domElement.toDataURL('image/png');
      fetch('/__capture', { method: 'POST', body: JSON.stringify({ name, data }) }).then(() => console.info('[capture] saved', name));
    }, 50);
  });
  return null;
}

/** Fires once the suspended scene has committed and rendered a couple of frames (shaders compiled) */
function ReadySignal({ onReady }: { onReady?: () => void }) {
  const frames = useRef(0);
  const fired = useRef(false);
  useFrame(() => {
    if (fired.current) return;
    if (++frames.current >= 3) {
      fired.current = true;
      onReady?.();
    }
  });
  return null;
}

/**
 * Compiles every material with KHR_parallel_shader_compile before the first frame,
 * so the heavy glass shader never freezes the main thread.
 */
function Warmup({ backside }: { backside: boolean }) {
  const gl = useThree((s) => s.gl);
  const scene = useThree((s) => s.scene);
  const camera = useThree((s) => s.camera);
  const setFrameloop = useThree((s) => s.setFrameloop);
  useLayoutEffect(() => {
    let alive = true;
    setFrameloop('never');
    // Program variants depend on the render target (tone mapping / output colour space)
    // and on material.side, so compile every combination the first frames will need:
    // screen, offscreen (composer + transmission buffer) and the glass backside pass.
    const rt = new THREE.WebGLRenderTarget(4, 4, { type: THREE.HalfFloatType });
    const prev = gl.getRenderTarget();
    const jobs: Promise<unknown>[] = [];
    const compileTo = (target: THREE.WebGLRenderTarget | null) => {
      gl.setRenderTarget(target);
      jobs.push(gl.compileAsync(scene, camera));
    };
    compileTo(null);
    compileTo(rt);
    const glass = scene.getObjectByName('tooth-glass') as THREE.Mesh | undefined;
    const mat = glass?.material as THREE.Material | undefined;
    if (backside && glass && mat) {
      const side = mat.side;
      mat.side = THREE.BackSide;
      compileTo(rt);
      mat.side = side;
    }
    gl.setRenderTarget(prev);
    Promise.all(jobs)
      .catch(() => {})
      .then(() => {
        rt.dispose();
        if (alive) setFrameloop('always');
      });
    return () => {
      alive = false;
    };
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, []);
  return null;
}

function Scene({ tier, samples, backside, hiRes }: { tier: Tier; samples: number; backside: boolean; hiRes: boolean }) {
  const q = TIERS[tier];
  return (
    <>
      <Panorama hiRes={hiRes} />
      <Lighting />
      <Grass count={q.grass} />
      <Flowers count={q.flowers} />
      <ToothShadow />
      <Tooth samples={samples} backside={backside} resolution={q.resolution} studio={STUDIO} clay={CLAY} yaw={YAW} />
    </>
  );
}

type Props = { onReady?: () => void; startTier?: Tier };

export default function Experience({ onReady, startTier: start }: Props) {
  const [startTier] = useState<Tier>(() => start ?? initialTier());
  const [tier, setTier] = useState<Tier>(startTier);
  const [fixed] = useState(() => staticSettings(startTier));
  const q = TIERS[tier];

  return (
    <Canvas
      dpr={q.dpr}
      gl={{ antialias: !fixed.post, powerPreference: 'high-performance', stencil: false, alpha: false, preserveDrawingBuffer: !!CAPTURE }}
      camera={{ fov: 32, near: 0.1, far: 500, position: STUDIO ? [0, 1.6, 6] : [0, 1.3, 9.2] }}
      onCreated={({ gl }) => {
        gl.toneMapping = THREE.NeutralToneMapping;
        gl.toneMappingExposure = 1;
      }}
      aria-hidden
    >
      <color attach="background" args={['#a9c8e8']} />
      <PerformanceMonitor
        flipflops={2}
        onDecline={() => setTier((t) => (t > 0 ? ((t - 1) as Tier) : t))}
        onFallback={() => setTier(0)}
      />
      <Suspense fallback={null}>
        <Scene tier={tier} samples={fixed.samples} backside={fixed.backside} hiRes={fixed.hiRes} />
        {fixed.post && <Effects msaa={fixed.msaa} />}
        <Warmup backside={fixed.backside} />
        <ReadySignal onReady={onReady} />
      </Suspense>
      {STUDIO ? <OrbitControls target={[0, 1.2, 0]} enableDamping makeDefault /> : <CameraRig />}
      {!STUDIO && <FrameGate />}
      {CAPTURE && <Capture name={CAPTURE} />}
    </Canvas>
  );
}

export { sceneState };
