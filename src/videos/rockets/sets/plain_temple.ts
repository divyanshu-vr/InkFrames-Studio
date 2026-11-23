// POLLILUR ARCHITECTURE (owner SETS-PLAIN): the Kanchipuram GOPURAMS on the south horizon (Hunter c. 1792, is_01;
// Ekambareswarar is_02 / is_03, Varadaraja is_04), the village shrine of Pullalur ("the village of Pullalur, with a
// pagoda": a small Dravidian vimana with a pillared porch and a striped enclosure wall) and the Tamil village houses
// (mud walls, steep palmyra-leaf thatch, the front verandah, the tinnai bench, kolam dots at the door).
// A gopuram: a granite base (plinth, pilastered walls, the tall gateway, a cornice), then n stucco TIERS tapering with
// a slightly concave silhouette, each tier = a core block + a projecting cornice + a parapet row of miniature
// pavilions (barrel-roofed shalas, domed kutas), the central bay with a dark window on every tier; crowned by the
// barrel-vault shala with its horseshoe gable ends and a row of gilded kalashas. No figures, no deities, no script:
// the sculpture is suggested by painted niches and pilasters only.
import * as THREE from "three";
import { Batch, lam, roundBox, latheProfile } from "../build";
import { ctex, rng } from "../paint";
import { roundBox as orb, thatchSlab } from "./organic";
import { M as VM, mudTex, doorway, PAL } from "./villagekit";
import { Frame } from "./arch";
import { TAU, U, V, TRS, cached, mixHex, pick } from "./plain_kit";
import type { GopuramSpec, R, G } from "./plain_kit";

// ---------------- painted surfaces ----------------
/** stucco relief: courses of pilasters and dark niches with small pavilion arches (no figures) - 1024 px = 6 m */
const stuccoTex = (key: string, base: string) => ctex("plStucco_" + key, 1024, 1024, (g, r) => {
  const S = 1024;
  g.fillStyle = base; g.fillRect(0, 0, S, S);
  const dark = mixHex(base, "#352c22", 0.72), mid = mixHex(base, "#5e4c38", 0.42), lit = mixHex(base, "#fff6e4", 0.5);
  const rows = 4;
  for (let j = 0; j < rows; j++) {
    const y0 = (j * S) / rows, h = S / rows;
    // a moulding band at the foot of each course
    g.fillStyle = mid; g.fillRect(0, y0 + h - 20, S, 12); g.fillStyle = lit; g.fillRect(0, y0 + h - 24, S, 4);
    // pilaster rhythm with niches between them
    for (let x = U(r, 0, 20); x < S; x += U(r, 54, 74)) {
      g.fillStyle = lit; g.fillRect(x, y0 + 14, 9, h - 40);
      g.fillStyle = mid; g.fillRect(x + 9, y0 + 14, 4, h - 40);
      const nx = x + 20, nw = U(r, 22, 34), nh = h * U(r, 0.45, 0.62), ny = y0 + h - 30 - nh;
      g.fillStyle = dark; g.beginPath(); g.moveTo(nx, ny + nh); g.lineTo(nx, ny + nw * 0.5); g.quadraticCurveTo(nx + nw / 2, ny - nw * 0.35, nx + nw, ny + nw * 0.5); g.lineTo(nx + nw, ny + nh); g.closePath(); g.fill();
      g.fillStyle = mixHex(base, "#8a7a62", 0.45); g.fillRect(nx + nw * 0.3, ny + nh * 0.35, nw * 0.4, nh * 0.6); // a statue-shaped boss, abstract
      g.strokeStyle = lit; g.lineWidth = 3; g.beginPath(); g.moveTo(nx - 3, ny + nw * 0.5); g.quadraticCurveTo(nx + nw / 2, ny - nw * 0.6, nx + nw + 3, ny + nw * 0.5); g.stroke();
    }
  }
  for (let i = 0; i < 900; i++) { g.fillStyle = r() < 0.5 ? "rgba(60,44,30,0.12)" : "rgba(255,250,236,0.12)"; g.fillRect(r() * S, r() * S, U(r, 2, 8), U(r, 2, 8)); }
  for (let i = 0; i < 26; i++) { const x = r() * S; const gr = g.createLinearGradient(x, 0, x + 30, 0); gr.addColorStop(0, "rgba(80,70,60,0)"); gr.addColorStop(0.5, "rgba(80,70,60,0.10)"); gr.addColorStop(1, "rgba(80,70,60,0)"); g.fillStyle = gr; g.fillRect(x, 0, 30, S); }
});
/** granite: big ashlar courses with pilasters, weathered dark */
const graniteTex = () => ctex("plGranite", 1024, 1024, (g, r) => {
  const S = 1024;
  g.fillStyle = "#8f877a"; g.fillRect(0, 0, S, S);
  for (let y = 0; y < S; y += 64) {
    let x = U(r, -60, 0);
    while (x < S) { const w = U(r, 90, 200); g.fillStyle = pick(r, ["#958c7e", "#878074", "#9c9384", "#7f786c"]); g.fillRect(x + 2, y + 2, w - 4, 60); x += w; }
    g.fillStyle = "rgba(40,34,28,0.5)"; g.fillRect(0, y, S, 3);
  }
  for (let x = 40; x < S; x += 128) { g.fillStyle = "rgba(255,248,232,0.18)"; g.fillRect(x, 0, 14, S); g.fillStyle = "rgba(30,26,22,0.25)"; g.fillRect(x + 14, 0, 6, S); }
  for (let i = 0; i < 1400; i++) { g.fillStyle = r() < 0.5 ? "rgba(30,26,22,0.18)" : "rgba(240,236,226,0.12)"; g.fillRect(r() * S, r() * S, U(r, 1, 4), U(r, 1, 4)); }
  for (let i = 0; i < 12; i++) { const x = r() * S; g.fillStyle = "rgba(40,36,30,0.12)"; g.fillRect(x, 0, U(r, 10, 40), S); }
});
const MAT = {
  stucco: () => lam("plGopStucco", () => ({ map: stuccoTex("a", "#bf9a6c") }), { rough: 0.92 }),
  stuccoW: () => lam("plGopStuccoW", () => ({ map: stuccoTex("w", "#e2d6bc") }), { rough: 0.92 }),
  granite: () => lam("plGopGranite", () => ({ map: graniteTex() }), { rough: 0.9 }),
  dark: () => lam("plGopDark", () => ({ color: "#2e261f" }), { rough: 1, env: 0.2 }),
  trim: () => lam("plGopTrim", () => ({ color: "#dcc39a" }), { rough: 0.9 }),
  gilt: () => lam("plGopGilt", () => ({ color: "#c08a3e" }), { metal: 1, rough: 0.38 }),
  shalaRoof: () => lam("plGopShala", () => ({ color: "#c4a072" }), { rough: 0.9 }),
};

