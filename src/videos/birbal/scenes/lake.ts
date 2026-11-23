// LAKE: shots 2, 3, 4a, 4b, 4c, 5, 6 (lines 2-6). Owner SCENE-LAKE. Staging and acting (round 2).
//
// THE CAMERA (calm, enforced: hold / push / creep / pushTo only; DOF 0 throughout: BANK and NIGHT are masters)
//   2-3-4a  ONE camera function (joined shots): the BANK master barely creeping (0.03 %/f) while the dare is staged, so
//           the casket, the crowd's step back and the cold finger all play in the full frame; then ONE slow push to
//           bank_push (1.2x over ~4 s) while the poor man wades in toward the lens (his face stays above 62 %).
//   4b-4c   ONE held frame on NIGHT (the same function on both sides of the time dissolve: the camera is locked).
//   5       joined: one push from that hold to night_lamp.
//   6       crossfade to BANK at sunrise: a slow push to bank_push (the shut lid, his face, Birbal at the edge).
//
// THE ACTING (VISUAL_PLAN §7, ROLES SCENE-LAKE; every reaction lands 2 f before its word)
//   2   The bearers hold the casket on its carrying pole over the draped stand and lower it: it lands on "dare" (a
//       thud of dust, their knees give). They drop the bare pole on the sand and take their places, panting.
//   3   "One North Indian winter": the cold makes everyone hunch. "Emperor Akbar" strides down off his platform to the
//       head of the ghat. On "thousand gold coins" the bearer lifts the lid, gold light on the faces, the emperor
//       presents it with an open hand. On "anyone" he sweeps his hand across the crowd: they all step back together;
//       only the poor man, at the head of the steps, stays. "his ice-cold lake": the emperor steps down one step and,
//       in profile, dips ONE finger into the water (a splash and rings), yelps, tucks the hand under his arm and the
//       PLUME SHOOTS UP. He hops back up and nurses the finger at his mouth.
//   4a  The poor man takes one deep breath, lets his shawl fall on the top step (where it lies all night), and wades
//       down the ghat toward the lens, arms up, until the water is at his chest: he hugs himself.
//   4b  NIGHT, midnight: in the water in profile, hugging himself, teeth chattering (Act.shiver), eyes on the lamp.
//       The guards squat at the bonfire toasting their hands, blissful.
//   4c  Time dissolve to first light: he has not moved; his face has gone blue. The guards are on their feet, one
//       stretches and yawns; the third dozes on his heels. "still standing": he straightens.
//   5   "How?": the dozing guard wakes with a start and stands up. "staring at one tiny lamp": he lifts his chin
//       toward the lamp and manages a small smile; a contented breath on "window".
//   6   Sunrise. Dripping on the bank, he holds his hand out toward the open casket (hope). The court pounces: three
//       courtiers lean in and on "Aha!" all point across the lake, toward and past the lens. The emperor considers,
//       his plume bends, he nods on "warm" and flicks two fingers: the lid drops shut an inch from the man's hand on
//       "No gold". Hope, then the drop. At the frame's edge Birbal narrows his eyes.
// Everyone outdoors breathes (FX.breathAll, last). Every extra idles and murmurs (scenes/lake_act.ts chatter / talking);
// the named people (courtiers, guards, the casket's keeper) take the full "hero" idle.
import type { Key, Dof } from "../camkit";
import type { ShotDef } from "../shots";
import type { Stage, CamInfo, Place } from "../cast";
import { newStage } from "../cast";
import type { V3 } from "../sets/types";
import type { Act, ActKey, Beat } from "./anim";
import type { Char } from "../rcast";
import { BEATS, shotByLabel } from "../shots";
import { V, F, hold, push, pushTo, creep, SLOW } from "./shotkit";
import { track, addAct } from "./anim";
import { chatter, talking, shudders, frozen } from "./lake_act";
import { act, M, PT, stepTo, aimK, special, cardPoint, handWorld, tipWorld } from "./kit";
import { R, courtier, lakeGuard, crowd, poorManIn, chilled, plumed } from "../rcast";
import { propCard } from "../props";
import { wader } from "../sets/lake_wader";
import { POOR_NIGHT_SCALE, WATER_Y } from "../sets/lake";
import * as FX from "../fx_beats";
import { dipSplash, drips, softDust } from "./lake_fx";

const S2 = shotByLabel("2"), S4A = shotByLabel("4a"), S4B = shotByLabel("4b"), S4C = shotByLabel("4c"), S5 = shotByLabel("5"), S6 = shotByLabel("6");
const B = BEATS, LEAD = 2 / 30;
const clamp01 = (x: number) => Math.max(0, Math.min(1, x));
const sm = (x: number) => { const u = clamp01(x); return u * u * (3 - 2 * u); };
const easeOut = (x: number) => 1 - (1 - clamp01(x)) ** 3;
const lerp = (a: number, b: number, u: number) => a + (b - a) * u;

// =====================================================================================================================
// CAMERA
// =====================================================================================================================
const BANK = V("lake", "bank"), BANK_PUSH = V("lake", "bank_push");
/** 2-3-4a: the push starts just before the cold finger and lands on bank_push as 4a ends */
const PUSH_START = F(B["3.ice-cold"]) - 26;
const DUSK_CAM = pushTo(creep(BANK, S2.a, [[S2.a, 0.0003]]), BANK_PUSH, S4A.b, S4A.b - PUSH_START, { rate: SLOW });
/** 4b-4c: one held frame (the SAME function on both sides of the time dissolve keeps the camera locked) */
const NIGHT_HOLD = hold(V("lake", "night"), S4B.a, SLOW);
/** 5: joined to 4c: one push from that hold toward the lamp side */
const LAMP_PUSH = push(NIGHT_HOLD, hold(V("lake", "night_lamp"), S5.b, SLOW), S5.a, S5.b - S5.a - 4);
/** 6: the bank at sunrise, one slow push */
const SUN_CAM = push(hold(BANK, S6.a, SLOW), hold(BANK_PUSH, S6.b, SLOW), S6.a, S6.b - S6.a);
export const CAMS: Record<number, Key[]> = {
  2: [{ f: S2.a, s: DUSK_CAM }], 3: [{ f: S2.a, s: DUSK_CAM }], 4.1: [{ f: S2.a, s: DUSK_CAM }],
  4.2: [{ f: S4B.a, s: NIGHT_HOLD }], 4.3: [{ f: S4B.a, s: NIGHT_HOLD }],
  5: [{ f: S5.a, s: LAMP_PUSH }],
  6: [{ f: S6.a, s: SUN_CAM }],
};
export const DOF: Dof[] = [{ f: S2.a, cInf: 0 }];

// =====================================================================================================================
// PLACES (the BANK lens looks along +z from over the water: screen right is -x. U(u, y, z) = u m right of the
// frame's middle)
// =====================================================================================================================
const XB = BANK.pos[0];
const U = (u: number, y: number, z: number): V3 => [XB - u, y, z];
const uOf = (p: V3) => XB - p[0];
const up = (p: V3, h: number): V3 => [p[0], p[1] + h, p[2]];
const CASKET = PT("lake", "casket");
/** the casket card's base on the stand (the stand's top), and the middle of its mouth (the coin glow) */
const CASKET_BASE: V3 = [CASKET[0], CASKET[1] - 0.16, CASKET[2]], CASKET_MOUTH: V3 = [CASKET[0], CASKET[1] + 0.1, CASKET[2]];
const E0 = M("lake", "emperor");
const EMP_HEAD = up(E0, 1.8);
const CROWD_C = U(-2.5, 1.5, -15.6);
const WATER_FRONT = U(0.4, WATER_Y, -18.6);
const DOWN_STEPS = U(0.9, WATER_Y, -19.2);

