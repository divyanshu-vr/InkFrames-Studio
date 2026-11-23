// SEQ HOOK (shots 1-2, lines 1-2), owner SCENE-A: "An Indian army tied iron tubes of gunpowder to swords... and lit
// them. / It's 1780, near Kanchipuram, and Mysore is at war with the British."
//   1  MACRO on the rocket man's hands: the last turns of coir cord go round the rusty iron case on the straight sword,
//      the cord SNAPS TIGHT on "tied"; his partner's arm reaches in with the slow-match and the ember touches the fuse on
//      "iron" (MOTION's `light` stoop drops the ember below the macro and into the caption band, so the partner's arm IK
//      lands his ember on the hero's nozzle as the lens sees it): the fuse catches and sputters in his hands. ONE slow
//      continuous pull-back and rise (shotkit reveal, log space: his hands keep their place while the world opens round
//      them): the scarlet file with TEN-FOOT pennanted staffs swings past, Hyder's elephant under the crimson parasol
//      (Hyder writing his letter in the howdah), the Kanchipuram gopurams on the horizon (INDIA by 2.5 s = frame 75:
//      gopuram + both parasol elephants on screen). "...and lit them.": he launches it: the rocket streaks up over the
//      army and away south (it comes down in the empty paddy, far short of the British camp).
//   2  the SAME camera keeps rising (the 1 -> 2 dissolve is invisible: both shots run one camera function and one
//      staging) and eases into a near-hold high over the plain: the Mysore army below, the paddy, the British camp's
//      white tents and parked guns, the gopurams; the rocket's trail arcs across the plain; a gentle drift toward the
//      British camp for "...at war with the British."
// Word anchors: shots.ts BEATS (never frames). Camera: the calm grammar (scenes/shotkit reveal / rise / drift).
import type { Key, Dof, Kick, Shot, ShotFn } from "../camkit";
import { full } from "../camkit";
import { act, M, tipWorld } from "./kit";
import type { Put } from "./kit";
import { track } from "./anim";
import type { ActKey, Beat } from "./anim";
import { R, crowd } from "../rcast";
import { BEATS, shotById } from "../shots";
import type { ShotDef } from "../shots";
import type { Stage, CamInfo, Place } from "../cast";
import { newStage } from "../cast";
import type { V3, View } from "../sets/types";
import { fuse, rocket, arcPath, launchPuff } from "../rocketfx";
import type { RocketPath } from "../rocketfx";
import { F, reveal, rise, drift, HOLD, LEAD_S } from "./shotkit";
import { smooth } from "../timing";
import { hyderRig, marchFile, camInfo } from "./scenea_kit";
import { H } from "../sets/plain_kit";

const S1 = shotById(1), S2 = shotById(2);
const B = BEATS;
const RM = M("plain", "rocketMan", [4, 0, 64]);
const G = RM[1];

// ---------------- the camera: one function for shots 1 and 2 ----------------
/** the macro: the hands at the case (chest height), from the north-north-east; behind them, out of focus, the file
 *  swinging past and the elephant */
const MACRO: View = { pos: [RM[0] - 0.55, G + 1.28, RM[2] + 2.05], look: [RM[0] + 0.02, G + 1.0, RM[2]], fov: 36 };
/** the end of the pull-back and rise: the rocket man under his palmyra (centre), the file with its pennants, Hyder's
 *  elephant and parasol (right), the gopurams on the horizon (upper left), the plain beyond */
const WIDE: View = { pos: [0.0, G + 4.3, 80], look: [3.88, G + 0.12, 50.55], fov: 50 };
/** shot 2's near-hold high over the plain (the army below, the paddy, the British camp, the gopurams) */
const HIGH: View = { pos: [-9.5, 21, 92], look: [-6, 1.5, -12], fov: 48 };
/** pull-back: starts as the fuse catches ("iron"), lands before "swords" */
const REV0 = F(B["1.iron"]) - 3, REV_DUR = 68;
/** the rise into shot 2 starts after "lit them" and settles on "war" (2026-11-08, the calm pass: 112 f on a smoothstep,
 *  its peak 0.69x the old 96 f glide; shot 2 measured p90 9.6 px/f in the image study) */
const RISE0 = F(B["1.lit"]) + 8, RISE_DUR = 112;
const HOOK_CAM: ShotFn = rise(
  reveal(MACRO, drift(WIDE, [-0.4, 0.9, 1.2], REV0 + REV_DUR - 10, RISE0 + 20, 0), REV0, REV_DUR),
  drift(HIGH, [-3.5, -1.2, -7], RISE0 + RISE_DUR - 10, S2.b + 10, HOLD),
  RISE0, RISE_DUR, 1.5, smooth,
);
export const CAMS: Record<number, Key[]> = {
  1: [{ f: S1.a, s: HOOK_CAM }],
  2: [{ f: S2.a, s: HOOK_CAM }],
};
/** macro DOF (focus = the hands, the look point) eases off through the pull-back: sharp by frame ~70 */
export const DOF: Dof[] = [{ f: S1.a, cInf: 13 }, { f: REV0, dur: 34, cInf: 0 }];
export const KICKS: Kick[] = [];

