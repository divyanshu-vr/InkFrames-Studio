// COURTYARD DRESSING (owner SETS-COURTYARD, phase B): the period props and carved detail that fill Birbal's courtyard
// (VISUAL_REFS §2a dressing list, §3; refs fs_04, fs_13, is_04, is_05, is_08, ck_03, ck_04, ck_06, ck_09, ck_11).
// Everything here is period-safe for c. 1580: NO marigolds, hookah, tea, chillies, tomatoes, writing, or anything
// shrine-like (no lamp before a niche, no flowers, no red thread). Builders take an AddFn (Batch) and world coordinates.
//   plainStoneMat()        big dressed sandstone blocks with faint joints: the calm wall behind Birbal's head
//   carvedBandMat()        a carved frieze (beaded edges, a lozenge-and-petal run) with a relief map
//   teakDoor(...)          a stone door frame with a carved lintel and two dark teak leaves with brass bosses
//   waterJars(...)         clay water jars on a wooden stand, one with a clay cup for a lid
//   jar(...), lota(...), thali(...)   a clay jar; a brass lota; a brass tray
//   grainBasket(...)       a coiled basket heaped with rice or yellow split dal
//   grindingStone(...)     the sil (a flat stone) and its batta (the roller)
//   ladder(...)            a bamboo ladder, rope-lashed rungs
//   dungCakes(...)         a neat stack of dung-cake fuel discs (the everyday North Indian fuel)
//   winnow(...)            a winnowing tray (soop) leaning on a wall
//   parakeetCard()         two green rose-ringed parakeets on a ledge (a painted card, lit like the world)
//   shawlOver(...)         a shawl drying over a parapet
//   quiltMat()             a block-printed quilt (dots and lines only: no symbols)
import * as THREE from "three";
import { V, lam, SURF, latheProfile } from "../build";
import { ctex } from "../paint";
import { masonryTex, reliefMat, rbox, ntex, clothGeo } from "./setsa_kit";
import type { AddFn } from "./setsa_kit";
import { rodGeo, bamboo, lashing, flat } from "./courtyard_kit";
import type { V3 } from "./types";

const TAU = Math.PI * 2;
const UP = new THREE.Vector3(0, 1, 0);
type G = CanvasRenderingContext2D;
const M4 = (x: number, y: number, z: number, yaw = 0, s = 1) => new THREE.Matrix4().compose(V(x, y, z), new THREE.Quaternion().setFromAxisAngle(UP, yaw), V(s, s, s));

export const DC = {
  plain: ["#c27b62", "#bd765e", "#c6806a", "#b9735c"], plainJoint: "#a5644f",
  band: "#cf8f74", bandDeep: "#9a5643",
  teak: "#3b281c", teakLt: "#57402e", brass: "#c9a043", brassDk: "#8f6e2a",
  clay: "#b0583c", clayDk: "#7c3a28", clayWet: "#8e4632", clayLt: "#c97a58",
  rice: "#efe6d2", dal: "#d9a53a", basket: "#c9a86a", basketDk: "#8f7342",
  sil: "#8d8781", dung: "#7a5a3e", soop: "#d2b67c",
  parrot: "#5fa83a", parrotDk: "#3c7a26", beak: "#d4342b",
  shawl: "#efe3c8", shawlBorder: "#9a2f2a", quilt: "#3d5682", quiltDot: "#e9dcc0",
};

// =====================================================================================================================
// stone
// =====================================================================================================================
/** big dressed sandstone blocks with faint joints and little relief: a calm, even surface (the terrace front behind
 *  Birbal's head). uv tile 3 m. */
export const plainStoneMat = () => reliefMat("cyPlainStone", masonryTex("cyPlain", { S: 1024, course: [210, 260], block: [380, 560], joint: 3, irregular: 0.01,
  cols: DC.plain, mortar: DC.plainJoint, facets: 0, relief: 1.2, specks: 2, dirt: 5 }), 0.35);

/** a carved frieze, 1 repeat = 1 m x 0.25 m: beaded edges, a run of lozenges with four-petal knots between (ornament
 *  only; nothing that reads as letters) */
