// SEQ 1 THE COURT (shot 1: hall, afternoon, script lines 1-5). Owner: SCENE-A (merged). VISUAL_PLAN §4 SEQ 1 + §4b,
// SCENES_BRIEF (seam 1, outgoing side). ONE continuous camera, no hidden jumps; every time comes from a word:
//   1.1  macro on the die log: the mint worker's hammer CLANGs on "made", the second strike on "coin" pops the hot
//        coin up; the lens cranes after it into the Sultan's raised hand (snatch on "copper", hot! juggle, sweat), the
//        coin beside his face, and on "silver" the silver lie sweeps across it (ting + gold burst), then a sly wink.
//   1.2  fast crane up and back: the hall; a drum roll and the coin raised high on his name; a push to the treasurer at
//        the chest: lid up, three lonely silver coins rattle, a moth flutters out; the lens follows the moth across to
//        the Sultan's nose (eyes on it, he blows it away).
//   1.3  the seal raised, SLAM on the coin on the mattress (stamp, kick, dust), the coin bounces into his hand; he
//        flings the decree, which unrolls across the mattress and tumbles down the dais steps (4 deg dutch); BOOM-BOOM
//        on the herald's nagara; "this is silver now": coin up, pointing, mime, the court nods in unison, shimmer.
//   1.4  on "now" he tosses the coin to the treasurer (the lens whips after it): the long flat stare, scoff +
//        eye-roll, the LIP-SYNCED line with a copper pot lifted beside the coin (same colour, same glint); he flips it
//        back as a servant with a tower of copper pots crosses the lens (foreground wipe, no cut) onto ...
//   1.5  the Sultan, arms folded, chin up, eyes shut: hmph. "Then": the flick (ping) and the lens whips after the
//        coin out between the east pillars into the bright sky (seam 1, outgoing side: the coin stays on screen).
// Shared helpers for SEQ 2 (village.ts) are exported at the bottom of the helper block.
import * as THREE from "three";
import { vpv, follow, orbit, orbitOf, whipKey, burst, whipEase, glide, v3, runKeys, lagged, full, rollAt, viewOf, mixCam, withLens } from "../camkit";
import type { Key, Dof, Kick, Shot, ShotFn } from "../camkit";
import { act, M, PT, cardPoint } from "./kit";
import type { Put } from "./kit";
import { track, speechBeats, listenBeats } from "./anim";
import type { ActKey, Beat, Act } from "./anim";
import { T, crowd } from "../tcast";
import { at, atE, atIn, FPS, hh, clamp01, smooth } from "../timing";
import { shotById } from "../shots";
import type { ShotDef } from "../shots";
import type { Stage, CamInfo, Place } from "../cast";
import { light2D, newStage } from "../cast";
import { handPos, INK } from "../toon";
import type { Pen } from "../toon";
import type { V3, View } from "../sets/types";
import { hero, motes, coinAt } from "../coins";
import type { HeroOpts } from "../coins";
import { sparks, moth, sweat, puffs, impact, ting, glint, goldTrail, speedLines, energy } from "../fx2";
import { wipeLens } from "../transit";
import { coinPathAt } from "../sets/hall";
import { PROPS, reg } from "../props";

// =====================================================================================================================
// shared helpers (village.ts imports these)
// =====================================================================================================================
const S = shotById(1);
/** story seconds -> frame (float) */
export const Fs = (s: number) => s * FPS;
export const lerpN = (a: number, b: number, k: number) => a + (b - a) * k;
/** 0 -> 1 over [a, b] (smoothstep), story seconds */
export const win = (t: number, a: number, b: number) => smooth((t - a) / Math.max(1e-4, b - a));
/** attack / hold / release envelope over story seconds */
export const envT = (t: number, a0: number, a1: number, r0: number, r1: number) => win(t, a0, a1) * (1 - win(t, r0, r1));
/** a CamInfo (what cards turn to and light by) for a lens at pos looking at look */
export const camInfoOf = (c: { pos: V3; look: V3 }): CamInfo => {
  const fw = v3.norm(v3.sub(c.look, c.pos)), rt = v3.norm(v3.cross(fw, [0, 1, 0]));
  return { pos: new THREE.Vector3(...c.pos), right: new THREE.Vector3(...rt) };
};
/** world point of a placed card's held-prop working point (the coin's centre, the seal face, the pot mouth), else the
 *  held point, else the screen-right hand */
export const tipWorld = (cam: CamInfo, pl: Place): V3 => {
  if (!pl.o || !pl.fo) return [pl.x, pl.y + 1.0 * (pl.scale ?? 1), pl.z];
  const hp = handPos(pl.o, { ...pl.fo, light: light2D(cam, !!pl.mirror), seed: pl.seed ?? 1 });
  const q = hp.tip ?? hp.held ?? hp.R;
  return cardPoint(cam, pl, q[0], q[1]);
};
/** where the held prop's tip of `put` is at story time t, seen from cam (nothing is drawn) */
export const tipAt = (cam: CamInfo, put: Put, t: number): V3 => tipWorld(cam, act(newStage(), cam, t, put));
/** a point pushed `d` m toward the lens (a 3D coin laid over a card's own 2D coin) */
export const toLens = (cam: CamInfo, p: V3, d: number): V3 => {
  const v = v3.norm([cam.pos.x - p[0], cam.pos.y - p[1], cam.pos.z - p[2]]);
  return [p[0] + v[0] * d, p[1] + v[1] * d, p[2] + v[2] * d];
};
/** non-uniform Catmull-Rom (Hermite) through [frame, point] keys, at rest at both ends, clamped outside */
export const keyed = (keys: [number, V3][]) => {
  const n = keys.length, Tk = keys.map((k) => k[0]), P = keys.map((k) => k[1]);
  const Mt: V3[] = P.map((_, i) => {
    if (i === 0 || i === n - 1) return [0, 0, 0];
    const dt = Tk[i + 1] - Tk[i - 1];
    return [(P[i + 1][0] - P[i - 1][0]) / dt, (P[i + 1][1] - P[i - 1][1]) / dt, (P[i + 1][2] - P[i - 1][2]) / dt];
  });
  return (f: number): V3 => {
    if (f <= Tk[0]) return P[0];
    if (f >= Tk[n - 1]) return P[n - 1];
    let i = 0;
    while (f > Tk[i + 1]) i++;
    const h = Tk[i + 1] - Tk[i], u = (f - Tk[i]) / h, u2 = u * u, u3 = u2 * u;
    const a = 2 * u3 - 3 * u2 + 1, b = u3 - 2 * u2 + u, c = -2 * u3 + 3 * u2, d = u3 - u2;
    return [0, 1, 2].map((k) => a * P[i][k] + b * h * Mt[i][k] + c * P[i + 1][k] + d * h * Mt[i + 1][k]) as V3;
  };
};
/** a ballistic hop from p0 (time t0) to p1 (time t1) with gravity g; returns the point at t */
export const hopAt = (p0: V3, p1: V3, t0: number, t1: number, t: number, g = 9.8): V3 => {
  const T1 = Math.max(0.02, t1 - t0), x = Math.max(0, Math.min(T1, t - t0));
  const vy = (p1[1] - p0[1] + 0.5 * g * T1 * T1) / T1;
  return [p0[0] + (p1[0] - p0[0]) * (x / T1), p0[1] + vy * x - 0.5 * g * x * x, p0[2] + (p1[2] - p0[2]) * (x / T1)];
};
/** the hero coin drawn over a card's own held 2D coin (same size, a few cm toward the lens) */
export const heroOnTip = (out: Stage, cam: CamInfo, pl: Place, o: Partial<HeroOpts> = {}) => {
  const p = toLens(cam, tipWorld(cam, pl), 0.045);
  hero(out, { metal: "copper", d: 0.13, face: "cam", ...o, p });
  return p;
};
/** a NEAR-HOLD THAT ARCS: the lens swings `deg` round the view's look point over [f0, f0 + dur] (constant angular speed,
 *  so it chains with the key blends), creeping in by `push` (fraction of the distance) and rising `dEl` degrees. The
 *  parallax keeps the whole frame alive while the characters act (a pure push-in reads as a frozen background). */
export const arcHold = (v: View, f0: number, dur: number, deg: number, push = 0.05, dEl = 0): ShotFn => {
  const o = orbitOf(v);
  return orbit({ pivot: v.look, r: [o.r, o.r * (1 - push)], az: [o.az, o.az + deg], el: [o.el, o.el + dEl], f0, dur, ease: (u) => Math.max(0, Math.min(1, u)), fov: v.fov ?? 40, roll: (v.roll ?? 0) / (Math.PI / 180) });
};
/** a cheap one-frame "body" for repeated extras: track() is costly (hat lag), extras get a plain Act + beats */
export const nodAll = (t: number, times: number[], amp = 1.2): Beat[] => times.map((tt) => ({ t: tt, kind: "nod", amp }));
/** THE FRAMING RULE (review v1): the view `v` re-aimed (same lens, yaw and look distance) so the world point `eye`
 *  (a character's eyes) sits at `frac` of the frame height from the top: 0.35-0.42 in close-ups, which keeps faces and
 *  the action in hand clear of the captions (centred at 70.5 %) */
export const eyeLine = (v: View, eye: V3, frac = 0.38): View => {
  const fov = v.fov ?? 40, d = v3.sub(v.look, v.pos), dist = v3.len(d), h = Math.hypot(d[0], d[2]) || 1e-6;
  const e = v3.sub(eye, v.pos), el = Math.atan2(e[1], Math.hypot(e[0], e[2])) - Math.atan((1 - 2 * frac) * Math.tan((fov * Math.PI) / 360));
  return { ...v, look: [v.pos[0] + (dist * Math.cos(el) * d[0]) / h, v.pos[1] + dist * Math.sin(el), v.pos[2] + (dist * Math.cos(el) * d[2]) / h] };
};

