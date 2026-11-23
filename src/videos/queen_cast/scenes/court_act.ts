// COURT ACTING (owner SCENE-COURT): who does what in shots 7 and 10, as word-anchored keys (scenes/anim.ts track()).
// v2.4: shots 8, 9a and 9b are Birbal at home (scenes/home.ts); the court is two shots:
//   7   (morning, HARD CUT in) the empty cushion; the emperor's eyes slide to it, one eyebrow up, the plume curls into a
//       question mark; he looks round the hall, offers an open hand at the empty seat on "Birbal"; the court murmurs;
//       the messenger hurries in with Birbal's reply and gives the court salute before the crossfade to home (929)
//   10  (sunset, an 8 f crossfade in from home) the emperor still waiting, chin on fist, fingers drumming; the three
//       rivals mime the stirring in unison (mocking the cooking we just saw), then laugh (squeezed eyes, a thigh slapped,
//       a hand on the belly; never a hand over the mouth); the forced smile and the twitching eye; on "dal" he stands so
//       fast the plume whips, and the laughing stops dead. The messenger is gone.
// Faces, expressions and visemes are the frozen system: this file only sequences them. The emperor sits cross-legged
// (mode "cross"), the courtiers STAND, cards are front-on or in profile.
import type { Stage, CamInfo, Place } from "../cast";
import type { V3 } from "../sets/types";
import { R, courtier, crowd, plumed } from "../rcast";
import { BEATS } from "../shots";
import { atIn, FPS } from "../timing";
import { act, M, PT, along } from "./kit";
import { grounded } from "./court_fall";
import { track, listenBeats } from "./anim";
import type { Act, ActKey, Beat } from "./anim";
import * as FX from "../fx_beats";

/** the two court shots: "A" = 7 (morning), "C" = 10 (sunset) */
export type Run = "A" | "C";
/** which acting run a shot belongs to */
export const runOf = (label: string): Run => (label === "7" ? "A" : "C");

// ---------------- the words (s) ----------------
const W = (k: string) => BEATS[k];
export const T7 = {
  next: W("7"), morning: atIn(7, "morning"), something: atIn(7, "something"), weird: W("7.weird"), happens: atIn(7, "happens"),
  emperors: atIn(7, "emperor's"), smartest: W("7.smartest"), minister: atIn(7, "minister"), birbal: W("7.birbal"), skips: W("7.skips"), court: atIn(7, "court"),
};
export const T10 = {
  the: W("10"), court: atIn(10, "court"), delighted: W("10.delighted"), india: W("10.india"), cleverest: W("10.cleverest"), man: atIn(10, "man"),
  beaten: W("10.beaten"), by: atIn(10, "by"), dal: W("10.dal"),
};
/** the messenger bursts in just after "Birbal" (as if the emperor's open hand had summoned him) and stops dead on
 *  "court"; MW0 / MW1 = the walk's start and end (s). Exported for SOUND. */
export const MW0 = T7.birbal + 0.1, MW1 = T7.court + 0.02;
/** where the messenger stops (m right of the set's mark; negative = left): between the front rival and the back rank,
 *  so his salute covers no rival's face */
export const MESS_DX = -0.17;
/** the twitches of the emperor's eye in shot 10 (s): each one jerks the head and flicks the plume */
export const TWITCH = [T10.cleverest + 0.04, T10.man + 0.1, T10.beaten + 0.02, T10.beaten + 0.3];

const k = (t: number, a: Act, dur?: number): ActKey => (dur === undefined ? { t, a } : { t, a, dur });
const sm = (x: number) => { const u = Math.max(0, Math.min(1, x)); return u * u * (3 - 2 * u); };
/** 0 -> 1 from t0 over n frames (smooth), landing 2 f early like every reaction */
const up = (t: number, t0: number, n: number) => sm((t - (t0 - 2 / FPS)) * FPS / n);
/** a decaying spring 0 -> + -> - ... from t0 (period P f, decay tau f) */
const spring = (t: number, t0: number, P: number, tau: number) => { const x = (t - (t0 - 2 / FPS)) * FPS; return x < 0 ? 0 : Math.exp(-x / tau) * Math.sin((2 * Math.PI * x) / P); };

