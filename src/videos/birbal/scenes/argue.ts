// ARGUE: shots 11, 12, 13, 14, 15 (lines 11-15, courtyard, cy_blue). Owner SCENE-COURTYARD. The comedy centre.
//   11     HARD CUT 2 (2 f before "So"). Birbal fans his fire; the emperor MARCHES in from the left in profile on
//          "marches over", stops dead on "And", finds Birbal on "finds", and on "this" his head tips back, and back, as
//          the frame widens (the reveal) and the pot slides in at the top. His plume curls into a question mark.
//   12-14  TALK (T9, 8 f crossfade; ONE held frame, 12 / 13 / 14 joined). The emperor front-on, bending in toward the
//          squatting Birbal so both heads are big. 12: "Birbal!" (he snaps down at him), the finger jabbed up at the pot
//          ("are you cooking it"), swung across to the cat ("or hiding it from the cat?"); the cat gives him one long
//          offended look; he smirks at his own joke and leans in for a reaction. 13: none. Birbal feeds ONE twig with
//          two fingers, fans it three times, and on "Give it time" raises one calm finger, eyes on the fire (lip-synced).
//          14: "It'll never cook up there!": both arms thrown up, the plume bolt upright and vibrating, a stamp on
//          "never"; the cat's ears go flat; Birbal fans on. The poor man, under a quilt on the charpai, sips his tea
//          and watches; he flinches at the outburst.
//   15     TALL (T10, 8 f crossfade). Birbal stops fanning ("Why not, Majesty?"), points the fan at his fire ("My fire")
//          and up the rig at the pot ("is closer"), then swings it UNDER and across to the far lamp ("than your lamp"); a
//          small smile on "was". The emperor's arms sink; his eyes follow the fan to the lamp; the plume curls again.
//          HOLD anchored on shot 16's first frame: MATCH 1 leaves from exactly VIEWS.tall.
// Key action in TALK sits above the 62 % line (the fire itself may sit in the caption band: main's decision 3).
import type { Key, Dof } from "../camkit";
import { LENS_PX, focusPath } from "../camkit";
import type { ShotDef } from "../shots";
import type { Stage, CamInfo } from "../cast";
import type { V3, View } from "../sets/types";
import { BEATS, shotByLabel } from "../shots";
import { smooth } from "../timing";
import { F, V, hold, reveal, creep, HOLD, SLOW } from "./shotkit";
import { track, speechBeats, listenBeats } from "./anim";
import type { Act, ActKey, Beat } from "./anim";
import { aimK, release } from "./kit";
import { R } from "../rcast";
import {
  MK, FIRE, POT, LAMP, CAT_HEAD, BIRBAL_HEAD, BIRBAL_EYES, EMPEROR_EYES, SC, BIRBAL_BASE,
  W, kf, birbal, emperor, shake, cat, guest, sipK, twigFlare, twigToss, feedReach, breathe,
} from "./courtyard_cast";

const S11 = shotByLabel("11"), S12 = shotByLabel("12"), S14 = shotByLabel("14"), S15 = shotByLabel("15"), S16 = shotByLabel("16");

// ---------------- camera ----------------
/** the reveal starts on "finds" and is still easing out under the crossfade to the two-shot */
const R0 = F(W(11, "over")) + 6, R1 = S12.a + 2;
/** TALK: ONE held frame through three lines (12-14 joined): a near-still creep while the insult lands, breathing a
 *  little faster on the outburst ("never": 0.25 %/f), settling after it */
