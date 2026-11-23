// COURTYARD KIT (owner SETS-COURTYARD): materials and builders for Birbal's courtyard (sets/courtyard.ts): Akbar-period
// red sandstone (post-and-lintel pillars, stacked brackets, sloping eaves, a small domed kiosk), the bamboo rig (canes
// with nodes, rope lashings, the sooty pot in its knotted sling), the three-stone hearth, the woodpile, the charpai,
// the far palace ridge, the peacock card, and the "today" re-dress (raw brick, bare concrete, bamboo scaffolding, a
// green net, cement bags, a chai stove, the WORK IN PROGRESS board, the white face on the builders' pot).
// PHASE A = BLOCKING: forms, scale and silhouettes; fine dressing and texture detail come in phase B.
// Everything world-lit goes through lam() (two-tone); self-lit things are unlit on the NOINK layer.
import * as THREE from "three";
import { V, lam, SURF, surfMat, latheProfile } from "../build";
import { ctex, slabsHD } from "../paint";
import { NOINK } from "../ink";
import { masonryTex, reliefMat, rbox } from "./setsa_kit";
import type { AddFn } from "./setsa_kit";
import { logGeo, fbm } from "./organic";
import { taperTube } from "./nature";
import type { V3 } from "./types";

const TAU = Math.PI * 2;
const UP = new THREE.Vector3(0, 1, 0), ZP = new THREE.Vector3(0, 0, 1);
type G = CanvasRenderingContext2D;

// =====================================================================================================================
// palette (VISUAL_REFS §2a, §3, §5: the stone stays light and rosy, never brown)
// =====================================================================================================================
export const C = {
  stone: ["#d48f74", "#cf866a", "#da997e", "#c97e64", "#d28a70"], mortar: "#a8695a", trim: "#dc9c82", deep: "#8a4c40",
  pave: ["#c9a691", "#c19e89", "#cfad98", "#bb9883"], joint: "#9a7262",
  bamboo: "#d9bb72", node: "#9c7a3f", rope: "#b08a55", knot: "#6e5232",
  soot: "#1d1a1c", neck: "#b5553f", lid: "#8c4630", chalk: "#e9dfd0",
  bark: "#7a5a3c", grain: "#cfae7c", stick: "#ab8d49", ash: "#b9b2a8", hearth: "#8a8580",
  teak: "#5e3b26", cot: "#b98f5a", weave: "#e3d3b0", quilt: "#6f7f9c", quilt2: "#e2d6bc", indigo: "#3f5f8a",
  ridge: "#d39c8c", ridgeDeep: "#8f5e56", dome: "#d6b4a2", neem: ["#a3ad58", "#84914a", "#6d7b3c"],
  brick: "#b5553f", brickMortar: "#c9b8a4", cement: "#a9a39a", cementDark: "#8b867e", dust: "#a89e92", net: "#2e8b57",
  bag: "#b8ae9c", steel: "#b9bcc0", board: "#f4f1ea", boardRed: "#d8342b",
};

// =====================================================================================================================
// materials
// =====================================================================================================================
/** coursed red sandstone ashlar with a relief map; use uv tile 2.4 m (courses of about 0.28 m) */
export const stoneMat = () => reliefMat("cyStone", masonryTex("cySand", { S: 1024, course: [100, 128], block: [190, 330], joint: 5, irregular: 0.03,
  cols: C.stone, mortar: C.mortar, facets: 1, relief: 3, specks: 4, dirt: 8 }), 0.7);
/** dressed plain stone: bases, capitals, brackets, eaves, copings */
export const trimMat = () => lam("cyTrim", () => ({ color: C.trim }), SURF.stone);
/** the verandah's inner wall, a tone deeper */
export const deepMat = () => lam("cyDeep", () => ({ color: C.deep }), SURF.stone);
/** pinkish-buff paving slabs (0.75 m slabs at uv tile 3 m) */
export const paveMat = () => surfMat("cyPave", slabsHD("cyPave", C.pave, C.joint, { n: 4 }), SURF.stone);
export const flat = (key: string, color: string, surf: Parameters<typeof lam>[2] = SURF.paint) => lam("cy_" + key, () => ({ color }), surf);
export const bambooMats = () => ({ cane: flat("bamboo", C.bamboo, SURF.wood), node: flat("bambooNode", C.node, SURF.wood) });
export const ropeMat = () => flat("rope", C.rope, SURF.cloth);

// =====================================================================================================================
// rods, bamboo, rope
// =====================================================================================================================
/** a tapered rod from a (radius r0) to b (radius r1), built in place (batchable) */
export const rodGeo = (a: V3, b: V3, r0: number, r1 = r0, seg = 10) => {
  const A = V(...a), B = V(...b), len = Math.max(1e-4, A.distanceTo(B));
  const g = new THREE.CylinderGeometry(r1, r0, len, seg, 1);
  g.applyMatrix4(new THREE.Matrix4().compose(A.clone().add(B).multiplyScalar(0.5), new THREE.Quaternion().setFromUnitVectors(UP, B.clone().sub(A).normalize()), V(1, 1, 1)));
  return g;
};
/** a bamboo cane from a to b: a slim tapering culm with a node ring about every `node` metres */
export const bamboo = (add: AddFn, a: V3, b: V3, r0: number, r1 = r0 * 0.8, node = 0.36) => {
  const M = bambooMats();
  add(rodGeo(a, b, r0, r1, 10), M.cane);
  const A = V(...a), B = V(...b), L = A.distanceTo(B), d = B.clone().sub(A).normalize(), q = new THREE.Quaternion().setFromUnitVectors(UP, d);
  for (let s = node * 0.55; s < L - 0.06; s += node) {
    const r = r0 + (r1 - r0) * (s / L) + 0.005;
    add(new THREE.CylinderGeometry(r, r, 0.02, 10).applyMatrix4(new THREE.Matrix4().compose(A.clone().addScaledVector(d, s), q, V(1, 1, 1))), M.node);
  }
};
/** rope turns round a joint: `turns` rings of radius r round `axis` at p */
export const lashing = (add: AddFn, p: V3, axis: V3, r: number, turns = 5, pitch = 0.024, mat: THREE.Material = ropeMat()) => {
  const ax = V(...axis).normalize(), q = new THREE.Quaternion().setFromUnitVectors(ZP, ax);
  for (let i = 0; i < turns; i++) {
    const g = new THREE.TorusGeometry(r, 0.011, 6, 14);
    g.applyMatrix4(new THREE.Matrix4().compose(V(...p).addScaledVector(ax, (i - (turns - 1) / 2) * pitch), q, V(1, 1, 1)));
    add(g, mat);
  }
};

