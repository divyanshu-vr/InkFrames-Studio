// ROCKETS FORK (owner SETS-WORLD): copied unchanged from src/videos/colachel_lab/waves.ts (the Colachel look-dev the user
// approved; procedural ship v2 = shorts/rockets/research/SHIP_V2.md), only the imports point at this engine. Keep it
// deterministic and frame-driven: no clocks, no Math.random, nothing carried between frames.
//
// Deterministic Gerstner waves (colachel look-dev). ONE table drives the GPU displacement (ocean.ts reads WAVE_U and
// WAVE_GLSL) and the CPU sampler (heightAt / surfaceAt), so a ship bobs on exactly the water that is drawn.
// Time is story seconds = frame / 30: no clock, no Math.random, nothing carried between frames.
// Deep-water dispersion: omega = sqrt(g k), so long swells run fast and short chop slow, like real water.
// Every wave fades out with distance from the lens (fadeL x its wavelength): far water keeps only the long swells
// (no vertex aliasing on the polar grid), and the CPU sampler applies the same fade for the same lens.

export type Wave = {
  /** direction of travel, degrees: 0 = toward -z (onshore, toward the coast), +90 = toward +x */
  deg: number;
  /** wavelength (m), amplitude (m), horizontal chop 0..1 (Gerstner steepness share), phase (rad) */
  L: number; A: number; chop: number; ph: number;
};
const G = 9.81;
/** monsoon-day sea: a long onshore swell, a cross swell and wind chop (sum of k A chop < 0.5: no looping crests) */
export const SEA_DAY: Wave[] = [
  { deg: 8, L: 74, A: 0.55, chop: 0.55, ph: 0.0 },
  { deg: -24, L: 47, A: 0.36, chop: 0.6, ph: 1.7 },
  { deg: 31, L: 29, A: 0.22, chop: 0.65, ph: 4.1 },
  { deg: -6, L: 17.5, A: 0.12, chop: 0.7, ph: 2.6 },
  { deg: 52, L: 11, A: 0.07, chop: 0.7, ph: 5.3 },
  { deg: -47, L: 7.2, A: 0.045, chop: 0.7, ph: 0.9 },
  { deg: 19, L: 4.6, A: 0.028, chop: 0.75, ph: 3.3 },
  { deg: -71, L: 3.1, A: 0.018, chop: 0.75, ph: 4.8 },
];
/** night storm: steeper, bigger, more chaotic (bonus variant) */
export const SEA_STORM: Wave[] = [
  { deg: 14, L: 96, A: 1.9, chop: 0.75, ph: 0.0 },
  { deg: -28, L: 61, A: 1.1, chop: 0.8, ph: 1.7 },
  { deg: 38, L: 37, A: 0.62, chop: 0.8, ph: 4.1 },
  { deg: -9, L: 22, A: 0.34, chop: 0.85, ph: 2.6 },
  { deg: 60, L: 13, A: 0.18, chop: 0.85, ph: 5.3 },
  { deg: -52, L: 8.4, A: 0.1, chop: 0.85, ph: 0.9 },
  { deg: 21, L: 5.2, A: 0.06, chop: 0.85, ph: 3.3 },
  { deg: -75, L: 3.4, A: 0.035, chop: 0.85, ph: 4.8 },
];
export const NW = 8;
/** fade window of each wave: full amplitude up to fadeA x L from the lens, gone at fadeB x L */
const FADE_A = 14, FADE_B = 34;

/** uniforms shared by every ocean material (one sea per page) */
export const WAVE_U = {
  uW: { value: Array.from({ length: NW }, () => [0, 0, 0, 0]).flat() as number[] },   // dx, dz, k, omega
  uW2: { value: Array.from({ length: NW }, () => [0, 0, 0, 0]).flat() as number[] },  // A, chop, phase, L
  uT: { value: 0 },
  uAmp: { value: 1 },
  uLens: { value: [0, 0] as number[] },  // lens xz for the distance fade
};
let SEA: Wave[] = SEA_DAY;
let AMP = 1;
/** choose the sea (table + global amplitude); call before sampling and before the frame renders */
export const setSea = (waves: Wave[], amp = 1) => {
  SEA = waves; AMP = amp;
  const a = WAVE_U.uW.value, b = WAVE_U.uW2.value;
  waves.slice(0, NW).forEach((w, i) => {
    const r = (w.deg * Math.PI) / 180, dx = Math.sin(r), dz = -Math.cos(r), k = (2 * Math.PI) / w.L;
    a.splice(i * 4, 4, dx, dz, k, Math.sqrt(G * k));
    b.splice(i * 4, 4, w.A, w.chop, w.ph, w.L);
  });
  WAVE_U.uAmp.value = amp;
};
setSea(SEA_DAY);

/** shore damping: waves die out over the last `band` metres before the coast (dShore = seaward distance) */
export const SHORE_BAND = 160;
const shoreK = (dShore: number) => Math.min(1, Math.max(0, dShore / SHORE_BAND)) ** 0.7;

