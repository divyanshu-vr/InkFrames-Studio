// SETS-WORLD shared kit (owner SETS-WORLD): the small helpers every SETS-WORLD place uses (chart, kitchen, seringa,
// woolwich, mchenry, stadium; the sea has its own engine in sea/). Materials always go through lam() (LOOK shading,
// lamp GLOW, ink); self-lit things are unlit HDR colours on NOINK (glowMat). Pure builders: geometry and textures are
// made once at build time, animated parts are plain meshes the set moves in update() as a pure function of story time.
import * as THREE from "three";
import { mergeGeometries } from "three/examples/jsm/utils/BufferGeometryUtils.js";
import { lam, SURF, latheProfile } from "../build";
import type { LamParams } from "../build";
import { ctex } from "../paint";
import { NOINK } from "../ink";
import type { Surf } from "../shade";
import { glowMat, noInk } from "./setsa_kit";

export { glowMat, noInk, SURF };
export const TAU = Math.PI * 2;
export const V = (x: number, y: number, z: number) => new THREE.Vector3(x, y, z);
export const clamp01 = (x: number) => Math.min(1, Math.max(0, x));
export const sstep = (a: number, b: number, x: number) => { const t = clamp01((x - a) / (b - a)); return t * t * (3 - 2 * t); };
export const lerp = (a: number, b: number, k: number) => a + (b - a) * k;
/** overshooting ease (0 -> 1 with a little bounce past 1) */
export const backOut = (u: number, s = 1.6) => { const x = clamp01(u) - 1; return 1 + x * x * ((s + 1) * x + s); };
/** damped spring settle 0 -> 1 (k: frequency, d: damping) */
export const springIn = (u: number, k = 9, d = 4.5) => (u <= 0 ? 0 : 1 - Math.exp(-d * u) * Math.cos(k * u));
/** seeded 0..1 hash (deterministic) */
export const hash = (i: number, s = 0) => { const v = Math.sin(i * 127.1 + s * 311.7) * 43758.5453; return v - Math.floor(v); };
/** smooth 1D value noise (deterministic) */
export const noise1 = (x: number, s = 0) => { const i = Math.floor(x), f = x - i, u = f * f * (3 - 2 * f); return lerp(hash(i, s), hash(i + 1, s), u) * 2 - 1; };

/** translate + Euler (YXZ) + scale */
export const TRS = (x: number, y: number, z: number, rx = 0, ry = 0, rz = 0, sx = 1, sy = sx, sz = sx) =>
  new THREE.Matrix4().compose(V(x, y, z), new THREE.Quaternion().setFromEuler(new THREE.Euler(rx, ry, rz, "YXZ")), V(sx, sy, sz));

// ---------------- materials ----------------
/** a LOOK v2 world material (cached by key) */
export const wm = (key: string, color: string, surf: Surf = SURF.paint, extra: LamParams = {}) => lam("w_" + key, () => ({ color, ...extra }), surf);
/** a painted LOOK v2 material (map made once) */
export const wmap = (key: string, map: () => THREE.Texture, surf: Surf = SURF.paint, extra: LamParams = {}) =>
  lam("w_" + key, () => ({ map: map(), ...extra }), surf);

