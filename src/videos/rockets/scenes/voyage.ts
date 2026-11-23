// SEQ VOYAGE (owner SCENE-C): shots 14a, 14b, 15 (lines 16-17), on the calm camera grammar (BRIEF §2, ref_Mz72).
//  14a "Nineteen years later, the British take Mysore's capital,"  SERINGAPATAM 1799 in golden light: across the Kaveri
//      the island fort (gopuram, twin minarets, the 1606 Union flag on the bastion by the breach); on the north bank a
//      Company artilleryman shuts the broad-arrow pine crate of iron rocket cases (the set drops the lid on "later",
//      SERINGA_CUE) and nails it shut, a blow on each stressed word; a Madras sepoy on guard watches, flinching at the
//      blows. A slow push in through the crossfade. Neutral, workmanlike: no gloating, no deaths (FACTCHECK §11).
//  14b HARD CUT 3 "and some of those rockets end up in England."  the Madras roads: the crate rises out of the masula
//      boat on the main-yard whip (the boatmen steady the boat in the swell) against the East Indiaman's side, her red
//      ensign with the Union canton at the stern, standing OUT to sea, the Coromandel shore and Fort St George astern.
//      ONE near-hold riding the ship and the swell (shotkit ride: the pure swellAt sampler; roll only from the swell).
//  15  "An inventor named William Congreve builds bigger iron ones, and names them after himself."  WOOLWICH, the Royal
//      Laboratory: Congreve (buff greatcoat, tan topper) lifts the captured Mysore case out of its open velvet-lined box
//      on "inventor" and holds it like a jewel (awe), looks up proud on his name; on "bigger" he pats his own giant war rocket (iron case, conical head, long stick:
//      Congreve's design); on "names them after himself" the painter stencils CONGREVE ROCKETS on a crate in front of
//      him while he poses for his portrait (the easel's canvas of rockets streaking behind). Balanced credit: he built
//      bigger and named them after himself, never "stole" (FACTCHECK §7, §11): the stencil goes on a crate of HIS
//      rockets, not on the 1799 crate.
// Timing: every key is a word onset (BEATS / atIn) minus the 2 f reaction lead; the named constants below (seconds)
// are what the sound pass reads.
import type { Key, Dof, Kick } from "../camkit";
import { act, PT, special } from "./kit";
import { track } from "./anim";
import type { Beat } from "./anim";
import { R, crowd } from "../rcast";
import { BEATS, shotById } from "../shots";
import type { ShotDef } from "../shots";
import type { Stage, CamInfo } from "../cast";
import { LEAD } from "../cast";
import { FPS, atIn } from "../timing";
import type { V3, View } from "../sets/types";
import { SET as SEA, ROADS_VIEWS } from "../sets/sea";
import { SERINGA_CUE } from "../sets/seringa";
import { WOOLWICH_CUE } from "../sets/woolwich";
import { onShip } from "../sea/seaworld";
import { push, hold, ride, move, HOLD, ZOOM } from "./shotkit";
import { beatK, between, boatSeat, CRATE_CARD, drawStencilCrate, crateBrush, CONGREVE_CARD, drawCongreveRocket } from "./scenec_kit";
import { q } from "../cast";
import { motes } from "../coins";

const S14 = shotById(14), S145 = shotById(14.5), S15 = shotById(15);
const B = BEATS;
const f = (s: number) => Math.round(s * FPS);

// ======================================================================================================
// 14a: Seringapatam
// ======================================================================================================
/** the hammer blows (story s): the first after the lid has dropped, then the stressed words of "the British take
 *  Mysore's capital" (each lands 2 f before its word) */
