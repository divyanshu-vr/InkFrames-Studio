// THE LAKE'S FOUR LIGHTS (owner SETS-LAKE). Registered over the foundation's aliases in looks.ts (the later
// registration wins); imported for its side effects by sets/lake.ts. Palettes: research/VISUAL_REFS.md §5.
//   lake_dusk     BANK, shots 2-4a. The sun has just gone down behind the trees of the near bank, off the frame's LEFT:
//                 the bank is in blue shade, a warm band lies on the horizon and a warm rim of last light catches the
//                 canopy, the tents and the tree tops. (The palace ridge, behind the lens, is what the last sun still
//                 lights.) Torches at the canopy.
//   lake_night    NIGHT and the tile view, shots 4b, 16-17b. Full moon, indigo and silver, stars. The lamp dot and the
//                 bonfire are the only warm things. The key comes from behind the lens (cartoon moonlight: faces and
//                 the ridge stay readable, as Mughal painters drew night). World saturation is halved, so the red
//                 sandstone ridge reads as a moonlit silhouette.
//   lake_first    NIGHT, shots 4c-5. The same night with a rose line on the horizon behind the ridge; fewer stars; the
//                 set lowers the moon by 3 % of the frame and pales it.
//   lake_sunrise  BANK, shot 6. A low peach sun through fog, in frame at the upper RIGHT behind the trees (a cartoon
//                 licence: it rises on the other side of the frame from where it set); lilac shade, long lilac shadows
//                 toward the lens, the tents and trees fading into peach fog; the bonfire is dead and grey.
// The sky stops are set for the lenses that use them: BANK is a level 40 deg lens (it sees 0-20 deg of sky), NIGHT is
// a long 22 deg lens (it sees 0-9 deg of sky).
// BLOCKING LEVEL (phase A): values are close, not graded. Phase B: saturation 0.43-0.48 at dusk and sunrise, the
// lamp's 12 px core and 45 px halo against the final bloom, moonlit edges on the ridge.
import { film } from "../looks";

film("lake_dusk", {
  az: -48, el: 3,
  lit: [1.5, 1.0, 0.62], shade: [0.3, 0.36, 0.6], lift: [0.04, 0.045, 0.085], lambert: 0.34, sideK: 0.84, term: 0.1,
  charTint: [0.86, 0.87, 1.0], charShade: 0.88, charGrad: 0.09, bodyGrad: 0.24, sideTint: [0.84, 0.86, 1.0],
  blob: [0.62, 0.64, 0.84], actorShadow: false,
  top: "#3e4f7a", hor: "#e0a070", skyCurve: [0.05, 0.6, 1.0], fog: "#94869a", fogNear: 25, fogFar: 420, sunDisc: "#000000",
  sunCol: "#ffb070", sunI: 3.6, sky: "#8094c8", ground: "#5e6a86", hemiI: 0.5,
  bias: -0.0006, normalBias: 0.03, glow: 0.9, glowCard: 0.6, contact: [0.2, 0.22, 0.4], tail: false,
}, {
  sky: { c: ["#e6a66e", "#d0937c", "#8f7e98", "#56648e", "#3e4f7a"], e: [0, 5, 11, 17, 26] },
  water: { near: "#34496e", mid: "#4c6485", far: "#8a7f96", crest: "#b9a6a8", trough: "#22304e", glint: "#ffd9a8", shade: [0.5, 0.52, 0.74] },
  cloud: { lit: "#f2b488", mid: "#b98f9a", shade: "#5f6a94" },
  bounce: [0.02, 0.016, 0.01],
  sat: 0.94,
}, "sunset", { hdri: "plains", amb: 1.16, shadeSat: 0.9, haze: [0.0012, 0, 14, 0.5], hazeStart: 60, fogNear: 1, fogFar: 1, shafts: 0, ao: [70, 3.8], soft: 0.2, ink: 0.85 }, {
  ky: [0.02, 0.1, 0.25, 0.53, 0.8, 0.94, 1],
  sat: [1.0, 1.08, 1.06],
  tintS: [0.03, -0.008], tintM: [0.004, -0.002], tintH: [-0.012, 0.01],
  vig: [0.2, 0.4],
});

film("lake_night", {
  az: -146, el: 50,
  lit: [0.52, 0.62, 1.1], shade: [0.13, 0.16, 0.33], lift: [0.03, 0.036, 0.1], lambert: 0.35, sideK: 0.84, term: 0.2,
  charTint: [0.8, 0.85, 1.0], charShade: 0.85, charGrad: 0.09, bodyGrad: 0.24, sideTint: [0.82, 0.82, 1.0],
  blob: [0.55, 0.55, 0.72], actorShadow: false,
  top: "#0e1630", hor: "#24365e", skyCurve: [0.0, 0.5, 0.6], fog: "#22335a", fogNear: 60, fogFar: 1300, sunDisc: "#000000",
  sunCol: "#a9b8ff", sunI: 1.0, sky: "#3a4a80", ground: "#2a2030", hemiI: 0.35,
  bias: -0.0005, normalBias: 0.02, glow: 1.15, glowCard: 0.9, contact: [0.2, 0.2, 0.34], tail: false,
}, {
  sky: { c: ["#27396a", "#1e2e5a", "#17244a", "#111b3c", "#0e1630"], e: [0, 1.6, 3.6, 6, 10] },
  water: { near: "#0c1630", mid: "#101c38", far: "#17254a", crest: "#4a5a94", trough: "#070d20", glint: "#c9d6ea", shade: [0.62, 0.62, 0.82] },
  cloud: { lit: "#4b4a7c", mid: "#37385f", shade: "#25264a" },
  bounce: [0.02, 0.012, 0.0],
  sat: 0.5,
  stars: 0.85,
  clouds: false,
}, "night", { hdri: "field", amb: 1.05, spec: 0.8, sunSpec: 0.3, bounce: 0.04, haze: [0.0011, 0, 9, 0.1], hazeStart: 70, fogNear: 1, fogFar: 1, ao: [70, 4.2], ink: 0.8 }, {
  ky: [0.01, 0.1, 0.25, 0.53, 0.8, 0.94, 1],
  sat: [0.96, 1.02, 1.04],
  tintS: [0.03, -0.006], tintM: [0.006, -0.002], tintH: [-0.012, 0.012],
  vig: [0.26, 0.36],
});