// =====================================================================================================================
// the words (story seconds)
// =====================================================================================================================
const W = (l: number, w: string, occ = 1) => atIn(l, w, occ);
/** track() lands keys 2 f early: add this to a key that must land exactly on its moment (a prop leaving a hand) */
const LEADS = 2 / FPS;
// line 1
const T_MADE = W(1, "made"), T_COIN1 = W(1, "coin"), T_COPPER1 = W(1, "copper"), T_ANN = W(1, "announced"), T_IT = W(1, "it");
const T_SILVER1 = W(1, "silver"), T_L1E = atE(1, -1);
// line 2
const T_ITS = at(2, 0), T_SULTAN2 = W(2, "Sultan"), T_MUH = W(2, "Muhammad"), T_TUG = W(2, "Tughlaq"), T_RUN = W(2, "running");
const T_SILVER2 = W(2, "silver"), T_L2E = atE(2, -1);
// line 3
const T_SO = at(3, 0), T_STAMPS = W(3, "stamps"), T_NAME = W(3, "name"), T_COPPER3 = W(3, "copper"), T_MAKES = W(3, "makes");
const T_LAW = W(3, "law"), T_LAWE = atE(3, 10), T_THIS3 = W(3, "This"), T_SILVER3 = W(3, "silver"), T_NOW = W(3, "now"), T_L3E = atE(3, -1);
// line 4
const T_HIS = at(4, 0), T_TREAS = W(4, "treasurer"), T_STARES = W(4, "stares"), T_THE4 = W(4, "the"), T_COINE = atE(4, 5);
const T_YOUR = W(4, "Your"), T_MAJ = W(4, "Majesty"), T_MAJE = atE(4, 7), T_WE = W(4, "we"), T_MAKE4 = W(4, "make"), T_COOK = W(4, "cooking");
const T_POTS = W(4, "pots"), T_OUT4 = W(4, "out"), T_THIS4 = W(4, "this"), T_L4E = atE(4, -1);
// line 5
const T_BUT = at(5, 0), T_SULTAN5 = W(5, "Sultan"), T_DOESNT = W(5, "doesn't"), T_BUDGE = W(5, "budge"), T_THEN = W(5, "Then");
const T_SOMETHING = W(5, "something"), T_WEIRD = W(5, "weird"), T_HAPPENS = W(5, "happens");

// =====================================================================================================================
// the hall: where everyone is
// =====================================================================================================================
const SUL: V3 = M("hall", "sultan");                                    // kneeling on his heels on the mattress
const SUL_FACE: V3 = [SUL[0] + 0.06, 1.59, SUL[2] + 0.03];
/** where the eyes are (the framing rule aims every close-up with them) */
const SUL_EYE: V3 = [0.0, 1.57, -9.71], TRE_EYE: V3 = [2.49, 1.35, -6.86];
const TRE: V3 = [2.55, 0, -6.85];                                        // beside the chest (a step east of the mark)
/** during 1.2 he stands at the chest's left-back, so the lens looks past him down into the open chest */
const TRE_CHEST: V3 = [2.5, 0, -7.9];
const TRE_FACE: V3 = [TRE[0] + 0.05, 1.37, TRE[2] + 0.05];
/** the treasurer's coin held up beside his face (coin_up, screen-left hand) */
const TCOIN: V3 = [TRE[0] - 0.29, 1.385, TRE[2] - 0.1];
const WHISK: V3 = M("hall", "whisk");
/** the herald kneels with his nagara on the mattress at the Sultan's left: in frame for the drum roll and the booms */
const HER: V3 = [SUL[0] - 0.95, SUL[1], SUL[2] - 0.22];
/** the mint worker squats on a low stool right at the die log, so the hammer face meets the die in the macro */
const MINT_AT: V3 = [-1.25, 0.15, -6.8];
const DIE: V3 = PT("hall", "anvilBlank");
const CHEST_IN: V3 = PT("hall", "chestInside");
/** the amirs: a row standing on the dais behind the giant bolster (heads and shoulders over it), so they are in every
 *  frontal frame of the Sultan (the side aisles fall outside a 9:16 frame) */
const COURT: V3[] = [[-1.72, 0.55, -11.6], [-1.02, 0.55, -12.15], [-0.42, 0.55, -12.3], [0.5, 0.55, -12.3], [1.12, 0.55, -12.1], [1.78, 0.55, -11.55]];
/** where the coin lies on the mattress for the seal slam (screen-left of his knees, a hair behind his card) */
const MAT_COIN: V3 = [SUL[0] - 0.24, SUL[1] + 0.012, SUL[2] - 0.04];

// =====================================================================================================================
// 1.1 the hook: two hammer strikes, the coin pops, the snatch
// =====================================================================================================================
const S1 = T_MADE - 2 / FPS, S2 = T_COIN1 - 2 / FPS, P_MINT = 0.68;
/** the mint worker's hammer phase: strikes land on whole numbers (S1, S2, then every P_MINT s) */
const mintPhase = (t: number) => (t <= S2 ? (t - S1) / (S2 - S1) : 1 + (t - S2) / P_MINT);
const strikeTime = (n: number) => (n <= 0 ? S1 : n === 1 ? S2 : S2 + (n - 1) * P_MINT);
/** the last strike at or before t */
const lastStrike = (t: number) => strikeTime(Math.floor(mintPhase(t) + 1e-6));
const T_CATCH = T_COPPER1 - 2 / FPS;            // the snatch lands on "copper"
const T_JUG = T_CATCH + 0.1;                     // hot! juggling
const T_COINUP = T_ANN - 0.08;                   // held up beside his face on "announced"
const COIN_ON_DIE: V3 = [DIE[0], DIE[1] + 0.012, DIE[2]];
// the hook camera's lens path (the lens does not depend on the coin; only its aim does)
const HOOK: View = { pos: [-0.74, 0.79, -6.33], look: [-0.95, 0.56, -6.97], fov: 36 };
const MCU1: View = eyeLine({ pos: [0.17, 1.64, -5.95], look: [0.07, 1.53, -9.75], fov: 37 }, SUL_EYE, 0.38);
const C0 = Fs(S2) - 1, C1 = C0 + 27;              // the crane after the coin (frames)
const hookA = vpv(HOOK, 0, 0.0035, 0, 35, { blur: 1 });
const mcu1 = arcHold(MCU1, Fs(T_COINUP) - 20, 60, 7, 0.1, 1.5);
const craneK = (f: number) => burst(0.34)((f - C0) / (C1 - C0));
const hookPos = (f: number): V3 => {
  const a = full(hookA(f)).pos, b = full(mcu1(f)).pos, k = craneK(f);
  return v3.add(v3.lerp(a, b, k), [0, 0.28 * Math.sin(Math.PI * k), 0]);
};
let catchMemo: V3 | null = null;
/** the Sultan's raised hand at the snatch (the coin's centre in the 2D grip), seen from the crane lens then */
const catchPoint = (): V3 => catchMemo ??= tipAt(camInfoOf({ pos: hookPos(Fs(T_CATCH)), look: SUL_FACE }), sultanPut(T_CATCH), T_CATCH);
/** the hook coin's world point at story time t: on the die, in flight, then in his hand (the card carries it) */
const hookCoin = (t: number): V3 => (t <= S2 ? COIN_ON_DIE : hopAt(COIN_ON_DIE, catchPoint(), S2, T_CATCH, t));
const hookCoinF = lagged((f: number) => hookCoin(Math.min(f, Fs(T_CATCH)) / FPS), 2.2);
const hookShot: ShotFn = (f) => {
  const a = full(hookA(f)), b = full(mcu1(f)), k = craneK(f);
  // the lens rides the coin up, then settles on his eye line BEFORE the snatch: the coin flies up into his raised hand
  // in the MCU (eyes at 38 %), the juggle stays clear of the captions
  const wCoin = smooth((f - C0 + 1) / 4) * (1 - smooth((f - Fs(T_CATCH) + 9) / 10));
  const look = v3.lerp(v3.lerp(a.look, b.look, k), hookCoinF(f), 0.85 * wCoin);
  const fl = f >= Fs(S2) - 1 && f <= Fs(T_CATCH) + 2;
  return { pos: hookPos(f), look, fov: lerpN(a.fov, b.fov, k), roll: rollAt(f, 0.03, C0 + 4, 10, C1, 14), ...(fl ? { track: hookCoin(Math.min(f, Fs(T_CATCH)) / FPS), trackR: 0.07 } : {}) };
};

// =====================================================================================================================
// 1.2 the reveal, the chest, the moth
// =====================================================================================================================
// the wide is aimed low so the mint worker's face (front left) stays above the captions
const REVEAL: View = { pos: [0.35, 3.9, 2.6], look: [0.1, 0.95, -9.3], fov: 50 };
const REVEAL_DRIFT = (f: number): View => ({ ...REVEAL, pos: [REVEAL.pos[0] + 0.55 * smooth((f - Fs(T_ITS) - 30) / 40), REVEAL.pos[1], REVEAL.pos[2]] });
const F_REV = Fs(T_ITS) - 2, F_NAME = Fs(T_SULTAN2) - 5, F_CHEST = Fs(T_TUG) + 1;
const revealShot: ShotFn = (f) => {
  // crane up and back from the MCU (burst: fast, then a long settle), jib arc, a little roll
  const a = full(mcu1(f)), b = full(vpv(REVEAL_DRIFT(f), F_REV + 30, 0.0011)(f)), u = (f - F_REV) / 34, k = burst(0.3)(u);
  const pos = v3.add(v3.lerp(a.pos, b.pos, k), [0, 1.1 * Math.sin(Math.PI * k), 0]);
  return { pos, look: v3.lerp(a.look, b.look, burst(0.26)(u)), fov: lerpN(a.fov, b.fov, k), roll: rollAt(f, -0.035, F_REV, 16, F_REV + 22, 20) };
};
/** his NAME: the lens pushes down the aisle (clear of the central pillars) into a medium shot of him, the coin raised
 *  high over the drum roll, then a slow arc while the herald drums */
