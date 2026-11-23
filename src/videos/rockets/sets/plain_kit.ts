// POLLILUR PLAIN KIT (owner SETS-PLAIN): the layout of the plain (one source of truth for the set, its MARKS / POINTS
// and the terrain), the terrain height H(x, z), and the painted ground: a splatted Tamil plain (green monsoon grass,
// red laterite tracks and camp grounds, young paddy over water, wet mud, dry grass) with detail textures in metres and
// a macro tint, so close-ups stay crisp and the 1 km plain never tiles.
//
// WORLD AXES: +y up, metres. -z = SOUTH (Kanchipuram and its gopurams on the horizon), +z = NORTH, +x = WEST,
// -x = EAST (a camera looking south has the east on its LEFT). Ground y = H(x, z) (0 +- 0.4 m on the plain).
import * as THREE from "three";
import { lam } from "../build";
import { ctex, rng } from "../paint";
export { rng };
import { twoTone } from "../shade";
import type { V3 } from "./types";

export const TAU = Math.PI * 2;
export type R = () => number;
export type G = CanvasRenderingContext2D;
export const U = (r: R, a: number, b: number) => a + (b - a) * r();
export const pick = <T,>(r: R, a: T[]) => a[Math.floor(r() * a.length) % a.length];
export const clamp01 = (x: number) => Math.max(0, Math.min(1, x));
export const sstep = (a: number, b: number, x: number) => { const u = clamp01((x - a) / (b - a)); return u * u * (3 - 2 * u); };
export const hash = (i: number, s = 0) => { const v = Math.sin(i * 127.1 + s * 311.7) * 43758.5453; return v - Math.floor(v); };
/** cheap smooth wobble in [-1, 1] (two crossed sines, seeded): edges of painted shapes */
export const cn = (x: number, z: number, s = 0) => 0.55 * Math.sin(x * 1.07 + s * 1.7) * Math.cos(z * 1.31 + s * 0.9) + 0.45 * Math.sin((x - z) * 0.63 + s * 3.1 + Math.sin(z * 0.41 + x * 0.29 + s));
export const V = (x: number, y: number, z: number) => new THREE.Vector3(x, y, z);
/** a TRS matrix (yaw about +y, then optional pitch about the local x, uniform or per-axis scale) */
export const TRS = (x: number, y: number, z: number, yaw = 0, sx = 1, sy = sx, sz = sx, pitch = 0, roll = 0) =>
  new THREE.Matrix4().compose(V(x, y, z), new THREE.Quaternion().setFromEuler(new THREE.Euler(pitch, yaw, roll, "YXZ")), V(sx, sy, sz));
export const hexRgb = (hex: string) => { const n = parseInt(hex.slice(1), 16); return `${(n >> 16) & 255},${(n >> 8) & 255},${n & 255}`; };
export const mixHex = (a: string, b: string, k: number) => "#" + new THREE.Color(a).lerp(new THREE.Color(b), k).getHexString();
const geoCache = new Map<string, THREE.BufferGeometry>();
/** a cached geometry (built once per page) */
export const cached = (k: string, mk: () => THREE.BufferGeometry) => { let g = geoCache.get(k); if (!g) { g = mk(); geoCache.set(k, g); } return g; };

// =====================================================================================================================
// LAYOUT (x, z in metres; see the axes above)
// =====================================================================================================================
/** the Mysore army's camp on 9 Sep (the hook, Hyder): north of the plain */
export const ARMY = { x: -4, z: 40 };
/** the hook's rocket man (under his palmyra) and the palmyra itself */
export const RM_XZ: [number, number] = [4, 64];
export const RM_PALM: [number, number] = [6.1, 65.2];
/** Hyder's elephant (its feet); it faces EAST (-x), the howdah seat 3.1 m up */
export const ELE_XZ: [number, number] = [10.5, 47];
export const HOWDAH_Y = 3.1;
/** the British camp (9 Sep): tents, the parked guns, the officers' cook-fire */
export const CAMP = { x: -14, z: -56 };
/** the village of Pullalur and its shrine ("the village of Pullalur, with a pagoda") */
export const VILLAGE = { x: 33, z: -96 };
export const SHRINE: [number, number] = [17, -86];
/** the rising ground south-west of Pullalur where the square formed (10 Sep): plateau radius r0, foot r1, height h */
export const RISE = { x: 80, z: -152, r0: 25, r1: 64, h: 3.6 };
/** the Kanchipuram road: north -> the army -> the paddy -> past the camp -> the banyan avenue -> Pullalur -> south */
export const ROAD: [number, number][] = [[-8, 520], [-8, 170], [-6, 104], [-4, 40], [1, -18], [4, -62], [6, -96], [6, -140], [1, -202], [-10, -400], [-24, -650]];
export const ROAD_W = 5.2;
/** the banyan avenue: the stretch of the road lined with banyans (indices into ROAD's arc length, metres) */
export const AVENUE: [number, number] = [-60, -146];
/** the nullah (water-course) that bounds the rise on the east and north */
export const NULLAH: [number, number][] = [[60, -40], [52, -80], [47, -118], [49, -152], [60, -186], [86, -214], [134, -236], [200, -248]];
/** the irrigation tank (eri) north-west of the plain and its earthen bund on the east side */
export const TANK = { x: 132, z: 30, rx: 66, rz: 44, y: -0.62 };
export const BUND: [number, number][] = [[86, -22], [72, 6], [69, 34], [76, 62], [96, 86]];
/** the gopurams of Kanchipuram on the south horizon (x, z, total height, tiers, base width x depth); the first is the
 *  11-tier south rajagopuram of Ekambareswarar (seen from the north: its long back face) */
