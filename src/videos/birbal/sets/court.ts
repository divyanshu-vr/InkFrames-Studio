// COURT: the emperor's audience hall (master COURT; morning, noon, sunset). Owner SETS-COURT.
// An audience hall of Akbar's palace, c. 1580, in red sandstone (VISUAL_REFS §2b; sets/court_kit.ts, court_dress.ts):
// post and lintel, SQUARE pillars with STACKED brackets, flat beams and a flat stone roof, jali screens of hexagons and
// six-point stars, carved bands. It copies no real building. No lacquer, no mint corner, no chest, no writing, no
// hookah, no chair, no crown, no white marble, no rows of cusped arches, nothing shrine-like.
//
// Axes (m, +y up, floor y = 0): the lens of the master looks along -z, so +x is SCREEN RIGHT. The back wall is at
// z = -11.8. Along it runs a RAISED DALAN (a pillared verandah one step up, 0.35 m, front face at z = -9.35) with the
// colonnade on its front edge (z = -9.6). The throne-couch stands on the hall floor in front of the colonnade's middle
// bay (the emperor sits at [0, 0.42, -8.25]). The hall is CLOSED (roof and four walls): the only sunlight inside is
// what comes through the three openings below.
//
// THE COURT MASTER (VISUAL_PLAN §3): Birbal's floor cushion LARGE in the foreground at the left (about 40 % of the
// frame wide, its top near 57 % of the height), empty and still dented, at the foot of the throne, in the light; the
// emperor behind it at the right, cross-legged on a low throne-couch; the courtiers STAND between them, in two ranks on
// the dalan (the paintings stack the court in rows; on the step every face clears the one in front); the messenger
// kneels just left of the cushion, clear of the emperor; two low trays of glowing coals; a carpet in indigo and
// crimson, a brass tray at its near corner.
//
// THE CLOCK: one shaft of sunlight crosses the cushion in all three light states (sets/court_looks.ts COURT_SUN):
//   court_morning  through the JALI in the back wall (upper left of the frame): a cool diagonal shaft of soft rays down
//                  onto the cushion, dust motes drifting in it; the sunlit pool covers the cushion
//   court_noon     through a ROOF LIGHT above and behind the cushion (never in frame): nearly white, steep, short
//   court_sunset   through a low window in the east wall (screen right, off frame): warm, long and low; the streak
//                  crosses the hall from the right edge over the cushion to the left edge, above the captions; the
//                  tall candles are lit
// The real sun shines through the real openings (shadow map + the engine's volumetric light); a court_light JaliBeam
// per opening adds the visible shaft. The character cards stay OUT of the sun's shadow map (SET.CARD_SHADOWS false,
// world.ts), so a shaft may cross the standing court without printing their silhouettes on the cushion; the visible
// beams thin out through the face band, so no face is veiled.
import * as THREE from "three";
import { Batch, V, lam, quad, SURF } from "../build";
import { NOINK } from "../ink";
import { fire } from "../fxin";
import { hh } from "../timing";
import { flagstones } from "./pal_kit";
import { rbox } from "./setsa_kit";
import type { AddFn } from "./setsa_kit";
import type { Pen } from "../toon";
import { standIns } from "./standins";
import {
  COURT_COL, THRONE, courtMats, sandPillar, sandBeam, bandX, wallQuad, throneCouch, cushionProp, brazierTray, coalHeap, candleStand, courtJaliTex,
} from "./court_kit";
import { carpet, jaliPanel, brassTraySet, JALI_A } from "./court_dress";
import { JaliBeam, motes } from "./court_light";
import { COURT_SUN } from "./court_looks";
import type { SetModule, SetInstance, SetCtx, SetFrame, V3, View, GlowPoint } from "./types";

