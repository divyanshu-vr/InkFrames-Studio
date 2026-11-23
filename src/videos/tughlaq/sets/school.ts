// SCHOOL: an Indian government-school classroom and its canteen kiosk, today (SEQ 3 line 10 and SEQ 5 line 13,
// light "interior": cool clean daylight, the contrast to 1330). Owner SETS-B.
// Classroom x in [-4.6, 4.6], z in [-3.8, 4.2], 3.5 m high: the board on the north wall (z -3.8) behind a low teacher's
// dais, barred windows with green shutters in the west wall onto a painted schoolyard, the door in the east wall onto
// the corridor, 3 x 3 dual desk-benches (kids face the board), two white ceiling fans (spinning), tube lights, charts
// (solar system, ABC, tables, the STAR CHART), clock, calendar, notice board, a steel almirah. Walls and ceiling do not
// cast shadows (the room is lit evenly by the interior preset whatever the camera); furniture and people do; window
// light falls as soft painted pools on the floor and a dusty shaft.
// Canteen (x 10..18): a yellow-and-maroon kiosk with a blue tarp awning, the counter with the glass case of samosas,
// jars, kulhads, the cash box (till), a kettle on a gas stove, a menu board; the schoolyard around it with a neem
// tree on a round platform, the two-storey school block with its arcade, the boundary wall and trees beyond.
import * as THREE from "three";
import { Batch, lam, V } from "../build";
import { ctex } from "../paint";
import { NOINK } from "../ink";
import type { SetModule, SetInstance, SetCtx, SetFrame, V3 } from "./types";
import { Frame, TAU } from "./arch";
import { standIns } from "./standins";
import { tree } from "./nature";
import { roundBox, blobGeo, logGeo } from "./organic";
import { heroProp } from "./heroprops";
import { cached, lathe, U, M as VM, rb, potGeo } from "./villagekit";
import { SM, SPAL, smetal, deskBench, teacherDesk, ceilingFan, tubeLight, barredWindow, yardTex, corridorTex, chartTex } from "./schoolkit";
import type { ChartKind } from "./schoolkit";
import { atIn, smooth } from "../timing";
import { rng } from "../paint";

const RX = 4.6, RZ0 = -3.8, RZ1 = 4.2, RH = 3.5, DAIS = 0.2;
const CX = 14, CZ = -1.2; // the canteen counter centre (front edge at CZ + 0.35)
/** bench units: rows (z of the desk front) x columns (x); kids face -z, seats at y 0.42 */
const ROWS = [-0.6, 1.1, 2.8], COLS = [-2.6, 0, 2.6];
const SEAT = 0.42;

export const MARKS: Record<string, V3> = {
  /** the teacher stands on the dais beside her desk, the board behind her */
  teacher: [1.25, DAIS, -2.75],
  /** the scissors kid, SITTING on the middle bench of the middle row (y = seat top) */
  scissorsKid: [0.45, SEAT, ROWS[1] + 0.45],
  /** the canteen: the uncle behind the counter (kiosk floor y 0.15), the kid in front of it */
  uncle: [CX + 0.35, 0.15, CZ - 0.95], canteenKid: [CX - 0.55, 0, CZ + 1.15],
};
/** kid1..kid9: two kids per bench unit minus the scissors kid's seat, SITTING (y = seat top) */
let kn = 1;
ROWS.forEach((z, j) => COLS.forEach((x, i) => [-0.45, 0.45].forEach((dx) => {
  if (j === 1 && i === 1 && dx > 0) return;
  if (kn <= 17) MARKS[`kid${kn++}`] = [x + dx, SEAT, z + 0.45];
})));

export const POINTS: Record<string, V3> = {
  /** the board centre, the teacher's desk top, the electric lunch bell over the door, the fans' hubs */
  board: [0, 1.75, RZ0 + 0.05], desk: [2.3, 0.98, -2.4], bell: [RX - 0.05, 2.9, -1.9], fan1: [-1.4, 2.98, 0.4], fan2: [1.6, 2.98, 2.2],
  /** 3.2 where the teacher ends up buried under the paper stars; the centre of the paper snowstorm */
  starPile: [1.25, DAIS, -2.75], paperSnow: [0, 2.4, 0.8],
  /** where the spinning gold-star sticker arrives (the teacher's raised hand) */
  starCatch: [1.45, 1.75, -2.6],
  /** the canteen: counter top centre, where the kid slaps the coin, the till (cash box), the samosa tray, the uncle's
   *  palm (coin bounce / deflate), the coin flip apex (dissolve to the fort) */
  counter: [CX, 1.04, CZ], slap: [CX - 0.35, 1.06, CZ + 0.18], till: [CX + 0.95, 1.12, CZ - 0.05], samosaTray: [CX - 1.05, 1.08, CZ - 0.02],
  palm: [CX + 0.15, 1.28, CZ + 0.1], flipUp: [CX + 0.1, 2.2, CZ + 0.4], pocket: [CX - 0.62, 0.78, CZ + 1.05],
};

