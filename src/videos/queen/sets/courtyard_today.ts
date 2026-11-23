// COURTYARD TODAY (owner SETS-COURTYARD, phase B): the props of the "today" re-dress (shot 19b): a believable Indian
// building site (refs mc_01..mc_07). NO brand names, logos, numbers or writing anywhere (the WORK IN PROGRESS board in
// courtyard_kit.ts is the one approved exception). Builders take an AddFn (Batch) and world coordinates.
//   gasStove(...)      a single-burner steel gas stove with a saucepan on it; returns the burner's centre
//   gasFlame()         the burner's blue ring of flame (unlit, NOINK; animate .scale / visibility per frame)
//   cylinder(...)      a plain red gas cylinder (no print) and its orange hose to the stove
//   brickStack(...)    bricks stacked in criss-cross courses
//   looseBricks(...)   a few bricks lying about
//   sandHeap(...)      a heap of building sand
//   tasla(...), phawda(...)   the iron mortar pan and the hoe-shovel of every Indian site
//   sandbags(...)      a low row of filled sacks
//   wires(...)         sagging overhead cables
//   scooter(...)       a plain parked scooter (side view, no badge)
import * as THREE from "three";
import { V, lam, SURF, latheProfile } from "../build";
import { ctex } from "../paint";
import { NOINK } from "../ink";
import { rbox } from "./setsa_kit";
import type { AddFn } from "./setsa_kit";
import { blobGeo } from "./organic";
import { rodGeo, flat, brickMat } from "./courtyard_kit";
import type { V3 } from "./types";

const TAU = Math.PI * 2;
const UP = new THREE.Vector3(0, 1, 0);
const M4 = (x: number, y: number, z: number, yaw = 0, s = 1) => new THREE.Matrix4().compose(V(x, y, z), new THREE.Quaternion().setFromAxisAngle(UP, yaw), V(s, s, s));

export const TC = {
  steel: "#c3c6ca", steelDk: "#5a5f66", pan: "#9da2a8", red: "#c8322a", redDk: "#8e2420", hose: "#e07a2a",
  brick: "#b5553f", sand: "#c9b28c", sandDk: "#a8916c", iron: "#77736c", wood: "#8a6440", sack: "#cfc6b4",
  wire: "#26242a", scooter: "#3f7fa6", seat: "#2a2628", tyre: "#222024",
};

/** the gas stove (a steel box, one burner, a knob) with a saucepan of chai on it; base centre at (x, y0, z). Returns
 *  the centre of the burner (where the flame ring sits). */
