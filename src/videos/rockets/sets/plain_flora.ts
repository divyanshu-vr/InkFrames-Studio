// POLLILUR PLAIN FLORA (owner SETS-PLAIN): the Tamil plain's plants, modelled and instanced.
//   Palmyras  - the dominant tree (Tamil Nadu's state tree): a tall dark ringed trunk with a slight bulge, the old
//               leaf-base "boots" under the crown, a dense ball of PLEATED fan leaves (each fan a polar strip with
//               ridge / valley folds, cut-out split tips, two-tone green), a skirt of hanging dead brown fans, fruit
//               clusters. Three crown templates (+ a light far one) drawn as InstancedMeshes: hundreds cost little.
//   Euphorbia - the "milk-bush" hedges of the field edges and the village (Forbes): ribbed, candelabra-branched
//               green stems in clumps, instanced along hedge lines.
//   Tufts     - instanced cut-out cards: young paddy clumps in rows, monsoon grass, reeds by the water (NOINK).
// Every world material goes through lam() / twoTone() (LOOK v2). Deterministic (seeded).
import * as THREE from "three";
import { mergeGeometries, mergeVertices } from "three/examples/jsm/utils/BufferGeometryUtils.js";
import { lam } from "../build";
import { ctex, rng } from "../paint";
import { NOINK } from "../ink";
import { TAU, U, V, cached, hash, pick } from "./plain_kit";
import type { R, G } from "./plain_kit";

// =====================================================================================================================
// PALMYRA
// =====================================================================================================================
/** one fan leaf: a polar strip around +X (the blade axis), spread over `span` rad in the XZ plane, face normal +Y;
 *  nSeg pleated segments (ridges at the segment centres), nRad rings; uv u = angle fraction, v = radius fraction */
const fanGeo = (R0: number, span: number, nSeg: number, nRad: number, pleat: number, cup: number, droop: number) => {
  const nA = nSeg * 2 + 1, pos: number[] = [], uv: number[] = [], idx: number[] = [];
  for (let j = 0; j <= nRad; j++) {
    const v = j / nRad, r = 0.05 + (R0 - 0.05) * v;
    for (let i = 0; i < nA; i++) {
      const u = i / (nA - 1), a = (u - 0.5) * span, ridge = i % 2 === 1 ? 1 : -1, side = Math.abs(a) / (span / 2);
      const y = ridge * pleat * r * Math.min(1, v * 1.6) + cup * side * r - droop * v * v * R0 * (0.6 + 0.4 * side);
      pos.push(Math.cos(a) * r, y, Math.sin(a) * r); uv.push(u, v);
    }
  }
  for (let j = 0; j < nRad; j++) for (let i = 0; i < nA - 1; i++) { const a = j * nA + i, b = a + 1, c = a + nA, d = c + 1; idx.push(a, b, c, b, d, c); }
  const g = new THREE.BufferGeometry();
  g.setAttribute("position", new THREE.Float32BufferAttribute(pos, 3)); g.setAttribute("uv", new THREE.Float32BufferAttribute(uv, 2)); g.setIndex(idx);
  g.computeVertexNormals();
  return g.toNonIndexed();
};
/** the fan's texture: segments as stripes (u), free split tips beyond v ~ 0.6 (alpha cut-out), a fold shade across each
 *  segment matching the geometry's ridges, darker toward the hastula */