export const VOYAGE_T = {
  lid: SERINGA_CUE.lid,
  hammer: [SERINGA_CUE.lid + 0.32, B["14.later"] + 0.62, atIn(16, "British") - LEAD, B["14.take"] - LEAD, atIn(16, "Mysore's") - LEAD, B["14.capital"] - LEAD],
  /** 14b: the crate clears the boat on the whip (the set hoists it; the lens holds), "England" */
  pull: B["14b"] + 0.15, england: B["14.england"],
  /** 15: the Mysore case lifted out of its velvet box ("inventor"), his name, his own big rocket, the stencil, the pose */
  lift: atIn(17, "inventor") + 0.1, name: B["15.congreve"], bigger: B["15.bigger"], stencil0: atIn(17, "and") - LEAD, stencil1: atIn(17, "after"), himself: B["15.himself"],
};
const CRATE = PT("seringa", "crate", [0.2, 0, 7.6]);
/** the crate's lid edge (where the nails go: the front edge, toward the lens) */
const LID: V3 = [CRATE[0] + 0.05, 0.72, CRATE[2] + 0.36];
/** the artilleryman stands behind the crate (he nails the lid in front of him), the sepoy beside it on the right */
const GUNNER: V3 = [CRATE[0] + 0.08, 0, CRATE[2] - 0.72];
const SEPOY: V3 = [CRATE[0] + 1.02, 0, CRATE[2] + 0.3];
/** 14a framing: the crate low in the frame with the two soldiers, and across the river the fort, the gopuram (left),
 *  the minarets and the Union flag on the bastion (right) in golden backlight; a slow push in from before the dissolve */
const V14A: View = { pos: [CRATE[0] + 0.5, 1.55, CRATE[2] + 5.6], look: [CRATE[0] + 0.62, 1.3, CRATE[2] - 0.3], fov: 50 };

const stage14 = (t: number, cam: CamInfo, out: Stage) => {
  const T = VOYAGE_T, hit = T.hammer;
  // the artilleryman: watches the lid come down, then nails it shut (a blow per stressed word), satisfied at the end
  const ham = beatK(t, hit, 0.32);
  const gun = track(t, [
    { t: 0, a: { pose: "hammer", hold: "hammer", k: 0.05, expr: "neutral", lookAt: LID, side: 1 } },
    { t: T.lid - 0.25, a: { expr: "stern", brow: -0.6 }, dur: 6 },
    { t: T.lid + 0.05, a: { expr: "smile_closed", brow: 0 }, dur: 5 },
    { t: hit[1] - 0.1, a: { expr: "stern", brow: -0.8 }, dur: 6 },
    { t: B["14.capital"] - 0.05, a: { expr: "smile", brow: 0.4, lookAt: "cam" }, dur: 7 },
  ], {}, [
    { t: T.lid + 0.15, kind: "jolt", amp: 0.5 },
    ...hit.map((h, i): Beat => ({ t: h + 0.03 + LEAD, kind: "squash", amp: i === hit.length - 1 ? 0.9 : 0.55 })),
    { t: B["14.capital"] + 0.2, kind: "nod", amp: 0.7 },
  ]);
  act(out, cam, t, { who: crowd(0, "gunner"), p: GUNNER, a: { ...gun, k: t < hit[0] - 0.32 ? 0 : ham } });
  // the sepoy on guard: musket at the order, watches the nails go in, a small flinch per blow, an approving nod
  const sep = track(t, [
    { t: 0, a: { hold: "brownBess", expr: "neutral", lookAt: LID, side: 1 } },
    { t: T.lid - 0.1, a: { expr: "shock", brow: 1 }, dur: 4 },
    { t: T.lid + 0.35, a: { expr: "neutral", brow: 0 }, dur: 8 },
    { t: hit[2] - 0.2, a: { expr: "smile_closed" }, dur: 8 },
    { t: B["14.capital"] + 0.1, a: { expr: "proud", lookAt: "cam" }, dur: 8 },
  ], {}, [
    ...hit.slice(1).map((h): Beat => ({ t: h + 0.05 + LEAD, kind: "jolt", amp: 0.35 })),
    { t: B["14.capital"] + 0.25, kind: "nod", amp: 0.6 },
  ]);
  act(out, cam, t, { who: crowd(2, "sepoy"), p: SEPOY, a: sep, mirror: true });
};

// ======================================================================================================
// 14b: the Madras roads
// ======================================================================================================
/** the 14b framing, relative to the sailing ship (sets/sea.ts onShip: a forward, b starboard, c up): ONE near-hold
 *  (the user's camera note: a gentle drift with the swell): off the starboard bow quarter, low, the masula boat with its
 *  boatmen under the hull, the broad-arrow crate rising on the main-yard whip against the black-and-buff side, the
 *  Indiaman's sails above and the Coromandel shore with Fort St George astern; the lens rides the ship (she stands out
 *  to sea at 1.6 m/s: the sea streams past) and drifts back a metre over the shot */
