// SEQ 6 THE PUNCH (shot 8: the fort terrace at sunset, script line 14). Owner: SCENE-C. VISUAL_PLAN §4 6.1 / 6.2.
//   seam ⑤ in: the copper token spins DOWN out of the sky into the Sultan's raised palm (the lens rides it down), then
//   cranes out and low: "He had the right idea seven hundred years ago" = vindicated and heroic: he thrusts the coin
//   to the sky (it catches the sun and grows into a BIG readable token), brings it down beside his face to show us
//   on "idea", gazes at it as a gleam sweeps across it on "seven", smirks at us, holds it high again and basks with his
//   eyes shut (a halo of rays behind his head), the lens pushing in and arcing round him the whole time.
//   "(sigh) He just forgot to make it hard to copy": the glow sags, the lens drifts out to the two-shot; on each ting a
//   copier peeks over the parapet holding up an IDENTICAL big coin (left, right, one more at his elbow); on the boing
//   OUR goldsmith pops up right beside him with a face-on fan of copies, eyes wide open; the lens pushes in on the two
//   faces; the Sultan's smile freezes and his PUPILS slide sideways to the goldsmith, a sweat drop; on the sting the
//   goldsmith winks at the lens (one eye open, one shut, held to the end, a ting at the shut eye). The film ends on
//   the last word (the shot runs on 0.6 s). Seam handle for the transitions pass: punchCoin / PUNCH_COIN_R (⑤ in).
// Sound sync (the sound pass): tings at "He"(2) + 0.1 s, "forgot", "make"; the boing at "hard" + 1 f; the sting at
// "copy" end + 3 f. Everything below hangs off those words, so a new words.json re-times picture and sound alike.
import * as THREE from "three";
import { Key, Dof, Kick, Shot, Ease, glide, burst, v3, pushK, dolly, runKeys, project, camBasis } from "../camkit";
import { act, special, handWorld, cardEyeWorld } from "./kit";
import type { Put } from "./kit";
import { track, ActKey, Beat, speechBeats } from "./anim";
import { T, crowd } from "../tcast";
import type { Char } from "../tcast";
import { FPS, atIn, atE, clamp01, smooth } from "../timing";
import { shotById } from "../shots";
import type { ShotDef } from "../shots";
import type { Stage, CamInfo, Place } from "../cast";
import { newStage, q as quant } from "../cast";
import type { V3, View } from "../sets/types";
import { hero, motes } from "../coins";
import { ting, glint, glare, energyBurst, puffs, sweat, speedLines, goldTrail } from "../fx2";
import { aura, godRays, sparkle } from "../fxin";
import { coinDraw } from "../props";
import { matchInto } from "../transit";
import { SEAM5 } from "./pocket";
import type { Pen } from "../toon";

const S8 = shotById(8);
const F = (s: number) => s * FPS;

// ======================================================================================================
// the words (line 14) and the sound cues hung on them
// ======================================================================================================
const W = {
  he: atIn(14, "He"), had: atIn(14, "had"), the: atIn(14, "the"), right: atIn(14, "right"), idea: atIn(14, "idea"), seven: atIn(14, "seven"),
  hundred: atIn(14, "hundred"), years: atIn(14, "years"), ago: atIn(14, "ago"), agoE: atE(14, 8),
  he2: atIn(14, "He", 2), just: atIn(14, "just"), forgot: atIn(14, "forgot"), make: atIn(14, "make"), hard: atIn(14, "hard"),
  copy: atIn(14, "copy"), copyE: atE(14, -1),
};
/** the sound pass's cues (frames 2051 / 2068 / 2081, 2090, 2111 on the current voice) */
const TING = [W.he2 + 0.1, W.forgot, W.make], BOING = W.hard + 0.03, STING = W.copyE + 0.1;
/** the coin drops into his palm; he thrusts it up to the sky on "right" */
const T_CATCH = W.the - 0.02, T_FALL = 0.62, T_UP = W.right - 0.05;