const NEVER = F(BEATS["14.never"]);
const TV = V("courtyard", "talk"), TALK_DX = -0.105, TALK_PULL = 1.15, S13 = shotByLabel("13");
const TALK_VIEW: View = { pos: [TV.pos[0] + TALK_DX, TV.pos[1], TV.look[2] + (TV.pos[2] - TV.look[2]) * TALK_PULL], look: [TV.look[0] + TALK_DX, TV.look[1], TV.look[2]], fov: TV.fov };
const TALK_CAM = creep(TALK_VIEW, S13.a, [[S12.a, 0.0002], [NEVER - 9, 0.0002], [NEVER + 2, 0.0018], [S14.b - 2, 0.0006]]);
export const CAMS: Record<number, Key[]> = {
  11: [{ f: S11.a, s: reveal(hold(V("courtyard", "tall_arrive"), R0, SLOW), hold(V("courtyard", "tall"), R1, HOLD), R0, R1 - R0) }],
  12: [{ f: S12.a, s: TALK_CAM }], 13: [{ f: S12.a, s: TALK_CAM }], 14: [{ f: S12.a, s: TALK_CAM }],
  /** MATCH 1 leaves from here: exactly VIEWS.tall at shot 16's first frame (the dissolve's centre) */
  15: [{ f: S16.a, s: hold(V("courtyard", "tall"), S16.a, HOLD, [0.3, 0]) }],
};
/** TALK on 9 px: the focus rides the speaker (the emperor, Birbal on "Birbal doesn't even look up", the emperor) */
export const DOF: Dof[] = [
  { f: S11.a, cInf: LENS_PX.master },
  { f: S12.a, cInf: LENS_PX.talk, focus: focusPath([[S12.a, EMPEROR_EYES], [F(BEATS["13.birbal"]) - 2, BIRBAL_EYES], [F(BEATS["14"]) - 2, EMPEROR_EYES]], 12) },
  { f: S15.a, cInf: LENS_PX.master },
];

// ---------------- the named times (s) ----------------
/** Birbal's fanning rates (strokes a second): slow in 11-12, three quick strokes in 13, slow again in 14 */
const FAN0 = 38.6, FAN_RATE = 1.3, FAN14 = BEATS["14"] + 0.1, FAN14_RATE = 1.45, FAN3_RATE = 3.2;
export const ARGUE_T = {
  /** 11: the emperor stops dead (the march ends) */
  stop: W(11, "and") + 0.05,
  /** 13: Birbal's twig goes into the fire, and his three fan strokes start */
  twig: BEATS["13.birbal"] + 0.28, fan3: W(13, "doesn't") + 0.14,
  /** 13: the third stroke lands here (all three before "Give") */
  fan3End: W(13, "doesn't") + 0.14 + 3 / FAN3_RATE,
  /** 12 / 14: the cat's offended look; its ears go flat */
  catLook: BEATS["12.cat"] + 0.1, catFlat: BEATS["14.never"],
};
/** the twig's flight into the fire (s); how much nearer Birbal the emperor stands in TALK (m) */
/** the emperor stands well left of the woodpile (a clear gap to the cat: no arm round it) */
const TWIG_FLY = 0.3, EMP_X = -1.0, MARCH_X = -0.9;
/** the emperor's march (11): 1.2 m/s, 0.52 m steps (2.3 steps a second), stopping dead on the mark */
const SPEED = 1.2, STRIDE = 0.62, STEP = 0.8 * STRIDE * SC.akbar;
const walkX = (t: number) => MARCH_X - SPEED * Math.max(0, ARGUE_T.stop - t);
/** Birbal's slow fanning from before shot 11 (k counts strokes; the fan in his right hand, reaching across) */
const fanK = (t: number) => FAN_RATE * (t - FAN0);