const fanTex = (key: string, nSeg: number, base: string, tip: string, dead: boolean) => ctex("plFan_" + key, 512, 512, (g, r) => {
  const S = 512, sw = S / nSeg;
  g.clearRect(0, 0, S, S);
  for (let k = 0; k < nSeg; k++) {
    const x0 = k * sw, x1 = (k + 1) * sw, cx = (x0 + x1) / 2, tipLen = U(r, 0.88, 1.0), split = r() < 0.55;
    const gap = (v: number) => (v < 0.58 ? 0 : Math.pow((v - 0.58) / 0.42, 1.3) * sw * 0.42);
    const pts: [number, number][] = [];
    for (let s = 0; s <= 10; s++) { const v = (s / 10) * 0.9 * tipLen; pts.push([x0 + gap(v) + 0.5, S - v * S]); }
    if (split) { pts.push([cx - sw * 0.12, S - tipLen * S]); pts.push([cx, S - tipLen * S * 0.93]); pts.push([cx + sw * 0.12, S - tipLen * S]); }
    else pts.push([cx, S - tipLen * S]);
    for (let s = 10; s >= 0; s--) { const v = (s / 10) * 0.9 * tipLen; pts.push([x1 - gap(v) - 0.5, S - v * S]); }
    const gr = g.createLinearGradient(0, S, 0, 0);
    gr.addColorStop(0, dead ? "#5e4a30" : "#2f4a26"); gr.addColorStop(0.35, base); gr.addColorStop(1, tip);
    g.fillStyle = gr; g.beginPath(); pts.forEach(([x, y], i) => (i ? g.lineTo(x, y) : g.moveTo(x, y))); g.closePath(); g.fill();
    // the fold: the left half catches the light, the right half is shaded (the geometry's ridge sits at cx)
    g.save(); g.clip();
    const fg = g.createLinearGradient(x0, 0, x1, 0);
    fg.addColorStop(0, "rgba(0,0,0,0.16)"); fg.addColorStop(0.42, "rgba(255,255,230,0.14)"); fg.addColorStop(0.5, "rgba(255,255,230,0.2)"); fg.addColorStop(0.58, "rgba(0,0,0,0.05)"); fg.addColorStop(1, "rgba(0,0,0,0.22)");
    g.fillStyle = fg; g.fillRect(x0, 0, sw, S);
    g.strokeStyle = dead ? "rgba(240,210,150,0.35)" : "rgba(220,235,170,0.35)"; g.lineWidth = 1.6; g.beginPath(); g.moveTo(cx, S); g.lineTo(cx, S - tipLen * S * 0.9); g.stroke();
    if (dead) for (let i = 0; i < 6; i++) { g.strokeStyle = "rgba(80,56,30,0.45)"; g.lineWidth = 1.2; const y = S - U(r, 0.2, 0.9) * S; g.beginPath(); g.moveTo(x0 + 2, y); g.lineTo(x1 - 2, y + U(r, -6, 6)); g.stroke(); }
    g.restore();
  }
});
const trunkTex = () => ctex("plPalmyraTrunk", 128, 1024, (g, r) => {
  const W = 128, Hh = 1024;
  const gr = g.createLinearGradient(0, Hh, 0, 0); gr.addColorStop(0, "#4a4436"); gr.addColorStop(0.6, "#3e3a30"); gr.addColorStop(0.86, "#3a352c"); gr.addColorStop(0.9, "#4a3a2a"); gr.addColorStop(1, "#57422c");
  g.fillStyle = gr; g.fillRect(0, 0, W, Hh);
  for (let y = 10; y < Hh * 0.88; y += U(r, 9, 15)) { // leaf-scar rings
    g.fillStyle = "rgba(24,20,16,0.45)"; g.fillRect(0, Hh - y, W, U(r, 1.5, 3));
    g.fillStyle = "rgba(150,140,118,0.22)"; g.fillRect(0, Hh - y - 3, W, 2);
  }
  for (let i = 0; i < 120; i++) { g.fillStyle = r() < 0.5 ? "rgba(20,18,14,0.2)" : "rgba(140,130,110,0.15)"; g.fillRect(r() * W, r() * Hh * 0.88 + Hh * 0.12, U(r, 2, 6), U(r, 6, 22)); }
  // the "boots": old split leaf bases under the crown (top 12 %)
  for (let i = 0; i < 70; i++) {
    const x = r() * W, y = U(r, 0, Hh * 0.12), w = U(r, 8, 18), h = U(r, 30, 70);
    g.fillStyle = pick(r, ["#5a4430", "#6e5236", "#3e3024", "#7a5e3e"]);
    for (const ox of [-W, 0, W]) { g.beginPath(); g.moveTo(x + ox - w / 2, y + h); g.lineTo(x + ox, y); g.lineTo(x + ox + w / 2, y + h); g.closePath(); g.fill(); }
  }
});
/** unit trunk (height 1, radius ~0.27 m): base flare, a mid bulge, the boot band at the top */
const trunkGeo = (q: number) => cached("plPalmyraTrunkG" + q, () => {
  const prof: [number, number][] = [[0.44, 0], [0.34, 0.012], [0.29, 0.04], [0.27, 0.18], [0.275, 0.4], [0.3, 0.6], [0.285, 0.78], [0.26, 0.88], [0.3, 0.93], [0.33, 0.985], [0.2, 1.0]];
  const g = new THREE.LatheGeometry(prof.map(([rr, y]) => new THREE.Vector2(rr, y)), q ? 7 : 12);
  g.computeVertexNormals();
  const uv = g.attributes.uv as THREE.BufferAttribute, p = g.attributes.position as THREE.BufferAttribute;
  for (let i = 0; i < uv.count; i++) uv.setXY(i, uv.getX(i) * 2, p.getY(i));
  return g;
});
type CrownParts = { leaf: THREE.BufferGeometry; dead: THREE.BufferGeometry; stalk: THREE.BufferGeometry; fruit: THREE.BufferGeometry };
const NSEG = [18, 9];
/** one crown template (variant v, quality q): live fans + petioles + hanging dead fans + fruit, merged per material */
const crownParts = (v: number, q: number): CrownParts => {
  const key = `plCrown_${v}_${q}`, cachedP = CROWNS.get(key);
  if (cachedP) return cachedP;
  const r = rng(900 + v * 37 + q * 5), leafs: THREE.BufferGeometry[] = [], deads: THREE.BufferGeometry[] = [], stalks: THREE.BufferGeometry[] = [], fruits: THREE.BufferGeometry[] = [];
  const nLive = q ? 15 : 27, nDead = q ? 5 : 10, up = V(0, 1, 0);
  const fan = (R0: number, droop: number) => fanGeo(R0, U(r, 3.8, 4.4), NSEG[q], q ? 3 : 6, 0.075, U(r, 0.12, 0.22), droop);
  const place = (geo: THREE.BufferGeometry, d: THREE.Vector3, at: THREE.Vector3, roll: number, pitch: number) => {
    let s = new THREE.Vector3().crossVectors(d, up);
    if (s.lengthSq() < 1e-4) s = V(Math.cos(roll * 7), 0, Math.sin(roll * 7));
    s.normalize();
    const n = new THREE.Vector3().crossVectors(s, d).normalize();
    const m = new THREE.Matrix4().makeBasis(d, n, s).setPosition(at);
    m.multiply(new THREE.Matrix4().makeRotationX(roll)).multiply(new THREE.Matrix4().makeRotationZ(pitch));
    return geo.clone().applyMatrix4(m);
  };
  const stalk = (a: THREE.Vector3, b: THREE.Vector3, rad: number) => {
    const L = a.distanceTo(b), g = new THREE.CylinderGeometry(rad * 0.7, rad, L, q ? 3 : 5, 1, true).translate(0, L / 2, 0);
    const d = b.clone().sub(a).normalize(), qq = new THREE.Quaternion().setFromUnitVectors(up, d);
    return g.applyMatrix4(new THREE.Matrix4().compose(a, qq, V(1, 1, 1))).toNonIndexed();
  };
  const c = V(0, 0.15, 0);
  for (let i = 0; i < nLive; i++) {
    const t = i / (nLive - 1), az = i * 2.39996 + U(r, -0.15, 0.15);
    // young leaves stand up, mature ones spread, the oldest green ones droop
    const el = THREE.MathUtils.degToRad(78 - t * 112 + U(r, -8, 8));
    const d = V(Math.cos(az) * Math.cos(el), Math.sin(el), Math.sin(az) * Math.cos(el)).normalize();
    const Lp = U(r, 0.85, 1.25) * (t < 0.15 ? 0.75 : 1), tip = c.clone().addScaledVector(d, Lp);
    stalks.push(stalk(c, tip, 0.04));
    const bd = d.clone().add(V(0, -0.22 - t * 0.2, 0)).normalize();
    leafs.push(place(fan(U(r, 0.95, 1.3), U(r, 0.12, 0.3) + t * 0.15), bd, tip, U(r, -0.35, 0.35), U(r, -0.1, 0.12)));
  }
  for (let i = 0; i < nDead; i++) {
    const az = (i / nDead) * TAU + U(r, -0.3, 0.3), el = THREE.MathUtils.degToRad(U(r, -62, -82));
    const d = V(Math.cos(az) * Math.cos(el), Math.sin(el), Math.sin(az) * Math.cos(el)).normalize();
    const tip = V(0, -0.1, 0).addScaledVector(d, U(r, 0.5, 0.8));
    stalks.push(stalk(V(0, -0.1, 0), tip, 0.035));
    deads.push(place(fanGeo(U(r, 0.9, 1.15), U(r, 2.4, 3.2), NSEG[q], q ? 2 : 4, 0.05, 0.42, 0.05), d, tip, U(r, -0.5, 0.5), 0));
  }
  if (!q) for (let k = 0; k < 3; k++) { // fruit clusters (dark purple-black, ~15 cm) under the young leaves
    const a = k * 2.1 + 0.5, base = V(Math.cos(a) * 0.32, 0.05, Math.sin(a) * 0.32);
    for (let i = 0; i < 9; i++) fruits.push(new THREE.SphereGeometry(0.075, 7, 5).translate(base.x + U(r, -0.12, 0.12), base.y + U(r, -0.18, 0.06), base.z + U(r, -0.12, 0.12)).toNonIndexed());
  }
  const mg = (l: THREE.BufferGeometry[]) => {
    if (!l.length) return new THREE.BufferGeometry();
    l.forEach((g) => { if (g.attributes.uv === undefined) g.setAttribute("uv", new THREE.Float32BufferAttribute(new Float32Array(g.attributes.position.count * 2), 2)); });
    return mergeGeometries(l.map((g) => { const x = new THREE.BufferGeometry(); x.setAttribute("position", g.attributes.position); x.setAttribute("normal", g.attributes.normal); x.setAttribute("uv", g.attributes.uv); return x; }), false);
  };
  const out = { leaf: mg(leafs), dead: mg(deads), stalk: mg(stalks), fruit: mg(fruits) };
  CROWNS.set(key, out);
  return out;
};
const CROWNS = new Map<string, CrownParts>();
const palmMats = () => ({
  leaf: [0, 1, 2].map((k) => lam("plFanM" + k, () => ({ map: fanTex("live" + k, 18, ["#4f7236", "#557a3a", "#4a6a34"][k], ["#8aa65a", "#93b062", "#7e9c50"][k], false), alphaTest: 0.5, side: THREE.DoubleSide }), { rough: 0.8, wrap: 0.3, spec: 0.03 })),
  leafFar: lam("plFanMF", () => ({ map: fanTex("liveF", 9, "#4f7236", "#86a256", false), alphaTest: 0.5, side: THREE.DoubleSide }), { rough: 0.85, wrap: 0.3 }),
  dead: lam("plFanDead", () => ({ map: fanTex("dead", 18, "#8a6a3e", "#c09a5e", true), alphaTest: 0.5, side: THREE.DoubleSide }), { rough: 0.95, wrap: 0.2 }),
  deadFar: lam("plFanDeadF", () => ({ map: fanTex("deadF", 9, "#8a6a3e", "#b8925a", true), alphaTest: 0.5, side: THREE.DoubleSide }), { rough: 0.95, wrap: 0.2 }),
  stalk: lam("plPalmStalk", () => ({ color: "#6f7a3e" }), { rough: 0.85 }),
  fruit: lam("plPalmFruit", () => ({ color: "#3a2a26" }), { rough: 0.5, spec: 0.04 }),
  trunk: lam("plPalmTrunkM", () => ({ map: trunkTex() }), { rough: 0.9 }),
});