// ---------------- meshes ----------------
export type MeshOpts = { cast?: boolean; recv?: boolean; noink?: boolean; m?: THREE.Matrix4; order?: number; name?: string };
/** a mesh added to a parent (the animated parts; static geometry goes through a Batch) */
export const addMesh = (parent: THREE.Object3D, geo: THREE.BufferGeometry, mat: THREE.Material, o: MeshOpts = {}) => {
  const m = new THREE.Mesh(geo, mat);
  m.castShadow = o.cast ?? true; m.receiveShadow = o.recv ?? true;
  if (o.m) m.applyMatrix4(o.m);
  if (o.noink) m.layers.set(NOINK);
  if (o.order !== undefined) m.renderOrder = o.order;
  if (o.name) m.name = o.name;
  parent.add(m);
  return m;
};
/** merge geometries that may differ in attributes (keeps position / normal / uv; uv filled with 0 when missing) */
export const merge = (list: THREE.BufferGeometry[]) => {
  const norm = list.map((g0) => {
    const g = g0.index ? g0.toNonIndexed() : g0.clone();
    if (!g.attributes.normal) g.computeVertexNormals();
    if (!g.attributes.uv) g.setAttribute("uv", new THREE.Float32BufferAttribute(new Float32Array(g.attributes.position.count * 2), 2));
    for (const k of Object.keys(g.attributes)) if (k !== "position" && k !== "normal" && k !== "uv") g.deleteAttribute(k);
    return g;
  });
  return mergeGeometries(norm, false)!;
};
/** a cylinder between two points (axis a -> b), radii ra at a and rb at b */
export const rod = (a: THREE.Vector3, b: THREE.Vector3, ra: number, rb = ra, seg = 12, caps = true) => {
  const d = b.clone().sub(a), len = d.length();
  const g = new THREE.CylinderGeometry(rb, ra, len, seg, 1, !caps);
  g.translate(0, len / 2, 0);
  g.applyQuaternion(new THREE.Quaternion().setFromUnitVectors(V(0, 1, 0), d.normalize()));
  g.translate(a.x, a.y, a.z);
  return g;
};
/** a tube along a smooth curve through points */
export const tubeThrough = (pts: THREE.Vector3[], r: number, seg = 24, rad = 6, closed = false) =>
  new THREE.TubeGeometry(new THREE.CatmullRomCurve3(pts, closed), seg, r, rad, closed);
/** lathe from (radius, y) pairs (three's analytic normals: walk the profile bottom -> out -> up -> in -> top for
 *  outward faces; a recomputed normal would smear into wedges at the poles); arc = [phiStart, phiLength] for a
 *  partial lathe (cutaways); uv: u around 0..1, v along the profile index 0..1 */
export const lathe = (pts: [number, number][], seg = 32, arc?: [number, number]) =>
  new THREE.LatheGeometry(pts.map(([r, y]) => new THREE.Vector2(Math.max(0, r), y)), seg, arc ? arc[0] : 0, arc ? arc[1] : TAU);
/** the old latheProfile (arc-length v in metres, recomputed normals): only for open profiles without poles */
export const latheM = (pts: [number, number][], seg = 32, tileV = 1) => latheProfile(pts, seg, tileV);

// ---------------- painted textures shared by several places ----------------
/** pine planks (crates): pale resinous boards with dark grain lines and knots; 1 repeat = 1 board width x 1 m */
export const pineTex = (key = "pine", base = "#c8a16a") => ctex("w_pine_" + key + base, 512, 512, (g, r) => {
  g.fillStyle = base; g.fillRect(0, 0, 512, 512);
  for (let i = 0; i < 70; i++) {
    const x = r() * 512, w = 1 + r() * 2.5, a = 0.08 + r() * 0.16;
    g.strokeStyle = `rgba(120,78,34,${a})`; g.lineWidth = w; g.beginPath(); g.moveTo(x, 0);
    for (let y = 0; y <= 512; y += 32) g.lineTo(x + Math.sin(y * 0.013 + i) * 6, y);
    g.stroke();
  }
  for (let k = 0; k < 3; k++) {
    const x = r() * 512, y = r() * 512, rr = 8 + r() * 10;
    const gr = g.createRadialGradient(x, y, 1, x, y, rr * 2.2); gr.addColorStop(0, "rgba(96,58,24,0.85)"); gr.addColorStop(0.4, "rgba(130,84,40,0.4)"); gr.addColorStop(1, "rgba(130,84,40,0)");
    g.fillStyle = gr; g.beginPath(); g.ellipse(x, y, rr * 1.2, rr * 2.4, 0, 0, TAU); g.fill();
  }
  g.fillStyle = "rgba(255,240,210,0.07)"; for (let i = 0; i < 40; i++) g.fillRect(r() * 512, r() * 512, 2, 40 + r() * 80);
});
/** the Board of Ordnance BROAD ARROW (a period British-government property mark: a vertical shaft between two
 *  slanted barbs, the "crow's foot"), stencilled black on a board: draw centred at (cx, cy) with height h */