// ---------------- Birbal (11-15: one continuous act; his eyes never leave the fire) ----------------
// The fan lives in his RIGHT hand (it reaches across to fan the fire: courtyard_cast fanAcross); the LEFT hand, on the
// frame's inside, holds the next twig, tosses it in and raises the finger.
const birbalKeys = (kFire: number, kPot: number, kLamp: number): ActKey[] => [
  { t: FAN0, a: { ...BIRBAL_BASE, pose: "fan", side: 1, hold: "palmFan", hold2: "twig", k: 0, rate: FAN_RATE, amp: 0.8 } },
  // 13 "But Birbal": the fan rests on his knee; the left hand lifts its one twig toward the flame, two fingers ...
  { t: BEATS["13"] - 0.15, a: { rate: 0, k: Math.ceil(fanK(BEATS["13"] - 0.15)) }, dur: 6 },
  { t: BEATS["13"] - 0.05, a: { pose: "feed", side: -1, hold: "twig", hold2: "palmFan", k: 0, rate: 0, expr: "talk_smile" }, dur: 8 },
  { t: BEATS["13"] + 0.15, a: { k: 0.6 }, dur: 10 },
  // ... a small flick: the twig arcs into the fire ("doesn't")
  { t: ARGUE_T.twig, a: { hold: null, k: 0.72 }, dur: 3 },
  { t: ARGUE_T.twig + 0.12, a: { k: 0 }, dur: 12 },
  // "even look up": three quick strokes of the fan at the flame
  { t: ARGUE_T.fan3, a: { pose: "fan", side: 1, hold: "palmFan", hold2: null, k: 0, rate: FAN3_RATE, amp: 1 }, dur: 8 },
  { t: ARGUE_T.fan3End, a: { rate: 0, k: 3 }, dur: 4 },
  // "Give it time.": one calm raised finger (the left hand, inside the frame), eyes still down (lip-synced)
  { t: BEATS["13.give"], a: { pose: "finger", side: -1, hold: null, hold2: "palmFan", k: 0, rate: 0, talk: true, expr: "serene" }, dur: 8 },
  { t: BEATS["13.time"], a: { rate: 1.6 }, dur: 4 },
  { t: BEATS["13.time"] + 0.34, a: { rate: 0, k: 1, talk: false, expr: "talk_smile" }, dur: 5 },
  // 14: back to his fanning while the emperor rages (no reaction at all)
  { t: FAN14, a: { pose: "fan", side: 1, hold: "palmFan", hold2: null, k: 0, rate: FAN14_RATE, amp: 0.75 }, dur: 8 },
  // 15 "Why not, Majesty?": the fan stops; he answers mildly (lip-synced)
  { t: BEATS["15"] - 0.05, a: { rate: 0, k: Math.ceil(FAN14_RATE * (BEATS["15"] - 0.05 - FAN14)), talk: true, expr: "talk_smile" }, dur: 6 },
  // "My fire": the fan points at the fire ...
  { t: W(15, "My"), a: { pose: "aim", side: 1, hold: "palmFanPoint", hold2: null, k: kFire }, dur: 10 },
  // "is closer": ... and up along the rig toward the pot ...
  { t: W(15, "is"), a: { k: kPot }, dur: 11 },
  // "than your lamp": ... then swings UNDER and across to the far lamp (k falling: down, right, up-right)
  { t: W(15, "than"), a: { k: kLamp }, dur: 17 },
  // "was.": a small smile, still looking at his fire
  { t: BEATS["15.was"], a: { expr: "confident" }, dur: 8 },
  { t: BEATS["15.was"] + 0.36, a: { talk: false }, dur: 3 },
];
const BIRBAL_BEATS: Beat[] = [
  { t: ARGUE_T.twig + 0.06, kind: "nod", amp: 0.5 },
  ...speechBeats(BEATS["13.give"], BEATS["14"] - 0.1, 0.8, 3),
  { t: BEATS["13.give"], kind: "browLift", amp: 0.5 },
  { t: W(15, "Why"), kind: "shrug", amp: 0.45 },
  ...speechBeats(BEATS["15.majesty"], BEATS["15.was"] + 0.4, 0.7, 5),
  { t: BEATS["15.was"] + 0.05, kind: "nod", amp: 0.7 },
];

