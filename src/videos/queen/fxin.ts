// "BIRBAL'S KHICHDI" (owner FX): the film's own fires, lamp, breath and explanation pictures are in fx_khichdi.ts.
// From this inherited library the film uses fire() only (candles, the chai stove; fx_khichdi builds the twig fire and
// the bonfire on it: option `tongues`), plus sparkle / glitter / dustPuff where a scene wants them. DO NOT use aura,
// lightColumn, chakra or godRays in this film: they are the Diwali film's sacred looks (BRIEF: nothing shrine-like).
//
// The card library inherited from the Diwali film (owner COINS in the Tughlaq engine; every effect here is also
// reachable by name through fx2.ts play(): fire, sparkle, glitter, dustPuff, dustRing, godRays, beam, aura). The coin
// rain card below (coins) is superseded by the instanced coins.ts system; keep it for tiny background spills only.
// 2D cartoon effect cards in the reference style (STYLE_BIBLE "Effects":
// flat 2D sprites composited into the 3D world). Every effect is a pure function of the story time t (seconds) that
// pushes FxPlace cards (cast.ts) into a Stage; set update() or stage.ts calls it every frame. Animation phases are
// quantised (flicker loops, age steps, seed variants) so the canvas Pool shares one drawing between all instances in a
// frame. Glows use mode "add" with gain > 1 (HDR, the bloom threshold is 1.0); flat bodies use "soft" (alpha) or
// "cut" (alpha-tested, ink-outlined drawings). Start times are explicit parameters: derive them from the words
// (timing.ts wt()/wi()) in the caller, never hard-code seconds tied to a word.
//
//   fire(out, p, h, t, o)                     a layered cartoon flame + HDR core + embers + smoke + glow light (o.tongues: 3 = a twig flame)
//   fireworks(out, c, ext, t, o)              a show of HDR bursts (peony, chrysanthemum, willow, ring, crackle) with launch trails
//   firework(out, p, size, t, tLaunch, o)     one burst (scripted)
//   sparkle(out, p, size, t, o) / glitter(...) 4-point glints / scattered twinkling dust
//   sparkler(out, tip, t, o)                  hand-held sparkler spark burst
//   dustPuff(out, p, size, t, t0, o)          footfall / landing puff
//   dustRing(out, p, radius, t, t0, o)        ring of puffs spreading on the ground (giant footstep, sinking floor)
//   cracks(out, p, radius, t, t0, o)          flat crack star on the ground
//   aura(out, p, size, t, o)                  divine halo + slow rays (Vamana's reveal, Lakshmi)
//   lightColumn(out, base, height, width, t, o) rising pillar of light (Mahavira's nirvana)
//   chakra(out, p, size, t, o)                spinning Sudarshana chakra with glow
//   coins(out, src, t, o)                     falling, tumbling gold coins (+ glints)
//   waterPour(out, from, to, t, cam, o)       stream from a spout into hands / a pot, with splash
//   godRays(out, p, size, t, o)               radial light rays from a bright point (the light beyond the gate)
//   beam(out, from, to, width, t, cam, o)     one long tapered shaft of light between two points
import type { Stage, FxPlace, CamInfo } from "./cast";
import type { Pen } from "./toon";
import type { V3 } from "./sets/types";

const TAU = Math.PI * 2;
const FPS = 30;
const clamp01 = (x: number) => Math.max(0, Math.min(1, x));
const hash = (i: number, s = 0) => { const v = Math.sin(i * 127.1 + s * 311.7) * 43758.5453; return v - Math.floor(v); };
/** step index of t at n steps per second (stable for frame-exact times) */
const step = (t: number, n: number) => Math.floor(t * n + 1e-4);
const easeOut = (u: number) => 1 - (1 - clamp01(u)) ** 3;
const smooth = (u: number) => { const x = clamp01(u); return x * x * (3 - 2 * x); };
type G = CanvasRenderingContext2D;
const hexRgb = (h: string) => { const n = parseInt(h.slice(1), 16); return [(n >> 16) & 255, (n >> 8) & 255, n & 255] as const; };
const rgba = (h: string, a: number) => { const [r, g, b] = hexRgb(h); return `rgba(${r},${g},${b},${a})`; };
/** deterministic per-drawing random */
const rnd = (seed: number) => { let s = (Math.floor(seed * 9301 + 49297) % 233280) || 1; return () => { s = (s * 16807) % 2147483647; return (s - 1) / 2147483646; }; };

const push = (out: Stage, f: FxPlace) => { out.fx.push(f); return f; };

