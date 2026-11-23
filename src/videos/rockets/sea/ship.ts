// ROCKETS FORK (owner SETS-WORLD): copied unchanged from src/videos/colachel_lab/ship_v2.ts (the Colachel look-dev the user
// approved; procedural ship v2 = shorts/rockets/research/SHIP_V2.md), only the imports point at this engine. Keep it
// deterministic and frame-driven: no clocks, no Math.random, nothing carried between frames.
//
// Procedural ship v2 (look-dev): a British East Indiaman of c.1800 and, from the same hull family, HMS Erebus (a
// Thais-class ship-sloop of 1814 fitted with rocket scuttles). Rebuilt after the user's review of v1 ("the front
// doesn't look good, the back looks boxy"): the hull is now lofted from smooth plan outlines per height instead of
// straight extrusions:
//  - plan outline at height y = a gently convex transom (round-up) + a tangent-rounded quarter (quadratic Bezier) + a
//    side that runs from the quarter breadth out to the full beam, a short parallel body and a bluff elliptic bow;
//  - the stern rakes aft and sweeps out over a curved COUNTER: below the counter the transom width shrinks to zero, so
//    the run fines into the sternpost; the stem curves down into a rounded forefoot;
//  - section shape: a full round bilge with tumblehome above the beam; the sheer rises fore and aft, and the raised
//    quarterdeck / poop / forecastle are curved drifts of the rail, not boxes;
//  - bands, chequer ports, mouldings and the stern windows are PAINTED in (arc length U, depth below the base sheer V)
//    space, so they follow the curved stern; the copper bottom is a shader band by height; wales are swept mouldings.
// Bow: stem + knee of the head (cutwater) with a gilded lion, curved headrails with head timbers, a head grating,
// catheads with anchors, a rising bowsprit with jib-boom, dolphin striker and spritsail yard.
// Stern: quarter galleries lofted round the corners with window tiers, a domed upper and a drop below, a carved
// taffrail, three lanterns, the rudder.
// Local frame as v1: +z = bow, y = 0 waterline, metres. Sails / flags are CPU cloth (see ship_proc.ts).
import * as THREE from "three";
import { mergeGeometries } from "three/examples/jsm/utils/BufferGeometryUtils.js";
import { ctex } from "../paint";
import { NOINK } from "../ink";
import { M, PAL, spar, ropeGeo, sailTex, ratTex, clothGeo } from "./shipkit";
import type { Cloth } from "./shipkit";
import type { ShipLike } from "./shipkit";
import { HULL_N } from "./ocean";
import { masulaGeo } from "./madras";
import { ctex as ctex2 } from "../paint";

type AddFn = (g: THREE.BufferGeometry, m: THREE.Material, cast?: boolean, layer?: number) => THREE.Mesh;
/** a painted ship's launch: white topsides, a black sheer strake, a red inside */
const launchTex = () => ctex2("colV2Launch", 256, 128, (g) => {
  g.fillStyle = "#ece6da"; g.fillRect(0, 0, 256, 128);
  g.fillStyle = "#1f1b1a"; g.fillRect(0, 0, 256, 22);
  g.fillStyle = "rgba(0,0,0,0.12)"; for (let y = 22; y < 128; y += 18) g.fillRect(0, y, 256, 2);
});
const whiteFlagTex = () => ctex2("colV2TruceFlag", 256, 160, (g, r) => {
  g.fillStyle = "#f4f2ea"; g.fillRect(0, 0, 256, 160);
  for (let i = 0; i < 400; i++) { g.fillStyle = `rgba(150,140,120,${0.04 + r() * 0.05})`; g.fillRect(r() * 256, r() * 160, 2, 2); }
});

export type V2Kind = "indiaman" | "erebus" | "bomb" | "sloop";
type Drift = { z: number; h: number; w: number; dir: 1 | -1 };
type HullCfg = {
  yk: number; B: number; ym: number; tumble: number;
  zPost: number; zStemWL: number; counterY: number; counterBack: number; qT: number;
  zA: number; zF: number; kA: number; kF: number; mF: number;
  sheerMid: number; sheerEnds: number; drifts: Drift[];
  /** deck breaks (z) and their deck rise above the main deck: poop, quarterdeck, forecastle */
  decks: { z: number; dir: 1 | -1; rise: number }[];
  /** band layout in V (m below the base sheer): buff band, wale, scuttle row; port spacing (U) */
  band: [number, number]; wale: [number, number]; portU: [number, number, number]; portV: [number, number];
  scuttles?: { V: number; u0: number; u1: number; n: number };
  masts: { z: number; low: number; top: number; tgal: number; rake: number; yards: [number, number, number] }[];
  galleries: boolean; poop: boolean;
  /** hull paint overrides (the truce sloop: a dark brown hull with a white strake, no painted ports) */
  paint?: Partial<Paint>;
};
const INDIAMAN: HullCfg = {
  yk: -4.4, B: 6.0, ym: 0.9, tumble: 0.17,
  zPost: -18.4, zStemWL: 19.6, counterY: 3.2, counterBack: 2.1, qT: 0.7,
  zA: -4, zF: 3.5, kA: 1.9, kF: 2.0, mF: 1.7,
  sheerMid: 5.8, sheerEnds: 0.9,
  drifts: [{ z: -4.4, h: 1.6, w: 1.6, dir: -1 }, { z: -14.6, h: 1.3, w: 1.3, dir: -1 }, { z: 11, h: 1.3, w: 1.5, dir: 1 }],
  decks: [{ z: -14.6, dir: -1, rise: 2.9 }, { z: -4.4, dir: -1, rise: 1.6 }, { z: 11, dir: 1, rise: 1.3 }],
  band: [1.15, 2.75], wale: [2.75, 3.45], portU: [3.2, 2.55, 15], portV: [1.55, 2.4],
  masts: [
    { z: 11.2, low: 19.0, top: 28.2, tgal: 33.8, rake: 0.0, yards: [17.0, 12.8, 7.8] },
    { z: -0.6, low: 20.2, top: 30.2, tgal: 36.2, rake: 0.035, yards: [19.4, 14.2, 8.6] },
    { z: -12.0, low: 17.0, top: 24.6, tgal: 28.6, rake: 0.06, yards: [12.6, 9.4, 6.0] },
  ],
  galleries: true, poop: true,
};
const EREBUS: HullCfg = {
  ...INDIAMAN,
  yk: -3.6, B: 5.0, sheerMid: 5.0, sheerEnds: 0.7, zPost: -15.2, zStemWL: 16.2, counterY: 2.8, counterBack: 1.8,
  zA: -3, zF: 2.5,
  drifts: [{ z: -5.5, h: 1.1, w: 1.4, dir: -1 }, { z: 9.0, h: 1.1, w: 1.4, dir: 1 }],
  decks: [{ z: -5.5, dir: -1, rise: 1.1 }, { z: 9.0, dir: 1, rise: 1.1 }],
  band: [1.05, 2.45], wale: [2.45, 3.0], portU: [3.0, 2.4, 11], portV: [1.4, 2.15],
  scuttles: { V: 3.55, u0: 4.0, u1: 26.0, n: 11 },
  masts: [
    { z: 9.6, low: 16.0, top: 23.8, tgal: 28.4, rake: 0.0, yards: [14.2, 10.8, 6.6] },
    { z: -0.8, low: 17.2, top: 25.6, tgal: 30.6, rake: 0.035, yards: [16.2, 12.0, 7.4] },
    { z: -10.2, low: 14.4, top: 20.8, tgal: 24.2, rake: 0.06, yards: [10.6, 8.0, 5.0] },
  ],
  galleries: true, poop: false,
};

/** a bomb vessel (1813 Terror class, VISUAL_REFS 3f): the Erebus hull family without scuttles; two mortars on the centreline */
const BOMB: HullCfg = { ...EREBUS, scuttles: undefined };
/** Key's truce packet: a one-mast Baltimore sloop (dark hull, white strake, no ports, no galleries); built at full size
 *  and shown at scale ~0.5 (FleetShip.scale) */
const SLOOP: HullCfg = {
  ...EREBUS, scuttles: undefined, galleries: false, poop: false, drifts: [], decks: [], portU: [3.0, 2.4, 0],
  paint: { black: "#3a2e26", buff: "#ece6da" },
  masts: [{ z: 3.5, low: 26, top: 36, tgal: 40, rake: 0.06, yards: [0, 0, 0] }],
};
/** mirror a geometry across x = 0 keeping its triangles front-facing (scale(-1) alone flips the winding) */
const mirrorX = (g: THREE.BufferGeometry) => {
  const m = g.clone(); m.scale(-1, 1, 1);
  if (m.index) { const a = m.index.array as Uint16Array; for (let i = 0; i < a.length; i += 3) { const t = a[i + 1]; a[i + 1] = a[i + 2]; a[i + 2] = t; } m.index.needsUpdate = true; }
  return m;
};
/** one rocket scuttle at P (ship space) facing n: the dark opening, the lid hinged on its top edge (swung up when
 *  open, red inside) and the rocket's iron head in the opening */
export const scuttleGeo = (P: THREE.Vector3, n: THREE.Vector3, S: number, open: boolean) => {
  const q = new THREE.Quaternion().setFromUnitVectors(V3(0, 0, 1), n), ang = open ? -2.1 : 0;
  const hole = new THREE.PlaneGeometry(S, S); hole.applyQuaternion(q); hole.translate(P.x + n.x * 0.02, P.y + n.y * 0.02, P.z + n.z * 0.02);
  const lid = new THREE.BoxGeometry(S + 0.06, S + 0.06, 0.05); lid.translate(0, -(S + 0.06) / 2, 0.025); lid.rotateX(ang); lid.translate(0, S / 2 + 0.04, 0.05); lid.applyQuaternion(q); lid.translate(P.x, P.y, P.z);
  const lidIn = new THREE.PlaneGeometry(S, S); lidIn.rotateY(Math.PI); lidIn.translate(0, -(S + 0.06) / 2, -0.004); lidIn.rotateX(ang); lidIn.translate(0, S / 2 + 0.04, 0.05); lidIn.applyQuaternion(q); lidIn.translate(P.x, P.y, P.z);
  const head = new THREE.ConeGeometry(0.11, 0.4, 8); head.rotateX(Math.PI / 2); head.translate(0, 0, open ? 0.12 : -0.5); head.applyQuaternion(q); head.translate(P.x, P.y, P.z);
  return { hole, lid, lidIn, head };
};
const clamp01 = (x: number) => Math.min(1, Math.max(0, x));
const sstep = (a: number, b: number, x: number) => { const t = clamp01((x - a) / (b - a)); return t * t * (3 - 2 * t); };
const V3 = (x: number, y: number, z: number) => new THREE.Vector3(x, y, z);

