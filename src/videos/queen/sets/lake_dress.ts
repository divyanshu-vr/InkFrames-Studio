// LAKE DRESSING (owner SETS-LAKE, phase B): what makes the night shore feel lived in, built for what the NIGHT lens (a
// 22 deg lens from 24 m behind the bonfire) and the BANK lens actually see. Modelled in code, bevelled and rounded,
// in the set's palette (VISUAL_REFS §2c dressing list, §5 moonlit lake):
//   ghat        stone steps from the sand down into the water below the man's spot, stepped cheek walls; his folded
//               shawl and sandals on the top step ("he leaves it on the steps")
//   moorings    a plank boat moored at the left edge with its bamboo pole stuck in the mud, a wooden stake and its rope
//   water       reed and bulrush clumps in the shallows, lotus pads and dry lotus stalks (winter), clear of the thread
//   camp        the guards' things round the bonfire: a charpai with a rolled quilt and a blanket, a big clay water pot
//               and a brass lota, a small guard tent at the right edge, a second shield (buildAwning: a lean-to, unused)
//   sand        the man's footprints from the camp to the ghat, wind ripples, pebbles, dry grass, a driftwood log
// RULES KEPT: no light anywhere but the far lamp and the bonfire (no torch, diya or firefly); nothing on the TILE PATH
// (the carpet of a hundred lies on the sand at |x| < 4.5, z -7..-17, the smaller patches on the path near the fire:
// only flat things there: footprints and sand); the moon, the lamp dot and the thread's path stay clear; the caption
// band (NIGHT z about -1..7) holds only flat sand.
import * as THREE from "three";
import { Batch, V, lam, SURF, latheProfile, roundCyl } from "../build";
import { rng } from "../paint";
import { roundBox, logGeo, blobGeo } from "./organic";
import type { V3 } from "./types";

const TAU = Math.PI * 2, UP = new THREE.Vector3(0, 1, 0), Q = new THREE.Quaternion();
const M4 = (x: number, y: number, z: number, ry = 0, sx = 1, sy = sx, sz = sx) => new THREE.Matrix4().compose(V(x, y, z), new THREE.Quaternion().setFromAxisAngle(UP, ry), V(sx, sy, sz));
const col = (key: string, color: string, surf: Parameters<typeof lam>[2] = SURF.stone) => lam("lkd_" + key, () => ({ color }), surf);
const MAT = {
  step: () => col("step", "#b98d7a"), stepTop: () => col("stepTop", "#c99a84"), stepSide: () => col("stepSide", "#94695a"), moss: () => col("moss", "#8a8f6a"),
  wood: () => col("wood", "#6a4c33", SURF.wood), woodDark: () => col("woodDark", "#4a3424", SURF.wood), woodPale: () => col("woodPale", "#9a7a58", SURF.wood),
  bamboo: () => col("bamboo", "#a88a5a", SURF.wood), rope: () => col("rope", "#b59a6c", SURF.cloth),
  reed: () => col("reed", "#6c7146", SURF.foliage), reedDry: () => col("reedDry", "#9a8a5c", SURF.foliage), cattail: () => col("cattail", "#5a3a26", SURF.cloth),
  pad: () => col("pad", "#3f5a38", SURF.foliage), padDry: () => col("padDry", "#7a6a42", SURF.foliage), stalk: () => col("stalk", "#6a5a3a", SURF.foliage),
  clay: () => col("clay", "#a2553a", SURF.stone), clayDark: () => col("clayDark", "#6e3a2a", SURF.stone), brass: () => col("brass", "#d4a446", SURF.brass),
  cot: () => col("cot", "#8a6440", SURF.wood), weave: () => col("weave", "#cdbb92", SURF.cloth),
  quilt: () => col("quilt", "#8a3f35", SURF.cloth), quilt2: () => col("quilt2", "#d9c9a4", SURF.cloth), blanket: () => col("blanket", "#5b6a86", SURF.cloth),
  awning: () => col("awning", "#cdbf9e", SURF.cloth), awningTrim: () => col("awningTrim", "#9a4a36", SURF.cloth),
  shawl: () => col("shawl", "#d9ccb2", SURF.cloth), sandal: () => col("sandal", "#5a3a26", SURF.wood),
  hide: () => col("hide", "#7a4a30"), iron: () => col("iron", "#7c8288", SURF.iron),
  pebble: () => col("pebble", "#8f8578"), pebble2: () => col("pebble2", "#a69a88"), grass: () => col("grass", "#8e8558", SURF.foliage),
  drift: () => col("drift", "#6a5e52", SURF.wood),
  print: () => lam("lkd_print", () => ({ color: "#7d6e5e", polygonOffset: true, polygonOffsetFactor: -2, polygonOffsetUnits: -4 }), SURF.stone),
};
/** a round stick from a to c */
const stick = (b: Batch, mat: THREE.Material, a: V3, c: V3, r0: number, r1 = r0, seg = 7) => {
  const A = V(...a), C = V(...c), d = C.clone().sub(A), len = d.length();
  Q.setFromUnitVectors(UP, d.normalize());
  b.add(new THREE.CylinderGeometry(r1, r0, len, seg), mat, new THREE.Matrix4().compose(A.add(C).multiplyScalar(0.5), Q.clone(), V(1, 1, 1)));
};
/** a rounded block, base at y0, centred on (x, z) */
const rblock = (b: Batch, mat: THREE.Material, x: number, y0: number, z: number, w: number, h: number, d: number, r = 0.05, ry = 0, wob = 0.008, seed = 0) =>
  b.add(roundBox(w, h, d, { r, wob, freq: 3, seed, step: 0.25 }), mat, M4(x, y0, z, ry));

