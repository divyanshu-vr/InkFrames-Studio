// VILLAGE LIFE (owner SETS-B): set-owned cards that keep the village alive every frame, drawn in the cast's card style
// (flat fills, plum ink thicker on the shadow side): white humped zebu (tail swish, chewing, ear flick, blinks) and
// the cartoon forge-smoke columns over the rooftops (3-tone puffs rising and drifting, lavender undersides). The smoke
// is a FALLBACK: when COINS registers the effect "forgeSmoke" (fx2.ts) the set plays that instead at the same points.
import * as THREE from "three";
import type { Pen } from "../toon";
import { INK } from "../toon";
import type { Stage, CamInfo, Place } from "../cast";
import { q, SU } from "../cast";
import { FPS } from "../timing";
import type { V3 } from "./types";

const TAU = Math.PI * 2;
const TMP = new THREE.Vector3();
const hash =(i: number, s = 0) => { const v = Math.sin(i * 127.1 + s * 311.7) * 43758.5453; return v - Math.floor(v); };
const fract = (x: number) => x - Math.floor(x);

// ======================================================================================================
// zebu (side view facing right, design 1000 x 760 units, hooves at y = 740)
// ======================================================================================================
export const ZEBU_CARD: [number, number, number, number] = [1000, 760, 500, 742];
const WHITE = "#ece7db", BELLY = "#d2cab8", HUMP = "#9c978c", MUZZLE = "#8a8580", HOOF = "#3a3436", HORN = "#5a5048";
type ZOpts = { tail: number; chew: number; ear: number; blink: number; head: number; light: number };
const shape = (p: Pen, pts: [number, number][], fill: string, w = 11) => p.poly(pts, fill, w);
const blobPts = (cx: number, cy: number, rx: number, ry: number, n = 28, wob = 0, seed = 0): [number, number][] =>
  Array.from({ length: n }, (_, i) => { const a = (i / n) * TAU, k = 1 + wob * Math.sin(a * 3 + seed); return [cx + Math.cos(a) * rx * k, cy + Math.sin(a) * ry * k]; });
