// Light presets per time of day. The sun is CAMERA-RELATIVE and frozen per shot (world.ts update()):
// az = degrees from the shot camera's forward axis (0 = sun straight ahead = backlight, +90 = screen right,
// 180 = behind camera), el = elevation. lit/shade/lift are LINEAR RGB multipliers for shade.ts (may exceed 1).
// Tughlaq (owner SETS-B): day = the village MIDDAY (alias "midday"); afternoon = the court's warm raking sun; golden /
// sunset = the fort (the same values as SETS-A's fort_golden / fort_sunset variants); interior = the school's cool
// daylight. night / dawn / cosmic: the Diwali presets, kept intact.
// Extension point: registerLight(name, preset, look) adds a preset at module load (a set may register a private
// variant); register its grade with grade.ts registerGrade(name, params). Unknown names fall back to "day" (warning).
type C3 = [number, number, number];
export type BuiltinLight = "day" | "midday" | "golden" | "night" | "dawn" | "cosmic" | "afternoon" | "interior" | "sunset";
export type LightName = BuiltinLight | (string & {});
export type LightPreset = {
  az: number; el: number;
  lit: C3; shade: C3; lift: C3; lambert: number; sideK: number; term: number;      // world two-tone (shade.ts)
  charTint: C3; charShade: number; charGrad: number; bodyGrad: number; sideTint: C3; // character cards (cast.ts)
  blob: C3; actorShadow: boolean;                                                    // contact blobs / card shadows
  top: string; hor: string; skyCurve: C3; fog: string; fogNear: number; fogFar: number; sunDisc: string; // depth.md 6.5
  sunCol: string; sunI: number; sky: string; ground: string; hemiI: number;         // three lights (unpatched mats only)
  bias: number; normalBias: number;
  /** lamp glow strength multiplier for this light (0 by day) and the card share of it */
  glow: number; glowCard: number;
  /** contact-shadow colour under standing cards (linear multiply) and whether cards get a sun-direction shadow tail;
   *  default: cast.ts table for the Diwali lights, else day */
  contact?: C3; tail?: boolean;
};
export const LIGHTS: Record<string, LightPreset> = {
  /** the village, 1330: MIDDAY over the Doab. High warm-white sun (short shadows) from the side, warm bounce in the
   *  shade (sunlit dust), lavender only in the deep shade; dusty pale horizon, deep blue zenith; forge glow on */
  day: {
    az: 68, el: 62,
    lit: [1.6, 1.5, 1.32], shade: [0.52, 0.46, 0.45], lift: [0.05, 0.05, 0.075], lambert: 0.3, sideK: 0.84, term: 0.22,
    charTint: [1.0, 0.95, 0.9], charShade: 0.87, charGrad: 0.07, bodyGrad: 0.2, sideTint: [0.93, 0.9, 0.96],
    blob: [0.62, 0.58, 0.58], actorShadow: false,
    top: "#3a78d0", hor: "#e2ddd0", skyCurve: [0.0, 0.5, 0.6], fog: "#ddd9cf", fogNear: 80, fogFar: 1900, sunDisc: "#000000",
    sunCol: "#fff3e0", sunI: 2.8, sky: "#dcecff", ground: "#b49a78", hemiI: 0.55,
    bias: -0.00025, normalBias: 0.015, glow: 0.45, glowCard: 0.3,
    contact: [0.22, 0.2, 0.3], tail: true,
  },
  /** the fort, 1330: golden hour, backlit low sun. FIX ROUND 1 (review item 8, the reference sunset street): a GOLD
   *  (not orange) key, BLUE-violet shade, a blue zenith over a peach-gold horizon, orange left to the copper and the sun.
   *  The blue is in the shade MULTIPLIER and the lift is low and warm, so copper / brass (red-heavy albedos) stay warm in
   *  shade while stone and sand go blue-violet (a blue lift would turn every copper coin purple). */
  golden: {
    az: 8, el: 8.5,
    lit: [1.64, 1.14, 0.64], shade: [0.14, 0.155, 0.45], lift: [0.04, 0.03, 0.035], lambert: 0.34, sideK: 0.82, term: 0.08,
    charTint: [1.0, 0.92, 0.8], charShade: 0.88, charGrad: 0.1, bodyGrad: 0.25, sideTint: [0.8, 0.84, 1.0],
    blob: [0.7, 0.73, 0.92], actorShadow: true,
    top: "#3e64ac", hor: "#ffd59a", skyCurve: [0.05, 0.6, 1.0], fog: "#e9cfae", fogNear: 90, fogFar: 1100, sunDisc: "#ffdc9c",
    sunCol: "#ffcb8e", sunI: 5.5, sky: "#9cb2d8", ground: "#8a7466", hemiI: 0.5,
    bias: -0.0006, normalBias: 0.03, glow: 0.35, glowCard: 0.3,
    contact: [0.2, 0.23, 0.42], tail: true,
  },
  night: {
    az: 130, el: 38,
    lit: [0.38, 0.47, 0.95], shade: [0.1, 0.12, 0.28], lift: [0.03, 0.035, 0.1], lambert: 0.35, sideK: 0.84, term: 0.2, // cobalt moon key (reference night-blue)
    charTint: [0.76, 0.82, 1.0], charShade: 0.84, charGrad: 0.09, bodyGrad: 0.24, sideTint: [0.82, 0.82, 1.0],
    blob: [0.55, 0.55, 0.72], actorShadow: false,
    top: "#0a0d26", hor: "#3b2a5e", skyCurve: [0.0, 0.5, 0.6], fog: "#4a2f63", fogNear: 30, fogFar: 260, sunDisc: "#000000", // fog = the sky horizon stop (no dark band)
    sunCol: "#a9b8ff", sunI: 1.0, sky: "#3a4a80", ground: "#2a2030", hemiI: 0.35,
    bias: -0.0005, normalBias: 0.02, glow: 1, glowCard: 0.8,
  },
  dawn: {
    az: 35, el: 7,
    lit: [1.38, 0.86, 0.56], shade: [0.19, 0.19, 0.36], lift: [0.04, 0.05, 0.15], lambert: 0.35, sideK: 0.83, term: 0.1,
    charTint: [1.0, 0.86, 0.78], charShade: 0.87, charGrad: 0.09, bodyGrad: 0.23, sideTint: [0.86, 0.82, 0.98],
    blob: [0.7, 0.68, 0.86], actorShadow: true,
    top: "#4a5aa6", hor: "#ffbf8f", skyCurve: [0.05, 0.6, 1.0], fog: "#eaa99a", fogNear: 40, fogFar: 340, sunDisc: "#ffd6a6",
    sunCol: "#ffb98a", sunI: 4.2, sky: "#c8b0d0", ground: "#7a6070", hemiI: 0.5,
    bias: -0.0006, normalBias: 0.03, glow: 0.6, glowCard: 0.5,
  },
  cosmic: {
    az: 25, el: 24,
    lit: [1.5, 1.28, 1.12], shade: [0.46, 0.38, 0.62], lift: [0.1, 0.08, 0.17], lambert: 0.3, sideK: 0.86, term: 0.25,
    charTint: [1.0, 0.92, 0.9], charShade: 0.9, charGrad: 0.07, bodyGrad: 0.2, sideTint: [0.94, 0.88, 1.0],
    blob: [0.8, 0.72, 0.84], actorShadow: false,
    top: "#6a62c4", hor: "#ffe3c4", skyCurve: [0.0, 0.5, 0.6], fog: "#ffd9d0", fogNear: 40, fogFar: 420, sunDisc: "#fff1c8",
    sunCol: "#fff0d8", sunI: 3.0, sky: "#ffe0f0", ground: "#d8b0c0", hemiI: 0.6,
    bias: -0.0004, normalBias: 0.02, glow: 0.3, glowCard: 0.3,
  },
  // ---- Tughlaq (SETS-B, 2026-11-04): the bases equal SETS-A's tuned set variants (hall_afternoon, fort_golden,
  // fort_sunset as of 20:24), so a shot can name either the base or the variant and look the same ----
  /** the court, 1330: warm afternoon sun raking in low from the side between the pillars, warm interior shade */
  afternoon: {
    az: 76, el: 19,
    lit: [1.62, 1.33, 0.98], shade: [0.48, 0.39, 0.42], lift: [0.06, 0.045, 0.07], lambert: 0.32, sideK: 0.86, term: 0.14,
    charTint: [1.0, 0.92, 0.84], charShade: 0.88, charGrad: 0.08, bodyGrad: 0.22, sideTint: [0.92, 0.88, 0.96],
    blob: [0.66, 0.6, 0.62], actorShadow: true,
    top: "#5288ce", hor: "#f5ddb4", skyCurve: [0.0, 0.5, 0.6], fog: "#efd9b6", fogNear: 28, fogFar: 300, sunDisc: "#ffe6b8",
    sunCol: "#ffd9a8", sunI: 3.4, sky: "#e8dcc8", ground: "#a08060", hemiI: 0.5,
    bias: -0.0005, normalBias: 0.025, glow: 0.55, glowCard: 0.3,
    contact: [0.26, 0.2, 0.28], tail: true,
  },
  /** the school, today: cool, clean, even daylight (walls do not shadow the room; a high sun keeps the furniture
   *  shadows short), white light on the cards, soft cool shade, no warm lamp glow */
  interior: {
    az: 40, el: 58,
    lit: [1.34, 1.38, 1.42], shade: [0.7, 0.72, 0.8], lift: [0.05, 0.06, 0.08], lambert: 0.28, sideK: 0.88, term: 0.3,
    charTint: [1.0, 1.0, 1.0], charShade: 0.92, charGrad: 0.06, bodyGrad: 0.18, sideTint: [0.95, 0.96, 1.0],
    blob: [0.74, 0.75, 0.8], actorShadow: false,
    top: "#5f93d8", hor: "#e6eef5", skyCurve: [0.0, 0.5, 0.6], fog: "#e2eaf2", fogNear: 60, fogFar: 600, sunDisc: "#000000",
    sunCol: "#fffaf2", sunI: 2.2, sky: "#eef4ff", ground: "#b0a898", hemiI: 0.7,
    bias: -0.0003, normalBias: 0.015, glow: 0, glowCard: 0,
    contact: [0.3, 0.31, 0.4], tail: false,
  },
  /** the fort, the punch: late sunset, the sun almost on the horizon behind the walls. FIX ROUND 1: a golden-amber key,
   *  BLUE-violet shade (in the shade multiplier, warm low lift: copper stays copper in shade), blue-to-peach sky */
  sunset: {
    az: 10, el: 4,
    lit: [1.64, 1.06, 0.54], shade: [0.13, 0.145, 0.43], lift: [0.04, 0.03, 0.035], lambert: 0.35, sideK: 0.82, term: 0.06,
    charTint: [1.0, 0.88, 0.76], charShade: 0.88, charGrad: 0.1, bodyGrad: 0.26, sideTint: [0.78, 0.82, 1.0],
    blob: [0.68, 0.7, 0.9], actorShadow: true,
    top: "#3a5ea6", hor: "#ffc88e", skyCurve: [0.05, 0.6, 1.0], fog: "#e6b98e", fogNear: 80, fogFar: 950, sunDisc: "#ffc882",
    sunCol: "#ffb878", sunI: 5.0, sky: "#8ea6d0", ground: "#7a6060", hemiI: 0.5,
    bias: -0.0006, normalBias: 0.03, glow: 0.5, glowCard: 0.4,
    contact: [0.19, 0.21, 0.4], tail: true,
  },
};