export type GopuramSpec = { x: number; z: number; h: number; tiers: number; w: number; d: number; yaw?: number };
export const GOPURAMS: GopuramSpec[] = [
  { x: -36, z: -668, h: 86, tiers: 11, w: 36, d: 23 },
  { x: 30, z: -712, h: 60, tiers: 9, w: 27, d: 18 },
  { x: -104, z: -704, h: 44, tiers: 7, w: 21, d: 14 },
  { x: 76, z: -652, h: 31, tiers: 5, w: 16, d: 11 },
  { x: -70, z: -640, h: 22, tiers: 4, w: 12, d: 9 },
];

// ---------------- polyline helpers ----------------
/** distance from (x, z) to a polyline, and the arc length of the closest point (s) */
export const polyNear = (x: number, z: number, P: [number, number][]) => {
  let best = Infinity, sBest = 0, acc = 0;
  for (let i = 0; i < P.length - 1; i++) {
    const [ax, az] = P[i], [bx, bz] = P[i + 1], ux = bx - ax, uz = bz - az, L2 = ux * ux + uz * uz, L = Math.sqrt(L2);
    const t = Math.max(0, Math.min(1, ((x - ax) * ux + (z - az) * uz) / (L2 || 1)));
    const d = Math.hypot(x - (ax + ux * t), z - (az + uz * t));
    if (d < best) { best = d; sBest = acc + t * L; }
    acc += L;
  }
  return { d: best, s: sBest };
};
export const distPoly = (x: number, z: number, P: [number, number][]) => polyNear(x, z, P).d;
/** a point on a polyline at arc length s (clamped) and its unit tangent */
export const polyAt = (P: [number, number][], s: number): { x: number; z: number; tx: number; tz: number } => {
  let acc = 0;
  for (let i = 0; i < P.length - 1; i++) {
    const [ax, az] = P[i], [bx, bz] = P[i + 1], L = Math.hypot(bx - ax, bz - az);
    if (s <= acc + L || i === P.length - 2) {
      const t = Math.max(0, Math.min(1, (s - acc) / (L || 1)));
      return { x: ax + (bx - ax) * t, z: az + (bz - az) * t, tx: (bx - ax) / (L || 1), tz: (bz - az) / (L || 1) };
    }
    acc += L;
  }
  const [x, z] = P[P.length - 1];
  return { x, z, tx: 0, tz: -1 };
};
export const polyLen = (P: [number, number][]) => { let a = 0; for (let i = 0; i < P.length - 1; i++) a += Math.hypot(P[i + 1][0] - P[i][0], P[i + 1][1] - P[i][1]); return a; };
/** arc length along the road of the point nearest to z = zq (the road runs north -> south) */
export const roadS = (zq: number) => {
  let acc = 0;
  for (let i = 0; i < ROAD.length - 1; i++) {
    const [, az] = ROAD[i], [, bz] = ROAD[i + 1], L = Math.hypot(ROAD[i + 1][0] - ROAD[i][0], bz - az);
    if (zq <= az && zq >= bz) return acc + ((az - zq) / ((az - bz) || 1)) * L;
    acc += L;
  }
  return acc;
};

/** paddy plots (x0, x1, z0, z1, kind): "rice" = young transplanted paddy over water, "flood" = a flooded plot being
 *  prepared (open water), "fallow" = stubble / dry grass */
export type Plot = [number, number, number, number, "rice" | "flood" | "fallow"];
const plotsIn = (x0: number, x1: number, z0: number, z1: number, nx: number, nz: number, seed: number, avoid?: (x: number, z: number) => boolean): Plot[] => {
  const r = rng(seed), out: Plot[] = [], dx = (x1 - x0) / nx, dz = (z1 - z0) / nz;
  for (let i = 0; i < nx; i++) for (let j = 0; j < nz; j++) {
    const a = x0 + i * dx + U(r, -1.5, 1.5) * (i ? 1 : 0), b = x0 + (i + 1) * dx, c = z0 + j * dz, d = z0 + (j + 1) * dz;
    if (avoid && avoid((a + b) / 2, (c + d) / 2)) continue;
    const k = r();
    out.push([a + 0.4, b - 0.4, c + 0.4, d - 0.4, k < 0.72 ? "rice" : k < 0.86 ? "flood" : "fallow"]);
  }
  return out;
};
const nearRoad = (x: number, z: number, w = 6) => distPoly(x, z, ROAD) < w;
export const PLOTS: Plot[] = [
  // between the army and the British camp, both sides of the road (the hook looks over these)
  ...plotsIn(-74, -12, -28, 12, 4, 3, 11, (x, z) => nearRoad(x, z, 7)),
  ...plotsIn(8, 62, -28, 12, 4, 3, 12, (x, z) => nearRoad(x, z, 7)),
  // below the tank bund, west
  ...plotsIn(64, 104, -70, -26, 2, 3, 13),
  // far east and north-east
  ...plotsIn(-210, -96, -70, 90, 5, 7, 14),
  ...plotsIn(-140, 60, 170, 290, 8, 4, 15, (x, z) => nearRoad(x, z, 8)),
  // south-east of the village, east of the avenue
  ...plotsIn(-100, -22, -186, -104, 4, 4, 16, (x, z) => nearRoad(x, z, 14)),
  // the far south plain (in front of the gopurams) and the far west
  ...plotsIn(-150, 160, -330, -250, 9, 3, 17, (x, z) => nearRoad(x, z, 8)),
  ...plotsIn(200, 330, -100, 120, 4, 6, 18),
];

