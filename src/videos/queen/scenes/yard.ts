// YARD: shots 2, 3 (yard_morning: Phalke's open-air studio, the empty throne, "the king... now he needs a queen"),
// 10 (MATCH 1 from the tea shop: the cook IS the queen, yard_close), 11 -> 12a -> 12b -> 13 (ONE continuous take: the
// father, the bench, TIME 16 into yard_late, the shave, the pull-back into the camera's rectangle = MATCH 2).
// Owner SCENE-YARD (cameras) / STAGING-YARD-2 (round 3, the final acting on the real set).
//   2-3      the yard master from IRIS 1, one slow push (1.18x) toward the empty throne, ending before CUT_LANE
//   10       yard_close exact at the match centre (pinned), then a 1.15x push up toward the bubble point after the pin
//   11-13    ONE camera fn: the master holds while the father storms in; from his twirl it glides in (pan, 1.71x over
//            114 f) to `yard_bench` as the pair argue and sit; from 1200 it drifts on (pan) to the hook's own framing
//            `yard_close`, landing 2 f before "Off"; the swipe plays live; from "The camera rolls" it pulls back
//            (reveal) to `yard_rect`, exact at MATCH 2's centre (pinInto 14: ease 4, catch 4)
// STAGING (word-anchored; every spot from the set's MARKS / POINTS): the queen always sits on her mark (MATCH 1 / IRIS 1
// measure her face there); Phalke stands on his mark in 1-3, 10-11 (IRIS 2 opens on him). 11: the father enters from
// `fatherIn` behind the crew (the camera box and two people hide him a few frames), pops the bubble, twirls on
// "alive", steps in to `fatherTalk`: two profiles, lip-synced; on "dead" his stick points at Phalke's moustache and
// Phalke covers it. 12a: both back up and sit (sitDown) on bench1 / bench2; Phalke offers his one cup and talks with
// his hands, the father's arms crossed. 12b (hours later): the cup tower on POINTS.cups, the father laughing and
// slapping Phalke's knee, Phalke's cup still full and steaming; the lathered queen and the barber doze; on "over" the
// father waves the barber on. 13: the swipe live on "Off", the moustache floats into the barber's tin; the bare lip;
// "The camera rolls": the crank turns (yard_crank.ts), the wife tilts the sheet, the queen's appeal; SILVER ramps in.
// Shot 1 (hook.ts) is the same moment as 13 just before the swipe.
import type { Key, Dof } from "../camkit";
import { LENS_PX } from "../camkit";
import type { ShotDef } from "../shots";
import type { Stage, CamInfo } from "../cast";
import type { V3 } from "../sets/types";
import { BEATS, shotByLabel } from "../shots";
import { pinInto } from "../transit";
import { V, F, hold, creep, push, pushTo, pan, reveal, SLOW } from "./shotkit";
import { smooth, easeOut, clamp01, FPS } from "../timing";
import { pulledBack } from "../sets/masters";
import { QUEEN_FACE } from "../sets/qmasters";
import { RECT, RISE, RISER } from "../sets/yard";
import { track, speechBeats } from "./anim";
import type { Act, ActKey, Beat } from "./anim";
import { act, special, aimK, along, M, PT, handWorld } from "./kit";
import type { Put } from "./kit";
import { Q, sitDown } from "../qcast";
import { propCard } from "../props";
import { step16 } from "../silver";
import { camOf, silverRect } from "./qblock";
import { stacheBubble, plantedStick, featherStache, sheetLight } from "./yard_fx";
import { crankTurns, knobAt } from "./yard_crank";

const S = (l: string) => shotByLabel(l);
const S2 = S("2"), S3 = S("3"), S10 = S("10"), S11 = S("11"), S12A = S("12a"), S14 = S("14");
const YARD = V("yard", "yard"), CLOSE = V("yard", "yard_close"), BENCH = V("yard", "yard_bench");
/** 2-3: the push toward the empty throne (the queen's face point held), 1.18x */
const THRONE = pulledBack(YARD, QUEEN_FACE, 0.85);
const cam23 = pushTo(hold(YARD, S3.b - 170, SLOW), hold(THRONE, S3.b - 20, SLOW / 2), S3.b - 20, 150);
/** 10: after the pin's reach (941 + 45), a slow push up toward the bubble */
const BUBBLE = pulledBack(CLOSE, [QUEEN_FACE[0], QUEEN_FACE[1] + 0.5, QUEEN_FACE[2]], 0.87);
const cam10 = push(creep(CLOSE, S10.a, [[S10.a, SLOW / 2], [S10.a + 30, 0]]), hold(BUBBLE, S10.a + 50 + 70, SLOW / 2), S10.a + 50, 70);
/** 11 -> 12a -> 12b -> 13: ONE take. The glide in (yard -> yard_bench is 1.71x: 114 f keeps the zoom under 1 %/f), the
 *  drift on to yard_close (overlapping the glide's tail so the camera never stops), the live swipe, the pull-back. */
const OFF = F(BEATS["13.off"]) - 2, IN0 = S11.a + 37, IN1 = S12A.a + 39, DR0 = S12A.a + 13;
const camIn = pan(hold(YARD, S11.a, SLOW), hold(BENCH, IN1, SLOW / 2), IN0, IN1);
const camDrift = pan(camIn, hold(CLOSE, OFF, SLOW / 4), DR0, OFF);
const M14 = S14.a, RV0 = F(BEATS["13.camera"]) - 22, RV1 = M14 - 4;
const cam13 = reveal(camDrift, hold(V("yard", "yard_rect"), M14, SLOW / 4), RV0, RV1 - RV0);
pinInto(14, { hold: 1, ease: 4, catch: 4 });

