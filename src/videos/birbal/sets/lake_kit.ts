// LAKE KIT (owner SETS-LAKE): the builders of the lake set (sets/lake.ts). BLOCKING LEVEL (phase A): the main forms at
// their final size and place, flat sandstone colours, no carving or painted detail yet.
//   far shore   buildRidge: ONE palace ridge across the water (research/VISUAL_REFS.md §2c): terraces of red sandstone,
//               the two-storey pavilion with the lamp window, the elephant gate (two stone elephants on pedestals,
//               trunks raised and meeting over the arch), the tusk-studded round tower at the water's edge, a long
//               wall of small arches, flat-roofed ranges and a stepped pillared pavilion on the skyline
//   near bank   royalSpot (canopy on four poles, carpet, bolster, the draped casket stand, torch poles), camp (tents,
//               trees, plain standards: NO palace on this side), bonfire (log cone, spare woodpile, spears and
//               shields), ghat (stone steps into the water), reeds
// Every world material goes through lam() (two-tone); nothing here is self-lit.
import * as THREE from "three";
import { Batch, V, lam, boxGeo, SURF } from "../build";
import { ctex, rng } from "../paint";
import { taperTube, tree } from "./nature";
import type { V3 } from "./types";

const TAU = Math.PI * 2;
const Q = new THREE.Quaternion(), UP = new THREE.Vector3(0, 1, 0);
/** translate, turn about y, scale */
export const M4 = (x: number, y: number, z: number, ry = 0, sx = 1, sy = sx, sz = sx) =>
  new THREE.Matrix4().compose(V(x, y, z), new THREE.Quaternion().setFromAxisAngle(UP, ry), V(sx, sy, sz));
const col = (key: string, color: string, surf: Parameters<typeof lam>[2] = SURF.stone) => lam("lk_" + key, () => ({ color }), surf);
/** a round stick from a to c (radius r0 at a, r1 at c) */
const stick = (b: Batch, mat: THREE.Material, a: V3, c: V3, r0: number, r1 = r0, seg = 8) => {
  const A = V(...a), C = V(...c), d = C.clone().sub(A), len = d.length();
  Q.setFromUnitVectors(UP, d.normalize());
  b.add(new THREE.CylinderGeometry(r1, r0, len, seg), mat, new THREE.Matrix4().compose(A.add(C).multiplyScalar(0.5), Q.clone(), V(1, 1, 1)));
};
const bx = (b: Batch, mat: THREE.Material, x0: number, x1: number, y0: number, y1: number, z0: number, z1: number) =>
  b.add(boxGeo(V(Math.min(x0, x1), y0, Math.min(z0, z1)), V(Math.max(x0, x1), y1, Math.max(z0, z1))), mat);

// ---------------- materials ----------------
export const sandTex = () => ctex("lkSand3", 1024, 1024, (g, r) => {
  // (phase B) pale sand and dried mud: soft light and dark patches, low WIND RIPPLES (wavy crests about 12 cm apart:
  // the texture tiles every 5 m), speckle. Seamless.
  const S = 1024;
  g.fillStyle = "#b9a792"; g.fillRect(0, 0, S, S);
  for (let i = 0; i < 180; i++) {
    const x = r() * S, y = r() * S, rad = 40 + r() * 140, lightBlob = r() < 0.5;
    for (const ox of [-S, 0, S]) for (const oy of [-S, 0, S]) {
      const gr = g.createRadialGradient(x + ox, y + oy, 0, x + ox, y + oy, rad);
      gr.addColorStop(0, lightBlob ? "rgba(214,198,176,0.18)" : "rgba(146,128,108,0.16)"); gr.addColorStop(1, "rgba(0,0,0,0)");
      g.fillStyle = gr; g.fillRect(x + ox - rad, y + oy - rad, rad * 2, rad * 2);
    }
  }
  // wind ripples: 42 rows, each a wavy crest (lit side) over a soft trough; their strength drifts across the tile
  const rows = 42, P = S / rows, TAU = Math.PI * 2;
  const ph = [r(), r(), r(), r()].map((v) => v * TAU);
  for (let k = 0; k < rows; k++) {
    // each crest fades in and out along its length (the wind left some ripples and smoothed others)
    for (const [dy, rgb, a0, w] of [[0, "222,208,186", 0.15, 2.0], [P * 0.32, "120,104,88", 0.11, 3.0]] as const) {
      g.lineWidth = w;
      for (let x = 0; x < S; x += 16) {
        const y = (xx: number) => { const u = (xx / S) * TAU; return k * P + dy + 7 * Math.sin(u * 2 + ph[0] + k * 0.31) + 4 * Math.sin(u * 5 + ph[1] - k * 0.17) + 3 * Math.sin(u * 3 + ph[2] + k * 0.9); };
        const u = (x / S) * TAU, fade = Math.max(0, 0.5 + 0.5 * Math.sin(u * 3 + k * 1.7 + ph[3]) * Math.sin(u * 2 - k * 0.6));
        if (fade < 0.06) continue;
        g.strokeStyle = `rgba(${rgb},${(a0 * fade).toFixed(3)})`; g.beginPath(); g.moveTo(x, y(x)); g.lineTo(x + 8, y(x + 8)); g.lineTo(x + 16, y(x + 16)); g.stroke();
      }
    }
  }
  // speckle: grit and tiny shells
  for (let i = 0; i < 2600; i++) { const v = r(); g.fillStyle = v < 0.5 ? "rgba(96,82,70,0.35)" : "rgba(236,226,208,0.4)"; g.fillRect(r() * S, r() * S, 1 + r() * 2, 1 + r() * 1.5); }
});
const sandM = () => lam("lk_sand", () => { const t = sandTex(); t.wrapS = t.wrapT = THREE.RepeatWrapping; return { map: t }; }, { rough: 0.95 });
const MAT = {
  wet: () => col("wet", "#8d7e6e"), camp: () => col("camp", "#a79c7c"), bed: () => col("bed", "#27324a"),
  step: () => col("step", "#b98d7a"), stepSide: () => col("stepSide", "#9a6c5a"),
  rs: () => col("rs", "#a5523f"), rs2: () => col("rs2", "#8c4435"), rsTrim: () => col("rsTrim", "#c07258"), rsDark: () => col("rsDark", "#2b1a1e"),
  plaster: () => col("plaster", "#d9cfc0"), earth: () => col("earth", "#6c574b"), farTree: () => col("farTree", "#39472c", SURF.foliage),
  eleph: () => col("eleph", "#8f8c8a"), ivory: () => col("ivory", "#e4dac6"),
  red: () => col("red", "#c6402b", SURF.cloth), crimson: () => col("crimson", "#a32b2f", SURF.cloth), indigo: () => col("indigo", "#263a6b", SURF.cloth),
  gold: () => col("gold", "#e3b03a", SURF.brass), tent: () => col("tent", "#e6dcc6", SURF.cloth), tentTrim: () => col("tentTrim", "#b5553f", SURF.cloth),
  pole: () => col("pole", "#6e5232", SURF.wood), log: () => col("log", "#5a3f2c", SURF.wood), logEnd: () => col("logEnd", "#c79a62", SURF.wood),
  iron: () => col("iron", "#7c8288", SURF.iron), hide: () => col("hide", "#7a4a30"), reed: () => col("reed", "#6f7440", SURF.foliage), reedHead: () => col("reedHead", "#5a3c28"),
};

