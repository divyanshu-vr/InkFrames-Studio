// Indian architecture + landscape kit for the palace (Bali's yajna courtyard) and gwalior (Man Mandir) sets
// (palace agent). Painted Canvas2D textures in the template's style (flat colour fields, thin light joints, relief
// painted as a light upper lip + a darker under-shadow, no photographic grain) and merged geometry builders:
// carved pillars, domed chhatris, cusped-arch cut-out panels, kangura merlons, jharokha balconies, waving pennants,
// village huts, hills, river ribbons and a local cloud layer. Every world material goes through lam() (two-tone).
import * as THREE from "three";
import { Batch, boxGeo, quad, V, lam } from "../build";
import type { Ray } from "../build";
import { ctex, rng, jit, stoneHD } from "../paint";
import { NOINK } from "../ink";
import { waterMaterial } from "../water";
import type { V3 } from "./types";

export type R = () => number;
export const U = (r: R, a: number, b: number) => a + (b - a) * r();
export const pick = <T,>(r: R, a: T[]) => a[Math.floor(r() * a.length) % a.length];
const TAU = Math.PI * 2;
export const clamp01 = (x: number) => Math.max(0, Math.min(1, x));
export const sstep = (a: number, b: number, x: number) => { const u = clamp01((x - a) / (b - a)); return u * u * (3 - 2 * u); };

/** world matrix: translate (x, y, z), yaw about +y, scale */
export const mtx = (x: number, y: number, z: number, yaw = 0, sx = 1, sy = sx, sz = sx) =>
  new THREE.Matrix4().compose(V(x, y, z), new THREE.Quaternion().setFromAxisAngle(V(0, 1, 0), yaw), V(sx, sy, sz));

