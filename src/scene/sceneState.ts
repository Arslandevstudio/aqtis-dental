/**
 * Mutable scene state shared between the DOM (GSAP scroll timeline, mouse) and the
 * WebGL scene (read every frame inside useFrame). No React re-renders involved.
 */
export const sceneState = {
  // —— driven by the scroll choreography (0 = hero pose) ——
  /** extra rotation around Y, radians */
  spin: 0,
  /** tilt around X / Z, radians */
  tiltX: 0,
  tiltZ: 0,
  /** vertical lift of the tooth, world units */
  lift: 0,
  /** multiplier of the tooth scale */
  scale: 1,
  /** camera dolly back, world units */
  dolly: 0,
  /** camera pitch up towards the sky, radians */
  pitch: 0,
  /** 0..1 — how much the DOM veil blurs/whitens the scene */
  veil: 0,

  // —— inputs ——
  /** normalised pointer, -1..1 */
  mouseX: 0,
  mouseY: 0,
  reducedMotion: false,
};

export type SceneState = typeof sceneState;

/** Listeners for the veil value (DOM overlay subscribes to it without React state) */
const veilListeners = new Set<(v: number) => void>();
export function onVeil(fn: (v: number) => void) {
  veilListeners.add(fn);
  return () => {
    veilListeners.delete(fn);
  };
}
export function emitVeil() {
  veilListeners.forEach((fn) => fn(sceneState.veil));
}