// ======================================================================================================
// FIRE
// ======================================================================================================
export type FireOpts = {
  seed?: number;
  /** flame width as a multiple of the default (1 = a single tongue cluster ~0.65 h wide) */
  width?: number;
  smoke?: boolean; embers?: boolean;
  /** HDR core gain (default 2.4) */
  gain?: number;
  /** push a warm GlowPoint into out.glows (lights walls / faces at night) */
  light?: boolean;
  /** 0..1 grow-in / die-down factor (scales the flames; 0 = out) */
  k?: number;
  /** smoke colour (unlit): default warm grey-violet */
  smokeCol?: string;
  /** number of tongues (default 4 or 5 by variant). 3 = a small twig flame, 5 = a bonfire's main flame (FX, Birbal) */
  tongues?: number;
};
const FL_W = 256, FL_H = 384, FL_BASE = 356, FL_TIP = 24; // flame canvas, base line and tallest tip (px)
/** flame outline: tongues over a round bottom; k = flicker frame (0..15), v = variant, s = layer scale */
const flamePath = (g: G, k: number, v: number, s: number, lean: number, tongues = 0) => {
  const r = rnd(v * 31 + 7), n = tongues > 0 ? tongues : 4 + (v % 2), cx = FL_W / 2, H = (FL_BASE - FL_TIP) * s, W = FL_W * 0.4 * s;
  const ph = k / 16;
  const tips: [number, number][] = [], vals: [number, number][] = [];
  for (let i = 0; i < n; i++) {
    const u = n === 1 ? 0.5 : i / (n - 1), mid = 1 - Math.abs(u - 0.5) * 2;
    const hgt = H * (0.42 + 0.58 * mid ** 0.8) * (0.8 + 0.2 * Math.sin(TAU * (ph * (2 + (i % 3)) + r())));
    const x = cx + (u - 0.5) * W * 1.25 + Math.sin(TAU * (ph * 2 + r())) * W * 0.08 + lean * hgt * 0.25;
    tips.push([x, FL_BASE - hgt]);
    if (i < n - 1) vals.push([cx + (u - 0.5 + 0.5 / (n - 1)) * W * 1.05, FL_BASE - H * (0.25 + 0.15 * mid) * (0.85 + 0.15 * Math.sin(TAU * (ph * 3 + r())))]);
  }
  const pts: [number, number][] = [[cx - W * 0.62, FL_BASE - H * 0.08]];
  for (let i = 0; i < n; i++) { pts.push(tips[i]); if (i < n - 1) pts.push(vals[i]); }
  pts.push([cx + W * 0.62, FL_BASE - H * 0.08]);
  g.beginPath();
  g.moveTo(cx + W * 0.62, FL_BASE - H * 0.08);
  g.bezierCurveTo(cx + W * 0.66, FL_BASE + W * 0.2, cx - W * 0.66, FL_BASE + W * 0.2, cx - W * 0.62, FL_BASE - H * 0.08); // round bottom
  for (let i = 1; i < pts.length; i++) {
    const [x0, y0] = pts[i - 1], [x1, y1] = pts[i], tip = y1 < y0;
    // tongues: S-curves that pinch to a point at each tip
    const my = (y0 + y1) / 2;
    if (tip) g.quadraticCurveTo(x0 - (x1 - x0) * 0.1, my, x1, y1);
    else g.quadraticCurveTo(x1 + (x0 - x1) * 0.35, my + (y1 - my) * 0.2, x1, y1);
  }
  g.closePath();
};
const drawFlame = (p: Pen, k: number, v: number, tongues = 0) => {
  const g = p.g;
  g.save();
  const layers: [string, number, number][] = [["#e8401e", 1.0, 0], ["#ff7a1a", 0.8, 3], ["#ffb52e", 0.6, 6], ["#ffe680", 0.38, 9]];
  for (const [col, s, dk] of layers) {
    g.save(); g.translate(0, (1 - s) * 6);
    flamePath(g, (k + dk) % 16, v + dk, s, 0, tongues);
    g.fillStyle = col; g.fill(); g.restore();
  }
  g.restore();
};
const drawFlameGlow = (p: Pen, k: number, v: number, tongues = 0) => {
  const g = p.g;
  g.save(); g.scale(0.5, 0.5); g.filter = "blur(10px)";
  flamePath(g, (k + 6) % 16, v + 6, 0.66, 0, tongues); g.fillStyle = "rgba(255,170,60,0.9)"; g.fill();
  flamePath(g, (k + 9) % 16, v + 9, 0.42, 0, tongues); g.fillStyle = "rgba(255,240,170,1)"; g.fill();
  g.restore();
};
const drawEmbers = (p: Pen, k: number, v: number) => {
  const g = p.g, r = rnd(v * 13 + 3);
  for (let i = 0; i < 16; i++) {
    const off = r(), u = ((k / 30 + off) % 1), x0 = 64 + (r() - 0.5) * 60, sw = (r() - 0.5) * 40, fr = r();
    const x = x0 + Math.sin(TAU * (u * 1.5 + fr)) * 10 + sw * u, y = 250 - u * 240, a = (1 - u) ** 1.4, rad = 2.6 * (1 - 0.6 * u) + 0.8;
    g.fillStyle = `rgba(255,${Math.round(180 + 60 * (1 - u))},${Math.round(90 * (1 - u))},${a.toFixed(3)})`;
    g.beginPath(); g.arc(x, y, rad, 0, TAU); g.fill();
  }
};
const drawSmoke = (p: Pen, k: number, v: number, col: string) => {
  const g = p.g, r = rnd(v * 17 + 5);
  for (let i = 0; i < 5; i++) {
    const u = ((k / 24 + i / 5 + r() * 0.05) % 1), x = 64 + Math.sin(TAU * (u * 0.8 + r())) * 18 * u + (r() - 0.5) * 10;
    const y = 240 - u * 220, rad = 14 + 34 * u, a = 0.42 * Math.sin(Math.PI * Math.min(1, u * 1.15)) ** 0.8;
    g.fillStyle = rgba(col, a);
    g.beginPath(); g.arc(x, y, rad, 0, TAU); g.arc(x + rad * 0.6, y + rad * 0.2, rad * 0.7, 0, TAU); g.arc(x - rad * 0.55, y + rad * 0.25, rad * 0.65, 0, TAU); g.fill();
  }
};
/** layered cartoon fire with its base centre at p; h = flame height in metres (0.5-10) */
export const fire = (out: Stage, p: V3, h: number, t: number, o: FireOpts = {}) => {
  const seed = o.seed ?? 0, k01 = clamp01(o.k ?? 1);
  if (k01 <= 0.01) return;
  const hh = h * k01, nW = Math.max(1, Math.round((o.width ?? 1) * 1.0));
  const kf = step(t, 15) % 16;                       // flicker drawing, 15 changes/s, 16-frame loop
  const tg = Math.max(0, Math.round(o.tongues ?? 0));
  for (let j = 0; j < nW; j++) {
    const v = (seed + j * 5) % 4, jx = nW === 1 ? 0 : (j / (nW - 1) - 0.5) * hh * 0.55 * (o.width ?? 1);
    const s = nW === 1 ? 1 : 0.8 + 0.25 * hash(seed + j, 3), H = hh * s * (FL_H / (FL_BASE - FL_TIP)), W = H * (FL_W / FL_H);
    const yc = p[1] + H * ((FL_BASE - FL_H / 2) / FL_H);
    const kk = (kf + j * 5) % 16;
    push(out, { key: `fire|${v}|${kk}|${tg}`, cw: FL_W, ch: FL_H, draw: (pp) => drawFlame(pp, kk, v, tg), x: p[0] + jx, y: yc, z: p[2], w: W, h: H, mode: "soft", yawOnly: true });
    push(out, { key: `fireGlow|${v}|${kk}|${tg}`, cw: FL_W / 2, ch: FL_H / 2, draw: (pp) => drawFlameGlow(pp, kk, v, tg), x: p[0] + jx, y: yc, z: p[2], w: W, h: H, mode: "add", gain: (o.gain ?? 2.4) * (0.92 + 0.08 * Math.sin(t * 23 + j)), yawOnly: true });
  }
  if (o.embers !== false) {
    const ke = step(t, 20) % 30, v = seed % 3;
    push(out, { key: `embers|${v}|${ke}`, cw: 128, ch: 256, draw: (pp) => drawEmbers(pp, ke, v), x: p[0], y: p[1] + hh * 1.25, z: p[2], w: hh * 0.9 * (o.width ?? 1), h: hh * 1.8, mode: "add", gain: 2.2, yawOnly: true });
  }
  if (o.smoke) {
    const ks = step(t, 10) % 24, v = seed % 2, col = o.smokeCol ?? "#a89aa8";
    push(out, { key: `smoke|${v}|${ks}|${col}`, cw: 128, ch: 256, draw: (pp) => drawSmoke(pp, ks, v, col), x: p[0], y: p[1] + hh * 2.2, z: p[2], w: hh * 1.4, h: hh * 2.8, mode: "soft", yawOnly: true });
  }
  if (o.light !== false) {
    const fl = 1 + 0.07 * Math.sin(t * 17 + seed) + 0.05 * Math.sin(t * 29 + 2 * seed);
    out.glows.push({ p: [p[0], p[1] + hh * 0.45, p[2]], col: [1.6 * fl, 0.75 * fl, 0.22 * fl], r: Math.max(2.5, hh * 5) });
  }
};

