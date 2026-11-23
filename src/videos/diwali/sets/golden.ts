// HARMANDIR SAHIB, Amritsar (shot 21, Bandi Chhor Divas): the gilded two-storey temple in the middle of the Amrit
// Sarovar. Platform of white marble; lower storey white pietra-dura marble below, gilt repousse above, four arched
// doorways; sloped gilt chhajja; upper storey with jharokha windows; corner kiosks and small domed minarets on the
// parapets; the fluted lotus dome on a petal drum with kalash + parasol. The causeway (Guru's bridge) with gilt
// lanterns on posts runs to the Darshani Deori gate; white parikrama buildings with lit arcades ring the tank, the
// Ghanta Ghar's blue-white striped dome among them. Night: the gold glows (strong warm flood), the water is a dark
// mirror (golden streaks), lamps and candles line the tank edge. Reverent: nothing moves but flames and water.
import * as THREE from "three";
import { Batch, lam, V, boxGeo, quad } from "../build";
import { Diyas, DiyaSpec } from "../lamps";
import { NOINK } from "../ink";
import { hh } from "../timing";
import { ctex, rng } from "../paint";
import { MirrorWater } from "../water";
import { LampDots, Dot } from "./lampfield";
import { TRS, dome, finial, chhatri, arcadeGeo, kanguraGeo, floodMat, facadeTex, stoneTex, goldTex, inlayTex, lathe, curve, flat, ChhatriMats } from "./temples";
import type { SetModule, SetInstance, SetCtx, V3, GlowPoint } from "./types";

const TK = 50;        // tank half size (water at y = 0)
const PK = 60;        // parikrama outer edge (walkway y = 1.0)
const PY = 1.0;       // platform / causeway / parikrama height

const VIEWS = {
  default: { pos: [-3, 2.3, 57] as V3, look: [1, 3.0, 0] as V3, fov: 46 },
  sarovar_wide: { pos: [-3, 2.3, 57] as V3, look: [1, 3.0, 0] as V3, fov: 46 },
  temple_ms: { pos: [-3.2, 2.4, 48] as V3, look: [0.8, 7.0, 0] as V3, fov: 44 },
};
const MARKS: Record<string, V3> = {
  devotee1: [-6.5, PY, 51.2], devotee2: [5.2, PY, 51.5], devotee3: [14, PY, 2.4], devotee4: [22, PY, -2.4],
};

