// The court's three LIGHT STATES (owner SETS-COURT): court_morning (shots 7-8), court_noon (9a), court_sunset (9b-10).
// They are the film's CLOCK: one shaft of sunlight crosses Birbal's empty cushion in all three, and it moves like the
// sun itself (VISUAL_PLAN §2, VISUAL_REFS §2b, §5):
//   morning  cool white, through the JALI in the back wall (upper left of the frame), a diagonal of soft rays onto the
//            cushion, dust in it; braziers bright
//   noon     nearly white, steep and short, through a roof light (never in frame); braziers dimmer, the hall
//            flatter and lighter
//   sunset   warm, long and low from screen right (a low window in the east wall, off frame): one gentle streak
//            across the hall over the cushion, above the captions; violet shade, candles lit
// The hall is CLOSED (roof and walls), so everything but the sunlit patches is lit by the shade / ambient terms, the
// coal and candle glows and a bounce glow off the sunlit cushion: the shade colour sets the hall, the lit colour the
// patch. The sun is camera-relative (world.ts): az is measured from the lens axis (0 = straight ahead, + = screen
// right, 180 = behind the lens), el above the horizon. court.ts cuts each state's opening where THIS sun, drawn back
// from the cushion, meets the wall or the roof: change COURT_SUN and the openings follow.
// The character cards never shade the sun here (court.ts SET.CARD_SHADOWS false; world.ts keeps them out of the
// shadow map), so a shaft may cross the court.
import { alias } from "../looks";
import type { GradeParams } from "../grade";

/** the three suns (degrees): az from the lens axis (+ = screen right), el above the horizon */
export const COURT_SUN: Record<string, { az: number; el: number }> = {
  court_morning: { az: -12, el: 27 },
  court_noon: { az: 30, el: 70 },
  court_sunset: { az: 100, el: 14 },
};

const NO_DISC = { sunDisc: "#000000", actorShadow: false, tail: false, fogNear: 30, fogFar: 260 };
/** the hall is an interior: more ambient than a street (the cap follows the key), short thin haze, real volumetric
 *  light only where sun and shadow meet (the shaft), soft shadows. Phase B2 (the user: "a bit too harsh, a bit too
 *  direct"): a gentler key, lifted shade, more fill and ground bounce, wider terminators, softer shadow edges, a toe
 *  lifted and highlights rolled off in the grade, so the hall reads warm and soft-lit. The sun term is lit - shade x amb
 *  (shade.ts): it stays about twice the ambient, or the sunlit patches (the clock) vanish */
const ENV = { hdri: "corridor" as const, amb: 1.0, ambCap: 0.34, chroma: 0.2, shadeSat: 0.74, bounce: 0.16, wrap: 0.22, haze: [0.0012, 0, 6, 0.25] as [number, number, number, number], hazeStart: 9,
  shafts: 0.006, shaftG: 0.45, shaftDist: 16, shaftHaze: 0, ao: [70, 3.8] as [number, number], soft: 0.05 };

const G_MORNING: GradeParams = { ky: [0.03, 0.13, 0.3, 0.59, 0.82, 0.93, 0.98], sat: [0.96, 0.97, 0.92], tintS: [0.016, 0.0], tintM: [0.004, -0.002], tintH: [0.004, -0.002], vig: [0.2, 0.4] };
const G_NOON: GradeParams = { ky: [0.035, 0.14, 0.32, 0.62, 0.84, 0.94, 0.985], sat: [0.95, 0.95, 0.88], tintS: [0.012, 0.002], tintM: [0, 0], tintH: [-0.004, 0.004], vig: [0.14, 0.44] };
const G_SUNSET: GradeParams = { ky: [0.028, 0.12, 0.28, 0.56, 0.8, 0.925, 0.98], sat: [0.9, 0.9, 0.86], tintS: [0.04, -0.01], tintM: [0, 0], tintH: [-0.016, 0.006], vig: [0.24, 0.38] };

alias("court_morning", "afternoon", {
  ...COURT_SUN.court_morning, ...NO_DISC,
  lit: [2.05, 2.15, 2.35], shade: [0.5, 0.48, 0.5], lift: [0.045, 0.042, 0.055],
  charTint: [0.95, 0.96, 1.0], charShade: 0.9, sideTint: [0.9, 0.92, 1.0], blob: [0.6, 0.6, 0.72], contact: [0.24, 0.24, 0.38],
  sunCol: "#f2f4fb", top: "#b9cde6", hor: "#e9eef4", fog: "#7c5a60", glow: 1.0, glowCard: 0.5,
}, { sky: { c: ["#eef2f6", "#e2ebf4", "#cfe0f0", "#bdd3ec", "#a9c5e6"], e: [0, 4, 11, 22, 48] }, bounce: [0.09, 0.07, 0.06], sat: 0.85 },
  { ...ENV, ground: "#8a5a50" }, G_MORNING);

alias("court_noon", "afternoon", {
  ...COURT_SUN.court_noon, ...NO_DISC,
  lit: [2.2, 2.15, 2.0], shade: [0.66, 0.6, 0.58], lift: [0.05, 0.045, 0.045],
  charTint: [1.0, 0.985, 0.95], charShade: 0.92, sideTint: [0.94, 0.92, 0.96], blob: [0.64, 0.6, 0.64], contact: [0.26, 0.22, 0.3],
  sunCol: "#fffdf0", top: "#9cc0ea", hor: "#f2f1ea", fog: "#9a6a60", glow: 0.42, glowCard: 0.25,
}, { sky: { c: ["#f6f4ec", "#eef1f0", "#dfeaf4", "#cfe0f2", "#bfd6f0"], e: [0, 4, 11, 22, 48] }, bounce: [0.13, 0.09, 0.06], sat: 0.86 },
  { ...ENV, amb: 1.05, ambCap: 0.38, ground: "#a06a58" }, G_NOON);

alias("court_sunset", "afternoon", {
  ...COURT_SUN.court_sunset, ...NO_DISC,
  lit: [2.5, 1.68, 1.0], shade: [0.45, 0.39, 0.5], lift: [0.045, 0.035, 0.06],
  charTint: [1.0, 0.9, 0.82], charShade: 0.9, sideTint: [0.86, 0.84, 1.0], blob: [0.62, 0.58, 0.8], contact: [0.2, 0.2, 0.38],
  sunCol: "#ffb672", top: "#6f83b8", hor: "#ffb878", fog: "#6a4660", glow: 1.15, glowCard: 0.75,
}, { sky: { c: ["#ffbf82", "#ffb070", "#f2a078", "#c895a0", "#8a8fc0"], e: [0, 4, 10, 20, 42] }, bounce: [0.1, 0.065, 0.035], sat: 0.82 },
  { ...ENV, amb: 0.95, ambCap: 0.32, chroma: 0.22, ground: "#7a4a48" }, G_SUNSET);
