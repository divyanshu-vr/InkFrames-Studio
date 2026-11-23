// Shared builders for the water sets (Ayodhya ghats, Kshira Sagara, Jal Mandir, Harmandir Sahib).
// Indian temple architecture as smooth geometry, so the world ink draws clean silhouettes and creases only:
// lathe domes / kalash finials / amalakas / curvilinear Nagara shikharas, chhatris (domed kiosks), arcades with
// pointed or cusped (Rajput multifoil) arches (ExtrudeGeometry), kangura parapets, pillars; painted Canvas2D
// textures (marble, sandstone, gilt repousse, palace facades + window-glow maps); FLOODLIT materials (two-tone
// world material + an emissive floodlight term = albedo x a colour ramp over world height, per-material uniforms so a
// set can dim them per frame); word timing with fallbacks (a new voice take may change words.json).
import * as THREE from "three";
import { Batch, V, boxGeo } from "../build";
import { ctex, rng } from "../paint";
import { twoTone } from "../shade";
import { wt, wi } from "../timing";

const TAU = Math.PI * 2;
type G = CanvasRenderingContext2D;
type R = () => number;
const U = (r: R, a: number, b: number) => a + (b - a) * r();
export const pick = <T,>(r: R, a: T[]) => a[Math.floor(r() * a.length) % a.length];

// ---------------- timing ----------------
/** onset (s) of the first word starting with `w` at/after the word `after` (text or index); `fb` when the word is
 *  missing. Call inside functions only: words.json is replaced when a new voice take lands. */
export const wtx = (w: string, after: string | number = 0, fb = 0): number => {
  try { return wt(w, typeof after === "number" ? after : wi(after)); } catch { return fb; }
};
/** lazily evaluated, cached timing table (first call happens inside a set's build/update, never at module load) */
export const lazy = <T,>(make: () => T) => { let v: T | null = null; return () => (v ??= make()); };

// ---------------- matrices + geometry helpers ----------------
/** translation + yaw (+ scale) matrix */
export const TRS = (x: number, y: number, z: number, yaw = 0, sx = 1, sy = sx, sz = sx) =>
  new THREE.Matrix4().compose(V(x, y, z), new THREE.Quaternion().setFromAxisAngle(V(0, 1, 0), yaw), V(sx, sy, sz));
/** flat normals (low-segment prisms: crisp ink creases and two-tone facets) */
export const flat = (g: THREE.BufferGeometry) => { const n = g.index ? g.toNonIndexed() : g; n.computeVertexNormals(); return n; };
/** scale the uv attribute (ExtrudeGeometry gives metres) */
export const uvScale = (g: THREE.BufferGeometry, k: number) => {
  const uv = g.attributes.uv as THREE.BufferAttribute;
  for (let i = 0; i < uv.count; i++) uv.setXY(i, uv.getX(i) * k, uv.getY(i) * k);
  return g;
};
/** smooth profile through control points (Catmull-Rom in 2D), n + 1 points evenly spaced along the curve */
export const curve = (pts: [number, number][], n = 24): [number, number][] =>
  new THREE.SplineCurve(pts.map(([x, y]) => new THREE.Vector2(x, y))).getSpacedPoints(n).map((p) => [p.x, p.y]);

const weldSeam = (g: THREE.BufferGeometry, seg: number, np: number) => {
  const n = g.attributes.normal as THREE.BufferAttribute, v = new THREE.Vector3();
  for (let j = 0; j < np; j++) {
    const a = j, b = seg * np + j;
    v.set(n.getX(a) + n.getX(b), n.getY(a) + n.getY(b), n.getZ(a) + n.getZ(b));
    if (v.lengthSq() < 1e-10) continue;
    v.normalize(); n.setXYZ(a, v.x, v.y, v.z); n.setXYZ(b, v.x, v.y, v.z);
  }
};
/** (radius, height) profile, bottom to top -> smooth lathe. sq = squareness of the section (0 round .. 1 square,
 *  faces along x / z), ribs = n vertical flutes of relative depth ribK. Seam normals welded. */