// ---------------- unit pieces ----------------
/** a miniature barrel-roofed pavilion (shala) on the parapets: base block + a half-cylinder roof with gable ends,
 *  unit width 1 (along x), depth 0.6, height 1 */
const shalaGeo = () => cached("plShalaG", () => {
  const blk = roundBox([-0.5, 0, -0.3], [0.5, 0.45, 0.3], 0.04, 1);
  const roof = new THREE.CylinderGeometry(0.36, 0.36, 1.06, 12, 1, false, 0, Math.PI).rotateZ(Math.PI / 2).translate(0, 0.45, 0);
  roof.scale(1, 1.3, 0.95);
  const fin = new THREE.SphereGeometry(0.1, 8, 6).translate(0, 0.95, 0);
  return merge([blk, roof, fin]);
});
/** a miniature domed pavilion (kuta): square base + a rounded dome + a knob; unit 0.7 wide, 1 high */
const kutaGeo = () => cached("plKutaG", () => {
  const blk = roundBox([-0.35, 0, -0.35], [0.35, 0.42, 0.35], 0.04, 1);
  const dome = latheProfile([[0.0, 0.42], [0.36, 0.42], [0.42, 0.52], [0.38, 0.7], [0.22, 0.84], [0.06, 0.9], [0.08, 0.98], [0.0, 1.02]], 12);
  return merge([blk, dome]);
});
/** a kalasha finial (gilded pot with a spike), unit height 1 */
const kalashaGeo = () => cached("plKalashaG", () => latheProfile([[0, 0], [0.16, 0], [0.2, 0.08], [0.28, 0.22], [0.24, 0.36], [0.12, 0.44], [0.16, 0.5], [0.1, 0.58], [0.14, 0.66], [0.04, 0.78], [0.03, 0.95], [0, 1.0]], 12));
const merge = (gs: THREE.BufferGeometry[]) => {
  const out: THREE.BufferGeometry[] = gs.map((g) => {
    const n = g.index ? g.toNonIndexed() : g;
    if (!n.attributes.normal) n.computeVertexNormals();
    const x = new THREE.BufferGeometry();
    x.setAttribute("position", n.attributes.position); x.setAttribute("normal", n.attributes.normal);
    x.setAttribute("uv", n.attributes.uv ?? new THREE.Float32BufferAttribute(new Float32Array(n.attributes.position.count * 2), 2));
    return x;
  });
  const pos: number[] = [], nor: number[] = [], uv: number[] = [];
  for (const g of out) { pos.push(...(g.attributes.position.array as Float32Array)); nor.push(...(g.attributes.normal.array as Float32Array)); uv.push(...(g.attributes.uv.array as Float32Array)); }
  const g = new THREE.BufferGeometry();
  g.setAttribute("position", new THREE.Float32BufferAttribute(pos, 3)); g.setAttribute("normal", new THREE.Float32BufferAttribute(nor, 3)); g.setAttribute("uv", new THREE.Float32BufferAttribute(uv, 2));
  return g;
};

