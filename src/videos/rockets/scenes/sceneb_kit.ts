// SCENE-B's staging kit (owner SCENE-B; shots 7-13): framing helpers for placing people where the lens sees them,
// marching files, a camera that follows a rocket without ever turning its back on the scene, and the screen-space
// maths the battle and the explanation share. Pure functions of the frame (Remotion renders out of order).
import type { V3, View } from "../sets/types";
import type { Shot, ShotFn, Cam } from "../camkit";
import { ASPECT, full, mixLog, v3 } from "../camkit";
import { on } from "../sets/plain_kit";
import { FPS, clamp01, glide } from "../timing";
import type { Stage, CamInfo } from "../cast";
import { SU, light2D, newStage } from "../cast";
import { act, special, cardEyeWorld } from "./kit";
import type { Put } from "./kit";
import { drawHat } from "../toon";
import { staffCard } from "../props";
import type { Act } from "./anim";

/** a point on the Pollilur plain's ground (SETS-PLAIN's terrain), dy above it */
export const G = (x: number, z: number, dy = 0): V3 => on(x, z, dy);

/** the ground point a view's lens sees at screen x `sx` (-1 = the left edge, 1 = the right edge) at a horizontal
 *  distance `d` (m) along its view direction: place a character exactly where the frame wants it */
export const atScreen = (v: View, sx: number, d: number, dy = 0): V3 => {
  const fx = v.look[0] - v.pos[0], fz = v.look[2] - v.pos[2], L = Math.hypot(fx, fz) || 1, ux = fx / L, uz = fz / L;
  const t = Math.tan(((v.fov ?? 40) * Math.PI) / 360) * ASPECT;
  return on(v.pos[0] + ux * d - uz * sx * d * t, v.pos[2] + uz * d + ux * sx * d * t, dy);
};
/** the same in any set with a flat floor at height y (no terrain) */
export const atScreenY = (v: View, sx: number, d: number, y: number): V3 => {
  const fx = v.look[0] - v.pos[0], fz = v.look[2] - v.pos[2], L = Math.hypot(fx, fz) || 1, ux = fx / L, uz = fz / L;
  const t = Math.tan(((v.fov ?? 40) * Math.PI) / 360) * ASPECT;
  return [v.pos[0] + ux * d - uz * sx * d * t, y, v.pos[2] + uz * d + ux * sx * d * t];
};
/** a view built from a lens point and an aim direction (toward `aim`), pitched so that eyes at height `eyeY` (world),
 *  `dist` m away horizontally, sit at `eyesAt` of the frame height from the top (0.38: eyes at 35-42 %, captions at
 *  70.5 %); the look point stays `aim`'s horizontal distance away */
export const aimEyes = (pos: V3, aim: V3, eyeY: number, eyesAt = 0.38, fov = 40, dist = 6): View => {
  const d = Math.hypot(aim[0] - pos[0], aim[2] - pos[2]) || 1;
  const want = (0.5 - eyesAt) * 2 * Math.tan((fov * Math.PI) / 360); // tan of the eyes' angle above the view axis
  const above = Math.atan2(eyeY - pos[1], dist), pitch = above - Math.atan(want);
  return { pos, look: [aim[0], pos[1] + Math.tan(pitch) * d, aim[2]], fov };
};

/** HAT POP (main, round 2b: "pop a hat off" on the blast): the wearer's hat leaves his head at t0 as its own card
 *  (toon.ts drawHat, drawn and lit like the cast), thrown with v0 (m/s) under gravity, spinning `halfTurns` half turns
 *  (signed: + = anticlockwise on screen; even = lands upright, odd = upside down) and slowing as it lands on the
 *  terrain, then rocking still. `from` = the wearer's Put AT t0 (his head is found from that card's eyes); draw the
 *  wearer with Act.hatOff from t0. Pure in t. */
const HAT_C = 95; // design units from the head centre up to the middle of a tricorn / round hat (dress.ts)
export const flyingHat = (out: Stage, cam: CamInfo, t: number, from: Put, t0: number, v0: V3, halfTurns: number) => {
  if (t < t0) return;
  const pl0 = act(newStage(), cam, t0, from), s = pl0.scale ?? 1, o = pl0.o, seed = pl0.seed ?? 1;
  if (!o) return;
  const eL = cardEyeWorld(cam, pl0, -1).c, eR = cardEyeWorld(cam, pl0, 1).c;
  const c0: V3 = [(eL[0] + eR[0]) / 2, (eL[1] + eR[1]) / 2 + (HAT_C + 8) * SU * s, (eL[2] + eR[2]) / 2];
  const rest = 0.1 * s, gr = 9.8;
  const P = (tt: number): V3 => [c0[0] + v0[0] * tt, c0[1] + v0[1] * tt - 0.5 * gr * tt * tt, c0[2] + v0[2] * tt];
  let tl = 3;
  for (let i = 1; i < 360; i++) { const tt = i / 120, q = P(tt); if (v0[1] < gr * tt && q[1] <= on(q[0], q[2])[1] + rest) { tl = tt; break; } }
  const dt = t - t0, q = P(Math.min(dt, tl)), R = halfTurns * Math.PI;
  if (dt >= tl) q[1] = on(q[0], q[2])[1] + rest;
  const roll = dt < tl ? R * (1 - (1 - dt / tl) ** 2) : R + 0.3 * Math.exp(-5 * (dt - tl)) * Math.sin(17 * (dt - tl));
  out.places.push(special(cam, `sbHat|${from.who.id}|${seed}`, [600, 600, 300, 300 - HAT_C], (p) => drawHat(p, o, 300, 300, 1, 0, light2D(cam, false), seed),
    q[0], q[1], q[2], s, { roll, headV: 2 }));
};

