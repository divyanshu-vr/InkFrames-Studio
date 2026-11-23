// COURT: shots 7 and 10 (lines 7 and 10). Owner SCENE-COURT. The acting is in scenes/court_act.ts.
// v2.4: shots 8, 9a, 9b are Birbal at home (scenes/home.ts, SCENE-COURTYARD); the court is entered twice:
//   7    HARD CUT 1 (2 f before "Next"). The COURT master, HELD: Birbal's cushion large in the foreground, empty, in a
//        shaft of light (sharp), the emperor beyond it. His eyes slide to the cushion, one eyebrow goes up, the plume
//        curls into a question mark; he looks round the hall for him, offers an open hand at the empty seat on
//        "Birbal" (the focus racks from the cushion to his eyes); the messenger hurries in and salutes before the
//        8 f crossfade to home (929-937).
//   10   An 8 f crossfade in from home (1071-1079): sunset; a push of about 1.2x onto the courtiers' ranks: the three
//        rivals mime the stirring in unison, then laugh; the emperor's forced smile, the twitching eye; on "dal" he
//        stands so fast the plume whips, and the laughing stops dead. HARD CUT 2 follows.
// THE CAMERA (calm; VISUAL_PLAN §5): one creeping hold function for the court (exactly the COURT master at the cut,
// 0.04 %/f through 7, easing to 0.012 %/f while we are at home), so shot 10 opens ~1.08x in and its push keeps ~1.19x;
// the push lands on court_push 4 f after "dal".
import type { Key, Dof } from "../camkit";
import { rack, LENS_PX } from "../camkit";
import type { ShotDef } from "../shots";
import type { Stage, CamInfo } from "../cast";
import { BEATS, shotByLabel } from "../shots";
import { F, V, creep, pushTo, SLOW } from "./shotkit";
import { M, PT } from "./kit";
import { courtStage, runOf } from "./court_act";

const S7 = shotByLabel("7"), S8 = shotByLabel("8"), S10 = shotByLabel("10");
/** the court's creep (per frame, as seen): the master's own rate through shot 7, eased down while we are at home */
export const HOLD_RATES: readonly (readonly [number, number])[] = [[S7.a, 0.0004], [S8.a - 24, 0.0004], [S8.a + 12, 0.00012]];
/** the court's hold: exactly the COURT master at the cut; shot 10's push starts from it */
const COURT_HOLD = creep(V("court", "court"), S7.a, HOLD_RATES);
/** 10: the push lands on court_push 4 f after "dal" (the emperor is up), then creeps on to the cut */
export const PUSH_END = F(BEATS["10.dal"]) + 4;
const COURT_PUSH = pushTo(COURT_HOLD, V("court", "court_push"), PUSH_END, PUSH_END - S10.a - 2, { rate: SLOW / 2 });
export const CAMS: Record<number, Key[]> = {
  // v2.4: shots 8, 9a, 9b are Birbal at home (scenes/home.ts); the court is 7 and 10
  7: [{ f: S7.a, s: COURT_HOLD }],
  10: [{ f: S10.a, s: COURT_PUSH }],
};
/** the emperor's eyes (seated cross-legged on the throne-couch) */
const EYES = (): [number, number, number] => { const m = M("court", "emperor"); return [m[0], m[1] + 0.85, m[2]]; };
/** the lens (CAMERA-TRANSITIONS' table): 7 the focus pull from the cushion to the emperor's eyes, starting 2 f before
 *  "Birbal", over 16 f; 10 sharp (its own entry at its first frame: home's two-shot lens must not carry over; no dur,
 *  so each layer of the crossfade keeps its own shot's lens) */
export const DOF: Dof[] = [
  { f: S7.a, cInf: LENS_PX.pull, focus: rack(PT("court", "cushion"), EYES(), F(BEATS["7.birbal"]) - 2, 16) },
  { f: S10.a, cInf: LENS_PX.master, focus: () => EYES() },
];
export const stage = (shot: ShotDef, t: number, _f: number, cam: CamInfo, out: Stage) => courtStage(runOf(shot.label), t, cam, out);