export const broadArrow = (g: CanvasRenderingContext2D, cx: number, cy: number, h: number, col = "rgba(22,18,16,0.92)") => {
  const w = h * 0.16;
  g.save(); g.fillStyle = col;
  // shaft
  g.fillRect(cx - w / 2, cy - h * 0.5, w, h);
  // barbs: from the top point down and out, like a ^ over the shaft
  const barb = (sx: number) => {
    g.beginPath();
    g.moveTo(cx, cy - h * 0.52);
    g.lineTo(cx + sx * h * 0.42, cy + h * 0.02);
    g.lineTo(cx + sx * (h * 0.42 - w * 1.05), cy + h * 0.08);
    g.lineTo(cx, cy - h * 0.52 + w * 1.6);
    g.closePath(); g.fill();
  };
  barb(-1); barb(1);
  g.restore();
};
/** a stencil-paint overspray look: draw the shape, then knock a few specks out of it */
export const speckle = (g: CanvasRenderingContext2D, r: () => number, x: number, y: number, w: number, h: number, n = 200, col = "rgba(200,170,120,0.5)") => {
  g.fillStyle = col; for (let i = 0; i < n; i++) g.fillRect(x + r() * w, y + r() * h, 1 + r() * 2, 1 + r() * 2);
};

/** a pine crate (Board of Ordnance, 1799): planked box with battens, rope handles and the broad arrow on its side.
 *  Returns geometries for the box + lid in local space (base centre at the origin; lid pivot along its back edge) */
export const crateTex = (key: string, o: { arrow?: boolean; text?: string; base?: string } = {}) => ctex("w_crate_" + key, 1024, 512, (g, r) => {
  const base = o.base ?? "#c8a16a";
  g.fillStyle = base; g.fillRect(0, 0, 1024, 512);
  // boards (4 horizontal) with seams, grain and nail heads
  for (let k = 0; k < 4; k++) {
    const y = k * 128, tone = 0.92 + r() * 0.12;
    g.fillStyle = `rgba(${Math.round(200 * tone)},${Math.round(160 * tone)},${Math.round(104 * tone)},0.55)`; g.fillRect(0, y, 1024, 128);
    for (let i = 0; i < 26; i++) {
      g.strokeStyle = `rgba(120,78,34,${0.08 + r() * 0.14})`; g.lineWidth = 1 + r() * 2; g.beginPath();
      const yy = y + 8 + r() * 112; g.moveTo(0, yy);
      for (let x = 0; x <= 1024; x += 64) g.lineTo(x, yy + Math.sin(x * 0.01 + i) * 3);
      g.stroke();
    }
    g.fillStyle = "rgba(60,36,16,0.85)"; g.fillRect(0, y, 1024, 4);
  }
  // corner battens (darker, end-grain edged)
  for (const x of [0, 1024 - 70]) { g.fillStyle = "rgba(150,104,56,0.9)"; g.fillRect(x, 0, 70, 512); g.fillStyle = "rgba(60,36,16,0.7)"; g.fillRect(x + (x ? 0 : 66), 0, 4, 512); }
  g.fillStyle = "#3a2a1c"; for (const x of [35, 989]) for (let y = 30; y < 512; y += 64) { g.beginPath(); g.arc(x, y, 5, 0, TAU); g.fill(); }
  if (o.arrow !== false) { broadArrow(g, 512, o.text ? 210 : 256, o.text ? 220 : 300); speckle(g, r, 400, 80, 224, 300, 160); }
  if (o.text) {
    g.fillStyle = "rgba(22,18,16,0.9)"; g.font = "bold 74px 'Courier New', monospace"; g.textAlign = "center"; g.textBaseline = "middle";
    g.fillText(o.text, 512, 420);
    speckle(g, r, 140, 380, 744, 80, 260);
  }
  g.fillStyle = "rgba(255,240,210,0.06)"; for (let i = 0; i < 60; i++) g.fillRect(r() * 1024, r() * 512, 3, 30 + r() * 60);
});
/** crate box + lid geometry (w x d footprint, h tall; uv: the side texture spans each side face) */
export const crateGeo = (w: number, d: number, h: number) => {
  const box = new THREE.BoxGeometry(w, h * 0.9, d); box.translate(0, h * 0.45, 0);
  const lid = new THREE.BoxGeometry(w + 0.02, h * 0.1, d + 0.02); lid.translate(0, h * 0.95, 0);              // closed, in place
  // the same lid with its origin on the hinge line (the back top edge): place it at (0, 0.9 h, -d / 2) and rotate x
  const lidHinged = new THREE.BoxGeometry(w + 0.02, h * 0.1, d + 0.02); lidHinged.translate(0, h * 0.05, d / 2 + 0.01);
  return { box, lid, lidHinged };
};

