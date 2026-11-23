// COURT dressing (owner SETS-COURT, phase B): the court carpet (a madder field with an ogival lattice, an indigo main
// border, wool pile and abrash), a thick jali panel with a carved surround and a sill, the brass tray set for the
// corner, and PBR brass / gold (real metal reflections, VISUAL_REFS §2b; SKILL "Premium SET look"). Period c. 1580:
// no writing, no stars-and-crescents, no figures; ornament is lozenge, rosette, palmette and vine only.
import * as THREE from "three";
import { Batch, V, lam, quad, SURF } from "../build";
import { ctex } from "../paint";
import { TAU, U, mtx, rbox, latheGeo, cachedGeo, rgba, blotch, ntex } from "./setsa_kit";
import type { AddFn } from "./setsa_kit";
import { COURT_COL, courtJaliTex, wallQuad } from "./court_kit";
import type { CourtMats } from "./court_kit";

const C = COURT_COL;
/** carpet colours (VISUAL_REFS §5 court: carpet indigo #263A6B and crimson #A32B2F; muted toward the hall) */
export const RUG = { madder: "#8a2a29", madderDk: "#6e1f22", indigo: "#24335a", indigoLt: "#34497a", ochre: "#b8893a", cream: "#e2d4b4", leaf: "#3d5a44", rose: "#b9564a" };

// ======================================================================================================
// metals with real reflections (shade.ts Surf metal = 1)
// ======================================================================================================
export const brassPBR = () => lam("ct_brassPBR", () => ({ color: "#c8973c" }), { ...SURF.brass, rough: 0.42 });
export const goldPBR = () => lam("ct_goldPBR", () => ({ color: "#d9a93c" }), { ...SURF.gold, rough: 0.4 });

// ======================================================================================================
// the carpet
// ======================================================================================================
/** the FIELD (one repeat = FIELD_TILE m, 1024 px): madder ground, an ogival lattice of ochre vines that meet in small
 *  indigo palmettes, a cream rosette with an indigo heart in every cell, dark leaves round it. Low contrast: it reads as
 *  a rich surface under the captions, never as a picture. Wraps in u and v. */
