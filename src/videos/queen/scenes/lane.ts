// LANE: shots 4, 5, 6 (lane_day; HARD CUT 1 in): ONE continuous take, no cut (shots.ts v1.4). Owner SCENE-LANE (the
// camera), STAGING-TEA-2 r3 (the acting, re-keyed on the real set sets/lane.ts: its MARKS, POINTS, SHUTTER_T, DOOR_T).
//   4  the lane master, a slow creep. Phalke walks walk0 -> walk1 toward us with the tiara on its cushion ("carry"),
//      hopeful, a brisk eager step. In each window win0..5 (far to near, L R L R L R) a woman pulls her own shutters
//      shut on the set's SHUTTER_T[i] (the set turns the leaves; her hands follow them): window 2 draws a curtain
//      first, at window 4 a mother pulls her little girl back from the sill first. The cat on its ledge watches him.
//   5  THE ORBIT: 180 degrees round him (turn -1, through the open chowk on -x), 4 s slow-in slow-out, starting while
//      he finishes his walk (he arrives in its slow first second); he turns front -> profile -> back (turnable). It
//      lands behind him on "Even": the dancers at their door. Two shake their heads on "refuse", turn their backs and
//      go in; the lead leans on the door frame, chin on fist: one finger + a bubble of gold ("fortune"), two fingers +
//      a garland ("marry"), lashes batting.
//   6  a slow widen (begun on "or marry", 80 f) to the two-shot `lane_wife`. His wife walks in (profile) and plants
//      beside him, arms crossed, brow up ("already"); he turns to her in profile, the tiara whisked behind his back
//      (visible to us); the lead shrugs and steps back, and the set shuts the door on "married" (DOOR_T).
// The pivot is FIXED at the set's ORBIT centre (= walk1 at head height): calmStudy judges a fixed pivot, so he walks
// into it during the orbit's slow-in rather than the pivot following him.
import type { Key, Dof } from "../camkit";
import { LENS_PX } from "../camkit";
import type { ShotDef } from "../shots";
import type { Stage, CamInfo } from "../cast";
import type { V3 } from "../sets/types";
import { ORBIT, SHUTTER_T, DOOR_T } from "../sets/lane";
import { BEATS, shotByLabel } from "../shots";
import { FPS } from "../timing";
import { V, F, hold, pan, orbit, aimed, SLOW } from "./shotkit";
import { MK } from "./qblock";
import { act, along, turnable, PT } from "./kit";
import { track } from "./anim";
import type { Act, ActKey, Beat } from "./anim";
import { Q, dancer, windowWoman } from "../qcast";
import { catCue } from "../animals";
import { sweat } from "../fx2";
import { propBubble } from "./lane_fx";

const W = (k: string) => { const v = BEATS[k]; if (v === undefined) throw new Error(`scenes/lane.ts: no beat ${k}`); return v; };
const fr = (f: number) => f / FPS, cl = (x: number) => Math.max(0, Math.min(1, x)), sm = (x: number) => { const u = cl(x); return u * u * (3 - 2 * u); };
const S4 = shotByLabel("4"), S6 = shotByLabel("6");

// ---------------- the camera: ONE take 4 -> 5 -> 6 ----------------
const LANE = V("lane", "lane"), REV = V("lane", "lane_rev"), WIDE = V("lane", "lane_wife");
const PIVOT: V3 = ORBIT.c;
/** the orbit: 4 s, landing on "Even" (the dancers settle in frame as the line says they refuse) */
const O1 = F(W("5.even")) + 4, O0 = O1 - 120;
/** the landing: lane_rev's lens, the pivot at x 0.40 (lane_rev has it at 0.25: a 270 px glide would move the pivot
 *  4 px/f; 0.40 keeps the glide at ~110 px, 1.7 px/f, under CALM_LIMITS.orbit.pivotPx) */
const TO = aimed(REV.pos, PIVOT, [0.4, 0.5], REV.fov ?? 48);
const cam4 = (f: number) => hold(LANE, O0, -SLOW)(Math.min(f, O0));
const REV_FN = (f: number) => hold(TO, O1, SLOW / 2)(Math.max(f, O1));
const cam5 = orbit(PIVOT, cam4, REV_FN, O0, O1, { turn: -1 });
/** 6: the widen to the two-shot (a 1.46x lens change: 80 f keeps it under the 1 %/f zoom cap), begun on "or" */
const P0 = F(W("5.or")) + 3, P1 = P0 + 80;
const cam = pan(cam5, WIDE, P0, P1, { rate: SLOW / 2 });
/** the sun: held in the WORLD through the orbit (world.ts: a run with an orbit takes its first lens's heading; az -74
 *  = sets/queen_looks.ts lane_day_up, the set's world sun for `lane`) */
