// HALL kit v2 (owner SETS-A): modelled pieces + painted textures for the Sultan's pillared audience hall, 1330
// (research/COURT_FORT_COSTUME.md §1). Forms are modelled, not boxes: lathe-moulded bases and capitals, faceted
// lacquered shafts, bevelled ogee corbels with scroll ends and lotus-bud drops, rounded beams with gilt beads,
// coffers with gilt pendant bosses, cloth with folds (dais valance, hangings, curtains), a scalloped parasol, gathered
// bolsters with tassels, turned brass lamp stands, a censer, a strapped and studded chest, the die log with bark.
// Palette: the research colours (#8E2B22 lacquer, #C9A43A gold, #E6DCC8 lime plaster, #F2EEE6 drape) with value
// variation and wear, muted (no candy saturation). Every hero prop is built by a function returning its own Group so
// the set can swap it for a modelled GLB (setsa_kit heroProp).
import * as THREE from "three";
import { mergeGeometries } from "three/examples/jsm/utils/BufferGeometryUtils.js";
import { Batch, V, lam, boxGeo, quad } from "../build";
import { ctex } from "../paint";
import {
  TAU, U, pick, jit, blotch, rr, shadeHex, mixHex, rgba, star8, mtx, mtxE, metal, cachedGeo, flatGeo, rbox, bevelExtrude, latheGeo,
  clothGeo, canopyGeo, bolsterGeo2, archShape, archFrameShape, pointedArch, ntex,
} from "./setsa_kit";
import type { AddFn, G } from "./setsa_kit";

// ---------------- palette (research §1; muted, with value variation) ----------------
export const HALL_COL = {
  lacquer: "#8e2b22", lacquerDk: "#661d18", lacquerLt: "#a8463a", gold: "#c9a43a", goldDk: "#8c6a22", goldLt: "#e3c877",
  blue: "#34508e", red: "#a8402f", green: "#3f7d5a", cream: "#ede3cc", plaster: "#e6dcc8", white: "#f2eee6",
  indigo: "#2e3f6e", madder: "#9c3b2c", ochre: "#c29440", teak: "#7a4a2e", teakDk: "#4e2c1a", ivory: "#efe6d2",
};
const C = HALL_COL;

// ======================================================================================================
// textures
// ======================================================================================================
/** pillar shaft (8 facets around u, bottom -> top along v): red lacquer with wear (lighter rubbed streaks, darker
 *  grime low down, tiny chips), thin gold arris lines, a gold leaf collar at the foot and a hanging-leaf collar */
export const lacquerTex = () => ctex("ha2_lacquer", 512, 2048, (g, r) => {
  const W = 512, H = 2048, F = W / 8;
  const gr = g.createLinearGradient(0, 0, 0, H);
  gr.addColorStop(0, shadeHex(C.lacquer, 1.06)); gr.addColorStop(0.6, C.lacquer); gr.addColorStop(1, shadeHex(C.lacquer, 0.84));
  g.fillStyle = gr; g.fillRect(0, 0, W, H);
  for (let f = 0; f < 8; f++) {
    const x0 = f * F;
    g.fillStyle = rgba("#ffd8c6", 0.05 + 0.03 * r()); g.fillRect(x0 + F * U(r, 0.15, 0.5), 0, F * U(r, 0.15, 0.3), H);   // rubbed sheen
    for (let i = 0; i < 6; i++) blotch(g, x0 + U(r, 0, F), U(r, 200, H - 200), U(r, 30, 90), 0.4, r() < 0.5 ? "190,90,70" : "60,15,12", U(r, 0.05, 0.1));
    for (let i = 0; i < 5; i++) { g.fillStyle = rgba("#5a3524", 0.55); const y = U(r, 150, H - 150); g.fillRect(x0 + (r() < 0.5 ? 1 : F - 4), y, 3, U(r, 4, 14)); } // chips on the arrises
    g.fillStyle = rgba(C.gold, 0.75); g.fillRect(x0, 0, 2, H); g.fillRect(x0 + F - 2, 0, 2, H);
    for (let y = 320; y < H - 380; y += 120) {                                                     // painted gold vine
      g.strokeStyle = rgba(C.goldLt, 0.45); g.lineWidth = 2.2; g.beginPath(); g.moveTo(x0 + F / 2, y); g.quadraticCurveTo(x0 + F * 0.8, y + 30, x0 + F / 2, y + 60); g.quadraticCurveTo(x0 + F * 0.2, y + 90, x0 + F / 2, y + 120); g.stroke();
      g.fillStyle = rgba(C.goldLt, 0.55); g.beginPath(); g.ellipse(x0 + F * 0.66, y + 30, 3, 7, 0.6, 0, TAU); g.fill(); g.beginPath(); g.ellipse(x0 + F * 0.34, y + 90, 3, 7, -0.6, 0, TAU); g.fill();
    }
  }
  const grime = g.createLinearGradient(0, H - 420, 0, H); grime.addColorStop(0, "rgba(40,20,15,0)"); grime.addColorStop(1, "rgba(40,20,15,0.22)");
  g.fillStyle = grime; g.fillRect(0, H - 420, W, 420);
  const collar = (y0: number, up: boolean) => {
    g.fillStyle = C.gold; g.fillRect(0, up ? y0 - 110 : y0, W, 110);
    g.fillStyle = C.goldDk; g.fillRect(0, up ? y0 - 114 : y0 + 106, W, 5);
    for (let x = 0; x < W; x += F / 2) {
      const yb = up ? y0 - 110 : y0 + 110, tip = up ? yb - 105 : yb + 105;
      g.fillStyle = C.gold; g.beginPath(); g.moveTo(x, yb); g.quadraticCurveTo(x + F / 4, tip, x + F / 2, yb); g.fill();
      g.strokeStyle = rgba(C.goldDk, 0.85); g.lineWidth = 2.2; g.stroke();
      g.fillStyle = C.lacquerDk; g.beginPath(); g.moveTo(x + F / 4, yb + (up ? -10 : 10)); g.lineTo(x + F / 4 + 4, yb + (up ? -34 : 34)); g.lineTo(x + F / 4 - 4, yb + (up ? -34 : 34)); g.fill();
    }
    g.fillStyle = rgba(C.goldLt, 0.6); g.fillRect(0, up ? y0 - 104 : y0 + 6, W, 4);
    for (let x = 6; x < W; x += 16) { g.fillStyle = C.lacquerDk; g.beginPath(); g.arc(x, up ? y0 - 55 : y0 + 55, 3.5, 0, TAU); g.fill(); }
  };
  collar(H, true); collar(0, false);
});
/** capital lathe skin (u around, v up): gold neck band, red kalasha with gold lotus petals, a gold lotus flare */
export const capitalTex = () => ctex("ha2_capital", 512, 512, (g) => {
  g.fillStyle = C.lacquer; g.fillRect(0, 0, 512, 512);
  g.fillStyle = C.gold; g.fillRect(0, 430, 512, 82); g.fillStyle = C.goldDk; g.fillRect(0, 426, 512, 5);
  for (let x = 0; x < 512; x += 32) { // upright petals on the pot
    g.fillStyle = C.gold; g.beginPath(); g.moveTo(x, 430); g.quadraticCurveTo(x + 16, 250, x + 32, 430); g.fill();
    g.fillStyle = C.lacquerDk; g.beginPath(); g.moveTo(x + 9, 430); g.quadraticCurveTo(x + 16, 320, x + 23, 430); g.fill();
    g.strokeStyle = rgba(C.goldDk, 0.8); g.lineWidth = 2; g.beginPath(); g.moveTo(x, 430); g.quadraticCurveTo(x + 16, 250, x + 32, 430); g.stroke();
  }
  g.fillStyle = C.gold; g.fillRect(0, 0, 512, 150);                // the flare (top): gold, with dark petal lines
  for (let x = 0; x < 512; x += 32) { g.strokeStyle = rgba(C.goldDk, 0.8); g.lineWidth = 2.5; g.beginPath(); g.moveTo(x, 150); g.quadraticCurveTo(x + 16, 40, x + 32, 150); g.stroke(); }
  g.fillStyle = C.goldLt; g.fillRect(0, 0, 512, 10);
});
/** carved panel (bracket faces, abacus, dais apron): lacquer field, an inset gold border + corner rosettes */
export const panelTex = (key: string, base: string, line: string) => ctex("ha2_panel_" + key, 256, 256, (g, r) => {
  g.fillStyle = base; g.fillRect(0, 0, 256, 256);
  for (let i = 0; i < 5; i++) blotch(g, U(r, 0, 256), U(r, 0, 256), U(r, 40, 90), 1.2, r() < 0.5 ? "255,220,200" : "30,10,10", 0.06);
  g.fillStyle = rgba("#ffffff", 0.06); g.fillRect(0, 0, 256, 16);
  g.fillStyle = rgba("#000000", 0.1); g.fillRect(0, 240, 256, 16);
  g.strokeStyle = line; g.lineWidth = 6; g.strokeRect(22, 22, 212, 212);
  g.strokeStyle = rgba(shadeHex(line, 0.6), 0.7); g.lineWidth = 2; g.strokeRect(31, 31, 194, 194);
  for (const [x, y] of [[22, 22], [234, 22], [22, 234], [234, 234]]) { g.fillStyle = line; g.beginPath(); g.arc(x, y, 8, 0, TAU); g.fill(); }
  g.fillStyle = rgba(line, 0.55); star8(g, 128, 128, 26, 0.6); g.fill();
});
/** beam frieze, a square tile (u along the beam, v across the face): lacquer, a muted-blue lozenge with a rosette,
 *  gold rules top and bottom */
export const beamTex = () => ctex("ha2_beam", 256, 256, (g, r) => {
  g.fillStyle = C.lacquer; g.fillRect(0, 0, 256, 256);
  for (let i = 0; i < 4; i++) blotch(g, U(r, 0, 256), U(r, 0, 256), U(r, 40, 90), 1.4, r() < 0.5 ? "255,210,190" : "30,10,10", 0.06);
  g.fillStyle = C.gold; g.fillRect(0, 0, 256, 20); g.fillRect(0, 236, 256, 20);
  g.fillStyle = C.goldDk; g.fillRect(0, 20, 256, 3); g.fillRect(0, 233, 256, 3);
  g.fillStyle = C.blue; g.beginPath(); g.moveTo(128, 48); g.lineTo(218, 128); g.lineTo(128, 208); g.lineTo(38, 128); g.closePath(); g.fill();
  g.strokeStyle = C.gold; g.lineWidth = 5; g.stroke();
  for (let k = 0; k < 8; k++) { const a = (k / 8) * TAU; g.fillStyle = k % 2 ? C.cream : C.goldLt; g.beginPath(); g.ellipse(128 + Math.cos(a) * 23, 128 + Math.sin(a) * 23, 16, 7, a, 0, TAU); g.fill(); }
  g.fillStyle = C.red; g.beginPath(); g.arc(128, 128, 11, 0, TAU); g.fill();
  for (const x of [0, 256]) { g.fillStyle = C.goldLt; g.beginPath(); g.arc(x, 128, 9, 0, TAU); g.fill(); }
});
/** star-panel coffer (one image per 3.4 m coffer): field, a large 8-point star with a rosette, corner quarter stars,
 *  a cream + red frame (v 0 blue, 1 green, 2 red) */