/** walking: the point at arc length d along a polyline, its length, a trapezoid speed profile (eases in and out) */
const segLen = (a: V3, b: V3) => Math.hypot(b[0] - a[0], b[1] - a[1], b[2] - a[2]);
const pathLen = (pts: V3[]) => pts.slice(1).reduce((s, p, i) => s + segLen(pts[i], p), 0);
const pathAt = (pts: V3[], d: number): V3 => {
  for (let i = 1; i < pts.length; i++) {
    const l = segLen(pts[i - 1], pts[i]);
    if (d <= l || i === pts.length - 1) { const u = l > 0 ? clamp01(d / l) : 1; return [lerp(pts[i - 1][0], pts[i][0], u), lerp(pts[i - 1][1], pts[i][1], u), lerp(pts[i - 1][2], pts[i][2], u)]; }
    d -= l;
  }
  return pts[pts.length - 1];
};
const trap = (u: number, a = 0.2) => { const x = clamp01(u), v = 1 / (1 - a); return x < a ? (v * x * x) / (2 * a) : x > 1 - a ? 1 - (v * (1 - x) ** 2) / (2 * a) : v * (x - a / 2); };
/** a walk along pts from t0 to t1: feet, walk phase (cycles: one = two steps of `stride` m each), moving */
const walker = (t: number, t0: number, t1: number, pts: V3[], stride = 0.5) => {
  const L = pathLen(pts), d = L * trap((t - t0) / (t1 - t0));
  return { p: pathAt(pts, d), phase: d / (2 * stride), moving: t > t0 && t < t1 };
};

// =====================================================================================================================
// THE CASKET (shot 2: on its carrying pole; then on the draped stand; the lid)
// =====================================================================================================================
/** the casketPole card: the pole lies 1.278 m above the card's anchor. Its sling is let out all the way (trunk 1): the
 *  casket's base hangs 1.166 m below the pole, so the pole rides at about 2 m, held overhead, ABOVE the courtiers'
 *  turbans (at shoulder height it would cross their faces) */
const POLE_H = 1.278, HANG = 1.166;
const POLE_Z = CASKET[2], POLE_X = CASKET[0];
/** the stand's top: where the casket lands */
const STAND_TOP = CASKET_BASE[1];
/** shot 2: the casket hovers over the stand, is lowered and lands 2 f before "dare" */
const CK_LOW0 = B["2.dare"] - 0.62, CK_TOUCH = B["2.dare"] - LEAD;
/** the bare pole: the bearers bring it down from overhead to their chests (PL_LOW0), stoop with it to their knees
 *  (PL_BEND) and LAY it on the sand in front of the stand (it touches the sand at PL_DROP: SOUND's thud), then
 *  straighten (PL_UP). Everything eased: no squat, no fall. */
const PL_LOW0 = CK_TOUCH + 0.2, PL_BEND = PL_LOW0 + 0.45, PL_LAY = PL_BEND + 0.42, PL_DROP = PL_LAY + 0.24, PL_UP = PL_DROP + 0.1, PL_Z = CASKET[2] - 0.3;
const poleY = (t: number): number => {
  const top = STAND_TOP + HANG;
  if (t < CK_LOW0) return top + 0.07 + 0.012 * Math.sin(t * 9);
  if (t < CK_TOUCH) return top + 0.07 * (1 - sm((t - CK_LOW0) / (CK_TOUCH - CK_LOW0)));
  if (t < PL_LOW0) return top + 0.03 * sm((t - CK_TOUCH) / 0.12);
  if (t < PL_BEND) return lerp(top + 0.03, 1.12, sm((t - PL_LOW0) / (PL_BEND - PL_LOW0)));
  if (t < PL_LAY) return lerp(1.12, 0.42, sm((t - PL_BEND) / (PL_LAY - PL_BEND)));
  return lerp(0.42, 0.05, sm((t - PL_LAY) / (PL_DROP - PL_LAY)));
};
/** the lid: shot 3 lifts on "thousand" (FX.T.lid3), shot 6 drops shut on "No" (FX.T.shut6) with a small bounce */
const lid3 = (t: number) => easeOut((t - FX.T.lid3) / (8 / 30));
const lid6 = (t: number) => { const u = (t - FX.T.shut6) / (3 / 30); return u <= 0 ? 1 : u < 1 ? 1 - u * u : 0.12 * Math.max(0, Math.sin(Math.min(1, (u - 1) / 2.5) * Math.PI)) * Math.exp(-(u - 1) / 3); };
const casketCard = (out: Stage, cam: CamInfo, open: number) => {
  const c = propCard("casket", { phase: Math.round(clamp01(open) * 12) / 12 });
  out.places.push(special(cam, c.key, c.card, c.draw, CASKET_BASE[0], CASKET_BASE[1], CASKET_BASE[2], c.s));
};
const poleCard = (out: Stage, cam: CamInfo, t: number, loaded: boolean) => {
  const c = propCard(loaded ? "casketPole" : "carryPole", loaded ? { phase: 0, trunk: 1 } : {});
  const z = lerp(POLE_Z, PL_Z, sm((t - PL_LOW0) / (PL_DROP - PL_LOW0)));
  out.places.push(special(cam, c.key, c.card, c.draw, POLE_X, poleY(t) - POLE_H, z, c.s));
};

// =====================================================================================================================
// THE EMPEROR (2-3-4a): his platform -> the head of the ghat -> one step down for the cold finger -> the landing
// =====================================================================================================================
const E_PATH: V3[] = [E0, U(0.52, E0[1], -15.32), U(0.42, 0, -15.74), U(0.18, 0.012, -16.98)];
const E_W0 = B["3"] + 0.3, E_W1 = B["3.thousand"] - 0.22;
/** the SECOND step below the landing: its tread lies 4 cm under the water, so he crouches at the very edge of the lake
 *  (a dry ledge would leave his finger in the air: a card cannot reach below its own soles). Front-on, on his heels,
 *  one arm reaching down beside his boots to the surface (DIP_REACH): a crouch with a reach, the card never tilts. */
const E_DIP: V3 = U(0.02, -0.34, -18.02);
/** after the yelp: back up on the landing at its left end (the poor man takes the right side down) */
const E_BACK: V3 = U(-0.34, 0.012, -16.86);
const T_ICE = B["3.ice-cold"];
const T_STEP = T_ICE - 0.74, T_STOOP = T_ICE - 0.3, T_TOUCH = T_ICE - LEAD, T_YELP = T_ICE + 0.06, T_BACK = B["3.lake"] + 0.05;
/** where his reaching hand goes: the surface just beside his boots, on his right (screen left) */
const DIP_REACH: V3 = U(-0.3, WATER_Y - 0.03, -18.0);
/** where the fingertip meets the water (where he looks before the dip; the splash itself is placed on his real
 *  fingertip at the touch: dipAt) */