export const CAMS: Record<number, Key[]> = {
  4: [{ f: S4.a, s: cam, sun: { az: -74, el: 36 } }], 5: [{ f: shotByLabel("5").a, s: cam }], 6: [{ f: S6.a, s: cam }],
};
/** the lens: master in 4; a soft background through the orbit (it smooths the turning lane), sharp again as it lands */
export const DOF: Dof[] = [{ f: S4.a, cInf: LENS_PX.master }, { f: O0 - 12, dur: 20, cInf: LENS_PX.talk, focus: () => PIVOT }, { f: O1 - 8, dur: 22, cInf: LENS_PX.master }];

// ---------------- the walk (4): walk0 -> walk1, a brisk pace, easing to a stop over the last 0.7 s ----------------
// He stops 0.22 m to world +x of walk1 (screen-left in lane_rev): at walk1 itself his back-view turban covers the lead's
// face and hand at the right jamb. In 6 he takes one sheepish step back toward his wife, so lane_wife keeps him in frame.
const W0 = MK("lane", "walk0"), WK1 = MK("lane", "walk1"), W1: V3 = [WK1[0] + 0.22, WK1[1], WK1[2]];
const WALK_A = S4.a, WALK_B = O0 + 56, WALK_T = (WALK_B - WALK_A) / FPS, WALK_E = 0.7;
const WALK_D = Math.hypot(W1[0] - W0[0], W1[2] - W0[2]), WALK_V = WALK_D / (WALK_T - WALK_E / 2), STRIDE = WALK_D / 9;
const STEP6: V3 = [WK1[0] - 0.14, WK1[1], WK1[2]];   // his step toward the wife in 6
const walked = (f: number) => {
  const s = Math.max(0, (f - WALK_A) / FPS);
  if (s >= WALK_T) return WALK_D;
  if (s <= WALK_T - WALK_E) return WALK_V * s;
  const e = s - (WALK_T - WALK_E);
  return WALK_V * (WALK_T - WALK_E) + WALK_V * e - (WALK_V * e * e) / (2 * WALK_E);
};

// ---------------- a walk along a polyline (dancers going in), facing the way they go ----------------
const path = (pts: V3[], f0: number, v: number, f: number) => {
  let d = Math.max(0, (f - f0) / FPS) * v;
  const total = d;
  for (let i = 0; i < pts.length - 1; i++) {
    const a = pts[i], b = pts[i + 1], L = Math.hypot(b[0] - a[0], b[2] - a[2]);
    if (d <= L || i === pts.length - 2) return { p: along(a, b, d / L), yaw: Math.atan2(b[0] - a[0], b[2] - a[2]), d: total, done: d >= L };
    d -= L;
  }
  return { p: pts[0], yaw: 0, d: 0, done: true };
};
const yawAt = (a: V3, b: V3) => Math.atan2(b[0] - a[0], b[2] - a[2]);
const lerpAng = (a: number, b: number, u: number) => { const d = Math.atan2(Math.sin(b - a), Math.cos(b - a)); return a + d * u; };

// ---------------- the cast's spots (all from the set) ----------------
const PH_FACE: V3 = [W1[0], 1.42, W1[2]];
const DOOR = PT("lane", "door"), JAMB_R = DOOR[0] + 0.8;   // the doorway is 1.6 m wide (lane_kit DANCE.door x -2.1..-0.5)
const D1 = MK("lane", "dancer1"), D2 = MK("lane", "dancer2"), D3 = MK("lane", "dancer3");
/** the lead leans on the right-hand jamb (screen left of her from behind Phalke), half a step back from dancer3 */
const LEAD: V3 = [JAMB_R - 0.28, D3[1], D2[2] + 0.2];
/** inside on the rug (y 0.752), clear of both door leaves' sweep (0.8 m round the hinges at z DOOR + 0.27) */
const FLOOR_IN = D3[1] - 0.048, LEAD_IN: V3 = [DOOR[0] + 0.2, FLOOR_IN, DOOR[2] + 1.2];
const LEAD_FACE: V3 = [LEAD[0], LEAD[1] + 1.42, LEAD[2]];
const WIFE = MK("lane", "wife"), WIFE0 = MK("lane", "wifeIn"), WIFE_FACE: V3 = [WIFE[0], 1.38, WIFE[2]];

