// VILLAGE STORY SPOTS (owner SETS-B): the money changer's takht with its awning, the decree and the hanging balance;
// the tax point with the tripod balance; the horse trader's hitching post; the charas well with its bullock ramp; the
// bullock cart; and the far city (Delhi's walls and the 4-storey Qutb Minar as it stood in 1330).
// All lit materials through lam() (villagekit M / metal); balances are their own groups so the set can tilt them.
import * as THREE from "three";
import { Batch, lam, V } from "../build";
import { ctex, rng } from "../paint";
import { Frame, TAU, ropeGeo } from "./arch";
import type { V3 } from "./types";
import { M, PAL, metal, cached, lathe, lotaGeo, basketGeo, fodder, U, rb, plank, clothMat, clothCanopy, clothHem } from "./villagekit";
import { roundBox, logGeo, blobGeo, roundWall } from "./organic";
import { heroProp } from "./heroprops";

type G = CanvasRenderingContext2D;
const blotch = (g: G, x: number, y: number, rad: number, sx: number, rgb: string, a: number) => {
  g.save(); g.translate(x, y); g.scale(sx, 1);
  const gr = g.createRadialGradient(0, 0, 0, 0, 0, rad);
  gr.addColorStop(0, `rgba(${rgb},${a})`); gr.addColorStop(1, `rgba(${rgb},0)`);
  g.fillStyle = gr; g.fillRect(-rad, -rad, rad * 2, rad * 2);
  g.restore();
};

// ======================================================================================================
// textures
// ======================================================================================================
/** striped awning cloth with a scalloped valance (cut-out); canvas bottom = the valance edge */
const awningTex = (key: string, a: string, b: string) => ctex("vsAwn" + key, 512, 512, (g) => {
  g.clearRect(0, 0, 512, 512);
  for (let x = 0; x < 512; x += 64) { g.fillStyle = (x / 64) % 2 ? a : b; g.fillRect(x, 0, 64, 430); }
  for (let x = 0; x < 512; x += 64) { g.fillStyle = (x / 64) % 2 ? a : b; g.beginPath(); g.moveTo(x, 428); g.lineTo(x + 64, 428); g.arc(x + 32, 428, 32, 0, Math.PI); g.fill(); }
  g.fillStyle = "rgba(255,255,255,0.12)"; g.fillRect(0, 0, 512, 8);
  g.fillStyle = "rgba(60,20,10,0.22)"; g.fillRect(0, 418, 512, 8);
});
/** carved takht apron: wood with a row of slot cut-outs (painted dark) as in the 1875 photo */
const apronTex = () => ctex("vsApron", 512, 64, (g) => {
  g.fillStyle = "#8a6440"; g.fillRect(0, 0, 512, 64);
  g.fillStyle = "rgba(255,230,190,0.16)"; g.fillRect(0, 0, 512, 5);
  for (let x = 20; x < 512; x += 64) { g.fillStyle = "#2c1d16"; g.beginPath(); g.moveTo(x, 34); g.lineTo(x + 8, 24); g.lineTo(x + 36, 24); g.lineTo(x + 44, 34); g.lineTo(x + 36, 44); g.lineTo(x + 8, 44); g.closePath(); g.fill(); }
});
const durrieTex = () => ctex("vsDurrie", 512, 512, (g) => {
  for (let y = 0; y < 512; y += 64) { g.fillStyle = (y / 64) % 2 ? "#2d3f73" : "#e9dcc0"; g.fillRect(0, y, 512, 64); g.fillStyle = "#a8322d"; g.fillRect(0, y + 28, 512, 8); }
});
const hempTex = () => ctex("vsHemp", 256, 256, (g, r) => {
  g.fillStyle = PAL.hemp; g.fillRect(0, 0, 256, 256);
  for (let y = 0; y < 256; y += 4) { g.fillStyle = "rgba(255,240,210,0.12)"; g.fillRect(0, y, 256, 1.5); }
  for (let x = 0; x < 256; x += 4) { g.fillStyle = "rgba(90,70,40,0.1)"; g.fillRect(x, 0, 1.5, 256); }
  for (let i = 0; i < 8; i++) { g.strokeStyle = "rgba(110,86,52,0.3)"; g.lineWidth = 3; g.beginPath(); g.moveTo(r() * 256, 0); g.quadraticCurveTo(r() * 256, 128, r() * 256, 256); g.stroke(); }
});
export const hempMat = () => lam("vsHempM", () => ({ map: hempTex() }));
/** hemp sack geometry (sits on the ground, tied neck slightly flattened) */
export const sackGeo = () => cached("vsSack", () => {
  const g = new THREE.SphereGeometry(1, 14, 10), p = g.attributes.position as THREE.BufferAttribute;
  for (let i = 0; i < p.count; i++) { const y = p.getY(i); p.setY(i, y > 0.6 ? 0.6 + (y - 0.6) * 0.4 : y); }
  g.computeVertexNormals();
  return g.scale(0.26, 0.36, 0.22).translate(0, 0.32, 0);
});

// ======================================================================================================
// balances
// ======================================================================================================
export type BalanceRig = { group: THREE.Group; beam: THREE.Object3D; pans: [THREE.Object3D, THREE.Object3D]; half: number; drop: number };
/** a hanging beam balance: hook at the group origin, beam of half-length `half`, pans of radius pr hanging `drop`
 *  below the beam ends on 3 cords each. Its own group: the set tilts the beam per frame, the pans stay level. */