const NAME_VIEW: View = eyeLine({ pos: [0.42, 1.82, -5.3], look: [0.0, 1.5, -9.7], fov: 28 }, SUL_EYE, 0.42);
const nameHold = arcHold(NAME_VIEW, F_NAME + 28, F_CHEST - F_NAME - 28, -5, 0.05, 1);
const CHEST2: View = { pos: [1.4, 2.15, -5.2], look: [3.05, 0.62, -7.55], fov: 44 };
const chestHold = vpv(CHEST2, F_CHEST + 16, 0.0016);
/** a whip-pan right off the Sultan to the chest (the lid flies open as the lens lands) */
const N0 = full(nameHold(F_CHEST));
const CHEST_POS = keyed([[F_CHEST, N0.pos], [F_CHEST + 16, CHEST2.pos]]);
const CHEST_LOOK = keyed([[F_CHEST, N0.look], [F_CHEST + 8, [1.7, 1.25, -8.6]], [F_CHEST + 16, CHEST2.look]]);
const chestShot: ShotFn = (f) => (f >= F_CHEST + 16 ? { ...chestHold(f), blur: 0.6 } : { pos: CHEST_POS(f), look: CHEST_LOOK(f), fov: lerpN(N0.fov, CHEST2.fov ?? 44, smooth((f - F_CHEST) / 16)), roll: rollAt(f, 0.03, F_CHEST + 2, 7, F_CHEST + 10, 8), blur: 0.6 });
// the moth: out of the chest, up past the treasurer's face, across to the Sultan's nose, a loop, away
const T_MOTH0 = T_RUN + 0.08, T_MOTH1 = T_SO + 0.35;
const MOTH_PATH: V3[] = [
  [CHEST_IN[0], 0.32, CHEST_IN[2]], [3.05, 1.05, -7.3], [2.72, 1.58, -6.98], [1.9, 1.95, -7.7], [0.95, 1.8, -8.9],
  [0.32, 1.62, -9.45], [0.16, 1.56, -9.52], [0.02, 1.64, -9.5], [0.2, 1.7, -9.46], [-0.4, 2.3, -9.2], [-1.5, 3.3, -8.4],
];
const mothAt = (t: number): V3 => {
  const n = MOTH_PATH.length - 1, x = clamp01((t - T_MOTH0) / (T_MOTH1 - T_MOTH0)) * n;
  const i = Math.min(n - 1, Math.floor(x)), u = x - i, P0 = MOTH_PATH[Math.max(0, i - 1)], P1 = MOTH_PATH[i], P2 = MOTH_PATH[i + 1], P3 = MOTH_PATH[Math.min(n, i + 2)];
  const cr = (a: number, b: number, c: number, d: number) => 0.5 * (2 * b + (-a + c) * u + (2 * a - 5 * b + 4 * c - d) * u * u + (-a + 3 * b - 3 * c + d) * u * u * u);
  return [cr(P0[0], P1[0], P2[0], P3[0]), cr(P0[1], P1[1], P2[1], P3[1]), cr(P0[2], P1[2], P2[2], P3[2])];
};
/** the moth reaches the Sultan's nose (path point 6 of 10) */
const T_NOSE = T_MOTH0 + (6 / (MOTH_PATH.length - 1)) * (T_MOTH1 - T_MOTH0);
const MCU2: View = eyeLine({ pos: [0.75, 1.62, -4.9], look: [0.06, 1.52, -9.75], fov: 30 }, SUL_EYE, 0.39);
const F_PAN = Fs(T_MOTH0) + 9;

// =====================================================================================================================
// 1.3 the seal, the decree, the court nods
// =====================================================================================================================
const T_SLAM = T_STAMPS - 2 / FPS;
const T_BOUNCE1 = T_SLAM + 0.05, T_BCATCH = T_NAME - 0.12;      // the stamped coin hops into his right hand
const T_DFLICK = T_MAKES - 0.36, T_DREL = T_MAKES - 0.05;       // the decree flick: cocked .. released
const T_BOOM1 = T_LAW + 0.02, T_BOOM2 = T_LAWE + 0.12;            // BOOM on "law", BOOM in the pause after it
const T_TOSS0 = T_NOW + 0.06, T_TOSS = T_L3E - 0.02, T_TCATCH = T_TREAS + 0.06; // the toss to the treasurer
/** 1.3 lens path (frames): the slam MCU, a slow drift left and down to a low frontal (the decree tumbles down the steps
 *  toward the lens, 4 deg dutch), then up and back to a medium-wide frontal for the court's nod; all inside the clear
 *  throne bay (x -0.5..1.2, z -5.6..-3.4: no pillars, the mint corner out of frame) */
const F_ORB = Fs(T_STAMPS) + 3;
/** a dais key aimed by the framing rule (his eyes at `frac` of the frame height) */
const daisLook = (pos: V3, look: V3, fov: number, frac: number) => eyeLine({ pos, look, fov }, SUL_EYE, frac).look;
const DAIS_POS = keyed([[F_ORB, MCU2.pos], [Fs(T_NAME), [0.32, 1.42, -4.75]], [Fs(T_MAKES), [0.3, 1.12, -4.5]], [Fs(T_LAW) - 2, [0.24, 0.98, -4.3]], [Fs(T_SILVER3), [0.3, 1.55, -4.15]], [Fs(T_L3E), [0.33, 1.8, -4.3]]]);
const DAIS_LOOK = keyed([[F_ORB, MCU2.look], [Fs(T_NAME), daisLook([0.32, 1.42, -4.75], [0.05, 1.42, -9.7], 34, 0.4)], [Fs(T_MAKES), [0.0, 1.12, -9.2]], [Fs(T_LAW) - 2, [0.0, 0.88, -8.6]],
  [Fs(T_SILVER3), daisLook([0.3, 1.55, -4.15], [0.0, 1.38, -9.7], 39, 0.4)], [Fs(T_L3E), daisLook([0.33, 1.8, -4.3], [0.0, 1.52, -10.0], 38, 0.41)]]);