// ---------------- layout ----------------
const ZB = -11.8, WALL_T = 0.3;              // the back wall's inner face
const XL = -4.9, XR = 4.7, ZS = 3.0;         // inner faces of the west (screen left), east and south walls
const CEIL = 4.0, ROOF_T = 0.3;              // the flat stone roof (underside at CEIL)
const DALAN = { y: 0.5, z: -9.35 };          // the raised verandah along the back wall (two steps): its top and front face
/** the colonnade on the dalan's front edge: ONE WIDE BAY frames the court and the throne (its pillars stand just off
 *  the frame's left edge and behind the canopy's right pole; the stacked brackets reach in over the court) */
const COL_Z = -9.6, COL_X = [-3.2, 1.0, 4.0];
const CAP = 2.72, BEAM0 = 3.28, BEAM1 = 3.62; // capital top, the colonnade beam's underside and top
const TH: V3 = [0, 0, -8.3];                 // the throne-couch (centre of its platform, floor)
const CUSH = { x: -1.02, z: -6.25, a: 0.94, b: 0.78, H: 0.28, top: 0.19 };
const RUGX = { x0: -2.15, x1: 1.75, z0: -9.3, z1: -3.05 };

// ---------------- the contract ----------------
/** props and FX spots: cushion = the centre of the cushion's top; shaft = where the light shaft lands (the cushion);
 *  brazier1 = the tray of coals by the courtiers, brazier2 = the one at the foot of the throne (both: the top of the
 *  glowing heap); candles = the foot of the nearer tall candle stand (present and lit at sunset only) */
export const POINTS: Record<string, V3> = {
  cushion: [CUSH.x, CUSH.top, CUSH.z],
  shaft: [CUSH.x, CUSH.top, CUSH.z],
  brazier1: [-1.9, 0.22, -7.45], brazier2: [-0.1, 0.22, -7.2],
  candles: [-0.77, 0, -7.28],
};
/** where the cast stands (feet). The emperor SITS cross-legged on the throne-couch; everyone else STANDS. */
export const MARKS: Record<string, V3> = {
  emperor: [0, THRONE.SEAT, -8.25],
  /** the court stands between the cushion and the throne on screen, stacked in depth so every face clears the ones in
   *  front: the rivals 2 and 3 on the hall floor at the foot of the dalan steps (3, the tiny one, beside the platform),
   *  1 (the tall one) up on the DALAN behind them with 4-6 (y = DALAN.y). Nobody stands nearer the lens than the
   *  messenger, nobody in front of the platform, nobody behind the emperor's head. (Placed with a screen-space
   *  face-visibility search, then checked on film frames: 6 faces in shot 7, 5-6 with the messenger in 8-9b.) */
  courtier1: [-0.41, DALAN.y, -10.73], courtier2: [-1.45, 0, -8.95], courtier3: [-1.05, 0, -9.0],
  courtier4: [-1.08, DALAN.y, -11.18], courtier5: [-2.02, DALAN.y, -11.38], courtier6: [-2.46, DALAN.y, -11.12],
  /** the messenger KNEELS ON ONE KNEE just left of the cushion, behind its left half (main's decision: he salutes,
   *  then drops to a knee to catch his breath), so the emperor stays visible above him and to the right. He is
   *  already here after each time dissolve. */
  messenger: [-1.46, 0, -7.0],
  guard1: [2.1, 0, -9.0], guard2: [-3.4, DALAN.y, -11.0], guard3: [3.2, 0, -5.5], guard4: [-3.4, 0, -5.2],
};
/** the master looks straight along -z (heading 0), so the camera-relative suns of COURT_SUN are fixed in the hall.
 *  court_push keeps the SAME heading (pos.x = look.x): a different heading would turn the sun and move the shaft. */
export const VIEWS: Record<string, View> = {
  default: { pos: [-0.72, 1.15, -0.5], look: [-0.72, 0.205, -8.19], fov: 40 },
  /** THE COURT MASTER (7-9b): held, with a slow push. The lens stands at 1.15 m and looks 7 degrees down, so the top
   *  of the cushion (its hollow) shows and the brackets and the jali stay in the frame. */
  court: { pos: [-0.72, 1.15, -0.5], look: [-0.72, 0.205, -8.19], fov: 40 },
  /** shot 10's push end (about 1.3x tighter than the master): the courtiers' ranks and the emperor rising */
  court_push: { pos: [-0.72, 1.2, -2.2], look: [-0.72, 0.86, -8.2], fov: 40 },
};