/** rope / cord: a twisted look (stripes) for tubes; 1 repeat around x 8 along */
export const ropeTex = (base = "#b08a55", dark = "#6e5232") => ctex("w_rope_" + base + dark, 128, 256, (g) => {
  g.fillStyle = base; g.fillRect(0, 0, 128, 256);
  g.strokeStyle = dark; g.lineWidth = 9;
  for (let k = -4; k < 12; k++) { g.beginPath(); g.moveTo(0, k * 32); g.lineTo(128, k * 32 + 48); g.stroke(); }
  g.strokeStyle = "rgba(255,240,200,0.25)"; g.lineWidth = 3;
  for (let k = -4; k < 12; k++) { g.beginPath(); g.moveTo(0, k * 32 + 12); g.lineTo(128, k * 32 + 60); g.stroke(); }
});

// ---------------- flags (cloth) ----------------
/** the 15-star, 15-stripe US flag of 1795-1818 (the Fort McHenry garrison flag, 30 x 42 ft): 8 stripes deep canton
 *  (16 ft) half the fly long (21 ft), 15 stars in five staggered rows of three. Colours VISUAL_REFS §3f. */
export const flag15Tex = () => ctex("w_flag15", 1344, 960, (g, r) => {
  const W = 1344, H = 960, sh = H / 15;
  for (let i = 0; i < 15; i++) { g.fillStyle = i % 2 ? "#f2efe6" : "#b22234"; g.fillRect(0, Math.round(i * sh), W, Math.ceil(sh) + 1); }
  const cw = W * 0.5, ch = sh * 8;
  g.fillStyle = "#2b3a67"; g.fillRect(0, 0, cw, ch);
  // five rows of three, staggered (measured on the 1873 photograph, fm_04, mirrored back to the hoist side)
  for (let row = 0; row < 5; row++) for (let c = 0; c < 3; c++) {
    const x = cw * ((row % 2 ? 0.27 : 0.1) + 0.32 * c), y = ch * (0.13 + 0.18 * row);
    star5(g, x, y, ch * 0.066, "#f2efe6");
  }
  // wool bunting: a faint weave and seams between the stripes
  g.globalAlpha = 0.07; for (let i = 0; i < 1600; i++) { g.fillStyle = r() < 0.5 ? "#000" : "#fff"; g.fillRect(r() * W, r() * H, 2, 2); }
  g.globalAlpha = 1;
  g.fillStyle = "rgba(0,0,0,0.12)"; for (let i = 1; i < 15; i++) g.fillRect(0, Math.round(i * sh) - 1, W, 2);
});
/** today's 50-star, 13-stripe flag (the stadium field flag) */
export const flag50Tex = () => ctex("w_flag50", 1900, 1000, (g) => {
  const W = 1900, H = 1000, sh = H / 13;
  for (let i = 0; i < 13; i++) { g.fillStyle = i % 2 ? "#f4f2ee" : "#b31942"; g.fillRect(0, Math.round(i * sh), W, Math.ceil(sh) + 1); }
  const cw = W * 0.4, ch = sh * 7;
  g.fillStyle = "#0a3161"; g.fillRect(0, 0, cw, ch);
  for (let row = 0; row < 9; row++) {
    const n = row % 2 ? 5 : 6;
    for (let c = 0; c < n; c++) {
      const x = cw * ((row % 2 ? c * 2 + 2 : c * 2 + 1) / 12), y = ch * ((row + 1) / 10);
      star5(g, x, y, ch * 0.031, "#f4f2ee");
    }
  }
});
/** a five-pointed star */
export const star5 = (g: CanvasRenderingContext2D, cx: number, cy: number, R: number, col: string) => {
  g.fillStyle = col; g.beginPath();
  for (let k = 0; k < 10; k++) {
    const a = -Math.PI / 2 + (k * Math.PI) / 5, rr = k % 2 ? R * 0.382 : R;
    if (k) g.lineTo(cx + Math.cos(a) * rr, cy + Math.sin(a) * rr); else g.moveTo(cx + Math.cos(a) * rr, cy + Math.sin(a) * rr);
  }
  g.closePath(); g.fill();
};

