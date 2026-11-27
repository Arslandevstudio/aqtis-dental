import { useMemo, useRef } from 'react';
import { useFrame, useThree } from '@react-three/fiber';
import * as THREE from 'three';
import { sceneState } from './sceneState';

/** Soft contact shadow blob under the tooth (cheaper than a depth pass over 40k blades) */
export function ToothShadow() {
  const mat = useMemo(
    () =>
      new THREE.ShaderMaterial({
        transparent: true,
        depthWrite: false,
        uniforms: { uOpacity: { value: 0.55 } },
        vertexShader: /* glsl */ `varying vec2 vUv; void main(){ vUv = uv; gl_Position = projectionMatrix * modelViewMatrix * vec4(position,1.0); }`,
        fragmentShader: /* glsl */ `
          uniform float uOpacity; varying vec2 vUv;
          void main(){
            float d = length(vUv - 0.5) * 2.0;
            float a = smoothstep(1.0, 0.0, d);
            a = a * a * (0.6 + 0.4 * smoothstep(0.6, 0.0, d));
            gl_FragColor = vec4(0.03, 0.06, 0.02, a * uOpacity);
          }`,
      }),
    [],
  );
  useFrame(() => {
    // fade the shadow as the tooth lifts off the ground
    mat.uniforms.uOpacity.value = 0.6 * THREE.MathUtils.clamp(1 - sceneState.lift / 2.5, 0, 1);
  });
  return (
    <mesh rotation-x={-Math.PI / 2} position={[0.05, 0.012, 0.05]} material={mat} renderOrder={1}>
      <planeGeometry args={[3.4, 2.8]} />
    </mesh>
  );
}

// camera slightly above the crown so the occlusal cusps read from the top
const BASE_POS = new THREE.Vector3(0, 1.75, 6.4);
const BASE_TARGET = new THREE.Vector3(0, 1.8, 0);

/**
 * Camera: base framing + scroll dolly/pitch + mouse parallax + responsive lens shift
 * (tooth sits right of centre on wide screens, lower-centre on portrait screens).
 */
export function CameraRig({ studio }: { studio?: boolean }) {
  const camera = useThree((s) => s.camera) as THREE.PerspectiveCamera;
  const size = useThree((s) => s.size);
  const look = useRef(BASE_TARGET.clone());
  const pos = useRef(BASE_POS.clone());
  const lastShift = useRef('');

  useFrame((_, dt) => {
    if (studio) return;
    const s = sceneState;
    const aspect = size.width / size.height;
    const wide = aspect > 1.05;

    // lens shift via view offset (keeps perspective centred on the tooth)
    const shiftX = wide ? -size.width * THREE.MathUtils.clamp(0.1 + (aspect - 1.05) * 0.17, 0.08, 0.2) : 0;
    const shiftY = wide ? 0 : -size.height * 0.13;
    // portrait: widen the lens instead of dollying back (keeps the 3D grass in the foreground)
    const fov = wide ? 32 : THREE.MathUtils.clamp(32 + (1.05 - aspect) * 24, 32, 46);
    const key = `${size.width}x${size.height}:${shiftX.toFixed(1)}:${shiftY.toFixed(1)}`;
    if (key !== lastShift.current) {
      camera.fov = fov;
      camera.setViewOffset(size.width, size.height, shiftX, shiftY, size.width, size.height);
      lastShift.current = key;
    }

    // portrait screens: step back so the whole tooth fits
    const fit = wide ? 0 : THREE.MathUtils.clamp((1.05 - aspect) * 1.2, 0, 0.8);
    const px = s.reducedMotion ? 0 : s.mouseX;
    const py = s.reducedMotion ? 0 : s.mouseY;

    const tx = BASE_POS.x + px * 0.45;
    const ty = BASE_POS.y + py * 0.18 + s.dolly * 0.12;
    const tz = BASE_POS.z + fit + s.dolly;
    pos.current.set(
      THREE.MathUtils.damp(pos.current.x, tx, 3, dt),
      THREE.MathUtils.damp(pos.current.y, ty, 3, dt),
      THREE.MathUtils.damp(pos.current.z, tz, 3, dt),
    );
    camera.position.copy(pos.current);

    const lx = BASE_TARGET.x + px * 0.12;
    const ly = BASE_TARGET.y + fit * 0.08 + Math.tan(s.pitch) * (tz - BASE_TARGET.z);
    look.current.set(
      THREE.MathUtils.damp(look.current.x, lx, 3, dt),
      THREE.MathUtils.damp(look.current.y, ly, 3, dt),
      0,
    );
    camera.lookAt(look.current);
  });

  return null;
}