// ---------------- the hull shape ----------------
class HullShape {
  constructor(readonly c: HullCfg) {}
  /** base sheer (the line the bands follow) and the rail (base + curved drifts) */
  ys0 = (z: number) => this.c.sheerMid + this.c.sheerEnds * ((z - 1) / 20) ** 2;
  ys = (z: number) => {
    let y = this.ys0(z);
    for (const d of this.c.drifts) y += d.h * sstep(-d.w / 2, d.w / 2, d.dir * (z - d.z));
    return y;
  };
  /** deck height at z (stepped at the breaks) */
  deck = (z: number) => {
    let y = this.ys0(z) - 1.15;
    for (const d of this.c.decks) if (d.dir * (z - d.z) > 0) y = Math.max(y, this.ys0(z) - 1.15 + d.rise);
    return y;
  };
  /** midship section half-breadth */
  a = (y: number) => {
    const { yk, B, ym, tumble } = this.c, k = 0.28;
    if (y <= ym) { const t = clamp01((ym - y) / (ym - yk)); return k + (B - k) * Math.pow(1 - Math.pow(t, 2.6), 1 / 2.6); }
    return B * (1 - tumble * Math.pow(Math.max(0, (y - ym) / 9), 1.5));
  };
  zStern = (y: number) => this.c.zPost - 0.6 * clamp01((y - this.c.yk) / -this.c.yk) - this.c.counterBack * sstep(0.4, this.c.counterY, y) - 0.1 * Math.max(0, y - this.c.counterY);
  zStem = (y: number) => this.c.zStemWL + 0.13 * y - 5.4 * Math.max(0, (-1.4 - y) / (-1.4 - this.c.yk)) ** 2;
  xT = (y: number) => this.c.qT * this.a(y) * Math.pow(sstep(-0.8, this.c.counterY, y), 0.85);
  static NT = 7; static NC = 7; static NS = 66;
  static N = HullShape.NT + HullShape.NC + HullShape.NS;
  /** plan outline at height y (x >= 0): points from the stern centreline round the quarter to the stem, and U (m of
   *  arc, 0 at the end of the quarter, negative across the transom) */
  outline(y: number) {
    const c = this.c, a = this.a(y), xT = this.xT(y), zS = this.zStern(y), zStem = this.zStem(y);
    const cr = 0.8 * sstep(1.2, c.counterY, y);                  // transom round-up in plan (a visibly curved stern)
    const corner = new THREE.Vector2(xT, zS + cr);
    const rc = Math.min(2.3, 0.52 * xT);                         // generous rounded quarters (no box corners)
    const zC = zS + cr;
    const side = (z: number) => {
      if (z < c.zA) { const t = clamp01((c.zA - z) / Math.max(c.zA - zC, 1e-3)); return a - (a - xT) * Math.pow(t, c.kA); }
      if (z <= c.zF) return a;
      const u = clamp01((z - c.zF) / Math.max(zStem - c.zF, 1e-3));
      return a * Math.pow(Math.max(0, 1 - Math.pow(u, c.kF)), 1 / c.mF);
    };
    const pts: THREE.Vector2[] = [];
    // transom: z = zS + cr * (x / xT)^2, from the centreline to rc before the corner
    const xe = Math.max(0, xT - rc);
    for (let k = 0; k < HullShape.NT; k++) { const x = (xe * k) / HullShape.NT; pts.push(new THREE.Vector2(x, zS + (xT > 1e-4 ? cr * (x / xT) ** 2 : 0))); }
    // corner: quadratic Bezier from the transom (xe) via the corner to the side (rc forward of the corner)
    const p1 = new THREE.Vector2(xe, zS + (xT > 1e-4 ? cr * (xe / xT) ** 2 : 0)), zs2 = zC + rc, p2 = new THREE.Vector2(side(zs2), zs2);
    for (let k = 0; k < HullShape.NC; k++) {
      const t = k / HullShape.NC, u = 1 - t;
      pts.push(new THREE.Vector2(u * u * p1.x + 2 * u * t * corner.x + t * t * p2.x, u * u * p1.y + 2 * u * t * corner.y + t * t * p2.y));
    }
    // side: clustered at both ends
    for (let k = 0; k < HullShape.NS; k++) {
      const s = k / (HullShape.NS - 1), f = 0.45 * s + 0.55 * (1 - Math.cos(Math.PI * s)) / 2;
      const z = zs2 + (zStem - zs2) * f;
      pts.push(new THREE.Vector2(k === HullShape.NS - 1 ? 0 : side(z), z));
    }
    // U: arc length, 0 at the first side point
    const U = new Array(pts.length).fill(0), i0 = HullShape.NT + HullShape.NC;
    for (let k = i0 + 1; k < pts.length; k++) U[k] = U[k - 1] + pts[k].distanceTo(pts[k - 1]);
    for (let k = i0 - 1; k >= 0; k--) U[k] = U[k + 1] - pts[k].distanceTo(pts[k + 1]);
    return { pts, U };
  }
  /** hull point at outline index i with height following y = f(z) (fixed point on z) */
  ptAt(i: number, yOf: (z: number) => number) {
    let y = yOf(0), o = this.outline(y);
    for (let it = 0; it < 3; it++) { y = yOf(o.pts[i].y); o = this.outline(y); }
    return { x: o.pts[i].x, y, z: o.pts[i].y, U: o.U[i] };
  }
  /** outward normal of the hull surface at index i, height y */
  normalAt(i: number, y: number, side = 1) {
    const N = HullShape.N, a = this.outline(y), b = this.outline(y + 0.05), c = this.outline(y - 0.05);
    const i0 = Math.max(0, i - 1), i1 = Math.min(N - 1, i + 1);
    const ti = V3(side * (a.pts[i1].x - a.pts[i0].x), 0, a.pts[i1].y - a.pts[i0].y);
    const ty = V3(side * (b.pts[i].x - c.pts[i].x), 0.1, b.pts[i].y - c.pts[i].y);
    const n = side > 0 ? ty.clone().cross(ti) : ti.clone().cross(ty);
    return n.normalize();
  }
  /** outline index of the side point nearest to z (rail-height outline) */
  indexAtZ(z: number, y: number) {
    const o = this.outline(y);
    let best = HullShape.NT + HullShape.NC, bd = Infinity;
    for (let k = HullShape.NT + HullShape.NC; k < HullShape.N; k++) { const d = Math.abs(o.pts[k].y - z); if (d < bd) { bd = d; best = k; } }
    return best;
  }
}

// ---------------- painted hull skin (U, V) ----------------
const U0 = 9, UW = 56, V0 = 3.6, VH = 17;
const uvOf = (U: number, V: number) => [(U + U0) / UW, 1 - (V + V0) / VH] as [number, number];
type Paint = { black: string; buff: string; gold: string; port: string; red: string; glass: string };
const PAINT: Paint = { black: "#221e1d", buff: "#d6b064", gold: "#e3b33f", port: "#0f0c0c", red: "#b8322a", glass: "#1f3554" };
const hullSkin = (cfg: HullCfg, key: string) => ctex("colV2Skin_" + key, 4096, 1280, (g, r) => {
  const W = 4096, H = 1280, px = (U: number) => ((U + U0) / UW) * W, py = (V: number) => ((V + V0) / VH) * H, P: Paint = { ...PAINT, ...(cfg.paint ?? {}) };
  g.fillStyle = P.black; g.fillRect(0, 0, W, H);
  // planks: seams every 0.33 m of V, staggered butts, a little per-plank tone
  for (let V = -V0; V < VH - V0; V += 0.33) {
    const y = py(V), k = 0.94 + 0.12 * r();
    g.fillStyle = `rgba(${Math.round(60 * k)},${Math.round(54 * k)},${Math.round(50 * k)},0.35)`; g.fillRect(0, y, W, py(V + 0.33) - y);
    g.fillStyle = "rgba(0,0,0,0.55)"; g.fillRect(0, y, W, 2);
    let x = r() * 300; while (x < W) { g.fillRect(x, y, 2, py(V + 0.33) - y); x += 330 + r() * 260; }
  }
  // buff band with black chequer ports (painted ports, as on Company ships)
  const [b0, b1] = cfg.band;
  g.fillStyle = P.buff; g.fillRect(0, py(b0), W, py(b1) - py(b0));
  for (let V = b0; V < b1; V += 0.33) { g.fillStyle = "rgba(120,80,30,0.25)"; g.fillRect(0, py(V), W, 2); }
  const [pu0, pdu, pn] = cfg.portU, [pv0, pv1] = cfg.portV;
  for (let k = 0; k < pn; k++) {
    const u = pu0 + k * pdu, w = (pv1 - pv0) * 1.05;
    g.fillStyle = P.port; g.fillRect(px(u - w / 2), py(pv0), px(u + w / 2) - px(u - w / 2), py(pv1) - py(pv0));
  }
  // ink-like edge lines + a gold moulding under the rail and on the band edges
  const line = (V: number, col: string, h: number) => { g.fillStyle = col; g.fillRect(0, py(V) - h / 2, W, h); };
  line(b0, "#120e0d", 6); line(b1, "#120e0d", 6); line(0.28, P.gold, 9); line(-0.05, "#120e0d", 4);
  if (cfg.scuttles) { line(cfg.scuttles.V - 0.35, P.buff, 26); line(cfg.scuttles.V + 0.35, P.buff, 8); }
  // ---- the stern (U < 0): window tiers in gold frames, carved gold bands, black panels ----
  const xs = px(0) - 6;
  g.fillStyle = P.black; g.fillRect(0, 0, xs, H);
  const tier = (vTop: number, vBot: number, centres: number[], arched: boolean) => {
    g.fillStyle = P.gold; g.fillRect(0, py(vTop) - 14, xs, 14); g.fillRect(0, py(vBot), xs, 14);
    for (const uc of centres) {
      const w = 0.95, x0 = px(uc - w / 2), x1 = px(uc + w / 2), y0 = py(vTop) + 8, y1 = py(vBot) - 6;
      g.fillStyle = P.gold; g.fillRect(x0 - 10, y0 - 6, x1 - x0 + 20, y1 - y0 + 12);
      const gr = g.createLinearGradient(x0, y0, x1, y1); gr.addColorStop(0, "#6f95c4"); gr.addColorStop(0.5, P.glass); gr.addColorStop(1, "#14223a");
      g.fillStyle = gr;
      if (arched) { g.beginPath(); g.moveTo(x0, y1); g.lineTo(x0, y0 + (x1 - x0) / 2); g.arc((x0 + x1) / 2, y0 + (x1 - x0) / 2, (x1 - x0) / 2, Math.PI, 0); g.lineTo(x1, y1); g.closePath(); g.fill(); }
      else g.fillRect(x0, y0, x1 - x0, y1 - y0);
      g.strokeStyle = P.gold; g.lineWidth = 5;
      g.beginPath(); g.moveTo((x0 + x1) / 2, y0); g.lineTo((x0 + x1) / 2, y1); g.moveTo(x0, (y0 + y1) * 0.55); g.lineTo(x1, (y0 + y1) * 0.55); g.stroke();
      g.strokeStyle = "#120e0d"; g.lineWidth = 4; g.strokeRect(x0 - 10, y0 - 6, x1 - x0 + 20, y1 - y0 + 12);
    }
  };
  const cs = [-5.25, -4.15, -3.05];
  if (cfg.poop) tier(-2.7, -1.4, cs, true);
  tier(-0.75, 0.75, cs, !cfg.poop);
  // carved gold bands (scroll beads) between the tiers and at the counter
  const bead = (V: number, h: number) => {
    g.fillStyle = P.gold; g.fillRect(0, py(V), xs, h);
    g.fillStyle = "#9a6a1c"; for (let x = 6; x < xs; x += 34) { g.beginPath(); g.ellipse(x + 12, py(V) + h / 2, 11, h * 0.3, 0, 0, Math.PI * 2); g.fill(); }
  };
  bead(1.25, 30); bead(2.6, 22);
  g.fillStyle = "rgba(255,240,200,0.05)"; for (let i = 0; i < 60; i++) g.fillRect(r() * W, r() * H, 120, 3);
});
/** gallery skin: (u across the gallery, v up) two tiers of windows in gold frames */
const gallerySkin = (key: string, tiers: number) => ctex("colV2Gal_" + key + tiers, 512, 512, (g) => {
  const P = PAINT;
  g.fillStyle = P.black; g.fillRect(0, 0, 512, 512);
  g.fillStyle = P.gold; g.fillRect(0, 0, 512, 34); g.fillRect(0, 478, 512, 34);
  const rows = tiers === 2 ? [[70, 230], [290, 450]] : [[120, 400]];
  if (tiers === 2) { g.fillRect(0, 252, 512, 26); }
  for (const [y0, y1] of rows) for (const xc of [96, 256, 416]) {
    g.fillStyle = P.gold; g.fillRect(xc - 58, y0 - 8, 116, y1 - y0 + 16);
    const gr = g.createLinearGradient(xc - 48, y0, xc + 48, y1); gr.addColorStop(0, "#6f95c4"); gr.addColorStop(0.5, P.glass); gr.addColorStop(1, "#14223a");
    g.fillStyle = gr; g.beginPath(); g.moveTo(xc - 48, y1); g.lineTo(xc - 48, y0 + 48); g.arc(xc, y0 + 48, 48, Math.PI, 0); g.lineTo(xc + 48, y1); g.closePath(); g.fill();
    g.strokeStyle = P.gold; g.lineWidth = 6; g.beginPath(); g.moveTo(xc, y0); g.lineTo(xc, y1); g.moveTo(xc - 48, (y0 + y1) / 2 + 10); g.lineTo(xc + 48, (y0 + y1) / 2 + 10); g.stroke();
    g.strokeStyle = "#120e0d"; g.lineWidth = 4; g.strokeRect(xc - 58, y0 - 8, 116, y1 - y0 + 16);
  }
});
const bulkSkin = () => ctex("colV2Bulk", 512, 256, (g) => {
  g.fillStyle = PAINT.red; g.fillRect(0, 0, 512, 256);
  g.fillStyle = PAINT.gold; g.fillRect(0, 0, 512, 12);
  for (const x of [80, 370]) { g.fillStyle = "#4a2418"; g.fillRect(x, 70, 64, 186); g.fillStyle = PAINT.gold; g.fillRect(x + 48, 160, 8, 8); }
  for (const x of [200, 270]) { g.fillStyle = PAINT.gold; g.fillRect(x - 6, 60, 52, 62); g.fillStyle = PAINT.glass; g.fillRect(x, 66, 40, 50); }
});
const gratingSkin = () => ctex("colV2Grate", 128, 128, (g) => {
  g.fillStyle = "#3a2a1e"; g.fillRect(0, 0, 128, 128); g.fillStyle = "#7a5634";
  for (let i = 0; i < 128; i += 16) { g.fillRect(i, 0, 6, 128); g.fillRect(0, i, 128, 6); }
});
/** flags: EIC ensign (stripes + the 1606 Union canton) and the 1801 red ensign. The Company ensign's canton is the
 *  full depth of the top seven stripes and 46 % of the fly (the Union must read at a glance: without it the flag reads
 *  as the American one) */