const DIP_P: V3 = U(-0.4, WATER_Y, -18.05);
const empFeet = (t: number): { p: V3; phase: number; walking: boolean } => {
  if (t < E_W0) return { p: E0, phase: 0, walking: false };
  if (t < T_STEP) { const w = walker(t, E_W0, E_W1, E_PATH, 0.6); return { p: w.p, phase: w.phase, walking: w.moving }; }
  if (t < T_BACK) return { p: stepTo(E_PATH[E_PATH.length - 1], E_DIP, t, T_STEP, 14).p, phase: 0, walking: false };
  return { p: stepTo(E_DIP, E_BACK, t, T_BACK, 14).p, phase: 0, walking: false };
};
const EMP_DUSK: ActKey[] = [
  { t: 0, a: { pose: "hips", expr: "proud", lookAt: CROWD_C } },
  { t: B["2.legend"], a: { expr: "smug", turn: -0.12, lookAt: CASKET } },
  { t: B["2.dare"], a: { expr: "confident", brow: 0.7, turn: 0 } },
  { t: B["3"] - 0.05, a: { expr: "proud", brow: 0, lookAt: WATER_FRONT } },
  { t: E_W0, a: { mode: "stroll" }, dur: 6 },
  // "winter": the cold bites, shoulders up for a moment
  { t: B["3.winter"], a: { shrug: 0.5, expr: "pained" }, dur: 5 },
  { t: B["3.winter"] + 0.42, a: { shrug: 0, expr: "proud" }, dur: 8 },
  { t: B["3.akbar"], a: { nod: -0.18 } },
  { t: E_W1 - 0.04, a: { mode: "stand", nod: 0 }, dur: 5 },
  // "a thousand gold coins": the open hand presents the casket
  { t: B["3.thousand"], a: { pose: "out", side: -1, turn: -0.34, expr: "grin", lookAt: CASKET_MOUTH, brow: 0.6 }, dur: 7 },
  { t: B["3.gold"] + 0.4, a: { pose: "hips", turn: 0, expr: "smug", brow: 0, lookAt: CROWD_C }, dur: 8 },
  // "to anyone": the sweep across the crowd
  { t: B["3.anyone"] - 0.2, a: { pose: "sweep", side: -1, k: 0, expr: "confident" }, dur: 5 },
  { t: B["3.anyone"], a: { k: 1, turn: -0.3 }, dur: 12 },
  { t: B["3.anyone"] + 0.5, a: { pose: "hips", k: 0, turn: 0.1, expr: "smug", lookAt: WATER_FRONT, brow: 0.8 }, dur: 9 },
  // "who'll stand in his ice-cold lake": one step down, in profile facing the water at the left, one finger in
  { t: T_STEP + 0.12, a: { expr: "confident", brow: 0.9, lookAt: DIP_P }, dur: 4 },
  { t: T_STOOP - 0.1, a: { mode: "squat", pose: "dip", side: -1, k: 1, reach: { side: -1, at: DIP_REACH }, expr: "neutral", brow: 0.5, nod: 0.2 }, dur: 10 },
  // the YELP: up like a spring, the hand clamped under his arm
  { t: T_YELP, a: { mode: "stand", pose: "tuck", side: -1, k: 0, rate: 3.2, reach: null, nod: 0, expr: "hot_ouch", brow: 1.6 }, dur: 3 },
  { t: T_YELP + 0.42, a: { expr: "pained", brow: 0.2, shiver: 0.5 }, dur: 6 },
  // back up on the landing, front-on again: nursing the finger at his mouth
  { t: T_BACK + 0.14, a: { pose: "bite", side: -1, rate: 2.4, expr: "pained", lookAt: DOWN_STEPS }, dur: 5 },
  { t: B["3.sunrise"] + 0.15, a: { pose: "tuck", side: -1, rate: 1.4, expr: "hmph", shiver: 0.22, brow: -0.3 }, dur: 7 },
  // 4a: he watches the poor man go in: doubt, then surprise
  { t: B["4.poor"], a: { expr: "side_eye", brow: 0.6, turn: 0.28 }, dur: 8 },
  { t: B["4.wades"] + 0.12, a: { expr: "awe", brow: 1.2, shiver: 0.1 }, dur: 8 },
];
const EMP_DUSK_BEATS: Beat[] = [
  { t: B["2.dare"] + 0.05, kind: "nod", amp: 0.7 },
  { t: E_W0 + 0.42, kind: "step", amp: 0.8, dur: 10 },
  { t: B["3.anyone"] + 0.1, kind: "browLift", amp: 0.5 },
  { t: T_STEP, kind: "step", amp: 1, dur: 7 },
  { t: T_STEP + 0.23, kind: "step", amp: 0.8, dur: 7 },
  { t: T_YELP, kind: "jolt", amp: 1.4 },
  { t: T_YELP, kind: "rise", amp: 1 },
  { t: T_YELP + 0.05, kind: "hop", amp: 0.7, dur: 6 },
  { t: T_BACK, kind: "step", amp: 1.1, dur: 7 },
  { t: T_BACK + 0.23, kind: "step", amp: 1.0, dur: 7 },
  { t: B["4.wades"] + 0.1, kind: "doubletake", amp: 0.6 },
];
/** THE PLUME IS HIS MOOD (rcast plumed): at rest 0.55; it bobs with his stride; on the yelp it SHOOTS UP (bolt upright,
 *  quivering) and only slowly settles while he nurses the finger; a question bend as the poor man goes in */
const plumeDusk = (t: number, phase: number, walking: boolean) => {
  let lift = 0.55, sway = walking ? 5 * Math.sin(phase * Math.PI * 4) : 0, bend = 0;
  const x = t - T_YELP;
  if (x > 0) {
    lift += 0.62 * sm(x / 0.07) * Math.exp(-Math.max(0, x - 0.6) / 2.2) + 0.1 * Math.sin(x * Math.PI * 2 * 6) * Math.exp(-x / 0.3);
    sway += 13 * Math.sin(x * Math.PI * 2 * 3.4) * Math.exp(-x / 0.45);
  }
  const s = t - (B["3.anyone"] + 0.05);
  if (s > 0) sway += -9 * Math.sin(s * Math.PI * 2 * 2.6) * Math.exp(-s / 0.35);
  const w = t - (B["4.wades"] + 0.15);
  if (w > 0) bend = 0.4 * sm(w / 0.3);
  return { lift, sway, bend };
};
const emperorDusk = (out: Stage, cam: CamInfo, t: number): Place => {
  const f = empFeet(t), a = track(t, EMP_DUSK, {}, EMP_DUSK_BEATS);
  const pl = plumeDusk(t, f.phase, f.walking);
  const side = !!a.sideView;
  return act(out, cam, t, { who: plumed(R.akbar, pl), p: f.p, a: { ...a, phase: f.phase }, mirror: side, noBlob: f.p[1] < -0.05 });
};

/** the splash point: his fingertip at the touch, dropped onto the water (the card evaluated at T_TOUCH) */
const dipAt = (cam: CamInfo): V3 => { const tp = handWorld(cam, emperorDusk(newStage(), cam, T_TOUCH), -1); return [tp[0], WATER_Y, tp[2]]; };

