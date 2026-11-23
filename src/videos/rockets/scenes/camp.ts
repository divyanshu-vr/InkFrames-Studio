// SEQ CAMP (shots 3-6, lines 3-8), owner SCENE-A.
//   3  "When British officers spot soldiers carrying ten-foot bamboo rockets, they laugh." The two doubters at the
//      camp's north edge (Hunter's Conjeeveram composition: the tents, the parked guns, the gopurams behind them): the
//      sunburnt Highlander (feather bonnet, kilt) raises his brass SPYGLASS on "spot" (pointing screen-left); the
//      Company officer sips his tea. A long-lens two-shot, then ONE slow move past his shoulder (2026-11-08, the calm
//      pass: 66 f from "spot", a 0.5 m truck left + 0.3 m in, the lens 20 -> 17; no pan, no tilt, no move back): the
//      pair slides right, the officer out of frame, the Highlander's face and glass held at the right edge, and the
//      move uncovers what the glass finds out on the plain under the Kanchipuram gopurams: "a thousand flagpoles",
//      three files of rocket men with TEN-FOOT pennanted staffs (staffCard). The focus racks out to them on
//      "soldiers" and back to his doubletake on "rockets".
//   4  6 f crossfade on "they laugh" (shots.ts X4): the laughing pair, creeping in to a near-hold on the laughing
//      faces. The Company officer delivers the line (lip sync, scoffing), slaps his knee, his tea rattling
//      on its saucer; the Highlander guffaws, his plume wobbling; the DIWALI THOUGHT BUBBLE pops on "Diwali" (diyas,
//      rangoli, sparklers, the women of the c. 1760 painting: no deities; scenes/scenea_bubble.ts).
//   5  HARD CUT 1 -> "But Mysore's ruler, Hyder Ali, doesn't even look up. / Light them." Hyder (white turban, white
//      jama) in the howdah under the crimson parasol, busy WRITING his letter (a reed pen running along the lines; the
//      Tughlaq prop, period-correct); he never looks up (on "look up" his head goes down a touch further); on "Light" a
//      lazy two-finger flick without looking, lip-synced whisper, and back to writing; behind the elephant the rows of
//      rocket men touch slow-match to their fuses at the end of "them.": fizz, sparks. Slow push, hold.
//   6  8 f dissolve to NIGHT by the officers' cook-fire (blue signal lights): "And at first, the British are right.
//      That night, the rockets wobble, zigzag, and barely hurt anyone." Rockets corkscrew and zigzag out of the dark
//      from POINTS.nightLaunchA/B and drop short; ONE flops beside the cook-pot, hops, skids, spins and fizzles out;
//      "Why waste a cannonball on a firework?": the Company officer calmly SIPS his tea. A slow drift in by the fire.
// Words: shots.ts BEATS (never frames). Camera: the calm grammar (shotkit push / move / drift). Sensitivity: Hyder
// clean-shaven, calm, never caricatured; the laughing doubters are European officers.
import type { Key, Dof, Kick } from "../camkit";
import { rack } from "../camkit";
import { act, PT, tipWorld } from "./kit";
import { track, speechBeats, listenBeats } from "./anim";
import type { ActKey, Beat } from "./anim";
import { R, crowd, flushed } from "../rcast";
import { staffCard } from "../props";
import { BEATS, shotById } from "../shots";
import type { ShotDef } from "../shots";
import type { Stage, CamInfo } from "../cast";
import type { V3, View } from "../sets/types";
import { at, atIn, lineStart, lineEnd, glide, clamp01 } from "../timing";
import { fuse, volley, corkPath, flop, rocket } from "../rocketfx";
import { fire } from "../fxin";
import { F, push, hold, move } from "./shotkit";
import { faceView, mid } from "../sets/standin";
import { H } from "../sets/plain_kit";
import { hyderRig, marchFile, ELE_P, HYDER_EYE } from "./scenea_kit";
import { diwaliBubble } from "./scenea_bubble";

