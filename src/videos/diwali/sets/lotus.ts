// Lotus flowers + lily pads (pond dressing for the Jal Mandir, the giant lotus Lakshmi rises on in the ocean of milk).
// Petals are cupped, pointed parametric surfaces (concave side to the flower's centre, tip curling in), painted
// cream at the base -> pink at the tip with soft veins. A flower = rings of petals around a seed pod (green-gold
// receptacle with seeds, ring of stamens). Static pond flowers are merged into a Batch; the giant lotus keeps its
// petals as separate meshes so they can open per frame.
import * as THREE from "three";
import { Batch, lam } from "../build";
import { ctex } from "../paint";
import { lathe, TRS } from "./temples";
import { NOINK } from "../ink";

/** one petal standing along +y (length L, width W), outer face +z, edges cupped toward -z, tip curled toward -z */
export const petalGeo = (L: number, W: number, cup = 0.3, curl = 0.18, nu = 12, nv = 8) => {
  const pos: number[] = [], uv: number[] = [], idx: number[] = [];
  for (let i = 0; i <= nu; i++) {
    const u = i / nu, w = (W / 2) * Math.pow(Math.sin(Math.PI * Math.pow(Math.min(u, 0.999), 0.72)), 0.75);
    for (let j = 0; j <= nv; j++) {
      const v = -1 + (2 * j) / nv;
      pos.push(v * w, L * u, -cup * v * v * w - curl * L * u * u);
      uv.push(j / nv, u);
    }
  }
  for (let i = 0; i < nu; i++) for (let j = 0; j < nv; j++) {
    const a = i * (nv + 1) + j, c = a + nv + 1;
    idx.push(a, a + 1, c, a + 1, c + 1, c);
  }
  const g = new THREE.BufferGeometry();
  g.setAttribute("position", new THREE.Float32BufferAttribute(pos, 3)); g.setAttribute("uv", new THREE.Float32BufferAttribute(uv, 2));
  g.setIndex(idx); g.computeVertexNormals();
  return g;
};
/** petal paint: v = 0 base .. 1 tip, cream -> rose -> deep pink tip, midrib + veins */
export const petalTex = (key: string, base: string, mid: string, tip: string) => ctex("lotusP_" + key, 128, 256, (g) => {
  const gr = g.createLinearGradient(0, 256, 0, 0);
  gr.addColorStop(0, base); gr.addColorStop(0.45, mid); gr.addColorStop(1, tip);
  g.fillStyle = gr; g.fillRect(0, 0, 128, 256);
  g.strokeStyle = "rgba(170,40,90,0.18)"; g.lineWidth = 2;
  for (let k = -3; k <= 3; k++) { g.beginPath(); g.moveTo(64, 256); g.quadraticCurveTo(64 + k * 14, 120, 64 + k * 9, 10); g.stroke(); }
  g.strokeStyle = "rgba(255,255,255,0.25)"; g.lineWidth = 3; g.beginPath(); g.moveTo(64, 256); g.lineTo(64, 20); g.stroke();
});
const podTex = () => ctex("lotusPod", 256, 256, (g) => {
  g.fillStyle = "#d8c24a"; g.fillRect(0, 0, 256, 256);
  const gr = g.createRadialGradient(128, 128, 10, 128, 128, 128); gr.addColorStop(0, "#c9d35a"); gr.addColorStop(1, "#e2b83e");
  g.fillStyle = gr; g.fillRect(0, 0, 256, 256);
  for (let i = 0; i < 18; i++) { const a = i * 2.39996, r = 14 + Math.sqrt(i) * 24; g.fillStyle = "#7d8a2c"; g.beginPath(); g.arc(128 + Math.cos(a) * r, 128 + Math.sin(a) * r, 7, 0, Math.PI * 2); g.fill(); }
});
export type Ring = { n: number; L: number; W: number; r0: number; closed: number; open: number; phase: number; cup?: number; curl?: number };
export const RINGS_GIANT: Ring[] = [
  { n: 9, L: 4.0, W: 2.5, r0: 0.95, closed: -0.2, open: 1.3, phase: 0, cup: 0.3, curl: 0.1 },
  { n: 9, L: 3.0, W: 2.0, r0: 0.8, closed: -0.22, open: 1.05, phase: 0.35, cup: 0.32, curl: 0.13 },
  { n: 8, L: 2.1, W: 1.45, r0: 0.62, closed: -0.27, open: 0.86, phase: 0.18, cup: 0.34, curl: 0.16 },
];
/** petal transform: yaw a around the axis, base at radius r0, leaning out by `lean` rad */
export const petalM = (a: number, r0: number, lean: number, s = 1) =>
  new THREE.Matrix4().makeRotationY(a).multiply(new THREE.Matrix4().makeTranslation(0, 0, r0 * s)).multiply(new THREE.Matrix4().makeRotationX(lean)).multiply(new THREE.Matrix4().makeScale(s, s, s));

