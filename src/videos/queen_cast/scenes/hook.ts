// HOOK: shot 1 (line 1, courtyard, cy_morning). Owner SCENE-COURTYARD.
// "An Indian minister hung his cooking pot ten feet above the fire... and waited."
// Frame 0 is INDIA: Birbal close (turban, shawl, the small red dot) against red sandstone, a twig in his fingers going
// into a tiny fire. ONE pull-back (2.2x over 70 f) widens to the tall master; the pot slides in at the top on "ten".
//   "An Indian minister hung"   the twig: a slow low reach with two fingers, dropped in on "hung" (the flames jump)
//   "his cooking pot"           he warms his palms at the fire, eyes closed for a moment (a cold morning)
//   "ten feet above the fire"   the pot arrives; the cat on the woodpile stares up at it, its tail flicks
//   "and waited."               chin on his fist, the other hand drums slowly on his knee; one contented breath
// Birbal never looks up: his eyes stay on the fire (courtyard_cast.ts).
// T1: an 8 f crossfade to the lake in the pause after the line (shots.ts).
import type { Key, Dof } from "../camkit";
import { LENS_PX } from "../camkit";
import type { ShotDef } from "../shots";
import type { Stage, CamInfo } from "../cast";
import { BEATS, shotByLabel } from "../shots";
import { F, V, hold, reveal, HOLD, SLOW } from "./shotkit";
import { track } from "./anim";
import type { ActKey, Beat } from "./anim";
import { release } from "./kit";
import { R } from "../rcast";
import type { V3 } from "../sets/types";
import { BIRBAL_BASE, BIRBAL_EYES, MK, FIRE, birbal, cat, kf, twigFlare, twigToss, feedReach, breathe, W } from "./courtyard_cast";

const S1 = shotByLabel("1");
/** the reveal lands 2 f before "fire" and runs 70 f: the pot's belly crosses the top edge 2-3 f before "ten" */
const REVEAL_END = F(BEATS["1.fire"]) - 2, REVEAL_DUR = 70;
export const CAMS: Record<number, Key[]> = {
  1: [{ f: S1.a, s: reveal(hold(V("courtyard", "tall_close"), REVEAL_END - REVEAL_DUR, SLOW), hold(V("courtyard", "tall"), REVEAL_END, HOLD), REVEAL_END - REVEAL_DUR, REVEAL_DUR) }],
};
/** close on Birbal's eyes (13 px), the blur easing to 0 over the reveal: the tall master is sharp */
export const DOF: Dof[] = [
  { f: S1.a, cInf: LENS_PX.close, focus: () => BIRBAL_EYES },
  { f: REVEAL_END - REVEAL_DUR, dur: REVEAL_DUR, cInf: LENS_PX.master, focus: () => BIRBAL_EYES },
];

/** THE NAMED TIMES of the hook (s; SOUND reads them: the twig's crackle, the cat) */
export const HOOK_T = {
  /** the twig leaves his fingers (the crackle) */
  twig: W(1, "hung") - 0.06,
  /** chin on the fist */
  chin: BEATS["1.waited"] - 0.42,
};
const BIRBAL: ActKey[] = [
  // frame 0: the twig already in his fingers, half way to the fire
  { t: -1, a: { ...BIRBAL_BASE, pose: "feed", side: -1, hold: "twig", k: 0.35 } },
  // "Indian minister": the slow low reach
  { t: W(1, "Indian"), a: { k: 0.9 }, dur: 18 },
  // "hung": the twig goes in; the hand comes back
  { t: HOOK_T.twig, a: { hold: null, k: 1 }, dur: 3 },
  { t: HOOK_T.twig + 0.22, a: { k: 0 }, dur: 11 },
  // "his cooking pot": both palms to the warmth, eyes closed for a breath
  { t: W(1, "cooking") - 0.1, a: { pose: "toast_side", side: -1, k: 0, expr: "serene" }, dur: 10 },
  // "ten feet above the fire": eyes open again on the flame
  { t: BEATS["1.ten"] + 0.15, a: { expr: "talk_smile" }, dur: 8 },
  // "and waited.": chin on the fist, the other hand drums slowly; content
  { t: HOOK_T.chin, a: { pose: "chin", side: 1, k: 0, rate: 1.3, expr: "serene" }, dur: 9 },
  { t: BEATS["1.waited"] + 0.18, a: { expr: "smile_closed" }, dur: 10 },
];
/** the twig's last stop before the flame (low, just short of the hearth stones) and its little drop in (s) */
const TWIG_AT: V3 = [FIRE[0] + 0.3, 0.2, FIRE[2] + 0.06], TWIG_FLY = 0.18;
const BIRBAL_BEATS: Beat[] = [
  { t: HOOK_T.twig + 0.08, kind: "nod", amp: 0.6 },
  { t: W(1, "cooking") + 0.1, kind: "breath", amp: 0.7, dur: 40 },
  { t: BEATS["1.waited"], kind: "breath", amp: 1, dur: 44 },
];

export const stage = (_shot: ShotDef, t: number, _f: number, cam: CamInfo, out: Stage) => {
  // the twig is carried low toward the flame and dropped in with a small flick (it lands in the fire)
  const bAct = (tt: number, beats: Beat[] = []) => feedReach(track(tt, BIRBAL, BIRBAL_BASE, beats), TWIG_AT, 0.9);
  birbal(out, cam, t, bAct(t, BIRBAL_BEATS));
  const rel = release(cam, { who: R.birbal, p: MK.birbal, a: { ...bAct(HOOK_T.twig - 2 / 30), lookAt: FIRE } }, HOOK_T.twig - 2 / 30);
  twigToss(out, t, rel.t, rel.p, TWIG_FLY);
  twigFlare(out, cam, t, rel.t + TWIG_FLY);
  // the cat stares up the whole time; its head follows the pot up as it arrives, the tail flicks on "ten"
  cat(out, cam, t, {
    up: kf(t, [[0, 0.78], [BEATS["1.ten"] - 0.1, 0.96, 14]]),
    flick: kf(t, [[0, 0], [BEATS["1.ten"], 1, 4], [BEATS["1.ten"] + 0.25, 0, 10]]),
    twitch: kf(t, [[0, 0], [BEATS["1.waited"], 1, 3], [BEATS["1.waited"] + 0.15, 0, 5]]),
  });
  breathe(out, cam, t);
};