const DAIS_FOV = (f: number) => (f < Fs(T_NAME) ? lerpN(MCU2.fov ?? 30, 34, smooth((f - F_ORB) / (Fs(T_NAME) - F_ORB))) : f < Fs(T_LAW) ? lerpN(34, 40, smooth((f - Fs(T_NAME)) / (Fs(T_LAW) - Fs(T_NAME)))) : lerpN(40, 38, smooth((f - Fs(T_LAW)) / (Fs(T_L3E) - Fs(T_LAW)))));
const orbitShot: ShotFn = (f) => {
  // the 4 deg dutch glides in on "makes a law", out after "now"; a slam punch-in (zoom) on "stamps"
  const roll = rollAt(f, -0.07, Fs(T_MAKES) - 4, 16, Fs(T_NOW), 16);
  const slam = f >= Fs(T_SLAM) ? Math.exp(-(f - Fs(T_SLAM)) / 5) : 0;
  return { pos: DAIS_POS(f), look: DAIS_LOOK(f), roll, fov: DAIS_FOV(f) * (1 - 0.08 * slam) };
};
// the decree: flung from his left hand, lands on the mattress, rolls off the front, tumbles down the two steps
const DAIS_H = 0.55, MAT_TOP = SUL[1], STEP1 = 0.367, STEP2 = 0.183;
type Seg = { z0: number; z1: number; y: number; up?: boolean };
/** the paper's resting segments (front of the dais at z -8.2; the steps' treads; the floor), south = +z */
const DECREE: Seg[] = [
  { z0: -9.3, z1: -8.45, y: MAT_TOP + 0.006 }, { z0: -8.45, z1: -8.45, y: MAT_TOP, up: true }, { z0: -8.45, z1: -8.2, y: DAIS_H + 0.007 },
  { z0: -8.2, z1: -8.2, y: DAIS_H, up: true }, { z0: -8.2, z1: -7.85, y: STEP1 + 0.007 }, { z0: -7.85, z1: -7.85, y: STEP1, up: true },
  { z0: -7.85, z1: -7.5, y: STEP2 + 0.007 }, { z0: -7.5, z1: -7.5, y: STEP2, up: true }, { z0: -7.5, z1: -6.85, y: 0.012 },
];
const DX = -0.05;                                                       // the decree runs down the middle of the steps
const DROP: Record<number, number> = { 1: MAT_TOP - DAIS_H, 3: DAIS_H - STEP1, 5: STEP1 - STEP2, 7: STEP2 };
/** paper length laid along the segments (a riser's length is its drop) */
const segLen = (i: number) => (DECREE[i].up ? DROP[i] : DECREE[i].z1 - DECREE[i].z0);
const PAPER = DECREE.reduce((a, _, i) => a + segLen(i), 0);
const T_LAND = T_DREL + 0.28, T_DEND = T_LAWE + 0.22;                 // on the mattress .. fully unrolled on the floor
/** paper laid (m) at story time t: rolls fast, decelerating at the end */
const laid = (t: number) => PAPER * (1 - (1 - clamp01((t - T_LAND) / (T_DEND - T_LAND))) ** 1.7);
/** where the roll is when `s` metres are laid: [point on the path, segment index, local u] */
const pathAt = (s: number): { p: V3; i: number } => {
  let acc = 0;
  for (let i = 0; i < DECREE.length; i++) {
    const L = segLen(i), g = DECREE[i];
    if (s <= acc + L || i === DECREE.length - 1) {
      const u = clamp01((s - acc) / Math.max(1e-4, L));
      return { p: g.up ? [DX, g.y - u * DROP[i], g.z0] : [DX, g.y, g.z0 + u * (g.z1 - g.z0)], i };
    }
    acc += L;
  }
  return { p: [DX, 0.012, -6.85], i: DECREE.length - 1 };
};
const ROLL_R0 = 0.055, ROLL_R1 = 0.024;
/** the roll's centre at story time t (null after it ran out), its radius and spin angle */
const decreeRoll = (t: number, rel: V3): { p: V3; r: number; ang: number } | null => {
  if (t < T_DREL || t > T_DEND + 0.05) return null;
  const s = laid(t), r = lerpN(ROLL_R0, ROLL_R1, s / PAPER);
  if (t < T_LAND) return { p: hopAt(rel, [DX, MAT_TOP + ROLL_R0, DECREE[0].z0], T_DREL, T_LAND, t), r, ang: (t - T_DREL) * 18 };
  const q = pathAt(s), g = DECREE[q.i];
  // over a riser the roll falls off the edge a little ahead of the paper (it is round)
  const p: V3 = g.up ? [q.p[0], q.p[1] + r, q.p[2] + r * 0.9] : [q.p[0], q.p[1] + r, q.p[2]];
  return { p, r, ang: s / Math.max(0.02, r) };
};
const paperTile = (k: number, last: boolean) => (p: Pen) => {
  const g = p.g, W2 = 256, H2 = 128;
  g.fillStyle = "#f4e8c8"; g.fillRect(0, 0, W2, H2);
  g.fillStyle = "#e8d6aa"; g.fillRect(0, 0, 14, H2); g.fillRect(W2 - 14, 0, 14, H2);
  g.strokeStyle = "#c9a24a"; g.lineWidth = 3; g.beginPath(); g.moveTo(18, 0); g.lineTo(18, H2); g.moveTo(W2 - 18, 0); g.lineTo(W2 - 18, H2); g.stroke();
  g.strokeStyle = "#4a3030"; g.lineWidth = 4; g.lineCap = "round";
  for (let j = 0; j < 3; j++) {
    const y = 26 + j * 36 + (k % 2) * 6; g.beginPath();
    for (let x = 34; x <= W2 - 34; x += 6) { const yy = y + Math.sin(x * 0.13 + k * 1.7 + j * 2.3) * 3 - ((x + k * 13) % 41 < 4 ? 5 : 0); if (x === 34) g.moveTo(x, yy); else g.lineTo(x, yy); }
    g.stroke();
    g.fillStyle = "#4a3030"; g.beginPath(); g.arc(60 + ((k * 37 + j * 53) % 130), y - 9, 2.6, 0, Math.PI * 2); g.fill();
  }
  if (last) { g.fillStyle = "#b3202c"; g.beginPath(); g.arc(W2 / 2, H2 - 34, 22, 0, Math.PI * 2); g.fill(); g.strokeStyle = "#7a1420"; g.lineWidth = 4; g.beginPath(); g.arc(W2 / 2, H2 - 34, 13, 0.4, 5.6); g.stroke(); }
  g.strokeStyle = INK; g.lineWidth = 5; g.strokeRect(2, -4, W2 - 4, H2 + 8);
};
const rollDraw = (a: number) => (p: Pen) => {
  // the rolled decree seen side-on: a cream cylinder with gold end caps; the red tie and the curl of the paper turn
  // round it with the roll (a = spin in quarters)
  const g = p.g, W2 = 256, H2 = 64, cy = H2 / 2, ph = (a / 8) * Math.PI * 2;
  g.lineJoin = "round";
  g.fillStyle = INK; g.beginPath(); g.roundRect(14, 6, W2 - 28, H2 - 12, 22); g.fill();
  const gr = g.createLinearGradient(0, 8, 0, H2 - 8); gr.addColorStop(0, "#fffaf0"); gr.addColorStop(0.5, "#f1e2bf"); gr.addColorStop(1, "#c9b88e");
  g.fillStyle = gr; g.beginPath(); g.roundRect(19, 11, W2 - 38, H2 - 22, 17); g.fill();
  for (let j = 0; j < 3; j++) { const y = cy + Math.sin(ph + j * 2.1) * 13; if (Math.cos(ph + j * 2.1) > -0.2) { g.strokeStyle = "rgba(150,120,80,0.7)"; g.lineWidth = 2.5; g.beginPath(); g.moveTo(30, y); g.lineTo(W2 - 30, y); g.stroke(); } }
  const by = cy + Math.sin(ph) * 14;
  if (Math.cos(ph) > -0.3) { g.fillStyle = "#c8283a"; g.fillRect(W2 / 2 - 7, Math.max(11, by - 9), 14, 18); }
  for (const x of [12, W2 - 12]) { g.fillStyle = INK; g.beginPath(); g.ellipse(x, cy, 13, 26, 0, 0, Math.PI * 2); g.fill(); g.fillStyle = "#f2c14e"; g.beginPath(); g.ellipse(x, cy, 9, 21, 0, 0, Math.PI * 2); g.fill(); }
};
/** the decree: the roll card + the paper tiles laid flat on the mattress, the steps and the floor (risers upright) */
const drawDecree = (out: Stage, t: number, rel: V3) => {
  if (t < T_DREL) return;
  const s = laid(t), TILE = 0.16, WIDTH = 0.42;
  if (t >= T_LAND) {
    let acc = 0;
    DECREE.forEach((g, i) => {
      const L = segLen(i), n = Math.max(1, Math.round(L / TILE));
      for (let j = 0; j < n; j++) {
        const a0 = acc + (j / n) * L, a1 = acc + ((j + 1) / n) * L;
        if (s < a1 - 0.02) continue;                                     // a tile shows once the roll has passed it
        const k = i * 7 + j, last = i === DECREE.length - 1 && j === n - 1 && s >= PAPER - 0.01, mid = (a0 + a1) / 2 - acc;
        const draw = paperTile(k % 6, last), key = `scA_decree|${k % 6}|${last ? 1 : 0}`;
        if (g.up) out.fx.push({ key, cw: 256, ch: 128, draw, x: DX, y: g.y - (mid / L) * DROP[i], z: g.z0 + 0.006, w: WIDTH, h: L / n + 0.012, yawOnly: true });
        else out.fx.push({ key, cw: 256, ch: 128, draw, x: DX, y: g.y, z: g.z0 + mid, w: WIDTH, h: L / n + 0.012, flat: true });
      }
      acc += L;
    });
  }
  const r = decreeRoll(t, rel);
  if (r) {
    const a = Math.round(((r.ang / (Math.PI * 2)) * 8) % 8 + 8) % 8;
    out.fx.push({ key: `scA_roll|${a}`, cw: 256, ch: 64, draw: rollDraw(a), x: r.p[0], y: r.p[1], z: r.p[2], w: WIDTH + 0.05, h: r.r * 2.6 });
  }
};

// =====================================================================================================================
// 1.4 the treasurer, the pot, the servant's wipe
// =====================================================================================================================
const TMCU: View = eyeLine({ pos: [-0.05, 1.62, -3.6], look: [2.48, 1.37, -6.85], fov: 38 }, TRE_EYE, 0.37);
const T_FLIPBACK = T_THIS4 + 0.12, T_SCATCH = T_BUT + 0.02;      // the treasurer flips the coin back (under the wipe)
const F_WIPE = Fs(T_L4E) + 4;                                     // the servant crosses the frame centre here
// low and looking up at him (chin up, hmph), his eyes on the framing rule's line
const FOLD: View = eyeLine({ pos: [-0.22, 1.08, -5.3], look: [0.02, 1.45, -9.75], fov: 33 }, SUL_EYE, 0.38);
/** the treasurer's card axes as the MCU sees them: screen right, and toward the lens (ground plane) */
const TRE_R: V3 = v3.norm([TMCU.pos[2] - TRE_FACE[2], 0, TRE_FACE[0] - TMCU.pos[0]]);
const TRE_C: V3 = v3.norm([TMCU.pos[0] - TRE_FACE[0], 0, TMCU.pos[2] - TRE_FACE[2]]);
/** the HEAD-SIZED copper pot (CAST's degchi at scale 2.6) rises into frame on "make" and settles RIGHT BESIDE the coin
 *  (just under it, on the same side of his face: same colour, same shine), holds still through "pots", then bobs
 *  like a scale pan while he weighs the two ("out of this"). This is the hand's target; the pot hangs round it. */
const POT_HOLD: V3 = v3.add(v3.add(TRE, v3.mul(TRE_R, -0.23)), v3.add(v3.mul(TRE_C, 0.18), [0, 0.98, 0]));
const POT_LOW: V3 = v3.add(v3.add(TRE, v3.mul(TRE_R, 0.24)), v3.add(v3.mul(TRE_C, 0.1), [0, 0.6, 0]));
const POT_AT = (t: number): V3 => {
  const bob = 0.035 * Math.sin((t - T_OUT4 - 0.1) * 2 * Math.PI * 2.2) * envT(t, T_OUT4 + 0.05, T_OUT4 + 0.15, T_L4E - 0.1, T_L4E + 0.1);
  const p = v3.lerp(POT_LOW, POT_HOLD, win(t, T_MAKE4 - 0.05, T_COOK + 0.05));
  return [p[0], p[1] + bob, p[2]];
};
/** CAST's copper degchi at head size, for "we make cooking pots out of this" */
reg("scA_potHead", (p, x, y, u, o) => PROPS.get("pot")!(p, x, y, u, { ...o, scale: 2.6 }));

// =====================================================================================================================
// 1.5 the flick into the sky (seam 1: the coin flies along the hall's COIN_PATH)
// =====================================================================================================================
const T_FLICK0 = T_THEN - 0.05, T_REL = T_SOMETHING + 0.12;       // cocked on "Then", released on "something"
// COIN_PATH by arc length (its points are uneven): s(m) -> u
const ARC = (() => {
  const N = 400, s: number[] = [0];
  let prev = coinPathAt(0);
  for (let i = 1; i <= N; i++) { const p = coinPathAt(i / N); s.push(s[i - 1] + Math.hypot(p[0] - prev[0], p[1] - prev[1], p[2] - prev[2])); prev = p; }
  return { N, s };
})();
const uOfS = (sm: number) => {
  const s = ARC.s, N = ARC.N;
  if (sm <= 0) return 0;
  if (sm >= s[N]) return 1;
  let lo = 0, hi = N;
  while (hi - lo > 1) { const m = (lo + hi) >> 1; if (s[m] < sm) lo = m; else hi = m; }
  return (lo + (sm - s[lo]) / Math.max(1e-6, s[hi] - s[lo])) / N;
};
/** metres flown along COIN_PATH x frames after the release: a flick that slows as it climbs */
const flownAt = (x: number) => 42 * (1 - Math.exp(-Math.max(0, x) / 75));
let relMemo: V3 | null = null;
/** the release point: his thumb at the flick, seen from the fold MCU */
const relPoint = (): V3 => relMemo ??= tipAt(camInfoOf(FOLD), sultanPut(T_REL), T_REL);
/** SEAM 1 (outgoing side): the flicked coin at film frame f (the TRANSITIONS pass locks the court -> village dissolve on
 *  it; MatchObj-ready). Pure in frames. */