export const VIEWS: Record<string, { pos: V3; look: V3; fov?: number; roll?: number }> = {
  /** the classroom wide from the back corner (the default framing) */
  default: { pos: [3.3, 2.35, 3.95], look: [-0.4, 1.05, -2.4], fov: 54 },
  wide: { pos: [3.3, 2.35, 3.95], look: [-0.4, 1.05, -2.4], fov: 54 },
  /** 3.1 the transition target: close on the teacher's raised hand where the spinning star arrives */
  star_cu: { pos: [1.15, 1.72, -1.35], look: [1.42, 1.72, -2.6], fov: 34 },
  /** 3.1 the teacher holding up the paper star, medium shot (the board behind her) */
  teacher_ms: { pos: [0.55, 1.45, 0.35], look: [1.2, 1.3, -2.7], fov: 40 },
  /** 3.1 sideways across the kids' faces: start (left) and end (right), the lens at the front looking back */
  kids: { pos: [-2.9, 1.25, -2.3], look: [0.4, 0.85, 1.6], fov: 44 },
  kids_end: { pos: [2.6, 1.25, -2.3], look: [-0.6, 0.85, 1.6], fov: 44 },
  /** the board */
  board: { pos: [0, 1.6, 0.4], look: [0, 1.6, -3.8], fov: 44 },
  /** 3.2 after the hard cut: high wide on the paper-star chaos, then the push-in toward the buried teacher */
  lunch_wide: { pos: [0.2, 3.05, 3.95], look: [0.2, 0.75, -1.4], fov: 58 },
  lunch_push: { pos: [0.95, 1.65, -0.1], look: [1.3, 0.95, -2.7], fov: 44 },
  /** out of the window: the schoolyard */
  window: { pos: [-2.2, 1.5, 0.2], look: [-6.5, 1.4, 0.0], fov: 46 },
  /** 5.1 start: low and close on the kid's pocket (coins jingle out) */
  pocket: { pos: [CX - 0.98, 1.06, CZ + 1.95], look: [CX - 0.58, 0.76, CZ + 1.05], fov: 32 },
  /** 5.1 the kid and the canteen uncle at the counter (two-shot) */
  canteen_2s: { pos: [CX - 0.7, 1.14, CZ + 4.3], look: [CX - 0.05, 1.16, CZ - 0.4], fov: 42 },
  /** 5.2 push-in target: the coin in the uncle's palm */
  coin_palm: { pos: [CX + 0.0, 1.42, CZ + 1.6], look: [CX + 0.15, 1.22, CZ + 0.05], fov: 30 },
  /** 5.2 the coin dropped into the till */
  till: { pos: [CX + 0.6, 1.55, CZ + 1.25], look: [CX + 0.95, 1.08, CZ - 0.05], fov: 34 },
  /** the uncle flips the coin up (dissolve to the fort at sunset) */
  flip: { pos: [CX - 0.2, 1.3, CZ + 2.2], look: [CX + 0.1, 1.95, CZ + 0.3], fov: 44 },
  /** the canteen wide in the schoolyard */
  canteen_wide: { pos: [CX - 3.2, 1.7, CZ + 8.5], look: [CX + 0.4, 1.4, CZ - 1.5], fov: 50 },
};

// ======================================================================================================
// build
// ======================================================================================================
const lightPoolTex = () => ctex("scPool", 256, 256, (g) => {
  g.clearRect(0, 0, 256, 256);
  const gr = g.createLinearGradient(0, 0, 256, 0); gr.addColorStop(0, "rgba(255,250,232,0)"); gr.addColorStop(0.15, "rgba(255,250,232,0.55)"); gr.addColorStop(0.85, "rgba(255,250,232,0.55)"); gr.addColorStop(1, "rgba(255,250,232,0)");
  g.fillStyle = gr; g.fillRect(0, 0, 256, 256);
  g.globalCompositeOperation = "destination-out"; g.fillStyle = "rgba(0,0,0,0.85)";
  for (let k = 1; k < 8; k++) g.fillRect((k / 8) * 256 - 3, 0, 6, 256);          // the bars' shadows
  g.fillRect(0, 86, 256, 5); g.fillRect(0, 172, 256, 5);
});
const shaftTex = () => ctex("scShaft", 128, 512, (g) => {
  const gr = g.createLinearGradient(0, 0, 0, 512); gr.addColorStop(0, "rgba(255,248,230,0.32)"); gr.addColorStop(1, "rgba(255,248,230,0)");
  g.fillStyle = gr; g.fillRect(0, 0, 128, 512);
  const sx = g.createLinearGradient(0, 0, 128, 0); sx.addColorStop(0, "rgba(0,0,0,1)"); sx.addColorStop(0.2, "rgba(0,0,0,0)"); sx.addColorStop(0.8, "rgba(0,0,0,0)"); sx.addColorStop(1, "rgba(0,0,0,1)");
  g.globalCompositeOperation = "destination-out"; g.fillStyle = sx; g.fillRect(0, 0, 128, 512);
});
const kioskBandTex = () => ctex("scKioskBand", 512, 128, (g) => {
  g.fillStyle = SPAL.maroon; g.fillRect(0, 0, 512, 128);
  g.fillStyle = "rgba(255,255,255,0.08)"; for (let x = 0; x < 512; x += 64) g.fillRect(x, 0, 2, 128);
});
const jarContentTex = (k: number) => ctex("scJarC" + k, 128, 128, (g, r) => {
  g.fillStyle = ["#d9a85a", "#e6c470", "#c87a3a", "#e8d6a0"][k]; g.fillRect(0, 0, 128, 128);
  for (let i = 0; i < 40; i++) { g.fillStyle = r() < 0.5 ? "rgba(120,70,30,0.35)" : "rgba(255,240,200,0.35)"; const x = r() * 128, y = r() * 128; if (k === 1) { g.beginPath(); g.arc(x, y, 9, 0, TAU); g.fill(); } else { g.fillRect(x, y, 14, 5); } }
});

