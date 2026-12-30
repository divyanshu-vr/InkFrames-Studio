// TEA: shots 7, 8, 9 (tea_late: Phalke stops at the restaurant for tea, stares at the slim cook with delicate hands,
// "five rupees a month"; MATCH 1 out into the yard) and 20 (IRIS 2 in: the new cook with the huge moustache; ends on
// "heroine" and loops into shot 1). Owner SCENE-TEA (FOUNDATION: final cameras and lenses, PLACEHOLDER staging).
//   7-8    the tea master creeping; on "delicate" Phalke turns round on the bench (front -> back card), HIS OWN hands
//          rise into the finger-frame (toon.ts "fingerframe" rear) and the camera pushes in over his shoulder (OVER8:
//          the cook's face seen through his hands); THEN the silver comes up inside the frame on "queen"
//   9      hands down, normal colour (coins, bite, cloth); the camera settles onto tea_frame exactly at MATCH 1's
//          centre (the cook's FACE where the queen's face is: sets/qmasters.ts cookPairs)
//   20     the tea master from the iris (the cup spot unchanged), then the same turn, hands, push (OVER20), silver
import type { Key, Dof } from "../camkit";
import { LENS_PX } from "../camkit";
import type { ShotDef } from "../shots";
import type { Stage, CamInfo } from "../cast";
import { BEATS, shotByLabel } from "../shots";
import { TOTAL } from "../timing";
import { F, V, hold, pushTo, aimed, SLOW } from "./shotkit";
import { COOK_FACE } from "../sets/qmasters";
import type { V3 } from "../sets/types";
import { FPS } from "../timing";
import { MK, camOf } from "./qblock";
import { PT, act, handWorld, release, special, viewOf } from "./kit";
import type { Put } from "./kit";
import { track } from "./anim";
import type { ActKey, Beat } from "./anim";
import { Q } from "../qcast";
import { propCard } from "../props";
import { step16 } from "../silver";
import { flight, coinAt } from "../coins";
import { steam, impact } from "../fx2";
import { crowned, noTowel, handSilver, cupSaucer, serveCup, clothAt } from "./tea_fx";

const S7 = shotByLabel("7"), S10 = shotByLabel("10"), S20 = shotByLabel("20");
const S8 = shotByLabel("8"), S9 = shotByLabel("9");
const TEA = V("tea", "tea"), FRAME = V("tea", "tea_frame");
const COOK = MK("tea", "cook");
/** the centre of Phalke's own finger-frame (rear "fingerframe" k 1 at PH_AT, probed: the mid point of his two L hands) */
const FRC: V3 = [0.35, 1.311, -0.951];
/** OVER THE SHOULDER: the lens 6.6 m out on the line from a point of the cook's face through FRC (so the frame sits round
 *  the face), that point at screen spot `spot`; the look distance stays the masters' (6.08) so TEA -> OVER -> FRAME
 *  each read as pushes (shotkit sizeOf): the real tightening is 7.73 -> 6.6 m (1.17x), then 6.6 -> 6.04 (1.09x) */
