// LAKE SCENE EFFECTS (owner SCENE-LAKE): the little drawn water gags of shots 2-6 that no shared FX module has.
//   dipSplash(out, cam, p, t, t0, o?)   shot 3: the emperor's fingertip touches the water at p (on the surface) at t0:
//                                       a tiny crown of drops, two quick rings spreading on the water, a glint
//   drips(out, cam, from, t, o?)        shot 6: water dripping off the poor man (his hands, elbows, the hem), on a
//                                       seeded rhythm: teardrops that fall and vanish at the ground
//   wadeRings(out, cam, c, t, o?)       4a: the slap of each step as he wades down the ghat (rings round his legs)
// Every function is a PURE function of t (seeded hashes, no state). Rings lie ON the water: like sets/lake_wader.ts,
// the card is slid toward the lens along the line of sight until it sits just above the surface, so the opaque water
// never hides its lower half.
import type { Stage, CamInfo } from "../cast";
import type { Pen } from "../toon";
import type { V3 } from "../sets/types";
import { WATER_Y } from "../sets/lake";

const TAU = Math.PI * 2;
const clamp01 = (x: number) => Math.max(0, Math.min(1, x));
const frac = (x: number) => x - Math.floor(x);
const hash = (i: number, s = 0) => frac(Math.sin(i * 127.1 + s * 311.7) * 43758.5453);
const easeOut = (x: number) => 1 - (1 - clamp01(x)) ** 3;
/** p slid toward the lens along the line of sight by factor k (same screen spot, k x the distance) */
const slide = (cam: CamInfo, p: V3, k: number): V3 => [cam.pos.x + (p[0] - cam.pos.x) * k, cam.pos.y + (p[1] - cam.pos.y) * k, cam.pos.z + (p[2] - cam.pos.z) * k];
/** the factor that lifts a point `low` (m) up to just above the water, seen from the lens */
const liftK = (cam: CamInfo, water: number, low: number) => clamp01((cam.pos.y - water - 0.012) / Math.max(1e-3, cam.pos.y - low));

/** a whole ring on the water as the lens sees it (a flat ellipse), drawn as short brush strokes with a few gaps (v =
 *  the drawing: it changes on twos) */
const drawRing = (v: number) => (p: Pen) => {
  const g = p.g, W = g.canvas.width, H = g.canvas.height, lw = Math.max(1.6, H * 0.16), rx = W / 2 - lw, ry = H / 2 - lw;
  g.lineCap = "round";
  const n = 36;
  for (let i = 0; i < n; i++) {
    if (hash(i, v + 5) < 0.2) continue;
    const a0 = (i / n) * TAU, a1 = ((i + 1) / n) * TAU, front = Math.sin(a0 + 0.1) > 0;
    g.strokeStyle = `rgba(232,240,255,${(front ? 0.95 : 0.55).toFixed(2)})`; g.lineWidth = lw * (front ? 1 : 0.7) * (0.75 + 0.5 * hash(i, v + 7));
    g.beginPath(); g.ellipse(W / 2, H / 2, rx, ry, 0, a0, a1 + 0.03); g.stroke();
  }
};
/** a drawn drop of water: a teardrop with a light rim */
const drawDrop = (p: Pen) => {
  const g = p.g, W = g.canvas.width, H = g.canvas.height;
  g.fillStyle = "rgba(220,234,255,0.95)";
  g.beginPath(); g.moveTo(W / 2, 2); g.bezierCurveTo(W * 0.92, H * 0.55, W * 0.82, H - 2, W / 2, H - 2); g.bezierCurveTo(W * 0.18, H - 2, W * 0.08, H * 0.55, W / 2, 2); g.fill();
  g.fillStyle = "rgba(255,255,255,0.95)"; g.beginPath(); g.ellipse(W * 0.4, H * 0.62, W * 0.12, H * 0.12, 0, 0, TAU); g.fill();
};
/** one ring of radius r (m) round the water point c; gain = its light */
const ring = (out: Stage, cam: CamInfo, c: V3, r: number, v: number, gain: number, water = WATER_Y) => {
  if (gain < 0.02 || r <= 0) return;
  const dx = c[0] - cam.pos.x, dz = c[2] - cam.pos.z, dh = Math.hypot(dx, dz), tanD = (cam.pos.y - water) / Math.max(0.5, dh);
  // a DRAWN ring keeps a cartoon thickness however flat the true ellipse is (about 5 px at 1080 wide)
  const hh = Math.max(r * tanD, 0.0022 * Math.hypot(dh, cam.pos.y - water));
  const asp = Math.max(1 / 48, Math.min(1, hh / r)), aq = Math.pow(2, Math.round(Math.log2(asp) * 3) / 3);
  const cw = 384, ch = Math.max(8, Math.round(cw * aq));
  const k = liftK(cam, water, water - hh), q = slide(cam, [c[0], water, c[2]], k);
  out.fx.push({ key: `lkRing|${v}|${ch}`, cw, ch, draw: drawRing(v), x: q[0], y: q[1], z: q[2], w: 2 * r * k, h: 2 * Math.max(hh, r / 48) * k, yawOnly: true, mode: "add", gain });
};
const drop = (out: Stage, p: V3, s: number, gain = 1.2) => out.fx.push({ key: "lkDrop", cw: 32, ch: 48, draw: drawDrop, x: p[0], y: p[1], z: p[2], w: s, h: s * 1.5, mode: "soft", gain });

/** SHOT 3, "ice-cold": the fingertip touches the water at p (a point ON the surface) at t0. A crown of four drops
 *  jumps up and falls back, two rings spread (the second smaller and later), and they fade within a second. */