// ---------------- places (lazy: the set's marks) ----------------
type Spots = {
  emp: V3; empHead: V3; mess: V3; messStart: V3; messHeadStand: V3; cushion: V3;
  cHead: V3[]; courtiers: V3[]; guards: { i: number; p: V3 }[];
};
let SP: Spots | null = null;
const spots = (): Spots => {
  if (SP) return SP;
  const emp = M("court", "emperor"), m0 = M("court", "messenger"), mess: V3 = [m0[0] + MESS_DX, m0[1], m0[2]], cushion = PT("court", "cushion");
  const courtiers = [0, 1, 2, 3, 4, 5].map((i) => M("court", `courtier${i + 1}`));
  // nobody nearer the lens than the messenger's mark (they would shadow the cushion): guards nearer stay off stage
  const guards = [0, 1, 2, 3].map((i) => ({ i, p: M("court", `guard${i + 1}`) })).filter((g) => g.p[2] <= mess[2] - 0.2);
  SP = {
    emp, empHead: [emp[0], emp[1] + 0.95, emp[2]], mess, messStart: [mess[0] - 1.15, mess[1], mess[2]],
    messHeadStand: [mess[0], 1.5, mess[2]], cushion,
    cHead: courtiers.map((c, i) => [c[0], c[1] + 1.5 * (courtier(i).s ?? 1), c[2]] as V3), courtiers, guards,
  };
  return SP;
};

// ---------------- THE EMPEROR ----------------
/** the emperor's plume (rcast plumed): bend = the question mark, lift = 0 limp .. 1 bolt upright, sway = degrees */
export const plumeAt = (run: Run, t: number): { bend: number; lift: number; sway: number } => {
  const idle = 2.5 * Math.sin(t * 2 * Math.PI * 0.37) + 1.5 * Math.sin(t * 2 * Math.PI * 0.91 + 1.3);
  if (run === "A") {
    // puzzled: it curls over into a question mark on "weird" (overshooting a little), holds through "Birbal" and
    // straightens, perked up, as the messenger bursts in
    const q = up(t, T7.weird, 10) * (1 + 0.12 * spring(t, T7.weird + 10 / FPS, 9, 5)) - 0.8 * up(t, T7.skips, 8);
    const lift = 0.5 + 0.16 * up(t, T7.skips, 6);
    return { bend: Math.max(0, q), lift, sway: idle + 9 * spring(t, T7.weird, 11, 7) + 7 * spring(t, T7.skips, 9, 5) };
  }
  // C: wilted at sunset; it perks as the court jeers, flicks with every twitch, and WHIPS bolt upright on "dal"
  let lift = 0.12 + 0.1 * up(t, T10.court, 12), sway = idle * 0.5, bend = 0.32 - 0.2 * up(t, T10.court, 12);
  for (const tw of TWITCH) { lift += 0.16 * Math.max(0, spring(t, tw, 6, 3)); sway += 7 * spring(t, tw, 5, 3); }
  const rise = up(t, T10.dal, 3);
  if (rise > 0) {
    lift = lift + (1.0 - lift) * rise + 0.15 * Math.max(0, spring(t, T10.dal + 3 / FPS, 8, 6));
    bend *= 1 - rise;
    sway = sway * (1 - rise) - 26 * spring(t, T10.dal, 8, 7);
  }
  return { bend, lift, sway };
};

