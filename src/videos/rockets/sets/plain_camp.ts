// POLLILUR CAMPS AND THE SQUARE (owner SETS-PLAIN): the hero props of the plain, modelled (bevelled boxes, lathed
// barrels and hubs, extruded gun cheeks, sagging canvas) and painted, every material through lam() (LOOK v2).
//   British (1780, VISUAL_REFS §3b, Hunter is_01, the Pollilur painting pm_01a / pm_01e):
//     ridge tents and bell tents of off-white canvas (seams, a bound edge, scalloped valance, guy ropes on NOINK),
//     6-pounder FIELD GUNS on bright blue carriages (iron barrels, spoked wheels with iron tyres), the two blue
//     TUMBRILS (2.0 x 1.0 x 0.9 m box, curved hinged lid, wheels 1.35 m; each its own Group so the set can blow it),
//     PYRAMIDS of black round-shot (instanced), Baillie's GREEN PALANQUIN (#2F8A64, cream roof, a tall open door for
//     his seated card), the 1707 Union colours (St George + St Andrew, NO St Patrick), the officers' tea table, camp
//     chairs, the cook-fire tripod, piled arms, drums, casks, blue signal flares.
//   Mysore (1780, pm_01b / pm_08b): Hyder's white shamiana with a red-and-indigo border and qanat screens, round DISC
//     STANDARDS (concentric rings only: no script, no crescents), stacks of rocket staffs with pennants (saffron with a
//     red border, or plain red), bullock carts loaded with bundled rockets, leather-and-wood powder kegs, grain sacks,
//     three-stone hearths with clay pots.
import * as THREE from "three";
import { Batch, lam, roundBox, latheProfile, bevelExtrude } from "../build";
import { ctex, rng } from "../paint";
import { NOINK } from "../ink";
import { TAU, U, V, TRS, cached, pick, mixHex } from "./plain_kit";
import type { R } from "./plain_kit";

// =====================================================================================================================
// materials
// =====================================================================================================================
const canvasTex = (key: string, base: string, edge: string) => ctex("plCanvas_" + key, 512, 512, (g, r) => {
  const S = 512;
  g.fillStyle = base; g.fillRect(0, 0, S, S);
  for (let i = 0; i < 30; i++) { const x = r() * S, y = r() * S, rad = U(r, 40, 120); const gr = g.createRadialGradient(x, y, 0, x, y, rad); gr.addColorStop(0, r() < 0.5 ? "rgba(255,252,240,0.18)" : "rgba(150,130,100,0.10)"); gr.addColorStop(1, "rgba(0,0,0,0)"); g.fillStyle = gr; g.fillRect(x - rad, y - rad, rad * 2, rad * 2); }
  for (let x = 0; x < S; x += 64) { g.fillStyle = "rgba(120,104,80,0.28)"; g.fillRect(x, 0, 2, S); g.fillStyle = "rgba(255,252,240,0.3)"; g.fillRect(x + 2, 0, 2, S); }   // panel seams
  for (let i = 0; i < 500; i++) { g.fillStyle = "rgba(110,96,72,0.07)"; g.fillRect(r() * S, r() * S, U(r, 1, 3), U(r, 6, 20)); }   // weave
  const gr = g.createLinearGradient(0, S * 0.8, 0, S); gr.addColorStop(0, "rgba(150,110,80,0)"); gr.addColorStop(1, "rgba(150,100,70,0.35)"); g.fillStyle = gr; g.fillRect(0, S * 0.8, S, S * 0.2); // mud at the foot
  g.fillStyle = edge; g.fillRect(0, 0, S, 10);
  for (let i = 0; i < 3; i++) { g.fillStyle = "rgba(196,180,150,0.45)"; const x = r() * S, y = U(r, 60, 380); g.fillRect(x, y, U(r, 30, 70), U(r, 24, 50)); g.strokeStyle = "rgba(120,104,80,0.35)"; g.lineWidth = 1.5; g.strokeRect(x, y, 50, 36); } // patches
});
const valanceTex = (key: string, base: string, edge: string) => ctex("plValance_" + key, 512, 64, (g) => {
  g.clearRect(0, 0, 512, 64);
  g.fillStyle = base; g.fillRect(0, 0, 512, 30);
  for (let x = 0; x < 512; x += 32) { g.beginPath(); g.arc(x + 16, 30, 16, 0, Math.PI); g.fill(); }
  g.strokeStyle = edge; g.lineWidth = 6; g.beginPath(); for (let x = 0; x < 512; x += 32) { g.moveTo(x, 30); g.arc(x + 16, 30, 16, Math.PI, 0, true); } g.stroke();
  g.fillStyle = edge; g.fillRect(0, 0, 512, 6);
});
const woodTex = (key: string, base: string) => ctex("plWood_" + key, 256, 256, (g, r) => {
  g.fillStyle = base; g.fillRect(0, 0, 256, 256);
  for (let i = 0; i < 46; i++) { const y = r() * 256; g.strokeStyle = r() < 0.5 ? "rgba(40,24,14,0.2)" : "rgba(255,230,190,0.12)"; g.lineWidth = U(r, 1, 3); g.beginPath(); g.moveTo(0, y); for (let x = 0; x <= 256; x += 32) g.lineTo(x, y + Math.sin(x * 0.05 + i) * 3); g.stroke(); }
});
/** ordnance blue paint with wear on the edges (wood grain showing) */
const paintTex = (key: string, base: string) => ctex("plPaint_" + key, 256, 256, (g, r) => {
  g.fillStyle = base; g.fillRect(0, 0, 256, 256);
  for (let i = 0; i < 40; i++) { const y = r() * 256; g.strokeStyle = "rgba(20,30,50,0.10)"; g.lineWidth = U(r, 2, 4); g.beginPath(); g.moveTo(0, y); g.lineTo(256, y + U(r, -3, 3)); g.stroke(); }
  for (let i = 0; i < 18; i++) { g.fillStyle = "rgba(150,120,90,0.25)"; g.fillRect(r() * 256, r() * 256, U(r, 4, 18), U(r, 2, 5)); }
  for (let i = 0; i < 300; i++) { g.fillStyle = r() < 0.5 ? "rgba(255,255,255,0.05)" : "rgba(0,0,30,0.06)"; g.fillRect(r() * 256, r() * 256, 3, 3); }
});
/** painted planks (ordnance blue): 4 boards per tile with dark seams, nail heads, worn edges showing the wood */
const plankPaintTex = (key: string, base: string) => ctex("plPlankPaint_" + key, 256, 256, (g, r) => {
  g.fillStyle = base; g.fillRect(0, 0, 256, 256);
  for (let k = 0; k < 4; k++) {
    const y = k * 64;
    const gr = g.createLinearGradient(0, y, 0, y + 64); gr.addColorStop(0, "rgba(255,255,255,0.07)"); gr.addColorStop(0.5, "rgba(0,0,0,0)"); gr.addColorStop(1, "rgba(0,0,20,0.12)");
    g.fillStyle = gr; g.fillRect(0, y, 256, 64);
    g.fillStyle = "rgba(14,22,40,0.55)"; g.fillRect(0, y, 256, 3);
    for (let i = 0; i < 6; i++) { g.fillStyle = "rgba(150,118,84,0.35)"; g.fillRect(r() * 256, y + 3 + r() * 6, U(r, 6, 26), U(r, 1.5, 3)); }
    for (const x of [18, 238]) { g.fillStyle = "rgba(30,30,34,0.8)"; g.beginPath(); g.arc(x, y + 32, 3, 0, TAU); g.fill(); }
  }
  for (let i = 0; i < 260; i++) { g.fillStyle = r() < 0.5 ? "rgba(255,255,255,0.05)" : "rgba(0,0,30,0.07)"; g.fillRect(r() * 256, r() * 256, 3, 2); }
});
export const PM = {
  canvas: () => lam("plCanvasM", () => ({ map: canvasTex("brit", "#ece4d0", "#9a5a3a"), side: THREE.DoubleSide }), { rough: 0.95, sheen: 0.25, wrap: 0.12 }),
  canvasW: () => lam("plCanvasWM", () => ({ map: canvasTex("white", "#f1ece0", "#3a4a78"), side: THREE.DoubleSide }), { rough: 0.95, sheen: 0.25, wrap: 0.12 }),
  valance: () => lam("plValanceM", () => ({ map: valanceTex("brit", "#e8dfca", "#9a5a3a"), alphaTest: 0.5, side: THREE.DoubleSide }), { rough: 0.95 }),
  valanceM: () => lam("plValanceMy", () => ({ map: valanceTex("mys", "#b8322b", "#2c3e74"), alphaTest: 0.5, side: THREE.DoubleSide }), { rough: 0.95, sheen: 0.3 }),
  dark: () => lam("plDarkIn", () => ({ color: "#3a2e26" }), { rough: 1, env: 0.3 }),
  pole: () => lam("plPoleM", () => ({ map: woodTex("pole", "#8a6a48") }), { rough: 0.8 }),
  wood: () => lam("plWoodM", () => ({ map: woodTex("w", "#7a5636") }), { rough: 0.8 }),
  blue: () => lam("plOrdBlue", () => ({ map: paintTex("carriage", "#4a7fb4") }), { rough: 0.55, spec: 0.04 }),
  blueBox: () => lam("plOrdBlueBox", () => ({ map: plankPaintTex("tumbril", "#3a69a0") }), { rough: 0.5, spec: 0.045 }),
  blueWheel: () => lam("plOrdBlueWh", () => ({ map: paintTex("wheel", "#3a6494") }), { rough: 0.6, spec: 0.04 }),
  iron: () => lam("plIron", () => ({ color: "#2e2e30" }), { metal: 1, rough: 0.48 }),
  ironDull: () => lam("plIronDull", () => ({ color: "#3a3836" }), { metal: 0.6, rough: 0.6 }),
  brass: () => lam("plBrass", () => ({ color: "#c9a043" }), { metal: 1, rough: 0.32 }),
  gilt: () => lam("plGilt", () => ({ color: "#d4a84a" }), { metal: 1, rough: 0.3 }),
  green: () => lam("plPalGreen", () => ({ color: "#2f8a64" }), { rough: 0.42, spec: 0.05 }),
  cream: () => lam("plPalCream", () => ({ color: "#ede7d8" }), { rough: 0.6, spec: 0.04 }),
  cloth: (c: string) => lam("plCloth" + c, () => ({ color: c, side: THREE.DoubleSide }), { rough: 0.95, sheen: 0.4, wrap: 0.15 }),
  china: () => lam("plChina", () => ({ color: "#f4f1ea" }), { rough: 0.2, spec: 0.06 }),
  leather: () => lam("plLeather", () => ({ color: "#5a3a26" }), { rough: 0.55, spec: 0.04 }),
  bamboo: () => lam("plBamboo", () => ({ map: bambooTex() }), { rough: 0.6, spec: 0.04 }),
  clay: () => lam("plClay", () => ({ color: "#b2603e" }), { rough: 0.85 }),
  stone: () => lam("plHearthStone", () => ({ color: "#7a7068" }), { rough: 0.95 }),
  sack: () => lam("plSack", () => ({ map: sackTex() }), { rough: 0.95, sheen: 0.2 }),
  rope: () => lam("plRope", () => ({ color: "#b49a6a" }), { rough: 0.95 }),
  soot: () => lam("plSoot", () => ({ color: "#2a2422" }), { rough: 1 }),
};
const bambooTex = () => ctex("plBambooT", 64, 512, (g, r) => {
  const gr = g.createLinearGradient(0, 0, 64, 0); gr.addColorStop(0, "#a88a50"); gr.addColorStop(0.5, "#d0b678"); gr.addColorStop(1, "#9a7c46");
  g.fillStyle = gr; g.fillRect(0, 0, 64, 512);
  for (let y = 0; y < 512; y += 64) { g.fillStyle = "#7a5e32"; g.fillRect(0, y, 64, 5); g.fillStyle = "rgba(255,240,200,0.4)"; g.fillRect(0, y + 5, 64, 2); }
  void r;
});
const sackTex = () => ctex("plSackT", 256, 256, (g, r) => {
  g.fillStyle = "#c9b48a"; g.fillRect(0, 0, 256, 256);
  for (let i = 0; i < 64; i++) { g.fillStyle = "rgba(120,100,70,0.18)"; g.fillRect(0, i * 4, 256, 1.5); g.fillRect(i * 4, 0, 1.5, 256); }
  for (let i = 0; i < 20; i++) { g.fillStyle = "rgba(110,90,60,0.12)"; g.beginPath(); g.arc(r() * 256, r() * 256, U(r, 10, 40), 0, TAU); g.fill(); }
});

