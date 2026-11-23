// BACKDROP (owner SETS-B): painted 2.5D distance layers so no view ever ends in a void, plus sky life.
//   panoramaBand - an inward-facing cylinder band around the set, painted in N segments (Canvas2D, alpha cut-out
//                  silhouettes): tree lines in two depths, hamlets of mud houses, haystacks, field strips; or far
//                  hills in haze. Pre-hazed colours (fog off) so the painted distance matches the light's horizon.
//   sky life     - black kites (the birds) circling over the village, paper kites on strings from the rooftops: small
//                  NOINK cards / lines, pure functions of time.
// Every painter is seeded (deterministic) and cached by key.
import * as THREE from "three";
import { ctex, rng } from "../paint";
import { NOINK } from "../ink";
import type { Stage, CamInfo } from "../cast";
import type { Pen } from "../toon";
import type { V3 } from "./types";

const TAU = Math.PI * 2;
type R = () => number;
type G = CanvasRenderingContext2D;
const U = (r: R, a: number, b: number) => a + (b - a) * r();
const pick = <T,>(r: R, a: T[]) => a[Math.floor(r() * a.length) % a.length];
const mixHex = (a: string, b: string, t: number) => "#" + new THREE.Color(a).lerp(new THREE.Color(b), t).getHexString();

export type BandKind = "village" | "hills";
/** what to paint where: azimuth sectors (deg, 0 = toward -z, +90 = toward +x) that must stay low (to keep a landmark
 *  visible behind the band) */
export type BandOpts = { kind: BandKind; seed: number; haze: string; low?: [number, number][]; segs?: number; px?: number; h?: number };