export type PalmItem = { x: number; y: number; z: number; h: number; lean: number; dir: number; v: number; q: 0 | 1; s: number; yaw: number };
/** the palmyra stand of a set: add() trees, then build() once (instanced per template and material) */
export class Palmyras {
  readonly items: PalmItem[] = [];
  /** a palmyra at (x, y0, z), height h (10-18 m); lean (rad) toward yaw `dir`; q 0 = full, 1 = the far light template */
  add(x: number, y0: number, z: number, h: number, seed: number, o: { lean?: number; dir?: number; q?: 0 | 1 } = {}) {
    this.items.push({ x, y: y0, z, h, lean: o.lean ?? (hash(seed, 3) - 0.5) * 0.08, dir: o.dir ?? hash(seed, 4) * TAU, v: Math.floor(hash(seed, 5) * 3), q: o.q ?? 0,
      s: 0.9 + hash(seed, 6) * 0.25, yaw: hash(seed, 7) * TAU });
  }
  /** the crown centre of item i (world) */
  top(i: number) {
    const it = this.items[i], m = this.trunkM(it), t = V(0, 1, 0).applyMatrix4(m);
    return t;
  }
  private trunkM(it: PalmItem) {
    const q = new THREE.Quaternion().setFromAxisAngle(V(Math.cos(it.dir), 0, Math.sin(it.dir)), it.lean);
    return new THREE.Matrix4().compose(V(it.x, it.y - 0.15, it.z), q, V(it.s * 1.0, it.h, it.s * 1.0));
  }
  build(parent: THREE.Object3D) {
    const M = palmMats(), groups = new Map<string, THREE.Matrix4[]>(), trunks: THREE.Matrix4[][] = [[], []];
    for (const it of this.items) {
      const tm = this.trunkM(it);
      trunks[it.q].push(tm);
      const top = V(0, 1, 0).applyMatrix4(tm);
      const lean = new THREE.Quaternion().setFromAxisAngle(V(Math.cos(it.dir), 0, Math.sin(it.dir)), it.lean * 0.6);
      const cs = it.s * (1.12 + it.h / 80);
      const cm = new THREE.Matrix4().compose(top, lean.multiply(new THREE.Quaternion().setFromAxisAngle(V(0, 1, 0), it.yaw)), V(cs, cs, cs));
      const k = `${it.v}_${it.q}`;
      const l = groups.get(k); if (l) l.push(cm); else groups.set(k, [cm]);
    }
    const inst = (geo: THREE.BufferGeometry, mat: THREE.Material, ms: THREE.Matrix4[], shadow = true) => {
      if (!ms.length || !geo.attributes.position) return;
      const im = new THREE.InstancedMesh(geo, mat, ms.length);
      ms.forEach((m, i) => im.setMatrixAt(i, m));
      im.instanceMatrix.needsUpdate = true; im.castShadow = shadow; im.receiveShadow = true;
      im.computeBoundingSphere(); im.frustumCulled = false;
      parent.add(im);
    };
    trunks.forEach((ms, q) => inst(trunkGeo(q), M.trunk, ms));
    for (const [k, ms] of groups) {
      const [v, q] = k.split("_").map(Number), P = crownParts(v, q);
      inst(P.leaf, q ? M.leafFar : M.leaf[v], ms);
      inst(P.dead, q ? M.deadFar : M.dead, ms);
      inst(P.stalk, M.stalk, ms, !q);
      if (!q) inst(P.fruit, M.fruit, ms, false);
    }
  }
}