// =====================================================================================================================
// THE FAR SHORE: one palace ridge
// =====================================================================================================================
/** a stone elephant in profile: local +x is where it faces (trunk raised), feet at y = 0, about 3 m at the shoulder */
const elephant = (b: Batch, m: THREE.Matrix4) => {
  const E = MAT.eleph(), add = (g: THREE.BufferGeometry, l: THREE.Matrix4) => b.add(g, E, new THREE.Matrix4().multiplyMatrices(m, l));
  const ball = new THREE.SphereGeometry(1, 20, 14);
  add(ball, M4(0, 2.35, 0, 0, 1.95, 1.4, 1.05));                                 // body
  add(ball, M4(1.75, 3.0, 0, 0, 0.98, 1.08, 0.9));                               // head
  add(ball, M4(1.75, 3.95, 0, 0, 0.5, 0.3, 0.6));                                // brow dome
  for (const s of [-1, 1]) {
    add(ball, M4(1.3, 3.0, s * 0.88, 0, 0.62, 0.95, 0.16));                      // ear
    for (const lx of [-1.15, 1.05]) add(new THREE.CylinderGeometry(0.4, 0.46, 1.7, 12), M4(lx, 0.85, s * 0.48));   // legs
    add(new THREE.ConeGeometry(0.11, 0.9, 6).rotateZ(-Math.PI / 2 - 0.5), M4(2.55, 2.4, s * 0.36));                 // tusk
  }
  // the trunk, raised: it ends 3.9 m ahead of the middle of the body and 6.3 m up, where the other trunk meets it
  add(taperTube([V(2.45, 2.9, 0), V(3.1, 2.75, 0), V(3.6, 3.6, 0), V(3.75, 5.0, 0), V(3.9, 6.3, 0)], 0.42, 0.17, 10), new THREE.Matrix4());
  add(new THREE.CylinderGeometry(0.05, 0.09, 1.2, 6), M4(-1.9, 2.3, 0));         // tail
  // the carved saddle cloth: a slab over the back
  b.add(boxGeo(V(-1.0, 3.1, -1.12), V(0.9, 3.85, 1.12)), MAT.rsTrim(), m);
};
/** Hiran Minar: a tapering round tower on an octagonal base, bristling with stone tusks, a lantern kiosk on top */
const tuskTower = (b: Batch, x: number, y0: number, z: number) => {
  const S = MAT.rs(), T = MAT.rsTrim();
  b.add(new THREE.CylinderGeometry(4.3, 4.9, 3.2, 8), MAT.rs2(), M4(x, y0 + 1.6, z, Math.PI / 8));
  b.add(new THREE.CylinderGeometry(4.5, 4.5, 0.35, 8), T, M4(x, y0 + 3.3, z, Math.PI / 8));
  const H = 14.6, r0 = 2.65, r1 = 1.8;
  b.add(new THREE.CylinderGeometry(r1, r0, H, 24), S, M4(x, y0 + 3.4 + H / 2, z));
  const tusk = new THREE.ConeGeometry(0.2, 1.5, 6).rotateZ(-Math.PI / 2 + 0.22).translate(0.7, 0, 0);
  for (let j = 0; j < 9; j++) {
    const yy = y0 + 4.7 + j * 1.45, rr = r0 + (r1 - r0) * ((yy - y0 - 3.4) / H);
    for (let k = 0; k < 12; k++) {
      const a = ((k + (j % 2) * 0.5) / 12) * TAU;
      b.add(tusk, MAT.ivory(), new THREE.Matrix4().compose(V(x + Math.cos(a) * rr, yy, z - Math.sin(a) * rr), new THREE.Quaternion().setFromAxisAngle(UP, a), V(1, 1, 1)));
    }
  }
  const gy = y0 + 3.4 + H;
  b.add(new THREE.CylinderGeometry(2.7, 1.9, 0.7, 24), T, M4(x, gy + 0.35, z));                 // corbelled gallery
  b.add(new THREE.CylinderGeometry(2.7, 2.7, 0.55, 24, 1, true), S, M4(x, gy + 0.95, z));       // its rail
  b.add(new THREE.CylinderGeometry(1.05, 1.15, 2.3, 8), S, M4(x, gy + 1.85, z, Math.PI / 8));   // lantern
  b.add(new THREE.CylinderGeometry(1.75, 1.75, 0.16, 16), T, M4(x, gy + 3.05, z));              // eave
  b.add(new THREE.SphereGeometry(1.2, 18, 9, 0, TAU, 0, Math.PI / 2), MAT.plaster(), M4(x, gy + 3.1, z));
  b.add(new THREE.ConeGeometry(0.1, 0.9, 6), MAT.gold(), M4(x, gy + 4.7, z));
};
/** a small domed kiosk (chhatri): a platform of side s, four pillars, a deep eave, a low plastered dome */
const kiosk = (b: Batch, x: number, y: number, z: number, s: number) => {
  const S = MAT.rs(), T = MAT.rsTrim();
  for (const sx of [-1, 1]) for (const sz of [-1, 1]) bx(b, S, x + sx * s * 0.4 - 0.09 * s, x + sx * s * 0.4 + 0.09 * s, y, y + 0.72 * s, z + sz * s * 0.4 - 0.09 * s, z + sz * s * 0.4 + 0.09 * s);
  bx(b, T, x - 0.68 * s, x + 0.68 * s, y + 0.72 * s, y + 0.8 * s, z - 0.68 * s, z + 0.68 * s);
  bx(b, S, x - 0.48 * s, x + 0.48 * s, y + 0.8 * s, y + 0.9 * s, z - 0.48 * s, z + 0.48 * s);
  b.add(new THREE.SphereGeometry(0.46 * s, 18, 9, 0, TAU, 0, Math.PI / 2), MAT.plaster(), M4(x, y + 0.9 * s, z, 0, 1, 0.82, 1));
  b.add(new THREE.ConeGeometry(0.04 * s, 0.3 * s, 6), MAT.gold(), M4(x, y + 1.42 * s, z));
};
/** a pillared verandah: a slab floor at y0, pillars up to the beam, a dark back wall, a deep sloping eave (chhajja) */
const verandah = (b: Batch, x0: number, x1: number, y0: number, h: number, zf: number, depth: number, bays: number, eave = 1.1) => {
  const S = MAT.rs(), T = MAT.rsTrim(), D = MAT.rsDark();
  bx(b, D, x0 + 0.2, x1 - 0.2, y0, y0 + h, zf - depth, zf - depth + 0.3);            // the dark room behind
  bx(b, MAT.rs2(), x0, x1, y0, y0 + h, zf - depth - 1.2, zf - depth);                // back mass
  bx(b, S, x0, x1, y0 - 0.35, y0, zf - depth, zf + 0.35);                            // floor slab
  for (let i = 0; i <= bays; i++) {
    const px = x0 + ((x1 - x0) * i) / bays;
    bx(b, S, px - 0.24, px + 0.24, y0, y0 + h - 0.5, zf - 0.24, zf + 0.24);          // pillar
    bx(b, T, px - 0.62, px + 0.62, y0 + h - 0.78, y0 + h - 0.5, zf - 0.3, zf + 0.3); // bracket
    bx(b, T, px - 0.34, px + 0.34, y0, y0 + 0.4, zf - 0.34, zf + 0.34);              // base
  }
  bx(b, S, x0 - 0.3, x1 + 0.3, y0 + h - 0.5, y0 + h, zf - depth, zf + 0.4);          // beam and roof slab
  bx(b, T, x0 - eave, x1 + eave, y0 + h - 0.16, y0 + h + 0.06, zf - depth - 0.2, zf + eave);   // the eave
  bx(b, S, x0 - 0.2, x1 + 0.2, y0 + h + 0.06, y0 + h + 0.7, zf - 0.1, zf + 0.15);    // parapet
};
/** the far shore. lamp = the palace window's lamp (the pavilion is built round it); shoreZ = the far waterline */
export const buildRidge = (b: Batch, lamp: V3, shoreZ: number) => {
  const S = MAT.rs(), S2 = MAT.rs2(), T = MAT.rsTrim(), D = MAT.rsDark(), r = rng(71);
  const Z1 = shoreZ - 14, Z2 = shoreZ - 52, Y1 = 2.2, Y2 = 7.6, Y3 = 13;
  // three terraces: the quay at the water, the long wall of small arches, the ridge top
  bx(b, S2, -520, 520, -3, Y1, Z1, shoreZ);
  bx(b, T, -520, 520, Y1, Y1 + 0.3, shoreZ - 0.9, shoreZ + 0.25);
  bx(b, S, -520, 520, -3, Y2, Z2, Z1);
  bx(b, T, -520, 520, Y2, Y2 + 0.45, Z1 - 0.8, Z1 + 0.3);
  for (let x = -238; x <= 238; x += 4.2) {
    bx(b, D, x - 1.15, x + 1.15, Y1 + 0.5, Y1 + 3.3, Z1 - 0.2, Z1 + 0.06);
    bx(b, D, x - 0.75, x + 0.75, Y1 + 3.3, Y1 + 3.95, Z1 - 0.2, Z1 + 0.06);
  }
  bx(b, MAT.earth(), -520, 520, -3, Y3, shoreZ - 260, Z2);
  bx(b, S2, -520, 520, Y3 - 2.2, Y3 + 0.5, Z2 - 0.6, Z2 + 0.2);
  // the skyline: flat-roofed ranges with deep eaves, a few kiosks
  for (let i = 0; i < 26; i++) {
    const cx = -250 + i * 20 + (r() - 0.5) * 8, w = 13 + r() * 14, h = 4 + r() * 4.5, z = Z2 - 6 - r() * 26;
    if (Math.abs(cx - (lamp[0] - 15)) < 16) continue;                              // the stepped pavilion stands here
    bx(b, r() < 0.5 ? S : S2, cx - w / 2, cx + w / 2, Y3, Y3 + h, z - 9, z);
    bx(b, T, cx - w / 2 - 0.9, cx + w / 2 + 0.9, Y3 + h - 0.1, Y3 + h + 0.22, z - 9.6, z + 0.9);
    for (let k = 0; k < Math.floor(w / 3.4); k++) bx(b, D, cx - w / 2 + 1.2 + k * 3.4, cx - w / 2 + 2.6 + k * 3.4, Y3 + 0.7, Y3 + Math.min(3.1, h - 1), z - 0.05, z + 0.06);
    if (r() < 0.45) kiosk(b, cx + (r() - 0.5) * w * 0.6, Y3 + h + 0.22, z - 4.5, 2.6 + r());
  }
  // the stepped pillared pavilion (five diminishing tiers of open colonnades) on the skyline
  { const cx = lamp[0] - 15, z = Z2 - 14; let y = Y3;
    [15, 11.5, 8.4, 5.6, 3].forEach((w, i) => {
      const n = Math.max(1, Math.round(w / 2.6));
      for (let k = 0; k <= n; k++) bx(b, S, cx - w / 2 + (w * k) / n - 0.17, cx - w / 2 + (w * k) / n + 0.17, y, y + 2.7, z - 0.17, z + 0.17);
      bx(b, D, cx - w / 2 + 0.3, cx + w / 2 - 0.3, y, y + 2.7, z - 4.4, z - 4.2);
      bx(b, T, cx - w / 2 - 0.8, cx + w / 2 + 0.8, y + 2.7, y + 3.02, z - 5, z + 0.8);
      y += 3.02;
      if (i === 4) { b.add(new THREE.SphereGeometry(1.25, 18, 9, 0, TAU, 0, Math.PI / 2), MAT.plaster(), M4(cx, y, z - 2)); b.add(new THREE.ConeGeometry(0.1, 0.9, 6), MAT.gold(), M4(cx, y + 1.5, z - 2)); }
    }); }
  // dark trees on the terraces
  const ball = new THREE.IcosahedronGeometry(1, 2);
  for (let i = 0; i < 60; i++) {
    const x = -300 + r() * 600, onTop = r() < 0.4, s = 2.6 + r() * 3.2;
    if (Math.abs(x - lamp[0]) < 14 || Math.abs(x + 1) < 15 || Math.abs(x + 31) < 8) { r(); continue; }
    b.add(ball, MAT.farTree(), M4(x, (onTop ? Y3 : Y1) + s * 0.75, onTop ? Z2 - 3 - r() * 4 : Z1 + 3 + r() * 5, r() * TAU, s * 1.25, s * 0.95, s));
  }
  // ---- THE PAVILION WITH THE LAMP WINDOW: two storeys of pillared verandahs on a high plinth, a kiosk on the roof.
  //      The lamp stands in the middle bay of the upper verandah.
  { const L = lamp, zf = L[2] - 0.5, yU = L[1] - 1.75, yG = yU - 4.25;   // the lamp hangs 0.5 m in front of the pillar line
    bx(b, S2, L[0] - 10, L[0] + 7, Y1, yG - 0.35, zf - 8, zf + 0.6);                 // plinth
    bx(b, T, L[0] - 10.3, L[0] + 7.3, yG - 0.6, yG - 0.35, zf - 8, zf + 0.9);
    verandah(b, L[0] - 9.4, L[0] + 6.4, yG, 3.9, zf, 5.5, 5);
    verandah(b, L[0] - 4.5, L[0] + 4.5, yU, 3.6, zf - 0.6, 4.2, 3);
    kiosk(b, L[0] - 1.6, yU + 4.3, zf - 2.9, 3.3);
    kiosk(b, L[0] + 5.3, yG + 4.6, zf - 3.2, 2.1); kiosk(b, L[0] - 8.3, yG + 4.6, zf - 3.2, 2.1);
  }
  // ---- THE ELEPHANT GATE: a plain gate tower with battlements, corner turrets, a tall pointed arch; in front of it two
  //      stone elephants on pedestals, facing each other, trunks raised and meeting over the arch
  { const gx = -1, zf = shoreZ - 9, top = Y1 + 12.6;
    bx(b, S, gx - 8.2, gx + 8.2, Y1, top, zf - 9, zf);
    bx(b, T, gx - 8.4, gx + 8.4, top - 1.5, top - 1.15, zf - 9.1, zf + 0.25);
    for (let x = gx - 7.9; x <= gx + 7.95; x += 1.7) bx(b, S, x - 0.5, x + 0.5, top, top + 1.2, zf - 0.6, zf);
    const arch = new THREE.Shape(); arch.moveTo(-2.5, 0); arch.lineTo(2.5, 0); arch.lineTo(2.5, 5.2);
    arch.quadraticCurveTo(2.4, 7.4, 0, 8.6); arch.quadraticCurveTo(-2.4, 7.4, -2.5, 5.2); arch.lineTo(-2.5, 0);
    b.add(new THREE.ExtrudeGeometry(arch, { depth: 0.5, bevelEnabled: false, curveSegments: 10 }), D, M4(gx, Y1, zf - 0.4));
    bx(b, T, gx - 3.6, gx + 3.6, Y1 + 9.4, Y1 + 9.8, zf, zf + 0.2);                  // the frame over the arch
    for (const s of [-1, 1]) {
      b.add(new THREE.CylinderGeometry(1.35, 1.6, 14.2, 8), S2, M4(gx + s * 8.3, Y1 + 7.1, zf - 0.6, Math.PI / 8));
      b.add(new THREE.CylinderGeometry(1.75, 1.75, 0.2, 12), T, M4(gx + s * 8.3, Y1 + 14.3, zf - 0.6));
      b.add(new THREE.SphereGeometry(1.3, 16, 8, 0, TAU, 0, Math.PI / 2), MAT.plaster(), M4(gx + s * 8.3, Y1 + 14.4, zf - 0.6));
      // pedestal and elephant (facing the gate's axis)
      bx(b, S2, gx + s * 6.0 - 2.6, gx + s * 6.0 + 2.6, Y1, Y1 + 1.5, zf + 0.8, zf + 3.8);
      bx(b, T, gx + s * 6.0 - 2.8, gx + s * 6.0 + 2.8, Y1 + 1.5, Y1 + 1.75, zf + 0.6, zf + 4.0);
      elephant(b, M4(gx + s * 5.5, Y1 + 1.75, zf + 2.3, s > 0 ? Math.PI : 0, 1.4));
    }
    for (let k = 0; k < 5; k++) bx(b, T, gx - 3.2 - k * 0.4, gx + 3.2 + k * 0.4, Y1 - 0.5 * k - 0.45, Y1 - 0.5 * k + 0.05, shoreZ + k * 0.9, shoreZ + 0.9 + k * 0.9);   // steps from the quay into the water
  }
  // ---- THE TUSK TOWER, apart, at the water's edge
  { const tx = -31; bx(b, T, tx - 6.2, tx + 6.2, Y1 - 3, Y1 + 0.5, shoreZ - 9, shoreZ + 2.4); tuskTower(b, tx, Y1 + 0.5, shoreZ - 3.2); }
};

