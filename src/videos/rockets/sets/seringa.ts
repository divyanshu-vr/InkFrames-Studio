// SERINGAPATAM, May 1799 (owner SETS-WORLD): shot 14a, "Nineteen years later, the British take Mysore's capital," at
// golden light. From the NORTH BANK of the Kaveri (a British supply post among granite boulders: broad-arrow pine
// crates, one being nailed shut over iron rocket cases packed in straw, a stack of the empty cases, powder kegs, a field
// gun) across the shallow rocky river to the ISLAND FORT (Orme 1792 / Colebrooke 1792, is_06 / is_07): long battered
// granite walls with lime pointing and crenellations, round bastions, the BREACH (stormed 4 May 1799) with its rubble
// slope to the water, and inside the RANGANATHA GOPURAM and the TWIN WHITE MINARETS of the Jama Masjid (1787: right for
// 1799), domes, flat roofs, palms and the Lal Bagh trees; Karighatta hill behind. No tiger motifs, no deaths, no numbers.
// The crate's lid closes on "later" (SERINGA_CUE.lid) and the hammer falls on the nails (the scene's soldier: MARKS).
import * as THREE from "three";
import { Batch, roundBox } from "../build";
import { ctex } from "../paint";
import { atIn } from "../timing";
import { MirrorWater } from "../water";
import type { SetModule, SetInstance, SetCtx, SetFrame, View, V3 } from "./types";
import { standIns } from "./standins";
import "./world_looks";
import { batteredWall, bastion, parapet, rockGeo } from "./fortkit";
import type { FortMats } from "./fortkit";
import { palm, tree } from "./nature";
import { wm, wmap, addMesh, lathe, rod, TRS, V, TAU, hash, noise1, SURF, gopuram, gopuramTierTex, crateTex, crateGeo, pineTex, ClothFlag, backOut, clamp01 } from "./world_kit";
import { union1606Tex } from "../sea/madras";

export const SERINGA_CUE = { /** the crate's lid drops shut */ lid: atIn(16, "later") - 0.15 };

// ---------------- layout (m): the camera side is +z (north bank), the fort is -z ----------------
const WALL_Z = -165, WATER_Y = -0.7, BREACH_X = 14;
const groundY = (x: number, z: number) => {
  if (z > 2) return 0.18 * noise1(x * 0.05 + z * 0.07, 1) * clamp01((z - 2) / 12) - 0.02;                          // the north bank (flat where the post stands)
  if (z > -8) return -1.4 * ((2 - z) / 10) ** 1.4;                                                                  // the bank's slope to the water
  if (z > -140) return -1.6 + 0.4 * noise1(x * 0.03 + z * 0.05, 2);                                                  // the river bed
  return Math.min(1.4, (-140 - z) * 0.09) - 0.6;                                                                      // the island's foreshore
};

