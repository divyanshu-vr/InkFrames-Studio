// Gwalior Fort at dawn (shots 22-23): the Man Mandir palace front with its blue / turquoise / yellow glazed tile bands,
// round towers crowned by domed chhatris, the great Hathi Pol gate (iron-spiked doors that swing open on "freed"),
// the prison courtyard inside (barred cells, 52 kings stand there) and, outside, a paved forecourt and the ramp down
// the fort hill to the town. Palace agent. Reverent beat: no comedy props.
// Layout (metres): gate centred at x = 0 in the facade wall z -1.6..+1.6; OUTSIDE = +z (south: forecourt, ramp, town),
// INSIDE = -z (prison courtyard x -15..15, z -34..-1.6). Ground y = 0 inside and on the forecourt.
// Dawn is camera-relative and backlit (sun 35 deg right of the lens axis, 7 deg up): looking out through the gate the
// forecourt is sunlit while the courtyard sits in the wall's shadow, so the open gate frames the light.
import * as THREE from "three";
import { getInputProps } from "remotion";
import { Batch, V, lam, quad, prop } from "../build";
import { wt, wi } from "../timing";
import { person, blob } from "../cast";
import { townsfolk } from "../toon";
import * as FX from "../fxin";
import type { SetModule, SetInstance, SetCtx, SetFrame, V3 } from "./types";
import {
  U, mtx, box, ashlar, plainStone, flagstones, goldTex, archPanelTex, domeTex, rockTex, chhatri, merlons, prng, clamp01,
  Mats, band, cylU, ground, tileTex, doorTex, TileKind, hill, shrine, Pennants, flagClothTex, recess,
} from "./pal_kit";

// ---------------- gate geometry ----------------
const GW = 2.8, SPRING = 6.0, RISE = 3.4, CROWN = SPRING + RISE; // opening half-width, arch spring and crown (m)
const ZF = 1.6, ZB = -1.6;                                          // facade front (outside) and back (inside) faces
const AC = (RISE * RISE - GW * GW) / (2 * GW), AR = GW + AC;        // pointed arch: two arcs, centres +-AC, radius AR
/** height of the pointed arch intrados at x (|x| <= GW) */
const archY = (x: number) => SPRING + Math.sqrt(Math.max(0, AR * AR - (Math.abs(x) + AC) ** 2));

// ---------------- anchors ----------------
export const GATE: V3 = [0, 0, 0];
export const LIGHT: V3 = [0, 2.3, 7.5];
export const PRISON: V3 = [0, 0, -17.2];
/** walk-out path: courtyard -> gate -> forecourt -> down the ramp (ramp from z 22 / y 0 to z 72 / y -7) */
export const PATH: V3[] = [[0, 0, -22], [0, 0, -12], [0, 0, -5], [0, 0, 0], [0, 0, 6], [0, 0, 14], [0, 0, 22], [0, -1.4, 32], [0, -2.8, 42], [0, -4.2, 52], [0, -5.6, 62], [0, -7, 72]];
/** point at arc length s (m) along PATH (clamped to its ends) */
export const pathAt = (s: number): V3 => {
  let acc = 0;
  for (let i = 1; i < PATH.length; i++) {
    const a = PATH[i - 1], b = PATH[i], L = Math.hypot(b[0] - a[0], b[1] - a[1], b[2] - a[2]);
    if (s <= acc + L || i === PATH.length - 1) { const u = clamp01((s - acc) / L); return [a[0] + (b[0] - a[0]) * u, a[1] + (b[1] - a[1]) * u, a[2] + (b[2] - a[2]) * u]; }
    acc += L;
  }
  return PATH[0];
};
/** where king i (0..51) stands in the prison: 4 files x 13 ranks, 1.5 m apart, facing the gate (+z) */
export const prisonSlot = (i: number): V3 => [(-1.5 + (i % 4)) * 1.5, 0, -8.5 - Math.floor(i / 4) * 1.45];

let _w: Record<string, number> | null = null;
const W = () => {
  if (!_w) { const g = wi("Guru"); _w = { guru: wt("Guru"), freed: wt("freed", g), told: wt("Told", g), tassels: wt("tassels", g) }; }
  return _w;
};
/** gate doors 0 (shut) .. 1 (open, ~100 deg inward): a crack of light opens in the 6 f before "freed" (to 8 deg), then
 *  the doors swing wide over ~1.5 s */
