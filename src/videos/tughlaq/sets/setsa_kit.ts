// Shared kit for the SETS-A places (HALL and FORT; owner SETS-A). Pieces both sets use:
//  - metal(): two-tone PHONG (gold, brass, copper, iron, silver) so metals keep one painted highlight;
//  - glowMat() / noInk(): self-lit HDR colours (flames, coals, glints) on the NOINK layer (> 1 blooms);
//  - Shafts: volumetric sun shafts through openings, rebuilt from the frame's sun direction (fr.info.sun), so the
//    beams always match the shadow map. Each shaft is a unit cube carried by an AFFINE matrix (opening edges + light
//    direction); the fragment shader intersects the view ray with the cube in that space and integrates a soft
//    density (edges, fade along the light, floor clip), additive, NOINK;
//  - rounded-top merlons along a line or around a circle (Tughlaq battlements: ~0.75 x 1 m, no pointed kanguras);
//  - painting helpers (blotch, rounded rect, hex shade) and a few shared painted textures.
// Every world material still goes through lam() / twoTone() (build.ts / shade.ts).
import * as THREE from "three";
import { RoundedBoxGeometry } from "three/examples/jsm/geometries/RoundedBoxGeometry.js";
import { getStaticFiles } from "remotion";
import { V, lam, kitClone } from "../build";
import type { Kit } from "../build";
import { twoTone } from "../shade";
import { ctex, jit, rng } from "../paint";
import { NOINK } from "../ink";
import type { V3 } from "./types";

export const TAU = Math.PI * 2;
export type R = () => number;
export const U = (r: R, a: number, b: number) => a + (b - a) * r();
export const pick = <T,>(r: R, a: T[]) => a[Math.floor(r() * a.length) % a.length];
export const clamp01 = (x: number) => Math.max(0, Math.min(1, x));
export const sstep = (a: number, b: number, x: number) => { const u = clamp01((x - a) / (b - a)); return u * u * (3 - 2 * u); };
/** smootherstep 0..1 */
export const glide = (u: number) => { const x = clamp01(u); return x * x * x * (x * (6 * x - 15) + 10); };
/** ease-out with a small overshoot (lids, doors): 0 -> ~1.06 -> 1 */
export const backOut = (u: number, s = 1.4) => { const x = clamp01(u) - 1; return 1 + x * x * ((s + 1) * x + s); };

/** world matrix: translate, yaw about +y, scale */
export const mtx = (x: number, y: number, z: number, yaw = 0, sx = 1, sy = sx, sz = sx) =>
  new THREE.Matrix4().compose(V(x, y, z), new THREE.Quaternion().setFromAxisAngle(V(0, 1, 0), yaw), V(sx, sy, sz));
/** matrix from translation + euler (x, y, z order) + scale */
export const mtxE = (x: number, y: number, z: number, rx: number, ry: number, rz: number, sx = 1, sy = sx, sz = sx) =>
  new THREE.Matrix4().compose(V(x, y, z), new THREE.Quaternion().setFromEuler(new THREE.Euler(rx, ry, rz, "YXZ")), V(sx, sy, sz));

// ======================================================================================================
// materials
// ======================================================================================================
const mcache = new Map<string, THREE.Material>();
/** painted metal: two-tone Phong (the specular term survives, masked by the shadow), optional painted map */
export const metal = (key: string, color: string, o: { spec?: string; shin?: number; map?: THREE.Texture | null; side?: THREE.Side } = {}) => {
  let m = mcache.get("metal_" + key);
  if (!m) {
    m = twoTone(new THREE.MeshPhongMaterial({ color, specular: o.spec ?? "#6b5a3a", shininess: o.shin ?? 24, map: o.map ?? null, side: o.side ?? THREE.FrontSide }));
    mcache.set("metal_" + key, m);
  }
  return m;
};
/** self-lit HDR colour (linear rgb, > 1 blooms): flames, coals, glints. Put the mesh on NOINK (noInk). */
export const glowMat = (key: string, rgb: [number, number, number], o: { map?: THREE.Texture; add?: boolean; opacity?: number } = {}) => {
  let m = mcache.get("glow_" + key);
  if (!m) {
    m = new THREE.MeshBasicMaterial({ color: new THREE.Color(rgb[0], rgb[1], rgb[2]), map: o.map ?? null, fog: false, toneMapped: true,
      transparent: !!o.add || (o.opacity ?? 1) < 1, opacity: o.opacity ?? 1, depthWrite: !o.add, blending: o.add ? THREE.AdditiveBlending : THREE.NormalBlending });
    mcache.set("glow_" + key, m);
  }
  return m as THREE.MeshBasicMaterial;
};
/** move an object (and its children) to the NOINK layer */
export const noInk = <T extends THREE.Object3D>(o: T) => { o.traverse((c) => c.layers.set(NOINK)); return o; };

// ======================================================================================================
// painting helpers
// ======================================================================================================
export type G = CanvasRenderingContext2D;
export const blotch = (g: G, x: number, y: number, rad: number, sx: number, rgb: string, a: number) => {
  g.save(); g.translate(x, y); g.scale(sx, 1);
  const gr = g.createRadialGradient(0, 0, 0, 0, 0, rad);
  gr.addColorStop(0, `rgba(${rgb},${a})`); gr.addColorStop(1, `rgba(${rgb},0)`);
  g.fillStyle = gr; g.fillRect(-rad, -rad, rad * 2, rad * 2);
  g.restore();
};
export const rr = (g: G, x: number, y: number, w: number, h: number, k: number) => {
  k = Math.max(0, Math.min(k, w / 2, h / 2));
  g.beginPath(); g.moveTo(x + k, y);
  g.arcTo(x + w, y, x + w, y + h, k); g.arcTo(x + w, y + h, x, y + h, k);
  g.arcTo(x, y + h, x, y, k); g.arcTo(x, y, x + w, y, k); g.closePath();
};
/** hex colour x k (per channel, clamped) */
export const shadeHex = (hex: string, k: number) => {
  const c = new THREE.Color(hex);
  c.r = Math.min(1, c.r * k); c.g = Math.min(1, c.g * k); c.b = Math.min(1, c.b * k);
  return "#" + c.getHexString();
};
/** hex colour mixed toward another */
export const mixHex = (a: string, b: string, k: number) => "#" + new THREE.Color(a).lerp(new THREE.Color(b), k).getHexString();
export const rgba = (hex: string, a: number) => { const n = parseInt(hex.slice(1), 16); return `rgba(${(n >> 16) & 255},${(n >> 8) & 255},${n & 255},${a})`; };
export { jit };

/** 8-pointed star (two overlapped squares) path centred at (cx, cy), outer radius R */
export const star8 = (g: G, cx: number, cy: number, R: number, inner = 0.76) => {
  g.beginPath();
  for (let i = 0; i < 16; i++) {
    const a = (i / 16) * TAU - Math.PI / 2, r = i % 2 ? R * inner : R;
    const x = cx + Math.cos(a) * r, y = cy + Math.sin(a) * r;
    if (i) g.lineTo(x, y); else g.moveTo(x, y);
  }
  g.closePath();
};

