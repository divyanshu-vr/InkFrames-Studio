// LOOK v2: image-based lighting and the per-light "look" table every set inherits (owner LOOK).
//
// HDRIs (public/tughlaq/hdri, CC0 Poly Haven, see SOURCES.md) are parsed ONCE on the CPU (no renderer needed, so the
// result is a plain DataTexture that every canvas / WebGL context uploads for itself):
//   - downsampled to 256 x 128, normalised so the mean sky/ground radiance is 1 (the sun is clipped first);
//   - SPECULAR: 6 pre-blurred levels (roughness 0, .2 ... 1; spherical Gaussian blur done as 3 box passes along
//     longitude, widened by 1/cos(latitude), then along latitude across the poles) stacked in one RGBA half-float
//     atlas (256 x 768). shade.ts samples it with the reflected direction (metals, glossy paint, fresnel sheen);
//   - DIFFUSE: 9 spherical-harmonic irradiance coefficients of the sun-clipped map, normalised so that a horizontal
//     normal sees luminance 1. shade.ts multiplies the light preset's shade colour by this SHAPE (up-facing brighter,
//     undersides darker, the HDRI's warm/cool hue a little), so lights.ts presets keep their meaning;
//   - the brightest direction (sun / window): lookFrame() turns the HDRI about +y so it sits on the shot's sun.
// ENV_LOOK holds the per-light look values (ambient, wrap, specular, ground bounce, height haze, sun shafts, AO, shadow
// softness, world contour). Unknown lights fall back to a preset chosen by sun elevation, so new lights just work.
// lookFrame() (called by world.ts once per frame, after the TONE / CHAR uniforms) writes everything and snapshots the
// global uniforms per scene; scene.onBeforeRender re-applies the snapshot, so the two dissolve canvases never render
// with each other's light.
import * as THREE from "three";
import { HDRLoader } from "three/examples/jsm/loaders/HDRLoader.js";
import { staticFile } from "remotion";
import { TONE, CHAR, GLOW, LOOKU, LOOK_LEGACY } from "./shade";
import { CARD_K } from "./cardshade";

export const HDRI = {
  corridor: "large_corridor_1k.hdr",   // warm afternoon interior, arched windows (HALL)
  field: "kloppenheim_05_1k.hdr",      // dry field at midday (VILLAGE)
  ridge: "kiara_8_sunset_1k.hdr",      // low golden sun over rocky ridges (FORT golden)
  plains: "plains_sunset_1k.hdr",      // sun on the horizon over dry grassland (FORT sunset)
  room: "small_empty_room_1_1k.hdr",   // neutral daylight room (SCHOOL)
} as const;
export type HdriName = keyof typeof HDRI;

/** atlas geometry (shade.ts reads the same numbers through defines) */
export const ENV_W = 256, ENV_H = 128, ENV_LEV = 6;
/** angular std (rad) of the blur of level i: roughness r = i / (ENV_LEV - 1) */
const SIGMA = (r: number) => 0.03 + 0.85 * r * r;
const SPEC_CAP = 16, DIFF_CAP = 3;

export type EnvData = {
  name: string;
  tex: THREE.DataTexture;
  /** shader-ready SH coefficients (irradiance, normalised: horizontal normal -> luminance 1) */
  sh: THREE.Vector3[];
  /** brightest direction of the map (rad): longitude atan2(z, x) and elevation */
  sunPhi: number; sunEl: number;
  /** irradiance luminance up / down relative to a horizontal normal (info) */
  up: number; down: number;
};

// ---------------- CPU processing ----------------
const LUM = (r: number, g: number, b: number) => 0.2126 * r + 0.7152 * g + 0.0722 * b;
const rowEl = (j: number, H: number) => (0.5 - (j + 0.5) / H) * Math.PI;           // row 0 = straight up
const colPhi = (i: number, W: number) => ((i + 0.5) / W - 0.5) * 2 * Math.PI;

