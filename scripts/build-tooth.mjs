// Procedural molar generator → public/models/tooth.glb
//
// Shape: a signed distance field in "tooth units" (total height H = 1, root tips at y = 0,
// cusp tips at y ≈ 1). Crown = convex superellipsoid slab + 4 cusp spheres, cross fissure
// carved with two thin rounded boxes, waist (cervix) ellipsoid, two tapered curved roots.
// Everything is stitched with smooth-min, so there are no seams.
//
// Meshing: marching cubes → vertex weld → Taubin smoothing (evens out MC slivers without
// shrinking) → every vertex projected back onto the exact iso-surface → normals from the
// SDF gradient (analytic, so the glass shows no faceting).
//
// Run:     npm run tooth                 (options: --res 135)
// Preview: npm run tooth -- --preview out.png   (raymarched front / side / ¾-top views, no mesh)
import { writeFileSync, mkdirSync } from 'node:fs';
import { dirname, resolve } from 'node:path';
import { fileURLToPath } from 'node:url';
import iso from 'isosurface';

const __dirname = dirname(fileURLToPath(import.meta.url));
const OUT = resolve(__dirname, '../public/models/tooth.glb');
const arg = (name, def) => {
  const i = process.argv.indexOf(name);
  return i > -1 ? process.argv[i + 1] : def;
};
const RES = Number(arg('--res', 135));
const PREVIEW = arg('--preview', null);

// ---------- SDF helpers ----------
const len2 = (x, y) => Math.sqrt(x * x + y * y);
const len3 = (x, y, z) => Math.sqrt(x * x + y * y + z * z);
const clamp = (v, a, b) => Math.min(b, Math.max(a, v));
const mix = (a, b, t) => a + (b - a) * t;

function smin(a, b, k) {
  const h = clamp(0.5 + (0.5 * (b - a)) / k, 0, 1);
  return mix(b, a, h) - k * h * (1 - h);
}
const smax = (a, b, k) => -smin(-a, -b, k);

function sdSphere(px, py, pz, r) {
  return len3(px, py, pz) - r;
}
// ellipsoid (approximate, iq)
function sdEllipsoid(px, py, pz, rx, ry, rz) {
  const k0 = len3(px / rx, py / ry, pz / rz);
  const k1 = len3(px / (rx * rx), py / (ry * ry), pz / (rz * rz));
  return (k0 * (k0 - 1)) / k1;
}
// rounded box, half extents b, corner radius r (iq, exact)
function sdRoundBox(px, py, pz, bx, by, bz, r) {
  const qx = Math.abs(px) - bx + r, qy = Math.abs(py) - by + r, qz = Math.abs(pz) - bz + r;
  return len3(Math.max(qx, 0), Math.max(qy, 0), Math.max(qz, 0)) + Math.min(Math.max(qx, qy, qz), 0) - r;
}
// cone between a (radius r1) and b (radius r2) with rounded caps (iq, exact)
function sdRoundCone(px, py, pz, a, b, r1, r2) {
  const bax = b[0] - a[0], bay = b[1] - a[1], baz = b[2] - a[2];
  const l2 = bax * bax + bay * bay + baz * baz;
  const rr = r1 - r2;
  const a2 = l2 - rr * rr;
  const il2 = 1 / l2;
  const pax = px - a[0], pay = py - a[1], paz = pz - a[2];
  const y = pax * bax + pay * bay + paz * baz;
  const z = y - l2;
  const xx = pax * l2 - bax * y, xy = pay * l2 - bay * y, xz = paz * l2 - baz * y;
  const x2 = xx * xx + xy * xy + xz * xz;
  const y2 = y * y * l2;
  const z2 = z * z * l2;
  const k = Math.sign(rr) * rr * rr * x2;
  if (Math.sign(z) * a2 * z2 > k) return Math.sqrt(x2 + z2) * il2 - r2;
  if (Math.sign(y) * a2 * y2 < k) return Math.sqrt(x2 + y2) * il2 - r1;
  return (Math.sqrt(x2 * a2 * il2) + y * rr) * il2 - r1;
}

// ---------- proportions (H = 1) ----------
const K = 0.08; // global smooth-union radius