// =====================================================================================================================
// THE NEAR BANK
// =====================================================================================================================
/** the sand, its slope into the water, the lake bed, and the camp ground behind the bonfire */
export const buildGround = (b: Batch, waterline: number, farZ: number, ghat: [number, number]) => {
  const sand = sandM();
  b.add(boxGeo(V(-500, -3, waterline + 0.1), V(500, 0, 30), 5), sand);
  b.add(boxGeo(V(-500, -3, 30), V(500, -0.004, 520)), MAT.camp());
  // the wet edge: a slope from the sand down to the lake bed
  // (left open where the ghat's steps go down)
  for (const [x0, x1] of [[-500, ghat[0] - 0.3], [ghat[1] + 0.3, 500]]) {
    const g = new THREE.PlaneGeometry(1, 1, 1, 1), p = g.attributes.position as THREE.BufferAttribute;
    p.setXYZ(0, x0, -1.0, waterline - 1.5); p.setXYZ(1, x1, -1.0, waterline - 1.5); p.setXYZ(2, x0, 0, waterline + 0.1); p.setXYZ(3, x1, 0, waterline + 0.1);
    g.computeVertexNormals();
    b.add(g, MAT.wet());
  }
  b.add(boxGeo(V(-700, -3.4, farZ - 20), V(700, -2.6, waterline + 0.2)), MAT.bed());
};
/** the ghat: `n` stone steps into the water, x0..x1 wide, from z0 (flush with the sand) going down toward -z */
export const buildGhat = (b: Batch, x0: number, x1: number, z0: number, n = 5, rise = 0.26, run = 0.6) => {
  bx(b, MAT.step(), x0 - 0.3, x1 + 0.3, -0.5, 0.015, z0, z0 + 1.3);              // the landing
  for (let k = 0; k < n; k++) {
    const y = -rise * (k + 1), z = z0 - run * k;
    bx(b, k % 2 ? MAT.stepSide() : MAT.step(), x0, x1, y - 1.2, y, z - run, z);
  }
  for (const x of [x0 - 0.3, x1]) bx(b, MAT.stepSide(), x, x + 0.3, -2, 0.16, z0 - run * 2, z0 + 0.1);   // short cheek walls at the bank
};
/** reed clumps (thin blades, a few with dark heads) standing in the shallows */
export const buildReeds = (b: Batch, spots: [number, number, number][]) => {
  const r = rng(29);
  for (const [x, z, n] of spots) for (let i = 0; i < n; i++) {
    const a = r() * TAU, d = r() * 0.55, h = 0.9 + r() * 0.9, lean = (r() - 0.5) * 0.3, px = x + Math.cos(a) * d, pz = z + Math.sin(a) * d;
    stick(b, MAT.reed(), [px, -0.3, pz], [px + lean, h, pz + (r() - 0.5) * 0.2], 0.022, 0.006, 5);
    if (r() < 0.35) stick(b, MAT.reedHead(), [px + lean * 0.86, h * 0.84, pz], [px + lean, h, pz], 0.04, 0.035, 6);
  }
};
/** the guards' bonfire: a cone of logs on a ring of stones (alive: brown; dead: grey ash), with its spare woodpile,
 *  spears stuck upright and round shields leaning on them. Returns nothing: flames are the caller's (fxin fire). */