// ---------------- the three suns and their openings ----------------
/** the world direction TOWARD the sun of a light state (world.ts shotSun with the master's heading [0, -1]) */
export const courtSun = (light: string): V3 => {
  const s = COURT_SUN[light] ?? COURT_SUN.court_morning, az = (s.az * Math.PI) / 180, el = (s.el * Math.PI) / 180;
  return [Math.sin(az) * Math.cos(el), Math.sin(el), -Math.cos(az) * Math.cos(el)];
};
/** the point at parameter t along the morning / noon / sunset sun from the cushion's top */
const along = (s: V3, t: number): V3 => [CUSH.x + s[0] * t, CUSH.top + s[1] * t, CUSH.z + s[2] * t];
/** MORNING: the jali in the back wall, centred where the morning sun drawn back from the cushion meets the wall */
const SM = courtSun("court_morning"), JW = 0.96, JH = 0.8;
/** the jali is centred on the ray that lands on the cushion: the sunlit pool covers the cushion and spills a little
 *  onto the carpet in front of it (it ends above the captions). (Lowering the jali under that ray lost the sun on the
 *  cushion: keep it centred.) */
const JC = along(SM, (ZB - WALL_T / 2 - CUSH.z) / SM[2]);
/** the jali screen [x0, x1, y0, y1] (back wall, in frame at the upper left) */
const JALI_RECT: [number, number, number, number] = [JC[0] - JW / 2, JC[0] + JW / 2, JC[1] - JH / 2, JC[1] + JH / 2];
/** NOON: a roof light (mid-slab), never in frame */
const SN = courtSun("court_noon"), ROOFL = { c: along(SN, (CEIL + ROOF_T / 2 - CUSH.top) / SN[1]), hw: 0.42, hd: 0.36 };
/** SUNSET: a low window in the east wall (screen right, off frame, a little behind the cushion's line), centred on the
 *  ray that lands on the cushion's back half. The low sun lays one long warm streak ACROSS the hall, nearly level on
 *  screen: in from the right edge, over the cushion, out at the left, above the caption band */
const SS = courtSun("court_sunset"), SAIM: V3 = [CUSH.x, CUSH.top, CUSH.z - 0.25];
const EWC: V3 = ((t: number): V3 => [SAIM[0] + SS[0] * t, SAIM[1] + SS[1] * t, SAIM[2] + SS[2] * t])((XR + WALL_T / 2 - SAIM[0]) / SS[0]);
const EASTW = { z0: EWC[2] - 0.3, z1: EWC[2] + 0.3, y0: EWC[1] - 0.55, y1: EWC[1] + 0.75 };
/** the light behind the jali per light (unlit, HDR): the bright air of the hour (the morning sun is right behind it) */
const JALI_GLOW: Record<string, V3> = { court_morning: [3.2, 3.4, 3.7], court_noon: [2.3, 2.3, 2.2], court_sunset: [1.6, 0.85, 0.42] };
/** per light: the visible beam's colour (linear, HDR) and strength; the coals; the bounce off the sunlit patch */
/** (phase B2: the user found the light "a bit too harsh, a bit too direct": the beams are haze lit by the sun, not
 *  shafts; the sunlit patches lift the hall as bounce) */
