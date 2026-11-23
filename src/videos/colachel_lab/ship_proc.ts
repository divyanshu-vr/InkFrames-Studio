// Procedural VOC East Indiaman (a "retourschip" of c.1740) for the colachel look-dev, built in code in our style:
// chunky toy proportions, bold colour bands with painted plank seams, protruding black wales, gold-rimmed gun ports,
// a painted flat transom ("spiegel") with two tiers of windows and the Amsterdam arms, quarter galleries, three stern
// lanterns, a red lion figurehead, three masts (lateen mizzen, square fore and main), billowing canvas, the Dutch
// tricolour with the VOC monogram, a masthead pennant, and chunky dark rigging (shrouds with deadeyes and ratlines,
// stays, lifts, sheets).
// Local frame: +z = bow, +y = up, waterline y = 0, midships z = 0. Metres.
// Sails and flags are deformed ON THE CPU every frame (update(t)): the ink / AO pass renders world normals with an
// override material that cannot see vertex-shader displacement, so CPU cloth keeps outline, AO and shadow consistent.
import * as THREE from "three";
import { mergeGeometries } from "three/examples/jsm/utils/BufferGeometryUtils.js";
import { twoTone } from "../tughlaq/shade";
import { ctex, rng } from "../tughlaq/paint";
import { NOINK } from "../tughlaq/ink";
import type { Surf } from "../tughlaq/shade";

// ---------------- hull shape ----------------
const L = 42, HL = L / 2, BM = 5.9, DR = 4.0, YC = 2.3;
const smooth = (x: number) => { const t = Math.min(1, Math.max(0, x)); return t * t * (3 - 2 * t); };
const zOf = (u: number) => -HL + L * u;
/** main sheer (rail of the waist line): 5.6 m midships rising to 6.8 at the ends */
const sheer0 = (u: number) => 5.6 + 4.8 * (u - 0.5) ** 2;
const halfB = (u: number) => {
  if (u < 0.42) return BM * (0.72 + 0.28 * Math.sin((Math.PI / 2) * Math.min(1, u / 0.42)) ** 0.8);
  if (u <= 0.6) return BM;
  const v = Math.min(1, (u - 0.6) / 0.4);
  return BM * Math.max(0, 1 - v ** 2.2) ** 0.55;
};
const keelD = (u: number) => (u > 0.86 ? DR - 3.1 * ((u - 0.86) / 0.14) ** 2 : DR);
/** outer half-width of the hull at station u (0 stern .. 1 stem), height y */
export const hullW = (u: number, y: number) => {
  const B = halfB(u), D = keelD(u), ym = 0.8, k = Math.min(0.22, B);
  let w: number;
  if (y <= ym) { const t = Math.min(1, Math.max(0, (ym - y) / (ym + D))); w = k + (B - k) * Math.pow(1 - Math.pow(t, 2.4), 1 / 2.4); }
  else w = B * (1 - 0.13 * Math.pow(Math.max(0, (y - ym) / 7), 1.5));
  if (u < 0.34 && y < YC) { // the run: the underwater body fines toward the sternpost below the counter
    const run = 0.1 + 0.9 * smooth(u / 0.34), kk = Math.pow(Math.min(1, Math.max(0, (y + D) / (YC + D))), 3);
    w = k + (w - k) * (run + (1 - run) * kk);
  }
  return Math.max(0, w);
};
/** waterline half-widths stern -> bow for the ocean foam (n samples) */
export const procWaterline = (n: number) => Array.from({ length: n }, (_, i) => hullW(i / (n - 1), 0.05) + 0.05);
export const PROC_DIM = { halfL: HL + 1.5, halfB: BM, length: L };

// ---------------- materials ----------------
const mats = new Map<string, THREE.Material>();
export const M = (key: string, p: THREE.MeshLambertMaterialParameters, s: Surf = {}) => {
  let m = mats.get(key);
  if (!m) { m = twoTone(new THREE.MeshLambertMaterial(p), 1, s); mats.set(key, m); }
  return m;
};
/** plank seams: white base, dark seam lines every 0.42 m (v), staggered butt joints, faint grain; 1 texture repeat = 4 m */
export const seamTex = (key: string, seam = 0.42, dark = "rgba(40,22,12,0.85)") => ctex("colSeam_" + key, 1024, 1024, (g, r) => {
  g.fillStyle = "#ffffff"; g.fillRect(0, 0, 1024, 1024);
  const px = 1024 / 4, rows = Math.round(4 / seam), ph = 1024 / rows;
  for (let i = 0; i < rows; i++) {
    const y = i * ph, shade = 0.9 + 0.1 * r();
    g.fillStyle = `rgba(${Math.round(255 * shade)},${Math.round(250 * shade)},${Math.round(245 * shade)},1)`; g.fillRect(0, y, 1024, ph);
    for (let k = 0; k < 14; k++) { g.fillStyle = "rgba(90,60,40,0.06)"; g.fillRect(r() * 1024, y + r() * ph, 60 + r() * 160, 2); }
    g.fillStyle = dark; g.fillRect(0, y, 1024, 3);
    let x = r() * 1.5 * px;
    while (x < 1024) { g.fillRect(x, y, 3, ph); x += px * (1.2 + r() * 0.9); }
  }
});
export const PAL = {
  white: "#e8ddc4", brown: "#7c4024", wale: "#221b17", green: "#2f7656", rail: "#2a1f19", red: "#b8322a", deck: "#d9b074",
  mast: "#c99a5c", yard: "#4f3322", sail: "#f3e9d0", gold: "#e3b23c", iron: "#2c2b2e", lion: "#c4362a", glass: "#1d3150",
  rope: "#2a1c14", top: "#5a3a26",
};
const mHull = (key: keyof typeof PAL, s: Surf = { rough: 0.78 }) => {
  const t = seamTex(key === "deck" ? "deck" : "hull");
  return M("ph_" + key, { color: PAL[key], map: t }, s);
};

// ---------------- geometry helpers ----------------
const V = (x: number, y: number, z: number) => new THREE.Vector3(x, y, z);
type P2 = [number, number];
/** a lofted strip surface: stations us, each with the same number of (x, y) points; mirrored for the other side.
 *  uv: (z / 4, y / 4) for walls, (z / 4, x / 4) for flat decks ("deck") */
