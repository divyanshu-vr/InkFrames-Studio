// Film effects (owner FX-ROCKETS; inherited from the Tughlaq COINS pass): a name registry so scenes can call an effect
// before it exists, plus the explanation beat's cards (cutaway / pressureArrows / gauge / screamLines / hissLines /
// counterBadge, section "EXPLANATION FX"; the 3D rocket system and its effects are rocketfx.ts), plus the Tughlaq
// effects as 2D cartoon cards composited into the 3D world (STYLE_BIBLE "Effects": flat sprites, plum ink on drawn
// shapes, HDR additive glows for anything that shines; bloom threshold 1.0). Every effect is a pure function of the
// story time t; animation phases are quantised so the canvas pool shares one drawing between instances in a frame.
//
//   play(name, { out, cam, t, f }, p, opts)   draw a registered effect at world point p (no-op if unregistered)
//   registerFx(name, fn) / hasFx / fxNames
// Registered names (opts in brackets; t0 = start time in story seconds, from the words):
//   sparks   [t0, n, speed, size, seed]      hammer sparks: HDR streaks + the CLANG flash and impact lines
//   impact   [t0, size]                      the impact star alone
//   steam    [size, k, seed]                 steam wisps curling up off a hot coin
//   forge    [size, k, seed, embers, light]  the charcoal pit: coal bed with glowing seams (HDR), embers, warm light
//   smoke    [h, w, rate, drift, seed, col]  a cartoon smoke column (forge chimneys over the village roofs)
//   ting     [t0, size, seed]                the sparkle "ting" star (the silver lie)
//   glint    [size, k, gain]                 one twinkle (coin-rain glints; coins.ts pushes these itself)
//   moth     [t0, t1, to, size, seed, path]  a moth flapping out of the empty chest along a fluttering path
//   sweat    [t0, side, size, mode]          a sweat drop sliding down a temple ("bead") or drops flying off ("fly")
//   dizzy    [t0, t1, r, n]                  stars circling a fainted head
//   puff     [t0, size, n, seed, dur]        cartoon dust puffs (sacks, the avalanche); "hiss" = the deflate pfft
//   shafts   [dir, len, w, n, gap, gain]     soft light shafts raking through the hall (pair with "motes")
//   streak   [to, w, gain]                   a white motion streak from p to `to`
//   halo     [size, t0]                      the soft halo round the cradled silver coin
//   energy   [t0, t1, h, r, n, gain]         gold energy streaks flickering up round p (power-up aura, the shimmer)
//   energyBurst [t0, dur, r0, len, n]        a radial burst of gold streaks round p (the shimmer's power-up flash)
//   goldTrail [to, w]                        a jagged gold streak from p to `to` (a flicked coin's trail)
//   speedLines [t0, t1, size, n, ang, radial] thin white speed lines streaming past p (or radial: a burst / zoom)
//   embers   [r, n, air, rise, gain]         golden-hour embers glowing on the ground round feet / hooves + rising sparks
//   glare    [size, k, t0, dur, aspect]      a sun glare star (anamorphic cartoon glint on metal, the sun's rim)
//   haze     [w, h, d, n, col, gain, swirl]  a backlit dust haze volume (the fort queue at sunset); swirl = dust devil
//   debris   [t0, n, speed, size, floor]     outlined pebbles kicked up by an impact, bouncing to rest
//   fallDust [t0, size, debris]              dust on a fall or impact: puff ring + ground dust ring + pebbles
//   imprint  [t0, t1, size, yaw, face]       the face print a face-plant leaves in sand (flat decal: "oo" / "xx")
//   paperSnow, motes                        instanced (registered by coins.ts: paper stars, dust motes)
//   fire, sparkle, glitter, dustPuff, dustRing, godRays, beam, aura   the Diwali cards in fxin.ts
import type { Stage, CamInfo, FxPlace } from "./cast";
import type { Pen } from "./toon";
import type { V3 } from "./sets/types";
import * as fxin from "./fxin";

/** the frame an effect draws into: the frame's Stage (push cards / glows), the camera, story time and frame */
export type FxCtx = { out: Stage; cam: CamInfo; t: number; f: number };
/** an effect: draws itself at world point p for this frame; o = its options (t0 start time, size, seed, ...) */
export type FxFn = (c: FxCtx, p: V3, o: Record<string, unknown>) => void;

const REG = new Map<string, FxFn>();
export const registerFx = (name: string, fn: FxFn) => { REG.set(name, fn); };
export const hasFx = (name: string) => REG.has(name);
export const fxNames = () => [...REG.keys()];
/** draw effect `name` at p this frame (no-op if it is not registered yet) */
export const play = (name: string, c: FxCtx, p: V3, o: Record<string, unknown> = {}) => { REG.get(name)?.(c, p, o); };

// ---------------- helpers ----------------
const TAU = Math.PI * 2;
const INK = "#241726";
const clamp01 = (x: number) => Math.max(0, Math.min(1, x));
const smooth = (x: number) => { const u = clamp01(x); return u * u * (3 - 2 * u); };
const easeOut = (x: number) => 1 - (1 - clamp01(x)) ** 3;
const hash = (i: number, s = 0) => { const v = Math.sin(i * 127.1 + s * 311.7) * 43758.5453; return v - Math.floor(v); };
const step = (t: number, n: number) => Math.floor(t * n + 1e-4);
const rnd = (seed: number) => { let s = (Math.floor(Math.abs(seed) * 9301 + 49297) % 233280) || 1; return () => { s = (s * 16807) % 2147483647; return (s - 1) / 2147483646; }; };
const hexRgb = (h: string) => { const n = parseInt(h.slice(1), 16); return [(n >> 16) & 255, (n >> 8) & 255, n & 255] as const; };
const rgba = (h: string, a: number) => { const [r, g, b] = hexRgb(h); return `rgba(${r},${g},${b},${a.toFixed(3)})`; };
const pushFx = (out: Stage, f: FxPlace) => { out.fx.push(f); return f; };
const num = (o: Record<string, unknown>, k: string, d: number) => (typeof o[k] === "number" ? (o[k] as number) : d);
type G = CanvasRenderingContext2D;

/** camera frame vectors: forward to p, right, up (screen) */
const camAxes = (cam: CamInfo, p: V3) => {
  let fx = p[0] - cam.pos.x, fy = p[1] - cam.pos.y, fz = p[2] - cam.pos.z; const fl = Math.hypot(fx, fy, fz) || 1; fx /= fl; fy /= fl; fz /= fl;
  const rx = cam.right.x, ry = cam.right.y, rz = cam.right.z;
  return { f: [fx, fy, fz] as V3, r: [rx, ry, rz] as V3, u: [ry * fz - rz * fy, rz * fx - rx * fz, rx * fy - ry * fx] as V3, d: fl };
};
/** screen-plane direction (angle for FxPlace.rot, length) of a world vector seen at p */
const screenDir = (cam: CamInfo, p: V3, v: V3) => {
  const A = camAxes(cam, p);
  const dx = v[0] * A.r[0] + v[1] * A.r[1] + v[2] * A.r[2], dy = v[0] * A.u[0] + v[1] * A.u[1] + v[2] * A.u[2];
  return { rot: Math.atan2(dx, -dy), len: Math.hypot(dx, dy) };
};

// ======================================================================================================
// GLINT / TING / IMPACT
// ======================================================================================================
const drawGlint = (p: Pen) => {
  const g = p.g, C = 64;
  const gr = g.createRadialGradient(C, C, 0, C, C, 20); gr.addColorStop(0, "rgba(255,255,255,1)"); gr.addColorStop(1, "rgba(255,240,200,0)");
  g.fillStyle = gr; g.fillRect(0, 0, 128, 128);
  g.fillStyle = "#fffbe8";
  const spike = (a: number, L: number, w: number) => { g.save(); g.translate(C, C); g.rotate(a); g.beginPath(); g.moveTo(0, -L); g.quadraticCurveTo(w * 0.35, -w * 0.35, w, 0); g.quadraticCurveTo(w * 0.35, w * 0.35, 0, L); g.quadraticCurveTo(-w * 0.35, w * 0.35, -w, 0); g.quadraticCurveTo(-w * 0.35, -w * 0.35, 0, -L); g.fill(); g.restore(); };
  spike(0, 62, 7); spike(Math.PI / 2, 62, 7); spike(Math.PI / 4, 26, 4); spike(-Math.PI / 4, 26, 4);
  g.fillStyle = "#ffffff"; g.beginPath(); g.arc(C, C, 6, 0, TAU); g.fill();
};
/** one twinkle at p: size (m), intensity k 0..1 */
export const glint = (out: Stage, p: V3, size: number, k: number, o: { gain?: number; rot?: number } = {}) => {
  if (k < 0.03) return;
  pushFx(out, { key: "g2glint", cw: 128, ch: 128, draw: drawGlint, x: p[0], y: p[1], z: p[2], w: size * (0.45 + 0.55 * k), h: size * (0.45 + 0.55 * k), rot: o.rot ?? (p[0] * 3.1 + p[2] * 1.7) % 0.6, mode: "add", gain: (o.gain ?? 3) * (0.4 + 0.6 * k) });
};
const drawTing = (p: Pen, ring: number) => {
  const g = p.g, C = 128;
  const gr = g.createRadialGradient(C, C, 0, C, C, 46); gr.addColorStop(0, "rgba(255,255,255,1)"); gr.addColorStop(0.4, "rgba(255,246,214,0.55)"); gr.addColorStop(1, "rgba(255,236,190,0)");
  g.fillStyle = gr; g.fillRect(0, 0, 256, 256);
  const spike = (a: number, L: number, w: number) => { g.save(); g.translate(C, C); g.rotate(a); g.beginPath(); g.moveTo(0, -L); g.quadraticCurveTo(w * 0.3, -w * 0.3, w, 0); g.quadraticCurveTo(w * 0.3, w * 0.3, 0, L); g.quadraticCurveTo(-w * 0.3, w * 0.3, -w, 0); g.quadraticCurveTo(-w * 0.3, -w * 0.3, 0, -L); g.fill(); g.restore(); };
  g.fillStyle = "#fffdf2";
  spike(0, 122, 13); spike(Math.PI / 2, 122, 13); spike(Math.PI / 4, 58, 8); spike(-Math.PI / 4, 58, 8);
  g.fillStyle = "#ffffff"; g.beginPath(); g.arc(C, C, 11, 0, TAU); g.fill();
  if (ring > 0) { g.strokeStyle = `rgba(255,250,230,${(0.9 * (1 - ring)).toFixed(3)})`; g.lineWidth = 6 * (1 - ring) + 1.5; g.beginPath(); g.arc(C, C, 30 + 90 * ring, 0, TAU); g.stroke(); }
};
/** the "ting": a crisp star that pops with an overshoot, turns a little, rings out and fades (~0.5 s from t0) */
export const ting = (out: Stage, p: V3, size: number, t: number, t0: number, o: { seed?: number; gain?: number; dur?: number } = {}) => {
  const dur = o.dur ?? 0.5, u = (t - t0) / dur;
  if (u < 0 || u > 1) return;
  const pop = u < 0.16 ? easeOut(u / 0.16) * 1.25 : 1.25 - 0.25 * smooth((u - 0.16) / 0.14);
  const k = u < 0.55 ? 1 : 1 - smooth((u - 0.55) / 0.45), ring = Math.round(Math.min(1, u / 0.45) * 6) / 6;
  const s = size * pop * (0.4 + 0.6 * k);
  pushFx(out, { key: `g2ting|${ring}`, cw: 256, ch: 256, draw: (pp) => drawTing(pp, ring), x: p[0], y: p[1], z: p[2], w: s, h: s, rot: 0.12 + u * 0.55, mode: "add", gain: (o.gain ?? 5) * k });
  for (let i = 0; i < 3; i++) { // three mini sparkles thrown out
    const a = hash(i, o.seed ?? 1) * TAU, dd = size * 0.55 * easeOut(u * 1.6);
    glint(out, [p[0] + Math.cos(a) * dd * 0.6, p[1] + Math.sin(a) * dd * 0.6, p[2]], size * 0.28, k * (u > 0.08 ? 1 : 0), { gain: 4 });
  }
};
const drawImpact = (p: Pen, v: number) => {
  const g = p.g, C = 128, r = rnd(v * 13 + 5);
  g.lineCap = "round";
  for (let i = 0; i < 9; i++) {
    const a = (i / 9) * TAU + r() * 0.3, r0 = 34 + r() * 14, r1 = 84 + r() * 36;
    g.strokeStyle = INK; g.lineWidth = 15; g.beginPath(); g.moveTo(C + Math.cos(a) * r0, C + Math.sin(a) * r0); g.lineTo(C + Math.cos(a) * r1, C + Math.sin(a) * r1); g.stroke();
    g.strokeStyle = "#fff4b8"; g.lineWidth = 8; g.beginPath(); g.moveTo(C + Math.cos(a) * r0, C + Math.sin(a) * r0); g.lineTo(C + Math.cos(a) * r1, C + Math.sin(a) * r1); g.stroke();
  }
};
/** the CLANG: cartoon impact lines for ~4 frames and a white glint that ramps in over 3 frames (no one-frame light
 *  pop: CAMERA's cut counter would see it) and fades */
