// COURT kit (owner SETS-COURT): the pieces of the emperor's audience hall in Akbar-period red sandstone, c. 1580
// (VISUAL_REFS §2b; refs fs_02..fs_05, fs_09, fs_13, fs_16, ak_06, ak_09). Post and lintel only: SQUARE pillars with
// STACKED brackets, flat beams, jali screens of hexagons and six-point stars, carved bands. No lacquer, no arches in
// rows, no white marble. The throne is a LOW COUCH (a platform about 1.6 m square and 35 cm high, a scarlet rug, a big
// round bolster, a cloth canopy on four thin poles): never a chair. No writing on anything.
// PHASE A (blocking): forms, scale and colour fields; fine dressing and texture detail come in phase B.
import * as THREE from "three";
import { Batch, V, lam, quad, SURF } from "../build";
import { ctex } from "../paint";
import { TAU, U, mtx, rbox, latheGeo, clothGeo, bolsterGeo2, cachedGeo, rgba, blotch, masonryTex, reliefMat } from "./setsa_kit";
import type { AddFn } from "./setsa_kit";
import { ogeeCorbelGeo, brocadeTex } from "./hallkit";

// ---------------- palette (VISUAL_REFS §5: court; muted so the frame keeps its saturation target) ----------------
export const COURT_COL = {
  stone: "#a8583a", stoneLt: "#bd7050", stoneDk: "#86462e", stoneDeep: "#6a3422", mortar: "#6a3624",
  floor: "#94604c", floorDk: "#7a4c3c",
  indigo: "#2c3656", indigoLt: "#3c4a70", crimson: "#8c2a2c", cream: "#d8ccb2", ochre: "#b08438",
  scarlet: "#c4352a", canopy: "#cf4a2c", gold: "#d9a93c", goldLt: "#edc96a", brass: "#c89a3e",
  teal: "#1c9aa2", tealDk: "#0f5f6e", ivory: "#efe6d2",
};
const C = COURT_COL;

// ======================================================================================================
// textures
// ======================================================================================================
/** dressed red sandstone ashlar: big blocks, thin joints, chisel facets (albedo + relief) */
export const courtStone = () => masonryTex("ctWall", { S: 1024, course: [150, 190], block: [260, 420], joint: 4, irregular: 0.03,
  cols: [C.stone, "#a05238", C.stoneLt, "#9c4e36", "#b06044"], mortar: C.mortar, facets: 1, relief: 3, specks: 4, dirt: 9 });
/** plain dressed sandstone in one tone (pillars, beams, mouldings): faint tooling and blotches */
export const courtPlain = (key: string, base: string) => ctex("ct_plain_" + key, 512, 512, (g, r) => {
  g.fillStyle = base; g.fillRect(0, 0, 512, 512);
  for (let i = 0; i < 12; i++) blotch(g, U(r, 0, 512), U(r, 0, 512), U(r, 50, 150), 1.4, r() < 0.65 ? "70,30,20" : "255,225,200", U(r, 0.05, 0.1));
  for (let y = 0; y < 512; y += 7) { g.fillStyle = rgba(r() < 0.5 ? "#ffffff" : "#3a1810", 0.03); g.fillRect(0, y, 512, 2); }
});
/** a carved band (512 x 128 = one repeat): a chain of lozenges with a dot, beaded borders; cut in relief (light top
 *  edges, dark lower edges). Ornament only: no letters, no stars. */
export const carvedBandTex = () => ctex("ct_band", 512, 128, (g) => {
  g.fillStyle = C.stoneDk; g.fillRect(0, 0, 512, 128);
  g.fillStyle = C.stone; g.fillRect(0, 0, 512, 14); g.fillRect(0, 114, 512, 14);
  g.fillStyle = rgba("#ffe6d0", 0.35); g.fillRect(0, 0, 512, 3); g.fillRect(0, 114, 512, 3);
  g.fillStyle = rgba("#2a100a", 0.4); g.fillRect(0, 11, 512, 3); g.fillRect(0, 125, 512, 3);
  for (let x = 8; x < 512; x += 16) { g.fillStyle = C.stoneLt; g.beginPath(); g.arc(x, 22, 4.5, 0, TAU); g.arc(x, 106, 4.5, 0, TAU); g.fill(); }
  for (let i = 0; i < 4; i++) {
    const cx = i * 128 + 64, cy = 64;
    const loz = (s: number, col: string, dy = 0) => { g.fillStyle = col; g.beginPath(); g.moveTo(cx - s * 1.5, cy + dy); g.lineTo(cx, cy - s + dy); g.lineTo(cx + s * 1.5, cy + dy); g.lineTo(cx, cy + s + dy); g.closePath(); g.fill(); };
    loz(33, rgba("#2a100a", 0.45), 3); loz(32, C.stoneLt); loz(21, C.stoneDk); loz(11, C.stone);
    g.fillStyle = C.stoneLt; g.beginPath(); g.arc(cx, cy, 4, 0, TAU); g.fill();
    g.fillStyle = C.stoneLt; g.beginPath(); g.arc(cx + 64, cy, 7, 0, TAU); g.fill();
    g.fillStyle = C.stoneDk; g.beginPath(); g.arc(cx + 64, cy, 3, 0, TAU); g.fill();
  }
});
/** jali (pierced stone screen) of HEXAGONS AND SIX-POINT STARS (fs_16, wc_04): the holes are transparent (alphaTest).
 *  One repeat = a x a*sqrt(3) of the triangular lattice (256 x 444 px): a star on every lattice point, a small hexagon
 *  in every triangle between three stars. */