const bandDraw = (g: G, W: number, H: number, albedo: boolean) => {
  const fg = albedo ? DC.band : "#ffffff", bg = albedo ? DC.bandDeep : "#3a3a3a", mid = albedo ? "#b8775f" : "#9a9a9a";
  g.fillStyle = mid; g.fillRect(0, 0, W, H);
  // beaded fillets top and bottom
  for (const y of [H * 0.1, H * 0.9]) {
    g.fillStyle = bg; g.fillRect(0, y - H * 0.07, W, H * 0.14);
    for (let x = W / 32; x < W; x += W / 16) { g.fillStyle = fg; g.beginPath(); g.arc(x, y, H * 0.05, 0, TAU); g.fill(); }
  }
  g.fillStyle = bg; g.fillRect(0, H * 0.2, W, H * 0.6);
  for (let i = 0; i < 4; i++) { // lozenges
    const cx = (i + 0.5) * (W / 4), cy = H / 2, rw = W / 10, rh = H * 0.27;
    g.fillStyle = fg; g.beginPath(); g.moveTo(cx - rw, cy); g.lineTo(cx, cy - rh); g.lineTo(cx + rw, cy); g.lineTo(cx, cy + rh); g.closePath(); g.fill();
    g.fillStyle = bg; g.beginPath(); g.moveTo(cx - rw * 0.55, cy); g.lineTo(cx, cy - rh * 0.55); g.lineTo(cx + rw * 0.55, cy); g.lineTo(cx, cy + rh * 0.55); g.closePath(); g.fill();
    g.fillStyle = fg; g.beginPath(); g.arc(cx, cy, H * 0.07, 0, TAU); g.fill();
    // four-petal knot between the lozenges
    const kx = i * (W / 4), r = H * 0.11;
    for (let k = 0; k < 4; k++) { const a = (k / 4) * TAU + TAU / 8; g.beginPath(); g.ellipse(kx + Math.cos(a) * r * 0.9, cy + Math.sin(a) * r * 0.9, r * 0.75, r * 0.42, a, 0, TAU); g.fill(); }
  }
};
export const carvedBandMat = () => lam("cy_band", () => ({
  map: ctex("cyBandA", 512, 128, (g) => { bandDraw(g, 512, 128, true); g.fillStyle = "rgba(60,30,25,0.10)"; g.fillRect(0, 0, 512, 128); }),
  normalMap: ntex("cyBandN", 256, 64, (g) => { g.save(); g.scale(0.5, 0.5); bandDraw(g, 512, 128, false); g.restore(); }, 3),
  normalScale: new THREE.Vector2(0.9, 0.9),
}), SURF.stone);
/** a carved band box from (x0, y0) to (x1, y1), its face at z (proud by d): uv runs 1 per metre along x */
export const bandBox = (add: AddFn, mat: THREE.Material, x0: number, x1: number, y0: number, y1: number, z: number, d = 0.04) => {
  const g = new THREE.BoxGeometry(x1 - x0, y1 - y0, d).translate((x0 + x1) / 2, (y0 + y1) / 2, z - d / 2);
  const uv = g.attributes.uv as THREE.BufferAttribute, n = g.attributes.normal as THREE.BufferAttribute;
  for (let i = 0; i < uv.count; i++) if (Math.abs(n.getZ(i)) > 0.5) uv.setXY(i, uv.getX(i) * (x1 - x0), uv.getY(i)); else uv.setXY(i, 0.5, 0.5);
  add(g, mat);
};

// =====================================================================================================================
// the teak door in the end pier (it puts a dark, calm ground behind the smoke thread and the bamboo)
// =====================================================================================================================
const teakTex = () => ctex("cyTeakDoor", 256, 512, (g, r) => {
  g.fillStyle = DC.teak; g.fillRect(0, 0, 256, 512);
  for (let i = 0; i < 4; i++) { // planks
    const x = i * 64;
    g.fillStyle = `rgba(${90 + 20 * r()},${62 + 12 * r()},${42 + 10 * r()},0.35)`; g.fillRect(x + 2, 0, 60, 512);
    g.strokeStyle = "rgba(20,12,8,0.6)"; g.lineWidth = 3; g.beginPath(); g.moveTo(x + 1, 0); g.lineTo(x + 1, 512); g.stroke();
    for (let k = 0; k < 18; k++) { g.strokeStyle = "rgba(25,15,10,0.18)"; g.lineWidth = 1; const xx = x + 6 + r() * 52; g.beginPath(); g.moveTo(xx, 0); g.bezierCurveTo(xx + 4, 170, xx - 4, 340, xx + 2, 512); g.stroke(); }
  }
  for (const y of [40, 256, 472]) { g.fillStyle = "rgba(28,18,12,0.55)"; g.fillRect(0, y - 14, 256, 28); g.fillStyle = "rgba(120,88,60,0.25)"; g.fillRect(0, y - 14, 256, 3); } // battens
});
/** the door: a stone frame (jambs, a carved lintel, a threshold) round two teak leaves with three rows of brass bosses.
 *  Opening x0..x1, y0 (threshold top) .. y1 (lintel underside), the leaves' face at z; the frame stands proud by 0.09. */
