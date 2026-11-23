// The film's LIGHT NAMES (owner SETS-COURTYARD for the cy_* lights; SETS-LAKE tunes lake_*, SETS-COURT tunes court_*:
// each in its own block below, or as private variants registered from its own set file). shots.ts names every shot's
// light by its MEANING; this module registers each name with the three registries that read it: lights.ts (sun,
// two-tone, sky, fog), env.ts (HDRI ambient, AO, haze, shafts) and grade.ts (colour grade). Imported for its side
// effects by world.ts.
//   cy_morning    courtyard, winter morning (shot 1): low cool sun, long soft shadows, pale blue sky; fire the only orange
//   cy_blue       courtyard, blue hour (11-19a): violet sky and first stars, firelight from below, the pot a black disc
//   cy_today      courtyard, today (19b): flat bright daylight, raw brick and cement
//   lake_dusk     lake, dusk (2-4a): last sun on the palace ridge, the bank already in blue shade
//   lake_night    lake, midnight (4b, 16-17): full moon, indigo and silver; lamp dot and bonfire the only warm things
//   lake_first    lake, first light (4c-5): the same night with a rose line on the horizon
//   lake_sunrise  lake, sunrise (6): a low peach sun through fog, lilac shadows
//   court_morning court, morning (7-8): cool white shaft, low, from screen left; braziers bright
//   court_noon    court, noon (9a): white steep shaft; braziers dimmer
//   court_sunset  court, sunset (9b-10): orange long shaft from screen right, candles
// TODAY THESE ARE ALIASES of presets the earlier films tuned (the foundation's placeholders): the set owners replace
// each with its own film(...) preset. Palettes: shorts/birbal/research/VISUAL_REFS.md §5. Grade targets (the Tughlaq
// lesson): saturation 0.43-0.48 in warm scenes, blue shadows, orange only on fire, lamp, coins and firelit faces.
// The sun is camera-relative and frozen per shot (world.ts), so a time change is a time dissolve between two lights.
import { LIGHTS, LOOK, registerLight } from "./lights";
import type { LightPreset, WorldLook } from "./lights";
import { registerEnvLook } from "./env";
import type { EnvLook } from "./env";
import { GRADES, GRADE_STRENGTH, registerGrade } from "./grade";
import type { GradeParams } from "./grade";

/** a light as a full preset: sun / two-tone / sky / fog (lights.ts), world look, env look over `envBase`, grade */
export const film = (name: string, L: LightPreset, K: WorldLook, envBase: string, env: Partial<EnvLook>, grade: GradeParams, strength = 1) => {
  registerLight(name, L, K);
  registerEnvLook(name, env, envBase);
  registerGrade(name, grade, strength);
};
/** a light as a variant of another (its env look and grade too) */
export const alias = (name: string, base: string, light: Partial<LightPreset> = {}, look: Partial<WorldLook> = {}, env: Partial<EnvLook> = {}, grade?: GradeParams) => {
  registerLight(name, { ...LIGHTS[base], ...light }, { ...LOOK[base], ...look });
  registerEnvLook(name, env, base);
  registerGrade(name, grade ?? GRADES[base] ?? GRADES.day, GRADE_STRENGTH[base] ?? 1);
};

// =====================================================================================================================
// BASES kept from the rockets short (tuned, approved): a clear morning, a moonlit night, a sunrise
// =====================================================================================================================
/** Pollilur, 9-10 Sep 1780: a clear MONSOON MORNING after rain (the fighting ran from ~6 to ~10 am). The low sun in the
 *  east comes from the LEFT of a lens looking south (the gopurams side-lit), long soft shadows, a cool blue sky fill in
 *  the shade, warm-white light; sky #4A8AD4 -> #BFD8EE (VISUAL_REFS §3a), white cumulus with blue-grey bellies, a pale
 *  blue aerial haze on the far plain; the wet paddy and the tank mirror a muted sky. */
