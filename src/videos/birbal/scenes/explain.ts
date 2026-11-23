// EXPLAIN: shots 16, 17a, 17b (lines 16-17, lake, lake_night: last night). Owner SCENE-LAKE (staging and acting, round
// 2, on top of FX-B's "fading fan": fx_rays.ts, wrapped by fx_beats.ts FX.rays). Camera: unchanged (foundation / FX-B).
//   16   MATCH 1 (12 f): TALL dissolves into NIGHT. The lamp dot does not move; the twig fire becomes the bonfire, the
//        pot becomes the full moon. HOLD (anchored on the dissolve's centre, so both sides show the same skeleton).
//        The poor man is back in the water, in profile, hugging himself, teeth chattering. One dim spark leaves the
//        lamp ("across"): he sees it, his eyes ride it down the gold thread, he lifts a cupped palm (profile arm "cup")
//        and it dies in it on "less" (hope, then a tiny deflation). On "moon" the silver glow settles over his head and
//        shoulders: he looks up into it, puzzled. On "Wait, what?" he turns and looks straight at us (a doubletake).
//        The guards squat at the bonfire toasting their hands, blissful, as at midnight in 4b.
//   17a  JOINED: the same held frame through "You see, heat spreads thin." He is back in profile, shivering. On "heat"
//        the first warm strokes lean out of the flames toward the guards' palms (FX.rays view "night"); they toast.
//   17b  8 f crossfade in the pause before "Ever" to THE TILE VIEW (lake night_tiles_close: higher, steeper, the
//        bonfire at the SAME screen spot). The fan grows out of the bonfire across the sand toward the water. The three
//        guards sit or stand IN the rays (MARKS.guard1..3 = FX.raySpots: 1, 2, 10 paces):
//          guard 1 (one pace, cross-legged, right of the flames): toasting, content; the bundle reaches him on
//                  "bonfire": red-faced (flushed), eyes squeezed, he grabs a palm-leaf fan and fans himself hard
//                  (pose "fan"); FX.rays gives him a sweat bead;
//          guard 2 (two paces, squatting, left): arms crossed, cold (a shiver) until the fan reaches him, then palms out
//                  to the fire (pose "toast"), a calm smile on "quarter"; two thin strokes glow in his palms;
//          guard 3 (ten paces, standing by the water, right): blue, hugging himself, teeth chattering (Act.shiver); on
//                  "Ten" he holds out a cupped hand (pose "catch", the screen-left hand: FX.rays' spark lands there);
//                  on "hundredth" ONE spark dies in it: his face falls; he hugs himself again.
//        From "Twice" the frame widens (the reveal, straight back from the bonfire). Then HOLD, anchored on MATCH 2's
//        centre: MATCH 2 is a FIRE match into TALL.
import type { Key, Dof } from "../camkit";
import type { ShotDef } from "../shots";
import type { Stage, CamInfo, Place } from "../cast";
import type { Outfit } from "../toon";
import type { Char } from "../rcast";
import type { ActKey, Beat } from "./anim";
import { mix } from "../toonbase";
import { BEATS, shotByLabel } from "../shots";
import { F, V, hold, push, reveal, SLOW } from "./shotkit";
import { glide } from "../timing";
import { axes, ASPECT } from "../sets/masters";
import type { View, V3 } from "../sets/types";
import { dipSplash } from "./lake_fx";
import { nightCast, lakeGuard } from "./blocking";
import { chilled, poorManIn } from "../rcast";
import { act, M, PT, tipWorld } from "./kit";
import { track, addAct } from "./anim";
import { chatter, talking, shudders } from "./lake_act";
import { wader } from "../sets/lake_wader";
import { POOR_NIGHT_SCALE, WATER_Y } from "../sets/lake";
import * as FX from "../fx_beats";

const S16 = shotByLabel("16"), S17A = shotByLabel("17a"), S17B = shotByLabel("17b"), S18A = shotByLabel("18a");
/** MATCH 1 arrives here: exactly VIEWS.night at shot 16's first frame */
const NIGHT = V("lake", "night"), NIGHT_HOLD = hold(NIGHT, S16.a, 0.0005);
/** the same night lens turned so screen point c (%) becomes the middle, k x tighter (sets/lake.ts zoomTo) */
const aimAt = (v: View, c: [number, number], k: number): View => {
  const { F: Fw, X, Y, T: Tn } = axes(v), dx = ((c[0] - 50) / 50) * Tn * ASPECT, dy = ((50 - c[1]) / 50) * Tn;
  const d: V3 = [Fw[0] + X[0] * dx + Y[0] * dy, Fw[1] + X[1] * dx + Y[1] * dy, Fw[2] + X[2] * dx + Y[2] * dy], l = Math.hypot(...d);
  return { pos: v.pos, look: [v.pos[0] + (d[0] / l) * 6, v.pos[1] + (d[1] / l) * 6, v.pos[2] + (d[2] / l) * 6], fov: (2 * Math.atan(Tn / k) * 180) / Math.PI };
};
/** "WAIT, WHAT?" LANDS (QA round 1): after the spark has died ("less"), one slow push of 1.2x toward the man and the
 *  moon, landing on "what?" (his face at about 51 %, the moon whole at the top, the lamp at the right edge); then in
 *  17a the same lens eases back to the night master, which it reaches 8 f before the crossfade into the tile view, so
 *  transit's FIRE_KEEP finds the bonfire on its pinned spot. One camera function for the joined 16 + 17a. */
