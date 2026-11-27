// Compress source photos into /public/images (WebP).
// Usage: node scripts/optimize-images.mjs <sourceDir>
// Expects files named like the targets: team.jpg, clinic-interior.jpg, service-*.jpg
import sharp from 'sharp';
import { readdirSync, mkdirSync } from 'node:fs';
import { join, parse } from 'node:path';
import { fileURLToPath } from 'node:url';

const src = process.argv[2];
if (!src) throw new Error('Pass a source directory');
const out = fileURLToPath(new URL('../public/images/', import.meta.url));
mkdirSync(out, { recursive: true });

/** size presets per file name */
const presets = {
  team: { width: 1600, height: 1200 },
  'clinic-interior': { width: 900, height: 1600, extract: { left: 0, top: 0, width: 880, height: 2340 } },
  default: { width: 840, height: 630 },
};

for (const f of readdirSync(src).filter((f) => /\.(jpe?g|png|webp|avif)$/i.test(f))) {
  const name = parse(f).name;
  const p = presets[name] ?? presets.default;
  let img = sharp(join(src, f));
  if (p.extract) img = img.extract(p.extract);
  await img
    .resize(p.width, p.height, { fit: 'cover', position: sharp.strategy.attention })
    .modulate({ saturation: 0.96 })
    .webp({ quality: 78, smartSubsample: true })
    .toFile(join(out, `${name}.webp`));
  console.log('✓', name);
}