export const courtJaliTex = () => ctex("ct_jali", 256, 444, (g) => {
  const A = 256, H = 444, R = A * 0.37;
  g.fillStyle = C.stoneDk; g.fillRect(0, 0, A, H);
  const star = (cx: number, cy: number, rad: number) => { g.beginPath(); for (let k = 0; k < 12; k++) { const a = (k / 12) * TAU + Math.PI / 6, q = k % 2 ? rad / Math.sqrt(3) : rad; g.lineTo(cx + Math.cos(a) * q, cy + Math.sin(a) * q); } g.closePath(); };
  const hex = (cx: number, cy: number, rad: number) => { g.beginPath(); for (let k = 0; k < 6; k++) { const a = (k / 6) * TAU; g.lineTo(cx + Math.cos(a) * rad, cy + Math.sin(a) * rad); } g.closePath(); };
  const pts: [number, number][] = [];
  for (const ox of [-A, 0, A]) for (const oy of [-H, 0, H]) { pts.push([ox, oy], [ox + A / 2, oy + H / 2]); }
  const cen: [number, number][] = [];
  for (const ox of [-A, 0, A]) for (const oy of [-H, 0, H]) for (const [x, y] of [[A / 2, H / 6], [0, H / 3], [0, (2 * H) / 3], [A / 2, (5 * H) / 6]] as [number, number][]) cen.push([ox + x, oy + y]);
  // carved edges first (a lighter lip round every hole), then the holes
  g.strokeStyle = C.stoneLt; g.lineWidth = 7; g.lineJoin = "round";
  for (const [x, y] of pts) { star(x, y, R); g.stroke(); }
  for (const [x, y] of cen) { hex(x, y, A * 0.15); g.stroke(); }
  g.globalCompositeOperation = "destination-out";
  for (const [x, y] of pts) { star(x, y, R); g.fill(); }
  for (const [x, y] of cen) { hex(x, y, A * 0.15); g.fill(); }
  g.globalCompositeOperation = "source-over";
});
/** the court carpet (wool pile; u across, v along; 256 px per metre): an INDIGO field with a lattice of small crimson
 *  lozenges, a wide CRIMSON border with ochre and indigo lozenges between cream guard stripes. No writing. */
