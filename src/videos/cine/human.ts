// HUMAN MOTION. A score (where to go, where to look, what the hands do, how it feels) becomes a 3D skeleton at any moment.
// What makes it read as a person and not a puppet, all built in:
//   - feet are planted from a step plan and never slide; the body travels over them, rises and falls, sways to the
//     standing leg; pelvis and shoulders turn against each other, arms swing against the legs;
//   - nothing starts or stops at once: minimum-jerk timing, lean into a start, sit back into a stop, last foot closes;
//   - attention leads: eyes first, head 2-3 frames later, then chest, hips, and only then the feet step round;
//   - hands travel on arcs, slow in and out, no cartoon overshoot; breath, weight shift and small eye jumps never stop.
// Pure function of the frame. Body space: x = the actor's LEFT, y = up from the ground, z = forward, metres of an adult.
import * as THREE from "three";
import type { Expr, FaceFrom, Viseme } from "./toonbase";
import type { V3 } from "./film";

export type V2 = [number, number];
/** [frame it starts, new value, how many frames it takes] */
export type Key<T> = [f: number, v: T, d?: number];
const cl = (x: number, a = 0, b = 1) => Math.max(a, Math.min(b, x));
/** minimum jerk: how a hand or a head really moves between two rests */
export const mj = (x: number) => { const t = cl(x); return t * t * t * (10 - 15 * t + 6 * t * t); };
const lp = (a: number, b: number, t: number) => a + (b - a) * t;
const rad = (d: number) => (d * Math.PI) / 180, deg = (r: number) => (r * 180) / Math.PI;
const angLerp = (a: number, b: number, t: number) => a + (((((b - a) % 360) + 540) % 360) - 180) * t;
/** smooth noise -1..1, for everything that must never be perfectly still */
export const wob = (t: number, seed: number) => { const h = (i: number) => { const x = Math.sin(i * 127.1 + seed * 311.7) * 43758.5453; return (x - Math.floor(x)) * 2 - 1; }, i = Math.floor(t), f = t - i, s = f * f * (3 - 2 * f); return h(i) * (1 - s) + h(i + 1) * s; };
export const keyed = (keys: Key<number>[] | undefined, t: number, rest = 0): number => { let v = rest; (keys ?? []).forEach(([f, q, d = 10], i) => { v = i === 0 && f <= 0 ? q : lp(v, q, mj((t - f) / d)); }); return v; };

/** adult measures; Score.k scales them (a child of ten: 0.74) */
export const DIM = { hip: 0.733, thigh: 0.345, shin: 0.325, ankle: 0.06, spine: 0.36, neck: 0.018, shW: 0.15, upper: 0.255, fore: 0.235, hipW: 0.08 };
export type Posture = {
  /** degrees: forward lean, sideways lean, chest twist to the left */
  lean: number; side: number; twist: number;
  /** bent knees (m), 0..1 slumped chest and head forward, raised shoulders (m) */
  crouch: number; slump: number; shrug: number;
  /** 0 standing .. 1 seated on something 0.46 m high */
  sit: number;
  /** weight on the left (+1) or right (-1) leg */
  weight: number;
};
const REST: Posture = { lean: 0, side: 0, twist: 0, crouch: 0, slump: 0, shrug: 0, sit: 0, weight: 0 };
export type HandK = "relax" | "fist" | "point" | "open" | "hold" | "flat";
/** null = hangs and swings; V3 = a place in body space (moves with the chest), { b } = the same but moving (waving, sawing);
 *  function = anything, in world space (another person's hand, a rope) */