// =====================================================================================================================
// THE GHAT: stone steps from the sand down into the water, with stepped cheek walls
// =====================================================================================================================
/** x0..x1 = its width; zw = the waterline (the top step's front edge sits there); water = the surface height.
 *  Returns where the man's shawl and sandals lie (on the top step, at the left). */
export const buildGhatSteps = (b: Batch, x0: number, x1: number, zw: number, water: number): V3 => {
  const w = x1 - x0, cx = (x0 + x1) / 2, rise = 0.17, run = 0.5, n = 7;
  // the top step: a landing flush with the sand, between the tile carpet's far edge and the water
  rblock(b, MAT.stepTop(), cx, -0.4, zw + 0.12, w, 0.412, 0.62, 0.035, 0, 0.004, 1);
  for (let k = 1; k <= n; k++) {
    const top = -rise * k, z = zw - 0.19 - run * (k - 0.5);
    // each step a little irregular: blocks of slightly different length, a worn front edge
    const nb = 3;
    for (let j = 0; j < nb; j++) {
      const bw = w / nb, bx = x0 + bw * (j + 0.5);
      rblock(b, k % 2 ? MAT.step() : MAT.stepTop(), bx + (j - 1) * 0.004, top - 0.6, z + (j % 2 ? 0.02 : -0.01), bw - 0.012, 0.6, run + 0.02, 0.03, 0, 0.006, k * 7 + j);
    }
  }
  // the cheek walls: stepped coping that runs down into the water, a little moss at the waterline
  for (const sx of [x0 - 0.17, x1 + 0.17]) {
    const segs = 5;
    for (let k = 0; k < segs; k++) {
      const z = zw - 0.05 - 0.78 * k, h = 0.07 - 0.1 * k;
      rblock(b, MAT.stepSide(), sx, -1.4, z - 0.39, 0.34, 1.4 + h, 0.8, 0.05, 0, 0.01, 40 + k);
      rblock(b, MAT.step(), sx, h - 0.04, z - 0.39, 0.4, 0.08, 0.84, 0.03, 0, 0.004, 50 + k);
      if (h < 0.12 && h > water - 0.05) rblock(b, MAT.moss(), sx, water - 0.03, z - 0.39, 0.36, 0.05, 0.81, 0.02, 0, 0.006, 60 + k);
    }
  }
  // where the man's things will lie (top step, at the left): buildShawl() draws them into their own group
  return [x0 + 0.42, 0.012, zw + 0.14];
};
/** the man's folded shawl and his two sandals at sp (the top step): built into their own group, so the set can show
 *  them only from the moment he drops them (round 3: they were there from shot 2) */
export const buildShawl = (b: Batch, sp: V3) => {
  rblock(b, MAT.shawl(), sp[0], 0.012, sp[2], 0.42, 0.09, 0.3, 0.035, 0.25, 0.006, 3);
  rblock(b, MAT.quilt2(), sp[0] + 0.02, 0.1, sp[2] - 0.01, 0.36, 0.035, 0.24, 0.015, 0.25, 0.004, 4);
  for (const [dx, dz, ry] of [[0.42, 0.06, 0.3], [0.52, -0.08, 0.15]] as const) {
    rblock(b, MAT.sandal(), sp[0] + dx, 0.012, sp[2] + dz, 0.11, 0.035, 0.27, 0.03, ry, 0.002, 5);
    stick(b, MAT.sandal(), [sp[0] + dx - 0.02, 0.05, sp[2] + dz + 0.06], [sp[0] + dx + 0.02, 0.07, sp[2] + dz + 0.07], 0.012, 0.012, 5);
  }
};

