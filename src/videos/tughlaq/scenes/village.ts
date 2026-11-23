// SEQ 2 THE VILLAGE OF GOLDSMITHS (shot 2: village, day, script lines 6-9). Owner: SCENE-A (merged). VISUAL_PLAN §4
// SEQ 2 + §4b, SCENES_BRIEF (seam 1 incoming side, seam 2 outgoing side). ONE continuous camera, no hidden jumps:
//   2.1  high in the sky the coin tips over its apex (the 4-storey Qutb on the horizon) and drops; the lens falls after
//        it into the lane, where it SMACKS into the goldsmith's cupped hands. He bites it, grins and winks at us; on
//        "very" every smithy in the lane locks onto the music's hammer beat (16.85 f from f 630): sparks on each strike,
//        bellows pumping, kids carrying copper pots in, and the lens trucks sideways along the hammering doorways.
//   2.2  one continuous move: up the lane into the chowk, the farmer pours a basket of copper onto the tax sheet (it
//        steams); a whip east: the merchant hands the horse trader a sack and the 3D horse SIDE-EYES it; a crane up
//        over the chowk (the queue of villagers with copper from the fields, smoke columns, a gentle roll), swooping
//        down onto the tax official juggling a steaming coin: hot!
//   2.3  across to the money changer on his takht: two coins compared, the touchstone, a bite, a shrug; a gold coin
//        flipped onto the hanging balance, copper poured onto the other pan, a whole sack, CRASH: the avalanche
//        buries him to the neck (shake).   2.4  "Wait, what?": his head pops up shedding coins, double-take, a
//        snap-zoom with a 5 deg roll.   2.5  he digs out the one silver coin and cradles it like a newborn (halo).
//   2.6  the decree on his post: a copper coin held next to it shimmers silver, pulled back it goes dull; he squints
//        at it and the lens pushes into his EYE (seam 2, outgoing side).
import { vpv, follow, whipKey, burst, glide, v3, runKeys, lagged, full, rollAt, snapZoom, eyeIn, crane, dutch, withLens } from "../camkit";
import type { Key, Dof, Kick, ShotFn } from "../camkit";
import { act, M, PT, cardPoint, special } from "./kit";
import type { Put } from "./kit";
import { track, speechBeats, listenBeats } from "./anim";
import type { ActKey, Beat, Act } from "./anim";
import { T, crowd } from "../tcast";
import { at, atE, atIn, FPS, hh, clamp01, smooth } from "../timing";
import { shotById } from "../shots";
import type { ShotDef } from "../shots";
import type { Stage, CamInfo } from "../cast";
import { light2D } from "../cast";
import type { V3, View } from "../sets/types";
import { hero, pour, avalanche, shed, jingle } from "../coins";
import { sparks, steam, sweat, puffs, glint, goldTrail, ting, energy, smoke, streak } from "../fx2";
import { aura } from "../fxin";
import { horseCue } from "../animals";
import { pupilOf, eyeOpen, eyeMacro, matchInto } from "../transit";
import { balancePanAt } from "../sets/village";
import { smokePlume } from "../sets/villagelife";
import { PROPS } from "../props";
import { SKIN_IN, bare } from "../people";
import type { Outfit } from "../toon";
import { Fs, lerpN, win, envT, camInfoOf, tipWorld, tipAt, toLens, keyed, hopAt, heroOnTip, arcHold, eyeLine, skyCoin, SKY_COIN_R } from "./court";

const S = shotById(2);
const W = (l: number, w: string, occ = 1) => atIn(l, w, occ);
const LEADS = 2 / FPS;

// =====================================================================================================================
// the words (story seconds)
// =====================================================================================================================
// line 6
const T_EVERY = at(6, 0), T_GOLDSMITH = W(6, "goldsmith"), T_EMPIRE = W(6, "empire"), T_GETS = W(6, "gets"), T_VERY = W(6, "very");
const T_VERY2 = W(6, "very", 2), T_BUSY = W(6, "busy"), T_L6E = atE(6, -1);
// line 7
const T_FARMERS = at(7, 0), T_TAXES = W(7, "taxes"), T_COPPER7 = W(7, "copper"), T_COPPER7E = atE(7, 5), T_MERCH = W(7, "Merchants");
const T_HORSES = W(7, "horses"), T_WITH7 = W(7, "with"), T_COPPER7B = W(7, "copper", 2), T_WHOLE = W(7, "Whole"), T_VILLAGES = W(7, "villages");
const T_THEY = W(7, "they"), T_MADE7 = W(7, "made"), T_TUESDAY = W(7, "Tuesday"), T_L7E = atE(7, -1);
// line 8
const T_SOON = at(8, 0), T_NOBODY = W(8, "nobody"), T_TELL = W(8, "tell"), T_SULTANS = W(8, "Sultan's"), T_FROM = W(8, "from");
const T_FAKES = W(8, "fakes"), T_FAKESE = atE(8, 10), T_AND8 = W(8, "And"), T_GOLD = W(8, "gold"), T_COSTS = W(8, "costs");
const T_HUNDRED = W(8, "hundred"), T_COPPER8 = W(8, "copper"), T_ONES = W(8, "ones"), T_WAIT = W(8, "Wait"), T_WHAT = W(8, "what");
// line 9
const T_YOU = at(9, 0), T_SILVER9 = W(9, "silver"), T_WORTH = W(9, "worth"), T_BECAUSE1 = W(9, "because"), T_RARE = W(9, "rare"), T_RAREE = atE(9, 12);
const T_HIS9 = W(9, "His"), T_ONLY = W(9, "only"), T_WORTH2 = W(9, "worth", 2), T_BECAUSE2 = W(9, "because", 2), T_SAID = W(9, "said"), T_L9E = atE(9, -1);

// =====================================================================================================================
// the village: where everyone is
// =====================================================================================================================
const SMITH: V3 = M("village", "smith");                       // W1, the forger (squats facing the lane)
const COIN_LAND: V3 = PT("village", "coinLand");
const ANVIL = (k: number): V3 => PT("village", `anvil${k}`);
const CHANGER: V3 = M("village", "changer");                   // seated on his takht (y = the takht top)
const DECREE: V3 = PT("village", "decree"), DECREE_COIN: V3 = PT("village", "decreeCoin"), TOUCH: V3 = PT("village", "touchstone");
const TAX_SHEET: V3 = PT("village", "taxSheet");
const FARMER: V3 = M("village", "farmer"), TAXMAN: V3 = M("village", "taxman"), SCRIBE: V3 = M("village", "scribe");
const TRADER: V3 = [4.48, 0, -21.37], MERCHANT: V3 = [3.47, 0, -20.72], HORSE: V3 = [6.55, 0, -21.85];
/** where the eyes are (the framing rule aims every close-up with them) */
const SMITH_EYE: V3 = [-1.77, 0.9, 19.48], TAX_EYE: V3 = [-7.37, 1.22, -19.36], CHG_EYE: V3 = [0.45, 1.2, -30.97];
/** the horse's near eye (3D rig, before the head turn) */
const HORSE_EYE: V3 = [5.62, 1.6, -21.95];
const HORSE_YAW = -Math.PI / 2 - 0.15;                         // heading west, head toward the trader and his sack
const BEAT0 = 630, BEAT = 16.85;                                // the music's hammer beat (frames)
/** hammer phase in sync with the music: strikes land on whole numbers (beat frames); `off` (beats) eases to 0 by the
 *  first beat, so the lane's clatter falls into step on "very" */
const beatPhase = (f: number, off: number) => (f - BEAT0) / BEAT + off * (1 - smooth((f - 588) / (BEAT0 - 588)));

// =====================================================================================================================
// 2.1 the coin from the sky into the forger's hands
// =====================================================================================================================
const T_APEX = (S.a - 1) / FPS;                                 // the coin tips over its apex in the middle of the dissolve
const T_SMACK = T_GOLDSMITH - 0.02;                             // SMACK into his cupped hands on "goldsmith"
/** the apex: low over the lane in front of W1 (the lens under it sees only sky in the dissolve), so the drop is short */
const APEX: V3 = [-0.35, 9.2, 19.3];
/** the forger's MCU from the lane, where the dive lands (his eyes on the framing rule's line) */
const SMITH_MCU: View = eyeLine({ pos: [0.62, 1.32, 22.3], look: [SMITH[0] + 0.12, 0.6, SMITH[2] + 0.05], fov: 42 }, SMITH_EYE, 0.38);
let landMemo: V3 | null = null;
/** the forger's cupped hands at the smack, seen from the MCU (where the lens lands) */
const landPoint = (): V3 => landMemo ??= tipAt(camInfoOf(SMITH_MCU), smithPut(T_SMACK), T_SMACK);
/** the falling coin (pure in story seconds): it rises into the apex during the dissolve, then drops (accelerating)
 *  straight down past the rooftops and hooks in under the awning's front edge, from the lane side, into his palms */
