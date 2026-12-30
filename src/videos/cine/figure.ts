// THE FIGURE: draws the skeleton of human.ts as a flat ink character from ANY camera angle. The head is the approved
// cartoon head (toon.ts: front with turn, profile, back). The body is new: sleeves and trousers in two segments with real
// elbows and knees, hands with fingers, shoes that roll from heel to toe, garments that follow the thighs and lag behind.
// All body sizes are metres; S = canvas pixels per metre.
import { bodyFront, bodySide, Pen, INK, mix, mul, type Outfit, type HeadOnly, type C3, type P2 } from "./toon";
import { DIM, type Bones, type HandK } from "./human";
import type { V3 } from "./film";

export type Over = { k: "strap" | "scarf" | "shawl"; col: string; col2?: string };
export type Wear = {
  /** toon.ts outfit: only its head is used (skin, hair, hat, beard, moustache, glasses, tilak ...) */
  head: Outfit; headK?: number; skin: string; seed?: number;
  /** sleeve 0 none, 0.45 short, 1 long; hem = metres below the hip (0 = tucked in) */
  top: { k: "shirt" | "kurta" | "coat" | "bare"; col: string; sleeve: number; hem: number; collar?: string; buttons?: string; trim?: string; belt?: string; buckle?: string; inner?: string; pockets?: boolean };
  low: { k: "trouser" | "pajama" | "dhoti" | "shorts" | "skirt"; col: string; border?: string };
  feet: { k: "boot" | "shoe" | "chappal" | "bare"; col: string };
  over?: Over[];
  /** girth, 1 = lean adult */
  w?: number;
};
/** the camera as the figure sees it: unit vectors and the direction (deg) from the figure to the camera */
export type View = { right: V3; up: V3; toward: V3; az: number; pitch: number; /** the lens and its distance to the picture plane: true perspective. Without it the view is flat (cast sheet, shadows) */ eye?: V3; D?: number };
export type HeldDraw = { side: 0 | 1; /** in front of the hand instead of behind the fingers */ front?: boolean; draw: (g: CanvasRenderingContext2D, x: number, y: number, ang: number, S: number) => void };

const SHADE: C3 = [0.74, 0.72, 0.82], FAR: C3 = [0.80, 0.79, 0.86];
const dot = (a: V3, b: V3) => a[0] * b[0] + a[1] * b[1] + a[2] * b[2], cl = (x: number, a = 0, b = 1) => Math.max(a, Math.min(b, x));
const circle = (q: Path2D, x: number, y: number, r: number) => { q.moveTo(x + r, y); q.arc(x, y, r, 0, Math.PI * 2); };
/** chain of tapered capsules as one path */
const chain = (p: P2[], w: number[], grow = 0): Path2D => {
  const q = new Path2D(); p.forEach((c, i) => circle(q, c[0], c[1], w[i] + grow));
  for (let i = 0; i + 1 < p.length; i++) { const [ax, ay] = p[i], [bx, by] = p[i + 1], dx = bx - ax, dy = by - ay, l = Math.hypot(dx, dy); if (l < 0.5) continue; const nx = -dy / l, ny = dx / l, a = w[i] + grow, b = w[i + 1] + grow; q.moveTo(ax - nx * a, ay - ny * a); q.lineTo(bx - nx * b, by - ny * b); q.lineTo(bx + nx * b, by + ny * b); q.lineTo(ax + nx * a, ay + ny * a); q.closePath(); }
  return q;
};
const smooth = (g: CanvasRenderingContext2D | Path2D, p: P2[], t = 0.5) => { const n = p.length; g.moveTo(p[0][0], p[0][1]); for (let i = 0; i < n; i++) { const a = p[(i + n - 1) % n], b = p[i], c = p[(i + 1) % n], d = p[(i + 2) % n]; g.bezierCurveTo(b[0] + ((c[0] - a[0]) * t) / 3, b[1] + ((c[1] - a[1]) * t) / 3, c[0] - ((d[0] - b[0]) * t) / 3, c[1] - ((d[1] - b[1]) * t) / 3, c[0], c[1]); } };

/** screen place of a skeleton point: pixels, depth toward the camera in metres, and how much larger it looks for being nearer */
export const place = (v: View, b: Bones, S: number, ox: number, oy: number) => (q: V3): [number, number, number, number] => { if (v.eye) { const d: V3 = [q[0] - v.eye[0], q[1] - v.eye[1], q[2] - v.eye[2]], z = Math.max(-dot(d, v.toward), 0.3 * v.D!), F = v.D! / z; return [ox + dot(d, v.right) * F * S, oy - dot(d, v.up) * F * S, v.D! - z, F]; } const d: V3 = [q[0] - b.root[0], q[1] - b.root[1], q[2] - b.root[2]]; return [ox + dot(d, v.right) * S, oy - dot(d, v.up) * S, dot(d, v.toward), 1]; };