// ---------------- the rocket man and his partner ----------------
const T_TIED = B["1.tied"], T_IRON = B["1.iron"], T_LIT = B["1.lit"], T_SW = B["1.swords"];
/** the fuse catches as the partner's ember touches it (just before "iron") */
const T_CATCH = T_IRON - 0.05;
/** he lets go of the rocket on "lit" */
const T_REL = T_LIT - 0.04;
/** the last YANK of the cord (2026-11-08, QA: at 1.5 turns/s the yank's pull, k % 1 0.74..0.80, took ONE frame): the
 *  winding reaches the top of its circle at YANK0 (f20) and the pull is its own eased 5 f move, centred 2 f before
 *  "tied"; held out 3 f; the hand eases back to the case over ~6 f (k 5.8 -> 6 over 9 f from YANK1) */
const YANK0 = 20 / 30, YANK1 = 25 / 30;
const RM_KEYS: ActKey[] = [
  // lashing: the last turns of cord (k counts turns, 1.5 turns/s, k 5.74 = the top of the last circle at YANK0)
  { t: 0, a: { pose: "lash", k: 5.74 - 1.5 * (YANK0 + LEAD_S), rate: 1.5, hold: "swordRocket", expr: "fierce", lookY: 0.75, look: -0.15, turn: -0.05 } },
  // the yank: k-only keys stop the winding and ease (k 5.8 = the pull at full stretch)
  { t: YANK0 + LEAD_S, a: { k: 5.8 }, dur: 5 },
  // the last turn done: both hands hold the lashed case at his chest while the partner's ember comes in
  { t: T_TIED + 0.06, a: { look: 0.25, lookY: 0.8 } },
  { t: YANK1 + LEAD_S, a: { k: 6 }, dur: 9 },
  // it catches: a grin, eyes on the sputter
  { t: T_CATCH + 0.04, a: { expr: "grin", brow: 1.5 }, dur: 5 },
  // he lifts the sputtering sword-rocket to show it off
  { t: T_CATCH + 0.55, a: { pose: "hold", hold: "swordRocket", expr: "proud", lookY: 0.35, look: 0.2, brow: 0 }, dur: 9 },
  // "...to swords": a proud look out at the plain
  { t: T_SW - 0.15, a: { lookY: -0.1, look: -0.3, expr: "smug" }, dur: 8 },
  // aim the sword-rocket low and out ("and lit...")
  { t: T_LIT - 0.6, a: { pose: "fire", k: 0, hold: "swordRocket", expr: "fierce", lookY: 0.2, look: 0.3 }, dur: 8 },
  { t: T_REL - 0.08, a: { k: 0.15 }, dur: 3 },
  // release ("lit"): the hands fly up and apart, a whoop
  { t: T_REL, a: { hold: null, k: 1, expr: "laugh", lookY: -0.3, look: 0.45 }, dur: 9 },
  { t: T_LIT + 0.9, a: { pose: "cheer", k: 0.3, expr: "grin", lookY: -0.25 }, dur: 10 },
];
const RM_BEATS: Beat[] = [
  // the pull carries the head down a touch (a spring that starts from rest: the old squash beat hit at full strength
  // in one frame and its rebound popped the body up)
  { t: YANK0 + 0.05 + LEAD_S, kind: "nod", amp: 0.45 },
  { t: T_CATCH, kind: "jolt", amp: 0.7 },
  { t: T_REL, kind: "hop", amp: 0.45 },
];
const rmPut = (t: number): Put => ({ who: R.rocketMan, p: RM, a: track(t, RM_KEYS, {}, RM_BEATS), pad: 160 });
/** the partner: beside him, a little nearer the lens (screen right in these framings), the slow-match in his hand */
const PARTNER = crowd(3, "rocket");
const PP: V3 = [RM[0] + 0.72, G, RM[2] + 0.38];
const P_IN = T_TIED - 0.22, P_OUT = T_CATCH + 0.32;
const partnerKeys: ActKey[] = [
  { t: 0, a: { side: -1, hold: "slowMatch", k: 0, expr: "neutral", lookY: 0.6, look: -0.4, turn: -0.15 } },
  { t: P_IN, a: { expr: "fierce", lookY: 0.75, look: -0.5, bend: 6 }, dur: 8 },
  { t: T_CATCH + 0.05, a: { expr: "grin", brow: 1.2 }, dur: 5 },
  { t: P_OUT + 0.2, a: { bend: 0, lookY: 0.2, look: -0.35, expr: "smile" }, dur: 10 },
  { t: T_LIT - 0.1, a: { expr: "grin", lookY: -0.2, look: 0.2 }, dur: 8 },
  { t: T_LIT + 0.5, a: { pose: "cheer", k: 0.2, expr: "laugh" }, dur: 9 },
];
/** how far his arm is in (0..1): in before the catch, out after it */
const reachAmt = (t: number) => smooth((t - P_IN) / 0.38) * (1 - smooth((t - P_OUT) / 0.3));
/** the partner's reach: his slow-match EMBER lands on the hero's nozzle as seen from the lens (the point on his card
 *  plane under the nozzle), solved by offsetting the hand by the ember's own offset (two passes) */