// =====================================================================================================================
// MOORINGS: the boat, its pole, a stake and a rope
// =====================================================================================================================
/** a flat-bottomed plank boat (local +z = its length, the prow at +z), floating with its waterline at y = 0 of its
 *  group. Built into its own group so it can bob. */
export const buildBoat = (parent: THREE.Object3D, len = 3.4, beam = 0.95): THREE.Group => {
  const g = new THREE.Group(), b = new Batch();
  const half = (side: number) => {
    // the hull side: a curved plank surface from the keel line up to the gunwale, pointed at both ends
    const nx = 18, ny = 4, pos: number[] = [], idx: number[] = [];
    for (let i = 0; i <= nx; i++) for (let j = 0; j <= ny; j++) {
      const u = i / nx, v = j / ny, z = (u - 0.5) * len, endK = Math.sin(Math.PI * u) ** 0.55;
      const rise = 0.12 * (2 * u - 1) ** 2 * 2.2;                                   // the sheer rises to the ends
      const w = (beam / 2) * endK * (0.62 + 0.38 * v), y = -0.22 + v * (0.46 + rise);
      pos.push(side * w, y, z);
      if (i < nx && j < ny) { const a = i * (ny + 1) + j, c = a + ny + 1; idx.push(a, c, a + 1, a + 1, c, c + 1); }
    }
    const geo = new THREE.BufferGeometry(); geo.setAttribute("position", new THREE.Float32BufferAttribute(pos, 3));
    if (side < 0) for (let k = 0; k < idx.length; k += 3) { const t = idx[k + 1]; idx[k + 1] = idx[k + 2]; idx[k + 2] = t; }
    geo.setIndex(idx); geo.computeVertexNormals();
    const m = lam("lkd_hull", () => ({ color: "#5e4430", side: THREE.DoubleSide }), SURF.wood);
    b.add(geo, m);
  };
  half(1); half(-1);
  // the gunwale rails, two thwarts and the bottom boards inside
  for (const side of [-1, 1]) for (let i = 0; i < 16; i++) {
    const u0 = i / 16, u1 = (i + 1) / 16, at = (u: number): V3 => [side * (beam / 2) * Math.sin(Math.PI * u) ** 0.55, 0.24 + 0.12 * (2 * u - 1) ** 2 * 2.2, (u - 0.5) * len];
    stick(b, MAT.woodPale(), at(u0), at(u1), 0.03, 0.03, 6);
  }
  for (const z of [-0.55, 0.5]) b.add(new THREE.BoxGeometry(beam * 0.84, 0.04, 0.2), MAT.woodPale(), M4(0, 0.12, z));
  // the floor boards sit ABOVE the outside waterline (the lake's surface is one big plane: it must not show inside)
  b.add(new THREE.CircleGeometry(1, 28).rotateX(-Math.PI / 2), MAT.woodDark(), M4(0, 0.045, 0, 0, beam * 0.4, 1, len * 0.43));
  b.build(g, true);
  parent.add(g);
  return g;
};
/** the bamboo pole stuck in the mud (from the water at `foot` up to `top`), a wooden stake and a rope from it */
export const buildMooring = (b: Batch, poleFoot: V3, poleTop: V3, stake: V3, ropeTo: V3) => {
  stick(b, MAT.bamboo(), poleFoot, poleTop, 0.035, 0.028, 8);
  for (let k = 1; k < 6; k++) { const u = k / 6, p: V3 = [poleFoot[0] + (poleTop[0] - poleFoot[0]) * u, poleFoot[1] + (poleTop[1] - poleFoot[1]) * u, poleFoot[2] + (poleTop[2] - poleFoot[2]) * u]; b.add(new THREE.TorusGeometry(0.035, 0.008, 5, 10).rotateX(Math.PI / 2), MAT.woodPale(), M4(...p)); }
  stick(b, MAT.wood(), [stake[0], stake[1] - 0.8, stake[2]], [stake[0] + 0.03, stake[1] + 0.62, stake[2]], 0.07, 0.055, 9);
  b.add(new THREE.TorusGeometry(0.075, 0.018, 6, 12).rotateX(Math.PI / 2), MAT.rope(), M4(stake[0] + 0.02, stake[1] + 0.48, stake[2]));
  // the rope: a slack curve from the stake to the boat
  const n = 10, a = V(stake[0] + 0.02, stake[1] + 0.48, stake[2]), c = V(...ropeTo);
  let prev = a.clone();
  for (let i = 1; i <= n; i++) { const u = i / n, p = a.clone().lerp(c, u); p.y -= 0.35 * Math.sin(Math.PI * u); stick(b, MAT.rope(), [prev.x, prev.y, prev.z], [p.x, p.y, p.z], 0.012, 0.012, 5); prev = p; }
};