const loft = (us: number[], prof: (u: number) => P2[], uvMode: "wall" | "deck" = "wall") => {
  const halves: THREE.BufferGeometry[] = [];
  for (const side of [1, -1]) {
    const rows = prof(us[0]).length, pos: number[] = [], uv: number[] = [], idx: number[] = [];
    for (const u of us) {
      const z = zOf(u);
      for (const [x, y] of prof(u)) { pos.push(side * x, y, z); uv.push(z / 4, uvMode === "deck" ? x / 4 : y / 4); }
    }
    for (let i = 0; i < us.length - 1; i++) for (let j = 0; j < rows - 1; j++) {
      const a = i * rows + j, b = (i + 1) * rows + j;
      if (side > 0) idx.push(a, a + 1, b, b, a + 1, b + 1); else idx.push(a, b, a + 1, b, b + 1, a + 1);
    }
    const g = new THREE.BufferGeometry();
    g.setAttribute("position", new THREE.Float32BufferAttribute(pos, 3)); g.setAttribute("uv", new THREE.Float32BufferAttribute(uv, 2));
    g.setIndex(idx); g.computeVertexNormals();
    halves.push(g);
  }
  return mergeGeometries(halves, false);
};
const range = (a: number, b: number, n: number) => Array.from({ length: n + 1 }, (_, i) => a + ((b - a) * i) / n);
/** a cylinder between two points */
export const spar = (a: THREE.Vector3, b: THREE.Vector3, ra: number, rb: number, seg = 12) => {
  const d = b.clone().sub(a), len = d.length();
  const g = new THREE.CylinderGeometry(rb, ra, len, seg, 1, false);
  g.translate(0, len / 2, 0);
  const q = new THREE.Quaternion().setFromUnitVectors(V(0, 1, 0), d.normalize());
  g.applyQuaternion(q); g.translate(a.x, a.y, a.z);
  return g;
};
/** a rope: thin tube along a straight line with a little sag */
export const ropeGeo = (a: THREE.Vector3, b: THREE.Vector3, r: number, sag = 0.01) => {
  const mid = a.clone().lerp(b, 0.5); mid.y -= a.distanceTo(b) * sag;
  const c = new THREE.QuadraticBezierCurve3(a, mid, b);
  const g = new THREE.TubeGeometry(c, sag > 0.02 ? 8 : 3, r, 5, false);
  g.deleteAttribute("uv");
  return g;
};

// ---------------- painted textures ----------------
export const sailTex = () => ctex("colSail", 512, 512, (g, r) => {
  g.fillStyle = PAL.sail; g.fillRect(0, 0, 512, 512);
  for (let x = 0; x < 512; x += 30) { g.fillStyle = "rgba(120,96,60,0.28)"; g.fillRect(x, 0, 2, 512); g.fillStyle = "rgba(255,255,255,0.25)"; g.fillRect(x + 2, 0, 3, 512); }
  for (let i = 0; i < 70; i++) { g.fillStyle = "rgba(150,120,80,0.05)"; g.fillRect(r() * 512, r() * 512, 40 + r() * 80, 20 + r() * 50); }
  for (const y of [62, 118]) { g.fillStyle = "rgba(120,96,60,0.35)"; g.fillRect(0, y, 512, 3); for (let x = 10; x < 512; x += 22) g.fillRect(x, y - 6, 2, 14); }
  g.strokeStyle = "rgba(110,86,52,0.6)"; g.lineWidth = 8; g.strokeRect(4, 4, 504, 504);
});
export const ratTex = () => ctex("colRatline", 64, 64, (g) => {
  g.clearRect(0, 0, 64, 64); g.fillStyle = PAL.rope; g.fillRect(0, 28, 64, 8);
});
/** the Dutch ensign: red-white-blue with the VOC monogram (Amsterdam chamber "A" above the V) in the white band */
export const vocFlagTex = () => ctex("colVocFlag", 768, 512, (g) => {
  g.fillStyle = "#c8202a"; g.fillRect(0, 0, 768, 171);
  g.fillStyle = "#f6f1e6"; g.fillRect(0, 171, 768, 170);
  g.fillStyle = "#1f3f8c"; g.fillRect(0, 341, 768, 171);
  g.strokeStyle = "#111014"; g.lineCap = "round"; g.lineJoin = "round";
  // monogram over the whole white band (bold, readable at flag size): A on top, V with O and C on its arms
  const cx = 384, top = 206, bot = 338;
  g.lineWidth = 24; g.beginPath(); g.moveTo(cx - 110, top + 6); g.lineTo(cx, bot); g.lineTo(cx + 110, top + 6); g.stroke();      // V
  g.lineWidth = 17; g.beginPath(); g.arc(cx - 78, top + 58, 38, 0, Math.PI * 2); g.stroke();                                      // O on the left arm
  g.beginPath(); g.arc(cx + 78, top + 58, 38, Math.PI * 0.3, Math.PI * 1.7, true); g.stroke();                                     // C on the right arm
  g.lineWidth = 13; g.beginPath(); g.moveTo(cx - 26, top + 10); g.lineTo(cx, top - 26); g.lineTo(cx + 26, top + 10); g.moveTo(cx - 14, top - 2); g.lineTo(cx + 14, top - 2); g.stroke(); // A
});
const pennantTex = () => ctex("colPennant", 512, 64, (g) => {
  g.fillStyle = "#c8202a"; g.fillRect(0, 0, 512, 22); g.fillStyle = "#f6f1e6"; g.fillRect(0, 22, 512, 20); g.fillStyle = "#1f3f8c"; g.fillRect(0, 42, 512, 22);
});
/** the flat transom: green panels, two tiers of windows in gold frames, carved gold bands, the Amsterdam arms */
const transomTex = () => ctex("colTransom", 1024, 1024, (g, r) => {
  const W = 1024, H = 1024;
  g.fillStyle = "#2a6a4e"; g.fillRect(0, 0, W, H);
  const band = (y: number, h: number) => {
    g.fillStyle = "#d9a632"; g.fillRect(0, y, W, h);
    g.fillStyle = "#9a6a1c"; for (let x = 8; x < W; x += 46) { g.beginPath(); g.ellipse(x + 15, y + h / 2, 15, h * 0.32, 0, 0, Math.PI * 2); g.fill(); }
    g.fillStyle = "#f2cf6a"; for (let x = 8; x < W; x += 46) { g.beginPath(); g.ellipse(x + 11, y + h / 2 - 3, 7, h * 0.14, 0, 0, Math.PI * 2); g.fill(); }
  };
  const windows = (y: number, h: number, n: number, w: number) => {
    const gap = (W - n * w) / (n + 1);
    for (let i = 0; i < n; i++) {
      const x = gap + i * (w + gap);
      g.fillStyle = "#e0b23e"; g.fillRect(x - 12, y - 12, w + 24, h + 24);
      g.fillStyle = "#7a4f17"; g.fillRect(x - 4, y - 4, w + 8, h + 8);
      const gr = g.createLinearGradient(x, y, x + w, y + h); gr.addColorStop(0, "#5c86b8"); gr.addColorStop(0.55, "#1d3150"); gr.addColorStop(1, "#14223a");
      g.fillStyle = gr; g.fillRect(x, y, w, h);
      g.strokeStyle = "#e0b23e"; g.lineWidth = 5;
      for (let k = 1; k < 3; k++) { g.beginPath(); g.moveTo(x + (w * k) / 3, y); g.lineTo(x + (w * k) / 3, y + h); g.stroke(); }
      g.beginPath(); g.moveTo(x, y + h / 2); g.lineTo(x + w, y + h / 2); g.stroke();
    }
  };
  band(150, 40); windows(240, 120, 5, 110); band(420, 40);
  // arms of Amsterdam: red shield, black pale with three white saltires, a gold crown and two gold lions as supporters
  const sx = W / 2, sy = 560;
  g.fillStyle = "#e0b23e"; g.beginPath(); g.moveTo(sx - 92, sy - 6); g.lineTo(sx + 92, sy - 6); g.lineTo(sx + 92, sy + 120); g.quadraticCurveTo(sx + 90, sy + 210, sx, sy + 240); g.quadraticCurveTo(sx - 90, sy + 210, sx - 92, sy + 120); g.closePath(); g.fill();
  g.fillStyle = "#c8202a"; g.beginPath(); g.moveTo(sx - 80, sy + 4); g.lineTo(sx + 80, sy + 4); g.lineTo(sx + 80, sy + 118); g.quadraticCurveTo(sx + 78, sy + 196, sx, sy + 224); g.quadraticCurveTo(sx - 78, sy + 196, sx - 80, sy + 118); g.closePath(); g.fill();
  g.fillStyle = "#141114"; g.fillRect(sx - 26, sy + 4, 52, 210);
  g.strokeStyle = "#f6f1e6"; g.lineWidth = 9;
  for (const yy of [sy + 50, sy + 105, sy + 160]) { g.beginPath(); g.moveTo(sx - 15, yy - 15); g.lineTo(sx + 15, yy + 15); g.moveTo(sx + 15, yy - 15); g.lineTo(sx - 15, yy + 15); g.stroke(); }
  g.fillStyle = "#e0b23e"; g.beginPath(); g.moveTo(sx - 70, sy - 14); g.lineTo(sx - 60, sy - 70); g.lineTo(sx - 30, sy - 40); g.lineTo(sx, sy - 84); g.lineTo(sx + 30, sy - 40); g.lineTo(sx + 60, sy - 70); g.lineTo(sx + 70, sy - 14); g.closePath(); g.fill();
  for (const d of [-1, 1]) { // stylised rampant lions
    g.fillStyle = "#e0b23e"; g.beginPath(); g.ellipse(sx + d * 170, sy + 110, 52, 92, d * 0.25, 0, Math.PI * 2); g.fill();
    g.beginPath(); g.arc(sx + d * 150, sy + 20, 42, 0, Math.PI * 2); g.fill();
    g.fillStyle = "#9a6a1c"; g.beginPath(); g.arc(sx + d * 143, sy + 14, 9, 0, Math.PI * 2); g.fill();
    g.strokeStyle = "#e0b23e"; g.lineWidth = 20; g.beginPath(); g.moveTo(sx + d * 210, sy + 160); g.quadraticCurveTo(sx + d * 270, sy + 110, sx + d * 250, sy + 40); g.stroke();
  }
  band(840, 46);
  // gold rim on the top and sides; below the counter band the stern is planked hull brown (uv clamps to this row)
  g.fillStyle = "#e0b23e"; g.fillRect(0, 0, W, 22); g.fillRect(0, 0, 22, 900); g.fillRect(W - 22, 0, 22, 900);
  g.fillStyle = "#7c4024"; g.fillRect(0, 900, W, H - 900);
  for (let i = 0; i < 40; i++) { g.fillStyle = "rgba(0,0,0,0.05)"; g.fillRect(r() * W, r() * H, 80, 3); }
});
const galleryTex = () => ctex("colGallery", 256, 512, (g) => {
  g.fillStyle = "#2a6a4e"; g.fillRect(0, 0, 256, 512);
  g.fillStyle = "#e0b23e"; g.fillRect(0, 0, 256, 26); g.fillRect(0, 486, 256, 26); g.fillRect(0, 250, 256, 18);
  for (const y of [70, 300]) { g.fillStyle = "#e0b23e"; g.fillRect(40, y - 10, 176, 150); g.fillStyle = "#1d3150"; g.fillRect(52, y, 152, 130); g.strokeStyle = "#e0b23e"; g.lineWidth = 6; g.beginPath(); g.moveTo(128, y); g.lineTo(128, y + 130); g.moveTo(52, y + 65); g.lineTo(204, y + 65); g.stroke(); }
});
const bulkheadTex = () => ctex("colBulkhead", 512, 256, (g) => {
  g.fillStyle = "#b8322a"; g.fillRect(0, 0, 512, 256);
  g.fillStyle = "#e0b23e"; g.fillRect(0, 0, 512, 14);
  for (const x of [70, 380]) { g.fillStyle = "#5a2a1a"; g.fillRect(x, 70, 70, 186); g.fillStyle = "#e0b23e"; g.fillRect(x + 52, 160, 8, 8); }
  for (const x of [200, 280]) { g.fillStyle = "#e0b23e"; g.fillRect(x - 6, 60, 52, 62); g.fillStyle = "#1d3150"; g.fillRect(x, 66, 40, 50); }
});