export const teakDoor = (add: AddFn, M: { trim: THREE.Material }, x0: number, x1: number, y0: number, y1: number, z: number) => {
  const leaf = lam("cy_teak", () => ({ map: teakTex() }), SURF.wood), brass = lam("cy_brassBoss", () => ({ color: DC.brass }), SURF.brass), band = carvedBandMat();
  const w = x1 - x0, jw = 0.11;
  // the reveal (a dark recess) and the leaves set back in it
  rbox(add, flat("doorRecess", "#24170f", SURF.wood), x0, x1, y0, y1, z - 0.2, z - 0.12, 0.005);
  for (const [a, b] of [[x0 + 0.01, (x0 + x1) / 2 - 0.004], [(x0 + x1) / 2 + 0.004, x1 - 0.01]] as const) {
    const g = new THREE.BoxGeometry(b - a, y1 - y0 - 0.01, 0.05).translate((a + b) / 2, (y0 + y1) / 2, z - 0.1);
    add(g, leaf);
    for (const yy of [y0 + 0.22, (y0 + y1) / 2, y1 - 0.22]) for (let k = 0; k < 3; k++) {
      const bx = a + (b - a) * (0.2 + 0.3 * k);
      add(latheProfile([[0.022, 0], [0.024, 0.008], [0.016, 0.02], [0, 0.026]], 10).rotateX(Math.PI / 2).translate(bx, yy, z - 0.075), brass);
    }
  }
  // frame: jambs, threshold, lintel with a carved band, a small cornice
  rbox(add, M.trim, x0 - jw, x0, y0 - 0.06, y1, z - 0.2, z + 0.09, 0.015);
  rbox(add, M.trim, x1, x1 + jw, y0 - 0.06, y1, z - 0.2, z + 0.09, 0.015);
  rbox(add, M.trim, x0 - jw - 0.03, x1 + jw + 0.03, y0 - 0.08, y0, z - 0.2, z + 0.12, 0.012);
  rbox(add, M.trim, x0 - jw - 0.04, x1 + jw + 0.04, y1, y1 + 0.2, z - 0.2, z + 0.1, 0.012);
  bandBox(add, band, x0 - jw - 0.02, x1 + jw + 0.02, y1 + 0.03, y1 + 0.17, z + 0.115, 0.02);
  rbox(add, M.trim, x0 - jw - 0.08, x1 + jw + 0.08, y1 + 0.2, y1 + 0.26, z - 0.2, z + 0.16, 0.015);
  void w;
};

// =====================================================================================================================
// clay, brass, baskets, stone
// =====================================================================================================================
const clayTex = () => ctex("cyClay", 64, 512, (g, r) => {
  const gr = g.createLinearGradient(0, 512, 0, 0);
  gr.addColorStop(0, DC.clayDk); gr.addColorStop(0.12, DC.clayWet); gr.addColorStop(0.3, DC.clay); gr.addColorStop(0.8, DC.clayLt); gr.addColorStop(1, DC.clay);
  g.fillStyle = gr; g.fillRect(0, 0, 64, 512);
  for (let i = 0; i < 6; i++) { g.fillStyle = "rgba(80,30,20,0.18)"; g.fillRect(0, 120 + i * 52 + r() * 10, 64, 3); } // throwing rings
  g.fillStyle = "rgba(240,225,205,0.35)"; g.fillRect(0, 300, 64, 5); g.fillRect(0, 316, 64, 3);                     // a painted ring
});
export const clayMat = () => lam("cy_clayJar", () => ({ map: clayTex() }), SURF.plaster);
/** the lathe profile of a round water jar (matka) `h` tall */
const matka = (h: number): [number, number][] => [[0, 0], [0.12 * h, 0.01 * h], [0.34 * h, 0.14 * h], [0.43 * h, 0.36 * h], [0.42 * h, 0.55 * h], [0.32 * h, 0.75 * h],
  [0.17 * h, 0.86 * h], [0.15 * h, 0.92 * h], [0.2 * h, 0.98 * h], [0.21 * h, 1.0 * h], [0.17 * h, 1.0 * h], [0.15 * h, 0.95 * h]];
