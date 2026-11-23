// THE MADRAS ROADS, 1799 (owner SETS-WORLD): what the sea set adds to the Colachel sea for shot 14b. Madras had no
// harbour (Daniell 1793, wc_15): ships rode at anchor in the roads off FORT ST GEORGE and everything went through the
// surf in MASULA BOATS (deep, high-sided, sewn-plank boats, rowed through the breakers). Here:
//  - madrasShore(): the low, flat Coromandel shore along the shared coastline (shore.ts): Fort St George's long white sea
//    face with its bastions and sea gate, the flat-roofed colonnaded buildings behind it, St Mary's steeple, the
//    Exchange with its lighthouse lantern (1796), the tall flagstaff with the pre-1801 Union flag (no St Patrick's
//    saltire), Black Town to the north with two temple gopurams among palms, masula boats and catamarans on the beach.
//  - masulaGeo(): the masula boat (the hero boat alongside the Indiaman carries the broad-arrow crates).
// Everything is built once; the flag is CPU cloth (ClothFlag), moved in update(t). Pure functions of t.
import * as THREE from "three";
import { Batch, roundBox } from "../build";
import { ctex } from "../paint";
import { coastZ } from "./shore";
import { wm, wmap, TRS, V, TAU, hash, ClothFlag, gopuram, gopuramTierTex, crateTex, crateGeo, rod, SURF } from "../sets/world_kit";

// ---------------- textures ----------------
/** the Union flag of 1606-1801 (St George + St Andrew; no St Patrick's saltire before 1801) */
export const union1606Tex = () => ctex("w_union1606", 768, 384, (g) => {
  g.fillStyle = "#1f2f6b"; g.fillRect(0, 0, 768, 384);
  g.strokeStyle = "#f2efe6"; g.lineWidth = 76;
  g.beginPath(); g.moveTo(0, 0); g.lineTo(768, 384); g.moveTo(768, 0); g.lineTo(0, 384); g.stroke();
  g.fillStyle = "#f2efe6"; g.fillRect(768 / 2 - 64, 0, 128, 384); g.fillRect(0, 384 / 2 - 64, 768, 128);
  g.fillStyle = "#c0262c"; g.fillRect(768 / 2 - 38, 0, 76, 384); g.fillRect(0, 384 / 2 - 38, 768, 76);
});
/** a lime-plastered colonial facade: verandah colonnade (white columns over dark loggia shadow), shuttered windows above,
 *  a cornice and a balustrade line (u: 1 repeat = 12 m, v: the full storey height) */