export const courtCarpetTex = (w: number, d: number) => ctex(`ct_carpet_${w}_${d}`, Math.round(w * 256), Math.round(d * 256), (g, r) => {
  const W = Math.round(w * 256), H = Math.round(d * 256), B = 102, G1 = 12;
  g.fillStyle = C.crimson; g.fillRect(0, 0, W, H);
  g.fillStyle = C.cream; g.fillRect(G1, G1, W - 2 * G1, H - 2 * G1);
  g.fillStyle = C.crimson; g.fillRect(G1 + 8, G1 + 8, W - 2 * (G1 + 8), H - 2 * (G1 + 8));
  // border lozenges
  const bl = (cx: number, cy: number, i: number) => {
    for (const [s, col] of [[26, i % 2 ? C.ochre : C.indigoLt], [15, C.cream], [7, C.crimson]] as [number, string][]) { g.fillStyle = col; g.beginPath(); g.moveTo(cx - s, cy); g.lineTo(cx, cy - s); g.lineTo(cx + s, cy); g.lineTo(cx, cy + s); g.closePath(); g.fill(); }
  };
  const mid = G1 + 8 + (B - G1 - 8) / 2;
  const nx = Math.round((W - 2 * B) / 96), ny = Math.round((H - 2 * B) / 96);
  for (let i = 0; i <= nx; i++) { const x = B + (i * (W - 2 * B)) / nx; bl(x, mid, i); bl(x, H - mid, i); }
  for (let i = 0; i <= ny; i++) { const y = B + (i * (H - 2 * B)) / ny; bl(mid, y, i); bl(W - mid, y, i); }
  // inner guard + field
  g.fillStyle = C.cream; g.fillRect(B, B, W - 2 * B, H - 2 * B);
  g.fillStyle = C.ochre; g.fillRect(B + 6, B + 6, W - 2 * B - 12, H - 2 * B - 12);
  g.fillStyle = C.indigo; g.fillRect(B + 13, B + 13, W - 2 * B - 26, H - 2 * B - 26);
  g.save(); g.beginPath(); g.rect(B + 13, B + 13, W - 2 * B - 26, H - 2 * B - 26); g.clip();
  const P = 128;
  g.strokeStyle = rgba(C.indigoLt, 0.55); g.lineWidth = 2;
  for (let k = -H * 2; k < W + H * 2; k += P) { g.beginPath(); g.moveTo(k + 20, 20); g.lineTo(k + 20 + H * 2, 20 + H); g.stroke(); g.beginPath(); g.moveTo(k + 20, 20); g.lineTo(k + 20 - H * 2, 20 + H); g.stroke(); }
  for (let j = -1; j * (P / 2) < H; j++) for (let i = -1; i * P < W; i++) {
    const cx = i * P + (j % 2 ? P / 2 : 0) + 20, cy = j * (P / 2) + 20;
    for (const [s, col] of [[17, C.crimson], [9, C.cream], [4, C.indigo]] as [number, string][]) { g.fillStyle = col; g.beginPath(); g.moveTo(cx - s * 1.25, cy); g.lineTo(cx, cy - s); g.lineTo(cx + s * 1.25, cy); g.lineTo(cx, cy + s); g.closePath(); g.fill(); }
  }
  g.restore();
  for (let y = 0; y < H; y += 5) { g.fillStyle = rgba(r() < 0.5 ? "#ffffff" : "#000000", 0.035); g.fillRect(0, y, W, 2); }
  for (let i = 0; i < 14; i++) blotch(g, U(r, 0, W), U(r, 0, H), U(r, 80, 220), 1.2, "20,10,20", 0.05);
});
/** scarlet rug of the throne-couch (512 px repeat): scarlet field, small gold four-petal sprigs */
export const scarletTex = () => ctex("ct_scarlet", 512, 512, (g, r) => {
  g.fillStyle = C.scarlet; g.fillRect(0, 0, 512, 512);
  for (let i = 0; i < 8; i++) blotch(g, U(r, 0, 512), U(r, 0, 512), U(r, 60, 150), 1.2, r() < 0.5 ? "255,200,170" : "40,5,5", 0.06);
  for (let j = 0; j < 4; j++) for (let i = 0; i < 4; i++) {
    const x = i * 128 + (j % 2 ? 64 : 0) + 32, y = j * 128 + 64;
    g.fillStyle = C.gold; for (let q = 0; q < 4; q++) { const a = (q / 4) * TAU + Math.PI / 4; g.beginPath(); g.ellipse(x + Math.cos(a) * 9, y + Math.sin(a) * 9, 8, 4, a, 0, TAU); g.fill(); }
    g.fillStyle = C.goldLt; g.beginPath(); g.arc(x, y, 3.5, 0, TAU); g.fill();
  }
});
/** valance / hem cloth (512 x 128): a colour field with a gold band and a row of gold drops along the lower edge */
export const valanceTex = (key: string, base: string) => ctex("ct_val_" + key, 512, 128, (g) => {
  g.clearRect(0, 0, 512, 128);
  g.fillStyle = base; g.fillRect(0, 0, 512, 104);
  g.fillStyle = C.gold; g.fillRect(0, 0, 512, 10); g.fillRect(0, 84, 512, 12);
  g.fillStyle = C.goldLt; for (let x = 16; x < 512; x += 32) { g.beginPath(); g.moveTo(x - 9, 46); g.lineTo(x, 34); g.lineTo(x + 9, 46); g.lineTo(x, 58); g.closePath(); g.fill(); }
  g.fillStyle = base; for (let x = 0; x < 512; x += 32) { g.beginPath(); g.moveTo(x, 100); g.quadraticCurveTo(x + 16, 128, x + 32, 100); g.fill(); }
  g.fillStyle = C.gold; for (let x = 16; x < 512; x += 32) { g.beginPath(); g.arc(x, 112, 5, 0, TAU); g.fill(); }
});
/** the cushion's cloth (u across, v back to front): velvet; the SEAT keeps a painted shadow (so the hollow reads in
 *  any light and at any size) with a lighter puffed rim round it and folds running into it */
export const cushionTex = (key: string, base: string, dark: string) => ctex("ct_cush3_" + key, 512, 512, (g, r) => {
  g.fillStyle = base; g.fillRect(0, 0, 512, 512);
  for (let i = 0; i < 10; i++) blotch(g, U(r, 0, 512), U(r, 0, 512), U(r, 60, 150), 1.3, r() < 0.5 ? "255,255,255" : "0,20,30", 0.06);
  // the lighter puffed rim, then the hollow: an oval a little behind the middle, opening toward the front (v = 1)
  g.save(); g.translate(256, 250); g.scale(1, 1.25);
  let gr = g.createRadialGradient(0, 0, 70, 0, 0, 190); gr.addColorStop(0, "rgba(255,255,255,0)"); gr.addColorStop(0.55, "rgba(255,255,255,0.16)"); gr.addColorStop(1, "rgba(255,255,255,0)");
  g.fillStyle = gr; g.fillRect(-256, -256, 512, 512);
  gr = g.createRadialGradient(0, 0, 10, 0, 0, 120); gr.addColorStop(0, rgba(dark, 0.95)); gr.addColorStop(0.6, rgba(dark, 0.7)); gr.addColorStop(1, rgba(dark, 0));
  g.fillStyle = gr; g.fillRect(-256, -256, 512, 512);
  g.restore();
  g.lineCap = "round";
  for (let i = 0; i < 14; i++) { const a2 = (i / 14) * TAU + 0.2, r0 = U(r, 95, 120), r1 = U(r, 150, 215); g.strokeStyle = rgba(dark, 0.6); g.lineWidth = U(r, 3, 6); g.beginPath(); g.moveTo(256 + Math.cos(a2) * r0, 250 + Math.sin(a2) * r0 * 1.2); g.lineTo(256 + Math.cos(a2 + 0.12) * r1, 250 + Math.sin(a2 + 0.12) * r1 * 1.2); g.stroke(); }
});

