// SEQ 5 YOUR POCKET (shot 7: set school (the canteen), light interior, script line 13). Owner: SCENE-B. VISUAL_PLAN §4.
// "Funny thing is, every coin in your pocket works exactly like his. A twenty-rupee coin isn't made of twenty rupees of
// metal." One continuous camera:
//   macro on the scissors kid's hand coming out of his uniform pocket, a handful of coins jingling (seam ④: the copper
//   heap's coins fill the lens) -> burst pull-back to the counter two-shot: the canteen uncle behind the counter, eyes
//   glued to the cricket on his phone, already holding out a samosa -> the kid picks out the twenty-rupee coin, winds up
//   and SLAPS it on the counter (the music's slap hit) -> the uncle never looks: the kid takes the samosa, the uncle's
//   hand sweeps the coin off the counter -> the kid munches -> push in to the uncle's palm: he finally looks at the
//   coin, bounces it twice, and on "isn't" it DEFLATES to half its size with a squash bounce and a hiss -> a deadpan
//   look to the lens, a shrug (the kid shrugs too, cheeks full) -> he flicks it toward the till anyway: it spins up
//   toward the lens and the camera rides up with it (seam ⑤: the spinning coin -> the Sultan's copper token).
import * as THREE from "three";
import { Key, Dof, Kick, Shot, burst, glide, full, v3 } from "../camkit";
import { act, M, ordered, handWorld } from "./kit";
import type { Put } from "./kit";
import { track } from "./anim";
import type { ActKey, Act, Beat } from "./anim";
import { T } from "../tcast";
import { at, atE, atIn, FPS, smooth, clamp01 } from "../timing";
import { shotById } from "../shots";
import { jingle, hero, flight, flightPos } from "../coins";
import type { FlightOpts } from "../coins";
import { glint, impact, debris, puffs, speedLines, steam } from "../fx2";
import { registerHold, INK } from "../toon";
import { foreground, matchInto } from "../transit";
import { fortDiveAt } from "./fort";
import { lam, SURF } from "../build";
import { ctex } from "../paint";
import { roundBox } from "../sets/organic";
import type { Pen } from "../toon";
import { newStage, LEAD } from "../cast";
import type { ShotDef } from "../shots";
import type { Stage, CamInfo } from "../cast";
import type { V3 } from "../sets/types";

const S = shotById(7);
const fOf = (s: number) => s * FPS;
const w13 = (w: string, occ = 1) => atIn(13, w, occ);
// ---- the words (story seconds) ----
const T_FUNNY = at(13, 0), T_THING = w13("thing"), T_IS = w13("is"), T_EVERY = w13("every"), T_POCKET = w13("pocket");
const T_WORKS = w13("works"), T_EXACTLY = w13("exactly"), T_HIS = w13("his"), T_A = w13("A"), T_TWENTY = w13("twenty-rupee");
const T_COIN2 = w13("coin", 2), T_ISNT = w13("isn't"), T_MADE = w13("made"), T_TW2 = w13("twenty", 2), T_RUPEES = w13("rupees");
const T_OF2 = w13("of", 2), T_METAL = w13("metal"), T_END = atE(13, -1);
/** the slap lands on the music's hit, just after "is," */
const T_SLAP = atE(13, 2) + 0.04;
/** the ₹20 comes out of the handful; the sweep; the deflate; the flick */
const T_PICK = T_THING + 0.12, T_TAKE = T_SLAP + 0.18, T_SWEEP = T_SLAP + 0.42, T_DEFL = T_ISNT - 0.04, T_FLICK = T_OF2 - 0.02;
/** 5.2, THE THESIS GAG (REVIEW_V1 #2): the lens pushes into his palm (the coin ~35 % of the frame), two bounces, then
 *  SQUASH -> PUFF -> SHRINK to half with a squeaky hiss (on "isn't", the sound at ~63.56 s) -> a 20-frame HOLD on the
 *  half-size coin (a dashed ring shows the size it was) -> up to his face: a look to the lens and a shrug -> the flick */
const T_PUSH = T_A - 0.28, B1 = T_TWENTY + 0.1, B1_DUR = 0.26, B2 = B1 + 0.3, B2_DUR = 0.2;
const T_SQ = B2 + B2_DUR, T_PUFF = T_SQ + 0.09, T_HISS = T_DEFL, T_SMALL = T_HISS + 0.22, T_HOLD_END = T_SMALL + 20 / FPS;
const T_UP = T_HOLD_END - 0.04, T_LOOK = T_HOLD_END - 0.2, T_SHRUG = T_UP + 0.17;
const SMALL = 0.52;

// ---- small maths ----
const add = (a: V3, b: V3, k = 1): V3 => [a[0] + b[0] * k, a[1] + b[1] * k, a[2] + b[2] * k];
const lerp = (a: V3, b: V3, k: number): V3 => [a[0] + (b[0] - a[0]) * k, a[1] + (b[1] - a[1]) * k, a[2] + (b[2] - a[2]) * k];
const camInfo = (pos: V3, look: V3): CamInfo => {
  const fw = v3.norm(v3.sub(look, pos)), rt = v3.norm(v3.cross(fw, [0, 1, 0]));
  return { pos: new THREE.Vector3(...pos), right: new THREE.Vector3(...rt) };
};
/** the point where the lens ray through P meets the camera-facing card plane through Q (so a hand on Q's card covers P on
 *  screen: hand-offs between characters at different depths) */
const onPlane = (cam: CamInfo, P: V3, Q: V3): V3 => {
  const C: V3 = [cam.pos.x, cam.pos.y, cam.pos.z], n = v3.norm([C[0] - Q[0], 0, C[2] - Q[2]]), d = v3.sub(P, C);
  const den = v3.dot(d, n);
  if (Math.abs(den) < 1e-6) return P;
  const s = v3.dot(v3.sub(Q, C), n) / den;
  return add(C, d, s);
};

