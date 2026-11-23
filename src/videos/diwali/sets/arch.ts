// Architecture kit for the street sets: local facade frames, plaster walls with REAL openings (holes + reveals +
// recessed panels, so the ink pass outlines every door and window), carved wooden columns and brackets, turned
// balusters and railings, tile roofs with fascia, steps, and the painted surfaces they need (plaster, stone slabs,
// basalt, teak, carved doors, louvred shutters, jali, corrugated tin, lit interiors). Also a lamp-lit background town
// generator and a Nagara temple (shikhara outlined in fairy lights) for the night sets.
import * as THREE from "three";
import { Batch, lam, boxGeo, V } from "../build";
import type { Ray } from "../build";
import { ctex, rng, roofHD } from "../paint";
import type { V3 } from "./types";
import type { StrandSpec } from "./lanterns";
import { sag } from "./lanterns";

export const TAU = Math.PI * 2;
type R = () => number;
type G = CanvasRenderingContext2D;
export const U = (r: R, a: number, b: number) => a + (b - a) * r();
export const pick = <T,>(r: R, a: T[]) => a[Math.floor(r() * a.length) % a.length];
const V2 = (x: number, y: number) => new THREE.Vector2(x, y);

// ---------------- sight lines (same test as build.ts, on the set's own rays) ----------------
/** returns a test: does any camera sight line pass through this box? */
export const blockerTest = (rays: Ray[]) => (x0: number, x1: number, y0: number, y1: number, z0: number, z1: number, coreOnly = false) => {
  for (const { o, d, len, core } of rays) {
    if (coreOnly && !core) continue;
    let t0 = 0, t1 = len;
    for (const [oo, dd, a, b] of [[o.x, d.x, x0, x1], [o.y, d.y, y0, y1], [o.z, d.z, z0, z1]]) {
      if (Math.abs(dd) < 1e-9) { if (oo < a || oo > b) t0 = Infinity; continue; }
      const ta = (a - oo) / dd, tb = (b - oo) / dd;
      t0 = Math.max(t0, Math.min(ta, tb)); t1 = Math.min(t1, Math.max(ta, tb));
    }
    if (t0 <= t1) return true;
  }
  return false;
};

// ---------------- local frames ----------------
const UB = new THREE.BoxGeometry(1, 1, 1);
/** a local frame (x along the facade, y up, z out of the facade toward the viewer) placed at (x, y, z) with a yaw */
export class Frame {
  m: THREE.Matrix4;
  constructor(public b: Batch, x: number, y: number, z: number, public yaw = 0) {
    this.m = new THREE.Matrix4().makeRotationY(yaw).setPosition(x, y, z);
  }
  /** the same frame moved by (x, y, z) in local coordinates */
  offset(x: number, y: number, z: number) {
    const f = new Frame(this.b, 0, 0, 0, this.yaw);
    f.m = this.m.clone().multiply(new THREE.Matrix4().makeTranslation(x, y, z));
    return f;
  }
  /** axis box in local coordinates; uv tiled every `tile` metres (0 = one image per face); bottom face optional */
  box(mat: THREE.Material, x0: number, y0: number, z0: number, x1: number, y1: number, z1: number, tile = 0, bottom = false) {
    this.b.add(boxGeo(V(Math.min(x0, x1), Math.min(y0, y1), Math.min(z0, z1)), V(Math.max(x0, x1), Math.max(y0, y1), Math.max(z0, z1)), tile, bottom), mat, this.m);
  }
  /** unit-cube box (uv 0..1 per face, all 6 faces): cheap trims, beams, posts */
  ub(mat: THREE.Material, x0: number, y0: number, z0: number, x1: number, y1: number, z1: number) {
    this.b.add(UB, mat, this.m.clone().multiply(new THREE.Matrix4().compose(V((x0 + x1) / 2, (y0 + y1) / 2, (z0 + z1) / 2), new THREE.Quaternion(), V(Math.abs(x1 - x0), Math.abs(y1 - y0), Math.abs(z1 - z0)))));
  }
  /** any geometry at a local position / yaw / scale */
  geo(g: THREE.BufferGeometry, mat: THREE.Material, x = 0, y = 0, z = 0, ry = 0, sx = 1, sy = 1, sz = 1) {
    this.b.add(g, mat, this.m.clone().multiply(new THREE.Matrix4().compose(V(x, y, z), new THREE.Quaternion().setFromAxisAngle(V(0, 1, 0), ry), V(sx, sy, sz))));
  }
  /** world position of a local point */
  w(x: number, y: number, z: number): V3 { const v = V(x, y, z).applyMatrix4(this.m); return [v.x, v.y, v.z]; }
}