// ======================================================================================================
// materials
// ======================================================================================================
export type CourtMats = { wall: THREE.Material; plain: THREE.Material; plainLt: THREE.Material; plainDk: THREE.Material; band: THREE.Material; jali: THREE.Material; gold: THREE.Material; brass: THREE.Material };
export const courtMats = (): CourtMats => ({
  wall: reliefMat("ct_wallM", courtStone(), 0.55),
  plain: lam("ct_plainM", () => ({ map: courtPlain("a", C.stone) }), SURF.stone),
  plainLt: lam("ct_plainLtM", () => ({ map: courtPlain("lt", C.stoneLt) }), SURF.stone),
  plainDk: lam("ct_plainDkM", () => ({ map: courtPlain("dk", C.stoneDk) }), SURF.stone),
  band: lam("ct_bandM", () => ({ map: carvedBandTex() }), SURF.stone),
  jali: lam("ct_jaliM", () => ({ map: courtJaliTex(), alphaTest: 0.5, side: THREE.DoubleSide }), SURF.stone),
  // phase B: real metal (shade.ts Surf metal = 1): the HDRI and the coal / candle glows reflect in it
  gold: lam("ct_goldPBR", () => ({ color: C.gold }), { ...SURF.gold, rough: 0.4 }),
  brass: lam("ct_brassPBR2", () => ({ color: C.brass }), { ...SURF.brass, rough: 0.4 }),
});

const groupOf = (fill: (add: AddFn) => void, cast = true) => {
  const g = new THREE.Group(), b = new Batch();
  fill((geo, mat, m) => b.add(geo, mat, m));
  b.build(g, cast);
  return g;
};
/** a quad in the plane z = z0 (facing +z) from (x0, y0) to (x1, y1), the texture repeating every (tu, tv) metres */
export const wallQuad = (x0: number, x1: number, y0: number, y1: number, z0: number, tu: number, tv: number) =>
  quad(V(x0, y0, z0), V(x1, y0, z0), V(x1, y1, z0), V(x0, y1, z0), (x1 - x0) / tu, (y1 - y0) / tv);
/** a carved band along x on a wall facing +z (a shallow projecting course) */
export const bandX = (add: AddFn, M: CourtMats, x0: number, x1: number, y0: number, y1: number, z: number, proud = 0.05) => {
  rbox(add, M.plainDk, x0, x1, y0, y1, z, z + proud, 0.012);
  add(wallQuad(x0, x1, y0 + 0.01, y1 - 0.01, z + proud + 0.002, (y1 - y0) * 4, y1 - y0), M.band);
};

// ======================================================================================================
// architecture
// ======================================================================================================
/** a SQUARE sandstone pillar at (x, z): plinth, moulded base, a square shaft with carved collars, a stepped capital
 *  and THREE TIERS of stacked brackets (each tier reaches further) in the directions asked for [+x, -x, +z, -z].
 *  cap = height of the capital's top (where the brackets start), top = underside of the beam. */
