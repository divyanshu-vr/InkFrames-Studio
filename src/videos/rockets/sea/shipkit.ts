// Ship kit (owner SETS-WORLD): the helpers the procedural ship v2 (ship.ts) is built from, copied from the Colachel
// look-dev (src/videos/colachel_lab/ship_proc.ts, whose v1 VOC hull the user rejected; only the shared helpers came
// over): cached two-tone materials (M), plank-seam texture, palette, spars, ropes, sail / ratline textures, and the CPU
// cloth (sails and flags are deformed on the CPU every frame: the ink / AO pass renders world normals with an override
// material that cannot see vertex-shader displacement). Local frame: +z = bow, +y = up, waterline y = 0, metres.
import * as THREE from "three";
import { twoTone } from "../shade";
import { ctex } from "../paint";
import type { Surf } from "../shade";

/** what a ship gives the sea set: its root, half length / beam (m), waterline half-widths stern -> bow (HULL_N
 *  samples, the ocean's hull foam), a per-frame update (cloth) and, for Erebus, the rocket scuttle muzzles */
export type ShipLike = {
  root: THREE.Group;
  dims: { halfL: number; halfB: number };
  waterline: number[];
  update(t: number): void;
  /** rocket scuttle muzzles in ship space (Erebus) */
  scuttles?: { p: THREE.Vector3; n: THREE.Vector3 }[];
};

// ---------------- materials ----------------
const mats = new Map<string, THREE.Material>();
export const M = (key: string, p: THREE.MeshLambertMaterialParameters, s: Surf = {}) => {
  let m = mats.get(key);
  if (!m) { m = twoTone(new THREE.MeshLambertMaterial(p), 1, s); mats.set(key, m); }
  return m;
};
/** plank seams: white base, dark seam lines every 0.42 m (v), staggered butt joints, faint grain; 1 texture repeat = 4 m */
export const seamTex = (key: string, seam = 0.42, dark = "rgba(40,22,12,0.85)") => ctex("colSeam_" + key, 1024, 1024, (g, r) => {
  g.fillStyle = "#ffffff"; g.fillRect(0, 0, 1024, 1024);
  const px = 1024 / 4, rows = Math.round(4 / seam), ph = 1024 / rows;
  for (let i = 0; i < rows; i++) {
    const y = i * ph, shade = 0.9 + 0.1 * r();
    g.fillStyle = `rgba(${Math.round(255 * shade)},${Math.round(250 * shade)},${Math.round(245 * shade)},1)`; g.fillRect(0, y, 1024, ph);
    for (let k = 0; k < 14; k++) { g.fillStyle = "rgba(90,60,40,0.06)"; g.fillRect(r() * 1024, y + r() * ph, 60 + r() * 160, 2); }
    g.fillStyle = dark; g.fillRect(0, y, 1024, 3);
    let x = r() * 1.5 * px;
    while (x < 1024) { g.fillRect(x, y, 3, ph); x += px * (1.2 + r() * 0.9); }
  }
});
export const PAL = {
  white: "#e8ddc4", brown: "#7c4024", wale: "#221b17", green: "#2f7656", rail: "#2a1f19", red: "#b8322a", deck: "#d9b074",
  mast: "#c99a5c", yard: "#4f3322", sail: "#f3e9d0", gold: "#e3b23c", iron: "#2c2b2e", lion: "#c4362a", glass: "#1d3150",
  rope: "#2a1c14", top: "#5a3a26",
};

