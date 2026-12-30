// HALL: the cinema hall of Bombay 1913 (and the same stage at a school annual day today) (masters HALL and HALL-SCREEN;
// shots 14-15, 17-19). Owner SETS-HALL (round 3). Every VIEW / MARK / POINT name is the staging's contract (BRIEF §3).
// 1913: a plain barn-like variety hall (the Coronation, Girgaum): dark stained floorboards, bentwood cane chairs in the
//   dearer rows behind, plank benches in the cheap rows by the stage; a small stage with a painted-wood proscenium
//   (cream distemper, maroon and gilt), a maroon velvet pelmet with gold fringe and tassels; the WHITE CLOTH SCREEN hangs
//   in the opening on a roller and ROLLS UP like a blind in shot 18 (ROLL); behind it the scene painter's garden drop,
//   cut-out tree wings and a ground row; oil footlights with tin reflectors in a trough along the stage edge (their
//   flames are the staging's: scenes/hall_aud footlights()); the musicians' durrie. THE BEAM: a soft volumetric haze from
//   the booth behind the lens to the screen, with dust drifting in it (hall_beam.ts). No electric light, no writing.
// TODAY (hall_today): the same proscenium and pelmet; a blue gathered curtain, the children's gold cardboard palace,
//   a plain cloth banner (no words), paper bunting, tube lights on battens, two stage lamps on tripods, plastic chairs.
// FRAME (`hall`): the screen covers 12-50 % of the height and 90 % of the width (its box = the yard's camera rectangle:
// MATCH 2, sets/qmasters.ts); the front row of heads at 60-66 %; the musicians on the stage's front left. The shell
// (walls, ceiling) is out of both views' frames: plain plank planes so no sky can show.
import * as THREE from "three";
import "./queen_looks";
import { Batch, boxGeo, V, lam, SURF, quad } from "../build";
import { rep } from "../paint";
import { hh, atIn } from "../timing";
import { rbox, clothGeo, latheGeo, metal, glowMat, noInk } from "./setsa_kit";
import type { AddFn } from "./setsa_kit";
import { woodTex } from "./arch";
import { standIns } from "./standins";
import { pulledBack } from "./masters";
import { ProjectorBeam, beamMotes } from "./hall_beam";
import {
  gardenDropTex, wingTex, pelmetTex, PELMET, floorTex, caneTex, durrieTex, palaceTex, bannerTex, prosTex, stageFrontTex,
  groundRowTex, clothTex, caneChair, bench, monobloc, bunting, tassel, along,
} from "./hall_kit";
import type { SetModule, SetInstance, SetCtx, SetFrame, View, V3, GlowPoint } from "./types";

const CX = -0.1, CAM_Y = 1.66, CAM_Z = 2.6, SCREEN_Z = -5.0;
const HALL: View = { pos: [CX, CAM_Y, CAM_Z], look: [CX, CAM_Y, 0], fov: 40 };
const TAN = Math.tan((20 * Math.PI) / 180), D_SCREEN = CAM_Z - SCREEN_Z;
/** the cloth screen's size (m): 38 % of the frame height at its plane, 4:3 */
export const screenH = 0.76 * TAN * D_SCREEN;
export const screenW = (screenH * 4) / 3;
/** the stage: top, front and back edge */
export const STAGE = { y: 0.6, z0: -4.5, z1: -6.2, x0: -2.3, x1: 2.1 };
/** shot 18's roll-up of the cloth (story seconds): starts at t0, fully up after dur */
export const ROLL = { t0: atIn(17, "stage") - 2 / 30, dur: 0.9 }; // main: 2 f before "stage" (was 62.0, 10 f early)

const FRONT_Z = -2.77, BACK_Z = -3.7, BENCH = 0.47;
/** the seats (dx from CX). 1913: cane chairs in the row nearer the lens (under the staging's front-row backs at
 *  dx -0.08 / 0.47 / 0.95), one long bench in the row by the stage. Today: plastic chairs; the back row leaves the
 *  gaps at dx +-0.66 where the parents stand (scenes/hall.ts). Keep these in step with the staging's seat lists. */