/** a CPU cloth flag on a pole (the ship flags' method, sea/shipkit.ts: the ink / AO pass renders normals with an
 *  override material that cannot see vertex-shader displacement, so cloth is deformed on the CPU every frame).
 *  hoist = the top of the hoist edge (world), fly = horizontal unit direction the flag flies, w x h (m).
 *  Pure function of t. */
export class ClothFlag {
  readonly mesh: THREE.Mesh;
  private base: Float32Array; private S: Float32Array; private T: Float32Array;
  private side: THREE.Vector3; private fly: THREE.Vector3;
  constructor(hoist: THREE.Vector3, fly: THREE.Vector3, readonly w: number, readonly h: number, tex: THREE.Texture,
    readonly o: { nw?: number; nh?: number; amp?: number; speed?: number; droop?: number; ph?: number; key?: string } = {}) {
    const nw = o.nw ?? 28, nh = o.nh ?? 20;
    this.fly = fly.clone().setY(0).normalize();
    this.side = V(0, 1, 0).cross(this.fly).normalize();
    const n = (nw + 1) * (nh + 1), pos = new Float32Array(n * 3), uv = new Float32Array(n * 2), S = new Float32Array(n), T = new Float32Array(n), idx: number[] = [];
    for (let j = 0; j <= nh; j++) for (let i = 0; i <= nw; i++) {
      const s = i / nw, t = j / nh, k = j * (nw + 1) + i;
      const p = hoist.clone().addScaledVector(this.fly, s * w).add(V(0, -t * h, 0));
      pos.set([p.x, p.y, p.z], k * 3); uv.set([s, 1 - t], k * 2); S[k] = s; T[k] = t;
    }
    for (let j = 0; j < nh; j++) for (let i = 0; i < nw; i++) { const p = j * (nw + 1) + i, q = p + nw + 1; idx.push(p, q, p + 1, p + 1, q, q + 1); }
    const g = new THREE.BufferGeometry();
    g.setAttribute("position", new THREE.BufferAttribute(pos.slice(), 3)); g.setAttribute("uv", new THREE.BufferAttribute(uv, 2));
    g.setIndex(idx); g.computeVertexNormals();
    this.base = pos; this.S = S; this.T = T;
    this.mesh = new THREE.Mesh(g, lam("w_flagcloth_" + (o.key ?? tex.uuid), () => ({ map: tex, side: THREE.DoubleSide }), { rough: 0.92, sheen: 0.4, wrap: 0.2 }));
    this.mesh.castShadow = true; this.mesh.receiveShadow = true; this.mesh.frustumCulled = false;
  }
  update(t: number, gust = 1) {
    const pa = this.mesh.geometry.attributes.position as THREE.BufferAttribute, p = pa.array as Float32Array;
    const amp = (this.o.amp ?? 0.16) * gust, sp = this.o.speed ?? 2.6, droop = this.o.droop ?? 0.08, ph = this.o.ph ?? 0;
    const W = this.w, H = this.h;
    for (let k = 0; k < this.S.length; k++) {
      const s = this.S[k], tt = this.T[k];
      // a travelling wave from the hoist to the fly, growing toward the fly; a second faster ripple; the fly end droops
      const wave = Math.sin(t * sp - s * 6.2 + ph + tt * 0.9) * (0.25 + s) + 0.35 * Math.sin(t * sp * 1.9 - s * 11 + tt * 2.4 + ph * 1.7) * s * s;
      const d = amp * W * 0.22 * wave;
      const fall = droop * H * s * s * (0.6 + 0.4 * Math.sin(t * 0.7 + ph));
      const pull = -0.04 * W * s * s * (1 - Math.cos(t * sp - s * 6.2 + ph)) * 0.5; // the fly end shortens a little in the troughs
      p[k * 3] = this.base[k * 3] + this.side.x * d + this.fly.x * pull;
      p[k * 3 + 1] = this.base[k * 3 + 1] - fall;
      p[k * 3 + 2] = this.base[k * 3 + 2] + this.side.z * d + this.fly.z * pull;
    }
    pa.needsUpdate = true; this.mesh.geometry.computeVertexNormals();
  }
}