export const villageCoin = (t: number): V3 => {
  const L = landPoint(), x = t - T_APEX;
  if (x < 0) return [APEX[0] - 0.25 * x, APEX[1] - 4.9 * x * x, APEX[2] + 0.2 * x];        // still rising, slowing
  const u = Math.min(1, x / (T_SMACK - T_APEX)), s = u ** 1.7, P1: V3 = [APEX[0], APEX[1] - 4.0, APEX[2]], P2: V3 = [L[0] + 1.3, L[1] + 0.75, L[2] + 0.05];
  const a = (1 - s) ** 3, b = 3 * (1 - s) ** 2 * s, c = 3 * (1 - s) * s * s, d = s ** 3;
  return [0, 1, 2].map((k) => a * APEX[k] + b * P1[k] + c * P2[k] + d * L[k]) as V3;
};
export const VILLAGE_COIN_R = 0.075;
/** SEAM 1 (incoming side) for the TRANSITIONS pass: the falling coin at film frame f (a MatchObj-ready function) */
export const villageCoinF = (f: number): V3 => villageCoin(f / FPS);
// SEAM 1 (TRANSITIONS pass): sky-to-sky moving match-dissolve, the court's flicked coin locked onto this falling coin
// (same screen spot and size, the village lens solved from the court's, pitch / roll matched, a light whiteout). A short
// release: the coin drops right after the dissolve and the lens has to land on the goldsmith BEFORE his word.
matchInto(2, { kind: "sky", from: skyCoin, fromR: SKY_COIN_R, to: villageCoinF, toR: VILLAGE_COIN_R, release: 6, flash: 0.3 });
// the lens: under the coin and behind it during the dissolve (it looks up at it against the sky, as the lock does),
// then it DIVES with the coin (a crane down and a tilt down, the coin kept sharp) and lands on the forger's MCU as the
// coin smacks into his palms: about 8 frames of smear, the goldsmith in frame from the word "goldsmith" on
const OFF_W: V3 = [1.8, -1.9, 4.15];
const F_DIVE0 = S.a + 4, F_LAND = Fs(T_SMACK) + 2;
const fallShot: ShotFn = (f) => {
  // the lens lands a beat AHEAD of the coin: the goldsmith is framed, cupping his hands, as the coin drops into them
  const c = villageCoin(Math.min(f, F_LAND) / FPS), w = smooth((f - F_DIVE0) / (F_LAND - F_DIVE0)), wl = Math.max(0.35 * w, smooth((f - F_LAND + 9) / 10));
  return { pos: v3.lerp(v3.add(c, OFF_W), SMITH_MCU.pos, w), look: v3.lerp(c, SMITH_MCU.look, wl), fov: lerpN(46, SMITH_MCU.fov ?? 42, w),
    roll: rollAt(f, 0.05, F_DIVE0 + 2, 6, F_LAND - 2, 6), ...(f < F_LAND + 2 ? { track: c, trackR: VILLAGE_COIN_R } : {}) };
};
// the sideways truck along the hammering doorways (one smithy per beat)
const F_TRUCK = BEAT0 + BEAT;                                   // leaves the forger as he strikes his first copy
const TRUCK_POS = keyed([[F_TRUCK, SMITH_MCU.pos], [BEAT0 + 2 * BEAT, [0.85, 1.4, 17.55]], [BEAT0 + 3 * BEAT, [0.9, 1.45, 12.75]], [BEAT0 + 4 * BEAT, [0.7, 2.2, 7.4]]]);
const TRUCK_LOOK = keyed([[F_TRUCK, SMITH_MCU.look], [BEAT0 + 2 * BEAT, [-1.5, 0.8, 14.75]], [BEAT0 + 3 * BEAT, [-1.5, 0.8, 9.95]], [BEAT0 + 4 * BEAT, [-1.6, 1.0, 2.5]]]);
const truckShot: ShotFn = (f) => ({ pos: TRUCK_POS(f), look: TRUCK_LOOK(f), fov: 42, roll: 0.02 * Math.sin((f - F_TRUCK) * 0.05), blur: 0.3 });

// =====================================================================================================================
// 2.2 up the lane, the tax point, the horse, the roofs, the juggle
// =====================================================================================================================
const TAX_VIEW: View = { pos: [-0.75, 1.85, -13.35], look: [-5.85, 0.85, -19.85], fov: 31 };
const F_FLY = BEAT0 + 3 * BEAT + 2, F_TAX = Fs(T_TAXES) + 10;
const T_POUR0 = T_TAXES - 0.1, T_POUR1 = T_COPPER7E + 0.25;
/** the fly up the lane: the lens turns from the doorways to look up the lane, flies, then turns to the tax point */
const FLY_POS = keyed([[F_FLY, [0.9, 1.45, 12.6]], [F_FLY + 7, [0.35, 2.7, 4.5]], [F_FLY + 14, [-0.1, 3.0, -4.2]], [F_TAX - 6, [-0.6, 2.2, -11.6]], [F_TAX + 4, TAX_VIEW.pos]]);
const FLY_LOOK = keyed([[F_FLY - 2, [-1.5, 0.8, 9.6]], [F_FLY + 11, [-0.7, 1.9, -9]], [F_TAX - 8, [-2.4, 1.4, -22]], [F_TAX + 4, TAX_VIEW.look]]);
const flyShot: ShotFn = (f) => ({ pos: FLY_POS(f), look: FLY_LOOK(f), fov: lerpN(42, 31, smooth((f - F_TAX + 14) / 16)), roll: rollAt(f, 0.05, F_FLY + 2, 10, F_TAX - 8, 10) });
const HORSE_VIEW: View = { pos: [1.9, 1.5, -16.4], look: [4.6, 1.2, -21.6], fov: 42 };
const F_HORSE = Fs(T_COPPER7E) + 4;
const T_HAND = T_HORSES - 0.05;                                 // the sack changes hands
/** "with copper": the lens pushes onto the HORSE's head; it swings its head round to the lens, side-eyes the sack and
 *  flicks an ear (a 20-frame hold on its face) */
const F_HEAD = Fs(T_HAND) + 2;
const T_TURN = T_WITH7 - 0.02;                                  // the head swings round
const HEAD_VIEW: View = eyeLine({ pos: [4.72, 1.66, -20.0], look: [5.88, 1.5, -21.6], fov: 34 }, HORSE_EYE, 0.4);
/** "Whole villages": crane up off the horse (back first, then over the hitching post; the pipal's canopy stays out of
 *  shot) to high over the chowk's north-east corner, looking up the north path over the plain: the line of villagers
 *  carrying baskets of copper in from the fields, forge smoke rising from every village on the plain */