/** a tall storage jar (for grain), `h` tall */
const tallJar = (h: number): [number, number][] => [[0, 0], [0.16 * h, 0.01 * h], [0.27 * h, 0.15 * h], [0.31 * h, 0.45 * h], [0.27 * h, 0.75 * h], [0.17 * h, 0.88 * h],
  [0.15 * h, 0.94 * h], [0.19 * h, 0.99 * h], [0.15 * h, 1.0 * h]];
export const jar = (add: AddFn, x: number, y: number, z: number, h: number, tall = false, yaw = 0) => {
  add(latheProfile(tall ? tallJar(h) : matka(h), 28, h), clayMat(), M4(x, y, z, yaw));
};
/** clay water jars on a low wooden stand (three in a row along x), one with a clay cup turned over as its lid */
export const waterJars = (add: AddFn, x: number, z: number, n = 3, h = 0.46) => {
  const wood = flat("standWood", "#6a4a32", SURF.wood), sp = h * 0.92;
  const w = n * sp + 0.06;
  rbox(add, wood, x - w / 2, x + w / 2, 0.24, 0.29, z - 0.24, z + 0.24, 0.015);
  for (const sx of [-1, 1]) for (const sz of [-1, 1]) rbox(add, wood, x + sx * (w / 2 - 0.05) - 0.03, x + sx * (w / 2 - 0.05) + 0.03, 0, 0.24, z + sz * 0.19 - 0.03, z + sz * 0.19 + 0.03, 0.01);
  for (let i = 0; i < n; i++) {
    const jx = x + (i - (n - 1) / 2) * sp;
    jar(add, jx, 0.29, z, h * (1 - 0.05 * (i % 2)), false, i);
    if (i === n - 1) add(latheProfile([[0, 0], [0.06, 0.005], [0.075, 0.05], [0.072, 0.055], [0, 0.05]], 16).rotateX(Math.PI).translate(jx, 0.29 + h + 0.05, z), clayMat());
  }
};
export const brassMat = () => lam("cy_brass", () => ({ color: DC.brass }), SURF.brass);
/** a brass lota (round belly, waisted neck, flared rim), `h` tall */
export const lota = (add: AddFn, x: number, y: number, z: number, h = 0.2) => {
  add(latheProfile([[0, 0], [0.22 * h, 0.01 * h], [0.4 * h, 0.16 * h], [0.46 * h, 0.36 * h], [0.4 * h, 0.56 * h], [0.24 * h, 0.7 * h], [0.2 * h, 0.8 * h], [0.27 * h, 0.95 * h],
    [0.3 * h, 1.0 * h], [0.26 * h, 0.99 * h]], 28), brassMat(), M4(x, y, z));
};
/** a brass tray (thali) of radius r */
export const thali = (add: AddFn, x: number, y: number, z: number, r = 0.2, tilt = 0) => {
  const g = latheProfile([[0, 0], [r * 0.85, 0.002], [r * 0.96, 0.012], [r, 0.03], [r * 0.97, 0.032], [r * 0.9, 0.012], [0, 0.01]], 32);
  g.rotateX(tilt);
  add(g, brassMat(), M4(x, y, z));
};
const weaveTex = () => ctex("cyWeaveCoil", 256, 128, (g) => {
  g.fillStyle = DC.basket; g.fillRect(0, 0, 256, 128);
  for (let y = 0; y < 128; y += 16) { // coils with stitches
    g.fillStyle = "rgba(255,240,200,0.25)"; g.fillRect(0, y + 2, 256, 4);
    g.fillStyle = "rgba(90,70,40,0.45)"; g.fillRect(0, y + 13, 256, 3);
    for (let x = (y / 16) % 2 ? 0 : 8; x < 256; x += 16) { g.fillStyle = "rgba(110,85,50,0.5)"; g.fillRect(x, y + 3, 3, 10); }
  }
});
/** a low coiled basket (radius r, h tall) heaped with grain ("rice" | "dal") */
export const grainBasket = (add: AddFn, x: number, y: number, z: number, r: number, h: number, fill: "rice" | "dal" = "rice") => {
  add(latheProfile([[0, 0], [r * 0.75, 0], [r * 0.95, h * 0.4], [r, h], [r * 0.96, h * 1.02], [r * 0.9, h * 0.9], [0, h * 0.85]], 28, h), lam("cy_coilBasket", () => ({ map: weaveTex() }), SURF.cloth), M4(x, y, z));
  const heap = latheProfile([[r * 0.92, h * 0.9], [r * 0.7, h * 1.08], [r * 0.38, h * 1.2], [0, h * 1.25]], 24);
  add(heap, flat("grain_" + fill, fill === "rice" ? DC.rice : DC.dal, SURF.cloth), M4(x, y, z));
};
/** the sil (a flat grinding stone) with its batta (the roller) on it */
export const grindingStone = (add: AddFn, x: number, z: number, yaw = 0) => {
  const st = lam("cy_sil", () => ({ color: DC.sil }), SURF.stone), m = M4(x, 0, z, yaw);
  rbox(add, st, -0.24, 0.24, 0, 0.07, -0.15, 0.15, 0.02, { m, seg: 2 });
  const roll = new THREE.CylinderGeometry(0.045, 0.045, 0.3, 14).rotateZ(Math.PI / 2).translate(0.02, 0.115, 0.02);
  roll.applyMatrix4(m); add(roll, st);
};
/** a bamboo ladder from foot (the middle of its feet) to top, w wide, rungs every 0.3 m, rope-lashed */
export const ladder = (add: AddFn, foot: V3, top: V3, w = 0.42) => {
  const F = V(...foot), T = V(...top), d = T.clone().sub(F), L = d.length(), up = d.clone().normalize();
  let side = new THREE.Vector3().crossVectors(up, new THREE.Vector3(0, 0, 1)).normalize();
  if (side.lengthSq() < 0.5) side = new THREE.Vector3(1, 0, 0);
  const rail = (s: number): [V3, V3] => { const a = F.clone().addScaledVector(side, s * w / 2), b = T.clone().addScaledVector(side, s * w / 2); return [[a.x, a.y, a.z], [b.x, b.y, b.z]]; };
  for (const s of [-1, 1]) { const [a, b] = rail(s); bamboo(add, a, b, 0.024, 0.02, 0.4); }
  const coir = flat("coir", "#6e5232", { rough: 0.95 });
  for (let s = 0.28; s < L - 0.1; s += 0.3) {
    const c = F.clone().addScaledVector(up, s), a = c.clone().addScaledVector(side, -w / 2 - 0.02), b = c.clone().addScaledVector(side, w / 2 + 0.02);
    add(rodGeo([a.x, a.y, a.z], [b.x, b.y, b.z], 0.014, 0.013, 6), flat("bamboo", "#d9bb72", SURF.wood));
    for (const sg of [-1, 1]) { const p = c.clone().addScaledVector(side, sg * w / 2); lashing(add, [p.x, p.y, p.z], [up.x, up.y, up.z], 0.03, 2, 0.016, coir); }
  }
};
/** a neat stack of dung-cake discs (n rows), centred on (x, z) */
export const dungCakes = (add: AddFn, x: number, z: number, rows = 6, r = 0.12) => {
  const m = flat("dungCake", DC.dung, SURF.plaster), g0 = new THREE.CylinderGeometry(r, r * 1.04, 0.035, 12);
  for (let j = 0; j < rows; j++) for (let i = 0; i < 3; i++) {
    const gx = x + (i - 1) * r * 2.02 + (j % 2 ? r : 0) * 0.3, gz = z + Math.sin(i * 3 + j) * 0.02;
    add(g0.clone().translate(gx, 0.02 + j * 0.037, gz), m);
  }
};
/** a winnowing tray (soop) leaning back against a wall: its foot at (x, z), facing +z */
export const winnow = (add: AddFn, x: number, z: number, lean = 0.28) => {
  const s = new THREE.Shape();
  s.moveTo(-0.24, 0); s.lineTo(0.24, 0); s.quadraticCurveTo(0.27, 0.32, 0.18, 0.46); s.quadraticCurveTo(0, 0.5, -0.18, 0.46); s.quadraticCurveTo(-0.27, 0.32, -0.24, 0);
  const g = new THREE.ExtrudeGeometry(s, { depth: 0.02, bevelEnabled: true, bevelThickness: 0.01, bevelSize: 0.01, bevelSegments: 1 });
  g.rotateX(-lean).translate(x, 0.01, z);
  add(g, lam("cy_soop", () => ({ map: ctex("cySoop", 128, 128, (gg) => {
    gg.fillStyle = DC.soop; gg.fillRect(0, 0, 128, 128);
    for (let i = 0; i < 128; i += 6) { gg.strokeStyle = "rgba(120,95,55,0.4)"; gg.lineWidth = 2; gg.beginPath(); gg.moveTo(i, 0); gg.lineTo(i, 128); gg.stroke(); }
  }) }), SURF.cloth));
};