// ======================================================================================================
// where everyone is (terrace floor 15.2; the low parapet's coping top 15.85 at z 2.32 .. 3.08)
// ======================================================================================================
const TY = 15.2;
const SP: V3 = [-0.65, TY, 2.2], SPH: V3 = [-0.65, 16.75, 2.2];
/** the copiers peeking over the coping (feet, below it) and OUR goldsmith popping up right beside the Sultan */
const C1: V3 = [-1.42, TY, 2.28], C2: V3 = [0.72, TY, 2.24], C3: V3 = [-1.06, TY, 2.12];
const GP: V3 = [0.15, TY, 2.36];
const add3 = (a: V3, b: V3, k = 1): V3 => [a[0] + b[0] * k, a[1] + b[1] * k, a[2] + b[2] * k];
const lerp3 = (a: V3, b: V3, k: number): V3 => [a[0] + (b[0] - a[0]) * k, a[1] + (b[1] - a[1]) * k, a[2] + (b[2] - a[2]) * k];

// ======================================================================================================
// camera maths (as in fort.ts)
// ======================================================================================================
const aimAt = (pos: V3, fov: number, P: V3, sx: number, sy: number, dist = 5, roll = 0): View => {
  let yaw = Math.atan2(P[0] - pos[0], P[2] - pos[2]), pit = Math.atan2(P[1] - pos[1], Math.hypot(P[0] - pos[0], P[2] - pos[2]));
  const lk = (y: number, p: number): V3 => [pos[0] + dist * Math.cos(p) * Math.sin(y), pos[1] + dist * Math.sin(p), pos[2] + dist * Math.cos(p) * Math.cos(y)];
  const sc = (y: number, p: number) => { const r = project({ pos, look: lk(y, p), fov, roll }, P); return [(r.x + 1) * 50, (1 - r.y) * 50]; };
  for (let i = 0; i < 30; i++) {
    const e = 1e-4, [x0, y0] = sc(yaw, pit), [x1, y1] = sc(yaw + e, pit), [x2, y2] = sc(yaw, pit + e);
    const a = (x1 - x0) / e, b = (x2 - x0) / e, c = (y1 - y0) / e, d = (y2 - y0) / e, det = a * d - b * c;
    if (Math.abs(det) < 1e-9) break;
    const ex = sx - x0, ey = sy - y0;
    yaw += (d * ex - b * ey) / det; pit += (-c * ex + a * ey) / det;
  }
  return { pos, look: lk(yaw, pit), fov, roll };
};
const creep = (v: View, f0: number, rate = 0.0016, punch = 0, n = 35) => (f: number): Shot => dolly(v.pos, v.look, pushK(f, f0, rate, punch, n), { fov: v.fov ?? 40, roll: v.roll ?? 0 });
const D2R = Math.PI / 180;
const outPow = (p: number): Ease => (u) => 1 - (1 - clamp01(u)) ** p;
/** ease-out with a small overshoot (lands on 1) */
const easeOutBack = (u: number) => { const y = clamp01(u) - 1; return 1 + 2.4 * y * y * y + 1.4 * y * y; };
/** a CamInfo for a lens framing (cards turn to cam.pos; the light reads cam.right) */
const camInfoOf = (c: { pos: V3; look: V3; roll?: number }): CamInfo => {
  const b = camBasis(c);
  return { pos: new THREE.Vector3(...c.pos), right: new THREE.Vector3(...b.X) };
};

// ---------------- the framings ----------------
/** his eyes at his mark (standing: 1.49 m above the floor) */
const EYES: V3 = [-0.65, 16.69, 2.23];
/** the heroic low angle: the lens just under the coping line, his eyes at 37 % (the beard ends above the captions),
 *  the coin up in the sky top-left */
const HERO = aimAt([-1.0, 15.62, 5.15], 40, EYES, 54, 37, 3.15);
/** the two-shot that holds the copiers and the goldsmith (pulls back on the sigh): the eyes at 39 % */
const EYES2: V3 = [-0.25, 16.63, 2.3];
const WIDE = aimAt([-0.42, 15.95, 7.0], 48, EYES2, 50, 39, 4.75);
/** the push-in on the two faces for the payoff (the frozen smile + sliding pupils, the wink): eyes at 38 % */
const CLOSE2 = aimAt([-0.37, 16.12, 6.15], 40, EYES2, 50, 38, 3.9);