const graniteTex = () => ctex("w_seriGranite", 512, 512, (g, r) => {
  g.fillStyle = "#d8d0be"; g.fillRect(0, 0, 512, 512);
  let y = 0;
  while (y < 512) {
    const h = 34 + r() * 30; let x = -r() * 40;
    while (x < 512) {
      const w = 50 + r() * 90, k = 0.85 + r() * 0.3, base = r() < 0.5 ? [140, 132, 120] : [110, 103, 94];
      g.fillStyle = `rgb(${Math.round(base[0] * k)},${Math.round(base[1] * k)},${Math.round(base[2] * k)})`;
      g.beginPath(); g.roundRect(x + 3, y + 3, w - 6, h - 6, 6); g.fill();
      g.fillStyle = "rgba(255,255,255,0.08)"; g.fillRect(x + 6, y + 5, w - 12, 4);
      x += w;
    }
    y += h;
  }
  for (let i = 0; i < 60; i++) { g.fillStyle = `rgba(70,60,50,${0.05 + r() * 0.07})`; g.fillRect(r() * 512, r() * 512, 4 + r() * 10, 30 + r() * 120); }
});
const sandTex = () => ctex("w_seriSand", 512, 512, (g, r) => {
  g.fillStyle = "#cdb38c"; g.fillRect(0, 0, 512, 512);
  for (let i = 0; i < 4000; i++) { g.fillStyle = r() < 0.5 ? "rgba(150,120,84,0.25)" : "rgba(235,215,180,0.25)"; g.fillRect(r() * 512, r() * 512, 2, 2); }
  for (let i = 0; i < 40; i++) { g.fillStyle = "rgba(110,120,60,0.18)"; g.beginPath(); g.ellipse(r() * 512, r() * 512, 20 + r() * 40, 8 + r() * 14, r() * 3, 0, TAU); g.fill(); }
});
const strawTex = () => ctex("w_seriStraw", 256, 256, (g, r) => {
  g.fillStyle = "#c9a454"; g.fillRect(0, 0, 256, 256);
  for (let i = 0; i < 500; i++) { g.strokeStyle = r() < 0.5 ? "rgba(240,210,120,0.6)" : "rgba(130,96,40,0.5)"; g.lineWidth = 1.5; g.beginPath(); const x = r() * 256, y = r() * 256, a = r() * 3; g.moveTo(x, y); g.lineTo(x + Math.cos(a) * 26, y + Math.sin(a) * 26); g.stroke(); }
});

// ---------------- views / marks / points ----------------
const CRATE: V3 = [0.2, 0, 7.6];
const VIEWS: Record<string, View> = {
  /** the fort in golden light across the river: the breach, the gopuram, the twin minarets (slow push) */
  fort_wide: { pos: [6, 3.2, 6], look: [-12, 14, -200], fov: 38 },
  /** the crate being nailed shut on the bank, the fort across the river behind */
  crate: { pos: [-1.6, 1.7, 12.5], look: [0.2, 1.1, 7.6], fov: 42 },
  /** low over the water toward the breach (a push target) */
  breach: { pos: [16, 2.5, -40], look: [BREACH_X, 8, WALL_Z], fov: 44 },
};
const MARKS: Record<string, V3> = { soldier1: [-1.1, 0, 7.4], soldier2: [1.5, 0, 7.8] };
const POINTS: Record<string, V3> = {
  /** the crate (base centre), its lid (the nails), the breach, the gopuram top, the minarets */
  crate: CRATE, crateLid: [CRATE[0], 0.72, CRATE[2]], breach: [BREACH_X, 6, WALL_Z], gopuram: [-58, 48, -272], minarets: [14, 40, -246],
};