const V = (x: number, y: number, z: number) => new THREE.Vector3(x, y, z);
/** a cylinder between two points */
export const spar = (a: THREE.Vector3, b: THREE.Vector3, ra: number, rb: number, seg = 12) => {
  const d = b.clone().sub(a), len = d.length();
  const g = new THREE.CylinderGeometry(rb, ra, len, seg, 1, false);
  g.translate(0, len / 2, 0);
  const q = new THREE.Quaternion().setFromUnitVectors(V(0, 1, 0), d.normalize());
  g.applyQuaternion(q); g.translate(a.x, a.y, a.z);
  return g;
};
/** a rope: thin tube along a straight line with a little sag */
export const ropeGeo = (a: THREE.Vector3, b: THREE.Vector3, r: number, sag = 0.01) => {
  const mid = a.clone().lerp(b, 0.5); mid.y -= a.distanceTo(b) * sag;
  const c = new THREE.QuadraticBezierCurve3(a, mid, b);
  const g = new THREE.TubeGeometry(c, sag > 0.02 ? 8 : 3, r, 5, false);
  g.deleteAttribute("uv");
  return g;
};

// ---------------- painted textures ----------------
export const sailTex = () => ctex("colSail", 512, 512, (g, r) => {
  g.fillStyle = PAL.sail; g.fillRect(0, 0, 512, 512);
  for (let x = 0; x < 512; x += 30) { g.fillStyle = "rgba(120,96,60,0.28)"; g.fillRect(x, 0, 2, 512); g.fillStyle = "rgba(255,255,255,0.25)"; g.fillRect(x + 2, 0, 3, 512); }
  for (let i = 0; i < 70; i++) { g.fillStyle = "rgba(150,120,80,0.05)"; g.fillRect(r() * 512, r() * 512, 40 + r() * 80, 20 + r() * 50); }
  for (const y of [62, 118]) { g.fillStyle = "rgba(120,96,60,0.35)"; g.fillRect(0, y, 512, 3); for (let x = 10; x < 512; x += 22) g.fillRect(x, y - 6, 2, 14); }
  g.strokeStyle = "rgba(110,86,52,0.6)"; g.lineWidth = 8; g.strokeRect(4, 4, 504, 504);
});
export const ratTex = () => ctex("colRatline", 64, 64, (g) => {
  g.clearRect(0, 0, 64, 64); g.fillStyle = PAL.rope; g.fillRect(0, 28, 64, 8);
});

// ---------------- cloth (sails, flags) ----------------
export type Cloth = {
  mesh: THREE.Mesh; base: Float32Array; s: Float32Array; t: Float32Array; nw: number; nh: number;
  /** shape(s, t) -> displacement along `dir` (m) for this frame; dir in ship space */
  disp: (s: number, t: number, time: number) => number; dir: THREE.Vector3;
  /** extra: flags also move sideways along `side` */
  side?: THREE.Vector3; sdisp?: (s: number, t: number, time: number) => number;
};
export const clothGeo = (c: [THREE.Vector3, THREE.Vector3, THREE.Vector3, THREE.Vector3], nw: number, nh: number) => {
  // corners: 0 top-left, 1 top-right, 2 bottom-right, 3 bottom-left; s across (0 -> 1 = left -> right), t down
  const n = (nw + 1) * (nh + 1), pos = new Float32Array(n * 3), uv = new Float32Array(n * 2), S = new Float32Array(n), T = new Float32Array(n), idx: number[] = [];
  const a = V(0, 0, 0), b = V(0, 0, 0);
  for (let j = 0; j <= nh; j++) for (let i = 0; i <= nw; i++) {
    const s = i / nw, t = j / nh, k = j * (nw + 1) + i;
    a.copy(c[0]).lerp(c[1], s); b.copy(c[3]).lerp(c[2], s); a.lerp(b, t);
    pos.set([a.x, a.y, a.z], k * 3); uv.set([s, 1 - t], k * 2); S[k] = s; T[k] = t;
  }
  for (let j = 0; j < nh; j++) for (let i = 0; i < nw; i++) {
    const p = j * (nw + 1) + i, q = p + nw + 1;
    idx.push(p, q, p + 1, p + 1, q, q + 1);
  }
  const g = new THREE.BufferGeometry();
  g.setAttribute("position", new THREE.BufferAttribute(pos.slice(), 3)); g.setAttribute("uv", new THREE.BufferAttribute(uv, 2));
  g.setIndex(idx); g.computeVertexNormals();
  return { g, base: pos, S, T };
};
