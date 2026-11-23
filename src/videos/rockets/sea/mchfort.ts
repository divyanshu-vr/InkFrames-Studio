// FORT McHENRY, 1814 (owner SETS-WORLD): the shore pieces of the McHenry sea set (sets/mchenry.ts). Whetstone Point on
// the shared coastline (shore.ts): a grassy point with the brick STAR FORT (a pentagon with five arrowhead bastions,
// brick scarp #9C4A36, grass ramparts #3E5A34, a ravelin before the sally port), the 1814 barracks round the parade,
// the WATER BATTERY along the shore below, the flagpole with the storm flag (night) or the 30 x 42 ft GARRISON FLAG
// (dawn: 15 stars, 15 stripes, wool bunting, CPU cloth), trees, and the far Baltimore shore as a low dark band (no
// skyline, no Key Bridge). Also the night-sky pieces: storm clouds whose bases glow red under the rockets, lightning,
// and glare pools on the water under the rocket heads; the dawn river mist.
import * as THREE from "three";
import { Batch } from "../build";
import { ctex, cloudHD } from "../paint";
import { NOINK } from "../ink";
import { coastZ } from "./shore";
import { wm, wmap, TRS, V, TAU, hash, ClothFlag, flag15Tex, rod, SURF, glowMat, softDot, noise1 } from "../sets/world_kit";
import type { GlowPoint } from "../sets/types";

/** the fort's centre (x) on the coastline; its parade ground level */
export const MCH_FORT_X = 40;
export const fortCentre = () => new THREE.Vector3(MCH_FORT_X, 0, coastZ(MCH_FORT_X) - 150);
const PARADE = 4.2, RAMP = 9.5;

const brickTex = () => ctex("w_mchBrick", 512, 512, (g, r) => {
  g.fillStyle = "#8f4232"; g.fillRect(0, 0, 512, 512);
  for (let row = 0; row < 32; row++) {
    const y = row * 16, off = (row % 2) * 24;
    for (let x = -48 + off; x < 512; x += 48) {
      const k = 0.85 + r() * 0.3;
      g.fillStyle = `rgb(${Math.round(156 * k)},${Math.round(74 * k)},${Math.round(54 * k)})`; g.fillRect(x + 2, y + 2, 44, 12);
    }
    g.fillStyle = "rgba(210,196,176,0.45)"; g.fillRect(0, y, 512, 2);
  }
  for (let i = 0; i < 40; i++) { g.fillStyle = `rgba(40,30,26,${0.06 + r() * 0.08})`; g.fillRect(r() * 512, 0, 6 + r() * 20, 512); }
});
const grassTex = () => ctex("w_mchGrass", 512, 512, (g, r) => {
  g.fillStyle = "#4a6a3a"; g.fillRect(0, 0, 512, 512);
  for (let i = 0; i < 3000; i++) { g.fillStyle = r() < 0.5 ? "rgba(90,120,60,0.5)" : "rgba(40,64,34,0.5)"; g.fillRect(r() * 512, r() * 512, 2, 4 + r() * 6); }
});
const barracksTex = () => ctex("w_mchBarracks", 512, 256, (g, r) => {
  g.fillStyle = "#8f4a38"; g.fillRect(0, 0, 512, 256);
  for (let i = 0; i < 400; i++) { g.fillStyle = `rgba(60,30,24,${0.05 + r() * 0.08})`; g.fillRect(r() * 512, r() * 256, 10, 3); }
  for (const y of [40, 150]) for (let x = 24; x < 512; x += 64) {
    g.fillStyle = "#f0ece2"; g.fillRect(x - 3, y - 3, 34, 58); g.fillStyle = "#2a3040"; g.fillRect(x, y, 28, 52);
    g.strokeStyle = "#f0ece2"; g.lineWidth = 2; g.beginPath(); g.moveTo(x + 14, y); g.lineTo(x + 14, y + 52); g.moveTo(x, y + 26); g.lineTo(x + 28, y + 26); g.stroke();
  }
  g.fillStyle = "#e8e2d4"; g.fillRect(0, 118, 512, 6); g.fillRect(0, 0, 512, 8);
});
/** the 1814 storm flag (17 x 25 ft): the same 15-star, 15-stripe design */
const stormFlag = () => flag15Tex();