const HOIST_WIDE = (t: number): View => {
  const S = SEA.shipPose(t), u = between(t, S145.a / FPS, S145.b / FPS);
  return { pos: onShip(S, 15.5 + 1.0 * u, 22.4 + 0.7 * u, 4.4 + 0.25 * u), look: onShip(S, -5.3, 8.4, 5.3), fov: 50 };
};
const rideOf = (fn: (t: number) => View, f0: number, rate = HOLD) => ride({ name: "sea", shipView: (_n, t) => fn(t) }, "x", f0, { rate, roll: 0.55, heave: 0.3 });

const stage145 = (t: number, cam: CamInfo, out: Stage) => {
  // the masula boatmen: four at the oars (stand on the thwarts, rock with the stroke), the steersman at the stern
  // (they hold the boat under the whip; looking up at the crate as it rises); feet ride the boat every frame
  const rows = ["boat1", "boat2", "boat3", "boat4"];
  rows.forEach((n, i) => {
    const stroke = Math.sin((t - 55.9) * 2 * Math.PI * 0.62 + i * 0.5);
    const p = boatSeat(n, t, 0, 0);
    const a = track(t, [
      { t: 0, a: { pose: "grip", k: 0, expr: i % 2 ? "neutral" : "stern", lookY: -0.5 + 0.2 * i, look: i % 2 ? 0.4 : -0.3 } },
      { t: B["14.rockets"] - 0.2 + i * 0.07, a: { expr: i === 1 ? "awe" : "smile_closed", lookY: -0.8 }, dur: 8 },
    ]);
    act(out, cam, t, { who: crowd(i + 1, "bearer"), p: [p[0], p[1] + 1.22, p[2]], idle: "extra", a: { ...a, bend: (a.bend ?? 0) + 7 * stroke, nod: (a.nod ?? 0) + 0.08 * stroke } });
  });
  const st = boatSeat("boatSteer", t);
  act(out, cam, t, { who: crowd(0, "bearer"), p: [st[0], st[1] + 1.05, st[2]], idle: "extra", a: track(t, [
    { t: 0, a: { pose: "point", side: -1, expr: "stern", lookY: -0.7 } },
    { t: B["14.rockets"] - 0.1, a: { expr: "smile", lookY: -0.9 }, dur: 6 },
  ]) });
};

// ======================================================================================================
// 15: Woolwich
// ======================================================================================================
/** one layered composition in his corner, seen from the hall: his big rocket stood on its stick (screen left), Congreve
 *  at the front corner of the velvet table, the OPEN box on it beside him (screen right of him, never behind him: he
 *  lifts the Mysore case out of it on "inventor"), the portrait easel's canvas of rockets behind (right); later the
 *  crate on a tall trestle where the painter stencils (right), and a lab hand at the back by the windows */
const CONG: V3 = [-11.25, 0, 0.3];
const BIG: V3 = [-11.59, 0, 0.51];
const CRATE15: V3 = [-10.36, 0, -0.68];
const PAINTER: V3 = [-10.24, 0, -1.62];
const HAND: V3 = [-11.72, 0, -3.14];
/** the Mysore case in its box (the set's woolwich.ts table: the box at (-11.6, -0.4), the case at y 0.93) */
const BOX: V3 = [-11.6, 0.93, -0.4];
/** the set hides its own case in the box from this moment: Congreve's hands have it from here (staged on screen) */
WOOLWICH_CUE.lift = VOYAGE_T.lift;
/** the crate card's width (m): the face ~0.9 m, the stencil line ~0.82 m */
const CRATE_W = 1.25;
/** the camera: a slow push on the group (low: the stencil sits above the captions) through "An inventor named William
 *  Congreve" and "builds bigger iron ones", then a gentle move out and right that adds the stencil and the painter for
 *  "names them after himself" */
/** A: Congreve (left of centre, head ~22 % of the width), the open box beside him, his big rocket (left), the easel (right) */
const V15A: View = { pos: [-7.62, 1.36, 2.62], look: [-11.15, 1.28, 0.02], fov: 40 };
/** C: Congreve, the box, the easel, the stencil and the painter (the text above the captions) */
const V15C: View = { pos: [-4.95, 1.12, 3.05], look: [-10.75, 1.12, -0.52], fov: 44 };
/** stencil progress 0..1 (letters painted from "and" to "after") */
const stencilK = (t: number) => between(t, VOYAGE_T.stencil0, VOYAGE_T.stencil1);