// ---------------- walls with openings ----------------
/** opening in a wall (local x = centre, y = bottom, w x h overall; arch = rise of a round top, 0 = flat) */
export type Hole = { x: number; y: number; w: number; h: number; arch?: number };
/** CCW outline of an opening, grown by g on the sides and top (and bottom by gb) */
export const holePts = (o: Hole, g = 0, gb = 0, seg = 14): THREE.Vector2[] => {
  const hw = o.w / 2 + g, y0 = o.y - gb, top = o.y + o.h + g, a = o.arch ? o.arch + g : 0;
  const pts = [V2(o.x - hw, y0), V2(o.x + hw, y0), V2(o.x + hw, top - a)];
  if (a > 0) for (let i = 1; i < seg; i++) { const t = (i / seg) * Math.PI; pts.push(V2(o.x + Math.cos(t) * hw, top - a + Math.sin(t) * a)); }
  pts.push(V2(o.x - hw, top - a));
  return pts;
};
/** flat wall x0..x1, y0..y1 in the local z = 0 plane with holes; uv = metres / tile */
export const wallGeo = (x0: number, x1: number, y0: number, y1: number, holes: Hole[], tile = 4) => {
  const s = new THREE.Shape([V2(x0, y0), V2(x1, y0), V2(x1, y1), V2(x0, y1)]);
  for (const o of holes) s.holes.push(new THREE.Path(holePts(o)));
  const g = new THREE.ShapeGeometry(s, 1);
  const uv = g.attributes.uv as THREE.BufferAttribute;
  for (let i = 0; i < uv.count; i++) uv.setXY(i, uv.getX(i) / tile, uv.getY(i) / tile);
  return g;
};
/** inner sides of an opening, depth d into the wall (-z); faces point into the opening */
export const revealGeo = (o: Hole, d: number) => {
  const pts = holePts(o), pos: number[] = [], nor: number[] = [], uv: number[] = [];
  let acc = 0;
  for (let i = 0; i < pts.length; i++) {
    const a = pts[i], b = pts[(i + 1) % pts.length], L = a.distanceTo(b);
    const nx = -(b.y - a.y) / L, ny = (b.x - a.x) / L;
    pos.push(a.x, a.y, 0, b.x, b.y, 0, b.x, b.y, -d, a.x, a.y, 0, b.x, b.y, -d, a.x, a.y, -d);
    for (let k = 0; k < 6; k++) nor.push(nx, ny, 0);
    uv.push(acc, 0, acc + L, 0, acc + L, d, acc, 0, acc + L, d, acc, d);
    acc += L;
  }
  const g = new THREE.BufferGeometry();
  g.setAttribute("position", new THREE.Float32BufferAttribute(pos, 3));
  g.setAttribute("normal", new THREE.Float32BufferAttribute(nor, 3));
  g.setAttribute("uv", new THREE.Float32BufferAttribute(uv, 2));
  return g;
};
/** panel filling an opening (uv 0..1 over its bounding box) */
export const panelGeo = (o: Hole) => {
  const g = new THREE.ShapeGeometry(new THREE.Shape(holePts(o)), 1);
  const uv = g.attributes.uv as THREE.BufferAttribute, x0 = o.x - o.w / 2;
  for (let i = 0; i < uv.count; i++) uv.setXY(i, (uv.getX(i) - x0) / o.w, (uv.getY(i) - o.y) / o.h);
  return g;
};
/** raised trim (frame) around an opening: width t, standing tz proud of the wall; bottom grown by gb (0 for doors) */
export const trimGeo = (o: Hole, t: number, tz: number, gb = t) => {
  const s = new THREE.Shape(holePts(o, t, gb));
  s.holes.push(new THREE.Path(holePts(o)));
  return new THREE.ExtrudeGeometry(s, { depth: tz, bevelEnabled: false, curveSegments: 1 });
};
/** a whole opening in one call: reveal, recessed panel (material `fill`), trim; sill for windows */
export const opening = (f: Frame, o: Hole, m: { reveal: THREE.Material; fill: THREE.Material; trim?: THREE.Material; sill?: THREE.Material }, d = 0.25, t = 0.12, tz = 0.06, door = false) => {
  f.geo(revealGeo(o, d), m.reveal);
  f.geo(panelGeo(o), m.fill, 0, 0, -d + 0.002);
  if (m.trim) f.geo(trimGeo(o, t, tz, door ? 0 : t), m.trim);
  if (m.sill && !door) f.ub(m.sill, o.x - o.w / 2 - t - 0.06, o.y - t - 0.07, -0.02, o.x + o.w / 2 + t + 0.06, o.y - t + 0.01, tz + 0.1);
};

// ---------------- turned wood ----------------
const lathe = (pts: number[][], seg: number) => new THREE.LatheGeometry(pts.map(([r, y]) => V2(Math.max(r, 0.0005), y)), seg);
/** carved wada column (teak), unit height 1 (scale y), radius ~0.11 m at sy = 1 for a 3 m column */
export const columnGeo = (h: number, r = 0.11) => lathe([
  [0, 0], [r * 1.25, 0], [r * 1.25, 0.05 * h], [r * 1.05, 0.06 * h], [r * 1.0, 0.1 * h], [r * 1.18, 0.115 * h], [r, 0.13 * h],
  [r * 0.92, 0.5 * h], [r * 0.88, 0.7 * h], [r * 1.12, 0.73 * h], [r * 0.9, 0.75 * h], [r * 1.25, 0.8 * h], [r * 1.42, 0.86 * h],
  [r * 1.2, 0.9 * h], [r * 0.95, 0.92 * h], [r * 1.5, 0.95 * h], [r * 1.5, h], [0, h]], 14);
/** turned baluster, height h */
export const balusterGeo = (h: number, r = 0.035) => lathe([
  [0, 0], [r * 1.2, 0], [r * 1.2, 0.08 * h], [r * 0.7, 0.14 * h], [r * 1.3, 0.38 * h], [r * 1.0, 0.55 * h], [r * 0.55, 0.7 * h],
  [r * 0.9, 0.82 * h], [r * 1.2, 0.9 * h], [r * 1.2, h], [0, h]], 8);
/** curved bracket under a beam (extruded profile in the local x-y plane, thickness th along z) */
export const bracketGeo = (L: number, H: number, th: number) => {
  const s = new THREE.Shape();
  s.moveTo(0, 0); s.lineTo(0, H); s.lineTo(L, H); s.lineTo(L, H * 0.82);
  s.bezierCurveTo(L * 0.55, H * 0.8, L * 0.25, H * 0.55, L * 0.12, 0); s.lineTo(0, 0);
  return new THREE.ExtrudeGeometry(s, { depth: th, bevelEnabled: false, curveSegments: 10 }).translate(0, 0, -th / 2);
};

/** railing along local x from xa to xb at front z, floor y0: rails + turned balusters (+ optional solid panels) */
export const railing = (f: Frame, wood: THREE.Material, xa: number, xb: number, z: number, y0: number, h = 0.9, sp = 0.16) => {
  f.ub(wood, xa, y0, z - 0.06, xb, y0 + 0.08, z + 0.06);                 // bottom rail
  f.ub(wood, xa - 0.03, y0 + h - 0.07, z - 0.08, xb + 0.03, y0 + h, z + 0.08); // hand rail
  const n = Math.max(1, Math.round((xb - xa) / sp)), bg = balusterGeo(h - 0.15);
  for (let i = 0; i < n; i++) f.geo(bg, wood, xa + ((i + 0.5) * (xb - xa)) / n, y0 + 0.08, z);
};