export const CAMS: Record<number, Key[]> = {
  2: [{ f: S2.a, s: cam23 }], 3: [{ f: S3.a, s: cam23 }],
  10: [{ f: S10.a, s: cam10 }],
  11: [{ f: S11.a, s: cam13 }], 12.1: [{ f: S12A.a, s: cam13 }], 12.2: [{ f: S("12b").a, s: cam13 }],
  13: [{ f: S("13").a, s: cam13 }],
};
export const DOF: Dof[] = [
  { f: S2.a, cInf: LENS_PX.master },
  { f: S10.a, cInf: LENS_PX.close, focus: () => QUEEN_FACE },
  { f: S11.a, cInf: LENS_PX.master },
  { f: DR0 + 10, dur: OFF - DR0 - 10, cInf: LENS_PX.close, focus: () => QUEEN_FACE },
  { f: RV0, dur: 26, cInf: LENS_PX.master },
];

// ---------------------------------------------------------------------------------------------------------------
// the marks, faces and times (all from sets/yard.ts MARKS / POINTS)
const B = BEATS, fs = (n: number) => n / FPS;
const m = (n: string) => M("yard", n);
const QM = m("queen"), KM = m("king"), PH = m("phalke"), CM = m("cameraman"), BM = m("barber"), WM = m("wife");
const FI = m("fatherIn"), FT = m("fatherTalk"), B1 = m("bench1"), B2 = m("bench2");
const up = (p: V3, h: number, dx = 0, dz = 0): V3 => [p[0] + dx, p[1] + h, p[2] + dz];
const QF = QUEEN_FACE, LIP = up(QUEEN_FACE, -0.2), KF = up(KM, 0.68), PHF = up(PH, 1.42), WF = up(WM, 1.42), BF = up(BM, 1.42);
/** 11: the father's talk spot, 0.3 m right of the fatherTalk mark (on the mark his turban covers the queen's face in the master) */
const F_TALK: V3 = [FT[0] + 0.3, FT[1], FT[2]];
const FTF = up(F_TALK, 1.42), B1F = up(B1, 0.68), B2F = up(B2, 0.68), PH_STACHE = up(PH, 1.3);
const SEAT: V3 = [QM[0], QM[1] + 0.25, QM[2] + 0.08];
const CAMERA = PT("yard", "camera"), HUB = PT("yard", "crank"), BUBBLE_P = PT("yard", "bubble"), RECT_C = PT("yard", "rect");
const CUPS = PT("yard", "cups"), SHEET = PT("yard", "sheet");
/** 11: the father's way in: from fatherIn behind the camera box and the crew (clear of the lotas and the cloth bundle,
 *  in front of the bench), round behind Phalke, then down to the talk spot */
const F_BEHIND: V3 = [-1.1, 0, FT[2] - 0.32], F_CROSS: V3 = [FT[0] + 0.04, 0, FT[2] - 0.3];
/** 12a: Phalke's knee nearest the father (the 12b slap) */
const KNEE: V3 = up(B1, 0.05, 0.15, 0.03);
/** the father's stick, planted on the riser at the bench's right end */
const STICK_B2: V3 = up(B2, RISE - B2[1], 0.3, 0.05);
/** her right hand on the sheet from her squat spot WSQ: held, lowered (squatting), tilted toward the throne; and on
 *  its inner edge from her mark (2-3) */
const GRIP = up(SHEET, -0.3, -0.05, 0.1), GRIP_LOW = up(SHEET, -0.7, -0.05, 0.1), GRIP_TILT = up(SHEET, -0.18, -0.13, 0.16);
const GRIP_WM = up(SHEET, -0.3, -0.33, 0.2);
/** the razor hand a hair from the lathered moustache, the stroke across the lip, lifted away, drooped */
const RAZOR: V3 = [LIP[0] + 0.23, LIP[1] + 0.03, LIP[2] + 0.13], RAZOR_DONE: V3 = [LIP[0] - 0.04, LIP[1] - 0.02, LIP[2] + 0.12];
const RAZOR_AWAY: V3 = [BM[0] - 0.12, 1.98, BM[2] - 0.05], RAZOR_DROOP: V3 = [BM[0] - 0.1, 1.45, BM[2] + 0.05];
/** 11: the bubble bursts on the father's stick; 13: the moustache comes off ("Off" + 2 f) and the tin shuts */
export const YARD_T = { bubble: B["10.moustache"] - fs(2), pop: fs(1103), stache: B["13.off"] + fs(2), lid: B["13.moustache"] };

type Who = Put["who"];
/** one character: track + per-frame extras (reach, walk phase) */
const put = (out: Stage, cam: CamInfo, t: number, who: Who, p: V3, keys: readonly ActKey[], base: Act, beats: readonly Beat[] = [], extra: Act = {}, o: Partial<Put> = {}) =>
  act(out, cam, t, { who, p, a: { ...track(t, keys, base, beats), ...extra }, ...o });
const reach = (side: -1 | 1, at: V3, amt: number): Act => ({ reach: { side, at, amt } });
const lerp3 = (a: V3, b: V3, u: number): V3 => along(a, b, u);
const trap = (u: number, a = 0.25) => { const x = clamp01(u), v = 1 / (1 - a); return x < a ? (v * x * x) / (2 * a) : x > 1 - a ? 1 - (v * (1 - x) ** 2) / (2 * a) : v * (x - a / 2); };
const dist = (a: V3, b: V3) => Math.hypot(b[0] - a[0], b[2] - a[2]);
/** walk a polyline over [f0, f1] (frames; eased on the arc length): feet and stride phase */
const walkPath = (f: number, f0: number, f1: number, pts: readonly V3[], stride: number, acc = 0.15) => {
  const seg = pts.slice(1).map((q, i) => dist(pts[i], q)), L = seg.reduce((a, b) => a + b, 0);
  const u = trap((f - f0) / (f1 - f0), acc);
  let d = L * u, i = 0;
  while (i < seg.length - 1 && d > seg[i]) { d -= seg[i]; i++; }
  return { p: along(pts[i], pts[i + 1], Math.min(1, d / Math.max(1e-6, seg[i]))), phase: (L * u) / (2 * stride), L };
};
/** two steps back from a standing spot to the bench, then the real sit (qcast sitDown, SIT frames) */
const SIT = 18;
/** the feet's height on the way back onto the bench riser: up the half step, then the riser (each lift done before
 *  the card's plane reaches that face, so the feet never sink behind an edge) */