const over = (aim: V3, spot: [number, number], look = 6.08) => {
  const d = [FRC[0] - aim[0], FRC[1] - aim[1], FRC[2] - aim[2]], n = Math.hypot(d[0], d[1], d[2]);
  return aimed([aim[0] + (d[0] / n) * 6.6, aim[1] + (d[1] / n) * 6.6, aim[2] + (d[2] / n) * 6.6], aim, spot, TEA.fov ?? 30, look);
};
const OVER8 = over([COOK[0], COOK[1] + 1.3, COOK[2]], [0.53, 0.4]), OVER20 = over([COOK[0], COOK[1] + 1.38, COOK[2]], [0.53, 0.4], 5.95);
const M10 = S10.a, P0 = M10 - 30 - 110;
/** 8: the turn on "delicate", the hands up over 22 f, the push over 46 f landing a frame before the silver on "queen" */
const F_TURN8 = F(BEATS["8.delicate"]) - 4, F_UP8 = F_TURN8 + 9, F_SIL8 = F(BEATS["8.queen"]);
/** 20: the turn after "look", the hands up through "might", the push landing just before the silver on "heroine" */
const F_TURN20 = F(BEATS["20.look"]) + 3, F_UP20 = F_TURN20 + 9, F_SIL20 = F(BEATS["20.heroine"]) - 4;
const cam8 = pushTo(hold(TEA, P0, SLOW / 2), OVER8, F_SIL8 - 1, 46, { rate: SLOW / 2 });
const cam79 = pushTo(cam8, FRAME, M10 - 30, 45, { land: M10, rate: SLOW / 4 });
const cam20 = pushTo(hold(TEA, TOTAL - 1 - 110, SLOW / 2), OVER20, F_SIL20 - 2, 46, { rate: SLOW / 2 });
export const CAMS: Record<number, Key[]> = {
  7: [{ f: S7.a, s: cam79 }], 8: [{ f: shotByLabel("8").a, s: cam79 }], 9: [{ f: shotByLabel("9").a, s: cam79 }],
  20: [{ f: S20.a, s: cam20 }],
};
const CUP = PT("tea", "cup");
/** the cup in focus (talk lens), the pull to the cook on "cook" */
export const DOF: Dof[] = [
  { f: S7.a, cInf: LENS_PX.talk, focus: () => CUP },
  { f: F(BEATS["8.cook"]) - 8, dur: 16, cInf: LENS_PX.talk, focus: () => COOK_FACE },
  { f: S20.a, cInf: LENS_PX.talk, focus: () => CUP },
  { f: F(BEATS["20.cook"]) - 8, dur: 16, cInf: LENS_PX.talk, focus: () => COOK_FACE },
];

// ---------------- STAGING-TEA: the acting ----------------
const W = (k: string) => BEATS[k], fr = (f: number) => f / FPS;
const ramp = (f: number, a: number, n: number) => Math.max(0, Math.min(1, (f - a) / n));
const SEAT = MK("tea", "phalke");
/** Phalke's card sits 0.17 m behind the seat mark so the marble table top hides his crossed knees */
// ... and 0.17 m to the bench's left end (bench x -0.35..0.2): at the seat mark his turban sat inside the finger-frame's
// silver rect (and in front of the cook's face) through the lens line x 0.45
const PH_AT: V3 = [SEAT[0] - 0.17, SEAT[1], SEAT[2] - 0.17];
const PH_FACE: V3 = [PH_AT[0], PH_AT[1] + 0.68, PH_AT[2]];
const NEXT_FACE: V3 = [COOK[0], COOK[1] + 1.52, COOK[2]];
/** the cup stands on the marble just in front of the set's stand-in box; the cushion lands to its right, further back */
const CUP_AT: V3 = [CUP[0], 0.82, -0.66];
const CUSH_AT: V3 = [0.62, 0.82, -0.9];
const F_DROP = F(W("7.stops")), F_REL = F_DROP - 5;
const F_SERVE = F(W("7.tea")) - 13, F_SET = F(W("7.tea"));
/** Phalke's facing (world yaw) in 8, 9, 20: toward the lens, turning round to the stove (null = the plain front card) */
const YAW_FRONT = Math.atan2(TEA.pos[0] - PH_AT[0], TEA.pos[2] - PH_AT[2]), YAW_COOK = Math.atan2(COOK[0] - PH_AT[0], COOK[2] - PH_AT[2]);
const facingAt = (id: number, f: number): number | null => {
  const f0 = id === 8 ? F_TURN8 : id === 20 ? F_TURN20 : null;
  if (id === 9) return YAW_COOK;
  if (f0 === null || f < f0) return null;
  const u = ramp(f, f0, 9), e = u * u * (3 - 2 * u);
  return YAW_FRONT + (YAW_COOK - YAW_FRONT) * e;
};
/** his hands: up into the frame (8, 20), down as 9 starts; the silver inside it once the push has landed (8, 20 only) */
const F_DOWN = S9.a + 2;
const handK = (id: number, f: number) => id === 8 ? ramp(f, F_UP8, 22) : id === 20 ? ramp(f, F_UP20, 22) : id === 9 ? 1 - ramp(f, F_DOWN, 9) : 0;
const silverK = (id: number, f: number) => id === 8 ? ramp(f, F_SIL8, 4) : id === 20 ? ramp(f, F_SIL20, 4) : 0;
/** SOUND: the clonk of the tiara, the cup on the saucer, the five coins, the bite (film frames) */
const COIN_F = [0, 1, 2, 3, 4].map((i) => F(W("9.five")) - 2 + 5 * i), COIN_LAST = COIN_F[4], COIN_FLY = 10;
export const TEA_T = { clonk: F_DROP, cup: F_SET, coins: COIN_F, bite: F(W("9.rupees")), silver: [F_SIL8, F_SIL20] };

