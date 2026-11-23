// Cartoon plants for the street sets: coconut palms (curved ringed trunk, arching fronds cut out of a painted leaflet
// texture, so the ink pass outlines every leaflet like a drawn palm; coconut cluster), bougainvillea bushes and grass.
// All merged into the set's Batch (two-tone materials).
import * as THREE from "three";
import { Batch, lam, V } from "../build";
import { ctex, rng } from "../paint";
import { twoTone } from "../shade";
import { fbm } from "./organic";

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

// ======================================================================================================
// Indian village trees (SETS-B): neem (dense dark rounded crown), pipal (broad bright crown, fluted trunk), babul
// (thorny acacia of the dry plain, flat umbrella crown). Trunk and branches are tapered tubes; crowns are clusters of
// smooth lobes with a painted leaf texture (light crown, darker belly, leaf dabs), so the two-tone sun gives every
// lobe a lit cap and the ink draws clean lobe outlines like the reference's storybook trees.
// ======================================================================================================
export type TreeKind = "neem" | "pipal" | "babul" | "mango" | "banyan";
/** species design (fractions of the tree height h): crown = a few big overlapping leaf CLUMPS (3-6) at the ends of
 *  visible branches; leaf = warm olive [top, mid, bottom]; the silhouettes differ:
 *    neem   - an open, rounded crown of 5 feathery clumps on a forked trunk
 *    pipal  - a tall broad crown, 6 clumps rising to a pointed top, a pale fluted trunk with spreading limbs
 *    mango  - a dense low dome, 4 heavy dark clumps almost touching the ground line, short thick trunk
 *    banyan - a very wide flat crown of 6 clumps in one layer, prop roots dropping from the limbs
 *    babul  - a thin flat umbrella of 4 squashed clumps on a crooked dark trunk */
type Spec = { leaf: [string, string, string]; bark: string; trunkH: number; trunkR: number; feather: number;
  clumps: [number, number, number, number][] /* [angle (turns), radius out (x h), height (x h), size (x h)] */; flat: number };
const TREE: Record<TreeKind, Spec> = {
  neem: { leaf: ["#969c60", "#6e7842", "#55633c"], bark: "#6c5c4c", trunkH: 0.4, trunkR: 0.04, feather: 0.2, flat: 0.86,
    clumps: [[0.0, 0.0, 0.82, 0.2], [0.1, 0.19, 0.64, 0.17], [0.32, 0.2, 0.6, 0.16], [0.55, 0.18, 0.66, 0.17], [0.78, 0.21, 0.58, 0.15]] },
  pipal: { leaf: ["#a0a466", "#76804a", "#5a683e"], bark: "#958a7a", trunkH: 0.36, trunkR: 0.055, feather: 0.12, flat: 0.82,
    clumps: [[0.0, 0.02, 0.9, 0.15], [0.05, 0.2, 0.7, 0.17], [0.26, 0.26, 0.56, 0.16], [0.48, 0.2, 0.74, 0.16], [0.68, 0.27, 0.55, 0.15], [0.88, 0.17, 0.62, 0.15]] },
  mango: { leaf: ["#7a864c", "#55663a", "#405030"], bark: "#5c4a3a", trunkH: 0.28, trunkR: 0.06, feather: 0.08, flat: 0.74,
    clumps: [[0.0, 0.0, 0.66, 0.27], [0.15, 0.22, 0.47, 0.23], [0.48, 0.24, 0.45, 0.22], [0.8, 0.22, 0.5, 0.22]] },
  banyan: { leaf: ["#8e965a", "#667440", "#4e5c36"], bark: "#7c7062", trunkH: 0.36, trunkR: 0.07, feather: 0.1, flat: 0.62,
    clumps: [[0.0, 0.0, 0.66, 0.2], [0.08, 0.36, 0.6, 0.18], [0.27, 0.42, 0.56, 0.17], [0.47, 0.38, 0.6, 0.18], [0.66, 0.42, 0.55, 0.17], [0.86, 0.37, 0.58, 0.18]] },
  babul: { leaf: ["#a2a26e", "#7a8252", "#5e6844"], bark: "#4e3e34", trunkH: 0.6, trunkR: 0.035, feather: 0.22, flat: 0.42,
    clumps: [[0.0, 0.0, 0.84, 0.2], [0.2, 0.24, 0.78, 0.17], [0.52, 0.26, 0.8, 0.16], [0.8, 0.22, 0.79, 0.16]] },
};
/** painterly leaf-clump texture (sphere uv: v = 1 at the top): a light warm top, the olive body, only a gently darker
 *  bottom; a few big soft dabs (leaf masses), a scatter of small leaf strokes; no busy dots */