// ---------------- build ----------------
const build = (_ctx: SetCtx): SetInstance => {
  const root = new THREE.Group(), b = new Batch();
  const add = (g: THREE.BufferGeometry, m: THREE.Material, mm?: THREE.Matrix4) => b.add(g, m, mm);
  // ---- ground: the north bank, the river bed, the island (a heightfield with world uvs) ----
  {
    const g = new THREE.PlaneGeometry(1600, 900, 200, 160); g.rotateX(-Math.PI / 2); g.translate(0, 0, -280);
    const p = g.attributes.position as THREE.BufferAttribute, uv = g.attributes.uv as THREE.BufferAttribute;
    for (let i = 0; i < p.count; i++) { const x = p.getX(i), z = p.getZ(i); p.setY(i, groundY(x, z)); uv.setXY(i, x / 6, z / 6); }
    g.computeVertexNormals();
    const m = new THREE.Mesh(g, wmap("seriSand", sandTex, { rough: 0.95 })); m.receiveShadow = true; root.add(m);
  }
  // the river: a mirror water sheet, granite boulders breaking it, sandbars
  const water = new MirrorWater({ x0: -800, x1: 800, z0: -146, z1: -4, y: WATER_Y, res: 0.5, refl: [0.35, 0.8], tint: "#d9c4b6", chop: 0.6, speed: 0.6, marks: 0.5, flow: [0.25, 0] });
  root.add(water.mesh);
  const rockM = [wm("seriRockA", "#8c8478", SURF.stone), wm("seriRockB", "#7a7268", SURF.stone), wm("seriRockC", "#9c9282", SURF.stone)];
  for (let i = 0; i < 120; i++) {
    const near = i < 40, x = near ? -40 + hash(i, 1) * 90 : -360 + hash(i, 1) * 720, z = near ? 2 + hash(i, 2) * 40 : -4 - hash(i, 2) * 140;
    if (Math.abs(x - CRATE[0]) < 5 && Math.abs(z - CRATE[2]) < 5) continue;
    if (Math.abs(x + 1.6) < 3 && z > 8 && z < 16) continue; // keep the crate view's lens clear
    const s = near ? 0.8 + hash(i, 3) * 2.4 : 1.2 + hash(i, 3) * 4.5;
    add(rockGeo(i), rockM[i % 3], TRS(x, groundY(x, z) - 0.2 * s, z, 0, hash(i, 4) * TAU, 0, s * (0.8 + hash(i, 5) * 0.5), s * (0.6 + hash(i, 6) * 0.5), s));
  }
  // foreground framing for the wide: big granite boulders on the bank's lip (left and right of the lens line)
  for (const [x, z, sc, sd] of [[-9, -2, 3.2, 11], [-13.5, 1.5, 2.2, 12], [16, -3, 3.6, 13], [12, 0.5, 1.8, 14], [-4, -6.5, 1.4, 15]] as [number, number, number, number][])
    add(rockGeo(sd), rockM[sd % 3], TRS(x, groundY(x, z) - 0.25 * sc, z, 0, sd * 1.7, 0, sc * 1.1, sc * 0.8, sc));
  // round coracles (woven-bamboo basket boats of the Kaveri) on the water, one with its pole across
  {
    const weave = wmap("seriCoracle", () => ctex("w_seriWeave", 256, 256, (g, r) => {
      g.fillStyle = "#5a4630"; g.fillRect(0, 0, 256, 256);
      for (let k = 0; k < 16; k++) for (let j = 0; j < 16; j++) { g.fillStyle = (k + j) % 2 ? "#6e5638" : "#4a3824"; g.fillRect(k * 16 + 1, j * 16 + 1, 14, 14); }
      for (let i = 0; i < 200; i++) { g.fillStyle = `rgba(30,20,10,${0.1 + r() * 0.1})`; g.fillRect(r() * 256, r() * 256, 2, 8); }
    }), SURF.cloth, { side: THREE.DoubleSide });
    for (const [x, z, yaw] of [[-22, -30, 0.3], [26, -58, 1.1], [-40, -92, 2.0]] as [number, number, number][]) {
      add(lathe([[0, 0], [0.9, 0.05], [1.05, 0.3], [1.08, 0.62], [1.0, 0.66]], 24).translate(0, WATER_Y - 0.2, 0), weave, TRS(x, 0, z, 0, yaw, 0));
      add(new THREE.TorusGeometry(1.04, 0.05, 6, 28).rotateX(Math.PI / 2).translate(0, WATER_Y + 0.46, 0), wm("seriRim", "#3a2a1a", SURF.wood), TRS(x, 0, z, 0, yaw, 0));
      add(rod(V(-1.6, WATER_Y + 0.5, 0.2), V(1.8, WATER_Y + 0.7, -0.3), 0.04, 0.04, 6), wm("seriPole", "#a88a5a", SURF.wood), TRS(x, 0, z, 0, yaw, 0));
    }
  }
  // ---- the island fort: battered granite walls along WALL_Z with round bastions, crenellations and the breach ----
  const graniteM = wmap("seriWall", () => { const t = graniteTex().clone(); t.repeat.set(1, 1); t.needsUpdate = true; return t; }, SURF.stone);
  const lime = wm("seriLime", "#e2d8c2", SURF.plaster);
  const FM: FortMats = { wall: graniteM, dressed: wm("seriDressed", "#b8ae9a", SURF.stone), merlon: wm("seriMerlon", "#c9bfa9", SURF.stone), slit: wm("seriSlit", "#2e2a28", SURF.paint), walk: wm("seriWalk", "#a8a090", SURF.stone) };
  const wallZ = (x: number) => WALL_Z + 6 * Math.sin(x * 0.006) - 0.00004 * x * x * 6;
  const WH = 12, y0 = groundY(0, WALL_Z) - 0.2;
  const xs = [-420, -300, -190, -96, -34, 44, 118, 210, 320, 430];
  for (let k = 0; k < xs.length - 1; k++) {
    const xa = xs[k] + 7, xb = xs[k + 1] - 7;
    // the breach: a gap in the wall between the bastions round BREACH_X, with a rubble slope to the water
    if (xa < BREACH_X && xb > BREACH_X) {
      const g0 = BREACH_X - 14, g1 = BREACH_X + 14;
      batteredWall(add, graniteM, xb, wallZ(xb), g1, wallZ(g1), WH, 4, 0.18, y0);
      batteredWall(add, graniteM, g0, wallZ(g0), xa, wallZ(xa), WH, 4, 0.18, y0);
      parapet(add, FM, g1, wallZ(g1) - 0.3, xb, wallZ(xb) - 0.3, y0 + WH, { h: 1.1, th: 0.8 });
      parapet(add, FM, xa, wallZ(xa) - 0.3, g0, wallZ(g0) - 0.3, y0 + WH, { h: 1.1, th: 0.8 });
      for (let i = 0; i < 60; i++) {   // the breach rubble: broken granite blocks in a fan down to the river
        const u = hash(i, 31), x = g0 + 4 + hash(i, 32) * 20, z = wallZ(x) + 2 + u * 26, s = 0.8 + hash(i, 33) * 2.2;
        add(rockGeo(i + 7), rockM[(i + 1) % 3], TRS(x, y0 + (1 - u) * 7 * hash(i, 34) + 0.3, z, hash(i, 35), hash(i, 36) * TAU, 0, s, s * 0.7, s));
      }
      // the broken wall ends: jagged stubs
      for (const [x, s] of [[g0 + 1.5, 1], [g1 - 1.5, -1]] as [number, number][]) add(new THREE.BoxGeometry(3, WH * 0.7, 4.5).translate(0, WH * 0.35, 0), graniteM, TRS(x, y0, wallZ(x), 0, 0, s * 0.12));
      continue;
    }
    batteredWall(add, graniteM, xb, wallZ(xb), xa, wallZ(xa), WH, 4, 0.18, y0);
    parapet(add, FM, xa, wallZ(xa) - 0.3, xb, wallZ(xb) - 0.3, y0 + WH, { h: 1.1, th: 0.8 });
  }
  for (const x of xs) bastion(add, FM, x, wallZ(x) + 1.5, 10, 8.6, WH + 2.5, Math.PI / 2, Math.PI * 0.9, y0);
  // a lime-washed band and gate tower on the north face (east of the breach)
  add(new THREE.BoxGeometry(16, 18, 10).translate(0, 9, 0), lime, TRS(160, y0, wallZ(160) - 4));
  add(new THREE.BoxGeometry(6, 9, 1).translate(0, 4.5, 5.2), wm("seriGateDark", "#3a302a", SURF.paint), TRS(160, y0, wallZ(160) - 4));
  // ---- inside: the Ranganatha gopuram, the Jama Masjid with its twin minarets, domes, roofs, palms, trees ----
  const gopM = {
    tier: wmap("seriGopTier", () => gopuramTierTex("#cdb48e", "#8c6e50"), SURF.plaster), plinth: wm("seriGopPlinth", "#9a8f7c", SURF.stone),
    roof: wm("seriGopRoof", "#d2b994", SURF.plaster), gold: wm("seriGold", "#d9a945", SURF.gold), dark: wm("seriGopDark", "#2e2622", SURF.paint),
  };
  gopuram(b, -58, y0, -272, 0.08, 30, 17, 48, gopM, 7);
  gopuram(b, -96, y0, -330, -0.05, 18, 11, 26, gopM, 5);          // a lesser tower behind
  const white = wm("seriWhite", "#efe9dc", SURF.plaster);
  const minaret = (x: number, z: number, h: number) => {
    add(lathe([[2.4, 0], [2.4, 0.08 * h], [2.0, 0.1 * h], [1.7, 0.42 * h], [2.5, 0.43 * h], [2.5, 0.46 * h], [1.6, 0.47 * h], [1.45, 0.72 * h],
      [2.2, 0.73 * h], [2.2, 0.76 * h], [1.35, 0.77 * h], [1.25, 0.88 * h], [1.7, 0.89 * h], [1.7, 0.92 * h], [1.1, 0.93 * h], [0.9, 0.97 * h], [0.25, h], [0.06, 1.05 * h], [0, 1.05 * h]], 8).translate(x, y0, z), white);
  };
  minaret(6, -246, 44); minaret(22, -246, 44);
  add(new THREE.BoxGeometry(22, 12, 16).translate(0, 6, 0), white, TRS(14, y0, -258));
  for (const dx of [-6, 0, 6]) add(lathe([[3, 0], [2.9, 1], [2.4, 2.4], [1.4, 3.4], [0, 3.8]], 16).translate(14 + dx, y0 + 12, -258), white);
  const roofs = [wm("seriRoofA", "#cfc0a2", SURF.plaster), wm("seriRoofB", "#b89a78", SURF.plaster), wm("seriRoofC", "#e2d6bd", SURF.plaster)];
  for (let i = 0; i < 70; i++) {
    const x = -300 + hash(i, 41) * 640, z = WALL_Z - 30 - hash(i, 42) * 260;
    if (Math.hypot(x + 58, z + 272) < 24 || Math.hypot(x - 14, z + 252) < 18) continue;
    const w = 8 + hash(i, 43) * 14, h = 5 + hash(i, 44) * 7, d = 7 + hash(i, 45) * 10;
    add(new THREE.BoxGeometry(w, h, d).translate(0, h / 2, 0), roofs[i % 3], TRS(x, y0, z, 0, hash(i, 46) * 0.4 - 0.2, 0));
    if (hash(i, 47) > 0.7) add(lathe([[w * 0.32, 0], [w * 0.3, w * 0.12], [w * 0.2, w * 0.26], [0, w * 0.34]], 14).translate(x, y0 + h, z), white);
  }
  for (let i = 0; i < 60; i++) {
    const x = -340 + hash(i, 51) * 700, z = WALL_Z - 20 - hash(i, 52) * 300;
    if (Math.hypot(x + 58, z + 272) < 22 || Math.abs(x - 14) < 14 && z > -262) continue;
    if (i % 2) palm(b, x, z, 12 + hash(i, 53) * 8, i, hash(i, 54) * TAU, 0.1);
    else tree(b, i % 4 ? "mango" : "neem", x, z, 10 + hash(i, 55) * 6, i, y0, 1);
  }
  // the Lal Bagh grove to the east and palms along the far foreshore
  for (let i = 0; i < 50; i++) { const x = 240 + hash(i, 61) * 380, z = WALL_Z - 10 - hash(i, 62) * 160; tree(b, "mango", x, z, 11 + hash(i, 63) * 5, i + 200, y0, 2); }
  for (let i = 0; i < 26; i++) { const x = -380 + hash(i, 64) * 760, z = -142 - hash(i, 65) * 12; if (Math.abs(x - BREACH_X) < 40) continue; palm(b, x, z, 9 + hash(i, 66) * 6, i + 300, hash(i, 67) * TAU, 0.14); }
  // tall palms and rain trees just inside the walls: the skyline over the ramparts (never in front of the towers)
  for (let i = 0; i < 30; i++) {
    const x = -200 + hash(i, 71) * 420, z = WALL_Z - 14 - hash(i, 72) * 40;
    if (Math.abs(x + 58) < 26 || Math.abs(x - 14) < 18) continue;
    if (i % 3) palm(b, x, z, 20 + hash(i, 73) * 8, i + 400, hash(i, 74) * TAU, 0.08);
    else tree(b, "mango", x, z, 17 + hash(i, 75) * 5, i + 500, y0, 1);
  }
  // Karighatta hill and the far hazy ridges (pre-hazed colours, low)
  {
    const hill = (x: number, z: number, sx: number, sy: number, sz: number, col: string) => add(new THREE.SphereGeometry(1, 32, 16, 0, TAU, 0, Math.PI / 2), wm("seriHill" + col, col, SURF.foliage), TRS(x, -2, z, 0, 0, 0, sx, sy, sz));
    hill(420, -1300, 520, 160, 260, "#8f8a7a"); hill(-600, -1700, 900, 110, 300, "#a59c8c"); hill(100, -2200, 1400, 140, 300, "#b9ae9c");
  }
  // ---- the north bank: the supply post. The crate (animated lid), straw, the iron cases; more crates, kegs, a gun ----
  const crateM = wmap("w_crateSide", () => crateTex("seringa", { arrow: true }), SURF.wood);
  const pine = wmap("seriPine", () => pineTex("seri"), SURF.wood);
  const cg = crateGeo(1.2, 0.8, 0.72);
  add(cg.box, crateM, TRS(CRATE[0], CRATE[1], CRATE[2], 0, 0.12, 0));
  const lid = new THREE.Group(); lid.position.set(CRATE[0], 0.648, CRATE[2]); lid.rotation.y = 0.12; root.add(lid);
  const lidHinge = new THREE.Group(); lidHinge.position.set(0, 0, -0.4); lid.add(lidHinge);
  addMesh(lidHinge, cg.lidHinged, crateM);
  // straw and iron rocket cases inside (seen while the lid is up)
  add(new THREE.BoxGeometry(1.1, 0.05, 0.7).translate(0, 0.62, 0), wmap("seriStraw", strawTex, SURF.cloth), TRS(CRATE[0], 0, CRATE[2], 0, 0.12, 0));
  const ironM = wm("seriIron", "#3b3633", { metal: 0.3, rough: 0.65 });
  for (let k = 0; k < 5; k++) add(rod(V(-0.45, 0.66, -0.25 + k * 0.12), V(0.45, 0.66, -0.25 + k * 0.12), 0.045, 0.045, 10), ironM, TRS(CRATE[0], 0, CRATE[2], 0, 0.12, 0));
  // nails on the lid's edge (they appear as the lid closes)
  // more crates stacked behind, two with the broad arrow facing the lens
  for (const [x, y, z, yaw] of [[2.6, 0, 6.2, -0.2], [2.7, 0.72, 6.3, -0.1], [-3.0, 0, 5.6, 0.35], [3.9, 0, 7.6, -0.6], [-2.4, 0, 3.6, 0.2]] as [number, number, number, number][]) {
    add(cg.box, crateM, TRS(x, y, z, 0, yaw, 0)); add(cg.lid, crateM, TRS(x, y, z, 0, yaw, 0));
  }
  // the gag stack: a pyramid of empty iron rocket cases (end-on), and a few loose ones in the sand
  for (let row = 0; row < 5; row++) for (let i = 0; i < 6 - row; i++) {
    const x = -5.2 + i * 0.13 + row * 0.065, y = 0.06 + row * 0.11;
    add(rod(V(x, y, 8.2), V(x, y, 8.45), 0.055, 0.055, 10), ironM);
  }
  for (let k = 0; k < 4; k++) add(rod(V(-3.6 + k * 0.4, 0.06, 9.4 + k * 0.2), V(-3.4 + k * 0.4, 0.06, 9.65 + k * 0.2), 0.05, 0.05, 10), ironM);
  // powder kegs and a field gun on its carriage, a coil of rope, a hammer and nails box on the next crate
  const keg = wm("seriKeg", "#6a4e34", SURF.wood), hoop = wm("seriHoop", "#2e2c2a", SURF.iron);
  for (const [x, z] of [[4.8, 9.2], [5.4, 8.6], [5.1, 10.0]] as [number, number][]) {
    add(lathe([[0, 0], [0.24, 0], [0.29, 0.18], [0.3, 0.32], [0.29, 0.46], [0.24, 0.64], [0, 0.64]], 18).translate(x, 0, z), keg);
    for (const h of [0.08, 0.32, 0.56]) add(new THREE.TorusGeometry(h === 0.32 ? 0.3 : 0.27, 0.012, 4, 18).rotateX(Math.PI / 2).translate(x, h, z), hoop);
  }
  {
    const gx = -7.5, gz = 4.5, gm = TRS(gx, 0, gz, 0, 0.6, 0), blue = wm("seriGunCarriage", "#3e6a92", SURF.paint);
    add(roundBox([-0.3, 0.45, -1.4], [0.3, 0.8, 1.2], 0.04), blue, gm);
    for (const s of [-1, 1]) { add(new THREE.TorusGeometry(0.62, 0.07, 8, 24).rotateY(Math.PI / 2).translate(s * 0.55, 0.65, 0.4), blue, gm); add(new THREE.CylinderGeometry(0.1, 0.1, 0.14, 10).rotateZ(Math.PI / 2).translate(s * 0.55, 0.65, 0.4), hoop, gm); }
    add(rod(V(0, 0.95, -0.6), V(0, 1.1, 1.9), 0.17, 0.12, 12), wm("seriGunIron", "#2e2e30", SURF.iron), gm);
  }
  add(new THREE.TorusGeometry(0.32, 0.06, 6, 24).rotateX(Math.PI / 2).translate(-1.9, 0.06, 9.2), wmap("seriRope", () => pineTex("rope", "#b08a55"), SURF.cloth));
  add(new THREE.TorusGeometry(0.22, 0.06, 6, 24).rotateX(Math.PI / 2).translate(-1.9, 0.18, 9.2), wmap("seriRope", () => pineTex("rope", "#b08a55"), SURF.cloth));
  void pine;
  // a Union flag (1606, no St Patrick: right for 1799) on a staff over the bastion beside the breach
  const fx = 44, fz = wallZ(44) + 1.5, fy = y0 + WH + 2.5;
  add(rod(V(fx, fy, fz), V(fx, fy + 11, fz), 0.16, 0.1, 8), wm("seriStaff", "#7a5a3a", SURF.wood));
  const flag = new ClothFlag(V(fx, fy + 10.8, fz), V(1, 0, 0.3), 5.4, 2.7, union1606Tex(), { nw: 16, nh: 8, amp: 0.2, speed: 2.4, key: "union1606" });
  root.add(flag.mesh);
  b.build(root);
  return {
    root,
    update: (fr: SetFrame) => {
      water.update(fr.t);
      flag.update(fr.t);
      const u = (fr.t - SERINGA_CUE.lid) / 0.3;
      lidHinge.rotation.x = u <= 0 ? -0.55 : -0.55 * (1 - backOut(u, 2.2));
      standIns(fr, MARKS);
    },
  };
};

export const SET: SetModule = { name: "seringa", build, VIEWS: { default: VIEWS.fort_wide, ...VIEWS }, MARKS, POINTS, KENNEY: [], LIGHT: "golden", T: SERINGA_CUE.lid + 0.6 };