// =====================================================================================================================
// sandstone architecture (Fatehpur Sikri vocabulary: square pillars, stacked brackets, sloping chhajja, low kiosk dome)
// =====================================================================================================================
export type StoneMats = { stone: THREE.Material; trim: THREE.Material };
/** a square pillar standing on y0, height h, shaft w wide: base blocks, shaft, a band, necking and abacus */
export const pillar = (add: AddFn, M: StoneMats, x: number, y0: number, z: number, h: number, w = 0.26) => {
  const sq = (k: number, a: number, b: number, mat: THREE.Material, r = 0.025, tile = 0) =>
    rbox(add, mat, x - w * k, x + w * k, y0 + a, y0 + b, z - w * k, z + w * k, r, tile ? { tile } : {});
  sq(0.74, 0, 0.2, M.trim, 0.03); sq(0.62, 0.2, 0.3, M.trim);
  sq(0.5, 0.3, h - 0.2, M.stone, 0.03, 2.4);
  sq(0.58, h * 0.6, h * 0.6 + 0.07, M.trim, 0.02);
  sq(0.66, h - 0.2, h - 0.08, M.trim); sq(0.82, h - 0.08, h, M.trim, 0.02);
};
/** stacked corbel brackets on a pillar head at (x, y, z): n steps reaching `reach` m forward (+z) and to both sides */
export const brackets = (add: AddFn, M: StoneMats, x: number, y: number, z: number, n = 3, reach = 0.5, rise = 0.1, w = 0.2, sides = true) => {
  for (let k = 0; k < n; k++) {
    const d = 0.14 + ((k + 1) / n) * reach, y0 = y + k * rise, y1 = y0 + rise;
    rbox(add, M.trim, x - w / 2, x + w / 2, y0, y1, z - 0.13, z + d, 0.035, { seg: 2 });
    if (sides) rbox(add, M.trim, x - d * 0.8, x + d * 0.8, y0, y1, z - w / 2, z + w / 2, 0.035, { seg: 2 });
  }
};
/** a sloping eave slab (chhajja) along x from x0 to x1: back edge at (zb, yb), lip at (zl, yl), th thick */
export const chhajja = (add: AddFn, mat: THREE.Material, x0: number, x1: number, zb: number, yb: number, zl: number, yl: number, th = 0.07) => {
  const D = Math.hypot(zl - zb, yl - yb), g = new THREE.BoxGeometry(x1 - x0, th, D);
  g.rotateX(Math.atan2(yb - yl, zl - zb)); g.translate((x0 + x1) / 2, (yb + yl) / 2, (zb + zl) / 2);
  add(g, mat);
};
/** a small domed kiosk (chhatri) on y: four slim square posts, a deep eave, a drum and a LOW dome (plaster, not marble) */
export const kiosk = (add: AddFn, M: StoneMats, dome: THREE.Material, x: number, y: number, z: number, s = 1.1) => {
  rbox(add, M.trim, x - s * 0.52, x + s * 0.52, y, y + 0.1 * s, z - s * 0.52, z + s * 0.52, 0.02);
  const ph = 0.82 * s, pr = 0.4 * s;
  for (const [sx, sz] of [[-1, -1], [1, -1], [1, 1], [-1, 1]]) {
    rbox(add, M.stone, x + sx * pr - 0.05 * s, x + sx * pr + 0.05 * s, y + 0.1 * s, y + 0.1 * s + ph, z + sz * pr - 0.05 * s, z + sz * pr + 0.05 * s, 0.012);
    rbox(add, M.trim, x + sx * pr - 0.085 * s, x + sx * pr + 0.085 * s, y + 0.1 * s + ph - 0.07 * s, y + 0.1 * s + ph, z + sz * pr - 0.085 * s, z + sz * pr + 0.085 * s, 0.012);
  }
  const ey = y + 0.1 * s + ph;
  rbox(add, M.trim, x - 0.5 * s, x + 0.5 * s, ey, ey + 0.08 * s, z - 0.5 * s, z + 0.5 * s, 0.02);
  for (const sg of [-1, 1]) { // the deep eave on the two sides the lens sees, and front / back
    chhajja(add, M.trim, x - 0.74 * s, x + 0.74 * s, z + sg * 0.42 * s, ey + 0.1 * s, z + sg * 0.76 * s, ey - 0.02 * s, 0.045 * s);
  }
  rbox(add, M.trim, x - 0.76 * s, x - 0.42 * s, ey + 0.02 * s, ey + 0.085 * s, z - 0.74 * s, z + 0.74 * s, 0.015);
  rbox(add, M.trim, x + 0.42 * s, x + 0.76 * s, ey + 0.02 * s, ey + 0.085 * s, z - 0.74 * s, z + 0.74 * s, 0.015);
  rbox(add, M.stone, x - 0.44 * s, x + 0.44 * s, ey + 0.08 * s, ey + 0.2 * s, z - 0.44 * s, z + 0.44 * s, 0.02);
  const prof: [number, number][] = [];
  for (let i = 0; i <= 10; i++) { const a = (i / 10) * Math.PI / 2; prof.push([0.42 * s * Math.cos(a), 0.34 * s * Math.sin(a)]); }
  add(latheProfile(prof, 24).translate(x, ey + 0.2 * s, z), dome);
  add(latheProfile([[0.05 * s, 0], [0.07 * s, 0.05 * s], [0.03 * s, 0.1 * s], [0.045 * s, 0.15 * s], [0, 0.24 * s]], 10).translate(x, ey + 0.53 * s, z), M.trim);
};

// =====================================================================================================================
// the rig: the sooty pot in its knotted rope sling
// =====================================================================================================================
/** the pot (belly d across, centred on the origin of the returned group): a soot-black round belly, a short
 *  terracotta neck with a rolled lip and a chalk ring of dried overflow, a shallow lid; round it the sling: a neck
 *  ring, cords knotted down the belly to a foot ring, and three hangers that meet `hang` m above the centre */