const colonnadeTex = (key: string, wall: string, storeys: number) => ctex("w_mdrFacade_" + key + wall + storeys, 512, 512, (g, r) => {
  g.fillStyle = wall; g.fillRect(0, 0, 512, 512);
  const sh = 512 / storeys;
  for (let s = 0; s < storeys; s++) {
    const y0 = s * sh;
    // the loggia: a dark band with columns
    g.fillStyle = "rgba(60,58,70,0.75)"; g.fillRect(0, y0 + sh * 0.22, 512, sh * 0.66);
    for (let k = 0; k < 8; k++) { const x = k * 64 + 22; g.fillStyle = "#f6f1e6"; g.fillRect(x, y0 + sh * 0.2, 20, sh * 0.7); g.fillStyle = "rgba(0,0,0,0.12)"; g.fillRect(x + 14, y0 + sh * 0.2, 6, sh * 0.7); }
    // cornice + string course
    g.fillStyle = "#fbf8f0"; g.fillRect(0, y0 + sh * 0.12, 512, sh * 0.08); g.fillStyle = "rgba(0,0,0,0.18)"; g.fillRect(0, y0 + sh * 0.2, 512, 3);
  }
  g.fillStyle = "#fbf8f0"; g.fillRect(0, 0, 512, sh * 0.1);
  for (let k = 0; k < 40; k++) { g.fillStyle = "rgba(0,0,0,0.25)"; g.fillRect(k * 13, sh * 0.03, 5, sh * 0.06); }
  for (let i = 0; i < 300; i++) { g.fillStyle = `rgba(120,100,80,${0.03 + r() * 0.04})`; g.fillRect(r() * 512, r() * 512, 3 + r() * 20, 2 + r() * 6); }
});
/** the fort's sea face: lime-washed rampart with a darker battered base, weather streaks, cannon embrasures on top */
const rampartTex = () => ctex("w_mdrRampart", 512, 256, (g, r) => {
  g.fillStyle = "#e6dcc8"; g.fillRect(0, 0, 512, 256);
  g.fillStyle = "#cfc2a6"; g.fillRect(0, 180, 512, 76);
  for (let i = 0; i < 90; i++) { const x = r() * 512; g.fillStyle = `rgba(110,96,76,${0.05 + r() * 0.08})`; g.fillRect(x, 40 + r() * 60, 2 + r() * 5, 60 + r() * 120); }
  g.fillStyle = "#f4efe4"; g.fillRect(0, 0, 512, 26);
  for (let k = 0; k < 8; k++) { g.fillStyle = "rgba(40,36,40,0.7)"; g.fillRect(k * 64 + 22, 0, 22, 20); }
});
/** sewn masula planks: pale timber strakes, the coir stitching as dark dots along each seam */
export const masulaTex = () => ctex("w_masulaPlanks", 512, 256, (g, r) => {
  g.fillStyle = "#a88457"; g.fillRect(0, 0, 512, 256);
  for (let k = 0; k < 6; k++) {
    const y = k * 43, tone = 0.9 + r() * 0.18;
    g.fillStyle = `rgba(${Math.round(176 * tone)},${Math.round(140 * tone)},${Math.round(96 * tone)},0.6)`; g.fillRect(0, y, 512, 43);
    for (let i = 0; i < 18; i++) { g.strokeStyle = `rgba(100,70,40,${0.08 + r() * 0.1})`; g.lineWidth = 1 + r() * 2; g.beginPath(); const yy = y + 4 + r() * 36; g.moveTo(0, yy); g.lineTo(512, yy + (r() - 0.5) * 6); g.stroke(); }
    g.fillStyle = "rgba(58,40,24,0.85)"; g.fillRect(0, y, 512, 3);
    for (let x = 6; x < 512; x += 14) { g.fillStyle = "#3a2a1a"; g.beginPath(); g.arc(x, y + 2, 2.6, 0, TAU); g.fill(); }
  }
  g.fillStyle = "rgba(255,240,210,0.08)"; for (let i = 0; i < 50; i++) g.fillRect(r() * 512, r() * 256, 40 + r() * 80, 2);
});

// ---------------- the masula boat ----------------
/** a masula boat (local: +z = bow, y = 0 the waterline): a deep flat-bottomed sewn hull with flared high sides and
 *  raised pointed ends, five thwarts, oars with round blades; L ~ 10 m. Returns static geometry per material. */