// ======================================================================================================
// shared painted textures
// ======================================================================================================
/** copper / brass / gold "matcap" band for lathe pots (v runs up the profile): dark foot, bright belly band, warm top */
export const potTex = (key: string, base: string, hi: string, lo: string) => ctex("sa_pot_" + key, 64, 512, (g) => {
  const gr = g.createLinearGradient(0, 512, 0, 0);
  gr.addColorStop(0, lo); gr.addColorStop(0.18, base); gr.addColorStop(0.36, hi); gr.addColorStop(0.44, mixHex(hi, "#ffffff", 0.35));
  gr.addColorStop(0.5, hi); gr.addColorStop(0.62, base); gr.addColorStop(0.8, lo); gr.addColorStop(0.9, base); gr.addColorStop(1, hi);
  g.fillStyle = gr; g.fillRect(0, 0, 64, 512);
});
/** a dense pile of coins seen from above (heaps): overlapping discs, rims, a few bright glints; 1024 px tile */
export const coinPileTex = (key: string, cols: string[], rim: string, glint: string, px = 34) => ctex("sa_coins_" + key, 1024, 1024, (g, r) => {
  g.fillStyle = shadeHex(cols[0], 0.62); g.fillRect(0, 0, 1024, 1024);
  const n = Math.round((1024 * 1024) / (px * px) * 1.7);
  for (let i = 0; i < n; i++) {
    const x = U(r, 0, 1024), y = U(r, 0, 1024), rad = px * U(r, 0.42, 0.56), tilt = U(r, 0.45, 1), ang = U(r, 0, TAU);
    const col = jit(r, pick(r, cols), 0.08, 4, 0.1);
    for (const ox of [-1024, 0, 1024]) for (const oy of [-1024, 0, 1024]) {
      const X = x + ox, Y = y + oy;
      if (X < -px || X > 1024 + px || Y < -px || Y > 1024 + px) continue;
      g.save(); g.translate(X, Y); g.rotate(ang); g.scale(1, tilt);
      g.beginPath(); g.arc(0, 0, rad, 0, TAU); g.fillStyle = col; g.fill();
      g.lineWidth = 2.2; g.strokeStyle = rim; g.stroke();
      g.beginPath(); g.arc(0, 0, rad * 0.72, 0, TAU); g.lineWidth = 1.2; g.strokeStyle = rgba(rim, 0.55); g.stroke();
      g.beginPath(); g.arc(-rad * 0.22, -rad * 0.25, rad * 0.32, Math.PI * 1.05, Math.PI * 1.65); g.lineWidth = 2; g.strokeStyle = rgba("#fff3d6", 0.45); g.stroke();
      g.restore();
    }
  }
  for (let i = 0; i < 70; i++) { // glints
    const x = U(r, 0, 1024), y = U(r, 0, 1024), s = U(r, 4, 9);
    g.fillStyle = glint;
    g.beginPath(); g.moveTo(x, y - s); g.lineTo(x + s * 0.25, y); g.lineTo(x, y + s); g.lineTo(x - s * 0.25, y); g.closePath(); g.fill();
    g.beginPath(); g.moveTo(x - s, y); g.lineTo(x, y + s * 0.25); g.lineTo(x + s, y); g.lineTo(x, y - s * 0.25); g.closePath(); g.fill();
  }
});

// ======================================================================================================
// geometry helpers
// ======================================================================================================
const gcache = new Map<string, THREE.BufferGeometry>();
export const cachedGeo = (k: string, mk: () => THREE.BufferGeometry) => { let g = gcache.get(k); if (!g) { g = mk(); gcache.set(k, g); } return g; };
/** flat-shaded copy (crisp facets: octagonal shafts, prisms) */
export const flatGeo = (g: THREE.BufferGeometry) => { const n = g.index ? g.toNonIndexed() : g.clone(); n.deleteAttribute("normal"); n.computeVertexNormals(); return n; };

/** rounded-top merlon (tombstone profile extruded through th): width w, total height h (body + half-round cap),
 *  base at y 0, centred on x, from z -th/2 to th/2 */
export const merlonGeo = (w: number, h: number, th: number) => cachedGeo(`merlon_${w}_${h}_${th}`, () => {
  const s = new THREE.Shape(), rad = w / 2, hb = Math.max(0.05, h - rad);
  s.moveTo(-rad, 0); s.lineTo(rad, 0); s.lineTo(rad, hb);
  for (let i = 1; i < 10; i++) { const a = (i / 10) * Math.PI; s.lineTo(Math.cos(a) * rad, hb + Math.sin(a) * rad); }
  s.lineTo(-rad, hb); s.closePath();
  const g = new THREE.ExtrudeGeometry(s, { depth: th, bevelEnabled: false, curveSegments: 10, steps: 1 }).translate(0, 0, -th / 2);
  const uv = g.attributes.uv as THREE.BufferAttribute;
  for (let i = 0; i < uv.count; i++) uv.setXY(i, uv.getX(i) / 1.2, uv.getY(i) / 1.2);
  return g;
});
/** rounded merlons along the line (x0, z0) -> (x1, z1) at height y, faces along the line normal; pitch = merlon +
 *  gap. Returns the count. */
export const merlonsLine = (add: AddFn, mat: THREE.Material, x0: number, z0: number, x1: number, z1: number, y: number,
  o: { w?: number; h?: number; th?: number; pitch?: number; skip?: (x: number, z: number) => boolean } = {}) => {
  const w = o.w ?? 0.75, h = o.h ?? 1.0, th = o.th ?? 0.55, pitch = o.pitch ?? 1.3;
  const L = Math.hypot(x1 - x0, z1 - z0), n = Math.max(1, Math.round(L / pitch)), yaw = Math.atan2(-(z1 - z0), x1 - x0);
  const geo = merlonGeo(w, h, th);
  let c = 0;
  for (let i = 0; i < n; i++) {
    const t = (i + 0.5) / n, x = x0 + (x1 - x0) * t, z = z0 + (z1 - z0) * t;
    if (o.skip?.(x, z)) continue;
    add(geo, mat, mtx(x, y, z, yaw)); c++;
  }
  return c;
};
/** rounded merlons around a circle (centre cx, cz, radius R) at height y, from angle a0 to a1 (rad, 0 = +x, ccw seen
 *  from above toward -z... i.e. x = cos a, z = sin a) */