// ---------------- painted surfaces ----------------
const wrap2 = (W: number, H: number, x: number, y: number, rad: number, fn: (x: number, y: number) => void) => {
  for (const ox of [0, -W, W]) for (const oy of [0, -H, H]) {
    const X = x + ox, Y = y + oy;
    if (X + rad > 0 && X - rad < W && Y + rad > 0 && Y - rad < H) fn(X, Y);
  }
};
const blotch = (g: G, x: number, y: number, rad: number, sx: number, rgb: string, a: number) => {
  g.save(); g.translate(x, y); g.scale(sx, 1);
  const gr = g.createRadialGradient(0, 0, 0, 0, 0, rad);
  gr.addColorStop(0, `rgba(${rgb},${a})`); gr.addColorStop(1, `rgba(${rgb},0)`);
  g.fillStyle = gr; g.fillRect(-rad, -rad, rad * 2, rad * 2);
  g.restore();
};
/** lime plaster, 1024 px = 4 m (seamless): broad soft tone drift, sparse stains, hairline cracks, a little grit */
export const plasterTex = (key: string, base: string, k = 1) => ctex("plaster" + key, 1024, 1024, (g, r) => {
  const S = 1024;
  g.fillStyle = base; g.fillRect(0, 0, S, S);
  for (let i = 0; i < 22; i++) {
    const x = U(r, 0, S), y = U(r, 0, S), rad = U(r, 80, 260), light = r() > 0.45;
    wrap2(S, S, x, y, rad * 1.5, (xx, yy) => blotch(g, xx, yy, rad, 1.5, light ? "255,250,235" : "110,80,60", (light ? 0.1 : 0.07) * k));
  }
  for (let i = 0; i < 7; i++) { // rain stains from the top
    const x = U(r, 0, S), w = U(r, 10, 40), h = U(r, 120, 380);
    const gr = g.createLinearGradient(0, 0, 0, h); gr.addColorStop(0, `rgba(90,70,55,${0.12 * k})`); gr.addColorStop(1, "rgba(90,70,55,0)");
    g.fillStyle = gr; g.fillRect(x, 0, w, h);
  }
  g.strokeStyle = `rgba(110,90,70,${0.32 * k})`; g.lineWidth = 1.2;
  for (let i = 0; i < 6; i++) {
    let x = U(r, 40, S - 40), y = U(r, 40, S - 200); g.beginPath(); g.moveTo(x, y);
    for (let j = 0; j < 5; j++) { x += U(r, -18, 18); y += U(r, 12, 36); g.lineTo(x, y); }
    g.stroke();
  }
  for (let i = 0; i < 900; i++) { g.fillStyle = r() < 0.5 ? "rgba(255,255,255,0.08)" : "rgba(60,40,30,0.07)"; g.fillRect(r() * S, r() * S, 2, 2); }
});
/** stone floor slabs, 1024 px = 4 m (seamless): slabs of `slab` m in courses, thin light joints, per-slab tone */
export const slabTex = (key: string, cols: string[], joint: string, slab = 0.6) => ctex("slab" + key, 1024, 1024, (g, r) => {
  const S = 1024, px = (S / 4) * slab, n = Math.round(S / px), P = S / n;
  g.fillStyle = joint; g.fillRect(0, 0, S, S);
  for (let j = 0; j < n; j++) {
    const off = (j % 2) * P * 0.5;
    for (let i = -1; i < n + 1; i++) {
      const x = i * P + off, y = j * P, c = pick(r, cols), dl = U(r, -1, 1);
      for (const ox of [0, -S, S]) {
        const X = x + ox;
        if (X + P < 0 || X > S) continue;
        g.fillStyle = c; g.fillRect(X + 2, y + 2, P - 4, P - 4);
        g.fillStyle = dl > 0 ? `rgba(255,250,240,${0.08 * dl})` : `rgba(40,30,30,${-0.07 * dl})`; g.fillRect(X + 2, y + 2, P - 4, P - 4);
        g.fillStyle = "rgba(255,255,255,0.08)"; g.fillRect(X + 2, y + 2, P - 4, 3);
      }
    }
  }
  for (let i = 0; i < 26; i++) {
    const x = U(r, 0, S), y = U(r, 0, S), rad = U(r, 60, 200);
    wrap2(S, S, x, y, rad * 1.3, (xx, yy) => blotch(g, xx, yy, rad, 1.3, r() < 0.6 ? "60,45,40" : "255,245,225", 0.06));
  }
  for (let i = 0; i < 1400; i++) { g.fillStyle = r() < 0.5 ? "rgba(255,255,255,0.10)" : "rgba(40,30,30,0.10)"; g.fillRect(r() * S, r() * S, 2, 2); }
});
/** dressed basalt blocks (Deccan wada plinths), 1024 px = 4 m */
export const basaltTex = () => ctex("basalt", 1024, 1024, (g, r) => {
  const S = 1024, RH = 64;
  g.fillStyle = "#3e3a40"; g.fillRect(0, 0, S, S);
  for (let row = 0; row < S / RH; row++) {
    let x = (row % 2) * 90 - U(r, 0, 40);
    while (x < S) {
      const w = U(r, 110, 200), c = pick(r, ["#6d6870", "#625e67", "#77727a", "#5a5660", "#6a6470"]);
      for (const ox of [0, -S]) {
        g.fillStyle = c; g.fillRect(x + ox + 3, row * RH + 3, w - 6, RH - 6);
        g.fillStyle = "rgba(255,255,255,0.10)"; g.fillRect(x + ox + 3, row * RH + 3, w - 6, 4);
        g.fillStyle = "rgba(0,0,0,0.12)"; g.fillRect(x + ox + 3, row * RH + RH - 7, w - 6, 4);
        for (let k = 0; k < 8; k++) { g.fillStyle = r() < 0.5 ? "rgba(255,255,255,0.12)" : "rgba(0,0,0,0.12)"; g.fillRect(x + ox + 6 + r() * (w - 14), row * RH + 8 + r() * (RH - 18), 3, 3); }
      }
      x += w;
    }
  }
});
/** wood with vertical grain: 512 px = 1 m (u across, v along the grain) */
export const woodTex = (key: string, base: string, k = 1) => ctex("wood" + key, 512, 512, (g, r) => {
  g.fillStyle = base; g.fillRect(0, 0, 512, 512);
  for (let i = 0; i < 40; i++) {
    const x = r() * 512, dark = r() < 0.7;
    g.strokeStyle = dark ? `rgba(60,30,10,${0.18 * k})` : `rgba(255,230,190,${0.12 * k})`; g.lineWidth = U(r, 1.5, 4);
    g.beginPath(); g.moveTo(x, 0);
    for (let y = 0; y <= 512; y += 64) g.lineTo(x + Math.sin(y * 0.02 + i) * U(r, 2, 7), y);
    g.stroke();
  }
});
/** carved double door (teak) with raised panels, brass bosses and a ring handle; canvas maps onto the door panel */
export const doorTex = (key: string, base = "#7a4526", o: { brass?: boolean; leaves?: number; paint?: string } = {}) => ctex("door" + key, 512, 1024, (g, r) => {
  const W = 512, H = 1024, n = o.leaves ?? 2, lw = W / n;
  g.fillStyle = base; g.fillRect(0, 0, W, H);
  for (let i = 0; i < 30; i++) { const x = r() * W; g.strokeStyle = "rgba(50,25,10,0.18)"; g.lineWidth = 2; g.beginPath(); g.moveTo(x, 0); g.lineTo(x + U(r, -6, 6), H); g.stroke(); }
  for (let l = 0; l < n; l++) {
    const x0 = l * lw;
    g.strokeStyle = "rgba(30,15,5,0.85)"; g.lineWidth = 6; g.strokeRect(x0 + 6, 6, lw - 12, H - 12);
    const rows = [[40, 300], [330, 600], [630, 980]];
    for (const [y0, y1] of rows) {
      g.fillStyle = o.paint ?? "rgba(255,220,170,0.10)"; g.fillRect(x0 + 34, y0, lw - 68, y1 - y0);
      g.strokeStyle = "rgba(30,15,5,0.7)"; g.lineWidth = 5; g.strokeRect(x0 + 34, y0, lw - 68, y1 - y0);
      g.strokeStyle = "rgba(255,225,180,0.35)"; g.lineWidth = 2; g.strokeRect(x0 + 40, y0 + 6, lw - 80, y1 - y0 - 12);
      // carved rosette in each panel
      const cx = x0 + lw / 2, cy = (y0 + y1) / 2;
      g.strokeStyle = "rgba(30,15,5,0.6)"; g.lineWidth = 3;
      for (let k = 0; k < 8; k++) { const a = (k / 8) * TAU; g.beginPath(); g.ellipse(cx + Math.cos(a) * 22, cy + Math.sin(a) * 22, 16, 7, a, 0, TAU); g.stroke(); }
      if (o.brass !== false) for (const [bx, by] of [[x0 + 34, y0], [x0 + lw - 34, y0], [x0 + 34, y1], [x0 + lw - 34, y1]]) {
        g.fillStyle = "#e3b04a"; g.beginPath(); g.arc(bx, by, 11, 0, TAU); g.fill();
        g.fillStyle = "rgba(255,250,210,0.8)"; g.beginPath(); g.arc(bx - 3, by - 3, 4, 0, TAU); g.fill();
        g.strokeStyle = "rgba(60,30,5,0.8)"; g.lineWidth = 2; g.beginPath(); g.arc(bx, by, 11, 0, TAU); g.stroke();
      }
    }
  }
  if (o.brass !== false) { // ring handles at the meeting stiles
    for (const s of [-1, 1]) { g.strokeStyle = "#e3b04a"; g.lineWidth = 7; g.beginPath(); g.arc(W / 2 + s * 30, 560, 22, 0, TAU); g.stroke(); }
  }
  g.fillStyle = "rgba(20,10,5,0.9)"; g.fillRect(W / 2 - 3, 0, 6, H);
});
/** louvred / panelled window shutter */
export const shutterTex = (key: string, col: string) => ctex("shutter" + key, 256, 512, (g) => {
  g.fillStyle = col; g.fillRect(0, 0, 256, 512);
  g.strokeStyle = "rgba(20,15,10,0.6)"; g.lineWidth = 8; g.strokeRect(4, 4, 248, 504);
  for (let y = 28; y < 490; y += 22) {
    g.fillStyle = "rgba(0,0,0,0.28)"; g.fillRect(22, y, 212, 7);
    g.fillStyle = "rgba(255,255,255,0.18)"; g.fillRect(22, y + 7, 212, 3);
  }
});
/** carved lattice (jali) panel, painted opaque (holes as dark diamonds) */
export const jaliTex = (key: string, col: string, hole = "#2a1a18") => ctex("jali" + key, 256, 256, (g) => {
  g.fillStyle = col; g.fillRect(0, 0, 256, 256);
  g.fillStyle = hole;
  for (let y = 0; y < 8; y++) for (let x = 0; x < 8; x++) {
    const cx = x * 32 + 16 + (y % 2) * 0, cy = y * 32 + 16;
    g.beginPath(); g.moveTo(cx, cy - 11); g.lineTo(cx + 9, cy); g.lineTo(cx, cy + 11); g.lineTo(cx - 9, cy); g.closePath(); g.fill();
  }
  g.strokeStyle = "rgba(255,255,255,0.18)"; g.lineWidth = 2;
  for (let y = 0; y <= 256; y += 32) { g.beginPath(); g.moveTo(0, y); g.lineTo(256, y); g.stroke(); }
});
/** corrugated tin sheet (ribs along v), rust streaks */
export const tinTex = (key: string, base = "#9aa0a8") => ctex("tin" + key, 512, 512, (g, r) => {
  g.fillStyle = base; g.fillRect(0, 0, 512, 512);
  for (let x = 0; x < 512; x += 16) {
    const gr = g.createLinearGradient(x, 0, x + 16, 0);
    gr.addColorStop(0, "rgba(255,255,255,0.22)"); gr.addColorStop(0.5, "rgba(0,0,0,0.0)"); gr.addColorStop(1, "rgba(0,0,0,0.25)");
    g.fillStyle = gr; g.fillRect(x, 0, 16, 512);
  }
  for (let i = 0; i < 14; i++) {
    const x = r() * 512, w = U(r, 14, 50), h = U(r, 100, 400), y = U(r, 0, 300);
    const gr = g.createLinearGradient(0, y, 0, y + h); gr.addColorStop(0, "rgba(150,70,30,0.35)"); gr.addColorStop(1, "rgba(150,70,30,0)");
    g.fillStyle = gr; g.fillRect(x, y, w, h);
  }
});
/** warm-lit interior seen through an opening (emissive): lamp-light gradient, shelves / curtain shapes */
export const litTex = (key: string, warm = "#ffb45a", hot = "#ffe2a6", kind: "room" | "curtain" | "shelf" = "room") => ctex("lit" + key, 256, 512, (g, r) => {
  const gr = g.createRadialGradient(128, 170, 10, 128, 220, 340);
  gr.addColorStop(0, hot); gr.addColorStop(0.45, warm); gr.addColorStop(1, "#6a2a12");
  g.fillStyle = gr; g.fillRect(0, 0, 256, 512);
  if (kind === "curtain") {
    g.fillStyle = "rgba(200,60,40,0.55)";
    g.beginPath(); g.moveTo(0, 0); g.lineTo(90, 0); g.quadraticCurveTo(40, 220, 0, 380); g.fill();
    g.beginPath(); g.moveTo(256, 0); g.lineTo(166, 0); g.quadraticCurveTo(216, 220, 256, 380); g.fill();
  } else if (kind === "shelf") {
    for (let y = 120; y < 480; y += 90) {
      g.fillStyle = "rgba(90,40,15,0.55)"; g.fillRect(10, y, 236, 10);
      for (let x = 20; x < 240; x += U(r, 18, 34)) { g.fillStyle = `rgba(${pick(r, ["160,40,30", "40,90,160", "200,150,40", "60,120,60"])},0.55)`; g.fillRect(x, y - U(r, 24, 50), U(r, 10, 20), 50); }
    }
  } else {
    g.fillStyle = "rgba(70,25,10,0.35)"; g.fillRect(0, 380, 256, 132); // a dado / floor
    g.fillStyle = "rgba(255,240,200,0.5)"; g.beginPath(); g.arc(128, 140, 26, 0, TAU); g.fill(); // hanging lamp
  }
});