export const impact = (out: Stage, p: V3, size: number, t: number, t0: number) => {
  const a = t - t0, u = a / 0.14;
  if (a < 0 || a > 0.28) return;
  if (u <= 1) {
    const v = Math.min(3, step(t - t0, 30));
    pushFx(out, { key: `g2impact|${v}`, cw: 256, ch: 256, draw: (pp) => drawImpact(pp, v), x: p[0], y: p[1], z: p[2], w: size * (0.8 + 0.5 * u), h: size * (0.8 + 0.5 * u), rot: v * 0.4, mode: "cut" });
  }
  const k = smooth(a / 0.1) * (1 - smooth((a - 0.1) / 0.18));
  if (k > 0.01) pushFx(out, { key: "g2glint", cw: 128, ch: 128, draw: drawGlint, x: p[0], y: p[1], z: p[2], w: size * 1.3 * (0.6 + 0.4 * k), h: size * 1.3 * (0.6 + 0.4 * k), rot: 0.4, mode: "add", gain: 6 * k });
};

// ======================================================================================================
// SPARKS (hammer on the die)
// ======================================================================================================
const SPARK_COLS = ["#fffbe6", "#ffe680", "#ffb43a", "#ff7a22"];
const drawSpark = (p: Pen, c: number) => {
  const g = p.g, col = SPARK_COLS[Math.min(3, c + 1)];
  const gr = g.createLinearGradient(0, 0, 0, 128); gr.addColorStop(0, rgba(col, 0)); gr.addColorStop(0.6, rgba(col, 0.8)); gr.addColorStop(0.9, rgba(SPARK_COLS[c], 1)); gr.addColorStop(1, "rgba(255,250,230,1)");
  g.fillStyle = gr; g.beginPath(); g.moveTo(16, 0); g.lineTo(19, 108); g.arc(16, 114, 4, 0, Math.PI); g.lineTo(13, 108); g.closePath(); g.fill();
};
export type SparkOpts = { t0: number; n?: number; speed?: number; size?: number; seed?: number; dir?: V3; flash?: boolean; light?: boolean };
/** a burst of hammer sparks at p from t0 (speed m/s, size = scale of the streaks), the CLANG flash and a warm light pop */
export const sparks = (out: Stage, p: V3, t: number, cam: CamInfo, o: SparkOpts) => {
  const a = t - o.t0;
  if (a < 0 || a > 0.9) return;
  const n = o.n ?? 26, sp = o.speed ?? 3.2, sz = o.size ?? 0.05, seed = o.seed ?? 1, dir = o.dir ?? [0, 1, 0];
  for (let i = 0; i < n; i++) {
    const life = 0.22 + 0.4 * hash(i, seed + 1);
    if (a > life) continue;
    const az = hash(i, seed + 2) * TAU, el = 0.15 + 1.2 * hash(i, seed + 3), s = sp * (0.45 + 0.8 * hash(i, seed + 4));
    const v: V3 = [Math.cos(az) * Math.cos(el) * s + dir[0] * s * 0.4, Math.sin(el) * s * 0.9 + dir[1] * s * 0.3, Math.sin(az) * Math.cos(el) * s + dir[2] * s * 0.4];
    const q: V3 = [p[0] + v[0] * a, p[1] + v[1] * a - 4.9 * a * a, p[2] + v[2] * a];
    const vv: V3 = [v[0], v[1] - 9.8 * a, v[2]], sd = screenDir(cam, q, vv);
    const L = Math.max(sz * 0.5, sd.len * 0.026) * (1 - 0.4 * (a / life));
    const c = Math.min(2, Math.floor((a / life) * 3));
    pushFx(out, { key: `g2spark|${c}`, cw: 32, ch: 128, draw: (pp) => drawSpark(pp, c), x: q[0], y: q[1], z: q[2], w: sz * 0.2, h: L, rot: sd.rot + Math.PI, mode: "add", gain: 3.4 * (1 - 0.5 * (a / life)) * smooth(a / 0.08) });
  }
  if (o.flash !== false) impact(out, p, sz * 5.5, t, o.t0);
  if (o.light !== false && a < 0.4) { const k = smooth(a / 0.1) * (1 - smooth((a - 0.1) / 0.3)); out.glows.push({ p, col: [2.2 * k, 1.4 * k, 0.5 * k], r: 1.6 }); }
};

// ======================================================================================================
// STEAM / SMOKE / DUST
// ======================================================================================================
const drawWisp = (p: Pen, v: number) => {
  const g = p.g, r = rnd(v * 7 + 3);
  g.lineCap = "round"; g.lineJoin = "round";
  const pts: [number, number][] = [];
  const amp = 14 + r() * 10, ph = r() * TAU;
  for (let i = 0; i <= 24; i++) { const y = 248 - i * 9.6, x = 64 + Math.sin(ph + i * 0.42) * amp * (0.35 + i / 24) + (r() - 0.5) * 2; pts.push([x, y]); }
  for (const [w, col] of [[22, "rgba(196,196,222,0.55)"], [14, "rgba(255,255,255,0.85)"]] as const) {
    g.strokeStyle = col; g.lineWidth = w; g.beginPath(); pts.forEach(([x, y], i) => (i ? g.lineTo(x, y) : g.moveTo(x, y))); g.stroke();
  }
  // curl at the top
  const [tx, ty] = pts[pts.length - 1];
  g.strokeStyle = "rgba(255,255,255,0.8)"; g.lineWidth = 10; g.beginPath(); g.arc(tx + 10, ty + 4, 10, Math.PI, Math.PI * 2.4); g.stroke();
};
/** steam wisps curling up off a hot coin at p (size = column height, m; k = strength 0..1) */
export const steam = (out: Stage, p: V3, size: number, t: number, o: { seed?: number; k?: number; n?: number } = {}) => {
  const k = clamp01(o.k ?? 1), n = o.n ?? 3, seed = o.seed ?? 0;
  if (k < 0.02) return;
  for (let i = 0; i < n; i++) {
    const per = 1.1, ph = (t / per + i / n + hash(i, seed) * 0.3) % 1, v = (i + seed + Math.floor(t / per + i / n)) % 6;
    const a = Math.sin(Math.PI * ph) ** 1.2 * k, aq = Math.round(a * 6) / 6;
    if (aq <= 0) continue;
    const h = size * (0.55 + 0.6 * ph);
    pushFx(out, { key: `g2wisp|${v}|${aq}`, cw: 128, ch: 256, draw: (pp) => { pp.g.globalAlpha = aq; drawWisp(pp, v); pp.g.globalAlpha = 1; },
      x: p[0] + (hash(i, seed + 3) - 0.5) * size * 0.3, y: p[1] + h * 0.5 + ph * size * 0.35, z: p[2], w: h * 0.42, h, mode: "soft", yawOnly: true });
  }
};
const drawCloud = (p: Pen, v: number, lit: string, shade: string, a: number, ink: boolean | number) => {
  const g = p.g, r = rnd(v * 19 + 2), lobes: [number, number, number][] = [];
  for (let i = 0; i < 6; i++) lobes.push([128 + (r() - 0.5) * 110, 138 + (r() - 0.5) * 50 - (i % 3 === 0 ? 28 : 0), 40 + r() * 34]);
  g.save(); g.globalAlpha = a;
  if (ink) { const iw = typeof ink === "number" ? ink : 5; g.fillStyle = INK; g.beginPath(); for (const [x, y, rr] of lobes) { g.moveTo(x + rr + iw, y); g.arc(x, y, rr + iw, 0, TAU); } g.fill(); }
  g.fillStyle = shade; g.beginPath(); for (const [x, y, rr] of lobes) { g.moveTo(x + rr, y); g.arc(x, y, rr, 0, TAU); } g.fill();
  g.fillStyle = lit; g.beginPath(); for (const [x, y, rr] of lobes) { g.moveTo(x - 8 + rr * 0.78, y - 12); g.arc(x - 8, y - 12, rr * 0.78, 0, TAU); } g.fill();
  g.restore();
};
export type SmokeOpts = { h?: number; w?: number; rate?: number; drift?: V3; seed?: number; lit?: string; shade?: string; k?: number };
/** a cartoon smoke column rising from p (forge chimney): puffs grow, drift with the wind, thin out at the top */
export const smoke = (out: Stage, p: V3, t: number, o: SmokeOpts = {}) => {
  const H = o.h ?? 6, W = o.w ?? 1.1, rate = o.rate ?? 3.2, life = 3.4, seed = o.seed ?? 0, drift = o.drift ?? [0.5, 0, 0.1], k = o.k ?? 1;
  const lit = o.lit ?? "#d9d0cc", shade = o.shade ?? "#8a7f92";
  const i1 = Math.floor(t * rate), i0 = i1 - Math.ceil(life * rate);
  for (let i = i0; i <= i1; i++) {
    const tb = (i + hash(i, seed) * 0.5) / rate, a = t - tb;
    if (a < 0 || a > life) continue;
    const u = a / life, v = ((i % 8) + 8) % 8;
    const aq = Math.max(1, Math.round((1 - u) ** 0.9 * Math.min(1, 0.4 + u * 8) * 5 * k)) / 5;
    const s = W * (0.4 + 1.6 * u ** 0.8);
    const y = p[1] + H * u ** 0.85;
    const x = p[0] + drift[0] * u * u * H * 0.6 + Math.sin(i * 1.7 + a * 1.3) * W * 0.12, z = p[2] + drift[2] * u * u * H * 0.6;
    pushFx(out, { key: `g2cloud|${v}|${aq}|${lit}`, cw: 256, ch: 256, draw: (pp) => drawCloud(pp, v, lit, shade, aq, 3), x, y, z, w: s, h: s, rot: (hash(i, seed + 2) - 0.5) * 0.6, mode: "soft" });
  }
};
const drawPuff = (p: Pen, v: number, lit: string, shade: string) => drawCloud(p, v, lit, shade, 1, true);
const drawHiss = (p: Pen, v: number) => {
  const g = p.g, r = rnd(v * 5 + 1);
  g.lineCap = "round";
  for (let i = 0; i < 4; i++) {
    const y = 60 + i * 40 + (r() - 0.5) * 10, x0 = 20 + r() * 20, len = 120 + r() * 80;
    for (const [w, col] of [[12, INK], [6, "#ffffff"]] as const) { g.strokeStyle = col; g.lineWidth = w; g.beginPath(); g.moveTo(x0, y); g.bezierCurveTo(x0 + len * 0.3, y - 14, x0 + len * 0.6, y + 14, x0 + len, y - 4); g.stroke(); }
  }
};
export type PuffOpts = { seed?: number; n?: number; dur?: number; lit?: string; shade?: string; hiss?: boolean };
/** cartoon dust puffs bursting out and up from p at t0 (size = spread, m); hiss = the deflating coin's air lines */
export const puffs = (out: Stage, p: V3, size: number, t: number, t0: number, o: PuffOpts = {}) => {
  const dur = o.dur ?? 0.75, u = (t - t0) / dur;
  if (u < 0 || u >= 1) return;
  const seed = o.seed ?? 0, n = o.n ?? 6, e = easeOut(u);
  if (o.hiss) {
    const v = step(t, 15) % 3, s = size * (0.6 + 0.5 * e);
    pushFx(out, { key: `g2hiss|${v}`, cw: 256, ch: 256, draw: (pp) => drawHiss(pp, v), x: p[0] + size * 0.3 * e, y: p[1], z: p[2], w: s, h: s, rot: -0.15, mode: "cut" });
    return;
  }
  const lit = o.lit ?? "#f6e2c2", shade = o.shade ?? "#c4a7b4";
  for (let i = 0; i < n; i++) {
    const a = (i / n) * TAU + hash(i, seed) * 0.8, d = size * 0.5 * e * (0.6 + 0.5 * hash(i, seed + 1));
    const s = size * (0.42 - 0.3 * u) * (0.75 + 0.5 * hash(i, seed + 2)) * (u < 0.15 ? u / 0.15 : 1);
    if (s <= 0.005) continue;
    const v = (i + seed) % 6;
    pushFx(out, { key: `g2puff|${v}|${lit}`, cw: 256, ch: 256, draw: (pp) => drawPuff(pp, v, lit, shade), x: p[0] + Math.cos(a) * d, y: p[1] + s * 0.4 + size * 0.22 * e * hash(i, seed + 3), z: p[2] + Math.sin(a) * d * 0.5, w: s, h: s, mode: "cut" });
  }
};