export const merlonsRing = (add: AddFn, mat: THREE.Material, cx: number, cz: number, R: number, y: number,
  o: { w?: number; h?: number; th?: number; pitch?: number; a0?: number; a1?: number } = {}) => {
  const w = o.w ?? 0.75, h = o.h ?? 1.0, th = o.th ?? 0.55, pitch = o.pitch ?? 1.3, a0 = o.a0 ?? 0, a1 = o.a1 ?? TAU;
  const n = Math.max(3, Math.round((Math.abs(a1 - a0) * R) / pitch)), geo = merlonGeo(w, h, th), full = Math.abs(a1 - a0) >= TAU - 1e-3;
  for (let i = 0; i < n; i++) {
    const a = a0 + (a1 - a0) * (full ? i / n : (i + 0.5) / n), x = cx + Math.cos(a) * R, z = cz + Math.sin(a) * R;
    add(geo, mat, mtx(x, y, z, -a + Math.PI / 2));
  }
};

// ======================================================================================================
// volumetric sun shafts
// ======================================================================================================
/** an opening the sun can shine through: corner o, edge e1 (along the opening, horizontal), edge e2 (up), and the
 *  outward normal n (light enters when the sun is on the n side) */
export type Opening = { o: V3; e1: V3; e2: V3; n: V3 };
const SHAFT_VS = /* glsl */ `
varying vec3 vU; varying vec3 vW;
void main() {
  vU = position + 0.5;
  vec4 w = modelMatrix * vec4(position, 1.0);
  vW = w.xyz;
  gl_Position = projectionMatrix * viewMatrix * w;
}`;
const SHAFT_FS = /* glsl */ `
uniform vec3 uCamU; uniform vec3 uCol; uniform float uK; uniform float uFloor; uniform float uSeed; uniform float uTime;
varying vec3 vU; varying vec3 vW;
void main() {
  vec3 ro = uCamU, rd = vU - uCamU;               // unit-cube space ray: t = 1 at this fragment
  vec3 inv = 1.0 / (rd + vec3(1e-6));
  vec3 t0 = (vec3(0.0) - ro) * inv, t1 = (vec3(1.0) - ro) * inv;
  vec3 tmn = min(t0, t1), tmx = max(t0, t1);
  float tn = max(max(tmn.x, tmn.y), max(tmn.z, 0.0));
  float tf = min(min(tmx.x, tmx.y), tmx.z);
  float dy = vW.y - cameraPosition.y;             // world y along the same ray (affine: same t)
  if (abs(dy) > 1e-5) { float tp = (uFloor - cameraPosition.y) / dy; if (dy < 0.0) tf = min(tf, tp); else tn = max(tn, tp); }
  if (tf <= tn) discard;
  float L = length(vW - cameraPosition) * (tf - tn);
  float acc = 0.0;
  for (int i = 0; i < 10; i++) {
    vec3 p = ro + rd * mix(tn, tf, (float(i) + 0.5) / 10.0);
    float ea = smoothstep(0.0, 0.1, p.x) * smoothstep(1.0, 0.9, p.x);
    float eb = smoothstep(0.0, 0.06, p.y) * smoothstep(1.0, 0.9, p.y);
    float es = smoothstep(0.0, 0.04, p.z) * (1.0 - 0.75 * p.z);
    float sx = sin(p.x * 17.0 + p.y * 4.0 + uSeed) * 0.5 + 0.5, sy = sin(p.x * 41.0 - p.y * 9.0 + uSeed * 1.7 + uTime * 0.15) * 0.5 + 0.5;
    float streak = 0.25 + 0.75 * smoothstep(0.25, 0.9, sx * 0.7 + sy * 0.3);
    acc += ea * eb * es * streak;
  }
  acc *= L / 10.0;
  gl_FragColor = vec4(uCol * (uK * acc), 1.0);
}`;
export class Shafts {
  group = new THREE.Group();
  private items: { mesh: THREE.Mesh; mat: THREE.ShaderMaterial; op: Opening; inv: THREE.Matrix4; on: boolean }[] = [];
  private key = "";
  private v = new THREE.Vector3();
  constructor(openings: Opening[], private o: { col: [number, number, number]; k: number; floor: number; maxLen: number }) {
    const geo = new THREE.BoxGeometry(1, 1, 1);
    openings.forEach((op, i) => {
      const mat = new THREE.ShaderMaterial({
        uniforms: { uCamU: { value: new THREE.Vector3() }, uCol: { value: new THREE.Vector3(...o.col) }, uK: { value: o.k }, uFloor: { value: o.floor },
          uSeed: { value: i * 1.913 }, uTime: { value: 0 } },
        vertexShader: SHAFT_VS, fragmentShader: SHAFT_FS, transparent: true, depthWrite: false, depthTest: true,
        blending: THREE.AdditiveBlending, fog: false, side: THREE.FrontSide,
      });
      const mesh = new THREE.Mesh(geo, mat);
      mesh.matrixAutoUpdate = false; mesh.frustumCulled = false; mesh.renderOrder = 6; mesh.layers.set(NOINK);
      mesh.visible = false;
      this.group.add(mesh);
      this.items.push({ mesh, mat, op, inv: new THREE.Matrix4(), on: false });
    });
  }
  /** rebuild the beams for this sun (world direction toward the sun) and aim them at the lens; gain scales them */
  update(sun: THREE.Vector3 | undefined, cam: THREE.Vector3, t: number, gain = 1) {
    if (!sun || sun.y < 0.03) { for (const it of this.items) it.mesh.visible = false; return; }
    const key = `${sun.x.toFixed(4)},${sun.y.toFixed(4)},${sun.z.toFixed(4)}`;
    if (key !== this.key) {
      this.key = key;
      const d = sun.clone().negate().normalize();
      for (const it of this.items) {
        const { o, e1, e2, n } = it.op;
        const facing = n[0] * sun.x + n[1] * sun.y + n[2] * sun.z;
        it.on = facing > 0.08;
        if (!it.on) continue;
        const top = o[1] + e2[1] - this.o.floor;
        const len = Math.min(this.o.maxLen, (top / Math.max(0.05, sun.y)) * 1.04);
        const M = new THREE.Matrix4().makeBasis(V(...e1), V(...e2), d.clone().multiplyScalar(len));
        // unit cube is centred: translate so cube corner (-.5,-.5,-.5) lands on o
        const c = V(...o).addScaledVector(V(...e1), 0.5).addScaledVector(V(...e2), 0.5).addScaledVector(d, len * 0.5);
        M.setPosition(c);
        it.mesh.matrix.copy(M); it.mesh.matrixWorldNeedsUpdate = true;
        it.inv.copy(M).invert();
        it.mat.uniforms.uK.value = this.o.k * Math.min(1, facing * 2.2);
      }
    }
    for (const it of this.items) {
      it.mesh.visible = it.on && gain > 0.001;
      if (!it.mesh.visible) continue;
      // parent transform: the set root is at the origin (sets are built around their own origin)
      const cu = this.v.copy(cam).applyMatrix4(it.inv).addScalar(0.5);
      (it.mat.uniforms.uCamU.value as THREE.Vector3).copy(cu);
      it.mat.uniforms.uTime.value = t;
      it.mat.uniforms.uCol.value.set(this.o.col[0] * gain, this.o.col[1] * gain, this.o.col[2] * gain);
      const inside = cu.x > 0 && cu.x < 1 && cu.y > 0 && cu.y < 1 && cu.z > 0 && cu.z < 1;
      const side = inside ? THREE.BackSide : THREE.FrontSide;
      if (it.mat.side !== side) { it.mat.side = side; it.mat.needsUpdate = true; }
    }
  }
  /** unit-cube -> world matrices of the beams lit by this sun (motes / dust FX can sample inside them) */
  boxes(): THREE.Matrix4[] { return this.items.filter((i) => i.on).map((i) => i.mesh.matrix.clone()); }
}