// ======================================================================================================
// the uncle's phone (a scene-local hand prop): a smartphone held up, its screen toward him, the cricket's glow on the
// edge; o.k = a thumb-scroll twitch
// ======================================================================================================
registerHold("sb_phone", (p: Pen, x, y, u, o) => {
  const s = o.side ?? 1, k = o.k ?? 0;
  const cx = x - s * 2 * u, cy = y - 20 * u, w = 12.5 * u, h = 23 * u, rot = -s * 0.2;
  const P = (ax: number, ay: number): [number, number] => [cx + ax * Math.cos(rot) - ay * Math.sin(rot), cy + ax * Math.sin(rot) + ay * Math.cos(rot)];
  // the back of the phone (a dark case), the camera bump, the screen's cyan glow along the edge toward his face
  p.poly([P(-w, -h), P(w, -h), P(w, h), P(-w, h)], "#2b2f3d", 1.8 * u);
  p.poly([P(-w * 0.8, -h * 0.88), P(w * 0.8, -h * 0.88), P(w * 0.8, h * 0.88), P(-w * 0.8, h * 0.88)], "#3c4256", 0);
  p.dot(...P(w * 0.42, -h * 0.68), 2.6 * u, "#151820"); p.dot(...P(w * 0.42, -h * 0.68), 1.2 * u, "#7f90b8");
  p.stroke([P(-s * (w + 1.2 * u), -h * 0.86), P(-s * (w + 1.2 * u), h * 0.86)], 2.2 * u, "#a8f0ff");
  // the thumb on the side (it twitches with the scroll)
  p.dot(...P(s * (w + 0.6 * u), h * (0.15 - 0.3 * k)), 3.6 * u, INK);
});

// ======================================================================================================
// the cast's marks (moved up to the counter for the two-shot)
// ======================================================================================================
const KID_M = M("school", "canteenKid"), UNC_M = M("school", "uncle");
/** the kid stands on an upturned red crate (the counter is at his chin otherwise) */
const CRATE_H = 0.3;
const KID_P: V3 = [KID_M[0] + 0.27, CRATE_H, -0.9];
const UNC_P: V3 = [UNC_M[0] - 0.03, UNC_M[1], -2.02];
/** the counter: where the coin lands, where the samosa is held out, where his palm shows the coin (5.2) */
const COIN_SPOT: V3 = [KID_P[0] + 0.27, 1.006, -1.32];
const OFFER: V3 = [UNC_P[0] - 0.24, 1.1, UNC_P[2] + 0.02];
const PALM_PT: V3 = [UNC_P[0] - 0.1, 1.33, UNC_P[2] + 0.03];
export const COIN_D20 = 0.15;

