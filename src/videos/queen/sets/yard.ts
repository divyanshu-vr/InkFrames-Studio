// YARD: Phalke's bungalow yard at Dadar, Bombay, 1912, with the open-air film set in it (masters YARD, YARD-CLOSE,
// YARD-RECT, YARD-BENCH; shots 1-3, 10-14). Owner SETS-YARD (round 3). NO red sandstone: lime wash, teal woodwork,
// Mangalore tiles, bleached earth (VISUAL_REFS palette #E8DFC8 #C9B88F #8A9A5B #F4F1E8 #3B3A32).
// THE STAGE: a plank platform (top PY) with a cotton skirt, a dhurrie, two gilt prop thrones (king left, queen
// right-centre), the barber's prop table, a painted palace backdrop on a bamboo frame, white muslin overhead on bamboo
// poles. THE GROUND in front: flagstones, the hero CAMERA on its tripod (left, crank on its right side, 22 % of the
// `yard` width), the backless bench right in front of the stage lip (the 12a/12b two-shot, a short drift from the
// queen's close), the reflector sheet on a pole (right edge), a water pot, potted plants, a chest, a rope coil.
// BEHIND (seen above the backdrop and in the slivers beside it): the bungalow (verandah, louvred teal doors and
// windows, deep tiled eaves), a mango tree, washing on a line, the compound wall, coconut palms, neighbours' tiled
// roofs and a far clock tower in the sea haze.
// WHY A PLATFORM: the crew stand on the ground in front, so their heads sit BELOW the seated actors' faces.
// RECT (MATCH 2): POINTS.rect is the centre of the camera's field between the thrones at (50 %, 31 %) of `yard`.
import * as THREE from "three";
import "./queen_looks";
import { Batch, boxGeo, V } from "../build";
import { standIns } from "./standins";
import { faceView } from "./standin";
import { pulledBack } from "./masters";
import { Frame, sag, ropeGeo } from "./arch";
import { palm, tree, bush } from "./nature";
import { bamboo, lashing, rodGeo } from "./courtyard_kit";
import { jar, lota, ladder, ropeCoil } from "./courtyard_dress";
import { rbox, latheGeo, clothGeo, mtx } from "./setsa_kit";
import type { AddFn } from "./setsa_kit";
import { M, YC, throne, filmCamera, CAM_LOCAL, bungalow, farHouse, clockTower, hang } from "./yard_kit";
import type { SetModule, SetInstance, SetCtx, SetFrame, View, V3 } from "./types";
import { crankAngle } from "../scenes/yard_crank";

/** the stage platform's top, the throne seat (a seated card's mark), the throne plane */
export const PY = 0.9;
const SEAT = PY + 0.5, TZ = -0.6;
/** the lens of the master: level at 1.55 m, 10.94 m from the throne plane (the frame is 4.0 m wide there) */
const YARD: View = { pos: [0, 1.55, 10.34], look: [0, 1.55, 0], fov: 36 };
const HALF_H = (YARD.pos[2] - TZ) * Math.tan((18 * Math.PI) / 180);
/** the camera rig on the ground, turned 24 degrees so its lens aims between the thrones */
const RIG = { x: -1.05, z: 1.75, yaw: -0.42 };
const RIG_M = new THREE.Matrix4().makeRotationY(RIG.yaw).setPosition(RIG.x, 0, RIG.z);
const rigW = (v: THREE.Vector3): V3 => { const w = v.clone().applyMatrix4(RIG_M); return [+w.x.toFixed(3), +w.y.toFixed(3), +w.z.toFixed(3)]; };
/** the low riser the bench stands on (top, m): it lifts the seated faces clear of the caption band (y < 62 %) */
export const RISE = 0.32;
/** the riser's box and its half-height step in front (the walk-up to the bench: scenes/yard.ts stepY) */
export const RISER = { x0: -0.06, x1: 1.32, z0: 0.4, z1: 0.98, stepX0: 0.04, stepX1: 1.08, stepZ1: 1.14 };
/** the bench: backless teak on the riser, seat top RISE + 0.47, its front edge just behind the seated cards' plane */
const BENCH = { x0: 0.0, x1: 1.28, z0: 0.4, z1: 0.6, y: RISE + 0.47 };