/** a painted lam() material shortcut with a cached key (map + optional double side) */
export const painted = (key: string, map: () => THREE.Texture, double = false) =>
  lam(key, () => ({ map: map(), side: double ? THREE.DoubleSide : THREE.FrontSide }));

// ======================================================================================================
// modelled forms: rounded / bevelled boxes, world-projected uvs, cloth, canopies
// ======================================================================================================
/** rounded box (RoundedBoxGeometry; seg 1 = a soft chamfer, 2 = round), centred on the origin */
export const rboxGeo = (w: number, h: number, d: number, r: number, seg = 1) =>
  cachedGeo(`rb_${w.toFixed(3)}_${h.toFixed(3)}_${d.toFixed(3)}_${r.toFixed(3)}_${seg}`, () => new RoundedBoxGeometry(w, h, d, seg, Math.max(0.001, r)));
/** world-space box-projected uvs (tile m per texture repeat): each vertex picks its dominant normal axis */
export const boxUV = (g: THREE.BufferGeometry, tile: number, off: [number, number, number] = [0, 0, 0]) => {
  const p = g.attributes.position as THREE.BufferAttribute, n = g.attributes.normal as THREE.BufferAttribute, uv = new Float32Array(p.count * 2);
  for (let i = 0; i < p.count; i++) {
    const nx = n.getX(i), ny = n.getY(i), nz = n.getZ(i), ax = Math.abs(nx), ay = Math.abs(ny), az = Math.abs(nz);
    const x = p.getX(i) + off[0], y = p.getY(i) + off[1], z = p.getZ(i) + off[2];
    let u: number, v: number;
    if (ay >= ax && ay >= az) { u = x; v = -z * Math.sign(ny || 1); }
    else if (ax >= az) { u = -z * Math.sign(nx || 1); v = y; }
    else { u = x * Math.sign(nz || 1); v = y; }
    uv[i * 2] = u / tile; uv[i * 2 + 1] = v / tile;
  }
  g.setAttribute("uv", new THREE.BufferAttribute(uv, 2));
  return g;
};
export type AddFn = (geo: THREE.BufferGeometry, mat: THREE.Material, m?: THREE.Matrix4) => void;
/** a rounded box from (x0,y0,z0) to (x1,y1,z1) in the local space of m; tile > 0: world-projected uvs */
export const rbox = (add: AddFn, mat: THREE.Material, x0: number, x1: number, y0: number, y1: number, z0: number, z1: number,
  r = 0.03, o: { m?: THREE.Matrix4; tile?: number; seg?: number } = {}) => {
  const w = Math.abs(x1 - x0), h = Math.abs(y1 - y0), d = Math.abs(z1 - z0);
  const g = rboxGeo(w, h, d, Math.min(r, w / 2, h / 2, d / 2), o.seg ?? 1).clone().translate((x0 + x1) / 2, (y0 + y1) / 2, (z0 + z1) / 2);
  if (o.m) g.applyMatrix4(o.m);
  if (o.tile) boxUV(g, o.tile);
  add(g, mat);
};
/** extruded shape with a soft bevel (frames, corbels, arches), depth along +z from 0; uv scaled by 1/tile */
export const bevelExtrude = (s: THREE.Shape, depth: number, bevel = 0.02, tile = 1, curveSegments = 6) => {
  const g = new THREE.ExtrudeGeometry(s, { depth: Math.max(0.001, depth - 2 * bevel), bevelEnabled: bevel > 0, bevelThickness: bevel, bevelSize: bevel * 0.9, bevelSegments: 2, curveSegments, steps: 1 }).translate(0, 0, bevel);
  const uv = g.attributes.uv as THREE.BufferAttribute;
  for (let i = 0; i < uv.count; i++) uv.setXY(i, uv.getX(i) / tile, uv.getY(i) / tile);
  return g;
};
/** smooth lathe (radius, height) bottom -> top with `seg` sides (8 = octagonal mouldings) */
export const latheGeo = (key: string, prof: [number, number][], seg = 24, flat = false) => cachedGeo(`lt_${key}_${seg}_${flat}`, () => {
  const g = new THREE.LatheGeometry(prof.map(([r, y]) => new THREE.Vector2(Math.max(0, r), y)), seg, seg === 8 ? Math.PI / 8 : 0);
  return flat ? flatGeo(g) : g;
});
/** hanging cloth (w wide, h tall) in the local x-y plane: top edge at y = 0, hanging to -h, `folds` vertical folds of
 *  depth `dep` (deeper toward the hem), a wavy hem, optional gather (top narrower). uv: u across, v = 1 at the top. */
export const clothGeo = (w: number, h: number, folds: number, dep: number, o: { gather?: number; hem?: number; segX?: number; segY?: number; seed?: number } = {}) => {
  const sx = o.segX ?? Math.max(8, Math.round(folds * 8)), sy = o.segY ?? 10, seed = o.seed ?? 0;
  const g = new THREE.PlaneGeometry(w, h, sx, sy).translate(0, -h / 2, 0);
  const p = g.attributes.position as THREE.BufferAttribute;
  for (let i = 0; i < p.count; i++) {
    const x = p.getX(i), y = p.getY(i), t = -y / h, u = x / w + 0.5;
    const k = 0.35 + 0.65 * t, ph = u * folds * TAU + seed;
    const z = dep * k * (Math.sin(ph) * 0.8 + 0.2 * Math.sin(ph * 2.3 + 1.7 + seed));
    const xg = x * (1 - (o.gather ?? 0) * (1 - t));
    p.setXYZ(i, xg, y + (o.hem ?? 0.04) * h * Math.cos(ph) * 0.3 * t * t, z);
  }
  g.computeVertexNormals();
  return g;
};
/** parasol canopy: N ribs, scalloped rim (cloth sags between the ribs), radius R, rise H; base (rim) at y 0.
 *  uv: u around, v from the rim (0) to the apex (1) */