export const CHAIRS_1913 = [-1.12, -0.6, -0.08, 0.47, 0.95];
export const CHAIRS_TODAY_FRONT = [-0.92, -0.5, 0.52, 0.92];
export const CHAIRS_TODAY_BACK = [-1.25, -0.24, 0.24, 1.25];
const CHAIR_Z = FRONT_Z - 0.03, BENCH_Z = BACK_Z - 0.08, BACKROW_TODAY_Z = BACK_Z - 0.22, SEAT_Y = BENCH - 0.02;

export const MARKS: Record<string, V3> = {
  // the front row of heads (aud0..4) and the second row between them (aud5..9), seated
  ...Object.fromEntries([-1.1, -0.55, 0, 0.55, 1.1].map((dx, i) => [`aud${i}`, [CX + dx, BENCH, FRONT_Z] as V3])),
  ...Object.fromEntries([-1.35, -0.8, -0.28, 0.27, 0.82].map((dx, i) => [`aud${i + 5}`, [CX + dx, BENCH, BACK_Z] as V3])),
  /** the musicians, cross-legged on the stage's front left (below the screen's lower left corner) */
  harmonium: [-1.05, STAGE.y, -4.75], tabla: [-0.55, STAGE.y, -4.75],
  /** shot 18: the stage heroine at stage centre, the two "ladies" (moved round 3 to where the staging puts them, in
   *  front of the right wing flat) */
  heroine: [CX, STAGE.y, -5.5], wing1: [CX + 0.85, STAGE.y, -5.9], wing2: [CX + 1.36, STAGE.y, -5.75],
  /** today (19): the three boys on the stage, the parents on the benches (the front row's places) */
  kidKing: [CX - 0.7, STAGE.y, -5.35], kidQueen: [CX + 0.05, STAGE.y, -5.3], kidGuard: [CX + 0.75, STAGE.y, -5.4],
  ...Object.fromEntries([-1.1, -0.55, 0, 0.55, 1.1, -0.28].map((dx, i) => [`parent${i}`, [CX + dx, BENCH, i < 5 ? FRONT_Z : BACK_Z] as V3])),
};
export const POINTS: Record<string, V3> = {
  /** the centre of the cloth screen (screenW x screenH) */
  screen: [CX, CAM_Y + screenH / 2, SCREEN_Z],
  /** the stage's centre (top) */
  stage: [CX, STAGE.y, -5.35],
  /** the middle of the footlight row */
  footlights: [CX, STAGE.y + 0.02, STAGE.z0 - 0.06],
};
export const VIEWS: Record<string, View> = {
  /** THE MASTER (14, 15, 17, 18, 19): the screen 12-50 %, heads 60-66 % */
  hall: HALL,
  /** the push target (15, 19): 1.25x closer with the screen's centre held in place */
  hall_screen: pulledBack(HALL, POINTS.screen, 0.8),
};

const roll = (fr: SetFrame) => (fr.light === "hall_today" ? 1 : Math.min(1, Math.max(0, (fr.t - ROLL.t0) / ROLL.dur)));
/** the projector's shutter flicker (16 fps), shared by the beam, its dust and the screen's spill */
const flick = (t: number) => 0.93 + 0.07 * hh(Math.floor(t * 16), 3);

// the proscenium opening and the pelmet across its top
const PX = 1.46, PZ = -4.8, TOP = CAM_Y + screenH, DROP_Z = -6.1;
const PEL = { top: 4.34, h: 0.44, z: -4.74, w: 4.2 };
/** the projector's lens in the booth behind the hall (behind both views' cameras, above them) */
const LENS: V3 = [CX, 4.3, 6.5];