const S3 = shotById(3), S4 = shotById(4), S5 = shotById(5), S6 = shotById(6);
const B = BEATS;
const on = (x: number, z: number, dy = 0): V3 => [x, H(x, z) + dy, z];

// =====================================================================================================================
// 3-4: the doubters
// =====================================================================================================================
/** shoulder to shoulder at the camp's north edge (the Highlander screen-left, the Company officer screen-right) */
const HL_P = on(-16.82, -36.8), OF_P = on(-16.08, -36.92), PAIR = mid(HL_P, OF_P);
/** 4: the two-shot from the north (the tents, the guns and the gopurams behind them), the pair near the centre with
 *  room either side for the laughing (it rocks them) and above them for the bubble */
const TS0 = faceView(PAIR, [0.05, 1], 5.25, 34, 1.47, 0.39);
const TS: View = { ...TS0, look: [TS0.look[0] - 0.03, TS0.look[1], TS0.look[2]] };
const T_SPOT = B["3.spot"], T_ROCK = B["3.rockets"], T_LAUGH = B["3.laugh"];
/** the column: three files walking west (screen right) along the plain just beyond the camp's south edge */
const COL_Z = -93;
const COLS = [0, 1, 2].map((k) => ({ path: [[-52, COL_Z - 0.75 * k], [4, COL_Z - 0.75 * k]] as [number, number][], n: 15, gap: 1.45, v: 1.15, s0: 33.5 + 0.55 * k, ground: H, seed: 120 + 20 * k, flutter: 1.5 }));
/** 3 (2026-11-08, the calm pass): a LONG lens (fov 20 from 8.7 m: the pair the size they are in 4, the plain, the
 *  column and the gopurams behind them magnified 1.7x), the lens 0.34 m below their eyes (a touch of low angle on two
 *  pompous officers) and its aim LEVEL and FAR, out to the column's line 64 m away: the build leaves out what stands
 *  on that sight line (two camp tents and a parked gun, as it did for the old spyglass view), so the column is clear
 *  behind them. The pair right of centre; then ONE slow move past his shoulder: from just before "spot" the lens
 *  trucks 0.5 m left and 0.3 m in over 66 f while the lens tightens 20 -> 17 (no pan, no tilt, no move back), all on a
 *  slow creep that runs through the whole shot: the pair slides right (the officer out of frame, the Highlander's
 *  face and brass glass held at the right edge, the glass pointing into the frame) and uncovers the whole column,
 *  the ten-foot staffs across the frame, by "bamboo" */
const EYE_P: V3 = [PAIR[0], PAIR[1] + 1.47, PAIR[2]];
const LENS3_Y = EYE_P[1] - 0.34, AIM3 = 64;
const P3A: V3 = (() => { const l = Math.hypot(0.05, 1); return [EYE_P[0] + (0.05 / l) * 8.68, LENS3_Y, EYE_P[2] + (1 / l) * 8.68]; })();
/** the aim (level): 0.21 m left of the pair's middle, so the pair sits right of centre */
const D3: [number, number] = (() => { const dx = EYE_P[0] - 0.21 - P3A[0], dz = EYE_P[2] - P3A[2], l = Math.hypot(dx, dz); return [dx / l, dz / l]; })();
const R3: [number, number] = [-D3[1], D3[0]];
const MOVE0 = F(T_SPOT) - 5, MOVE_DUR = 66, MOVE1 = MOVE0 + MOVE_DUR;
const TAN3A = Math.tan((20 * Math.PI) / 360), TAN3B = Math.tan((18.5 * Math.PI) / 360);
const SHOT3 = (f: number) => {
  const u = glide(clamp01((f - MOVE0) / MOVE_DUR)), c = f - S3.a;
  // the eased move plus the creep (0.0012 m/f left, 0.001 m/f in, the lens 0.15 %/f tighter: never a still frame,
  // both dissolves included; the eased part of the zoom is 20 -> 18.5, so the move lands on the same framing)
  const side = -0.5 * u - 0.0012 * c, fw = 0.3 * u + 0.001 * c;
  const pos: V3 = [P3A[0] + R3[0] * side + D3[0] * fw, LENS3_Y, P3A[2] + R3[1] * side + D3[1] * fw];
  const t = TAN3A * (TAN3B / TAN3A) ** u * Math.exp(-0.0015 * c);
  return { pos, look: [pos[0] + D3[0] * AIM3, LENS3_Y, pos[2] + D3[1] * AIM3] as V3, fov: (360 / Math.PI) * Math.atan(t), roll: 0 };
};
const CAMP3_KEYS: Key[] = [{ f: S3.a, s: SHOT3 }];
/** 4: the laughing pair from the dissolve on "they laugh", creeping in to the near-hold for the officer's line and the
 *  bubble (moving through the 6 f crossfade) */