const stepY = (z: number) => (RISE / 2) * (smooth(clamp01((RISER.stepZ1 + 0.1 - z) / 0.1)) + smooth(clamp01((RISER.z1 + 0.1 - z) / 0.1)));
const toBench = (f: number, from: V3, seat: V3, b0: number, s0: number) => {
  const stand: V3 = [seat[0], RISE, seat[2] + 0.06], k = clamp01((f - s0) / SIT), sd = sitDown(k);
  if (f < b0) return { p: from, a: {} as Act };
  if (k <= 0) {
    const u = trap((f - b0) / (s0 - b0), 0.3), p = along(from, stand, u);
    return { p: [p[0], stepY(p[2]), p[2]] as V3, a: { mode: "stroll", phase: (-dist(from, stand) * u) / 0.8 } as Act };
  }
  return { p: [seat[0], RISE + sd.lift * (seat[1] - RISE), stand[2] + (seat[2] - stand[2]) * sd.lift] as V3, a: sd.front };
};
const card = (out: Stage, cam: CamInfo, name: string, p: V3, sc: number, o: Record<string, number> = {}) => {
  const c = propCard(name, o);
  out.places.push(special(cam, c.key, c.card, c.draw, p[0], p[1], p[2], c.s * sc));
};
/** 12b-13 and the hook: the tower of empty cups on the stage lip behind the bench (two cards stacked: 5-4-3 + 3-2-1) */
const TOWER_SC = 1.5;
const cupTower = (out: Stage, cam: CamInfo) => {
  card(out, cam, "cupTower", CUPS, TOWER_SC, { phase: 12 });
  card(out, cam, "cupTower", up(CUPS, 3 * 0.09 * TOWER_SC, 0, 0.002), TOWER_SC, { phase: 6 });
};
/** the cameraman's hand on the crank's knob (pose "crank" k = the turn's phase) */
const cranker = (f: number): Act => ({ pose: "crank", side: -1, k: crankTurns(f) % 1, rate: 0, ...reach(-1, knobAt(HUB, f), 1) });

// ---------------------------------------------------------------------------------------------------------------
// 1 THE HOOK (13 just before the swipe): the razor stops a hair away; the eyes go wide; the pull-back (from "film")
// reveals the studio: the bench pair under the cup tower, the dozing king and cameraman, the wife rising with the sheet
const hook = (t: number, f: number, cam: CamInfo, out: Stage) => {
  cupTower(out, cam);
  put(out, cam, t, Q.queenLather, QM, [
    { t: fs(12), a: { look: 0.55 }, dur: 4 },
    { t: fs(18), a: { expr: "shock", brow: 0.35, look: 0.45 }, dur: 3 },
    { t: B["1.shave"], a: { expr: "nervous", brow: 0.1 }, dur: 6 },
    { t: B["1.moustache"], a: { expr: "shock", brow: 0.3, look: 0.2 }, dur: 4 },
  ], { mode: "sit", expr: "proud", nod: -0.1 }, [{ t: fs(18), kind: "jolt", amp: 0.8 }, { t: B["1.moustache"], kind: "browLift", amp: 0.6 }]);
  put(out, cam, t, Q.barber, BM, [{ t: fs(19), a: { expr: "nervous" }, dur: 4 }],
    { pose: "swipe", side: -1, k: 0, hold: "razor", hold2: "latherBowl", expr: "stern", lookAt: LIP }, [{ t: fs(20), kind: "jolt", amp: 0.4 }],
    reach(-1, lerp3(RAZOR_DROOP, RAZOR, easeOut(clamp01((f - 3) / 15))), 1));
  put(out, cam, t, Q.king, KM, [{ t: B["1.moustache"], a: { tilt: -6, nod: 0.1, expr: "awe" }, dur: 5 }],
    { mode: "sit", pose: "fan", side: -1, hold: "palmFan", k: 0, rate: 0, expr: "serene", nod: 0.32, tilt: -14 }, [{ t: B["1.moustache"], kind: "jolt", amp: 0.5 }]);
  put(out, cam, t, Q.phalke, B1, [{ t: B["1.shave"], a: { expr: "shock", brow: 0.3 }, dur: 4 }],
    { mode: "sit", pose: "hold", hold: "steamCup", k: 0.5, expr: "nervous", lookAt: LIP }, [{ t: B["1.shave"], kind: "jolt", amp: 0.5 }]);
  put(out, cam, t, Q.father, B2, [{ t: B["1.his"], a: { expr: "sad", brow: 0.2 }, dur: 6 }],
    { mode: "sit", pose: "armsCrossed", expr: "nervous", nod: -0.05, lookAt: LIP }, [{ t: B["1.his"], kind: "sag", amp: 0.5, dur: 20 }]);
  plantedStick(out, cam, STICK_B2, -0.1);
  put(out, cam, t, Q.cameraman, CM, [], { expr: "serene", nod: 0.3, tilt: 8, lookAt: QF }, [], cranker(0));
  // the wife crouches out of the close frame, then stands with the sheet as the pull-back reaches her (in place at
  // WSQ: on her mark she would cover the father on the bench)
  const rise = smooth(clamp01((f - 56) / 7));
  put(out, cam, t, Q.wife, WSQ, [{ t: fs(58), a: { mode: "stand" }, dur: 5 }], { mode: "squat", expr: "smile_closed", lookAt: QF },
    [{ t: fs(58), kind: "rise", dur: 5 }], reach(1, lerp3(GRIP_LOW, GRIP, rise), 1));
};