export const lathe = (prof: [number, number][], seg = 28, o: { sq?: number; ribs?: number; ribK?: number } = {}) => {
  const pts = prof.map(([r, y]) => new THREE.Vector2(Math.max(r, 0), y));
  const g = new THREE.LatheGeometry(pts, seg);
  if (o.sq || o.ribs) {
    const p = g.attributes.position as THREE.BufferAttribute;
    for (let i = 0; i < p.count; i++) {
      const x = p.getX(i), z = p.getZ(i), a = Math.atan2(z, x);
      let k = 1;
      if (o.sq) k *= Math.pow(1 / Math.max(Math.abs(Math.cos(a)), Math.abs(Math.sin(a))), o.sq);
      if (o.ribs) k *= 1 + (o.ribK ?? 0.04) * (Math.abs(Math.cos((a * o.ribs) / 2)) - 0.5);
      p.setX(i, x * k); p.setZ(i, z * k);
    }
    g.computeVertexNormals();
  }
  weldSeam(g, seg, pts.length);
  return g;
};

// ---------------- detail level (segment counts of the builders below) ----------------
let DETAIL = 1;
/** 1 = hero, 0.5 = background (halves the lathe segments: far skylines, the bank behind the lenses) */
export const setDetail = (k: number) => { DETAIL = k; };
const segs = (n: number, min = 6) => Math.max(min, Math.round(n * DETAIL));

// ---------------- domes, finials, amalaka, shikhara ----------------
export type DomeKind = "hemi" | "onion" | "bulb" | "lotus" | "flat";
const DOME: Record<DomeKind, [number, number][]> = {
  hemi: [[1, 0], [0.995, 0.12], [0.96, 0.33], [0.86, 0.55], [0.68, 0.75], [0.44, 0.9], [0.2, 0.975], [0, 1]],
  onion: [[1, 0], [1.1, 0.09], [1.18, 0.24], [1.15, 0.4], [0.98, 0.57], [0.68, 0.74], [0.38, 0.87], [0.14, 0.96], [0, 1]],
  bulb: [[0.78, 0], [1.0, 0.1], [1.12, 0.27], [1.1, 0.45], [0.9, 0.63], [0.58, 0.8], [0.26, 0.93], [0, 1]],
  lotus: [[0.7, 0], [0.96, 0.08], [1.1, 0.24], [1.1, 0.42], [0.92, 0.6], [0.6, 0.77], [0.28, 0.91], [0, 1]],
  flat: [[1, 0], [0.98, 0.2], [0.85, 0.5], [0.55, 0.82], [0, 1]],
};
/** dome of base radius r and height h sitting on (x, y, z); lotus = 16 shallow ribs */
export const dome = (b: Batch, mat: THREE.Material, x: number, y: number, z: number, r: number, h: number, kind: DomeKind = "hemi", ribs = 0) => {
  const prof = curve(DOME[kind], segs(22, 8)).map(([a, c]) => [a * r, c * h] as [number, number]);
  prof[prof.length - 1][0] = 0;
  const rb = kind === "lotus" ? ribs || 16 : ribs;
  b.add(lathe(prof, segs(32, 12), rb ? { ribs: rb, ribK: kind === "lotus" ? 0.07 : 0.05 } : {}), mat, TRS(x, y, z));
};
const KALASH: [number, number][] = [[0, 0], [0.16, 0], [0.2, 0.04], [0.3, 0.13], [0.33, 0.22], [0.28, 0.31], [0.13, 0.37], [0.11, 0.41],
  [0.22, 0.45], [0.2, 0.5], [0.09, 0.53], [0.08, 0.58], [0.16, 0.63], [0.13, 0.68], [0.05, 0.71], [0.035, 0.95], [0, 1]];
/** kalash finial (pot, collars, spike) of height h */
export const finial = (b: Batch, mat: THREE.Material, x: number, y: number, z: number, h: number) =>
  b.add(lathe(KALASH.map(([r, yy]) => [r * h, yy * h]), segs(12, 6)), mat, TRS(x, y, z));
/** amalaka: the ribbed stone disc that crowns a Nagara shikhara */
export const amalaka = (b: Batch, mat: THREE.Material, x: number, y: number, z: number, r: number, h: number) => {
  const prof: [number, number][] = [[0, 0], ...curve([[0.5, 0], [0.82, 0.08], [1, 0.5], [0.82, 0.92], [0.5, 1]], segs(10, 5)), [0, 1]];
  b.add(lathe(prof.map(([a, c]) => [a * r, c * h]), segs(40, 16), { ribs: segs(40, 16), ribK: 0.12 }), mat, TRS(x, y, z));
};
/** Nagara curvilinear spire, base width w, height h: rounded-square section (faces along x / z) with shallow rathas,
 *  `tiers` stepped bands (bhumi), neck + amalaka + kalash on top. Returns the height of the very top. */
