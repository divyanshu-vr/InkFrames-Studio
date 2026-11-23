// WOOLWICH, the Royal Laboratory c. 1804-07 (owner SETS-WORLD): shot 15, "An inventor named William Congreve builds
// bigger iron ones, and names them after himself." The long whitewashed laboratory hall (the 18th-c print wc_04: tall
// windows, timber king-post trusses, rows of benches) inside a brick building by the Thames: oak benches with copper
// (spark-safe) mallets, drifts and funnels, racks of Congreve's long iron cases with their conical heads, a rack of tall
// rocket sticks, powder kegs marked "GR" with the broad arrow, sand on the floor, NO open flame (daylight only). In the
// west corner Congreve's stage: the captured MYSORE case lying on crimson velvet in an open box like a jewel (it leaves
// the box at WOOLWICH_CUE.lift: Congreve holds it from then on, the open box shows its empty bed), the 1799 broad-arrow
// crate opened in its straw, the PORTRAIT EASEL just behind the velvet table (a canvas of rockets streaking across a
// burning sky, the 1807 Lonsdale portrait's background, turned to the hall), his patent drawings pinned on the wall, a
// crate stencilled CONGREVE ROCKETS.
// Through the windows: the cobbled yard, the 1696 brick pavilion (Dutch brick, Portland stone dressings, a hipped slate
// roof), the grey Thames with a moored ship and a sailing barge, the low far bank. lab_ext frames the outside.
import * as THREE from "three";
import { Batch, roundBox, bevelExtrude, roundRectShape } from "../build";
import { ctex, paintSurface } from "../paint";
import { MirrorWater } from "../water";
import type { SetModule, SetInstance, SetCtx, SetFrame, View, V3 } from "./types";
import { at } from "../timing";
import { standIns } from "./standins";
import "./world_looks";
import { wm, wmap, addMesh, lathe, rod, TRS, V, TAU, hash, SURF, crateTex, crateGeo, broadArrow, speckle, ClothFlag } from "./world_kit";

// ---------------- layout (m): the hall runs along x, the windows in the north wall (z = -W2) ----------------
const X0 = -16, X1 = 16, W2 = 5, EAVE = 6.8, RIDGE = 10.2;
const CONG: V3 = [-10.6, 0, 0.6];
/** shot 15's set cue: the Mysore case leaves its velvet bed (Congreve holds it from here on; SCENE-C's staging has it in
 *  his hands from the shot's first frame, so the cue sits just before 15 fades in, on "An inventor") */
export const WOOLWICH_CUE = { lift: at(17, 0) - 0.15 };
/** the portrait easel, just behind the velvet table (~1 m from Congreve's spot) and turned to the hall: its canvas
 *  shows over the group from the congreve / portrait views and from the scenes' corner framings */
const EASEL = { x: -11.55, z: -1.3, yaw: 0.9 };
/** a point in the easel's frame (x across the canvas, y up, z toward the hall) -> world */
const onEasel = (x: number, y: number, z: number): V3 => {
  const c = Math.cos(EASEL.yaw), s = Math.sin(EASEL.yaw);
  return [EASEL.x + x * c + z * s, y, EASEL.z - x * s + z * c];
};

// ---------------- textures ----------------
const whitewashSurf = () => paintSurface("w_wlWhitewash", 1024, 1024, (g, h, r) => {
  g.fillStyle = "#ebe7dd"; g.fillRect(0, 0, 1024, 1024);
  for (let i = 0; i < 220; i++) {
    const x = r() * 1024, y = r() * 1024, rr = 20 + r() * 90, a = 0.03 + r() * 0.05;
    const gr = g.createRadialGradient(x, y, 0, x, y, rr); gr.addColorStop(0, r() < 0.5 ? `rgba(200,192,175,${a})` : `rgba(255,255,250,${a})`); gr.addColorStop(1, "rgba(0,0,0,0)");
    g.fillStyle = gr; g.fillRect(x - rr, y - rr, rr * 2, rr * 2);
    h.fillStyle = `rgba(${r() < 0.5 ? "255,255,255" : "0,0,0"},0.06)`; h.beginPath(); h.arc(x, y, rr * 0.6, 0, TAU); h.fill();
  }
  // brushed lime strokes, faint
  for (let i = 0; i < 300; i++) { g.fillStyle = "rgba(220,214,200,0.12)"; g.fillRect(r() * 1024, r() * 1024, 60 + r() * 120, 3); }
}, { strength: 1.4 });
/** Flemish-bond brick: red stretchers, darker burnt headers, lime mortar (1 repeat = 1.8 m x 0.9 m) */
const brickTex = () => ctex("w_wlBrick", 512, 256, (g, r) => {
  g.fillStyle = "#d8cfbf"; g.fillRect(0, 0, 512, 256);
  for (let row = 0; row < 12; row++) {
    const y = row * 21.3; let x = row % 2 ? -18 : 0, k = 0;
    while (x < 512) {
      const header = k % 2 === 1, w = header ? 26 : 54, t = 0.85 + r() * 0.25;
      const base = header ? [112, 56, 44] : [150, 78, 58];
      g.fillStyle = `rgb(${Math.round(base[0] * t)},${Math.round(base[1] * t)},${Math.round(base[2] * t)})`;
      g.fillRect(x + 2, y + 2, w - 3, 18);
      x += w; k++;
    }
  }
  for (let i = 0; i < 50; i++) { g.fillStyle = `rgba(60,40,30,${0.04 + r() * 0.06})`; g.fillRect(r() * 512, 0, 6 + r() * 14, 256); }
});
const slateTex = () => ctex("w_wlSlate", 256, 256, (g, r) => {
  g.fillStyle = "#56595f"; g.fillRect(0, 0, 256, 256);
  for (let row = 0; row < 12; row++) for (let k = 0; k < 9; k++) {
    const t = 0.85 + r() * 0.3; g.fillStyle = `rgb(${Math.round(86 * t)},${Math.round(90 * t)},${Math.round(98 * t)})`;
    g.fillRect(k * 30 + (row % 2) * 15, row * 22, 28, 20);
  }
});
const boardsTex = () => ctex("w_wlBoards", 512, 512, (g, r) => {
  g.fillStyle = "#8a6440"; g.fillRect(0, 0, 512, 512);
  for (let k = 0; k < 8; k++) {
    const x = k * 64, t = 0.85 + r() * 0.25;
    g.fillStyle = `rgb(${Math.round(150 * t)},${Math.round(108 * t)},${Math.round(70 * t)})`; g.fillRect(x + 1, 0, 62, 512);
    for (let i = 0; i < 14; i++) { g.strokeStyle = `rgba(90,60,30,${0.1 + r() * 0.15})`; g.lineWidth = 1 + r() * 2; g.beginPath(); const xx = x + 4 + r() * 56; g.moveTo(xx, 0); g.lineTo(xx + (r() - 0.5) * 8, 512); g.stroke(); }
    g.fillStyle = "rgba(40,24,12,0.8)"; g.fillRect(x, 0, 2, 512);
    g.fillRect(x, r() * 512, 64, 2);
  }
  // scattered sand (the powder-room rule)
  for (let i = 0; i < 1600; i++) { g.fillStyle = `rgba(214,196,150,${0.2 + r() * 0.3})`; g.fillRect(r() * 512, r() * 512, 1.5, 1.5); }
});
const kegTex = () => ctex("w_wlKeg", 512, 256, (g, r) => {
  g.fillStyle = "#6a4e34"; g.fillRect(0, 0, 512, 256);
  for (let i = 0; i < 40; i++) { g.fillStyle = `rgba(40,26,14,${0.1 + r() * 0.15})`; g.fillRect(r() * 512, 0, 2 + r() * 3, 256); }
  g.fillStyle = "rgba(236,226,206,0.92)"; g.font = "bold 70px Georgia, serif"; g.textAlign = "center"; g.textBaseline = "middle";
  g.fillText("GR", 128, 120); broadArrow(g, 128, 200, 70, "rgba(236,226,206,0.92)");
  g.fillText("GR", 384, 120); broadArrow(g, 384, 200, 70, "rgba(236,226,206,0.92)");
});
/** the portrait in progress: a dark blue night sky over a burning shoreline with rockets streaking across (no figure) */
const canvasTex = () => ctex("w_wlCanvas", 512, 704, (g, r) => {
  const sky = g.createLinearGradient(0, 0, 0, 704); sky.addColorStop(0, "#1c2440"); sky.addColorStop(0.6, "#4a3446"); sky.addColorStop(0.8, "#c8643a"); sky.addColorStop(1, "#3a2620");
  g.fillStyle = sky; g.fillRect(0, 0, 512, 704);
  for (let i = 0; i < 30; i++) { g.fillStyle = `rgba(255,${120 + r() * 80},60,${0.15 + r() * 0.2})`; g.beginPath(); g.ellipse(r() * 512, 560 + r() * 60, 30 + r() * 60, 10 + r() * 20, 0, 0, TAU); g.fill(); }
  g.fillStyle = "#2a1e1a"; g.beginPath(); g.moveTo(0, 600); for (let x = 0; x <= 512; x += 32) g.lineTo(x, 590 - r() * 30); g.lineTo(512, 704); g.lineTo(0, 704); g.closePath(); g.fill();
  for (let k = 0; k < 7; k++) {
    const x0 = r() * 200, y0 = 560 - r() * 60, x1 = 280 + r() * 240, y1 = 80 + r() * 260;
    const gr = g.createLinearGradient(x0, y0, x1, y1); gr.addColorStop(0, "rgba(255,180,90,0)"); gr.addColorStop(0.85, "rgba(255,200,120,0.9)"); gr.addColorStop(1, "rgba(255,250,220,1)");
    g.strokeStyle = gr; g.lineWidth = 5; g.beginPath(); g.moveTo(x0, y0); g.quadraticCurveTo((x0 + x1) / 2, y1 - 80, x1, y1); g.stroke();
  }
  // the unpainted lower-left corner where the sitter will stand (primed canvas), brush marks
  g.fillStyle = "#d9cbb0"; g.beginPath(); g.moveTo(40, 704); g.lineTo(40, 300); g.quadraticCurveTo(150, 240, 250, 320); g.lineTo(300, 704); g.closePath(); g.fill();
  for (let i = 0; i < 50; i++) { g.fillStyle = "rgba(255,255,255,0.05)"; g.fillRect(r() * 512, r() * 704, 30 + r() * 50, 3); }
});
/** a pinned patent drawing: an engraved diagram on cream paper (a whale-rocket harpoon, a perpetual-motion wheel, a
 *  rocket carriage) — line art only, no lettering */
