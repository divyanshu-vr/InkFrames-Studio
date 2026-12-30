// THE PROOF FILM "The Lantern" (15 s, invented place and people): where everybody is at every moment and what the camera
// does. Pure numbers, no WebGL: stage.ts builds the picture from it, scripts/cine-check.mjs measures it and writes the
// sound cues. For a new film keep this shape: SHOTS (plan) -> scores (acting) -> CUTS (camera) -> light -> cues (sound).
import { grip, Human, mj, wob, type Bones, type Score, type V2 } from "./human";
import { edit, go, goPt, shot, type Cut } from "./camera";
import { LIGHTS } from "./lights";
import type { Lamp, Light, V3 } from "./film";

export const FRAMES = 465, BLACK = 452, W = 1080, H = 1920;
/** first frames of the shots */
export const S = { flame: 0, run: 80, hand: 200, read: 262, rail: 330, pass: 384, black: 420 } as const;
export const TRACK_X = -1.76, RAIL_Y = -0.735;

// ---------------- the train ----------------
const V = 0.567, F0 = 398; // metres per frame (17 m/s); the frame its front passes the man
export const trainZ = (f: number) => -2.2 + (f - F0) * V;
/** what of the train stands beside the man: 0 nothing .. 1 a lit window (cab fire, then coach windows) */
export const windowGlow = (f: number) => { const z = trainZ(f) + 2.2; if (z > 7.4 && z < 9.4) return 0.6; const u = z - 15.6 - 1.75; if (u < -0.6 || z > 84) return 0; const q = Math.abs(((u + 0.845) % 1.69) - 0.845); return 1 - mj((q - 0.25) / 0.35); };

// ---------------- acting ----------------
const M: V2 = [0.95, -2.2], LAMP_Y = -0.235; // the flame hangs this far under the hand that holds the lantern
const KID_S: Score = {
  k: 0.74, seed: 7, at: [2.3, -17], yaw: 180, turn: [[364, 218, 16]], move: [{ f: 42, to: [[2.25, -8.4], [1.15, -4.6], [1.07, -3.02]], v: 3.5 }],
  pose: [[178, { lean: 36, crouch: 0.06 }, 12], [204, { lean: 7, crouch: 0 }, 14], [318, { lean: -2, shrug: 0.02 }, 10]],
  R: [[184, "knee", 10], [205, [-0.05, 1.03, 0.45], 13], [240, null, 16]], L: [[181, "knee", 10], [209, null, 14]], hands: [[0, "R", "hold"], [232, "R", "relax"]],
  look: [[0, [0.95, 1.2, -2.2]], [180, [0, -34], 9], [200, [0.95, 1.32, -2.2], 9], [312, [TRACK_X, 1.4, -40], 9]],
  face: [[0, "nervous"], [178, "pained", 8], [206, "nervous", 8], [244, "sad", 10], [314, "shock", 6]], breath: [[0, 1], [250, 0.45, 60]],
};
export const KID = new Human(KID_S);
/** the stop signal: the lantern swings in a wide slow arc beside the head */
const wave = (f: number): V3 => { const a = Math.sin(((f - 340) / 9) * Math.PI * 0.5); return [0.47 + 0.13 * a, 1.4 - 0.12 * a * a, 0.16 + 0.05 * Math.cos(((f - 340) / 9) * Math.PI * 0.5)]; };
const kidHand = (f: number) => KID.at(f).ha[1], kidHead = (f: number): V3 => { const b = KID.at(f); return [b.neck[0], b.neck[1] + 0.15, b.neck[2]]; };
const MAN_S: Score = {
  seed: 4, at: M, yaw: 205, turn: [[64, 172, 18], [318, 200, 14], [424, 142, 18]],
  pose: [[0, { slump: 0.2, weight: 0.6 }], [54, { slump: 0, weight: 0 }, 16], [208, { lean: 9 }, 14], [230, { lean: 0 }, 16], [266, { slump: 0.3, weight: -0.5 }, 20], [307, { slump: 0, shrug: 0.02 }, 8], [328, { lean: 5, shrug: 0, weight: 0 }, 12], [424, { lean: -4, shrug: 0.035 }, 12]],
  look: [[0, [20, -36]], [48, kidHead, 12], [222, (f) => kidHand(Math.min(f, 226)), 10], [240, [-6, -36], 10], [306, [TRACK_X, 1.5, -40], 11], [422, [2.4, 1.3, -3.6], 11]],
  L: [[0, [0.24, 1.04, 0.33]], [112, [0.31, 0.97, 0.22], 26], [250, [0.34, 0.95, 0.22], 16], [328, { b: wave }, 12], [424, [0.29, 1.0, 0.26], 18]],
  R: [[0, [0.125, 0.73, 0.325]], [24, null, 22], [210, kidHand, 16], [228, [-0.05, 0.96, 0.34], 16], [258, [0.1, 0.93, 0.33], 14], [310, [-0.21, 0.66, 0.1], 16], [334, [-0.3, 1.16, 0.38], 12], [424, [-0.2, 0.62, 0.05], 20]],
  hands: [[0, "L", "hold"], [0, "R", "hold"], [26, "R", "relax"], [212, "R", "open"], [225, "R", "hold"]],
  face: [[0, "neutral"], [52, "stern", 9], [178, "nervous", 12], [244, "stern", 10], [290, "nervous", 9], [308, "shock", 7], [334, "angry", 7], [418, "shock", 9]],
  breath: [[0, 0.05], [290, 0.5, 20], [330, 0.9, 20]],
  vis: (f) => (f > 340 && f < 416 ? shout(f) : undefined),
};
/** "Ruko! ... Ruko!": two shouts, the mouth opens fast and closes slowly */
const shout = (f: number) => { const p = (a: number) => (f < a ? 0 : mj((f - a) / 4) * (1 - mj((f - a - 12) / 12))), o = Math.max(p(343), p(366), p(390)); return { open: 0.95 * o, round: 0.55 * o, wide: 0.15 * o, fv: 0, mbp: 0, k: 0 }; };
export const MAN: Human = new Human(MAN_S);
const add = (a: V3, b: V3): V3 => [a[0] + b[0], a[1] + b[1], a[2] + b[2]], headOf = (h: Human, up = 0.2) => (t: number): V3 => { const b = h.at(t); return [b.neck[0], b.neck[1] + up * b.k, b.neck[2]]; };
export const flameAt = (t: number): V3 => add(grip(MAN.at(t), 0), [0, LAMP_Y, 0]);
export const PAPER = { given: 225, crushed: 312 };