// ---------------- the emperor ----------------
/** 11: the march, in profile facing right; the stop dead; "finds" Birbal; "this": the head goes back, and back */
const MARCH: ActKey[] = [
  { t: S11.a / 30 - 1, a: { sideView: true, sideMode: "walk", expr: "stern", brow: -0.6, nod: 0.05 } },
  { t: ARGUE_T.stop, a: { sideMode: "stand", nod: 0 }, dur: 4 },
  { t: BEATS["11.finds"], a: { expr: "stern", lookAt: BIRBAL_HEAD, brow: -1 }, dur: 6 },
  { t: BEATS["11.this"], a: { expr: "awe", lookAt: POT, tilt: -16, brow: 0 }, dur: 7 },
  { t: BEATS["11.this"] + 0.24, a: { tilt: -28, expr: "doubletake" }, dur: 10 },
];
const MARCH_BEATS: Beat[] = [
  { t: ARGUE_T.stop, kind: "squash", amp: 0.8 },
  { t: BEATS["11.finds"], kind: "browLift", amp: -0.5 },
  { t: BEATS["11.this"] + 0.24, kind: "jolt", amp: 0.5 },
];
const marchMood = (t: number) => {
  const walking = t < ARGUE_T.stop, ph = (walkX(t) - walkX(0)) / (2 * STEP);
  const bob = walking ? 5 * Math.sin(2 * Math.PI * 2 * ph) : 0;
  const d = (t - ARGUE_T.stop) * 30, kick = d > 0 ? 18 * Math.exp(-d / 6) * Math.sin((2 * Math.PI * d) / 10) : 0;
  const d2 = (t - BEATS["11.this"] - 0.2) * 30, kick2 = d2 > 0 ? -12 * Math.exp(-d2 / 6) * Math.sin((2 * Math.PI * d2) / 10) : 0;
  return { lift: kf(t, [[0, 1.0], [BEATS["11.this"], 0.6, 10]]), bend: kf(t, [[0, 0], [BEATS["11.this"] + 0.3, 0.75, 14]]), sway: bob + kick + kick2 };
};