export const sandPillar = (add: AddFn, M: CourtMats, x: number, z: number, cap: number, top: number, dirs: [boolean, boolean, boolean, boolean] = [true, true, true, true], w = 0.42) => {
  const h = w / 2;
  rbox(add, M.plainDk, x - h - 0.09, x + h + 0.09, 0, 0.2, z - h - 0.09, z + h + 0.09, 0.025);
  rbox(add, M.plainLt, x - h - 0.04, x + h + 0.04, 0.2, 0.32, z - h - 0.04, z + h + 0.04, 0.03, { seg: 2 });
  rbox(add, M.plain, x - h, x + h, 0.32, cap - 0.34, z - h, z + h, 0.035, { tile: 1.2 });
  // carved collars: a band a third of the way up and one under the capital
  for (const y of [0.32 + (cap - 0.66) * 0.36, cap - 0.52]) {
    rbox(add, M.plainDk, x - h - 0.02, x + h + 0.02, y, y + 0.16, z - h - 0.02, z + h + 0.02, 0.012);
    add(wallQuad(x - h, x + h, y + 0.01, y + 0.15, z + h + 0.022, 0.64, 0.14), M.band);
    add(wallQuad(-h, h, y + 0.01, y + 0.15, 0, 0.64, 0.14), M.band, mtx(x + h + 0.022, 0, z, Math.PI / 2));
    add(wallQuad(-h, h, y + 0.01, y + 0.15, 0, 0.64, 0.14), M.band, mtx(x - h - 0.022, 0, z, -Math.PI / 2));
  }
  // stepped capital
  rbox(add, M.plainLt, x - h - 0.04, x + h + 0.04, cap - 0.34, cap - 0.22, z - h - 0.04, z + h + 0.04, 0.02);
  rbox(add, M.plain, x - h - 0.09, x + h + 0.09, cap - 0.22, cap - 0.1, z - h - 0.09, z + h + 0.09, 0.02);
  rbox(add, M.plainLt, x - h - 0.14, x + h + 0.14, cap - 0.1, cap, z - h - 0.14, z + h + 0.14, 0.02);
  // stacked brackets: three tiers of S-curved corbels, each reaching further (fs_03, fs_04)
  const tierH = (top - cap) / 3, yaws = [0, Math.PI, -Math.PI / 2, Math.PI / 2];
  dirs.forEach((on, i) => {
    if (!on) return;
    [0.5, 0.78, 1.04].forEach((L, k) => {
      add(ogeeCorbelGeo(L, 0.3 - k * 0.02, tierH - 0.01, 0.045), k % 2 ? M.plainLt : M.plain, mtx(x, cap + k * tierH, z, yaws[i]));
      // the rounded drop at each tier's tip
      add(cachedGeo("ct_drop", () => new THREE.SphereGeometry(0.05, 10, 8)), M.plainDk, mtx(x + Math.cos(yaws[i]) * (L - 0.05), cap + k * tierH + 0.02, z - Math.sin(yaws[i]) * (L - 0.05)));
    });
  });
};
/** a flat stone beam between two points (axis-aligned), y0..y1, width w, with a carved band on its long faces */
export const sandBeam = (add: AddFn, M: CourtMats, x0: number, z0: number, x1: number, z1: number, y0: number, y1: number, w = 0.44) => {
  const alongX = Math.abs(x1 - x0) > Math.abs(z1 - z0);
  if (alongX) {
    rbox(add, M.plain, x0, x1, y0, y1, z0 - w / 2, z0 + w / 2, 0.02, { tile: 1.2 });
    add(wallQuad(x0, x1, y0 + 0.04, y1 - 0.04, z0 + w / 2 + 0.004, (y1 - y0 - 0.08) * 4, y1 - y0 - 0.08), M.band);
  } else {
    rbox(add, M.plain, x0 - w / 2, x0 + w / 2, y0, y1, Math.min(z0, z1), Math.max(z0, z1), 0.02, { tile: 1.2 });
    const L = Math.abs(z1 - z0), zc = (z0 + z1) / 2;
    for (const s of [-1, 1]) add(wallQuad(-L / 2, L / 2, y0 + 0.04, y1 - 0.04, 0, (y1 - y0 - 0.08) * 4, y1 - y0 - 0.08), M.band, mtx(x0 + s * (w / 2 + 0.004), 0, zc, s * Math.PI / 2));
  }
};

// ======================================================================================================
// the throne-couch (ak_06, ak_09; Monserrate: "a couch covered with scarlet rugs")
// ======================================================================================================
export const THRONE = { W: 1.6, D: 1.6, H: 0.35, SEAT: 0.42, CANOPY: 2.7, VAL: 0.26 };
/** the low throne-couch. Origin = the centre of the platform at floor level, +z = toward the hall.
 *  A gilded platform 1.6 m square and 35 cm high on short feet, a scarlet rug hanging over its front edge, a low rail
 *  on three sides (never across the front), ONE BIG ROUND BOLSTER behind the seat and two small ones, and a cloth
 *  canopy on four thin poles (red-orange, gold fringe). */