let EMP: Record<Run, { keys: ActKey[]; base: Act; beats: Beat[] }> | null = null;
const empTracks = () => {
  if (EMP) return EMP;
  const S = spots(), cush = S.cushion, c0 = S.cHead[0], c1 = S.cHead[1];
  EMP = {
    A: {
      // holding court, attention on the hall (screen right); the slide to the empty cushion is a slow numeric look
      base: { mode: "cross", pose: "sit_cross", expr: "neutral", look: 0.4, lookY: -0.05, turn: 0.1 },
      keys: [
        k(T7.next, { expr: "stern" }, 8),
        k(T7.something, { look: -0.78, lookY: 0.55 }, 14),                       // the eyes SLIDE to the empty cushion
        k(T7.something + 0.22, { turn: -0.17, nod: 0.12 }, 12),                    // the head follows, a beat late
        k(T7.weird, { expr: "scoff", brow: 1.3 }, 8),                              // one eyebrow up
        k(T7.happens, { tilt: -7, bend: 3 }, 12),                                  // the head tips, he leans in
        k(T7.smartest, { look: 0.6, lookY: -0.05, turn: 0.22, tilt: 5, nod: 0, expr: "stern", brow: 0.6 }, 9), // round the hall for him...
        k(T7.minister + 0.12, { look: -0.82, lookY: 0.55, turn: -0.2, tilt: -5, nod: 0.12, expr: "side_eye" }, 9), // ...back at the seat
        k(T7.minister + 0.38, { pose: "sweep", side: -1, k: 0 }, 6),              // the hand comes up across the chest...
        k(T7.birbal - 0.14, { k: 0.85 }, 9),                                       // ...and opens out at the empty seat: "Birbal?"
        k(T7.birbal, { brow: 2.4, expr: "scoff", bend: 2 }, 7),
        // the messenger bursts in from the left: the eyes snap to him, the hand drops back to the knee
        k(T7.skips + 0.1, { pose: "sit_cross" }, 8),
        k(T7.skips, { lookAt: S.messHeadStand, look: 0, lookY: 0, turn: -0.22, tilt: 0, nod: -0.05, brow: 0.6, expr: "stern", bend: 0 }, 7),
        k(T7.court + 0.12, { bend: 2.5, brow: 1.2, turn: -0.18 }, 9),             // he leans in to hear the reply
      ],
      beats: [{ t: T7.next - 0.05, kind: "nod", amp: 0.45 }, { t: T7.morning + 0.1, kind: "nod", amp: 0.55 }, { t: T7.weird, kind: "browLift", amp: 0.6, dur: 20 }, { t: T7.birbal + 0.05, kind: "nod", amp: -0.6 },
        { t: T7.skips + 0.05, kind: "jolt", amp: 0.5 }],
    },
    C: {
      // sunset, still waiting: chin on fist, the other hand drumming on the knee, eyes on the empty cushion; the court's
      // mime; the forced smile and the twitching eye; on "dal" he STANDS so fast the plume whips
      base: { mode: "cross", pose: "chin", side: 1, rate: 3, expr: "deadpan", lookAt: cush, tilt: 7, bend: 4, turn: -0.08 },
      keys: [
        k(T10.court, { lookAt: c1, expr: "side_eye", rate: 5.5, turn: -0.16 }, 7),   // the eyes slide to the miming rivals; drumming faster
        k(T10.delighted, { brow: -1.6, tilt: 4 }, 8),
        k(T10.india, { pose: "sit_cross", rate: 0, tilt: 0, bend: 0, turn: -0.1, expr: "frozen_smile", brow: 0.4 }, 7), // sits up: the forced smile
        k(T10.by, { expr: "stern", brow: -1.2, nod: 0.08 }, 5),                     // the smile cracks
        k(T10.dal, { mode: "stand", pose: "stand", expr: "angry", lookAt: c0, nod: -0.06, brow: 0.5, turn: -0.12 }, 5), // UP
        k(T10.dal + 0.25, { pant: 0.55 }, 8),
      ],
      beats: [
        { t: T10.the + 0.1, kind: "eyeroll", amp: 0.8, dur: 20 },
        ...TWITCH.map((tw, i): Beat => ({ t: tw, kind: "jolt", amp: 0.32 + 0.06 * i })),
        { t: T10.by - 0.05, kind: "breath", amp: 0.6, dur: 14 },
        { t: T10.dal, kind: "rise", amp: 1.25 },
      ],
    },
  };
  return EMP;
};
/** the emperor's eye twitch on top of frozen_smile's own (one lid flutters shut and open over 4 frames) */
const twitchLid = (t: number): number | undefined => {
  for (const tw of TWITCH) { const x = Math.round((t - (tw - 2 / FPS)) * FPS); if (x >= 0 && x < 4) return [0.55, 0.85, 0.35, 0.1][x]; }
  return undefined;
};

// ---------------- THE MESSENGER (profile, facing the emperor; shot 7 only) ----------------
/** he hurries in from off screen left, panting, stops dead on "court" and gives the court salute (palm to the forehead,
 *  head bent), holding it, still panting, through the crossfade to home */