export const dipSplash = (out: Stage, cam: CamInfo, p: V3, t: number, t0: number, o: { size?: number; seed?: number } = {}) => {
  const u = t - t0, S = o.size ?? 1, seed = o.seed ?? 3;
  if (u < 0 || u > 1.3) return;
  const tw = Math.floor(t * 15 + 1e-4) % 4;
  // the rings: 0.03 -> 0.42 m, then a second one
  for (const [d, r1, g] of [[0, 0.42, 1.1], [0.16, 0.26, 0.8]] as const) {
    const v = (u - d) / 0.95;
    if (v > 0 && v < 1) ring(out, cam, p, S * (0.03 + r1 * easeOut(v)), (tw + (d ? 2 : 0)) % 4, g * (1 - v) ** 1.3 * Math.min(1, v * 8));
  }
  // the crown: four drops thrown up 6-12 cm and falling back (0.32 s)
  const R = cam.right;
  for (let i = 0; i < 4; i++) {
    const v = (u - 0.02 * i) / 0.32;
    if (v <= 0 || v >= 1) continue;
    const side = (i - 1.5) / 1.5, hgt = S * (0.06 + 0.06 * hash(i, seed)) * 4 * v * (1 - v), sx = S * side * 0.07 * v;
    drop(out, [p[0] + R.x * sx, p[1] + 0.01 + hgt, p[2] + R.z * sx], S * 0.022 * (1 - 0.4 * v));
  }
};

/** SHOT 6: water dripping off him. `from` = the points it drips from this frame (hands, elbows, the hem), each
 *  dropping one teardrop every `per` s (seeded phase), falling `fall` m in 0.32 s and fading as it lands. */
export const drips = (out: Stage, cam: CamInfo, from: V3[], t: number, o: { per?: number; fall?: number; size?: number; seed?: number } = {}) => {
  const per = o.per ?? 0.55, fall = o.fall ?? 0.6, s = o.size ?? 0.024, seed = o.seed ?? 11;
  from.forEach((p, i) => {
    const c = t / (per * (0.8 + 0.45 * hash(i, seed))) + hash(i, seed + 1), v = frac(c) / 0.55;
    if (v >= 1) return;
    const y = p[1] - fall * v * v;
    drop(out, [p[0], y, p[2]], s * (1 + 0.25 * hash(Math.floor(c), seed + i)), 1.2 * (1 - v * v));
  });
  void cam;
};

/** 4a: the water slapping round his legs at each step of the wade (c = his feet on the surface, step = the walk
 *  phase in steps: a ring is born at every whole step) */
export const wadeRings = (out: Stage, cam: CamInfo, c: V3, steps: number, gain = 1, water = WATER_Y) => {
  const n = Math.floor(steps), tw = n % 4;
  for (let j = 0; j < 3; j++) {
    const v = (steps - (n - j)) / 2.4;
    if (v < 0 || v >= 1 || n - j < 0) continue;
    ring(out, cam, [c[0], water, c[2]], 0.22 + 0.55 * easeOut(v), (tw + j) % 4, gain * 0.9 * (1 - v) ** 1.4, water);
  }
};

/** a soft dust wisp: a translucent blot with a feathered edge (no outline), drawn once per shape */
const drawWisp = (v: number) => (p: Pen) => {
  const g = p.g, W = g.canvas.width, H = g.canvas.height;
  for (let j = 0; j < 4; j++) {
    const x = W * (0.3 + 0.4 * hash(j, v + 1)), y = H * (0.35 + 0.3 * hash(j, v + 2)), r = W * (0.18 + 0.14 * hash(j, v + 3));
    const gr = g.createRadialGradient(x, y, 0, x, y, r);
    gr.addColorStop(0, "rgba(232,214,206,0.55)"); gr.addColorStop(0.55, "rgba(214,196,196,0.25)"); gr.addColorStop(1, "rgba(200,184,190,0)");
    g.fillStyle = gr; g.beginPath(); g.ellipse(x, y, r, r * 0.8, 0, 0, TAU); g.fill();
  }
};
/** SOFT DUST (the casket's thud, the pole laid on the sand): a few translucent wisps that spread low and sideways,
 *  drift up a little, BREAK APART and fade within `dur` s (no solid blob, no outline). p = the ground point. */
export const softDust = (out: Stage, cam: CamInfo, p: V3, size: number, t: number, t0: number, o: { dur?: number; n?: number; seed?: number; k?: number } = {}) => {
  const dur = o.dur ?? 0.9, u = (t - t0) / dur, n = o.n ?? 7, seed = o.seed ?? 5, k = o.k ?? 1;
  if (u <= 0 || u >= 1) return;
  const R = cam.right, e = easeOut(u), fade = Math.min(1, u * 6) * (1 - u) ** 1.6;
  for (let i = 0; i < n; i++) {
    const side = (hash(i, seed) - 0.5) * 2, spread = size * (0.25 + 0.75 * e) * (0.5 + 0.6 * Math.abs(side)) * Math.sign(side || 1);
    const lift = size * (0.05 + 0.3 * e * (0.4 + hash(i, seed + 1))), s = size * (0.25 + 0.35 * e) * (0.7 + 0.5 * hash(i, seed + 2));
    const q: V3 = [p[0] + R.x * spread, p[1] + lift, p[2] + R.z * spread];
    out.fx.push({ key: `lkWisp|${(i + seed) % 5}`, cw: 96, ch: 96, draw: drawWisp((i + seed) % 5), x: q[0], y: q[1], z: q[2], w: s, h: s * 0.75, mode: "soft", gain: 0.85 * k * fade * (0.6 + 0.4 * hash(i, seed + 3)) });
  }
};