film("morning", {
  az: -64, el: 27,
  lit: [1.6, 1.5, 1.34], shade: [0.4, 0.45, 0.6], lift: [0.03, 0.04, 0.08], lambert: 0.32, sideK: 0.85, term: 0.18,
  charTint: [1.0, 0.97, 0.93], charShade: 0.87, charGrad: 0.07, bodyGrad: 0.2, sideTint: [0.92, 0.93, 1.0],
  blob: [0.6, 0.6, 0.68], actorShadow: false,
  top: "#4a8ad4", hor: "#bfd8ee", skyCurve: [0.0, 0.5, 0.6], fog: "#c4d7e9", fogNear: 180, fogFar: 3800, sunDisc: "#000000",
  sunCol: "#fff1dc", sunI: 2.8, sky: "#d8e8fb", ground: "#8a7a5a", hemiI: 0.55,
  bias: -0.00025, normalBias: 0.015, glow: 0.3, glowCard: 0.2, contact: [0.24, 0.24, 0.38], tail: true,
}, {
  sky: { c: ["#c4dbef", "#a9c9ea", "#86b1e2", "#6a9edc", "#4a8ad4"], e: [0, 3, 9, 20, 45] },
  water: { near: "#5c7c90", mid: "#86a5bb", far: "#b6cde0", crest: "#e2edf5", trough: "#45606e", glint: "#ffffff", shade: [0.55, 0.6, 0.74] },
  cloud: { lit: "#ffffff", mid: "#e4eaf5", shade: "#9fb6d8" },
  bounce: [0.02, 0.024, 0.014],
  sat: 0.97,
}, "day", {
  hdri: "field", amb: 1.1, chroma: 0.3, shadeSat: 0.78, wrap: 0.2, bounce: 0.12, ground: "#8f8a5c",
  haze: [0.0007, 0, 18, 0.45], hazeStart: 90, fogNear: 1, fogFar: 1, shafts: 0, ao: [70, 4.0], aoTint: [1.0, 1.08, 1.25], soft: 0.14, ink: 0.85,
}, {
  ky: [0.03, 0.115, 0.27, 0.555, 0.82, 0.945, 1],
  sat: [1.0, 1.14, 1.08],
  tintS: [0.022, -0.004], tintM: [0.0, 0.0], tintH: [-0.004, 0.004],
  vig: [0.12, 0.45],
});

/** the first night at the British camp (shot 6): a moonlit cobalt plain under stars, the officers' cook-fire and the
 *  blue signal flares the only warm / blue practicals (the set's glows), a deep blue horizon (no city glow in 1780),
 *  the gopurams a dark silhouette. */
film("night", {
  az: 120, el: 34,
  lit: [0.5, 0.6, 1.1], shade: [0.14, 0.16, 0.32], lift: [0.035, 0.04, 0.1], lambert: 0.35, sideK: 0.84, term: 0.2,
  charTint: [0.8, 0.85, 1.0], charShade: 0.85, charGrad: 0.09, bodyGrad: 0.24, sideTint: [0.82, 0.82, 1.0],
  blob: [0.55, 0.55, 0.72], actorShadow: false,
  top: "#090e2a", hor: "#36446e", skyCurve: [0.0, 0.5, 0.6], fog: "#33406a", fogNear: 50, fogFar: 1000, sunDisc: "#000000",
  sunCol: "#a9b8ff", sunI: 1.0, sky: "#3a4a80", ground: "#2a2030", hemiI: 0.35,
  bias: -0.0005, normalBias: 0.02, glow: 1, glowCard: 0.85, contact: [0.2, 0.2, 0.34], tail: false,
}, {
  sky: { c: ["#36446e", "#26335f", "#192552", "#101a44", "#090e2a"], e: [0, 4, 10, 22, 50] },
  water: { near: "#1b2452", mid: "#151c44", far: "#2a3460", crest: "#5f6cb0", trough: "#0b0f2e", glint: "#ffcf86", shade: [0.62, 0.62, 0.82] },
  cloud: { lit: "#4b4a7c", mid: "#37385f", shade: "#25264a" },
  bounce: [0.03, 0.015, 0.0],
  sat: 1.05,
  stars: 0.75,
  clouds: false,
}, "night", { hdri: "field", amb: 1.05, spec: 0.8, sunSpec: 0.3, bounce: 0.04, haze: [0.002, 0, 10, 0.15], hazeStart: 40, ao: [70, 4.2], ink: 0.8 }, {
  ky: [0.01, 0.1, 0.25, 0.53, 0.8, 0.94, 1],
  sat: [0.96, 1.02, 1.04],
  tintS: [0.03, -0.006], tintM: [0.006, -0.002], tintH: [-0.012, 0.012],
  vig: [0.26, 0.36],
});

