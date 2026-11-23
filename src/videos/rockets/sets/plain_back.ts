// POLLILUR BACKDROP (owner SETS-PLAIN): no view of the plain ever ends in a void.
//   tamilBand  - an inward-facing painted cylinder at ~1 km: the Tamil horizon in two depths (a far blue-green tree
//                line, then PALMYRA silhouettes, coconut groves, tamarind and banyan masses, thatched hamlets, a low
//                ridge of the Eastern Ghats far to the west), painted pre-hazed and tinted PER LIGHT every frame
//                (morning as painted, dawn warm-dark silhouettes against the sunrise, night near-black blue).
//   Cumulus    - big monsoon cumulus cards (paint.ts cloudHD in the light's cloud palette) stacked round the horizon,
//                hidden at night like the world's own cloud cards.
// Both are NOINK, unlit (MeshBasicMaterial), deterministic.
import * as THREE from "three";
import { ctex, rng, cloudHD } from "../paint";
import { NOINK } from "../ink";
import { lookOf } from "../lights";
import type { LightName } from "../lights";
import { TAU, U, pick, mixHex } from "./plain_kit";
import type { G, R } from "./plain_kit";

/** azimuth sectors (deg, 0 = toward -z = south, +90 = toward +x = west) kept low so a landmark stays clear */
type Low = [number, number][];
const HAZE = "#c9d6e2";
const paintSeg = (seed: number, k: number, n: number, W0: number, Hc: number, low: Low, ax: number) => ctex(`plBand_${seed}_${k}_${W0}`, W0, Hc, (g: G, r: R) => {
  g.clearRect(0, 0, W0, Hc);
  // paint in square-metre pixels: the virtual canvas is W0 / ax wide, squashed by ax into the texture
  g.save(); g.scale(ax, 1);
  const W = W0 / ax;
  const az = (x: number) => ((k + x / W) / n) * 360;
  const isLow = (x: number) => { const A = az(x); return low.some(([a, b]) => (A >= a && A <= b) || (A - 360 >= a && A - 360 <= b)); };
  const ground = Hc * 0.93;
  // 1) a far ridge (the Eastern Ghats) only toward the west / north-west, very pale
  g.fillStyle = mixHex("#8f9fba", HAZE, 0.6); g.beginPath(); g.moveTo(0, Hc);
  for (let x = 0; x <= W; x += 6) {
    const A = az(x), wk = Math.max(0, Math.cos(((A - 75) * Math.PI) / 180)) ** 3;
    const y = ground - wk * Hc * (0.2 + 0.12 * Math.sin(x * 0.011 + seed) + 0.06 * Math.sin(x * 0.037 + k)) * 0.9;
    g.lineTo(x, y);
  }
  g.lineTo(W, Hc); g.closePath(); g.fill();
  // 2) the far tree line: soft round crowns, blue-green and pale
  const crown = (x: number, base: number, h: number, col: string) => {
    const lobes = [[0, -0.62, 0.42, 0.36], [-0.32, -0.5, 0.3, 0.27], [0.33, -0.52, 0.31, 0.28], [0.06, -0.84, 0.26, 0.22]];
    g.fillStyle = mixHex(col, "#2c3a52", 0.22); for (const [dx, dy, rx, ry] of lobes) { g.beginPath(); g.ellipse(x + dx * h, base + dy * h + h * 0.05, rx * h, ry * h, 0, 0, TAU); g.fill(); }
    g.fillStyle = col; for (const [dx, dy, rx, ry] of lobes) { g.beginPath(); g.ellipse(x + dx * h - h * 0.03, base + dy * h - h * 0.02, rx * h * 0.9, ry * h * 0.86, 0, 0, TAU); g.fill(); }
  };
  for (let x = -20; x < W + 20; x += U(r, 10, 22)) {
    const low = isLow(x), h = (low ? U(r, 8, 14) : U(r, 16, 30)) * (Hc / 256);
    crown(x, ground + 2, h, mixHex(pick(r, ["#6f8f63", "#7a9a6a", "#668a5e"]), HAZE, 0.55));
  }
  // 3) palmyra silhouettes over the tree line (the Tamil signature): tall thin trunks, spiky round fans
  const palmyra = (x: number, base: number, h: number, col: string) => {
    g.strokeStyle = col; g.lineWidth = Math.max(1.5, h * 0.035); g.beginPath(); g.moveTo(x, base); g.quadraticCurveTo(x + h * 0.03, base - h * 0.5, x + h * 0.02, base - h * 0.88); g.stroke();
    const cx = x + h * 0.02, cy = base - h * 0.92, rr = h * 0.17;
    g.fillStyle = col;
    for (let i = 0; i < 16; i++) { const a = (i / 16) * TAU + 0.2, l = rr * (0.75 + 0.35 * ((i * 7) % 3) / 2); g.beginPath(); g.moveTo(cx, cy); g.lineTo(cx + Math.cos(a - 0.17) * l, cy + Math.sin(a - 0.17) * l * 0.85); g.lineTo(cx + Math.cos(a) * l * 1.12, cy + Math.sin(a) * l * 0.95); g.lineTo(cx + Math.cos(a + 0.17) * l, cy + Math.sin(a + 0.17) * l * 0.85); g.closePath(); g.fill(); }
    g.beginPath(); g.arc(cx, cy, rr * 0.55, 0, TAU); g.fill();
    g.fillStyle = mixHex(col, "#8a6a40", 0.35); g.beginPath(); g.ellipse(cx, cy + rr * 0.6, rr * 0.45, rr * 0.35, 0, 0, TAU); g.fill();
  };
  const coconut = (x: number, base: number, h: number, col: string) => {
    g.strokeStyle = col; g.lineWidth = Math.max(1.4, h * 0.03); g.beginPath(); g.moveTo(x, base); g.quadraticCurveTo(x + h * 0.15, base - h * 0.5, x + h * 0.08, base - h); g.stroke();
    const cx = x + h * 0.08, cy = base - h;
    g.lineWidth = Math.max(1.2, h * 0.025);
    for (let i = 0; i < 9; i++) { const a = -Math.PI / 2 + (i - 4) * 0.42, l = h * 0.26; g.beginPath(); g.moveTo(cx, cy); g.quadraticCurveTo(cx + Math.cos(a) * l * 0.6, cy + Math.sin(a) * l * 0.6 - l * 0.2, cx + Math.cos(a) * l, cy + Math.sin(a) * l * 0.4 + l * 0.35); g.stroke(); }
  };
  // 4) hamlets: low mud walls, steep thatch, a lime-washed shrine here and there
  for (let c = 0; c < 4; c++) {
    let x = U(r, 0.05, 0.9) * W;
    if (isLow(x)) continue;
    const nH = 3 + Math.floor(r() * 4), s = Hc / 256;
    for (let i = 0; i < nH; i++) {
      const w = U(r, 9, 16) * s, h = U(r, 5, 8) * s, y = ground + U(r, -1, 2);
      g.fillStyle = mixHex(pick(r, ["#a8704e", "#b8845a", "#c79a70"]), HAZE, 0.45); g.fillRect(x, y - h, w, h);
      g.fillStyle = mixHex("#8a7a5a", HAZE, 0.45); g.beginPath(); g.moveTo(x - 2 * s, y - h); g.lineTo(x + w / 2, y - h - h * 0.9); g.lineTo(x + w + 2 * s, y - h); g.closePath(); g.fill();
      x += w + U(r, 1, 5) * s;
    }
  }
  // 5) the near band: bigger palmyras in groups, coconut groves, tamarind / banyan masses
  for (let x = -30; x < W + 30; x += U(r, 18, 60) * (Hc / 256)) {
    const low = isLow(x), s = Hc / 256, kind = r();
    if (low && r() < 0.7) continue;
    if (kind < 0.5) { const n = 1 + Math.floor(r() * 4); for (let i = 0; i < n; i++) palmyra(x + i * U(r, 6, 14) * s, ground + U(r, 1, 5), (low ? U(r, 16, 24) : U(r, 26, 44)) * s, mixHex(pick(r, ["#3e4a32", "#465238", "#3a4430"]), HAZE, 0.42)); }
    else if (kind < 0.7) { const n = 2 + Math.floor(r() * 4); for (let i = 0; i < n; i++) coconut(x + i * U(r, 5, 10) * s, ground + U(r, 0, 4), (low ? 14 : U(r, 22, 34)) * s, mixHex("#4a5a34", HAZE, 0.42)); }
    else crown(x, ground + U(r, 2, 6), (low ? U(r, 10, 16) : U(r, 22, 40)) * s, mixHex(pick(r, ["#4f6e3e", "#587a44", "#4a663a"]), HAZE, 0.4));
  }
  // 6) haze toward the foot (the plain meets the trees in a pale band)
  const gr = g.createLinearGradient(0, ground - Hc * 0.18, 0, Hc);
  gr.addColorStop(0, "rgba(201,214,226,0)"); gr.addColorStop(1, "rgba(201,214,226,0.55)");
  g.globalCompositeOperation = "source-atop"; g.fillStyle = gr; g.fillRect(0, 0, W, Hc); g.globalCompositeOperation = "source-over";
  g.fillStyle = mixHex("#9aa86e", HAZE, 0.5); g.fillRect(0, ground, W, Hc - ground);
  g.restore();
});
/** per-light multiplier of the painted band (its colours are the morning's) */
const BAND_TINT: Record<string, [number, number, number]> = {
  morning: [1, 1, 1], day: [1, 1, 1], dawn: [0.52, 0.42, 0.5], golden: [0.85, 0.72, 0.62], night: [0.1, 0.11, 0.2], overcast: [0.82, 0.84, 0.88], sunset: [0.6, 0.48, 0.5],
};
export class TamilBand {
  readonly group = new THREE.Group();
  private mats: THREE.MeshBasicMaterial[] = [];
  constructor(c: [number, number, number], R0: number, y0: number, h: number, seed = 5, segs = 8, px = 2048, low: Low = []) {
    const Hc = 512, ax = (h / Hc) / ((TAU * R0) / segs / px);
    for (let k = 0; k < segs; k++) {
      const t0 = Math.PI - ((k + 1) / segs) * TAU, g = new THREE.CylinderGeometry(R0, R0, h, 64, 1, true, t0, TAU / segs).translate(0, h / 2, 0);
      const uv = g.attributes.uv as THREE.BufferAttribute;
      for (let i = 0; i < uv.count; i++) uv.setX(i, 1 - uv.getX(i));
      const mat = new THREE.MeshBasicMaterial({ map: paintSeg(seed, k, segs, px, Hc, low, ax), alphaTest: 0.5, side: THREE.BackSide, fog: false });
      const m = new THREE.Mesh(g, mat);
      m.position.set(c[0], y0, c[2]); m.layers.set(NOINK); m.renderOrder = -0.4; m.frustumCulled = false;
      this.mats.push(mat); this.group.add(m);
    }
  }
  update(light: LightName) {
    const t = BAND_TINT[light] ?? BAND_TINT.morning;
    for (const m of this.mats) m.color.setRGB(t[0], t[1], t[2]);
  }
}