const CAMP4_KEYS: Key[] = [{ f: S4.a, s: push(TS, S4.a - 3, 0.0007, [0.15, 0]) }];
// =====================================================================================================================
// the Highlander and the Company officer (3-4)
// =====================================================================================================================
const L4 = lineStart(4), E4 = lineEnd(4), DIW = B["4.diwali"];
const HL_KEYS: ActKey[] = [
  // relaxed, glass at the chest, a smug glance out over the plain
  { t: 0, a: { pose: "spyglass", side: -1, k: 0, hold: "spyglass", expr: "smug", look: -0.35, turn: -0.08 } },
  { t: B["3.officers"] - 0.15, a: { look: -0.6, turn: -0.2, brow: 1 }, dur: 8 },
  // "spot": the glass to the eye (it draws out), squinting through it
  { t: T_SPOT - 0.25, a: { k: 1, expr: "neutral", brow: -0.8, nod: 0.04 }, dur: 9 },
  { t: T_SPOT + 0.6, a: { expr: "side_eye", lean: 2 }, dur: 8 },
  { t: B["3.rockets"] - 0.5, a: { expr: "awe", brow: 1.5 }, dur: 6 },
  // "rockets": he lowers it and stares (the doubletake lands on the word, the focus racks to him), then the laugh
  { t: T_ROCK - 0.13, a: { k: 0.15, expr: "doubletake", turn: 0.05, look: 0.1, brow: 2.5 }, dur: 6 },
  { t: T_LAUGH - 0.12, a: { expr: "laugh", brow: 0, turn: 0.18, lookY: -0.2, lean: -2.5, laugh: 1.2 }, dur: 6 },
  // the officer's line: he turns to him, still laughing; "Diwali": a bigger laugh, tears of it
  { t: L4 + 0.3, a: { turn: 0.4, lookAt: OF_P, k: 0.05 }, dur: 9 },
  { t: DIW, a: { laugh: 1.6, turn: 0.15, lookAt: "cam", lean: 1.5 }, dur: 6 },
];
const HL_BEATS: Beat[] = [
  { t: T_SPOT, kind: "jolt", amp: 0.5 }, { t: T_ROCK - 0.11, kind: "doubletake", amp: -1 },
  { t: T_LAUGH, kind: "hop", amp: 0.55 }, { t: DIW + 0.05, kind: "hop", amp: 0.35 }, ...listenBeats(L4, E4, 0.7, 7),
];
const OF_KEYS: ActKey[] = [
  // sipping his tea, unbothered
  { t: 0, a: { pose: "sip", k: 0, hold: "teaCup", hold2: "saucer", expr: "smug", look: -0.25 } },
  { t: B["3.officers"] - 0.3, a: { k: 1, expr: "serene", lean: -1.5 }, dur: 12 },
  { t: T_SPOT + 0.15, a: { k: 0.05, expr: "smile_closed", lean: 0 }, dur: 9 },
  { t: T_SPOT + 0.7, a: { turn: -0.3, lookAt: HL_P, expr: "smug" }, dur: 9 },
  { t: B["3.rockets"] - 0.7, a: { k: 0.9, expr: "serene", turn: -0.1 }, dur: 10 },
  // "rockets": a snort into the cup, then the laugh
  { t: T_ROCK + 0.05, a: { k: 0.3, expr: "scoff", brow: 2.2 }, dur: 5 },
  { t: T_LAUGH - 0.1, a: { expr: "laugh", turn: 0.1, brow: 0, k: 0.1 }, dur: 6 },
  // "Fireworks? Is it Diwali already?": his line (lip sync), scoffing; on "Diwali" he slaps his knee, laughing
  { t: L4 - 0.05, a: { expr: "scoff", talk: true, turn: 0.12, lookAt: "cam", k: 0.1 }, dur: 6 },
  { t: B["4.diwali"] - 0.45, a: { expr: "talk_smile", brow: 1.5 }, dur: 5 },
  { t: DIW - 0.06, a: { pose: "kneeslap", side: 1, hold: null, hold2: "teaSet", k: 0.42, rate: 1.55, expr: "laugh", brow: 0 }, dur: 6 },
  { t: E4 + 0.05, a: { talk: false }, dur: 4 },
];
const OF_BEATS: Beat[] = [{ t: T_SPOT + 0.2, kind: "nod", amp: 0.7 }, { t: T_ROCK, kind: "jolt", amp: 0.9 }, { t: T_LAUGH + 0.03, kind: "hop", amp: 0.3 }, ...speechBeats(L4, E4, 1.15, 5)];
/** the heat gag: the sun has caught them (a temporary sunburn flush, CAST flushed()) */
const HL_WHO = flushed(R.highlander, 0.5), OF_WHO = flushed(R.officer, 0.3);
const doubters = (out: Stage, cam: CamInfo, t: number) => {
  act(out, cam, t, { who: HL_WHO, p: HL_P, a: track(t, HL_KEYS, {}, HL_BEATS), pad: 70 });
  act(out, cam, t, { who: OF_WHO, p: OF_P, a: track(t, OF_KEYS, {}, OF_BEATS) });
};
/** the bubble: above the pair, toward the officer (the thinker; his tricorn is lower than the bonnet), 0.74 m wide
 *  (~45 % of the frame) */