export const canopyGeo = (R: number, H: number, N: number, sag = 0.06) => cachedGeo(`canopy_${R}_${H}_${N}_${sag}`, () => {
  const nr = 14, na = N * 8, pos: number[] = [], uv: number[] = [], idx: number[] = [];
  for (let i = 0; i <= nr; i++) {
    const rho = 1 - i / nr; // 1 at the rim -> 0 at the apex
    for (let j = 0; j <= na; j++) {
      const th = (j / na) * TAU, between = 0.5 - 0.5 * Math.cos(N * th); // 0 on a rib, 1 between ribs
      const rr2 = R * rho * (1 - sag * 0.35 * between * rho);
      const y = H * (1 - Math.pow(rho, 1.6)) - sag * R * between * rho * rho;
      pos.push(Math.cos(th) * rr2, y, Math.sin(th) * rr2); uv.push(j / na, i / nr);
    }
  }
  for (let i = 0; i < nr; i++) for (let j = 0; j < na; j++) {
    const a = i * (na + 1) + j, b2 = a + 1, c = a + na + 1, d = c + 1;
    idx.push(a, b2, c, b2, d, c);
  }
  const g = new THREE.BufferGeometry();
  g.setAttribute("position", new THREE.Float32BufferAttribute(pos, 3)); g.setAttribute("uv", new THREE.Float32BufferAttribute(uv, 2));
  g.setIndex(idx); g.computeVertexNormals();
  return g;
});
/** a padded cloth bolster along local x (length L, radius R): barrel body, ends gathered into cinched knots with
 *  radial gather folds; uv u along, v around */
export const bolsterGeo2 = (L: number, R: number, N = 14) => cachedGeo(`bolster2_${L}_${R}_${N}`, () => {
  const nx = 40, na = 40, pos: number[] = [], uv: number[] = [], idx: number[] = [];
  for (let i = 0; i <= nx; i++) {
    const s = i / nx, x = -L / 2 + s * L, e = Math.min(s, 1 - s) * L; // distance to the nearer end (m)
    const end = clamp01(e / (R * 0.9));
    const base = R * (0.3 + 0.7 * Math.sin((Math.PI / 2) * Math.pow(end, 0.75))) * (1 + 0.03 * Math.sin(s * Math.PI));
    const fold = 0.09 * (1 - end) * (end > 0.02 ? 1 : 0);
    for (let j = 0; j <= na; j++) {
      const th = (j / na) * TAU, r2 = base * (1 + fold * Math.cos(N * th));
      pos.push(x, Math.cos(th) * r2, Math.sin(th) * r2); uv.push(s * (L / (TAU * R)) * 2, j / na);
    }
  }
  for (let i = 0; i < nx; i++) for (let j = 0; j < na; j++) {
    const a = i * (na + 1) + j, b2 = a + 1, c = a + na + 1, d = c + 1;
    idx.push(a, c, b2, b2, c, d);
  }
  const g = new THREE.BufferGeometry();
  g.setAttribute("position", new THREE.Float32BufferAttribute(pos, 3)); g.setAttribute("uv", new THREE.Float32BufferAttribute(uv, 2));
  g.setIndex(idx); g.computeVertexNormals();
  return g;
});

// ======================================================================================================
// normal maps from painted height fields + coursed masonry (albedo + relief from ONE block layout)
// ======================================================================================================
const ncache = new Map<string, THREE.Texture>();
/** normal map (linear) from a height field drawn on a canvas (white = high), wrapping at the edges */
export const ntex = (key: string, w: number, h: number, draw: (g: G, r: R) => void, strength = 4) => {
  let t = ncache.get(key);
  if (t) return t;
  const cv = document.createElement("canvas"); cv.width = w; cv.height = h;
  const g = cv.getContext("2d", { willReadFrequently: true })!;
  g.fillStyle = "#000"; g.fillRect(0, 0, w, h);
  draw(g, rng(key.length * 977 + key.charCodeAt(0)));
  const src = g.getImageData(0, 0, w, h).data, out = g.createImageData(w, h), o = out.data;
  const H = (x: number, y: number) => src[((((y % h) + h) % h) * w + (((x % w) + w) % w)) * 4] / 255;
  for (let y = 0; y < h; y++) for (let x = 0; x < w; x++) {
    const dx = (H(x + 1, y) - H(x - 1, y)) * strength, dy = (H(x, y + 1) - H(x, y - 1)) * strength;
    const l = Math.hypot(dx, dy, 1), i = (y * w + x) * 4;
    o[i] = Math.round(((-dx / l) * 0.5 + 0.5) * 255); o[i + 1] = Math.round(((dy / l) * 0.5 + 0.5) * 255); o[i + 2] = Math.round(((1 / l) * 0.5 + 0.5) * 255); o[i + 3] = 255;
  }
  g.putImageData(out, 0, 0);
  t = new THREE.CanvasTexture(cv);
  t.colorSpace = THREE.NoColorSpace; t.wrapS = t.wrapT = THREE.RepeatWrapping; t.anisotropy = 8;
  ncache.set(key, t);
  return t;
};
export type Stone = { pts: [number, number][]; col: string; cx: number; cy: number; s: number };
/** coursed rubble / ashlar layout on an S x S canvas (wraps in x and y): courses of random heights, blocks of random
 *  widths, irregular corners (rubble) and small chinking stones in the joints */
export const masonryLayout = (S: number, r: R, o: { course: [number, number]; block: [number, number]; joint: number; irregular: number; cols: string[]; chink?: number }) => {
  const stones: Stone[] = [];
  let y = 0;
  const rows: number[] = [];
  while (y < S) { const h = U(r, o.course[0], o.course[1]); rows.push(h); y += h; }
  const k = S / y; let yy = 0;
  for (const h0 of rows) {
    const h = h0 * k; let x = U(r, 0, o.block[1]);
    const x0 = x;
    while (x < x0 + S) {
      const w = Math.min(U(r, o.block[0], o.block[1]), x0 + S - x);
      if (w < o.block[0] * 0.45) break;
      const J = o.joint, ir = o.irregular, j = () => U(r, -ir, ir);
      const pts: [number, number][] = [[x + J / 2 + j() * w * 0.12, yy + J / 2 + j() * h * 0.18], [x + w - J / 2 + j() * w * 0.12, yy + J / 2 + j() * h * 0.18],
        [x + w - J / 2 + j() * w * 0.12, yy + h - J / 2 + j() * h * 0.18], [x + J / 2 + j() * w * 0.12, yy + h - J / 2 + j() * h * 0.18]];
      stones.push({ pts, col: jit(r, pick(r, o.cols), 0.07, 4, 0.12), cx: x + w / 2, cy: yy + h / 2, s: Math.min(w, h) });
      if (o.chink && r() < o.chink) {
        const cxx = x + w + U(r, -2, 2), cyy = yy + h * U(r, 0.25, 0.75), cs = o.joint * U(r, 1.2, 2.2);
        stones.push({ pts: [[cxx - cs, cyy - cs * 0.7], [cxx + cs, cyy - cs * 0.6], [cxx + cs * 0.9, cyy + cs * 0.7], [cxx - cs * 0.8, cyy + cs * 0.6]], col: jit(r, pick(r, o.cols), 0.1, 4, 0.12), cx: cxx, cy: cyy, s: cs * 2 });
      }
      x += w;
    }
    yy += h;
  }
  return stones;
};
const stonePath = (g: G, pts: [number, number][], ox: number, oy: number, rad: number) => {
  g.beginPath();
  const n = pts.length;
  for (let i = 0; i < n; i++) {
    const a = pts[i], b2 = pts[(i + 1) % n], m0 = [(a[0] + b2[0]) / 2 + ox, (a[1] + b2[1]) / 2 + oy];
    if (i === 0) g.moveTo(m0[0], m0[1]);
    const c = pts[(i + 1) % n], d = pts[(i + 2) % n], m1 = [(c[0] + d[0]) / 2 + ox, (c[1] + d[1]) / 2 + oy];
    g.arcTo(c[0] + ox, c[1] + oy, m1[0], m1[1], rad);
  }
  g.closePath();
};
/** painted masonry: albedo (flat fields, light top lip, dark lower lip, chisel facets, specks) + a matching relief
 *  normal map from the SAME block layout. Returns { map, normal } (S px square, wraps). */