const canopyTex = (kind: TreeKind) => ctex("canopy2" + kind, 512, 256, (g) => {
  const r = rng(kind.length * 71 + kind.charCodeAt(0)), [top, mid, bot] = TREE[kind].leaf;
  const gr = g.createLinearGradient(0, 0, 0, 256);
  gr.addColorStop(0, top); gr.addColorStop(0.42, mid); gr.addColorStop(1, bot);
  g.fillStyle = gr; g.fillRect(0, 0, 512, 256);
  for (let k = 0; k < 26; k++) { // big soft masses
    const x = r() * 512, y = 20 + r() * 200, rad = 26 + r() * 40, light = y < 110 ? r() < 0.75 : r() < 0.3;
    for (const ox of [-512, 0, 512]) {
      const gg = g.createRadialGradient(x + ox, y, 0, x + ox, y, rad);
      gg.addColorStop(0, light ? "rgba(236,234,170,0.20)" : "rgba(40,52,30,0.16)"); gg.addColorStop(1, "rgba(0,0,0,0)");
      g.fillStyle = gg; g.fillRect(x + ox - rad, y - rad, rad * 2, rad * 2);
    }
  }
  g.lineCap = "round";
  for (let k = 0; k < 340; k++) { // small leaf strokes, lighter above
    const x = r() * 512, y = r() * 256, a = r() * Math.PI, l = kind === "pipal" ? 7 : kind === "babul" ? 4 : 5, light = y < 128 ? r() < 0.6 : r() < 0.25;
    g.strokeStyle = light ? "rgba(228,232,160,0.22)" : "rgba(36,50,28,0.16)"; g.lineWidth = kind === "pipal" ? 4 : 3;
    for (const ox of [-512, 0, 512]) { g.beginPath(); g.moveTo(x + ox, y); g.lineTo(x + ox + Math.cos(a) * l, y + Math.sin(a) * l); g.stroke(); }
  }
});
/** one leaf clump: an irregular blob (feathered silhouette by noise), flattened gently underneath */
const clumpG = new Map<string, THREE.BufferGeometry>();
const clumpGeo = (q: number, feather: number, seed: number) => {
  const key = `${q}|${feather}|${seed % 4}`;
  let g = clumpG.get(key);
  if (!g) {
    g = new THREE.SphereGeometry(1, [26, 18, 12][q], [18, 13, 9][q]);
    const p = g.attributes.position as THREE.BufferAttribute;
    for (let i = 0; i < p.count; i++) {
      const x = p.getX(i), y = p.getY(i), z = p.getZ(i);
      const n = 1 + feather * 0.55 * fbm(x * 1.6 + seed, y * 1.6, z * 1.6, seed % 4) + feather * 0.25 * fbm(x * 4.1, y * 4.1 + seed, z * 4.1, 7);
      const yy = y < -0.25 ? -0.25 + (y + 0.25) * 0.55 : y;                       // the gentle flat bottom
      p.setXYZ(i, x * n, yy * n, z * n);
    }
    g.computeVertexNormals();
    clumpG.set(key, g);
  }
  return g;
};
/** tube along points, radius tapering r0 -> r1 (bark material, uv u around, v along in metres / 2) */
export const taperTube = (pts: THREE.Vector3[], r0: number, r1: number, radial = 8) => {
  const curve = new THREE.CatmullRomCurve3(pts), n = Math.max(4, pts.length * 3);
  const tube = new THREE.TubeGeometry(curve, n, 1, radial, false);
  const p = tube.attributes.position as THREE.BufferAttribute, uv = tube.attributes.uv as THREE.BufferAttribute;
  const cs = curve.getSpacedPoints(n), L = curve.getLength();
  for (let i = 0; i < p.count; i++) {
    const ring = Math.min(n, Math.floor(i / (radial + 1))), c = cs[ring], t = ring / n, rad = r0 + (r1 - r0) * t;
    p.setXYZ(i, c.x + (p.getX(i) - c.x) * rad, c.y + (p.getY(i) - c.y) * rad, c.z + (p.getZ(i) - c.z) * rad);
    uv.setXY(i, uv.getY(i), (uv.getX(i) * L) / 2);
  }
  tube.computeVertexNormals();
  return tube;
};
const barkTex = (col: string) => ctex("bark" + col, 128, 256, (g, r) => {
  g.fillStyle = col; g.fillRect(0, 0, 128, 256);
  for (let i = 0; i < 26; i++) { const x = r() * 128; g.strokeStyle = r() < 0.6 ? "rgba(30,22,18,0.26)" : "rgba(255,240,220,0.14)"; g.lineWidth = 2 + r() * 3; g.beginPath(); g.moveTo(x, 0); for (let y = 0; y <= 256; y += 32) g.lineTo(x + Math.sin(y * 0.05 + i) * 4, y); g.stroke(); }
});
const foliage = new Map<string, THREE.Material>();
/** foliage: matte, extra soft wrap (LOOK v2 Surf) so the clumps turn softly from lit top to shaded underside */
const leafMat = (kind: TreeKind) => {
  let m = foliage.get(kind);
  if (!m) { m = twoTone(new THREE.MeshLambertMaterial({ map: canopyTex(kind) }), 1, { wrap: 0.35, rough: 0.95, spec: 0.02 }); foliage.set(kind, m); }
  return m;
};
/** an Indian village tree with its base at (x, y0, z), height h. q = clump detail (0 near .. 2 far). Returns the crown
 *  centre and radius (for sight-line tests by the caller). */
