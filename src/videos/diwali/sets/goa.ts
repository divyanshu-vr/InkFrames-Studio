// GOA: a Goan village street before dawn on Naraka Chaturdashi (light "dawn", shots 5-6). Portuguese-era houses in
// ochre, cobalt, rose, green, white and terracotta: white pilasters and cornices, arched windows with oyster-shell
// grids, balcao porches with seats and red steps, verandas with red lattice balustrades, hipped tile roofs with
// scalloped fascia boards. Coconut palms, star lanterns, bunting and fairy lights across the street. The laterite road
// opens at the far end onto paddy fields and a low, open horizon (the dawn sun rises there). In the street: the
// Narkasur cart (wooden flatbed, spoked wheels, bamboo frame, firecracker strings) where the CHAR agent's 7-9 m
// effigy card stands (mark `effigy` = the deck centre under its feet); open space in front for the legend fight
// (marks krishna / naraka) and the kids (kid1..kid6).
//
// Layout: street along z (the lens looks toward -z), road x in [-3.2, 3.2], cart centre (0, -7.5), fields beyond
// z = -15. Left facades face +x, right facades face -x.
import * as THREE from "three";
import { Batch, lam, V } from "../build";
import { Diyas, DiyaSpec } from "../lamps";
import { ctex, rng, grassHD } from "../paint";
import type { SetModule, SetInstance, SetCtx, SetFrame, GlowPoint, V3 } from "./types";
import { Frame, Hole, wallGeo, opening, plasterMat, woodMat, flatMat, litMat, tileRoofMat, roofPlane, blockerTest, TAU, doorTex } from "./arch";
import { Bulbs, Kandils, KandilSpec, sag, StrandSpec, WARM, ropeGeo, ropeMat, lightPools, streetLamp, litterTex } from "./lanterns";
import { NOINK } from "../ink";
import { wt, wi, clamp01 } from "../timing";
import { palm, bush } from "./nature";
import { standIns } from "./standins";

const CART: V3 = [0, 0, -8.5];
const DECK = 1.05;

export const MARKS: Record<string, V3> = {
  // shot 5: the legend fight in the open street, staged in depth for the `fight` lens: Krishna near on the left,
  // Narakasura (scaled up) 2.6 m behind him on the right, so the thrown chakra crosses the frame diagonally into depth
  // and Narakasura topples to the right inside the frame
  // (x -0.5: his hair, crown and arm stay >= 3 % inside the left edge through the push-in to the end of shot 5)
  krishna: [-0.5, 0, 6.5],
  naraka: [0.12, 0, 3.9],
  // shot 6: the effigy's feet on the cart deck (deck centre, slightly forward of the bamboo frame)
  effigy: [CART[0], DECK, CART[2] + 0.15],
  cart: CART,
  // Goan kids around the cart, in front of it
  kid1: [-2.0, 0, -5.5], kid2: [-0.85, 0, -4.7], kid3: [0.65, 0, -4.5], kid4: [1.9, 0, -5.1], kid5: [-2.55, 0, -7.0], kid6: [2.6, 0, -6.8],
  // shot 6 burn: the kids have run back from the fire and cheer in the foreground of the `burn` lens (2.6-3.6 m)
  bkid1: [0.2, 0, 4.5], bkid2: [0.8, 0, 4.0], bkid3: [1.4, 0, 4.45],
};

export const VIEWS = {
  default: { pos: [0.8, 2.6, 21], look: [0, 3.2, -10], fov: 48 },
  // wide down the street to the paddy horizon: houses, palms, lanterns, the cart (look y 1.6: Krishna's and
  // Narakasura's faces sit at ~55 % above the caption band, the horizon at ~47 %)
  street_dawn: { pos: [0.8, 2.6, 21], look: [0, 1.6, -10], fov: 48 },
  // Krishna vs Narakasura in depth (Krishna face ~13 %, Narakasura ~9 %, faces at ~45 %), the cart and dawn behind;
  // look = between them (balanced push)
  fight: { pos: [-0.15, 1.6, 10.4], look: [0.0, 1.0, 4.6], fov: 50 },
  // the same fight from the left kerb, the rose and green houses behind
  fight_side: { pos: [-2.2, 1.55, 11.2], look: [1.3, 1.85, 4.2], fov: 44 },
  // low angle up at the effigy and the kids
  effigy_low: { pos: [0.9, 0.55, 1.4], look: [0, 4.4, -8.5], fov: 58 },
  // wide, the horizon open behind the effigy
  effigy_wide: { pos: [0.6, 1.9, 15.5], look: [0, 4.0, -9], fov: 50 },
  // "burn them before sunrise": the burning effigy in the upper middle, the street opening to the paddy horizon where
  // the sun comes up (right of the effigy), the cheering kids in the foreground below the caption band (bkid1-4)
  burn: { pos: [0.9, 1.55, 7.4], look: [0.15, 2.9, -8.4], fov: 58 },
} satisfies Record<string, { pos: V3; look: V3; fov?: number; roll?: number }>;

