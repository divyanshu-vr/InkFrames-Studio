// Character machinery (from the bridge short, staging removed): lit flat sprites in the 3D world. Each frame every
// character asks for a drawing (a key + a draw call); the pool keeps one canvas per distinct drawing. Characters are
// yaw-only billboards shaded by cardShade() (scene tint, bright floor, side gradient toward the sun, lamp glow);
// standing ones get a soft multiply contact blob. Effects are unlit cards (hard cut-out, soft, additive glow or a
// multiply ground blob). Cards, effects and blobs live on the NOINK layer so the world ink pass never outlines them.
// Who stands where and does what per shot lives in stage.ts.
import * as THREE from "three";
import { Pen, bodyFront, bodySide, fxShadow, fxContact, Outfit, FrontOpts, SideOpts } from "./toon";
import { getInputProps } from "remotion";
import { FPS, clamp01 } from "./timing";
import { NOINK } from "./ink";
import { cardShade, blobMaterial, CARD_K } from "./cardshade";
import { LIGHTS } from "./lights";
import type { LightName } from "./lights";
import type { GlowPoint } from "./sets/types";

// ---------------- canvas pool ----------------
// Every card draws into a pooled canvas texture, pooled BY SIZE:
//   - a card whose drawing changes (heroes animate on ones) redraws into a free texture of its own size (the one it
//     just left), so the GPU texture is reused, not reallocated;
//   - distance-sized cards (kit.ts special(), animals, effects scaled by distance) are QUANTISED to sqrt(2) steps of
//     their drawing scale, so a moving camera changes their texture size only every ~40 % of distance, not every frame
//     (the body-card tiers 3 / 1.8 / 0.8 / 0.4 are already discrete and kept exactly);
//   - textures nobody wants this frame wait on a small LRU free list (at most FREE_MAX entries / FREE_PX pixels); the
//     overflow is DISPOSED: the GPU texture (tex.dispose()) and the canvas backing store (size 0).
// Diagnostics: render with the input prop {"poolStats": true} to log every 30 flushes (live / free / alive textures,
// pixels, renderer.info.memory.textures) through console.error.
type Entry = { cv: HTMLCanvasElement; tex: THREE.CanvasTexture; w: number; h: number };
export type Req = { key: string; w: number; h: number; k: number; draw: (p: Pen) => void; tex?: THREE.CanvasTexture };
let ALIVE = 0, CREATED = 0, DISPOSED = 0;
let RENDERER: THREE.WebGLRenderer | null = null;
const makeEntry = (w: number, h: number): Entry => {
  const cv = document.createElement("canvas");
  cv.width = w; cv.height = h;
  const tex = new THREE.CanvasTexture(cv);
  tex.colorSpace = THREE.SRGBColorSpace; tex.anisotropy = 8;
  ALIVE++; CREATED++;
  return { cv, tex, w, h };
};
/** free an entry for good: its GPU texture and its canvas memory */
const dropEntry = (e: Entry) => { e.tex.dispose(); e.cv.width = 0; e.cv.height = 0; ALIVE--; DISPOSED++; };
const TIER_K = [5.6, 4.5, 3.6, 3, 1.8, 0.8, 0.4];
/** the drawing scale a card is actually drawn at: body tiers exactly, anything else on sqrt(2) steps */
export const bucketK = (k: number) => (TIER_K.some((t) => Math.abs(t - k) < 1e-6) || k <= 0 ? k : Math.pow(2, Math.round(Math.log2(k) * 2) / 2));
const FREE_MAX = 24, FREE_PX = 24e6, MAX_SIDE = 6144;
let LOG: boolean | null = null, FLUSHES = 0;
const logOn = () => {
  if (LOG === null) { try { LOG = !!(getInputProps() as { poolStats?: boolean }).poolStats; } catch { LOG = false; } }
  return LOG;
};
export class Pool {
  private live = new Map<string, Entry>();
  /** oldest first */
  private free: Entry[] = [];
  private reqs: Req[] = [];
  req(key: string, w: number, h: number, k: number, draw: (p: Pen) => void) {
    let W = w, H = h, K = k;
    const kb = bucketK(k);
    if (kb !== k) {
      const f = kb / k;
      W = Math.max(1, Math.ceil(w * f)); H = Math.max(1, Math.ceil(h * f)); K = kb;
      const cap = MAX_SIDE / Math.max(W, H);
      if (cap < 1) { W = Math.max(1, Math.floor(W * cap)); H = Math.max(1, Math.floor(H * cap)); K *= cap; }
    }
    const r: Req = { key: `${W}x${H}|${key}`, w: W, h: H, k: K, draw };
    this.reqs.push(r);
    return r;
  }
  flush() {
    const want = new Map<string, Req[]>();
    for (const r of this.reqs) { const l = want.get(r.key); if (l) l.push(r); else want.set(r.key, [r]); }
    for (const [key, e] of this.live) if (!want.has(key)) { this.live.delete(key); this.free.push(e); }
    for (const [key, rs] of want) {
      let e = this.live.get(key);
      if (!e) {
        // the most recently freed texture of the same size (usually the one this card left a frame ago)
        const r = rs[0];
        let i = -1;
        for (let j = this.free.length - 1; j >= 0; j--) if (this.free[j].w === r.w && this.free[j].h === r.h) { i = j; break; }
        e = i >= 0 ? this.free.splice(i, 1)[0] : makeEntry(r.w, r.h);
        if (!e.tex.generateMipmaps) { e.tex.generateMipmaps = true; e.tex.minFilter = THREE.LinearMipmapLinearFilter; } // a blob texture reused (Fx.bind turns it back off)
        const g = e.cv.getContext("2d")!;
        g.setTransform(1, 0, 0, 1, 0, 0); g.clearRect(0, 0, e.w, e.h); g.setTransform(r.k, 0, 0, r.k, 0, 0);
        r.draw(new Pen(g));
        e.tex.needsUpdate = true;
        this.live.set(key, e);
      }
      for (const r of rs) r.tex = e.tex;
    }
    this.reqs = [];
    // the LRU free list: drop (dispose) the oldest beyond FREE_MAX entries / FREE_PX pixels
    let px = 0;
    for (const e of this.free) px += e.w * e.h;
    while (this.free.length && (this.free.length > FREE_MAX || px > FREE_PX)) { const e = this.free.shift()!; px -= e.w * e.h; dropEntry(e); }
    if (logOn() && ++FLUSHES % 30 === 0) {
      let lp = 0;
      for (const e of this.live.values()) lp += e.w * e.h;
      console.error(`POOL flush=${FLUSHES} live=${this.live.size} free=${this.free.length} alive=${ALIVE} created=${CREATED} disposed=${DISPOSED} livePx=${(lp / 1e6).toFixed(1)}M freePx=${(px / 1e6).toFixed(1)}M gpuTextures=${RENDERER?.info.memory.textures ?? "?"}`);
    }
  }
  /** pooled textures now (diagnostics) */
  stats() { return { live: this.live.size, free: this.free.length, alive: ALIVE, created: CREATED, disposed: DISPOSED }; }
  /** dispose everything (a World that goes away) */
  dispose() { for (const e of this.live.values()) dropEntry(e); for (const e of this.free) dropEntry(e); this.live.clear(); this.free = []; }
}