const STATE: Record<string, { col: V3; k: number; coals: number; motes: number; bounce: V3 }> = {
  court_morning: { col: [0.86, 0.92, 1.05], k: 0.34, coals: 1, motes: 0.55, bounce: [0.34, 0.36, 0.4] },
  court_noon: { col: [1.08, 1.06, 1.0], k: 0.15, coals: 0.55, motes: 0.35, bounce: [0.4, 0.38, 0.35] },
  court_sunset: { col: [1.25, 0.82, 0.45], k: 0.42, coals: 1.05, motes: 0, bounce: [0.42, 0.3, 0.17] },
};
/** the face band (world y) the visible beams thin out through: under the lowest face, over the highest turban */
const BAND: [number, number, number, number] = [1.05, 1.4, 2.55, 2.85];
/** the tall candles carried in at sunset: a pair of stands at the foot of the throne, one each side of the emperor
 *  (the left one is POINTS.candles). They stand in front of the platform, clear of the sunset shaft, and they are TALL
 *  (the wick at 1.52 m): the flames burn at the height of the seated emperor's turban, well clear of his face. The left one stands
 *  on the sight line of the canopy's front pole, so its stem hides in the pole and its flame sits in the gap between
 *  the tiny courtier's turban and the tall one's face. */
const CANDLES: { p: V3; h: number }[] = [{ p: [-0.77, 0, -7.28], h: 1.52 }, { p: [0.43, 0, -7.28], h: 1.52 }];
/** the brass tray set at the carpet's near right corner (the lower right of the frame, below the caption) */
const TRAY: V3 = [-0.1, 0, -3.3];
const drawCoalGlow = (p: Pen) => {
  const g = p.g, gr = g.createRadialGradient(64, 70, 2, 64, 70, 62);
  gr.addColorStop(0, "rgba(255,170,70,0.9)"); gr.addColorStop(0.35, "rgba(255,110,30,0.4)"); gr.addColorStop(1, "rgba(255,80,10,0)");
  g.fillStyle = gr; g.fillRect(0, 0, 128, 128);
};