const ROOFS_VIEW: View = { pos: [5.5, 12.5, -30.5], look: [-9.5, 0.0, -58.0], fov: 48 };
const F_ROOF = Fs(T_WHOLE) - 1;
const headHold = vpv(HEAD_VIEW, F_HEAD + 12, 0.0016), H1 = full(headHold(F_ROOF));
const ROOF_POS = keyed([[F_ROOF, H1.pos], [F_ROOF + 14, [5.3, 5.6, -19.9]], [F_ROOF + 30, ROOFS_VIEW.pos]]);
const ROOF_LOOK = keyed([[F_ROOF, H1.look], [F_ROOF + 14, [3.4, 4.6, -36.0]], [F_ROOF + 30, ROOFS_VIEW.look]]);
const roofShot: ShotFn = (f) => (f >= F_ROOF + 30 ? vpv(ROOFS_VIEW, F_ROOF + 30, 0.001)(f) : { pos: ROOF_POS(f), look: ROOF_LOOK(f), fov: lerpN(H1.fov, ROOFS_VIEW.fov ?? 50, smooth((f - F_ROOF) / 30)) });
const JUG_VIEW: View = eyeLine({ pos: [-4.55, 1.72, -17.55], look: [-7.3, 1.12, -19.45], fov: 40 }, TAX_EYE, 0.36);
const T_JUG0 = T_THEY - 0.06;                                  // the official picks a fresh coin off the pile: HOT
const F_JUG = Fs(T_VILLAGES) + 22;                              // the swoop down after a beat on the plain
const CH_MS: View = eyeLine({ pos: [0.52, 1.3, -27.15], look: [0.3, 1.02, -30.9], fov: 42 }, CHG_EYE, 0.36);
const CH_HIGH: View = { pos: [-1.3, 4.5, -22.8], look: [0.15, 1.05, -30.9], fov: 46 };
const F_CHG = Fs(T_L7E) - 5;
/** up and east off the tax point first (clear of the farmer and the pipal), over the chowk, down toward the stall */
const jugArc = arcHold(JUG_VIEW, F_JUG + 18, F_CHG - F_JUG - 18, 8, 0.06);
/** the swoop down to the juggle goes round the south-east of the pipal's canopy (never through it) */
const R1 = full(vpv(ROOFS_VIEW, F_ROOF + 30, 0.001)(F_JUG)), JA = full(jugArc(F_JUG + 22));
const SWOOP_POS = keyed([[F_JUG, R1.pos], [F_JUG + 10, [3.8, 6.0, -15.6]], [F_JUG + 22, JA.pos]]);
const SWOOP_LOOK = keyed([[F_JUG, R1.look], [F_JUG + 10, [-3.0, 1.6, -26.0]], [F_JUG + 22, JA.look]]);
const swoopShot: ShotFn = (f) => (f >= F_JUG + 22 ? jugArc(f) : { pos: SWOOP_POS(f), look: SWOOP_LOOK(f), fov: lerpN(ROOFS_VIEW.fov ?? 48, JA.fov, smooth((f - F_JUG) / 22)) });
const J0 = full(jugArc(F_CHG));
const CHG_POS = keyed([[F_CHG, J0.pos], [F_CHG + 13, [-3.1, 3.1, -17.1]], [F_CHG + 26, CH_HIGH.pos]]);
const CHG_LOOK = keyed([[F_CHG, J0.look], [F_CHG + 13, [-3.2, 1.2, -24.5]], [F_CHG + 26, CH_HIGH.look]]);
const chgShot: ShotFn = (f) => ({ pos: CHG_POS(f), look: CHG_LOOK(f), fov: lerpN(JUG_VIEW.fov ?? 40, CH_HIGH.fov ?? 46, smooth((f - F_CHG) / 26)) });

// =====================================================================================================================
// 2.3 - 2.6 the money changer
// =====================================================================================================================
const T_GOLD_TOSS = T_GOLD - 0.36, T_GOLD_LAND = T_GOLD - 0.12;    // the gold coin plinks into the left pan (alone ~17 f)
const T_POURA0 = T_COSTS - 0.08, T_POURA1 = T_HUNDRED + 0.05;       // a basket onto the copper pan
const T_POURB0 = T_HUNDRED + 0.02, T_POURB1 = T_ONES - 0.04;        // then a whole sack
const T_AVAL = T_ONES - 0.04;                                       // CRASH
const T_POP = T_WAIT - 0.05;                                        // the head pops out of the pile
const T_DIG = T_YOU + 0.1, T_CRADLE = T_SILVER9 - 0.12;             // he digs out the silver coin, then cradles it
const T_REACH0 = T_ONLY - 0.25, T_NEAR = T_WORTH2 - 0.05, T_AWAY = T_BECAUSE2 - 0.05; // the coin to the decree and back
const F_SCALE = Fs(T_AND8) - 6, F_SNAP = Fs(T_WHAT) - 2, F_CRADLE = Fs(T_YOU) + 2, F_DECREE = Fs(T_HIS9) - 4, F_EYE = Fs(T_SAID) - 10;
/** the hanging balance: BOTH pans and the changer (the pans hang left of him, x -0.68 and -0.08) */
const SCALE_VIEW: View = eyeLine({ pos: [-0.05, 1.62, -26.9], look: [-0.25, 1.2, -30.4], fov: 47 }, CHG_EYE, 0.42);
const CU_VIEW: View = eyeLine({ pos: [0.52, 1.36, -27.45], look: [0.47, 1.3, -31.0], fov: 46 }, [0.4, 1.29, -30.97], 0.38);
const DECREE_VIEW: View = eyeLine({ pos: [1.0, 1.4, -27.0], look: [0.95, 1.22, -30.6], fov: 40 }, [0.75, 1.68, -30.9], 0.37);

// =====================================================================================================================
// CAMERA
// =====================================================================================================================
const changerPutT = (t: number): Put => changerPut(t);
const changerPupil = pupilOf(changerPutT, -1);
const decreeShot = arcHold(DECREE_VIEW, F_DECREE + 16, F_EYE - F_DECREE - 16, -6, 0.05);
export const CAMS: Record<number, Key[]> = {
  2: [
    { f: S.a - 10, s: fallShot },                                                             // the sky, the dive
    { f: F_LAND - 1, dur: 4, s: arcHold(SMITH_MCU, F_LAND, F_TRUCK - F_LAND, 7, 0.06), ease: glide }, // landed: the forger
    { f: F_TRUCK, dur: 6, s: truckShot, ease: glide },                                         // the sideways truck
    { f: F_FLY, dur: 6, s: flyShot, ease: glide },                                           // up the lane (looking ahead) ...
    { f: F_TAX - 10, dur: 12, s: vpv(TAX_VIEW, F_TAX, 0.0012), ease: glide },                   // ... into the tax point
    whipKey(F_HORSE - 3, 17, arcHold(HORSE_VIEW, F_HORSE + 10, F_HEAD - F_HORSE - 10, -9, 0.06), { ramp: 0.34 }), // whip east: the trade
    { f: F_HEAD, dur: 12, s: headHold, ease: glide, path: "arc" },                              // onto the horse's face
    { f: F_ROOF, dur: 2, s: dutch(roofShot, -3.5, F_ROOF + 8, 20, F_JUG, 16), ease: glide },    // crane up and back over the chowk
    { f: F_JUG, dur: 2, s: swoopShot, ease: glide },                                          // swoop down: the juggle
    { f: F_CHG, dur: 6, s: chgShot, ease: glide },                                            // up over the chowk ...
    { f: F_CHG + 22, dur: 22, s: arcHold(CH_MS, F_CHG + 40, F_SCALE - F_CHG - 40, 14, 0.09, 1.5), ease: glide }, // ... crane down into the stall
    { f: F_SCALE, dur: 16, s: arcHold(SCALE_VIEW, F_SCALE + 10, F_SNAP - F_SCALE - 16, -9, 0.12, 2), ease: glide }, // the scale: push as it pours
    { f: F_SNAP - 6, dur: 8, s: snapZoom(vpv(CU_VIEW, F_SNAP, 0.0015), F_SNAP, { k: 0.76, n: 5, over: 0.12, settle: 9, roll: 0.087 }), ease: glide }, // Wait, what?
    { f: F_CRADLE, dur: 22, s: dutch(arcHold(eyeLine({ pos: [0.5, 1.42, -27.4], look: [0.45, 1.26, -31.0], fov: 40 }, [0.31, 1.67, -30.96], 0.37), F_CRADLE + 14, F_DECREE - F_CRADLE - 14, 9, 0.08, 1), 2.5, F_CRADLE + 10, 30, F_DECREE, 20), ease: glide }, // the cradle (a tender tilt)
    { f: F_DECREE, dur: 20, s: decreeShot, ease: glide },                                      // the decree two-shot
    // SEAM 2 (TRANSITIONS pass): the push decelerates into the filled pupil inside the eye-match dissolve
    { f: F_EYE, dur: 1, s: withLens(eyeIn(decreeShot, changerPupil, F_EYE, S.b + 4 - F_EYE, { fill: 0.95, dist: 0.32, ease: (u) => 1 - (1 - Math.min(1, Math.max(0, u))) ** 2.6 }), { blur: 0.15 }) }, // into his eye
  ],
};
export const DOF: Dof[] = [
  { f: S.a - 10, cInf: 0 },
  { f: F_DIVE0 + 4, dur: 8, cInf: 11 },
  { f: F_TRUCK + 8, dur: 12, cInf: 7 },
  { f: F_FLY, dur: 10, cInf: 2 },
  { f: F_TAX, dur: 10, cInf: 8 },
  { f: F_HORSE + 6, dur: 8, cInf: 8 },
  { f: F_HEAD + 4, dur: 10, cInf: 13 },
  { f: F_ROOF, dur: 16, cInf: 0 },
  { f: F_JUG + 10, dur: 12, cInf: 10 },
  { f: F_CHG + 8, dur: 12, cInf: 10 },
  { f: F_CRADLE + 6, dur: 12, cInf: 14 },
  { f: F_DECREE + 8, dur: 12, cInf: 11 },
  { f: F_EYE + 4, dur: 12, cInf: 3 },
];
export const KICKS: Kick[] = [
  [T_SMACK, 0.6], ...[2, 3, 4].map((n): [number, number] => [(BEAT0 + n * BEAT) / FPS, 0.16]),
  [T_GOLD_LAND, 0.2], [T_AVAL, 1.3], [T_AVAL + 0.3, 0.6], [T_POP, 0.4],
];
const cam2 = (f: number) => runKeys(CAMS[2], f);