export const gasStove = (add: AddFn, x: number, y0: number, z: number): V3 => {
  const steel = lam("cy_stoveSteel", () => ({ color: TC.steel }), SURF.silver), dark = flat("stoveDk", TC.steelDk, SURF.iron), pan = lam("cy_pan", () => ({ color: TC.pan }), SURF.silver);
  rbox(add, steel, x - 0.2, x + 0.2, y0, y0 + 0.09, z - 0.17, z + 0.17, 0.02, { seg: 2 });
  rbox(add, dark, x - 0.17, x + 0.17, y0 + 0.09, y0 + 0.095, z - 0.14, z + 0.14, 0.004);
  add(new THREE.CylinderGeometry(0.018, 0.018, 0.03, 10).rotateX(Math.PI / 2).translate(x + 0.13, y0 + 0.045, z + 0.18), dark); // knob
  add(new THREE.CylinderGeometry(0.06, 0.065, 0.025, 16).translate(x, y0 + 0.108, z), dark);                                 // burner
  for (let i = 0; i < 3; i++) { const a = (i / 3) * TAU + 0.3; add(rodGeo([x + Math.cos(a) * 0.05, y0 + 0.1, z + Math.sin(a) * 0.05], [x + Math.cos(a) * 0.12, y0 + 0.13, z + Math.sin(a) * 0.12], 0.008, 0.008, 5), dark); } // pan support
  // the saucepan (no lid), its handle to screen right
  add(latheProfile([[0, 0], [0.11, 0], [0.115, 0.01], [0.118, 0.1], [0.124, 0.105], [0.112, 0.105], [0.108, 0.012], [0, 0.012]], 24).translate(x, y0 + 0.135, z), pan);
  add(latheProfile([[0, 0], [0.105, 0], [0, 0.001]], 20).translate(x, y0 + 0.215, z), flat("chai", "#a8754a", SURF.glazed)); // the chai
  add(rodGeo([x + 0.11, y0 + 0.215, z], [x + 0.3, y0 + 0.24, z + 0.02], 0.012, 0.01, 6), dark);
  return [x, y0 + 0.125, z];
};
/** the burner's flame: a ring of small blue tongues with a pale core (unlit, NOINK); centred on its origin */
export const gasFlame = () => {
  const grp = new THREE.Group(), mat = new THREE.MeshBasicMaterial({ color: new THREE.Color(0.55, 0.85, 2.6), transparent: true, opacity: 0.85, depthWrite: false, fog: false });
  const core = new THREE.MeshBasicMaterial({ color: new THREE.Color(1.6, 1.4, 2.2), transparent: true, opacity: 0.7, depthWrite: false, fog: false });
  for (let i = 0; i < 12; i++) {
    const a = (i / 12) * TAU, m = new THREE.Mesh(new THREE.ConeGeometry(0.009, 0.035, 6).translate(0, 0.0175, 0), i % 2 ? mat : core);
    m.position.set(Math.cos(a) * 0.055, 0, Math.sin(a) * 0.055); m.rotation.z = -Math.cos(a) * 0.5; m.rotation.x = Math.sin(a) * 0.5;
    grp.add(m);
  }
  grp.traverse((o) => o.layers.set(NOINK));
  return grp;
};
/** a plain red gas cylinder (no print, no numbers) standing at (x, z), h tall, and a hose to `to` */
export const cylinder = (add: AddFn, x: number, z: number, h = 0.62, to?: V3) => {
  const red = lam("cy_cylRed", () => ({ color: TC.red }), SURF.lacquer), dk = flat("cylDk", TC.redDk, SURF.lacquer), steel = lam("cy_stoveSteel", () => ({ color: TC.steel }), SURF.silver);
  const r = h * 0.25;
  add(latheProfile([[0, 0], [r * 0.95, 0], [r, h * 0.04], [r, h * 0.12], [r * 1.02, h * 0.13], [r, h * 0.14], [r, h * 0.72], [r * 0.9, h * 0.8], [r * 0.6, h * 0.86], [r * 0.25, h * 0.88], [0, h * 0.88]], 28).translate(x, 0, z), red);
  add(new THREE.CylinderGeometry(r * 1.02, r * 1.02, h * 0.07, 24, 1, true).translate(x, h * 0.04, z), dk); // the foot ring
  // the collar (a ring with two openings) and the valve
  add(new THREE.TorusGeometry(r * 0.55, 0.012, 6, 20).rotateX(Math.PI / 2).translate(x, h * 0.97, z), red);
  for (const s of [-1, 1]) add(rodGeo([x + s * r * 0.55, h * 0.86, z], [x + s * r * 0.55, h * 0.97, z], 0.012, 0.012, 6), red);
  add(new THREE.CylinderGeometry(0.03, 0.035, 0.07, 12).translate(x, h * 0.92, z), steel);
  if (to) { // the hose, sagging along the ground
    const a = V(x, h * 0.93, z), b = V(...to), mid = a.clone().lerp(b, 0.5); mid.y = 0.02;
    const c = new THREE.CatmullRomCurve3([a, V(x + (b.x - x) * 0.15, h * 0.6, z + (b.z - z) * 0.15), V(x + (b.x - x) * 0.3, 0.03, z + (b.z - z) * 0.3), mid, V(b.x - (b.x - x) * 0.1, 0.03, b.z - (b.z - z) * 0.1), b]);
    add(new THREE.TubeGeometry(c, 40, 0.011, 6, false), flat("hose", TC.hose, SURF.lacquer));
  }
};
/** bricks stacked in criss-cross courses: footprint w (x) by d (z), `rows` courses; base centre (x, z) */
export const brickStack = (add: AddFn, x: number, z: number, w: number, d: number, rows: number, yaw = 0) => {
  const b = brickMat(), m = M4(x, 0, z, yaw), BL = 0.23, BW = 0.11, BH = 0.075;
  for (let j = 0; j < rows; j++) {
    const along = j % 2 === 0, y = j * BH;
    const nx = Math.max(1, Math.floor((along ? w : d) / (BL + 0.01))), nz = Math.max(1, Math.floor((along ? d : w) / (BW + 0.02)));
    for (let i = 0; i < nx; i++) for (let k = 0; k < nz; k++) {
      const u = (i - (nx - 1) / 2) * (BL + 0.01), v = (k - (nz - 1) / 2) * (BW + 0.02), jx = 0.006 * Math.sin(i * 7 + k * 3 + j);
      if (along) rbox(add, b, u - BL / 2 + jx, u + BL / 2 + jx, y, y + BH - 0.004, v - BW / 2, v + BW / 2, 0.008, { m, tile: 0.6 });
      else rbox(add, b, v - BW / 2, v + BW / 2, y, y + BH - 0.004, u - BL / 2 + jx, u + BL / 2 + jx, 0.008, { m, tile: 0.6 });
    }
  }
};
/** a few bricks lying about: [x, z, yaw, onEdge] */
export const looseBricks = (add: AddFn, list: [number, number, number, boolean][]) => {
  const b = brickMat();
  for (const [x, z, yaw, edge] of list) {
    const m = M4(x, 0, z, yaw);
    if (edge) rbox(add, b, -0.115, 0.115, 0, 0.11, -0.037, 0.037, 0.008, { m, tile: 0.6 });
    else rbox(add, b, -0.115, 0.115, 0, 0.075, -0.055, 0.055, 0.008, { m, tile: 0.6 });
  }
};
const sandTex = () => ctex("cySand", 256, 256, (g, r) => {
  g.fillStyle = TC.sand; g.fillRect(0, 0, 256, 256);
  for (let i = 0; i < 900; i++) { g.fillStyle = r() < 0.5 ? "rgba(120,100,70,0.25)" : "rgba(250,240,220,0.3)"; g.fillRect(r() * 256, r() * 256, 2, 2); }
});
/** a heap of sand (radius r, height h) */
export const sandHeap = (add: AddFn, x: number, z: number, r: number, h: number, seed = 1) => {
  add(blobGeo(r, h, seed, 0.1, 24).translate(x, 0, z), lam("cy_sand", () => ({ map: sandTex() }), SURF.plaster));
};
/** the tasla: a shallow round iron pan for carrying mortar */
export const tasla = (add: AddFn, x: number, z: number, tilt = 0, yaw = 0) => {
  const g = latheProfile([[0, 0], [0.16, 0.005], [0.26, 0.07], [0.28, 0.1], [0.27, 0.105], [0.25, 0.075], [0.15, 0.015], [0, 0.012]], 28);
  g.rotateZ(tilt).applyMatrix4(M4(x, 0.01, z, yaw));
  add(g, lam("cy_tasla", () => ({ color: TC.iron }), SURF.iron));
};
/** the phawda: a hoe-shovel lying on the ground, blade at (x, z), handle toward yaw */
export const phawda = (add: AddFn, x: number, z: number, yaw = 0) => {
  const m = M4(x, 0, z, yaw);
  rbox(add, lam("cy_tasla", () => ({ color: TC.iron }), SURF.iron), -0.13, 0.13, 0.005, 0.02, -0.11, 0.11, 0.005, { m });
  const h = rodGeo([0, 0.03, 0.08], [0, 0.07, 0.95], 0.017, 0.015, 8); h.applyMatrix4(m); add(h, flat("phawdaWood", TC.wood, SURF.wood));
};
/** a low row of filled sacks (sand bags), plain, no print */
export const sandbags = (add: AddFn, x: number, z: number, n = 3, yaw = 0) => {
  const m = M4(x, 0, z, yaw), sack = flat("sandbag", TC.sack, SURF.cloth);
  for (let i = 0; i < n; i++) rbox(add, sack, (i - (n - 1) / 2) * 0.46 - 0.22, (i - (n - 1) / 2) * 0.46 + 0.22, 0, 0.16, -0.17, 0.17, 0.07, { m, seg: 3 });
  if (n > 1) rbox(add, sack, -0.24, 0.24, 0.155, 0.3, -0.16, 0.16, 0.065, { m: m.clone().multiply(M4(0.05, 0, 0.01, 0.15)), seg: 3 });
};
/** sagging overhead cables between pairs of points (sag in m) */
export const wires = (add: AddFn, spans: [V3, V3, number][], r = 0.012) => {
  const mat = flat("wire", TC.wire, SURF.iron);
  for (const [a, b, sag] of spans) {
    const pts: THREE.Vector3[] = [];
    for (let i = 0; i <= 24; i++) { const u = i / 24, p = V(...a).lerp(V(...b), u); p.y -= sag * 4 * u * (1 - u); pts.push(p); }
    add(new THREE.TubeGeometry(new THREE.CatmullRomCurve3(pts), 48, r, 5, false), mat);
  }
};
/** a plain scooter (side view along x, front to -x), parked on its stand; base centre (x, z) */
export const scooter = (add: AddFn, x: number, z: number, yaw = 0) => {
  const m = M4(x, 0, z, yaw), body = lam("cy_scooter", () => ({ color: TC.scooter }), SURF.lacquer), seat = flat("scSeat", TC.seat, SURF.cloth), tyre = flat("tyre", TC.tyre, SURF.cloth), steel = lam("cy_stoveSteel", () => ({ color: TC.steel }), SURF.silver);
  const put = (g: THREE.BufferGeometry, mt: THREE.Material) => { g.applyMatrix4(m); add(g, mt); };
  for (const wx of [-0.55, 0.5]) { put(new THREE.TorusGeometry(0.16, 0.055, 10, 24).translate(wx, 0.21, 0), tyre); put(new THREE.CylinderGeometry(0.1, 0.1, 0.08, 16).rotateX(Math.PI / 2).translate(wx, 0.21, 0), steel); }
  // the rear body (a rounded cowl), the floorboard, the leg shield and the steering column
  put(new THREE.SphereGeometry(0.34, 20, 14).scale(1.25, 0.72, 0.62).translate(0.42, 0.42, 0), body);
  rbox(add, body, -0.35, 0.2, 0.2, 0.27, -0.16, 0.16, 0.04, { m });
  rbox(add, body, -0.52, -0.4, 0.22, 0.85, -0.2, 0.2, 0.05, { m: m.clone().multiply(new THREE.Matrix4().makeRotationZ(-0.18)), seg: 2 });
  put(rodGeo([-0.55, 0.36, 0], [-0.62, 1.0, 0], 0.03, 0.028, 8), steel);
  put(new THREE.SphereGeometry(0.17, 16, 10).scale(1.2, 0.6, 0.9).translate(-0.56, 0.24, 0), body); // the front mudguard
  rbox(add, body, -0.72, -0.5, 0.94, 1.04, -0.32, 0.32, 0.03, { m });                                // handlebar cowl
  for (const s of [-1, 1]) put(rodGeo([-0.62, 1.0, s * 0.3], [-0.6, 1.01, s * 0.42], 0.016, 0.016, 6), seat);
  put(new THREE.SphereGeometry(0.06, 12, 8).scale(0.6, 1, 1).translate(-0.74, 0.99, 0), lam("cy_lamp", () => ({ color: "#e8e4d8" }), SURF.glazed)); // headlamp
  rbox(add, seat, 0.08, 0.72, 0.66, 0.76, -0.15, 0.15, 0.05, { m, seg: 2 });
};