const BUBBLE_AT: V3 = [PAIR[0] + 0.2, PAIR[1] + 2.17, PAIR[2] + 0.02];

// =====================================================================================================================
// 5: Hyder
// =====================================================================================================================
/** from the south-east at howdah height, a little above his eyes: Hyder under the parasol, the elephant's back, the
 *  rows of rocket men beyond */
const HYD: View = { pos: [ELE_P[0] - 3.3, ELE_P[1] + 4.15, ELE_P[2] - 4.7], look: [ELE_P[0] + 0.45, ELE_P[1] + 3.28, ELE_P[2] + 0.21], fov: 38 };
const T_LIGHT = B["5.light"];
const HY_KEYS: ActKey[] = [
  // busy WRITING his letter (a reed pen, the sheet held at his chest): the pen runs along the lines, his eyes follow it
  { t: 0, a: { pose: "scribble", rate: 1.35, k: 0, hold: "reedPen", hold2: "letter", expr: "deadpan", lookY: 0.85, look: -0.1, nod: 0.08 } },
  { t: B["5.hyder"] - 0.1, a: { brow: 1.1 }, dur: 12 },
  // "doesn't even look up": he doesn't; the head goes down a touch further, writing on
  { t: B["5.look"] - 0.12, a: { lookY: 0.95, brow: 0, nod: 0.16 }, dur: 6 },
  // "Light them.": a lazy two-finger flick without looking up (the pen hand), the whisper lip-synced
  { t: T_LIGHT - 0.3, a: { pose: "flick", side: 1, k: 0.12, rate: 0, hold: null, hold2: "letter", talk: true, look: 0.05 }, dur: 7 },
  { t: T_LIGHT + 0.03, a: { k: 0.95 }, dur: 6 },
  { t: T_LIGHT + 0.5, a: { pose: "scribble", rate: 1.35, k: 0, hold: "reedPen", hold2: "letter", talk: false, look: -0.1 }, dur: 9 },
];
/** the busy writer dips his reed pen at the howdah's rail (screen right of him) twice during the line, never looking */
const INK_AT: V3 = (() => { const dx = HYD.look[0] - HYD.pos[0], dz = HYD.look[2] - HYD.pos[2], l = Math.hypot(dx, dz), rx = -dz / l, rz = dx / l;
  return [ELE_P[0] + rx * 0.5 - (dx / l) * 0.15, ELE_P[1] + 3.2, ELE_P[2] + rz * 0.5 - (dz / l) * 0.15]; })();