export const hangingBalance = (half: number, drop: number, pr: number, wood = false): BalanceRig => {
  const group = new THREE.Group(), beam = new THREE.Group(), mat = wood ? M.wood("#7a5634") : metal("brass");
  group.add(beam);
  const pans: THREE.Object3D[] = [];
  for (const s of [-1, 1]) { const pan = new THREE.Group(); pan.position.set(s * half, -0.13, 0); beam.add(pan); pans.push(pan); }
  const add = (parent: THREE.Object3D, g: THREE.BufferGeometry, m: THREE.Material, x = 0, y = 0, z = 0) => {
    const o = new THREE.Mesh(g, m); o.position.set(x, y, z); o.castShadow = true; o.receiveShadow = true; parent.add(o); return o;
  };
  // the procedural rig (a modelled "balance" / "tripod_balance" GLB replaces it, hung from the same hook, untilted)
  heroProp(wood ? "tripod_balance_rig" : "balance", group, new THREE.Matrix4(), () => {
    add(group, cached("vsHanger", () => new THREE.CylinderGeometry(0.008, 0.008, 0.12, 6)), M.flat("#3a3436"), 0, -0.06, 0);
    add(beam, cached("vsBeam" + half + wood, () => logGeo(wood ? 0.035 : 0.014, half * 2, 3, 0.05).translate(-half, 0, 0)), mat, 0, -0.13, 0);
    add(beam, cached("vsPivot" + wood, () => new THREE.SphereGeometry(wood ? 0.05 : 0.022, 12, 8)), mat, 0, -0.13, 0);
    add(beam, new THREE.ConeGeometry(wood ? 0.03 : 0.014, wood ? 0.16 : 0.08, 8).rotateZ(Math.PI), mat, 0, -0.13 - (wood ? 0.1 : 0.05), 0); // pointer
    for (const pan of pans) {
      add(pan, cached("vsPan" + pr + wood, () => lathe([[0, 0], [pr * 0.8, 0], [pr, pr * 0.22], [pr * 0.96, pr * 0.24], [pr * 0.78, pr * 0.05], [0, pr * 0.06]], 22)), wood ? M.basket() : metal("brass"), 0, -drop, 0);
      add(pan, cached("vsPanHook", () => new THREE.TorusGeometry(0.018, 0.005, 6, 12)), M.flat("#3a3436"), 0, -0.01, 0);
      for (let k = 0; k < 3; k++) {
        const a = (k / 3) * TAU + 0.5, ex = Math.cos(a) * pr * 0.92, ez = Math.sin(a) * pr * 0.92, ey = -drop + pr * 0.22;
        const len = Math.hypot(ex, ey, ez);
        const o = add(pan, cached("vsCord", () => new THREE.CylinderGeometry(0.004, 0.004, 1, 4).translate(0, 0.5, 0)), M.flat("#d8c8a0"));
        o.quaternion.setFromUnitVectors(V(0, 1, 0), V(ex, ey, ez).normalize()); o.scale.set(1, len, 1);
      }
    }
  });
  return { group, beam, pans: pans as [THREE.Object3D, THREE.Object3D], half, drop };
};
/** beam tilt (rad, + = the +x pan goes DOWN); the pans stay level */
export const tiltBalance = (rig: BalanceRig, a: number) => {
  rig.beam.rotation.z = -a;
  for (const p of rig.pans) p.rotation.z = a;
};
/** world position of a pan's bowl centre (side -1 / +1) for the current tilt */
export const panWorld = (rig: BalanceRig, side: -1 | 1): V3 => {
  rig.group.updateMatrixWorld(true);
  const p = rig.pans[side < 0 ? 0 : 1], v = V(0, -rig.drop + 0.03, 0).applyMatrix4(p.matrixWorld);
  return [v.x, v.y, v.z];
};

// ======================================================================================================
// the money changer's takht
// ======================================================================================================
/** local anchor points of the takht and the tax point (the same numbers their builders use), so the set can publish
 *  MARKS / POINTS at module load */
export const TAKHT_LOCAL = { sit: [0.05, 0.43, -0.05], decree: [1.05, 1.42, 0.82], decreeCoin: [0.75, 1.42, 0.93], touchstone: [0.42, 0.465, 0.3], hook: [-0.78, 2.21, 0.74], smallScale: [0.62, 0.73, 0.05], front: [0, 0, 1.4] } as const;
export const TAX_LOCAL = { official: [-0.35, 0.45, -0.2], scribe: [0.75, 0.45, -0.3], sheet: [0, 0.02, 1.58], farmer: [-0.2, 0, 2.55], tripodHook: [2.15, 2.45, 0.55], basket1: [-1.7, 0.17, 1.15], basket2: [-1.15, 0.17, 1.5], basket3: [1.55, 0.17, 1.35] } as const;
export type TakhtOut = { sit: V3; decree: V3; decreeCoin: V3; touchstone: V3; pouches: V3[]; balance: BalanceRig; hook: V3; front: V3; smallScale: V3; awningTop: V3 };
/** the stall: a wooden takht (1.8 x 1.2 x 0.4 m) with a white sheet and bolster, a striped awning on two front poles
 *  (the Sultan's decree nailed to the right one, facing the street), a hanging balance on the front beam, and the
 *  tools of the trade: touchstone, small balance on a stand, pouches, brass weights, a cash box, the ledger.
 *  Local frame: the takht's front faces +z; a wall stands behind it at z = -0.95. */