export const potInSling = (d: number, hang: number) => {
  const grp = new THREE.Group(), net = new THREE.Group(), R = d / 2, ry = 0.92;
  grp.add(net);
  const soot = lam("cy_potSoot", () => ({ color: C.soot }), { rough: 1, spec: 0.01, env: 0.12 }), neck = flat("potNeck", C.neck, SURF.plaster), lid = flat("potLid", C.lid, SURF.plaster);
  const chalk = flat("potChalk", C.chalk, SURF.plaster), rope = flat("slingRope", "#c6a36a", SURF.cloth), cord = flat("slingCord2", "#c09a62", SURF.cloth), knot = flat("knot", C.knot, SURF.cloth);
  const belly: [number, number][] = [[0, -R * ry]];
  const SH = 1.08; // the shoulder angle (rad) where the neck starts
  for (let i = 1; i <= 26; i++) { const a = -Math.PI / 2 + (i / 26) * (Math.PI / 2 + SH); belly.push([R * Math.cos(a), R * ry * Math.sin(a)]); }
  const ys = R * ry * Math.sin(SH), rs = R * Math.cos(SH);
  const mk = (g: THREE.BufferGeometry, m: THREE.Material, to: THREE.Object3D = grp) => { const o = new THREE.Mesh(g, m); o.castShadow = true; o.receiveShadow = true; to.add(o); return o; };
  mk(latheProfile(belly, 48), soot);
  mk(latheProfile([[rs, ys - 0.004], [rs * 0.98, ys + 0.05], [rs * 1.04, ys + 0.085], [rs * 1.26, ys + 0.115], [rs * 1.3, ys + 0.135], [rs * 1.2, ys + 0.15], [rs * 1.05, ys + 0.14]], 40), neck);
  mk(new THREE.TorusGeometry(rs * 1.27, 0.014, 8, 40).rotateX(Math.PI / 2).translate(0, ys + 0.138, 0), chalk);
  mk(latheProfile([[rs * 1.1, ys + 0.13], [rs * 0.8, ys + 0.165], [rs * 0.3, ys + 0.185], [0.03, ys + 0.19], [0.045, ys + 0.225], [0, ys + 0.24]], 32), lid);
  // ---- the sling ----
  const k = 1.025, top = 0.98, bot = -0.86; // cords run on the belly from angle `bot` to `top` (rad)
  mk(new THREE.TorusGeometry(R * Math.cos(top) * k + 0.006, 0.017, 8, 36).rotateX(Math.PI / 2).translate(0, R * ry * Math.sin(top), 0), rope);
  mk(new THREE.TorusGeometry(R * Math.cos(bot) * k, 0.015, 8, 36).rotateX(Math.PI / 2).translate(0, R * ry * Math.sin(bot), 0), cord, net);
  const N = 8, pt = (ph: number, a: number) => V(Math.cos(ph) * R * Math.cos(a) * k, R * ry * Math.sin(a) * k, Math.sin(ph) * R * Math.cos(a) * k);
  for (let i = 0; i < N; i++) {
    // a diamond net: each cord zigzags between its own meridian and the next, knotted where two cords meet
    const p0 = (i / N) * TAU + TAU / 16, p1 = ((i + 0.5) / N) * TAU + TAU / 16, lv = [bot, -0.36, 0.12, 0.58, top], pts: THREE.Vector3[] = [];
    lv.forEach((a, j) => pts.push(pt(j % 2 ? p1 : p0, a)));
    const pts2: THREE.Vector3[] = []; lv.forEach((a, j) => pts2.push(pt(j % 2 ? p1 : p0 + TAU / N, a)));
    for (const P of [pts, pts2]) {
      const fine: THREE.Vector3[] = [];
      for (let j = 0; j < P.length - 1; j++) for (let s = 0; s < 6; s++) {
        const u = s / 6, a = lv[j] + (lv[j + 1] - lv[j]) * u;
        const pa = Math.atan2(P[j].z, P[j].x), pb0 = Math.atan2(P[j + 1].z, P[j + 1].x), pb = pa + (((pb0 - pa + Math.PI * 3) % TAU) - Math.PI);
        fine.push(pt(pa + (pb - pa) * u, a));
      }
      fine.push(P[P.length - 1]);
      mk(new THREE.TubeGeometry(new THREE.CatmullRomCurve3(fine), 28, 0.0105, 6, false), cord, net);
    }
    for (const j of [1, 2, 3]) { const s = mk(new THREE.SphereGeometry(0.022, 8, 6), knot, net); s.position.copy(pt(j % 2 ? p1 : p0, lv[j])); }
  }
  for (let i = 0; i < 3; i++) { // the hangers up to the knot of the tripod (or to today's ledger)
    const ph = (i / 3) * TAU + 0.5, a = pt(ph, top);
    mk(rodGeo([a.x, a.y, a.z], [0, hang, 0], 0.016, 0.014, 6), rope);
  }
  // under the belly the cords gather into a knot with a short tail and a tassel (the chhinka's tell: it HANGS)
  const kY = -R * ry - 0.1, kp = V(0, kY, 0);
  for (let i = 0; i < N; i++) {
    const ph = (i / N) * TAU + TAU / 16, pts: THREE.Vector3[] = [];
    for (let s = 0; s <= 4; s++) { const a = bot + (-1.42 - bot) * (s / 4); pts.push(pt(ph, a)); }
    pts.push(kp.clone().add(V(Math.cos(ph) * 0.012, 0.01, Math.sin(ph) * 0.012)));
    mk(new THREE.TubeGeometry(new THREE.CatmullRomCurve3(pts), 16, 0.0095, 5, false), cord, net);
  }
  const kn = mk(new THREE.SphereGeometry(0.034, 10, 8), knot, net); kn.position.copy(kp); kn.scale.set(1, 1.25, 1);
  mk(new THREE.TubeGeometry(new THREE.CatmullRomCurve3([kp.clone(), V(0.006, kY - 0.1, 0.004), V(-0.004, kY - 0.2, 0)]), 10, 0.012, 6, false), rope, net);
  mk(latheProfile([[0.006, 0], [0.026, -0.02], [0.034, -0.07], [0.03, -0.1], [0, -0.105]], 10).translate(-0.004, kY - 0.2, 0), rope, net);
  return { grp, net };
};
/** the builders' evil-eye face, painted in white on the pot (today only): a curved patch just proud of the belly */
export const potFace = (d: number) => {
  const tex = ctex("cyPotFace", 512, 512, (g) => {
    g.clearRect(0, 0, 512, 512);
    g.strokeStyle = "#f6f2e8"; g.fillStyle = "#f6f2e8"; g.lineCap = "round"; g.lineJoin = "round";
    for (const sx of [-1, 1]) { // eyes: white rings with a white pupil dot, and a fierce brow
      const cx = 256 + sx * 96;
      g.lineWidth = 15; g.beginPath(); g.ellipse(cx, 212, 50, 40, 0, 0, TAU); g.stroke();
      g.beginPath(); g.arc(cx + sx * 4, 216, 15, 0, TAU); g.fill();
      g.lineWidth = 17; g.beginPath(); g.moveTo(cx - sx * 58, 150); g.lineTo(cx + sx * 56, 118); g.stroke();
    }
    g.lineWidth = 14; g.beginPath(); g.moveTo(256, 250); g.lineTo(240, 300); g.lineTo(270, 300); g.stroke();   // nose
    g.lineWidth = 15; g.beginPath(); g.moveTo(150, 352); g.quadraticCurveTo(256, 432, 362, 352); g.stroke();     // mouth
    g.beginPath(); g.moveTo(150, 352); g.lineTo(362, 352); g.stroke();
    g.lineWidth = 11; for (let i = 1; i < 6; i++) { const x = 150 + i * (212 / 6); g.beginPath(); g.moveTo(x, 352); g.lineTo(x, 352 + 44 * Math.sin((i / 6) * Math.PI)); g.stroke(); }
    for (const [x, y] of [[256, 96], [256, 452]] as const) { g.beginPath(); g.arc(x, y, 13, 0, TAU); g.fill(); }  // dots
  });
  const R = (d / 2) * 1.014, g = new THREE.SphereGeometry(R, 40, 28, Math.PI / 2 - 0.86, 1.72, Math.PI / 2 - 0.74, 1.5);
  g.scale(1, 0.92, 1); // phi = 90 deg is +z (the lens): the patch already faces it, u runs screen left to right
  const m = new THREE.Mesh(g, new THREE.MeshBasicMaterial({ map: tex, transparent: true, depthWrite: false, fog: true, color: new THREE.Color(0.92, 0.92, 0.9) }));
  m.layers.set(NOINK); m.renderOrder = 2;
  return m;
};