// ---------------------------------------------------------------------------------------------------------------
// 2-3 (one take across the join): the empty throne; the crank turns, a silver flicker, "stop"; the king; "a queen"
const FLICK = [0.55, 0.1, 0.85, 0.3, 0.9, 0.15, 0.6, 0];
const flick2 = (f: number) => { const i = Math.round(f) - 190; return i >= 0 && i < FLICK.length ? FLICK[i] : 0; };
const yard23 = (t: number, f: number, cam: CamInfo, out: Stage, id: number) => {
  // the empty throne: the folded sari and the tiara on its cushion on the seat
  card(out, cam, "foldedSari", [QM[0] - 0.1, QM[1], QM[2] + 0.1], 0.72);
  card(out, cam, "tiaraCushion", [QM[0] + 0.13, QM[1], QM[2] + 0.13], 0.66);
  // (the silver flicker between the thrones is OFF: the user read it as a black box flashing, review r1, 2026-11-24)
  void flick2; void id;
  put(out, cam, t, Q.phalke, PH, [
    { t: B["2.phalke"], a: { k: 1, expr: "awe" }, dur: 10 },
    { t: B["2.shooting"], a: { k: 0.15, expr: "smile" }, dur: 8 },
    { t: B["2.feature"], a: { pose: "raise", side: 1, k: 1, expr: "deadpan" }, dur: 6 },
    { t: B["2.film"] + 0.25, a: { pose: "stand", expr: "sad" }, dur: 10 },
    // "He's got a camera": the open palm presents it (round 2's aim read as a point)
    { t: B["3.camera"] - fs(3), a: { pose: "offer", side: -1, k: 1, expr: "proud", lookAt: CAMERA }, dur: 7 },
    { t: B["3.king"] - fs(2), a: { pose: "out", side: -1, k: 0.6, expr: "smile", lookAt: KF }, dur: 7 },
    { t: B["3.now"], a: { pose: "stand", k: 0, expr: "nervous", lookAt: SEAT }, dur: 8 },
    { t: B["3.needs"], a: { expr: "sad" }, dur: 6 },
    { t: B["3.queen"] + fs(2), a: { pose: "offer", side: 1, k: 1, expr: "smile", lookAt: WF, turn: 0.35 }, dur: 6 },
  ], { pose: "fingerframe", k: 0, expr: "smile", lookAt: SEAT }, [
    { t: B["2.shooting"], kind: "nod", amp: 0.8 }, { t: B["2.film"], kind: "headShake", amp: 0.6, dur: 14 },
    { t: B["3.camera"], kind: "nod", amp: 0.6 }, { t: B["3.king"], kind: "nod", amp: 0.4 }, { t: B["3.queen"] + fs(3), kind: "browLift", amp: 0.8 },
  ]);
  // the cameraman cranks ("shooting" .. "stop"), and one proud turn on "camera"
  put(out, cam, t, Q.cameraman, CM, [
    { t: B["2.shooting"], a: { expr: "smile", lookAt: SEAT }, dur: 4 },
    { t: B["2.feature"] + 0.1, a: { expr: "deadpan", lookAt: PHF }, dur: 4 },
    { t: B["3.camera"] - fs(2), a: { expr: "proud", lookAt: "cam", nod: -0.12 }, dur: 4 },
    { t: B["3.camera"] + fs(20), a: { expr: "neutral", lookAt: KF, nod: 0 }, dur: 6 },
    { t: B["3.needs"], a: { lookAt: SEAT }, dur: 6 },
    { t: B["3.queen"] + fs(3), a: { lookAt: WF }, dur: 6 },
  ], { expr: "neutral", lookAt: PHF }, [{ t: B["3.camera"], kind: "nod", amp: 0.5 }], cranker(f));
  // the king: fanning, poses for the take, deflates; on "king" the far-too-hard smile
  const tk = t; // (no silver flicker any more, so the king never steps at 16 fps)
  put(out, cam, tk, Q.king, KM, [
    { t: B["2.shooting"], a: { rate: 0, expr: "proud", nod: -0.12, lookAt: "cam" }, dur: 6 },
    { t: B["2.feature"] + 0.1, a: { expr: "deadpan", nod: 0, lookAt: PHF }, dur: 8 },
    { t: B["2.film"] + 0.5, a: { rate: 1.2 }, dur: 8 },
    { t: B["3.king"], a: { expr: "frozen_smile", rate: 0, lookAt: "cam", nod: -0.08 }, dur: 3 },
    { t: B["3.needs"], a: { expr: "nervous", lookAt: SEAT }, dur: 6 },
  ], { mode: "sit", pose: "fan", side: -1, hold: "palmFan", k: 0, rate: 1.4, amp: 0.6, expr: "smug", lookAt: PHF },
    [{ t: B["3.king"], kind: "popup", amp: 0.8 }]);
  put(out, cam, t, Q.wife, WM, [
    { t: B["2.shooting"], a: { expr: "smile", lookAt: SEAT }, dur: 6 },
    { t: B["2.film"], a: { expr: "smile_closed", lookAt: PHF }, dur: 6 },
    { t: B["3.needs"], a: { lookAt: SEAT }, dur: 6 },
    { t: B["3.queen"] + fs(3), a: { lookAt: PHF, expr: "smile_closed" }, dur: 4 },
  ], { expr: "smile_closed", lookAt: PHF }, [
    { t: B["2.film"] + 0.2, kind: "shrug", amp: 0.6 }, { t: B["3.queen"] + fs(5), kind: "headShake", amp: 1, dur: 12 },
  ], reach(1, GRIP_WM, 1));
};