// ======================================================================================================
// FIREWORKS
// ======================================================================================================
export type BurstType = "peony" | "chrys" | "willow" | "ring" | "crackle";
export const FESTIVE = ["#ffd24a", "#ff5a7a", "#5ad8ff", "#9dff6a", "#ff9a2a", "#c58cff", "#ffffff"];
const FW_RISE = 0.55, FW_LIFE = 2.2, FW_STEPS = 15; // s of rise, s of burst life, drawing steps per second
const drawBurst = (p: Pen, type: BurstType, col: string, col2: string, v: number, a: number) => {
  const g = p.g, r = rnd(v * 97 + type.length * 13), C = 256, R = 230;
  const n = type === "ring" ? 40 : type === "willow" ? 34 : type === "chrys" ? 56 : 48;
  const life = a / FW_LIFE, fade = (1 - life) ** 1.3;
  g.save(); g.lineCap = "round";
  if (a < 0.07) { // ignition flash (2 frames, star-sized)
    const gr = g.createRadialGradient(C, C, 0, C, C, 34); gr.addColorStop(0, "rgba(255,255,240,1)"); gr.addColorStop(1, "rgba(255,255,240,0)");
    g.fillStyle = gr; g.fillRect(0, 0, 512, 512);
  }
  for (let i = 0; i < n; i++) {
    const ang = type === "ring" ? (i / n) * TAU : r() * TAU, sp = type === "ring" ? 1 : type === "peony" || type === "crackle" ? 0.55 + 0.45 * Math.sqrt(r()) : 0.75 + 0.25 * r();
    const tilt = type === "ring" ? 0.45 : 1; // ring seen at an angle
    const drag = type === "willow" ? 2.2 : 3.4, grav = type === "willow" ? 120 : 55;
    const rad = (aa: number) => R * sp * (1 - Math.exp(-drag * aa)) / (1 - Math.exp(-drag * 1.4));
    const pos = (aa: number): [number, number] => [C + Math.cos(ang) * rad(aa), C + Math.sin(ang) * rad(aa) * tilt + grav * aa * aa];
    const c = i % 3 === 0 ? col2 : col;
    const tail = type === "chrys" ? 0.5 : type === "willow" ? 0.9 : 0.16;
    // trail: a fading polyline from (a - tail) to a
    const a0 = Math.max(0, a - tail);
    g.beginPath();
    for (let k = 0; k <= 8; k++) { const [x, y] = pos(a0 + ((a - a0) * k) / 8); if (k) g.lineTo(x, y); else g.moveTo(x, y); }
    g.strokeStyle = rgba(type === "willow" ? "#ffcf6a" : c, 0.55 * fade); g.lineWidth = type === "willow" ? 3 : 2.5; g.stroke();
    const [hx, hy] = pos(a);
    const tw = type === "crackle" && life > 0.5 ? (hash(i, step(a, 15)) > 0.5 ? 1 : 0.15) : 1;
    if (type !== "willow" || life < 0.6) {
      g.fillStyle = rgba(c, fade * tw); g.beginPath(); g.arc(hx, hy, 5.5 * (1 - 0.5 * life) * tw + 1, 0, TAU); g.fill();
      g.fillStyle = `rgba(255,255,245,${(0.85 * fade * tw).toFixed(3)})`; g.beginPath(); g.arc(hx, hy, 2.4, 0, TAU); g.fill();
    }
    if (type === "crackle" && life > 0.45) { // glitter pops around the heads
      const rr = rnd(i * 31 + step(a, 15) * 7);
      for (let k = 0; k < 3; k++) { g.fillStyle = `rgba(255,255,230,${(0.9 * fade).toFixed(3)})`; g.beginPath(); g.arc(hx + (rr() - 0.5) * 30, hy + (rr() - 0.5) * 30, 1.6, 0, TAU); g.fill(); }
    }
  }
  g.restore();
};
const drawTrail = (p: Pen) => {
  const g = p.g, gr = g.createLinearGradient(0, 0, 0, 256);
  gr.addColorStop(0, "rgba(255,250,220,1)"); gr.addColorStop(0.15, "rgba(255,200,120,0.8)"); gr.addColorStop(1, "rgba(255,150,60,0)");
  g.fillStyle = gr; g.beginPath(); g.moveTo(32 - 5, 6); g.lineTo(32 + 5, 6); g.lineTo(32 + 1.5, 256); g.lineTo(32 - 1.5, 256); g.closePath(); g.fill();
  g.fillStyle = "rgba(255,255,240,1)"; g.beginPath(); g.arc(32, 8, 6, 0, TAU); g.fill();
};
export type FireworkOpts = { type?: BurstType; col?: string; col2?: string; gain?: number; variant?: number; trail?: boolean; light?: boolean };
/** one scripted burst: centre p, diameter size (m, 20-60 at 80-200 m), launched at tLaunch (bursts FW_RISE later) */
export const firework = (out: Stage, p: V3, size: number, t: number, tLaunch: number, o: FireworkOpts = {}) => {
  const a = t - tLaunch;
  if (a < 0 || a > FW_RISE + FW_LIFE) return;
  if (a < FW_RISE) {
    if (o.trail === false) return;
    const u = easeOut(a / FW_RISE), y = p[1] - size * 0.9 * (1 - u), L = size * 0.35;
    push(out, { key: "fwTrail", cw: 64, ch: 256, draw: drawTrail, x: p[0], y: y - L / 2, z: p[2], w: L / 4 * 0.6, h: L, mode: "add", gain: 3 * smooth(a / 0.1) });
    return;
  }
  const b = a - FW_RISE, ks = Math.min(FW_STEPS * FW_LIFE - 1, step(b, FW_STEPS)), ab = ks / FW_STEPS;
  const type = o.type ?? "peony", col = o.col ?? "#ffd24a", col2 = o.col2 ?? "#ffffff", v = (o.variant ?? 0) % 4;
  // the burst blooms in over 3 frames (no one-frame light pop: CAMERA's cut counter would read it as a cut)
  const att = smooth(b / 0.1), gain = ((o.gain ?? 4.5) * (0.35 + 0.65 * Math.exp(-2.2 * b)) + 2 * att * (1 - smooth((b - 0.1) / 0.1))) * att;
  push(out, { key: `fw|${type}|${col}|${col2}|${v}|${ks}`, cw: 512, ch: 512, draw: (pp) => drawBurst(pp, type, col, col2, v, ab), x: p[0], y: p[1], z: p[2], w: size, h: size, mode: "add", gain });
  if (o.light !== false && b < 1.2) {
    const [r, g, bb] = hexRgb(col), k = 3.5 * Math.exp(-2.5 * b) * smooth(b / 0.1);
    out.glows.push({ p, col: [(r / 255) * k, (g / 255) * k, (bb / 255) * k], r: size * 2.5 });
  }
};
export type ShowOpts = { seed?: number; t0?: number; t1?: number; rate?: number; size?: [number, number]; palette?: string[]; gain?: number; types?: BurstType[] };
/** a show: bursts launch at about `rate`/s between t0 (default 0) and t1 inside the box centre c +- ext; deterministic */
export const fireworks = (out: Stage, c: V3, ext: V3, t: number, o: ShowOpts = {}) => {
  const seed = o.seed ?? 1, t0 = o.t0 ?? 0, t1 = o.t1 ?? 1e9, rate = o.rate ?? 1.6, pal = o.palette ?? FESTIVE;
  const types = o.types ?? ["peony", "chrys", "crackle", "willow", "ring", "peony"];
  const [s0, s1] = o.size ?? [24, 48];
  const i0 = Math.max(0, Math.floor((t - FW_RISE - FW_LIFE - t0) * rate) - 1), i1 = Math.floor((Math.min(t, t1) - t0) * rate) + 1;
  for (let i = i0; i <= i1; i++) {
    const tl = t0 + (i + 0.8 * hash(i, seed)) / rate;
    if (tl > t1 || tl > t) continue;
    const h1 = hash(i, seed + 1), h2 = hash(i, seed + 2), h3 = hash(i, seed + 3), h4 = hash(i, seed + 4);
    const p: V3 = [c[0] + (2 * h1 - 1) * ext[0], c[1] + (2 * h2 - 1) * ext[1], c[2] + (2 * h3 - 1) * ext[2]];
    const ci = Math.floor(h4 * pal.length) % pal.length, type = types[Math.floor(hash(i, seed + 5) * types.length) % types.length];
    firework(out, p, s0 + (s1 - s0) * hash(i, seed + 6), t, tl, { type, col: pal[ci], col2: pal[(ci + 2) % pal.length], gain: o.gain, variant: i, light: true });
  }
};

