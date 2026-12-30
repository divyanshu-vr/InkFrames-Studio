// TEA KIT: the props and painted surfaces of the Grant Road eating house (1912), used by sets/tea.ts.
// Palette (VISUAL_REFS "tea shop"): #6B4A2F dark wood, #D8A04A brass, #B8412F rust-red cloth, #EFE3C8 marble, #2A211C
// shadow; whitewash with a blue-green dado; the lane outside in pale plaster (#DDD7D6 / #C5C8BE), green shutters #4F7A6B.
// Period: cups and saucers, brass tumblers, glass JARS (no glass tumblers), no electric light, no writing anywhere.
import * as THREE from "three";
import { lam, SURF, latheProfile, surfMat } from "../build";
import { ctex, limePlasterHD, slabsHD, fabricHD } from "../paint";
import { mtx, mtxE, rbox, type AddFn } from "./setsa_kit";
import { woodMat } from "./arch";
import type { Pen } from "../toon";
import type { V3 } from "./types";

// ---------------- materials ----------------
export const TM = {
  teak: () => woodMat("tea_teak", "#6b4a2f"),
  teakDk: () => woodMat("tea_teakDk", "#4a3424"),
  plank: () => woodMat("tea_plank", "#5a4030"),
  brass: () => lam("tea_brass", () => ({ color: "#d8a04a" }), SURF.brass),
  brassDk: () => lam("tea_brassDk", () => ({ color: "#b8863a" }), SURF.brass),
  copper: () => lam("tea_copper", () => ({ color: "#b8683c" }), SURF.copper),
  iron: () => lam("tea_iron", () => ({ color: "#2a211c" }), SURF.iron),
  tin: () => lam("tea_tin", () => ({ color: "#8f928c" }), SURF.iron),
  china: () => lam("tea_china", () => ({ color: "#f2eee4" }), SURF.glazed),
  rim: () => lam("tea_rim", () => ({ color: "#3d5f8a" }), SURF.glazed),
  coal: () => lam("tea_coalHeap", () => ({ color: "#231b17" }), SURF.stone),
  wicker: () => lam("tea_wicker", () => ({ color: "#8a6a42" }), SURF.wood),
  leaf: () => lam("tea_leaf", () => ({ color: "#4c7a3a", side: THREE.DoubleSide }), SURF.foliage),
  marigold: () => lam("tea_marigold", () => ({ color: "#e8902a" }), SURF.cloth),
  string: () => lam("tea_string", () => ({ color: "#d9c8a4" }), SURF.cloth),
  wash: () => surfMat("tea_wash", limePlasterHD("tea_wash", "#ebe6da", { stain: 0.8, cracks: 0.6 }), SURF.plaster),
  dado: () => surfMat("tea_dado", limePlasterHD("tea_dado", "#5e8c81", { stain: 0.7 }), SURF.paint),
  stove: () => surfMat("tea_stove", limePlasterHD("tea_stove", "#a39a8c", { stain: 1.6, cracks: 1 }), SURF.plaster),
  floor: () => surfMat("tea_floor", slabsHD("tea_floor", ["#958b78", "#8b816f", "#9e9481", "#91877a"], "#686052", { n: 3 }), SURF.stone),
  street: () => surfMat("tea_street", slabsHD("tea_street", ["#c4b69c", "#bbad92", "#cdbfa5", "#b5a88e"], "#a0927a", { n: 2 }), SURF.stone),
  stone: () => surfMat("tea_stone", slabsHD("tea_stone", ["#b3ab9c", "#aaa293", "#bab2a4", "#a59d8e"], "#857d6f", { n: 2 }), SURF.stone),
  rust: () => surfMat("tea_rust", fabricHD("tea_rust", "check", ["#b8412f", "#93301f", "#d9a77c", "#b8412f"]), SURF.cloth, [1, 1], { side: THREE.DoubleSide }),
  marble: () => lam("tea_marble", () => ({ map: marbleTex() }), { rough: 0.3, spec: 0.04 }),
};