/** draw one zebu pose */
export const drawZebu = (p: Pen, o: ZOpts) => {
  const g = p.g;
  g.lineJoin = "round"; g.lineCap = "round";
  const leg = (x: number, y0: number, dx: number) => {
    shape(p, [[x - 17, y0], [x + 17, y0], [x + 14 + dx, 712], [x - 14 + dx, 712]], WHITE, 10);
    shape(p, [[x - 16 + dx, 708], [x + 16 + dx, 708], [x + 18 + dx, 742], [x - 18 + dx, 742]], HOOF, 8);
  };
  // far legs (a touch darker), tail behind the rump
  g.save(); g.globalAlpha = 1;
  leg(300, 520, -6); leg(690, 520, 4);
  g.restore();
  const ta = -0.15 + 0.35 * o.tail;
  const tx = 190 + Math.sin(ta) * 260, ty = 320 + Math.cos(ta) * 260;
  g.strokeStyle = INK; g.lineWidth = 22; g.beginPath(); g.moveTo(196, 318); g.quadraticCurveTo(170, 460, tx, ty); g.stroke();
  g.strokeStyle = WHITE; g.lineWidth = 11; g.beginPath(); g.moveTo(196, 318); g.quadraticCurveTo(170, 460, tx, ty); g.stroke();
  shape(p, blobPts(tx, ty + 20, 18, 40, 16, 0.1, 2), "#2e2a2c", 8);
  // body
  const body: [number, number][] = [[200, 300], [300, 268], [470, 262], [600, 262], [700, 290], [760, 340], [770, 430], [740, 510], [640, 545], [440, 548], [300, 545], [215, 510], [180, 420]];
  shape(p, body, WHITE, 12);
  g.save(); p.path(body, true); g.clip();
  g.fillStyle = BELLY; g.beginPath(); g.ellipse(470, 600, 360, 120, 0, 0, TAU); g.fill();               // belly shade
  g.fillStyle = "rgba(255,255,255,0.35)"; g.beginPath(); g.ellipse(480, 255, 280, 40, 0, 0, TAU); g.fill(); // back light
  g.restore();
  // dewlap under the neck
  shape(p, [[700, 420], [790, 400], [800, 470], [760, 560], [700, 600], [660, 560]], WHITE, 10);
  // hump over the shoulders
  shape(p, [[600, 270], [612, 196], [652, 168], [700, 188], [716, 260], [690, 296]], HUMP, 11);
  // near legs
  leg(260, 500, 4); leg(650, 500, -4);
  // neck + head (bobs and chews)
  const hy = o.head * 10, hx = 0;
  shape(p, [[700, 300], [800, 270], [850, 300], [840, 380], [770, 420], [720, 400]], WHITE, 11);
  const head: [number, number][] = [[815 + hx, 260 + hy], [870 + hx, 248 + hy], [905 + hx, 290 + hy], [935 + hx, 400 + hy], [930 + hx, 448 + hy + o.chew * 6], [886 + hx, 462 + hy + o.chew * 6], [858 + hx, 400 + hy], [822 + hx, 320 + hy]];
  shape(p, head, WHITE, 11);
  shape(p, blobPts(912 + hx, 446 + hy + o.chew * 6, 30, 22, 18), MUZZLE, 9);                            // muzzle
  g.fillStyle = INK; g.beginPath(); g.arc(920 + hx, 440 + hy + o.chew * 6, 5, 0, TAU); g.fill();          // nostril
  // horns: short, curving up and back
  for (const dx of [0, 22]) shape(p, [[848 + dx + hx, 262 + hy], [866 + dx + hx, 256 + hy], [858 + dx + hx, 210 + hy], [838 + dx + hx, 196 + hy]], HORN, 8);
  // ear: droops sideways, flicks
  const ea = 0.35 + 0.35 * o.ear;
  shape(p, [[830 + hx, 286 + hy], [830 + hx - Math.cos(ea) * 70, 286 + hy + Math.sin(ea) * 70 - 14], [830 + hx - Math.cos(ea) * 88, 286 + hy + Math.sin(ea) * 88 + 8], [842 + hx, 306 + hy]], WHITE, 9);
  // eye (lid closes on blinks)
  const ey = 318 + hy;
  if (o.blink > 0.5) { g.strokeStyle = INK; g.lineWidth = 7; g.beginPath(); g.moveTo(866 + hx, ey); g.lineTo(890 + hx, ey + 2); g.stroke(); }
  else { g.fillStyle = INK; g.beginPath(); g.ellipse(878 + hx, ey, 9, 11, 0, 0, TAU); g.fill(); g.strokeStyle = INK; g.lineWidth = 6; g.beginPath(); g.moveTo(862 + hx, ey - 14); g.lineTo(894 + hx, ey - 10); g.stroke(); }
};
/** a zebu card on the ground at p (yaw-billboard), facing screen-right unless mirrored. i seeds its rhythm. */
export const zebu = (out: Stage, cam: CamInfo, p: V3, t: number, i: number, o: { mirror?: boolean; s?: number; still?: boolean } = {}) => {
  const k = (x: number, n: number) => Math.round(fract(x) * n) / n;
  const tail = o.still ? 0.5 : 0.5 + 0.5 * Math.sin(t * 2.1 + i * 1.7);
  const chew = o.still ? 0 : (Math.sin(t * 9 + i) > 0.3 ? 1 : 0);
  const ear = o.still ? 0 : (fract(t * 0.31 + hash(i, 3)) < 0.08 ? 1 : 0);
  const blink = fract(t * 0.27 + hash(i, 5)) < 0.04 ? 1 : 0;
  const head = o.still ? 0 : Math.sin(t * 0.8 + i) * 0.5;
  const zo: ZOpts = { tail: k(tail, 6), chew, ear, blink, head: Math.round(head * 4) / 4, light: 0 };
  const s = o.s ?? 1, d = Math.max(0.5, cam.pos.distanceTo(TMP.set(p[0], p[1] + 0.8, p[2])));
  const px = (ZEBU_CARD[1] * SU * s) / (0.73 * d) * 2560, kk = q(Math.min(2, Math.max(0.12, (px / ZEBU_CARD[1]) * 1.1)), 40);
  const key = `zebu|${zo.tail}|${zo.chew}|${zo.ear}|${zo.blink}|${zo.head}`;
  const pl: Place = { key, draw: (pen) => drawZebu(pen, zo), x: p[0], y: p[1], z: p[2], scale: s, mirror: !!o.mirror, card: ZEBU_CARD,
    size: [Math.ceil(ZEBU_CARD[0] * kk), Math.ceil(ZEBU_CARD[1] * kk), kk], headV: 2 };
  out.places.push(pl);
};