// =====================================================================================================================
// small geometry helpers
// =====================================================================================================================
/** a cloth panel through 4 corners (a00, a10, a11, a01; CCW seen from the front) with a sag toward -normal (m) */
export const clothPanel = (a00: THREE.Vector3, a10: THREE.Vector3, a11: THREE.Vector3, a01: THREE.Vector3, nu: number, nv: number, sag: number, uLen = 1, vLen = 1) => {
  const pos: number[] = [], uv: number[] = [], idx: number[] = [];
  const n = new THREE.Vector3().subVectors(a10, a00).cross(new THREE.Vector3().subVectors(a01, a00)).normalize();
  for (let j = 0; j <= nv; j++) for (let i = 0; i <= nu; i++) {
    const u = i / nu, v = j / nv;
    const p = a00.clone().multiplyScalar((1 - u) * (1 - v)).addScaledVector(a10, u * (1 - v)).addScaledVector(a11, u * v).addScaledVector(a01, (1 - u) * v);
    p.addScaledVector(n, -sag * Math.sin(u * Math.PI) * Math.sin(v * Math.PI));
    pos.push(p.x, p.y, p.z); uv.push(u * uLen, v * vLen);
  }
  for (let j = 0; j < nv; j++) for (let i = 0; i < nu; i++) { const a = j * (nu + 1) + i, b = a + 1, c = a + nu + 1, d = c + 1; idx.push(a, b, d, a, d, c); }
  const g = new THREE.BufferGeometry();
  g.setAttribute("position", new THREE.Float32BufferAttribute(pos, 3)); g.setAttribute("uv", new THREE.Float32BufferAttribute(uv, 2)); g.setIndex(idx);
  g.computeVertexNormals();
  return g;
};
const cyl = (r0: number, r1: number, h: number, seg = 10) => new THREE.CylinderGeometry(r1, r0, h, seg).translate(0, h / 2, 0);
/** a spoked wheel in the XY plane... returns [wood (hub + spokes + felloe), iron (tyre + hub band)] around the
 *  origin, axis along local x */
export const wheelGeo = (R0: number, spokes: number, felloe = 0.08) => {
  const key = `plWheel${R0}_${spokes}`;
  const wood = cached(key + "w", () => {
    const parts: THREE.BufferGeometry[] = [];
    const ring = new THREE.TorusGeometry(R0 - felloe * 0.6, felloe * 0.62, 6, 36).rotateY(Math.PI / 2);
    ring.scale(0.75, 1, 1);
    parts.push(ring);
    const hub = latheProfile([[0.06, -0.16], [0.12, -0.14], [0.14, -0.06], [0.15, 0], [0.14, 0.06], [0.12, 0.14], [0.06, 0.16]], 14).rotateZ(Math.PI / 2);
    parts.push(hub);
    for (let k = 0; k < spokes; k++) {
      const a = (k / spokes) * TAU, s = new THREE.CylinderGeometry(0.022, 0.032, R0 - felloe - 0.1, 6).translate(0, (R0 - felloe - 0.1) / 2 + 0.1, 0);
      s.rotateX(a); parts.push(s);
    }
    return mergeAll(parts);
  });
  const iron = cached(key + "i", () => mergeAll([new THREE.TorusGeometry(R0 - 0.012, 0.022, 5, 40).rotateY(Math.PI / 2), new THREE.CylinderGeometry(0.07, 0.07, 0.36, 10).rotateZ(Math.PI / 2)]));
  return { wood, iron };
};
export const mergeAll = (gs: THREE.BufferGeometry[]) => {
  const pos: number[] = [], nor: number[] = [], uv: number[] = [];
  for (const g0 of gs) {
    const g = g0.index ? g0.toNonIndexed() : g0;
    if (!g.attributes.normal) g.computeVertexNormals();
    pos.push(...(g.attributes.position.array as Float32Array)); nor.push(...(g.attributes.normal.array as Float32Array));
    if (g.attributes.uv) uv.push(...(g.attributes.uv.array as Float32Array)); else for (let i = 0; i < g.attributes.position.count; i++) uv.push(0, 0);
  }
  const g = new THREE.BufferGeometry();
  g.setAttribute("position", new THREE.Float32BufferAttribute(pos, 3)); g.setAttribute("normal", new THREE.Float32BufferAttribute(nor, 3)); g.setAttribute("uv", new THREE.Float32BufferAttribute(uv, 2));
  return g;
};
/** guy ropes as thin NOINK lines (collected per set, built once) */
export class Ropes {
  private pts: number[] = [];
  add(a: THREE.Vector3, b: THREE.Vector3, sag = 0.06) {
    const n = 6;
    for (let i = 0; i < n; i++) {
      const t0 = i / n, t1 = (i + 1) / n, p0 = a.clone().lerp(b, t0), p1 = a.clone().lerp(b, t1);
      p0.y -= sag * Math.sin(t0 * Math.PI); p1.y -= sag * Math.sin(t1 * Math.PI);
      this.pts.push(p0.x, p0.y, p0.z, p1.x, p1.y, p1.z);
    }
  }
  build(parent: THREE.Object3D, col = "#8a7a62") {
    if (!this.pts.length) return;
    const g = new THREE.BufferGeometry(); g.setAttribute("position", new THREE.Float32BufferAttribute(this.pts, 3));
    const l = new THREE.LineSegments(g, new THREE.LineBasicMaterial({ color: col, transparent: true, opacity: 0.7 }));
    l.layers.set(NOINK); l.frustumCulled = false;
    parent.add(l);
  }
}