// ---------------- the tank shape ----------------
/** signed "inside" measure of the tank: < 1 inside the water (an irregular ellipse) */
export const tankK = (x: number, z: number) => {
  const dx = (x - TANK.x) / TANK.rx, dz = (z - TANK.z) / TANK.rz, a = Math.atan2(dz, dx);
  return Math.hypot(dx, dz) / (1 + 0.1 * Math.sin(a * 3 + 0.6) + 0.06 * Math.sin(a * 5 + 2.1));
};

// =====================================================================================================================
// TERRAIN HEIGHT
// =====================================================================================================================
const base = (x: number, z: number) =>
  0.2 * Math.sin(x * 0.021 + 0.7) * Math.cos(z * 0.017 + 1.9) + 0.12 * Math.sin(x * 0.047 - z * 0.031 + 0.4) + 0.05 * Math.sin(x * 0.11 + z * 0.09);
/** inside-a-plot weight (1 inside, 0 outside, ~0.8 m soft edge) */
const plotW = (x: number, z: number, p: Plot) => {
  const e = Math.min(x - p[0], p[1] - x, z - p[2], p[3] - z);
  return sstep(-0.3, 0.6, e);
};
/** the rise: a broad, slightly domed plateau with soft shoulders */
export const riseK = (x: number, z: number) => {
  const d = Math.hypot(x - RISE.x, (z - RISE.z) * 1.12);
  return 1 - sstep(RISE.r0, RISE.r1, d);
};
/** the nullah bed depth profile at distance d from its centre line */
const NULLAH_D = 2.3;
const nullahK = (d: number) => 1 - sstep(2.0, 6.8, d);
/** terrain height (m) */
export const H = (x: number, z: number): number => {
  let h = base(x, z);
  // paddy plots are levelled and flooded a hand's depth below the bunds
  for (const p of PLOTS) {
    if (x < p[0] - 1 || x > p[1] + 1 || z < p[2] - 1 || z > p[3] + 1) continue;
    const w = plotW(x, z, p);
    if (w > 0) h = h + (-0.07 - h) * w;
  }
  // the rise
  const rk = riseK(x, z);
  if (rk > 0) h += RISE.h * rk + 0.25 * rk * Math.sin(x * 0.13) * Math.cos(z * 0.11);
  // the nullah cuts through everything
  const nd = distPoly(x, z, NULLAH);
  if (nd < 8) h -= NULLAH_D * nullahK(nd) * (1 + 0.15 * Math.sin(x * 0.2 + z * 0.13)) + 0.0;
  // the tank: a basin with a soft shore, the bund ridge on its east
  const tk = tankK(x, z);
  if (tk < 1.25) h += (-1.45 - h) * (1 - sstep(0.86, 1.08, tk));
  const bd = distPoly(x, z, BUND);
  if (bd < 12) h = Math.max(h, 2.6 * (1 - sstep(3.0, 10.5, bd)) + base(x, z) * 0.5);
  // the far plain rolls a little more (never seen up close)
  const R2 = Math.hypot(x - 20, z + 40);
  if (R2 > 420) h += 1.4 * sstep(420, 900, R2) * Math.sin(x * 0.006 + 1.2) * Math.cos(z * 0.005);
  return h;
};
/** a point on the ground (+ dy) */
export const on = (x: number, z: number, dy = 0): V3 => [x, H(x, z) + dy, z];
/** the nullah bed height at (x, z) (for its water strip) */
export const nullahBed = (x: number, z: number) => H(x, z);