// =====================================================================================================================
// GOPURAM
// =====================================================================================================================
/** build one gopuram into the batch. Local frame: x along the long face, z = depth; the face that looks NORTH (+z,
 *  toward the plain) is the one the films sees. Returns the crown top (world) and the base footprint. */
export const gopuram = (b: Batch, s: GopuramSpec, seed = 1) => {
  const r = rng(seed * 71 + 3), F = TRS(s.x, 0, s.z, s.yaw ?? 0), at = (m: THREE.Matrix4) => F.clone().multiply(m);
  const add = (g: THREE.BufferGeometry, mat: THREE.Material, m = new THREE.Matrix4()) => b.add(g, mat, at(m));
  const box = (mat: THREE.Material, x0: number, x1: number, y0: number, y1: number, z0: number, z1: number, rr = 0.15, tile = 6) =>
    add(roundBox([x0, y0, z0], [x1, y1, z1], rr, tile), mat);
  const Hh = s.h, hb = Hh * 0.21, ht = Hh * 0.67, hc = Hh - hb - ht, W = s.w, D = s.d;
  const st = MAT.stucco(), gr = MAT.granite(), dk = MAT.dark(), tr = MAT.trim(), gilt = MAT.gilt();
  // ---- granite base: plinth, walls, the gateway, the cornice ----
  box(gr, -W / 2 - 0.9, W / 2 + 0.9, 0, 1.4, -D / 2 - 0.9, D / 2 + 0.9, 0.2, 6);
  box(gr, -W / 2, W / 2, 1.4, hb - 0.9, -D / 2, D / 2, 0.12, 6);
  // projecting bays either side of the gateway (the wall steps in and out)
  for (const sx of [-1, 1]) {
    box(gr, sx * W * 0.13, sx * W * 0.3, 1.4, hb - 0.9, -D / 2 - 0.5, D / 2 + 0.5, 0.1, 6);
    box(gr, sx * W * 0.36, sx * W * 0.47, 1.4, hb - 0.9, -D / 2 - 0.35, D / 2 + 0.35, 0.1, 6);
  }
  const gw = W * 0.17, gh = hb * 0.66;
  for (const sz of [-1, 1]) {
    box(dk, -gw / 2, gw / 2, 1.4, 1.4 + gh, sz * (D / 2 - 1.5), sz * (D / 2 + 0.55), 0.05, 6);
    box(tr, -gw / 2 - 0.5, gw / 2 + 0.5, 1.4 + gh, 1.4 + gh + 0.5, sz * (D / 2 + 0.2), sz * (D / 2 + 0.75), 0.08, 6);
  }
  box(tr, -W / 2 - 0.7, W / 2 + 0.7, hb - 0.9, hb - 0.3, -D / 2 - 0.7, D / 2 + 0.7, 0.25, 6);
  box(gr, -W / 2 - 0.2, W / 2 + 0.2, hb - 0.3, hb, -D / 2 - 0.2, D / 2 + 0.2, 0.08, 6);
  // ---- the tiers ----
  const n = s.tiers, th = ht / n, wb = W * 0.94, wt = W * 0.4, db = D * 0.92, dtp = D * 0.5;
  const shG = shalaGeo(), kuG = kutaGeo();
  let topW = wt, topD = dtp;
  for (let i = 0; i < n; i++) {
    const u = i / n, u1 = (i + 1) / n, y0 = hb + i * th;
    const w0 = wb - (wb - wt) * Math.pow(u, 0.86), w1 = wb - (wb - wt) * Math.pow(u1, 0.86);
    const d0 = db - (db - dtp) * Math.pow(u, 0.86);
    const wc = (w0 + w1) / 2 * 0.96, dc = d0 * 0.94;
    // core (stucco relief) recessed between projecting BAYS (the central shala bay, two side bays, the corner kutas):
    // the vertical rhythm of light and shade that makes a gopuram read
    box(st, -wc / 2, wc / 2, y0, y0 + th * 0.64, -dc / 2, dc / 2, 0.08, 6);
    const pr = Math.max(0.3, th * 0.09);
    for (const [bx, bwk, pk] of [[0, 0.24, 1.2], [-0.3, 0.13, 0.75], [0.3, 0.13, 0.75], [-0.455, 0.09, 0.5], [0.455, 0.09, 0.5]] as [number, number, number][]) {
      const bw = wc * bwk, cx = bx * wc;
      box(st, cx - bw / 2, cx + bw / 2, y0, y0 + th * (bx === 0 ? 0.7 : 0.66), -dc / 2 - pr * pk, dc / 2 + pr * pk, 0.08, 6);
      for (const sz of [-1, 1]) {
        const ww = Math.min(bw * (bx === 0 ? 0.42 : 0.36), bx === 0 ? 2.2 : 1.1), wh = th * (bx === 0 ? 0.42 : 0.3);
        box(dk, cx - ww / 2, cx + ww / 2, y0 + th * 0.12, y0 + th * 0.12 + wh, sz * (dc / 2 + pr * pk - 0.25), sz * (dc / 2 + pr * pk + 0.06), 0.04, 6);
      }
    }
    for (const sx of [-1, 1]) box(st, sx * wc / 2 - sx * 0.1, sx * (wc / 2 + pr * 0.8), y0, y0 + th * 0.66, -dc * 0.16, dc * 0.16, 0.08, 6);
    // the cornice (kapota): a deep rounded projecting band (a dark shadow line under it)
    box(tr, -w0 / 2 - 0.45, w0 / 2 + 0.45, y0 + th * 0.62, y0 + th * 0.75, -d0 / 2 - 0.45 - pr, d0 / 2 + 0.45 + pr, Math.min(0.22, th * 0.06), 6);
    box(dk, -w0 / 2 - 0.1, w0 / 2 + 0.1, y0 + th * 0.6, y0 + th * 0.625, -d0 / 2 - 0.1 - pr, d0 / 2 + 0.1 + pr, 0.01, 6);
    // the parapet of miniature pavilions along both long faces and the short faces
    const ph = th * 0.3, py = y0 + th * 0.74, step = Math.max(1.3, ph * 1.25);
    const nL = Math.max(3, Math.floor(w0 / step)), sL = w0 / nL;
    for (const sz of [-1, 1]) for (let k = 0; k < nL; k++) {
      const x = -w0 / 2 + sL * (k + 0.5), corner = k === 0 || k === nL - 1, mid = Math.abs(x) < sL * 0.6;
      const sc = corner ? sL * 0.82 : mid ? sL * 1.1 : sL * 0.78;
      add(corner || (k % 2 === 1 && !mid) ? kuG : shG, st, new THREE.Matrix4().compose(V(x, py, sz * (d0 / 2 - 0.15)), new THREE.Quaternion(), V(sc, ph * (mid ? 1.15 : 1), Math.min(sc, d0 * 0.2))));
    }
    const nS = Math.max(2, Math.floor(d0 / step)), sS = d0 / nS;
    for (const sx of [-1, 1]) for (let k = 1; k < nS - 1; k++) {
      const z = -d0 / 2 + sS * (k + 0.5);
      add(shG, st, new THREE.Matrix4().compose(V(sx * (w0 / 2 - 0.15), py, z), new THREE.Quaternion().setFromAxisAngle(V(0, 1, 0), Math.PI / 2), V(sS * 0.8, ph, Math.min(sS * 0.8, w0 * 0.2))));
    }
    topW = w1; topD = db - (db - dtp) * Math.pow(u1, 0.86);
  }
  // ---- the crown: a barrel vault with horseshoe gables and a row of kalashas ----
  const yc = hb + ht, L = topW * 0.96, rad = Math.min(topD * 0.55, hc * 0.62);
  box(tr, -topW / 2 - 0.3, topW / 2 + 0.3, yc - 0.2, yc + 0.6, -topD / 2 - 0.3, topD / 2 + 0.3, 0.2, 6);
  const vault = new THREE.CylinderGeometry(rad, rad, L, 24, 1, false, 0, Math.PI).rotateZ(Math.PI / 2);
  vault.scale(1, hc * 0.72 / rad, 1).translate(0, yc + 0.6, 0);
  add(vault, MAT.shalaRoof());
  // gable ends: horseshoe plates standing proud at both ends (the kirtimukha "horns")
  const shoe = new THREE.Shape();
  const R1 = rad * 1.25, R0 = rad * 0.82;
  shoe.absarc(0, 0, R1, -0.35, Math.PI + 0.35, false);
  shoe.absarc(0, 0, R0, Math.PI + 0.35, -0.35, true);
  const shoeG = new THREE.ExtrudeGeometry(shoe, { depth: 0.5, bevelEnabled: true, bevelThickness: 0.08, bevelSize: 0.08, bevelSegments: 2, curveSegments: 20 }).rotateY(Math.PI / 2);
  shoeG.scale(1, hc * 0.72 / rad, 1);
  for (const sx of [-1, 1]) add(shoeG, tr, new THREE.Matrix4().makeTranslation(sx > 0 ? L / 2 - 0.1 : -L / 2 - 0.4, yc + 0.6, 0));
  const nk = s.tiers >= 9 ? 11 : s.tiers >= 7 ? 9 : 7, kh = hc * 0.42, ytop = yc + 0.6 + hc * 0.72;
  for (let k = 0; k < nk; k++) {
    const x = -L / 2 + (L * (k + 0.5)) / nk;
    add(kalashaGeo(), gilt, new THREE.Matrix4().compose(V(x, ytop - 0.25, 0), new THREE.Quaternion(), V(kh * 0.75, kh, kh * 0.75)));
  }
  void r; void TAU;
  return { top: V(s.x, ytop + kh, s.z), base: [W + 1.8, D + 1.8] as [number, number] };
};