// =====================================================================================================================
// the hearth, the woodpile, the charpai
// =====================================================================================================================
/** three hearth stones, a scorch ring of ash and a few twigs round the origin (never a pit, never a platform) */
export const hearth = (add: AddFn) => {
  const st = lam("cy_hearthStone", () => ({ color: C.hearth }), SURF.stone), tw = flat("twig", C.stick, SURF.wood), ash = flat("ash", "#6f6965", SURF.plaster);
  add(new THREE.CircleGeometry(0.3, 28).rotateX(-Math.PI / 2).translate(0, 0.004, 0), ash);
  add(new THREE.CircleGeometry(0.17, 24).rotateX(-Math.PI / 2).translate(0, 0.007, 0), flat("ash2", "#3e3836", SURF.plaster));
  [[-0.17, 0.07, 1.0, 0.3], [0.17, 0.06, 0.92, -0.4], [0.02, -0.17, 1.05, 1.2]].forEach(([x, z, s, yaw], i) => {
    const g = new THREE.SphereGeometry(1, 14, 10);
    const p = g.attributes.position as THREE.BufferAttribute;
    for (let j = 0; j < p.count; j++) { const n = 1 + 0.12 * Math.sin(p.getX(j) * 5 + i * 2) * Math.cos(p.getZ(j) * 4 + i); p.setXYZ(j, p.getX(j) * n, Math.max(-0.35, p.getY(j)) * n, p.getZ(j) * n); }
    g.computeVertexNormals();
    g.applyMatrix4(new THREE.Matrix4().compose(V(x, 0.03, z), new THREE.Quaternion().setFromAxisAngle(UP, yaw), V(0.095 * s, 0.085 * s, 0.08 * s)));
    add(g, st);
  });
  for (let i = 0; i < 7; i++) { // twigs: thin sticks pushed in between the stones, their burning ends in the middle
    const a = 0.5 + i * 0.9 + (i % 2) * 0.25, L = 0.26 + 0.05 * (i % 3);
    add(rodGeo([Math.cos(a) * 0.03, 0.03 + 0.006 * i, Math.sin(a) * 0.03], [Math.cos(a) * L, 0.016, Math.sin(a) * L], 0.008, 0.006, 6), tw);
  }
};
/** the woodpile: split logs stacked end-on between two stakes, a tied bundle of thin sticks on top; `top` = the
 *  height of the cat's seat. Centred on x = 0, z = 0, w wide. */
export const woodpile = (add: AddFn, top = 0.72, w = 0.42, len = 0.44, cols = 3) => {
  const bark = lam("cy_bark", () => ({ color: C.bark }), SURF.wood), grain = flat("grain", C.grain, SURF.wood), stick = flat("stick", C.stick, SURF.wood), rope = ropeMat();
  const r = w / (2 * cols), rows = Math.max(2, Math.round((top - 0.17) / (2 * r * 0.93)));
  const dy = (top - 0.17 - 2 * r) / Math.max(1, rows - 1);
  for (let j = 0; j < rows; j++) for (let i = 0; i < cols; i++) {
    const x = (i - (cols - 1) / 2) * 2 * r + (j % 2 ? 0.012 : -0.012), y = r + j * dy, rr = r * (0.9 + 0.1 * Math.sin(i * 7 + j * 3));
    add(logGeo(rr, len, i + j * 3, 0.08).rotateY(-Math.PI / 2).translate(x, y, -len / 2 + 0.01 * ((i + j) % 3)), bark);
    add(new THREE.CircleGeometry(rr * 0.9, 12).translate(x, y, len / 2 + 0.012 * ((i + j) % 3)), grain);
  }
  for (const sx of [-1, 1]) add(rodGeo([sx * (w / 2 + 0.03), 0, 0.02], [sx * (w / 2 + 0.035), top - 0.1, 0.02], 0.02, 0.016, 7), bark);
  // the bundle of kindling across the top (the cat's seat)
  const by = top - 0.075;
  for (let i = 0; i < 9; i++) {
    const a = (i / 9) * TAU, o = i === 0 ? 0 : 0.045;
    add(rodGeo([-w / 2 - 0.05 + 0.02 * (i % 3), by + Math.sin(a) * o, 0.02 + Math.cos(a) * o * 1.6], [w / 2 + 0.04 - 0.02 * (i % 2), by + Math.sin(a) * o, 0.02 + Math.cos(a) * o * 1.6], 0.022, 0.018, 6), stick);
  }
  add(new THREE.TorusGeometry(0.078, 0.009, 6, 14).rotateY(Math.PI / 2).scale(1, 1, 1.5).translate(-0.02, by, 0.02), rope);
};
/** the charpai: turned legs, a rope-woven bed, a folded quilt on its near left half. Centre of the bed's top
 *  at the origin (+z = the near end where the guest sits), w wide (x), len long (z), legs h high */
