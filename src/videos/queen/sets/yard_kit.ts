// The yard kit (SETS-YARD, round 3): Phalke's bungalow at Dadar, Bombay, 1912, and the open-air film set in its yard.
// Materials (palette VISUAL_REFS: lime #E8DFC8, earth #C9B88F, leaf #8A9A5B, muslin #F4F1E8, ink #3B3A32, teal
// woodwork, Mangalore terracotta tiles), the painted palace backdrop (canvas), the prop thrones, the hero CAMERA, the
// bungalow, neighbours' tiled houses and a far clock tower. NO red sandstone anywhere (LIBRARY §12, the sameness rule).
// Every builder takes an AddFn (a Batch's add) and works in world metres, +y up, the yard's lens on +z looking -z.
import * as THREE from "three";
import { lam, SURF, surfMat, V } from "../build";
import { ctex, rng, limePlasterHD, paintedWoodHD, mudPlasterHD, slabsHD, planksHD } from "../paint";
import { Frame, wallGeo, opening, bracketGeo, railing, tileRoofMat, roofPlane, shutterTex, doorTex } from "./arch";
import type { Hole } from "./arch";
import { rbox, latheGeo, clothGeo, mtx, mtxE } from "./setsa_kit";
import type { AddFn } from "./setsa_kit";
import { rodGeo } from "./courtyard_kit";
import type { V3 } from "./types";

export const YC = {
  lime: "#E8DFC8", limeShade: "#d9cfb6", earth: "#C9B88F", leaf: "#8A9A5B", muslin: "#F4F1E8", ink: "#3B3A32",
  teal: "#3f7a74", tealDeep: "#2f5c58", tile: "#b4643f", tile2: "#a65a3a", ridge: "#9a4f34", plinth: "#bfb08c",
  teak: "#5a3822", teakDeep: "#3e2716", gilt: "#c8a356", brass: "#c9a04a", bamboo: "#d2b878", rope: "#b39463",
  pink: "#d3a59e", blue: "#8ea6bf", velvetQ: "#2f6a78", velvetK: "#7a3036", far: "#cfcfc6",
};

// ---------------- materials (lam caches by key, so these are cheap to call) ----------------
export const M = {
  lime: () => surfMat("yd_lime", limePlasterHD("yd", YC.lime, { stain: 0.7, cracks: 0.4 }), SURF.plaster),
  limeFar: () => lam("yd_limeFar", () => ({ color: "#ddd6c4" }), SURF.plaster),
  plinth: () => lam("yd_plinth", () => ({ color: YC.plinth }), SURF.plaster),
  teal: () => surfMat("yd_teal", paintedWoodHD("yd", YC.teal, "#7a5a3a", { planks: 4, wear: 0.7 }), SURF.wood),
  tealFlat: () => lam("yd_tealFlat", () => ({ color: YC.teal }), SURF.wood),
  louvre: () => lam("yd_louvre", () => ({ map: shutterTex("yd", YC.teal) }), SURF.wood),
  door: () => lam("yd_door", () => ({ map: doorTex("ydTeal", YC.tealDeep, { brass: false, leaves: 2, paint: YC.teal }) }), SURF.wood),
  roof: () => tileRoofMat(YC.tile),
  roof2: () => tileRoofMat(YC.tile2),
  ridge: () => lam("yd_ridge", () => ({ color: YC.ridge }), SURF.plaster),
  earth: () => surfMat("yd_earth", mudPlasterHD("ydEarth", YC.earth), SURF.plaster, [24, 24]),
  flags: () => surfMat("yd_flags", slabsHD("ydFlags", ["#cbc2ac", "#c2b8a0", "#d4ccb7", "#bab099"], "#958a72", { n: 4 }), SURF.stone, [2, 1.2]),
  deck: () => lam("yd_deck", () => ({ map: planksHD(), color: "#c9a27a" }), SURF.wood),
  teak: () => lam("yd_teak", () => ({ color: YC.teak }), SURF.lacquer),
  teakDeep: () => lam("yd_teakDeep", () => ({ color: YC.teakDeep }), SURF.wood),
  wood: () => lam("yd_wood", () => ({ color: "#8a6440" }), SURF.wood),
  gilt: () => lam("yd_gilt", () => ({ color: YC.gilt }), SURF.lacquer),
  brass: () => lam("yd_brass", () => ({ color: YC.brass }), SURF.brass),
  glass: () => lam("yd_lensGlass", () => ({ color: "#1d2128" }), SURF.glazed),
  black: () => lam("yd_black", () => ({ color: "#2a2724" }), SURF.cloth),
  velvet: (c: string) => lam("yd_velvet" + c, () => ({ color: c }), SURF.velvet),
  bamboo: () => lam("yd_bamboo", () => ({ color: YC.bamboo }), SURF.wood),
  node: () => lam("yd_bambooNode", () => ({ color: "#9c7f48" }), SURF.wood),
  rope: () => lam("yd_rope", () => ({ color: YC.rope }), SURF.cloth),
  clay: () => lam("yd_clay", () => ({ color: "#b8693f" }), SURF.plaster),
  cloth: (c: string) => lam("yd_cloth" + c, () => ({ color: c, side: THREE.DoubleSide }), SURF.cloth),
  /** the muslin: lit from above, so its underside glows a little (no shadow: build it with cast = false) */
  muslin: () => lam("yd_muslin", () => ({ color: YC.muslin, emissive: new THREE.Color(YC.muslin).multiplyScalar(0.32), side: THREE.DoubleSide }), SURF.cloth),
  sheet: () => lam("yd_sheet", () => ({ color: "#f7f4ec", emissive: new THREE.Color("#f7f4ec").multiplyScalar(0.18), side: THREE.DoubleSide }), SURF.cloth),
  backdrop: () => lam("yd_backdrop", () => ({ map: backdropTex(), side: THREE.DoubleSide }), SURF.cloth),
  skirt: () => lam("yd_skirt", () => ({ map: skirtTex(), side: THREE.DoubleSide }), SURF.cloth),
  carpet: () => lam("yd_carpet", () => ({ map: carpetTex() }), SURF.cloth),
  far: (c: string) => lam("yd_far" + c, () => ({ color: c }), SURF.plaster),
};