export const FIELD_TILE = 0.62;
export const carpetFieldTex = () => ctex("ct_rugField2", 1024, 1024, (g, r) => {
  const S = 1024;
  g.fillStyle = RUG.madder; g.fillRect(0, 0, S, S);
  // wool: faint streaks along the warp
  for (let x = 0; x < S; x += 3) { g.fillStyle = rgba(r() < 0.5 ? "#000000" : "#ffffff", 0.025 + 0.02 * r()); g.fillRect(x, 0, 2, S); }
  const wrap = (f: (dx: number, dy: number) => void) => { for (const dx of [-S, 0, S]) for (const dy of [-S, 0, S]) f(dx, dy); };
  // the ogival lattice: two families of S-vines (x = c +- A sin(pi y / H)) that touch at the cell corners
  const H = S / 2, A = S / 4;
  const vine = (c: number, sgn: number, dx: number, dy: number, w: number, col: string) => {
    g.strokeStyle = col; g.lineWidth = w; g.lineCap = "round"; g.beginPath();
    for (let y = -8; y <= S + 8; y += 8) { const x = c + sgn * A * Math.sin((Math.PI * y) / H); y === -8 ? g.moveTo(x + dx, y + dy) : g.lineTo(x + dx, y + dy); }
    g.stroke();
  };
  for (const c of [0, S / 2]) for (const s of [1, -1]) wrap((dx, dy) => { vine(c, s, dx, dy, 15, rgba("#2a0c0e", 0.45)); vine(c, s, dx, dy, 9, rgba(RUG.ochre, 0.8)); vine(c, s, dx, dy, 3, rgba(RUG.cream, 0.35)); });
  // palmettes where the vines meet (x = c, y = k H)
  const palm = (x: number, y: number, up: boolean) => {
    const s = up ? -1 : 1;
    g.fillStyle = rgba("#1a0a0c", 0.4); g.beginPath(); g.ellipse(x, y + 3, 30, 22, 0, 0, TAU); g.fill();
    g.fillStyle = RUG.indigo; g.beginPath(); g.moveTo(x - 30, y); g.quadraticCurveTo(x - 26, y + s * 34, x, y + s * 46); g.quadraticCurveTo(x + 26, y + s * 34, x + 30, y); g.quadraticCurveTo(x, y - s * 14, x - 30, y); g.fill();
    g.fillStyle = RUG.cream; g.beginPath(); g.ellipse(x, y + s * 14, 9, 14, 0, 0, TAU); g.fill();
    g.fillStyle = RUG.rose; g.beginPath(); g.arc(x, y + s * 14, 4.5, 0, TAU); g.fill();
  };
  for (const c of [0, S / 2]) for (let k = 0; k <= 2; k++) wrap((dx, dy) => { palm(c + dx, k * H + dy, k % 2 === 0); palm(c + dx, k * H + dy, k % 2 === 1); });
  // rosettes in the cells (x = S/4, 3S/4 at y = H/2 + k H), four leaves round each
  const rosette = (x: number, y: number) => {
    for (let i = 0; i < 4; i++) {
      const a = (i / 4) * TAU + Math.PI / 4, lx = x + Math.cos(a) * 64, ly = y + Math.sin(a) * 64;
      g.fillStyle = rgba("#140a08", 0.35); g.beginPath(); g.ellipse(lx + 2, ly + 3, 30, 12, a, 0, TAU); g.fill();
      g.fillStyle = RUG.leaf; g.beginPath(); g.ellipse(lx, ly, 30, 12, a, 0, TAU); g.fill();
      g.strokeStyle = rgba(RUG.ochre, 0.7); g.lineWidth = 2; g.beginPath(); g.moveTo(lx - Math.cos(a) * 24, ly - Math.sin(a) * 24); g.lineTo(lx + Math.cos(a) * 24, ly + Math.sin(a) * 24); g.stroke();
    }
    g.fillStyle = rgba("#1a0a0c", 0.4); g.beginPath(); g.arc(x + 2, y + 4, 44, 0, TAU); g.fill();
    for (let i = 0; i < 8; i++) { const a = (i / 8) * TAU; g.fillStyle = RUG.cream; g.beginPath(); g.ellipse(x + Math.cos(a) * 25, y + Math.sin(a) * 25, 17, 10, a, 0, TAU); g.fill(); }
    g.fillStyle = RUG.ochre; g.beginPath(); g.arc(x, y, 19, 0, TAU); g.fill();
    g.fillStyle = RUG.indigo; g.beginPath(); g.arc(x, y, 13, 0, TAU); g.fill();
    g.fillStyle = RUG.cream; g.beginPath(); g.arc(x, y, 4, 0, TAU); g.fill();
  };
  // the cells' centres: (S/4, kH), (3S/4, kH), (0, H/2 + kH), (S/2, H/2 + kH)
  for (let k = 0; k < 2; k++) for (const [x, y] of [[S / 4, k * H], [(3 * S) / 4, k * H], [0, H / 2 + k * H], [S / 2, H / 2 + k * H]]) wrap((dx, dy) => rosette(x + dx, y + dy));
  // small sprigs between: three dots
  for (let i = 0; i < 16; i++) { const x = U(r, 0, S), y = U(r, 0, S); g.fillStyle = rgba(RUG.cream, 0.18); g.beginPath(); g.arc(x, y, 3, 0, TAU); g.fill(); }
  for (let i = 0; i < 10; i++) blotch(g, U(r, 0, S), U(r, 0, S), U(r, 100, 260), 1.3, r() < 0.5 ? "255,220,200" : "30,5,5", 0.035);
});
/** the BORDER strip (u along the carpet edge, one repeat = BORDER_REP m; v across, 0 = the OUTER edge): a crimson
 *  outer guard with cream dots, a wide INDIGO main border with an ochre running vine, crimson palmettes and cream
 *  rosettes, an ochre inner guard with small lozenges */