// ---------------- materials ----------------
// The gilt is a yellow gold (#ffcf40 family) under a near-white warm flood: a gold texture multiplied by a gold flood
// went orange (C* p90 ~77) and never reached the bloom threshold. Lamp strings on the cornices and arches (HDR dots,
// below) make it bloom like the reference photo.
const G_FLOOD: [string, string] = ["#ffe7a6", "#fff6dc"];
const GDIR: [number, number, number] = [-0.45, 0.25, 0.86];
/** repousse gilt panels (yellow gold), 1024 px: raised panels with 8-petal medallions, dark recess borders */
const giltTex = () => ctex("gt_gilt", 1024, 1024, (g, r) => {
  const S = 1024, pw = 256, ph = 341;
  g.fillStyle = "#d8a51e"; g.fillRect(0, 0, S, S);
  for (let y = 0; y < S; y += ph) for (let x = 0; x < S; x += pw) {
    const m = 14;
    g.fillStyle = "#946a10"; g.fillRect(x, y, pw, ph);
    g.fillStyle = "#f1c534"; g.fillRect(x + m, y + m, pw - 2 * m, ph - 2 * m);
    g.fillStyle = "rgba(255,250,205,0.6)"; g.fillRect(x + m, y + m, pw - 2 * m, 5); g.fillRect(x + m, y + m, 5, ph - 2 * m);
    g.fillStyle = "rgba(120,80,10,0.42)"; g.fillRect(x + m, y + ph - m - 5, pw - 2 * m, 5); g.fillRect(x + pw - m - 5, y + m, 5, ph - 2 * m);
    const cx = x + pw / 2, cy = y + ph / 2;
    for (let k = 0; k < 8; k++) {
      g.save(); g.translate(cx, cy); g.rotate((k / 8) * Math.PI * 2);
      g.fillStyle = "#ffe066"; g.beginPath(); g.ellipse(0, -46, 15, 36, 0, 0, Math.PI * 2); g.fill();
      g.strokeStyle = "rgba(130,90,10,0.6)"; g.lineWidth = 3; g.stroke();
      g.restore();
    }
    g.fillStyle = "#fff4b0"; g.beginPath(); g.arc(cx, cy, 20, 0, Math.PI * 2); g.fill();
    g.strokeStyle = "rgba(130,90,10,0.7)"; g.lineWidth = 3; g.stroke();
  }
  for (let i = 0; i < 18; i++) {
    const x = r() * S, y = r() * S, rad = 80 + r() * 120, gr = g.createRadialGradient(x, y, 0, x, y, rad), c = r() < 0.5 ? "255,244,170" : "130,90,10";
    gr.addColorStop(0, `rgba(${c},0.08)`); gr.addColorStop(1, `rgba(${c},0)`); g.fillStyle = gr; g.fillRect(x - rad, y - rad, rad * 2, rad * 2);
  }
});
const mGold = () => floodMat("gt_gilt", { map: giltTex() }, G_FLOOD[0], G_FLOOD[1], 0, 22, 1.45, GDIR, 0.42);
const mGoldS = () => floodMat("gt_giltS", { color: "#f2c63a" }, G_FLOOD[0], G_FLOOD[1], 0, 22, 1.35, GDIR, 0.4);
/** the big domes: smooth gilt with a soft vertical sheen (lathe uv: u around, v up) */
const domeGoldTex = () => ctex("gt_domeGy", 512, 256, (g) => {
  const gr = g.createLinearGradient(0, 256, 0, 0);
  gr.addColorStop(0, "#d6a21c"); gr.addColorStop(0.45, "#f5cb3a"); gr.addColorStop(0.8, "#ffe47a"); gr.addColorStop(1, "#f0c23e");
  g.fillStyle = gr; g.fillRect(0, 0, 512, 256);
  for (let i = 0; i < 16; i++) { const x = (i + 0.5) * 32; g.fillStyle = "rgba(255,246,200,0.28)"; g.fillRect(x - 3, 0, 6, 256); g.fillStyle = "rgba(120,70,10,0.18)"; g.fillRect(x + 12, 0, 4, 256); }
  g.fillStyle = "#a86e1c"; g.fillRect(0, 236, 512, 6);
});
const mDomeG = () => floodMat("gt_domeGy", { map: domeGoldTex() }, G_FLOOD[0], G_FLOOD[1], 0, 24, 1.35, GDIR, 0.44);
const mInlay = () => floodMat("gt_inlay", { map: inlayTex("gt") }, "#ffe2b8", "#ffefd2", 0, 8, 0.75, [0, 0.3, 1], 0.5);
const paveTex = () => ctex("gt_pave", 1024, 1024, (g) => {
  g.fillStyle = "#cfc7bd"; g.fillRect(0, 0, 1024, 1024);
  for (let y = 0; y < 1024; y += 256) for (let x = 0; x < 1024; x += 256) {
    g.fillStyle = (x + y) % 512 ? "#ddd6cc" : "#d4ccc1"; g.fillRect(x + 10, y + 10, 236, 236);
    g.strokeStyle = "#a08372"; g.lineWidth = 3; g.strokeRect(x + 34, y + 34, 188, 188);
    g.fillStyle = "#a08372"; g.beginPath(); g.arc(x + 128, y + 128, 7, 0, Math.PI * 2); g.fill();
  }
});
const mPave = () => lam("gt_pave", () => ({ map: paveTex() }));
const mMarble = () => floodMat("gt_marble", { map: stoneTex("gt_marble", "#f2eee8", "#d6cfc6", 1.0, 0.5, 6, 0.02) }, "#ffe8c8", "#e9eeff", 0, 14, 0.55, [0, 0.4, 1], 0.45);
const mWhite = () => floodMat("gt_white", { color: "#f5f2ed" }, "#dfe9ff", "#c8d6ff", 0, 20, 0.6, [0, 0.35, 1], 0.4);
const mInner = () => floodMat("gt_inner", { color: "#f0c890" }, "#ffb862", "#ffa04a", 0, 12, 1.25);

