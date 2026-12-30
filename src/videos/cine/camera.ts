// THE CAMERA, by its film words. A shot is described the way a director says it: "close-up on the signalman, low angle, from
// his left front, 50 mm" -> shot({ on, size: "CU", el: -14, az: 35, mm: 50 }). A move is a shot whose numbers are functions
// of time, so everything combines: push-in = size shrinks, arc = az turns, crane = el or `from` rises, follow = `on` walks,
// pan / tilt = `from` stays and `on` travels, dolly zoom = size stays while mm changes, rack focus = `sharp` jumps.
// `edit` joins the shots: hard cut, or a bridge (the camera flies on to the next station in ~10 frames, both shots running).
// Pure numbers, no three.js: scripts/cine-check.mjs measures the same camera without rendering.
import type { Cam, V3 } from "./film";

type Num = number | ((t: number) => number);
type Pt = V3 | ((t: number) => V3);
/** height of the picture at the subject in metres. Our people are 1.65 m with a head of 0.6 m, so a close-up is wider than for a real actor */
export const SIZE = { ECU: 0.6, CU: 1.05, MCU: 1.4, MS: 1.8, MLS: 2.2, FS: 2.9, LS: 5.5, ELS: 14 } as const;
export type Setup = {
  /** the subject: a point in the world, or one that moves (follow shot) */
  on: Pt;
  /** shot size by name, or the height of the picture in metres at the subject */
  size?: keyof typeof SIZE | Num;
  /** where the camera stands round the subject: 0 = on +z of it, 90 = on +x (world degrees) */
  az?: Num;
  /** + = high angle (looks down), 0 = eye level, - = low angle (looks up) */
  el?: Num;
  /** instead of size/az/el: the camera stands exactly here (tripod, crane, rail level) */
  from?: Pt;
  /** lens: 24 wide and deep, 35 natural, 50 intimate, 85 portrait, 135 spy glass */
  mm?: Num;
  /** where the subject sits in the picture: x -1 left .. 1 right, y -1 bottom .. 1 top. Faces belong at y 0.2..0.5 (captions at -0.4) */
  at?: [Num, Num];
  /** dutch angle, degrees */
  roll?: Num;
  /** what is sharp, if not the subject (rack focus: a function that moves from one point to another) */
  sharp?: Pt;
  /** lens opening: 1.4 = the shallow look of the style, 4 = more in focus, 11 = all */
  stop?: Num;
  /** handheld unrest 0..1 (0.25 = breathing, 0.6 = documentary, 1 = running with it) */
  hand?: Num;
};
const n = (x: Num | undefined, t: number, d: number) => (x === undefined ? d : typeof x === "function" ? x(t) : x), p3 = (x: Pt, t: number): V3 => (typeof x === "function" ? x(t) : x);
const add = (a: V3, b: V3, k = 1): V3 => [a[0] + b[0] * k, a[1] + b[1] * k, a[2] + b[2] * k], sub = (a: V3, b: V3): V3 => add(a, b, -1), len = (a: V3) => Math.hypot(...a), unit = (a: V3): V3 => { const l = len(a) || 1; return [a[0] / l, a[1] / l, a[2] / l]; };
const cross = (a: V3, b: V3): V3 => [a[1] * b[2] - a[2] * b[1], a[2] * b[0] - a[0] * b[2], a[0] * b[1] - a[1] * b[0]], cl = (x: number) => Math.max(0, Math.min(1, x)), lp = (a: number, b: number, t: number) => a + (b - a) * t;
/** vertical field of view of a full-frame lens held upright */
export const fovOf = (mm: number) => (2 * Math.atan(18 / mm) * 180) / Math.PI;
const wob = (t: number, s: number) => { const h = (i: number) => { const x = Math.sin(i * 127.1 + s * 311.7) * 43758.5453; return (x - Math.floor(x)) * 2 - 1; }, i = Math.floor(t), f = t - i, q = f * f * f * (10 - 15 * f + 6 * f * f); return lp(h(i), h(i + 1), q); };

export const shot = (s: Setup) => (t: number): Cam => {
  const mm = n(s.mm, t, 35), fov = fovOf(mm), th = 18 / mm, on = p3(s.on, t), at = s.at ?? [0, 0.25], ax = n(at[0], t, 0), ay = n(at[1], t, 0.25); let pos: V3, d: number;
  if (s.from) { pos = p3(s.from, t); d = len(sub(on, pos)); }
  else { const h = typeof s.size === "string" ? SIZE[s.size] : n(s.size, t, 1.5), a = (n(s.az, t, 0) * Math.PI) / 180, e = (n(s.el, t, 0) * Math.PI) / 180; d = h / 2 / th; pos = add(on, [Math.sin(a) * Math.cos(e), Math.sin(e), Math.cos(a) * Math.cos(e)], d); }
  // turn the lens so that the subject lands on `at`
  const f = unit(sub(on, pos)), r = unit(cross(f, [0, 1, 0])), u = cross(r, f), hh = d * th, w = n(s.hand, t, 0), q = t / 30, look = add(add(on, r, -ax * hh * 0.5625 + w * hh * 0.045 * (wob(q * 1.3, 3) + 0.4 * wob(q * 3.7, 5))), u, -ay * hh + w * hh * 0.04 * (wob(q * 1.1, 7) + 0.4 * wob(q * 3.1, 9)));
  if (w) pos = add(add(pos, r, w * 0.02 * d * wob(q * 0.9, 11)), u, w * 0.016 * d * wob(q * 1.6, 13));
  const ff = unit(sub(look, pos)), fo = s.sharp ? p3(s.sharp, t) : on, dp = sub(fo, pos);
  return { pos, look, roll: n(s.roll, t, 0) + w * 0.7 * wob(q * 0.8, 17), fov, focus: Math.max(0.12, dp[0] * ff[0] + dp[1] * ff[1] + dp[2] * ff[2]), ap: (mm / 1000 / n(s.stop, t, 1.4)) * 0.75 };
};