// ======================================================================================================
// SPARKLE / GLITTER / SPARKLER
// ======================================================================================================
const drawGlint = (p: Pen, col: string) => {
  const g = p.g, C = 64;
  const gr = g.createRadialGradient(C, C, 0, C, C, 22); gr.addColorStop(0, rgba("#ffffff", 0.95)); gr.addColorStop(1, rgba(col, 0));
  g.fillStyle = gr; g.fillRect(0, 0, 128, 128);
  g.fillStyle = rgba(col, 1);
  for (const [w, l] of [[7, 60], [4, 34]] as const) {
    g.beginPath(); g.moveTo(C, C - l); g.lineTo(C + w, C); g.lineTo(C, C + l); g.lineTo(C - w, C); g.closePath(); g.fill();
    g.beginPath(); g.moveTo(C - l, C); g.lineTo(C, C - w); g.lineTo(C + l, C); g.lineTo(C, C + w); g.closePath(); g.fill();
    g.save(); g.translate(C, C); g.rotate(Math.PI / 4); g.scale(0.5, 0.5); g.translate(-C, -C);
    g.beginPath(); g.moveTo(C, C - l); g.lineTo(C + w, C); g.lineTo(C, C + l); g.lineTo(C - w, C); g.closePath(); g.fill(); g.restore();
  }
  g.fillStyle = "#ffffff"; g.beginPath(); g.arc(C, C, 5, 0, TAU); g.fill();
};
export type SparkleOpts = { seed?: number; col?: string; gain?: number; t0?: number; dur?: number; hz?: number };
/** a 4-point star glint at p (size m); twinkles (hz) or, with t0/dur, flashes once */
export const sparkle = (out: Stage, p: V3, size: number, t: number, o: SparkleOpts = {}) => {
  const seed = o.seed ?? 0, col = o.col ?? "#fff1b0";
  let k: number;
  if (o.t0 !== undefined) { const u = (t - o.t0) / (o.dur ?? 0.35); if (u < 0 || u > 1) return; k = Math.sin(Math.PI * u); }
  else { const ph = (t * (o.hz ?? 1.3) + hash(seed, 7)) % 1; k = Math.max(0, Math.sin(TAU * ph)) ** 3; }
  if (k < 0.04) return;
  push(out, { key: `glint|${col}`, cw: 128, ch: 128, draw: (pp) => drawGlint(pp, col), x: p[0], y: p[1], z: p[2], w: size * k, h: size * k, rot: 0.3 * (hash(seed, 3) - 0.5) + t * 0.6, mode: "add", gain: (o.gain ?? 3) * (0.5 + 0.5 * k) });
};
/** n twinkling glints scattered in a sphere of radius rad around c */
export const glitter = (out: Stage, c: V3, rad: number, n: number, t: number, o: SparkleOpts & { size?: number } = {}) => {
  const seed = o.seed ?? 0;
  for (let i = 0; i < n; i++) {
    const a = hash(i, seed + 1) * TAU, e = Math.acos(2 * hash(i, seed + 2) - 1), d = rad * Math.cbrt(hash(i, seed + 3));
    sparkle(out, [c[0] + d * Math.sin(e) * Math.cos(a), c[1] + d * Math.cos(e), c[2] + d * Math.sin(e) * Math.sin(a)], (o.size ?? rad * 0.25) * (0.6 + 0.6 * hash(i, seed + 4)), t,
      { ...o, seed: seed * 101 + i, hz: (o.hz ?? 1.2) * (0.7 + 0.6 * hash(i, seed + 5)) });
  }
};
const drawSparkler = (p: Pen, v: number, col: string) => {
  const g = p.g, r = rnd(v * 53 + 11), C = 128;
  const gr = g.createRadialGradient(C, C, 0, C, C, 40); gr.addColorStop(0, "rgba(255,255,240,1)"); gr.addColorStop(0.35, rgba(col, 0.6)); gr.addColorStop(1, rgba(col, 0));
  g.fillStyle = gr; g.fillRect(0, 0, 256, 256);
  g.lineCap = "round";
  for (let i = 0; i < 34; i++) {
    const a = r() * TAU, l0 = 8 + r() * 14, l1 = l0 + 30 + r() * 80, x1 = C + Math.cos(a) * l1, y1 = C + Math.sin(a) * l1 + 0.0004 * l1 * l1 * 40;
    g.strokeStyle = rgba(r() < 0.5 ? "#ffffff" : col, 0.95); g.lineWidth = 1.6 + r() * 1.4;
    g.beginPath(); g.moveTo(C + Math.cos(a) * l0, C + Math.sin(a) * l0); g.lineTo(x1, y1); g.stroke();
    if (r() < 0.45) { // forked star tip
      for (const da of [-0.7, 0.7]) { g.beginPath(); g.moveTo(x1, y1); g.lineTo(x1 + Math.cos(a + da) * 12, y1 + Math.sin(a + da) * 12); g.stroke(); }
    }
  }
  g.fillStyle = "#ffffff"; g.beginPath(); g.arc(C, C, 7, 0, TAU); g.fill();
};
/** hand-held sparkler burst at the tip (crackles on ones from 8 shared drawings); size = burst diameter (m) */
export const sparkler = (out: Stage, tip: V3, t: number, o: { seed?: number; size?: number; gain?: number; col?: string; light?: boolean } = {}) => {
  const seed = o.seed ?? 0, v = (step(t, FPS) + seed * 3) % 8, col = o.col ?? "#ffd890", s = o.size ?? 0.45;
  push(out, { key: `sparkler|${v}|${col}`, cw: 256, ch: 256, draw: (pp) => drawSparkler(pp, v, col), x: tip[0], y: tip[1], z: tip[2], w: s, h: s, rot: hash(seed, step(t, FPS)) * TAU, mode: "add", gain: o.gain ?? 3.5 });
  if (o.light !== false) out.glows.push({ p: tip, col: [1.4, 1.1, 0.6], r: 2.2 });
};