export const gateOpen = (t: number) => {
  const fr = W().freed, a = clamp01((t - (fr - 0.2)) / 0.2), u = clamp01((t - fr) / 1.5);
  return 0.08 * a * a * (3 - 2 * a) + 0.92 * u * u * u * (u * (6 * u - 15) + 10);
};
/** the warm line of light in the door seam (thin vertical HDR streak, 64 x 512 px) */
const seamDraw = (p: { g: CanvasRenderingContext2D }) => {
  const g = p.g, gx = g.createLinearGradient(0, 0, 64, 0);
  gx.addColorStop(0, "rgba(255,190,110,0)"); gx.addColorStop(0.36, "rgba(255,206,130,0.55)"); gx.addColorStop(0.5, "rgba(255,248,226,1)");
  gx.addColorStop(0.64, "rgba(255,206,130,0.55)"); gx.addColorStop(1, "rgba(255,190,110,0)");
  g.fillStyle = gx; g.fillRect(0, 0, 64, 512);
  g.globalCompositeOperation = "destination-in";
  const gy = g.createLinearGradient(0, 0, 0, 512); gy.addColorStop(0, "rgba(0,0,0,0.25)"); gy.addColorStop(0.12, "rgba(0,0,0,1)"); gy.addColorStop(1, "rgba(0,0,0,1)");
  g.fillStyle = gy; g.fillRect(0, 0, 64, 512);
  g.globalCompositeOperation = "source-over";
};

// ---------------- views ----------------
const VIEWS: Record<string, { pos: V3; look: V3; fov?: number; roll?: number }> = {
  default: { pos: [-26, 5.5, 42], look: [2, 11, 0], fov: 46 },
  fort_wide: { pos: [-26, 5.5, 42], look: [2, 11, 0], fov: 46 },
  gate_front: { pos: [-7, 1.7, 21.5], look: [0, 10.5, 0], fov: 58 },
  freed: { pos: [1.4, 2.2, -17], look: [0, 4.8, -1.6], fov: 50 },
  // one continuous push 1660-1769 (shots 22 + 23): aimed low so the front king's face stays at 46-47 % (chin <= 58 %)
  kings_ms: { pos: [1.6, 1.75, -4.8], look: [0, 0.8, -14], fov: 40 },
  gate_out: { pos: [-4.2, 2.8, -29], look: [0, 2.2, 2], fov: 46 },
  // shot 23 walk-out: the front kings holding their tassels under the cloak train, then the crane back to the procession
  // filing into the light at the gate (faces, hands and the cloak all above the caption band)
  tassels_ms: { pos: [-4.4, 3.1, -5.6], look: [0.0, 0.85, -2.4], fov: 40 },
  walkout: { pos: [-8.5, 4.2, -10.0], look: [0.2, 0.15, -3.2], fov: 38 },
};
const MARKS: Record<string, V3> = { gate: GATE, prison: PRISON, light: LIGHT };
PATH.forEach((p, i) => { MARKS["path" + i] = p; });