export const masonryTex = (key: string, o: { S?: number; course: [number, number]; block: [number, number]; joint: number; irregular: number; cols: string[];
  mortar: string; chink?: number; facets?: number; relief?: number; specks?: number; dirt?: number }) => {
  const S = o.S ?? 1024;
  const layout = (() => { const r = rng(key.length * 131 + key.charCodeAt(1)); return masonryLayout(S, r, { course: o.course, block: o.block, joint: o.joint, irregular: o.irregular, cols: o.cols, chink: o.chink }); })();
  const wrapDraw = (f: (ox: number, oy: number) => void) => { for (const ox of [-S, 0, S]) for (const oy of [-S, 0, S]) f(ox, oy); };
  const vis = (st: Stone, ox: number, oy: number) => !(st.cx + ox < -st.s * 3 || st.cx + ox > S + st.s * 3 || st.cy + oy < -st.s * 3 || st.cy + oy > S + st.s * 3);
  const map = ctex("sa_mas_" + key, S, S, (g, r) => {
    g.fillStyle = o.mortar; g.fillRect(0, 0, S, S);
    for (const st of layout) {
      wrapDraw((ox, oy) => {
        if (!vis(st, ox, oy)) return;
        stonePath(g, st.pts, ox, oy, st.s * 0.18); g.fillStyle = st.col; g.fill();
        g.save(); g.clip();
        if (o.facets) { // chisel facets: a lighter and a darker plane split across the face
          g.fillStyle = rgba("#ffffff", 0.05 + 0.05 * r()); g.beginPath(); g.moveTo(st.cx + ox - st.s, st.cy + oy - st.s); g.lineTo(st.cx + ox + st.s * U(r, 0.2, 1.2), st.cy + oy - st.s); g.lineTo(st.cx + ox - st.s, st.cy + oy + st.s * U(r, -0.2, 0.6)); g.fill();
          g.fillStyle = rgba("#2a1c18", 0.05 + 0.04 * r()); g.beginPath(); g.moveTo(st.cx + ox + st.s * 2, st.cy + oy + st.s * 2); g.lineTo(st.cx + ox - st.s * U(r, 0, 1), st.cy + oy + st.s * 2); g.lineTo(st.cx + ox + st.s * 2, st.cy + oy - st.s * U(r, 0, 0.8)); g.fill();
        }
        const ys = st.pts.map((p) => p[1]), top = Math.min(...ys) + oy, bot = Math.max(...ys) + oy;
        g.fillStyle = "rgba(255,248,230,0.2)"; g.fillRect(st.cx + ox - st.s * 3, top, st.s * 6, Math.max(2, (bot - top) * 0.1));
        g.fillStyle = "rgba(40,28,24,0.16)"; g.fillRect(st.cx + ox - st.s * 3, bot - Math.max(2, (bot - top) * 0.14), st.s * 6, Math.max(2, (bot - top) * 0.14));
        for (let i = 0; i < (o.specks ?? 6); i++) { g.fillStyle = r() < 0.6 ? "rgba(60,45,40,0.28)" : "rgba(255,250,235,0.32)"; g.beginPath(); g.arc(st.cx + ox + U(r, -0.4, 0.4) * st.s * 2, st.cy + oy + U(r, -0.35, 0.35) * st.s, U(r, 1, 2.5), 0, TAU); g.fill(); }
        g.restore();
      });
    }
    for (let i = 0; i < (o.dirt ?? 10); i++) blotch(g, U(r, 0, S), U(r, 0, S), U(r, S * 0.06, S * 0.18), 1.4, r() < 0.7 ? "70,55,45" : "255,245,225", U(r, 0.05, 0.1));
  });
  const normal = ntex("sa_masN_" + key, S / 2, S / 2, (g) => {
    g.save(); g.scale(0.5, 0.5);
    for (const st of layout) wrapDraw((ox, oy) => {
      if (!vis(st, ox, oy)) return;
      // pillow: dark rim -> bright centre (a soft rounded stone face)
      const gr = g.createRadialGradient(st.cx + ox, st.cy + oy, st.s * 0.08, st.cx + ox, st.cy + oy, st.s * 0.95);
      gr.addColorStop(0, "#ffffff"); gr.addColorStop(0.55, "#e8e8e8"); gr.addColorStop(1, "#8a8a8a");
      stonePath(g, st.pts, ox, oy, st.s * 0.18); g.fillStyle = gr; g.fill();
    });
    g.restore();
  }, o.relief ?? 5);
  return { map, normal };
};
/** two-tone lam() material with a painted map + relief normal map */
export const reliefMat = (key: string, tex: { map: THREE.Texture; normal: THREE.Texture }, k = 0.8, o: { side?: THREE.Side; color?: string } = {}) =>
  lam(key, () => ({ map: tex.map, normalMap: tex.normal, normalScale: new THREE.Vector2(k, k), side: o.side ?? THREE.FrontSide, color: o.color ?? "#ffffff" }));

// ======================================================================================================
// hero props: a modelled GLB when one exists at public/tughlaq/models/<name>.glb, else the procedural fallback
// ======================================================================================================
/** kit key of a hero model (world.ts loads KENNEY names from public/tughlaq/kenney/<n>.glb: "../models/x" resolves to
 *  public/tughlaq/models/x.glb) */
export const heroKey = (name: string) => `../models/${name}`;
/** the hero GLBs that exist in public/ (a set lists them in KENNEY so world.ts loads them; missing ones are skipped) */
export const heroModels = (names: readonly string[]) => {
  try {
    const have = new Set(getStaticFiles().map((f) => f.name.replace(/\\/g, "/")));
    return names.filter((n) => have.has(`tughlaq/models/${n}.glb`)).map(heroKey);
  } catch { return []; }
};
/** a hero prop at anchor m (base centre + yaw): the GLB if it was loaded (scaled to fit.h tall, base on y 0, centred on
 *  x/z, two-tone materials, casts shadows), otherwise fallback() (built around its own origin). Animated parts are
 *  found by name (findPart): GLBs must use the same node names ("lid", "doorL", "doorR"). */