/** dawn of 10 Sep (shot 7): the sunrise behind the palmyras: a backlit warm-gold low sun, blue-violet shade, a peach
 *  horizon under a blue zenith, palmyra silhouettes; grade saturation kept to S50 ~0.45 (the Tughlaq lesson). */
film("dawn", {
  az: 16, el: 6,
  lit: [1.62, 1.08, 0.66], shade: [0.4, 0.36, 0.56], lift: [0.06, 0.05, 0.08], lambert: 0.35, sideK: 0.83, term: 0.1,
  charTint: [1.0, 0.89, 0.8], charShade: 0.87, charGrad: 0.1, bodyGrad: 0.24, sideTint: [0.84, 0.84, 1.0],
  blob: [0.68, 0.68, 0.88], actorShadow: false,
  top: "#3f5cb4", hor: "#ffc88a", skyCurve: [0.05, 0.6, 1.0], fog: "#f0b896", fogNear: 90, fogFar: 2200, sunDisc: "#ffd8a8",
  sunCol: "#ffbe8c", sunI: 4.4, sky: "#c8b0d0", ground: "#7a6070", hemiI: 0.5,
  bias: -0.0006, normalBias: 0.03, glow: 0.5, glowCard: 0.4, contact: [0.22, 0.22, 0.42], tail: true,
}, {
  sky: { c: ["#ffc88a", "#f8ad80", "#e0948e", "#8a8ccc", "#3f5cb4"], e: [0, 3, 8, 17, 36] },
  water: { near: "#3a4a7a", mid: "#6a76a4", far: "#e8b4a0", crest: "#f6caa8", trough: "#26325e", glint: "#ffe3bd", shade: [0.45, 0.48, 0.74] },
  cloud: { lit: "#ffe0c6", mid: "#f2bcae", shade: "#b4a6c8" },
  bounce: [0.06, 0.035, 0.01],
  sat: 0.98,
  stars: 0.04,
}, "golden", { hdri: "ridge", haze: [0.001, 0, 14, 0.6], hazeStart: 70, fogNear: 1.4, fogFar: 1.2, shafts: 0.0025, shaftDist: 90, ao: [70, 3.8], soft: 0.16, ink: 0.85 }, {
  ky: [0.02, 0.1, 0.25, 0.53, 0.8, 0.94, 1],
  sat: [1.08, 1.26, 1.14],
  tintS: [0.034, -0.01], tintM: [0.0, -0.002], tintH: [-0.018, 0.006],
  vig: [0.18, 0.42],
});

// =====================================================================================================================
// THE FILM'S TEN LIGHTS (placeholders: aliases; the set owners tune them)
// =====================================================================================================================
// ---- the courtyard (SETS-COURTYARD) ----
alias("cy_morning", "morning", { az: -150, el: 16, fog: "#e6dcd6", fogNear: 60, fogFar: 900, glow: 0.5, glowCard: 0.35 },
  { sky: { c: ["#ebd9cc", "#d3d6de", "#b4c3d6", "#9fb4cc", "#8fa9c4"], e: [0, 4, 10, 22, 45] }, sat: 0.92 });