export const shikhara = (b: Batch, mat: THREE.Material, top: THREE.Material, x: number, y: number, z: number, w: number, h: number,
  o: { tiers?: number; sq?: number; bend?: number; topR?: number; seg?: number } = {}) => {
  const tiers = o.tiers ?? 9, n = tiers * (DETAIL < 1 ? 4 : 6), R = w / 2, topR = o.topR ?? 0.34, pts: [number, number][] = [];
  for (let i = 0; i <= n; i++) {
    const s = i / n, env = 1 - (1 - topR) * Math.pow(s, o.bend ?? 1.7);
    const f = (s * tiers) % 1, band = 1 + 0.05 * Math.pow(1 - f, 4);
    pts.push([R * env * band, h * s]);
  }
  pts.push([R * topR * 0.8, h], [0, h]);
  b.add(lathe(pts, segs(o.seg ?? 40, 16), { sq: o.sq ?? 0.72, ribs: 12, ribK: 0.05 }), mat, TRS(x, y, z));
  const ar = R * topR * 1.15, ah = ar * 0.5;
  b.add(lathe([[0, 0], [R * topR * 0.7, 0], [R * topR * 0.6, h * 0.035], [0, h * 0.035]], 16), mat, TRS(x, y + h, z));
  amalaka(b, top, x, y + h + h * 0.03, z, ar, ah);
  finial(b, top, x, y + h + h * 0.03 + ah, z, ar * 1.9);
  return y + h + h * 0.03 + ah + ar * 1.9;
};

// ---------------- chhatri (domed kiosk) ----------------
export type ChhatriMats = { base: THREE.Material; pillar: THREE.Material; dome: THREE.Material; gold: THREE.Material };
/** square chhatri of width w on (x, y, z): plinth, n pillars, sloped chhajja eave, drum, dome, kalash. Returns top y. */
export const chhatri = (b: Batch, m: ChhatriMats, x: number, y: number, z: number, w: number, o: { kind?: DomeKind; n?: number; ph?: number; yaw?: number } = {}) => {
  const ph = o.ph ?? w * 0.95, n = o.n ?? 4, pl = w * 0.14, yaw = o.yaw ?? 0;
  b.add(boxGeo(V(-w / 2, 0, -w / 2), V(w / 2, pl, w / 2), 1), m.base, TRS(x, y, z, yaw));
  const pr = w * 0.05, ins = w * 0.36;
  for (let i = 0; i < n; i++) {
    const a = (i / n) * TAU + Math.PI / 4, k = n === 4 ? Math.SQRT2 : 1;
    b.add(new THREE.CylinderGeometry(pr * 0.8, pr, ph, segs(8, 5)).translate(0, ph / 2, 0), m.pillar,
      TRS(x + Math.cos(a + yaw) * ins * k, y + pl, z - Math.sin(a + yaw) * ins * k));
  }
  const ey = y + pl + ph, eh = w * 0.13;
  b.add(flat(new THREE.CylinderGeometry(w * 0.44 * Math.SQRT2, w * 0.66 * Math.SQRT2, eh, 4, 1).rotateY(Math.PI / 4)), m.base, TRS(x, ey + eh / 2, z, yaw));
  b.add(boxGeo(V(-w * 0.42, 0, -w * 0.42), V(w * 0.42, w * 0.08, w * 0.42), 1), m.base, TRS(x, ey + eh, z, yaw));
  const dy = ey + eh + w * 0.08, dr = w * 0.37, dh = w * (o.kind === "onion" ? 0.5 : 0.4);
  dome(b, m.dome, x, dy, z, dr, dh, o.kind ?? "hemi");
  finial(b, m.gold, x, dy + dh * 0.97, z, w * 0.32);
  return dy + dh + w * 0.3;
};

// ---------------- arches + arcades ----------------
/** intrados of a pointed (rise > span / 2) or round arch from the left springer (x0, y0) to the right one (x1, y0);
 *  cusps > 0 adds inward cusps between rounded lobes (Rajput / Mughal multifoil arch) */