// ---------------- painted cloth: the palace backdrop (2048 x 1600, the cloth is 3.9 x 3.1 m) ----------------
const weave = (g: CanvasRenderingContext2D, r: () => number, W: number, H: number, a = 0.05) => {
  for (let i = 0; i < 2600; i++) {
    const x = r() * W, y = r() * H, l = 6 + r() * 30;
    g.fillStyle = r() < 0.5 ? `rgba(255,250,240,${a * r()})` : `rgba(60,40,30,${a * r()})`;
    if (r() < 0.5) g.fillRect(x, y, l, 1.4); else g.fillRect(x, y, 1.4, l);
  }
};
/** a pointed, cusped (multifoil) arch opening path: jambs at cx -/+ w/2 from yb up to ys, apex at yt */
const archPath = (g: CanvasRenderingContext2D, cx: number, w: number, yt: number, ys: number, yb: number) => {
  const hw = w / 2;
  g.beginPath(); g.moveTo(cx - hw, yb); g.lineTo(cx - hw, ys);
  g.bezierCurveTo(cx - hw, ys - (ys - yt) * 0.62, cx - hw * 0.3, yt + (ys - yt) * 0.12, cx, yt);
  g.bezierCurveTo(cx + hw * 0.3, yt + (ys - yt) * 0.12, cx + hw, ys - (ys - yt) * 0.62, cx + hw, ys);
  g.lineTo(cx + hw, yb); g.closePath();
};
const cusps = (g: CanvasRenderingContext2D, cx: number, w: number, yt: number, ys: number, col: string) => {
  const hw = w / 2, n = 7;
  g.fillStyle = col;
  for (let i = 1; i < n; i++) {
    const t = i / n, a = Math.PI * t;
    const x = cx - Math.cos(a) * hw * 0.98, y = ys - Math.sin(a) * (ys - yt) * 0.9;
    g.beginPath(); g.arc(x, y, w * 0.05, 0, Math.PI * 2); g.fill();
  }
};
const backdropTex = () => ctex("yd_backdrop", 2048, 1600, (g, r) => {
  const W = 2048, H = 1600;
  // painted sky over the parapet
  const sky = g.createLinearGradient(0, 0, 0, H * 0.3);
  sky.addColorStop(0, "#7f9bb8"); sky.addColorStop(1, "#b9c8d6");
  g.fillStyle = sky; g.fillRect(0, 0, W, H * 0.3);
  for (let i = 0; i < 9; i++) { // soft painted clouds
    const x = r() * W, y = 40 + r() * 260, rw = 120 + r() * 220;
    const c = g.createRadialGradient(x, y, 0, x, y, rw); c.addColorStop(0, "rgba(244,238,230,0.55)"); c.addColorStop(1, "rgba(244,238,230,0)");
    g.save(); g.translate(x, y); g.scale(1, 0.35); g.translate(-x, -y); g.fillStyle = c; g.fillRect(x - rw, y - rw, rw * 2, rw * 2); g.restore();
  }
  // three chhatris (domed kiosks) on the parapet
  for (const [cx, s] of [[W * 0.5, 1.15], [W * 0.14, 0.85], [W * 0.86, 0.85]] as [number, number][]) {
    const bw = 170 * s, top = H * 0.27 - 210 * s;
    g.fillStyle = "#e9dcc4"; g.fillRect(cx - bw / 2, top + 95 * s, bw, 120 * s);
    g.fillStyle = "#c98f86"; for (const k of [-0.32, 0, 0.32]) { g.beginPath(); g.ellipse(cx + k * bw, top + 165 * s, 18 * s, 34 * s, 0, Math.PI, 0); g.fill(); g.fillRect(cx + k * bw - 18 * s, top + 165 * s, 36 * s, 50 * s); }
    g.fillStyle = "#e9dcc4"; g.fillRect(cx - bw / 2 - 14 * s, top + 84 * s, bw + 28 * s, 16 * s);
    g.fillStyle = "#7d97b2"; g.beginPath(); g.ellipse(cx, top + 86 * s, bw * 0.46, 82 * s, 0, Math.PI, 0); g.fill();
    g.fillStyle = "#d8b45e"; g.fillRect(cx - 4 * s, top - 40 * s, 8 * s, 40 * s); g.beginPath(); g.arc(cx, top - 44 * s, 10 * s, 0, Math.PI * 2); g.fill();
  }
  // the palace wall (dusty pink), painted stone courses, the parapet with a painted jali, the cornice
  const wall = g.createLinearGradient(0, H * 0.26, 0, H);
  wall.addColorStop(0, "#dbb0a7"); wall.addColorStop(1, "#c79890");
  g.fillStyle = wall; g.fillRect(0, H * 0.26, W, H * 0.74);
  g.strokeStyle = "rgba(150,95,90,0.18)"; g.lineWidth = 2;
  for (let y = H * 0.34; y < H * 0.92; y += 46) { g.beginPath(); g.moveTo(0, y + r() * 3); g.lineTo(W, y + r() * 3); g.stroke(); }
  g.fillStyle = "#eadcc2"; g.fillRect(0, H * 0.255, W, 22); g.fillRect(0, H * 0.305, W, 26);
  g.fillStyle = "#8ea6bf"; for (let x = 8; x < W; x += 34) g.fillRect(x, H * 0.27, 18, 34);
  g.fillStyle = "#7d97b2"; g.fillRect(0, H * 0.328, W, 10);
  // arches: blue painted distance through them (a pale hill, cypresses, a garden wall), cream borders, cusps
  const arches: [number, number, number, number][] = [[W * 0.5, W * 0.29, H * 0.37, H * 0.53], [W * 0.14, W * 0.17, H * 0.47, H * 0.6], [W * 0.86, W * 0.17, H * 0.47, H * 0.6]];
  const yb = H * 0.9;
  for (const [cx, w, yt, ys] of arches) {
    g.save(); archPath(g, cx, w, yt, ys, yb); g.clip();
    const s2 = g.createLinearGradient(0, yt, 0, yb); s2.addColorStop(0, "#8aa3bd"); s2.addColorStop(0.62, "#c6d2dc"); s2.addColorStop(1, "#b7c2b0");
    g.fillStyle = s2; g.fillRect(cx - w, yt, w * 2, yb - yt);
    g.fillStyle = "rgba(140,160,170,0.55)"; g.beginPath(); g.moveTo(cx - w, yb - (yb - yt) * 0.3);
    g.quadraticCurveTo(cx - w * 0.2, yb - (yb - yt) * 0.46, cx + w, yb - (yb - yt) * 0.33); g.lineTo(cx + w, yb); g.lineTo(cx - w, yb); g.fill();
    g.fillStyle = "#7f9278";
    for (let i = 0; i < 5; i++) { const x = cx - w * 0.42 + (i * w * 0.84) / 4, hh = (yb - yt) * (0.26 + 0.08 * ((i * 7) % 3)); g.beginPath(); g.ellipse(x, yb - (yb - yt) * 0.12 - hh / 2, w * 0.035, hh / 2, 0, 0, Math.PI * 2); g.fill(); }
    g.fillStyle = "#d9c9ad"; g.fillRect(cx - w, yb - (yb - yt) * 0.14, w * 2, (yb - yt) * 0.14);
    g.restore();
    g.lineWidth = w * 0.06; g.strokeStyle = "#eadcc2"; archPath(g, cx, w + w * 0.06, yt - w * 0.03, ys, yb); g.stroke();
    g.lineWidth = 6; g.strokeStyle = "#7d97b2"; archPath(g, cx, w + w * 0.14, yt - w * 0.07, ys, yb); g.stroke();
    cusps(g, cx, w, yt, ys, "#dbb0a7");
  }
  // pilasters between the arches, their blue capitals and bases
  for (const x of [W * 0.29, W * 0.71, W * 0.015, W * 0.985]) {
    g.fillStyle = "#eadcc2"; g.fillRect(x - 34, H * 0.36, 68, H * 0.54);
    g.fillStyle = "rgba(160,120,100,0.25)"; g.fillRect(x + 14, H * 0.36, 14, H * 0.54);
    g.fillStyle = "#8ea6bf"; g.fillRect(x - 48, H * 0.345, 96, 26); g.fillRect(x - 48, H * 0.88, 96, 30);
    g.fillStyle = "#d8b45e"; g.beginPath(); g.arc(x, H * 0.5, 16, 0, Math.PI * 2); g.fill();
  }
  // painted rosettes in the spandrels
  for (const x of [W * 0.29, W * 0.71]) for (const y of [H * 0.42]) {
    g.fillStyle = "#e9dcc4"; g.beginPath(); g.arc(x, y - 50, 40, 0, Math.PI * 2); g.fill();
    g.fillStyle = "#c98f86"; for (let k = 0; k < 8; k++) { const a = (k / 8) * Math.PI * 2; g.beginPath(); g.arc(x + Math.cos(a) * 22, y - 50 + Math.sin(a) * 22, 10, 0, Math.PI * 2); g.fill(); }
  }
  // dado (the painted floor line) and a darker hem where the cloth meets the stage
  g.fillStyle = "#b98a80"; g.fillRect(0, H * 0.9, W, H * 0.1);
  g.fillStyle = "#eadcc2"; g.fillRect(0, H * 0.9, W, 12);
  g.fillStyle = "rgba(90,60,50,0.25)"; g.fillRect(0, H * 0.975, W, H * 0.025);
  // the cloth: weave, brush streaks, faint water stains, darker edges
  weave(g, r, W, H, 0.06);
  for (let i = 0; i < 7; i++) {
    const x = r() * W, y = H * (0.4 + r() * 0.5), rr = 60 + r() * 130;
    const st = g.createRadialGradient(x, y, rr * 0.6, x, y, rr); st.addColorStop(0, "rgba(120,90,70,0)"); st.addColorStop(0.85, "rgba(120,90,70,0.07)"); st.addColorStop(1, "rgba(120,90,70,0)");
    g.fillStyle = st; g.fillRect(x - rr, y - rr, rr * 2, rr * 2);
  }
  const ev = g.createLinearGradient(0, 0, W, 0);
  ev.addColorStop(0, "rgba(70,50,40,0.22)"); ev.addColorStop(0.06, "rgba(70,50,40,0)"); ev.addColorStop(0.94, "rgba(70,50,40,0)"); ev.addColorStop(1, "rgba(70,50,40,0.22)");
  g.fillStyle = ev; g.fillRect(0, 0, W, H);
});
/** the stage skirt: unbleached cotton with a faded madder band and two thin indigo lines at the hem */
const skirtTex = () => ctex("yd_skirt", 1024, 256, (g, r) => {
  g.fillStyle = "#e6dcc6"; g.fillRect(0, 0, 1024, 256);
  g.fillStyle = "#b5675a"; g.fillRect(0, 186, 1024, 34);
  g.fillStyle = "#4f6488"; g.fillRect(0, 174, 1024, 5); g.fillRect(0, 226, 1024, 5);
  g.fillStyle = "#c9a356"; for (let x = 10; x < 1024; x += 40) { g.beginPath(); g.arc(x, 203, 6, 0, Math.PI * 2); g.fill(); }
  weave(g, r, 1024, 256, 0.07);
});
/** a period dhurrie: madder field, indigo border with a cream running pattern, a central lozenge (no writing) */
const carpetTex = () => ctex("yd_carpet", 1024, 640, (g, r) => {
  const W = 1024, H = 640;
  g.fillStyle = "#9c3b33"; g.fillRect(0, 0, W, H);
  g.fillStyle = "#3e4f72"; g.fillRect(0, 0, W, 70); g.fillRect(0, H - 70, W, 70); g.fillRect(0, 0, 70, H); g.fillRect(W - 70, 0, 70, H);
  g.fillStyle = "#e3d3b2"; for (let x = 20; x < W; x += 44) { g.fillRect(x, 28, 18, 14); g.fillRect(x, H - 42, 18, 14); }
  for (let y = 20; y < H; y += 44) { g.fillRect(28, y, 14, 18); g.fillRect(W - 42, y, 14, 18); }
  g.fillStyle = "#c9a356"; g.beginPath(); g.moveTo(W / 2, 140); g.lineTo(W / 2 + 260, H / 2); g.lineTo(W / 2, H - 140); g.lineTo(W / 2 - 260, H / 2); g.closePath(); g.fill();
  g.fillStyle = "#3e4f72"; g.beginPath(); g.moveTo(W / 2, 200); g.lineTo(W / 2 + 180, H / 2); g.lineTo(W / 2, H - 200); g.lineTo(W / 2 - 180, H / 2); g.closePath(); g.fill();
  g.fillStyle = "#e3d3b2"; g.beginPath(); g.arc(W / 2, H / 2, 34, 0, Math.PI * 2); g.fill();
  weave(g, r, W, H, 0.09);
});