/** Ghanta Ghar dome paint: blue / white vertical stripes (u around the lathe), lit from inside the stripes */
const stripeTex = () => ctex("gt_stripe", 512, 256, (g) => {
  for (let i = 0; i < 24; i++) { g.fillStyle = i % 2 ? "#f4f7ff" : "#3b5fd6"; g.fillRect((i * 512) / 24, 0, 512 / 24 + 1, 256); }
  g.fillStyle = "rgba(255,255,255,0.25)"; g.fillRect(0, 0, 512, 18);
});
const clockTex = () => ctex("gt_clock", 256, 256, (g) => {
  g.fillStyle = "#f6f0e2"; g.beginPath(); g.arc(128, 128, 120, 0, Math.PI * 2); g.fill();
  g.strokeStyle = "#2a2a3a"; g.lineWidth = 8; g.stroke();
  for (let i = 0; i < 12; i++) { const a = (i / 12) * Math.PI * 2; g.lineWidth = 6; g.beginPath(); g.moveTo(128 + Math.cos(a) * 92, 128 + Math.sin(a) * 92); g.lineTo(128 + Math.cos(a) * 108, 128 + Math.sin(a) * 108); g.stroke(); }
  g.lineWidth = 8; g.beginPath(); g.moveTo(128, 128); g.lineTo(128, 60); g.moveTo(128, 128); g.lineTo(176, 140); g.stroke();
});