// ======================================================================================================
// the Sultan, his coin, the catch
// ======================================================================================================
/** "idea": he brings the coin down beside his face to show us (the raised hand reaches here) */
const PRESENT: V3 = [EYES[0] - 0.38, EYES[1] - 0.1, EYES[2] + 0.03];
const sultanK: ActKey[] = [
  { t: 64.6, a: { pose: "raise", side: -1, hold: null, expr: "awe", lookY: -0.9, look: -0.25, nod: -0.25, brow: 3 } },
  { t: T_CATCH, a: { expr: "grin", lookY: -0.7, brow: 4 }, dur: 4 },
  { t: T_UP, a: { expr: "proud", nod: -0.3, tilt: -5, lookY: -0.55, look: -0.35, brow: 3 }, dur: 6 },          // thrust to the sky
  // "idea": down beside his face, a knowing look at us
  { t: W.idea - 0.05, a: { reach: { side: -1, at: PRESENT, amt: 1 }, expr: "confident", lookAt: "cam", nod: -0.08, tilt: -6, brow: 4 }, dur: 8 },
  { t: W.seven, a: { expr: "cradle_awe", lookAt: PRESENT, tilt: 7, nod: 0.05 }, dur: 7 },                       // admires it (the gleam)
  { t: W.hundred + 0.1, a: { expr: "smug", lookAt: "cam", tilt: -4, nod: -0.3, brow: 2 }, dur: 6 },               // ... and smirks at us
  // "years": up to the sky again, chin up; "ago": eyes shut, basking in the rays
  { t: W.years - 0.05, a: { reach: null, expr: "proud", tilt: 3, brow: 3, nod: -0.32 }, dur: 9 },
  { t: W.ago + 0.05, a: { expr: "serene", nod: -0.34, tilt: 6 }, dur: 10 },
  { t: W.agoE + 0.3, a: { tilt: -5 }, dur: 18 },                                                // ... rocking in the glow
  { t: TING[1] + 0.12, a: { expr: "smile_closed", tilt: 2 }, dur: 8 },                          // still basking
  { t: TING[2] - 0.04, a: { expr: "frozen_smile", tilt: 0, nod: -0.1, lookAt: "cam" }, dur: 5 }, // ... the smile freezes (white eyes)
  // "hard": head still, only the PUPILS slide sideways to the goldsmith (slowly: 8 f), then a twitch on the sting
  { t: W.hard + 0.12, a: { look: 1.9, lookY: 0.1 }, dur: 8 },
  { t: STING, a: { look: 2.0, brow: -1.5 }, dur: 4 },
];
const sultanB: Beat[] = [
  { t: T_CATCH, kind: "squash", amp: 0.8 }, { t: T_UP, kind: "hop", amp: 0.7 }, ...speechBeats(W.right, W.agoE, 0.8, 21),
  { t: W.years, kind: "shrug", amp: 0.5, dur: 18 }, { t: W.agoE + 0.1, kind: "browLift", amp: 1 },
  { t: W.he2 + 0.05, kind: "shrug", amp: -0.35, dur: 26 },                                  // the sigh lets the chest down
  { t: TING[2], kind: "jolt", amp: 0.7 }, { t: BOING + 0.02, kind: "jolt", amp: 1.1 }, { t: STING + 0.02, kind: "jolt", amp: 0.9 },
];
const sultanPut = (t: number): Put => ({ who: T.sultanOld, p: SP, a: track(t, sultanK, {}, sultanB) });
/** his coin's diameter: the seam's token (0.14 m) catches the sun on the thrust and grows into the big hero token */
const coinD = (t: number) => 0.14 + 0.1 * smooth((t - T_UP) / 0.35);
/** where his raised hand holds the coin (a hair toward the lens; its bottom edge pinched above the ink-dot hand) */
const coinInHand = (cam: CamInfo, pl: Place, d = 0.14): V3 => {
  const h = handWorld(cam, pl, -1), toCam = v3.norm([cam.pos.x - h[0], cam.pos.y - h[1], cam.pos.z - h[2]]);
  return add3(add3(h, [0, 0.075 + 0.5 * (d - 0.14), 0]), toCam, 0.05);
};
/** the balcony hood over the parapet (sets/fort.ts): its lower slab's front-bottom edge */
const EAVE = { y: TY + 2.7, z: 3.25 };
/** the falling coin (seam ⑤ in) toward a catch point: spinning down the last 2.6 m of its path. It comes down IN
 *  FRONT of the hood (a straight drop into his palm, and the lens riding it, would pass through the eave) and swoops
 *  in under the eave's edge into the palm */
