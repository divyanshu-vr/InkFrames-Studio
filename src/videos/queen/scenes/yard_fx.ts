// YARD helpers (owner SCENE-YARD, staging round): the moustache-family picture bubble (shot 10, popped in 11), the
// father's walking stick planted at his side while both hands are busy (11 twirl), the floating moustache (13a), and
// the soft reflector light on the queen (13b). Small drawn cards only; no set, pose or prop contract changes.
import type { Stage, CamInfo } from "../cast";
import type { V3 } from "../sets/types";
import type { Pen } from "../toonbase";
import { INK } from "../toonbase";
import { FPS, smooth, easeOut, clamp01 } from "../timing";
import { inPlane } from "../fx_khichdi";
import { puffs, ting } from "../fx2";
import { propCard } from "../props";
import { special } from "./kit";

const TAU = Math.PI * 2;
/** the bubble: body (ellipse), a tail straight down at the speaker's head, the stacheFamily picture clipped inside */
const drawStacheBubble = (p: Pen) => {
  const g = p.g, C = 256;
  g.lineJoin = "round"; g.lineCap = "round";
  const body = () => { g.beginPath(); g.ellipse(C, 208, 226, 178, 0, 0, TAU); };
  g.beginPath(); g.moveTo(C - 46, 350); g.quadraticCurveTo(C - 6, 420, C, 498); g.quadraticCurveTo(C + 10, 420, C + 52, 344); g.closePath();
  g.fillStyle = "#fffaf0"; g.strokeStyle = INK; g.lineWidth = 13; g.stroke(); g.fill();
  body(); g.fillStyle = "#fffaf0"; g.fill(); g.lineWidth = 13; g.strokeStyle = INK; g.stroke();
  g.beginPath(); g.moveTo(C - 34, 352); g.lineTo(C + 40, 348); g.lineTo(C, 392); g.closePath(); g.fillStyle = "#fffaf0"; g.fill();
  g.save(); body(); g.clip();
  const fam = propCard("stacheFamily");
  g.translate(C, 212); g.scale(0.84, 0.84); g.translate(-256, -256);
  fam.draw(p);
  g.restore();
};
export type StacheBubbleOpts = { t0: number; tPop?: number; size?: number };
/** the picture bubble of the family's moustaches above the queen's throne: pops on at t0 (7 f overshoot), bursts at
 *  tPop (swells 3 f, then white puffs and a ting). p = its centre. Returns its scale 0..1. */
export const stacheBubble = (out: Stage, cam: CamInfo, p: V3, t: number, o: StacheBubbleOpts): number => {
  const a = (t - o.t0) / (7 / FPS);
  if (o.tPop !== undefined && t >= o.tPop) {
    puffs(out, p, 0.45 * (o.size ?? 0.8), t, o.tPop, { seed: 7, n: 7, dur: 0.6, lit: "#fffaf0", shade: "#d9d2c4" });
    ting(out, [p[0] + 0.12, p[1] + 0.1, p[2] + 0.05], 0.35, t, o.tPop, { seed: 3, dur: 0.4 });
  }
  if (a <= 0) return 0;
  let s = a >= 1 ? 1 : a < 0.6 ? 1.12 * easeOut(a / 0.6) : 1.12 - 0.12 * smooth((a - 0.6) / 0.4);
  if (o.tPop !== undefined) {
    const u = (t - (o.tPop - 3 / FPS)) / (3 / FPS);
    if (u >= 1) return 0;
    if (u > 0) s *= 1 + 0.14 * u;
  }
  const size = (o.size ?? 0.8) * s, q = inPlane(cam, p, 0, 0.012 * Math.sin(t * 2.4));
  out.fx.push({ key: "ybubble|stache", cw: 512, ch: 512, draw: drawStacheBubble, x: q[0], y: q[1], z: q[2], w: size, h: size, rot: 0.01 * Math.sin(t * 1.7), mode: "cut" });
  return Math.min(1, s);
};

/** the father's walking stick, planted on the floor at `p` and leaning (roll, rad) while his hands twirl / cross */
const drawStick = (p: Pen) => {
  const g = p.g;
  g.lineCap = "round"; g.lineJoin = "round";
  const path = () => { g.beginPath(); g.moveTo(40, 512); g.lineTo(40, 70); g.quadraticCurveTo(40, 22, 72, 22); g.quadraticCurveTo(100, 22, 100, 52); };
  path(); g.strokeStyle = INK; g.lineWidth = 26; g.stroke();
  path(); g.strokeStyle = "#5a3826"; g.lineWidth = 15; g.stroke();
  g.beginPath(); g.moveTo(36, 480); g.lineTo(36, 90); g.strokeStyle = "#86593c"; g.lineWidth = 4; g.stroke();
};
export const plantedStick = (out: Stage, cam: CamInfo, p: V3, roll = 0.08) => {
  out.places.push(special(cam, "ystick", [120, 530, 40, 512], drawStick, p[0], p[1], p[2], 0.9 / (490 * 0.00216), { roll, shadow: false }));
};

/** the moustache off the cook's lip: from `a` at t0 it drifts down like a feather (side-to-side sway, flutter) into the
 *  tin at `b` by t1 (then gone: the lid snaps). */
export const featherStache = (out: Stage, cam: CamInfo, t: number, t0: number, t1: number, a: V3, b: V3) => {
  if (t < t0 || t >= t1) return;
  const u = clamp01((t - t0) / (t1 - t0)), e = u * u * (3 - 2 * u) * 0.6 + u * 0.4;
  const sway = Math.sin(u * Math.PI * 2.2) * 0.09 * (1 - u * 0.7);
  const x = a[0] + (b[0] - a[0]) * e + sway, y = a[1] + (b[1] - a[1]) * e, z = a[2] + (b[2] - a[2]) * e;
  const c = propCard("looseStacheCard", { phase: Math.round(((t * 2.2) % 1) * 8) / 8 });
  out.places.push(special(cam, c.key, c.card, c.draw, x, y, z, c.s, { roll: 0.35 * Math.cos(u * Math.PI * 2.2), shadow: false }));
};

/** the reflector's soft light on a face (13b: the wife tilts the sheet) */
export const sheetLight = (out: Stage, p: V3, k: number) => {
  if (k <= 0.01) return;
  out.glows.push({ p: [p[0] + 0.15, p[1] + 0.05, p[2] + 0.5], col: [0.55 * k, 0.52 * k, 0.46 * k], r: 1.3 });
};
