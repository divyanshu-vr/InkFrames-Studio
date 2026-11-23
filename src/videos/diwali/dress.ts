// Costume parts and hand props for the Indian cast (owned by the CHAR agent). Everything is drawn in the reference
// construction: flat fills with a broad painted crescent / gradient, the plum thick-thin outline weighted away from the
// light, few details (at most ~5 per garment), thin inner lines at ~0.4x the outline. Units: u = 1 % of the head width.
import {
  Pen, P2, Blob, Outfit, Held, Pose, INK, WHITE, GOLD, GOLD_D, SH_GOLD, SH_CLOTH, SH_SKIN,
  mul, shade, mix, luma, shadowOf, rnd, rad, clamp, rotPts, lerp2, curve, spline, ellPts, rrect, taper, taperPath, blobPts, cw, centroid,
} from "./toonbase";

// ---------------- palette ----------------
export const RED = "#d42f3a", SAFFRON = "#f28c28", MAROON = "#8e2449", PINK = "#e8457a", GREEN = "#2f9a5a", LEAF = "#3f8f3a";
export const NAVY = "#24386f", CREAM = "#f6ecd6", BRASS = "#d9a03a", CLAY = "#c4643c", PEARL = "#fbf6ec", SILVER = "#d6dce6";
export const MARIGOLD = "#ff9a1f", YELLOW = "#f6c228", HIBISCUS = "#e0262f", LOTUS = "#f48fb1", TEAL = "#1f9e8a", PEACOCK = "#1d4fbf";

/** gold fill with its own warm shadow + ink */
const goldShape = (p: Pen, pts: P2[], light: number, w: number, thick: number, col = GOLD) => {
  p.gradFill(pts, col, mul(col, SH_GOLD), light, 0.3);
  p.inkRing(pts, w, thick, 0.35);
};
const gems = (p: Pen, pts: P2[], r: number, cols: string[], rim: number) =>
  pts.forEach((q, i) => { p.dot(q[0], q[1], r + rim, INK); p.dot(q[0], q[1], r, cols[i % cols.length]); });
/** points along a polyline at even arc-length steps */
export const along = (pts: P2[], n: number, t0 = 0, t1 = 1): P2[] => {
  const L: number[] = [0];
  for (let i = 1; i < pts.length; i++) L.push(L[i - 1] + Math.hypot(pts[i][0] - pts[i - 1][0], pts[i][1] - pts[i - 1][1]));
  const tot = L[L.length - 1] || 1, out: P2[] = [];
  for (let k = 0; k < n; k++) {
    const s = (t0 + ((t1 - t0) * (n === 1 ? 0.5 : k / (n - 1)))) * tot;
    let i = 1;
    while (i < L.length - 1 && L[i] < s) i++;
    const f = (s - L[i - 1]) / Math.max(1e-6, L[i] - L[i - 1]);
    out.push(lerp2(pts[i - 1], pts[i], clamp(f, 0, 1)));
  }
  return out;
};
/** horizontal half-width of a closed contour at height y (max |x - cx| of the crossings) */
export const halfAt = (pts: P2[], y: number, cx: number) => {
  let w = 0;
  for (let i = 0; i < pts.length; i++) {
    const a = pts[i], b = pts[(i + 1) % pts.length];
    if ((a[1] - y) * (b[1] - y) <= 0 && a[1] !== b[1]) { const x = a[0] + ((y - a[1]) / (b[1] - a[1])) * (b[0] - a[0]); w = Math.max(w, Math.abs(x - cx)); }
  }
  return w;
};

// =====================================================================================================================
// HEAD PARTS
// =====================================================================================================================
export type HeadCtx = {
  p: Pen; o: Outfit; H: Blob; hp: P2[]; cx: number; hc: number; W: number; HH: number; u: number; crown: number; chin: number;
  light: number; thick: number; ow: number; facing: number; profile: boolean; seed: number; skin: string;
};

/** the head contour above a hairline y = line(x), pushed out by k around the head centre (hair / cloth volume) */
export const capAbove = (c: HeadCtx, line: (x: number) => number, k = 1.03): P2[] => {
  const hp = c.hp, n = hp.length;
  const keep = (q: P2) => q[1] < line(q[0]);
  let start = hp.findIndex((q, i) => keep(q) && !keep(hp[(i + n - 1) % n]));
  if (start < 0) start = 0;
  const run: P2[] = [];
  for (let j = 0; j < n; j++) { const q = hp[(start + j) % n]; if (!keep(q)) break; run.push(q); }
  if (run.length < 3) return [];
  const a = run[run.length - 1], b = run[0], m = 14;
  for (let i = 1; i < m; i++) { const x = a[0] + ((b[0] - a[0]) * i) / m; run.push([x, line(x)]); }
  return run.map(([x, y]) => [c.cx + (x - c.cx) * k, c.hc + (y - c.hc) * k] as P2);
};
const R = (c: HeadCtx, pts: P2[], extra = 0) => rotPts(pts, c.H.rot + extra, c.cx, c.hc);
/** crown / turban base curve: from left to right, sagging down in the middle like the skull */
const sagLine = (cx: number, yb: number, wb: number, sag: number, n = 12): P2[] => {
  const out: P2[] = [];
  for (let i = 0; i <= n; i++) { const t = (2 * i) / n - 1; out.push([cx + wb * t, yb + sag * (1 - t * t)]); }
  return out;
};

export type HeadFront = { brim: boolean; brow: number };

/** everything behind the head: halo, long hair, bun, pallu hood, turban tail, monkey ears, horns, wild hair, feather */
export const headBehind = (c: HeadCtx) => {
  const { p, o, cx, hc, H, u, light, thick, ow, HH } = c, a = H.a, b = H.b;
  const hair = o.hair ?? "#2a1d2e", s = c.profile ? -1 : c.facing ? -c.facing : rnd(c.seed, 31) < 0.5 ? -1 : 1;
  if (o.halo) {
    const r = 1.26 * a;
    p.ell(cx, hc - 0.05 * HH, r, r, o.halo, 0);
    p.ell(cx, hc - 0.05 * HH, r * 0.86, r * 0.86, null, 1.6 * u);
    p.ell(cx, hc - 0.05 * HH, r, r, null, 2.4 * u);
  }
  if (o.face === "demon" && o.hairK === "wild") {
    const pts: P2[] = [];
    for (let i = 0; i <= 22; i++) {
      const t = rad(150 + (240 * i) / 22), rr = (i % 2 ? 1.02 : 1.3 + 0.08 * Math.sin(i * 1.7)) * a;
      pts.push([cx + rr * Math.cos(t), hc - 0.02 * HH + rr * 0.95 * Math.sin(t)]);
    }
    pts.push([cx + 0.9 * a, hc + 0.3 * b], [cx - 0.9 * a, hc + 0.3 * b]);
    p.gradFill(pts, hair, mul(hair, SH_CLOTH), light); p.inkLine(pts, ow * 0.85, thick);
  }
  if (o.horns) for (const sd of [-1, 1]) {
    const base: P2 = [cx + sd * 0.5 * a, c.crown + 0.2 * b];
    const mid: P2 = [cx + sd * 1.0 * a, c.crown - 0.05 * b], tip: P2 = [cx + sd * 1.08 * a, c.crown - 0.62 * b];
    const L = curve(base, mid, tip, 12), Lw: P2[] = [], Rw: P2[] = [];
    L.forEach((q, i) => {
      const t = i / (L.length - 1), w = (1 - t) * 13 * u + 0.6 * u, q2 = L[Math.min(L.length - 1, i + 1)], q1 = L[Math.max(0, i - 1)];
      const dx = q2[0] - q1[0], dy = q2[1] - q1[1], l = Math.hypot(dx, dy) || 1;
      Lw.push([q[0] - (dy / l) * w, q[1] + (dx / l) * w]); Rw.push([q[0] + (dy / l) * w, q[1] - (dx / l) * w]);
    });
    const horn = R(c, [...Lw, ...Rw.reverse()]);
    p.gradFill(horn, o.horns, mul(o.horns, [0.82, 0.76, 0.74]), light); p.inkRing(horn, ow * 0.8, thick, 0.3);
    for (const t of [0.25, 0.45]) { const q = L[Math.round(t * (L.length - 1))]; p.stroke(R(c, [[q[0] - 9 * u, q[1] + 2 * u], [q[0] + 9 * u, q[1] - 2 * u]]), 1.4 * u, mul(o.horns, [0.7, 0.62, 0.6])); }
  }
  if (o.face === "monkey") for (const sd of c.profile ? [-1] : [-1, 1]) {
    const ex = cx + sd * (c.profile ? 0.42 : 1.0) * a, ey = hc - 0.04 * HH, col = c.skin;
    p.ell(ex, ey, 0.3 * a, 0.33 * a, col, 0); p.inkRing(ellPts(ex, ey, 0.3 * a, 0.33 * a), ow * 0.8, thick);
    p.ell(ex + sd * 0.03 * a, ey + 0.02 * a, 0.16 * a, 0.19 * a, o.muzzle ?? "#fde3c0", 1.2 * u);
  }
  // long hair hangs behind the head (the body part is drawn behind the torso, see hairBack)
  if (o.hairK === "long") {
    const top = blobPts(cx, hc - 0.03 * HH, { ...H, a: a * 1.06, b: b * 1.05, asym: 0, rot: H.rot, seed: H.seed + 5, noise: 0.01 });
    p.gradFill(top, hair, mul(hair, SH_CLOTH), light); p.inkRing(top, ow * 0.85, thick);
  }
  if (o.hairK === "bun" && o.pallu !== "head") {
    const bx = cx + s * 0.72 * a, by = hc - 0.62 * b, r = 0.34 * a;
    p.ell(bx, by, r, r * 0.92, hair, 0);
    p.inkRing(ellPts(bx, by, r, r * 0.92), ow * 0.8, thick);
    p.arc(bx, by, r * 0.62, r * 0.55, 200, 330, 1.3 * u, mix(hair, WHITE, 0.25));
    if (o.gajra) for (let i = 0; i < 8; i++) {
      const t = rad(-110 + s * 0 + (i * 200) / 7) * 1, q: P2 = [bx + Math.cos(t + (s > 0 ? 0 : Math.PI / 6)) * r * 1.02, by + Math.sin(t) * r * 0.95];
      p.dot(q[0], q[1], 3.2 * u, INK); p.dot(q[0], q[1], 2.4 * u, "#fffdf6");
    }
  }
  if (o.hat === "safa" || o.hat === "pheta") {
    // the cloth tail (turra) falls behind the head to the shoulder on one side
    const sd = s, x0 = cx + sd * 0.55 * a, y0 = c.crown + 0.05 * HH;
    const tail: P2[] = [[x0, y0], [x0 + sd * 0.62 * a, y0 + 0.2 * HH], [x0 + sd * 0.7 * a, hc + 0.85 * b], [x0 + sd * 0.42 * a, hc + 0.95 * b], [x0 + sd * 0.35 * a, y0 + 0.3 * HH]];
    const tp = spline(tail, 5, true), col = o.hatCol2 ?? o.hatCol ?? SAFFRON;
    p.gradFill(tp, col, mul(col, SH_CLOTH), light); p.inkLine(tp, ow * 0.8, thick);
  }
  if (o.plume === "peacock") peacockFeather(c);
};

/** body part of long hair / the pallu hood: behind the shoulders and the back (drawn before the torso) */
export const hairBack = (c: HeadCtx) => {
  const { p, o, cx, hc, H, u, light, thick, ow, HH } = c, a = H.a;
  if (o.pallu === "head" && !c.profile) { palluHood(c, true); return; }
  if (o.hairK !== "long") return;
  const hair = o.hair ?? "#2a1d2e", wild = o.hat === "kali";
  const bottom = c.chin + (wild ? 0.95 : 0.52) * HH, wb = (wild ? 1.36 : 1.0) * a;
  const pts: P2[] = [[cx - 0.95 * a, hc - 0.2 * H.b], [cx - 1.05 * a, hc + 0.4 * H.b], [cx - wb, c.chin + 0.25 * HH]];
  const n = wild ? 5 : 3;
  for (let i = 0; i <= n; i++) {
    const t = i / n, x = cx - wb + 2 * wb * t;
    pts.push([x, bottom + (i % 2 ? -0.06 : 0.03) * HH * (wild ? 1.6 : 1)]);
  }
  pts.push([cx + wb, c.chin + 0.25 * HH], [cx + 1.05 * a, hc + 0.4 * H.b], [cx + 0.95 * a, hc - 0.2 * H.b]);
  const sp = spline(pts, 6, true);
  p.gradFill(sp, hair, mul(hair, SH_CLOTH), light, 0.1); p.inkLine(sp, ow * 0.85, thick);
  if (wild) for (const sd of [-1, 1]) for (let k = 0; k < 3; k++) {
    const x0 = cx + sd * (0.75 + 0.18 * k) * a, y0 = c.chin + (0.1 + 0.25 * k) * HH;
    p.stroke(curve([x0, y0], [x0 + sd * 0.28 * a, y0 + 0.2 * HH], [x0 + sd * 0.12 * a, y0 + 0.42 * HH], 8), 1.5 * u, mix(hair, WHITE, 0.3));
  }
};

/** pallu over the head: the back piece (hood falling onto the shoulders) or the front edge over the hair */
export const palluHood = (c: HeadCtx, back: boolean) => {
  const { p, o, cx, hc, H, u, light, thick, ow, HH } = c, a = H.a, b = H.b;
  const col = o.palluCol ?? o.lowerCol ?? o.dress ?? CREAM, border = o.border ?? SAFFRON;
  if (back) {
    // behind the body: the cloth frames the head and falls onto the shoulders (the torso and arms are drawn over it)
    const pts: P2[] = [];
    for (let i = 0; i <= 16; i++) { const t = rad(180 + (180 * i) / 16); pts.push([cx + 1.14 * a * Math.cos(t), hc - 0.03 * HH + 1.12 * b * Math.sin(t)]); }
    pts.push([cx + 1.16 * a, hc + 0.5 * b], [cx + 1.2 * a, c.chin + 0.2 * HH], [cx + 0.4 * a, c.chin + 0.28 * HH], [cx - 0.4 * a, c.chin + 0.28 * HH], [cx - 1.2 * a, c.chin + 0.2 * HH], [cx - 1.16 * a, hc + 0.5 * b]);
    const sp = R(c, spline(pts, 4, true));
    p.gradFill(sp, col, shadowOf(col), light, 0.25); p.inkRing(sp, ow * 0.9, thick);
    // the border runs down the cloth edge on both sides of the face
    for (const sd of [-1, 1]) p.stroke(R(c, curve([cx + sd * 1.0 * a, hc - 0.2 * b], [cx + sd * 1.1 * a, hc + 0.6 * b], [cx + sd * 1.0 * a, c.chin + 0.22 * HH], 8)), 7 * u, border);
    return;
  }
  // front: the cloth over the top of the head, its bordered edge framing the face (forehead and cheeks)
  const line = (x: number) => { const d = Math.abs(x - cx) / a; return c.crown + 0.24 * HH + (hc + 0.75 * b - (c.crown + 0.24 * HH)) * d ** 2.4; };
  const cap = R(c, capAbove(c, line, 1.07));
  if (cap.length < 3) return;
  // a little hair under the edge, with a centre parting
  const hl = R(c, capAbove(c, (x) => line(x) + 7 * u, 1.0));
  if (hl.length > 2) { p.poly(hl, o.hair ?? "#2a1d2e", 0); p.stroke(R(c, [[cx, line(cx) - 2 * u], [cx, line(cx) + 7 * u]]), 1.2 * u, mix(o.hair ?? "#2a1d2e", INK, 0.3)); }
  p.gradFill(cap, col, shadowOf(col), light, 0.25);
  p.inkRing(cap, ow * 0.9, thick);
  // bordered edge: a saffron band with a thin gold line, along the face frame
  const edge: P2[] = [];
  for (let i = 0; i <= 24; i++) { const x = cx - 0.97 * a + (1.94 * a * i) / 24; edge.push([cx + (x - cx) * 1.04, hc + (line(x) - hc) * 1.04]); }
  const re = R(c, edge);
  p.stroke(re, 9.5 * u, INK); p.stroke(re, 7 * u, border);
  p.stroke(R(c, edge.map(([x, y]) => [x, y - 0.6 * u] as P2)), 1.2 * u, o.zari ?? GOLD);
};