// ---------------- sprite meshes ----------------
const blank = (() => { const c = document.createElement("canvas"); c.width = c.height = 2; return new THREE.CanvasTexture(c); })();
export const SU = 0.00216; // metres per design unit: 1000 units = 2.16 m (600 x 1000 design card, soles at y = 975)
const BODY = (() => { const g = new THREE.PlaneGeometry(600 * SU, 1000 * SU); g.translate(0, (975 - 500) * SU, 0); return g; })();
const CARD = new THREE.PlaneGeometry(1, 1);
/** geometry for a custom card of w x h design units whose anchor (feet) sits at design point (ax, ay) */
const geoCache = new Map<string, THREE.BufferGeometry>();
export const cardGeo = (w: number, h: number, ax: number, ay: number) => {
  const k = `${w}|${h}|${ax}|${ay}`;
  let g = geoCache.get(k);
  if (!g) { g = new THREE.PlaneGeometry(w * SU, h * SU); g.translate((w / 2 - ax) * SU, (ay - h / 2) * SU, 0); geoCache.set(k, g); }
  return g;
};

/** lit flat character: cardShade() material, receives shadows, casts its silhouette when the light says so */
export class Actor {
  mesh: THREE.Mesh; mat: THREE.MeshLambertMaterial; dmat: THREE.MeshDepthMaterial; r: Req | null = null; readonly base: THREE.BufferGeometry;
  constructor(parent: THREE.Object3D, geo: THREE.BufferGeometry = BODY) {
    this.base = geo;
    this.mat = cardShade(new THREE.MeshLambertMaterial({ map: blank, alphaTest: 0.5, side: THREE.DoubleSide }));
    this.mat.alphaToCoverage = false;
    this.dmat = new THREE.MeshDepthMaterial({ depthPacking: THREE.RGBADepthPacking, map: blank, alphaTest: 0.5, side: THREE.DoubleSide });
    this.mesh = new THREE.Mesh(geo, this.mat);
    this.mesh.customDepthMaterial = this.dmat;
    this.mesh.onBeforeRender = (r) => { RENDERER = r; const rt = r.getRenderTarget(); CARD_K.uPx.value = (rt ? rt.height : r.domElement.height) / 1920; };
    this.mesh.castShadow = false; this.mesh.receiveShadow = true; this.mesh.visible = false;
    this.mesh.rotation.order = "YXZ"; this.mesh.renderOrder = 1; this.mesh.layers.set(NOINK);
    parent.add(this.mesh);
  }
  bind() { const t = this.r?.tex; if (t) { this.mat.map = t; this.dmat.map = t; } }
}
/** unlit effect card: hard cut-out (ink drawings), soft see-through (smoke, mist), additive glow, or a multiply ground blob */
export class Fx {
  mesh: THREE.Mesh; mat: THREE.MeshBasicMaterial; soft: THREE.MeshBasicMaterial; add: THREE.MeshBasicMaterial; blob: THREE.MeshBasicMaterial; r: Req | null = null;
  constructor(parent: THREE.Object3D) {
    this.mat = new THREE.MeshBasicMaterial({ map: blank, alphaTest: 0.5, side: THREE.DoubleSide });
    this.mat.alphaToCoverage = false;
    this.soft = new THREE.MeshBasicMaterial({ map: blank, transparent: true, depthWrite: false, side: THREE.DoubleSide });
    // additive glow: colour x gain (HDR, so bright cores bloom); fog off so far fires stay bright
    this.add = new THREE.MeshBasicMaterial({ map: blank, transparent: true, depthWrite: false, side: THREE.DoubleSide, blending: THREE.AdditiveBlending, fog: false });
    this.blob = blobMaterial(blank);
    this.mesh = new THREE.Mesh(CARD, this.mat);
    this.mesh.visible = false; this.mesh.layers.set(NOINK);
    parent.add(this.mesh);
  }
  use(mode: FxPlace["mode"], gain = 1) {
    this.mesh.material = mode === "soft" ? this.soft : mode === "add" ? this.add : this.mat;
    if (mode === "add") this.add.color.setScalar(gain);
  }
  bind() {
    const t = this.r?.tex;
    if (!t) return;
    if (this.r!.key.includes("|blob|")) {
      if (t.generateMipmaps) { t.generateMipmaps = false; t.minFilter = THREE.LinearFilter; t.needsUpdate = true; }
      this.blob.map = t; this.mesh.material = this.blob; this.mesh.renderOrder = 0.5;
    } else { this.mat.map = t; this.soft.map = t; this.add.map = t; this.mesh.renderOrder = this.mesh.material === this.add ? 7 : 0; }
  }
}