export const buildBonfire = (parent: THREE.Object3D, alive: THREE.Object3D, dead: THREE.Object3D) => {
  // (phase B, main's note: the old cone of 7 evenly spaced logs left a triangular gap facing the NIGHT lens, the
  // flames glowing through it like a yellow "warning triangle", and from above two side gaps made eyes: a FACE.) Now an
  // IRREGULAR pile: 12 logs of different thickness and lean at uneven angles, a log right in front, three split sticks
  // lying across the low gaps, on a lumpy bed of coals (FX bonfire() glows on it), inside an uneven ring of stones.
  const mk = (grp: THREE.Object3D, wood: THREE.Material, end: THREE.Material, bedCol: THREE.Material, seed: number) => {
    const b = new Batch(), r = rng(seed);
    const ANG = [0.04, 0.55, 1.12, 1.6, 2.22, 2.71, 3.3, 3.83, 4.41, 4.95, 5.52, 6.0].map((a) => Math.PI / 2 + a + (r() - 0.5) * 0.12);
    const feet: V3[] = [];
    ANG.forEach((a) => {
      const R = 0.44 + r() * 0.1, th = 0.062 + r() * 0.03, top: V3 = [-Math.cos(a) * (0.04 + r() * 0.1) + (r() - 0.5) * 0.08, 0.32 + r() * 0.2, -Math.sin(a) * (0.04 + r() * 0.1) + (r() - 0.5) * 0.08];
      const foot: V3 = [Math.cos(a) * (R + 0.08), 0.03 + r() * 0.03, Math.sin(a) * (R + 0.08)];
      feet.push(foot);
      stick(b, wood, foot, top, th, th * 0.82, 8);
    });
    // split sticks lying across the low gaps (they break up whatever glows through)
    for (const [i, j, h] of [[0, 2, 0.13], [4, 6, 0.1], [8, 10, 0.16]] as const) {
      const A = feet[i], B = feet[j];
      stick(b, wood, [A[0] * 0.92, h, A[2] * 0.92], [B[0] * 0.92, h + 0.04, B[2] * 0.92], 0.034, 0.03, 6);
    }
    // the bed of coals: lumpy, dark (the glow is FX's)
    for (let k = 0; k < 9; k++) { const a = r() * TAU, d = Math.sqrt(r()) * 0.34; b.add(new THREE.IcosahedronGeometry(0.07 + r() * 0.06, 1), bedCol, M4(Math.cos(a) * d, 0.0, Math.sin(a) * d, r() * TAU, 1.2, 0.55, 1)); }
    b.add(new THREE.CylinderGeometry(0.5, 0.58, 0.05, 20), bedCol, M4(0, 0.022, 0));
    // the stone ring: uneven spacing, sizes and distance
    for (let k = 0; k < 11; k++) {
      const a = (k / 11) * TAU + (r() - 0.5) * 0.35, d = 0.62 + r() * 0.12, sz = 0.085 + r() * 0.06;
      b.add(new THREE.IcosahedronGeometry(sz, 1), MAT.stepSide(), M4(Math.cos(a) * d, sz * 0.38, Math.sin(a) * d, r() * TAU, 1.1 + r() * 0.4, 0.75 + r() * 0.2, 1));
    }
    void end;
    b.build(grp);
  };
  mk(alive, MAT.log(), MAT.logEnd(), col("ember", "#2e1f1c"), 5);
  mk(dead, col("logDead", "#6f6a66"), col("logDeadEnd", "#8d8680"), col("ash", "#a9a39c"), 5);
  // spare woodpile and the guards' kit (stay through all four lights)
  const b = new Batch(), r = rng(13);
  const pile = (cx: number, cz: number, yaw: number) => {
    const m = M4(cx, 0, cz, yaw);
    [[-0.34, 0.11], [-0.11, 0.11], [0.12, 0.11], [0.35, 0.11], [-0.22, 0.31], [0.01, 0.31], [0.24, 0.31], [-0.1, 0.5], [0.13, 0.5]].forEach(([x, y]) => {
      b.add(new THREE.CylinderGeometry(0.1, 0.11, 1.15 + r() * 0.2, 8).rotateX(Math.PI / 2), MAT.log(), new THREE.Matrix4().multiplyMatrices(m, M4(x, y, (r() - 0.5) * 0.12)));
    });
  };
  pile(-1.85, 1.0, 0.5);
  const spears = (cx: number, cz: number) => {
    for (let k = 0; k < 3; k++) {
      const a = (k / 3) * TAU + 0.4, foot: V3 = [cx + Math.cos(a) * 0.4, 0, cz + Math.sin(a) * 0.4], tip: V3 = [cx - Math.cos(a) * 0.12, 2.25, cz - Math.sin(a) * 0.12];
      stick(b, MAT.pole(), foot, tip, 0.024, 0.02, 6);
      stick(b, MAT.iron(), tip, [tip[0] - Math.cos(a) * 0.02, 2.55, tip[2] - Math.sin(a) * 0.02], 0.04, 0.004, 6);
    }
    b.add(new THREE.CylinderGeometry(0.34, 0.34, 0.05, 20).rotateX(Math.PI / 2 - 0.3), MAT.hide(), M4(cx + 0.1, 0.36, cz + 0.42));
    b.add(new THREE.SphereGeometry(0.07, 10, 8), MAT.gold(), M4(cx + 0.1, 0.37, cz + 0.47));
  };
  spears(-2.2, -0.25);
  b.build(parent);
};
/** the royal spot (dusk and sunrise): the emperor's low carpeted platform (takht) under a cloth canopy on four poles
 *  that stand at its corners, a bolster behind him; the draped waist-high casket stand; two torch poles.
 *  c = the middle of the platform's footprint on the sand; half = its half size [x, z]; platH = its height (the emperor
 *  stands on it, so his head is the highest in the frame); stand = the casket's centre (the stand's top is 0.16 m
 *  below it); torchAt = where the torch poles stand [x, z]. Returns the torch flame points. */