/** an ink-free emissive card (unlit HDR, additive): glare patches, phone lights, light pools */
export const glowCard = (key: string, rgb: [number, number, number], tex: THREE.Texture) => {
  const m = glowMat(key, rgb, { map: tex, add: true });
  m.depthWrite = false;
  return m;
};
/** a soft round radial texture (white centre -> transparent edge) */
export const softDot = (key = "dot", hard = 0.15) => ctex("w_softdot_" + key + hard, 128, 128, (g) => {
  const gr = g.createRadialGradient(64, 64, 0, 64, 64, 64);
  gr.addColorStop(0, "rgba(255,255,255,1)"); gr.addColorStop(hard, "rgba(255,255,255,0.85)"); gr.addColorStop(0.5, "rgba(255,255,255,0.25)"); gr.addColorStop(1, "rgba(255,255,255,0)");
  g.fillStyle = gr; g.fillRect(0, 0, 128, 128);
});

/** put a whole object tree on NOINK */
export const noInkAll = (o: THREE.Object3D) => noInk(o);

// ---------------- South Indian temple tower (gopuram): Seringapatam's Ranganatha, the Madras skyline ----------------
/** a stucco tier facade: pilasters, little horseshoe niches (kudu), a cornice shadow; tinted per call */
export const gopuramTierTex = (base: string, shadow: string) => ctex("w_gopTier_" + base + shadow, 512, 256, (g, r) => {
  g.fillStyle = base; g.fillRect(0, 0, 512, 256);
  for (let i = 0; i < 400; i++) { g.fillStyle = `rgba(0,0,0,${0.02 + r() * 0.04})`; g.fillRect(r() * 512, r() * 256, 2 + r() * 8, 1 + r() * 3); }
  // cornice band (top) with its shadow, a plinth band (bottom)
  g.fillStyle = shadow; g.fillRect(0, 26, 512, 16); g.fillStyle = "rgba(255,255,255,0.18)"; g.fillRect(0, 0, 512, 24);
  g.fillStyle = "rgba(0,0,0,0.18)"; g.fillRect(0, 226, 512, 30);
  // pilasters + niches: 4 bays per repeat
  for (let k = 0; k < 4; k++) {
    const x = k * 128;
    g.fillStyle = "rgba(0,0,0,0.16)"; g.fillRect(x + 4, 50, 14, 176); g.fillRect(x + 110, 50, 14, 176);
    g.fillStyle = "rgba(255,255,255,0.14)"; g.fillRect(x + 2, 50, 4, 176);
    // the niche: a dark recess with a horseshoe arch over it
    g.fillStyle = shadow; g.beginPath(); g.moveTo(x + 40, 222); g.lineTo(x + 40, 120); g.arc(x + 64, 120, 24, Math.PI, 0); g.lineTo(x + 88, 222); g.closePath(); g.fill();
    g.strokeStyle = "rgba(255,255,255,0.3)"; g.lineWidth = 4; g.beginPath(); g.arc(x + 64, 112, 34, Math.PI * 1.05, Math.PI * 1.95); g.stroke();
    g.fillStyle = "rgba(255,255,255,0.2)"; g.beginPath(); g.arc(x + 64, 70, 9, 0, TAU); g.fill();
  }
});
/** gopuram: a stepped pyramidal tower of `tiers` storeys on a plinth with a dark entrance, crowned by a barrel-vault
 *  (shala) roof with a row of kalasas. Footprint w (along local x) x d at the base, total height h; added to a Batch at
 *  (x, y, z) with yaw. Mats: stucco tiers, plinth stone, roof, gold kalasa */
