import { useEffect, useMemo, useRef } from 'react';
import { useFrame } from '@react-three/fiber';
import * as THREE from 'three';
import { SUN_DIR } from './Sky';

/** Field footprint (world units) — beyond it the projected panorama takes over */
export const FIELD = { x0: -10, x1: 10, z0: -14, z1: 6 };

function mulberry32(seed: number) {
  return () => {
    seed |= 0;
    seed = (seed + 0x6d2b79f5) | 0;
    let t = Math.imul(seed ^ (seed >>> 15), 1 | seed);
    t = (t + Math.imul(t ^ (t >>> 7), 61 | t)) ^ t;
    return ((t ^ (t >>> 14)) >>> 0) / 4294967296;
  };
}

/** Soft value noise for clumping */
function vnoise(x: number, z: number) {
  const s = Math.sin(x * 1.7 + z * 0.9) * 0.5 + Math.sin(x * 0.63 - z * 1.31 + 1.7) * 0.35 + Math.sin(x * 2.9 + z * 2.3) * 0.15;
  return s * 0.5 + 0.5;
}

/** Edge fade 0..1 so blades shrink and thin out towards the panorama ground */
export function edgeFade(x: number, z: number) {
  const ex = Math.min(x - FIELD.x0, FIELD.x1 - x) / 4;
  const ez = Math.min((z - FIELD.z0) / 8, (FIELD.z1 - z) / 2.5);
  return THREE.MathUtils.clamp(Math.min(ex, ez), 0, 1);
}

function bladeGeometry(count: number) {
  const SEG = 4;
  const base = new THREE.BufferGeometry();
  const pos: number[] = [];
  const idx: number[] = [];
  for (let i = 0; i < SEG; i++) {
    const h = i / SEG;
    const w = 0.5 * (1 - h * 0.85);
    pos.push(-w, h, 0, w, h, 0);
  }
  pos.push(0, 1, 0); // tip
  for (let i = 0; i < SEG - 1; i++) {
    const a = i * 2;
    idx.push(a, a + 1, a + 2, a + 1, a + 3, a + 2);
  }
  const last = (SEG - 1) * 2;
  idx.push(last, last + 1, SEG * 2);
  base.setAttribute('position', new THREE.Float32BufferAttribute(pos, 3));
  base.setIndex(idx);

  const geo = new THREE.InstancedBufferGeometry();
  geo.index = base.index;
  geo.attributes.position = base.attributes.position;

  const rnd = mulberry32(7);
  const offset = new Float32Array(count * 3);
  const scale = new Float32Array(count * 2);
  const rand = new Float32Array(count);
  let n = 0;
  let guard = 0;
  while (n < count && guard < count * 8) {
    guard++;
    const x = THREE.MathUtils.lerp(FIELD.x0, FIELD.x1, rnd());
    const z = THREE.MathUtils.lerp(FIELD.z0, FIELD.z1, rnd());
    const fade = edgeFade(x, z);
    const clump = vnoise(x * 0.9, z * 0.9);
    if (rnd() > fade * (0.55 + clump * 0.6)) continue;
    // keep the very centre a bit clearer so the roots read
    const dc = Math.hypot(x, z);
    if (dc < 0.32 && rnd() < 0.7) continue;
    offset[n * 3] = x;
    offset[n * 3 + 1] = z;
    offset[n * 3 + 2] = rnd() * Math.PI * 2;
    const tall = 0.22 + rnd() * 0.26 + clump * 0.16;
    scale[n * 2] = tall * (0.35 + 0.65 * fade);
    scale[n * 2 + 1] = 0.02 + rnd() * 0.02;
    rand[n] = rnd();
    n++;
  }
  geo.instanceCount = n;
  geo.setAttribute('aOffset', new THREE.InstancedBufferAttribute(offset, 3));
  geo.setAttribute('aScale', new THREE.InstancedBufferAttribute(scale, 2));
  geo.setAttribute('aRand', new THREE.InstancedBufferAttribute(rand, 1));
  geo.boundingSphere = new THREE.Sphere(new THREE.Vector3(0, 0, 0), 14);
  return geo;
}