// =====================================================================================================================
// cloth
// =====================================================================================================================
/** a block-printed quilt: indigo with rows of cream dots and a striped border (no symbols) */
export const quiltMat = () => lam("cy_quiltPrint", () => ({ map: ctex("cyQuilt", 256, 256, (g) => {
  g.fillStyle = DC.quilt; g.fillRect(0, 0, 256, 256);
  g.fillStyle = DC.quiltDot;
  for (let y = 16; y < 256; y += 24) for (let x = (y / 24) % 2 ? 4 : 16; x < 256; x += 24) { g.beginPath(); g.arc(x, y, 3.2, 0, TAU); g.fill(); }
  g.fillStyle = "#9a2f2a"; g.fillRect(0, 0, 256, 10); g.fillRect(0, 246, 256, 10);
  g.fillStyle = DC.quiltDot; g.fillRect(0, 12, 256, 3); g.fillRect(0, 241, 256, 3);
}) }), SURF.cloth);
/** a shawl drying over a parapet: it hangs over the edge at (x, y, z) toward +z, w wide, drop down the face */
export const shawlOver = (add: AddFn, x: number, y: number, z: number, w: number, drop: number, depthBack = 0.3) => {
  const m = lam("cy_shawl", () => ({ side: THREE.DoubleSide, map: ctex("cyShawl", 256, 256, (g) => {
    g.fillStyle = DC.shawl; g.fillRect(0, 0, 256, 256);
    g.fillStyle = DC.shawlBorder; g.fillRect(0, 226, 256, 22);
    g.fillStyle = "#c79a3e"; for (let x = 4; x < 256; x += 12) g.fillRect(x, 232, 5, 8);
    for (let x = 0; x < 256; x += 6) { g.fillStyle = "rgba(160,140,110,0.5)"; g.fillRect(x, 248, 2, 8); }   // fringe
  }) }), SURF.cloth);
  add(clothGeo(w, drop, 3, 0.03, { seed: x * 3 }).translate(x, y, z + 0.015), m);
  add(new THREE.PlaneGeometry(w, depthBack).rotateX(-Math.PI / 2).translate(x, y + 0.005, z - depthBack / 2), m);
};

