// LANE effects for shots 4-6 (owner STAGING-TEA): the green shutter pairs that clap shut on Phalke's footfalls, a door
// that swings shut, a curtain drawn across a window, and the dancer's picture bubbles (gold, a wedding garland).
// Shutter leaves and the door are real hinged cards on the side walls (Place.yaw: they swing about their hinge through
// the lane, so the slam reads from the lane camera); the curtain is a flat card on the wall; bubbles are fx cards.
import type { Stage, CamInfo, Place } from "../cast";
import { SU } from "../cast";
import type { V3 } from "../sets/types";
import type { Pen } from "../toon";
import { INK } from "../toonbase";
import { PROP_CARDS } from "../props";
import { FPS } from "../timing";
import { special } from "./kit";
import { card } from "./shotkit";
import { impact } from "../fx2";

const W_LANE = 1.9;
const clamp01 = (v: number) => Math.max(0, Math.min(1, v));
const qz = (v: number, n: number) => Math.round(v * n) / n;
/** the swing 0 (folded back on the wall) .. 1 (shut) of a leaf that slams at frame fc: accelerates in over 6 f, rebounds twice */
export const slamU = (f: number, fc: number) => {
  if (f < fc - 6) return 0;
  if (f < fc) { const a = (f - (fc - 6)) / 6; return a * a; }
  const d = f - fc;
  return d > 10 ? 1 : 1 - 0.16 * Math.abs(Math.sin((Math.PI * d) / 3.5)) * Math.exp(-d / 3);
};

// ---------------- drawings ----------------
const GREEN = "#3f7d55", GREEN_DK = "#2c5c3e", GREEN_LT = "#5c9a6e";
const drawLeaf = (p: Pen, wU: number, hU: number, col: string, dk: string, lt: string, slats: boolean) => {
  const g = p.g, m = 8;
  g.fillStyle = INK; g.fillRect(0, 0, wU, hU);
  g.fillStyle = col; g.fillRect(m, m, wU - 2 * m, hU - 2 * m);
  if (slats) {
    // louvres: a dark line and a light lip every 26 u, a centre rail
    for (let y = m + 22; y < hU - m - 10; y += 26) { g.fillStyle = dk; g.fillRect(m + 14, y, wU - 2 * m - 28, 7); g.fillStyle = lt; g.fillRect(m + 14, y + 7, wU - 2 * m - 28, 4); }
    g.fillStyle = INK; g.fillRect(m, hU * 0.5 - 5, wU - 2 * m, 10);
  } else {
    // a plank door: three boards and two battens
    g.fillStyle = dk; for (const x of [wU / 3, (2 * wU) / 3]) g.fillRect(x - 3, m, 6, hU - 2 * m);
    g.fillStyle = INK; for (const y of [hU * 0.2, hU * 0.75]) g.fillRect(m, y - 8, wU - 2 * m, 16);
    g.fillStyle = "#d9b64a"; g.beginPath(); g.arc(wU - 40, hU * 0.52, 12, 0, Math.PI * 2); g.fill();
  }
  g.strokeStyle = INK; g.lineWidth = 6; g.strokeRect(m + 10, m + 10, wU - 2 * m - 20, hU - 2 * m - 20);
};
const drawWindow = (p: Pen, wU: number, hU: number) => {
  const g = p.g;
  g.fillStyle = "#6b4a32"; g.fillRect(0, 0, wU, hU);
  g.fillStyle = INK; g.fillRect(10, 10, wU - 20, hU - 20);
  const gr = g.createRadialGradient(wU * 0.5, hU * 0.55, 10, wU * 0.5, hU * 0.55, hU * 0.6);
  gr.addColorStop(0, "#7a5638"); gr.addColorStop(1, "#2e2420");
  g.fillStyle = gr; g.fillRect(18, 18, wU - 36, hU - 36);
};
const drawCurtain = (p: Pen, wU: number, hU: number, u: number) => {
  const g = p.g, w = Math.max(30, wU * u);
  g.fillStyle = INK; g.fillRect(0, 0, wU, 16);
  g.fillStyle = INK; g.fillRect(0, 10, w + 8, hU - 10);
  g.fillStyle = "#c64b3c"; g.fillRect(6, 16, w - 4, hU - 30);
  g.fillStyle = "#9c3528"; for (let x = 6 + 26; x < w - 10; x += 44) g.fillRect(x, 16, 9, hU - 30);
  g.fillStyle = "#e6b34a"; g.fillRect(6, hU - 40, w - 4, 12);
};