// ---------------- painted surfaces ----------------
/** scalloped fascia board (cut-out: the ink pass outlines every scallop); 2 scallops per tile, small drilled holes */
const scallopTex = (key: string, col: string) => ctex("scallop" + key, 256, 128, (g) => {
  g.clearRect(0, 0, 256, 128);
  g.fillStyle = col;
  g.beginPath(); g.moveTo(0, 0); g.lineTo(256, 0); g.lineTo(256, 58);
  g.arc(192, 58, 64, 0, Math.PI); g.arc(64, 58, 64, 0, Math.PI); g.closePath(); g.fill();
  g.strokeStyle = "rgba(90,60,50,0.45)"; g.lineWidth = 4; g.beginPath(); g.moveTo(0, 22); g.lineTo(256, 22); g.stroke();
  g.globalCompositeOperation = "destination-out";
  for (const cx of [64, 192]) { g.beginPath(); g.arc(cx, 80, 13, 0, TAU); g.fill(); for (const dx of [-34, 34]) { g.beginPath(); g.arc(cx + dx, 64, 6, 0, TAU); g.fill(); } }
  g.globalCompositeOperation = "source-over";
});
/** Goan veranda balustrade: red panels with white frames and a white quatrefoil (2.4 m x 0.85 m per tile) */
const latticeTex = () => ctex("goaLattice", 512, 180, (g) => {
  g.fillStyle = "#b83a2e"; g.fillRect(0, 0, 512, 180);
  for (let i = 0; i < 4; i++) {
    const x = i * 128;
    g.strokeStyle = "#f6efe2"; g.lineWidth = 9; g.strokeRect(x + 12, 14, 104, 152);
    g.fillStyle = "#f6efe2";
    const cx = x + 64, cy = 90;
    for (let k = 0; k < 4; k++) { const a = (k / 4) * TAU; g.beginPath(); g.arc(cx + Math.cos(a) * 17, cy + Math.sin(a) * 17, 15, 0, TAU); g.fill(); }
    g.fillStyle = "#b83a2e"; g.beginPath(); g.arc(cx, cy, 11, 0, TAU); g.fill();
    g.fillStyle = "#f6efe2"; g.beginPath(); g.arc(cx, cy, 5, 0, TAU); g.fill();
  }
  g.fillStyle = "#7a2018"; g.fillRect(0, 0, 512, 6); g.fillRect(0, 174, 512, 6);
});
/** arched window with the oyster-shell grid (pearly panes, white glazing bars); lit = warm lamp light behind */
const goaWinTex = (lit: boolean) => ctex("goaWin" + (lit ? "L" : "D"), 256, 512, (g) => {
  const gr = g.createLinearGradient(0, 0, 0, 512);
  if (lit) { gr.addColorStop(0, "#fff0c0"); gr.addColorStop(0.5, "#ffc068"); gr.addColorStop(1, "#e07a38"); }
  else { gr.addColorStop(0, "#c9c6d8"); gr.addColorStop(0.5, "#a9a8c4"); gr.addColorStop(1, "#7c7ea8"); }
  g.fillStyle = gr; g.fillRect(0, 0, 256, 512);
  for (let y = 0; y < 512; y += 43) for (let x = 0; x < 256; x += 43) { g.fillStyle = lit ? "rgba(255,255,255,0.12)" : "rgba(255,255,255,0.18)"; g.fillRect(x + 6, y + 6, 18, 14); }
  g.strokeStyle = lit ? "#5a3020" : "#f4f1ea"; g.lineWidth = 6;
  for (let x = 43; x < 256; x += 43) { g.beginPath(); g.moveTo(x, 0); g.lineTo(x, 512); g.stroke(); }
  for (let y = 43; y < 512; y += 43) { g.beginPath(); g.moveTo(0, y); g.lineTo(256, y); g.stroke(); }
  g.lineWidth = 12; g.beginPath(); g.moveTo(128, 0); g.lineTo(128, 512); g.stroke();
});
/** firecracker box: bright card with stripes and stars (no text) */
const crateTex = (col: string) => ctex("goaCrate" + col, 128, 128, (g) => {
  g.fillStyle = col; g.fillRect(0, 0, 128, 128);
  g.fillStyle = "#f6efe2"; g.fillRect(0, 50, 128, 28);
  g.fillStyle = "#e8302a"; for (let k = 0; k < 4; k++) { const cx = 16 + k * 32; g.beginPath(); for (let i = 0; i < 10; i++) { const a = -Math.PI / 2 + (i * Math.PI) / 5, r = i % 2 ? 5 : 11; g.lineTo(cx + Math.cos(a) * r, 64 + Math.sin(a) * r); } g.closePath(); g.fill(); }
  g.strokeStyle = "rgba(40,20,10,0.5)"; g.lineWidth = 4; g.strokeRect(2, 2, 124, 124);
});
/** a far Narkasur on the paddy horizon (another neighbourhood's effigy): a horned silhouette on its frame */
const farDemonTex = () => ctex("goaFarDemon", 256, 512, (g) => {
  g.clearRect(0, 0, 256, 512);
  g.fillStyle = "#3a1c2c";
  g.beginPath(); g.moveTo(128, 70);
  g.bezierCurveTo(70, 70, 64, 140, 92, 170); g.lineTo(40, 150); g.lineTo(20, 60); g.lineTo(52, 140); g.lineTo(96, 196);  // left arm raised
  g.lineTo(80, 330); g.lineTo(60, 500); g.lineTo(110, 500); g.lineTo(128, 380); g.lineTo(146, 500); g.lineTo(196, 500); g.lineTo(176, 330);
  g.lineTo(160, 196); g.lineTo(204, 140); g.lineTo(236, 60); g.lineTo(216, 150); g.lineTo(164, 170);
  g.bezierCurveTo(192, 140, 186, 70, 128, 70); g.closePath(); g.fill();
  for (const s of [-1, 1]) { g.beginPath(); g.moveTo(128 + s * 26, 84); g.quadraticCurveTo(128 + s * 60, 40, 128 + s * 48, 6); g.quadraticCurveTo(128 + s * 44, 50, 128 + s * 12, 78); g.fill(); } // horns
  g.fillStyle = "#ffb23a"; g.beginPath(); g.arc(114, 118, 7, 0, 6.3); g.arc(142, 118, 7, 0, 6.3); g.fill(); // ember eyes
});
/** balcao seat walls: base colour with a white zigzag band (as on the user's reference house) */
const zigzagTex = (key: string, base: string) => ctex("goaZig" + key, 256, 128, (g) => {
  g.fillStyle = base; g.fillRect(0, 0, 256, 128);
  g.fillStyle = "#f6efe2"; g.fillRect(0, 0, 256, 16);
  g.strokeStyle = "#f6efe2"; g.lineWidth = 7; g.beginPath();
  for (let x = 0; x <= 256; x += 32) { g.lineTo(x, 104); g.lineTo(x + 16, 40); }
  g.stroke();
  g.fillStyle = "#f6efe2"; g.fillRect(0, 118, 256, 10);
});
/** laterite road: packed red earth, two worn wheel tracks, pebbles; 1024 px = 8 m (u across x, v along z) */
const roadTex = () => ctex("goaRoad", 1024, 1024, (g, r) => {
  g.fillStyle = "#a35a3e"; g.fillRect(0, 0, 1024, 1024);
  for (let i = 0; i < 60; i++) {
    const x = r() * 1024, y = r() * 1024, rad = 30 + r() * 120, light = r() < 0.5;
    for (const oy of [-1024, 0, 1024]) {
      const gr = g.createRadialGradient(x, y + oy, 0, x, y + oy, rad);
      gr.addColorStop(0, light ? "rgba(220,150,110,0.18)" : "rgba(90,40,25,0.16)"); gr.addColorStop(1, "rgba(0,0,0,0)");
      g.fillStyle = gr; g.fillRect(x - rad, y + oy - rad, rad * 2, rad * 2);
    }
  }
  for (const cx of [330, 694]) { const gr = g.createLinearGradient(cx - 60, 0, cx + 60, 0); gr.addColorStop(0, "rgba(70,30,20,0)"); gr.addColorStop(0.5, "rgba(70,30,20,0.22)"); gr.addColorStop(1, "rgba(70,30,20,0)"); g.fillStyle = gr; g.fillRect(cx - 60, 0, 120, 1024); }
  for (let i = 0; i < 900; i++) { g.fillStyle = r() < 0.5 ? "rgba(240,200,160,0.5)" : "rgba(60,30,20,0.4)"; g.beginPath(); g.ellipse(r() * 1024, r() * 1024, 1.5 + r() * 3, 1 + r() * 2, r() * 3, 0, TAU); g.fill(); }
  for (let i = 0; i < 70; i++) { // grass creeping in at both edges
    const x = r() < 0.5 ? r() * 90 : 1024 - r() * 90, y = r() * 1024;
    g.strokeStyle = "rgba(90,140,60,0.7)"; g.lineWidth = 3;
    for (let k = 0; k < 5; k++) { g.beginPath(); g.moveTo(x + k * 4, y); g.lineTo(x + k * 4 + (r() - 0.5) * 8, y - 12 - r() * 10); g.stroke(); }
  }
});
/** paddy fields: rows of rice in rectangles divided by earth bunds; 1024 px = 40 m */
const paddyTex = () => ctex("goaPaddy", 1024, 1024, (g, r) => {
  g.fillStyle = "#6f8a3a"; g.fillRect(0, 0, 1024, 1024);
  const cells = 6, P = 1024 / cells;
  for (let i = 0; i < cells; i++) for (let j = 0; j < cells; j++) {
    g.fillStyle = ["#7c9a3e", "#88a648", "#6e8c38", "#94a852"][(i * 3 + j) % 4]; g.fillRect(i * P + 5, j * P + 5, P - 10, P - 10);
    g.strokeStyle = "rgba(60,80,30,0.35)"; g.lineWidth = 2;
    for (let y = j * P + 10; y < (j + 1) * P - 8; y += 9) { g.beginPath(); g.moveTo(i * P + 8, y); g.lineTo((i + 1) * P - 8, y); g.stroke(); }
  }
  g.fillStyle = "#8a6a48"; for (let i = 0; i <= cells; i++) { g.fillRect(i * P - 5, 0, 10, 1024); g.fillRect(0, i * P - 5, 1024, 10); }
  for (let i = 0; i < 30; i++) { g.fillStyle = "rgba(170,190,230,0.25)"; g.fillRect(r() * 1024, r() * 1024, 20 + r() * 50, 8 + r() * 14); } // water glints
});
const bambooTex = () => ctex("bamboo", 64, 512, (g) => {
  const gr = g.createLinearGradient(0, 0, 64, 0); gr.addColorStop(0, "#9a9040"); gr.addColorStop(0.5, "#cfc070"); gr.addColorStop(1, "#8a7e38");
  g.fillStyle = gr; g.fillRect(0, 0, 64, 512);
  for (let y = 0; y < 512; y += 102) { g.fillStyle = "#6a5a24"; g.fillRect(0, y, 64, 7); g.fillStyle = "rgba(255,250,200,0.35)"; g.fillRect(0, y + 7, 64, 3); }
});

