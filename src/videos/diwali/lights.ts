// Light presets per time of day. The sun is CAMERA-RELATIVE and frozen per shot (world.ts update()):
// az = degrees from the shot camera's forward axis (0 = sun straight ahead = backlight, +90 = screen right,
// 180 = behind camera), el = elevation. lit/shade/lift are LINEAR RGB multipliers for shade.ts (may exceed 1).
// day / golden: the bridge presets after 4 verifier rounds (unchanged). night / dawn / cosmic: Diwali additions.
// night = moonless Kartik amavasya: a dim cool "moon" key only for form + shadows; the real light is the lamps
// (shade.ts GLOW pools + bloom on the flames), so lit faces stay warm and readable.
type C3 = [number, number, number];
export type LightName = "day" | "golden" | "night" | "dawn" | "cosmic";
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
};
export const LIGHTS: Record<LightName, LightPreset> = {
  day: {
    az: 75, el: 48,
    lit: [1.58, 1.5, 1.33], shade: [0.3, 0.29, 0.36], lift: [0.05, 0.06, 0.11], lambert: 0.35, sideK: 0.84, term: 0.2,
    charTint: [1.0, 0.94, 0.92], charShade: 0.86, charGrad: 0.07, bodyGrad: 0.2, sideTint: [0.92, 0.90, 0.96],
    blob: [0.62, 0.58, 0.58], actorShadow: false,
    top: "#3e7fd2", hor: "#b8d0ec", skyCurve: [0.0, 0.5, 0.6], fog: "#b8d0ec", fogNear: 25, fogFar: 300, sunDisc: "#000000",
    sunCol: "#fff3e0", sunI: 2.8, sky: "#dcecff", ground: "#b49a78", hemiI: 0.55,
    bias: -0.00025, normalBias: 0.015, glow: 0, glowCard: 0,
  },
  golden: {
    az: 6, el: 7,
    lit: [1.5, 0.68, 0.24], shade: [0.15, 0.15, 0.3], lift: [0.04, 0.06, 0.17], lambert: 0.35, sideK: 0.82, term: 0.07,
    charTint: [1.0, 0.78, 0.56], charShade: 0.88, charGrad: 0.1, bodyGrad: 0.25, sideTint: [0.85, 0.80, 0.95],
    blob: [0.75, 0.74, 0.9], actorShadow: true,
    top: "#6a4f8c", hor: "#ffd08a", skyCurve: [0.05, 0.6, 1.0], fog: "#efb489", fogNear: 50, fogFar: 380, sunDisc: "#ffcf9e",
    sunCol: "#ffab5e", sunI: 5.5, sky: "#d8b0b8", ground: "#8a6a60", hemiI: 0.5,
    bias: -0.0006, normalBias: 0.03, glow: 0.35, glowCard: 0.3,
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
};
export const LOOK: Record<LightName, WorldLook> = {
  day: {
    sky: { c: ["#b8d0ec", "#9cbfea", "#6a9fe0", "#4f8cdb", "#3373cc"], e: [0, 3, 8, 16, 40] },
    water: { near: "#22a7b6", mid: "#167fb2", far: "#1a5596", crest: "#7ddfe8", trough: "#0e4a80", glint: "#ffffff", shade: [0.5, 0.56, 0.72] },
    cloud: { lit: "#fbf8f1", mid: "#e1e5f3", shade: "#c3cbe9" },
    bounce: [0, 0, 0],
    sat: 1.08,
  },
  golden: {
    sky: { c: ["#ffc47c", "#f7ae78", "#e8967c", "#c4848e", "#8a6f8a"], e: [0, 4, 10, 20, 40] },
    water: { near: "#1e3a6e", mid: "#355f96", far: "#d4a48e", crest: "#d9a088", trough: "#16294f", glint: "#ffe2b0", shade: [0.42, 0.46, 0.72] },
    cloud: { lit: "#ffd2a8", mid: "#f2a08f", shade: "#a98fc4" },
    bounce: [0.04, 0.02, 0.0],
    sat: 1.1,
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
};