export const heroProp = (kit: Kit, name: string, m: THREE.Matrix4, fit: { h: number; w?: number }, fallback: () => THREE.Object3D) => {
  const key = heroKey(name);
  let o: THREE.Object3D | null = kit[key] ? kitClone(kit, key, fit.h) : null;
  if (o) {
    let box = new THREE.Box3().setFromObject(o);
    if (fit.w) { // also fit the footprint: shrink uniformly when the model is wider than the slot
      const sz = box.getSize(new THREE.Vector3()), k = Math.min(1, fit.w / Math.max(1e-3, sz.x, sz.z));
      if (k < 1) { for (const ch of o.children) { ch.scale.multiplyScalar(k); ch.position.multiplyScalar(k); } box = new THREE.Box3().setFromObject(o); }
    }
    const c = box.getCenter(new THREE.Vector3());
    for (const ch of o.children) { ch.position.x -= c.x; ch.position.z -= c.z; ch.position.y -= box.min.y; }
    o.traverse((x) => { const mm = x as THREE.Mesh; if (mm.isMesh) { mm.castShadow = true; mm.receiveShadow = true; } });
  } else o = fallback();
  const g = new THREE.Group();
  g.name = "hero:" + name; g.userData.glb = !!kit[key];
  m.decompose(g.position, g.quaternion, g.scale);
  g.add(o);
  return g;
};
/** wrap an animated GLB part (a lid, a door leaf) in a pivot group placed on its hinge edge so that rotating the pivot
 *  swings it like a hinge whatever the modeller's origin: edge "back" = the part's min-z bottom edge (a lid hinged at
 *  the back), "x0" / "x1" = its min-x / max-x side (door leaves). Returns the pivot (or the part when not a GLB). */
export const hingePart = (hero: THREE.Object3D, part: THREE.Object3D | null, edge: "back" | "x0" | "x1") => {
  if (!part || !hero.userData.glb || !part.parent) return part;
  hero.updateMatrixWorld(true);
  const inv = new THREE.Matrix4().copy(part.parent.matrixWorld).invert();
  const box = new THREE.Box3().setFromObject(part).applyMatrix4(inv); // in the part's parent space
  const piv = new THREE.Group(); piv.name = part.name + "_hinge"; piv.rotation.order = "YXZ";
  const c = box.getCenter(new THREE.Vector3());
  piv.position.set(edge === "x0" ? box.min.x : edge === "x1" ? box.max.x : c.x, edge === "back" ? box.min.y : c.y, edge === "back" ? box.min.z : c.z);
  part.parent.add(piv); piv.updateMatrixWorld(true);
  piv.attach(part);
  return piv;
};
/** first descendant with this name (animated parts of hero props) */
export const findPart = (o: THREE.Object3D, name: string, alt: string[] = []): THREE.Object3D | null => {
  let f: THREE.Object3D | null = null;
  o.traverse((c) => { if (!f && c.name === name) f = c; });
  // GLBs: the first node whose name contains one of the alternatives (e.g. "chest_lid" for "lid")
  if (!f && alt.length) o.traverse((c) => { if (!f && alt.some((a) => c.name.toLowerCase().includes(a))) f = c; });
  return f;
};

// ======================================================================================================
// birds: a small flock of flapping silhouettes circling (NOINK, fogged like the world)
// ======================================================================================================
export class Birds {
  group = new THREE.Group();
  private geo: THREE.BufferGeometry;
  constructor(private n: number, private c: V3, private rad: number, private hgt: number, private size = 0.9, col = "#4a3a44", private seed = 1) {
    this.geo = new THREE.BufferGeometry();
    this.geo.setAttribute("position", new THREE.BufferAttribute(new Float32Array(n * 6 * 3 * 3), 3));
    const m = new THREE.Mesh(this.geo, new THREE.MeshBasicMaterial({ color: col, side: THREE.DoubleSide, fog: true }));
    m.frustumCulled = false; m.layers.set(NOINK);
    this.group.add(m);
  }
  update(t: number) {
    const a = this.geo.attributes.position as THREE.BufferAttribute, arr = a.array as Float32Array;
    let o = 0;
    const put = (x: number, y: number, z: number) => { arr[o++] = x; arr[o++] = y; arr[o++] = z; };
    for (let i = 0; i < this.n; i++) {
      const h1 = Math.sin(i * 12.9898 + this.seed * 78.233) * 43758.5453, h = h1 - Math.floor(h1);
      const r2 = this.rad * (0.55 + 0.45 * h), sp = (0.08 + 0.05 * h) * (i % 2 ? 1 : -1), ang = h * TAU + t * sp;
      const x = this.c[0] + Math.cos(ang) * r2, z = this.c[2] + Math.sin(ang) * r2 * 0.6, y = this.c[1] + this.hgt * (0.7 + 0.3 * Math.sin(h * 9 + t * 0.4));
      const dx = -Math.sin(ang) * Math.sign(sp), dz = Math.cos(ang) * 0.6 * Math.sign(sp), dl = Math.hypot(dx, dz) || 1;
      const fx = dx / dl, fz = dz / dl, sx = -fz, sz = fx;
      const s = this.size * (0.8 + 0.4 * h), wy = Math.sin(t * (7 + 3 * h) + h * 20) * 0.45 * s, tip = s;
      for (const sd of [-1, 1]) {
        put(x + fx * 0.18 * s, y, z + fz * 0.18 * s); put(x - fx * 0.12 * s, y, z - fz * 0.12 * s); put(x + sx * sd * tip, y + wy, z + sz * sd * tip);
        put(x + sx * sd * tip * 0.5, y + wy * 0.6 + 0.04 * s, z + sz * sd * tip * 0.5); put(x - fx * 0.05 * s, y, z - fz * 0.05 * s); put(x + sx * sd * tip, y + wy, z + sz * sd * tip);
      }
      put(x + fx * 0.3 * s, y, z + fz * 0.3 * s); put(x - fx * 0.25 * s + sx * 0.06 * s, y, z - fz * 0.25 * s + sz * 0.06 * s); put(x - fx * 0.25 * s - sx * 0.06 * s, y, z - fz * 0.25 * s - sz * 0.06 * s);
      put(x - fx * 0.25 * s, y, z - fz * 0.25 * s); put(x - fx * 0.42 * s + sx * 0.1 * s, y, z - fz * 0.42 * s + sz * 0.1 * s); put(x - fx * 0.42 * s - sx * 0.1 * s, y, z - fz * 0.42 * s - sz * 0.1 * s);
    }
    a.needsUpdate = true;
  }
}