export const MARKS: Record<string, V3> = {
  /** seated on the queen's throne (right-centre), front-on */
  queen: [0.75, SEAT, TZ],
  /** seated on the king's throne (left) */
  king: [-0.75, SEAT, TZ],
  /** standing on the ground right of the camera (round 3: moved from z 2.55 along the same lens ray, so IRIS 2 holds) */
  phalke: [0.136, 0, 1.5],
  /** at the crank (right of the camera), profile facing left */
  cameraman: [-0.52, 0, 1.95],
  /** on the platform, right of the queen's throne */
  barber: [1.32, PY, -0.35],
  /** right edge, holding the sheet's pole */
  wife: [1.12, 0, 2.4],
  /** off frame left on the ground (the father's entrance, shot 11) */
  fatherIn: [-2.3, 0, 1.3],
  /** face to face with Phalke's standing mark (two profiles: Phalke faces right, the father left) */
  fatherTalk: [0.76, 0, 1.5],
  /** between the razor and his son (a step nearer than the barber) */
  father: [1.05, PY, -0.12],
  /** the bench (seated, on the riser): bench1 Phalke (left of the queen's face in yard_close), bench2 the father (right) */
  bench1: [0.32, BENCH.y, 0.6],
  bench2: [1.0, BENCH.y, 0.6],
};
export const POINTS: Record<string, V3> = {
  /** the lens (front of the brass barrel), the crank's hub (the arm hangs 0.12 below it), the magazine's lid */
  camera: rigW(CAM_LOCAL.lens),
  crank: rigW(CAM_LOCAL.hub),
  lid: rigW(CAM_LOCAL.lid),
  /** the centre of the camera's rectangle between the thrones: (50 %, 31 %) of `yard` (19 % of the height above centre) */
  rect: [0, YARD.pos[1] + 0.19 * 2 * HALF_H, TZ],
  /** the picture bubble above the queen (shot 10) */
  bubble: [0.75, 2.85, TZ],
  /** the middle of the reflector sheet */
  sheet: [1.58, 1.9, 2.2],
  /** the cup tower: on the stage lip right behind the bench, between the two sitters (no head covers it) */
  cups: [0.66, PY, 0.2],
};
export const VIEWS: Record<string, View> = {
  /** THE MASTER (1-3, 11-14): the thrones and the backdrop centre, the crew low in front, the sheet at the right edge */
  yard: YARD,
  /** the queen's face, 30 % of the frame wide, eyes at 38 %: the hook's start (1), match 1 (10), the swipe (13a) */
  yard_close: faceView(MARKS.queen, [0, 1], 6.04, 30, 0.68, 0.38),
  /** the 13b push target (MATCH 2): `yard` 1.25x closer with the rectangle's centre held at (50 %, 31 %) */
  yard_rect: pulledBack(YARD, POINTS.rect, 0.8),
  /** the bench two-shot (12a, 12b): both sitters, the cups between them, the queen's throne behind */
  yard_bench: { pos: [0.66, 1.9, 6.0], look: [0.66, 1.27, -0.6], fov: 33 },
};
/** the camera's rectangle (m, in the throne plane): in `yard_rect` it covers 5-95 % of the width and 12-50 % of the
 *  height, the hall screen's box in `hall` (sets/qmasters.ts MATCH 2) */
export const RECT = { w: 0.9 * 0.8 * 2 * HALF_H * (9 / 16), h: 0.38 * 0.8 * 2 * HALF_H };

