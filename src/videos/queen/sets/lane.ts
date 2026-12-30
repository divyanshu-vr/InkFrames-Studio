// LANE (SETS-LANE r3): a 1912 Girgaum / Grant Road lane, Bombay, afternoon. THE SIGNATURE SET.
// Shots 4-6 are ONE take (no cut): Phalke walks toward us up the lane (4, `lane`); as he stops at walk1 the camera
// orbits 180 degrees round him (5, `laneOrbit`: `lane` -> `lane_rev`, the -x half circle through the open chowk) and
// lands behind him, on the dancers' doorway; his wife walks in from the chowk (6, wifeIn -> wife) and the camera eases
// back to `lane_wife`. The dancers' house closes the lane BEHIND the `lane` lens (its front at z 5.4).
// World layout: the lane is x -1.9..1.9 (R facade x 1.9, L facade x -1.9), walk1 = walkRev = the orbit pivot [0,0,0].
// The chowk (L side, z -4..5.4) keeps the -x half disk of radius 4.2 round the pivot free for the orbit. The six
// animated windows (ground bays and first-floor jharokhas, their end faces toward `lane`) alternate L / R from
// z -10 to -3.4. A cross street at z -22..-26, the end row with the small restaurant at z -26, far roofs, a palm and a
// pale clock tower in the sea haze. Three-storey houses: pastel plaster, timber floor bands, enclosed balconies on
// carved brackets, green louvred shutters, Mangalore tile roofs on deep eaves. Picture boards only (no writing).
import * as THREE from "three";
import "./queen_looks";
import { Batch, lam, SURF } from "../build";
import { BEATS } from "../shots";
import { standIns } from "./standins";
import { palm, tree } from "./nature";
import { Frame } from "./arch";
import {
  MAT, PAL, box, house, groundBay, jharokha, bayWin, jharWin, shutterPair, dancersHouse, washLine, handcart, bullockCart,
  trough, matka, clockTower, sariTex, type Win,
} from "./lane_kit";
import type { SetModule, SetInstance, SetCtx, SetFrame, View, V3 } from "./types";

const PI = Math.PI;
const bt = (k: string, d: number) => BEATS[k] ?? d;

// ---------------- the six windows whose women shut them as Phalke passes (far to near, L R L R L R) ----------------
const WIN: { side: 1 | -1; zf: number; kind: "bay" | "jhar"; len: number; wall: string }[] = [
  { side: -1, zf: -10.0, kind: "bay", len: 1.0, wall: "#e9d6c2" },
  { side: 1, zf: -9.4, kind: "bay", len: 1.0, wall: "#cbdbe6" },
  { side: -1, zf: -6.4, kind: "jhar", len: 1.2, wall: "" },
  { side: 1, zf: -5.9, kind: "jhar", len: 1.2, wall: "" },
  { side: -1, zf: -4.3, kind: "bay", len: 1.0, wall: "#d8e4cf" },
  { side: 1, zf: -3.4, kind: "bay", len: 1.0, wall: "#ead9a6" },
];
const WINS: Win[] = WIN.map((w) => (w.kind === "bay" ? bayWin(w.side, w.zf) : jharWin(w.side, w.zf)));
/** story seconds when window i's shutters are pulled shut (the lane scene keys each woman's pull to this table) */
export const SHUTTER_T: number[] = [
  bt("4", 11.134) + 0.4, bt("4.respectable", 12.026), bt("4.family", 12.466),
  (bt("4.family", 12.466) + bt("4.woman", 13.226)) / 2, bt("4.woman", 13.226), bt("4.act", 13.366) + 0.1,
];
/** story seconds when the dancers' door is shut (on "married") */
export const DOOR_T = bt("6.married", 20.832) + 0.1;

