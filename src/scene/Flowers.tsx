import { useEffect, useLayoutEffect, useMemo, useRef } from 'react';
import { useFrame } from '@react-three/fiber';
import * as THREE from 'three';
import { FIELD, edgeFade, mulberry32 } from './Grass';

/** Five-petal flower head with a warm centre (vertex colours) */
function flowerGeometry() {
  const shape = new THREE.Shape();
  const N = 64;
  for (let i = 0; i <= N; i++) {
    const a = (i / N) * Math.PI * 2;
    const r = 0.55 + 0.45 * Math.pow(Math.abs(Math.cos(a * 2.5)), 0.8);
    const x = Math.cos(a) * r;
    const y = Math.sin(a) * r;
    if (i === 0) shape.moveTo(x, y);
    else shape.lineTo(x, y);
  }
  const g = new THREE.ShapeGeometry(shape, 12);
  g.rotateX(-Math.PI / 2); // lie flat, facing up
  const pos = g.attributes.position;
  const colors = new Float32Array(pos.count * 3);
  for (let i = 0; i < pos.count; i++) {
    const r = Math.hypot(pos.getX(i), pos.getZ(i));
    const t = THREE.MathUtils.smoothstep(r, 0.12, 0.38);
    // centre orange-brown → petal white (multiplied by instance colour)
    colors[i * 3] = THREE.MathUtils.lerp(1.0, 1, t);
    colors[i * 3 + 1] = THREE.MathUtils.lerp(0.52, 1, t);
    colors[i * 3 + 2] = THREE.MathUtils.lerp(0.08, 1, t);
    // slight cup shape
    pos.setY(i, r * r * 0.25);
  }
  g.setAttribute('color', new THREE.BufferAttribute(colors, 3));
  g.computeVertexNormals();
  return g;
}

export function Flowers({ count }: { count: number }) {
  const geometry = useMemo(flowerGeometry, []);
  const uniforms = useMemo(() => ({ uTime: { value: 0 } }), []);
  const material = useMemo(() => {
    const m = new THREE.MeshStandardMaterial({
      vertexColors: true,
      roughness: 0.55,
      side: THREE.DoubleSide,
      emissive: new THREE.Color('#5a4800'),
      emissiveIntensity: 0.5,
    });
    m.onBeforeCompile = (shader) => {
      shader.uniforms.uTime = uniforms.uTime;
      shader.vertexShader = 'uniform float uTime;\n' + shader.vertexShader.replace(
        '#include <project_vertex>',
        /* glsl */ `
        vec4 mvPosition = vec4(transformed, 1.0);
        #ifdef USE_INSTANCING
          mvPosition = instanceMatrix * mvPosition;
          vec3 ip = vec3(instanceMatrix[3][0], instanceMatrix[3][1], instanceMatrix[3][2]);
          float w = sin(uTime * 1.25 + ip.x * 0.45 + ip.z * 0.25) * 0.55
                  + sin(uTime * 2.3 + ip.x * 1.4 - ip.z * 0.9) * 0.22;
          float gust = smoothstep(0.35, 1.0, sin(uTime * 0.37 + ip.x * 0.07 - ip.z * 0.05) * 0.5 + 0.5);
          float bend = (w * 0.11 + gust * 0.12) * ip.y;
          mvPosition.x += bend;
          mvPosition.z += bend * 0.45;
        #endif
        mvPosition = modelViewMatrix * mvPosition;
        gl_Position = projectionMatrix * mvPosition;
        `,
      );
    };
    return m;
  }, [uniforms]);

  const ref = useRef<THREE.InstancedMesh>(null);

  useLayoutEffect(() => {
    const mesh = ref.current;
    if (!mesh) return;
    const rnd = mulberry32(42);
    const m = new THREE.Matrix4();
    const q = new THREE.Quaternion();
    const e = new THREE.Euler();
    const yellow = new THREE.Color('#ffe23a');
    const deep = new THREE.Color('#ffd400');
    const white = new THREE.Color('#fbfbf4');
    let n = 0;
    let guard = 0;
    while (n < count && guard < count * 20) {
      guard++;
      // denser ring around the tooth, then scattered
      const near = rnd() < 0.45;
      let x: number, z: number;
      if (near) {
        const a = rnd() * Math.PI * 2;
        const r = 0.55 + Math.pow(rnd(), 0.8) * 3.2;
        x = Math.cos(a) * r;
        z = Math.sin(a) * r * 0.8;
      } else {
        x = THREE.MathUtils.lerp(FIELD.x0, FIELD.x1, rnd());
        z = THREE.MathUtils.lerp(FIELD.z0, FIELD.z1, rnd());
      }
      const fade = edgeFade(x, z);
      if (rnd() > fade) continue;
      const s = (0.05 + rnd() * 0.045) * (0.6 + 0.4 * fade);
      const y = (0.16 + rnd() * 0.24) * (0.4 + 0.6 * fade);
      e.set(-0.25 + rnd() * 0.5, rnd() * Math.PI * 2, -0.25 + rnd() * 0.5);
      q.setFromEuler(e);
      m.compose(new THREE.Vector3(x, y, z), q, new THREE.Vector3(s, s, s));
      mesh.setMatrixAt(n, m);
      const c = rnd() < 0.78 ? (rnd() < 0.5 ? yellow : deep) : white;
      mesh.setColorAt(n, c);
      n++;
    }
    mesh.count = n;
    mesh.instanceMatrix.needsUpdate = true;
    if (mesh.instanceColor) mesh.instanceColor.needsUpdate = true;
  }, [count]);

  useEffect(() => () => geometry.dispose(), [geometry]);

  useFrame((state) => {
    uniforms.uTime.value = state.clock.elapsedTime;
  });

  return <instancedMesh ref={ref} args={[geometry, material, count]} frustumCulled={false} />;
}