// Crown: top 40 % of the height, 0.75 wide (x), 0.65 deep (z), near-vertical slightly convex walls
const CROWN = { y0: 0.6, y1: 0.92, rx: 0.375, rz: 0.325, n: 3.0, round: 0.08, roundBottom: 0.14, bulge: 0.07 };
// Cusps 2×2: rounded domes peaking at y = 1
const CUSP_R = 0.15;
const CUSPS = [
  [0.178, 1 - CUSP_R, 0.142],
  [-0.178, 1 - CUSP_R, 0.142],
  [0.178, 1 - CUSP_R, -0.142],
  [-0.178, 1 - CUSP_R, -0.142],
];
// Cross fissure: floor ~0.05 below the saddle between cusps
const GROOVE = { y: 0.985, halfDepth: 0.052, halfWidth: 0.024, lenX: 0.25, lenZ: 0.21, round: 0.022, k: 0.03 };
// Cervix (neck): ellipsoid, ~0.6 of the crown width; its underside forms the furcation arch
const NECK = { y: 0.6, rx: 0.228, ry: 0.13, rz: 0.2 };
// Roots: bottom 55 %; base Ø 0.25 → sharp tip, inverted-V, gently bowed (quadratic Bézier)
const ROOT = {
  base: [0.112, 0.56], // [x, y] (mirrored for the second root)
  mid: [0.232, 0.28], // the curve passes through this point at t = 0.5
  tip: [0.245, 0.0],
  r0: 0.125,
  zScale: 1.28, // roots are a bit broader bucco-lingually (z) than mesio-distally
  segs: 28,
};

function buildRoot(sign) {
  const [bx, by] = ROOT.base, [mx, my] = ROOT.mid, [tx, ty] = ROOT.tip;
  const cx = 2 * mx - 0.5 * (bx + tx), cy = 2 * my - 0.5 * (by + ty);
  const pts = [];
  for (let i = 0; i <= ROOT.segs; i++) {
    const t = i / ROOT.segs;
    const u = 1 - t;
    const x = u * u * bx + 2 * u * t * cx + t * t * tx;
    const y = u * u * by + 2 * u * t * cy + t * t * ty;
    pts.push([sign * x, y, 0, Math.max(ROOT.r0 * (1 - t), 0.0015)]);
  }
  return pts;
}
const ROOTS = [buildRoot(1), buildRoot(-1)];

function sdCrown(px, py, pz) {
  // walls bulge ~6 % at mid-height, so the sides are near-vertical but not flat
  const t = clamp((py - (CROWN.y0 + CROWN.y1) / 2) / ((CROWN.y1 - CROWN.y0) / 2), -1, 1);
  const s = 1 - CROWN.bulge * t * t;
  const rx = CROWN.rx * s, rz = CROWN.rz * s;
  const n = CROWN.n;
  const q = Math.pow(Math.pow(Math.abs(px) / rx, n) + Math.pow(Math.abs(pz) / rz, n), 1 / n);
  const dRadial = (q - 1) * Math.min(rx, rz);
  const dVert = Math.abs(py - (CROWN.y0 + CROWN.y1) / 2) - (CROWN.y1 - CROWN.y0) / 2;
  // larger rounding at the bottom so the crown rolls smoothly into the cervix (no curvature seam)
  const h = clamp((py - CROWN.y0) / (CROWN.y1 - CROWN.y0), 0, 1);
  const r = mix(CROWN.roundBottom, CROWN.round, h * h * (3 - 2 * h));
  const ox = Math.max(dRadial + r, 0), oy = Math.max(dVert + r, 0);
  return Math.min(Math.max(dRadial + r, dVert + r), 0) + len2(ox, oy) - r;
}

function sdRoot(R, px, py, pz) {
  const z = pz / ROOT.zScale;
  let d = 1e9;
  for (let i = 0; i < R.length - 1; i++) {
    const a = R[i], b = R[i + 1];
    d = Math.min(d, sdRoundCone(px, py, z, a, b, a[3], b[3]));
  }
  return d; // z-stretch makes this a (slightly conservative) bound, fine for meshing
}

function sdTooth(px, py, pz) {
  // crown body + cusps
  let d = sdCrown(px, py, pz);
  for (const c of CUSPS) d = smin(d, sdSphere(px - c[0], py - c[1], pz - c[2], CUSP_R), K);

  // cross fissure between the cusps
  const gx = sdRoundBox(px, py - GROOVE.y, pz, GROOVE.lenX, GROOVE.halfDepth, GROOVE.halfWidth, GROOVE.round);
  const gz = sdRoundBox(px, py - GROOVE.y, pz, GROOVE.halfWidth, GROOVE.halfDepth, GROOVE.lenZ, GROOVE.round);
  d = smax(d, -Math.min(gx, gz), GROOVE.k);

  // cervix
  d = smin(d, sdEllipsoid(px, py - NECK.y, pz, NECK.rx, NECK.ry, NECK.rz), K);

  // roots
  const roots = Math.min(sdRoot(ROOTS[0], px, py, pz), sdRoot(ROOTS[1], px, py, pz));
  return smin(d, roots, K);
}