export const charpai = (add: AddFn, w = 0.8, len = 1.8, h = 0.42) => {
  const wood = flat("cot", C.cot, SURF.wood), weave = lam("cy_weave", () => ({ map: ctex("cyWeave", 256, 256, (g) => {
    g.fillStyle = C.weave; g.fillRect(0, 0, 256, 256);
    g.strokeStyle = "rgba(120,90,50,0.55)"; g.lineWidth = 3;
    for (let i = -256; i < 512; i += 32) { g.beginPath(); g.moveTo(i, 0); g.lineTo(i + 256, 256); g.stroke(); g.beginPath(); g.moveTo(i + 256, 0); g.lineTo(i, 256); g.stroke(); }
  }) }), SURF.cloth);
  for (const sx of [-1, 1]) for (const sz of [-1, 1]) {
    add(latheProfile([[0.03, 0], [0.04, 0.03], [0.03, 0.1], [0.045, 0.2], [0.032, 0.3], [0.04, h - 0.04], [0.048, h + 0.02], [0.03, h + 0.07], [0, h + 0.08]], 10).translate(sx * (w / 2 - 0.03), -h, sz * (len / 2 - 0.03)), wood);
  }
  for (const sx of [-1, 1]) add(rodGeo([sx * (w / 2 - 0.03), -0.035, -len / 2], [sx * (w / 2 - 0.03), -0.035, len / 2], 0.03, 0.03, 8), wood);
  for (const sz of [-1, 1]) add(rodGeo([-w / 2, -0.035, sz * (len / 2 - 0.03)], [w / 2, -0.035, sz * (len / 2 - 0.03)], 0.03, 0.03, 8), wood);
  const bed = new THREE.BoxGeometry(w - 0.08, 0.025, len - 0.08).translate(0, -0.02, 0);
  const uv = bed.attributes.uv as THREE.BufferAttribute; for (let i = 0; i < uv.count; i++) uv.setXY(i, uv.getX(i) * 4, uv.getY(i) * 9);
  add(bed, weave);
  // the folded quilt (a muted indigo with a cream fold on top) on the near left half: it shows beside the guest
  rbox(add, flat("quilt", C.quilt, SURF.cloth), -w / 2 + 0.04, -0.02, 0, 0.11, len / 2 - 0.52, len / 2 - 0.06, 0.05, { seg: 2 });
  rbox(add, flat("quilt2", C.quilt2, SURF.cloth), -w / 2 + 0.06, -0.04, 0.11, 0.19, len / 2 - 0.5, len / 2 - 0.08, 0.04, { seg: 2 });
};

// =====================================================================================================================
// the peacock (a painted card for the roofline; unlit so its blue reads against the pale morning sky)
// =====================================================================================================================
/** card w x h metres; the bird stands on the line 40 % down the card (FEET), its train hangs below that line */
export const PEACOCK = { w: 1.05, h: 1.575, feet: 0.4 };
const peacockTex = () => ctex("cyPeacock", 512, 768, (g) => {
  g.clearRect(0, 0, 512, 768);
  const INK = "#241726";
  g.lineJoin = "round"; g.lineCap = "round";
  // ---- the train: a long tapering fall of feathers over the eave ----
  const train = () => { g.beginPath(); g.moveTo(246, 214); g.bezierCurveTo(150, 240, 96, 380, 78, 600); g.bezierCurveTo(70, 700, 96, 752, 130, 746); g.bezierCurveTo(176, 738, 190, 640, 204, 520); g.bezierCurveTo(220, 400, 262, 320, 300, 268); g.closePath(); };
  const tg = g.createLinearGradient(240, 220, 110, 740); tg.addColorStop(0, "#2a8a66"); tg.addColorStop(0.5, "#1f7a5c"); tg.addColorStop(1, "#2f8f58");
  train(); g.fillStyle = tg; g.fill();
  g.save(); train(); g.clip();
  g.strokeStyle = "rgba(20,70,50,0.55)"; g.lineWidth = 3;
  for (let i = 0; i < 9; i++) { g.beginPath(); g.moveTo(250 + i * 6, 220); g.bezierCurveTo(170 + i * 8, 300, 110 + i * 9, 460, 84 + i * 12, 750); g.stroke(); }
  for (let j = 0; j < 9; j++) for (let i = 0; i < 2 + (j > 2 ? 1 : 0); i++) { // the eyes of the train
    const u = (j + 0.5) / 9, cx = 232 - 118 * Math.pow(u, 0.8) + (i - 0.8) * 44 + (j % 2) * 16, cy = 280 + u * 440;
    g.fillStyle = "#d8bb4e"; g.beginPath(); g.ellipse(cx, cy, 15, 19, 0.2, 0, TAU); g.fill();
    g.fillStyle = "#1f9a94"; g.beginPath(); g.ellipse(cx, cy + 1, 10, 13, 0.2, 0, TAU); g.fill();
    g.fillStyle = "#233f9c"; g.beginPath(); g.ellipse(cx, cy + 3, 5.5, 7, 0.2, 0, TAU); g.fill();
  }
  g.restore();
  train(); g.strokeStyle = INK; g.lineWidth = 4; g.stroke();
  // ---- legs ----
  g.strokeStyle = "#8a7a66"; g.lineWidth = 7;
  for (const x of [268, 292]) { g.beginPath(); g.moveTo(x, 268); g.lineTo(x + 2, 306); g.stroke(); g.beginPath(); g.moveTo(x - 10, 307); g.lineTo(x + 16, 307); g.stroke(); }
  // ---- body, wing, neck, head ----
  const body = () => { g.beginPath(); g.ellipse(276, 224, 84, 54, -0.32, 0, TAU); };
  body(); g.fillStyle = "#1f5fa8"; g.fill(); g.strokeStyle = INK; g.lineWidth = 4; g.stroke();
  g.save(); g.beginPath(); g.ellipse(252, 222, 60, 36, -0.3, 0, TAU); g.clip();
  g.fillStyle = "#c9a877"; g.fillRect(170, 160, 180, 130);
  g.strokeStyle = "#6e5232"; g.lineWidth = 5; for (let i = 0; i < 9; i++) { g.beginPath(); g.moveTo(180 + i * 18, 170); g.lineTo(200 + i * 18, 280); g.stroke(); }
  g.restore();
  g.beginPath(); g.ellipse(252, 222, 60, 36, -0.3, 0, TAU); g.strokeStyle = INK; g.lineWidth = 3.5; g.stroke();
  const neck = (wd: number, col: string) => { g.strokeStyle = col; g.lineWidth = wd; g.beginPath(); g.moveTo(326, 196); g.bezierCurveTo(372, 170, 330, 128, 352, 92); g.stroke(); };
  neck(42, INK); neck(34, "#1f5fa8"); neck(12, "#3b86d4");
  g.fillStyle = "#1f5fa8"; g.strokeStyle = INK; g.lineWidth = 4; g.beginPath(); g.arc(356, 84, 24, 0, TAU); g.fill(); g.stroke();
  g.fillStyle = "#d8c8a0"; g.beginPath(); g.moveTo(376, 76); g.lineTo(404, 88); g.lineTo(376, 96); g.closePath(); g.fill(); g.stroke();
  g.fillStyle = "#f6f2e8"; g.beginPath(); g.ellipse(362, 80, 9, 12, 0, 0, TAU); g.fill();
  g.fillStyle = INK; g.beginPath(); g.arc(364, 81, 4.5, 0, TAU); g.fill();
  for (let i = 0; i < 5; i++) { // the crest
    const a = -Math.PI / 2 + (i - 2) * 0.22 - 0.1, x1 = 350 + Math.cos(a) * 44, y1 = 62 + Math.sin(a) * 44;
    g.strokeStyle = INK; g.lineWidth = 3; g.beginPath(); g.moveTo(350, 62); g.lineTo(x1, y1); g.stroke();
    g.fillStyle = "#1f9a94"; g.beginPath(); g.arc(x1, y1, 6.5, 0, TAU); g.fill(); g.strokeStyle = INK; g.lineWidth = 2; g.stroke();
  }
});
/** the peacock card (plane facing +z); its FEET line passes through the mesh origin */
export const peacockCard = () => {
  const g = new THREE.PlaneGeometry(PEACOCK.w, PEACOCK.h).translate(0, PEACOCK.h * (PEACOCK.feet - 0.5), 0);
  const m = new THREE.Mesh(g, new THREE.MeshBasicMaterial({ map: peacockTex(), transparent: true, alphaTest: 0.35, fog: true, side: THREE.DoubleSide }));
  m.layers.set(NOINK);
  return m;
};