// =====================================================================================================================
// IN THE SHALLOWS: reeds and bulrushes, lotus pads and dry stalks
// =====================================================================================================================
/** a flat tapering reed blade from the foot up to a bending tip */
const blade = (b: Batch, mat: THREE.Material, x: number, y0: number, z: number, h: number, w: number, lean: number, yaw: number) => {
  const pos: number[] = [], idx: number[] = [], n = 5;
  for (let i = 0; i <= n; i++) {
    const u = i / n, ww = w * (1 - u) ** 0.8 + 0.002, bend = lean * u * u;
    pos.push(-ww / 2, h * u, bend, ww / 2, h * u, bend);
    if (i < n) { const a = i * 2; idx.push(a, a + 2, a + 1, a + 1, a + 2, a + 3); }
  }
  const g = new THREE.BufferGeometry(); g.setAttribute("position", new THREE.Float32BufferAttribute(pos, 3)); g.setIndex(idx); g.computeVertexNormals();
  b.add(g, mat, M4(x, y0, z, yaw));
};
/** reed and bulrush clumps: [x, z, n, height] standing in the shallows (feet under the water) */
export const buildShallows = (b: Batch, clumps: [number, number, number, number][], water: number, seed = 31) => {
  const r = rng(seed), green = lam("lkd_reedBlade", () => ({ color: "#6c7146", side: THREE.DoubleSide }), SURF.foliage), dry = lam("lkd_reedBladeDry", () => ({ color: "#9a8a5c", side: THREE.DoubleSide }), SURF.foliage);
  for (const [x, z, n, h] of clumps) for (let i = 0; i < n; i++) {
    const a = r() * TAU, d = Math.sqrt(r()) * 0.45, px = x + Math.cos(a) * d, pz = z + Math.sin(a) * d * 0.7, hh = h * (0.55 + 0.6 * r());
    if (r() < 0.62) blade(b, r() < 0.3 ? dry : green, px, water - 0.25, pz, hh, 0.035 + 0.02 * r(), (r() - 0.5) * 0.5 * hh, r() * TAU);
    else {
      // a bulrush: a round stem with a dark brown head and a thin spike
      const lx = (r() - 0.5) * 0.18 * hh, top: V3 = [px + lx, water + hh, pz];
      stick(b, MAT.reed(), [px, water - 0.25, pz], top, 0.011, 0.007, 5);
      stick(b, MAT.cattail(), [top[0] - lx * 0.12, top[1] - 0.2, top[2]], [top[0], top[1] - 0.02, top[2]], 0.026, 0.024, 7);
      stick(b, MAT.reed(), [top[0], top[1] - 0.02, top[2]], [top[0] + lx * 0.05, top[1] + 0.12, top[2]], 0.005, 0.002, 4);
    }
  }
};
/** (round 3) the same reed and bulrush clumps, but SWAYING: each clump is split into three groups pivoting at its
 *  foot, each on its own slow beat (swayShallows). Returns the groups. */