export const cofferTex = (v: number) => ctex("ha2_coffer" + v, 1024, 1024, (g, r) => {
  const S = 1024, field = v === 1 ? C.green : v === 2 ? "#8e3428" : C.blue, st = v === 1 ? C.red : v === 2 ? C.blue : C.red, st2 = v === 1 ? C.blue : C.green;
  g.fillStyle = field; g.fillRect(0, 0, S, S);
  for (let i = 0; i < 10; i++) blotch(g, U(r, 0, S), U(r, 0, S), U(r, 120, 300), 1.2, r() < 0.5 ? "255,240,220" : "10,10,30", 0.06);
  for (let i = 0; i < 60; i++) {
    const x = U(r, 70, S - 70), y = U(r, 70, S - 70);
    if (Math.hypot(x - S / 2, y - S / 2) < 340) continue;
    g.fillStyle = rgba(C.goldLt, 0.85); star8(g, x, y, U(r, 7, 11), 0.5); g.fill();
  }
  for (const [cx, cy] of [[0, 0], [S, 0], [0, S], [S, S]]) {
    star8(g, cx, cy, 250, 0.74); g.fillStyle = C.cream; g.fill();
    star8(g, cx, cy, 232, 0.74); g.fillStyle = st2; g.fill();
    star8(g, cx, cy, 120, 0.7); g.fillStyle = C.goldLt; g.fill();
  }
  star8(g, S / 2, S / 2, 330, 0.76); g.fillStyle = C.cream; g.fill();
  star8(g, S / 2, S / 2, 306, 0.76); g.fillStyle = st; g.fill();
  star8(g, S / 2, S / 2, 212, 0.72); g.fillStyle = C.gold; g.fill();
  star8(g, S / 2, S / 2, 192, 0.72); g.fillStyle = field; g.fill();
  for (let k = 0; k < 8; k++) { const a = (k / 8) * TAU + TAU / 16; g.fillStyle = C.cream; g.beginPath(); g.ellipse(S / 2 + Math.cos(a) * 110, S / 2 + Math.sin(a) * 110, 60, 24, a, 0, TAU); g.fill(); }
  g.lineWidth = 3; g.strokeStyle = rgba("#1d2448", 0.5);
  star8(g, S / 2, S / 2, 330, 0.76); g.stroke();
  for (const [cx, cy] of [[0, 0], [S, 0], [0, S], [S, S]]) { star8(g, cx, cy, 250, 0.74); g.stroke(); }
  g.strokeStyle = C.cream; g.lineWidth = 26; g.strokeRect(13, 13, S - 26, S - 26);
  g.strokeStyle = C.red; g.lineWidth = 9; g.strokeRect(32, 32, S - 64, S - 64);
  for (let x = 60; x < S - 40; x += 48) for (const y of [13, S - 13]) { g.fillStyle = C.red; g.beginPath(); g.arc(x, y, 5, 0, TAU); g.fill(); g.beginPath(); g.arc(y, x, 5, 0, TAU); g.fill(); }
});
/** lime plaster floor (2048 px = 6.8 m): warm cream, polished mottling, thin panel joints every 1.7 m, a few scuffs */
export const floorTex = () => ctex("ha2_floor", 2048, 2048, (g, r) => {
  const S = 2048, P = S / 4;
  g.fillStyle = C.plaster; g.fillRect(0, 0, S, S);
  for (let i = 0; i < 50; i++) blotch(g, U(r, 0, S), U(r, 0, S), U(r, 120, 400), 1.3, r() < 0.6 ? "150,120,90" : "255,252,240", U(r, 0.04, 0.08));
  for (let i = 0; i < 4; i++) for (let k = 0; k < 4; k++) { g.fillStyle = jit(r, C.plaster, 0.025, 3, 0.1); g.globalAlpha = 0.45; g.fillRect(i * P + 3, k * P + 3, P - 6, P - 6); g.globalAlpha = 1; }
  g.fillStyle = rgba("#8f7a5e", 0.5); for (let i = 0; i <= 4; i++) { g.fillRect(i * P - 1.5, 0, 3, S); g.fillRect(0, i * P - 1.5, S, 3); }
  g.fillStyle = rgba("#ffffff", 0.3); for (let i = 0; i <= 4; i++) { g.fillRect(i * P + 2, 0, 2, S); g.fillRect(0, i * P + 2, S, 2); }
  for (let i = 0; i < 260; i++) { g.fillStyle = r() < 0.6 ? "rgba(120,95,70,0.22)" : "rgba(255,252,240,0.35)"; g.beginPath(); g.arc(U(r, 0, S), U(r, 0, S), U(r, 1, 2.6), 0, TAU); g.fill(); }
});
/** cotton dhurrie (u across, v along; 512 x 1024 per 2 x 4 m repeat): madder field, indigo + cream border stripes,
 *  a column of stepped lozenges; weave lines */
export const rugTex = (v: number) => ctex("ha2_rug" + v, 512, 1024, (g, r) => {
  const W = 512, H = 1024, field = v === 1 ? C.indigo : C.madder, acc = v === 1 ? C.madder : C.indigo;
  g.fillStyle = field; g.fillRect(0, 0, W, H);
  for (let y = 0; y < H; y += 5) { g.fillStyle = rgba(r() < 0.5 ? "#ffffff" : "#000000", 0.035); g.fillRect(0, y, W, 2); }
  const band = (x: number, w: number, col: string) => { g.fillStyle = col; g.fillRect(x, 0, w, H); g.fillRect(W - x - w, 0, w, H); };
  band(0, 26, C.cream); band(26, 30, acc); band(56, 10, C.ochre); band(66, 8, C.cream);
  for (let y = 0; y < H; y += 32) { g.fillStyle = acc; for (const x0 of [0, W - 26]) { g.beginPath(); g.moveTo(x0, y); g.lineTo(x0 + 13, y + 16); g.lineTo(x0 + 26, y); g.lineTo(x0 + 26, y + 6); g.lineTo(x0 + 13, y + 22); g.lineTo(x0, y + 6); g.fill(); } }
  for (let y = 0; y < H; y += 256) {
    const cx = W / 2, cy = y + 128;
    for (const [s, col] of [[110, C.cream], [92, acc], [62, C.ochre], [40, field], [20, C.cream]] as [number, string][]) {
      g.fillStyle = col; g.beginPath();
      for (let k = 0; k < 8; k++) { const a = (k / 8) * TAU; const st = k % 2 ? 0.86 : 1; g.lineTo(cx + Math.cos(a) * s * st * 1.1, cy + Math.sin(a) * s * st); }
      g.closePath(); g.fill();
    }
    for (const sx of [-1, 1]) { g.fillStyle = C.cream; g.fillRect(cx + sx * 160 - 12, cy - 12, 24, 24); g.fillStyle = acc; g.fillRect(cx + sx * 160 - 6, cy - 6, 12, 12); }
  }
  for (let i = 0; i < 8; i++) blotch(g, U(r, 0, W), U(r, 0, H), U(r, 60, 160), 1, "40,20,10", 0.06); // wear
});
/** white cotton (dais cover, valance): soft warm white with a woven gold border at v ~ top, little red diamonds */
export const drapeTex = () => ctex("ha2_drape", 1024, 256, (g, r) => {
  const W = 1024, H = 256;
  g.fillStyle = C.white; g.fillRect(0, 0, W, H);
  for (let i = 0; i < 8; i++) blotch(g, U(r, 0, W), U(r, 40, H), U(r, 60, 140), 1.2, "190,180,170", 0.06);
  g.fillStyle = C.gold; g.fillRect(0, 0, W, 34); g.fillStyle = C.goldDk; g.fillRect(0, 34, W, 4);
  for (let x = 16; x < W; x += 32) { g.fillStyle = C.red; g.beginPath(); g.moveTo(x, 8); g.lineTo(x + 8, 17); g.lineTo(x, 26); g.lineTo(x - 8, 17); g.fill(); }
  g.fillStyle = rgba(C.gold, 0.9); g.fillRect(0, H - 22, W, 12);
});
/** quilted white mattress with a red border (one image per face) */
export const mattressTex = () => ctex("ha2_mattress", 512, 512, (g) => {
  g.fillStyle = C.white; g.fillRect(0, 0, 512, 512);
  g.strokeStyle = rgba("#a39aae", 0.4); g.lineWidth = 2;
  for (let k = -512; k < 1024; k += 48) { g.beginPath(); g.moveTo(k, 0); g.lineTo(k + 512, 512); g.stroke(); g.beginPath(); g.moveTo(k + 512, 0); g.lineTo(k, 512); g.stroke(); }
  for (let x = 24; x < 512; x += 48) for (let y = 24; y < 512; y += 48) { g.fillStyle = rgba("#b8aec0", 0.5); g.beginPath(); g.arc(x, y, 3, 0, TAU); g.fill(); }
  g.strokeStyle = C.red; g.lineWidth = 24; g.strokeRect(12, 12, 488, 488);
  g.strokeStyle = C.gold; g.lineWidth = 5; g.strokeRect(28, 28, 456, 456);
});
/** brocade (512 px repeat): an ogival trellis of gold lattice lines (two families of curves in antiphase touching at
 *  the nodes) with an eight-petal rosette on every node and an upright lotus spray (three petals, two leaves, a stem)
 *  in every cell. No loop-and-tail boteh: at small sizes that read as rows of the digit 6 (review v1). */