const coinPath = (CATCH: V3) => {
  // the curve: how far out in front of the palm at height h above it (0.12 m clear of the eave's edge while above
  // it); the coin runs along it at a straight drop's pace (s = the distance still to go along the curve)
  const hE = EAVE.y - 0.1 - CATCH[1], zE = EAVE.z + 0.12 - CATCH[2], dz = (h: number) => zE * Math.pow(Math.max(0, h) / hE, 0.75);
  const N = 600, H = 5, S: number[] = [0];
  for (let i = 1; i <= N; i++) S.push(S[i - 1] + Math.hypot(H / N, dz((H * i) / N) - dz((H * (i - 1)) / N)));
  const hAt = (s: number) => {
    let lo = 0, hi = N;
    while (hi - lo > 1) { const m = (lo + hi) >> 1; if (S[m] < s) lo = m; else hi = m; }
    return (H * (lo + (s - S[lo]) / (S[hi] - S[lo]))) / N;
  };
  return (f: number): V3 => {
    const t = f / FPS, u = (t - (T_CATCH - T_FALL)) / T_FALL;
    if (u >= 1) return CATCH;
    const k = Math.max(-0.4, u);
    // gravity-ish: slow at the top, fast into the palm; a little sideways sway as it spins
    const s = 2.6 * (1 - k * k) + (k < 0 ? 2.6 * -k * 1.2 : 0), sw = 0.16 * Math.sin(k * 7.5) * (1 - clamp01(k)), h = hAt(s);
    return [CATCH[0] + 0.22 * (1 - clamp01(k)) + sw, CATCH[1] + h, CATCH[2] + dz(h)];
  };
};
/** rides the falling coin down (close, a little below it, looking up into the sky), then cranes out and low */
const ridingTo = (CATCH: V3) => {
  const coin = coinPath(CATCH);
  return (f: number): Shot => {
    const t = f / FPS, x = clamp01((t - (T_CATCH - 0.15)) / 0.85), e = outPow(2.2)(x);
    const c = coin(f), cl = coin(f - 2.5);
    const off0: V3 = [0.42, -0.62, 1.55], off1: V3 = v3.sub(HERO.pos, CATCH);
    const aim0 = lerp3(lerp3(cl, c, 0.5), SPH, 0.28);
    const pos = add3(lerp3(c, CATCH, e), lerp3(off0, off1, e)), look = lerp3(aim0, HERO.look, smooth(x * 1.15));
    return { pos, look, fov: 38 + 2 * e, roll: -4 * D2R * (1 - e) };
  };
};
/** the catch point: where his hand is at the catch for the lens of that frame (solved by iteration, so the fall never
 *  wobbles with the camera and the coin lands IN the palm) */
const CATCH: V3 = (() => {
  let c: V3 = SPH;
  for (let i = 0; i < 4; i++) { const ci = camInfoOf(runKeys([{ f: 0, s: ridingTo(c) }], F(T_CATCH))); c = coinInHand(ci, act(newStage(), ci, T_CATCH, sultanPut(T_CATCH))); }
  return c;
})();
/** the falling coin of seam ⑤ (world point at film frame f) and its radius: for the transitions pass */
export const punchCoin = coinPath(CATCH);
export const PUNCH_COIN_R = 0.07;
// SEAM 5 (TRANSITIONS pass): LOCK match, the flicked twenty-rupee coin locked onto this falling copper token (same
// screen spot and size, this lens solved from the canteen's), then eased back onto the ride down
matchInto(8, { kind: "lock", from: (f) => SEAM5.at(f), fromR: SEAM5.r, to: punchCoin, toR: PUNCH_COIN_R, release: 16 });
/** flip angle of the falling coin (fast spin, slowing to face the lens in the palm) */
const flipAt = (t: number) => { const r = T_CATCH - t; return r <= 0 ? 0 : 1080 * r * r / T_FALL + 360 * r * 2.2; };