export const archPts = (x0: number, x1: number, y0: number, rise: number, cusps = 0, cd = 0, seg = 28): [number, number][] => {
  const w = x1 - x0, h = Math.max(rise, w / 2), r = (w * w / 4 + h * h) / w;
  const cL = x0 + r, cR = x1 - r, aTop = Math.atan2(h, (x0 + x1) / 2 - cL);
  const out: [number, number][] = [];
  const n = cusps ? Math.max(seg, cusps * 8) : seg;
  for (let i = 0; i <= n; i++) {
    const s = i / n;
    let px: number, py: number, nx: number, ny: number;
    if (s <= 0.5) { const a = Math.PI + (aTop - Math.PI) * (s / 0.5); px = cL + r * Math.cos(a); py = y0 + r * Math.sin(a); nx = -Math.cos(a); ny = -Math.sin(a); }
    else { const a = (Math.PI - aTop) * ((1 - s) / 0.5); px = cR + r * Math.cos(a); py = y0 + r * Math.sin(a); nx = -Math.cos(a); ny = -Math.sin(a); }
    if (cusps) { const k = cd * (1 - Math.abs(Math.sin(Math.PI * cusps * s))); px += nx * k; py += ny * k; }
    out.push([px, py]);
  }
  return out;
};
export type ArchSpec = { span: number; spring: number; rise: number; cusps?: number; cd?: number };
/** wall slab in its local x-y plane (x 0..len, y 0..hgt), thickness d along +z, `bays` arch openings centred in equal
 *  bays: from the floor (sill 0: notched into the outline, an arcade) or windows (sill > 0: holes). uv in tiles of `tile` m */
export const arcadeGeo = (len: number, hgt: number, d: number, bays: number, a: ArchSpec, sill = 0, tile = 4) => {
  const s = new THREE.Shape(), pitch = len / bays, holes: THREE.Path[] = [];
  s.moveTo(0, 0);
  for (let i = 0; i < bays; i++) {
    const cx = pitch * (i + 0.5), x0 = cx - a.span / 2, x1 = cx + a.span / 2;
    const arc = archPts(x0, x1, a.spring, a.rise, a.cusps ?? 0, a.cd ?? a.span * 0.07);
    if (sill <= 0) {
      s.lineTo(x0, 0);
      for (const [px, py] of arc) s.lineTo(px, py);
      s.lineTo(x1, 0);
    } else {
      const p = new THREE.Path();
      p.moveTo(x0, sill);
      for (const [px, py] of arc) p.lineTo(px, py);
      p.lineTo(x1, sill); p.lineTo(x0, sill);
      holes.push(p);
    }
  }
  s.lineTo(len, 0); s.lineTo(len, hgt); s.lineTo(0, hgt); s.lineTo(0, 0);
  s.holes = holes;
  return uvScale(new THREE.ExtrudeGeometry(s, { depth: d, bevelEnabled: false, curveSegments: 4, steps: 1 }), 1 / tile);
};
/** kangura parapet: a thin wall with a row of rounded merlons along its top (x 0..len, base y 0, thickness d) */
export const kanguraGeo = (len: number, h: number, d: number, pitch = 0.6, mh = 0.35) => {
  const s = new THREE.Shape(), n = Math.max(1, Math.round(len / pitch)), p = len / n;
  s.moveTo(0, 0); s.lineTo(len, 0); s.lineTo(len, h);
  for (let i = n - 1; i >= 0; i--) {
    const x0 = i * p, x1 = x0 + p;
    s.lineTo(x1 - p * 0.12, h);
    for (let k = 0; k <= 8; k++) { const a = Math.PI * (k / 8); s.lineTo(x0 + p / 2 + Math.cos(a) * p * 0.38, h + Math.sin(a) * mh * (0.7 + 0.3 * Math.sin(a))); }
    s.lineTo(x0 + p * 0.12, h);
  }
  s.lineTo(0, h); s.lineTo(0, 0);
  return uvScale(new THREE.ExtrudeGeometry(s, { depth: d, bevelEnabled: false, curveSegments: 2, steps: 1 }), 0.25);
};
/** place an x-y plane piece (arcade / parapet) so its local x runs from p0 to p1 (world, at height y), front = +z side
 *  turned to `face` (unit xz normal); local z 0..d becomes the thickness behind the front face */