export const buildRoyalSpot = (b: Batch, c: V3, half: [number, number], platH: number, stand: V3, torchAt: [number, number][]): V3[] => {
  const [hx, hz] = half, H = 3.1, P = MAT.pole(), R = MAT.red(), G = MAT.gold();
  for (const sx of [-1, 1]) for (const sz of [-1, 1]) {
    stick(b, P, [c[0] + sx * hx, 0, c[2] + sz * hz], [c[0] + sx * hx, H + 0.34, c[2] + sz * hz], 0.045, 0.035, 8);
    b.add(new THREE.SphereGeometry(0.075, 10, 8), G, M4(c[0] + sx * hx, H + 0.4, c[2] + sz * hz));
  }
  // the cloth: it sags a little between the poles
  const g = new THREE.PlaneGeometry(2 * hx + 0.5, 2 * hz + 0.5, 14, 10).rotateX(-Math.PI / 2), p = g.attributes.position as THREE.BufferAttribute;
  for (let i = 0; i < p.count; i++) { const u = p.getX(i) / (hx + 0.25), v = p.getZ(i) / (hz + 0.25); p.setY(i, 0.26 * (1 - u * u) * (1 - v * v) - 0.1 * (1 - Math.abs(u)) * (1 - Math.abs(v))); }
  g.computeVertexNormals();
  const cloth = lam("lk_canopy", () => ({ color: "#c6402b", side: THREE.DoubleSide }), SURF.cloth);
  b.add(g, cloth, M4(c[0], H, c[2]));
  // (round 3: the valance and its gold hem are Valance, a cloth that stirs: lake.ts builds it)
  void R;
  // the platform: a low wooden takht, a carpet over it (crimson border, indigo field) that hangs over the front edge
  bx(b, MAT.pole(), c[0] - hx + 0.1, c[0] + hx - 0.1, 0, platH - 0.03, c[2] - hz + 0.1, c[2] + hz - 0.1);
  bx(b, MAT.crimson(), c[0] - hx + 0.06, c[0] + hx - 0.06, platH - 0.03, platH, c[2] - hz + 0.06, c[2] + hz - 0.06);
  bx(b, MAT.indigo(), c[0] - hx + 0.34, c[0] + hx - 0.34, platH, platH + 0.012, c[2] - hz + 0.34, c[2] + hz - 0.34);
  bx(b, MAT.crimson(), c[0] - hx * 0.55, c[0] + hx * 0.55, 0.06, platH - 0.02, c[2] - hz + 0.04, c[2] - hz + 0.1);
  bx(b, G, c[0] - hx * 0.55, c[0] + hx * 0.55, 0.03, 0.06, c[2] - hz + 0.035, c[2] - hz + 0.105);
  b.add(new THREE.CapsuleGeometry(0.2, 0.75, 6, 14).rotateZ(Math.PI / 2), MAT.red(), M4(c[0], platH + 0.22, c[2] + hz - 0.4));
  // the casket's stand: waist-high, draped to the ground, a gold hem
  const top = stand[1] - 0.16;
  bx(b, MAT.crimson(), stand[0] - 0.42, stand[0] + 0.42, 0, top, stand[2] - 0.32, stand[2] + 0.32);
  bx(b, MAT.red(), stand[0] - 0.47, stand[0] + 0.47, top - 0.05, top + 0.012, stand[2] - 0.37, stand[2] + 0.37);
  bx(b, G, stand[0] - 0.43, stand[0] + 0.43, 0.05, 0.1, stand[2] - 0.33, stand[2] + 0.33);
  // the torch poles
  const torches: V3[] = [];
  for (const [x, z] of torchAt) {
    stick(b, P, [x, 0, z], [x, 2.25, z], 0.035, 0.03, 8);
    b.add(new THREE.CylinderGeometry(0.1, 0.05, 0.2, 10), MAT.iron(), M4(x, 2.33, z));
    torches.push([x, 2.42, z]);
  }
  return torches;
};
/** a round camp tent: a cloth wall, a conical roof with a trim band, a finial */
const tent = (b: Batch, x: number, z: number, r: number, royal = false) => {
  const wall = r * 0.62, roof = r * (royal ? 1.05 : 0.9);
  b.add(new THREE.CylinderGeometry(r, r * 1.03, wall, 20), MAT.tent(), M4(x, wall / 2, z));
  b.add(new THREE.CylinderGeometry(r * 1.06, r * 1.06, wall * 0.14, 20), MAT.tentTrim(), M4(x, wall * 0.97, z));
  b.add(new THREE.ConeGeometry(r * 1.1, roof, 20), MAT.tent(), M4(x, wall + roof / 2, z));
  if (royal) b.add(new THREE.CylinderGeometry(r * 0.62, r * 0.9, roof * 0.2, 20), MAT.indigo(), M4(x, wall + roof * 0.28, z));
  b.add(new THREE.SphereGeometry(r * 0.07, 10, 8), MAT.gold(), M4(x, wall + roof + r * 0.05, z));
  bx(b, MAT.rsDark(), x - r * 0.2, x + r * 0.2, 0, wall * 0.8, z - r * 1.035, z - r * 0.98);     // the door flap, toward the water
};
/** behind the near bank (what the BANK master sees over the canopy): tents, trees, royal standards. NO palace here.
 *  The night lens stands at z = clearZ and looks along -z down a narrow corridor: nothing tall may stand in it (its
 *  half width at z is clearAt(z)). Returns the pennants (they wave: update(t)). */