export const takht = (b: Batch, f: Frame, parent?: THREE.Object3D): TakhtOut => {
  const wood = M.wood("#8a6440"), sheet = M.sheet(), H = 0.4;
  heroProp("takht", parent ?? new THREE.Group(), f.m.clone(), () => {
    for (const [lx, lz] of [[-0.85, -0.55], [0.85, -0.55], [0.85, 0.55], [-0.85, 0.55]]) f.geo(cached("vsTLeg", () => lathe([[0.05, 0], [0.068, 0.04], [0.045, 0.1], [0.064, 0.16], [0.045, 0.22], [0.055, 0.28], [0, 0.28]], 12)), wood, lx, 0, lz);
    f.geo(cached("vsApronG", () => roundBox(1.8, 0.13, 1.2, { r: 0.03, rTop: 0.02, step: 0.6, tile: 0.6, bottom: true })), lam("vsApronM", () => ({ map: apronTex() })), 0, 0.24, 0);
    f.geo(cached("vsTopG", () => roundBox(1.84, 0.06, 1.24, { r: 0.04, rTop: 0.025, step: 0.6, tile: 1, bottom: true })), wood, 0, H - 0.05, 0);
    // the sheet: a soft slab with a rolled front drape
    f.geo(cached("vsSheetG", () => roundBox(1.86, 0.045, 1.26, { r: 0.05, rTop: 0.03, wob: 0.006, seed: 3, step: 0.3, tile: 1.4 })), sheet, 0, H - 0.005, 0);
    f.geo(cached("vsDrape", () => roundBox(1.86, 0.17, 0.035, { r: 0.015, rTop: 0.015, wob: 0.006, seed: 4, step: 0.3, tile: 1.4, bottom: true })), sheet, 0, H - 0.14, 0.64);
    // bolster along the back (a soft capsule with tied ends) + a side pillow
    f.geo(cached("vsBol", () => { const g = new THREE.CapsuleGeometry(0.15, 0.9, 6, 16).rotateZ(Math.PI / 2); return g; }), M.bolster(), -0.1, H + 0.17, -0.45);
    f.geo(cached("vsPillow", () => blobGeo(1, 1, 8, 0.06, 16)), M.bolster(), 0.72, H + 0.02, -0.25, 0.4, 0.22, 0.16, 0.17);
  });
  const tY = H + 0.03;
  f.geo(cached("vsTouch", () => roundBox(0.15, 0.035, 0.1, { r: 0.012, rTop: 0.01, step: 1 })), M.flat("#2e2e34"), 0.42, tY, 0.3, 0.2);
  f.geo(cached("vsStand", () => new THREE.CylinderGeometry(0.008, 0.012, 0.3, 6).translate(0, 0.15, 0)), metal("brass"), 0.62, tY, 0.05);
  f.geo(cached("vsStandBase", () => new THREE.CylinderGeometry(0.05, 0.06, 0.02, 12)), metal("brass"), 0.62, tY + 0.01, 0.05);
  f.geo(cached("vsSmallBeam", () => new THREE.CylinderGeometry(0.005, 0.005, 0.22, 6).rotateZ(Math.PI / 2)), metal("brass"), 0.62, tY + 0.3, 0.05);
  for (const s of [-1, 1]) {
    f.geo(cached("vsSmallPan", () => lathe([[0, 0], [0.03, 0], [0.035, 0.012], [0, 0.004]], 12)), metal("brass"), 0.62 + s * 0.11, tY + 0.17, 0.05);
    f.geo(cached("vsSmallCord", () => new THREE.CylinderGeometry(0.002, 0.002, 0.13, 3)), M.flat("#d8c8a0"), 0.62 + s * 0.11, tY + 0.24, 0.05);
  }
  const pouches: V3[] = [];
  const pouchG = cached("vsPouch", () => lathe([[0, 0], [0.06, 0.0], [0.075, 0.04], [0.065, 0.08], [0.03, 0.1], [0.025, 0.12], [0.04, 0.135], [0, 0.13]], 12));
  ([[-0.55, 0.3, "#a8322d"], [-0.4, 0.4, "#2d3f73"], [-0.66, 0.44, "#d9a21b"], [0.15, 0.42, "#f2eee4"]] as [number, number, string][]).forEach(([x, z, c]) => {
    f.geo(pouchG, M.flat(c), x, tY, z, x * 5);
    pouches.push(f.w(x, tY + 0.07, z));
  });
  for (let i = 0; i < 5; i++) f.geo(cached("vsWeight" + i, () => new THREE.CylinderGeometry(0.012 + i * 0.004, 0.014 + i * 0.004, 0.02 + i * 0.006, 10)), metal("brass"), 0.2 + i * 0.06, tY + 0.01 + i * 0.003, 0.5);
  f.geo(cached("vsCash", () => roundBox(0.34, 0.17, 0.24, { r: 0.02, rTop: 0.02, step: 1, tile: 0.5 })), M.wood("#5b4330"), 0.69, tY, -0.24);   // cash box
  f.geo(cached("vsCashBand", () => roundBox(0.36, 0.03, 0.04, { r: 0.008, step: 1 })), metal("brass"), 0.69, tY + 0.06, -0.12);
  f.geo(cached("vsLedger", () => roundBox(0.26, 0.05, 0.19, { r: 0.012, rTop: 0.015, step: 1 })), M.flat("#7a2a24"), -0.22, tY, 0.32, 0.15);
  f.geo(lotaGeo(0.8), metal("brass"), -0.78, tY, -0.1);
  // awning: two front poles, a crossbeam, a sloped striped cloth back to the wall, a scalloped valance in front
  const pole = M.wood("#6e4e30"), PX = 1.05, PZ = 0.74, PH = 2.25;
  for (const s of [-1, 1]) f.geo(cached("vsTPole", () => logGeo(0.05, 1, 12, 0.08).rotateZ(Math.PI / 2)), pole, s * PX, 0, PZ, 0, 1, PH + 0.06, 1);
  f.geo(cached("vsTBeam", () => logGeo(0.045, 2.5, 13, 0.06).translate(-1.25, 0, 0)), pole, 0, PH, PZ);
  const cloth = clothMat(0), y0 = PH + 0.05, y1 = 2.95, z1 = -0.95;
  // canopy from the wall (back edge, y1, z1) down to the front beam (y0, PZ): built from its back edge outward
  f.geo(cached("vsCanopy", () => clothCanopy(2.5, PZ + 0.05 - z1, y1 - y0, 0.12, 2)), cloth, 0, y1, z1);
  f.geo(cached("vsHem", () => clothHem(2.5, 0.26, 3)), cloth, 0, y0 + 0.02, PZ + 0.07);
  // the decree, nailed to the right pole facing the street
  const dz = PZ + 0.07;
  f.geo(cached("vsDecreeQ", () => new THREE.PlaneGeometry(0.36, 0.48)), M.decree(), PX, 1.42, dz);
  f.geo(cached("vsNail", () => new THREE.CylinderGeometry(0.012, 0.012, 0.03, 6).rotateX(Math.PI / 2)), M.flat("#2a2628"), PX, 1.63, dz + 0.01);
  // the hanging balance (gold vs copper) on the front beam over the takht's left half
  const bal = hangingBalance(0.3, 0.95, 0.16);
  const hook = f.w(-0.78, PH - 0.04, PZ);
  bal.group.position.set(...hook); bal.group.rotation.y = f.yaw;
  return {
    sit: f.w(0.05, H + 0.03, -0.05), decree: f.w(PX, 1.42, dz + 0.01), decreeCoin: f.w(PX - 0.3, 1.42, dz + 0.12), touchstone: f.w(0.42, tY + 0.035, 0.3),
    pouches, balance: bal, hook, front: f.w(0, 0, 1.4), smallScale: f.w(0.62, tY + 0.3, 0.05), awningTop: f.w(0, y1, z1),
  };
};