// ======================================================================================================
// FORGE (the charcoal pit)
// ======================================================================================================
const drawCoals = (p: Pen, v: number, k: number) => {
  const g = p.g, r = rnd(31), C = 128;
  for (let i = 0; i < 46; i++) {
    const a = r() * TAU, q = Math.sqrt(r()) * 100, x = C + Math.cos(a) * q, y = C + Math.sin(a) * q * 0.9, rr = 9 + r() * 12, ph = r();
    const glow = 0.5 + 0.5 * Math.sin(TAU * (ph + v / 8));
    g.fillStyle = "#2a1f22"; g.beginPath(); g.ellipse(x, y, rr, rr * 0.8, r() * 3, 0, TAU); g.fill();
    g.strokeStyle = `rgba(255,${Math.round(110 + 110 * glow)},${Math.round(40 * glow)},${(0.55 + 0.45 * glow * k).toFixed(3)})`; g.lineWidth = 3 + 2 * glow;
    g.beginPath(); g.moveTo(x - rr * 0.6, y); g.lineTo(x + rr * 0.1, y - rr * 0.3); g.lineTo(x + rr * 0.6, y + rr * 0.2); g.stroke();
  }
  g.strokeStyle = INK; g.lineWidth = 8; g.beginPath(); g.ellipse(C, C, 112, 102, 0, 0, TAU); g.stroke();
};
const drawCoalGlow = (p: Pen) => {
  const g = p.g, C = 64, gr = g.createRadialGradient(C, C, 4, C, C, 64);
  gr.addColorStop(0, "rgba(255,220,140,1)"); gr.addColorStop(0.45, "rgba(255,120,40,0.7)"); gr.addColorStop(1, "rgba(255,60,20,0)");
  g.fillStyle = gr; g.fillRect(0, 0, 128, 128);
};
/** the charcoal pit at p (size = diameter, m): coal bed with flickering seams, HDR glow, rising embers, warm light */
export const forge = (out: Stage, p: V3, size: number, t: number, cam: CamInfo, o: { k?: number; seed?: number; embers?: boolean; light?: boolean } = {}) => {
  const k = o.k ?? 1, v = step(t, 10) % 8, fl = 1 + 0.08 * Math.sin(t * 17 + (o.seed ?? 0)) + 0.05 * Math.sin(t * 31);
  pushFx(out, { key: `g2coals|${v}|${Math.round(k * 4)}`, cw: 256, ch: 256, draw: (pp) => drawCoals(pp, v, k), x: p[0], y: p[1] + 0.01, z: p[2], w: size, h: size, flat: true, mode: "cut" });
  pushFx(out, { key: "g2coalGlow", cw: 128, ch: 128, draw: drawCoalGlow, x: p[0], y: p[1] + 0.02, z: p[2], w: size * 1.1, h: size * 1.1, flat: true, mode: "add", gain: 1.8 * k * fl });
  pushFx(out, { key: "g2coalGlow", cw: 128, ch: 128, draw: drawCoalGlow, x: p[0], y: p[1] + size * 0.25, z: p[2], w: size * 1.6, h: size * 0.9, mode: "add", gain: 0.9 * k * fl, yawOnly: true });
  if (o.embers !== false) sparks(out, [p[0], p[1] + 0.05, p[2]], (t % 0.9) + 0, cam, { t0: 0, n: 6, speed: 0.9, size: size * 0.18, seed: Math.floor(t / 0.9) + (o.seed ?? 0), dir: [0, 1.4, 0], flash: false, light: false });
  if (o.light !== false) out.glows.push({ p: [p[0], p[1] + size * 0.4, p[2]], col: [1.8 * k * fl, 0.75 * k * fl, 0.2 * k * fl], r: Math.max(1.6, size * 5) });
};

// ======================================================================================================
// MOTH / SWEAT / DIZZY STARS
// ======================================================================================================
const drawMoth = (p: Pen, wing: number, flip: boolean) => {
  const g = p.g, C = 128;
  g.save(); if (flip) { g.translate(256, 0); g.scale(-1, 1); }
  g.lineJoin = "round"; g.lineCap = "round";
  const W = [1, 0.55, 0.12, 0.55][wing], up = [0, -8, -14, -8][wing];
  const wingShape = (s: number, big: boolean) => {
    g.save(); g.translate(C, C + (big ? -4 : 14)); g.scale(s * W + (1 - W) * 0.2 * s, 1);
    g.beginPath();
    if (big) { g.moveTo(0, 0); g.bezierCurveTo(30, -70 + up, 105, -66 + up, 112, -18 + up * 0.5); g.bezierCurveTo(98, 8, 40, 12, 0, 6); }
    else { g.moveTo(0, 2); g.bezierCurveTo(30, 12, 82, 30, 74, 62); g.bezierCurveTo(40, 66, 10, 36, 0, 14); }
    g.closePath();
    g.fillStyle = big ? "#cdb995" : "#bca784"; g.fill(); g.lineWidth = 9; g.strokeStyle = INK; g.stroke();
    if (big) { g.fillStyle = "#8a7660"; g.beginPath(); g.arc(70, -30 + up * 0.6, 11, 0, TAU); g.fill(); g.fillStyle = "#efe2c4"; g.beginPath(); g.arc(70, -30 + up * 0.6, 4, 0, TAU); g.fill(); }
    g.restore();
  };
  for (const s of [-1, 1]) { wingShape(s, false); wingShape(s, true); }
  // body
  g.fillStyle = "#7d6a58"; g.beginPath(); g.ellipse(C, C + 18, 14, 44, 0, 0, TAU); g.fill(); g.lineWidth = 9; g.strokeStyle = INK; g.stroke();
  g.fillStyle = "#9b876f"; g.beginPath(); g.arc(C, C - 26, 16, 0, TAU); g.fill(); g.stroke();
  // eyes + feathery antennae
  g.fillStyle = INK; g.beginPath(); g.arc(C - 7, C - 28, 4.5, 0, TAU); g.arc(C + 7, C - 28, 4.5, 0, TAU); g.fill();
  g.lineWidth = 5; g.strokeStyle = INK;
  for (const s of [-1, 1]) { g.beginPath(); g.moveTo(C + s * 6, C - 40); g.quadraticCurveTo(C + s * 20, C - 70, C + s * 34, C - 74); g.stroke(); for (let i = 0; i < 4; i++) { const x = C + s * (12 + i * 6), y = C - 52 - i * 5; g.beginPath(); g.moveTo(x, y); g.lineTo(x + s * 7, y - 7); g.stroke(); } }
  g.restore();
};
export type MothOpts = { t0: number; t1?: number; size?: number; seed?: number; to?: V3; path?: V3[] | ((t: number) => V3) };
/** a moth flapping along a fluttering path from p (out of the chest) toward `to` (past the Sultan's nose) */
export const moth = (out: Stage, p: V3, t: number, cam: CamInfo, o: MothOpts) => {
  const t1 = o.t1 ?? o.t0 + 2.5, u = (t - o.t0) / (t1 - o.t0);
  if (u < 0 || u > 1) return;
  const seed = o.seed ?? 0, size = o.size ?? 0.16;
  const at = (uu: number): V3 => {
    if (typeof o.path === "function") return o.path(o.t0 + uu * (t1 - o.t0));
    const pts = o.path ?? [p, [(p[0] + (o.to ?? p)[0]) / 2 + 0.3, Math.max(p[1], (o.to ?? p)[1]) + 0.5, (p[2] + (o.to ?? p)[2]) / 2], o.to ?? [p[0], p[1] + 2, p[2]]];
    const n = pts.length - 1, x = clamp01(uu) * n, i = Math.min(n - 1, Math.floor(x)), f = x - i;
    const P0 = pts[Math.max(0, i - 1)], P1 = pts[i], P2 = pts[i + 1], P3 = pts[Math.min(n, i + 2)];
    const cr = (a: number, b: number, c: number, d: number) => 0.5 * (2 * b + (-a + c) * f + (2 * a - 5 * b + 4 * c - d) * f * f + (-a + 3 * b - 3 * c + d) * f * f * f);
    return [cr(P0[0], P1[0], P2[0], P3[0]), cr(P0[1], P1[1], P2[1], P3[1]), cr(P0[2], P1[2], P2[2], P3[2])];
  };
  const q = at(u), q2 = at(Math.min(1, u + 0.02));
  const fl: V3 = [q[0] + Math.sin(t * 17 + seed) * size * 0.35, q[1] + Math.sin(t * 23 + seed * 2) * size * 0.45 + Math.abs(Math.sin(t * 7)) * size * 0.3, q[2]];
  const sd = screenDir(cam, q, [q2[0] - q[0], q2[1] - q[1], q2[2] - q[2]]);
  const flip = Math.sin(sd.rot) < 0, wing = step(t, 28) % 4;
  pushFx(out, { key: `g2moth|${wing}|${flip ? 1 : 0}`, cw: 256, ch: 256, draw: (pp) => drawMoth(pp, wing, flip), x: fl[0], y: fl[1], z: fl[2], w: size, h: size, rot: (flip ? 1 : -1) * 0.25 + Math.sin(t * 9) * 0.12, mode: "cut" });
  for (let i = 1; i <= 3; i++) { // moth dust
    const b = at(Math.max(0, u - i * 0.03));
    glint(out, [b[0], b[1] - size * 0.1, b[2]], size * 0.18, 0.5 * (1 - i / 4), { gain: 1.2 });
  }
};
const drawDrop = (p: Pen) => {
  const g = p.g;
  g.lineJoin = "round";
  g.beginPath(); g.moveTo(64, 10); g.bezierCurveTo(78, 46, 104, 70, 104, 98); g.bezierCurveTo(104, 122, 86, 136, 64, 136); g.bezierCurveTo(42, 136, 24, 122, 24, 98); g.bezierCurveTo(24, 70, 50, 46, 64, 10); g.closePath();
  g.fillStyle = "#9fd4ff"; g.fill(); g.lineWidth = 9; g.strokeStyle = INK; g.stroke();
  g.fillStyle = "#ffffff"; g.beginPath(); g.ellipse(50, 98, 7, 15, 0.3, 0, TAU); g.fill();
};
export type SweatOpts = { t0: number; side?: number; size?: number; mode?: "bead" | "fly"; n?: number; dur?: number; seed?: number };
/** a sweat drop at a temple point p: "bead" pops on and slides down, "fly" throws drops off the head */
export const sweat = (out: Stage, p: V3, t: number, cam: CamInfo, o: SweatOpts) => {
  const dur = o.dur ?? 1.2, u = (t - o.t0) / dur, s = o.size ?? 0.09, side = o.side ?? 1;
  if (u < 0 || u > 1) return;
  const A = camAxes(cam, p);
  const at = (dx: number, dy: number): V3 => [p[0] + A.r[0] * dx + A.u[0] * dy, p[1] + A.r[1] * dx + A.u[1] * dy, p[2] + A.r[2] * dx + A.u[2] * dy];
  if ((o.mode ?? "bead") === "bead") {
    const pop = u < 0.12 ? easeOut(u / 0.12) * 1.15 : 1.15 - 0.15 * smooth((u - 0.12) / 0.1);
    const fade = u > 0.8 ? 1 - (u - 0.8) / 0.2 : 1;
    const q = at(side * s * 0.15, -s * 0.6 * smooth((u - 0.15) / 0.75));
    pushFx(out, { key: "g2drop", cw: 128, ch: 148, draw: drawDrop, x: q[0], y: q[1], z: q[2], w: s * pop * fade, h: s * 1.16 * pop * fade, rot: -side * 0.18, mode: "cut" });
    return;
  }
  const n = o.n ?? 3;
  for (let i = 0; i < n; i++) {
    const a = (i - (n - 1) / 2) * 0.5 + side * 0.9, sp = 1.4 + 0.5 * hash(i, o.seed ?? 0), tt = u * dur;
    const dx = Math.sin(a) * sp * tt * side, dy = Math.cos(a) * sp * tt - 4.9 * tt * tt;
    const q = at(dx * 0.6, dy * 0.6), sv = screenDir(cam, q, [A.r[0] * Math.sin(a) * side + A.u[0] * (Math.cos(a) - 9.8 * tt / sp), A.r[1] * Math.sin(a) * side + A.u[1] * (Math.cos(a) - 9.8 * tt / sp), A.r[2] * Math.sin(a) * side + A.u[2] * (Math.cos(a) - 9.8 * tt / sp)]);
    pushFx(out, { key: "g2drop", cw: 128, ch: 148, draw: drawDrop, x: q[0], y: q[1], z: q[2], w: s * 0.6, h: s * 0.7, rot: sv.rot + Math.PI, mode: "cut" });
  }
};
const drawStar5 = (p: Pen, col: string) => {
  const g = p.g, C = 64, pts: [number, number][] = [];
  for (let i = 0; i < 10; i++) { const a = (i / 10) * TAU - Math.PI / 2, r = i % 2 ? 22 : 54; pts.push([C + Math.cos(a) * r, C + Math.sin(a) * r]); }
  g.lineJoin = "round"; g.beginPath(); pts.forEach(([x, y], i) => (i ? g.lineTo(x, y) : g.moveTo(x, y))); g.closePath();
  g.fillStyle = col; g.fill(); g.lineWidth = 9; g.strokeStyle = INK; g.stroke();
  g.fillStyle = "rgba(255,255,255,0.7)"; g.beginPath(); g.arc(C - 8, C - 10, 6, 0, TAU); g.fill();
};
/** little stars circling a dazed head (p = above the head), ellipse radius r (m) */
export const dizzy = (out: Stage, p: V3, t: number, cam: CamInfo, o: { t0: number; t1?: number; r?: number; n?: number; size?: number }) => {
  if (t < o.t0 || t > (o.t1 ?? o.t0 + 3)) return;
  const A = camAxes(cam, p), r = o.r ?? 0.22, n = o.n ?? 3, k = smooth((t - o.t0) / 0.2);
  for (let i = 0; i < n; i++) {
    const a = t * 4.2 + (i / n) * TAU, dx = Math.cos(a) * r, dy = Math.sin(a) * r * 0.28, depth = Math.sin(a) * r * 0.5;
    const q: V3 = [p[0] + A.r[0] * dx + A.u[0] * dy - A.f[0] * depth, p[1] + A.r[1] * dx + A.u[1] * dy - A.f[1] * depth, p[2] + A.r[2] * dx + A.u[2] * dy - A.f[2] * depth];
    const s = (o.size ?? 0.09) * k * (0.85 + 0.15 * Math.sin(a));
    pushFx(out, { key: "g2star|#ffd23a", cw: 128, ch: 128, draw: (pp) => drawStar5(pp, "#ffd23a"), x: q[0], y: q[1], z: q[2], w: s, h: s, rot: a * 0.5, mode: "cut" });
  }
};