export const buildCamp = (b: Batch, parent: THREE.Object3D, clearZ: number) => {
  const r = rng(41), clearAt = (z: number) => 0.11 * (clearZ - z) + 1.2;
  const free = (x: number, z: number, rad: number) => { const ok = z - rad > clearZ || Math.abs(x) - rad > clearAt(z); if (!ok) console.warn(`lake camp: (${x}, ${z}) stands in the night lens's corridor; left out`); return ok; };
  // tents (cream cloth; the royal one is the big one with an indigo band). Placed for the BANK master: A and the royal
  // tent show over the crowd at screen left, one peak right of the canopy, the rest fill between heads
  const T: [number, number, number, boolean][] = [[5.4, 13, 2.6, false], [9.5, 20, 3.4, false], [7.5, 31, 5.0, true], [-9.5, 14, 2.8, false], [-14, 21, 3.2, false],
    [-14, 42, 4.0, false], [20, 44, 4.0, false], [-1, 50, 4.5, false], [17, 13, 2.4, false], [-18, 12.5, 2.4, false]];
  for (const [x, z, rad, royal] of T) if (free(x, z, rad)) tent(b, x, z, rad, royal);
  // trees: neem, pipal, mango, banyan and a babul by the water, closing the horizon
  const kinds = ["neem", "pipal", "mango", "neem", "banyan", "neem", "pipal"] as const;
  const spots: [number, number, number][] = [[-16, 30, 13], [-8, 44, 15], [3, 52, 16], [13, 34, 13], [22, 46, 15], [-25, 42, 14], [30, 30, 12], [-33, 28, 12], [8, 66, 17], [-14, 64, 17], [-30, 62, 16], [24, 68, 17],
    [40, 48, 15], [-44, 46, 15], [0, 84, 18], [16, 90, 18], [-20, 92, 18], [36, 86, 18], [-40, 84, 18], [52, 70, 16], [-56, 72, 16]];
  spots.forEach(([x, z, h], i) => tree(b, kinds[i % kinds.length], x + (r() - 0.5) * 3, z + (r() - 0.5) * 3, h * (0.92 + r() * 0.2), 100 + i, 0, z > 60 ? 2 : 1));
  tree(b, "babul", 9.5, -15.2, 6.5, 7, 0, 0);
  // royal standards: tall poles, plain pennants (no emblem, no writing)
  const red = new Flags(), cream = new Flags();
  const S: [number, number, number, boolean][] = [[5.1, 10, 9.0, true], [3.1, 27, 10, false], [-5.9, 27, 10.5, true], [-6.5, 9, 8.6, false]];
  S.forEach(([x, z, h, isRed], i) => {
    if (!free(x, z, 0.1)) return;
    stick(b, MAT.pole(), [x, 0, z], [x, h, z], 0.06, 0.04, 8);
    b.add(new THREE.SphereGeometry(0.11, 10, 8), MAT.gold(), M4(x, h + 0.08, z));
    (isRed ? red : cream).add(x, h - 0.75, z, Math.PI, 2.3, 0.95, i * 1.7, true);
  });
  red.build(parent, lam("lk_pennantRed", () => ({ color: "#c6402b", side: THREE.DoubleSide }), SURF.cloth));
  cream.build(parent, lam("lk_pennantCream", () => ({ color: "#ead9b4", side: THREE.DoubleSide }), SURF.cloth));
  return [red, cream];
};

