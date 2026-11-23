// Camera grammar shared by the scene modules (scenes/*.ts own their camera keys, DOF and kicks; story.ts assembles
// them). Reference motion: smootherstep glides 18-40 f, every hold creeps (0.15-0.35 %/f, ~0.6 %/f on punch words),
// big reframes are cuts, impacts are 7-frame kicks that flip sign every frame.
import type { SetName, View, V3 } from "./sets/types";
import { SET_VIEWS } from "./sets/index";
import { glide, F } from "./timing";
export { F, glide };

export type Cam = { pos: V3; look: V3; fov: number; roll: number };
export type Shot = Partial<Cam> & { pos: V3; look: V3 };
/** sun: optional camera-relative sun override (deg) for the segment this key starts (cut keys only) */
export type Key = { f: number; dur?: number; cut?: boolean; s: (f: number) => Shot; sun?: { az?: number; el?: number } };
/** lens: cInf = blur-disc radius (px at 1080 wide) at infinity (CU 14-16, MS 10-12, wides 0); focus defaults to the look point */
export type Dof = { f: number; dur?: number; cInf: number; focus?: (f: number) => V3 };
/** impact kick: [story seconds, gain] */
export type Kick = [number, number];

/** push-in factor since f0: the subject grows ~rate per frame; `punch` raises it (8 f soft edges) for n frames */
export const pushK = (f: number, f0: number, rate: number, punch = 0, n = 35) => {
  const x = Math.max(0, f - f0);
  let s = rate * x;
  if (punch > rate) for (let i = 0; i < Math.min(x, n); i++) s += (punch - rate) * Math.max(0, Math.min(1, (i + 0.5) / 8, (n - i - 0.5) / 8));
  return Math.exp(-s);
};
/** dolly push: camera slides toward the look point by factor k */
export const dolly = (pos: V3, look: V3, k: number, rest: Partial<Cam> = {}): Shot =>
  ({ pos: [look[0] + (pos[0] - look[0]) * k, look[1] + (pos[1] - look[1]) * k, look[2] + (pos[2] - look[2]) * k], look, ...rest });
/** zoom push (camera stays put): tan(fov/2) shrinks by k */
export const zoom = (pos: V3, look: V3, fov: number, k: number, rest: Partial<Cam> = {}): Shot =>
  ({ pos, look, fov: (360 / Math.PI) * Math.atan(Math.tan((fov * Math.PI) / 360) * k), ...rest });
const V = (set: SetName, name: string) => {
  const v = SET_VIEWS[set][name] ?? SET_VIEWS[set].default;
  if (!v) throw new Error(`camkit: set ${set} has no view ${name}`);
  return v;
};
/** a set owner's VIEW, pushed in from frame f0 (rate < 0 pulls back) */
export const vp = (set: SetName, name: string, f0: number, rate = 0.0022, punch = 0, n = 35, over: Partial<Cam> = {}) => (f: number): Shot => {
  const v: View = V(set, name);
  return dolly(v.pos, v.look, pushK(f, f0, rate, punch, n), { fov: v.fov ?? 40, roll: v.roll ?? 0, ...over });
};
/** an inline framing (when a set view needs a different lens), pushed in from f0 */
export const vpv = (v: View, f0: number, rate = 0.0022, punch = 0, n = 35, over: Partial<Cam> = {}) => (f: number): Shot =>
  dolly(v.pos, v.look, pushK(f, f0, rate, punch, n), { fov: v.fov ?? 40, roll: v.roll ?? 0, ...over });
/** a roll on top of a framing (4-5 deg on emphasis) */
export const rolled = (s: (f: number) => Shot, roll: number) => (f: number): Shot => ({ ...s(f), roll });
/** smootherstep between two framings over [f0, f0 + dur] inside ONE key (for moves that must not reset the push) */
export const between = (a: (f: number) => Shot, b: (f: number) => Shot, f0: number, dur: number) => (f: number): Shot => {
  const k = glide((f - f0) / dur), A = a(f), B = b(f), L = (x: number, y: number) => x + (y - x) * k;
  return { pos: [L(A.pos[0], B.pos[0]), L(A.pos[1], B.pos[1]), L(A.pos[2], B.pos[2])], look: [L(A.look[0], B.look[0]), L(A.look[1], B.look[1]), L(A.look[2], B.look[2])],
    fov: L(A.fov ?? 40, B.fov ?? 40), roll: L(A.roll ?? 0, B.roll ?? 0) };
};