// ---------------- the windows: each woman pulls her shutters on SHUTTER_T (the set's leaves take 0.3 s, u^2) ----------------
const PULL = 0.3;
const pullK = (t: number, T: number) => { const u = cl((t - (T - PULL)) / PULL); return u * u; };
const WIN = [0, 1, 2, 3, 4, 5].map((i) => {
  const m = MK("lane", `win${i}`), pt = PT("lane", `shutter${i}`), sill = pt[1] - 0.51;
  return { i, m, pt, sill, T: SHUTTER_T[i], f: F(SHUTTER_T[i]) };
});
/** design y of the sill on a card of scale s standing at y (qcast windowWoman: ~975 - height / (0.00216 s)) */
const cutAt = (sill: number, y: number, s: number) => 975 - (sill - y) / (0.00216 * s);
/** window 2 draws her curtain first, then the leaves close over it */
const CURTAIN_T = SHUTTER_T[2] - 0.5;
/** window 4: the girl at the sill waves at him; her mother pulls her back, then shuts it */
const PULLBACK_T = SHUTTER_T[4] - 0.85;
export const LANE_T = {
  /** SOUND (film frames): each pair of shutters bangs shut; the curtain swish; the girl yanked back; the door */
  shutters: WIN.map((w) => w.f), curtain: F(CURTAIN_T + 0.2), pullback: F(PULLBACK_T), door: F(DOOR_T),
  /** the orbit (a soft whoosh, if any) and the wife's arrival */
  orbit: [O0, O1] as [number, number], wifeIn: S6.a,
};

// ---------------- Phalke ----------------
const ARRIVE = WALK_B;
const TURN_F = S6.a + 17;                       // he turns to his wife as she plants
const FACING_WIFE = -1.75;                      // facing -x (a little toward the lens): a clean profile in lane_wife
const PH_KEYS: ActKey[] = [
  { t: 0, a: { mode: "stroll", pose: "carry", hold: "cushion", expr: "smile", lookAt: [0.1, 1.5, 9] } },
  { t: SHUTTER_T[2], a: { expr: "talk_smile" }, dur: 6 },
  { t: SHUTTER_T[4] + 0.05, a: { expr: "nervous" }, dur: 6 },
  { t: fr(ARRIVE - 12), a: { lookAt: LEAD_FACE, expr: "smile" }, dur: 10 },
  { t: fr(ARRIVE), a: { mode: "stand" }, dur: 4 },
  { t: W("5.refuse") + 0.1, a: { expr: "sad" }, dur: 8 },
  { t: W("5.fortune"), a: { expr: "shock" }, dur: 3 },
  { t: W("5.marry"), a: { expr: "nervous" }, dur: 4 },
  // 6: he turns to her, the tiara whisked behind his back, a sheepish grin
  { t: fr(TURN_F), a: { pose: "hideBack", expr: "frozen_smile", lookAt: WIFE_FACE }, dur: 6 },
];
const PH_BEATS: Beat[] = [
  ...SHUTTER_T.map((T, i): Beat => ({ t: T + 0.02, kind: "jolt", amp: i === 5 ? 0.45 : 0.25 })),
  { t: W("5.asks"), kind: "hop", amp: 0.35 },
  { t: W("5.refuse") + 0.1, kind: "squash", amp: 0.35 },
  { t: W("5.fortune") + 0.05, kind: "jolt", amp: 0.3 },
  { t: W("5.marry") + 0.36, kind: "squash", amp: 0.45 }, { t: W("5.marry") + 0.42, kind: "nod", amp: 0.6 },
  { t: fr(TURN_F), kind: "hop", amp: 0.3 },
  { t: W("6.married") + 0.05, kind: "squash", amp: 0.4 },
];