const peacockFeather = (c: HeadCtx) => {
  const { p, cx, u, HH, light, thick, ow } = c;
  const s = c.facing ? -c.facing : 1, y0 = c.crown + 0.12 * HH;
  const base: P2 = [cx + s * 0.16 * c.W, y0], tip: P2 = [cx + s * 0.34 * c.W, y0 - 0.62 * HH], mid: P2 = [cx + s * 0.3 * c.W, y0 - 0.3 * HH];
  const q = curve(base, mid, tip, 14);
  const vane: P2[] = [];
  const L = q.length;
  const wid = (t: number) => (t < 0.25 ? 0 : Math.sin(((t - 0.25) / 0.75) * Math.PI) ** 0.7 * 15 * u);
  const left: P2[] = [], right: P2[] = [];
  q.forEach((pt, i) => {
    const t = i / (L - 1), a2 = q[Math.min(L - 1, i + 1)], a1 = q[Math.max(0, i - 1)], dx = a2[0] - a1[0], dy = a2[1] - a1[1], l = Math.hypot(dx, dy) || 1;
    left.push([pt[0] - (dy / l) * wid(t), pt[1] + (dx / l) * wid(t)]); right.push([pt[0] + (dy / l) * wid(t), pt[1] - (dx / l) * wid(t)]);
  });
  vane.push(...left, ...right.reverse());
  const rv = R(c, vane);
  p.gradFill(rv, "#3aa35a", mul("#3aa35a", SH_CLOTH), light); p.inkLine(rv, ow * 0.7, thick);
  const e = R(c, [q[Math.round(0.78 * (L - 1))]])[0], ang = Math.atan2(tip[1] - base[1], tip[0] - base[0]) * 180 / Math.PI + 90;
  p.ell(e[0], e[1], 8 * u, 10.5 * u, TEAL, 1.2 * u, 0, 360, ang);
  p.ell(e[0], e[1], 5.4 * u, 7 * u, "#e7b52f", 0, 0, 360, ang);
  p.ell(e[0], e[1], 3.6 * u, 4.8 * u, PEACOCK, 0, 0, 360, ang);
  p.ell(e[0], e[1], 1.8 * u, 2.4 * u, "#14204a", 0, 0, 360, ang);
  p.stroke(R(c, q.slice(0, Math.round(0.7 * L))), 1.4 * u, "#e9dcc0");
};

/** hair caps, turbans, crowns and caps over the head. Returns where the brows go. */
export const headFront = (c: HeadCtx): HeadFront => {
  const { p, o, cx, hc, H, u, light, thick, ow, HH, W } = c, a = H.a, b = H.b, crown = c.crown;
  const hair = o.hair ?? "#2a1d2e";
  let brim = false, brow = 20;
  // ---- hair ----
  const hk = o.hairK;
  if (hk === "part" || hk === "bun" || hk === "long" || hk === "braid") {
    // centre parting: hairline high in the middle (forehead shows), low at the temples
    const line = c.profile
      ? (x: number) => (x < cx - 4 * u ? hc + 0.55 * b : crown + 0.27 * HH + 0.2 * HH * clamp((x - cx) / a, 0, 1))
      : (x: number) => { const d = Math.abs(x - cx) / a; return crown + 0.24 * HH + (hc + 0.1 * b - (crown + 0.24 * HH)) * d ** 1.8; };
    const cap = R(c, capAbove(c, line, 1.035));
    if (cap.length > 2) {
      p.gradFill(cap, hair, mul(hair, SH_CLOTH), light, 0.3); p.inkRing(cap, ow * 0.85, thick);
      if (!c.profile) {
        const top: P2 = [cx + 2 * u * (c.facing || 0), crown + 3 * u], bot: P2 = [cx, line(cx) - u];
        p.stroke(R(c, [top, bot]), o.sindoor ? 2.6 * u : 1.3 * u, o.sindoor ? "#d4142b" : mix(hair, WHITE, 0.32));
        for (const sd of [-1, 1]) p.stroke(R(c, curve([cx + sd * 3 * u, crown + 10 * u], [cx + sd * 0.45 * a, crown + 0.16 * HH], [cx + sd * 0.8 * a, hc - 0.2 * b], 8)), 1.1 * u, mix(hair, WHITE, 0.22));
      }
    }
    if (hk === "braid" && !c.profile) braidFront(c);
  } else if (hk === "short" || hk === "side") {
    const cut = crown + 0.36 * HH, s = c.profile ? -1 : c.facing || (rnd(c.seed, 21) < 0.5 ? -1 : 1);
    const line = c.profile ? (x: number) => (x < cx - 6 * u ? hc + 0.42 * b : cut) : (x: number) => cut + 3 * u * Math.sin((x - cx) / (0.18 * a));
    const cap = R(c, capAbove(c, line, 1.035));
    if (cap.length > 2) {
      p.gradFill(cap, hair, mul(hair, SH_CLOTH), light, 0.3); p.inkRing(cap, ow * 0.85, thick);
      p.stroke(R(c, [[cx + s * 10 * u, cut - 30 * u], [cx + s * 2 * u, cut - 10 * u]]), 1.2 * u, mix(hair, WHITE, 0.25));
    }
  } else if (hk === "tuft") {
    // shaved head, a small shikha at the crown
    const s = c.profile ? -1 : 1, bx = cx + s * 0.12 * a, by = crown + 2 * u;
    const tuft: P2[] = [[bx - 5 * u, by + 3 * u], [bx - 7 * u, by - 7 * u], [bx - 2 * u, by - 15 * u], [bx + 6 * u * s, by - 21 * u], [bx + 3 * u, by - 9 * u], [bx + 5 * u, by + 3 * u]];
    const tp = R(c, spline(tuft, 4, true));
    p.poly(tp, hair, 1.8 * u);
    p.stroke(R(c, [[bx - 12 * u, by + 4 * u], [bx + 12 * u, by + 4 * u]]), 0.01, hair);
  } else if (hk === "curls") {
    const cut = crown + 0.3 * HH, line = (x: number) => cut + 4 * u * ((x - cx) / a) ** 2;
    const cap = R(c, capAbove(c, line, 1.04));
    if (cap.length > 2) {
      p.gradFill(cap, hair, mul(hair, SH_CLOTH), light, 0.3);
      p.clip(cap, () => {
        for (let r = 0; r < 4; r++) for (let i = 0; i < 9; i++) {
          const x = cx - 0.95 * a + (1.9 * a * (i + (r % 2) * 0.5)) / 9, y = cut - 5 * u - r * 9 * u;
          p.arc(x, y, 3.2 * u, 3.2 * u, 180, 450, 1.2 * u, mix(hair, WHITE, 0.3));
        }
      });
      p.inkRing(cap, ow * 0.85, thick);
      p.ell(cx, crown + u, 0.26 * a, 0.18 * a, hair, ow * 0.6);
      p.arc(cx, crown + u, 2.6 * u, 2.6 * u, 180, 450, 1.1 * u, mix(hair, WHITE, 0.3));
    }
  } else if (hk === "jata") {
    const cut = crown + 0.22 * HH;
    const cap = R(c, capAbove(c, (x) => cut + 10 * u * ((x - cx) / a) ** 2, 1.03));
    if (cap.length > 2) { p.gradFill(cap, hair, mul(hair, [0.86, 0.84, 0.92]), light, 0.3); p.inkRing(cap, ow * 0.8, thick); }
    const knot = R(c, ellPts(cx, crown - 0.07 * HH, 0.3 * a, 0.2 * HH));
    p.gradFill(knot, hair, mul(hair, [0.86, 0.84, 0.92]), light); p.inkRing(knot, ow * 0.8, thick);
    p.stroke(R(c, [[cx - 0.28 * a, crown + 0.01 * HH], [cx + 0.28 * a, crown + 0.01 * HH]]), 3 * u, "#b9792f");
    for (const k of [-1, 0, 1]) p.stroke(R(c, curve([cx + k * 8 * u, crown - 0.16 * HH], [cx + k * 11 * u, crown - 0.08 * HH], [cx + k * 7 * u, crown - 0.01 * HH], 6)), 1.1 * u, mul(hair, [0.75, 0.73, 0.82]));
  } else if (hk === "bald") {
    for (const sd of [-1, 1]) {
      const tuft = R(c, spline([[cx + sd * 0.86 * a, hc - 0.48 * b], [cx + sd * 1.05 * a, hc - 0.2 * b], [cx + sd * 1.0 * a, hc + 0.12 * b], [cx + sd * 0.86 * a, hc + 0.08 * b]], 4, true));
      p.poly(tuft, hair, 1.6 * u);
    }
  }
  // ---- headwear ----
  const hat = o.hat;
  if (o.pallu === "head") { palluHood(c, false); brow = 20; }
  if (hat === "pagdi" || hat === "safa" || hat === "pheta" || hat === "turbancrown") { brim = true; brow = 17; turban(c, hat); }
  else if (hat === "dastar") { brim = true; brow = 15.5; dastar(c); }
  else if (hat === "topi") { topi(c); brow = 19; }
  else if (hat === "gamcha") { gamcha(c); brow = 17; brim = true; }
  else if (hat === "kirita" || hat === "mukut" || hat === "tiara" || hat === "lakshmi" || hat === "kali" || hat === "demon"
    || hat === "kingcrown" || hat === "lobed" || hat === "band") { crownDraw(c, hat); brow = 20; }
  return { brim, brow };
};

const braidFront = (c: HeadCtx) => {
  const { p, o, cx, hc, H, u, HH } = c, hair = o.hair ?? "#2a1d2e";
  const s = c.facing || 1, x0 = cx + s * 0.78 * H.a, y0 = hc + 0.55 * H.b;
  const pts = curve([x0, y0], [x0 + s * 0.15 * H.a, y0 + 0.4 * HH], [x0 + s * 0.05 * H.a, y0 + 0.85 * HH], 7);
  pts.forEach((q, i) => { if (i % 1 === 0) { p.ell(q[0], q[1], 6.5 * u, 7.5 * u, hair, 1.4 * u, 0, 360, 20 * s); p.stroke([[q[0] - 4 * u, q[1] - 2 * u], [q[0] + 3 * u, q[1] + 3 * u]], 1 * u, mix(hair, WHITE, 0.3)); } });
  const e = pts[pts.length - 1];
  p.poly([[e[0] - 4 * u, e[1] + 5 * u], [e[0] + 4 * u, e[1] + 5 * u], [e[0] + 5 * u, e[1] + 16 * u], [e[0] - 5 * u, e[1] + 16 * u]], o.hatCol ?? RED, 1.3 * u);
};

/** wrapped turbans: Gujarati pagdi (stripes + bandhani dots), Rajput safa / Maratha pheta (leheriya, kalgi), turban-crown */
const turban = (c: HeadCtx, kind: string) => {
  const { p, o, cx, hc, H, u, light, thick, ow, HH, W } = c, crown = c.crown;
  const col = o.hatCol ?? (kind === "pheta" ? SAFFRON : RED), c2 = o.hatCol2 ?? YELLOW, c3 = o.hatCol3 ?? GREEN;
  const tall = kind === "safa" ? 0.52 : kind === "turbancrown" ? 0.42 : kind === "pheta" ? 0.46 : 0.5;
  const yb = crown + 0.32 * HH, wb = 0.47 * W, s = c.profile ? -1 : c.facing || (rnd(c.seed, 41) < 0.5 ? -1 : 1);
  const tb: Blob = { a: 0.56 * W, b: (tall * HH) / 2 + 0.06 * HH, nTop: 2.6, nBot: 2.4, egg: -0.08, asym: kind === "safa" ? 0.05 * s : 0.02, rot: 0, noise: 0.012, seed: c.seed + 50 };
  const tcy = yb - (tall * HH) / 2 + 0.03 * HH;
  const blob = blobPts(cx + (c.profile ? -6 * u : 0), tcy, tb, 64).filter(([, y]) => y < yb - 0.02 * HH);
  const body = R(c, cw([...blob, ...sagLine(cx, yb, wb, 4 * u).reverse()]));
  p.gradFill(body, col, mul(col, SH_CLOTH), light, 0.3);
  p.clip(body, () => {
    if (kind === "pagdi") {
      for (let i = -4; i <= 4; i++) {
        const x0 = cx + i * 0.16 * W;
        p.stroke(R(c, [[x0 - 0.3 * W, yb + 0.02 * HH], [x0 + 0.3 * W, yb - 0.6 * HH]]), 0.055 * W, i % 2 ? c2 : c3);
      }
      for (let r = 0; r < 5; r++) for (let i = 0; i < 9; i++) {
        const q = R(c, [[cx - 0.5 * W + (i + 0.5 * (r % 2)) * 0.12 * W, yb - 0.06 * HH - r * 0.1 * HH]])[0];
        p.dot(q[0], q[1], 1.3 * u, "#fff6e0");
      }
    } else if (kind === "safa" || kind === "pheta") {
      for (let i = 0; i < 7; i++) {
        const y0 = yb - 0.02 * HH - i * 0.085 * HH, pts: P2[] = [];
        for (let k = 0; k <= 16; k++) { const x = cx - 0.62 * W + (1.24 * W * k) / 16; pts.push([x, y0 - (x - cx) * 0.35 * s + 2.2 * u * Math.sin(k * 1.6 + i)]); }
        p.stroke(R(c, pts), 0.028 * W, i % 2 ? c2 : c3);
      }
    } else {
      for (let i = 0; i < 4; i++) p.stroke(R(c, curve([cx - 0.6 * W, yb - 0.08 * HH - i * 0.1 * HH], [cx, yb - 0.02 * HH - i * 0.1 * HH], [cx + 0.6 * W, yb - 0.12 * HH - i * 0.1 * HH], 10)), 1.3 * u, mul(col, [0.75, 0.75, 0.8]));
      p.band(R(c, sagLine(cx, yb - 0.07 * HH, wb * 1.12, 4 * u)), GOLD, 0.06 * HH, 0.9 * u);
      gems(p, R(c, along(sagLine(cx, yb - 0.07 * HH, wb * 1.1, 4 * u), 7)), 1.8 * u, [o.gem ?? RED, "#2e9a63"], 0.7 * u);
    }
    // wrap lines that read as layered cloth
    for (let i = 1; i < 4; i++) p.stroke(R(c, curve([cx - 0.62 * W, yb - i * 0.12 * HH + 0.04 * HH], [cx + s * 0.1 * W, yb - i * 0.12 * HH - 0.03 * HH], [cx + 0.62 * W, yb - i * 0.12 * HH - 0.12 * HH * s], 10)), 1.1 * u, mul(col, [0.62, 0.6, 0.66]));
  });
  p.inkRing(body, ow * 0.9, thick);
  if (kind === "safa" || kind === "pheta" || kind === "turbancrown") {
    // sarpech / kalgi: a jewelled brooch at the front with a plume rising from it
    const bx = cx + s * 0.1 * W, by = yb - tall * HH * 0.62;
    const plumeCol = kind === "safa" ? (o.hatCol3 ?? "#f7f3ea") : "#f7f3ea";
    if (kind !== "pheta") {
      const q = R(c, [[bx, by], [bx + s * 0.08 * W, by - 0.25 * HH], [bx + s * 0.2 * W, by - 0.42 * HH]]);
      const pl = curve(q[0], q[1], q[2], 10), wv: P2[] = [], wr: P2[] = [];
      pl.forEach((pt, i) => { const t = i / (pl.length - 1), w = Math.sin(Math.min(1, t * 1.15) * Math.PI) * 7 * u + 0.8 * u; wv.push([pt[0] - w, pt[1]]); wr.push([pt[0] + w, pt[1]]); });
      p.poly([...wv, ...wr.reverse()], plumeCol, 1.5 * u);
      p.stroke(pl.slice(2), 1 * u, mix(plumeCol, INK, 0.35));
    }
    const [jx, jy] = R(c, [[bx, by + 0.05 * HH]])[0];
    p.ell(jx, jy, 6 * u, 7.5 * u, GOLD, 1.5 * u); p.dot(jx, jy, 3 * u, o.gem ?? RED); p.dot(jx, jy + 7.5 * u, 2 * u, PEARL);
  }
};