/** TALK + 15: front-on beside the woodpile, bending in at the squatting Birbal; k of his pointing hand from the camera */
const TALK_BEND = 13;
const talkKeys = (kPot: number, kCat: number): ActKey[] => [
  // the crossfade: still gaping up at the pot, hands on hips
  { t: S12.a / 30 - 0.4, a: { pose: "fold", expr: "awe", nod: -0.55, turn: 0.3, lookAt: POT, bend: 3 } },
  // "Birbal!": snaps down at him and bends in
  { t: BEATS["12"], a: { expr: "angry", nod: 0.12, turn: 0.45, bend: TALK_BEND, lookAt: BIRBAL_HEAD, talk: true }, dur: 5 },
  // "are you cooking it": the finger jabbed up at the pot (eyes stay on Birbal: sarcasm)
  { t: W(12, "are"), a: { pose: "aim", side: 1, k: kPot, expr: "scoff" }, dur: 8 },
  { t: BEATS["12.cooking"], a: { k: kPot - 0.04, lookAt: POT }, dur: 3 },
  { t: BEATS["12.cooking"] + 0.12, a: { k: kPot }, dur: 4 },
  { t: W(12, "it"), a: { k: kPot - 0.03, lookAt: BIRBAL_HEAD }, dur: 3 },
  { t: W(12, "it") + 0.1, a: { k: kPot }, dur: 4 },
  // "or hiding it from the cat?": the finger swings across and down to the cat
  { t: BEATS["12.hiding"], a: { k: kCat, lookAt: CAT_HEAD, expr: "smug", turn: 0.55 }, dur: 9 },
  { t: BEATS["12.cat"], a: { k: kCat - 0.035 }, dur: 3 },
  { t: BEATS["12.cat"] + 0.12, a: { k: kCat }, dur: 4 },
  // the smirk at his own joke; then he leans right in for Birbal's reaction
  { t: BEATS["12.cat"] + 0.3, a: { pose: "fold", expr: "evil_grin", talk: false, lookAt: BIRBAL_HEAD, turn: 0.45, bend: 9 }, dur: 9 },
  { t: BEATS["13"] + 0.15, a: { expr: "smug" }, dur: 8 },
  { t: BEATS["13.birbal"] + 0.2, a: { bend: TALK_BEND + 4, brow: 1.2, nod: 0.18 }, dur: 14 },
  // "doesn't even look up": nothing comes; the smirk drains away
  { t: BEATS["13.look"], a: { expr: "deadpan", brow: 0.3 }, dur: 10 },
  // "Give it time.": the finger; he straightens, an eye twitches, the brows come down
  { t: BEATS["13.give"] + 0.1, a: { expr: "stern", brow: -0.6, bend: 6, nod: 0 }, dur: 8 },
  { t: BEATS["13.time"] + 0.2, a: { expr: "hmph", brow: -1.2 }, dur: 6 },
  // 14 "It'll never cook up there!": both arms thrown up at the pot (lip-synced)
  { t: BEATS["14"], a: { pose: "armsup", k: 1, expr: "angry", talk: true, bend: 7, turn: 0.2, nod: -0.25, lookAt: POT, brow: 0 }, dur: 5 },
  { t: BEATS["14.there"], a: { lookAt: BIRBAL_HEAD, nod: 0.05, turn: 0.4 }, dur: 5 },
  { t: BEATS["14.there"] + 0.3, a: { talk: false }, dur: 3 },
  // 15: the arms sink slowly while Birbal answers; his eyes follow the fan: the fire, the pot, the lamp
  { t: BEATS["15"] - 0.2, a: { k: 0, expr: "stern", brow: -0.4 }, dur: 60 },
  { t: W(15, "My"), a: { lookAt: FIRE, nod: 0.15, expr: "deadpan" }, dur: 6 },
  { t: W(15, "is") + 0.1, a: { lookAt: POT, nod: -0.3 }, dur: 8 },
  { t: W(15, "than") + 0.15, a: { lookAt: LAMP, turn: 0.6, nod: -0.1 }, dur: 12 },
  { t: BEATS["15.lamp"] + 0.1, a: { expr: "awe", brow: 0.6 }, dur: 8 },
];
const TALK_BEATS: Beat[] = [
  { t: BEATS["12"], kind: "jolt", amp: 0.7 },
  ...speechBeats(BEATS["12"] + 0.1, BEATS["12.cat"] + 0.3, 1.0, 7),
  { t: BEATS["12.cat"] + 0.32, kind: "shrug", amp: 0.7 },
  { t: BEATS["12.cat"] + 0.36, kind: "browLift", amp: 0.8 },
  { t: BEATS["13.time"] + 0.2, kind: "nod", amp: -0.6 },
  { t: BEATS["14.never"], kind: "hop", amp: 0.35, dur: 6 },
  ...speechBeats(BEATS["14"], BEATS["14.there"] + 0.3, 1.2, 9),
  { t: BEATS["14.there"], kind: "jolt", amp: 0.8 },
  { t: BEATS["15.was"], kind: "doubletake", amp: 0.6, dur: 22 },
];
const talkMood = (t: number) => {
  const vib = kf(t, [[0, 0], [BEATS["14"], 1, 3], [BEATS["14.there"] + 0.45, 0, 16]]);
  return {
    lift: kf(t, [[0, 0.6], [BEATS["12"], 0.95, 4], [BEATS["12.cat"] + 0.3, 0.8, 8], [BEATS["13.give"], 0.55, 10], [BEATS["13.time"] + 0.2, 0.75, 6], [BEATS["14"], 1.2, 3], [BEATS["15"] + 0.3, 0.55, 30], [BEATS["15.lamp"], 0.4, 14]]),
    bend: kf(t, [[0, 0.75], [BEATS["12"], 0, 4], [BEATS["15.lamp"] + 0.1, 0.85, 16]]),
    sway: 2.6 * vib * Math.sin(t * 2 * Math.PI * 9) + shake(t, 0.35 * vib) + kf(t, [[0, 0], [BEATS["12"], 8, 2], [BEATS["12"] + 0.1, 0, 8]]),
  };
};