/** the star outline: 5 arrowhead bastions round a pentagon (radius scale k) */
const starPts = (k: number) => {
  const pts: THREE.Vector2[] = [];
  for (let i = 0; i < 5; i++) {
    const a = (i / 5) * TAU + Math.PI / 2, d = Math.PI / 180;
    const P = (ang: number, R: number) => new THREE.Vector2(Math.cos(ang) * R * k, Math.sin(ang) * R * k);
    pts.push(P(a - 27 * d, 44), P(a - 19 * d, 54), P(a, 72), P(a + 19 * d, 54), P(a + 27 * d, 44));
  }
  return pts;
};

export type McHenryShore = { root: THREE.Group; update(t: number, night: boolean): void; flagTop: THREE.Vector3; garrison: ClothFlag };
export const mchenryShore = (): McHenryShore => {
  const root = new THREE.Group(), b = new Batch();
  const C = fortCentre();
  const brick = wmap("mchBrick", brickTex, SURF.stone), grass = wmap("mchGrass", grassTex, SURF.foliage);
  const sand = wm("mchParade", "#b9a98a", SURF.stone), earth = wm("mchEarth", "#6e5a40", SURF.stone);
  // ---- the land: a broad low point along the coastline (grass), the shore slope ----
  {
    const g = new THREE.PlaneGeometry(3200, 1200, 160, 60); g.rotateX(-Math.PI / 2);
    const p = g.attributes.position as THREE.BufferAttribute;
    for (let i = 0; i < p.count; i++) {
      const x = p.getX(i) + C.x, z0 = p.getZ(i), z = coastZ(x) - 600 + z0, d = coastZ(x) - z;   // d = inland distance
      const y = d < 18 ? -0.25 : 1.1 + Math.min(2.1, (d - 18) * 0.05) + 0.6 * noise1(x * 0.01 + z * 0.013, 2) * Math.min(1, (d - 18) / 60);
      p.setXYZ(i, x, y, z);
    }
    g.computeVertexNormals();
    const m = new THREE.Mesh(g, wm("mchLand", "#4f6e3c", SURF.foliage)); m.receiveShadow = true; root.add(m);
    // the shore's sand / mud fringe
    const s = new THREE.PlaneGeometry(3200, 40, 160, 2); s.rotateX(-Math.PI / 2);
    const sp = s.attributes.position as THREE.BufferAttribute;
    for (let i = 0; i < sp.count; i++) { const x = sp.getX(i) + C.x, zz = coastZ(x) + 6 - (sp.getZ(i) + 20); sp.setXYZ(i, x, Math.min(1.2, Math.max(-0.4, (coastZ(x) - zz) * 0.06)) + 0.05, zz); }
    s.computeVertexNormals();
    const sm = new THREE.Mesh(s, wm("mchShore", "#a89878", SURF.stone)); sm.receiveShadow = true; root.add(sm);
  }
  // ---- the glacis (a raised grass mound under the fort) and the star fort ----
  b.add(new THREE.CylinderGeometry(108, 122, PARADE, 40).translate(C.x, PARADE / 2 - 0.4, C.z), grass);
  {
    const outer = new THREE.Shape(starPts(1)), hole = new THREE.Path(starPts(0.74).reverse());
    outer.holes.push(hole);
    const g = new THREE.ExtrudeGeometry(outer, { depth: RAMP - PARADE + 1, bevelEnabled: false });
    g.rotateX(-Math.PI / 2); g.translate(C.x, PARADE - 0.5, C.z);
    // uv: world metres for the brick (sides)
    const p = g.attributes.position as THREE.BufferAttribute, uv = g.attributes.uv as THREE.BufferAttribute;
    for (let i = 0; i < p.count; i++) uv.setXY(i, (p.getX(i) + p.getZ(i)) / 6, p.getY(i) / 6);
    const fort = new THREE.Mesh(g, [grass, brick]); fort.castShadow = true; fort.receiveShadow = true; root.add(fort);
    // the brick parapet along the outer edge
    const par = new THREE.Shape(starPts(1.0)), parHole = new THREE.Path(starPts(0.96).reverse());
    par.holes.push(parHole);
    const pg = new THREE.ExtrudeGeometry(par, { depth: 1.3, bevelEnabled: false });
    pg.rotateX(-Math.PI / 2); pg.translate(C.x, RAMP + 0.5, C.z);
    const pp = pg.attributes.position as THREE.BufferAttribute, pu = pg.attributes.uv as THREE.BufferAttribute;
    for (let i = 0; i < pp.count; i++) pu.setXY(i, (pp.getX(i) + pp.getZ(i)) / 6, pp.getY(i) / 6);
    b.add(pg, brick);
    // the parade ground inside
    const inner = new THREE.Shape(starPts(0.74));
    const ig = new THREE.ShapeGeometry(inner); ig.rotateX(-Math.PI / 2); ig.translate(C.x, PARADE + 0.05, C.z);
    b.add(ig, sand);
    // cannons on the ramparts (black barrels on carriages), pointing out over each bastion face
    const iron = wm("mchIron", "#22201f", SURF.iron), carr = wm("mchCarriage", "#3a3a3c", SURF.paint);
    for (let i = 0; i < 5; i++) for (const s of [-1, 1]) {
      const a = (i / 5) * TAU + Math.PI / 2 + s * 0.17, R = 56, x = C.x + Math.cos(a) * R, z = C.z + Math.sin(a) * R;
      const m = TRS(x, RAMP + 0.5, z, 0, -a + Math.PI / 2, 0);
      b.add(new THREE.BoxGeometry(1.2, 0.7, 2.0).translate(0, 0.35, 0), carr, m);
      b.add(rod(V(0, 0.9, -0.6), V(0, 1.0, 2.4), 0.24, 0.17, 10), iron, m);
    }
  }
  // ---- the ravelin (a triangular outwork) before the sally port, the water battery along the shore ----
  {
    const a = -Math.PI / 2 - TAU / 10, R0 = 82;
    const s = new THREE.Shape([new THREE.Vector2(-26, 0), new THREE.Vector2(0, 22), new THREE.Vector2(26, 0)]);
    const g = new THREE.ExtrudeGeometry(s, { depth: 5, bevelEnabled: false }); g.rotateX(-Math.PI / 2);
    b.add(g, grass, TRS(C.x + Math.cos(a) * R0, PARADE - 1.5, C.z + Math.sin(a) * R0, 0, -a - Math.PI / 2, 0));
    // the water battery: a long low earthwork along the shore with a brick revetment and guns
    const wx0 = C.x - 160, wx1 = C.x + 160;
    for (let x = wx0; x < wx1; x += 16) {
      const z = coastZ(x + 8) - 18, yaw = Math.atan2(coastZ(x + 16) - coastZ(x), 16);
      b.add(new THREE.BoxGeometry(16.5, 3.2, 9).translate(0, 1.6, 0), earth, TRS(x + 8, 0.6, z, 0, -yaw, 0));
      b.add(new THREE.BoxGeometry(16.5, 1.6, 1).translate(0, 0.8, 4.6), brick, TRS(x + 8, 0.6, z, 0, -yaw, 0));
      if (((x - wx0) / 16) % 2 === 0) {
        const m = TRS(x + 8, 3.8, z + 1, 0, -yaw, 0);
        b.add(new THREE.BoxGeometry(1.2, 0.7, 2.0).translate(0, 0.35, 0), wm("mchCarriage", "#3a3a3c", SURF.paint), m);
        b.add(rod(V(0, 0.9, -0.6), V(0, 1.0, 2.6), 0.26, 0.18, 10), wm("mchIron", "#22201f", SURF.iron), m);
      }
    }
  }
  // ---- inside: the 1814 barracks (brick, white sash windows, low hipped roofs) round the parade, the flagpole ----
  {
    const bm = wmap("mchBarracks", barracksTex, SURF.stone), roof = wm("mchRoof", "#3c3d42", SURF.paint);
    // round the parade's landward side and flanks (the seaward side stays open: the flag is seen over that rampart)
    for (const [dx, dz, w, d, yaw] of [[-24, -4, 24, 9, 1.45], [24, -4, 24, 9, -1.45], [0, -24, 32, 9, 0.0]] as [number, number, number, number, number][]) {
      const m = TRS(C.x + dx, PARADE, C.z + dz, 0, yaw, 0);
      const g = new THREE.BoxGeometry(w, 8.5, d).translate(0, 4.25, 0);
      const uv = g.attributes.uv as THREE.BufferAttribute; for (let i = 0; i < uv.count; i++) uv.setX(i, uv.getX(i) * w / 12);
      b.add(g, bm, m);
      const rg = new THREE.CylinderGeometry(0.01, 1, 1, 4, 1).rotateY(Math.PI / 4); rg.scale(w * 0.74, 3.2, d * 0.78); rg.translate(0, 8.5 + 1.6, 0);
      b.add(rg, roof, m);
    }
  }
  const poleBase = V(C.x, PARADE, C.z);
  const poleM = wm("mchPole", "#cfc6b4", SURF.paint);
  b.add(rod(poleBase, poleBase.clone().add(V(0, 27.5, 0)), 0.36, 0.2, 10), poleM);
  b.add(rod(poleBase.clone().add(V(-3, 21, 0)), poleBase.clone().add(V(3, 21, 0)), 0.12, 0.12, 6), poleM);
  b.add(new THREE.SphereGeometry(0.42, 10, 8).translate(poleBase.x, poleBase.y + 27.8, poleBase.z), wm("mchGilt", "#d9a945", SURF.gold));
  const flagTop = poleBase.clone().add(V(0, 27.2, 0));
  // the garrison flag (dawn) 42 x 30 ft = 12.8 x 9.1 m and the storm flag (night) 25 x 17 ft = 7.6 x 5.2 m
  const garrison = new ClothFlag(flagTop.clone(), V(1, 0, 0.35), 12.8, 9.1, flag15Tex(), { nw: 30, nh: 22, amp: 0.22, speed: 1.9, droop: 0.06, key: "flag15" });
  const storm = new ClothFlag(flagTop.clone(), V(1, 0, 0.35), 7.6, 5.2, stormFlag(), { nw: 22, nh: 14, amp: 0.38, speed: 3.6, droop: 0.04, key: "flag15s" });
  root.add(garrison.mesh, storm.mesh);
  // ---- trees on the point and along the shore; the far shores (low dark bands, no skyline) ----
  {
    const trunk = wm("mchTrunk", "#4a3a2a", SURF.wood), leaf = [wm("mchLeafA", "#3d6a34", SURF.foliage), wm("mchLeafB", "#4f7a3c", SURF.foliage), wm("mchLeafC", "#35592c", SURF.foliage)];
    for (let i = 0; i < 140; i++) {
      const x = C.x + (hash(i, 1) - 0.5) * 1400, d = 30 + hash(i, 2) * 420, z = coastZ(x) - d;
      if (Math.hypot(x - C.x, z - C.z) < 135) continue;
      const h = 8 + hash(i, 3) * 9, m = TRS(x, Math.min(3.2, d * 0.09), z);
      b.add(rod(V(0, 0, 0), V(0, h * 0.5, 0), 0.4, 0.3, 6), trunk, m);
      for (let k = 0; k < 3; k++) b.add(new THREE.IcosahedronGeometry(h * (0.32 - k * 0.05), 1).translate((hash(i, 4 + k) - 0.5) * 2.5, h * (0.55 + k * 0.17), (hash(i, 7 + k) - 0.5) * 2.5), leaf[(i + k) % 3], m);
    }
    for (const [dz, h, col] of [[1500, 34, "#4c5a5a"], [2600, 60, "#6a7a84"]] as [number, number, string][]) {
      const g = new THREE.PlaneGeometry(9000, h * 2, 90, 1);
      const p = g.attributes.position as THREE.BufferAttribute;
      for (let i = 0; i < p.count; i++) if (p.getY(i) > 0) p.setY(i, h * (0.45 + 0.35 * noise1(p.getX(i) * 0.004, dz)));
      g.translate(C.x, 0, coastZ(C.x) - dz);
      const m = new THREE.Mesh(g, new THREE.MeshBasicMaterial({ color: col, fog: true })); m.layers.set(NOINK); root.add(m);
    }
  }
  b.build(root);
  return {
    root, flagTop, garrison,
    update: (t: number, night: boolean) => {
      garrison.mesh.visible = !night; storm.mesh.visible = night;
      if (night) storm.update(t, 1.3); else garrison.update(t, 0.9);
    },
  };
};