// ---------------- placements ----------------
export type Place = {
  key: string; draw: (p: Pen) => void; x: number; y: number; z: number;
  scale?: number; mirror?: boolean; yaw?: number; roll?: number;
  /** non-uniform squash / stretch multipliers of the card about the feet (MOTION: hops, falls, pop-ups); default 1 */
  sx?: number; sy?: number;
  /** canvas [w, h, k] (k = design->canvas scale); default from the distance tier */
  size?: [number, number, number];
  /** custom card: [w, h, ax, ay] in design units (anchor = the point placed at x, y, z); default 600 x 1000, feet at (300, 975) */
  card?: [number, number, number, number];
  /** cast the card silhouette as a shadow this frame (default: the light's actorShadow) */
  shadow?: boolean;
  /** card UV v of the chin (head zone for the card shader); default adult standing ~.58, > 1 = no head zone */
  headV?: number;
  /** MOTION: the toon options this card was drawn with (scenes/kit.ts handWorld / cardEyeWorld / release re-run them);
   *  so is set when the card is a profile */
  fo?: FrontOpts; so?: SideOpts; o?: Outfit; seed?: number;
};
export type FxPlace = {
  key: string; cw: number; ch: number; draw: (p: Pen) => void; x: number; y: number; z: number; w: number; h: number;
  flat?: boolean; rot?: number; soft?: boolean;
  /** "cut" (default) | "soft" (alpha) | "add" (additive glow, x gain) */
  mode?: "cut" | "soft" | "add"; gain?: number;
  /** upright card turned to the camera about y only (default: fully camera-facing) */
  yawOnly?: boolean;
};
/** sun = world direction TOWARD the sun */
export type CamInfo = { pos: THREE.Vector3; right: THREE.Vector3; sun?: THREE.Vector3 };
/** SILVER (silver.ts): a screen-space rectangle drawn as an old film: rect = [x0, y0, x1, y1] in frame fractions from
 *  the top left, k = 0..1 how much of the film look it gets. Up to SILVER_MAX per frame (the rest are ignored). */