// =====================================================================================================================
// BRITISH CAMP
// =====================================================================================================================
/** a ridge tent at (x, y, z) facing yaw (door at local +z): L along the ridge (local x), W wide, wall wh, ridge rh */
export const ridgeTent = (b: Batch, ropes0: Ropes, x: number, y: number, z: number, yaw: number, o: { L?: number; W?: number; wh?: number; rh?: number; door?: boolean; white?: boolean; seed?: number; noRopes?: boolean } = {}) => {
  const ropes = o.noRopes ? new Ropes() : ropes0;
  const L = o.L ?? 4.2, W = o.W ?? 3.0, wh = o.wh ?? 1.2, rh = o.rh ?? 2.7, F = TRS(x, y, z, yaw), seed = o.seed ?? 1, r: R = rng(seed);
  const cv = o.white ? PM.canvasW() : PM.canvas(), add = (g: THREE.BufferGeometry, m: THREE.Material, mm = new THREE.Matrix4()) => b.add(g, m, F.clone().multiply(mm));
  const ov = 0.32, ey = wh + 0.06;   // eave overhang, eave height
  // roof: two sagging panels from the ridge to the eaves (local z = across)
  for (const sz of [-1, 1]) {
    const a00 = V(-L / 2 - 0.1, rh, 0), a10 = V(L / 2 + 0.1, rh, 0), a11 = V(L / 2 + 0.1, ey - ov * 0.35, sz * (W / 2 + ov)), a01 = V(-L / 2 - 0.1, ey - ov * 0.35, sz * (W / 2 + ov));
    add(sz > 0 ? clothPanel(a00, a01, a11, a10, 8, 5, 0.07, 1, 1) : clothPanel(a00, a10, a11, a01, 8, 5, 0.07, 1, 1), cv);
    // scalloped valance along the eave
    const va = V(-L / 2 - 0.1, ey - ov * 0.35, sz * (W / 2 + ov)), vb = V(L / 2 + 0.1, ey - ov * 0.35, sz * (W / 2 + ov));
    add(clothPanel(va.clone().add(V(0, -0.24, 0)), vb.clone().add(V(0, -0.24, 0)), vb, va, 8, 1, 0, L / 1.6, 1), PM.valance());
    // side wall (sags inward a touch, flares at the foot)
    add(clothPanel(V(-L / 2, 0, sz * (W / 2 + 0.06)), V(L / 2, 0, sz * (W / 2 + 0.06)), V(L / 2, wh, sz * W / 2), V(-L / 2, wh, sz * W / 2), 6, 3, sz * 0.05, 2, 1), cv);
  }
  // end walls (pentagons); the front one has the door open with the flaps tied back
  for (const sx of [-1, 1]) {
    const xe = sx * L / 2, door = (o.door ?? true) && sx > 0;
    const shape = new THREE.Shape(); shape.moveTo(-W / 2, 0); shape.lineTo(W / 2, 0); shape.lineTo(W / 2, wh); shape.lineTo(0, rh); shape.lineTo(-W / 2, wh); shape.closePath();
    if (door) { const hole = new THREE.Path(); hole.moveTo(-0.5, 0.02); hole.lineTo(0.5, 0.02); hole.lineTo(0.12, rh * 0.86); hole.lineTo(-0.12, rh * 0.86); hole.closePath(); shape.holes.push(hole); }
    const eg = new THREE.ShapeGeometry(shape, 4);
    const uv = eg.attributes.uv as THREE.BufferAttribute, p = eg.attributes.position as THREE.BufferAttribute;
    for (let i = 0; i < uv.count; i++) uv.setXY(i, p.getX(i) / 3 + 0.5, p.getY(i) / 3);
    add(eg, cv, new THREE.Matrix4().makeTranslation(xe, 0, 0).multiply(new THREE.Matrix4().makeRotationY(sx > 0 ? Math.PI / 2 : -Math.PI / 2)));
    if (door) {
      // the dark inside, two flaps rolled back and tied
      add(new THREE.ShapeGeometry((() => { const s = new THREE.Shape(); s.moveTo(-0.5, 0.02); s.lineTo(0.5, 0.02); s.lineTo(0.12, rh * 0.86); s.lineTo(-0.12, rh * 0.86); s.closePath(); return s; })()), PM.dark(),
        new THREE.Matrix4().makeTranslation(xe - 0.4, 0, 0).multiply(new THREE.Matrix4().makeRotationY(Math.PI / 2)));
      for (const sd of [-1, 1]) add(cached("plTentFlap", () => latheProfile([[0.06, 0], [0.13, 0.3], [0.1, 1.2], [0.06, 1.9], [0.02, 2.1]], 8)), cv,
        new THREE.Matrix4().makeTranslation(xe + 0.03, 0, sd * 0.62).multiply(new THREE.Matrix4().makeRotationZ(sd * 0.04)).multiply(new THREE.Matrix4().makeScale(1, rh * 0.42, 1)));
    }
    // upright pole with a knob above the ridge, and the guy ropes at the ends
    add(cyl(0.04, 0.035, rh + 0.25, 8), PM.pole(), new THREE.Matrix4().makeTranslation(xe + sx * 0.03, 0, 0));
    add(cached("plKnob", () => new THREE.SphereGeometry(0.07, 8, 6)), PM.pole(), new THREE.Matrix4().makeTranslation(xe + sx * 0.03, rh + 0.28, 0));
    const pa = V(xe + sx * 0.03, rh + 0.15, 0).applyMatrix4(F), pb = V(xe + sx * (2.0 + U(r, 0, 0.3)), 0, 0).applyMatrix4(F);
    ropes.add(pa, pb, 0.04);
  }
  // guy ropes from the eaves to pegs
  for (const sz of [-1, 1]) for (const fx of [-0.42, 0, 0.42]) {
    const a = V(fx * L, ey - 0.12, sz * (W / 2 + ov)).applyMatrix4(F), p = V(fx * L, 0, sz * (W / 2 + ov + 1.4 + U(r, 0, 0.3))).applyMatrix4(F);
    ropes.add(a, p, 0.03);
    b.add(cached("plPeg", () => cyl(0.025, 0.02, 0.22, 5)), PM.wood(), new THREE.Matrix4().makeTranslation(p.x, p.y - 0.02, p.z));
  }
};
/** a bell tent (round, a cone roof on a short wall, a door flap) */
export const bellTent = (b: Batch, ropes: Ropes, x: number, y: number, z: number, yaw: number, rr = 2.0, seed = 1) => {
  const F = TRS(x, y, z, yaw), add = (g: THREE.BufferGeometry, m: THREE.Material, mm = new THREE.Matrix4()) => b.add(g, m, F.clone().multiply(mm)), r: R = rng(seed);
  const cv = PM.canvas();
  add(cached("plBellWall" + rr, () => { const g = new THREE.CylinderGeometry(rr, rr * 1.04, 0.6, 28, 2, true).translate(0, 0.3, 0); scaleUV(g, 2 * Math.PI * rr / 2, 0.3); return g; }), cv);
  add(cached("plBellRoof" + rr, () => { const g = latheProfile([[rr + 0.18, 0.55], [rr * 0.7, 1.4], [rr * 0.35, 2.2], [0.08, 2.75], [0.0, 2.8]], 28, 1.4, 4); return g; }), cv);
  add(cached("plBellVal" + rr, () => { const g = new THREE.CylinderGeometry(rr + 0.2, rr + 0.2, 0.2, 28, 1, true).translate(0, 0.46, 0); scaleUV(g, 2 * Math.PI * rr / 1.6, 1); return g; }), PM.valance());
  add(cyl(0.035, 0.03, 3.0, 8), PM.pole());
  add(cached("plKnob", () => new THREE.SphereGeometry(0.07, 8, 6)), PM.pole(), new THREE.Matrix4().makeTranslation(0, 3.0, 0));
  add(cached("plBellDoor", () => new THREE.PlaneGeometry(0.8, 1.6).translate(0, 0.8, 0)), PM.dark(), new THREE.Matrix4().makeTranslation(0, 0, rr * 0.985));
  for (let k = 0; k < 8; k++) { const a = (k / 8) * TAU + 0.2, e = V(Math.cos(a) * (rr + 0.18), 0.55, Math.sin(a) * (rr + 0.18)).applyMatrix4(F), p = V(Math.cos(a) * (rr + 1.4 + U(r, 0, 0.3)), 0, Math.sin(a) * (rr + 1.4)).applyMatrix4(F); ropes.add(e, p, 0.02); }
};
const scaleUV = (g: THREE.BufferGeometry, su: number, sv: number) => { const uv = g.attributes.uv as THREE.BufferAttribute; for (let i = 0; i < uv.count; i++) uv.setXY(i, uv.getX(i) * su, uv.getY(i) * sv); };

/** a 6-pounder field gun on a blue carriage: the muzzle points along local +z, the trail rests on the ground at -z.
 *  Returns the muzzle (world) for FX. */
export const fieldGun = (b: Batch, x: number, y: number, z: number, yaw: number, s = 1) => {
  const F = TRS(x, y, z, yaw, s), add = (g: THREE.BufferGeometry, m: THREE.Material, mm = new THREE.Matrix4()) => b.add(g, m, F.clone().multiply(mm));
  const WR = 0.68;
  // cheeks: stepped side brackets, from the axle to the trail on the ground
  const cheek = cached("plGunCheek", () => {
    const sh = new THREE.Shape();
    sh.moveTo(0.35, 0.9); sh.lineTo(0.35, 0.62); sh.lineTo(-0.5, 0.5); sh.lineTo(-2.3, 0.06); sh.lineTo(-2.45, 0.02); sh.lineTo(-2.45, 0.2); sh.lineTo(-0.6, 0.78);
    sh.lineTo(-0.38, 0.86); sh.lineTo(-0.3, 0.98); sh.lineTo(-0.1, 1.0); sh.lineTo(0.02, 0.92); sh.lineTo(0.2, 0.96); sh.closePath();
    return bevelExtrude(sh, 0.11, 0.02, 0.5).rotateY(-Math.PI / 2);
  });
  for (const sx of [-1, 1]) add(cheek, PM.blue(), new THREE.Matrix4().makeTranslation(sx * 0.2 + 0.055, 0, 0));
  // transoms, the trail plate and the axle-tree
  add(roundBox([-0.2, 0.55, -0.4], [0.2, 0.72, -0.25], 0.02, 0.5), PM.blue());
  add(roundBox([-0.2, 0.28, -1.5], [0.2, 0.4, -1.35], 0.02, 0.5), PM.blue());
  add(roundBox([-0.22, 0.0, -2.48], [0.22, 0.16, -2.28], 0.03, 0.5), PM.ironDull());
  add(roundBox([-0.72, 0.6, -0.12], [0.72, 0.78, 0.12], 0.03, 0.5), PM.blue());
  add(cached("plGunAxle", () => new THREE.CylinderGeometry(0.05, 0.05, 1.7, 10).rotateZ(Math.PI / 2)), PM.ironDull(), new THREE.Matrix4().makeTranslation(0, WR, 0));
  // wheels
  const wg = wheelGeo(WR, 12);
  for (const sx of [-1, 1]) { const m = new THREE.Matrix4().makeTranslation(sx * 0.78, WR, 0); add(wg.wood, PM.blueWheel(), m); add(wg.iron, PM.iron(), m); }
  // the barrel: cascabel, base ring, reinforce, chase, muzzle swell (lathe along y, laid along +z)
  const barrel = cached("plGunBarrel", () => latheProfile([[0, 0], [0.05, 0.0], [0.06, 0.04], [0.03, 0.09], [0.1, 0.12], [0.165, 0.16], [0.17, 0.22], [0.155, 0.26], [0.152, 0.62], [0.16, 0.64], [0.145, 0.68],
    [0.135, 1.2], [0.14, 1.23], [0.12, 1.26], [0.11, 1.62], [0.13, 1.66], [0.14, 1.72], [0.12, 1.78], [0.06, 1.8], [0.055, 1.6], [0, 1.6]], 20).rotateX(Math.PI / 2));
  add(barrel, PM.iron(), new THREE.Matrix4().makeTranslation(0, 1.0, -0.62).multiply(new THREE.Matrix4().makeRotationX(-0.05)));
  add(cached("plGunTrun", () => new THREE.CylinderGeometry(0.05, 0.05, 0.52, 10).rotateZ(Math.PI / 2)), PM.iron(), new THREE.Matrix4().makeTranslation(0, 0.98, 0.02));
  // the elevating quoin under the breech, a rammer and sponge laid along the trail
  add(roundBox([-0.12, 0.72, -0.62], [0.12, 0.86, -0.38], 0.02, 0.5), PM.wood());
  add(cached("plRammer", () => cyl(0.02, 0.02, 2.2, 6).rotateX(Math.PI / 2)), PM.wood(), new THREE.Matrix4().makeTranslation(0.36, 0.42, -2.3));
  return V(0, 1.0, 1.2).applyMatrix4(F);
};