// =====================================================================================================================
// THE POOR MAN (2-3-4a): at the head of the ghat steps, apart from the crowd; the breath, the shawl, the wade
// =====================================================================================================================
/** where he stands through 2-3: the landing's right side, his shawl's spot at his feet (sets/lake_dress.ts lays the
 *  folded shawl and sandals there) */
const PM0: V3 = U(1.2, 0.012, -16.94);
const PM_BREATH = B["3.sunrise"] - 0.32, PM_SHAWL = B["3.sunrise"] + 0.22, PM_D0 = B["4a"] - 0.32, PM_D1 = S4A.b / 30 + 0.02;
const PM_PATH: V3[] = [PM0, U(1.12, -0.17, -17.64), U(0.98, -0.51, -18.6), U(0.8, -0.85, -19.45), M("lake", "poorWater")];
const PM_DUSK: ActKey[] = [
  { t: 0, a: { expr: "neutral", lookAt: EMP_HEAD } },
  { t: B["2.dare"], a: { lookAt: CASKET, brow: 0.5 } },
  // "winter": he rubs his arms against the cold
  { t: B["3.winter"] - 0.1, a: { pose: "hug", rate: 1.3, shiver: 0.35, expr: "nervous", brow: 0 }, dur: 8 },
  { t: B["3.akbar"] + 0.1, a: { pose: "stand", k: 0, rate: 0, shiver: 0, expr: "awe", lookAt: up(E_PATH[3], 1.75) }, dur: 8 },
  // "a thousand gold coins": wide eyes, then hope
  { t: B["3.thousand"] + 0.05, a: { expr: "relief_open", brow: 1, lookAt: CASKET_MOUTH }, dur: 6 },
  { t: B["3.gold"] + 0.45, a: { expr: "smile", brow: 0.3 } },
  // "anyone": everyone steps back; he does not. He looks at the water and swallows
  { t: B["3.anyone"] + 0.25, a: { expr: "nervous", lookAt: WATER_FRONT, brow: 0.6 }, dur: 6 },
  // the emperor's finger: he watches, then winces with him
  { t: T_STEP + 0.1, a: { lookAt: DIP_P, expr: "awe", brow: 0.4 } },
  { t: T_YELP + 0.05, a: { expr: "shock", brow: 1.4 }, dur: 3 },
  { t: T_YELP + 0.42, a: { expr: "pained", brow: 0.3, shiver: 0.25, lookAt: CASKET_MOUTH }, dur: 6 },
  // "till sunrise": he looks down the steps, sets his jaw, ONE deep breath, the shawl falls
  { t: PM_BREATH - 0.15, a: { expr: "stern", lookAt: DOWN_STEPS, brow: -0.4, shiver: 0 }, dur: 6 },
  { t: PM_SHAWL - 0.06, a: { pose: "dip", side: 1, k: 0.55 }, dur: 5 },
  { t: PM_SHAWL + 0.12, a: { pose: "stand", k: 0 }, dur: 6 },
  // 4a "wades in": down the ghat, arms lifted clear of the water, teeth gritted
  { t: PM_D0, a: { mode: "stroll", pose: "wade", expr: "pained", brow: 0.6 }, dur: 6 },
  { t: PM_D1 - 0.12, a: { mode: "stand", pose: "hug", rate: 2.5, shiver: 1, expr: "pained" }, dur: 6 },
];
const PM_DUSK_BEATS: Beat[] = [
  { t: B["2.dare"] + 0.02, kind: "jolt", amp: 0.4 },
  { t: B["3.anyone"] + 0.45, kind: "nod", amp: 0.8 },
  { t: T_YELP + 0.04, kind: "jolt", amp: 0.7 },
  { t: PM_BREATH, kind: "breath", amp: 1.2, dur: 26 },
  { t: PM_SHAWL, kind: "shrug", amp: 0.6 },
];
const poorDusk = (out: Stage, cam: CamInfo, t: number): Place => {
  const a0 = track(t, PM_DUSK, {}, PM_DUSK_BEATS);
  const w = walker(t, PM_D0, PM_D1, PM_PATH, 0.5);
  const p = t < PM_D0 ? PM0 : w.p;
  // the water climbs him: his shiver and the cold on his face grow with the depth
  const depth = clamp01((WATER_Y - p[1]) / 0.95), shiver = Math.max(a0.shiver ?? 0, 0.85 * depth);
  const a: Act = { ...a0, shiver, ...(t >= PM_D0 && t < PM_D1 ? { phase: w.phase, k: w.phase } : {}) };
  const who = t < PM_SHAWL ? R.poorMan : poorManIn("water");
  if (p[1] < WATER_Y + 0.25) return wader(out, cam, t, chilled(who, 0.2 * depth), p, { a: { ...a, sideView: false }, shiver: 0.2 + 0.6 * depth });
  return act(out, cam, t, { who, p, a, noBlob: p[1] < -0.05 });
};

// =====================================================================================================================
// THE COURT, THE CROWD, THE BEARERS, BIRBAL (BANK)
// =====================================================================================================================
const STEP_BACK = B["3.anyone"] + 0.08;
/** the townsfolk at dusk: their clump (MARKS.crowd1..6) a little nearer the frame's middle and the lens, so the step
 *  back on "anyone" reads inside the BANK master (at their marks most of them stand beyond its left edge) */
