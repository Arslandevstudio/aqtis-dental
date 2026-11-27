import { useMemo, useRef } from 'react';
import { useFrame } from '@react-three/fiber';
import { MeshTransmissionMaterial, useFBO, useGLTF } from '@react-three/drei';
import * as THREE from 'three';
import { sceneState } from './sceneState';

import { TOOTH_URL } from './assets';
export { TOOTH_URL };
/** Final height of the tooth in world units (any tooth.glb is normalised to this) */
export const TOOTH_HEIGHT = 2.3;
const THICKNESS = 1.9;
const BACK_THICKNESS = 0.35;
/** Root-tip height relative to the ground: negative = hovering (tips at the grass tops, so they stay visible) */
const SINK = -0.3;
/** Hero yaw (~25°) and a slight forward tilt so the cusps face the raised camera */
const YAW0 = -0.44;
const TILT0 = 0.2;

/**
 * Takes the first mesh of any tooth.glb, centres it and scales it to TOOTH_HEIGHT,
 * so a replacement model "just works".
 */
function useToothGeometry() {
  const { scene } = useGLTF(TOOTH_URL);
  return useMemo(() => {
    const geos: THREE.BufferGeometry[] = [];
    scene.updateMatrixWorld(true);
    scene.traverse((o) => {
      const m = o as THREE.Mesh;
      if (m.isMesh) {
        const src = m.geometry;
        // copy to plain float attributes (handles quantized / interleaved glTF data)
        const g = new THREE.BufferGeometry();
        for (const name of ['position', 'normal'] as const) {
          const a = src.getAttribute(name);
          if (!a) continue;
          const arr = new Float32Array(a.count * 3);
          for (let i = 0; i < a.count; i++) {
            arr[i * 3] = a.getX(i);
            arr[i * 3 + 1] = a.getY(i);
            arr[i * 3 + 2] = a.getZ(i);
          }
          g.setAttribute(name, new THREE.BufferAttribute(arr, 3));
        }
        if (src.index) g.setIndex(src.index.clone());
        g.applyMatrix4(m.matrixWorld);
        if (g.attributes.normal) g.attributes.normal.needsUpdate = true;
        geos.push(g);
      }
    });
    const g = geos[0] ?? new THREE.IcosahedronGeometry(1, 6);
    if (!g.attributes.normal) g.computeVertexNormals();
    g.computeBoundingBox();
    const box = g.boundingBox!;
    const size = new THREE.Vector3();
    const center = new THREE.Vector3();
    box.getSize(size);
    box.getCenter(center);
    g.translate(-center.x, -center.y, -center.z);
    const s = TOOTH_HEIGHT / size.y;
    g.scale(s, s, s);
    g.computeBoundingSphere();
    return g;
  }, [scene]);
}

type Props = {
  samples: number;
  resolution: number;
  /** extra pass that refracts the glass's own back faces (richer, but costly on integrated GPUs) */
  backside: boolean;
  studio?: boolean;
  clay?: boolean;
  yaw?: number;
};

export function Tooth({ samples, resolution, backside, studio, clay, yaw = 0 }: Props) {
  const geometry = useToothGeometry();
  const pose = useRef<THREE.Group>(null);
  const t0 = useRef(Math.random() * 10);
  const mesh = useRef<THREE.Mesh>(null);
  // Own transmission buffers. drei's built-in pass hides the glass with an always-discard
  // shader that takes seconds to compile on D3D/ANGLE; toggling visibility is equivalent.
  const fboMain = useFBO(resolution, resolution);
  const fboBack = useFBO(Math.round(resolution / 2), Math.round(resolution / 2));

  useFrame((state) => {
    const m = mesh.current;
    const mat = m?.material as (THREE.MeshPhysicalMaterial & { buffer: THREE.Texture | null }) | undefined;
    if (!m || !mat || clay || !('buffer' in mat)) return;
    const gl = state.gl;
    const tone = gl.toneMapping;
    gl.toneMapping = THREE.NoToneMapping;
    if (!backside) {
      m.visible = false;
      gl.setRenderTarget(fboMain);
      gl.render(state.scene, state.camera);
      m.visible = true;
      mat.buffer = fboMain.texture;
      gl.setRenderTarget(null);
      gl.toneMapping = tone;
      return;
    }
    // 1) scene without the glass → backside buffer
    m.visible = false;
    gl.setRenderTarget(fboBack);
    gl.render(state.scene, state.camera);
    m.visible = true;
    // 2) glass back faces refracting that buffer → main buffer
    mat.buffer = fboBack.texture;
    mat.thickness = BACK_THICKNESS;
    mat.side = THREE.BackSide;
    mat.needsUpdate = true;
    gl.setRenderTarget(fboMain);
    gl.render(state.scene, state.camera);
    // 3) restore front faces; the main render refracts the main buffer
    mat.side = THREE.FrontSide;
    mat.needsUpdate = true;
    mat.thickness = THICKNESS;
    mat.buffer = fboMain.texture;
    gl.setRenderTarget(null);
    gl.toneMapping = tone;
  });

  useFrame((state, dt) => {
    const g = pose.current;
    if (!g) return;
    const s = sceneState;
    const t = state.clock.elapsedTime + t0.current;
    const still = s.reducedMotion || studio;
    // idle "breathing": slow float + gentle yaw sway
    const breathe = still ? 0 : Math.sin(t * 0.8) * 0.035;
    const sway = still ? 0 : Math.sin(t * 0.35) * 0.12;
    const baseY = TOOTH_HEIGHT / 2 - SINK;
    g.position.y = THREE.MathUtils.damp(g.position.y, baseY + s.lift + breathe, 6, dt);
    g.rotation.y = THREE.MathUtils.damp(g.rotation.y, YAW0 + yaw + sway + s.spin, 6, dt);
    g.rotation.x = THREE.MathUtils.damp(g.rotation.x, TILT0 + s.tiltX, 6, dt);
    g.rotation.z = THREE.MathUtils.damp(g.rotation.z, -0.05 + s.tiltZ, 6, dt);
    const sc = THREE.MathUtils.damp(g.scale.x, s.scale, 6, dt);
    g.scale.setScalar(sc);
  });

  return (
    <group ref={pose} position={[0, TOOTH_HEIGHT / 2 - SINK, 0]} rotation={[TILT0, YAW0, -0.05]}>
      <mesh ref={mesh} name="tooth-glass" geometry={geometry}>
        {clay ? (
          <meshStandardMaterial color="#eeeae4" roughness={0.55} />
        ) : (
        <MeshTransmissionMaterial
          samples={samples}
          buffer={fboMain.texture}
          resolution={4}
          thickness={THICKNESS}
          roughness={0}
          ior={1.48}
          chromaticAberration={0.14}
          anisotropicBlur={0.035}
          distortion={0.12}
          distortionScale={0.3}
          temporalDistortion={0.03}
          iridescence={0.55}
          iridescenceIOR={1.25}
          iridescenceThicknessRange={[120, 520] as [number, number]}
          clearcoat={1}
          clearcoatRoughness={0}
          specularIntensity={1}
          envMapIntensity={1.6}
          attenuationColor="#eaf6ff"
          attenuationDistance={9}
          color="#ffffff"
        />
        )}
      </mesh>
    </group>
  );
}

useGLTF.preload(TOOTH_URL);