// ---------------- the temple ----------------
const petalRing = (b: Batch, m: THREE.Material, y: number, r: number, n: number, len: number, droop: number) => {
  const shp = new THREE.Shape(); // one lotus petal (flat, pointed), extruded thin and bent down
  shp.moveTo(-0.5, 0); shp.quadraticCurveTo(-0.55, 0.55, 0, 1); shp.quadraticCurveTo(0.55, 0.55, 0.5, 0); shp.lineTo(-0.5, 0);
  const g = new THREE.ExtrudeGeometry(shp, { depth: 0.08, bevelEnabled: false, curveSegments: 6 });
  for (let i = 0; i < n; i++) {
    const a = (i / n) * Math.PI * 2;
    const M = new THREE.Matrix4().makeRotationY(a).multiply(new THREE.Matrix4().makeTranslation(0, y, r))
      .multiply(new THREE.Matrix4().makeRotationX(Math.PI / 2 + droop)).multiply(new THREE.Matrix4().makeScale((2 * Math.PI * r) / n * 1.15, len, 1));
    b.add(g, m, M);
  }
};
const buildTemple = (b: Batch) => {
  const gold = mGold(), golds = mGoldS(), inlay = mInlay(), mar = mMarble(), wh = mWhite(), inner = mInner();
  const cm: ChhatriMats = { base: golds, pillar: golds, dome: gold, gold: golds };
  // platform + parapet
  b.add(boxGeo(V(-11, -1, -11), V(11, PY, 11), 4), mar);
  b.add(boxGeo(V(-11.15, PY - 0.2, -11.15), V(11.15, PY, 11.15), 4), wh);
  for (const [x0, z0, x1, z1] of [[-11, 10.75, -3.2, 11], [3.2, 10.75, 11, 11], [-11, -11, 11, -10.75], [-11, -11, -10.75, 11], [10.75, -11, 11, -3.2], [10.75, 3.2, 11, 11]])
    b.add(boxGeo(V(x0, PY, z0), V(x1, PY + 0.75, z1), 2), wh);
  // lower storey: marble dado, gilt above, cornice
  b.add(boxGeo(V(-6.5, PY, -6.5), V(6.5, PY + 2.7, 6.5), 2.6), inlay);
  b.add(boxGeo(V(-6.5, PY + 2.7, -6.5), V(6.5, PY + 6.5, 6.5), 2), gold);
  b.add(boxGeo(V(-6.65, PY + 2.6, -6.65), V(6.65, PY + 2.85, 6.65), 2), golds);
  // arched doorways (gilt frame, glowing interior) on the four sides + jharokha windows above
  for (let k = 0; k < 4; k++) {
    const yaw = (k * Math.PI) / 2, R = new THREE.Matrix4().makeRotationY(yaw);
    b.add(arcadeGeo(4.2, 4.6, 0.35, 1, { span: 2.4, spring: 2.6, rise: 1.4, cusps: 5, cd: 0.16 }), golds, R.clone().multiply(new THREE.Matrix4().makeTranslation(-2.1, PY, 6.5)));
    b.add(quad(V(-1.25, PY, 6.52), V(1.25, PY, 6.52), V(1.25, PY + 4.1, 6.52), V(-1.25, PY + 4.1, 6.52)), inner, R);
    for (const x of [-4.3, 4.3]) {
      b.add(arcadeGeo(1.6, 2.2, 0.2, 1, { span: 1.0, spring: 1.1, rise: 0.6, cusps: 3, cd: 0.06 }), golds, R.clone().multiply(new THREE.Matrix4().makeTranslation(x - 0.8, PY + 3.4, 6.5)));
      b.add(quad(V(x - 0.52, PY + 3.4, 6.52), V(x + 0.52, PY + 3.4, 6.52), V(x + 0.52, PY + 5.1, 6.52), V(x - 0.52, PY + 5.1, 6.52)), inner, R);
    }
  }
  // sloped chhajja, storey-1 roof, corner kiosks, minarets
  b.add(flat(new THREE.CylinderGeometry(6.7 * Math.SQRT2, 7.7 * Math.SQRT2, 0.6, 4, 1).rotateY(Math.PI / 4)), golds, TRS(0, PY + 6.8, 0));
  b.add(boxGeo(V(-6.9, PY + 7.1, -6.9), V(6.9, PY + 7.4, 6.9), 2), golds);
  b.add(kanguraGeo(13.8, 0.35, 0.18, 0.46, 0.25), golds, TRS(-6.9, PY + 7.4, 6.72));
  b.add(kanguraGeo(13.8, 0.35, 0.18, 0.46, 0.25), golds, TRS(6.9, PY + 7.4, -6.72, Math.PI));
  b.add(kanguraGeo(13.8, 0.35, 0.18, 0.46, 0.25), golds, TRS(-6.72, PY + 7.4, -6.9, -Math.PI / 2));
  b.add(kanguraGeo(13.8, 0.35, 0.18, 0.46, 0.25), golds, TRS(6.72, PY + 7.4, 6.9, Math.PI / 2));
  for (const [x, z] of [[-5.9, -5.9], [5.9, -5.9], [-5.9, 5.9], [5.9, 5.9]]) chhatri(b, cm, x, PY + 7.4, z, 2.0, { kind: "lotus", ph: 1.7 });
  for (const s of [-1, 1]) for (const t of [-2.6, 2.6]) for (const [x, z] of [[t, s * 6.3], [s * 6.3, t]]) {
    b.add(new THREE.CylinderGeometry(0.22, 0.26, 1.5, 8).translate(0, 0.75, 0), golds, TRS(x, PY + 7.4, z));
    dome(b, golds, x, PY + 8.9, z, 0.32, 0.55, "onion"); finial(b, golds, x, PY + 9.4, z, 0.4);
  }
  // upper storey with windows, roof parapet with small domes
  b.add(boxGeo(V(-4.6, PY + 7.4, -4.6), V(4.6, PY + 10.8, 4.6), 2), gold);
  for (let k = 0; k < 4; k++) {
    const R = new THREE.Matrix4().makeRotationY((k * Math.PI) / 2);
    for (const x of [-2.6, 0, 2.6]) {
      b.add(arcadeGeo(1.9, 2.4, 0.18, 1, { span: 1.2, spring: 1.2, rise: 0.7, cusps: 3, cd: 0.07 }), golds, R.clone().multiply(new THREE.Matrix4().makeTranslation(x - 0.95, PY + 7.9, 4.6)));
      b.add(quad(V(x - 0.62, PY + 7.9, 4.62), V(x + 0.62, PY + 7.9, 4.62), V(x + 0.62, PY + 9.75, 4.62), V(x - 0.62, PY + 9.75, 4.62)), inner, R);
    }
  }
  b.add(boxGeo(V(-4.9, PY + 10.8, -4.9), V(4.9, PY + 11.15, 4.9), 2), golds);
  for (const [x, z] of [[-4.5, -4.5], [4.5, -4.5], [-4.5, 4.5], [4.5, 4.5], [0, -4.5], [0, 4.5], [-4.5, 0], [4.5, 0]]) {
    b.add(new THREE.CylinderGeometry(0.2, 0.24, 0.8, 8).translate(0, 0.4, 0), golds, TRS(x, PY + 11.15, z));
    dome(b, golds, x, PY + 11.95, z, 0.36, 0.6, "onion"); finial(b, golds, x, PY + 12.5, z, 0.45);
  }
  // drum with an inverted-lotus petal ring, fluted lotus dome, kalash + parasol
  const dy = PY + 11.15;
  b.add(lathe([[0, 0], [3.3, 0], [3.3, 1.3], [3.55, 1.45], [0, 1.45]], 40), golds, TRS(0, dy, 0));
  petalRing(b, gold, dy + 1.45, 3.35, 20, 1.1, 0.5);
  dome(b, mDomeG(), 0, dy + 1.45, 0, 3.25, 5.2, "lotus", 16);
  finial(b, golds, 0, dy + 6.5, 0, 1.9);
  b.add(lathe(curve([[0, 0], [0.75, -0.1], [0.95, -0.25]], 6).map(([a, c]) => [a, c + 0.25] as [number, number]), 16), golds, TRS(0, dy + 8.3, 0));
  b.add(new THREE.CylinderGeometry(0.03, 0.03, 0.7, 6).translate(0, 0.35, 0), golds, TRS(0, dy + 8.3, 0));
};

