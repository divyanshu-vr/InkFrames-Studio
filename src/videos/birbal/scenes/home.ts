// HOME: shots 8, 9a, 9b (lines 8-9, courtyard: morning, noon, sunset). Owner SCENE-COURTYARD. v2.4 (2026-11-14, the
// user): the messenger's stirring mime in court read as "Birbal cooking in the court", so while the voice gives Birbal's
// reply and the time ladder we SEE him at home, in the hook's close frame (VIEWS.tall_close: Birbal, the twig fire, the
// teak door; the pot stays ABOVE the frame, so "And finds this" in shot 11 is still the reveal). 8 f crossfade in from
// the court, two time dissolves in the locked frame (noon, sunset), 8 f crossfade back to the court for shot 10.
//   8   "I'll come when my khichdi is cooked." (lip-synced): serene, in no hurry, eyes on his fire; his left hand holds
//       one twig out toward it and on "cooked" flicks it in (the flames jump). The fan rests in his right hand.
//   9a  "At noon, it's still cooking.": the same spot in hard noon light; he fans the tiny fire lazily, one bead of
//       sweat on "noon", a slow sleepy blink on "still".
//   9b  "At sunset, still cooking.": chin on his fist, eyes closed, perfectly content; one slow breath; the eyes open
//       half on "still cooking" and close again.
// Each shot has its own act: the incoming layer of a time dissolve already holds the new pose, so the dissolve itself
// carries the change (time passing) and nothing travels on screen across it. One camera function, a near-still creep. Birbal never looks
// up (courtyard_cast). Nothing here needs the 62 % line's waiver except the fire itself, as in shot 1.
import type { Key, Dof } from "../camkit";
import { LENS_PX } from "../camkit";
import type { ShotDef } from "../shots";
import type { Stage, CamInfo } from "../cast";
import type { V3 } from "../sets/types";
import { BEATS, shotByLabel, XFADE } from "../shots";
import { V, hold } from "./shotkit";
import { track, speechBeats } from "./anim";
import type { ActKey, Beat } from "./anim";
import { release } from "./kit";
import { R } from "../rcast";
import { sweat } from "../fx2";
import { FPS } from "../timing";
import { BIRBAL_BASE, BIRBAL_EYES, MK, FIRE, W, birbal, cat, feedReach, twigToss, twigFlare, breathe, eyesOf, SC } from "./courtyard_cast";

const S8 = shotByLabel("8"), S9A = shotByLabel("9a"), S9B = shotByLabel("9b");
/** ONE camera function across both time dissolves (the frame is locked): a near-still creep (0.05 %/f) */
const HOME_HOLD = hold(V("courtyard", "tall_close"), S8.a, 0.0005);
export const CAMS: Record<number, Key[]> = { 8: [{ f: S8.a, s: HOME_HOLD }], 9.1: [{ f: S8.a, s: HOME_HOLD }], 9.2: [{ f: S8.a, s: HOME_HOLD }] };
/** close on Birbal's eyes, as in the hook's opening frame */
export const DOF: Dof[] = [{ f: S8.a, cInf: LENS_PX.close, focus: () => BIRBAL_EYES }];

/** the time dissolves' windows (s): each new pose starts blending as its window opens */
const win = (s: ShotDef) => (s.a - (XFADE[s.id] ?? 12) / 2) / FPS;
/** THE NAMED TIMES (s; SOUND reads them) */
export const HOME_T = {
  /** 8: the twig leaves his fingers on "cooked" (the crackle) */
  twig: BEATS["8.cooked"] + 0.04,
  /** 9a: the bead of sweat; the noon / sunset dissolves (windows open) */
  sweat: BEATS["9.noon"], noon: win(S9A), sunset: win(S9B),
};
/** the twig held out toward the flame at chest height (above the 62 % line), then flicked in */
const TWIG_AT: V3 = [FIRE[0] + 0.12, 0.5, MK.birbal[2] + 0.05], TWIG_FLY = 0.26;
/** EACH SHOT ITS OWN ACT: a time dissolve is time passing, so the incoming layer already holds the new pose and the
 *  dissolve carries the change (no arm or prop ever travels on screen across it) */
