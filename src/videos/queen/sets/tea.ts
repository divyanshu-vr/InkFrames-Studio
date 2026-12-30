// TEA: a small Grant Road eating house of 1912, side-on (masters TEA and TEA-FRAME; shots 7-9, 20). Round 3 build
// (SETS-TEA); the dressing lives in sets/tea_kit.ts.
// A narrow shop open to the street. FRONT: Phalke on a wooden bench at a marble-topped table on the left, in profile
// (facing right). DEEPER, RIGHT: the cook at a masonry coal stove with the big brass kettle (steaming gently), copper and
// brass vessels; behind him the whitewashed pier with its blue-green dado, the shelf of cups, saucers and glass sweet
// jars, a framed harbour print (no sacred subject), a rust-red cloth; a pail, a coal basket, a low stool; a wooden booth
// partition on the left. OUTSIDE: the shop's own striped awning, a stone plinth and step, the bright lane (pale plaster,
// the open shop opposite under its awning) with two passers-by, all soft in the lens blur.
// LIGHT (tea_late): the sun is behind the lens on the right, so the roof and the right wall keep the shop in cool shade
// while the lane beyond is sunlit; the stove's coals give the warm glow on the cook's side (glows()).
// NO cup on the table: the scene serves Phalke's cup in shot 7.
// MATCH 1 (9 -> 10): `tea_frame` is the yard's `yard_close` built the same way (faceView, 6.04 m, 30 deg, eyes at
// 38 %), so the cook's face lands where the queen's face is, at the same size (sets/qmasters.ts checks it); `tea` is
// `tea_frame` pulled back 1.28x with the cook's eyes held in place (the shot 8 push stays under 1.3x).
// All VIEWS / MARKS / POINTS kept as the stand-in had them (names and positions unchanged).
import * as THREE from "three";
import "./queen_looks";
import { Batch, boxGeo, V, lam, SURF } from "../build";
import { ctex } from "../paint";
import { standIns } from "./standins";
import { faceView } from "./standin";
import { pulledBack } from "./masters";
import { mtx, mtxE, rbox, glowMat, noInk, clothGeo, type AddFn } from "./setsa_kit";
import { balusterGeo, plasterMat } from "./arch";
import { jar } from "./courtyard_dress";
import { steam } from "../fx2";
import { TM, awningMat, kettle, degchi, brassPot, thaliStack, cupDown, saucers, tumbler, sweetJar, pail, stool, coalBasket,
  toran, framedPicture, drawWalker } from "./tea_kit";
import type { SetModule, SetInstance, SetCtx, SetFrame, View, V3, GlowPoint } from "./types";

const EYE = 1.39;
export const MARKS: Record<string, V3> = {
  /** seated on the bench at the table's left end, profile facing right (the seat's top) */
  phalke: [0.0, 0.55, -0.77],
  /** standing at the stove, front-on */
  cook: [0.45, 0, -3.0],
};
const TEA_FRAME: View = faceView(MARKS.cook, [0, 1], 6.04, 30, EYE, 0.38);
const COOK_EYE: V3 = [MARKS.cook[0], MARKS.cook[1] + EYE, MARKS.cook[2]];
export const POINTS: Record<string, V3> = {
  /** the cup and saucer (its rim) on the table */
  cup: [0.4, 0.9, -0.74],
  /** the middle of the marble table top */
  table: [0.5, 0.82, -0.75],
  /** the stove top (the kettle sits on it) */
  stove: [1.08, 0.78, -3.15],
  /** the finger-frame's centre: on the line from the tea_frame lens to the cook's eyes, at Phalke's hands */
  frame: [COOK_EYE[0], COOK_EYE[1], -0.45],
};
export const VIEWS: Record<string, View> = {
  /** THE MASTER (7, 8, 20): Phalke big on the left in profile, the cook deeper on the right of centre */
  tea: pulledBack(TEA_FRAME, COOK_EYE, 1.28),
  /** the push target (8 -> 9, 20): the cook's face 30 % wide, eyes at (50 %, 38 %) = yard_close */
  tea_frame: TEA_FRAME,
};

