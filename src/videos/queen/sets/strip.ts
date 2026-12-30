// STRIP: not a place: a strip of REAL 35 mm film on black, running top to bottom (master STRIP; shot 16). Owner LOOK
// (on FOUNDATION's stand-in: POINTS, STEP, PITCH and the frame sizes unchanged). Two full frames above the caption line, at 4-31 % and 34-61 % of the frame height, four perforations
// beside each frame on both sides. The strip STEPS DOWN one frame at a time (STEP below: a quick 3-frame slide every
// `every` seconds); the scenes place the Rama / Sita cards flat in the windows at POINTS.frameTop / frameBottom and add
// stripOffset(t) to their y so they ride with it. Everything outside the strip is black.
import * as THREE from "three";
import "./queen_looks";
import { Batch, boxGeo, V, lam } from "../build";
import { levelView } from "./masters";
import type { SetModule, SetInstance, SetCtx, SetFrame, View, V3 } from "./types";

/** the frame is 1.125 m wide and 2.0 m tall at z = 0 (centre at y 0) */
const VIEW: View = levelView(1.125, 0, 0, 30);
const H = 2.0, yAt = (pct: number) => (0.5 - pct / 100) * H;
/** a film frame: 27 % of the height, 4:3 */
export const FRAME_H = 0.27 * H, FRAME_W = (FRAME_H * 4) / 3, PITCH = 0.3 * H;
export const POINTS: Record<string, V3> = {
  frameTop: [0, yAt(17.5), 0.01],
  frameBottom: [0, yAt(47.5), 0.01],
};
/** the strip's step down: one PITCH every `every` s from t0 (story seconds), each a 3-frame slide */
export const STEP = { t0: 54.48, every: 99, slide: 0.1 }; // STAGING-HALL: ONE tick, on "what?" (was t0 54.2, every 1.2)
/** how far the strip has moved down at story time t, folded to one pitch (the windows always line up again) */
export const stripOffset = (t: number) => {
  if (t < STEP.t0) return 0;
  const u = ((t - STEP.t0) % STEP.every) / STEP.slide;
  return u >= 1 ? 0 : -PITCH * u;
};

/** a flat rounded rectangle (w x h m, corner r) facing +z, centred on the origin */
const rrect = (w: number, h: number, r: number) => {
  const s = new THREE.Shape(), x = -w / 2, y = -h / 2;
  s.moveTo(x + r, y); s.lineTo(x + w - r, y); s.quadraticCurveTo(x + w, y, x + w, y + r); s.lineTo(x + w, y + h - r);
  s.quadraticCurveTo(x + w, y + h, x + w - r, y + h); s.lineTo(x + r, y + h); s.quadraticCurveTo(x, y + h, x, y + h - r);
  s.lineTo(x, y + r); s.quadraticCurveTo(x, y, x + r, y);
  return new THREE.ShapeGeometry(s, 5);
};
const at = (x: number, y: number, z: number) => new THREE.Matrix4().makeTranslation(x, y, z);
/** REAL 35 mm at 0.03 m per mm (LOOK): the film 35 mm wide (1.05 m), the silent frame 24 x 18 mm (FRAME_W x FRAME_H,
 *  4:3, rounded corners just inside SILVER's gate), 4 perforations a frame each side (KS 2.8 x 2.0 mm, centres 28.2 mm
 *  apart), a faint amber base on black with a sheen down both edges and small edge marks beside the perforations */
const build = (_ctx: SetCtx): SetInstance => {
  const root = new THREE.Group(), strip = new THREE.Group(); root.add(strip);
  const black = new THREE.MeshBasicMaterial({ color: "#000000" });
  const back = new THREE.Mesh(new THREE.PlaneGeometry(40, 40), black); back.position.set(0, 0, -2); root.add(back);
  const b = new Batch();
  const film = lam("st_film", () => ({ color: "#3d2b17" })), win = lam("st_window", () => ({ color: "#cfcac0" })), perf = lam("st_perf", () => ({ color: "#050403" }));
  const sheen = lam("st_sheen", () => ({ color: "#a37a45" })), mark = lam("st_mark", () => ({ color: "#6e5330" }));
  const SW = 1.05, PX = 0.42, PW = 0.084, PH = 0.06, RAD = 0.06 * Math.min(FRAME_W, FRAME_H) * 0.95;
  b.add(boxGeo(V(-SW / 2, -3.2, -0.02), V(SW / 2, 3.2, 0)), film);
  // the sheen: a bright hairline down each edge
  b.add(boxGeo(V(-SW / 2, -3.2, 0), V(-SW / 2 + 0.008, 3.2, 0.001)), sheen);
  b.add(boxGeo(V(SW / 2 - 0.008, -3.2, 0), V(SW / 2, 3.2, 0.001)), sheen);
  const winGeo = rrect(FRAME_W, FRAME_H, RAD), perfGeo = rrect(PW, PH, 0.014), dashGeo = rrect(0.03, 0.01, 0.004), dotGeo = rrect(0.01, 0.01, 0.004);
  for (let k = -5; k <= 5; k++) {
    const yc = POINTS.frameTop[1] - k * PITCH;
    b.add(winGeo, win, at(0, yc, 0.002));
    for (let p = 0; p < 4; p++) for (const s of [-1, 1]) b.add(perfGeo, perf, at(s * PX, yc - PITCH / 2 + (p + 0.5) * (PITCH / 4), 0.002));
    // edge marks between the perforation row and the edge: a dash on the left once a frame, two dots on the right
    b.add(dashGeo, mark, at(-0.494, yc + PITCH / 2 - 0.02, 0.002));
    for (const d of [0, 0.022]) b.add(dotGeo, mark, at(0.494, yc - 0.02 + d, 0.002));
  }
  b.build(strip);
  return { root, update: (fr: SetFrame) => { strip.position.y = stripOffset(fr.t); } };
};

export const SET: SetModule = { name: "strip", build, VIEWS: { strip: VIEW }, MARKS: {}, POINTS, KENNEY: [], LIGHT: "strip_black", SKY: "own", T: 55 };