const HY_BEATS: Beat[] = [
  { t: B["5"] + 0.5, kind: "point", target: INK_AT, side: 1, dur: 20 },
  { t: B["5.look"] + 0.32, kind: "point", target: INK_AT, side: 1, dur: 18 },
  { t: T_LIGHT + 0.02, kind: "nod", amp: 0.35 },
];
/** the rows of rocket men behind the elephant (as the lens sees them): "behind" along the view, "right" across it */
const HFW: [number, number] = (() => { const dx = HYD.look[0] - HYD.pos[0], dz = HYD.look[2] - HYD.pos[2], l = Math.hypot(dx, dz); return [dx / l, dz / l]; })();
const HRT: [number, number] = [-HFW[1], HFW[0]];
const behind = (f: number, r: number): V3 => on(ELE_P[0] + HFW[0] * f + HRT[0] * r, ELE_P[2] + HFW[1] * f + HRT[1] * r);
/** the order and the obedience (main + SOUND, 2026-11-08): during "them." the slow-matches come down (anticipation,
 *  nothing sparks: the whisper stays clean); the FIRST fuse catches at the END of "them." (the line's last word end,
 *  a re-time carries it) and the ripple runs through every row in under 0.2 s, so all are lit by the dissolve's middle
 *  and the sparks ride it into the night. SOUND's picture_sync reads these fuse t0 values (FUSE_T0 / FUSE_RIPPLE). */
const T_THEM = at(6, 1), FUSE_T0 = lineEnd(6) + 0.005, FUSE_RIPPLE = 0.19;
const ROWS: { p: V3; i: number; tl: number }[] = [];
for (let row = 0; row < 3; row++) for (let j = 0; j < 7; j++) {
  const i = row * 7 + j, r = (j - 3) * 1.7 + (row % 2) * 0.85, frac = 0.6 * (((j * 3) % 7) / 6) + 0.2 * row;
  ROWS.push({ p: behind(11 + row * 2.6, r), i, tl: FUSE_T0 + FUSE_RIPPLE * frac });
}
const rowMan = (out: Stage, cam: CamInfo, t: number, m: { p: V3; i: number; tl: number }) => {
  const a = track(t, [
    { t: 0, a: { pose: "light", side: m.i % 2 ? 1 : -1, k: 0, hold: "slowMatch", hold2: "rocketFire", expr: "neutral", lookAt: HYDER_EYE } },
    // the flick: they ready themselves, eyes on the fuse
    { t: T_LIGHT - 0.25 + 0.03 * (m.i % 5), a: { expr: "fierce", lookY: 0.7, k: 0.35 }, dur: 6 },
    // "them.": the matches come down to a hair above the fuse (anticipation)
    { t: T_THEM + 0.025 * (m.i % 5), a: { k: 0.9 }, dur: 7 },
    // the touch: the fuse catches at tl
    { t: m.tl - 0.03, a: { k: 1 }, dur: 3 },
  ]);
  const pl = staffCard(act(out, cam, t, { who: crowd(200 + m.i, "rocket"), p: m.p, a, idle: "hero" }));
  if (t >= m.tl) fuse(out, cam, tipWorld(cam, pl), t, { t0: m.tl, dur: 2.5, size: 0.8, seed: 30 + m.i });
};