export const throneCouch = (M: CourtMats) => groupOf((add) => {
  const { W, D, H, SEAT, CANOPY, VAL } = THRONE, hw = W / 2, hd = D / 2;
  const wood = lam("ct_throneWood", () => ({ color: "#8a5a2c" }), SURF.wood);
  const rug = lam("ct_scarletM", () => ({ map: scarletTex() }), SURF.cloth);
  const hem = lam("ct_scarletHem", () => ({ map: valanceTex("scarlet", C.scarlet), side: THREE.DoubleSide, alphaTest: 0.5 }), SURF.cloth);
  const canopy = lam("ct_canopyM", () => ({ color: C.canopy, side: THREE.DoubleSide }), SURF.cloth);
  const canHem = lam("ct_canopyHem", () => ({ map: valanceTex("canopy", C.canopy), side: THREE.DoubleSide, alphaTest: 0.5 }), SURF.cloth);
  const brocade = lam("ct_bolsterM", () => ({ map: brocadeTex("ctBolster", "#b8892c", C.goldLt) }), SURF.cloth);
  const brocadeS = lam("ct_bolsterS", () => ({ map: brocadeTex("ctBolsterS", "#2f6a5c", C.goldLt) }), SURF.cloth);
  // platform: six short turned feet, a panelled body, gold mouldings
  for (const sx of [-1, 0, 1]) for (const sz of [-1, 1]) add(latheGeo("ct_tfoot", [[0.05, 0], [0.085, 0.02], [0.09, 0.05], [0.06, 0.075], [0.075, 0.09], [0.075, 0.1], [0, 0.1]], 14), M.gold, mtx(sx * (hw - 0.12), 0, sz * (hd - 0.12)));
  rbox(add, wood, -hw, hw, 0.09, H - 0.04, -hd, hd, 0.02);
  rbox(add, M.gold, -hw - 0.025, hw + 0.025, 0.08, 0.13, -hd - 0.025, hd + 0.025, 0.02, { seg: 2 });
  rbox(add, M.gold, -hw - 0.03, hw + 0.03, H - 0.06, H, -hd - 0.03, hd + 0.03, 0.02, { seg: 2 });
  for (let i = 0; i < 4; i++) { const x0 = -hw + 0.08 + i * ((W - 0.16) / 4), x1 = x0 + (W - 0.16) / 4; rbox(add, M.gold, x0 + 0.04, x1 - 0.04, 0.16, H - 0.09, hd, hd + 0.012, 0.01); rbox(add, wood, x0 + 0.07, x1 - 0.07, 0.185, H - 0.115, hd + 0.008, hd + 0.02, 0.008); }
  // the scarlet rug: a thin quilted mattress on top, hanging over the FRONT edge in folds
  rbox(add, rug, -hw + 0.03, hw - 0.03, H, SEAT, -hd + 0.03, hd - 0.01, 0.03, { seg: 2, tile: 0.8 });
  add(clothGeo(W - 0.3, 0.2, 7, 0.02, { seed: 3, hem: 0.06 }), hem, mtx(0, H + 0.035, hd + 0.034));
  // a low gilded rail on the back and the two sides (it stays below a seated man's elbow)
  const post = latheGeo("ct_railPost", [[0.022, 0], [0.03, 0.02], [0.018, 0.05], [0.024, 0.1], [0.016, 0.15], [0.03, 0.17], [0.022, 0.2], [0, 0.21]], 10);
  const railY = SEAT + 0.17;
  for (let i = 0; i <= 6; i++) { const u = -hw + 0.05 + i * ((W - 0.1) / 6); add(post, M.gold, mtx(u, H, -hd + 0.05)); if (i > 0) for (const s of [-1, 1]) add(post, M.gold, mtx(s * (hw - 0.05), H, -hd + 0.05 + i * ((D - 0.5) / 6))); }
  rbox(add, M.gold, -hw + 0.02, hw - 0.02, railY, railY + 0.035, -hd + 0.03, -hd + 0.07, 0.015, { seg: 2 });
  for (const s of [-1, 1]) rbox(add, M.gold, s * (hw - 0.05) - 0.02, s * (hw - 0.05) + 0.02, railY, railY + 0.035, -hd + 0.03, hd - 0.42, 0.015, { seg: 2 });
  // ONE BIG ROUND BOLSTER behind the seat, two small ones at the sides
  add(bolsterGeo2(1.15, 0.3), brocade, mtx(0, SEAT + 0.3, -hd + 0.42));
  for (const s of [-1, 1]) add(bolsterGeo2(0.52, 0.13), brocadeS, mtx(s * (hw - 0.24), SEAT + 0.13, -0.1, Math.PI / 2));
  // the canopy: four thin poles at the corners, a flat cloth with a slight sag, a valance with a gold fringe
  for (const sx of [-1, 1]) for (const sz of [-1, 1]) {
    add(latheGeo("ct_cpole", [[0.035, 0], [0.04, 0.03], [0.024, 0.08], [0.02, 0.5], [0.03, 0.52], [0.02, 0.55], [0.018, 1]], 10).clone().scale(1, CANOPY - H + 0.02, 1), M.gold, mtx(sx * (hw - 0.03), H, sz * (hd - 0.03)));
    add(latheGeo("ct_cfin", [[0, 0], [0.035, 0], [0.05, 0.04], [0.03, 0.08], [0.04, 0.12], [0.015, 0.17], [0, 0.22]], 10), M.gold, mtx(sx * (hw - 0.03), CANOPY + 0.02, sz * (hd - 0.03)));
  }
  const cw = W + 0.16, cd = D + 0.16;
  const top = new THREE.PlaneGeometry(cw, cd, 12, 12).rotateX(-Math.PI / 2);
  { const p = top.attributes.position as THREE.BufferAttribute; for (let i = 0; i < p.count; i++) { const u = p.getX(i) / (cw / 2), v = p.getZ(i) / (cd / 2); p.setY(i, -0.07 * (1 - u * u) * (1 - v * v)); } top.computeVertexNormals(); }
  add(top, canopy, mtx(0, CANOPY, 0));
  for (const [ang, len, ox, oz] of [[0, cw, 0, cd / 2], [Math.PI, cw, 0, -cd / 2], [Math.PI / 2, cd, cw / 2, 0], [-Math.PI / 2, cd, -cw / 2, 0]] as [number, number, number, number][])
    add(clothGeo(len, VAL, Math.round(len * 3.5), 0.022, { seed: ang + 1, hem: 0.05 }), canHem, mtx(ox, CANOPY, oz, ang));
});