// ---------------- painted textures ----------------
const marbleTex = () => ctex("tea_marbleT", 512, 512, (g, r) => {
  g.fillStyle = "#efe3c8"; g.fillRect(0, 0, 512, 512);
  for (let i = 0; i < 40; i++) { // soft clouding
    const x = r() * 512, y = r() * 512, rad = 40 + r() * 90, gr = g.createRadialGradient(x, y, 0, x, y, rad);
    gr.addColorStop(0, `rgba(${r() < 0.5 ? "214,200,176" : "248,240,222"},0.35)`); gr.addColorStop(1, "rgba(0,0,0,0)");
    g.fillStyle = gr; g.fillRect(x - rad, y - rad, rad * 2, rad * 2);
  }
  for (let i = 0; i < 7; i++) { // grey-brown veins
    g.strokeStyle = `rgba(120,104,88,${0.18 + r() * 0.2})`; g.lineWidth = 1 + r() * 2.2;
    g.beginPath(); let x = r() * 512, y = 0; g.moveTo(x, y);
    while (y < 512) { const nx = x + (r() - 0.5) * 70, ny = y + 30 + r() * 50; g.quadraticCurveTo(x + (r() - 0.5) * 60, (y + ny) / 2, nx, ny); x = nx; y = ny; }
    g.stroke();
  }
});
type JarKind = "biscuit" | "pink" | "laddoo" | "rusk" | "peda";
const jarTex = (kind: JarKind) => ctex("tea_jar_" + kind, 256, 256, (g, r) => {
  g.fillStyle = "#b9c4bf"; g.fillRect(0, 0, 256, 256); // empty glass (greenish)
  const y0 = 60, y1 = 205; // contents band (v 0.2 .. 0.77)
  const base: Record<JarKind, string> = { biscuit: "#c99556", pink: "#d99a9a", laddoo: "#e2a640", rusk: "#b9834a", peda: "#d8c3a0" };
  g.fillStyle = base[kind]; g.fillRect(0, y0, 256, y1 - y0);
  for (let i = 0; i < 70; i++) {
    const x = r() * 256, y = y0 + 6 + r() * (y1 - y0 - 12);
    if (kind === "biscuit") { g.fillStyle = r() < 0.5 ? "#dcae6c" : "#b98446"; g.beginPath(); g.ellipse(x, y, 16, 6, 0, 0, Math.PI * 2); g.fill(); }
    else if (kind === "rusk") { g.fillStyle = r() < 0.5 ? "#d09a5a" : "#a8743e"; g.fillRect(x - 14, y - 5, 28, 10); }
    else { g.fillStyle = kind === "pink" ? (r() < 0.5 ? "#e8b0b0" : "#c98484") : kind === "laddoo" ? (r() < 0.5 ? "#efb94e" : "#d4922c") : (r() < 0.5 ? "#e8d6b4" : "#c4ab84");
      g.beginPath(); g.arc(x, y, 9, 0, Math.PI * 2); g.fill(); }
  }
  g.fillStyle = "rgba(255,255,255,0.32)"; g.fillRect(60, 0, 14, 256); g.fillRect(84, 0, 4, 256); // glass highlights
  g.fillStyle = "rgba(255,255,255,0.14)"; g.fillRect(190, 0, 8, 256);
});
/** a framed print of the period with NO sacred subject (main, 2026-11-23: nothing sacred as set dressing): a sailing
 *  ship on Bombay harbour under a sunset sky, no lettering */