// =====================================================================================================================
// THE VILLAGE SHRINE (a small Dravidian vimana with a porch, in a striped enclosure)
// =====================================================================================================================
const stripeWallTex = () => ctex("plStripeWall", 512, 256, (g, r) => {
  g.fillStyle = "#ece2cc"; g.fillRect(0, 0, 512, 256);
  for (let x = 0; x < 512; x += 64) { g.fillStyle = "#b8573a"; g.fillRect(x + 32, 18, 32, 238); }
  g.fillStyle = "#d9cdb2"; g.fillRect(0, 0, 512, 18);
  for (let i = 0; i < 300; i++) { g.fillStyle = r() < 0.5 ? "rgba(90,70,50,0.12)" : "rgba(255,255,250,0.15)"; g.fillRect(r() * 512, r() * 256, U(r, 2, 10), U(r, 2, 8)); }
  for (let i = 0; i < 8; i++) { const x = r() * 512; const gr = g.createLinearGradient(0, 160, 0, 256); gr.addColorStop(0, "rgba(90,70,50,0)"); gr.addColorStop(1, "rgba(90,70,50,0.25)"); g.fillStyle = gr; g.fillRect(x, 160, U(r, 20, 60), 96); }
});
/** the red-and-white striped temple wall (kavi stripes), uv u = metres / 4 along the wall, v = 0..1 up */
export const stripedWallMat = () => lam("plStripeWallM", () => ({ map: stripeWallTex() }), { rough: 0.95 });
/** the shrine at (x, z) facing +x (toward the road, east is -x... it faces the road at its east), y0 = ground */
export const shrine = (b: Batch, x: number, z: number, y0: number, yaw: number) => {
  const F = TRS(x, y0, z, yaw), add = (g: THREE.BufferGeometry, mat: THREE.Material, m = new THREE.Matrix4()) => b.add(g, mat, F.clone().multiply(m));
  const box = (mat: THREE.Material, x0: number, x1: number, y0b: number, y1: number, z0: number, z1: number, rr = 0.05, tile = 3) => add(roundBox([x0, y0b, z0], [x1, y1, z1], rr, tile), mat);
  const st = MAT.stuccoW(), gr = MAT.granite(), tr = MAT.trim(), dk = MAT.dark(), gilt = MAT.gilt();
  // enclosure wall with red-and-white stripes (local frame: the shrine faces +z)
  const wall = stripedWallMat();
  const EW = 15, ED = 17, EH = 2.2;
  const wseg = (x0: number, z0: number, x1: number, z1: number) => {
    const L = Math.hypot(x1 - x0, z1 - z0), a = Math.atan2(z1 - z0, x1 - x0);
    const g = roundBox([-L / 2, 0, -0.3], [L / 2, EH, 0.3], 0.06, 0);
    const uv = g.attributes.uv as THREE.BufferAttribute, p = g.attributes.position as THREE.BufferAttribute;
    for (let i = 0; i < uv.count; i++) uv.setXY(i, (p.getX(i) + L / 2) / 4, p.getY(i) / EH);
    add(g, wall, new THREE.Matrix4().compose(V((x0 + x1) / 2, 0, (z0 + z1) / 2), new THREE.Quaternion().setFromAxisAngle(V(0, 1, 0), -a), V(1, 1, 1)));
    add(roundBox([-L / 2 - 0.05, EH, -0.36], [L / 2 + 0.05, EH + 0.18, 0.36], 0.06, 2), tr, new THREE.Matrix4().compose(V((x0 + x1) / 2, 0, (z0 + z1) / 2), new THREE.Quaternion().setFromAxisAngle(V(0, 1, 0), -a), V(1, 1, 1)));
  };
  wseg(-EW / 2, -ED / 2, EW / 2, -ED / 2); wseg(-EW / 2, -ED / 2, -EW / 2, ED / 2); wseg(EW / 2, -ED / 2, EW / 2, ED / 2);
  wseg(-EW / 2, ED / 2, -1.6, ED / 2); wseg(1.6, ED / 2, EW / 2, ED / 2);
  // the gate: two pillars and a lintel with a small barrel crown
  for (const sx of [-1, 1]) box(st, sx * 1.6 - 0.35, sx * 1.6 + 0.35, 0, 3.0, ED / 2 - 0.4, ED / 2 + 0.4, 0.06);
  box(st, -2.1, 2.1, 3.0, 3.6, ED / 2 - 0.5, ED / 2 + 0.5, 0.08);
  add(shalaGeo(), tr, new THREE.Matrix4().compose(V(0, 3.6, ED / 2), new THREE.Quaternion(), V(3.6, 1.2, 1.0)));
  for (const kx of [-1.1, 0, 1.1]) add(kalashaGeo(), gilt, new THREE.Matrix4().compose(V(kx, 4.62, ED / 2), new THREE.Quaternion(), V(0.32, 0.5, 0.32)));
  // the vimana: granite base mouldings, stucco walls with pilasters, two tiers, the dome, the kalasha
  const cz = -2.2;
  box(gr, -3.2, 3.2, 0, 0.9, cz - 3.2, cz + 3.2, 0.1);
  box(tr, -3.0, 3.0, 0.9, 1.1, cz - 3.0, cz + 3.0, 0.05);
  box(st, -2.7, 2.7, 1.1, 4.0, cz - 2.7, cz + 2.7, 0.05);
  for (const sx of [-1, 1]) for (const k of [0.25, 0.75]) box(tr, sx * 2.7 * k - 0.18, sx * 2.7 * k + 0.18, 1.1, 4.0, cz + 2.65, cz + 2.85, 0.03);
  box(tr, -3.1, 3.1, 4.0, 4.35, cz - 3.1, cz + 3.1, 0.12);
  box(st, -2.2, 2.2, 4.35, 5.6, cz - 2.2, cz + 2.2, 0.05);
  box(tr, -2.5, 2.5, 5.6, 5.85, cz - 2.5, cz + 2.5, 0.1);
  for (const [px, pz] of [[-2.3, -2.3], [2.3, -2.3], [-2.3, 2.3], [2.3, 2.3], [0, 2.4], [0, -2.4], [2.4, 0], [-2.4, 0]] as [number, number][])
    add(kutaGeo(), st, new THREE.Matrix4().compose(V(px, 5.85, cz + pz), new THREE.Quaternion(), V(0.9, 0.9, 0.9)));
  // the griva (neck) and an octagonal shikhara with a lotus band, the kalasha
  add(latheProfile([[1.25, 5.85], [1.25, 6.55], [1.05, 6.6], [1.05, 6.7], [1.4, 6.78], [1.62, 6.95], [1.6, 7.25], [1.42, 7.55], [1.05, 7.8], [0.55, 7.95], [0.25, 8.0], [0, 8.02]], 8).rotateY(Math.PI / 8).translate(0, 0, cz), tr);
  for (let k = 0; k < 8; k++) { const a = (k / 8) * TAU + Math.PI / 8; add(kutaGeo(), st, new THREE.Matrix4().compose(V(Math.cos(a) * 1.55, 6.62, cz + Math.sin(a) * 1.55), new THREE.Quaternion(), V(0.42, 0.42, 0.42))); }
  add(kalashaGeo(), gilt, new THREE.Matrix4().compose(V(0, 7.98, cz), new THREE.Quaternion(), V(0.55, 0.85, 0.55)));
  // the porch (mandapa): four granite pillars, a flat roof with a cornice, the dark doorway behind it
  box(gr, -2.3, 2.3, 0, 0.75, cz + 2.7, cz + 6.2, 0.06);
  for (const [px, pz] of [[-1.9, cz + 3.0], [1.9, cz + 3.0], [-1.9, cz + 5.8], [1.9, cz + 5.8]] as [number, number][]) {
    add(latheProfile([[0.24, 0], [0.24, 0.3], [0.17, 0.4], [0.17, 2.0], [0.26, 2.15], [0.3, 2.3], [0, 2.32]], 4).rotateY(Math.PI / 4), gr, new THREE.Matrix4().makeTranslation(px, 0.75, pz));
  }
  box(gr, -2.5, 2.5, 3.05, 3.4, cz + 2.6, cz + 6.4, 0.08);
  box(tr, -2.65, 2.65, 3.4, 3.6, cz + 2.5, cz + 6.55, 0.1);
  box(dk, -0.7, 0.7, 1.1, 3.0, cz + 2.62, cz + 2.8, 0.03);
  void dk;
  // a lamp pillar (deepastambha) in front of the porch
  add(latheProfile([[0.4, 0], [0.4, 0.4], [0.18, 0.55], [0.14, 3.6], [0.3, 3.75], [0.22, 3.9], [0.06, 4.2], [0, 4.25]], 8), gr, new THREE.Matrix4().makeTranslation(0, 0, cz + 8.6));
  return { door: F.clone().multiply(new THREE.Matrix4().makeTranslation(0, 0, cz + 6.5)) };
};