/** 3 box passes along a cyclic row (wrap) approximating a Gaussian of std s (texels) */
const blurRow = (src: Float32Array, W: number, s: number, tmp: Float32Array) => {
  if (s < 0.35) return;
  if (s > W / 2.2) { // wider than the row: the row average
    for (let c = 0; c < 4; c++) { let a = 0; for (let i = 0; i < W; i++) a += src[i * 4 + c]; a /= W; for (let i = 0; i < W; i++) src[i * 4 + c] = a; }
    return;
  }
  const r = Math.max(1, Math.round((Math.sqrt(4 * s * s + 1) - 1) / 2)), n = 2 * r + 1; // 3 boxes of width n: var = 3 (n^2 - 1) / 12
  for (let pass = 0; pass < 3; pass++) {
    for (let c = 0; c < 4; c++) {
      let acc = 0;
      for (let k = -r; k <= r; k++) acc += src[(((k % W) + W) % W) * 4 + c];
      for (let i = 0; i < W; i++) {
        tmp[i * 4 + c] = acc / n;
        acc += src[(((i + r + 1) % W) * 4) + c] - src[((((i - r) % W) + W) % W) * 4 + c];
      }
    }
    src.set(tmp.subarray(0, W * 4));
  }
};
/** 3 box passes along every column of a W x H map, continuing over the poles onto the opposite meridian */
const blurCols = (img: Float32Array, W: number, H: number, s: number) => {
  if (s < 0.35) return;
  const r = Math.max(1, Math.round((Math.sqrt(4 * s * s + 1) - 1) / 2)), n = 2 * r + 1, pad = Math.min(3 * r + 2, H);
  const L = H + 2 * pad, a = new Float32Array(L * 4), b = new Float32Array(L * 4);
  for (let i = 0; i < W; i++) {
    const io = (i + W / 2) % W;
    for (let k = 0; k < L; k++) {
      let j = k - pad, col = i;
      if (j < 0) { j = -j - 1; col = io; } else if (j >= H) { j = 2 * H - j - 1; col = io; }
      j = Math.max(0, Math.min(H - 1, j));
      for (let c = 0; c < 4; c++) a[k * 4 + c] = img[(j * W + col) * 4 + c];
    }
    for (let pass = 0; pass < 3; pass++) {
      for (let c = 0; c < 4; c++) {
        let acc = 0;
        for (let k = 0; k < n; k++) acc += a[Math.min(L - 1, k) * 4 + c];
        for (let k = r; k < L - r - 1; k++) {
          b[k * 4 + c] = acc / n;
          acc += a[(k + r + 1) * 4 + c] - a[(k - r) * 4 + c];
        }
        for (let k = 0; k < r; k++) b[k * 4 + c] = a[k * 4 + c];
        for (let k = L - r - 1; k < L; k++) b[k * 4 + c] = a[k * 4 + c];
      }
      a.set(b);
    }
    for (let j = 0; j < H; j++) for (let c = 0; c < 4; c++) img[(j * W + i) * 4 + c] = a[(j + pad) * 4 + c];
  }
};
/** spherical Gaussian blur of an equirect W x H map, std sigma (rad) */
const blurSphere = (src: Float32Array, W: number, H: number, sigma: number) => {
  const out = src.slice(), row = new Float32Array(W * 4), tmp = new Float32Array(W * 4);
  for (let j = 0; j < H; j++) {
    const s = (sigma / Math.max(Math.cos(rowEl(j, H)), 1e-3)) * (W / (2 * Math.PI));
    row.set(out.subarray(j * W * 4, (j + 1) * W * 4));
    blurRow(row, W, s, tmp);
    out.set(row, j * W * 4);
  }
  blurCols(out, W, H, sigma * (H / Math.PI));
  return out;
};

// real SH basis, Cartesian form (any axis labelling works as long as CPU and GPU agree): 1, y, z, x, xy, yz, 3z^2-1, xz, x^2-y^2
const SHK = [0.282095, 0.488603, 0.488603, 0.488603, 1.092548, 1.092548, 0.315392, 1.092548, 0.546274];
const SHA = [Math.PI, (2 * Math.PI) / 3, (2 * Math.PI) / 3, (2 * Math.PI) / 3, Math.PI / 4, Math.PI / 4, Math.PI / 4, Math.PI / 4, Math.PI / 4];
const shPoly = (x: number, y: number, z: number) => [1, y, z, x, x * y, y * z, 3 * z * z - 1, x * z, x * x - y * y];
const shEval = (c: THREE.Vector3[], x: number, y: number, z: number) => {
  const p = shPoly(x, y, z), o = new THREE.Vector3();
  for (let i = 0; i < 9; i++) o.addScaledVector(c[i], p[i]);
  return o;
};