// ======================================================================================================
// DUST
// ======================================================================================================
export type DustCol = [string, string]; // lit top, shaded belly (unlit card colours)
export const DUST_WARM: DustCol = ["#f6dcb4", "#b89aa8"];
export const DUST_CLOUD: DustCol = ["#ffe6cc", "#c7a6c4"];
const drawPuff = (p: Pen, v: number, col: DustCol, a: number) => {
  const g = p.g, r = rnd(v * 19 + 2);
  const lobes: [number, number, number][] = [];
  for (let i = 0; i < 5; i++) lobes.push([128 + (r() - 0.5) * 120, 140 + (r() - 0.5) * 60 - (i === 2 ? 30 : 0), 46 + r() * 36]);
  g.save(); g.globalAlpha = a;
  g.fillStyle = col[1];
  g.beginPath(); for (const [x, y, rr] of lobes) { g.moveTo(x + rr, y); g.arc(x, y, rr, 0, TAU); } g.fill();
  g.fillStyle = col[0];
  g.beginPath(); for (const [x, y, rr] of lobes) { g.moveTo(x - 6 + rr * 0.8, y - 14); g.arc(x - 6, y - 14, rr * 0.8, 0, TAU); } g.fill();
  g.restore();
};
/** footfall / landing puff: 6 puffs bursting out and up from p over dur s; size = overall width (m) */
export const dustPuff = (out: Stage, p: V3, size: number, t: number, t0: number, o: { seed?: number; dur?: number; col?: DustCol; n?: number } = {}) => {
  const dur = o.dur ?? 0.8, u = (t - t0) / dur;
  if (u < 0 || u >= 1) return;
  const seed = o.seed ?? 0, col = o.col ?? DUST_WARM, n = o.n ?? 6, e = easeOut(u);
  const aq = Math.max(1, Math.round((1 - u) ** 1.2 * 8)) / 8;
  for (let i = 0; i < n; i++) {
    const ang = (i / n) * TAU + hash(i, seed) * 0.8, d = size * 0.45 * e * (0.6 + 0.5 * hash(i, seed + 1));
    const s = size * (0.28 + 0.32 * e) * (0.75 + 0.5 * hash(i, seed + 2));
    const v = (i + seed) % 4;
    push(out, { key: `puff|${v}|${col[0]}|${aq}`, cw: 256, ch: 256, draw: (pp) => drawPuff(pp, v, col, aq),
      x: p[0] + Math.cos(ang) * d, y: p[1] + s * 0.35 + size * 0.25 * e * hash(i, seed + 3), z: p[2] + Math.sin(ang) * d * 0.6, w: s, h: s, mode: "soft" });
  }
};
/** ring of dust puffs spreading on the ground around p from t0 (radius = final ring radius, m) */
export const dustRing = (out: Stage, p: V3, radius: number, t: number, t0: number, o: { seed?: number; dur?: number; col?: DustCol; n?: number; size?: number; rise?: number } = {}) => {
  const dur = o.dur ?? 1.1, u = (t - t0) / dur;
  if (u < 0 || u >= 1) return;
  const seed = o.seed ?? 0, col = o.col ?? DUST_WARM, n = o.n ?? 12, e = easeOut(u), sz = o.size ?? radius * 0.55;
  const aq = Math.max(1, Math.round((1 - u) ** 1.1 * 8)) / 8;
  for (let i = 0; i < n; i++) {
    const ang = (i / n) * TAU + hash(i, seed) * 0.5, d = radius * (0.35 + 0.65 * e) * (0.85 + 0.3 * hash(i, seed + 1));
    const s = sz * (0.55 + 0.6 * e) * (0.7 + 0.6 * hash(i, seed + 2)), v = (i + seed) % 4;
    push(out, { key: `puff|${v}|${col[0]}|${aq}`, cw: 256, ch: 256, draw: (pp) => drawPuff(pp, v, col, aq),
      x: p[0] + Math.cos(ang) * d, y: p[1] + s * 0.32 + (o.rise ?? 0.15) * radius * e, z: p[2] + Math.sin(ang) * d, w: s, h: s, mode: "soft" });
  }
};
const drawCracks = (p: Pen, v: number, grow: number, col: string, inner: number) => {
  const g = p.g, r = rnd(v * 41 + 9), C = 256, R0 = Math.max(30, inner * 256);
  g.strokeStyle = col; g.lineCap = "round"; g.lineJoin = "round";
  for (let i = 0; i < 9; i++) {
    let a = (i / 9) * TAU + r() * 0.5, x = C + Math.cos(a) * R0, y = C + Math.sin(a) * R0;
    const L = Math.min(250 - R0, 120 + r() * 110) * grow;
    g.lineWidth = 9; g.beginPath(); g.moveTo(x, y);
    for (let s = 0; s < L; s += 28) { a += (r() - 0.5) * 0.7; x += Math.cos(a) * 28; y += Math.sin(a) * 28; g.lineWidth = Math.max(2, 9 * (1 - s / 260)); g.lineTo(x, y); }
    g.stroke();
    if (r() < 0.6 && grow > 0.6) { g.lineWidth = 3; g.beginPath(); g.moveTo(x, y); g.lineTo(x + Math.cos(a + 0.8) * 40, y + Math.sin(a + 0.8) * 40); g.stroke(); }
  }
};
/** star of ground cracks (flat on the ground at p), growing over 0.15 s from t0; inner = clear centre (fraction of radius) */
export const cracks = (out: Stage, p: V3, radius: number, t: number, t0: number, o: { seed?: number; col?: string; t1?: number; inner?: number } = {}) => {
  if (t < t0 || (o.t1 !== undefined && t > o.t1)) return;
  const grow = Math.min(4, 1 + step(t - t0, 26)) / 4, v = (o.seed ?? 0) % 3, col = o.col ?? "#4a3040", inner = Math.round((o.inner ?? 0) * 20) / 20;
  push(out, { key: `cracks|${v}|${grow}|${col}|${inner}`, cw: 512, ch: 512, draw: (pp) => drawCracks(pp, v, grow, col, inner), x: p[0], y: p[1] + 0.012, z: p[2], w: radius * 2, h: radius * 2, flat: true, rot: hash(v, 5) * TAU });
};