// ======================================================================================================
// camera keys
// ======================================================================================================
const riding = ridingTo(CATCH);
const F_SIGH = F(W.he2) - 4, F_PUSH = F(W.hard) - 3, F_SIDE = F(W.hard + 0.12);
/** a framing turned about the vertical through `pv` by `deg` (an arc: the lens and its aim swing together) */
const turnAbout = (sh: Shot, pv: V3, deg: number): Shot => {
  const a = deg * D2R, c = Math.cos(a), sn = Math.sin(a);
  const rot = (p: V3): V3 => { const x = p[0] - pv[0], z = p[2] - pv[2]; return [pv[0] + x * c + z * sn, p[1], pv[2] - x * sn + z * c]; };
  return { ...sh, pos: rot(sh.pos), look: rot(sh.look) };
};
const F_HERO = F(T_CATCH) + 18;
/** the heroic hold: a steady push-in (14 % closer, his eyes rising 37 -> 34 % so the beard stays above the captions)
 *  that arcs 9 deg round him while he acts */
const heroArc = (f: number): Shot => {
  const u = smooth((f - F_HERO) / 75), k = 0.14 * smooth((f - F(T_CATCH) - 10) / 72), pos = lerp3(HERO.pos, EYES, k);
  return turnAbout(aimAt(pos, 40, EYES, 54 - 2 * u, 37 - 3 * smooth((f - F(T_CATCH) - 10) / 72), v3.len(v3.sub(EYES, pos))), SPH, -4 + 9 * u);
};
/** the two-shot drifts a little sideways (parallax between the coping, the copiers and the sky) */
const wideDrift = (f: number): Shot => turnAbout(creep(WIDE, F_SIGH + 30, 0.001, 0.012, 14)(f), [-0.35, 16.4, 2.25], 3 - 6 * smooth((f - F_SIGH) / 80));
const KEYS: Key[] = [
  { f: S8.a - 30, s: riding },                                                                   // down with the coin, out to the hero angle
  { f: F_HERO, dur: 30, ease: glide, s: heroArc },                                                // the slow heroic push, arcing
  { f: F_SIGH, dur: 30, ease: burst(0.4), s: wideDrift },                                         // the sigh: back to the two-shot
  { f: F_PUSH, dur: 20, ease: glide, s: closePush },                                              // push in on the two faces
];
function closePush(f: number): Shot {
  const c = creep(CLOSE2, F_PUSH + 20, 0.0009)(f);
  return { ...c, roll: 2.6 * D2R * smooth((f - F_SIDE) / 14) };
}
/** the sun: low and to the left behind him (a warm rim on his left edges and the coin against the glow) */
export const CAMS: Record<number, Key[]> = { 8: [{ ...KEYS[0], sun: { az: -32, el: 12 } }, ...KEYS.slice(1)] };
export const DOF: Dof[] = [
  { f: S8.a - 6, cInf: 8 },
  { f: F(T_CATCH) + 8, dur: 20, cInf: 10 },
  { f: F_SIGH, dur: 24, cInf: 8 },
  { f: F_PUSH, dur: 20, cInf: 10 },
];
export const KICKS: Kick[] = [[T_CATCH, 0.35], [BOING, 0.8]];