/** THE EMPEROR'S BODY LANGUAGE on top of his keys (additive, card lean + head offset): he rocks on his own words, a
 *  slower weight shift while he listens; still on the outburst (the arms do that) */
const SPEAKS: readonly [number, number][] = [[BEATS["12"], BEATS["12.cat"] + 0.35], [BEATS["14"], BEATS["14.there"] + 0.35]];
const life = (t: number, a: Act): Act => {
  // how much he is talking, eased over 8 frames at each end of his lines (never a switch: a switch would pop the card)
  const talking = SPEAKS.reduce((w, [a0, a1]) => Math.max(w, Math.min(smooth((t - a0 + 0.2) / 0.27), 1 - smooth((t - a1) / 0.27))), 0);
  const k = kf(t, [[0, 0.5], [BEATS["12"], 1, 6], [BEATS["12.cat"] + 0.35, 0.5, 10], [BEATS["14"], 0.25, 4], [BEATS["15"], 0.6, 12]]);
  const lean = talking * 2.4 * Math.sin(2 * Math.PI * (t / 1.25)) + (1 - talking) * 1.4 * Math.sin(2 * Math.PI * (t / 2.3 + 0.2));
  return { ...a, lean: (a.lean ?? 0) + k * lean, hdx: (a.hdx ?? 0) + k * 3 * Math.sin(2 * Math.PI * (t / 1.7 + 0.4)) };
};

// ---------------- the cat and the guest ----------------
const catAct = (t: number) => ({
  up: kf(t, [[0, 0.88], [ARGUE_T.catLook, 0.3, 6], [ARGUE_T.catLook + 1.2, 0.88, 8]]),
  turn: kf(t, [[0, 0], [ARGUE_T.catLook, 1, 6], [ARGUE_T.catLook + 1.2, 0, 8]]),
  look: kf(t, [[0, 0], [ARGUE_T.stop, -0.6, 3], [ARGUE_T.stop + 0.6, 0, 6], [ARGUE_T.catLook + 0.1, -0.9, 3], [ARGUE_T.catLook + 1.1, 0, 4]]),
  expr: (t >= ARGUE_T.catLook - 0.07 && t < ARGUE_T.catLook + 1.25) || (t >= ARGUE_T.catFlat - 0.07 && t < ARGUE_T.catFlat + 1.4) ? "offended" as const : "calm" as const,
  flat: kf(t, [[0, 0], [ARGUE_T.catFlat, 1, 3], [ARGUE_T.catFlat + 1.4, 0, 10]]),
  flick: 0.3 * Math.sin(2 * Math.PI * (t / 1.9)) + kf(t, [[0, 0], [ARGUE_T.stop, 1, 3], [ARGUE_T.stop + 0.2, 0, 8], [ARGUE_T.catFlat, -1, 2], [ARGUE_T.catFlat + 0.15, 1, 3], [ARGUE_T.catFlat + 0.35, 0, 8]]),
});
const GUEST_KEYS: ActKey[] = [
  { t: 40, a: { expr: "relief", lookAt: EMPEROR_EYES } },
  { t: BEATS["12.cat"] + 0.25, a: { expr: "smile" }, dur: 8 },
  { t: BEATS["13.birbal"], a: { expr: "relief", lookAt: BIRBAL_HEAD }, dur: 8 },
  { t: BEATS["13.time"], a: { expr: "smile_closed" }, dur: 8 },
  { t: BEATS["14.never"], a: { expr: "nervous", lookAt: EMPEROR_EYES }, dur: 4 },
  { t: BEATS["15"] + 0.2, a: { expr: "relief", lookAt: BIRBAL_HEAD }, dur: 8 },
  { t: BEATS["15.lamp"], a: { lookAt: LAMP, expr: "smile" }, dur: 8 },
];
const GUEST_BEATS: Beat[] = [
  { t: BEATS["14.never"], kind: "jolt", amp: 0.9 },
  { t: BEATS["13.time"] + 0.1, kind: "nod", amp: 0.6 },
  { t: BEATS["15.lamp"] + 0.3, kind: "nod", amp: 0.8 },
];
/** the guest sips except while the emperor rages (14) */
const guestSip = (t: number) => sipK(t, 2.7, 1.1) * (1 - kf(t, [[0, 0], [BEATS["14"] - 0.1, 1, 5], [BEATS["15"] + 0.4, 0, 10]]));

