// LIGHTING SETUPS, by the words a cinematographer uses. Each is a complete mood: key (sun or moon), sky, fog, exposure and
// grade. Copy one and change two numbers rather than starting from nothing; keep ONE setup per place and time.
//   contrast: `fill` 0.08-0.15 = low-key (fear, grief), 0.2-0.3 = natural, 0.4+ = high-key (innocence, memory)
//   sun.soft: 0.3 hard light, 1-2 light haze, 5+ overcast (no visible shadow edge)
import type { Light } from "./film";

export const LIGHTS = {
  /** golden hour: low sun raking the ground, long shadows, dust in the air */
  golden: { sun: { az: 62, el: 11, col: "#ffb066", I: 9, soft: 0.6 }, sky: { zen: "#4f7fb8", hor: "#f2c48e", gnd: "#6b5238", I: 0.9, pow: 0.45, glow: ["#ffb35c", 2.4, 0.5], cloud: [0.34, "#ffd9a8", "#8a7f92"] }, fill: 0.22, fog: { d: 0.006, y0: 0, h: 9, sky: 0.85, sun: 0.9, g: 0.72, mix: 0.25 }, exp: 0.82, grade: { sat: 1.02, con: 0.28, lift: [0.055, 0.045, 0.05], gain: [1.03, 1.0, 0.95], vig: 0.35, bloom: 0.06 } },
  /** blue hour: no sun left, purple sky, every lamp counts */
  dusk: { sun: { az: 250, el: 6, col: "#ff8a5c", I: 0.9, soft: 4 }, sky: { zen: "#2b3a78", hor: "#d98a78", gnd: "#2a2436", I: 0.62, pow: 0.5, glow: ["#ff9a5e", 0.6, 0.35], cloud: [0.42, "#e8937c", "#4a4878"], stars: 0.25 }, fill: 0.25, fog: { d: 0.01, y0: 0, h: 7, sky: 1, sun: 0.6, g: 0.6, mix: 0.3 }, exp: 1.25, grade: { sat: 1.0, con: 0.25, lift: [0.05, 0.045, 0.075], gain: [1.02, 0.98, 1.02], vig: 0.4, bloom: 0.09 } },
  /** first light through fog: pale, soft, shapes step out of white */
  fogDawn: { sun: { az: 150, el: 9, col: "#ffd9b0", I: 4.5, soft: 2.2 }, sky: { zen: "#a9c0d6", hor: "#e9dcd0", gnd: "#7d776e", I: 0.85, pow: 0.6, glow: ["#ffe0b8", 1.2, 0.5] }, fill: 0.3, fog: { d: 0.05, y0: 0, h: 5, sky: 0.9, sun: 1.4, g: 0.65, mix: 0.45 }, exp: 0.8, grade: { sat: 0.9, con: 0.3, lift: [0.07, 0.07, 0.08], gain: [1.01, 1.0, 0.98], vig: 0.3, bloom: 0.08 } },
  /** station, street or camp at night in mist: cold moon from behind, warm practical lamps in front */
  fogNight: { sun: { az: 205, el: 32, col: "#9db9ee", I: 0.75, soft: 1.6 }, sky: { zen: "#101c3a", hor: "#3a4c70", gnd: "#141519", I: 0.42, pow: 0.55, glow: ["#8fa8dc", 0.0, 0.25] }, fill: 0.2, fog: { d: 0.028, y0: -1, h: 6, sky: 0.75, sun: 0.9, g: 0.6, mix: 0.45 }, exp: 1.42, grade: { sat: 0.95, con: 0.5, lift: [0.026, 0.032, 0.052], gain: [1.03, 1.0, 0.95], vig: 0.42, bloom: 0.1 } },
  /** storm: no direction but the lightning, wet black, everything reflects */
  stormNight: { sun: { az: 120, el: 50, col: "#b8ccf5", I: 0.22, soft: 4 }, sky: { zen: "#0c1220", hor: "#27324a", gnd: "#0e0f13", I: 0.34, pow: 0.5, cloud: [0.85, "#33405c", "#0f1524"] }, fill: 0.2, fog: { d: 0.02, y0: 0, h: 12, sky: 0.9, sun: 0.6, g: 0.5, mix: 0.5 }, exp: 1.5, grade: { sat: 0.92, con: 0.4, lift: [0.04, 0.055, 0.085], gain: [1.02, 1.0, 0.98], vig: 0.5, bloom: 0.11 } },
  /** clear moon: hard blue key, black shadows, stars */
  moonNight: { sun: { az: 215, el: 38, col: "#a9c4ff", I: 2.1, soft: 0.5 }, sky: { zen: "#0c1838", hor: "#2c4478", gnd: "#12141c", I: 0.4, pow: 0.5, glow: ["#b9ccff", 0.5, 0.2], stars: 1.4, moon: 5 }, fill: 0.16, fog: { d: 0.004, y0: 0, h: 8, sky: 1, sun: 0.8, g: 0.6 }, exp: 1.3, grade: { sat: 0.95, con: 0.35, lift: [0.04, 0.05, 0.085], gain: [0.99, 1.0, 1.02], vig: 0.45, bloom: 0.07 } },
  /** harsh midday: small black shadows, bleached ground */
  noon: { sun: { az: 25, el: 64, col: "#fff2dc", I: 7.5, soft: 0.35 }, sky: { zen: "#3f78c0", hor: "#cfdde6", gnd: "#8a7a60", I: 0.95, pow: 0.45, cloud: [0.3, "#ffffff", "#a9b4c4"] }, fill: 0.22, fog: { d: 0.003, y0: 0, h: 20, sky: 0.9, sun: 0.5, g: 0.5 }, exp: 0.62, grade: { sat: 0.95, con: 0.25, lift: [0.05, 0.05, 0.055], gain: [1.02, 1.0, 0.96], vig: 0.3, bloom: 0.05 } },
  /** closed room with one lamp: put the lamp in the picture, let the corners go */
  lampRoom: { sun: { az: 200, el: 30, col: "#8fa8dc", I: 0.25, soft: 2 }, sky: { zen: "#141c30", hor: "#26314a", gnd: "#1a1410", I: 0.22, pow: 0.5 }, fill: 0.45, fog: { d: 0.012, y0: 0, h: 4, sky: 0.5, sun: 1, g: 0.5, mix: 0.2 }, exp: 1.5, grade: { sat: 0.98, con: 0.32, lift: [0.05, 0.045, 0.06], gain: [1.04, 1.0, 0.93], vig: 0.5, bloom: 0.1 } },
} satisfies Record<string, Light>;
export type LightName = keyof typeof LIGHTS;