/** a TUMBRIL (ammunition cart), built into its own group so the set can hide it when it blows. Local: the shafts point
 *  to +z. Returns the group and its debris anchors (world): lid, body centre, the two wheels. */
export const TUMBRIL = { L: 2.0, W: 1.0, H: 0.9, wheel: 0.675, lidRise: 0.24, body: "#3e6fa8", wheelCol: "#33557a", iron: "#2b2b2e" } as const;
export const tumbril = (x: number, y: number, z: number, yaw: number) => {
  const grp = new THREE.Group(), b = new Batch(), add = (g: THREE.BufferGeometry, m: THREE.Material, mm = new THREE.Matrix4()) => b.add(g, m, mm);
  const { L, W, H: BH, wheel, lidRise } = TUMBRIL, y0 = 0.62;
  // body: planked box (bevelled) with iron corner straps
  add(roundBox([-W / 2, y0, -L / 2], [W / 2, y0 + BH, L / 2], 0.04, 0.6), PM.blueBox());
  for (const sz of [-1, 1]) for (const sx of [-1, 1]) add(roundBox([sx * W / 2 - 0.03, y0 + 0.05, sz * L / 2 - 0.08], [sx * W / 2 + 0.03, y0 + BH - 0.04, sz * L / 2 + 0.03], 0.01, 0.5), PM.ironDull());
  for (const sx of [-1, 1]) add(roundBox([sx * W / 2 - 0.02, y0 + 0.3, -L / 2 + 0.05], [sx * W / 2 + 0.02, y0 + 0.36, L / 2 - 0.05], 0.01, 0.5), PM.ironDull());
  // the curved hinged lid (a low barrel vault along the length), its rim and two hasps
  const lid = new THREE.CylinderGeometry(1, 1, L + 0.06, 20, 1, false, -Math.PI / 2, Math.PI).rotateX(-Math.PI / 2);
  lid.scale(W / 2 + 0.04, lidRise, 1).translate(0, y0 + BH, 0);
  add(lid, PM.blueBox());
  add(roundBox([-W / 2 - 0.05, y0 + BH - 0.04, -L / 2 - 0.05], [W / 2 + 0.05, y0 + BH + 0.03, L / 2 + 0.05], 0.015, 0.5), PM.blueBox());
  for (const sz of [-0.5, 0.5]) add(roundBox([W / 2 + 0.02, y0 + BH - 0.22, sz * L * 0.6 - 0.05], [W / 2 + 0.05, y0 + BH + 0.06, sz * L * 0.6 + 0.05], 0.01, 0.5), PM.iron());
  // chassis, axle, wheels, the shafts and a prop stand
  add(roundBox([-0.4, y0 - 0.1, -L / 2 - 0.1], [0.4, y0, L / 2 + 0.1], 0.02, 0.6), PM.wood());
  add(cached("plTumAxle", () => new THREE.CylinderGeometry(0.05, 0.05, W + 0.6, 10).rotateZ(Math.PI / 2)), PM.ironDull(), new THREE.Matrix4().makeTranslation(0, wheel, -0.15));
  const wg = wheelGeo(wheel, 12);
  for (const sx of [-1, 1]) { const m = new THREE.Matrix4().makeTranslation(sx * (W / 2 + 0.22), wheel, -0.15); add(wg.wood, PM.blueWheel(), m); add(wg.iron, PM.iron(), m); }
  for (const sx of [-1, 1]) add(cached("plShaft", () => latheProfile([[0.045, 0], [0.05, 0.5], [0.04, 2.6], [0.03, 2.7]], 7).rotateX(Math.PI / 2)), PM.wood(),
    new THREE.Matrix4().makeTranslation(sx * 0.32, y0 - 0.05, L / 2).multiply(new THREE.Matrix4().makeRotationX(0.21)));
  add(cyl(0.03, 0.03, 0.55, 6), PM.wood(), new THREE.Matrix4().makeTranslation(0, 0, L / 2 + 1.9));
  b.build(grp);
  grp.position.set(x, y, z); grp.rotation.y = yaw; grp.updateMatrixWorld(true);
  return { group: grp, anchors: tumbrilAnchors(x, y, z, yaw) };
};
/** a tumbril's debris anchors (world) for FX: the lid, the body centre, the two wheel hubs */
export const tumbrilAnchors = (x: number, y: number, z: number, yaw: number) => {
  const { W, H: BH, wheel, lidRise } = TUMBRIL, y0 = 0.62, m = TRS(x, y, z, yaw), w = (p: THREE.Vector3) => p.applyMatrix4(m);
  return { lid: w(V(0, y0 + BH + lidRise * 0.6, 0)), body: w(V(0, y0 + BH * 0.5, 0)), wheelA: w(V(-(W / 2 + 0.22), wheel, -0.15)), wheelB: w(V(W / 2 + 0.22, wheel, -0.15)) };
};
/** the muzzle (world) of a fieldGun placed with the same arguments */
export const gunMuzzle = (x: number, y: number, z: number, yaw: number, s = 1) => V(0, 1.0, 1.2).applyMatrix4(TRS(x, y, z, yaw, s));
/** the scorched wreck left after a blast (chassis stub, one wheel on its side, a black burn on the ground) */
export const tumbrilWreck = (x: number, y: number, z: number, yaw: number) => {
  const grp = new THREE.Group(), b = new Batch();
  b.add(roundBox([-0.4, 0.1, -1.0], [0.4, 0.28, 0.9], 0.03, 0.6), PM.soot(), new THREE.Matrix4().makeRotationZ(0.12));
  const wg = wheelGeo(TUMBRIL.wheel, 12), m = new THREE.Matrix4().makeTranslation(-0.9, 0.12, 0.5).multiply(new THREE.Matrix4().makeRotationZ(Math.PI / 2 - 0.15));
  b.add(wg.wood, PM.soot(), m); b.add(wg.iron, PM.iron(), m);
  b.add(cached("plBurn", () => new THREE.CircleGeometry(2.2, 24).rotateX(-Math.PI / 2)), lam("plBurnM", () => ({ map: burnTex(), alphaTest: 0.3, transparent: false }), { rough: 1 }), new THREE.Matrix4().makeTranslation(0, 0.03, 0));
  b.build(grp);
  grp.position.set(x, y, z); grp.rotation.y = yaw;
  return grp;
};
const burnTex = () => ctex("plBurnT", 256, 256, (g, r) => {
  g.clearRect(0, 0, 256, 256);
  for (let i = 0; i < 40; i++) { const a = r() * TAU, d = U(r, 0, 90), rad = U(r, 20, 60), x = 128 + Math.cos(a) * d, y = 128 + Math.sin(a) * d; const gr = g.createRadialGradient(x, y, 0, x, y, rad); gr.addColorStop(0, "rgba(30,24,22,0.7)"); gr.addColorStop(1, "rgba(30,24,22,0)"); g.fillStyle = gr; g.fillRect(x - rad, y - rad, rad * 2, rad * 2); }
});

/** a square pyramid of round-shot (n x n base, ball radius rb), instanced into `shots` (matrices) */
export const shotPyramid = (shots: THREE.Matrix4[], x: number, y: number, z: number, yaw: number, n = 8, rb = 0.065) => {
  const F = TRS(x, y, z, yaw), dz = rb * Math.SQRT2;
  for (let lv = 0; lv < n; lv++) {
    const m = n - lv, off = -(m - 1) * rb;
    for (let i = 0; i < m; i++) for (let j = 0; j < m; j++)
      shots.push(F.clone().multiply(new THREE.Matrix4().makeTranslation(off + i * 2 * rb, rb + lv * dz, off + j * 2 * rb)));
  }
};
export const buildShots = (parent: THREE.Object3D, shots: THREE.Matrix4[], rb = 0.065) => {
  if (!shots.length) return;
  const im = new THREE.InstancedMesh(new THREE.SphereGeometry(rb, 10, 8), PM.iron(), shots.length);
  shots.forEach((m, i) => im.setMatrixAt(i, m));
  im.instanceMatrix.needsUpdate = true; im.castShadow = true; im.receiveShadow = true; im.frustumCulled = false;
  parent.add(im);
};