export const buildShallowsSway = (parent: THREE.Object3D, clumps: [number, number, number, number][], water: number, seed = 31): THREE.Group[] => {
  const out: THREE.Group[] = [];
  clumps.forEach((c, ci) => {
    const subs = [0, 1, 2].map(() => new Batch());
    // the clump is built about its own foot (as buildShallows does), its blades shared out round-robin
    const r = rng(seed + ci * 7), green = lam("lkd_reedBlade", () => ({ color: "#6c7146", side: THREE.DoubleSide }), SURF.foliage), dry = lam("lkd_reedBladeDry", () => ({ color: "#9a8a5c", side: THREE.DoubleSide }), SURF.foliage);
    for (let i = 0; i < c[2]; i++) {
      const b = subs[i % 3], a = r() * TAU, d = Math.sqrt(r()) * 0.45, px = Math.cos(a) * d, pz = Math.sin(a) * d * 0.7, hh = c[3] * (0.55 + 0.6 * r());
      if (r() < 0.62) blade(b, r() < 0.3 ? dry : green, px, water - 0.25, pz, hh, 0.035 + 0.02 * r(), (r() - 0.5) * 0.5 * hh, r() * TAU);
      else {
        const lx = (r() - 0.5) * 0.18 * hh, top: V3 = [px + lx, water + hh, pz];
        stick(b, MAT.reed(), [px, water - 0.25, pz], top, 0.011, 0.007, 5);
        stick(b, MAT.cattail(), [top[0] - lx * 0.12, top[1] - 0.2, top[2]], [top[0], top[1] - 0.02, top[2]], 0.026, 0.024, 7);
        stick(b, MAT.reed(), [top[0], top[1] - 0.02, top[2]], [top[0] + lx * 0.05, top[1] + 0.12, top[2]], 0.005, 0.002, 4);
      }
    }
    subs.forEach((b, k) => {
      // pivot at the water line: the group sits at (x, water, z) and its geometry is offset down by `water`
      const g = new THREE.Group(), inner = new THREE.Group();
      g.position.set(c[0], water, c[1]); inner.position.set(0, -water, 0); g.add(inner);
      b.build(inner, false);
      g.userData.ph = hash(ci * 3 + k, 4) * TAU; g.userData.f = 0.22 + 0.14 * hash(ci * 3 + k, 5); g.userData.a = 0.08 + 0.05 * hash(ci * 3 + k, 6);
      parent.add(g); out.push(g);
    });
  });
  return out;
};
/** sway the reed groups: slow, a little gusty, never fast (k = wind 0..1) */
export const swayShallows = (groups: THREE.Group[], t: number, k = 1) => {
  for (const g of groups) {
    const ph = g.userData.ph as number, f = g.userData.f as number, a = (g.userData.a as number) * k;
    const gust = 0.75 + 0.25 * Math.sin(t * 0.21 + ph * 0.5);
    g.rotation.z = a * gust * Math.sin(TAU * f * t + ph);
    g.rotation.x = 0.45 * a * gust * Math.sin(TAU * f * 0.73 * t + ph * 1.7);
  }
};
const hash = (i: number, s = 0) => { const v = Math.sin(i * 127.1 + s * 311.7) * 43758.5453; return v - Math.floor(v); };
/** lotus pads lying on the water and a few dry lotus stalks bent over (winter): [x, z, radius] pads, [x, z, h] stalks */
export const buildLotus = (b: Batch, pads: [number, number, number][], stalks: [number, number, number][], water: number, seed = 17) => {
  const r = rng(seed);
  for (const [x, z, rad] of pads) {
    const g = new THREE.CircleGeometry(1, 22, 0.25, TAU - 0.5).rotateX(-Math.PI / 2);
    b.add(g, r() < 0.3 ? MAT.padDry() : MAT.pad(), M4(x, water + 0.015, z, r() * TAU, rad, 1, rad * (0.9 + 0.2 * r())));
  }
  for (const [x, z, h] of stalks) {
    const lean = 0.25 + 0.25 * r(), a = r() * TAU, top: V3 = [x + Math.cos(a) * lean * h, water + h, z + Math.sin(a) * lean * h];
    stick(b, MAT.stalk(), [x, water - 0.2, z], top, 0.012, 0.009, 5);
    // the dry seed head, nodding
    b.add(latheProfile([[0, 0], [0.03, 0.01], [0.055, 0.05], [0.05, 0.075], [0, 0.08]], 12), MAT.padDry(), new THREE.Matrix4().compose(V(...top), new THREE.Quaternion().setFromEuler(new THREE.Euler(0.4 + r() * 0.6, a, 0.5)), V(1, 1, 1)));
  }
};