const stage15 = (t: number, cam: CamInfo, out: Stage) => {
  const T = VOYAGE_T;
  // CONGREVE: the jewel (cradle, awe, lifts it to his face) -> his name (proud look to the lens, brow up) -> "bigger":
  // a turn to his own rocket, a pat (reach) -> "names them after himself": hands on hips, chin up, the portrait pose
  const cong = track(t, [
    // over the open box, one hand going in (awe), the case comes out on "inventor", cradled, then raised like a jewel
    { t: 0, a: { pose: "hold", hold: null, expr: "awe", lookAt: BOX, bend: 8, tilt: -4, reach: { side: 1, at: [BOX[0], BOX[1] + 0.12, BOX[2]], amt: 0.55 } } },
    { t: T.lift - 0.3, a: { expr: "cradle_awe", reach: { side: 1, at: BOX, amt: 1 } }, dur: 7 },
    { t: T.lift, a: { pose: "cradle", hold: "mysoreTube", reach: null, expr: "cradle_awe", lookAt: [CONG[0] + 0.05, 1.12, CONG[2] + 0.15], bend: 6, tilt: -4 }, dur: 9 },
    { t: atIn(17, "named") + 0.1, a: { pose: "offer", hold: "mysoreTube", expr: "awe", lookAt: [CONG[0] + 0.05, 1.42, CONG[2] + 0.25], bend: 0, tilt: 3 }, dur: 12 },
    { t: B["15.congreve"] - 0.1, a: { expr: "smug", lookAt: "cam", tilt: 5, lookY: 0 }, dur: 6 },
    { t: B["15.bigger"] - 0.12, a: { pose: "cradle", expr: "proud", turn: -0.45, lookAt: [BIG[0], 2.1, BIG[2]], reach: { side: -1, at: [BIG[0] + 0.08, 1.55, BIG[2]], amt: 1 } }, dur: 8 },
    { t: B["15.iron"] + 0.05, a: { expr: "grin", turn: -0.2, tilt: -6, lookAt: "cam" }, dur: 6 },
    { t: T.stencil0 - 0.1, a: { pose: "hips", hold: null, reach: null, expr: "proud", turn: 0.15, tilt: 7, lookAt: "cam", lookY: -0.15 }, dur: 9 },
    { t: B["15.names"] + 0.1, a: { expr: "smug", turn: 0.35, tilt: 9, lookAt: [CRATE15[0], 0.9, CRATE15[2]] }, dur: 8 },
    { t: B["15.himself"] - 0.05, a: { expr: "proud", turn: 0.1, tilt: 4, lookAt: "cam" }, dur: 7 },
  ], {}, [
    { t: B["15"] + 0.1, kind: "browLift", amp: 0.8 },
    { t: B["15.congreve"], kind: "browLift", amp: 1.1, dur: 14 },
    { t: B["15.bigger"] + 0.1, kind: "nod", amp: 0.7 },
    { t: B["15.iron"] + 0.1, kind: "hop", amp: 0.35 },
    { t: B["15.names"], kind: "browLift", amp: 0.9 },
    { t: B["15.himself"] + 0.05, kind: "nod", amp: -0.8 },
  ]);
  act(out, cam, t, { who: R.congreve, p: CONG, a: cong });
  // dust motes drifting in the window light of his corner (the hall's air; COINS' motes)
  motes(out, { min: [-12.6, 0.5, -2.2], max: [-8.2, 2.9, 1.6], n: 80, size: 0.013, gain: 1.3, seed: 15 });
  // his own big rocket, stood on its stick at his right hand
  out.places.push(special(cam, "congreveRocket", CONGREVE_CARD, drawCongreveRocket, BIG[0], BIG[1], BIG[2], 2.55 / (CONGREVE_CARD[1] * 0.00216)));
  // the crate in front of him and the painter at it: idle until "and", then the letters go on one by one (the brush
  // follows the next letter and dabs; the arm reaches in and out over 0.3 s)
  const k = stencilK(t), kq = q(k, 15);
  out.places.push(special(cam, `stencilCrate|${kq}`, CRATE_CARD, (p) => drawStencilCrate(p, kq), CRATE15[0], CRATE15[1], CRATE15[2], CRATE_W / (CRATE_CARD[0] * 0.00216)));
  const pt = brushWorld(cam, k), dab = Math.sin(t * 2 * Math.PI * 3.2);
  const amt = between(t, T.stencil0 - 0.35, T.stencil0 - 0.05) * (1 - between(t, T.stencil1 + 0.05, T.stencil1 + 0.4));
  const pa = track(t, [
    { t: 0, a: { pose: "hold", hold: "brush", side: -1, expr: "neutral", lookAt: [CONG[0], 1.6, CONG[2]] } },
    { t: B["15.bigger"] - 0.1, a: { expr: "side_eye" }, dur: 6 },
    { t: T.stencil0 - 0.35, a: { pose: "point", hold: "brush", expr: "stern", brow: -0.5 }, dur: 8 },
    { t: B["15.himself"], a: { expr: "smile_closed", brow: 0.3 }, dur: 6 },
  ], {}, [{ t: B["15.congreve"] + 0.15, kind: "eyeroll", amp: 0.8 }]);
  act(out, cam, t, { who: R.painter, p: PAINTER, a: { ...pa, lookAt: t < T.stencil1 + 0.25 ? pt : [CONG[0], 1.6, CONG[2]], reach: { side: -1, at: [pt[0] + 0.025 * dab, pt[1] + 0.02 * dab, pt[2]], amt } } });
  // a lab hand at the back of the hall (by the windows, right of the easel: only in the wide), idling: looks over at
  // the case coming out, then a side-eye at the posing
  act(out, cam, t, { who: crowd(1, "hand"), p: HAND, idle: "extra", a: track(t, [
    { t: 0, a: { pose: "hold", expr: "neutral", lookAt: BOX, bend: 4 } },
    { t: T.lift + 0.2, a: { expr: "awe", bend: 0, lookAt: [CONG[0], 1.4, CONG[2]] }, dur: 8 },
    { t: B["15.bigger"], a: { expr: "neutral" }, dur: 8 },
    { t: B["15.himself"] - 0.2, a: { expr: "side_eye" }, dur: 6 },
  ]) });
};
/** the world point of the brush on the crate's face at stencil progress k (the next letter) */
const brushWorld = (cam: CamInfo, k: number): V3 => {
  const [dx, dy] = crateBrush(k), s = CRATE_W / (CRATE_CARD[0] * 0.00216);
  const yaw = Math.atan2(cam.pos.x - CRATE15[0], cam.pos.z - CRATE15[2]), rx = Math.cos(yaw), rz = -Math.sin(yaw);
  const u = (dx - CRATE_CARD[2]) * 0.00216 * s, v = (CRATE_CARD[3] - dy) * 0.00216 * s;
  return [CRATE15[0] + rx * u, v, CRATE15[2] + rz * u];
};

// ======================================================================================================
// cameras, lens, staging
// ======================================================================================================
export const CAMS: Record<number, Key[]> = {
  14: [{ f: S14.a, s: push(V14A, S14.a - 4, ZOOM, [0.35, 0]) }],
  14.5: [{ f: S145.a, s: rideOf(HOIST_WIDE, S145.a, -0.0002) }],
  15: [
    { f: S15.a, s: push(V15A, S15.a - 4, ZOOM, [0.4, 0]) },
    move(f(VOYAGE_T.stencil0) - 30, hold(V15C, f(VOYAGE_T.stencil0) + 10), 40, "log"),
  ],
};
export const DOF: Dof[] = [
  { f: S14.a - 4, dur: 8, cInf: 4 },
  { f: S145.a, cInf: 0 },
  { f: S15.a - 4, dur: 8, cInf: 11 },
];
export const KICKS: Kick[] = [];

export const stage = (shot: ShotDef, t: number, fr: number, cam: CamInfo, out: Stage) => {
  void fr;
  if (shot.id === 14) stage14(t, cam, out);
  else if (shot.id === 14.5) stage145(t, cam, out);
  else if (shot.id === 15) stage15(t, cam, out);
};