const PH_KEYS: ActKey[] = [
  // 7: drops onto the bench, the tiara still on his palms; it goes down on the table; the tea arrives
  { t: fr(S7.a - 4), a: { mode: "sit", pose: "hold", hold: null, expr: "sad", hop: 0.2, lookY: 0.35, look: 0.3 }, snap: true },
  { t: fr(S7.a + 2), a: { hop: 0 }, dur: 4 },
  { t: fr(F_REL + 1), a: { pose: "stand" }, dur: 5 },
  { t: W("7.tea") - 0.1, a: { lookAt: CUP_AT, expr: "sad" }, dur: 6 },
  // 8: the hand stops halfway to the cup; the stare (over his shoulder at the stove); on "delicate" he turns round on
  // the bench to face the cook, the hands drop to the lap (fingerframe k 0) and rise into the frame (handK); "Found my queen"
  { t: W("8.touch") - 0.3, a: { pose: "out", side: 1, reach: { side: 1, at: CUP_AT, amt: 0.5 } }, dur: 9 },
  { t: W("8.staring") - 0.25, a: { lookAt: COOK_FACE, expr: "awe" }, dur: 6 },
  { t: fr(F_TURN8), a: { pose: "fingerframe", side: 1, k: 0, reach: null }, dur: 7 },
  { t: W("8.found") - 0.08, a: { talk: true }, dur: 6 },
  { t: fr(S8.b - 1), a: { talk: false } },
  // 9: the hands come down (still facing the stove); "yes"
  { t: fr(F_DOWN + 9), a: { pose: "stand", k: 0 }, dur: 6 },
  { t: W("9.yes"), a: { expr: "smile" }, dur: 6 },
  // "five rupees": his hand out toward the stove, flicking the coins one by one across into the cook's palm
  { t: W("9.five") - 0.6, a: { pose: "out", side: 1, reach: { side: 1, at: [COOK[0], 1.05, COOK[2]], amt: 0.45 }, talk: true, expr: "talk_smile" }, dur: 6 },
  { t: fr(COIN_LAST + 3), a: { pose: "stand", reach: null, talk: false, expr: "smile" }, dur: 6 },
  // 20: the tea untouched, the same table; the stare at the new cook, the turn, the hands
  { t: fr(S20.a - 4), a: { mode: "sit", pose: "stand", hold: null, reach: null, talk: false, hop: 0, expr: "neutral", lookAt: CUP_AT }, snap: true },
  { t: W("20.look") - 0.1, a: { lookAt: NEXT_FACE, expr: "awe" }, dur: 6 },
  { t: fr(F_TURN20), a: { pose: "fingerframe", side: 1, k: 0, reach: null }, dur: 7 },
];
const PH_BEATS: Beat[] = [{ t: fr(S7.a + 4), kind: "squash", amp: 0.5 }, { t: W("8.touch"), kind: "jolt", amp: 0.2 },
  { t: fr(F_TURN8 + 5), kind: "squash", amp: 0.25 }, { t: fr(F_TURN20 + 5), kind: "squash", amp: 0.25 }];