// =====================================================================================================================
// the parakeets (a painted card lit like the world; two green rose-ringed parakeets side by side on a ledge)
// =====================================================================================================================
/** card w x h metres; the birds stand on the line 41 % up the card (FEET), their tails hang below it */
export const PARAKEET = { w: 0.62, h: 0.62, feet: 0.41 };
const parakeetTex = () => ctex("cyParakeets", 512, 512, (g) => {
  g.clearRect(0, 0, 512, 512);
  const INK = "#241726";
  g.lineJoin = "round"; g.lineCap = "round";
  const bird = (cx: number, by: number, s: number, flip: number) => {
    g.save(); g.translate(cx, by); g.scale(flip * s, s);
    // tail: two long tapering feathers down and back
    g.fillStyle = DC.parrotDk; g.strokeStyle = INK; g.lineWidth = 4;
    g.beginPath(); g.moveTo(-14, -40); g.quadraticCurveTo(-40, 40, -66, 150); g.lineTo(-50, 152); g.quadraticCurveTo(-24, 50, 6, -30); g.closePath(); g.fill(); g.stroke();
    g.fillStyle = "#7fbf4c"; g.beginPath(); g.moveTo(-4, -40); g.quadraticCurveTo(-20, 40, -36, 140); g.lineTo(-24, 142); g.quadraticCurveTo(-8, 50, 12, -34); g.closePath(); g.fill(); g.stroke();
    // body
    g.fillStyle = DC.parrot; g.beginPath(); g.ellipse(0, -96, 40, 66, -0.25, 0, TAU); g.fill(); g.stroke();
    g.fillStyle = DC.parrotDk; g.beginPath(); g.ellipse(-12, -90, 24, 50, -0.3, 0, TAU); g.fill();      // wing
    // head, ring, beak, eye
    g.fillStyle = DC.parrot; g.beginPath(); g.arc(18, -166, 30, 0, TAU); g.fill(); g.stroke();
    g.strokeStyle = "#1c1a22"; g.lineWidth = 5; g.beginPath(); g.arc(14, -164, 31, 0.6, 2.4); g.stroke();
    g.strokeStyle = "#e7708a"; g.lineWidth = 3; g.beginPath(); g.arc(14, -164, 35, 0.6, 2.2); g.stroke();
    g.fillStyle = DC.beak; g.strokeStyle = INK; g.lineWidth = 3.5;
    g.beginPath(); g.moveTo(40, -178); g.quadraticCurveTo(66, -170, 54, -146); g.quadraticCurveTo(48, -156, 38, -158); g.closePath(); g.fill(); g.stroke();
    g.fillStyle = "#f6f2e8"; g.beginPath(); g.arc(22, -172, 8, 0, TAU); g.fill();
    g.fillStyle = INK; g.beginPath(); g.arc(24, -172, 4, 0, TAU); g.fill();
    // feet
    g.strokeStyle = "#8a7a8a"; g.lineWidth = 5; for (const fx of [-6, 10]) { g.beginPath(); g.moveTo(fx, -34); g.lineTo(fx + 2, -6); g.stroke(); }
    g.restore();
  };
  bird(170, 300, 1.0, 1);
  bird(350, 300, 0.94, -1);
});
export const parakeetCard = () => {
  const g = new THREE.PlaneGeometry(PARAKEET.w, PARAKEET.h).translate(0, PARAKEET.h * (0.5 - PARAKEET.feet), 0);
  const m = new THREE.Mesh(g, lam("cy_parakeets", () => ({ map: parakeetTex(), alphaTest: 0.4, side: THREE.DoubleSide }), SURF.foliage));
  return m;
};