// ---------------- geometry helpers ----------------
/** a quad in the local x-y plane at depth z, uv u = (x - x0) / uLen, v 0..1 */
const panel = (f: Frame, mat: THREE.Material, x0: number, x1: number, y0: number, y1: number, z: number, uLen: number, flip = false) => {
  const g = new THREE.BufferGeometry(), u1 = (x1 - x0) / uLen;
  const P = flip ? [x1, y0, z, x0, y0, z, x0, y1, z, x1, y0, z, x0, y1, z, x1, y1, z] : [x0, y0, z, x1, y0, z, x1, y1, z, x0, y0, z, x1, y1, z, x0, y1, z];
  const UV = flip ? [u1, 0, 0, 0, 0, 1, u1, 0, 0, 1, u1, 1] : [0, 0, u1, 0, u1, 1, 0, 0, u1, 1, 0, 1];
  g.setAttribute("position", new THREE.Float32BufferAttribute(P, 3));
  g.setAttribute("uv", new THREE.Float32BufferAttribute(UV, 2));
  g.computeVertexNormals();
  f.geo(g, mat);
};
/** hipped roof over the local rectangle x0..x1 / z0..z1 from eave height ye to ridge yr (45-degree-ish hips) */
const hipRoof = (f: Frame, mat: THREE.Material, x0: number, x1: number, z0: number, z1: number, ye: number, yr: number) => {
  const zc = (z0 + z1) / 2, hz = (z1 - z0) / 2, ra = Math.min((x1 - x0) / 2 - 0.01, hz);
  const ax = x0 + ra, bx = x1 - ra;
  roofPlane(f, mat, x0, x1, z1, ye, zc, yr);                // front
  roofPlane(f, mat, x1, x0, z0, ye, zc, yr);                // back
  const tri = (a: THREE.Vector3, c: THREE.Vector3, d: THREE.Vector3) => {
    const g = new THREE.BufferGeometry().setFromPoints([a, c, d]);
    const L = Math.hypot(hz, yr - ye);
    g.setAttribute("uv", new THREE.Float32BufferAttribute([0, 0, (z1 - z0) / 4, 0, hz / 4, L / 4], 2));
    g.computeVertexNormals(); f.geo(g, mat);
  };
  tri(V(x0, ye, z0), V(x0, ye, z1), V(ax, yr, zc));
  tri(V(x1, ye, z1), V(x1, ye, z0), V(bx, yr, zc));
};
/** pyramidal porch roof: eave rectangle -> apex, three faces (the back one meets the house) */
const porchRoof = (f: Frame, mat: THREE.Material, x0: number, x1: number, z0: number, z1: number, ye: number, ya: number) => {
  const apex = V((x0 + x1) / 2, ya, (z0 + z1) / 2 - 0.2);
  const faces: [THREE.Vector3, THREE.Vector3][] = [[V(x0, ye, z1), V(x1, ye, z1)], [V(x1, ye, z1), V(x1, ye, z0)], [V(x0, ye, z0), V(x0, ye, z1)]];
  for (const [a, c] of faces) {
    const g = new THREE.BufferGeometry().setFromPoints([a, c, apex]);
    g.setAttribute("uv", new THREE.Float32BufferAttribute([0, 0, a.distanceTo(c) / 4, 0, a.distanceTo(c) / 8, a.distanceTo(apex) / 4], 2));
    g.computeVertexNormals(); f.geo(g, mat);
  }
};