/** Sikh dastar: smooth layered wrap with the folds meeting in a V over the forehead, a contrasting strip under the V */
const dastar = (c: HeadCtx) => {
  const { p, o, cx, hc, H, u, light, thick, ow, HH, W } = c, crown = c.crown;
  const col = o.hatCol ?? NAVY, fifty = o.hatCol2 ?? SAFFRON;
  if (c.profile) {
    const pts: P2[] = [[cx + 0.5 * W, crown + 0.36 * HH], [cx + 0.55 * W, crown + 0.02 * HH], [cx + 0.3 * W, crown - 0.2 * HH], [cx - 0.3 * W, crown - 0.2 * HH],
      [cx - 0.62 * W, crown + 0.02 * HH], [cx - 0.58 * W, crown + 0.42 * HH], [cx - 0.1 * W, hc + 0.1 * H.b], [cx + 0.2 * W, crown + 0.42 * HH]];
    const sp = R(c, spline(pts, 5, true));
    p.gradFill(sp, col, mul(col, SH_CLOTH), light, 0.3);
    p.clip(sp, () => { for (let i = 0; i < 4; i++) p.stroke(R(c, curve([cx + 0.6 * W, crown + (0.3 - i * 0.11) * HH], [cx, crown + (0.12 - i * 0.1) * HH], [cx - 0.65 * W, crown + (0.35 - i * 0.12) * HH], 8)), 1.3 * u, mul(col, [0.66, 0.66, 0.72])); });
    p.inkRing(sp, ow * 0.9, thick);
    return;
  }
  // front: the lower edge dips to a V over the middle of the forehead, rises to the temples and drops over the ears;
  // the folds are stacked V's parallel to it; the top swells to a soft central peak; a saffron "fifty" under the V
  const yv = crown + 0.36 * HH, yt = yv - 0.1 * HH, ye = hc - 0.02 * H.b;
  const pts: P2[] = [[cx, yv], [cx + 0.26 * W, yt + 0.01 * HH], [cx + 0.47 * W, yt + 0.02 * HH], [cx + 0.55 * W, ye], [cx + 0.6 * W, crown + 0.08 * HH],
    [cx + 0.5 * W, crown - 0.1 * HH], [cx + 0.2 * W, crown - 0.17 * HH], [cx, crown - 0.2 * HH], [cx - 0.2 * W, crown - 0.17 * HH], [cx - 0.5 * W, crown - 0.1 * HH],
    [cx - 0.6 * W, crown + 0.08 * HH], [cx - 0.55 * W, ye], [cx - 0.47 * W, yt + 0.02 * HH], [cx - 0.26 * W, yt + 0.01 * HH]];
  const sp = R(c, spline(pts, 5, true));
  // the fifty peeks out under the V
  p.poly(R(c, [[cx - 0.2 * W, yt + 0.03 * HH], [cx, yv + 0.035 * HH], [cx + 0.2 * W, yt + 0.03 * HH], [cx, yt - 0.02 * HH]]), fifty, 1.4 * u);
  p.gradFill(sp, col, mul(col, SH_CLOTH), light, 0.3);
  p.clip(sp, () => {
    for (let i = 1; i <= 4; i++) {
      const dy = i * 0.085 * HH;
      p.stroke(R(c, [[cx - 0.64 * W, yt - dy + 0.02 * HH], [cx - 0.3 * W, yt - dy + 0.01 * HH], [cx, yv - dy], [cx + 0.3 * W, yt - dy + 0.01 * HH], [cx + 0.64 * W, yt - dy + 0.02 * HH]]), 1.6 * u, mul(col, [0.6, 0.6, 0.68]));
    }
  });
  p.inkRing(sp, ow * 0.9, thick);
};

const topi = (c: HeadCtx) => {
  const { p, cx, u, light, thick, ow, HH, W } = c, crown = c.crown, col = c.o.hatCol ?? "#f7f4ee";
  const yb = crown + 0.2 * HH;
  const pts: P2[] = c.profile
    ? [[cx - 0.5 * W, yb + 0.03 * HH], [cx + 0.45 * W, yb], [cx + 0.4 * W, crown - 0.1 * HH], [cx - 0.45 * W, crown - 0.09 * HH]]
    : [...sagLine(cx, yb, 0.41 * W, 3 * u).reverse(), [cx - 0.38 * W, crown - 0.07 * HH], [cx, crown - 0.12 * HH], [cx + 0.38 * W, crown - 0.07 * HH]];
  const tp = R(c, pts);
  p.gradFill(tp, col, mul(col, [0.82, 0.8, 0.9]), light, 0.3);
  p.stroke(R(c, [[cx - 0.34 * W, crown - 0.02 * HH], [cx + 0.34 * W, crown - 0.02 * HH]]), 1.2 * u, mul(col, [0.7, 0.68, 0.8]));
  p.inkRing(tp, ow * 0.85, thick);
};

const gamcha = (c: HeadCtx) => {
  const { p, cx, u, HH, W, ow } = c, crown = c.crown, col = c.o.hatCol ?? RED;
  const yb = crown + 0.3 * HH, line = R(c, sagLine(cx, yb, 0.5 * W, 4 * u));
  p.band(line, col, 0.12 * HH, 1.2 * u);
  for (let i = 1; i < 8; i++) { const q = along(line, 9)[i]; p.stroke([[q[0], q[1] - 0.05 * HH], [q[0], q[1] + 0.05 * HH]], 1.1 * u, "#fff3e8"); }
  p.stroke(line, 1 * u, "#fff3e8");
  const s = c.facing || 1, k = R(c, [[cx + s * 0.5 * W, yb]])[0];
  p.poly([[k[0], k[1] - 5 * u], [k[0] + s * 16 * u, k[1] + 4 * u], [k[0] + s * 9 * u, k[1] + 9 * u]], col, ow * 0.5);
  p.poly([[k[0], k[1] - 2 * u], [k[0] + s * 8 * u, k[1] + 18 * u], [k[0] + s * 1 * u, k[1] + 17 * u]], col, ow * 0.5);
};

/** crowns: kirita (tall tapering), mukut (small three-lobed), tiara, lakshmi (spire + lotus lobes), kali (tall pointed
 *  arch), demon (spikes), kingcrown (Kerala dome with ear plates), lobed (ancient fan), band (gold fillet) */
const crownDraw = (c: HeadCtx, kind: string) => {
  const { p, o, cx, hc, H, u, light, thick, ow, HH, W } = c, crown = c.crown, gem = o.gem ?? RED, w0 = ow * 0.85;
  const pr = c.profile ? 0.82 : 1, ox = c.profile ? -5 * u : 0, X = cx + ox;
  const bandGems = (yb: number, wb: number, n: number, cols: string[]) => {
    const line = sagLine(X, yb, wb, 3 * u);
    p.clip(R(c, [...line, ...line.slice().reverse().map(([x, y]) => [x, y - 0.075 * HH] as P2)]), () => {});
    p.band(R(c, line.map(([x, y]) => [x, y - 0.035 * HH] as P2)), mul(GOLD, [0.92, 0.84, 0.8]), 0.06 * HH, 0.7 * u);
    gems(p, R(c, along(line.map(([x, y]) => [x, y - 0.035 * HH] as P2), n, 0.08, 0.92)), 2.1 * u, cols, 0.7 * u);
  };
  if (kind === "tiara") {
    const yb = crown + 0.17 * HH, line = sagLine(X, yb, 0.4 * W * pr, -4 * u);
    p.band(R(c, line), GOLD, 0.045 * HH, 0.9 * u);
    const pk = R(c, [[X - 0.07 * W, yb - 0.02 * HH], [X, yb - 0.17 * HH], [X + 0.07 * W, yb - 0.02 * HH]]);
    goldShape(p, pk, light, w0 * 0.7, thick);
    p.dot(R(c, [[X, yb - 0.07 * HH]])[0][0], R(c, [[X, yb - 0.07 * HH]])[0][1], 2.6 * u, gem);
    gems(p, R(c, along(line, 5, 0.15, 0.85)), 1.5 * u, [PEARL], 0.6 * u);
    return;
  }
  if (kind === "band") {
    const yb = crown + 0.24 * HH, line = sagLine(X, yb, 0.45 * W * pr, 4 * u);
    p.band(R(c, line), GOLD, 0.07 * HH, 1 * u);
    gems(p, R(c, along(line, 5, 0.12, 0.88)), 2 * u, [gem, "#2e9a63"], 0.7 * u);
    return;
  }
  let yb = crown + 0.24 * HH, wb = 0.43 * W * pr, ht = 0.6 * HH, shape: P2[] = [];
  const base = sagLine(X, yb, wb, 3 * u);
  if (kind === "kirita" || kind === "lakshmi") {
    ht = kind === "kirita" ? (o.build === "big" ? 0.6 : o.name === "vishnu" ? 0.74 : 0.64) * HH : 0.66 * HH;
    const wt = (kind === "kirita" ? 0.15 : 0.13) * W * pr;
    if (kind === "kirita") shape = [[X - wb, yb], [X - wb * 1.05, yb - 0.22 * ht], [X - wt * 1.4, yb - 0.82 * ht], [X - wt, yb - 0.92 * ht], [X, yb - ht], [X + wt, yb - 0.92 * ht], [X + wt * 1.4, yb - 0.82 * ht], [X + wb * 1.05, yb - 0.22 * ht], [X + wb, yb]];
    else shape = [[X - wb, yb], [X - wb * 1.12, yb - 0.3 * ht], [X - wb * 0.85, yb - 0.55 * ht], [X - wt * 1.6, yb - 0.5 * ht], [X - wt, yb - 0.9 * ht], [X, yb - ht], [X + wt, yb - 0.9 * ht], [X + wt * 1.6, yb - 0.5 * ht], [X + wb * 0.85, yb - 0.55 * ht], [X + wb * 1.12, yb - 0.3 * ht], [X + wb, yb]];
  } else if (kind === "mukut" || kind === "lobed") {
    ht = (kind === "mukut" ? 0.4 : 0.34) * HH; yb = crown + 0.26 * HH;
    const lob = kind === "lobed" ? 0.75 : 0.62;
    shape = [[X - wb, yb], [X - wb * 1.04, yb - 0.4 * ht], [X - wb * 0.95, yb - lob * ht], [X - wb * 0.6, yb - 0.48 * ht], [X - wb * 0.35, yb - 0.82 * ht], [X - 0.12 * W, yb - 0.6 * ht], [X, yb - ht], [X + 0.12 * W, yb - 0.6 * ht], [X + wb * 0.35, yb - 0.82 * ht], [X + wb * 0.6, yb - 0.48 * ht], [X + wb * 0.95, yb - lob * ht], [X + wb * 1.04, yb - 0.4 * ht], [X + wb, yb]];
  } else if (kind === "kali") {
    ht = 0.8 * HH; yb = crown + 0.17 * HH; wb = 0.45 * W * pr;
    shape = [[X - wb, yb], [X - wb * 1.06, yb - 0.3 * ht], [X - wb * 0.92, yb - 0.6 * ht], [X - wb * 0.5, yb - 0.86 * ht], [X, yb - ht], [X + wb * 0.5, yb - 0.86 * ht], [X + wb * 0.92, yb - 0.6 * ht], [X + wb * 1.06, yb - 0.3 * ht], [X + wb, yb]];
  } else if (kind === "demon") {
    ht = 0.42 * HH; yb = crown + 0.27 * HH;
    const sp = [0.55, 0.75, 1, 0.75, 0.55];
    shape = [[X - wb, yb], [X - wb, yb - 0.25 * ht]];
    sp.forEach((h, i) => { const x = X - wb + ((i + 0.5) * 2 * wb) / 5; shape.push([x - 0.06 * W, yb - 0.25 * ht], [x, yb - h * ht], [x + 0.06 * W, yb - 0.25 * ht]); });
    shape.push([X + wb, yb - 0.25 * ht], [X + wb, yb]);
  } else if (kind === "kingcrown") {
    ht = 0.66 * HH; wb = 0.45 * W * pr;
    shape = [[X - wb, yb], [X - wb * 1.08, yb - 0.3 * ht], [X - wb * 0.95, yb - 0.6 * ht], [X - wb * 0.55, yb - 0.86 * ht], [X - 0.07 * W, yb - 0.94 * ht], [X, yb - ht], [X + 0.07 * W, yb - 0.94 * ht], [X + wb * 0.55, yb - 0.86 * ht], [X + wb * 0.95, yb - 0.6 * ht], [X + wb * 1.08, yb - 0.3 * ht], [X + wb, yb]];
  }
  // ear plates / side wings behind the crown body
  if ((kind === "kingcrown" || kind === "kirita" || kind === "kali" || kind === "lakshmi") && !c.profile) for (const sd of [-1, 1]) {
    const big = kind === "kingcrown";
    const x0 = X + sd * wb * 0.95, y0 = yb - 0.02 * HH;
    const wing: P2[] = big
      ? [[x0, y0 - 0.12 * HH], [x0 + sd * 0.16 * W, y0 - 0.06 * HH], [x0 + sd * 0.2 * W, y0 + 0.14 * HH], [x0 + sd * 0.12 * W, y0 + 0.34 * HH], [x0 + sd * 0.02 * W, y0 + 0.3 * HH], [x0 - sd * 0.02 * W, y0 + 0.05 * HH]]
      : [[x0, y0 - 0.02 * HH], [x0 + sd * 0.12 * W, y0 - 0.16 * HH], [x0 + sd * 0.16 * W, y0 - 0.3 * HH], [x0 + sd * 0.08 * W, y0 - 0.22 * HH], [x0 + sd * 0.02 * W, y0 - 0.12 * HH]];
    const wp = R(c, spline(wing, 4, true));
    goldShape(p, wp, light, w0 * 0.75, thick);
    if (big) { const q = R(c, [[x0 + sd * 0.1 * W, y0 + 0.12 * HH]])[0]; p.dot(q[0], q[1], 3.4 * u, INK); p.dot(q[0], q[1], 2.6 * u, gem); }
  }
  if (!shape.length) return;
  const crownCol = kind === "demon" ? "#c39a2e" : GOLD;
  const body = R(c, cw(spline([...shape.slice(0, -1), ...base.slice(1, -1).reverse()].length ? [...shape, ...base.slice(1, -1).reverse()] : shape, 3, true)));
  p.gradFill(body, crownCol, mul(crownCol, SH_GOLD), light, 0.3);
  p.clip(body, () => {
    // base band with gems, upper bands, central jewel
    p.band(R(c, base.map(([x, y]) => [x, y - 0.03 * HH] as P2)), mul(crownCol, [0.9, 0.8, 0.74]), 0.08 * HH, 0.8 * u);
    gems(p, R(c, along(base.map(([x, y]) => [x, y - 0.035 * HH] as P2), kind === "demon" ? 5 : 7, 0.08, 0.92)), 2.1 * u, kind === "demon" ? [RED] : [gem, "#2e9a63", gem, "#3d6fd6"], 0.7 * u);
    if (kind === "kirita" || kind === "kingcrown" || kind === "lakshmi" || kind === "kali")
      for (const f of kind === "kali" ? [0.32, 0.55] : [0.45, 0.7]) {
        const y = yb - f * ht, wl = halfAt(shape, y, X) * 1.05;
        p.stroke(R(c, curve([X - wl, y + 2 * u], [X, y + 5 * u], [X + wl, y + 2 * u], 8)), 1.4 * u, mul(crownCol, [0.72, 0.6, 0.5]));
        if (kind !== "kali") gems(p, R(c, along(curve([X - wl, y + 2 * u], [X, y + 5 * u], [X + wl, y + 2 * u], 8), 5, 0.15, 0.85)), 1.3 * u, [PEARL], 0.5 * u);
      }
    if (kind === "kali") {
      const arch: P2[] = shape.map(([x, y]) => [X + (x - X) * 0.72, yb - 0.02 * HH + (y - yb) * 0.78]);
      p.stroke(R(c, arch), 2.4 * u, mul(GOLD, [0.75, 0.62, 0.52]));
      gems(p, R(c, along(arch, 9, 0.08, 0.92)), 1.6 * u, [PEARL, RED, "#2e9a63"], 0.5 * u);
    }
  });
  p.inkRing(body, w0, thick, 0.35);
  // the front jewel and the finial
  const jy = kind === "mukut" || kind === "lobed" ? yb - 0.45 * ht : kind === "demon" ? yb - 0.12 * ht : yb - 0.3 * ht;
  if (!c.profile) {
    const [jx, jy2] = R(c, [[X, jy]])[0];
    p.ell(jx, jy2, 6.5 * u, 8 * u, mul(GOLD, [0.95, 0.88, 0.8]), 1.3 * u);
    p.ell(jx, jy2 + u, 3.6 * u, 5 * u, kind === "demon" ? RED : gem, 0.9 * u);
  }
  if (kind !== "demon" && kind !== "lobed") {
    const [fx, fy] = R(c, [[X, yb - ht]])[0];
    p.ell(fx, fy - 3 * u, 4 * u, 4.5 * u, GOLD, 1.2 * u);
    p.poly(R(c, [[X - 2 * u, yb - ht - 6 * u], [X, yb - ht - 15 * u], [X + 2 * u, yb - ht - 6 * u]]), GOLD, 1.1 * u);
  }
};