// ---------------- the hinged leaves ----------------
type LeafKind = "shutter" | "door";
/** one hinged leaf on side wall s (-1 left, +1 right): hinge at (x, y0, zh), width w, height h; near = the leaf on the
 *  lens side of its window (closed it points away from us); u 0 folded back flat on the wall .. 0.5 out in the lane .. 1 shut */
const leaf = (out: Stage, cam: CamInfo, key: string, kind: LeafKind, s: -1 | 1, x: number, y0: number, zh: number, w: number, h: number, near: boolean, u: number) => {
  const a = Math.PI * clamp01(u), dx = -s * Math.sin(a), dz = (near ? 1 : -1) * Math.cos(a);
  const yaw = Math.atan2(-dz, dx), wU = Math.round(w / SU), hU = Math.round(h / SU);
  const door = kind === "door", ck = `lanefx|${kind}|${wU}x${hU}`;
  const pl: Place = special(cam, ck, [wU, hU, 0, hU], (p) => door ? drawLeaf(p, wU, hU, "#7a4e2e", "#5c3a22", "#9a6a3e", false) : drawLeaf(p, wU, hU, GREEN, GREEN_DK, GREEN_LT, true),
    x, y0, zh, 1, { yaw, shadow: false, headV: 2 });
  out.places.push(pl);
  return key;
};
/** a flat card on wall s facing into the lane (window opening, curtain), centred at z, bottom at y0 */
const wallCard = (out: Stage, cam: CamInfo, key: string, s: -1 | 1, x: number, y0: number, z: number, w: number, h: number, draw: (p: Pen, wU: number, hU: number) => void) => {
  const wU = Math.round(w / SU), hU = Math.round(h / SU);
  out.places.push(special(cam, key + `|${wU}x${hU}`, [wU, hU, wU / 2, hU], (p) => draw(p, wU, hU), x, y0, z, 1, { yaw: s < 0 ? Math.PI / 2 : -Math.PI / 2, shadow: false, headV: 2 }));
};
/** a window (or a shop front) on wall s: bottom y0, centre zc, w x h m */
export type Opening = { s: -1 | 1; y0: number; zc: number; w: number; h: number };
/** an upper window at a set POINT (its centre on the wall): 0.84 x 1.2 m */
export const windowAt = (pt: V3): Opening => ({ s: pt[0] < 0 ? -1 : 1, y0: pt[1] - 0.6, zc: pt[2], w: 0.84, h: 1.2 });
/** a ground-floor shop front over the set's dark doorway (centre zc): a full-height pair, 0.8 x 2.2 m */
export const shopAt = (s: -1 | 1, zc: number): Opening => ({ s, y0: 0, zc, w: 0.8, h: 2.2 });
/** a shutter pair over an opening slamming shut at frame fc (clap: impact lines) */
export const shutterPair = (out: Stage, cam: CamInfo, o: Opening, f: number, fc: number) => {
  const { s, y0, zc, w, h } = o, xw = s * W_LANE, u = slamU(f, fc);
  wallCard(out, cam, "lanefx|win", s, xw - s * 0.03, y0, zc, w, h, drawWindow);
  leaf(out, cam, "", "shutter", s, xw - s * 0.06, y0, zc + w / 2, w / 2 - 0.01, h, true, u);
  leaf(out, cam, "", "shutter", s, xw - s * 0.06, y0, zc - w / 2, w / 2 - 0.01, h, false, u);
  impact(out, [xw - s * 0.25, y0 + Math.min(h / 2, 0.9), zc + 0.1], 0.55, f / FPS, fc / FPS);
};
/** the door of a set doorway (zc = its centre; 0.8 x 2.2 m) swinging shut at frame fc */
export const doorShut = (out: Stage, cam: CamInfo, s: -1 | 1, zc: number, f: number, fc: number) => {
  const xw = s * W_LANE, u = slamU(f, fc);
  leaf(out, cam, "", "door", s, xw - s * 0.05, 0, zc + 0.4, 0.8, 2.2, true, 0.08 + 0.92 * u);
  impact(out, [xw - s * 0.3, 1.2, zc + 0.1], 0.7, f / FPS, fc / FPS);
};
/** a red curtain drawn across an upper window (centre zc, bottom y0) from frame f0 over dur frames */
export const curtainDraw = (out: Stage, cam: CamInfo, s: -1 | 1, y0: number, zc: number, f: number, f0: number, dur = 9) => {
  const e = clamp01((f - f0) / dur), u = qz(0.08 + 0.92 * e * e * (3 - 2 * e), 12), xw = s * W_LANE;
  // the wall card faces the lane; its left edge (from the lane) is the near side for the left wall, the far side for the right
  wallCard(out, cam, `lanefx|curtain|${u}`, s, xw - s * 0.05, y0, zc, 0.82, 1.32, (p, wU, hU) => drawCurtain(p, wU, hU, u));
};