export const brocadeTex = (key: string, base: string, motif: string) => ctex("ha3_brocade_" + key, 512, 512, (g, r) => {
  g.fillStyle = base; g.fillRect(0, 0, 512, 512);
  for (let i = 0; i < 6; i++) blotch(g, U(r, 0, 512), U(r, 0, 512), U(r, 60, 140), 1.2, r() < 0.5 ? "255,220,200" : "20,5,5", 0.05);
  const S = 64, P = 256, A = S / 2, dark = shadeHex(base, 0.62), inner = mixHex(base, motif, 0.35);
  const curve = (k: number, ox: number, w: number, col: string) => { // x = kS + A sin(2 pi y / P + k pi)
    g.strokeStyle = col; g.lineWidth = w; g.lineJoin = "round"; g.beginPath();
    for (let y = -8; y <= 520; y += 4) { const x = k * S + ox + A * Math.sin((TAU * y) / P + k * Math.PI); if (y === -8) g.moveTo(x, y); else g.lineTo(x, y); }
    g.stroke();
  };
  for (let k = -1; k <= 8; k++) { curve(k, 1.6, 6.5, dark); curve(k, 0, 4.2, motif); }
  const rosette = (x: number, y: number) => {
    g.fillStyle = dark; g.beginPath(); g.arc(x, y, 15, 0, TAU); g.fill();
    for (let q = 0; q < 8; q++) { const t = (q / 8) * TAU + Math.PI / 8; g.fillStyle = motif; g.beginPath(); g.ellipse(x + Math.cos(t) * 8.5, y + Math.sin(t) * 8.5, 7.5, 3.8, t, 0, TAU); g.fill(); }
    g.fillStyle = dark; g.beginPath(); g.arc(x, y, 4.6, 0, TAU); g.fill(); g.fillStyle = C.cream; g.beginPath(); g.arc(x, y, 2.3, 0, TAU); g.fill();
  };
  const lotus = (x: number, y: number) => {
    g.strokeStyle = motif; g.lineWidth = 3; g.beginPath(); g.moveTo(x, y + 38); g.lineTo(x, y + 6); g.stroke();                          // stem
    for (const sd of [-1, 1]) { g.fillStyle = motif; g.beginPath(); g.ellipse(x + sd * 10, y + 27, 11, 4.2, sd * 0.55, 0, TAU); g.fill(); } // leaves
    g.fillStyle = motif;
    for (const sd of [-1, 1]) { g.beginPath(); g.moveTo(x, y + 8); g.quadraticCurveTo(x + sd * 25, y + 4, x + sd * 21, y - 19); g.quadraticCurveTo(x + sd * 11, y - 4, x, y + 8); g.fill(); } // side petals
    g.beginPath(); g.moveTo(x, y - 31); g.quadraticCurveTo(x + 13, y - 10, x, y + 8); g.quadraticCurveTo(x - 13, y - 10, x, y - 31); g.fill(); // centre petal
    g.strokeStyle = inner; g.lineWidth = 1.6; g.beginPath(); g.moveTo(x, y + 2); g.lineTo(x, y - 21); g.stroke();                       // vein
    for (const sd of [-1, 1]) { g.beginPath(); g.moveTo(x + sd * 4, y + 4); g.quadraticCurveTo(x + sd * 15, y, x + sd * 15, y - 12); g.stroke(); }
    g.fillStyle = dark; g.beginPath(); g.ellipse(x, y + 9, 7, 3, 0, 0, TAU); g.fill();                                                    // calyx
  };
  for (let k = -1; k <= 8; k++) for (let j = -1; j <= 2; j++) {
    const x = k * S + S / 2, even = ((k % 2) + 2) % 2 === 0;
    rosette(x, j * P + (even ? P / 4 : (3 * P) / 4));
    lotus(x, j * P + (even ? (3 * P) / 4 : P / 4));
  }
});
/** hexagon tile dado (Nimatnama wall): navy hexagons on terracotta, cream links, gold dots; 512 px = 1 m */
export const hexTileTex = () => ctex("ha2_hex", 512, 512, (g) => {
  g.fillStyle = "#b8664a"; g.fillRect(0, 0, 512, 512);
  const R = 46, dx = R * Math.sqrt(3), dy = R * 1.5;
  for (let row = -1; row < 512 / dy + 2; row++) for (let i = -1; i < 512 / dx + 2; i++) {
    const cx = i * dx + (row % 2 ? dx / 2 : 0), cy = row * dy;
    g.beginPath(); for (let k = 0; k < 6; k++) { const a = (k / 6) * TAU + Math.PI / 6; g.lineTo(cx + Math.cos(a) * R * 0.86, cy + Math.sin(a) * R * 0.86); } g.closePath();
    g.fillStyle = "#2c3a66"; g.fill(); g.strokeStyle = C.cream; g.lineWidth = 6; g.stroke();
    g.fillStyle = C.goldLt; g.beginPath(); g.arc(cx, cy, 7, 0, TAU); g.fill();
  }
});
/** painted plaster wall field (one image per panel): cream with a red + blue painted frame and a central star medallion */
export const wallPanelTex = (key: string, base = "#e9dcbf") => ctex("ha2_wall_" + key, 1024, 1024, (g, r) => {
  g.fillStyle = base; g.fillRect(0, 0, 1024, 1024);
  for (let i = 0; i < 16; i++) blotch(g, U(r, 0, 1024), U(r, 0, 1024), U(r, 80, 260), 1.3, r() < 0.6 ? "150,110,80" : "255,250,235", U(r, 0.04, 0.08));
  g.strokeStyle = C.red; g.lineWidth = 12; g.strokeRect(48, 48, 928, 928);
  g.strokeStyle = C.blue; g.lineWidth = 5; g.strokeRect(68, 68, 888, 888);
  for (const [x, y] of [[48, 48], [976, 48], [48, 976], [976, 976]]) { g.fillStyle = C.gold; star8(g, x, y, 30, 0.6); g.fill(); }
  g.fillStyle = rgba(C.red, 0.85); star8(g, 512, 512, 110, 0.72); g.fill();
  g.fillStyle = C.goldLt; star8(g, 512, 512, 64, 0.72); g.fill();
});
/** blue arch-frame band with a cream running motif (u along, v across) */
export const archBandTex = () => ctex("ha2_archband", 512, 128, (g) => {
  g.fillStyle = "#2f4a86"; g.fillRect(0, 0, 512, 128);
  g.fillStyle = C.gold; g.fillRect(0, 0, 512, 10); g.fillRect(0, 118, 512, 10);
  for (let x = 0; x < 512; x += 64) {
    g.fillStyle = C.cream; g.beginPath(); g.moveTo(x + 32, 24); g.quadraticCurveTo(x + 58, 64, x + 32, 104); g.quadraticCurveTo(x + 6, 64, x + 32, 24); g.fill();
    g.fillStyle = C.red; g.beginPath(); g.arc(x + 32, 64, 8, 0, TAU); g.fill();
    g.fillStyle = C.goldLt; g.beginPath(); g.arc(x, 64, 5, 0, TAU); g.fill();
  }
});
/** red silk parasol canopy (u around, v rim -> apex): gold rib seams, a gold border band at the rim */
export const parasolTex = (N: number) => ctex("ha2_parasol" + N, 1024, 256, (g) => {
  g.fillStyle = "#982a28"; g.fillRect(0, 0, 1024, 256);
  for (let x = 0; x < 1024; x++) { const s = Math.cos((x / 1024) * TAU * N); g.fillStyle = s > 0 ? `rgba(60,0,10,${0.16 * s})` : `rgba(255,200,180,${-0.08 * s})`; g.fillRect(x, 0, 1, 256); }
  for (let k = 0; k < N; k++) { g.fillStyle = C.gold; g.fillRect(k * (1024 / N) - 3, 0, 6, 256); }
  g.fillStyle = C.gold; g.fillRect(0, 214, 1024, 42); g.fillStyle = C.goldDk; g.fillRect(0, 210, 1024, 4);
  for (let x = 16; x < 1024; x += 40) { g.fillStyle = "#982a28"; star8(g, x, 235, 11, 0.55); g.fill(); }
});
/** gold fringe of tassels (cut-out), u around, v down from the rim */
export const fringeTex = () => ctex("ha2_fringe", 512, 64, (g) => {
  g.clearRect(0, 0, 512, 64);
  g.fillStyle = C.gold; g.fillRect(0, 0, 512, 12);
  for (let x = 4; x < 512; x += 12) {
    g.fillStyle = x % 24 < 12 ? C.gold : C.goldLt;
    g.beginPath(); g.moveTo(x, 10); g.lineTo(x + 6, 10); g.lineTo(x + 5, 50); g.lineTo(x + 1, 50); g.closePath(); g.fill();
    g.beginPath(); g.arc(x + 3, 52, 4, 0, TAU); g.fill();
  }
});
/** jali (pierced stone screen): 8-point star lattice, the holes transparent (alphaTest); 512 px per 1 m */
export const jaliTex = () => ctex("ha2_jali", 512, 512, (g) => {
  g.fillStyle = "#e4d2b0"; g.fillRect(0, 0, 512, 512);
  g.globalCompositeOperation = "destination-out";
  for (let i = 0; i < 4; i++) for (let k = 0; k < 4; k++) {
    const cx = i * 128 + 64, cy = k * 128 + 64;
    star8(g, cx, cy, 44, 0.72); g.fill();
    for (const [dx, dy] of [[64, 0], [0, 64], [64, 64]]) { g.beginPath(); g.arc(cx + dx, cy + dy, 13, 0, TAU); g.fill(); }
  }
  g.globalCompositeOperation = "source-over";
  g.strokeStyle = rgba("#9a7e5a", 0.6); g.lineWidth = 3;
  for (let i = 0; i < 4; i++) for (let k = 0; k < 4; k++) { star8(g, i * 128 + 64, k * 128 + 64, 50, 0.72); g.stroke(); }
});
/** tree bark for the die log (u around, v up): vertical fissures */
export const barkTex = () => ctex("ha2_bark", 512, 256, (g, r) => {
  g.fillStyle = "#6e4a32"; g.fillRect(0, 0, 512, 256);
  for (let i = 0; i < 70; i++) {
    let x = U(r, 0, 512), y = 0; const w = U(r, 3, 7);
    g.strokeStyle = rgba("#36221a", U(r, 0.35, 0.6)); g.lineWidth = w; g.lineCap = "round";
    g.beginPath(); g.moveTo(x, y);
    while (y < 256) { y += U(r, 20, 40); x += U(r, -6, 6); g.lineTo(x, y); }
    g.stroke();
  }
  for (let i = 0; i < 50; i++) { g.fillStyle = rgba("#a07a56", 0.32); g.fillRect(U(r, 0, 512), U(r, 0, 256), U(r, 6, 18), U(r, 20, 50)); }
});
export const barkN = () => ntex("ha2_barkN", 256, 128, (g, r) => {
  g.fillStyle = "#c0c0c0"; g.fillRect(0, 0, 256, 128);
  for (let i = 0; i < 46; i++) { let x = U(r, 0, 256), y = -10; g.strokeStyle = "#202020"; g.lineWidth = U(r, 2, 4); g.beginPath(); g.moveTo(x, y); while (y < 140) { y += U(r, 10, 20); x += U(r, -3, 3); g.lineTo(x, y); } g.stroke(); }
}, 3);
/** end grain of the log top (disc uv): growth rings, radial checks, a darker heart, a hammer-scuffed ring */
export const endGrainTex = () => ctex("ha3_endgrain", 512, 512, (g, r) => {
  g.fillStyle = "#bf9466"; g.fillRect(0, 0, 512, 512);
  for (let k = 22; k > 0; k--) {
    g.beginPath(); for (let i = 0; i <= 64; i++) { const a = (i / 64) * TAU, rad = k * 11.5 * (1 + 0.03 * Math.sin(a * 3 + k)); g.lineTo(256 + Math.cos(a) * rad, 256 + Math.sin(a) * rad); }
    g.strokeStyle = rgba("#86583a", k % 3 ? 0.32 : 0.55); g.lineWidth = k % 3 ? 1.6 : 2.6; g.stroke();
  }
  g.fillStyle = rgba("#734628", 0.5); g.beginPath(); g.arc(256, 256, 20, 0, TAU); g.fill();
  // drying checks: dark radial cracks from the heart, two wide V splits reaching the bark
  for (let i = 0; i < 7; i++) {
    const a = U(r, 0, TAU), r0 = U(r, 20, 60), r1 = U(r, 150, 250), wob = U(r, -0.06, 0.06);
    g.strokeStyle = rgba("#3a2214", 0.7); g.lineWidth = U(r, 2, 4); g.lineCap = "round";
    g.beginPath(); g.moveTo(256 + Math.cos(a) * r0, 256 + Math.sin(a) * r0);
    for (let k = 1; k <= 6; k++) { const rr2 = r0 + (r1 - r0) * (k / 6), aa = a + wob * Math.sin(k * 1.7); g.lineTo(256 + Math.cos(aa) * rr2, 256 + Math.sin(aa) * rr2); }
    g.stroke();
  }
  for (const a of [U(r, 0, TAU), U(r, 0, TAU)]) {
    g.fillStyle = rgba("#2e1a10", 0.85); g.beginPath(); g.moveTo(256 + Math.cos(a) * 120, 256 + Math.sin(a) * 120);
    g.lineTo(256 + Math.cos(a - 0.045) * 252, 256 + Math.sin(a - 0.045) * 252); g.lineTo(256 + Math.cos(a + 0.045) * 252, 256 + Math.sin(a + 0.045) * 252); g.closePath(); g.fill();
  }
  g.beginPath(); g.arc(256, 256, 250, 0, TAU); g.lineWidth = 14; g.strokeStyle = "#6a4428"; g.stroke();
  g.fillStyle = rgba("#3a2a24", 0.22); g.beginPath(); g.arc(256, 256, 110, 0, TAU); g.fill();
});
/** the die face (the coin's design, engraved: an abstract calligraphy-like swirl inside a beaded rim; no letters) */
export const dieFaceTex = () => ctex("ha2_dieface", 256, 256, (g) => {
  g.fillStyle = "#6c7380"; g.fillRect(0, 0, 256, 256);
  g.fillStyle = "#565d6a"; g.beginPath(); g.arc(128, 128, 88, 0, TAU); g.fill();
  g.strokeStyle = "#c6ccd4"; g.lineWidth = 3; g.beginPath(); g.arc(128, 128, 88, 0, TAU); g.stroke();
  for (let k = 0; k < 36; k++) { const a = (k / 36) * TAU; g.fillStyle = "#b6bcc8"; g.beginPath(); g.arc(128 + Math.cos(a) * 78, 128 + Math.sin(a) * 78, 3, 0, TAU); g.fill(); }
  g.strokeStyle = "#d4d9e2"; g.lineWidth = 6; g.lineCap = "round";
  g.beginPath(); g.moveTo(80, 150); g.bezierCurveTo(100, 90, 150, 170, 170, 110); g.stroke();
  g.beginPath(); g.moveTo(90, 110); g.quadraticCurveTo(128, 70, 166, 150); g.stroke();
  g.beginPath(); g.arc(128, 160, 14, 0.4, 4.4); g.stroke();
  g.fillStyle = "#d4d9e2"; for (const [x, y] of [[100, 128], [150, 95], [140, 175]]) { g.beginPath(); g.arc(x, y, 5, 0, TAU); g.fill(); }
});
/** chest boards (box-projected, 1 m per repeat): teak boards with grain, a few knots */
export const teakTex = () => ctex("ha2_teak", 512, 512, (g, r) => {
  for (let i = 0; i < 6; i++) { g.fillStyle = jit(r, C.teak, 0.07, 3, 0.1); g.fillRect(0, i * 85.4, 512, 85.4); g.fillStyle = rgba(C.teakDk, 0.75); g.fillRect(0, i * 85.4, 512, 3); }
  for (let i = 0; i < 30; i++) { g.strokeStyle = rgba("#3a2214", 0.2); g.lineWidth = 2; const y = U(r, 0, 512); g.beginPath(); g.moveTo(0, y); g.bezierCurveTo(170, y + U(r, -8, 8), 340, y + U(r, -8, 8), 512, y + U(r, -6, 6)); g.stroke(); }
  for (let i = 0; i < 3; i++) { const x = U(r, 40, 470), y = U(r, 40, 470); g.strokeStyle = rgba("#3a2214", 0.4); g.lineWidth = 2; g.beginPath(); g.ellipse(x, y, 12, 6, 0, 0, TAU); g.stroke(); }
});
/** studded iron strap (u along) */
export const strapTex = () => ctex("ha2_strap", 256, 64, (g) => {
  g.fillStyle = "#4a4650"; g.fillRect(0, 0, 256, 64);
  g.fillStyle = rgba("#ffffff", 0.14); g.fillRect(0, 0, 256, 8);
  g.fillStyle = rgba("#000000", 0.2); g.fillRect(0, 56, 256, 8);
});