/** Diwali lamp strings on the temple (HDR points): lower cornice, chhajja edge, upper parapet, dome drum, every arch */
const lampStrings = (): Dot[] => {
  const d: Dot[] = [];
  const sq = (h: number, y: number, step: number) => { for (let k = 0; k < 4; k++) for (let u = -h; u < h; u += step) { const [x, z] = [[u, h], [h, -u], [-u, -h], [-h, u]][k]; d.push({ x, y, z, on: -1 }); } };
  sq(6.72, PY + 2.86, 0.34);          // lower storey cornice
  sq(7.75, PY + 6.48, 0.36);          // the sloped chhajja's lower edge
  sq(6.95, PY + 7.42, 0.34);          // storey-1 roof edge
  sq(4.95, PY + 11.18, 0.32);         // upper parapet
  for (let i = 0; i < 44; i++) { const a = (i / 44) * Math.PI * 2; d.push({ x: Math.cos(a) * 3.62, y: PY + 12.62, z: Math.sin(a) * 3.62, on: -1 }); } // dome drum
  // arch outlines: the four great doorways and the jharokha windows (pointed arches in the face planes)
  const arch = (cx: number, y0: number, span: number, rise: number, face: number, k: number) => {
    for (let i = 0; i <= 14; i++) {
      const u = i / 14, x = (u - 0.5) * span, y = y0 + rise * Math.sin(Math.PI * u) ** 0.7;
      const [wx, wz] = [[cx + x, face], [face, -(cx + x)], [-(cx + x), -face], [-face, cx + x]][k];
      d.push({ x: wx, y, z: wz, on: -1 });
    }
  };
  for (let k = 0; k < 4; k++) {
    arch(0, PY + 2.62, 2.5, 1.45, 6.58, k);
    for (const x of [-4.3, 4.3]) arch(x, PY + 4.52, 1.08, 0.62, 6.58, k);
    for (const x of [-2.6, 0, 2.6]) arch(x, PY + 9.1, 1.28, 0.72, 4.68, k);
  }
  return d;
};