const TIGHT = aimAt(NIGHT, [41, 44], 1.2);
const F_PUSH0 = F(BEATS["16.less"]) + 2, F_WHAT = F(BEATS["16.what"]);
const PUSH16 = push(NIGHT_HOLD, hold(TIGHT, F_WHAT, 0.0003), F_PUSH0, F_WHAT - F_PUSH0);
const BACK17 = reveal(hold(TIGHT, F_WHAT, 0.0003), hold(NIGHT, S17B.a, 0.0003), S17A.a, S17B.a - 8 - S17A.a, glide, "line");
const NIGHT_16_17 = (f: number) => (f < S17A.a ? PUSH16(f) : BACK17(f));
/** the reveal inside 17b: from "Twice" until 2 f before "hundredth" */
const R0 = F(BEATS["17.twice"]) - 4, R1 = F(BEATS["17.hundredth"]) - 2;
export const CAMS: Record<number, Key[]> = {
  16: [{ f: S16.a, s: NIGHT_16_17 }], 17.1: [{ f: S16.a, s: NIGHT_16_17 }],
  /** the tile view: exactly night_tiles_close at its first frame (the bonfire does not jump through the crossfade) and
   *  exactly night_tiles at shot 18a's first frame (MATCH 2, the fire match, leaves from here) */
  17.2: [{ f: S17B.a, s: reveal(hold(V("lake", "night_tiles_close"), S17B.a, SLOW), hold(V("lake", "night_tiles"), S18A.a, SLOW), R0, R1 - R0, undefined, "line") }],
};
export const DOF: Dof[] = [{ f: S16.a, cInf: 0 }];

const B = BEATS, T = FX.T, LEAD = 2 / 30;
const up = (p: [number, number, number], h: number): [number, number, number] => [p[0], p[1] + h, p[2]];
/** a face gone red with heat, k 0..1 (guard 1 at one pace): the skin moves toward a warm rose and never darker than the
 *  cream range's warm end (the mirror of rcast chilled(); CAST may adopt it as rcast flushed()) */
const flushed = (who: Char, k: number): Char => {
  const q = Math.round(Math.max(0, Math.min(1, k)) * 8) / 8;
  if (!q) return who;
  return { ...who, o: { ...who.o, skin: mix(who.o.skin ?? "#fae3c8", "#f6a58c", 0.5 * q) } as Outfit, okey: `${who.okey}|hot${q}` };
};
const fire = () => PT("lake", "bonfire");
const LAMP = PT("lake", "lampWindow"), MOON = PT("lake", "moon");