// ---------------- the prop throne (gilt wood, a velvet cushion and back); everything at z <= tz keeps the seated card clear ----
/** throne centred at x on the stage floor y0; the sitter's card plane is z = tz (nothing of the throne stands in front of it) */
export const throne = (add: AddFn, x: number, y0: number, seat: number, tz: number, top: number, velvet: string) => {
  const gilt = M.gilt(), vel = M.velvet(velvet), dark = M.teakDeep();
  const zb = tz - 0.36, zf = tz - 0.02;
  const leg = latheGeo("yd_thrLeg", [[0.04, 0], [0.05, 0.03], [0.034, 0.12], [0.05, 0.22], [0.03, 0.34], [0.042, 0.42], [0.036, 0.5]], 10);
  for (const lx of [x - 0.33, x + 0.33]) for (const lz of [zb + 0.05, zf - 0.055]) add(leg, gilt, mtx(lx, y0, lz, 0, 1, (seat - 0.1 - y0) / 0.5, 1));
  rbox(add, dark, x - 0.31, x + 0.31, y0 + 0.2, seat - 0.12, zb + 0.06, zf - 0.04, 0.01);           // the dark apron behind the shins
  rbox(add, gilt, x - 0.37, x + 0.37, seat - 0.13, seat - 0.06, zb, zf, 0.015);                   // the seat rail
  rbox(add, vel, x - 0.33, x + 0.33, seat - 0.075, seat, zb + 0.02, zf - 0.005, 0.03);            // the cushion
  for (const s of [-1, 1]) {                                                                       // the arms
    rbox(add, gilt, x + s * 0.4 - 0.035, x + s * 0.4 + 0.035, seat + 0.17, seat + 0.23, zb, zf - 0.01, 0.02);
    add(leg, gilt, mtx(x + s * 0.4, seat - 0.06, zf - 0.05, 0, 0.8, 0.5, 0.8));
    rbox(add, gilt, x + s * 0.37 - 0.04, x + s * 0.37 + 0.04, seat - 0.1, top - 0.08, zb, zb + 0.07, 0.015); // the back posts
    add(latheGeo("yd_thrFin", [[0, 0], [0.03, 0], [0.05, 0.05], [0.035, 0.1], [0.012, 0.16], [0, 0.18]], 10), gilt, mtx(x + s * 0.37, top - 0.08, zb + 0.035));
  }
  rbox(add, vel, x - 0.31, x + 0.31, seat + 0.05, top - 0.14, zb + 0.06, zb + 0.09, 0.012);        // the velvet back
  // the carved crest: an arched gilt board with a velvet lozenge
  const s = new THREE.Shape(); const hw = 0.42, cy0 = top - 0.16, ch = 0.3;
  s.moveTo(-hw, 0); s.lineTo(hw, 0); s.lineTo(hw, ch * 0.35); s.bezierCurveTo(hw * 0.7, ch * 0.4, hw * 0.45, ch * 0.7, 0, ch); s.bezierCurveTo(-hw * 0.45, ch * 0.7, -hw * 0.7, ch * 0.4, -hw, ch * 0.35); s.closePath();
  const crest = new THREE.ExtrudeGeometry(s, { depth: 0.05, bevelEnabled: true, bevelThickness: 0.012, bevelSize: 0.012, bevelSegments: 1, curveSegments: 10 });
  add(crest, gilt, mtx(x, cy0, zb + 0.02));
  add(new THREE.OctahedronGeometry(0.06, 0), vel, mtx(x, cy0 + 0.15, zb + 0.085, 0, 1, 1.3, 0.4));
};