// =====================================================================================================================
// ACTING
// =====================================================================================================================
// ---------------- the forger ----------------
const SMK: ActKey[] = [
  { t: 0, a: { mode: "squat", pose: "hammer", hold: "hammer", expr: "puffed", lookAt: ANVIL(1), nod: 0.15 } },
  { t: T_SMACK - 0.75, a: { expr: "awe", nod: -0.35, brow: 2 } },
  { t: T_SMACK - 0.45, a: { pose: "cup", hold: null, expr: "awe" }, dur: 5 },
  { t: T_SMACK + LEADS, a: { pose: "cup", hold: "coin" }, snap: true },
  { t: T_SMACK + 0.12, a: { expr: "shock", nod: 0.1 } },
  { t: T_SMACK + 0.3, a: { pose: "coin_up", side: 1, hold: "coin", expr: "side_eye", lookAt: [SMITH[0] - 0.2, 0.95, SMITH[2] - 0.25], nod: 0 }, dur: 6 },
  { t: T_EMPIRE - 0.05, a: { expr: "awe", brow: 1.6, tilt: 7, nod: -0.12 } },                  // holds it up to the light
  { t: T_GETS - 0.05, a: { pose: "bite", hold: "coin", expr: "bite", lookAt: "cam" }, dur: 5 },
  { t: T_VERY - 0.12, a: { pose: "coin_up", expr: "evil_grin", nod: -0.15, turn: 0.18 }, dur: 6 },
  { t: T_VERY + 0.06, a: { expr: "sly_wink", tilt: 7 } },
  { t: T_VERY + 0.3, a: { pose: "hammer", hold: "hammer", hold2: "coin", expr: "evil_grin", tilt: 0, turn: 0, lookAt: ANVIL(1) }, dur: 5 },
  { t: T_BUSY + 0.4, a: { expr: "grin" } },
];
const SMB: Beat[] = [
  { t: T_SMACK, kind: "squash", amp: 1.2 }, { t: T_SMACK + 0.02, kind: "jolt", amp: 0.6 },
  { t: T_EMPIRE, kind: "browLift", amp: 1.1, dur: 12 },
  { t: T_GETS, kind: "nod", amp: 1.0 }, { t: T_VERY + 0.3, kind: "browLift", amp: 1.2, dur: 12 },
  { t: T_VERY2, kind: "nod", amp: -0.9 },
];
const smithAct = (t: number): Act => {
  const a = track(t, SMK, {}, SMB), f = t * FPS;
  if (a.pose === "hammer") a.k = ((t < T_SMACK ? beatPhase(f, 0.37) * 0.8 : (f - BEAT0) / BEAT) % 1 + 1) % 1;
  if (t > T_SMACK - 0.75 && t < T_SMACK) a.lookAt = villageCoin(t);
  return a;
};
const smithPut = (t: number): Put => ({ who: T.smith, p: SMITH, a: smithAct(t) });
// ---------------- the lane's other smiths (W2..W7), locked to the beat ----------------
const LOOK: Record<number, Record<string, unknown>> = {
  2: { hat: "headband", hatCol: "#2f6aa8", build: "adult", stache: "thin", skin: SKIN_IN[3], jacket: SKIN_IN[3], pants: SKIN_IN[3], boots: bare(SKIN_IN[3]), lowerCol: "#e8dfc9", tx: { chest: "strong" } },
  3: { hatCol: "#fbf8f0", hatCol3: "#2f4f8f", build: "big", stache: "big", tx: { chest: "strong", apron: { col: "#8a5a3a", leather: true } } },
  4: { hat: "headband", hatCol: "#c8283a", build: "adult", stache: "thin", skin: SKIN_IN[2], jacket: SKIN_IN[2], pants: SKIN_IN[2], boots: bare(SKIN_IN[2]), tx: { hairT: "topknot" } },
  5: { hatCol: "#2e8b57", hatCol3: "#f2c14e", stache: "big", skin: SKIN_IN[3], jacket: SKIN_IN[3], pants: SKIN_IN[3], boots: bare(SKIN_IN[3]), tx: { chest: "belly" } },
  6: { hat: "headband", hatCol: "#d9a21b", build: "big", skin: SKIN_IN[4], tx: { chest: "strong", apron: { col: "#6b4a33", leather: true } } },
  7: { hatCol: "#7a1f2b", hatCol3: "#e8892a", build: "adult", stache: "curl", skin: SKIN_IN[2], jacket: SKIN_IN[2], pants: SKIN_IN[2], boots: bare(SKIN_IN[2]), tx: {} },
};
const SMITHS = [2, 3, 4, 5, 6, 7].map((k) => ({ k, who: { id: `smith${k}`, i: 20 + k, okey: `laneSmith${k}`, o: { ...T.smith.o, name: `smith${k}`, ...LOOK[k] } as Outfit }, p: M("village", `smith${k}`), off: hh(k, 7) * 0.8 - 0.4, ex: (["grin", "puffed", "smug", "grin", "puffed", "evil_grin"] as const)[k - 2] }));
// every lane smith wears the forger's costume variants (CAST's smith with a seeded headgear colour)
const laneSmithAct = (t: number, s: (typeof SMITHS)[number]): Act => {
  const f = t * FPS, ph = beatPhase(f, s.off);
  const strikes: Beat[] = [];
  const n0 = Math.floor(ph);
  for (let n = n0 - 1; n <= n0; n++) strikes.push({ t: (BEAT0 + (n - s.off * (1 - smooth(((BEAT0 + n * BEAT) - 588) / (BEAT0 - 588)))) * BEAT) / FPS, kind: "nod", amp: 0.55 });
  return { ...track(t, [{ t: 0, a: { mode: "squat", pose: "hammer", hold: "hammer", expr: s.ex, lookAt: ANVIL(s.k) } }, { t: T_VERY + 0.1 * s.k, a: { expr: s.k % 2 ? "grin" : "evil_grin" } }], {}, strikes), k: ((ph % 1) + 1) % 1 };
};