// ---------------- materials (cached by key) ----------------
export const plasterMat = (key: string, base: string, k = 1) => lam("plaster" + key, () => ({ map: plasterTex(key, base, k) }));
export const woodMat = (key: string, base: string) => lam("wood" + key, () => ({ map: woodTex(key, base) }));
export const flatMat = (col: string, emissive?: string, ei = 1) => lam("flat" + col + (emissive ?? "") + ei, () => ({ color: col, ...(emissive ? { emissive: new THREE.Color(emissive).multiplyScalar(ei) } : {}) }));
/** lit interior panel: emissive only (renders the same under every light) */
export const litMat = (key: string, gain = 1.2, warm?: string, hot?: string, kind: "room" | "curtain" | "shelf" = "room") => lam("litM" + key + gain, () => {
  const t = litTex(key, warm, hot, kind);
  return { color: "#000000", emissive: new THREE.Color(gain, gain, gain), emissiveMap: t };
});
export const tileRoofMat = (col: string) => lam("roofT" + col, () => ({ map: roofHD(col), side: THREE.DoubleSide }));

// ---------------- roofs ----------------
/** sloped tile roof plane from the eave line (local z = ze, y = ye) up to the ridge (z = zr, y = yr), x0..x1 */
export const roofPlane = (f: Frame, mat: THREE.Material, x0: number, x1: number, ze: number, ye: number, zr: number, yr: number) => {
  const p = [V(x0, ye, ze), V(x1, ye, ze), V(x1, yr, zr), V(x0, yr, zr)];
  const L = Math.hypot(zr - ze, yr - ye), W = x1 - x0;
  const g = new THREE.BufferGeometry();
  const n = new THREE.Vector3().subVectors(p[1], p[0]).cross(new THREE.Vector3().subVectors(p[3], p[0])).normalize();
  g.setAttribute("position", new THREE.Float32BufferAttribute([p[0], p[1], p[2], p[0], p[2], p[3]].flatMap((v) => [v.x, v.y, v.z]), 3));
  g.setAttribute("normal", new THREE.Float32BufferAttribute(new Array(6).fill(0).flatMap(() => [n.x, n.y, n.z]), 3));
  // roofHD: canvas y runs down the slope, 4 m per tile
  g.setAttribute("uv", new THREE.Float32BufferAttribute([0, 0, W / 4, 0, W / 4, L / 4, 0, 0, W / 4, L / 4, 0, L / 4], 2));
  f.geo(g, mat);
};