// =====================================================================================================================
// EUPHORBIA MILK-BUSH HEDGES
// =====================================================================================================================
/** a ribbed tube along a curve (5 ribs: the euphorbia's angular stem), radius r0 -> r1, rounded tip */
const ribTube = (pts: THREE.Vector3[], r0: number, r1: number, ribs = 5, seg = 10) => {
  const curve = new THREE.CatmullRomCurve3(pts), n = seg, sides = ribs * 4, pos: number[] = [], uv: number[] = [], idx: number[] = [];
  const frames = curve.computeFrenetFrames(n, false);
  for (let i = 0; i <= n; i++) {
    const t = i / n, p = curve.getPointAt(t), N = frames.normals[i], B = frames.binormals[i], rad = (r0 + (r1 - r0) * t) * (i === n ? 0.35 : 1);
    for (let k = 0; k <= sides; k++) {
      const a = (k / sides) * TAU, rr = rad * (0.64 + 0.36 * Math.pow(Math.abs(Math.cos((a * ribs) / 2)), 1.6));
      const q = p.clone().addScaledVector(N, Math.cos(a) * rr).addScaledVector(B, Math.sin(a) * rr);
      pos.push(q.x, q.y, q.z); uv.push(k / sides, t * 2);
    }
  }
  const W = sides + 1;
  for (let i = 0; i < n; i++) for (let k = 0; k < sides; k++) { const a = i * W + k, b = a + W; idx.push(a, b, a + 1, a + 1, b, b + 1); }
  const g = new THREE.BufferGeometry();
  g.setAttribute("position", new THREE.Float32BufferAttribute(pos, 3)); g.setAttribute("uv", new THREE.Float32BufferAttribute(uv, 2)); g.setIndex(idx);
  g.computeVertexNormals();
  return g.toNonIndexed();
};
const euphTex = () => ctex("plEuph", 256, 256, (g, r) => {
  g.fillStyle = "#5a7a42"; g.fillRect(0, 0, 256, 256);
  for (let k = 0; k <= 10; k++) { // rib crests (u = k / 5 ribs) light, grooves dark
    const x = (k / 10) * 256;
    const gr = g.createLinearGradient(x - 14, 0, x + 14, 0); gr.addColorStop(0, "rgba(139,170,90,0)"); gr.addColorStop(0.5, k % 2 === 0 ? "rgba(150,178,104,0.6)" : "rgba(40,60,30,0.35)"); gr.addColorStop(1, "rgba(139,170,90,0)");
    g.fillStyle = gr; g.fillRect(x - 14, 0, 28, 256);
  }
  for (let k = 0; k < 5; k++) for (let y = 6; y < 256; y += 14) { g.fillStyle = "rgba(70,52,34,0.55)"; g.beginPath(); g.arc((k / 5) * 256 + 1, y, 2.2, 0, TAU); g.fill(); } // spine pairs on the crests
  for (let i = 0; i < 260; i++) { g.fillStyle = r() < 0.7 ? "rgba(60,44,30,0.5)" : "rgba(210,220,160,0.6)"; g.beginPath(); g.arc(r() * 256, r() * 256, U(r, 1, 2.2), 0, TAU); g.fill(); }
});
/** one hedge clump template (variant v): 6-9 upright ribbed stems, some branching like a candelabra, 1.2-2.6 m */
const euphClump = (v: number) => cached("plEuphClump" + v, () => {
  const r = rng(300 + v * 17), parts: THREE.BufferGeometry[] = [];
  const n = 6 + Math.floor(r() * 4);
  for (let i = 0; i < n; i++) {
    const a = r() * TAU, d = U(r, 0, 0.55), x = Math.cos(a) * d, z = Math.sin(a) * d, h = U(r, 1.1, 2.6), rad = U(r, 0.07, 0.11);
    const top = V(x + U(r, -0.15, 0.15), h, z + U(r, -0.15, 0.15));
    parts.push(ribTube([V(x, -0.1, z), V(x + (top.x - x) * 0.4, h * 0.5, z + (top.z - z) * 0.4), top], rad * 1.15, rad * 0.85, 5, 8));
    const arms = r() < 0.6 ? 1 + Math.floor(r() * 2) : 0;
    for (let k = 0; k < arms; k++) {
      const y0 = U(r, 0.35, 0.7) * h, aa = r() * TAU, out = U(r, 0.25, 0.5), up = U(r, 0.4, 0.9);
      const b0 = V(x + (top.x - x) * (y0 / h), y0, z + (top.z - z) * (y0 / h));
      parts.push(ribTube([b0, b0.clone().add(V(Math.cos(aa) * out, 0.05, Math.sin(aa) * out)), b0.clone().add(V(Math.cos(aa) * out * 1.1, up, Math.sin(aa) * out * 1.1))], rad * 0.85, rad * 0.65, 5, 7));
    }
  }
  return mergeGeometries(parts.map((g) => { const x = new THREE.BufferGeometry(); x.setAttribute("position", g.attributes.position); x.setAttribute("normal", g.attributes.normal); x.setAttribute("uv", g.attributes.uv); return x; }), false);
});
/** the euphorbia hedges of a set: hedge lines of clumps; build() instances them */
export class Hedges {
  private ms: THREE.Matrix4[][] = [[], [], []];
  /** a hedge from (x0, z0) to (x1, z1) with clumps every ~1.1 m; y = ground height function */
  line(x0: number, z0: number, x1: number, z1: number, yAt: (x: number, z: number) => number, seed: number, gapEvery = 0, ok: (x: number, z: number) => boolean = () => true) {
    const L = Math.hypot(x1 - x0, z1 - z0), n = Math.max(1, Math.round(L / 1.1)), r = rng(seed * 13 + 1);
    for (let i = 0; i <= n; i++) {
      if (gapEvery && i % gapEvery === gapEvery - 1) continue;
      const t = i / n, x = x0 + (x1 - x0) * t + U(r, -0.25, 0.25), z = z0 + (z1 - z0) * t + U(r, -0.25, 0.25), s = U(r, 0.8, 1.2);
      if (!ok(x, z)) continue;
      this.ms[Math.floor(r() * 3)].push(new THREE.Matrix4().compose(V(x, yAt(x, z), z), new THREE.Quaternion().setFromAxisAngle(V(0, 1, 0), r() * TAU), V(s, s * U(r, 0.85, 1.15), s)));
    }
  }
  /** one clump */
  clump(x: number, z: number, y: number, s: number, seed: number) {
    this.ms[seed % 3].push(new THREE.Matrix4().compose(V(x, y, z), new THREE.Quaternion().setFromAxisAngle(V(0, 1, 0), hash(seed) * TAU), V(s, s, s)));
  }
  build(parent: THREE.Object3D) {
    const mat = lam("plEuphM", () => ({ map: euphTex() }), { rough: 0.55, spec: 0.04, wrap: 0.15 });
    this.ms.forEach((ms, v) => {
      if (!ms.length) return;
      const im = new THREE.InstancedMesh(euphClump(v), mat, ms.length);
      ms.forEach((m, i) => im.setMatrixAt(i, m));
      im.instanceMatrix.needsUpdate = true; im.castShadow = true; im.receiveShadow = true; im.frustumCulled = false;
      parent.add(im);
    });
  }
}