// ======================================================================================================
// pillar, beams, coffers
// ======================================================================================================
export type HallMats = { lacquer: THREE.Material; shaft: THREE.Material; panel: THREE.Material; gold: THREE.Material; stone: THREE.Material; capital: THREE.Material };

/** octagonal prism r (circumradius) x h, base at y 0, flat facets, uv u around / v up */
export const octGeo = (r: number, h: number, r2 = r) => cachedGeo(`oct_${r}_${h}_${r2}`, () => flatGeo(new THREE.CylinderGeometry(r2, r, h, 8, 1).rotateY(Math.PI / 8).translate(0, h / 2, 0)));
/** ogee corbel along +x: length L, thickness w, height hgt; the underside starts steep at the column face, swings
 *  out in an S-curve to a short vertical tip; bevelled edges. Base at y 0, centred on z. */
export const ogeeCorbelGeo = (L: number, w: number, hgt: number, tip: number) => cachedGeo(`ogee_${L}_${w}_${hgt}_${tip}`, () => {
  const s = new THREE.Shape();
  s.moveTo(0, 0); s.lineTo(L * 0.18, 0);
  const n = 14;
  for (let i = 1; i <= n; i++) {
    const t = i / n, x = L * 0.18 + (L - L * 0.18) * t;
    const e = t < 0.5 ? 2 * t * t : 1 - 2 * (1 - t) * (1 - t);         // S-curve
    s.lineTo(x, (hgt - tip) * e);
  }
  s.lineTo(L, hgt); s.lineTo(0, hgt); s.closePath();
  const g = bevelExtrude(s, w, Math.min(0.02, w * 0.12), 1, 4).translate(0, 0, -w / 2);
  return g;
});
/** lotus-bud drop (gold), hanging from y 0 down by h */
export const budGeo = (h: number) => latheGeo(`bud_${h}`, [[0, -h], [0.18 * h, -0.86 * h], [0.26 * h, -0.62 * h], [0.2 * h, -0.4 * h], [0.12 * h, -0.3 * h], [0.17 * h, -0.2 * h], [0.15 * h, -0.08 * h], [0.08 * h, 0], [0, 0]], 12);
/** gilt pendant boss for a coffer centre (a stepped muqarnas-like drop), hanging from y 0, height h */
export const bossGeo = (h: number) => latheGeo(`boss2_${h}`, [[0, -h], [0.1 * h, -0.97 * h], [0.14 * h, -0.86 * h], [0.1 * h, -0.78 * h], [0.24 * h, -0.7 * h], [0.26 * h, -0.6 * h],
  [0.2 * h, -0.55 * h], [0.4 * h, -0.45 * h], [0.42 * h, -0.34 * h], [0.34 * h, -0.3 * h], [0.6 * h, -0.2 * h], [0.62 * h, -0.1 * h], [0.5 * h, -0.06 * h], [0.66 * h, 0], [0, 0]], 8, true);

/** a hall pillar at (x, z): rounded stone plinth, moulded lathe base (torus / scotia / torus, lacquer + gold),
 *  faceted lacquered shaft with gold torus rings, moulded capital (gold neck, lacquered kalasha with gold petals,
 *  gold lotus flare), rounded abacus, two tiers of bevelled ogee corbels with lotus-bud drops; top at `top` */
export const hallPillar = (add: AddFn, M: HallMats, x: number, z: number, top: number, dirs: [boolean, boolean, boolean, boolean] = [true, true, true, true]) => {
  rbox(add, M.stone, x - 0.37, x + 0.37, 0, 0.3, z - 0.37, z + 0.37, 0.05, { seg: 2 });
  add(latheGeo("hp_base", [[0.33, 0], [0.335, 0.04], [0.32, 0.08], [0.29, 0.1], [0.26, 0.11], [0.255, 0.15], [0.275, 0.18], [0.28, 0.21], [0.265, 0.24], [0.235, 0.25], [0.215, 0.27], [0.215, 0.3]], 24), M.gold, mtx(x, 0.3, z));
  const sh0 = 0.58, sh1 = top - 1.0;
  add(octGeo(0.205, sh1 - sh0), M.shaft, mtx(x, sh0, z));
  const ring = latheGeo("hp_ring", [[0.205, 0], [0.235, 0.012], [0.245, 0.035], [0.235, 0.058], [0.205, 0.07]], 24);
  for (const y of [sh0, sh0 + (sh1 - sh0) * 0.47, sh1 - 0.07]) add(ring, M.gold, mtx(x, y, z));
  // capital: gold neck torus, lacquered kalasha with petals, gold lotus flare (one lathe, painted by capitalTex)
  add(latheGeo("hp_cap", [[0.205, 0], [0.24, 0.02], [0.25, 0.05], [0.23, 0.08], [0.25, 0.1], [0.29, 0.16], [0.3, 0.22], [0.28, 0.28], [0.24, 0.32], [0.23, 0.36], [0.27, 0.42], [0.33, 0.5], [0.37, 0.55], [0.36, 0.58], [0, 0.58]], 24), M.capital, mtx(x, sh1, z));
  const ab0 = sh1 + 0.58, ab1 = ab0 + 0.12;
  rbox(add, M.panel, x - 0.36, x + 0.36, ab0, ab1, z - 0.36, z + 0.36, 0.03, { seg: 2 });
  const t1 = ogeeCorbelGeo(0.72, 0.3, 0.14, 0.05), t2 = ogeeCorbelGeo(1.08, 0.34, top - ab1 - 0.14, 0.07);
  const yaws = [0, Math.PI, -Math.PI / 2, Math.PI / 2];
  dirs.forEach((on, i) => {
    if (!on) return;
    add(t1, M.panel, mtx(x, ab1, z, yaws[i]));
    add(t2, M.panel, mtx(x, ab1 + 0.14, z, yaws[i]));
    // lotus-bud drop under the tier-2 tip, and a gilt scroll disc on each side of the tip
    const tx = x + Math.cos(yaws[i]) * 0.98, tz = z - Math.sin(yaws[i]) * 0.98;
    add(budGeo(0.2), M.gold, mtx(tx, ab1 + 0.17, tz));
    for (const s of [-1, 1]) add(cachedGeo("hp_scroll", () => new THREE.CylinderGeometry(0.055, 0.055, 0.03, 14).rotateX(Math.PI / 2)), M.gold,
      mtx(tx - Math.sin(yaws[i]) * 0 , ab1 + 0.14 + (top - ab1 - 0.14) * 0.62, tz, yaws[i]).multiply(mtx(0, 0, s * 0.175)));
  });
  for (const [dx, dz] of [[-1, -1], [1, -1], [-1, 1], [1, 1]]) add(budGeo(0.12), M.gold, mtx(x + dx * 0.32, ab0, z + dz * 0.32));
};
/** a rounded painted beam from (x0, z0) to (x1, z1) (axis-aligned) between y0 and y1, width w, with gilt beads along
 *  its lower edges */
export const hallBeam = (add: AddFn, beam: THREE.Material, gold: THREE.Material, x0: number, z0: number, x1: number, z1: number, y0: number, y1: number, w: number) => {
  const alongX = Math.abs(x1 - x0) > Math.abs(z1 - z0);
  const g = new THREE.BoxGeometry(alongX ? Math.abs(x1 - x0) : w, y1 - y0, alongX ? w : Math.abs(z1 - z0), 1, 1, 1);
  // per-face uvs in metres / (y1 - y0) so the square frieze tile repeats along the beam
  const L = alongX ? Math.abs(x1 - x0) : Math.abs(z1 - z0), hh = y1 - y0;
  const uv = g.attributes.uv as THREE.BufferAttribute, n = g.attributes.normal as THREE.BufferAttribute;
  for (let i = 0; i < uv.count; i++) {
    const ax = Math.abs(n.getX(i)), ay = Math.abs(n.getY(i)), az = Math.abs(n.getZ(i));
    const sideFace = alongX ? az > 0.5 : ax > 0.5, botFace = ay > 0.5;
    if (sideFace) uv.setXY(i, uv.getX(i) * (L / hh), uv.getY(i));
    else if (botFace) uv.setXY(i, alongX ? uv.getX(i) * (L / hh) : uv.getX(i) * (w / hh), alongX ? uv.getY(i) * (w / hh) : uv.getY(i) * (L / hh));
  }
  g.translate((x0 + x1) / 2, (y0 + y1) / 2, (z0 + z1) / 2);
  add(g, beam);
  const bead = cachedGeo(`hb_bead_${L.toFixed(2)}`, () => new THREE.CylinderGeometry(0.03, 0.03, L, 8).rotateZ(Math.PI / 2));
  for (const s of [-1, 1]) {
    if (alongX) add(bead, gold, mtx((x0 + x1) / 2, y0 + 0.01, (z0 + z1) / 2 + s * (w / 2)));
    else add(bead, gold, mtx((x0 + x1) / 2 + s * (w / 2), y0 + 0.01, (z0 + z1) / 2, Math.PI / 2));
  }
};

// ======================================================================================================
// hero props (each returns its own Group, built around its own origin = the anchor)
// ======================================================================================================
const groupOf = (fill: (add: AddFn) => void, cast = true) => {
  const g = new THREE.Group(), b = new Batch();
  fill((geo, mat, m) => b.add(geo, mat, m));
  b.build(g, cast);
  return g;
};