// ---------------------------------------------------------------------------------------------------------------
// 10 (close): arms crossed, chin up; the razor on "shave", both hands clamp; the family bubble on "moustache"
const close10 = (t: number, f: number, cam: CamInfo, out: Stage) => {
  put(out, cam, t, Q.queen, QM, [
    { t: B["10.shave"], a: { pose: "cover", k: 1, expr: "shock", brow: 0.3 }, dur: 4 },
    { t: B["10.shave"] + 0.3, a: { expr: "stern", brow: 0 }, dur: 8 },
    { t: B["10.moustache"], a: { lookY: -0.7, expr: "proud" }, dur: 6 },
    { t: B["10.mourn"], a: { expr: "sad", lookY: -0.4 }, dur: 6 },
    { t: B["10.father"], a: { expr: "stern", lookY: 0 }, dur: 6 },
  ], { mode: "sit", pose: "armsCrossed", expr: "hmph", nod: -0.12 }, [
    { t: B["10.shave"], kind: "jolt", amp: 0.7 }, { t: B["10.because"], kind: "headShake", amp: 0.7, dur: 14 },
  ]);
  const tIn = B["10.shave"] * FPS;
  const amt = f < tIn ? easeOut(clamp01((f - (tIn - 9)) / 9)) : f < 985 ? 1 - 0.35 * smooth(clamp01((f - tIn - 3) / 6)) : 0.65 * (1 - smooth(clamp01((f - 985) / 12)));
  put(out, cam, t, Q.barber, BM, [
    { t: B["10.shave"] + fs(4), a: { expr: "nervous" }, dur: 4 },
    { t: fs(992), a: { expr: "deadpan", lookAt: QF }, dur: 6 },
  ], { pose: "swipe", side: -1, k: 0, hold: "razor", hold2: "latherBowl", expr: "stern", lookAt: LIP },
    [{ t: B["10.shave"] + fs(3), kind: "jolt", amp: 0.4 }, { t: fs(988), kind: "shrug", amp: 0.8 }], reach(-1, RAZOR, amt));
  stacheBubble(out, cam, BUBBLE_P, t, { t0: YARD_T.bubble, tPop: YARD_T.pop, size: 0.75 });
};