// ---------------- the tax point ----------------
const farmerAct = (t: number): Act => {
  const a = track(t, [
    { t: 0, a: { pose: "pour", side: -1, hold: "basket", expr: "smile", lookAt: TAX_SHEET } },
    { t: T_POUR0 + 0.3, a: { expr: "grin" } },
    { t: T_POUR1 + 0.1, a: { expr: "smile", lookAt: [TAXMAN[0], 1.2, TAXMAN[2]] } },
    { t: T_JUG0 + 0.1, a: { expr: "laugh" } },
  ], {}, [{ t: T_POUR0, kind: "nod", amp: 0.6 }, { t: T_JUG0 + 0.2, kind: "hop", amp: 0.4, dur: 6 }]);
  a.k = 0.08 + 0.85 * envT(t, T_POUR0 - 0.2, T_POUR0 + 0.15, T_POUR1 - 0.1, T_POUR1 + 0.35);
  return a;
};
const taxmanAct = (t: number): Act => {
  const a = track(t, [
    { t: 0, a: { mode: "cross", pose: "sit_cross", expr: "stern", lookAt: TAX_SHEET } },
    { t: T_POUR0 + 0.25, a: { expr: "grin", nod: 0.12 } },
    { t: T_JUG0 - 0.15, a: { pose: "juggle", hold: "coin", expr: "hot_ouch", nod: -0.05 }, dur: 4 },
    { t: T_L7E + 0.15, a: { pose: "sit_cross", hold: null, expr: "pained" }, dur: 8 },
  ], {}, [{ t: T_JUG0 + 0.1, kind: "hop", amp: 0.3, dur: 5 }, { t: T_JUG0 + 0.45, kind: "jolt", amp: 0.7 }, { t: T_TUESDAY, kind: "hop", amp: 0.35, dur: 5 }]);
  if (a.pose === "juggle") a.k = (t - T_JUG0) * 3.3;
  return a;
};
const scribeAct = (t: number): Act => track(t, [
  { t: 0, a: { mode: "cross", pose: "sit", hold: "ledgerOpen", hold2: "reedPen", expr: "neutral", nod: 0.3, lookAt: [SCRIBE[0], 0.5, SCRIBE[2] + 0.3] } },
  { t: T_POUR1, a: { expr: "smile", nod: 0.2 } },
  { t: T_JUG0 + 0.3, a: { expr: "shock", nod: -0.1, lookAt: [TAXMAN[0], 1.2, TAXMAN[2]] } },
], {}, [0, 1, 2, 3, 4, 5].map((i) => ({ t: T_FARMERS + i * 0.55, kind: "nod" as const, amp: 0.35 })));

// ---------------- the horse trader and the merchant ----------------
const SACK_MID: V3 = [(TRADER[0] + MERCHANT[0]) / 2 + 0.05, 1.05, (TRADER[2] + MERCHANT[2]) / 2 + 0.12];
const merchantAct = (t: number): Act => {
  const a = track(t, [
    { t: 0, a: { pose: "hold", hold: "sackBig", expr: "smug", lookAt: [TRADER[0], 1.5, TRADER[2]], turn: 0.25 } },
    { t: T_MERCH - 0.1, a: { expr: "talk_smile", talk: "mime", turn: 0.35 } },
    { t: T_HAND + LEADS, a: { pose: "stand", hold: null }, snap: true },
    { t: T_HAND + 0.1, a: { pose: "hips", expr: "grin", talk: false }, dur: 8 },
    { t: T_COPPER7B + 0.1, a: { expr: "smug", lookAt: [HORSE[0] - 0.8, 1.6, HORSE[2]] } },
  ], {}, [...speechBeats(T_MERCH, T_HORSES, 0.9, 11), { t: T_HAND, kind: "squash", amp: -0.5 }]);
  if (t < T_HAND && t > T_MERCH - 0.3) a.reach = { side: 1, at: SACK_MID, amt: win(t, T_MERCH - 0.3, T_MERCH + 0.15) };
  return a;
};
const traderAct = (t: number): Act => {
  const a = track(t, [
    { t: 0, a: { pose: "hips", expr: "smug", lookAt: [MERCHANT[0], 1.5, MERCHANT[2]], turn: -0.2 } },
    { t: T_MERCH + 0.15, a: { expr: "side_eye", brow: -1 } },
    { t: T_HAND + LEADS, a: { pose: "hold", hold: "sackBig", expr: "shock" }, snap: true },
    { t: T_HAND + 0.18, a: { expr: "grin", lean: -3, bend: -2 }, dur: 8 },
    { t: T_COPPER7B - 0.05, a: { expr: "nervous", lookAt: [HORSE[0] - 1.0, 1.65, HORSE[2]], turn: 0.3 } },
    { t: T_COPPER7B + 0.35, a: { expr: "frozen_smile" } },
  ], {}, [{ t: T_HAND, kind: "squash", amp: 1.5 }, { t: T_HAND + 0.05, kind: "hop", amp: -0.3, dur: 6 }]);
  if (t > T_HAND - 0.3 && t < T_HAND) a.reach = { side: -1, at: SACK_MID, amt: win(t, T_HAND - 0.3, T_HAND - 0.05) };
  return a;
};