/** beards: full (neat, Sikh), long (sage, pointed onto the chest), short (trimmed), split (Rajput side-swept) */
export const beardDraw = (c: HeadCtx, fx: number) => {
  const { p, o, hc, H, u, light, thick, ow, HH } = c, a = H.a, b = H.b, cx = c.cx;
  if (!o.beard) return;
  const col = o.beard, k = o.beardK ?? "full";
  const top = k === "long" ? -0.04 : 0.03;
  const lower = c.hp.filter(([, y]) => y > hc + top * HH);
  // outer: the lower head contour pushed out, with the chin pulled down
  const drop = k === "long" ? 0.55 : k === "full" ? 0.1 : k === "split" ? 0.08 : 0.05;
  const outer: P2[] = lower.map(([x, y]) => {
    const t = clamp((y - hc) / b, 0, 1), dx = (x - cx) * 1.04, dyy = (y - hc) * 1.04 + drop * HH * t ** 3;
    return [cx + dx, hc + dyy];
  });
  if (k === "long") {
    // narrow the long part to a soft point under the chin
    for (const q of outer) { const t = clamp((q[1] - (hc + b)) / (drop * HH), 0, 1); q[0] = fx + (q[0] - fx) * (1 - 0.75 * t); }
  }
  const iy = hc + top * HH;
  const inner: P2[] = k === "long"
    ? [[cx - 0.86 * a, iy], [fx - 17 * u, hc + 9 * u], [fx - 8 * u, hc + 13 * u], [fx, hc + 12 * u], [fx + 8 * u, hc + 13 * u], [fx + 17 * u, hc + 9 * u], [cx + 0.86 * a, iy]]
    : [[cx - 0.9 * a, iy], [cx - 0.6 * a, hc + 0.12 * HH], [fx - 16 * u, hc + 13 * u], [fx - 7 * u, hc + 14 * u], [fx, hc + 13 * u], [fx + 7 * u, hc + 14 * u], [fx + 16 * u, hc + 13 * u], [cx + 0.6 * a, hc + 0.12 * HH], [cx + 0.9 * a, iy]];
  // outer runs right -> down -> left (clockwise head order); close back through the mouth line from left to right
  const shape = R(c, cw([...outer, ...inner]));
  const sh = luma(col) > 0.7 ? mul(col, [0.86, 0.84, 0.92]) : mul(col, SH_CLOTH);
  p.gradFill(shape, col, sh, light, 0.25);
  if (k === "long") p.clip(shape, () => { for (const d of [-8, 0, 8]) p.stroke(R(c, curve([fx + d * u, hc + b * 0.9], [fx + d * 1.2 * u, hc + b + 0.2 * HH], [fx + d * 0.4 * u, hc + b + 0.45 * HH], 8)), 1.2 * u, mul(col, [0.72, 0.7, 0.8])); });
  else p.clip(shape, () => { for (const d of [-14, -5, 5, 14]) p.stroke(R(c, [[fx + d * u, hc + 26 * u], [fx + d * 1.1 * u, hc + 34 * u]]), 1.1 * u, mix(col, WHITE, 0.18)); });
  p.inkRing(shape, ow * 0.8, thick, 0.4);
};

/** moustache: thin (two tapers), big (thick, ends lifting), curl (Rajput handlebar curling up) */
export const stacheDraw = (c: HeadCtx, mx: number, cy: number, stout: boolean) => {
  const { p, o, u } = c;
  const col = o.moustache ?? o.beard;
  if (!col) return;
  const k = o.stache ?? (stout ? "big" : "thin");
  for (const s of [-1, 1]) {
    if (k === "thin") taper(p, [mx + s * 1.5 * u, cy + 12.5 * u], [mx + s * 15 * u, cy + 15 * u], 4.5 * u, 1.6 * u, col);
    else if (k === "big") taperPath(p, curve([mx + s * 1 * u, cy + 12 * u], [mx + s * 12 * u, cy + 15.5 * u], [mx + s * 21 * u, cy + 10 * u], 8), 7 * u, 1.8 * u, col);
    else taperPath(p, spline([[mx + s * 1 * u, cy + 12 * u], [mx + s * 12 * u, cy + 15.5 * u], [mx + s * 21 * u, cy + 10 * u], [mx + s * 21 * u, cy + 4 * u], [mx + s * 17.5 * u, cy + 5 * u]], 4), 7 * u, 1.4 * u, col);
  }
};

/** forehead and face jewellery: bindi, tilak, third eye, maang tikka, nath, earrings, glasses */
export const faceMarks = (c: HeadCtx, fx: number, eyeX: number) => {
  const { p, o, hc, H, u, HH } = c, a = H.a, cx = c.cx;
  const s = c.facing || 1;
  if (o.tikka) {
    const top: P2 = [fx, c.crown + 0.2 * HH], d: P2 = [fx, hc - 27 * u];
    p.stroke(R(c, [top, d]), 1.1 * u, GOLD_D);
    const q = R(c, [d])[0];
    p.ell(q[0], q[1] + 1.5 * u, 3.2 * u, 4 * u, GOLD, 1 * u); p.dot(q[0], q[1] + 1.5 * u, 1.8 * u, o.gem ?? RED);
  }
  if (o.thirdEye) {
    const q = R(c, [[fx, hc - 29.5 * u]])[0];
    p.ell(q[0], q[1], 3.2 * u, 5.4 * u, WHITE, 1.4 * u); p.dot(q[0], q[1] + 0.5 * u, 1.9 * u);
    const m = R(c, [[fx, hc - 22.5 * u]])[0];
    p.arc(m[0], m[1] - 2.6 * u, 4.8 * u, 3.4 * u, 20, 160, 1.7 * u, "#f4f6ff");
  }
  if (o.bindi && !o.thirdEye) {
    const q = R(c, [[fx, hc - 21 * u]])[0];
    if (o.bindiK === "crescent") { p.arc(q[0], q[1] - 3 * u, 4.2 * u, 3 * u, 20, 160, 1.9 * u, o.bindi); p.dot(q[0], q[1] + 1.4 * u, 1.3 * u, o.bindi); }
    else p.dot(q[0], q[1], (o.bindi === "#d4142b" && o.sindoor ? 4 : 3) * u, o.bindi);
  }
  if (o.tilak === "u") {
    const q = R(c, [[fx, hc - 24 * u]])[0];
    p.arc(q[0], q[1] - 6 * u, 3.6 * u, 6.5 * u, 10, 170, 1.8 * u, "#fffaf0");
    p.stroke([[q[0], q[1] - 7 * u], [q[0], q[1] + 0.5 * u]], 1.6 * u, "#e0282f");
  } else if (o.tilak === "dot") {
    const q = R(c, [[fx, hc - 22 * u]])[0];
    p.ell(q[0], q[1], 2 * u, 3.4 * u, "#e0282f", 0);
  } else if (o.tilak === "line") {
    const q = R(c, [[fx, hc - 23 * u]])[0];
    p.stroke([[q[0], q[1] - 6 * u], [q[0], q[1] + 2 * u]], 2 * u, SAFFRON);
  } else if (o.tilak === "ash") {
    for (const dy of [-24, -28, -32]) p.stroke(R(c, [[fx - 13 * u, hc + dy * u + 0.5 * u], [fx + 13 * u, hc + dy * u - 0.5 * u]]), 1.7 * u, "#fbfaf6");
    const q = R(c, [[fx, hc - 28 * u]])[0]; p.dot(q[0], q[1], 1.9 * u, "#e0282f");
  }
  if (o.nath && !c.profile) {
    const q = R(c, [[fx + s * 6 * u, hc + 9 * u]])[0];
    p.arc(q[0] + s * 2.5 * u, q[1] + 3 * u, 5 * u, 5.2 * u, 0, 360, 2.4 * u, INK);
    p.arc(q[0] + s * 2.5 * u, q[1] + 3 * u, 5 * u, 5.2 * u, 0, 360, 1.3 * u, GOLD);
    p.dot(q[0] + s * 2.5 * u, q[1] + 8.2 * u, 1.7 * u, PEARL);
  }
  if (o.earrings && !c.profile) for (const sd of [-1, 1]) {
    const q = R(c, [[cx + sd * 0.93 * a, hc + 0.2 * H.b]])[0];
    p.dot(q[0], q[1], 2.4 * u, INK); p.dot(q[0], q[1], 1.7 * u, o.earrings);
    p.ell(q[0], q[1] + 5.5 * u, 3.6 * u, 4 * u, o.earrings, 1 * u, 180, 360);
    p.ell(q[0], q[1] + 5.5 * u, 3.6 * u, 1.4 * u, o.earrings, 1 * u);
    p.dot(q[0], q[1] + 8.5 * u, 1.2 * u, PEARL);
  } else if (o.earrings && c.profile) {
    const q = R(c, [[cx - 0.05 * a, hc + 0.22 * H.b]])[0];
    p.dot(q[0], q[1], 2.4 * u, INK); p.dot(q[0], q[1], 1.7 * u, o.earrings); p.ell(q[0], q[1] + 5.5 * u, 3.6 * u, 4 * u, o.earrings, 1 * u, 180, 360);
  }
  if (o.glasses) {
    const ex = 13 * u;
    if (c.profile) { const q = R(c, [[eyeX, hc]])[0]; p.ell(q[0], q[1], 9 * u, 9 * u, null, 1.7 * u); p.stroke([[q[0] - 9 * u, q[1] - u], [cx - 0.55 * a, hc - 0.05 * H.b]], 1.4 * u); }
    else {
      for (const sd of [-1, 1]) { const q = R(c, [[eyeX + sd * ex, hc]])[0]; p.ell(q[0], q[1], 9.5 * u, 9.5 * u, null, 1.8 * u); }
      const l = R(c, [[eyeX - ex + 9.5 * u, hc - 1 * u], [eyeX, hc - 3 * u], [eyeX + ex - 9.5 * u, hc - 1 * u]]);
      p.stroke(l, 1.6 * u);
      for (const sd of [-1, 1]) p.stroke(R(c, [[eyeX + sd * (ex + 9.5 * u), hc - u], [cx + sd * 0.97 * a, hc - 3 * u]]), 1.4 * u);
    }
  }
};

/** monkey face patch: a pale muzzle over the lower face, nostril dots */
export const muzzleDraw = (c: HeadCtx, fx: number) => {
  const { p, o, hc, u, H } = c;
  const col = o.muzzle ?? "#fde3c0";
  // a pale heart-shaped face patch: two eye lobes joined to a round muzzle
  const patch = spline([[fx, hc - 0.32 * H.b], [fx + 0.42 * H.a, hc - 0.42 * H.b], [fx + 0.7 * H.a, hc - 0.05 * H.b], [fx + 0.66 * H.a, hc + 0.5 * H.b],
    [fx + 0.3 * H.a, hc + 0.86 * H.b], [fx - 0.3 * H.a, hc + 0.86 * H.b], [fx - 0.66 * H.a, hc + 0.5 * H.b], [fx - 0.7 * H.a, hc - 0.05 * H.b], [fx - 0.42 * H.a, hc - 0.42 * H.b]], 5, true);
  const m = R(c, patch);
  p.clip(R(c, c.hp), () => { p.gradFill(m, col, mul(col, SH_SKIN), c.light, 0.3); p.inkLine(m, 1.6 * u, c.thick, mix(c.skin, INK, 0.55)); });
  for (const sd of [-1, 1]) { const q = R(c, [[fx + sd * 3.5 * u, hc + 10 * u]])[0]; p.ell(q[0], q[1], 1.7 * u, 1.3 * u, INK, 0); }
};

// =====================================================================================================================
// BODY PARTS (front view)
// =====================================================================================================================
export type Leg = { hip: P2; knee: P2; foot: P2; up: number };
export type BodyCtx = {
  p: Pen; o: Outfit; W: number; HH: number; u: number; light: number; thick: number; ow: number; facing: number; seed: number;
  tcx: number; T: Blob; tp: P2[]; chin: number; torsoBot: number; hipY: number; sole: number; legs: Leg[]; pose: Pose; skin: string;
  seated: boolean; kneel: boolean;
};
/** x of a leg stroke at height y */
const legX = (L: Leg, y: number) => {
  if (y <= L.knee[1]) { const t = clamp((y - L.hip[1]) / Math.max(1, L.knee[1] - L.hip[1]), 0, 1); return L.hip[0] + (L.knee[0] - L.hip[0]) * t; }
  const t = clamp((y - L.knee[1]) / Math.max(1, L.foot[1] - L.knee[1]), 0, 1); return L.knee[0] + (L.foot[0] - L.knee[0]) * t;
};

/** lower garments around the legs: dhoti, long dhoti (gods' pitambar), shorts, nauvari, salwar, langot, skirt */
export const lowerFront = (c: BodyCtx) => {
  const { p, o, W, HH, u, light, thick, ow, tcx, torsoBot, hipY, sole, legs } = c;
  const k = o.lower;
  if (!k || k === "pants" || k === "saree" || k === "robe" || k === "churidar") return;
  const col = o.lowerCol ?? o.pants, border = o.border;
  if (c.seated) { lapFront(c, col, border); return; }
  const [Ll, Lr] = legs;
  const y0 = torsoBot - 0.3 * HH;
  const cfg = {
    dhoti: { hem: 0.3, out: 0.155, inn: 0.045, crotch: 0.36, thigh: 0.42 },
    longdhoti: { hem: 0.05, out: 0.13, inn: 0.035, crotch: 0.82, thigh: 0.4 },
    nauvari: { hem: 0.22, out: 0.15, inn: 0.04, crotch: 0.42, thigh: 0.42 },
    shorts: { hem: 0.66, out: 0.13, inn: 0.06, crotch: 0.12, thigh: 0.36 },
    langot: { hem: 0.86, out: 0.11, inn: 0.06, crotch: 0.03, thigh: 0.34 },
    salwar: { hem: 0.05, out: 0.15, inn: 0.04, crotch: 0.45, thigh: 0.44 },
    skirt: { hem: 0.06, out: 0.2, inn: -0.2, crotch: 1.0, thigh: 0.4 },
  }[k as "dhoti"] ?? { hem: 0.3, out: 0.155, inn: 0.045, crotch: 0.36, thigh: 0.42 };
  const legLen = sole - hipY;
  const hemOf = (L: Leg) => L.foot[1] - cfg.hem * legLen * (k === "shorts" || k === "langot" ? 1 : 1);
  const pts: P2[] = [];
  const side = (L: Leg, s: number) => {
    const hy = Math.min(hemOf(L), L.foot[1] - 2 * u), lx = legX(L, hy);
    return {
      waist: [tcx + s * 0.34 * W, y0] as P2,
      thigh: [tcx + s * cfg.thigh * W, hipY + 0.12 * HH] as P2,
      knee: [lx + s * (cfg.out + 0.03) * W, hipY + 0.5 * (hy - hipY)] as P2,
      hemO: [lx + s * cfg.out * W, hy] as P2,
      hemI: [lx - s * cfg.inn * W, hy - 0.01 * HH] as P2,
    };
  };
  const R0 = side(Lr, 1), L0 = side(Ll, -1);
  const crotchY = hipY + cfg.crotch * legLen;
  if (k === "skirt") {
    pts.push(R0.waist, R0.thigh, [tcx + 0.42 * W, R0.hemO[1]], [tcx, R0.hemO[1] + 0.015 * HH], [tcx - 0.42 * W, L0.hemO[1]], L0.thigh, L0.waist);
  } else {
    pts.push(R0.waist, R0.thigh, R0.knee, R0.hemO, R0.hemI, [tcx, crotchY], L0.hemI, L0.hemO, L0.knee, L0.thigh, L0.waist);
  }
  const sp = spline(pts, k === "shorts" || k === "langot" ? 3 : 5, true);
  p.gradFill(sp, col, shadowOf(col), light, 0.2);
  p.clip(sp, () => {
    const dk = luma(col) > 0.86 ? mul(col, [0.78, 0.76, 0.86]) : mul(col, [0.72, 0.72, 0.78]);
    if (k === "dhoti" || k === "nauvari" || k === "salwar") {
      p.stroke(curve([tcx, y0 + 0.05 * HH], [tcx + 2 * u, hipY + 0.15 * HH], [tcx, crotchY], 8), 1.4 * u, dk);
      for (const [L, s] of [[Ll, -1], [Lr, 1]] as const) {
        const hy = hemOf(L), lx = legX(L, hy);
        p.stroke(curve([tcx + s * 0.06 * W, crotchY - 0.06 * HH], [lx + s * 0.03 * W, hipY + 0.55 * (hy - hipY)], [lx + s * 0.1 * W, hy], 8), 1.3 * u, dk);
        p.stroke(curve([tcx + s * 0.2 * W, hipY + 0.05 * HH], [lx + s * 0.13 * W, hipY + 0.3 * (hy - hipY)], [lx + s * 0.16 * W, hipY + 0.6 * (hy - hipY)], 8), 1.2 * u, dk);
      }
    }
    if (k === "longdhoti" || k === "nauvari") {
      // the central pleat fan hanging between the legs
      const fan: P2[] = [[tcx - 0.05 * W, y0 + 0.05 * HH], [tcx + 0.05 * W, y0 + 0.05 * HH], [tcx + 0.11 * W, Math.max(R0.hemO[1], L0.hemO[1]) + 0.01 * HH], [tcx - 0.11 * W, Math.max(R0.hemO[1], L0.hemO[1]) + 0.01 * HH]];
      p.gradFill(fan, mix(col, WHITE, 0.08), shadowOf(col), light, 0.4);
      for (const t of [-0.6, -0.2, 0.2, 0.6]) p.stroke([[tcx + t * 0.05 * W, y0 + 0.08 * HH], [tcx + t * 0.11 * W, Math.max(R0.hemO[1], L0.hemO[1])]], 1.2 * u, dk);
      p.stroke([fan[1], fan[2]], 1.4 * u, INK); p.stroke([fan[0], fan[3]], 1.4 * u, INK);
      if (border) p.stroke([[tcx + 0.11 * W, fan[2][1] - 0.02 * HH], [tcx - 0.11 * W, fan[3][1] - 0.02 * HH]], 0.05 * HH, border);
    }
    if (border) for (const [L, s] of [[Ll, -1], [Lr, 1]] as const) {
      const S = s < 0 ? L0 : R0;
      p.stroke([[S.hemO[0] + s * 4 * u, S.hemO[1] + 2 * u], [S.hemI[0] - s * 4 * u, S.hemI[1] + 2 * u]], k === "nauvari" ? 0.1 * HH : 0.055 * HH, border);
      if (o.zari) p.stroke([[S.hemO[0] + s * 4 * u, S.hemO[1] - 0.06 * HH], [S.hemI[0] - s * 4 * u, S.hemI[1] - 0.06 * HH]], 1.2 * u, o.zari);
    }
    if (k === "skirt" && o.pattern === "dots") {
      // mirror-work / bandhani dots in staggered rows
      const hy = Math.max(R0.hemO[1], L0.hemO[1]);
      for (let r = 0, y = y0 + 0.12 * HH; y < hy - 0.1 * HH; r++, y += 9 * u) for (let x = tcx - 0.6 * W + (r % 2) * 4.5 * u; x < tcx + 0.6 * W; x += 9 * u) { p.dot(x, y, 1.9 * u, mul(col, [0.7, 0.7, 0.76])); p.dot(x, y, 1.3 * u, "#fffaf0"); }
    }
    if (k === "skirt" && border) {
      const hy = Math.max(R0.hemO[1], L0.hemO[1]);
      p.stroke([[tcx - 0.6 * W, hy - 0.02 * HH], [tcx + 0.6 * W, hy - 0.02 * HH]], 0.09 * HH, border);
      if (o.zari) p.stroke([[tcx - 0.6 * W, hy - 0.08 * HH], [tcx + 0.6 * W, hy - 0.08 * HH]], 1.3 * u, o.zari);
    }
  });
  p.inkRing(sp, ow * 0.9, thick, 0.4);
};