const crowdAt = (i: number): V3 => { const m = M("lake", `crowd${i + 1}`); return [m[0] - 0.15, 0, m[2]]; };
const CROWD_EX = ["nervous", "awe", "neutral", "smile", "awe", "nervous"] as const;
/** the six townsfolk: chatter, the gold, one step back together on "anyone", the yelp */
const crowdDusk = (out: Stage, cam: CamInfo, t: number) => {
  for (let i = 0; i < 6; i++) {
    const m = crowdAt(i), back: V3 = [m[0], 0, m[2] + 0.42], d = 0.03 * ((i * 7) % 4);
    const st = stepTo(m, back, t, STEP_BACK + d, 9);
    const a = track(t, [
      { t: 0, a: { expr: CROWD_EX[i], lookAt: i % 3 === 0 ? up(M("lake", `crowd${((i + 1) % 6) + 1}`), 1.5) : EMP_HEAD, talk: i % 3 === 0 ? "mime" : false } },
      { t: B["2.dare"] + d, a: { lookAt: CASKET, talk: false, expr: "awe" } },
      { t: B["3.winter"] + d, a: { pose: "hug", rate: 1.1, shiver: 0.3 }, dur: 8 },
      { t: B["3.akbar"] + d, a: { pose: "stand", rate: 0, shiver: 0, lookAt: up(E_PATH[2], 1.7), expr: i % 2 ? "awe" : "neutral" }, dur: 8 },
      { t: B["3.thousand"] + d, a: { lookAt: CASKET_MOUTH, expr: i % 2 ? "relief_open" : "awe", brow: 1, lean: -4 }, dur: 8 },
      { t: B["3.anyone"] - 0.05 + d, a: { lookAt: WATER_FRONT, expr: "nervous", brow: 0.4, lean: 0 }, dur: 5 },
      { t: STEP_BACK + d, a: { mode: "stroll" }, dur: 3 },
      { t: STEP_BACK + d + 0.32, a: { mode: "stand" }, dur: 4 },
      { t: T_YELP + d, a: { expr: "shock", lookAt: up(E_DIP, 0.8), brow: 1.2 }, dur: 3 },
      { t: T_YELP + 0.5 + d, a: { expr: i % 2 ? "nervous" : "pained", brow: 0.3, talk: i % 2 ? "mime" : false }, dur: 6 },
      { t: PM_BREATH + d, a: { lookAt: up(PM0, 1.5), expr: "awe", talk: false } },
      { t: PM_D0 + 0.3 + d, a: { lookAt: DOWN_STEPS, expr: i % 2 ? "shock" : "nervous", brow: 0.9 } },
    ], {}, [{ t: STEP_BACK + d, kind: "step", amp: -1 }, { t: T_YELP + d, kind: "jolt", amp: 0.5 }]);
    const murmur = !a.talk && talking(t, 100 + i, 0.3) && Math.abs(t - STEP_BACK) > 0.4;
    act(out, cam, t, { who: crowd(i, "town"), p: t < STEP_BACK + d - LEAD ? m : st.p, a: { ...addAct(a, chatter(t, 100 + i, 0.8)), ...(st.u > 0 && st.u < 1 ? { phase: st.phase } : {}), ...(murmur ? { talk: "mime" as const, talkK: 1 } : {}) }, idle: "extra" });
  }
};
/** the three courtiers (they STAND): the gold in their faces, a wince at the yelp, doubt as the poor man goes in */
const COURT_LEAN = [5, 0, -5];
const courtDusk = (out: Stage, cam: CamInfo, t: number) => {
  for (let i = 0; i < 3; i++) {
    const d = 0.04 * i;
    const a = track(t, [
      { t: 0, a: { pose: "waist", expr: i === 1 ? "smug" : "neutral", lookAt: EMP_HEAD } },
      { t: B["2.dare"] + d, a: { lookAt: CASKET, expr: "smug" } },
      { t: B["3.winter"] + d, a: { shrug: 0.4 }, dur: 6 },
      { t: B["3.winter"] + 0.5 + d, a: { shrug: 0, lookAt: up(E_PATH[3], 1.75) }, dur: 8 },
      { t: B["3.thousand"] + d, a: { lookAt: CASKET_MOUTH, expr: i === 1 ? "lick" : "awe", lean: COURT_LEAN[i], nod: 0.25, brow: 1 }, dur: 8 },
      { t: B["3.gold"] + 0.5 + d, a: { expr: "smug", lean: 0, nod: 0, brow: 0 }, dur: 10 },
      { t: B["3.anyone"] + 0.1 + d, a: { lookAt: CROWD_C, expr: "smug" } },
      { t: T_YELP + d, a: { expr: "doubletake", lookAt: up(E_DIP, 0.8), brow: 1.2 }, dur: 3 },
      { t: T_YELP + 0.45 + d, a: { expr: "nervous", brow: 0.4 }, dur: 6 },
      { t: PM_BREATH + d, a: { lookAt: up(PM0, 1.5), expr: "side_eye", brow: 0.5 } },
      { t: PM_D0 + 0.25 + d, a: { expr: i === 0 ? "scoff" : "smug", lookAt: DOWN_STEPS } },
    ], {}, [{ t: T_YELP + d, kind: "jolt", amp: 0.6 }, ...(i === 1 ? [{ t: C2_STEP, kind: "step" as const, amp: -0.8 }] : [])]);
    const m = M("lake", `courtier${i + 1}`);
    // shot 2: the middle courtier stands half a step aside (right behind the casket the sling's ropes would cross his
    // face) and steps into his place once the casket is down
    const p = i === 1 ? stepTo([m[0] - 0.26, 0, m[2] + 0.16], m, t, C2_STEP, 10).p : m;
    act(out, cam, t, { who: courtier(i), p, a: { ...addAct(a, chatter(t, 20 + i, 0.5)), ...(!a.talk && talking(t, 20 + i, 0.25) ? { talk: "mime" as const, talkK: 1 } : {}) } });
  }
};
const C2_STEP = B["3"] - 0.1;
/** the two bearers: the casket on the pole (2), the pole laid on the sand. Then they keep the casket, one at each side
 *  of the stand (a short eased step each); bearer 1 lifts the lid on "thousand" */
/** the pole's two ends (screen left = +x in BANK), the bearers just in front of it */
const B_CARRY: V3[] = [[POLE_X + 0.95, 0, CASKET[2] - 0.42], [POLE_X - 0.95, 0, CASKET[2] - 0.22]];
const B_KEEP: V3[] = [U(-1.62, 0, -16.1), U(-0.3, 0, -15.55)];
const bearersDusk = (out: Stage, cam: CamInfo, t: number) => {
  for (let i = 0; i < 2; i++) {
    const m = M("lake", `bearer${i + 1}`), c = B_CARRY[i];
    // after laying the pole down: each takes a short eased walk to his side of the stand
    const go0 = PL_UP + 0.42 + 0.12 * i, go1 = go0 + 0.6;
    const w = walker(t, go0, go1, [c, B_KEEP[i]], 0.3);
    void m;
    const p = t < go0 ? c : w.p;
    // bearer 1 lifts the lid: his hand on its front edge as it opens
    const lidHand: V3 = [CASKET[0] + 0.22, CASKET[1] + 0.12 + 0.18 * lid3(t), CASKET[2] - 0.12];
    const lidKeys: ActKey[] = i === 0 ? [
      { t: B["3.thousand"] - 0.25, a: { pose: "out", side: 1, reach: { side: 1, at: lidHand }, lookAt: CASKET_MOUTH, expr: "awe", pant: 0 }, dur: 6 },
      { t: B["3.gold"] + 0.3, a: { pose: "waist", reach: null, expr: "neutral" }, dur: 8 },
    ] : [{ t: B["3.thousand"], a: { lookAt: CASKET_MOUTH, expr: "awe", pant: 0 } }];
    const a = track(t, [
      // the pole held up overhead in both hands, straining
      { t: 0, a: { pose: "armsup", k: 1, expr: "pained", lookAt: CASKET_BASE, pant: 0.4, shrug: 0.3 } },
      { t: CK_TOUCH, a: { k: 0.9, expr: "relief", pant: 0.8, shrug: 0 }, dur: 5 },
      // the bare pole comes down to the chest, they stoop with it to the knee and lay it down, then straighten
      { t: PL_LOW0, a: { pose: "dip", side: i ? -1 : 1, k: 0, shrug: 0 }, dur: 13 },
      { t: PL_BEND, a: { k: 1, expr: "pained" }, dur: 12 },
      { t: PL_UP, a: { k: 0, expr: "relief_open" }, dur: 13 },
      { t: PL_UP + 0.45, a: { pose: "waist", lookAt: EMP_HEAD }, dur: 8 },
      { t: go0, a: { mode: "stroll" }, dur: 3 },
      { t: go1 - 0.08, a: { mode: "stand", pose: "waist", pant: 0.35, expr: "neutral" }, dur: 6 },
      ...lidKeys,
      // "anyone": they step back with the crowd
      { t: B["3.anyone"] - 0.05, a: { lookAt: WATER_FRONT, expr: "nervous", pant: 0 }, dur: 5 },
      { t: STEP_BACK + 0.06, a: { mode: "stroll" }, dur: 3 },
      { t: STEP_BACK + 0.38, a: { mode: "stand" }, dur: 4 },
      { t: T_YELP + 0.05 * i, a: { expr: "shock", lookAt: up(E_DIP, 0.8) }, dur: 3 },
      { t: T_YELP + 0.5, a: { expr: "neutral", lookAt: up(PM0, 1.5) }, dur: 8 },
    ], {}, [{ t: CK_TOUCH, kind: "sag", amp: 0.8, dur: 14 }, { t: STEP_BACK + 0.06, kind: "step", amp: -1 }, { t: T_YELP + 0.05 * i, kind: "jolt", amp: 0.5 }]);
    const reach = a.reach && i === 0 ? { ...a.reach, at: lidHand } : a.reach;
    const sb = stepTo(p, [p[0], 0, p[2] + 0.4], t, STEP_BACK + 0.06, 9);
    const pp = t < STEP_BACK + 0.06 - LEAD ? p : sb.p;
    act(out, cam, t, { who: crowd(i, "bearer"), p: pp, a: { ...addAct(a, chatter(t, 50 + i, 0.6)), reach, ...(w.moving ? { phase: w.phase } : sb.u > 0 && sb.u < 1 ? { phase: sb.phase } : {}) }, idle: i === 0 ? "hero" : "extra" });
  }
};
/** Birbal at the frame's edge: arms folded, he watches everything, says nothing */
const birbalDusk = (out: Stage, cam: CamInfo, t: number) => {
  const a = track(t, [
    { t: 0, a: { pose: "fold", expr: "neutral", lookAt: EMP_HEAD } },
    { t: B["2.dare"], a: { lookAt: CASKET } },
    { t: B["3.akbar"], a: { lookAt: up(E_PATH[3], 1.75), tilt: 3 } },
    { t: B["3.thousand"] + 0.1, a: { lookAt: CASKET_MOUTH, brow: 0.5, expr: "serene" } },
    { t: B["3.anyone"] + 0.1, a: { lookAt: CROWD_C, brow: 0, tilt: 0 } },
    { t: T_STEP + 0.2, a: { lookAt: DIP_P, expr: "neutral" } },
    { t: T_YELP + 0.12, a: { expr: "smile_closed", tilt: -3 }, dur: 8 },
    { t: T_YELP + 0.9, a: { expr: "neutral", tilt: 0, lookAt: up(PM0, 1.5) }, dur: 10 },
    { t: PM_D0 + 0.2, a: { lookAt: DOWN_STEPS, brow: 0.6, tilt: 4, expr: "serene" }, dur: 10 },
  ], {}, [{ t: B["4.wades"] + 0.2, kind: "browLift", amp: 0.4 }]);
  act(out, cam, t, { who: R.birbal, p: M("lake", "birbalWatch"), a });
};

