/** Adaptive quality tiers. PerformanceMonitor steps down at runtime. */
export type Tier = 0 | 1 | 2; // 0 = low (phones), 1 = medium (integrated GPUs), 2 = high

/**
 * Runtime-adjustable knobs (changing these never recompiles shaders):
 * dpr, grass/flower counts, transmission buffer resolution.
 * Fixed at startup (they are shader defines / passes): `samples`, `post`.
 */
export const TIERS = {
  0: { dpr: [1, 1.25] as [number, number], grass: 16000, flowers: 300, resolution: 384 },
  1: { dpr: [1, 1.5] as [number, number], grass: 30000, flowers: 520, resolution: 640 },
  2: { dpr: [1, 2] as [number, number], grass: 48000, flowers: 800, resolution: 1024 },
};

/** Startup-only settings derived from the initial tier */
export function staticSettings(tier: Tier) {
  const q = typeof window !== 'undefined' ? new URLSearchParams(window.location.search).get('backside') : null;
  return {
    backside: q ? q === '1' : tier === 2,
    /** 4K panorama only for strong GPUs (upload cost); the 2K one is pre-blurred anyway */
    hiRes: tier === 2,
    samples: tier === 2 ? 10 : tier === 1 ? 6 : 4,
    post: tier > 0,
    msaa: tier === 2 ? 4 : 0,
  };
}

function gpuName(): string {
  try {
    const c = document.createElement('canvas');
    const gl = (c.getContext('webgl2') || c.getContext('webgl')) as WebGLRenderingContext | null;
    if (!gl) return '';
    const ext = gl.getExtension('WEBGL_debug_renderer_info');
    const name = ext ? String(gl.getParameter(ext.UNMASKED_RENDERER_WEBGL)) : String(gl.getParameter(gl.RENDERER));
    gl.getExtension('WEBGL_lose_context')?.loseContext();
    return name;
  } catch {
    return '';
  }
}

export function initialTier(): Tier {
  if (typeof window === 'undefined') return 1;
  const q = new URLSearchParams(window.location.search).get('tier');
  if (q === '0' || q === '1' || q === '2') return Number(q) as Tier;
  const coarse = window.matchMedia('(pointer: coarse)').matches;
  const small = Math.min(window.innerWidth, window.innerHeight) < 700;
  if (coarse || small) return 0;
  const gpu = gpuName().toLowerCase();
  if (/swiftshader|llvmpipe|software|basic render/.test(gpu)) return 0;
  // integrated graphics: medium tier keeps 60 fps
  if (/intel|uhd|iris|hd graphics|mali|adreno|powervr|vega 3|vega 8|radeon\(tm\) graphics/.test(gpu)) return 1;
  if ((navigator.hardwareConcurrency || 4) <= 4) return 1;
  return 2;
}

export function hasWebGL(): boolean {
  try {
    const c = document.createElement('canvas');
    return !!(c.getContext('webgl2') || c.getContext('webgl'));
  } catch {
    return false;
  }
}