// ---------------- 16, 17a: the man in the lake, the spark, the moon; the guards at the fireside ----------------
const MAN_16: ActKey[] = [
  { t: 0, a: { sideView: true, sideArm: "tuck", rate: 2.6, shiver: 0.95, expr: "pained", lookAt: LAMP } },
  // the spark leaves the lamp: he sees it; his eyes ride it down the thread
  { t: T.sparkLeaves + 0.1, a: { expr: "awe", brow: 0.9, shiver: 0.45, rate: 0.6 }, dur: 6 },
  { t: T.sparkLeaves + 0.55, a: { lookAt: PT("lake", "threadStart") }, dur: 8 },
  { t: B["16.lamp"], a: { lookAt: PT("lake", "threadEnd"), expr: "relief_open", brow: 1.1 }, dur: 8 },
  // ... a cupped palm comes up out of the water to catch it
  { t: T.sparkDies - 0.62, a: { sideArm: "cup", k: 0, rate: 0, lookY: 0.55, look: 0.25, nod: 0.12 }, dur: 10 },
  // it dies in his palm on "less": a tiny deflation
  { t: T.sparkDies + 0.06, a: { expr: "deadpan", brow: -0.2 }, dur: 5 },
  { t: T.sparkDies + 0.5, a: { sideArm: "tuck", rate: 2, shiver: 0.7, expr: "sad", lookY: 0, look: 0, nod: 0 }, dur: 9 },
  // "the full moon": the silver glow settles on him; he looks up into it, puzzled
  { t: T.moonSettles + 0.15, a: { lookAt: MOON, nod: -0.32, expr: "awe", brow: 1, shiver: 0.4 }, dur: 10 },
  // "Wait, what?": he turns and looks straight at us: a double-take, a little jump that splashes, wide eyes
  { t: B["16.wait"], a: { sideView: false, pose: "hug", rate: 2.2, lookAt: "cam", nod: 0, expr: "doubletake", brow: 1.6, shiver: 0.3 }, dur: 3 },
  { t: B["16.what"] - 0.04, a: { expr: "shock", brow: 1.8 }, dur: 4 },
  { t: B["16.what"] + 0.5, a: { expr: "frozen_smile", brow: 1.0 }, dur: 8 },
  // 17a: back in profile, eyes on the lamp, shivering
  { t: B["17"] + 0.45, a: { sideView: true, sideArm: "tuck", rate: 2.6, expr: "pained", brow: 0, lookAt: LAMP, shiver: 0.9 }, dur: 6 },
];
const MAN_16_BEATS: Beat[] = [
  // the gusts of his shiver while he only waits (none while the spark comes, the moon settles or he looks at us)
  ...shudders(S16.a / 30 - 0.2, T.sparkLeaves - 0.1, 1.0, 13, 0.6),
  ...shudders(B["17"] + 0.5, S17B.a / 30 + 0.3, 1.0, 15, 0.6),
  { t: T.sparkLeaves + 0.08, kind: "browLift", amp: 0.6 },
  { t: T.sparkDies + 0.04, kind: "jolt", amp: 0.35 },
  { t: B["16.wait"] - 0.04, kind: "doubletake", amp: 1.5 },
  { t: B["16.what"] - 0.06, kind: "hop", amp: 0.8, dur: 6 },
];
/** the guards by the bonfire (the same as at midnight in 4b): squatting, toasting their hands, blissful; in 17a, as
 *  the warm strokes reach their palms, a little more so */
const GUARD_NIGHT = (i: number): ActKey[] => [
  { t: 0, a: i === 1 ? { mode: "squat", pose: "toast_side", side: -1, rate: 1.0, expr: "relief", lookAt: fire() } : { mode: "squat", pose: "toast", rate: i ? 1.2 : 0.9, expr: i ? "grin" : "smile_closed", lookAt: fire() } },
  // "Wait, what?": all three stop toasting and turn to the man in the water
  { t: B["16.wait"] + 0.06 * i, a: { lookAt: up(M("lake", "poorWaterNight"), 2.6), turn: -0.35, rate: 0, expr: i === 1 ? "doubletake" : "shock", brow: 1.2 }, dur: 5 },
  { t: B["17"] + 0.35 + 0.1 * i, a: { lookAt: fire(), turn: 0, rate: i === 1 ? 1.0 : i ? 1.2 : 0.9, brow: 0 }, dur: 8 },
  { t: B["17.heat"] + 0.08 * i, a: { expr: i === 1 ? "smile_closed" : i ? "grin" : "smile_closed", lookAt: fire(), brow: 0.4 }, dur: 8 },
];
const night16 = (out: Stage, cam: CamInfo, t: number, label: string) => {
  const a = track(t, MAN_16, {}, MAN_16_BEATS);
  const man = wader(out, cam, t, chilled(poorManIn("water"), 0.25), M("lake", "poorWaterNight"), { s: POOR_NIGHT_SCALE, a, shiver: Math.min(1, 0.15 + 0.85 * (a.shiver ?? 0.6)) });
  // the guards rock and chat by the fire (scenes/lake_act.ts)
  for (let i = 0; i < 3; i++) {
    const g = track(t, GUARD_NIGHT(i));
    // (during the take they hold still and stare: no chatter)
    const take = t > B["16.wait"] - 0.1 && t < B["17"] + 0.4;
    act(out, cam, t, { who: lakeGuard(i), p: M("lake", `fireside${i + 1}`), a: { ...addAct(g, chatter(t, 60 + i, take ? 0.25 : 1)), ...(!take && talking(t, 60 + i, 0.4) ? { talk: "mime" as const, talkK: 1 } : {}) } });
  }
  if (label === "16") {
    // the spark rides the thread into his cupped palm; then the moon's glow settles on him
    FX.spark(out, cam, t, { palm: tipWorld(cam, man) });
    FX.moon(out, cam, t, { head: FX.headOf(cam, man) });
    // the little jump on "what?" splashes: rings spread from him on the water
    const mp = M("lake", "poorWaterNight");
    dipSplash(out, cam, [mp[0], WATER_Y, mp[2]], t, BEATS["16.what"] + 0.08, { size: 2.6, seed: 9 });
  } else {
    FX.moon(out, cam, t, { head: FX.headOf(cam, man) });
    FX.rays(out, cam, t, { view: "night" });
  }
  FX.breathAll(out, cam, t, { skip: (pl) => pl === man, size: 0.3 });
  FX.breathOf(out, cam, man, t, { period: 2.0, size: 0.34 });
};