// =====================================================================================================================
// the far palace ridge (a hazy skyline 200 m off; storeys of pillared verandahs, flat roofs, kiosks)
// =====================================================================================================================
/** one bay x one storey of a pillared verandah front: a dark opening between two pillars, bracket shadows, an eave line */
const bayTex = (key: string, wall: string, dark: string) => ctex("cyBay" + key, 128, 128, (g) => {
  g.fillStyle = wall; g.fillRect(0, 0, 128, 128);
  g.fillStyle = dark; g.fillRect(20, 30, 88, 82);
  g.fillStyle = "rgba(60,30,30,0.35)"; g.fillRect(0, 0, 128, 12);      // the eave's shadow
  g.fillStyle = "rgba(255,240,225,0.25)"; g.fillRect(0, 12, 128, 6);
  g.fillStyle = wall; g.beginPath(); g.moveTo(20, 30); g.lineTo(40, 30); g.lineTo(20, 48); g.fill(); g.beginPath(); g.moveTo(108, 30); g.lineTo(88, 30); g.lineTo(108, 48); g.fill(); // brackets
  g.fillStyle = "rgba(60,30,30,0.25)"; g.fillRect(0, 112, 128, 16);    // the parapet / floor band
});
export type RidgeMats = { wall: THREE.Material; bays: THREE.Material; dome: THREE.Material };
export const ridgeMats = (): RidgeMats => ({
  wall: flat("ridge", C.ridge, SURF.stone), bays: lam("cy_ridgeBays", () => ({ map: bayTex("p", C.ridge, C.ridgeDeep) }), SURF.stone), dome: flat("ridgeDome", C.dome, SURF.plaster),
});
/** a box with its front (+z) and side faces tiled by `bay` metres per bay / storey (the pillared-storey texture) */
export const tiledBox = (x0: number, x1: number, y0: number, y1: number, z0: number, z1: number, bay: number) => {
  const g = new THREE.BoxGeometry(x1 - x0, y1 - y0, z1 - z0).translate((x0 + x1) / 2, (y0 + y1) / 2, (z0 + z1) / 2);
  const uv = g.attributes.uv as THREE.BufferAttribute, n = g.attributes.normal as THREE.BufferAttribute;
  for (let i = 0; i < uv.count; i++) {
    const across = Math.abs(n.getX(i)) > 0.5 ? z1 - z0 : x1 - x0;
    uv.setXY(i, uv.getX(i) * Math.max(1, Math.round(across / bay)), uv.getY(i) * Math.max(1, Math.round((y1 - y0) / bay)));
  }
  return g;
};
/** a far kiosk: a box of posts with a low dome (s = its width in m) */
const farKiosk = (add: AddFn, M: RidgeMats, x: number, y: number, z: number, s: number) => {
  add(tiledBox(x - s / 2, x + s / 2, y, y + s * 0.8, z - s / 2, z + s / 2, s), M.bays);
  add(new THREE.BoxGeometry(s * 1.4, s * 0.1, s * 1.4).translate(x, y + s * 0.85, z), M.wall);
  add(new THREE.SphereGeometry(s * 0.52, 16, 8, 0, TAU, 0, Math.PI / 2).scale(1, 0.8, 1).translate(x, y + s * 0.9, z), M.dome);
};
/** a flat-roofed pavilion of pillared storeys: front centre-bottom at (x, y, z), `bays` wide, `st` storeys, eave slabs */
export const pavilion = (add: AddFn, M: RidgeMats, x: number, y: number, z: number, bays: number, st: number, bay = 3.4, depth = 9, kiosks = 0) => {
  const w = bays * bay;
  add(tiledBox(x - w / 2, x + w / 2, y, y + st * bay, z - depth, z, bay), M.bays);
  for (let s = 1; s <= st; s++) add(new THREE.BoxGeometry(w + 1.6, 0.3, depth + 1.6).translate(x, y + s * bay, z - depth / 2), M.wall);
  add(new THREE.BoxGeometry(w, 0.9, depth).translate(x, y + st * bay + 0.6, z - depth / 2), M.wall);
  const ks = bay * 0.95;
  if (kiosks >= 2) for (const sx of [-1, 1]) farKiosk(add, M, x + sx * (w / 2 - ks / 2), y + st * bay + 1.05, z - ks / 2, ks);
  if (kiosks === 1 || kiosks === 3) farKiosk(add, M, x, y + st * bay + 1.05, z - depth / 2, ks);
};
/** the stepped five-tier pavilion (the Panch Mahal's outline): tiers of 5, 4, 3, 2 bays and a kiosk */
export const steppedPavilion = (add: AddFn, M: RidgeMats, x: number, y: number, z: number, bay = 2.8, tiers = [5, 4, 3, 2]) => {
  tiers.forEach((n, i) => {
    const w = n * bay, y0 = y + i * bay;
    add(tiledBox(x - w / 2, x + w / 2, y0, y0 + bay, z - w * 0.7, z, bay), M.bays);
    add(new THREE.BoxGeometry(w + 1.3, 0.28, w * 0.7 + 1.3).translate(x, y0 + bay, z - w * 0.35), M.wall);
  });
  farKiosk(add, M, x, y + tiers.length * bay + 0.14, z - bay * 0.5, bay);
};