/** process a W x H float RGBA equirect (row 0 = up) into the env atlas + SH */
export const processEquirect = (name: string, data: Float32Array, W0: number, H0: number): EnvData => {
  const W = ENV_W, H = ENV_H, fx = W0 / W, fy = H0 / H;
  // 1) box downsample
  const img = new Float32Array(W * H * 4);
  for (let j = 0; j < H; j++) for (let i = 0; i < W; i++) {
    let r = 0, g = 0, b = 0, n = 0;
    for (let y = Math.floor(j * fy); y < Math.floor((j + 1) * fy); y++) for (let x = Math.floor(i * fx); x < Math.floor((i + 1) * fx); x++) {
      const o = (y * W0 + x) * 4; r += data[o]; g += data[o + 1]; b += data[o + 2]; n++;
    }
    const o = (j * W + i) * 4; img[o] = r / n; img[o + 1] = g / n; img[o + 2] = b / n; img[o + 3] = 1;
  }
  // 2) the brightest texel = the sun (or the window); weighted median -> clipped mean = 1
  let best = -1, bi = 0, bj = 0;
  const lum: { l: number; w: number }[] = [];
  for (let j = 0; j < H; j++) {
    const w = Math.cos(rowEl(j, H));
    for (let i = 0; i < W; i++) {
      const o = (j * W + i) * 4, l = LUM(img[o], img[o + 1], img[o + 2]);
      if (l > best) { best = l; bi = i; bj = j; }
      lum.push({ l, w });
    }
  }
  const sorted = lum.slice().sort((a, b) => a.l - b.l), wTot = sorted.reduce((s, e) => s + e.w, 0);
  let acc = 0, med = sorted[sorted.length - 1].l;
  for (const e of sorted) { acc += e.w; if (acc >= wTot / 2) { med = e.l; break; } }
  let mean = 0;
  for (const e of lum) mean += Math.min(e.l, 8 * med) * e.w;
  mean = Math.max(mean / wTot, 1e-6);
  // 3) normalised specular base (clipped at SPEC_CAP) and diffuse base (clipped at DIFF_CAP)
  const spec = new Float32Array(W * H * 4), diff = new Float32Array(W * H * 4);
  for (let p = 0; p < W * H; p++) {
    const o = p * 4, r = img[o] / mean, g = img[o + 1] / mean, b = img[o + 2] / mean, l = Math.max(LUM(r, g, b), 1e-6);
    const ks = Math.min(1, SPEC_CAP / l), kd = Math.min(1, DIFF_CAP / l);
    spec[o] = r * ks; spec[o + 1] = g * ks; spec[o + 2] = b * ks; spec[o + 3] = 1;
    diff[o] = r * kd; diff[o + 1] = g * kd; diff[o + 2] = b * kd; diff[o + 3] = 1;
  }
  // 4) SH9 irradiance of the diffuse base
  const L = Array.from({ length: 9 }, () => new THREE.Vector3());
  const dA = (2 * Math.PI / W) * (Math.PI / H);
  for (let j = 0; j < H; j++) {
    const el = rowEl(j, H), ce = Math.cos(el), y = Math.sin(el), w = ce * dA;
    for (let i = 0; i < W; i++) {
      const ph = colPhi(i, W), x = ce * Math.cos(ph), z = ce * Math.sin(ph), o = (j * W + i) * 4, p = shPoly(x, y, z);
      for (let k = 0; k < 9; k++) L[k].x += diff[o] * SHK[k] * p[k] * w, L[k].y += diff[o + 1] * SHK[k] * p[k] * w, L[k].z += diff[o + 2] * SHK[k] * p[k] * w;
    }
  }
  const sh = L.map((v, k) => v.multiplyScalar(SHA[k] * SHK[k]));
  let side = 0;
  for (let k = 0; k < 32; k++) { const a = (k / 32) * 2 * Math.PI, e = shEval(sh, Math.cos(a), 0, Math.sin(a)); side += LUM(e.x, e.y, e.z); }
  side = Math.max(side / 32, 1e-6);
  sh.forEach((v) => v.multiplyScalar(1 / side));
  const eu = shEval(sh, 0, 1, 0), ed = shEval(sh, 0, -1, 0);
  // 5) specular levels -> half-float atlas (level 0 at the top)
  const atlas = new Uint16Array(W * H * ENV_LEV * 4);
  for (let lev = 0; lev < ENV_LEV; lev++) {
    const r = lev / (ENV_LEV - 1), lv = lev === 0 ? spec : blurSphere(spec, W, H, SIGMA(r));
    const base = lev * W * H * 4;
    for (let k = 0; k < W * H * 4; k++) atlas[base + k] = THREE.DataUtils.toHalfFloat(lv[k]);
  }
  const tex = new THREE.DataTexture(atlas, W, H * ENV_LEV, THREE.RGBAFormat, THREE.HalfFloatType);
  tex.wrapS = THREE.RepeatWrapping; tex.wrapT = THREE.ClampToEdgeWrapping;
  tex.minFilter = tex.magFilter = THREE.LinearFilter; tex.generateMipmaps = false; tex.flipY = false;
  tex.colorSpace = THREE.LinearSRGBColorSpace; tex.name = "env_" + name; tex.needsUpdate = true;
  return { name, tex, sh, sunPhi: colPhi(bi, W), sunEl: rowEl(bj, H), up: LUM(eu.x, eu.y, eu.z), down: LUM(ed.x, ed.y, ed.z) };
};