// ---------------- views, the orbit ----------------
export const VIEWS: Record<string, View> = {
  /** THE MASTER (4): up the lane, Phalke arriving at walk1 (face ~45 % of the height) */
  lane: { pos: [0, 1.6, 3.6], look: [0, 1.45, 0], fov: 48 },
  /** the other end of the orbit (5): behind Phalke (screen left third), the dancers' doorway beyond (centre right) */
  lane_rev: { pos: [0, 1.6, -3.6], look: [-0.45, 1.45, 0], fov: 48 },
  /** the ease target of 6: eased back 1.46x from lane_rev; Phalke (left, ~18 %), the doorway (37-66 %), his wife
   *  (right, ~82 %). Under the 1 %/f zoom cap the ease needs >= 72 f (smootherstep) */
  lane_wife: { pos: [-0.5, 1.62, -5.3], look: [-0.85, 1.45, 0], fov: 48 },
  /** from the `lane` lens: a 1.22x push, eased up-right to the balconies and jharokhas up the lane (face ~55 %) */
  lane_balcony: { pos: [0, 1.6, 3.6], look: [0.3, 1.7, 0], fov: 40 },
  /** from the `lane` lens: a further 1.12x push on the lane's end and the restaurant (kept push-compatible with the
   *  old scene chain lane -> lane_balcony -> lane_restaurant; the one-take staging needs neither) */
  lane_restaurant: { pos: [0, 1.6, 3.6], look: [0.4, 1.5, 0], fov: 36 },
};
/** the orbit of 5: centre (look height), radius, camera height, side (-1: through the chowk, -x) */
export const ORBIT = { c: [0, 1.45, 0] as V3, r: 3.6, h: 1.6, side: -1 };
const sstep = (u: number) => u * u * (3 - 2 * u);
/** the orbit camera at u in 0..1 (0 = `lane`, 1 = `lane_rev`; the caller eases u). Same radius and height all round. */
export const laneOrbit = (u: number): View => {
  const k = Math.min(1, Math.max(0, u)), a = PI * k, s = sstep(k), A = VIEWS.lane.look, B = VIEWS.lane_rev.look;
  return {
    pos: [ORBIT.side * ORBIT.r * Math.sin(a), ORBIT.h, ORBIT.r * Math.cos(a)],
    look: [A[0] + (B[0] - A[0]) * s, A[1] + (B[1] - A[1]) * s, A[2] + (B[2] - A[2]) * s], fov: 48,
  };
};

// ---------------- marks and points ----------------
export const MARKS: Record<string, V3> = {
  /** up the lane, between the jharokhas (where Phalke starts, 4) */
  walk0: [0, 0, -5.5],
  /** where he stops: the orbit pivot (4, 5) */
  walk1: [0, 0, 0],
  /** the end of the walk seen from behind (5, 6): the same spot */
  walkRev: [0, 0, 0],
  /** beside him, half a step nearer the lens: out of lane_rev's frame (~0.08 m margin), inside lane_wife's (6) */
  wife: [-1.5, 0, -0.9],
  /** where she enters from: the open chowk, 1.34 m from `wife`, out of lane_rev's and lane_wife's frames (6; not on
   *  set during the orbit: it is inside the ring) */
  wifeIn: [-2.7, 0, -0.3],
  /** the three dancers at the doorway, on the otla (its top y 0.8) */
  dancer1: [-1.95, 0.8, 4.95], dancer2: [-1.3, 0.8, 5.0], dancer3: [-0.9, 0.8, 4.7],
  /** the cat on a ledge under the jali of the near right bay (scale 0.4) */
  cat: [0.84, 1.33, -3.9],
  /** each window woman's feet-equivalent (inside the bay / the jharokha floor) */
  ...Object.fromEntries(WINS.map((w, i) => [`win${i}`, w.mark])),
};
export const POINTS: Record<string, V3> = {
  /** the six windows' centres (the shutters close at SHUTTER_T[i]) */
  ...Object.fromEntries(WINS.map((w, i) => [`shutter${i}`, w.pt])),
  /** the dancers' door (shuts at DOOR_T) */
  door: [-1.3, 2.0, 5.4],
  /** the dancers' jali balcony over the door */
  balcony: [-1.3, 4.6, 4.6],
  /** the restaurant's open front at the end of the lane */
  restaurant: [0.6, 1.2, -25.6],
};