const KEYS8: ActKey[] = [
  // 8: the fan rests in his right hand on his knee; the left hand holds one twig toward the fire as he talks
  { t: S8.a / FPS - 0.5, a: { ...BIRBAL_BASE, pose: "feed", side: -1, hold: "twig", hold2: "palmFan", k: 0.2, rate: 0 } },
  { t: W(8, "I'll") - 0.1, a: { talk: true }, dur: 3 },
  { t: W(8, "come"), a: { k: 0.6 }, dur: 16 },
  // "cooked": the small flick, the twig arcs in; the hand comes back slowly
  { t: HOME_T.twig, a: { hold: null, k: 0.74 }, dur: 3 },
  { t: HOME_T.twig + 0.14, a: { k: 0 }, dur: 14 },
  { t: BEATS["8.cooked"] + 0.3, a: { talk: false, expr: "smile_closed" }, dur: 6 },
];
const KEYS9A: ActKey[] = [
  // 9a: at noon he fans the tiny fire lazily, the fan reaching across to the flame
  { t: S9A.a / FPS - 1, a: { ...BIRBAL_BASE, pose: "fan", side: 1, hold: "palmFan", hold2: null, k: 0, rate: 0.8, amp: 0.6 } },
  // "still": a slow, sleepy blink
  { t: W(9, "still") - 0.05, a: { expr: "serene" }, dur: 8 },
  { t: W(9, "still") + 0.3, a: { expr: "talk_smile" }, dur: 6 },
];
const KEYS9B: ActKey[] = [
  // 9b: at sunset, chin on his right fist (the fan laid in his left hand on the knee), eyes closed, content
  { t: S9B.a / FPS - 1, a: { ...BIRBAL_BASE, pose: "chin", side: 1, hold: null, hold2: "palmFan", k: 0, rate: 0, expr: "serene" } },
  // "still cooking": the eyes open half way to check the flame ... and close again
  { t: W(9, "still", 2), a: { expr: "talk_smile" }, dur: 8 },
  { t: W(9, "cooking", 2) + 0.2, a: { expr: "serene" }, dur: 10 },
];
const BEATS_B: Beat[] = [
  ...speechBeats(W(8, "I'll"), BEATS["8.cooked"] + 0.3, 0.7, 21),
  { t: HOME_T.twig + 0.06, kind: "nod", amp: 0.5 },
  { t: HOME_T.sweat, kind: "browLift", amp: 0.5 },
  // (no deep-breath beat on the fist: its shrug flips the chin arm's elbow for a frame)
];
/** his own slow sway on his heels */
const sway = (t: number, amp: number, per: number, ph = 0) => amp * Math.sin(2 * Math.PI * (t / per + ph));

export const stage = (shot: ShotDef, t: number, _f: number, cam: CamInfo, out: Stage) => {
  const L = shot.label;
  const keys = L === "8" ? KEYS8 : L === "9a" ? KEYS9A : KEYS9B;
  const bAct = (tt: number, beats: Beat[] = []) => feedReach(track(tt, keys, BIRBAL_BASE, beats), TWIG_AT);
  const b = bAct(t, BEATS_B);
  birbal(out, cam, t, { ...b, lean: (b.lean ?? 0) + sway(t, 1.0, 2.8, 0.2) });
  // the twig: from his fingers into the flame on "cooked"
  if (L === "8") {
    const rel = release(cam, { who: R.birbal, p: MK.birbal, a: { ...bAct(HOME_T.twig - 2 / FPS), lookAt: FIRE } }, HOME_T.twig - 2 / FPS);
    twigToss(out, t, rel.t, rel.p, TWIG_FLY);
    twigFlare(out, cam, t, rel.t + TWIG_FLY);
  }
  // noon: one bead of sweat at his temple
  if (L === "9a") { const hd = eyesOf(MK.birbal, 1.08 * SC.birbal); sweat(out, [hd[0] + 0.17, hd[1], hd[2] + 0.05], t, cam, { t0: HOME_T.sweat, side: 1, size: 0.06, mode: "bead", dur: 1.4 }); }
  // the cat (off the left edge in this frame; staged so a wider frame never loses it)
  cat(out, cam, t, { up: L === "9a" ? 0.1 : 0.85, expr: L === "9a" ? "sleepy" : "calm" });
  // breath in the cold morning and at sunset, not in the noon heat
  if (L !== "9a") breathe(out, cam, t);
};