/** world-only look per light (sky stops by elevation in degrees, water colours, cloud palette). All colours are
 *  ON-SCREEN targets under the current PBR-Neutral tone map; world.ts pre-inverts the tone map (shade.ts untone). */
export type WorldLook = {
  sky: { c: string[]; e: number[] };                         // 5 stops: c[i] at elevation e[i] (deg), smoothstep between
  water: { near: string; mid: string; far: string; crest: string; trough: string; glint: string; shade: C3 };
  bounce: C3;                                                 // shade.ts uBounce: albedo x bounce on shaded faces turned to the lens
  sat: number;                                                // shade.ts uSat: world albedo saturation (1 = as painted)
  cloud: { lit: string; mid: string; shade: string };
  /** night sky: star density 0..1 (drawn by world.ts) */
  stars?: number;
  /** draw the cloud cards (default: every light but night) */
  clouds?: boolean;
};
export const LOOK: Record<string, WorldLook> = {
  day: {
    sky: { c: ["#e2ddd0", "#c8d4e2", "#94b9e4", "#6297da", "#3a78d0"], e: [0, 2.5, 7, 16, 42] },
    water: { near: "#22a7b6", mid: "#167fb2", far: "#1a5596", crest: "#7ddfe8", trough: "#0e4a80", glint: "#ffffff", shade: [0.5, 0.56, 0.72] },
    cloud: { lit: "#fbf8f1", mid: "#e1e5f3", shade: "#c3cbe9" },
    bounce: [0, 0, 0],
    sat: 1.08,
  },
  golden: {
    sky: { c: ["#ffd9a0", "#f5d7b4", "#c6c6d2", "#86a3d2", "#4870b8"], e: [0, 4, 10, 22, 45] },
    water: { near: "#1e3a6e", mid: "#355f96", far: "#d4a48e", crest: "#d9a088", trough: "#16294f", glint: "#ffe2b0", shade: [0.42, 0.46, 0.72] },
    cloud: { lit: "#ffe4c2", mid: "#f0c2a6", shade: "#97a4c8" },
    bounce: [0.03, 0.018, 0.004],
    sat: 0.93,
  },
  night: {
    // city-glow violet at the horizon -> navy -> near-black indigo overhead (moonless, a few stars)
    sky: { c: ["#4a2f63", "#2f2b62", "#1a2156", "#101945", "#080d28"], e: [0, 4, 10, 22, 50] }, // violet city glow -> cobalt overhead
    water: { near: "#1b2452", mid: "#151c44", far: "#2e2656", crest: "#5f6cb0", trough: "#0b0f2e", glint: "#ffcf86", shade: [0.62, 0.62, 0.82] },
    cloud: { lit: "#4b4a7c", mid: "#37385f", shade: "#25264a" },
    bounce: [0.03, 0.015, 0.0],
    sat: 1.12,
    stars: 0.6,
  },
  dawn: {
    sky: { c: ["#ffbf8f", "#f6a68e", "#cf90a2", "#8582bb", "#4b5aa6"], e: [0, 5, 12, 24, 50] },
    water: { near: "#2b3f78", mid: "#4a5f9a", far: "#e2a796", crest: "#f0b49a", trough: "#1c2a5a", glint: "#ffe3bd", shade: [0.45, 0.48, 0.74] },
    cloud: { lit: "#ffd4b0", mid: "#e8a3a0", shade: "#9a8cc4" },
    bounce: [0.04, 0.02, 0.0],
    sat: 1.1,
    stars: 0.15,
  },
  cosmic: {
    sky: { c: ["#ffe3c4", "#ffcdc6", "#f2a9c8", "#b58ad6", "#6a62c4"], e: [0, 6, 14, 28, 55] },
    water: { near: "#fff4ea", mid: "#ffe6df", far: "#ffd3cf", crest: "#ffffff", trough: "#efc6d6", glint: "#fff3c4", shade: [0.82, 0.76, 0.92] },
    cloud: { lit: "#fff6ee", mid: "#ffd9e4", shade: "#d6b4e6" },
    bounce: [0.03, 0.02, 0.02],
    sat: 1.06,
    stars: 0.35,
  },
  // ---- Tughlaq (SETS-B) ----
  afternoon: {
    sky: { c: ["#f5ddb4", "#e4d3bd", "#a8c4e2", "#76a3d8", "#5288ce"], e: [0, 4, 11, 22, 48] },
    water: { near: "#2a9aa8", mid: "#1f78a8", far: "#6a8ab0", crest: "#9fe0e0", trough: "#14507e", glint: "#fff2d0", shade: [0.5, 0.54, 0.7] },
    cloud: { lit: "#fff4e2", mid: "#eadbd0", shade: "#c9c3dc" },
    bounce: [0.13, 0.08, 0.025],
    sat: 1.04,
  },
  interior: {
    sky: { c: ["#e8f0f6", "#d4e4f2", "#aecbec", "#86afe2", "#5f93d8"], e: [0, 4, 10, 20, 45] },
    water: { near: "#22a7b6", mid: "#167fb2", far: "#1a5596", crest: "#7ddfe8", trough: "#0e4a80", glint: "#ffffff", shade: [0.5, 0.56, 0.72] },
    cloud: { lit: "#ffffff", mid: "#e6eaf4", shade: "#c8d0e8" },
    bounce: [0.02, 0.02, 0.025],
    sat: 1.0,
  },
  sunset: {
    sky: { c: ["#ffc68c", "#f2c8a6", "#b6b7c9", "#7893c6", "#3b60a8"], e: [0, 3, 8, 18, 38] },
    water: { near: "#22305e", mid: "#3a4a86", far: "#e09070", crest: "#e8987a", trough: "#141e44", glint: "#ffd2a0", shade: [0.42, 0.42, 0.7] },
    cloud: { lit: "#ffd4aa", mid: "#e6ae9a", shade: "#7e8ebe" },
    bounce: [0.03, 0.014, 0.0],
    sat: 0.92,
  },
};

// the village light under its descriptive name (shots may say "day" or "midday")
LIGHTS.midday = LIGHTS.day; LOOK.midday = LOOK.day;

// ---------------- registry ----------------
const warnedL = new Set<string>();
/** add (or replace) a light preset at module load: e.g. registerLight("hall_lamps", { ...LIGHTS.afternoon, el: 12 }, LOOK.afternoon) */
export const registerLight = (name: string, preset: LightPreset, look: WorldLook) => { LIGHTS[name] = preset; LOOK[name] = look; };
const known = (name: string) => {
  if (LIGHTS[name] && LOOK[name]) return name;
  if (!warnedL.has(name)) { warnedL.add(name); console.warn(`lights.ts: unknown light "${name}", using "day"`); }
  return "day";
};
/** the preset of a light name (unknown names: "day", with one warning) */
export const lightOf = (name: LightName): LightPreset => LIGHTS[known(name)];
/** the world look (sky, water, clouds) of a light name (unknown names: "day") */
export const lookOf = (name: LightName): WorldLook => LOOK[known(name)];