export const BORDER_W = 0.44, BORDER_REP = 0.88;
export const carpetBorderTex = () => ctex("ct_rugBorder2", 1024, 512, (g, r) => {
  const W = 1024, H = 512;
  g.fillStyle = RUG.madderDk; g.fillRect(0, 0, W, H);
  for (let x = 0; x < W; x += 3) { g.fillStyle = rgba(r() < 0.5 ? "#000000" : "#ffffff", 0.03); g.fillRect(x, 0, 2, H); }
  // outer guard 0-62: dots
  for (let x = 16; x < W; x += 32) { g.fillStyle = RUG.cream; g.beginPath(); g.arc(x, 31, 6, 0, TAU); g.fill(); g.fillStyle = RUG.indigo; g.beginPath(); g.arc(x, 31, 2.5, 0, TAU); g.fill(); }
  g.fillStyle = RUG.cream; g.fillRect(0, 62, W, 9); g.fillRect(0, 432, W, 9);
  // main border 71-432: indigo
  g.fillStyle = RUG.indigo; g.fillRect(0, 71, W, 361);
  const cy = 251, A = 92;
  const sv = (w: number, col: string) => { g.strokeStyle = col; g.lineWidth = w; g.lineCap = "round"; g.beginPath(); for (let x = -8; x <= W + 8; x += 6) { const y = cy + A * Math.sin((x / W) * 4 * Math.PI); x === -8 ? g.moveTo(x, y) : g.lineTo(x, y); } g.stroke(); };
  sv(14, rgba("#0a0a18", 0.5)); sv(9, RUG.ochre); sv(3, rgba(RUG.cream, 0.4));
  // in each bay of the vine: a palmette (crimson) facing the vine, a rosette (cream) on the other side
  for (let k = 0; k < 4; k++) {
    const x = (k + 0.5) * (W / 4), up = k % 2 === 0, s = up ? 1 : -1, y = cy - s * 70;
    g.fillStyle = rgba("#0a0a18", 0.45); g.beginPath(); g.ellipse(x + 3, y + 4, 54, 40, 0, 0, TAU); g.fill();
    g.fillStyle = RUG.madder; g.beginPath(); g.moveTo(x - 54, y + s * 18); g.quadraticCurveTo(x - 46, y - s * 42, x, y - s * 62); g.quadraticCurveTo(x + 46, y - s * 42, x + 54, y + s * 18); g.quadraticCurveTo(x, y - s * 2, x - 54, y + s * 18); g.fill();
    g.fillStyle = RUG.ochre; g.beginPath(); g.moveTo(x - 30, y + s * 6); g.quadraticCurveTo(x, y - s * 52, x + 30, y + s * 6); g.quadraticCurveTo(x, y - s * 8, x - 30, y + s * 6); g.fill();
    g.fillStyle = RUG.cream; g.beginPath(); g.ellipse(x, y - s * 20, 8, 14, 0, 0, TAU); g.fill();
    const ry = cy + s * 96, rx = x + W / 8;
    for (let i = 0; i < 6; i++) { const a = (i / 6) * TAU; g.fillStyle = RUG.cream; g.beginPath(); g.ellipse(rx + Math.cos(a) * 17, ry + Math.sin(a) * 17, 12, 7, a, 0, TAU); g.fill(); }
    g.fillStyle = RUG.madder; g.beginPath(); g.arc(rx, ry, 10, 0, TAU); g.fill();
    for (const sx of [-1, 1]) { g.fillStyle = RUG.leaf; g.beginPath(); g.ellipse(x + sx * 72, cy + s * 28, 24, 9, sx * 0.6 * s, 0, TAU); g.fill(); }
  }
  // inner guard 441-512: ochre with crimson lozenges
  g.fillStyle = RUG.ochre; g.fillRect(0, 441, W, 71);
  for (let x = 32; x < W; x += 64) { g.fillStyle = RUG.madder; g.beginPath(); g.moveTo(x - 22, 476); g.lineTo(x, 458); g.lineTo(x + 22, 476); g.lineTo(x, 494); g.closePath(); g.fill(); g.fillStyle = RUG.cream; g.beginPath(); g.arc(x, 476, 4, 0, TAU); g.fill(); }
  for (let i = 0; i < 6; i++) blotch(g, U(r, 0, W), U(r, 0, H), U(r, 60, 160), 1.6, "20,10,20", 0.05);
});
/** the wool pile (normal map, one repeat = PILE_REP m): fine knots and a soft warp ridge */
export const PILE_REP = 0.25;
export const pileNormal = () => ntex("ct_pile", 256, 256, (g, r) => {
  for (let i = 0; i < 2600; i++) { const x = r() * 256, y = r() * 256, k = r(); g.fillStyle = `rgba(255,255,255,${0.15 + 0.35 * k})`; g.beginPath(); g.arc(x, y, 1 + 1.6 * r(), 0, TAU); g.fill(); }
  for (let x = 0; x < 256; x += 4) { g.fillStyle = "rgba(255,255,255,0.12)"; g.fillRect(x, 0, 2, 256); }
}, 2.2);
export const carpetMats = () => ({
  field: lam("ct_rugFieldM", () => ({ map: carpetFieldTex(), normalMap: pileNormal(), normalScale: new THREE.Vector2(0.55, 0.55), vertexColors: true }), { rough: 1, sheen: 0.55, wrap: 0.1, env: 0.15 }),
  border: lam("ct_rugBorderM", () => ({ map: carpetBorderTex(), normalMap: pileNormal(), normalScale: new THREE.Vector2(0.55, 0.55) }), { rough: 1, sheen: 0.55, wrap: 0.1, env: 0.15 }),
  edge: lam("ct_rugEdgeM", () => ({ color: RUG.madderDk }), { rough: 1, env: 0.1 }),
  fringe: lam("ct_rugFringeM", () => ({ map: fringeTex(), alphaTest: 0.5, side: THREE.DoubleSide }), SURF.cloth),
});
const fringeTex = () => ctex("ct_fringe", 512, 64, (g, r) => {
  g.clearRect(0, 0, 512, 64);
  for (let x = 2; x < 512; x += 6) { const L = 44 + 16 * r(); g.strokeStyle = r() < 0.15 ? "#c9b893" : RUG.cream; g.lineWidth = 3; g.beginPath(); g.moveTo(x, 0); g.quadraticCurveTo(x + (r() - 0.5) * 8, L / 2, x + (r() - 0.5) * 10, L); g.stroke(); }
});
/** the carpet [x0, x1] x [z0, z1] (z1 = the near edge): a raised pile slab, the field (its own mesh: abrash and wear
 *  in vertex colours), four border strips, a fringe along the near edge. Returns the field mesh (add it to the root). */