// ======================================================================================================
// LIGHT: streaks, shafts, halo
// ======================================================================================================
const drawStreak = (p: Pen) => {
  const g = p.g, gr = g.createLinearGradient(0, 0, 0, 256);
  gr.addColorStop(0, "rgba(255,255,255,0)"); gr.addColorStop(1, "rgba(255,252,236,0.95)");
  g.fillStyle = gr; g.beginPath(); g.moveTo(32, 0); g.lineTo(46, 246); g.arc(32, 246, 14, 0, Math.PI); g.lineTo(18, 246); g.closePath(); g.fill();
};
/** a white motion streak from a (tail) to b (head), width w (m) */
export const streak = (out: Stage, a: V3, b: V3, w: number, cam: CamInfo, o: { gain?: number } = {}) => {
  const m: V3 = [(a[0] + b[0]) / 2, (a[1] + b[1]) / 2, (a[2] + b[2]) / 2], sd = screenDir(cam, m, [b[0] - a[0], b[1] - a[1], b[2] - a[2]]);
  if (sd.len < w * 0.8) return;
  pushFx(out, { key: "g2streak", cw: 64, ch: 256, draw: drawStreak, x: m[0], y: m[1], z: m[2], w, h: sd.len, rot: sd.rot + Math.PI, mode: "add", gain: o.gain ?? 1.4 });
};
const drawShaft = (p: Pen, col: string) => {
  const g = p.g, W = 128, H = 512;
  const gx = g.createLinearGradient(0, 0, W, 0);
  gx.addColorStop(0, rgba(col, 0)); gx.addColorStop(0.22, rgba(col, 0.55)); gx.addColorStop(0.5, rgba(col, 0.85)); gx.addColorStop(0.78, rgba(col, 0.55)); gx.addColorStop(1, rgba(col, 0));
  g.fillStyle = gx; g.fillRect(0, 0, W, H);
  g.globalCompositeOperation = "destination-in";
  const gy = g.createLinearGradient(0, 0, 0, H); gy.addColorStop(0, "rgba(0,0,0,0.15)"); gy.addColorStop(0.12, "rgba(0,0,0,1)"); gy.addColorStop(0.7, "rgba(0,0,0,0.7)"); gy.addColorStop(1, "rgba(0,0,0,0)");
  g.fillStyle = gy; g.fillRect(0, 0, W, H);
  g.globalCompositeOperation = "source-over";
};
export type ShaftOpts = { dir: V3; len?: number; w?: number; n?: number; gap?: V3; gain?: number; col?: string; t0?: number };
/** soft light shafts raking in from p along dir (the sun through the hall's open side): n parallel beams `gap` apart */
export const shafts = (out: Stage, p: V3, t: number, cam: CamInfo, o: ShaftOpts) => {
  const k = o.t0 === undefined ? 1 : smooth((t - o.t0) / 0.6);
  if (k < 0.01) return;
  const len = o.len ?? 8, w = o.w ?? 1.2, n = o.n ?? 3, gap = o.gap ?? [2.6, 0, 0], col = o.col ?? "#ffe2b0";
  const dl = Math.hypot(...o.dir) || 1, d: V3 = [o.dir[0] / dl, o.dir[1] / dl, o.dir[2] / dl];
  for (let i = 0; i < n; i++) {
    const a: V3 = [p[0] + gap[0] * i, p[1] + gap[1] * i, p[2] + gap[2] * i], b: V3 = [a[0] + d[0] * len, a[1] + d[1] * len, a[2] + d[2] * len];
    const m: V3 = [(a[0] + b[0]) / 2, (a[1] + b[1]) / 2, (a[2] + b[2]) / 2], sd = screenDir(cam, m, [b[0] - a[0], b[1] - a[1], b[2] - a[2]]);
    const fl = 0.9 + 0.1 * Math.sin(t * 0.7 + i * 2.1);
    pushFx(out, { key: `g2shaft|${col}`, cw: 128, ch: 512, draw: (pp) => drawShaft(pp, col), x: m[0], y: m[1], z: m[2], w: w * (0.85 + 0.3 * hash(i, 4)), h: sd.len, rot: sd.rot + Math.PI, mode: "add", gain: (o.gain ?? 0.55) * k * fl });
  }
};

// ======================================================================================================
// REFERENCE-3 SET (LC8h study): gold energy streaks, speed lines, golden-hour embers, sun glare, backlit dust haze,
// impact dust + pebble debris, the face imprint
// ======================================================================================================
/** a jagged gold flame streak (energy aura / coin trail): v = shape variant 0..5, k = flicker frame 0..3 */
const drawEnergy = (p: Pen, v: number, k: number) => {
  const g = p.g, r = rnd(v * 29 + k * 7 + 1), W = 64, H = 256;
  const edge = (s: number, wk: number) => {
    const pts: [number, number][] = [];
    for (let i = 0; i <= 11; i++) {
      const u = i / 11, prof = Math.sin(Math.PI * Math.min(1, u * 1.3 + 0.04)) ** 0.7 * (1 - 0.55 * u);
      const jag = (i % 2 ? 0.5 : 1) * (0.8 + 0.4 * r());
      pts.push([W / 2 + s * prof * jag * W * 0.47 * wk + (r() - 0.5) * 3, H - 4 - u * (H - 8)]);
    }
    return pts;
  };
  const shape = (wk: number) => { const L = edge(-1, wk), R = edge(1, wk).reverse(); g.beginPath(); [...L, ...R].forEach(([x, y], i) => (i ? g.lineTo(x, y) : g.moveTo(x, y))); g.closePath(); };
  const gx = g.createLinearGradient(0, 0, W, 0);
  gx.addColorStop(0, "rgba(255,140,20,0.85)"); gx.addColorStop(0.3, "rgba(255,196,40,1)"); gx.addColorStop(0.5, "rgba(255,236,120,1)"); gx.addColorStop(0.7, "rgba(255,196,40,1)"); gx.addColorStop(1, "rgba(255,140,20,0.85)");
  shape(1); g.fillStyle = gx; g.fill();
  shape(0.4); g.fillStyle = "rgba(255,252,228,1)"; g.fill();
};
export type EnergyOpts = { t0?: number; t1?: number; h?: number; r?: number; n?: number; seed?: number; gain?: number };
/** gold energy streaks flickering upward around p (a power-up aura: the shimmer, a heroic beat), h = height (m) */
export const energy = (out: Stage, p: V3, t: number, cam: CamInfo, o: EnergyOpts = {}) => {
  const env = (o.t0 === undefined ? 1 : smooth((t - o.t0) / 0.12)) * (o.t1 === undefined ? 1 : 1 - smooth((t - o.t1 + 0.25) / 0.25));
  if (env < 0.01) return;
  const A = camAxes(cam, p), h = o.h ?? 2, r = o.r ?? 0.5, n = o.n ?? 7, seed = o.seed ?? 0;
  for (let i = 0; i < n; i++) {
    const a = (i / n) * TAU + hash(i, seed) * 0.6, dx = Math.cos(a) * r, dz = Math.sin(a) * r * 0.6;
    const hi = h * (0.45 + 0.55 * hash(i, seed + 1)), sp = 1.4 + 1.2 * hash(i, seed + 2);
    const ph = (t * sp + hash(i, seed + 3)) % 1, yc = p[1] + hi * 0.5 + ph * h * 0.3 - h * 0.08;
    const v = (i + seed) % 6, k = (step(t, 15) + i) % 4;
    pushFx(out, { key: `g2energy|${v}|${k}`, cw: 64, ch: 256, draw: (pp) => drawEnergy(pp, v, k), x: p[0] + A.r[0] * dx - A.f[0] * dz, y: yc, z: p[2] + A.r[2] * dx - A.f[2] * dz,
      w: hi * 0.22, h: hi, rot: (hash(i, seed + 4) - 0.5) * 0.16, mode: "add", gain: (o.gain ?? 3) * env * (0.55 + 0.45 * Math.sin(Math.PI * ph)) });
  }
};
export type BurstOpts2 = { t0: number; dur?: number; r0?: number; len?: number; n?: number; gain?: number; seed?: number };
/** a radial burst of gold energy streaks round p (the shimmer's power-up flash): r0 = inner radius, len = streak length */
export const energyBurst = (out: Stage, p: V3, t: number, cam: CamInfo, o: BurstOpts2) => {
  const dur = o.dur ?? 0.5, u = (t - o.t0) / dur;
  if (u < 0 || u > 1) return;
  const A = camAxes(cam, p), n = o.n ?? 10, r0 = o.r0 ?? 0.1, len = o.len ?? 0.15, seed = o.seed ?? 0, fade = (1 - u) ** 1.4;
  for (let i = 0; i < n; i++) {
    const a = (i / n) * TAU + hash(i, seed) * 0.3, L = len * (0.6 + 0.6 * hash(i, seed + 1)) * easeOut(u * 1.6) * (1 - 0.25 * u);
    if (L < 1e-3) continue;
    const q = r0 + L * 0.5 + u * len * 0.3, dx = Math.cos(a) * q, dy = Math.sin(a) * q, v = (i + seed) % 6, k = (step(t, 20) + i) % 4;
    pushFx(out, { key: `g2energy|${v}|${k}`, cw: 64, ch: 256, draw: (pp) => drawEnergy(pp, v, k), x: p[0] + A.r[0] * dx + A.u[0] * dy, y: p[1] + A.r[1] * dx + A.u[1] * dy, z: p[2] + A.r[2] * dx + A.u[2] * dy,
      w: L * 0.3, h: L, rot: a - Math.PI / 2, mode: "add", gain: (o.gain ?? 2.4) * fade });
  }
};
/** a jagged gold flame streak from a (tail) to b (head): the flicked coin's energy trail */
export const goldTrail = (out: Stage, a: V3, b: V3, w: number, t: number, cam: CamInfo, o: { gain?: number } = {}) => {
  const m: V3 = [(a[0] + b[0]) / 2, (a[1] + b[1]) / 2, (a[2] + b[2]) / 2], sd = screenDir(cam, m, [b[0] - a[0], b[1] - a[1], b[2] - a[2]]);
  if (sd.len < w) return;
  const v = step(t, 15) % 6, k = step(t, 30) % 4;
  pushFx(out, { key: `g2energy|${v}|${k}`, cw: 64, ch: 256, draw: (pp) => drawEnergy(pp, v, k), x: m[0], y: m[1], z: m[2], w, h: sd.len * 1.1, rot: sd.rot, mode: "add", gain: o.gain ?? 2.6 });
};
const drawSpeedLine = (p: Pen) => {
  const g = p.g, gr = g.createLinearGradient(0, 0, 0, 256);
  gr.addColorStop(0, "rgba(255,255,255,0)"); gr.addColorStop(0.35, "rgba(255,255,255,0.95)"); gr.addColorStop(0.75, "rgba(255,255,255,0.8)"); gr.addColorStop(1, "rgba(255,255,255,0)");
  g.fillStyle = gr; g.beginPath(); g.moveTo(8, 0); g.lineTo(13, 128); g.lineTo(8, 256); g.lineTo(3, 128); g.closePath(); g.fill();
};
export type SpeedOpts = { t0?: number; t1?: number; size?: number; n?: number; ang?: number; radial?: boolean; gain?: number; w?: number; seed?: number };
/** thin white speed lines streaming past p (size = extent, m): parallel at screen angle `ang` (rad, 0 = vertical,
 *  + = clockwise) or radial toward p (a zoom / burst) */