/** the dais (hero "dais"): carved lacquered platform (panelled apron, gold mouldings) under a white cotton cover whose
 *  valance hangs in folds, two carved steps, the quilted mattress with piping. Origin = the front-centre of the
 *  platform at floor level, local +z = toward the hall. W x D x H platform. */
export const daisProp = (W = 4.6, D = 4.4, H = 0.55) => groupOf((add) => {
  const apron = lam("ha2_apron", () => ({ map: panelTex("apron", C.lacquer, C.gold) }));
  const gold = metal("ha2_gold", C.gold, { spec: "#fff0c0", shin: 30 });
  const white = lam("ha2_white", () => ({ color: C.white }));
  const cover = lam("ha2_cover", () => ({ map: drapeTex(), side: THREE.DoubleSide }));
  const mattress = lam("ha2_mattress", () => ({ map: mattressTex() }));
  const red = lam("ha2_piping", () => ({ color: C.red }));
  // body: lacquered panels (one image per 1 m) between gold plinth and cornice mouldings
  for (let i = 0; i < Math.round(W); i++) rbox(add, apron, -W / 2 + i * (W / Math.round(W)), -W / 2 + (i + 1) * (W / Math.round(W)), 0.08, H - 0.1, -0.06, 0, 0.012);
  for (const s of [-1, 1]) for (let i = 0; i < Math.round(D); i++) rbox(add, apron, s * W / 2 - 0.06, s * W / 2, 0.08, H - 0.1, -(i + 1) * (D / Math.round(D)), -i * (D / Math.round(D)), 0.012);
  rbox(add, white, -W / 2 + 0.02, W / 2 - 0.02, 0, H - 0.02, -D, -0.02, 0.02);
  rbox(add, gold, -W / 2 - 0.04, W / 2 + 0.04, 0, 0.09, -D - 0.02, 0.04, 0.03, { seg: 2 });
  rbox(add, gold, -W / 2 - 0.05, W / 2 + 0.05, H - 0.12, H - 0.04, -D - 0.02, 0.05, 0.03, { seg: 2 });
  // the white cover on top + its valance hanging in folds over the front and sides
  rbox(add, white, -W / 2 - 0.03, W / 2 + 0.03, H - 0.04, H, -D, 0.06, 0.02, { seg: 2 });
  add(clothGeo(W + 0.1, 0.24, Math.round(W * 2.6), 0.035, { seed: 1, hem: 0.08 }), cover, mtx(0, H - 0.005, 0.075));
  for (const s of [-1, 1]) add(clothGeo(D + 0.06, 0.24, Math.round(D * 2.6), 0.035, { seed: 2 + s, hem: 0.08 }), cover, mtx(s * (W / 2 + 0.05), H - 0.005, -D / 2, s * Math.PI / 2));
  // two carved steps
  for (let k = 0; k < 2; k++) {
    const y1 = H * (2 - k) / 3, z0 = k * 0.34, z1 = z0 + 0.36;
    rbox(add, apron, -1.35, 1.35, 0, y1 - 0.03, z0, z1, 0.02);
    rbox(add, white, -1.38, 1.38, y1 - 0.045, y1, z0 - 0.02, z1 + 0.02, 0.02, { seg: 2 });
    rbox(add, gold, -1.4, 1.4, y1 - 0.06, y1 - 0.03, z1, z1 + 0.035, 0.012, { seg: 2 });
  }
  // the quilted mattress with red piping along its top edges
  const mw = W - 0.7, md = D - 1.7, mz = -0.25 - md / 2;
  rbox(add, mattress, -mw / 2, mw / 2, H, H + 0.17, mz - md / 2, mz + md / 2, 0.07, { seg: 2 });
  const pipe = (len: number) => cachedGeo(`ha2_pipe_${len.toFixed(2)}`, () => new THREE.CylinderGeometry(0.022, 0.022, len, 8).rotateZ(Math.PI / 2));
  for (const s of [-1, 1]) add(pipe(mw - 0.1), red, mtx(0, H + 0.165, mz + s * (md / 2 - 0.03)));
  for (const s of [-1, 1]) add(pipe(md - 0.1), red, mtx(s * (mw / 2 - 0.03), H + 0.165, mz, Math.PI / 2));
});
/** a gathered cloth bolster with gold end knots and tassels (hero "bolster"): along local x, centre at the origin */
export const bolsterProp = (L: number, R: number, mat: THREE.Material) => groupOf((add) => {
  const gold = metal("ha2_gold", C.gold, { spec: "#fff0c0", shin: 30 });
  add(bolsterGeo2(L, R), mat);
  for (const s of [-1, 1]) {
    add(latheGeo(`bk_${R}`, [[0, 0], [R * 0.2, 0.0], [R * 0.24, R * 0.06], [R * 0.18, R * 0.14], [R * 0.08, R * 0.2], [0, R * 0.22]], 14).clone().rotateZ(-s * Math.PI / 2), gold, mtx(s * (L / 2 - R * 0.02), 0, 0));
    // tassel hanging from the knot
    add(latheGeo(`btas_${R}`, [[0, 0], [R * 0.05, -R * 0.02], [R * 0.06, -R * 0.12], [R * 0.11, -R * 0.2], [R * 0.13, -R * 0.42], [R * 0.08, -R * 0.5], [0, -R * 0.5]], 10), gold, mtx(s * (L / 2 + R * 0.12), -R * 0.05, 0));
  }
});
/** red silk parasol on a gold pole (hero "parasol"): pole base at the origin, rim at rimY, radius R */
export const parasolProp = (rimY: number, R: number) => groupOf((add) => {
  const N = 16, gold = metal("ha2_gold", C.gold, { spec: "#fff0c0", shin: 30 });
  const silk = lam("ha2_silk" + N, () => ({ map: parasolTex(N), side: THREE.DoubleSide }));
  const fringe = lam("ha2_fringeM", () => ({ map: fringeTex(), side: THREE.DoubleSide, alphaTest: 0.5 }));
  const H = R * 0.42, poleH = rimY + H + 0.05;
  add(latheGeo("ps_pole", [[0.06, 0], [0.07, 0.03], [0.045, 0.08], [0.04, 0.6], [0.06, 0.64], [0.04, 0.68], [0.035, 1]], 12).clone().scale(1, poleH, 1), gold);
  for (const y of [0.25, poleH * 0.45, poleH * 0.78]) add(latheGeo("ps_knop", [[0, 0], [0.04, 0], [0.075, 0.03], [0.08, 0.05], [0.07, 0.08], [0.04, 0.1], [0, 0.1]], 14), gold, mtx(0, y, 0));
  add(canopyGeo(R, H, N, 0.07), silk, mtx(0, rimY, 0));
  // ribs (thin gold rods from the apex to each rib tip) and a small tassel at each tip
  for (let k = 0; k < N; k++) {
    const a = (k / N) * TAU, tip = V(Math.cos(a) * R, rimY + 0.005, Math.sin(a) * R), apex = V(0, rimY + H, 0), d = tip.clone().sub(apex), L = d.length();
    const rod = new THREE.CylinderGeometry(0.012, 0.012, L, 5).translate(0, L / 2, 0);
    const q = new THREE.Quaternion().setFromUnitVectors(V(0, 1, 0), d.clone().normalize());
    add(rod, gold, new THREE.Matrix4().compose(apex.clone().add(V(0, 0.012, 0)), q, V(1, 1, 1)));
    add(latheGeo("ps_tassel", [[0, 0], [0.018, -0.01], [0.02, -0.05], [0.04, -0.08], [0.045, -0.17], [0.025, -0.19], [0, -0.19]], 8), gold, mtx(tip.x, tip.y - 0.02, tip.z));
  }
  // fringe ring hanging inside the rim (follows the rib-tip radius; the cloth scallops sit just above it)
  add(new THREE.CylinderGeometry(R * 0.985, R * 0.985, 0.18, 64, 1, true).translate(0, -0.09, 0), fringe, mtx(0, rimY + 0.01, 0));
  add(latheGeo("ps_finial", [[0, 0], [0.09, 0], [0.12, 0.05], [0.1, 0.12], [0.05, 0.15], [0.075, 0.21], [0.045, 0.28], [0, 0.36]], 14), gold, mtx(0, rimY + H - 0.02, 0));
});
/** turned brass oil-lamp stand (hero "lampstand"): tripod base with paw feet, knopped shaft, a crown of five oil cups
 *  on curved arms around a central cup. Returns the group and the wick points (local). */
export const lampStandProp = (h = 1.75) => {
  const wicks: [number, number, number][] = [];
  const g = groupOf((add) => {
    const brass = metal("ha2_brass", "#c89a3e", { spec: "#fff0b8", shin: 36 });
    const k = h / 1.75;
    add(latheGeo("ls_body", [[0, 0.06], [0.26, 0.06], [0.27, 0.09], [0.2, 0.13], [0.12, 0.17], [0.07, 0.24], [0.05, 0.36], [0.085, 0.4], [0.05, 0.45], [0.038, 0.8],
      [0.075, 0.84], [0.045, 0.9], [0.034, 1.3], [0.07, 1.34], [0.04, 1.4], [0.036, 1.52], [0.07, 1.56], [0.15, 1.6], [0.16, 1.63], [0.12, 1.62], [0, 1.6]].map(([r, y]) => [r * k, y * k] as [number, number]), 20), brass);
    for (let i = 0; i < 3; i++) { const a = (i / 3) * TAU; add(cachedGeo("ls_paw", () => new THREE.SphereGeometry(0.07, 12, 8).scale(1, 0.7, 1.3)), brass, mtx(Math.cos(a) * 0.22 * k, 0.045 * k, Math.sin(a) * 0.22 * k, -a)); }
    const cupY = 1.62 * k, cup = latheGeo("ls_cup", [[0, 0], [0.03, 0], [0.06, 0.02], [0.07, 0.045], [0.05, 0.04], [0, 0.035]], 12);
    add(cup, brass, mtx(0, cupY, 0)); wicks.push([0, cupY + 0.05, 0]);
    for (let i = 0; i < 5; i++) {
      const a = (i / 5) * TAU + 0.3, cx = Math.cos(a) * 0.24 * k, cz = Math.sin(a) * 0.24 * k;
      const arm = new THREE.TorusGeometry(0.12 * k, 0.012, 6, 10, Math.PI / 2).rotateX(Math.PI / 2).rotateZ(Math.PI / 2);
      add(arm, brass, mtx(Math.cos(a) * 0.12 * k, cupY - 0.12 * k, Math.sin(a) * 0.12 * k, -a + Math.PI / 2));
      add(cup, brass, mtx(cx, cupY - 0.02, cz)); wicks.push([cx, cupY + 0.03, cz]);
    }
  });
  return { g, wicks };
};
/** brass censer on a short stand with a pierced dome lid (smoke is drawn by the set) */
export const censerProp = () => groupOf((add) => {
  const brass = metal("ha2_brass", "#c89a3e", { spec: "#fff0b8", shin: 36 });
  const dark = lam("ha2_censerHoles", () => ({ map: ctex("ha2_holes", 256, 128, (g) => { g.fillStyle = "#c89a3e"; g.fillRect(0, 0, 256, 128); for (let x = 8; x < 256; x += 22) for (let y = 14; y < 120; y += 24) { g.fillStyle = "#3a2410"; star8(g, x + (y % 48 ? 11 : 0), y, 6, 0.5); g.fill(); } }) }));
  add(latheGeo("cs_stand", [[0, 0], [0.16, 0], [0.17, 0.02], [0.08, 0.06], [0.04, 0.12], [0.035, 0.42], [0.07, 0.46], [0.15, 0.5], [0.17, 0.56], [0.16, 0.6], [0, 0.6]], 16), brass);
  add(latheGeo("cs_lid", [[0.16, 0], [0.155, 0.06], [0.13, 0.12], [0.09, 0.16], [0.04, 0.18], [0, 0.19]], 16), dark, mtx(0, 0.6, 0));
  add(latheGeo("cs_fin", [[0, 0], [0.03, 0], [0.04, 0.03], [0.02, 0.06], [0.03, 0.09], [0, 0.13]], 10), brass, mtx(0, 0.78, 0));
});
/** the treasure chest (hero "chest"): teak boards on a rounded box, raised iron straps with studs, brass corner
 *  brackets, lock plate, bun feet, the domed lid as a child group named "lid" (hinge at the back top edge, local
 *  +z = front). Origin = floor centre. */