// ======================================================================================================
// AURA / LIGHT COLUMN / GOD RAYS / BEAM
// ======================================================================================================
const drawHalo = (p: Pen, col: string) => {
  const g = p.g, C = 128, gr = g.createRadialGradient(C, C, 0, C, C, 128);
  gr.addColorStop(0, "rgba(255,255,245,1)"); gr.addColorStop(0.18, rgba(col, 0.9)); gr.addColorStop(0.5, rgba(col, 0.35)); gr.addColorStop(1, rgba(col, 0));
  g.fillStyle = gr; g.fillRect(0, 0, 256, 256);
};
const drawRays = (p: Pen, n: number, col: string, v: number) => {
  const g = p.g, C = 256, r = rnd(v * 7 + n);
  g.save(); g.filter = "blur(3px)";
  for (let i = 0; i < n; i++) {
    const a = (i / n) * TAU + (r() - 0.5) * 0.12, w = (i % 2 ? 0.05 : 0.09) * (0.7 + 0.6 * r()), L = (i % 2 ? 150 : 240) * (0.75 + 0.25 * r());
    const gr = g.createRadialGradient(C, C, 10, C, C, L); gr.addColorStop(0, rgba(col, 0.85)); gr.addColorStop(1, rgba(col, 0));
    g.fillStyle = gr; g.beginPath(); g.moveTo(C, C); g.lineTo(C + Math.cos(a - w) * L, C + Math.sin(a - w) * L); g.lineTo(C + Math.cos(a + w) * L, C + Math.sin(a + w) * L); g.closePath(); g.fill();
  }
  g.restore();
};
export type AuraOpts = { col?: string; rays?: number; gain?: number; t0?: number; rise?: number; spin?: number; halo?: boolean; seed?: number };
/** divine glow centred at p (size = diameter, m): soft HDR halo + slowly turning rays; fades in over `rise` s from t0 */
export const aura = (out: Stage, p: V3, size: number, t: number, o: AuraOpts = {}) => {
  const k = o.t0 === undefined ? 1 : smooth((t - o.t0) / (o.rise ?? 0.35));
  if (k <= 0.01) return;
  const col = o.col ?? "#ffd77a", g = (o.gain ?? 1.8) * k, s = size * (0.85 + 0.15 * k);
  if (o.halo !== false) push(out, { key: `halo|${col}`, cw: 256, ch: 256, draw: (pp) => drawHalo(pp, col), x: p[0], y: p[1], z: p[2], w: s, h: s, mode: "add", gain: g });
  const n = o.rays ?? 18;
  if (n > 0) {
    const sp = o.spin ?? 0.05, v = (o.seed ?? 0) % 3;
    push(out, { key: `rays|${n}|${col}|${v}`, cw: 512, ch: 512, draw: (pp) => drawRays(pp, n, col, v), x: p[0], y: p[1], z: p[2], w: s * 1.5, h: s * 1.5, rot: t * sp * TAU, mode: "add", gain: g * 0.7 });
    push(out, { key: `rays|${n + 7}|${col}|${v + 1}`, cw: 512, ch: 512, draw: (pp) => drawRays(pp, n + 7, col, v + 1), x: p[0], y: p[1], z: p[2], w: s * 1.25, h: s * 1.25, rot: -t * sp * 0.7 * TAU, mode: "add", gain: g * 0.45 });
  }
};
const drawColumn = (p: Pen, col: string) => {
  const g = p.g, W = 128, H = 512;
  const gx = g.createLinearGradient(0, 0, W, 0);
  gx.addColorStop(0, rgba(col, 0)); gx.addColorStop(0.3, rgba(col, 0.55)); gx.addColorStop(0.5, "rgba(255,255,250,1)"); gx.addColorStop(0.7, rgba(col, 0.55)); gx.addColorStop(1, rgba(col, 0));
  g.fillStyle = gx; g.fillRect(0, 0, W, H);
  g.globalCompositeOperation = "destination-in";
  const gy = g.createLinearGradient(0, 0, 0, H); gy.addColorStop(0, "rgba(0,0,0,0)"); gy.addColorStop(0.25, "rgba(0,0,0,1)"); gy.addColorStop(0.92, "rgba(0,0,0,1)"); gy.addColorStop(1, "rgba(0,0,0,0.4)");
  g.fillStyle = gy; g.fillRect(0, 0, W, H);
  g.globalCompositeOperation = "source-over";
};
/** rising pillar of light from base (Mahavira's nirvana): grows to `height` over `rise` s from t0, motes drift up */
export const lightColumn = (out: Stage, base: V3, height: number, width: number, t: number, o: { t0?: number; rise?: number; col?: string; gain?: number; motes?: number; fade?: number } = {}) => {
  const t0 = o.t0 ?? 0, u = (t - t0) / (o.rise ?? 1.6);
  if (u < 0) return;
  const k = easeOut(u), fade = o.fade === undefined ? 1 : 1 - smooth((t - o.fade) / 0.8);
  if (fade <= 0.01) return;
  const col = o.col ?? "#ffe9a8", H = Math.max(0.5, height * k);
  push(out, { key: `column|${col}`, cw: 128, ch: 512, draw: (pp) => drawColumn(pp, col), x: base[0], y: base[1] + H / 2, z: base[2], w: width, h: H, mode: "add", gain: (o.gain ?? 2.2) * fade, yawOnly: true });
  aura(out, [base[0], base[1] + width * 0.3, base[2]], width * 3, t, { col, gain: 1.4 * fade, rays: 0 });
  const n = o.motes ?? 14;
  for (let i = 0; i < n; i++) {
    const ph = ((t - t0) * 0.25 + hash(i, 3)) % 1, y = base[1] + ph * H, x = base[0] + (hash(i, 4) - 0.5) * width * 0.9;
    sparkle(out, [x, y, base[2] + (hash(i, 5) - 0.5) * width * 0.6], width * 0.22, t, { seed: i, col: "#fff6d0", gain: 2.5 * fade, hz: 0.9 });
  }
};
export type RaysOpts = { col?: string; n?: number; gain?: number; spin?: number; core?: boolean; t0?: number; rise?: number; seed?: number };
/** radial god rays from a bright point (size = diameter of the ray fan, m) + a hot core; depth-tested, so walls in
 *  front cut the fan and the light reads as streaming through the opening */