// ---------------- cloth (sails, flags) ----------------
export type Cloth = {
  mesh: THREE.Mesh; base: Float32Array; s: Float32Array; t: Float32Array; nw: number; nh: number;
  /** shape(s, t) -> displacement along `dir` (m) for this frame; dir in ship space */
  disp: (s: number, t: number, time: number) => number; dir: THREE.Vector3;
  /** extra: flags also move sideways along `side` */
  side?: THREE.Vector3; sdisp?: (s: number, t: number, time: number) => number;
};
export const clothGeo = (c: [THREE.Vector3, THREE.Vector3, THREE.Vector3, THREE.Vector3], nw: number, nh: number) => {
  // corners: 0 top-left, 1 top-right, 2 bottom-right, 3 bottom-left; s across (0 -> 1 = left -> right), t down
  const n = (nw + 1) * (nh + 1), pos = new Float32Array(n * 3), uv = new Float32Array(n * 2), S = new Float32Array(n), T = new Float32Array(n), idx: number[] = [];
  const a = V(0, 0, 0), b = V(0, 0, 0);
  for (let j = 0; j <= nh; j++) for (let i = 0; i <= nw; i++) {
    const s = i / nw, t = j / nh, k = j * (nw + 1) + i;
    a.copy(c[0]).lerp(c[1], s); b.copy(c[3]).lerp(c[2], s); a.lerp(b, t);
    pos.set([a.x, a.y, a.z], k * 3); uv.set([s, 1 - t], k * 2); S[k] = s; T[k] = t;
  }
  for (let j = 0; j < nh; j++) for (let i = 0; i < nw; i++) {
    const p = j * (nw + 1) + i, q = p + nw + 1;
    idx.push(p, q, p + 1, p + 1, q, q + 1);
  }
  const g = new THREE.BufferGeometry();
  g.setAttribute("position", new THREE.BufferAttribute(pos.slice(), 3)); g.setAttribute("uv", new THREE.BufferAttribute(uv, 2));
  g.setIndex(idx); g.computeVertexNormals();
  return { g, base: pos, S, T };
};

export class ProcShip {
  readonly root = new THREE.Group();
  readonly dims = PROC_DIM;
  private cloth: Cloth[] = [];
  /** wind direction in ship space (where the air goes): a following wind on the starboard quarter */
  private wind = V(-0.34, 0, 1).normalize();