const drawingTex = (kind: number) => ctex("w_wlDrawing" + kind, 384, 512, (g, r) => {
  g.fillStyle = "#ece0c2"; g.fillRect(0, 0, 384, 512);
  g.strokeStyle = "#3b2a1e"; g.lineWidth = 3; g.strokeRect(16, 16, 352, 480);
  g.lineWidth = 2.5;
  if (kind === 0) { // a harpoon rocket
    g.beginPath(); g.moveTo(60, 380); g.lineTo(300, 140); g.stroke();
    g.beginPath(); g.moveTo(300, 140); g.lineTo(330, 110); g.lineTo(310, 160); g.closePath(); g.stroke();
    g.strokeRect(150, 240, 70, 40);
    for (let k = 0; k < 6; k++) { g.beginPath(); g.arc(80 + k * 40, 430, 14, 0, TAU); g.stroke(); }
  } else if (kind === 1) { // a wheel with weights (perpetual motion)
    g.beginPath(); g.arc(192, 240, 120, 0, TAU); g.stroke(); g.beginPath(); g.arc(192, 240, 12, 0, TAU); g.stroke();
    for (let k = 0; k < 8; k++) { const a = (k / 8) * TAU; g.beginPath(); g.moveTo(192, 240); g.lineTo(192 + Math.cos(a) * 120, 240 + Math.sin(a) * 120); g.stroke(); g.beginPath(); g.arc(192 + Math.cos(a) * 130, 240 + Math.sin(a) * 130, 10, 0, TAU); g.stroke(); }
    g.strokeRect(150, 380, 84, 90);
  } else { // a rocket on a carriage frame
    g.strokeRect(60, 300, 260, 30);
    g.beginPath(); g.moveTo(80, 330); g.lineTo(60, 440); g.moveTo(300, 330); g.lineTo(320, 440); g.stroke();
    g.beginPath(); g.moveTo(80, 300); g.lineTo(330, 120); g.stroke();
    g.beginPath(); g.moveTo(330, 120); g.lineTo(350, 95); g.lineTo(345, 130); g.closePath(); g.stroke();
  }
  g.globalAlpha = 0.4; for (let k = 40; k < 480; k += 9) { g.beginPath(); g.moveTo(30, k); g.lineTo(60, k); g.stroke(); } g.globalAlpha = 1;
  for (let i = 0; i < 40; i++) { g.fillStyle = `rgba(150,110,60,${0.05 + r() * 0.08})`; g.beginPath(); g.arc(r() * 384, r() * 512, 2 + r() * 6, 0, TAU); g.fill(); }
});
const velvetTex = () => ctex("w_wlVelvet", 256, 256, (g, r) => {
  const gr = g.createRadialGradient(128, 128, 10, 128, 128, 180); gr.addColorStop(0, "#b0283a"); gr.addColorStop(1, "#5e0e1c");
  g.fillStyle = gr; g.fillRect(0, 0, 256, 256);
  for (let i = 0; i < 400; i++) { g.fillStyle = `rgba(255,120,140,${0.03 + r() * 0.04})`; g.fillRect(r() * 256, r() * 256, 1, 8); }
});
/** where the case lay: the velvet's nap pressed flat (a darker soft-edged trough, transparent round it) */
const pressTex = () => ctex("w_wlVelvetPress", 256, 64, (g) => {
  const gr = g.createLinearGradient(0, 0, 0, 64); gr.addColorStop(0, "rgba(40,4,12,0)"); gr.addColorStop(0.5, "rgba(40,4,12,0.55)"); gr.addColorStop(1, "rgba(40,4,12,0)");
  g.fillStyle = gr; g.beginPath(); g.ellipse(128, 32, 124, 30, 0, 0, TAU); g.fill();
});
const thamesTex = () => ctex("w_wlFarBank", 1024, 256, (g, r) => {
  g.fillStyle = "#7d8a78"; g.fillRect(0, 120, 1024, 136);
  for (let i = 0; i < 40; i++) { g.fillStyle = r() < 0.5 ? "#6d7b68" : "#8a967f"; g.beginPath(); g.ellipse(r() * 1024, 120 + r() * 10, 30 + r() * 60, 12 + r() * 16, 0, 0, TAU); g.fill(); }
  // a windmill and a church tower on the far bank (Essex marsh)
  g.fillStyle = "#5e6158"; g.fillRect(700, 70, 14, 60); g.beginPath(); g.moveTo(700, 70); g.lineTo(707, 52); g.lineTo(714, 70); g.fill();
  g.fillStyle = "#6a6a62"; g.fillRect(300, 80, 22, 50); g.strokeStyle = "#5a5a52"; g.lineWidth = 4; g.beginPath(); g.moveTo(290, 70); g.lineTo(332, 110); g.moveTo(332, 70); g.lineTo(290, 110); g.stroke();
  g.clearRect(0, 0, 1024, 52);
});