// ======================================================================================================
// Birbal's floor cushion: EMPTY AND STILL DENTED
// ======================================================================================================
/** the dented cushion: a plump SQUARE floor cushion (a x bb, thickness Hh in the middle, pinched thin at its edges
 *  like every stuffed pillow) that keeps the hollow of the man who sat on it: a valley across its middle that runs to
 *  the front edge, so the TOP OUTLINE SAGS when it is seen from the front, with the two sides puffed up. Origin = the
 *  floor under its centre; uv over the top (u across, v back to front) */
export const cushionGeo = (a = 0.9, bb = 0.82, Hh = 0.3, dent = 0.72) => cachedGeo(`ct_pillow_${a}_${bb}_${Hh}_${dent}`, () => {
  const n = 44, pos: number[] = [], uv: number[] = [], idx: number[] = [], waist = 0.34;
  // u, v in -1..1: a square whose edges bow inward a little (the pinch of a stuffed pillow); v = +1 is the FRONT (+z)
  const outline = (u: number, v: number): [number, number] => [u * (a / 2) * (1 - 0.1 * v * v), v * (bb / 2) * (1 - 0.1 * u * u)];
  const thick = (u: number, v: number) => Math.pow(Math.max(0, (1 - Math.pow(Math.abs(u), 2.6)) * (1 - Math.pow(Math.abs(v), 2.6))), 0.42);
  // the seat: deepest a little behind the middle, open toward the front edge, closed at the back
  const hollow = (u: number, v: number) => dent * Math.exp(-Math.pow(u / 0.46, 2) * 1.5) * (v > -0.15 ? 1 - 0.3 * Math.max(0, v - 0.2) : Math.exp(-Math.pow((v + 0.15) / 0.42, 2) * 1.6));
  const crease = (u: number, v: number) => 0.035 * Math.cos(u * 15 + v * 3) * Math.exp(-Math.pow(u / 0.7, 2)) * (1 - v * v);
  for (const side of [1, -1]) for (let i = 0; i <= n; i++) for (let j = 0; j <= n; j++) {
    const u = -1 + (2 * i) / n, v = -1 + (2 * j) / n, [px, pz] = outline(u, v), t = thick(u, v);
    const y = side > 0 ? Hh * (waist + (1 - waist) * t * (1 - hollow(u, v)) + crease(u, v) * t) : Hh * waist * (1 - 0.97 * t);
    pos.push(px, y, pz); uv.push((u + 1) / 2, (v + 1) / 2);
  }
  const N = n + 1;
  for (let sd = 0; sd < 2; sd++) for (let i = 0; i < n; i++) for (let j = 0; j < n; j++) {
    const p0 = sd * N * N + i * N + j, p1 = p0 + 1, p2 = p0 + N, p3 = p2 + 1;
    if (sd === 0) idx.push(p0, p1, p2, p1, p3, p2); else idx.push(p0, p2, p1, p1, p2, p3);
  }
  const g = new THREE.BufferGeometry();
  g.setAttribute("position", new THREE.Float32BufferAttribute(pos, 3)); g.setAttribute("uv", new THREE.Float32BufferAttribute(uv, 2));
  g.setIndex(idx); g.computeVertexNormals();
  return g;
});
/** Birbal's cushion as a group: the dented pillow, a piped seam round its edge, a tassel lying out from each corner */
export const cushionProp = (M: CourtMats, col: "teal" | "ivory" = "teal", a = 0.9, bb = 0.82, Hh = 0.3) => groupOf((add) => {
  const base = col === "teal" ? C.teal : C.ivory, dark = col === "teal" ? C.tealDk : "#b9a889";
  const cloth = lam("ct_cushM_" + col, () => ({ map: cushionTex(col, base, dark), side: THREE.DoubleSide }), SURF.velvet);
  add(cushionGeo(a, bb, Hh), cloth);
  const pipe = col === "teal" ? M.gold : lam("ct_cushPipe", () => ({ color: "#a8402f" }), SURF.cloth);
  // the seam: a thin piped cord along the four edges at the pillow's waist
  const sy = Hh * 0.34;
  const cord = (x0: number, z0: number, x1: number, z1: number) => { const L = Math.hypot(x1 - x0, z1 - z0); add(new THREE.CylinderGeometry(0.009, 0.009, L, 6).rotateZ(Math.PI / 2), pipe, mtx((x0 + x1) / 2, sy, (z0 + z1) / 2, -Math.atan2(z1 - z0, x1 - x0))); };
  const hx = (a / 2) * 0.9, hz = (bb / 2) * 0.9, ex = (a / 2) * 0.955, ez = (bb / 2) * 0.955;
  cord(-hx, ez, hx, ez); cord(-hx, -ez, hx, -ez); cord(ex, -hz, ex, hz); cord(-ex, -hz, -ex, hz);
  // corner tassels: a knot at the corner and a tassel lying out on the carpet
  for (const sx of [-1, 1]) for (const sz of [-1, 1]) {
    add(cachedGeo("ct_cknot", () => new THREE.SphereGeometry(0.024, 10, 8)), pipe, mtx(sx * hx, sy, sz * hz));
    add(cachedGeo("ct_ctassel2", () => new THREE.ConeGeometry(0.022, 0.1, 8).rotateZ(Math.PI / 2).translate(0.065, 0, 0)), pipe, mtx(sx * hx, sy * 0.5, sz * hz, Math.atan2(-sz, sx)));
  }
});