/** a soft procedural sky / ground environment: the default before (or without) the HDRIs */
const proceduralEnv = () => {
  const W0 = 64, H0 = 32, d = new Float32Array(W0 * H0 * 4);
  for (let j = 0; j < H0; j++) for (let i = 0; i < W0; i++) {
    const y = Math.sin(rowEl(j, H0)), ph = colPhi(i, W0), o = (j * W0 + i) * 4;
    const sky = [0.85, 0.95, 1.15], hor = [1.05, 1.02, 0.98], gnd = [0.5, 0.45, 0.4];
    const k = y > 0 ? Math.pow(y, 0.5) : Math.pow(-y, 0.4);
    const c = y > 0 ? sky.map((v, n) => hor[n] + (v - hor[n]) * k) : gnd.map((v, n) => hor[n] * 0.7 + (v - hor[n] * 0.7) * k);
    const sun = Math.exp(-((ph - 0.5) ** 2 + (y - 0.6) ** 2) * 30) * 6;
    d[o] = c[0] + sun; d[o + 1] = c[1] + sun * 0.95; d[o + 2] = c[2] + sun * 0.85; d[o + 3] = 1;
  }
  // upsample nearest to a 256 x 128 grid so the same pipeline runs
  const W = ENV_W, H = ENV_H, up = new Float32Array(W * H * 4);
  for (let j = 0; j < H; j++) for (let i = 0; i < W; i++) {
    const s = (Math.floor((j * H0) / H) * W0 + Math.floor((i * W0) / W)) * 4, o = (j * W + i) * 4;
    up[o] = d[s]; up[o + 1] = d[s + 1]; up[o + 2] = d[s + 2]; up[o + 3] = 1;
  }
  return processEquirect("procedural", up, W, H);
};
let defEnv: EnvData | null = null;
export const defaultEnv = () => (defEnv ??= proceduralEnv());

// ---------------- loading (once per page; every canvas shares the CPU data) ----------------
const ENVS = new Map<string, EnvData>();
let envP: Promise<void> | null = null;
/** load + process every HDRI in HDRI (call once before the first frame; world.ts loadKit waits for it) */
export const loadEnvs = () => {
  if (!envP) {
    const loader = new HDRLoader();
    loader.setDataType(THREE.FloatType);
    envP = Promise.all((Object.keys(HDRI) as HdriName[]).map(async (k) => {
      // the local file server sometimes drops a socket under load: retry before falling back (a fallback would change
      // the look of that tab, so it is loud)
      let err = "";
      for (let a = 0; a < 5; a++) {
        try {
          const res = await fetch(staticFile(`tughlaq/hdri/${HDRI[k]}`));
          if (!res.ok) throw new Error(String(res.status));
          const td = loader.parse(await res.arrayBuffer()) as unknown as { data: Float32Array; width: number; height: number };
          ENVS.set(k, processEquirect(k, td.data, td.width, td.height));
          return;
        } catch (e) { err = String(e); await new Promise((r) => setTimeout(r, 150 * (a + 1))); }
      }
      console.error(`env.ts: HDRI ${HDRI[k]} not loaded after 5 tries (${err}), using the procedural sky`);
    })).then(() => undefined);
  }
  return envP;
};
export const envOf = (k: HdriName) => ENVS.get(k) ?? defaultEnv();

