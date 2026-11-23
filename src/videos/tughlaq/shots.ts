// The film's shot list (owned by main): one shot = one stretch of ONE set under ONE light, anchored to the canonical
// script's words (timing.ts), plus the dissolves at the five place changes and the planned hard cuts. PURE (imports
// timing.ts and types only): scripts/tughlaq-meta.mjs exports it for QA (shots.json) without a browser.
// Rules: a shot boundary WITHOUT an XFADE entry is a hard cut (budget: 4 per film, VISUAL_PLAN §5 plans 1-2);
// a boundary WITH one is a dissolve on the two persistent canvases (transit.ts decides how it looks). Never put a
// hard cut inside a shot (a camera key with cut: true): QA and the cut counter only see shot boundaries.
import type { SetName } from "./sets/types";
import type { LightName } from "./lights";
import { FPS, at, atIn, lineStart, lineEnd, TOTAL } from "./timing";

export type Seq = "court" | "village" | "classroom" | "fort" | "pocket" | "punch";
export type ShotDef = { id: number; a: number; b: number; set: SetName; light: LightName; seq: Seq; beat: string };

/** VISUAL_PLAN §4 beats -> onset (s) of the word that starts each one (scenes anchor their keys to these) */
export const BEATS: Record<string, number> = {
  "1.1": at(1, 0), "1.2": at(2, 0), "1.3": at(3, 0), "1.4": at(4, 0), "1.4b": atIn(4, "Your"), "1.5": at(5, 0), "1.5b": atIn(5, "Then"),
  "2.1": at(6, 0), "2.2": at(7, 0), "2.2b": atIn(7, "Merchants"), "2.2c": atIn(7, "Whole"), "2.3": at(8, 0), "2.4": atIn(8, "Wait"),
  "2.5": at(9, 0), "2.6": atIn(9, "His"),
  "3.1": at(10, 0), "3.2": atIn(10, "By"),
  "4.1": at(11, 0), "4.1b": atIn(11, "Sultan"), "4.2": atIn(11, "Bring"), "4.3": at(12, 0), "4.4": atIn(12, "The", 2),
  "5.1": at(13, 0), "5.2": atIn(13, "A"),
  "6.1": at(14, 0), "6.2": atIn(14, "He", 2),
};
/** frame in the middle of the pause before script line n (where a place change is centred) */
export const gapFrame = (n: number) => Math.round(((lineEnd(n - 1) + lineStart(n)) / 2) * FPS);
/** the planned hard cut: the "By lunch" time jump, 2 f before "By" (reactions lead their word) */
export const CUT_LUNCH = Math.round(BEATS["3.2"] * FPS) - 2;

const X6 = gapFrame(6), X10 = gapFrame(10), X11 = gapFrame(11), X13 = gapFrame(13), X14 = gapFrame(14);
/** the same-set TIME dissolve inside the fort ("three years later" passes): centred 2 f before "the Sultan", so the young
 *  Sultan gets ~1 s under the falling coins first and the old one slumps on "gives up" */
export const X11B = Math.round(atIn(11, "Sultan") * FPS) - 2;
export const SHOTS: ShotDef[] = [
  { id: 1, a: 0, b: X6, set: "hall", light: "afternoon", seq: "court", beat: "SEQ 1 the court, 1330: copper coin, decree, treasurer, the coin flies out (lines 1-5)" },
  { id: 2, a: X6, b: X10, set: "village", light: "day", seq: "village", beat: "SEQ 2 village of smiths: forging, taxes, horses, the money changer (lines 6-9)" },
  { id: 3, a: X10, b: CUT_LUNCH, set: "school", light: "interior", seq: "classroom", beat: "SEQ 3 classroom today: any paper star is a gold star (line 10a)" },
  { id: 4, a: CUT_LUNCH, b: X11, set: "school", light: "interior", seq: "classroom", beat: "SEQ 3 HARD CUT: by lunch the whole class owns scissors (line 10b)" },
  { id: 5, a: X11, b: X11B, set: "fort", light: "golden", seq: "fort", beat: "SEQ 4a the fort, golden: copper rains on the young Sultan (line 11 'Three years')" },
  { id: 6, a: X11B, b: X13, set: "fort", light: "sunset", seq: "fort", beat: "SEQ 4b TIME DISSOLVE three years later (old Sultan, sunset): he gives up, the payout, the queue, copper hills (lines 11-12)" },
  { id: 7, a: X13, b: X14, set: "school", light: "interior", seq: "pocket", beat: "SEQ 5 your pocket: the twenty-rupee coin at the canteen (line 13)" },
  { id: 8, a: X14, b: TOTAL, set: "fort", light: "sunset", seq: "punch", beat: "SEQ 6 the punch: right idea, forgot to make it hard to copy (line 14)" },
];
/** dissolves (frames) INTO a shot, by shot id: the five place changes (court->village, village->school,
 *  school->fort, fort->canteen, canteen->fort). CAMERA makes them moving match-dissolves (transit.ts). */
export const XFADE: Record<number, number> = { 2: 10, 3: 10, 5: 8, 6: 18, 7: 8, 8: 8 };
/** planned hard cuts (shot start frames without a dissolve) */
export const CUTS: number[] = SHOTS.slice(1).filter((s) => !XFADE[s.id]).map((s) => s.a);
export const shotById = (id: number) => SHOTS[Math.max(0, Math.min(SHOTS.length - 1, id - 1))];