const build = (_ctx: SetCtx): SetInstance => {
  const root = new THREE.Group(), b = new Batch(), jb = new Batch(), M = courtMats(), C = COURT_COL;
  const add: AddFn = (g, m, mm) => b.add(g, m, mm);
  const jaliAdd: AddFn = (g, m, mm) => jb.add(g, m, mm);
  const up = (dy: number): AddFn => (g, m, mm) => b.add(g, m, mm ? new THREE.Matrix4().makeTranslation(0, dy, 0).multiply(mm) : new THREE.Matrix4().makeTranslation(0, dy, 0));
  const box = (mat: THREE.Material, x0: number, x1: number, y0: number, y1: number, z0: number, z1: number) => { if (x1 - x0 > 0.005 && y1 - y0 > 0.005 && z1 - z0 > 0.005) rbox(add, mat, x0, x1, y0, y1, z0, z1, 0.004, { tile: 2.4 }); };
  const TOP = CEIL + ROOF_T;

  // ===== floor, the dalan, the carpet =====
  const floorM = lam("ct_floorM", () => ({ map: flagstones("ctFloor2", [C.floor, "#8e5a48", "#9c6652", C.floorDk, "#90604e"], "#5e3a2e") }), { rough: 0.9, env: 0.35 });
  add(quad(V(XL - 1, 0, ZS + 1), V(XR + 1, 0, ZS + 1), V(XR + 1, 0, ZB - 1), V(XL - 1, 0, ZB - 1), (XR - XL + 2) / 8, (ZS - ZB + 2) / 8), floorM);
  // the dalan: one step up, its own flagstones, a moulded nosing, a riser with a carved band
  {
    const top = DALAN.y, zf = DALAN.z, st = 0.3, h1 = top / 2;
    rbox(add, floorM, XL, XR, 0, top, ZB, zf, 0.02, { tile: 1.6 });
    rbox(add, M.plainLt, XL, XR, top - 0.06, top + 0.012, zf - 0.04, zf + 0.06, 0.02);
    bandX(add, M, XL, XR, h1 + 0.05, top - 0.08, zf, 0.012);
    // the lower step in front of it
    rbox(add, floorM, XL, XR, 0, h1, zf, zf + st, 0.02, { tile: 1.6 });
    rbox(add, M.plainLt, XL, XR, h1 - 0.05, h1 + 0.012, zf + st - 0.04, zf + st + 0.05, 0.02);
  }
  const rugField = carpet(add, RUGX.x0, RUGX.x1, RUGX.z0, RUGX.z1); root.add(rugField);

  // ===== the shell: back wall (the jali), side walls, south wall (the sunset window), roof (the noon light) =====
  {
    const [x0, x1, y0, y1] = JALI_RECT;
    box(M.wall, XL - WALL_T, x0, 0, TOP, ZB - WALL_T, ZB); box(M.wall, x1, XR + WALL_T, 0, TOP, ZB - WALL_T, ZB);
    box(M.wall, x0, x1, 0, y0, ZB - WALL_T, ZB); box(M.wall, x0, x1, y1, TOP, ZB - WALL_T, ZB);
    jaliPanel(add, jaliAdd, M, x0, x1, y0, y1, ZB, 0.1);
  }
  box(M.wall, XL - WALL_T, XL, 0, TOP, ZB - WALL_T, ZS + WALL_T);
  box(M.wall, XL - WALL_T, XR + WALL_T, 0, TOP, ZS, ZS + WALL_T);
  {
    const { z0, z1, y0, y1 } = EASTW, xa = XR, xb = XR + WALL_T;
    box(M.wall, xa, xb, 0, TOP, ZB - WALL_T, z0); box(M.wall, xa, xb, 0, TOP, z1, ZS);
    box(M.wall, xa, xb, 0, y0, z0, z1); box(M.wall, xa, xb, y1, TOP, z0, z1);
  }
  {
    const { c, hw, hd } = ROOFL, x0 = c[0] - hw, x1 = c[0] + hw, z0 = c[2] - hd, z1 = c[2] + hd;
    box(M.plainDk, XL - WALL_T, x0, CEIL, TOP, ZB - WALL_T, ZS + WALL_T); box(M.plainDk, x1, XR + WALL_T, CEIL, TOP, ZB - WALL_T, ZS + WALL_T);
    box(M.plainDk, x0, x1, CEIL, TOP, ZB - WALL_T, z0); box(M.plainDk, x0, x1, CEIL, TOP, z1, ZS + WALL_T);
  }

  // ===== back wall dressing (on the dalan): plinth course, carved dado band, the throne bay's panel, a frieze =====
  const D = DALAN.y;
  rbox(add, M.plainDk, XL, XR, D, D + 0.28, ZB, ZB + 0.09, 0.02);
  bandX(add, M, XL, XR, D + 0.95, D + 1.15, ZB, 0.05);
  bandX(add, M, XL, JALI_RECT[0] - 0.32, JALI_RECT[3] + 0.3, JALI_RECT[3] + 0.52, ZB, 0.06); bandX(add, M, JALI_RECT[1] + 0.32, XR, JALI_RECT[3] + 0.3, JALI_RECT[3] + 0.52, ZB, 0.06);
  for (const x of COL_X) { rbox(add, M.plain, x - 0.26, x + 0.26, D + 0.28, CEIL, ZB, ZB + 0.12, 0.02, { tile: 1.2 }); rbox(add, M.plainLt, x - 0.31, x + 0.31, CAP - 0.2, CAP, ZB, ZB + 0.17, 0.02); }
  {
    const deep = lam("ct_panelDeep", () => ({ color: C.stoneDeep }), SURF.stone);
    // the throne bay: a calm, deep-toned recessed panel behind the emperor's head (framed, no pattern at face height)
    rbox(add, M.plainLt, -0.62, 0.62, 1.42, 3.12, ZB, ZB + 0.07, 0.02);
    rbox(add, deep, -0.5, 0.5, 1.56, 2.98, ZB + 0.04, ZB + 0.085, 0.015);
    // the left bay's lower panel, under the jali (the sunset patch climbs it)
    rbox(add, M.plainLt, JALI_RECT[0] - 0.16, JALI_RECT[1] + 0.16, D + 1.25, JALI_RECT[2] - 0.42, ZB, ZB + 0.06, 0.02);
    rbox(add, deep, JALI_RECT[0] - 0.02, JALI_RECT[1] + 0.02, D + 1.38, JALI_RECT[2] - 0.55, ZB + 0.035, ZB + 0.075, 0.015);
  }

  // ===== the colonnade on the dalan: square pillars, stacked brackets, flat beams; carved corbels under the beam ends =====
  const onDalan = up(D);
  for (const x of COL_X) {
    sandPillar(onDalan, M, x, COL_Z, CAP - D, BEAM0 - D, [x < 4, x > -4, false, true]);
    sandBeam(add, M, x, COL_Z, x, ZB, BEAM0, BEAM1);
  }
  sandBeam(add, M, XL, COL_Z, XR, COL_Z, BEAM0, BEAM1);
  // above the colonnade beam a plain fascia up to the roof (the hall rises behind it)
  rbox(add, M.plainDk, XL, XR, BEAM1, CEIL, COL_Z - 0.2, COL_Z + 0.2, 0.02, { tile: 1.6 });
  b.build(root);
  // the jali's two pierced faces are SEEN and never cast: under three's VSM any partly open caster is cut hard
  // (p = (p - 0.3) / 0.65), so a pierced screen, even a very open one, lets almost no sun through. The sun comes
  // through the open opening as one soft patch; the visible beam (court_light JaliBeam) carries the jali's rays.
  const jaliG = new THREE.Group(); jb.build(jaliG, false); jaliG.traverse((o) => { o.receiveShadow = false; }); root.add(jaliG);
  // the bright air behind the jali (outside the wall): unlit, NOINK, never in the shadow map
  const skyM = new THREE.MeshBasicMaterial({ color: new THREE.Color(...JALI_GLOW.court_morning), fog: false });
  const sky = new THREE.Mesh(new THREE.PlaneGeometry(JW + 1.2, JH + 1.2), skyM);
  sky.position.set(JC[0], JC[1], ZB - WALL_T - 0.8); sky.layers.set(NOINK); root.add(sky);

  // ===== the throne-couch, Birbal's cushion, the braziers, the candle stands, the brass tray =====
  const throne = throneCouch(M); throne.position.set(TH[0], 0, TH[2]); root.add(throne);
  const cushion = cushionProp(M, "teal", CUSH.a, CUSH.b, CUSH.H); cushion.position.set(CUSH.x, 0.022, CUSH.z); root.add(cushion);
  const coals: { set: (k: number) => void }[] = [];
  for (const p of [POINTS.brazier1, POINTS.brazier2]) {
    const tray = brazierTray(M); tray.position.set(p[0], 0.022, p[2]); root.add(tray);
    const heap = coalHeap(); heap.g.position.set(p[0], 0.022, p[2]); heap.g.traverse((o) => o.layers.set(NOINK)); root.add(heap.g); coals.push(heap);
  }
  const candles = new THREE.Group();
  for (const c of CANDLES) { const s = candleStand(M, c.h); s.position.set(c.p[0], 0.022, c.p[2]); candles.add(s); }
  root.add(candles);
  const tray = brassTraySet(); tray.position.set(TRAY[0], 0.022, TRAY[2]); tray.rotation.y = 0.5; tray.scale.setScalar(0.85); root.add(tray);

  // ===== the three visible shafts =====
  const jt = courtJaliTex();
  const [jx0, jx1, jy0, jy1] = JALI_RECT;
  const beams: Record<string, JaliBeam> = {
    court_morning: new JaliBeam({ o: [jx0, jy0, ZB - 0.02], e1: [JW, 0, 0], e2: [0, JH, 0] },
      { col: STATE.court_morning.col, k: STATE.court_morning.k, floor: 0.02, maxLen: 14, jali: jt, rep: [JW / JALI_A, JH / (JALI_A * Math.sqrt(3))], blur: 3.4, band: BAND, faceK: 0.1, ends: [0.9, 0.12], feather: 0.38, rayK: 0.4 }),
    court_noon: new JaliBeam({ o: [ROOFL.c[0] - ROOFL.hw, CEIL, ROOFL.c[2] - ROOFL.hd], e1: [2 * ROOFL.hw, 0, 0], e2: [0, 0, 2 * ROOFL.hd] },
      { col: STATE.court_noon.col, k: STATE.court_noon.k, floor: 0.02, maxLen: 8, jali: jt, rep: [(2 * ROOFL.hw) / JALI_A, (2 * ROOFL.hd) / (JALI_A * Math.sqrt(3))], blur: 3.4, band: [0.7, 1.0, 2.55, 2.85], faceK: 0.06, ends: [0.35, 0.55], feather: 0.42, rayK: 0.3 }),
    court_sunset: new JaliBeam({ o: [XR, EASTW.y0, EASTW.z1], e1: [0, 0, EASTW.z0 - EASTW.z1], e2: [0, EASTW.y1 - EASTW.y0, 0] },
      { col: STATE.court_sunset.col, k: STATE.court_sunset.k, floor: 0.02, maxLen: (XR - XL) / Math.max(0.2, SS[0]), jali: null, band: [0.3, 0.72, 9, 10], faceK: 0, ends: [0.35, 0.8], feather: 0.45 }),
  };
  for (const bm of Object.values(beams)) root.add(bm.mesh);

  return {
    root,
    update: (fr: SetFrame) => {
      const st = STATE[fr.light] ?? STATE.court_morning, sunset = fr.light === "court_sunset";
      for (const [name, bm] of Object.entries(beams)) bm.update(fr.info.sun, fr.cam.position, fr.t, name === fr.light ? 1 : 0);
      // dust drifting in the lit beam (none on a face: the face band is skipped)
      motes(fr.out, beams[fr.light]?.box() ?? null, fr.t, { n: 60, seed: 41, gain: 1.1 * st.motes, size: 0.013, band: [BAND[0], BAND[3]] });
      // the coals breathe; dimmer at noon
      coals.forEach((c, i) => c.set(st.coals * (0.9 + 0.14 * hh(Math.floor(fr.t * 5), 11 + i))));
      for (const p of [POINTS.brazier1, POINTS.brazier2]) fr.out.fx.push({ key: "ctCoalGlow", cw: 128, ch: 128, draw: drawCoalGlow, x: p[0], y: p[1] + 0.08, z: p[2], w: 0.95, h: 0.7, mode: "add", gain: 0.65 * st.coals });
      skyM.color.setRGB(...(JALI_GLOW[fr.light] ?? JALI_GLOW.court_morning));
      // the tall candles are carried in for sunset only
      candles.visible = sunset;
      if (sunset) CANDLES.forEach((c, i) => fire(fr.out, [c.p[0], c.h + 0.01, c.p[2]], 0.13, fr.t + i * 0.37, { seed: i }));
      standIns(fr, MARKS);
    },
    glows: (fr: SetFrame): GlowPoint[] => {
      const st = STATE[fr.light] ?? STATE.court_morning, q = Math.floor(fr.t * 10);
      const g: GlowPoint[] = [POINTS.brazier1, POINTS.brazier2].map((p, i) => ({ p: [p[0], p[1] + 0.12, p[2]] as V3, col: [1.0, 0.45, 0.16].map((c) => c * st.coals * (0.95 + 0.1 * hh(q, 20 + i))) as V3, r: 1.7 }));
      if (fr.light === "court_sunset") CANDLES.forEach((c, i) => g.push({ p: [c.p[0], c.h + 0.1, c.p[2]], col: [1.0, 0.72, 0.38].map((v) => v * (0.95 + 0.12 * hh(q, 30 + i))) as V3, r: 2.3 }));
      // the sunlit patch on and around the cushion bounces its light up into the hall
      g.push({ p: [CUSH.x + 0.1, 0.6, CUSH.z - 0.2], col: st.bounce, r: 3.4 });
      return g;
    },
  };
};
export const SET: SetModule = { name: "court", build, VIEWS, MARKS, POINTS, KENNEY: [], LIGHT: "court_morning", T: 28, CARD_SHADOWS: false };