/** one painted segment (canvas x = azimuth across the segment, canvas bottom = the band's foot) */
const paintSeg = (o: BandOpts, k: number, W: number, H: number) => ctex(`band_${o.kind}_${o.seed}_${k}_${W}`, W, H, (g: G) => {
  const r = rng(o.seed * 97 + k * 13 + 1), n = o.segs ?? 4;
  g.clearRect(0, 0, W, H);
  const az = (x: number) => ((k + x / W) / n) * 360;                 // canvas x -> azimuth (deg)
  const isLow = (x: number) => (o.low ?? []).some(([a, b]) => { const A = az(x); return A >= a && A <= b; }) || (o.low ?? []).some(([a, b]) => { const A = az(x) - 360; return A >= a && A <= b; });
  const hz = o.haze;
  if (o.kind === "hills") {
    // two ridges of soft hills: far (paler) and near (a touch darker); no ridge in the low sectors
    for (const [layer, base, amp, col] of [[0, 0.62, 0.5, mixHex("#9a9cb8", hz, 0.62)], [1, 0.8, 0.32, mixHex("#9296ae", hz, 0.5)]] as [number, number, number, string][]) {
      g.fillStyle = col; g.beginPath(); g.moveTo(0, H);
      for (let x = 0; x <= W; x += 8) {
        const t = x / W, low = isLow(x) ? 0.12 : 1, ridge = Math.max(0, Math.sin(t * 7.3 + layer * 2.1 + k * 1.3)) ** 1.6;
        const y = H * (base - low * amp * (0.25 + 0.55 * ridge + 0.12 * Math.sin(t * 31.7 + k * 3) + 0.08 * Math.sin(t * 77 + layer)));
        g.lineTo(x, Math.min(H, y));
      }
      g.lineTo(W, H); g.closePath(); g.fill();
      g.fillStyle = mixHex(col, "#ffffff", 0.12);                     // lit tops
      for (let x = 0; x < W; x += 60) { const y0 = H * base; g.fillRect(x + U(r, 0, 20), y0 - U(r, 0, H * 0.05), U(r, 20, 60), 3); }
    }
    return;
  }
  // ---- village band: field strip, far tree line, hamlets, near tree line, haystacks ----
  const ground = H * 0.9;
  g.fillStyle = mixHex("#b8a46a", hz, 0.35); g.fillRect(0, ground, W, H - ground);
  for (let x = 0; x < W; x += U(r, 60, 180)) { g.fillStyle = mixHex(pick(r, ["#c9b25e", "#98a456", "#b09060", "#d4bc6a"]), hz, 0.4); g.fillRect(x, ground + U(r, 0, 10), U(r, 80, 220), U(r, 6, 14)); }
  const tree = (x: number, base: number, hgt: number, col: string, kind: number) => {
    const shade = mixHex(col, "#24304a", 0.25), lit = mixHex(col, "#f4f0c8", 0.22);
    g.fillStyle = mixHex("#5a4a3a", hz, 0.4); g.fillRect(x - hgt * 0.04, base - hgt * 0.45, hgt * 0.08, hgt * 0.45);
    const lobes = kind === 1 ? [[0, -0.75, 0.42, 0.18], [-0.3, -0.7, 0.3, 0.14], [0.3, -0.72, 0.3, 0.14]] // babul: flat umbrella
      : [[0, -0.66, 0.36, 0.34], [-0.26, -0.55, 0.26, 0.24], [0.27, -0.56, 0.27, 0.25], [0.05, -0.86, 0.24, 0.2]];
    g.fillStyle = shade; for (const [dx, dy, rx, ry] of lobes) { g.beginPath(); g.ellipse(x + dx * hgt, base + dy * hgt + hgt * 0.04, rx * hgt, ry * hgt, 0, 0, TAU); g.fill(); }
    g.fillStyle = col; for (const [dx, dy, rx, ry] of lobes) { g.beginPath(); g.ellipse(x + dx * hgt - hgt * 0.02, base + dy * hgt - hgt * 0.01, rx * hgt * 0.92, ry * hgt * 0.88, 0, 0, TAU); g.fill(); }
    g.fillStyle = lit; for (const [dx, dy, rx, ry] of lobes) { g.beginPath(); g.ellipse(x + dx * hgt - hgt * 0.06, base + dy * hgt - ry * hgt * 0.35, rx * hgt * 0.55, ry * hgt * 0.45, 0, 0, TAU); g.fill(); }
  };
  // far tree line (pale, dense)
  for (let x = -30; x < W + 30; x += U(r, 14, 30)) {
    const low = isLow(x), hgt = low ? U(r, 10, 22) : U(r, 26, 52);
    if (low && r() < 0.6) continue;
    tree(x, ground + 2, hgt, mixHex(pick(r, ["#6e9a52", "#7aa25a", "#668e4c"]), hz, 0.5), r() < 0.2 ? 1 : 0);
  }
  // hamlets: flat-roofed mud houses with lime parapets, a few huts
  for (let c = 0; c < 3; c++) {
    let x = U(r, 0.1, 0.9) * W;
    if (isLow(x)) continue;
    const nH = 4 + Math.floor(r() * 5);
    for (let i = 0; i < nH; i++) {
      const w = U(r, 14, 30), h = U(r, 9, 16), y = ground + U(r, -2, 3);
      g.fillStyle = mixHex(pick(r, ["#c9a476", "#bf9a6c", "#d4b486"]), hz, 0.42); g.fillRect(x, y - h, w, h);
      g.fillStyle = mixHex("#8a6a4a", hz, 0.45); g.fillRect(x + w * 0.6, y - h, w * 0.4, h);        // shaded side
      g.fillStyle = mixHex("#f0e8d6", hz, 0.35); g.fillRect(x - 1, y - h - 3, w + 2, 3);               // lime coping
      if (r() < 0.5) { g.fillStyle = mixHex("#4a3628", hz, 0.4); g.fillRect(x + w * 0.3, y - h * 0.55, w * 0.18, h * 0.55); }
      x += w + U(r, -4, 6);
    }
  }
  // near tree line (darker, bigger, gaps)
  for (let x = -40; x < W + 40; x += U(r, 26, 70)) {
    const low = isLow(x);
    if (low && r() < 0.75) continue;
    const hgt = low ? U(r, 14, 24) : U(r, 34, 78);
    tree(x, ground + U(r, 2, 8), hgt, mixHex(pick(r, ["#4f8a3e", "#5a9444", "#467e38", "#5e8a40"]), hz, 0.3), r() < 0.22 ? 1 : 0);
  }
  // haystacks and a few field shelters
  for (let i = 0; i < 6; i++) {
    const x = r() * W, y = ground + U(r, 4, 12), s = U(r, 8, 14);
    g.fillStyle = mixHex("#d4b060", hz, 0.3); g.beginPath(); g.moveTo(x - s, y); g.quadraticCurveTo(x - s * 0.5, y - s * 1.5, x, y - s * 1.9); g.quadraticCurveTo(x + s * 0.5, y - s * 1.5, x + s, y); g.closePath(); g.fill();
    g.fillStyle = mixHex("#a8843c", hz, 0.3); g.beginPath(); g.moveTo(x, y - s * 1.9); g.quadraticCurveTo(x + s * 0.5, y - s * 1.5, x + s, y); g.lineTo(x + s * 0.2, y); g.closePath(); g.fill();
  }
});