// ---------------- the dancers ----------------
const STEP_F0 = S6.a + 12, STEP_F1 = STEP_F0 + 18;   // the lead steps back in (before the leaves move at DOOR_T - 0.42 s)
const LEAD_KEYS: ActKey[] = [
  { t: 0, a: { pose: "chin", side: -1, rate: 0, lean: -3, expr: "smug", lookAt: PH_FACE } },
  { t: W("5.refuse") - 0.2, a: { expr: "smile_closed" }, dur: 4 },
  { t: W("5.refuse") + 0.3, a: { expr: "smug" }, dur: 4 },
  // "fortune": one finger up; "marry": two fingers; the lashes bat
  { t: W("5.fortune") - 0.05, a: { pose: "finger", side: -1, k: 0, expr: "smile" }, dur: 5 },
  { t: W("5.marry") - 0.05, a: { pose: "flick", side: -1, k: 1 }, dur: 5 },
  ...[0, 1].flatMap((n): ActKey[] => [
    { t: W("5.marry") + 0.3 + n * 0.22, a: { expr: "smile_closed" }, dur: 2 },
    { t: W("5.marry") + 0.4 + n * 0.22, a: { expr: "smile" }, dur: 2 },
  ]),
  { t: fr(S6.a - 6), a: { pose: "chin", side: -1, k: 0, expr: "smug" }, dur: 8 },
  // his wife: a shrug, and back inside
  { t: fr(S6.a + 4), a: { pose: "shrug", k: 0, lookAt: WIFE_FACE, expr: "smile" }, dur: 5 },
  { t: fr(STEP_F0), a: { mode: "stroll", pose: "stand" }, dur: 3 },
  { t: fr(STEP_F1), a: { mode: "stand" }, dur: 3 },
];
const LEAD_BEATS: Beat[] = [
  { t: W("5.fortune"), kind: "browLift", amp: 0.8 }, { t: W("5.marry"), kind: "browLift", amp: 0.6 },
  { t: fr(S6.a + 4), kind: "shrug", amp: 1 },
];
/** the two who refuse: a head shake on "refuse", a turn of the back, and in through the door (round the open leaves) */
const SIDE = [
  { who: 1, at: D1, path: [D1, [D1[0] + 0.1, FLOOR_IN, DOOR[2] + 1.2], [D1[0] - 0.8, FLOOR_IN, DOOR[2] + 1.4]] as V3[], f0: F(W("5.refuse") + 0.4) },
  { who: 2, at: D2, path: [D2, [D2[0] + 0.1, FLOOR_IN, DOOR[2] + 1.2], [D2[0] + 1.15, FLOOR_IN, DOOR[2] + 1.3]] as V3[], f0: F(W("5.refuse") + 0.5) },
];
const SIDE_KEYS: ActKey[] = [
  { t: 0, a: { pose: "stand", expr: "smile", lookAt: PH_FACE } },
  { t: W("5.refuse") - 0.08, a: { expr: "hmph", lookY: -0.3 }, dur: 4 },
];
const SIDE_BEATS = (j: number): Beat[] => [{ t: W("5.refuse") - 0.04 + j * 0.05, kind: "headShake", amp: 1 }];

// ---------------- the wife (6): a brisk profile walk in from the chowk, then front, arms crossed ----------------
const WIFE_A = S6.a, WIFE_B = WIFE_A + 22, WIFE_STRIDE = 0.45;
const WIFE_KEYS: ActKey[] = [
  { t: 0, a: { mode: "stroll", pose: "stand", expr: "stern", lookAt: PH_FACE } },
  { t: fr(WIFE_B), a: { mode: "stand", pose: "armsCrossed", expr: "side_eye" }, dur: 5 },
  { t: W("6.already") - 0.05, a: { brow: 1 }, dur: 4 },
];
const WIFE_BEATS: Beat[] = [{ t: W("6.already"), kind: "browLift", amp: 1 }, { t: W("6.married") + 0.1, kind: "nod", amp: 0.4 }];