export type Surf = { x: number; y: number; z: number; nx: number; ny: number; nz: number; jac: number };
/** the displaced surface point whose UNDISPLACED grid position is (x0, z0), at time t, seen from lens (lx, lz) */
export const surfaceAt = (x0: number, z0: number, t: number, lx = x0, lz = z0, dShore = 1e9): Surf => {
  let dx = 0, dy = 0, dz = 0;
  let txx = 1, txy = 0, txz = 0, tzx = 0, tzy = 0, tzz = 1; // tangents dP/dx0, dP/dz0
  const dist = Math.hypot(x0 - lx, z0 - lz), sk = shoreK(dShore) * AMP;
  const a = WAVE_U.uW.value, b = WAVE_U.uW2.value;
  for (let i = 0; i < NW; i++) {
    const wx = a[i * 4], wz = a[i * 4 + 1], k = a[i * 4 + 2], om = a[i * 4 + 3];
    const L = b[i * 4 + 3], fade = 1 - smooth01((dist - FADE_A * L) / ((FADE_B - FADE_A) * L));
    const A = b[i * 4] * fade * sk, Q = b[i * 4 + 1];
    if (A <= 0) continue;
    const th = k * (wx * x0 + wz * z0) - om * t + b[i * 4 + 2], s = Math.sin(th), c = Math.cos(th);
    dx += Q * A * wx * c; dz += Q * A * wz * c; dy += A * s;
    const kA = k * A;
    txx -= Q * kA * wx * wx * s; txy += kA * wx * c; txz -= Q * kA * wx * wz * s;
    tzx -= Q * kA * wx * wz * s; tzy += kA * wz * c; tzz -= Q * kA * wz * wz * s;
  }
  // normal = dP/dz0 x dP/dx0 (points up)
  let nx = tzy * txz - tzz * txy, ny = tzz * txx - tzx * txz, nz = tzx * txy - tzy * txx;
  const n = Math.hypot(nx, ny, nz) || 1; nx /= n; ny /= n; nz /= n;
  return { x: x0 + dx, y: dy, z: z0 + dz, nx, ny, nz, jac: txx * tzz - txz * tzx };
};
const smooth01 = (v: number) => { const x = Math.min(1, Math.max(0, v)); return x * x * (3 - 2 * x); };

/** water height at WORLD (x, z): inverts the horizontal Gerstner shift by fixed-point iteration (4 steps) */
export const heightAt = (x: number, z: number, t: number, lx = x, lz = z, dShore = 1e9) => {
  let x0 = x, z0 = z, s = surfaceAt(x0, z0, t, lx, lz, dShore);
  for (let i = 0; i < 4; i++) { x0 -= s.x - x; z0 -= s.z - z; s = surfaceAt(x0, z0, t, lx, lz, dShore); }
  return s;
};

/** GLSL: the same sum on the GPU. Needs WAVE_U uniforms. gerstner(p0, lensDist, shore) -> displacement, normal, jacobian */
export const WAVE_GLSL = /* glsl */ `
uniform float uW[${NW * 4}];
uniform float uW2[${NW * 4}];
uniform float uT;
uniform float uAmp;
uniform float uLens[2];
vec3 gerstner(vec2 p, float dist, float sk, out vec3 nrm, out float jac) {
  vec3 d = vec3(0.0);
  vec3 tx = vec3(1.0, 0.0, 0.0), tz = vec3(0.0, 0.0, 1.0);
  for (int i = 0; i < ${NW}; i++) {
    float wx = uW[i * 4], wz = uW[i * 4 + 1], k = uW[i * 4 + 2], om = uW[i * 4 + 3];
    float L = uW2[i * 4 + 3];
    float fade = 1.0 - smoothstep(${FADE_A.toFixed(1)} * L, ${FADE_B.toFixed(1)} * L, dist);
    float A = uW2[i * 4] * fade * sk * uAmp, Q = uW2[i * 4 + 1];
    float th = k * (wx * p.x + wz * p.y) - om * uT + uW2[i * 4 + 2];
    float s = sin(th), c = cos(th), kA = k * A;
    d += vec3(Q * A * wx * c, A * s, Q * A * wz * c);
    tx += vec3(-Q * kA * wx * wx * s, kA * wx * c, -Q * kA * wx * wz * s);
    tz += vec3(-Q * kA * wx * wz * s, kA * wz * c, -Q * kA * wz * wz * s);
  }
  nrm = normalize(cross(tz, tx));
  jac = tx.x * tz.z - tx.z * tz.x;
  return d;
}`;

/** the water under (x, z) at story time t, PURE (SETS-WORLD): the table and amplitude are passed in, never the shared
 *  WAVE_U state the sea stage rewrites every frame. Same sum as scenes/shotkit.ts swellAt (CAMERA's lens sampler), so
 *  a pose built on it agrees with the scenes' cameras exactly: height (m) and slope (dh/dx, dh/dz), averaged over a
 *  footprint of radius `size` m (5 taps) */
export const swellPure = (waves: Wave[], amp: number, x: number, z: number, t: number, size = 0.01) => {
  let h = 0, sx = 0, sz = 0;
  const pts: [number, number][] = [[0, 0], [size, 0], [-size, 0], [0, size], [0, -size]];
  for (const [ox, oz] of pts) for (const w of waves) {
    const r = (w.deg * Math.PI) / 180, dx = Math.sin(r), dz = -Math.cos(r), k = (2 * Math.PI) / w.L, om = Math.sqrt(G * k);
    const th = k * (dx * (x + ox) + dz * (z + oz)) - om * t + w.ph, A = (w.A * amp) / pts.length;
    h += A * Math.sin(th); sx += A * k * dx * Math.cos(th); sz += A * k * dz * Math.cos(th);
  }
  return { h, sx, sz };
};