const potGeo = () => latheGeo("yd_pot", [[0, 0], [0.13, 0], [0.16, 0.04], [0.2, 0.22], [0.215, 0.27], [0.2, 0.28], [0.18, 0.27]], 16);
/** a clay pot with a plant in it */
const potted = (b: Batch, add: AddFn, x: number, z: number, s: number, seed: number, flower: string, leaf = "#5f7d3c") => {
  add(potGeo(), M.clay(), mtx(x, 0, z, seed, s));
  bush(b, x, z, 0.55 * s, seed, flower, leaf, 0.26 * s);
};
/** the overhead muslin: a cloth sagging between four rails, gentle wrinkles */
const muslinGeo = (x0: number, x1: number, z0: number, z1: number, y: number, sagM: number) => {
  const W = x1 - x0, D = z1 - z0;
  const g = new THREE.PlaneGeometry(W, D, 30, 24).rotateX(Math.PI / 2);
  const p = g.attributes.position as THREE.BufferAttribute;
  for (let i = 0; i < p.count; i++) {
    const x = p.getX(i), z = p.getZ(i), u = (2 * x) / W, w = (2 * z) / D;
    const bow = (1 - u * u) * (1 - w * w);
    p.setY(i, y - sagM * bow - 0.035 * bow * Math.sin(x * 3.3 + z * 1.4) * Math.cos(z * 2.1));
  }
  g.translate((x0 + x1) / 2, 0, (z0 + z1) / 2);
  g.computeVertexNormals();
  return g;
};