export const chestProp = (W = 1.1, D = 0.66, H = 0.58) => {
  const g = new THREE.Group();
  const teak = lam("ha2_teakM", () => ({ map: teakTex() })), inside = lam("ha2_chestIn", () => ({ color: "#4a2e20", side: THREE.DoubleSide }));
  const iron = metal("ha2_ironStrap", "#55525c", { spec: "#9a9aa6", shin: 30 }), brass = metal("ha2_brass", "#c89a3e", { spec: "#fff0b8", shin: 36 });
  const stud = cachedGeo("ch_stud", () => new THREE.SphereGeometry(0.014, 8, 6, 0, TAU, 0, Math.PI / 2).rotateX(Math.PI / 2));
  const body = new Batch(), add: AddFn = (geo, mat, m) => body.add(geo, mat, m);
  const T = 0.045, F = 0.07;
  rbox(add, teak, -W / 2, W / 2, F, F + H, D / 2 - T, D / 2, 0.012, { tile: 1 });
  rbox(add, teak, -W / 2, W / 2, F, F + H, -D / 2, -D / 2 + T, 0.012, { tile: 1 });
  rbox(add, teak, -W / 2, -W / 2 + T, F, F + H, -D / 2, D / 2, 0.012, { tile: 1 });
  rbox(add, teak, W / 2 - T, W / 2, F, F + H, -D / 2, D / 2, 0.012, { tile: 1 });
  rbox(add, inside, -W / 2 + T, W / 2 - T, F, F + 0.04, -D / 2 + T, D / 2 - T, 0.005);
  for (const x of [-W * 0.32, W * 0.32]) {          // straps around the body, with studs
    rbox(add, iron, x - 0.04, x + 0.04, F - 0.005, F + H, D / 2 - 0.002, D / 2 + 0.014, 0.006);
    rbox(add, iron, x - 0.04, x + 0.04, F - 0.005, F + H, -D / 2 - 0.014, -D / 2 + 0.002, 0.006);
    for (let y = F + 0.06; y < F + H - 0.02; y += 0.1) add(stud, iron, mtx(x, y, D / 2 + 0.014));
  }
  rbox(add, iron, -W / 2 - 0.004, W / 2 + 0.004, F + H * 0.48, F + H * 0.56, -D / 2 - 0.012, D / 2 + 0.012, 0.006);
  for (const sx of [-1, 1]) for (const sz of [-1, 1]) {
    rbox(add, brass, sx * W / 2 - 0.07 * (sx > 0 ? 1 : 0) - (sx < 0 ? 0.012 : 0), sx * W / 2 + (sx > 0 ? 0.012 : 0.07), F, F + H, sz * D / 2 - (sz > 0 ? 0.07 : 0) - (sz < 0 ? 0.012 : 0), sz * D / 2 + (sz > 0 ? 0.012 : 0.07), 0.008);
    add(latheGeo("ch_foot", [[0, 0], [0.045, 0], [0.06, 0.03], [0.05, 0.06], [0.035, 0.07], [0, 0.07]], 12), brass, mtx(sx * (W / 2 - 0.08), 0, sz * (D / 2 - 0.08)));
  }
  rbox(add, brass, -0.09, 0.09, F + H - 0.25, F + H - 0.05, D / 2, D / 2 + 0.022, 0.01, { seg: 2 });
  add(cachedGeo("ch_keyhole", () => new THREE.CylinderGeometry(0.014, 0.014, 0.01, 10).rotateX(Math.PI / 2)), lam("ha2_keyhole", () => ({ color: "#1e1410" })), mtx(0, F + H - 0.16, D / 2 + 0.024));
  for (const s of [-1, 1]) add(cachedGeo("ch_handle", () => new THREE.TorusGeometry(0.07, 0.013, 6, 14, Math.PI).rotateZ(Math.PI)), iron, mtx(s * (W / 2 + 0.03), F + H * 0.72, 0, Math.PI / 2));
  body.build(g);
  // lid: hinge at the back top edge; a shallow barrel top with straps; named "lid"
  const lid = new THREE.Group(); lid.name = "lid";
  lid.position.set(0, F + H, -D / 2); lid.rotation.order = "YXZ";
  const lb = new Batch(), ladd: AddFn = (geo, mat, m) => lb.add(geo, mat, m);
  rbox(ladd, teak, -W / 2 - 0.015, W / 2 + 0.015, 0, 0.07, -0.01, D + 0.015, 0.015, { tile: 1 });
  const barrel = new THREE.CylinderGeometry((D + 0.03) / 2, (D + 0.03) / 2, W + 0.03, 24, 1, false, 0, Math.PI).rotateZ(Math.PI / 2).scale(1, 0.34, 1).translate(0, 0.07, (D + 0.03) / 2 - 0.01);
  ladd(barrel, teak);
  for (const x of [-W * 0.32, W * 0.32]) {
    const strap = new THREE.CylinderGeometry((D + 0.06) / 2, (D + 0.06) / 2, 0.08, 20, 1, true, 0, Math.PI).rotateZ(Math.PI / 2).scale(1, 0.36, 1).translate(x, 0.07, (D + 0.03) / 2 - 0.01);
    ladd(strap, iron);
  }
  rbox(ladd, brass, -0.07, 0.07, -0.13, 0.06, D + 0.005, D + 0.03, 0.01);
  lb.build(lid);
  g.add(lid);
  return { g, lid, inner: F + 0.045 };
};
/** forged iron (dark grey-brown): hammer facets, mill scale, rust in the low corners, worn lighter edges (matte: lam) */
export const forgedTex = () => ctex("ha3_forged", 512, 512, (g, r) => {
  g.fillStyle = "#4a443e"; g.fillRect(0, 0, 512, 512);
  for (let i = 0; i < 70; i++) { // hammer facets: irregular flat planes of slightly different value
    const cx = U(r, 0, 512), cy = U(r, 0, 512), rad = U(r, 18, 46), n = 5 + Math.floor(r() * 3), a0 = r() * TAU;
    g.fillStyle = r() < 0.5 ? `rgba(120,112,100,${U(r, 0.12, 0.24)})` : `rgba(28,24,22,${U(r, 0.12, 0.24)})`;
    g.beginPath(); for (let k = 0; k < n; k++) { const a = a0 + (k / n) * TAU, rr2 = rad * U(r, 0.7, 1.1); g.lineTo(cx + Math.cos(a) * rr2, cy + Math.sin(a) * rr2); } g.closePath(); g.fill();
  }
  for (let i = 0; i < 10; i++) blotch(g, U(r, 0, 512), U(r, 0, 512), U(r, 30, 90), 1.3, "40,38,48", 0.28);   // blue-black mill scale
  for (let i = 0; i < 9; i++) blotch(g, U(r, 0, 512), U(r, 300, 512), U(r, 30, 80), 1.4, "120,72,40", 0.3);  // rust low down
  g.strokeStyle = "rgba(150,140,124,0.45)"; g.lineWidth = 7; g.lineJoin = "round";                        // worn, chipped edges
  g.beginPath(); let x = 4, y = 4; g.moveTo(x, y);
  for (const [tx, ty] of [[508, 4], [508, 508], [4, 508], [4, 4]]) { for (let k = 1; k <= 8; k++) { x += (tx - x) / (9 - k) + U(r, -4, 4); y += (ty - y) / (9 - k) + U(r, -4, 4); g.lineTo(x, y); } }
  g.stroke();
  for (let i = 0; i < 160; i++) { g.fillStyle = r() < 0.6 ? "rgba(20,18,16,0.5)" : "rgba(170,160,140,0.35)"; g.beginPath(); g.arc(U(r, 0, 512), U(r, 0, 512), U(r, 1, 3), 0, TAU); g.fill(); }
});
/** the lower die face: a faint circular recess (inner shadow, lighter worn rim) with a faint engraved swirl (no letters) */
export const dieRecessTex = () => ctex("ha3_recess", 256, 256, (g) => {
  g.fillStyle = "#4a443e"; g.fillRect(0, 0, 256, 256);
  const gr = g.createRadialGradient(150, 150, 20, 128, 128, 120); gr.addColorStop(0, "#3d3833"); gr.addColorStop(0.75, "#332e2a"); gr.addColorStop(0.93, "#1f1b18"); gr.addColorStop(1, "#7a7266");
  g.fillStyle = gr; g.beginPath(); g.arc(128, 128, 124, 0, TAU); g.fill();
  g.strokeStyle = "rgba(150,140,124,0.35)"; g.lineWidth = 5; g.lineCap = "round";
  g.beginPath(); g.moveTo(78, 150); g.bezierCurveTo(100, 92, 150, 172, 176, 108); g.stroke();
  g.beginPath(); g.moveTo(90, 108); g.quadraticCurveTo(128, 70, 168, 150); g.stroke();
  g.beginPath(); g.arc(128, 162, 15, 0.4, 4.4); g.stroke();
  for (let k = 0; k < 30; k++) { const a = (k / 30) * TAU; g.fillStyle = "rgba(150,140,124,0.3)"; g.beginPath(); g.arc(128 + Math.cos(a) * 100, 128 + Math.sin(a) * 100, 3, 0, TAU); g.fill(); }
});
/** a crude forged block (w x h x d, base at y 0): a subdivided box, slightly tapered, hammer-dented sides, irregularly
 *  chipped vertical corners and worn top edges; the top face stays flat (the die face); flat facets */