/** seated garments: a wide lap over the folded legs (dhoti, saree, robe), soles turned up for padmasana */
const lapFront = (c: BodyCtx, col: string, border?: string) => {
  const { p, o, W, HH, u, light, thick, ow, tcx, hipY, sole } = c;
  const top = hipY - 0.08 * HH, bot = sole - 0.02 * HH, wl = 0.66 * W;
  const pts: P2[] = [[tcx + 0.3 * W, top], [tcx + wl, bot - 0.16 * HH], [tcx + wl * 0.95, bot - 0.02 * HH], [tcx + 0.3 * W, bot], [tcx, bot - 0.03 * HH], [tcx - 0.3 * W, bot], [tcx - wl * 0.95, bot - 0.02 * HH], [tcx - wl, bot - 0.16 * HH], [tcx - 0.3 * W, top]];
  const sp = spline(pts, 5, true);
  p.gradFill(sp, col, shadowOf(col), light, 0.25);
  p.clip(sp, () => {
    const dk = mul(col, [0.74, 0.72, 0.8]);
    for (const s of [-1, 1]) p.stroke(curve([tcx + s * 0.1 * W, top + 0.08 * HH], [tcx + s * 0.38 * W, bot - 0.14 * HH], [tcx + s * 0.6 * W, bot - 0.08 * HH], 8), 1.3 * u, dk);
    if (border) p.stroke([[tcx - wl, bot - 0.03 * HH], [tcx + wl, bot - 0.03 * HH]], 0.06 * HH, border);
  });
  p.inkRing(sp, ow * 0.9, thick, 0.4);
  if (c.pose === "meditate") for (const s of [-1, 1]) {
    // upturned soles resting on the thighs
    const fx = tcx + s * 0.2 * W, fy = bot - 0.17 * HH;
    const foot = ellPts(fx, fy, 0.085 * W, 0.045 * HH, 0, 360, -s * 18);
    p.gradFill(foot, c.skin, mul(c.skin, SH_SKIN), light); p.inkRing(foot, ow * 0.6, thick, 0.3);
    p.ell(fx - s * 0.02 * W, fy, 0.04 * W, 0.022 * HH, mix(c.skin, "#e86e78", 0.25), 0, 0, 360, -s * 18);
  } else for (const s of [-1, 1]) {
    // crossed feet tucked in front: short ink strokes
    const fx = tcx + s * 0.14 * W, fy = bot - 0.02 * HH;
    p.stroke([[fx - s * 4 * u, fy], [fx + s * 12 * u, fy - 2 * u]], 7.5 * u, o.boots === INK ? INK : mix(o.boots, INK, 0.2));
  }
};

/** gaddi mattress (white, with a round bolster behind) or a pink lotus pedestal, drawn under / behind the figure */
export const baseDraw = (p: Pen, kind: "gaddi" | "lotus", cx: number, sole: number, W: number, HH: number, u: number, light: number, thick: number, ow: number, behind: boolean) => {
  if (kind === "gaddi") {
    if (behind) {
      const b = rrect(cx - 0.95 * W, sole - 0.72 * HH, cx + 0.95 * W, sole - 0.38 * HH, 0.16 * HH);
      p.gradFill(b, "#f4e9d0", mul("#f4e9d0", [0.84, 0.8, 0.86]), light); p.inkRing(b, ow * 0.85, thick);
      for (const s of [-1, 1]) p.ell(cx + s * 0.95 * W, sole - 0.55 * HH, 0.06 * W, 0.16 * HH, "#e0d2b2", ow * 0.6);
      return;
    }
    const m = rrect(cx - 1.1 * W, sole - 0.1 * HH, cx + 1.1 * W, sole + 0.06 * HH, 0.05 * HH);
    p.gradFill(m, "#fbf6ea", mul("#fbf6ea", [0.84, 0.8, 0.88]), light); p.inkRing(m, ow * 0.85, thick);
    p.stroke([[cx - 1.06 * W, sole - 0.06 * HH], [cx + 1.06 * W, sole - 0.06 * HH]], 1.6 * u, RED);
    return;
  }
  // lotus: two rows of petals around the feet
  const rows: [number, number, string][] = behind ? [[0.95, 0.12, "#e46f9b"]] : [[0.75, 0.0, LOTUS], [0.5, -0.03, "#f8b6cf"]];
  for (const [wr, dy, col] of rows) {
    const n = behind ? 9 : 7;
    for (let i = 0; i < n; i++) {
      const t = i / (n - 1) - 0.5, x = cx + t * 2 * wr * W, y = sole + dy * HH - (behind ? 0.1 * HH : 0);
      const ang = t * 70, pet = ellPts(x, y - 0.11 * HH, 0.11 * W, 0.17 * HH, 0, 360, ang);
      p.gradFill(pet, col, mul(col, [0.82, 0.7, 0.8]), light); p.inkRing(pet, ow * 0.6, thick, 0.3);
      p.stroke([[x, y - 0.02 * HH], [x + Math.sin(rad(ang)) * 0.15 * HH, y - 0.22 * HH]], 1.1 * u, mul(col, [0.75, 0.6, 0.72]));
    }
  }
  if (!behind) { const pad = ellPts(cx, sole + 0.05 * HH, 0.95 * W, 0.08 * HH); p.gradFill(pad, "#4c9a4a", mul("#4c9a4a", SH_CLOTH), light); p.inkRing(pad, ow * 0.7, thick); }
};

/** full-length body garments drawn instead of the torso bean: saree (bell + pallu), robe (sage / priest) */
export const sareeFront = (c: BodyCtx, dp: P2[]) => {
  const { p, o, W, HH, u, light, thick, ow, tcx, chin, facing } = c;
  const robe = o.lower === "robe";
  const col = o.lowerCol ?? o.dress ?? o.jacket, border = o.border ?? (robe ? undefined : GOLD);
  const top = chin - 0.2 * HH;
  let bot = -1e9;
  for (const q of dp) bot = Math.max(bot, q[1]);
  const D = { b: 0.5 * (bot - top) };
  p.gradFill(dp, col, shadowOf(col), light, 0.2);
  const blouse = o.blouse ?? o.jacket, palluCol = o.palluCol ?? col;
  const waistY = chin + 0.5 * HH;
  p.clip(dp, () => {
    if (!robe) {
      // blouse over the chest, then the skirt pleats and the hem border
      p.poly([[tcx - W, top], [tcx + W, top], [tcx + W, waistY - 0.05 * HH], [tcx - W, waistY - 0.05 * HH]], blouse, 0);
      p.gradFill([[tcx - W, top], [tcx + W, top], [tcx + W, waistY - 0.05 * HH], [tcx - W, waistY - 0.05 * HH]], blouse, shadowOf(blouse), light);
      p.stroke([[tcx - W, waistY - 0.05 * HH], [tcx + W, waistY - 0.05 * HH]], 1.4 * u, mul(blouse, [0.6, 0.6, 0.66]));
      if (!c.seated) {
        const pl = tcx - 0.06 * W * (facing || 1);
        for (let i = 0; i < 5; i++) { const x = pl + (i - 2) * 0.045 * W; p.stroke([[x, waistY + 0.32 * HH], [x + (i - 2) * 0.03 * W, bot]], 1.3 * u, mul(col, [0.74, 0.72, 0.8])); }
      }
    } else {
      // robe: the upper cloth over one shoulder, a fold line
      const s = facing || 1;
      p.stroke(curve([tcx - s * 0.3 * W, top + 0.18 * HH], [tcx + s * 0.05 * W, chin + 0.45 * HH], [tcx + s * 0.42 * W, chin + 0.85 * HH], 10), 1.6 * u, mul(col, [0.7, 0.68, 0.74]));
      if (o.trim) p.stroke(curve([tcx - s * 0.3 * W, top + 0.18 * HH], [tcx + s * 0.05 * W, chin + 0.45 * HH], [tcx + s * 0.42 * W, chin + 0.85 * HH], 10), 4 * u, o.trim);
    }
    if (border) {
      const hem = dp.filter(([, y]) => y > bot - 0.5 * D.b).sort((a2, b2) => a2[0] - b2[0]);
      if (hem.length > 2) { p.stroke(hem, 0.16 * HH, border); if (o.zari) p.stroke(hem.map(([x, y]) => [x, y - 0.085 * HH] as P2), 1.4 * u, o.zari); }
    }
    if (o.pattern === "check") {
      // Goan kunbi check: a fine white grid on the red cloth below the blouse
      p.clip([[tcx - W, waistY - 0.05 * HH], [tcx + W, waistY - 0.05 * HH], [tcx + W, bot + 10], [tcx - W, bot + 10]], () => {
        for (let x = tcx - W; x < tcx + W; x += 8 * u) p.stroke([[x, waistY - 0.05 * HH], [x, bot]], 1 * u, "#f6e9de");
        for (let y = waistY; y < bot; y += 8 * u) p.stroke([[tcx - W, y], [tcx + W, y]], 1 * u, "#f6e9de");
      });
    }
    if (!robe && o.pallu !== "none") palluFront(c, palluCol, waistY, top);
  });
  p.inkRing(dp, ow, thick);
  return dp;
};

/** pallu across the body: over the left shoulder (diagonal band), or spread over the front (seedha), clipped to the bell */
const palluFront = (c: BodyCtx, col: string, waistY: number, top: number) => {
  const { p, o, W, HH, u, light, tcx, chin } = c;
  const border = o.border ?? GOLD, kind = o.pallu ?? "shoulder";
  if (kind === "front") {
    const pts: P2[] = [[tcx - 0.55 * W, top], [tcx + 0.2 * W, top], [tcx + 0.62 * W, chin + 0.58 * HH], [tcx + 0.62 * W, chin + 1.15 * HH], [tcx - 0.3 * W, chin + 0.62 * HH], [tcx - 0.62 * W, chin + 0.3 * HH]];
    p.gradFill(pts, col, shadowOf(col), light, 0.3);
    p.stroke([[tcx + 0.62 * W, chin + 1.12 * HH], [tcx - 0.3 * W, chin + 0.59 * HH], [tcx - 0.62 * W, chin + 0.27 * HH]], 0.11 * HH, border);
    if (o.zari) p.stroke([[tcx + 0.62 * W, chin + 1.03 * HH], [tcx - 0.3 * W, chin + 0.5 * HH], [tcx - 0.62 * W, chin + 0.18 * HH]], 1.3 * u, o.zari);
    p.stroke([[tcx + 0.62 * W, chin + 1.18 * HH], [tcx - 0.3 * W, chin + 0.66 * HH], [tcx - 0.62 * W, chin + 0.34 * HH]], 1.6 * u, INK);
    return;
  }
  // diagonal from the wearer's right waist (screen left, low) to the left shoulder (screen right, high)
  const a: P2 = [tcx - 0.46 * W, waistY + 0.42 * HH], b: P2 = [tcx + 0.3 * W, top - 0.02 * HH];
  const dx = b[0] - a[0], dy = b[1] - a[1], l = Math.hypot(dx, dy), nx = -dy / l, ny = dx / l, hw = 0.14 * W;
  const band: P2[] = [[a[0] + nx * hw, a[1] + ny * hw], [b[0] + nx * hw * 1.2, b[1] + ny * hw * 1.2], [b[0] - nx * hw * 1.2, b[1] - ny * hw * 1.2], [a[0] - nx * hw, a[1] - ny * hw]];
  p.gradFill(band, col, shadowOf(col), light, 0.3);
  for (const sgn of [-1, 1]) {
    const off = sgn * (hw - 0.025 * W);
    p.stroke([[a[0] + nx * off, a[1] + ny * off], [b[0] + nx * off * 1.2, b[1] + ny * off * 1.2]], 0.05 * W, border);
    p.stroke([[a[0] + nx * sgn * hw, a[1] + ny * sgn * hw], [b[0] + nx * sgn * hw * 1.2, b[1] + ny * sgn * hw * 1.2]], 1.5 * u, INK);
  }
  if (o.zari) p.stroke([[a[0] + nx * (hw - 0.065 * W), a[1] + ny * (hw - 0.065 * W)], [b[0] + nx * (hw - 0.065 * W) * 1.2, b[1] + ny * (hw - 0.065 * W) * 1.2]], 1.1 * u, o.zari);
  // a few folds
  for (const t of [0.35, 0.6]) { const q = lerp2(a, b, t); p.stroke([[q[0] - nx * hw * 0.6, q[1] - ny * hw * 0.6], [q[0] + nx * hw * 0.4 + 6 * u, q[1] + ny * hw * 0.4 - 3 * u]], 1.1 * u, mul(col, [0.74, 0.72, 0.8])); }
};

/** the pallu end hanging behind the left shoulder (screen right), peeking past the arm; drawn before the body */
export const palluTail = (c: BodyCtx) => {
  const { p, o, W, HH, u, light, thick, ow, tcx, chin } = c;
  if (!(o.lower === "saree" || o.lower === "nauvari") || o.pallu === "none" || o.pallu === "front") return;
  const col = o.palluCol ?? o.lowerCol ?? o.jacket, border = o.border ?? GOLD;
  const x0 = tcx + 0.26 * W, y0 = chin - 0.02 * HH, len = c.seated ? 0.7 : 1.15;
  const pts: P2[] = [[x0 - 0.06 * W, y0], [x0 + 0.14 * W, y0 + 0.02 * HH], [x0 + 0.27 * W, y0 + len * HH], [x0 + 0.06 * W, y0 + (len + 0.04) * HH]];
  p.gradFill(pts, col, shadowOf(col), light, 0.2);
  p.clip(pts, () => { p.stroke([[x0 + 0.19 * W, y0], [x0 + 0.33 * W, y0 + len * HH]], 0.1 * W, border); p.stroke([[x0 + 0.1 * W, y0 + (len - 0.06) * HH], [x0 + 0.3 * W, y0 + (len - 0.08) * HH]], 0.06 * HH, border); });
  p.inkLine(pts, ow * 0.8, thick);
  for (let i = 0; i < 6; i++) { const q = lerp2([x0 + 0.06 * W, y0 + (len + 0.04) * HH], [x0 + 0.27 * W, y0 + len * HH], (i + 0.5) / 6); p.stroke([q, [q[0], q[1] + 5 * u]], 1.2 * u, border); }
};

