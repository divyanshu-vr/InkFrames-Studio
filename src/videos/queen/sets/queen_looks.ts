// THE FILM'S SEVEN LIGHTS (BRIEF §3; owner FOUNDATION). For the voiced animatic they are aliases of approved presets;
// the set owners retune them in place (names are the contract: shots.ts names them).
//   yard_morning   the film yard, early: the courtyard's clear morning (cy_morning)
//   yard_late      late afternoon (the hook, 12b, 13): the courtyard's sunset, softened (lower contrast, warmer shade)
//   lane_day       the Bombay lane, afternoon: the shared day preset, a touch warmer
//   tea_late       the tea shop, late afternoon: cy_sunset through a shop front, softer
//   hall_dark      the cinema hall: dark PLUM, never black; faces lit (cool, silver-ish) by the screen
//   hall_today     the school hall today: flat cool tube light
//   strip_black    the film strip on black: neutral light for the cards inside the frames; the set itself is black
import "./courtyard_looks";
import "./court_looks";
import { alias } from "../looks";

// yard_* (SETS-YARD r3): morning = soft, cool, high sun from behind-right of the lens through the muslin, hazy sea sky;
// late = warm, low, long soft shadows. Both: fog from 14 m so the far roofs and the clock tower sit in the sea haze.
alias("yard_morning", "cy_morning", {
  az: 130, el: 32, lit: [1.36, 1.35, 1.32], shade: [0.84, 0.85, 0.92], lift: [0.05, 0.05, 0.06],
  top: "#9fb9d0", hor: "#e8e4dc", fog: "#dfe0dc", fogNear: 14, fogFar: 170, sunCol: "#fff6ea", sunI: 1.9,
}, { sky: { c: ["#e8e4dc", "#dfe1df", "#cdd8e0", "#b4c8d8", "#9fb9d0"], e: [0, 4, 11, 24, 48] } }, { ground: "#d8ccb0", shafts: 0 });
alias("yard_late", "cy_sunset", {
  az: 120, el: 14, lit: [1.6, 1.22, 0.86], shade: [0.66, 0.55, 0.6], lift: [0.06, 0.045, 0.055], sunI: 2.0, fogNear: 14, fogFar: 170,
}, {}, { shafts: 0 });
// lane_day (SETS-LANE r3): warm afternoon side light, long soft shadows, a pale sea-haze sky. The sun is camera-relative:
// az -149 puts it (for `lane`, looking -z) at world angle ~-164 deg, el 36, raking the lane from behind-left. The
// orbit of 5 turns the camera 180 degrees: the joined take must hold the WORLD sun (main: override az per frame, or use
// lane_day_rev after the orbit). lane_day_up / lane_day_rev are the same world sun for the preview views.
const LANE_L = {
  el: 36, lit: [1.58, 1.42, 1.18] as [number, number, number], shade: [0.72, 0.64, 0.7] as [number, number, number],
  lift: [0.045, 0.04, 0.05] as [number, number, number], charTint: [0.99, 0.975, 0.96] as [number, number, number], charShade: 0.9,
  actorShadow: true, top: "#a9bccb", hor: "#ece0cf", fog: "#e8dccb", fogNear: 28, fogFar: 300, sunDisc: "#000000",
  sunCol: "#ffe6c4", sunI: 2.4, glow: 0.4, glowCard: 0.25,
};
const LANE_K = { sky: { c: ["#ece0cf", "#e4ddd2", "#cdd2d4", "#b9c6cf", "#a9bccb"], e: [0, 4, 11, 24, 48] }, sat: 1, clouds: false };
const LANE_E = { ground: "#cdb79a", soft: 0.1 };
alias("lane_day", "cy_morning", { ...LANE_L, az: -149 }, LANE_K, LANE_E);
alias("lane_day_up", "cy_morning", { ...LANE_L, az: -74 }, LANE_K, LANE_E);
alias("lane_day_rev", "cy_morning", { ...LANE_L, az: 100 }, LANE_K, LANE_E);
// tea_late (SETS-TEA r3): the sun is high-ish behind the lens on the right (az 128, el 30), so the shop's roof and right
// wall keep the inside in COOL shade while the lane beyond the open front is sunlit and bright; the stove's coals add
// the warm glow on the cook's side (sets/tea.ts glows); cards in the shade stay cream (charShade 0.9, warm charTint).
alias("tea_late", "cy_sunset", {
  az: 128, el: 30, lit: [1.62, 1.32, 0.98], shade: [0.57, 0.6, 0.7], lift: [0.06, 0.066, 0.088],
  charTint: [1.0, 0.95, 0.89], charShade: 0.9, sunCol: "#ffd6a6", sunI: 2.0, glow: 1.0, glowCard: 0.55,
  fog: "#e6d4bc", fogNear: 40, fogFar: 600 },
  {},
  { amb: 1.18, ambCap: 0.4, shadeSat: 0.8, chroma: 0.22, bounce: 0.28, ground: "#bfae90", hazeStart: 9, aoTint: [1.0, 1.1, 1.24] },
  { ky: [0.025, 0.11, 0.26, 0.54, 0.8, 0.925, 0.985], sat: [0.9, 0.93, 0.92], tintS: [0.03, -0.008], tintM: [0, 0], tintH: [-0.012, 0.006], vig: [0.16, 0.42] });
// hall_dark (SETS-HALL r3): the key is the SCREEN (az 0 = from the stage, low): a cool silver light on the front of
// everything, a plum shade, blacks lifted (never black), faces kept cream (charTint); no shafts (the beam is the set's).
alias("hall_dark", "court_morning", {
  az: 0, el: 18,
  lit: [0.85, 0.9, 1.08], shade: [0.36, 0.26, 0.42], lift: [0.07, 0.05, 0.085],
  charTint: [0.9, 0.89, 0.96], sideTint: [0.88, 0.88, 1.0], sunCol: "#dfe6ff",
  fog: "#2c1f36", fogNear: 30, fogFar: 200, sunDisc: "#000000", actorShadow: false, tail: false, glow: 0.8, glowCard: 0.6,
  ground: "#3a2834",
}, {}, { shafts: 0, chroma: 0.1, ambCap: 0.5, ground: "#3a2834" }, {
  ky: [0.045, 0.17, 0.36, 0.63, 0.86, 0.95, 1], sat: [0.92, 1.1, 1.22],
  tintS: [0.03, 0.028], tintM: [0.006, 0.004], tintH: [-0.004, -0.002], vig: [0.24, 0.38],
});
// hall_today (SETS-HALL r3): flat cool tube light from the hall behind the lens; the stage lamps are the set's glows
alias("hall_today", "court_noon", {
  az: 180, el: 35,
  lit: [1.3, 1.32, 1.34], shade: [0.74, 0.76, 0.82], lift: [0.08, 0.08, 0.09], charTint: [1.0, 1.0, 1.0],
  sunDisc: "#000000", actorShadow: false, tail: false, glow: 0.5, glowCard: 0.3,
}, {}, { shafts: 0 });
alias("strip_black", "court_noon", {
  lit: [1.15, 1.15, 1.15], shade: [0.7, 0.7, 0.7], lift: [0.05, 0.05, 0.05], charTint: [1.0, 1.0, 1.0],
  fog: "#000000", fogNear: 200, fogFar: 400, sunDisc: "#000000", actorShadow: false, tail: false, glow: 0, glowCard: 0,
});