/** Baillie's PALANQUIN (box litter), set down on its feet: green body, cream roof with an eave, a tall open door on
 *  the local +z side (his seated card shows through it), shuttered windows, gilt trim lines, the long carrying pole.
 *  Returns the seat (world): MARKS.baillie. */
export const palanquin = (b: Batch, x: number, y: number, z: number, yaw: number) => {
  const F = TRS(x, y, z, yaw), add = (g: THREE.BufferGeometry, m: THREE.Material, mm = new THREE.Matrix4()) => b.add(g, m, F.clone().multiply(mm));
  const L = 2.3, W = 1.3, y0 = 0.32, top = 2.42, gr = PM.green(), cr = PM.cream(), gi = PM.gilt();
  // feet and floor
  for (const sx of [-1, 1]) for (const sz of [-1, 1]) add(roundBox([sx * (L / 2 - 0.15) - 0.06, 0, sz * (W / 2 - 0.12) - 0.06], [sx * (L / 2 - 0.15) + 0.06, y0, sz * (W / 2 - 0.12) + 0.06], 0.015, 0.4), PM.wood());
  add(roundBox([-L / 2, y0, -W / 2], [L / 2, y0 + 0.14, W / 2], 0.03, 0.5), gr);
  // walls: back, two ends, the front with a big door opening (two posts frame it)
  add(roundBox([-L / 2, y0 + 0.14, -W / 2], [L / 2, top, -W / 2 + 0.07], 0.025, 0.6), gr);
  for (const sx of [-1, 1]) add(roundBox([sx * L / 2 - 0.07, y0 + 0.14, -W / 2], [sx * L / 2 + 0.0 * sx, top, W / 2], 0.025, 0.6), gr, new THREE.Matrix4().makeTranslation(sx > 0 ? 0 : 0.07, 0, 0));
  const dw = 1.15;
  for (const sx of [-1, 1]) add(roundBox([sx * dw / 2 + (sx > 0 ? 0 : -(L / 2 - dw / 2)), y0 + 0.14, W / 2 - 0.07], [sx * dw / 2 + (sx > 0 ? L / 2 - dw / 2 : 0), top, W / 2], 0.025, 0.6), gr);
  add(roundBox([-dw / 2, top - 0.22, W / 2 - 0.07], [dw / 2, top, W / 2], 0.02, 0.6), gr);
  add(roundBox([-dw / 2, y0 + 0.14, W / 2 - 0.07], [dw / 2, y0 + 0.36, W / 2], 0.02, 0.6), gr);
  // the slid-open door panel standing beside the opening, gilt trim lines, window shutters on the ends
  add(roundBox([dw / 2 + 0.02, y0 + 0.36, W / 2], [dw / 2 + 0.52, top - 0.24, W / 2 + 0.05], 0.02, 0.6), gr);
  for (const [x0, x1, y1, y2] of [[-L / 2 + 0.06, -dw / 2 - 0.06, y0 + 0.45, top - 0.1], [dw / 2 + 0.58, L / 2 - 0.06, y0 + 0.45, top - 0.1]] as [number, number, number, number][]) {
    add(roundBox([x0, y1, W / 2], [x1, y1 + 0.03, W / 2 + 0.02], 0.008, 0.5), gi);
    add(roundBox([x0, y2, W / 2], [x1, y2 + 0.03, W / 2 + 0.02], 0.008, 0.5), gi);
  }
  for (const sx of [-1, 1]) {
    add(roundBox([sx * (L / 2 + 0.005) - 0.02, 1.1, -0.32], [sx * (L / 2 + 0.005) + 0.02, 1.6, 0.32], 0.01, 0.5), PM.dark());
    add(roundBox([sx * (L / 2 + 0.02) - 0.02, 1.08, -0.36], [sx * (L / 2 + 0.02) + 0.02, 1.62, -0.32], 0.01, 0.5), gi);
    add(roundBox([sx * (L / 2 + 0.02) - 0.02, 1.08, 0.32], [sx * (L / 2 + 0.02) + 0.02, 1.62, 0.36], 0.01, 0.5), gi);
  }
  // raised panel frames on the front and the back (the painting's panelled box)
  const frame = (x0: number, x1: number, y1: number, y2: number, z: number) => {
    for (const [a, b2, c, d] of [[x0, x1, y1, y1 + 0.05], [x0, x1, y2 - 0.05, y2], [x0, x0 + 0.05, y1, y2], [x1 - 0.05, x1, y1, y2]] as [number, number, number, number][])
      add(roundBox([a, c, z], [b2, d, z + 0.035], 0.012, 0.5), lam("plPalFrame", () => ({ color: "#26704f" }), { rough: 0.45, spec: 0.05 }));
  };
  frame(-L / 2 + 0.12, -dw / 2 - 0.1, y0 + 0.5, top - 0.18, W / 2); frame(dw / 2 + 0.62, L / 2 - 0.1, y0 + 0.5, top - 0.18, W / 2);
  frame(-L / 2 + 0.12, -0.06, y0 + 0.5, top - 0.18, -W / 2 - 0.035); frame(0.06, L / 2 - 0.12, y0 + 0.5, top - 0.18, -W / 2 - 0.035);
  // inside: the dark back, a red cushion and a bolster
  add(roundBox([-L / 2 + 0.08, y0 + 0.14, -W / 2 + 0.08], [L / 2 - 0.08, top - 0.02, -W / 2 + 0.1], 0.01, 0.6), lam("plPalIn", () => ({ color: "#5a2a26" }), { rough: 0.9, env: 0.4 }));
  add(roundBox([-0.7, y0 + 0.14, -W / 2 + 0.1], [0.7, y0 + 0.36, W / 2 - 0.12], 0.06, 0.6), PM.cloth("#a8322c"));
  add(cached("plBolster", () => new THREE.CapsuleGeometry(0.13, 0.9, 6, 10).rotateZ(Math.PI / 2)), PM.cloth("#c9a043"), new THREE.Matrix4().makeTranslation(0, y0 + 0.5, -W / 2 + 0.25));
  // roof: a cream slab with an eave and a low dome, gilt finial
  add(roundBox([-L / 2 - 0.16, top, -W / 2 - 0.16], [L / 2 + 0.16, top + 0.09, W / 2 + 0.16], 0.04, 0.6), cr);
  add(latheProfile([[0.0, 0], [0.68, 0], [0.62, 0.12], [0.45, 0.24], [0.2, 0.31], [0, 0.33]], 24).scale(L / 1.4, 1, W / 1.4).translate(0, top + 0.09, 0), cr);
  add(cached("plPalFin", () => latheProfile([[0, 0], [0.06, 0], [0.08, 0.06], [0.04, 0.14], [0.05, 0.18], [0, 0.26]], 10)), gi, new THREE.Matrix4().makeTranslation(0, top + 0.41, 0));
  // the carrying pole through the brackets on the ends, long on both sides
  add(cached("plPalPole", () => latheProfile([[0.06, 0], [0.065, 0.4], [0.06, 5.6], [0.05, 6.0]], 8).rotateZ(Math.PI / 2).translate(3.0, 0, 0)), PM.bamboo(), new THREE.Matrix4().makeTranslation(0, top - 0.25, 0));
  for (const sx of [-1, 1]) { const a = sx * L / 2, c = sx * (L / 2 + 0.1); add(roundBox([Math.min(a, c), top - 0.38, -0.1], [Math.max(a, c), top - 0.12, 0.1], 0.02, 0.4), PM.ironDull()); }
  return { seat: V(0, y0 + 0.36, 0.05).applyMatrix4(F), door: V(0, 1.2, W / 2 + 0.6).applyMatrix4(F) };
};

/** the 1707 Union flag (St George + St Andrew; no St Patrick saltire before 1801) */
export const unionTex = () => ctex("plUnion1707", 512, 320, (g) => {
  const W = 512, Hh = 320;
  g.fillStyle = "#1f3a7a"; g.fillRect(0, 0, W, Hh);
  g.strokeStyle = "#f2efe6"; g.lineWidth = 58; g.beginPath(); g.moveTo(0, 0); g.lineTo(W, Hh); g.moveTo(W, 0); g.lineTo(0, Hh); g.stroke();
  g.fillStyle = "#f2efe6"; g.fillRect(W / 2 - 52, 0, 104, Hh); g.fillRect(0, Hh / 2 - 52, W, 104);
  g.fillStyle = "#c22b30"; g.fillRect(W / 2 - 32, 0, 64, Hh); g.fillRect(0, Hh / 2 - 32, W, 64);
});
/** a regimental colour: plain buff field with the Union in the canton (no devices, no lettering) */
export const colourTex = () => ctex("plColourBuff", 512, 384, (g) => {
  g.fillStyle = "#e3cf9a"; g.fillRect(0, 0, 512, 384);
  const u = unionTex().image as HTMLCanvasElement;
  g.drawImage(u, 0, 0, 230, 150);
  g.strokeStyle = "rgba(120,90,40,0.5)"; g.lineWidth = 6; g.strokeRect(3, 3, 506, 378);
});
/** a flag on a pole: the cloth is a grid the set waves every frame (pure function of t) */
export class Flag {
  readonly mesh: THREE.Mesh;
  private base: Float32Array;
  constructor(parent: THREE.Object3D, b: Batch, x: number, y: number, z: number, yaw: number, o: { pole?: number; w?: number; h?: number; tex?: () => THREE.Texture; seed?: number } = {}) {
    const pole = o.pole ?? 4.2, w = o.w ?? 1.7, h = o.h ?? 1.2, F = TRS(x, y, z, yaw);
    b.add(cyl(0.04, 0.03, pole, 8), PM.pole(), F);
    b.add(cached("plFlagTop", () => latheProfile([[0, 0], [0.05, 0], [0.06, 0.05], [0.03, 0.1], [0.05, 0.16], [0, 0.32]], 8)), PM.gilt(), F.clone().multiply(new THREE.Matrix4().makeTranslation(0, pole, 0)));
    const g = new THREE.PlaneGeometry(w, h, 16, 8).translate(w / 2 + 0.04, pole - h / 2 - 0.08, 0);
    this.base = Float32Array.from(g.attributes.position.array as Float32Array);
    this.mesh = new THREE.Mesh(g, lam("plFlagM" + (o.tex ? "c" : "u"), () => ({ map: (o.tex ?? unionTex)(), side: THREE.DoubleSide }), { rough: 0.9, sheen: 0.4, wrap: 0.2 }));
    this.mesh.position.set(x, y, z); this.mesh.rotation.y = yaw; this.mesh.castShadow = true; this.mesh.receiveShadow = true;
    this.mesh.userData.seed = o.seed ?? 1;
    parent.add(this.mesh);
  }
  update(t: number, wind = 1) {
    const p = this.mesh.geometry.attributes.position as THREE.BufferAttribute, B = this.base, s = this.mesh.userData.seed as number;
    for (let i = 0; i < p.count; i++) {
      const x = B[i * 3], y = B[i * 3 + 1], u = Math.max(0, x - 0.04);
      const k = Math.min(1, u / 0.5);
      p.setZ(i, k * wind * (0.12 * Math.sin(u * 3.2 - t * 6.5 + s) + 0.05 * Math.sin(u * 7.1 - t * 9.3 + y * 2 + s)));
      p.setY(i, y - k * u * 0.06 * wind);
    }
    p.needsUpdate = true;
    this.mesh.geometry.computeVertexNormals();
  }
}