export const along = (x0: number, z0: number, x1: number, z1: number, y: number, flip = false) => {
  const dx = x1 - x0, dz = z1 - z0, yaw = Math.atan2(-dz, dx);
  return new THREE.Matrix4().compose(V(x0, y, z0), new THREE.Quaternion().setFromAxisAngle(V(0, 1, 0), yaw), V(1, 1, flip ? -1 : 1));
};

// ---------------- floodlit materials ----------------
/** a floodlight per material: emissive += albedo x mix(lo, hi, smoothstep(y0, y1, world y)) x k (linear colours) */
export type Flood = { lo: THREE.Color; hi: THREE.Color; y: THREE.Vector2; k: { value: number }; dir: THREE.Vector3; amb: number };
const floodMats = new Map<string, THREE.MeshLambertMaterial>();
export const floodOf = new WeakMap<THREE.Material, Flood>();
/** two-tone world material with a floodlight term; lo / hi are on-screen-ish sRGB hex (converted to linear), k gain.
 *  dir (world, optional): the floods shine along it, so faces turned toward -dir... i.e. normals along dir get the full
 *  flood and the rest `amb` of it (modelling on domes and side walls). Window glow: pass emissiveMap (+ emissive
 *  white, emissiveIntensity) in params as usual. Cached by key; the gain F.k.value can be changed per frame. */
export const floodMat = (key: string, params: THREE.MeshLambertMaterialParameters, lo: string, hi: string, y0: number, y1: number, k = 1,
  dir: [number, number, number] = [0, 0, 0], amb = 0.38) => {
  let m = floodMats.get(key);
  if (m) return m;
  m = twoTone(new THREE.MeshLambertMaterial(params));
  const F: Flood = { lo: new THREE.Color(lo), hi: new THREE.Color(hi), y: new THREE.Vector2(y0, y1), k: { value: k }, dir: new THREE.Vector3(...dir), amb };
  const prev = m.onBeforeCompile, mm = m;
  m.onBeforeCompile = (sh, r) => {
    prev.call(mm, sh, r);
    sh.uniforms.uFloodLo = { value: F.lo }; sh.uniforms.uFloodHi = { value: F.hi };
    sh.uniforms.uFloodY = { value: F.y }; sh.uniforms.uFloodK = F.k;
    sh.uniforms.uFloodDir = { value: F.dir }; sh.uniforms.uFloodAmb = { value: F.amb };
    sh.vertexShader = sh.vertexShader
      .replace("#include <common>", "#include <common>\nvarying float vFloodY;")
      .replace("#include <project_vertex>", "#include <project_vertex>\nvFloodY = (modelMatrix * vec4(transformed, 1.0)).y;");
    sh.fragmentShader = sh.fragmentShader
      .replace("#include <common>", "#include <common>\nvarying float vFloodY; uniform vec3 uFloodLo; uniform vec3 uFloodHi; uniform vec2 uFloodY; uniform float uFloodK; uniform vec3 uFloodDir; uniform float uFloodAmb;")
      .replace("#include <emissivemap_fragment>", `#include <emissivemap_fragment>
  float flK = 1.0;
  if (dot(uFloodDir, uFloodDir) > 0.0) { vec3 fdV = normalize((viewMatrix * vec4(uFloodDir, 0.0)).xyz); flK = mix(uFloodAmb, 1.0, max(dot(normal, fdV), 0.0)); }
  totalEmissiveRadiance += diffuseColor.rgb * mix(uFloodLo, uFloodHi, smoothstep(uFloodY.x, uFloodY.y, vFloodY)) * uFloodK * flK;`);
  };
  m.customProgramCacheKey = () => "flood3";
  floodMats.set(key, m);
  floodOf.set(m, F);
  return m;
};

// ---------------- painted textures ----------------
const blotch = (g: G, x: number, y: number, rad: number, sx: number, rgb: string, a: number) => {
  g.save(); g.translate(x, y); g.scale(sx, 1);
  const gr = g.createRadialGradient(0, 0, 0, 0, 0, rad);
  gr.addColorStop(0, `rgba(${rgb},${a})`); gr.addColorStop(1, `rgba(${rgb},0)`);
  g.fillStyle = gr; g.fillRect(-rad, -rad, rad * 2, rad * 2);
  g.restore();
};
const shadeHex = (hex: string, k: number) => { const c = new THREE.Color(hex); c.offsetHSL(0, 0, k); return "#" + c.getHexString(); };
const jitHex = (r: R, hex: string, dl = 0.03, dh = 0.01) => { const c = new THREE.Color(hex); c.offsetHSL((r() - 0.5) * dh, 0, (r() - 0.5) * 2 * dl); return "#" + c.getHexString(); };