// ---------------- causeway, gate, parikrama ----------------
const buildRing = (b: Batch, lanterns: V3[]) => {
  const mar = mMarble(), wh = mWhite(), golds = mGoldS(), gold = mGold();
  const cm: ChhatriMats = { base: wh, pillar: wh, dome: gold, gold: golds };
  // causeway: marble deck on arches, parapets, gilt lantern posts
  b.add(arcadeGeo(TK - 11, PY + 1.5, 6, 9, { span: 2.6, spring: 0.7, rise: 1.0 }), mar, new THREE.Matrix4().makeTranslation(11, -1.5, -3));
  for (const z of [-3.1, 2.8]) b.add(boxGeo(V(11, PY, z), V(TK, PY + 0.8, z + 0.3), 2), wh);
  for (let x = 13; x < TK - 1; x += 4.4) for (const z of [-2.95, 2.95]) {
    b.add(new THREE.CylinderGeometry(0.09, 0.12, 2.6, 8).translate(0, 1.3, 0), golds, TRS(x, PY + 0.8, z));
    b.add(lathe([[0, 0], [0.22, 0.05], [0.3, 0.3], [0.26, 0.6], [0.12, 0.72], [0.05, 0.9], [0, 0.95]], 10), golds, TRS(x, PY + 3.4, z));
    lanterns.push([x, PY + 3.65, z]);
  }
  // Darshani Deori: gate building at the causeway's shore end
  b.add(arcadeGeo(16, 9, 10, 1, { span: 4.6, spring: 3.6, rise: 2.6, cusps: 5, cd: 0.25 }), mar,
    new THREE.Matrix4().compose(V(TK + 0.5, PY, 8), new THREE.Quaternion().setFromAxisAngle(V(0, 1, 0), Math.PI / 2), V(1, 1, 1)));
  b.add(boxGeo(V(TK + 0.3, PY + 9, -8.2), V(TK + 10.7, PY + 9.4, 8.2), 2), golds);
  dome(b, mDomeG(), TK + 5.5, PY + 9.4, 0, 3.2, 4.4, "lotus", 16); finial(b, golds, TK + 5.5, PY + 13.6, 0, 1.4);
  for (const z of [-6.5, 6.5]) chhatri(b, cm, TK + 5.5, PY + 9.4, z, 2.6, { kind: "lotus" });
  // parikrama walkway (marble, dark inlay borders painted by the stone joints) all around
  const pv = mPave();
  b.add(boxGeo(V(-PK, -1, TK), V(PK, PY, PK), 4), pv);
  b.add(boxGeo(V(-PK, -1, -PK), V(PK, PY, -TK), 4), pv);
  b.add(boxGeo(V(-PK, -1, -TK), V(-TK, PY, TK), 4), pv);
  b.add(boxGeo(V(TK, -1, -TK), V(PK, PY, -8.5), 4), pv);
  b.add(boxGeo(V(TK, -1, 8.5), V(PK, PY, TK), 4), pv);
  // ring of white two-storey arcaded buildings (fronts face the tank), lit arcades
  const tx = facadeTex("gt_ring", 24, 10, { wall: "#f4f1ec", trim: "#fbfaf6", band: "#e4ddd2", recess: "#3a3a66", floors: 2, bays: 8, cusps: 5, lit: 0.85, seed: 21, warm: "#ffe6b0" });
  const fm = floodMat("gt_ringF", { map: tx.map, emissive: 0xffffff, emissiveMap: tx.glow, emissiveIntensity: 1.5 }, "#d8e6ff", "#b8c8ff", 0, 14, 0.5, [0, 0.3, 1], 0.4);
  const side = (cx: number, cz: number, yaw: number, len: number, skip?: [number, number]) => {
    for (let u = -len / 2 + 12; u <= len / 2 - 12 + 0.01; u += 24.4) {
      if (skip && u > skip[0] && u < skip[1]) continue;
      const M = TRS(cx, PY, cz, yaw), f = (v: THREE.Vector3) => v.applyMatrix4(M);
      b.add(quad(f(V(u - 12, 0, 0)), f(V(u + 12, 0, 0)), f(V(u + 12, 10, 0)), f(V(u - 12, 10, 0))), fm);
      b.add(boxGeo(V(u - 12, 0, -14), V(u + 12, 10, -0.02), 4).applyMatrix4(M), wh);
      b.add(boxGeo(V(u - 12.2, 10, -14), V(u + 12.2, 10.35, 0.35), 2).applyMatrix4(M), wh);
      b.add(kanguraGeo(24.4, 0.6, 0.25, 0.7, 0.4).applyMatrix4(M.clone().multiply(new THREE.Matrix4().makeTranslation(u - 12.2, 10.35, 0.1))), wh);
      if (Math.round(u) % 3 === 0) chhatri(b, cm, f(V(u, 0, -3)).x, PY + 10.35, f(V(u, 0, -3)).z, 2.6, { kind: "lotus" });
    }
  };
  side(0, -PK, 0, 2 * PK, [12, 40]);           // north (behind the temple), gap for the Ghanta Ghar
  side(-PK, 0, Math.PI / 2, 2 * PK);            // west
  side(PK, 0, -Math.PI / 2, 2 * PK, [-14, 14]); // east (gap for the Darshani Deori)
  side(0, PK, Math.PI, 2 * PK);                 // south (behind the wide lens)
  // Ghanta Ghar: taller white block with the blue-white striped ribbed dome and a clock
  const GX = 26;
  const ghM = new THREE.Matrix4().makeTranslation(GX, 0, 0);
  b.add(quad(V(-12, PY, -PK), V(12, PY, -PK), V(12, PY + 15, -PK), V(-12, PY + 15, -PK)).applyMatrix4(ghM), floodMat("gt_ghF", { map: facadeTex("gt_gh", 24, 15, { wall: "#f4f1ec", trim: "#fbfaf6", band: "#e4ddd2", recess: "#3a3a66", floors: 3, bays: 5, cusps: 5, lit: 0.9, gate: true, seed: 22, warm: "#fff1c8" }).map,
    emissive: 0xffffff, emissiveMap: facadeTex("gt_gh", 24, 15, { wall: "#f4f1ec", trim: "#fbfaf6", band: "#e4ddd2", recess: "#3a3a66", floors: 3, bays: 5, cusps: 5, lit: 0.9, gate: true, seed: 22, warm: "#fff1c8" }).glow, emissiveIntensity: 1.6 },
    "#dbe6ff", "#c4d2ff", 0, 20, 0.55, [0, 0.3, 1], 0.4));
  b.add(boxGeo(V(-12, PY, -PK - 14), V(12, PY + 15, -PK - 0.02), 4).applyMatrix4(ghM), wh);
  b.add(boxGeo(V(-12.3, PY + 15, -PK - 14), V(12.3, PY + 15.4, -PK + 0.4), 2).applyMatrix4(ghM), wh);
  const ghs = floodMat("gt_ghDome", { map: stripeTex() }, "#9fbaff", "#f0f4ff", PY + 18, PY + 28, 1.05, [0, 0.2, 1], 0.6);
  b.add(lathe([[0, 0], [4.6, 0], [4.6, 2.4], [4.9, 2.7], [0, 2.7]], 32), wh, TRS(GX, PY + 15.4, -PK - 6));
  dome(b, ghs, GX, PY + 18.1, -PK - 6, 4.3, 6.4, "bulb", 24);
  finial(b, golds, GX, PY + 24.3, -PK - 6, 1.6);
  for (const s of [-1, 1]) chhatri(b, cm, GX + s * 9.5, PY + 15.4, -PK - 2.5, 3.0, { kind: "lotus" });
  b.add(quad(V(GX - 1.6, PY + 16.0, -PK - 1.58), V(GX + 1.6, PY + 16.0, -PK - 1.58), V(GX + 1.6, PY + 19.2, -PK - 1.58), V(GX - 1.6, PY + 19.2, -PK - 1.58)), lam("gt_clock", () => ({ map: clockTex(), alphaTest: 0.5, emissive: 0xfff4dc, emissiveIntensity: 0.35, emissiveMap: clockTex() })));
};