export const eicFlagTex = () => ctex("colEicFlag2", 768, 512, (g) => {
  for (let i = 0; i < 13; i++) { g.fillStyle = i % 2 ? "#f2efe6" : "#b22234"; g.fillRect(0, (i * 512) / 13, 768, 512 / 13 + 1); }
  unionCanton(g, 0, 0, 354, Math.round((512 * 7) / 13), false);
});
export const redEnsignTex = () => ctex("colRedEnsign", 768, 384, (g) => {
  g.fillStyle = "#c0262c"; g.fillRect(0, 0, 768, 384);
  unionCanton(g, 0, 0, 384, 192, true);
});
const unionCanton = (g: CanvasRenderingContext2D, x: number, y: number, w: number, h: number, patrick: boolean) => {
  g.save(); g.beginPath(); g.rect(x, y, w, h); g.clip();
  g.fillStyle = "#1f2f6b"; g.fillRect(x, y, w, h);
  const diag = (col: string, lw: number, off = 0) => {
    g.strokeStyle = col; g.lineWidth = lw;
    g.beginPath(); g.moveTo(x, y + off); g.lineTo(x + w, y + h + off); g.moveTo(x + w, y + off); g.lineTo(x, y + h + off); g.stroke();
  };
  diag("#f2efe6", h * 0.2);
  if (patrick) diag("#c0262c", h * 0.07, h * 0.02);
  g.fillStyle = "#f2efe6"; g.fillRect(x + w / 2 - h * 0.16, y, h * 0.32, h); g.fillRect(x, y + h / 2 - h * 0.16, w, h * 0.32);
  g.fillStyle = "#c0262c"; g.fillRect(x + w / 2 - h * 0.1, y, h * 0.2, h); g.fillRect(x, y + h / 2 - h * 0.1, w, h * 0.2);
  g.restore();
};
const pennantRW = () => ctex("colPennantRW", 512, 64, (g) => { g.fillStyle = "#b22234"; g.fillRect(0, 0, 512, 32); g.fillStyle = "#f2efe6"; g.fillRect(0, 32, 512, 32); });

/** hull material: the painted skin, plus a copper bottom below the waterline (object-space height band) */
const hullMat = (key: string, tex: THREE.Texture) => {
  const m = M("v2hull_" + key, { map: tex }, { rough: 0.62, spec: 0.04 }) as THREE.MeshLambertMaterial;
  if (!m.userData.copper) {
    m.userData.copper = true;
    const prev = m.onBeforeCompile;
    m.onBeforeCompile = (sh, rr) => {
      prev.call(m, sh, rr);
      sh.vertexShader = sh.vertexShader.replace("#include <common>", "#include <common>\nvarying float vObjY; varying vec2 vObjXZ;")
        .replace("#include <begin_vertex>", "#include <begin_vertex>\nvObjY = position.y; vObjXZ = position.xz;");
      sh.fragmentShader = sh.fragmentShader.replace("#include <common>", "#include <common>\nvarying float vObjY; varying vec2 vObjXZ;")
        .replace("#include <map_fragment>", `#include <map_fragment>
  {
    // copper sheathing below the waterline: warm copper plates with a hint of verdigris, a black boot-top line
    float cu = 1.0 - smoothstep(0.28, 0.34, vObjY);
    vec2 pl = vec2(vObjXZ.y / 1.2 + 0.5 * floor(vObjY / 0.36), vObjY / 0.36);
    float seam = max(smoothstep(0.93, 0.98, fract(pl.x)), smoothstep(0.9, 0.97, fract(pl.y)));
    vec3 copper = mix(vec3(0.52, 0.2, 0.07), vec3(0.24, 0.42, 0.3), 0.18 * fract(sin(dot(floor(pl), vec2(12.9898, 78.233))) * 43758.5453));
    copper *= 1.0 - 0.35 * seam;
    diffuseColor.rgb = mix(diffuseColor.rgb, copper, cu);
    diffuseColor.rgb = mix(diffuseColor.rgb, vec3(0.012), smoothstep(0.26, 0.29, vObjY) * (1.0 - smoothstep(0.36, 0.4, vObjY)));
  }`);
    };
    m.customProgramCacheKey = () => "v2hull_copper1_" + key;
  }
  return m;
};