// ======================================================================================================
// the tax point
// ======================================================================================================
export type TaxOut = { official: V3; scribe: V3; sheet: V3; baskets: V3[]; tripod: BalanceRig; tripodHook: V3; farmer: V3 };
/** local frame, front +z: a mud platform with a durrie, the scribe's low desk with the register, hemp sacks behind,
 *  baskets in front, a sheet spread on the ground for the copper, and a tripod beam balance on the right */
export const taxPoint = (b: Batch, f: Frame): TaxOut => {
  const mud = M.mud(PAL.mud2), lime = M.lime(), r = rng(77);
  const PW = 2.8, PD = 1.9, PH = 0.45;
  rb(f, mud, PW, PH, PD, 0, 0, 0, { r: 0.16, rTop: 0.07, wob: 0.015, seed: 7, batter: 0.03, step: 0.4 });
  rb(f, M.ochre(), PW + 0.05, 0.2, PD + 0.05, 0, 0, 0, { r: 0.18, rTop: 0.02, step: 0.5, tile: 2 });
  rb(f, lime, PW + 0.02, 0.05, PD + 0.02, 0, PH - 0.02, 0, { r: 0.17, rTop: 0.03, step: 0.6 });
  f.geo(cached("vsDurrieG", () => roundBox(2.2, 0.025, 1.3, { r: 0.02, rTop: 0.012, wob: 0.004, seed: 2, step: 0.4, tile: 2.2 })), lam("vsDurrieM", () => ({ map: durrieTex() })), 0, PH + 0.02, -0.1);
  f.geo(cached("vsDeskG", () => roundBox(0.6, 0.22, 0.37, { r: 0.03, rTop: 0.03, step: 1, tile: 0.6 })), M.wood("#7a5634"), 0.75, PH + 0.03, 0.23);   // scribe's desk
  f.geo(cached("vsReg", () => roundBox(0.34, 0.04, 0.24, { r: 0.01, rTop: 0.012, step: 1 })), M.flat("#3a4a78"), 0.72, PH + 0.25, 0.24, 0.1);
  f.geo(cached("vsInk", () => lathe([[0, 0], [0.04, 0], [0.045, 0.04], [0.02, 0.06], [0, 0.06]], 10)), M.flat("#3a3436"), 0.98, PH + 0.25, 0.12);
  for (const [x, z] of [[-1.15, -1.25], [-0.62, -1.3], [-0.1, -1.24], [-0.88, -0.86]]) f.geo(sackGeo(), hempMat(), x, 0, z, r() * 3);
  const baskets: V3[] = [];
  for (const [x, z] of [[-1.7, 1.15], [-1.15, 1.5], [1.55, 1.35]]) { f.geo(basketGeo(0.3, 0.17), M.basket(), x, 0, z); baskets.push(f.w(x, 0.17, z)); }
  f.geo(cached("vsGSheet", () => roundBox(1.2, 0.02, 0.85, { r: 0.02, rTop: 0.01, wob: 0.006, seed: 5, step: 0.3, tile: 1.4 })), M.sheet(), 0, 0, 1.58);
  // tripod beam balance (taraazu)
  const tx = 2.15, tz = 0.55, TH = 2.6, pole = M.wood("#8a6a46");
  for (let k = 0; k < 3; k++) {
    const a = (k / 3) * TAU + 0.4, fx = tx + Math.cos(a) * 0.8, fz = tz + Math.sin(a) * 0.8;
    const top = V(tx, TH, tz), foot = V(fx, 0, fz), dir = top.clone().sub(foot), len = dir.length();
    const m = new THREE.Matrix4().compose(foot.clone().add(top).multiplyScalar(0.5), new THREE.Quaternion().setFromUnitVectors(V(0, 1, 0), dir.normalize()), V(1, len, 1));
    f.b.add(cached("vsTri", () => new THREE.CylinderGeometry(0.035, 0.045, 1, 7)), pole, f.m.clone().multiply(m));
  }
  f.geo(cached("vsLash", () => new THREE.TorusGeometry(0.07, 0.025, 6, 10).rotateX(Math.PI / 2)), M.flat("#c8b080"), tx, TH - 0.12, tz);
  const tri = hangingBalance(0.55, 1.2, 0.28, true);
  const hook = f.w(tx, TH - 0.15, tz);
  tri.group.position.set(...hook); tri.group.rotation.y = f.yaw;
  return { official: f.w(-0.35, PH, -0.2), scribe: f.w(0.75, PH, -0.3), sheet: f.w(0, 0.02, 1.55), baskets, tripod: tri, tripodHook: hook, farmer: f.w(-0.2, 0, 2.55) };
};