/** the officers' tea: a folding table with a white cloth, a teapot, cups, a sugar bowl; two X-frame camp chairs.
 *  Returns the tabletop centre (world). */
export const teaTable = (b: Batch, x: number, y: number, z: number, yaw: number) => {
  const F = TRS(x, y, z, yaw), add = (g: THREE.BufferGeometry, m: THREE.Material, mm = new THREE.Matrix4()) => b.add(g, m, F.clone().multiply(mm));
  for (const sx of [-1, 1]) for (const sz of [-1, 1]) add(cyl(0.022, 0.022, 0.74, 6), PM.wood(), new THREE.Matrix4().makeTranslation(sx * 0.42, 0, sz * 0.3).multiply(new THREE.Matrix4().makeRotationZ(sx * 0.06)));
  add(roundBox([-0.52, 0.72, -0.38], [0.52, 0.76, 0.38], 0.01, 0.5), PM.wood());
  add(clothPanel(V(-0.6, 0.77, 0.46), V(0.6, 0.77, 0.46), V(0.6, 0.77, -0.46), V(-0.6, 0.77, -0.46), 4, 4, 0.0), lam("plTableCloth", () => ({ color: "#f3efe4" }), { rough: 0.9, sheen: 0.3 }));
  for (const sz of [-1, 1]) add(clothPanel(V(-0.6, 0.77, sz * 0.46), V(0.6, 0.77, sz * 0.46), V(0.6, 0.52, sz * 0.5), V(-0.6, 0.52, sz * 0.5), 6, 2, 0.02), lam("plTableCloth", () => ({ color: "#f3efe4" }), { rough: 0.9, sheen: 0.3 }));
  const pot = cached("plTeapot", () => mergeAll([latheProfile([[0, 0], [0.07, 0], [0.1, 0.03], [0.11, 0.08], [0.09, 0.13], [0.05, 0.15], [0.06, 0.16], [0.02, 0.19], [0, 0.2]], 18),
    new THREE.CylinderGeometry(0.012, 0.02, 0.14, 6).rotateZ(-0.9).translate(0.13, 0.1, 0), new THREE.TorusGeometry(0.05, 0.012, 6, 12, Math.PI).rotateZ(-Math.PI / 2).translate(-0.11, 0.09, 0)]));
  add(pot, PM.china(), new THREE.Matrix4().makeTranslation(-0.15, 0.78, 0));
  const cup = cached("plCup", () => mergeAll([latheProfile([[0, 0], [0.03, 0], [0.04, 0.02], [0.045, 0.055], [0.04, 0.056], [0.035, 0.02], [0, 0.015]], 14), new THREE.CylinderGeometry(0.075, 0.07, 0.008, 16).translate(0, 0.002, 0)]));
  for (const [cx, cz] of [[0.18, 0.18], [0.22, -0.16], [-0.38, 0.2]]) add(cup, PM.china(), new THREE.Matrix4().makeTranslation(cx, 0.78, cz));
  add(cached("plSugar", () => latheProfile([[0, 0], [0.04, 0], [0.055, 0.04], [0.05, 0.07], [0.0, 0.08]], 12)), PM.brass(), new THREE.Matrix4().makeTranslation(0.05, 0.78, -0.2));
  for (const sx of [-1, 1]) campChair(b, F.clone().multiply(new THREE.Matrix4().makeTranslation(sx * 0.95, 0, 0.2).multiply(new THREE.Matrix4().makeRotationY(-sx * 1.2))));
  return V(0, 0.78, 0).applyMatrix4(F);
};
const campChair = (b: Batch, F: THREE.Matrix4) => {
  const add = (g: THREE.BufferGeometry, m: THREE.Material, mm = new THREE.Matrix4()) => b.add(g, m, F.clone().multiply(mm));
  for (const sx of [-1, 1]) for (const a of [-0.5, 0.5]) add(cyl(0.016, 0.016, 0.62, 5), PM.wood(), new THREE.Matrix4().makeTranslation(sx * 0.22, 0, 0).multiply(new THREE.Matrix4().makeRotationX(a)));
  add(clothPanel(V(-0.24, 0.46, 0.18), V(0.24, 0.46, 0.18), V(0.24, 0.46, -0.18), V(-0.24, 0.46, -0.18), 3, 3, 0.04), PM.cloth("#7a3a2a"));
  add(clothPanel(V(-0.24, 0.5, -0.2), V(0.24, 0.5, -0.2), V(0.24, 0.9, -0.28), V(-0.24, 0.9, -0.28), 3, 3, 0.03), PM.cloth("#7a3a2a"));
};
/** the cook-fire: a ring of stones, logs, a tripod with a hanging kettle; returns the fire point (world) */
export const cookFire = (b: Batch, x: number, y: number, z: number, seed = 1, kettle = true) => {
  const r: R = rng(seed), F = TRS(x, y, z, r() * TAU), add = (g: THREE.BufferGeometry, m: THREE.Material, mm = new THREE.Matrix4()) => b.add(g, m, F.clone().multiply(mm));
  for (let k = 0; k < 9; k++) { const a = (k / 9) * TAU, s = U(r, 0.11, 0.17); add(cached("plStone" + (k % 3), () => new THREE.DodecahedronGeometry(1, 1)), PM.stone(), new THREE.Matrix4().compose(V(Math.cos(a) * 0.55, s * 0.5, Math.sin(a) * 0.55), new THREE.Quaternion().setFromEuler(new THREE.Euler(r(), r(), r())), V(s * 1.2, s * 0.8, s))); }
  for (let k = 0; k < 4; k++) add(cached("plLog", () => latheProfile([[0.05, 0], [0.055, 0.3], [0.045, 0.62], [0.0, 0.64]], 7).rotateZ(Math.PI / 2)), PM.wood(), new THREE.Matrix4().makeTranslation(0, 0.06, 0).multiply(new THREE.Matrix4().makeRotationY((k / 4) * TAU + r())).multiply(new THREE.Matrix4().makeTranslation(-0.32, 0, 0)));
  add(cached("plAsh", () => new THREE.CircleGeometry(0.5, 16).rotateX(-Math.PI / 2)), PM.soot(), new THREE.Matrix4().makeTranslation(0, 0.02, 0));
  if (kettle) {
    for (let k = 0; k < 3; k++) { const a = (k / 3) * TAU + 0.4; add(cyl(0.025, 0.02, 1.75, 5), PM.wood(), new THREE.Matrix4().makeTranslation(Math.cos(a) * 0.62, 0, Math.sin(a) * 0.62).multiply(new THREE.Matrix4().makeRotationAxis(V(-Math.sin(a), 0, Math.cos(a)), 0.34))); }
    add(cyl(0.004, 0.004, 0.5, 4), PM.ironDull(), new THREE.Matrix4().makeTranslation(0, 1.05, 0));
    add(cached("plKettle", () => latheProfile([[0, 0], [0.12, 0.0], [0.17, 0.06], [0.18, 0.16], [0.14, 0.24], [0.15, 0.26], [0, 0.27]], 16)), PM.ironDull(), new THREE.Matrix4().makeTranslation(0, 0.72, 0));
  }
  return V(0, 0.15, 0).applyMatrix4(F);
};
/** piled arms: three muskets leaning together (bayonets fixed) */
export const pileArms = (b: Batch, x: number, y: number, z: number, yaw: number) => {
  const F = TRS(x, y, z, yaw);
  for (let k = 0; k < 3; k++) {
    const a = (k / 3) * TAU, m = F.clone().multiply(new THREE.Matrix4().makeTranslation(Math.cos(a) * 0.32, 0, Math.sin(a) * 0.32)).multiply(new THREE.Matrix4().makeRotationAxis(V(-Math.sin(a), 0, Math.cos(a)), 0.2));
    b.add(cached("plMusket", () => mergeAll([roundBox([-0.025, 0, -0.05], [0.025, 0.35, 0.05], 0.01, 0.5), cyl(0.012, 0.012, 1.15, 5).translate(0, 0.3, 0)])), PM.wood(), m);
    b.add(cached("plBayonet", () => cyl(0.006, 0.002, 0.4, 4).translate(0, 1.42, 0)), lam("plSteel", () => ({ color: "#b8bcc2" }), { metal: 1, rough: 0.3 }), m);
  }
};
/** a regimental drum (hoops in red, shell in blue: no badges) */
export const drum = (b: Batch, x: number, y: number, z: number, tilt = 0) => {
  const m = TRS(x, y, z, 0, 1, 1, 1, tilt);
  b.add(cached("plDrumShell", () => cyl(0.22, 0.22, 0.4, 18)), PM.blue(), m);
  for (const yy of [0, 0.36]) b.add(cached("plDrumHoop", () => cyl(0.235, 0.235, 0.05, 18)), PM.cloth("#a8322c"), m.clone().multiply(new THREE.Matrix4().makeTranslation(0, yy, 0)));
  b.add(cached("plDrumHead", () => new THREE.CircleGeometry(0.22, 18).rotateX(-Math.PI / 2).translate(0, 0.405, 0)), PM.china(), m);
};
/** a wooden cask / powder keg with hoops (keg = leather-banded Mysore keg) */
export const cask = (b: Batch, x: number, y: number, z: number, yaw: number, s = 1, lying = false, keg = false) => {
  const m = TRS(x, y + (lying ? 0.3 * s : 0), z, yaw, s, s, s, lying ? Math.PI / 2 : 0);
  b.add(cached("plCask", () => latheProfile([[0, 0], [0.22, 0], [0.26, 0.15], [0.28, 0.3], [0.26, 0.45], [0.22, 0.6], [0, 0.6]], 16)), PM.wood(), m);
  for (const yy of [0.06, 0.2, 0.4, 0.54]) b.add(cached("plCaskHoop" + yy, () => { const rr = yy < 0.1 || yy > 0.5 ? 0.235 : 0.282; return cyl(rr, rr, 0.035, 16).translate(0, yy - 0.0175, 0); }), keg ? PM.leather() : PM.ironDull(), m);
};
/** a pile of grain sacks */
export const sacks = (b: Batch, x: number, y: number, z: number, yaw: number, n = 5, seed = 1) => {
  const r: R = rng(seed), F = TRS(x, y, z, yaw);
  const sg = cached("plSackG", () => { const g = new THREE.CapsuleGeometry(0.22, 0.45, 6, 10).rotateZ(Math.PI / 2); g.scale(1, 0.65, 1); return g; });
  for (let i = 0; i < n; i++) {
    const row = i < 3 ? 0 : 1, k = row ? i - 3 : i;
    b.add(sg, PM.sack(), F.clone().multiply(TRS((k - (row ? 0.5 : 1)) * 0.5, 0.15 + row * 0.27, U(r, -0.06, 0.06), U(r, -0.2, 0.2))));
  }
};