// ---------------- the ship ----------------
export class ShipV2 implements ShipLike {
  readonly root = new THREE.Group();
  dims: { halfL: number; halfB: number };
  waterline: number[];
  private cloth: Cloth[] = [];
  private wind = V3(-0.34, 0, 1).normalize();
  private H: HullShape;
  /** rocket scuttle muzzles (ship space) for the FX, and whether they are open */
  readonly scuttles: { p: THREE.Vector3; n: THREE.Vector3 }[] = [];
  constructor(readonly kind: V2Kind, o: { sails?: "set" | "furled"; scuttlesOpen?: boolean } = {}) {
    const cfg = kind === "erebus" ? EREBUS : kind === "bomb" ? BOMB : kind === "sloop" ? SLOOP : INDIAMAN, H = (this.H = new HullShape(cfg));
    const sailsMode = o.sails ?? "set";
    const R = this.root, add = (g: THREE.BufferGeometry, m: THREE.Material, cast = true, layer?: number) => {
      const mesh = new THREE.Mesh(g, m); mesh.castShadow = cast; mesh.receiveShadow = true;
      if (layer !== undefined) mesh.layers.set(layer);
      R.add(mesh); return mesh;
    };
    const N = HullShape.N, NV = 64;
    const black = M("v2_black", { color: PAINT.black }, { rough: 0.55, spec: 0.04 });
    const gold = M("v2_gold", { color: PAINT.gold }, { metal: 1, rough: 0.34 });
    const buff = M("v2_buff", { color: PAINT.buff }, { rough: 0.6 });
    const redM = M("v2_red", { color: PAINT.red }, { rough: 0.8 });
    const iron = M("v2_iron", { color: "#2b2a2d" }, { metal: 1, rough: 0.5 });
    // ======== outer hull: one smooth loft, keel -> rail ========
    {
      const yAt = (v: number) => (z: number) => cfg.yk + (H.ys(z) - cfg.yk) * v;
      const vs = Array.from({ length: NV }, (_, j) => { const t = j / (NV - 1); return 0.5 * t + 0.5 * (1 - Math.cos(Math.PI * t)) / 2; });
      const halves: THREE.BufferGeometry[] = [];
      const grid: { x: number; y: number; z: number; U: number }[] = [];
      for (const v of vs) for (let i = 0; i < N; i++) grid.push(H.ptAt(i, yAt(v)));
      for (const side of [1, -1]) {
        const pos: number[] = [], uv: number[] = [], idx: number[] = [];
        for (const p of grid) { pos.push(side * p.x, p.y, p.z); uv.push(...uvOf(p.U, H.ys0(p.z) - p.y)); }
        for (let j = 0; j < NV - 1; j++) for (let i = 0; i < N - 1; i++) {
          const a = j * N + i, ai = a + 1, aj = a + N, aij = aj + 1;
          if (side > 0) idx.push(a, aj, ai, ai, aj, aij); else idx.push(a, ai, aj, ai, aij, aj);
        }
        const g = new THREE.BufferGeometry();
        g.setAttribute("position", new THREE.Float32BufferAttribute(pos, 3)); g.setAttribute("uv", new THREE.Float32BufferAttribute(uv, 2));
        g.setIndex(idx); g.computeVertexNormals(); halves.push(g);
      }
      add(mergeGeometries(halves), hullMat(kind, hullSkin(cfg, kind)));
      // keel: a timber under the bottom row
      const bot = grid.slice(0, N);
      add(spar(V3(0, cfg.yk - 0.2, cfg.zPost), V3(0, cfg.yk - 0.2, H.zStem(cfg.yk)), 0.32, 0.32, 6).scale(1, 1, 1), black, false);
      void bot;
    }
    // ======== rail cap, inner bulwarks, decks, break bulkheads ========
    const TH = 0.34;
    const inward = (i: number, y: number) => {
      const o = H.outline(y), p = o.pts, i0 = Math.max(0, i - 1), i1 = Math.min(N - 1, i + 1);
      const tx = p[i1].x - p[i0].x, tz = p[i1].y - p[i0].y, L = Math.hypot(tx, tz) || 1;
      // outward plan normal for the +x side = (tz, -tx) / L; inward = minus that
      return { x: p[i].x - (TH * tz) / L, z: p[i].y + (TH * tx) / L, ox: p[i].x, oz: p[i].y };
    };
    {
      const capPos: number[] = [], wallA: THREE.BufferGeometry[] = [], decks: THREE.BufferGeometry[] = [];
      // rail cap strip (outer +0.1 overhang -> inner), all indices, both sides
      const rail = H.ptAt(0, H.ys);
      void rail;
      const rows: { o: THREE.Vector3; n: THREE.Vector3; d: number }[] = [];
      for (let i = 0; i < N; i++) {
        const p = H.ptAt(i, H.ys), w = inward(i, p.y);
        const zMid = p.z;
        rows.push({ o: V3(p.x, p.y, p.z), n: V3(w.x, p.y, w.z), d: H.deck(zMid) });
      }
      for (const side of [1, -1]) {
        const strip = (A: THREE.Vector3[], B: THREE.Vector3[]) => {
          const pos: number[] = [], idx: number[] = [];
          A.forEach((p, k) => { pos.push(side * p.x, p.y, p.z, side * B[k].x, B[k].y, B[k].z); });
          for (let k = 0; k < A.length - 1; k++) { const a = k * 2; if (side > 0) idx.push(a, a + 1, a + 2, a + 1, a + 3, a + 2); else idx.push(a, a + 2, a + 1, a + 1, a + 2, a + 3); }
          const g = new THREE.BufferGeometry(); g.setAttribute("position", new THREE.Float32BufferAttribute(pos, 3)); g.setIndex(idx); g.computeVertexNormals(); return g;
        };
        // rail cap: outer edge (slightly proud) -> inner edge, faces up
        wallA.push(strip(rows.map((r) => V3(r.o.x + 0.06, r.o.y + 0.05, r.o.z)), rows.map((r) => V3(r.n.x, r.n.y + 0.05, r.n.z))));
        // inner bulwark: inner rail edge -> deck, faces inboard
        decks.push(strip(rows.map((r) => V3(r.n.x, r.n.y + 0.05, r.n.z)), rows.map((r) => { const w = inward(rows.indexOf(r), r.d); return V3(Math.max(0, w.x), r.d, w.z); })));
      }
      void capPos;
      add(mergeGeometries(wallA), black);
      add(mergeGeometries(decks), redM);
      // decks: strips from the inner bulwark foot to the centreline, per index, at the stepped deck height
      const deckM = M("v2_deck", { color: "#d9b074", map: deckPlanks() }, { rough: 0.8 });
      const dpos: number[] = [], duv: number[] = [], didx: number[] = [];
      for (let i = 0; i < N; i++) {
        const d = rows[i].d, w = inward(i, d);
        for (const x of [-Math.max(0, w.x), 0, Math.max(0, w.x)]) { dpos.push(x, d + (x === 0 ? 0.1 : 0), w.z); duv.push(w.z / 4, x / 4); }
      }
      for (let i = 0; i < N - 1; i++) for (let k = 0; k < 2; k++) {
        const a = i * 3 + k, b = (i + 1) * 3 + k;
        didx.push(a, b, a + 1, b, b + 1, a + 1);
      }
      const dg = new THREE.BufferGeometry();
      dg.setAttribute("position", new THREE.Float32BufferAttribute(dpos, 3)); dg.setAttribute("uv", new THREE.Float32BufferAttribute(duv, 2)); dg.setIndex(didx);
      dg.computeVertexNormals();
      // the deck steps at the breaks are thin slopes: cover them with break bulkheads
      add(dg, deckM);
      for (const b of cfg.decks) {
        const z = b.z + b.dir * 0.05, lo = H.ys0(z) - 1.15, hi = lo + b.rise, w = inward(H.indexAtZ(z, hi), hi).x;
        const g = new THREE.PlaneGeometry(2 * Math.max(0.5, w), hi - lo); g.translate(0, (lo + hi) / 2, 0);
        if (b.dir < 0) g.translate(0, 0, z); else { g.rotateY(Math.PI); g.translate(0, 0, z); }
        add(g, M("v2_bulk", { map: bulkSkin() }, { rough: 0.8 }));
      }
    }
    // ======== swept mouldings: the main wale (black), the sheer rail (gold) ========
    const sweep = (V: number, h: number, d: number, i0: number, i1: number, mat: THREE.Material, yOf?: (z: number) => number) => {
      const halves: THREE.BufferGeometry[] = [];
      const prof = [[0, -h / 2], [d * 0.75, -h / 2], [d, -h / 2 + Math.min(0.08, h / 4)], [d, h / 2 - Math.min(0.08, h / 4)], [d * 0.75, h / 2], [0, h / 2]];
      for (const side of [1, -1]) {
        const pos: number[] = [], idx: number[] = [];
        let n = 0;
        for (let i = i0; i <= i1; i++) {
          const p = H.ptAt(i, yOf ?? ((z) => H.ys0(z) - V)), nr = H.normalAt(i, p.y, side), up = V3(0, 1, 0);
          const bn = up.clone().addScaledVector(nr, -up.dot(nr)).normalize();
          for (const [a, b] of prof) pos.push(side * p.x + nr.x * a + bn.x * b, p.y + nr.y * a + bn.y * b, p.z + nr.z * a + bn.z * b);
          n++;
        }
        const K = prof.length;
        for (let k = 0; k < n - 1; k++) for (let q = 0; q < K - 1; q++) {
          const a = k * K + q, b = a + K;
          if (side > 0) idx.push(a, a + 1, b, b, a + 1, b + 1); else idx.push(a, b, a + 1, b, b + 1, a + 1);
        }
        const g = new THREE.BufferGeometry(); g.setAttribute("position", new THREE.Float32BufferAttribute(pos, 3)); g.setIndex(idx); g.computeVertexNormals(); halves.push(g);
      }
      add(mergeGeometries(halves), mat);
    };
    const iSide = HullShape.NT + HullShape.NC;
    sweep((cfg.wale[0] + cfg.wale[1]) / 2, cfg.wale[1] - cfg.wale[0], 0.16, iSide - 2, N - 3, black);
    sweep(0.28, 0.16, 0.08, iSide - 1, N - 2, gold);
    if (cfg.scuttles) sweep(cfg.scuttles.V - 0.62, 0.12, 0.07, iSide, N - 6, gold);
    // stem post: a proud timber along the stem curve
    {
      const pts: THREE.Vector3[] = [];
      for (let k = 0; k <= 16; k++) { const y = cfg.yk + ((H.ys(H.zStem(8)) - 0.3 - cfg.yk) * k) / 16; pts.push(V3(0, y, H.zStem(y) + 0.12)); }
      const g = new THREE.TubeGeometry(new THREE.CatmullRomCurve3(pts), 40, 0.28, 6, false); g.scale(0.9, 1, 1);
      add(g, black);
    }
    // ======== bow: knee of the head + lion, headrails, head timbers, grating, catheads, anchors ========
    const yHead = H.ys(H.zStem(7)), zStemTop = H.zStem(yHead);
    if (kind !== "sloop") {
      const zs = (y: number) => H.zStem(y);
      const sh = new THREE.Shape();
      const kz = (z: number) => -z;  // shape X = -z (see rotateY below)
      sh.moveTo(kz(zs(-0.6)), -0.6);
      sh.bezierCurveTo(kz(zs(0.6) + 1.6), 0.2, kz(zs(2.6) + 3.0), 2.0, kz(zs(4) + 3.4), yHead - 2.9);
      sh.lineTo(kz(zs(4) + 3.55), yHead - 2.2);
      sh.bezierCurveTo(kz(zs(4) + 2.4), yHead - 1.7, kz(zs(5) + 1.2), yHead - 1.25, kz(zStemTop - 0.1), yHead - 1.0);
      sh.lineTo(kz(zs(2)), 2.0);
      sh.closePath();
      const kg = new THREE.ExtrudeGeometry(sh, { depth: 0.46, bevelEnabled: true, bevelThickness: 0.05, bevelSize: 0.05, bevelSegments: 2, curveSegments: 18 });
      kg.rotateY(Math.PI / 2); kg.translate(-0.23, 0, 0);
      add(kg, black);
      // gilded trailboard line along the knee's upper edge
      const tb = new THREE.CatmullRomCurve3([V3(0.26, yHead - 1.05, zStemTop - 0.2), V3(0.26, yHead - 1.4, zs(5) + 1.6), V3(0.26, yHead - 2.05, zs(4) + 3.3)]);
      const tbg = new THREE.TubeGeometry(tb, 20, 0.07, 6, false);
      add(mergeGeometries([tbg, mirrorX(tbg)]), gold);
      // SHIP_V2 polish: a carved trailboard scroll (a gilt volute at the trailboard's forward end) and the cheek knees
      // (two gilt mouldings a side sweeping from the bow onto the knee)
      {
        const parts: THREE.BufferGeometry[] = [];
        const c0 = V3(0.27, yHead - 2.05, zs(4) + 2.85), pts: THREE.Vector3[] = [];
        for (let k = 0; k <= 40; k++) { const a = k * 0.32, rr = 0.42 * Math.exp(-k * 0.045); pts.push(V3(0.27, c0.y + Math.sin(a) * rr, c0.z - Math.cos(a) * rr)); }
        const vol = new THREE.TubeGeometry(new THREE.CatmullRomCurve3(pts), 60, 0.06, 6, false);
        parts.push(vol, mirrorX(vol));
        for (const [dy, r0] of [[-0.95, 0.075], [-1.45, 0.065]] as [number, number][]) {
          const ic = H.indexAtZ(zStemTop - 2.2, yHead + dy), p = H.ptAt(ic, (z) => H.ys(z) + dy);
          const cc = new THREE.CatmullRomCurve3([V3(p.x - 0.05, p.y, p.z), V3(p.x * 0.55, p.y - 0.2, zStemTop + 0.2), V3(0.3, yHead + dy * 1.25 - 0.3, zs(5) + 1.0)]);
          const tg = new THREE.TubeGeometry(cc, 20, r0, 6, false);
          parts.push(tg, mirrorX(tg));
        }
        add(mergeGeometries(parts), gold);
      }
      // the gilded lion on the knee
      const lz = zs(4) + 3.35, ly = yHead - 2.2;
      const parts: THREE.BufferGeometry[] = [];
      const body = new THREE.SphereGeometry(1, 18, 12); body.scale(0.48, 0.55, 1.05); body.rotateX(-0.65); body.translate(0, ly + 0.45, lz - 0.55); parts.push(body);
      const head = new THREE.SphereGeometry(0.46, 16, 12); head.translate(0, ly + 1.25, lz + 0.05); parts.push(head);
      for (let k = 0; k < 12; k++) { const a = (k / 12) * Math.PI * 2, b = new THREE.SphereGeometry(0.22, 10, 8); b.translate(Math.cos(a) * 0.5, ly + 1.25 + Math.sin(a) * 0.52, lz - 0.08); parts.push(b); }
      const snout = new THREE.SphereGeometry(0.22, 10, 8); snout.scale(1, 0.8, 1.15); snout.translate(0, ly + 1.12, lz + 0.42); parts.push(snout);
      const crown = new THREE.CylinderGeometry(0.3, 0.25, 0.28, 10); crown.translate(0, ly + 1.78, lz - 0.02); parts.push(crown);
      for (const sx of [-1, 1]) parts.push(spar(V3(sx * 0.22, ly + 0.5, lz - 0.1), V3(sx * 0.28, ly - 0.25, lz + 0.35), 0.12, 0.1, 8));
      const lion = mergeGeometries(parts.map((p) => p.toNonIndexed()));
      lion.translate(0, -ly, -lz); lion.scale(1.3, 1.3, 1.3); lion.translate(0, ly, lz);
      add(lion, gold);
      for (const ex of [-0.22, 0.22]) add(new THREE.SphereGeometry(0.08, 8, 6).translate(ex, ly + 1.77, lz + 0.55), M("v2_port", { color: "#120c0a" }, { rough: 1 }));
      // headrails: two curved rails a side from the bow to the back of the lion, with three head timbers
      const rails: THREE.BufferGeometry[] = [];
      const iCat = H.indexAtZ(zStemTop - 3.0, yHead - 1);
      for (const [dy, r] of [[-0.9, 0.1], [-1.75, 0.09]] as [number, number][]) {
        const p0 = H.ptAt(iCat, (z) => H.ys(z) + dy);
        const c = new THREE.CatmullRomCurve3([V3(p0.x + 0.08, p0.y, p0.z), V3(p0.x * 0.55, p0.y - 0.45, zStemTop + 0.9), V3(0.75, yHead - 2.0 + dy * 0.25, zs(4) + 2.1), V3(0.3, ly + 0.55 + dy * 0.2, lz - 0.6)]);
        const tg = new THREE.TubeGeometry(c, 28, r, 6, false);
        rails.push(tg, mirrorX(tg));
      }
      for (const t of [0.35, 0.6, 0.82]) {
        const zT = zStemTop + (lz - 0.6 - zStemTop) * t + 0.2, yTop = yHead - 1.0 - 1.2 * t;
        const c = new THREE.QuadraticBezierCurve3(V3(0.3, yTop - 1.2, zT - 0.3), V3(0.85, yTop - 0.4, zT), V3(0.9 - 0.3 * t, yTop + 0.1, zT + 0.1));
        const tg = new THREE.TubeGeometry(c, 10, 0.07, 5, false);
        rails.push(tg, mirrorX(tg));
      }
      add(mergeGeometries(rails), buff);
      const gr = new THREE.BoxGeometry(1.5, 0.14, 2.4); gr.translate(0, yHead - 2.35, zStemTop + 1.4);
      add(gr, M("v2_grate", { map: gratingSkin() }, { rough: 0.85 }));
      // catheads with gilded cat faces, and the bower anchors hanging below them
      for (const sx of [-1, 1]) {
        const ic = H.indexAtZ(zStemTop - 2.6, yHead - 0.6), p = H.ptAt(ic, (z) => H.ys(z) - 0.6);
        const a = V3(sx * (p.x - 0.4), p.y, p.z), b = V3(sx * (p.x + 1.5), p.y + 0.15, p.z + 1.25);
        add(spar(a, b, 0.24, 0.22, 6), black);
        add(new THREE.CylinderGeometry(0.25, 0.25, 0.08, 14).rotateX(Math.PI / 2).rotateY(sx * 0.85).translate(b.x, b.y, b.z), gold);
        const ax = sx * (p.x + 1.1), az = p.z + 0.95, top = p.y - 0.35;
        add(spar(V3(ax, top - 3.1, az), V3(ax, top, az), 0.09, 0.09, 6), iron);
        add(spar(V3(ax, top - 0.25, az - 1.0), V3(ax, top - 0.25, az + 1.0), 0.1, 0.1, 6), M("v2_yard", { color: "#2b211b" }, { rough: 0.7 }));
        const arm = new THREE.TorusGeometry(0.75, 0.08, 6, 12, Math.PI); arm.rotateZ(Math.PI); arm.rotateY(sx * Math.PI / 2 * 0 + Math.PI / 2); arm.translate(ax, top - 2.4, az); add(arm, iron);
      }
    }
    // ======== stern: quarter galleries, taffrail, lanterns, rudder ========
    {
      const iA = HullShape.NT - 2, iB = HullShape.NT + HullShape.NC + 2;
      const yTop = H.ys(H.zStern(9)) - 0.35, yBot = cfg.counterY + 0.5;
      if (cfg.galleries) {
        const nI = iB - iA, nY = 14, tiers = cfg.poop ? 2 : 1;
        const halves: THREE.BufferGeometry[] = [];
        for (const side of [1, -1]) {
          const pos: number[] = [], uv: number[] = [], idx: number[] = [];
          for (let j = 0; j <= nY; j++) {
            const ty = j / nY, y = yBot + (yTop - yBot) * ty;
            // bulge profile in height: a rounded lower finishing, straight sides, a domed top
            const by = ty < 0.22 ? Math.sin((ty / 0.22) * Math.PI / 2) ** 0.85 : ty > 0.8 ? Math.cos(((ty - 0.8) / 0.2) * Math.PI / 2) ** 0.75 : 1;
            for (let i = 0; i <= nI; i++) {
              const ti = i / nI, bi = Math.sin(Math.PI * ti) ** 0.75;
              const ii = iA + i, o = H.outline(y), p = o.pts[ii], nr = H.normalAt(ii, y, 1);
              const d = 0.85 * by * bi * (tiers === 2 ? 1 - 0.42 * sstep(0.48, 0.78, ty) : 1); // SHIP_V2 polish: a slimmer upper tier
              pos.push(side * (p.x + nr.x * d), y, p.y + nr.z * d); uv.push(ti, ty);
            }
          }
          for (let j = 0; j < nY; j++) for (let i = 0; i < nI; i++) {
            const a = j * (nI + 1) + i, b = a + nI + 1;
            if (side > 0) idx.push(a, b, a + 1, a + 1, b, b + 1); else idx.push(a, a + 1, b, a + 1, b + 1, b);
          }
          const g = new THREE.BufferGeometry(); g.setAttribute("position", new THREE.Float32BufferAttribute(pos, 3)); g.setAttribute("uv", new THREE.Float32BufferAttribute(uv, 2)); g.setIndex(idx); g.computeVertexNormals();
          halves.push(g);
        }
        add(mergeGeometries(halves), M("v2_gallery_" + tiers, { map: gallerySkin(kind, tiers) }, { rough: 0.6 }));
        // gilded drops under the galleries and finials on top
        for (const sx of [-1, 1]) {
          const ii = Math.round((iA + iB) / 2), p = H.outline(yBot + 0.2).pts[ii], nr = H.normalAt(ii, yBot + 0.2, 1);
          const drop = new THREE.ConeGeometry(0.32, 1.3, 10); drop.rotateX(Math.PI); drop.translate(sx * (p.x + nr.x * 0.5), yBot - 0.35, p.y + nr.z * 0.5);
          add(drop, gold);
          const pt = H.outline(yTop).pts[ii];
          add(new THREE.SphereGeometry(0.22, 10, 8).translate(sx * pt.x, yTop + 0.35, pt.y), gold);
        }
      }
      // taffrail: a carved gilded rail along the top of the stern (transom + quarters), with a centre crest
      const taf: THREE.Vector3[] = [];
      for (let i = 0; i < iB - 2; i++) { const p = H.ptAt(i, H.ys); taf.push(V3(p.x, p.y + 0.25, p.z - 0.05)); }
      const tc = new THREE.CatmullRomCurve3([...taf.slice().reverse().map((v) => V3(-v.x, v.y, v.z)), ...taf.slice(1)]);
      add(new THREE.TubeGeometry(tc, 60, 0.2, 8, false), gold);
      const zT = H.zStern(H.ys(-30)), yT = H.ys(zT);
      const crest = new THREE.SphereGeometry(0.7, 16, 10, 0, Math.PI * 2, 0, Math.PI / 2); crest.scale(1.4, 1, 0.4); crest.translate(0, yT + 0.2, zT - 0.15);
      add(crest, gold);
      // three stern lanterns
      for (const lx of [-2.4, 0, 2.4]) {
        const ly = yT + (lx === 0 ? 1.7 : 1.15), lz = zT - 0.55 + Math.abs(lx) * 0.08;
        add(new THREE.CylinderGeometry(0.4, 0.28, 1.05, 8).translate(lx, ly, lz), M("v2_lamp", { color: "#ffd98a", emissive: new THREE.Color("#ffb444"), emissiveIntensity: 0.3 }, { rough: 0.3 }));
        add(new THREE.ConeGeometry(0.47, 0.55, 8).translate(lx, ly + 0.8, lz), gold);
        add(spar(V3(lx, yT, zT + 0.1), V3(lx, ly - 0.5, lz), 0.06, 0.06, 6), iron);
      }
      // rudder along the raked sternpost, up to the counter
      const r0 = V3(0, cfg.yk + 0.2, cfg.zPost - 0.35), r1 = V3(0, cfg.counterY - 0.2, H.zStern(cfg.counterY - 0.8) - 0.1);
      const rg = new THREE.BoxGeometry(0.42, r0.distanceTo(r1), 1.4); rg.translate(0, r0.distanceTo(r1) / 2, -0.55);
      rg.applyQuaternion(new THREE.Quaternion().setFromUnitVectors(V3(0, 1, 0), r1.clone().sub(r0).normalize())); rg.translate(r0.x, r0.y, r0.z);
      add(rg, black);
    }
    // ======== rocket scuttles (Erebus): small square hatches in the side, lids swung up, rocket heads showing ========
    if (cfg.scuttles) {
      const s = cfg.scuttles, holes: THREE.BufferGeometry[] = [], lids: THREE.BufferGeometry[] = [], lidsIn: THREE.BufferGeometry[] = [], heads: THREE.BufferGeometry[] = [];
      const rail0 = H.outline(H.ys0(0) - s.V);
      for (let k = 0; k < s.n; k++) {
        const U = s.u0 + ((s.u1 - s.u0) * k) / (s.n - 1);
        // find the side index at this U on the scuttle row
        let ii = iSide; for (let q = iSide; q < N; q++) if (rail0.U[q] <= U) ii = q;
        for (const sd of [-1, 1]) {
          const p = H.ptAt(ii, (z) => H.ys0(z) - s.V), n = H.normalAt(ii, p.y, sd), P = V3(sd * p.x, p.y, p.z);
          const g = scuttleGeo(P, n, 0.42, o.scuttlesOpen ?? true);
          holes.push(g.hole); lids.push(g.lid); lidsIn.push(g.lidIn); heads.push(g.head);
          this.scuttles.push({ p: P.clone().addScaledVector(n, 0.3), n: n.clone() });
        }
      }
      add(mergeGeometries(holes), M("v2_port", { color: "#120c0a" }, { rough: 1 }), false);
      add(mergeGeometries(lids), black); add(mergeGeometries(lidsIn), redM);
      if (heads.length) add(mergeGeometries(heads), iron);
    }
    // ======== deck furniture (SHIP_V2 polish) ========
    this.furniture(cfg, add);
    // ======== rig: masts, tops, yards, sails (set or furled), rigging ========
    if (kind === "sloop") this.rigSloop(cfg, add); else this.rig(cfg, sailsMode, add);
    this.dims = { halfL: (cfg.zStemWL - cfg.zPost) / 2 + 0.5, halfB: cfg.B };
    // the ship's centre on the waterline: shift so the waterline footprint is centred on z = 0
    const zc = (cfg.zStemWL + cfg.zPost) / 2;
    for (const c of R.children) c.position.z -= zc;
    for (const s of this.scuttles) s.p.z -= zc;
    this.waterline = Array.from({ length: HULL_N }, (_, i) => {
      const z = cfg.zPost + ((cfg.zStemWL - cfg.zPost) * i) / (HULL_N - 1), o = H.outline(0.05);
      let best = 0, bd = Infinity; for (const p of o.pts) { const d = Math.abs(p.y - z); if (d < bd) { bd = d; best = p.x; } }
      return best + 0.05;
    });
  }