/** big monsoon cumulus round the horizon (camera-facing about y, the light's cloud palette) */
export class Cumulus {
  readonly group = new THREE.Group();
  private items: { m: THREE.Mesh; mat: THREE.MeshBasicMaterial; k: number }[] = [];
  private maps = new Map<string, THREE.Texture[]>();
  constructor(c: [number, number, number], n = 14, seed = 9) {
    const r = rng(seed);
    for (let i = 0; i < n; i++) {
      const a = (i / n) * TAU + U(r, -0.15, 0.15), d = U(r, 980, 1250), w = U(r, 300, 520);
      const mat = new THREE.MeshBasicMaterial({ transparent: true, depthWrite: false, fog: false, color: new THREE.Color(1.05, 1.05, 1.05) });
      const m = new THREE.Mesh(new THREE.PlaneGeometry(1, 1), mat);
      m.position.set(c[0] + Math.sin(a) * d, U(r, 70, 170) + w * 0.18, c[2] - Math.cos(a) * d); m.scale.set(w, w * 0.5, 1);
      m.layers.set(NOINK); m.renderOrder = -0.6; m.frustumCulled = false;
      this.items.push({ m, mat, k: i % 4 }); this.group.add(m);
    }
  }
  update(light: LightName, cam: THREE.Vector3) {
    let maps = this.maps.get(light);
    if (!maps) { maps = [0, 1, 2, 3].map((k) => cloudHD(k, lookOf(light).cloud)); this.maps.set(light, maps); } // the world's own 4 cloud shapes: shared textures
    const K = lookOf(light), show = K.clouds ?? light !== "night";
    for (const it of this.items) {
      it.m.visible = show;
      it.m.lookAt(cam.x, it.m.position.y, cam.z);
      if (it.mat.map !== maps[it.k]) { it.mat.map = maps[it.k]; it.mat.needsUpdate = true; }
    }
  }
}