const vertex = /* glsl */ `
  uniform float uTime;
  uniform float uShadow;
  attribute vec3 aOffset;
  attribute vec2 aScale;
  attribute float aRand;
  varying float vH;
  varying float vRand;
  varying float vAO;
  varying vec3 vWorld;
  #include <fog_pars_vertex>

  void main() {
    vec3 p = position;
    float h = p.y;
    p.x *= aScale.y;
    p.y *= aScale.x;
    float lean = (aRand - 0.5) * 0.7 + 0.12;
    p.z += lean * h * h * aScale.x;
    float c = cos(aOffset.z), s = sin(aOffset.z);
    p.xz = mat2(c, -s, s, c) * p.xz;
    vec3 world = vec3(aOffset.x, 0.0, aOffset.y) + p;

    float w = sin(uTime * 1.25 + world.x * 0.45 + world.z * 0.25) * 0.55
            + sin(uTime * 2.3 + world.x * 1.4 - world.z * 0.9 + aRand * 6.2831) * 0.22;
    float gust = smoothstep(0.35, 1.0, sin(uTime * 0.37 + world.x * 0.07 - world.z * 0.05) * 0.5 + 0.5);
    float bend = (w * 0.11 + gust * 0.12) * h * h * aScale.x;
    world.x += bend;
    world.z += bend * 0.45;
    world.y -= abs(bend) * 0.35 * h;

    vH = h;
    vRand = aRand;
    vWorld = world;
    float d = length(world.xz);
    vAO = mix(1.0 - 0.55 * uShadow, 1.0, smoothstep(0.25, 1.6, d));

    vec4 mvPosition = viewMatrix * vec4(world, 1.0);
    gl_Position = projectionMatrix * mvPosition;
    #include <fog_vertex>
  }
`;

const fragment = /* glsl */ `
  uniform vec3 uBase;
  uniform vec3 uMid;
  uniform vec3 uTip;
  uniform vec3 uDry;
  uniform vec3 uSun;
  uniform vec3 uFar;
  uniform vec3 uPatch;
  varying float vH;
  varying float vRand;
  varying float vAO;
  varying vec3 vWorld;
  #include <fog_pars_fragment>

  void main() {
    vec3 col = mix(uBase, uMid, smoothstep(0.0, 0.5, vH));
    col = mix(col, uTip, smoothstep(0.4, 1.0, vH));
    col = mix(col, uDry, step(0.9, vRand) * 0.55 * vH);
    col *= 0.78 + 0.42 * vRand;
    vec3 V = normalize(cameraPosition - vWorld);
    float trans = pow(max(dot(-V, uSun), 0.0), 2.5);
    col += uTip * trans * 0.45 * vH;
    float spec = pow(max(dot(V, reflect(-uSun, vec3(0.0, 1.0, 0.0))), 0.0), 8.0);
    col += vec3(0.9, 1.0, 0.8) * spec * 0.06 * vH;
    // large-scale colour patches like a real meadow
    float pmix = sin(vWorld.x * 0.55 + sin(vWorld.z * 0.4) * 1.5) * sin(vWorld.z * 0.47 + 1.3) * 0.5 + 0.5;
    col = mix(col, col * (uPatch / uMid), pmix * 0.35);
    col *= vAO * mix(0.45, 1.0, smoothstep(0.0, 0.6, vH));
    // aerial perspective: far blades melt into the photo ground
    float far = smoothstep(4.0, 15.0, distance(cameraPosition.xz, vWorld.xz));
    col = mix(col, uFar, far * 0.85);
    gl_FragColor = vec4(col, 1.0);
    #include <tonemapping_fragment>
    #include <colorspace_fragment>
    #include <fog_fragment>
  }
`;

type Props = { count: number };

export function Grass({ count }: Props) {
  const geometry = useMemo(() => bladeGeometry(count), [count]);
  const material = useMemo(
    () =>
      new THREE.ShaderMaterial({
        vertexShader: vertex,
        fragmentShader: fragment,
        side: THREE.DoubleSide,
        fog: true,
        uniforms: {
          ...THREE.UniformsLib.fog,
          uTime: { value: 0 },
          uShadow: { value: 1 },
          uBase: { value: new THREE.Color('#1a320c') },
          uMid: { value: new THREE.Color('#467d22') },
          uTip: { value: new THREE.Color('#9cc94a') },
          uFar: { value: new THREE.Color('#86a94a') },
          uPatch: { value: new THREE.Color('#5f8f2a') },
          uDry: { value: new THREE.Color('#d7c86a') },
          uSun: { value: SUN_DIR.clone() },
        },
      }),
    [],
  );
  const ref = useRef<THREE.Mesh>(null);
  useEffect(() => () => geometry.dispose(), [geometry]);
  useEffect(() => () => material.dispose(), [material]);

  useFrame((state) => {
    material.uniforms.uTime.value = state.clock.elapsedTime;
  });

  return <mesh ref={ref} geometry={geometry} material={material} frustumCulled={false} />;
}

export { mulberry32, vnoise };