// ======================================================================================================
// braziers and candle stands
// ======================================================================================================
/** a LOW TRAY OF COALS on three short feet (wc_01): brass tray, a heap of dark coals. Origin = the floor under its
 *  centre; the glowing top of the heap is the set's own (unlit, per-canvas) mesh: coalGlow() */
export const BRAZIER = { R: 0.23, RIM: 0.15 };
export const brazierTray = (M: CourtMats) => groupOf((add) => {
  const R = BRAZIER.R;
  for (let i = 0; i < 3; i++) { const a = (i / 3) * TAU + 0.5; add(latheGeo("ct_bfoot", [[0.02, 0], [0.035, 0.01], [0.04, 0.04], [0.025, 0.07], [0.03, 0.09], [0, 0.09]], 10), M.brass, mtx(Math.cos(a) * R * 0.72, 0, Math.sin(a) * R * 0.72)); }
  add(latheGeo("ct_btray", [[0, 0.085], [R * 0.8, 0.085], [R * 0.98, 0.1], [R * 1.04, 0.125], [R * 1.05, BRAZIER.RIM], [R * 0.99, BRAZIER.RIM], [R * 0.95, 0.118], [0, 0.11]], 28), M.brass);
});
/** the heap of coals (unlit, NOINK): a dark charcoal mound with GLOWING EMBERS all over it (HDR, they bloom) and a few
 *  black lumps on top; its own materials (one set per canvas), so each canvas dims its own. Returns the group and a
 *  setter for the glow strength. */
export const coalHeap = () => {
  const g = new THREE.Group(), R = BRAZIER.R;
  const hot = new THREE.MeshBasicMaterial({ color: new THREE.Color(1, 1, 1), fog: false }), core = new THREE.MeshBasicMaterial({ color: new THREE.Color(1, 1, 1), fog: false });
  const dark = new THREE.MeshBasicMaterial({ color: new THREE.Color(0.05, 0.03, 0.03), fog: false });
  const dome = (d: number) => 0.11 + 0.12 * Math.sqrt(Math.max(0, 1 - Math.pow(d / (R * 0.92), 2)));
  const mound = new THREE.Mesh(cachedGeo("ct_coalMound2", () => new THREE.SphereGeometry(1, 20, 10, 0, TAU, 0, Math.PI / 2).scale(R * 0.9, 0.115, R * 0.9)), dark);
  mound.position.y = 0.11; g.add(mound);
  for (let i = 0; i < 26; i++) {
    const a = i * 2.39996, d = R * 0.84 * Math.sqrt((i + 0.5) / 26), big = i % 3 === 0;
    const m = new THREE.Mesh(cachedGeo("ct_ember" + (i % 3), () => new THREE.DodecahedronGeometry(0.026 + 0.01 * (i % 3), 0)), i % 5 === 4 ? dark : big ? core : hot);
    m.position.set(Math.cos(a) * d, dome(d) + 0.004, Math.sin(a) * d); m.rotation.set(a, a * 1.7, 0); m.scale.y = 0.7; g.add(m);
  }
  const set = (k: number) => { hot.color.setRGB(1.7 * k, 0.42 * k, 0.06 * k); core.color.setRGB(2.6 * k, 1.0 * k, 0.22 * k); };
  set(1);
  return { g, set };
};
/** a tall turned brass candle stand with one thick white candle; h = the height of the candle's top (the wick) */
export const candleStand = (M: CourtMats, h: number) => groupOf((add) => {
  const sh = h - 0.3, wax = lam("ct_wax", () => ({ color: "#f3ead6" }), { rough: 0.6 });
  const prof: [number, number][] = [[0, 0.02], [0.17, 0.02], [0.18, 0.045], [0.12, 0.08], [0.06, 0.12], [0.035, 0.2], [0.03, 0.42], [0.055, 0.46], [0.03, 0.5], [0.026, 0.86], [0.05, 0.9], [0.03, 0.93], [0.07, 0.97], [0.1, 1.0], [0.1, 1.02], [0, 1.0]];
  add(latheGeo(`ct_cstand_${sh.toFixed(2)}`, prof.map(([r, y]) => [r, y < 0.13 ? y : 0.13 + ((y - 0.13) / 0.89) * (sh - 0.13)] as [number, number]), 18), M.brass);
  add(new THREE.CylinderGeometry(0.036, 0.04, 0.3, 14).translate(0, sh + 0.15, 0), wax);
});