const BOUNDS = [[-0.47, -0.05, -0.43], [0.47, 1.06, 0.43]];

// ---------- preview (raymarched silhouettes, for tuning without the browser) ----------
async function preview(file) {
  const { default: sharp } = await import('sharp');
  const S = 360;
  const views = [
    { yaw: 0, pitch: 0, label: 'front' },
    { yaw: Math.PI / 2, pitch: 0, label: 'side' },
    { yaw: -0.44, pitch: 0.42, label: '3/4 top' },
  ];
  const W = S * views.length;
  const img = Buffer.alloc(W * S * 3);
  const L = [0.4, 0.75, 0.55];
  const ll = len3(...L);
  views.forEach((v, vi) => {
    const cy = Math.cos(v.yaw), sy = Math.sin(v.yaw), cp = Math.cos(v.pitch), sp = Math.sin(v.pitch);
    // camera basis: forward looks at the tooth from +z rotated by yaw/pitch
    const fwd = [-sy * cp, -sp, -cy * cp];
    const right = [cy, 0, -sy];
    const up = [right[1] * fwd[2] - right[2] * fwd[1], right[2] * fwd[0] - right[0] * fwd[2], right[0] * fwd[1] - right[1] * fwd[0]];
    const ctr = [0, 0.5, 0];
    for (let j = 0; j < S; j++)
      for (let i = 0; i < S; i++) {
        const u = (i / S - 0.5) * 1.25, w = (0.5 - j / S) * 1.25;
        const o = [ctr[0] + right[0] * u + up[0] * w - fwd[0] * 2, ctr[1] + right[1] * u + up[1] * w - fwd[1] * 2, ctr[2] + right[2] * u + up[2] * w - fwd[2] * 2];
        let t = 0, hit = false;
        for (let s = 0; s < 220 && t < 4; s++) {
          const d = sdTooth(o[0] + fwd[0] * t, o[1] + fwd[1] * t, o[2] + fwd[2] * t);
          if (d < 0.0008) { hit = true; break; }
          t += d * 0.8;
        }
        const k = (j * W + vi * S + i) * 3;
        // ground line at y = 0 for scale
        let c = [236, 240, 236];
        if (hit) {
          const p = [o[0] + fwd[0] * t, o[1] + fwd[1] * t, o[2] + fwd[2] * t];
          const [nx, ny, nz] = grad(p[0], p[1], p[2]);
          const diff = Math.max(0, (nx * L[0] + ny * L[1] + nz * L[2]) / ll);
          const rim = Math.pow(1 - Math.abs(nx * fwd[0] + ny * fwd[1] + nz * fwd[2]), 3);
          const g = 60 + 150 * diff + 60 * rim;
          c = [g * 0.92, g * 0.97, g];
        }
        img[k] = clamp(c[0], 0, 255); img[k + 1] = clamp(c[1], 0, 255); img[k + 2] = clamp(c[2], 0, 255);
      }
  });
  await sharp(img, { raw: { width: W, height: S, channels: 3 } }).png().toFile(file);
  console.log('preview →', file);
}

const E = 1e-4;
function grad(x, y, z) {
  const gx = sdTooth(x + E, y, z) - sdTooth(x - E, y, z);
  const gy = sdTooth(x, y + E, z) - sdTooth(x, y - E, z);
  const gz = sdTooth(x, y, z + E) - sdTooth(x, y, z - E);
  const l = len3(gx, gy, gz) || 1;
  return [gx / l, gy / l, gz / l, l / (2 * E)];
}

// top-surface heights along a few probes (sanity check of the occlusal relief)
function topAt(x, z) {
  let lo = 0.5, hi = 1.2;
  for (let i = 0; i < 40; i++) {
    const m = (lo + hi) / 2;
    if (sdTooth(x, m, z) < 0) lo = m; else hi = m;
  }
  return lo;
}
const probe = {
  cuspTip: topAt(CUSPS[0][0], CUSPS[0][2]),
  saddleX: topAt(CUSPS[0][0], 0.06), // between the two cusps along x (beside the groove)
  grooveX: topAt(CUSPS[0][0], 0),
  centre: topAt(0, 0),
};
console.log('occlusal heights', Object.fromEntries(Object.entries(probe).map(([k, v]) => [k, v.toFixed(3)])));

if (PREVIEW) {
  await preview(resolve(process.cwd(), PREVIEW));
  process.exit(0);
}

