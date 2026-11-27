/**
 * Asset manifest for the 3D scene + a progress-reporting prefetcher.
 * Prefetching warms the HTTP cache, so when the WebGL scene boots its loaders resolve instantly.
 */
export const TOOTH_URL = '/models/tooth.glb';
export const HDRI_URL = '/hdri/meadow_1k.hdr';
export const PANO_HI = '/hdri/meadow_4k.webp';
export const PANO_LO = '/hdri/meadow_2k.webp';

export function sceneAssets(hiRes: boolean) {
  return [TOOTH_URL, HDRI_URL, hiRes ? PANO_HI : PANO_LO];
}

/** Downloads all urls, reporting combined byte progress 0..1 */
export async function prefetch(urls: string[], onProgress: (p: number) => void) {
  const loaded = new Array(urls.length).fill(0);
  const total = new Array(urls.length).fill(0);
  const report = () => {
    const t = total.reduce((a, b) => a + b, 0);
    const l = loaded.reduce((a, b) => a + b, 0);
    // unknown sizes count as one "slot" each until they finish
    const p = t > 0 ? l / t : 0;
    onProgress(Math.min(1, p));
  };
  await Promise.all(
    urls.map(async (url, i) => {
      try {
        const res = await fetch(url);
        const len = Number(res.headers.get('content-length')) || 0;
        total[i] = len || 1;
        if (!res.body || !len) {
          await res.arrayBuffer();
          loaded[i] = total[i];
          report();
          return;
        }
        const reader = res.body.getReader();
        for (;;) {
          const { done, value } = await reader.read();
          if (done) break;
          loaded[i] += value.byteLength;
          report();
        }
      } catch {
        total[i] = 1;
        loaded[i] = 1;
      }
      report();
    }),
  );
  onProgress(1);
}