/** angarkha / kediyu / frock / kameez skirt below the torso (drawn before the bean), kurta tail */
export const skirtFront = (c: BodyCtx): number | undefined => {
  const { p, o, W, HH, u, light, thick, ow, tcx, torsoBot, sole } = c;
  const t = o.top;
  if (c.seated || c.kneel && t !== "angarkha") return undefined;
  if (t !== "angarkha" && t !== "kediyu" && t !== "frock") return undefined;
  const col = o.jacket;
  let top = torsoBot - 0.3 * HH, hem = sole - 0.3 * HH, wTop = 0.37 * W, wHem = 0.56 * W;
  if (c.kneel) hem = sole - 0.02 * HH;
  if (t === "kediyu") { top = torsoBot - 0.34 * HH; hem = torsoBot + 0.1 * HH; wTop = 0.4 * W; wHem = 0.47 * W; }
  else if (t === "frock") { top = torsoBot - 0.18 * HH; hem = torsoBot + 0.42 * HH; wTop = 0.34 * W; wHem = 0.54 * W; }
  const big = o.build === "big" || o.build === "stout" ? 1.08 : 1;
  wTop *= big; wHem *= big;
  // gathered hem: shallow scallops for the frills, a straight hem for the angarkha
  const pts: P2[] = [[tcx + wTop, top], [tcx + wHem * 0.97, hem - 0.12 * HH]];
  const nS = t === "angarkha" ? 1 : 6;
  for (let i = 0; i <= nS; i++) { const x = tcx + wHem - (2 * wHem * i) / nS; pts.push([x, hem + (t === "angarkha" ? 0 : (i % 2 ? -0.008 : 0.012) * HH)]); }
  pts.push([tcx - wHem * 0.97, hem - 0.12 * HH], [tcx - wTop, top]);
  const sp = spline(pts, 4, true);
  p.gradFill(sp, col, shadowOf(col), light, 0.22);
  p.clip(sp, () => {
    const dk = luma(col) > 0.86 ? mul(col, [0.8, 0.78, 0.88]) : mul(col, [0.72, 0.72, 0.78]);
    const n = t === "angarkha" ? 4 : 5;
    for (let i = -n; i <= n; i++) p.stroke([[tcx + i * 0.06 * W, top + 0.06 * HH], [tcx + i * (wHem / n) * 0.95, hem]], 1.2 * u, dk);
    if (o.trim && t !== "kediyu") p.stroke([[tcx - wHem, hem - 0.035 * HH], [tcx + wHem, hem - 0.035 * HH]], 0.06 * HH, o.trim);
    if (t === "kediyu") p.stroke([[tcx - wHem, top + 0.012 * HH], [tcx + wHem, top + 0.012 * HH]], 0.035 * HH, o.trim ?? "#c83b4a");
  });
  p.inkRing(sp, ow * 0.9, thick, 0.4);
  return top + 0.02 * HH;
};

/** details on the torso bean (called inside its clip): placket, collar, buttons, kediyu yoke, angarkha closure,
 *  sacred thread, stole, necklace, waist belt, patka, armour of the gods */
export const torsoDetails = (c: BodyCtx) => {
  const { p, o, W, HH, u, tcx, chin, torsoBot, T, facing } = c;
  const t = o.top ?? "jacket", col = o.jacket, dk = luma(col) > 0.86 ? mul(col, [0.76, 0.74, 0.86]) : mul(col, [0.66, 0.66, 0.72]);
  const fx = tcx + 2 * u * facing;
  if (t === "kurta" || t === "kameez") {
    p.stroke([[fx, chin - 0.02 * HH], [fx, chin + 0.42 * HH]], 4.2 * u, o.trim ?? dk);
    p.stroke([[fx - 2.3 * u, chin], [fx - 2.3 * u, chin + 0.42 * HH]], 0.9 * u, mix(dk, INK, 0.3));
    for (let i = 0; i < 3; i++) { p.dot(fx, chin + (0.1 + i * 0.12) * HH, 1.9 * u, INK); p.dot(fx, chin + (0.1 + i * 0.12) * HH, 1.3 * u, o.buttons ?? GOLD); }
  } else if (t === "shirt") {
    for (const s of [-1, 1]) p.poly([[fx, chin + 0.06 * HH], [fx + s * 0.16 * W, chin - 0.02 * HH], [fx + s * 0.14 * W, chin + 0.1 * HH]], mix(col, WHITE, 0.25), 1.2 * u);
    for (let i = 0; i < 3; i++) { p.dot(fx, chin + (0.18 + i * 0.16) * HH, 2.2 * u, INK); p.dot(fx, chin + (0.18 + i * 0.16) * HH, 1.5 * u, o.buttons ?? WHITE); }
    p.stroke([[fx, chin + 0.06 * HH], [fx, torsoBot]], 1 * u, dk);
  } else if (t === "kediyu") {
    const y = chin + 0.12 * HH;
    p.stroke(curve([tcx - 0.42 * W, y - 0.05 * HH], [tcx, y + 0.16 * HH], [tcx + 0.42 * W, y - 0.05 * HH], 12), 0.07 * HH, o.trim ?? "#c83b4a");
    gems(p, along(curve([tcx - 0.4 * W, y - 0.05 * HH], [tcx, y + 0.16 * HH], [tcx + 0.4 * W, y - 0.05 * HH], 12), 9, 0.05, 0.95), 1.4 * u, [YELLOW, "#2e8b57", "#3d6fd6"], 0.5 * u);
    for (let i = 0; i < 3; i++) { p.dot(fx, chin + (0.36 + i * 0.12) * HH, 1.9 * u, INK); p.dot(fx, chin + (0.36 + i * 0.12) * HH, 1.3 * u, GOLD); }
  } else if (t === "angarkha") {
    const s = facing || 1;
    const cl = curve([tcx + s * 0.05 * W, chin - 0.02 * HH], [tcx - s * 0.08 * W, chin + 0.3 * HH], [tcx - s * 0.36 * W, chin + 0.5 * HH], 10);
    p.stroke(cl, 3 * u, o.trim ?? GOLD); p.stroke(cl.map(([x, y]) => [x + s * 2.2 * u, y + 1 * u] as P2), 0.9 * u, INK);
    for (const q of along(cl, 3, 0.35, 0.85)) { p.stroke([q, [q[0] - s * 3 * u, q[1] + 9 * u]], 1.2 * u, o.trim ?? GOLD); p.dot(q[0] - s * 3 * u, q[1] + 10 * u, 1.4 * u, o.trim ?? GOLD); }
  } else if (t === "vest") {
    const inner = o.trim ?? "#f4efe2";
    p.poly([[fx - 0.05 * W, chin - 0.1 * HH], [fx + 0.05 * W, chin - 0.1 * HH], [fx + 0.09 * W, torsoBot + 0.1 * HH], [fx - 0.09 * W, torsoBot + 0.1 * HH]], inner, 1.3 * u);
    for (let i = 0; i < 3; i++) p.dot(fx + 0.09 * W, chin + (0.2 + i * 0.16) * HH, 1.6 * u, GOLD);
  } else if (t === "frock") {
    p.stroke([[tcx - W, chin + 0.42 * HH], [tcx + W, chin + 0.42 * HH]], 0.05 * HH, o.trim ?? WHITE);
  } else if (t === "jacket" && !o.dress && !o.belt && !o.sash && !o.rifle) {
    for (let i = 0; i < 4; i++) { const y = chin + 0.12 * HH + i * 0.2 * HH; p.dot(fx, y, 3 * u, INK); p.dot(fx, y, 2.2 * u, o.buttons ?? shade(col, 0.7)); }
  }
  // sacred thread: from the left shoulder (screen right) to the right hip (screen left)
  if (o.thread) {
    const pts = curve([tcx + 0.62 * T.a, chin - 0.06 * HH], [tcx + 0.02 * W, chin + 0.62 * HH], [tcx - 0.86 * T.a, torsoBot - 0.05 * HH], 12);
    p.stroke(pts, 2.4 * u, INK); p.stroke(pts, 1.3 * u, "#fff7e2");
  }
  // stole / uttariya / dupatta
  if (o.stole) {
    const sc = o.stole, k = o.stoleK ?? "shoulders";
    if (k === "cross") {
      const a: P2 = [tcx + 0.9 * T.a, chin - 0.08 * HH], b: P2 = [tcx - 0.95 * T.a, torsoBot - 0.18 * HH];
      p.band([a, lerp2(a, b, 0.5), b], sc, 0.14 * W, 0.8 * u, "round");
      for (const f of [0.3, 0.6]) { const q = lerp2(a, b, f); p.stroke([[q[0] - 5 * u, q[1] - 7 * u], [q[0] + 6 * u, q[1] + 3 * u]], 1.1 * u, mul(sc, [0.7, 0.7, 0.76])); }
    } else if (k === "dupatta") {
      // a wide dupatta / odhni across the chest from the right hip to the left shoulder, zari edges, mirror dots
      const a: P2 = [tcx - 0.95 * T.a, torsoBot - 0.05 * HH], b: P2 = [tcx + 0.85 * T.a, chin - 0.1 * HH];
      const dx = b[0] - a[0], dy = b[1] - a[1], l = Math.hypot(dx, dy), nx = -dy / l, ny = dx / l, hw = 0.12 * W;
      p.poly([[a[0] + nx * hw, a[1] + ny * hw], [b[0] + nx * hw, b[1] + ny * hw], [b[0] - nx * hw, b[1] - ny * hw], [a[0] - nx * hw, a[1] - ny * hw]], sc, 0);
      for (const sg of [-1, 1]) { p.stroke([[a[0] + nx * sg * hw, a[1] + ny * sg * hw], [b[0] + nx * sg * hw, b[1] + ny * sg * hw]], 2.6 * u, GOLD); p.stroke([[a[0] + nx * sg * (hw + 1.4 * u), a[1] + ny * sg * (hw + 1.4 * u)], [b[0] + nx * sg * (hw + 1.4 * u), b[1] + ny * sg * (hw + 1.4 * u)]], 1 * u, INK); }
      for (const q of along([a, b], 6, 0.1, 0.9)) p.dot(q[0], q[1], 1.6 * u, "#fffaf0");
    } else if (k === "gamcha") {
      const pts = curve([tcx - 0.95 * T.a, chin - 0.04 * HH], [tcx, chin + 0.22 * HH], [tcx + 0.95 * T.a, chin - 0.04 * HH], 12);
      p.band(pts, sc, 0.08 * W, 0.8 * u); for (const q of along(pts, 6, 0.1, 0.9)) p.stroke([[q[0], q[1] - 3 * u], [q[0], q[1] + 3 * u]], 1 * u, "#fff3e8");
    } else {
      const pts = curve([tcx - 0.98 * T.a, chin - 0.02 * HH], [tcx, chin + 0.3 * HH], [tcx + 0.98 * T.a, chin - 0.02 * HH], 14);
      p.band(pts, sc, 0.09 * W, 0.8 * u);
      if (o.zari) p.stroke(pts.map(([x, y]) => [x, y + 0.035 * W] as P2), 1 * u, o.zari);
    }
  }
  // waist: gold kamarbandh or a cloth patka
  if (o.waist) {
    const y = torsoBot - 0.1 * HH, line: P2[] = [[tcx - 1.3 * T.a, y], [tcx, y + 0.03 * HH], [tcx + 1.3 * T.a, y]];
    p.band(curve(line[0], line[1], line[2], 10), o.waist, 0.07 * HH, 0.9 * u);
    gems(p, along(curve(line[0], line[1], line[2], 10), 5, 0.2, 0.8), 1.7 * u, [o.gem ?? RED, "#2e9a63"], 0.6 * u);
  }
  if (o.patka && o.top !== "angarkha" && o.top !== "kediyu" && o.top !== "frock") {
    const y = torsoBot - 0.14 * HH;
    p.band(curve([tcx - 1.3 * T.a, y], [tcx, y + 0.04 * HH], [tcx + 1.3 * T.a, y], 10), o.patka, 0.1 * HH, 0.9 * u);
    p.stroke(curve([tcx - 1.3 * T.a, y - 0.035 * HH], [tcx, y + 0.005 * HH], [tcx + 1.3 * T.a, y - 0.035 * HH], 10), 1.1 * u, mix(o.patka, GOLD, 0.6));
  }
  // necklaces
  const nk = o.necklace;
  if (nk) {
    const arc = (dy: number, wk = 0.62) => curve([tcx - wk * T.a, chin - 0.03 * HH], [tcx + u * facing, chin + dy * HH], [tcx + wk * T.a, chin - 0.03 * HH], 16);
    if (nk === "chain") p.band(arc(0.2), GOLD, 1.5 * u, 0.6 * u, "round");
    else if (nk === "mangal") { const a2 = arc(0.24); p.stroke(a2, 2.2 * u, "#1b1420"); gems(p, along(a2, 10, 0.1, 0.9), 0.9 * u, [GOLD], 0); const q = a2[8]; p.ell(q[0], q[1] + 3 * u, 3 * u, 3.6 * u, GOLD, 0.9 * u); }
    else if (nk === "pearl") { gems(p, along(arc(0.22), 13, 0.05, 0.95), 1.9 * u, [PEARL], 0.6 * u); gems(p, along(arc(0.33, 0.72), 15, 0.05, 0.95), 1.9 * u, [PEARL], 0.6 * u); const q = arc(0.33, 0.72)[8]; p.ell(q[0], q[1] + 4 * u, 3.4 * u, 4.4 * u, o.gem ?? "#2e9a63", 1 * u); }
    else if (nk === "rudraksha") gems(p, along(arc(0.4, 0.7), 14, 0.04, 0.96), 2.3 * u, ["#7a3b1f"], 0.6 * u);
    else {
      p.band(arc(0.16, 0.6), GOLD, 3.2 * u, 0.8 * u, "round");
      gems(p, along(arc(0.16, 0.6), 7, 0.15, 0.85), 1.3 * u, [o.gem ?? RED], 0.4 * u);
      const q = arc(0.16, 0.6)[8];
      p.poly([[q[0] - 4 * u, q[1]], [q[0] + 4 * u, q[1]], [q[0], q[1] + 9 * u]], GOLD, 1 * u); p.dot(q[0], q[1] + 3 * u, 1.7 * u, o.gem ?? RED);
      if (nk === "gold3") { p.band(arc(0.3, 0.72), GOLD, 2.4 * u, 0.7 * u, "round"); p.band(arc(0.44, 0.8), GOLD, 2 * u, 0.7 * u, "round"); gems(p, along(arc(0.44, 0.8), 9, 0.1, 0.9), 1.2 * u, ["#2e9a63", RED], 0.4 * u); }
    }
  }
};

