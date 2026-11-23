// SEQ CALLBACK (shot 18, line 21), owner SCENE-A: HARD CUT 4 from the stadium back to 1780: "Not bad for a Diwali
// firework." Hyder Ali in the howdah under the crimson parasol, still writing his letter (as in shot 5, which "doesn't
// even look up"): a Mysore rocket streaks up across the sky behind him; on "bad" he FINALLY lifts his eyes to it, head
// tipping back a touch, the letter coming down to his lap; on "Diwali" the faintest brow and the tiniest smile (the frozen face library's "smug": one brow
// up, half lids, a small smirk); he holds it, and the film ENDS on his face on the last word. A close-up from the same
// side as shot 5 (eyes at ~38 %), a slight push. Calm, never caricatured, clean-shaven (VISUAL_REFS §4).
import type { Key, Dof, Kick } from "../camkit";
import { track } from "./anim";
import type { ActKey, Beat } from "./anim";
import { BEATS, shotById } from "../shots";
import type { ShotDef } from "../shots";
import type { Stage, CamInfo } from "../cast";
import type { V3, View } from "../sets/types";
import { rocket, arcPath } from "../rocketfx";
import { push } from "./shotkit";
import { faceView } from "../sets/standin";
import { hyderRig, ELE_P } from "./scenea_kit";
import { H } from "../sets/plain_kit";
import { atIn } from "../timing";

const S18 = shotById(18);
const B = BEATS;
/** Hyder's seat (the howdah floor as elephantCue lays it: ~2.85 m up) and the side the lens looks from (shot 5's) */
const SEAT: V3 = [ELE_P[0] + 0.05, ELE_P[1] + 2.85, ELE_P[2] - 0.05];
const FROM: [number, number] = [-0.575, -0.818];
/** the close-up: his eyes at ~38 % of the frame, the parasol's fringe above, the letter below */
const CU: View = faceView(SEAT, FROM, 3.15, 34, 0.74, 0.38);
export const CAMS: Record<number, Key[]> = { 18: [{ f: S18.a, s: push(CU, S18.a, 0.0011, [-0.5, 0]) }] };
const EYE: V3 = [SEAT[0], SEAT[1] + 0.74, SEAT[2]];
export const DOF: Dof[] = [{ f: S18.a, cInf: 12, focus: () => EYE }];
export const KICKS: Kick[] = [];

const T_NOT = B["18"], T_BAD = atIn(21, "bad"), T_DIW = B["18.diwali"], T_FW = B["18.firework"];
/** the rocket he looks up at: launched far off behind him (screen left), streaking up and across the sky to the right
 *  (the view's own axes: F into the frame, L screen-left) */
const F3: [number, number] = [-FROM[0], -FROM[1]], L3: [number, number] = [F3[1], -F3[0]];
const ROCKET_A: V3 = (() => { const x = EYE[0] + F3[0] * 80 + L3[0] * 8.5, z = EYE[2] + F3[1] * 80 + L3[1] * 8.5; return [x, H(x, z) + 0.6, z]; })();
const ROCKET_B: V3 = (() => { const x = EYE[0] + F3[0] * 96 - L3[0] * 4, z = EYE[2] + F3[1] * 96 - L3[1] * 4; return [x, H(x, z), z]; })();
/** it climbs up through the sky at the frame's left (behind his shoulder) and out of the top; the trail lingers */
const TRAIL = arcPath(ROCKET_A, ROCKET_B, T_NOT - 0.25, 3.0, 40, 0.03, 23);
const HY_KEYS: ActKey[] = [
  // still writing his letter, as we left him
  { t: 0, a: { pose: "scribble", rate: 1.35, k: 0, hold: "reedPen", hold2: "letter", expr: "deadpan", lookY: 0.85, look: -0.1, nod: 0.08 } },
  // "bad": he FINALLY looks up: the eyes open from the letter to the rocket (up and left), the head tips back a touch,
  // the first hint of a smile
  { t: T_BAD, a: { expr: "smile", lookY: -0.7, look: -0.45, nod: -0.32, turn: -0.3, tilt: -4 }, dur: 7 },
  // ...the pen stops and the letter comes down to his lap
  { t: T_BAD + 0.12, a: { pose: "offer", hold: "letter", hold2: null, rate: 0 }, dur: 10 },
  // "Diwali": the faintest brow, the tiniest smile
  { t: T_DIW - 0.12, a: { expr: "smug", brow: 0.8, look: -0.25, lookY: -0.4, nod: -0.16, turn: -0.14 }, dur: 8 },
  { t: T_FW + 0.1, a: { nod: -0.04, tilt: -5 }, dur: 12 },
];
const HY_BEATS: Beat[] = [{ t: T_DIW - 0.05, kind: "browLift", amp: 0.35, dur: 14 }];

/** SOUND (picture_sync): the callback's event times, story seconds: the rocket launches far off (already rising at the
 *  cut), his reed pen (penRate lines / s) until he looks up and the pen stops, the smug */
export const TIMES = { trailLaunch: T_NOT - 0.25, penRate: 1.35, lookUp: T_BAD, penStops: T_BAD + 0.12, smug: T_DIW - 0.12 };

export const stage = (shot: ShotDef, t: number, f: number, cam: CamInfo, out: Stage) => {
  void shot; void f;
  hyderRig(out, cam, t, track(t, HY_KEYS, {}, HY_BEATS), { mahoutLook: () => -0.45 });
  rocket(out, cam, t, TRAIL, { style: "mysore", size: 1.0, smokeSize: 0.8, seed: 23 });
};