  /** deck furniture (SHIP_V2 polish): hatches with gratings, fife rails with belaying pins, the capstan, the double
   *  wheel and binnacle, water casks, the ship's launch on the booms (the Indiaman), two sea mortars (the bomb vessel);
   *  the sloop gets a hatch, a tiller and casks */
  private furniture(cfg: HullCfg, add: AddFn) {
    const H = this.H, kind = this.kind;
    const wood = M("v2_fwood", { color: "#8a5a34" }, { rough: 0.7 }), dark = M("v2_fdark", { color: "#3a2a1e" }, { rough: 0.75 });
    const grate = M("v2_grate", { map: gratingSkin() }, { rough: 0.85 });
    const brass = M("v2_gold", { color: PAINT.gold }, { metal: 1, rough: 0.34 });
    const iron = M("v2_iron", { color: "#2b2a2d" }, { metal: 1, rough: 0.5 });
    const dk = (z: number) => H.deck(z) + 0.08;
    const hatch = (z0: number, z1: number, w: number) => {
      const y = dk((z0 + z1) / 2);
      add(new THREE.BoxGeometry(w + 0.3, 0.42, z1 - z0 + 0.3).translate(0, y + 0.21, (z0 + z1) / 2), dark);
      add(new THREE.BoxGeometry(w, 0.08, z1 - z0).translate(0, y + 0.44, (z0 + z1) / 2), grate);
    };
    const cask = (x: number, z: number, s = 1) => {
      const y = dk(z);
      add(new THREE.LatheGeometry([[0, 0], [0.34, 0], [0.4, 0.2], [0.44, 0.5], [0.4, 0.8], [0.34, 1.0], [0, 1.0]].map(([a, c]) => new THREE.Vector2(a * s, c * s)), 16).translate(x, y, z), wood);
      for (const h of [0.12, 0.5, 0.88]) add(new THREE.TorusGeometry((h === 0.5 ? 0.445 : 0.37) * s, 0.025 * s, 4, 16).rotateX(Math.PI / 2).translate(x, y + h * s, z), iron);
    };
    if (kind === "sloop") {
      hatch(-1.5, 1.2, 1.8);
      cask(1.8, -3.5); cask(-1.8, -3.2); cask(1.7, -4.4, 0.85);
      // the tiller over the stern
      const zt = cfg.zPost + 1.6, yt = dk(zt);
      add(spar(V3(0, yt + 0.9, zt - 1.0), V3(0, yt + 1.1, zt + 2.6), 0.12, 0.09, 8), wood);
      return;
    }
    const fore = cfg.masts[0], main = cfg.masts[1], miz = cfg.masts[2];
    hatch(main.z + 3.0, main.z + 6.2, 2.4);
    hatch(fore.z - 3.6, fore.z - 2.0, 1.8);
    // fife rails with belaying pins round the fore and main mast feet
    for (const m of [fore, main]) {
      const y = dk(m.z);
      for (const sx of [-1, 1]) {
        add(new THREE.BoxGeometry(0.16, 0.14, 2.2).translate(sx * 1.15, y + 0.85, m.z), wood);
        for (const dz of [-1, 1]) add(new THREE.BoxGeometry(0.14, 0.85, 0.14).translate(sx * 1.15, y + 0.42, m.z + dz * 1.0), wood);
        for (let k = 0; k < 6; k++) add(new THREE.CylinderGeometry(0.035, 0.03, 0.42, 6).translate(sx * 1.15, y + 0.98, m.z - 0.85 + k * 0.34), wood);
      }
    }
    // the capstan on the quarterdeck
    {
      const z = (main.z + miz.z) / 2 - 0.5, y = dk(z);
      add(new THREE.LatheGeometry([[0, 0], [0.75, 0], [0.75, 0.12], [0.5, 0.2], [0.42, 0.8], [0.62, 0.9], [0.62, 1.1], [0.3, 1.18], [0, 1.18]].map(([a, c]) => new THREE.Vector2(a, c)), 20).translate(0, y, z), wood);
      for (let k = 0; k < 8; k++) { const a = (k / 8) * Math.PI * 2; add(new THREE.BoxGeometry(0.12, 0.12, 0.12).translate(Math.cos(a) * 0.62, y + 1.0, z + Math.sin(a) * 0.62), dark); }
    }
    // the double wheel on its pedestals and the binnacle ahead of the mizzen
    {
      const z = miz.z + 2.4, y = dk(z), R = 0.82, hy = y + 1.3;
      for (const sx of [-0.32, 0.32]) {
        add(new THREE.TorusGeometry(R, 0.06, 6, 28).rotateY(Math.PI / 2).translate(sx, hy, z), wood);
        for (let k = 0; k < 8; k++) {
          const a = (k / 8) * Math.PI * 2, c = Math.cos(a), sn = Math.sin(a);
          add(spar(V3(sx, hy, z), V3(sx, hy + sn * (R + 0.3), z + c * (R + 0.3)), 0.035, 0.03, 5), wood);
        }
        add(new THREE.CylinderGeometry(0.16, 0.16, 0.22, 10).rotateZ(Math.PI / 2).translate(sx, hy, z), brass);
      }
      add(spar(V3(-0.6, hy, z), V3(0.6, hy, z), 0.07, 0.07, 8), iron);
      for (const sx of [-0.6, 0.6]) add(new THREE.BoxGeometry(0.16, 1.3, 0.3).translate(sx, y + 0.65, z), wood);
      add(new THREE.BoxGeometry(0.5, 0.9, 0.5).translate(0, y + 0.45, z + 1.4), wood);
      add(new THREE.SphereGeometry(0.26, 12, 8, 0, Math.PI * 2, 0, Math.PI / 2).translate(0, y + 0.9, z + 1.4), brass);
    }
    // water casks lashed beside the main mast
    cask(2.6, main.z - 2.2); cask(2.6, main.z - 3.1); cask(-2.6, main.z - 2.4); cask(-2.5, main.z - 3.3, 0.85);
    if (kind === "indiaman") {
      // the ship's launch upright on two booms across the waist, over the main hatch
      const zb0 = main.z + 2.2, zb1 = main.z + 7.0, yb = dk((zb0 + zb1) / 2) + 1.1;
      for (const z of [zb0, zb1]) add(spar(V3(-3.2, yb, z), V3(3.2, yb, z), 0.13, 0.13, 8), wood);
      const lg = masulaGeo(6.4, 2.1, 0.95), launchM = M("v2_launch", { map: launchTex(), side: THREE.DoubleSide }, { rough: 0.6 });
      for (const g of [...lg.hull, ...lg.inside]) add(g.clone().translate(0, yb + 0.55, (zb0 + zb1) / 2), launchM);
      for (const g of lg.thwarts) add(g.clone().translate(0, yb + 0.55, (zb0 + zb1) / 2), wood);
    }
    if (kind === "bomb") {
      // two heavy sea mortars on revolving platforms on the centreline (fore and abaft the main mast)
      for (const z of [main.z + 5.0, fore.z - 5.2]) {
        const y = dk(z);
        add(new THREE.CylinderGeometry(1.5, 1.6, 0.35, 24).translate(0, y + 0.18, z), dark);
        add(new THREE.BoxGeometry(1.4, 0.5, 1.6).translate(0, y + 0.55, z), wood);
        const mort = new THREE.LatheGeometry([[0, -0.2], [0.62, -0.2], [0.72, 0.15], [0.66, 0.5], [0.55, 0.85], [0.6, 1.05], [0.48, 1.08], [0.4, 0.3], [0, 0.3]].map(([a, c]) => new THREE.Vector2(a, c)), 18);
        mort.rotateX(0.65); mort.translate(0, y + 1.0, z);
        add(mort, iron);
      }
    }
  }