/** long flower garlands and the small skull garland, over the torso and the lower garment */
export const garlandFront = (c: BodyCtx) => {
  const { p, o, W, HH, u, tcx, chin, torsoBot, T } = c;
  if (o.garland) {
    const g = o.garland, long = g === "vanamala" || g === "hibiscus";
    const depth = long ? (c.seated ? 0.75 : 1.32) : 0.62;
    const pts = curve([tcx - 0.7 * T.a, chin - 0.02 * HH], [tcx + u * (c.facing || 0), chin + depth * HH], [tcx + 0.7 * T.a, chin - 0.02 * HH], 24);
    if (g === "hibiscus") {
      for (const [i, q] of along(pts, 9, 0.06, 0.94).entries()) {
        if (i % 2 === 0) { for (let k = 0; k < 5; k++) { const a = rad(k * 72 + i * 20); p.ell(q[0] + Math.cos(a) * 5.4 * u, q[1] + Math.sin(a) * 5.4 * u, 5.8 * u, 4.3 * u, HIBISCUS, 1 * u, 0, 360, k * 72 + i * 20); } p.dot(q[0], q[1], 2.6 * u, YELLOW); p.stroke([[q[0], q[1]], [q[0] + 4 * u, q[1] - 6 * u]], 1.1 * u, "#ffd84a"); }
        else { p.ell(q[0], q[1], 4 * u, 2.4 * u, LEAF, 0.8 * u, 0, 360, 40); }
      }
    } else {
      const cols = g === "marigold" ? [MARIGOLD, YELLOW] : g === "jasmine" ? ["#fffdf4", "#fffdf4"] : [MARIGOLD, "#e64a7a", YELLOW, "#ffffff"];
      const n = long ? 26 : 16;
      along(pts, n, 0.02, 0.98).forEach((q, i) => {
        if (g === "vanamala" && i % 4 === 3) { p.ell(q[0], q[1], 3.6 * u, 2.2 * u, LEAF, 0.8 * u, 0, 360, 50 * (i % 2 ? 1 : -1)); return; }
        p.dot(q[0], q[1], 3.5 * u, INK); p.dot(q[0], q[1], 2.7 * u, cols[i % cols.length]);
        p.dot(q[0] - 0.8 * u, q[1] - 0.8 * u, 0.9 * u, mix(cols[i % cols.length], WHITE, 0.35));
      });
    }
  }
  if (o.skulls) {
    const pts = curve([tcx - 0.62 * T.a, chin - 0.01 * HH], [tcx, chin + 0.5 * HH], [tcx + 0.62 * T.a, chin - 0.01 * HH], 16);
    along(pts, 7, 0.12, 0.88).forEach((q) => {
      p.ell(q[0], q[1], 4.6 * u, 4.2 * u, "#f3f0f7", 1 * u);
      p.poly([[q[0] - 2.6 * u, q[1] + 2.6 * u], [q[0] + 2.6 * u, q[1] + 2.6 * u], [q[0] + 2 * u, q[1] + 5.4 * u], [q[0] - 2 * u, q[1] + 5.4 * u]], "#f3f0f7", 1 * u);
      p.dot(q[0] - 1.8 * u, q[1] + 0.3 * u, 1.2 * u); p.dot(q[0] + 1.8 * u, q[1] + 0.3 * u, 1.2 * u);
    });
  }
  void torsoBot; void W;
};

/** jewellery on an arm stroke: bangles near the wrist, armlet on the upper arm, kara (steel), shakha-pola */
export const armJewels = (p: Pen, o: Outfit, arm: [P2, P2, P2], u: number) => {
  const [S, E, Hd] = arm;
  const ring = (a: P2, b: P2, t: number, col: string, w: number, len: number) => {
    const q = lerp2(a, b, t), dx = b[0] - a[0], dy = b[1] - a[1], l = Math.hypot(dx, dy) || 1, nx = -dy / l, ny = dx / l;
    p.stroke([[q[0] - nx * len, q[1] - ny * len], [q[0] + nx * len, q[1] + ny * len]], w + 1.2 * u, INK);
    p.stroke([[q[0] - nx * len, q[1] - ny * len], [q[0] + nx * len, q[1] + ny * len]], w, col);
  };
  if (o.armlets) ring(S, E, 0.45, GOLD, 2.6 * u, 3.6 * u);
  if (o.kara) ring(E, Hd, 0.74, "#cfd5de", 2.6 * u, 3.6 * u);
  if (o.bangles === "shakha") { ring(E, Hd, 0.68, "#fbf8f0", 2.6 * u, 3.6 * u); ring(E, Hd, 0.8, "#d4142b", 2.4 * u, 3.5 * u); }
  else if (o.bangles) for (const t of [0.66, 0.74, 0.82]) ring(E, Hd, t, o.bangles, 1.5 * u, 3.4 * u);
};

// =====================================================================================================================
// HAND PROPS
// =====================================================================================================================
export type HeldOpt = { k?: number; ang?: number; side?: number; showFx?: boolean; cord?: number; light?: number; scale?: number; len?: number };
export type Anchors = { flame?: P2[]; tip?: P2 };

/** small static flame for review sheets only (the film adds animated flame fx at handPos().flame) */
export const sheetFlame = (p: Pen, x: number, y: number, u: number) => {
  p.poly(spline([[x, y - 13 * u], [x + 4 * u, y - 4 * u], [x + 3 * u, y + 1 * u], [x, y + 2.5 * u], [x - 3 * u, y + 1 * u], [x - 4 * u, y - 4 * u]], 4, true), "#ffcf3a", 1 * u);
  p.poly(spline([[x, y - 6 * u], [x + 2 * u, y - 1 * u], [x, y + 1.5 * u], [x - 2 * u, y - 1 * u]], 3, true), "#fff6d0", 0);
};

/** clay diya in the palm(s): almond bowl with a spout; returns the flame point (wick tip) */
export const diya = (p: Pen, x: number, y: number, u: number, light: number, s = 1, scale = 1, showFx = false): P2 => {
  const k = scale * u;
  const bowl: P2[] = spline([[x - 12 * k * s, y - 7 * k], [x - 2 * k * s, y - 8.5 * k], [x + 9 * k * s, y - 9 * k], [x + 16 * k * s, y - 13 * k], [x + 12 * k * s, y - 5 * k], [x + 4 * k * s, y + 0.5 * k], [x - 7 * k * s, y], [x - 12.5 * k * s, y - 4 * k]], 4, true);
  p.gradFill(bowl, CLAY, mul(CLAY, [0.7, 0.62, 0.62]), light, 0.25);
  p.ell(x - 1 * k * s, y - 7.6 * k, 9.5 * k, 2.2 * k, "#6e2b14", 0);
  p.inkRing(bowl, 2.4 * k, light + Math.PI, 0.35);
  p.stroke([[x - 9 * k * s, y - 4 * k], [x + 6 * k * s, y - 3 * k]], 0.9 * k, mul(CLAY, [0.78, 0.7, 0.7]));
  const f: P2 = [x + 14.5 * k * s, y - 15.5 * k];
  p.stroke([[x + 12.5 * k * s, y - 11.5 * k], f], 1.6 * k, "#f6ead2");
  if (showFx) sheetFlame(p, f[0], f[1] - 1 * k, k);
  return f;
};