// ---------------- the money changer ----------------
const CK: ActKey[] = [
  // compare two coins, the touchstone, a bite, a shrug
  { t: 0, a: { mode: "cross", pose: "coin_up", side: 1, hold: "coin", hold2: "coin", expr: "side_eye", brow: -1.5, nod: 0.08, lookAt: [CHANGER[0] + 0.2, 1.22, CHANGER[2] + 0.1] } },
  { t: T_NOBODY, a: { lookAt: [CHANGER[0] + 0.32, 1.23, CHANGER[2] + 0.05], tilt: 5 } },
  { t: T_TELL, a: { lookAt: [CHANGER[0] + 0.16, 1.2, CHANGER[2] + 0.1], tilt: -4, expr: "deadpan" } },
  { t: T_SULTANS - 0.08, a: { pose: "sit_cross", hold: "coin", hold2: "coin", expr: "deadpan", lookAt: TOUCH, nod: 0.3, tilt: 0 }, dur: 6 },
  { t: T_FROM - 0.06, a: { pose: "bite", side: 1, hold: "coin", hold2: null, expr: "bite", lookAt: "cam", nod: 0 }, dur: 5 },
  { t: T_FAKESE - 0.02, a: { pose: "shrug", hold: null, expr: "nervous", brow: 2 }, dur: 6 },
  // the gold coin, the copper pours, the crash
  { t: T_AND8 - 0.08, a: { pose: "coin_up", side: -1, hold: "coinGold", hold2: null, expr: "proud", brow: 0, lookAt: [CHANGER[0] - 0.35, 1.25, CHANGER[2]] }, dur: 6 },
  { t: T_GOLD_TOSS + LEADS, a: { hold: null }, snap: true },
  { t: T_GOLD_TOSS + 0.05, a: { pose: "sit_cross", expr: "smug", lookAt: [-0.6, 1.1, -30.2] } },
  { t: T_COSTS, a: { expr: "neutral", lookAt: [-0.1, 1.15, -30.2] } },
  { t: T_HUNDRED - 0.05, a: { expr: "nervous", brow: 2.5 } },
  { t: T_COPPER8, a: { expr: "shock", brow: 3 } },
  { t: T_AVAL, a: { expr: "dazed", brow: 0 } },
  // Wait, what?
  { t: T_POP, a: { expr: "doubletake", lookAt: "cam" } },
  { t: T_WHAT + 0.3, a: { expr: "shock" } },
  // the one silver coin: digs it out, cradles it like a newborn
  { t: T_DIG, a: { pose: "coin_up", side: 1, hold: "coinSilver", expr: "awe", lookAt: [CHANGER[0] + 0.32, 1.3, CHANGER[2]] }, dur: 6 },
  { t: T_CRADLE, a: { pose: "cradle", side: 1, hold: "coinCradle", expr: "cradle_awe", lookAt: [CHANGER[0], 0.85, CHANGER[2] + 0.1], nod: 0.25 }, dur: 9 },
  { t: T_WORTH - 0.08, a: { expr: "smile_closed", nod: 0.32, tilt: -7 } },                   // nuzzles the coin
  { t: T_BECAUSE1 - 0.05, a: { expr: "proud", lookAt: "cam", nod: -0.12, tilt: 3 } },           // "because silver is RARE"
  { t: T_RARE, a: { expr: "devotion", tilt: 8, lookAt: [CHANGER[0], 0.85, CHANGER[2] + 0.1] } },
  // the decree: the copper coin to the post (silver!), back (copper), the squint
  { t: T_HIS9 - 0.1, a: { pose: "coin_up", side: 1, hold: "coin", expr: "neutral", tilt: 0, nod: 0, lookAt: DECREE }, dur: 7 },
  { t: T_NEAR, a: { expr: "awe", brow: 2 } },
  { t: T_AWAY, a: { expr: "side_eye", brow: -1.5, lookAt: "cam" } },
  { t: T_SAID - 0.45, a: { expr: "shock", brow: 2.6, nod: -0.06, turn: 0, tilt: 0, lookAt: "cam" } },  // it dawns on him: eyes WIDE
];
const CB: Beat[] = [
  { t: T_NOBODY, kind: "headShake", amp: 0.3, dur: 14 },
  { t: T_FROM, kind: "nod", amp: 1 }, { t: T_FAKESE, kind: "shrug", amp: 1.2, dur: 22 },
  { t: T_GOLD_TOSS, kind: "jolt", amp: 0.4 }, { t: T_GOLD_LAND, kind: "nod", amp: -0.8 },
  { t: T_AVAL - 0.05, kind: "jolt", amp: 1.4 }, { t: T_AVAL + 0.25, kind: "squash", amp: 1.1 },
  { t: T_POP - 0.2, kind: "doubletake", amp: 1.2, dur: 26 },
  { t: T_WHAT, kind: "jolt", amp: 1 },
  { t: T_SILVER9, kind: "browLift", amp: 1.4, dur: 16 },
  { t: T_NEAR, kind: "browLift", amp: 1.3, dur: 14 },
  { t: T_AWAY, kind: "nod", amp: -0.7 },
  { t: T_WORTH, kind: "nod", amp: 0.7 }, { t: T_BECAUSE1, kind: "browLift", amp: 1.2, dur: 12 }, { t: T_RARE, kind: "squash", amp: 0.4 },
  { t: T_SAID - 0.42, kind: "browLift", amp: 1.6, dur: 18 },
];
/** the changer's body under the pile: sinks at the crash, pops up on "Wait", rises out to the chest to cradle */
const changerHop = (t: number) => {
  if (t < T_AVAL) return 0;
  const squash = -0.06 * smooth((t - T_AVAL) / 0.2), pop = 0.16 * smooth((t - T_POP) / 0.1) - 0.05 * smooth((t - T_POP - 0.1) / 0.2);
  const rise = 0.42 * smooth((t - T_DIG + 0.2) / 0.45);
  return squash + (t > T_POP ? pop : 0) + rise;
};
const changerAct = (t: number): Act => {
  const a = track(t, CK, {}, CB);
  a.hop = (a.hop ?? 0) + changerHop(t);
  // rocks the silver coin like a newborn
  const rock = envT(t, T_CRADLE, T_CRADLE + 0.4, T_HIS9 - 0.5, T_HIS9 - 0.2);
  if (rock > 0.01) {
    const w = Math.sin((t - T_CRADLE) * 2 * Math.PI * 0.75);
    a.lean = (a.lean ?? 0) + 7 * rock * w; a.tilt = (a.tilt ?? 0) + 7 * rock * w;
    a.nod = (a.nod ?? 0) + 0.07 * rock * Math.sin((t - T_CRADLE) * 2 * Math.PI * 1.5);
    a.hop = (a.hop ?? 0) + 0.018 * rock * Math.sin((t - T_CRADLE) * 2 * Math.PI * 1.5);
  }
  // the compare: his eyes dart from coin to coin, his weight rocks from side to side, his head cocks with it
  const cmp = envT(t, T_SOON + 0.3, T_NOBODY, T_AND8 - 0.4, T_AND8 - 0.1);
  if (cmp > 0.01) {
    a.lean = (a.lean ?? 0) + 3.4 * cmp * Math.sin(((t - T_SOON) * 2 * Math.PI) / 1.7);
    a.tilt = (a.tilt ?? 0) + 4.5 * cmp * Math.sin(((t - T_SOON) * 2 * Math.PI) / 1.15);
  }
  // as the copper piles up against his one gold coin he trembles, more and more
  const shake = win(t, T_HUNDRED - 0.2, T_COPPER8 + 0.2) * (1 - win(t, T_AVAL - 0.05, T_AVAL + 0.05));
  if (shake > 0.01) { a.lean = (a.lean ?? 0) + 1.8 * shake * Math.sin(t * 2 * Math.PI * 7); a.hop = (a.hop ?? 0) + 0.006 * shake * Math.sin(t * 2 * Math.PI * 9); }
  if (t > T_NOBODY && t < T_SULTANS - 0.1) a.lookAt = Math.floor((t - T_NOBODY) / 0.3) % 2 ? [CHANGER[0] - 0.3, 1.3, CHANGER[2] + 0.08] : [CHANGER[0] + 0.3, 1.26, CHANGER[2] + 0.08];
  // the second coin rises beside the first (compare), the touchstone rub, the reach to the decree
  if (t < T_SULTANS) a.reach = { side: -1, at: [CHANGER[0] - 0.3, 1.3, CHANGER[2] + 0.08], amt: 1 };
  if (t >= T_SULTANS && t < T_FROM) {
    const rub = Math.sin((t - T_SULTANS) * 2 * Math.PI * 4.5) * 0.07;
    a.reach = { side: 1, at: [TOUCH[0] + rub, TOUCH[1] + 0.09, TOUCH[2]], amt: win(t, T_SULTANS - 0.05, T_SULTANS + 0.12) };
  }
  if (t >= T_AND8 - 0.1 && t < T_GOLD_TOSS + 0.1) a.reach = { side: -1, at: [CHANGER[0] - 0.42, 1.36, CHANGER[2] + 0.05], amt: win(t, T_AND8 - 0.1, T_GOLD_TOSS - 0.05) };
  if (t >= T_REACH0 && t < T_AWAY + 0.4) {
    const k = envT(t, T_REACH0, T_NEAR, T_AWAY, T_AWAY + 0.35);
    a.reach = { side: 1, at: [DECREE_COIN[0] + 0.04, DECREE_COIN[1] - 0.16, DECREE_COIN[2] - 0.12], amt: k };
    a.lean = (a.lean ?? 0) + 19 * k;
  }
  return a;
};
/** SEAM 2 (outgoing side) for the TRANSITIONS pass: the money changer exactly as staged at story time t (stage him with
 *  eyeOpen() during the push); pupilOf(changerPut, -1) is the screen-left pupil the lens pushes into */
export const changerPut = (t: number): Put => ({ who: T.changer, p: CHANGER, a: changerAct(t) });
export const CHANGER_EYE_SIDE = -1 as const;

// ---------------- the pourers at the balance ----------------
const POURER_A: V3 = [-1.4, 0, -29.75], POURER_B: V3 = [-1.4, 0, -29.75];
const pourerAAct = (t: number): Act => {
  const a = track(t, [
    { t: 0, a: { pose: "pour", side: 1, hold: "basket", expr: "grin", lookAt: [-0.1, 1.1, -30.2] } },
    { t: T_POURA1 + 0.1, a: { expr: "shock", lookAt: [CHANGER[0], 1.2, CHANGER[2]] } },
    { t: T_AVAL + 0.2, a: { pose: "facepalm", hold: null, expr: "pained" }, dur: 6 },
  ], {}, [{ t: T_AVAL, kind: "jolt", amp: 1 }]);
  a.k = 0.08 + 0.9 * envT(t, T_POURA0 - 0.15, T_POURA0 + 0.1, T_POURB1, T_POURB1 + 0.3);
  return a;
};
const pourerBAct = (t: number): Act => {
  const a = track(t, [
    { t: 0, a: { pose: "pour", side: 1, hold: "basket", expr: "smug", lookAt: [-0.1, 1.1, -30.2], hop: 0.18 } },
    { t: T_POURB0 - 0.2, a: { expr: "evil_grin" } },
    { t: T_POURB1 + 0.1, a: { pose: "shrug", hold: null, expr: "nervous" }, dur: 6 },
    { t: T_AVAL + 0.25, a: { expr: "tongue_out" } },
  ], {}, [{ t: T_AVAL, kind: "hop", amp: 0.6, dur: 7 }]);
  a.k = 0.08 + 0.92 * envT(t, T_POURB0 - 0.15, T_POURB0 + 0.08, T_POURB1, T_POURB1 + 0.3);
  return a;
};

// spouts of the pours, solved once from a fixed lens (a pour request must not change from frame to frame)
let spouts: { lip: V3; a: V3; b: V3 } | null = null;
const SPOUTS = () => spouts ??= {
  lip: tipAt(camInfoOf(TAX_VIEW), { who: T.farmer, p: FARMER, a: farmerAct(T_POUR0 + 0.2) }, T_POUR0 + 0.2),
  // the pourers stand just off the left edge; their baskets are tipped up high so the copper ARCS down into the pan
  // (a spout below the pan's lip sent the coins skidding along it, unseen)
  a: v3.add(tipAt(camInfoOf(SCALE_VIEW), { who: crowd(9, "village"), p: POURER_A, a: pourerAAct(T_POURA0 + 0.15) }, T_POURA0 + 0.15), [0.15, 0.4, 0]),
  b: v3.add(tipAt(camInfoOf(SCALE_VIEW), { who: crowd(10, "village"), p: POURER_B, a: pourerBAct(T_POURB0 + 0.1) }, T_POURB0 + 0.1), [0.2, 0.55, 0]),
};
// ---------------- life in the lane and the chowk ----------------
const KID_A: V3 = PT("village", "kidPathA"), KID_B: V3 = PT("village", "kidPathB");
const QUEUE = Array.from({ length: 8 }, (_, i) => M("village", `queue${i + 1}`));
/** the north path as a polyline (fields -> chowk) and its length */
const QLEN = QUEUE.slice(1).reduce((a, q, i) => a + Math.hypot(q[0] - QUEUE[i][0], q[2] - QUEUE[i][2]), 0);
const QUEUE_N = 18;
/** villager i of the line at story time t: spaced 2.6 m along the path, walking in at 0.75 m/s (the head of the line
 *  reaches the chowk as the line ends; nobody wraps round) */