export const skyCoin = (f: number): V3 => {
  const x = f - Fs(T_REL), p = coinPathAt(uOfS(flownAt(x))), r = relPoint(), k = 1 - smooth(x / 10);
  // the first metres blend from his thumb onto the path (the path starts a little off his hand)
  return [p[0] + (r[0] - coinPathAt(0)[0]) * k, p[1] + (r[1] - coinPathAt(0)[1]) * k, p[2] + (r[2] - coinPathAt(0)[2]) * k];
};
export const SKY_COIN_R = 0.075;
const flyFollow = follow((f) => skyCoin(Math.max(f, Fs(T_REL))), {
  offset: (f) => v3.lerp(v3.sub(FOLD.pos, relPoint()), [-2.35, -0.95, 0.75], glide((f - Fs(T_REL) + 2) / 36)),
  lag: 7.5, lookLag: 5.5, r: SKY_COIN_R,
  fov: (f) => lerpN(FOLD.fov ?? 33, 46, smooth((f - Fs(T_REL)) / 36)),
  roll: (f) => -0.07 * Math.sin(Math.PI * clamp01((f - Fs(T_REL) + 4) / 40)),
});

// =====================================================================================================================
// CAMERA
// =====================================================================================================================
const WIPE_KEY = whipKey(F_WIPE - 5, 10, arcHold(FOLD, F_WIPE + 4, Fs(T_REL) - F_WIPE, 8, 0.07, -2), { ramp: 0.3 });
/** the shot's keys (the servant's track is added below: his path rides this raw lens) */
const KEYS1: Key[] = [
  { f: S.a, s: hookShot },                                                              // macro -> crane -> MCU push
  { f: F_REV, dur: 1, s: revealShot },                                                   // 1.2 crane up and back
  { f: F_NAME, dur: 28, s: nameHold, ease: glide },                                     // push in to him on his NAME
  { f: F_CHEST, dur: 3, s: chestShot, ease: glide },                                     // whip right to the chest
  whipKey(F_PAN, 22, vpv(MCU2, F_PAN + 26, 0.0016), { ramp: 0.38 }),                    // pan with the moth to his nose
  { f: F_ORB - 1, dur: 10, s: orbitShot },                                                // 1.3 the dais orbit
  whipKey(Fs(T_TOSS) - 1, 15, arcHold(TMCU, Fs(T_TCATCH), Fs(T_L4E) - Fs(T_TCATCH), -11, 0.06, 2), { ramp: 0.3 }), // 1.4 whip after the coin
  WIPE_KEY,                                                                               // whip behind the servant
  { f: Fs(T_REL) - 3, dur: 20, path: "turn", s: flyFollow, ease: glide, fly: true }, // 1.5 after the coin, out
];
export const CAMS: Record<number, Key[]> = {
  1: KEYS1.map((k) => (k === WIPE_KEY ? { ...k, s: withLens(k.s, (f) => (f >= F_WIPE - 16 && f < F_WIPE + 12 ? { track: servantEye(f), trackR: 0.45 } : {})) } : k)),
};
export const DOF: Dof[] = [
  { f: S.a, cInf: 15 },
  { f: C0 + 2, dur: 16, cInf: 10 },
  { f: F_REV + 2, dur: 16, cInf: 1 },
  { f: F_NAME + 8, dur: 20, cInf: 7 },
  { f: F_CHEST + 4, dur: 12, cInf: 8 },
  { f: F_PAN + 8, dur: 14, cInf: 11 },
  { f: F_ORB + 30, dur: 30, cInf: 6 },
  { f: Fs(T_TOSS) + 6, dur: 10, cInf: 11 },
  { f: F_WIPE - 14, dur: 4, cInf: 3, focus: (f) => servantEye(f) },                  // the servant crossing is sharp
  { f: F_WIPE + 9, dur: 8, cInf: 11 },
  { f: Fs(T_REL) + 6, dur: 16, cInf: 0 },
];
export const KICKS: Kick[] = [[S1, 0.75], [S2, 0.9], [T_CATCH, 0.3], [T_SLAM, 1.25], [T_BOOM1, 0.65], [T_BOOM2, 0.7], [T_REL, 0.35]];
/** the shot's raw lens at frame f (no kicks): for catches, wipes and the moth's pan */
const cam1 = (f: number) => runKeys(KEYS1, f);

// =====================================================================================================================
// ACTING
// =====================================================================================================================
// ---------------- the Sultan ----------------
const SK: ActKey[] = [
  // 1.1 watching the die, eyes on the popping coin, the snatch, hot!, the lie
  { t: -1, a: { mode: "heels", pose: "stand", expr: "smug", turn: -0.15, nod: 0.1, lookAt: DIE } },
  { t: S2 - 0.05, a: { expr: "grin", nod: -0.12, brow: 1.5 } },
  { t: T_CATCH - 0.24, a: { pose: "raise", side: 1, hold: null, expr: "evil_grin", nod: -0.25, lean: -2 }, dur: 5 },
  { t: T_CATCH + LEADS, a: { hold: "coin", expr: "hot_ouch", brow: 2.5 }, snap: true },
  { t: T_JUG, a: { pose: "juggle", hold: "coin", lean: 0, nod: 0.05 }, dur: 4 },
  { t: T_COINUP, a: { pose: "coin_up", side: 1, hold: "coin", expr: "proud", nod: -0.24, tilt: -5, turn: 0.08, lookAt: "cam", brow: 0 }, dur: 8 },
  { t: T_IT - 0.04, a: { expr: "talk_smile", talk: "mime", turn: 0.2, tilt: 4, nod: -0.12, brow: 1.5 } },
  { t: T_SILVER1 - 0.06, a: { expr: "grin", talk: false, turn: 0.32, tilt: -3, nod: -0.05, brow: 0, lookAt: [SUL[0] + 0.33, 1.62, SUL[2] + 0.05] } },
  { t: T_L1E + 0.05, a: { expr: "sly_wink", turn: 0.12, lookAt: "cam" } },
  { t: T_L1E + 0.42, a: { expr: "smug" } },
  // 1.2 the coin raised high on his name (a drum roll), then put down on the mattress for the seal
  { t: T_SULTAN2 - 0.1, a: { pose: "raise", side: 1, hold: "coin", expr: "proud", nod: -0.3, lean: -2.5, tilt: -4, turn: 0, lookAt: "cam" }, dur: 9 },
  { t: T_TUG, a: { expr: "confident", tilt: 3 } },
  { t: T_RUN - 0.25, a: { pose: "stand", hold: null, expr: "smug", lean: 0, nod: 0, tilt: 0 }, dur: 8 },
  { t: T_NOSE - 0.45, a: { expr: "nervous", brow: 2, nod: 0.05 } },
  { t: T_NOSE + 0.12, a: { expr: "puffed", brow: -1 } },
  { t: T_NOSE + 0.42, a: { expr: "stern", brow: 0 } },
  // 1.3 the seal, the slam, his name on copper, the decree flung, "this is silver now"
  { t: T_SO - 0.12, a: { pose: "raise", side: -1, hold: "seal", expr: "fierce", lean: 3, nod: -0.12, lookAt: MAT_COIN }, dur: 6 },
  { t: T_SLAM - 0.04, a: { expr: "angry", lean: -1, nod: 0.25 }, dur: 3 },
  { t: T_SLAM + 0.3, a: { expr: "grin", nod: -0.1 } },
  { t: T_BCATCH - 0.06, a: { pose: "coin_up", side: 1, hold: "coin", hold2: "seal", expr: "proud", nod: -0.2, lean: 0, lookAt: "cam" }, dur: 6 },
  { t: T_COPPER3, a: { expr: "smug", turn: 0.15 } },
  { t: T_DFLICK - 0.06, a: { pose: "flick", side: -1, hold: "scroll", hold2: "coin", expr: "fierce", nod: 0, turn: -0.05 }, dur: 5 },
  { t: T_DREL + LEADS, a: { hold: null }, snap: true },
  { t: T_DREL + 0.08, a: { expr: "smug", nod: 0.18, turn: 0.1, tilt: 4 } },
  { t: T_THIS3 - 0.08, a: { pose: "coin_up", side: 1, hold: "coin", hold2: null, expr: "fierce", talk: "mime", nod: -0.22, tilt: -3, turn: -0.06, lookAt: "cam" }, dur: 7 },
  { t: T_SILVER3 - 0.03, a: { expr: "proud", nod: -0.34 } },
  { t: T_NOW, a: { expr: "smug" } },
  { t: T_TOSS0, a: { pose: "flick", side: 1, hold: "coin", talk: false, expr: "smug", turn: 0.3 }, dur: 4 },
  { t: T_TOSS + LEADS, a: { hold: null }, snap: true },
  { t: T_TOSS + 0.1, a: { pose: "hips", expr: "smug", nod: -0.15, turn: 0.35, lookAt: TRE_FACE }, dur: 8 },
  // 1.4 (mostly off screen) waiting, then catches the coin back blind and folds his arms
  { t: T_POTS, a: { expr: "side_eye", brow: -1 } },
  // 1.5 doesn't budge; the flick
  { t: T_SCATCH - 0.08, a: { pose: "fold", hold: null, expr: "hmph", nod: -0.34, tilt: -5, turn: -0.18, lean: -1, lookAt: "cam" }, dur: 8 },
  { t: T_DOESNT, a: { turn: -0.42, tilt: -7 }, dur: 9 },
  { t: T_BUDGE + 0.2, a: { turn: -0.2, tilt: -4 } },
  { t: T_FLICK0 - 0.18, a: { pose: "flick", side: 1, hold: "coin", expr: "sly_wink", nod: -0.08, turn: 0.04, tilt: 0, lean: 0, lookAt: "cam" }, dur: 7 },
  { t: T_REL - 0.12, a: { expr: "evil_grin" } },
  { t: T_REL + LEADS, a: { hold: null }, snap: true },
  { t: T_REL + 0.1, a: { expr: "awe", nod: -0.42, turn: 0.22 } },
  { t: T_HAPPENS, a: { expr: "smug", nod: -0.5 } },
];
const SB: Beat[] = [
  { t: S1, kind: "jolt", amp: 0.4 },
  { t: T_CATCH, kind: "squash", amp: 0.9 },
  { t: T_CATCH + 0.04, kind: "hop", amp: 0.35, dur: 6 },
  { t: T_JUG + 0.22, kind: "hop", amp: 0.25, dur: 5 },
  { t: T_JUG + 0.5, kind: "jolt", amp: 0.7 },
  { t: T_ANN, kind: "nod", amp: -0.9 },
  { t: T_SILVER1, kind: "browLift", amp: 1.3, dur: 14 },
  { t: T_SULTAN2, kind: "squash", amp: 0.5 },
  { t: T_MUH, kind: "nod", amp: -0.8 }, { t: T_TUG, kind: "browLift", amp: 1, dur: 12 },
  { t: T_SLAM, kind: "squash", amp: 1.4 },
  { t: T_NAME, kind: "nod", amp: -0.9 },
  { t: T_DREL - 0.05, kind: "jolt", amp: 0.5 },
  ...speechBeats(T_THIS3, T_L3E, 1.1, 3),
  { t: T_THIS3, kind: "point", target: [-3.1, 1.4, -9.5], side: -1, dur: Math.round(Fs(T_NOW - T_THIS3)) + 10 },
  { t: T_SILVER3, kind: "browLift", amp: 1.3, dur: 12 },
  { t: T_NOW, kind: "nod", amp: 1.3 },
  { t: T_TOSS, kind: "jolt", amp: 0.4 },
  { t: T_SCATCH, kind: "squash", amp: 0.5 },
  { t: T_SULTAN5, kind: "nod", amp: -1.0 },
  { t: T_DOESNT + 0.15, kind: "headShake", amp: 0.45, dur: 16 },
  { t: T_BUDGE - 0.05, kind: "squash", amp: 0.5 },
  { t: T_BUDGE, kind: "nod", amp: 1.4 }, { t: T_BUDGE + 0.05, kind: "squash", amp: 0.6 },
  { t: T_THEN, kind: "browLift", amp: 1, dur: 12 },
  { t: T_REL - 0.03, kind: "jolt", amp: 0.7 },
];
/** the slam: the seal hand driven down onto the coin on the mattress (2 frames down, a short hold, back up) */
const slamReach = (t: number) => {
  const x = (t - T_SLAM) * FPS;
  if (x < -3 || x > 12) return 0;
  return x < 0 ? (1 + x / 3) ** 0.5 * 0 + Math.max(0, 1 + x / 3) ** 2 : x < 6 ? 1 : 1 - smooth((x - 6) / 6);
};
/** the weeble: nudged on "doesn't", he rocks about his base and comes back upright (degrees of card lean) */
const weeble = (t: number) => {
  const x = t - (T_DOESNT + 0.05);
  return x < 0 ? 0 : 24 * Math.exp(-x * 2.2) * Math.sin(x * 2 * Math.PI * 1.5);
};
const sultanAct = (t: number): Act => {
  const a = track(t, SK, {}, SB);
  a.lean = (a.lean ?? 0) + weeble(t);
  // cyclic / timed body phases
  if (a.pose === "juggle") a.k = (t - T_JUG) * 3.4;
  if (a.pose === "flick") {
    const [f0, f1] = t < T_TOSS0 - 0.5 ? (t < T_THIS3 ? [T_DFLICK, T_DREL] : [T_FLICK0, T_REL]) : t < T_BUT ? [T_TOSS0, T_TOSS] : [T_FLICK0, T_REL];
    a.k = clamp01((t - f0) / Math.max(0.05, f1 - f0)) * 0.47 + Math.max(0, t - f1) * 1.4;
  }
  const sr = slamReach(t);
  if (sr > 0.001) a.reach = { side: -1, at: [MAT_COIN[0], MAT_COIN[1] + 0.13, MAT_COIN[2]], amt: sr };
  // eyes on what flies
  if (t > S2 - 0.1 && t < T_CATCH) a.lookAt = hookCoin(t);
  if (t > T_NOSE - 0.55 && t < T_NOSE + 0.12) a.lookAt = mothAt(t);
  if (t > T_DREL && t < T_LAWE) { const r = decreeRoll(t, DREL_P()); if (r) a.lookAt = r.p; }
  if (t > T_REL + 0.05 && t < T_HAPPENS + 0.6) a.lookAt = skyCoin(Fs(t));
  return a;
};
const sultanPut = (t: number): Put => ({ who: T.sultan, p: SUL, a: sultanAct(t) });
let drelMemo: V3 | null = null;
/** where the decree leaves his left hand */
const DREL_P = (): V3 => drelMemo ??= tipAt(camInfoOf(full(orbitShot(Fs(T_DREL)))), sultanPut(T_DREL - 1 / FPS), T_DREL - 1 / FPS);