export const masulaGeo = (L = 10, B = 2.6, D = 1.7) => {
  const NS = 28, NV = 9, pos: number[] = [], uv: number[] = [], idx: number[] = [];
  const half = (s: number) => Math.pow(Math.sin(Math.PI * s), 0.55);                 // plan width share along the length
  const sheer = (s: number) => D * 0.7 + 0.55 * D * Math.pow(Math.abs(s - 0.5) * 2, 2.4); // the ends rise
  for (let i = 0; i <= NS; i++) {
    const s = i / NS, z = (s - 0.5) * L, w = (B / 2) * half(s), top = sheer(s);
    for (let j = 0; j <= NV; j++) {
      const v = j / NV, y = -0.45 * D + v * (top + 0.45 * D);
      const flare = 0.62 + 0.38 * Math.pow(v, 0.7);                                   // narrow flat bottom, flared sides
      pos.push(w * flare, y, z); uv.push(s * 3, v);
    }
  }
  for (let i = 0; i < NS; i++) for (let j = 0; j < NV; j++) { const a = i * (NV + 1) + j, b = a + NV + 1; idx.push(a, b, a + 1, a + 1, b, b + 1); }
  const side = new THREE.BufferGeometry();
  side.setAttribute("position", new THREE.Float32BufferAttribute(pos, 3)); side.setAttribute("uv", new THREE.Float32BufferAttribute(uv, 2)); side.setIndex(idx);
  side.computeVertexNormals();
  const other = side.clone(); other.scale(-1, 1, 1);
  const ia = other.index!.array as Uint16Array; for (let i = 0; i < ia.length; i += 3) { const t = ia[i + 1]; ia[i + 1] = ia[i + 2]; ia[i + 2] = t; }
  other.computeVertexNormals();
  // the inside (a slightly smaller, inward-facing copy) and the floor
  const inner = side.clone(); inner.scale(0.92, 1, 0.97); const ib = inner.index!.array as Uint16Array; for (let i = 0; i < ib.length; i += 3) { const t = ib[i + 1]; ib[i + 1] = ib[i + 2]; ib[i + 2] = t; } inner.computeVertexNormals();
  const inner2 = other.clone(); inner2.scale(0.92, 1, 0.97); const ic = inner2.index!.array as Uint16Array; for (let i = 0; i < ic.length; i += 3) { const t = ic[i + 1]; ic[i + 1] = ic[i + 2]; ic[i + 2] = t; } inner2.computeVertexNormals();
  const floor = new THREE.PlaneGeometry(B * 0.55, L * 0.8).rotateX(-Math.PI / 2).translate(0, -0.3 * D, 0);
  const thw: THREE.BufferGeometry[] = [];
  for (let k = 0; k < 5; k++) { const z = (k - 2) * L * 0.15, s = 0.5 + z / L; thw.push(new THREE.BoxGeometry(B * half(s) * 0.98, 0.07, 0.28).translate(0, D * 0.42, z)); }
  const oars: THREE.BufferGeometry[] = [];
  for (let k = 0; k < 4; k++) for (const sx of [-1, 1]) {
    const z = (k - 1.5) * L * 0.17, a = V(sx * B * 0.42, D * 0.75, z), b = V(sx * (B * 0.42 + 3.6), -0.1, z - 0.6);
    oars.push(rod(a, b, 0.045, 0.04, 6));
    oars.push(new THREE.CylinderGeometry(0.28, 0.28, 0.04, 14).rotateZ(Math.PI / 2).translate(b.x + sx * 0.1, b.y, b.z));
  }
  // the steering oar at the stern
  oars.push(rod(V(0.4, D * 1.3, -L * 0.5 + 0.3), V(0.9, -0.6, -L * 0.5 - 2.6), 0.06, 0.05, 6));
  return { hull: [side, other], inside: [inner, inner2, floor], thwarts: thw, oars };
};