alias("cy_blue", "night", { az: 150, el: 30, lit: [0.62, 0.62, 1.0], shade: [0.2, 0.19, 0.36], top: "#2b3a67", hor: "#6a5a8e", fog: "#5a4a70", fogNear: 60, fogFar: 900, glow: 1.25, glowCard: 1.0 },
  { sky: { c: ["#6a5a8e", "#5a5288", "#46487c", "#374272", "#2b3a67"], e: [0, 5, 12, 24, 50] }, stars: 0.35, clouds: false });
alias("cy_today", "day", { az: 120, el: 55, fog: "#e6dcc8", fogNear: 80, fogFar: 1500, glow: 0, glowCard: 0 },
  { sky: { c: ["#e6dcc8", "#d2dae2", "#bdd0e4", "#b1cbe5", "#a9c8e6"], e: [0, 4, 10, 22, 45] }, sat: 0.98 });
// ---- the lake (SETS-LAKE) ----
alias("lake_dusk", "sunset", { az: 170, el: 6, lit: [1.2, 0.9, 0.78], shade: [0.3, 0.34, 0.56], fog: "#b08a86", fogNear: 60, fogFar: 1400, sunDisc: "#000000" },
  { sky: { c: ["#e0a070", "#b98a86", "#7d7594", "#52608a", "#3e4f7a"], e: [0, 4, 10, 22, 45] } });
alias("lake_night", "night", { top: "#0e1630", hor: "#24365e", fog: "#24365e", fogNear: 80, fogFar: 2600, glow: 1.2, glowCard: 0.95 },
  { sky: { c: ["#24365e", "#1d2c52", "#162344", "#111b39", "#0e1630"], e: [0, 4, 10, 22, 50] }, stars: 0.8, clouds: false });
alias("lake_first", "night", { lit: [0.6, 0.66, 1.05], top: "#18244a", hor: "#b98a96", fog: "#59567c", fogNear: 80, fogFar: 2600, glow: 1.0, glowCard: 0.8 },
  { sky: { c: ["#d49a94", "#8c7a9c", "#4a5484", "#273662", "#18244a"], e: [0, 2.5, 7, 18, 46] }, stars: 0.3, clouds: false });
alias("lake_sunrise", "dawn", { az: 168, el: 8, fog: "#eadfd6", fogNear: 14, fogFar: 320, sunDisc: "#000000" },
  { sky: { c: ["#f6c9a6", "#ecc6b0", "#d8c6c6", "#c8c8d4", "#bfc7da"], e: [0, 4, 10, 22, 45] } });
// ---- the court (SETS-COURT) ----
alias("court_morning", "afternoon", { az: -70, el: 22, lit: [1.36, 1.38, 1.46], shade: [0.5, 0.44, 0.5], charTint: [0.98, 0.98, 1.0], sunCol: "#f4f6ff", glow: 0.8, glowCard: 0.5 });
// v2.4 PLACEHOLDERS (main): the courtyard at noon and at sunset for shots 9a / 9b (Birbal at home); SETS-COURTYARD
// owns the real looks in sets/courtyard_looks.ts (registered later, so they win)
alias("cy_noon", "afternoon", { az: -20, el: 64, lit: [1.6, 1.56, 1.46], shade: [0.56, 0.48, 0.48], charTint: [1.0, 0.98, 0.95], sunCol: "#fffdf0", glow: 0.45, glowCard: 0.3 });
alias("cy_sunset", "afternoon", { az: 72, el: 9, lit: [1.64, 1.1, 0.6], shade: [0.36, 0.3, 0.46], charTint: [1.0, 0.9, 0.78], sunCol: "#ff9a3c", glow: 1.0, glowCard: 0.7 });
alias("court_noon", "afternoon", { az: -20, el: 64, lit: [1.6, 1.56, 1.46], shade: [0.56, 0.48, 0.48], charTint: [1.0, 0.98, 0.95], sunCol: "#fffdf0", glow: 0.45, glowCard: 0.3 });
alias("court_sunset", "afternoon", { az: 72, el: 9, lit: [1.64, 1.1, 0.6], shade: [0.36, 0.3, 0.46], charTint: [1.0, 0.9, 0.78], sunCol: "#ff9a3c", glow: 1.0, glowCard: 0.7 });