export const speedLines = (out: Stage, p: V3, t: number, cam: CamInfo, o: SpeedOpts = {}) => {
  const env = (o.t0 === undefined ? 1 : smooth((t - o.t0) / 0.08)) * (o.t1 === undefined ? 1 : 1 - smooth((t - o.t1 + 0.12) / 0.12));
  if (env < 0.01) return;
  const A = camAxes(cam, p), size = o.size ?? 2, n = o.n ?? 16, seed = o.seed ?? 0, ang = o.ang ?? 0, w = o.w ?? size * 0.006;
  const at = (x: number, y: number): V3 => [p[0] + A.r[0] * x + A.u[0] * y, p[1] + A.r[1] * x + A.u[1] * y, p[2] + A.r[2] * x + A.u[2] * y];
  for (let i = 0; i < n; i++) {
    const life = 0.16 + 0.12 * hash(i, seed), x0 = (t + hash(i, seed + 1) * life) / life, c = Math.floor(x0), u = x0 - c, s2 = hash(i * 31 + c, seed + 2);
    const L = size * (0.25 + 0.45 * hash(i * 17 + c, seed + 3)), a = Math.sin(Math.PI * u) * env;
    if (a < 0.03) continue;
    let q: V3, rot: number;
    if (o.radial) {
      const th = s2 * TAU, r0 = size * (0.32 + 0.3 * hash(i * 7 + c, seed + 4)) + (1 - u) * size * 0.15;
      q = at(Math.cos(th) * (r0 + L / 2), Math.sin(th) * (r0 + L / 2)); rot = th - Math.PI / 2;
    } else {
      const s = (s2 - 0.5) * size, along = (0.5 - u) * size * 1.3, dx = Math.sin(ang), dy = Math.cos(ang);
      q = at(Math.cos(ang) * s + dx * along, -Math.sin(ang) * s + dy * along); rot = -ang;
    }
    pushFx(out, { key: "g2speed", cw: 16, ch: 256, draw: drawSpeedLine, x: q[0], y: q[1], z: q[2], w, h: L, rot, mode: "add", gain: (o.gain ?? 1.1) * a });
  }
};
const drawEmber = (p: Pen) => {
  const g = p.g, gr = g.createRadialGradient(32, 32, 0, 32, 32, 32);
  gr.addColorStop(0, "rgba(255,250,214,1)"); gr.addColorStop(0.25, "rgba(255,188,70,1)"); gr.addColorStop(0.55, "rgba(255,92,24,0.6)"); gr.addColorStop(1, "rgba(255,50,10,0)");
  g.fillStyle = gr; g.fillRect(0, 0, 64, 64);
};
export type EmberOpts = { r?: number; n?: number; air?: number; rise?: number; seed?: number; gain?: number; size?: number; t0?: number; t1?: number };
/** golden-hour embers: glowing specks on the ground in radius r around p (feet, hooves) + sparks drifting up */
export const embers = (out: Stage, p: V3, t: number, cam: CamInfo, o: EmberOpts = {}) => {
  const env = (o.t0 === undefined ? 1 : smooth((t - o.t0) / 0.4)) * (o.t1 === undefined ? 1 : 1 - smooth((t - o.t1 + 0.4) / 0.4));
  if (env < 0.01) return;
  const r = o.r ?? 0.8, n = o.n ?? 26, seed = o.seed ?? 0, gain = (o.gain ?? 3) * env, sz = o.size ?? 0.035;
  for (let i = 0; i < n; i++) {
    const a = hash(i, seed) * TAU, q = Math.sqrt(hash(i, seed + 1)) * r, fl = 0.55 + 0.45 * Math.sin(t * (5 + 7 * hash(i, seed + 2)) + 9 * hash(i, seed + 3));
    const s = sz * (0.5 + hash(i, seed + 4));
    pushFx(out, { key: "g2ember", cw: 64, ch: 64, draw: drawEmber, x: p[0] + Math.cos(a) * q, y: p[1] + 0.012, z: p[2] + Math.sin(a) * q, w: s, h: s, flat: true, mode: "add", gain: gain * fl });
  }
  const air = o.air ?? Math.round(n * 0.5), rise = o.rise ?? 0.7;
  for (let j = 0; j < air; j++) {
    const per = 1.1 + 0.9 * hash(j, seed + 5), ph = (t / per + hash(j, seed + 6)) % 1, a = hash(j, seed + 7) * TAU, q = Math.sqrt(hash(j, seed + 8)) * r * 0.9;
    const tw = Math.sin(Math.PI * ph) * (0.6 + 0.4 * Math.sin(t * 13 + j));
    const pos: V3 = [p[0] + Math.cos(a) * q + Math.sin(t * 2.3 + j) * 0.05, p[1] + 0.03 + ph * rise, p[2] + Math.sin(a) * q + Math.cos(t * 1.9 + j) * 0.05];
    if (j % 4 === 0) glint(out, pos, sz * 1.8, tw, { gain: gain * 0.9 });
    else pushFx(out, { key: "g2ember", cw: 64, ch: 64, draw: drawEmber, x: pos[0], y: pos[1], z: pos[2], w: sz * 0.6, h: sz * 0.6, mode: "add", gain: gain * tw });
  }
  void cam;
};
const drawGlare = (p: Pen) => {
  const g = p.g, C = 128;
  const halo = g.createRadialGradient(C, C, 0, C, C, 60); halo.addColorStop(0, "rgba(255,248,224,0.9)"); halo.addColorStop(0.3, "rgba(255,214,140,0.35)"); halo.addColorStop(1, "rgba(255,190,110,0)");
  g.fillStyle = halo; g.fillRect(0, 0, 256, 256);
  const spike = (a: number, L: number, w: number, col: string) => { g.save(); g.translate(C, C); g.rotate(a); g.fillStyle = col; g.beginPath(); g.moveTo(0, -L); g.quadraticCurveTo(w * 0.2, -w * 0.2, w, 0); g.quadraticCurveTo(w * 0.2, w * 0.2, 0, L); g.quadraticCurveTo(-w * 0.2, w * 0.2, -w, 0); g.quadraticCurveTo(-w * 0.2, -w * 0.2, 0, -L); g.fill(); g.restore(); };
  spike(Math.PI / 2, 126, 7, "rgba(255,246,220,1)"); spike(0, 92, 6, "rgba(255,246,220,1)");
  spike(Math.PI / 4, 34, 4, "rgba(255,236,190,0.9)"); spike(-Math.PI / 4, 34, 4, "rgba(255,236,190,0.9)");
  g.fillStyle = "#ffffff"; g.beginPath(); g.arc(C, C, 8, 0, TAU); g.fill();
};
export type GlareOpts = { t0?: number; dur?: number; k?: number; gain?: number; aspect?: number; rot?: number };
/** a sun glare star (anamorphic cartoon glint: long horizontal spike) at p; size = height of the star (m) */
export const glare = (out: Stage, p: V3, size: number, t: number, o: GlareOpts = {}) => {
  let k = o.k ?? 1;
  if (o.t0 !== undefined) { const u = (t - o.t0) / (o.dur ?? 0.6); if (u < 0 || u > 1) return; k *= Math.sin(Math.PI * u) ** 0.7 * smooth((t - o.t0) / 0.1); }
  if (k < 0.02) return;
  const s = size * (0.88 + 0.12 * Math.sin(t * 11 + p[0] * 3)) * (0.5 + 0.5 * k), asp = o.aspect ?? 1.9;
  pushFx(out, { key: "g2glare", cw: 256, ch: 256, draw: drawGlare, x: p[0], y: p[1], z: p[2], w: s * asp, h: s, rot: o.rot ?? 0, mode: "add", gain: (o.gain ?? 5) * k });
};
const drawHaze = (p: Pen, v: number, col: string, a: number) => {
  const g = p.g, r = rnd(v * 41 + 7), [cr, cg, cb] = hexRgb(col);
  for (let i = 0; i < 12; i++) {
    const x = 128 + (r() - 0.5) * 110, y = 136 + (r() - 0.5) * 70, rr = 46 + r() * 56;
    const gr = g.createRadialGradient(x, y, 0, x, y, rr); gr.addColorStop(0, `rgba(${cr},${cg},${cb},${(0.11 * a).toFixed(3)})`); gr.addColorStop(1, `rgba(${cr},${cg},${cb},0)`);
    g.fillStyle = gr; g.fillRect(0, 0, 256, 256);
  }
};
export type HazeOpts = { w?: number; h?: number; d?: number; n?: number; col?: string; gain?: number; seed?: number; swirl?: boolean; spin?: number };
/** a backlit dust haze volume: soft glowing dust drifting in a w x h x d box at p (on the ground), brightest when the
 *  lens looks toward the sun; swirl = a twisting dust column (a dust devil behind the queue) */
export const haze = (out: Stage, p: V3, t: number, cam: CamInfo, o: HazeOpts = {}) => {
  const w = o.w ?? 6, h = o.h ?? 2.4, d = o.d ?? 3, n = o.n ?? 14, seed = o.seed ?? 0, col = o.col ?? "#ffcf8a";
  const f = camAxes(cam, p).f, sun = cam.sun;
  const back = sun ? clamp01(f[0] * sun.x + f[1] * sun.y + f[2] * sun.z) : 0.5, g0 = (o.gain ?? 1) * (0.35 + 0.65 * back);
  const [cr, cg, cb] = hexRgb(col), glow: V3 = [cr / 255, cg / 255, cb / 255], aq = Math.max(1, Math.min(4, Math.round(g0 * 4)));
  for (let i = 0; i < n; i++) {
    let x: number, y: number, z: number, s: number;
    if (o.swirl) {
      const u = i / Math.max(1, n - 1), a = t * (o.spin ?? 1.6) + i * 0.95;
      const rr = (0.12 + 0.88 * u) * w * 0.25;
      x = p[0] + Math.cos(a) * rr; y = p[1] + u * h; z = p[2] + Math.sin(a) * rr * 0.6; s = w * (0.18 + 0.35 * u);
    } else {
      const drift = (t * 0.15 + hash(i, seed)) % 1;
      x = p[0] + (hash(i, seed + 1) - 0.5) * w + (drift - 0.5) * w * 0.2; y = p[1] + h * (0.15 + 0.6 * hash(i, seed + 2)); z = p[2] + (hash(i, seed + 3) - 0.5) * d;
      s = h * (0.9 + 0.8 * hash(i, seed + 4));
    }
    const v = (i + seed) % 4;
    pushFx(out, { key: `g2haze|${v}|${col}|${aq}`, cw: 256, ch: 256, draw: (pp) => drawHaze(pp, v, col, aq / 4), x, y, z, w: s * 1.5, h: s, rot: (hash(i, seed + 5) - 0.5) * 0.5 + (o.swirl ? t * 0.8 : 0), mode: "soft" });
    if (i % 3 === 0 && back > 0.3) pushFx(out, { key: `g2haze|${v}|#ffffff|4`, cw: 256, ch: 256, draw: (pp) => drawHaze(pp, v, "#ffe2b8", 1), x, y, z, w: s * 1.2, h: s * 0.8, mode: "add", gain: 0.5 * g0 * back });
  }
  out.glows.push({ p: [p[0], p[1] + h * 0.4, p[2]], col: glow.map((c) => c * 0.25 * g0) as V3, r: Math.max(w, h) });
};
const drawPebble = (p: Pen, v: number) => {
  const g = p.g, r = rnd(v * 11 + 3), rx = 20 + r() * 8, ry = 14 + r() * 6;
  g.fillStyle = INK; g.beginPath(); g.ellipse(32, 32, rx + 4, ry + 4, r() * 3, 0, TAU); g.fill();
  g.fillStyle = v % 2 ? "#efdcb2" : "#e2c99a"; g.beginPath(); g.ellipse(32, 32, rx, ry, 0, 0, TAU); g.fill();
  g.fillStyle = "rgba(255,255,255,0.65)"; g.beginPath(); g.ellipse(26, 27, rx * 0.35, ry * 0.3, -0.4, 0, TAU); g.fill();
};
export type DebrisOpts = { t0: number; n?: number; speed?: number; size?: number; seed?: number; floor?: number; up?: number; life?: number };
/** outlined pebbles / grit kicked up by an impact at p, bouncing to rest on the floor (falls, face-plants, avalanche) */
export const debris = (out: Stage, p: V3, t: number, cam: CamInfo, o: DebrisOpts) => {
  const a0 = t - o.t0, life = o.life ?? 2.5;
  if (a0 < 0 || a0 > life) return;
  const n = o.n ?? 10, sp = o.speed ?? 1.6, sz = o.size ?? 0.035, seed = o.seed ?? 0, fl = o.floor ?? p[1], fade = 1 - smooth((a0 - life + 0.4) / 0.4);
  for (let i = 0; i < n; i++) {
    const ang = hash(i, seed) * TAU, s = sp * (0.4 + 0.8 * hash(i, seed + 1)), vy = (o.up ?? 1) * (1.2 + 1.6 * hash(i, seed + 2));
    const vx = Math.cos(ang) * s, vz = Math.sin(ang) * s * 0.6, tl = (vy + Math.sqrt(vy * vy + 2 * 9.8 * Math.max(0, p[1] - fl))) / 9.8;
    let x: number, y: number, z: number;
    if (a0 < tl) { x = p[0] + vx * a0; y = p[1] + vy * a0 - 4.9 * a0 * a0; z = p[2] + vz * a0; }
    else { const b = a0 - tl, hop = Math.abs(Math.sin(b * 14)) * Math.exp(-b * 9) * 0.06 * s; x = p[0] + vx * (tl + 0.15 * (1 - Math.exp(-b * 6))); y = fl + hop; z = p[2] + vz * (tl + 0.15 * (1 - Math.exp(-b * 6))); }
    const ss = sz * (0.6 + 0.8 * hash(i, seed + 3)) * fade, v = (i + seed) % 4;
    if (ss < 0.004) continue;
    pushFx(out, { key: `g2pebble|${v}`, cw: 64, ch: 64, draw: (pp) => drawPebble(pp, v), x, y: y + ss * 0.4, z, w: ss, h: ss, rot: hash(i, seed + 4) * TAU + a0 * 6, mode: "cut" });
  }
  void cam;
};
/** dust on an impact or a fall at p: a low ring of puffs, a ground dust ring and pebble debris (size = spread, m) */
export const fallDust = (out: Stage, p: V3, size: number, t: number, cam: CamInfo, o: { t0: number; seed?: number; debris?: number } = { t0: 0 }) => {
  puffs(out, p, size, t, o.t0, { seed: o.seed ?? 0, n: 7, dur: 0.85 });
  fxin.dustRing(out, p, size * 0.75, t, o.t0 + 0.04, { seed: (o.seed ?? 0) + 3, n: 10, size: size * 0.35, rise: 0.06 });
  debris(out, [p[0], p[1] + 0.05, p[2]], t, cam, { t0: o.t0, n: o.debris ?? 9, speed: size * 2.2, size: size * 0.07, seed: o.seed ?? 0, floor: p[1] });
};
const drawImprint = (p: Pen, face: string) => {
  const g = p.g, C = 128, r = rnd(17);
  g.lineCap = "round"; g.lineJoin = "round";
  // pushed-up rim (light) with its shadow, the dished hollow, the light / dark inner walls
  g.strokeStyle = "rgba(255,240,214,0.34)"; g.lineWidth = 16; g.beginPath(); g.ellipse(C, C, 106, 116, 0, 0, TAU); g.stroke();
  g.strokeStyle = "rgba(70,40,24,0.28)"; g.lineWidth = 10; g.beginPath(); g.ellipse(C + 5, C + 7, 118, 128, 0, Math.PI * -0.1, Math.PI * 0.75); g.stroke();
  g.fillStyle = "rgba(70,38,20,0.34)"; g.beginPath(); g.ellipse(C, C, 98, 108, 0, 0, TAU); g.fill();
  g.strokeStyle = "rgba(60,34,20,0.35)"; g.lineWidth = 9; g.beginPath(); g.ellipse(C, C, 92, 102, 0, Math.PI * 0.95, Math.PI * 1.75); g.stroke();
  g.strokeStyle = "rgba(255,246,220,0.42)"; g.lineWidth = 8; g.beginPath(); g.ellipse(C, C, 92, 102, 0, -Math.PI * 0.05, Math.PI * 0.7); g.stroke();
  // the face, pressed in: dark cut + light lip
  const press = (draw: () => void) => { g.save(); g.translate(3, 3.5); g.strokeStyle = "rgba(255,240,210,0.45)"; draw(); g.restore(); g.strokeStyle = "rgba(48,24,12,0.78)"; draw(); };
  g.lineWidth = 9;
  if (face === "xx") {
    for (const ex of [C - 34, C + 30]) press(() => { g.beginPath(); g.moveTo(ex - 14, C - 30); g.lineTo(ex + 14, C - 2); g.moveTo(ex + 14, C - 30); g.lineTo(ex - 14, C - 2); g.stroke(); });
  } else {
    for (const ex of [C - 34, C + 30]) press(() => { g.beginPath(); g.ellipse(ex, C - 16, 17, 19, 0, 0, TAU); g.stroke(); g.beginPath(); g.arc(ex + 2, C - 14, 4, 0, TAU); g.stroke(); });
  }
  press(() => { g.beginPath(); g.moveTo(C - 30, C + 44); g.quadraticCurveTo(C, C + 30, C + 32, C + 46); g.stroke(); });
  press(() => { g.beginPath(); g.moveTo(C - 4, C + 6); g.lineTo(C - 1, C + 16); g.stroke(); });
  for (let i = 0; i < 16; i++) { // loose grains round the rim
    const a = r() * TAU, q = 112 + r() * 20, x = C + Math.cos(a) * q, y = C + Math.sin(a) * q * 1.08, rr = 3 + r() * 4;
    g.fillStyle = "rgba(60,34,20,0.45)"; g.beginPath(); g.arc(x + 1.5, y + 1.5, rr, 0, TAU); g.fill();
    g.fillStyle = "rgba(255,246,222,0.75)"; g.beginPath(); g.arc(x, y, rr, 0, TAU); g.fill();
  }
};
export type ImprintOpts = { t0: number; t1?: number; size?: number; yaw?: number; face?: "oo" | "xx"; /** on a wall / cushion facing the lens instead of the ground */ upright?: boolean };
/** the face imprint left by a face-plant (a flat decal pressed into sand / a cushion): pops in at t0 with a settle */
export const imprint = (out: Stage, p: V3, t: number, o: ImprintOpts) => {
  if (t < o.t0 || (o.t1 !== undefined && t > o.t1)) return;
  const u = (t - o.t0) / 0.18, s = (o.size ?? 0.42) * (u < 1 ? 1.12 - 0.12 * easeOut(u) : 1), face = o.face ?? "oo";
  pushFx(out, { key: `g2imprint|${face}`, cw: 256, ch: 256, draw: (pp) => drawImprint(pp, face), x: p[0], y: p[1] + (o.upright ? 0 : 0.008), z: p[2], w: s * 0.92, h: s,
    ...(o.upright ? { yawOnly: true, rot: o.yaw ?? 0 } : { flat: true, rot: o.yaw ?? 0 }), mode: "soft" });
};