/** the shopfront line (the open front onto the lane) and the lane's far side */
const SF = -4.3, OPP = -12.5, STREET_Y = -0.3;
const hh = (a: number, b: number) => { const s = Math.sin(a * 12.9898 + b * 78.233) * 43758.5453; return s - Math.floor(s); };
const emberTex = () => ctex("tea_embers", 128, 64, (g, r) => {
  g.fillStyle = "#7a1c08"; g.fillRect(0, 0, 128, 64);
  for (let i = 0; i < 60; i++) {
    const x = r() * 128, y = 18 + r() * 46, rad = 6 + r() * 12, gr = g.createRadialGradient(x, y, 0, x, y, rad);
    gr.addColorStop(0, r() < 0.4 ? "#ffd27a" : "#ff8a3a"); gr.addColorStop(1, "rgba(160,40,10,0)");
    g.fillStyle = gr; g.fillRect(x - rad, y - rad, rad * 2, rad * 2);
  }
  const top = g.createLinearGradient(0, 0, 0, 30); top.addColorStop(0, "#1a1110"); top.addColorStop(1, "rgba(26,17,16,0)");
  g.fillStyle = top; g.fillRect(0, 0, 128, 30);
});

/** the two passers-by: lane depth, speed (m/s), start x, loop length (m), direction */
const WALKERS = [
  { kind: 0, z: -8.4, v: 0.8, x0: -4.2, L: 11.5, dir: 1, off: 1.6 },
  { kind: 1, z: -9.7, v: 0.62, x0: 4.4, L: 10.5, dir: -1, off: 3.4 },
];