/** behind the rows, a file of rocket men with ten-foot staffs swings past (left to right), pennants bobbing above
 *  the rows: the army never stops moving while he reads */
const BEHIND_FILE = { path: [[0, 0], [0, 0]].map((_, k) => { const q = behind(19.5, k ? 12 : -12); return [q[0], q[2]] as [number, number]; }), n: 14, gap: 1.45, v: 1.2, s0: 8, ground: H, seed: 260, flutter: 1.6 };

// =====================================================================================================================
// 6: the first night
// =====================================================================================================================
/** the pair in front of the officers' cook-fire (it backlights them; the Highlander screen-left again: the camera looks
 *  north here), the pot hanging between them */
const HLN = on(-19.35, -46.0), OFN = on(-20.65, -46.15), FIRE = PT("plain", "cookFire", on(-20, -44.6, 0.15));
/** low, looking up a little: the pair from the waist up, the night sky above them (where the drunk rockets fly) */
const NVA: View = { pos: [-20.0, FIRE[1] + 1.25, -51.2], look: [-20.0, FIRE[1] + 1.62, -42.0], fov: 44 };
/** the slow drift down by the fire ends on the two-shot: their feet, the fire and the pot between them (the flop) */
const NVB: View = { pos: [-20.0, FIRE[1] + 1.85, -52.6], look: [-20.0, FIRE[1] + 1.0, -46.0], fov: 42 };
/** the aside: the officer and his tea (right), the dying rocket's smoke curling up at the left, the fire behind */
const NVC: View = { pos: [-20.1, FIRE[1] + 1.62, -49.6], look: [-20.25, FIRE[1] + 1.27, -46.1], fov: 40 };
const T_WOB = B["6.wobble"], T_ZIG = B["6.zigzag"], T_BAR = B["6.barely"], T_WHY = B["6.waste"], T_CAN = B["6.cannonball"], T_FW = B["6.firework"];
/** the flop: a drunk one drops out of the dark behind the fire on "barely", bounces through the cook-fire, skids out
 *  between their feet and lies there by the pot, spinning and sputtering like a pinwheel; it fizzles out on "firework" */