/** a painted panorama band: inward cylinder (radius R, from y0 up to y0 + h) in `segs` segments, centred at c */
export const panoramaBand = (parent: THREE.Object3D, c: V3, R: number, y0: number, h: number, o: BandOpts) => {
  const n = o.segs ?? 4, W = o.px ?? 4096, H = Math.round((W * h * n) / (TAU * R)) || 512;
  const Hc = Math.min(1024, Math.max(256, 2 ** Math.round(Math.log2(H))));
  for (let k = 0; k < n; k++) {
    // azimuth 0 = toward -z; the cylinder's theta 0 points to +z in three.js, so start at PI and go the other way round
    const t0 = Math.PI - ((k + 1) / n) * TAU, g = new THREE.CylinderGeometry(R, R, h, 48, 1, true, t0, TAU / n).translate(0, h / 2, 0);
    // three's cylinder uv runs u 0..1 along theta; flip so the canvas reads left-to-right from inside
    const uv = g.attributes.uv as THREE.BufferAttribute;
    for (let i = 0; i < uv.count; i++) uv.setX(i, 1 - uv.getX(i));
    const map = paintSeg(o, k, W, Hc);
    const m = new THREE.Mesh(g, new THREE.MeshBasicMaterial({ map, alphaTest: 0.5, side: THREE.BackSide, fog: false, toneMapped: true }));
    m.position.set(c[0], y0, c[2]); m.layers.set(NOINK); m.renderOrder = -0.4; m.frustumCulled = false;
    parent.add(m);
  }
};