export type SilverRect = { rect: [number, number, number, number]; k: number };
export type Stage = { places: Place[]; fx: FxPlace[]; glows: GlowPoint[]; silver: SilverRect[] };
export const newStage = (): Stage => ({ places: [], fx: [], glows: [], silver: [] });

export const q = (v: number, n = 120) => Math.round(v * n) / n;
/** drawing resolution by distance: [canvas w, h, scale from the 600 x 1000 design]; sized for the 1440 x 2560 final */
export const tier = (d: number, hi = true): [number, number, number] => {
  // MOTION (rockets): close-ups get finer tiers, about 1:1 texels at the final 1440 x 2560 with a 34-40 deg lens (the hook
  // macro at ~1.6 m: 5.6, face CUs at 2.1-2.3 m: 4.5 / 3.6); from 2.8 m out the old tiers; hi = false keeps the 3.0 ceiling
  const k = hi && d < 1.75 ? 5.6 : hi && d < 2.25 ? 4.5 : hi && d < 2.8 ? 3.6 : d < 3.2 ? 3.0 : d < 6.5 ? 1.8 : d < 16 ? 0.8 : 0.4;
  return [Math.ceil(600 * k), Math.ceil(1000 * k), k];
};
/** the tier scale at or above k (a per-card resolution multiplier snaps to these, so texture sizes stay few) */
const tierUp = (k: number) => [...TIER_K].reverse().find((t) => t >= k - 1e-6) ?? TIER_K[0];

// ---------------- light ----------------
export const SUN = new THREE.Vector3(0.5, 0.75, -0.4).normalize();
const tmp = new THREE.Vector3();
let LNAME: LightName = "night";
/** world.ts calls this once per frame before staging: the light and the sun direction (toward the sun) */
export const setCastLight = (name: LightName, sun: THREE.Vector3) => { LNAME = name; SUN.copy(sun).normalize(); };
export const castLight = () => LNAME;
/** canvas angle the sun comes FROM on an upright card facing the camera, in 45-degree steps (small texture cache) */
export const light2D = (cam: CamInfo, mirror: boolean) => {
  const sx = SUN.dot(cam.right) * (mirror ? -1 : 1), sy = -SUN.y;
  return Math.round(Math.atan2(sy, sx) / (Math.PI / 4)) * (Math.PI / 4);
};
/** front / side view and mirroring for someone at (x, z) walking along (dx, dz) */
export const viewOf = (cam: CamInfo, x: number, z: number, dx: number, dz: number) => {
  const tx = cam.pos.x - x, tz = cam.pos.z - z, tl = Math.hypot(tx, tz) || 1;
  const c = (tx * dx + tz * dz) / tl;
  return { side: c < 0.57, mirror: dx * cam.right.x + dz * cam.right.z < 0, fs: Math.round(Math.sqrt(Math.max(0, 1 - c * c)) * 20) / 20 };
};