// ---- the kid: pocket -> handful -> the twenty -> SLAP -> samosa -> munch ----
/** his right hand's path out of the pocket (on his card plane) */
const POCKET_IN: V3 = [KID_P[0] + 0.14, KID_P[1] + 0.4, KID_P[2] + 0.02], PALM_UP: V3 = [KID_P[0] + 0.17, KID_P[1] + 0.56, KID_P[2] + 0.02];
const T_OUT = T_FUNNY - 0.32;
const handPath = (t: number): V3 => lerp(POCKET_IN, PALM_UP, smooth((t - T_OUT) / 0.42));
/** the jingling handful's centre relative to the hand (seam 4 locks on it) */
const JINGLE_OFF: V3 = [0, 0.03, 0.04];
const chew = (t: number, t0: number) => (t < t0 ? 0 : 0.5 + 0.5 * Math.sin((t - t0) * 2 * Math.PI * 2.6));
const KID: ActKey[] = [
  { t: S.a / FPS - 0.6, a: { pose: "slap", side: 1, k: 0, hold: null, expr: "smug", look: 0.3, lookY: 0.6, tilt: -4 } },
  { t: T_FUNNY, a: { expr: "laugh", lookY: 0.4, tilt: 5, brow: 2 } },
  { t: T_THING + 0.05, a: { expr: "grin", look: 0.55, lookY: -0.3, tilt: -2, brow: 1 } },
  // the wind-up: the coin goes up high, he leans back (anticipation)
  { t: T_IS - 0.16, a: { k: 0.5, expr: "confident", look: 0.7, lookY: -0.45, tilt: 7, brow: 3, lean: -5, squash: 0.04 }, dur: 8 },
  { t: T_SLAP - 0.04, a: { lean: 4, squash: 0, tilt: -3 }, dur: 3 },
  // after the slap: the samosa (held), straight to the mouth; bite / chew / bite
  { t: T_TAKE + 0.12, a: { pose: "bite", hold: "samosa", expr: "grin", look: 0.2, lookY: 0, tilt: 0, brow: 0, lean: 0 }, dur: 6 },
  { t: T_TAKE + 0.42, a: { expr: "bite" } },
  { t: T_EVERY + 0.5, a: { pose: "hold", expr: "puffed", look: -0.3, tilt: -6 }, dur: 7 },
  { t: T_POCKET + 0.05, a: { pose: "bite", expr: "bite", tilt: 4 }, dur: 5 },
  { t: T_WORKS + 0.05, a: { pose: "hold", expr: "relief", look: 0, tilt: 8 }, dur: 7 },
  { t: T_EXACTLY + 0.2, a: { pose: "bite", expr: "bite", tilt: -3 }, dur: 5 },
  { t: T_EXACTLY + 0.62, a: { pose: "hold", expr: "puffed", tilt: 5 }, dur: 7 },
  { t: T_HIS - 0.05, a: { pose: "bite", expr: "bite", look: 0.6, lookY: -0.2, tilt: -4 }, dur: 5 },
  { t: T_HIS + 0.3, a: { pose: "hold", expr: "puffed" }, dur: 7 },
  // 5.2: he watches the coin in the uncle's palm, chewing
  { t: T_A, a: { look: 0.85, lookY: -0.35, turn: 0.15 } },
  { t: T_DEFL + 0.03, a: { expr: "shock", brow: 4, look: 0.9 }, dur: 3 },
  { t: T_MADE, a: { expr: "puffed", brow: 1 } },
  { t: T_TW2, a: { expr: "smug", turn: 0, look: 0 } },
  { t: T_METAL - 0.1, a: { pose: "bite", expr: "bite" }, dur: 6 },
];
const KID_BEATS: Beat[] = [
  // the chuckle: little shoulder bounces
  { t: T_FUNNY + 0.02, kind: "shrug", amp: 0.9, dur: 7 }, { t: T_FUNNY + 0.2, kind: "shrug", amp: 0.8, dur: 7 }, { t: T_FUNNY + 0.38, kind: "shrug", amp: 0.7, dur: 7 },
  { t: T_FUNNY + 0.05, kind: "hop", amp: 0.3, dur: 4 }, { t: T_FUNNY + 0.3, kind: "hop", amp: 0.25, dur: 4 },
  { t: T_POCKET + 0.1, kind: "squash", amp: 0.8 }, { t: T_HIS, kind: "squash", amp: 0.8 }, { t: T_WORKS + 0.1, kind: "browLift", amp: 1.2 },
  { t: T_SLAP, kind: "squash", amp: 1.1 }, { t: T_SLAP - 0.12, kind: "hop", amp: 0.35, dur: 5 },
  { t: T_TAKE + 0.4, kind: "nod", amp: 1 }, { t: T_EXACTLY + 0.2, kind: "nod", amp: 0.9 },
  { t: T_DEFL + 0.03, kind: "jolt", amp: 1.3 }, { t: T_TW2 + 0.05, kind: "shrug", amp: 1.6, dur: 22 },
];
/** the kid's Act at t for a camera (the hand paths are world points on his card plane) */
const kidAct = (t: number, cam: CamInfo): Act => {
  let a = track(t, KID, {}, KID_BEATS);
  // munching: the jaw works while the cheeks are full
  if (t > T_TAKE + 0.4 && (a.expr === "puffed" || a.expr === "bite" || a.expr === "relief" || a.expr === "smug")) {
    const c = chew(t, T_TAKE);
    a = { ...a, talk: 0.08 + 0.45 * c, hdy: (a.hdy ?? 0) - 7 * c, squash: (a.squash ?? 0) + 0.018 * c, tilt: (a.tilt ?? 0) + 3 * Math.sin((t - T_TAKE) * 5.3) };
  }
  // the chuckle: the head bounces with the laugh
  if (t > T_FUNNY - 0.05 && t < T_THING) a = { ...a, hdy: (a.hdy ?? 0) - 6 * Math.abs(Math.sin((t - T_FUNNY) * 15)) };
  // the right hand: in the pocket and out with the handful; the wind-up (high above his head); the SLAM onto the
  // counter; the grab of the held-out samosa; then the poses take it back
  const HIGH = add(KID_P, [0.36, 1.18, 0.02]), spot = onPlane(cam, COIN_SPOT, KID_P), offer = onPlane(cam, OFFER, KID_P);
  if (t < T_OUT + 0.42) {
    const amt = 1 - smooth((t - (T_OUT + 0.3)) / 0.12);
    a = { ...a, reach: { side: 1, at: handPath(t), amt: Math.max(0.0001, amt) } };
  } else if (t > T_IS - 0.2 && t < T_SLAP - 0.1) {
    a = { ...a, reach: { side: 1, at: HIGH, amt: smooth((t - (T_IS - 0.2)) / 0.22) } };
  } else if (t >= T_SLAP - 0.1 && t < T_TAKE - 0.12) {
    const s1 = smooth((t - (T_SLAP - 0.1)) / 0.1);
    a = { ...a, reach: { side: 1, at: lerp(HIGH, spot, s1), amt: 1 }, hop: (a.hop ?? 0) + 0.05 * s1 * (1 - smooth((t - T_SLAP) / 0.3)) };
  } else if (t >= T_TAKE - 0.12 && t < T_TAKE + 0.16) {
    const g = smooth((t - (T_TAKE - 0.12)) / 0.12), r = 1 - smooth((t - T_TAKE) / 0.16);
    a = { ...a, reach: { side: 1, at: lerp(spot, offer, g), amt: t < T_TAKE ? 1 : r } };
  }
  return a;
};