// =====================================================================================================================
// TUFTS (instanced cut-out cards on NOINK)
// =====================================================================================================================
const tuftPaint = (g: G, r: R, cols: string[], n: number, lMin: number, lMax: number, spread: number, W = 256, Hh = 128) => {
  g.clearRect(0, 0, W, Hh); g.lineCap = "round";
  for (let i = 0; i < n; i++) {
    const x = W / 2 + U(r, -W * 0.18, W * 0.18), l = U(r, lMin, lMax), a = -Math.PI / 2 + U(r, -spread, spread);
    g.strokeStyle = pick(r, cols); g.lineWidth = U(r, 3, 5);
    g.beginPath(); g.moveTo(x, Hh); g.quadraticCurveTo(x + Math.cos(a) * l * 0.5, Hh + Math.sin(a) * l * 0.6, x + Math.cos(a) * l, Hh + Math.sin(a) * l); g.stroke();
  }
};
const TUFT_TEX = {
  rice: () => ctex("plTuftRice", 256, 128, (g, r) => tuftPaint(g, r, ["#7fb04a", "#6aa03e", "#93c25a", "#5e9038"], 34, 60, 118, 0.55)),
  grass: () => ctex("plTuftGrass", 256, 128, (g, r) => tuftPaint(g, r, ["#6f9a44", "#86b04e", "#5a843a", "#a0b85a"], 40, 40, 100, 0.85)),
  dry: () => ctex("plTuftDry", 256, 128, (g, r) => tuftPaint(g, r, ["#c8b46a", "#b8a058", "#8a9a4a", "#d6c27a"], 40, 40, 110, 0.8)),
  reed: () => ctex("plTuftReed", 256, 256, (g, r) => tuftPaint(g, r, ["#6e8a40", "#8aa050", "#5e7a38", "#b0a860"], 30, 150, 250, 0.3, 256, 256)),
};
export type TuftKind = keyof typeof TUFT_TEX;
const tuftGeo = (tall: boolean) => cached("plTuftG" + (tall ? "T" : ""), () => {
  const h = tall ? 1 : 0.5, a = new THREE.PlaneGeometry(1, h).translate(0, h / 2, 0), b = a.clone().rotateY(Math.PI / 2), c = a.clone().rotateY(Math.PI / 4);
  return mergeGeometries([a, b, c], false);
});
/** instanced tufts of one kind */
export class Tufts {
  private ms = new Map<TuftKind, THREE.Matrix4[]>();
  add(kind: TuftKind, x: number, y: number, z: number, s: number, yaw: number, sy = s) {
    const l = this.ms.get(kind), m = new THREE.Matrix4().compose(V(x, y, z), new THREE.Quaternion().setFromAxisAngle(V(0, 1, 0), yaw), V(s, sy, s));
    if (l) l.push(m); else this.ms.set(kind, [m]);
  }
  count() { let n = 0; for (const l of this.ms.values()) n += l.length; return n; }
  build(parent: THREE.Object3D) {
    for (const [kind, ms] of this.ms) {
      const mat = lam("plTuftM" + kind, () => ({ map: TUFT_TEX[kind](), alphaTest: 0.5, side: THREE.DoubleSide }), { rough: 0.9, wrap: 0.35 });
      const im = new THREE.InstancedMesh(tuftGeo(kind === "reed"), mat, ms.length);
      ms.forEach((m, i) => im.setMatrixAt(i, m));
      im.instanceMatrix.needsUpdate = true; im.castShadow = false; im.receiveShadow = true; im.frustumCulled = false;
      im.layers.set(NOINK);
      parent.add(im);
    }
  }
}