/** per-prop size multipliers: small props are drawn a little larger than life so they read on a phone */
const HELD_SCALE: Partial<Record<Held, number>> = { jhari: 1.5, kandil: 1.4, lotus: 1.25, conch: 1.25, diya: 1.12, thali: 1.06, lamp: 1.25, mace: 1.1, kamandalu: 1.2, bless: 1.0 };
export const drawHeld = (p: Pen, kind: Held, x: number, y: number, u0: number, o: HeldOpt = {}): Anchors => {
  const u = u0 * (o.scale ?? HELD_SCALE[kind] ?? 1);
  const light = o.light ?? rad(-120), th = Math.atan2(-Math.sin(light) + 0.8, -Math.cos(light));
  const s = o.side ?? 1, k = o.k ?? 0;
  switch (kind) {
    case "diya": return { flame: [diya(p, x - 2 * u * s, y + 1 * u, u, light, s, 1, o.showFx)] };
    case "thali": {
      const cx2 = x - 4 * u * s, cy2 = y - 3 * u;
      p.ell(cx2, cy2 + 1.6 * u, 23 * u, 7 * u, mul(GOLD, SH_GOLD), 0);
      p.ell(cx2, cy2, 23 * u, 6.6 * u, GOLD, 1.8 * u);
      p.ell(cx2, cy2, 18 * u, 4.6 * u, mul(GOLD, [0.92, 0.84, 0.78]), 0.9 * u);
      p.ell(cx2 - 11 * u, cy2 - 1 * u, 4.4 * u, 2.8 * u, "#d4142b", 0.9 * u);
      p.ell(cx2 - 4 * u, cy2 + 1 * u, 3.6 * u, 2.2 * u, "#fff3d6", 0.9 * u);
      for (const [dx, dy, col] of [[9, -1, MARIGOLD], [13, 1, YELLOW], [7, 2, MARIGOLD]] as [number, number, string][]) { p.dot(cx2 + dx * u, cy2 + dy * u, 2.6 * u, INK); p.dot(cx2 + dx * u, cy2 + dy * u, 2 * u, col); }
      const f = diya(p, cx2 + 1 * u, cy2 - 0.5 * u, u, light, 1, 0.62, o.showFx);
      return { flame: [f] };
    }
    case "sparkler": {
      const a = rad(-66), L = 92 * u, tip: P2 = [x + Math.cos(a) * L * s, y + Math.sin(a) * L];
      p.stroke([[x, y + 4 * u], tip], 2.6 * u, "#8d8a96");
      p.stroke([lerp2([x, y], tip, 0.4), tip], 5 * u, "#5d5866");
      p.stroke([lerp2([x, y], tip, 0.4), tip], 2 * u, "#8a8494");
      return { tip };
    }
    case "bow": {
      const top: P2 = [x + 3 * u * s, y - 78 * u], bot: P2 = [x + 3 * u * s, y + 70 * u];
      const limb = spline([top, [x + 13 * u * s, y - 66 * u], [x + 8 * u * s, y - 30 * u], [x - 3 * u * s, y], [x + 8 * u * s, y + 28 * u], [x + 13 * u * s, y + 58 * u], bot], 5);
      p.stroke([top, bot], 1.3 * u, "#efe6d0");
      p.band(limb, "#8a4b22", 3.6 * u, 0.9 * u, "round");
      for (const q of [top, bot]) p.dot(q[0], q[1], 3 * u, GOLD);
      p.band([[x - 2 * u * s, y - 7 * u], [x - 2 * u * s, y + 7 * u]], GOLD, 4.4 * u, 0.8 * u);
      return {};
    }
    case "flute": {
      const a = rad(o.ang ?? -8), L = 54 * u, e: P2 = [x + Math.cos(a) * L * s, y + Math.sin(a) * L], b0: P2 = [x - Math.cos(a) * 14 * u * s, y - Math.sin(a) * 14 * u];
      p.band([b0, e], "#d6a35a", 3.6 * u, 0.9 * u, "round");
      for (const t of [0.35, 0.5, 0.62, 0.74]) { const q = lerp2(b0, e, t); p.dot(q[0], q[1], 0.9 * u, INK); }
      for (const t of [0.12, 0.92]) { const q = lerp2(b0, e, t); p.stroke([[q[0] - 0.5 * u, q[1] - 2.2 * u], [q[0] + 0.5 * u, q[1] + 2.2 * u]], 1.2 * u, RED); }
      const q = lerp2(b0, e, 0.92);
      p.stroke(curve(q, [q[0] + 3 * u * s, q[1] + 9 * u], [q[0] + 1 * u * s, q[1] + 16 * u], 6), 1.2 * u, RED);
      p.ell(q[0] + 1 * u * s, q[1] + 18 * u, 2 * u, 3.5 * u, RED, 0.8 * u);
      return {};
    }
    case "chakra": {
      const cx2 = x, cy2 = y - 26 * u, r = 17 * u, sp = (o.k ?? 0) * Math.PI * 2;
      p.stroke([[x, y - 2 * u], [x, cy2 + 2 * u]], 2.6 * u, INK);
      const teeth: P2[] = [];
      for (let i = 0; i < 32; i++) { const a = sp + (i * Math.PI) / 16, rr = i % 2 ? r : r * 1.28; teeth.push([cx2 + Math.cos(a) * rr, cy2 + Math.sin(a) * rr]); }
      p.poly(teeth, "#ffb43a", 1.4 * u);
      p.ell(cx2, cy2, r * 0.82, r * 0.82, "#ffd56a", 1.2 * u);
      for (let i = 0; i < 8; i++) { const a = sp + (i * Math.PI) / 4; p.stroke([[cx2 + Math.cos(a) * r * 0.25, cy2 + Math.sin(a) * r * 0.25], [cx2 + Math.cos(a) * r * 0.78, cy2 + Math.sin(a) * r * 0.78]], 1.2 * u, "#d9822b"); }
      p.ell(cx2, cy2, r * 0.28, r * 0.28, "#ff8a1f", 1 * u);
      return { tip: [cx2, cy2] };
    }
    case "mace": {
      const a = rad(o.ang ?? -90), L = 50 * u, hd: P2 = [x + Math.cos(a) * L, y + Math.sin(a) * L], b0: P2 = [x - Math.cos(a) * 10 * u, y - Math.sin(a) * 10 * u];
      p.band([b0, hd], GOLD_D, 4 * u, 0.9 * u, "round");
      for (const t of [0.25, 0.55]) { const q = lerp2(b0, hd, t); p.dot(q[0], q[1], 3 * u, GOLD); }
      const head = ellPts(hd[0] + Math.cos(a) * 9 * u, hd[1] + Math.sin(a) * 9 * u, 15 * u, 15 * u);
      p.gradFill(head, GOLD, mul(GOLD, SH_GOLD), light, 0.3); p.inkRing(head, 2.2 * u, th, 0.35);
      const hc2 = centroid(head);
      for (const d of [-7, 0, 7]) p.arc(hc2[0] + d * u, hc2[1], 3 * u + Math.abs(d) * 0.1 * u, 13 * u, 270, 450, 1.1 * u, GOLD_D);
      p.dot(hc2[0] + Math.cos(a) * 16 * u, hc2[1] + Math.sin(a) * 16 * u, 3.4 * u, INK); p.dot(hc2[0] + Math.cos(a) * 16 * u, hc2[1] + Math.sin(a) * 16 * u, 2.4 * u, GOLD);
      return {};
    }
    case "umbrella": {
      // chhatri: a palm-leaf parasol, shaft leaning by ang (deg) about the grip so the canopy can sit over the head
      const L = o.len ?? 74 * u, tl = rad(o.ang ?? 0), Rg = (pts: P2[]) => rotPts(pts, tl, x, y);
      const top: P2 = [x, y - L], hw = 46 * u;
      p.stroke(Rg([[x, y + 6 * u], top]), 2.4 * u, "#6b4423");
      const can: P2[] = [];
      for (let i = 0; i <= 20; i++) { const a = rad(180 + (180 * i) / 20); can.push([top[0] + hw * Math.cos(a), top[1] + 24 * u + 26 * u * Math.sin(a)]); }
      for (let i = 0; i <= 10; i++) can.push([top[0] + hw - (2 * hw * i) / 10, top[1] + 24 * u + (i % 2 ? 4.5 * u : 0)]);
      const rc = Rg(can);
      p.gradFill(rc, "#f3c95a", mul("#f3c95a", SH_CLOTH), light, 0.3); p.inkRing(rc, 2.6 * u, th, 0.35);
      for (let i = 1; i < 10; i++) p.stroke(Rg([[top[0], top[1] - 1 * u], [top[0] - hw + (2 * hw * i) / 10, top[1] + 24 * u]]), 1.1 * u, "#b8862a");
      p.stroke(Rg([[top[0] - hw + 3 * u, top[1] + 21 * u], [top[0] + hw - 3 * u, top[1] + 21 * u]]), 1.6 * u, "#d4283a");
      const kn = Rg([[top[0], top[1] - 3 * u]])[0]; p.dot(kn[0], kn[1], 3.4 * u, INK); p.dot(kn[0], kn[1], 2.5 * u, GOLD);
      return {};
    }

    case "kamandalu": {
      const bx = x, by = y + 18 * u;
      p.arc(bx, by - 6 * u, 9 * u, 12 * u, 180, 360, 3.4 * u, INK); p.arc(bx, by - 6 * u, 9 * u, 12 * u, 180, 360, 1.8 * u, BRASS);
      const body = ellPts(bx, by + 4 * u, 12 * u, 11 * u);
      p.gradFill(body, BRASS, mul(BRASS, SH_GOLD), light, 0.3); p.inkRing(body, 2.2 * u, th, 0.35);
      p.poly([[bx + 9 * u * s, by], [bx + 21 * u * s, by - 7 * u], [bx + 22 * u * s, by - 5 * u], [bx + 11 * u * s, by + 4 * u]], BRASS, 1.4 * u);
      p.ell(bx, by - 5 * u, 6 * u, 2 * u, mul(BRASS, [0.7, 0.6, 0.5]), 1.2 * u);
      return {};
    }
    case "lotus": {
      p.stroke([[x, y + 8 * u], [x, y - 8 * u]], 2.2 * u, LEAF);
      const cy2 = y - 16 * u;
      for (const [a, sc] of [[-50, 0.85], [50, 0.85], [-25, 1], [25, 1], [0, 1.08]] as [number, number][]) {
        const pet = ellPts(x + Math.sin(rad(a)) * 6 * u, cy2 - Math.cos(rad(a)) * 6 * u * sc, 4.6 * u, 9 * u * sc, 0, 360, a);
        p.gradFill(pet, LOTUS, mul(LOTUS, [0.84, 0.66, 0.8]), light, 0.3); p.inkRing(pet, 1.4 * u, th, 0.3);
      }
      p.ell(x, cy2 + 1 * u, 5 * u, 2.4 * u, YELLOW, 0.9 * u);
      return {};
    }
    case "conch": {
      const sh = spline([[x, y - 26 * u], [x + 8 * u, y - 18 * u], [x + 9 * u, y - 6 * u], [x + 4 * u, y + 3 * u], [x - 4 * u, y + 2 * u], [x - 8 * u, y - 8 * u], [x - 6 * u, y - 18 * u]], 4, true);
      p.gradFill(sh, "#fbf7ef", "#d9d2e6", light, 0.3); p.inkRing(sh, 1.8 * u, th, 0.3);
      p.stroke(curve([x - 5 * u, y - 16 * u], [x + 2 * u, y - 10 * u], [x + 6 * u, y - 2 * u], 8), 1.1 * u, "#b7aac8");
      p.stroke(curve([x - 3 * u, y - 22 * u], [x + 3 * u, y - 18 * u], [x + 7 * u, y - 12 * u], 8), 1.1 * u, "#b7aac8");
      p.ell(x - 2 * u, y - 25 * u, 2.6 * u, 2 * u, "#f1b3c4", 0.9 * u);
      return {};
    }
    case "book": case "bookOpen": {
      if (kind === "book") {
        const b = rrect(x - 13 * u, y - 34 * u, x + 13 * u, y + 2 * u, 2 * u);
        p.gradFill(b, "#c62828", mul("#c62828", SH_CLOTH), light, 0.3); p.inkRing(b, 2 * u, th, 0.3);
        p.poly(rrect(x - 9 * u, y - 30 * u, x + 9 * u, y - 2 * u, 1 * u), null, 1 * u);
        p.stroke([[x - 9 * u, y - 30 * u], [x + 9 * u, y - 30 * u]], 0.01);
        p.ell(x, y - 17 * u, 4 * u, 4 * u, YELLOW, 1 * u);
        p.stroke([[x + 13 * u, y - 16 * u], [x + 18 * u, y - 12 * u], [x + 16 * u, y - 4 * u]], 1.1 * u, "#f3e6c8");
      } else {
        const a2 = rad(-18);
        for (const sd of [-1, 1]) {
          const pg: P2[] = [[x, y - 2 * u], [x + sd * 26 * u, y - 2 * u + sd * Math.sin(a2) * 0], [x + sd * 26 * u, y - 30 * u], [x, y - 32 * u]];
          p.poly([[x, y + 1 * u], [x + sd * 28 * u, y + 0.5 * u], [x + sd * 28 * u, y - 29 * u], [x, y - 31 * u]], "#c62828", 1.6 * u);
          p.gradFill(pg, "#fff8ea", "#e8dccb", light, 0.4); p.poly(pg, null, 1.2 * u);
          for (let i = 0; i < 5; i++) p.stroke([[x + sd * 4 * u, y - 25 * u + i * 4.6 * u], [x + sd * 23 * u, y - 25 * u + i * 4.6 * u]], 0.7 * u, "#d9534f");
          p.stroke([[x + sd * 10 * u, y - 27 * u], [x + sd * 10 * u, y - 5 * u]], 0.7 * u, "#d9534f");
        }
        p.stroke([[x, y - 31 * u], [x, y + 1 * u]], 1.2 * u);
        p.dot(x + 14 * u, y - 15 * u, 2.4 * u, "#e0282f");
      }
      return {};
    }
    case "coins": {
      const n = 6, out: P2[] = [];
      for (let i = 0; i < n; i++) {
        const t = (i + (k % 1)) / n, q: P2 = [x + 8 * u * s + Math.sin(t * 3 + i) * 4 * u, y + 8 * u + t * 70 * u];
        out.push(q);
        p.ell(q[0], q[1], 5.6 * u, 5 * u * (0.45 + 0.55 * Math.abs(Math.cos(i * 1.3 + k * 6))), GOLD, 1.3 * u);
        p.dot(q[0], q[1], 1.4 * u, GOLD_D);
      }
      return { tip: out[0] };
    }
    case "sword": {
      const a = rad(o.ang ?? -80), L = 62 * u, d: P2 = [Math.cos(a), Math.sin(a)], nrm: P2 = [-d[1], d[0]];
      const tip: P2 = [x + d[0] * L, y + d[1] * L];
      const blade: P2[] = [[x + nrm[0] * 3 * u + d[0] * 6 * u, y + nrm[1] * 3 * u + d[1] * 6 * u], [x + nrm[0] * 6 * u + d[0] * 0.6 * L, y + nrm[1] * 6 * u + d[1] * 0.6 * L], [x + nrm[0] * 9 * u + d[0] * 0.86 * L, y + nrm[1] * 9 * u + d[1] * 0.86 * L], tip,
        [x - nrm[0] * 1 * u + d[0] * 0.7 * L, y - nrm[1] * 1 * u + d[1] * 0.7 * L], [x - nrm[0] * 3 * u + d[0] * 6 * u, y - nrm[1] * 3 * u + d[1] * 6 * u]];
      const bs = spline(blade, 4, true);
      p.gradFill(bs, SILVER, "#9aa3b6", light, 0.3); p.inkRing(bs, 1.8 * u, th, 0.3);
      p.stroke([[x + d[0] * 8 * u, y + d[1] * 8 * u], [x + nrm[0] * 3 * u + d[0] * 0.7 * L, y + nrm[1] * 3 * u + d[1] * 0.7 * L]], 1 * u, "#f6f8fc");
      p.band([[x - nrm[0] * 8 * u + d[0] * 5 * u, y - nrm[1] * 8 * u + d[1] * 5 * u], [x + nrm[0] * 8 * u + d[0] * 5 * u, y + nrm[1] * 8 * u + d[1] * 5 * u]], GOLD, 3 * u, 0.8 * u, "round");
      p.band([[x - d[0] * 9 * u, y - d[1] * 9 * u], [x + d[0] * 4 * u, y + d[1] * 4 * u]], GOLD_D, 3.4 * u, 0.8 * u, "round");
      p.dot(x - d[0] * 11 * u, y - d[1] * 11 * u, 3 * u, GOLD);
      return { tip };
    }
    case "trident": {
      const top: P2 = [x, y - 74 * u], bot: P2 = [x, y + 46 * u];
      p.band([bot, top], "#c8ccd6", 2.8 * u, 0.8 * u, "round");
      const pr: P2[] = spline([[x - 15 * u, y - 96 * u], [x - 16 * u, y - 80 * u], [x - 8 * u, y - 72 * u], [x, y - 72 * u], [x + 8 * u, y - 72 * u], [x + 16 * u, y - 80 * u], [x + 15 * u, y - 96 * u]], 4);
      p.band(pr, SILVER, 3 * u, 0.8 * u, "round");
      p.band([[x, y - 72 * u], [x, y - 104 * u]], SILVER, 3.4 * u, 0.8 * u, "round");
      for (const q of [[x - 15 * u, y - 96 * u], [x + 15 * u, y - 96 * u], [x, y - 104 * u]] as P2[]) p.poly([[q[0] - 3 * u, q[1] + 2 * u], [q[0], q[1] - 8 * u], [q[0] + 3 * u, q[1] + 2 * u]], SILVER, 1 * u);
      p.poly([[x - 2 * u, y - 66 * u], [x - 12 * u, y - 52 * u], [x - 6 * u, y - 50 * u], [x, y - 62 * u]], RED, 1 * u);
      p.poly([[x + 2 * u, y - 66 * u], [x + 10 * u, y - 48 * u], [x + 4 * u, y - 47 * u], [x, y - 62 * u]], RED, 1 * u);
      return { tip: [x, y - 104 * u] };
    }
    case "stick": {
      const a = rad(o.ang ?? -60), e: P2 = [x + Math.cos(a) * 40 * u * s, y + Math.sin(a) * 40 * u];
      p.stroke([[x - Math.cos(a) * 4 * u * s, y - Math.sin(a) * 4 * u], e], 2.4 * u, "#8a5a34");
      return { tip: e };
    }
    case "pen": {
      const e: P2 = [x + 10 * u * s, y + 9 * u];
      p.stroke([[x - 6 * u * s, y - 12 * u], e], 1.8 * u, "#5c3a1e");
      return { tip: e };
    }
    case "tassel": {
      const a = rad(o.cord ?? -90), cordEnd: P2 = [x + Math.cos(a) * 70 * u, y + Math.sin(a) * 70 * u];
      p.stroke(curve([x, y], [x + Math.cos(a) * 35 * u + 3 * u, y + Math.sin(a) * 35 * u + 4 * u], cordEnd, 10), 1.7 * u, "#e07a12");
      const sway = Math.sin((o.k ?? 0) * Math.PI * 2) * 5 * u;
      const tt: P2[] = [[x - 4 * u, y + 3 * u], [x + 4 * u, y + 3 * u], [x + 7 * u + sway, y + 25 * u], [x - 7 * u + sway, y + 25 * u]];
      p.ell(x, y + 2 * u, 4.5 * u, 4 * u, GOLD, 1.1 * u);
      p.gradFill(tt, "#f39c1f", "#c86a10", light, 0.3); p.poly(tt, null, 1.2 * u);
      for (let i = -2; i <= 2; i++) p.stroke([[x + i * 1.4 * u, y + 7 * u], [x + i * 2.6 * u + sway, y + 24 * u]], 0.7 * u, "#b85d0c");
      return { tip: cordEnd };
    }
    case "jhari": {
      const tilt = rad(-(o.k ?? 0) * 55 * s), C: P2 = [x + 2 * u * s, y - 6 * u];
      const Rt = (pts: P2[]) => rotPts(pts, tilt, C[0], C[1]);
      const body = Rt(ellPts(C[0], C[1], 15 * u, 13 * u));
      p.gradFill(body, GOLD, mul(GOLD, SH_GOLD), light, 0.3); p.inkRing(body, 2.2 * u, th, 0.35);
      const neck = Rt([[C[0] - 6 * u, C[1] - 11 * u], [C[0] + 6 * u, C[1] - 11 * u], [C[0] + 5 * u, C[1] - 19 * u], [C[0] - 5 * u, C[1] - 19 * u]]);
      p.poly(neck, GOLD, 1.6 * u);
      const lip = Rt([[C[0], C[1] - 19 * u]])[0]; p.ell(lip[0], lip[1], 7 * u, 2.4 * u, mul(GOLD, [0.86, 0.76, 0.7]), 1.4 * u);
      const spout = Rt([[C[0] + 12 * u * s, C[1] - 2 * u], [C[0] + 30 * u * s, C[1] - 14 * u], [C[0] + 31 * u * s, C[1] - 11 * u], [C[0] + 13 * u * s, C[1] + 3 * u]]);
      p.poly(spout, GOLD, 1.5 * u);
      p.stroke(Rt([[C[0] - 13 * u * s, C[1] - 4 * u], [C[0] + 13 * u * s, C[1] - 4 * u]]), 1.2 * u, GOLD_D);
      return { tip: Rt([[C[0] + 31 * u * s, C[1] - 12.5 * u]])[0] };
    }
    case "kandil": {
      const top: P2 = [x, y - 6 * u], cy2 = y - 40 * u;
      p.stroke([[x, y + 4 * u], [x, cy2 - 30 * u]], 2 * u, "#7a5230");
      const star: P2[] = [];
      for (let i = 0; i < 10; i++) { const a = rad(-90 + i * 36), r = i % 2 ? 11 * u : 25 * u; star.push([x + Math.cos(a) * r, cy2 + Math.sin(a) * r]); }
      p.gradFill(star, "#ff6f3c", "#c43c2a", light, 0.3); p.inkRing(star, 2 * u, th, 0.3);
      p.ell(x, cy2, 9 * u, 9 * u, "#ffd84a", 1.2 * u);
      for (const dx of [-14, -5, 5, 14]) p.stroke([[x + dx * u, cy2 + 14 * u], [x + dx * 1.15 * u, cy2 + 40 * u]], 1.6 * u, dx % 2 ? "#ffd84a" : "#3fbf7f");
      void top;
      return { flame: [[x, cy2]] };
    }
    case "lamp": {
      const cx2 = x, cy2 = y - 18 * u;
      p.band([[cx2, y + 6 * u], [cx2, cy2]], BRASS, 3.6 * u, 0.9 * u);
      p.ell(cx2, y + 7 * u, 7 * u, 2.6 * u, BRASS, 1.2 * u);
      const bowl: P2[] = spline([[cx2 - 18 * u, cy2 - 6 * u], [cx2, cy2 - 4 * u], [cx2 + 18 * u, cy2 - 6 * u], [cx2 + 12 * u, cy2 + 4 * u], [cx2, cy2 + 6 * u], [cx2 - 12 * u, cy2 + 4 * u]], 4, true);
      p.gradFill(bowl, BRASS, mul(BRASS, SH_GOLD), light, 0.3); p.inkRing(bowl, 2 * u, th, 0.3);
      const fl: P2[] = [[cx2 - 13 * u, cy2 - 9 * u], [cx2, cy2 - 8 * u], [cx2 + 13 * u, cy2 - 9 * u]];
      for (const f of fl) { p.stroke([[f[0], f[1] + 3 * u], f], 1.2 * u, "#f6ead2"); if (o.showFx) sheetFlame(p, f[0], f[1] - 1 * u, u * 0.8); }
      return { flame: fl };
    }
    case "bell": {
      p.stroke([[x, y + 2 * u], [x, y - 12 * u]], 2.4 * u, BRASS);
      p.poly(spline([[x - 3 * u, y + 2 * u], [x - 8 * u, y + 14 * u], [x - 9 * u, y + 17 * u], [x + 9 * u, y + 17 * u], [x + 8 * u, y + 14 * u], [x + 3 * u, y + 2 * u]], 3, true), BRASS, 1.4 * u);
      p.dot(x, y + 19 * u, 2 * u, INK);
      return {};
    }
    case "bless": case "palm": {
      const a = rad(o.ang ?? -90) + Math.PI / 2;
      const loc: P2[] = [...rrect(-6.5 * u, -19 * u, 6.5 * u, 2.5 * u, 6 * u)];
      const palm = rotPts(loc.map(([px, py]) => [x + px, y + py] as P2), a, x, y);
      p.poly(palm, INK, 0);
      const th2 = rotPts([[x - 6.5 * u * s, y - 2 * u]], a, x, y)[0];
      p.ell(th2[0], th2[1], 3 * u, 5.6 * u, INK, 0, 0, 360, (a * 180) / Math.PI - 30 * s);
      if (kind === "bless") { const m = rotPts([[x, y - 6 * u]], a, x, y)[0]; p.dot(m[0], m[1], 2 * u, "#e0282f"); }
      return {};
    }
  }
  return {};
};

/** the dhak: big barrel drum slung at the hip with a white kash-feather plume on top; phase k moves nothing here */
export const dhakDrum = (p: Pen, cx: number, cy: number, u: number, light: number, s = 1) => {
  const th = Math.atan2(-Math.sin(light) + 0.8, -Math.cos(light));
  // plume first (behind the drum top)
  for (let i = 0; i < 9; i++) {
    const a = rad(-150 + i * 15), L = (34 + 10 * Math.sin(i * 1.7)) * u, b0: P2 = [cx - 14 * u * s, cy - 18 * u];
    const tip: P2 = [b0[0] + Math.cos(a) * L, b0[1] + Math.sin(a) * L];
    const fe = spline([b0, [lerp2(b0, tip, 0.5)[0] - 4 * u, lerp2(b0, tip, 0.5)[1]], tip, [lerp2(b0, tip, 0.5)[0] + 4 * u, lerp2(b0, tip, 0.5)[1]]], 4, true);
    p.poly(fe, "#fbfaf6", 1.2 * u);
  }
  const body = spline([[cx - 34 * u, cy - 20 * u], [cx, cy - 23 * u], [cx + 34 * u, cy - 20 * u], [cx + 37 * u, cy], [cx + 34 * u, cy + 20 * u], [cx, cy + 23 * u], [cx - 34 * u, cy + 20 * u], [cx - 37 * u, cy]], 4, true);
  p.gradFill(body, "#c0392b", mul("#c0392b", SH_CLOTH), light, 0.3);
  p.clip(body, () => {
    for (let i = -3; i <= 3; i++) p.stroke([[cx + i * 10 * u - 5 * u, cy - 24 * u], [cx + i * 10 * u + 5 * u, cy + 24 * u]], 1.4 * u, "#f3e3c3");
    p.stroke([[cx - 40 * u, cy], [cx + 40 * u, cy]], 3 * u, GOLD);
  });
  p.inkRing(body, 2.4 * u, th, 0.35);
  for (const sd of [-1, 1]) { const e = ellPts(cx + sd * 35 * u, cy, 6 * u, 21 * u); p.gradFill(e, "#f4ead2", "#cdbf9e", light); p.inkRing(e, 2 * u, th, 0.3); }
};

export { SH_CLOTH, SH_SKIN, cw, rrect, ellPts, spline, curve, lerp2 };