// ======================================================================================================
// hitching post, charas well, bullock cart
// ======================================================================================================
/** horse trader's hitching post: a stout post with an iron ring and a halter rope, a wooden trough, fodder */
export const hitchingPost = (b: Batch, f: Frame, parent?: THREE.Object3D) => {
  heroProp("hitching_post", parent ?? new THREE.Group(), f.m.clone(), () => {
    f.geo(cached("vsHPost", () => logGeo(0.1, 1.5, 14, 0.12).rotateZ(Math.PI / 2)), M.wood("#6e4e30"), 0, 0, 0);
    f.geo(cached("vsHCap", () => blobGeo(0.1, 0.07, 15, 0.1, 10)), M.wood("#6e4e30"), 0, 1.5, 0);
    f.geo(cached("vsRing", () => new THREE.TorusGeometry(0.07, 0.014, 8, 16)), metal("iron"), 0, 1.15, 0.1);
    f.geo(cached("vsTrough", () => roundBox(1.5, 0.42, 0.45, { r: 0.05, rTop: 0.04, wob: 0.006, seed: 16, step: 0.4, tile: 1 })), M.wood("#7a5634"), 0.55, 0, 0.78);
    f.geo(cached("vsTroughW", () => roundBox(1.36, 0.02, 0.32, { r: 0.04, rTop: 0.01, step: 0.6 })), M.flat("#4a6a76"), 0.55, 0.36, 0.78);
  });
  b.add(ropeGeo([V(...f.w(0, 1.1, 0.12)), V(...f.w(0.25, 0.85, 0.35)), V(...f.w(0.55, 1.05, 0.45))], 0.015), M.flat("#c8b080"));
  fodder(f, -0.8, 0.95, 0.5, 0.45, 3);
};

export type WellOut = { center: V3; pulley: V3; bucket: V3; ramp0: V3; ramp1: V3; driver: V3 };
/** charas well: brick parapet (outer radius 1.25 m) with lime coping, water inside, a wooden fork frame with a roller
 *  and pulley, the leather bucket at the rim, a 10 m bullock ramp down along local +x, a channel to the fields (-z) */