export const carpet = (add: AddFn, x0: number, x1: number, z0: number, z1: number, h = 0.022) => {
  const M = carpetMats(), bw = BORDER_W;
  rbox(add, M.edge, x0, x1, 0, h - 0.003, z0, z1, 0.008);
  const y = h;
  // border strips: v = 0 on the outer edge. Long sides run full length along z; ends between them along x.
  const strip = (ax: number, az: number, bx: number, bz: number, nx: number, nz: number) => {
    const L = Math.hypot(bx - ax, bz - az);
    add(quad(V(ax, y, az), V(bx, y, bz), V(bx + nx * bw, y, bz + nz * bw), V(ax + nx * bw, y, az + nz * bw), L / BORDER_REP, 1), M.border);
  };
  strip(x0, z0, x0, z1, 1, 0);                 // left side (outer edge at x0, inward +x)
  strip(x1, z1, x1, z0, -1, 0);                // right side
  strip(x0 + bw, z1, x1 - bw, z1, 0, -1);      // near end (wound so the face looks up)
  strip(x1 - bw, z0, x0 + bw, z0, 0, 1);       // far end
  // the field: subdivided, abrash bands along the warp and a little wear down the middle (vertex colours)
  const fx0 = x0 + bw, fx1 = x1 - bw, fz0 = z0 + bw, fz1 = z1 - bw, nx = 24, nz = 40;
  const pos: number[] = [], uv: number[] = [], col: number[] = [], idx: number[] = [];
  for (let j = 0; j <= nz; j++) for (let i = 0; i <= nx; i++) {
    const u = i / nx, v = j / nz, X = fx0 + (fx1 - fx0) * u, Z = fz0 + (fz1 - fz0) * v;
    pos.push(X, y, Z); uv.push((X - fx0) / FIELD_TILE, (Z - fz0) / FIELD_TILE);
    const ab = 1 + 0.06 * Math.sin(v * 9.3 + 1.2) + 0.04 * Math.sin(v * 23.1), wear = 1 + 0.05 * Math.exp(-Math.pow((u - 0.5) / 0.22, 2));
    const k = ab * wear;
    col.push(k, k * (1 + 0.02 * Math.sin(v * 7)), k);
  }
  for (let j = 0; j < nz; j++) for (let i = 0; i < nx; i++) { const a = j * (nx + 1) + i, b = a + 1, c = a + nx + 1, d = c + 1; idx.push(a, c, b, b, c, d); }
  const geo = new THREE.BufferGeometry();
  geo.setAttribute("position", new THREE.Float32BufferAttribute(pos, 3)); geo.setAttribute("uv", new THREE.Float32BufferAttribute(uv, 2));
  geo.setAttribute("color", new THREE.Float32BufferAttribute(col, 3)); geo.setIndex(idx); geo.computeVertexNormals();
  const field = new THREE.Mesh(geo, M.field); field.receiveShadow = true; field.castShadow = false; field.matrixAutoUpdate = false;
  // the fringe: knotted warp ends lying out from the near edge
  add(quad(V(x0 + 0.02, 0.004, z1), V(x1 - 0.02, 0.004, z1), V(x1 - 0.02, 0.004, z1 + 0.09), V(x0 + 0.02, 0.004, z1 + 0.09), (x1 - x0) / 0.5, 1), M.fringe);
  add(quad(V(x0 + 0.02, 0.004, z0 - 0.09), V(x1 - 0.02, 0.004, z0 - 0.09), V(x1 - 0.02, 0.004, z0), V(x0 + 0.02, 0.004, z0), (x1 - x0) / 0.5, 1), M.fringe);
  return field;
};