// ======================================================================================================
// muted painterly vegetation (neem, acacia, thorn scrub): clustered smooth lobes with a clumpy leaf paint
// ======================================================================================================
const leafPaint = (key: string, base: string) => ctex("sa_leaf_" + key, 256, 128, (g, r) => {
  const c = new THREE.Color(base), top = "#" + c.clone().offsetHSL(0.01, 0.02, 0.07).getHexString(), bot = "#" + c.clone().offsetHSL(-0.01, -0.02, -0.08).getHexString();
  const gr = g.createLinearGradient(0, 0, 0, 128); gr.addColorStop(0, top); gr.addColorStop(0.45, base); gr.addColorStop(1, bot);
  g.fillStyle = gr; g.fillRect(0, 0, 256, 128);
  for (let k = 0; k < 60; k++) {
    const x = r() * 256, y = 8 + r() * 112, rad = 4 + r() * 8, light = y < 60 ? r() < 0.7 : r() < 0.25;
    for (const ox of [-256, 0, 256]) { g.strokeStyle = light ? "rgba(235,240,190,0.22)" : "rgba(20,40,20,0.22)"; g.lineWidth = 2.2; g.beginPath(); g.arc(x + ox, y + rad * 0.6, rad, Math.PI * 1.15, Math.PI * 1.85); g.stroke(); }
  }
});
/** leaf materials per palette name: neem (deep muted green), dry (dusty olive scrub), acacia (grey-green) */
export const leafMat = (pal: "neem" | "dry" | "acacia", i = 0) => {
  const cols = pal === "neem" ? ["#5c8446", "#4f7840", "#678e4c"] : pal === "acacia" ? ["#7c8c58", "#6f8250", "#869462"] : ["#8a8a58", "#7c8050", "#959261"];
  const c = cols[i % cols.length];
  return lam(`sa_leafM_${pal}_${i % 3}`, () => ({ map: leafPaint(pal + (i % 3), c) }));
};
const lobe = (q: number) => cachedGeo("sa_lobe" + q, () => new THREE.SphereGeometry(1, [18, 12, 8][q], [12, 9, 6][q]));
/** a tree / bush: kind "round" (neem), "umbrella" (acacia / khejri: flat crown on a leaning trunk), "bush" (scrub);
 *  base at (x, y, z), height h; q = lobe detail (0 near .. 2 far) */
export const tree = (add: AddFn, kind: "round" | "umbrella" | "bush", x: number, y: number, z: number, h: number, seed: number, pal: "neem" | "dry" | "acacia" = "neem", q = 0) => {
  const r = rng(Math.abs(Math.floor(seed * 7919)) % 100000 + 11), Ur = (a: number, b2: number) => a + (b2 - a) * r();
  const bark = lam("sa_bark", () => ({ color: "#6e5040" })), L = () => leafMat(pal, Math.floor(r() * 3));
  const put = (px: number, py: number, pz: number, rad: number, sy = 0.9) => add(lobe(q), L(), new THREE.Matrix4().compose(V(x + px, y + py, z + pz), new THREE.Quaternion().setFromAxisAngle(V(0, 1, 0), r() * TAU), V(rad, rad * sy, rad)));
  if (kind === "bush") {
    put(0, 0.42 * h, 0, 0.52 * h, 0.8);
    for (let i = 0; i < 4; i++) { const a = (i / 4) * TAU + r(); put(Math.cos(a) * 0.42 * h, 0.3 * h, Math.sin(a) * 0.42 * h, Ur(0.32, 0.4) * h, 0.75); }
    return;
  }
  const lean = kind === "umbrella" ? Ur(-0.25, 0.25) : 0, th = (kind === "umbrella" ? 0.62 : 0.5) * h;
  const trunk = new THREE.CylinderGeometry(0.035 * h, 0.06 * h, th, 8, 1, true).translate(0, th / 2, 0);
  add(trunk, bark, new THREE.Matrix4().compose(V(x, y - 0.1, z), new THREE.Quaternion().setFromEuler(new THREE.Euler(0, 0, lean)), V(1, 1, 1)));
  const tx = x - Math.sin(lean) * th, ty = y + Math.cos(lean) * th;
  if (kind === "umbrella") {
    for (let i = 0; i < 7; i++) { const a = (i / 7) * TAU + r(), d = Ur(0.15, 0.42) * h; add(lobe(q), L(), new THREE.Matrix4().compose(V(tx + Math.cos(a) * d, ty + Ur(-0.02, 0.06) * h, z + Math.sin(a) * d), new THREE.Quaternion(), V(Ur(0.22, 0.3) * h, Ur(0.08, 0.12) * h, Ur(0.22, 0.3) * h))); }
    add(lobe(q), L(), new THREE.Matrix4().compose(V(tx, ty + 0.06 * h, z), new THREE.Quaternion(), V(0.3 * h, 0.12 * h, 0.3 * h)));
    return;
  }
  put(tx - x, ty - y + 0.12 * h, 0, 0.27 * h);
  for (let i = 0; i < 5; i++) { const a = (i / 5) * TAU + r(); put(tx - x + Math.cos(a) * 0.2 * h, ty - y + Ur(0.02, 0.1) * h, Math.sin(a) * 0.2 * h, Ur(0.17, 0.22) * h); }
  put(tx - x, ty - y + 0.28 * h, 0, 0.18 * h);
};

// ======================================================================================================
// arches
// ======================================================================================================
/** pointed arch intrados (two arcs) from (x0, y0) to (x1, y0) rising `rise` above the springing (rise >= span / 2) */
export const pointedArch = (x0: number, x1: number, y0: number, rise: number, seg = 24): [number, number][] => {
  const w = x1 - x0, h = Math.max(rise, w / 2 + 1e-3), rad = (w * w / 4 + h * h) / w, cL = x0 + rad, cR = x1 - rad;
  const aTop = Math.atan2(h, (x0 + x1) / 2 - cL), out: [number, number][] = [];
  for (let i = 0; i <= seg; i++) {
    const s = i / seg;
    if (s <= 0.5) { const a = Math.PI + (aTop - Math.PI) * (s / 0.5); out.push([cL + rad * Math.cos(a), y0 + rad * Math.sin(a)]); }
    else { const a = (Math.PI - aTop) * ((1 - s) / 0.5); out.push([cR + rad * Math.cos(a), y0 + rad * Math.sin(a)]); }
  }
  return out;
};
/** a pointed-arch frame band (outer arch minus inner arch, down to y = base) as a Shape */
export const archFrameShape = (half: number, band: number, base: number, spring: number, rise: number) => {
  const inner = pointedArch(-half, half, spring, rise, 28), outer = pointedArch(-half - band, half + band, spring, rise + band, 28);
  const s = new THREE.Shape(); s.moveTo(-half - band, base); for (const [x, y] of outer) s.lineTo(x, y); s.lineTo(half + band, base); s.lineTo(half, base);
  for (let i = inner.length - 1; i >= 0; i--) s.lineTo(inner[i][0], inner[i][1]);
  s.lineTo(-half, base); s.closePath();
  return s;
};
/** a pointed-arch opening (filled) as a Shape */
export const archShape = (half: number, base: number, spring: number, rise: number) => {
  const s = new THREE.Shape(); s.moveTo(-half, base); for (const [x, y] of pointedArch(-half, half, spring, rise, 28)) s.lineTo(x, y); s.lineTo(half, base); s.closePath();
  return s;
};