const build = (ctx: SetCtx): SetInstance => {
  void ctx;
  const root = new THREE.Group(), b = new Batch(), room = new Batch(), dyn = new THREE.Group(), heroes = new THREE.Group(), lights = new THREE.Group();
  root.add(dyn, heroes, lights);
  const r = rng(77);
  // ===================== classroom shell (no shadow casting) =====================
  const wall = SM.wall(), dado = SM.dado();
  const W0 = new Frame(room, 0, 0, RZ0, 0);                                     // north wall (board), faces +z
  const W1 = new Frame(room, -RX, 0, 0, Math.PI / 2);                           // west wall (windows), faces +x
  const W2 = new Frame(room, RX, 0, 0, -Math.PI / 2);                           // east wall (door), faces -x
  const W3 = new Frame(room, 0, 0, RZ1, Math.PI);                               // south wall (back), faces -z
  const wallPiece = (f: Frame, x0: number, x1: number, y0: number, y1: number) => {
    const g = new THREE.PlaneGeometry(x1 - x0, y1 - y0).translate((x0 + x1) / 2, (y0 + y1) / 2, 0), uv = g.attributes.uv as THREE.BufferAttribute;
    for (let i = 0; i < uv.count; i++) uv.setXY(i, (x0 + uv.getX(i) * (x1 - x0)) / 4, (y0 + uv.getY(i) * (y1 - y0)) / 4);
    f.geo(g, y1 <= 1.05 ? dado : wall);
  };
  const D = 1.0; // dado height (= the window sill)
  // north and south walls: full; west wall with 3 window openings; east wall with the door opening
  for (const f of [W0, W3]) { wallPiece(f, -RX, RX, 0, D); wallPiece(f, -RX, RX, D, RH); }
  const WIN = [-2.4, 0.4, 3.0], WW = 1.3, WY = 1.0, WH = 1.6;
  const holeRow = (f: Frame, holes: [number, number][], y0: number, y1: number, span: [number, number]) => {
    let x = span[0];
    for (const [a, c] of holes) { if (a > x) wallPiece(f, x, a, y0, y1); x = c; }
    if (x < span[1]) wallPiece(f, x, span[1], y0, y1);
  };
  const winH = WIN.map((z) => [z - WW / 2, z + WW / 2] as [number, number]);
  // west wall: rows below / between / above the windows (local x of W1 runs toward world -z)
  wallPiece(W1, -RZ1, -RZ0, 0, D);
  holeRow(W1, winH.map(([a, c]) => [-c, -a] as [number, number]).sort((p, q) => p[0] - q[0]), WY, WY + WH, [-RZ1, -RZ0]);
  wallPiece(W1, -RZ1, -RZ0, WY + WH, RH);
  // east wall: the door at world z -1.9 (local x of W2 runs toward world +z)
  const DOOR = -1.9, DW = 1.1, DH = 2.2;
  holeRow(W2, [[DOOR - DW / 2, DOOR + DW / 2]], 0, D, [RZ0, RZ1]);
  holeRow(W2, [[DOOR - DW / 2, DOOR + DW / 2]], D, DH, [RZ0, RZ1]);
  wallPiece(W2, RZ0, RZ1, DH, RH);
  // dado line, skirting
  for (const f of [W0, W3]) rbS(f, SM.flat(SPAL.dadoLine), RX * 2, 0.04, 0.025, 0, D - 0.02, 0.01);
  // ceiling (seen from below) with a soffit beam; floor
  room.add(new THREE.PlaneGeometry(RX * 2, RZ1 - RZ0).rotateX(Math.PI / 2), SM.flat("#f2efe8"), new THREE.Matrix4().makeTranslation(0, RH, (RZ0 + RZ1) / 2));
  room.add(cached("scBeam", () => roundBox(RX * 2, 0.32, 0.36, { r: 0.03, rTop: 0.03, step: 1, tile: 4, bottom: true })), SM.flat("#ece8e0"), new THREE.Matrix4().makeTranslation(0, RH - 0.32, 1.3));
  const fl = new THREE.PlaneGeometry(RX * 2 + 0.2, RZ1 - RZ0 + 0.2).rotateX(-Math.PI / 2), fuv = fl.attributes.uv as THREE.BufferAttribute;
  for (let i = 0; i < fuv.count; i++) fuv.setXY(i, (fuv.getX(i) * (RX * 2)) / 3, (fuv.getY(i) * (RZ1 - RZ0)) / 3);
  b.add(fl, SM.floor(), new THREE.Matrix4().makeTranslation(0, 0, (RZ0 + RZ1) / 2));
  // ===================== front of the room: dais, board, teacher's desk =====================
  const front = new Frame(b, 0, 0, RZ0, 0);
  rbS(front, SM.wood("#7a5034"), 5.6, DAIS, 2.05, 0.4, 0, 1.025, { r: 0.03, rTop: 0.025 });
  const boardAnchor = front.m.clone().multiply(new THREE.Matrix4().makeTranslation(0, 1.0, 0.03));
  heroProp("blackboard", heroes, boardAnchor, () => {
    front.geo(cached("scBoardQ", () => new THREE.PlaneGeometry(3.6, 1.35).translate(0, 0.675, 0)), SM.board(), 0, 1.0, 0.055);
    for (const [w, h, x, y] of [[3.84, 0.1, 0, 0.95], [3.84, 0.1, 0, 2.4], [0.1, 1.55, -1.87, 0.95], [0.1, 1.55, 1.87, 0.95]] as [number, number, number, number][])
      rbS(front, SM.wood("#6a4428"), w, h, 0.07, x, y, 0.06, { r: 0.02, rTop: 0.02 });
    rbS(front, SM.wood("#6a4428"), 3.6, 0.03, 0.12, 0, 0.98, 0.12, { r: 0.01, rTop: 0.01 });          // chalk tray
  });
  for (let k = 0; k < 6; k++) front.geo(cached("scChalk", () => new THREE.CylinderGeometry(0.008, 0.008, 0.07, 8).rotateZ(Math.PI / 2)), SM.flat(k === 4 ? "#f0c040" : "#f6f4ee"), -1.2 + k * 0.17 + U(r, -0.03, 0.03), 1.025, 0.12, U(r, -0.4, 0.4));
  rbS(front, SM.flat("#5a4030"), 0.16, 0.05, 0.07, 1.25, 1.0, 0.13, { r: 0.015, rTop: 0.02 });         // duster
  teacherDesk(b, new Frame(b, 2.3, DAIS, -2.4, 0), heroes);
  // charts, clock, calendar, notice board (north wall beside the board, side walls, back wall)
  const chart = (f: Frame, k: ChartKind, x: number, y: number, w: number, h: number) => { f.geo(cached("scChartQ" + w + h, () => new THREE.PlaneGeometry(w, h)), SM.chart(k), x, y, 0.012); };
  chart(W0, "stars", -3.25, 1.85, 1.0, 1.0); chart(W0, "calendar", 3.35, 2.05, 0.55, 0.55);
  W0.geo(cached("scClockQ", () => new THREE.CircleGeometry(0.22, 32)), SM.clock(), 3.35, 2.85, 0.02);
  chart(W1, "solar", -3.35, 2.0, 1.1, 1.1); chart(W2, "tables", 2.5, 1.95, 1.0, 1.0); chart(W2, "abc", 0.9, 1.95, 1.0, 1.0);
  chart(W3, "notice", -2.2, 1.85, 1.6, 1.05); chart(W3, "solar", 1.4, 1.95, 1.0, 1.0); chart(W3, "abc", 3.2, 1.95, 0.9, 0.9);
  // ===================== windows (west), door (east) =====================
  const yardM = new THREE.MeshBasicMaterial({ map: yardTex("w"), color: new THREE.Color(1.08, 1.08, 1.08), fog: false });
  const yardM2 = new THREE.MeshBasicMaterial({ map: yardTex("w2", true), color: new THREE.Color(1.08, 1.08, 1.08), fog: false });
  const winB = new Batch();
  WIN.forEach((z, i) => barredWindow(new Frame(winB, -RX, 0, z, Math.PI / 2), 0, WY, WW, WH, i % 2 ? yardM2 : yardM, i));
  const dF = new Frame(winB, RX, 0, DOOR, -Math.PI / 2);
  for (const [w, h, x, y] of [[0.12, DH, -DW / 2 - 0.06, 0], [0.12, DH, DW / 2 + 0.06, 0], [DW + 0.36, 0.14, 0, DH]] as [number, number, number, number][]) rbS(dF, SM.wood("#6e4a30"), w, h, 0.18, x, y, 0.0, { r: 0.02, rTop: 0.02 });
  const leaf = new Frame(winB, 0, 0, 0); leaf.m = dF.m.clone().multiply(new THREE.Matrix4().makeTranslation(-DW / 2, 0, 0.05)).multiply(new THREE.Matrix4().makeRotationY(-1.25));
  rbS(leaf, SM.flat("#5f8a64"), DW, DH - 0.04, 0.045, DW / 2, 0.02, 0, { r: 0.015, rTop: 0.015 });
  dF.geo(cached("scCorrQ", () => new THREE.PlaneGeometry(DW * 3.2, DH * 1.5)), new THREE.MeshBasicMaterial({ map: corridorTex(), color: new THREE.Color(1.05, 1.05, 1.05), fog: false }), 0, DH * 0.62, -2.4);
  // the lunch bell (electric gong) over the door, inside
  dF.geo(cached("scBellG", () => lathe([[0, 0], [0.11, 0.0], [0.12, 0.03], [0.1, 0.06], [0, 0.07]], 18).rotateX(Math.PI / 2)), SM.flat("#c0392b"), 0, 2.9, 0.06);
  // tube lights (east and west walls), switchboard by the door
  tubeLight(new Frame(b, RX, 0, 1.2, -Math.PI / 2), 0, 2.75, true, lights); tubeLight(new Frame(b, -RX, 0, -0.9, Math.PI / 2), 0, 2.75, true, lights); tubeLight(new Frame(b, -RX, 0, 3.6, Math.PI / 2), 0, 2.75, true, lights);
  rbS(dF, SM.flat("#f4f1ea"), 0.3, 0.2, 0.03, -DW / 2 - 0.45, 1.3, 0.01, { r: 0.01, rTop: 0.01 });
  // the steel almirah in the north-east corner, a dustbin and a broom
  heroProp("steel_cupboard", heroes, new THREE.Matrix4().makeRotationY(-Math.PI / 2).setPosition(RX - 0.3, 0, -3.1), () => {
    rbS(new Frame(b, RX - 0.3, 0, -3.1, -Math.PI / 2), smetal("frame"), 0.9, 1.9, 0.5, 0, 0, 0, { r: 0.02, rTop: 0.02 });
    const af = new Frame(b, RX - 0.3, 0, -3.1, -Math.PI / 2);
    af.geo(cached("scAlmLine", () => new THREE.BoxGeometry(0.01, 1.7, 0.01)), SM.flat("#2e3a36"), 0, 0.95, 0.255);
    af.geo(cached("scAlmHandle", () => new THREE.BoxGeometry(0.02, 0.14, 0.03)), smetal("steel"), 0.06, 1.0, 0.27);
  });
  b.add(cached("scBin", () => lathe([[0, 0], [0.16, 0], [0.19, 0.4], [0, 0.4]], 16)), SM.flat("#3a6aa8"), new THREE.Matrix4().makeTranslation(-RX + 0.35, 0, -3.3));
  b.add(cached("scBroom", () => logGeo(0.012, 1.2, 3, 0.05).rotateZ(Math.PI / 2 - 0.18)), SM.flat("#c8a860"), new THREE.Matrix4().makeTranslation(-RX + 0.15, 0, -2.7));
  // ===================== desks, benches, kids' things =====================
  ROWS.forEach((z, j) => COLS.forEach((x, i) => deskBench(b, new Frame(b, x, 0, z, 0), heroes, j * 3 + i + 1)));
  // window light: soft pools on the floor and the desks, dusty shafts (self-lit, NOINK, no depth write)
  const pool = new THREE.MeshBasicMaterial({ map: lightPoolTex(), transparent: true, depthWrite: false, fog: false, blending: THREE.AdditiveBlending, color: new THREE.Color(0.55, 0.53, 0.48) });
  const shaft = new THREE.MeshBasicMaterial({ map: shaftTex(), transparent: true, depthWrite: false, fog: false, blending: THREE.AdditiveBlending, side: THREE.DoubleSide, color: new THREE.Color(0.7, 0.68, 0.62) });
  WIN.forEach((z) => {
    const p = new THREE.Mesh(cached("scPoolG", () => new THREE.PlaneGeometry(1.8, 1.25).rotateX(-Math.PI / 2)), pool);
    p.position.set(-RX + 2.0, 0.012, z + 0.35); p.rotation.y = 0.32; p.layers.set(NOINK); p.renderOrder = 3; lights.add(p);
    const s = new THREE.Mesh(cached("scShaftG", () => new THREE.PlaneGeometry(1.3, 2.6).translate(0, -1.3, 0)), shaft);
    s.position.set(-RX + 0.15, WY + WH, z); s.rotation.set(0, Math.PI / 2, -0.6); s.layers.set(NOINK); s.renderOrder = 4; lights.add(s);
  });
  // the same window light landing on the east wall and the benches' far side: soft barred patches (the reference paints
  // interior sunlight as colour shapes on the walls)
  const wallPool = new THREE.MeshBasicMaterial({ map: lightPoolTex(), transparent: true, depthWrite: false, fog: false, blending: THREE.AdditiveBlending, color: new THREE.Color(0.42, 0.4, 0.33) });
  WIN.forEach((z, i) => {
    const q = new THREE.Mesh(cached("scWallPoolG", () => new THREE.PlaneGeometry(1.5, 1.3)), wallPool);
    q.position.set(RX - 0.02, 1.55 + (i % 2) * 0.1, z + 1.2); q.rotation.set(0, -Math.PI / 2, 0.18); q.layers.set(NOINK); q.renderOrder = 3; lights.add(q);
  });
  // ceiling fans
  const fans = [POINTS.fan1, POINTS.fan2].map((p) => ceilingFan(dyn, new THREE.Matrix4().makeTranslation(p[0], RH - 0.02, p[2])));
  // ===================== the canteen kiosk in the schoolyard =====================
  buildCanteen(b, heroes, dyn, lights, r);
  // ===================== the schoolyard and the school block beyond =====================
  const yard = new THREE.PlaneGeometry(80, 70).rotateX(-Math.PI / 2), yuv = yard.attributes.uv as THREE.BufferAttribute;
  for (let i = 0; i < yuv.count; i++) yuv.setXY(i, yuv.getX(i) * 8, yuv.getY(i) * 7);
  b.add(yard, VM.ground(), new THREE.Matrix4().makeTranslation(14, -0.03, 6));
  const pathG = new THREE.PlaneGeometry(2.4, 16).rotateX(-Math.PI / 2), puv = pathG.attributes.uv as THREE.BufferAttribute;
  for (let i = 0; i < puv.count; i++) puv.setXY(i, puv.getX(i) * 0.8, puv.getY(i) * 5.3);
  b.add(pathG, SM.floor(), new THREE.Matrix4().makeTranslation(CX - 0.3, 0.005, CZ + 9));
  // the school block north of the yard: two storeys, a yellow arcade with maroon bands, a parapet, a water tank
  const blockF = new Frame(b, CX, 0, -9.5, 0);
  rbS(blockF, SM.kiosk(), 26, 7.2, 6, 0, 0, -3, { r: 0.06, rTop: 0.06, tile: 4, step: 1.0 });
  for (const y of [0, 3.45, 6.9]) rbS(blockF, SM.flat(SPAL.maroon), 26.1, 0.3, 6.1, 0, y, -3, { r: 0.05, rTop: 0.04, step: 1.2 });
  for (let x = -12; x <= 12; x += 2.4) for (const y of [0.3, 3.75]) {
    rbS(blockF, SM.flat("#a8884a"), 1.5, 2.4, 0.1, x, y, 0.02, { r: 0.04, rTop: 0.5, step: 0.4 });
    rbS(blockF, SM.kiosk(), 0.45, 2.9, 0.4, x + 1.2, y, 0.15, { r: 0.05, rTop: 0.04, step: 0.6 });
  }
  blockF.geo(cached("scTank", () => lathe([[0, 0], [0.75, 0], [0.8, 0.1], [0.8, 1.15], [0.6, 1.3], [0.2, 1.35], [0, 1.35]], 22)), SM.flat("#2a2a2e"), 8, 7.2, -2.5);
  // boundary wall east and west of the yard, trees beyond, a neem on a round platform by the kiosk
  for (const [x, z, yaw, L] of [[CX + 13, 5, Math.PI / 2, 30], [CX - 7.5, 5, -Math.PI / 2, 30], [CX + 2.75, 20, Math.PI, 20.5]] as [number, number, number, number][]) {
    const wf = new Frame(b, x, 0, z, yaw);
    rbS(wf, SM.flat("#e6dcc4"), L, 1.8, 0.3, 0, 0, 0, { r: 0.04, rTop: 0.06, step: 1.2 });
    rbS(wf, SM.flat(SPAL.maroon), L + 0.02, 0.18, 0.32, 0, 1.62, 0, { r: 0.04, rTop: 0.06, step: 1.2 });
  }
  rb(new Frame(b, 0, 0, 0), SM.flat("#d8cfba"), 3.4, 0.45, 3.4, CX + 4.8, 0, CZ + 4.2, { r: 1.65, rTop: 0.1, step: 0.4 });
  tree(b, "neem", CX + 4.8, CZ + 4.2, 9, 5, 0.42);
  for (const [k, x, z, h] of [["neem", CX - 4, 23, 10], ["mango", CX + 9, 24, 9.5], ["neem", CX - 10, 10, 10], ["neem", CX + 17, -2, 9.5], ["mango", CX - 10, -6, 10], ["neem", CX + 16, 14, 10], ["mango", CX + 20, 8, 9]] as ["neem" | "mango", number, number, number][]) tree(b, k, x, z, h, Math.round(x * 3 + z), 0, 1);
  // ===================== build =====================
  b.build(root);
  room.build(root, false);
  winB.build(root, false);
  void smooth; void atIn; void potGeo; void blobGeo;
  return {
    root,
    update: (fr: SetFrame) => {
      const t = fr.t;
      fans.forEach((rot, i) => { rot.rotation.y = -t * (4.2 + i * 0.4) * TAU * 0.25; });
      standIns(fr, MARKS);
    },
  };
};

