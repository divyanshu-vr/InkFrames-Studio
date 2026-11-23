// SETS-WORLD private light variants (owner SETS-WORLD), registered with all three registries (lights.ts, env.ts,
// grade.ts) the way looks.ts does it. The film's shots name the shared lights (chart, kitchen, golden, overcast, stadium:
// SETS-PLAIN's aliases); these are tuned for the SETS-WORLD places and are what each set's LIGHT defaults to in
// RocketsPreview. To use them in the film, shots.ts (main) names them instead (request in the SETS-WORLD report), or
// looks.ts aliases its names to them. The sea lights (sea_day, sea_storm, sea_dawn) live in sets/sea.ts.
import { LIGHTS, LOOK, registerLight } from "../lights";
import { registerEnvLook } from "../env";
import { registerGrade } from "../grade";

/** the chart stage: a warm, soft study light from the upper left (parchment reads cream, never grey), deep AO */
registerLight("w_chart", {
  ...LIGHTS.interior, az: -38, el: 46,
  lit: [1.5, 1.38, 1.16], shade: [0.6, 0.54, 0.58], lift: [0.05, 0.045, 0.05], lambert: 0.3, sideK: 0.86, term: 0.26,
  charTint: [1.0, 0.96, 0.9], sunCol: "#fff1da", fog: "#3a2f28", fogNear: 60, fogFar: 260, glow: 0.4, glowCard: 0.3,
  contact: [0.3, 0.27, 0.3], tail: false,
}, { ...LOOK.interior, sat: 1.02, bounce: [0.03, 0.02, 0.008] });
registerEnvLook("w_chart", { hdri: "room", amb: 1.0, chroma: 0.12, wrap: 0.24, bounce: 0.12, ground: "#c9a878", haze: [0, 0, 6, 0], hazeStart: 30, shafts: 0, ao: [60, 4.4], soft: 0.06 }, "interior");
registerGrade("w_chart", { ky: [0.02, 0.15, 0.34, 0.63, 0.865, 0.955, 1], sat: [0.98, 1.08, 1.0], tintS: [-0.012, 0.022], tintM: [-0.02, 0.012], tintH: [-0.016, 0.006], vig: [0.24, 0.4] });

/** the modern kitchen: bright clean morning daylight from a window on the left, cool-neutral, soft shadows */
registerLight("w_kitchen", {
  ...LIGHTS.interior, az: -55, el: 34,
  lit: [1.5, 1.46, 1.38], shade: [0.66, 0.68, 0.76], lift: [0.05, 0.055, 0.07], lambert: 0.3, sideK: 0.86, term: 0.25,
  fog: "#dfe6ea", fogNear: 40, fogFar: 300, glow: 0.55, glowCard: 0.3, contact: [0.3, 0.31, 0.38], tail: false,
}, { ...LOOK.interior, sat: 1.04, bounce: [0.02, 0.02, 0.022] });
registerEnvLook("w_kitchen", { hdri: "room", amb: 1.02, chroma: 0.18, wrap: 0.24, bounce: 0.1, ground: "#d8d4cc", haze: [0, 0, 6, 0], shafts: 0, ao: [64, 4.4], soft: 0.07 }, "interior");
registerGrade("w_kitchen", { ky: [0.02, 0.16, 0.35, 0.64, 0.87, 0.96, 1], sat: [1.02, 1.14, 1.05], tintS: [0.02, -0.004], tintM: [0.004, -0.002], tintH: [-0.004, 0.002], vig: [0.14, 0.45] });

/** Woolwich, c. 1804-07: a cool grey Thames overcast (VISUAL_REFS 3e, sky #B8C2CC -> #D9DEE2); the hall lit softly through
 *  its tall north windows: low contrast, soft shadows, cool-neutral lit, a warmer timber bounce */
registerLight("w_overcast", {
  ...LIGHTS.interior, az: -62, el: 36,
  lit: [1.36, 1.38, 1.4], shade: [0.7, 0.72, 0.8], lift: [0.06, 0.065, 0.08], lambert: 0.26, sideK: 0.9, term: 0.32,
  sunCol: "#eef2f6", sunI: 1.6, fog: "#cfd6dc", fogNear: 40, fogFar: 700, glow: 0.4, glowCard: 0.3, contact: [0.32, 0.33, 0.4], tail: false,
}, { ...LOOK.interior, sky: { c: ["#d9dee2", "#d0d6dc", "#c6ced6", "#bec7d0", "#b8c2cc"], e: [0, 4, 10, 22, 45] }, cloud: { lit: "#e6eaee", mid: "#ccd2da", shade: "#aab4c2" }, sat: 0.98, bounce: [0.03, 0.022, 0.012],
  // the Thames under an overcast sky: grey-green body, pale silver crests, dark troughs (water.ts MirrorWater marks)
  water: { near: "#4e6a64", mid: "#5f7a74", far: "#93a8a6", crest: "#d4dedb", trough: "#34484a", glint: "#f2f6f6", shade: [0.62, 0.66, 0.72] } });
registerEnvLook("w_overcast", { hdri: "room", amb: 1.06, chroma: 0.12, wrap: 0.3, bounce: 0.12, ground: "#b9ad98", haze: [0.002, 0, 8, 0.2], hazeStart: 25, shafts: 0, ao: [70, 4.6], soft: 0.25 }, "interior");
registerGrade("w_overcast", { ky: [0.02, 0.15, 0.34, 0.63, 0.86, 0.95, 1], sat: [0.95, 1.06, 1.0], tintS: [0.02, -0.004], tintM: [0.006, -0.002], tintH: [0.0, 0.0], vig: [0.2, 0.42] });

/** the stadium at night: cool-white floodlight key from high above, deep blue shade, a warm turf bounce, a near-black
 *  navy sky (the floodlit bowl glows against it) */
registerLight("w_stadium", {
  ...LIGHTS.night, az: 165, el: 50,
  lit: [1.5, 1.48, 1.46], shade: [0.2, 0.22, 0.38], lift: [0.03, 0.035, 0.07], lambert: 0.3, sideK: 0.86, term: 0.2,
  charTint: [1.0, 0.98, 0.96], charShade: 0.86, sideTint: [0.88, 0.9, 1.0],
  top: "#05070f", hor: "#1c2440", fog: "#1a2036", fogNear: 120, fogFar: 900, sunDisc: "#000000", sunCol: "#f4f6ff", sunI: 2.6,
  sky: "#283050", ground: "#2a4a2a", hemiI: 0.45, glow: 1, glowCard: 0.8, contact: [0.24, 0.26, 0.36], tail: false,
}, { ...LOOK.night, sky: { c: ["#26304e", "#1a2240", "#10182e", "#0a1020", "#05070f"], e: [0, 4, 10, 22, 50] }, stars: 0.12, clouds: false, sat: 1.06, bounce: [0.01, 0.025, 0.01] });
registerEnvLook("w_stadium", { hdri: "field", amb: 1.0, spec: 1.0, sunSpec: 0.5, chroma: 0.2, bounce: 0.08, ground: "#3e8e3a", haze: [0.0016, 0, 30, 0.35], hazeStart: 40, shafts: 0, ao: [60, 4.0], soft: 0.15 }, "night");
registerGrade("w_stadium", { ky: [0, 0.09, 0.24, 0.52, 0.8, 0.94, 1], sat: [1.05, 1.12, 1.04], tintS: [0.03, -0.006], tintM: [0.004, 0], tintH: [-0.006, 0.004], vig: [0.22, 0.4] });