// ======================================================================================================
// the jali panel: a THICK pierced screen (two faces, the holes line up), a carved surround and a sill on corbels
// ======================================================================================================
/** jali in a wall opening [x0, x1] x [y0, y1]; the wall's room face at zf (facing +z), the screen `thick` deep.
 *  `jaliAdd` takes the two pierced faces (seen, never casting: under three's VSM any partly open caster is cut hard,
 *  p = (p - 0.3) / 0.65, so a pierced screen lets almost no sun through; the sun comes through the open opening and the
 *  court_light JaliBeam carries the jali's rays); `add` the stonework. */
export const JALI_A = 0.24;
export const jaliPanel = (add: AddFn, jaliAdd: AddFn, M: CourtMats, x0: number, x1: number, y0: number, y1: number, zf: number, thick = 0.1) => {
  const a = JALI_A, b = a * Math.sqrt(3);
  for (const z of [zf - 0.05, zf - 0.05 - thick]) jaliAdd(wallQuad(x0, x1, y0, y1, z, a, b), M.jali);
  // the reveal: the opening's inner faces are the wall boxes; a darker inner lining makes the depth read
  const lin = M.plainDk;
  rbox(add, lin, x0 - 0.02, x0, y0, y1, zf - 0.3, zf, 0.004); rbox(add, lin, x1, x1 + 0.02, y0, y1, zf - 0.3, zf, 0.004);
  rbox(add, lin, x0, x1, y1, y1 + 0.02, zf - 0.3, zf, 0.004); rbox(add, lin, x0, x1, y0 - 0.02, y0, zf - 0.3, zf, 0.004);
  // carved surround: a moulded frame, a carved band, an inner bead
  const f = 0.16, p = 0.07;
  for (const [fx0, fx1, fy0, fy1] of [[x0 - f, x1 + f, y1, y1 + f], [x0 - f, x0, y0, y1], [x1, x1 + f, y0, y1]] as const) {
    rbox(add, M.plainLt, fx0, fx1, fy0, fy1, zf, zf + p, 0.02);
  }
  add(wallQuad(x0 - f + 0.02, x1 + f - 0.02, y1 + 0.03, y1 + f - 0.03, zf + p + 0.003, (f - 0.06) * 4, f - 0.06), M.band);
  for (const xx of [x0 - f / 2, x1 + f / 2]) add(wallQuad(xx - 0.05, xx + 0.05, y0 + 0.03, y1 - 0.03, zf + p + 0.003, 0.4, 0.1), M.band);
  rbox(add, M.plain, x0 - 0.035, x1 + 0.035, y1 - 0.035, y1, zf, zf + 0.03, 0.01); rbox(add, M.plain, x0 - 0.035, x0, y0, y1, zf, zf + 0.03, 0.01); rbox(add, M.plain, x1, x1 + 0.035, y0, y1, zf, zf + 0.03, 0.01);
  // a little projecting eave over it (chhajja) and a sill on two corbels under it
  rbox(add, M.plainDk, x0 - f - 0.08, x1 + f + 0.08, y1 + f, y1 + f + 0.06, zf, zf + 0.24, 0.015);
  rbox(add, M.plain, x0 - f - 0.04, x1 + f + 0.04, y1 + f + 0.06, y1 + f + 0.1, zf, zf + 0.16, 0.012);
  rbox(add, M.plainLt, x0 - f - 0.04, x1 + f + 0.04, y0 - 0.09, y0, zf, zf + 0.17, 0.015);
  for (const xx of [x0 + 0.08, x1 - 0.08]) {
    rbox(add, M.plain, xx - 0.06, xx + 0.06, y0 - 0.3, y0 - 0.09, zf, zf + 0.06, 0.012);
    rbox(add, M.plain, xx - 0.05, xx + 0.05, y0 - 0.2, y0 - 0.09, zf + 0.06, zf + 0.13, 0.012);
    add(cachedGeo("ct_jdrop", () => new THREE.SphereGeometry(0.035, 10, 8)), M.plainDk, mtx(xx, y0 - 0.32, zf + 0.04));
  }
};