// ======================================================================================================
// sky life
// ======================================================================================================
const fract = (x: number) => x - Math.floor(x);
const hash = (i: number, s = 0) => { const v = Math.sin(i * 127.1 + s * 311.7) * 43758.5453; return v - Math.floor(v); };
/** black kite (Milvus migrans), soaring silhouette with a forked tail; flap = 0 (glide) .. 1 (wings up) */
const drawKiteBird = (p: Pen, flap: number) => {
  const g = p.g, up = flap * 34;
  g.fillStyle = "#3a2e2e";
  g.beginPath();
  g.moveTo(128, 120);
  g.quadraticCurveTo(80, 110 - up, 18, 112 - up * 1.4);   // left wing leading edge
  g.quadraticCurveTo(70, 128 - up * 0.4, 112, 132);
  g.lineTo(118, 160); g.lineTo(128, 152); g.lineTo(138, 160); g.lineTo(144, 132);   // forked tail
  g.quadraticCurveTo(186, 128 - up * 0.4, 238, 112 - up * 1.4);
  g.quadraticCurveTo(176, 110 - up, 128, 120);
  g.fill();
  g.beginPath(); g.ellipse(128, 118, 9, 6, 0, 0, TAU); g.fill();
};
/** black kites circling over `c` (radius ~rad m, altitude alt m): n birds, pure function of t */
export const soaringBirds = (out: Stage, c: V3, t: number, n = 5, rad = 30, alt = 45, seed = 1) => {
  for (let i = 0; i < n; i++) {
    const sp = 0.09 + 0.05 * hash(i, seed), a = t * sp * TAU * (i % 2 ? 1 : -1) + hash(i, seed + 1) * TAU, rr = rad * (0.6 + 0.6 * hash(i, seed + 2));
    const x = c[0] + Math.cos(a) * rr, z = c[2] + Math.sin(a) * rr, y = alt + 12 * hash(i, seed + 3) + 2 * Math.sin(t * 0.7 + i);
    const flap = Math.round(Math.max(0, Math.sin(t * 5 + i * 1.3)) * (fract(t * 0.13 + hash(i, 4)) < 0.3 ? 1 : 0) * 4) / 4;
    out.fx.push({ key: `kiteBird|${flap}`, cw: 256, ch: 256, draw: (p) => drawKiteBird(p, flap), x, y, z, w: 1.6, h: 1.6, mode: "cut", rot: Math.sin(a) * 0.2 });
  }
};
const drawPaperKite = (p: Pen, col: string, col2: string) => {
  const g = p.g;
  g.fillStyle = col; g.beginPath(); g.moveTo(128, 20); g.lineTo(220, 110); g.lineTo(128, 200); g.lineTo(36, 110); g.closePath(); g.fill();
  g.fillStyle = col2; g.beginPath(); g.moveTo(128, 20); g.lineTo(220, 110); g.lineTo(128, 110); g.closePath(); g.fill();
  g.strokeStyle = "#3a2a24"; g.lineWidth = 5; g.beginPath(); g.moveTo(128, 20); g.lineTo(128, 200); g.moveTo(36, 110); g.quadraticCurveTo(128, 70, 220, 110); g.stroke();
  g.fillStyle = col2; g.beginPath(); g.moveTo(128, 196); g.lineTo(108, 236); g.lineTo(148, 236); g.closePath(); g.fill();   // tail tassel
};
export type KiteSpec = { anchor: V3; at: V3; col: string; col2: string };
/** paper kites (patang) flying from rooftops: the kite card sways around `at`, a thin string to `anchor` */
export class PaperKites {
  group = new THREE.Group();
  private lines: THREE.Line[] = [];
  constructor(private specs: KiteSpec[]) {
    const mat = new THREE.LineBasicMaterial({ color: "#5a4a44", transparent: true, opacity: 0.55, fog: true });
    for (let i = 0; i < specs.length; i++) {
      const g = new THREE.BufferGeometry(); g.setAttribute("position", new THREE.Float32BufferAttribute(new Array(3 * 13).fill(0), 3));
      const l = new THREE.Line(g, mat); l.layers.set(NOINK); l.frustumCulled = false;
      this.lines.push(l); this.group.add(l);
    }
  }
  update(out: Stage, t: number) {
    this.specs.forEach((s, i) => {
      const sw = Math.sin(t * 0.9 + i * 2.1), bob = Math.sin(t * 1.7 + i);
      const p: V3 = [s.at[0] + sw * 1.6, s.at[1] + bob * 0.8, s.at[2] + Math.cos(t * 0.6 + i) * 0.8];
      out.fx.push({ key: `pkite|${s.col}|${s.col2}`, cw: 256, ch: 256, draw: (pp) => drawPaperKite(pp, s.col, s.col2), x: p[0], y: p[1], z: p[2], w: 1.3, h: 1.3, mode: "cut", rot: sw * 0.25 });
      const pos = this.lines[i].geometry.attributes.position as THREE.BufferAttribute;
      for (let k = 0; k <= 12; k++) {
        const u = k / 12, sag = Math.sin(u * Math.PI) * 4;
        pos.setXYZ(k, s.anchor[0] + (p[0] - s.anchor[0]) * u, s.anchor[1] + (p[1] - s.anchor[1]) * u - sag, s.anchor[2] + (p[2] - s.anchor[2]) * u);
      }
      pos.needsUpdate = true;
    });
  }
}
/** dry grass tuft texture (cut-out), for clumps along wall bases and lane edges */
export const tuftTex = () => ctex("bdTuft", 256, 128, (g, r) => {
  g.clearRect(0, 0, 256, 128); g.lineCap = "round";
  for (let i = 0; i < 46; i++) {
    const x = 20 + r() * 216, l = U(r, 40, 110), a = -Math.PI / 2 + U(r, -0.7, 0.7);
    g.strokeStyle = pick(r, ["#b8a058", "#c8b46a", "#8a9a4a", "#a89048"]); g.lineWidth = U(r, 3, 5);
    g.beginPath(); g.moveTo(x, 128); g.quadraticCurveTo(x + Math.cos(a) * l * 0.5, 128 + Math.sin(a) * l * 0.6, x + Math.cos(a) * l, 128 + Math.sin(a) * l); g.stroke();
  }
});
export { mixHex };