// ---------------- views / marks / points ----------------
const VIEWS: Record<string, View> = {
  /** the laboratory hall from the east end: benches both sides, the trusses, the tall windows (left), Congreve's corner */
  lab_wide: { pos: [13.5, 2.6, 2.6], look: [-6, 1.6, -0.6], fov: 50 },
  /** Congreve with the Mysore tube (slow push; near-hold while he poses): the velvet case, the easel and drawings behind */
  congreve: { pos: [-6.9, 1.62, 2.4], look: [-10.9, 1.38, 0.1], fov: 40 },
  /** the portrait sitting: Congreve posing, the painter at the easel (the canvas toward the lens, over the velvet table) */
  portrait: { pos: [-5.6, 1.5, 2.9], look: [-10.9, 1.45, -0.5], fov: 44 },
  /** outside: the brick laboratory by the grey Thames (the yard, the pavilion, the moored ship) */
  lab_ext: { pos: [-4, 3.4, -96], look: [-6, 6.8, -8], fov: 48 },
};
const MARKS: Record<string, V3> = { congreve: CONG, painter: onEasel(0.85, 0, 0.75), hand1: [-1.5, 0, -3.1], hand2: [4.2, 0, 3.0] };
const POINTS: Record<string, V3> = {
  /** the 1799 crate (opened, straw), the easel (canvas centre), the Mysore case on its velvet, the stencilled crate */
  crate: [-12.6, 0, -1.8], easel: onEasel(0, 1.72, 0.15), mysoreTube: [-11.6, 0.94, -0.4], stencil: [4.9, 0.55, 3.55],
  /** the window light (dust motes), the pavilion outside */
  window: [-7, 2.6, -4.8], pavilion: [-24, 6, -30],
};