// ---------------- Fort St George and the shore ----------------
export type MadrasShore = { root: THREE.Group; update(t: number): void };
/** the Madras waterfront, centred on x = cx along the shared coastline (the sea is +z, the land -z) */
export const madrasShore = (cx: number): MadrasShore => {
  const root = new THREE.Group(), b = new Batch();
  const back = (x: number, d: number) => coastZ(x) - d;        // a point d metres inland of the waterline at x
  const gy = (d: number) => (d < 14 ? 0.75 * d / 14 : d < 52 ? 0.75 + (d - 14) * 0.03 : 1.9 + (d - 52) * 0.025);
  const lime = wm("mdrLime", "#ece4d2", SURF.plaster), limeShade = wm("mdrLimeB", "#d8ccb2", SURF.plaster);
  const rampM = wmap("mdrRampart", rampartTex, SURF.plaster);
  const roofM = wm("mdrRoof", "#d9cdb6", SURF.plaster);
  // ---- the sea face: a long rampart with four bastions and the sea gate ----
  const L = 420, d0 = 46;
  const wallH = 9;
  for (let k = 0; k < 4; k++) {
    const x0 = cx - L / 2 + (k * L) / 4, x1 = x0 + L / 4 - 34, zA = back(x0 + 17, d0), zB = back(x1 + 17, d0);
    const len = x1 - x0, mid = (x0 + x1) / 2 + 17;
    const g = new THREE.BoxGeometry(len, wallH, 10); g.translate(0, wallH / 2, 0);
    const uvA = g.attributes.uv as THREE.BufferAttribute; for (let i = 0; i < uvA.count; i++) uvA.setX(i, uvA.getX(i) * len / 30);
    b.add(g, rampM, TRS(mid, gy(d0) - 0.5, (zA + zB) / 2, 0, Math.atan2(-(zB - zA), x1 - x0), 0));
  }
  for (let k = 0; k <= 4; k++) {   // bastions: pointed, projecting seaward
    const x = cx - L / 2 + (k * L) / 4, z = back(x, d0 - 4);
    const s = new THREE.Shape(); s.moveTo(-17, 0); s.lineTo(-13, 14); s.lineTo(0, 24); s.lineTo(13, 14); s.lineTo(17, 0); s.lineTo(17, -8); s.lineTo(-17, -8); s.closePath();
    const g = new THREE.ExtrudeGeometry(s, { depth: wallH + 1.2, bevelEnabled: false }); g.rotateX(-Math.PI / 2);
    b.add(g, rampM, TRS(x, gy(d0) - 0.5, z));
    b.add(new THREE.BoxGeometry(5, 3.4, 5).translate(0, wallH + 2.4, 14), limeShade, TRS(x, gy(d0) - 0.5, z)); // a sentry box
  }
  // the sea gate: a classical portico in the middle of the sea face
  {
    const x = cx + 10, z = back(x, d0 - 6.5);
    b.add(new THREE.BoxGeometry(22, 13, 4).translate(0, 6.5, 0), lime, TRS(x, gy(d0), z));
    b.add(new THREE.BoxGeometry(8, 8.5, 1).translate(0, 4.2, 2.2), wm("mdrGateDark", "#3c3a44", SURF.paint), TRS(x, gy(d0), z));
    const ped = new THREE.Shape(); ped.moveTo(-12, 0); ped.lineTo(12, 0); ped.lineTo(0, 4.2); ped.closePath();
    b.add(new THREE.ExtrudeGeometry(ped, { depth: 4.4, bevelEnabled: false }).translate(0, 13, -2.2), lime, TRS(x, gy(d0), z));
  }
  // ---- inside: flat-roofed colonnaded buildings (2-3 storeys), St Mary's steeple, the Exchange with its lighthouse ----
  const r = (i: number, s: number) => hash(i, s);
  const facades = ["#efe6d4", "#f3eee3", "#ead9bd", "#e9e1d0"];
  for (let i = 0; i < 26; i++) {
    const x = cx - L / 2 + 30 + r(i, 1) * (L - 60), d = d0 + 18 + r(i, 2) * 120, st = 2 + (r(i, 3) > 0.6 ? 1 : 0);
    const w = 22 + r(i, 4) * 26, dep = 16 + r(i, 5) * 14, h = st * 6.2;
    const col = facades[i % facades.length];
    const m = wmap("mdrFac" + (i % 4) + st, () => colonnadeTex("f" + (i % 4), col, st), SURF.plaster);
    const g = new THREE.BoxGeometry(w, h, dep); g.translate(0, h / 2, 0);
    const uvA = g.attributes.uv as THREE.BufferAttribute; for (let k = 0; k < uvA.count; k++) uvA.setX(k, uvA.getX(k) * w / 12);
    b.add(g, m, TRS(x, gy(d) - 0.2, back(x, d), 0, (r(i, 6) - 0.5) * 0.08, 0));
    b.add(new THREE.BoxGeometry(w + 0.6, 0.9, dep + 0.6).translate(0, h + 0.45, 0), roofM, TRS(x, gy(d) - 0.2, back(x, d), 0, (r(i, 6) - 0.5) * 0.08, 0));
  }
  {
    // St Mary's: a nave with a west tower and a spire (white)
    const x = cx - 70, d = d0 + 95, z = back(x, d), y = gy(d);
    b.add(new THREE.BoxGeometry(14, 12, 34).translate(0, 6, 0), lime, TRS(x, y, z));
    b.add(new THREE.BoxGeometry(9, 26, 9).translate(0, 13, 20), lime, TRS(x, y, z));
    b.add(new THREE.CylinderGeometry(4.6, 4.6, 6, 8).translate(0, 29, 20), limeShade, TRS(x, y, z));
    b.add(new THREE.ConeGeometry(4.2, 16, 8).translate(0, 40, 20), lime, TRS(x, y, z));
    // the Exchange (1796) with its lighthouse lantern on the roof
    const ex = cx + 95, de = d0 + 40, ze = back(ex, de), ye = gy(de);
    b.add(new THREE.BoxGeometry(40, 20, 22).translate(0, 10, 0), wmap("mdrFacEx", () => colonnadeTex("ex", "#f3eee3", 3), SURF.plaster), TRS(ex, ye, ze));
    b.add(new THREE.CylinderGeometry(3.4, 4, 9, 12).translate(0, 24.5, 0), lime, TRS(ex, ye, ze));
    b.add(new THREE.CylinderGeometry(2.6, 2.6, 4, 12).translate(0, 31, 0), wm("mdrLantern", "#ffe6a8", { rough: 0.3, spec: 0.08 }, { emissive: new THREE.Color("#ffcc66"), emissiveIntensity: 0.25 }), TRS(ex, ye, ze));
    b.add(new THREE.ConeGeometry(3.2, 3, 12).translate(0, 34.5, 0), wm("mdrLanternRoof", "#5a5a5e", { metal: 0.5, rough: 0.5 }), TRS(ex, ye, ze));
  }
  // ---- the flagstaff (a ship's mast with a topmast and a yard) with the 1606 Union flag ----
  const fx = cx + 40, fd = d0 + 12, fz = back(fx, fd), fy = gy(fd);
  const mastM = wm("mdrMast", "#b48a5a", SURF.wood);
  b.add(rod(V(fx, fy, fz), V(fx, fy + 34, fz), 0.75, 0.5, 10), mastM);
  b.add(rod(V(fx, fy + 32, fz), V(fx, fy + 50, fz), 0.36, 0.2, 8), mastM);
  b.add(rod(V(fx - 7, fy + 31, fz), V(fx + 7, fy + 31, fz), 0.22, 0.22, 6), mastM);
  b.add(new THREE.SphereGeometry(0.6, 10, 8).translate(fx, fy + 50.5, fz), wm("mdrGilt", "#d9a945", SURF.gold));
  const flag = new ClothFlag(V(fx, fy + 49.5, fz), V(1, 0, 0.25), 15, 7.5, union1606Tex(), { nw: 22, nh: 12, amp: 0.2, speed: 2.4, key: "union1606" });
  root.add(flag.mesh);
  // ---- Black Town to the north (right): low houses, two gopurams among palms; Triplicane to the south ----
  const gopM = {
    tier: wmap("mdrGopTier", () => gopuramTierTex("#e6d2a6", "#9a8466"), SURF.plaster),
    plinth: wm("mdrGopPlinth", "#c9b894", SURF.stone), roof: wm("mdrGopRoof", "#e9d8b0", SURF.plaster),
    gold: wm("mdrGopGold", "#d9a945", SURF.gold), dark: wm("mdrGopDark", "#3a3430", SURF.paint),
  };
  gopuram(b, cx + L / 2 + 210, gy(260), back(cx + L / 2 + 210, 260), 0.05, 26, 15, 38, gopM, 7);
  gopuram(b, cx + L / 2 + 420, gy(380), back(cx + L / 2 + 420, 380), -0.04, 22, 13, 32, gopM, 6);
  const mud = [wm("mdrHouseA", "#d9c3a0", SURF.plaster), wm("mdrHouseB", "#e8dcc6", SURF.plaster), wm("mdrHouseC", "#c9ab84", SURF.plaster)];
  const tile = wm("mdrTileRoof", "#a85a3c", SURF.paint);
  for (let i = 0; i < 90; i++) {
    const side = i < 60 ? 1 : -1, x = side > 0 ? cx + L / 2 + 40 + r(i, 11) * 620 : cx - L / 2 - 40 - r(i, 11) * 420, d = 70 + r(i, 12) * 260;
    const w = 8 + r(i, 13) * 10, h = 4 + r(i, 14) * 5, dp = 7 + r(i, 15) * 8, yaw = (r(i, 16) - 0.5) * 0.4;
    const mm = TRS(x, gy(d) - 0.2, back(x, d), 0, yaw, 0);
    b.add(new THREE.BoxGeometry(w, h, dp).translate(0, h / 2, 0), mud[i % 3], mm);
    if (r(i, 17) > 0.45) { const roof = new THREE.CylinderGeometry(0.01, 1, 1, 4, 1).rotateY(Math.PI / 4); roof.scale(w * 0.75, 2.4, dp * 0.75); roof.translate(0, h + 1.2, 0); b.add(roof, tile, mm); }
  }
  // ---- the beach: masula boats hauled up in a row, catamarans (three-log rafts) ----
  const mg = masulaGeo(9.5, 2.5, 1.6);
  const plank = wmap("mdrMasula", masulaTex, SURF.wood, { side: THREE.DoubleSide }), wood = wm("mdrOar", "#8a6a44", SURF.wood);
  for (let i = 0; i < 9; i++) {
    const x = cx - 260 + i * 62 + r(i, 21) * 20, d = 6 + r(i, 22) * 10, yaw = Math.PI / 2 + (r(i, 23) - 0.5) * 0.7;
    const mm = TRS(x, gy(d) + 0.75, back(x, d), (r(i, 24) - 0.5) * 0.08, yaw, 0.06 * (r(i, 25) - 0.5));
    for (const g of mg.hull) b.add(g, plank, mm);
    for (const g of mg.inside) b.add(g, plank, mm);
    for (const g of mg.thwarts) b.add(g, wood, mm);
  }
  // two loaded masula boats riding the surf in front of the sea gate (bows to the breakers, tilted on the swell)
  for (const [x, dOff, tilt] of [[cx - 30, -55, 0.22], [cx + 120, -80, 0.14]] as [number, number, number][]) {
    const mm = TRS(x, 0.25, coastZ(x) - dOff, tilt, 0.15, 0.05);
    for (const g of mg.hull) b.add(g, plank, mm);
    for (const g of mg.inside) b.add(g, plank, mm);
    for (const g of mg.oars) b.add(g, wood, mm);
    b.add(crateGeo(1.3, 0.85, 0.75).box.translate(0, -0.2, 0), wmap("w_crateSide", () => crateTex("seringa", { arrow: true }), SURF.wood), mm);
  }
  for (let i = 0; i < 6; i++) {
    const x = cx - 180 + i * 75 + r(i, 31) * 30, d = 2 + r(i, 32) * 5, yaw = (r(i, 33) - 0.5) * 0.6 + Math.PI / 2;
    for (let k = 0; k < 3; k++) b.add(rod(V(-3, 0, (k - 1) * 0.36), V(3, 0.25, (k - 1) * 0.36), 0.18, 0.16, 7), wood, TRS(x, gy(d) + 0.25, back(x, d), 0, yaw, 0));
  }
  b.build(root);
  return {
    root,
    update: (t: number) => flag.update(t),
  };
};