// ======================================================================================================
// forge smoke columns (fallback)
// ======================================================================================================
const SMOKE = { lit: "#f6f3ee", mid: "#d6d2da", low: "#aaa3bc", soot: "#8c8794" };
const drawPuff = (p: Pen, v: number, a: number, dark: boolean) => {
  const g = p.g, lobes: [number, number, number][] = [];
  for (let i = 0; i < 6; i++) lobes.push([128 + (hash(i, v) - 0.5) * 110, 138 + (hash(i, v + 9) - 0.5) * 54 - (i === 2 ? 26 : 0), 40 + hash(i, v + 4) * 30]);
  g.save(); g.globalAlpha = a;
  g.fillStyle = dark ? SMOKE.soot : SMOKE.low;
  g.beginPath(); for (const [x, y, r] of lobes) { g.moveTo(x + r, y + 6); g.arc(x, y + 6, r, 0, TAU); } g.fill();
  g.fillStyle = dark ? SMOKE.low : SMOKE.mid;
  g.beginPath(); for (const [x, y, r] of lobes) { g.moveTo(x - 4 + r * 0.86, y - 6); g.arc(x - 4, y - 6, r * 0.86, 0, TAU); } g.fill();
  g.fillStyle = dark ? SMOKE.mid : SMOKE.lit;
  g.beginPath(); for (const [x, y, r] of lobes) { g.moveTo(x - 10 + r * 0.6, y - 18); g.arc(x - 10, y - 18, r * 0.6, 0, TAU); } g.fill();
  g.restore();
};
/** one painted plume (256 x 1024): soft lobes rising from a narrow base, widening and bending downwind, fading at
 *  the top; ph (0..1) scrolls the lobes upward so the plume rolls; dark = fresh forge smoke (greyer base) */
const drawPlume = (p: Pen, ph: number, v: number, dark: boolean) => {
  const g = p.g, W = 256, H = 1024, n = 22;
  const cols = dark ? ["#8c8790", "#aea9b2", "#cfcad0"] : ["#aaa5b3", "#c9c5cf", "#e6e3e8"];
  g.filter = "blur(9px)";
  for (let pass = 0; pass < 3; pass++) {
    g.fillStyle = cols[pass];
    for (let i = -1; i < n; i++) {
      const s = (i + ph) / (n - 1), t = Math.min(1, Math.max(0, s));
      if (s < -0.02) continue;
      const y = H - 40 - t * (H - 120), r = (10 + 46 * Math.pow(t, 0.8)) * (0.85 + 0.3 * hash(i + Math.round(ph * 8), v));
      const x = W / 2 - 40 + t * t * 70 + Math.sin((i + ph) * 1.9 + v) * 12 * (0.3 + t);
      const a = Math.min(1, t / 0.06) * Math.pow(1 - t, 1.1) * (dark ? 0.62 : 0.5);
      g.globalAlpha = a;
      const dx = [6, 0, -7][pass], dy = [8, 0, -9][pass], k = [1, 0.86, 0.6][pass];
      g.beginPath(); g.arc(x + dx, y + dy, r * k, 0, TAU); g.fill();
      if (r > 30) { g.beginPath(); g.arc(x + dx + r * 0.55, y + dy + r * 0.2, r * k * 0.62, 0, TAU); g.fill(); g.beginPath(); g.arc(x + dx - r * 0.5, y + dy + r * 0.25, r * k * 0.55, 0, TAU); g.fill(); }
    }
  }
  g.globalAlpha = 1; g.filter = "none";
};
/** a forge-smoke plume rising from p (the chimney top): one camera-yawed soft card that rolls upward (pure function
 *  of t); h = plume height (m), w = width (m) */
export const smokePlume = (out: Stage, p: V3, t: number, seed: number, o: { h?: number; w?: number; rate?: number; dark?: boolean } = {}) => {
  const h = o.h ?? 10, w = o.w ?? 2.6, ph = Math.round(fract(t * (o.rate ?? 0.55) + hash(seed, 2)) * 8) / 8, v = seed % 3, dark = o.dark ?? true;
  out.fx.push({ key: `plume|${v}|${ph}|${dark ? 1 : 0}`, cw: 256, ch: 1024, draw: (pp) => drawPlume(pp, ph, v, dark), x: p[0], y: p[1] + h / 2 - 0.15, z: p[2], w, h, mode: "soft", yawOnly: true });
};
/** a cartoon smoke column rising from p: n puffs looping upward (pure function of t), drifting with the wind (wx, wz
 *  m/s at the top), growing and fading; h = column height (m), s = base puff size (m) */
export const smokeColumn = (out: Stage, p: V3, t: number, seed: number, o: { h?: number; s?: number; n?: number; wind?: [number, number]; rate?: number } = {}) => {
  const H = o.h ?? 9, s0 = o.s ?? 0.55, n = o.n ?? 9, [wx, wz] = o.wind ?? [0.9, -0.3], rate = o.rate ?? 0.16;
  for (let i = 0; i < n; i++) {
    const u = fract(t * rate + i / n + hash(seed, 1));
    const e = u * u * (3 - 2 * u) * 0.35 + u * 0.65;
    const y = p[1] + e * H, drift = Math.pow(u, 1.6) * H * 0.55;
    const sz = s0 * (1 + 2.6 * u) * (0.8 + 0.4 * hash(i + seed * 7, 2));
    const fade = Math.min(1, u / 0.07) * Math.pow(1 - u, 1.1);
    const aq = Math.max(1, Math.round(fade * 8)) / 8, v = Math.floor(hash(i, seed) * 4), dark = u < 0.18;
    out.fx.push({ key: `vsmoke|${v}|${aq}|${dark ? 1 : 0}`, cw: 256, ch: 256, draw: (pp) => drawPuff(pp, v, aq, dark),
      x: p[0] + drift * wx + Math.sin(t * 0.9 + i * 2.3 + seed) * 0.12 * (1 + 3 * u), y, z: p[2] + drift * wz, w: sz, h: sz, mode: "soft" });
  }
};
export const SMOKE_FPS = FPS;