// ---------------- the per-light look ----------------
type C3 = [number, number, number];
export type EnvLook = {
  /** which HDRI shapes the ambient and fills the reflections */
  hdri: HdriName;
  /** ambient (shadow-side) light = preset shade x amb x HDRI shape (1 = the old two-tone shade level), capped at
   *  ambCap x the key's luminance (presets that lifted their shade to fake bounce light stay in range) */
  amb: number; ambCap: number;
  /** how much of the HDRI's own hue reaches the ambient (0 = preset hue only) */
  chroma: number;
  /** albedo saturation under ambient / bounce light only (sunlit stays as painted): < 1 = muted, painterly shadows */
  shadeSat: number;
  /** soft terminator: the sun term fades in from N.L = -wrap to term + wrap */
  wrap: number;
  /** cosine modelling of lit faces (0 = flat lit colour, 1 = full Lambert) */
  lamK: number;
  /** sun highlight strength (GGX) */
  sunSpec: number;
  /** reflection level of the HDRI, x the ambient luminance, its tint and how much of the HDRI's own hue it keeps */
  spec: number; specTint: C3; specChroma: number;
  /** sunlight bounced off the ground onto down-facing surfaces: strength x lit, ground albedo */
  bounce: number; ground: string;
  /** height haze: density (per m at the base), base height (m), falloff height (m), sun glow in the haze */
  haze: [number, number, number, number];
  /** no height haze nearer than this (m): subjects stay crisp, haze lives behind them */
  hazeStart: number;
  /** pushes the preset linear fog away: fog.near x fogNear, fog.far x fogFar (scene.fog: shared with the cards, which
   *  use three's fog), so mid-distance subjects stay legible and only the far distance melts into the horizon */
  fogNear: number; fogFar: number;
  /** volumetric sun (shafts) strength, Henyey-Greenstein g, max march distance (m), and the share of uniform lit-air
   *  glow kept (0 = only light next to shadow: shafts / crepuscular rays, never a veil) */
  shafts: number; shaftG: number; shaftDist: number; shaftHaze: number;
  /** ambient occlusion: radius in px at 1080x1920 (screen-space: contact-sized on close-ups, metres on wides),
   *  intensity (power), colour gamma per channel (warm AO darkens blue most) */
  ao: [number, number]; aoTint: C3;
  /** sun shadow penumbra (m) at the focus (VSM blur) */
  soft: number;
  /** world contour: 0 = none, 1 = the full contour strength (ink.ts) */
  ink: number;
};
const BASE: EnvLook = {
  hdri: "field", amb: 1.1, ambCap: 0.24, chroma: 0.35, shadeSat: 0.8, wrap: 0.18, lamK: 0.55, sunSpec: 0.6, spec: 1.6, specTint: [1, 1, 1], specChroma: 0.45,
  bounce: 0.1, ground: "#b49a78", haze: [0.0025, 0, 10, 0.5], hazeStart: 30, fogNear: 1, fogFar: 1, shafts: 0.0, shaftG: 0.5, shaftDist: 60, shaftHaze: 0,
  ao: [70, 4.0], aoTint: [1.0, 1.1, 1.3], soft: 0.12, ink: 1,
};
export const ENV_LOOK: Record<string, EnvLook> = {
  day: { ...BASE },
  afternoon: { ...BASE, hdri: "corridor", amb: 1.12, chroma: 0.25, bounce: 0.14, ground: "#e8cfa5", haze: [0.0035, 0, 5, 0.45], hazeStart: 20, shafts: 0.0045, shaftG: 0.6, shaftHaze: 0.15, ao: [70, 4.5], soft: 0.1 },
  interior: { ...BASE, hdri: "room", amb: 1.0, chroma: 0.2, wrap: 0.25, bounce: 0.08, ground: "#b9b2a4", haze: [0.0, 0, 6, 0], shafts: 0.0, ao: [80, 4.5], soft: 0.08 },
  // golden / sunset: backlit vistas (fort establishing 220-600 m): fog pushed out, haze only past 160 m, a soft warm
  // glow toward the sun, shafts only where towers cut the light (crepuscular rays), saturated violet shade
  golden: { ...BASE, hdri: "ridge", amb: 1.12, chroma: 0.45, shadeSat: 0.92, wrap: 0.14, bounce: 0.12, ground: "#c49a72", haze: [0.0009, 0, 18, 0.45], hazeStart: 160, fogNear: 3.2, fogFar: 1.7, shafts: 0.002, shaftDist: 90, ao: [70, 3.8], soft: 0.16 },
  sunset: { ...BASE, hdri: "plains", amb: 1.12, chroma: 0.45, shadeSat: 0.92, wrap: 0.14, bounce: 0.12, ground: "#b8906a", haze: [0.001, 0, 18, 0.5], hazeStart: 160, fogNear: 3.2, fogFar: 1.7, shafts: 0.002, shaftDist: 90, ao: [70, 3.8], soft: 0.18 },
  dawn: { ...BASE, hdri: "ridge", haze: [0.0012, 0, 16, 0.5], hazeStart: 120, fogNear: 2.5, fogFar: 1.4 },
  night: { ...BASE, hdri: "field", amb: 1.05, spec: 0.8, sunSpec: 0.3, bounce: 0.04, haze: [0.003, 0, 8, 0.2] },
  cosmic: { ...BASE, hdri: "field" },
};
/** add / override the look of a light (e.g. a set's private light variant) */
export const registerEnvLook = (light: string, look: Partial<EnvLook>, base = "day") => { ENV_LOOK[light] = { ...(ENV_LOOK[base] ?? BASE), ...look }; };
/** the look of a light: its own entry, else a known light contained in its name ("hall_afternoon" -> afternoon),
 *  else by sun elevation */