// =====================================================================================================================
// THE GUARDS' CAMP round the bonfire
// =====================================================================================================================
/** a big clay water pot (matka) with a brass lota upturned on its mouth, standing at (x, z) */
export const buildWaterPot = (b: Batch, x: number, z: number, s = 1, lota = true) => {
  const pot: [number, number][] = [[0, 0], [0.1, 0.005], [0.2, 0.05], [0.27, 0.15], [0.29, 0.25], [0.26, 0.36], [0.17, 0.44], [0.115, 0.48], [0.11, 0.5], [0.135, 0.53], [0.12, 0.545], [0.095, 0.53], [0.09, 0.46], [0, 0.46]];
  b.add(latheProfile(pot.map(([rr, y]) => [rr * s, y * s] as [number, number]), 28), MAT.clay(), M4(x, 0, z));
  b.add(new THREE.TorusGeometry(0.28 * s, 0.006 * s, 4, 28).rotateX(Math.PI / 2), MAT.clayDark(), M4(x, 0.27 * s, z));
  b.add(blobGeo(0.34 * s, 0.05, 3, 0.2), MAT.clayDark(), M4(x, -0.01, z));           // the damp ring it stands in
  if (lota) {
    const l: [number, number][] = [[0, 0], [0.04, 0.0], [0.065, 0.03], [0.07, 0.06], [0.05, 0.095], [0.03, 0.11], [0.035, 0.13], [0, 0.13]];
    b.add(latheProfile(l.map(([rr, y]) => [rr * s, y * s] as [number, number]), 20).rotateX(Math.PI), MAT.brass(), M4(x, 0.675 * s, z));
  }
};
/** the charpai (rope cot): turned legs, a woven bed; a rolled quilt at its far end and a blanket hanging off its side.
 *  Centre (x, z), its length along z, top at h. */
export const buildCharpai = (b: Batch, x: number, z: number, len = 1.8, w = 0.8, h = 0.42, ry = 0) => {
  const m = M4(x, 0, z, ry), add = (g: THREE.BufferGeometry, mat: THREE.Material, l: THREE.Matrix4) => b.add(g, mat, new THREE.Matrix4().multiplyMatrices(m, l));
  for (const sx of [-1, 1]) for (const sz of [-1, 1]) add(latheProfile([[0, 0], [0.045, 0], [0.05, 0.08], [0.035, 0.16], [0.05, 0.26], [0.04, h], [0, h]], 12), MAT.cot(), M4(sx * (w / 2 - 0.05), 0, sz * (len / 2 - 0.05)));
  for (const sx of [-1, 1]) add(new THREE.CylinderGeometry(0.035, 0.035, len, 8).rotateX(Math.PI / 2), MAT.cot(), M4(sx * (w / 2 - 0.05), h - 0.05, 0));
  for (const sz of [-1, 1]) add(new THREE.CylinderGeometry(0.035, 0.035, w, 8).rotateZ(Math.PI / 2), MAT.cot(), M4(0, h - 0.05, sz * (len / 2 - 0.05)));
  add(new THREE.BoxGeometry(w - 0.12, 0.025, len - 0.12), MAT.weave(), M4(0, h - 0.05, 0));
  // the rolled quilt at the far end, the blanket folded over the near half and hanging down the right side
  add(new THREE.CapsuleGeometry(0.13, w - 0.32, 5, 12).rotateZ(Math.PI / 2), MAT.quilt(), M4(0, h + 0.1, -len / 2 + 0.22));
  add(roundBox(w * 0.7, 0.05, len * 0.26, { r: 0.025, step: 0.2 }), MAT.blanket(), M4(-w * 0.1, h - 0.04, len * 0.22, 0.12));
  add(roundBox(0.035, h * 0.55, len * 0.22, { r: 0.012, step: 0.2, wob: 0.01, freq: 4 }), MAT.blanket(), M4(w / 2 + 0.01, h * 0.42, len * 0.24));
};
/** a lean-to awning: two front poles (h high) along z from za to zb at x, the cloth sloping back to pegs at x + depth;
 *  a rolled bedding and a folded blanket under it */