  /** the truce sloop's rig: one raked mast with a topmast, the mainsail furled on its boom, the gaff lowered, a
   *  bowsprit with the furled jib, shrouds and stays, the white flag of truce at the masthead */
  private rigSloop(cfg: HullCfg, add: AddFn) {
    const H = this.H, m = cfg.masts[0], deck = H.deck(m.z);
    const mastM = M("v2_mast", { color: "#c99a5c" }, { rough: 0.7 }), yardM = M("v2_yard", { color: "#2b211b" }, { rough: 0.7 });
    const furlM = M("v2_furl", { color: "#e8dcc0", map: sailTex() }, { rough: 0.95 });
    const mastAt = (y: number) => V3(0, y, m.z - (y - deck) * m.rake);
    add(spar(mastAt(deck - 0.5), mastAt(m.low + 1.5), 0.62, 0.46, 14), mastM);
    add(spar(mastAt(m.low - 1.6), mastAt(m.top), 0.32, 0.2, 10), mastM);
    add(new THREE.SphereGeometry(0.3, 10, 8).translate(0, m.top + 0.2, mastAt(m.top).z), M("v2_gold", { color: PAINT.gold }, { metal: 1, rough: 0.34 }));
    const boomA = mastAt(deck + 3.2), boomB = V3(0, deck + 4.6, cfg.zPost - 3.5);
    add(spar(boomA, boomB, 0.34, 0.26, 10), yardM);
    add(spar(boomA.clone().add(V3(0, 0.55, 0)), boomB.clone().add(V3(0, 0.5, 2.4)), 0.62, 0.42, 12), furlM);
    add(spar(mastAt(deck + 5.0), boomB.clone().add(V3(0, 1.4, 3.5)), 0.24, 0.18, 8), yardM);
    const yH = H.ys(H.zStem(7)), zS = H.zStem(yH), dir = V3(0, Math.sin(0.18), Math.cos(0.18));
    const bsA = V3(0, yH - 0.45, zS - 3.0), bsB = bsA.clone().addScaledVector(dir, 16);
    add(spar(bsA, bsB, 0.42, 0.24, 10), mastM);
    const ropes: THREE.BufferGeometry[] = [];
    ropes.push(ropeGeo(mastAt(m.low + 0.5), bsB, 0.08, 0.004));
    // the jib is lowered and stowed on the bowsprit (a short roll), the stay stays clear
    add(spar(bsA.clone().addScaledVector(dir, 4), bsB.clone().addScaledVector(dir, -1.5), 0.36, 0.24, 10).translate(0, 0.4, 0), furlM);
    for (const sd of [-1, 1]) for (let k = 0; k < 3; k++) {
      const z = m.z - 1.2 + k * 1.1, S = H.ys(z), ii = H.indexAtZ(z, S - 0.4), p = H.outline(S - 0.4).pts[ii];
      ropes.push(ropeGeo(V3(sd * (p.x + 0.4), S - 0.3, p.y), mastAt(m.low - 0.4).add(V3(sd * 0.6, 0, 0)), 0.06, 0.003));
    }
    for (const sd of [-1, 1]) { const zb = m.z - 8, Sb = H.ys(zb), ib = H.indexAtZ(zb, Sb), pb = H.outline(Sb).pts[ib]; ropes.push(ropeGeo(mastAt(m.top - 0.5), V3(sd * (pb.x + 0.3), Sb, pb.y), 0.05, 0.003)); }
    add(mergeGeometries(ropes), M("v2_rope", { color: "#241a14" }, { rough: 0.9 }), true, NOINK);
    this.flag(mastAt(m.top + 0.1).add(V3(0, -0.2, 0)), 3.2, 5.0, whiteFlagTex(), 14, 8, 0.9);
  }