// ======================================================================================================
// props
// ======================================================================================================
const groupOf = (fill: (add: AddFn) => void, cast = true) => {
  const g = new THREE.Group(), b = new Batch();
  fill((geo, mat, m) => b.add(geo, mat, m));
  b.build(g, cast);
  return g;
};
/** a low brass tray set on the carpet (ak_06): a round tray on three feet, a covered dish (sarposh) with a bud
 *  finial and two small cups (kept LOW: it sits under the captions). Origin = the floor under the tray's centre. */
export const brassTraySet = () => groupOf((add) => {
  const B = brassPBR(), R = 0.26;
  for (let i = 0; i < 3; i++) { const a = (i / 3) * TAU + 0.4; add(latheGeo("ct_tfoot2", [[0.018, 0], [0.03, 0.012], [0.026, 0.04], [0, 0.04]], 10), B, mtx(Math.cos(a) * R * 0.7, 0, Math.sin(a) * R * 0.7)); }
  add(latheGeo("ct_tray2", [[0, 0.04], [R * 0.9, 0.04], [R * 0.98, 0.05], [R * 1.03, 0.07], [R, 0.075], [R * 0.95, 0.055], [0, 0.05]], 32), B);
  // covered dish
  add(latheGeo("ct_dish", [[0, 0.05], [0.09, 0.05], [0.1, 0.07], [0.095, 0.085], [0.1, 0.09], [0.06, 0.15], [0.03, 0.165], [0.018, 0.17], [0.026, 0.19], [0.012, 0.215], [0, 0.22]], 20), B, mtx(-0.08, 0, 0.04));
  for (const [x, z] of [[0.06, 0.15], [0.15, 0.07]] as const) add(latheGeo("ct_cup", [[0, 0.05], [0.025, 0.05], [0.032, 0.065], [0.035, 0.09], [0.031, 0.09], [0.027, 0.07], [0, 0.07]], 14), B, mtx(x, 0, z));
});