const MES_A = (): { keys: ActKey[]; base: Act; beats: Beat[] } => ({
  base: { sideView: true, sideMode: "walk", expr: "pained", pant: 1, lean: 7 },
  keys: [
    k(MW1, { sideMode: "stand", lean: -2.5, expr: "nervous" }, 4),             // stops DEAD
    k(MW1 + 0.14, { lean: 1 }, 9),
    k(MW1 + 0.06, { sideArm: "salute", nod: 0.26 }, 6),                       // the court salute
    k(MW1 + 0.4, { pant: 0.7 }, 10),
  ],
  beats: [{ t: MW1, kind: "squash", amp: 0.8 }],
});
/** where the messenger's feet are (shot 7: he walks in) and his walk phase */
const messengerAt = (run: Run, t: number): { p: V3; phase?: number; on: boolean } => {
  const S = spots();
  if (run === "C" || t < MW0 - 0.05) return { p: S.messStart, on: false };
  const u = Math.max(0, Math.min(1, (t - MW0) / (MW1 - MW0)));
  const e = u < 1 ? u * (1.25 - 0.25 * u) : 1;               // fast, braking only at the very end (he stops DEAD)
  return { p: along(S.messStart, S.mess, e), phase: Math.min(t, MW1) * 2.9, on: true };
};