const pictureTex = () => ctex("tea_pictureT", 256, 320, (g) => {
  const sky = g.createLinearGradient(0, 0, 0, 200); sky.addColorStop(0, "#5b7fa6"); sky.addColorStop(0.65, "#e8b87a"); sky.addColorStop(1, "#f0cf96");
  g.fillStyle = sky; g.fillRect(0, 0, 256, 200);
  const sea = g.createLinearGradient(0, 200, 0, 320); sea.addColorStop(0, "#3f6f86"); sea.addColorStop(1, "#24485c");
  g.fillStyle = sea; g.fillRect(0, 200, 256, 120);
  g.fillStyle = "#f6dfa8"; g.beginPath(); g.arc(196, 176, 20, 0, Math.PI * 2); g.fill(); // low sun
  g.fillStyle = "#4b5a5e"; g.fillRect(0, 186, 256, 14); // the far shore
  g.fillStyle = "#3a2a1f"; g.beginPath(); g.moveTo(66, 236); g.lineTo(190, 236); g.lineTo(172, 256); g.lineTo(82, 256); g.closePath(); g.fill(); // hull
  g.fillRect(126, 108, 4, 130); // mast
  g.fillStyle = "#f3ead6"; g.beginPath(); g.moveTo(132, 112); g.lineTo(184, 226); g.lineTo(132, 226); g.closePath(); g.fill(); // sail
  g.beginPath(); g.moveTo(124, 128); g.lineTo(84, 226); g.lineTo(124, 226); g.closePath(); g.fill();
  g.strokeStyle = "rgba(246,223,168,0.5)"; g.lineWidth = 2; for (let i = 0; i < 6; i++) { g.beginPath(); g.moveTo(150 + i * 6, 262 + i * 9); g.lineTo(196 + i * 5, 262 + i * 9); g.stroke(); }
  g.fillStyle = "rgba(40,30,20,0.25)"; g.fillRect(0, 300, 256, 20);
});
/** an awning canvas: broad rust / cream stripes with a sun-faded weave */
export const awningMat = (key: string, a: string, b: string) => lam("tea_awn_" + key, () => ({
  side: THREE.DoubleSide,
  map: ctex("tea_awnT_" + key, 256, 128, (g, r) => {
    for (let i = 0; i < 8; i++) { g.fillStyle = i % 2 ? b : a; g.fillRect(i * 32, 0, 32, 128); }
    for (let i = 0; i < 500; i++) { g.fillStyle = `rgba(255,250,235,${r() * 0.08})`; g.fillRect(r() * 256, r() * 128, 2 + r() * 6, 1); }
  }),
}), SURF.cloth);