// ---------------- the night sky over the fort: glowing cloud bases, lightning, glare pools on the water ----------------
const NIGHT_CLOUD = { lit: "#5a5f96", mid: "#3a3f78", shade: "#23285a" };
export class NightGlare {
  readonly root = new THREE.Group();
  private clouds: { m: THREE.Mesh; mat: THREE.MeshBasicMaterial; p: THREE.Vector3 }[] = [];
  private pools: THREE.Mesh[] = [];
  private bolt: THREE.LineSegments;
  private flash: THREE.Mesh;
  /** lightning strikes (story s) */
  readonly strikes: number[];
  constructor(fort: THREE.Vector3, ship: THREE.Vector3, strikes: number[]) {
    this.strikes = strikes;
    // a low ceiling of storm clouds between the ships and the fort (their bases take the glare)
    for (let i = 0; i < 9; i++) {
      const u = hash(i, 1), v = hash(i, 2);
      const p = ship.clone().lerp(fort, 0.15 + 0.8 * u).add(V((v - 0.5) * 1100, 240 + hash(i, 3) * 180, (hash(i, 4) - 0.5) * 260));
      const mat = new THREE.MeshBasicMaterial({ map: cloudHD(i % 4, NIGHT_CLOUD), transparent: true, opacity: 0.9, depthWrite: false, fog: false, color: new THREE.Color(1, 1, 1) });
      const m = new THREE.Mesh(new THREE.PlaneGeometry(1, 1), mat);
      const w = 380 + hash(i, 5) * 300; m.scale.set(w, w * 0.45, 1); m.position.copy(p); m.layers.set(NOINK); m.renderOrder = -0.6; m.frustumCulled = false;
      this.root.add(m); this.clouds.push({ m, mat, p });
    }
    // glare pools on the water (additive, flat)
    for (let i = 0; i < 8; i++) {
      const m = new THREE.Mesh(new THREE.PlaneGeometry(1, 1).rotateX(-Math.PI / 2), glowMat("mchPool" + i, [1.0, 0.42, 0.15], { map: softDot("pool", 0.05), add: true }));
      m.layers.set(NOINK); m.renderOrder = 2; m.frustumCulled = false; this.root.add(m); this.pools.push(m);
    }
    // a lightning bolt (jagged ribbon) and a sky flash
    const pts: number[] = [];
    let x = 0, y = 0;
    for (let k = 0; k < 14; k++) { const nx = x + (hash(k, 9) - 0.5) * 60, ny = y - 32; pts.push(x, y, 0, nx, ny, 0); x = nx; y = ny; }
    const bg = new THREE.BufferGeometry(); bg.setAttribute("position", new THREE.Float32BufferAttribute(pts, 3));
    this.bolt = new THREE.LineSegments(bg, new THREE.LineBasicMaterial({ color: new THREE.Color(3, 3.2, 4), fog: false, transparent: true }));
    this.bolt.layers.set(NOINK); this.bolt.frustumCulled = false; this.root.add(this.bolt);
    this.flash = new THREE.Mesh(new THREE.SphereGeometry(9000, 16, 8), new THREE.MeshBasicMaterial({ color: new THREE.Color(0.4, 0.45, 0.6), side: THREE.BackSide, transparent: true, opacity: 0, blending: THREE.AdditiveBlending, depthWrite: false, fog: false }));
    this.flash.layers.set(NOINK); this.flash.frustumCulled = false; this.flash.renderOrder = -0.4; this.root.add(this.flash);
  }
  /** the lightning level 0..1 at t (a double flicker, ~0.25 s) */
  lightning(t: number) {
    let k = 0;
    for (const s of this.strikes) { const u = t - s; if (u > 0 && u < 0.3) k = Math.max(k, (u < 0.06 ? 1 : u < 0.1 ? 0.25 : u < 0.16 ? 0.8 : 1 - (u - 0.16) / 0.14) * (u < 0.3 ? 1 : 0)); }
    return k;
  }
  update(t: number, lens: THREE.Vector3, glows: GlowPoint[], visible: boolean) {
    this.root.visible = visible;
    if (!visible) return;
    const L = this.lightning(t);
    // the rockets' glare: each rocket head lights the cloud bases above / near it
    for (const c of this.clouds) {
      let red = 0;
      for (const g of glows) { const d = Math.hypot(g.p[0] - c.p.x, g.p[2] - c.p.z), dy = Math.max(30, c.p.y - g.p[1]); red += (g.r > 20 ? 1 : 0.3) * Math.exp(-d / 420) * (120 / dy); }
      red = Math.min(0.8, red * 0.3);
      c.mat.color.setRGB(0.42 + 1.1 * red + 0.8 * L, 0.44 + 0.38 * red + 0.85 * L, 0.62 + 0.06 * red + 1.0 * L);
      c.m.lookAt(lens.x, c.p.y * 0.7, lens.z);
    }
    // glare pools under the rocket heads (the brightest first)
    const heads = glows.filter((g) => g.r > 20).slice(0, this.pools.length);
    this.pools.forEach((m, i) => {
      const g = heads[i];
      m.visible = !!g;
      if (!g) return;
      const h = Math.max(10, g.p[1]), s = 16 + h * 0.5;
      m.position.set(g.p[0], 0.35, g.p[2]); m.scale.set(s, 1, s * 1.4);
      const k = 0.45 * 60 / (h + 60);
      (m.material as THREE.MeshBasicMaterial).color.setRGB(0.9 * k, 0.34 * k, 0.1 * k);
    });
    // lightning: the bolt far over the river and the whole sky flashing
    this.bolt.visible = L > 0.05;
    if (this.bolt.visible) { this.bolt.position.set(lens.x - 900, 520, lens.z - 2600); (this.bolt.material as THREE.LineBasicMaterial).opacity = L; }
    this.flash.position.copy(lens); (this.flash.material as THREE.MeshBasicMaterial).opacity = 0.55 * L;
    this.flash.visible = L > 0.01;
  }
  /** this frame's lightning glow (a big cold fill) */
  glows(t: number, at: THREE.Vector3): GlowPoint[] {
    const L = this.lightning(t);
    return L > 0.02 ? [{ p: [at.x, at.y + 600, at.z - 800], col: [1.6 * L, 1.7 * L, 2.2 * L], r: 4000 }] : [];
  }
}