// ---------------- the hero CAMERA: an upright teak box with brass corners, a brass lens, the crank on its right ----------------
// Local space: origin on the ground under the tripod head, the lens toward -z, the crank on +x (the operator's right).
export const CAM_LOCAL = { lens: V(0, 1.24, -0.43), hub: V(0.18, 1.22, 0.06), lid: V(0, 1.68, 0), head: 0.98 };
export const filmCamera = (add: AddFn, crankPivot: AddFn) => {
  const teak = M.teak(), deep = M.teakDeep(), brass = M.brass(), glass = M.glass(), black = M.black();
  const H0 = CAM_LOCAL.head;
  // tripod: three splayed teak legs with brass feet and clamps, the pan-tilt head, the pan handle toward the operator
  for (const [fx, fz] of [[-0.4, 0.28], [0.4, 0.28], [0, -0.46]] as [number, number][]) {
    const top: V3 = [fx * 0.16, H0 - 0.04, fz * 0.16], foot: V3 = [fx, 0.03, fz];
    add(rodGeo(top, foot, 0.03, 0.022, 8), deep);
    add(rodGeo([fx * 0.16 + 0.03, H0 - 0.04, fz * 0.16], [fx + 0.025, 0.05, fz], 0.016, 0.013, 6), teak);
    add(rodGeo(foot, [fx * 1.03, -0.01, fz * 1.03], 0.012, 0.006, 6), brass);
    const mid: V3 = [top[0] + (foot[0] - top[0]) * 0.55, top[1] + (foot[1] - top[1]) * 0.55, top[2] + (foot[2] - top[2]) * 0.55];
    add(new THREE.CylinderGeometry(0.036, 0.036, 0.05, 10), brass, mtx(mid[0], mid[1], mid[2]));
  }
  rbox(add, deep, -0.13, 0.13, H0 - 0.08, H0 - 0.02, -0.13, 0.13, 0.015);
  add(new THREE.CylinderGeometry(0.11, 0.11, 0.03, 20), brass, mtx(0, H0 - 0.005, 0));
  rbox(add, teak, -0.15, 0.15, H0 + 0.01, H0 + 0.04, -0.24, 0.24, 0.01);
  add(rodGeo([0.06, H0 - 0.02, 0.12], [0.14, H0 - 0.16, 0.62], 0.016, 0.014, 8), deep);
  // the body
  const x0 = -0.16, x1 = 0.16, y0 = H0 + 0.04, y1 = H0 + 0.48, z0 = -0.26, z1 = 0.26, LY = CAM_LOCAL.lens.y, HY = CAM_LOCAL.hub.y;
  rbox(add, teak, x0, x1, y0, y1, z0, z1, 0.012);
  for (const cx of [x0, x1]) for (const cy of [y0, y1]) for (const cz of [z0, z1]) rbox(add, brass, cx - 0.026, cx + 0.026, cy - 0.026, cy + 0.026, cz - 0.026, cz + 0.026, 0.008);
  for (const cx of [x0, x1]) for (const cz of [z0, z1]) rbox(add, brass, cx - 0.008, cx + 0.008, y0 + 0.03, y1 - 0.03, cz - 0.008, cz + 0.008, 0.003);
  rbox(add, deep, x0 - 0.008, x0 + 0.002, y0 + 0.06, y1 - 0.06, z0 + 0.06, z1 - 0.06, 0.004);    // the door on the left side
  add(new THREE.SphereGeometry(0.014, 8, 6), brass, mtx(x0 - 0.012, (y0 + y1) / 2, z1 - 0.1));
  // the lens panel, the brass barrel with its hood, the dark glass
  rbox(add, brass, -0.11, 0.11, LY - 0.11, LY + 0.11, z0 - 0.012, z0 + 0.002, 0.005);
  const barrel = latheGeo("yd_lens", [[0, 0], [0.06, 0], [0.06, 0.03], [0.05, 0.035], [0.05, 0.11], [0.066, 0.12], [0.07, 0.16], [0.058, 0.165], [0, 0.165]], 18);
  add(barrel, brass, mtxE(0, LY, z0 - 0.005, -Math.PI / 2, 0, 0));
  add(new THREE.CircleGeometry(0.052, 18), glass, mtxE(0, LY, z0 - 0.162, 0, Math.PI, 0));
  // the side finder (operator's left) and the footage dial (right)
  add(rodGeo([x0 - 0.03, y1 - 0.08, -0.16], [x0 - 0.03, y1 - 0.08, 0.12], 0.02, 0.02, 10), brass);
  rbox(add, brass, x0 - 0.02, x0, y1 - 0.11, y1 - 0.05, -0.06, 0.02, 0.004);
  add(new THREE.CylinderGeometry(0.04, 0.04, 0.012, 16), brass, mtxE(x1 + 0.006, y1 - 0.08, -0.12, 0, 0, Math.PI / 2));
  // the magazine on top: a teak box with rounded shoulders, a seam and two brass catches
  rbox(add, teak, -0.145, 0.145, y1, CAM_LOCAL.lid.y, -0.24, 0.24, 0.07, { seg: 3 });
  rbox(add, deep, -0.15, 0.15, y1 + 0.12, y1 + 0.135, -0.245, 0.245, 0.004);
  for (const cz of [-0.12, 0.12]) rbox(add, brass, x1 - 0.02, x1 + 0.004, y1 + 0.1, y1 + 0.16, cz - 0.02, cz + 0.02, 0.004);
  // the crank hub (fixed); the arm and handle go to crankPivot (pivot at the hub, arm hanging down at rest)
  add(new THREE.CylinderGeometry(0.03, 0.03, 0.04, 14), brass, mtxE(x1 + 0.02, HY, CAM_LOCAL.hub.z, 0, 0, Math.PI / 2));
  rbox(crankPivot, brass, 0.018, 0.038, -0.13, 0.02, -0.014, 0.014, 0.006);
  crankPivot(latheGeo("yd_crankKnob", [[0, 0], [0.02, 0], [0.022, 0.03], [0.018, 0.075], [0, 0.08]], 10), deep, mtxE(0.034, -0.115, 0, 0, 0, -Math.PI / 2));
};