// ---------------- THE COURTIERS ----------------
type CK = { base: Act; keys: ActKey[]; beats?: Beat[] };
let CRT: Record<Run, CK[]> | null = null;
const crtTracks = () => {
  if (CRT) return CRT;
  const S = spots(), E = S.empHead, MS = S.messHeadStand, cu = S.cushion, H = S.cHead;
  /** which way courtier j is from courtier i on screen (the lens looks along -z: +x is screen right) */
  const side = (i: number, j: number): -1 | 1 => (H[j][0] >= H[i][0] ? 1 : -1);
  const mime = (t: number, i: number, look: V3 | "cam"): ActKey => k(t, { pose: "stir", k: 0, rate: 1.6, amp: 1, lookAt: look, expr: i === 1 ? "grin" : "smug" }, 6);
  /** the GIGGLE: squeezed eyes, the shoulders shaking, a thigh slapped and a hand on the belly; the face stays clear
   *  (a hand or sleeve over the mouth read as a surgical mask) */
  const titter = (t: number, sd: -1 | 1, laugh = 1): ActKey => k(t, { pose: "kneeslap", side: sd, k: 0, rate: 1.3 + 0.15 * sd, expr: "laugh", laugh }, 6);
  const hush = (t: number): ActKey => k(t, { pose: "waist", expr: "shock", laugh: 0, lookAt: [S.emp[0], S.emp[1] + 1.6, S.emp[2]] }, 4);
  /** courtier i WHISPERS to courtier j: leans in toward him and murmurs on the narration's rhythm, then back */
  const wh = (i: number, t0: number, t1: number, j: number): ActKey[] => { const d = side(i, j); return [k(t0, { lookAt: H[j], lean: 3 * d, turn: 0.16 * d, tilt: 3 * d, talk: "mime" }, 7), k(t1, { talk: false, lean: 0, turn: 0, tilt: 0 }, 9)]; };
  /** courtier i LISTENS to courtier j's whisper: leans and tips his head toward him (the nods are beats) */
  const ls = (i: number, t0: number, t1: number, j: number): ActKey[] => { const d = side(i, j); return [k(t0, { lookAt: H[j], lean: 1.8 * d, turn: 0.1 * d, tilt: 5 * d }, 8), k(t1, { lean: 0, turn: 0, tilt: 0 }, 10)]; };
  const nods = (t0: number, n = 2, amp = 0.6): Beat[] => Array.from({ length: n }, (_, j) => ({ t: t0 + 0.2 + 0.33 * j, kind: "nod" as const, amp: amp * (1 - 0.15 * j) }));
  CRT = {
    // 7: the court MURMURS at the empty seat (whispering pairs of screen neighbours, a chin stroked, arms folded,
    // heads shaken) and turns as one to the messenger
    A: [
      { base: { pose: "waist", expr: "neutral", lookAt: E }, keys: [k(T7.next + 0.14, { lookAt: cu, expr: "side_eye" }, 7), k(T7.happens + 0.43, { pose: "chin", side: -1, rate: 0, expr: "smug" }, 8),
        ...ls(0, T7.smartest + 0.05, T7.minister + 0.5, 3), k(T7.birbal, { lookAt: cu, brow: 1.5 }, 6),
        k(T7.skips + 0.12, { pose: "waist", lookAt: MS, expr: "neutral", brow: 0 }, 7), k(T7.court + 0.25, { lookAt: H[3], expr: "smug" }, 6)],
        beats: [...nods(T7.smartest + 0.05), { t: T7.birbal, kind: "browLift", amp: 0.7 }] },
      { base: { pose: "waist", expr: "neutral", lookAt: E }, keys: [k(T7.morning + 0.1, { lookAt: cu }), ...wh(1, T7.weird + 0.05, T7.happens + 0.35, 2), k(T7.happens + 0.2, { expr: "smug" }, 8),
        k(T7.happens + 0.6, { pose: "fold" }, 8), k(T7.smartest, { lookAt: E }), k(T7.birbal + 0.1, { lookAt: H[2], expr: "grin" }, 6),
        k(T7.skips + 0.18, { lookAt: MS, expr: "neutral", pose: "waist" }, 7)],
        beats: [{ t: T7.minister + 0.1, kind: "headShake", amp: 0.5 }] },
      { base: { pose: "waist", expr: "neutral", lookAt: E }, keys: [k(T7.something - 0.05, { lookAt: cu, expr: "scoff" }, 7), ...ls(2, T7.weird + 0.07, T7.happens + 0.38, 1),
        k(T7.happens + 0.2, { expr: "smug" }, 8), k(T7.birbal, { lookAt: E }), k(T7.skips + 0.1, { lookAt: MS, expr: "neutral" }, 7)],
        beats: [{ t: T7.something - 0.1, kind: "hop", amp: 0.45, dur: 8 }, ...nods(T7.weird + 0.07)] },
      { base: { pose: "waist", expr: "neutral", lookAt: E }, keys: [k(T7.something + 0.1, { lookAt: cu }), k(T7.happens + 0.05, { pose: "chin", side: 1, rate: 0, expr: "stern" }, 8),
        ...wh(3, T7.smartest, T7.minister + 0.45, 0), k(T7.birbal, { lookAt: E, pose: "waist" }, 8), k(T7.skips + 0.3, { lookAt: MS })] },
      { base: { pose: "waist", expr: "stern", lookAt: E }, keys: [...wh(4, T7.something, T7.happens + 0.2, 5), k(T7.happens + 0.35, { lookAt: cu }),
        k(T7.minister + 0.2, { pose: "fold" }, 8), k(T7.court, { lookAt: MS })],
        beats: [{ t: T7.emperors + 0.1, kind: "headShake", amp: 0.45 }] },
      { base: { pose: "waist", expr: "neutral", lookAt: E }, keys: [...ls(5, T7.something + 0.05, T7.happens + 0.3, 4), k(T7.happens + 0.55, { pose: "chin", side: -1, rate: 0, expr: "smug" }, 8),
        k(T7.minister + 0.3, { lookAt: cu }), k(T7.court + 0.1, { lookAt: MS, pose: "waist" }, 8)],
        beats: nods(T7.something + 0.05, 3) },
    ],
    // 10: smug from the start (a day of "still cooking"); the mime in unison, the laughing, the hush
    C: [
      { base: { pose: "waist", expr: "grin", lookAt: H[3] }, keys: [mime(T10.court - 0.05, 0, H[3]), titter(T10.india, 1), hush(T10.dal + 0.1)], beats: [{ t: T10.dal + 0.1, kind: "jolt", amp: 1 }] },
      { base: { pose: "waist", expr: "smug", lookAt: H[2] }, keys: [mime(T10.court - 0.05, 1, H[2]), titter(T10.india + 0.04, -1), hush(T10.dal + 0.1)], beats: [{ t: T10.dal + 0.1, kind: "jolt", amp: 1 }] },
      { base: { pose: "waist", expr: "smug", lookAt: H[1] }, keys: [mime(T10.court - 0.05, 2, H[1]), titter(T10.india + 0.08, 1), hush(T10.dal + 0.1)], beats: [{ t: T10.dal + 0.1, kind: "jolt", amp: 1 }] },
      { base: { pose: "fold", expr: "smug", lookAt: E }, keys: [k(T10.the, { expr: "grin" }, 7), k(T10.delighted, { lookAt: H[0], pose: "waist" }, 8), k(T10.cleverest, { expr: "laugh", laugh: 0.6 }, 6), hush(T10.dal + 0.12)] },
      { base: { pose: "waist", expr: "smug", lookAt: H[5] }, keys: [k(T10.court, { expr: "grin", lookAt: H[1] }, 8), titter(T10.india + 0.15, -1, 0.7), hush(T10.dal + 0.12)] },
      { base: { pose: "chin", side: -1, rate: 0, expr: "smug", lookAt: H[4] }, keys: [k(T10.the, { pose: "waist" }, 8), k(T10.man, { expr: "grin", lookAt: H[2] }, 8), hush(T10.dal + 0.12)],
        beats: [{ t: T10.the + 0.2, kind: "headShake", amp: 0.5 }] },
    ],
  };
  return CRT;
};