export const charasWell = (b: Batch, f: Frame, parent?: THREE.Object3D): WellOut => {
  const brick = M.brick(), lime = M.lime(), wood = M.wood("#7a5634");
  heroProp("well", parent ?? new THREE.Group(), f.m.clone(), () => {
    f.geo(cached("vsWellOut", () => roundWall(1.25, 0.75, 5, 0.02, 0.04)), brick, 0, 0, 0);
    f.geo(cached("vsWellIn", () => roundWall(0.95, 0.75, 6, 0.01, 0).scale(-1, 1, 1)), brick, 0, 0, 0);
    f.geo(cached("vsWellTop", () => { const g = new THREE.TorusGeometry(1.12, 0.17, 10, 40).rotateX(Math.PI / 2).scale(1, 0.45, 1); return g; }), lime, 0, 0.76, 0);
    f.geo(cached("vsWater", () => new THREE.CircleGeometry(0.95, 28).rotateX(-Math.PI / 2)), M.flat("#2c4a56"), 0, 0.15, 0);
    for (const s of [-1, 1]) f.geo(cached("vsFork", () => logGeo(0.08, 2.4, 17, 0.1).rotateZ(Math.PI / 2)), wood, 1.03, 0, s * 0.62);
    f.geo(cached("vsRoller", () => logGeo(0.06, 1.5, 18, 0.05).translate(-0.75, 0, 0).rotateY(Math.PI / 2)), wood, 1.03, 2.28, 0);
    f.geo(cached("vsPulley", () => new THREE.CylinderGeometry(0.24, 0.24, 0.1, 22).rotateX(Math.PI / 2)), wood, 1.03, 2.28, 0);
  });
  f.geo(cached("vsCharsa", () => { const g = lathe([[0, 0], [0.2, 0.02], [0.32, 0.2], [0.34, 0.42], [0.3, 0.5], [0, 0.5]], 16); return g; }), M.hide(), 0.55, 0.78, 0);
  b.add(ropeGeo([V(...f.w(0.55, 1.28, 0)), V(...f.w(0.9, 2.2, 0)), V(...f.w(1.25, 2.3, 0)), V(...f.w(6, 0.9, 0)), V(...f.w(9.5, 0.2, 0))], 0.018), M.flat("#c8b080"));
  const rg = new THREE.BufferGeometry(), R0 = 1.4, R1 = 11.5, W = 1.3, Y0 = 0.35, Y1 = -0.9;
  rg.setAttribute("position", new THREE.Float32BufferAttribute([R0, Y0, W, R1, Y1, W, R1, Y1, -W, R0, Y0, W, R1, Y1, -W, R0, Y0, -W], 3));
  rg.setAttribute("uv", new THREE.Float32BufferAttribute([0, 0, 1.3, 0, 1.3, 0.3, 0, 0, 1.3, 0.3, 0, 0.3], 2));
  rg.computeVertexNormals(); f.geo(rg, M.lane());
  for (const s of [-1, 1]) rb(f, M.mud(PAL.mud3), R1 - R0, 0.42 - Y1, 0.32, (R0 + R1) / 2, Y1, s * W, { r: 0.1, rTop: 0.12, wob: 0.02, seed: 19 + s, step: 0.6 });
  rb(f, M.mud(PAL.mud3), 0.42, 0.2, 7.8, 0, 0, -5.1, { r: 0.08, rTop: 0.08, wob: 0.01, seed: 22, step: 0.8 });
  f.geo(cached("vsChan", () => roundBox(0.24, 0.02, 7.7, { r: 0.05, rTop: 0.01, step: 1 })), M.flat("#4a7280"), 0, 0.17, -5.1);
  return { center: f.w(0, 0, 0), pulley: f.w(1.03, 2.28, 0), bucket: f.w(0.55, 1.0, 0), ramp0: f.w(R0 + 1.5, Y0 - 0.2, 0), ramp1: f.w(R1 - 1, Y1 + 0.1, 0), driver: f.w(R1 - 0.2, Y1, 0.7) };
};

/** bullock cart: two 12-spoke wheels (1.3 m), plank bed with side rails, draw pole and yoke (local +z), hemp sacks */
export const bullockCart = (b: Batch, f: Frame, load = true, parent?: THREE.Object3D) => {
  const light = M.wood("#a8774a"), dark = M.wood("#6e4a2e"), WR = 0.65, AX = WR;
  heroProp("cart", parent ?? new THREE.Group(), f.m.clone(), () => {
    f.geo(cached("vsCartBed", () => roundBox(1.5, 0.09, 3.0, { r: 0.03, rTop: 0.02, step: 0.5, tile: 1, bottom: true })), light, 0, AX + 0.12, 0);
    for (const s of [-1, 1]) {
      f.geo(cached("vsCartRail", () => logGeo(0.04, 3.0, 24, 0.05).translate(-1.5, 0, 0).rotateY(Math.PI / 2)), dark, s * 0.75, AX + 0.58, 0);
      for (let z = -1.3; z <= 1.31; z += 0.65) f.geo(cached("vsCartStake", () => logGeo(0.03, 0.42, 25, 0.08).rotateZ(Math.PI / 2)), dark, s * 0.75, AX + 0.18, z);
    }
    f.geo(cached("vsCartSill", () => roundBox(1.2, 0.12, 3.2, { r: 0.03, rTop: 0.03, step: 0.6, tile: 1, bottom: true })), dark, 0, AX - 0.02, 0);
    const rim = cached("vsRim", () => new THREE.TorusGeometry(WR, 0.065, 10, 36).rotateY(Math.PI / 2)), hub = cached("vsHub", () => blobGeo(0.13, 0.16, 26, 0.04, 14).rotateZ(Math.PI / 2));
    f.geo(cached("vsAxle", () => logGeo(0.05, 2.1, 27, 0.03).translate(-1.05, 0, 0)), dark, 0, AX, 0);
    for (const s of [-1, 1]) {
      f.geo(rim, dark, s * 0.98, AX, 0); f.geo(hub, dark, s * 0.98, AX, 0, 0, s, 1, 1);
      for (let k = 0; k < 6; k++) b.add(cached("vsSpoke", () => logGeo(0.022, WR * 2, 28, 0.05).translate(-WR, 0, 0).rotateZ(Math.PI / 2)), dark, f.m.clone().multiply(new THREE.Matrix4().makeTranslation(s * 0.98, AX, 0)).multiply(new THREE.Matrix4().makeRotationX((k / 6) * Math.PI)));
    }
    f.geo(cached("vsPoleC", () => logGeo(0.06, 2.7, 29, 0.05).rotateY(-Math.PI / 2).applyMatrix4(new THREE.Matrix4().makeRotationX(0.2))), dark, 0, AX - 0.12, 1.3);
    f.geo(cached("vsYoke", () => logGeo(0.06, 1.9, 30, 0.06).translate(-0.95, 0, 0)), dark, 0, 0.98, 3.8);
  });
  if (load) {
    const sackG = cached("vsSack2", () => blobGeo(1, 1, 31, 0.1, 14).scale(0.33, 0.5, 0.44).translate(0, -0.08, 0));
    ([[-0.35, -1.0], [0.35, -1.0], [-0.35, -0.2], [0.35, -0.2], [0, -0.6], [-0.3, 0.6], [0.3, 0.6]] as [number, number][]).forEach(([x, z], i) => f.geo(sackG, hempMat(), x, AX + 0.2 + (i === 4 ? 0.24 : 0), z, i));
  }
};