const build = (_ctx: SetCtx): SetInstance => {
  const root = new THREE.Group(); root.name = "hall";
  const g1913 = new THREE.Group(), gT = new THREE.Group(); root.add(g1913, gT);
  const A = (b: Batch): AddFn => (g, m, mm) => b.add(g, m, mm);
  const M = (x: number, y: number, z: number) => new THREE.Matrix4().makeTranslation(x, y, z);

  // ---------------- materials ----------------
  const floorM = lam("hl_floorM", () => ({ map: floorTex("H", "#5e4232") }), SURF.wood);
  const stageM = lam("hl_stageM", () => ({ map: floorTex("S", "#8c6646") }), SURF.wood);
  const wallM = lam("hl_wallM", () => ({ map: woodTex("hlWall", "#4c3632", 1) }), SURF.wood);
  const prosPlain = lam("hl_prosPlain", () => ({ color: "#b49d74" }), SURF.paint);
  const prosPaint = lam("hl_prosPaint", () => ({ map: prosTex() }), SURF.paint);
  const gold = lam("hl_gold", () => ({ color: "#d6a84a" }), SURF.gold);
  const maroon = lam("hl_maroon", () => ({ color: "#5a1a22" }), SURF.paint);
  const pelM = lam("hl_pelM", () => ({ map: pelmetTex(), alphaTest: 0.5, side: THREE.DoubleSide }), SURF.velvet);
  const frontM = lam("hl_stageFrontM", () => ({ map: stageFrontTex() }), SURF.paint);
  const dropM = lam("hl_dropM", () => ({ map: gardenDropTex() }), SURF.cloth);
  const wingM = (s: number, k: number) => lam(`hl_wingM${s}_${k}`, () => ({ map: wingTex(s, k), alphaTest: 0.5, side: THREE.DoubleSide }), SURF.foliage);
  const rowM = lam("hl_groundRowM", () => ({ map: groundRowTex(), alphaTest: 0.5, side: THREE.DoubleSide }), SURF.foliage);
  const durrieM = lam("hl_durrieM", () => ({ map: durrieTex() }), SURF.cloth);
  const bent = lam("hl_bent", () => ({ color: "#4e2c1a" }), SURF.lacquer);
  const caneM = lam("hl_caneM", () => ({ map: caneTex(), side: THREE.DoubleSide }), SURF.wood);
  const benchM = lam("hl_benchM", () => ({ map: woodTex("hlBench", "#7c5836", 1) }), SURF.wood);
  const benchD = lam("hl_benchD", () => ({ color: "#3e2a1c" }), SURF.wood);
  const brass = metal("hl_brass", "#b8893a", { spec: "#ffe2a0", shin: 40 });
  const tin = metal("hl_tin", "#c9c5bb", { spec: "#ffffff", shin: 60 });
  const iron = metal("hl_iron", "#2e2c30", { spec: "#5a5a60", shin: 20 });
  const rollM = lam("hl_rollM", () => ({ color: "#e2ded2" }), SURF.cloth);
  const lathM = lam("hl_lath", () => ({ color: "#6a4a30" }), SURF.wood);
  const leather = lam("hl_chappal", () => ({ color: "#5a3420" }), SURF.wood);
  const paper = lam("hl_paperCone", () => ({ color: "#cdbf98", side: THREE.DoubleSide }), SURF.paint);
  const shell = lam("hl_shells", () => ({ color: "#9a6e44" }), SURF.wood);

  // ---------------- the shell (both looks; never casts: the low key light must reach in) ----------------
  const sb = new Batch(), sa = A(sb);
  sb.add(boxGeo(V(CX - 4, -0.06, -6.4), V(CX + 4, 0, 6.8), 1), floorM);
  for (const s of [-1, 1]) sb.add(boxGeo(V(CX + s * 4 - (s > 0 ? 0 : 0.1), 0, -6.4), V(CX + s * 4 + (s > 0 ? 0.1 : 0), 5.5, 6.8), 1), wallM);
  sb.add(boxGeo(V(CX - 4.1, 5.4, -6.4), V(CX + 4.1, 5.5, 6.8), 1, true), wallM);
  sb.add(boxGeo(V(CX - 4, 0, -6.5), V(CX + 4, 5.5, -6.35), 1), wallM);
  // the stage, its painted front board, the footlight trough's lip (maroon, a gilt edge)
  sb.add(boxGeo(V(STAGE.x0, 0, STAGE.z1), V(STAGE.x1, STAGE.y, STAGE.z0), 1), stageM);
  sb.add(quad(V(STAGE.x0, 0, STAGE.z0 + 0.003), V(STAGE.x1, 0, STAGE.z0 + 0.003), V(STAGE.x1, STAGE.y, STAGE.z0 + 0.003), V(STAGE.x0, STAGE.y, STAGE.z0 + 0.003)), frontM);
  rbox(sa, maroon, STAGE.x0 + 0.05, STAGE.x1 - 0.05, STAGE.y, STAGE.y + 0.055, STAGE.z0 - 0.04, STAGE.z0 + 0.002, 0.008);
  rbox(sa, gold, STAGE.x0 + 0.05, STAGE.x1 - 0.05, STAGE.y + 0.049, STAGE.y + 0.058, STAGE.z0 - 0.004, STAGE.z0 + 0.006, 0.003);
  // the proscenium wall, its header above the opening, the painted pilasters, a gilt bead round the opening
  for (const s of [-1, 1]) {
    const xi = CX + s * PX, xo = CX + s * 4;
    rbox(sa, prosPlain, Math.min(xi, xo), Math.max(xi, xo), STAGE.y, 5.45, PZ - 0.2, PZ, 0.01);
    const a = CX + s * 2.6, w0 = Math.min(a, xi), w1 = Math.max(a, xi), z = PZ + 0.004;
    sb.add(s < 0 ? quad(V(w0, STAGE.y, z), V(w1, STAGE.y, z), V(w1, 5.45, z), V(w0, 5.45, z))
      : quad(V(w0, STAGE.y, z), V(w1, STAGE.y, z), V(w1, 5.45, z), V(w0, 5.45, z), 0, 1, 1, 0), prosPaint);
    sb.add(new THREE.CylinderGeometry(0.032, 0.032, 4.3 - STAGE.y, 10), gold, M(xi - s * 0.012, (4.3 + STAGE.y) / 2, PZ + 0.012));
    // the reveal: maroon
    sb.add(s < 0 ? quad(V(xi, STAGE.y, PZ), V(xi, STAGE.y, PZ - 0.2), V(xi, 4.3, PZ - 0.2), V(xi, 4.3, PZ))
      : quad(V(xi, STAGE.y, PZ - 0.2), V(xi, STAGE.y, PZ), V(xi, 4.3, PZ), V(xi, 4.3, PZ - 0.2)), maroon);
  }
  rbox(sa, prosPlain, CX - PX - 0.02, CX + PX + 0.02, 4.3, 5.45, PZ - 0.2, PZ, 0.01);
  // the pelmet on its board, a gold tassel at every joint between the swags
  rbox(sa, maroon, CX - PEL.w / 2 - 0.02, CX + PEL.w / 2 + 0.02, 4.06, PEL.top + 0.04, PEL.z - 0.07, PEL.z - 0.012, 0.01);
  sb.add(clothGeo(PEL.w, PEL.h, PELMET.n, 0.012, { hem: 0, segX: PELMET.n * 8, segY: 4 }), pelM, M(CX, PEL.top, PEL.z));
  rbox(sa, gold, CX - PEL.w / 2 - 0.02, CX + PEL.w / 2 + 0.02, PEL.top - 0.005, PEL.top + 0.03, PEL.z - 0.012, PEL.z + 0.012, 0.01);
  const jy = PEL.top - PEL.h * PELMET.joint + 0.008;
  for (let i = 1; i < PELMET.n; i++) tassel(sa, gold, CX - PEL.w / 2 + (i * PEL.w) / PELMET.n, jy, PEL.z + 0.02, 0.17);
  sb.build(root, false);

  // ---------------- 1913 ----------------
  const b1 = new Batch(), a1 = A(b1), c1 = new Batch(), k1 = A(c1);
  // the garden drop, the cut-out tree wings (left: near and far; right: far, behind the ladies), the ground row
  b1.add(clothGeo(4.2, 3.8, 5, 0.02, { hem: 0, segX: 40, segY: 6, seed: 1 }), dropM, M(CX, 4.4, DROP_Z));
  const wing = (x0: number, x1: number, z: number, m: THREE.Material) => b1.add(quad(V(x0, STAGE.y, z), V(x1, STAGE.y, z), V(x1, 4.3, z), V(x0, 4.3, z)), m);
  wing(CX - 2.4, CX - 1.1, -5.5, wingM(-1, 0));
  wing(CX - 2.3, CX - 0.95, -5.98, wingM(-1, 1));
  wing(CX + 0.95, CX + 2.3, -5.98, wingM(1, 0));
  b1.add(quad(V(CX - 1.9, STAGE.y, -6.03), V(CX + 1.9, STAGE.y, -6.03), V(CX + 1.9, STAGE.y + 0.6, -6.03), V(CX - 1.9, STAGE.y + 0.6, -6.03)), rowM);
  // the musicians' striped durrie
  b1.add(quad(V(-1.62, STAGE.y + 0.003, -4.58), V(-0.42, STAGE.y + 0.003, -4.58), V(-0.42, STAGE.y + 0.003, -5.05), V(-1.62, STAGE.y + 0.003, -5.05)), durrieM);
  // the oil footlights: a brass font and burner behind the trough's lip, a tin reflector behind each flame
  const font = latheGeo("hl_font", [[0, 0], [0.04, 0], [0.046, 0.018], [0.04, 0.038], [0.02, 0.048], [0.013, 0.052]], 12);
  for (let i = 0; i < 9; i++) {
    const x = CX - 1.6 + i * 0.4, z = -4.58;
    c1.add(font, brass, M(x, STAGE.y, z));
    c1.add(new THREE.CylinderGeometry(0.011, 0.014, 0.014, 8), brass, M(x, STAGE.y + 0.058, z));
    c1.add(new THREE.CircleGeometry(0.062, 18), tin, M(x, 0.715, z - 0.045));
    c1.add(new THREE.TorusGeometry(0.062, 0.006, 5, 18), tin, M(x, 0.715, z - 0.045));
    rbox(k1, tin, x - 0.006, x + 0.006, STAGE.y, 0.66, z - 0.052, z - 0.042, 0.002);
  }
  // the seats: bentwood cane chairs (row nearer the lens), a long plank bench (row by the stage)
  CHAIRS_1913.forEach((dx, i) => caneChair(k1, { wood: bent, cane: caneM }, CX + dx, CHAIR_Z, SEAT_Y, (hh(i, 7) - 0.5) * 0.12));
  bench(k1, benchM, benchD, CX - 2.4, CX + 2.2, BENCH_Z, SEAT_Y);
  // the steps up to the stage (front right), the boy's chappals under his chair, a peanut-seller's paper cone and shells
  rbox(k1, benchM, CX + 1.05, CX + 1.55, 0, 0.2, -4.5, -4.18, 0.01, { tile: 1 });
  rbox(k1, benchM, CX + 1.05, CX + 1.55, 0.2, 0.4, -4.5, -4.34, 0.01, { tile: 1 });
  for (const [dx, dz, yaw] of [[0.41, -2.45, 0.3], [0.53, -2.42, -0.2]] as V3[])
    rbox(k1, leather, -0.045, 0.045, 0, 0.018, -0.12, 0.12, 0.012, { m: new THREE.Matrix4().makeRotationY(yaw).setPosition(CX + dx, 0, dz) });
  c1.add(new THREE.ConeGeometry(0.05, 0.16, 10, 1, true).rotateZ(1.45), paper, M(CX - 0.34, 0.045, -2.32));
  for (let i = 0; i < 9; i++) c1.add(new THREE.SphereGeometry(0.012, 6, 4).scale(1.6, 0.8, 1), shell, M(CX - 0.45 + 0.3 * hh(i, 21), 0.008, -2.2 - 0.25 * hh(i, 22)));
  b1.build(g1913, false); c1.build(g1913, true);

  // the roller (it fattens as the cloth winds on), its iron brackets, the cloth (unlit: it is the hall's light) and its
  // weighted bottom lath
  const scr = new THREE.Group(); g1913.add(scr);
  const sbk = new Batch();
  for (const s of [-1, 1]) {
    const x = CX + s * (screenW / 2 + 0.07);
    rbox(A(sbk), iron, x - 0.015, x + 0.015, TOP - 0.02, PEL.top - 0.05, SCREEN_Z - 0.08, SCREEN_Z - 0.04, 0.005);
    sbk.add(new THREE.CylinderGeometry(0.035, 0.035, 0.04, 12).rotateZ(Math.PI / 2), lathM, M(x - s * 0.02, TOP, SCREEN_Z - 0.02));
  }
  sbk.build(scr, false);
  const rollMesh = new THREE.Mesh(new THREE.CylinderGeometry(1, 1, screenW + 0.06, 24).rotateZ(Math.PI / 2), rollM);
  rollMesh.receiveShadow = true; scr.add(rollMesh);
  const clothMap = rep(clothTex(), 1, 1);
  const cloth = new THREE.Mesh(new THREE.PlaneGeometry(screenW, screenH), new THREE.MeshBasicMaterial({ color: "#fbfaf6", map: clothMap, toneMapped: false }));
  cloth.position.set(CX, CAM_Y + screenH / 2, SCREEN_Z + 0.06); scr.add(cloth);
  const lathG = new Batch();
  rbox(A(lathG), lathM, -screenW / 2 - 0.03, screenW / 2 + 0.03, -0.035, 0, -0.014, 0.014, 0.008);
  const lath = new THREE.Group(); lathG.build(lath, false); scr.add(lath);

  // the beam from the booth, dust in it
  const beam = new ProjectorBeam(LENS, POINTS.screen, screenW, screenH, { col: [0.8, 0.86, 1.0], k: 0.04 });
  g1913.add(beam.mesh);

  // ---------------- today ----------------
  const bT = new Batch(), aT = A(bT), cT = new Batch(), kT = A(cT), gl = new Batch();
  const blue = lam("hl_curtainBlue", () => ({ color: "#283a82" }), SURF.velvet);
  const palaceM = lam("hl_palaceM", () => ({ map: palaceTex(), alphaTest: 0.5, side: THREE.DoubleSide }), { rough: 0.5, spec: 0.06 });
  const bannerM = lam("hl_bannerM", () => ({ map: bannerTex(), side: THREE.DoubleSide }), SURF.cloth);
  const cord = lam("hl_cord", () => ({ color: "#3a3030" }), SURF.cloth);
  const flags = ["#e8483c", "#f2b628", "#2f8fd6", "#3fae5a", "#e86aa8"].map((c, i) => lam(`hl_flag${i}`, () => ({ color: c, side: THREE.DoubleSide }), SURF.paint));
  const plasticW = lam("hl_plasticW", () => ({ color: "#e9e8e2" }), { rough: 0.4, spec: 0.05 });
  const plasticR = lam("hl_plasticR", () => ({ color: "#8c2834" }), { rough: 0.4, spec: 0.05 });
  const batten = lam("hl_batten", () => ({ color: "#d8d8d2" }), SURF.paint);
  const lampM = metal("hl_lampHead", "#1e1e22", { spec: "#8a8a90", shin: 30 });
  const pot = lam("hl_pot", () => ({ color: "#a8563a" }), SURF.plaster);
  const leaf = lam("hl_leaf", () => ({ color: "#3f6a38" }), SURF.foliage);
  const bottle = lam("hl_bottle", () => ({ color: "#86b8de" }), { rough: 0.2, spec: 0.1 });
  // the blue curtain, the palace, the banner on two cords
  bT.add(clothGeo(4.3, 3.9, 16, 0.07, { gather: 0.04, seed: 2 }), blue, M(CX, 4.5, -6.18));
  bT.add(quad(V(CX - 1.3, STAGE.y, -6.0), V(CX + 1.3, STAGE.y, -6.0), V(CX + 1.3, 3.1, -6.0), V(CX - 1.3, 3.1, -6.0)), palaceM);
  bT.add(quad(V(CX - 1.0, 3.2, -6.06), V(CX + 1.0, 3.2, -6.06), V(CX + 1.0, 3.85, -6.06), V(CX - 1.0, 3.85, -6.06)), bannerM);
  for (const s of [-1, 1]) along(aT, cord, V(CX + s * 0.97, 3.84, -6.07), V(CX + s * 1.12, 4.45, -6.1), 0.006);
  // paper bunting: two swags in front of the pelmet, two strings across the hall
  bunting(aT, flags, cord, [CX - 1.7, 3.98, -4.7], [CX, 3.98, -4.7], 0.2, 11, 0);
  bunting(aT, flags, cord, [CX, 3.98, -4.7], [CX + 1.7, 3.98, -4.7], 0.2, 11, 2);
  bunting(aT, flags, cord, [CX - 2.4, 3.8, -3.8], [CX + 2.4, 3.8, -3.8], 0.22, 26, 1, 0.15);
  bunting(aT, flags, cord, [CX - 2.4, 3.74, -2.8], [CX + 2.4, 3.74, -2.8], 0.26, 26, 3, 0.15);
  // tube lights on battens hung from the ceiling
  for (const s of [-1, 1]) {
    const x = CX + s * 0.8;
    rbox(aT, batten, x - 0.62, x + 0.62, 3.8, 3.84, -3.45, -3.35, 0.01);
    for (const e of [-0.55, 0.55]) along(aT, cord, V(x + e, 3.84, -3.4), V(x + e, 5.4, -3.4), 0.006);
    gl.add(new THREE.CylinderGeometry(0.017, 0.017, 1.12, 10).rotateZ(Math.PI / 2), glowMat("hl_tube", [2.3, 2.42, 2.55]), M(x, 3.775, -3.38));
  }
  // two stage lamps on tripods on the hall floor, aimed up at the stage; their cables along the floor
  for (const s of [-1, 1]) {
    const x = CX + s * 1.28, z = -4.12, hy = 1.9;
    for (let i = 0; i < 3; i++) { const a = s * 0.6 + (i * Math.PI * 2) / 3; along(kT, lampM, V(x + 0.3 * Math.cos(a), 0, z + 0.3 * Math.sin(a)), V(x, 1.05, z), 0.012); }
    along(kT, lampM, V(x, 1.0, z), V(x, hy - 0.12, z), 0.016);
    const aim = V(CX - s * 0.2, 1.4, -5.4).sub(V(x, hy, z)).normalize();
    const q = new THREE.Quaternion().setFromUnitVectors(V(0, 1, 0), aim);
    const head = new THREE.Matrix4().compose(V(x, hy, z), q, V(1, 1, 1));
    cT.add(new THREE.CylinderGeometry(0.11, 0.09, 0.3, 16), lampM, head);
    cT.add(new THREE.CylinderGeometry(0.125, 0.125, 0.03, 16).translate(0, 0.15, 0), lampM, head);
    rbox(kT, lampM, -0.13, 0.13, -0.02, 0.02, -0.015, 0.015, 0.006, { m: new THREE.Matrix4().makeTranslation(x, hy - 0.12, z) });
    gl.add(new THREE.CircleGeometry(0.095, 16).rotateX(-Math.PI / 2).translate(0, 0.152, 0), glowMat("hl_lampLens", [2.4, 2.1, 1.6]), head);
    const cab = [V(x, 0.01, z), V(x + s * 0.3, 0.01, z + 0.4), V(x + s * 0.4, 0.01, z + 1.4), V(x + s * 1.2, 0.01, z + 2.2)];
    cT.add(new THREE.TubeGeometry(new THREE.CatmullRomCurve3(cab), 24, 0.008, 4), cord);
  }
  // potted plants at the stage's front corners
  const potG = latheGeo("hl_potT", [[0, 0], [0.11, 0], [0.13, 0.04], [0.15, 0.26], [0.17, 0.28], [0.16, 0.3]], 14);
  for (const s of [-1, 1]) {
    const x = CX + s * 1.36, z = -4.72;
    cT.add(potG, pot, M(x, STAGE.y, z));
    for (let i = 0; i < 7; i++) {
      const a = i * 2.4 + s, rr = 0.07 + 0.06 * hh(i, 31 + s);
      cT.add(new THREE.IcosahedronGeometry(0.1 + 0.05 * hh(i, 33), 1), leaf, M(x + rr * Math.cos(a), STAGE.y + 0.42 + 0.22 * hh(i, 34 + s), z + rr * Math.sin(a)));
    }
  }
  // plastic chairs (one or two maroon), a water bottle under one
  CHAIRS_TODAY_FRONT.forEach((dx, i) => monobloc(kT, i === 2 ? plasticR : plasticW, CX + dx, CHAIR_Z, SEAT_Y - 0.01));
  CHAIRS_TODAY_BACK.forEach((dx, i) => monobloc(kT, i === 0 ? plasticR : plasticW, CX + dx, BACKROW_TODAY_Z, SEAT_Y - 0.01));
  cT.add(latheGeo("hl_bottle", [[0, 0], [0.032, 0], [0.034, 0.16], [0.016, 0.2], [0.012, 0.23]], 10).clone().rotateZ(Math.PI / 2), bottle, M(CX + 0.66, 0.034, -2.62));
  bT.build(gT, false); cT.build(gT, true);
  const glowG = new THREE.Group(); gl.build(glowG, false); gT.add(noInk(glowG));

  const mote = { n: 70, seed: 11, size: 0.012, w0: 0.6, w1: 0.97 };
  return {
    root,
    update: (fr: SetFrame) => {
      const r = roll(fr), now = fr.light === "hall_today";
      g1913.visible = !now; gT.visible = now;
      // the cloth rolls up from its foot: what still hangs is its lower part (v 0 .. 1 - r)
      const hang = Math.max(0.001, 1 - r), rad = 0.05 + 0.03 * r;
      cloth.visible = r < 0.999;
      cloth.scale.y = hang; cloth.position.y = TOP - (screenH * hang) / 2;
      clothMap.repeat.set(1, hang); clothMap.offset.set(0, 0);
      lath.position.set(CX, TOP - screenH * hang, SCREEN_Z + 0.06);
      rollMesh.scale.set(1, rad, rad); rollMesh.position.set(CX, TOP, SCREEN_Z + 0.06 - rad);
      // the beam and its dust (gone once the cloth is up: the projector stops for the stage show)
      const gain = now ? 0 : (1 - r) * flick(fr.t);
      beam.update(fr.cam.position, fr.t, gain);
      beamMotes(fr.out, beam, fr.t, { ...mote, gain: 0.5 * gain });
      standIns(fr, MARKS, { harmonium: 0.8, tabla: 0.8 });
    },
    glows: (fr: SetFrame): GlowPoint[] => {
      if (fr.light === "hall_today") return [
        { p: [CX - 1.28, 1.9, -4.3], col: [1.2, 1.1, 0.96], r: 3.5 }, { p: [CX + 1.28, 1.9, -4.3], col: [1.2, 1.1, 0.96], r: 3.5 },
        { p: [CX - 0.8, 3.7, -3.4], col: [0.54, 0.57, 0.6], r: 3 }, { p: [CX + 0.8, 3.7, -3.4], col: [0.54, 0.57, 0.6], r: 3 },
      ];
      // the screen's cool spill on the stage edge, the front rows and the proscenium; a little scatter from the beam
      const k = (1 - roll(fr)) * flick(fr.t);
      if (k <= 0.001) return [];
      return [
        { p: [CX - 0.7, 2.4, -4.3], col: [0.55 * k, 0.6 * k, 0.75 * k], r: 3 }, { p: [CX + 0.7, 2.4, -4.3], col: [0.55 * k, 0.6 * k, 0.75 * k], r: 3 },
        { p: [CX, 2.6, -1.5], col: [0.18 * k, 0.2 * k, 0.26 * k], r: 2.5 },
      ];
    },
  };
};

export const SET: SetModule = { name: "hall", build, VIEWS, MARKS, POINTS, KENNEY: [], LIGHT: "hall_dark", CARD_SHADOWS: false, SKY: "own", T: 46 };