/** dressed stone / marble: 1024 px = 4 m, blocks bw x bh m in running bond, thin light joints, faint veins (marble) */
export const stoneTex = (key: string, base: string, joint: string, bw = 1.2, bh = 0.6, veins = 0, dl = 0.035) => ctex("wst_" + key, 1024, 1024, (g, r) => {
  const S = 1024, PX = 256, bwp = bw * PX, bhp = bh * PX;
  g.fillStyle = joint; g.fillRect(0, 0, S, S);
  const rows = Math.round(S / bhp), rh = S / rows;
  for (let row = 0; row < rows; row++) {
    const cols = Math.max(1, Math.round(S / bwp)), cw = S / cols, off = (row % 2) * cw * 0.5;
    for (let c = -1; c < cols; c++) {
      const x = c * cw + off, y = row * rh;
      g.fillStyle = jitHex(r, base, dl);
      g.fillRect(x + 1.5, y + 1.5, cw - 3, rh - 3);
      g.fillStyle = "rgba(255,255,255,0.10)"; g.fillRect(x + 2, y + 2, cw - 4, 3);
      g.fillStyle = "rgba(60,40,50,0.07)"; g.fillRect(x + 2, y + rh - 5, cw - 4, 3);
    }
  }
  for (let i = 0; i < 26; i++) blotch(g, U(r, 0, S), U(r, 0, S), U(r, 60, 200), 1.5, r() < 0.6 ? "120,100,90" : "255,255,255", U(r, 0.03, 0.06));
  g.lineCap = "round";
  for (let i = 0; i < veins; i++) { // soft wandering veins (marble)
    let x = U(r, 0, S), y = U(r, 0, S), a = U(r, 0, TAU);
    g.strokeStyle = `rgba(150,140,160,${U(r, 0.08, 0.16)})`; g.lineWidth = U(r, 1, 2.2);
    g.beginPath(); g.moveTo(x, y);
    for (let k = 0; k < 14; k++) { a += U(r, -0.5, 0.5); x += Math.cos(a) * 22; y += Math.sin(a) * 22; g.lineTo(x, y); }
    g.stroke();
  }
});
/** gilt repousse: 1024 px = 2 m, embossed panels with a floral medallion, bright edges up-left, dark down-right */
export const goldTex = (key = "gold") => ctex("wgold_" + key, 1024, 1024, (g, r) => {
  const S = 1024;
  g.fillStyle = "#c98f2c"; g.fillRect(0, 0, S, S);
  const pw = 256, ph = 341;
  for (let y = 0; y < S; y += ph) for (let x = 0; x < S; x += pw) {
    const m = 14;
    g.fillStyle = "#8a5814"; g.fillRect(x, y, pw, ph);                          // recessed border
    g.fillStyle = "#e7b34a"; g.fillRect(x + m, y + m, pw - 2 * m, ph - 2 * m);   // raised panel
    g.fillStyle = "rgba(255,240,170,0.55)"; g.fillRect(x + m, y + m, pw - 2 * m, 5); g.fillRect(x + m, y + m, 5, ph - 2 * m);
    g.fillStyle = "rgba(110,60,10,0.45)"; g.fillRect(x + m, y + ph - m - 5, pw - 2 * m, 5); g.fillRect(x + pw - m - 5, y + m, 5, ph - 2 * m);
    const cx = x + pw / 2, cy = y + ph / 2;                                    // medallion: 8 petals + boss
    for (let k = 0; k < 8; k++) {
      const a = (k / 8) * TAU;
      g.save(); g.translate(cx, cy); g.rotate(a);
      g.fillStyle = "#f6cf6a"; g.beginPath(); g.ellipse(0, -46, 15, 36, 0, 0, TAU); g.fill();
      g.strokeStyle = "rgba(120,70,10,0.6)"; g.lineWidth = 3; g.stroke();
      g.restore();
    }
    g.fillStyle = "#fff0a8"; g.beginPath(); g.arc(cx, cy, 20, 0, TAU); g.fill();
    g.strokeStyle = "rgba(120,70,10,0.7)"; g.lineWidth = 3; g.stroke();
    for (const [ax, ay] of [[x + 40, y + 40], [x + pw - 40, y + 40], [x + 40, y + ph - 40], [x + pw - 40, y + ph - 40]]) {
      g.fillStyle = "#f2c95e"; g.beginPath(); g.arc(ax, ay, 9, 0, TAU); g.fill();
    }
  }
  for (let i = 0; i < 18; i++) blotch(g, U(r, 0, S), U(r, 0, S), U(r, 80, 200), 1.2, r() < 0.5 ? "255,236,160" : "120,70,10", 0.08);
});
/** pietra-dura white marble dado (Harmandir Sahib lower storey): white panels with inlaid floral vines */
export const inlayTex = (key = "inlay") => ctex("winlay_" + key, 1024, 1024, (g, r) => {
  const S = 1024, pw = 256, ph = 512;
  g.fillStyle = "#d9d2c8"; g.fillRect(0, 0, S, S);
  for (let y = 0; y < S; y += ph) for (let x = 0; x < S; x += pw) {
    g.fillStyle = "#f4efe7"; g.fillRect(x + 8, y + 8, pw - 16, ph - 16);
    g.strokeStyle = "#7a4a3a"; g.lineWidth = 3; g.strokeRect(x + 22, y + 22, pw - 44, ph - 44);
    const cx = x + pw / 2;                                                    // vine with leaves and flowers
    g.strokeStyle = "#3d6b4a"; g.lineWidth = 4; g.beginPath();
    for (let k = 0; k <= 20; k++) { const yy = y + 50 + k * (ph - 100) / 20, xx = cx + Math.sin(k * 0.9) * 30; if (k) g.lineTo(xx, yy); else g.moveTo(xx, yy); }
    g.stroke();
    for (let k = 1; k < 20; k += 2) {
      const yy = y + 50 + k * (ph - 100) / 20, xx = cx + Math.sin(k * 0.9) * 30, s = k % 4 === 1 ? 1 : -1;
      g.fillStyle = "#4f8a5a"; g.beginPath(); g.ellipse(xx + s * 22, yy, 16, 7, s * 0.5, 0, TAU); g.fill();
      if (k % 6 === 1) { g.fillStyle = pick(r, ["#b8384a", "#d8a43a", "#c45a8a"]); g.beginPath(); g.arc(xx - s * 20, yy - 8, 10, 0, TAU); g.fill(); }
    }
  }
});