/** a loose cart wheel leaning against a wall (foreground dressing) */
export const looseWheel = (f: Frame, x: number, z: number, yaw = 0, lean = 0.25) => {
  const dark = M.wood("#6e4a2e"), WR = 0.62;
  const m = f.m.clone().multiply(new THREE.Matrix4().compose(V(x, WR * Math.cos(lean) + 0.02, z), new THREE.Quaternion().setFromEuler(new THREE.Euler(lean, yaw, 0, "YXZ")), V(1, 1, 1)));
  f.b.add(cached("vsLWRim", () => new THREE.TorusGeometry(WR, 0.06, 10, 36)), dark, m);
  f.b.add(cached("vsLWHub", () => blobGeo(0.12, 0.14, 33, 0.04, 12).rotateX(Math.PI / 2)), dark, m);
  for (let k = 0; k < 6; k++) f.b.add(cached("vsLWSpoke", () => logGeo(0.02, WR * 2, 34, 0.05).translate(-WR, 0, 0)), dark, m.clone().multiply(new THREE.Matrix4().makeRotationZ((k / 6) * Math.PI)));
};

// ======================================================================================================
// the far city: Delhi's walls and the 4-storey Qutb Minar (red sandstone, four storeys with balconies, as in 1330)
// ======================================================================================================
/** fluted shaft: radius r0 -> r1 over height h, `n` flutes; kind: "round" (convex lobes), "star" (angular), "mix" */
const flutedShaft = (r0: number, r1: number, h: number, n: number, kind: "round" | "star" | "mix", rows = 4) => {
  const seg = n * 6, pos: number[] = [], uv: number[] = [], idx: number[] = [];
  const prof = (a: number) => {
    const u = ((a / TAU) * n) % 1, k = Math.floor((a / TAU) * n);
    const lobe = kind === "star" || (kind === "mix" && k % 2) ? 1 - Math.abs(u - 0.5) * 2 : Math.sin(u * Math.PI);
    return 1 + 0.08 * lobe;
  };
  for (let j = 0; j <= rows; j++) {
    const t = j / rows, y = t * h, R = r0 + (r1 - r0) * t;
    for (let i = 0; i <= seg; i++) { const a = (i / seg) * TAU, rr = R * prof(a); pos.push(Math.cos(a) * rr, y, Math.sin(a) * rr); uv.push((i / seg) * 4, (t * h) / 8); }
  }
  for (let j = 0; j < rows; j++) for (let i = 0; i < seg; i++) { const a = j * (seg + 1) + i, c = a + seg + 1; idx.push(a, c, a + 1, a + 1, c, c + 1); }
  const g = new THREE.BufferGeometry();
  g.setAttribute("position", new THREE.Float32BufferAttribute(pos, 3)); g.setAttribute("uv", new THREE.Float32BufferAttribute(uv, 2)); g.setIndex(idx);
  g.computeVertexNormals();
  return g;
};
/** red sandstone with pale bands (the inscription bands as plain pale stripes: no script) */
const qutbTex = () => ctex("vsQutb", 512, 512, (g, r) => {
  g.fillStyle = "#c06644"; g.fillRect(0, 0, 512, 512);
  for (let i = 0; i < 20; i++) blotch(g, r() * 512, r() * 512, U(r, 30, 90), 1, r() < 0.5 ? "236,160,120" : "140,64,44", 0.12);
  for (const y of [100, 330]) { g.fillStyle = "#e0ab86"; g.fillRect(0, y, 512, 30); g.fillStyle = "rgba(120,56,34,0.3)"; g.fillRect(0, y + 9, 512, 3); g.fillRect(0, y + 18, 512, 3); }
});
/** the Qutb Minar at (x, z), height ~h: four storeys (round-and-angular flutes, round, angular, round), a corbelled
 *  balcony on top of each, a small pavilion with a low cap (no onion dome). Returns the top point. */