// ---------------- camera ----------------
const face = headOf(MAN), kid = headOf(KID, 0.02);
const CUTS: Cut[] = [
  { f: S.flame, name: "ECU flame", cam: shot({ on: flameAt, size: go(0, 40, 0.4, 0.33), az: go(0, 40, 226, 214), el: -7, mm: 50, at: [0.04, 0.02], hand: 0.12 }) },
  { f: 34, name: "CU signalman", d: 22, cam: shot({ on: face, size: go(24, 80, 1.42, 1.06), az: go(24, 80, 216, 206), el: -9, mm: 50, at: [0.02, 0.24], hand: 0.12 }) },
  { f: S.run, name: "LS boy out of the fog", d: 12, whip: true, cam: shot({ on: kid, from: goPt(80, 186, [1.8, 0.24, -0.35], [1.92, 0.62, -0.75]), mm: go(80, 176, 78, 33), at: [go(80, 176, 0.05, 0.1), go(80, 176, -0.12, 0.12)], hand: go(80, 150, 0.35, 0.15), stop: 1.8 }) },
  { f: S.hand, name: "OTS telegram", d: 18, cam: shot({ on: headOf(KID, -0.02), from: goPt(200, 262, [1.78, 1.5, -1.42], [1.9, 1.46, -1.62]), mm: go(196, 262, 34, 40), at: [0.16, 0.14], hand: 0.15, stop: 2 }) },
  { f: S.read, name: "CU reading", cam: shot({ on: face, size: go(262, 330, 1.4, 0.98), az: go(262, 330, 206, 196), el: -7, mm: 50, at: [0.02, 0.24], hand: go(290, 330, 0.1, 0.35) }) },
  { f: S.rail, name: "rail level", cam: shot({ on: [0.0, 1.05, -8], from: goPt(330, 384, [-1.25, -0.5, 3.6], [-1.2, -0.4, 2.2]), mm: 25, at: [0, 0], roll: go(330, 384, -2, -4), sharp: goPt(330, 372, [0.95, 1, -2.2], [TRACK_X, 1.5, -9]), hand: go(330, 384, 0.1, 0.9), stop: 2.8 }) },
  { f: S.pass, name: "MLS lantern against the train", cam: shot({ on: face, from: goPt(384, 428, [0.36, 0.84, -4.75], [0.5, 1.0, -4.4]), mm: 24, at: [-0.3, 0.3], roll: go(390, 420, 0, 3), hand: go(384, 398, 0.3, 1), stop: 2 }) },
  { f: S.black, name: "CU it does not stop", d: 15, whip: true, over: 0.85, cam: shot({ on: face, from: goPt(412, 452, [2.36, 1.2, -3.4], [1.96, 1.27, -3.06]), mm: go(412, 452, 40, 46), at: [0.02, 0.26], roll: 2, hand: go(420, 452, 0.95, 0.5) }) },
];
export const CAMERA = edit(CUTS);
/** the plan number of a frame, for everything that changes with the shot */
export const partOf = (f: number) => CAMERA.at(f).i;

