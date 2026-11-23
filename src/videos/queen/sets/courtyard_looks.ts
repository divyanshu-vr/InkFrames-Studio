// The courtyard's five LIGHTS (owner SETS-COURTYARD), registered over looks.ts's placeholder aliases (this module is
// imported by sets/courtyard.ts, after looks.ts: the later registration wins). Palettes: VISUAL_REFS §5.
//   cy_morning  shot 1: a cool, low winter sun from the right-back (the palace side), so the stone faces the lens in
//               soft shade under a pale sky, long soft shadows reach toward the lens, thin haze takes the far ridge.
//               PHASE B: the shade is warm (sunlit paving bounces into it) and the stone keeps its saturation, so the
//               red sandstone reads as RED in the hook's first frame; the twig fire is the only orange. No lamp.
//   cy_blue     shots 11-19a: blue hour. Violet sky and the first stars, violet-blue stone, firelight from below on
//               faces and bamboo (the twig fire's own light), the pot a black disc, the lamp dot lit over the terrace.
//               Saturation held at about 0.45 (the Tughlaq lesson: 0.43-0.48).
//   cy_today    shot 19b: the same frame today. Flat, bright, hazy daylight on raw brick, cement and a green net.
// The sun is camera-relative (az 0 = straight ahead of the lens, +90 = screen right, 180 = behind the lens).
import { alias } from "../looks";

alias("cy_morning", "morning", {
  az: 64, el: 17,
  lit: [1.52, 1.4, 1.24], shade: [0.8, 0.7, 0.8], lift: [0.04, 0.035, 0.05],
  charTint: [0.99, 0.975, 0.96], charShade: 0.88, actorShadow: true,
  top: "#8fa9c4", hor: "#ebd9cc", fog: "#e6d6cf", fogNear: 30, fogFar: 480, sunDisc: "#000000",
  sunCol: "#fff0dc", sunI: 2.6, glow: 0.55, glowCard: 0.3,
}, {
  sky: { c: ["#ebd9cc", "#dcd6d6", "#bdc9d8", "#a3b7cd", "#8fa9c4"], e: [0, 4, 11, 24, 48] }, sat: 1.0, clouds: false,
  bounce: [0.035, 0.018, 0.008],
}, { amb: 1.15, ambCap: 0.36, shadeSat: 0.98, chroma: 0.2, bounce: 0.24, ground: "#d4a688", haze: [0.003, 0, 9, 0.5], hazeStart: 16, soft: 0.08, shafts: 0, ao: [70, 4.4], aoTint: [1.0, 1.12, 1.3] });

alias("cy_blue", "night", {
  az: 150, el: 32,
  lit: [0.3, 0.31, 0.58], shade: [0.16, 0.165, 0.34], lift: [0.03, 0.028, 0.06],
  charTint: [0.74, 0.78, 1.0],
  top: "#2b3a67", hor: "#6a5a8e", fog: "#5a4a70", fogNear: 40, fogFar: 600,
  glow: 1.5, glowCard: 1.1,
}, {
  sky: { c: ["#6a5a8e", "#5a5288", "#46487c", "#374272", "#2b3a67"], e: [0, 5, 12, 24, 50] }, stars: 0.4, clouds: false, sat: 0.4,
}, { ambCap: 0.5, haze: [0.002, 0, 8, 0.2], hazeStart: 20, shadeSat: 0.6 }, {
  // the night grade with its saturation pulled back (the frame measured 0.52-0.54 under the shared night grade)
  ky: [0, 0.075, 0.215, 0.5, 0.78, 0.93, 1],
  sat: [0.8, 0.86, 0.94],
  tintS: [0.03, -0.006], tintM: [0.006, -0.002], tintH: [-0.012, 0.012],
  vig: [0.26, 0.36],
});

alias("cy_today", "day", {
  az: 118, el: 52,
  lit: [1.5, 1.48, 1.42], shade: [0.62, 0.62, 0.7], lift: [0.05, 0.05, 0.07],
  top: "#a9c8e6", hor: "#e6dcc8", fog: "#e6dcc8", fogNear: 60, fogFar: 900,
  glow: 0, glowCard: 0,
}, {
  sky: { c: ["#e6dcc8", "#d6dce0", "#c0d2e4", "#b2cbe5", "#a9c8e6"], e: [0, 4, 10, 22, 45] }, sat: 1.04, clouds: false,
}, { haze: [0.002, 0, 12, 0.4], hazeStart: 30, ao: [70, 4.4] });