// =====================================================================================================================
// TAMIL VILLAGE HOUSE
// =====================================================================================================================
const kolamTex = () => ctex("plKolam", 256, 256, (g, r) => {
  g.clearRect(0, 0, 256, 256);
  g.strokeStyle = "rgba(250,248,240,0.95)"; g.lineWidth = 4; g.lineCap = "round";
  // a dot grid with loops round the dots (a simple sikku kolam: geometric, non-figurative)
  const n = 5, s = 256 / (n + 1);
  for (let i = 1; i <= n; i++) for (let j = 1; j <= n; j++) { g.fillStyle = "rgba(250,248,240,0.95)"; g.beginPath(); g.arc(i * s, j * s, 4, 0, TAU); g.fill(); }
  for (let i = 1; i < n; i++) for (let j = 1; j < n; j++) { if ((i + j) % 2) continue; g.beginPath(); g.arc((i + 0.5) * s, (j + 0.5) * s, s * 0.62, 0, TAU); g.stroke(); }
  g.beginPath(); g.arc(128, 128, 112, 0, TAU); g.stroke();
  void r;
});
/** a Tamil village house at (x, z), facing yaw (the front = local +z): mud walls (laterite, lime band), a steep
 *  palmyra-leaf thatch gable roof, a front verandah on posts over the tinnai bench, a door, kolam dots at the step */