// ---------------- build ----------------
const build = (ctx: SetCtx): SetInstance => {
  const root = new THREE.Group(), b = new Batch(), r = prng(1619);
  const WALL = "#e2b48c";
  const M: Mats = {
    stone: lam("gw_stone", () => ({ map: ashlar("gwHD", ["#e6b892", "#ddae88", "#ecc19c", "#d6a682", "#e2b58f"], "#b88866") })),
    trim: lam("gw_trim", () => ({ map: plainStone("gwbuff", "#efd2ad") })),
    dome: lam("gw_dome", () => ({ map: domeTex("#ecc9a2") })),
    gold: lam("gw_gold", () => ({ map: goldTex() })),
  };
  const inner = lam("gw_inner", () => ({ map: ashlar("gwInHD", ["#cfa27e", "#c69a77", "#d7ab87", "#be926f"], "#9c7458") }));
  const tile = (k: TileKind, wall = WALL) => lam("gw_t" + k + wall, () => ({ map: tileTex(k, wall) }));
  const pave = lam("gw_pave", () => ({ map: flagstones("gw", ["#e8c9a2", "#dfbe96", "#eed3ae", "#d8b68c"], "#b08a64") }));
  const paveIn = lam("gw_paveIn", () => ({ map: flagstones("gwIn", ["#d9b996", "#cfae8a", "#e0c29f", "#c8a683"], "#9a7a5c") }));
  const dark = lam("gw_cell", () => ({ color: "#5e4a52" }));
  const iron = lam("gw_iron", () => ({ color: "#4b5468" }));
  const rock = lam("gw_rock", () => ({ map: rockTex("gwcliff", "#c9a07a") }));

  // ===== facade centre section with the pointed-arch passage (extruded through the wall) =====
  const SEC = 10, FH = 16;
  const sh = new THREE.Shape();
  sh.moveTo(-SEC, 0); sh.lineTo(-GW, 0); sh.lineTo(-GW, SPRING);
  for (let i = 0; i <= 24; i++) { const x = -GW + (i / 24) * 2 * GW; sh.lineTo(x, archY(x)); }
  sh.lineTo(GW, 0); sh.lineTo(SEC, 0); sh.lineTo(SEC, FH); sh.lineTo(-SEC, FH); sh.closePath();
  const ex = new THREE.ExtrudeGeometry(sh, { depth: ZF - ZB, bevelEnabled: false, curveSegments: 4 }).translate(0, 0, ZB);
  { const uv = ex.attributes.uv as THREE.BufferAttribute; for (let i = 0; i < uv.count; i++) uv.setXY(i, uv.getX(i) / 4, uv.getY(i) / 4); }
  b.add(ex, M.stone);
  for (const s of [-1, 1]) box(b, M.stone, s * SEC, s * 34, 0, FH, ZB, ZF, 4);
  // passage floor
  ground(b, pave, -GW, GW, ZB, ZF, 0, 8);

  // ===== facade bands (front, split around the gate frame |x| < 4.3 up to y 10.9) =====
  const FRAME = 3.9, FRAME_TOP = 10.9;
  const bandRun = (front: THREE.Material, y0: number, y1: number, d: number, z: number, faceOut: boolean, gap: boolean, uLen = 4) => {
    const yaw = faceOut ? 0 : Math.PI;
    const runs: [number, number][] = gap ? [[-34, -FRAME], [FRAME, 34]] : [[-34, 34]];
    for (const [a, c] of runs) band(b, front, M.trim, c - a, y0, y1, d, mtx((a + c) / 2, 0, z, yaw), uLen, faceOut ? a / uLen : -c / uLen);
  };
  box(b, M.trim, -34, 34, 0, 0.55, ZF, ZF + 0.25);                       // plinth moulding (gate gap below)
  bandRun(tile("lotus"), 3.4, 4.3, 0.08, ZF, true, true);
  bandRun(tile("arcade"), 4.5, 8.2, 0.05, ZF, true, true, 4);
  bandRun(tile("duck"), 8.4, 9.2, 0.08, ZF, true, true);
  bandRun(tile("zigzag"), 9.35, 10.15, 0.08, ZF, true, true);
  bandRun(tile("lozenge"), 13.3, 14.1, 0.08, ZF, true, false);
  bandRun(tile("banana"), 11.0, 12.9, 0.04, ZF, true, false, 3.2);
  box(b, M.trim, -34.3, 34.3, 15.4, 16.0, ZB - 0.2, ZF + 0.35);                 // crowning cornice
  merlons(b, M.trim, -34, ZF + 0.12, 34, ZF + 0.12, FH, 0.75, 0.9, 0.32);
  merlons(b, M.trim, 34, ZB - 0.05, -34, ZB - 0.05, FH, 0.75, 0.9, 0.32);
  // gate frame (alfiz) of turquoise tiles around the arch + spandrel roundels
  const border = tile("border");
  for (const s of [-1, 1]) band(b, border, M.trim, FRAME_TOP, s * FRAME - 0.35, s * FRAME + 0.35, 0.1, mtx(0, FRAME_TOP / 2, ZF).multiply(new THREE.Matrix4().makeRotationZ(-Math.PI / 2)), 2);
  band(b, border, M.trim, 2 * FRAME + 0.7, FRAME_TOP - 0.7, FRAME_TOP, 0.1, mtx(0, 0, ZF), 2);
  for (const s of [-1, 1]) {
    b.add(new THREE.CylinderGeometry(0.5, 0.5, 0.12, 24).rotateX(Math.PI / 2), tile("lotus"), mtx(s * 3.0, 9.2, ZF + 0.06));
    b.add(new THREE.CylinderGeometry(0.6, 0.6, 0.08, 24).rotateX(Math.PI / 2), M.trim, mtx(s * 3.0, 9.2, ZF + 0.02));
  }
  // inner face (prison side): simpler bands
  bandRun(tile("lotus", "#cfa27e"), 3.4, 4.2, 0.06, ZB, false, true);
  bandRun(tile("arcade", "#cfa27e"), 4.4, 8.0, 0.03, ZB, false, true, 4);
  bandRun(tile("duck", "#cfa27e"), 10.2, 11.0, 0.06, ZB, false, false);

  // ===== towers (gate towers and four more along the front) with domed chhatris =====
  const tower = (x: number, z: number, R: number, H: number) => {
    b.add(cylU(R, H, 40, 4, H / 4), M.stone, mtx(x, 0, z));
    b.add(cylU(R + 0.25, 0.6, 40, 4, 1), M.trim, mtx(x, 0, z));
    for (const [k, y0, y1] of [["lotus", 3.4, 4.3], ["arcade", 4.5, 8.2], ["duck", 8.4, 9.2], ["zigzag", 9.35, 10.15], ["banana", 11.0, 12.9], ["lozenge", 13.3, 14.1], ["duck", 15.6, 16.4]] as const)
      b.add(cylU(R + 0.07, y1 - y0, 40, k === "banana" ? 3.2 : 4, 1), tile(k), mtx(x, y0, z));
    b.add(new THREE.CylinderGeometry(R + 0.45, R + 0.3, 0.35, 40).translate(0, 0.175, 0), M.trim, mtx(x, H - 0.35, z));
    for (let k = 0; k < 18; k++) {
      const a = (k / 18) * Math.PI * 2, a2 = ((k + 1) / 18) * Math.PI * 2, R2 = R + 0.2;
      merlons(b, M.trim, x + Math.cos(a) * R2, z + Math.sin(a) * R2, x + Math.cos(a2) * R2, z + Math.sin(a2) * R2, H, 0.7, 1.2, 0.3);
    }
    chhatri(b, M, x, H, z, R * 1.35, false, 8, 0.42);
  };
  tower(-8.0, 2.6, 3.6, 19.5); tower(8.0, 2.6, 3.6, 19.5);
  tower(-20, 2.2, 3.3, 19); tower(20, 2.2, 3.3, 19);
  tower(-32, 2.0, 3.2, 18.5); tower(32, 2.0, 3.2, 18.5);
  for (const x of [-13.4, 13.4, -26, 26]) chhatri(b, M, x, FH, -0.2, 2.4, false, 4);

  // ===== gate doors (two leaves hinged at the jambs near the inner face; open inward) =====
  const doorMat = lam("gw_door", () => ({ map: doorTex() }));
  const leafShape = (s: number) => { // s = -1 left leaf (hinge at x -GW), +1 right leaf; local x from the hinge toward the centre
    const p = new THREE.Shape();
    p.moveTo(0, 0); p.lineTo(-s * GW, 0); // local x runs from the hinge (0) to the centre line (-s*GW)
    const pts: [number, number][] = [];
    for (let i = 0; i <= 16; i++) { const q = i / 16, lx = GW * (1 - q); pts.push([-s * lx, archY(GW * q) - 0.02]); } // centre crown -> hinge spring
    // trace from the centre top back to the hinge top
    for (let i = 0; i <= 16; i++) { const [lx, ly] = pts[i]; p.lineTo(lx, ly); }
    p.closePath();
    return p;
  };
  const leaves: THREE.Group[] = [];
  for (const s of [-1, 1]) {
    const g = new THREE.Group(); g.position.set(s * GW, 0, -1.1);
    const geo = new THREE.ExtrudeGeometry(leafShape(s), { depth: 0.32, bevelEnabled: false, curveSegments: 4 }).translate(0, 0, -0.32);
    { const uv = geo.attributes.uv as THREE.BufferAttribute; for (let i = 0; i < uv.count; i++) uv.setXY(i, Math.abs(uv.getX(i)) / GW, uv.getY(i) / CROWN); }
    const db = new Batch();
    db.add(geo, doorMat);
    for (let row = 0; row < 6; row++) for (let c = 0; c < 4; c++) { // iron elephant spikes on the outer face
      const lx = -s * (0.35 + c * 0.68), y = 1.3 + row * 0.95;
      if (y > archY(Math.abs(s * GW + lx)) - 0.4) continue;
      db.add(new THREE.ConeGeometry(0.07, 0.3, 8).rotateX(Math.PI / 2).translate(0, 0, 0.15), iron, mtx(lx, y, 0.0));
    }
    db.build(g);
    root.add(g); leaves.push(g);
  }

  // ===== prison courtyard =====
  const CX = 15, CZ0 = -34, CH = 11.5;
  ground(b, paveIn, -CX, CX, CZ0, ZB, 0, 8);
  const cellWall = (len: number, m: THREE.Matrix4, n: number) => {
    // wall along local x (length len), inner face at local z = 0 facing +z, body to -2.4; n barred cells below
    const bay = len / n, ow = 2.0, bk = bay.toFixed(2);
    const panel = lam("gw_cellArch" + bk, () => ({ map: archPanelTex("gwcell" + bk, bay, 3.6, ow, 2.0, 3.0, "#cfa27e", "#e6c7a2", 96), alphaTest: 0.5, side: THREE.DoubleSide }));
    box(b, inner, -len / 2, len / 2, 3.6, CH, -2.4, 0, 4, m);
    box(b, inner, -len / 2, len / 2, 0, 3.6, -2.4, -1.4, 4, m);
    for (let k = 0; k < n; k++) {
      const c = -len / 2 + (k + 0.5) * bay;
      b.add(quad(V(c - bay / 2, 0, 0.01), V(c + bay / 2, 0, 0.01), V(c + bay / 2, 3.6, 0.01), V(c - bay / 2, 3.6, 0.01)), panel, m);
      recess(b, dark, c - ow / 2 - 0.05, c + ow / 2 + 0.05, 0, 3.1, -1.4, 0, m);                 // cell (inside faces only)
      if (k < n - 1) box(b, inner, c + ow / 2 + 0.05, c + bay - ow / 2 - 0.05, 0, 3.6, -1.4, 0, 4, m); // piers
      for (let j = 0; j < 6; j++) b.add(new THREE.CylinderGeometry(0.03, 0.03, 2.75, 6).translate(0, 1.375, 0), iron, m.clone().multiply(mtx(c - 0.75 + j * 0.3, 0, 0.12)));
      for (const y of [1.25, 2.55]) box(b, iron, c - 0.85, c + 0.85, y, y + 0.06, 0.08, 0.16, 0, m);
    }
    band(b, tile("lotus", "#cfa27e"), M.trim, len, 3.7, 4.4, 0.06, m);
    band(b, tile("arcade", "#cfa27e"), M.trim, len, 4.6, 8.2, 0.03, m, 4);
    band(b, tile("duck", "#cfa27e"), M.trim, len, 8.5, 9.2, 0.06, m);
    box(b, M.trim, -len / 2, len / 2, CH - 0.4, CH, -2.5, 0.3, 0, m);
    merlons(b, M.trim, -len / 2, 0.1, len / 2, 0.1, CH, 0.6, 0.85, 0.28, m);
  };
  cellWall(ZB - CZ0, mtx(-CX, 0, (CZ0 + ZB) / 2, Math.PI / 2), 10);
  cellWall(ZB - CZ0, mtx(CX, 0, (CZ0 + ZB) / 2, -Math.PI / 2), 10);
  cellWall(2 * CX + 4.8, mtx(0, 0, CZ0, 0), 9);
  // inner palace towers rising behind the north wall (seen above it from the courtyard)
  for (const x of [-9, 9]) {
    b.add(cylU(2.8, 17, 32, 4, 17 / 4), inner, mtx(x, 0, -41));
    b.add(cylU(2.87, 0.8, 32, 4, 1), tile("duck", "#cfa27e"), mtx(x, 12.2, -41));
    chhatri(b, M, x, 17, -41, 3.6, false, 8, 0.45);
  }
  box(b, inner, -16, 16, 0, 13.5, -48, -36.4, 4);
  merlons(b, M.trim, -16, -36.3, 16, -36.3, 13.5, 0.7, 0.9, 0.3);
  prop(b, ctx.kit, "tree_oak", -11.2, 0, -29.5, 8.5, 1.2);

  // ===== forecourt, parapet, ramp, hillside =====
  ground(b, pave, -40, 40, ZF, 22, 0, 8);
  for (const s of [-1, 1]) {
    box(b, M.stone, s * 4.2, s * 40, 0, 1.1, 21.6, 22.3, 4);
    merlons(b, M.trim, s * 4.4, 21.95, s * 39.8, 21.95, 1.1, 0.45, 0.7, 0.25);
    box(b, M.stone, s * 34, s * 40, 0, 1.1, ZF, 22.3, 4);
  }
  const RAMP_W = 4.0, RZ0 = 22, RZ1 = 72, RY1 = -7;
  const rampY = (z: number) => RY1 * clamp01((z - RZ0) / (RZ1 - RZ0));
  b.add(quad(V(-RAMP_W, 0, RZ0), V(-RAMP_W, RY1, RZ1), V(RAMP_W, RY1, RZ1), V(RAMP_W, 0, RZ0), (RZ1 - RZ0) / 8, (2 * RAMP_W) / 8), pave);
  for (const s of [-1, 1]) for (let z = RZ0; z < RZ1; z += 5) {
    const y0 = rampY(z), y1 = rampY(z + 5);
    // parapet segments (sloped by stepping) + embankment wall below the ramp edge
    box(b, M.stone, s * RAMP_W, s * (RAMP_W + 0.6), Math.min(y0, y1) - 0.2, Math.max(y0, y1) + 1.0, z, z + 5, 4);
    box(b, M.stone, s * (RAMP_W + 0.1), s * (RAMP_W + 0.7), -32, Math.min(y0, y1) - 0.2, z, z + 5, 4);
  }
  // hillside: steep rock slopes from the forecourt edge down to the town plain (y -32)
  const TOWN_Y = -32, fb = new Batch();
  for (const s of [-1, 1]) {
    fb.add(quad(V(s < 0 ? -140 : RAMP_W + 0.7, TOWN_Y, 78), V(s < 0 ? -(RAMP_W + 0.7) : 140, TOWN_Y, 78), V(s < 0 ? -(RAMP_W + 0.7) : 140, 0, 22.3), V(s < 0 ? -140 : RAMP_W + 0.7, 0, 22.3), 12, 6), rock);
    fb.add(quad(V(s * 40, TOWN_Y, s > 0 ? 78 : -60), V(s * 40, TOWN_Y, s > 0 ? -60 : 78), V(s * 40, 0, s > 0 ? -60 : 78), V(s * 40, 0, s > 0 ? 78 : -60), 12, 3), rock);
  }
  // the town below + hills (no shadows: a 7 deg sun turns them into kilometre-long shadows)
  const fields = lam("gw_plain", () => ({ color: "#b9b27a" }));
  fb.add(quad(V(-700, TOWN_Y, 800), V(700, TOWN_Y, 800), V(700, TOWN_Y, 60), V(-700, TOWN_Y, 60), 1, 1), fields);
  const houseCols = ["#f1e6d2", "#e9d3b0", "#e7c3a0", "#f0dcc4", "#d9b28c", "#eac7c0"];
  for (let i = 0; i < 160; i++) {
    const cxz = [[-60, 150], [70, 170], [0, 260], [-160, 230], [150, 260]][i % 5];
    const x = cxz[0] + U(r, -55, 55), z = cxz[1] + U(r, -45, 45), w = U(r, 5, 10), d = U(r, 5, 10), h = U(r, 4, 9);
    const col = houseCols[i % houseCols.length];
    box(fb, lam("gw_house" + col, () => ({ color: col })), x - w / 2, x + w / 2, TOWN_Y, TOWN_Y + h, z - d / 2, z + d / 2);
    box(fb, lam("gw_houseTop", () => ({ color: "#d8c4a4" })), x - w / 2 - 0.2, x + w / 2 + 0.2, TOWN_Y + h, TOWN_Y + h + 0.5, z - d / 2 - 0.2, z + d / 2 + 0.2);
    if (i % 9 === 0) prop(fb, ctx.kit, "tree_fat", x + w, TOWN_Y, z, U(r, 7, 11), r() * 6);
  }
  const VM: Mats = { stone: lam("gw_vstone", () => ({ color: "#ead2b0" })), trim: lam("gw_vtrim", () => ({ color: "#f4e6cc" })), dome: lam("gw_vspire", () => ({ color: "#efc79a" })), gold: M.gold };
  for (const [x, z] of [[-40, 190], [90, 230], [-120, 280]] as const) shrine(fb, VM, x, TOWN_Y, z, 2.2);
  const hm = ["#b8b480", "#a9a874", "#c4b98a"].map((c, i) => lam("gw_hill" + i, () => ({ color: c })));
  ([[-300, 420, 220, 70, 120], [60, 520, 300, 110, 140], [380, 400, 220, 80, 120], [-520, 300, 200, 60, 140], [560, 260, 200, 60, 140]] as const)
    .forEach(([x, z, sx, sy, sz], i) => hill(fb, hm[i % 3], x, TOWN_Y - 1, z, sx, sy, sz));
  for (let i = 0; i < 40; i++) { const s = i % 2 ? 1 : -1; prop(fb, ctx.kit, i % 3 ? "tree_oak" : "tree_fat", s * U(r, 10, 60), TOWN_Y + 2, U(r, 70, 120), U(r, 8, 12), r() * 6); }
  for (let i = 0; i < 10; i++) { const s = i % 2 ? 1 : -1; prop(b, ctx.kit, "tree_fat", s * U(r, 42, 60), 0, U(r, -40, 15), U(r, 7, 10), r() * 6); }
  b.build(root);
  fb.build(root, false);

  // saffron pennants on the gate towers
  const pen = new Pennants(), pb = new Batch(), pole = lam("gw_pole", () => ({ color: "#6e4b33" }));
  for (const s of [-1, 1]) {
    const x = s * 8.0 + s * 3.1, y = 19.5, z = 2.6 + 0.9;
    pb.add(new THREE.CylinderGeometry(0.05, 0.07, 4.6, 8).translate(0, 2.3, 0), pole, mtx(x, y, z));
    pen.add(x, y + 3.9, z, Math.PI * 0.5 + 0.3 * s, 2.4, 1.2, s * 1.7, true);
  }
  pb.build(root);
  pen.build(root, lam("gw_pen", () => ({ map: flagClothTex("#f28a1e"), side: THREE.DoubleSide })));

  const props = getInputProps() as { cast?: boolean };
  return {
    root,
    update: (fr: SetFrame) => {
      const t = fr.t, k = gateOpen(t), ang = (k * 100 * Math.PI) / 180;
      leaves[0].rotation.y = ang; leaves[1].rotation.y = -ang;
      pen.update(t);
      // the seam of the shut doors glows from just before the cut inside (light leaking in), brightening and widening as
      // the crack opens, then hands over to the real opening (it sits 3 cm inside the leaves: the outside never sees it)
      const tf = W().freed;
      if (t >= tf - 0.4 && k < 0.3) {
        const lit = clamp01((t - (tf - 0.4)) / 0.15), open = clamp01(k / 0.08), gone = clamp01((k - 0.12) / 0.18);
        const H = CROWN - 0.05, wl = 0.07 + 0.22 * open;
        fr.out.fx.push({ key: "gwSeam", cw: 64, ch: 512, draw: seamDraw, x: 0, y: H / 2, z: -1.45, w: wl, h: H, mode: "add", gain: (0.9 + 2.1 * open) * lit * (1 - gone), yawOnly: true });
        fr.out.glows.push({ p: [0, 2.2, -2.2], col: [0.9 * lit * (1 - gone), 0.62 * lit * (1 - gone), 0.32 * lit * (1 - gone)], r: 6 });
      }
      // dawn light pouring through the opening gate (the walls in front cut the fan)
      if (k > 0.01) {
        FX.godRays(fr.out, LIGHT, 16, t, { gain: 1.7 * k, n: 24, col: "#ffe2b0", seed: 1 });
        FX.aura(fr.out, [LIGHT[0], LIGHT[1] + 0.4, LIGHT[2]], 7, t, { gain: 1.5 * k, rays: 0, col: "#ffe6bc" });
        fr.out.glows.push({ p: [LIGHT[0], LIGHT[1], LIGHT[2] - 4], col: [1.5 * k, 1.1 * k, 0.65 * k], r: 14 }); // warms the kings near the gate
      }
      if (props.cast) previewCast(fr);
    },
  };
};

// ---------------- preview-only stand-ins (DiwaliPreview props {"cast": true}) ----------------
const previewCast = (fr: SetFrame) => {
  const { info, out } = fr, front = { side: false, mirror: false };
  for (let i = 0; i < 52; i++) {
    const p = prisonSlot(i);
    out.places.push(person(info, { i, o: { ...townsfolk(i % 6), hat: "tophat" }, okey: "k" + (i % 6) }, p[0], p[1], p[2], front, { mode: "stand", expr: "neutral", blink: 0 }, {}, 1));
    blob(out, p[0], p[1], p[2], 1);
  }
};

export const SET: SetModule = { name: "gwalior", build, VIEWS, MARKS, KENNEY: [] };