export type Goal = null | V3 | "knee" | "hip" | { b: (f: number) => V3 } | ((f: number, b: Bones) => V3);
/** world point, or a function (watch a moving train), or [yaw, pitch] relative to the body, degrees, + = left / up */
export type Look = V3 | [number, number] | ((f: number) => V3);
export type Score = {
  k?: number; seed?: number; at: V2; yaw: number;
  /** height of the floor it stands on */
  y?: number;
  /** walk (0.8 stroll, 1.25 walk, 1.7 hurry) or run (2.4 jog, 3.4 run) to a point or along several, m/s */
  move?: { f: number; to: V2 | V2[]; v: number }[];
  /** turn on the spot to a heading (0 = +z, 90 = +x) */
  turn?: Key<number>[];
  pose?: [f: number, v: Partial<Posture>, d?: number][];
  look?: Key<Look>[];
  L?: Key<Goal>[]; R?: Key<Goal>[];
  hands?: [f: number, side: "L" | "R", k: HandK][];
  face?: Key<Expr>[];
  /** 0 calm .. 1 out of breath */
  breath?: Key<number>[];
  /** small stresses of the talking hand: [frame, side] */
  beats?: [f: number, side: "L" | "R"][];
  vis?: (f: number) => Viseme | undefined;
  /** extra blinks */
  blink?: number[];
};
export type Bones = {
  k: number; root: V3; pelvis: V3; chest: V3; neck: V3; headUp: V3; sh: [V3, V3]; el: [V3, V3]; ha: [V3, V3]; hip: [V3, V3]; kn: [V3, V3]; an: [V3, V3]; toe: [V3, V3];
  /** foot pitch, + = toes up; headings in degrees */
  fp: [number, number]; yaw: number; chestYaw: number; headYaw: number; headPitch: number; headRoll: number; eye: [number, number];
  blink: number; expr: Expr; from?: FaceFrom; mix: number; vis?: Viseme; hand: [HandK, HandK]; vel: V3; puff: number; reach: [number, number];
};
export type Contact = { f: number; foot: 0 | 1; at: V2; v: number };
type Step = { a: number; b: number; p: V2; yaw: number; h: number; run: boolean; v: number };
type Leg = { f0: number; T: number; D: number; v: number; ta: number; tb: number; run: boolean; L: number; at: (s: number) => V2; yaw: (s: number) => number };

const dirOf = (yaw: number): V2 => [Math.sin(rad(yaw)), Math.cos(rad(yaw))];
const sAt = (m: Leg, f: number) => { const t = (f - m.f0) / 30, { v, ta, tb, T } = m; if (t <= 0) return 0; if (t >= T) return m.D; const up = (x: number, w: number) => v * (x / 2 - (w / (2 * Math.PI)) * Math.sin((Math.PI * x) / w)); return t < ta ? up(t, ta) : t > T - tb ? m.D - up(T - t, tb) : v * (t - ta / 2); };