// ---------------- night town (background for crane shots) ----------------
// mid-tone limewash colours: under the night key they turn into deep coloured blues / violets, lamps make them warm
const WALLS = ["#b98f5c", "#a8706a", "#6f8fae", "#879f6c", "#bba27c", "#9580aa", "#ad7350", "#c4b698"];
/** night facade texture pair (diffuse + emissive), 10.2 x 10.2 m (3 floors of 3.4 m) at 40 px/m */
export const nightFacade = (key: string, wall: string, seed: number, litP = 0.45) => {
  const PX = 40, S = Math.round(10.2 * PX), r0 = rng(seed);
  const wins: { x: number; y: number; w: number; h: number; lit: boolean; kind: number; shut: string }[] = [];
  for (let fl = 0; fl < 3; fl++) {
    const n = 2 + Math.floor(r0() * 2), arch = r0() < 0.4;
    for (let i = 0; i < n; i++) {
      if (fl === 0 && i === 0 && r0() < 0.6) { // a door on the ground floor
        wins.push({ x: (10.2 / n) * 0.5 - 0.55, y: 0, w: 1.1, h: 2.3, lit: r0() < 0.6, kind: 3, shut: "#5a2e1c" });
        continue;
      }
      const w = U(r0, 0.75, 1.0), h = U(r0, 1.1, 1.4), x = ((i + 0.5) * 10.2) / n - w / 2 + U(r0, -0.4, 0.4), y = fl * 3.4 + 1.0;
      wins.push({ x, y, w, h: h + (arch ? 0.25 : 0), lit: r0() < litP, kind: arch ? 4 : Math.floor(r0() * 3), shut: pick(r0, ["#2f6a4a", "#2f5a8a", "#7a3a2a", "#3a6a7a", "#6a4a2a"]) });
    }
  }
  const paint = (g: G, em: boolean) => {
    const y2c = (y: number) => S - y * PX; // metres up -> canvas y
    g.fillStyle = em ? "#000" : wall; g.fillRect(0, 0, S, S);
    if (!em) {
      const r = rng(seed + 7);
      for (let i = 0; i < 18; i++) blotch(g, r() * S, r() * S, U(r, 20, 70), 1.4, r() < 0.5 ? "255,255,255" : "90,70,60", 0.08);
      g.fillStyle = "rgba(120,60,40,0.35)"; for (let fl = 1; fl < 3; fl++) g.fillRect(0, y2c(fl * 3.4) - 4, S, 8); // floor bands
      g.fillStyle = "rgba(80,50,40,0.3)"; g.fillRect(0, y2c(0.5), S, 0.5 * PX);
    }
    for (const o of wins) {
      const x = o.x * PX, y = y2c(o.y + o.h), w = o.w * PX, h = o.h * PX;
      if (em) {
        if (o.lit) {
          const gr = g.createRadialGradient(x + w / 2, y + h * 0.35, 2, x + w / 2, y + h * 0.5, h);
          gr.addColorStop(0, "#ffe9b0"); gr.addColorStop(0.5, "#ffb357"); gr.addColorStop(1, "#c8642a");
          g.fillStyle = gr; g.fillRect(x, y, w, h);
          if (o.kind === 1) { g.fillStyle = "rgba(120,30,20,0.6)"; g.fillRect(x, y, w * 0.3, h); g.fillRect(x + w * 0.7, y, w * 0.3, h); }
        }
      } else {
        g.fillStyle = o.lit ? "#ffd690" : "#1e2448"; g.fillRect(x, y, w, h);
        if (o.kind === 3) { g.fillStyle = o.lit ? "rgba(90,40,20,0.25)" : o.shut; g.fillRect(x, y, w, h); }
        else {
          if (o.kind !== 4) { g.fillStyle = o.shut; g.fillRect(x - w * 0.42, y, w * 0.38, h); g.fillRect(x + w * 1.04, y, w * 0.38, h); }
          g.strokeStyle = "rgba(30,20,20,0.55)"; g.lineWidth = 2; for (let k = 1; k < 5; k++) { g.beginPath(); g.moveTo(x + (k * w) / 5, y); g.lineTo(x + (k * w) / 5, y + h); g.stroke(); } // grille
        }
        g.strokeStyle = "rgba(40,25,20,0.85)"; g.lineWidth = 3; g.strokeRect(x - 2, y - 2, w + 4, h + 4);
        g.fillStyle = "rgba(240,230,210,0.55)"; g.fillRect(x - 6, y + h, w + 12, 5);
        if (o.kind === 4) { g.fillStyle = "rgba(240,230,210,0.5)"; g.beginPath(); g.ellipse(x + w / 2, y + 2, w / 2 + 4, 10, 0, Math.PI, 0); g.fill(); }
      }
    }
  };
  const D = ctex("nfD" + key, S, S, (g) => paint(g, false)), E = ctex("nfE" + key, S, S, (g) => paint(g, true));
  return { D, E };
};
export const nightFacadeMat = (key: string, wall: string, seed: number, gain = 1.3, litP = 0.45) =>
  lam("nfM" + key, () => { const t = nightFacade(key, wall, seed, litP); return { map: t.D, emissive: new THREE.Color(gain, gain, gain), emissiveMap: t.E }; });