export const drawFigure = (g: CanvasRenderingContext2D, S: number, ox: number, oy: number, W: Wear, b: Bones, v: View, light: number, held: HeldDraw[] = []) => {
  const k = b.k * S, P = place(v, b, S, ox, oy), xy = (q: V3): P2 => { const r = P(q); return [r[0], r[1]]; }, ow = 0.0135 * k, gw = W.w ?? 1, lx = Math.cos(light), ly = Math.sin(light);
  g.lineCap = "round"; g.lineJoin = "round";
  const line = (p: P2[], w: number, col = INK) => { g.beginPath(); p.forEach((q, i) => (i ? g.lineTo(q[0], q[1]) : g.moveTo(q[0], q[1]))); g.strokeStyle = col; g.lineWidth = w; g.stroke(); };
  /** two-segment limb: ink, flat colour, one step of shade on the side away from the light, a crease inside a bent joint */
  const limb = (p: P2[], w: number[], col: string, far: boolean, crease = true) => {
    const c = far ? mul(col, FAR) : col, q = chain(p, w); g.fillStyle = INK; g.fill(chain(p, w, ow)); g.fillStyle = c; g.fill(q); g.save(); g.clip(q); const m = Math.max(...w); g.translate(-lx * m * 0.95, -ly * m * 0.95); g.fillStyle = mul(c, SHADE); g.fill(q); g.restore();
    if (crease) for (let i = 1; i + 1 < p.length; i++) { const a = [p[i - 1][0] - p[i][0], p[i - 1][1] - p[i][1]], d = [p[i + 1][0] - p[i][0], p[i + 1][1] - p[i][1]], la = Math.hypot(a[0], a[1]), ld = Math.hypot(d[0], d[1]); if (la < 2 || ld < 2) continue; const cs = (a[0] * d[0] + a[1] * d[1]) / (la * ld); if (cs < -0.86) continue; const n = [a[0] / la + d[0] / ld, a[1] / la + d[1] / ld], ln = Math.hypot(n[0], n[1]) || 1, u: P2 = [n[0] / ln, n[1] / ln]; line([[p[i][0] + u[0] * w[i] * 1.05, p[i][1] + u[1] * w[i] * 1.05], [p[i][0] + u[0] * w[i] * 0.15, p[i][1] + u[1] * w[i] * 0.15]], ow * 0.72); }
  };
  const azOf = (q: V3) => (v.eye ? (Math.atan2(v.eye[0] - q[0], v.eye[2] - q[2]) * 180) / Math.PI : v.az), cd = P(b.chest)[2];
  const relC = (((b.chestYaw - azOf(b.chest)) % 360) + 540) % 360 - 180, cC = Math.cos((relC * Math.PI) / 180), sC = Math.sin((relC * Math.PI) / 180), cr = (b.chestYaw * Math.PI) / 180, cf: V3 = [Math.sin(cr), 0, Math.cos(cr)], cl3: V3 = [Math.cos(cr), 0, -Math.sin(cr)];
  const lerp3 = (a: V3, c: V3, t: number): V3 => [a[0] + (c[0] - a[0]) * t, a[1] + (c[1] - a[1]) * t, a[2] + (c[2] - a[2]) * t];

  // ---------------- legs ----------------
  const L = W.low, pantW = L.k === "trouser" ? [0.066, 0.054, 0.046] : L.k === "pajama" ? [0.076, 0.066, 0.054] : L.k === "dhoti" ? [0.088, 0.078, 0.05] : [0.074, 0.07, 0.036];
  const foot = (i: 0 | 1, far: boolean) => {
    const a = b.an[i], t = b.toe[i], f = [t[0] - a[0], 0, t[2] - a[2]], fl = Math.hypot(f[0], f[2]) || 1e-3, pr = (b.fp[i] * Math.PI) / 180, fd: V3 = [(f[0] / fl) * Math.cos(pr), Math.sin(pr), (f[2] / fl) * Math.cos(pr)], up: V3 = [-(f[0] / fl) * Math.sin(pr), Math.cos(pr), -(f[2] / fl) * Math.sin(pr)], sd: V3 = [f[2] / fl, 0, -f[0] / fl], at = (x: number, y: number, z = 0): P2 => xy([a[0] + (fd[0] * x + up[0] * y + sd[0] * z) * b.k, a[1] + (fd[1] * x + up[1] * y) * b.k, a[2] + (fd[2] * x + up[2] * y + sd[2] * z) * b.k]), end = 1 - Math.abs(dot(fd, v.right)); // 1 = the toes point at the lens: a short broad foot, not a pointed one
    const F = W.feet, kf = P(a)[3], bare = F.k === "bare" || F.k === "chappal", col = bare ? W.skin : F.col, r = (bare ? [0.03, 0.03 + 0.008 * end, 0.022 + 0.014 * end] : [0.037, 0.038 + 0.008 * end, 0.03 + 0.013 * end]).map((q) => q * kf), p = [at(-0.04, -0.026), at(0.09 - 0.045 * end, -0.03), at(0.15 - 0.075 * end, -0.034)], c = far ? mul(col, FAR) : col;
    if (F.k === "boot") limb([xy(lerp3(a, b.kn[i], 0.42)), xy(a), p[1]], [0.047 * k * kf, 0.041 * k * kf, 0.034 * k * kf], col, far, false);
    const o = chain([p[0], xy(a), p[1], p[2]], [r[0] * k, 0.03 * k * kf, r[1] * k, r[2] * k], ow); g.fillStyle = INK; g.fill(o); const q = chain([p[0], xy(a), p[1], p[2]], [r[0] * k, 0.03 * k * kf, r[1] * k, r[2] * k]); g.fillStyle = c; g.fill(q);
    g.save(); g.clip(q); line([at(-0.1, -0.056), at(0.2, -0.06)], 0.02 * k, bare ? mul(c, SHADE) : mix(c, INK, 0.7)); g.restore(); if (bare && end > 0.55) for (const z of [-0.013, 0.003, 0.018]) line([at(0.09, -0.018, z), at(0.107, -0.034, z)], ow * 0.42, mix(c, INK, 0.62)); if (F.k === "chappal") { line([at(-0.075, -0.062), at(0.17, -0.066)], 0.016 * k, mix(F.col, INK, 0.4)); line([at(0.03, 0.0), at(0.11, -0.03)], 0.014 * k, F.col); }
    if (F.k === "shoe") line([at(0.045, 0.004), at(0.075, -0.008)], ow * 0.6, mix(c, INK, 0.75));
  };
  const leg = (i: 0 | 1, far: boolean) => {
    const h = xy(b.hip[i]), kn = xy(b.kn[i]), a = b.an[i], at = xy(lerp3(b.kn[i], a, 0.93)), fk = [P(b.hip[i])[3], P(b.kn[i])[3], P(a)[3]], w = pantW.map((q, j) => q * k * gw * fk[j]);
    if (L.k === "shorts") { limb([kn, xy(a)], [0.036 * k * fk[1], 0.029 * k * fk[2]], W.skin, far, false); foot(i, far); limb([h, xy(lerp3(b.hip[i], b.kn[i], 0.86))], [w[0], w[1]], L.col, far); line([-1, 1].map((s) => { const e = xy(lerp3(b.hip[i], b.kn[i], 0.86)), d = [e[0] - h[0], e[1] - h[1]], l = Math.hypot(d[0], d[1]) || 1; return [e[0] - (d[1] / l) * w[1] * s + (d[0] / l) * w[1] * 0.55, e[1] + (d[0] / l) * w[1] * s + (d[1] / l) * w[1] * 0.55] as P2; }), ow * 0.7, mix(L.col, INK, 0.6)); return; }
    if (L.k === "dhoti") limb([kn, xy(a)], [0.036 * k, 0.029 * k], W.skin, far, false);
    foot(i, far); limb([h, kn, L.k === "dhoti" ? xy(lerp3(b.kn[i], a, 0.72)) : at], w, L.col, far);
    if (L.k === "dhoti") { const c = mul(far ? mul(L.col, FAR) : L.col, SHADE); for (const s of [-0.35, 0.3]) line([[h[0] + s * w[0], h[1] + w[0] * 0.4], [kn[0] + s * w[1] * 1.3, kn[1]], [at[0] + s * w[2] * 0.4, at[1] - w[2] * 1.5]], ow * 0.55, c); }
    if (L.border) { const e = xy(lerp3(b.kn[i], a, L.k === "dhoti" ? 0.74 : 0.95)); line([[e[0] - w[2] * 0.85, e[1]], [e[0] + w[2] * 0.85, e[1]]], ow * 0.8, L.border); }
  };
  const far01 = (P(b.kn[0])[2] + P(b.an[0])[2] * 0.5 + P(b.hip[0])[2] < P(b.kn[1])[2] + P(b.an[1])[2] * 0.5 + P(b.hip[1])[2] ? 0 : 1) as 0 | 1, sideOn = Math.abs(sC) > 0.45;

  // ---------------- arms ----------------
  const hand = (i: 0 | 1, kind: HandK, far: boolean) => {
    const e = P(b.el[i]), h = P(b.ha[i]), dx = h[0] - e[0], dy = h[1] - e[1], l = Math.hypot(dx, dy), ang = l > 0.05 * k ? Math.atan2(dy, dx) : Math.PI / 2, c = Math.cos(ang), s = Math.sin(ang), hs = 1.06 * k * h[3] * (1 + 0.35 * cl(h[2] - cd, -0.1, 0.5));
    // where the thumb is: forward on a hanging hand, up on a reaching one
    const f3: V3 = [b.ha[i][0] - b.el[i][0], b.ha[i][1] - b.el[i][1], b.ha[i][2] - b.el[i][2]], fl = Math.hypot(...f3) || 1, vert = Math.abs(f3[1] / fl), sg = i ? 1 : -1, t3: V3 = [cf[0] * vert + cl3[0] * 0.5 * sg, 1 - vert, cf[2] * vert + cl3[2] * 0.5 * sg], tx = dot(t3, v.right), ty = -dot(t3, v.up), q0 = -tx * s + ty * c, th = Math.sign(q0 || 1) * Math.max(0.45, Math.min(1, Math.abs(q0) * 1.3));
    const at = (x: number, y: number): P2 => [h[0] + (x * c - y * s) * hs, h[1] + (x * s + y * c) * hs], cap = (p: [number, number][], r: number[], gr: number) => chain(p.map((q) => at(q[0], q[1])), r.map((q) => q * hs), gr), col = far ? mul(W.skin, FAR) : W.skin;
    const parts: [[number, number][], number[]][] = kind === "fist" || kind === "hold" ? [[[[0.012, 0], [0.04, 0]], [0.034, 0.036]], [[[0.016, 0.024 * th], [0.05, 0.02 * th]], [0.013, 0.013]]] : kind === "point" ? [[[[0.012, 0], [0.036, 0]], [0.034, 0.034]], [[[0.045, 0.014 * th], [0.115, 0.012 * th]], [0.0145, 0.012]], [[[0.012, 0.026 * th], [0.045, 0.034 * th]], [0.013, 0.012]]]
      : kind === "open" ? [[[[0.01, 0], [0.036, 0]], [0.032, 0.036]], ...[-0.3, -0.1, 0.1, 0.29].map((a, j): [[number, number][], number[]] => [[[0.045, a * 0.09], [0.045 + Math.cos(a) * [0.05, 0.062, 0.064, 0.055][j], Math.sin(a) * 0.075 + a * 0.05]], [0.013, 0.011]]), [[[0.012, 0.022 * th], [0.048, 0.062 * th]], [0.014, 0.012]]]
        : kind === "flat" ? [[[[0.01, 0], [0.05, 0], [0.1, 0]], [0.03, 0.031, 0.02]], [[[0.016, 0.022 * th], [0.06, 0.036 * th]], [0.013, 0.011]]] : [[[[0.008, 0], [0.036, 0], [0.074, -0.008 * th]], [0.028, 0.032, 0.021]], [[[0.014, 0.02 * th], [0.056, 0.034 * th]], [0.013, 0.0115]]];
    const hd = held.find((q) => q.side === i); if (hd && !hd.front) hd.draw(g, ...at(0.045, 0), ang, S);
    g.fillStyle = INK; for (const [p, r] of parts) g.fill(cap(p, r, ow * 0.85)); g.fillStyle = col; for (const [p, r] of parts) g.fill(cap(p, r, 0));
    const ln = (a: [number, number], d: [number, number]) => line([at(...a), at(...d)], ow * 0.42, mix(col, INK, 0.62)); if (kind === "fist" || kind === "hold") for (const y of [-0.014, 0, 0.013]) ln([0.058, y], [0.074, y]); if (kind === "flat") { ln([0.07, 0.008], [0.11, 0.006]); ln([0.07, -0.007], [0.108, -0.006]); }
    if (hd?.front) hd.draw(g, ...at(0.045, 0), ang, S);
  };
  const T = W.top, arm = (i: 0 | 1, far: boolean) => {
    const s = P(b.sh[i]), e = P(b.el[i]), h = P(b.ha[i]), near = (q: number[]) => q[3] * (1 + 0.3 * cl(q[2] - cd, -0.1, 0.5)), wU = 0.043 * k * s[3] * (0.7 + 0.3 * gw), wE = 0.037 * k * near(e), wH = 0.031 * k * near(h), S2: P2 = [s[0], s[1]], E: P2 = [e[0], e[1]], Hh: P2 = [h[0], h[1]];
    if (T.sleeve < 0.99) limb([S2, E, Hh], [wU * 0.78, wE * 0.8, wH * 0.72], W.skin, far);
    if (T.sleeve > 0) { if (T.sleeve > 0.99) { const c: P2 = [E[0] + (Hh[0] - E[0]) * 0.93, E[1] + (Hh[1] - E[1]) * 0.93]; limb([S2, E, c], [wU, wE, wH * 1.02], T.col, far); const dx = Hh[0] - E[0], dy = Hh[1] - E[1], l = Math.hypot(dx, dy); if (l > 4) { const n: P2 = [(-dy / l) * wH, (dx / l) * wH], q: P2 = [c[0] - (dx / l) * 0.022 * k, c[1] - (dy / l) * 0.022 * k]; line([[q[0] - n[0], q[1] - n[1]], [q[0] + n[0], q[1] + n[1]]], T.trim ? 0.016 * k : ow * 0.55, T.trim ?? mix(T.col, INK, 0.6)); } } else limb([S2, [S2[0] + (E[0] - S2[0]) * Math.min(1, T.sleeve * 2), S2[1] + (E[1] - S2[1]) * Math.min(1, T.sleeve * 2)]], [wU * 1.05, wU * 1.08], T.col, far); }
    hand(i, b.hand[i], far);
  };
  const HD = P([b.neck[0], b.neck[1] + 0.2 * b.k, b.neck[2]]), armLayer = [0, 1].map((i) => { const s = P(b.sh[i])[2] - cd, e = P(b.el[i])[2] - cd, h = P(b.ha[i]), over = h[2] - cd > 0.1 * b.k && h[1] < P(b.neck)[1] - 0.02 * k && Math.abs(h[0] - HD[0]) < 0.32 * k; return over ? "over" : s * 0.9 + e + (h[2] - cd) * 0.8 < (sideOn ? 0 : -0.16 * b.k) ? "back" : "front"; });

  // ---------------- head helpers ----------------
  const hc: V3 = [b.neck[0], b.neck[1] + 0.2 * b.k, b.neck[2]], hPitch = v.eye ? (Math.asin((v.eye[1] - hc[1]) / Math.hypot(v.eye[0] - hc[0], v.eye[1] - hc[1], v.eye[2] - hc[2])) * 180) / Math.PI : v.pitch, rel = (((b.headYaw - azOf(hc)) % 360) + 540) % 360 - 180, rr = (rel * Math.PI) / 180, hk = 0.00216 * (W.headK ?? 0.92) * k * P(hc)[3], chin = xy([b.neck[0] + b.headUp[0] * DIM.neck * b.k + cf[0] * 0.014 * b.k, b.neck[1] + b.headUp[1] * DIM.neck * b.k, b.neck[2] + b.headUp[2] * DIM.neck * b.k + cf[2] * 0.014 * b.k]);
  const roll = ((b.headRoll * Math.cos(rr) - b.headPitch * Math.sin(rr) * (Math.abs(rel) > 58 && Math.abs(rel) < 122 ? 1 : 0.35)) * Math.PI) / 180, nod = cl((-b.headPitch / 36) * Math.cos(rr) + hPitch / 42, -1.1, 1.1), acting = { expr: b.expr, exprFrom: b.from, exprMix: b.mix, vis: b.vis, blink: b.blink, tw: 0, seed: W.seed ?? 1 };
  const head = (part: "back" | "head") => {
    const profile = Math.abs(rel) >= 58 && Math.abs(rel) <= 122; if (profile && part === "back") return; g.save(); g.translate(chin[0], chin[1]); g.rotate(roll); const o: HeadOnly = { part };
    if (profile) { const m = rel < 0 ? -1 : 1, q = { ...acting, mode: "stand" as const, look: b.eye[0] * m * 0.6, lookY: -b.eye[1], nod: 0, light: m > 0 ? light - roll : Math.PI - light + roll, headOnly: o }; if (chins[key(W, "s")] === undefined) { bodySide(new Pen(NUL), W.head, q); chins[key(W, "s")] = [o.hx!, o.chin!]; } const c = chins[key(W, "s")]; g.scale(hk * m, hk); g.translate(-c[0], -c[1]); bodySide(new Pen(g), W.head, q); }
    else { const rear = Math.abs(rel) > 122, turn = rear ? cl(-Math.sin(rr) * 1.1, -1, 1) : cl(Math.sin(rr) * 1.42, -1.3, 1.3), q = { ...acting, mode: "stand" as const, pose: "stand" as const, rear, turn, nod: rear ? -nod * 0.4 : nod, look: b.eye[0] * Math.cos(rr), lookY: -b.eye[1], light: light - roll, headOnly: o, breath: 0 }; if (chins[key(W, "f")] === undefined) { bodyFront(new Pen(NUL), W.head, { ...q, turn: 0, nod: 0, rear: false }); chins[key(W, "f")] = [300, o.chin!]; } const c = chins[key(W, "f")]; g.scale(hk, hk); g.translate(-c[0], -c[1]); bodyFront(new Pen(g), W.head, q); }
    g.restore();
  };

  // ---------------- paint, far to near ----------------
  head("back");
  for (const i of [0, 1] as const) if (armLayer[i] === "back") arm(i, true);
  if (L.k !== "skirt") { leg(far01, sideOn); leg((1 - far01) as 0 | 1, false); } else { foot(far01, sideOn); foot((1 - far01) as 0 | 1, false); }
  // torso: a tube round the spine; its width depends on how far the chest is turned
  const wid = (f: number, s: number) => Math.hypot(f * cC, s * sC) * k * gw, p0 = P(b.pelvis), p1 = P(b.chest), p2 = P(b.neck), aF = (f: number) => (f < 0.62 ? p0[3] + (p1[3] - p0[3]) * (f / 0.62) : p1[3] + (p2[3] - p1[3]) * ((f - 0.62) / 0.38)), axis = (f: number): P2 => (f < 0.62 ? [p0[0] + (p1[0] - p0[0]) * (f / 0.62), p0[1] + (p1[1] - p0[1]) * (f / 0.62)] : [p1[0] + (p2[0] - p1[0]) * ((f - 0.62) / 0.38), p1[1] + (p2[1] - p1[1]) * ((f - 0.62) / 0.38)]);
  const nrm = (f: number): P2 => { const a = axis(Math.max(0, f - 0.15)), c = axis(Math.min(1, f + 0.15)), dx = c[0] - a[0], dy = c[1] - a[1], l = Math.hypot(dx, dy) || 1; return [-dy / l, dx / l]; }, side = (f: number, w: number, s: number): P2 => { const a = axis(f), n = nrm(f), z = aF(f); return [a[0] + n[0] * w * s * z, a[1] + n[1] * w * s * z]; };
  const shp = [P(b.sh[0]), P(b.sh[1])].sort((a, c) => a[0] - c[0]), hem = Math.max(0, T.hem) * b.k, onLeg = (i: 0 | 1, d: number): V3 => { const t = DIM.thigh * b.k; return d <= t ? lerp3(b.hip[i], b.kn[i], d / t) : lerp3(b.kn[i], b.an[i], Math.min(1, (d - t) / (DIM.shin * b.k))); };
  const lag = -dot(b.vel, v.right) * 0.028 * S, skirt = (d: number, flare: number, w: number): { l: P2; r: P2; m: P2 } => { const q = [P(onLeg(0, d)), P(onLeg(1, d))].sort((a, c) => a[0] - c[0]), f = (w + flare) * k * gw * q[0][3], sh = lag * (d / 0.6); return { l: [q[0][0] - f + sh, q[0][1]], r: [q[1][0] + f + sh, q[1][1]], m: [(q[0][0] + q[1][0]) / 2 + sh, (q[0][1] + q[1][1]) / 2 + 0.012 * k] }; };
  const fillIn = (q: Path2D, col: string, inside?: () => void) => { g.fillStyle = INK; g.strokeStyle = INK; g.lineWidth = ow * 2; g.stroke(q); g.fillStyle = mul(col, SHADE); g.fill(q); g.save(); g.clip(q); g.save(); g.translate(lx * 0.1 * k, ly * 0.07 * k); g.fillStyle = col; g.fill(q); g.restore(); inside?.(); g.restore(); };
  // points on the surface of the chest, for buttons, collars, pockets, straps: a = degrees round the body from the front
  const surf = (a: number, f: number, wf = 0.128, ws = 0.092): { p: P2; vis: boolean } => { const r = (a * Math.PI) / 180, q: V3 = [cl3[0] * Math.sin(r) * wf * b.k * gw + cf[0] * Math.cos(r) * ws * b.k * gw, 0, cl3[2] * Math.sin(r) * wf * b.k * gw + cf[2] * Math.cos(r) * ws * b.k * gw], c = axis(f), n: V3 = [cl3[0] * Math.sin(r) + cf[0] * Math.cos(r), 0, cl3[2] * Math.sin(r) + cf[2] * Math.cos(r)]; const z = aF(f) * S; return { p: [c[0] + dot(q, v.right) * z, c[1] - dot(q, v.up) * z], vis: dot(n, v.toward) > -0.12 }; };
  const run = (pts: [number, number][], w: number, col: string) => { let seg: P2[] = []; const out = () => { if (seg.length > 1) line(seg, w, col); seg = []; }; for (const [a, f] of pts) { const q = surf(a, f); if (q.vis) seg.push(q.p); else out(); } out(); };
  if (L.k === "skirt") { const a = skirt(0.3, 0.05, 0.075), c = skirt(0.62, 0.085, 0.07), q = new Path2D(); smooth(q, [side(0.16, wid(0.112, 0.09), -1), side(0.16, wid(0.112, 0.09), 1), a.r, c.r, c.m, c.l, a.l], 0.6); fillIn(q, L.col, () => { for (const s of [-0.5, 0, 0.45]) line([[p0[0] + s * 0.1 * k, p0[1]], [c.m[0] + s * 0.24 * k, c.m[1]]], ow * 0.55, mul(L.col, SHADE)); if (L.border) line([c.l, c.m, c.r], 0.035 * k, L.border); }); }
  const h1 = hem > 0.03 ? skirt(hem, T.k === "coat" ? 0.03 : 0.022, 0.06) : null, hipW = wid(0.122, 0.096) + 0.008 * k, body = new Path2D(), shR = 0.036 * k, R = (s: number): P2[] => { const e = s < 0 ? shp[0] : shp[1], n2 = nrm(0.95); return [[p2[0] + n2[0] * 0.05 * k * s, p2[1] + 0.004 * k], [e[0] + s * shR * 0.75, e[1] - shR * 0.62], [e[0] + s * shR * 1.05, e[1] + 0.03 * k], side(0.62, wid(0.13, 0.094), s), side(0.28, wid(0.116, 0.088), s), side(0.0, hipW, s)]; };
  const lft = R(-1), rgt = R(1); if (h1) { lft.push(h1.l); rgt.push(h1.r); } const bottom: P2[] = h1 ? [h1.m] : [[(lft[5][0] + rgt[5][0]) / 2, Math.max(lft[5][1], rgt[5][1]) + 0.03 * k]];
  smooth(body, [...lft, ...bottom, ...rgt.reverse()], 0.62);
  const col = T.k === "bare" ? W.skin : T.col, dk = mix(col, INK, 0.62);
  // neck under the collar
  { const n: P2[] = [[p2[0], p2[1] + 0.03 * k], [chin[0], chin[1] - 0.05 * k]], r = [0.054 * k, 0.05 * k]; g.fillStyle = INK; g.fill(chain(n, r, ow)); g.fillStyle = mul(W.skin, [0.8, 0.72, 0.74]); g.fill(chain(n, r)); }
  fillIn(body, col, () => {
    g.fillStyle = mul(col, [0.6, 0.57, 0.68]); g.beginPath(); g.ellipse(chin[0], chin[1] + 0.012 * k, 0.13 * k, 0.045 * k, 0, 0, 7); g.fill();
    if (h1 && Math.abs(cC) < 0.8) line([side(0.02, 0, 1), [h1.m[0], h1.m[1]]], ow * 0.5, mul(col, SHADE));
    if (T.k === "bare") { run([[-24, 0.72], [-10, 0.69], [0, 0.71], [10, 0.69], [24, 0.72]], ow * 0.5, mul(col, SHADE)); return; }
    if (T.inner) { const q = [surf(-13, 1), surf(0, 0.66), surf(13, 1)]; if (q.every((z) => z.vis)) { g.fillStyle = T.inner; g.beginPath(); q.forEach((z, i) => (i ? g.lineTo(...z.p) : g.moveTo(...z.p))); g.fill(); } }
    const fr = surf(0, 0.5); if (fr.vis) { const lo = h1 ? [surf(0, 0).p, [h1.m[0] + surf(0, 0).p[0] - axis(0)[0], h1.m[1]] as P2] : [surf(0, 0.02).p]; line([surf(0, T.inner ? 0.68 : 0.98).p, surf(0, 0.7).p, surf(0, 0.35).p, ...lo.slice(0, T.k === "kurta" ? 0 : 2)], ow * 0.62, dk); }
    if (T.buttons) for (const f of T.k === "kurta" ? [0.9, 0.78, 0.66] : [0.84, 0.66, 0.48, 0.12]) { const q = surf(T.k === "coat" ? -5 : 0, f); if (q.vis) { g.fillStyle = INK; g.beginPath(); g.arc(q.p[0], q.p[1], 0.0125 * k, 0, 7); g.fill(); g.fillStyle = T.buttons; g.beginPath(); g.arc(q.p[0], q.p[1], 0.0085 * k, 0, 7); g.fill(); } }
    if (T.pockets) for (const s of [-1, 1]) run([[s * 22, 0.7], [s * 24, 0.76], [s * 46, 0.76], [s * 48, 0.7]], ow * 0.5, dk);
    if (T.belt) { const q = [-90, -60, -30, 0, 30, 60, 90].map((a) => [a, 0.24 - 0.02 * Math.cos((a * Math.PI) / 180)] as [number, number]); line([side(0.24, hipW * 1.3, 1), side(0.24, hipW * 1.3, -1)], 0.05 * k, INK); line([side(0.24, hipW * 1.3, 1), side(0.24, hipW * 1.3, -1)], 0.034 * k, T.belt); void q; const bk = surf(0, 0.24); if (T.buckle && bk.vis) { g.fillStyle = INK; g.fillRect(bk.p[0] - 0.024 * k, bk.p[1] - 0.022 * k, 0.048 * k, 0.044 * k); g.fillStyle = T.buckle; g.fillRect(bk.p[0] - 0.016 * k, bk.p[1] - 0.015 * k, 0.032 * k, 0.03 * k); } }
    for (const o of W.over ?? []) if (o.k === "strap") { const a = side(1.02, 0.055 * k, 1), c = side(0.05, hipW * 1.05, -1); line([a, c], 0.04 * k, INK); line([a, c], 0.024 * k, o.col); }
    if (T.trim && h1) line([h1.l, h1.m, h1.r], 0.03 * k, T.trim);
  });
  if (T.k !== "bare") { const c = T.collar ?? T.col, y = 0.99; const q = [surf(-62, y, 0.075, 0.066), surf(-28, y - 0.05, 0.078, 0.072), surf(-3, y - 0.13, 0.07, 0.078)], q2 = [surf(62, y, 0.075, 0.066), surf(28, y - 0.05, 0.078, 0.072), surf(3, y - 0.13, 0.07, 0.078)]; for (const z of [q, q2]) if (z.filter((m) => m.vis).length > 1) { line(z.map((m) => m.p), 0.042 * k, INK); line(z.map((m) => m.p), 0.024 * k, c); } if (!surf(0, 0.9).vis) { const z = [surf(130, y).p, surf(180, y - 0.02).p, surf(-130, y).p]; line(z, 0.044 * k, INK); line(z, 0.026 * k, c); } }
  for (const o of W.over ?? []) if (o.k === "scarf" || o.k === "shawl") { const w = (o.k === "shawl" ? 0.07 : 0.045) * k, a = side(0.96, 0.1 * k * Math.max(0.55, Math.abs(cC)), 1), c = side(0.96, 0.1 * k * Math.max(0.55, Math.abs(cC)), -1), m = surf(0, 0.86).p, fall = o.k === "shawl" ? [-0.02, 0.1] : [0.42, 0.52], e1 = surf(24, fall[0]).p, e2 = surf(-20, fall[1]).p, q1 = chain([a, m, [e1[0] + lag * 0.8, e1[1]]], [w * 0.8, w * 0.8, w * 0.72]), q2 = chain([c, m, [e2[0] + lag, e2[1]]], [w * 0.8, w * 0.8, w * 0.72]); for (const [q, z] of [[q2, chain([c, m, [e2[0] + lag, e2[1]]], [w * 0.8, w * 0.8, w * 0.72], ow)], [q1, chain([a, m, [e1[0] + lag * 0.8, e1[1]]], [w * 0.8, w * 0.8, w * 0.72], ow)]] as const) { g.fillStyle = INK; g.fill(z); g.fillStyle = o.col; g.fill(q); } line([[e1[0] - w * 0.6 + lag * 0.8, e1[1] + w * 0.2], [e1[0] + w * 0.6 + lag * 0.8, e1[1] + w * 0.2]], ow * 0.9, o.col2 ?? dk); }
  for (const i of [0, 1] as const) if (armLayer[i] === "front") arm(i, false);
  head("head");
  for (const i of [0, 1] as const) if (armLayer[i] === "over") arm(i, false);
};
const chins: Record<string, [number, number]> = {};
const ids = new WeakMap<object, number>(); let nid = 0;
const key = (W: Wear, v: string) => { let i = ids.get(W.head); if (i === undefined) { i = nid++; ids.set(W.head, i); } return `${i}${v}${W.seed ?? 1}`; };
const NUL = (() => { const f: () => unknown = () => p, p: unknown = new Proxy(f, { get: () => f, set: () => true, apply: () => p }); return p as CanvasRenderingContext2D; })();