// ---------------- the picture bubble ----------------
const drawBubble = (p: Pen, name: string, tail: number) => {
  const g = p.g, C = 256;
  g.save();
  g.fillStyle = "#fffaf0"; g.strokeStyle = INK; g.lineWidth = 13;
  g.beginPath(); g.ellipse(C, 208, 226, 178, 0, 0, Math.PI * 2); g.fill(); g.stroke();
  // three shrinking thought dots toward the speaker
  const tx = C + tail * 150;
  for (const [k, r] of [[0, 26], [1, 18], [2, 12]] as const) { const x = C + (tx - C) * (0.55 + 0.22 * k), y = 400 + 40 * k; g.beginPath(); g.arc(x, y, r, 0, Math.PI * 2); g.fill(); g.stroke(); }
  g.fillStyle = "#fffaf0"; g.beginPath(); g.ellipse(C, 208, 220, 172, 0, 0, Math.PI * 2); g.fill();
  // the picture: a 512 x 512 prop drawing scaled into the body
  const A = PROP_CARDS[name];
  if (A) { g.save(); g.beginPath(); g.ellipse(C, 208, 212, 164, 0, 0, Math.PI * 2); g.clip(); g.translate(C - 175, 208 - 175); g.scale(350 / 512, 350 / 512); A.draw(p, {}); g.restore(); }
  g.restore();
};
/** a picture bubble (PROP_CARDS picture, 512 x 512) at p: pops in at t0 (1.12 overshoot over 7 f), pops out at t1 */
export const propBubble = (out: Stage, p: V3, t: number, o: { name: string; t0: number; t1?: number; size?: number; tail?: number }) => {
  const a = (t - o.t0) * FPS, b = o.t1 === undefined ? -1 : (t - o.t1) * FPS;
  if (a < 0 || b > 5) return;
  const pop = a < 7 ? (a < 5 ? (a / 5) * 1.12 : 1.12 - 0.12 * ((a - 5) / 2)) : 1, gone = b > 0 ? 1 - b / 5 : 1;
  const k = Math.max(0.01, pop * gone), sz = (o.size ?? 0.6) * k, tail = o.tail ?? 0;
  card(out, `lanefx|bubble|${o.name}|${tail}`, (pp) => drawBubble(pp, o.name, tail), 512, 512, [p[0], p[1], p[2]], sz, sz);
};
