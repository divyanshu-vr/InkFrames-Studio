// Architecture kit for the street sets: local facade frames, plaster walls with REAL openings (holes + reveals +
// recessed panels, so the ink pass outlines every door and window), carved wooden columns and brackets, turned
// balusters and railings, tile roofs with fascia, steps, and the painted surfaces they need (plaster, stone slabs,
// basalt, teak, carved doors, louvred shutters, jali, corrugated tin, lit interiors), plus rope / sag curve helpers.
// (Tughlaq fork: the Diwali night town and the fairy-lit temple were removed with lanterns.ts; see src/videos/diwali.)
import * as THREE from "three";
import { Batch, lam, boxGeo, V } from "../build";
import type { Ray } from "../build";
import { ctex, rng, roofHD } from "../paint";
import type { V3 } from "./types";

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

// ---------------- ropes and sagging spans (moved here from the Diwali lanterns.ts) ----------------
/** points of a rope hanging from a to b with sag s (m at the middle), n segments */
export const sag = (a: V3, b: V3, s: number, n = 16): THREE.Vector3[] => {
  const out: THREE.Vector3[] = [];
  for (let i = 0; i <= n; i++) {
    const t = i / n;
    out.push(new THREE.Vector3(a[0] + (b[0] - a[0]) * t, a[1] + (b[1] - a[1]) * t - s * 4 * t * (1 - t), a[2] + (b[2] - a[2]) * t));
  }
  return out;
};
/** a tube along points (rope, cord, wire), uv u in 0.25 m repeats */
export const ropeGeo = (pts: THREE.Vector3[], r = 0.035) => {
  const curve = new THREE.CatmullRomCurve3(pts);
  const L = curve.getLength(), n = Math.max(8, Math.round(L / 0.05));
  const g = new THREE.TubeGeometry(curve, n, r, 8, false);
  const uv = g.attributes.uv as THREE.BufferAttribute;
  for (let i = 0; i < uv.count; i++) uv.setXY(i, (uv.getX(i) * L) / 0.25, uv.getY(i));
  return g;
};