const dusk = (out: Stage, cam: CamInfo, t: number) => {
  // the casket: on its pole (2) until it lands, then on the stand; the lid lifts on "thousand" and stays open
  if (t < CK_TOUCH) poleCard(out, cam, t, true);
  else { casketCard(out, cam, lid3(t)); poleCard(out, cam, t, false); }
  FX.coins(out, cam, CASKET_MOUTH, t, "3");
  softDust(out, cam, [CASKET[0], STAND_TOP + 0.02, CASKET[2] - 0.22], 0.5, t, CK_TOUCH, { seed: 4, dur: 0.7, n: 5, k: 0.8 });
  softDust(out, cam, [POLE_X, 0.02, PL_Z - 0.08], 1.1, t, PL_DROP - 0.02, { seed: 8, dur: 0.9, n: 7 });
  bearersDusk(out, cam, t);
  courtDusk(out, cam, t);
  crowdDusk(out, cam, t);
  birbalDusk(out, cam, t);
  emperorDusk(out, cam, t);
  if (t > T_TOUCH - 0.05 && t < T_TOUCH + 1.4) dipSplash(out, cam, dipAt(cam), t, T_TOUCH, { size: 1 });
  poorDusk(out, cam, t);
};

// =====================================================================================================================
// NIGHT (4b midnight, 4c first light, 5): the man in the lake, the guards at the bonfire
// =====================================================================================================================
const LAMP = PT("lake", "lampWindow"), FIRE = PT("lake", "bonfire");
const T4C = S4C.a / 30, T5 = S5.a / 30;
const MAN_NIGHT: ActKey[] = [
  { t: 0, a: { sideView: true, sideArm: "tuck", rate: 2.6, shiver: 1, expr: "pained", lookAt: LAMP } },
  // 4c, first light: worn out, the shiver tired; "blue": his eyes droop; "still standing": he straightens
  { t: T4C, a: { shiver: 0.7, expr: "pained", nod: 0.05 } },
  { t: B["4.blue"], a: { expr: "sad", nod: 0.18, brow: -0.3 }, dur: 10 },
  { t: B["4.standing"] - 0.05, a: { expr: "stern", nod: -0.1, brow: 0.2, shiver: 0.6 }, dur: 8 },
  // 5: "staring at one tiny lamp": the chin lifts toward it; a small smile; the chattering stops
  { t: B["5"], a: { expr: "pained", shiver: 0.75, nod: 0 }, dur: 6 },
  { t: B["5.staring"], a: { nod: -0.28, expr: "nervous", brow: 0.4, shiver: 0.55 }, dur: 12 },
  { t: B["5.tiny"], a: { expr: "smile", nod: -0.36, brow: 0.6, shiver: 0.28 }, dur: 10 },
  { t: B["5.far-off"], a: { expr: "smile_closed", tilt: 3 }, dur: 10 },
  { t: B["5.window"] - 0.1, a: { expr: "smile", tilt: 0 }, dur: 8 },
];
const MAN_NIGHT_BEATS: Beat[] = [
  // the gusts of a hard shiver: every second at midnight, more tired at first light, rarer once he smiles
  ...shudders(S4B.a / 30 - 0.1, B["4.shivering"] - 0.3, 0.9, 3, 0.7),
  { t: B["4.shivering"] - 0.05, kind: "jolt", amp: 1.1 },
  ...shudders(B["4.shivering"] + 0.6, B["4.standing"] - 0.3, 1.25, 5, 0.55),
  ...shudders(B["5"], B["5.tiny"] - 0.2, 1.1, 7, 0.6),
  ...shudders(B["5.tiny"] + 0.6, S5.b / 30 + 0.3, 2.0, 9, 0.35),
  { t: B["4.standing"] - 0.1, kind: "breath", amp: 0.8, dur: 24 },
  { t: B["5.lamp"], kind: "browLift", amp: 0.5 },
  { t: B["5.window"] - 0.2, kind: "breath", amp: 0.9, dur: 30 },
];
/** the guards. 4b (midnight): squatting at the fire, toasting their hands, blissful, chatting. 4c and 5 (first light):
 *  their poses are keyed to the LAYER, not to the clock, so nobody changes pose inside the 18 f time dissolve (the 4b
 *  layer squats to its last frame, the 4c layer shows the new poses from its first): one sits cross-legged toasting
 *  slowly, one dozes on his heels, one squats and yawns. "How?": the dozer wakes with a start and stays down. Low and
 *  quiet, so shot 5's push favours the man and the lamp. */