// =====================================================================================================================
// (round 3) CLOTH THAT MOVES IN THE BREEZE: the standards' pennants and the canopy's valance
// =====================================================================================================================
type Flag = { x: number; y: number; z: number; yaw: number; w: number; h: number; ph: number; tri: boolean };
/** plain pennants on poles (no emblem, no writing) that FLUTTER visibly from every side: the cloth ripples up and down
 *  along its length and the fly swings slowly round the pole (pal_kit Pennants only waved across the cloth, which the
 *  BANK lens sees edge-on). Same API as Pennants. Calm: ripples at 0.6-0.8 Hz, the swing at 0.1 Hz. */
export class Flags {
  mesh: THREE.Mesh | null = null;
  private list: Flag[] = [];
  private NU = 12;
  add(x: number, y: number, z: number, yaw: number, w: number, h: number, ph: number, tri = true) { this.list.push({ x, y, z, yaw, w, h, ph, tri }); }
  build(parent: THREE.Object3D, mat: THREE.Material) {
    if (!this.list.length) return;
    const nv = this.list.length * (this.NU + 1) * 2, idx: number[] = [], uv = new Float32Array(nv * 2);
    let v = 0;
    for (let f = 0; f < this.list.length; f++) for (let i = 0; i <= this.NU; i++) {
      for (let j = 0; j < 2; j++) { uv[(v + j) * 2] = i / this.NU; uv[(v + j) * 2 + 1] = j; }
      if (i < this.NU) idx.push(v, v + 2, v + 1, v + 1, v + 2, v + 3);
      v += 2;
    }
    const g = new THREE.BufferGeometry();
    g.setAttribute("position", new THREE.BufferAttribute(new Float32Array(nv * 3), 3)); g.setAttribute("uv", new THREE.BufferAttribute(uv, 2)); g.setIndex(idx);
    this.mesh = new THREE.Mesh(g, mat); this.mesh.castShadow = true; this.mesh.receiveShadow = true; this.mesh.frustumCulled = false;
    parent.add(this.mesh); this.update(0);
  }
  update(t: number) {
    if (!this.mesh) return;
    const g = this.mesh.geometry, a = (g.attributes.position as THREE.BufferAttribute).array as Float32Array;
    let v = 0;
    for (const f of this.list) {
      const yaw = f.yaw + 0.32 * Math.sin(TAU * 0.1 * t + f.ph) + 0.1 * Math.sin(TAU * 0.23 * t + 2 * f.ph);
      const cx = Math.cos(yaw), sz = -Math.sin(yaw), nx = Math.sin(yaw), nz = Math.cos(yaw);
      for (let i = 0; i <= this.NU; i++) {
        const u = i / this.NU, along = u * f.w * (1 - 0.05 * u * (1 + Math.sin(TAU * 0.7 * t + f.ph)));
        const wave = f.w * 0.1 * u * Math.sin(TAU * (0.8 * t - 1.3 * u) + f.ph);
        const lift = f.h * 0.28 * u * Math.sin(TAU * (0.62 * t - 1.1 * u) + 1.3 * f.ph) + f.h * 0.08 * u * Math.sin(TAU * (1.3 * t - 2.2 * u) + f.ph);
        const sag = -f.h * 0.22 * u * u * (0.8 + 0.2 * Math.sin(TAU * 0.17 * t + f.ph));
        const half = f.tri ? (f.h / 2) * (1 - u * 0.96) : (f.h / 2) * (1 - 0.25 * u);
        for (let j = 0; j < 2; j++) {
          const o = (v + j) * 3;
          a[o] = f.x + cx * along + nx * wave; a[o + 1] = f.y + sag + lift + (j ? half : -half); a[o + 2] = f.z + sz * along + nz * wave;
        }
        v += 2;
      }
    }
    (g.attributes.position as THREE.BufferAttribute).needsUpdate = true;
    g.computeVertexNormals(); g.computeBoundingSphere();
  }
}
/** the canopy's valance (crimson, a gold hem) on its four sides, as cloth strips whose lower edge stirs in the breeze.
 *  c = the platform's centre, half = its half size, H = the canopy's height (as buildRoyalSpot). update(t) per frame. */