// ======================================================================================================
// the copiers and the goldsmith
// ======================================================================================================
/** a copier peeking over the coping: hidden, then pops up to eye level on his ting holding the SAME coin up, eyes on the lens */
const copier = (i: number, at: V3, t0: number, side: -1 | 1, who: Char) => (t: number): Put => ({
  who, p: at, idle: "hero",
  a: track(t, [
    { t: t0 - 1, a: { hop: -1.45, pose: "raise", side, hold: null, expr: "sly_wink", lookAt: "cam" } },
    { t: t0 - 0.1, a: { hop: -0.66 - 0.06 * i, expr: "evil_grin" }, dur: 6 },
    { t: t0 + 0.55, a: { expr: "grin", look: side * -0.6 }, dur: 5 },
    { t: BOING + 0.1, a: { expr: "laugh", look: 0.7 }, dur: 5 },
  ], {}, [{ t: t0 + 0.05, kind: "squash", amp: 0.7 }, { t: t0 + 0.4, kind: "nod", amp: 0.8 }]),
});
/** which arm each copier raises (toward the Sultan) */
const C_SIDE: (-1 | 1)[] = [1, -1, -1];
const COPIERS = [copier(0, C1, TING[0], C_SIDE[0], crowd(2, "village")), copier(1, C2, TING[1], C_SIDE[1], crowd(5, "village")), copier(2, C3, TING[2], C_SIDE[2], crowd(7, "village"))];
/** OUR goldsmith: pops up on the boing with a fan of copies, grins, then winks at the lens on the sting */
const smithK: ActKey[] = [
  { t: BOING - 1, a: { hop: -1.55, pose: "raise", side: -1, hold: null, expr: "smile", lookAt: "cam" } },
  // eyes wide OPEN all the way to the wink (so the wink reads): the pop, a sly look at the Sultan, then at us
  { t: BOING - 0.04, a: { hop: -0.05, expr: "smile", brow: 6 }, dur: 4 },
  { t: BOING + 0.22, a: { expr: "evil_grin", lookAt: EYES, brow: 2 }, dur: 5 },
  { t: W.copy, a: { expr: "smile", lookAt: "cam", brow: 4 }, dur: 5 },
  // the wink: one eye open, one cleanly shut, held to the end
  { t: STING - 0.02, a: { expr: "wink", tilt: 6, nod: 0.08, brow: 2 }, dur: 2 },
];
const smithB: Beat[] = [{ t: BOING - 0.04, kind: "popup", amp: 0.85, dur: 7 }, { t: STING, kind: "nod", amp: 1.1 }, { t: W.copy, kind: "browLift", amp: 1 },
  { t: BOING + 0.36, kind: "hop", amp: 0.18, dur: 5 }, { t: BOING + 0.6, kind: "hop", amp: 0.14, dur: 5 }, { t: STING + 0.25, kind: "shrug", amp: 0.5, dur: 14 }];

// ---------------- the fan of copies: five bright coins FACE-ON, fanned UP from his fist like a hand of cards ----------------
// (coinDraw faceOn, centres 1.23 R apart so ~60 % of every face shows, the middle copy drawn last, whole, on top; the
// fan stands upright over the fist instead of arching over onto the Sultan's turban)
const FAN: [number, number, number, number] = [600, 470, 300, 430];
const drawFan = (k: number) => (p: Pen) => {
  const n = 5, R = 58, d = 150, spread = ((110 * Math.PI) / 180) * k;
  for (const i of [0, 4, 1, 3, 2]) {
    const a = -Math.PI / 2 + (i / (n - 1) - 0.5) * spread;
    coinDraw(p, 300 + Math.cos(a) * d, 430 + Math.sin(a) * d, R, "copper", { side: 1, light: -2.4 }, -1, i + 1, true);
  }
};