// ---------------- build ----------------
const build = (_ctx: SetCtx): SetInstance => {
  const root = new THREE.Group(), b = new Batch();
  let seed = 7;
  const rnd = () => ((seed = (seed * 16807) % 2147483647) / 2147483647);
  const sari = (k: string, body: string, border: string) => MAT.cloth(k, () => sariTex(body, border));
  const sA = sari("sA", "#b8406a", "#e7c25a"), sB = sari("sB", "#2f6a8e", "#e6b84a"), sC = sari("sC", "#5b8a3c", "#c9473a");
  const sD = sari("sD", "#e2a33a", "#7a2f5a"), sE = sari("sE", "#7a4a9a", "#e7c25a"), cot = MAT.cotton();

  // ground: lane and cross-street paving, the chowk's paving, a drain and kerb along the right facade
  box(b, MAT.road(), -12, -0.06, -34, 12, 0, 9, 4);
  box(b, MAT.chowk(), -9, 0, -4, -1.9, 0.006, 5.4, 4);
  box(b, lam("lane_drain", () => ({ color: "#5d5246" }), SURF.stone), 1.62, 0, -22, 1.9, 0.004, 1.8);
  box(b, MAT.stone(), 1.52, 0, -22, 1.62, 0.06, 1.8, 1);

  // the right row (facade x 1.9; local x = world z, +1 toward the lens)
  const fR = new Frame(b, 1.9, 0, 0, -PI / 2);
  house(fR, 1.8, 5.4, { wall: "#efd2b0", shut: PAL.shut[0], roof: PAL.tiles[0], seed: 11, near: 1, first: "flush", ground: [{ k: "door", x: 2.4 }, { k: "win", x: 3.5 }] });
  house(fR, -1.8, 1.8, { wall: "#cfe0d2", shut: PAL.shut[1], roof: PAL.tiles[1], seed: 12, near: 1, first: "balconette", cloth: sA,
    ground: [{ k: "shop", x: 0, w: 2.4, pic: "pots", fascia: true, goods: "brass", awn: ["#efe2c4", "#c9873e"] }] });
  house(fR, -5.4, -1.8, { wall: "#ead9a6", shut: PAL.shut[2], roof: PAL.tiles[2], seed: 13, near: 1, first: "flush", ground: [{ k: "door", x: -2.5 }, { k: "win", x: -4.95, w: 0.7 }] });
  house(fR, -9.0, -5.4, { wall: "#dcc6d8", shut: PAL.shut[3], roof: PAL.tiles[3], seed: 14, near: 1, first: "flush", skip: [[-7.3, -5.75]],
    ground: [{ k: "door", x: -8.2 }, { k: "win", x: -6.5, w: 0.6, h: 1.1 }] });
  house(fR, -13.0, -9.0, { wall: "#cbdbe6", shut: PAL.shut[0], roof: PAL.tiles[1], seed: 15, near: 1, first: "balcony", bal: [-12.85, -11.0],
    ground: [{ k: "win", x: -11.3, h: 1.4 }, { k: "win", x: -12.4, h: 1.4 }] });
  house(fR, -17.0, -13.0, { wall: "#f0dcc4", shut: PAL.shut[1], roof: PAL.tiles[2], seed: 16, near: 1, first: "flush",
    ground: [{ k: "shop", x: -15.6, w: 2.4, pic: "sari", goods: "cloth", awn: ["#f3ead6", "#b8406a"] }, { k: "door", x: -13.6, w: 0.9 }] });
  house(fR, -22.0, -17.0, { wall: "#d6cfe2", shut: PAL.shut[2], roof: PAL.tiles[0], seed: 17, near: 1, first: "balcony", side0: true,
    ground: [{ k: "door", x: -18.2 }, { k: "win", x: -19.8 }, { k: "win", x: -21.2 }] });

  // the left row (facade x -1.9; local x = -world z, -1 toward the lens); the chowk opens z -4..5.4
  const fL = new Frame(b, -1.9, 0, 0, PI / 2);
  house(fL, 4.0, 6.0, { wall: "#d8e4cf", shut: PAL.shut[3], roof: PAL.tiles[3], seed: 21, near: -1, first: "flush", side0: true, ground: [{ k: "win", x: 5.72, w: 0.5 }] });
  house(fL, 6.0, 9.6, { wall: "#f1d9b8", shut: PAL.shut[0], roof: PAL.tiles[2], seed: 22, near: -1, first: "flush", skip: [[6.3, 7.75]],
    ground: [{ k: "win", x: 7.0, w: 0.6, h: 1.1 }, { k: "door", x: 8.8 }] });
  house(fL, 9.6, 13.6, { wall: "#e9d6c2", shut: PAL.shut[1], roof: PAL.tiles[0], seed: 23, near: -1, first: "balcony", bal: [11.6, 13.45],
    ground: [{ k: "win", x: 12.0, h: 1.4 }, { k: "win", x: 13.1, w: 0.6, h: 1.4 }] });
  house(fL, 13.6, 17.6, { wall: "#cfdde0", shut: PAL.shut[2], roof: PAL.tiles[3], seed: 24, near: -1, first: "flush",
    ground: [{ k: "shop", x: 15.0, w: 2.4, pic: "grain", goods: "grain", awn: ["#efe2c4", "#4f7a6b"] }, { k: "door", x: 17.0, w: 0.9 }] });
  house(fL, 17.6, 22.0, { wall: "#ecd0c4", shut: PAL.shut[3], roof: PAL.tiles[1], seed: 25, near: -1, first: "balconette", cloth: sC, side1: true,
    ground: [{ k: "win", x: 18.3 }, { k: "door", x: 19.6 }, { k: "win", x: 21.0 }] });

  // the six animated windows (bays on the ground floor, jharokhas on the first) and their shutter pairs
  const wins = WIN.map((w, i) => (w.kind === "bay" ? groundBay(b, w.side, w.zf, w.len, w.wall, PAL.tiles[i % 4]) : jharokha(b, w.side, w.zf, w.len, PAL.tiles[(i + 1) % 4])));
  const pairs = wins.map((w, i) => shutterPair(root, w, MAT.shut(PAL.shut[(i + 2) % 4])));
  // the cat's ledge under the jali of the near right bay (win5)
  box(b, MAT.woodD(), 0.74, 1.27, -4.2, 1.06, 1.33, -3.6);
  for (const z of [-4.12, -3.68]) box(b, MAT.woodD(), 1.0, 1.08, z - 0.025, 1.06, 1.27, z + 0.025);

  // the dancers' house (closes the lane behind the `lane` lens): doorway, otla, steps, lantern, garland, jali balcony
  const door = dancersHouse(b, root);

  // the end row across the cross street (z -26, facing the lens), two storeys; the restaurant in the middle
  const fE = new Frame(b, 0, 0, -26, 0);
  house(fE, -8, -0.75, { wall: "#e3cdb5", shut: PAL.shut[1], roof: PAL.tiles[2], seed: 31, near: 1, storeys: 2, first: "flush",
    ground: [{ k: "door", x: -6.5 }, { k: "win", x: -4.8 }, { k: "win", x: -3.4 }, { k: "shop", x: -1.8, w: 1.6, pic: "bangles", fascia: true, goods: "cloth", awn: ["#f1e6cc", "#b8406a"] }] });
  house(fE, -0.75, 2.45, { wall: "#f2e2bf", shut: PAL.shut[0], roof: PAL.tiles[1], seed: 32, near: 1, storeys: 2, first: "flush",
    ground: [{ k: "shop", x: 0.7, w: 2.2, pic: "teapot", fascia: true, goods: "tea", awn: ["#f1e6cc", "#5b8672"] }] });
  house(fE, 2.45, 10, { wall: "#d3dccb", shut: PAL.shut[2], roof: PAL.tiles[3], seed: 33, near: 1, storeys: 2, first: "balcony",
    ground: [{ k: "win", x: 3.4, h: 1.4 }, { k: "door", x: 4.8 }, { k: "win", x: 6.4, h: 1.4 }, { k: "door", x: 8.2 }] });

  // washing lines (hooked into the walls: no poles), cloths face-on to the lens
  washLine(b, [-1.88, 6.3, -10.5], [1.88, 6.1, -10.5], 0.35, [
    { u: 0.16, w: 0.5, h: 0.85, m: cot }, { u: 0.38, w: 0.75, h: 1.2, m: sA }, { u: 0.62, w: 0.45, h: 0.6, m: sD }, { u: 0.8, w: 0.5, h: 0.9, m: cot }]);
  washLine(b, [-1.88, 6.55, -14.0], [1.88, 6.35, -14.0], 0.4, [
    { u: 0.22, w: 0.7, h: 1.1, m: sB }, { u: 0.45, w: 0.4, h: 0.55, m: cot }, { u: 0.68, w: 0.75, h: 1.15, m: sE }]);
  washLine(b, [-1.88, 6.6, -19.0], [1.88, 6.6, -19.0], 0.4, [
    { u: 0.2, w: 0.55, h: 0.9, m: sC }, { u: 0.42, w: 0.5, h: 0.75, m: cot }, { u: 0.62, w: 0.7, h: 1.0, m: sA }]);
  // over the dancers' steps (seen at the top of lane_rev / lane_wife): from the right house to the dancers' wall
  washLine(b, [1.88, 5.25, 3.0], [0.35, 5.6, 5.38], 0.25, [{ u: 0.32, w: 0.5, h: 0.7, m: cot }, { u: 0.58, w: 0.6, h: 0.85, m: sB }]);

  // props: the handcart (seen at the right of lane_rev), the trough and pots in the chowk, pots by the near left bay
  handcart(b, 0.7, 3.0, PI / 2, 3);
  trough(b, -3.6, 3.1, -2.9, 3.6, 0.5);
  matka(b, -2.75, 0, 3.35, 1.0); matka(b, -2.95, 0, 3.0, 0.9, true);
  matka(b, -1.62, 0, -4.05, 1.0); matka(b, -1.38, 0, -4.1, 0.85, true);
  matka(b, 1.25, 0.3, 2.0, 0.8); matka(b, -3.25, 0.8, 4.9, 0.9);
  bullockCart(b, -2.6, -24.2, 0);

  // beyond: far rooftops in the haze (just over the end row's ridge), a palm, a neem, the clock tower
  const far = ["#e2d6c4", "#d9d2c6", "#e8dcc6", "#d4d6cf", "#e4d2c2"];
  for (let i = 0; i < 12; i++) {
    const z = -40 - (i % 3) * 14 - rnd() * 6, x = -9 + i * 1.6 + rnd() * 1.2, d = 3.6 - z, h = 1.6 + 0.197 * d + 0.8 + rnd() * 2.4, w = 2.2 + rnd() * 2;
    box(b, MAT.wall(far[i % 5]), x - w, 0, z - 3, x + w, h, z + 3, 4);
    box(b, MAT.roof(PAL.tiles[i % 4]), x - w - 0.3, h, z - 3.3, x + w + 0.3, h + 0.35, z + 3.3);
  }
  palm(b, 1.2, -40, 16, 3, 0.05);
  tree(b, "neem", -2.6, -36, 12, 4);
  clockTower(b, -3, -170, 70);

  b.build(root);
  return {
    root,
    update: (fr: SetFrame) => {
      pairs.forEach((p, i) => p.set(fr.t, SHUTTER_T[i]));
      door.set(fr.t, DOOR_T);
      return standIns(fr, MARKS, { cat: 0.4 });
    },
  };
};

export const SET: SetModule = { name: "lane", build, VIEWS, MARKS, POINTS, KENNEY: [], LIGHT: "lane_day", T: 11 };