/** the courtiers LISTEN: small nods and tilts a beat after the narrator's stressed words (anim.ts listenBeats), each on
 *  his own seed; the doubters (a negative amp) shake their heads instead. Not while they mime or giggle in shot 10. */
const LISTEN: Record<Run, Beat[][]> = {
  A: [0.55, 0.5, -0.45, 0.4, -0.35, 0.45].map((a, i) => listenBeats(T7.next, T7.court + 0.6, a, 11 + i)),
  C: [0.5, 0.5, 0.45, 0.4, -0.4, 0.45].map((a, i) => listenBeats(T10.the - 0.5, T10.court - 0.1, a, 31 + i)),
};

// ---------------- the guards (palace guards at the back: they idle, and jump when the emperor stands) ----------------
const guardAct = (run: Run, t: number): Act => {
  const keys: ActKey[] = run === "C" ? [k(T10.dal + 0.12, { expr: "shock" }, 4)] : [];
  return track(t, keys, { expr: "stern", lookAt: spots().empHead }, run === "C" ? [{ t: T10.dal + 0.12, kind: "jolt", amp: 0.8 }] : []);
};

// ---------------- staging ----------------
/** blink triggers on the big expression changes (an eye closes through each swap) */
const SWAPS_E = [T7.weird, T7.birbal, T10.india, T10.dal];
const SWAPS_M = [MW1];

/** THE COURT, peopled and acting, for one frame of run `run` */
/** every character's Act at story time t in run `run` (pure; what courtStage draws; SOUND and the checks read it) */
export const courtActs = (run: Run, t: number) => {
  const e = empTracks()[run], C = crtTracks()[run], m = messengerAt(run, t), mt = run === "A" ? MES_A() : null;
  const ma = m.on && mt ? track(t, mt.keys, mt.base, mt.beats) : null;
  return {
    emperor: track(t, e.keys, e.base, e.beats), plume: plumeAt(run, t), lid: run === "C" ? twitchLid(t) : undefined,
    courtiers: C.map((c, i) => track(t, c.keys, c.base, [...(c.beats ?? []), ...LISTEN[run][i]])),
    messenger: ma && m.phase !== undefined && t < MW1 + 0.1 ? { ...ma, phase: m.phase } : ma, messengerP: m.p,
  };
};

/** THE COURT, peopled and acting, for one frame of run `run` */
export const courtStage = (run: Run, t: number, cam: CamInfo, out: Stage) => {
  const S = spots(), A = courtActs(run, t);
  // the emperor (plume = his mood)
  act(out, cam, t, { who: plumed(R.akbar, A.plume), p: S.emp, a: A.emperor, noBlob: true, swaps: SWAPS_E, ...(A.lid !== undefined ? { fo: { blink: A.lid } } : {}) });
  // the courtiers (all six with the full idle: in a held frame the crowd carries the life)
  A.courtiers.forEach((a, i) => act(out, cam, t, { who: courtier(i), p: S.courtiers[i], a }));
  // the guards at the back
  for (const g of S.guards) act(out, cam, t, { who: crowd(g.i, "guard"), p: g.p, a: guardAct(run, t), idle: "extra" });
  // the messenger (shot 7; every frame grounded: his lowest drawn point rests ON the carpet)
  const mpl: Place | null = A.messenger ? grounded(out, cam, t, { who: R.messenger, p: A.messengerP, a: A.messenger, swaps: SWAPS_M }, { margin: 0.004 }) : null;
  // breath in the cold hall: everyone on a slow rhythm, the messenger panting fast (strongest in the morning)
  const kb = run === "A" ? 1 : 0.65;
  FX.breathAll(out, cam, t, { k: kb, skip: (p) => p === mpl });
  if (mpl) FX.breathOf(out, cam, mpl, t, { k: kb, period: 0.95, life: 0.75 });
};
