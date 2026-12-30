// HOOK: shot 1 (yard, yard_late). Owner SCENE-YARD (FOUNDATION: final camera and lens, PLACEHOLDER staging).
// "This film's heroine had to shave... her moustache." Frame 0 is the face made up as the queen (yard_close: the face
// 30 % wide, eyes at 50 / 38 %), the razor coming in; ONE pull-back (yard_close -> yard, about 2.1x over 60 f from
// "film") opens the studio round it; IRIS 1 closes on the lathered moustache (shots.ts IRIS[2]).
import type { Key, Dof } from "../camkit";
import { LENS_PX } from "../camkit";
import type { ShotDef } from "../shots";
import type { Stage, CamInfo } from "../cast";
import { BEATS, shotByLabel } from "../shots";
import { F, V, hold, reveal, HOLD, SLOW } from "./shotkit";
import { QUEEN_FACE } from "../sets/qmasters";
import { yardCast } from "./yard";

const S1 = shotByLabel("1");
/** the pull-back starts on "film" and lands before the iris starts closing (93) */
export const REVEAL_F0 = F(BEATS["1.film"]), REVEAL_DUR = Math.min(60, 90 - REVEAL_F0);
export const CAMS: Record<number, Key[]> = {
  1: [{ f: S1.a, s: reveal(hold(V("yard", "yard_close"), REVEAL_F0, SLOW), hold(V("yard", "yard"), REVEAL_F0 + REVEAL_DUR, HOLD), REVEAL_F0, REVEAL_DUR) }],
};
/** close on the queen's eyes (13 px), easing to a sharp master over the pull-back */
export const DOF: Dof[] = [
  { f: S1.a, cInf: LENS_PX.close, focus: () => QUEEN_FACE },
  { f: REVEAL_F0, dur: REVEAL_DUR, cInf: LENS_PX.master, focus: () => QUEEN_FACE },
];
export const stage = (shot: ShotDef, t: number, f: number, cam: CamInfo, out: Stage) => yardCast(shot, t, f, cam, out);