const FLOP_LAND = on(-20.05, -42.9), FLOP_FROM: V3 = [-26.05, 8.5, -23.9];
const FLOP_T0 = T_BAR - 1.5 - 0.05;
const NIGHT_KEYS: Key[] = [
  // already pushing in through the dissolve; a slow drift down from the sky to the pair; a gentle move onto the officer
  { f: S6.a, s: push(NVA, S6.a - 12, 0.0012) },
  { f: S6.a + 16, dur: F(T_BAR) - 4 - (S6.a + 16), s: hold(NVB, F(T_BAR) - 4) },
  move(F(T_WHY) - 2 - 30, push(NVC, F(T_WHY) - 2, 0.0009), 30),
];
const NA = PT("plain", "nightLaunchA", on(-34, 6, 0.6)), NB = PT("plain", "nightLaunchB", on(12, 10, 0.6));
const OFN_KEYS: ActKey[] = [
  // smug by the fire, tea in hand
  { t: 0, a: { pose: "sip", k: 0, hold: "teaCup", hold2: "saucer", expr: "smug", look: -0.2 } },
  { t: B["6.right"] - 0.12, a: { expr: "proud", brow: 1.2, k: 0.15 }, dur: 6 },
  { t: B["6.right"] + 0.45, a: { brow: 0, expr: "smug" }, dur: 8 },
  // the rockets: he glances up, unimpressed
  { t: T_WOB - 0.2, a: { lookY: -0.75, look: 0.25, expr: "side_eye" }, dur: 4 },
  { t: T_ZIG + 0.1, a: { look: -0.35, lookY: -0.6 }, dur: 4 }, { t: T_ZIG + 0.3, a: { look: 0.3 }, dur: 4 },
  // it flops by the pot at their feet: the eyes go down, the face does not move
  { t: T_BAR + 0.05, a: { lookY: 0.75, look: 0.35, expr: "deadpan" }, dur: 4 },
  // "Why waste a cannonball on a firework?": the calm sip
  { t: T_WHY - 0.1, a: { k: 1, expr: "serene", lookY: 0, look: 0, lean: -1 }, dur: 12 },
  { t: T_CAN + 0.05, a: { k: 0.12, expr: "deadpan", lookAt: "cam", lean: 0 }, dur: 10 },
  { t: T_FW + 0.1, a: { brow: 1.4 }, dur: 6 },
];
const HLN_KEYS: ActKey[] = [
  { t: 0, a: { pose: "hips", expr: "grin", look: 0.35 } },
  { t: B["6.right"] - 0.1, a: { expr: "laugh", nod: 0.1 }, dur: 6 }, { t: B["6.right"] + 0.6, a: { expr: "grin", nod: 0 }, dur: 8 },
  // he follows the drunk rockets with his whole head
  { t: T_WOB - 0.15, a: { pose: "point", side: -1, lookY: -0.8, look: -0.3, turn: -0.25, expr: "smile" }, dur: 7 },
  { t: T_WOB + 0.35, a: { look: 0.35, turn: 0.25 }, dur: 6 }, { t: T_ZIG - 0.05, a: { look: -0.4, turn: -0.3, tilt: -8 }, dur: 5 },
  { t: T_ZIG + 0.22, a: { look: 0.4, turn: 0.3, tilt: 8 }, dur: 5 }, { t: T_ZIG + 0.45, a: { look: -0.2, turn: -0.1, tilt: 0 }, dur: 5 },
  // the flop lands by his feet: he jumps back, then laughs at it
  { t: T_BAR - 0.1, a: { pose: "shrug", expr: "shock", lookY: 0.8, look: 0.4, lean: 6 }, dur: 4, snap: true },
  { t: T_BAR + 0.7, a: { pose: "hips", expr: "laugh", lean: 0, lookY: 0.6 }, dur: 8 },
  { t: T_WHY + 0.4, a: { expr: "grin", lookAt: OFN, turn: -0.3 }, dur: 9 },
];
const HLN_BEATS: Beat[] = [{ t: T_BAR - 0.08, kind: "hop", amp: 0.8 }, { t: T_BAR - 0.08, kind: "jolt", amp: 1 }];

// =====================================================================================================================
// camera, lens
// =====================================================================================================================
export const CAMS: Record<number, Key[]> = {
  3: CAMP3_KEYS,
  4: CAMP4_KEYS,
  5: [{ f: S5.a, s: push(HYD, S5.a, 0.0021, [0.9, 0]) }],
  6: NIGHT_KEYS,
};
/** focus: the doubters' eyes; on "soldiers" it racks out (32 m, a shallow lens: the staffs crisp,
 *  the Highlander's face soft but readable at the edge); on "rockets" back to his doubletake (the staffs stay legible);
 *  the pair for 4; Hyder; the night pair, then the officer for the aside */
const NEYES: V3 = [(HLN[0] + OFN[0]) / 2, HLN[1] + 1.47, (HLN[2] + OFN[2]) / 2];
const EYES: V3 = [PAIR[0], PAIR[1] + 1.47, PAIR[2]], HL_EYE: V3 = [HL_P[0], HL_P[1] + 1.47, HL_P[2]];
const FAR_FOCUS: V3 = on(-18.6, -60, 1.0);
const RACK_OUT = F(atIn(3, "soldiers")) - 1, RACK_BACK = F(T_ROCK) - 6;
export const DOF: Dof[] = [
  { f: S3.a - 4, dur: 8, cInf: 8, focus: () => EYES },
  { f: RACK_OUT, dur: 16, cInf: 2.5, focus: rack(EYES, FAR_FOCUS, RACK_OUT, 16) },
  { f: RACK_BACK, dur: 10, cInf: 5, focus: rack(FAR_FOCUS, HL_EYE, RACK_BACK, 10) },
  { f: S4.a - 3, dur: 6, cInf: 10, focus: () => EYES },
  { f: S5.a, cInf: 9, focus: () => HYDER_EYE },
  { f: S6.a - 4, dur: 8, cInf: 8, focus: () => NEYES },
  { f: F(T_WHY) - 26, dur: 24, cInf: 10, focus: rack(NEYES, [OFN[0], OFN[1] + 1.47, OFN[2]], F(T_WHY) - 26, 24) },
];
export const KICKS: Kick[] = [];