// ---- v2.4: the HOME frame (tall_close) in shots 9a and 9b, while the court waits: noon, then sunset ----
// cy_noon: a high, hard winter sun from behind the lens on the right, so the stone facing the lens is sunlit and a
// touch bleached, shadows short and crisp (but soft-edged: no harsh beams), a pale washed sky. The fire is a small
// warm accent only (its light is turned down in courtyard.ts).
alias("cy_noon", "morning", {
  az: 138, el: 40,
  lit: [1.48, 1.44, 1.36], shade: [0.66, 0.62, 0.7], lift: [0.05, 0.045, 0.055],
  charTint: [1.0, 0.985, 0.96], charShade: 0.9, actorShadow: true,
  top: "#a7bfd6", hor: "#ece4da", fog: "#e9e2da", fogNear: 40, fogFar: 600, sunDisc: "#000000",
  sunCol: "#fffaf0", sunI: 2.5, glow: 0.35, glowCard: 0.2,
}, {
  sky: { c: ["#ece4da", "#dfe0e2", "#c8d5e2", "#b4c8dc", "#a7bfd6"], e: [0, 4, 11, 24, 50] }, sat: 0.9, clouds: false,
  bounce: [0.03, 0.022, 0.012],
}, { amb: 1.1, ambCap: 0.34, shadeSat: 0.88, chroma: 0.2, bounce: 0.2, ground: "#d8b49c", haze: [0.0025, 0, 10, 0.4], hazeStart: 18, soft: 0.07, shafts: 0, ao: [70, 4.4], aoTint: [1.0, 1.1, 1.25] }, {
  ky: [0.03, 0.12, 0.275, 0.555, 0.81, 0.93, 0.985],   // the top rolled off: bright, never clipped
  sat: [0.95, 1.0, 0.92],
  tintS: [0.02, -0.004], tintM: [0, 0], tintH: [-0.004, 0.004],
  vig: [0.1, 0.45],
});
// cy_sunset: a low warm orange sun from the right, a touch behind the lens, so long soft shadows rake right across the
// paving and the walls at a grazing angle, every right-facing edge glows orange and the stone facing the lens takes a
// warm glow (violet-tinged in its shade) under a warm gradient sky. Saturation held back in the grade (sunsets run hot: the skill's
// 0.43-0.48 lesson). The lamp is NOT lit yet (blue hour only).
alias("cy_sunset", "morning", {
  az: 96, el: 6,
  lit: [1.68, 1.06, 0.6], shade: [0.54, 0.41, 0.5], lift: [0.045, 0.03, 0.045],
  charTint: [1.0, 0.91, 0.82], charShade: 0.87, actorShadow: true,
  top: "#5f6c9c", hor: "#f0b07c", fog: "#e2aa8c", fogNear: 30, fogFar: 520, sunDisc: "#000000",
  sunCol: "#ffa868", sunI: 2.3, glow: 0.75, glowCard: 0.5,
}, {
  sky: { c: ["#f0b07c", "#e39c80", "#b98c9c", "#8a82a6", "#5f6c9c"], e: [0, 4, 11, 24, 50] }, sat: 0.92, clouds: false,
  bounce: [0.04, 0.02, 0.01],
}, { amb: 1.12, ambCap: 0.36, shadeSat: 0.85, chroma: 0.25, wrap: 0.3, bounce: 0.22, ground: "#c98a62", haze: [0.003, 0, 9, 0.55], hazeStart: 16, soft: 0.1, shafts: 0, ao: [70, 4.4], aoTint: [1.0, 1.12, 1.3] }, {
  ky: [0.025, 0.11, 0.26, 0.54, 0.8, 0.925, 0.985],
  sat: [0.86, 0.9, 0.9],
  tintS: [0.03, -0.01], tintM: [0, -0.002], tintH: [-0.012, 0.004],
  vig: [0.16, 0.42],
});