// ---------------- the treasurer ----------------
const TK: ActKey[] = [
  { t: -1, a: { expr: "deadpan", pose: "stand", lookAt: SUL_FACE, turn: -0.25 } },
  { t: S2, a: { expr: "side_eye", brow: -1.2 } },
  { t: T_SILVER1, a: { expr: "deadpan", tilt: -5 }, dur: 10 },
  { t: T_SULTAN2, a: { expr: "smile_closed", nod: 0.25, tilt: 0 }, dur: 10 },                 // a courtly bow
  { t: T_TUG + 0.1, a: { expr: "deadpan", nod: 0 } },
  // the chest: hand to the lid, flips it, looks in, looks at us
  { t: T_RUN - 0.62, a: { pose: "point", side: 1, expr: "deadpan", lookAt: CHEST_IN, turn: 0.3, lean: 2.5 }, dur: 8 },
  { t: T_RUN - 0.2, a: { pose: "stand", lean: 1.5, bend: 2 }, dur: 6 },
  { t: T_RUN + 0.25, a: { expr: "deadpan", lookAt: "cam", turn: 0.1, lean: 0, bend: 0, brow: -1.5 }, dur: 8 },
  { t: T_MOTH0 + 0.12, a: { lookAt: [2.75, 1.5, -7.0] } },
  { t: T_SILVER2 + 0.1, a: { lookAt: "cam", expr: "deadpan" } },
  { t: T_SO, a: { lookAt: SUL_FACE, turn: -0.3, brow: -0.8 } },
  { t: T_SLAM, a: { expr: "side_eye", brow: -1.5 } },
  { t: T_LAW, a: { expr: "deadpan", tilt: -4 } },
  { t: T_SILVER3, a: { expr: "eyeroll" }, dur: 5 },
  { t: T_NOW + 0.1, a: { expr: "deadpan", tilt: 0 } },
  // 1.4 the catch, the long flat stare, the scoff, the line, the pot
  { t: T_TCATCH - 0.12, a: { pose: "coin_up", side: -1, hold: "coin", expr: "deadpan", turn: -0.1, lookAt: TCOIN }, dur: 4 },
  { t: T_STARES, a: { expr: "deadpan", brow: -2.2, tilt: -6, nod: 0.12, turn: -0.18, hdx: -4 }, dur: 14 },
  { t: T_THE4, a: { brow: -2.8, tilt: -9, hdx: -7 }, dur: 16 },
  { t: T_COINE + 0.05, a: { expr: "scoff", brow: 0, tilt: 2, hdx: 0, nod: -0.1, turn: 0.1, lookAt: "cam" }, dur: 5 },
  { t: T_YOUR - 0.03, a: { expr: "deadpan", talk: true, turn: -0.42, tilt: 3, nod: 0.05, lookAt: SUL_FACE } },
  { t: T_MAJ, a: { expr: "talk_smile", brow: 1, nod: 0.3, bend: 3 }, dur: 8 },
  { t: T_MAJE, a: { expr: "deadpan", brow: -1, tilt: -2, nod: 0, bend: 0 }, dur: 8 },
  { t: T_WE - 0.03, a: { turn: 0.05, lookAt: "cam" } },
  { t: T_MAKE4 - 0.05, a: { hold2: "scA_potHead", expr: "talk_smile" }, dur: 6 },
  { t: T_COOK, a: { tilt: 5, turn: -0.12, lookAt: v3.add(POT_HOLD, [0, 0.12, 0]) } },
  { t: T_POTS, a: { expr: "deadpan", brow: 1.2, lookAt: v3.add(POT_HOLD, [0, 0.2, 0]) } },
  { t: T_OUT4, a: { expr: "smug", turn: 0.12, lookAt: "cam", brow: -0.5 } },
  { t: T_THIS4, a: { expr: "deadpan", tilt: -4 } },
  { t: T_FLIPBACK - 0.1, a: { pose: "flick", side: -1, hold: "coin", hold2: "scA_potHead", talk: false, turn: -0.35 }, dur: 4 },
  { t: T_FLIPBACK + LEADS, a: { hold: null }, snap: true },
  { t: T_FLIPBACK + 0.15, a: { pose: "stand", hold2: null, expr: "side_eye", lookAt: SUL_FACE } },
  { t: T_BUDGE, a: { expr: "deadpan" } },
  { t: T_REL + 0.1, a: { expr: "shock" } },
];
const TB: Beat[] = [
  { t: S2 + 0.1, kind: "browLift", amp: -0.8, dur: 16 },
  { t: T_SILVER1 + 0.25, kind: "headShake", amp: 0.3, dur: 14 },
  { t: T_RUN - 0.2, kind: "squash", amp: 0.4 },
  { t: T_SLAM, kind: "jolt", amp: 0.5 },
  { t: T_SILVER3 + 0.05, kind: "eyeroll", amp: 1, dur: 18 },
  { t: T_TCATCH, kind: "squash", amp: 0.4 },
  { t: T_COINE + 0.06, kind: "eyeroll", amp: 1, dur: 18 },
  { t: T_COINE + 0.04, kind: "nod", amp: -1.0 },
  ...speechBeats(T_YOUR, T_L4E, 1.2, 7),
  { t: T_MAJ, kind: "browLift", amp: 1.1, dur: 12 },
  { t: T_COOK, kind: "browLift", amp: 1.2, dur: 10 },
  { t: T_POTS, kind: "squash", amp: 0.8 },
  { t: T_OUT4, kind: "headShake", amp: 0.6, dur: 16 },
  { t: T_FLIPBACK, kind: "jolt", amp: 0.3 },
  { t: T_BUDGE + 0.1, kind: "shrug", amp: 0.8, dur: 20 },
];
const treasurerAct = (t: number): Act => {
  const a = track(t, TK, {}, TB);
  if (a.pose === "flick") a.k = clamp01((t - (T_FLIPBACK - 0.1)) / 0.12) * 0.47 + Math.max(0, t - T_FLIPBACK) * 1.4;
  // the pot rises beside the coin (reach of the screen-right arm)
  if (t > T_MAKE4 - 0.1 && t < T_FLIPBACK + 0.1) a.reach = { side: 1, at: POT_AT(t), amt: win(t, T_MAKE4 - 0.1, T_MAKE4 + 0.15) };
  // the long holds stay alive: his weight shifts from foot to foot, he leans in to stare the coin down (and snaps back
  // with the scoff), and his head rides the sway a beat behind
  const hold = envT(t, T_STARES - 0.3, T_STARES, T_FLIPBACK - 0.2, T_FLIPBACK);
  if (hold > 0.001) {
    const sw = Math.sin(((t - T_STARES) * 2 * Math.PI) / 2.3);
    a.lean = (a.lean ?? 0) + hold * 2.6 * sw;
    a.tilt = (a.tilt ?? 0) - hold * 2.2 * Math.sin(((t - T_STARES - 0.25) * 2 * Math.PI) / 2.3);
    a.bend = (a.bend ?? 0) + 6 * envT(t, T_STARES + 0.1, T_THE4 + 0.2, T_COINE - 0.05, T_COINE + 0.2);
    a.nod = (a.nod ?? 0) + 0.05 * envT(t, T_STARES + 0.1, T_THE4, T_COINE - 0.05, T_COINE + 0.2);
  }
  return a;
};
const treasurerPut = (t: number): Put => ({ who: T.treasurer, p: t < T_STAMPS ? TRE_CHEST : TRE, a: treasurerAct(t) });