// =====================================================================================================================
// today: raw brick, bare concrete, bamboo scaffolding, net, bags, stove, board
// =====================================================================================================================
export const brickMat = () => lam("cy_brick", () => ({ map: ctex("cyBrickRaw", 512, 512, (g, r) => {
  g.fillStyle = C.brickMortar; g.fillRect(0, 0, 512, 512);
  const BH = 32, BW = 102, J = 5;
  for (let row = 0; row * BH < 512; row++) for (let i = -1; i < 512 / BW + 1; i++) {
    const x = i * BW + (row % 2) * BW / 2, v = 0.86 + 0.24 * r();
    g.fillStyle = `rgb(${Math.round(181 * v)},${Math.round(85 * v)},${Math.round(63 * v)})`;
    g.fillRect(x + J / 2, row * BH + J / 2, BW - J, BH - J);
    g.fillStyle = "rgba(255,230,210,0.14)"; g.fillRect(x + J, row * BH + J / 2, BW - 2 * J, 3);
  }
  for (let i = 0; i < 14; i++) { g.fillStyle = "rgba(210,200,190,0.16)"; g.beginPath(); g.ellipse(r() * 512, r() * 512, 20 + r() * 50, 8 + r() * 14, r(), 0, TAU); g.fill(); } // mortar smears
}) }), SURF.plaster);
export const cementMat = () => lam("cy_cement", () => ({ map: ctex("cyCement", 256, 256, (g, r) => {
  g.fillStyle = C.cement; g.fillRect(0, 0, 256, 256);
  for (let i = 0; i < 40; i++) { g.fillStyle = r() < 0.5 ? "rgba(90,86,80,0.10)" : "rgba(235,232,225,0.12)"; g.beginPath(); g.ellipse(r() * 256, r() * 256, 10 + r() * 40, 6 + r() * 20, r() * 3, 0, TAU); g.fill(); }
  g.fillStyle = "rgba(80,76,70,0.22)"; for (let y = 60; y < 256; y += 64) g.fillRect(0, y, 256, 2);   // shuttering lines
}) }), SURF.plaster);
/** fresh cement plaster on a brick wall (grey, trowel arcs, a few damp patches) */
export const plasterMat = () => lam("cy_plaster", () => ({ map: ctex("cyPlaster", 256, 256, (g, r) => {
  g.fillStyle = "#b4aea5"; g.fillRect(0, 0, 256, 256);
  for (let i = 0; i < 50; i++) { g.strokeStyle = r() < 0.5 ? "rgba(120,114,106,0.07)" : "rgba(235,230,222,0.08)"; g.lineWidth = 1.5 + r() * 2; g.beginPath(); g.arc(r() * 256, r() * 256, 18 + r() * 40, r() * 6, r() * 6 + 1.4); g.stroke(); }
  for (let i = 0; i < 6; i++) { g.fillStyle = "rgba(110,104,96,0.12)"; g.beginPath(); g.ellipse(r() * 256, r() * 256, 20 + r() * 40, 12 + r() * 20, r() * 3, 0, TAU); g.fill(); }
}) }), SURF.plaster);
/** a green safety net: a woven texture, slightly see-through */
export const netMat = () => lam("cy_net", () => ({ transparent: true, opacity: 0.9, side: THREE.DoubleSide, map: ctex("cyNet", 256, 256, (g) => {
  g.fillStyle = C.net; g.fillRect(0, 0, 256, 256);
  g.strokeStyle = "rgba(10,60,35,0.5)"; g.lineWidth = 2;
  for (let i = 0; i <= 256; i += 16) { g.beginPath(); g.moveTo(i, 0); g.lineTo(i, 256); g.stroke(); g.beginPath(); g.moveTo(0, i); g.lineTo(256, i); g.stroke(); }
  g.fillStyle = "rgba(255,255,255,0.07)"; g.fillRect(0, 0, 256, 90);
}) }), SURF.cloth);
/** a stack of cement bags (plain paper sacks, no print), its top at `top`; centred on x = 0, z = 0 */
export const cementBags = (add: AddFn, top = 0.72, w = 0.5) => {
  const bag = flat("bag", C.bag, SURF.cloth), n = Math.round(top / 0.145), h = top / n;
  for (let i = 0; i < n; i++) {
    const dx = (i % 2 ? 0.035 : -0.03) + (i === n - 1 ? 0.01 : 0), dz = i % 2 ? -0.02 : 0.02;
    rbox(add, bag, -w / 2 + dx, w / 2 + dx, i * h, (i + 1) * h + 0.01, -0.17 + dz, 0.19 + dz, 0.055, { seg: 2 });
  }
};
/** the chai stove: two bricks, a small round stove, a saucepan on top; the flame burns at the origin + 0.14 m */
export const chaiStove = (add: AddFn) => {
  const steel = lam("cy_steel", () => ({ color: C.steel }), SURF.silver), dark = flat("stoveDark", "#3a3f44", SURF.iron), brick = brickMat();
  for (const sx of [-1, 1]) rbox(add, brick, sx * 0.17 - 0.05, sx * 0.17 + 0.05, 0, 0.3, -0.11, 0.11, 0.012, { tile: 0.6 });
  add(latheProfile([[0, 0], [0.085, 0], [0.095, 0.02], [0.08, 0.1], [0.05, 0.12], [0, 0.12]], 18), dark);
  add(latheProfile([[0, 0.3], [0.13, 0.3], [0.145, 0.32], [0.145, 0.43], [0.152, 0.44], [0.14, 0.44], [0.135, 0.33], [0, 0.33]], 24), steel);
  add(rodGeo([0.14, 0.42, 0], [0.34, 0.45, 0.02], 0.012, 0.012, 6), dark);
};
/** the board: red letters on white, real modern words (the only writing in the film's sets); unlit so it stays readable */
export const workBoard = (w = 0.86, h = 0.43) => {
  const grp = new THREE.Group();
  const tex = ctex("cyBoardText", 1024, 512, (g) => {
    g.fillStyle = C.board; g.fillRect(0, 0, 1024, 512);
    g.strokeStyle = C.boardRed; g.lineWidth = 20; g.strokeRect(22, 22, 980, 468);
    g.fillStyle = C.boardRed; g.textAlign = "center"; g.textBaseline = "middle";
    g.font = "900 150px Arial, Helvetica, sans-serif"; g.fillText("WORK IN", 512, 178, 900); g.fillText("PROGRESS", 512, 344, 900);
  });
  const face = new THREE.Mesh(new THREE.PlaneGeometry(w, h), new THREE.MeshBasicMaterial({ map: tex, fog: true, color: new THREE.Color(0.9, 0.9, 0.88) }));
  face.position.z = 0.013; face.layers.set(NOINK);
  const back = new THREE.Mesh(new THREE.BoxGeometry(w + 0.03, h + 0.03, 0.02), flat("boardBack", "#cfc8ba", SURF.paint));
  back.castShadow = true;
  grp.add(back, face);
  return grp;
};