const partnerPut = (cam: CamInfo, t: number, hero: Place): Put => {
  const base: Put = { who: PARTNER, p: PP, a: track(t, partnerKeys, {}, [{ t: T_CATCH, kind: "jolt", amp: 0.5 }]) };
  const amt = reachAmt(t);
  if (amt < 0.002) return base;
  const nz = tipWorld(cam, hero), c = cam.pos;
  const nx = c.x - PP[0], nzz = c.z - PP[2], nl = Math.hypot(nx, nzz) || 1, ux = nx / nl, uz = nzz / nl;
  const den = (nz[0] - c.x) * ux + (nz[2] - c.z) * uz, s = ((PP[0] - c.x) * ux + (PP[2] - c.z) * uz) / (den || 1e-6);
  const E: V3 = [c.x + (nz[0] - c.x) * s, c.y + (nz[1] - c.y) * s, c.z + (nz[2] - c.z) * s];
  let T: V3 = E;
  for (let i = 0; i < 2; i++) {
    const trial = act(newStage(), cam, t, { ...base, a: { ...base.a, reach: { side: -1, at: T, amt: 1 } } }), e = tipWorld(cam, trial);
    T = [T[0] + E[0] - e[0], T[1] + E[1] - e[1], T[2] + E[2] - e[2]];
  }
  return { ...base, a: { ...base.a, reach: { side: -1, at: T, amt } } };
};

// ---------------- the launch: computed once from the camera and the pose at the release ----------------
let LAUNCH: RocketPath | null = null;
const launchPath = (): RocketPath => {
  if (LAUNCH) return LAUNCH;
  const tr = T_REL - 0.04, ci = camInfo(full(HOOK_CAM(Math.round(tr * 30)) as Shot));
  const pl = act(newStage(), ci, tr, rmPut(tr)), a = tipWorld(ci, pl);
  // a long arc away over the army and out over the plain (up through the open sky left of Hyder's elephant, clear of
  // the towers; it comes down in the empty paddy, far short of the British camp: nobody near)
  LAUNCH = arcPath(a, [6, 0, -10], tr, 3.4, 17, 0.03, 17);
  return LAUNCH;
};

// ---------------- Hyder and the file ----------------
/** Hyder writes his letter in the howdah (far in these shots: the pen running, a glance along the lines, a nod) */
const hyderRead = (t: number) => track(t, [
  { t: 0, a: { pose: "scribble", rate: 1.35, k: 0, hold: "reedPen", hold2: "letter", expr: "deadpan", lookY: 0.85, look: -0.15 } },
  { t: B["1.iron"] + 0.26, a: { look: 0.25 }, dur: 30 }, { t: B["1.swords"], a: { look: -0.3, nod: 0.08 }, dur: 8 },
  { t: B["1.swords"] + 0.4, a: { look: 0.2, nod: 0 }, dur: 30 }, { t: B["2.kanchipuram"] - 0.2, a: { look: -0.25 }, dur: 8 },
  { t: B["2.kanchipuram"] + 0.18, a: { look: 0.25 }, dur: 30 },
]);
/** the file of rocket men with ten-foot staffs swinging past behind him (east -> west, left -> right on screen) */
const FILE = { path: [[-18, 56.2], [32, 55.4]] as [number, number][], n: 15, gap: 1.4, v: 1.2, s0: 31, ground: H, seed: 70 };

/** SOUND (picture_sync): the hook's event times, story seconds: the cord yank, the fuse catching (the sputter runs to
 *  the launch), the launch (whoosh; the rocket comes down in the paddy at launchEnd) */
export const TIMES = { yank: T_TIED - 0.1, fuseCatch: T_CATCH, launch: T_REL, launchEnd: T_REL + 3.4 };

export const stage = (shot: ShotDef, t: number, f: number, cam: CamInfo, out: Stage) => {
  void shot; void f;
  // the rocket man lashes, his partner lights it, he launches it
  const pl = act(out, cam, t, rmPut(t));
  act(out, cam, t, partnerPut(cam, t, pl));
  if (t >= T_CATCH - 0.02 && t < T_REL) fuse(out, cam, tipWorld(cam, pl), t, { t0: T_CATCH, dur: T_REL - T_CATCH, size: 0.9, seed: 4 });
  if (t >= T_REL - 0.1) rocket(out, cam, t, launchPath(), { style: "mysore", size: 0.9, width: 0.08, smokeSize: 0.4, trail: 1.8, body: true, launch: false, seed: 17 });
  if (t >= T_REL - 0.1 && t < T_REL + 2) launchPuff(out, cam, launchPath()(T_REL + 0.02) ?? RM, t, T_REL, { size: 0.35, seed: 5 });
  marchFile(out, cam, t, FILE);
  hyderRig(out, cam, t, hyderRead(t));
};