// ======================================================================================================
// EXPLANATION FX (shots 11-13, FX-ROCKETS): the chart's animated cutaways in the engraved-plate style (ink #3B2A1E on
// parchment #EFE3C6, hatching), bold red pressure arrows, the pressure gauge; the kitchen's scream lines, the "pfft"
// hiss and the little "x3" badge. All quantised drawings (the card pool shares them), pure functions of t.
//   cutaway(out, cam, p, t, { kind: "paper" | "iron", t0, tSplit, tGo, size })   the whole beat in one call
//   pressureArrows(out, p, t, { t0, len, r, mode: "burst" | "hold" })          arrows alone (over a set's drawing)
//   gauge(out, p, t, { t0, dur, from, to })                                     a dial whose needle swings
//   screamLines / hissLines / counterBadge                                      the whistle's scream, the pfft, x1..x3
// ======================================================================================================
const CH_INK = "#3b2a1e", CH_RED = "#c8352b", CH_PAPER = "#c9a878", CH_PINE = "#d9b98a", CH_IRON = "#4a4440", CH_POWDER = "#2c2c2c", CH_CORD = "#b08a55", CH_BAMBOO = "#d6b56b", CH_PARCH = "#efe3c6";
/** parallel hatching clipped to the current path (engraved shading) */
const hatch = (g: G, ang: number, gap: number, w: number, col = CH_INK, a = 0.55) => {
  g.save(); g.clip();
  g.strokeStyle = rgba(col, a); g.lineWidth = w;
  const c = Math.cos(ang), s = Math.sin(ang);
  g.beginPath();
  for (let d = -1400; d < 1400; d += gap) { g.moveTo(512 + c * -1400 - s * d, 512 + s * -1400 + c * d); g.lineTo(512 + c * 1400 - s * d, 512 + s * 1400 + c * d); }
  g.stroke(); g.restore();
};
/** a bold cartoon arrow from (x0, y0) to (x1, y1): red body with an ink outline */
const arrow = (g: G, x0: number, y0: number, x1: number, y1: number, w: number, col = CH_RED, ink = CH_INK) => {
  const dx = x1 - x0, dy = y1 - y0, L = Math.hypot(dx, dy);
  if (L < 4) return;
  const ux = dx / L, uy = dy / L, px = -uy, py = ux, hl = Math.min(L * 0.55, w * 2.3), hw = w * 1.35;
  const pts: [number, number][] = [
    [x0 + px * w * 0.5, y0 + py * w * 0.5], [x1 - ux * hl + px * w * 0.5, y1 - uy * hl + py * w * 0.5], [x1 - ux * hl + px * hw, y1 - uy * hl + py * hw], [x1, y1],
    [x1 - ux * hl - px * hw, y1 - uy * hl - py * hw], [x1 - ux * hl - px * w * 0.5, y1 - uy * hl - py * w * 0.5], [x0 - px * w * 0.5, y0 - py * w * 0.5]];
  g.beginPath(); pts.forEach(([x, y], i) => (i ? g.lineTo(x, y) : g.moveTo(x, y))); g.closePath();
  g.lineJoin = "round"; g.lineWidth = w * 0.42; g.strokeStyle = ink; g.stroke(); g.fillStyle = col; g.fill();
};
export type CutawayKind = "paper" | "iron";
type CutState = { kind: CutawayKind; bulge: number; split: number; arrows: number; bounce: number; go: number; ph: number };
/** the cutaway drawing (1024 x 384 canvas; the case axis at y = 170) */
const drawCutaway = (p: Pen, s: CutState) => {
  const g = p.g, Y = 170;
  g.lineJoin = "round"; g.lineCap = "round";
  if (s.kind === "paper") {
    const x0 = 300, x1 = 760, R = 60, wall = 9;
    const by = (x: number) => s.bulge * 26 * Math.sin(Math.PI * clamp01((x - x0) / (x1 - x0))) ** 1.4;
    // the long pine stick tied alongside (European style), far behind the case
    g.beginPath(); g.rect(30, Y + R + 8, 720, 15); g.fillStyle = CH_PINE; g.fill(); g.lineWidth = 4; g.strokeStyle = CH_INK; g.stroke();
    for (const x of [380, 640]) { g.beginPath(); g.ellipse(x, Y + R + 8, 8, 16, 0, 0, TAU); g.lineWidth = 4; g.strokeStyle = CH_INK; g.stroke(); }
    // the case outline (bulging), top and bottom
    const edge = (sgn: number) => { const pts: [number, number][] = []; for (let x = x0; x <= x1; x += 10) pts.push([x, Y + sgn * (R + by(x))]); return pts; };
    const top = edge(-1), bot = edge(1);
    const casePath = () => { g.beginPath(); top.forEach(([x, y], i) => (i ? g.lineTo(x, y) : g.moveTo(x, y))); for (let i = bot.length - 1; i >= 0; i--) g.lineTo(bot[i][0], bot[i][1]); g.closePath(); };
    casePath(); g.fillStyle = CH_PAPER; g.fill();
    casePath(); hatch(g, 0.9, 13, 2.2, CH_INK, 0.35);
    // spiral wrap lines (rolled pasteboard)
    g.save(); casePath(); g.clip(); g.strokeStyle = rgba(CH_INK, 0.6); g.lineWidth = 2.5;
    for (let x = x0 - 60; x < x1 + 60; x += 34) { g.beginPath(); g.moveTo(x, Y - R - 30); g.lineTo(x + 40, Y + R + 30); g.stroke(); }
    g.restore();
    // the cut window: wall cross-section and the powder chamber
    const ix0 = x0 + 30, ix1 = x1 - 26, ri = (x: number) => R - wall + by(x);
    g.beginPath(); for (let x = ix0; x <= ix1; x += 10) g.lineTo(x, Y - ri(x)); for (let x = ix1; x >= ix0; x -= 10) g.lineTo(x, Y + ri(x)); g.closePath();
    g.fillStyle = s.split > 0.05 ? "#4d4740" : CH_POWDER; g.fill();
    g.save(); g.clip(); g.fillStyle = "rgba(255,240,210,0.18)"; const r = rnd(7); for (let i = 0; i < 160; i++) { g.beginPath(); g.arc(ix0 + r() * (ix1 - ix0), Y + (r() - 0.5) * 2 * R, 1.6 + r() * 1.6, 0, TAU); g.fill(); } g.restore();
    // the choked neck (string-choked) and the nozzle
    g.beginPath(); g.moveTo(x0, Y - R); g.quadraticCurveTo(x0 - 24, Y - R, x0 - 30, Y - 20); g.lineTo(x0 - 40, Y - 20); g.lineTo(x0 - 40, Y + 20); g.lineTo(x0 - 30, Y + 20); g.quadraticCurveTo(x0 - 24, Y + R, x0, Y + R); g.closePath();
    g.fillStyle = CH_PAPER; g.fill(); g.lineWidth = 5; g.strokeStyle = CH_INK; g.stroke();
    for (let k = 0; k < 4; k++) { g.beginPath(); g.moveTo(x0 - 26 + k * 5, Y - 30 + k * 2); g.lineTo(x0 - 26 + k * 5, Y + 30 - k * 2); g.lineWidth = 3; g.stroke(); }
    // the conical red paper cap
    g.beginPath(); g.moveTo(x1, Y - R - by(x1) - 6); g.lineTo(x1 + 110, Y); g.lineTo(x1, Y + R + by(x1) + 6); g.closePath();
    g.fillStyle = "#b3302e"; g.fill(); g.lineWidth = 5; g.strokeStyle = CH_INK; g.stroke();
    g.beginPath(); g.moveTo(x1, Y - R - 6); g.lineTo(x1 + 110, Y); g.lineTo(x1, Y + R + 6); g.closePath(); hatch(g, -0.6, 12, 2, CH_INK, 0.3);
    // outlines (top edge broken by the split)
    g.lineWidth = 6; g.strokeStyle = CH_INK;
    const sx0 = 470, sx1 = 590;
    g.beginPath(); top.forEach(([x, y], i) => { if (s.split > 0 && x > sx0 && x < sx1) { g.stroke(); g.beginPath(); return; } if (i === 0 || (s.split > 0 && x >= sx1 && x - 10 <= sx1)) g.moveTo(x, y); else g.lineTo(x, y); }); g.stroke();
    g.beginPath(); bot.forEach(([x, y], i) => (i ? g.lineTo(x, y) : g.moveTo(x, y))); g.stroke();
    g.beginPath(); g.moveTo(x0, Y - R - by(x0)); g.lineTo(x0, Y + R + by(x0)); g.moveTo(x1, Y - R - by(x1)); g.lineTo(x1, Y + R + by(x1)); g.stroke();
    if (s.split > 0) {
      // the seam splits: two jagged flaps peel up, the "pfft" escapes
      const flap = (xa: number, xb: number, dir: number) => {
        const piv = dir < 0 ? xa : xb, yy = Y - R - by(piv);
        g.save(); g.translate(piv, yy); g.rotate(dir * -0.75 * s.split);
        g.beginPath(); g.moveTo(0, 0); const n = 6; for (let i = 1; i <= n; i++) { const x = (dir < 0 ? 1 : -1) * ((xb - xa) / 2) * (i / n); g.lineTo(x, (i % 2 ? -10 : 6)); } g.lineTo((dir < 0 ? 1 : -1) * ((xb - xa) / 2), 18); g.lineTo(0, 16); g.closePath();
        g.fillStyle = CH_PAPER; g.fill(); g.lineWidth = 5; g.strokeStyle = CH_INK; g.stroke(); g.restore();
      };
      flap(sx0, sx1, -1); flap(sx0, sx1, 1);
    }
    // pressure arrows pushing out (they grow with the pressure; gone after the split)
    if (s.arrows > 0.02 && s.split < 0.2) {
      const k = s.arrows * (1 - s.split * 5);
      for (const x of [400, 470, 540, 610, 680]) for (const sg of [-1, 1]) {
        const reach = (R - wall - 8 + by(x)) * (0.45 + 0.55 * k) + Math.sin(s.ph * TAU + x) * 3;
        arrow(g, x, Y + sg * 8, x, Y + sg * reach, 12);
      }
      arrow(g, 420, Y, 330, Y, 12);
    }
    return;
  }
  // ---- the Mysore iron rocket ----
  const x0 = 330, x1 = 700, R = 56, wall = 15;
  // the bamboo stick (lashed along the case, long behind), its nodes and the iron spike forward
  g.beginPath(); g.rect(20, Y + R + 4, 712, 24); g.fillStyle = CH_BAMBOO; g.fill(); g.lineWidth = 4; g.strokeStyle = CH_INK; g.stroke();
  for (const x of [130, 260, 390, 520, 650]) { g.beginPath(); g.moveTo(x, Y + R + 4); g.lineTo(x, Y + R + 28); g.lineWidth = 5; g.stroke(); }
  g.beginPath(); g.moveTo(732, Y + R + 8); g.lineTo(800, Y + R + 16); g.lineTo(732, Y + R + 24); g.closePath(); g.fillStyle = "#2b2b2e"; g.fill(); g.lineWidth = 3; g.stroke();
  // the case: rounded closed front, single nozzle at the rear
  const caseP = () => { g.beginPath(); g.moveTo(x0, Y - R); g.lineTo(x1 - 20, Y - R); g.quadraticCurveTo(x1, Y - R, x1, Y - R + 20); g.lineTo(x1, Y + R - 20); g.quadraticCurveTo(x1, Y + R, x1 - 20, Y + R); g.lineTo(x0, Y + R); g.closePath(); };
  caseP(); g.fillStyle = CH_IRON; g.fill();
  caseP(); hatch(g, 0.785, 9, 2.4, "#1a1614", 0.55); caseP(); hatch(g, -0.785, 9, 2, "#1a1614", 0.3);
  // the cut window: thick iron walls (cross-hatched section) and the dense packed powder
  const ix0 = x0 + 22, ix1 = x1 - 22;
  g.beginPath(); g.rect(ix0, Y - R, ix1 - ix0, 2 * R); g.fillStyle = "#6a625c"; g.fill();
  g.beginPath(); g.rect(ix0, Y - R, ix1 - ix0, wall); g.rect(ix0, Y + R - wall, ix1 - ix0, wall); hatch(g, 0.785, 6, 2, "#1a1614", 0.8);
  g.beginPath(); g.rect(ix0, Y - R + wall, ix1 - ix0, 2 * (R - wall)); g.fillStyle = CH_POWDER; g.fill();
  g.save(); g.beginPath(); g.rect(ix0, Y - R + wall, ix1 - ix0, 2 * (R - wall)); g.clip(); g.fillStyle = "rgba(255,240,210,0.22)"; const r2 = rnd(9); for (let i = 0; i < 260; i++) { g.beginPath(); g.arc(ix0 + r2() * (ix1 - ix0), Y + (r2() - 0.5) * 2 * R, 1.3 + r2() * 1.2, 0, TAU); g.fill(); } g.restore();
  // the nozzle (one hole at the rear)
  g.beginPath(); g.rect(x0 - 26, Y - 18, 30, 36); g.fillStyle = CH_IRON; g.fill(); g.lineWidth = 5; g.strokeStyle = CH_INK; g.stroke();
  g.beginPath(); g.rect(x0 - 26, Y - 9, 30, 18); g.fillStyle = "#120e0c"; g.fill();
  caseP(); g.lineWidth = 7; g.strokeStyle = CH_INK; g.stroke();
  // cord lashing round the case and the stick
  for (const x of [372, 430, 600, 655]) {
    g.beginPath(); g.rect(x - 9, Y - R - 4, 18, 2 * R + 36); g.fillStyle = CH_CORD; g.fill(); g.lineWidth = 3.5; g.strokeStyle = CH_INK; g.stroke();
    for (let k = 1; k < 5; k++) { g.beginPath(); g.moveTo(x - 9, Y - R - 4 + k * (2 * R + 36) / 5); g.lineTo(x + 9, Y - R + 4 + k * (2 * R + 36) / 5); g.lineWidth = 2; g.stroke(); }
  }
  // pressure arrows: out to the wall... and BACK (the iron holds)
  if (s.arrows > 0.02) {
    const q = s.bounce, xs = [470, 520, 570];
    for (const x of xs) for (const sg of [-1, 1]) {
      const wallY = R - wall - 4;
      if (q < 0.5) { const e = q / 0.5; arrow(g, x, Y + sg * 6, x, Y + sg * (10 + (wallY - 10) * e) * (0.4 + 0.6 * s.arrows), 11); }
      else {
        const e = (q - 0.5) / 0.5;
        arrow(g, x + 14 * e, Y + sg * wallY, x + 26 * e, Y + sg * (wallY - 10 - 26 * e), 10); // bounced back in
        if (e < 0.4) { g.strokeStyle = "#fff4c8"; g.lineWidth = 4; for (const a of [-0.6, 0, 0.6]) { g.beginPath(); g.moveTo(x + Math.sin(a) * 6, Y + sg * (wallY - 2)); g.lineTo(x + Math.sin(a) * 22, Y + sg * (wallY - 2 - 14 * Math.cos(a))); g.stroke(); } }
      }
    }
  }
  // "more push": the big thrust arrow once it fires
  if (s.go > 0) arrow(g, 760, Y - R - 40, 760 + 200 * Math.min(1, s.go * 2), Y - R - 40, 18);
};
export type CutawayOpts = {
  kind: CutawayKind;
  /** drawing length (m), in-plane tilt (rad) */
  size?: number; rot?: number;
  /** pressure builds from t0; paper: the seam splits at tSplit ("pfft") and it flops; iron: arrows bounce back, and at
   *  tGo the flame jets from the single nozzle and it shoots off the chart (to +screen-right) */
  t0: number; tSplit?: number; tGo?: number;
  /** how far the split paper rocket drops when it flops (x the drawing length, default 0.42) */
  drop?: number; seed?: number;
};
/** THE CUTAWAY ROCKET on the chart (shots 11, 13): the European paper stick-rocket (bulges, splits along its seam with
 *  a sad "pfft", flops 2 m and smokes) or the Mysore iron rocket (the arrows bounce off the wall, then it fires and
 *  shoots off with a thrust arrow). p = the drawing's centre. Returns the card's centre this frame (CAMERA follow). */