/** dawn river mist: soft flat bands drifting low over the water near the fort */
export class DawnMist {
  readonly root = new THREE.Group();
  private bands: THREE.Mesh[] = [];
  constructor(fort: THREE.Vector3) {
    const tex = ctex("w_mchMist", 512, 128, (g) => {
      const gr = g.createLinearGradient(0, 0, 0, 128); gr.addColorStop(0, "rgba(255,255,255,0)"); gr.addColorStop(0.55, "rgba(255,255,255,0.75)"); gr.addColorStop(1, "rgba(255,255,255,0)");
      g.fillStyle = gr; g.fillRect(0, 0, 512, 128);
      const fx = g.createLinearGradient(0, 0, 512, 0); fx.addColorStop(0, "rgba(0,0,0,1)"); fx.addColorStop(0.15, "rgba(0,0,0,0)"); fx.addColorStop(0.85, "rgba(0,0,0,0)"); fx.addColorStop(1, "rgba(0,0,0,1)");
      g.globalCompositeOperation = "destination-out"; g.fillStyle = fx; g.fillRect(0, 0, 512, 128);
    });
    for (let i = 0; i < 10; i++) {
      const m = new THREE.Mesh(new THREE.PlaneGeometry(1, 1), new THREE.MeshBasicMaterial({ map: tex, color: new THREE.Color(1.0, 0.95, 0.9), transparent: true, opacity: 0.4, depthWrite: false, fog: false }));
      const w = 260 + hash(i, 1) * 240; m.scale.set(w, 14 + hash(i, 2) * 10, 1);
      m.position.set(fort.x + (hash(i, 3) - 0.5) * 700, 4 + hash(i, 4) * 6, fort.z + 160 + hash(i, 5) * 600);
      m.layers.set(NOINK); m.renderOrder = 4; m.frustumCulled = false; this.root.add(m); this.bands.push(m);
    }
  }
  update(t: number, lens: THREE.Vector3, visible: boolean) {
    this.root.visible = visible;
    if (!visible) return;
    this.bands.forEach((m, i) => { m.lookAt(lens.x, m.position.y, lens.z); m.position.x += 0; (m.material as THREE.MeshBasicMaterial).opacity = 0.32 + 0.1 * Math.sin(t * 0.3 + i); });
  }
}