// ---------------- 17b: the three guards in the rays ----------------
const T17B = S17B.a / 30;
/** guard 1 (one pace, cross-legged): toasting, content; the bundle arrives on "bonfire": too hot, he fans himself */
const G1_KEYS: ActKey[] = [
  { t: T17B - 0.3, a: { mode: "cross", pose: "toast", rate: 0.5, expr: "smile_closed", lookAt: fire() } },
  { t: T.rayReach1 - 0.08, a: { expr: "hot_ouch", brow: 2, rate: 0 }, dur: 3 },
  { t: T.rayReach1 + 0.16, a: { pose: "fan", side: -1, hold: "palmFan", k: 0, rate: 2.8, amp: 1.2, lookAt: "cam" }, dur: 5 },
  { t: B["17.twice"] + 0.1, a: { expr: "puffed", brow: 1.2 }, dur: 6 },
  { t: B["17.quarter"] - LEAD, a: { expr: "hot_ouch", brow: 1.6, rate: 3.2 }, dur: 6 },
  { t: B["17.hundredth"] - 0.4, a: { expr: "puffed", rate: 2.4 }, dur: 6 },
];
/** guard 2 (two paces): arms crossed and cold until the fan reaches him, then palms out to the fire, a calm smile */
const G2_KEYS: ActKey[] = [
  { t: T17B - 0.3, a: { mode: "squat", pose: "fold", expr: "sad", shiver: 0.35, lookAt: fire() } },
  { t: T.rayReach2 - 0.05, a: { pose: "toast", rate: 0.45, expr: "relief", shiver: 0, brow: 0.6 }, dur: 8 },
  { t: B["17.quarter"] - LEAD, a: { expr: "smile_closed", brow: 0.2 }, dur: 8 },
];
/** guard 3 (ten paces): blue, hugging himself, chattering; on "Ten" a cupped hand held out; the spark dies: deflated */
const G3_KEYS: ActKey[] = [
  { t: T17B - 0.3, a: { pose: "hug", rate: 2.4, shiver: 1, expr: "pained", lookAt: fire() } },
  { t: T.raySpark0 - 0.1, a: { pose: "catch", side: -1, k: 0, rate: 0.8, expr: "awe", brow: 1.2, shiver: 0.65 }, dur: 7 },
  { t: T.raySparkDies + 0.08, a: { expr: "deadpan", brow: -0.4 }, dur: 4 },
  { t: T.raySparkDies + 0.55, a: { pose: "hug", rate: 2.4, expr: "pained", brow: 0, shiver: 1 }, dur: 9 },
];
const G_BEATS: Beat[][] = [
  [{ t: T.rayReach1 - 0.06, kind: "jolt", amp: 0.9 }],
  [{ t: T.rayReach2 + 0.05, kind: "breath", amp: 0.7, dur: 30 }],
  [{ t: T.raySparkDies + 0.06, kind: "slump", amp: 0.7, dur: 30 }],
];
const guards17b = (out: Stage, cam: CamInfo, t: number): Place[] => {
  const heat = FX.rayHeat(t);
  const g1 = act(out, cam, t, { who: flushed(lakeGuard(0), heat[0]), p: M("lake", "guard1"), a: track(t, G1_KEYS, {}, G_BEATS[0]) });
  const g2 = act(out, cam, t, { who: lakeGuard(1), p: M("lake", "guard2"), a: track(t, G2_KEYS, {}, G_BEATS[1]) });
  const g3 = act(out, cam, t, { who: chilled(lakeGuard(2), 1), p: M("lake", "guard3"), a: track(t, G3_KEYS, {}, G_BEATS[2]) });
  return [g1, g2, g3];
};

export const stage = (shot: ShotDef, t: number, _f: number, cam: CamInfo, out: Stage) => {
  if (shot.label === "17b") {
    nightCast(out, cam, t, { guards: 0, cold: 0.25, manAct: { expr: "pained", sideArm: "tuck", rate: 2.6, shiver: 0.9, lookAt: LAMP } });
    const g = guards17b(out, cam, t);
    FX.rays(out, cam, t, { view: "tiles", guards: g });
    FX.breathOf(out, cam, g[2], t, { period: 2.3, size: 0.26 });
    FX.breathOf(out, cam, g[1], t, { period: 3.6, k: 0.6 });
    return;
  }
  night16(out, cam, t, shot.label);
};