/** a file of marchers: the k-th man's feet at time t walking from a to b at `v` m/s, `gap` m apart (start at t0; held at
 *  the ends), plus his heading (for the card's profile / front choice) */
export const fileAt = (a: V3, b: V3, t: number, t0: number, v: number, k: number, gap = 1.3): { p: V3; dir: [number, number]; s: number } => {
  const L = Math.hypot(b[0] - a[0], b[2] - a[2]) || 1, ux = (b[0] - a[0]) / L, uz = (b[2] - a[2]) / L;
  const s = Math.max(-k * gap - 40, Math.min(L - k * gap, (t - t0) * v - k * gap));
  return { p: on(a[0] + ux * s, a[2] + uz * s), dir: [ux, uz], s };
};
/** a marcher on his card: profile (or front when he walks at the lens), the walk / march cycle from the distance walked;
 *  a rocket man carrying his staff (hold "rocketStaff") gets the shoulder carry and the ten-foot card (CAST staffCard) */
export const marcher = (out: Stage, cam: CamInfo, t: number, who: Put["who"], p: V3, dir: [number, number], s: number, a: Act = {}, o: Partial<Put> = {}) => {
  const tx = cam.pos.x - p[0], tz = cam.pos.z - p[2], tl = Math.hypot(tx, tz) || 1, c = (tx * dir[0] + tz * dir[1]) / tl;
  const side = c < 0.57, mirror = dir[0] * cam.right.x + dir[1] * cam.right.z < 0;
  const ph = ((s / 1.55) % 1 + 1) % 1, staff = a.hold === "rocketStaff";
  const pl = act(out, cam, t, { who, p, mirror: side ? mirror : false, idle: "extra", ...o,
    a: side ? { sideView: true, sideMode: "walk", phase: ph, expr: "neutral", ...(staff ? { sideArm: "shoulder" as const } : {}), ...a }
      : { mode: "march", phase: ph, expr: "neutral", ...(staff ? { pose: "shoulder" as const } : {}), ...a } });
  return staff ? staffCard(pl) : pl;
};

/** a camera that keeps a base framing and lets its AIM drift toward a moving point while `w(f)` (0..1) says so: the
 *  calm follow of a rocket (only part of the way, k), never swinging round to look behind (the weight fades the
 *  follow out before the object leaves the frame). base = the shot's own framing fn. */
export const aimFollow = (base: ShotFn, target: (f: number) => V3 | null, w: (f: number) => number, k = 0.4, lag = 5): ShotFn => (f: number): Shot => {
  const b = full(base(f));
  // a short FIR average of the target (an operator's lag), pure in f
  let n = 0, sx = 0, sy = 0, sz = 0;
  for (let i = 0; i < lag; i++) { const p = target(f - i); if (p) { const wt = lag - i; sx += p[0] * wt; sy += p[1] * wt; sz += p[2] * wt; n += wt; } }
  const kk = k * clamp01(w(f));
  if (!n || kk <= 1e-4) return b;
  const P: V3 = [sx / n, sy / n, sz / n];
  // turn the aim toward P by kk of the angle (the lens stays put)
  const d0 = v3.sub(b.look, b.pos), L = v3.len(d0), d1 = v3.mul(v3.norm(v3.sub(P, b.pos)), L);
  const dir = v3.slerp(v3.norm(d0), v3.norm(d1), kk);
  return { ...b, look: v3.add(b.pos, v3.mul(dir, L)) };
};

/** a smooth 0..1..0 window over frames [a, b] with `e`-frame glides at each end */
export const win = (f: number, a: number, b: number, e = 12) => glide((f - a) / e) * (1 - glide((f - (b - e)) / e));

/** a camera path through key framings (frame, view) with log-space glides between neighbours (each leg eases in and
 *  out); before the first / after the last key it holds that framing (the caller adds pushes on top). */
export const legs = (keys: readonly { f: number; v: View | ShotFn }[]): ShotFn => (f: number): Shot => {
  const at = (k: { v: View | ShotFn }) => full(typeof k.v === "function" ? k.v(f) : { ...k.v, fov: k.v.fov ?? 40 });
  if (f <= keys[0].f) return at(keys[0]);
  for (let i = 1; i < keys.length; i++) {
    if (f < keys[i].f) {
      const u = glide((f - keys[i - 1].f) / Math.max(1, keys[i].f - keys[i - 1].f));
      return mixLog(at(keys[i - 1]), at(keys[i]), u);
    }
  }
  return at(keys[keys.length - 1]);
};

/** story seconds of frame f */
export const T = (f: number) => f / FPS;
/** a view slid by (dx, dy, dz) metres (pos and look together) */
export const slide = (v: View, d: V3): View => ({ ...v, pos: [v.pos[0] + d[0], v.pos[1] + d[1], v.pos[2] + d[2]], look: [v.look[0] + d[0], v.look[1] + d[1], v.look[2] + d[2]] });
/** a view's lens moved toward (k < 1) or away from (k > 1) its look point */
export const scaleV = (v: View, k: number, over: Partial<View> = {}): View => ({ ...v, pos: [v.look[0] + (v.pos[0] - v.look[0]) * k, v.look[1] + (v.pos[1] - v.look[1]) * k, v.look[2] + (v.pos[2] - v.look[2]) * k], ...over });
export type { Cam };