// ======================================================================================================
// stage
// ======================================================================================================
export const stage = (shot: ShotDef, t: number, f: number, cam: CamInfo, out: Stage) => {
  void shot;
  const pl = act(out, cam, t, sultanPut(t));
  // sunset dust drifting in the air in front of the balcony (warm specks: the air is never still)
  motes(out, { min: [-2.6, 16.0, 0.4], max: [1.5, 18.8, 2.5], n: 170, size: 0.02, gain: 0.55, seed: 9 });
  // ---------- his coin: falling, caught, held up to the sky ----------
  const dc = coinD(t), inHand = coinInHand(cam, pl, dc);
  const cp = t < T_CATCH ? punchCoin(f) : lerp3(CATCH, inHand, smooth((t - T_CATCH) / 0.12));
  const heroic = smooth((t - T_UP) / 0.35) * (1 - 0.55 * smooth((t - W.he2) / 0.6));
  hero(out, { p: cp, metal: "copper", d: dc, face: "cam", flipDeg: flipAt(t), glow: 0.12 + 0.3 * heroic, slot: 0 });
  // the gleam: a glint sweeps across its face on "seven", a ting at the rim
  const gl = (t - W.seven - 0.12) / 0.3;
  if (gl > 0 && gl < 1) glint(out, add3(cp, [(-0.55 + 1.1 * gl) * dc * 0.5, (0.5 - 1.0 * gl) * dc * 0.5, 0.03]), 0.2, Math.sin(Math.PI * gl), { gain: 5 });
  ting(out, add3(cp, [0.32 * dc, 0.32 * dc, 0.04]), 0.28, t, W.seven + 0.42, { seed: 3, gain: 5 });
  if (t < T_CATCH) {
    goldTrail(out, punchCoin(f - 3), cp, 0.05, t, cam, { gain: 1.4 });
    if (Math.floor(t * 15) % 2 === 0) glint(out, add3(cp, [0.03, 0.04, 0.05]), 0.12, 0.8, { gain: 4 });
  }
  ting(out, add3(cp, [0, 0, 0.05]), 0.42, t, T_CATCH + 0.02, { seed: 2, gain: 5 });
  // vindicated: the coin blazes against the sunset, a halo of soft rays behind his head, a little burst on the raise
  if (heroic > 0.02) {
    godRays(out, add3(SPH, [-0.12, 0.25, -0.7]), 2.9, t, { t0: T_UP, rise: 0.6, gain: 0.55 * heroic, n: 16, col: "#ffe2b0", spin: 0.02 });
    aura(out, add3(cp, [0, 0, -0.04]), 0.42, t, { t0: T_UP, rise: 0.3, gain: 0.45 * heroic, col: "#ffcf7a", rays: 10 });
    energyBurst(out, cp, t, cam, { t0: T_UP + 0.02, dur: 0.3, r0: 0.1, len: 0.55, n: 10, gain: 1.6, seed: 8 });
    if (Math.floor(t * 4) % 3 === 0) sparkle(out, add3(cp, [0.26 * Math.sin(t * 7), 0.2 + 0.08 * Math.cos(t * 5), 0.05]), 0.07, t, { seed: Math.floor(t * 4), gain: 2 });
  }
  // ---------- the copiers: on each ting a hand pops up with the SAME coin ----------
  COPIERS.forEach((cpf, i) => {
    if (t < TING[i] - 0.4) return;
    const put = cpf(t), cpl = act(out, cam, t, put);
    const h = handWorld(cam, cpl, C_SIDE[i]), toCam = v3.norm([cam.pos.x - h[0], cam.pos.y - h[1], cam.pos.z - h[2]]);
    const c = add3(add3(h, [0, 0.075, 0]), toCam, 0.05);
    hero(out, { p: add3(c, [0, 0.05, 0]), metal: "copper", d: 0.24, face: "cam", flipDeg: 25 * Math.sin((t - TING[i]) * 9) * Math.exp(-(t - TING[i]) * 2.5), glow: 0.15, slot: 1 + i });
    ting(out, add3(c, [0, 0, 0.06]), 0.5, t, TING[i] + 0.02, { seed: 4 + i, gain: 6 });
  });
  // ---------- OUR goldsmith pops up with the fan of copies ----------
  if (t > BOING - 0.3) {
    const sa = track(t, smithK, {}, smithB), spl = act(out, cam, t, { who: T.smith, p: GP, a: sa });
    const h = handWorld(cam, spl, -1), toCam = v3.norm([cam.pos.x - h[0], cam.pos.y - h[1], cam.pos.z - h[2]]);
    const fanAt = add3(add3(h, [0, -0.05, 0]), toCam, 0.05), sp = clamp01((t - BOING) / 0.2);
    out.places.push(special(cam, `fan|${quant(sp, 8)}`, FAN, drawFan(0.3 + 0.7 * easeOutBack(sp)), fanAt[0], fanAt[1], fanAt[2], 0.72, { headV: 2 }));
    if (t > BOING + 0.25) glint(out, add3(fanAt, [0, 0.33, 0.05]), 0.16, 0.6 + 0.4 * Math.sin(t * 9), { gain: 3 });   // the top copy catches the sun
    puffs(out, [GP[0], 15.9, GP[2] + 0.25], 0.5, t, BOING, { seed: 7, n: 5, dur: 0.55 });
    if (t < BOING + 0.3) speedLines(out, [GP[0], 16.5, GP[2]], t, cam, { t0: BOING - 0.05, t1: BOING + 0.25, size: 1.1, n: 7, gain: 1.1 });
    // the sting: a "ping" just off his shut eye as he winks
    const we = cardEyeWorld(cam, spl, 1).c;
    ting(out, add3(we, [0.07, 0.06, 0.06]), 0.16, t, STING, { seed: 9, gain: 5 });
  }
  if (t > W.hard + 0.3) sweat(out, add3(SPH, [-0.2, -0.04, 0.05]), t, cam, { t0: W.hard + 0.45, side: -1, size: 0.11 });
};