// ---------------------------------------------------------------------------------------------------------------
// 11 + 12a (one take, the EARLY time): the father storms in, pops the bubble, twirls on "alive", steps in to Phalke;
// "Shave? Over my dead body." (lip-synced, two profiles); the stick at Phalke's moustache; "So Phalke sits down"
const WALK0 = 1030, WALK1 = 1098, TURN0 = 1117, FLIP0 = TURN0, FLIP1 = 1178;
const PH_B0 = 1174, PH_S0 = 1191, FA_B0 = 1178, FA_S0 = 1193;
const early = (t: number, f: number, cam: CamInfo, out: Stage) => {
  stacheBubble(out, cam, BUBBLE_P, t, { t0: YARD_T.bubble, tPop: YARD_T.pop, size: 0.75 });
  // THE FATHER: where his feet are
  const w = walkPath(f, WALK0, WALK1, [FI, F_BEHIND, F_CROSS, F_TALK], 0.55);
  const bench2 = toBench(f, F_TALK, B2, FA_B0, FA_S0);
  const fp: V3 = f < FA_B0 ? w.p : bench2.p;
  const FH = up(fp, f < FA_S0 ? 1.42 : 0.68);
  const kBub = aimK(cam, F_TALK, BUBBLE_P, 1.15), kStache = aimK(cam, F_TALK, PH_STACHE, 1.1, true);
  const fx: Act = f < WALK1 ? { phase: w.phase } : bench2.a;
  put(out, cam, t, Q.father, fp, [
    { t: fs(WALK1 - 2), a: { sideMode: "stand" }, dur: 3 },
    // the turn front-on and the jab at the bubble (it pops at 1103)
    { t: fs(WALK1), a: { sideView: false, mode: "stand", pose: "aim", side: 1, k: kBub, expr: "hmph", lookAt: BUBBLE_P }, dur: 5 },
    { t: fs(1105), a: { pose: "stand", k: 0, hold: null, lookAt: QF }, dur: 3 },
    // "very much ALIVE": the twirl of his own moustache, chin up to the lens
    { t: B["11.alive"] - fs(2), a: { pose: "twirl", side: 1, k: 0, rate: 1.6, expr: "proud", nod: -0.1, lookAt: "cam" }, dur: 5 },
    { t: fs(TURN0 - 4), a: { pose: "stand", rate: 0, nod: 0, expr: "stern", lookAt: PHF }, dur: 3 },
    // the turn to profile on Phalke (facing left), the stick back in his hand
    { t: fs(TURN0), a: { sideView: true, sideMode: "stand", sideArm: "hold", hold: "walkingStick" }, dur: 3 },
    { t: B["11.shave"] - fs(1), a: { talk: true, expr: "stern", brow: -0.25 }, dur: 2 },
    { t: B["11.dead"] - fs(1), a: { sideArm: "aim", hold: "stickPoint", k: kStache, brow: -0.4 }, dur: 4 },
    { t: B["11.body"] + fs(7), a: { talk: false, sideArm: "hold", hold: "walkingStick", expr: "hmph", brow: 0 }, dur: 6 },
    // 12a: front-on, the stick laid by, arms crossed; backs up and sits; the side-eye at Phalke's chatter
    { t: fs(FLIP1 - 6), a: { sideView: false, mode: "stand", pose: "armsCrossed", hold: null, nod: -0.1, lookAt: B1F, turn: -0.2 }, dur: 5 },
    { t: B["12.sits"] + fs(8), a: { expr: "side_eye" }, dur: 6 },
    { t: fs(1214), a: { expr: "hmph", nod: -0.16 }, dur: 6 },
  ], { sideView: true, sideMode: "walk", sideArm: "hold", hold: "walkingStick", expr: "stern", brow: -0.25, lookAt: QF }, [
    { t: fs(WALK1 - 1), kind: "step", amp: 0.6, dur: 9 }, { t: fs(TURN0), kind: "squash", amp: 0.3 },
    ...speechBeats(B["11.shave"], B["11.body"] + 0.25, 1, 31),
    { t: B["11.over"], kind: "headShake", amp: 0.5, dur: 10 }, { t: B["11.body"], kind: "nod", amp: 1 },
    { t: fs(1205), kind: "headShake", amp: 0.6, dur: 12 },
  ], fx, { mirror: f >= FLIP0 && f < FLIP1 });
  if (f >= 1104 && f < TURN0) plantedStick(out, cam, up(F_TALK, 0, -0.26, 0.03), -0.1);
  if (f >= FLIP1) plantedStick(out, cam, STICK_B2, -0.1);
  // PHALKE: eyes on the father as he storms past, the profile face-off, the cover on "dead", then the bench
  const bench1 = toBench(f, PH, B1, PH_B0, PH_S0);
  put(out, cam, t, Q.phalke, bench1.p, [
    { t: B["11.father"] - fs(1), a: { lookAt: FH, expr: "shock" }, dur: 4 },
    { t: B["11.alive"], a: { expr: "awe" }, dur: 5 },
    { t: fs(TURN0 - 2), a: { sideView: true, sideMode: "stand", expr: "nervous", lookAt: FTF }, dur: 4 },
    { t: B["11.shave"], a: { brow: 0.25 }, dur: 4 },
    { t: B["11.over"], a: { expr: "awe", brow: 0.35 }, dur: 4 },
    { t: B["11.dead"] + fs(1), a: { sideView: false, pose: "cover", k: 1, expr: "shock", brow: 0.3 }, dur: 3 },
    { t: B["11.body"] + fs(6), a: { expr: "nervous", brow: 0 }, dur: 6 },
    // "So...": a hand toward the bench, two steps back, the sit
    { t: fs(PH_B0 - 4), a: { pose: "out", side: 1, k: 1, expr: "smile", lookAt: FH }, dur: 6 },
    { t: fs(PH_S0 - 3), a: { pose: "stand", k: 0 }, dur: 5 },
    // seated: the one cup offered, then the talking hands
    { t: fs(PH_S0 + 10), a: { pose: "offer", side: 1, k: 1, hold: "steamCup", talk: "mime", expr: "talk_smile", lookAt: B2F, turn: 0.3 }, dur: 6 },
    { t: fs(1214), a: { pose: "shrug", k: 1 }, dur: 6 },
    { t: fs(1222), a: { pose: "out", side: -1, k: 1 }, dur: 6 },
  ], { pose: "stand", expr: "deadpan", lookAt: QF }, [
    { t: B["11.father"] + fs(3), kind: "doubletake", amp: 0.6 }, { t: B["11.dead"], kind: "jolt", amp: 0.8 },
    { t: B["12.phalke"], kind: "nod", amp: 0.5 }, { t: fs(PH_S0 + 14), kind: "browLift", amp: 0.7 },
    ...speechBeats(fs(PH_S0 + 10), fs(1232), 0.6, 17),
  ], bench1.a);
  // the rest: the queen (relieved, then watching the bench), the barber (the razor droops), the king, the crew
  put(out, cam, t, Q.queen, QM, [
    { t: B["11.father"], a: { lookAt: FH, expr: "awe" }, dur: 6 },
    { t: B["11.alive"], a: { pose: "armsCrossed", k: 0, expr: "relief", nod: -0.12 }, dur: 10 },
    { t: B["11.alive"] + 0.5, a: { expr: "proud", lookAt: FTF }, dur: 8 },
    { t: B["12a"], a: { lookAt: B2F, nod: -0.08 }, dur: 8 },
  ], { mode: "sit", pose: "cover", k: 1, expr: "stern", nod: -0.05, lookAt: QF }, [{ t: B["11.body"] + fs(2), kind: "nod", amp: 0.6 }]);
  const droop = smooth(clamp01((t - (B["11.shave"] - fs(2))) * FPS / 10));
  put(out, cam, t, Q.barber, BM, [
    { t: B["11.father"], a: { lookAt: FH }, dur: 6 },
    { t: B["11.shave"], a: { expr: "sad" }, dur: 6 },
    { t: B["12a"], a: { expr: "deadpan", lookAt: B1F }, dur: 8 },
  ], { pose: "swipe", side: -1, k: 0, hold: "razor", hold2: "latherBowl", expr: "nervous", lookAt: LIP },
    [{ t: B["11.shave"], kind: "sag", amp: 0.8, dur: 40 }], reach(-1, lerp3(RAZOR_AWAY, RAZOR_DROOP, droop), 1));
  put(out, cam, t, Q.king, KM, [
    { t: B["11.father"], a: { rate: 0, lookAt: FH, expr: "awe" }, dur: 6 },
    { t: B["11.dead"] + fs(2), a: { pose: "cover", k: 1, hold: null, expr: "nervous" }, dur: 4 },
    { t: B["11.body"] + fs(14), a: { pose: "fan", hold: "palmFan", k: 0, rate: 1.0, expr: "deadpan", lookAt: B1F }, dur: 8 },
  ], { mode: "sit", pose: "fan", side: -1, hold: "palmFan", k: 0, rate: 1.0, amp: 0.5, expr: "deadpan", lookAt: QF },
    [{ t: B["11.dead"] + fs(2), kind: "jolt", amp: 0.6 }]);
  put(out, cam, t, Q.cameraman, CM, [
    { t: B["11.father"], a: { lookAt: FH, expr: "awe" }, dur: 6 },
    { t: B["11.shave"], a: { lookAt: FTF, expr: "nervous" }, dur: 6 },
    { t: B["12a"], a: { lookAt: B1F, expr: "neutral" }, dur: 8 },
  ], { expr: "neutral", lookAt: QF }, [{ t: B["11.dead"] + fs(2), kind: "jolt", amp: 0.5 }], cranker(f));
  // the wife: squatting by her pole at WSQ the whole take, the sheet held low (standing, or on her mark, her head
  // covers the father at his talk spot and on the bench); she is out of the bench framing
  put(out, cam, t, Q.wife, WSQ, [
    { t: B["11.father"], a: { lookAt: FH, expr: "awe" }, dur: 6 },
    { t: B["11.alive"], a: { expr: "smile_closed" }, dur: 6 },
    { t: fs(1182), a: { lookAt: B1F }, dur: 8 },
  ], { mode: "squat", expr: "smile_closed", lookAt: QF }, [{ t: B["11.dead"] + fs(1), kind: "browLift", amp: 0.8 }], reach(1, GRIP_LOW, 1));
};