// =====================================================================================================================
// the neem: a limb reaching in over the wall with small feathery leaf clumps (never one big green ball)
// =====================================================================================================================
const neemTex = (i: number) => ctex("cyNeem" + i, 256, 128, (g, r) => {
  const gr = g.createLinearGradient(0, 0, 0, 128); gr.addColorStop(0, C.neem[0]); gr.addColorStop(0.5, C.neem[1]); gr.addColorStop(1, C.neem[2]);
  g.fillStyle = gr; g.fillRect(0, 0, 256, 128);
  g.lineCap = "round";
  for (let k = 0; k < 150; k++) { // pinnate leaflets: short paired strokes
    const x = r() * 256, y = r() * 128, a = (r() - 0.5) * 1.2 + (i ? 0.3 : -0.3), light = y < 64 ? r() < 0.65 : r() < 0.3;
    g.strokeStyle = light ? "rgba(214,222,140,0.16)" : "rgba(52,66,30,0.14)"; g.lineWidth = 2;
    for (const ox of [-256, 0, 256]) for (const sg of [-1, 1]) { g.beginPath(); g.moveTo(x + ox, y); g.lineTo(x + ox + Math.cos(a) * 5 * sg, y + 3 + Math.sin(a) * 2); g.stroke(); }
  }
});
const clumpGeo = (seed: number) => {
  const g = new THREE.SphereGeometry(1, 20, 14), p = g.attributes.position as THREE.BufferAttribute;
  for (let i = 0; i < p.count; i++) {
    const x = p.getX(i), y = p.getY(i), z = p.getZ(i);
    const n = 1 + 0.16 * fbm(x * 1.5 + seed, y * 1.5, z * 1.5, seed % 4) + 0.035 * fbm(x * 4.3, y * 4.3 + seed, z * 4.3, 7);
    const yy = y < -0.2 ? -0.2 + (y + 0.2) * 0.5 : y;
    p.setXYZ(i, x * n, yy * n, z * n);
  }
  g.computeVertexNormals();
  return g;
};
/** a spray of neem leaves: three pinnate leaves fanning down from the top centre of the card (alpha cut-out) */
const sprayTex = () => ctex("cyNeemSpray", 512, 512, (g) => {
  g.clearRect(0, 0, 512, 512);
  g.lineCap = "round"; g.lineJoin = "round";
  const leaf = (ang: number, len: number, bend: number, cols: [string, string]) => {
    const n = 11, pts: [number, number, number][] = [];
    for (let i = 0; i <= n; i++) { const u = i / n, a = ang + bend * u * u; pts.push([256 + Math.sin(a) * len * u, 14 + Math.cos(a) * len * u, a]); }
    g.strokeStyle = "#6f6a3c"; g.lineWidth = 5; g.beginPath(); pts.forEach(([x, y], i) => (i ? g.lineTo(x, y) : g.moveTo(x, y))); g.stroke();
    for (let i = 1; i <= n; i++) for (const sd of [-1, 1]) {
      const [x, y, a] = pts[i], L = 62 * Math.sin((i / n) * Math.PI * 0.86 + 0.3) + 14, b = a + sd * 1.0 + 0.25, tx = x + Math.sin(b) * L, ty = y + Math.cos(b) * L;
      const nx = Math.cos(b) * L * 0.2, ny = -Math.sin(b) * L * 0.2;
      g.fillStyle = cols[(i + (sd > 0 ? 1 : 0)) % 2];
      g.beginPath(); g.moveTo(x, y); g.quadraticCurveTo((x + tx) / 2 + nx, (y + ty) / 2 + ny, tx, ty); g.quadraticCurveTo((x + tx) / 2 - nx, (y + ty) / 2 - ny, x, y); g.fill();
    }
  };
  leaf(-0.62, 470, -0.2, ["#8e9a48", "#7c8a40"]); leaf(0.66, 440, 0.28, ["#98a44e", "#84923f"]); leaf(0.04, 490, 0.1, ["#a4ae58", "#8c9846"]);
});
/** leaf clumps [x, y, z, radius], limbs (point lists with a start radius) and hanging sprays [x, y, z, size, yaw] */
export const neem = (add: AddFn, clumps: [number, number, number, number][], limbs: { pts: V3[]; r: number }[], sprays: [number, number, number, number, number][] = []) => {
  const sm = lam("cy_neemSpray", () => ({ map: sprayTex(), alphaTest: 0.4, side: THREE.DoubleSide }), SURF.foliage);
  for (const [x, y, z, sz, yaw] of sprays) add(new THREE.PlaneGeometry(sz, sz).translate(0, -sz / 2, 0), sm, new THREE.Matrix4().compose(V(x, y, z), new THREE.Quaternion().setFromEuler(new THREE.Euler(0.12, yaw, yaw * 0.6)), V(1, 1, 1)));
  const bark = lam("cy_neemBark", () => ({ color: "#6c5c4c" }), SURF.wood);
  const leaf = [0, 1].map((i) => lam("cy_neemLeaf" + i, () => ({ map: neemTex(i) }), SURF.foliage));
  for (const l of limbs) add(taperTube(l.pts.map((q) => V(...q)), l.r, l.r * 0.3, 7), bark);
  clumps.forEach(([x, y, z, r], i) => add(clumpGeo(i * 3 + 1), leaf[i % 2],
    new THREE.Matrix4().compose(V(x, y, z), new THREE.Quaternion().setFromAxisAngle(UP, i * 1.9), V(r * (1.05 + 0.2 * Math.sin(i * 2.1)), r * 0.72, r))));
};