export const envLookOf = (light: string, sunEl = 30): EnvLook => {
  if (ENV_LOOK[light]) return ENV_LOOK[light];
  const k = Object.keys(ENV_LOOK).sort((a, b) => b.length - a.length).find((n) => light.includes(n));
  return k ? ENV_LOOK[k] : sunEl < 6 ? ENV_LOOK.sunset : sunEl < 14 ? ENV_LOOK.golden : ENV_LOOK.day;
};

// ---------------- per frame ----------------
/** post parameters the ink pass reads at render time (per scene: scene.userData.lookPost) */
export type LookPost = {
  ao: { radius: number; intensity: number; tint: C3 };
  vol: { k: number; g: number; dist: number; col: C3; base: number; falloff: number; haze: number };
  ink: number;
};
type Snap = { u: [THREE.IUniform, unknown][] };
const _c = new THREE.Color();
const cloneVal = (v: unknown): unknown => {
  if (v && typeof (v as { clone?: () => unknown }).clone === "function" && !(v as THREE.Texture).isTexture) return (v as { clone: () => unknown }).clone();
  if (Array.isArray(v)) return v.map(cloneVal);
  return v;
};
const restoreVal = (u: THREE.IUniform, v: unknown) => {
  const cur = u.value as { copy?: (x: unknown) => unknown };
  if (Array.isArray(v) && Array.isArray(u.value)) { (v as unknown[]).forEach((x, i) => { const c = (u.value as unknown[])[i] as { copy?: (x: unknown) => unknown }; if (c && c.copy) c.copy(x); else (u.value as unknown[])[i] = x; }); return; }
  if (cur && typeof cur.copy === "function" && !(cur as unknown as THREE.Texture).isTexture) cur.copy(v); else u.value = v;
};
const SNAP_UNIFORMS = () => [...Object.values(TONE), ...Object.values(CHAR), ...Object.values(GLOW), ...Object.values(LOOKU), CARD_K.uGlowCard] as THREE.IUniform[];