type GoaOpts = { w: number; wall: string; trim: string; door: string; balcao: boolean; veranda: boolean; roof: string; seed: number; pl: number; litWins?: number[] };
type GoaOut = { star: V3 | null; stepLamps: V3[]; sills: V3[]; glow: V3 };
/** one Goan house in a local frame (facade z = 0 facing +z toward the street, x centred) */
const goaHouse = (b: Batch, f: Frame, o: GoaOpts): GoaOut => {
  const { w, pl } = o, H = 3.9, D = 9, hw = w / 2;
  const wall = plasterMat("goa" + o.wall, o.wall), trim = plasterMat("goaT" + o.trim, o.trim, 0.5);
  const later = plasterMat("goaLaterite", "#a8604a"), roof = tileRoofMat(o.roof);
  const scallop = lam("goaScallop" + o.trim, () => ({ map: scallopTex(o.trim, o.trim), alphaTest: 0.5, side: THREE.DoubleSide }));
  const red = flatMat("#b8382c"), winD = lam("goaWinD", () => ({ map: goaWinTex(false) })), winL = lam("goaWinL", () => ({ color: "#000000", emissive: new THREE.Color(1.1, 1.1, 1.1), emissiveMap: goaWinTex(true) }));
  const door = lam("goaDoor" + o.door, () => ({ map: doorTex("goa" + o.door, o.door, { brass: false }) }));
  const vz = o.veranda ? 1.9 : 0;                                   // veranda depth in front of the facade
  // plinth (laterite base), house body set back behind the recesses, return walls at the facade edges
  f.box(later, -hw - 0.12, 0, -D, hw + 0.12, pl, vz + 0.14, 4);
  f.box(wall, -hw, pl, -D, hw, pl + H, -1.0, 4);
  for (const s of [-1, 1]) f.box(wall, s < 0 ? -hw : hw - 0.3, pl, -1.0, s < 0 ? -hw + 0.3 : hw, pl + H, 0, 4);
  // facade with arched windows and the arched door
  const nWin = Math.max(2, Math.floor((w - 2.2) / 2.3)), holes: Hole[] = [], sills: V3[] = [];
  const door0: Hole = { x: 0, y: pl, w: 1.3, h: 2.85, arch: 0.65 };
  const wx: number[] = [];
  for (let i = 0; i < nWin; i++) { const x = -hw + 1.1 + ((i + 0.5) * (w - 2.2)) / nWin; if (Math.abs(x) > 1.35) wx.push(x); }
  for (const x of wx) holes.push({ x, y: pl + 0.75, w: 1.0, h: 2.2, arch: 0.5 });
  f.geo(wallGeo(-hw, hw, pl - 0.05, pl + H, [...holes, door0], 4), wall);
  holes.forEach((h, i) => {
    const lit = (o.litWins ?? []).includes(i);
    opening(f, h, { reveal: wall, fill: lit ? winL : winD, trim, sill: trim }, 0.26, 0.12, 0.06);
    sills.push(f.w(h.x, h.y - 0.05, 0.2));
  });
  opening(f, door0, { reveal: wall, fill: door, trim }, 0.3, 0.14, 0.07, true);
  // pilasters, floor band, cornice
  const pil = [-hw + 0.17, hw - 0.17, ...wx.slice(0, -1).map((x, i) => (x + wx[i + 1]) / 2).filter((x) => Math.abs(x) > 1.0)];
  for (const x of pil) {
    f.ub(trim, x - 0.18, pl, -0.02, x + 0.18, pl + H - 0.45, 0.1);
    f.ub(trim, x - 0.24, pl + H - 0.62, -0.02, x + 0.24, pl + H - 0.45, 0.14);
    f.ub(trim, x - 0.24, pl, -0.02, x + 0.24, pl + 0.22, 0.14);
  }
  f.ub(trim, -hw - 0.14, pl + H - 0.45, -0.02, hw + 0.14, pl + H - 0.1, 0.24);
  f.ub(trim, -hw - 0.2, pl + H - 0.1, -0.02, hw + 0.2, pl + H, 0.3);
  f.ub(trim, -hw - 0.12, pl - 0.08, -0.02, hw + 0.12, pl + 0.04, 0.16);
  // main roof (hipped) with the scalloped fascia
  hipRoof(f, roof, -hw - 0.7, hw + 0.7, -D - 0.7, 0.75, pl + H, pl + H + 2.5);
  panel(f, scallop, -hw - 0.7, hw + 0.7, pl + H - 0.42, pl + H + 0.02, 0.76, 0.6);
  let star: V3 | null = null;
  const stepLamps: V3[] = [];
  // veranda: floor on the plinth, lean-to roof on white posts, red lattice balustrade, scallops
  if (o.veranda) {
    const ey = pl + 2.85, posts = [-hw + 0.3, -hw / 2, hw / 2, hw - 0.3].filter((x) => !o.balcao || Math.abs(x) > 2.1);
    f.box(flatMat("#c8b8a0"), -hw - 0.12, pl, 0, hw + 0.12, pl + 0.02, vz, 4);
    roofPlane(f, roof, -hw - 0.2, hw + 0.2, vz + 0.45, ey, 0, pl + H - 0.25);
    panel(f, scallop, -hw - 0.2, hw + 0.2, ey - 0.4, ey + 0.02, vz + 0.46, 0.6);
    for (const x of posts) f.ub(trim, x - 0.12, pl, vz - 0.24, x + 0.12, ey, vz);
    const lat = lam("goaLattice", () => ({ map: latticeTex() }));
    for (const [xa, xb] of o.balcao ? [[-hw + 0.1, -1.75], [1.75, hw - 0.1]] : [[-hw + 0.1, hw - 0.1]]) {
      panel(f, lat, xa, xb, pl, pl + 0.85, vz - 0.05, 2.4);
      panel(f, lat, xa, xb, pl, pl + 0.85, vz - 0.17, 2.4, true);
      f.ub(trim, xa, pl + 0.85, vz - 0.2, xb, pl + 0.95, vz);
      f.ub(trim, xa, pl, vz - 0.2, xb, pl + 0.1, vz);
    }
  }
  // balcao: raised porch with zigzag seat walls, two pillars, a pyramidal tile roof, red steps down to the street
  if (o.balcao) {
    const z0 = vz, z1 = vz + 2.4, ey = pl + 3.0;
    const zig = lam("goaZig" + o.wall, () => ({ map: zigzagTex(o.wall, o.wall) }));
    f.box(later, -1.75, 0, z0, 1.75, pl, z1, 4);
    f.box(flatMat("#d8cbb4"), -1.75, pl, z0, 1.75, pl + 0.02, z1, 4);
    for (const s of [-1, 1]) {
      f.box(zig, s * 1.75 - (s > 0 ? 0.32 : 0), pl, z0, s * 1.75 + (s < 0 ? 0.32 : 0), pl + 0.58, z1, 0);
      f.box(zig, s > 0 ? 0.82 : -1.75, pl, z1 - 0.32, s > 0 ? 1.75 : -0.82, pl + 0.58, z1, 0);
      f.ub(trim, s * 1.55 - 0.15, pl + 0.58, z1 - 0.31, s * 1.55 + 0.15, ey, z1 - 0.01);
      f.ub(trim, s * 1.55 - 0.21, ey - 0.18, z1 - 0.37, s * 1.55 + 0.21, ey, z1 + 0.05);
    }
    porchRoof(f, roof, -2.0, 2.0, z0 - 0.2, z1 + 0.35, ey, pl + 4.35);
    panel(f, scallop, -2.0, 2.0, ey - 0.4, ey + 0.02, z1 + 0.36, 0.6);
    for (const s of [-1, 1]) {
      const g = new THREE.BufferGeometry(), x = s * 2.0, a = z0 - 0.2, c = z1 + 0.36, u = (c - a) / 0.6;
      g.setAttribute("position", new THREE.Float32BufferAttribute(s > 0 ? [x, ey - 0.4, c, x, ey - 0.4, a, x, ey + 0.02, a, x, ey - 0.4, c, x, ey + 0.02, a, x, ey + 0.02, c] : [x, ey - 0.4, a, x, ey - 0.4, c, x, ey + 0.02, c, x, ey - 0.4, a, x, ey + 0.02, c, x, ey + 0.02, a], 3));
      g.setAttribute("uv", new THREE.Float32BufferAttribute([0, 0, u, 0, u, 1, 0, 0, u, 1, 0, 1], 2));
      g.computeVertexNormals(); f.geo(g, scallop);
    }
    const n = Math.max(3, Math.round(pl / 0.19)), rise = pl / n;
    for (let k = 1; k < n; k++) f.box(red, -0.85, 0, z1 + (k - 1) * 0.33, 0.85, pl - k * rise, z1 + k * 0.33, 2);
    for (let k = 1; k < n; k++) for (const s of [-1, 1]) stepLamps.push(f.w(s * 0.72, pl - k * rise + 0.005, z1 + (k - 0.5) * 0.33));
    star = f.w(0, ey - 0.75, z1 + 0.05);
  } else {
    // plain steps to the door
    const n = Math.max(2, Math.round(pl / 0.2)), rise = pl / n, z1 = vz;
    for (let k = 1; k < n; k++) f.box(red, -0.75, 0, z1 + (k - 1) * 0.32, 0.75, pl - k * rise, z1 + k * 0.32, 2);
    star = f.w(0, pl + H - 0.9, 0.95);
  }
  return { star, stepLamps, sills, glow: f.w(0, pl + 1.6, vz + 2.2) };
};