export const tree = (b: Batch, kind: TreeKind, x: number, z: number, h: number, seed = 1, y0 = 0, q = 0) => {
  const T = TREE[kind], r = rng(seed * 53 + 11), Uu = (a: number, c: number) => a + (c - a) * r();
  const bark = lam("barkM" + kind, () => ({ map: barkTex(T.bark) }));
  const rot = r(), lean = Uu(-0.05, 0.05) * h, la = r() * TAU;
  const fork = V(x + Math.cos(la) * lean, y0 + T.trunkH * h, z + Math.sin(la) * lean);
  const crooked = kind === "babul" ? 0.12 : 0.04;
  b.add(taperTube([V(x, y0 - 0.2, z), V(x + Uu(-crooked, crooked) * h, y0 + T.trunkH * h * 0.5, z + Uu(-crooked, crooked) * h), fork], T.trunkR * h, T.trunkR * h * 0.7, 10), bark);
  if (kind === "pipal" || kind === "banyan") for (let k = 0; k < 4; k++) { // buttress flutes
    const a = (k / 4) * TAU + r(), d = T.trunkR * h * 0.9;
    b.add(taperTube([V(x + Math.cos(a) * d * 1.8, y0 - 0.1, z + Math.sin(a) * d * 1.8), V(x + Math.cos(a) * d * 0.8, y0 + 0.08 * h, z + Math.sin(a) * d * 0.8), V(x, y0 + 0.2 * h, z)], T.trunkR * h * 0.45, T.trunkR * h * 0.2, 6), bark);
  }
  const leaf = leafMat(kind);
  let cy = 0, cr = 0;
  T.clumps.forEach(([turn, out, hy, size], i) => {
    const a = (turn + rot) * TAU, s = size * h * Uu(0.92, 1.08);
    const cx = fork.x + Math.cos(a) * out * h, cz = fork.z + Math.sin(a) * out * h, ccy = y0 + hy * h;
    // a visible limb from the fork into the clump (and a twig to its far side)
    const tip = V(cx, ccy - s * 0.15, cz), mid = fork.clone().lerp(tip, 0.55).add(V(0, 0.05 * h, 0));
    if (out > 0.01) b.add(taperTube([fork, mid, tip], T.trunkR * h * 0.55, T.trunkR * h * 0.2, 7), bark);
    b.add(clumpGeo(q, T.feather, seed + i), leaf, new THREE.Matrix4().compose(V(cx, ccy, cz), new THREE.Quaternion().setFromAxisAngle(V(0, 1, 0), r() * TAU), V(s * Uu(1.0, 1.2), s * T.flat, s * Uu(1.0, 1.2))));
    cy += ccy; cr = Math.max(cr, out * h + s);
  });
  if (kind === "banyan") for (let k = 0; k < 14; k++) { // prop roots from the limbs, some rooted as extra trunks
    const a = r() * TAU, d = Uu(0.15, 0.42) * h, top = y0 + Uu(0.5, 0.56) * h, bot = r() < 0.45 ? y0 - 0.1 : top - Uu(1.5, 3.5);
    const px = fork.x + Math.cos(a) * d, pz = fork.z + Math.sin(a) * d;
    b.add(taperTube([V(px, top, pz), V(px + Uu(-0.15, 0.15), (top + bot) / 2, pz + Uu(-0.15, 0.15)), V(px + Uu(-0.1, 0.1), bot, pz)], bot < y0 + 0.1 ? 0.09 : 0.035, bot < y0 + 0.1 ? 0.12 : 0.015, 5), bark);
  }
  return { crown: V(fork.x, cy / T.clumps.length, fork.z), r: cr };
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