// ---------------- the bungalow: lime-washed, teal louvred doors and shutters, a low verandah, deep Mangalore-tile eaves ----
/** facade at local z = 0 facing +z, x -w/2..w/2; ground floor + upper floor; a verandah of depth 2.2 in front */
export const bungalow = (f: Frame, w: number) => {
  const hw = w / 2, D = 7.5, PL = 0.6, G = 3.4, U = 2.9, vz = 2.2;
  const lime = M.lime(), teal = M.teal(), tf = M.tealFlat(), lou = M.louvre(), roof = M.roof(), plinth = M.plinth();
  const dark = lam("yd_inside", () => ({ color: "#4a4238" }), SURF.plaster);
  f.box(plinth, -hw - 0.25, 0, -D, hw + 0.25, PL, vz + 0.2, 3);
  f.box(lime, -hw, PL, -D, hw, PL + G + U, -0.25, 4);
  // ground floor: louvred double doors and windows
  const doors: Hole[] = [], wins: Hole[] = [];
  for (let x = -hw + 1.2; x < hw - 0.8; x += 2.4) (Math.round((x + hw) / 2.4) % 2 ? wins : doors).push({ x, y: PL + (doors.length + wins.length) % 2 * 0.7, w: 1.05, h: 2.35 });
  wins.forEach((h) => { h.y = PL + 0.75; h.h = 1.55; });
  f.geo(wallGeo(-hw, hw, PL, PL + G, [...doors, ...wins], 4), lime);
  for (const h of doors) opening(f, h, { reveal: lime, fill: lou, trim: tf }, 0.25, 0.09, 0.05, true);
  for (const h of wins) opening(f, h, { reveal: lime, fill: lou, trim: tf, sill: tf }, 0.25, 0.08, 0.05);
  // the verandah: teal posts with brackets, a beam, a low railing, a lean-to tile roof
  const ey = PL + 2.65;
  for (let i = 0; i <= Math.round(w / 2.4); i++) {
    const x = -hw + 0.2 + (i * (w - 0.4)) / Math.round(w / 2.4);
    f.ub(teal, x - 0.08, PL, vz - 0.16, x + 0.08, ey, vz);
    f.ub(tf, x - 0.12, PL, vz - 0.2, x + 0.12, PL + 0.12, vz + 0.04);
    for (const s of [-1, 1]) f.geo(bracketGeo(0.42, 0.34, 0.07), teal, x + s * 0.08, ey - 0.34, vz - 0.08, s < 0 ? Math.PI : 0);
    if (i < Math.round(w / 2.4)) railing(f, tf, x + 0.1, x + (w - 0.4) / Math.round(w / 2.4) - 0.1, vz - 0.08, PL, 0.72, 0.14);
  }
  f.ub(teal, -hw - 0.1, ey, vz - 0.2, hw + 0.1, ey + 0.18, vz + 0.02);
  f.box(lam("yd_vFloor", () => ({ color: "#c4b79c" }), SURF.stone), -hw, PL, -0.25, hw, PL + 0.02, vz, 3);
  roofPlane(f, roof, -hw - 0.3, hw + 0.3, vz + 0.75, ey + 0.05, -0.2, PL + G + 0.25);
  f.ub(tf, -hw - 0.3, ey - 0.05, vz + 0.7, hw + 0.3, ey + 0.1, vz + 0.78);
  // the upper floor: louvred windows with teal shutters folded open, a floor band, the deep main eaves on brackets
  const up: Hole[] = [];
  for (let x = -hw + 1.2; x < hw - 0.8; x += 2.4) up.push({ x, y: PL + G + 0.7, w: 0.95, h: 1.6, arch: 0.18 });
  const U0 = PL + G;
  f.offset(0, 0, -0.25).geo(wallGeo(-hw, hw, U0, U0 + U, up, 4), lime);
  for (const h of up) {
    const o = f.offset(0, 0, -0.25);
    opening(o, h, { reveal: lime, fill: dark, trim: tf, sill: tf }, 0.22, 0.08, 0.05);
    for (const s of [-1, 1]) o.ub(lou, h.x + s * (h.w / 2 + 0.08) - 0.24, h.y, 0.04, h.x + s * (h.w / 2 + 0.08) + 0.24, h.y + h.h - 0.12, 0.07);
  }
  f.ub(tf, -hw - 0.05, U0 - 0.05, -0.27, hw + 0.05, U0 + 0.12, -0.12);
  const EY = U0 + U, EZ = 1.35, RY = EY + 2.2;
  for (let x = -hw + 0.6; x <= hw - 0.5; x += 1.6) f.geo(bracketGeo(0.85, 0.55, 0.08), teal, x, EY - 0.55, -0.25, -Math.PI / 2);
  roofPlane(f, roof, -hw - 0.8, hw + 0.8, EZ, EY, -D / 2, RY);
  roofPlane(f, roof, hw + 0.8, -hw - 0.8, -D - EZ, EY, -D / 2, RY);
  f.ub(tf, -hw - 0.8, EY - 0.16, EZ - 0.04, hw + 0.8, EY + 0.04, EZ + 0.04);                         // the fascia
  f.geo(new THREE.CylinderGeometry(0.11, 0.11, w + 1.6, 10).rotateZ(Math.PI / 2), M.ridge(), 0, RY + 0.02, -D / 2);
  // gable ends (lime) with a small teal vent
  for (const s of [-1, 1]) {
    const tri = new THREE.Shape([new THREE.Vector2(-D / 2 - 0.25, 0), new THREE.Vector2(D / 2 + 0.25, 0), new THREE.Vector2(0, RY - EY - 0.1)]);
    f.geo(new THREE.ShapeGeometry(tri), lime, s * hw, EY, -D / 2, s * Math.PI / 2);
    f.ub(tf, s * hw - 0.05, EY + 0.7, -D / 2 - 0.25, s * hw + 0.05, EY + 1.1, -D / 2 + 0.25);
  }
};