const build = (_ctx: SetCtx): SetInstance => {
  const root = new THREE.Group(), b = new Batch();
  const add: AddFn = (g, mt, mm) => b.add(g, mt, mm);
  const box = (x0: number, y0: number, z0: number, x1: number, y1: number, z1: number, mt: THREE.Material, tile = 0) =>
    b.add(boxGeo(V(x0, y0, z0), V(x1, y1, z1), tile), mt);
  const m = (k: string, c: string, surf: Parameters<typeof lam>[2] = SURF.paint) => lam("tea_" + k, () => ({ color: c }), surf);
  const W = TM.teak(), WD = TM.teakDk();
  /** a tilted slab (awnings): w along x, len along z, tilted about x (negative = the far end lower) */
  const slab = (mt: THREE.Material, w: number, len: number, th: number, cx: number, cy: number, cz: number, tilt: number) =>
    add(new THREE.BoxGeometry(w, th, len), mt, mtxE(cx, cy, cz, tilt, 0, 0));

  // ---------------- the shop shell: stone floor, unseen side walls, the boarded ceiling on joists ----------------
  box(-1.6, -0.06, SF, 2.2, 0, 10, TM.floor(), 1.6);
  box(-1.75, 0, SF - 0.1, -1.6, 2.75, 3, TM.wash(), 1.5);
  box(2.2, 0, SF - 0.1, 2.4, 2.75, 10, TM.wash(), 1.5); // the right wall runs on behind the lens: it keeps the sun out
  box(-1.75, 2.75, SF - 0.15, 2.4, 2.92, 10, TM.plank(), 1.2);
  for (let x = -1.35; x < 2.2; x += 0.55) box(x - 0.045, 2.61, SF + 0.1, x + 0.045, 2.75, 10, WD, 1);
  box(-1.6, 2.48, -2.32, 2.2, 2.61, -2.1, WD, 1); // the cross beam (above tea_frame's top edge)

  // ---------------- the shopfront: lintel with a dentil row and a toran, two posts, the pier wall ----------------
  box(-1.6, 2.42, SF - 0.14, 2.2, 2.75, SF + 0.1, W, 1);
  for (let x = -0.66; x < 0.84; x += 0.1) box(x, 2.37, SF + 0.08, x + 0.05, 2.42, SF + 0.13, WD);
  for (const x of [-0.75, 0.91]) {
    box(x - 0.06, 0, SF - 0.06, x + 0.06, 2.42, SF + 0.06, W, 1);
    box(x - 0.09, 0, SF - 0.09, x + 0.09, 0.12, SF + 0.09, TM.stone(), 0.6); // stone post base
    box(x - 0.1, 2.3, SF - 0.08, x + 0.1, 2.42, SF + 0.08, WD); // bracket cap
  }
  toran(add, [-0.67, 2.41, SF + 0.13], [0.83, 2.41, SF + 0.13], 0.07, 15);
  box(0.97, 0, SF - 0.12, 2.2, 2.42, SF + 0.1, TM.wash(), 1.5); // the whitewashed pier (interior face at z -4.2)
  box(0.97, 0, SF + 0.1, 2.2, 1.0, SF + 0.108, TM.dado(), 1.0); // blue-green dado
  box(0.97, 1.0, SF + 0.1, 2.2, 1.03, SF + 0.112, m("dadoLine", "#355a52")); // its painted border line
  box(-1.6, 0, SF - 0.12, -0.81, 0.08, SF + 0.1, TM.stone(), 0.6); // sill of the open left bay

  // ---------------- the stove: masonry platform, iron top plate, the glowing firebox ----------------
  rbox(add, TM.stove(), 0.85, 1.6, 0, 0.74, SF + 0.1, -3.06, 0.03, { tile: 0.8 });
  rbox(add, TM.iron(), 0.88, 1.57, 0.74, 0.78, -3.52, -3.08, 0.01);
  box(0.96, 0.08, -3.07, 1.26, 0.4, -3.05, TM.iron());
  box(0.97, 0.0, -3.07, 1.25, 0.06, -3.045, TM.iron()); // ash lip
  const fire = new THREE.Mesh(new THREE.PlaneGeometry(0.24, 0.24), glowMat("tea_fire", [1.25, 0.95, 0.8], { map: emberTex() }));
  fire.position.set(1.11, 0.22, -3.044); root.add(noInk(fire));
  const spout = kettle(add, 1.06, 0.78, -3.24);
  degchi(add, 1.38, 0.74, -3.78);
  brassPot(add, 1.49, 0.74, -4.02, 0.2);
  thaliStack(add, 1.02, 0.74, -3.92, 5, 0.14);
  for (const [x, z] of [[1.2, -4.08], [1.27, -4.0], [1.31, -4.1]]) tumbler(add, x, 0.74, z);

  // ---------------- the shelf of cups, saucers and sweet jars; the framed print; the rust-red cloth ----------------
  for (const y of [1.24, 1.64]) {
    rbox(add, W, 1.0, 2.15, y - 0.03, y, SF + 0.1, -3.93, 0.008);
    for (const x of [1.06, 2.07]) box(x - 0.02, y - 0.15, SF + 0.1, x + 0.02, y - 0.03, -4.02, WD);
  }
  saucers(add, 1.1, 1.24, -4.06, 6);
  for (const [x, z] of [[1.24, -4.12], [1.33, -4.12], [1.42, -4.12], [1.28, -4.0], [1.37, -4.0]]) cupDown(add, x, 1.24, z, 0.3);
  saucers(add, 1.56, 1.24, -4.06, 7);
  for (const [x, z] of [[1.7, -4.11], [1.79, -4.11], [1.74, -4.0]]) cupDown(add, x, 1.24, z, -0.4);
  for (const x of [1.92, 2.0]) tumbler(add, x, 1.24, -4.08);
  (["biscuit", "pink", "laddoo", "rusk", "peda"] as const).forEach((k, i) => sweetJar(add, k, 1.1 + i * 0.19, 1.64, -4.07, i % 2 ? 0.2 : 0.22));
  framedPicture(add, 1.26, 2.18, SF + 0.1);
  add(clothGeo(0.24, 0.42, 3, 0.02, { seed: 2 }), TM.rust(), mtx(1.73, 1.22, -3.915));

  // ---------------- the floor by the stove: pail, coal basket, the cook's low stool ----------------
  pail(add, 1.68, 0, -2.85);
  coalBasket(add, 1.35, 0, -2.45);
  stool(add, 1.15, 1.42, -1.92, -1.65);
  stool(add, -0.45, -0.15, -4.0, -3.7, 0.3); // the water stand at the back left
  jar(add, -0.3, 0.3, -3.85, 0.46);

  // ---------------- the booth partition on the left (panelled, with turned balusters) ----------------
  box(-0.66, 0, -4.2, -0.58, 0.95, -1.7, W, 1);
  for (const z0 of [-1.78, -2.4, -3.02, -3.64]) rbox(add, WD, -0.58, -0.566, 0.16, 0.8, z0 - 0.52, z0 - 0.06, 0.008);
  box(-0.67, 0.95, -4.2, -0.57, 1.0, -1.7, WD);
  for (let z = -1.82; z > -4.15; z -= 0.13) add(balusterGeo(0.56, 0.022), W, mtx(-0.62, 1.0, z));
  box(-0.67, 1.56, -4.2, -0.57, 1.62, -1.7, WD);
  box(-0.68, 0, -1.76, -0.56, 1.74, -1.64, W);
  add(new THREE.SphereGeometry(0.05, 10, 8), WD, mtx(-0.62, 1.78, -1.7));

  // ---------------- Phalke's marble-topped table and his bench (footprints as staged; no cup) ----------------
  rbox(add, TM.marble(), 0.22, 0.82, 0.78, 0.82, -1.0, -0.5, 0.008);
  rbox(add, W, 0.26, 0.78, 0.7, 0.78, -0.97, -0.53, 0.01);
  for (const [x, z] of [[0.28, -0.94], [0.76, -0.94], [0.28, -0.56], [0.76, -0.56]]) add(balusterGeo(0.7, 0.026), W, mtx(x, 0, z));
  box(0.28, 0.13, -0.96, 0.76, 0.17, -0.92, WD); box(0.28, 0.13, -0.58, 0.76, 0.17, -0.54, WD);
  rbox(add, W, -0.35, 0.2, 0.5, 0.55, -0.95, -0.6, 0.012);
  for (const [x, z] of [[-0.3, -0.9], [0.15, -0.9], [-0.3, -0.65], [0.15, -0.65]]) box(x - 0.025, 0, z - 0.025, x + 0.025, 0.5, z + 0.025, W);
  box(-0.3, 0.14, -0.67, 0.15, 0.18, -0.63, WD);

  // ---------------- outside: the shop's awning, plinth, step, gutter, the lane ----------------
  const awn = awningMat("own", "#b8412f", "#efe3c8");
  slab(awn, 2.9, 0.97, 0.02, -0.32, 2.54, SF - 0.63, -0.25);
  box(-1.77, 2.27, SF - 1.12, 1.13, 2.42, SF - 1.1, awn); // valance
  box(-1.77, 2.25, SF - 1.125, 1.13, 2.28, SF - 1.095, m("hem", "#7f2a1f", SURF.cloth));
  box(-1.6, STREET_Y, SF - 0.45, 2.2, 0, SF, TM.stone(), 0.8); // the shop's raised plinth
  box(-1.6, STREET_Y - 0.04, SF - 0.7, 2.2, -0.15, SF - 0.45, TM.stone(), 0.8); // step
  box(-9, STREET_Y - 0.06, SF - 1.0, 9, STREET_Y - 0.02, SF - 0.7, m("gutter", "#7d7466", SURF.stone));
  box(-9, STREET_Y - 0.06, OPP - 1.5, 9, STREET_Y, SF - 1.0, TM.street(), 2.5);

  // ---------------- the lane's far side: the open shop opposite under its awning ----------------
  const opp = plasterMat("tea_opp", "#ddd7d6"), oppB = plasterMat("tea_oppB", "#c5c8be");
  box(-9, STREET_Y, OPP, 9, 0.12, OPP + 0.55, TM.stone(), 0.8); // its plinth (otla)
  box(-9, STREET_Y, OPP - 0.4, -1.72, 7, OPP, opp, 2);
  box(1.92, STREET_Y, OPP - 0.4, 9, 7, OPP, oppB, 2);
  box(-1.72, 2.62, OPP - 0.4, 1.92, 7, OPP, opp, 2);
  for (const x of [-1.72, 1.92]) box(x - 0.06, 0.12, OPP - 0.02, x + 0.06, 2.62, OPP + 0.06, WD);
  box(-1.72, 0.12, OPP - 1.0, 1.92, 2.62, OPP - 0.9, m("oppIn", "#7a6450", SURF.plaster)); // the shop's back wall
  box(-1.72, 2.55, OPP - 0.95, 1.92, 2.62, OPP, WD);
  box(-1.72, STREET_Y, OPP - 0.95, 1.92, 0.12, OPP, TM.stone(), 0.8); // the shop's floor
  for (const x of [-1.82, 1.92]) box(x, 0.12, OPP - 1.0, x + 0.1, 2.62, OPP - 0.4, m("oppIn", "#7a6450", SURF.plaster));
  for (const y of [0.85, 2.05]) box(-1.6, y - 0.04, OPP - 0.9, 1.8, y, OPP - 0.62, WD); // shelves
  for (let i = 0; i < 7; i++) brassPot(add, -1.4 + i * 0.5, 0.85, OPP - 0.76, 0.22 + (i % 3) * 0.05, i % 2 ? TM.copper() : TM.brass());
  for (let i = 0; i < 6; i++) brassPot(add, -1.3 + i * 0.55, 2.05, OPP - 0.76, 0.18, TM.brassDk());
  const jute = m("jute", "#b39a6c", SURF.cloth), grain = m("grain", "#e6d2a0", SURF.cloth);
  for (const [x, h] of [[-1.35, 0.5], [-0.85, 0.44], [0.15, 0.48], [1.4, 0.52]]) {
    rbox(add, jute, x - 0.2, x + 0.2, 0.12, 0.12 + h, OPP + 0.08, OPP + 0.44, 0.07);
    add(new THREE.SphereGeometry(0.17, 12, 6, 0, Math.PI * 2, 0, Math.PI / 2).scale(1, 0.4, 0.8), grain, mtx(x, 0.12 + h - 0.02, OPP + 0.26));
  }
  const oawn = awningMat("opp", "#4f7a6b", "#e6dccb");
  slab(oawn, 4.0, 1.08, 0.02, 0.1, 2.62, OPP + 0.52, 0.3);
  box(-1.9, 2.28, OPP + 1.04, 2.1, 2.46, OPP + 1.06, oawn);

  b.build(root);

  const update = (fr: SetFrame) => {
    standIns(fr, MARKS, { phalke: 0.9 });
    steam(fr.out, [spout[0] + 0.02, spout[1] + 0.02, spout[2]], 0.3, fr.t, { seed: 5, k: 0.5, n: 2 });
    for (const w of WALKERS) {
      const d = (w.v * fr.t + w.off) % w.L, x = w.x0 + w.dir * d;
      if (Math.abs(x) > 3.6) continue;
      const ph = Math.floor(d / 0.32) % 4, flip = w.dir < 0, kind = w.kind;
      fr.out.fx.push({ key: `tea_walk|${kind}|${ph}|${flip ? 1 : 0}`, cw: 128, ch: 256, draw: (p) => drawWalker(p, kind, ph, flip),
        x, y: STREET_Y + 0.89, z: w.z, w: 0.95, h: 1.9, mode: "soft", yawOnly: true });
    }
  };
  const glows = (fr: SetFrame): GlowPoint[] => {
    const k = 0.92 + 0.08 * hh(Math.floor(fr.t * 6), 1);
    return [{ p: [1.11, 0.34, -2.9], col: [1.0 * k, 0.5 * k, 0.2 * k], r: 2.1 }];
  };
  return { root, update, glows };
};

export const SET: SetModule = { name: "tea", build, VIEWS, MARKS, POINTS, KENNEY: [], LIGHT: "tea_late", T: 22 };