const GUARD_KEYS = (i: number, label: string): ActKey[] => {
  if (label === "4b") return [
    { t: 0, a: i === 1 ? { mode: "squat", pose: "toast_side", side: -1, rate: 1.0, expr: "relief", lookAt: FIRE } : { mode: "squat", pose: "toast", rate: i ? 1.2 : 0.9, expr: i ? "grin" : "smile_closed", lookAt: FIRE } },
    { t: B["4.shivering"] + 0.1 * i, a: i === 1 ? { lookAt: up(M("lake", "poorWaterNight"), 2.6), expr: "side_eye" } : {}, dur: 6 },
    { t: B["4.shivering"] + 0.8, a: { lookAt: FIRE, expr: i === 1 ? "relief" : i ? "grin" : "smile_closed" }, dur: 6 },
  ];
  if (i === 0) return [{ t: 0, a: { mode: "cross", pose: "toast", rate: 0.45, expr: "smile_closed", lookAt: FIRE } }];
  if (i === 1) return [
    { t: 0, a: { mode: "squat", pose: "toast_side", side: -1, rate: 0.1, expr: "serene", nod: 0.42, lookAt: FIRE } },
    { t: B["5"] - 0.02, a: { expr: "doubletake", nod: 0, brow: 1.2 }, dur: 3 },
    { t: B["5"] + 0.35, a: { rate: 0.45, expr: "relief", brow: 0 }, dur: 8 },
  ];
  return [
    { t: 0, a: { mode: "squat", pose: "toast", rate: 0.55, expr: "grin", lookAt: FIRE } },
    { t: B["4.blue"] - 0.2, a: { expr: "relief_open", nod: -0.12 }, dur: 8 },
    { t: B["4.blue"] + 0.55, a: { expr: "smile_closed", nod: 0 }, dur: 10 },
  ];
};
const GUARD_BEATS = (i: number, label: string): Beat[] => label !== "4b" && i === 1 ? [{ t: B["5"] - 0.02, kind: "jolt", amp: 0.8 }] : [];
const night = (out: Stage, cam: CamInfo, t: number, label: string) => {
  // midnight: chilled; at first light (the whole 4c layer, through the dissolve): blue
  const a = track(t, MAN_NIGHT, {}, MAN_NIGHT_BEATS), who = label === "4b" ? chilled(poorManIn("water"), 0.25) : frozen(poorManIn("water"), 0.95);
  const man = wader(out, cam, t, who, M("lake", "poorWaterNight"), { s: POOR_NIGHT_SCALE, a, shiver: Math.min(1, (a.shiver ?? 0.6) * 0.9 + 0.1) });
  // the guards rock and chat by the fire at midnight; at first light they are quiet (the dozer only nods)
  const quiet = label !== "4b";
  for (let i = 0; i < 3; i++) {
    const g = track(t, GUARD_KEYS(i, label), {}, GUARD_BEATS(i, label)), dozing = quiet && i === 1 && t < B["5"];
    const life = dozing ? { lean: 1.2 * Math.sin(t * 1.3), nod: 0.07 * Math.sin(t * 2.1) } : chatter(t, 60 + i, quiet ? 0.4 : 1);
    act(out, cam, t, { who: lakeGuard(i), p: M("lake", `fireside${i + 1}`), a: { ...addAct(g, life), ...(!quiet && talking(t, 60 + i, 0.4) ? { talk: "mime" as const, talkK: 1 } : {}) } });
  }
  FX.breathAll(out, cam, t, { skip: (pl) => pl === man, size: quiet ? 0.26 : 0.3 });
  FX.breathOf(out, cam, man, t, { period: label === "5" ? 2.8 : 1.9, size: 0.34 });
};

// =====================================================================================================================
// SHOT 6: SUNRISE. "And the court pounces. Aha! That lamp kept you warm. No gold."
// =====================================================================================================================
/** the poor man, dripping, a step from the casket: his hand reaches to its open mouth */
const PM6: V3 = U(-0.55, 0, -16.4);
const HAND6: V3 = [CASKET[0] - 0.05, CASKET[1] + 0.14, CASKET[2] - 0.08];
const T_FLICK = FX.T.shut6 - 0.2;
const poor6 = (out: Stage, cam: CamInfo, t: number) => {
  const a = track(t, [
    { t: 0, a: { pose: "out", side: -1, reach: { side: -1, at: HAND6, amt: 0.95 }, expr: "smile", brow: 0.6, lookAt: CASKET_MOUTH, shiver: 0.45 } },
    { t: B["6.pounces"], a: { lookAt: up(C6[0], 1.6), expr: "nervous", brow: 0.3 }, dur: 6 },
    { t: B["6.aha"], a: { expr: "shock", brow: 1.2 }, dur: 3 },
    { t: B["6.lamp"] - 0.1, a: { lookAt: "cam", lookY: -0.35, expr: "nervous", brow: 0.5 }, dur: 6 },
    { t: B["6.warm"] - 0.05, a: { lookAt: CASKET_MOUTH, lookY: 0, expr: "relief_open", brow: 0.9 }, dur: 6 },
    // "No gold": the lid drops an inch from his hand. Hope, then the drop
    { t: FX.T.shut6 + 0.02, a: { expr: "shock", brow: 1.5 }, dur: 2 },
    { t: FX.T.shut6 + 0.22, a: { expr: "sad", brow: -0.2, reach: null, pose: "stand", shiver: 0.35 }, dur: 9 },
  ], {}, [{ t: B["6.aha"] + 0.02, kind: "jolt", amp: 0.6 }, { t: FX.T.shut6 + 0.03, kind: "jolt", amp: 0.9 }, { t: FX.T.shut6 + 0.3, kind: "slump", amp: 1, dur: 60 }]);
  const pl = act(out, cam, t, { who: chilled(poorManIn("water"), 0.4), p: PM6, a });
  drips(out, cam, [handWorld(cam, pl, -1), handWorld(cam, pl, 1), cardPoint(cam, pl, 250, 840), cardPoint(cam, pl, 350, 850)], t, { per: 0.6, fall: 0.5 });
};
/** at sunrise the three courtiers crowd in at the emperor's right shoulder (left of the casket they would stand behind
 *  the poor man and hide), stacked in depth so the three pointing arms fan out in unison without crossing a face: the
 *  tiny one in front, the tall one behind him, the round one up on the platform behind the emperor's right. Pointing
 *  arms [side, k]: up and out, across the lake, toward and past the lens (a finger raised steeper than ~45 deg passes
 *  behind the big bean head and vanishes). */