export const cutaway = (out: Stage, p: V3, t: number, o: CutawayOpts): V3 => {
  const size = o.size ?? 1.1, w = size, h = size * (384 / 1024), seed = o.seed ?? 1;
  const ap = clamp01((t - o.t0) / 0.9);
  let x = p[0], y = p[1], rot = o.rot ?? 0;
  const st: CutState = { kind: o.kind, bulge: 0, split: 0, arrows: ap, bounce: 0, go: 0, ph: step(t, 8) % 4 / 4 };
  if (o.kind === "paper") {
    const ts = o.tSplit ?? o.t0 + 1.4;
    st.bulge = Math.round(smooth((t - o.t0) / Math.max(0.2, ts - o.t0)) * 8) / 8 + (t < ts && t > o.t0 ? 0.04 * Math.sin(t * 40) : 0);
    st.bulge = Math.round(clamp01(st.bulge) * 10) / 10;
    st.split = t >= ts ? Math.round(Math.min(1, (t - ts) / 0.25) * 6) / 6 : 0;
    // the flop: it tips nose-down and drops (2 m in the chart's world, ~ the drawing's length)
    const fu = clamp01((t - ts - 0.35) / 0.55);
    if (fu > 0) { const e = fu * fu; rot -= 0.36 * e; y -= size * (o.drop ?? 0.42) * e; x += size * 0.1 * e; if (fu >= 1) y += Math.abs(Math.sin((t - ts - 0.9) * 9)) * Math.exp(-(t - ts - 0.9) * 6) * size * 0.05; }
    if (t >= ts && t < ts + 0.8) puffs(out, [x + size * 0.04, y + h * 0.55, p[2] + 0.02], size * 0.32, t, ts, { seed, n: 5, dur: 0.8, lit: "#e9e4dc", shade: "#a49fa8" });
    if (t >= ts && t < ts + 0.6) puffs(out, [x + size * 0.12, y + h * 0.6, p[2] + 0.03], size * 0.25, t, ts, { hiss: true });
    if (fu >= 1) steam(out, [x + size * 0.04, y + h * 0.25, p[2] + 0.01], size * 0.16, t, { seed, k: Math.max(0, 1 - (t - ts - 0.9) / 2.2), n: 2 });
  } else {
    st.bounce = Math.round((((t - o.t0) / 0.7) % 1) * 10) / 10;
    const tg = o.tGo ?? 1e9;
    if (t >= tg) {
      const a = t - tg;
      st.go = Math.round(Math.min(1, a / 0.4) * 5) / 5; st.arrows = Math.max(0, 1 - a * 3);
      x += size * 2.6 * a * a + size * 0.2 * a;
      // the flame from the nozzle (HDR), sparks and an engraved smoke trail behind
      const nz: V3 = [x - w * 0.36, y + h * 0.05, p[2] + 0.02];
      pushFx(out, { key: "cutFlame", cw: 256, ch: 128, draw: drawCutFlame, x: nz[0] - size * 0.16, y: nz[1], z: nz[2], w: size * 0.34 * (0.9 + 0.1 * Math.sin(t * 50)), h: size * 0.16, mode: "add", gain: 3.2, yawOnly: true });
      for (let k = 0; k < 7; k++) {
        const te = tg + k * 0.07, ag = t - te;
        if (ag < 0) continue;
        const px = p[0] + size * 2.6 * (te - tg) ** 2 + size * 0.2 * (te - tg) - w * 0.45 - size * 0.12 * k * 0.1, s2 = size * (0.12 + 0.18 * Math.min(1, ag * 1.5));
        pushFx(out, { key: `cutSmoke|${k % 3}`, cw: 256, ch: 256, draw: (pp) => drawCloud(pp, k % 3, CH_PARCH, "#cbb994", 1, 4), x: px, y: y + h * 0.05 + ag * size * 0.1, z: p[2] + 0.015, w: s2, h: s2, mode: "cut" });
      }
    }
  }
  const key = `cutaway|${o.kind}|${st.bulge}|${st.split}|${Math.round(st.arrows * 6) / 6}|${st.bounce}|${st.go}|${st.ph}`;
  pushFx(out, { key, cw: 1024, ch: 384, draw: (pp) => drawCutaway(pp, st), x, y, z: p[2], w, h, rot, mode: "cut", yawOnly: true });
  return [x, y, p[2]];
};
const drawCutFlame = (p: Pen) => {
  const g = p.g, gr = g.createLinearGradient(256, 64, 0, 64);
  gr.addColorStop(0, "rgba(255,250,220,1)"); gr.addColorStop(0.3, "rgba(255,210,90,1)"); gr.addColorStop(0.7, "rgba(255,122,42,0.8)"); gr.addColorStop(1, "rgba(200,53,43,0)");
  g.fillStyle = gr; g.beginPath(); g.moveTo(256, 40); g.quadraticCurveTo(120, 20, 0, 64); g.quadraticCurveTo(120, 108, 256, 88); g.closePath(); g.fill();
};
export type ArrowsOpts = { t0: number; t1?: number; len?: number; r?: number; mode?: "burst" | "hold"; n?: number; rot?: number };
const drawArrows = (p: Pen, mode: string, k: number, q: number, n: number) => {
  const g = p.g, Y = 128, L = 900, x0 = 62;
  for (let i = 0; i < n; i++) {
    const x = x0 + (L * (i + 0.5)) / n;
    for (const sg of [-1, 1]) {
      if (mode === "hold" && q >= 0.5) { const e = (q - 0.5) / 0.5; arrow(g, x + 10 * e, Y + sg * 100, x + 20 * e, Y + sg * (88 - 50 * e), 14); }
      else arrow(g, x, Y + sg * 8, x, Y + sg * (20 + 84 * (mode === "hold" ? q / 0.5 : 1) * (0.4 + 0.6 * k)), 15);
    }
  }
};
/** pressure arrows alone (a tube along screen-x, length len m, inner radius r m, centred at p): "burst" = pushing out
 *  and growing (paper), "hold" = out to the wall and bouncing back (iron), cycling every 0.7 s */