// =====================================================================================================================
// BANYAN (the avenue Baillie marched through): a fluted trunk, long horizontal limbs, aerial roots (some rooted as
// pillar trunks), a wide domed canopy of MANY leafy clumps (noise-displaced, sub-lobed), so it reads as foliage and
// not as smooth caps. A copy-and-improve of nature.ts tree("banyan") (read-only kit).
// =====================================================================================================================
const banyanLeafTex = () => ctex("plBanyanLeaf", 512, 256, (g, r) => {
  const gr = g.createLinearGradient(0, 0, 0, 256);
  gr.addColorStop(0, "#9aa860"); gr.addColorStop(0.4, "#6e8a48"); gr.addColorStop(1, "#4a6236");
  g.fillStyle = gr; g.fillRect(0, 0, 512, 256);
  for (let i = 0; i < 1600; i++) { // leaf dabs: light on top, darker below
    const x = r() * 512, y = r() * 256, top = y < 128, k = r();
    g.fillStyle = top ? (k < 0.6 ? "rgba(214,222,150,0.35)" : "rgba(60,84,42,0.28)") : (k < 0.3 ? "rgba(170,186,120,0.22)" : "rgba(36,54,30,0.3)");
    const s = U(r, 4, 9);
    for (const ox of [-512, 0, 512]) { g.beginPath(); g.ellipse(x + ox, y, s, s * 0.62, r() * Math.PI, 0, TAU); g.fill(); }
  }
});
const leafyClump = (seed: number, q: number) => cached(`plLeafy${seed % 6}_${q}`, () => {
  const g = mergeVertices(new THREE.IcosahedronGeometry(1, q ? 3 : 4).deleteAttribute("normal").deleteAttribute("uv")), p = g.attributes.position as THREE.BufferAttribute, rr = rng(seed * 17 + 3);
  const lobes = Array.from({ length: 7 }, () => { const a = rr() * TAU, e = U(rr, -0.2, 1.1); return V(Math.cos(a) * Math.cos(e), Math.sin(e), Math.sin(a) * Math.cos(e)); });
  for (let i = 0; i < p.count; i++) {
    const v = V(p.getX(i), p.getY(i), p.getZ(i)).normalize();
    let k = 1;
    for (const l of lobes) k += 0.16 * Math.pow(Math.max(0, v.dot(l)), 6);
    k += 0.07 * Math.sin(v.x * 9 + seed) * Math.sin(v.y * 8) * Math.sin(v.z * 9 + 1) + 0.04 * Math.sin(v.x * 21 + v.z * 17);
    const y = v.y < -0.3 ? -0.3 + (v.y + 0.3) * 0.45 : v.y;
    p.setXYZ(i, v.x * k, y * k, v.z * k);
  }
  g.computeVertexNormals();
  // spherical uv (u round, v up) for the leaf texture
  const nn = g.toNonIndexed(), pp = nn.attributes.position as THREE.BufferAttribute, uv = new Float32Array(pp.count * 2);
  for (let i = 0; i < pp.count; i++) { const x = pp.getX(i), y = pp.getY(i), z = pp.getZ(i), l = Math.hypot(x, y, z) || 1; uv[i * 2] = 0.5 + Math.atan2(z, x) / TAU; uv[i * 2 + 1] = 0.5 + Math.asin(Math.max(-1, Math.min(1, y / l))) / Math.PI; }
  nn.setAttribute("uv", new THREE.BufferAttribute(uv, 2));
  return nn;
});
/** add a banyan at (x, y0, z), height h, into the batch (q 0 near, 1 far) */
export const banyan = (b: import("../build").Batch, x: number, y0: number, z: number, h: number, seed: number, q = 0, okRoot: (x: number, z: number) => boolean = () => true) => {
  const r = rng(seed * 29 + 5), bark = lam("plBanyanBark", () => ({ map: banyanBarkTex() }), { rough: 0.9 }), leaf = lam("plBanyanLeafM", () => ({ map: banyanLeafTex() }), { rough: 0.95, wrap: 0.32 });
  const tube = (pts: THREE.Vector3[], r0: number, r1: number, rad = 8) => {
    const curve = new THREE.CatmullRomCurve3(pts), n = Math.max(4, pts.length * 3), tg = new THREE.TubeGeometry(curve, n, 1, rad, false);
    const p = tg.attributes.position as THREE.BufferAttribute, cs = curve.getSpacedPoints(n);
    for (let i = 0; i < p.count; i++) { const ring = Math.min(n, Math.floor(i / (rad + 1))), c = cs[ring], t = ring / n, rr2 = r0 + (r1 - r0) * t; p.setXYZ(i, c.x + (p.getX(i) - c.x) * rr2, c.y + (p.getY(i) - c.y) * rr2, c.z + (p.getZ(i) - c.z) * rr2); }
    tg.computeVertexNormals();
    return tg;
  };
  const trunkH = h * 0.34, tr = h * 0.075;
  // fluted trunk: a main tube plus buttress strands twisting round it
  b.add(tube([V(x, y0 - 0.3, z), V(x + U(r, -0.3, 0.3), y0 + trunkH * 0.5, z + U(r, -0.3, 0.3)), V(x, y0 + trunkH, z)], tr, tr * 0.8, 12), bark);
  for (let k = 0; k < 5; k++) {
    const a = (k / 5) * TAU + r(), a2 = a + 0.6;
    b.add(tube([V(x + Math.cos(a) * tr * 1.9, y0 - 0.1, z + Math.sin(a) * tr * 1.9), V(x + Math.cos(a2) * tr * 0.95, y0 + trunkH * 0.45, z + Math.sin(a2) * tr * 0.95), V(x + Math.cos(a2 + 0.4) * tr * 0.6, y0 + trunkH * 0.9, z + Math.sin(a2 + 0.4) * tr * 0.6)], tr * 0.42, tr * 0.18, 6), bark);
  }
  // limbs, the canopy clumps at their ends and along them, aerial roots dropping from the limbs
  const nL = q ? 5 : 7, top = V(x, y0 + trunkH, z);
  for (let k = 0; k < nL; k++) {
    const a = (k / nL) * TAU + U(r, -0.25, 0.25), L = h * U(r, 0.42, 0.58), rise = h * U(r, 0.12, 0.22);
    const end = V(x + Math.cos(a) * L, y0 + trunkH + rise, z + Math.sin(a) * L), mid = top.clone().lerp(end, 0.5).add(V(0, rise * 0.45, 0));
    b.add(tube([top, mid, end], tr * 0.55, tr * 0.18, 7), bark);
    for (const t of [0.45, 0.75, 1.0]) {
      const c = new THREE.CatmullRomCurve3([top, mid, end]).getPointAt(t), s = h * U(r, 0.15, 0.21) * (t === 1 ? 1.1 : 0.9);
      b.add(leafyClump(seed + k * 3 + Math.round(t * 4), q), leaf, new THREE.Matrix4().compose(V(c.x, c.y + s * 0.35, c.z), new THREE.Quaternion().setFromAxisAngle(V(0, 1, 0), r() * TAU), V(s * U(r, 1.05, 1.3), s * U(r, 0.62, 0.78), s * U(r, 1.05, 1.3))));
      if (!q && r() < 0.7) { // aerial roots
        const rx = c.x + U(r, -0.4, 0.4), rz = c.z + U(r, -0.4, 0.4), rooted = r() < 0.35 && okRoot(rx, rz), bot = rooted ? y0 - 0.1 : c.y - U(r, 1.2, 3.2);
        b.add(tube([V(rx, c.y - 0.2, rz), V(rx + U(r, -0.12, 0.12), (c.y + bot) / 2, rz + U(r, -0.12, 0.12)), V(rx, bot, rz)], rooted ? 0.1 : 0.03, rooted ? 0.13 : 0.012, 5), bark);
      }
    }
  }
  b.add(leafyClump(seed + 99, q), leaf, new THREE.Matrix4().compose(V(x, y0 + trunkH + h * 0.32, z), new THREE.Quaternion(), V(h * 0.3, h * 0.2, h * 0.3)));
};
const banyanBarkTex = () => ctex("plBanyanBarkT", 128, 256, (g, r) => {
  g.fillStyle = "#857664"; g.fillRect(0, 0, 128, 256);
  for (let i = 0; i < 40; i++) { const x = r() * 128; g.strokeStyle = r() < 0.6 ? "rgba(40,32,26,0.28)" : "rgba(255,244,226,0.16)"; g.lineWidth = U(r, 2, 5); g.beginPath(); g.moveTo(x, 0); for (let y = 0; y <= 256; y += 32) g.lineTo(x + Math.sin(y * 0.04 + i) * 5, y); g.stroke(); }
});