// =====================================================================================================================
// small things for the foreground (low and flat: they fill the bottom corners without rising into the captions)
// =====================================================================================================================
/** two small unglazed clay cups (kulhads) side by side */
export const cups = (add: AddFn, x: number, y: number, z: number) => {
  for (const [dx, dz] of [[-0.045, 0.01], [0.05, -0.02]]) add(latheProfile([[0, 0], [0.025, 0], [0.033, 0.055], [0.036, 0.062], [0.031, 0.06], [0.024, 0.008], [0, 0.008]], 14), clayMat(), M4(x + dx, y, z + dz));
};
/** a coil of jute rope lying on the paving (radius r) */
export const ropeCoil = (add: AddFn, x: number, z: number, r = 0.16) => {
  const m = flat("ropeCoil", "#b08a55", SURF.cloth);
  for (let i = 0; i < 4; i++) add(new THREE.TorusGeometry(r * (1 - i * 0.16), 0.018, 6, 28).rotateX(Math.PI / 2).translate(x + 0.01 * i, 0.018 + i * 0.012, z - 0.008 * i), m);
  add(rodGeo([x + r, 0.02, z], [x + r + 0.22, 0.015, z + 0.12], 0.016, 0.014, 6), m);
};
/** fallen neem leaflets on the paving: [x, z, yaw] */
export const leaves = (add: AddFn, list: [number, number, number][]) => {
  const m = lam("cy_leaf", () => ({ map: ctex("cyLeaf", 64, 32, (g) => {
    g.clearRect(0, 0, 64, 32);
    g.fillStyle = "#8c8a3e"; g.beginPath(); g.moveTo(2, 16); g.quadraticCurveTo(32, -4, 62, 16); g.quadraticCurveTo(32, 36, 2, 16); g.fill();
    g.strokeStyle = "#6a6a30"; g.lineWidth = 1.5; g.beginPath(); g.moveTo(4, 16); g.lineTo(60, 16); g.stroke();
  }), alphaTest: 0.4, side: THREE.DoubleSide }), SURF.foliage);
  list.forEach(([x, z, yaw], i) => add(new THREE.PlaneGeometry(0.075, 0.035).rotateX(-Math.PI / 2).rotateY(yaw).translate(x, 0.004 + 0.0005 * i, z), m));
};