// ---------------- the Narkasur cart ----------------
const cartBuild = (b: Batch, x: number, z: number) => {
  const f = new Frame(b, x, 0, z, 0);
  const plank = woodMat("cartPlank", "#a8774a"), dark = woodMat("cartDark", "#6e4a2e");
  const bam = lam("bamboo", () => ({ map: bambooTex() })), rope = flatMat("#d8c088"), red = flatMat("#d8282a");
  f.box(plank, -1.3, 0.86, -1.6, 1.3, DECK, 1.6, 1, true);                       // deck
  for (const sx of [-1, 1]) f.box(dark, sx * 0.9 - 0.1, 0.62, -1.75, sx * 0.9 + 0.1, 0.86, 1.75, 1, true); // beams
  for (const sx of [-1, 1]) f.ub(dark, sx * 1.3 - 0.06, DECK, -1.6, sx * 1.3 + 0.06, DECK + 0.16, 1.6);    // side rails
  f.ub(dark, -1.3, DECK, 1.54, 1.3, DECK + 0.16, 1.66);
  // spoked wheels and axles
  const rim = new THREE.TorusGeometry(0.46, 0.055, 8, 28).rotateY(Math.PI / 2), hub = new THREE.CylinderGeometry(0.1, 0.1, 0.22, 12).rotateZ(Math.PI / 2);
  for (const wz of [-1.05, 1.05]) {
    f.geo(new THREE.CylinderGeometry(0.05, 0.05, 3.0, 8).rotateZ(Math.PI / 2), dark, 0, 0.5, wz);
    for (const sx of [-1, 1]) {
      f.geo(rim, dark, sx * 1.45, 0.5, wz); f.geo(hub, dark, sx * 1.45, 0.5, wz);
      for (let k = 0; k < 8; k++) {
        const a = (k / 8) * Math.PI, m = new THREE.Matrix4().makeRotationX(a);
        b.add(new THREE.BoxGeometry(0.05, 0.86, 0.05).applyMatrix4(m), dark, f.m.clone().multiply(new THREE.Matrix4().makeTranslation(sx * 1.45, 0.5, wz)));
      }
    }
  }
  // draw bar + yoke, two ropes on the ground for pulling
  const bar = new THREE.BoxGeometry(0.12, 0.12, 2.4).applyMatrix4(new THREE.Matrix4().makeRotationX(0.32));
  f.geo(bar, dark, 0, 0.55, 2.6);
  f.ub(dark, -0.8, 0.12, 3.62, 0.8, 0.24, 3.74);
  for (const sx of [-1, 1]) b.add(ropeGeo([V(x + sx * 0.7, 0.2, z + 3.7), V(x + sx * 1.1, 0.05, z + 5.6), V(x + sx * 1.6, 0.03, z + 7.4)], 0.025), rope);
  // bamboo frame behind the effigy (its back leans on it), lashed with rope
  const pole = (x0: number, y0: number, z0: number, x1: number, y1: number, z1: number, r = 0.055) => {
    const a = V(x + x0, y0, z + z0), c = V(x + x1, y1, z + z1), L = a.distanceTo(c);
    const g = new THREE.CylinderGeometry(r, r * 1.1, L, 8).translate(0, L / 2, 0);
    const q = new THREE.Quaternion().setFromUnitVectors(V(0, 1, 0), c.clone().sub(a).normalize());
    const uv = g.attributes.uv as THREE.BufferAttribute; for (let i = 0; i < uv.count; i++) uv.setY(i, uv.getY(i) * L / 2);
    b.add(g, bam, new THREE.Matrix4().compose(a, q, V(1, 1, 1)));
  };
  for (const sx of [-1, 1]) {
    pole(sx * 0.62, 0.7, -0.75, sx * 0.62, 8.4, -0.95);
    pole(sx * 1.2, DECK, 1.2, sx * 0.62, 3.6, -0.85, 0.04);
  }
  for (const y of [2.4, 4.6, 6.8]) pole(-0.95, y, -0.9, 0.95, y, -0.9, 0.045);
  pole(-0.62, 2.4, -0.88, 0.62, 4.6, -0.88, 0.04);
  for (const [lx, ly] of [[-0.62, 2.4], [0.62, 2.4], [-0.62, 4.6], [0.62, 4.6], [-0.62, 6.8], [0.62, 6.8]]) f.geo(new THREE.TorusGeometry(0.08, 0.025, 6, 12).rotateX(Math.PI / 2), rope, lx, ly, -0.9);
  // firecracker strings (ladi) hanging from the cross pole, and paper streamers
  for (const sx of [-1, 1]) for (let k = 0; k < 14; k++) f.geo(new THREE.CylinderGeometry(0.03, 0.03, 0.12, 6).rotateZ(0.5 * (k % 2 ? 1 : -1)), red, sx * 0.82, 4.45 - k * 0.15, -0.82);
  b.add(ropeGeo(sag([x - 1.3, DECK + 0.18, z + 1.62], [x + 1.3, DECK + 0.18, z + 1.62], 0.22, 16), 0.04), ropeMat());
  // a wooden ladder leaning on the frame (the builders left it there), painted firecracker boxes by the wheels
  const lad = woodMat("cartLadder", "#b08050");
  const la = V(x + 1.55, 0, z - 1.6), lb = V(x + 0.75, 6.2, z - 1.05), ld = lb.clone().sub(la), L = ld.length(), q = new THREE.Quaternion().setFromUnitVectors(V(0, 1, 0), ld.clone().normalize());
  for (const s of [-1, 1]) b.add(new THREE.BoxGeometry(0.06, L, 0.06).translate(s * 0.22, L / 2, 0), lad, new THREE.Matrix4().compose(la, q, V(1, 1, 1)));
  for (let k = 1; k < 18; k++) b.add(new THREE.CylinderGeometry(0.022, 0.022, 0.44, 6).rotateZ(Math.PI / 2).translate(0, (k * L) / 18, 0), lad, new THREE.Matrix4().compose(la, q, V(1, 1, 1)));
  const box = (bx: number, bz: number, w: number, h: number, d: number, yaw: number, col: string) =>
    b.add(new THREE.BoxGeometry(w, h, d).translate(0, h / 2, 0), lam("goaCrate" + col, () => ({ map: crateTex(col) })), new THREE.Matrix4().compose(V(x + bx, 0, z + bz), new THREE.Quaternion().setFromAxisAngle(V(0, 1, 0), yaw), V(1, 1, 1)));
  box(-1.9, 1.9, 0.6, 0.38, 0.42, 0.3, "#d8282a"); box(-1.85, 1.95, 0.45, 0.3, 0.35, -0.2, "#f2b72a"); box(2.0, 0.6, 0.55, 0.4, 0.4, 0.6, "#2a7ad8");
  return { torches: [f.w(-1.25, DECK + 0.95, 1.5), f.w(1.25, DECK + 0.95, 1.5)] as V3[], f };
};