const build = (ctx: SetCtx): SetInstance => {
  void ctx;
  const root = new THREE.Group(); root.name = "yard";
  const b = new Batch(), add: AddFn = (g, m, x) => b.add(g, m, x);
  const soft = new Batch(), addSoft: AddFn = (g, m, x) => soft.add(g, m, x); // casts no shadow (the muslin, the sheet)
  const cane = (a: V3, c: V3, r: number) => bamboo(add, a, c, r, r * 0.85);

  // ---------------- the ground: bleached earth, a flagstone apron in front of the stage ----------------
  add(new THREE.PlaneGeometry(80, 80).rotateX(-Math.PI / 2).translate(0, 0, -20), M.earth());
  add(new THREE.PlaneGeometry(5.2, 2.9).rotateX(-Math.PI / 2).translate(-0.1, 0.004, 1.75), M.flags());
  for (const [x, z, s] of [[-0.9, 3.7, 0.5], [-0.2, 4.15, 0.45], [0.55, 4.6, 0.5], [2.3, 2.6, 0.55]] as V3[])
    rbox(add, M.plinth(), x - s / 2, x + s / 2, 0, 0.025, z - s * 0.35, z + s * 0.35, 0.01);

  // ---------------- the stage: a plank deck, a teak front beam, a cotton skirt, the dhurrie ----------------
  add(boxGeo(V(-2.8, 0, -2.2), V(2.6, PY - 0.004, 0.27), 2.4), M.deck());
  rbox(add, M.teakDeep(), -2.8, 2.6, PY - 0.08, PY, 0.27, 0.34, 0.012);
  add(clothGeo(5.4, PY - 0.1, 14, 0.025, { segX: 84, segY: 6, seed: 5 }), M.skirt(), mtx(-0.1, PY - 0.08, 0.36));
  add(new THREE.PlaneGeometry(3.1, 1.57).rotateX(-Math.PI / 2).translate(0, PY + 0.006, -0.665), M.carpet());

  // ---------------- the prop thrones (nothing of them stands in front of the seated cards' plane TZ) ----------------
  throne(add, MARKS.king[0], PY + 0.01, SEAT, TZ, PY + 1.82, YC.velvetK);
  throne(add, MARKS.queen[0], PY + 0.01, SEAT, TZ, PY + 1.82, YC.velvetQ);

  // ---------------- the barber's prop table (right of the queen, behind the barber's mark) ----------------
  {
    const tx = 1.8, tz = -0.8, top = PY + 0.7;
    rbox(add, M.teak(), tx - 0.24, tx + 0.24, top - 0.04, top, tz - 0.2, tz + 0.2, 0.012);
    for (const sx of [-1, 1]) for (const sz of [-1, 1]) add(rodGeo([tx + sx * 0.2, PY, tz + sz * 0.16], [tx + sx * 0.2, top - 0.04, tz + sz * 0.16], 0.022, 0.02, 8), M.teakDeep());
    rbox(add, M.teakDeep(), tx - 0.21, tx + 0.21, PY + 0.2, PY + 0.22, tz - 0.17, tz + 0.17, 0.006);
    add(latheGeo("yd_bowl", [[0, 0], [0.05, 0], [0.1, 0.03], [0.125, 0.07], [0.115, 0.075], [0.09, 0.045], [0, 0.03]], 18), M.brass(), mtx(tx - 0.09, top, tz - 0.02));
    rbox(add, M.cloth("#f2eee4"), tx + 0.02, tx + 0.2, top, top + 0.045, tz - 0.14, tz + 0.02, 0.015);
    rbox(add, M.teakDeep(), tx - 0.22, tx + 0.16, top, top + 0.012, tz + 0.1, tz + 0.145, 0.004);
    lota(add, tx + 0.14, top, tz + 0.1, 0.14);
  }

  // ---------------- the painted backdrop on its bamboo frame (ends sticking out, lashings, ties, guy ropes) ----------------
  const FZ = -1.9, FT = 4.07;
  add(clothGeo(3.9, FT - PY - 0.06, 7, 0.02, { segX: 48, segY: 12, seed: 3 }), M.backdrop(), mtx(0, FT - 0.02, FZ));
  for (const x of [-2.02, 2.02]) {
    cane([x, PY, FZ - 0.05], [x, 5.12, FZ - 0.05], 0.045);
    lashing(add, [x, FT + 0.04, FZ - 0.05], [0, 0, 1], 0.05, 5);
    lashing(add, [x, 5.02, FZ - 0.05], [0, 0, 1], 0.05, 4);
    add(ropeGeo(sag([x, 5.0, FZ - 0.05], [x * 1.3, 0.02, -4.3], 0.1, 14), 0.011), M.rope());
    add(rodGeo([x * 1.3, 0.16, -4.3], [x * 1.3, -0.05, -4.3], 0.03, 0.018, 6), M.wood());
  }
  cane([-2.32, FT + 0.04, FZ - 0.04], [2.32, FT + 0.04, FZ - 0.04], 0.034);
  cane([-2.16, PY + 0.07, FZ - 0.07], [2.16, PY + 0.07, FZ - 0.07], 0.03);
  for (let x = -1.8; x <= 1.81; x += 0.4) {
    lashing(add, [x, FT + 0.04, FZ - 0.04], [1, 0, 0], 0.038, 2, 0.02);
    add(rodGeo([x, FT + 0.01, FZ - 0.025], [x, FT - 0.035, FZ + 0.004], 0.007, 0.007, 5), M.rope());
  }
  // a ladder left leaning on the frame (left sliver)
  ladder(add, [-2.3, PY, -1.15], [-2.06, 3.7, -1.86]);

  // ---------------- the muslin overhead on bamboo poles (no shadow: the light under it stays soft) ----------------
  const MZ0 = -1.9, MZ1 = 1.25, MY = 5.02;
  for (const x of [-2.05, 2.05]) {
    cane([x, 0, 1.3], [x, 5.12, 1.3], 0.045);
    cane([x * 0.99, MY, 1.38], [x * 0.99, MY, FZ - 0.12], 0.032);
    lashing(add, [x, MY, 1.3], [0, 0, 1], 0.05, 4);
  }
  cane([-2.2, MY + 0.04, 1.3], [2.2, MY + 0.04, 1.3], 0.032);
  cane([-2.2, MY + 0.04, FZ - 0.05], [2.2, MY + 0.04, FZ - 0.05], 0.032);
  addSoft(muslinGeo(-2.0, 2.0, MZ0, MZ1, MY - 0.04, 0.22), M.muslin());

  // ---------------- the hero camera on its tripod (its crank arm on its own pivot, "yd_crank") ----------------
  const rig = new THREE.Group(); rig.name = "yd_camera"; rig.position.set(RIG.x, 0, RIG.z); rig.rotation.y = RIG.yaw; root.add(rig);
  const crank = new THREE.Group(); crank.name = "yd_crank"; crank.position.copy(CAM_LOCAL.hub); rig.add(crank);
  const cb = new Batch(), crb = new Batch();
  filmCamera((g, m, x) => cb.add(g, m, x), (g, m, x) => crb.add(g, m, x));
  cb.build(rig); crb.build(crank);

  // ---------------- the bench, right in front of the stage lip ----------------
  {
    const R = RISER, s = RISE / 2;
    add(boxGeo(V(R.x0, 0, R.z0), V(R.x1, RISE - 0.004, R.z1), 2.4), M.deck());
    rbox(add, M.teakDeep(), R.x0, R.x1, RISE - 0.06, RISE, R.z1 - 0.06, R.z1 + 0.01, 0.01);
    add(boxGeo(V(R.stepX0, 0, R.z1), V(R.stepX1, s - 0.004, R.stepZ1), 2.4), M.deck());
    rbox(add, M.teakDeep(), R.stepX0, R.stepX1, s - 0.05, s, R.stepZ1 - 0.05, R.stepZ1 + 0.01, 0.01);
    const { x0, x1, z0, z1, y } = BENCH;
    rbox(add, M.teak(), x0, x1, y - 0.05, y, z0, z1 - 0.01, 0.014);
    for (const x of [x0 + 0.1, x1 - 0.1]) rbox(add, M.teakDeep(), x - 0.025, x + 0.025, RISE, y - 0.05, z0 + 0.03, z1 - 0.05, 0.008);
    rbox(add, M.teakDeep(), x0 + 0.1, x1 - 0.1, RISE + 0.12, RISE + 0.17, (z0 + z1) / 2 - 0.02, (z0 + z1) / 2 + 0.02, 0.008);
  }

  // ---------------- the reflector sheet on its pole (right edge), angled toward the thrones ----------------
  {
    const [sx, , sz] = POINTS.sheet, yaw = 0.5, top = 2.57;
    const ax: V3 = [Math.cos(yaw), 0, -Math.sin(yaw)];
    const px = sx + 0.19, pz = sz;
    add(rodGeo([px, 0, pz], [px, 2.75, pz], 0.026, 0.02, 8), M.wood());
    add(latheGeo("yd_poleFoot", [[0, 0], [0.14, 0], [0.12, 0.08], [0.04, 0.12], [0, 0.12]], 12), M.teakDeep(), mtx(px, 0, pz));
    add(rodGeo([sx - 0.25 * ax[0], top, sz - 0.25 * ax[2]], [px + 0.02, top, pz], 0.012, 0.012, 6), M.wood());
    hang(addSoft, M.sheet(), [sx, top - 0.01, sz], 0.46, 1.3, yaw, 7, 3, 0.03);
  }

  // ---------------- ground dressing: water pot, garden corner, chest, rope coil, a bundle by the bench ----------------
  rbox(add, M.plinth(), -1.82, -1.38, 0, 0.32, 0.55, 0.95, 0.02);
  jar(add, -1.6, 0.32, 0.75, 0.42);
  lota(add, -1.27, 0, 1.0, 0.17);
  potted(b, add, 1.64, 0.78, 1.2, 2, "#c8324a");
  potted(b, add, 1.36, 1.24, 0.95, 5, "#e0a23a", "#6b8a3e");
  potted(b, add, 1.95, 1.62, 1.05, 9, "#d4566a");
  {
    const cx = -1.55, cz = 2.75;
    rbox(add, M.teak(), cx - 0.32, cx + 0.32, 0, 0.4, cz - 0.22, cz + 0.22, 0.02);
    rbox(add, M.teakDeep(), cx - 0.33, cx + 0.33, 0.33, 0.35, cz - 0.23, cz + 0.23, 0.005);
    for (const x of [cx - 0.32, cx + 0.32]) for (const z of [cz - 0.22, cz + 0.22]) rbox(add, M.brass(), x - 0.03, x + 0.03, 0.34, 0.41, z - 0.03, z + 0.03, 0.006);
  }
  ropeCoil(add, 0.35, 3.45, 0.17);
  lota(add, -0.6, 0, 0.98, 0.18);
  rbox(add, M.cloth("#a8513f"), -0.98, -0.74, 0, 0.15, 0.78, 1.04, 0.05);

  // ---------------- behind the set (the slivers beside the backdrop and the band above it) ----------------
  potted(b, add, -2.45, -3.5, 1.3, 13, "#c8324a");
  potted(b, add, -2.8, -5.6, 1.5, 17, "#e7d36a", "#577a38");
  bungalow(new Frame(b, -5.4, 0, -9, 0.12), 10.5);
  tree(b, "mango", 3.1, -6.0, 7.2, 4);
  // washing on a line (right sliver): a dhoti and a faded sari
  {
    const A: V3 = [1.6, 2.3, -3.2], Bp: V3 = [4.6, 2.3, -4.0], yaw = Math.atan2(0.8, 3.0);
    for (const p of [A, Bp]) add(rodGeo([p[0], 0, p[2]], [p[0], p[1] + 0.08, p[2]], 0.035, 0.03, 8), M.wood());
    add(ropeGeo(sag(A, Bp, 0.1, 14), 0.008), M.rope());
    const at = (t: number): V3 => [A[0] + (Bp[0] - A[0]) * t, A[1] - 0.1 * 4 * t * (1 - t), A[2] + (Bp[2] - A[2]) * t];
    hang(add, M.cloth("#ebe5d5"), at(0.25), 0.9, 1.1, yaw, 21, 4, 0.03);
    hang(add, M.cloth("#b98479"), at(0.62), 1.3, 1.5, yaw, 23, 5, 0.035);
  }
  rbox(add, M.lime(), 1.0, 12, 0, 2.4, -13.2, -12.95, 0.02);
  rbox(add, M.ridge(), 0.9, 12.1, 2.4, 2.52, -13.3, -12.85, 0.03);
  for (const [x, z, h, s] of [[0.8, -18, 10.5, 3], [1.9, -26, 12, 7], [-1.4, -15, 11, 11], [9, -12, 10, 5], [-12.5, -6.5, 11, 9], [6.5, -21, 11.5, 15]] as [number, number, number, number][])
    palm(b, x, z, h, s, ((s * 7) % 5) * 0.02 - 0.04);
  farHouse(new Frame(b, -1.5, 0, -22, 0.1), 7, 6, 7, "#e2dccd", "#a9654a");
  farHouse(new Frame(b, 5.5, 0, -27, -0.15), 8, 7, 8, "#dcd6c6", "#9e5f45");
  farHouse(new Frame(b, 7.5, 0, -17, -0.2), 7, 6, 6, "#e6e0d0", "#b06a4a");
  farHouse(new Frame(b, -9, 0, -31, 0.2), 9, 7, 9, "#d9d3c3", "#a5624a");
  clockTower(add, 0.6, -48, 19.5);

  b.build(root);
  soft.build(root, false);
  return {
    root,
    update: (fr: SetFrame) => {
      standIns(fr, MARKS, { bench1: 0.9, bench2: 0.9 });
      // STAGING-YARD-2: the crank turns while someone cranks (2, the show-off turn in 3, 13: scenes/yard_crank.ts)
      crank.rotation.x = crankAngle(fr.f);
    },
  };
};

export const SET: SetModule = { name: "yard", build, VIEWS, MARKS, POINTS, KENNEY: [], LIGHT: "yard_morning", T: 8 };