export type TownOpts = {
  /** keep-out boxes [x0, z0, x1, z1] (the set's own buildings, streets) */
  keep: [number, number, number, number][];
  /** area to fill [x0, z0, x1, z1] */
  area: [number, number, number, number];
  seed?: number; block?: number; street?: number;
  /** blocker test (sight lines) */
  blocks?: (x0: number, x1: number, y0: number, y1: number, z0: number, z1: number) => boolean;
  /** lamp density 0..1 */
  lamps?: number;
  /** extra floors near / far */
  floors?: [number, number];
};
/** lamp-lit Indian town: flat-roofed and tile-roofed houses in blocks, parapet lamps, facade light curtains,
 *  small star lanterns. Returns the bulb strands (the set builds one Bulbs for them) and kandil positions. */
export const town = (b: Batch, o: TownOpts) => {
  const r = rng(o.seed ?? 5), strands: StrandSpec[] = [], stars: { p: V3; col: string }[] = [];
  const blk = o.block ?? 26, st = o.street ?? 5;
  const mats = WALLS.map((w, i) => nightFacadeMat("town" + i, w, 40 + i * 13, 1.25, 0.5));
  const roofM = [tileRoofMat("#7e443a"), tileRoofMat("#6e3e36"), tileRoofMat("#865040")];
  const top = flatMat("#8f8a8a"), par = lam("townParapet", () => ({ map: plasterTex("townPar", "#c8bca8", 0.6) }));
  const [ax0, az0, ax1, az1] = o.area;
  for (let bx = ax0; bx < ax1; bx += blk + st) for (let bz = az0; bz < az1; bz += blk + st) {
    // a block = a ring of houses around its edge
    let x = bx;
    const rowAt = (z: number, flip: boolean) => {
      x = bx;
      while (x < bx + blk - 4) {
        const w = U(r, 5.5, 9.5), d = U(r, 7, 10), fl = r() < 0.18 ? 3 : 1 + Math.floor(r() * 2), h = fl * 3.4 + 0.3;
        const x0 = x, x1 = Math.min(bx + blk, x + w), z0 = flip ? z - d : z, z1 = flip ? z : z + d;
        x = x1 + (r() < 0.25 ? U(r, 0.5, 2) : 0);
        if (o.keep.some(([kx0, kz0, kx1, kz1]) => x1 > kx0 && x0 < kx1 && z1 > kz0 && z0 < kz1)) continue;
        if (o.blocks && o.blocks(x0, x1, 0, h + 2, z0, z1)) continue;
        const m = pick(r, mats);
        b.add(boxGeo(V(x0, 0, z0), V(x1, h, z1), 10.2), m);
        const tiled = r() < 0.22;
        if (tiled) { // gable roof along x
          const zc = (z0 + z1) / 2, rh = (z1 - z0) * 0.32, rm = pick(r, roofM);
          const f = new Frame(b, 0, 0, 0, 0);
          roofPlane(f, rm, x0 - 0.3, x1 + 0.3, z1 + 0.4, h - 0.2, zc, h + rh);
          roofPlane(f, rm, x1 + 0.3, x0 - 0.3, z0 - 0.4, h - 0.2, zc, h + rh);
          b.add(new THREE.BufferGeometry().setFromPoints([V(x0, h, z0), V(x0, h, z1), V(x0, h + rh, zc)]), par);
          b.add(new THREE.BufferGeometry().setFromPoints([V(x1, h, z1), V(x1, h, z0), V(x1, h + rh, zc)]), par);
        } else {
          b.add(boxGeo(V(x0, h - 0.01, z0), V(x1, h, z1)), top);
          const ph = 0.8, pt = 0.18;
          b.add(boxGeo(V(x0, h, z0), V(x1, h + ph, z0 + pt), 4), par);
          b.add(boxGeo(V(x0, h, z1 - pt), V(x1, h + ph, z1), 4), par);
          b.add(boxGeo(V(x0, h, z0), V(x0 + pt, h + ph, z1), 4), par);
          b.add(boxGeo(V(x1 - pt, h, z0), V(x1, h + ph, z1), 4), par);
          if (r() < (o.lamps ?? 1)) { // diyas along the parapet (front and sides)
            const y = h + ph + 0.03, zz = flip ? z0 + pt / 2 : z1 - pt / 2;
            strands.push({ pts: [V(x0 + 0.2, y, zz), V(x1 - 0.2, y, zz)], step: 0.42, cols: ["#ffb347", "#ffc561", "#ff9f3a"], gain: 5.0, size: 0.06, wire: false });
            if (r() < 0.6) strands.push({ pts: [V(x0 + 0.1, y, z0 + 0.3), V(x0 + 0.1, y, z1 - 0.3)], step: 0.5, cols: ["#ffb347", "#ffc561"], gain: 5.0, size: 0.06, wire: false });
            if (r() < 0.6) strands.push({ pts: [V(x1 - 0.1, y, z0 + 0.3), V(x1 - 0.1, y, z1 - 0.3)], step: 0.5, cols: ["#ffb347", "#ffc561"], gain: 5.0, size: 0.06, wire: false });
          }
        }
        // light curtains / strings on some facades (front face at z1 or z0)
        const fz = flip ? z0 - 0.08 : z1 + 0.08;
        if (!tiled && r() < 0.3) { // barsati: a small room on the roof terrace
          const bx0 = x0 + (x1 - x0) * U(r, 0.1, 0.4), bw = Math.min(3.2, (x1 - x0) * 0.45), bz0 = z0 + (z1 - z0) * 0.3;
          b.add(boxGeo(V(bx0, h, bz0), V(bx0 + bw, h + 2.6, bz0 + 2.8), 10.2), m);
          b.add(boxGeo(V(bx0 - 0.15, h + 2.6, bz0 - 0.15), V(bx0 + bw + 0.15, h + 2.75, bz0 + 2.95)), top);
        }
        if (r() < 0.3 * (o.lamps ?? 1)) {
          const cols = r() < 0.5 ? ["#ffd27a", "#ffe6a8"] : ["#ff4a3a", "#ffc52e", "#3fd36b", "#3f8cff", "#ff5fc4"];
          const n = Math.floor((x1 - x0) / 0.45);
          for (let i = 0; i < n; i++) {
            const xx = x0 + 0.25 + i * 0.45, L = U(r, 1.5, Math.min(5, h - 0.8));
            strands.push({ pts: [V(xx, h - 0.25, fz), V(xx, h - 0.25 - L, fz)], step: 0.22, cols, gain: 3.2, size: 0.035, wire: false, mode: r() < 0.3 ? 2 : 0 });
          }
        } else {
          strands.push({ pts: sag([x0 + 0.2, h - 0.3, fz], [x1 - 0.2, h - 0.3, fz], 0.35, 12), step: 0.25, cols: r() < 0.7 ? ["#ffd27a"] : ["#ff4a3a", "#ffc52e", "#3fd36b", "#3f8cff"], gain: 4.0, size: 0.045, wire: false });
        }
        for (let fl2 = 0; fl2 < fl; fl2++) if (r() < 0.5) { // diyas on a few window sills
          const y = fl2 * 3.4 + 1.0, xx = x0 + (x1 - x0) * U(r, 0.2, 0.8);
          strands.push({ pts: [V(xx - 0.4, y, fz), V(xx + 0.4, y, fz)], step: 0.27, cols: ["#ffb347"], gain: 5.0, size: 0.05, wire: false });
        }
        if (r() < 0.35) stars.push({ p: [x0 + (x1 - x0) * U(r, 0.25, 0.75), Math.min(h - 1.2, 3.4 * Math.max(1, fl - 1) + 1.0), fz + (flip ? -0.25 : 0.25)], col: pick(r, ["#ff7a1a", "#ff3f8e", "#9a4dff", "#2fd06a", "#ffc21e"]) });
      }
    };
    rowAt(bz, false);
    rowAt(bz + blk, true);
  }
  return { strands, stars };
};