  private rig(cfg: HullCfg, sailsMode: "set" | "furled", add: (g: THREE.BufferGeometry, m: THREE.Material, cast?: boolean, layer?: number) => THREE.Mesh) {
    const H = this.H;
    const mastM = M("v2_mast", { color: "#c99a5c" }, { rough: 0.7 }), yardM = M("v2_yard", { color: "#2b211b" }, { rough: 0.7 });
    const topM = M("v2_top", { color: "#2b211b" }, { rough: 0.75 }), black = M("v2_black", { color: PAINT.black });
    const gold = M("v2_gold", { color: PAINT.gold }, { metal: 1, rough: 0.34 });
    const ropes: THREE.BufferGeometry[] = [], rat: THREE.BufferGeometry[] = [], deadeyes: THREE.BufferGeometry[] = [], furls: THREE.BufferGeometry[] = [];
    const sails: { c: [THREE.Vector3, THREE.Vector3, THREE.Vector3, THREE.Vector3]; kind: "course" | "top" | "stay" | "spanker" | "sprit" }[] = [];
    const yardDir = V3(1, 0, 0).applyAxisAngle(V3(0, 1, 0), -0.26);
    const mastAt = (m: HullCfg["masts"][0], y: number) => V3(0, y, m.z - (y - H.deck(m.z)) * m.rake);
    cfg.masts.forEach((m, mi) => {
      const deck = H.deck(m.z), base = mastAt(m, deck - 0.5), lowTop = mastAt(m, m.low), topTop = mastAt(m, m.top), tgTop = mastAt(m, m.tgal);
      add(spar(base, lowTop.clone().setY(m.low + 1.5), 0.48, 0.38, 14), mastM);
      for (let y = deck + 2; y < m.low - 1; y += 2.2) add(new THREE.CylinderGeometry(0.45, 0.45, 0.2, 14).translate(0, y, mastAt(m, y).z), black);
      const tp = new THREE.CylinderGeometry(2.0, 2.0, 0.28, 24); tp.scale(1, 1, 0.72); tp.translate(0, m.low, lowTop.z - 0.3); add(tp, topM);
      const rim = new THREE.TorusGeometry(2.0, 0.08, 6, 28); rim.rotateX(Math.PI / 2); rim.scale(1, 1, 0.72); rim.translate(0, m.low + 0.14, lowTop.z - 0.3); add(rim, gold);
      add(new THREE.BoxGeometry(1.1, 0.45, 1.9).translate(0, m.low + 1.4, lowTop.z + 0.3), topM);
      add(spar(lowTop.clone().setY(m.low - 1.1), topTop.clone().setY(m.top + 1.1), 0.29, 0.21, 12), mastM);
      add(new THREE.BoxGeometry(2.3, 0.15, 0.2).translate(0, m.top, topTop.z), topM);
      add(spar(topTop.clone().setY(m.top - 0.9), tgTop.clone().setY(m.tgal + 0.9), 0.15, 0.09, 10), mastM);
      add(new THREE.SphereGeometry(0.2, 10, 8).translate(0, m.tgal + 1.0, tgTop.z), gold);
      const yardY = [m.low - 1.0, m.top - 1.05, m.tgal - 0.85];
      const ends: [THREE.Vector3, THREE.Vector3][] = [];
      m.yards.forEach((len, k) => {
        const c = mastAt(m, yardY[k]).add(V3(0, 0, 0.5)), a = c.clone().addScaledVector(yardDir, -len / 2), b = c.clone().addScaledVector(yardDir, len / 2);
        add(spar(a, c, 0.11, 0.24 - k * 0.05, 10), yardM); add(spar(c, b, 0.24 - k * 0.05, 0.11, 10), yardM);
        ends.push([a, b]);
        ropes.push(ropeGeo(a, mastAt(m, yardY[k] + 2.4), 0.04), ropeGeo(b, mastAt(m, yardY[k] + 2.4), 0.04));
        // braces: from the yard ends aft and down to the rail
        const zb = m.z - 7, yb = H.ys(zb);
        for (const [e, sd] of [[a, -1], [b, 1]] as [THREE.Vector3, number][]) {
          const ib = H.indexAtZ(zb, yb), pb = H.outline(yb).pts[ib];
          ropes.push(ropeGeo(e, V3(sd * pb.x, yb + 0.2, pb.y), 0.035, 0.012));
        }
        if (sailsMode === "furled") {
          const f = spar(a.clone().lerp(c, 0.06).add(V3(0, -0.25, 0.1)), b.clone().lerp(c, 0.06).add(V3(0, -0.25, 0.1)), 0.3 - k * 0.06, 0.3 - k * 0.06, 10);
          furls.push(f);
        }
      });
      const [ca, cb] = ends[0], [ta, tb] = ends[1], [ga, gb] = ends[2];
      if (sailsMode === "set") {
        const foot = deck + 2.4;
        if (mi < 2) sails.push({ c: [ca.clone().add(V3(0, -0.3, 0)), cb.clone().add(V3(0, -0.3, 0)), cb.clone().addScaledVector(yardDir, 0.4).setY(foot), ca.clone().addScaledVector(yardDir, -0.4).setY(foot)], kind: "course" });
        sails.push({ c: [ta.clone().add(V3(0, -0.3, 0)), tb.clone().add(V3(0, -0.3, 0)), cb.clone().addScaledVector(yardDir, -1.1).add(V3(0, 0.25, 0)), ca.clone().addScaledVector(yardDir, 1.1).add(V3(0, 0.25, 0))], kind: "top" });
        sails.push({ c: [ga.clone().add(V3(0, -0.25, 0)), gb.clone().add(V3(0, -0.25, 0)), tb.clone().addScaledVector(yardDir, -0.9).add(V3(0, 0.25, 0)), ta.clone().addScaledVector(yardDir, 0.9).add(V3(0, 0.25, 0))], kind: "top" });
        if (mi === 2) {
          // the spanker (gaff sail) aft of the mizzen
          const gaffA = mastAt(m, deck + 9.5), gaffB = gaffA.clone().add(V3(0, 2.4, -7.5)), boomB = mastAt(m, deck + 2.2).add(V3(0, 0.3, -9.0));
          add(spar(gaffA, gaffB, 0.13, 0.09, 8), yardM); add(spar(mastAt(m, deck + 2.2), boomB, 0.15, 0.11, 8), yardM);
          sails.push({ c: [gaffA.clone().add(V3(0, -0.2, -0.3)), gaffB.clone().add(V3(0, -0.2, 0)), boomB.clone().add(V3(0, 0.25, 0.2)), mastAt(m, deck + 2.6).add(V3(0, 0, -0.3))], kind: "spanker" });
        }
      }
      // shrouds with deadeyes and ratlines, topmast shrouds, backstays
      for (const sd of [-1, 1]) {
        const lows: THREE.Vector3[] = [], highs: THREE.Vector3[] = [];
        for (let k = 0; k < 5; k++) {
          const z = m.z - 1.6 + k * 0.62, S = H.ys(z), ii = H.indexAtZ(z, S - 0.6), p = H.outline(S - 0.6).pts[ii];
          const lo = V3(sd * (p.x + 0.7), S - 0.55, p.y), hi = V3(sd * 1.7, m.low + 0.1, lowTop.z - 0.6 + (k - 2) * 0.33);
          ropes.push(ropeGeo(lo.clone().add(V3(0, 0.5, 0)), hi, 0.05, 0.003));
          const de = new THREE.SphereGeometry(0.22, 10, 8); de.scale(1, 1.15, 0.55); de.translate(lo.x, lo.y + 0.24, lo.z); deadeyes.push(de);
          lows.push(lo.clone().add(V3(0, 0.5, 0))); highs.push(hi);
        }
        const zc = m.z, S = H.ys(zc), ic = H.indexAtZ(zc, S - 0.6), pc = H.outline(S - 0.6).pts[ic];
        add(new THREE.BoxGeometry(0.85, 0.15, 3.3).translate(sd * (pc.x + 0.42), S - 0.6, pc.y), black);
        const q = new THREE.BufferGeometry(), a = lows[0], b = lows[4], c2 = highs[4], d = highs[0], h = a.distanceTo(d);
        q.setAttribute("position", new THREE.Float32BufferAttribute([a.x, a.y, a.z, b.x, b.y, b.z, c2.x, c2.y, c2.z, d.x, d.y, d.z], 3));
        q.setAttribute("uv", new THREE.Float32BufferAttribute([0, 0, 1, 0, 1, h / 0.5, 0, h / 0.5], 2));
        q.setAttribute("normal", new THREE.Float32BufferAttribute([sd, 0, 0, sd, 0, 0, sd, 0, 0, sd, 0, 0], 3));
        q.setIndex([0, 1, 2, 0, 2, 3]); rat.push(q);
        for (let k = 0; k < 3; k++) ropes.push(ropeGeo(V3(sd * 1.85, m.low + 0.2, lowTop.z - 0.8 + k * 0.5), V3(sd * 0.3, m.top - 0.2, topTop.z), 0.038, 0.002));
        const zb = m.z - 5, Sb = H.ys(zb), ib = H.indexAtZ(zb, Sb), pb = H.outline(Sb).pts[ib];
        ropes.push(ropeGeo(V3(sd * 0.35, m.top + 0.3, topTop.z), V3(sd * (pb.x + 0.3), Sb - 0.3, pb.y), 0.042, 0.004));
      }
    });
    // bowsprit + jib-boom + dolphin striker + spritsail yard; stays; headsails
    const fore = cfg.masts[0], main = cfg.masts[1], miz = cfg.masts[2];
    const yH = H.ys(H.zStem(7)), zS = H.zStem(yH);
    const bsA = V3(0, yH - 0.55, zS - 1.2), dir = V3(0, Math.sin(0.5), Math.cos(0.5)), bsB = bsA.clone().addScaledVector(dir, 14.5);
    add(spar(bsA.clone().addScaledVector(dir, -4), bsB, 0.46, 0.26, 12), mastM);
    add(new THREE.BoxGeometry(0.7, 0.55, 0.5).translate(0, 0, 0).applyQuaternion(new THREE.Quaternion().setFromUnitVectors(V3(0, 0, 1), dir)).translate(bsB.x, bsB.y, bsB.z), black);
    const jbB = bsB.clone().addScaledVector(dir, 10.5).add(V3(0, -0.9, 0));
    add(spar(bsB.clone().addScaledVector(dir, -3.2).add(V3(0, 0.45, 0)), jbB, 0.22, 0.13, 10), mastM);
    for (let k = 0; k < 3; k++) add(new THREE.TorusGeometry(0.5, 0.07, 6, 12).rotateX(Math.PI / 2 - 0.5).translate(0, bsA.y + dir.y * (1.0 + k * 0.7), bsA.z + dir.z * (1.0 + k * 0.7)), black);
    const ds = bsB.clone().add(V3(0, -2.6, 0.2));
    add(spar(bsB.clone().add(V3(0, -0.2, 0)), ds, 0.08, 0.06, 6), black);
    ropes.push(ropeGeo(ds, jbB, 0.035, 0.002), ropeGeo(ds, bsA.clone().addScaledVector(dir, 2).add(V3(0, -0.6, 0)), 0.035, 0.002));
    const spY = bsA.clone().addScaledVector(dir, 10).add(V3(0, -1.1, 0)), sa = spY.clone().addScaledVector(yardDir, -5), sb2 = spY.clone().addScaledVector(yardDir, 5);
    add(spar(sa, sb2, 0.11, 0.11, 8), yardM);
    const st = (a: THREE.Vector3, b: THREE.Vector3, r = 0.065) => ropes.push(ropeGeo(a, b, r, 0.004));
    st(mastAt(fore, fore.low + 0.3), bsA.clone().addScaledVector(dir, 5.5), 0.075);
    st(mastAt(fore, fore.top + 0.2), bsB.clone().addScaledVector(dir, -0.4));
    st(mastAt(fore, fore.tgal + 0.2), jbB, 0.05);
    st(mastAt(main, main.low + 0.3), mastAt(fore, H.deck(fore.z) + 1.2), 0.085);
    st(mastAt(main, main.top + 0.2), mastAt(fore, fore.low + 1.0));
    st(mastAt(main, main.tgal + 0.4), mastAt(fore, fore.top + 0.4), 0.045);
    st(mastAt(miz, miz.low + 0.3), mastAt(main, H.deck(main.z) + 2.5));
    st(mastAt(miz, miz.top + 0.2), mastAt(main, main.low + 0.8), 0.045);
    if (sailsMode === "set") {
      const hd = mastAt(fore, fore.top + 0.1), tk = bsB.clone().addScaledVector(dir, -0.6), cl = bsA.clone().add(V3(-1.0, 1.4, 1.2));
      sails.push({ c: [hd, hd.clone().lerp(tk, 0.03), tk, cl], kind: "stay" });
      const hd2 = mastAt(fore, fore.tgal - 0.4), tk2 = jbB.clone().addScaledVector(dir, -0.8), cl2 = bsB.clone().add(V3(-0.6, 0.6, -2.6));
      sails.push({ c: [hd2, hd2.clone().lerp(tk2, 0.03), tk2, cl2], kind: "stay" });
    }
    // cloth
    const sailM = M("v2_sail", { map: sailTex(), side: THREE.DoubleSide }, { rough: 0.95, sheen: 0.35, wrap: 0.18 });
    sails.forEach((sp, si) => {
      const nw = sp.kind === "stay" || sp.kind === "spanker" ? 10 : 14, nh = 10;
      const { g, base, S, T } = clothGeo(sp.c, nw, nh);
      const mesh = add(g, sailM);
      const width = sp.c[0].distanceTo(sp.c[1]), height = sp.c[0].distanceTo(sp.c[3]);
      const depth = (sp.kind === "course" ? 0.17 : sp.kind === "top" ? 0.15 : 0.1) * Math.max(width, height * 0.8);
      const shape = sp.kind === "course" ? (s: number, t: number) => Math.sin(Math.PI * s) ** 0.8 * Math.sin(Math.PI * (0.1 + 0.78 * t)) ** 0.85
        : sp.kind === "stay" || sp.kind === "spanker" ? (s: number, t: number) => Math.sin(Math.PI * s) ** 0.9 * Math.sin(Math.PI * Math.min(1, t * 0.95)) ** 0.8 * (1 - 0.4 * t)
          : (s: number, t: number) => Math.sin(Math.PI * s) ** 0.8 * Math.sin(Math.PI * t) ** 0.85;
      const ph = si * 1.37, dirS = sp.kind === "spanker" ? V3(-1, 0, 0.15).normalize() : this.wind.clone();
      this.cloth.push({ mesh, base, s: S, t: T, nw, nh, dir: dirS, disp: (s, t, time) => {
        const breathe = 1 + 0.035 * Math.sin(time * 1.3 + ph) + 0.02 * Math.sin(time * 3.1 + ph * 2), edge = Math.max(0, 1 - Math.min(s, 1 - s) * 5);
        return depth * shape(s, t) * breathe + 0.06 * edge * t * Math.sin(time * 9 - t * 6 + s * 4 + ph);
      } });
    });
    // flags: ensign on its staff over the taffrail, masthead pennant, jack on the jib-boom. The Indiaman's Company
    // ensign is the big one (4.4 x 6.6 m on a taller, more upright staff between the centre and starboard lanterns,
    // its hoist lashed along the staff) and streams a little to PORT of dead ahead (the eddy off the spanker), so from
    // the starboard bow (shot 14b) it shows its face and the Union canton at the hoist, clear of the mizzen sails,
    // instead of its striped edge; it waves less, so the canton stays flat
    const ens = this.kind === "indiaman" ? eicFlagTex() : redEnsignTex(), big = this.kind === "indiaman";
    const zT = H.zStern(H.ys(-30)), yT = H.ys(zT);
    const st0 = big ? V3(-1.2, yT - 0.4, zT + 0.6) : V3(0, yT - 0.4, zT + 0.2), st1 = big ? V3(-1.2, yT + 7.0, zT - 0.6) : V3(0, yT + 6.0, zT - 2.0);
    add(spar(st0, st1, 0.1, 0.07, 8), mastM);
    if (big) this.flag(st1.clone().add(V3(0, -0.1, 0)), 4.4, 6.6, ens, 20, 12, 0.4, V3(0.45, 0, 1), 0.2, st0.clone().sub(st1).normalize());
    else this.flag(st1.clone().add(V3(0, -0.1, 0)), 3.6, this.kind === "erebus" ? 6.4 : 5.4, ens, 18, 10, 0.4);
    this.pennant(mastAt(main, main.tgal + 1.1), 14, 0.85);
    this.flag(jbB.clone().add(V3(0, 0.9, 0)), 1.3, 2.0, this.kind === "indiaman" ? eicFlagTex() : redEnsignTex(), 10, 6, 1.7);
    // rigging meshes
    add(mergeGeometries(ropes), M("v2_rope", { color: "#241a14" }, { rough: 0.9 }), true, NOINK);
    add(mergeGeometries(deadeyes), M("v2_deadeye", { color: "#6b4126" }, { rough: 0.7 }));
    const rt = ratTex(); rt.wrapS = rt.wrapT = THREE.RepeatWrapping;
    add(mergeGeometries(rat), M("v2_rat", { map: rt, alphaTest: 0.5, side: THREE.DoubleSide, color: "#ffffff" }, { rough: 0.9 }), false, NOINK);
    if (furls.length) add(mergeGeometries(furls), M("v2_furl", { color: "#e8dcc0", map: sailTex() }, { rough: 0.95 }));
    void PAL;
  }
  /** a flag on its hoist: h deep, w long, flying along `dir` (ship space; default the ship's wind); `amp` = the wave
   *  amplitude at the fly as a share of the depth; `down` = the hoist's direction down the staff (default plumb) */
  private flag(hoist: THREE.Vector3, h: number, w: number, tex: THREE.Texture, nw: number, nh: number, ph: number, dir?: THREE.Vector3, amp = 0.32, down = V3(0, -1, 0)) {
    const fly = (dir ?? this.wind).clone().setY(0).normalize();
    const c: [THREE.Vector3, THREE.Vector3, THREE.Vector3, THREE.Vector3] = [hoist.clone(), hoist.clone().addScaledVector(fly, w), hoist.clone().addScaledVector(fly, w).addScaledVector(down, h), hoist.clone().addScaledVector(down, h)];
    const { g, base, S, T } = clothGeo(c, nw, nh);
    const mesh = new THREE.Mesh(g, M("v2flag_" + tex.uuid, { map: tex, side: THREE.DoubleSide }, { rough: 0.9, sheen: 0.3, wrap: 0.2 }));
    mesh.castShadow = true; mesh.receiveShadow = true; this.root.add(mesh);
    const side = V3(0, 1, 0).cross(fly).normalize();
    this.cloth.push({ mesh, base, s: S, t: T, nw, nh, dir: side, side: V3(0, -1, 0),
      disp: (s, t, time) => s * (amp * h) * Math.sin(time * 6.5 - s * 7.5 + ph) + s * s * (amp * 0.375) * h * Math.sin(time * 11 - s * 13 + t * 2 + ph),
      sdisp: (s, _t, time) => s * s * 0.1 * h * (1 + Math.sin(time * 2.1 + ph)) });
  }
  private pennant(at: THREE.Vector3, len: number, w: number) {
    const fly = this.wind.clone().setY(0).normalize();
    const c: [THREE.Vector3, THREE.Vector3, THREE.Vector3, THREE.Vector3] = [at.clone(), at.clone().addScaledVector(fly, len).add(V3(0, -w * 0.45, 0)), at.clone().addScaledVector(fly, len).add(V3(0, -w * 0.55, 0)), at.clone().add(V3(0, -w, 0))];
    const { g, base, S, T } = clothGeo(c, 24, 2);
    const mesh = new THREE.Mesh(g, M("v2_pennant", { map: pennantRW(), side: THREE.DoubleSide }, { rough: 0.9 }));
    mesh.castShadow = true; this.root.add(mesh);
    const side = V3(0, 1, 0).cross(fly).normalize();
    this.cloth.push({ mesh, base, s: S, t: T, nw: 24, nh: 2, dir: side, side: V3(0, -1, 0),
      disp: (s, _t, time) => s * 1.1 * Math.sin(time * 5.2 - s * 9), sdisp: (s, _t, time) => s * s * 0.8 * (0.8 + 0.4 * Math.sin(time * 1.7)) });
  }
  update(t: number) {
    for (const c of this.cloth) {
      const pa = c.mesh.geometry.attributes.position as THREE.BufferAttribute, p = pa.array as Float32Array;
      const zc = c.mesh.position.z;
      void zc;
      for (let k = 0; k < c.s.length; k++) {
        const s = c.s[k], tt = c.t[k], d = c.disp(s, tt, t), e = c.sdisp ? c.sdisp(s, tt, t) : 0;
        p[k * 3] = c.base[k * 3] + c.dir.x * d + (c.side ? c.side.x * e : 0);
        p[k * 3 + 1] = c.base[k * 3 + 1] + c.dir.y * d + (c.side ? c.side.y * e : 0);
        p[k * 3 + 2] = c.base[k * 3 + 2] + c.dir.z * d + (c.side ? c.side.z * e : 0);
      }
      pa.needsUpdate = true; c.mesh.geometry.computeVertexNormals(); c.mesh.geometry.computeBoundingSphere();
    }
  }
}
const deckPlanks = () => ctex("colV2Deck", 1024, 1024, (g, r) => {
  g.fillStyle = "#ffffff"; g.fillRect(0, 0, 1024, 1024);
  for (let i = 0; i < 1024; i += 52) {
    const k = 0.9 + 0.1 * r(); g.fillStyle = `rgb(${Math.round(255 * k)},${Math.round(248 * k)},${Math.round(236 * k)})`; g.fillRect(0, i, 1024, 52);
    g.fillStyle = "rgba(60,36,20,0.75)"; g.fillRect(0, i, 1024, 3);
    let x = r() * 200; while (x < 1024) { g.fillRect(x, i, 3, 52); x += 260 + r() * 300; }
  }
});