// ---------------- the sunrise window ----------------
/** the `burn` lens sees the dawn sun come up over the paddy hills 3-10 deg right of the effigy (SUN_DIR): nothing tall
 *  may stand in that wedge (far palm clumps, the last street lamp, the palm at the street's far end were moved) */
export const SUN_DIR: V3 = [50, 0, -591];
const inSunWindow = (x: number, z: number) => {
  const c = VIEWS.burn.pos, a = Math.atan2(x - c[0], c[2] - z) * 180 / Math.PI;
  return z < c[2] - 8 && a > 2.2 && a < 11;
};
let _SR: { a: number; b: number } | null = null;
const SR = () => (_SR ??= (() => { const goa = wi("Goa"); return { a: wt("before", goa), b: wt("Ask", wi("sunrise", goa)) }; })());
/** the staged sunrise at story time t (scenes/goa.ts hangs the halo and rays on it; the set draws the disc): disc
 *  centre (world), diameter (m), rise 0..1. Only a sliver shows over the paddy hills (~3.2 deg up from the burn lens)
 *  until "before"; then it comes up fast and settles (ease-out): half the disc is clear on "sunrise" */
export const sunriseAt = (t: number) => {
  const { a, b } = SR(), su = clamp01((t - a) / (b - a)), e = 1 - (1 - su) ** 2;
  return { p: [SUN_DIR[0], 12 + 59 * e, SUN_DIR[2]] as V3, d: 52, su };
};
/** the sun disc: saturated gold with a hot yellow core and an orange rim, soft 1 % edge */
const sunTex = () => ctex("goaSunDisc", 256, 256, (g) => {
  const C = 128, R = 126;
  const gr = g.createRadialGradient(C - 14, C - 18, 0, C, C, R);
  gr.addColorStop(0, "rgba(255,226,120,1)"); gr.addColorStop(0.45, "rgba(255,196,64,1)"); gr.addColorStop(0.8, "rgba(255,160,40,1)");
  gr.addColorStop(0.95, "rgba(255,122,20,1)"); gr.addColorStop(0.985, "rgba(255,122,20,1)"); gr.addColorStop(1, "rgba(255,122,20,0)");
  g.clearRect(0, 0, 256, 256); g.fillStyle = gr; g.beginPath(); g.arc(C, C, R, 0, TAU); g.fill();
});