/** pad paint: deep green with radial veins and a lighter rim (u around, v centre -> rim) */
const padTex = () => ctex("lilyPadT", 256, 64, (g) => {
  const gr = g.createLinearGradient(0, 64, 0, 0);
  gr.addColorStop(0, "#2f6a4c"); gr.addColorStop(0.8, "#3d7e58"); gr.addColorStop(1, "#5f9a63");
  g.fillStyle = gr; g.fillRect(0, 0, 256, 64);
  g.strokeStyle = "rgba(150,210,140,0.35)"; g.lineWidth = 2;
  for (let x = 4; x < 256; x += 16) { g.beginPath(); g.moveTo(x, 64); g.lineTo(x + 3, 4); g.stroke(); }
});
const padGeo = (() => {
  let g: THREE.BufferGeometry | null = null;
  return () => {
    if (g) return g;
    const n = 28, rings = 4, notch = 0.42, pos: number[] = [], uv: number[] = [], idx: number[] = [];
    for (let j = 0; j <= rings; j++) for (let i = 0; i <= n; i++) {
      const a = notch / 2 + ((Math.PI * 2 - notch) * i) / n, rr = j / rings;
      pos.push(Math.cos(a) * rr, 0.06 * (1 - rr * rr) + 0.012 * Math.sin(a * 5) * rr, Math.sin(a) * rr);
      uv.push(i / n * 4, 1 - rr);
    }
    for (let j = 0; j < rings; j++) for (let i = 0; i < n; i++) {
      const a = j * (n + 1) + i, c = a + n + 1;
      idx.push(a, a + 1, c, a + 1, c + 1, c); // counter-clockwise from above: the pad faces up
    }
    g = new THREE.BufferGeometry();
    g.setAttribute("position", new THREE.Float32BufferAttribute(pos, 3)); g.setAttribute("uv", new THREE.Float32BufferAttribute(uv, 2));
    g.setIndex(idx); g.computeVertexNormals();
    return g;
  };
})();
/** floating lily pad (radius r, notch toward yaw), slightly domed with a wavy rim; k 0..1 picks a green */
export const lilyPad = (b: Batch, x: number, y: number, z: number, r: number, yaw: number, k = 0) => {
  const m = lam("lilyPad" + (k < 0.5 ? "A" : "B"), () => ({ map: padTex(), color: k < 0.5 ? "#ffffff" : "#cfe6b8" }));
  b.add(padGeo(), m, TRS(x, y, z, yaw, r, r, r));
};
/** static pond lotus (merged): flower of size s at (x, y, z), open 0..1, palette pink | white */
export const pondLotus = (b: Batch, x: number, y: number, z: number, s: number, open: number, pal: "pink" | "white", yaw = 0) => {
  const m = pal === "pink"
    ? lam("lotusPink", () => ({ map: petalTex("pink", "#fff1f2", "#f7a8c8", "#e0508e"), side: THREE.DoubleSide }))
    : lam("lotusWhite", () => ({ map: petalTex("white", "#fffdf4", "#fff3f0", "#f4c9da"), side: THREE.DoubleSide }));
  const pod = lam("lotusPod", () => ({ map: podTex() }));
  const rings: Ring[] = [
    { n: 7, L: 0.34, W: 0.2, r0: 0.05, closed: 0.2, open: 1.05, phase: 0, cup: 0.3, curl: 0.12 },
    { n: 6, L: 0.28, W: 0.17, r0: 0.04, closed: 0.1, open: 0.62, phase: 0.45, cup: 0.32, curl: 0.16 },
  ];
  const base = TRS(x, y, z, yaw);
  for (const R of rings) {
    const g = petalGeo(R.L, R.W, R.cup, R.curl, 8, 6);
    for (let i = 0; i < R.n; i++) b.add(g, m, base.clone().multiply(petalM(R.phase + (i / R.n) * Math.PI * 2, R.r0, R.closed + (R.open - R.closed) * open, s)));
  }
  b.add(lathe([[0, 0], [0.05, 0.02], [0.07, 0.08], [0.065, 0.1], [0, 0.1]].map(([a, c]) => [a * s, c * s]), 12), pod, base);
};
/** the giant lotus: separate petal meshes (opened per frame), pod with seeds + stamens; base at the group origin */
export class GiantLotus {
  readonly group = new THREE.Group();
  readonly podTop: number;
  private petals: { mesh: THREE.Mesh; a: number; R: Ring }[] = [];
  constructor(scale = 1) {
    const m = lam("lotusGiant", () => ({ map: petalTex("giant", "#fff4f0", "#f9b3cf", "#e4569a"), side: THREE.DoubleSide }));
    for (const R of RINGS_GIANT) {
      const g = petalGeo(R.L * scale, R.W * scale, R.cup, R.curl, 16, 10);
      for (let i = 0; i < R.n; i++) {
        const mesh = new THREE.Mesh(g, m);
        mesh.castShadow = true; mesh.receiveShadow = true; mesh.matrixAutoUpdate = false;
        this.group.add(mesh);
        this.petals.push({ mesh, a: R.phase + (i / R.n) * Math.PI * 2, R });
      }
    }
    const b = new Batch(), pod = lam("lotusPodG", () => ({ map: podTex() })), gold = lam("lotusStamen", () => ({ color: "#ffd25a" }));
    const pr = 0.75 * scale;
    b.add(lathe([[0, -0.2], [0.55, -0.1], [0.9, 0.2], [1.0, 0.5], [0.97, 0.62], [0, 0.64]].map(([a, c]) => [a * pr, c * pr]), 36), pod);
    b.build(this.group);
    const sb = new Batch(), sg = new THREE.Group();
    for (let i = 0; i < 40; i++) {
      const a = i * 2.39996, rr = pr * (0.93 + 0.06 * ((i * 7) % 3));
      sb.add(new THREE.CylinderGeometry(0.035 * scale, 0.05 * scale, 0.32 * scale, 6).translate(0, 0.16 * scale, 0), gold,
        new THREE.Matrix4().makeRotationY(a).multiply(new THREE.Matrix4().makeTranslation(0, 0.3 * pr, rr)).multiply(new THREE.Matrix4().makeRotationX(0.3)));
    }
    sb.build(sg, false);
    sg.traverse((o) => o.layers.set(NOINK));
    this.group.add(sg);
    this.podTop = 0.64 * pr;
  }
  /** open 0 (bud) .. 1 (fully open); a soft breathing sway with t */
  set(open: number, t: number) {
    for (const p of this.petals) {
      const k = Math.min(1, Math.max(0, open * 1.15 - (p.R.r0 < 0.7 ? 0.15 : 0)));
      const lean = p.R.closed + (p.R.open - p.R.closed) * k + 0.015 * Math.sin(t * 1.3 + p.a * 3);
      p.mesh.matrix.copy(petalM(p.a, p.R.r0, lean));
    }
  }
}