  constructor() {
    const R = this.root, add = (g: THREE.BufferGeometry, m: THREE.Material, cast = true, layer?: number) => {
      const mesh = new THREE.Mesh(g, m); mesh.castShadow = cast; mesh.receiveShadow = true;
      if (layer !== undefined) mesh.layers.set(layer);
      R.add(mesh); return mesh;
    };
    // ======== hull: outer bands (keel -> waist rail), with protruding wales ========
    const us = range(0, 1, 64);
    const bandRows = (u: number, ys: number[], off = 0): P2[] => ys.map((y) => [hullW(u, y) + off, y]);
    const bottomYs = (u: number) => { const D = keelD(u); return range(0, 1, 10).map((k) => -D + (0.25 + D) * k ** 0.8); };
    add(loft(us, (u) => [[0, -keelD(u) - 0.05], ...bandRows(u, bottomYs(u))]), M("ph_white", { color: PAL.white }, { rough: 0.9 }), false);
    add(loft(us, (u) => bandRows(u, [0.25, 0.62, 1.0])), mHull("brown"));
    const wale = (y0: number, y1: number, o: number) => (u: number): P2[] => [[hullW(u, y0), y0], [hullW(u, y0) + o, y0], [hullW(u, (y0 + y1) / 2) + o, (y0 + y1) / 2], [hullW(u, y1) + o, y1], [hullW(u, y1), y1]];
    add(loft(us, wale(1.0, 1.45, 0.14)), M("ph_wale", { color: PAL.wale }, { rough: 0.6 }));
    add(loft(us, (u) => bandRows(u, [1.45, 1.9, 2.35, 2.75])), mHull("brown"));
    add(loft(us, wale(2.75, 3.15, 0.12)), M("ph_wale", { color: PAL.wale }, { rough: 0.6 }));
    add(loft(us, (u) => bandRows(u, range(3.15, sheer0(u) - 0.38, 4))), mHull("green"));
    // ======== waist: rail band, rail cap, red inner bulwark, main deck (0.35 .. 0.78) ========
    const uw = range(0.35, 0.78, 22), TH = 0.32;
    const waistTop = (u: number) => sheer0(u);
    add(loft(uw, (u) => { const S = waistTop(u); return [[hullW(u, S - 0.38), S - 0.38], [hullW(u, S - 0.38) + 0.08, S - 0.38], [hullW(u, S) + 0.08, S]]; }), M("ph_rail", { color: PAL.rail }, { rough: 0.6 }));
    add(loft(uw, (u) => { const S = waistTop(u), w = hullW(u, S); return [[w + 0.08, S], [w - TH, S]]; }), M("ph_rail", { color: PAL.rail }, { rough: 0.6 }));
    add(loft(uw, (u) => { const S = waistTop(u), Dk = S - 1.05; return [[hullW(u, S) - TH, S], [hullW(u, Dk) - TH, Dk]]; }), M("ph_redwall", { color: PAL.red }, { rough: 0.8 }));
    add(loft(uw, (u) => { const Dk = waistTop(u) - 1.05; return [[hullW(u, Dk) - TH, Dk], [0, Dk + 0.1]]; }, "deck"), mHull("deck"));
    // ======== castles: quarterdeck + poop (aft), forecastle (fore) ========
    const castle = (u0: number, u1: number, raise: (u: number) => number) => {
      const uc = range(u0, u1, Math.max(4, Math.round((u1 - u0) * 64)));
      const top = (u: number) => sheer0(u) + raise(u);
      add(loft(uc, (u) => bandRows(u, range(sheer0(u) - 0.38, top(u) - 0.42, 3))), mHull("green"));
      add(loft(uc, (u) => { const S = top(u); return [[hullW(u, S - 0.42), S - 0.42], [hullW(u, S - 0.42) + 0.08, S - 0.42], [hullW(u, S) + 0.08, S]]; }), M("ph_rail", { color: PAL.rail }, { rough: 0.6 }));
      add(loft(uc, (u) => { const S = top(u), w = hullW(u, S); return [[w + 0.08, S], [w - TH, S]]; }), M("ph_rail", { color: PAL.rail }, { rough: 0.6 }));
      add(loft(uc, (u) => { const S = top(u), Dk = S - 1.05; return [[hullW(u, S) - TH, S], [hullW(u, Dk) - TH, Dk]]; }), M("ph_redwall", { color: PAL.red }, { rough: 0.8 }));
      add(loft(uc, (u) => { const Dk = top(u) - 1.05; return [[hullW(u, Dk) - TH, Dk], [0, Dk + 0.08]]; }, "deck"), mHull("deck"));
      return top;
    };
    const qTop = castle(0.0, 0.35, (u) => 2.0 + 2.4 * (1 - smooth((u - 0.155) / 0.03)));
    const fTop = castle(0.78, 1.0, () => 1.6);
    // break bulkheads (red, doors and windows) across the ship where a raised deck ends
    const bulk = (u: number, yLo: number, yHi: number, facing: 1 | -1) => {
      const z = zOf(u) + facing * 0.02, w = hullW(u, yHi) - TH;
      const g = new THREE.PlaneGeometry(2 * w, yHi - yLo); g.translate(0, (yLo + yHi) / 2, 0);
      if (facing < 0) g.rotateY(Math.PI);
      g.translate(0, 0, z);
      add(g, M("ph_bulk", { map: bulkheadTex() }, { rough: 0.8 }));
    };
    bulk(0.35, sheer0(0.35) - 1.05, qTop(0.35) - 1.0, 1);
    bulk(0.17, qTop(0.2) - 1.05, qTop(0.1) - 1.0, 1);
    bulk(0.78, sheer0(0.78) - 1.05, fTop(0.78) - 1.0, -1);
    // ======== transom: one flat painted face closing the stern from the keel to the poop rail ========
    {
      const u = 0, z = zOf(u) - 0.005, top = qTop(0);
      const ys = [...range(-keelD(0), YC, 6), ...range(YC + 0.25, top, 12)], pts = ys.map((y) => [hullW(0, Math.min(y, top)) + (y > top - 0.42 ? 0.08 : 0), y] as P2);
      const pos: number[] = [], uv: number[] = [], idx: number[] = [];
      const x0 = -BM, x1 = BM, y0 = YC, y1 = top;
      pts.forEach(([x, y]) => { for (const sx of [-1, 1]) { pos.push(sx * x, y, z); uv.push((sx * x - x0) / (x1 - x0), (y - y0) / (y1 - y0)); } });
      for (let i = 0; i < pts.length - 1; i++) { const a = i * 2; idx.push(a, a + 2, a + 1, a + 1, a + 2, a + 3); }
      const g = new THREE.BufferGeometry();
      g.setAttribute("position", new THREE.Float32BufferAttribute(pos, 3)); g.setAttribute("uv", new THREE.Float32BufferAttribute(uv, 2));
      g.setIndex(idx); g.computeVertexNormals();
      const tex = transomTex(); tex.wrapS = tex.wrapT = THREE.ClampToEdgeWrapping;
      add(g, M("ph_transom", { map: tex, side: THREE.DoubleSide }, { rough: 0.7 }));
      // quarter galleries: green boxes with gold-framed windows on both quarters
      for (const sx of [-1, 1]) {
        const gal = new THREE.BoxGeometry(0.9, 3.4, 3.2), gz = zOf(0.055), gy = sheer0(0.055) + 0.6 + 1.7;
        gal.translate(sx * (hullW(0.055, gy) + 0.35), gy, gz);
        add(gal, M("ph_gallery", { map: galleryTex() }, { rough: 0.7 }));
        const dome = new THREE.SphereGeometry(1.0, 14, 8, 0, Math.PI * 2, 0, Math.PI / 2); dome.scale(0.55, 0.7, 1.6);
        dome.translate(sx * (hullW(0.055, gy) + 0.3), gy + 1.7, gz);
        add(dome, M("ph_goldM", { color: PAL.gold }, { metal: 1, rough: 0.35 }));
      }
      // three stern lanterns on the taffrail
      for (const lx of [-2.6, 0, 2.6]) {
        const ly = top + (lx === 0 ? 1.5 : 1.0);
        add(new THREE.CylinderGeometry(0.42, 0.3, 1.1, 8).translate(lx, ly, z - 0.6), M("ph_lamp", { color: "#ffd98a", emissive: new THREE.Color("#ffb444"), emissiveIntensity: 0.25 }, { rough: 0.3 }));
        add(new THREE.ConeGeometry(0.5, 0.6, 8).translate(lx, ly + 0.85, z - 0.6), M("ph_goldM", { color: PAL.gold }, { metal: 1, rough: 0.35 }));
        add(spar(V(lx, top, z - 0.1), V(lx, ly - 0.55, z - 0.6), 0.07, 0.07, 6), M("ph_iron", { color: PAL.iron }, { metal: 1, rough: 0.5 }));
      }
      // rudder
      add(new THREE.BoxGeometry(0.45, YC + DR - 0.6, 1.5).translate(0, (YC - DR) / 2 - 0.3, z - 0.75), mHull("brown"));
    }
    // ======== gun ports with gold frames, open red lids and iron guns ========
    // outward hull normal: P(u, y) = (side w, y, z(u)) -> n ~ (side, -dw/dy, -dw/du / L)
    const surf = (u: number, y: number, side: number) => {
      const w = hullW(u, y), e = 0.004;
      const wy = (hullW(u, y + 0.05) - hullW(u, y - 0.05)) / 0.1, wu = (hullW(u + e, y) - hullW(u - e, y)) / (2 * e);
      return { p: V(side * w, y, zOf(u)), n: V(side, -wy, -wu / L).normalize() };
    };
    const portMat = M("ph_port", { color: "#120c0a" }, { rough: 1 }), frameMat = M("ph_goldM", { color: PAL.gold }, { metal: 1, rough: 0.35 });
    const lidOut = mHull("brown"), lidIn = M("ph_redwall", { color: PAL.red }, { rough: 0.8 }), gunMat = M("ph_iron", { color: PAL.iron }, { metal: 1, rough: 0.5 });
    const ports: { u: number; y: number; s: number }[] = [];
    for (const u of [0.25, 0.32, 0.39, 0.46, 0.53, 0.6, 0.67, 0.74]) ports.push({ u, y: 2.05, s: 0.78 });
    for (const u of [0.22, 0.29]) ports.push({ u, y: sheer0(u) + 0.9, s: 0.62 });
    const portGeos: THREE.BufferGeometry[] = [], frameGeos: THREE.BufferGeometry[] = [], lidO: THREE.BufferGeometry[] = [], lidI: THREE.BufferGeometry[] = [], guns: THREE.BufferGeometry[] = [];
    const place = (g: THREE.BufferGeometry, p: THREE.Vector3, n: THREE.Vector3) => {
      const q = new THREE.Quaternion().setFromUnitVectors(V(0, 0, 1), n);
      g.applyQuaternion(q); g.translate(p.x, p.y, p.z); return g;
    };
    for (const pt of ports) for (const sd of [-1, 1]) {
      const { p, n } = surf(pt.u, pt.y, sd), s = pt.s;
      portGeos.push(place(new THREE.PlaneGeometry(s, s), p.clone().addScaledVector(n, 0.03), n));
      for (const [w, h, x, y] of [[s + 0.24, 0.12, 0, s / 2 + 0.06], [s + 0.24, 0.12, 0, -s / 2 - 0.06], [0.12, s, s / 2 + 0.06, 0], [0.12, s, -s / 2 - 0.06, 0]] as [number, number, number, number][]) {
        const b = new THREE.BoxGeometry(w, h, 0.12); b.translate(x, y, 0.06); frameGeos.push(place(b, p, n));
      }
      // the lid, hinged on the top edge and swung up to ~23 deg above the horizontal; its red inner face looks down
      const LID = -1.97;
      const lid = new THREE.BoxGeometry(s + 0.08, s + 0.08, 0.08); lid.translate(0, -(s + 0.08) / 2, 0.04); lid.rotateX(LID); lid.translate(0, s / 2 + 0.1, 0.1);
      const lidRed = new THREE.PlaneGeometry(s, s); lidRed.rotateY(Math.PI); lidRed.translate(0, -(s + 0.08) / 2, -0.006); lidRed.rotateX(LID); lidRed.translate(0, s / 2 + 0.1, 0.1);
      lidO.push(place(lid, p, n)); lidI.push(place(lidRed, p, n));
      const gun = new THREE.CylinderGeometry(0.11, 0.16, 1.5, 10); gun.rotateX(Math.PI / 2); gun.translate(0, -0.02, 0.45);
      const muzzle = new THREE.TorusGeometry(0.13, 0.04, 6, 12); muzzle.translate(0, -0.02, 1.2);
      guns.push(place(gun, p, n), place(muzzle, p, n));
    }
    add(mergeGeometries(portGeos), portMat, false); add(mergeGeometries(frameGeos), frameMat); add(mergeGeometries(lidO), lidOut); add(mergeGeometries(lidI), lidIn); add(mergeGeometries(guns), gunMat);
    // ======== beakhead, lion figurehead, catheads, anchors ========
    {
      const sh = fTop(1) - 0.4, stem = V(0, sh, HL);
      // the knee of the head: a dark timber web from the stem out under the lion
      add(new THREE.BoxGeometry(0.5, 2.6, 3.2).translate(0, 3.6, HL + 1.1), M("ph_wale", { color: PAL.wale }, { rough: 0.6 }));
      for (const sx of [-1, 1]) add(ropeGeo(V(sx * hullW(0.93, 4.6), 5.4, zOf(0.93)), V(sx * 0.3, 3.9, HL + 2.6), 0.09, -0.06), M("ph_rail", { color: PAL.rail }, { rough: 0.6 }));
      const lion = M("ph_lion", { color: PAL.lion }, { rough: 0.6 }), gold = M("ph_goldM", { color: PAL.gold }, { metal: 1, rough: 0.35 });
      const body = new THREE.SphereGeometry(1, 16, 12); body.scale(0.55, 0.62, 1.25); body.rotateX(-0.75); body.translate(0, 4.3, HL + 2.2);
      add(body, lion);
      const head = new THREE.SphereGeometry(0.62, 16, 12); head.translate(0, 5.25, HL + 3.05); add(head, lion);
      const maneG: THREE.BufferGeometry[] = [];
      for (let k = 0; k < 11; k++) { const a = (k / 11) * Math.PI * 2, b = new THREE.SphereGeometry(0.3, 10, 8); b.translate(Math.cos(a) * 0.66, 5.25 + Math.sin(a) * 0.7, HL + 2.78 - 0.08 * Math.sin(a)); maneG.push(b); }
      add(mergeGeometries(maneG), gold);
      for (const ex of [-0.2, 0.2]) add(new THREE.SphereGeometry(0.075, 8, 6).translate(ex, 5.42, HL + 3.6), M("ph_port", { color: "#120c0a" }, { rough: 1 }));
      const snout = new THREE.SphereGeometry(0.3, 10, 8); snout.scale(1, 0.8, 1.1); snout.translate(0, 5.1, HL + 3.6); add(snout, lion);
      const crown = new THREE.CylinderGeometry(0.4, 0.34, 0.32, 10); crown.translate(0, 5.95, HL + 3.0); add(crown, gold);
      for (const sx of [-1, 1]) {
        add(spar(V(sx * 0.3, 4.5, HL + 2.6), V(sx * 0.35, 3.5, HL + 3.3), 0.15, 0.12, 8), lion);  // forelegs
        const ch = spar(V(sx * hullW(0.9, sh - 1), sh - 1.0, zOf(0.9)), V(sx * (hullW(0.9, sh - 1) + 1.6), sh - 0.7, zOf(0.92)), 0.2, 0.18, 8);
        add(ch, M("ph_wale", { color: PAL.wale }, { rough: 0.6 }));
        const ax = sx * (hullW(0.9, 2.5) + 0.35), az = zOf(0.905);
        add(spar(V(ax, 1.6, az), V(ax, 4.3, az), 0.09, 0.09, 6), gunMat);                       // anchor shank
        add(spar(V(ax - 0.05 * sx, 4.2, az - 0.9), V(ax - 0.05 * sx, 4.2, az + 0.9), 0.1, 0.1, 6), M("ph_yard", { color: PAL.yard }, { rough: 0.75 })); // stock
        const arm = new THREE.TorusGeometry(0.7, 0.08, 6, 12, Math.PI); arm.rotateZ(Math.PI); arm.rotateY(Math.PI / 2); arm.translate(ax, 2.2, az); add(arm, gunMat);
      }
      void stem;
    }
    // ======== masts, tops, yards ========
    const mastM = M("ph_mast", { color: PAL.mast }, { rough: 0.7 }), yardM = M("ph_yard", { color: PAL.yard }, { rough: 0.75 }), topM = M("ph_top", { color: PAL.top }, { rough: 0.75 });
    const bandM = M("ph_wale", { color: PAL.wale }, { rough: 0.6 });
    type MastDef = { u: number; deck: number; low: number; top: number; tgal: number; rake: number; yards: [number, number, number]; lateen?: boolean };
    const MASTS: Record<"fore" | "main" | "mizzen", MastDef> = {
      fore: { u: 0.84, deck: fTop(0.84) - 1.05, low: 19.6, top: 29.2, tgal: 34.6, rake: 0.0, yards: [17.4, 13.0, 7.8] },
      main: { u: 0.53, deck: sheer0(0.53) - 1.05, low: 20.4, top: 30.6, tgal: 36.6, rake: 0.035, yards: [19.6, 14.4, 8.6] },
      mizzen: { u: 0.24, deck: qTop(0.24) - 1.05, low: 17.6, top: 25.0, tgal: 25.0, rake: 0.07, yards: [11.0, 8.6, 0], lateen: true },
    };
    const mastAt = (m: MastDef, y: number) => V(0, y, zOf(m.u) - (y - m.deck) * m.rake);
    const yardDir = new THREE.Vector3(1, 0, 0).applyAxisAngle(V(0, 1, 0), -0.26);   // braced for the quartering wind
    const ropes: THREE.BufferGeometry[] = [], rat: THREE.BufferGeometry[] = [], deadeyes: THREE.BufferGeometry[] = [];
    const sails: { c: [THREE.Vector3, THREE.Vector3, THREE.Vector3, THREE.Vector3]; kind: "course" | "top" | "lateen" | "stay" | "sprit" }[] = [];
    for (const [name, m] of Object.entries(MASTS) as ["fore" | "main" | "mizzen", MastDef][]) {
      const base = mastAt(m, m.deck - 0.5), lowTop = mastAt(m, m.low), topTop = mastAt(m, m.top), tgTop = mastAt(m, m.tgal);
      add(spar(base, lowTop.clone().setY(m.low + 1.6), 0.5, 0.4, 14), mastM);
      for (let y = m.deck + 2; y < m.low - 1; y += 2.3) add(new THREE.CylinderGeometry(0.47, 0.47, 0.22, 14).translate(0, y, mastAt(m, y).z), bandM);
      // the top: a rounded platform with a black rim, and a cap
      const tp = new THREE.CylinderGeometry(2.1, 2.1, 0.3, 24); tp.scale(1, 1, 0.72); tp.translate(0, m.low, lowTop.z - 0.3); add(tp, topM);
      const rim = new THREE.TorusGeometry(2.1, 0.09, 6, 28); rim.rotateX(Math.PI / 2); rim.scale(1, 1, 0.72); rim.translate(0, m.low + 0.15, lowTop.z - 0.3); add(rim, bandM);
      add(new THREE.BoxGeometry(1.2, 0.5, 2.0).translate(0, m.low + 1.5, lowTop.z + 0.3), topM);
      if (m.top > m.low) {
        add(spar(lowTop.clone().setY(m.low - 1.2), topTop.clone().setY(m.top + 1.2), 0.3, 0.22, 12), mastM);
        add(new THREE.BoxGeometry(2.4, 0.16, 0.22).translate(0, m.top, topTop.z), topM);
        add(new THREE.BoxGeometry(0.22, 0.16, 1.6).translate(0, m.top, topTop.z), topM);
      }
      if (m.tgal > m.top) {
        add(spar(topTop.clone().setY(m.top - 1.0), tgTop.clone().setY(m.tgal + 0.9), 0.16, 0.1, 10), mastM);
        add(new THREE.SphereGeometry(0.22, 10, 8).translate(0, m.tgal + 1.0, tgTop.z), M("ph_goldM", { color: PAL.gold }, { metal: 1, rough: 0.35 }));
      }
      // yards: course (just under the top), topsail (under the crosstrees), t'gallant
      const yardY = [m.low - 1.0, m.top - 1.1, m.tgal - 0.9];
      const yEnds: [THREE.Vector3, THREE.Vector3][] = [];
      m.yards.forEach((len, k) => {
        if (!len) { yEnds.push([V(0, 0, 0), V(0, 0, 0)]); return; }
        const c = mastAt(m, yardY[k]).add(V(0, 0, 0.55)), a = c.clone().addScaledVector(yardDir, -len / 2), b = c.clone().addScaledVector(yardDir, len / 2);
        add(spar(a, c, 0.12, 0.26 - k * 0.05, 10), yardM); add(spar(c, b, 0.26 - k * 0.05, 0.12, 10), yardM);
        yEnds.push([a, b]);
        ropes.push(ropeGeo(a, mastAt(m, yardY[k] + 2.6), 0.045), ropeGeo(b, mastAt(m, yardY[k] + 2.6), 0.045)); // lifts
      });
      if (m.lateen) {
        // lateen yard across the mizzen (low fore end, high aft end), its sail aft; a mizzen topsail above
        const c = mastAt(m, m.deck + 7.6), fe = c.clone().add(V(0, -3.2, 6.0)), ae = c.clone().add(V(0, 5.6, -10.4));
        add(spar(fe, ae, 0.14, 0.12, 10), yardM);
        const clew = V(0, qTop(0.02) + 0.3, zOf(0.02));
        const mid = ae.clone().lerp(fe, 0.5);
        sails.push({ c: [ae, fe, fe.clone().lerp(clew, 0.05), clew], kind: "lateen" });
        void mid;
        const [ta, tb] = yEnds[1];
        sails.push({ c: [ta.clone().add(V(0, -0.3, 0)), tb.clone().add(V(0, -0.3, 0)), tb.clone().setY(m.low + 0.2), ta.clone().setY(m.low + 0.2)], kind: "top" });
      } else {
        const [ca, cb] = yEnds[0], [ta, tb] = yEnds[1], [ga, gb] = yEnds[2];
        const foot = m.deck + 2.4;
        sails.push({ c: [ca.clone().add(V(0, -0.3, 0)), cb.clone().add(V(0, -0.3, 0)), cb.clone().addScaledVector(yardDir, 0.4).setY(foot), ca.clone().addScaledVector(yardDir, -0.4).setY(foot)], kind: "course" });
        sails.push({ c: [ta.clone().add(V(0, -0.3, 0)), tb.clone().add(V(0, -0.3, 0)), cb.clone().addScaledVector(yardDir, -1.2).add(V(0, 0.25, 0)), ca.clone().addScaledVector(yardDir, 1.2).add(V(0, 0.25, 0))], kind: "top" });
        sails.push({ c: [ga.clone().add(V(0, -0.25, 0)), gb.clone().add(V(0, -0.25, 0)), tb.clone().addScaledVector(yardDir, -1.0).add(V(0, 0.25, 0)), ta.clone().addScaledVector(yardDir, 1.0).add(V(0, 0.25, 0))], kind: "top" });
        // sheets from the course clews to the hull side aft
        for (const [cl, sd] of [[ca, -1], [cb, 1]] as [THREE.Vector3, number][]) {
          const at = V(sd * (hullW(m.u - 0.12, sheer0(m.u - 0.12)) + 0.1), sheer0(m.u - 0.12), zOf(m.u - 0.12));
          ropes.push(ropeGeo(cl.clone().addScaledVector(yardDir, sd * 0.4).setY(foot), at, 0.05, 0.03));
        }
      }
      // shrouds: lower (5 a side, channel -> top rim) with deadeyes and ratlines, topmast (3 a side)
      for (const sd of [-1, 1]) {
        const chU = (k: number) => m.u - 0.015 + k * 0.012;
        const lows: THREE.Vector3[] = [], highs: THREE.Vector3[] = [];
        for (let k = 0; k < 5; k++) {
          const u = chU(k - 2), S = name === "main" ? sheer0(u) : name === "fore" ? fTop(u) : qTop(u);
          const lo = V(sd * (hullW(u, S - 0.6) + 0.75), S - 0.55, zOf(u)), hi = V(sd * 1.75, m.low + 0.1, lowTop.z - 0.6 + (k - 2) * 0.35);
          ropes.push(ropeGeo(lo.clone().add(V(0, 0.55, 0)), hi, 0.055, 0.003));
          const de = new THREE.SphereGeometry(0.24, 10, 8); de.scale(1, 1.15, 0.55); de.translate(lo.x, lo.y + 0.25, lo.z); deadeyes.push(de);
          lows.push(lo.clone().add(V(0, 0.55, 0))); highs.push(hi);
        }
        // channel (the plank the deadeyes sit on)
        const cu = chU(0), cS = name === "main" ? sheer0(cu) : name === "fore" ? fTop(cu) : qTop(cu);
        add(new THREE.BoxGeometry(0.9, 0.16, 3.4).translate(sd * (hullW(cu, cS - 0.6) + 0.45), cS - 0.62, zOf(cu)), M("ph_wale", { color: PAL.wale }, { rough: 0.6 }));
        // ratlines: one cut-out ladder quad over the shroud fan
        const q = new THREE.BufferGeometry(), a = lows[0], b = lows[4], c2 = highs[4], d = highs[0];
        const h = a.distanceTo(d);
        q.setAttribute("position", new THREE.Float32BufferAttribute([a.x, a.y, a.z, b.x, b.y, b.z, c2.x, c2.y, c2.z, d.x, d.y, d.z], 3));
        q.setAttribute("uv", new THREE.Float32BufferAttribute([0, 0, 1, 0, 1, h / 0.5, 0, h / 0.5], 2));
        q.setAttribute("normal", new THREE.Float32BufferAttribute([sd, 0, 0, sd, 0, 0, sd, 0, 0, sd, 0, 0], 3));
        q.setIndex([0, 1, 2, 0, 2, 3]);
        rat.push(q);
        if (m.top > m.low) for (let k = 0; k < 3; k++) ropes.push(ropeGeo(V(sd * 1.9, m.low + 0.2, lowTop.z - 0.8 + k * 0.5), V(sd * 0.3, m.top - 0.2, topTop.z), 0.04, 0.002));
        // backstays from the crosstrees to the hull side aft of the channel
        if (m.top > m.low) { const u = m.u - 0.1, S = name === "main" ? sheer0(u) : name === "fore" ? fTop(u) : qTop(u); ropes.push(ropeGeo(V(sd * 0.35, m.top + 0.3, topTop.z), V(sd * (hullW(u, S) + 0.3), S - 0.3, zOf(u)), 0.045, 0.004)); }
      }
    }
    // stays (fore-and-aft), bowsprit with its spritsail, a fore topmast staysail
    {
      const fore = MASTS.fore, main = MASTS.main, miz = MASTS.mizzen;
      const bsA = V(0, fTop(1) - 0.9, HL - 1.0), dir = V(0, Math.sin(0.55), Math.cos(0.55)), bsB = bsA.clone().addScaledVector(dir, 17.5);
      add(spar(bsA.clone().addScaledVector(dir, -4), bsB, 0.48, 0.2, 12), mastM);
      for (let k = 1; k < 5; k++) add(new THREE.CylinderGeometry(0.42 - k * 0.04, 0.42 - k * 0.04, 0.2, 12).rotateX(Math.PI / 2 - 0.55).translate(0, bsA.y + dir.y * k * 2.2, bsA.z + dir.z * k * 2.2), bandM);
      const spY = bsA.clone().addScaledVector(dir, 11.5).add(V(0, -1.2, 0)), sa = spY.clone().addScaledVector(yardDir, -5.4), sb = spY.clone().addScaledVector(yardDir, 5.4);
      add(spar(sa, sb, 0.12, 0.12, 8), yardM);
      sails.push({ c: [sa.clone().add(V(0, -0.2, 0)), sb.clone().add(V(0, -0.2, 0)), sb.clone().add(V(0.4, -5.2, -2.6)), sa.clone().add(V(-0.4, -5.2, -2.6))], kind: "sprit" });
      const st = (a: THREE.Vector3, b: THREE.Vector3, r = 0.07) => ropes.push(ropeGeo(a, b, r, 0.004));
      st(mastAt(fore, fore.low + 0.3), bsA.clone().addScaledVector(dir, 6), 0.08);
      st(mastAt(fore, fore.top + 0.2), bsB.clone().addScaledVector(dir, -0.6));
      st(mastAt(main, main.low + 0.3), mastAt(fore, fore.deck + 1.2), 0.09);
      st(mastAt(main, main.top + 0.2), mastAt(fore, fore.low + 1.0));
      st(mastAt(main, main.tgal + 0.4), mastAt(fore, fore.top + 0.4), 0.05);
      st(mastAt(miz, miz.low + 0.3), mastAt(main, main.deck + 2.5));
      st(mastAt(miz, miz.top + 0.2), mastAt(main, main.low + 0.8), 0.05);
      // fore topmast staysail on its stay: head high on the stay, tack at the bowsprit, clew aft-low
      const hd = mastAt(fore, fore.top + 0.2).lerp(bsB, 0.1), tk = bsB.clone().addScaledVector(dir, -2.6).add(V(0, -0.2, 0)), cl = bsA.clone().add(V(-1.0, 1.2, 1.8));
      sails.push({ c: [hd, hd.clone().lerp(tk, 0.02), tk, cl], kind: "stay" });
      this.flag(bsB.clone().add(V(0, 0.2, 0)), 1.6, 2.4, vocFlagTex(), 12, 8, 0.0);  // jack-staff flag
    }
    // ======== cloth: sails ========
    const sailM = M("ph_sail", { map: sailTex(), side: THREE.DoubleSide }, { rough: 0.95, sheen: 0.35, wrap: 0.18 });
    for (const sp of sails) {
      const nw = sp.kind === "stay" || sp.kind === "lateen" ? 10 : 14, nh = 10;
      const { g, base, S, T } = clothGeo(sp.c, nw, nh);
      const mesh = add(g, sailM);
      const width = sp.c[0].distanceTo(sp.c[1]), height = sp.c[0].distanceTo(sp.c[3]);
      const depth = (sp.kind === "course" ? 0.19 : sp.kind === "top" ? 0.17 : 0.12) * Math.max(width, height * 0.8);
      const shape = sp.kind === "course"
        ? (s: number, t: number) => Math.sin(Math.PI * s) ** 0.8 * Math.sin(Math.PI * (0.1 + 0.78 * t)) ** 0.85
        : sp.kind === "lateen" || sp.kind === "stay"
          ? (s: number, t: number) => Math.sin(Math.PI * s) ** 0.9 * Math.sin(Math.PI * Math.min(1, t * 0.95)) ** 0.8 * (1 - 0.5 * t)
          : (s: number, t: number) => Math.sin(Math.PI * s) ** 0.8 * Math.sin(Math.PI * t) ** 0.85;
      const ph = sails.indexOf(sp) * 1.37;
      this.cloth.push({
        mesh, base, s: S, t: T, nw, nh, dir: this.wind.clone(),
        disp: (s, t, time) => {
          const breathe = 1 + 0.035 * Math.sin(time * 1.3 + ph) + 0.02 * Math.sin(time * 3.1 + ph * 2);
          const edge = Math.max(0, 1 - Math.min(s, 1 - s) * 5);     // leeches flutter a little
          return depth * shape(s, t) * breathe + 0.07 * edge * t * Math.sin(time * 9 - t * 6 + s * 4 + ph);
        },
      });
    }
    // ======== flags: the ensign on its staff over the taffrail, the main masthead pennant, masthead flags ========
    {
      const top = qTop(0), st0 = V(0, top - 0.2, -HL - 0.3), st1 = V(0, top + 6.2, -HL - 2.4);
      add(spar(st0, st1, 0.11, 0.08, 8), mastM);
      this.flag(st1.clone().add(V(0, -0.1, 0)), 3.8, 5.8, vocFlagTex(), 18, 10, 0.4);
      const mt = mastAt(MASTS.main, MASTS.main.tgal + 1.1);
      this.pennant(mt, 13, 0.9);
      this.flag(mastAt(MASTS.fore, MASTS.fore.tgal + 1.1), 1.5, 2.3, vocFlagTex(), 12, 8, 1.1);
      this.flag(mastAt(MASTS.mizzen, MASTS.mizzen.top + 1.0), 1.4, 2.1, vocFlagTex(), 12, 8, 2.3);
    }
    // ======== rigging meshes (NOINK: thin and dark, they read as drawn lines without a doubled contour) ========
    const ropeM = M("ph_rope", { color: PAL.rope }, { rough: 0.9 });
    add(mergeGeometries(ropes), ropeM, true, NOINK);
    add(mergeGeometries(deadeyes), M("ph_deadeye", { color: "#6b4126" }, { rough: 0.7 }));
    const rt = ratTex(); rt.wrapS = rt.wrapT = THREE.RepeatWrapping;
    add(mergeGeometries(rat), M("ph_rat", { map: rt, alphaTest: 0.5, side: THREE.DoubleSide, color: "#ffffff" }, { rough: 0.9 }), false, NOINK);
    void rng;
  }