export class Human {
  readonly k: number; private legs: Leg[] = []; private steps: [Step[], Step[]] = [[], []]; private yawEv: { f: number; d: number; yaw: number | Leg }[] = [];
  constructor(public s: Score) {
    const k = (this.k = s.k ?? 1); let p = s.at, yaw = s.yaw, first: 0 | 1 = 0;
    const stance = (c: V2, y: number, foot: 0 | 1, wide = 1): V2 => { const d = dirOf(y), o = (foot ? -1 : 1) * DIM.hipW * 1.15 * k * wide; return [c[0] + d[1] * o, c[1] - d[0] * o]; }; // left of the heading = (cos, -sin)
    for (const foot of [0, 1] as const) this.steps[foot].push({ a: -1e9, b: -1e9, p: stance(p, yaw, foot), yaw: yaw + (foot ? -9 : 9), h: 0, run: false, v: 0 });
    const ev = [...(s.move ?? []).map((m) => ({ f: m.f, m })), ...(s.turn ?? []).map((t) => ({ f: t[0], t }))].sort((a, b) => a.f - b.f);
    for (const e of ev) {
      if ("t" in e) {
        const [f, y, d = 14] = e.t, dy = angLerp(yaw, y, 1) - yaw; this.yawEv.push({ f, d, yaw: y });
        if (Math.abs(dy) > 24) { first = dy > 0 ? 0 : 1; const o = (1 - first) as 0 | 1; for (const [foot, a, b] of [[first, 0.12, 0.6], [o, 0.55, 1.05]] as const) this.steps[foot].push({ a: f + a * d, b: f + b * d, p: stance(p, y, foot), yaw: y + (foot ? -9 : 9), h: 0.045 * k, run: false, v: 0.4 }); }
        yaw = y; continue;
      }
      // the path, measured by its length
      const via = [p, ...(Array.isArray(e.m.to[0]) ? (e.m.to as V2[]) : [e.m.to as V2])], c = new THREE.CatmullRomCurve3(via.map((q) => new THREE.Vector3(q[0], 0, q[1])), false, "centripetal"), D = c.getLength(), run = e.m.v > 2.1;
      const at = (x: number): V2 => { const q = c.getPointAt(cl(x / D)); return [q.x, q.z]; }, hd = (x: number) => { const q = c.getTangentAt(cl(x / D, 0.001, 0.999)); return deg(Math.atan2(q.x, q.z)); };
      const ta = run ? 0.5 : 0.34, tb = run ? 0.55 : 0.42, v = Math.min(e.m.v, D / ((ta + tb) / 2)), n = Math.max(1, Math.round(D / ((run ? 0.40 + 0.19 * v : 0.32 + 0.27 * v) * Math.sqrt(k)))), L = D / n;
      const m: Leg = { f0: e.f, T: D / v + (ta + tb) / 2, D, v, ta, tb, run, L, at, yaw: hd }; this.legs.push(m); this.yawEv.push({ f: e.f - 4, d: 11, yaw: m });
      const when = (x: number) => { let a = m.f0, b = m.f0 + m.T * 30; for (let i = 0; i < 22; i++) { const q = (a + b) / 2; if (sAt(m, q) < x) a = q; else b = q; } return (a + b) / 2; };
      const dy = angLerp(yaw, hd(0), 1) - yaw; if (Math.abs(dy) > 30) first = dy > 0 ? 0 : 1; else first = (1 - first) as 0 | 1;
      for (let i = 1; i <= n + 1; i++) {
        const foot = (i % 2 ? first : 1 - first) as 0 | 1, x = Math.min(i, n) * L, bs = i > n ? D * 0.997 : i * L - (run ? Math.min(0.5 * L, 0.24 * k) : 0.5 * L), as = Math.max(0, run ? (i - 2) * L + 0.36 * k : bs - 0.78 * L), y = hd(x), h = run ? 0.13 + 0.03 * v : 0.05 + 0.02 * v;
        const prev = this.steps[foot][this.steps[foot].length - 1], a = Math.max(i === 1 ? m.f0 - 2 : when(as), prev.b + 1); this.steps[foot].push({ a, b: Math.max(a + 5, when(bs)), p: stance(at(x), y, foot, i > n || i === n ? 1 : run ? 0.45 : 0.8), yaw: y + (foot ? -1 : 1) * (run ? 3 : 7), h: h * k * (i > n ? 0.6 : 1), run, v });
      }
      p = at(D); yaw = hd(D);
    }
  }
  /** last frame of the k-th move: for timing the next action */
  arrives(i = this.legs.length - 1) { const m = this.legs[i]; return m ? m.f0 + m.T * 30 : 0; }
  /** every foot landing: the footstep track of the sound mix is made from this list */
  contacts(): Contact[] { return this.steps.flatMap((l, foot) => l.filter((q) => q.b > -1e8).map((q) => ({ f: q.b, foot: foot as 0 | 1, at: q.p, v: q.v }))).sort((a, b) => a.f - b.f); }
  private yawAt(t: number) { let y = this.s.yaw; for (const e of this.yawEv) if (t > e.f) y = angLerp(y, typeof e.yaw === "number" ? e.yaw : e.yaw.yaw(sAt(e.yaw, t)), mj((t - e.f) / e.d)); return y; }
  private ground(t: number): { p: V2; e: number; phi: number; run: boolean; m?: Leg; acc: number } {
    let p = this.s.at, e = 0, phi = 0, run = false, m0: Leg | undefined, acc = 0;
    for (const m of this.legs) if (t > m.f0) { const s = sAt(m, t), v = (sAt(m, t + 0.5) - sAt(m, t - 0.5)) * 30, v2 = (sAt(m, t + 3.5) - sAt(m, t + 2.5)) * 30; p = m.at(s); e = v / m.v; phi = s / m.L; run = m.run; m0 = m; acc = (v2 - v) * 10; }
    return { p, e, phi, run, m: m0, acc };
  }
  private foot(i: 0 | 1, t: number): { p: V2; y: number; pitch: number; yaw: number; sw: number } {
    const l = this.steps[i]; let j = l.length - 1; while (j > 0 && l[j].a > t) j--; const q = l[j];
    if (j === 0 || t >= q.b) { const g = t - q.b; return { p: q.p, y: 0, pitch: q.h && !q.run ? 16 * Math.max(0, 1 - g / 3.2) : 0, yaw: q.yaw, sw: -1 }; }
    const o = l[j - 1], x = (t - q.a) / (q.b - q.a), w = lp(x * x * (3 - 2 * x), mj(x), 0.35), lift = Math.sin(Math.PI * Math.pow(x, 0.8)), up = q.run ? 0.55 : 1;
    return { p: [lp(o.p[0], q.p[0], w), lp(o.p[1], q.p[1], w)], y: q.h * (q.run ? Math.sin(Math.PI * Math.pow(x, 0.62)) * 1.5 : lift), pitch: x < 0.45 ? -(q.run ? 78 : 46) * Math.sin(Math.PI * Math.min(1, x / 0.45 * 0.5 + 0.35)) * up : lp(-30 * up, 16, mj((x - 0.45) / 0.5)), yaw: angLerp(o.yaw, q.yaw, w), sw: x };
  }
  private footY(i: 0 | 1, t: number) { const f = this.foot(i, t); f.y += this.s.y ?? 0; return f; }
  private posture(t: number): Posture { const v = { ...REST }; (this.s.pose ?? []).forEach(([f, q, d = 14], i) => { const w = i === 0 && f <= 0 ? 1 : mj((t - f) / d); for (const k of Object.keys(q) as (keyof Posture)[]) v[k] = lp(v[k], q[k]!, w); }); return v; }