export const buildAwning = (b: Batch, x: number, za: number, zb: number, h = 1.85, depth = 1.5) => {
  for (const z of [za, zb]) { stick(b, MAT.wood(), [x, 0, z], [x, h + 0.12, z], 0.03, 0.025, 7); stick(b, MAT.rope(), [x, h + 0.08, z], [x - 0.5, 0, z + (z === za ? -0.35 : 0.35)], 0.008, 0.008, 4); }
  const nz = 12, nx = 6, pos: number[] = [], idx: number[] = [];
  for (let i = 0; i <= nz; i++) for (let j = 0; j <= nx; j++) {
    const u = i / nz, v = j / nx, z = za + (zb - za) * u, sag = 0.12 * Math.sin(Math.PI * u) * Math.sin(Math.PI * v);
    pos.push(x + depth * v, h * (1 - v) + 0.05 - sag, z);
    if (i < nz && j < nx) { const a = i * (nx + 1) + j, c = a + nx + 1; idx.push(a, c, a + 1, a + 1, c, c + 1); }
  }
  const g = new THREE.BufferGeometry(); g.setAttribute("position", new THREE.Float32BufferAttribute(pos, 3)); g.setIndex(idx); g.computeVertexNormals();
  b.add(g, lam("lkd_awningCloth", () => ({ color: "#cdbf9e", side: THREE.DoubleSide }), SURF.cloth));
  stick(b, MAT.awningTrim(), [x - 0.01, h + 0.05, za], [x - 0.01, h + 0.05, zb], 0.025, 0.025, 6);
  b.add(new THREE.CapsuleGeometry(0.16, 0.9, 5, 12).rotateX(Math.PI / 2), MAT.quilt(), M4(x + 0.75, 0.16, (za + zb) / 2 + 0.2));
  b.add(roundBox(0.7, 0.12, 0.55, { r: 0.04, step: 0.2 }), MAT.blanket(), M4(x + 0.6, 0, (za + zb) / 2 - 0.55, 0.3));
};
/** a small round guard tent: a cloth wall, a conical roof with a trim band, a finial, the door flap toward `doorYaw` */
export const buildTent = (b: Batch, x: number, z: number, r: number, doorYaw = 0) => {
  const wall = r * 0.62, roof = r * 0.92, cloth = col("tentCloth", "#ddd2ba", SURF.cloth), trim = col("tentTrim", "#a8503a", SURF.cloth);
  b.add(roundCyl(r, wall, 0.04, 28), cloth, M4(x, 0, z));
  b.add(new THREE.CylinderGeometry(r * 1.05, r * 1.05, wall * 0.13, 28, 1, true), trim, M4(x, wall * 0.93, z));
  b.add(new THREE.ConeGeometry(r * 1.1, roof, 28), cloth, M4(x, wall + roof / 2, z));
  b.add(new THREE.SphereGeometry(r * 0.06, 10, 8), MAT.brass(), M4(x, wall + roof + r * 0.04, z));
  b.add(new THREE.BoxGeometry(r * 0.42, wall * 0.82, 0.03), col("tentDoor", "#3a2a2c"), M4(x + Math.sin(doorYaw) * r * 1.0, wall * 0.41, z + Math.cos(doorYaw) * r * 1.0, doorYaw));
  for (const a of [doorYaw - 0.9, doorYaw + 0.9, doorYaw + Math.PI]) stick(b, MAT.rope(), [x + Math.sin(a) * r * 1.05, wall * 0.95, z + Math.cos(a) * r * 1.05], [x + Math.sin(a) * r * 1.7, 0, z + Math.cos(a) * r * 1.7], 0.008, 0.008, 4);
};
/** a round hide shield leaning against something at p (its centre), facing yaw */
export const buildShield = (b: Batch, p: V3, yaw: number, tilt = 0.35) => {
  const m = new THREE.Matrix4().compose(V(...p), new THREE.Quaternion().setFromEuler(new THREE.Euler(-tilt, yaw, 0, "YXZ")), V(1, 1, 1));
  b.add(latheProfile([[0, 0.06], [0.12, 0.055], [0.26, 0.035], [0.33, 0.0], [0.34, -0.02], [0, -0.02]], 28).rotateX(Math.PI / 2), MAT.hide(), m);
  for (let k = 0; k < 4; k++) { const a = (k / 4) * TAU + 0.4; b.add(new THREE.SphereGeometry(0.03, 8, 6), MAT.iron(), new THREE.Matrix4().multiplyMatrices(m, M4(Math.cos(a) * 0.15, Math.sin(a) * 0.15, 0.05))); }
  b.add(new THREE.SphereGeometry(0.06, 10, 8), MAT.iron(), new THREE.Matrix4().multiplyMatrices(m, M4(0, 0, 0.07)));
};

