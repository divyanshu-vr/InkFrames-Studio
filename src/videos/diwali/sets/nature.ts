// Cartoon plants for the street sets: coconut palms (curved ringed trunk, arching fronds cut out of a painted leaflet
// texture, so the ink pass outlines every leaflet like a drawn palm; coconut cluster), bougainvillea bushes and grass.
// All merged into the set's Batch (two-tone materials).
import * as THREE from "three";
import { Batch, lam, V } from "../build";
import { ctex, rng } from "../paint";

const TAU = Math.PI * 2;
const trunkTex = () => ctex("palmTrunk", 128, 256, (g) => {
  g.fillStyle = "#9c8a72"; g.fillRect(0, 0, 128, 256);
  for (let y = 0; y < 256; y += 32) { // leaf-scar rings (u along the trunk = canvas x... rings across v = canvas y)
    g.fillStyle = "rgba(70,55,40,0.55)"; g.fillRect(0, y, 128, 6);
    g.fillStyle = "rgba(255,240,215,0.25)"; g.fillRect(0, y + 6, 128, 4);
  }
  for (let i = 0; i < 60; i++) { g.fillStyle = "rgba(60,45,30,0.15)"; g.fillRect((i * 37) % 128, (i * 91) % 256, 3, 12); }
});
const frondTex = (k: number) => ctex("palmFrond" + k, 128, 512, (g) => {
  // u (canvas x): 0 at the midrib .. 1 at the leaflet tips; v (canvas y): along the frond (canvas top = tip)
  g.clearRect(0, 0, 128, 512);
  const base = ["#4c9a3a", "#58a640", "#468f36"][k % 3];
  for (let i = 0; i < 46; i++) {
    const y = 506 - i * 11;
    g.save(); g.translate(4, y); g.rotate(-0.62);
    const len = 128 * (0.95 + 0.05 * Math.sin(i * 1.7));
    const gr = g.createLinearGradient(0, 0, len, 0); gr.addColorStop(0, base); gr.addColorStop(1, "#7cc456");
    g.fillStyle = gr;
    g.beginPath(); g.moveTo(0, -4); g.quadraticCurveTo(len * 0.5, -7, len, 0); g.quadraticCurveTo(len * 0.5, 4, 0, 4); g.closePath(); g.fill();
    g.restore();
  }
  g.fillStyle = "#8a7a3a"; g.fillRect(0, 0, 9, 512); // midrib
});
/** one frond as a two-sided strip on each side of its midrib (u = 0 at the midrib), arching up then drooping */
const frondGeo = (L: number, W: number, droop: number, side: number) => {
  const n = 14, pos: number[] = [], uv: number[] = [], idx: number[] = [];
  for (let i = 0; i <= n; i++) {
    const s = i / n, x = L * s, y = L * (0.32 * s - droop * s * s);
    const w = (W * Math.pow(Math.sin(Math.PI * Math.min(1, s * 1.08)), 0.55) + 0.04) * (s < 0.06 ? s / 0.06 : 1);
    pos.push(x, y, 0, x, y - w * 0.5, side * w);
    uv.push(0, 1 - s, 1, 1 - s);
  }
  for (let i = 0; i < n; i++) { const a = i * 2; idx.push(a, a + 2, a + 1, a + 1, a + 2, a + 3); }
  const g = new THREE.BufferGeometry();
  g.setAttribute("position", new THREE.Float32BufferAttribute(pos, 3));
  g.setAttribute("uv", new THREE.Float32BufferAttribute(uv, 2));
  g.setIndex(side > 0 ? idx : idx.map((_, j) => idx[j - (j % 3) + [0, 2, 1][j % 3]]));
  g.computeVertexNormals();
  return g;
};
/** a coconut palm with its base at (x, 0, z), height h (m), leaning toward `lean` (rad yaw) by `tilt` */
export const palm = (b: Batch, x: number, z: number, h = 9, seed = 1, lean = 0, tilt = 0.12) => {
  const r = rng(seed * 31 + 7), U = (a: number, c: number) => a + (c - a) * r();
  const dir = V(Math.sin(lean), 0, Math.cos(lean));
  const top = V(x, 0, z).addScaledVector(dir, h * tilt).add(V(0, h, 0));
  const mid = V(x, 0, z).addScaledVector(dir, h * tilt * 0.25).add(V(0, h * 0.5, 0));
  const curve = new THREE.CatmullRomCurve3([V(x, -0.2, z), mid, top]);
  const tube = new THREE.TubeGeometry(curve, 16, 1, 8, false);
  // taper: scale each ring's radius from 0.2 at the base to 0.12 at the top
  const p = tube.attributes.position as THREE.BufferAttribute, uvA = tube.attributes.uv as THREE.BufferAttribute;
  const pts = curve.getSpacedPoints(16);
  for (let i = 0; i < p.count; i++) {
    const ring = Math.floor(i / 9), c = pts[Math.min(16, ring)], t = ring / 16, rad = 0.2 - 0.08 * t + (t < 0.06 ? 0.08 * (1 - t / 0.06) : 0);
    p.setXYZ(i, c.x + (p.getX(i) - c.x) * rad, c.y + (p.getY(i) - c.y) * rad, c.z + (p.getZ(i) - c.z) * rad);
    uvA.setXY(i, uvA.getY(i), uvA.getX(i) * h * 1.6);
  }
  tube.computeVertexNormals();
  b.add(tube, lam("palmTrunk", () => ({ map: trunkTex() })));
  // crown: a dark husk knob and a coconut cluster
  b.add(new THREE.SphereGeometry(0.26, 12, 8), lam("palmHusk", () => ({ color: "#6a6a34" })), new THREE.Matrix4().makeTranslation(top.x, top.y - 0.05, top.z));
  const nut = new THREE.SphereGeometry(0.11, 10, 8), nutM = lam("coconut", () => ({ color: "#8aa03a" })), nutM2 = lam("coconut2", () => ({ color: "#b08a3a" }));
  for (let i = 0; i < 6; i++) { const a = (i / 6) * TAU + r(); b.add(nut, i % 3 ? nutM : nutM2, new THREE.Matrix4().makeTranslation(top.x + Math.cos(a) * 0.22, top.y - 0.28 - 0.08 * (i % 2), top.z + Math.sin(a) * 0.22)); }
  // fronds
  const n = 11 + Math.floor(r() * 3), fm = [0, 1, 2].map((k) => lam("palmFrond" + k, () => ({ map: frondTex(k), alphaTest: 0.5, side: THREE.DoubleSide })));
  for (let i = 0; i < n; i++) {
    const yaw = (i / n) * TAU + U(-0.2, 0.2), L = U(3.2, 4.3), W = U(0.75, 0.95), droop = U(0.55, 0.95), pitch = U(-0.15, 0.35) - (i % 3 === 0 ? 0.25 : 0);
    const m = new THREE.Matrix4().compose(top.clone().add(V(0, 0.05, 0)), new THREE.Quaternion().setFromEuler(new THREE.Euler(0, yaw, pitch, "YZX")), V(1, 1, 1));
    const mat = fm[i % 3];
    b.add(frondGeo(L, W, droop, 1), mat, m);
    b.add(frondGeo(L, W, droop, -1), mat, m);
  }
  return top;
};