// ---------------- life: blinks ----------------
/** reference expression/action changes land 0-3 f before the word onset */
export const LEAD = 2 / FPS;
const LID = [0.5, 1, 1, 0.5];
const hh = (i: number, s = 0) => { const v = Math.sin(i * 127.1 + s * 311.7) * 43758.5453; return v - Math.floor(v); };
/** eyelid 0 open .. 1 shut. Gaps 0.5-2.3 s, 4-frame blinks, plus a blink across every expression swap */
export const lidAt = (t: number, i: number, swaps: number[] = []) => {
  const f = Math.round(t * FPS);
  for (const ts of swaps) { const k = f - Math.round((ts - LEAD) * FPS) + 1; if (k >= 0 && k < 4) return LID[k]; }
  let s = Math.round(-60 * hh(i, 9));
  for (let n = 0; s <= f && n < 600; n++) {
    const k = f - s;
    if (k >= 0 && k < 4) return LID[k];
    s += Math.round(15 + 54 * hh(i * 31 + n, 13));
  }
  return 0;
};
const fkey = (o: object) => JSON.stringify(o, (_k, v) => (typeof v === "number" ? q(v) : v));

export type Who = { i: number; o: Outfit; okey: string };
/** card UV v of the chin for a body card (toon.ts proportions: chin = sole - (legs + torso) HH standing) */
const CHIN: Record<string, [number, number]> = { adult: [118, 2.5], stout: [118, 2.47], kid: [112, 1.85], elder: [116, 2.36], big: [122, 2.46], small: [106, 1.64] };
export const headVOf = (o: Outfit, fo: FrontOpts) => {
  const [a, n] = CHIN[o.build ?? "adult"] ?? CHIN.adult, HH = 2 * a * 0.94;
  const pose = (fo as { pose?: string }).pose;
  if (fo.mode === "squat" || pose === "squat") return 1 - (975 - 0.38 * HH - (n - (n > 2 ? 1.4 : n > 1.7 ? 1.0 : 0.86)) * HH * 0.9) / 1000;
  if (fo.mode === "heels" || pose === "sit_heels") return 1 - (975 - 0.3 * HH - (n - (n > 2 ? 1.4 : n > 1.7 ? 1.0 : 0.86)) * HH * 0.86) / 1000;
  if (fo.mode === "sit" || fo.mode === "cross" || pose === "sit" || pose === "sit_cross" || pose === "meditate") return 1 - (975 - 0.08 * HH - (n - (n > 2 ? 1.4 : n > 1.7 ? 1.0 : 0.86)) * HH * 0.86) / 1000;
  if (pose === "kneel_bow") return 1 - (975 - 0.5 * HH - (n - (n > 2 ? 1.4 : 1.0)) * HH * 0.9) / 1000;
  return 1 - (975 - n * HH) / 1000;
};
/** one character drawing in the 600 x 1000 design space, sized by distance, lit from the scene's sun. MOTION (rockets):
 *  pad > 0 = a margin of that many design units on every side (a custom card, same feet anchor and design coordinates)
 *  so a long prop (a rocket staff, a raised sword) is not clipped; its headV carries the pad for the card shader */