// ======================================================================================================
// far field workers (set dressing seen at 25-150 m): reapers bending with sickles, women carrying sheaves on their
// heads. Cast-style flat cards (plum ink), 300 x 500 design units, feet at (150, 490).
// ======================================================================================================
export const WORKER_CARD: [number, number, number, number] = [300, 500, 150, 490];
const SKIN_V = ["#c99067", "#b97e58", "#d6a47a"], TURBAN = ["#cfa23a", "#e8e0cf", "#9e3a33", "#c8742e"], GHAGRA = ["#3a4a78", "#9e3a33", "#5a7a5a"];
export const drawWorker = (p: Pen, kind: "reap" | "carry", v: number, k: number) => {
  const g = p.g, skin = SKIN_V[v % 3];
  g.lineCap = "round"; g.lineJoin = "round";
  const limb = (pts: [number, number][], w = 15) => { g.strokeStyle = INK; g.lineWidth = w; g.beginPath(); pts.forEach(([x, y], i) => (i ? g.lineTo(x, y) : g.moveTo(x, y))); g.stroke(); };
  if (kind === "reap") {
    const sw = Math.sin(k * TAU) * 30;
    limb([[120, 330], [100, 410], [96, 488]]); limb([[175, 330], [190, 410], [200, 488]]);                         // legs
    p.poly([[95, 300], [205, 300], [215, 360], [85, 360]], "#ece6d8", 10);                                          // dhoti
    p.poly([[100, 310], [200, 300], [250, 220], [215, 190]], skin, 10);                                            // bent torso
    limb([[240, 215], [250 + sw * 0.4, 300], [235 + sw, 360]], 13);                                                 // arm with sickle
    g.strokeStyle = "#5a5a64"; g.lineWidth = 9; g.beginPath(); g.arc(225 + sw, 382, 26, -0.6, 2.4); g.stroke();
    p.ell(262, 186, 34, 32, skin, 10);                                                                               // head
    p.poly([[230, 172], [292, 160], [300, 182], [236, 196]], TURBAN[v % 4], 9);                                     // turban
  } else {
    const bob = Math.sin(k * TAU) * 6;
    p.poly([[95, 270], [205, 270], [228, 486], [72, 486]], GHAGRA[v % 3], 10);                                      // ghagra
    p.poly([[110, 180 + bob], [190, 180 + bob], [205, 280], [95, 280]], "#cfa23a", 10);                           // odhni / choli
    limb([[112, 200 + bob], [92, 120 + bob], [118, 70 + bob]], 13); limb([[188, 200 + bob], [210, 260], [196, 300]], 13);
    p.ell(150, 140 + bob, 36, 36, skin, 10);
    p.poly([[96, 96 + bob], [204, 96 + bob], [196, 40 + bob], [104, 40 + bob]], "#d8b25a", 10);                     // sheaves on the head
    g.strokeStyle = "#a8843c"; g.lineWidth = 5; for (let x = 110; x < 200; x += 14) { g.beginPath(); g.moveTo(x, 44 + bob); g.lineTo(x - 6, 20 + bob); g.stroke(); }
  }
};
/** one far worker card at p (yaw billboard), animated by t */
export const fieldWorker = (out: Stage, cam: CamInfo, p: V3, t: number, i: number, kind: "reap" | "carry", s = 1) => {
  const k = Math.round(fract(t * (kind === "reap" ? 0.7 : 1.1) + hash(i, 8)) * 6) / 6, v = i % 12;
  const d = Math.max(0.5, cam.pos.distanceTo(TMP.set(p[0], p[1] + 0.8, p[2])));
  const px = (WORKER_CARD[1] * SU * s) / (0.73 * d) * 2560, kk = q(Math.min(1, Math.max(0.12, (px / WORKER_CARD[1]) * 1.2)), 40);
  out.places.push({ key: `worker|${kind}|${v}|${k}`, draw: (pen) => drawWorker(pen, kind, v, k), x: p[0], y: p[1], z: p[2], scale: s, card: WORKER_CARD,
    size: [Math.ceil(WORKER_CARD[0] * kk), Math.ceil(WORKER_CARD[1] * kk), kk], headV: 2, mirror: i % 2 === 1 });
};