const C6: V3[] = [U(1.1, 0, -15.42), U(1.47, E0[1], -14.2), U(0.92, 0, -15.95)];
const POINT6: [1 | -1, number][] = [[1, -0.07], [1, -0.15], [1, -0.08]];
const court6 = (out: Stage, cam: CamInfo, t: number) => {
  for (let i = 0; i < 3; i++) {
    const d = 0.05 * i, m = C6[i], [ps, pk] = POINT6[i];
    const a = track(t, [
      { t: 0, a: { pose: "waist", expr: "smug", lookAt: up(PM6, 1.4) } },
      // "the court pounces": they lean in toward the man
      { t: B["6.pounces"] + d, a: { lean: -6, expr: "evil_grin", brow: 0.6 }, dur: 8 },
      // "Aha!": all three point across the lake: up and out, toward and past the lens
      { t: B["6.aha"] + d * 0.4, a: { pose: "aim", side: ps, k: pk, lean: 6 * ps, expr: "evil_grin", lookAt: "cam", lookY: -0.4, talk: "mime", brow: 1 }, dur: 5 },
      { t: B["6.warm"] + 0.15, a: { talk: false, lookAt: up(E0, 1.8), lookY: 0, expr: "smug" }, dur: 6 },
      // "No gold": arms folded, satisfied; the round one titters
      { t: FX.T.shut6 + 0.12 + d, a: i === 1 ? { pose: "titter", side: 1, expr: "laugh", lean: 0, k: 0, rate: 3 } : { pose: "fold", expr: "smug", lean: 0, k: 0 }, dur: 7 },
    ], {}, [{ t: B["6.aha"] + d * 0.4, kind: "jolt", amp: 0.5 }]);
    act(out, cam, t, { who: courtier(i), p: m, a: addAct(a, chatter(t, 20 + i, 0.5)) });
  }
};
const emperor6 = (out: Stage, cam: CamInfo, t: number) => {
  const a = track(t, [
    { t: 0, a: { pose: "hips", expr: "stern", lookAt: up(PM6, 1.4) } },
    { t: B["6.pounces"], a: { turn: 0.25, lookAt: up(C6[0], 1.6), expr: "neutral" }, dur: 8 },
    // "Aha!": he follows their fingers across the lake
    { t: B["6.aha"] + 0.1, a: { expr: "side_eye", lookAt: "cam", lookY: -0.3, turn: 0, brow: 0.5 }, dur: 8 },
    // "That lamp kept you warm": chin in hand, considering; a nod on "warm"
    { t: B["6.lamp"], a: { pose: "chin", side: 1, rate: 2.2, expr: "deadpan", lookY: 0, lookAt: up(PM6, 1.4), brow: 0.2 }, dur: 8 },
    { t: B["6.warm"] + 0.05, a: { expr: "stern", rate: 0, brow: -0.2 }, dur: 6 },
    // ... and flicks two fingers: the lid drops
    { t: T_FLICK - 0.12, a: { pose: "flick", side: 1, k: 0, rate: 0 }, dur: 4 },
    { t: T_FLICK, a: { k: 1 }, dur: 5 },
    { t: FX.T.shut6 + 0.5, a: { pose: "hips", k: 0, expr: "stern", lookAt: up(PM6, 1.4) }, dur: 10 },
  ], {}, [{ t: B["6.aha"] + 0.08, kind: "browLift", amp: 0.7 }, { t: B["6.warm"], kind: "nod", amp: 1.1 }, { t: T_FLICK + 0.05, kind: "nod", amp: 0.5 }]);
  // the plume: a question bend while he considers; upright and decided on the flick
  const cons = sm((t - (B["6.aha"] + 0.2)) / 0.3) * (1 - sm((t - T_FLICK) / 0.12)), dec = sm((t - T_FLICK) / 0.1), x = t - T_FLICK;
  const pl = { bend: 0.45 * cons, lift: 0.55 + 0.25 * dec, sway: x > 0 ? 8 * Math.sin(x * Math.PI * 2 * 4) * Math.exp(-x / 0.25) : 0 };
  act(out, cam, t, { who: plumed(R.akbar, pl), p: E0, a });
};
const crowd6 = (out: Stage, cam: CamInfo, t: number) => {
  for (let i = 0; i < 6; i++) {
    const d = 0.04 * ((i * 5) % 3);
    const a = track(t, [
      { t: 0, a: { expr: i % 2 ? "awe" : "neutral", lookAt: up(PM6, 1.4) } },
      { t: B["6.aha"] + d, a: { lookAt: "cam", lookY: -0.3, expr: "awe" }, dur: 6 },
      { t: B["6.warm"] + d, a: { lookAt: up(E0, 1.8), lookY: 0, expr: "nervous" }, dur: 6 },
      { t: FX.T.shut6 + d, a: { expr: i % 2 ? "shock" : "sad", lookAt: up(PM6, 1.4) }, dur: 4 },
    ], {}, [{ t: FX.T.shut6 + 0.3 + d, kind: "headShake", amp: i % 2 ? 0.7 : 0 }]);
    act(out, cam, t, { who: crowd(i, "town"), p: M("lake", `crowd${i + 1}`), a: { ...addAct(a, chatter(t, 100 + i, 0.8)), ...(talking(t, 100 + i, 0.3) ? { talk: "mime" as const, talkK: 1 } : {}) }, idle: "extra" });
  }
  for (let i = 0; i < 2; i++) act(out, cam, t, { who: crowd(i, "bearer"), p: M("lake", `bearer${i + 1}`), a: track(t, [{ t: 0, a: { pose: "waist", expr: "neutral", lookAt: up(PM6, 1.4) } }, { t: FX.T.shut6, a: { expr: "sad" }, dur: 6 }], {}, [{ t: FX.T.shut6 + 0.02, kind: "jolt", amp: 0.5 }]), idle: "extra" });
};
const birbal6 = (out: Stage, cam: CamInfo, t: number) => {
  const a = track(t, [
    { t: 0, a: { pose: "fold", expr: "neutral", lookAt: up(PM6, 1.4) } },
    { t: B["6.aha"] + 0.1, a: { lookAt: up(C6[1], 1.6), brow: 0.3 } },
    { t: B["6.lamp"] + 0.2, a: { lookAt: up(E0, 1.8), brow: 0 } },
    // "No gold": he narrows his eyes
    { t: FX.T.shut6 + 0.08, a: { expr: "deadpan", brow: -1.3, tilt: -3, nod: 0.08, lookAt: up(E0, 1.8) }, dur: 10 },
  ]);
  act(out, cam, t, { who: R.birbal, p: M("lake", "birbalWatch"), a });
};
const sunrise = (out: Stage, cam: CamInfo, t: number) => {
  casketCard(out, cam, lid6(t));
  FX.coins(out, cam, CASKET_MOUTH, t, "6");
  crowd6(out, cam, t);
  court6(out, cam, t);
  birbal6(out, cam, t);
  emperor6(out, cam, t);
  poor6(out, cam, t);
};

// =====================================================================================================================
export const stage = (shot: ShotDef, t: number, _f: number, cam: CamInfo, out: Stage) => {
  if (shot.master === "NIGHT") { night(out, cam, t, shot.label); return; }
  if (shot.label === "6") sunrise(out, cam, t);
  else dusk(out, cam, t);
  // everyone outdoors breathes (last: it sees every character placed)
  FX.breathAll(out, cam, t);
};
// (re-exported for the review tools)
/** the named times of the lake staging (seconds), for SOUND (picture_sync) and review tools: CK_TOUCH the casket lands
 *  on its stand, PL_DROP the bare pole touches the sand, T_TOUCH the emperor's finger meets the water, T_YELP the yelp,
 *  LID_SHUT the lid's clack in shot 6 (shut6 + 3 f: the lid closes over 3 frames), T_FLICK the emperor's two fingers */
export const LAKE_T = { PUSH_START, CK_TOUCH, PL_DROP, T_STEP, T_STOOP, T_TOUCH, T_YELP, T_BACK, PM_BREATH, PM_SHAWL, PM_D0, PM_D1, STEP_BACK, T_FLICK, LID_SHUT: FX.T.shut6 + 3 / 30 };
void uOf; void aimK; void (null as unknown as Char);