// ---- the uncle: phone in the right hand, cricket; the left hand: samosa out, the coin swept in, the palm (5.2) ----
const UNC: ActKey[] = [
  { t: S.a / FPS - 0.6, a: { pose: "coin_up", side: 1, hold: "sb_phone", hold2: null, expr: "deadpan", look: 0.7, lookY: 0.15, tilt: 5, turn: 0.12 } },
  { t: T_FUNNY + 0.3, a: { expr: "smile_closed", tilt: 7 } },
  { t: T_THING + 0.1, a: { hold2: "samosa", expr: "deadpan", tilt: 4 }, dur: 6 },
  { t: T_SLAP + 0.02, a: { brow: -1.5 }, dur: 3 },
  { t: T_TAKE + 0.02, a: { hold2: null, brow: 0 }, dur: 2 },
  { t: T_POCKET - 0.05, a: { pose: "cheer", hold: "sb_phone", expr: "laugh", tilt: 9, brow: 3, look: 0.4, lookY: -0.5 }, dur: 5 },
  { t: T_WORKS + 0.12, a: { pose: "coin_up", hold: "sb_phone", expr: "smile_closed", tilt: 5, brow: 1, look: 0.7, lookY: 0.15 }, dur: 7 },
  { t: T_EXACTLY + 0.3, a: { expr: "deadpan", brow: 0, tilt: 3 } },
  // 5.2: he finally looks at the coin in his palm (the lens is on the palm: his face comes back after the hold)
  { t: T_A - 0.12, a: { expr: "deadpan", look: -0.25, lookY: 0.75, turn: -0.05, tilt: -3, brow: 2.5 } },
  { t: T_HISS + 0.02, a: { brow: 5, expr: "doubletake" }, dur: 3 },
  { t: T_SMALL + 0.25, a: { expr: "deadpan", brow: 1.5, look: -0.25, lookY: 0.75, turn: -0.05 } },
  // the look to the lens ("you see?"), the shrug ("so what"), the flick
  { t: T_LOOK, a: { lookAt: "cam", look: 0, lookY: 0, turn: 0, tilt: 4, expr: "side_eye", brow: -1 }, dur: 5 },
  { t: T_SHRUG + 0.05, a: { expr: "deadpan", tilt: -6, brow: 3 }, dur: 4 },
  { t: T_FLICK, a: { expr: "smile_closed", look: -0.3, lookY: -0.5, tilt: 4, brow: 0 } },
];
const UNC_BEATS: Beat[] = [
  { t: T_POCKET + 0.02, kind: "hop", amp: 0.55, dur: 6 }, { t: T_POCKET + 0.35, kind: "hop", amp: 0.4, dur: 5 }, { t: T_POCKET + 0.1, kind: "nod", amp: 1.2 },
  { t: T_FUNNY + 0.4, kind: "nod", amp: 0.6 }, { t: T_EVERY, kind: "nod", amp: 0.5 }, { t: T_EXACTLY + 0.5, kind: "headShake", amp: 0.6 }, { t: T_HIS, kind: "nod", amp: 0.6 },
  { t: T_COIN2 + 0.1, kind: "browLift", amp: 1 }, { t: T_MADE + 0.1, kind: "nod", amp: 0.7 },
  { t: T_HISS + 0.02, kind: "jolt", amp: 0.8 }, { t: T_SHRUG, kind: "shrug", amp: 2.0, dur: 11 }, { t: T_LOOK, kind: "browLift", amp: 1.1, dur: 9 },
  { t: T_FLICK, kind: "nod", amp: -0.8 },
];
/** his left hand's job at t: [world target, amount]: out with the samosa, down onto the coin, the palm up (5.2) */
const UNC_SIDE = -1 as const;
const uncHand = (t: number, cam: CamInfo): [V3, number] => {
  const tray: V3 = [UNC_P[0] - 0.6, 1.05, UNC_P[2] + 0.02];
  if (t < T_THING - 0.15) return [tray, 0];
  if (t < T_THING + 0.1) return [tray, smooth((t - (T_THING - 0.15)) / 0.25)];                               // to the tray (off left)
  if (t < T_THING + 0.4) return [lerp(tray, OFFER, smooth((t - (T_THING + 0.1)) / 0.3)), 1];                  // out with the samosa
  if (t < T_TAKE + 0.06) return [OFFER, 1];
  const coinOn = onPlane(cam, add(COIN_SPOT, [0, 0.04, 0]), UNC_P);
  if (t < T_SWEEP) return [lerp(OFFER, coinOn, smooth((t - (T_TAKE + 0.06)) / (T_SWEEP - T_TAKE - 0.06))), 1];  // down onto the coin
  const rest: V3 = [UNC_P[0] - 0.3, 1.02, UNC_P[2] + 0.02];
  if (t < T_A - 0.2) return [lerp(coinOn, rest, smooth((t - T_SWEEP) / 0.25)), 1 - 0.35 * smooth((t - T_SWEEP - 0.3) / 0.6)];
  // 5.2: the palm comes up in front of his chest; it dips on the tosses and the catches; the flick jerks it up
  const bob = palmDip(t), up = t > T_FLICK - 0.06 ? 0.2 * Math.sin(Math.PI * clamp01((t - (T_FLICK - 0.06)) / 0.22)) : 0;
  return [add(lerp(rest, PALM_PT, smooth((t - (T_A - 0.2)) / 0.3)), [0, -bob + up, 0]), 0.65 + 0.35 * smooth((t - (T_A - 0.2)) / 0.3)];
};
/** the palm's dip: a little scoop before each toss and a give on each catch (m) */
const palmDip = (t: number) => {
  let d = 0;
  for (const [b, dur] of [[B1, B1_DUR], [B2, B2_DUR]]) {
    const x = (t - b) / 0.08; if (x > -1 && x < 0) d += 0.02 * Math.sin(Math.PI * (x + 1));
    const y = (t - b - dur) / 0.12; if (y >= 0 && y < 1) d += 0.026 * Math.sin(Math.PI * y);
  }
  return d;
};
const uncAct = (t: number, cam: CamInfo): Act => {
  const a = track(t, UNC, {}, UNC_BEATS), [at0, amt0] = uncHand(t, cam);
  const six = smooth((t - (T_POCKET - 0.12)) / 0.12) * (1 - smooth((t - (T_WORKS + 0.05)) / 0.2)), amt = amt0 * (1 - six);
  // the thumb scrolls the phone now and then
  const k = 0.5 + 0.5 * Math.sin(t * 7.3) * Math.max(0, Math.sin(t * 1.3));
  return { ...a, k, reach: amt > 0.001 ? { side: UNC_SIDE, at: at0, amt } : null };
};