  /** the pose is asked for by the card, the props, the lamps and the other actors at the same moment: worked out once */
  private memo = new Map<number, Bones>();
  at(t: number): Bones { let b = this.memo.get(t); if (!b) { b = this.solve(t); if (this.memo.size > 400) this.memo.clear(); this.memo.set(t, b); } return b; }
  private solve(t: number): Bones {
    const { s, k } = this, sd = s.seed ?? 1, G = this.ground(t), P = this.posture(t), F = [this.footY(0, t), this.footY(1, t)] as const, e = cl(G.e), still = 1 - e, tt = t / 30;
    const yaw = this.yawAt(t), chestY0 = this.yawAt(t + 3), hd = dirOf(yaw), left: V2 = [hd[1], -hd[0]];
    const br = keyed(s.breath, t), rate = lp(0.24, 1.55, br), bw = Math.sin(tt * rate * 6.2832 + sd * 2), breath = bw * lp(0.35, 1, br);
    // forward distance between the feet drives pelvis, shoulders and arms
    const fwd = (i: 0 | 1, g = F[i]) => (g.p[0] - G.p[0]) * hd[0] + (g.p[1] - G.p[1]) * hd[1], ref = Math.max(0.2, (G.m?.L ?? 0.6) * 0.75), st = cl((fwd(0) - fwd(1)) / ref, -1.2, 1.2) * e, late = (() => { const a = this.foot(0, t - 1.6), b = this.foot(1, t - 1.6), g = this.ground(t - 1.6).p, q = (f: { p: V2 }) => (f.p[0] - g[0]) * hd[0] + (f.p[1] - g[1]) * hd[1]; return cl((q(a) - q(b)) / ref, -1.2, 1.2) * e; })();
    const sway = (F[0].sw >= 0 ? -1 : 0) * Math.sin(Math.PI * Math.max(0, F[0].sw)) + (F[1].sw >= 0 ? 1 : 0) * Math.sin(Math.PI * Math.max(0, F[1].sw));
    const lat = (G.run ? 0.01 : 0.024) * sway * k + still * (0.035 * P.weight + 0.010 * wob(tt / 2.7, sd)) * k, osc = Math.cos(6.2832 * G.phi);
    let hipY = DIM.hip * k * lp(0.988 - 0.004 * Math.abs(P.weight), G.run ? 0.893 - 0.027 * osc : 0.925 + 0.0125 * osc, e) - P.crouch * k; const seat = mj(P.sit); hipY = lp(hipY, 0.47 * k, seat) + (s.y ?? 0);
    const back = -0.30 * k * seat - 0.15 * Math.sin(rad(cl(P.lean, 0, 70))) * k * still, pel: V3 = [G.p[0] + left[0] * lat + hd[0] * back, hipY, G.p[1] + left[1] * lat + hd[1] * back];
    const pelYaw = yaw - st * (G.run ? 11 : 7), chestYaw = chestY0 + P.twist + late * (G.run ? 13 : 7) + 0.6 * wob(tt / 3.1, sd + 5) * still;
    const lean = P.lean + e * (G.run ? 11 : 2.5) + cl(G.acc * 0.9, -9, 9) + (G.run ? 2 * osc * e : 0) + 26 * Math.sin(Math.PI * seat) + 9 * P.slump + 1.4 * br * bw, side = P.side + 2 * P.weight * still - (G.run ? 1.5 : 2) * sway * e;
    // legs: two-bone reach to the planted ankle; the heel lifts when the leg is not long enough
    const hip = [0, 1].map((i): V3 => { const a = dirOf(pelYaw), o = (i ? -1 : 1) * DIM.hipW * k; return [pel[0] + a[1] * o, pel[1] - Math.abs(sway) * e * 0.008 * (((i ? 1 : -1) * sway > 0) ? 1 : -1) * k, pel[2] - a[0] * o]; }) as [V3, V3];
    const an: V3[] = [], kn: V3[] = [], toe: V3[] = [], fp: number[] = [], Lmax = (DIM.thigh + DIM.shin) * k * 0.9985;
    for (const i of [0, 1] as const) {
      const f = F[i], fd = dirOf(f.yaw), ball = 0.115 * k, A = (p: number): V3 => { const r = rad(p), up = DIM.ankle * k; if (p <= 0) { const h = ball * Math.sin(-r) + up * Math.cos(r), z = ball - ball * Math.cos(r) + up * Math.sin(-r); return [f.p[0] + fd[0] * z, f.y + h, f.p[1] + fd[1] * z]; } const z = -0.045 * k + 0.045 * k * Math.cos(r) - up * Math.sin(r) * 0.6; return [f.p[0] + fd[0] * z, f.y + up * Math.cos(r) + 0.045 * k * Math.sin(r), f.p[1] + fd[1] * z]; };
      let p = f.pitch, a = A(p); const far = (q: V3) => Math.hypot(q[0] - hip[i][0], q[1] - hip[i][1], q[2] - hip[i][2]); for (let c = 0; c < 24 && far(a) > Lmax && p > -72; c++) { p -= 3; a = A(p); }
      const kd = dirOf(lp(f.yaw, pelYaw, 0.4) + (i ? -5 : 5)); an.push(a); fp.push(p); kn.push(ik(hip[i], a, DIM.thigh * k, DIM.shin * k, [kd[0], 0.12, kd[1]])); const r = rad(p), z = ball * Math.cos(r); toe.push([a[0] + fd[0] * z, Math.max(0.018 * k + (s.y ?? 0), a[1] - DIM.ankle * k * Math.cos(r) + ball * Math.sin(r) + 0.02 * k), a[2] + fd[1] * z]);
    }
    // spine, shoulders, head
    const cy = dirOf(chestYaw), sl = rad(lean), ss = rad(side), axis = (L: number, a: number): V3 => [Math.sin(a) * cy[0] * L + Math.sin(ss) * cy[1] * L, Math.cos(a) * Math.cos(ss) * L, Math.sin(a) * cy[1] * L - Math.sin(ss) * cy[0] * L], add = (a: V3, b: V3): V3 => [a[0] + b[0], a[1] + b[1], a[2] + b[2]];
    const rise = breath * lp(0.0035, 0.011, br) * k, chest = add(pel, axis((DIM.spine * 0.62) * k, sl * 0.7)), neck = add(chest, axis((DIM.spine * 0.38 - 0.012 * P.slump) * k + rise, sl * 1.25 + 0.28 * P.slump)), shY = P.shrug * k + rise * 0.9 - 0.02 * P.slump * k;
    const sh = [0, 1].map((i): V3 => { const o = (i ? -1 : 1) * DIM.shW * k; return [neck[0] + cy[1] * o - cy[0] * 0.018 * P.slump * 2 * k, neck[1] - 0.052 * k + shY - Math.sin(ss) * o, neck[2] - cy[0] * o]; }) as [V3, V3];
    // gaze: eyes jump first, the head follows, and only part of the way
    const eyeP: V3 = [neck[0], neck[1] + 0.24 * k, neck[2]], want = (q: Look, f: number): V2 => { const w = typeof q === "function" ? q(f) : q; if (w.length === 2) return [chestY0 + w[0], w[1]]; const d = [w[0] - eyeP[0], w[1] - eyeP[1], w[2] - eyeP[2]]; return [deg(Math.atan2(d[0], d[2])), deg(Math.atan2(d[1], Math.hypot(d[0], d[2])))]; };
    let hy: V2 = [chestY0, 0], ey: V2 = [chestY0, 0], jump = 0; (s.look ?? []).forEach(([f, q, d = 11], i) => { const w = want(q, t), first = i === 0 && f <= 0, a = first ? 1 : mj((t - f) / 3.2), b = first ? 1 : mj((t - f - 2.5) / d); if (!first && t > f && t < f + 7) jump = Math.max(jump, Math.abs(angLerp(ey[0], w[0], 1) - ey[0])); ey = [angLerp(ey[0], w[0], a), lp(ey[1], w[1], a)]; hy = [angLerp(hy[0], w[0], b), lp(hy[1], w[1], b)]; });
    const relH = cl(angLerp(chestY0, hy[0], 1) - chestY0, -100, 100) * 0.86, headYaw = chestY0 + cl(relH, -74, 74) + 0.9 * wob(tt / 1.9, sd + 11) + st * 1.2, headPitch = cl(hy[1] * 0.8, -48, 40) + 0.7 * wob(tt / 2.3, sd + 17) - 13 * P.slump - (G.run ? 2 * osc * e : 0.8 * osc * e) + 1.2 * br * bw, headRoll = side * 0.35 + 0.8 * wob(tt / 2.9, sd + 23);
    const sac: V2 = [2.2 * wob(Math.floor(tt * 1.4 + sd) * 1.7, sd + 31), 1.4 * wob(Math.floor(tt * 1.4 + sd) * 2.3, sd + 37)], eye: [number, number] = [cl((angLerp(headYaw, ey[0], 1) - headYaw + sac[0]) / 26, -1, 1), cl((ey[1] - headPitch + sac[1]) / 24, -1, 1)];
    const auto = ((tt + sd * 1.37) % 3.3) * 30, nod = (f: number) => { const g = t - f; return g < 0 || g > 6 ? 0 : g < 2 ? g / 2 : g < 3 ? 1 : (6 - g) / 3; }; let blink = nod(t - auto) || 0; for (const f of s.blink ?? []) blink = Math.max(blink, nod(f)); (s.look ?? []).forEach(([f], i) => { if ((i || f > 0) && jump > 16) blink = Math.max(blink, nod(f)); });
    // arms: swing from the shoulder, or reach a goal along an arc
    const B = { k, root: [G.p[0], s.y ?? 0, G.p[1]], pelvis: pel, chest, neck, headUp: axis(1, sl * 0.6), sh, hip, kn, an, toe, fp, yaw, chestYaw, headYaw, headPitch, headRoll, eye, blink, puff: br } as unknown as Bones;
    const M = new THREE.Matrix4().makeBasis(new THREE.Vector3(cy[1], 0, -cy[0]), new THREE.Vector3(0, 1, 0), new THREE.Vector3(cy[0], 0, cy[1])).multiply(new THREE.Matrix4().makeRotationX(sl * 0.9)).multiply(new THREE.Matrix4().makeRotationZ(-ss)), T = (q: V3): V3 => { const w = new THREE.Vector3(q[0] * k, q[1] * k, q[2] * k).applyMatrix4(M); return [w.x, w.y, w.z]; };
    B.reach = [0, 0]; B.el = [] as unknown as [V3, V3]; B.ha = [] as unknown as [V3, V3];
    for (const i of [0, 1] as const) {
      const sg = i ? -1 : 1, sw = (i ? late : -late) * 1, run = G.run ? e : 0, fl = lp(6 + 5 * breath * br, 0, e) + sw * lp(19, 40, run) + run * 4 + e * 4 - 0.55 * lean * still, el = lp(lp(13, 17 + 10 * cl(sw), e), 84 + 16 * sw, run) + 4 * P.slump, ab = lp(7.5, 9, e) + run * 5;
      const a1 = rad(fl), a2 = rad(fl + el), o = rad(ab), ups: V3 = [Math.sin(o) * sg * DIM.upper, -Math.cos(a1) * Math.cos(o) * DIM.upper, Math.sin(a1) * DIM.upper], fo: V3 = [-Math.sin(rad(4 + 16 * run)) * sg * DIM.fore, -Math.cos(a2) * DIM.fore, Math.sin(a2) * DIM.fore];
      const body = (q: V3) => add(neck, T([q[0], q[1] - (DIM.hip + DIM.spine), q[2]])), hang = add(sh[i], T(add(ups, fo))); let h: V3 = hang, w = 0;
      (i ? s.R : s.L)?.forEach(([f, g, d = 14], j) => {
        const q: V3 = g === null ? hang : g === "knee" ? add(kn[i], [cy[0] * 0.045 * k, 0.05 * k, cy[1] * 0.045 * k]) : g === "hip" ? add(sh[i], T([0.09 * sg, -0.35, -0.03])) : typeof g === "function" ? g(t, B) : body("b" in g ? g.b(t) : g), x = j === 0 && f <= 0 ? 1 : mj((t - f) / d), dist = Math.hypot(q[0] - h[0], q[1] - h[1], q[2] - h[2]), arc = Math.sin(Math.PI * x) * dist * 0.11;
        h = [lp(h[0], q[0], x) + (cy[0] * 0.8 + cy[1] * sg * 0.5) * arc, lp(h[1], q[1], x) + arc * (q[1] > h[1] ? -0.25 : 0.35), lp(h[2], q[2], x) + (cy[1] * 0.8 - cy[0] * sg * 0.5) * arc]; w = lp(w, g === null ? 0 : 1, x);
      });
      for (const [f, sdn] of s.beats ?? []) if ((sdn === "L" ? 0 : 1) === i) { const g = (t - f + 4) / 11; if (g > 0 && g < 1) { const b = Math.sin(Math.PI * g) * Math.sin(Math.PI * g * 1.5); h = [h[0], h[1] + 0.05 * b * k, h[2]]; } }
      if (w > 0) h = add(h, [0.004 * wob(tt * 1.1, sd + 41 + i) * k, 0.004 * wob(tt * 1.3, sd + 43 + i) * k + breath * 0.004 * k, 0]);
      const max = (DIM.upper + DIM.fore) * k * 0.985, d = Math.hypot(h[0] - sh[i][0], h[1] - sh[i][1], h[2] - sh[i][2]); if (d > max) h = [sh[i][0] + ((h[0] - sh[i][0]) * max) / d, sh[i][1] + ((h[1] - sh[i][1]) * max) / d, sh[i][2] + ((h[2] - sh[i][2]) * max) / d];
      const pr = T([0.55 * sg, -0.75, -0.45]), ph = T(ups), pole: V3 = [lp(ph[0] * 4, pr[0], w), lp(ph[1] * 4, pr[1], w), lp(ph[2] * 4, pr[2], w)]; B.el.push(ik(sh[i], h, DIM.upper * k, DIM.fore * k, pole)); B.ha.push(h); B.reach[i] = w;
    }
    const hk = (n: "L" | "R"): HandK => { let r: HandK = G.run && e > 0.4 ? "fist" : "relax"; for (const [f, q, v] of s.hands ?? []) if (q === n && t >= f) r = v; return r; }; B.hand = [hk("L"), hk("R")];
    // face: expression keys blend; velocity for cloth that lags behind
    B.expr = "neutral"; B.mix = 1; (s.face ?? []).forEach(([f, x, d = 7], i) => { if (t < f) return; const before: FaceFrom = B.from && B.mix < 1 ? { expr: B.expr, from: B.from, mix: B.mix } : B.expr; const m = i === 0 && f <= 0 ? 1 : cl((t - f) / d); B.from = m < 1 ? before : undefined; B.expr = x; B.mix = m; }); B.vis = s.vis?.(t);
    const g0 = this.ground(t - 3).p; B.vel = [(G.p[0] - g0[0]) * 10, 0, (G.p[1] - g0[1]) * 10]; return B;
  }
}
/** where a thing sits in a closed hand (0 left, 1 right), in the world */
export const grip = (b: Bones, i: 0 | 1): V3 => { const h = b.ha[i], e = b.el[i], l = Math.hypot(h[0] - e[0], h[1] - e[1], h[2] - e[2]) || 1, q = (0.045 * b.k) / l; return [h[0] + (h[0] - e[0]) * q, h[1] + (h[1] - e[1]) * q, h[2] + (h[2] - e[2]) * q]; };
/** two-bone inverse kinematics: the elbow / knee between a and c, bent toward `pole` */
export const ik = (a: V3, c: V3, l1: number, l2: number, pole: V3): V3 => {
  const A = new THREE.Vector3(...a), d = new THREE.Vector3(...c).sub(A), L = Math.max(1e-4, Math.min(d.length(), (l1 + l2) * 0.9995)), n = d.clone().normalize(), x = (l1 * l1 - l2 * l2 + L * L) / (2 * L), h = Math.sqrt(Math.max(0, l1 * l1 - x * x)), q = new THREE.Vector3(...pole), b = q.addScaledVector(n, -q.dot(n)); if (b.lengthSq() < 1e-8) b.set(0, 0, 1).addScaledVector(n, -n.z); b.normalize();
  A.addScaledVector(n, x).addScaledVector(b, h); return [A.x, A.y, A.z];
};