// ---------- meshing ----------
const span = BOUNDS[1].map((v, i) => v - BOUNDS[0][i]);
const maxSpan = Math.max(...span);
const dims = span.map((s) => Math.ceil((s / maxSpan) * RES));
console.log(`grid ${dims.join('×')} …`);
let t0 = Date.now();
const mc = iso.marchingCubes(dims, (x, y, z) => sdTooth(x, y, z), BOUNDS);
console.log(`marching cubes: ${mc.positions.length} raw verts, ${mc.cells.length} tris (${Date.now() - t0} ms)`);

// weld (MC emits one vertex per cell edge)
const key = (p) => `${Math.round(p[0] * 1e6)},${Math.round(p[1] * 1e6)},${Math.round(p[2] * 1e6)}`;
const remap = new Map();
let P = [];
const vIdx = mc.positions.map((p) => {
  const k = key(p);
  let i = remap.get(k);
  if (i === undefined) {
    i = P.length;
    P.push(p.slice());
    remap.set(k, i);
  }
  return i;
});
let cells = mc.cells
  .map(([a, b, c]) => [vIdx[a], vIdx[b], vIdx[c]])
  .filter(([a, b, c]) => a !== b && b !== c && a !== c);
// collapse near-duplicate vertices produced at grid corners (tiny slivers)
const nV0 = P.length;
console.log(`welded: ${nV0} verts, ${cells.length} tris`);

// Taubin smoothing (λ|μ) — relaxes the MC triangle pattern without shrinking the shape
const nbrs = Array.from({ length: P.length }, () => new Set());
for (const [a, b, c] of cells) {
  nbrs[a].add(b).add(c);
  nbrs[b].add(a).add(c);
  nbrs[c].add(a).add(b);
}
const nb = nbrs.map((s) => [...s]);
function laplace(P, f) {
  return P.map((p, i) => {
    const n = nb[i];
    if (!n.length) return p;
    let sx = 0, sy = 0, sz = 0;
    for (const j of n) { sx += P[j][0]; sy += P[j][1]; sz += P[j][2]; }
    const m = n.length;
    return [p[0] + f * (sx / m - p[0]), p[1] + f * (sy / m - p[1]), p[2] + f * (sz / m - p[2])];
  });
}
for (let it = 0; it < 10; it++) {
  P = laplace(P, 0.5);
  P = laplace(P, -0.53);
}
// project every vertex onto the exact iso-surface (keeps tips sharp, fissures crisp)
for (const p of P) {
  for (let k = 0; k < 5; k++) {
    const d = sdTooth(p[0], p[1], p[2]);
    if (Math.abs(d) < 1e-6) break;
    const [nx, ny, nz, gl] = grad(p[0], p[1], p[2]);
    const s = d / Math.max(gl, 1e-3);
    p[0] -= nx * s; p[1] -= ny * s; p[2] -= nz * s;
  }
}

// normalise: centre on the bounding box, height = 2 units (the app rescales anyway)
const nV = P.length;
let min = [1e9, 1e9, 1e9], max = [-1e9, -1e9, -1e9];
for (const p of P) for (let i = 0; i < 3; i++) { min[i] = Math.min(min[i], p[i]); max[i] = Math.max(max[i], p[i]); }
const center = min.map((v, i) => (v + max[i]) / 2);
const scale = 2 / (max[1] - min[1]);
console.log(`bbox (H=1 units): w=${(max[0] - min[0]).toFixed(3)} h=${(max[1] - min[1]).toFixed(3)} d=${(max[2] - min[2]).toFixed(3)}`);

const pos = new Float32Array(nV * 3);
const nor = new Float32Array(nV * 3);
for (let i = 0; i < nV; i++) {
  const p = P[i];
  const [nx, ny, nz] = grad(p[0], p[1], p[2]);
  pos.set([(p[0] - center[0]) * scale, (p[1] - center[1]) * scale, (p[2] - center[2]) * scale], i * 3);
  nor.set([nx, ny, nz], i * 3);
}
// winding: make faces agree with outward normals
let agree = 0;
for (const [a, b, c] of cells) {
  const A = P[a], Bv = P[b], C = P[c];
  const ux = Bv[0] - A[0], uy = Bv[1] - A[1], uz = Bv[2] - A[2];
  const vx = C[0] - A[0], vy = C[1] - A[1], vz = C[2] - A[2];
  const fx = uy * vz - uz * vy, fy = uz * vx - ux * vz, fz = ux * vy - uy * vx;
  agree += fx * nor[a * 3] + fy * nor[a * 3 + 1] + fz * nor[a * 3 + 2] > 0 ? 1 : -1;
}
const flip = agree < 0;
const idx = new Uint32Array(cells.length * 3);
cells.forEach(([a, b, c], i) => idx.set(flip ? [a, c, b] : [a, b, c], i * 3));