/** the kid's and the uncle's Puts at t for a camera */
const kidPut = (t: number, cam: CamInfo): Put => ({ who: T.scissorsKid, p: KID_P, a: kidAct(t, cam), swaps: [T_FUNNY, T_TAKE, T_DEFL] });
const uncPut = (t: number, cam: CamInfo): Put => ({ who: T.uncle, p: UNC_P, a: uncAct(t, cam), swaps: [T_A, T_MADE] });


// ======================================================================================================
// the upturned red plastic crate the kid stands on (a scene prop: transit.ts foreground objects are built per canvas)
// ======================================================================================================
const crateTex = () => ctex("sbCrateSide", 256, 128, (g) => {
  g.fillStyle = "#c62a24"; g.fillRect(0, 0, 256, 128);
  g.fillStyle = "#e0463a"; g.fillRect(0, 0, 256, 10);
  g.fillStyle = "#7d1612";
  for (let i = 0; i < 6; i++) for (let j = 0; j < 2; j++) { const x = 14 + i * 40, y = 26 + j * 48; g.beginPath(); g.roundRect(x, y, 30, 36, 6); g.fill(); }
  g.fillStyle = "rgba(255,255,255,0.18)"; g.fillRect(0, 118, 256, 10);
});
foreground({
  a: S.a - 14, b: S.b + 14, shot: 7, pos: [KID_P[0], 0, KID_P[2]], yaw: 0.08,
  make: () => {
    const grp = new THREE.Group();
    const m = new THREE.Mesh(roundBox(0.5, CRATE_H, 0.36, { r: 0.03, rTop: 0.03, step: 0.5, tile: 1 }), lam("sbCrate", () => ({ map: crateTex() }), SURF.glazed));
    m.castShadow = true; m.receiveShadow = true;
    grp.add(m);
    return grp;
  },
});

// ======================================================================================================
// the coin: the handful (jingle), the twenty in his fingers, on the counter, swept, in the palm (deflate), the flick
// ======================================================================================================
const deflD = COIN_D20 * 0.52;
/** the flick: from the palm up and toward the lens, spinning (seam ⑤) */
const FLICK: FlightOpts = { t0: T_FLICK + 0.06, p0: add(PALM_PT, [0, 0.05, 0.05]), v0: [0.08, 3.3, 4.3], spin: 3.6, axis: [1, 0, 0], metal: "rupee20", d: deflD, asHero: true, trail: true, speed: 0.4, end: "fly" };
/** where the coin rests in his cupped palm (5.2) */
const COIN_REST = add(PALM_PT, [0, 0.035, 0.05]);
/** the coin in his palm (5.2): position, size factor, flip (deg about the screen horizontal: tipped back it reads as a
 *  squashed face; a full turn on each toss) and roll (deg about its own axis: it spins as the air rushes out) */