// ---------------- staging ----------------
export const stage = (shot: ShotDef, t: number, _f: number, cam: CamInfo, out: Stage) => {
  const L = shot.label, B = MK.birbal;
  // Birbal (k of the pointing fan from where this camera sees him: fire left and low, the pot up the rig, the lamp
  // high on the right: the swing goes UNDER, k falling 0.5 -> 0)
  const kFire = aimK(cam, B, FIRE, 0.6), kPot = 0.56, kLamp = -0.22;
  /** the twig held out toward the flame, arm straight, at chest height (TALK: above the 62 % line) */
  const TWIG_AT: V3 = [FIRE[0] + 0.1, 0.5, B[2] + 0.05];
  const bAct = (tt: number, beats: Beat[] = []) => feedReach(track(tt, birbalKeys(kFire, kPot, kLamp), BIRBAL_BASE, beats), TWIG_AT);
  // his own slow, calm sway on his heels (the fire's rhythm, not the emperor's)
  const bb = bAct(t, BIRBAL_BEATS);
  birbal(out, cam, t, { ...bb, lean: (bb.lean ?? 0) + 1.1 * Math.sin(2 * Math.PI * (t / 2.6 + 0.3)) });
  const rel = release(cam, { who: R.birbal, p: B, a: { ...bAct(ARGUE_T.twig - 2 / 30), lookAt: FIRE } }, ARGUE_T.twig - 2 / 30);
  twigToss(out, t, rel.t, rel.p, TWIG_FLY);
  twigFlare(out, cam, t, rel.t + TWIG_FLY, 0.9);
  // the emperor
  if (L === "11") {
    const x = walkX(t), ph = (((x - walkX(0)) / (2 * STEP)) % 1 + 1) % 1, p: V3 = [x, MK.emperor[1], MK.emperor[2]];
    const a: Act = { ...track(t, MARCH, {}, MARCH_BEATS), phase: ph };
    emperor(out, cam, t, p, a, marchMood(t), { so: { stride: STRIDE } });
  } else {
    const EP: V3 = [EMP_X, MK.emperor[1], MK.emperor[2]], kPotE = aimK(cam, EP, POT, 1.15 * SC.akbar), kCatE = aimK(cam, EP, CAT_HEAD, 1.15 * SC.akbar);
    const p: V3 = [EMP_X, MK.emperor[1], MK.emperor[2]];
    emperor(out, cam, t, p, life(t, track(t, talkKeys(kPotE, kCatE), {}, TALK_BEATS)), talkMood(t));
  }
  cat(out, cam, t, catAct(t));
  // the guest arrives with the two-shot (shot 12 on)
  if (L !== "11") {
    const g = track(t, GUEST_KEYS, {}, [...GUEST_BEATS, ...listenBeats(BEATS["12"], BEATS["12.cat"] + 0.3, 0.5, 11)]);
    guest(out, cam, t, { ...g, pose: "sip", side: 1, hold: "clayCup", k: guestSip(t) });
  }
  breathe(out, cam, t);
};