// ---------------- Nagara temple (shikhara outlined in fairy lights) ----------------
/** a lit temple at (x, z), height ~s * 24 m; returns its outline strands (warm bulbs along the ribs) */
export const temple = (b: Batch, x: number, z: number, s = 1, yaw = 0) => {
  const f = new Frame(b, x, 0, z, yaw);
  const stone = lam("templeStone", () => ({ map: plasterTex("templeStone", "#e2c08e", 0.8), emissive: new THREE.Color("#ff8a3a").multiplyScalar(0.2), emissiveMap: templeGlowTex() }));
  const saffron = flatMat("#ff8a1a", "#ff8a1a", 0.6), gold = flatMat("#e8b33a", "#c08020", 0.3);
  const strands: StrandSpec[] = [];
  // platform + sanctum
  f.box(stone, -6 * s, 0, -6 * s, 6 * s, 1.4 * s, 6 * s, 4, false);
  f.geo(new THREE.CylinderGeometry(4.1 * s, 4.3 * s, 5.2 * s, 8, 1).rotateY(Math.PI / 8).translate(0, 4.0 * s, 0), stone);
  // shikhara: curvilinear octagonal tower (8 ribs read as ink creases), with bhumi bands
  const prof: number[][] = [];
  const H = 13 * s, base = 6.6 * s;
  const rad = (t: number) => 4.0 * s * (1 - 0.74 * Math.pow(t, 1.9));
  for (let i = 0; i <= 14; i++) { const t = i / 14; prof.push([rad(t), base + H * t]); }
  f.geo(lathe(prof, 8).rotateY(Math.PI / 8), stone);
  for (let i = 1; i < 6; i++) { // bands
    const t = i / 6, rr = rad(t);
    f.geo(new THREE.CylinderGeometry(rr * 1.06, rr * 1.06, 0.28 * s, 8).rotateY(Math.PI / 8), stone, 0, base + H * t, 0);
  }
  // amalaka + kalasha + flag
  f.geo(lathe([[0, 0], [1.25 * s, 0.1 * s], [1.6 * s, 0.4 * s], [1.25 * s, 0.75 * s], [0, 0.82 * s]], 16), stone, 0, base + H, 0);
  for (let k = 0; k < 4; k++) { // urushringas: smaller spires clinging to the main tower
    const a = (k / 4) * TAU + Math.PI / 4, rr = rad(0.32) * 0.92;
    const sub: number[][] = []; for (let i = 0; i <= 8; i++) { const t = i / 8; sub.push([1.5 * s * (1 - 0.75 * Math.pow(t, 1.9)), 6 * s * t]); }
    f.geo(lathe(sub, 8), stone, Math.cos(a) * rr, base, Math.sin(a) * rr);
    f.geo(lathe([[0, 0], [0.55 * s, 0.05 * s], [0.62 * s, 0.2 * s], [0.4 * s, 0.35 * s], [0, 0.4 * s]], 12), stone, Math.cos(a) * rr, base + 6 * s, Math.sin(a) * rr);
  }
  f.geo(lathe([[0, 0], [0.42 * s, 0.1 * s], [0.5 * s, 0.4 * s], [0.25 * s, 0.75 * s], [0.12 * s, 1.1 * s], [0.02 * s, 1.6 * s], [0, 1.6 * s]], 12), gold, 0, base + H + 0.8 * s, 0);
  f.geo(new THREE.CylinderGeometry(0.05 * s, 0.05 * s, 3.2 * s, 6).translate(0, 1.6 * s, 0), flatMat("#5a3a24"), 0.35 * s, base + H + 0.8 * s, 0);
  const flag = new THREE.BufferGeometry().setFromPoints([V(0, 0, 0), V(2.2 * s, -0.55 * s, 0), V(0, -1.1 * s, 0), V(0, 0, 0), V(0, -1.1 * s, 0), V(2.2 * s, -0.55 * s, 0)]);
  flag.computeVertexNormals();
  f.geo(flag, saffron, 0.4 * s, base + H + 3.9 * s, 0);
  // mandapa in front (+z local): pyramidal roof on a hall
  f.box(stone, -3.4 * s, 1.4 * s, 4.2 * s, 3.4 * s, 4.6 * s, 9.5 * s, 4);
  f.geo(new THREE.ConeGeometry(4.6 * s, 4.2 * s, 4, 1).rotateY(Math.PI / 4).translate(0, 2.1 * s, 0), stone, 0, 4.6 * s, 6.85 * s, 0, 1, 1, 1.12);
  f.geo(lathe([[0, 0], [0.7 * s, 0.1 * s], [0.85 * s, 0.35 * s], [0.6 * s, 0.6 * s], [0, 0.65 * s]], 12), gold, 0, 8.8 * s, 6.85 * s);
  // fairy lights along the 8 ribs and around the bands
  const ribs = 8;
  for (let k = 0; k < ribs; k++) {
    const a = (k / ribs) * TAU, pts: THREE.Vector3[] = [];
    for (const [rr, yy] of prof) pts.push(V(Math.cos(a) * (rr + 0.06), yy, Math.sin(a) * (rr + 0.06)).applyMatrix4(f.m));
    strands.push({ pts, step: 0.35 * s, cols: ["#ffcf6a", "#ffe08a"], gain: 4.0, size: 0.07 * s, wire: false });
  }
  for (const [yy, rr] of [[1.45 * s, 6.1 * s], [6.6 * s, 4.15 * s]] as const) {
    const pts: THREE.Vector3[] = [];
    for (let i = 0; i <= 32; i++) { const a = (i / 32) * TAU; pts.push(V(Math.cos(a) * rr, yy, Math.sin(a) * rr).applyMatrix4(f.m)); }
    strands.push({ pts, step: 0.4 * s, cols: ["#ffcf6a", "#ff9a3a"], gain: 4.0, size: 0.07 * s, wire: false });
  }
  // mandapa pyramid edges
  for (const [cx, cz] of [[-1, -1], [1, -1], [1, 1], [-1, 1]]) {
    const p0 = V(cx * 3.25 * s, 4.65 * s, 6.85 * s + cz * 3.64 * s).applyMatrix4(f.m), p1 = V(0, 8.8 * s, 6.85 * s).applyMatrix4(f.m);
    strands.push({ pts: [p0, p1], step: 0.35 * s, cols: ["#ffcf6a"], gain: 3.8, size: 0.06 * s, wire: false });
  }
  return { strands, top: f.w(0, base + H + 2.4 * s, 0) };
};
const templeGlowTex = () => ctex("templeGlow", 64, 256, (g) => {
  const gr = g.createLinearGradient(0, 256, 0, 0);
  gr.addColorStop(0, "#ffffff"); gr.addColorStop(0.35, "#b0b0b0"); gr.addColorStop(1, "#303030");
  g.fillStyle = gr; g.fillRect(0, 0, 64, 256);
});