export const gopuram = (b: { add(g: THREE.BufferGeometry, m: THREE.Material, mm?: THREE.Matrix4): void }, x: number, y: number, z: number, yaw: number,
  w: number, d: number, h: number, M: { tier: THREE.Material; plinth: THREE.Material; roof: THREE.Material; gold: THREE.Material; dark: THREE.Material }, tiers = 7) => {
  const m = TRS(x, y, z, 0, yaw, 0);
  const add = (g: THREE.BufferGeometry, mat: THREE.Material) => b.add(g, mat, m);
  const ph = h * 0.2;                                      // the stone plinth storey
  add(new THREE.BoxGeometry(w, ph, d).translate(0, ph / 2, 0), M.plinth);
  add(new THREE.BoxGeometry(w * 0.26, ph * 0.82, 0.4).translate(0, ph * 0.41, d / 2 + 0.01), M.dark);   // the doorway
  add(new THREE.BoxGeometry(w * 1.04, ph * 0.08, d * 1.04).translate(0, ph, 0), M.plinth);
  const th = (h * 0.68) / tiers;
  let yy = ph;
  for (let i = 0; i < tiers; i++) {
    const k = 1 - (i / tiers) * 0.55, k2 = 1 - ((i + 1) / tiers) * 0.55;
    const tw = w * 0.94 * k, td = d * 0.9 * (1 - (i / tiers) * 0.35);
    // a tapered storey (frustum) + its overhanging cornice
    const g = new THREE.CylinderGeometry(1, 1, 1, 4, 1).rotateY(Math.PI / 4);
    const pos = g.attributes.position as THREE.BufferAttribute;
    for (let v = 0; v < pos.count; v++) {
      const top = pos.getY(v) > 0, sx = Math.sign(pos.getX(v)), sz = Math.sign(pos.getZ(v));
      const kk = top ? k2 / k : 1;
      pos.setXYZ(v, sx * (tw / 2) * kk * (top ? 0.97 : 1), (top ? 1 : 0) * th + yy, sz * (td / 2) * (top ? 0.97 : 1));
    }
    g.computeVertexNormals();
    const uv = g.attributes.uv as THREE.BufferAttribute;
    for (let v = 0; v < uv.count; v++) uv.setXY(v, uv.getX(v) * Math.max(1, Math.round(tw / 3)), uv.getY(v));
    add(g, M.tier);
    add(new THREE.BoxGeometry(tw * k2 / k + 0.5, th * 0.12, td * 0.97 + 0.5).translate(0, yy + th, 0), M.tier);
    yy += th;
  }
  // the crowning barrel vault along x with horseshoe end gables, and the kalasa row
  const tw = w * 0.94 * 0.45, rr = d * 0.9 * 0.65 * 0.42;
  add(new THREE.CylinderGeometry(rr, rr, tw, 20, 1, false, 0, Math.PI).rotateZ(Math.PI / 2).rotateX(-Math.PI / 2).translate(0, yy + rr * 0.15, 0), M.roof);
  add(new THREE.BoxGeometry(tw, rr * 0.3, rr * 2).translate(0, yy + rr * 0.1, 0), M.roof);
  for (const s of [-1, 1]) add(new THREE.CylinderGeometry(rr * 1.18, rr * 1.18, 0.3, 20, 1, false, -Math.PI / 2, Math.PI).rotateZ(Math.PI / 2).translate(s * tw / 2, yy + rr * 0.15, 0), M.roof);
  const nK = Math.max(3, Math.min(9, Math.round(tw / 2.2)));
  for (let k = 0; k < nK; k++) {
    const kx = -tw / 2 + tw * (k + 0.5) / nK, ky = yy + rr * 1.1;
    add(new THREE.LatheGeometry([[0, 0], [0.32, 0.05], [0.42, 0.35], [0.22, 0.62], [0.12, 0.9], [0.05, 1.3], [0, 1.4]].map(([a, c]) => new THREE.Vector2(a * h / 40, c * h / 40)), 10).translate(kx, ky, 0), M.gold);
  }
  return yy + rr * 1.1 + 1.4 * h / 40;
};