const palmCoin = (t: number): { p: V3; s: number; flip: number; roll: number } => {
  let hop = 0, flip = -8, roll = 0, s = 1;
  for (const [b, dur, h] of [[B1, B1_DUR, 0.09], [B2, B2_DUR, 0.06]]) {
    const u = (t - b) / dur;
    if (u >= 0 && u < 1) { hop = h * 4 * u * (1 - u); flip += 360 * smooth(u); }
  }
  const sq = (t - T_SQ) / (T_PUFF - T_SQ), pf = (t - T_PUFF) / (T_HISS - T_PUFF), sh = (t - T_HISS) / (T_SMALL - T_HISS);
  // the landing SQUASH (it tips back flat), the PUFF (it swells and trembles like a held breath)
  if (sq >= 0 && sq < 1) { flip += 58 * Math.sin(Math.PI * sq); s = 1 + 0.06 * Math.sin(Math.PI * sq); }
  if (pf >= 0 && pf < 1) { s = 1 + 0.17 * smooth(pf); roll = 7 * Math.sin(pf * 20); }
  // the SHRINK: a fizzing, spinning deflate to half, an overshoot that springs back (boing), then still
  if (t >= T_HISS) {
    const e = sh >= 1 ? 1 : sh * sh * (3 - 2 * sh), late = Math.max(0, t - T_SMALL);
    s = 1.17 + (SMALL - 1.17) * e - (sh >= 1 ? SMALL * 0.12 * Math.exp(-late * 9) * Math.sin(late * 28) : 0);
    roll = 360 * e + (sh < 1 ? 16 * Math.sin(sh * 42) : 0);
    if (sh < 1) hop = 0.012 * Math.sin(sh * 33);
    else hop = 0.02 * Math.exp(-late * 10) * Math.abs(Math.sin(late * 20));
  }
  return { p: add(COIN_REST, [0, hop - palmDip(t), 0]), s, flip, roll };
};
/** the cupped palm under the coin (an ink hand, as the cast's hands are; the coin sits in it) and the thumb over its edge */
const drawPalm = (p: Pen) => {
  const g = p.g;
  g.save(); g.lineJoin = "round"; g.lineCap = "round"; g.strokeStyle = INK; g.fillStyle = INK;
  g.lineWidth = 44; g.beginPath(); g.moveTo(132, 196); g.lineTo(116, 262); g.stroke();                  // the wrist
  for (let i = 0; i < 4; i++) {                                                                          // fingers curling up behind it
    const x0 = 166 + i * 12, y0 = 166 - i * 4, x1 = 204 + i * 11, y1 = 94 + i * 17;
    g.lineWidth = 27 - i * 2.5; g.beginPath(); g.moveTo(x0, y0); g.quadraticCurveTo(x1 + 16, y0 - 12, x1, y1); g.stroke();
  }
  g.beginPath(); g.ellipse(128, 172, 106, 50, 0, 0, Math.PI * 2); g.fill();                             // the cupped palm
  g.strokeStyle = "#4e3759"; g.lineWidth = 7; g.beginPath(); g.ellipse(124, 160, 84, 28, 0, Math.PI * 1.06, Math.PI * 1.94); g.stroke();
  g.restore();
};
const drawThumb = (p: Pen) => {
  const g = p.g;
  g.save(); g.lineCap = "round"; g.strokeStyle = INK;
  g.lineWidth = 30; g.beginPath(); g.moveTo(52, 118); g.quadraticCurveTo(50, 72, 90, 48); g.stroke();
  g.strokeStyle = "#4e3759"; g.lineWidth = 6; g.beginPath(); g.moveTo(46, 100); g.quadraticCurveTo(48, 72, 78, 56); g.stroke();
  g.restore();
};
/** the dashed ring of the size it WAS (the hold): the half-size coin sits inside its old outline */
const drawGhost = (p: Pen) => {
  const g = p.g, C = 128, R = 116;
  g.lineCap = "round";
  for (let i = 0; i < 18; i++) {
    const a0 = (i / 18) * Math.PI * 2, a1 = a0 + ((Math.PI * 2) / 18) * 0.55;
    g.strokeStyle = INK; g.lineWidth = 12; g.beginPath(); g.arc(C, C, R, a0, a1); g.stroke();
    g.strokeStyle = "#fff4cc"; g.lineWidth = 5.5; g.beginPath(); g.arc(C, C, R, a0 + 0.03, a1 - 0.03); g.stroke();
  }
};
/** the palm, thumb and ring cards (5.2): fade in as the palm comes up, out as the lens pulls back to his face */
const palmCards = (out: Stage, t: number, cam: CamInfo) => {
  const vis = smooth((t - (T_A - 0.15)) / 0.15) * (1 - smooth((t - (T_UP + 0.05)) / 0.22));
  if (vis < 0.02) return;
  const c = palmCoin(t), base = add(COIN_REST, [0, -palmDip(t), 0]), r: V3 = [cam.right.x, cam.right.y, cam.right.z];
  const toCam = v3.norm([cam.pos.x - base[0], cam.pos.y - base[1], cam.pos.z - base[2]]);
  const at = (dx: number, dy: number, dz: number): V3 => add(add(add(base, r, dx), [0, dy, 0]), toCam, dz);
  const a = Math.round(vis * 10) / 10, W = COIN_D20 * 1.85;
  const soft = (key: string, draw: (p: Pen) => void, P: V3, w: number, cw = 256) =>
    out.fx.push({ key: `${key}|${a}`, cw, ch: cw, draw: (pp) => { pp.g.globalAlpha = a; draw(pp); pp.g.globalAlpha = 1; }, x: P[0], y: P[1], z: P[2], w, h: w, mode: a > 0.95 ? "cut" : "soft" });
  soft("sbPalm", drawPalm, at(0, -0.006, -0.03), W);
  soft("sbThumb", drawThumb, at(-0.07, -0.05, 0.03), W * 0.42, 128);
  // the ring of the old size, popping in once the shrink has settled, held through the hold
  const g = smooth((t - (T_SMALL + 0.02)) / 0.12) * (1 - smooth((t - (T_UP + 0.05)) / 0.18));
  if (g > 0.02) {
    const ga = Math.round(g * 10) / 10, pop = 1 + 0.12 * Math.exp(-(t - T_SMALL) * 8) * Math.sin((t - T_SMALL) * 16);
    out.fx.push({ key: `sbGhost|${ga}`, cw: 256, ch: 256, draw: (pp) => { pp.g.globalAlpha = ga; drawGhost(pp); pp.g.globalAlpha = 1; }, x: base[0], y: base[1], z: base[2] + 0.01, w: COIN_D20 * 1.1 * pop, h: COIN_D20 * 1.1 * pop, mode: "soft" });
  }
  void c;
};
/** where the coin is at t (null while it is hidden in his fist) */
export const coinAt20 = (t: number, cam: CamInfo): { p: V3; mode: "hand" | "counter" | "slide" | "palm" | "fly" | "fist" } | null => {
  if (t < T_PICK) return null;
  if (t < T_SLAP) { const pl = act(newStage(), cam, t, kidPut(t, cam)); return { p: add(handWorld(cam, pl, 1), [0.0, 0.055, 0.03]), mode: "hand" }; }
  if (t < T_SWEEP) return { p: COIN_SPOT, mode: "counter" };
  if (t < T_SWEEP + 0.16) return { p: lerp(COIN_SPOT, onPlane(cam, COIN_SPOT, UNC_P), smooth((t - T_SWEEP) / 0.16)), mode: "slide" };
  if (t < T_A - 0.08) return { p: COIN_SPOT, mode: "fist" };
  if (t < FLICK.t0) return { p: palmCoin(t).p, mode: "palm" };
  return { p: flightPos(FLICK, t) ?? PALM_PT, mode: "fly" };
};
/** seam ④ / ⑤ for the TRANSITIONS pass: the handful in the kid's palm at the start, the flicked coin at the end */
export const SEAM4 = { at: (f: number): V3 => add(handPath(f / FPS), JINGLE_OFF), r: 0.09 };
export const SEAM5 = { at: (f: number): V3 => flightPos(FLICK, f / FPS) ?? PALM_PT, r: deflD / 2 };
// SEAM 4 (TRANSITIONS pass): FILL match, the copper heap filling the fort lens (a 0.3 m patch round the dive point)
// locked onto the handful filling this lens; this lens keeps its own orientation and angle, then pulls back out
matchInto(7, { kind: "fill", orient: "own", fov: "own", from: (f) => fortDiveAt(f), fromR: 0.3, to: (f) => SEAM4.at(f), toR: SEAM4.r, release: 16 });