// =====================================================================================================================
// THE PAINTED GROUND
// =====================================================================================================================
// layout weights map: 2048 x 2048 over [-LAY, LAY]^2 (0.49 m / texel); R = laterite earth, G = paddy, B = wet mud,
// A = dry grass. The base colour is green monsoon grass.
export const LAY = 500;
const LN = 2048;
const lay2tex = (x: number) => Math.floor(((x + LAY) / (2 * LAY)) * LN);
type Chan = Float32Array;
let layTexCache: THREE.DataTexture | null = null;
/** extra earth / mud stamps the set registers before the ground is built (camp grounds, cooking fires, cart tracks) */
export type Stamp = { x: number; z: number; r: number; ch: 0 | 1 | 2 | 3; k: number; sx?: number; rot?: number };
export const STAMPS: Stamp[] = [];
export const layoutTex = () => {
  if (layTexCache) return layTexCache;
  const E: Chan = new Float32Array(LN * LN), P: Chan = new Float32Array(LN * LN), M: Chan = new Float32Array(LN * LN), D: Chan = new Float32Array(LN * LN);
  const W = (2 * LAY) / LN, wx = (i: number) => -LAY + (i + 0.5) * W;
  const C = [E, P, M, D];
  /** rasterise a soft shape over its bounding box: f(x, z) -> 0..1 weight, max-combined into the channel */
  const raster = (ch: Chan, x0: number, x1: number, z0: number, z1: number, f: (x: number, z: number) => number) => {
    const i0 = Math.max(0, lay2tex(x0)), i1 = Math.min(LN - 1, lay2tex(x1)), j0 = Math.max(0, lay2tex(-z1)), j1 = Math.min(LN - 1, lay2tex(-z0));
    for (let j = j0; j <= j1; j++) {
      const z = -wx(j);
      for (let i = i0; i <= i1; i++) {
        const v = f(wx(i), z);
        if (v > 0) { const o = j * LN + i; if (v > ch[o]) ch[o] = v; }
      }
    }
  };
  // roads: laterite with soft verges (noise on the edge)
  const polyStroke = (ch: Chan, Pts: [number, number][], hw: number, soft: number, k = 1, wob = 0.8) => {
    for (let i = 0; i < Pts.length - 1; i++) {
      const [ax, az] = Pts[i], [bx, bz] = Pts[i + 1], pad = hw + soft + wob + 1;
      raster(ch, Math.min(ax, bx) - pad, Math.max(ax, bx) + pad, Math.min(az, bz) - pad, Math.max(az, bz) + pad, (x, z) => {
        const ux = bx - ax, uz = bz - az, L2 = ux * ux + uz * uz;
        const t = Math.max(0, Math.min(1, ((x - ax) * ux + (z - az) * uz) / (L2 || 1)));
        const d = Math.hypot(x - (ax + ux * t), z - (az + uz * t)) + wob * cn(x * 0.35, z * 0.35, 3);
        return k * (1 - sstep(hw - soft * 0.5, hw + soft, d));
      });
    }
  };
  polyStroke(E, ROAD, ROAD_W / 2, 1.3, 1, 0.9);
  // paddy plots (rice + flood both paint the paddy channel; the flooded plots get a water plane on top)
  for (const p of PLOTS) {
    const ch = p[4] === "fallow" ? D : P;
    raster(ch, p[0] - 1, p[1] + 1, p[2] - 1, p[3] + 1, (x, z) => sstep(-0.4, 0.5, Math.min(x - p[0], p[1] - x, z - p[2], p[3] - z)));
  }
  // the nullah: wet mud bed, raw laterite banks
  polyStroke(M, NULLAH, 2.6, 1.6, 1, 0.8);
  polyStroke(E, NULLAH, 6.6, 2.0, 0.85, 1.4);
  // the tank: a muddy shore ring and the bund's trodden top
  raster(M, TANK.x - TANK.rx * 1.3, TANK.x + TANK.rx * 1.3, TANK.z - TANK.rz * 1.3, TANK.z + TANK.rz * 1.3, (x, z) => { const k = tankK(x, z); return sstep(0.84, 0.95, k) * (1 - sstep(1.03, 1.16, k)); });
  polyStroke(E, BUND, 1.6, 1.4, 0.9, 0.6);
  polyStroke(D, BUND, 9.5, 2.5, 0.75, 1.5);
  // the rise: pasture of dry grass and green, its crown trodden bare
  raster(D, RISE.x - 75, RISE.x + 75, RISE.z - 75, RISE.z + 75, (x, z) => { const k = riseK(x, z); return 0.85 * sstep(0.02, 0.5, k) * (0.55 + 0.45 * cn(x * 0.05, z * 0.05, 9)); });
  raster(E, RISE.x - 40, RISE.x + 40, RISE.z - 40, RISE.z + 40, (x, z) => { const d = Math.hypot(x - RISE.x, z - RISE.z); return 0.8 * (1 - sstep(16, 27, d + 4 * cn(x * 0.08, z * 0.08, 4))); });
  // dry-grass patches scattered over the plain
  const r = rng(77);
  for (let i = 0; i < 140; i++) {
    const x = U(r, -LAY, LAY), z = U(r, -LAY, LAY), rad = U(r, 6, 28), k = U(r, 0.35, 0.8), sx = U(r, 0.6, 1.6);
    raster(D, x - rad * 2, x + rad * 2, z - rad * 2, z + rad * 2, (xx, zz) => k * (1 - sstep(rad * 0.4, rad, Math.hypot((xx - x) / sx, zz - z) + rad * 0.25 * cn(xx * 0.1, zz * 0.1, i))));
  }
  // bare earth patches (grazed / trodden) and mud puddle rims near the tracks
  for (let i = 0; i < 70; i++) {
    const x = U(r, -LAY * 0.7, LAY * 0.7), z = U(r, -LAY * 0.7, LAY * 0.7), rad = U(r, 3, 12), k = U(r, 0.3, 0.7);
    raster(E, x - rad * 2, x + rad * 2, z - rad * 2, z + rad * 2, (xx, zz) => k * (1 - sstep(rad * 0.3, rad, Math.hypot(xx - x, zz - z) + rad * 0.3 * cn(xx * 0.2, zz * 0.2, i))));
  }
  // registered stamps (camps, hearths, cart tracks, puddles)
  for (const s of STAMPS) {
    const sx = s.sx ?? 1, c = Math.cos(s.rot ?? 0), sn = Math.sin(s.rot ?? 0), pad = s.r * Math.max(1, sx) * 1.6;
    raster(C[s.ch], s.x - pad, s.x + pad, s.z - pad, s.z + pad, (x, z) => {
      const lx = (x - s.x) * c + (z - s.z) * sn, lz = -(x - s.x) * sn + (z - s.z) * c;
      const d = Math.hypot(lx / sx, lz) + s.r * 0.28 * cn(x * 0.15, z * 0.15, s.ch * 3 + 1);
      return s.k * (1 - sstep(s.r * 0.35, s.r, d));
    });
  }
  // pack (paddy wins over earth inside plots; dry grass yields to everything else)
  const data = new Uint8Array(LN * LN * 4);
  for (let o = 0; o < LN * LN; o++) {
    const p = P[o], e = E[o] * (1 - p * 0.9), m = M[o], d = D[o] * (1 - Math.max(e, p, m));
    data[o * 4] = Math.round(255 * e); data[o * 4 + 1] = Math.round(255 * p); data[o * 4 + 2] = Math.round(255 * m); data[o * 4 + 3] = Math.round(255 * d);
  }
  const t = new THREE.DataTexture(data, LN, LN, THREE.RGBAFormat, THREE.UnsignedByteType);
  t.colorSpace = THREE.NoColorSpace; t.wrapS = t.wrapT = THREE.ClampToEdgeWrapping;
  t.magFilter = THREE.LinearFilter; t.minFilter = THREE.LinearMipmapLinearFilter; t.generateMipmaps = true; t.flipY = false; t.anisotropy = 8;
  t.needsUpdate = true;
  layTexCache = t;
  return t;
};