/** bougainvillea / hibiscus bush: clustered smooth balls, leaves with flower dabs */
const bushTex = (key: string, leaf: string, flower: string) => ctex("bush" + key, 256, 128, (g) => {
  g.fillStyle = leaf; g.fillRect(0, 0, 256, 128);
  for (let i = 0; i < 70; i++) {
    const x = (i * 53) % 256, y = (i * 29) % 128;
    for (const ox of [-256, 0, 256]) { g.fillStyle = flower; g.beginPath(); g.arc(x + ox, y, 6 + (i % 4), 0, TAU); g.fill(); }
  }
  for (let i = 0; i < 50; i++) { g.strokeStyle = "rgba(20,60,20,0.25)"; g.lineWidth = 2; g.beginPath(); g.arc((i * 71) % 256, (i * 41) % 128, 8, 3.6, 5.6); g.stroke(); }
});
export const bush = (b: Batch, x: number, z: number, s = 1, seed = 1, flower = "#d8287a", leaf = "#3f8a3a", y0 = 0) => {
  const r = rng(seed * 17 + 3), mat = lam("bush" + flower + leaf, () => ({ map: bushTex(flower + leaf, leaf, flower) }));
  const ball = new THREE.IcosahedronGeometry(1, 2);
  for (let i = 0; i < 6; i++) {
    const a = r() * TAU, d = 0.35 * s * r(), rad = s * (0.35 + 0.2 * r());
    b.add(ball, mat, new THREE.Matrix4().compose(V(x + Math.cos(a) * d, y0 + rad * 0.8 + 0.1 * r(), z + Math.sin(a) * d), new THREE.Quaternion(), V(rad, rad * 0.85, rad)));
  }
};