const queueAt = (t: number, i: number): V3 => {
  let s = Math.max(0, Math.min(QLEN - 0.5, QLEN - 1 - i * 2.6 + (t - T_L7E) * 0.75));
  for (let k = 0; k < QUEUE.length - 1; k++) {
    const a = QUEUE[k], b = QUEUE[k + 1], L = Math.hypot(b[0] - a[0], b[2] - a[2]);
    if (s <= L) { const u = s / L, side = 0.35 * Math.sin(i * 2.3); return [a[0] + (b[0] - a[0]) * u + side * 0.5, 0, a[2] + (b[2] - a[2]) * u]; }
    s -= L;
  }
  return QUEUE[QUEUE.length - 1];
};
/** forge smoke over the other villages out on the plain (north, round the horizon) */
const PLAIN_SMOKE: V3[] = [[-22, 0, -62], [-34, 0, -78], [-15, 0, -92], [18, 0, -66], [31, 0, -86], [44, 0, -58], [-48, 0, -56], [-62, 0, -94], [9, 0, -112],
  [-31, 0, -124], [56, 0, -112], [26, 0, -142], [-72, 0, -128], [72, 0, -82], [-8, 0, -158], [46, 0, -172], [-44, 0, -176], [88, 0, -140]];

// =====================================================================================================================
// STAGE
// =====================================================================================================================
export const stage = (shot: ShotDef, t: number, f: number, cam: CamInfo, out: Stage) => {
  void shot;
  // ---------------- 2.1 the coin, the forger ----------------
  const sm = act(out, cam, t, smithPut(t));
  if (t < T_SMACK) {
    const p = villageCoin(t);
    hero(out, { p, metal: "copper", d: 0.15, face: "cam", flipDeg: (t - T_APEX) * 900, slot: 0 });
    goldTrail(out, villageCoin(t - 0.07), p, 0.06, t, cam, { gain: 2.2 });
    energy(out, p, t, cam, { h: 0.35, r: 0.08, n: 4, gain: 1.4, seed: 3 });
  } else if (t < T_VERY2 && sm.fo?.hold === "coin") heroOnTip(out, cam, sm, { slot: 0 });
  if (t >= T_SMACK && t < T_SMACK + 0.6) {
    const L = landPoint();
    puffs(out, [L[0], L[1] - 0.1, L[2] + 0.1], 0.32, t, T_SMACK, { n: 5, seed: 2, dur: 0.5 });
    ting(out, toLens(cam, L, 0.1), 0.28, t, T_SMACK + 0.02, { seed: 4 });
  }
  // every smithy: the hammer on the beat, sparks on the anvil, the forge glowing, bellows (the set pumps them)
  for (const s of SMITHS) {
    act(out, cam, t, { who: s.who, p: s.p, a: laneSmithAct(t, s) });
    const ph = beatPhase(f, s.off), n = Math.floor(ph), tStrike = (f - (ph - n) * BEAT) / FPS;
    if (t - tStrike < 0.6) sparks(out, [ANVIL(s.k)[0], ANVIL(s.k)[1] + 0.06, ANVIL(s.k)[2]], t, cam, { t0: tStrike, n: 14, speed: 1.2, size: 0.03, seed: s.k * 13 + n, light: false });
  }
  if (sm.fo?.pose === "hammer" && t > T_VERY + 0.3) {
    const ph = beatPhase(f, 0), n = Math.floor(ph), tStrike = (f - (ph - n) * BEAT) / FPS;
    if (t - tStrike < 0.6) sparks(out, [ANVIL(1)[0], ANVIL(1)[1] + 0.06, ANVIL(1)[2]], t, cam, { t0: tStrike, n: 18, speed: 1.3, size: 0.032, seed: 7 + n });
  }
  for (const h of [1, 2]) act(out, cam, t, { who: crowd(h + 2, "village"), p: M("village", `helper${h}`), a: { mode: "squat", pose: "drum", k: (t * 1.5 + h * 0.3) % 1, expr: "puffed" }, idle: "extra" });
  // kids carrying copper pots in to be melted
  const ku = clamp01((t - T_GOLDSMITH) / 3.4);
  if (ku > 0 && ku < 1) act(out, cam, t, { who: T.villageKid, p: [KID_A[0] + (KID_B[0] - KID_A[0]) * ku, 0, KID_A[2] + (KID_B[2] - KID_A[2]) * ku], a: { mode: "stroll", phase: (t * 2.2) % 1, pose: "carry_head", hold: "potHead", expr: "grin" } });
  const k2 = clamp01((t - T_EVERY) / 4.2);
  act(out, cam, t, { who: { ...T.villageKid, id: "kidB", i: 31, okey: "villageKid" }, p: [1.2, 0, 24.5 - 8.5 * k2], a: { mode: k2 > 0 && k2 < 1 ? "stroll" : "stand", phase: (t * 2.3 + 0.4) % 1, pose: "carry_head", hold: "potStackHead", expr: "smile" } });
  act(out, cam, t, { who: T.woman, p: [1.7, 0, 22.4 - 2.2 * clamp01((t - T_EVERY) / 4)], a: { mode: "stroll", phase: (t * 1.7) % 1, pose: "carry_head", hold: "basketHead", expr: "smile" } });
  // ---------------- 2.2 the tax point ----------------
  const fa = act(out, cam, t, { who: T.farmer, p: FARMER, a: farmerAct(t) });
  if (t > T_POUR0 - 0.4 && f < Fs(T_POUR1) + 400) {
    pour(out, { from: SPOUTS().lip, to: [TAX_SHEET[0], TAX_SHEET[1], TAX_SHEET[2]], t0: T_POUR0, t1: T_POUR1, count: 170, spread: 0.34, pileH: 0.15, metal: "copper", spout: 0.1, seed: 4 });
    void fa;
  }
  if (t > T_POUR1 - 0.2) steam(out, [TAX_SHEET[0], TAX_SHEET[1] + 0.12, TAX_SHEET[2]], 0.5, t, { seed: 5, k: 0.9 * win(t, T_POUR1 - 0.2, T_POUR1 + 0.5), n: 4 });
  const tx = act(out, cam, t, { who: T.taxman, p: TAXMAN, a: taxmanAct(t) });
  if (tx.fo?.pose === "juggle" && tx.fo.hold === "coin") {
    const p = heroOnTip(out, cam, tx, { slot: 1, heat: 0.85 });
    steam(out, [p[0], p[1] + 0.03, p[2]], 0.3, t, { seed: 9, k: 1, n: 3 });
  }
  if (t > T_JUG0 && t < T_L7E + 0.3) sweat(out, [TAXMAN[0] + 0.2, 1.45, TAXMAN[2] + 0.05], t, cam, { t0: T_JUG0 + 0.1, side: 1, size: 0.09, mode: "fly", n: 3, dur: 0.55 });
  act(out, cam, t, { who: T.scribe, p: SCRIBE, a: scribeAct(t) });
  // ---------------- 2.2 the horse trader, the merchant, the horse ----------------
  const mer = act(out, cam, t, { who: T.merchant, p: MERCHANT, a: merchantAct(t) });
  const tra = act(out, cam, t, { who: T.trader, p: TRADER, a: traderAct(t) });
  void mer;
  const sackAt: V3 = t < T_HAND ? SACK_MID : tipWorld(cam, tra);
  const eyeOn = t > T_WITH7 - 0.1;
  // the head swings round to the lens with a little overshoot, the eye slides to the sack, the near ear flicks twice
  const tu = (t - T_TURN) * FPS, turn = tu <= 0 ? 0 : tu < 6 ? smooth(tu / 6) * 1.12 : 1 + 0.12 * Math.exp(-(tu - 6) / 3) * Math.cos((tu - 6) * 0.8);
  horseCue(out, cam, { p: HORSE, yaw: HORSE_YAW, t, gait: t > T_COPPER7B + 0.6 ? "idle2" : "idle", expr: eyeOn ? "sideEye" : "calm", lookAt: eyeOn ? sackAt : undefined, blink: 0,
    headTurn: turn * (1 - win(t, T_VILLAGES - 0.2, T_VILLAGES + 0.3)), earFlick: [T_TURN + 0.28, T_COPPER7B + 0.2], eyeK: 1.8 });
  // ---------------- the queue on the north path, the chowk's life ----------------
  // the line of villagers coming in from the fields with their copper: baskets, sacks and pots on their heads, walking
  // in step down the north path into the chowk
  if (t > T_HORSES && t < T_L7E + 0.5) for (let i = 0; i < QUEUE_N; i++) {
    const p = queueAt(t, i), loads = ["basketHead", "sackHead", "basketHead", "potHead"] as const;
    act(out, cam, t, { who: crowd(i, "queue"), p, a: { mode: "stroll", phase: (t * 1.6 + hh(i, 3)) % 1, pose: "carry_head", hold: loads[i % 4], expr: i % 3 ? "smile" : "neutral" }, idle: "extra" });
  }
  act(out, cam, t, { who: crowd(5, "village"), p: M("village", "carter"), a: { expr: "smile" }, idle: "extra" });
  // dozens of smoke columns: the lane's forges (the set), the chowk's hearths and, out on the plain, the forges of
  // every other village (they all mint now)
  for (const [i, p] of ([[-11.5, 4.6, -33.5], [10.8, 4.4, -35.5], [-13.5, 4.2, -24.5], [12.5, 4.0, -17.5], [5.0, 5.2, -41.5], [-5.5, 5.0, -43.0], [15.5, 4.2, -29.0], [-16.0, 4.0, -12.0]] as V3[]).entries())
    smokePlume(out, p, t, 40 + i * 3, { h: 10, w: 2.4, dark: true });
  if (f > F_ROOF - 10 && f < F_JUG + 24) for (const [i, p] of PLAIN_SMOKE.entries())
    smokePlume(out, p, t, 70 + i * 5, { h: 15 + 7 * hh(i, 5), w: 3.6 + 1.6 * hh(i, 7), dark: i % 3 !== 0 });
  // ---------------- 2.3 - 2.6 the money changer ----------------
  const eyePush = f >= F_EYE - 2;
  const cput = changerPut(t), ch = act(out, cam, t, eyePush ? eyeOpen(cput) : cput);
  if (eyePush) eyeMacro(out, cam, ch, -1, smooth((f - F_EYE - 12) / 8));
  // the gold coin flipped into the left pan, then riding the pan
  if (t >= T_GOLD_TOSS && t < T_GOLD_LAND) {
    const from = tipAt(cam, changerPut(T_GOLD_TOSS - 1 / FPS), T_GOLD_TOSS - 1 / FPS), to = balancePanAt(-1, T_GOLD_LAND);
    hero(out, { p: hopAt(from, [to[0], to[1] + 0.03, to[2]], T_GOLD_TOSS, T_GOLD_LAND, t, 7), metal: "gold", d: 0.11, face: "cam", flipDeg: (t - T_GOLD_TOSS) * 1500, slot: 2 });
  } else if (t >= T_GOLD_LAND && t < T_AVAL + 0.3) {
    const pan = balancePanAt(-1, t);
    // (it leans at the front of the pan, clear of the awning pole the balance hangs beside)
    hero(out, { p: [pan[0] + 0.03, pan[1] + 0.07, pan[2] + 0.085], metal: "gold", d: 0.13, face: "cam", tilt: 38, slot: 2, glow: 0.45 });
    if (t < T_GOLD_LAND + 0.5) ting(out, [pan[0], pan[1] + 0.1, pan[2] + 0.05], 0.22, t, T_GOLD_LAND + 0.03, { seed: 6 });
    // alone on its pan it glints, again and again, until the copper starts to pour
    const gk = envT(t, T_GOLD_LAND + 0.08, T_GOLD_LAND + 0.15, T_POURA0 + 0.1, T_POURA0 + 0.3) * (0.55 + 0.45 * Math.sin((t - T_GOLD_LAND) * 2 * Math.PI * 2.2));
    if (gk > 0.03) glint(out, [pan[0] + 0.07, pan[1] + 0.12, pan[2] + 0.12], 0.2, gk, { gain: 4.5 });
  }
  // the copper: a basket, then a whole sack, onto the right pan (the pile rides the pan as it crashes)
  const panC0 = balancePanAt(1, T_POURA0), shiftC = (tt: number) => v3.sub(balancePanAt(1, tt), panC0);
  if (t > T_POURA0 - 0.3 && t < T_AVAL + 1.6) {
    pour(out, { from: SPOUTS().a, to: [panC0[0], panC0[1] + 0.01, panC0[2]], t0: T_POURA0, t1: T_POURA1, count: 55, spread: 0.12, pileH: 0.08, metal: "copper", spout: 0.06, seed: 11, shift: shiftC });
    pour(out, { from: SPOUTS().b, to: [panC0[0], panC0[1] + 0.06, panC0[2]], t0: T_POURB0, t1: T_POURB1, count: 150, spread: 0.16, pileH: 0.16, metal: "copper", spout: 0.12, seed: 12, arc: 0.1, shift: shiftC });
  }
  if (t > T_AVAL - 0.1) {
    const crash = balancePanAt(1, T_AVAL + 0.1);
    avalanche(out, { p: [CHANGER[0], CHANGER[1], CHANGER[2] + 0.18], t0: T_AVAL, dur: 0.5, r: 1.0, h: 0.66, from: [crash[0] + 0.2, crash[1] + 0.9, crash[2]], count: 2400, spill: 90, seed: 23 });
  }
  if (t > T_POP - 0.05 && t < T_POP + 2.6) shed(out, { p: [CHANGER[0], 1.62 + changerHop(T_POP + 0.2) - 0.1, CHANGER[2] + 0.06], t0: T_POP, n: 8, r: 0.14, floor: 0.9, seed: 8 });
  if (t > T_HUNDRED && t < T_AVAL) sweat(out, [CHANGER[0] + 0.22, 1.42, CHANGER[2] + 0.06], t, cam, { t0: T_HUNDRED + 0.05, side: 1, size: 0.1, mode: "bead", dur: 0.9 });
  // the touchstone's streak, the cradled silver coin's halo, the decree's shimmer
  if (t > T_SULTANS && t < T_FROM) glint(out, [TOUCH[0], TOUCH[1] + 0.05, TOUCH[2] + 0.04], 0.12, 0.5 + 0.5 * Math.sin(t * 40), { gain: 2.5 });
  if (ch.fo?.pose === "cradle" || (t > T_DIG && t < T_HIS9 - 0.2)) {
    const p = toLens(cam, tipWorld(cam, ch), 0.06);
    const k = win(t, T_DIG + 0.1, T_DIG + 0.5) * (1 - win(t, T_HIS9 - 0.4, T_HIS9 - 0.15));
    if (k > 0.02) {
      aura(out, [p[0], p[1], p[2] - 0.12], 0.42 * k, t, { col: "#fff2c8", gain: 0.75 * k, rays: 10 });
      if (Math.floor(t * 6) % 2 === 0) glint(out, [p[0] + 0.1, p[1] + 0.12, p[2]], 0.12, k, { gain: 3 });
    }
  }
  if (t > T_HIS9 - 0.1 && t < T_L9E + 0.4 && ch.fo?.hold === "coin")
    heroOnTip(out, cam, ch, { slot: 0, shimmer: { t0: T_NEAR, dur: 0.35, hold: Math.max(0.1, T_AWAY - T_NEAR - 0.35), fade: 0.35, energy: true } });
  // the two pourers at the balance
  act(out, cam, t, { who: crowd(9, "village"), p: POURER_A, a: pourerAAct(t) });

  void sackAt; void listenBeats; void jingle; void streak; void cardPoint; void special; void light2D; void PROPS; void follow; void crane; void full; void lerpN; void cam2;
};