// ======================================================================================================
// cameras
// ======================================================================================================
/** the two-shot from the customer side: the kid in front (lower), the uncle behind the counter (higher) */
const TWO = { pos: [13.98, 1.36, 1.7] as V3, look: [14.0, 1.16, -1.3] as V3, fov: 46 };
/** 5.2: the extreme close-up on the coin in his palm (the coin ~35 % of the frame width, a little above the centre) */
const ECU_LOOK: V3 = add(COIN_REST, [0, 0.004, 0]);
const ECU = { pos: add(ECU_LOOK, [0.04, 0.045, 1.24]), look: ECU_LOOK, fov: 30 };
/** 5.2 after the hold: his face for the look and the shrug (eyes at ~38 % of the frame, the palm at ~60 %) */
const MCU5 = { pos: [UNC_P[0] - 0.07, 1.52, 0.12] as V3, look: [UNC_P[0] - 0.05, 1.415, UNC_P[2] + 0.03] as V3, fov: 40 };
/** the macro on the pocket: the lens rides the hand out of the pocket */
const POCKET_OFF: V3 = [0.03, 0.16, 0.5];
const pocketCam = (f: number): Shot => {
  const h = handPath(f / FPS);
  return { pos: add(h, POCKET_OFF), look: add(h, [0, -0.01, 0]), fov: 38, roll: 0.06 };
};
/** the two-shot: a creep in, a punch-in with a dutch on the slap */
const twoCam = (f: number): Shot => {
  const x = f - fOf(T_THING), punch = smooth((f - fOf(T_SLAP) + 2) / 5) * 0.05 * (1 - 0.5 * smooth((f - fOf(T_SLAP) - 10) / 30));
  const k = Math.exp(-0.0012 * Math.max(0, x)) * (1 - punch), az = (-7 + 13 * smooth((f - fOf(T_FUNNY)) / 110)) * (Math.PI / 180);
  const d0 = v3.sub(TWO.pos, TWO.look), d: V3 = [d0[0] * Math.cos(az) + d0[2] * Math.sin(az), d0[1], -d0[0] * Math.sin(az) + d0[2] * Math.cos(az)];
  return { pos: add(TWO.look, d, k), look: TWO.look, fov: TWO.fov, roll: 0.06 * smooth((f - fOf(T_SLAP) + 2) / 5) * (1 - smooth((f - fOf(T_SLAP) - 8) / 26)) };
};
/** 5.2: the ECU on the palm: a creep in, a 3 % punch as the coin puffs, then held still on the half-size coin */
const ecuCam = (f: number): Shot => {
  const x = f - fOf(T_A), punch = 0.03 * smooth((f - fOf(T_PUFF)) / 4) * (1 - 0.6 * smooth((f - fOf(T_SMALL)) / 12));
  const k = Math.exp(-0.0011 * Math.max(0, x)) * (1 - punch), d = v3.sub(ECU.pos, ECU.look);
  return { pos: add(ECU.look, d, k), look: ECU.look, fov: ECU.fov, roll: -0.02 };
};
/** 5.2 after the hold: up to his face (the look, the shrug), creeping in */
const mcu5Cam = (f: number): Shot => {
  const x = f - fOf(T_UP), k = Math.exp(-0.0014 * Math.max(0, x)), d = v3.sub(MCU5.pos, MCU5.look);
  return { pos: add(MCU5.look, d, k), look: MCU5.look, fov: MCU5.fov, roll: -0.03 };
};
const F_FLICK = fOf(FLICK.t0);
const flickCam = (f: number): Shot => {
  const A = full(mcu5Cam(f)), t = f / FPS, c = flightPos(FLICK, Math.max(FLICK.t0, t)) ?? FLICK.p0;
  const u = smooth((f - F_FLICK + 1) / 8), w = burst(0.35)((f - F_FLICK) / 18);
  // tilt up after the coin; the lens rises a little and backs off so the coin coming at it stays ~0.5 m away
  const base = add(A.pos, [0, 0.28 * w, 0.1 * w]), zc = c[2] + 0.5, smax = (base[2] + zc + Math.hypot(base[2] - zc, 0.25)) / 2;
  const pos: V3 = [base[0], base[1], smax];
  return { pos, look: lerp(A.look, c, u), fov: A.fov, roll: A.roll + 0.07 * w, track: c, trackR: deflD };
};

export const CAMS: Record<number, Key[]> = {
  7: ordered([
    { f: S.a - 12, s: pocketCam },                                                                      // the hand out of the pocket
    { f: fOf(T_FUNNY) - 1, dur: 22, ease: burst(0.22), s: twoCam },                                      // pull back to the two-shot
    { f: fOf(T_PUSH), dur: 22, ease: burst(0.3), s: ecuCam },                                          // 5.2 push into his palm
    { f: fOf(T_UP), dur: 8, s: mcu5Cam },                                                               // after the hold: up to his face
    { f: F_FLICK - 2, dur: 1, s: flickCam },                                                             // ride up with the flick
  ]),
};
export const DOF: Dof[] = [
  { f: S.a - 12, cInf: 14 },
  { f: fOf(T_FUNNY) + 4, dur: 14, cInf: 9, focus: () => [KID_P[0], 0.95, KID_P[2]] },
  { f: fOf(T_PUSH) + 4, dur: 14, cInf: 11, focus: () => COIN_REST },
  { f: fOf(T_UP), dur: 4, cInf: 10, focus: () => [UNC_P[0], 1.58, UNC_P[2]] },
  { f: F_FLICK, dur: 8, cInf: 14 },
];
export const KICKS: Kick[] = [[T_SLAP, 1.2], [T_SMALL, 0.35]];