const COOK_KEYS: ActKey[] = [
  { t: 0, a: { pose: "stir", rate: 1.1, hold: null, expr: "serene", lookY: 0.6 } },
  // "Delicate hands": a cup set on a saucer, the little finger out
  { t: W("8.delicate") - 0.1, a: { pose: "finger", side: 1, hold: "steamCup", k: 0, rate: 0, lookY: 0.35 }, dur: 6 },
  { t: W("8.queen"), a: { lookY: 0, nod: -0.05, expr: "serene" }, dur: 4 },
  // 9: "yes": looks up at Phalke, nods; the coins into the palm; the bite; the cloth off the shoulder
  { t: W("9.yes") - 0.1, a: { lookAt: PH_FACE, nod: 0, expr: "neutral" }, dur: 5 },
  { t: W("9.five") - 0.55, a: { pose: "catch", side: 1, hold: null, k: 0, expr: "serene", lookAt: [COOK[0] + 0.2, 1.0, COOK[2] + 0.1] }, dur: 6 },
  { t: W("9.rupees") - 0.03, a: { pose: "bite", side: 1, hold: "coinSilver", expr: "bite", lookAt: PH_FACE }, dur: 3 },
  { t: W("9.month"), a: { pose: "out", side: -1, hold: null, expr: "serene" }, dur: 4 },
  // MATCH 1 (normal colour, no frame): chin up, at us; the face dissolves into the queen's
  { t: W("9.month") + 0.2, a: { expr: "proud", nod: -0.08, lookAt: "cam" }, dur: 4 },
];
const COOK_BEATS: Beat[] = [{ t: W("9.yes") + 0.1, kind: "nod", amp: 0.7 }, { t: W("9.rupees") + 0.2, kind: "nod", amp: 0.5 }];
const NEXT_KEYS: ActKey[] = [
  { t: 0, a: { pose: "stir", rate: 0.9, hold: null, expr: "neutral", lookY: 0.6 } },
  // feels the stare and looks up
  { t: W("20.cook") - 0.05, a: { rate: 0, lookY: 0, lookAt: PH_FACE, expr: "nervous" }, dur: 4 },
  // the hands fly to the moustache
  { t: W("20.might") + 0.12, a: { pose: "cover", k: 1, expr: "shock" }, dur: 4 },
  // the heroine: still covering the moustache, eyes wide at us (the user's note)
  { t: fr(F_SIL20) - 0.03, a: { k: 1, lookAt: "cam", expr: "shock" }, dur: 3 },
];
const NEXT_BEATS: Beat[] = [{ t: W("20.cook") + 0.15, kind: "doubletake", amp: 1 }];

const CUSH = propCard("tiaraCushion");
const CUSH_S = CUSH.s * 0.8;