// ---------------- build ----------------
const build = (_ctx: SetCtx): SetInstance => {
  const root = new THREE.Group(), b = new Batch();
  /** the Mysore case in its box: its own group (hidden from WOOLWICH_CUE.lift) */
  const tube = new THREE.Group(); root.add(tube);
  const ww = whitewashSurf();
  const wash = wmap("wlWash", () => { const t = ww.map.clone(); t.repeat.set(3, 1); t.needsUpdate = true; return t; }, SURF.plaster, { normalMap: ww.normalMap, normalScale: new THREE.Vector2(0.5, 0.5) });
  const timber = wm("wlTimber", "#6b4a32", SURF.wood), timberD = wm("wlTimberD", "#4e3422", SURF.wood);
  const brick = wmap("wlBrick", brickTex, SURF.stone), stone = wm("wlPortland", "#e3dccb", SURF.stone);
  const floorM = wmap("wlBoards", () => { const t = boardsTex().clone(); t.repeat.set(8, 3); t.needsUpdate = true; return t; }, SURF.wood);
  // ---- the hall: floor, walls with window openings, a tarred dado, king-post trusses, purlins and boarded roof ----
  b.add(new THREE.PlaneGeometry(X1 - X0, 2 * W2).rotateX(-Math.PI / 2).translate(0, 0, 0), floorM);
  const winX = [-12.5, -7.5, -2.5, 2.5, 7.5, 12.5], WW = 2.0, S0 = 1.15, S1 = 4.6;
  // north wall (with the windows) as pieces; south and end walls solid
  const wallPiece = (x0: number, x1: number, y0: number, y1: number, z: number, face: 1 | -1) => {
    const g = new THREE.PlaneGeometry(x1 - x0, y1 - y0); if (face < 0) g.rotateY(Math.PI); g.translate((x0 + x1) / 2, (y0 + y1) / 2, z);
    const uv = g.attributes.uv as THREE.BufferAttribute; for (let i = 0; i < uv.count; i++) uv.setXY(i, (x0 + uv.getX(i) * (x1 - x0)) / 4, (y0 + uv.getY(i) * (y1 - y0)) / 4);
    return g;
  };
  let xa = X0;
  for (const wx of winX) { b.add(wallPiece(xa, wx - WW / 2, 0, EAVE, -W2, 1), wash); b.add(wallPiece(wx - WW / 2, wx + WW / 2, 0, S0, -W2, 1), wash); b.add(wallPiece(wx - WW / 2, wx + WW / 2, S1, EAVE, -W2, 1), wash); xa = wx + WW / 2; }
  b.add(wallPiece(xa, X1, 0, EAVE, -W2, 1), wash);
  b.add(wallPiece(X0, X1, 0, EAVE, W2, -1), wash);
  for (const [x, s] of [[X0, 1], [X1, -1]] as [number, number][]) { const g = new THREE.PlaneGeometry(2 * W2, RIDGE).rotateY(s * Math.PI / 2).translate(x, RIDGE / 2, 0); b.add(g, wash); }
  // the window reveals, frames and glazing bars (the glass itself is open air: the view outside renders through)
  const frame = wm("wlFrame", "#f0ece2", { rough: 0.5, spec: 0.04 });
  for (const wx of winX) {
    for (const [x0, x1] of [[wx - WW / 2 - 0.08, wx - WW / 2 + 0.06], [wx + WW / 2 - 0.06, wx + WW / 2 + 0.08]]) b.add(roundBox([x0, S0, -W2 - 0.5], [x1, S1, -W2 + 0.04], 0.01), frame);
    b.add(roundBox([wx - WW / 2, S0 - 0.06, -W2 - 0.5], [wx + WW / 2, S0 + 0.04, -W2 + 0.18], 0.01), frame);          // the sill
    b.add(roundBox([wx - WW / 2, S1 - 0.04, -W2 - 0.5], [wx + WW / 2, S1 + 0.06, -W2 + 0.04], 0.01), frame);
    for (const k of [1, 2]) b.add(roundBox([wx - WW / 2 + (k * WW) / 3 - 0.02, S0, -W2 - 0.26], [wx - WW / 2 + (k * WW) / 3 + 0.02, S1, -W2 - 0.22], 0.006), frame);
    for (const k of [1, 2, 3, 4, 5]) b.add(roundBox([wx - WW / 2, S0 + (k * (S1 - S0)) / 6 - 0.02, -W2 - 0.26], [wx + WW / 2, S0 + (k * (S1 - S0)) / 6 + 0.02, -W2 - 0.22], 0.006), frame);
    b.add(roundBox([wx - WW / 2, (S0 + S1) / 2 - 0.035, -W2 - 0.3], [wx + WW / 2, (S0 + S1) / 2 + 0.035, -W2 - 0.18], 0.008), frame); // the meeting rail
  }
  // a tarred dado (lower wall) all round and a timber wall plate
  const tar = wm("wlTar", "#2e2724", { rough: 0.6, spec: 0.04 });
  b.add(new THREE.BoxGeometry(X1 - X0, 0.9, 0.04).translate(0, 0.45, W2 - 0.03), tar);
  for (const [x0, x1] of [[X0, winX[0] - WW / 2], ...winX.slice(0, -1).map((x, i) => [x + WW / 2, winX[i + 1] - WW / 2]), [winX[5] + WW / 2, X1]]) b.add(new THREE.BoxGeometry(x1 - x0, 0.9, 0.04).translate((x0 + x1) / 2, 0.45, -W2 + 0.03), tar);
  for (const z of [-W2 + 0.15, W2 - 0.15]) b.add(new THREE.BoxGeometry(X1 - X0, 0.3, 0.3).translate(0, EAVE - 0.15, z), timber);
  // roof: boarded slopes inside, king-post trusses every 4 m, purlins and a ridge beam
  const pitch = Math.atan2(RIDGE - EAVE, W2), slope = Math.hypot(RIDGE - EAVE, W2);
  for (const s of [-1, 1]) { const g = new THREE.PlaneGeometry(X1 - X0, slope + 0.4); g.rotateX(Math.PI / 2 + s * (Math.PI / 2 - pitch)); g.translate(0, (EAVE + RIDGE) / 2 + 0.05, s * W2 / 2); b.add(g, wm("wlRoofBoards", "#7a5a3c", SURF.wood, { side: THREE.DoubleSide })); }
  for (let x = X0 + 2; x < X1; x += 4) {
    b.add(new THREE.BoxGeometry(0.3, 0.32, 2 * W2).translate(x, EAVE, 0), timber);                                        // tie beam
    b.add(new THREE.BoxGeometry(0.24, RIDGE - EAVE, 0.24).translate(x, (EAVE + RIDGE) / 2, 0), timber);                 // king post
    for (const s of [-1, 1]) {
      b.add(rod(V(x, EAVE + 0.1, s * (W2 - 0.1)), V(x, RIDGE - 0.1, 0), 0.14, 0.14, 4), timber);                         // principal rafters
      b.add(rod(V(x, EAVE + 0.1, 0), V(x, EAVE + 1.8, s * 2.4), 0.09, 0.09, 4), timberD);                                // struts
    }
  }
  for (const [y, z] of [[RIDGE - 0.15, 0], [EAVE + 1.2, -3.5], [EAVE + 1.2, 3.5], [EAVE + 2.3, -1.8], [EAVE + 2.3, 1.8]]) b.add(new THREE.BoxGeometry(X1 - X0, 0.2, 0.18).translate(0, y, z), timberD);
  // ---- the benches (oak) along both walls with copper tools, iron cases, cartridges, scales ----
  const oak = wm("wlOak", "#9c7a4f", SURF.wood), copper = wm("wlCopper", "#b87333", SURF.copper), iron = wm("wlIron", "#3b3633", { metal: 0.3, rough: 0.6 });
  const paperM = wm("wlPaper", "#e6dcc4", SURF.paint);
  const bench = (x0: number, x1: number, z: number, dz: number) => {
    b.add(roundBox([x0, 0.86, z - dz / 2], [x1, 0.92, z + dz / 2], 0.015), oak);
    for (const x of [x0 + 0.1, x1 - 0.1]) for (const zz of [z - dz / 2 + 0.08, z + dz / 2 - 0.08]) b.add(roundBox([x - 0.05, 0, zz - 0.05], [x + 0.05, 0.86, zz + 0.05], 0.01), oak);
    b.add(roundBox([x0 + 0.1, 0.2, z - dz / 2 + 0.1], [x1 - 0.1, 0.24, z + dz / 2 - 0.1], 0.01), oak);
  };
  const congreveCase = (x: number, y: number, z: number, yaw: number, L = 1.1) => {
    const m = TRS(x, y, z, 0, yaw, 0);
    b.add(rod(V(-L / 2, 0.075, 0), V(L / 2 - 0.25, 0.075, 0), 0.075, 0.075, 14), iron, m);
    b.add(lathe([[0.075, 0], [0.06, 0.12], [0.02, 0.24], [0, 0.26]], 14).rotateZ(-Math.PI / 2).translate(L / 2 - 0.25, 0.075, 0), iron, m);
    for (const k of [0.2, 0.5]) b.add(new THREE.TorusGeometry(0.078, 0.01, 4, 14).rotateY(Math.PI / 2).translate(-L / 2 + k * L, 0.075, 0), wm("wlBand", "#2a2624", SURF.iron), m);
  };
  for (const [x0, x1] of [[-6, -1], [0.5, 6], [7.2, 13]] as [number, number][]) { bench(x0, x1, -W2 + 0.75, 0.9); bench(x0, x1, W2 - 0.75, 0.9); }
  for (let k = 0; k < 9; k++) {
    const xs = [-5.4, -3.9, -2.2, 1.2, 2.8, 4.6, 7.9, 9.6, 11.4][k];
    congreveCase(xs, 0.92, -W2 + 0.75 + (k % 2 ? 0.18 : -0.12), (k % 3 - 1) * 0.12);
    // copper mallets, drifts (ramming rods) and funnels on the south benches
    const zs = W2 - 0.75;
    b.add(rod(V(xs - 0.2, 0.96, zs - 0.2), V(xs + 0.25, 0.96, zs - 0.1), 0.022, 0.022, 8), wm("wlHandle", "#7a5a3a", SURF.wood));
    b.add(new THREE.CylinderGeometry(0.07, 0.07, 0.16, 14).rotateZ(Math.PI / 2).translate(xs + 0.3, 0.96, zs - 0.09), copper);
    b.add(rod(V(xs - 0.4, 0.94, zs + 0.15), V(xs + 0.5, 0.94, zs + 0.2), 0.018, 0.018, 8), copper);
    if (k % 2) b.add(lathe([[0.012, 0], [0.012, 0.08], [0.09, 0.2], [0.09, 0.22], [0.0, 0.22]], 16).translate(xs + 0.1, 0.92, zs + 0.05), copper);
    else for (let c = 0; c < 4; c++) b.add(rod(V(xs - 0.3 + c * 0.09, 0.95, zs + 0.18), V(xs - 0.3 + c * 0.09, 0.95, zs + 0.38), 0.03, 0.03, 8), paperM);
  }
  // two long central work tables down the hall (Congreve's corner stays clear): cases, cartridges, sacks, mallets
  for (const [x0, x1] of [[-4.5, 2.5], [4.2, 12.5]] as [number, number][]) {
    bench(x0, x1, 0, 1.3);
    for (let x = x0 + 0.5; x < x1 - 0.4; x += 1.25) {
      const k = Math.round(x * 7);
      if (k % 3 === 0) congreveCase(x, 0.92, -0.25, 0.1, 1.0);
      else if (k % 3 === 1) for (let c = 0; c < 5; c++) b.add(rod(V(x - 0.25 + c * 0.11, 0.95, 0.1), V(x - 0.25 + c * 0.11, 0.95, 0.4), 0.032, 0.032, 8), paperM);
      else { b.add(new THREE.SphereGeometry(0.28, 10, 8).scale(1, 0.85, 0.75).translate(x, 1.12, 0.25), wm("wlSack", "#9a8258", SURF.cloth)); b.add(new THREE.CylinderGeometry(0.06, 0.12, 0.14, 8).translate(x, 1.4, 0.25), wm("wlSack", "#9a8258", SURF.cloth)); }
      b.add(rod(V(x + 0.2, 0.94, -0.45), V(x + 0.55, 0.94, -0.4), 0.02, 0.02, 6), wm("wlHandle", "#7a5a3a", SURF.wood));
      b.add(new THREE.CylinderGeometry(0.06, 0.06, 0.14, 12).rotateZ(Math.PI / 2).translate(x + 0.6, 0.94, -0.4), copper);
    }
  }
  for (const [x, z] of [[3.3, -0.4], [3.6, 0.5], [-5.4, -1.6]] as [number, number][]) { b.add(new THREE.SphereGeometry(0.34, 10, 8).scale(1, 0.95, 0.8).translate(x, 0.3, z), wm("wlSack", "#9a8258", SURF.cloth)); b.add(new THREE.CylinderGeometry(0.07, 0.14, 0.18, 8).translate(x, 0.66, z), wm("wlSack", "#9a8258", SURF.cloth)); }
  // a ladder against the south wall and a block and tackle hanging from a tie beam
  for (const s2 of [-0.25, 0.25]) b.add(rod(V(9.5 + s2, 0, W2 - 0.7), V(9.5 + s2, 4.6, W2 - 0.12), 0.035, 0.035, 6), timberD);
  for (let k = 1; k < 12; k++) b.add(rod(V(9.25, k * 0.38, W2 - 0.7 + k * 0.05), V(9.75, k * 0.38, W2 - 0.7 + k * 0.05), 0.022, 0.022, 5), timberD);
  b.add(rod(V(6, EAVE - 0.15, 0.4), V(6, 3.4, 0.4), 0.018, 0.018, 5), wm("wlRope", "#8a6a44", SURF.cloth));
  b.add(new THREE.SphereGeometry(0.16, 10, 8).scale(0.8, 1.2, 0.6).translate(6, 3.3, 0.4), timberD);
  b.add(new THREE.TorusGeometry(0.1, 0.025, 6, 12, Math.PI * 1.4).translate(6, 3.05, 0.4), wm("wlHook", "#2e2c2a", SURF.iron));
  // a balance scale on the south bench
  b.add(rod(V(9.0, 0.92, W2 - 0.8), V(9.0, 1.35, W2 - 0.8), 0.02, 0.02, 8), copper);
  b.add(rod(V(8.7, 1.33, W2 - 0.8), V(9.3, 1.33, W2 - 0.8), 0.012, 0.012, 6), copper);
  for (const x of [8.7, 9.3]) b.add(lathe([[0.1, 0], [0.11, 0.02], [0, 0.03]], 16).translate(x, 1.12, W2 - 0.8), copper);
  // a rack of tall rocket sticks against the east end wall, and a rack of finished cases
  for (let k = 0; k < 14; k++) b.add(rod(V(X1 - 0.6, 0.02, -3.6 + k * 0.32), V(X1 - 0.2, 4.6, -3.7 + k * 0.32), 0.03, 0.025, 6), wm("wlSticks", "#c9a36a", SURF.wood));
  for (let r = 0; r < 3; r++) { b.add(roundBox([-15.2, 0.6 + r * 0.55, 1.6], [-14.2, 0.64 + r * 0.55, 4.4], 0.01), oak); for (let k = 0; k < 6; k++) congreveCase(-14.7, 0.64 + r * 0.55, 1.9 + k * 0.45, Math.PI / 2, 0.9); }
  // powder kegs (GR + broad arrow), copper-hooped
  const kegM = wmap("wlKeg", kegTex, SURF.wood), hoopM = wm("wlHoop", "#b87333", SURF.copper);
  for (const [x, z, s] of [[-0.2, -3.4, 1], [0.6, -3.6, 0.9], [-0.1, -2.75, 0.95], [6.6, 3.6, 1], [6.6, 2.9, 0.9], [-13.6, 3.6, 1]] as [number, number, number][]) {
    b.add(lathe([[0.27 * s, 0], [0.32 * s, 0.2 * s], [0.34 * s, 0.38 * s], [0.32 * s, 0.56 * s], [0.27 * s, 0.76 * s]], 20).translate(x, 0, z), kegM);
    b.add(new THREE.CircleGeometry(0.27 * s, 20).rotateX(-Math.PI / 2).translate(x, 0.76 * s, z), wm("wlKegTop", "#5a4028", SURF.wood));
    for (const h of [0.08, 0.68]) b.add(new THREE.TorusGeometry(0.29 * s, 0.012, 4, 20).rotateX(Math.PI / 2).translate(x, h * s, z), hoopM);
  }
  // ---- Congreve's corner (west): the velvet case with the Mysore tube, the 1799 crate in its straw, the easel ----
  {
    const mahog = wm("wlMahogany", "#5a2a1c", { rough: 0.35, spec: 0.05 });
    const tx = -11.6, tz = -0.4;
    b.add(lathe([[0, 0], [0.22, 0], [0.18, 0.06], [0.06, 0.12], [0.05, 0.7], [0.1, 0.74], [0, 0.74]], 18).translate(tx, 0, tz), mahog);
    b.add(roundBox([tx - 0.5, 0.74, tz - 0.32], [tx + 0.5, 0.8, tz + 0.32], 0.02), mahog);
    // the open box: a walnut case (floor and four thin walls) filled with a crimson velvet cushion nearly to the rim,
    // the lid propped open behind
    const walnut = wm("wlBox", "#3e2416", { rough: 0.4, spec: 0.05 });
    b.add(roundBox([tx - 0.38, 0.8, tz - 0.16], [tx + 0.38, 0.866, tz + 0.16], 0.01), walnut);
    for (const [x0, x1, z0, z1] of [[-0.38, 0.38, 0.142, 0.16], [-0.38, 0.38, -0.16, -0.142], [-0.38, -0.362, -0.142, 0.142], [0.362, 0.38, -0.142, 0.142]]) {
      b.add(roundBox([tx + x0, 0.85, tz + z0], [tx + x1, 0.9, tz + z1], 0.004), walnut);
    }
    b.add(roundBox([tx - 0.364, 0.855, tz - 0.144], [tx + 0.364, 0.885, tz + 0.144], 0.012), wmap("wlVelvet", velvetTex, SURF.velvet));
    b.add(roundBox([tx - 0.38, 0.88, tz - 0.2], [tx + 0.38, 0.9, tz - 0.16], 0.004).rotateX(0).translate(0, 0, 0), wm("wlBox", "#3e2416", { rough: 0.4, spec: 0.05 }));
    const lid = roundBox([-0.38, 0, -0.01], [0.38, 0.32, 0.01], 0.006); lid.rotateX(-0.35); lid.translate(tx, 0.9, tz - 0.17);
    b.add(lid, wmap("wlVelvet", velvetTex, SURF.velvet));
    // the bed the case lies in: two velvet chocks and the pressed nap where it lay (seen once it is lifted out)
    for (const k of [-0.11, 0.11]) b.add(roundBox([tx + k - 0.025, 0.884, tz - 0.055], [tx + k + 0.025, 0.902, tz + 0.055], 0.008), wmap("wlVelvet", velvetTex, SURF.velvet));
    b.add(new THREE.PlaneGeometry(0.36, 0.09).rotateX(-Math.PI / 2).translate(tx, 0.8885, tz), wmap("wlVelvetPress", pressTex, SURF.velvet, { transparent: true, depthWrite: false }));
    // the Mysore case: a short rusty hammered-iron tube with remnants of its coir lashing (its own group: it leaves
    // the box at WOOLWICH_CUE.lift)
    const rust = wm("wlRust", "#5e3a26", { metal: 0.2, rough: 0.75 }), coir = wm("wlCoir", "#8a6a44", SURF.cloth);
    addMesh(tube, rod(V(tx - 0.16, 0.93, tz), V(tx + 0.16, 0.93, tz), 0.042, 0.042, 16), rust);
    for (const k of [-0.1, -0.06, 0.08]) addMesh(tube, new THREE.TorusGeometry(0.045, 0.006, 4, 16).rotateY(Math.PI / 2).translate(tx + k, 0.93, tz), coir);
    // the 1799 crate, opened, straw spilling, its lid leaning on it
    const crateM = wmap("w_crateSide", () => crateTex("seringa", { arrow: true }), SURF.wood), cg = crateGeo(1.2, 0.8, 0.72);
    b.add(cg.box, crateM, TRS(-12.6, 0, -1.8, 0, 0.3, 0));
    b.add(cg.lid, crateM, TRS(-11.9, 0.0, -2.3, 0.0, 0.3, 1.25));
    b.add(new THREE.SphereGeometry(0.5, 12, 8).scale(1.1, 0.3, 0.7).translate(-12.6, 0.66, -1.8), wm("wlStraw", "#c9a454", SURF.cloth));
    // the easel with its canvas (the sky of rockets) turned toward the hall, just behind the velvet table: an A-frame
    // whose two front legs lean back, the canvas resting on the ledge in front of them (leaning with them), a clamp
    // at its top, a back leg; a palette and brushes on a stool at its side
    const em = TRS(EASEL.x, 0, EASEL.z, 0, EASEL.yaw, 0), lean = Math.atan2(0.35, 2.62);
    for (const s of [-1, 1]) b.add(rod(V(s * 0.5, 0, 0.3), V(s * 0.13, 2.62, -0.05), 0.03, 0.024, 6), timber, em);
    b.add(rod(V(0, 0, -0.62), V(0, 2.3, -0.04), 0.03, 0.024, 6), timber, em);
    const zOn = (y: number) => 0.36 - 0.1336 * y;   // the canvas plane (6 cm in front of the legs' axis)
    b.add(roundBox([-0.64, 0.9, zOn(0.93) - 0.05], [0.64, 0.96, zOn(0.93) + 0.08], 0.01), timber, em);
    b.add(roundBox([-0.05, 2.43, zOn(2.47) - 0.05], [0.05, 2.52, zOn(2.47) + 0.05], 0.01), timber, em);
    b.add(new THREE.BoxGeometry(1.14, 1.54, 0.035).rotateX(-lean).translate(0, 1.72, zOn(1.72)), wm("wlCanvasBack", "#c9b896", SURF.cloth), em);
    b.add(new THREE.PlaneGeometry(1.1, 1.5).rotateX(-lean).translate(0, 1.72, zOn(1.72) + 0.019), wmap("wlCanvas", canvasTex, SURF.cloth), em);
    const st = onEasel(0.95, 0, 0.1);
    b.add(roundCylLike(st[0], 0.55, st[2]), wm("wlStool", "#6b4a32", SURF.wood));
    b.add(new THREE.CylinderGeometry(0.2, 0.2, 0.012, 20).scale(1, 1, 0.7).translate(st[0], 0.58, st[2]), wm("wlPalette", "#a8865a", SURF.wood));
    for (const [c, dx] of [["#c23a2c", -0.08], ["#e8c84a", 0.0], ["#2c4c8c", 0.08], ["#f2efe6", 0.03]] as [string, number][]) b.add(new THREE.SphereGeometry(0.025, 8, 6).scale(1, 0.4, 1).translate(st[0] + dx, 0.595, st[2] + dx * 0.5), wm("wlPaint" + c, c, { rough: 0.3, spec: 0.05 }));
    // the patent drawings pinned on the west end wall and the south wall behind the corner
    for (const [k, x, y, z, ry] of [[0, X0 + 0.02, 2.6, -1.4, Math.PI / 2], [1, X0 + 0.02, 2.5, 0.2, Math.PI / 2], [2, X0 + 0.02, 2.65, 1.8, Math.PI / 2], [1, -9.4, 2.7, W2 - 0.02, Math.PI], [0, -11.0, 2.6, W2 - 0.02, Math.PI]] as [number, number, number, number, number][]) {
      b.add(new THREE.PlaneGeometry(0.72, 0.96).rotateY(ry).translate(x, y, z), wmap("wlDrawing" + k, () => drawingTex(k), SURF.paint));
    }
  }
  // the crate a hand is stencilling: CONGREVE ROCKETS (fresh black stencil), a stencil plate and a pot of paint
  {
    const cm = wmap("w_crateCongreve", () => crateTex("congreve", { arrow: true, text: "CONGREVE ROCKETS" }), SURF.wood), cg = crateGeo(1.3, 0.85, 0.75);
    b.add(cg.box, cm, TRS(4.9, 0, 3.75, 0, Math.PI, 0)); b.add(cg.lid, cm, TRS(4.9, 0, 3.75, 0, Math.PI, 0));
    b.add(lathe([[0, 0], [0.08, 0], [0.09, 0.14], [0, 0.14]], 14).translate(5.8, 0, 3.2), wm("wlPaintPot", "#3a3532", SURF.iron));
  }
  // ---- outside: the yard, the 1696 pavilion, the Thames, a moored ship and a barge, the far bank ----
  b.add(new THREE.PlaneGeometry(200, 60).rotateX(-Math.PI / 2).translate(0, -0.05, -32), wm("wlYard", "#8e8a80", SURF.stone));
  // the hall's own brick shell (seen from the yard): an outer skin with stone window surrounds, a slate roof
  {
    // the north facade outside: brick round the window openings (stone surrounds, keystones, dark glazing seen from
    // outside only), a stone plinth and cornice, three chimney stacks on the ridge
    const zo = -W2 - 0.52, outer = (x0: number, x1: number, y0: number, y1: number) => b.add(wallPiece(x0, x1, y0, y1, zo, -1), brick);
    let xo = X0 - 0.3;
    for (const wx of winX) { outer(xo, wx - WW / 2, -0.05, EAVE + 0.25); outer(wx - WW / 2, wx + WW / 2, -0.05, S0); outer(wx - WW / 2, wx + WW / 2, S1, EAVE + 0.25); xo = wx + WW / 2; }
    outer(xo, X1 + 0.3, -0.05, EAVE + 0.25);
    const glassOut = wm("wlGlassOut", "#3c4650", { rough: 0.15, spec: 0.07 });
    for (const wx of winX) {
      b.add(new THREE.PlaneGeometry(WW, S1 - S0).rotateY(Math.PI).translate(wx, (S0 + S1) / 2, zo + 0.18), glassOut);
      for (const [x0, x1] of [[wx - WW / 2 - 0.25, wx - WW / 2], [wx + WW / 2, wx + WW / 2 + 0.25]]) b.add(roundBox([x0, S0 - 0.1, zo - 0.08], [x1, S1 + 0.1, zo + 0.02], 0.02), stone);
      b.add(roundBox([wx - WW / 2 - 0.3, S1, zo - 0.1], [wx + WW / 2 + 0.3, S1 + 0.3, zo + 0.02], 0.02), stone);
      b.add(roundBox([wx - 0.18, S1 - 0.05, zo - 0.14], [wx + 0.18, S1 + 0.42, zo + 0.02], 0.02), stone);           // keystone
      b.add(roundBox([wx - WW / 2 - 0.2, S0 - 0.16, zo - 0.16], [wx + WW / 2 + 0.2, S0, zo + 0.02], 0.02), stone);    // the sill
      for (const k of [1, 2]) b.add(roundBox([wx - WW / 2 + (k * WW) / 3 - 0.025, S0, zo + 0.1], [wx - WW / 2 + (k * WW) / 3 + 0.025, S1, zo + 0.16], 0.006), frame);
      for (const k of [1, 2, 3, 4, 5]) b.add(roundBox([wx - WW / 2, S0 + (k * (S1 - S0)) / 6 - 0.025, zo + 0.1], [wx + WW / 2, S0 + (k * (S1 - S0)) / 6 + 0.025, zo + 0.16], 0.006), frame);
    }
    b.add(roundBox([X0 - 0.5, -0.05, zo - 0.25], [X1 + 0.5, 0.7, zo + 0.02], 0.03), stone);
    b.add(roundBox([X0 - 0.5, EAVE + 0.1, zo - 0.4], [X1 + 0.5, EAVE + 0.5, zo + 0.02], 0.04), stone);
    for (const x of [-10, 0, 10]) { b.add(new THREE.BoxGeometry(1.4, 3.4, 1.0).translate(x, RIDGE + 1.0, 0), brick); b.add(new THREE.BoxGeometry(1.6, 0.3, 1.2).translate(x, RIDGE + 2.8, 0), stone); for (const dx of [-0.35, 0.35]) b.add(new THREE.CylinderGeometry(0.16, 0.2, 0.7, 10).translate(x + dx, RIDGE + 3.3, 0), wm("wlPot", "#9a5a3c", SURF.stone)); }
    // the yard: stacked cannon barrels, pyramids of round shot, crates and barrels, a timber pile, a two-wheeled cart
    const ironY = wm("wlYardIron", "#2e2e30", SURF.iron);
    for (let r = 0; r < 3; r++) for (let k = 0; k < 4 - r; k++) b.add(rod(V(4 + k * 0.62 + r * 0.31, 0.3 + r * 0.5, -14), V(4 + k * 0.62 + r * 0.31, 0.25 + r * 0.5, -17.2), 0.3, 0.22, 12), ironY);
    for (const [px, pz] of [[10, -12], [-4, -18]] as [number, number][]) for (let r = 0; r < 4; r++) for (let i = 0; i < 4 - r; i++) for (let j = 0; j < 4 - r; j++) b.add(new THREE.SphereGeometry(0.16, 8, 6).translate(px + (i + r * 0.5) * 0.33, 0.16 + r * 0.27, pz + (j + r * 0.5) * 0.33), ironY);
    const yc = wmap("w_crateSide", () => crateTex("seringa", { arrow: true }), SURF.wood), ycg = crateGeo(1.3, 0.85, 0.75);
    for (const [x, y, z, yaw] of [[-6, 0, -9, 0.2], [-4.6, 0, -9.4, -0.1], [-5.3, 0.75, -9.2, 0.05], [12, 0, -20, 0.6], [-14, 0, -12, -0.3]] as [number, number, number, number][]) { b.add(ycg.box, yc, TRS(x, y, z, 0, yaw, 0)); b.add(ycg.lid, yc, TRS(x, y, z, 0, yaw, 0)); }
    for (let k = 0; k < 6; k++) b.add(rod(V(-20, 0.25 + (k % 3) * 0.45, -14 - Math.floor(k / 3) * 0.5), V(-12, 0.25 + (k % 3) * 0.45, -14.4 - Math.floor(k / 3) * 0.5), 0.22, 0.22, 8), wm("wlTimberY", "#8a6a44", SURF.wood));
    {
      const cm = TRS(16, 0, -26, 0, 0.9, 0), cw = wm("wlCart", "#5a3e26", SURF.wood);
      b.add(roundBox([-1.2, 0.8, -0.8], [1.2, 1.4, 0.8], 0.03), cw, cm);
      for (const s2 of [-1, 1]) b.add(new THREE.TorusGeometry(0.75, 0.08, 6, 20).translate(0, 0.8, s2 * 0.9), cw, cm);
      b.add(rod(V(1.2, 1.0, 0), V(3.4, 0.4, 0), 0.07, 0.07, 6), cw, cm);
    }
  }
  for (const s of [-1, 1]) { const g = new THREE.PlaneGeometry(X1 - X0 + 1.2, slope + 0.9); g.rotateX(-Math.PI / 2 + s * (Math.PI / 2 - pitch)); g.rotateX(Math.PI); g.translate(0, (EAVE + RIDGE) / 2 + 0.3, s * (W2 / 2 + 0.15)); b.add(g, wmap("wlSlate", () => { const t = slateTex().clone(); t.repeat.set(8, 2); t.needsUpdate = true; return t; }, SURF.stone, { side: THREE.DoubleSide })); }
  {
    // the pavilion: two storeys of Dutch brick with Portland stone quoins and cornice, sash windows, a hipped slate roof
    const px = -30, pz = -16, w = 18, d = 12, h = 9;
    b.add(new THREE.BoxGeometry(w, h, d).translate(px, h / 2, pz), brick);
    for (const s of [-1, 1]) b.add(new THREE.BoxGeometry(0.6, h, 0.6).translate(px + s * w / 2, h / 2, pz - d / 2), stone);
    b.add(new THREE.BoxGeometry(w + 0.6, 0.5, d + 0.6).translate(px, h + 0.25, pz), stone);
    const roof = new THREE.CylinderGeometry(0.01, 1, 1, 4, 1).rotateY(Math.PI / 4); roof.scale(w * 0.74, 4.4, d * 0.74); roof.translate(px, h + 0.5 + 2.2, pz);
    b.add(roof, wmap("wlSlateP", () => { const t = slateTex().clone(); t.repeat.set(4, 2); t.needsUpdate = true; return t; }, SURF.stone));
    for (const s of [-1, 1]) b.add(new THREE.BoxGeometry(1.0, 3.2, 1.0).translate(px + s * 4, h + 3.6, pz), brick);
    const glass = wm("wlGlass", "#3c4650", { rough: 0.2, spec: 0.06 });
    for (let fl = 0; fl < 2; fl++) for (let k = 0; k < 5; k++) {
      const x = px - w / 2 + 2 + k * 3.5, y = 1.4 + fl * 4.2;
      b.add(new THREE.BoxGeometry(1.5, 2.4, 0.1).translate(x, y + 1.2, pz - d / 2 - 0.02), frame);
      b.add(new THREE.BoxGeometry(1.2, 2.1, 0.1).translate(x, y + 1.2, pz - d / 2 - 0.06), glass);
    }
  }
  // the river (grey Thames) beyond the yard wall, the far bank, a moored ship (masts, yards) and a barge with red sails
  // the grey-green tidal Thames: ripple marks drifting on the ebb, the brick reflected (the film's MirrorWater, its crest /
  // trough colours from w_overcast's water look)
  const thames = new MirrorWater({ x0: -400, x1: 400, z0: -420, z1: -46, y: -0.8, res: 0.5, refl: [0.32, 0.72], tint: "#b9c4c6", wobble: 0.007, streak: 0.006, chop: 0.95, speed: 0.75, marks: 1.0, flow: [0.7, 0.1], colors: { near: "#4e6a64", mid: "#5f7a74", far: "#93a8a6" } });
  root.add(thames.mesh);
  b.add(new THREE.BoxGeometry(220, 1.4, 1.2).translate(0, 0.0, -45), wm("wlQuay", "#8a8478", SURF.stone));
  b.add(new THREE.PlaneGeometry(2400, 70).translate(0, 12, -700), wmap("wlFarBank", thamesTex, { rough: 1 }, { transparent: true }));
  {
    const hullM = wm("wlShipHull", "#2a2422", SURF.paint), mastM = wm("wlShipMast", "#b48a5a", SURF.wood), yardM = wm("wlShipYard", "#3a2a1e", SURF.wood);
    const sx = 62, sz = -74;
    b.add(roundBox([sx - 22, -1, sz - 5], [sx + 22, 5.5, sz + 5], 1.2), hullM);
    b.add(new THREE.BoxGeometry(44.4, 1.0, 10.2).translate(sx, 3.4, sz), wm("wlShipBand", "#c9a45a", SURF.paint));
    for (const [dx, h] of [[-12, 26], [0, 32], [12, 24]] as [number, number][]) {
      b.add(rod(V(sx + dx, 5, sz), V(sx + dx, 5 + h, sz), 0.4, 0.2, 8), mastM);
      for (const f of [0.45, 0.72, 0.92]) b.add(rod(V(sx + dx - h * 0.3 * (1.1 - f), 5 + h * f, sz), V(sx + dx + h * 0.3 * (1.1 - f), 5 + h * f, sz), 0.16, 0.16, 6), yardM);
    }
    // (no sailing barge in the yard view: the brick laboratory is the subject; the river life stays low at the quay)
    // two Thames wherries moored at the foot of the river stairs: slim black hulls, a white sheer line, oars shipped
    const wherry = (x: number, z: number, yaw: number) => {
      const m = TRS(x, -0.62, z, 0, yaw, 0.03);
      b.add(roundBox([-3.2, -0.25, -0.65], [3.2, 0.42, 0.65], 0.32), hullM, m);
      b.add(roundBox([-3.25, 0.34, -0.68], [3.25, 0.44, 0.68], 0.05), wm("wlSheer", "#efebe2", SURF.paint), m);
      b.add(new THREE.BoxGeometry(5.8, 0.06, 1.0).translate(0, 0.3, 0), wm("wlWherryIn", "#7a5a3c", SURF.wood), m);
      for (const dz of [-0.22, 0.22]) b.add(rod(V(-2.2, 0.5, dz), V(2.4, 0.5, dz * 1.4), 0.03, 0.03, 6), mastM, m);
      b.add(rod(V(3.1, 0.4, 0), V(5.5, 1.2, -0.6), 0.015, 0.015, 4), wm("wlPainter", "#5a4630", SURF.cloth), m);
    };
    wherry(7, -49.2, 0.08); wherry(-9, -48.8, -0.05);
    // mooring posts (timber dolphins) along the quay face, and stone river stairs down to the water
    for (const x of [-22, -4, 14, 30]) b.add(roundBox([x - 0.3, -1.6, -46.6], [x + 0.3, 1.1, -46.0], 0.08), wm("wlPost", "#4a3a2a", SURF.wood));
    for (let k = 0; k < 6; k++) b.add(roundBox([1.2, -0.9 + k * 0.28, -46.2 + k * 0.3], [4.0, -0.62 + k * 0.28, -45.6], 0.02), wm("wlQuay", "#8a8478", SURF.stone));
  }
  // dust motes in the window light are the scenes' (coins.ts motes); the flag of the Board of Ordnance? none: no lettering
  b.build(root);
  return {
    root,
    update: (fr: SetFrame) => { thames.update(fr.t); tube.visible = fr.t < WOOLWICH_CUE.lift; standIns(fr, MARKS); },
  };
};
/** a little stool (three legs, round seat) */
const roundCylLike = (x: number, y: number, z: number) => {
  const parts: THREE.BufferGeometry[] = [new THREE.CylinderGeometry(0.2, 0.2, 0.04, 16).translate(x, y, z)];
  for (let k = 0; k < 3; k++) { const a = (k / 3) * TAU; parts.push(rod(V(x + Math.cos(a) * 0.14, 0, z + Math.sin(a) * 0.14), V(x + Math.cos(a) * 0.1, y, z + Math.sin(a) * 0.1), 0.02, 0.02, 5)); }
  return mergeAll(parts);
};
const mergeAll = (list: THREE.BufferGeometry[]) => { const g = list.map((x) => (x.index ? x.toNonIndexed() : x)); for (const x of g) { if (!x.attributes.uv) x.setAttribute("uv", new THREE.Float32BufferAttribute(new Float32Array(x.attributes.position.count * 2), 2)); } return mergeGeo(g); };
import { mergeGeometries as mergeGeo0 } from "three/examples/jsm/utils/BufferGeometryUtils.js";
const mergeGeo = (g: THREE.BufferGeometry[]) => mergeGeo0(g, false)!;

export const SET: SetModule = { name: "woolwich", build, VIEWS: { default: VIEWS.lab_wide, ...VIEWS }, MARKS, POINTS, KENNEY: [], LIGHT: "w_overcast", T: 59.5 };
void ClothFlag; void bevelExtrude; void roundRectShape; void hash; void speckle;