export const person = (cam: CamInfo, who: Who, x: number, y: number, z: number, view: { side: boolean; mirror: boolean }, fo: FrontOpts, so: SideOpts = {}, scale = 1, pad = 0, res?: number): Place => {
  const d = cam.pos.distanceTo(tmp.set(x, y + 1.2 * scale, z)) / scale;
  // res: 1 = the old tiers (extras), > 1 = a texel multiplier on the tier (a telephoto CU), undefined = auto (close tiers)
  let [w, h, k] = tier(d, res !== 1);
  if (res && res > 1) { k = tierUp(Math.min(TIER_K[0], k * res)); w = Math.ceil(600 * k); h = Math.ceil(1000 * k); }
  const mirror = view.side && view.mirror, light = light2D(cam, mirror), seed = (who.i % 7) + 1;
  const f2: FrontOpts = { ...fo, light, seed }, s2: SideOpts = { ...so, light, seed };
  const key = view.side ? `S|${who.okey}|${fkey(s2)}` : `F|${who.okey}|${fkey(f2)}`;
  const draw = (p: Pen) => (view.side ? bodySide(p, who.o, s2) : bodyFront(p, who.o, f2)), hv = headVOf(who.o, view.side ? {} : fo);
  const P = Math.min(999, Math.max(0, Math.round(pad)));
  if (!P) return { key, x, y, z, scale, mirror, size: [w, h, k], headV: hv, draw };
  const cw = 600 + 2 * P, ch = 1000 + 2 * P, kp = Math.min(k, MAX_SIDE / ch);
  return { key: `${key}|pad${P}`, x, y, z, scale, mirror, size: [Math.ceil(cw * kp), Math.ceil(ch * kp), kp], card: [cw, ch, 300 + P, 975 + P],
    headV: 1 - ((1 - hv) * 1000 + P) / ch + 10 * P, draw: (p) => { p.g.translate(P, P); draw(p); } };
};

/** ground shadow under a standing card: a tight blue-violet contact pool + (day) a soft tail away from the sun */
/** contact colours of the Diwali lights; other lights give their own (LightPreset.contact) or use day's */
const CONTACT: Record<string, [number, number, number]> = {
  day: [0.2, 0.21, 0.33], golden: [0.24, 0.2, 0.33], night: [0.22, 0.2, 0.36], dawn: [0.24, 0.2, 0.34], cosmic: [0.4, 0.34, 0.5],
};
const TAIL: [number, number, number] = [0.42, 0.44, 0.62];
const toSrgb = (v: number) => { const c = clamp01(v); return c <= 0.0031308 ? 12.92 * c : 1.055 * c ** (1 / 2.4) - 0.055; };
const hexOf = (c: [number, number, number], k: number) => "#" + c.map((v) => Math.round(255 * toSrgb(1 - (1 - v) * k)).toString(16).padStart(2, "0")).join("");
export const blob = (out: Stage, x: number, y: number, z: number, sc = 1, k = 1) => {
  const hl = Math.hypot(SUN.x, SUN.z) || 1, ox = -SUN.x / hl, oz = -SUN.z / hl, rot = Math.atan2(-ox, -oz);
  if (LIGHTS[LNAME]?.tail ?? (LNAME === "day" || LNAME === "cosmic")) {
    const el = Math.asin(Math.min(0.99, Math.max(0.1, SUN.y)));
    const len = Math.min(2.4, Math.max(0.5, 1.6 / Math.tan(el))) * sc, h = len + 0.55 * sc, c = 0.3 * h;
    const tc = hexOf(TAIL, k);
    out.fx.push({ key: `blob|shadow|${tc}`, cw: 128, ch: 256, draw: (p) => fxShadow(p, tc), x: x + ox * c, y: y + 0.018, z: z + oz * c, w: 0.72 * sc, h, flat: true, rot });
  }
  const cc = hexOf(LIGHTS[LNAME]?.contact ?? CONTACT[LNAME] ?? CONTACT.day, k);
  out.fx.push({ key: `blob|contact|${cc}`, cw: 128, ch: 128, draw: (p) => fxContact(p, cc), x: x + ox * 0.03 * sc, y: y + 0.022, z: z + oz * 0.03 * sc, w: 0.52 * sc, h: 0.4 * sc, flat: true, rot });
};