// ---------------- detail textures (seamless; metres per tile in GROUND_TILE) ----------------
const wrap2 = (S: number, x: number, y: number, rad: number, fn: (x: number, y: number) => void) => {
  for (const ox of [0, -S, S]) for (const oy of [0, -S, S]) { const X = x + ox, Y = y + oy; if (X + rad > 0 && X - rad < S && Y + rad > 0 && Y - rad < S) fn(X, Y); }
};
const blotch = (g: G, x: number, y: number, rad: number, sx: number, rgb: string, a: number) => {
  g.save(); g.translate(x, y); g.scale(sx, 1);
  const gr = g.createRadialGradient(0, 0, 0, 0, 0, rad); gr.addColorStop(0, `rgba(${rgb},${a})`); gr.addColorStop(1, `rgba(${rgb},0)`);
  g.fillStyle = gr; g.fillRect(-rad, -rad, rad * 2, rad * 2); g.restore();
};
/** metres per tile of the five ground textures (grass, earth, paddy, mud, dry) */
export const GROUND_TILE = [7, 6, 4.5, 5, 7];
/** monsoon grass: lush, short, a few clover / flower dots */
const grassTex = () => ctex("plGrass", 1024, 1024, (g, r) => {
  const S = 1024;
  g.fillStyle = "#6a8a4c"; g.fillRect(0, 0, S, S);
  for (let i = 0; i < 60; i++) { const x = r() * S, y = r() * S, rad = U(r, 60, 200), k = r(); wrap2(S, x, y, rad * 1.5, (X, Y) => blotch(g, X, Y, rad, 1.4, k < 0.45 ? "138,160,92" : k < 0.8 ? "70,98,58" : "158,150,104", k < 0.45 ? 0.22 : 0.18)); }
  g.lineCap = "round";
  for (let i = 0; i < 5200; i++) {
    const x = r() * S, y = r() * S, l = U(r, 7, 16), a = -Math.PI / 2 + U(r, -0.6, 0.6), k = r();
    g.strokeStyle = k < 0.5 ? "rgba(136,168,98,0.55)" : k < 0.85 ? "rgba(62,94,54,0.45)" : "rgba(176,180,124,0.5)"; g.lineWidth = U(r, 1.6, 2.6);
    wrap2(S, x, y, l, (X, Y) => { g.beginPath(); g.moveTo(X, Y); g.lineTo(X + Math.cos(a) * l, Y + Math.sin(a) * l); g.stroke(); });
  }
  for (let i = 0; i < 160; i++) { const x = r() * S, y = r() * S; g.fillStyle = pick(r, ["rgba(255,236,120,0.9)", "rgba(250,250,240,0.85)", "rgba(220,160,220,0.7)"]); g.beginPath(); g.arc(x, y, U(r, 2, 3.4), 0, TAU); g.fill(); }
});
/** red laterite earth: trodden, laterite nodules, hoof and foot prints, grass tufts at random */
const earthTex = () => ctex("plEarth", 1024, 1024, (g, r) => {
  const S = 1024;
  g.fillStyle = "#a96c55"; g.fillRect(0, 0, S, S);
  for (let i = 0; i < 70; i++) { const x = r() * S, y = r() * S, rad = U(r, 50, 190), k = r(); wrap2(S, x, y, rad * 1.5, (X, Y) => blotch(g, X, Y, rad, 1.5, k < 0.4 ? "196,142,116" : k < 0.75 ? "132,80,62" : "176,150,124", 0.2)); }
  for (let i = 0; i < 120; i++) { // prints
    const x = r() * S, y = r() * S, a = r() * TAU;
    g.save(); g.translate(x, y); g.rotate(a); g.fillStyle = "rgba(120,58,36,0.25)"; g.beginPath(); g.ellipse(0, 0, U(r, 6, 10), U(r, 9, 15), 0, 0, TAU); g.fill(); g.restore();
  }
  for (let i = 0; i < 1500; i++) { // nodules / gravel
    const x = r() * S, y = r() * S, s = U(r, 1.5, 5);
    g.fillStyle = "rgba(90,40,26,0.45)"; g.beginPath(); g.ellipse(x + 1.2, y + 1.6, s, s * 0.75, 0, 0, TAU); g.fill();
    g.fillStyle = pick(r, ["rgba(140,74,54,0.95)", "rgba(184,116,86,0.9)", "rgba(104,56,42,0.9)", "rgba(214,172,136,0.8)"]); g.beginPath(); g.ellipse(x, y, s, s * 0.75, 0, 0, TAU); g.fill();
  }
  g.lineCap = "round";
  for (let i = 0; i < 40; i++) { // stray grass tufts
    const x = r() * S, y = r() * S;
    for (let k = 0; k < 8; k++) { g.strokeStyle = "rgba(108,140,62,0.7)"; g.lineWidth = 2; const a = -Math.PI / 2 + U(r, -0.8, 0.8), l = U(r, 8, 16); g.beginPath(); g.moveTo(x, y); g.lineTo(x + Math.cos(a) * l, y + Math.sin(a) * l); g.stroke(); }
  }
  g.strokeStyle = "rgba(110,52,32,0.35)"; g.lineWidth = 1.5;
  for (let i = 0; i < 26; i++) { let x = r() * S, y = r() * S; g.beginPath(); g.moveTo(x, y); for (let k = 0; k < 5; k++) { x += U(r, -18, 18); y += U(r, -18, 18); g.lineTo(x, y); } g.stroke(); }
});
/** young transplanted paddy: clumps in rows over muddy, sky-tinted water */
const paddyTex = () => ctex("plPaddy", 1024, 1024, (g, r) => {
  const S = 1024;
  const gr = g.createLinearGradient(0, 0, S, S); gr.addColorStop(0, "#7d9a8c"); gr.addColorStop(1, "#6f8c80");
  g.fillStyle = gr; g.fillRect(0, 0, S, S);
  for (let i = 0; i < 40; i++) { const x = r() * S, y = r() * S, rad = U(r, 60, 160); wrap2(S, x, y, rad * 1.4, (X, Y) => blotch(g, X, Y, rad, 1.4, r() < 0.5 ? "170,200,214" : "96,90,64", 0.25)); }
  // rows (u) of clumps every ~23 cm (4.5 m tile / 20 rows), clumps every ~20 cm along the row
  const rows = 20, per = 22;
  g.lineCap = "round";
  for (let j = 0; j < rows; j++) for (let i = 0; i < per; i++) {
    const cx = ((i + 0.5) / per) * S + U(r, -5, 5), cy = ((j + 0.5) / rows) * S + U(r, -4, 4), n = 9;
    g.fillStyle = "rgba(60,80,44,0.35)"; g.beginPath(); g.ellipse(cx + 3, cy + 5, 12, 7, 0, 0, TAU); g.fill();
    for (let k = 0; k < n; k++) {
      const a = (k / n) * TAU + U(r, -0.3, 0.3), l = U(r, 10, 20);
      g.strokeStyle = pick(r, ["#80a45a", "#6c944e", "#92b468", "#5f8848"]); g.lineWidth = U(r, 2.4, 3.6);
      wrap2(S, cx, cy, 24, (X, Y) => { g.beginPath(); g.moveTo(X, Y); g.lineTo(X + Math.cos(a) * l, Y + Math.sin(a) * l * 0.8); g.stroke(); });
    }
  }
  for (let i = 0; i < 300; i++) { g.fillStyle = "rgba(235,245,250,0.5)"; g.fillRect(r() * S, r() * S, U(r, 3, 9), 1.5); }
});
/** wet laterite mud: dark, glossy puddle glints, footprints */
const mudTex = () => ctex("plMud", 1024, 1024, (g, r) => {
  const S = 1024;
  g.fillStyle = "#784a3c"; g.fillRect(0, 0, S, S);
  for (let i = 0; i < 50; i++) { const x = r() * S, y = r() * S, rad = U(r, 40, 140), k = r(); wrap2(S, x, y, rad * 1.5, (X, Y) => blotch(g, X, Y, rad, 1.5, k < 0.5 ? "60,34,26" : "150,90,64", 0.25)); }
  for (let i = 0; i < 26; i++) { const x = r() * S, y = r() * S, rad = U(r, 14, 46); wrap2(S, x, y, rad * 1.6, (X, Y) => { g.fillStyle = "rgba(130,150,160,0.5)"; g.beginPath(); g.ellipse(X, Y, rad * 1.5, rad * 0.7, U(r, 0, 3), 0, TAU); g.fill(); g.fillStyle = "rgba(220,232,240,0.35)"; g.beginPath(); g.ellipse(X - rad * 0.3, Y - rad * 0.2, rad * 0.6, rad * 0.18, 0, 0, TAU); g.fill(); }); }
  for (let i = 0; i < 160; i++) { const x = r() * S, y = r() * S, a = r() * TAU; g.save(); g.translate(x, y); g.rotate(a); g.fillStyle = "rgba(50,26,18,0.4)"; g.beginPath(); g.ellipse(0, 0, 7, 12, 0, 0, TAU); g.fill(); g.restore(); }
});
/** dry grass / fallow stubble */
const dryTex = () => ctex("plDry", 1024, 1024, (g, r) => {
  const S = 1024;
  g.fillStyle = "#b2a26e"; g.fillRect(0, 0, S, S);
  for (let i = 0; i < 50; i++) { const x = r() * S, y = r() * S, rad = U(r, 60, 200), k = r(); wrap2(S, x, y, rad * 1.5, (X, Y) => blotch(g, X, Y, rad, 1.4, k < 0.4 ? "214,186,110" : k < 0.75 ? "150,150,80" : "170,120,80", 0.22)); }
  g.lineCap = "round";
  for (let i = 0; i < 4200; i++) {
    const x = r() * S, y = r() * S, l = U(r, 8, 18), a = -Math.PI / 2 + U(r, -0.9, 0.9), k = r();
    g.strokeStyle = k < 0.5 ? "rgba(230,206,130,0.6)" : k < 0.8 ? "rgba(140,120,64,0.5)" : "rgba(130,150,74,0.55)"; g.lineWidth = U(r, 1.5, 2.4);
    wrap2(S, x, y, l, (X, Y) => { g.beginPath(); g.moveTo(X, Y); g.lineTo(X + Math.cos(a) * l, Y + Math.sin(a) * l); g.stroke(); });
  }
});
/** macro tint (multiplier around 1): broad greener / yellower / redder patches; 1 px = 1.25 m at 160 m per tile */
const macroTex = () => ctex("plMacro", 256, 256, (g, r) => {
  const S = 256;
  g.fillStyle = "#808080"; g.fillRect(0, 0, S, S);
  for (let i = 0; i < 90; i++) { const x = r() * S, y = r() * S, rad = U(r, 14, 60), k = r(); wrap2(S, x, y, rad * 1.5, (X, Y) => blotch(g, X, Y, rad, 1.3, k < 0.33 ? "100,130,70" : k < 0.66 ? "150,140,90" : "128,110,96", 0.5)); }
  for (let i = 0; i < 400; i++) { const x = r() * S, y = r() * S; g.fillStyle = r() < 0.5 ? "rgba(150,150,150,0.25)" : "rgba(100,100,100,0.25)"; g.fillRect(x, y, U(r, 2, 6), U(r, 2, 6)); }
});