// =====================================================================================================================
// MYSORE CAMP
// =====================================================================================================================
const shamianaTex = () => ctex("plShamiana", 512, 512, (g, r) => {
  g.fillStyle = "#f2ede2"; g.fillRect(0, 0, 512, 512);
  g.fillStyle = "#b8322b"; g.fillRect(0, 0, 512, 40); g.fillRect(0, 472, 512, 40); g.fillRect(0, 0, 40, 512); g.fillRect(472, 0, 40, 512);
  g.fillStyle = "#2c3e74"; g.fillRect(40, 40, 432, 16); g.fillRect(40, 456, 432, 16); g.fillRect(40, 40, 16, 432); g.fillRect(456, 40, 16, 432);
  for (let x = 70; x < 450; x += 34) for (let y = 70; y < 450; y += 34) { g.fillStyle = "rgba(184,50,43,0.35)"; g.beginPath(); g.arc(x, y, 4, 0, TAU); g.fill(); }
  for (let i = 0; i < 200; i++) { g.fillStyle = "rgba(120,100,80,0.06)"; g.fillRect(r() * 512, r() * 512, 2, U(r, 10, 30)); }
});
const qanatTex = () => ctex("plQanat", 512, 256, (g) => {
  g.fillStyle = "#b8322b"; g.fillRect(0, 0, 512, 256);
  for (let x = 0; x < 512; x += 64) {
    g.fillStyle = "#e9dcc0"; g.beginPath(); g.moveTo(x + 10, 230); g.lineTo(x + 10, 80); g.quadraticCurveTo(x + 32, 30, x + 54, 80); g.lineTo(x + 54, 230); g.closePath(); g.fill();
    g.fillStyle = "#2c3e74"; g.beginPath(); g.moveTo(x + 20, 220); g.lineTo(x + 20, 90); g.quadraticCurveTo(x + 32, 60, x + 44, 90); g.lineTo(x + 44, 220); g.closePath(); g.fill();
  }
  g.fillStyle = "#e3b03a"; g.fillRect(0, 0, 512, 14); g.fillRect(0, 242, 512, 14);
});
/** Hyder's white shamiana (flat canopy on poles, red-and-indigo border, valance) with qanat screens on three sides */
export const shamiana = (b: Batch, ropes: Ropes, x: number, y: number, z: number, yaw: number, w = 9, d = 7, h = 3.4) => {
  const F = TRS(x, y, z, yaw), add = (g: THREE.BufferGeometry, m: THREE.Material, mm = new THREE.Matrix4()) => b.add(g, m, F.clone().multiply(mm));
  const can = lam("plShamianaM", () => ({ map: shamianaTex(), side: THREE.DoubleSide }), { rough: 0.95, sheen: 0.3, wrap: 0.15 });
  add(clothPanel(V(-w / 2, h, d / 2), V(w / 2, h, d / 2), V(w / 2, h, -d / 2), V(-w / 2, h, -d / 2), 10, 8, -0.25), can);
  add(cyl(0.06, 0.05, h + 0.2, 8), PM.pole(), new THREE.Matrix4().makeTranslation(0, 0, 0));
  for (const [px, pz] of [[-w / 2, -d / 2], [w / 2, -d / 2], [-w / 2, d / 2], [w / 2, d / 2], [0, -d / 2], [0, d / 2], [-w / 2, 0], [w / 2, 0]] as [number, number][]) {
    add(cyl(0.05, 0.045, h, 8), PM.pole(), new THREE.Matrix4().makeTranslation(px, 0, pz));
    add(cached("plKnobG", () => new THREE.SphereGeometry(0.08, 8, 6)), PM.gilt(), new THREE.Matrix4().makeTranslation(px, h + 0.06, pz));
    const a = V(px, h, pz).applyMatrix4(F), p = V(px * 1.35, 0, pz * 1.45).applyMatrix4(F); ropes.add(a, p, 0.05);
  }
  for (const [ax, az, bx, bz] of [[-w / 2, d / 2, w / 2, d / 2], [w / 2, d / 2, w / 2, -d / 2], [w / 2, -d / 2, -w / 2, -d / 2], [-w / 2, -d / 2, -w / 2, d / 2]] as [number, number, number, number][])
    add(clothPanel(V(ax, h - 0.45, az), V(bx, h - 0.45, bz), V(bx, h, bz), V(ax, h, az), 8, 1, 0, Math.hypot(bx - ax, bz - az) / 1.6, 1), PM.valanceM());
  const qan = lam("plQanatM", () => ({ map: qanatTex(), side: THREE.DoubleSide }), { rough: 0.95, sheen: 0.3 });
  for (const [ax, az, bx, bz] of [[w / 2 + 0.4, d / 2, w / 2 + 0.4, -d / 2 - 0.4], [w / 2 + 0.4, -d / 2 - 0.4, -w / 2 - 0.4, -d / 2 - 0.4], [-w / 2 - 0.4, -d / 2 - 0.4, -w / 2 - 0.4, d / 2]] as [number, number, number, number][])
    add(clothPanel(V(ax, 0, az), V(bx, 0, bz), V(bx, 1.9, bz), V(ax, 1.9, az), 10, 2, 0.06, Math.hypot(bx - ax, bz - az) / 2, 1), qan);
  // a carpet and bolsters under the canopy
  add(roundBox([-w * 0.35, 0.0, -d * 0.35], [w * 0.35, 0.05, d * 0.25], 0.02, 0), lam("plDurrie", () => ({ map: durrieTex() }), { rough: 0.95 }));
  add(cached("plBolster2", () => new THREE.CapsuleGeometry(0.18, 1.4, 6, 10).rotateZ(Math.PI / 2)), PM.cloth("#a8322c"), new THREE.Matrix4().makeTranslation(0, 0.22, -d * 0.3));
};
const durrieTex = () => ctex("plDurrieT", 512, 512, (g) => {
  g.fillStyle = "#2c3e74"; g.fillRect(0, 0, 512, 512);
  for (let y = 0; y < 512; y += 64) { g.fillStyle = "#b8322b"; g.fillRect(0, y, 512, 22); g.fillStyle = "#e3b03a"; g.fillRect(0, y + 26, 512, 6); }
  g.strokeStyle = "#e9dcc0"; g.lineWidth = 10; g.strokeRect(10, 10, 492, 492);
});
const discTex = (k: number) => ctex("plDisc" + k, 256, 256, (g) => {
  // concentric rings only (no script, no crescent, no emblem)
  const cols = [["#d4a84a", "#b8322b", "#2e7d5b", "#f1e3bf"], ["#d4a84a", "#2c3e74", "#b8322b", "#f1e3bf"], ["#d4a84a", "#2e7d5b", "#e3b03a", "#b8322b"]][k % 3];
  for (let i = 0; i < 8; i++) { g.fillStyle = cols[i % 4]; g.beginPath(); g.arc(128, 128, 128 - i * 15, 0, TAU); g.fill(); }
  g.fillStyle = "#e9c46a"; g.beginPath(); g.arc(128, 128, 12, 0, TAU); g.fill();
});
/** a round DISC STANDARD on a pole (Pollilur painting): a gilt-rimmed disc, tassels, a finial. Returns the disc centre */
export const discStandard = (b: Batch, x: number, y: number, z: number, yaw: number, k = 0, pole = 4.6) => {
  const F = TRS(x, y, z, yaw), add = (g: THREE.BufferGeometry, m: THREE.Material, mm = new THREE.Matrix4()) => b.add(g, m, F.clone().multiply(mm));
  add(cyl(0.035, 0.03, pole, 8), PM.bamboo());
  const dg = cached("plDiscG", () => new THREE.CylinderGeometry(0.42, 0.42, 0.04, 28).rotateX(Math.PI / 2));
  add(dg, lam("plDiscM" + (k % 3), () => ({ map: discTex(k) }), { rough: 0.5, spec: 0.05 }), new THREE.Matrix4().makeTranslation(0, pole - 0.1, 0));
  add(cached("plDiscRim", () => new THREE.TorusGeometry(0.43, 0.03, 6, 28)), PM.gilt(), new THREE.Matrix4().makeTranslation(0, pole - 0.1, 0));
  add(cached("plDiscFin", () => latheProfile([[0, 0], [0.05, 0], [0.07, 0.06], [0.03, 0.14], [0.05, 0.2], [0, 0.34]], 8)), PM.gilt(), new THREE.Matrix4().makeTranslation(0, pole + 0.32, 0));
  for (const sx of [-1, 1]) add(cached("plTassel", () => latheProfile([[0.0, 0], [0.04, 0.02], [0.03, 0.24], [0.008, 0.3], [0.0, 0.32]], 8).rotateX(Math.PI).translate(0, 0.32, 0)), PM.cloth(k % 2 ? "#b8322b" : "#e3b03a"), new THREE.Matrix4().makeTranslation(sx * 0.3, pole - 0.75, 0.04));
  return V(0, pole - 0.1, 0).applyMatrix4(F);
};
const pennantTex = (k: number) => ctex("plPennant" + k, 256, 128, (g) => {
  g.clearRect(0, 0, 256, 128);
  const body = k % 2 ? "#c8352b" : "#e6c34a";
  g.fillStyle = body; g.beginPath(); g.moveTo(0, 8); g.lineTo(250, 64); g.lineTo(0, 120); g.closePath(); g.fill();
  if (!(k % 2)) { g.strokeStyle = "#c8352b"; g.lineWidth = 12; g.beginPath(); g.moveTo(0, 14); g.lineTo(240, 64); g.lineTo(0, 114); g.stroke(); }
});
/** a rocket staff: a ten-foot bamboo staff with the iron tube lashed at its head and a pennant (no fins, no nose cone)
 *  as merged geometry at the matrix m (base at the origin, staff along +y) */