film("lake_first", {
  az: -146, el: 50,
  lit: [0.6, 0.66, 1.04], shade: [0.17, 0.19, 0.34], lift: [0.04, 0.04, 0.1], lambert: 0.35, sideK: 0.84, term: 0.2,
  charTint: [0.82, 0.86, 1.0], charShade: 0.85, charGrad: 0.09, bodyGrad: 0.24, sideTint: [0.84, 0.83, 1.0],
  blob: [0.56, 0.56, 0.72], actorShadow: false,
  top: "#18244a", hor: "#d49a94", skyCurve: [0.0, 0.5, 0.6], fog: "#4a4a74", fogNear: 60, fogFar: 1300, sunDisc: "#000000",
  sunCol: "#b4bcff", sunI: 1.0, sky: "#4a5488", ground: "#2e2436", hemiI: 0.36,
  bias: -0.0005, normalBias: 0.02, glow: 1.0, glowCard: 0.8, contact: [0.2, 0.2, 0.34], tail: false,
}, {
  sky: { c: ["#e8a690", "#c98a96", "#5a5a8e", "#2a3a6c", "#18244a"], e: [0, 3.0, 4.6, 6.6, 10] },
  water: { near: "#111b38", mid: "#182444", far: "#3a3c68", crest: "#6a6c9c", trough: "#0a1024", glint: "#e6c2c0", shade: [0.62, 0.62, 0.82] },
  cloud: { lit: "#6a5a84", mid: "#4a446c", shade: "#2c2c52" },
  bounce: [0.02, 0.012, 0.0],
  sat: 0.55,
  stars: 0.3,
  clouds: false,
}, "night", { hdri: "field", amb: 1.08, spec: 0.8, sunSpec: 0.3, bounce: 0.04, haze: [0.0013, 0, 9, 0.1], hazeStart: 70, fogNear: 1, fogFar: 1, ao: [70, 4.2], ink: 0.8 }, {
  ky: [0.01, 0.1, 0.25, 0.53, 0.8, 0.94, 1],
  sat: [0.96, 1.02, 1.04],
  tintS: [0.03, -0.006], tintM: [0.006, -0.002], tintH: [-0.01, 0.012],
  vig: [0.26, 0.36],
});

film("lake_sunrise", {
  // (phase B: main's note "it reads milky") a stronger low peach key, lilac shade with real contrast, the fog pushed
  // out to the distance (the bank and the canopy stay clear; the trees and tents behind fade into it)
  az: 6, el: 10,
  lit: [1.7, 1.12, 0.74], shade: [0.42, 0.34, 0.6], lift: [0.05, 0.04, 0.085], lambert: 0.38, sideK: 0.82, term: 0.12,
  charTint: [1.0, 0.9, 0.82], charShade: 0.86, charGrad: 0.09, bodyGrad: 0.22, sideTint: [0.86, 0.8, 0.98],
  blob: [0.62, 0.56, 0.8], actorShadow: false,
  top: "#94a2c8", hor: "#f6b98e", skyCurve: [0.05, 0.6, 1.0], fog: "#ecc4a6", fogNear: 70, fogFar: 520, sunDisc: "#ffc890",
  sunCol: "#ffbe8a", sunI: 3.8, sky: "#c8b4d0", ground: "#7e6f98", hemiI: 0.5,
  bias: -0.0006, normalBias: 0.03, glow: 0.25, glowCard: 0.2, contact: [0.3, 0.24, 0.44], tail: true,
}, {
  sky: { c: ["#f7b488", "#f2c19e", "#e0bcc0", "#b4b4d0", "#94a2c8"], e: [0, 3, 7, 12, 22] },
  water: { near: "#7a7090", mid: "#b8937c", far: "#eab894", crest: "#f6d4b2", trough: "#5e5676", glint: "#fff0d8", shade: [0.56, 0.5, 0.72] },
  cloud: { lit: "#ffd9bc", mid: "#ecc0b0", shade: "#b8a8c8" },
  bounce: [0.05, 0.03, 0.012],
  sat: 0.96,
  clouds: false,
}, "dawn", { hdri: "ridge", haze: [0.0016, 0, 7, 0.4], hazeStart: 48, fogNear: 1, fogFar: 1, shafts: 0, ao: [70, 4.0], soft: 0.2, ink: 0.85 }, {
  ky: [0.0, 0.085, 0.235, 0.53, 0.82, 0.95, 1],
  sat: [1.06, 1.2, 1.1],
  tintS: [0.035, -0.012], tintM: [0.004, -0.002], tintH: [-0.012, 0.01],
  vig: [0.18, 0.4],
});