export const stage = (_shot: ShotDef, t: number, f: number, camI: CamInfo, out: Stage) => {
  // ---- Phalke: walking (4), standing at walk1 (5, 6); he turns as the lens goes round ----
  const d = walked(f), walking = f < WALK_B;
  const su = sm((f - TURN_F) / 10), stepping = su > 0 && su < 1;
  const p0 = along(W0, W1, d / WALK_D), p: V3 = su > 0 ? along(W1, STEP6, su) : p0;
  const ph = track(t, PH_KEYS, {}, PH_BEATS);
  const phA: Act = { ...ph, ...(walking ? { phase: d / (2 * STRIDE), k: d / STRIDE } : stepping ? { phase: (su * 0.36) / (2 * STRIDE) } : {}) };
  const facing = lerpAng(0, FACING_WIFE, sm((f - TURN_F + 2) / 7));
  turnable(out, camI, t, Q.phalke, p, facing, phA);
  sweat(out, [p[0] + 0.17, 1.56, p[2] + 0.06], t, camI, { t0: W("5.marry") + 0.4, side: 1, size: 0.07, mode: "bead", dur: 1.2 });

  // ---- the window women (4) ----
  if (f < WIN[5].f + 12) for (const w of WIN) {
    if (t > w.T + 0.35) continue;
    const ww = windowWoman(w.i === 4 ? 6 : w.i), s = ww.s ?? 1;
    const fo = { cutY: cutAt(w.sill, w.m[1], s) };
    const k = pullK(t, w.T);
    if (w.i === 2 && t < w.T - PULL) {
      // the curtain first
      const c = sm((t - CURTAIN_T) / 0.35);
      act(out, camI, t, { who: ww, p: w.m, fo, a: { pose: "curtain", side: -1, k: c, expr: c > 0 ? "hmph" : "stern", lookAt: c > 0.5 ? "cam" : PH_FACE } });
      continue;
    }
    const a: Act = { pose: "shutter", k, expr: t > w.T - 0.55 ? "hmph" : w.i === 4 ? "angry" : "stern", lookAt: PH_FACE, ...(k > 0 ? { lookY: -0.2 } : {}) };
    const bt: Beat[] = [{ t: w.T - 0.5, kind: "headShake", amp: 0.6 }];
    act(out, camI, t, { who: ww, p: w.m, fo, a: track(t, [{ t: 0, a }], {}, bt) });
    if (w.i === 4) {
      // the girl, standing on a stool at the sill, waves at him; yanked back down out of sight
      const g = windowWoman(7), gs = g.s ?? 1, u = sm((t - PULLBACK_T) / 0.22);
      if (u < 1) {
        const gp: V3 = [w.m[0] - 0.07, w.m[1] + 0.28 - 0.7 * u, w.m[2] + 0.08 - 0.12 * u];
        act(out, camI, t, { who: g, p: gp, fo: { cutY: cutAt(w.sill, gp[1], gs) }, a: u > 0 ? { pose: "stand", expr: "shock", lookAt: PH_FACE } : { pose: "wave", side: 1, rate: 2.4, expr: "grin", lookAt: PH_FACE } });
      }
    }
  }

  // ---- the cat on its ledge: its head follows him as he comes up the lane ----
  const cz = MK("lane", "cat")[2], turn = cl((p[2] - cz + 1.5) / 3.5);
  catCue(out, camI, { p: MK("lane", "cat"), t, dir: 1, up: 0.15, turn, expr: "calm", look: 0.6 - turn });

  // ---- the dancers at their door (seen from the orbit's last third on) ----
  if (f >= O0 + 40 && f < F(DOOR_T) + 6) {
    const lu = sm((f - STEP_F0) / (STEP_F1 - STEP_F0)), lp = along(LEAD, LEAD_IN, lu);
    const la = track(t, LEAD_KEYS, {}, LEAD_BEATS);
    act(out, camI, t, { who: dancer(0), p: lp, a: { ...la, ...(lu > 0 && lu < 1 ? { phase: -lu * 1.5 } : {}) } });
    propBubble(out, [LEAD[0] + 0.5, LEAD[1] + 2.05, LEAD[2] - 0.15], t, { name: "goldHeap", t0: W("5.fortune") - 0.03, t1: W("5.marry") - 0.12, size: 0.62, tail: 0.7 });
    propBubble(out, [LEAD[0] + 0.5, LEAD[1] + 2.05, LEAD[2] - 0.15], t, { name: "garland", t0: W("5.marry") - 0.03, t1: fr(S6.a + 4), size: 0.62, tail: 0.7 });
  }
  if (f >= O0 + 40 && f < P0 + 30) for (const [j, sd] of SIDE.entries()) {
    const da = track(t, SIDE_KEYS, {}, SIDE_BEATS(j));
    const w = path(sd.path, sd.f0 + 6, 1.3, f);
    if (w.done && f > sd.f0 + 60) continue;
    // the turn of the back (6 f), then the walk
    const face0 = yawAt(sd.at, PH_FACE), fc = f < sd.f0 + 6 ? lerpAng(face0, yawAt(sd.path[0], sd.path[1]), sm((f - sd.f0) / 6)) : w.yaw;
    const moving = f >= sd.f0 + 6 && !w.done;
    turnable(out, camI, t, dancer(sd.who), w.p, fc, { ...da, ...(f >= sd.f0 ? { lookAt: undefined, lookY: -0.3 } : {}), ...(moving ? { mode: "stroll", phase: w.d / (2 * 0.42) } : {}) });
  }

  // ---- 6: the wife walks in at his side ----
  if (f >= WIFE_A) {
    const wu = cl((f - WIFE_A) / (WIFE_B - WIFE_A)), we = wu * (2 - wu), wp = along(WIFE0, WIFE, we);
    const wa = track(t, WIFE_KEYS, {}, WIFE_BEATS);
    const dist = we * Math.hypot(WIFE[0] - WIFE0[0], WIFE[2] - WIFE0[2]);
    if (wu < 1) act(out, camI, t, { who: Q.wife, p: wp, a: { ...wa, sideView: true, phase: dist / (2 * WIFE_STRIDE) }, mirror: true });
    else act(out, camI, t, { who: Q.wife, p: wp, a: wa });
  }
};