const GROUND_DECL = /* glsl */ `
uniform sampler2D gLay, gT0, gT1, gT2, gT3, gT4, gMac;
uniform vec4 gTileA; uniform float gTileB; uniform float gLayS;
varying vec3 vGw;`;
const GROUND_SPLAT = /* glsl */ `
{
  vec2 gp = vGw.xz;
  vec2 luv = vec2( gp.x / ( 2.0 * gLayS ) + 0.5, 0.5 - gp.y / ( 2.0 * gLayS ) );
  vec4 w = texture2D( gLay, luv );
  vec3 c0 = texture2D( gT0, gp / gTileA.x ).rgb;
  vec3 c1 = texture2D( gT1, gp / gTileA.y ).rgb;
  vec3 c2 = texture2D( gT2, gp / gTileA.z ).rgb;
  vec3 c3 = texture2D( gT3, gp / gTileA.w ).rgb;
  vec3 c4 = texture2D( gT4, gp / gTileB ).rgb;
  // a second, rotated grass / earth sample breaks the tiling at mid distance
  vec2 gq = mat2( 0.8, -0.6, 0.6, 0.8 ) * gp;
  c0 = mix( c0, texture2D( gT0, gq / ( gTileA.x * 2.7 ) ).rgb, 0.35 );
  c1 = mix( c1, texture2D( gT1, gq / ( gTileA.y * 2.3 ) ).rgb, 0.3 );
  // height-blend: the detail luminance sharpens the transitions into ragged natural edges
  float l0 = dot( c0, vec3( 0.33 ) ), l1 = dot( c1, vec3( 0.33 ) );
  float we = clamp( ( w.r - 0.5 ) * 1.6 + 0.5 + ( l1 - l0 ) * 0.9, 0.0, 1.0 ) * step( 0.004, w.r );
  float wp = smoothstep( 0.15, 0.85, w.g );
  float wm = smoothstep( 0.1, 0.9, w.b );
  float wd = smoothstep( 0.05, 0.95, w.a );
  vec3 col = mix( c0, c4, wd );
  col = mix( col, c2, wp );
  col = mix( col, c1, we );
  col = mix( col, c3, wm );
  vec3 mac = texture2D( gMac, gp / 160.0 ).rgb * 2.0;
  col *= mix( vec3( 1.0 ), mac, 0.55 );
  diffuseColor.rgb *= col;
}`;
let groundMatCache: THREE.MeshLambertMaterial | null = null;
/** the splatted ground material (LOOK v2 two-tone + the splat) */
export const groundMat = () => {
  if (groundMatCache) return groundMatCache;
  const m = twoTone(new THREE.MeshLambertMaterial({ color: "#ffffff" }), 1, { rough: 0.95, spec: 0.02 });
  const prev = m.onBeforeCompile;
  const U2 = {
    gLay: { value: layoutTex() }, gT0: { value: grassTex() }, gT1: { value: earthTex() }, gT2: { value: paddyTex() }, gT3: { value: mudTex() }, gT4: { value: dryTex() },
    gMac: { value: macroTex() }, gTileA: { value: new THREE.Vector4(GROUND_TILE[0], GROUND_TILE[1], GROUND_TILE[2], GROUND_TILE[3]) }, gTileB: { value: GROUND_TILE[4] }, gLayS: { value: LAY },
  };
  m.onBeforeCompile = (sh, rr) => {
    prev.call(m, sh, rr);
    Object.assign(sh.uniforms, U2);
    sh.vertexShader = sh.vertexShader
      .replace("#include <common>", "#include <common>\nvarying vec3 vGw;")
      .replace("#include <project_vertex>", "#include <project_vertex>\nvGw = ( modelMatrix * vec4( transformed, 1.0 ) ).xyz;");
    sh.fragmentShader = sh.fragmentShader
      .replace("#include <map_pars_fragment>", "#include <map_pars_fragment>\n" + GROUND_DECL)
      .replace("#include <map_fragment>", "#include <map_fragment>\n" + GROUND_SPLAT);
  };
  const prevKey = m.customProgramCacheKey.bind(m);
  m.customProgramCacheKey = () => "plainGround1_" + prevKey();
  groundMatCache = m;
  return m;
};