// =====================================================================================================================
// the verandah's back wall: deep red stone with a small cusped lamp niche every 1.6 m (fs_13), each with an unlit clay
// lamp on its sill, and a thin carved string course. Texture + relief only (it lives in the verandah's shade).
// =====================================================================================================================
const nicheDraw = (g: G, W: number, H: number, albedo: boolean) => {
  // the canvas is one 1.6 m wide bay of wall from the plinth (0.32 m, bottom) to the beam (2.4 m, top): 1 px = 1.6/W m
  const m2y = (y: number) => H - ((y - 0.32) / 2.08) * H, m2x = (x: number) => (x / 1.6) * W;
  g.fillStyle = albedo ? "#8a4c40" : "#9a9a9a"; g.fillRect(0, 0, W, H);
  // string course at 1.0 m
  g.fillStyle = albedo ? "#9c5a4a" : "#d0d0d0"; g.fillRect(0, m2y(1.03), W, m2y(0.97) - m2y(1.03));
  // the niche: a frame, a cusped head, a dark recess
  const cx = m2x(0.8), x0 = m2x(0.62), x1 = m2x(0.98), y0 = m2y(1.12), y1 = m2y(1.62);
  const path = (k: number) => {
    g.beginPath(); g.moveTo(x0 - k, y0 + k); g.lineTo(x0 - k, y1 + (x1 - x0) * 0.35);
    // three cusps across the head
    const top = y1 - k, w3 = (x1 - x0 + 2 * k) / 3;
    g.quadraticCurveTo(x0 - k, top, x0 - k + w3 * 0.5, top + w3 * 0.15);
    g.quadraticCurveTo(cx, top - w3 * 0.55, x1 + k - w3 * 0.5, top + w3 * 0.15);
    g.quadraticCurveTo(x1 + k, top, x1 + k, y1 + (x1 - x0) * 0.35);
    g.lineTo(x1 + k, y0 + k); g.closePath();
  };
  path(m2x(0.05)); g.fillStyle = albedo ? "#9e5c4a" : "#e0e0e0"; g.fill();
  path(0); g.fillStyle = albedo ? "#2a1814" : "#303030"; g.fill();
  // the sill and an unlit clay lamp on it
  g.fillStyle = albedo ? "#a8644f" : "#f0f0f0"; g.fillRect(x0 - m2x(0.06), y0, x1 - x0 + m2x(0.12), m2y(1.08) - y0);
  if (albedo) { g.fillStyle = "#7a3a28"; g.beginPath(); g.ellipse(cx, y0 - 3, m2x(0.05), m2x(0.022), 0, 0, Math.PI); g.fill(); }
};
export const nicheWallMat = () => lam("cy_nicheWall", () => ({
  map: ctex("cyNicheWall", 256, 332, (g) => nicheDraw(g, 256, 332, true)),
  normalMap: ntex("cyNicheWallN", 128, 166, (g) => { g.save(); g.scale(0.5, 0.5); nicheDraw(g, 256, 332, false); g.restore(); }, 3),
  normalScale: new THREE.Vector2(0.8, 0.8),
}), SURF.stone);

/** a block-printed quilt airing over a parapet in the sun (hangs toward +z from the edge at (x, y, z)) */
export const quiltOver = (add: AddFn, x: number, y: number, z: number, w: number, drop: number, depthBack = 0.32) => {
  const m = lam("cy_quiltAir", () => ({ side: THREE.DoubleSide, map: ctex("cyQuiltAir", 256, 256, (g) => {
    g.fillStyle = DC.quilt; g.fillRect(0, 0, 256, 256);
    g.fillStyle = DC.quiltDot;
    for (let yy = 22; yy < 236; yy += 22) for (let xx = (yy / 22) % 2 ? 10 : 21; xx < 256; xx += 22) { g.beginPath(); g.arc(xx, yy, 3, 0, TAU); g.fill(); }
    g.fillStyle = "#9a2f2a"; g.fillRect(0, 238, 256, 18); g.fillRect(0, 0, 10, 256); g.fillRect(246, 0, 10, 256);
    g.fillStyle = DC.quiltDot; g.fillRect(0, 234, 256, 3);
  }) }), SURF.cloth);
  add(clothGeo(w, drop, 2.5, 0.035, { seed: x * 5 + 1 }).translate(x, y, z + 0.02), m);
  add(new THREE.PlaneGeometry(w, depthBack).rotateX(-Math.PI / 2).translate(x, y + 0.006, z - depthBack / 2), m);
};