export const pressureArrows = (out: Stage, p: V3, t: number, o: ArrowsOpts) => {
  if (t < o.t0 || (o.t1 !== undefined && t > o.t1)) return;
  const len = o.len ?? 0.8, r = o.r ?? 0.12, mode = o.mode ?? "burst", n = o.n ?? 5;
  const k = Math.round(clamp01((t - o.t0) / 0.9) * 6) / 6, q = Math.round((((t - o.t0) / 0.7) % 1) * 10) / 10;
  pushFx(out, { key: `pArrows|${mode}|${k}|${mode === "hold" ? q : step(t, 10) % 2}|${n}`, cw: 1024, ch: 256, draw: (pp) => drawArrows(pp, mode, k, q, n), x: p[0], y: p[1], z: p[2] + 0.01, w: len * 1.14, h: r * 2.56, rot: o.rot ?? 0, mode: "cut", yawOnly: true });
};
const drawGauge = (p: Pen, ang: number) => {
  const g = p.g, C = 128, R = 104;
  g.lineJoin = "round"; g.lineCap = "round";
  g.fillStyle = CH_PARCH; g.beginPath(); g.arc(C, C, R, 0, TAU); g.fill();
  const a0 = Math.PI * 0.8, a1 = Math.PI * 2.2, at = (k: number) => a0 + (a1 - a0) * k;
  g.lineWidth = 16; g.strokeStyle = "#5c9a5a"; g.beginPath(); g.arc(C, C, R - 22, at(0), at(0.55)); g.stroke();
  g.strokeStyle = "#e0b040"; g.beginPath(); g.arc(C, C, R - 22, at(0.55), at(0.75)); g.stroke();
  g.strokeStyle = CH_RED; g.beginPath(); g.arc(C, C, R - 22, at(0.75), at(1)); g.stroke();
  g.strokeStyle = CH_INK; g.lineWidth = 4;
  for (let i = 0; i <= 10; i++) { const a = at(i / 10), r0 = R - 36, r1 = R - 10; g.beginPath(); g.moveTo(C + Math.cos(a) * r0, C + Math.sin(a) * r0); g.lineTo(C + Math.cos(a) * r1, C + Math.sin(a) * r1); g.stroke(); }
  g.lineWidth = 9; g.beginPath(); g.arc(C, C, R, 0, TAU); g.stroke();
  // the needle
  const a = at(ang);
  g.strokeStyle = CH_INK; g.lineWidth = 11; g.beginPath(); g.moveTo(C - Math.cos(a) * 16, C - Math.sin(a) * 16); g.lineTo(C + Math.cos(a) * (R - 26), C + Math.sin(a) * (R - 26)); g.stroke();
  g.strokeStyle = CH_RED; g.lineWidth = 5; g.beginPath(); g.moveTo(C, C); g.lineTo(C + Math.cos(a) * (R - 30), C + Math.sin(a) * (R - 30)); g.stroke();
  g.fillStyle = CH_INK; g.beginPath(); g.arc(C, C, 12, 0, TAU); g.fill();
};
export type GaugeOpts = { t0: number; dur?: number; from?: number; to?: number; size?: number; shake?: boolean };
/** a pressure GAUGE dial at p (size m): the needle swings from `from` to `to` (0..1; green < 0.55 < amber < 0.75 <
 *  red) over dur s from t0 with an overshoot; shake = it trembles in the red */
export const gauge = (out: Stage, p: V3, t: number, o: GaugeOpts) => {
  const u = (t - o.t0) / (o.dur ?? 0.8), a = o.from ?? 0.08, b = o.to ?? 0.9;
  const e = u <= 0 ? 0 : u >= 1 ? 1 + 0.06 * Math.sin((u - 1) * 18) * Math.exp(-(u - 1) * 5) : 1 - (1 - u) ** 3 * (1 - 1.6 * u);
  let k = a + (b - a) * e;
  if ((o.shake ?? b > 0.75) && u > 1) k += 0.012 * Math.sin(t * 47);
  const q = Math.round(clamp01(k) * 120) / 120, s = o.size ?? 0.3;
  pushFx(out, { key: `gauge|${q}`, cw: 256, ch: 256, draw: (pp) => drawGauge(pp, q), x: p[0], y: p[1], z: p[2], w: s, h: s, mode: "cut", yawOnly: true });
};
const drawScream = (p: Pen, v: number) => {
  const g = p.g, r = rnd(v * 13 + 7), C = 256;
  g.lineCap = "round";
  for (const sd of [-1, 1]) for (let i = 0; i < 3; i++) {
    const a = -Math.PI / 2 + sd * (0.55 + i * 0.32) + (r() - 0.5) * 0.12, r0 = 70 + i * 6, r1 = 150 + 50 * r() - i * 14;
    for (const [w, col] of [[14, INK], [7, "#ffffff"]] as const) {
      g.strokeStyle = col; g.lineWidth = w; g.beginPath();
      for (let k = 0; k <= 8; k++) { const rr = r0 + (r1 - r0) * (k / 8), wob = Math.sin(k * 1.9 + v) * 7; g.lineTo(C + Math.cos(a) * rr - Math.sin(a) * wob, C + Math.sin(a) * rr + Math.cos(a) * wob); }
      g.stroke();
    }
  }
};
/** the whistle's SCREAM: wavy cartoon lines radiating up and out from p (jitter on twos) */
export const screamLines = (out: Stage, p: V3, size: number, t: number, o: { seed?: number } = {}) => {
  const v = (step(t, 15) % 4) + 4 * ((o.seed ?? 0) % 2);
  pushFx(out, { key: `scream|${v}`, cw: 512, ch: 512, draw: (pp) => drawScream(pp, v), x: p[0], y: p[1], z: p[2], w: size, h: size, mode: "cut" });
};
/** the sad "pfft": hiss lines streaming off p (from t0, ~0.7 s) */
export const hissLines = (out: Stage, p: V3, size: number, t: number, o: { t0: number; seed?: number }) => puffs(out, p, size, t, o.t0, { hiss: true, seed: o.seed, dur: 0.7 });
const drawBadge = (p: Pen, n: number) => {
  const g = p.g, C = 128;
  g.fillStyle = INK; g.beginPath(); g.arc(C, C, 112, 0, TAU); g.fill();
  g.fillStyle = "#fff6dc"; g.beginPath(); g.arc(C, C, 100, 0, TAU); g.fill();
  g.fillStyle = INK; g.font = "bold 104px 'Arial Black', Arial, sans-serif"; g.textAlign = "center"; g.textBaseline = "middle";
  g.fillText(`×${n}`, C + 2, C + 6);
};
/** a little round "x1 / x2 / x3" badge popping in at t0 (the dal-whistle count), gone at t1 */
export const counterBadge = (out: Stage, p: V3, size: number, t: number, o: { n: number; t0: number; t1?: number }) => {
  if (t < o.t0 || (o.t1 !== undefined && t > o.t1)) return;
  const u = (t - o.t0) / 0.18, s = size * (u < 1 ? easeOut(u) * 1.2 : 1.2 - 0.2 * smooth((u - 1) / 0.6));
  pushFx(out, { key: `badge|${o.n}`, cw: 256, ch: 256, draw: (pp) => drawBadge(pp, o.n), x: p[0], y: p[1], z: p[2], w: s, h: s, rot: 0.12 * Math.sin(t * 6), mode: "cut" });
};

// ======================================================================================================
// REGISTRY
// ======================================================================================================
registerFx("sparks", (c, p, o) => sparks(c.out, p, c.t, c.cam, { t0: num(o, "t0", 0), ...(o as Partial<SparkOpts>) }));
registerFx("impact", (c, p, o) => impact(c.out, p, num(o, "size", 0.3), c.t, num(o, "t0", 0)));
registerFx("steam", (c, p, o) => steam(c.out, p, num(o, "size", 0.3), c.t, o as { seed?: number; k?: number }));
registerFx("forge", (c, p, o) => forge(c.out, p, num(o, "size", 0.8), c.t, c.cam, o as { k?: number; seed?: number }));
registerFx("smoke", (c, p, o) => smoke(c.out, p, c.t, o as SmokeOpts));
registerFx("ting", (c, p, o) => ting(c.out, p, num(o, "size", 0.3), c.t, num(o, "t0", 0), o as { seed?: number }));
registerFx("glint", (c, p, o) => glint(c.out, p, num(o, "size", 0.1), num(o, "k", 1), o as { gain?: number }));
registerFx("moth", (c, p, o) => moth(c.out, p, c.t, c.cam, { t0: num(o, "t0", 0), ...(o as Partial<MothOpts>) }));
registerFx("sweat", (c, p, o) => sweat(c.out, p, c.t, c.cam, { t0: num(o, "t0", 0), ...(o as Partial<SweatOpts>) }));
registerFx("dizzy", (c, p, o) => dizzy(c.out, p, c.t, c.cam, { t0: num(o, "t0", 0), ...(o as { t1?: number; r?: number; n?: number }) }));
registerFx("puff", (c, p, o) => puffs(c.out, p, num(o, "size", 0.6), c.t, num(o, "t0", 0), o as PuffOpts));
registerFx("hiss", (c, p, o) => puffs(c.out, p, num(o, "size", 0.15), c.t, num(o, "t0", 0), { ...(o as PuffOpts), hiss: true }));
registerFx("shafts", (c, p, o) => shafts(c.out, p, c.t, c.cam, { dir: (o.dir as V3) ?? [0.3, -1, -0.4], ...(o as Partial<ShaftOpts>) }));
registerFx("streak", (c, p, o) => streak(c.out, p, (o.to as V3) ?? p, num(o, "w", 0.06), c.cam, o as { gain?: number }));
registerFx("halo", (c, p, o) => fxin.aura(c.out, p, num(o, "size", 0.5), c.t, { col: "#fff2c8", gain: 1.4, rays: 10, ...(o as fxin.AuraOpts) }));
registerFx("energy", (c, p, o) => energy(c.out, p, c.t, c.cam, o as EnergyOpts));
registerFx("energyBurst", (c, p, o) => energyBurst(c.out, p, c.t, c.cam, { t0: num(o, "t0", 0), ...(o as Partial<BurstOpts2>) }));
registerFx("goldTrail", (c, p, o) => goldTrail(c.out, p, (o.to as V3) ?? p, num(o, "w", 0.08), c.t, c.cam, o as { gain?: number }));
registerFx("speedLines", (c, p, o) => speedLines(c.out, p, c.t, c.cam, o as SpeedOpts));
registerFx("embers", (c, p, o) => embers(c.out, p, c.t, c.cam, o as EmberOpts));
registerFx("glare", (c, p, o) => glare(c.out, p, num(o, "size", 0.4), c.t, o as GlareOpts));
registerFx("haze", (c, p, o) => haze(c.out, p, c.t, c.cam, o as HazeOpts));
registerFx("debris", (c, p, o) => debris(c.out, p, c.t, c.cam, { t0: num(o, "t0", 0), ...(o as Partial<DebrisOpts>) }));
registerFx("fallDust", (c, p, o) => fallDust(c.out, p, num(o, "size", 0.8), c.t, c.cam, { t0: num(o, "t0", 0), ...(o as { seed?: number; debris?: number }) }));
registerFx("imprint", (c, p, o) => imprint(c.out, p, c.t, { t0: num(o, "t0", 0), ...(o as Partial<ImprintOpts>) }));
// the explanation beat (FX-ROCKETS)
registerFx("cutaway", (c, p, o) => { cutaway(c.out, p, c.t, { kind: (o.kind as CutawayKind) ?? "paper", t0: num(o, "t0", 0), ...(o as Partial<CutawayOpts>) }); });
registerFx("pressureArrows", (c, p, o) => pressureArrows(c.out, p, c.t, { t0: num(o, "t0", 0), ...(o as Partial<ArrowsOpts>) }));
registerFx("gauge", (c, p, o) => gauge(c.out, p, c.t, { t0: num(o, "t0", 0), ...(o as Partial<GaugeOpts>) }));
registerFx("scream", (c, p, o) => screamLines(c.out, p, num(o, "size", 0.8), c.t, o as { seed?: number }));
registerFx("counter", (c, p, o) => counterBadge(c.out, p, num(o, "size", 0.3), c.t, { n: num(o, "n", 1), t0: num(o, "t0", 0), t1: o.t1 as number | undefined }));
// the Diwali cards (fxin.ts), by name
registerFx("fire", (c, p, o) => fxin.fire(c.out, p, num(o, "h", 1), c.t, o as fxin.FireOpts));
registerFx("sparkle", (c, p, o) => fxin.sparkle(c.out, p, num(o, "size", 0.2), c.t, o as fxin.SparkleOpts));
registerFx("glitter", (c, p, o) => fxin.glitter(c.out, p, num(o, "r", 1), num(o, "n", 12), c.t, o as fxin.SparkleOpts));
registerFx("dustPuff", (c, p, o) => fxin.dustPuff(c.out, p, num(o, "size", 0.6), c.t, num(o, "t0", 0), o as Parameters<typeof fxin.dustPuff>[5]));
registerFx("dustRing", (c, p, o) => fxin.dustRing(c.out, p, num(o, "r", 1.5), c.t, num(o, "t0", 0), o as Parameters<typeof fxin.dustRing>[5]));
registerFx("godRays", (c, p, o) => fxin.godRays(c.out, p, num(o, "size", 4), c.t, o as fxin.RaysOpts));
registerFx("beam", (c, p, o) => fxin.beam(c.out, p, (o.to as V3) ?? [p[0], p[1] - 5, p[2]], num(o, "w", 1), c.t, c.cam, o as Parameters<typeof fxin.beam>[6]));
registerFx("aura", (c, p, o) => fxin.aura(c.out, p, num(o, "size", 1), c.t, o as fxin.AuraOpts));