export const forgedBlockGeo = (w: number, h: number, d: number, seed: number) => cachedGeo(`ha3_forgedBlock_${w}_${h}_${d}_${seed}`, () => {
  const g = new THREE.BoxGeometry(w, h, d, 6, 3, 6).translate(0, h / 2, 0);
  const p = g.attributes.position as THREE.BufferAttribute, hw = w / 2, hd = d / 2;
  const n3 = (x: number, y: number, z: number, k: number) => Math.sin(x * 91.7 + y * 37.3 + z * 53.1 + seed * k) * Math.sin(x * 47.1 - z * 71.9 + y * 13.7 + k);
  const chip = [0, 1, 2, 3].map((i) => 0.006 + 0.012 * (0.5 + 0.5 * Math.sin(seed * 7.1 + i * 2.3)));
  for (let i = 0; i < p.count; i++) {
    let x = p.getX(i), y = p.getY(i), z = p.getZ(i);
    const top = y > h - 1e-4, tap = 1 - 0.07 * (y / h);
    const ex = Math.abs(x) / hw, ez = Math.abs(z) / hd, corner = Math.min(ex, ez);
    const ci = (x > 0 ? 1 : 0) + (z > 0 ? 2 : 0);
    // chipped vertical corners: pull the corner columns inward
    const cut = corner > 0.7 ? chip[ci] * ((corner - 0.7) / 0.3) : 0;
    x -= Math.sign(x) * cut * 0.7; z -= Math.sign(z) * cut * 0.7;
    // hammer dents on the sides (not on the flat top face)
    if (!top) { const dn = 0.0025 * n3(x, y, z, 1.3); if (ex > 0.99) x += Math.sign(x) * dn; if (ez > 0.99) z += Math.sign(z) * dn; }
    // worn top edges: round the rim down a little, irregularly
    if (top && Math.max(ex, ez) > 0.82) y -= 0.004 + 0.006 * (0.5 + 0.5 * n3(x, y, z, 2.1)) * ((Math.max(ex, ez) - 0.82) / 0.18);
    p.setXYZ(i, x * tap, y, z * tap);
  }
  const ng = g.toNonIndexed(); ng.computeVertexNormals();
  return ng;
});
/** a crude forged punch (upper die): a seven-sided tapering bar with a mushroomed, burred striking head, along +y */
export const forgedPunchGeo = (seed: number) => cachedGeo(`ha3_punch_${seed}`, () => {
  const bar = new THREE.CylinderGeometry(0.019, 0.023, 0.14, 7, 3).translate(0, 0.07, 0);
  const p = bar.attributes.position as THREE.BufferAttribute;
  for (let i = 0; i < p.count; i++) { const x = p.getX(i), y = p.getY(i), z = p.getZ(i), k = 1 + 0.08 * Math.sin(y * 90 + seed) * Math.cos(Math.atan2(z, x) * 3 + seed); p.setX(i, x * k); p.setZ(i, z * k); }
  const burr = new THREE.CylinderGeometry(0.027, 0.023, 0.014, 9, 1).translate(0, 0.146, 0); // the mushroomed, burred striking head
  const q = burr.attributes.position as THREE.BufferAttribute;
  for (let i = 0; i < q.count; i++) { const x = q.getX(i), y = q.getY(i), z = q.getZ(i), k = 1 + 0.12 * Math.sin(Math.atan2(z, x) * 5 + seed); q.setXYZ(i, x * k, y + (y > 0.146 ? 0.002 * Math.sin(x * 300) : 0), z * k); }
  const g = mergeGeometries([bar, burr].map((x) => { const n = x.index ? x.toNonIndexed() : x; n.deleteAttribute("normal"); return n; }), false);
  g.computeVertexNormals();
  return g;
});
/** a smith's hammer (cross-peen): rounded striking face, chamfered iron head, tapered peen, turned ash handle with a
 *  swell and an iron wedge; head centre at the origin, handle along local -y, face toward +x */
export const hammerGeo = (add: AddFn, iron: THREE.Material, wood: THREE.Material, m: THREE.Matrix4) => {
  rbox(add, iron, -0.05, 0.05, -0.026, 0.026, -0.027, 0.027, 0.01, { m, seg: 2 });
  add(latheGeo("hm_face", [[0, 0], [0.03, 0], [0.031, 0.018], [0.026, 0.03], [0, 0.034]], 16).clone().rotateZ(-Math.PI / 2), iron, m.clone().multiply(mtx(0.05, 0, 0)));
  const peen = new THREE.Shape(); peen.moveTo(0, -0.026); peen.lineTo(0.055, -0.006); peen.lineTo(0.055, 0.006); peen.lineTo(0, 0.026); peen.closePath();
  add(bevelExtrude(peen, 0.05, 0.006, 1, 2).translate(0, 0, -0.025).rotateY(Math.PI), iron, m.clone().multiply(mtx(-0.05, 0, 0)));
  add(latheGeo("hm_handle", [[0, -0.4], [0.015, -0.4], [0.017, -0.37], [0.014, -0.3], [0.017, -0.16], [0.013, -0.05], [0.015, 0.03], [0, 0.03]], 12), wood, m);
  add(cachedGeo("hm_wedge", () => new THREE.BoxGeometry(0.004, 0.006, 0.03)), iron, m.clone().multiply(mtx(0, 0.029, 0)));
};
/** the die log + mint tools (hero "anvil"): origin = the log's floor centre; local -z faces the dais and is kept CLEAR
 *  (the Sultan's snatching hand), the worker squats at local -x, the extreme close-up lens sits at local +x/+z */
export const anvilProp = () => {
  const LOGH = 0.46, LOGR = 0.3;
  const g = groupOf((add) => {
    const bark = lam("ha2_barkM", () => ({ map: barkTex(), normalMap: barkN(), normalScale: new THREE.Vector2(1.2, 1.2) })), grain = lam("ha2_grainM", () => ({ map: endGrainTex() }));
    const forged = ctex("ha2_forged2", 256, 256, (gg, rr2) => {
      gg.fillStyle = "#5f6573"; gg.fillRect(0, 0, 256, 256);
      for (let i = 0; i < 40; i++) { gg.fillStyle = rr2() < 0.5 ? "rgba(150,158,172,0.1)" : "rgba(30,32,40,0.1)"; gg.beginPath(); gg.ellipse(rr2() * 256, rr2() * 256, 8 + rr2() * 16, 5 + rr2() * 9, rr2() * 3, 0, TAU); gg.fill(); }
      const gr = gg.createLinearGradient(0, 0, 0, 256); gr.addColorStop(0, "rgba(205,210,222,0.4)"); gr.addColorStop(0.2, "rgba(205,210,222,0)"); gr.addColorStop(0.85, "rgba(40,30,30,0)"); gr.addColorStop(1, "rgba(60,40,30,0.35)");
      gg.fillStyle = gr; gg.fillRect(0, 0, 256, 256);
    });
    const iron = metal("ha2_iron2", "#ffffff", { spec: "#a8aebc", shin: 36, map: forged }), face = metal("ha2_dieface", "#ffffff", { spec: "#9098a8", shin: 40, map: dieFaceTex() });
    const blank = metal("ha2_blank", "#c2763f", { spec: "#e09a6a", shin: 40 }), wood = lam("ha2_handle2", () => ({ color: "#a8744a" }));
    // the log: lumpy bark flaring at the root, end grain with drying cracks on top (no hoops: a crude village stump)
    const log = cachedGeo("ha2_log", () => {
      const geo = new THREE.CylinderGeometry(LOGR, LOGR * 1.12, LOGH, 40, 6, true).translate(0, LOGH / 2, 0);
      const p = geo.attributes.position as THREE.BufferAttribute;
      for (let i = 0; i < p.count; i++) {
        const x = p.getX(i), y = p.getY(i), z = p.getZ(i), a = Math.atan2(z, x);
        const k = 1 + 0.035 * Math.sin(a * 5 + 1) + 0.02 * Math.sin(a * 11 + y * 9) + (y < 0.08 ? 0.08 * (1 - y / 0.08) * (0.6 + 0.4 * Math.sin(a * 4)) : 0);
        p.setX(i, x * k); p.setZ(i, z * k);
      }
      geo.computeVertexNormals();
      return geo;
    });
    add(log, bark);
    add(cachedGeo("ha2_logtop2", () => new THREE.CircleGeometry(LOGR * 1.03, 40).rotateX(-Math.PI / 2)), grain, mtx(0, LOGH + 0.004, 0));
    // the lower die: a crude forged iron block driven into the stump (top face = the die face, at the anvil POINT
    // height), a faint circular recess with the engraved design under the copper blank; matte forged iron (lam)
    const forgedM = lam("ha3_forgedM", () => ({ map: forgedTex() })), recessM = lam("ha3_recessM", () => ({ map: dieRecessTex() }));
    add(forgedBlockGeo(0.2, 0.116, 0.19, 3), forgedM, mtx(0.003, LOGH - 0.03, -0.002, 0.06));
    add(cachedGeo("ha3_recessDisc", () => new THREE.CircleGeometry(0.05, 32).rotateX(-Math.PI / 2)), recessM, mtx(0, LOGH + 0.0866, 0, 0.06));
    // a few scale flakes and splinters around the block on the end grain
    for (let i = 0; i < 6; i++) { const a = i * 1.9 + 0.4, rr2 = 0.135 + 0.02 * (i % 3); add(cachedGeo("ha3_flake", () => new THREE.CircleGeometry(0.012, 5).rotateX(-Math.PI / 2)), forgedM, mtx(Math.cos(a) * rr2, LOGH + 0.006, Math.sin(a) * rr2, a)); }
    void face;
    // the copper blank on the die (COINS may hide it while their hero coin sits there)
    add(cachedGeo("ha2_blankg", () => new THREE.CylinderGeometry(0.034, 0.034, 0.008, 24).translate(0, 0.004, 0)), blank, mtx(0.004, LOGH + 0.087, -0.003));
    // a stack of fresh blanks and a spare punch on the log top (front), the spare hammer leaning on the log (east)
    for (let i = 0; i < 6; i++) add(cachedGeo("ha2_coin", () => new THREE.CylinderGeometry(0.034, 0.034, 0.007, 18)), blank, mtx(-0.18 + 0.002 * i, LOGH + 0.008 + i * 0.0072, -0.08, i * 0.7));
    // the punch (upper die) lying in front of the block, side-on to the close-up lens, burred head to the right
    add(forgedPunchGeo(5), forgedM, mtx(-0.06, LOGH + 0.022, 0.165, -0.12).multiply(new THREE.Matrix4().makeRotationZ(-Math.PI / 2)));
    // the brazier (south-west, beside the squatting worker); the hammer, tongs, coin basket and quench bucket are
    // separate hero slots placed by the set (mintTools: GLBs "hammer", "tongs", "basket_flat", "bucket_wood")
    const clay = lam("ha2_clay", () => ({ color: "#9c5a3a" }));
    add(latheGeo("ha2_brazier", [[0, 0.12], [0.1, 0.12], [0.2, 0.2], [0.245, 0.3], [0.235, 0.325], [0.19, 0.25], [0, 0.23]], 20), clay, mtx(-0.86, 0, 0.72));
    for (let k = 0; k < 3; k++) { const a = (k / 3) * TAU; rbox(add, clay, -0.022, 0.022, 0, 0.15, -0.022, 0.022, 0.008, { m: mtx(-0.86 + Math.cos(a) * 0.09, 0, 0.72 + Math.sin(a) * 0.09) }); }
    for (let i = 0; i < 9; i++) { const a = i * 2.1, rr2 = 0.03 + (i % 4) * 0.035; add(cachedGeo("ha2_coal", () => new THREE.IcosahedronGeometry(0.035, 0)), lam("ha2_coalM", () => ({ color: "#3a2a2a" })), mtx(-0.86 + Math.cos(a) * rr2, 0.25, 0.72 + Math.sin(a) * rr2, a)); }
  });
  return { g, top: LOGH + 0.09, logH: LOGH, brazier: [-0.86, 0.3, 0.72] as [number, number, number] };
};
/** the mint tools as procedural fallbacks for their hero slots (each built around its own origin, base on y 0) */
export const mintTools = {
  hammer: () => groupOf((add) => {
    hammerGeo(add, lam("ha3_forgedM", () => ({ map: forgedTex() })), lam("ha3_ash", () => ({ map: ctex("ha3_ashT", 64, 256, (gg, rr2) => { gg.fillStyle = "#a07048"; gg.fillRect(0, 0, 64, 256); for (let i = 0; i < 14; i++) { gg.strokeStyle = rr2() < 0.5 ? "rgba(70,40,20,0.3)" : "rgba(220,180,130,0.25)"; gg.lineWidth = 2; gg.beginPath(); const x = rr2() * 64; gg.moveTo(x, 0); gg.lineTo(x + (rr2() - 0.5) * 8, 256); gg.stroke(); } }) })), mtx(0, 0.4, 0));
  }),
  tongs: () => groupOf((add) => {
    const iron = metal("ha2_ironTongs", "#6a707c", { spec: "#a8aebc", shin: 30 });
    for (const sd of [-1, 1]) {
      const path = new THREE.CatmullRomCurve3([V(0, 0.012, -0.24), V(sd * 0.012, 0.012, -0.05), V(sd * 0.03, 0.012, 0.0), V(sd * 0.022, 0.014, 0.2)]);
      add(new THREE.TubeGeometry(path, 16, 0.008, 6, false), iron);
    }
  }),
  basket: () => groupOf((add) => {
    const wick = lam("ha2_wicker", () => ({ map: ctex("ha2_wickerT", 128, 64, (gg) => { gg.fillStyle = "#c29a5c"; gg.fillRect(0, 0, 128, 64); for (let y = 0; y < 64; y += 8) for (let x = 0; x < 128; x += 16) { gg.fillStyle = "rgba(90,60,30,0.35)"; gg.fillRect(x + ((y / 8) % 2) * 8, y, 7, 7); } }) }));
    add(latheGeo("ha2_basket", [[0, 0], [0.12, 0], [0.17, 0.05], [0.19, 0.11], [0.2, 0.125], [0.18, 0.12], [0.15, 0.06], [0, 0.045]], 18), wick);
  }),
  bucket: () => groupOf((add) => {
    const iron = metal("ha2_ironTongs", "#6a707c", { spec: "#a8aebc", shin: 30 });
    add(latheGeo("ha2_bucket", [[0, 0], [0.15, 0], [0.17, 0.26], [0.16, 0.27], [0.14, 0.04], [0, 0.04]], 18), lam("ha2_staves", () => ({ map: ctex("ha2_stavesT", 256, 64, (gg) => { gg.fillStyle = "#8a6040"; gg.fillRect(0, 0, 256, 64); for (let x = 0; x < 256; x += 21) { gg.fillStyle = "rgba(40,20,10,0.5)"; gg.fillRect(x, 0, 2, 64); } }) })));
    for (const y of [0.05, 0.21]) add(latheGeo(`ha2_hoop${y}`, [[0.152 + y * 0.077, y], [0.162 + y * 0.077, y + 0.005], [0.162 + y * 0.077, y + 0.03], [0.152 + y * 0.077, y + 0.035]], 18), iron);
    add(cachedGeo("ha2_water", () => new THREE.CircleGeometry(0.155, 20).rotateX(-Math.PI / 2)), lam("ha2_waterM", () => ({ color: "#5a7888" })), mtx(0, 0.22, 0));
  }),
};