// ---------------- neighbours (far, hazy): lime houses with Mangalore roofs; and a far clock tower ----------------
export const farHouse = (f: Frame, w: number, d: number, h: number, wall: string, roofCol: string) => {
  const wm = M.far(wall), roof = tileRoofMat(roofCol), tf = M.far("#5d8580");
  f.box(wm, -w / 2, 0, -d, w / 2, h, 0, 4);
  for (let x = -w / 2 + 0.9; x < w / 2 - 0.5; x += 1.8) for (const y of [h * 0.25, h * 0.66]) if (y + 1.2 < h) f.ub(tf, x - 0.32, y, 0, x + 0.32, y + 1.1, 0.06);
  const ry = h + d * 0.32;
  roofPlane(f, roof, -w / 2 - 0.6, w / 2 + 0.6, 0.7, h - 0.1, -d / 2, ry);
  roofPlane(f, roof, w / 2 + 0.6, -w / 2 - 0.6, -d - 0.7, h - 0.1, -d / 2, ry);
  for (const s of [-1, 1]) f.geo(new THREE.ShapeGeometry(new THREE.Shape([new THREE.Vector2(-d / 2, 0), new THREE.Vector2(d / 2, 0), new THREE.Vector2(0, ry - h)])), wm, s * w / 2, h - 0.05, -d / 2, s * Math.PI / 2);
};
export const clockTower = (add: AddFn, x: number, z: number, h: number) => {
  const body = M.far("#d6d2c6"), trim = M.far("#c3bfb2"), roof = M.far("#9fa3a6"), face = M.far("#eeebe2"), hand = M.far("#6d6f72");
  rbox(add, body, x - 1.6, x + 1.6, 0, h * 0.72, z - 1.6, z + 1.6, 0.05);
  for (const y of [h * 0.3, h * 0.55, h * 0.72]) rbox(add, trim, x - 1.8, x + 1.8, y - 0.25, y, z - 1.8, z + 1.8, 0.05);
  rbox(add, body, x - 1.45, x + 1.45, h * 0.72, h * 0.86, z - 1.45, z + 1.45, 0.05);
  add(new THREE.CircleGeometry(0.95, 24), face, mtx(x, h * 0.79, z + 1.47));
  add(new THREE.BoxGeometry(0.08, 0.7, 0.02), hand, mtxE(x + 0.12, h * 0.79 + 0.22, z + 1.5, 0, 0, -0.5));
  add(new THREE.BoxGeometry(0.08, 0.5, 0.02), hand, mtxE(x - 0.17, h * 0.79 + 0.1, z + 1.5, 0, 0, 1.1));
  rbox(add, trim, x - 1.7, x + 1.7, h * 0.86, h * 0.88, z - 1.7, z + 1.7, 0.03);
  add(new THREE.ConeGeometry(1.7, h * 0.12, 4).rotateY(Math.PI / 4), roof, mtx(x, h * 0.88 + h * 0.06, z));
  add(rodGeo([x, h * 1.0, z], [x, h * 1.06, z], 0.06, 0.03), hand);
};

// ---------------- cloth and rope pieces ----------------
/** a hanging cloth from a point (top centre) across local x rotated by yaw */
export const hang = (add: AddFn, mat: THREE.Material, p: V3, w: number, h: number, yaw: number, seed: number, folds = 3, dep = 0.03) =>
  add(clothGeo(w, h, folds, dep, { seed, segX: Math.max(8, folds * 6), segY: 8 }), mat, mtx(p[0], p[1], p[2], yaw));
export const seeded = (s: number) => rng(s);