// ---------------- light ----------------
const N = LIGHTS.fogNight, MOOD: Record<number, Light> = { 2: { ...N, fog: { ...N.fog, d: 0.046, mix: 0.55 } }, 5: { ...N, fog: { ...N.fog, d: 0.036 }, exp: 1.2 }, 6: { ...N, fog: { ...N.fog, d: 0.032 }, exp: 1.2 }, 7: { ...N, fog: { ...N.fog, d: 0.032 }, exp: 1.2 } };
export const lightAt = (f: number): Light => MOOD[partOf(f)] ?? N;
/** the lantern: a live flame is never still */
export const lantern = (t: number): Lamp => ({ at: flameAt(t), col: "#ffa04a", I: 5 * (1 + 0.07 * wob(t * 0.31, 3) + 0.05 * wob(t * 0.83, 5)), r: 0.02, shadow: true, reach: 8, fog: 1.2 });
export const headlight = (t: number, lampAt: V3): Lamp => { const z = trainZ(t) + lampAt[2], d = Math.max(0, -2.2 - z); return { at: [TRACK_X, RAIL_Y + lampAt[1], z], col: "#ffe9c4", I: t < 284 ? 0 : 130 * Math.sqrt(1 + (d / 13) ** 2) * mj((t - 284) / 40), r: 0.1, shadow: true, reach: 160, cone: { to: [TRACK_X + 0.9, RAIL_Y + 0.6, z + 40], ang: 56, pen: 0.8 }, fog: 1 }; };
/** what the train throws on the people: the glow round its headlight as it comes and goes by, then its lit windows */
export const trainGlow = (t: number): Lamp => (t < F0 + 14 ? { at: [TRACK_X + 0.2, 2.5, trainZ(t) + 1.5], col: "#ffe9c4", I: 20 * mj((t - 330) / 40) * (1 - mj((t - F0 - 2) / 12)), fog: 0 } : { at: [-0.1, 1.75, -1.5], col: "#ffc477", I: 7 * windowGlow(t), fog: 0.4 });

// ---------------- sound ----------------
export type Cue = { f: number; k: string; who?: string; v?: number; at?: V3; d?: number };
export const cues = (): Cue[] => {
  const steps = (h: Human, who: string) => h.contacts().filter((c) => c.f >= 0 && c.f < BLACK).map((c): Cue => ({ f: c.f, k: "step", who, v: c.v, at: [c.at[0], 0, c.at[1]] })), man = [M[0], 1, M[1]] as V3, T = 30 / 1.55, out = Array.from({ length: 10 }, (_, i) => (i + 3.6) * T).filter((f) => f < 250); // the clock of the breath clouds in stage.ts
  return [...steps(KID, "kid"), ...steps(MAN, "man"),
    { f: 8, k: "knob", at: man }, { f: 26, k: "creak", at: man }, { f: 112, k: "creak", at: man }, ...out.map((f): Cue => ({ f, k: "breath", who: "kid", v: 1, d: 0.42 * T, at: headOf(KID, 0.1)(f) })), { f: 305, k: "gasp", who: "man", at: man }, { f: 435.5, k: "breath", who: "man", v: 0.8, d: 9, at: man }, ...[56, 206, 262, 334, 424].map((f): Cue => ({ f, k: "cloth", v: f === 334 ? 1 : 0.6, at: man })), { f: 224, k: "paper", v: 1, at: man }, { f: 232, k: "paper", v: 0.6, at: man }, { f: 311, k: "crush", at: man },
    { f: 300, k: "whistle", d: 26, v: 0.35, at: [TRACK_X, 3, -50] }, ...[328, 340, 358, 376, 394, 412].map((f): Cue => ({ f, k: "creak", v: 1, at: man })), { f: 368, k: "whistle", d: 30, v: 1, at: [TRACK_X, 3, -16] }, { f: F0, k: "pass", at: [TRACK_X, 1, -2.2] }, { f: BLACK, k: "black" }];
};
export type { Bones };