// ---------------- the herald (nagara): a roll on the Sultan's name, BOOM-BOOM after "law" ----------------
const heraldK = (t: number) => {
  // drum phase k (the main stick hits on whole numbers, the other on halves): sticks up and waiting, a fast roll on the
  // name, an eased settle, waiting again, then the two booms. Continuous (the arms read k mod 1).
  const roll0 = T_SULTAN2 - 0.05, roll1 = T_TUG + 0.4, R = 7.2, k1 = 0.66 + (roll1 - roll0) * R, kHold = Math.ceil(k1) + 0.66;
  const b0 = T_BOOM1 - 0.3, base = kHold + 0.34;
  if (t < roll0) return 0.66;
  if (t < roll1) return 0.66 + (t - roll0) * R;
  if (t < roll1 + 0.3) return k1 + (kHold - k1) * smooth((t - roll1) / 0.3);
  if (t < b0) return kHold;
  if (t < T_BOOM1) return kHold + (base - kHold) * ((t - b0) / (T_BOOM1 - b0)) ** 2;
  if (t < T_BOOM2) return base + 0.5 * ((t - T_BOOM1) / (T_BOOM2 - T_BOOM1));
  return base + 0.5 + 0.16 * smooth((t - T_BOOM2) / 0.25);
};
const HK: ActKey[] = [
  { t: -1, a: { mode: "heels", pose: "drum", expr: "smile", lookAt: SUL_FACE, turn: 0.2 } },
  { t: T_SULTAN2 - 0.1, a: { expr: "puffed", nod: -0.1 } },
  { t: T_TUG + 0.45, a: { expr: "grin", nod: 0 } },
  { t: T_BOOM1 - 0.4, a: { expr: "puffed", brow: 2 } },
  { t: T_BOOM2 + 0.25, a: { expr: "grin", brow: 0 } },
  { t: T_REL + 0.1, a: { expr: "shock", lookAt: [6, 4, -6] } },
];
const HB: Beat[] = [{ t: T_BOOM1, kind: "squash", amp: 1 }, { t: T_BOOM2, kind: "squash", amp: 1 }, { t: T_SLAM, kind: "jolt", amp: 0.7 }];

// ---------------- the mint worker ----------------
const MK: ActKey[] = [
  { t: -1, a: { mode: "squat", pose: "hammer", expr: "puffed", lookAt: DIE, nod: 0.15 } },
  { t: S2 + 0.03, a: { expr: "shock", nod: -0.3 } },
  { t: T_CATCH + 0.2, a: { expr: "grin", nod: 0.1 } },
  { t: T_SLAM, a: { expr: "shock" } }, { t: T_SLAM + 0.5, a: { expr: "grin" } },
  { t: T_REL + 0.1, a: { expr: "awe" } },
];
// ---------------- the whisk bearer ----------------
const WK: ActKey[] = [
  { t: -1, a: { pose: "wave", side: 1, hold: "whisk", expr: "smile_closed" } },
  { t: T_SLAM, a: { expr: "shock" } }, { t: T_SLAM + 0.6, a: { expr: "smile_closed" } },
  { t: T_NOSE - 0.2, a: { expr: "nervous", lookAt: [0.1, 1.7, -9.5] } }, { t: T_NOSE + 0.6, a: { expr: "smile_closed" } },
];
/** the court nods in unison on "silver" and "now" (and flinches at the slam) */
const COURT_B: Beat[] = [{ t: T_SLAM + 0.02, kind: "jolt", amp: 0.8 }, ...nodAll(0, [T_SILVER3 + 0.02, T_NOW + 0.02], 1.5)];

// =====================================================================================================================
// the servant's wipe: he crosses the lens with his tower of copper pots
// =====================================================================================================================
/** the servant's eye height above his soles (m): his card rides the lens so his eyes stay at ~40 % of the frame */
const SERVANT_EYE = 1.42;
/** he crosses 1.4 m in front of the lens, right to left, carrying CAST's tower of shaded copper degchis (wobbling up
 *  past his head): his nervous face and the pots fill the frame while the lens whips from the treasurer to the Sultan */
const servantAt = wipeLens(cam1, F_WIPE, { dist: 1.4, speed: 0.1, dir: -1, drop: SERVANT_EYE - 0.09 });
const servantEye = (f: number): V3 => v3.add(servantAt(f), [0, SERVANT_EYE, 0]);

// =====================================================================================================================
// STAGE
// =====================================================================================================================
const guardAct = (t: number, i: number): Act => track(t, [{ t: -1, a: { expr: "stern", pose: "stand" } }, { t: T_REL + 0.15, a: { expr: "shock", lookAt: [8, 5, -6] } }], {}, COURT_B.map((b) => ({ ...b, amp: (b.amp ?? 1) * (0.8 + 0.3 * hh(i, 3)) })));
const courtAct = (t: number, i: number): Act => {
  const ex = (["smile", "smile_closed", "neutral", "smug", "smile", "nervous"] as const)[i % 6];
  return track(t, [
    { t: -1, a: { expr: ex, lookAt: SUL_FACE, turn: COURT[i][0] < 0 ? 0.3 : -0.3 } },
    { t: T_SLAM + 0.02, a: { expr: "shock" } }, { t: T_SLAM + 0.55, a: { expr: ex } },
    { t: T_SILVER3 - 0.05, a: { expr: "smile_closed" } }, { t: T_L3E + 0.2, a: { expr: ex } },
    { t: T_DOESNT + 0.1 * (i % 3), a: { expr: i % 2 ? "side_eye" : "nervous", lookAt: COURT[(i + 3) % 6], turn: i % 2 ? 0.35 : -0.35 } },
    { t: T_BUDGE + 0.4, a: { expr: ex, lookAt: SUL_FACE, turn: COURT[i][0] < 0 ? 0.3 : -0.3 } },
    { t: T_REL + 0.15 + 0.03 * i, a: { expr: "awe", lookAt: [8, 5, -6] } },
  ], {}, [...COURT_B, ...(i % 2 ? [{ t: T_SULTAN2 + 0.1, kind: "nod" as const, amp: 0.8 }, { t: T_BUDGE + 0.1, kind: "shrug" as const, amp: 0.9, dur: 18 }] : [{ t: T_DOESNT + 0.3, kind: "headShake" as const, amp: 0.4, dur: 16 }])]);
};