// =====================================================================================================================
// THE SAND: footprints, wind ripples, pebbles, dry grass, a driftwood log
// =====================================================================================================================
/** bare footprints along a path of ground points [x, z] (left, right, left ...), stride ~0.7 m */
export const buildFootprints = (b: Batch, path: [number, number][], stride = 0.7, seed = 7) => {
  const r = rng(seed), pts: [number, number][] = [];
  // resample the path evenly
  let carry = 0;
  for (let i = 1; i < path.length; i++) {
    const [ax, az] = path[i - 1], [bx, bz] = path[i], L = Math.hypot(bx - ax, bz - az);
    for (let d = carry; d < L; d += stride) pts.push([ax + ((bx - ax) * d) / L, az + ((bz - az) * d) / L]);
    carry = (carry - L) % stride; if (carry < 0) carry += stride;
  }
  const foot = new THREE.CircleGeometry(1, 14).rotateX(-Math.PI / 2);
  pts.forEach(([x, z], i) => {
    const nx = i + 1 < pts.length ? pts[i + 1][0] - x : x - pts[i - 1][0], nz = i + 1 < pts.length ? pts[i + 1][1] - z : z - pts[i - 1][1];
    const yaw = Math.atan2(nx, nz), side = i % 2 ? 1 : -1, ox = Math.cos(yaw) * 0.1 * side, oz = -Math.sin(yaw) * 0.1 * side, j = (r() - 0.5) * 0.05;
    const m = M4(x + ox + j, 0.003, z + oz, yaw);
    b.add(foot, MAT.print(), new THREE.Matrix4().multiplyMatrices(m, M4(0, 0, 0.06, 0, 0.055, 1, 0.1)));     // ball of the foot
    b.add(foot, MAT.print(), new THREE.Matrix4().multiplyMatrices(m, M4(0, 0, -0.09, 0, 0.042, 1, 0.065)));  // heel
    for (let t = 0; t < 3; t++) b.add(foot, MAT.print(), new THREE.Matrix4().multiplyMatrices(m, M4((t - 1) * 0.03 * side + 0.01 * side, 0, 0.17 - Math.abs(t - 1) * 0.015, 0, 0.014, 1, 0.016)));
  });
};
/** pebbles and dry grass tufts over a rectangle of sand (the wind ripples are in the sand's texture, lake_kit.ts).
 *  keepOut(x, z) = true where nothing may stand (the tile path) */
export const buildSand = (b: Batch, x0: number, x1: number, z0: number, z1: number, keepOut: (x: number, z: number) => boolean, seed = 23) => {
  const r = rng(seed);
  // pebbles
  for (let i = 0; i < 90; i++) {
    const x = x0 + (x1 - x0) * r(), z = z0 + (z1 - z0) * r();
    if (keepOut(x, z)) continue;
    const s = 0.02 + 0.05 * r() ** 2;
    b.add(blobGeo(s, s * 0.7, i, 0.25, 8), r() < 0.5 ? MAT.pebble() : MAT.pebble2(), M4(x, -0.005, z, r() * TAU, 1, 1, 0.8 + 0.4 * r()));
  }
  // dry grass tufts
  const gm = lam("lkd_grassBlade", () => ({ color: "#8e8558", side: THREE.DoubleSide }), SURF.foliage);
  for (let i = 0; i < 26; i++) {
    const x = x0 + (x1 - x0) * r(), z = z0 + (z1 - z0) * r();
    if (keepOut(x, z)) continue;
    const n = 5 + Math.floor(6 * r()), h = 0.12 + 0.2 * r();
    for (let k = 0; k < n; k++) blade(b, gm, x + (r() - 0.5) * 0.08, 0, z + (r() - 0.5) * 0.08, h * (0.6 + 0.6 * r()), 0.014, (r() - 0.5) * 0.25, r() * TAU);
  }
};
/** a grey driftwood log half sunk in the sand, along yaw, from (x, z) */
export const buildDriftwood = (b: Batch, x: number, z: number, len: number, yaw: number, r0 = 0.15) => {
  b.add(logGeo(r0, len, 5, 0.18), MAT.drift(), M4(x, r0 * 0.45, z, yaw));
  // the sawn end, pale, and a dark knot
  b.add(new THREE.CircleGeometry(r0 * 0.96, 16), col("driftEnd", "#b39a78", SURF.wood), M4(x + Math.cos(yaw) * (len + 0.002), r0 * 0.45, z - Math.sin(yaw) * (len + 0.002), yaw + Math.PI / 2));
  stick(b, MAT.drift(), [x + Math.cos(yaw) * len * 0.7, r0 * 0.5, z - Math.sin(yaw) * len * 0.7], [x + Math.cos(yaw) * len * 0.85, 0.38, z - Math.sin(yaw) * len * 0.85 - 0.2], 0.04, 0.015, 6);
};
export { roundCyl };