export class Valance {
  private strips: { mesh: THREE.Mesh; base: Float32Array; n: [number, number]; ph: number; len: number; hem: boolean }[] = [];
  constructor(parent: THREE.Object3D, c: V3, half: [number, number], H = 3.1) {
    const [hx, hz] = half, red = lam("lk_valance", () => ({ color: "#c6402b", side: THREE.DoubleSide }), SURF.cloth), gold = lam("lk_valanceHem", () => ({ color: "#e3b03a", side: THREE.DoubleSide }), SURF.brass);
    const sides: [V3, number, number, [number, number]][] = [
      [[c[0], 0, c[2] - hz - 0.25], 0, 2 * hx + 0.5, [0, -1]], [[c[0], 0, c[2] + hz + 0.25], 0, 2 * hx + 0.5, [0, 1]],
      [[c[0] - hx - 0.25, 0, c[2]], Math.PI / 2, 2 * hz + 0.5, [-1, 0]], [[c[0] + hx + 0.25, 0, c[2]], Math.PI / 2, 2 * hz + 0.5, [1, 0]],
    ];
    sides.forEach(([p, ry, len, n], si) => {
      for (const hem of [false, true]) {
        const h = hem ? 0.06 : 0.36, yc = hem ? H - 0.37 : H - 0.16;
        const geo = new THREE.PlaneGeometry(len, h, 18, 1).rotateY(ry).translate(p[0], yc, p[2]);
        const mesh = new THREE.Mesh(geo, hem ? gold : red); mesh.castShadow = true; mesh.receiveShadow = true; mesh.frustumCulled = false;
        parent.add(mesh);
        this.strips.push({ mesh, base: Float32Array.from((geo.attributes.position as THREE.BufferAttribute).array as Float32Array), n, ph: si * 1.7, len, hem });
      }
    });
    this.update(0);
  }
  update(t: number) {
    for (const s of this.strips) {
      const P = s.mesh.geometry.attributes.position as THREE.BufferAttribute, a = P.array as Float32Array, B = s.base, top = Math.max(B[1], B[4], B[7]);
      for (let i = 0; i < P.count; i++) {
        const y0 = B[i * 3 + 1], depth = s.hem ? 1 : Math.max(0, Math.min(1, (top - y0) / 0.36));
        const along = (B[i * 3] + B[i * 3 + 2]) / Math.max(0.5, s.len) * 2.2;
        const w = depth * depth;
        const dn = w * (0.07 * Math.sin(TAU * 0.33 * t - along * 2.1 + s.ph) + 0.025 * Math.sin(TAU * 0.71 * t - along * 4.3 + 2 * s.ph));
        const dy = w * (0.035 * Math.sin(TAU * 0.4 * t - along * 2.7 + s.ph + 1.1));
        a[i * 3] = B[i * 3] + s.n[0] * dn; a[i * 3 + 1] = y0 + dy; a[i * 3 + 2] = B[i * 3 + 2] + s.n[1] * dn;
      }
      P.needsUpdate = true; s.mesh.geometry.computeVertexNormals();
    }
  }
}