/** rounded box in a frame (school variant: no wobble by default) */
const rbS = (f: Frame, mat: THREE.Material, w: number, h: number, d: number, x: number, y: number, z: number, o: { r?: number; rTop?: number; tile?: number; step?: number; wob?: number } = {}) =>
  f.geo(cached(`scS${w.toFixed(3)}_${h.toFixed(3)}_${d.toFixed(3)}_${JSON.stringify(o)}`, () => roundBox(w, h, d, { step: 0.5, tile: 1, ...o })), mat, x, y, z);

/** the canteen kiosk: a yellow room with a maroon band and a wide serving hatch, the counter in front (hero prop),
 *  a blue tarp awning on steel poles, shelves of packets and jars inside, the menu board, hanging packet strips,
 *  a bench for the kids and a crate of empty bottles */
const buildCanteen = (b: Batch, heroes: THREE.Object3D, dyn: THREE.Object3D, lights: THREE.Object3D, r: () => number) => {
  void dyn;
  const kf = new Frame(b, CX, 0, CZ - 0.35, 0);            // the counter front line, facing +z
  const KW = 5.2, KD = 3.2, KH = 3.0, HW = 4.0, HY = 1.0, HH = 1.3;
  // kiosk body: back block, side piers, header above the hatch, plinth, maroon band
  rbS(kf, SM.kiosk(), KW, KH, 0.3, 0, 0, -KD + 0.15, { r: 0.04, rTop: 0.04, tile: 4, step: 0.8 });
  for (const s of [-1, 1]) rbS(kf, SM.kiosk(), (KW - HW) / 2, KH, KD, s * (KW / 2 - (KW - HW) / 4), 0, -KD / 2, { r: 0.05, rTop: 0.04, tile: 4, step: 0.8 });
  rbS(kf, SM.kiosk(), HW + 0.05, KH - HY - HH, KD, 0, HY + HH, -KD / 2, { r: 0.04, rTop: 0.04, tile: 4, step: 0.8 });
  rbS(kf, SM.kiosk(), HW + 0.05, HY, 0.25, 0, 0, -0.2, { r: 0.04, rTop: 0.03, tile: 4, step: 0.8 });
  rbS(kf, lam("scKBandM", () => ({ map: kioskBandTex() })), KW + 0.04, 0.35, KD + 0.04, 0, 0, -KD / 2, { r: 0.05, rTop: 0.02, tile: 2, step: 0.8 });
  rbS(kf, SM.flat(SPAL.maroon), KW + 0.08, 0.16, KD + 0.08, 0, KH - 0.08, -KD / 2, { r: 0.05, rTop: 0.04, step: 0.8 });
  // inside: floor, back shelves with jars and packets, a tube light, a calendar
  rbS(kf, SM.flat("#bdb6a8"), HW, 0.15, KD - 0.3, 0, 0, -KD / 2, { r: 0.02, rTop: 0.01, step: 0.8 });
  for (const y of [1.25, 1.75, 2.25]) rbS(kf, SM.wood("#7a5034"), HW - 0.2, 0.04, 0.35, 0, y, -KD + 0.5, { r: 0.01, rTop: 0.01 });
  for (let k = 0; k < 9; k++) {
    const x = -1.7 + k * 0.42, y = [1.29, 1.79, 2.29][k % 3];
    kf.geo(cached("scShelfJar", () => lathe([[0, 0], [0.09, 0], [0.1, 0.22], [0.07, 0.26], [0, 0.26]], 14)), lam("scJarC" + (k % 4), () => ({ map: jarContentTex(k % 4) })), x, y, -KD + 0.5);
    kf.geo(cached("scShelfLid", () => new THREE.CylinderGeometry(0.075, 0.075, 0.04, 14)), SM.flat("#c0392b"), x, y + 0.27, -KD + 0.5);
  }
  kf.geo(cached("scPacketsQ", () => new THREE.PlaneGeometry(0.9, 0.9)), SM.packets(), -1.4, 0.9, -KD + 0.32);
  // more stock: biscuit cartons on the top shelf, a crate of glass soda bottles, a calendar, a wall clock
  for (let k = 0; k < 5; k++) rbS(kf, SM.flat(["#c0392b", "#e67e22", "#2c3e8f", "#16a085", "#f1c40f"][k]), 0.32, 0.26, 0.24, -1.55 + k * 0.72, 2.3, -KD + 0.55, { r: 0.015, rTop: 0.015 });
  kf.geo(cached("scCalQ", () => new THREE.PlaneGeometry(0.42, 0.55)), SM.chart("calendar"), 1.55, 1.75, -KD + 0.32);
  kf.geo(cached("scClockQ2", () => new THREE.CircleGeometry(0.16, 28)), SM.clock(), 0.9, 2.45, -KD + 0.32);
  // hatch-edge packet strips; the RIGHT side runs 1.1-1.82 m (inside the 2.0 m hatch edge) so no strip hangs in front of the uncle (mark x +0.35,
  // card about ±0.3 m): at 0.6 m the inner strip covered the right half of his face in the canteen shots (v2 QA)
  for (const s of [-1, 1]) for (let k = 0; k < 3; k++) kf.geo(cached("scStrip2", () => new THREE.PlaneGeometry(0.36, 0.85).translate(0, -0.42, 0)), SM.packets(), s * (s > 0 ? 1.1 + k * 0.36 : 0.6 + k * 0.42), HY + HH - 0.02, -0.05);
  tubeLight(kf.offset(0, 0, -KD + 0.32), 0, 2.72, true, lights);
  // the counter (hero prop) with its things
  heroProp("counter", heroes, kf.m.clone(), () => {
    rbS(kf, SM.flat("#5c8aa8"), 4.2, 0.95, 0.62, 0, 0, 0.05, { r: 0.04, rTop: 0.03, step: 0.6 });
    rbS(kf, smetal("steel"), 4.3, 0.05, 0.72, 0, 0.95, 0.05, { r: 0.02, rTop: 0.015 });
    for (let x = -1.8; x <= 1.81; x += 0.6) rbS(kf, SM.flat("#4a7590"), 0.04, 0.8, 0.02, x, 0.08, 0.37, { r: 0.008, rTop: 0.008 });
    // the glass display case (samosas and patties inside)
    rbS(kf, smetal("frame"), 1.3, 0.04, 0.5, -1.05, 1.0, 0.05, { r: 0.01, rTop: 0.01 });
    for (const [w, h, d, x, y, z] of [[1.3, 0.42, 0.012, -1.05, 1.04, 0.3], [1.3, 0.42, 0.012, -1.05, 1.04, -0.2], [0.012, 0.42, 0.5, -1.7, 1.04, 0.05], [0.012, 0.42, 0.5, -0.4, 1.04, 0.05], [1.3, 0.012, 0.5, -1.05, 1.46, 0.05]] as number[][])
      kf.geo(cached(`scGlass${w}${h}${d}`, () => new THREE.BoxGeometry(w, h, d).translate(0, h / 2, 0)), smetal("glass"), x, y, z);
  });
  // samosas: in the case and on a tray on the counter; jars with red lids; kulhads; the cash box (till); kettle on a stove
  const samosa = cached("scSamosa", () => { const g = new THREE.ConeGeometry(0.06, 0.09, 3).rotateX(-Math.PI / 2).rotateY(0.3); const p = g.attributes.position as THREE.BufferAttribute; for (let i = 0; i < p.count; i++) p.setY(i, p.getY(i) * 0.7); g.computeVertexNormals(); return g.translate(0, 0.03, 0); });
  const samM = lam("scSamosaM", () => ({ color: SPAL.samosa }));
  for (let k = 0; k < 10; k++) kf.geo(samosa, samM, -1.55 + (k % 5) * 0.22, 1.05, -0.05 + Math.floor(k / 5) * 0.18, r() * 6);
  kf.geo(cached("scTray", () => lathe([[0, 0], [0.26, 0], [0.28, 0.03], [0.27, 0.035], [0, 0.01]], 22).scale(1, 1, 0.7)), smetal("steel"), -1.05, 0.995, 0.38);
  for (let k = 0; k < 7; k++) kf.geo(samosa, samM, -1.05 + (k % 4 - 1.5) * 0.11, 1.02, 0.38 + (Math.floor(k / 4) - 0.5) * 0.12, r() * 6);
  for (let k = 0; k < 4; k++) {
    kf.geo(cached("scBigJar", () => lathe([[0, 0], [0.12, 0], [0.13, 0.3], [0.1, 0.35], [0, 0.35]], 16)), lam("scJarC" + k, () => ({ map: jarContentTex(k) })), 1.35 + (k % 2) * 0.3, 1.0, -0.22 - Math.floor(k / 2) * 0.0, 0);
    kf.geo(cached("scBigLid", () => new THREE.CylinderGeometry(0.105, 0.105, 0.05, 16)), SM.flat("#c0392b"), 1.35 + (k % 2) * 0.3, 1.37, -0.22);
  }
  const kul = cached("scKulhad", () => lathe([[0, 0], [0.03, 0], [0.042, 0.08], [0.038, 0.085], [0, 0.01]], 12));
  const kulM = lam("scKulM", () => ({ map: (VM.clay() as THREE.MeshLambertMaterial).map, color: "#d08060" }));
  for (let k = 0; k < 6; k++) kf.geo(kul, kulM, 1.5 + (k % 3) * 0.1, 1.0 + Math.floor(k / 3) * 0.075, 0.25, 0, 1, 1, 1);
  for (let k = 0; k < 4; k++) kf.geo(kul, kulM, 1.2 + k * 0.1, 1.0, 0.35);
  // the till: a small enamelled cash box with a slot and a brass lock
  rbS(kf, SM.flat("#3a6a58"), 0.34, 0.12, 0.24, 0.95, 1.0, 0.05, { r: 0.015, rTop: 0.012 });
  kf.geo(cached("scSlot", () => new THREE.BoxGeometry(0.12, 0.004, 0.02)), SM.flat("#1a1a1e"), 0.95, 1.122, 0.05);
  kf.geo(cached("scLock", () => new THREE.BoxGeometry(0.03, 0.04, 0.012)), smetal("brass"), 0.95, 1.06, 0.175);
  // the kettle on a single-burner stove, the red LPG cylinder under the counter end
  rbS(kf, smetal("frame"), 0.36, 0.08, 0.3, 1.75, 1.0, -0.2, { r: 0.02, rTop: 0.015 });
  kf.geo(cached("scKettle", () => lathe([[0, 0], [0.11, 0], [0.13, 0.08], [0.11, 0.16], [0.05, 0.19], [0.05, 0.22], [0, 0.22]], 16)), smetal("steel"), 1.75, 1.08, -0.2);
  kf.geo(cached("scCyl", () => lathe([[0, 0], [0.16, 0], [0.16, 0.5], [0.12, 0.58], [0.04, 0.6], [0.04, 0.66], [0, 0.66]], 18)), SM.flat("#c0392b"), 2.35, 0, -0.35);
  // the blue tarp awning on two steel poles, packet strips at the hatch edges, the menu board on the left pier
  const aw = new THREE.BufferGeometry(), AY = KH - 0.15;
  aw.setAttribute("position", new THREE.Float32BufferAttribute([-KW / 2 - 0.3, AY, 0.05, KW / 2 + 0.3, AY, 0.05, KW / 2 + 0.3, AY - 0.55, 2.0, -KW / 2 - 0.3, AY, 0.05, KW / 2 + 0.3, AY - 0.55, 2.0, -KW / 2 - 0.3, AY - 0.55, 2.0], 3));
  aw.setAttribute("uv", new THREE.Float32BufferAttribute([0, 1, 2, 1, 2, 0, 0, 1, 2, 0, 0, 0], 2));
  aw.computeVertexNormals(); kf.geo(aw, SM.tarp());
  for (const s of [-1, 1]) kf.geo(cached("scTarpPole", () => new THREE.CylinderGeometry(0.03, 0.03, 1, 8).translate(0, 0.5, 0)), smetal("steel"), s * (KW / 2 + 0.15), 0, 1.95, 0, 1, AY - 0.55, 1);
  for (const s of [-1, 1]) kf.geo(cached("scStrip", () => new THREE.PlaneGeometry(0.42, 1.0).translate(0, -0.5, 0)), SM.packets(), s * (HW / 2 - 0.22), HY + HH, 0.25);
  const menuF = new Frame(b, CX - KW / 2 - 0.02, 0, CZ - 1.6, -Math.PI / 2);
  menuF.geo(cached("scMenuQ", () => new THREE.PlaneGeometry(0.9, 0.68)), SM.menu(), 0, 1.75, -0.02);
  kf.geo(cached("scMenuFront", () => new THREE.PlaneGeometry(0.75, 0.56)), SM.menu(), -KW / 2 + 0.2, 1.55, 0.07);
  // a bench for the kids, a crate of bottles, a dustbin
  rbS(new Frame(b, CX - 3.6, 0, CZ + 2.2, 0.2), SM.wood("#8a5a35"), 1.8, 0.05, 0.35, 0, 0.42, 0, { r: 0.02, rTop: 0.015 });
  for (const dx of [-0.75, 0.75]) rbS(new Frame(b, CX - 3.6, 0, CZ + 2.2, 0.2), SM.wood("#6a4428"), 0.06, 0.42, 0.3, dx, 0, 0, { r: 0.01, rTop: 0.01 });
  rbS(new Frame(b, CX + 3.3, 0, CZ + 0.9, 0.4), SM.flat("#c0392b"), 0.5, 0.3, 0.36, 0, 0, 0, { r: 0.03, rTop: 0.02 });
  b.add(cached("scBin2", () => lathe([[0, 0], [0.18, 0], [0.21, 0.55], [0, 0.55]], 16)), SM.flat("#2e8b57"), new THREE.Matrix4().makeTranslation(CX + 3.0, 0, CZ + 2.2));
  void chartTex; void V;
};

export const SET: SetModule = { name: "school", build, VIEWS, MARKS, POINTS, KENNEY: [], LIGHT: "interior" };