export const stage = (shot: ShotDef, t: number, f: number, cam: CamInfo, out: Stage) => {
  void shot;
  // ---------------- the Sultan ----------------
  const sp = sultanPut(t);
  const sul = act(out, cam, t, sp);
  // ---------------- the coin of the sequence ----------------
  const heat = { t0: S1, dur: 2.6, steam: true }, blank = { t0: T_SLAM + 1 / FPS, flash: false };
  if (t < T_CATCH) {
    // on the die (squashed by each strike), then the pop and the flight into his hand
    const p = hookCoin(t), fl = t >= S2;
    const sq = !fl ? Math.max(0, 1 - (t - lastStrike(t)) * FPS / 5) * (t >= S1 ? 1 : 0) : 0;
    const d = fl ? lerpN(0.085, 0.13, smooth((t - S2) / (T_CATCH - S2))) : 0.085;
    hero(out, { p, metal: "copper", d, face: fl ? "cam" : "up", flipDeg: fl ? (t - S2) * 1180 : 0, heat, stamp: blank, sx: 1 + 0.18 * sq, sy: 1 - 0.45 * sq, slot: 0 });
    if (fl) {
      const back = hookCoin(Math.max(S2, t - 0.09));
      goldTrail(out, back, p, 0.05, t, cam, { gain: 2.2 });
      if (t - S2 < 0.3) speedLines(out, p, t, cam, { t0: S2, t1: S2 + 0.3, size: 0.9, n: 10, radial: true, gain: 1.0 });
    }
  } else if (t < T_ITS + 0.55 && sul.fo?.hold === "coin") {
    // in his hand: juggled hot, held up, the silver lie
    heroOnTip(out, cam, sul, { heat, stamp: blank, slot: 0, shimmer: { t0: T_SILVER1 - 0.03, dur: 0.4, hold: 0.55, fade: 0.8, energy: true } });
  }
  if (t >= T_CATCH && t < T_COINUP) sweat(out, [SUL_FACE[0] - 0.2, SUL_FACE[1] + 0.12, SUL_FACE[2] + 0.05], t, cam, { t0: T_CATCH + 0.06, side: -1, size: 0.09, mode: "fly", n: 3, dur: 0.5 });
  // the coin lies on the mattress from the moment he puts it down, until the slam bounces it into his hand
  const stamp = { t0: T_SLAM + 1 / FPS, dur: 0.07, flash: true };
  if (t >= T_RUN - 0.05 && t < T_BOUNCE1) hero(out, { p: MAT_COIN, metal: "copper", d: 0.13, face: "up", stamp, slot: 0 });
  else if (t >= T_BOUNCE1 && t < T_BCATCH) {
    const to = tipAt(cam, sultanPut(T_BCATCH), T_BCATCH);
    hero(out, { p: hopAt([MAT_COIN[0], MAT_COIN[1] + 0.03, MAT_COIN[2]], toLens(cam, to, 0.045), T_BOUNCE1, T_BCATCH, t, 7), metal: "copper", d: 0.13, face: "cam", flipDeg: (t - T_BOUNCE1) * 1300, stamp, slot: 0 });
  } else if (t >= T_BCATCH && t < T_TOSS && sul.fo?.hold === "coin") {
    heroOnTip(out, cam, sul, { slot: 0, shimmer: { t0: T_SILVER3 - 0.02, dur: 0.38, hold: 0.45, fade: 0.7, energy: true } });
  }
  if (t >= T_SLAM - 0.02 && t < T_SLAM + 0.4) {
    impact(out, [MAT_COIN[0], MAT_COIN[1] + 0.08, MAT_COIN[2] + 0.1], 0.42, t, T_SLAM);
    puffs(out, [MAT_COIN[0], MAT_COIN[1], MAT_COIN[2] + 0.1], 0.55, t, T_SLAM, { n: 6, seed: 4, dur: 0.6 });
  }
  // ---------------- the treasurer + the coin's trips ----------------
  const tp = treasurerPut(t);
  const tre = act(out, cam, t, tp);
  if (t >= T_TOSS && t < T_TCATCH) {
    const from = tipAt(cam, sultanPut(T_TOSS - 1 / FPS), T_TOSS - 1 / FPS), to = toLens(cam, tipAt(cam, treasurerPut(T_TCATCH), T_TCATCH), 0.045);
    const p = hopAt(from, to, T_TOSS, T_TCATCH, t, 6);
    hero(out, { p, metal: "copper", d: 0.13, face: "cam", flipDeg: (t - T_TOSS) * 1500, slot: 0 });
    goldTrail(out, hopAt(from, to, T_TOSS, T_TCATCH, Math.max(T_TOSS, t - 0.08), 6), p, 0.045, t, cam, { gain: 1.8 });
  } else if (t >= T_TCATCH && t < T_FLIPBACK) {
    const p = heroOnTip(out, cam, tre, { slot: 0 });
    // the pot and the coin flash the same glint on "pots" (same colour, same shine)
    const gk = envT(t, T_POTS + 0.05, T_POTS + 0.12, T_POTS + 0.3, T_POTS + 0.5);
    if (gk > 0.03 && tre.fo) {
      glint(out, [p[0] + 0.03, p[1] + 0.04, p[2]], 0.16, gk, { gain: 4 });
      const pot = toLens(cam, POT_AT(t), 0.1);
      glint(out, [pot[0] - 0.04, pot[1] - 0.02, pot[2]], 0.2, gk, { gain: 4 });
    }
  } else if (t >= T_FLIPBACK && t < T_SCATCH) {
    const from = tipAt(cam, treasurerPut(T_FLIPBACK - 1 / FPS), T_FLIPBACK - 1 / FPS), to = tipAt(cam, sultanPut(T_SCATCH), T_SCATCH);
    hero(out, { p: hopAt(from, to, T_FLIPBACK, T_SCATCH, t, 5), metal: "copper", d: 0.13, face: "cam", flipDeg: (t - T_FLIPBACK) * 1400, slot: 0 });
  }
  // "hmph": two little puffs from his nose (eyes shut, chin up)
  for (const tp of [T_SULTAN5 + 0.05, T_BUDGE + 0.12]) if (t > tp && t < tp + 0.5) puffs(out, [SUL_FACE[0] + 0.07, SUL_FACE[1] - 0.06, SUL_FACE[2] + 0.12], 0.12, t, tp, { n: 2, seed: 11, dur: 0.4 });
  // the scoff: a little puff of air
  if (t > T_COINE && t < T_COINE + 0.6) puffs(out, [TRE_FACE[0] - 0.1, TRE_FACE[1] - 0.08, TRE_FACE[2] + 0.08], 0.18, t, T_COINE + 0.05, { n: 3, seed: 7, dur: 0.45 });
  // ---------------- 1.5 the flick into the sky ----------------
  if (t >= T_REL) {
    const f0 = Fs(t), p = skyCoin(f0);
    hero(out, { p, metal: "copper", d: 0.15, face: "cam", flipDeg: (t - T_REL) * 1150, slot: 0 });
    goldTrail(out, skyCoin(f0 - 3), p, 0.07, t, cam, { gain: 2.6 });
    if (t - T_REL < 0.12) ting(out, p, 0.35, t, T_REL, { seed: 5 });
    energy(out, p, t, cam, { t0: T_REL, h: 0.35, r: 0.08, n: 5, gain: 1.6, seed: 2 });
  }
  // ---------------- the hammer, sparks and the hook coin's steam ----------------
  const mk = mintPhase(t), mint = act(out, cam, t, { who: T.mint, p: MINT_AT, a: { ...track(t, MK, {}, [{ t: S1, kind: "squash", amp: 0.5 }, { t: S2, kind: "squash", amp: 0.6 }]), k: ((mk % 1) + 1) % 1 } });
  const ls = lastStrike(t);
  if (t - ls < 0.8 && t >= S1) sparks(out, ls === S1 || ls === S2 ? [DIE[0], DIE[1] + 0.03, DIE[2]] : tipWorld(cam, mint), t, cam, { t0: ls, n: ls <= S2 + 1e-3 ? 30 : 12, speed: ls <= S2 + 1e-3 ? 1.5 : 1.0, size: ls <= S2 + 1e-3 ? 0.024 : 0.03, seed: 3 + Math.round(ls * 10) });
  // ---------------- the court ----------------
  act(out, cam, t, { who: T.herald, p: HER, a: { ...track(t, HK, {}, HB), k: heraldK(t) } });
  for (const [tb, side] of [[T_BOOM1, 1], [T_BOOM2, -1]] as const) if (t >= tb && t < tb + 0.2) impact(out, [HER[0] + 0.06 * side, HER[1] + 0.42, HER[2] + 0.12], 0.55, t, tb);
  act(out, cam, t, { who: T.whisk, p: WHISK, a: { ...track(t, WK, {}, COURT_B), k: (t * 1.15) % 1 } });
  for (let i = 1; i <= 4; i++) act(out, cam, t, { who: crowd(i - 1, "guard"), p: M("hall", `guard${i}`), a: guardAct(t, i), idle: "extra" });
  COURT.forEach((p, i) => act(out, cam, t, { who: crowd(i, "court"), p, a: courtAct(t, i), idle: "extra" }));
  // ---------------- props and effects ----------------
  drawDecree(out, t, DREL_P());
  if (t >= T_MOTH0 && t <= T_MOTH1) moth(out, CHEST_IN, t, cam, { t0: T_MOTH0, t1: T_MOTH1, size: 0.22, path: (tt) => mothAt(tt) });
  if (t > T_RUN - 0.6 && t < T_SO) {
    const t0 = T_RUN - 0.25;
    [[-0.2, 0.06], [0.02, -0.06], [0.22, 0.05]].forEach(([dx, dz], i) => {
      const x = t - t0 - 0.07 * i, hop = x > 0 && x < 1.1 ? Math.abs(Math.sin(x * 9)) * 0.3 * Math.exp(-x * 2.6) : 0;
      coinAt(out, { p: [CHEST_IN[0] + dx, CHEST_IN[1] + 0.02 + hop, CHEST_IN[2] + dz], metal: "silver", d: 0.1, face: "up", tilt: hop > 0.01 ? 40 * Math.sin(x * 13 + i) : 0, roll: 50 * i });
    });
  }
  // the servant hurries across the lens with his wobbling tower of pots (a glance at us, sweat flying)
  if (f >= F_WIPE - 16 && f < F_WIPE + 16) {
    const x = (f - F_WIPE) / 16;
    // (his legs are below the frame: a walking bob and a sway carry the hurry; the tower's wobble and his face change in
    // a few steps only, so the near card, drawn at full resolution, needs only a handful of textures)
    const wob = Math.round((0.5 + 0.16 * Math.sin(t * 2 * Math.PI * 2.4)) * 10) / 10, bob = 0.035 * Math.abs(Math.sin(t * 2 * Math.PI * 1.1));
    act(out, cam, t, { who: T.servant, p: v3.add(servantAt(f), [0, bob, 0]), a: { pose: "lift", hold: "potStack", k: wob, expr: x < 0.1 ? "nervous" : "frozen_smile", lookAt: "cam", lean: 4 * Math.sin(t * 2 * Math.PI * 1.2) }, noBlob: true, idle: "none" });
    sweat(out, v3.add(servantEye(f), [0, 0.12, 0]), t, cam, { t0: (F_WIPE - 12) / FPS, side: 1, size: 0.07, mode: "fly", n: 2, dur: 0.6 });
  }
  // dust motes drifting through the throne bay
  motes(out, { min: [-3.4, 0.3, -11.4], max: [4.6, 4.6, -2.2], n: 420, size: 0.016, gain: 0.8, seed: 5 });
};
void viewOf; void mixCam; void listenBeats; void orbit; void orbitOf;