/** SOUND (picture_sync): the camp's event times, story seconds. Spyglass up / the move past his shoulder (moveIn-moveEnd); the
 *  bubble pop; the knee-slap loop (rate 1.55 / s from kneeslap, the slap at k % 1 = 0.58-0.65); Hyder's reed pen
 *  (penRate lines / s through shot 5, stopped from flick to writeAgain); his flick; the
 *  fuse ripple (first catch fuseT0, all lit by fuseT0 + fuseRipple); the night: the flop lands (flopLand), hops,
 *  skids and spins, fizzles out (flopOut); the sip */
export const TIMES = {
  spyglass: T_SPOT - 0.25, moveIn: MOVE0 / 30, moveEnd: MOVE1 / 30, laugh: T_LAUGH - 0.12, bubble: DIW - 0.07, kneeslap: DIW - 0.06,
  write: 0, penRate: 1.35, flick: T_LIGHT - 0.3, writeAgain: T_LIGHT + 0.5, fuseT0: FUSE_T0, fuseRipple: FUSE_RIPPLE, flopLand: FLOP_T0 + 1.5, flopOut: FLOP_T0 + 1.5 + 0.32 + 0.45 + 1.4, sip: T_WHY - 0.1,
};

// =====================================================================================================================
// staging
// =====================================================================================================================
export const stage = (shot: ShotDef, t: number, f: number, cam: CamInfo, out: Stage) => {
  void f;
  if (shot.id === 3 || shot.id === 4) {
    doubters(out, cam, t);
    for (const c of COLS) marchFile(out, cam, t, c);
    if (t > DIW - 0.4) diwaliBubble(out, BUBBLE_AT, 0.74, [OF_P[0], OF_P[1] + 2.0, OF_P[2]], t, DIW - 0.07);
  } else if (shot.id === 5) {
    hyderRig(out, cam, t, track(t, HY_KEYS, {}, HY_BEATS), { mahoutLook: (tt) => (tt < T_LIGHT ? -0.35 + 0.15 * Math.sin(tt * 1.3) : 0.4) });
    for (const m of ROWS) rowMan(out, cam, t, m);
    marchFile(out, cam, t, BEHIND_FILE);
  } else if (shot.id === 6) {
    fire(out, FIRE, 0.75, t, { seed: 2, light: true });
    act(out, cam, t, { who: R.highlander, p: HLN, a: track(t, HLN_KEYS, {}, HLN_BEATS) });
    act(out, cam, t, { who: R.officer, p: OFN, a: track(t, OFN_KEYS) });
    // the first night: drunk rockets out of the dark that drop short (nobody hurt), one zigzag close by, the flop
    volley(out, cam, t, { from: [NA, NB], to: [on(-26, -30), on(-6, -34)], t0: B["6.night"] - 0.5, n: 6, spread: 2.4, dur: 2.4, h: 11, wobble: 1, kind: "cork", seed: 61, smokeSize: 0.5, trail: 1.3 });
    rocket(out, cam, t, corkPath(on(-8, 2, 0.6), on(-22, -40), T_ZIG - 0.45, 2.1, { kind: "zig", amp: 3.2, short: 0.62, h: 9, seed: 7 }), { seed: 7, smokeSize: 0.55, trail: 1.5 });
    flop(out, cam, t, { from: FLOP_FROM, at: FLOP_LAND, t0: FLOP_T0, skid: 0.25, hop: 0.6, seed: 9 });
  }
};