// ---------------- props ----------------
/** the big brass kettle (base at y), spout to +x; returns the spout tip (for the steam) */
export const kettle = (add: AddFn, x: number, y: number, z: number): V3 => {
  const B = TM.brass();
  add(latheProfile([[0, 0], [0.12, 0], [0.155, 0.02], [0.172, 0.08], [0.168, 0.15], [0.142, 0.21], [0.094, 0.252], [0.058, 0.268],
    [0.058, 0.29], [0.072, 0.296], [0.04, 0.31], [0, 0.312]], 36), B, mtx(x, y, z));
  add(new THREE.SphereGeometry(0.026, 12, 8), TM.brassDk(), mtx(x, y + 0.33, z)); // lid knob
  add(new THREE.TorusGeometry(0.12, 0.011, 6, 20, Math.PI), TM.brassDk(), mtx(x, y + 0.255, z)); // the handle over the top
  const a = new THREE.Vector3(x + 0.13, y + 0.1, z), b = new THREE.Vector3(x + 0.29, y + 0.25, z);
  const sp = new THREE.CylinderGeometry(0.012, 0.03, a.distanceTo(b), 10, 1);
  sp.applyMatrix4(new THREE.Matrix4().compose(a.clone().add(b).multiplyScalar(0.5),
    new THREE.Quaternion().setFromUnitVectors(new THREE.Vector3(0, 1, 0), b.clone().sub(a).normalize()), new THREE.Vector3(1, 1, 1)));
  add(sp, B);
  return [b.x, b.y, b.z];
};
/** a copper cooking pot (degchi) with a tinned lip */
export const degchi = (add: AddFn, x: number, y: number, z: number, s = 1) => {
  add(latheProfile([[0, 0], [0.1, 0], [0.122, 0.03], [0.128, 0.12], [0.112, 0.17], [0.12, 0.18], [0.1, 0.178], [0, 0.17]].map(([r, h]) => [r * s, h * s] as [number, number]), 28), TM.copper(), mtx(x, y, z));
};
/** a brass water pot (lota / ghada shape) of height h */
export const brassPot = (add: AddFn, x: number, y: number, z: number, h: number, mat = TM.brass()) => {
  add(latheProfile([[0, 0], [0.22 * h, 0.01 * h], [0.42 * h, 0.18 * h], [0.47 * h, 0.4 * h], [0.4 * h, 0.6 * h], [0.22 * h, 0.74 * h], [0.18 * h, 0.84 * h],
    [0.26 * h, 0.97 * h], [0.28 * h, h], [0, 0.98 * h]], 28), mat, mtx(x, y, z));
};
export const thaliStack = (add: AddFn, x: number, y: number, z: number, n: number, r = 0.15) => {
  const g = latheProfile([[0, 0], [r * 0.85, 0.002], [r * 0.96, 0.012], [r, 0.026], [r * 0.97, 0.028], [r * 0.9, 0.012], [0, 0.01]], 30);
  for (let i = 0; i < n; i++) add(g, TM.brass(), mtx(x + (i % 2) * 0.004, y + i * 0.012, z));
};
const CUP: [number, number][] = [[0, 0], [0.024, 0], [0.03, 0.005], [0.036, 0.02], [0.04, 0.046], [0.042, 0.058], [0.038, 0.058], [0.034, 0.03], [0, 0.014]];
const SAUCER: [number, number][] = [[0, 0], [0.034, 0], [0.06, 0.008], [0.072, 0.017], [0.068, 0.019], [0.05, 0.012], [0, 0.009]];
/** china cups, upside down on the shelf (handle to the side), with the blue rim line */
export const cupDown = (add: AddFn, x: number, y: number, z: number, yaw = 0) => {
  const g = latheProfile(CUP, 20); g.rotateX(Math.PI); g.translate(0, 0.058, 0);
  add(g, TM.china(), mtx(x, y, z, yaw));
  add(new THREE.TorusGeometry(0.04, 0.0025, 4, 20), TM.rim(), mtxE(x, y + 0.004, z, Math.PI / 2, yaw, 0));
  add(new THREE.TorusGeometry(0.016, 0.004, 5, 10), TM.china(), mtxE(x + Math.cos(yaw) * 0.043, y + 0.03, z - Math.sin(yaw) * 0.043, 0, yaw, 0));
};
export const saucers = (add: AddFn, x: number, y: number, z: number, n: number) => {
  const g = latheProfile(SAUCER, 24);
  for (let i = 0; i < n; i++) add(g, TM.china(), mtx(x, y + i * 0.01, z));
  add(new THREE.TorusGeometry(0.07, 0.0025, 4, 24), TM.rim(), mtxE(x, y + (n - 1) * 0.01 + 0.018, z, Math.PI / 2, 0, 0));
};
export const tumbler = (add: AddFn, x: number, y: number, z: number) =>
  add(latheProfile([[0, 0], [0.03, 0], [0.035, 0.095], [0.032, 0.095], [0.027, 0.007], [0, 0.007]], 18), TM.brass(), mtx(x, y, z));