/** the terrain mesh: a tensor grid, dense (0.8 m) over the action, 3-6 m further out; analytic smooth normals */
export const terrainGeo = () => {
  const axis = (lo: number, a: number, b: number, hi: number, fine: number) => {
    const out: number[] = [];
    for (let x = lo; x < a; x += Math.max(fine, Math.min(8, (a - x) * 0.08 + fine * 2))) out.push(x);
    for (let x = a; x < b; x += fine) out.push(x);
    for (let x = b; x <= hi; x += Math.max(fine, Math.min(8, (x - b) * 0.08 + fine * 2))) out.push(x);
    if (out[out.length - 1] < hi) out.push(hi);
    return out;
  };
  const xs = axis(-520, -90, 150, 520, 0.9), zs = axis(-560, -235, 125, 520, 0.9);
  const nx = xs.length, nz = zs.length, pos = new Float32Array(nx * nz * 3), nor = new Float32Array(nx * nz * 3), uv = new Float32Array(nx * nz * 2);
  const hgt = new Float32Array(nx * nz);
  for (let j = 0; j < nz; j++) for (let i = 0; i < nx; i++) hgt[j * nx + i] = H(xs[i], zs[j]);
  for (let j = 0; j < nz; j++) for (let i = 0; i < nx; i++) {
    const o = j * nx + i, x = xs[i], z = zs[j];
    pos[o * 3] = x; pos[o * 3 + 1] = hgt[o]; pos[o * 3 + 2] = z;
    const i0 = Math.max(0, i - 1), i1 = Math.min(nx - 1, i + 1), j0 = Math.max(0, j - 1), j1 = Math.min(nz - 1, j + 1);
    const dhx = (hgt[j * nx + i1] - hgt[j * nx + i0]) / (xs[i1] - xs[i0]), dhz = (hgt[j1 * nx + i] - hgt[j0 * nx + i]) / (zs[j1] - zs[j0]);
    const n = V(-dhx, 1, -dhz).normalize();
    nor[o * 3] = n.x; nor[o * 3 + 1] = n.y; nor[o * 3 + 2] = n.z;
    uv[o * 2] = x / 10; uv[o * 2 + 1] = z / 10;
  }
  const idx = new Uint32Array((nx - 1) * (nz - 1) * 6);
  let k = 0;
  for (let j = 0; j < nz - 1; j++) for (let i = 0; i < nx - 1; i++) {
    const a = j * nx + i, b = a + 1, c = a + nx, d = c + 1;
    // up-facing winding (z grows with j): a, c, b / b, c, d
    idx[k++] = a; idx[k++] = c; idx[k++] = b; idx[k++] = b; idx[k++] = c; idx[k++] = d;
  }
  const g = new THREE.BufferGeometry();
  g.setAttribute("position", new THREE.BufferAttribute(pos, 3)); g.setAttribute("normal", new THREE.BufferAttribute(nor, 3)); g.setAttribute("uv", new THREE.BufferAttribute(uv, 2));
  g.setIndex(new THREE.BufferAttribute(idx, 1));
  g.computeBoundingSphere();
  return g;
};
/** the far ground ring beyond the terrain grid (to the band), flat-ish, the same splat material (clamped layout) */
export const farGroundGeo = () => {
  const g = new THREE.RingGeometry(500, 1600, 96, 4).rotateX(-Math.PI / 2);
  const p = g.attributes.position as THREE.BufferAttribute;
  for (let i = 0; i < p.count; i++) p.setY(i, -0.6 + 1.2 * Math.sin(p.getX(i) * 0.006) * Math.cos(p.getZ(i) * 0.005));
  g.computeVertexNormals();
  return g;
};

/** bund (raised earth ridge) along a segment: a soft rounded strip on the ground (laterite + grass) */
export const bundMat = () => lam("plBund", () => ({ map: bundTex() }), { rough: 0.95 });
const bundTex = () => ctex("plBundT", 512, 256, (g, r) => {
  g.fillStyle = "#93683f"; g.fillRect(0, 0, 512, 256);
  for (let i = 0; i < 30; i++) blotch(g, r() * 512, r() * 256, U(r, 30, 80), 1.6, r() < 0.5 ? "120,150,70" : "170,100,64", 0.35);
  g.lineCap = "round";
  for (let i = 0; i < 900; i++) { const x = r() * 512, y = r() * 256, a = -Math.PI / 2 + U(r, -0.7, 0.7), l = U(r, 6, 14); g.strokeStyle = r() < 0.6 ? "rgba(110,150,64,0.75)" : "rgba(196,180,100,0.6)"; g.lineWidth = 2; g.beginPath(); g.moveTo(x, y); g.lineTo(x + Math.cos(a) * l, y + Math.sin(a) * l); g.stroke(); }
});