export const tamilHouse = (b: Batch, x: number, y0: number, z: number, yaw: number, w: number, d: number, seed: number) => {
  const r: R = rng(seed * 11 + 5), f = new Frame(b, x, y0, z, yaw), h = U(r, 2.2, 2.6);
  const mudC = pick(r, ["#a8704e", "#b47a52", "#9c6646", "#b8845a"]);
  const mud = lam("plMudWall" + mudC, () => ({ map: mudTex("tw", mudC, 0.8) }), { rough: 0.95 });
  const lime = VM.lime();
  // walls (hand-plastered), a whitewashed lower band on the front, the tinnai bench
  f.geo(orb(w, h, d, { r: 0.14, rTop: 0.1, wob: 0.03, seed, step: 0.5, batter: 0.04, tile: 4, uo: seed }), mud, 0, 0, 0);
  if (r() < 0.6) f.geo(orb(w + 0.04, 0.55, d + 0.04, { r: 0.14, rTop: 0.04, wob: 0.02, seed: seed + 1, step: 0.6, tile: 2 }), lime, 0, 0, 0);
  f.geo(orb(w * 0.8, 0.5, 0.9, { r: 0.12, rTop: 0.1, wob: 0.02, seed: seed + 2, step: 0.5, tile: 2 }), lime, 0, 0, d / 2 + 0.45);
  doorway(f.offset(0, 0, d / 2), { x: U(r, -0.3, 0.3), w: 0.85, h: 1.65, seed: seed + 3, open: r() < 0.5, lime: false });
  // the roof: two steep thatch slabs from the ridge, overhanging the verandah on the front
  const ridgeY = h + Math.max(1.6, d * 0.42), ov = 0.6, front = d / 2 + 1.5 + ov, back = d / 2 + ov;
  const thatch = VM.thatch();
  f.geo(thatchSlab(w + 0.9, front, ridgeY - h + 0.75, 0.24, seed), thatch, 0, ridgeY, 0);
  const bs = thatchSlab(w + 0.9, back, ridgeY - h + 0.45, 0.24, seed + 1);
  b.add(bs, thatch, f.m.clone().multiply(new THREE.Matrix4().makeTranslation(0, ridgeY, 0)).multiply(new THREE.Matrix4().makeRotationY(Math.PI)));
  // ridge cap and the gable walls (mud triangles)
  f.geo(cached("plRidgeCap", () => new THREE.CylinderGeometry(0.16, 0.16, 1, 8).rotateZ(Math.PI / 2)), lam("plRidgeM", () => ({ color: "#8a7048" }), { rough: 0.95 }), 0, ridgeY + 0.05, 0, 0, w + 0.95, 1, 1);
  const gab = new THREE.Shape(); gab.moveTo(-d / 2, 0); gab.lineTo(d / 2, 0); gab.lineTo(0, ridgeY - h); gab.closePath();
  const gg = new THREE.ShapeGeometry(gab).rotateY(Math.PI / 2);
  for (const sx of [-1, 1]) b.add(gg, mud, f.m.clone().multiply(new THREE.Matrix4().makeTranslation(sx * (w / 2 - 0.02), h, 0)).multiply(new THREE.Matrix4().makeRotationY(sx > 0 ? 0 : Math.PI)));
  // verandah posts and a lintel beam, just under the front slab
  const wood = VM.wood("#6a4a30"), pz = d / 2 + 1.35, tz = pz / front, postH = ridgeY - (ridgeY - h + 0.75) * tz - Math.sin(tz * Math.PI) * (ridgeY - h + 0.75) * 0.06 - 0.12;
  for (const px of [-w / 2 + 0.3, -w / 6, w / 6, w / 2 - 0.3]) f.geo(cached("plPost", () => new THREE.CylinderGeometry(0.075, 0.09, 1, 8).translate(0, 0.5, 0)), wood, px, 0, pz, 0, 1, postH, 1);
  f.geo(cached("plLintel", () => new THREE.BoxGeometry(1, 0.14, 0.16)), wood, 0, postH - 0.02, pz, 0, w + 0.2, 1, 1);
  // kolam at the step
  const kg = cached("plKolamG", () => new THREE.PlaneGeometry(1.3, 1.3).rotateX(-Math.PI / 2));
  if (r() < 0.75) f.geo(kg, lam("plKolamM", () => ({ map: kolamTex(), alphaTest: 0.4, transparent: false }), { rough: 0.95 }), U(r, -0.4, 0.4), 0.025, d / 2 + 2.3);
  return { front: f.w(0, 0, d / 2 + 2.6), roofY: ridgeY };
};
void PAL; void mixHex; void (null as unknown as G);