// ---------------- copper pots (hero "pots") ----------------
/** pot profiles (height 1): handi (round belly), lota (round, narrow neck), degchi (straight sides, lip), tasla (basin) */
export const POT_PROFILES: Record<string, [number, number][]> = {
  handi: [[0, 0], [0.26, 0], [0.36, 0.06], [0.46, 0.2], [0.5, 0.36], [0.47, 0.52], [0.38, 0.66], [0.3, 0.74], [0.29, 0.82], [0.34, 0.9], [0.38, 0.95], [0.36, 0.98], [0.3, 0.93], [0.27, 0.86], [0, 0.86]],
  lota: [[0, 0], [0.2, 0], [0.34, 0.08], [0.44, 0.26], [0.45, 0.4], [0.38, 0.56], [0.22, 0.68], [0.16, 0.76], [0.17, 0.88], [0.24, 0.96], [0.25, 1.0], [0.2, 0.97], [0.14, 0.88], [0, 0.88]],
  degchi: [[0, 0], [0.38, 0], [0.44, 0.03], [0.46, 0.08], [0.46, 0.62], [0.5, 0.68], [0.52, 0.72], [0.49, 0.73], [0.44, 0.68], [0, 0.68]],
  tasla: [[0, 0], [0.3, 0], [0.48, 0.1], [0.56, 0.3], [0.6, 0.38], [0.56, 0.4], [0.5, 0.33], [0, 0.33]],
};
export const potGeo = (kind: keyof typeof POT_PROFILES = "handi") => latheGeo("pot_" + kind, POT_PROFILES[kind], 26);
/** copper material with the painted belly highlight band */
export const copperMat = () => metal("ha2_copper", "#ffffff", { spec: "#c07048", shin: 28, map: ctex("ha2_copperT", 64, 512, (g) => {
  const gr = g.createLinearGradient(0, 512, 0, 0);
  gr.addColorStop(0, "#6a3420"); gr.addColorStop(0.2, "#a85f38"); gr.addColorStop(0.4, "#dc915c"); gr.addColorStop(0.47, "#f6c49a"); gr.addColorStop(0.53, "#dc915c");
  gr.addColorStop(0.7, "#a05832"); gr.addColorStop(0.86, "#74391f"); gr.addColorStop(1, "#c78252");
  g.fillStyle = gr; g.fillRect(0, 0, 64, 512);
}) });
/** a pile of copper pots (stacked pyramid + nested basins + a rolled-over pot); origin = pile centre on the floor */
export const potPileProp = (seed: number, big = true) => groupOf((add) => {
  const cu = copperMat();
  const pot = (kind: keyof typeof POT_PROFILES, x: number, y: number, z: number, s: number, yaw = 0, tilt = 0) =>
    add(potGeo(kind), cu, mtx(x, y, z, yaw).multiply(new THREE.Matrix4().makeRotationZ(tilt)).multiply(new THREE.Matrix4().makeScale(s, s, s)));
  const kinds: (keyof typeof POT_PROFILES)[] = ["handi", "lota", "degchi"];
  if (big) {
    for (let i = 0; i < 4; i++) pot(kinds[(i + seed) % 3], (i - 1.5) * 0.47, 0, (i % 2) * 0.06, 0.48, i);
    for (let i = 0; i < 3; i++) pot("handi", (i - 1) * 0.46, 0.41, 0.03, 0.46, i * 2);
    for (let i = 0; i < 2; i++) pot(kinds[(i + seed + 1) % 3], (i - 0.5) * 0.44, 0.8, 0.02, 0.42, i * 3);
    pot("lota", 0, 1.17, 0, 0.4, 1);
    for (let i = 0; i < 5; i++) pot("tasla", -1.15, i * 0.11, 0.55, 0.62 - i * 0.05, i);
    pot("handi", 1.0, 0.2, 0.75, 0.4, 2, 1.45);
    pot("degchi", 0.85, 0, -0.45, 0.5, 0.5);
  } else {
    for (let i = 0; i < 4; i++) pot("degchi", 0.02 * (i % 2), i * 0.33, 0, 0.5 - i * 0.05, i * 1.7);
    pot("handi", -0.55, 0, 0.3, 0.42, 0.5);
    pot("tasla", 0.5, 0, 0.35, 0.5, 1);
  }
});

// ======================================================================================================
// cloth hangings and rugs (set dressing)
// ======================================================================================================
/** a hanging silk banner (w x h) with folds and a tassel fringe, hung from a gold rod; top centre at the origin,
 *  facing local +z */
export const hangingProp = (w: number, h: number, mat: THREE.Material, seed = 0) => groupOf((add) => {
  const gold = metal("ha2_gold", C.gold, { spec: "#fff0c0", shin: 30 });
  add(clothGeo(w, h, Math.max(2, Math.round(w * 3)), 0.05, { seed, hem: 0.03, gather: 0.0 }), mat);
  add(cachedGeo(`hg_rod_${w}`, () => new THREE.CylinderGeometry(0.025, 0.025, w + 0.24, 10).rotateZ(Math.PI / 2)), gold, mtx(0, 0.02, 0.02));
  for (const s of [-1, 1]) add(latheGeo("hg_knob", [[0, 0], [0.04, 0.01], [0.05, 0.04], [0.03, 0.07], [0, 0.08]], 10).clone().rotateZ(-s * Math.PI / 2), gold, mtx(s * (w / 2 + 0.12), 0.02, 0.02));
  for (let i = 0; i < Math.round(w / 0.16); i++) add(latheGeo("hg_tas", [[0, 0], [0.012, -0.01], [0.022, -0.06], [0.025, -0.11], [0, -0.12]], 6), gold, mtx(-w / 2 + 0.08 + i * 0.16, -h - 0.01, 0.03 * Math.sin(i * 1.7 + seed)));
});
/** a thick cotton rug with knotted fringes at both ends: x0..x1 across, z0..z1 along, on y = 0 */
export const rugProp = (add: AddFn, mat: THREE.Material, x0: number, x1: number, z0: number, z1: number, y = 0) => {
  rbox(add, mat, x0, x1, y, y + 0.018, z0, z1, 0.008);
  // re-map uvs so the dhurrie repeats every 4 m along z (rbox maps one image per face)
  const fr = lam("ha2_rugFringe", () => ({ color: C.cream }));
  for (const z of [z0, z1]) for (let x = x0 + 0.04; x < x1 - 0.02; x += 0.07)
    add(cachedGeo("rg_knot", () => new THREE.CylinderGeometry(0.008, 0.012, 0.09, 5).rotateX(Math.PI / 2)), fr, mtx(x, y + 0.006, z + (z === z0 ? -0.045 : 0.045)));
};
/** rug top as a quad with the dhurrie repeating every 4 m along z (drawn on top of the rug body) */
export const rugTop = (add: AddFn, mat: THREE.Material, x0: number, x1: number, z0: number, z1: number, y = 0.019) =>
  add(quad(V(x0, y, z1), V(x1, y, z1), V(x1, y, z0), V(x0, y, z0), 1, (z1 - z0) / 4), mat);

// ======================================================================================================
// architecture pieces
// ======================================================================================================
/** a wall slab (local x-y plane, thickness d along -z from z = 0) with pointed-arch openings; bevelled */
export const arcadeWall = (len: number, hgt: number, d: number, arches: { cx: number; half: number; base: number; spring: number; rise: number }[], tile = 2) => {
  // doorways (base 0) are notched into the outline; raised windows are holes (a hole must not touch the outline)
  const doors = arches.filter((a) => a.base <= 0.001).sort((a, b2) => a.cx - b2.cx);
  const s = new THREE.Shape(); s.moveTo(-len / 2, 0);
  for (const a of doors) {
    s.lineTo(a.cx - a.half, 0);
    for (const [x, y] of pointedArch(a.cx - a.half, a.cx + a.half, a.spring, a.rise, 24)) s.lineTo(x, y);
    s.lineTo(a.cx + a.half, 0);
  }
  s.lineTo(len / 2, 0); s.lineTo(len / 2, hgt); s.lineTo(-len / 2, hgt); s.closePath();
  for (const a of arches) {
    if (a.base <= 0.001) continue;
    const h = new THREE.Path(); const pts = pointedArch(a.cx - a.half, a.cx + a.half, a.spring, a.rise, 24);
    h.moveTo(a.cx - a.half, a.base); for (const [x, y] of pts) h.lineTo(x, y); h.lineTo(a.cx + a.half, a.base); h.closePath();
    s.holes.push(h);
  }
  return bevelExtrude(s, d, 0.03, tile, 4).translate(0, 0, -d);
};
/** the "spearhead" lotus-bud fringe along a pointed arch's intrados (Tughlaq hallmark): small buds pointing inward */
export const archFringe = (add: AddFn, mat: THREE.Material, m: THREE.Matrix4, half: number, spring: number, rise: number, bud = 0.07) => {
  const pts = pointedArch(-half, half, spring, rise, 40);
  const step = Math.max(1, Math.round((bud * 2.2) / (Math.hypot(pts[1][0] - pts[0][0], pts[1][1] - pts[0][1]) || 1)));
  for (let i = step; i < pts.length - step; i += step) {
    const [x, y] = pts[i], [x2, y2] = pts[Math.min(pts.length - 1, i + 1)], tx = x2 - x, ty = y2 - y, l = Math.hypot(tx, ty) || 1;
    const nx = ty / l, ny = -tx / l; // inward normal (toward the arch centre)
    const ang = Math.atan2(ny, nx) - Math.PI / 2;
    add(cachedGeo(`fr_bud_${bud}`, () => new THREE.ConeGeometry(bud * 0.45, bud, 6).translate(0, bud / 2, 0)), mat, m.clone().multiply(mtxE(x, y, 0.02, 0, 0, ang)));
  }
};
export { archShape, archFrameShape, pointedArch, rr, pick, mixHex, quad, boxGeo };
export type { G };