/** sight-line test (same maths as build.ts inTheWay): does any camera ray of this set pass through the box? */
export const makeSight = (rays: Ray[]) => (x0: number, x1: number, y0: number, y1: number, z0: number, z1: number, coreOnly = false) => {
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

// ======================================================================================================
// painted textures
// ======================================================================================================
type G = CanvasRenderingContext2D;
const rgba = (hex: string, a: number) => {
  const n = parseInt(hex.slice(1), 16);
  return `rgba(${(n >> 16) & 255},${(n >> 8) & 255},${n & 255},${a})`;
};
const shadeHex = (hex: string, k: number) => {
  const c = new THREE.Color(hex);
  c.r = Math.min(1, c.r * k); c.g = Math.min(1, c.g * k); c.b = Math.min(1, c.b * k);
  return "#" + c.getHexString();
};
/** soft elliptical blotch */
const blotch = (g: G, x: number, y: number, rad: number, sx: number, rgb: string, a: number) => {
  g.save(); g.translate(x, y); g.scale(sx, 1);
  const gr = g.createRadialGradient(0, 0, 0, 0, 0, rad);
  gr.addColorStop(0, `rgba(${rgb},${a})`); gr.addColorStop(1, `rgba(${rgb},0)`);
  g.fillStyle = gr; g.fillRect(-rad, -rad, rad * 2, rad * 2);
  g.restore();
};
const rr = (g: G, x: number, y: number, w: number, h: number, k: number) => {
  k = Math.max(0, Math.min(k, w / 2, h / 2));
  g.beginPath(); g.moveTo(x + k, y);
  g.arcTo(x + w, y, x + w, y + h, k); g.arcTo(x + w, y + h, x, y + h, k);
  g.arcTo(x, y + h, x, y, k); g.arcTo(x, y, x + w, y, k); g.closePath();
};

/** sandstone ashlar (paint.ts stoneHD: 1024 px, 0.25-tile courses); use boxGeo tile 4 -> 0.5 m courses */
export const RED_SANDSTONE = ["#d99a78", "#d0906e", "#e0a582", "#cb8a68", "#d59674"];
export const BUFF_SANDSTONE = ["#e8c9a0", "#dfbf95", "#eed2ab", "#d9b68b", "#e4c59b"];
export const ashlar = (key: string, cols = RED_SANDSTONE, mortar = "#b07a5e") => stoneHD("pal_" + key, cols, mortar);

/** plain dressed stone (one colour field, faint tooling, a few blotches): trims, cornices, plinths */
export const plainStone = (key: string, base: string, S = 512) => ctex("pst_" + key, S, S, (g, r) => {
  g.fillStyle = base; g.fillRect(0, 0, S, S);
  for (let i = 0; i < 10; i++) blotch(g, U(r, 0, S), U(r, 0, S), U(r, 40, 140), 1.5, r() < 0.7 ? "110,70,40" : "255,245,225", U(r, 0.05, 0.1));
  for (let i = 0; i < 90; i++) {
    g.fillStyle = r() < 0.6 ? "rgba(100,70,50,0.25)" : "rgba(255,250,235,0.3)";
    g.beginPath(); g.arc(U(r, 0, S), U(r, 0, S), U(r, 0.8, 2), 0, TAU); g.fill();
  }
});

/** large floor flagstones: 2048 px = 8 m (256 texels/m), staggered slabs 1.0-1.6 x 0.8 m, thin soft joints */
export const flagstones = (key = "court", cols = ["#ecd3ab", "#e3c79d", "#f0dab5", "#dcc095", "#e8cfa5"], joint = "#b8956c") =>
  ctex("pfl_" + key, 2048, 2048, (g, r) => {
    const S = 2048, RH = 205, J = 4;
    g.fillStyle = joint; g.fillRect(0, 0, S, S);
    for (let row = 0; row * RH < S; row++) {
      const y = row * RH, ws: number[] = [];
      let sum = 0;
      while (sum < S) { const w = U(r, 250, 420); ws.push(w); sum += w; }
      const k = S / sum;
      let x = U(r, 0, 200);
      for (const w0 of ws) {
        const w = w0 * k, col = jit(r, pick(r, cols), 0.05, 4, 0.12), dl = U(r, -1, 1);
        const crack = r() < 0.12 ? Array.from({ length: 4 }, () => [r(), r()]) : null;
        for (const ox of [0, -S]) {
          const X = ((x % S) + S) % S + ox + J / 2, Y = y + J / 2, BW = w - J, BH = Math.min(RH, S - y) - J;
          if (X > S || X + BW < 0) continue;
          rr(g, X, Y, BW, BH, 4); g.fillStyle = col; g.fill();
          g.fillStyle = dl > 0 ? `rgba(255,250,240,${0.06 * dl})` : `rgba(90,60,40,${-0.05 * dl})`; g.fill();
          g.fillStyle = "rgba(255,250,240,0.16)"; g.fillRect(X + 3, Y, BW - 6, 3);
          g.fillStyle = "rgba(90,60,40,0.10)"; g.fillRect(X + 3, Y + BH - 4, BW - 6, 4);
          if (crack) {
            g.strokeStyle = "rgba(120,90,60,0.4)"; g.lineWidth = 1.5; g.beginPath();
            crack.forEach(([u, v], i) => { const px = X + 12 + u * (BW - 24), py = Y + 12 + v * (BH - 24); if (i) g.lineTo(px, py); else g.moveTo(px, py); });
            g.stroke();
          }
        }
        x += w;
      }
    }
    for (let i = 0; i < 30; i++) blotch(g, U(r, 0, S), U(r, 0, S), U(r, 80, 260), 1.3, r() < 0.7 ? "120,85,50" : "255,248,230", U(r, 0.04, 0.09));
    for (let i = 0; i < 260; i++) {
      g.fillStyle = r() < 0.6 ? "rgba(110,80,55,0.28)" : "rgba(255,250,235,0.35)";
      g.beginPath(); g.arc(U(r, 0, S), U(r, 0, S), U(r, 1, 2.4), 0, TAU); g.fill();
    }
  });

/** fired brick (havan kund): 1024 px = 2 m, bricks 0.24 x 0.075 m, light mortar, soot toward the top (v = 1) */
export const brickTex = () => ctex("pal_brick", 1024, 1024, (g, r) => {
  const S = 1024, BH = 40, BW = 123, J = 5;
  g.fillStyle = "#e9cfaa"; g.fillRect(0, 0, S, S);
  for (let row = 0; row * BH < S; row++) {
    const off = (row % 2) * BW / 2;
    for (let i = -1; i < S / BW + 1; i++) {
      const x = i * BW + off;
      g.fillStyle = jit(r, pick(r, ["#c8643c", "#bf5a36", "#d06e44", "#b9563a", "#c96a40"]), 0.08, 4, 0.1);
      rr(g, x + J / 2, row * BH + J / 2, BW - J, BH - J, 3); g.fill();
      g.fillStyle = "rgba(255,230,200,0.14)"; g.fillRect(x + J, row * BH + J / 2, BW - 2 * J, 3);
    }
  }
  const gr = g.createLinearGradient(0, 0, 0, S * 0.35);
  gr.addColorStop(0, "rgba(60,30,30,0.45)"); gr.addColorStop(1, "rgba(60,30,30,0)");
  g.fillStyle = gr; g.fillRect(0, 0, S, S * 0.35);
});

/** painted gold (finials, throne, kalash): matcap-like bands, bright band at v ~ .35, warm darks */
export const goldTex = () => ctex("pal_gold", 256, 256, (g) => {
  const gr = g.createLinearGradient(0, 0, 0, 256);
  gr.addColorStop(0, "#c98a2a"); gr.addColorStop(0.22, "#f2c25a"); gr.addColorStop(0.36, "#fff0b8");
  gr.addColorStop(0.5, "#f0bc52"); gr.addColorStop(0.78, "#b97a24"); gr.addColorStop(1, "#d8a040");
  g.fillStyle = gr; g.fillRect(0, 0, 256, 256);
  for (let x = 0; x < 256; x += 32) { g.fillStyle = "rgba(120,70,10,0.18)"; g.fillRect(x, 0, 3, 256); g.fillStyle = "rgba(255,245,200,0.18)"; g.fillRect(x + 3, 0, 3, 256); }
});

/** woven cloth with a gold border band at the bottom (v = 0) and a small repeated boota motif */
export const clothTex = (col: string, trim = "#e9b44c") => ctex("pal_cloth" + col + trim, 512, 512, (g) => {
  g.fillStyle = col; g.fillRect(0, 0, 512, 512);
  const dk = shadeHex(col, 0.78), lt = shadeHex(col, 1.18);
  for (let y = 40; y < 420; y += 64) for (let x = (y / 64) % 2 ? 32 : 0; x < 512; x += 64) {
    g.fillStyle = lt; g.beginPath(); g.ellipse(x + 16, y, 7, 11, 0.4, 0, TAU); g.fill();
    g.fillStyle = trim; g.beginPath(); g.arc(x + 16, y + 2, 3, 0, TAU); g.fill();
  }
  g.fillStyle = trim; g.fillRect(0, 432, 512, 56);
  g.fillStyle = dk; for (let x = 0; x < 512; x += 32) { g.beginPath(); g.moveTo(x, 488); g.lineTo(x + 16, 470); g.lineTo(x + 32, 488); g.fill(); }
  g.fillStyle = "rgba(90,40,10,0.35)"; g.fillRect(0, 430, 512, 3); g.fillRect(0, 486, 512, 3);
  g.fillStyle = dk; g.fillRect(0, 488, 512, 24);
});

/** marigold garland skin (tube uv: u along, v around): packed orange / yellow flower heads */
export const marigoldTex = () => ctex("pal_marigold", 256, 64, (g, r) => {
  g.fillStyle = "#e8781a"; g.fillRect(0, 0, 256, 64);
  for (let i = 0; i < 70; i++) {
    const x = U(r, 0, 256), y = U(r, 0, 64), rad = U(r, 6, 11);
    for (const ox of [-256, 0, 256]) {
      g.fillStyle = r() < 0.65 ? "#ffa81e" : "#ffc93a"; g.beginPath(); g.arc(x + ox, y, rad, 0, TAU); g.fill();
      g.fillStyle = "rgba(170,70,10,0.45)"; g.beginPath(); g.arc(x + ox + 1, y + 2, rad * 0.35, 0, TAU); g.fill();
    }
  }
});

/** pennant / flag cloth: saturated colour, darker hem, painted fold shading (u along the fly) */
export const flagClothTex = (col: string) => ctex("pal_flag" + col, 256, 128, (g) => {
  g.fillStyle = col; g.fillRect(0, 0, 256, 128);
  for (let x = 0; x < 256; x++) {
    const s = Math.sin((x / 256) * TAU * 2.5);
    g.fillStyle = s > 0 ? `rgba(255,240,220,${0.12 * s})` : `rgba(70,20,10,${-0.14 * s})`; g.fillRect(x, 0, 1, 128);
  }
  g.fillStyle = shadeHex(col, 0.72); g.fillRect(0, 0, 18, 128);
  g.fillStyle = "rgba(255,240,200,0.5)"; g.fillRect(18, 0, 4, 128);
});

/** relief frieze strip, 1024 x 256 (tile 4 m along u, 1 m tall): carved motifs as light lips + dark undersides */
export type FriezeKind = "petal" | "arch" | "rosette" | "dentil" | "lotus" | "diamond";
export const friezeTex = (kind: FriezeKind, bg: string) => ctex("pfz_" + kind + bg, 1024, 256, (g, r) => {
  const W = 1024, H = 256, lt = shadeHex(bg, 1.14), dk = shadeHex(bg, 0.72), line = shadeHex(bg, 0.55);
  g.fillStyle = bg; g.fillRect(0, 0, W, H);
  // moulding lips top and bottom
  g.fillStyle = lt; g.fillRect(0, 0, W, 16); g.fillStyle = dk; g.fillRect(0, 16, W, 8);
  g.fillStyle = lt; g.fillRect(0, H - 26, W, 10); g.fillStyle = dk; g.fillRect(0, H - 16, W, 16);
  g.lineJoin = "round"; g.lineCap = "round";
  const n = kind === "dentil" ? 32 : kind === "petal" || kind === "lotus" ? 16 : kind === "diamond" ? 12 : 8;
  const cw = W / n;
  for (let i = 0; i < n; i++) {
    const cx = (i + 0.5) * cw, cy = H / 2 + 4;
    g.beginPath();
    if (kind === "dentil") { g.rect(cx - cw * 0.32, 40, cw * 0.64, H - 90); }
    else if (kind === "petal" || kind === "lotus") {
      const top = kind === "lotus" ? 48 : 60;
      g.moveTo(cx - cw * 0.45, H - 30); g.quadraticCurveTo(cx - cw * 0.5, cy - 20, cx, top); g.quadraticCurveTo(cx + cw * 0.5, cy - 20, cx + cw * 0.45, H - 30); g.closePath();
    } else if (kind === "arch") {
      const x0 = cx - cw * 0.36, x1 = cx + cw * 0.36, ys = 120;
      g.moveTo(x0, H - 32); g.lineTo(x0, ys);
      for (let k = 0; k <= 5; k++) { const a = Math.PI + (k / 5) * Math.PI; g.lineTo(cx + Math.cos(a) * (x1 - x0) / 2 * (k % 2 ? 0.86 : 1), ys + Math.sin(a) * 70 * (k % 2 ? 0.86 : 1)); }
      g.lineTo(x1, H - 32); g.closePath();
    } else if (kind === "rosette") {
      for (let k = 0; k < 16; k++) { const a = (k / 16) * TAU, rr2 = k % 2 ? 40 : 70; g.lineTo(cx + Math.cos(a) * rr2, cy + Math.sin(a) * rr2); }
      g.closePath();
    } else { // diamond chain
      g.moveTo(cx, 40); g.lineTo(cx + cw * 0.46, cy); g.lineTo(cx, H - 36); g.lineTo(cx - cw * 0.46, cy); g.closePath();
    }
    g.fillStyle = kind === "arch" ? dk : lt; g.fill();
    g.save(); g.translate(3, 4); g.strokeStyle = rgba(line, 0.75); g.lineWidth = 3; g.stroke(); g.restore();
    g.save(); g.translate(-2, -2); g.strokeStyle = rgba("#fff6e6", 0.45); g.lineWidth = 2.5; g.stroke(); g.restore();
    if (kind === "rosette") { g.fillStyle = dk; g.beginPath(); g.arc(cx, cy, 16, 0, TAU); g.fill(); }
    if (kind === "lotus") { g.strokeStyle = rgba(line, 0.5); g.lineWidth = 2; g.beginPath(); g.moveTo(cx, 70); g.lineTo(cx, H - 40); g.stroke(); }
  }
  for (let i = 0; i < 40; i++) { g.fillStyle = r() < 0.6 ? "rgba(100,70,50,0.22)" : "rgba(255,250,235,0.3)"; g.beginPath(); g.arc(U(r, 0, W), U(r, 0, H), U(r, 1, 2), 0, TAU); g.fill(); }
});

/** cusped (multifoil) arch outline in a w x h box, opening from y = h (bottom) up to the crown at y = top */
const archPath = (g: G, cx: number, w: number, spring: number, top: number, bottom: number, lobes = 7, pointed = true) => {
  const R = w / 2, rise = spring - top;
  g.moveTo(cx - R, bottom); g.lineTo(cx - R, spring);
  const N = 120;
  for (let i = 0; i <= N; i++) {
    const s = i / N, a = Math.PI * (1 - s); // left (pi) -> right (0)
    let x = cx + Math.cos(a) * R, y = spring - Math.sin(a) * rise;
    if (pointed) { const k = Math.abs(Math.cos(a)); y -= (1 - k) * rise * 0.12; }
    const lobe = Math.abs(Math.sin(s * lobes * Math.PI)) ** 0.6; // scallops: cusps where the lobe term hits 0
    x += Math.cos(a) * -R * 0.1 * lobe * 0; // keep the jamb line
    const d = (1 - lobe) * Math.min(R, rise) * 0.14;
    // push the outline inward (toward the arch centre) at the cusps
    const dx = cx - x, dy = spring - y, l = Math.hypot(dx, dy) || 1;
    g.lineTo(x + (dx / l) * d, y + (dy / l) * d);
  }
  g.lineTo(cx + R, bottom); g.closePath();
};

/** wall panel with a cusped-arch opening (transparent) + carved trim, for arcades and gate niches.
 *  w x h metres at `px` px/m; the opening is `ow` wide, springs at `spring` m, crown at `crown` m (from the bottom) */
export const archPanelTex = (key: string, w: number, h: number, ow: number, spring: number, crown: number, wall: string, trim: string, px = 96) => {
  const W = Math.round(w * px), H = Math.round(h * px), m = (v: number) => v * px;
  return ctex("pap_" + key, W, H, (g, r) => {
    g.fillStyle = wall; g.fillRect(0, 0, W, H);
    for (let i = 0; i < 8; i++) blotch(g, U(r, 0, W), U(r, 0, H), U(r, 30, 90), 1.4, r() < 0.7 ? "110,70,40" : "255,245,225", U(r, 0.05, 0.09));
    const cx = W / 2, spr = H - m(spring), top = H - m(crown);
    // carved frame band around the opening
    g.save(); g.beginPath(); archPath(g, cx, m(ow) + m(0.36), spr, top - m(0.18), H); g.fillStyle = trim; g.fill(); g.restore();
    g.save(); g.beginPath(); archPath(g, cx, m(ow) + m(0.36), spr, top - m(0.18), H); g.strokeStyle = "rgba(70,40,30,0.55)"; g.lineWidth = 2.5; g.stroke(); g.restore();
    g.save(); g.beginPath(); archPath(g, cx, m(ow) + m(0.16), spr, top - m(0.08), H); g.strokeStyle = shadeHex(trim, 0.7); g.lineWidth = 3; g.stroke(); g.restore();
    // spandrel rosettes
    for (const sx of [-1, 1]) {
      const x = cx + sx * (m(ow) / 2 + m(0.32)), y = top + m(0.05);
      if (x < m(0.2) || x > W - m(0.2)) continue;
      g.fillStyle = shadeHex(trim, 1.05); g.beginPath(); g.arc(x, y, m(0.13), 0, TAU); g.fill();
      g.strokeStyle = "rgba(70,40,30,0.5)"; g.lineWidth = 2; g.stroke();
      g.fillStyle = shadeHex(trim, 0.75); g.beginPath(); g.arc(x, y, m(0.05), 0, TAU); g.fill();
    }
    // the opening itself (alpha 0) + a darker reveal just inside its edge
    g.save(); g.beginPath(); archPath(g, cx, m(ow), spr, top, H); g.clip();
    g.clearRect(0, 0, W, H);
    g.restore();
    g.save(); g.beginPath(); archPath(g, cx, m(ow), spr, top, H); g.strokeStyle = shadeHex(wall, 0.62); g.lineWidth = 6; g.stroke(); g.restore();
  });
};

/** recessed window / niche painting (no alpha): violet-shadowed recess, cusped arch, jali lattice, light frame */
export const nicheTex = (key: string, wall: string, trim: string, jali = true) => ctex("pni_" + key, 256, 384, (g) => {
  const W = 256, H = 384;
  g.fillStyle = wall; g.fillRect(0, 0, W, H);
  g.beginPath(); archPath(g, W / 2, 196, 150, 56, H - 24, 7); g.fillStyle = trim; g.fill();
  g.beginPath(); archPath(g, W / 2, 160, 160, 74, H - 34, 7); g.fillStyle = "#6a5468"; g.fill();
  g.save(); g.clip();
  const gr = g.createLinearGradient(0, 74, 0, H); gr.addColorStop(0, "#4e3e56"); gr.addColorStop(1, "#77607a");
  g.fillStyle = gr; g.fillRect(0, 0, W, H);
  if (jali) {
    g.strokeStyle = "rgba(240,215,185,0.55)"; g.lineWidth = 5;
    for (let k = -6; k < 12; k++) { g.beginPath(); g.moveTo(k * 32, H); g.lineTo(k * 32 + 260, H - 260); g.stroke(); g.beginPath(); g.moveTo(k * 32, H - 260); g.lineTo(k * 32 + 260, H); g.stroke(); }
  }
  g.restore();
  g.beginPath(); archPath(g, W / 2, 160, 160, 74, H - 34, 7); g.strokeStyle = "rgba(60,35,30,0.6)"; g.lineWidth = 3; g.stroke();
  g.fillStyle = shadeHex(trim, 0.8); g.fillRect(36, H - 34, W - 72, 14);
});

/** onion-dome skin: vertical ribs + a lotus-petal band at the base (lathe uv: u around, v up the profile) */
export const domeTex = (base: string) => ctex("pal_dome" + base, 512, 256, (g) => {
  g.fillStyle = base; g.fillRect(0, 0, 512, 256);
  const dk = shadeHex(base, 0.8), lt = shadeHex(base, 1.12);
  for (let x = 0; x < 512; x += 32) { g.fillStyle = dk; g.fillRect(x, 0, 3, 230); g.fillStyle = lt; g.fillRect(x + 3, 0, 3, 230); }
  // lotus band at the bottom (v = 0 = canvas bottom)
  for (let x = 0; x < 512; x += 32) {
    g.fillStyle = lt; g.beginPath(); g.moveTo(x, 256); g.quadraticCurveTo(x + 2, 214, x + 16, 200); g.quadraticCurveTo(x + 30, 214, x + 32, 256); g.fill();
    g.strokeStyle = rgba(dk, 0.9); g.lineWidth = 2.5; g.stroke();
  }
});

/** patchwork fields for the far plain: 2048 px over `size` m; greens, ochre, mustard, dark hedge lines, tree dots */
export const fieldsTex = (key: string, pal = ["#8fb85a", "#a7c46a", "#c9b45c", "#7fa94e", "#b8c070", "#d6b86a", "#9cbc62"]) =>
  ctex("pfd_" + key, 2048, 2048, (g, r) => {
    const S = 2048;
    g.fillStyle = "#9bb860"; g.fillRect(0, 0, S, S);
    // irregular quads in a jittered grid
    const N = 9, cell = S / N, pts: [number, number][][] = [];
    for (let j = 0; j <= N; j++) { pts.push([]); for (let i = 0; i <= N; i++) pts[j].push([i * cell + (i % N ? U(r, -50, 50) : 0), j * cell + (j % N ? U(r, -50, 50) : 0)]); }
    for (let j = 0; j < N; j++) for (let i = 0; i < N; i++) {
      const a = pts[j][i], b = pts[j][i + 1], c = pts[j + 1][i + 1], d = pts[j + 1][i];
      g.beginPath(); g.moveTo(...a); g.lineTo(...b); g.lineTo(...c); g.lineTo(...d); g.closePath();
      const col = jit(r, pick(r, pal), 0.06, 6, 0.12); g.fillStyle = col; g.fill();
      // furrow stripes
      g.save(); g.clip();
      const ang = r() * Math.PI, dk = r() < 0.5;
      g.translate((a[0] + c[0]) / 2, (a[1] + c[1]) / 2); g.rotate(ang);
      for (let k = -cell; k < cell; k += 14) { g.fillStyle = dk ? "rgba(80,90,30,0.12)" : "rgba(255,250,210,0.12)"; g.fillRect(-cell, k, cell * 2, 5); }
      g.restore();
      g.strokeStyle = "rgba(70,90,40,0.55)"; g.lineWidth = 5; g.stroke();
    }
    // tree clumps along the field edges
    for (let i = 0; i < 260; i++) {
      const j = Math.floor(r() * N), k = Math.floor(r() * N), a = pts[j][k], b = pts[j][k + 1], t2 = r();
      const x = a[0] + (b[0] - a[0]) * t2, y = a[1] + (b[1] - a[1]) * t2, rad = U(r, 7, 14);
      g.fillStyle = "rgba(50,80,40,0.35)"; g.beginPath(); g.ellipse(x + 4, y + 5, rad, rad * 0.8, 0, 0, TAU); g.fill();
      g.fillStyle = pick(r, ["#5f8f3e", "#6c9a45", "#557f38"]); g.beginPath(); g.arc(x, y, rad, 0, TAU); g.fill();
    }
  });

/** cliff / earth bank: two flat tones (lit ochre, cool violet strata) with a few cracks */
export const rockTex = (key: string, base = "#d0a676") => ctex("prk_" + key, 1024, 1024, (g, r) => {
  const S = 1024;
  g.fillStyle = base; g.fillRect(0, 0, S, S);
  for (let y = 0; y < S; y += U(r, 60, 140)) { g.fillStyle = r() < 0.5 ? "rgba(120,80,60,0.16)" : "rgba(255,240,210,0.14)"; g.fillRect(0, y, S, U(r, 20, 50)); }
  for (let i = 0; i < 24; i++) blotch(g, U(r, 0, S), U(r, 0, S), U(r, 60, 200), 1.6, r() < 0.6 ? "100,60,45" : "255,240,210", U(r, 0.06, 0.12));
  g.strokeStyle = "rgba(90,55,45,0.45)"; g.lineWidth = 3;
  for (let i = 0; i < 26; i++) { let x = U(r, 0, S), y = U(r, 0, S); g.beginPath(); g.moveTo(x, y); for (let k = 0; k < 4; k++) { x += U(r, -40, 40); y += U(r, 20, 70); g.lineTo(x, y); } g.stroke(); }
});

/** thatch / mud wall / clay tiles for village huts */
export const thatchTex = () => ctex("pal_thatch", 256, 256, (g, r) => {
  g.fillStyle = "#d9b062"; g.fillRect(0, 0, 256, 256);
  g.lineCap = "round";
  for (let i = 0; i < 500; i++) {
    const x = U(r, 0, 256), y = U(r, 0, 256), l = U(r, 14, 34);
    g.strokeStyle = r() < 0.5 ? "rgba(140,95,40,0.4)" : "rgba(255,235,170,0.4)"; g.lineWidth = 2;
    g.beginPath(); g.moveTo(x, y); g.lineTo(x + U(r, -3, 3), y + l); g.stroke();
  }
  for (let y = 40; y < 256; y += 64) { g.fillStyle = "rgba(120,80,30,0.35)"; g.fillRect(0, y, 256, 4); }
});
export const mudTex = (base = "#e6cfa6") => ctex("pal_mud" + base, 256, 256, (g, r) => {
  g.fillStyle = base; g.fillRect(0, 0, 256, 256);
  for (let i = 0; i < 12; i++) blotch(g, U(r, 0, 256), U(r, 0, 256), U(r, 20, 60), 1.4, r() < 0.6 ? "130,90,60" : "255,250,235", U(r, 0.06, 0.12));
  g.fillStyle = "#c86a3c"; g.fillRect(0, 230, 256, 26); // painted red plinth band (village homes)
  g.fillStyle = "rgba(255,255,255,0.8)"; for (let x = 8; x < 256; x += 24) { g.beginPath(); g.arc(x, 222, 3, 0, TAU); g.fill(); }
});

// ======================================================================================================
// geometry pieces (all added to a Batch; materials through lam())
// ======================================================================================================
const geoCache = new Map<string, THREE.BufferGeometry>();
const cached = (k: string, mk: () => THREE.BufferGeometry) => { let g = geoCache.get(k); if (!g) { g = mk(); geoCache.set(k, g); } return g; };
export const UBOX = new THREE.BoxGeometry(1, 1, 1);

/** axis box [x0,x1]x[y0,y1]x[z0,z1] in local space of m (optional) with uv tiling (0 = one image per face) */
export const box = (b: Batch, mat: THREE.Material, x0: number, x1: number, y0: number, y1: number, z0: number, z1: number, tile = 0, m?: THREE.Matrix4) =>
  b.add(boxGeo(V(Math.min(x0, x1), Math.min(y0, y1), Math.min(z0, z1)), V(Math.max(x0, x1), Math.max(y0, y1), Math.max(z0, z1)), tile), mat, m);

/** onion dome lathe of radius 1 (base ring at y 0, tip at y ~1.32) */
export const onionGeo = () => cached("onion", () => {
  const P = [[0.0, 1.32], [0.1, 1.3], [0.28, 1.22], [0.5, 1.08], [0.72, 0.9], [0.9, 0.68], [1.0, 0.46], [1.0, 0.28], [0.94, 0.14], [0.86, 0.04], [0.84, 0.0]]
    .reverse().map(([x, y]) => new THREE.Vector2(x, y));
  return new THREE.LatheGeometry(P, 24);
});
/** hemispherical dome (squashed sphere cap) radius 1, height ~0.9 */
export const capGeo = () => cached("cap", () => {
  const P: THREE.Vector2[] = [];
  for (let i = 0; i <= 10; i++) { const a = (i / 10) * Math.PI / 2; P.push(new THREE.Vector2(Math.cos(a), Math.sin(a) * 0.9)); }
  return new THREE.LatheGeometry(P, 24);
});
const cyl = (rt: number, rb: number, h: number, seg = 12) => cached(`cyl${rt}_${rb}_${h}_${seg}`, () => new THREE.CylinderGeometry(rt, rb, h, seg).translate(0, h / 2, 0));
const sph = (seg = 12) => cached("sph" + seg, () => new THREE.SphereGeometry(1, seg, Math.max(6, seg / 2)));

/** gold finial (kalash stack) of height h at (x, y, z) */
export const finial = (b: Batch, gold: THREE.Material, x: number, y: number, z: number, h: number) => {
  const s = h / 1.0;
  b.add(cyl(0.06, 0.1, 0.12), gold, mtx(x, y, z, 0, s));
  b.add(sph(12), gold, mtx(x, y + 0.24 * s, z, 0, 0.17 * s, 0.15 * s, 0.17 * s));
  b.add(sph(12), gold, mtx(x, y + 0.48 * s, z, 0, 0.12 * s, 0.1 * s, 0.12 * s));
  b.add(cyl(0.0, 0.05, 0.4), gold, mtx(x, y + 0.58 * s, z, 0, s));
};

export type Mats = { stone: THREE.Material; trim: THREE.Material; dome: THREE.Material; gold: THREE.Material; dark?: THREE.Material };

/** carved pillar from y0 to y0 + h: square base, octagonal shaft with rings, pot (kalasha) bulge, bracket capital */
export const pillar = (b: Batch, M: Mats, x: number, y0: number, z: number, h: number, w = 0.5, yaw = 0, brackets = true) => {
  const r = w * 0.36;
  box(b, M.trim, x - w / 2, x + w / 2, y0, y0 + 0.14 * h, z - w / 2, z + w / 2);                     // base block
  box(b, M.stone, x - w * 0.42, x + w * 0.42, y0 + 0.14 * h, y0 + 0.2 * h, z - w * 0.42, z + w * 0.42); // base step
  b.add(cyl(r, r * 1.04, 0.62 * h, 8), M.stone, mtx(x, y0 + 0.2 * h, z, Math.PI / 8 + yaw));            // shaft
  for (const f of [0.3, 0.52, 0.72]) b.add(cyl(r * 1.2, r * 1.2, 0.035 * h, 8), M.trim, mtx(x, y0 + f * h, z, Math.PI / 8 + yaw)); // rings
  b.add(sph(12), M.trim, mtx(x, y0 + 0.8 * h, z, 0, r * 1.45, 0.06 * h, r * 1.45));                     // kalasha bulge
  b.add(cyl(r * 1.15, r, 0.05 * h, 8), M.stone, mtx(x, y0 + 0.82 * h, z, Math.PI / 8 + yaw));
  box(b, M.trim, x - w * 0.46, x + w * 0.46, y0 + 0.87 * h, y0 + 0.93 * h, z - w * 0.46, z + w * 0.46); // abacus
  if (brackets) {
    const L = w * 0.95;
    const m = mtx(x, 0, z, yaw);
    box(b, M.stone, -L, L, y0 + 0.93 * h, y0 + h, -w * 0.3, w * 0.3, 0, m);                              // bracket arms
    box(b, M.stone, -w * 0.3, w * 0.3, y0 + 0.93 * h, y0 + h, -L, L, 0, m);
  } else box(b, M.stone, x - w * 0.5, x + w * 0.5, y0 + 0.93 * h, y0 + h, z - w * 0.5, z + w * 0.5);
};

/** domed chhatri pavilion: platform side s at (x, y, z): 4 or 8 pillars (height phk * s), chajja eave, drum, onion or
 *  cap dome, gold finial */
export const chhatri = (b: Batch, M: Mats, x: number, y: number, z: number, s: number, onion = true, pillars = 4, phk = 0.75) => {
  box(b, M.trim, x - s / 2, x + s / 2, y, y + 0.12 * s, z - s / 2, z + s / 2);
  const ph = phk * s, pr = 0.42 * s;
  const posts: [number, number][] = pillars === 4 ? [[-1, -1], [1, -1], [1, 1], [-1, 1]] : [[-1, -1], [0, -1.41], [1, -1], [1.41, 0], [1, 1], [0, 1.41], [-1, 1], [-1.41, 0]];
  for (const [px, pz] of posts) {
    const k = pillars === 4 ? 1 : 0.71;
    const X = x + px * pr * k, Z = z + pz * pr * k;
    b.add(cyl(0.055 * s, 0.065 * s, ph, 8), M.stone, mtx(X, y + 0.12 * s, Z));
    box(b, M.trim, X - 0.08 * s, X + 0.08 * s, y + 0.12 * s, y + 0.2 * s, Z - 0.08 * s, Z + 0.08 * s);
  }
  const ey = y + 0.12 * s + ph;
  box(b, M.trim, x - 0.6 * s, x + 0.6 * s, ey, ey + 0.07 * s, z - 0.6 * s, z + 0.6 * s);               // chajja slab
  box(b, M.stone, x - 0.5 * s, x + 0.5 * s, ey + 0.07 * s, ey + 0.17 * s, z - 0.5 * s, z + 0.5 * s);   // drum base
  const dr = 0.44 * s;
  b.add(cyl(dr, dr, 0.08 * s, 16), M.trim, mtx(x, ey + 0.17 * s, z));
  b.add(onion ? onionGeo() : capGeo(), M.dome, mtx(x, ey + 0.25 * s, z, 0, dr));
  finial(b, M.gold, x, ey + 0.25 * s + (onion ? 1.3 : 0.88) * dr, z, 0.45 * s);
};

/** open-fronted recess (cell, niche) as inward-facing quads, open toward local +z: [x0,x1] x [y0,y1] x [z0, z1]
 *  (no lid on the open side: the ink normal pass renders double-sided, a BackSide box would ink as a flat lid) */
export const recess = (b: Batch, mat: THREE.Material, x0: number, x1: number, y0: number, y1: number, z0: number, z1: number, m?: THREE.Matrix4) => {
  b.add(quad(V(x0, y0, z0), V(x1, y0, z0), V(x1, y1, z0), V(x0, y1, z0)), mat, m);
  b.add(quad(V(x0, y0, z1), V(x0, y0, z0), V(x0, y1, z0), V(x0, y1, z1)), mat, m);
  b.add(quad(V(x1, y0, z0), V(x1, y0, z1), V(x1, y1, z1), V(x1, y1, z0)), mat, m);
  b.add(quad(V(x0, y1, z0), V(x1, y1, z0), V(x1, y1, z1), V(x0, y1, z1)), mat, m);
  b.add(quad(V(x0, y0, z1), V(x1, y0, z1), V(x1, y0, z0), V(x0, y0, z0)), mat, m);
};

/** kangura merlons (rounded-tip battlements) along a wall top from (x0, z0) to (x1, z1) at height y */
export const merlons = (b: Batch, mat: THREE.Material, x0: number, z0: number, x1: number, z1: number, y: number, h = 0.6, step = 0.75, th = 0.3, M?: THREE.Matrix4) => {
  const L = Math.hypot(x1 - x0, z1 - z0), n = Math.max(1, Math.floor(L / step)), yaw = Math.atan2(-(z1 - z0), x1 - x0);
  const w = step * 0.55;
  for (let i = 0; i < n; i++) {
    const t = (i + 0.5) / n, x = x0 + (x1 - x0) * t, z = z0 + (z1 - z0) * t;
    const m = mtx(x, y, z, yaw);
    if (M) m.premultiply(M);
    box(b, mat, -w / 2, w / 2, 0, h * 0.62, -th / 2, th / 2, 0, m);
    b.add(cached("merlonTip", () => new THREE.CylinderGeometry(0, 0.5, 0.5, 4, 1).rotateY(Math.PI / 4).translate(0, 0.25, 0)), mat,
      m.clone().multiply(new THREE.Matrix4().compose(V(0, h * 0.62, 0), new THREE.Quaternion(), V(w * 1.42, h * 0.76, th * 1.42))));
  }
};

/** projecting jharokha balcony on a wall: base at (x, y, z), facing yaw (local +z out of the wall), width w */
export const jharokha = (b: Batch, M: Mats, niche: THREE.Material, x: number, y: number, z: number, yaw: number, w = 2.2) => {
  const m = mtx(x, y, z, yaw), d = 0.75 * w * 0.5, h = 1.5 * w * 0.6;
  for (const cx of [-0.32, 0, 0.32]) {                                                                // corbels
    box(b, M.stone, cx * w - 0.08, cx * w + 0.08, -0.45, 0, 0, d * 0.8, 0, m);
    box(b, M.trim, cx * w - 0.09, cx * w + 0.09, -0.6, -0.45, 0, d * 0.35, 0, m);
  }
  box(b, M.trim, -w / 2, w / 2, 0, 0.14, -0.05, d, 0, m);                                             // floor slab
  box(b, M.stone, -w / 2 + 0.05, w / 2 - 0.05, 0.14, 0.62, d - 0.12, d, 0, m);                        // front parapet
  box(b, M.stone, -w / 2 + 0.05, -w / 2 + 0.15, 0.14, 0.62, 0, d, 0, m);
  box(b, M.stone, w / 2 - 0.15, w / 2 - 0.05, 0.14, 0.62, 0, d, 0, m);
  for (const px of [-w / 2 + 0.12, w / 2 - 0.12]) b.add(cyl(0.06, 0.07, h - 0.62, 8), M.stone, m.clone().multiply(mtx(px, 0.62, d - 0.08)));
  b.add(quad(V(-w / 2 + 0.2, 0.14, 0.02), V(w / 2 - 0.2, 0.14, 0.02), V(w / 2 - 0.2, h, 0.02), V(-w / 2 + 0.2, h, 0.02)), niche, m); // window
  box(b, M.trim, -w / 2 - 0.15, w / 2 + 0.15, h, h + 0.08, -0.05, d + 0.22, 0, m);                     // chajja
  box(b, M.stone, -w / 2, w / 2, h + 0.08, h + 0.22, -0.05, d, 0, m);
  // curved (bangaldar) roof: half cylinder along x
  b.add(cached("bangla", () => new THREE.CylinderGeometry(1, 1, 1, 16, 1, false, 0, Math.PI).rotateZ(Math.PI / 2)), M.dome,
    m.clone().multiply(new THREE.Matrix4().compose(V(0, h + 0.22, d / 2), new THREE.Quaternion(), V(w * 1.04, 0.36 * w * 0.5, d * 0.55))));
  const fm = m.clone().multiply(mtx(0, h + 0.22 + 0.36 * w * 0.5, d / 2));
  const p = new THREE.Vector3().setFromMatrixPosition(fm);
  finial(b, M.gold, p.x, p.y, p.z, 0.35);
};

/** carved / tiled band: a slab along local x with a painted front (+z) face (uLen m per texture repeat); m places it */
export const band = (b: Batch, front: THREE.Material, side: THREE.Material, len: number, y0: number, y1: number, d: number, m: THREE.Matrix4, uLen = 4, u0 = 0) => {
  const h = len / 2;
  b.add(quad(V(-h, y0, d), V(h, y0, d), V(h, y1, d), V(-h, y1, d), u0 + len / uLen, 1, u0, 0), front, m);
  box(b, side, -h, h, y1 - 0.02, y1, 0, d, 0, m);
  box(b, side, -h, h, y0, y0 + 0.02, 0, d, 0, m);
  b.add(quad(V(-h, y0, 0), V(-h, y0, d), V(-h, y1, d), V(-h, y1, 0)), side, m);
  b.add(quad(V(h, y0, d), V(h, y0, 0), V(h, y1, 0), V(h, y1, d)), side, m);
};
/** cylinder (base at y 0) with its uv u repeated about every uLen metres around (towers, drums) */
export const cylU = (r: number, h: number, seg: number, uLen: number, vRep = 1, open = false) => {
  const g = new THREE.CylinderGeometry(r, r, h, seg, 1, open).translate(0, h / 2, 0);
  const uv = g.attributes.uv as THREE.BufferAttribute, k = Math.max(1, Math.round((2 * Math.PI * r) / uLen));
  for (let i = 0; i < uv.count; i++) uv.setXY(i, uv.getX(i) * k, uv.getY(i) * vRep);
  return g;
};
/** flat ground quad (y up) with uv tiling every `tile` m */
export const ground = (b: Batch, mat: THREE.Material, x0: number, x1: number, z0: number, z1: number, y: number, tile: number) =>
  b.add(quad(V(x0, y, z1), V(x1, y, z1), V(x1, y, z0), V(x0, y, z0), (x1 - x0) / tile, (z1 - z0) / tile), mat);

// ======================================================================================================
// Man Mandir glazed tile bands (Gwalior): 1024 x 256 = 4 m x 1 m per repeat
// ======================================================================================================
export type TileKind = "lotus" | "duck" | "zigzag" | "lozenge" | "banana" | "arcade" | "border";
const BLUE = "#2462b8", TURQ = "#2fb0b4", YEL = "#f4c83a", DKB = "#163f7c", CREAM = "#f3e2b8", GRN = "#4f9e3e";
export const tileTex = (kind: TileKind, wall = "#e6b98e") => ctex("gwt_" + kind + wall, 1024, 256, (g, r) => {
  const W = 1024, H = 256;
  const edge = (bg: string) => {
    g.fillStyle = bg; g.fillRect(0, 0, W, H);
    g.fillStyle = DKB; g.fillRect(0, 0, W, 10); g.fillRect(0, H - 10, W, 10);
    g.fillStyle = YEL; g.fillRect(0, 10, W, 5); g.fillRect(0, H - 15, W, 5);
  };
  g.lineJoin = "round"; g.lineCap = "round";
  if (kind === "lotus") {
    edge(CREAM);
    for (let i = 0; i < 8; i++) {
      const cx = (i + 0.5) * 128;
      g.fillStyle = BLUE; g.beginPath(); g.moveTo(cx, 34); g.bezierCurveTo(cx + 60, 70, cx + 52, 190, cx, 226); g.bezierCurveTo(cx - 52, 190, cx - 60, 70, cx, 34); g.fill();
      g.strokeStyle = DKB; g.lineWidth = 4; g.stroke();
      g.fillStyle = TURQ; g.beginPath(); g.moveTo(cx, 70); g.bezierCurveTo(cx + 30, 100, cx + 26, 170, cx, 200); g.bezierCurveTo(cx - 26, 170, cx - 30, 100, cx, 70); g.fill();
      g.fillStyle = YEL; g.beginPath(); g.arc(cx, 140, 13, 0, Math.PI * 2); g.fill();
      g.fillStyle = GRN; for (const s of [-1, 1]) { g.beginPath(); g.ellipse(cx + s * 64, 130, 10, 26, s * 0.4, 0, Math.PI * 2); g.fill(); }
    }
  } else if (kind === "duck") {
    edge(TURQ);
    for (let i = 0; i < 8; i++) {
      const x = i * 128 + 18, y = 158;
      g.fillStyle = YEL; g.strokeStyle = DKB; g.lineWidth = 4;
      g.beginPath(); g.ellipse(x + 34, y + 10, 40, 26, 0, 0, Math.PI * 2); g.fill(); g.stroke();
      g.beginPath(); g.moveTo(x + 62, y + 2); g.quadraticCurveTo(x + 74, y - 34, x + 68, y - 56); g.lineTo(x + 84, y - 60); g.quadraticCurveTo(x + 92, y - 30, x + 76, y + 8); g.closePath(); g.fill(); g.stroke();
      g.beginPath(); g.arc(x + 76, y - 64, 15, 0, Math.PI * 2); g.fill(); g.stroke();
      g.fillStyle = "#e8622a"; g.beginPath(); g.moveTo(x + 89, y - 68); g.lineTo(x + 106, y - 62); g.lineTo(x + 89, y - 58); g.closePath(); g.fill();
      g.fillStyle = DKB; g.beginPath(); g.arc(x + 79, y - 67, 3, 0, Math.PI * 2); g.fill();
      g.strokeStyle = BLUE; g.lineWidth = 5; g.beginPath(); g.moveTo(x + 10, y + 8); g.quadraticCurveTo(x + 34, y - 6, x + 52, y + 12); g.stroke();
    }
  } else if (kind === "zigzag") {
    edge(CREAM);
    for (let i = 0; i < 16; i++) {
      const x = i * 64;
      g.fillStyle = i % 2 ? TURQ : BLUE; g.beginPath(); g.moveTo(x, 236); g.lineTo(x + 32, 30); g.lineTo(x + 64, 236); g.closePath(); g.fill();
      g.strokeStyle = DKB; g.lineWidth = 3; g.stroke();
      g.fillStyle = YEL; g.beginPath(); g.moveTo(x + 32, 30); g.lineTo(x + 48, 130); g.lineTo(x + 16, 130); g.closePath(); g.fill();
    }
  } else if (kind === "lozenge") {
    edge(CREAM);
    for (let i = 0; i < 12; i++) {
      const cx = (i + 0.5) * (W / 12), cy = 128;
      g.fillStyle = BLUE; g.beginPath(); g.moveTo(cx, 28); g.lineTo(cx + 40, cy); g.lineTo(cx, 228); g.lineTo(cx - 40, cy); g.closePath(); g.fill(); g.strokeStyle = DKB; g.lineWidth = 4; g.stroke();
      g.fillStyle = YEL; g.beginPath(); g.moveTo(cx, 78); g.lineTo(cx + 18, cy); g.lineTo(cx, 178); g.lineTo(cx - 18, cy); g.closePath(); g.fill();
      g.fillStyle = TURQ; g.beginPath(); g.arc(cx + W / 24, cy, 10, 0, Math.PI * 2); g.fill();
    }
  } else if (kind === "banana") {
    edge(BLUE);
    for (let i = 0; i < 6; i++) {
      const cx = (i + 0.5) * (W / 6);
      g.strokeStyle = "#8a6a2a"; g.lineWidth = 9; g.beginPath(); g.moveTo(cx, 236); g.lineTo(cx, 120); g.stroke();
      for (const s of [-1, 1]) for (const k of [0, 1]) {
        g.fillStyle = k ? "#7cc24e" : GRN; g.beginPath();
        g.ellipse(cx + s * (34 + k * 10), 104 - k * 30, 44, 15, s * (0.5 + k * 0.4), 0, Math.PI * 2); g.fill();
      }
      g.fillStyle = YEL; g.beginPath(); g.ellipse(cx + 10, 160, 10, 22, 0.3, 0, Math.PI * 2); g.fill();
    }
  } else if (kind === "border") {
    edge(TURQ);
    for (let i = 0; i < 16; i++) { const cx = (i + 0.5) * 64; g.fillStyle = i % 2 ? YEL : BLUE; g.beginPath(); g.arc(cx, 128, 22, 0, Math.PI * 2); g.fill(); g.strokeStyle = DKB; g.lineWidth = 3; g.stroke(); }
  } else { // arcade: a row of carved cusped niches in sandstone (relief), 4 per repeat
    g.fillStyle = wall; g.fillRect(0, 0, W, H);
    const lt = shadeHex(wall, 1.12), dk = shadeHex(wall, 0.62);
    g.fillStyle = lt; g.fillRect(0, 0, W, 12); g.fillStyle = dk; g.fillRect(0, 12, W, 6); g.fillStyle = lt; g.fillRect(0, H - 16, W, 8); g.fillStyle = dk; g.fillRect(0, H - 8, W, 8);
    for (let i = 0; i < 4; i++) {
      const cx = (i + 0.5) * 256;
      g.beginPath(); archPath(g, cx, 196, 120, 40, H - 22, 7); g.fillStyle = lt; g.fill();
      g.beginPath(); archPath(g, cx, 168, 128, 52, H - 22, 7); g.fillStyle = "#8a6a7a"; g.fill();
      g.strokeStyle = "rgba(60,35,40,0.6)"; g.lineWidth = 3; g.stroke();
      g.fillStyle = shadeHex(wall, 0.9); g.fillRect(cx - 120, H - 30, 18, 14); g.fillRect(cx + 102, H - 30, 18, 14);
    }
  }
  for (let i = 0; i < 30; i++) { g.fillStyle = r() < 0.5 ? "rgba(255,255,255,0.18)" : "rgba(40,30,60,0.12)"; g.beginPath(); g.arc(U(r, 0, W), U(r, 0, H), U(r, 1, 2.2), 0, Math.PI * 2); g.fill(); }
  if (kind !== "arcade") { g.strokeStyle = "rgba(20,30,60,0.18)"; g.lineWidth = 2; for (let x = 0; x < W; x += 64) { g.beginPath(); g.moveTo(x, 16); g.lineTo(x, H - 16); g.stroke(); } }
});

/** heavy fort door leaf: vertical teak boards, iron straps and studs (one image per leaf) */
export const doorTex = () => ctex("gw_door", 512, 1024, (g, r) => {
  const W = 512, H = 1024;
  for (let i = 0; i < 6; i++) { g.fillStyle = jit(r, "#a46a3c", 0.06, 3, 0.1); g.fillRect(i * (W / 6), 0, W / 6, H); g.fillStyle = "rgba(60,30,15,0.5)"; g.fillRect(i * (W / 6), 0, 4, H); }
  for (let i = 0; i < 40; i++) { g.strokeStyle = "rgba(90,50,25,0.25)"; g.lineWidth = 2; const x = U(r, 0, W), y = U(r, 0, H); g.beginPath(); g.moveTo(x, y); g.lineTo(x + U(r, -3, 3), y + U(r, 60, 160)); g.stroke(); }
  for (const y of [0.12, 0.3, 0.5, 0.7, 0.88]) {
    g.fillStyle = "#4a4446"; g.fillRect(0, y * H - 16, W, 32);
    g.fillStyle = "rgba(255,255,255,0.18)"; g.fillRect(0, y * H - 16, W, 5);
    for (let x = 20; x < W; x += 48) { g.fillStyle = "#2e2a2c"; g.beginPath(); g.arc(x, y * H, 9, 0, Math.PI * 2); g.fill(); g.fillStyle = "rgba(255,255,255,0.45)"; g.beginPath(); g.arc(x - 3, y * H - 3, 3, 0, Math.PI * 2); g.fill(); }
  }
});

// ======================================================================================================
// pennants (waving triangular flags), rebuilt per frame (pure function of t)
// ======================================================================================================
type Pennant = { x: number; y: number; z: number; yaw: number; w: number; h: number; ph: number; tri: boolean };
export class Pennants {
  mesh: THREE.Mesh | null = null;
  private list: Pennant[] = [];
  private NU = 10;
  add(x: number, y: number, z: number, yaw: number, w: number, h: number, ph: number, tri = true) { this.list.push({ x, y, z, yaw, w, h, ph, tri }); }
  build(parent: THREE.Object3D, mat: THREE.Material) {
    if (!this.list.length) return;
    const nv = this.list.length * (this.NU + 1) * 2, pos = new Float32Array(nv * 3), uv = new Float32Array(nv * 2), idx: number[] = [];
    let v = 0;
    for (let f = 0; f < this.list.length; f++) {
      for (let i = 0; i <= this.NU; i++) {
        for (let j = 0; j < 2; j++) { uv[(v + j) * 2] = i / this.NU; uv[(v + j) * 2 + 1] = j; }
        if (i < this.NU) { const a = v, b2 = v + 1, c = v + 2, d = v + 3; idx.push(a, c, b2, b2, c, d); }
        v += 2;
      }
    }
    const g = new THREE.BufferGeometry();
    g.setAttribute("position", new THREE.BufferAttribute(pos, 3));
    g.setAttribute("uv", new THREE.BufferAttribute(uv, 2));
    g.setIndex(idx);
    this.mesh = new THREE.Mesh(g, mat);
    this.mesh.castShadow = true; this.mesh.receiveShadow = true; this.mesh.frustumCulled = false;
    parent.add(this.mesh);
    this.update(0);
  }
  update(t: number) {
    if (!this.mesh) return;
    const g = this.mesh.geometry, p = g.attributes.position as THREE.BufferAttribute, a = p.array as Float32Array;
    let v = 0;
    for (const f of this.list) {
      const cx = Math.cos(f.yaw), sz = -Math.sin(f.yaw); // fly direction (local +x)
      const nx = Math.sin(f.yaw), nz = Math.cos(f.yaw);  // cloth normal (local +z)
      for (let i = 0; i <= this.NU; i++) {
        const u = i / this.NU, along = u * f.w;
        const wave = f.w * 0.12 * u * Math.sin(TAU * (1.1 * t - 1.3 * u) + f.ph) + f.w * 0.04 * u * Math.sin(TAU * (2.3 * t - 2.1 * u) + 2 * f.ph);
        const sag = -f.h * 0.18 * u * u;
        const half = f.tri ? (f.h / 2) * (1 - u * 0.96) : f.h / 2 * (1 - 0.25 * u);
        for (let j = 0; j < 2; j++) {
          const yy = f.y - f.h / 2 + sag + (j ? half : -half) + f.h / 2;
          const o = (v + j) * 3;
          a[o] = f.x + cx * along + nx * wave; a[o + 1] = yy; a[o + 2] = f.z + sz * along + nz * wave;
        }
        v += 2;
      }
    }
    p.needsUpdate = true;
    g.computeVertexNormals();
    g.computeBoundingSphere();
  }
}

// ======================================================================================================
// landscape: village huts, hills, rivers, local clouds
// ======================================================================================================
export const hut = (b: Batch, r: R, x: number, y: number, z: number, yaw: number, s = 1) => {
  const w = U(r, 3, 4.6) * s, d = U(r, 2.6, 3.6) * s, h = U(r, 2.2, 2.8) * s, m = mtx(x, y, z, yaw);
  const wallCol = pick(r, ["#ead6b2", "#e2c39a", "#f0e2c6", "#d9b48a"]);
  box(b, lam("hutWall" + wallCol, () => ({ map: mudTex(wallCol) })), -w / 2, w / 2, 0, h, -d / 2, d / 2, 0, m);
  const thatch = r() < 0.6;
  const roof = thatch ? lam("hutThatch", () => ({ map: thatchTex() })) : lam("hutTile", () => ({ color: "#c46a48" }));
  const rh = (thatch ? 1.6 : 1.1) * s;
  // hipped / pyramid roof: 4-sided cone stretched to the footprint
  b.add(cached("hutRoof", () => new THREE.CylinderGeometry(0, 0.72, 1, 4, 1).rotateY(Math.PI / 4).translate(0, 0.5, 0)), roof,
    m.clone().multiply(new THREE.Matrix4().compose(V(0, h - 0.05, 0), new THREE.Quaternion(), V(w * 1.05, rh, d * 1.12))));
  box(b, lam("hutDoor", () => ({ color: "#6b4a3a" })), -0.35 * s, 0.35 * s, 0, 1.5 * s, d / 2, d / 2 + 0.04, 0, m);
};

/** small village shrine (shikhara tower): a stepped base + tapered ribbed spire + a saffron pennant pole */
export const shrine = (b: Batch, M: Mats, x: number, y: number, z: number, s = 1) => {
  box(b, M.trim, x - 1.6 * s, x + 1.6 * s, y, y + 0.6 * s, z - 1.6 * s, z + 1.6 * s);
  box(b, M.stone, x - 1.2 * s, x + 1.2 * s, y + 0.6 * s, y + 2.6 * s, z - 1.2 * s, z + 1.2 * s);
  b.add(cyl(0.25 * s, 1.15 * s, 3.6 * s, 8), M.dome, mtx(x, y + 2.6 * s, z, Math.PI / 8));
  b.add(sph(10), M.trim, mtx(x, y + 6.3 * s, z, 0, 0.42 * s, 0.22 * s, 0.42 * s));
  finial(b, M.gold, x, y + 6.45 * s, z, 0.7 * s);
};

/** smooth hill mound (half ellipsoid) */
export const hill = (b: Batch, mat: THREE.Material, x: number, y: number, z: number, sx: number, sy: number, sz: number) =>
  b.add(cached("hillGeo", () => new THREE.SphereGeometry(1, 32, 12, 0, TAU, 0, Math.PI / 2)), mat, new THREE.Matrix4().compose(V(x, y, z), new THREE.Quaternion(), V(sx, sy, sz)));

/** river ribbon along a Catmull-Rom path through `pts` (x, z), width w, surface at y (water.ts material) */
export const river = (parent: THREE.Object3D, pts: [number, number][], w: number, y: number, flow = 0.6) => {
  const curve = new THREE.CatmullRomCurve3(pts.map(([x, z]) => V(x, y, z)));
  const N = 160, pos: number[] = [], uv: number[] = [], idx: number[] = [];
  for (let i = 0; i <= N; i++) {
    const t = i / N, p = curve.getPoint(t), tg = curve.getTangent(t), nx = -tg.z, nz = tg.x, l = Math.hypot(nx, nz) || 1;
    const ww = w * (0.85 + 0.3 * Math.sin(t * 9.7));
    for (const s of [-1, 1]) { pos.push(p.x + (nx / l) * s * ww / 2, y, p.z + (nz / l) * s * ww / 2); uv.push((s + 1) / 2, t * 20); }
    if (i < N) { const a = i * 2; idx.push(a, a + 2, a + 1, a + 1, a + 2, a + 3); }
  }
  const g = new THREE.BufferGeometry();
  g.setAttribute("position", new THREE.Float32BufferAttribute(pos, 3));
  g.setAttribute("uv", new THREE.Float32BufferAttribute(uv, 2));
  g.setAttribute("normal", new THREE.Float32BufferAttribute(pos.map((_, i) => (i % 3 === 1 ? 1 : 0)), 3));
  g.setIndex(idx);
  const m = waterMaterial(1, flow);
  m.polygonOffset = true; m.polygonOffsetFactor = -2; m.polygonOffsetUnits = -2; m.side = THREE.DoubleSide;
  const mesh = new THREE.Mesh(g, m);
  mesh.receiveShadow = true;
  parent.add(mesh);
  return curve;
};

/** a layer of painted cloud sprites (yaw-billboards, NOINK, unfogged like world.ts's sky clouds) */
export class CloudLayer {
  group = new THREE.Group();
  private ms: THREE.Mesh[] = [];
  constructor(maps: THREE.Texture[], list: { p: V3; w: number; k?: number; o?: number }[]) {
    list.forEach((c, i) => {
      const mat = new THREE.MeshBasicMaterial({ map: maps[(c.k ?? i) % maps.length], color: new THREE.Color(1.05, 1.05, 1.05), transparent: true, depthWrite: false, fog: false, opacity: c.o ?? 1 });
      const m = new THREE.Mesh(new THREE.PlaneGeometry(1, 0.5), mat);
      m.position.set(...c.p); m.scale.set(c.w, c.w, 1);
      m.layers.set(NOINK); m.renderOrder = 2;
      this.ms.push(m); this.group.add(m);
    });
  }
  /** face the lens (about y only) */
  face(cam: THREE.Vector3) { for (const m of this.ms) m.lookAt(cam.x, m.position.y, cam.z); }
}

/** deterministic rng for builders */
export const prng = (seed: number) => rng(seed);
