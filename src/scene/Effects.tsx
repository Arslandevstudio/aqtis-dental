import { Bloom, EffectComposer, Noise, ToneMapping, Vignette } from '@react-three/postprocessing';
import { BlendFunction, ToneMappingMode } from 'postprocessing';

/** Restrained post: bloom only on hot glass highlights, soft vignette, film grain */
export function Effects({ msaa }: { msaa: number }) {
  return (
    <EffectComposer multisampling={msaa} enableNormalPass={false}>
      <Bloom mipmapBlur intensity={0.45} luminanceThreshold={0.92} luminanceSmoothing={0.15} radius={0.7} />
      <ToneMapping mode={ToneMappingMode.NEUTRAL} />
      <Vignette offset={0.32} darkness={0.42} />
      <Noise premultiply blendFunction={BlendFunction.SOFT_LIGHT} opacity={0.05} />
    </EffectComposer>
  );
}