export const rocketStaff = (b: Batch, m: THREE.Matrix4, k: number, pennant = true) => {
  b.add(cached("plStaffG", () => cyl(0.022, 0.018, 3.05, 6)), PM.bamboo(), m);
  b.add(cached("plTubeG", () => latheProfile([[0.0, 0], [0.045, 0], [0.05, 0.02], [0.05, 0.3], [0.045, 0.32], [0.0, 0.33]], 10).translate(0.07, 2.62, 0)), PM.ironDull(), m);
  for (const yy of [2.68, 2.8, 2.9]) b.add(cached("plLash" + yy, () => new THREE.TorusGeometry(0.06, 0.012, 4, 10).rotateX(Math.PI / 2).translate(0.035, yy, 0)), PM.rope(), m);
  if (pennant) b.add(cached("plPennantG", () => new THREE.PlaneGeometry(0.62, 0.32).translate(0.31, 2.36, 0)), lam("plPennantM" + (k % 2), () => ({ map: pennantTex(k), alphaTest: 0.5, side: THREE.DoubleSide }), { rough: 0.9, sheen: 0.3 }), m);
};
/** a conical stack of rocket staffs leaning together (a "thousand flagpoles" from afar) */
export const staffStack = (b: Batch, x: number, y: number, z: number, n = 9, seed = 1) => {
  const r: R = rng(seed);
  for (let i = 0; i < n; i++) {
    const a = (i / n) * TAU + U(r, -0.2, 0.2), d = U(r, 0.45, 0.6);
    const m = new THREE.Matrix4().makeTranslation(x + Math.cos(a) * d, y, z + Math.sin(a) * d).multiply(new THREE.Matrix4().makeRotationAxis(V(-Math.sin(a), 0, Math.cos(a)), 0.17)).multiply(new THREE.Matrix4().makeRotationY(U(r, 0, TAU)));
    rocketStaff(b, m, i, i % 3 !== 2);
  }
};
/** a bullock cart loaded with bundled rockets (two big wheels, a flat bed, side rails, the yoke pole to +z) */
export const rocketCart = (b: Batch, x: number, y: number, z: number, yaw: number, seed = 1) => {
  const r: R = rng(seed), F = TRS(x, y, z, yaw), add = (g: THREE.BufferGeometry, m: THREE.Material, mm = new THREE.Matrix4()) => b.add(g, m, F.clone().multiply(mm));
  const wd = PM.wood(), WR = 0.72;
  const wg = wheelGeo(WR, 10, 0.1);
  for (const sx of [-1, 1]) { const m = new THREE.Matrix4().makeTranslation(sx * 0.82, WR, 0); add(wg.wood, wd, m); add(wg.iron, PM.ironDull(), m); }
  add(cached("plCartAxle", () => new THREE.CylinderGeometry(0.06, 0.06, 1.9, 8).rotateZ(Math.PI / 2)), wd, new THREE.Matrix4().makeTranslation(0, WR, 0));
  add(roundBox([-0.62, 0.86, -1.3], [0.62, 0.95, 1.1], 0.02, 0.8), wd);
  for (const sx of [-1, 1]) for (let k = 0; k < 5; k++) add(cyl(0.025, 0.02, 0.55, 5), wd, new THREE.Matrix4().makeTranslation(sx * 0.6, 0.95, -1.2 + k * 0.55));
  for (const sx of [-1, 1]) add(roundBox([sx * 0.6 - 0.03, 1.42, -1.3], [sx * 0.6 + 0.03, 1.48, 1.1], 0.01, 0.6), wd);
  add(cached("plCartPole", () => latheProfile([[0.06, 0], [0.06, 1.5], [0.045, 3.0]], 7).rotateX(Math.PI / 2)), wd, new THREE.Matrix4().makeTranslation(0, 0.9, 1.0).multiply(new THREE.Matrix4().makeRotationX(0.17)));
  add(cached("plYoke", () => latheProfile([[0.05, 0], [0.06, 0.6], [0.05, 1.6], [0.04, 1.8]], 7).rotateZ(Math.PI / 2).translate(0.9, 0, 0)), wd, new THREE.Matrix4().makeTranslation(0, 0.42, 3.6));
  // the load: bundles of staffs lying lengthwise, tied with rope, iron tube heads all one end
  for (let k = 0; k < 9; k++) {
    const row = Math.floor(k / 3), col = k % 3;
    const m = new THREE.Matrix4().makeTranslation(-0.36 + col * 0.36, 1.06 + row * 0.13, -1.6 + U(r, -0.1, 0.1)).multiply(new THREE.Matrix4().makeRotationX(Math.PI / 2));
    rocketStaff(b, F.clone().multiply(m), k, false);
  }
  for (const zz of [-0.7, 0.3]) add(cached("plBundleRope", () => new THREE.TorusGeometry(0.6, 0.02, 4, 18, Math.PI)), PM.rope(), new THREE.Matrix4().makeTranslation(0, 1.0, zz));
};
/** a three-stone hearth with a clay pot (the army's cooking fires); returns the fire point */
export const hearth = (b: Batch, x: number, y: number, z: number, seed = 1) => {
  const r: R = rng(seed), F = TRS(x, y, z, r() * TAU), add = (g: THREE.BufferGeometry, m: THREE.Material, mm = new THREE.Matrix4()) => b.add(g, m, F.clone().multiply(mm));
  for (let k = 0; k < 3; k++) { const a = (k / 3) * TAU; add(cached("plStone1", () => new THREE.DodecahedronGeometry(1, 1)), PM.stone(), new THREE.Matrix4().compose(V(Math.cos(a) * 0.24, 0.1, Math.sin(a) * 0.24), new THREE.Quaternion(), V(0.13, 0.15, 0.12))); }
  add(cached("plMatka", () => latheProfile([[0, 0], [0.1, 0.0], [0.19, 0.08], [0.23, 0.2], [0.21, 0.3], [0.14, 0.36], [0.1, 0.38], [0.12, 0.42], [0.0, 0.42]], 16)), PM.clay(), new THREE.Matrix4().makeTranslation(0, 0.2, 0));
  add(cached("plAsh2", () => new THREE.CircleGeometry(0.42, 14).rotateX(-Math.PI / 2)), PM.soot(), new THREE.Matrix4().makeTranslation(0, 0.02, 0));
  return V(0, 0.12, 0).applyMatrix4(F);
};
/** a brass lota and a clay water pot or two by a hearth */
export const pots = (b: Batch, x: number, y: number, z: number, seed = 1) => {
  const r: R = rng(seed);
  b.add(cached("plLota", () => latheProfile([[0, 0], [0.05, 0], [0.09, 0.03], [0.11, 0.08], [0.1, 0.13], [0.06, 0.17], [0.05, 0.2], [0.07, 0.23], [0.0, 0.23]], 14)), PM.brass(), TRS(x, y, z, 0));
  b.add(cached("plMatka", () => latheProfile([[0, 0], [0.1, 0.0], [0.19, 0.08], [0.23, 0.2], [0.21, 0.3], [0.14, 0.36], [0.1, 0.38], [0.12, 0.42], [0.0, 0.42]], 16)), PM.clay(), TRS(x + U(r, 0.25, 0.4), y, z + U(r, -0.2, 0.2), 0));
};
void pick; void mixHex;