// ---------------- build ----------------
const build = (ctx: SetCtx): SetInstance => {
  const root = new THREE.Group(), b = new Batch();
  const blocks = blockerTest(ctx.rays);
  // ground: road, verges (grass), fields beyond the street
  const road = lam("goaRoadM", () => ({ map: roadTex() }));
  const rg = new THREE.PlaneGeometry(6.0, 60).rotateX(-Math.PI / 2), ruv = rg.attributes.uv as THREE.BufferAttribute;
  for (let i = 0; i < ruv.count; i++) ruv.setXY(i, ruv.getX(i) * 6.0 / 8, ruv.getY(i) * 60 / 8);
  b.add(rg, road, new THREE.Matrix4().makeTranslation(0, 0.01, 0));
  const grass = lam("goaGrass", () => ({ map: grassHD(), color: "#c8d0a0" }));
  const gg = new THREE.PlaneGeometry(80, 60).rotateX(-Math.PI / 2), guv = gg.attributes.uv as THREE.BufferAttribute;
  for (let i = 0; i < guv.count; i++) guv.setXY(i, guv.getX(i) * 20, guv.getY(i) * 15);
  b.add(gg, grass, new THREE.Matrix4().makeTranslation(0, 0, 0));
  const paddy = lam("goaPaddyM", () => ({ map: paddyTex() }));
  const pg = new THREE.PlaneGeometry(900, 700).rotateX(-Math.PI / 2), puv = pg.attributes.uv as THREE.BufferAttribute;
  for (let i = 0; i < puv.count; i++) puv.setXY(i, puv.getX(i) * 900 / 40, puv.getY(i) * 700 / 40);
  b.add(pg, paddy, new THREE.Matrix4().makeTranslation(0, -0.02, -380));
  // the road continues as a raised earth track through the fields
  const tg = new THREE.PlaneGeometry(5.2, 300).rotateX(-Math.PI / 2), tuv = tg.attributes.uv as THREE.BufferAttribute;
  for (let i = 0; i < tuv.count; i++) tuv.setXY(i, tuv.getX(i) * 5.2 / 8, tuv.getY(i) * 300 / 8);
  b.add(tg, road, new THREE.Matrix4().makeTranslation(0, 0.012, -178));

  // ---- houses ----
  const L = (zc: number, fx: number, o: GoaOpts) => goaHouse(b, new Frame(b, fx, 0, zc, Math.PI / 2), o);
  const Rr = (zc: number, fx: number, o: GoaOpts) => goaHouse(b, new Frame(b, fx, 0, zc, -Math.PI / 2), o);
  const houses: GoaOut[] = [
    L(15.5, -9.3, { w: 12.5, wall: "#e9b24a", trim: "#f6efe2", door: "#3a5a3a", balcao: true, veranda: true, roof: "#b8583e", seed: 1, pl: 1.2, litWins: [1] }),
    L(2.0, -6.6, { w: 11, wall: "#3f78c8", trim: "#f6efe2", door: "#7a3a24", balcao: true, veranda: false, roof: "#a8503a", seed: 2, pl: 0.85, litWins: [0] }),
    L(-9.8, -6.5, { w: 9.5, wall: "#f0ebde", trim: "#3f78c8", door: "#3f78c8", balcao: false, veranda: false, roof: "#b05a40", seed: 3, pl: 0.7, litWins: [] }),
    Rr(16.0, 6.6, { w: 11.5, wall: "#e68a9c", trim: "#f6efe2", door: "#2f5a8a", balcao: true, veranda: false, roof: "#a8503a", seed: 4, pl: 0.85, litWins: [2] }),
    Rr(2.8, 9.3, { w: 12.5, wall: "#6aa864", trim: "#f6efe2", door: "#7a3a24", balcao: true, veranda: true, roof: "#b8583e", seed: 5, pl: 1.2, litWins: [0, 3] }),
    Rr(-9.8, 6.5, { w: 9.5, wall: "#c8583e", trim: "#f2e4c8", door: "#3a4a6a", balcao: false, veranda: false, roof: "#9a4a36", seed: 6, pl: 0.7, litWins: [1] }),
  ];
  // compound walls with ball-finial gate pillars in front of the two houses without a porch
  const cw = plasterMat("goaCompound", "#ece4d2", 0.7), cap = flatMat("#c86a3a");
  for (const sx of [-1, 1]) {
    const x = sx * 3.35, z0 = -14.4, z1 = -5.3;
    for (const [a, c] of [[z0, -10.6], [-9.0, z1]]) { b.add(new THREE.BoxGeometry(0.25, 0.95, c - a).translate(0, 0.475, 0), cw, new THREE.Matrix4().makeTranslation(x, 0, (a + c) / 2)); b.add(new THREE.BoxGeometry(0.33, 0.08, c - a).translate(0, 0.99, 0), cap, new THREE.Matrix4().makeTranslation(x, 0, (a + c) / 2)); }
    for (const z of [-10.6, -9.0]) {
      b.add(new THREE.BoxGeometry(0.42, 1.4, 0.42).translate(0, 0.7, 0), cw, new THREE.Matrix4().makeTranslation(x, 0, z));
      b.add(new THREE.SphereGeometry(0.17, 12, 8), cap, new THREE.Matrix4().makeTranslation(x, 1.56, z));
    }
  }
  // ---- palms and bushes (left out where they would block a camera) ----
  const palms: [number, number, number, number][] = [
    [-4.6, 8.4, 10.5, 0.4], [4.7, 9.4, 9.5, -0.3], [-4.7, -4.3, 11, 0.2], [4.6, -4.4, 10, -0.5], [-5.0, 23, 9.5, 0.6], [5.0, 24, 11, -0.2],
    [-4.6, -16.5, 10.5, 0.5], [6.4, -17.5, 12, -0.4], [-9.5, -19, 13, 0.2], [9.0, -21, 11, -0.3], [-14, -16, 12, 0.3], [14, -15, 13, -0.2],
    [-16, 6, 13, 0.4], [16, 9, 12, -0.4], [-17, -6, 12.5, 0.1], [17, -4, 13, -0.1], [-15, 20, 12, 0.3], [15, 21, 11.5, -0.2],
  ];
  palms.forEach(([x, z, h, lean], i) => { if (!blocks(x - 1.5, x + 1.5, 0, h, z - 1.5, z + 1.5, true)) palm(b, x, z, h, i + 1, lean + (x < 0 ? Math.PI / 2 : -Math.PI / 2), 0.1); });
  // the far tree line along the fields: palms in clumps, then low hills
  const fr = rng(17);
  for (let i = 0; i < 46; i++) {
    const x = (fr() - 0.5) * 260, z = -60 - fr() * 140;
    if (Math.abs(x) < 4 + (-z - 60) * 0.02) continue;
    const h = 10 + fr() * 5, rot = fr() * 6;                        // (same random sequence as before the sunrise window)
    if (!inSunWindow(x, z)) palm(b, x, z, h, 100 + i, rot, 0.08);
  }
  for (let i = 0; i < 20; i++) { const x = (i % 2 ? -1 : 1) * (6 + fr() * 30), z = -22 - fr() * 34, h = 9 + fr() * 5, rot = fr() * 6; if (!inSunWindow(x, z)) palm(b, x, z, h, 200 + i, rot, 0.12); }
  const hill = new THREE.SphereGeometry(1, 28, 12, 0, TAU, 0, Math.PI / 2), hm = lam("goaHill", () => ({ color: "#6f7aa8" }));
  for (const [x, z, sx, sy, sz] of [[-180, -420, 160, 22, 60], [60, -460, 200, 30, 70], [260, -430, 150, 20, 60], [-330, -380, 140, 26, 60]] as const) b.add(hill, hm, new THREE.Matrix4().compose(V(x, -2, z), new THREE.Quaternion(), V(sx, sy, sz)));
  for (const [x, z, s, c] of [[-4.2, -8, 0.8, "#d8287a"], [4.2, -11.5, 0.8, "#e8408a"], [-4.1, -13, 0.75, "#ff6a2a"], [4.2, -6.5, 0.8, "#d8287a"], [-5.6, 7.9, 0.8, "#e8408a"], [5.6, 21.5, 0.8, "#ff6a2a"]] as const)
    bush(b, x, z, s, x * 7 + z, c);

  // ---- the Narkasur cart ----
  const cart = cartBuild(b, CART[0], CART[2]);
  // ...and another neighbourhood's effigy far out on the fields, a silhouette on its pole frame
  const far = lam("goaFarDemon", () => ({ map: farDemonTex(), alphaTest: 0.5, side: THREE.DoubleSide }));
  b.add(new THREE.PlaneGeometry(3.6, 7.2).translate(0, 3.6 + 1.2, 0), far, new THREE.Matrix4().makeTranslation(-17, 0, -74));
  for (const s of [-1, 1]) b.add(new THREE.CylinderGeometry(0.08, 0.08, 6.5, 6).translate(0, 3.25, 0), lam("bamboo", () => ({ map: bambooTex() })), new THREE.Matrix4().makeTranslation(-17 + s * 0.9, 0, -74.4));

  // ---- lanterns, bunting, lights across the street ----
  const strands: StrandSpec[] = [];
  const bunting = (za: number, zb: number, y: number, s: number) => {
    const pts = sag([-5.0, y, za], [5.0, y, zb], s, 36);
    b.add(ropeGeo(pts, 0.008), flatMat("#e8e0d0"));
    const cols = ["#e8302a", "#ffc21e", "#2a8a4a", "#2f6fd0", "#ff7a1a", "#e84a8a", "#f6efe2"];
    for (let i = 1; i < pts.length - 1; i++) {
      const p = pts[i], q = pts[i + 1], dir = q.clone().sub(p);
      const g = new THREE.BufferGeometry().setFromPoints([V(0, 0, 0), dir.clone().multiplyScalar(0.8), dir.clone().multiplyScalar(0.4).add(V(0, -0.32, 0))]);
      g.computeVertexNormals();
      b.add(g, lam("goaFlag" + (i % cols.length), () => ({ color: cols[i % cols.length], side: THREE.DoubleSide })), new THREE.Matrix4().makeTranslation(p.x, p.y, p.z));
    }
    strands.push({ pts: sag([-5.0, y + 0.35, za + 0.1], [5.0, y + 0.35, zb + 0.1], s * 1.1, 40), step: 0.24, cols: WARM, gain: 2.8, size: 0.022 });
    return pts;
  };
  const b1 = bunting(11.2, 10.6, 5.6, 0.7), b2 = bunting(6.8, 6.2, 5.9, 0.8), b3 = bunting(20.5, 20.0, 5.4, 0.6); // all in front of z = 6: nothing crosses the effigy from effigy_wide
  const KC = ["#ffc21e", "#e8302a", "#ff7a1a", "#f4ecd8", "#2fcf6a", "#ff3f8e"];
  const ks: KandilSpec[] = [];
  houses.forEach((h, i) => { if (h.star) ks.push({ p: h.star, col: KC[i % KC.length], size: 0.34, hang: 0.5, yaw: h.star[0] < 0 ? Math.PI / 2 : -Math.PI / 2, light: 2.6, gain: 2.3 }); });
  for (const [pts, off] of [[b1, 0], [b2, 2], [b3, 4]] as const) for (const t of [0.3, 0.7]) {
    const p = pts[Math.round(t * (pts.length - 1))];
    ks.push({ p: [p.x, p.y - 0.55, p.z], col: KC[(off + Math.round(t * 3)) % KC.length], size: 0.3, hang: 0.4, light: 0, gain: 2.2 });
  }
  const kand = new Kandils(ks);
  root.add(kand.group);
  b.build(root);

  // ---- diyas on the porch steps and sills, torches on the cart ----
  const ledge: DiyaSpec[] = [];
  for (const h of houses) { for (const p of h.stepLamps) ledge.push({ p, s: 0.95 }); for (const p of h.sills) ledge.push({ p, s: 0.9 }); }
  const dL = new Diyas(ledge, { poolR: 0 });
  const torch = new Diyas(cart.torches.map((p) => ({ p, s: 3.2 })), { poolR: 0, flameH: 0.09 });
  root.add(dL.group, torch.group);
  for (const p of cart.torches) { // torch staffs
    const m = new THREE.Mesh(new THREE.CylinderGeometry(0.025, 0.03, 0.95, 6).translate(0, -0.475, 0), woodMat("cartDark", "#6e4a2e"));
    m.position.set(p[0], p[1], p[2]); root.add(m);
  }
  // street lamps with warm pools, wires between them, firecracker litter on the road
  const lampB = new Batch();
  const lamps = [[-3.15, 12.5, Math.PI / 2], [3.15, 2.2, -Math.PI / 2], [-3.15, -6.5, Math.PI / 2], [-3.15, -17, Math.PI / 2]].map(([x, z, yaw]) => streetLamp(lampB, x, z, yaw));
  lampB.build(root);
  root.add(lightPools(lamps.map((p) => [p[0], 0, p[2]] as V3), 2.6, [0.34, 0.16, 0.05]));
  root.add(lightPools([...houses.map((h) => h.glow).map((p) => [p[0] + (p[0] < 0 ? 0.6 : -0.6), 0, p[2]] as V3), [CART[0], 0, CART[2] + 2.2]], 2.0, [0.22, 0.1, 0.03]));
  const wires: number[] = [];
  const wpts: V3[] = lamps.map((p) => [p[0] < 0 ? -3.15 : 3.15, 4.4, p[2]]);
  for (let i = 0; i + 1 < wpts.length; i++) sag(wpts[i], wpts[i + 1], 0.5, 16).forEach((p, k, a) => { if (k) wires.push(a[k - 1].x, a[k - 1].y, a[k - 1].z, p.x, p.y, p.z); });
  for (const p of wpts) sag(p, [p[0] < 0 ? -6.5 : 6.5, 5.6, p[2] + 0.5], 0.3, 8).forEach((q, k, a) => { if (k) wires.push(a[k - 1].x, a[k - 1].y, a[k - 1].z, q.x, q.y, q.z); });
  const wg = new THREE.BufferGeometry(); wg.setAttribute("position", new THREE.Float32BufferAttribute(wires, 3));
  const wl = new THREE.LineSegments(wg, new THREE.LineBasicMaterial({ color: "#1a1626" })); wl.layers.set(NOINK); root.add(wl);
  const lt = litterTex(); lt.anisotropy = 8;
  const litter = new THREE.Mesh(new THREE.PlaneGeometry(5.6, 32).rotateX(-Math.PI / 2), lam("crackerLitter", () => ({ map: lt, transparent: true, alphaTest: 0.3, depthWrite: false, polygonOffset: true, polygonOffsetFactor: -3, polygonOffsetUnits: -3 })));
  (litter.geometry.attributes.uv as THREE.BufferAttribute).array.forEach((_, i, arr) => { (arr as Float32Array)[i] *= i % 2 ? 4 : 0.7; });
  litter.position.set(0, 0.013, -4); litter.layers.set(NOINK); litter.renderOrder = 1.5; root.add(litter);
  const bulbs = new Bulbs(strands, 1);
  root.add(bulbs.group);

  const glows: GlowPoint[] = [
    ...cart.torches.map((p) => ({ p: [p[0], p[1] + 0.25, p[2]] as V3, col: [1.1, 0.55, 0.18] as V3, r: 3.2 })),
    ...lamps.map((p) => ({ p, col: [1.0, 0.62, 0.26] as V3, r: 5.0 })),
    ...houses.slice(0, 4).map((h) => ({ p: h.glow, col: [0.7, 0.4, 0.16] as V3, r: 3.0 })),
  ];
  // ---- the sunrise disc for the `burn` lens (sunriseAt): unlit and fog-free, far behind the paddy hills, so the hills
  // hide its lower part as it comes up (an alpha card out there is fogged to the horizon colour; an additive one
  // washes out to cream on the bright dawn sky). Shown only when the lens stands at the burn view (the camera only
  // zooms there), never in the street or effigy_low framings.
  const sun = new THREE.Mesh(new THREE.PlaneGeometry(1, 1), new THREE.MeshBasicMaterial({ map: sunTex(), transparent: true, depthWrite: false, fog: false }));
  sun.layers.set(NOINK); sun.renderOrder = -0.4; sun.frustumCulled = false; sun.visible = false;
  root.add(sun);
  const burnPos = V(...VIEWS.burn.pos);
  const kg = kand.glows(0.8);
  return {
    root,
    update: (fr: SetFrame) => {
      const t = fr.t; dL.update(t); torch.update(t); bulbs.update(t); kand.update(t); standIns(fr, MARKS, { effigy: 3.8 });
      sun.visible = fr.cam.position.distanceTo(burnPos) < 0.3;
      if (sun.visible) { const s = sunriseAt(t); sun.position.set(...s.p); sun.scale.setScalar(s.d); sun.quaternion.copy(fr.cam.quaternion); }
    },
    glows: () => [...glows, ...kg.slice(0, 2)],
  };
};

export const SET: SetModule = { name: "goa", build, VIEWS, MARKS, KENNEY: [] };
// (kept for the camera agent: the deck height under the effigy's feet)
export const GOA_DECK = DECK;