// ======================================================================================================
// staging
// ======================================================================================================
export const stage = (shot: ShotDef, t: number, f: number, cam: CamInfo, out: Stage) => {
  void shot;
  const kp = act(out, cam, t, kidPut(t, cam));
  act(out, cam, t, uncPut(t, cam));
  // the handful jingling in his palm as it comes out of the pocket (seam ④), until he picks the twenty out
  if (t < T_PICK + 0.05) {
    const h = t < T_OUT + 0.42 ? handPath(t) : handWorld(cam, kp, 1);
    // SEAM 4 (TRANSITIONS pass): the handful faces the lens, so it fills the frame at the fill match
    jingle(out, { p: add(h, JINGLE_OFF), t0: T_OUT - 0.3, t1: T_PICK, n: 8, metal: { rupee20: 3, silver: 4, gold: 1 }, d: 0.1, spread: 0.075, hop: 0.07, hz: 3.4, seed: 11, face: "cam" });
  }
  const c = coinAt20(t, cam);
  if (c) {
    if (c.mode === "hand") hero(out, { p: c.p, metal: "rupee20", d: COIN_D20, face: "cam", tilt: -18 + 10 * Math.sin(t * 6), slot: 0 });
    else if (c.mode === "counter") hero(out, { p: add(c.p, [0, 0.008 + 0.03 * Math.max(0, Math.sin((t - T_SLAP) * 30)) * Math.exp(-(t - T_SLAP) * 9), 0]), metal: "rupee20", d: COIN_D20, face: "up", tilt: 6 * Math.exp(-(t - T_SLAP) * 6) * Math.sin((t - T_SLAP) * 40), slot: 0 });
    else if (c.mode === "slide") hero(out, { p: add(c.p, [0, 0.03, 0]), metal: "rupee20", d: COIN_D20, face: "cam", tilt: -50, slot: 0 });
    else if (c.mode === "palm") { const pc = palmCoin(t); hero(out, { p: pc.p, metal: "rupee20", d: COIN_D20 * pc.s, face: "cam", tilt: pc.flip, roll: pc.roll, slot: 0 }); }
    else if (c.mode === "fly") flight(out, FLICK);
  }
  // 5.2: the cupped palm, the thumb, the ring of the old size; the squeaky hiss and a puff of air as it shrinks
  palmCards(out, t, cam);
  if (t > T_HISS - 0.05 && t < T_SMALL + 0.5) {
    const pc = palmCoin(t), r: V3 = [cam.right.x, cam.right.y, cam.right.z];
    puffs(out, add(pc.p, r, COIN_D20 * 0.55 * pc.s + 0.02), 0.2, t, T_HISS, { hiss: true, dur: 0.5, seed: 9 });
    puffs(out, add(pc.p, [0, 0.02, 0.03]), 0.16, t, T_HISS + 0.04, { n: 5, dur: 0.45, seed: 5 });
    if (t > T_PUFF && t < T_HISS + 0.1) glint(out, add(pc.p, add(r, [0, 0.03, 0.02], COIN_D20 * 0.35)), 0.1, 0.8, { gain: 3 });
  }
  if (t > T_SMALL + 0.25 && t < T_SMALL + 0.6) glint(out, add(palmCoin(t).p, [0.015, 0.02, 0.02]), 0.06, Math.sin(Math.PI * (t - T_SMALL - 0.25) / 0.35), { gain: 2.2 });
  // steam off the kettle on the stove behind him, and off the fresh samosa
  steam(out, [UNC_M[0] + 1.4, 1.32, -1.75], 0.4, t, { seed: 3, k: 0.9, n: 3 });
  if (t > T_TAKE + 0.1) { const hp = handWorld(cam, kp, 1); steam(out, add(hp, [0, 0.12, 0.04]), 0.22, t, { seed: 7, k: 0.7, n: 2 }); }
  // the slap: the impact star, a couple of crumbs of dust off the counter
  if (t > T_SLAP - 0.1 && t < T_SLAP + 0.4) { impact(out, add(COIN_SPOT, [0, 0.06, 0.05]), 0.34, t, T_SLAP); puffs(out, add(COIN_SPOT, [0, 0.01, 0.05]), 0.28, t, T_SLAP, { n: 5, seed: 4, dur: 0.45 }); }
  // the munch: samosa crumbs flying off his mouth
  for (const t0 of [T_TAKE + 0.45, T_EXACTLY + 0.25, T_METAL - 0.02]) {
    if (t > t0 && t < t0 + 1.4) debris(out, add(KID_P, [0.06, 0.92, 0.1]), t, cam, { t0, n: 7, speed: 0.9, size: 0.03, seed: Math.round(t0 * 10), floor: 0.0, up: 0.6, life: 1.3 });
  }
  // the flick: a ting off his thumb, speed lines round the climbing coin
  if (t > FLICK.t0 - 0.05 && t < FLICK.t0 + 0.6) {
    glint(out, add(FLICK.p0, [0, 0.03, 0.03]), 0.2, 1 - smooth((t - FLICK.t0) / 0.25), { gain: 4 });
    const p = flightPos(FLICK, t);
    if (p) speedLines(out, p, t, cam, { t0: FLICK.t0, t1: FLICK.t0 + 0.6, size: 0.4, n: 9, radial: true, gain: 0.8 });
  }
};
void glide; void T_EVERY; void T_RUPEES; void T_END; void LEAD; void T_METAL;