export const godRays = (out: Stage, p: V3, size: number, t: number, o: RaysOpts = {}) => {
  const k = o.t0 === undefined ? 1 : smooth((t - o.t0) / (o.rise ?? 0.6));
  if (k <= 0.01) return;
  const col = o.col ?? "#ffe6b0", n = o.n ?? 22, sp = o.spin ?? 0.012, g = (o.gain ?? 1.8) * k, v = (o.seed ?? 0) % 3;
  push(out, { key: `rays|${n}|${col}|${v}`, cw: 512, ch: 512, draw: (pp) => drawRays(pp, n, col, v), x: p[0], y: p[1], z: p[2], w: size * k, h: size * k, rot: t * sp * TAU, mode: "add", gain: g });
  push(out, { key: `rays|${n + 9}|${col}|${v + 1}`, cw: 512, ch: 512, draw: (pp) => drawRays(pp, n + 9, col, v + 1), x: p[0], y: p[1], z: p[2], w: size * 0.75 * k, h: size * 0.75 * k, rot: -t * sp * 1.4 * TAU, mode: "add", gain: g * 0.6 });
  if (o.core !== false) push(out, { key: `halo|#fff3d6`, cw: 256, ch: 256, draw: (pp) => drawHalo(pp, "#fff3d6"), x: p[0], y: p[1], z: p[2], w: size * 0.32 * k, h: size * 0.32 * k, mode: "add", gain: 4 * k });
};
const drawBeam = (p: Pen, col: string) => {
  const g = p.g, W = 128, H = 512;
  const gx = g.createLinearGradient(0, 0, W, 0);
  gx.addColorStop(0, rgba(col, 0)); gx.addColorStop(0.5, rgba(col, 1)); gx.addColorStop(1, rgba(col, 0));
  g.fillStyle = gx; g.beginPath(); g.moveTo(W * 0.42, 0); g.lineTo(W * 0.58, 0); g.lineTo(W, H); g.lineTo(0, H); g.closePath(); g.fill();
  g.globalCompositeOperation = "destination-in";
  const gy = g.createLinearGradient(0, 0, 0, H); gy.addColorStop(0, "rgba(0,0,0,1)"); gy.addColorStop(1, "rgba(0,0,0,0)");
  g.fillStyle = gy; g.fillRect(0, 0, W, H);
  g.globalCompositeOperation = "source-over";
};
/** in-plane rotation + length of a camera-facing card that should run from a to b on screen */
const screenSpan = (a: V3, b: V3, cam: CamInfo) => {
  const mx = (a[0] + b[0]) / 2, my = (a[1] + b[1]) / 2, mz = (a[2] + b[2]) / 2;
  let fx = mx - cam.pos.x, fy = my - cam.pos.y, fz = mz - cam.pos.z; const fl = Math.hypot(fx, fy, fz) || 1; fx /= fl; fy /= fl; fz /= fl;
  const rx = cam.right.x, ry = cam.right.y, rz = cam.right.z;
  const ux = ry * fz - rz * fy, uy = rz * fx - rx * fz, uz = rx * fy - ry * fx; // up = right x fwd
  const dx0 = b[0] - a[0], dy0 = b[1] - a[1], dz0 = b[2] - a[2];
  const dx = dx0 * rx + dy0 * ry + dz0 * rz, dy = dx0 * ux + dy0 * uy + dz0 * uz;
  return { mid: [mx, my, mz] as V3, rot: Math.atan2(dx, -dy), len: Math.hypot(dx, dy) };
};
/** a long tapered shaft of light from `from` (narrow end) to `to` (wide end), camera-facing, additive */
export const beam = (out: Stage, from: V3, to: V3, width: number, t: number, cam: CamInfo, o: { col?: string; gain?: number; t0?: number; rise?: number } = {}) => {
  const k = o.t0 === undefined ? 1 : smooth((t - o.t0) / (o.rise ?? 0.6));
  if (k <= 0.01) return;
  const col = o.col ?? "#ffe6b0", s = screenSpan(from, to, cam);
  push(out, { key: `beam|${col}`, cw: 128, ch: 512, draw: (pp) => drawBeam(pp, col), x: s.mid[0], y: s.mid[1], z: s.mid[2], w: width, h: s.len, rot: s.rot, mode: "add", gain: (o.gain ?? 1.2) * k });
};

// ======================================================================================================
// CHAKRA
// ======================================================================================================
const INKC = "#241726";
const drawChakra = (p: Pen) => {
  const g = p.g, C = 256, R = 230;
  g.lineJoin = "round";
  // serrated outer teeth
  g.beginPath();
  const T = 24;
  for (let i = 0; i < T; i++) {
    const a0 = (i / T) * TAU, a1 = ((i + 0.55) / T) * TAU, a2 = ((i + 1) / T) * TAU;
    g.lineTo(C + Math.cos(a0) * R * 0.82, C + Math.sin(a0) * R * 0.82);
    g.lineTo(C + Math.cos(a1) * R, C + Math.sin(a1) * R);
    g.lineTo(C + Math.cos(a2) * R * 0.82, C + Math.sin(a2) * R * 0.82);
  }
  g.closePath(); g.fillStyle = "#ffd25a"; g.fill(); g.lineWidth = 10; g.strokeStyle = INKC; g.stroke();
  const ring = (r0: number, col: string, w = 8) => { g.beginPath(); g.arc(C, C, r0, 0, TAU); g.fillStyle = col; g.fill(); g.lineWidth = w; g.strokeStyle = INKC; g.stroke(); };
  ring(R * 0.8, "#f0a830"); ring(R * 0.66, "#fff0b0", 7);
  // spokes
  for (let i = 0; i < 8; i++) {
    const a = (i / 8) * TAU;
    g.beginPath(); g.moveTo(C + Math.cos(a - 0.09) * R * 0.2, C + Math.sin(a - 0.09) * R * 0.2); g.lineTo(C + Math.cos(a) * R * 0.66, C + Math.sin(a) * R * 0.66);
    g.lineTo(C + Math.cos(a + 0.09) * R * 0.2, C + Math.sin(a + 0.09) * R * 0.2); g.closePath(); g.fillStyle = "#e88a22"; g.fill(); g.lineWidth = 6; g.strokeStyle = INKC; g.stroke();
  }
  ring(R * 0.22, "#ffd25a", 7); ring(R * 0.09, "#e8452a", 6);
  g.fillStyle = "rgba(255,255,255,0.55)"; g.beginPath(); g.ellipse(C - R * 0.4, C - R * 0.45, R * 0.18, R * 0.07, -0.7, 0, TAU); g.fill();
};
const drawArcs = (p: Pen) => {
  const g = p.g, C = 256;
  g.lineCap = "round";
  for (let i = 0; i < 4; i++) {
    const a = (i / 4) * TAU;
    for (let k = 0; k < 6; k++) { g.strokeStyle = `rgba(255,230,150,${(0.5 * (1 - k / 6)).toFixed(3)})`; g.lineWidth = 14 - k * 2; g.beginPath(); g.arc(C, C, 238, a - 0.08 * k - 0.05, a - 0.08 * (k + 1)); g.stroke(); }
  }
};
/** spinning Sudarshana chakra at p (size = diameter, m), spin rev/s (positive = clockwise on screen) */
export const chakra = (out: Stage, p: V3, size: number, t: number, o: { spin?: number; gain?: number; glow?: boolean; light?: boolean } = {}) => {
  const rot = -t * (o.spin ?? 2.2) * TAU;
  if (o.glow !== false) push(out, { key: "halo|#ffc84a", cw: 256, ch: 256, draw: (pp) => drawHalo(pp, "#ffc84a"), x: p[0], y: p[1], z: p[2], w: size * 2.2, h: size * 2.2, mode: "add", gain: o.gain ?? 1.8 });
  push(out, { key: "chakra", cw: 512, ch: 512, draw: drawChakra, x: p[0], y: p[1], z: p[2], w: size, h: size, rot, mode: "cut" });
  push(out, { key: "chakraArcs", cw: 512, ch: 512, draw: drawArcs, x: p[0], y: p[1], z: p[2], w: size * 1.08, h: size * 1.08, rot, mode: "add", gain: 1.6 });
  if (o.light !== false) out.glows.push({ p, col: [1.6, 1.2, 0.4], r: size * 4 });
};

