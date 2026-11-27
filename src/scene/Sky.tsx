import { useEffect, useMemo } from 'react';
import { useThree } from '@react-three/fiber';
import { Environment, Lightformer, useTexture } from '@react-three/drei';
import { GroundedSkybox } from 'three/examples/jsm/objects/GroundedSkybox.js';
import * as THREE from 'three';

/** Panorama yaw (radians): frames the hills + tree behind the tooth */
const qp = typeof window !== 'undefined' ? new URLSearchParams(window.location.search) : null;
export const SKY_ROTATION = qp?.get('rot') ? Number(qp.get('rot')) : 1.22;
/** Direction towards the sun (after rotation) — used by grass translucency & key light */
export const SUN_DIR = new THREE.Vector3(0.8, 0.34, -0.5).normalize();

import { HDRI_URL, PANO_HI, PANO_LO } from './assets';

/** Ground-projected photo panorama: real meadow, hills and sky around the scene */
export function Panorama({ hiRes }: { hiRes: boolean }) {
  const map = useTexture(hiRes ? PANO_HI : PANO_LO);
  const scene = useThree((s) => s.scene);

  const sky = useMemo(() => {
    map.mapping = THREE.EquirectangularReflectionMapping;
    map.colorSpace = THREE.SRGBColorSpace;
    map.anisotropy = 8;
    // height = capture height of the panorama camera (in world units), radius = world size
    const s = new GroundedSkybox(map, 3.2, 120, 64);
    s.position.y = 3.2 - 0.002;
    s.rotation.y = SKY_ROTATION;
    const mat = s.material as THREE.MeshBasicMaterial;
    mat.toneMapped = false;
    mat.fog = false;
    return s;
  }, [map]);

  useEffect(() => {
    scene.add(sky);
    return () => {
      scene.remove(sky);
      sky.geometry.dispose();
    };
  }, [scene, sky]);

  return null;
}

/** Image-based lighting from the matching HDR + soft studio strips for glassy highlights */
export function Lighting() {
  return (
    <>
      <Environment files={HDRI_URL} environmentRotation={[0, SKY_ROTATION, 0]} environmentIntensity={1} resolution={256}>
        {/* long softbox strips → elegant streak highlights on the glass */}
        <Lightformer form="rect" intensity={3.2} color="#ffffff" position={[-4, 3, 3]} rotation-y={Math.PI / 3} scale={[1.2, 9, 1]} />
        <Lightformer form="rect" intensity={1.6} color="#e9f3ff" position={[5, 2.5, -1]} rotation-y={-Math.PI / 2.2} scale={[0.6, 8, 1]} />
        <Lightformer form="circle" intensity={5} color="#fffaf0" position={[0, 8, 2]} scale={2.2} />
        <Lightformer form="ring" intensity={0.8} color="#cfe7ff" position={[2, 1, 6]} scale={3} />
      </Environment>
      <hemisphereLight args={['#dcecff', '#4d7a2a', 0.9]} />
      <directionalLight position={[30, 22, -14]} intensity={2.4} color="#fff3df" />
    </>
  );
}