/** a glass sweet / biscuit jar with a brass lid; the contents are painted on the glass */
export const sweetJar = (add: AddFn, kind: JarKind, x: number, y: number, z: number, h = 0.24) => {
  const P: [number, number][] = [[0, 0], [0.07, 0], [0.076, 0.012], [0.076, h * 0.84], [0.062, h * 0.92], [0.052, h * 0.95], [0, h * 0.95]];
  let L = 0; for (let i = 1; i < P.length; i++) L += Math.hypot(P[i][0] - P[i - 1][0], P[i][1] - P[i - 1][1]);
  add(latheProfile(P, 24, L), lam("tea_jarM_" + kind, () => ({ map: jarTex(kind) }), SURF.glazed), mtx(x, y, z, 0.6));
  add(latheProfile([[0, 0], [0.058, 0], [0.06, 0.018], [0.036, 0.03], [0.014, 0.044], [0.02, 0.052], [0, 0.056]], 20), TM.brass(), mtx(x, y + h * 0.94, z));
};
/** a galvanised iron pail with a wire handle */
export const pail = (add: AddFn, x: number, y: number, z: number) => {
  add(latheProfile([[0, 0], [0.1, 0], [0.13, 0.27], [0.135, 0.28], [0.125, 0.28], [0.095, 0.02], [0, 0.02]], 26), TM.tin(), mtx(x, y, z));
  add(new THREE.TorusGeometry(0.13, 0.004, 4, 20, Math.PI), TM.iron(), mtxE(x, y + 0.28, z, 0.5, 0.4, 0));
};
/** a low wooden stool (pidha) */
export const stool = (add: AddFn, x0: number, x1: number, z0: number, z1: number, h = 0.24) => {
  const W = TM.teak();
  rbox(add, W, x0, x1, h - 0.04, h, z0, z1, 0.01);
  for (const [x, z] of [[x0 + 0.04, z0 + 0.04], [x1 - 0.04, z0 + 0.04], [x0 + 0.04, z1 - 0.04], [x1 - 0.04, z1 - 0.04]]) rbox(add, W, x - 0.022, x + 0.022, 0, h - 0.04, z - 0.022, z + 0.022, 0.006);
};
/** a wicker coal basket heaped with coal */
export const coalBasket = (add: AddFn, x: number, y: number, z: number) => {
  add(latheProfile([[0, 0], [0.12, 0], [0.16, 0.14], [0.165, 0.16], [0.15, 0.16], [0.11, 0.02], [0, 0.02]], 22), TM.wicker(), mtx(x, y, z));
  add(new THREE.SphereGeometry(0.15, 14, 6, 0, Math.PI * 2, 0, Math.PI / 2).scale(1, 0.45, 1), TM.coal(), mtx(x, y + 0.12, z));
};
/** a garland of marigolds sagging between two points */
export const garland = (add: AddFn, a: V3, b: V3, sag: number, n: number, r = 0.016) => {
  const g = new THREE.SphereGeometry(r, 7, 5);
  for (let i = 0; i <= n; i++) { const u = i / n; add(g, TM.marigold(), mtx(a[0] + (b[0] - a[0]) * u, a[1] + (b[1] - a[1]) * u - sag * Math.sin(Math.PI * u), a[2] + (b[2] - a[2]) * u)); }
};
/** a toran: mango leaves hanging from a string sagging between two points */
export const toran = (add: AddFn, a: V3, b: V3, sag: number, n: number) => {
  const s = new THREE.Shape(); s.moveTo(0, 0); s.quadraticCurveTo(0.024, -0.05, 0, -0.13); s.quadraticCurveTo(-0.024, -0.05, 0, 0);
  const leaf = new THREE.ShapeGeometry(s, 4);
  for (let i = 0; i <= n; i++) {
    const u = i / n, x = a[0] + (b[0] - a[0]) * u, y = a[1] + (b[1] - a[1]) * u - sag * Math.sin(Math.PI * u), z = a[2] + (b[2] - a[2]) * u;
    add(leaf, TM.leaf(), mtxE(x, y, z + 0.01, 0.15, 0, (i % 3 - 1) * 0.12));
    if (i < n) { // the string, as short rods
      const u2 = (i + 1) / n, x2 = a[0] + (b[0] - a[0]) * u2, y2 = a[1] + (b[1] - a[1]) * u2 - sag * Math.sin(Math.PI * u2);
      const len = Math.hypot(x2 - x, y2 - y), c = new THREE.CylinderGeometry(0.004, 0.004, len, 4);
      c.rotateZ(Math.PI / 2 - Math.atan2(y2 - y, x2 - x)); c.translate((x + x2) / 2, (y + y2) / 2, z);
      add(c, TM.string());
    }
  }
};
/** the framed harbour print, centred at (x, y) on a wall facing +z (no garland: a garland marks a sacred picture) */
export const framedPicture = (add: AddFn, x: number, y: number, z: number) => {
  const F = TM.teakDk();
  rbox(add, F, x - 0.15, x + 0.15, y - 0.18, y + 0.18, z, z + 0.03, 0.008);
  add(new THREE.PlaneGeometry(0.24, 0.3), lam("tea_picture", () => ({ map: pictureTex() }), SURF.lacquer), mtx(x, y, z + 0.032));
};
export { mtx, mtxE };