// ======================================================================================================
// COINS
// ======================================================================================================
const drawCoin = (p: Pen, k: number) => {
  const g = p.g, C = 64, ry = Math.max(0.12, Math.abs(Math.cos((k / 8) * Math.PI))) * 46, back = k >= 4;
  g.lineJoin = "round";
  if (ry < 14) { // edge-on: a thick rim
    g.fillStyle = "#e0a030"; g.beginPath(); g.ellipse(C, C, 48, Math.max(7, ry), 0, 0, TAU); g.fill(); g.lineWidth = 6; g.strokeStyle = INKC; g.stroke();
    return;
  }
  g.fillStyle = "#c98a22"; g.beginPath(); g.ellipse(C, C + 5, 48, ry, 0, 0, TAU); g.fill(); // thickness
  g.fillStyle = back ? "#f2c04a" : "#ffd65a"; g.beginPath(); g.ellipse(C, C, 48, ry, 0, 0, TAU); g.fill();
  g.lineWidth = 6; g.strokeStyle = INKC; g.stroke();
  g.lineWidth = 3; g.strokeStyle = "#c98a22"; g.beginPath(); g.ellipse(C, C, 36, ry * 0.75, 0, 0, TAU); g.stroke();
  g.fillStyle = "#e0a030"; g.beginPath(); g.ellipse(C, C, 12, ry * 0.25, 0, 0, TAU); g.fill(); // embossed mark
  g.fillStyle = "rgba(255,255,240,0.8)"; g.beginPath(); g.ellipse(C - 20, C - ry * 0.45, 9, ry * 0.12, -0.4, 0, TAU); g.fill();
};
export type CoinOpts = { t0: number; t1?: number; rate?: number; spread?: number; up?: number; ground?: number; size?: number; seed?: number; grav?: number; life?: number; glints?: boolean };
/** gold coins emitted from src between t0..t1 at rate/s, tumbling and falling (gravity grav m/s^2) to `ground` y */
export const coins = (out: Stage, src: V3, t: number, o: CoinOpts) => {
  const rate = o.rate ?? 18, t1 = o.t1 ?? o.t0 + 1.5, seed = o.seed ?? 0, g = o.grav ?? 7, sp = o.spread ?? 0.8, size = o.size ?? 0.16;
  const ground = o.ground ?? -1e9, life = o.life ?? 2.2;
  const i0 = Math.max(0, Math.floor((t - life - o.t0) * rate)), i1 = Math.floor((Math.min(t, t1) - o.t0) * rate);
  for (let i = i0; i <= i1; i++) {
    const ti = o.t0 + (i + hash(i, seed) * 0.8) / rate, a = t - ti;
    if (a < 0 || a > life || ti > t1) continue;
    const vx = (hash(i, seed + 1) * 2 - 1) * sp, vz = (hash(i, seed + 2) * 2 - 1) * sp, vy = (o.up ?? 0.6) * (0.5 + hash(i, seed + 3));
    let y = src[1] + vy * a - 0.5 * g * a * a;
    const landed = y < ground;
    if (landed) y = ground;
    const ta = landed ? (vy + Math.sqrt(vy * vy + 2 * g * (src[1] - ground))) / g : a; // time of landing
    const x = src[0] + vx * Math.min(a, ta), z = src[2] + vz * Math.min(a, ta);
    if (landed) {
      push(out, { key: "coin|0", cw: 128, ch: 128, draw: (pp) => drawCoin(pp, 0), x, y: ground + 0.012, z, w: size, h: size, flat: true, rot: hash(i, 9) * TAU });
      continue;
    }
    const flip = Math.floor(((a * (5 + 4 * hash(i, seed + 4)) + hash(i, seed + 5)) % 1) * 8);
    push(out, { key: `coin|${flip}`, cw: 128, ch: 128, draw: (pp) => drawCoin(pp, flip), x, y, z, w: size, h: size, rot: (hash(i, seed + 6) - 0.5) * 0.8 });
    if (o.glints !== false && hash(i, seed + 7) < 0.3) sparkle(out, [x, y + size * 0.2, z], size * 1.6, t, { seed: i, hz: 2.2, gain: 3 });
  }
};

// ======================================================================================================
// WATER POUR
// ======================================================================================================
const drawStream = (p: Pen, k: number, fill: number, drain: number) => {
  const g = p.g, W = 128, H = 512, top = 18 + drain * (H - 40), bot = 24 + fill * (H - 48);
  if (bot <= top) return;
  const x = (y: number) => W / 2 + Math.sin((y / H) * Math.PI) * 6;
  const wdt = (y: number) => 13 - 5 * (y / H);
  g.beginPath();
  for (let y = top; y <= bot; y += 8) g.lineTo(x(y) - wdt(y), y);
  for (let y = bot; y >= top; y -= 8) g.lineTo(x(y) + wdt(y), y);
  g.closePath(); g.fillStyle = "rgba(170,222,255,0.92)"; g.fill();
  g.lineWidth = 3; g.strokeStyle = "rgba(70,150,215,0.8)"; g.stroke();
  // moving ripple highlights
  g.strokeStyle = "rgba(255,255,255,0.9)"; g.lineWidth = 3; g.lineCap = "round";
  for (let y0 = top + ((k * 10) % 40); y0 < bot - 10; y0 += 40) { g.beginPath(); g.moveTo(x(y0) - 3, y0); g.lineTo(x(y0 + 18) - 4, y0 + 18); g.stroke(); }
  if (fill >= 1 && drain <= 0) { // droplets at the bottom
    const r = rnd(k * 3 + 1);
    for (let i = 0; i < 5; i++) { g.fillStyle = "rgba(190,232,255,0.95)"; g.beginPath(); g.arc(W / 2 + (r() - 0.5) * 60, bot - 6 - r() * 30, 3 + r() * 3, 0, TAU); g.fill(); }
  }
};
/** stream of water from a spout `from` to `to` (hands, a pot) between t0 and t1, camera-facing ribbon + splash */
export const waterPour = (out: Stage, from: V3, to: V3, t: number, cam: CamInfo, o: { t0?: number; t1?: number; width?: number; splash?: boolean } = {}) => {
  const t0 = o.t0 ?? -1e9, t1 = o.t1 ?? 1e9;
  if (t < t0 || t > t1 + 0.25) return;
  const fill = Math.min(1, Math.ceil(clamp01((t - t0) / 0.2) * 6) / 6), drain = Math.min(1, Math.ceil(clamp01((t - t1) / 0.25) * 6) / 6);
  const k = step(t, 20) % 8, s = screenSpan(from, to, cam), w = (o.width ?? 0.05) * 128 / 26;
  push(out, { key: `stream|${k}|${fill}|${drain}`, cw: 128, ch: 512, draw: (pp) => drawStream(pp, k, fill, drain), x: s.mid[0], y: s.mid[1], z: s.mid[2], w, h: s.len * 512 / 470, rot: s.rot, mode: "soft" });
  if (o.splash !== false && fill >= 1 && drain <= 0) {
    const ks = step(t, 15) % 4, sz = (o.width ?? 0.05) * 5;
    push(out, { key: `splashS|${ks}`, cw: 256, ch: 128, draw: (pp) => drawSplashSmall(pp, ks), x: to[0], y: to[1] + sz * 0.18, z: to[2], w: sz, h: sz * 0.5, mode: "soft" });
  }
};
const drawSplashSmall = (p: Pen, k: number) => {
  const g = p.g, r = rnd(k * 5 + 2);
  g.fillStyle = "rgba(200,238,255,0.95)"; g.strokeStyle = "rgba(70,150,215,0.85)"; g.lineWidth = 3;
  g.beginPath(); g.moveTo(40, 120);
  for (let i = 0; i <= 8; i++) { const x = 40 + i * 22, y = 120 - (i % 2 ? 40 + r() * 30 : 12); g.lineTo(x, y); }
  g.lineTo(216, 120); g.closePath(); g.fill(); g.stroke();
  for (let i = 0; i < 6; i++) { g.beginPath(); g.arc(30 + r() * 196, 30 + r() * 50, 4 + r() * 4, 0, TAU); g.fill(); g.stroke(); }
};