// ---------- GLB writer (KHR_mesh_quantization: int16 positions + normals, uint16/32 indices) ----------
const pad4 = (n) => (n + 3) & ~3;
let maxAbs = 0;
for (let i = 0; i < pos.length; i++) maxAbs = Math.max(maxAbs, Math.abs(pos[i]));
const qPos = new Int16Array(nV * 4); // stride 8 bytes
const qNor = new Int16Array(nV * 4);
for (let i = 0; i < nV; i++) {
  for (let k = 0; k < 3; k++) {
    qPos[i * 4 + k] = Math.round((pos[i * 3 + k] / maxAbs) * 32767);
    qNor[i * 4 + k] = Math.round(nor[i * 3 + k] * 32767);
  }
}
const idxOut = nV < 65536 ? Uint16Array.from(idx) : idx;
const posBytes = qPos.byteLength, norBytes = qNor.byteLength, idxBytes = idxOut.byteLength;
const binLen = pad4(posBytes) + pad4(norBytes) + pad4(idxBytes);
const bin = Buffer.alloc(binLen);
Buffer.from(qPos.buffer).copy(bin, 0);
Buffer.from(qNor.buffer).copy(bin, pad4(posBytes));
Buffer.from(idxOut.buffer, idxOut.byteOffset, idxBytes).copy(bin, pad4(posBytes) + pad4(norBytes));
const qmin = [0, 0, 0].map((_, k) => { let m = 32767; for (let i = 0; i < nV; i++) m = Math.min(m, qPos[i * 4 + k]); return m; });
const qmax = [0, 0, 0].map((_, k) => { let m = -32767; for (let i = 0; i < nV; i++) m = Math.max(m, qPos[i * 4 + k]); return m; });
const gltf = {
  asset: { version: '2.0', generator: 'AQ TIS procedural molar' },
  extensionsUsed: ['KHR_mesh_quantization'],
  extensionsRequired: ['KHR_mesh_quantization'],
  scene: 0,
  scenes: [{ nodes: [0] }],
  nodes: [{ mesh: 0, name: 'Tooth', scale: [maxAbs, maxAbs, maxAbs] }],
  meshes: [{ name: 'Tooth', primitives: [{ attributes: { POSITION: 0, NORMAL: 1 }, indices: 2, material: 0 }] }],
  materials: [{ name: 'Glass', pbrMetallicRoughness: { baseColorFactor: [1, 1, 1, 1], metallicFactor: 0, roughnessFactor: 0 } }],
  buffers: [{ byteLength: binLen }],
  bufferViews: [
    { buffer: 0, byteOffset: 0, byteLength: posBytes, byteStride: 8, target: 34962 },
    { buffer: 0, byteOffset: pad4(posBytes), byteLength: norBytes, byteStride: 8, target: 34962 },
    { buffer: 0, byteOffset: pad4(posBytes) + pad4(norBytes), byteLength: idxBytes, target: 34963 },
  ],
  accessors: [
    { bufferView: 0, componentType: 5122, normalized: true, count: nV, type: 'VEC3', min: qmin, max: qmax },
    { bufferView: 1, componentType: 5122, normalized: true, count: nV, type: 'VEC3' },
    { bufferView: 2, componentType: idxOut instanceof Uint16Array ? 5123 : 5125, count: idx.length, type: 'SCALAR' },
  ],
};
let json = Buffer.from(JSON.stringify(gltf));
json = Buffer.concat([json, Buffer.alloc(pad4(json.length) - json.length, 0x20)]);
const header = Buffer.alloc(12);
header.writeUInt32LE(0x46546c67, 0);
header.writeUInt32LE(2, 4);
header.writeUInt32LE(12 + 8 + json.length + 8 + bin.length, 8);
const ch = (len, type) => { const b = Buffer.alloc(8); b.writeUInt32LE(len, 0); b.writeUInt32LE(type, 4); return b; };
mkdirSync(dirname(OUT), { recursive: true });
writeFileSync(OUT, Buffer.concat([header, ch(json.length, 0x4e4f534a), json, ch(bin.length, 0x004e4942), bin]));
console.log(`wrote ${OUT} (${(12 + 16 + json.length + bin.length) / 1024 | 0} KB, ${cells.length} tris, flip=${flip})`);