export type LookFrameIn = {
  scene: THREE.Scene; light: string;
  /** the preset (lights.ts) and the frame's light multiplier (SetInstance.dim) */
  L: { lit: C3; shade: C3; el: number; sunCol: string; fog: string; sunDisc: string };
  dimK: number;
  sun: THREE.DirectionalLight;
  /** direction TOWARD the sun (world) */
  sunDir: THREE.Vector3;
  /** half size of the sun's shadow frustum (m) */
  shadowR: number;
};
/** world.ts calls this once per frame after it has set TONE / CHAR / fog: env, look uniforms, VSM softness, post */
export const lookFrame = (o: LookFrameIn) => {
  const E = envLookOf(o.light, o.L.el), env = envOf(E.hdri), U = LOOKU, k = o.dimK;
  U.uEnvMap.value = env.tex;
  const yaw = Math.atan2(o.sunDir.z, o.sunDir.x) - env.sunPhi;
  U.uEnvCS.value.set(Math.cos(yaw), Math.sin(yaw));
  env.sh.forEach((v, i) => U.uSH.value[i].copy(v));
  const lum = (c: C3) => 0.2126 * c[0] + 0.7152 * c[1] + 0.0722 * c[2];
  const ambK = Math.min(E.amb, (E.ambCap * lum(o.L.lit)) / Math.max(lum(o.L.shade), 1e-3));
  U.uAmbK.value = ambK; U.uEnvChroma.value = E.chroma; U.uShadeSat.value = E.shadeSat; U.uWrap.value = E.wrap; U.uLamK.value = E.lamK; U.uSunSpec.value = E.sunSpec;
  const ambY = lum(o.L.shade) * ambK * k;
  U.uEnvSpecCol.value.set(...E.specTint).multiplyScalar(ambY * E.spec);
  U.uEnvSpecChroma.value = E.specChroma;
  const g = _c.set(E.ground), lit = o.L.lit, up = Math.max(0, o.sunDir.y);
  U.uGroundBounce.value.set(lit[0] * g.r, lit[1] * g.g, lit[2] * g.b).multiplyScalar(E.bounce * (0.35 + 0.65 * up) * k);
  U.uHaze.value.set(E.haze[0], E.haze[1], E.haze[2], E.haze[3]); U.uHazeStart.value = E.hazeStart;
  // the preset linear fog pushed into the distance (scene.fog belongs to this canvas; world.ts resets it every frame)
  const fog = o.scene.fog as THREE.Fog | null;
  if (fog && fog.isFog && (E.fogNear !== 1 || E.fogFar !== 1)) { fog.far *= E.fogFar; fog.near = Math.min(fog.near * E.fogNear, fog.far * 0.75); }
  _c.set(o.L.sunDisc !== "#000000" ? o.L.sunDisc : o.L.sunCol);
  U.uHazeSun.value.set(_c.r, _c.g, _c.b).multiplyScalar(0.6 * k);
  U.uSunW.value.copy(o.sunDir).normalize();
  // VSM penumbra: a fixed size in metres, so close-ups and wides read equally soft. Applied in onBeforeRender (below),
  // only when the canvas really runs VSM shadows (a PCF canvas keeps three's own small radius and the 4096 map)
  const mapN = 2048;
  o.scene.userData.lookShadow = LOOK_LEGACY ? null : { sun: o.sun, mapN, radius: THREE.MathUtils.clamp(E.soft / ((2 * o.shadowR) / mapN), 1.5, 12) };
  // post (ink.ts reads scene.userData.lookPost when it renders this scene)
  const post: LookPost = {
    ao: { radius: E.ao[0], intensity: E.ao[1], tint: E.aoTint },
    vol: { k: E.shafts * k, g: E.shaftG, dist: E.shaftDist, col: [lit[0] * k, lit[1] * k, lit[2] * k], base: E.haze[1], falloff: Math.max(E.haze[2], 1), haze: E.shaftHaze },
    ink: E.ink,
  };
  o.scene.userData.lookPost = post;
  // snapshot every shared uniform for THIS scene; re-applied right before the scene renders (dissolve safety)
  const snap: Snap = { u: SNAP_UNIFORMS().map((u) => [u, cloneVal(u.value)]) };
  o.scene.userData.lookSnap = snap;
  if (!o.scene.userData.lookHook) {
    o.scene.userData.lookHook = true;
    const prev = o.scene.onBeforeRender;
    o.scene.onBeforeRender = (...a) => {
      const s = o.scene.userData.lookSnap as Snap | undefined;
      if (s) for (const [u, v] of s.u) restoreVal(u, v);
      const ls = o.scene.userData.lookShadow as { sun: THREE.DirectionalLight; mapN: number; radius: number } | null | undefined;
      if (ls && (a[0] as THREE.WebGLRenderer).shadowMap.type === THREE.VSMShadowMap) {
        if (ls.sun.shadow.mapSize.x !== ls.mapN) ls.sun.shadow.mapSize.set(ls.mapN, ls.mapN);
        ls.sun.shadow.radius = ls.radius; ls.sun.shadow.blurSamples = 16;
      }
      prev.apply(o.scene, a);
    };
  }
};