/** the hero masula boat with its cargo: two broad-arrow crates and loose iron cases on the floor (a Group: the set
 *  poses it on the water every frame) */
export const masulaHero = () => {
  const g = new THREE.Group(), mg = masulaGeo();
  const plank = wmap("mdrMasula", masulaTex, SURF.wood, { side: THREE.DoubleSide }), wood = wm("mdrOar", "#8a6a44", SURF.wood);
  const add = (geo: THREE.BufferGeometry, m: THREE.Material) => { const mesh = new THREE.Mesh(geo, m); mesh.castShadow = true; mesh.receiveShadow = true; g.add(mesh); };
  for (const geo of mg.hull) add(geo, plank);
  for (const geo of mg.inside) add(geo, plank);
  for (const geo of mg.thwarts) add(geo, wood);
  for (const geo of mg.oars) add(geo, wood);
  const crateM = wmap("w_crateSide", () => crateTex("seringa", { arrow: true }), SURF.wood);
  for (const [z, yaw, y] of [[-1.3, 0.1, -0.5], [0.45, -0.15, -0.5], [-0.5, 0.05, 0.25]] as [number, number, number][]) {
    const c = crateGeo(1.3, 0.85, 0.75);
    const m = TRS(0, y, z, 0, Math.PI / 2 + yaw, 0);
    add(c.box.clone().applyMatrix4(m), crateM); add(c.lid.clone().applyMatrix4(m), crateM);
  }
  void roundBox;
  return g;
};