export const qutbMinar = (b: Batch, x: number, z: number, h = 76) => {
  const stone = lam("vsQutbM", () => ({ map: qutbTex() })), pale = M.flat("#e2ad88");
  const S = [0.4, 0.22, 0.17, 0.21], R = [0.098, 0.074, 0.06, 0.05, 0.036];
  const kinds: ("mix" | "round" | "star")[] = ["mix", "round", "star", "round"];
  let y = 0;
  for (let i = 0; i < 4; i++) {
    const sh = S[i] * h, r0 = R[i] * h, r1 = R[i + 1] * h * 1.08;
    b.add(flutedShaft(r0, r1, sh, i === 0 ? 24 : i === 3 ? 12 : 20, kinds[i]), stone, new THREE.Matrix4().makeTranslation(x, y, z));
    y += sh;
    b.add(new THREE.CylinderGeometry(r1 * 1.34, r1 * 1.04, h * 0.018, 24), pale, new THREE.Matrix4().makeTranslation(x, y - h * 0.009, z));
    if (i < 3) b.add(new THREE.CylinderGeometry(r1 * 1.34, r1 * 1.34, h * 0.012, 24, 1, true), stone, new THREE.Matrix4().makeTranslation(x, y + h * 0.006, z));
  }
  const rt = R[4] * h;
  b.add(new THREE.CylinderGeometry(rt * 0.9, rt * 0.9, h * 0.035, 12), pale, new THREE.Matrix4().makeTranslation(x, y + h * 0.0175, z));
  b.add(new THREE.SphereGeometry(rt * 0.95, 12, 6, 0, TAU, 0, Math.PI / 2), stone, new THREE.Matrix4().makeTranslation(x, y + h * 0.035, z));
  return V(x, y + h * 0.06, z);
};
/** city walls along x from x0 to x1 at z (facing +z), height h: rubble stone below, brick above, rounded merlons,
 *  round bastions every `step` m, a gate; far flat-roofed buildings and a few low domes behind */
export const delhiWalls = (b: Batch, x0: number, x1: number, z: number, h: number, step = 46) => {
  const stone = lam("vsDStone", () => ({ color: "#ab9c86" })), brickC = lam("vsDBrick", () => ({ color: "#b47458" })), mer = lam("vsDMer", () => ({ color: "#c48a6a" }));
  const lo = h * 0.62;
  b.add(new THREE.BoxGeometry(x1 - x0, lo, 5).translate(0, lo / 2, 0), stone, new THREE.Matrix4().makeTranslation((x0 + x1) / 2, 0, z));
  b.add(new THREE.BoxGeometry(x1 - x0, h - lo, 4).translate(0, lo + (h - lo) / 2, 0), brickC, new THREE.Matrix4().makeTranslation((x0 + x1) / 2, 0, z - 0.4));
  const merG = cached("vsDMerG", () => new THREE.CylinderGeometry(0.9, 0.9, 1.4, 10, 1, false, 0, Math.PI).rotateZ(Math.PI / 2).rotateY(Math.PI / 2));
  for (let x = x0 + 2; x < x1; x += 3.2) b.add(merG, mer, new THREE.Matrix4().makeTranslation(x, h, z + 1.3));
  const tower = cached("vsDTower", () => new THREE.CylinderGeometry(6.2, 7.6, 1, 20).translate(0, 0.5, 0));
  for (let x = x0; x <= x1; x += step) {
    b.add(tower, stone, new THREE.Matrix4().compose(V(x, 0, z + 2.5), new THREE.Quaternion(), V(1, lo + 2, 1)));
    b.add(tower, brickC, new THREE.Matrix4().compose(V(x, lo + 2, z + 2.5), new THREE.Quaternion(), V(0.82, h - lo + 1.5, 0.82)));
  }
  const gx = (x0 + x1) / 2 + 20;
  b.add(new THREE.BoxGeometry(22, h * 1.5, 9).translate(0, h * 0.75, 0), stone, new THREE.Matrix4().makeTranslation(gx, 0, z + 2));
  b.add(new THREE.BoxGeometry(8, h * 0.9, 1).translate(0, h * 0.45, 0), M.flat("#4a3a40"), new THREE.Matrix4().makeTranslation(gx, 0, z + 6.6));
  const r = rng(808);
  for (let i = 0; i < 26; i++) {
    const bx = U(r, x0 + 30, x1 - 30), bz = z - U(r, 20, 160), bw = U(r, 10, 28), bh = U(r, h * 0.9, h * 1.6);
    b.add(new THREE.BoxGeometry(bw, bh, U(r, 10, 24)).translate(0, bh / 2, 0), lam("vsFarB" + (i % 3), () => ({ color: ["#cbb69c", "#c0a68c", "#d6c4a8"][i % 3] })), new THREE.Matrix4().makeTranslation(bx, 0, bz));
    if (i % 5 === 0) b.add(new THREE.SphereGeometry(bw * 0.38, 16, 8, 0, TAU, 0, Math.PI / 2), M.flat("#e6decd"), new THREE.Matrix4().makeTranslation(bx, bh, bz));
  }
};