// ---------------------------------------------------------------------------------------------------------------
// 12b + 13 (one take, the LATE time, hours later): the cup tower; the father laughing, slapping Phalke's knee; Phalke's
// cup still full; the lathered queen, the barber, the king and the cameraman dozing. On "over" the father waves the
// barber on; the swipe live on "Off"; the tin; the bare lip; "The camera rolls": crank, sheet, appeal, SILVER
const SLAPS = [1219, 1229, 1236].map((x) => x + 0);
/** the tin held low under the lathered lip for the catch (13) */
const TIN_LOW: V3 = [BM[0] - 0.25, LIP[1] - 0.35, LIP[2] + 0.15];
/** the wife's squat spot, a step right of her mark (out of the bench and close framings) */
const WSQ = up(WM, 0, 0.3, 0.05);
const late = (t: number, f: number, cam: CamInfo, out: Stage, id: number) => {
  cupTower(out, cam);
  const sk = id === 13 ? smooth(clamp01((f - 1296) / 16)) : 0;
  if (sk > 0) out.silver.push({ rect: silverRect(camOf(CAMS[13], 13, f), RECT_C, RECT.w, RECT.h), k: sk });
  const ts = sk > 0 ? step16(t) : t;
  // the father: the laugh with a slap on Phalke's knee on "wins", "father", "over"; then he waves the barber on
  const hit = SLAPS.reduce((h, s) => Math.max(h, Math.exp(-(((f - s) / 2.2) ** 2))), 0);
  const slapping = f < SLAPS[2] + 4;
  put(out, cam, t, Q.father, B2, [
    { t: fs(SLAPS[2] + 4), a: { pose: "give", side: 1, k: 1, expr: "smile", lookAt: BF, turn: 0.2 }, dur: 6 },
    { t: B["13.off"], a: { pose: "armsCrossed", k: 0, expr: "sad", brow: 0.25, lookAt: LIP, turn: 0 }, dur: 4 },
    { t: B["13.moustache"] + fs(2), a: { expr: "proud", brow: 0 }, dur: 8 },
    { t: B["13b"], a: { lookAt: "cam" }, dur: 8 },
  ], { mode: "sit", pose: "kneeslap", side: -1, k: 0, expr: "laugh", lookAt: B1F, turn: -0.2 }, [
    { t: B["12.over"], kind: "nod", amp: 0.8 }, { t: B["13.off"], kind: "jolt", amp: 0.5 }, { t: B["13.moustache"] + fs(3), kind: "nod", amp: 0.9 },
  ], slapping ? reach(-1, up(KNEE, 0.16 * (1 - hit)), 1) : {});
  plantedStick(out, cam, STICK_B2, -0.1);
  // Phalke: still talking, his full cup steaming; turns to watch the razor; "The camera rolls": his arm up ("Action!")
  put(out, cam, t, Q.phalke, B1, [
    { t: fs(SLAPS[2] + 2), a: { talk: false, expr: "smile", lookAt: LIP, turn: 0 }, dur: 6 },
    { t: B["13.off"], a: { expr: "shock", brow: 0.3 }, dur: 3 },
    { t: B["13.moustache"], a: { expr: "awe", brow: 0.1 }, dur: 6 },
    { t: B["13b"] - fs(2), a: { pose: "raise", side: -1, k: 1, expr: "smile", lookAt: QF }, dur: 6 },
  ], { mode: "sit", pose: "hold", hold: "steamCup", k: 0.5, talk: "mime", expr: "talk_smile", lookAt: B2F, turn: 0.3 }, [
    ...speechBeats(fs(1210), fs(SLAPS[2]), 0.6, 23), { t: B["12.father"], kind: "nod", amp: 0.5 },
    { t: B["13.off"], kind: "jolt", amp: 0.6 }, { t: B["13b"], kind: "nod", amp: 0.6 },
  ]);
  // the queen: dozing in his lather; jolts awake on "over"; the razor; the bare lip; the appeal for the camera
  const shaved = t >= YARD_T.stache;
  put(out, cam, ts, shaved ? Q.queenShaved : Q.queenLather, QM, [
    { t: B["12.over"] + fs(2), a: { expr: "awe", nod: -0.05, tilt: 0 }, dur: 4 },
    { t: fs(OFF - 8), a: { expr: "shock", brow: 0.35, look: 0.45 }, dur: 3 },
    { t: YARD_T.stache, a: { expr: "shock", brow: 0.3, look: 0 }, dur: 3 },
    { t: B["13.moustache"] + fs(2), a: { pose: "cover", k: 0.55, expr: "awe", lookY: 0.3 }, dur: 8 },
    { t: B["13.moustache"] + 0.4, a: { expr: "sad" }, dur: 8 },
    { t: B["13b"] + fs(4), a: { pose: "appeal", k: 1, lookY: -1, expr: "devotion" }, dur: 14 },
  ], { mode: "sit", pose: "armsCrossed", expr: "serene", nod: 0.3, tilt: 10 }, [
    { t: B["12.over"] + fs(2), kind: "jolt", amp: 0.7 }, { t: YARD_T.stache, kind: "jolt", amp: 0.5 },
  ], {}, { swaps: [YARD_T.stache] });
  // the barber: dozing on his feet; awake on "over"; the razor in, the stroke on "Off", the catch in the tin
  const s0 = OFF, a1 = smooth(clamp01((f - s0) / 6)), a2 = smooth(clamp01((f - s0 - 7) / 8));
  const inR = smooth(clamp01((f - (SLAPS[2] + 4)) / (s0 - SLAPS[2] - 6)));
  const hand = f < s0 ? lerp3(RAZOR_DROOP, RAZOR, inR) : a2 > 0 ? lerp3(RAZOR_DONE, RAZOR_AWAY, a2) : lerp3(RAZOR, RAZOR_DONE, a1);
  const tin = t >= YARD_T.lid - fs(1) ? "tin@0" : "tin@1";
  // one reach: the razor hand lets go after the stroke, then the tin hand comes in under the lip for the catch
  const rel = 1 - smooth(clamp01((f - s0 - 6) / 4)), cat = smooth(clamp01((f - s0 - 10) / 5));
  const handAct = f < s0 + 10 ? reach(-1, hand, rel) : reach(1, TIN_LOW, cat);
  const ba = put(out, cam, t, Q.barber, BM, [
    { t: B["12.over"] + fs(1), a: { expr: "stern", nod: 0, tilt: 0, lookAt: LIP }, dur: 4 },
    { t: fs(s0 + 8), a: { expr: "proud", lookAt: QF }, dur: 6 },
  ], { pose: "swipe", side: -1, k: 0, hold: "razor", hold2: "latherBowl", expr: "serene", nod: 0.28, tilt: -8, lookAt: LIP },
    [{ t: B["12.over"] + fs(1), kind: "jolt", amp: 0.6 }, { t: B["13.moustache"], kind: "nod", amp: 0.8 }],
    { ...handAct, ...(f >= s0 + 2 ? { hold2: tin } : {}) });
  const tinAt = handWorld(cam, ba, 1);
  featherStache(out, cam, t, YARD_T.stache, YARD_T.lid - fs(1), [LIP[0], LIP[1] - 0.01, LIP[2] + 0.1], [tinAt[0], tinAt[1] + 0.04, tinAt[2] + 0.05]);
  // the king: asleep; wakes for the take
  put(out, cam, ts, Q.king, KM, [
    { t: B["13b"] + fs(2), a: { expr: "proud", nod: -0.1, tilt: 0, lookAt: "cam" }, dur: 5 },
  ], { mode: "sit", pose: "fan", side: -1, hold: "palmFan", k: 0, rate: 0, expr: "serene", nod: 0.32, tilt: -14 },
    [{ t: B["13b"] + fs(2), kind: "popup", amp: 0.7 }]);
  // the cameraman: dozing at the crank; "The camera rolls": he cranks (yard_crank.ts)
  put(out, cam, t, Q.cameraman, CM, [
    { t: B["13b"], a: { expr: "smile", nod: 0, tilt: 0, lookAt: QF }, dur: 4 },
  ], { expr: "serene", nod: 0.3, tilt: 8, lookAt: QF }, [{ t: B["13b"], kind: "jolt", amp: 0.5 }], cranker(f));
  // the wife: squatting by her pole; up on "The"; the tilt on "rolls" throws the light on the queen
  const riseW = smooth(clamp01((f - (B["13b"] * FPS - 2)) / 8)), tilt = smooth(clamp01((t - (B["13.rolls"] - fs(2))) * FPS / 10));
  put(out, cam, t, Q.wife, WSQ, [
    { t: B["13b"] - fs(2), a: { mode: "stand", expr: "smile_closed", lookAt: QF }, dur: 6 },
    { t: B["13.rolls"], a: { lean: -5, expr: "smile" }, dur: 10 },
  ], { mode: "squat", expr: "serene", nod: 0.2, lookAt: B1F }, [{ t: B["13b"] - fs(2), kind: "rise", dur: 6 }],
    reach(1, riseW < 1 ? lerp3(GRIP_LOW, GRIP, riseW) : lerp3(GRIP, GRIP_TILT, tilt), 1));
  sheetLight(out, QF, tilt);
};

/** the yard's people for one frame (shot 1 too, from hook.ts) */
export const yardCast = (shot: ShotDef, t: number, f: number, cam: CamInfo, out: Stage) => {
  switch (shot.label) {
    case "1": return hook(t, f, cam, out);
    case "2": case "3": return yard23(t, f, cam, out, shot.id);
    case "10": return close10(t, f, cam, out);
    case "11": case "12a": return early(t, f, cam, out);
    case "12b": case "13": return late(t, f, cam, out, shot.id);
  }
};
export const stage = yardCast;