// ---------------- the passers-by (faceless, soft in the lens blur) ----------------
/** a walking townsman (white dhoti and kurta, ochre turban, a bundle) or a woman (green sari, brass pot on the hip),
 *  drawn facing +x at stride phase ph (0..3); the card is 1 x 2 units (128 x 256 px) */
export const drawWalker = (p: Pen, kind: number, ph: number, flip: boolean) => {
  const g = p.g; g.save();
  if (flip) { g.translate(128, 0); g.scale(-1, 1); }
  const s = [0.0, 0.5, 1.0, 0.5][ph] * (ph === 3 ? -1 : 1), bob = ph % 2 ? 3 : 0;
  const skin = "#8e5f40";
  if (kind === 0) {
    g.fillStyle = "#e9e3d5"; // dhoti legs
    g.beginPath(); g.moveTo(52, 150 + bob); g.lineTo(40 + 22 * s, 246); g.lineTo(56 + 22 * s, 246); g.lineTo(66, 160 + bob); g.fill();
    g.beginPath(); g.moveTo(62, 150 + bob); g.lineTo(70 - 22 * s, 246); g.lineTo(86 - 22 * s, 246); g.lineTo(80, 150 + bob); g.fill();
    g.fillStyle = skin; g.fillRect(42 + 22 * s, 242, 14, 6); g.fillRect(72 - 22 * s, 242, 14, 6);
    g.fillStyle = "#f2ede2"; g.beginPath(); g.ellipse(64, 118 + bob, 24, 46, 0, 0, Math.PI * 2); g.fill(); // kurta
    g.fillStyle = "#dcd4c4"; g.beginPath(); g.ellipse(64 + 14 * s, 120 + bob, 7, 30, -0.2 * s, 0, Math.PI * 2); g.fill(); // arm
    g.fillStyle = skin; g.beginPath(); g.arc(66, 58 + bob, 15, 0, Math.PI * 2); g.fill();
    g.fillStyle = "#c98a3a"; g.beginPath(); g.ellipse(64, 46 + bob, 19, 12, 0, 0, Math.PI * 2); g.fill(); // turban
    g.fillStyle = "#9a7a58"; g.beginPath(); g.ellipse(46, 76 + bob, 18, 13, -0.3, 0, Math.PI * 2); g.fill(); // bundle on the shoulder
  } else {
    g.fillStyle = "#4f7a6b"; // sari
    g.beginPath(); g.moveTo(44, 110 + bob); g.quadraticCurveTo(34 + 10 * s, 200, 36 + 8 * s, 246); g.lineTo(92 - 8 * s, 246); g.quadraticCurveTo(94, 200, 84, 110 + bob); g.fill();
    g.fillStyle = skin; g.fillRect(44 + 10 * s, 242, 12, 6); g.fillRect(74 - 10 * s, 242, 12, 6);
    g.fillStyle = "#c8573f"; g.beginPath(); g.ellipse(64, 98 + bob, 21, 30, 0, 0, Math.PI * 2); g.fill(); // blouse and pallu
    g.fillStyle = "#4f7a6b"; g.beginPath(); g.moveTo(48, 72 + bob); g.lineTo(86, 120 + bob); g.lineTo(80, 70 + bob); g.fill();
    g.fillStyle = "#d8a04a"; g.beginPath(); g.arc(90, 122 + bob, 17, 0, Math.PI * 2); g.fill(); // brass pot on the hip
    g.fillStyle = skin; g.beginPath(); g.arc(64, 52 + bob, 14, 0, Math.PI * 2); g.fill();
    g.fillStyle = "#2a211c"; g.beginPath(); g.arc(62, 47 + bob, 14, Math.PI * 0.9, Math.PI * 2.05); g.fill(); g.beginPath(); g.arc(50, 50 + bob, 7, 0, Math.PI * 2); g.fill();
  }
  g.restore();
};