// ---------------- palace facades ----------------
export type FacadeOpt = {
  wall: string; trim: string; band: string; recess: string;
  floors: number; bays: number; cusps?: number; gate?: boolean; plinth?: number; lit?: number; seed?: number;
  /** window glow colour (sRGB) */ warm?: string;
};
type Win = { x0: number; x1: number; y0: number; spring: number; rise: number; lit: boolean; big: boolean };
const facadeLayout = (w: number, h: number, o: FacadeOpt) => {
  const r = rng((o.seed ?? 7) * 97 + 13), pl = o.plinth ?? 1.2, fh = (h - pl - 1.6) / o.floors, wins: Win[] = [];
  const pitch = w / o.bays, mid = Math.floor(o.bays / 2);
  for (let f = 0; f < o.floors; f++) for (let i = 0; i < o.bays; i++) {
    const cx = pitch * (i + 0.5), big = !!o.gate && f === 0 && i === mid;
    const ww = big ? Math.min(pitch * 0.8, 4.2) : Math.min(pitch * 0.48, 1.6), y0 = pl + f * fh + (big ? 0 : fh * 0.18);
    const top = big ? pl + fh * Math.min(1.75, o.floors) - 0.5 : pl + f * fh + fh * 0.84;
    const rise = ww * (big ? 0.7 : 0.62), spring = top - rise;
    if (!big && o.gate && i === mid && f === 1 && o.floors > 1 && fh * Math.min(1.75, o.floors) > fh * 1.5) continue; // gate spans two floors
    wins.push({ x0: cx - ww / 2, x1: cx + ww / 2, y0, spring, rise, lit: big || r() < (o.lit ?? 0.55), big });
  }
  return { wins, pl, fh };
};
/** palace / haveli facade, w x h m at 48 px/m (<= 1536 px): albedo map + window-glow map (same layout) */
export const facadeTex = (key: string, w: number, h: number, o: FacadeOpt) => {
  const PX = Math.min(48, 1536 / Math.max(w, h)), W = Math.round(w * PX), H = Math.round(h * PX);
  const L = facadeLayout(w, h, o);
  const Y = (m: number) => H - m * PX, X = (m: number) => m * PX;
  const archPath = (g: G, wn: Win, grow = 0) => {
    const pts = archPts(wn.x0 - grow, wn.x1 + grow, wn.spring, wn.rise + grow, o.cusps ?? 0, (wn.x1 - wn.x0) * 0.07);
    g.beginPath(); g.moveTo(X(wn.x0 - grow), Y(wn.y0 - (wn.big ? 0 : grow)));
    for (const [px, py] of pts) g.lineTo(X(px), Y(py));
    g.lineTo(X(wn.x1 + grow), Y(wn.y0 - (wn.big ? 0 : grow))); g.closePath();
  };
  const map = ctex("wfa_" + key, W, H, (g, r) => {
    g.fillStyle = o.wall; g.fillRect(0, 0, W, H);
    for (let i = 0; i < Math.round(w * h / 6) + 6; i++) blotch(g, U(r, 0, W), U(r, 0, H), X(U(r, 0.5, 2)), 1.4, r() < 0.5 ? "255,255,255" : "120,90,80", 0.06);
    g.fillStyle = shadeHex(o.wall, -0.12); g.fillRect(0, Y(L.pl), W, X(L.pl));                     // plinth
    for (let f = 1; f <= o.floors; f++) {                                                            // floor bands
      const y = L.pl + f * L.fh;
      g.fillStyle = o.band; g.fillRect(0, Y(y + 0.22), W, X(0.3));
      g.fillStyle = "rgba(60,40,60,0.28)"; g.fillRect(0, Y(y - 0.08), W, X(0.1));
    }
    const pitch = w / o.bays;                                                                         // pilasters
    for (let i = 0; i <= o.bays; i++) {
      const x = X(i * pitch);
      g.fillStyle = shadeHex(o.wall, 0.04); g.fillRect(x - X(0.18), Y(h - 1.2), X(0.36), X(h - 1.2 - L.pl));
      g.fillStyle = "rgba(60,40,60,0.2)"; g.fillRect(x + X(0.18), Y(h - 1.2), 2, X(h - 1.2 - L.pl));
    }
    for (const wn of L.wins) {
      archPath(g, wn, 0.14); g.fillStyle = o.trim; g.fill();
      g.strokeStyle = "rgba(70,50,60,0.55)"; g.lineWidth = 1.5; g.stroke();
      archPath(g, wn, 0); g.fillStyle = wn.lit ? shadeHex(o.recess, 0.25) : o.recess; g.fill();
      if (!wn.big) { // jaali hint + sill bracket
        g.strokeStyle = "rgba(255,255,255,0.12)"; g.lineWidth = 1;
        for (let x = wn.x0 + 0.2; x < wn.x1; x += 0.25) { g.beginPath(); g.moveTo(X(x), Y(wn.y0)); g.lineTo(X(x), Y(wn.spring)); g.stroke(); }
        g.fillStyle = shadeHex(o.trim, -0.1); g.fillRect(X(wn.x0 - 0.25), Y(wn.y0), X(wn.x1 - wn.x0 + 0.5), X(0.16));
      }
    }
    g.fillStyle = o.band; g.fillRect(0, 0, W, X(0.5));                                                // top band
  });
  const glow = ctex("wfg_" + key, W, H, (g) => {
    g.fillStyle = "#000"; g.fillRect(0, 0, W, H);
    for (const wn of L.wins) if (wn.lit) {
      archPath(g, wn, 0);
      const gr = g.createLinearGradient(0, Y(wn.spring + wn.rise), 0, Y(wn.y0));
      gr.addColorStop(0, o.warm ?? "#ffb455"); gr.addColorStop(1, "#ffe2a0");
      g.fillStyle = gr; g.fill();
    }
  });
  return { map, glow, layout: L };
};