export const stage = (shot: ShotDef, t: number, f: number, camI: CamInfo, out: Stage) => {
  const id = shot.id;
  // Phalke at the marble table (a front sit card)
  // in 8, 9 and 20 he turns round to the stove (profile, then the back card) and HIS OWN hands make the frame (the k
  // of pose "fingerframe" = handK)
  const phPut = (tt: number, ff = f): Put => {
    const a0 = track(tt, PH_KEYS, {}, PH_BEATS), a = a0.pose === "fingerframe" ? { ...a0, k: handK(id, ff) } : a0, fy = facingAt(id, ff);
    if (fy === null) return { who: Q.phalke, p: PH_AT, a };
    const v = viewOf(camI, PH_AT, fy);
    if (v.view === "back") return { who: Q.phalke, p: PH_AT, a: { ...a, sideView: false }, fo: { rear: true } };
    if (v.view === "side") return { who: Q.phalke, p: PH_AT, a: { ...a, sideView: true, sideMode: "sit" }, mirror: v.dir < 0 };
    return { who: Q.phalke, p: PH_AT, a: { ...a, sideView: false } };
  };
  const ph = act(out, camI, t, phPut(t));

  // the tiara on its cushion (7-9): in his hands, set down on the table ("stops"), then forgotten there
  if (id !== 20) {
    let cp: V3;
    if (f < F_REL) {
      const hL = handWorld(camI, ph, -1), hR = handWorld(camI, ph, 1);
      cp = [(hL[0] + hR[0]) / 2, (hL[1] + hR[1]) / 2 - 0.05, (hL[2] + hR[2]) / 2 + 0.07];
    } else {
      const a = release(camI, phPut(fr(F_REL), F_REL), fr(F_REL), -1).p, b = release(camI, phPut(fr(F_REL), F_REL), fr(F_REL), 1).p;
      const r: V3 = [(a[0] + b[0]) / 2, (a[1] + b[1]) / 2 - 0.05, (a[2] + b[2]) / 2 + 0.07];
      const u = ramp(f, F_REL, F_DROP - F_REL);
      cp = [r[0] + (CUSH_AT[0] - r[0]) * u, r[1] + (CUSH_AT[1] - r[1]) * u * u + 0.08 * Math.sin(Math.PI * u), r[2] + (CUSH_AT[2] - r[2]) * u];
    }
    out.places.push(special(camI, CUSH.key, CUSH.card, CUSH.draw, cp[0], cp[1], cp[2], CUSH_S, { shadow: false }));
    impact(out, [CUSH_AT[0], CUSH_AT[1] + 0.1, CUSH_AT[2] + 0.05], 0.4, t, fr(F_DROP));
  }

  // the tea: a hand sets it down (7), it stands steaming, forgotten (8, 9, 20)
  if (id === 7) serveCup(out, camI, CUP_AT, ramp(f, F_SERVE, 12), ramp(f, F_SET, 12));
  if (id !== 7 || f > F_SET) {
    cupSaucer(out, camI, CUP_AT);
    steam(out, [CUP_AT[0], CUP_AT[1] + 0.14, CUP_AT[2] + 0.02], 0.2, t, { seed: 3 });
  }

  // the finger-frame and the silver inside it
  const kS = silverK(id, f);
  if (kS > 0) handSilver(out, camOf(CAMS[id], id, f), handWorld(camI, ph, -1), handWorld(camI, ph, 1), kS);
  const queen = kS > 0.3, ts = kS > 0 ? step16(t) : t;

  if (id === 20) {
    act(out, camI, ts, { who: queen ? crowned(Q.nextCook) : Q.nextCook, p: COOK, a: track(ts, NEXT_KEYS, {}, NEXT_BEATS) });
    return;
  }
  // the cook at the stove (7-9)
  const month = f >= F(W("9.month"));
  const who = queen ? crowned(Q.cook, !month) : month ? noTowel(Q.cook) : Q.cook;
  const ck = act(out, camI, ts, { who, p: COOK, a: track(ts, COOK_KEYS, {}, COOK_BEATS) });
  // five silver rupees flicked one by one from Phalke's hand across into the cook's palm, a little stack; the last one
  // goes to his teeth. Each flight starts where his hand was at its release frame (so the arc never jitters).
  if (id === 9) {
    const palm = handWorld(camI, ck, 1), fb = F(W("9.rupees"));
    COIN_F.forEach((fl, i) => {
      if (f >= fl - COIN_FLY && f < fl) {
        const h0 = release(camI, phPut(fr(fl - COIN_FLY), fl - COIN_FLY), fr(fl - COIN_FLY), 1).p;
        flight(out, { t0: fr(fl - COIN_FLY), p0: [h0[0], h0[1] + 0.03, h0[2]], to: [palm[0], palm[1] + 0.02 + 0.012 * i, palm[2] + 0.02], t1: fr(fl), end: "vanish", metal: "silver", d: 0.07, spin: 3 });
      }
      if (f >= fl && f < fb) coinAt(out, { p: [palm[0], palm[1] + 0.02 + 0.012 * i, palm[2] + 0.02], metal: "silver", d: 0.07, face: "up" });
    });
    if (month) clothAt(out, camI, handWorld(camI, ck, -1));
  }
};