export const SET: SetModule = {
  name: "golden",
  KENNEY: [],
  VIEWS,
  MARKS,
  build: (_ctx: SetCtx): SetInstance => {
    const root = new THREE.Group(), b = new Batch(), lanterns: V3[] = [];
    buildTemple(b);
    buildRing(b, lanterns);
    b.build(root);
    // the reflection breaks into vertical shimmer streaks (long tap spacing + a little more horizontal ripple), like
    // the reference photo's gold mirrored in the sarovar
    const water = new MirrorWater({ x0: -TK - 0.2, x1: TK + 0.2, z0: -TK - 0.2, z1: TK + 0.2, y: 0, refl: [0.72, 0.95], tint: "#ece4cc",
      wobble: 0.0034, streak: 0.0085, marks: 0.1, flow: [0.04, 0.02], chop: 0.85, speed: 0.7, colors: { near: "#0c0d26", mid: "#0e1030", far: "#1c1740" } });
    root.add(water.mesh);
    // lantern globes on the causeway posts (HDR, NOINK) + diyas and candles along the tank edge
    const globe = new THREE.InstancedMesh(new THREE.SphereGeometry(0.2, 12, 8), new THREE.MeshBasicMaterial({ color: new THREE.Color(5.5, 3.6, 1.6) }), lanterns.length);
    lanterns.forEach((p, i) => globe.setMatrixAt(i, TRS(...p)));
    globe.layers.set(NOINK); root.add(globe);
    const near: DiyaSpec[] = [], far: Dot[] = [];
    const edge = (x: number, z: number, i: number) => { if (z > TK - 1 && Math.abs(x) < 24) near.push({ p: [x, PY, z], s: 1.1 }); else far.push({ x, y: PY + 0.08, z, on: -1 }); void i; };
    let i = 0;
    for (let u = -TK + 0.6; u < TK; u += 0.42) { edge(u, TK + 0.25, i++); edge(u, -TK - 0.25, i++); edge(-TK - 0.25, u, i++); if (Math.abs(u) > 8.6) edge(TK + 0.25, u, i++); }
    // devotees' lamp clusters on the walkway in front of the wide lens (rings and short rows of diyas)
    for (let c = 0; c < 9; c++) {
      const cx = -9 + c * 2.3 + (hh(c, 1) - 0.5) * 1.2, cz = TK + 1.05 + hh(c, 2) * 1.5, n = 6 + Math.floor(hh(c, 3) * 7);
      for (let k = 0; k < n; k++) {
        const a = (k / n) * Math.PI * 2, rr = 0.28 + 0.06 * (k % 2);
        near.push({ p: [cx + Math.cos(a) * rr, PY, cz + Math.sin(a) * rr], s: 1.0 });
      }
    }
    for (let x = 11.4; x < TK; x += 0.55) for (const z of [-2.8, 2.6]) far.push({ x, y: PY + 0.88, z, on: -1 });
    const diyas = new Diyas(near, { pool: [0.3, 0.13, 0.03], poolR: 0.5 });
    const dots = new LampDots(far, { size: 0.12, col: [6.5, 3.3, 1.0], minPx: 2.0 });
    const strings = new LampDots(lampStrings(), { size: 0.17, col: [3.6, 2.6, 1.0], minPx: 2.2 });
    // candles: groups of white pillar candles on the edge near the lens
    const cb = new Batch(), wax = lam("gt_wax", () => ({ color: "#f6efe2" }));
    const flames: DiyaSpec[] = [];
    const r = rng(77);
    for (let k = 0; k < 26; k++) {
      const x = -16 + r() * 32, h = 0.12 + r() * 0.16, z = TK + 0.7 + r() * 0.5;
      cb.add(new THREE.CylinderGeometry(0.035, 0.035, h, 10).translate(0, h / 2, 0), wax, TRS(x, PY, z));
      flames.push({ p: [x - 0.03, PY + h - 0.03, z], s: 0.9 });
    }
    cb.build(root);
    const candleF = new Diyas(flames, { poolR: 0, flameH: 0.07 });
    (candleF.group.children[0] as THREE.Mesh).visible = false; // no clay cup under a candle flame
    root.add(diyas.group, dots.points, strings.points, candleF.group);

    return {
      root,
      update: (fr) => { water.update(fr.t); diyas.update(fr.t); dots.update(fr.t); strings.update(fr.t); candleF.update(fr.t); },
      glows: (fr): GlowPoint[] => {
        const nearP = fr.cam.getWorldDirection(new THREE.Vector3()).multiplyScalar(6).add(fr.cam.position);
        return [...diyas.glows(fr.t, nearP, 6, 1.8), ...lanterns.slice(0, 4).map((p) => ({ p, col: [1.2, 0.75, 0.35] as V3, r: 4 }))];
      },
    };
  },
};