  /** a flag hoisted on a vertical staff at `hoist` (top of the hoist), h tall, w long, streaming downwind */
  private flag(hoist: THREE.Vector3, h: number, w: number, tex: THREE.Texture, nw: number, nh: number, ph: number) {
    const fly = this.wind.clone().setY(0).normalize();
    const c: [THREE.Vector3, THREE.Vector3, THREE.Vector3, THREE.Vector3] = [hoist.clone(), hoist.clone().addScaledVector(fly, w), hoist.clone().addScaledVector(fly, w).add(V(0, -h, 0)), hoist.clone().add(V(0, -h, 0))];
    const { g, base, S, T } = clothGeo(c, nw, nh);
    const mesh = new THREE.Mesh(g, M("ph_flag_" + tex.uuid, { map: tex, side: THREE.DoubleSide }, { rough: 0.9, sheen: 0.3, wrap: 0.2 }));
    mesh.castShadow = true; mesh.receiveShadow = true; this.root.add(mesh);
    const side = V(0, 1, 0).cross(fly).normalize();
    this.cloth.push({
      mesh, base, s: S, t: T, nw, nh, dir: side, side: V(0, -1, 0),
      disp: (s, t, time) => s * (0.32 * h) * Math.sin(time * 6.5 - s * 7.5 + ph) + s * s * 0.12 * h * Math.sin(time * 11 - s * 13 + t * 2 + ph),
      sdisp: (s, t, time) => s * s * 0.1 * h * (1 + Math.sin(time * 2.1 + ph)),
    });
  }
  /** the long masthead pennant (wimpel): a tapering streamer */
  private pennant(at: THREE.Vector3, len: number, w: number) {
    const fly = this.wind.clone().setY(0).normalize();
    const c: [THREE.Vector3, THREE.Vector3, THREE.Vector3, THREE.Vector3] = [at.clone(), at.clone().addScaledVector(fly, len).add(V(0, -w * 0.45, 0)), at.clone().addScaledVector(fly, len).add(V(0, -w * 0.55, 0)), at.clone().add(V(0, -w, 0))];
    const { g, base, S, T } = clothGeo(c, 24, 2);
    const mesh = new THREE.Mesh(g, M("ph_pennant", { map: pennantTex(), side: THREE.DoubleSide }, { rough: 0.9 }));
    mesh.castShadow = true; this.root.add(mesh);
    const side = V(0, 1, 0).cross(fly).normalize();
    this.cloth.push({ mesh, base, s: S, t: T, nw: 24, nh: 2, dir: side, side: V(0, -1, 0),
      disp: (s, _t, time) => s * 1.1 * Math.sin(time * 5.2 - s * 9), sdisp: (s, _t, time) => s * s * 0.8 * (0.8 + 0.4 * Math.sin(time * 1.7)) });
  }

  /** pose the cloth for story time t (s): pure function of t */
  update(t: number) {
    for (const c of this.cloth) {
      const pa = c.mesh.geometry.attributes.position as THREE.BufferAttribute, p = pa.array as Float32Array;
      for (let k = 0; k < c.s.length; k++) {
        const s = c.s[k], tt = c.t[k], d = c.disp(s, tt, t), e = c.sdisp ? c.sdisp(s, tt, t) : 0;
        p[k * 3] = c.base[k * 3] + c.dir.x * d + (c.side ? c.side.x * e : 0);
        p[k * 3 + 1] = c.base[k * 3 + 1] + c.dir.y * d + (c.side ? c.side.y * e : 0);
        p[k * 3 + 2] = c.base[k * 3 + 2] + c.dir.z * d + (c.side ? c.side.z * e : 0);
      }
      pa.needsUpdate = true;
      c.mesh.geometry.computeVertexNormals();
      c.mesh.geometry.computeBoundingSphere();
    }
  }
}