// ---------------- time ----------------
export const ease = {
  lin: (x: number) => cl(x), smooth: (x: number) => { const t = cl(x); return t * t * t * (10 - 15 * t + 6 * t * t); },
  /** leaves fast, settles for a long time: a camera that arrives */
  out: (x: number) => 1 - (1 - cl(x)) ** 3, in: (x: number) => cl(x) ** 3,
  /** whip: stands, tears away, lands with a hair of overshoot */
  whip: (x: number) => { const t = cl(x), s = t * t * t * (10 - 15 * t + 6 * t * t); return s + 0.035 * Math.sin(Math.PI * cl((t - 0.72) / 0.28)) * (t > 0.72 ? 1 : 0); },
};
/** a number that goes from a to b during frames f0..f1 (then stays): size: go(0, 80, 1.6, 0.9) is a push-in */
export const go = (f0: number, f1: number, a: number, b: number, e: (x: number) => number = ease.smooth) => (t: number) => lp(a, b, e((t - f0) / (f1 - f0)));
/** the same for a point */
export const goPt = (f0: number, f1: number, a: Pt, b: Pt, e: (x: number) => number = ease.smooth) => (t: number): V3 => { const k = e((t - f0) / (f1 - f0)), A = p3(a, t), B = p3(b, t); return [lp(A[0], B[0], k), lp(A[1], B[1], k), lp(A[2], B[2], k)]; };
/** a blow that dies away: a train passing, a door, a blast. Add it to roll, or to `on` through shakePt */
export const shake = (f0: number, power: number, life = 18) => (t: number) => (t < f0 ? 0 : power * Math.exp(-(t - f0) / life) * wob((t - f0) * 0.9, 21));
export const shakePt = (p: Pt, f0: number, metres: number, life = 18): Pt => (t) => { const a = t < f0 ? 0 : metres * Math.exp(-(t - f0) / life), q = p3(p, t); return [q[0] + a * wob(t * 0.8, 31), q[1] + a * wob(t * 0.9, 33), q[2] + a * wob(t * 0.7, 35)]; };

/** f = first frame. cut (default) = hard cut; d = bridge: from f - d/2 to f + d/2 the camera flies from the running last shot
 *  into this one; over = metres the flight arches up; whip = the picture tears sideways instead of travelling gently */
export type Cut = { f: number; name: string; cam: (t: number) => Cam; d?: number; over?: number; whip?: boolean };
const mix = (a: Cam, b: Cam, k: number, over = 0): Cam => {
  // directions are blended as directions, so a pan keeps an even speed however far its two targets are
  const da = sub(a.look, a.pos), db = sub(b.look, b.pos), la = len(da), lb = len(db), ya = Math.atan2(da[0], da[2]), yb = Math.atan2(db[0], db[2]), pa = Math.asin(da[1] / la), pb = Math.asin(db[1] / lb), dy = ((((yb - ya) % 6.28318) + 9.42478) % 6.28318) - 3.14159, y = ya + dy * k, p = lp(pa, pb, k), L = lp(la, lb, k);
  const pos: V3 = [lp(a.pos[0], b.pos[0], k), lp(a.pos[1], b.pos[1], k) + over * 4 * k * (1 - k), lp(a.pos[2], b.pos[2], k)];
  return { pos, look: [pos[0] + Math.sin(y) * Math.cos(p) * L, pos[1] + Math.sin(p) * L, pos[2] + Math.cos(y) * Math.cos(p) * L], roll: lp(a.roll ?? 0, b.roll ?? 0, k), fov: Math.exp(lp(Math.log(a.fov), Math.log(b.fov), k)), focus: 1 / lp(1 / a.focus, 1 / b.focus, k), ap: lp(a.ap, b.ap, k) };
};
/** the edited camera: `at(frame)` gives the shot index and the camera for every moment inside that frame */
export const edit = (l: Cut[]) => ({
  list: l,
  at: (frame: number) => {
    let i = 0; l.forEach((c, k) => { if (frame >= c.f - (c.d ?? 0) / 2) i = k; });
    const c = l[i], p = l[i - 1]; if (!c.d || frame > c.f + c.d / 2) return { i, cam: c.cam };
    return { i: frame >= c.f ? i : i - 1, cam: (t: number) => { const k = (c.whip ? ease.whip : ease.smooth)((t - c.f + c.d! / 2) / c.d!); return mix(p.cam(t), c.cam(t), k, c.over); } };
  },
});
