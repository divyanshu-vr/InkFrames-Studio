// Costume parts and hand props for the Indian cast (owned by the CHAR agent). Everything is drawn in the reference
// construction: flat fills with a broad painted crescent / gradient, the plum thick-thin outline weighted away from the
// light, few details (at most ~5 per garment), thin inner lines at ~0.4x the outline. Units: u = 1 % of the head width.
import {
  Pen, P2, Blob, Outfit, Held, Pose, INK, WHITE, GOLD, GOLD_D, SH_GOLD, SH_CLOTH, SH_SKIN, SH_FELT,
  mul, shade, mix, luma, shadowOf, rnd, rad, clamp, rotPts, lerp2, curve, spline, ellPts, rrect, taper, taperPath, blobPts, cw, centroid,
} from "./toonbase";

// ---------------- palette ----------------
export const RED = "#d42f3a", SAFFRON = "#f28c28", MAROON = "#8e2449", PINK = "#e8457a", GREEN = "#2f9a5a", LEAF = "#3f8f3a";
export const NAVY = "#24386f", CREAM = "#f6ecd6", BRASS = "#d9a03a", CLAY = "#c4643c", PEARL = "#fbf6ec", SILVER = "#d6dce6";
export const MARIGOLD = "#ff9a1f", YELLOW = "#f6c228", HIBISCUS = "#e0262f", LOTUS = "#f48fb1", TEAL = "#1f9e8a", PEACOCK = "#1d4fbf";

// =====================================================================================================================
// THE TUGHLAQ WARDROBE (1330 court and village, today's school). Costume extensions live in Outfit.tx (TOutfit): toon.ts
// carries them through untouched and only dress.ts reads them, so new costumes need no toon.ts change.
// =====================================================================================================================
/** beards drawn by dress.ts in BOTH views. Leave Outfit.beard unset for these: toon.ts's own side-view beard is a dark
 *  wedge that drops the mouth (it read as a scream, ENGINE_AUDIT §2). Set Outfit.moustache to the beard colour so the
 *  profile moustache matches. */
export type Beard = {
  /** short = trimmed royal beard; long = onto the chest; full = round, bushy; goatee = chin tuft */
  k: "short" | "long" | "full" | "goatee";
  col: string;
  /** grey strands mixed in, 0..1 (the Sultan three years later) */
  grey?: number;
  /** length of a long beard below the chin in head heights (default 0.62: onto the chest) */
  len?: number;
};
/** a coat on toon.ts's long-coat path (Outfit.top = COAT: bean torso + skirt): tatar = the Turkic coat, left flap
 *  over right, tied under the right arm; robe = the side-tied white robe; guard = knee coat over mail; tunic = a plain
 *  knee tunic (servants). The side view keeps toon.ts's mid-calf skirt. */
export type Coat = {
  /** + the rockets film: jama (Hyder's fitted white bodice and full ankle skirt), mysore (a short scarlet jacket over a
   *  white knee kurta: rocket men, line infantry, mahouts), regimental (the 18th-c. long-skirted military coat: lapels,
   *  waistcoat, turnbacks), tail (Key's cutaway tailcoat), great (Congreve's long open greatcoat over a dark coat) */
  k: "tatar" | "robe" | "guard" | "tunic" | "jama" | "mysore" | "regimental" | "tail" | "great";
  /** rockets: facing colour (lapels, collar, cuffs), the waistcoat / inner coat, the kurta skirt under a mysore jacket,
   *  the greatcoat's fur, gold lace, a sash stripe and tassels */
  facing?: string; inner?: string; skirtCol?: string; fur?: string; lace?: string; stripe?: string; tassel?: string;
  /** rockets: the turnback (skirt lining) colour of a regimental coat */
  turnback?: string;
  /** hem height above the soles in head heights (0.3 = mid-calf, 0.45 = knee) */
  hem?: number;
  /** closure edge and hem band colour */
  trim?: string;
  belt?: "plaque" | "leather" | "sash" | "cloth";
  beltCol?: string;
  /** soft boot shafts up to the hem (front view; the side view shows Outfit.pants on the legs) */
  boots?: string;
  /** gold upper-arm bands (tiraz) */
  tiraz?: string;
  /** fleece collar (the horse trader's sheepskin) */
  fleece?: string;
  /** a hem band in the trim colour */
  hemBand?: boolean;
};
export type TX = {
  bd?: Beard;
  coat?: Coat;
  /** the treasurer's open indigo overcoat over the cream gown (Outfit.lower = "robe"), with a sash and a pen-case */
  over?: { col: string; sash: string; penCase?: string };
  /** hair styles of this film: topknot (village men and kids), school (side part), cowlick (the scissors kid),
   *  pigtails (school girls, ribbons in Outfit.hatCol), balding (the canteen uncle) */
  hairT?: "topknot" | "school" | "cowlick" | "pigtails" | "balding";
  /** carried load drawn with the figure (crowds): a sack on the back, a pot or a basket of copper on the head */
  load?: "sack" | "pot" | "potBrass" | "basket";
  /** the village woman's odhni over the head and across the body, tie-dye dots */
  odhni?: { col: string; dots?: string; border?: string };
  /** bare midriff between the choli and the ghagra */
  midriff?: boolean;
  /** a shawl over both shoulders falling down the front */
  shawl?: { col: string; border?: string };
  /** an apron (bib + skirt) and its colour; leather = the mint worker's smith apron */
  apron?: { col: string; leather?: boolean };
  /** modern: V-neck sweater (Outfit.jacket = sweater colour) over a white collar */
  sweater?: boolean;
  /** modern: school shirt with a striped tie [tie, stripe], crooked = the scissors kid's loose tie */
  tie?: { col: string; stripe: string; crooked?: boolean };
  /** modern: a pinafore over the shirt (Outfit.lower = "skirt"); skirt hem in head heights above the soles */
  pinafore?: string;
  skirtHem?: number;
  /** white socks above the shoes (modern kids) */
  socks?: boolean;
  /** the scissors kid's band-aid on the cheek */
  plaster?: boolean;
  /** a wrist watch (modern) */
  watch?: boolean;
  /** a cloth towel over one shoulder (the canteen uncle's red-check gamcha) */
  towel?: string;
  /** a reed pen tucked behind the ear (the money changer) */
  earPen?: boolean;
  /** one gold hoop earring (the goldsmith) */
  hoop?: boolean;
  /** plaits hanging behind the shoulders (amirs: "hair plaited with silk tassels") */
  plaits?: string;
  /** dhoti hitched up above the knee (the goldsmith at his anvil) */
  hitched?: boolean;
  /** a sword in its scabbard at the hip (guards) */
  scabbard?: boolean;
  /** a cloth money pouch at the belt (the merchant) */
  pouch?: string;
  /** the small turban's loose end sticks up at a jaunty angle (the goldsmith) */
  jaunty?: boolean;
  /** moustache shape beyond Outfit.stache: droop = the long Turkic moustache falling past the mouth (horse trader) */
  stacheT?: "droop";
  /** body marks on a bare torso: navel + chest arcs (strong = the mint worker) */
  chest?: "belly" | "strong";
  /** the herald's kettledrum is Outfit.dhak (dhakDrum draws the nagara here) */
  /** the rockets film's extensions (hair, sideburns, belts, legs, kilt, cloak, modern tops): RDress below */
  r?: RDress;
  /** "Birbal's Khichdi": turbans, the plume, coats in both views, shawls and quilts, marks: BDress below */
  b?: BDress;
};
export type TOutfit = Outfit & { tx?: TX };
const NOTX: TX = {};
/** the Tughlaq extensions of an outfit (empty for Diwali-style outfits) */
export const xo = (o: Outfit): TX => (o as TOutfit).tx ?? NOTX;
/** toon.ts's long-coat code path (bean torso + skirt below the knee in both views); dress.ts draws the coat of this
 *  film on it. (The name is toon.ts's; nothing on screen is an angarkha.) */
export const COAT = "angarkha" as const;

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
  /** optional (MOTION): vertical shift of the face features (nod), so a beard's mouth window follows the mouth */
  fy?: number;
  /** CAST-2: the head seen from BEHIND (FrontOpts.rear): no hair styles' faces, the hat's back */
  back?: boolean;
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
  // ---- Tughlaq: aventail under the helmet, plaits, pigtails, the sack on the back (profile). toon.ts drawHat() (a hat
  // flying off on its own card) strips the hair: then only the headgear is drawn ----
  const T = xo(o), hatOnly = o.hair === undefined;
  if (o.hat === "helmet") aventail(c);
  if (T.plaits && !hatOnly) plaitsBehind(c, T.plaits);
  if (T.hairT === "pigtails" && !hatOnly) pigtailsBehind(c);
  if (T.load === "sack" && c.profile) sackOnBack(c);
  if (T.odhni && c.profile) {
    const od = T.odhni, mass = spline([[cx - 0.1 * a, c.crown - 0.02 * HH], [cx - 1.14 * a, hc - 0.1 * b], [cx - 1.0 * a, c.chin + 0.62 * HH], [cx - 0.42 * a, c.chin + 0.7 * HH], [cx - 0.3 * a, hc + 0.5 * b]], 5, true);
    p.gradFill(mass, od.col, mul(od.col, SH_CLOTH), light, 0.2); p.inkLine(mass, ow * 0.85, thick);
  }
  rocketsBehind(c, hatOnly);
  bBehind(c);
  void sultanTail;
};

/** body part of long hair / the pallu hood: behind the shoulders and the back (drawn before the torso) */
export const hairBack = (c: HeadCtx) => {
  const { p, o, cx, hc, H, u, light, thick, ow, HH } = c, a = H.a;
  if (xo(o).load === "sack" && !c.profile) sackOnBack(c);
  if (xo(o).odhni && !c.profile) { odhniHead(c, true); return; }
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
  const T = xo(o), hatOnly = o.hair === undefined || !!c.back;
  // ---- Tughlaq: profile beard (front-view beards are beardDraw's), the new hair (not on a flying hat: drawHat) ----
  if (c.profile && T.bd && !hatOnly) beardProfile(c, T.bd);
  if (T.hairT && !T.odhni && !hatOnly) hairTughlaq(c, T.hairT);
  if (T.r && !hatOnly) rocketsHair(c, T.r);
  // ---- hair ----
  const hk = T.hairT || c.back ? undefined : o.hairK;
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
  // ---- Tughlaq headgear (Outfit.hat names of this film) ----
  let top = c.crown - 0.04 * HH;
  if (T.odhni) { odhniHead(c, false); top = c.crown - 0.06 * HH; }
  if (hat === "sultan") { sultanHat(c); brim = true; brow = 18.5; top = c.crown - 0.48 * HH; }
  else if (hat === "bigTurban") { bigTurban(c); brim = true; brow = 20; top = c.crown - 0.58 * HH; }
  else if (hat === "turban" || hat === "smallTurban" || hat === "amirTurban") {
    const small = hat === "smallTurban", amir = hat === "amirTurban";
    if (amir) feltDome(c, c.crown - 0.06 * HH, 0.27 * HH, 0.23 * W, o.hatCol2 ?? "#a8322e");
    const r = wrapTurban(c, { col: o.hatCol ?? "#f7f3ea", w: small ? 0.52 : amir ? 0.54 : 0.56, h: small ? 0.4 : amir ? 0.42 : 0.52, base: small ? 0.29 : 0.28, round: small ? 2.5 : 2.3,
      wraps: small ? 2 : 3, cross: !small, knot: small, tailUp: !!T.jaunty, stripe: o.hatCol3 });
    brim = true; brow = 18; top = r.top;
  }
  else if (hat === "feltCap") { feltCap(c); brim = true; brow = 17; top = c.crown - 0.6 * HH; }
  else if (hat === "skullcap") { skullcap(c); brow = 19; top = c.crown - 0.04 * HH; }
  else if (hat === "helmet") { helmet(c); brim = true; brow = 17; top = c.crown - 0.4 * HH; }
  else if (hat === "brimCap") { brimCap(c); brim = true; brow = 17.5; top = c.crown - 0.04 * HH; }
  else if (hat === "headband") { headband(c); brow = 18; }
  else { const rh = rocketsHat(c) ?? bHat(c); if (rh) { brim = rh.brim; brow = rh.brow; top = rh.top; } }
  if (T.earPen && !c.profile && !hatOnly) earPen(c);
  if (T.load === "pot" || T.load === "potBrass" || T.load === "basket") headLoad(c, T.load, top);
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

// ---------------- Tughlaq headgear ----------------
/** the contiguous run of a closed clockwise contour above y = line(x), closed back along the line (m samples) */
const aboveLine = (pts: P2[], line: (x: number) => number, m = 14): P2[] => {
  const n = pts.length, keep = (q: P2) => q[1] < line(q[0]);
  let start = pts.findIndex((q, i) => keep(q) && !keep(pts[(i + n - 1) % n]));
  if (start < 0) start = 0;
  const run: P2[] = [];
  for (let j = 0; j < n; j++) { const q = pts[(start + j) % n]; if (!keep(q)) break; run.push(q); }
  if (run.length < 3) return [];
  const a = run[run.length - 1], b = run[0];
  for (let i = 1; i < m; i++) { const x = a[0] + ((b[0] - a[0]) * i) / m; run.push([x, line(x)]); }
  return run;
};
/** which side a one-sided head detail (knot, tail, plait) sits on: away from the facing side; seeded when facing 0 */
const awaySide = (c: HeadCtx, k = 41) => (c.profile ? -1 : c.facing ? -Math.sign(c.facing) : rnd(c.seed, k) < 0.5 ? -1 : 1);
const SH_WHITE_CLOTH: [number, number, number] = [0.84, 0.82, 0.9];
const clothShadow = (col: string) => (luma(col) > 0.82 ? mul(col, SH_WHITE_CLOTH) : mul(col, SH_CLOTH));
const foldOf = (col: string) => (luma(col) > 0.82 ? mul(col, [0.72, 0.71, 0.8]) : mul(col, [0.66, 0.64, 0.7]));

type TurbanSpec = {
  col: string;
  /** half-width of the puffy body (head widths), total height (head heights), base line below the crown (head heights) */
  w: number; h: number; base?: number;
  /** superellipse exponent of the top: 2 = round, 3 = boxy */
  round?: number;
  /** wrap folds; cross = alternating slopes that meet in a V over the forehead */
  wraps?: number; cross?: boolean;
  /** a knot on one side with a tail; tailUp = the end sticks up (the goldsmith's jaunty turban) */
  knot?: boolean; tailUp?: boolean;
  /** a thin coloured stripe along every wrap */
  stripe?: string;
  /** rockets: one broad band round the base (the Madras sepoy's blue band) */
  band?: string;
};
/** a wrapped turban: a puffy cloth body cut by a base line that follows the skull, wrap folds, optional knot + tail.
 *  Returns the y of its top (front view, unrotated) and its base line. */
const wrapTurban = (c: HeadCtx, s: TurbanSpec): { top: number; yb: number } => {
  const { p, cx, u, light, thick, ow, HH, W } = c, a = c.H.a, prof = c.profile;
  const yb = c.crown + (s.base ?? 0.3) * HH, hh = s.h * HH * (prof ? 1.28 : 1), A = s.w * W * (prof ? 0.94 : 1), B = 0.62 * hh;
  const ox = prof ? -0.08 * W : 0.015 * W * c.facing, f = prof ? 1 : c.facing;
  const yc = yb - 0.4 * hh;                                                      // widest a little above the forehead
  const blob = blobPts(cx + ox, yc, { a: A, b: B, nTop: s.round ?? 2.4, nBot: 2.2, egg: -0.05, asym: prof ? -0.06 : 0.03 * f, rot: 0, noise: 0.009, seed: c.seed + 50 }, 84);
  // base line: sags with the forehead; in profile it slants down toward the back of the head
  const line = prof
    ? (x: number) => yb + 0.3 * HH * clamp((cx + 0.35 * a - x) / (1.35 * a), 0, 1) ** 1.3
    : (x: number) => yb + 4 * u * (1 - clamp(((x - cx) / (0.5 * W)) ** 2, 0, 1));
  const body = R(c, aboveLine(blob, line, 16));
  if (body.length < 3) return { top: yb - hh, yb };
  let top = Infinity;
  for (const q of body) top = Math.min(top, q[1]);
  if (s.knot && !prof) turbanTail(c, s, yb, A, ox, false);
  p.gradFill(body, s.col, clothShadow(s.col), light, 0.28);
  const fold = foldOf(s.col), hi = mix(s.col, WHITE, 0.55), n = s.wraps ?? 3;
  p.clip(body, () => {
    for (let i = 0; i < n; i++) {
      const y0 = yb - ((i + 0.75) / (n + 0.55)) * (yb - top);
      const sl = (s.cross && i % 2 ? -1 : 1) * 0.07 * HH * (prof ? -1.4 : 1), bow = 0.035 * HH;
      const L: P2 = [cx + ox - 1.2 * A, y0 + sl], M: P2 = [cx + ox + (prof ? 0.1 * W : 0.06 * W * f), y0 - bow], Rr: P2 = [cx + ox + 1.2 * A, y0 - sl];
      const cv = curve(L, M, Rr, 14);
      p.stroke(R(c, cv), 1.5 * u, fold);
      p.stroke(R(c, cv.map(([x, y]) => [x, y - 2.4 * u] as P2)), 0.9 * u, hi);
      if (s.stripe) p.stroke(R(c, cv.map(([x, y]) => [x, y + 2.6 * u] as P2)), 1.1 * u, s.stripe);
    }
    // the cloth tucks in a soft V over the forehead (front view)
    if (!prof && s.cross) {
      const vx = cx + 0.06 * W * f;
      p.stroke(R(c, [[vx - 0.2 * W, yb - 0.3 * (yb - top)], [vx, yb + u], [vx + 0.2 * W, yb - 0.3 * (yb - top)]]), 1.3 * u, fold);
    }
    // rockets: one broad coloured band round the base of the turban
    if (s.band) {
      const bl: P2[] = [];
      for (let i = 0; i <= 16; i++) { const x = cx + ox - 1.3 * A + (2.6 * A * i) / 16; bl.push([x, line(x) - 0.075 * HH - (prof ? 0.02 * HH * ((cx - x) / A) : 0)]); }
      p.stroke(R(c, bl), 0.085 * HH, INK);
      p.stroke(R(c, bl), 0.066 * HH, s.band);
      p.stroke(R(c, bl.map(([x, y]) => [x, y - 0.018 * HH] as P2)), 0.9 * u, mix(s.band, WHITE, 0.35));
    }
  });
  p.inkRing(body, ow * 0.88, thick);
  if (s.knot && !prof) turbanTail(c, s, yb, A, ox, true);
  return { top, yb };
};
/** the turban's knot and its loose end: behind = the hanging end (drawn first), front = the knot over the cloth */
const turbanTail = (c: HeadCtx, s: TurbanSpec, yb: number, A: number, ox: number, front: boolean) => {
  const { p, cx, u, light, thick, ow, HH } = c, sd = awaySide(c, 43);
  const kx = cx + ox + sd * 0.86 * A, ky = yb - 0.3 * s.h * HH;
  if (!front) {
    const pts: P2[] = s.tailUp
      ? [[kx - sd * 5 * u, ky + 3 * u], [kx + sd * 9 * u, ky - 0.16 * HH], [kx + sd * 27 * u, ky - 0.36 * HH], [kx + sd * 15 * u, ky - 0.13 * HH], [kx + sd * 4 * u, ky - 3 * u]]
      : [[kx - sd * 3 * u, ky], [kx + sd * 8 * u, ky + 0.12 * HH], [kx + sd * 9 * u, ky + 0.27 * HH], [kx + sd * 1 * u, ky + 0.25 * HH], [kx - sd * 2 * u, ky + 0.09 * HH]];
    const tp = R(c, spline(pts, 5, true));
    p.gradFill(tp, s.col, clothShadow(s.col), light, 0.25); p.inkLine(tp, ow * 0.75, thick);
    if (s.stripe) p.clip(tp, () => p.stroke(R(c, [lerp2(pts[0], pts[2], 0.1), lerp2(pts[0], pts[2], 0.95)]), 1.6 * u, s.stripe!));
    return;
  }
  const k = R(c, ellPts(kx, ky, 6 * u, 5.2 * u, 0, 360, 20 * sd));
  p.gradFill(k, s.col, clothShadow(s.col), light, 0.3); p.inkRing(k, ow * 0.7, thick, 0.35);
  p.stroke(R(c, [[kx - 4 * u, ky - 2 * u], [kx + 3 * u, ky + 3 * u]]), 1.1 * u, foldOf(s.col));
};

/** the Sultan's headgear (VISUAL_PLAN §3): a white turban wrapped round a FOUR-CORNERED GOLD CAP that rises out of
 *  the wraps, a small ruby on its front corner, a gold finial. No plume, no turban jewel (sarpech = Mughal). */
const sultanHat = (c: HeadCtx) => {
  const { HH, W } = c;
  const spec: TurbanSpec = { col: c.o.hatCol ?? "#f8f5ee", w: 0.55, h: 0.42, base: 0.22, round: 2.3, wraps: 3, cross: true };
  const ringTop = c.crown + 0.22 * HH - 0.42 * HH;
  goldCap4(c, ringTop + 0.13 * HH, 0.44 * HH, 0.3 * W);
  wrapTurban(c, spec);
  // the ruby sits on the cap's front corner, just above the wraps
  const { p, u, cx } = c, f = c.profile ? 0.55 : c.facing, rx = cx + (c.profile ? -0.03 * W : 0) + f * 0.045 * W;
  const [jx, jy] = R(c, [[rx, ringTop - 0.05 * HH]])[0];
  p.ell(jx, jy, 5.2 * u, 6.4 * u, mul(GOLD, [0.95, 0.86, 0.72]), 1.4 * u);
  p.ell(jx, jy + 0.3 * u, 3 * u, 4 * u, c.o.gem ?? "#c8102e", 0.9 * u);
  p.dot(jx - 0.9 * u, jy - 1.2 * u, 0.9 * u, "#ff9aa0");
};
/** a gold cap with four corners (front view: the front corner as a ridge over the face, two side corners as
 *  shoulders), drawn from yB (hidden in the turban) up hgt */
const goldCap4 = (c: HeadCtx, yB: number, hgt: number, w: number) => {
  const { p, cx, u, light, thick, ow, W } = c, prof = c.profile, f = prof ? 0.55 : c.facing;
  const X = cx + (prof ? -0.03 * W : 0), rx = X + f * 0.16 * w;
  const sk = prof ? 0.14 * w : 0;                                             // profile: the cap leans back a touch
  const pts: P2[] = [[X - w, yB], [X - 1.05 * w, yB - 0.4 * hgt], [X - 0.95 * w - sk, yB - 0.66 * hgt], [X - 0.52 * w + 0.12 * f * w - sk, yB - 0.86 * hgt], [rx - sk * 0.5, yB - hgt],
    [X + 0.52 * w + 0.12 * f * w - sk * 0.3, yB - 0.86 * hgt], [X + 0.95 * w, yB - 0.66 * hgt], [X + 1.05 * w, yB - 0.4 * hgt], [X + w, yB]];
  const cap = R(c, spline(pts, 5, true));
  const shadowSide = Math.cos(light) < 0 ? 1 : -1, g0 = GOLD, gd = mul(GOLD, [0.86, 0.74, 0.62]);
  p.gradFill(cap, g0, mul(g0, SH_GOLD), light, 0.35);
  p.clip(cap, () => {
    // the facet on the shadow side of the front corner
    const apex = pts[4];
    p.poly(R(c, [[apex[0], apex[1] - 4 * u], [apex[0] + f * 0.05 * w, yB + 4 * u], [X + shadowSide * 1.3 * w, yB + 4 * u], [X + shadowSide * 1.3 * w, yB - hgt - 6 * u]]), mul(gd, [1, 1, 1]), 0);
    // corner seams + a row of small pearls along the panels
    p.stroke(R(c, [[apex[0], apex[1]], [apex[0] + f * 0.05 * w, yB]]), 1.7 * u, mul(GOLD, [0.66, 0.5, 0.36]));
    for (const sd of [-1, 1]) p.stroke(R(c, [pts[sd < 0 ? 2 : 6], [X + sd * 0.88 * w, yB]]), 1.1 * u, mul(GOLD, [0.72, 0.58, 0.44]));
    gems(p, R(c, along([[X - 0.72 * w, yB - 0.42 * hgt], [rx, yB - 0.7 * hgt], [X + 0.72 * w, yB - 0.42 * hgt]], 7, 0.05, 0.95)), 1.25 * u, [PEARL], 0.5 * u);
  });
  p.inkRing(cap, ow * 0.82, thick, 0.35);
  // finial
  const [fx, fy] = R(c, [[pts[4][0], yB - hgt - 2.5 * u]])[0];
  p.ell(fx, fy, 3.6 * u, 3.6 * u, GOLD, 1.2 * u);
  p.poly(R(c, [[pts[4][0] - 1.6 * u, yB - hgt - 5 * u], [pts[4][0], yB - hgt - 12 * u], [pts[4][0] + 1.6 * u, yB - hgt - 5 * u]]), GOLD, 1 * u);
};
/** a round felt dome peeking out of a short turban (amirs; never gold: that is the Sultan's) */
const feltDome = (c: HeadCtx, yB: number, hgt: number, w: number, col: string) => {
  const { p, cx, u, light, thick, ow, W } = c, X = cx + (c.profile ? -0.04 * W : 0);
  const pts: P2[] = [[X - w, yB], [X - w * 1.02, yB - 0.55 * hgt], [X - 0.6 * w, yB - 0.92 * hgt], [X, yB - hgt], [X + 0.6 * w, yB - 0.92 * hgt], [X + w * 1.02, yB - 0.55 * hgt], [X + w, yB]];
  const d = R(c, spline(pts, 5, true));
  p.gradFill(d, col, mul(col, SH_FELT), light, 0.3); p.inkRing(d, ow * 0.8, thick, 0.35);
  const [kx, ky] = R(c, [[X, yB - hgt - 2 * u]])[0];
  p.ell(kx, ky, 3.2 * u, 3 * u, mix(col, INK, 0.25), 1 * u);
};
/** the treasurer's big round white turban (a scholar's imama) */
const bigTurban = (c: HeadCtx) => {
  wrapTurban(c, { col: c.o.hatCol ?? "#f8f6f0", w: 0.66, h: 0.78, base: 0.24, round: 2.05, wraps: 5, cross: true });
};
/** the Turkic high felt cap (Ibn Battuta's Turk: "a sheep's wool cloak and a high cap"): a tall cream felt crown
 *  leaning to one side, an upturned fur brim split over the forehead, a small red knob */
const feltCap = (c: HeadCtx) => {
  const { p, cx, u, light, thick, ow, HH, W } = c, prof = c.profile, f = prof ? 1 : c.facing;
  const felt = c.o.hatCol ?? "#eee3cc", fur = c.o.hatCol2 ?? "#6b4a33", knob = c.o.hatCol3 ?? "#c8283a";
  const yb = c.crown + 0.28 * HH, lean = prof ? -1 : f ? -f : rnd(c.seed, 44) < 0.5 ? -1 : 1, X = cx + (prof ? -0.05 * W : 0);
  // crown: a tall soft cone
  const tip: P2 = [X + lean * 0.1 * W, c.crown - 0.6 * HH];
  const cone: P2[] = [[X - 0.43 * W, yb - 0.04 * HH], [X - 0.44 * W, yb - 0.22 * HH], [X - 0.3 * W + lean * 0.03 * W, yb - 0.52 * HH], [tip[0] - 0.09 * W, tip[1] + 0.12 * HH],
    [tip[0] - lean * 0.02 * W, tip[1]], [tip[0] + 0.07 * W, tip[1] + 0.14 * HH], [X + 0.3 * W + lean * 0.03 * W, yb - 0.5 * HH], [X + 0.44 * W, yb - 0.22 * HH], [X + 0.43 * W, yb - 0.04 * HH]];
  const cp = R(c, spline(cone, 5, true));
  p.gradFill(cp, felt, mul(felt, [0.8, 0.77, 0.84]), light, 0.3);
  p.clip(cp, () => {
    p.stroke(R(c, curve([X + 0.02 * W * f, yb - 0.05 * HH], [X + lean * 0.02 * W, yb - 0.45 * HH], [tip[0], tip[1] + 0.04 * HH], 10)), 1.3 * u, mul(felt, [0.7, 0.67, 0.74]));
    for (const k of [-1, 1]) p.stroke(R(c, curve([X + k * 0.26 * W, yb - 0.05 * HH], [X + k * 0.22 * W + lean * 0.03 * W, yb - 0.36 * HH], [tip[0] + k * 0.04 * W, tip[1] + 0.12 * HH], 10)), 1 * u, mul(felt, [0.76, 0.73, 0.8]));
  });
  p.inkRing(cp, ow * 0.85, thick);
  const [kx, ky] = R(c, [[tip[0] - lean * 0.01 * W, tip[1] - 3 * u]])[0];
  p.ell(kx, ky, 4.6 * u, 4.2 * u, knob, 1.3 * u);
  // fur brim: a thick fluffy band, split over the forehead (front view), upturned
  const fluff = (y0: number, w0: number, up: number, n: number, sgn: number): P2[] => {
    const out: P2[] = [];
    for (let i = 0; i <= n; i++) { const t = i / n, x = X - w0 + 2 * w0 * t; out.push([x, y0 - up * (1 - (2 * t - 1) ** 2) + sgn * 1.5 * u * Math.sin(i * 2.1)]); }
    return out;
  };
  const wb = 0.53 * W, top = fluff(yb - 0.11 * HH, wb, -0.02 * HH, 14, 1), bot = fluff(yb + 0.03 * HH, wb * 0.97, -0.035 * HH, 14, -1).reverse();
  const band = R(c, prof ? [...top.map(([x, y]) => [x, y + 0.03 * HH * (x - X) / wb] as P2), ...bot] : [...top, ...bot]);
  p.gradFill(band, fur, mul(fur, [0.7, 0.66, 0.72]), light, 0.3);
  p.clip(band, () => { for (let i = 0; i < 16; i++) { const x = X - wb + (2 * wb * (i + 0.5)) / 16; p.stroke(R(c, [[x, yb - 0.08 * HH], [x + 2 * u, yb]]), 1.2 * u, mix(fur, WHITE, 0.25)); } });
  p.inkRing(band, ow * 0.8, thick, 0.35);
  if (!prof) {
    const vx = X + 0.05 * W * f;
    p.poly(R(c, [[vx - 5 * u, yb - 0.115 * HH], [vx, yb + 0.02 * HH], [vx + 5 * u, yb - 0.115 * HH]]), felt, 1.1 * u);
  }
};
/** the herald's gilded skullcap: a gold dome hugging the crown, panel seams, a dotted band, a top knob */
const skullcap = (c: HeadCtx) => {
  const { p, cx, u, light, thick, ow, HH } = c, cut = c.crown + 0.27 * HH;
  const dome = R(c, capAbove(c, (x) => cut + 3 * u * (1 - clamp(((x - cx) / c.H.a) ** 2, 0, 1)), 1.05));
  if (dome.length < 3) return;
  p.gradFill(dome, GOLD, mul(GOLD, SH_GOLD), light, 0.3);
  p.clip(dome, () => {
    const X = cx + (c.profile ? -0.1 * c.W : 0.05 * c.W * c.facing);
    for (const k of c.profile ? [-0.5, 0.1, 0.6] : [-0.62, -0.22, 0.22, 0.62]) p.stroke(R(c, curve([X + k * c.H.a, cut], [X + k * 0.8 * c.H.a, c.crown + 0.06 * HH], [X + k * 0.15 * c.H.a, c.crown - 2 * u], 10)), 1.2 * u, mul(GOLD, [0.7, 0.56, 0.42]));
    p.band(R(c, [[cx - 1.2 * c.H.a, cut - 0.03 * HH], [cx, cut - 0.012 * HH], [cx + 1.2 * c.H.a, cut - 0.03 * HH]]), mul(GOLD, [0.84, 0.7, 0.56]), 0.06 * HH, 0.6 * u);
    gems(p, R(c, along([[cx - 1.0 * c.H.a, cut - 0.03 * HH], [cx, cut - 0.015 * HH], [cx + 1.0 * c.H.a, cut - 0.03 * HH]], 9, 0.05, 0.95)), 1.2 * u, ["#c8283a", "#2e9a63"], 0.5 * u);
  });
  p.inkRing(dome, ow * 0.85, thick);
  const [kx, ky] = R(c, [[cx + (c.profile ? -0.05 * c.W : 0), c.crown - 3.5 * u]])[0];
  p.ell(kx, ky, 4.4 * u, 4 * u, GOLD, 1.3 * u);
};
/** the guard's conical steel helmet: brass band, rivets, a spike (the mail aventail hangs behind, headBehind) */
const helmet = (c: HeadCtx) => {
  const { p, cx, u, light, thick, ow, HH, W } = c, prof = c.profile, steel = c.o.hatCol ?? "#b9c0c8";
  const yb = c.crown + 0.27 * HH, X = cx + (prof ? -0.04 * W : 0), tipY = c.crown - 0.4 * HH;
  const pts: P2[] = [[X - 0.53 * W, yb + 0.01 * HH], [X - 0.52 * W, yb - 0.14 * HH], [X - 0.4 * W, yb - 0.36 * HH], [X - 0.16 * W, yb - 0.56 * HH], [X - (prof ? 0.02 : 0) * W, tipY],
    [X + 0.16 * W, yb - 0.56 * HH], [X + 0.4 * W, yb - 0.36 * HH], [X + 0.52 * W, yb - 0.14 * HH], [X + 0.53 * W, yb + 0.01 * HH]];
  const hp = R(c, spline(pts, 5, true));
  p.gradFill(hp, steel, mul(steel, [0.62, 0.64, 0.72]), light, 0.35);
  p.clip(hp, () => {
    p.stroke(R(c, curve([X - 0.2 * W, yb - 0.1 * HH], [X - 0.14 * W, yb - 0.36 * HH], [X - 0.04 * W, tipY + 0.1 * HH], 10)), 2.2 * u, mix(steel, WHITE, 0.55));
    p.band(R(c, [[X - 0.6 * W, yb - 0.035 * HH], [X, yb - 0.02 * HH], [X + 0.6 * W, yb - 0.035 * HH]]), "#c9a043", 0.07 * HH, 0.7 * u);
    for (const q of along([[X - 0.44 * W, yb - 0.035 * HH], [X + 0.44 * W, yb - 0.035 * HH]], 5)) { const r = R(c, [q])[0]; p.dot(r[0], r[1], 1.6 * u, INK); p.dot(r[0], r[1], 1.0 * u, "#f6e3a0"); }
  });
  p.inkRing(hp, ow * 0.85, thick);
  const [sx, sy] = R(c, [[X - (prof ? 0.02 : 0) * W, tipY]])[0];
  p.stroke([[sx, sy + 2 * u], [sx, sy - 13 * u]], 3.4 * u, INK); p.stroke([[sx, sy + 2 * u], [sx, sy - 12 * u]], 1.8 * u, "#dfe4ea");
  p.ell(sx, sy - 1 * u, 3.6 * u, 3 * u, "#c9a043", 1 * u);
};
/** the mail curtain (aventail) behind a guard's face, hanging from the helmet rim to the shoulders */
const aventail = (c: HeadCtx) => {
  const { p, cx, hc, u, light, thick, ow, HH, W } = c, a = c.H.a, yb = c.crown + 0.27 * HH, mail = "#8e98a4";
  const pts: P2[] = c.profile
    ? [[cx + 0.1 * a, yb], [cx - 1.08 * a, yb + 0.02 * HH], [cx - 1.12 * a, hc + 0.5 * c.H.b], [cx - 0.85 * a, c.chin + 0.12 * HH], [cx - 0.1 * a, c.chin + 0.06 * HH], [cx + 0.1 * a, hc]]
    : [[cx - 1.06 * a, yb], [cx - 1.13 * a, hc + 0.3 * c.H.b], [cx - 1.0 * a, c.chin + 0.12 * HH], [cx, c.chin + 0.17 * HH], [cx + 1.0 * a, c.chin + 0.12 * HH], [cx + 1.13 * a, hc + 0.3 * c.H.b], [cx + 1.06 * a, yb]];
  const sp = R(c, spline(pts, 5, true));
  p.gradFill(sp, mail, mul(mail, [0.6, 0.62, 0.72]), light, 0.25);
  p.clip(sp, () => { for (let r = 0; r < 16; r++) for (let i = 0; i < 22; i++) { const x = cx - 1.25 * a + i * 0.12 * a + (r % 2) * 0.06 * a, y = yb + r * 0.035 * HH; p.arc(x, y, 2.2 * u, 1.8 * u, 0, 180, 0.8 * u, mul(mail, [0.62, 0.64, 0.74])); } });
  p.inkRing(sp, ow * 0.8, thick, 0.35);
  void W;
};
/** a Turkic brimmed cap (some amirs, after the 14th-c. court paintings): white felt dome, upturned brim with a
 *  coloured underside, split over the forehead, a small knob */
const brimCap = (c: HeadCtx) => {
  const { p, cx, u, light, thick, ow, HH, W } = c, prof = c.profile, felt = c.o.hatCol ?? "#f6f2ea", under = c.o.hatCol2 ?? "#c8283a";
  const cut = c.crown + 0.25 * HH, X = cx + (prof ? -0.04 * W : 0);
  const dome = R(c, capAbove(c, (x) => cut + 2 * u * (1 - clamp(((x - cx) / c.H.a) ** 2, 0, 1)), 1.07));
  if (dome.length > 2) { p.gradFill(dome, felt, mul(felt, [0.82, 0.8, 0.9]), light, 0.3); p.inkRing(dome, ow * 0.85, thick); }
  // the brim: one upturned band round the dome, its coloured lining showing, higher at the sides, notched in front
  const f = prof ? 0.5 : c.facing, nx = X + 0.04 * W * f, wbr = (prof ? 0.56 : 0.62) * W;
  const outer: P2[] = [], inner: P2[] = [];
  for (let i = 0; i <= 20; i++) {
    const t = (2 * i) / 20 - 1, x = nx + wbr * t, up = t * t;
    outer.push([x, cut + 0.04 * HH - 0.2 * HH * up ** 1.3]);
    inner.push([nx + 0.8 * wbr * t, cut - 0.02 * HH - 0.13 * HH * up ** 1.2 - (Math.abs(t) < 0.12 ? 0.04 * HH * (1 - Math.abs(t) / 0.12) : 0)]);
  }
  const brim = R(c, [...outer, ...inner.reverse()]);
  p.gradFill(brim, under, mul(under, SH_CLOTH), light, 0.3);
  p.clip(brim, () => p.stroke(R(c, outer.map(([x, y]) => [x, y - 1.6 * u] as P2)), 2.6 * u, felt));
  p.inkRing(brim, ow * 0.75, thick, 0.35);
  const [kx, ky] = R(c, [[X, c.crown - 3 * u]])[0];
  p.ell(kx, ky, 3.6 * u, 3.4 * u, c.o.gem ?? GOLD, 1.1 * u);
};
/** a rolled cloth headband knotted at one side (the mint worker's sweatband, the farmer's band round his topknot) */
const headband = (c: HeadCtx) => {
  const { p, cx, u, light, thick, ow, HH, W } = c, col = c.o.hatCol ?? "#b5542e", prof = c.profile;
  const yb = c.crown + 0.27 * HH, sd = awaySide(c, 45);
  const line = prof ? [[cx + 0.95 * c.H.a, yb - 0.01 * HH], [cx, yb - 0.03 * HH], [cx - 1.04 * c.H.a, yb + 0.06 * HH]] as P2[] : sagLine(cx, yb, 0.515 * W, 4 * u);
  const rl = R(c, line);
  p.band(rl, col, 0.1 * HH, 1.3 * u, "round");
  p.clip(rl.length ? R(c, [...line.map(([x, y]) => [x, y - 0.05 * HH] as P2), ...line.slice().reverse().map(([x, y]) => [x, y + 0.05 * HH] as P2)]) : [], () => {
    for (const q of along(line, 7, 0.08, 0.92)) p.stroke(R(c, [[q[0] - 3 * u, q[1] - 0.04 * HH], [q[0] + 3 * u, q[1] + 0.04 * HH]]), 1.1 * u, mul(col, [0.7, 0.66, 0.7]));
  });
  // knot and two short ends on one side
  const k = R(c, [prof ? [cx - 1.0 * c.H.a, yb + 0.05 * HH] : [cx + sd * 0.5 * W, yb]])[0];
  for (const [dx, dy] of [[14, 6], [9, 16]] as [number, number][]) {
    const e: P2[] = [[k[0], k[1] - 3 * u], [k[0] + sd * dx * u, k[1] + dy * u - 4 * u], [k[0] + sd * (dx - 4) * u, k[1] + dy * u + 2 * u], [k[0], k[1] + 3 * u]];
    p.gradFill(e, col, mul(col, SH_CLOTH), light, 0.3); p.inkLine(e, ow * 0.6, thick);
  }
  p.ell(k[0], k[1], 5.5 * u, 5 * u, col, 1.2 * u);
};
/** today's hair and the 1330 topknot (TX.hairT) */
const hairTughlaq = (c: HeadCtx, k: NonNullable<TX["hairT"]>) => {
  const { p, o, cx, hc, H, u, light, thick, ow, HH } = c, a = H.a, b = H.b, crown = c.crown, prof = c.profile;
  const hair = o.hair ?? "#231a26", lite = mix(hair, WHITE, 0.26), sd = prof ? -1 : c.facing ? Math.sign(c.facing) : rnd(c.seed, 21) < 0.5 ? -1 : 1;
  const capOf = (line: (x: number) => number, kk = 1.035) => R(c, capAbove(c, line, kk));
  if (k === "balding") {
    // bald crown with a shine; hair only round the sides and back
    if (prof) {
      const back = R(c, spline([[cx - 0.3 * a, hc - 0.42 * b], [cx - 0.92 * a, hc - 0.4 * b], [cx - 1.06 * a, hc + 0.05 * b], [cx - 0.9 * a, hc + 0.5 * b], [cx - 0.42 * a, hc + 0.3 * b], [cx - 0.3 * a, hc - 0.1 * b]], 5, true));
      p.poly(back, hair, ow * 0.7);
    } else for (const s of [-1, 1]) {
      const side = R(c, spline([[cx + s * 0.8 * a, hc - 0.5 * b], [cx + s * 1.06 * a, hc - 0.32 * b], [cx + s * 1.08 * a, hc + 0.12 * b], [cx + s * 0.95 * a, hc + 0.3 * b], [cx + s * 0.86 * a, hc - 0.05 * b]], 5, true));
      p.poly(side, hair, ow * 0.7);
    }
    const sh = R(c, curve([cx - 0.42 * a, crown + 0.13 * HH], [cx - 0.24 * a, crown + 0.05 * HH], [cx - 0.02 * a, crown + 0.04 * HH], 8));
    p.stroke(sh, 2.6 * u, mix(c.skin, WHITE, 0.7));
    return;
  }
  if (k === "topknot") {
    const cut = crown + 0.33 * HH;
    const cap = capOf(prof ? (x) => (x < cx - 6 * u ? hc + 0.3 * b : cut) : (x) => cut + 2 * u * Math.sin((x - cx) / (0.2 * a)));
    if (cap.length > 2) { p.gradFill(cap, hair, mul(hair, SH_CLOTH), light, 0.3); p.inkRing(cap, ow * 0.85, thick); }
    const kx = cx + (prof ? -0.3 * a : sd * 0.12 * a), ky = crown - 0.02 * HH, r = 0.19 * a;
    const knot = R(c, ellPts(kx, ky, r, r * 0.9));
    p.gradFill(knot, hair, mul(hair, SH_CLOTH), light, 0.3); p.inkRing(knot, ow * 0.75, thick, 0.35);
    p.arc(kx, ky, r * 0.6, r * 0.5, 200, 330, 1.2 * u, lite);
    p.stroke(R(c, [[kx - r * 0.75, ky + r * 0.72], [kx + r * 0.75, ky + r * 0.72]]), 2.2 * u, o.hatCol2 ?? "#c8283a");
    return;
  }
  if (k === "pigtails") {
    const line = prof ? (x: number) => (x < cx - 4 * u ? hc + 0.55 * b : crown + 0.27 * HH) : (x: number) => { const d = Math.abs(x - cx) / a; return crown + 0.25 * HH + (hc + 0.05 * b - (crown + 0.25 * HH)) * d ** 1.8; };
    const cap = capOf(line);
    if (cap.length > 2) { p.gradFill(cap, hair, mul(hair, SH_CLOTH), light, 0.3); p.inkRing(cap, ow * 0.85, thick); }
    if (!prof) p.stroke(R(c, [[cx, crown + 3 * u], [cx, line(cx) - u]]), 1.4 * u, lite);
    return;
  }
  // school (side part, a swept fringe) / cowlick (the same, with tufts sticking up at the crown)
  const cut = crown + 0.3 * HH;
  const line = prof ? (x: number) => (x < cx - 6 * u ? hc + 0.38 * b : cut + 3 * u)
    : (x: number) => { const t = (x - cx) / a; return cut + 0.05 * HH * clamp(1 - Math.abs(t + 0.35 * sd), 0, 1) + 0.04 * HH * clamp(t * -sd, 0, 1) - 0.02 * HH * clamp(t * sd, 0, 1); };
  const cap = capOf(line, 1.04);
  if (cap.length > 2) {
    p.gradFill(cap, hair, mul(hair, SH_CLOTH), light, 0.3); p.inkRing(cap, ow * 0.85, thick);
    if (!prof) {
      p.stroke(R(c, curve([cx + sd * 0.32 * a, crown + 2 * u], [cx + sd * 0.3 * a, crown + 0.1 * HH], [cx + sd * 0.36 * a, cut - 0.02 * HH], 8)), 1.4 * u, lite);
      for (const t of [-0.15, 0.1]) p.stroke(R(c, curve([cx + (sd * 0.2 + t) * a, crown + 0.06 * HH], [cx + (t - sd * 0.25) * a, crown + 0.16 * HH], [cx + (t - sd * 0.55) * a, cut], 8)), 1.1 * u, lite);
    }
  }
  if (k === "cowlick") {
    const bx = cx + (prof ? -0.35 * a : -sd * 0.22 * a), by = crown + 0.03 * HH;
    for (const [dx, h, lean] of [[-7, 15, -0.5], [0, 21, 0.1], [7, 13, 0.6]] as [number, number, number][]) {
      const t = R(c, [[bx + (dx - 4) * u, by + 2 * u], [bx + (dx + lean * 8) * u, by - h * u], [bx + (dx + 4) * u, by + 2 * u]]);
      p.poly(t, hair, 1.4 * u);
    }
  }
};
/** two school-girl pigtails hanging behind the ears with ribbon bows (front); one behind the head (profile) */
const pigtailsBehind = (c: HeadCtx) => {
  const { p, o, cx, hc, H, u, light, thick, ow, HH } = c, hair = o.hair ?? "#231a26", rib = o.hatCol ?? "#c8283a";
  for (const s of c.profile ? [-1] : [-1, 1]) {
    const x0 = cx + s * (c.profile ? 0.75 : 0.93) * H.a, y0 = hc + 0.2 * H.b;
    const pts = curve([x0, y0], [x0 + s * 0.12 * H.a, y0 + 0.32 * HH], [x0 + s * 0.06 * H.a, y0 + 0.62 * HH], 6);
    pts.forEach((q) => { p.ell(q[0], q[1], 6.6 * u, 7.6 * u, hair, 1.4 * u, 0, 360, 18 * s); p.stroke([[q[0] - 4 * u, q[1] - 2 * u], [q[0] + 3 * u, q[1] + 3 * u]], 1 * u, mix(hair, WHITE, 0.3)); });
    const e = pts[pts.length - 1];
    for (const sg of [-1, 1]) p.poly([[e[0], e[1] + 6 * u], [e[0] + sg * 10 * u, e[1] + 1 * u], [e[0] + sg * 10 * u, e[1] + 12 * u]], rib, 1.2 * u);
    p.ell(e[0], e[1] + 6.5 * u, 3 * u, 3 * u, rib, 1.1 * u);
    p.poly([[e[0] - 4 * u, e[1] + 9 * u], [e[0] + 4 * u, e[1] + 9 * u], [e[0] + 3 * u, e[1] + 19 * u], [e[0] - 3 * u, e[1] + 19 * u]], hair, 1.1 * u);
  }
  void light; void thick; void ow;
};
/** an amir's two plaits falling behind the shoulders, silk tassels at the ends */
const plaitsBehind = (c: HeadCtx, tassel: string) => {
  const { p, o, cx, hc, H, u, HH } = c, hair = o.hair ?? "#231a26";
  for (const s of c.profile ? [-1] : [-1, 1]) {
    const x0 = cx + s * (c.profile ? 0.85 : 0.86) * H.a, y0 = hc + 0.05 * H.b;
    const pts = curve([x0, y0], [x0 + s * 0.16 * H.a, y0 + 0.4 * HH], [x0 + s * 0.12 * H.a, y0 + 0.82 * HH], 7);
    pts.forEach((q, i) => { p.ell(q[0], q[1], 5.4 * u - i * 0.15 * u, 6.6 * u, hair, 1.3 * u, 0, 360, 16 * s); p.stroke([[q[0] - 3 * u, q[1] - 2 * u], [q[0] + 3 * u, q[1] + 2.5 * u]], 0.9 * u, mix(hair, WHITE, 0.3)); });
    const e = pts[pts.length - 1];
    p.poly([[e[0] - 3 * u, e[1] + 4 * u], [e[0] + 3 * u, e[1] + 4 * u], [e[0] + 5 * u, e[1] + 17 * u], [e[0] - 5 * u, e[1] + 17 * u]], tassel, 1.1 * u);
    p.ell(e[0], e[1] + 4 * u, 3.2 * u, 2.6 * u, GOLD, 0.9 * u);
  }
};
/** the village woman's odhni: back = the cloth framing the head and falling behind the shoulders (front view, drawn
 *  before the body), front = the edge over the hair, with tie-dye dots */
const odhniHead = (c: HeadCtx, back: boolean) => {
  const { p, o, cx, hc, H, u, light, thick, ow, HH } = c, a = H.a, b = H.b, od = xo(o).odhni!, col = od.col, dot = od.dots ?? "#fff6e6";
  const dots = (shape: P2[]) => p.clip(shape, () => {
    for (let r = 0; r < 18; r++) for (let i = 0; i < 14; i++) {
      const x = cx - 1.5 * a + i * 0.23 * a + (r % 2) * 0.115 * a, y = c.crown - 0.15 * HH + r * 0.12 * HH;
      if ((r + i) % 3 === 0) continue;
      for (const [dx, dy] of [[0, 0], [1.6, 1.2], [-1.6, 1.2]] as [number, number][]) p.dot(x + dx * u, y + dy * u, 0.95 * u, dot);
    }
  });
  if (back) {
    if (c.profile) return;
    const pts: P2[] = [];
    for (let i = 0; i <= 16; i++) { const t = rad(180 + (180 * i) / 16); pts.push([cx + 1.15 * a * Math.cos(t), hc - 0.04 * HH + 1.13 * b * Math.sin(t)]); }
    pts.push([cx + 1.18 * a, hc + 0.5 * b], [cx + 1.26 * a, c.chin + 0.3 * HH], [cx + 0.4 * a, c.chin + 0.36 * HH], [cx - 0.4 * a, c.chin + 0.36 * HH], [cx - 1.26 * a, c.chin + 0.3 * HH], [cx - 1.18 * a, hc + 0.5 * b]);
    const sp = R(c, spline(pts, 4, true));
    p.gradFill(sp, col, mul(col, SH_CLOTH), light, 0.25); dots(sp); p.inkRing(sp, ow * 0.9, thick);
    return;
  }
  const line = c.profile
    ? (x: number) => (x < cx - 0.1 * a ? hc + 0.45 * b : c.crown + 0.24 * HH + 0.22 * HH * clamp((cx + 0.2 * a - x) / a, 0, 1))
    : (x: number) => { const d = Math.abs(x - cx) / a; return c.crown + 0.24 * HH + (hc + 0.3 * b - (c.crown + 0.24 * HH)) * d ** 2.2; };
  const hl = R(c, capAbove(c, (x) => line(x) + 5 * u, 1.0));
  if (hl.length > 2 && !c.profile) p.poly(hl, o.hair ?? "#231a26", 0);
  const cap = R(c, capAbove(c, line, 1.06));
  if (cap.length < 3) return;
  p.gradFill(cap, col, mul(col, SH_CLOTH), light, 0.25); dots(cap); p.inkRing(cap, ow * 0.9, thick);
  const edge: P2[] = [];
  for (let i = 0; i <= 24; i++) { const x = cx - 0.97 * a + (1.94 * a * i) / 24; if (!c.profile || x > cx - 0.1 * a) edge.push([cx + (x - cx) * 1.04, hc + (line(x) - hc) * 1.04]); }
  if (edge.length > 1) { const re = R(c, edge); p.stroke(re, 4.6 * u, INK); p.stroke(re, 2.6 * u, od.border ?? mix(col, "#7a1f2b", 0.55)); }
};
/** a load on the head: a terracotta or brass pot on a cloth ring, or a basket heaped with copper */
const headLoad = (c: HeadCtx, kind: "pot" | "potBrass" | "basket", top: number) => {
  const { p, cx, u, light, thick, ow, W } = c, X = cx + (c.profile ? -0.04 * W : 0), y0 = top + 2 * u;
  p.ell(X, y0, 0.22 * W, 4 * u, "#d9c9a4", 1.2 * u);
  if (kind === "basket") {
    const bk: P2[] = [[X - 0.36 * W, y0 - 0.2 * W], [X + 0.36 * W, y0 - 0.2 * W], [X + 0.25 * W, y0 - 1 * u], [X - 0.25 * W, y0 - 1 * u]];
    for (let i = 0; i < 9; i++) { const q: P2 = [X - 0.3 * W + i * 0.075 * W, y0 - 0.21 * W - (i % 3) * 2 * u - 2 * u]; p.ell(q[0], q[1], 5 * u, 2.6 * u, "#b06a3b", 1 * u); }
    p.gradFill(bk, "#c99a5a", mul("#c99a5a", SH_CLOTH), light, 0.3);
    p.clip(bk, () => { for (let r = 0; r < 4; r++) p.stroke([[X - 0.4 * W, y0 - 0.17 * W + r * 0.045 * W], [X + 0.4 * W, y0 - 0.17 * W + r * 0.045 * W]], 1.2 * u, "#8a6232"); for (let i = 0; i < 12; i++) p.stroke([[X - 0.36 * W + i * 0.065 * W, y0 - 0.2 * W], [X - 0.33 * W + i * 0.06 * W, y0]], 0.9 * u, "#8a6232"); });
    p.inkRing(bk, ow * 0.75, thick, 0.35);
    return;
  }
  const col = kind === "potBrass" ? "#c9a043" : "#b1593a";
  const body = ellPts(X, y0 - 0.16 * W, 0.24 * W, 0.17 * W);
  p.gradFill(body, col, mul(col, [0.66, 0.58, 0.56]), light, 0.3);
  p.clip(body, () => { p.stroke(curve([X - 0.25 * W, y0 - 0.2 * W], [X, y0 - 0.15 * W], [X + 0.25 * W, y0 - 0.2 * W], 10), 2 * u, mix(col, WHITE, kind === "potBrass" ? 0.5 : 0.25)); if (kind === "pot") p.stroke(curve([X - 0.24 * W, y0 - 0.12 * W], [X, y0 - 0.07 * W], [X + 0.24 * W, y0 - 0.12 * W], 10), 1.4 * u, "#f3e3c3"); });
  p.inkRing(body, ow * 0.8, thick, 0.35);
  const neck: P2[] = [[X - 0.08 * W, y0 - 0.31 * W], [X + 0.08 * W, y0 - 0.31 * W], [X + 0.1 * W, y0 - 0.37 * W], [X - 0.1 * W, y0 - 0.37 * W]];
  p.poly(neck, col, 1.4 * u);
  p.ell(X, y0 - 0.37 * W, 0.12 * W, 2.6 * u, mul(col, [0.8, 0.72, 0.7]), 1.3 * u);
};
/** a sack slung over one shoulder, its tied neck up beside the head (front: before the body; profile: on the back) */
const sackOnBack = (c: HeadCtx) => {
  const { p, cx, u, light, thick, ow, HH, W } = c, sd = c.profile ? -1 : awaySide(c, 47), col = "#e6dcc6";
  const nx = cx + sd * (c.profile ? 0.55 : 0.62) * W, ny = c.chin - 0.04 * HH;
  const pts: P2[] = [[nx - 0.07 * W, ny - 0.02 * HH], [nx + sd * 0.16 * W, ny + 0.12 * HH], [nx + sd * 0.22 * W, ny + 0.5 * HH], [nx + sd * 0.1 * W, ny + 0.8 * HH], [nx - sd * 0.2 * W, ny + 0.76 * HH], [nx - sd * 0.24 * W, ny + 0.42 * HH], [nx - sd * 0.06 * W, ny + 0.1 * HH]];
  const sp = spline(pts, 5, true);
  // undyed cotton (never jute): off-white with soft fold shadows
  p.gradFill(sp, col, "#b5a588", light, 0.3);
  p.clip(sp, () => { for (const t of [0.35, 0.6]) p.stroke(curve([nx - sd * 0.18 * W, ny + t * HH], [nx, ny + (t + 0.06) * HH], [nx + sd * 0.18 * W, ny + t * HH], 8), 1.4 * u, "#c2b294"); p.stroke(curve([nx - sd * 0.02 * W, ny + 0.08 * HH], [nx + sd * 0.06 * W, ny + 0.3 * HH], [nx + sd * 0.02 * W, ny + 0.5 * HH], 8), 1.3 * u, "#c2b294"); });
  p.inkRing(sp, ow * 0.8, thick, 0.35);
  p.stroke([[nx - 0.06 * W, ny + 0.06 * HH], [nx + 0.05 * W, ny + 0.05 * HH]], 2.4 * u, "#8a6a48");
  p.poly([[nx - 0.06 * W, ny + 0.04 * HH], [nx - 0.02 * W, ny - 0.09 * HH], [nx + 0.03 * W, ny - 0.1 * HH], [nx + 0.05 * W, ny + 0.03 * HH]], col, ow * 0.6);
};

/** beards of this film (TX.bd), front view: the jaw and chin covered, a skin window round the mouth so every mouth
 *  shape (and the lip sync) reads; the moustache (stacheDraw) closes the window from above */
const beardT = (c: HeadCtx, fx: number, bd: Beard) => {
  const { p, hc, H, u, light, thick, ow, HH } = c, a = H.a, b = H.b, cx = c.cx;
  const fy = c.fy ?? 0;
  const col = bd.col, k = bd.k, mx = cx + 8 * u * c.facing + (fx - (cx + 7 * u * c.facing)), my = hc + 20 * u + fy;
  const sh = luma(col) > 0.7 ? mul(col, [0.82, 0.8, 0.9]) : mul(col, [0.7, 0.68, 0.76]);
  if (k === "goatee") {
    const g = R(c, spline([[mx - 8 * u, my + 9 * u], [mx + 8 * u, my + 9 * u], [mx + 6 * u, c.chin + 0.06 * HH], [mx + 1 * u, c.chin + 0.2 * HH], [mx - 4 * u, c.chin + 0.06 * HH]], 5, true));
    p.gradFill(g, col, sh, light, 0.3); p.inkRing(g, ow * 0.7, thick, 0.35);
    p.stroke(R(c, [[mx, my + 13 * u], [mx + 1 * u, c.chin + 0.13 * HH]]), 1 * u, mix(col, WHITE, 0.3));
    return;
  }
  const top = k === "long" ? 0.16 : k === "full" ? 0.12 : 0.36, drop = k === "long" ? bd.len ?? 0.62 : k === "full" ? 0.16 : 0.06;
  const lower = c.hp.filter(([, y]) => y > hc + top * b);
  const outer: P2[] = lower.map(([x, y]) => {
    const t = clamp((y - hc) / b, 0, 1), d = k === "full" ? 1.07 : 1.04;
    return [cx + (x - cx) * d, hc + (y - hc) * d + drop * HH * t ** 3];
  });
  if (k === "long") for (const q of outer) { const t = clamp((q[1] - (hc + b)) / (drop * HH), 0, 1); q[0] = mx + (q[0] - mx) * (1 - 0.8 * t ** 0.9); }
  // the window round the mouth holds every mouth shape and viseme (MOTION's widest "A": ~12u half-width, ~15u
  // below the mouth line); the beard is the jaw band and the chin below it, the moustache closes it from above
  const iy = hc + top * b, win = k === "full" ? 15 : 14;
  const inner: P2[] = k === "short"
    ? [[cx - 0.95 * a, iy], [cx - 0.72 * a, my + 7 * u], [mx - win * u - 1 * u, my + 5 * u], [mx - win * u, my + 11 * u], [mx - 8 * u, my + 18 * u], [mx + 8 * u, my + 18 * u],
      [mx + win * u, my + 11 * u], [mx + win * u + 1 * u, my + 5 * u], [cx + 0.72 * a, my + 7 * u], [cx + 0.95 * a, iy]]
    : [[cx - 0.92 * a, iy], [cx - 0.76 * a, hc + 0.44 * b], [mx - win * u - 2 * u, my - 7 * u], [mx - win * u, my + 9 * u], [mx - 8 * u, my + 18 * u], [mx + 8 * u, my + 18 * u],
      [mx + win * u, my + 9 * u], [mx + win * u + 2 * u, my - 7 * u], [cx + 0.76 * a, hc + 0.44 * b], [cx + 0.92 * a, iy]];
  const shape = R(c, cw([...outer, ...spline(inner, 3)]));
  p.gradFill(shape, col, sh, light, 0.25);
  const strand = luma(col) > 0.7 ? mul(col, [0.72, 0.7, 0.8]) : mix(col, WHITE, 0.22);
  p.clip(shape, () => {
    const n = k === "long" ? 6 : 5;
    for (let i = 0; i < n; i++) {
      const t = (i + 0.5) / n - 0.5, x0 = mx + t * 1.3 * a;
      p.stroke(R(c, curve([x0, my + 21 * u], [x0 + t * 6 * u, my + 27 * u + (k === "long" ? 0.2 * HH : 0)], [mx + t * (k === "long" ? 0.3 : 0.9) * a, c.chin + (k === "long" ? 0.5 : 0.05) * HH], 8)), 1.1 * u, strand);
    }
    if (bd.grey) for (const s of [-1, 1]) p.stroke(R(c, curve([cx + s * 0.8 * a, hc + 0.2 * b], [cx + s * 0.62 * a, hc + 0.75 * b], [mx + s * 0.25 * a, c.chin + (k === "long" ? 0.35 : 0.04) * HH], 8)), 3.2 * u * bd.grey, "#d9d4d8");
  });
  p.inkRing(shape, ow * 0.78, thick, 0.4);
};
/** beards of this film, profile (facing screen-right): sideburn, jaw and chin, open round the mouth; drawn by
 *  headFront before the face so the eye, mouth and moustache sit on top */
const beardProfile = (c: HeadCtx, bd: Beard) => {
  const { p, hc, H, u, light, thick, ow, HH } = c, a = H.a, b = H.b, cx = c.cx, col = bd.col, k = bd.k;
  const sh = luma(col) > 0.7 ? mul(col, [0.82, 0.8, 0.9]) : mul(col, [0.7, 0.68, 0.76]);
  if (k === "goatee") {
    const g = R(c, spline([[cx + 0.62 * a, hc + 0.62 * b], [cx + 0.98 * a, hc + 0.56 * b], [cx + 1.02 * a, hc + 0.9 * b], [cx + 0.82 * a, c.chin + 0.2 * HH], [cx + 0.6 * a, hc + 0.95 * b]], 5, true));
    p.gradFill(g, col, sh, light, 0.3); p.inkRing(g, ow * 0.7, thick, 0.35);
    return;
  }
  const drop = k === "long" ? (bd.len ?? 0.62) * 0.97 : k === "full" ? 0.16 : 0.08;
  // the jaw: the head contour from the front-lower (56 deg, below the mouth) round the chin to the back of the jaw
  // (blobPts runs clockwise from the front, i = angle), pushed out for volume at the chin, the long beard hanging on
  const n = c.hp.length, at = (deg: number) => Math.round((n * deg) / 360) % n, i0 = at(56), i1 = at(k === "short" ? 160 : 168);
  const run = c.hp.slice(i0, i1 + 1);
  if (run.length < 3) return;
  const outer = run.map(([x, y], j) => {
    const e = j / (run.length - 1), t = clamp((y - hc) / b, 0, 1), fwd = clamp((x - cx) / a, -1, 1);
    const push = 1 + (k === "full" ? 0.08 : 0.05) * Math.sin(Math.PI * Math.min(1, e * 1.6)) ** 0.5;
    return [cx + (x - cx) * push + (k === "long" ? 0.12 * a * t ** 3 * fwd : 0), hc + (y - hc) * push + drop * HH * t ** 3 * clamp(0.4 + fwd, 0, 1)] as P2;
  });
  const front = outer[0], back = outer[outer.length - 1];
  // the top edge: the sideburn (short: from the cheek, full / long: from the temple) down the cheek, passing under
  // the mouth (it opens down to ~0.72 b) to the front
  const s0 = k === "short" ? 0.34 : 0.2;
  const inner: P2[] = [back, [cx - 0.42 * a, hc + (s0 + 0.02) * b], [cx - 0.08 * a, hc + s0 * b], [cx + 0.18 * a, hc + (s0 + 0.16) * b], [cx + 0.38 * a, hc + 0.66 * b],
    [cx + 0.5 * a, hc + 0.8 * b], [cx + 0.68 * a, hc + 0.86 * b], front];
  const shape = R(c, cw([...outer, ...spline(inner, 3).slice(1, -1)]));
  p.gradFill(shape, col, sh, light, 0.25);
  const strand = luma(col) > 0.7 ? mul(col, [0.72, 0.7, 0.8]) : mix(col, WHITE, 0.22);
  p.clip(shape, () => {
    for (let i = 0; i < 4; i++) { const x0 = cx + (0.05 + i * 0.2) * a; p.stroke(R(c, curve([x0, hc + 0.5 * b], [x0 + 0.06 * a, hc + 0.9 * b], [x0 + 0.1 * a + (k === "long" ? 0.1 * a : 0), hc + b + drop * HH * 0.8], 8)), 1.1 * u, strand); }
    if (bd.grey) p.stroke(R(c, curve([cx - 0.1 * a, hc + 0.1 * b], [cx + 0.1 * a, hc + 0.8 * b], [cx + 0.45 * a, hc + b + drop * HH * 0.6], 8)), 3.2 * u * bd.grey, "#d9d4d8");
  });
  p.inkRing(shape, ow * 0.78, thick, 0.4);
};

/** beards: full (neat, Sikh), long (sage, pointed onto the chest), short (trimmed), split (Rajput side-swept) */
export const beardDraw = (c: HeadCtx, fx: number) => {
  const { p, o, hc, H, u, light, thick, ow, HH } = c, a = H.a, b = H.b, cx = c.cx;
  const bdT = xo(o).bd;
  if (bdT) { beardT(c, fx, bdT); return; }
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
  if (bStache(c, mx, cy)) return;
  const k = o.stache ?? (stout ? "big" : "thin");
  if (xo(o).stacheT === "droop") {
    for (const s of [-1, 1]) taperPath(p, curve([mx + s * 1 * u, cy + 12 * u], [mx + s * 13 * u, cy + 15 * u], [mx + s * 15.5 * u, cy + 31 * u], 10), 5.6 * u, 1.5 * u, col);
    return;
  }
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
  tughlaqMarks(c);
  bMarks(c, fx);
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
  /** CAST-2: the body seen from BEHIND (FrontOpts.rear): coat backs, the dhoti's back tuck */
  back?: boolean;
};
/** x of a leg stroke at height y */
const legX = (L: Leg, y: number) => {
  if (y <= L.knee[1]) { const t = clamp((y - L.hip[1]) / Math.max(1, L.knee[1] - L.hip[1]), 0, 1); return L.hip[0] + (L.knee[0] - L.hip[0]) * t; }
  const t = clamp((y - L.knee[1]) / Math.max(1, L.foot[1] - L.knee[1]), 0, 1); return L.knee[0] + (L.foot[0] - L.knee[0]) * t;
};

/** lower garments around the legs: dhoti, long dhoti (gods' pitambar), shorts, nauvari, salwar, langot, skirt */
export const lowerFront = (c: BodyCtx) => {
  const { p, o, W, HH, u, light, thick, ow, tcx, torsoBot, hipY, sole, legs } = c;
  const TX0 = xo(o);
  if (TX0.b && bLower(c, TX0.b)) return;
  if (c.seated && TX0.coat && o.top === COAT) { lapFront(c, o.jacket, TX0.coat.hemBand ? TX0.coat.trim : undefined); return; }
  if (TX0.r?.legs && !c.seated && !c.kneel && rocketsLower(c, TX0.r)) return;
  if (TX0.socks && !c.seated) socks(c);
  const k0 = o.lower, k = k0 === "robe" && !c.seated ? "longdhoti" : k0;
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
  if (k === "dhoti" && TX0.hitched) Object.assign(cfg, { hem: 0.5, out: 0.17, inn: 0.06, crotch: 0.26, thigh: 0.43 });
  if (k === "skirt" && TX0.skirtHem !== undefined) Object.assign(cfg, { hem: TX0.skirtHem, out: 0.16 });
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
    if (k === "dhoti" && c.back) {
      // CAST-2 rear view: the kaccha, the dhoti's end tucked into the waist at the small of the back, a short pleat fan
      const fb = hipY + 0.24 * HH, fan: P2[] = [[tcx - 0.06 * W, y0 + 0.02 * HH], [tcx + 0.06 * W, y0 + 0.02 * HH], [tcx + 0.1 * W, fb], [tcx, fb + 0.03 * HH], [tcx - 0.1 * W, fb]];
      p.gradFill(fan, mix(col, WHITE, 0.1), shadowOf(col), light, 0.4);
      for (const t of [-0.5, 0, 0.5]) p.stroke([[tcx + t * 0.05 * W, y0 + 0.05 * HH], [tcx + t * 0.1 * W, fb]], 1.2 * u, dk);
      p.poly(fan, null, 1.2 * u);
    }
    if (k === "dhoti" && TX0.hitched) {
      // the hitched dhoti: its end pulled up between the legs and tucked at the back (kaccha folds)
      for (const s2 of [-1, 1]) p.stroke(curve([tcx + s2 * 0.3 * W, y0 + 0.1 * HH], [tcx + s2 * 0.1 * W, hipY + 0.18 * HH], [tcx + s2 * 0.02 * W, crotchY - 0.02 * HH], 8), 1.4 * u, mul(col, [0.7, 0.7, 0.76]));
      p.stroke([[tcx - 0.3 * W, y0 + 0.06 * HH], [tcx + 0.3 * W, y0 + 0.04 * HH]], 1.2 * u, mul(col, [0.72, 0.72, 0.78]));
    }
    if (k === "skirt" && !o.pattern) {
      // gathered skirt (ghagra / pinafore): pleats fanning from the waist
      const hy = Math.max(R0.hemO[1], L0.hemO[1]);
      for (let i = -3; i <= 3; i++) p.stroke([[tcx + i * 0.05 * W, y0 + 0.12 * HH], [tcx + i * 0.13 * W, hy]], 1.2 * u, mul(col, [0.72, 0.72, 0.8]));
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
  // cross-legged, from the front, in outlined parts so it reads at any size: two thighs out to round knees (wider than
  // the torso), the left shin behind, the right shin crossing in front, the feet peeking out at the shin ends
  const sh = shadowOf(col), dk = mul(col, [0.72, 0.7, 0.78]), bot = sole - 0.005 * HH;
  const part = (pts: P2[]) => { p.gradFill(pts, col, sh, light, 0.25); p.inkRing(pts, ow * 0.85, thick, 0.4); };
  const capsule = (a: P2, b: P2, ra: number, rb: number): P2[] => {
    const ang = Math.atan2(b[1] - a[1], b[0] - a[0]), pts: P2[] = [];
    for (let i = 0; i <= 12; i++) { const t = ang + Math.PI / 2 + (Math.PI * i) / 12; pts.push([a[0] + Math.cos(t) * ra, a[1] + Math.sin(t) * ra]); }
    for (let i = 0; i <= 12; i++) { const t = ang - Math.PI / 2 + (Math.PI * i) / 12; pts.push([b[0] + Math.cos(t) * rb, b[1] + Math.sin(t) * rb]); }
    return pts;
  };
  // the knees ride high and wide (the two bumps of the silhouette), the shins cross low in front of the hips
  const kneeY = sole - 0.2 * HH, hip = hipY - 0.07 * HH;
  for (const s of [-1, 1]) {
    part(capsule([tcx + s * 0.1 * W, hip], [tcx + s * 0.76 * W, kneeY], 0.14 * HH, 0.14 * HH));
    p.arc(tcx + s * 0.78 * W, kneeY - 0.02 * HH, 0.085 * W, 0.05 * HH, 205, 335, 1.5 * u, dk);
  }
  const shinB = capsule([tcx - 0.72 * W, kneeY + 0.09 * HH], [tcx + 0.3 * W, sole - 0.065 * HH], 0.095 * HH, 0.07 * HH);
  p.gradFill(shinB, mul(col, [0.9, 0.89, 0.93]), sh, light, 0.25); p.inkRing(shinB, ow * 0.85, thick, 0.4);
  const shinF = capsule([tcx + 0.74 * W, kneeY + 0.1 * HH], [tcx - 0.32 * W, sole - 0.06 * HH], 0.1 * HH, 0.08 * HH);
  part(shinF);
  if (border) p.clip(shinF, () => p.stroke([[tcx + 0.86 * W, kneeY + 0.19 * HH], [tcx - 0.44 * W, sole + 0.012 * HH]], 0.045 * HH, border));
  if (c.pose === "meditate") for (const s of [-1, 1]) {
    // upturned soles resting on the thighs
    const fx = tcx + s * 0.2 * W, fy = bot - 0.17 * HH;
    const foot = ellPts(fx, fy, 0.085 * W, 0.045 * HH, 0, 360, -s * 18);
    p.gradFill(foot, c.skin, mul(c.skin, SH_SKIN), light); p.inkRing(foot, ow * 0.6, thick, 0.3);
    p.ell(fx - s * 0.02 * W, fy, 0.04 * W, 0.022 * HH, mix(c.skin, "#e86e78", 0.25), 0, 0, 360, -s * 18);
  } else for (const s of [-1, 1]) {
    // the feet at the shin ends, soles out
    const fx = tcx + s * 0.4 * W, fy = sole - 0.045 * HH, fc = o.boots === INK ? mix(INK, WHITE, 0.18) : o.boots;
    const foot = ellPts(fx, fy, 0.08 * W, 0.036 * HH, 0, 360, s * 14);
    p.gradFill(foot, fc, mul(fc, SH_SKIN), light, 0.3); p.inkRing(foot, ow * 0.55, thick, 0.3);
  }
  void bot;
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
    } else if (xo(o).over) {
      overcoat(c, top, bot);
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
  if (robe && xo(o).over) overcoatFront(c, dp);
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
  const t = o.top, TC = xo(o).coat, TB = xo(o).b;
  if (TB?.coat) return c.seated ? undefined : bSkirt(c, TB.coat);
  if (TC && t === COAT) return c.seated ? undefined : coatSkirt(c, TC);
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
  const fx = tcx + 2 * u * facing, TT = xo(o), bell = o.lower === "saree" || o.lower === "robe";
  if (TT.b && !bell && bTorso(c, TT.b)) return;
  if (TT.coat && t === COAT) { coatTorso(c, TT.coat); if (TT.r) rocketsOverlays(c, TT.r); return; }
  if (TT.r && !bell && rocketsTorso(c, TT.r)) return;
  if (!bell && (TT.tie || TT.pinafore || TT.sweater || TT.midriff || (t === "bare" && TT.chest))) { modernTorso(c); if (t !== "bare") return; }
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
  wornOver(c);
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
  const TA = xo(o);
  if (TA.b?.cuffs) ring(E, Hd, 0.86, TA.b.cuffs, 3 * u, 3.9 * u);
  if (TA.r || TA.coat?.facing) rocketsArm(p, o, arm, u);
  if (TA.coat?.tiraz) { ring(S, E, 0.3, TA.coat.tiraz, 3.8 * u, 3.9 * u); ring(S, E, 0.46, TA.coat.tiraz, 1.5 * u, 3.6 * u); }
  if (TA.watch && S[0] >= 300) { ring(E, Hd, 0.84, "#3a2c2a", 2.4 * u, 3.6 * u); const q = lerp2(E, Hd, 0.84); p.dot(q[0], q[1], 2.6 * u, INK); p.dot(q[0], q[1], 1.8 * u, "#f3e6c0"); }
  if (o.kara) ring(E, Hd, 0.74, "#cfd5de", 2.6 * u, 3.6 * u);
  if (o.bangles === "shakha") { ring(E, Hd, 0.68, "#fbf8f0", 2.6 * u, 3.6 * u); ring(E, Hd, 0.8, "#d4142b", 2.4 * u, 3.5 * u); }
  else if (o.bangles && !(xo(o).watch && S[0] >= 300)) for (const t of [0.66, 0.74, 0.82]) ring(E, Hd, t, o.bangles, 1.5 * u, 3.4 * u);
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

// =====================================================================================================================
// THE TUGHLAQ WARDROBE: body parts (coats, overcoat, modern clothes, things worn over the body, face marks)
// =====================================================================================================================
/** the loose end of the Sultan's turban hanging behind one shoulder (front view, behind the head) */
const sultanTail = (c: HeadCtx) => {
  const { p, cx, hc, H, light, thick, ow, HH } = c, a = H.a, sd = awaySide(c, 46), col = c.o.hatCol ?? "#f8f5ee";
  const x0 = cx + sd * 0.72 * a, y0 = c.crown + 0.14 * HH;
  const pts: P2[] = [[x0 - sd * 0.12 * a, y0], [x0 + sd * 0.36 * a, y0 + 0.1 * HH], [x0 + sd * 0.46 * a, hc + 0.7 * H.b], [x0 + sd * 0.32 * a, c.chin + 0.16 * HH], [x0 + sd * 0.08 * a, c.chin + 0.1 * HH], [x0 + sd * 0.12 * a, hc]];
  const tp = R(c, spline(pts, 5, true));
  p.gradFill(tp, col, clothShadow(col), light, 0.25);
  p.clip(tp, () => p.stroke(R(c, [[x0 - sd * 0.2 * a, c.chin + 0.06 * HH], [x0 + sd * 0.7 * a, c.chin + 0.1 * HH]]), 0.035 * HH, GOLD));
  p.inkLine(tp, ow * 0.8, thick);
};
/** a reed pen tucked behind the ear, under the turban (the money changer) */
const earPen = (c: HeadCtx) => {
  const { p, cx, hc, H, u } = c, sd = awaySide(c, 48), a = H.a;
  const a0: P2 = [cx + sd * 0.74 * a, hc - 0.7 * H.b], a1: P2 = [cx + sd * 1.12 * a, hc + 0.16 * H.b];
  p.band(R(c, [a0, a1]), "#d4ae72", 2.6 * u, 0.8 * u, "round");
  p.stroke(R(c, [lerp2(a0, a1, 0.88), a1]), 1.7 * u, "#2c2230");
};
/** face marks of this film: the scissors kid's band-aid, the goldsmith's gold hoop */
const tughlaqMarks = (c: HeadCtx) => {
  const { p, o, hc, H, u } = c, a = H.a, b = H.b, cx = c.cx, T = xo(o);
  if (T.plaster && !c.profile) {
    const sd = c.facing ? -Math.sign(c.facing) : 1, x = cx + sd * 0.55 * a + 7 * u * c.facing, y = hc + 0.36 * b, ang = rad(-26 * sd);
    p.poly(rotPts(rrect(x - 7.5 * u, y - 3 * u, x + 7.5 * u, y + 3 * u, 2.6 * u), ang, x, y), "#efc39a", 1.1 * u);
    p.poly(rotPts(rrect(x - 2.8 * u, y - 2.3 * u, x + 2.8 * u, y + 2.3 * u, 0.8 * u), ang, x, y), "#fbe1c6", 0);
    for (const [dx, dy] of [[-5.5, -0.8], [-5.5, 1], [5.5, -0.8], [5.5, 1]] as [number, number][]) { const q = rotPts([[x + dx * u, y + dy * u]], ang, x, y)[0]; p.dot(q[0], q[1], 0.55 * u, "#c79a72"); }
  }
  if (T.hoop) {
    const sd = awaySide(c, 49), q = R(c, [[cx + sd * (c.profile ? 0.0 : 0.96) * a, hc + 0.3 * b]])[0];
    p.arc(q[0], q[1] + 5 * u, 4.6 * u, 5.4 * u, 0, 360, 3.4 * u, INK);
    p.arc(q[0], q[1] + 5 * u, 4.6 * u, 5.4 * u, 0, 360, 1.9 * u, GOLD);
    p.arc(q[0] - 0.6 * u, q[1] + 4.4 * u, 3.4 * u, 4 * u, 200, 260, 0.9 * u, "#fff3c0");
  }
};

/** white socks above the shoes (modern kids), the shoes redrawn over the sock bottoms */
const socks = (c: BodyCtx) => {
  const { p, o, u, HH, legs } = c;
  for (const L of legs) {
    const side = Math.sign(L.foot[0] - 300) || 1, y1 = L.foot[1] - 2 * u, y0 = y1 - 0.13 * HH;
    const A: P2 = [legX(L, y0), y0], B: P2 = [legX(L, y1), y1];
    p.stroke([A, B], 8.8 * u, INK); p.stroke([A, B], 6.4 * u, "#f8f8f4");
    p.stroke([[A[0] - 3 * u, A[1] + 2.6 * u], [A[0] + 3 * u, A[1] + 2.6 * u]], 0.9 * u, "#c9ccd8");
    const f0: P2 = [L.foot[0] - side * 3 * u, L.foot[1]], f1: P2 = [L.foot[0] + side * 13 * u, L.foot[1] + 0.5 * u];
    if (o.boots !== INK) p.stroke([f0, f1], 10.5 * u, INK);
    p.stroke([f0, f1], 7.5 * u, o.boots);
  }
};

/** the coat torso (inside the bean clip): the cross-over edge with its trim and ties, or a tunic's round neck */
const coatTorso = (c: BodyCtx, k: Coat) => {
  const { p, o, W, HH, u, tcx, chin, T, facing } = c;
  const col = o.jacket, trim = k.trim ?? mix(col, WHITE, 0.45), under = mul(col, [0.7, 0.68, 0.74]), f = facing || 0;
  if (rocketsCoatTorso(c, k)) return;
  if (k.k === "tunic") {
    const nk = curve([tcx - 0.15 * W, chin - 0.03 * HH], [tcx + 2 * u * f, chin + 0.08 * HH], [tcx + 0.15 * W, chin - 0.03 * HH], 10);
    p.stroke(nk, 3 * u, trim); p.stroke(nk.map(([x, y]) => [x, y + 1.9 * u] as P2), 0.9 * u, mix(col, INK, 0.45));
    p.stroke([[tcx + 2 * u * f, chin + 0.07 * HH], [tcx + 2 * u * f, chin + 0.3 * HH]], 1.3 * u, under);
    return;
  }
  // the wearer's left flap crosses over to the right and ties under the right arm (screen left)
  const N: P2 = [tcx + 0.06 * W + 2 * u * f, chin - 0.06 * HH], M: P2 = [tcx - 0.12 * W, chin + 0.2 * HH], S: P2 = [tcx - 0.84 * T.a, chin + 0.44 * HH];
  const edge = curve(N, M, S, 14);
  p.stroke(edge.map(([x, y]) => [x - 2.6 * u, y + 2.1 * u] as P2), 3.6 * u, under);
  if (k.k === "robe") p.stroke(edge, 1.5 * u, mix(col, INK, 0.38));
  else { p.stroke(edge, 3.8 * u, trim); p.stroke(edge.map(([x, y]) => [x - 1.8 * u, y + 1.5 * u] as P2), 0.9 * u, mix(col, INK, 0.5)); }
  const tieCol = k.k === "robe" ? mix(col, INK, 0.22) : trim;
  const bow = (q: P2, sc: number) => {
    for (const r of [-38, 38]) p.ell(q[0] + 3.6 * u * sc, q[1] + Math.sign(r) * 2.4 * u * sc, 4 * u * sc, 2.2 * u * sc, tieCol, 0.9 * u, 0, 360, r);
    p.stroke([q, [q[0] - 1.5 * u * sc, q[1] + 9 * u * sc]], 1.6 * u * sc, tieCol); p.stroke([q, [q[0] + 2.5 * u * sc, q[1] + 10 * u * sc]], 1.6 * u * sc, tieCol);
    p.dot(q[0], q[1], 1.9 * u * sc, INK); p.dot(q[0], q[1], 1.2 * u * sc, tieCol);
  };
  if (k.k === "robe") { bow(edge[8], 0.8); bow(edge[13], 0.9); } else bow([S[0] + 2 * u, S[1] - 1 * u], 1);
};
/** a belt over the coat's waist seam: gold plaques (the Sultan), leather with a buckle, a cloth sash knotted at the side */
const coatBelt = (c: BodyCtx, k: Coat, y: number, w: number) => {
  const { p, u, HH, tcx, facing, light, thick, ow } = c, f = facing || 0, kind = k.belt ?? "leather";
  const L = curve([tcx - 1.1 * w, y - 0.012 * HH], [tcx, y + 0.026 * HH], [tcx + 1.1 * w, y - 0.012 * HH], 14);
  if (kind === "plaque") {
    p.band(L, mul(GOLD, [0.9, 0.8, 0.66]), 0.058 * HH, 0.8 * u);
    for (const q of along(L, 7, 0.07, 0.93)) { p.poly(rrect(q[0] - 3.6 * u, q[1] - 3.3 * u, q[0] + 3.6 * u, q[1] + 3.3 * u, 1.2 * u), GOLD, 1 * u); p.dot(q[0], q[1], 1.1 * u, mul(GOLD, [0.7, 0.55, 0.4])); }
    const bx = tcx + 3 * u * f, by = y + 0.026 * HH;
    p.poly(rrect(bx - 5.2 * u, by - 4.6 * u, bx + 5.2 * u, by + 4.6 * u, 1.6 * u), GOLD, 1.2 * u); p.dot(bx, by, 1.9 * u, "#c8102e");
    return;
  }
  if (kind === "leather") {
    p.band(L, k.beltCol ?? "#5a3b2a", 0.045 * HH, 0.8 * u);
    const bx = tcx + 3 * u * f, by = y + 0.026 * HH;
    p.ell(bx, by, 4 * u, 3.6 * u, "#d9b45a", 1.1 * u); p.stroke([[bx - 1.5 * u, by], [bx + 2.5 * u, by]], 1.1 * u, "#8a6a2a");
    return;
  }
  const col = k.beltCol ?? "#c8283a";
  p.band(L, col, (kind === "sash" ? 0.08 : 0.06) * HH, 0.9 * u);
  if (k.stripe) for (const dy of [-0.022, 0.006]) p.stroke(L.map(([x, yy]) => [x, yy + dy * HH] as P2), 0.016 * HH, k.stripe);
  else p.stroke(L.map(([x, yy]) => [x, yy - 0.014 * HH] as P2), 1 * u, mul(col, [0.7, 0.68, 0.74]));
  if (kind === "sash") {
    const sd = f ? -Math.sign(f) : 1, kx = tcx + sd * 0.7 * w, ky = y + 0.01 * HH;
    for (const [dx, len] of [[-2, 0.3], [3, 0.24]] as [number, number][]) {
      const e: P2[] = [[kx + dx * u - 3 * u, ky], [kx + dx * u + 3 * u, ky], [kx + dx * u + sd * 5 * u, ky + len * HH], [kx + dx * u + sd * 5 * u - 6 * u, ky + len * HH + 1.5 * u]];
      p.gradFill(e, col, mul(col, SH_CLOTH), light, 0.3);
      if (k.stripe) p.clip(e, () => p.stroke([[kx + dx * u, ky], [kx + dx * u + sd * 5 * u - 1 * u, ky + len * HH]], 1.8 * u, k.stripe!));
      p.inkLine(e, ow * 0.55, thick);
    }
    p.ell(kx, ky, 5 * u, 4.2 * u, col, 1.1 * u);
  }
};
/** the coat skirt (drawn over the bottom of the torso bean): boots and mail first, the cloth, then the belt. Returns
 *  the waist seam y */
const coatSkirt = (c: BodyCtx, k: Coat): number => {
  const rs = rocketsCoatSkirt(c, k);
  if (rs !== null) return rs;
  const { p, o, W, HH, u, light, thick, ow, tcx, torsoBot, sole, legs } = c;
  const col = o.jacket, trim = k.trim ?? mix(col, WHITE, 0.45);
  const top = torsoBot - 0.3 * HH, hem = c.kneel ? sole - 0.02 * HH : sole - (k.hem ?? 0.3) * HH;
  const big = o.build === "big" || o.build === "stout" ? 1.08 : 1;
  const wTop = 0.37 * W * big, wHem = (k.k === "guard" ? 0.55 : k.k === "tunic" ? 0.46 : 0.5) * W * big;
  // soft boots: shafts from under the hem to the ankles, the feet redrawn over them
  if (k.boots && !c.kneel) for (const L of legs) {
    const side = Math.sign(L.foot[0] - 300) || 1, yA = Math.min(hem - 5 * u, L.foot[1] - 0.12 * HH), yB = L.foot[1] - 2 * u;
    const A: P2 = [legX(L, yA), yA], B: P2 = [legX(L, yB), yB];
    p.stroke([A, B], 12 * u, INK); p.stroke([A, B], 9.2 * u, k.boots);
    p.stroke([[A[0] - side * 1.6 * u, A[1] + 3 * u], [B[0] - side * 1.6 * u, B[1] - 3 * u]], 1.7 * u, mix(k.boots, WHITE, 0.32));
    const f0: P2 = [L.foot[0] - side * 4 * u, L.foot[1]], f1: P2 = [L.foot[0] + side * 14 * u, L.foot[1] + 0.5 * u];
    p.stroke([f0, f1], 11 * u, INK); p.stroke([f0, f1], 8.2 * u, k.boots);
    p.stroke([[f0[0] + side * 4 * u, f0[1] - 2 * u], [f1[0] - side * 2 * u, f1[1] - 2 * u]], 1.4 * u, mix(k.boots, WHITE, 0.32));
  }
  // ring mail under a guard's coat
  if (k.k === "guard") {
    const mail = "#98a2ae", m: P2[] = [[tcx - wHem * 1.02, hem - 0.08 * HH], [tcx + wHem * 1.02, hem - 0.08 * HH]];
    for (let i = 0; i <= 14; i++) m.push([tcx + wHem - (2 * wHem * i) / 14, hem + 0.09 * HH + (i % 2 ? -0.014 : 0.008) * HH]);
    p.gradFill(m, mail, mul(mail, [0.62, 0.64, 0.74]), light, 0.3);
    p.clip(m, () => { for (let r = 0; r < 6; r++) for (let i = 0; i < 26; i++) { const x = tcx - 1.1 * wHem + i * 0.09 * wHem + (r % 2) * 0.045 * wHem, y = hem - 0.04 * HH + r * 0.024 * HH; p.arc(x, y, 1.9 * u, 1.6 * u, 0, 180, 0.8 * u, mul(mail, [0.6, 0.62, 0.72])); } });
    p.inkRing(m, ow * 0.75, thick, 0.35);
  }
  const pts: P2[] = [[tcx + wTop, top], [tcx + wHem * 0.97, hem - 0.12 * HH], [tcx + wHem, hem], [tcx, hem + 0.012 * HH], [tcx - wHem, hem], [tcx - wHem * 0.97, hem - 0.12 * HH], [tcx - wTop, top]];
  const sp = spline(pts, 4, true);
  p.gradFill(sp, col, shadowOf(col), light, 0.22);
  const dk = foldOf(col);
  p.clip(sp, () => {
    for (const s of [-1, 1]) for (const kk of [0.4, 0.78]) p.stroke([[tcx + s * kk * wTop * 0.8, top + 0.08 * HH], [tcx + s * kk * wHem * 0.96, hem]], 1.2 * u, dk);
    if (k.k === "tatar" || k.k === "guard") {
      // the front edge of the overlapping flap runs down the skirt
      const e0: P2 = [tcx - 0.15 * W, top], e1: P2 = [tcx - 0.28 * W, hem + 0.02 * HH];
      p.stroke([[e0[0] - 2.6 * u, e0[1]], [e1[0] - 2.6 * u, e1[1]]], 3.6 * u, mul(col, [0.7, 0.68, 0.74]));
      p.stroke([e0, e1], 3.8 * u, trim); p.stroke([[e0[0] - 1.8 * u, e0[1]], [e1[0] - 1.8 * u, e1[1]]], 0.9 * u, mix(col, INK, 0.5));
    } else if (k.k === "robe") p.stroke([[tcx - 0.2 * W, top], [tcx - 0.31 * W, hem]], 1.5 * u, mix(col, INK, 0.36));
    if (k.hemBand) {
      const hl = curve([tcx - 1.2 * wHem, hem - 0.03 * HH], [tcx, hem - 0.016 * HH], [tcx + 1.2 * wHem, hem - 0.03 * HH], 12);
      p.stroke(hl, 0.06 * HH, trim); p.stroke(hl.map(([x, y]) => [x, y - 0.031 * HH] as P2), 0.9 * u, mix(col, INK, 0.45));
    }
  });
  p.inkRing(sp, ow * 0.9, thick, 0.4);
  const y = top + 0.02 * HH;
  coatBelt(c, k, y, wTop);
  return y;
};

/** the treasurer's indigo overcoat over the cream gown (inside the robe bell's clip): two panels open over the front */
const overcoat = (c: BodyCtx, top: number, bot: number) => {
  const { p, o, W, HH, u, light, tcx, chin, facing } = c, ov = xo(o).over!, f = facing || 0;
  const hemY = c.seated ? bot + 10 : c.sole - 0.42 * HH;
  for (const s of [-1, 1]) {
    const inner = curve([tcx + s * 0.07 * W + 2 * u * f, top - 0.02 * HH], [tcx + s * 0.1 * W + 2 * u * f, chin + 0.55 * HH], [tcx + s * 0.22 * W + 2 * u * f, hemY], 14);
    const panel: P2[] = [...inner, [tcx + s * 1.3 * W, hemY], [tcx + s * 1.3 * W, top - 0.2 * HH]];
    p.gradFill(panel, ov.col, mul(ov.col, SH_CLOTH), light, 0.22);
    for (const kk of [0.35, 0.62]) p.stroke([[tcx + s * (0.12 + kk * 0.2) * W, chin + 0.9 * HH], [tcx + s * (0.2 + kk * 0.3) * W, hemY]], 1.2 * u, mul(ov.col, [0.7, 0.7, 0.78]));
    p.stroke(inner, 3.4 * u, mix(ov.col, WHITE, 0.28));
    p.stroke(inner.map(([x, y]) => [x - s * 2 * u, y] as P2), 1.2 * u, INK);
    p.stroke([[tcx + s * 0.22 * W + 2 * u * f, hemY], [tcx + s * 1.3 * W, hemY]], 1.4 * u, INK);
  }
};
/** over the robe outline: the sash and the pen-case tucked into it */
const overcoatFront = (c: BodyCtx, dp: P2[]) => {
  const { p, o, W, HH, u, light, thick, ow, tcx, chin, facing } = c, ov = xo(o).over!;
  const y = chin + 0.72 * HH, hw = halfAt(dp, y, tcx) * 1.01;
  if (ov.penCase) {
    const s = facing ? Math.sign(facing) : 1, px = tcx + s * 0.2 * W, py = y + 0.01 * HH, ang = rad(16 * s);
    const box = rotPts(rrect(px - 3.8 * u, py - 26 * u, px + 3.8 * u, py + 9 * u, 2.6 * u), ang, px, py);
    p.gradFill(box, ov.penCase, mul(ov.penCase, SH_CLOTH), light, 0.3); p.inkRing(box, ow * 0.55, thick, 0.3);
    for (const dy of [-23, -12]) p.stroke(rotPts([[px - 3.8 * u, py + dy * u], [px + 3.8 * u, py + dy * u]], ang, px, py), 1.6 * u, GOLD);
    const ink = rotPts([[px, py - 27 * u]], ang, px, py)[0];
    p.ell(ink[0], ink[1], 4.6 * u, 3.4 * u, GOLD, 1.1 * u); p.dot(ink[0], ink[1] - 2.4 * u, 1.4 * u, INK);
  }
  const L = curve([tcx - hw, y], [tcx, y + 0.03 * HH], [tcx + hw, y], 14);
  p.band(L, ov.sash, 0.085 * HH, 0.9 * u);
  p.stroke(L.map(([x, yy]) => [x, yy - 0.014 * HH] as P2), 1.1 * u, mul(ov.sash, [0.7, 0.68, 0.72]));
};

/** modern and village torsos (inside the bean clip): school shirt + striped tie, pinafore, V-neck sweater, the choli
 *  over a bare midriff, the marks of a bare chest */
const modernTorso = (c: BodyCtx) => {
  const { p, o, W, HH, u, tcx, chin, torsoBot, T, facing, skin, light } = c, TT = xo(o), f = facing || 0, fx = tcx + 2 * u * f;
  const lowCol = o.lowerCol ?? o.pants, sk = mul(skin, [0.8, 0.68, 0.64]);
  if (TT.midriff) {
    const yC = chin + 0.46 * HH, yS = torsoBot - 0.12 * HH, ch = o.jacket;
    p.gradFill([[tcx - W, yC], [tcx + W, yC], [tcx + W, yS], [tcx - W, yS]], skin, mul(skin, [0.9, 0.8, 0.78]), light, 0.3);
    p.stroke(curve([tcx - W, yC - 0.01 * HH], [tcx, yC + 0.03 * HH], [tcx + W, yC - 0.01 * HH], 12), 2.6 * u, mix(ch, GOLD, 0.5));
    p.stroke(curve([tcx - W, yC + 0.003 * HH], [tcx, yC + 0.043 * HH], [tcx + W, yC + 0.003 * HH], 12), 1.2 * u, INK);
    p.gradFill([[tcx - W, yS], [tcx + W, yS], [tcx + W, torsoBot + 20], [tcx - W, torsoBot + 20]], lowCol, mul(lowCol, SH_CLOTH), light, 0.3);
    p.stroke([[tcx - W, yS], [tcx + W, yS]], 1.3 * u, INK);
    p.arc(fx, (yC + yS) / 2 + 2 * u, 1.6 * u, 1.2 * u, 20, 300, 1.1 * u, sk);
    return;
  }
  if (o.top === "bare" && TT.chest) {
    // only a small navel dot: chest and belly curves read as a second face (eyes and a frown) on the torso
    p.dot(fx, torsoBot - (TT.chest === "strong" ? 0.36 : 0.3) * HH, 1.5 * u, sk);
    return;
  }
  if (TT.sweater) {
    const sw = o.jacket, rib = mul(sw, [0.72, 0.7, 0.76]);
    const V: P2[] = [[fx - 0.13 * W, chin - 0.06 * HH], [fx, chin + 0.3 * HH], [fx + 0.13 * W, chin - 0.06 * HH]];
    p.poly(V, "#f6f4ee", 0);
    for (const s of [-1, 1]) p.poly([[fx, chin + 0.02 * HH], [fx + s * 0.11 * W, chin - 0.05 * HH], [fx + s * 0.09 * W, chin + 0.09 * HH]], "#ffffff", 1.1 * u);
    p.stroke(V, 3.6 * u, rib); p.stroke(V.map(([x, y]) => [x, y + 2.2 * u] as P2), 0.9 * u, INK);
    const yb = torsoBot - 0.12 * HH;
    p.poly([[tcx - W, yb], [tcx + W, yb], [tcx + W, torsoBot + 10], [tcx - W, torsoBot + 10]], rib, 0);
    for (let x = tcx - W; x < tcx + W; x += 3.2 * u) p.stroke([[x, yb + u], [x, torsoBot + 8]], 0.8 * u, mul(sw, [0.58, 0.56, 0.62]));
    p.stroke([[tcx - W, yb], [tcx + W, yb]], 1 * u, INK);
    return;
  }
  // school shirt: the shorts' (or pinafore's) waist at the bottom of the bean, collar, pocket or bib, tie, belt
  const yW = torsoBot - 0.15 * HH;
  p.gradFill([[tcx - W, yW], [tcx + W, yW], [tcx + W, torsoBot + 20], [tcx - W, torsoBot + 20]], lowCol, mul(lowCol, SH_CLOTH), light, 0.3);
  if (TT.pinafore) {
    const pc = TT.pinafore;
    const bib = rrect(fx - 0.22 * W, chin + 0.16 * HH, fx + 0.22 * W, yW + 4 * u, 4 * u);
    p.gradFill(bib, pc, mul(pc, SH_CLOTH), light, 0.3); p.poly(bib, null, 1.3 * u);
    for (const s of [-1, 1]) p.band([[fx + s * 0.19 * W, chin + 0.18 * HH], [fx + s * 0.3 * W, chin - 0.1 * HH]], pc, 0.07 * W, 0.9 * u);
    for (const s of [-1, 1]) { p.dot(fx + s * 0.17 * W, chin + 0.2 * HH, 2 * u, INK); p.dot(fx + s * 0.17 * W, chin + 0.2 * HH, 1.4 * u, "#d6d9e0"); }
  } else {
    // shirt pocket on the wearer's left (screen right) with a pen clip, a belt with a buckle
    const px = fx + 0.21 * W, py = chin + 0.3 * HH;
    p.poly(rrect(px - 0.075 * W, py - 0.04 * HH, px + 0.075 * W, py + 0.09 * HH, 1.2 * u), null, 1.1 * u);
    p.stroke([[px - 0.04 * W, py - 0.08 * HH], [px - 0.04 * W, py + 0.02 * HH]], 1.8 * u, "#2f5fb0");
    p.band([[tcx - W, yW], [tcx + W, yW]], "#26222a", 0.04 * HH, 0.5 * u);
    p.poly(rrect(fx - 3.6 * u, yW - 3 * u, fx + 3.6 * u, yW + 3 * u, 0.8 * u), "#cfd3da", 1 * u);
  }
  for (const s of [-1, 1]) p.poly([[fx, chin + 0.05 * HH], [fx + s * 0.16 * W, chin - 0.03 * HH], [fx + s * 0.14 * W, chin + 0.1 * HH]], "#ffffff", 1.2 * u);
  if (TT.tie) {
    const tie = TT.tie, t0: P2 = [fx, chin + 0.06 * HH], ang = tie.crooked ? rad(-11 * (f || 1)) : 0;
    const Rt = (pts: P2[]) => rotPts(pts, ang, t0[0], t0[1]);
    const knot = Rt([[fx - 3.4 * u, chin + 0.035 * HH], [fx + 3.4 * u, chin + 0.035 * HH], [fx + 2.4 * u, chin + 0.11 * HH], [fx - 2.4 * u, chin + 0.11 * HH]]);
    const blade = Rt([[fx - 2.4 * u, chin + 0.11 * HH], [fx + 2.4 * u, chin + 0.11 * HH], [fx + 5.4 * u, yW - 0.08 * HH], [fx, yW - 0.02 * HH], [fx - 5.4 * u, yW - 0.08 * HH]]);
    p.poly(blade, tie.col, 0);
    p.clip(blade, () => { for (let y = chin + 0.1 * HH; y < yW; y += 4.6 * u) p.stroke(Rt([[fx - 7 * u, y], [fx + 7 * u, y - 4.5 * u]]), 1.5 * u, tie.stripe); });
    p.poly(blade, null, 1.2 * u);
    p.poly(knot, tie.col, 1.2 * u);
  }
};

/** things worn over the body, drawn before the front arms: fleece collar, apron, shawl, odhni drape, towel, scabbard,
 *  money pouch */
const wornOver = (c: BodyCtx) => {
  const { p, o, W, HH, u, light, thick, ow, tcx, chin, torsoBot, T, facing } = c, TT = xo(o), f = facing || 0;
  if (TT.r) rocketsOver(c, TT.r);
  if (TT.b) bOver(c, TT.b);
  const fleece = TT.coat?.fleece;
  if (fleece) {
    // the sheepskin collar: a fluffy horseshoe round the neck and over both shoulders
    const outer: P2[] = [], inner: P2[] = [];
    for (let i = 0; i <= 28; i++) {
      const a = rad(200 + (140 * i) / 28), bump = 1 + 0.06 * Math.sin(i * 2.6);
      outer.push([tcx + Math.cos(a) * 0.47 * W * bump, chin + 0.1 * HH + Math.sin(a) * 0.22 * HH * bump]);
      inner.push([tcx + Math.cos(a) * 0.3 * W, chin + 0.12 * HH + Math.sin(a) * 0.1 * HH]);
    }
    const ring = [...outer, ...inner.reverse()];
    p.gradFill(ring, fleece, mul(fleece, [0.82, 0.8, 0.88]), light, 0.3);
    p.clip(ring, () => { for (let i = 0; i < 16; i++) { const q = outer[Math.round((i / 15) * (outer.length - 1))]; p.arc(q[0] + (tcx - q[0]) * 0.16, q[1] + (chin - q[1]) * 0.2 + 3 * u, 2.6 * u, 2.2 * u, 180, 450, 1 * u, mul(fleece, [0.74, 0.72, 0.8])); } });
    p.inkLine(ring, ow * 0.75, thick);
  }
  if (TT.apron) {
    const ap = TT.apron, col = ap.col, wy = torsoBot - 0.17 * HH, hem = wy + (ap.leather ? 0.62 : 0.7) * HH;
    const sp = spline([[tcx - 0.34 * W, wy], [tcx + 0.34 * W, wy], [tcx + 0.4 * W, hem], [tcx, hem + 0.015 * HH], [tcx - 0.4 * W, hem]], 3, true);
    p.gradFill(sp, col, mul(col, ap.leather ? [0.66, 0.6, 0.62] : [0.8, 0.78, 0.86]), light, 0.25);
    p.clip(sp, () => {
      if (ap.leather) for (const q of along([[tcx - 0.36 * W, hem - 0.03 * HH], [tcx + 0.36 * W, hem - 0.03 * HH]], 12)) p.stroke([[q[0] - 1.5 * u, q[1]], [q[0] + 1.5 * u, q[1]]], 1 * u, mix(col, WHITE, 0.4));
      else { p.poly(rrect(tcx + 0.06 * W, wy + 0.18 * HH, tcx + 0.28 * W, wy + 0.36 * HH, 1.6 * u), null, 1.2 * u); p.stroke([[tcx - 0.2 * W, wy + 0.5 * HH], [tcx - 0.05 * W, wy + 0.47 * HH]], 1.6 * u, "#d9b48a"); }
    });
    p.inkRing(sp, ow * 0.75, thick, 0.35);
    p.band(curve([tcx - 0.42 * W, wy], [tcx, wy + 0.02 * HH], [tcx + 0.42 * W, wy], 10), ap.leather ? "#5a3b2a" : col, 0.035 * HH, 0.7 * u);
  }
  if (TT.shawl) {
    // seated, the ends rest on the lap (above the crossed knees) instead of hanging to the ground
    const sc = TT.shawl.col, bd = TT.shawl.border, sl = c.seated ? clamp((c.hipY - 0.1 * HH - chin) / (0.98 * HH), 0.4, 1) : 1;
    const Y = (k: number) => chin + k * HH * (k > 0.1 ? sl : 1);
    for (const s of [-1, 1]) {
      const pts = spline([[tcx + s * 0.1 * W, chin - 0.12 * HH], [tcx + s * (T.a + 7 * u), chin + 0.02 * HH], [tcx + s * (T.a + 5 * u), Y(0.55)], [tcx + s * (T.a + 1 * u), Y(0.95)],
        [tcx + s * (T.a - 0.19 * W), Y(0.98)], [tcx + s * 0.13 * W, Y(0.36)], [tcx + s * 0.07 * W, chin + 0.04 * HH]], 5, true);
      p.gradFill(pts, sc, mul(sc, SH_CLOTH), light, 0.25);
      if (bd) p.clip(pts, () => { p.stroke([[tcx + s * 0.14 * W, Y(0.36)], [tcx + s * (T.a - 0.17 * W), Y(0.97)]], 0.05 * W, bd); p.stroke([[tcx + s * (T.a - 0.22 * W), Y(0.94)], [tcx + s * (T.a + 2 * u), Y(0.93)]], 0.04 * HH, bd); });
      p.inkLine(pts, ow * 0.75, thick);
      for (let i = 0; i < 4; i++) { const q = lerp2([tcx + s * (T.a - 0.17 * W), Y(0.98)], [tcx + s * (T.a + 1 * u), Y(0.95)], (i + 0.5) / 4); p.stroke([q, [q[0], q[1] + 5 * u]], 1.2 * u, bd ?? mul(sc, [0.7, 0.7, 0.75])); }
    }
  }
  if (TT.odhni && o.lower !== "saree") {
    const od = TT.odhni, a0: P2 = [tcx + 0.72 * T.a, chin - 0.07 * HH], b0: P2 = [tcx - 0.86 * T.a, torsoBot - 0.1 * HH];
    const dx = b0[0] - a0[0], dy = b0[1] - a0[1], l = Math.hypot(dx, dy), nx = -dy / l, ny = dx / l, hw = 0.1 * W;
    const band: P2[] = [[a0[0] + nx * hw, a0[1] + ny * hw], [b0[0] + nx * hw, b0[1] + ny * hw], [b0[0] - nx * hw, b0[1] - ny * hw], [a0[0] - nx * hw, a0[1] - ny * hw]];
    p.clip(c.tp, () => {
      p.gradFill(band, od.col, mul(od.col, SH_CLOTH), light, 0.3);
      p.clip(band, () => { for (const q of along([a0, b0], 9, 0.05, 0.95)) for (const [ox2, oy2] of [[-0.5, -0.3], [0.5, 0.3], [0.1, -0.6]] as [number, number][]) for (const [ddx, ddy] of [[0, 0], [1.5, 1.1], [-1.5, 1.1]] as [number, number][]) p.dot(q[0] + nx * ox2 * hw + ddx * u, q[1] + ny * oy2 * hw + ddy * u, 0.9 * u, od.dots ?? "#fff6e6"); });
      for (const sg of [-1, 1]) p.stroke([[a0[0] + nx * sg * hw, a0[1] + ny * sg * hw], [b0[0] + nx * sg * hw, b0[1] + ny * sg * hw]], 1.4 * u, INK);
    });
  }
  if (TT.towel) {
    const s = f ? -Math.sign(f) : -1, x0 = tcx + s * 0.5 * T.a, tc = TT.towel;
    const a0: P2 = [x0, chin - 0.14 * HH], b0: P2 = [x0 + s * 0.06 * W, chin + 0.62 * HH], hw = 0.07 * W;
    const band: P2[] = [[a0[0] - hw, a0[1]], [a0[0] + hw, a0[1]], [b0[0] + hw, b0[1]], [b0[0] - hw, b0[1]]];
    p.gradFill(band, tc, mul(tc, SH_CLOTH), light, 0.3);
    p.clip(band, () => {
      for (let y = a0[1]; y < b0[1]; y += 6 * u) p.stroke([[a0[0] - 2 * hw, y], [a0[0] + 2 * hw, y]], 1.1 * u, "#fff3e8");
      for (const k of [-0.5, 0, 0.5]) p.stroke([[a0[0] + k * hw, a0[1]], [b0[0] + k * hw, b0[1]]], 1.1 * u, "#fff3e8");
    });
    p.inkLine(band, ow * 0.6, thick);
    for (let i = 0; i < 5; i++) { const x = b0[0] - hw + (2 * hw * (i + 0.5)) / 5; p.stroke([[x, b0[1]], [x, b0[1] + 5 * u]], 1.2 * u, tc); }
  }
  if (TT.scabbard) {
    // a sword at the wearer's left hip (screen right): the hilt up by the belt, the scabbard angled back
    const y = torsoBot - 0.28 * HH, h0: P2 = [tcx + 0.62 * T.a, y + 0.02 * HH], e: P2 = [h0[0] + 0.3 * W, h0[1] + 0.62 * HH];
    p.band([h0, e], "#3a2a24", 5.6 * u, 1 * u, "round");
    p.band([lerp2(h0, e, 0.88), e], "#c9a043", 6 * u, 0.9 * u, "round");
    p.band([lerp2(h0, e, 0.05), lerp2(h0, e, 0.12)], "#c9a043", 6.2 * u, 0.9 * u);
    const g: P2 = [h0[0] - 0.05 * W, h0[1] - 0.12 * HH];
    p.band([h0, g], "#5a3b2a", 3.4 * u, 0.9 * u, "round");
    p.band([[h0[0] - 6 * u, h0[1] + 1 * u], [h0[0] + 6 * u, h0[1] - 2 * u]], "#c9a043", 2.4 * u, 0.8 * u, "round");
    p.dot(g[0], g[1], 3 * u, INK); p.dot(g[0], g[1], 2.2 * u, "#c9a043");
  }
  if (TT.pouch) {
    const s = f ? Math.sign(f) : 1, px = tcx + s * 0.62 * T.a, py = torsoBot - 0.22 * HH;
    const pts = spline([[px - 3 * u, py], [px + 3 * u, py], [px + 8 * u, py + 9 * u], [px + 6 * u, py + 17 * u], [px - 6 * u, py + 17 * u], [px - 8 * u, py + 9 * u]], 4, true);
    p.gradFill(pts, TT.pouch, mul(TT.pouch, SH_CLOTH), light, 0.3); p.inkRing(pts, ow * 0.55, thick, 0.3);
    p.stroke([[px - 5 * u, py + 3 * u], [px + 5 * u, py + 3 * u]], 1.5 * u, "#7a5a3a");
    p.dot(px + 2 * u, py + 11 * u, 2.2 * u, "#b06a3b");
  }
};

/** the herald's kettledrum (nagara: a copper bowl with a skin head, laced) slung at the belly on a red strap. toon.ts
 *  calls this for Outfit.dhak: front view at (tcx - main 0.38 W, chin + 0.72 HH), profile at (tcx + 0.25 W, ...) with
 *  0.9 u and s = 1; the drum is re-centred on the body in the front view. */
export const dhakDrum = (p: Pen, cx: number, cy: number, u: number, light: number, s = 1) => {
  const th = Math.atan2(-Math.sin(light) + 0.8, -Math.cos(light));
  const side = s === 1 && cx > 300 && (cx - 300) / u < 33;
  const bx = side ? cx + 3 * u : cx + s * 38 * u, by = cy - 2 * u, copper = "#bf7a45", head = "#f0e2c2";
  const rx = (side ? 25 : 32) * u, D = 27 * u, hr = (side ? 5 : 8.5) * u;
  if (side) p.band([[bx - 0.5 * rx, by - 0.1 * D], [bx - 0.95 * rx, by - 2.5 * D]], "#a8322e", 3.2 * u, 0.9 * u);
  else for (const sg of [-1, 1]) p.band([[bx + sg * 0.86 * rx, by + 0.05 * D], [bx + sg * 0.34 * rx, by - 2.5 * D]], "#a8322e", 3.2 * u, 0.9 * u);
  const bowl: P2[] = [...ellPts(bx, by, rx, D, 0, 180), [bx - rx, by - 2 * u], [bx + rx, by - 2 * u]];
  p.gradFill(bowl, copper, mul(copper, [0.62, 0.52, 0.5]), light, 0.3);
  p.clip(bowl, () => {
    for (let i = 0; i < 9; i++) { const t = (i + 0.5) / 9, x0 = bx - rx + 2 * rx * t, x1 = bx - 0.45 * rx + 0.9 * rx * (i % 2 ? t - 0.05 : t + 0.05); p.stroke([[x0, by + 1 * u], [x1, by + 0.78 * D]], 1.3 * u, "#f3e3c3"); }
    p.stroke([[bx - rx, by + 0.78 * D], [bx + rx, by + 0.78 * D]], 2.2 * u, "#8a4a2a");
    p.stroke(curve([bx - 0.8 * rx, by + 0.15 * D], [bx - 0.62 * rx, by + 0.55 * D], [bx - 0.3 * rx, by + 0.85 * D], 8), 2.4 * u, mix(copper, WHITE, 0.4));
  });
  p.inkRing(bowl, 2.4 * u, th, 0.35);
  const hd = ellPts(bx, by - 1 * u, rx * 1.02, hr, 0, 360, side ? -14 : 0);
  p.gradFill(hd, head, mul(head, [0.86, 0.82, 0.8]), light, 0.35); p.inkRing(hd, 2.1 * u, th, 0.3);
  p.ell(bx, by - 1 * u, rx * 0.5, hr * 0.5, null, 0.9 * u, 0, 360, side ? -14 : 0);
};

// =====================================================================================================================
// THE ROCKETS WARDROBE (Pollilur 1780; Woolwich 1804-07; Baltimore 1814; today; research/VISUAL_REFS.md §4). Costume
// extensions in Outfit.tx.r (RDress) and the coat kinds of Coat.k (jama, mysore, regimental, tail, great); headgear by
// Outfit.hat name: hyderTurban, sepoyTurban, featherBonnet, tricorn, bicorne, bandage, topper, roundHat. The faces are
// never touched: only hair, sideburns, headgear, clothes and props plug in. No script, no emblems, no crescents.
// =====================================================================================================================
export type RLegs = {
  /** trousers = white calf trousers (Mysore), breeches = knee breeches (+ below), drawers = the Madras sepoy's short
   *  white drawers (black zig-zag hem), kilt (RDress.kilt), pantaloons = full-length (Key), jeans (today) */
  k: "trousers" | "breeches" | "drawers" | "kilt" | "pantaloons" | "jeans";
  col: string;
  /** what covers the shins: gaiters (buttoned, to below the knee), hose (Highland diced hose), boots (tall riding
   *  boots), short boots (Key's), stockings */
  below?: { k: "gaiters" | "hose" | "boots" | "shortBoots" | "stockings"; col: string; col2?: string };
  /** hem colour (drawers: the zig-zag band) */
  hem?: string;
};
export type RDress = {
  /** hair: powdered (white-grey, side rolls, a queue behind), crop (short, Outfit.hair), swept (Congreve's wavy hair
   *  swept up), curly (Key's dark curls) */
  hair?: "powdered" | "crop" | "swept" | "curly";
  /** sideburns down the cheeks in Outfit.hair (or burnsCol): short / long / whiskers (wide side-whiskers) */
  burns?: "short" | "long" | "whiskers"; burnsCol?: string;
  /** straps over the torso: white crossbelts (an X, a brass plate), a single shoulder belt with a dagger at the hip
   *  (the rocket man's tan belt), an officer's sash over the left shoulder (the Highlander's crimson) */
  crossbelts?: string; shoulderBelt?: string; shoulderSash?: string;
  /** a waist sash on a plain jacket (the sepoy's blue cummerbund); stripe = a second colour in bands */
  waistSash?: { col: string; stripe?: string };
  /** front of a plain jacket: lapels / facings, the waistcoat strip between them, button colour */
  lapels?: string; waistcoat?: string; buttons?: string;
  /** the officer's gilt gorget at the throat; gold epaulette(s); a high white cravat; facing-colour cuffs; sleeves
   *  rolled to the elbow (shirtsleeves) */
  gorget?: boolean; epaulette?: "one" | "two"; cravat?: string; cuffs?: string; rolled?: boolean;
  legs?: RLegs;
  /** the kilt: base, the dark check, the thin black line, the white goat-hair sporran */
  kilt?: { base: string; check: string; line: string; sporran: string };
  /** a rain cape over the shoulders (Key) */
  cloak?: string;
  /** modern tops (the stadium fans): a crew-neck tee or a hoodie, no logos */
  tee?: "crew" | "hood";
  /** headgear trims: the bonnet's hackle / a hat plume, gold lace on hats */
  plumeCol?: string; laceCol?: string;
};
const xr = (o: Outfit): RDress | undefined => xo(o).r;
const BRASS_R = "#d9a441", LACE = "#d9ae4a";

// ---------------- hair and sideburns ----------------
const rocketsHair = (c: HeadCtx, R0: RDress) => {
  const { p, o, cx, hc, H, u, light, thick, ow, HH } = c, a = H.a, b = H.b, crown = c.crown, prof = c.profile;
  const hair = o.hair ?? "#231a26", pale = luma(hair) > 0.7, lite = pale ? mul(hair, [0.78, 0.77, 0.86]) : mix(hair, WHITE, 0.28);
  const k = R0.hair;
  if (k) {
    const cut = crown + (k === "swept" ? 0.29 : k === "curly" ? 0.31 : 0.33) * HH;
    // profile: a natural hairline running from the temple diagonally back over the ear down to the nape
    const nape = hc + (k === "powdered" ? 0.36 : k === "curly" ? 0.5 : 0.44) * b;
    const line = prof
      ? (x: number) => { const t = clamp((cx - 0.12 * a - x) / (0.62 * a), 0, 1); return cut + (nape - cut) * t * t * (3 - 2 * t); }
      : (x: number) => { const t = (x - cx) / a; return cut + (k === "curly" ? 2.6 * u * Math.sin(t * 10) : 0) - (k === "swept" ? 0.035 * HH * (1 - t * t) : 0) + 0.16 * HH * clamp(Math.abs(t) - 0.62, 0, 1); };
    const cap = R(c, capAbove(c, line, k === "curly" ? 1.05 : 1.035));
    if (cap.length > 2) {
      p.gradFill(cap, hair, pale ? mul(hair, [0.84, 0.82, 0.9]) : mul(hair, SH_CLOTH), light, 0.3);
      p.clip(cap, () => {
        if (k === "curly") for (let r = 0; r < 3; r++) for (let i = 0; i < 8; i++) { const x = cx - 0.9 * a + (1.8 * a * (i + (r % 2) * 0.5)) / 8, y = cut - 4 * u - r * 8 * u; p.arc(x, y, 3.4 * u, 3 * u, 180, 450, 1.2 * u, lite); }
        else for (const t of [-0.55, -0.2, 0.15, 0.5]) p.stroke(R(c, curve([cx + t * a, crown + 0.02 * HH], [cx + t * 1.12 * a + (k === "swept" ? 6 * u : 0), crown + 0.12 * HH], [cx + t * 1.25 * a, cut], 8)), 1.1 * u, lite);
      });
      p.inkRing(cap, ow * 0.85, thick);
    }
    if (k === "powdered") for (const s of prof ? [0] : [-1, 1]) for (const [dy, rr] of [[-0.2, 1], [0.03, 0.9]] as [number, number][]) {
      // two curled rolls above each ear (the 1780 officer's powdered side curls)
      const rx = prof ? cx - 0.12 * a : cx + s * 0.94 * a, ry = hc + dy * b;
      const roll = R(c, ellPts(rx, ry, 0.15 * a * rr, 0.115 * b * rr));
      p.gradFill(roll, hair, mul(hair, [0.8, 0.79, 0.88]), light, 0.3); p.inkRing(roll, ow * 0.55, thick, 0.3);
      p.stroke(R(c, curve([rx - 0.08 * a * rr, ry + 0.02 * b], [rx, ry - 0.05 * b], [rx + 0.08 * a * rr, ry + 0.02 * b], 6)), 1 * u, mul(hair, [0.7, 0.68, 0.8]));
    }
  }
  if (R0.burns) {
    const col = R0.burnsCol ?? hair, kb = R0.burns;
    const len = kb === "short" ? 0.18 : kb === "long" ? 0.5 : 0.62, wid = (kb === "whiskers" ? 0.22 : kb === "long" ? 0.15 : 0.12) * a;
    if (!prof) for (const s of [-1, 1]) {
      const y0 = hc - 0.42 * b, y1 = hc + len * b;
      const edge = c.hp.filter(([x, y]) => Math.sign(x - cx) === s && y >= y0 && y <= y1).sort((A, B) => A[1] - B[1]);
      if (edge.length < 2) continue;
      const out = edge.map(([x, y]) => [cx + (x - cx) * 1.01, y] as P2);
      const inn = edge.map(([x, y], i) => { const t = i / (edge.length - 1), w = wid * (t < 0.7 ? 1 : 1 - ((t - 0.7) / 0.3) * 0.75); return [x - s * w, y + (t > 0.95 ? -2 * u : 0)] as P2; });
      const shape = [...out, ...inn.reverse()];
      p.gradFill(shape, col, mul(col, SH_CLOTH), light, 0.3); p.inkLine(shape, ow * 0.45, thick);
    } else {
      // profile: one strip hanging from the hairline in front of the ear, joined to the hair (a floating patch on the
      // cheek would read as a second eye)
      const x0 = cx - 0.16 * a, x1 = cx + Math.min(0.08 * a, wid * 0.5), y0 = crown + 0.3 * HH, y1 = hc + Math.max(0.3, len) * b;
      const shape = R(c, spline([[x0, y0], [x1, y0], [x1, y1 - 0.12 * b], [(x0 + x1) / 2 + 0.02 * a, y1], [x0 + 0.02 * a, y1 - 0.14 * b]], 4, true));
      p.gradFill(shape, col, mul(col, SH_CLOTH), light, 0.3);
      p.stroke(R(c, [[x1, y0 + 0.04 * b], [x1, y1 - 0.12 * b], [(x0 + x1) / 2 + 0.02 * a, y1], [x0 + 0.02 * a, y1 - 0.14 * b]]), ow * 0.4, INK);
    }
  }
};

// ---------------- behind the head: feather tails, the queue ----------------
const rocketsBehind = (c: HeadCtx, hatOnly: boolean) => {
  const { p, o, cx, hc, H, u, light, thick, ow, HH, W } = c, a = H.a, b = H.b, R0 = xr(o);
  if (o.hat === "featherBonnet") {
    // the ostrich-feather tails hanging down the wearer's right side of the bonnet (screen left; profile: behind)
    const col = o.hatCol ?? "#1b1a1e", s = c.profile ? -1 : -1, x0 = cx + s * (c.profile ? 0.55 : 0.5) * W, y0 = c.crown + 0.06 * HH;
    for (const [dx, len, sw] of [[0, 0.7, 1], [0.1, 0.56, 0.8], [-0.08, 0.5, 0.7]] as [number, number, number][]) {
      const q = curve([x0 + s * dx * W, y0], [x0 + s * (dx + 0.16) * W, y0 + 0.3 * len * HH], [x0 + s * (dx + 0.1) * W, y0 + len * HH], 10);
      const L2: P2[] = [], R2: P2[] = [];
      q.forEach((pt, i) => { const t = i / (q.length - 1), w = (10 - 6 * t) * u * sw; L2.push([pt[0] - w, pt[1]]); R2.push([pt[0] + w, pt[1] + 2 * u * t]); });
      const sh = R(c, [...L2, ...R2.reverse()]);
      p.gradFill(sh, col, mix(col, INK, 0.4), light, 0.3); p.inkLine(sh, ow * 0.55, thick);
      p.stroke(R(c, q.slice(1, -1)), 1 * u, "#4a4e5c");
    }
  }
  if (R0?.hair === "powdered" && c.profile && !hatOnly) {
    // the queue: a short tail of hair at the nape tied with a black ribbon
    const top: P2 = [cx - 0.86 * a, hc + 0.18 * b], bot: P2 = [cx - 0.98 * a, c.chin + 0.08 * HH];
    const q = R(c, spline([[top[0] + 4 * u, top[1]], [top[0] - 8 * u, top[1] + 4 * u], [bot[0] - 4 * u, bot[1]], [bot[0] + 3 * u, bot[1] + 3 * u], [top[0] + 8 * u, top[1] + 0.25 * HH]], 4, true));
    p.gradFill(q, o.hair ?? "#e6e2d8", mul(o.hair ?? "#e6e2d8", [0.8, 0.79, 0.88]), light, 0.3); p.inkLine(q, ow * 0.6, thick);
    const k = R(c, [[top[0] - 1 * u, top[1] + 0.06 * HH]])[0];
    for (const sg of [-1, 1]) p.poly([[k[0], k[1]], [k[0] - 9 * u, k[1] + sg * 6 * u], [k[0] - 8 * u, k[1] - sg * 1 * u]], "#1b1714", 0.8 * u);
    p.dot(k[0], k[1], 3 * u, "#1b1714");
  }
  void b; void W;
};

// ---------------- headgear ----------------
const rocketsHat = (c: HeadCtx): { brim: boolean; brow: number; top: number } | null => {
  switch (c.o.hat) {
    case "hyderTurban": return { brim: true, brow: 19, top: hyderTurban(c) };
    case "sepoyTurban": {
      const r = wrapTurban(c, { col: c.o.hatCol ?? "#f3efe6", w: 0.57, h: 0.44, base: 0.29, round: 2.7, wraps: 2, cross: true, band: c.o.hatCol3 ?? "#2f4a8c" });
      return { brim: true, brow: 18, top: r.top };
    }
    case "featherBonnet": return { brim: true, brow: 17.5, top: featherBonnet(c) };
    case "tricorn": return { brim: true, brow: 18, top: tricorn(c) };
    case "bicorne": return { brim: true, brow: 18, top: bicorne(c) };
    case "bandage": bandage(c); return { brim: false, brow: 19, top: c.crown - 0.04 * c.HH };
    case "topper": return { brim: true, brow: 18, top: topper(c) };
    case "roundHat": return { brim: true, brow: 18, top: roundHat(c) };
  }
  return null;
};

/** Hyder Ali's big white muslin turban (de La Tour: "a turban of the same"), a gold sarpech with a ruby, a pearl drop
 *  and a short white plume. Never a crown. */
const hyderTurban = (c: HeadCtx): number => {
  const { cx, HH, W } = c, prof = c.profile, f = prof ? 1 : c.facing;
  const r = wrapTurban(c, { col: c.o.hatCol ?? "#f8f5ee", w: prof ? 0.62 : 0.68, h: prof ? 0.6 : 0.74, base: 0.25, round: 2.15, wraps: 5, cross: true });
  const bx = prof ? cx + 0.36 * W : cx + 0.08 * W * f, by = r.yb - 0.4 * (r.yb - r.top);
  return Math.min(r.top, sarpech(c, bx, by));
};
/** the turban jewel: a white aigrette on a gold stem, a gold oval with a ruby ringed by seed pearls, a pearl drop;
 *  returns the top of the plume */
const sarpech = (c: HeadCtx, bx0: number, by0: number): number => {
  const { p, u, HH, W, light, thick, ow } = c, gem = c.o.gem ?? "#b02a37";
  const back = c.profile ? -1 : (c.facing ? -c.facing : 1), [bx, by] = R(c, [[bx0, by0]])[0];
  // the plume rises from behind the jewel and curls back
  const q = curve([bx, by - 6 * u], [bx + back * 0.04 * W, by - 0.26 * HH], [bx + back * 0.16 * W, by - 0.44 * HH], 14);
  const L2: P2[] = [], R2: P2[] = [];
  q.forEach((pt, i) => { const t = i / (q.length - 1), w = (t < 0.15 ? t / 0.15 : 1) * Math.sin(Math.min(1, t * 1.1) * Math.PI * 0.95) ** 0.6 * 7.5 * u + 0.6 * u; L2.push([pt[0] - w, pt[1] + w * 0.2]); R2.push([pt[0] + w, pt[1] - w * 0.2]); });
  const vane = [...L2, ...R2.reverse()];
  p.gradFill(vane, "#fbfaf6", "#d9d5e2", light, 0.3); p.inkLine(vane, ow * 0.55, thick);
  for (let i = 3; i < q.length - 2; i += 2) { const pt = q[i]; p.stroke([[pt[0], pt[1]], [pt[0] - back * 5 * u, pt[1] + 3 * u]], 0.8 * u, "#c9c4d4"); }
  p.stroke(q.slice(0, 11), 1 * u, "#b9b2c4");
  // the gold stem + the jewel
  p.poly([[bx - 3 * u, by - 4 * u], [bx, by - 17 * u], [bx + 3 * u, by - 4 * u]], GOLD, 1.1 * u);
  p.ell(bx, by, 7 * u, 8.6 * u, GOLD, 1.5 * u);
  for (let i = 0; i < 10; i++) { const t = (i / 10) * Math.PI * 2; p.dot(bx + Math.cos(t) * 5.4 * u, by + Math.sin(t) * 6.8 * u, 1.05 * u, PEARL); }
  p.ell(bx, by, 3.4 * u, 4.4 * u, gem, 0.9 * u);
  p.dot(bx - 1.1 * u, by - 1.7 * u, 1 * u, "#ff9aa0");
  p.dot(bx, by + 11.5 * u, 3 * u, INK); p.dot(bx, by + 11.5 * u, 2.2 * u, PEARL);
  return q[q.length - 1][1];
};

/** a scalloped outline: the points pushed out from the centroid by feather tufts */
const tufted = (pts: P2[], amp: number, n: number, seed = 0): P2[] => {
  const C = centroid(pts);
  return pts.map((q, i) => { const dx = q[0] - C[0], dy = q[1] - C[1], l = Math.hypot(dx, dy) || 1, k = amp * Math.abs(Math.sin((i * Math.PI * n) / pts.length + seed)) ** 0.7; return [q[0] + (dx / l) * k, q[1] + (dy / l) * k] as P2; });
};
/** the Highland officer's black FEATHER BONNET (73rd, 1780): a tall mass of ostrich feathers over a diced band
 *  (red / white / green), a white hackle on the wearer's left, feather tails down the right (rocketsBehind) */
const featherBonnet = (c: HeadCtx): number => {
  const { p, o, cx, u, light, thick, ow, HH, W } = c, prof = c.profile;
  const col = o.hatCol ?? "#1b1a1e", plume = xr(o)?.plumeCol ?? "#f4f2ec", yb = c.crown + 0.27 * HH, X = cx + (prof ? -0.07 * W : 0.02 * W * c.facing);
  const ht = 0.84 * HH, top = yb - ht;
  const ctrl: P2[] = prof
    ? [[X + 0.5 * W, yb], [X + 0.55 * W, yb - 0.3 * ht], [X + 0.46 * W, yb - 0.72 * ht], [X + 0.12 * W, top], [X - 0.34 * W, top + 0.08 * ht], [X - 0.66 * W, yb - 0.6 * ht], [X - 0.68 * W, yb - 0.22 * ht], [X - 0.55 * W, yb + 0.01 * HH]]
    : [[X + 0.5 * W, yb], [X + 0.6 * W, yb - 0.3 * ht], [X + 0.62 * W, yb - 0.66 * ht], [X + 0.32 * W, top + 0.03 * ht], [X - 0.02 * W, top], [X - 0.34 * W, top + 0.04 * ht], [X - 0.63 * W, yb - 0.64 * ht], [X - 0.6 * W, yb - 0.3 * ht], [X - 0.5 * W, yb]];
  const arc = tufted(spline(ctrl, 7), 3.6 * u, 11, 0.4);
  const body = R(c, [...arc, ...sagLine(X, yb + 0.01 * HH, 0.5 * W, 3 * u).reverse()]);
  p.gradFill(body, mix(col, "#3a3c48", 0.25), mix(col, INK, 0.35), light, 0.3);
  p.clip(body, () => {
    // feather tufts: curved strokes with a blue-grey sheen
    for (let r = 0; r < 4; r++) for (let i = 0; i < 6; i++) {
      const x = X - 0.48 * W + (0.96 * W * (i + 0.5 * (r % 2))) / 6, y = yb - 0.18 * ht - r * 0.2 * ht;
      p.stroke(R(c, curve([x - 0.08 * W, y + 0.04 * ht], [x, y - 0.03 * ht], [x + 0.07 * W, y + 0.06 * ht], 8)), 1.6 * u, "#4a4e5c");
      p.stroke(R(c, curve([x - 0.05 * W, y + 0.08 * ht], [x + 0.01 * W, y + 0.04 * ht], [x + 0.05 * W, y + 0.1 * ht], 6)), 1 * u, "#0e0d12");
    }
  });
  p.inkRing(body, ow * 0.85, thick, 0.35);
  // the diced band: three rows of red / white / green checks
  const bandTop = yb - 0.085 * HH, bw = 0.5 * W;
  const bandPts = R(c, [...sagLine(X, bandTop, bw, 3 * u), ...sagLine(X, yb + 0.01 * HH, bw, 3 * u).reverse()]);
  p.clip(bandPts, () => {
    p.poly(bandPts, "#f2efe6", 0);
    const n = 12;
    for (let r = 0; r < 3; r++) for (let i = 0; i < n; i++) {
      if ((i + r) % 2) continue;
      const x0 = X - bw + (2 * bw * i) / n, y0 = bandTop + (r * 0.095 * HH) / 3;
      p.poly(R(c, [[x0, y0 + 2 * u], [x0 + (2 * bw) / n, y0 + 2 * u], [x0 + (2 * bw) / n, y0 + 2 * u + (0.095 * HH) / 3], [x0, y0 + 2 * u + (0.095 * HH) / 3]]), r === 1 ? "#2e7d4f" : "#c8283a", 0);
    }
  });
  p.inkRing(bandPts, ow * 0.6, thick, 0.3);
  // the white hackle (wearer's left: screen right; in profile at the front)
  const hx = prof ? X + 0.3 * W : X + 0.4 * W, hb = yb - 0.06 * HH;
  const hq = curve([hx, hb], [hx + 0.05 * W, hb - 0.35 * ht], [hx + 0.02 * W, hb - 0.72 * ht], 12);
  const L2: P2[] = [], R2: P2[] = [];
  hq.forEach((pt, i) => { const t = i / (hq.length - 1), w = (0.4 + 0.6 * Math.sin(Math.PI * Math.min(1, t * 1.05))) * 9 * u; L2.push([pt[0] - w, pt[1]]); R2.push([pt[0] + w, pt[1]]); });
  const hk = R(c, tufted([...L2, ...R2.reverse()], 2.2 * u, 9));
  p.gradFill(hk, plume, mul(plume, [0.84, 0.82, 0.9]), light, 0.3); p.inkLine(hk, ow * 0.6, thick);
  return top - 4 * u;
};

/** the Company officer's black TRICORN, worn point to the front: the gold-laced front walls make a V over the
 *  forehead, the back wall arches over the crown, a black cockade with a gold loop */
const tricorn = (c: HeadCtx): number => {
  const { p, o, cx, u, light, thick, ow, HH, W } = c, prof = c.profile, f = prof ? 1 : c.facing;
  const col = o.hatCol ?? "#1f1d22", lace = xr(o)?.laceCol ?? LACE, yb = c.crown + 0.22 * HH;
  const lit = mix(col, "#6a6878", 0.28), dk = mix(col, INK, 0.35);
  const cockade = (q0: P2, r: number) => {
    const q = R(c, [q0])[0];
    p.ell(q[0], q[1], r, r, "#141218", 1 * u);
    for (let i = 0; i < 8; i++) { const t = (i / 8) * Math.PI * 2; p.stroke([[q[0], q[1]], [q[0] + Math.cos(t) * r * 0.9, q[1] + Math.sin(t) * r * 0.9]], 0.8 * u, "#3a3842"); }
    p.stroke([[q[0], q[1] - r * 0.9], [q[0], q[1] + r * 0.9]], 2.4 * u, lace);
    p.dot(q[0], q[1], 1.8 * u, lace);
  };
  if (prof) {
    const X = cx - 0.02 * W;
    const pts: P2[] = [[X + 0.64 * W, yb + 0.03 * HH], [X + 0.32 * W, yb - 0.2 * HH], [X - 0.06 * W, yb - 0.35 * HH], [X - 0.42 * W, yb - 0.36 * HH], [X - 0.68 * W, yb - 0.22 * HH], [X - 0.5 * W, yb - 0.02 * HH], [X, yb + 0.01 * HH]];
    const sp = R(c, spline(pts, 5, true));
    p.gradFill(sp, lit, dk, light, 0.3);
    p.clip(sp, () => {
      p.stroke(R(c, spline([[X + 0.66 * W, yb + 0.02 * HH], [X + 0.32 * W, yb - 0.21 * HH], [X - 0.06 * W, yb - 0.36 * HH], [X - 0.42 * W, yb - 0.37 * HH], [X - 0.7 * W, yb - 0.22 * HH]], 5)), 0.05 * HH, lace);
      p.stroke(R(c, [[X + 0.16 * W, yb - 0.28 * HH], [X + 0.1 * W, yb + 0.02 * HH]]), 1.6 * u, dk);
    });
    p.inkRing(sp, ow * 0.85, thick, 0.35);
    cockade([X + 0.24 * W, yb - 0.13 * HH], 6 * u);
    return yb - 0.37 * HH;
  }
  const X = cx + 0.03 * W * f, Fx = X + 0.06 * W * f, ws = 0.7 * W;
  const L: P2 = [X - ws, yb - 0.16 * HH], Rr: P2 = [X + ws, yb - 0.16 * HH], F: P2 = [Fx, yb - 0.04 * HH], Fb: P2 = [Fx, yb + 0.06 * HH];
  const pkL: P2 = [X - 0.36 * W, yb - 0.27 * HH], pkR: P2 = [X + 0.36 * W, yb - 0.27 * HH];
  const outline: P2[] = [L, [X - 0.46 * W, yb - 0.33 * HH], [X, yb - 0.39 * HH], [X + 0.46 * W, yb - 0.33 * HH], Rr, [X + 0.42 * W, yb - 0.01 * HH], Fb, [X - 0.42 * W, yb - 0.01 * HH]];
  const sp = R(c, spline(outline, 5, true));
  p.gradFill(sp, dk, mix(col, INK, 0.55), light, 0.3);
  const wallL = R(c, spline([L, pkL, F, Fb, [X - 0.42 * W, yb - 0.01 * HH]], 4, true)), wallR = R(c, spline([Rr, pkR, F, Fb, [X + 0.42 * W, yb - 0.01 * HH]], 4, true));
  p.clip(sp, () => {
    const litL = Math.cos(light) < 0;
    p.gradFill(wallL, litL ? lit : col, mix(col, INK, 0.2), light, 0.3);
    p.gradFill(wallR, litL ? col : lit, mix(col, INK, 0.2), light, 0.3);
    // gold lace along the V of the front walls and along the back wall's top
    p.stroke(R(c, spline([[L[0] + 2 * u, L[1] + 1 * u], pkL, [F[0], F[1] + 1 * u]], 6)), 0.045 * HH, lace);
    p.stroke(R(c, spline([[Rr[0] - 2 * u, Rr[1] + 1 * u], pkR, [F[0], F[1] + 1 * u]], 6)), 0.045 * HH, lace);
    p.stroke(R(c, spline([[X - 0.46 * W, yb - 0.31 * HH], [X, yb - 0.37 * HH], [X + 0.46 * W, yb - 0.31 * HH]], 6)), 0.03 * HH, mix(lace, INK, 0.25));
    p.stroke(R(c, [F, Fb]), 1.4 * u, INK);
  });
  p.inkRing(sp, ow * 0.85, thick, 0.35);
  for (const w of [wallL, wallR]) p.inkLine(w, ow * 0.35, thick);
  cockade([X + 0.26 * W, yb - 0.15 * HH], 6.5 * u);
  return yb - 0.39 * HH;
};

/** a Royal Navy BICORNE worn athwartships (side to side): a broad black half-moon edged in gold lace, a cockade */
const bicorne = (c: HeadCtx): number => {
  const { p, o, cx, u, light, thick, ow, HH, W } = c, prof = c.profile;
  const col = o.hatCol ?? "#1a1a20", lace = xr(o)?.laceCol ?? LACE, yb = c.crown + 0.2 * HH, X = cx + (prof ? -0.03 * W : 0);
  const lit = mix(col, "#6a6878", 0.22), dk = mix(col, INK, 0.4);
  const pts: P2[] = prof
    ? [[X + 0.22 * W, yb + 0.01 * HH], [X + 0.16 * W, yb - 0.3 * HH], [X + 0.02 * W, yb - 0.5 * HH], [X - 0.12 * W, yb - 0.33 * HH], [X - 0.2 * W, yb + 0.01 * HH]]
    : [[X - 0.86 * W, yb - 0.02 * HH], [X - 0.6 * W, yb - 0.3 * HH], [X, yb - 0.5 * HH], [X + 0.6 * W, yb - 0.3 * HH], [X + 0.86 * W, yb - 0.02 * HH], [X + 0.4 * W, yb + 0.03 * HH], [X - 0.4 * W, yb + 0.03 * HH]];
  const sp = R(c, spline(pts, 6, true));
  p.gradFill(sp, lit, dk, light, 0.3);
  p.clip(sp, () => {
    const edge = prof ? pts.slice(0, 5) : pts.slice(0, 5);
    p.stroke(R(c, spline(edge, 6)), 0.06 * HH, lace);
    p.stroke(R(c, spline(edge.map(([x, y]) => [x, y + 0.03 * HH] as P2), 6)), 1 * u, mix(lace, INK, 0.3));
  });
  p.inkRing(sp, ow * 0.85, thick, 0.35);
  if (!prof) for (const s of [-1, 1]) { const q = R(c, [[X + s * 0.84 * W, yb - 0.01 * HH]])[0]; p.ell(q[0], q[1] + 3 * u, 3 * u, 5 * u, lace, 0.9 * u); }
  const ck = R(c, [[X + (prof ? 0.12 * W : 0.14 * W), yb - 0.2 * HH]])[0];
  p.ell(ck[0], ck[1], 6 * u, 6 * u, "#141218", 1 * u);
  p.stroke([[ck[0], ck[1] - 6 * u], [ck[0], ck[1] + 7 * u]], 2.4 * u, lace);
  return yb - 0.5 * HH;
};

/** Colonel Baillie's white head BANDAGE (no blood): a wrap round the forehead, one over the crown, a knot with ends */
const bandage = (c: HeadCtx) => {
  const { p, o, cx, hc, H, u, light, thick, ow, HH } = c, a = H.a, prof = c.profile, col = o.hatCol ?? "#f4f0e6", yb = c.crown + 0.27 * HH;
  const sh = mul(col, [0.84, 0.82, 0.9]), gz = mul(col, [0.78, 0.76, 0.86]);
  const wrap = (pts: P2[], w: number) => {
    const q = R(c, spline(pts, 8));
    p.band(q, col, w, 0.9 * u, "round");
    p.stroke(q.map(([x, y]) => [x, y + w * 0.22] as P2), 0.9 * u, gz);
    p.stroke(q.map(([x, y]) => [x, y - w * 0.25] as P2), 0.8 * u, sh);
  };
  if (prof) {
    wrap([[cx + 1.0 * a, yb + 0.04 * HH], [cx + 0.2 * a, yb - 0.01 * HH], [cx - 0.98 * a, yb + 0.06 * HH]], 0.12 * HH);
    wrap([[cx + 0.6 * a, yb], [cx - 0.1 * a, c.crown + 0.02 * HH], [cx - 0.9 * a, c.crown + 0.16 * HH]], 0.1 * HH);
    const k = R(c, [[cx - 0.92 * a, yb + 0.04 * HH]])[0];
    for (const [dx, dy] of [[-12, 14], [-6, 18]] as [number, number][]) p.poly([[k[0], k[1] - 3 * u], [k[0] + dx * u, k[1] + dy * u], [k[0] + dx * u + 5 * u, k[1] + dy * u + 2 * u], [k[0] + 3 * u, k[1] + 3 * u]], col, 0.9 * u);
    p.ell(k[0], k[1], 5 * u, 4.4 * u, col, 1 * u);
    return;
  }
  const s = awaySide(c, 52);
  wrap([[cx - 1.02 * a, yb + 0.05 * HH * s], [cx, yb - 0.005 * HH], [cx + 1.02 * a, yb - 0.05 * HH * s]], 0.12 * HH);
  wrap([[cx + s * 0.96 * a, yb - 0.04 * HH], [cx + s * 0.12 * a, c.crown + 0.02 * HH], [cx - s * 0.7 * a, c.crown + 0.07 * HH]], 0.1 * HH);
  // the knot and its two short ends over the ear
  const k = R(c, [[cx + s * 0.98 * a, yb - 0.03 * HH]])[0];
  for (const [dx, dy] of [[11, 13], [5, 17]] as [number, number][]) {
    const e: P2[] = [[k[0], k[1] - 3 * u], [k[0] + s * dx * u, k[1] + dy * u], [k[0] + s * (dx - 5) * u, k[1] + dy * u + 2 * u], [k[0] - s * 1 * u, k[1] + 3 * u]];
    p.gradFill(e, col, sh, light, 0.3); p.inkLine(e, ow * 0.45, thick);
  }
  p.ell(k[0], k[1], 5 * u, 4.6 * u, col, 1.1 * u);
  void hc;
};

/** a TOP HAT in the hat colour (Congreve's tan, Key's black beaver): a tall crown flaring a little to the top, a
 *  darker band, a curled brim */
const topper = (c: HeadCtx): number => {
  const { p, o, cx, u, light, thick, ow, HH, W } = c, prof = c.profile, col = o.hatCol ?? "#2e2a36";
  const yb = c.crown + 0.2 * HH, ht = 0.74 * HH, X = cx + (prof ? -0.04 * W : 0), lean = prof ? -0.03 * W : 0;
  const wb = 0.32 * W, wt = 0.36 * W, sh = mul(col, luma(col) > 0.3 ? [0.62, 0.6, 0.66] : [0.7, 0.7, 0.78]);
  const crownPts: P2[] = [[X - wb, yb], [X - wb - 0.01 * W + lean, yb - 0.5 * ht], [X - wt + lean, yb - ht], [X + lean, yb - ht - 0.025 * HH], [X + wt + lean, yb - ht], [X + wb + 0.01 * W + lean, yb - 0.5 * ht], [X + wb, yb]];
  const body = R(c, spline(crownPts, 5, true));
  p.gradFill(body, col, sh, light, 0.3);
  p.clip(body, () => {
    p.band(R(c, [[X - wt - 4 * u, yb - 0.065 * HH], [X + wt + 4 * u, yb - 0.065 * HH]]), mix(col, INK, 0.45), 0.11 * HH, 0);
    p.stroke(R(c, [[X - 0.16 * W + lean, yb - 0.16 * HH], [X - 0.2 * W + lean, yb - ht + 0.06 * HH]]), 2.6 * u, mix(col, WHITE, 0.3));
  });
  p.inkRing(body, ow * 0.85, thick, 0.35);
  // the curled brim
  const bw = 0.5 * W;
  const brim: P2[] = [[X - bw, yb - 0.07 * HH], [X - 0.36 * W, yb - 0.01 * HH], [X, yb + 0.025 * HH], [X + 0.36 * W, yb - 0.01 * HH], [X + bw, yb - 0.07 * HH], [X + bw - 0.05 * W, yb + 0.005 * HH], [X + 0.3 * W, yb + 0.055 * HH], [X, yb + 0.07 * HH], [X - 0.3 * W, yb + 0.055 * HH], [X - bw + 0.05 * W, yb + 0.005 * HH]];
  const bp = R(c, spline(brim, 4, true));
  p.gradFill(bp, mix(col, WHITE, 0.08), sh, light, 0.3); p.inkRing(bp, ow * 0.75, thick, 0.35);
  return yb - ht - 0.03 * HH;
};

/** a low ROUND HAT with a wide brim (EIC gunners in black, Woolwich hands in felt) */
const roundHat = (c: HeadCtx): number => {
  // the 18th-c. ROUND HAT: a flat-topped, slightly tapered felt crown, a ribbon band, a wide brim turned up and pinned
  // on one side with a black cockade (never a bowler)
  const { p, o, cx, u, light, thick, ow, HH, W } = c, prof = c.profile, col = o.hatCol ?? "#2a2830";
  const yb = c.crown + 0.24 * HH, X = cx + (prof ? -0.04 * W : 0), sh = mul(col, [0.66, 0.64, 0.72]), ht = 0.36 * HH, s = prof ? -1 : awaySide(c, 53);
  const brim = (up: boolean): P2[] => {
    const bw = 0.7 * W, pts: P2[] = [];
    for (let i = 0; i <= 16; i++) { const t = (2 * i) / 16 - 1, lift = up && t * s > 0.25 ? 0.24 * HH * ((t * s - 0.25) / 0.75) ** 1.2 : 0; pts.push([X + bw * t, yb + 0.012 * HH - 0.012 * HH * (1 - t * t) - lift]); }
    for (let i = 16; i >= 0; i--) { const t = (2 * i) / 16 - 1, lift = up && t * s > 0.25 ? 0.2 * HH * ((t * s - 0.25) / 0.75) ** 1.2 : 0; pts.push([X + 0.82 * bw * t, yb + 0.05 * HH - lift]); }
    return R(c, pts);
  };
  const crownP = R(c, spline([[X - 0.33 * W, yb], [X - 0.31 * W, yb - 0.6 * ht], [X - 0.27 * W, yb - ht], [X, yb - ht - 0.015 * HH], [X + 0.27 * W, yb - ht], [X + 0.31 * W, yb - 0.6 * ht], [X + 0.33 * W, yb]], 4, true));
  const bp = brim(false);
  p.gradFill(crownP, col, sh, light, 0.3);
  p.clip(crownP, () => { p.band(R(c, [[X - 0.5 * W, yb - 0.06 * HH], [X + 0.5 * W, yb - 0.06 * HH]]), mix(col, INK, 0.5), 0.075 * HH, 0); p.stroke(R(c, [[X - 0.16 * W, yb - 0.12 * HH], [X - 0.16 * W, yb - ht + 0.04 * HH]]), 2.2 * u, mix(col, WHITE, 0.25)); });
  p.inkRing(crownP, ow * 0.8, thick, 0.35);
  p.gradFill(bp, mix(col, WHITE, 0.08), sh, light, 0.3); p.inkRing(bp, ow * 0.7, thick, 0.35);
  if (!prof) { const ck = R(c, [[X + s * 0.24 * W, yb - 0.1 * HH]])[0]; p.ell(ck[0], ck[1], 5.5 * u, 5.5 * u, "#141218", 1 * u); p.dot(ck[0], ck[1], 1.6 * u, LACE); }
  return yb - ht - 0.02 * HH;
};

// ---------------- the coat kinds: torso (inside the bean clip) ----------------
const rocketsCoatTorso = (c: BodyCtx, k: Coat): boolean => {
  const { p, o, W, HH, u, tcx, chin, torsoBot, facing, light } = c, col = o.jacket, f = facing || 0, fx = tcx + 2 * u * f;
  const dk = mul(col, luma(col) > 0.8 ? [0.78, 0.76, 0.86] : [0.66, 0.64, 0.7]);
  const buttons = (x: number, y0: number, y1: number, n: number, colB: string, r = 1.7) => { for (const q of along([[x, y0], [x, y1]], n)) { p.dot(q[0], q[1], (r + 0.7) * u, INK); p.dot(q[0], q[1], r * u, colB); } };
  switch (k.k) {
    case "jama": {
      // the fitted white bodice: a round neck with a short slit and fine gathers toward the waist
      p.stroke(curve([fx - 0.14 * W, chin - 0.03 * HH], [fx, chin + 0.07 * HH], [fx + 0.14 * W, chin - 0.03 * HH], 12), 1.7 * u, dk);
      p.stroke([[fx, chin + 0.06 * HH], [fx, chin + 0.22 * HH]], 1.4 * u, dk);
      for (const t of [-0.75, -0.4, 0.4, 0.75]) p.stroke(curve([fx + t * 0.32 * W, chin + 0.42 * HH], [fx + t * 0.26 * W, chin + 0.62 * HH], [fx + t * 0.18 * W, torsoBot - 0.1 * HH], 8), 1.1 * u, mul(col, [0.82, 0.8, 0.9]));
      if (c.seated) {
        const sc = k.beltCol ?? "#c2475a", y = torsoBot - 0.16 * HH;
        p.band(curve([tcx - 1.4 * W, y], [tcx, y + 0.04 * HH], [tcx + 1.4 * W, y], 10), sc, 0.08 * HH, 0.9 * u);
        p.stroke(curve([tcx - 1.4 * W, y - 0.015 * HH], [tcx, y + 0.025 * HH], [tcx + 1.4 * W, y - 0.015 * HH], 10), 1.1 * u, k.tassel ?? GOLD);
      }
      return true;
    }
    case "mysore": {
      // the short scarlet jacket open at the throat on the white kurta; the front edge, three brass buttons
      const kurta = k.skirtCol ?? "#f2eee4";
      p.poly([[fx - 0.085 * W, chin - 0.06 * HH], [fx + 0.085 * W, chin - 0.06 * HH], [fx + 0.01 * W, chin + 0.17 * HH]], kurta, 0);
      p.stroke([[fx - 0.085 * W, chin - 0.06 * HH], [fx + 0.01 * W, chin + 0.17 * HH], [fx + 0.085 * W, chin - 0.06 * HH]], 2.6 * u, k.trim ?? mix(col, GOLD, 0.35));
      p.stroke([[fx + 0.01 * W, chin + 0.17 * HH], [fx - 0.01 * W, torsoBot + 0.02 * HH]], 1.5 * u, dk);
      buttons(fx + 0.035 * W, chin + 0.24 * HH, chin + 0.62 * HH, 3, BRASS_R, 1.5);
      return true;
    }
    case "regimental": {
      // the waistcoat between the lapels, the lapels in the facing colour with buttons, the cut-away fronts below
      const fc = k.facing ?? "#f2ede2", wc = k.inner ?? "#f2ede2", btn = k.lace ?? BRASS_R;
      const wcp: P2[] = [[fx - 0.075 * W, chin - 0.06 * HH], [fx + 0.075 * W, chin - 0.06 * HH], [fx + 0.21 * W, torsoBot + 0.1 * HH], [fx - 0.21 * W, torsoBot + 0.1 * HH]];
      p.gradFill(wcp, wc, shadowOf(wc), light, 0.3);
      buttons(fx, chin + 0.12 * HH, torsoBot - 0.08 * HH, 5, luma(wc) > 0.8 ? "#e8d9a8" : btn, 1.3);
      for (const s of [-1, 1]) {
        const lap: P2[] = [[fx + s * 0.06 * W, chin - 0.07 * HH], [fx + s * 0.22 * W, chin - 0.04 * HH], [fx + s * 0.2 * W, chin + 0.5 * HH], [fx + s * 0.095 * W, chin + 0.53 * HH]];
        p.gradFill(lap, fc, shadowOf(fc), light, 0.3); p.poly(lap, null, 1.2 * u);
        if (k.lace) for (const q of along([[fx + s * 0.13 * W, chin + 0.05 * HH], [fx + s * 0.13 * W, chin + 0.44 * HH]], 4)) p.stroke([[q[0] - s * 0.04 * W, q[1]], [q[0] + s * 0.05 * W, q[1]]], 2 * u, k.lace);
        buttons(fx + s * 0.175 * W, chin + 0.05 * HH, chin + 0.44 * HH, 4, btn, 1.5);
        // below the lapels the fronts slope away to the hips, showing the waistcoat
        p.stroke([[fx + s * 0.1 * W, chin + 0.53 * HH], [fx + s * 0.27 * W, torsoBot + 0.06 * HH]], 3.4 * u, mul(col, [0.6, 0.58, 0.64]));
        p.stroke([[fx + s * 0.11 * W, chin + 0.53 * HH], [fx + s * 0.28 * W, torsoBot + 0.06 * HH]], 1.2 * u, INK);
      }
      // the collar: a narrow facing band behind the neck
      p.stroke(curve([fx - 0.2 * W, chin - 0.03 * HH], [fx, chin - 0.08 * HH], [fx + 0.2 * W, chin - 0.03 * HH], 10), 0.05 * HH, fc);
      return true;
    }
    case "tail": {
      // Key's cutaway tailcoat: a high rolled collar, the buff waistcoat cut square at the waist, the pantaloons below
      const wc = k.inner ?? "#d9c08a", pants = o.pants, waist = torsoBot - 0.2 * HH;
      p.gradFill([[tcx - W, waist], [tcx + W, waist], [tcx + W, torsoBot + 20], [tcx - W, torsoBot + 20]], pants, shadowOf(pants), light, 0.3);
      for (const s of [-1, 1]) p.gradFill([[tcx + s * 0.22 * W, waist - 0.02 * HH], [tcx + s * W, waist - 0.02 * HH], [tcx + s * W, torsoBot + 20], [tcx + s * 0.3 * W, torsoBot + 20]], col, shadowOf(col), light, 0.3);
      p.stroke([[tcx - W, waist], [tcx + W, waist]], 1.2 * u, INK);
      const wcp: P2[] = [[fx - 0.1 * W, chin - 0.02 * HH], [fx + 0.1 * W, chin - 0.02 * HH], [fx + 0.2 * W, waist], [fx + 0.1 * W, waist + 0.04 * HH], [fx - 0.1 * W, waist + 0.04 * HH], [fx - 0.2 * W, waist]];
      p.gradFill(wcp, wc, shadowOf(wc), light, 0.3); p.poly(wcp, null, 1.2 * u);
      buttons(fx, chin + 0.2 * HH, waist - 0.04 * HH, 4, "#f0e2b8", 1.2);
      for (const s of [-1, 1]) {
        const lap: P2[] = [[fx + s * 0.1 * W, chin - 0.04 * HH], [fx + s * 0.26 * W, chin + 0.02 * HH], [fx + s * 0.18 * W, chin + 0.42 * HH], [fx + s * 0.1 * W, chin + 0.36 * HH]];
        p.gradFill(lap, mix(col, WHITE, 0.12), col, light, 0.3); p.poly(lap, null, 1.2 * u);
        p.stroke([[fx + s * 0.18 * W, chin + 0.42 * HH], [fx + s * 0.24 * W, waist]], 2.6 * u, mul(col, [0.6, 0.6, 0.7]));
      }
      return true;
    }
    case "great": {
      // Congreve: the dark double-breasted coat between the open fronts of the buff greatcoat, fur along the edges
      const inner = k.inner ?? "#1e1f26", fur = k.fur ?? "#b9a27e";
      const band: P2[] = [[fx - 0.14 * W, chin - 0.06 * HH], [fx + 0.14 * W, chin - 0.06 * HH], [fx + 0.2 * W, torsoBot + 0.1 * HH], [fx - 0.2 * W, torsoBot + 0.1 * HH]];
      p.gradFill(band, inner, mix(inner, INK, 0.3), light, 0.3);
      for (const s of [-1, 1]) buttons(fx + s * 0.065 * W, chin + 0.2 * HH, chin + 0.62 * HH, 3, "#d9c8a0", 1.3);
      for (const s of [-1, 1]) furEdge(c, [[fx + s * 0.15 * W, chin - 0.06 * HH], [fx + s * 0.18 * W, chin + 0.5 * HH], [fx + s * 0.21 * W, torsoBot + 0.1 * HH]], fur, 0.05 * W);
      return true;
    }
  }
  return false;
};
/** a fluffy fur facing along a polyline (the greatcoat's edges) */
const furEdge = (c: BodyCtx, pts: P2[], fur: string, w: number) => {
  const { p, u } = c, q = spline(pts, 6);
  p.band(q, fur, w, 0.8 * u, "round");
  for (let i = 1; i < q.length - 1; i += 2) { const pt = q[i]; p.arc(pt[0], pt[1], w * 0.32, w * 0.28, 180, 450, 1 * u, mul(fur, [0.72, 0.7, 0.76])); }
};

// ---------------- the coat kinds: skirts (over the bottom of the bean) ----------------
const rocketsCoatSkirt = (c: BodyCtx, k: Coat): number | null => {
  if (!(k.k === "jama" || k.k === "mysore" || k.k === "regimental" || k.k === "tail" || k.k === "great")) return null;
  const { p, o, W, HH, u, light, thick, ow, tcx, torsoBot, sole } = c;
  const col = o.jacket, big = o.build === "big" || o.build === "stout" ? 1.08 : 1;
  const top = torsoBot - 0.3 * HH, y = top + 0.02 * HH;
  const flare = (wTop: number, wHem: number, hem: number, fill: string, lines: number, sag = 0.012): P2[] => {
    const pts: P2[] = [[tcx + wTop, top], [tcx + wHem * 0.96, hem - 0.14 * HH], [tcx + wHem, hem], [tcx + 0.5 * wHem, hem + sag * 0.7 * HH], [tcx, hem + sag * HH], [tcx - 0.5 * wHem, hem + sag * 0.7 * HH], [tcx - wHem, hem], [tcx - wHem * 0.96, hem - 0.14 * HH], [tcx - wTop, top]];
    const sp = spline(pts, 4, true);
    p.gradFill(sp, fill, shadowOf(fill), light, 0.22);
    p.clip(sp, () => { const dk = foldOf(fill); for (let i = 0; i < lines; i++) { const t = (i + 0.5) / lines - 0.5; p.stroke(curve([tcx + t * 1.3 * wTop, top + 0.06 * HH], [tcx + t * 1.6 * wHem, (top + hem) / 2], [tcx + t * 1.9 * wHem, hem], 8), 1.2 * u, dk); } });
    p.inkRing(sp, ow * 0.9, thick, 0.4);
    return sp;
  };
  switch (k.k) {
    case "jama": {
      // the full ankle-length skirt (a white triangle), the rose-crimson patka with long gold-tasselled ends
      const hem = c.kneel ? sole - 0.02 * HH : sole - (k.hem ?? 0.06) * HH;
      flare(0.36 * W * big, 0.72 * W * big, hem, col, 9, 0.02);
      patka(c, k, y, 0.36 * W * big);
      return y;
    }
    case "mysore": {
      // the white kurta to the knee under the scarlet jacket's short skirt, a V at its front, the striped sash
      const kurta = k.skirtCol ?? "#f2eee4", hemK = c.kneel ? sole - 0.02 * HH : sole - (k.hem ?? 0.62) * HH;
      flare(0.36 * W * big, 0.47 * W * big, hemK, kurta, 7);
      const hemJ = Math.min(hemK - 0.12 * HH, torsoBot + 0.17 * HH);
      const sp = flare(0.37 * W * big, 0.43 * W * big, hemJ, col, 4, 0.006);
      p.clip(sp, () => { p.poly([[tcx - 0.07 * W, hemJ + 0.03 * HH], [tcx + 0.07 * W, hemJ + 0.03 * HH], [tcx + 0.005 * W, hemJ - 0.1 * HH]], kurta, 1.3 * u); });
      coatBelt(c, k, y, 0.37 * W * big);
      return y;
    }
    case "regimental": {
      // the waistcoat's skirt in the middle, the long coat skirts at the sides with their turnbacks, the sash
      const hem = c.kneel ? sole - 0.02 * HH : sole - (k.hem ?? 0.74) * HH, wTop = 0.37 * W * big, wHem = 0.5 * W * big;
      const wc = k.inner ?? "#f2ede2", tb = k.turnback ?? k.facing ?? "#f2ede2";
      const wcp = spline([[tcx - 0.19 * W, top - 0.02 * HH], [tcx + 0.19 * W, top - 0.02 * HH], [tcx + 0.21 * W, top + 0.2 * HH], [tcx + 0.15 * W, top + 0.27 * HH], [tcx, top + 0.25 * HH], [tcx - 0.15 * W, top + 0.27 * HH], [tcx - 0.21 * W, top + 0.2 * HH]], 3, true);
      p.gradFill(wcp, wc, shadowOf(wc), light, 0.3); p.inkRing(wcp, ow * 0.6, thick, 0.3);
      for (const s of [-1, 1]) {
        const pan = spline([[tcx + s * wTop, top - 0.02 * HH], [tcx + s * 0.14 * W, top - 0.02 * HH], [tcx + s * 0.21 * W, top + 0.3 * HH], [tcx + s * 0.27 * W, hem], [tcx + s * wHem, hem], [tcx + s * wHem * 0.97, hem - 0.18 * HH]], 3, true);
        p.gradFill(pan, col, shadowOf(col), light, 0.22);
        p.clip(pan, () => {
          p.poly([[tcx + s * 0.2 * W, top + 0.24 * HH], [tcx + s * 0.27 * W, hem + 4 * u], [tcx + s * 0.44 * W, hem + 4 * u]], tb, 1.2 * u);
          p.stroke([[tcx + s * (wTop - 0.05 * W), top + 0.04 * HH], [tcx + s * (wHem - 0.08 * W), hem - 0.06 * HH]], 1.2 * u, foldOf(col));
        });
        p.inkRing(pan, ow * 0.85, thick, 0.4);
      }
      if (k.belt) coatBelt(c, k, y, wTop);
      return y;
    }
    case "tail": {
      // the tails hang behind the legs: only their edges show at the sides
      const hem = sole - (k.hem ?? 0.72) * HH;
      for (const s of [-1, 1]) {
        const pan = spline([[tcx + s * 0.26 * W, top - 0.06 * HH], [tcx + s * 0.38 * W, top - 0.06 * HH], [tcx + s * 0.42 * W, hem - 0.06 * HH], [tcx + s * 0.36 * W, hem], [tcx + s * 0.3 * W, hem - 0.02 * HH], [tcx + s * 0.27 * W, top + 0.2 * HH]], 3, true);
        p.gradFill(pan, col, shadowOf(col), light, 0.22); p.inkRing(pan, ow * 0.8, thick, 0.4);
      }
      return y;
    }
    case "great": {
      // the greatcoat skirts to mid-calf, open at the front on the dark breeches and boots; fur on the front edges
      const hem = c.kneel ? sole - 0.02 * HH : sole - (k.hem ?? 0.42) * HH, wTop = 0.38 * W * big, wHem = 0.58 * W * big, fur = k.fur ?? "#b9a27e";
      for (const s of [-1, 1]) {
        const pan = spline([[tcx + s * wTop, top - 0.04 * HH], [tcx + s * 0.13 * W, top - 0.04 * HH], [tcx + s * 0.17 * W, hem], [tcx + s * wHem, hem + 0.01 * HH], [tcx + s * wHem * 0.97, hem - 0.2 * HH]], 3, true);
        p.gradFill(pan, col, shadowOf(col), light, 0.22);
        p.clip(pan, () => { for (const t of [0.4, 0.7]) p.stroke([[tcx + s * (0.15 + t * 0.2) * W, top + 0.1 * HH], [tcx + s * (0.17 + t * 0.36) * W, hem]], 1.2 * u, foldOf(col)); });
        p.inkRing(pan, ow * 0.85, thick, 0.4);
        furEdge(c, [[tcx + s * 0.14 * W, top - 0.04 * HH], [tcx + s * 0.155 * W, (top + hem) / 2], [tcx + s * 0.175 * W, hem]], fur, 0.055 * W);
      }
      return y;
    }
  }
  return y;
};
/** Hyder's rose-crimson patka: the band round the waist and two long ends hanging in front, gold stripes, tassels */
const patka = (c: BodyCtx, k: Coat, y: number, w: number) => {
  const { p, u, HH, W, tcx, light, thick, ow, facing } = c, col = k.beltCol ?? "#c2475a", gold = k.tassel ?? "#e0b341";
  const L = curve([tcx - 1.08 * w, y - 0.012 * HH], [tcx, y + 0.03 * HH], [tcx + 1.08 * w, y - 0.012 * HH], 14);
  p.band(L, col, 0.085 * HH, 0.9 * u);
  p.stroke(L.map(([x, yy]) => [x, yy - 0.02 * HH] as P2), 1.2 * u, gold);
  const sd = facing ? -Math.sign(facing) : -1, kx = tcx + sd * 0.16 * W;
  for (const [dx, len] of [[-0.02, 0.66], [0.05, 0.56]] as [number, number][]) {
    const x0 = kx + dx * W, e: P2[] = [[x0 - 0.045 * W, y + 0.01 * HH], [x0 + 0.045 * W, y + 0.01 * HH], [x0 + sd * 0.02 * W + 0.05 * W, y + len * HH], [x0 + sd * 0.02 * W - 0.05 * W, y + len * HH + 0.01 * HH]];
    p.gradFill(e, col, mul(col, SH_CLOTH), light, 0.3);
    p.clip(e, () => { for (const t of [0.8, 0.88]) p.stroke([[x0 - 0.08 * W, y + t * len * HH], [x0 + 0.1 * W, y + t * len * HH]], 1.6 * u, gold); });
    p.inkLine(e, ow * 0.5, thick);
    for (let i = 0; i < 5; i++) { const x = x0 + sd * 0.02 * W - 0.045 * W + (0.09 * W * (i + 0.5)) / 5; p.stroke([[x, y + len * HH + 0.005 * HH], [x, y + len * HH + 0.04 * HH]], 1.4 * u, gold); }
  }
  p.ell(kx, y + 0.012 * HH, 6 * u, 5 * u, col, 1.1 * u);
};

// ---------------- plain jackets / modern tops (inside the bean clip) ----------------
const rocketsTorso = (c: BodyCtx, R0: RDress): boolean => {
  const { p, o, W, HH, u, tcx, chin, torsoBot, facing, light } = c, f = facing || 0, fx = tcx + 2 * u * f, col = o.jacket;
  if (R0.tee) {
    // a crew-neck tee or a hoodie: ribbed collar, hem band; the hoodie's pouch pocket and drawstrings
    const rib = mix(col, luma(col) > 0.6 ? INK : WHITE, 0.18);
    p.stroke(curve([fx - 0.14 * W, chin - 0.02 * HH], [fx, chin + 0.07 * HH], [fx + 0.14 * W, chin - 0.02 * HH], 12), 3 * u, rib);
    p.stroke([[tcx - W, torsoBot - 0.05 * HH], [tcx + W, torsoBot - 0.05 * HH]], 2 * u, rib);
    if (R0.tee === "hood") {
      p.poly(rrect(fx - 0.2 * W, chin + 0.5 * HH, fx + 0.2 * W, chin + 0.78 * HH, 4 * u), mix(col, INK, 0.08), 1.2 * u);
      for (const s of [-1, 1]) p.stroke([[fx + s * 0.05 * W, chin + 0.04 * HH], [fx + s * 0.06 * W, chin + 0.3 * HH]], 1.4 * u, "#f4f4f0");
    }
    return true;
  }
  if (o.top !== "jacket" && o.top !== undefined) { rocketsOverlays(c, R0); return false; }
  // a plain military jacket: the waistcoat strip, the lapels (facing colour) with buttons
  if (R0.waistcoat) {
    const wcp: P2[] = [[fx - 0.07 * W, chin - 0.06 * HH], [fx + 0.07 * W, chin - 0.06 * HH], [fx + 0.13 * W, torsoBot + 0.1 * HH], [fx - 0.13 * W, torsoBot + 0.1 * HH]];
    p.gradFill(wcp, R0.waistcoat, shadowOf(R0.waistcoat), light, 0.3);
  }
  if (R0.lapels) for (const s of [-1, 1]) {
    const lap: P2[] = [[fx + s * 0.06 * W, chin - 0.07 * HH], [fx + s * 0.2 * W, chin - 0.04 * HH], [fx + s * 0.17 * W, chin + 0.56 * HH], [fx + s * 0.08 * W, chin + 0.58 * HH]];
    p.gradFill(lap, R0.lapels, shadowOf(R0.lapels), light, 0.3); p.poly(lap, null, 1.2 * u);
    for (const q of along([[fx + s * 0.15 * W, chin + 0.06 * HH], [fx + s * 0.14 * W, chin + 0.48 * HH]], 4)) { p.dot(q[0], q[1], 2.1 * u, INK); p.dot(q[0], q[1], 1.4 * u, R0.buttons ?? BRASS_R); }
  }
  rocketsOverlays(c, R0);
  return true;
};
/** straps and plates over a torso (inside the bean clip): the officer's shoulder sash, crossbelts, the rocket man's
 *  shoulder belt, the gilt gorget, a waist sash */
const rocketsOverlays = (c: BodyCtx, R0: RDress) => {
  const { p, W, HH, u, tcx, chin, torsoBot, T, facing } = c, f = facing || 0;
  if (R0.waistSash) {
    const y = torsoBot - 0.13 * HH, col = R0.waistSash.col;
    p.band(curve([tcx - 1.3 * T.a, y], [tcx, y + 0.035 * HH], [tcx + 1.3 * T.a, y], 10), col, 0.1 * HH, 0.9 * u);
    if (R0.waistSash.stripe) for (const dy of [-0.025, 0.025]) p.stroke(curve([tcx - 1.3 * T.a, y + dy * HH], [tcx, y + (dy + 0.035) * HH], [tcx + 1.3 * T.a, y + dy * HH], 10), 1.6 * u, R0.waistSash.stripe);
    else p.stroke(curve([tcx - 1.3 * T.a, y - 0.02 * HH], [tcx, y + 0.015 * HH], [tcx + 1.3 * T.a, y - 0.02 * HH], 10), 1 * u, mul(col, [0.7, 0.68, 0.74]));
  }
  if (R0.crossbelts) {
    for (const s of [-1, 1]) p.band([[tcx - s * 0.82 * T.a, chin - 0.06 * HH], [tcx + s * 0.86 * T.a, torsoBot - 0.06 * HH]], R0.crossbelts, 0.07 * W, 0.8 * u);
    const xc = tcx + 0.02 * T.a, yc = chin + 0.36 * HH;
    p.poly(rrect(xc - 4.6 * u, yc - 3.6 * u, xc + 4.6 * u, yc + 3.6 * u, 1.2 * u), BRASS_R, 1 * u);
  }
  if (R0.shoulderSash) {
    const a: P2 = [tcx + 0.72 * T.a, chin - 0.1 * HH], b: P2 = [tcx - 0.98 * T.a, torsoBot - 0.1 * HH];
    p.band([a, lerp2(a, b, 0.5), b], R0.shoulderSash, 0.12 * W, 0.8 * u, "round");
    for (const t of [0.3, 0.55, 0.8]) { const q = lerp2(a, b, t); p.stroke([[q[0] - 5 * u, q[1] - 6 * u], [q[0] + 6 * u, q[1] + 2 * u]], 1.1 * u, mul(R0.shoulderSash, [0.7, 0.66, 0.72])); }
  }
  if (R0.shoulderBelt) {
    const a: P2 = [tcx - 0.8 * T.a, chin - 0.06 * HH], b: P2 = [tcx + 0.92 * T.a, torsoBot - 0.04 * HH];
    p.band([a, b], R0.shoulderBelt, 0.075 * W, 0.8 * u);
    const q = lerp2(a, b, 0.42);
    p.poly(rrect(q[0] - 4 * u, q[1] - 3.4 * u, q[0] + 4 * u, q[1] + 3.4 * u, 1 * u), BRASS_R, 1 * u);
  }
  if (R0.cravat) {
    // the high white cravat (Congreve, Key): a soft neckcloth puffing out at the throat
    const cx2 = tcx + 2 * u * f, cy = chin - 0.02 * HH, col = R0.cravat;
    const nc = spline([[cx2 - 0.13 * W, cy - 0.06 * HH], [cx2 + 0.13 * W, cy - 0.06 * HH], [cx2 + 0.12 * W, cy + 0.1 * HH], [cx2 + 0.06 * W, cy + 0.24 * HH], [cx2, cy + 0.27 * HH], [cx2 - 0.07 * W, cy + 0.23 * HH], [cx2 - 0.12 * W, cy + 0.1 * HH]], 4, true);
    p.gradFill(nc, col, mul(col, [0.84, 0.82, 0.9]), c.light, 0.3); p.poly(nc, null, 1.1 * u);
    for (const t of [-0.4, 0.1, 0.5]) p.stroke(curve([cx2 + t * 0.1 * W, cy + 0.02 * HH], [cx2 + t * 0.05 * W, cy + 0.1 * HH], [cx2 + t * 0.07 * W, cy + 0.16 * HH], 6), 1 * u, mul(col, [0.76, 0.74, 0.84]));
  }
  if (R0.gorget) {
    const gx = tcx + 2 * u * f, gy = chin + 0.035 * HH;
    const plate = [...ellPts(gx, gy, 0.1 * W, 0.075 * HH, 0, 180), [gx - 0.1 * W, gy - 0.004 * HH] as P2];
    p.gradFill(plate, "#e0b341", mul("#e0b341", SH_GOLD), c.light, 0.3); p.poly(plate, null, 1.1 * u);
    p.ell(gx, gy + 0.035 * HH, 0.03 * W, 0.022 * HH, null, 0.9 * u);
    p.arc(gx, gy + 0.01 * HH, 0.075 * W, 0.05 * HH, 25, 155, 0.9 * u, "#fff3c0");
  }
};

// ---------------- over the body, before the front arms ----------------
const rocketsOver = (c: BodyCtx, R0: RDress) => {
  const { p, W, HH, u, light, thick, ow, tcx, chin, torsoBot, T, facing } = c, f = facing || 0;
  if (R0.cloak) {
    // Key's rain cape: a short shoulder cape over the coat, a turned collar
    const col = R0.cloak, pts = spline([[tcx - 0.16 * W, chin - 0.08 * HH], [tcx - T.a - 10 * u, chin + 0.06 * HH], [tcx - T.a - 16 * u, chin + 0.38 * HH], [tcx - 0.42 * W, chin + 0.48 * HH], [tcx, chin + 0.46 * HH], [tcx + 0.42 * W, chin + 0.48 * HH], [tcx + T.a + 16 * u, chin + 0.38 * HH], [tcx + T.a + 10 * u, chin + 0.06 * HH], [tcx + 0.16 * W, chin - 0.08 * HH]], 5, true);
    p.gradFill(pts, col, mul(col, SH_CLOTH), light, 0.25);
    p.clip(pts, () => { for (const s of [-1, 1]) for (const t of [0.35, 0.7]) p.stroke([[tcx + s * t * 0.4 * W, chin + 0.02 * HH], [tcx + s * (t * 0.5 + 0.06) * W, chin + 0.46 * HH]], 1.2 * u, mul(col, [0.7, 0.7, 0.78])); p.stroke([[tcx, chin + 0.06 * HH], [tcx, chin + 0.46 * HH]], 1.2 * u, mul(col, [0.66, 0.66, 0.74])); });
    p.inkRing(pts, ow * 0.8, thick, 0.4);
  }
  if (R0.epaulette) for (const s of R0.epaulette === "two" ? [-1, 1] : [-(f || 1)]) {
    // a gold fringed epaulette on the shoulder
    const ex = tcx + s * 0.8 * T.a, ey = chin + 0.08 * HH;
    for (let i = 0; i < 7; i++) { const x = ex + s * (-0.06 + i * 0.022) * W; p.stroke([[x, ey + 0.02 * HH], [x + s * 0.004 * W, ey + 0.13 * HH]], 2.2 * u, INK); p.stroke([[x, ey + 0.02 * HH], [x + s * 0.004 * W, ey + 0.125 * HH]], 1.3 * u, "#f2c14e"); }
    p.ell(ex + s * 0.01 * W, ey, 0.1 * W, 0.04 * HH, "#e8b84a", 1.1 * u, 0, 360, -s * 12);
  }
  if (R0.kilt) {
    // the white goat-hair sporran on its chain, three black tassels, a silver cantle
    const sx = tcx + 2 * u * f, sy = torsoBot - 0.05 * HH, w = 0.11 * W, h = 0.3 * HH, col = R0.kilt.sporran;
    p.stroke(curve([sx - 0.3 * W, sy - 0.05 * HH], [sx, sy - 0.01 * HH], [sx + 0.3 * W, sy - 0.05 * HH], 8), 1.2 * u, "#9aa0aa");
    const body = spline([[sx - w * 0.9, sy], [sx + w * 0.9, sy], [sx + w * 1.1, sy + 0.55 * h], [sx + w * 0.8, sy + h], [sx, sy + h * 1.04], [sx - w * 0.8, sy + h], [sx - w * 1.1, sy + 0.55 * h]], 4, true);
    p.gradFill(body, col, mul(col, [0.84, 0.82, 0.9]), light, 0.3);
    p.clip(body, () => { for (let i = 0; i < 9; i++) { const x = sx - w + (2 * w * (i + 0.5)) / 9; p.stroke([[x, sy + 0.12 * h], [x + (i % 2 ? 1 : -1) * u, sy + h]], 1 * u, mul(col, [0.8, 0.78, 0.86])); } });
    p.inkRing(body, ow * 0.6, thick, 0.35);
    p.poly(rrect(sx - w, sy - 0.07 * h, sx + w, sy + 0.1 * h, 2 * u), "#cfd5de", 1.1 * u);
    for (const dx of [-0.5, 0, 0.5]) { const x = sx + dx * w; p.stroke([[x, sy + 0.25 * h], [x, sy + 0.78 * h]], 3.4 * u, "#1b1a1e"); p.dot(x, sy + 0.25 * h, 2.4 * u, "#cfd5de"); }
  }
  if (R0.shoulderBelt) {
    // the dagger in its sheath at the left hip, where the shoulder belt ends
    const dx = tcx + 0.95 * T.a, dy = torsoBot - 0.06 * HH, ang = rad(18);
    const sheath = rotPts([[dx - 3.4 * u, dy], [dx + 3.4 * u, dy], [dx + 2.6 * u, dy + 0.3 * HH], [dx, dy + 0.34 * HH], [dx - 2.6 * u, dy + 0.3 * HH]], ang, dx, dy);
    p.gradFill(sheath, "#6b4a33", "#3e2a1e", light, 0.3); p.inkRing(sheath, ow * 0.45, thick, 0.3);
    p.band(rotPts([[dx - 6 * u, dy - 1 * u], [dx + 6 * u, dy - 1 * u]], ang, dx, dy), BRASS_R, 2.6 * u, 0.7 * u);
    p.band(rotPts([[dx, dy - 2 * u], [dx, dy - 0.1 * HH]], ang, dx, dy), "#5a3b2a", 3.2 * u, 0.7 * u, "round");
  }
  if (R0.tee === "hood") {
    // the hood bunched behind the neck
    const hb = spline([[tcx - 0.3 * W, chin + 0.02 * HH], [tcx - 0.36 * W, chin - 0.12 * HH], [tcx, chin - 0.06 * HH], [tcx + 0.36 * W, chin - 0.12 * HH], [tcx + 0.3 * W, chin + 0.02 * HH], [tcx, chin + 0.06 * HH]], 4, true);
    p.gradFill(hb, c.o.jacket, mul(c.o.jacket, SH_CLOTH), light, 0.3); p.inkRing(hb, ow * 0.6, thick, 0.35);
  }
};

// ---------------- arms: cuffs, rolled sleeves ----------------
const rocketsArm = (p: Pen, o: Outfit, arm: [P2, P2, P2], u: number) => {
  const [S, E, Hd] = arm, R0 = xr(o), cuff = R0?.cuffs ?? xo(o).coat?.facing;
  if (R0?.rolled) {
    // shirtsleeves rolled to the elbow: the bare forearm, a rolled cuff at the elbow
    p.stroke(curve(E, lerp2(E, Hd, 0.5), Hd, 6), 5.2 * u, mix(o.skin ?? "#ffe2c2", INK, 0.42));
    const q = lerp2(E, Hd, 0.06), dx = Hd[0] - E[0], dy = Hd[1] - E[1], l = Math.hypot(dx, dy) || 1, nx = -dy / l, ny = dx / l;
    p.band([[q[0] - nx * 4.6 * u, q[1] - ny * 4.6 * u], [q[0] + nx * 4.6 * u, q[1] + ny * 4.6 * u]], o.jacket, 4.4 * u, 0.8 * u, "round");
  } else if (cuff) {
    // a facing-colour cuff at the wrist
    const a = lerp2(E, Hd, 0.7), b = lerp2(E, Hd, 0.9);
    p.band([a, b], cuff, 7.6 * u, 0.9 * u, "butt");
  }
  void S;
};

// ---------------- legs (front view, standing / walking) ----------------
/** points of a leg's drawn curve (toon.ts: curve(hip, knee, foot)) between heights y0 and y1, offset by widths w0 -> w1
 *  on both sides: a garment tube that follows the leg */
const legTube = (L: Leg, y0: number, y1: number, w0: number, w1: number): P2[] => {
  const path = curve(L.hip, L.knee, L.foot, 40), keep: P2[] = [];
  const at = (y: number): P2 => {
    for (let i = 0; i < path.length - 1; i++) { const a = path[i], b = path[i + 1]; if ((a[1] - y) * (b[1] - y) <= 0 && a[1] !== b[1]) return lerp2(a, b, (y - a[1]) / (b[1] - a[1])); }
    return y < path[0][1] ? path[0] : path[path.length - 1];
  };
  keep.push(at(y0));
  for (const q of path) if (q[1] > y0 && q[1] < y1) keep.push(q);
  keep.push(at(y1));
  const Lf: P2[] = [], Rt: P2[] = [];
  keep.forEach((q, i) => {
    const a = keep[Math.max(0, i - 1)], b = keep[Math.min(keep.length - 1, i + 1)], dx = b[0] - a[0], dy = b[1] - a[1], l = Math.hypot(dx, dy) || 1;
    const t = i / Math.max(1, keep.length - 1), w = (w0 + (w1 - w0) * t) / 2, nx = (-dy / l) * w, ny = (dx / l) * w;
    Lf.push([q[0] + nx, q[1] + ny]); Rt.push([q[0] - nx, q[1] - ny]);
  });
  return [...Lf, ...Rt.reverse()];
};
const rocketsLower = (c: BodyCtx, R0: RDress): boolean => {
  const { p, o, W, HH, u, light, thick, ow, tcx, torsoBot, hipY, legs } = c, Lg = R0.legs!;
  const col = Lg.col, sh = shadowOf(col), th = thick;
  const tube = (L: Leg, y0: number, y1: number, w0: number, w1: number, fill: string, shade2 = luma(fill) > 0.8 ? mul(fill, [0.9, 0.88, 0.95]) : shadowOf(fill)) => {
    const t = legTube(L, y0, y1, w0, w1);
    p.gradFill(t, fill, shade2, light, 0.3); p.inkRing(t, ow * 0.55, th, 0.3);
    return t;
  };
  const kneeY = (L: Leg) => L.knee[1], footY = (L: Leg) => L.foot[1];
  const foot = (L: Leg, fc = o.boots) => {
    const side = Math.sign(L.foot[0] - 300) || 1, f0: P2 = [L.foot[0] - side * 3 * u, L.foot[1]], f1: P2 = [L.foot[0] + side * 13 * u, L.foot[1] + 0.5 * u];
    if (fc !== INK) p.stroke([f0, f1], 10.5 * u, INK);
    p.stroke([f0, f1], 7.5 * u, fc);
  };
  const below = (L: Leg, yTop: number) => {
    const B = Lg.below;
    if (!B) return;
    const yF = footY(L) - 1.5 * u;
    if (B.k === "gaiters") {
      tube(L, yTop, yF, 10.5 * u, 10 * u, B.col, mix(B.col, INK, 0.3));
      const side = Math.sign(L.foot[0] - 300) || 1;
      for (const q of along([[0, yTop + 0.04 * HH], [0, yF - 0.04 * HH]], 4)) { const x = legX(L, q[1]) + side * 3.2 * u; p.dot(x, q[1], 1.3 * u, "#8a8478"); }
      foot(L, B.col);
    } else if (B.k === "boots" || B.k === "shortBoots") {
      const y0 = B.k === "boots" ? yTop : footY(L) - 0.16 * HH;
      tube(L, y0, yF, 12 * u, 10.4 * u, B.col, mix(B.col, INK, 0.25));
      const side = Math.sign(L.foot[0] - 300) || 1;
      p.stroke([[legX(L, y0 + 0.04 * HH) - side * 2.2 * u, y0 + 0.04 * HH], [legX(L, yF - 0.06 * HH) - side * 2 * u, yF - 0.06 * HH]], 1.7 * u, mix(B.col, WHITE, 0.35));
      if (B.col2) tube(L, y0 - 0.005 * HH, y0 + 0.04 * HH, 13 * u, 12.6 * u, B.col2);
      foot(L, B.col);
    } else if (B.k === "hose") {
      // Highland diced hose: red and white diamonds, red garter flashes, black shoes
      const t = legTube(L, yTop, yF, 10.4 * u, 9.6 * u), c1 = B.col, c2 = B.col2 ?? "#f4f0e6";
      p.gradFill(t, c2, mul(c2, [0.84, 0.82, 0.9]), light, 0.3);
      p.clip(t, () => {
        const x0 = legX(L, (yTop + yF) / 2);
        for (let r = 0; r < 8; r++) for (let i = -1; i <= 1; i++) {
          if ((r + i) % 2) continue;
          const cx2 = x0 + i * 6 * u, cy2 = yTop + (r + 0.5) * ((yF - yTop) / 8);
          p.poly([[cx2, cy2 - 4.5 * u], [cx2 + 4 * u, cy2], [cx2, cy2 + 4.5 * u], [cx2 - 4 * u, cy2]], c1, 0);
        }
      });
      p.inkRing(t, ow * 0.55, th, 0.3);
      const side = Math.sign(L.foot[0] - 300) || 1, gx = legX(L, yTop + 0.02 * HH);
      p.poly([[gx + side * 3 * u, yTop + 0.01 * HH], [gx + side * 8 * u, yTop + 0.01 * HH], [gx + side * 7 * u, yTop + 0.08 * HH], [gx + side * 4 * u, yTop + 0.07 * HH]], c1, 0.9 * u);
      foot(L, o.boots);
      p.dot(L.foot[0] + side * 4 * u, L.foot[1] - 1.5 * u, 1.8 * u, "#cfd5de");
    } else if (B.k === "stockings") {
      tube(L, yTop, yF, 8.6 * u, 8 * u, B.col);
      foot(L, o.boots);
    }
  };
  switch (Lg.k) {
    case "trousers": {
      for (const L of legs) {
        const y1 = kneeY(L) + 0.55 * (footY(L) - kneeY(L));
        tube(L, hipY - 0.04 * HH, y1, 15 * u, 11 * u, col);
        const q0: P2 = [legX(L, y1) - 6.5 * u, y1 - 1 * u], q1: P2 = [legX(L, y1) + 6.5 * u, y1 - 1 * u];
        p.stroke([q0, q1], 1.3 * u, mul(col, [0.72, 0.7, 0.8]));
      }
      return true;
    }
    case "breeches": {
      for (const L of legs) {
        const y1 = kneeY(L) + 0.14 * (footY(L) - kneeY(L));
        tube(L, hipY - 0.04 * HH, y1, 15 * u, 11.5 * u, col);
        below(L, y1 - 0.01 * HH);
      }
      return true;
    }
    case "pantaloons": case "jeans": {
      for (const L of legs) {
        const y1 = footY(L) - (Lg.k === "jeans" ? 0.02 : 0.03) * HH;
        const t = tube(L, hipY - 0.04 * HH, y1, 13.5 * u, 10.5 * u, col);
        if (Lg.k === "jeans") p.clip(t, () => { const x = legX(L, (hipY + y1) / 2); p.stroke([[x + 2 * u, hipY], [legX(L, y1) + 2 * u, y1]], 0.9 * u, mix(col, WHITE, 0.35)); });
        below(L, y1);
      }
      return true;
    }
    case "drawers": case "kilt": {
      const kilt = Lg.k === "kilt", K = R0.kilt;
      const [L0, L1] = legs[0].hip[0] < legs[1].hip[0] ? [legs[0], legs[1]] : [legs[1], legs[0]];
      const hemOf = (L: Leg) => (kilt ? kneeY(L) - 0.03 * HH : L.hip[1] + 0.4 * (kneeY(L) - L.hip[1]));
      const y0 = torsoBot - 0.25 * HH, hl = hemOf(L0), hr = hemOf(L1);
      const wo = kilt ? 0.15 : 0.065, wi = kilt ? -0.02 : 0.05;
      const pts: P2[] = kilt
        ? [[tcx - 0.36 * W, y0], [tcx + 0.36 * W, y0], [tcx + 0.44 * W, hipY + 0.06 * HH], [legX(L1, hr) + 0.16 * W, hr], [tcx, Math.max(hl, hr) + 0.01 * HH], [legX(L0, hl) - 0.16 * W, hl], [tcx - 0.44 * W, hipY + 0.06 * HH]]
        : [[tcx - 0.34 * W, y0], [tcx + 0.34 * W, y0], [tcx + 0.36 * W, hipY + 0.04 * HH], [legX(L1, hr) + wo * W, hr], [legX(L1, hr) - wi * W, hr - 0.01 * HH], [tcx, L0.hip[1] + 0.2 * (kneeY(L0) - L0.hip[1])], [legX(L0, hl) + wi * W, hl - 0.01 * HH], [legX(L0, hl) - wo * W, hl], [tcx - 0.36 * W, hipY + 0.04 * HH]];
      const sp = spline(pts, 4, true);
      p.gradFill(sp, col, sh, light, 0.25);
      p.clip(sp, () => {
        if (kilt && K) {
          // the Government sett, simplified: dark green ground, navy squares, black lines, pleats at the sides
          const step = 0.16 * W;
          for (let x = tcx - W; x < tcx + W; x += step) p.band([[x, y0 - 10], [x, Math.max(hl, hr) + 10]], K.check, 0.06 * W, 0);
          for (let yy = y0 + 0.02 * HH; yy < Math.max(hl, hr); yy += step) p.band([[tcx - W, yy], [tcx + W, yy]], K.check, 0.06 * W, 0);
          for (let x = tcx - W + step / 2; x < tcx + W; x += step) p.stroke([[x, y0], [x, Math.max(hl, hr) + 10]], 1 * u, K.line);
          for (let yy = y0 + 0.02 * HH + step / 2; yy < Math.max(hl, hr); yy += step) p.stroke([[tcx - W, yy], [tcx + W, yy]], 1 * u, K.line);
          for (const s of [-1, 1]) for (let i = 0; i < 3; i++) p.stroke([[tcx + s * (0.28 + i * 0.06) * W, y0 + 0.04 * HH], [tcx + s * (0.33 + i * 0.07) * W, Math.max(hl, hr)]], 1.2 * u, mix(col, INK, 0.45));
          // the apron's fringed edge
          p.stroke([[tcx + 0.16 * W, y0 + 0.02 * HH], [tcx + 0.19 * W, Math.max(hl, hr)]], 1.6 * u, mix(col, INK, 0.5));
        } else {
          const dk = mul(col, [0.78, 0.76, 0.86]);
          p.stroke(curve([tcx, y0 + 0.04 * HH], [tcx + 2 * u, hipY + 0.06 * HH], [tcx, L0.hip[1] + 0.2 * (kneeY(L0) - L0.hip[1])], 8), 1.3 * u, dk);
          // the black zig-zag hem of the Polier sepoys' drawers
          if (Lg.hem) for (const [L, h] of [[L0, hl], [L1, hr]] as [Leg, number][]) {
            const x0 = legX(L, h) - (wo + 0.02) * W, x1 = legX(L, h) + (wo + 0.02) * W, zz: P2[] = [];
            for (let i = 0; i <= 8; i++) zz.push([x0 + ((x1 - x0) * i) / 8, h - 0.035 * HH + (i % 2 ? -0.018 : 0.012) * HH]);
            p.stroke(zz, 1.8 * u, Lg.hem);
          }
        }
      });
      p.inkRing(sp, ow * 0.85, th, 0.4);
      if (kilt) for (const L of legs) below(L, kneeY(L) + 0.1 * (footY(L) - kneeY(L)));
      return true;
    }
  }
  return false;
};

// =====================================================================================================================
// THE BIRBAL WARDROBE (Fatehpur Sikri c. 1580 and today; shorts/queen/research/VISUAL_REFS.md §4). Costume extensions
// in Outfit.tx.b (BDress). The coats of this film sit on a PLAIN torso (Outfit.top = "jacket": toon.ts then draws only
// the bean and the leg strokes), so this file owns the whole coat in BOTH views: front-on through torsoDetails /
// skirtFront / lowerFront / wornOver, in profile through sideDressB (rcast.ts registers it with toon.ts
// registerSideDress). Headgear by Outfit.hat name: "akTurban" (BDress.turban, + pin, plume, cowl) and "hardhat".
// THE FACES ARE NEVER TOUCHED: only headgear, moustache shape, marks, clothes and props plug in. No writing, no emblems,
// nobody marked by religion (Birbal's one small red dot is the user's decision; never a U or three lines).
// =====================================================================================================================
export type BTurban = {
  /** the winding: flat = the small flat court turban of Akbar's time, worn low; slant = folds climbing to one side;
   *  peak = taller, narrowing to a soft point; roll = a thick roll round a small felt cap; loose = a loose wrap of
   *  plain cloth; tight = the runner's small tight turban */
  k: "flat" | "slant" | "peak" | "roll" | "loose" | "tight";
  col: string;
  /** a second cloth: the diagonal band of a court turban, the cap inside a roll */
  col2?: string;
  /** thin stripes along the wraps (the emperor's gold), a thin edge line at the brow (Birbal's gold edge) */
  stripe?: string; edge?: string;
  /** a jewelled pin at the front: the gem colour */
  pin?: string;
  /** a short loose end hanging behind */
  tail?: boolean;
  /** size multiplier (default 1) */
  s?: number;
  /** CAST-2: small cards (audience, townsfolk): fewer, thicker, darker wraps, a heavier rim and a clear crossed front,
   *  so the turban reads as a turban at 40 px */
  bold?: boolean;
};
/** THE EMPEROR'S PLUME (his mood, VISUAL_PLAN §1). len = length in head heights (default 0.64: at rest about 44 % of the
 *  head height stands clear above the turban; the plan's minimum is 35 %; much longer and the tip leaves the 600 x 1000
 *  card when it stands bolt upright); lift 0 (limp, leaning back) .. 0.5 (rest: a soft backward curve) .. 1 (bolt
 *  upright and stretched: anger; up to 1.2); bend 0..1 curls the upper three-quarters over into a question-mark hook
 *  (puzzled); sway (degrees) leans the feather, the tip most (a laugh shakes it: about +-14 deg at 6-7 Hz). rcast.ts
 *  plumed() makes the Char variants. */
export type BPlume = { col?: string; tip?: string; len?: number; lift?: number; bend?: number; sway?: number };
export type BSash = { col: string;
  /** colour of the ends' tips / tassels (the emperor's gold) */
  ends?: string;
  /** front = knotted in front, two long ends hanging (court); side = knotted at the hip, short ends */
  knot?: "front" | "side" };
export type BCoat = {
  /** hem above the soles in head heights: 0.1 ankle, 0.22 shin, 0.6 knee */
  hem: number;
  /** half-width of the hem in head widths (default by length) */
  flare?: number;
  /** small sprigs scattered over the cloth (the emperor's gold-sprigged coat): their colour */
  sprigs?: string;
  /** padded winter coat: the colour of the diamond quilting stitches */
  quilt?: string;
  /** the front edge crossing to the side tie (default: a darker tone of the cloth) and a hem band */
  edge?: string; hemBand?: string;
  sash?: BSash;
  /** a fur collar */
  fur?: string;
};
export type BShawl = {
  /** shoulders = over both shoulders, the ends down the front (Birbal's thick camel shawl; thin = the poor man's
   *  narrow plain cloth); wrap = a plain cloth folded over one shoulder; cowl = pulled over turban and ears and round the neck (the lake
   *  guards, a North Indian winter night); quilt = a stitched quilt hung round the shoulders (seated: it covers the
   *  whole figure down to the ground) */
  k: "shoulders" | "wrap" | "cowl" | "quilt";
  col: string; border?: string; thin?: boolean;
  /** quilt: the stitch colour */
  stitch?: string;
};
export type QStache = "small" | "full" | "handlebar" | "huge";
export type BDress = {
  turban?: BTurban; plume?: BPlume; coat?: BCoat;
  /** up to two cloths worn over the body (a cowl and a quilt together on a lake guard) */
  shawl?: BShawl; shawl2?: BShawl;
  /** strings of pearls on the chest */
  pearls?: 1 | 2;
  /** ankle boots (colour); gold cuffs at the wrists */
  boots?: string; cuffs?: string;
  /** moustache: akbar = thick, drooping past the corners of the mouth (and NO beard); grey = grey hairs in a thin
   *  moustache 0..1 (Birbal at 52, and his modern double) */
  stache?: "akbar" | QStache; grey?: number;
  /** the Queen's moustache SIZE ladder (opt-in, the face is untouched): small = the cook's neat proud one, full =
   *  Phalke's, handlebar = the father's enormous upswept one, huge = the next cook's bush. stacheS scales it (1 = as
   *  drawn). lather = a white blob of shaving lather over the moustache. */
  stacheS?: number; lather?: boolean;
  /** the Queen: a waistcoat (col) over the shirt (Outfit.jacket), thin shirt stripes (stripe colour) */
  wc?: { col: string; stripe?: string };
  /** the Queen: a loop of film round the neck, both ends down the chest (front view) */
  film?: boolean;
  /** CAST-2 (the next cook): wide = the torso width times this (toon.ts reads it); hairy = rolled sleeves over hairy
   *  forearms (toon.ts) and chest hair at the open collar (front view) */
  wide?: number; hairy?: boolean;
  /** the Queen: a faint shadow on the jaw (a man in a stage female role) */
  jaw?: boolean;
  /** hat "paperCrown" (Outfit.hatCol): the tilt in degrees as it slips (+ = down to screen right) */
  slip?: number;
  /** ONE small red dot between the brows (Birbal). Placed for a turban worn low. */
  dot?: boolean;
  /** a drip on the nose (the guard at ten paces) */
  drip?: boolean;
  /** today: a checked shirt (the check's light colour) */
  check?: string;
};
const xb = (o: Outfit): BDress | undefined => xo(o).b;

// ---------------- headgear ----------------
const B_TURBAN: Record<BTurban["k"], { w: number; h: number; base: number; round: number; wraps: number; cross: boolean; egg: number; lean: number }> = {
  flat: { w: 0.555, h: 0.43, base: 0.31, round: 2.9, wraps: 2, cross: true, egg: -0.03, lean: 0 },
  slant: { w: 0.54, h: 0.5, base: 0.3, round: 2.3, wraps: 3, cross: false, egg: -0.05, lean: 0.2 },
  peak: { w: 0.52, h: 0.62, base: 0.3, round: 1.85, wraps: 4, cross: true, egg: -0.14, lean: 0 },
  roll: { w: 0.585, h: 0.36, base: 0.3, round: 2.5, wraps: 1, cross: false, egg: 0.03, lean: 0 },
  loose: { w: 0.53, h: 0.4, base: 0.3, round: 2.25, wraps: 2, cross: false, egg: -0.02, lean: -0.12 },
  tight: { w: 0.525, h: 0.39, base: 0.3, round: 2.6, wraps: 2, cross: true, egg: -0.03, lean: 0 },
};
type BTurbanGeo = { top: number; yb: number; A: number; ox: number };
/** a turban of this film (BTurban): the cloth body cut by a base line that follows the skull (wrapTurban's
 *  construction), its folds, an optional diagonal band, gold stripes and edge. Returns its top and base (unrotated). */
const bTurban = (c: HeadCtx, s: BTurban): BTurbanGeo => {
  const { p, cx, u, light, thick, ow, HH, W } = c, a = c.H.a, prof = c.profile, K = B_TURBAN[s.k], sz = s.s ?? 1, sd = awaySide(c, 43);
  const yb = c.crown + (K.base - 0.1) * HH, hh = K.h * sz * HH * (prof ? 1.26 : 1), A = K.w * (0.6 + 0.4 * sz) * W * (prof ? 0.94 : 1), Bv = 0.62 * hh;
  const ox = prof ? -0.08 * W : 0.015 * W * c.facing, f = prof ? 1 : c.facing, lean = K.lean * (prof ? -1 : sd), yc = yb - 0.4 * hh;
  if (s.k === "roll") feltDome(c, c.crown + 0.02 * HH, 0.24 * HH, 0.27 * W, s.col2 ?? "#a8322e");
  const blob = blobPts(cx + ox + 0.25 * lean * A, yc, { a: A, b: Bv, nTop: K.round, nBot: 2.2, egg: K.egg, asym: prof ? -0.06 : 0.03 * f + 0.35 * lean, rot: 0.55 * lean, noise: 0.009, seed: c.seed + 50 }, 84);
  // CAST-2: from BEHIND (c.back) the cloth sits lower over the nape, the wraps bow down, the crossings make an X
  const bk = !prof && !!c.back, bold = !!s.bold;
  const line = prof
    ? (x: number) => yb + 0.3 * HH * clamp((cx + 0.35 * a - x) / (1.35 * a), 0, 1) ** 1.3
    : bk ? (x: number) => yb + 0.07 * HH * (1 - clamp(((x - cx) / (0.55 * W)) ** 2, 0, 1)) + 0.02 * HH
      : (x: number) => yb + 4 * u * (1 - clamp(((x - cx) / (0.5 * W)) ** 2, 0, 1));
  const body = R(c, aboveLine(blob, line, 16)), geo: BTurbanGeo = { top: yb - hh, yb, A, ox };
  if (body.length < 3) return geo;
  let top = Infinity;
  for (const q of body) top = Math.min(top, q[1]);
  geo.top = top;
  p.gradFill(body, s.col, clothShadow(s.col), light, 0.28);
  const fold0 = foldOf(s.col), fold = bold ? mix(fold0, INK, 0.35) : fold0, hi = mix(s.col, WHITE, 0.5), n = bold ? Math.max(2, K.wraps - 1) : K.wraps;
  const fw = bold ? 3.4 * u : 1.5 * u;
  p.clip(body, () => {
    if (s.col2 && s.k !== "roll") {
      // a band of the second cloth crossing the front on a slant
      const dg = prof ? 1 : -sd, b0: P2 = [cx + ox - dg * 1.15 * A, yb - 0.04 * (yb - top)], b1: P2 = [cx + ox + dg * 0.95 * A, top - 0.12 * (yb - top)];
      p.band(R(c, [b0, b1]), s.col2, 0.3 * (yb - top), 0.9 * u);
    }
    for (let i = 0; i < n; i++) {
      const y0 = yb - ((i + 0.75) / (n + 0.55)) * (yb - top);
      const sl = (K.cross ? (i % 2 ? -1 : 1) * 0.07 : (s.k === "roll" ? 0.02 : 0.15) * (prof ? 1 : sd)) * HH * (prof ? -1.4 : 1), bow = 0.035 * HH;
      const L: P2 = [cx + ox - 1.2 * A, y0 + sl], M: P2 = [cx + ox + (prof ? 0.1 * W : bk ? 0 : 0.06 * W * f), bk ? y0 + bow : y0 - bow], Rr: P2 = [cx + ox + 1.2 * A, y0 - sl];
      const cv = curve(L, M, Rr, 14);
      p.stroke(R(c, cv), fw, fold);
      p.stroke(R(c, cv.map(([x, y]) => [x, y - (bold ? 3.6 : 2.4) * u] as P2)), (bold ? 1.6 : 0.9) * u, hi);
      if (s.stripe) p.stroke(R(c, cv.map(([x, y]) => [x, y + (bold ? 3.8 : 2.8) * u] as P2)), (bold ? 2.2 : 1.3) * u, s.stripe);
    }
    if (bk && K.cross) {
      // the two ends cross over the nape: an X of folds
      const h = yb - top;
      for (const sg of [-1, 1]) p.stroke(R(c, curve([cx - sg * 0.36 * W, yb - 0.05 * h], [cx - sg * 0.04 * W, yb - 0.4 * h], [cx + sg * 0.3 * W, yb - 0.78 * h], 10)), fw + 0.4 * u, fold);
    } else if (!prof && K.cross) {
      const vx = cx + 0.06 * W * f;
      p.stroke(R(c, [[vx - 0.2 * W, yb - 0.3 * (yb - top)], [vx, yb + u], [vx + 0.2 * W, yb - 0.3 * (yb - top)]]), bold ? 3 * u : 1.3 * u, fold);
    }
    if (s.edge) {
      const bl: P2[] = [];
      for (let i = 0; i <= 18; i++) { const x = cx + ox - 1.3 * A + (2.6 * A * i) / 18; bl.push([x, line(x) - 0.026 * HH]); }
      p.stroke(R(c, bl), 0.03 * HH, s.edge);
    }
  });
  p.inkRing(body, ow * (bold ? 1.25 : 0.88), thick);
  if (s.k === "loose" && !prof && !bk) {
    // the tucked end of a plain wrap: a small roll at one temple
    const kx = cx + ox + sd * 0.84 * A, ky = yb - 0.3 * hh, k = R(c, ellPts(kx, ky, 6 * u, 5.2 * u, 0, 360, 20 * sd));
    p.gradFill(k, s.col, clothShadow(s.col), light, 0.3); p.inkRing(k, ow * 0.7, thick, 0.35);
    p.stroke(R(c, [[kx - 4 * u, ky - 2 * u], [kx + 3 * u, ky + 3 * u]]), 1.1 * u, fold);
  }
  return geo;
};
/** a turban's short loose end, behind the head (front view: a little of it shows beside the neck on the knot side;
 *  profile: at the nape) */
const bTurbanTail = (c: HeadCtx, s: BTurban) => {
  const { p, cx, hc, H, u, light, thick, ow } = c, a = H.a, b = H.b, sd = awaySide(c, 43);
  const pts: P2[] = c.profile
    ? [[cx - 0.72 * a, hc - 0.2 * b], [cx - 1.08 * a, hc + 0.05 * b], [cx - 1.12 * a, hc + 0.62 * b], [cx - 0.94 * a, hc + 0.7 * b], [cx - 0.82 * a, hc + 0.3 * b]]
    : [[cx + sd * 0.7 * a, hc - 0.4 * b], [cx + sd * 1.07 * a, hc - 0.1 * b], [cx + sd * 1.1 * a, hc + 0.45 * b], [cx + sd * 0.96 * a, hc + 0.55 * b], [cx + sd * 0.86 * a, hc + 0.2 * b]];
  const tp = R(c, spline(pts, 5, true));
  p.gradFill(tp, s.col, clothShadow(s.col), light, 0.25); p.inkLine(tp, ow * 0.7, thick);
  p.clip(tp, () => p.stroke(R(c, [lerp2(pts[1], pts[2], 0.1), lerp2(pts[1], pts[3], 0.9)]), 1.1 * u, foldOf(s.col)));
};
/** the turban pin: a gold oval ringed with seed pearls, a gem, a pearl drop (no plume: bPlume draws that behind it) */
const bPin = (c: HeadCtx, bx0: number, by0: number, gem: string) => {
  const { p, u } = c, [bx, by] = R(c, [[bx0, by0]])[0];
  p.poly([[bx - 3 * u, by - 3 * u], [bx, by - 14 * u], [bx + 3 * u, by - 3 * u]], GOLD, 1.1 * u);
  p.ell(bx, by, 6.2 * u, 7.4 * u, GOLD, 1.4 * u);
  for (let i = 0; i < 10; i++) { const t = (i / 10) * Math.PI * 2; p.dot(bx + Math.cos(t) * 4.8 * u, by + Math.sin(t) * 5.9 * u, 0.95 * u, PEARL); }
  p.ell(bx, by, 3 * u, 3.8 * u, gem, 0.9 * u);
  p.dot(bx - 1 * u, by - 1.5 * u, 0.9 * u, mix(gem, WHITE, 0.6));
  p.dot(bx, by + 10.6 * u, 2.9 * u, INK); p.dot(bx, by + 10.6 * u, 2.1 * u, PEARL);
};
/** the plume (BPlume): a feather on a spine that leans, straightens, hooks over and sways. Returns its highest y. */
const bPlume = (c: HeadCtx, bx0: number, by0: number, P: BPlume): number => {
  const { p, u, HH, light, thick, ow } = c, dir = c.profile ? 1 : c.facing ? Math.sign(c.facing) : 1;
  const [bx, by] = R(c, [[bx0, by0]])[0];
  const lift = clamp(P.lift ?? 0.5, 0, 1.2), bend = clamp(P.bend ?? 0, 0, 1), sway = rad(P.sway ?? 0);
  const len = (P.len ?? 0.64) * HH * (0.95 + 0.1 * lift + 0.1 * bend), n = 30, ds = len / n, wmax = 10.6 * u;
  const sp: P2[] = [[bx, by]], th: number[] = [];
  let x = bx, y = by, top = by;
  for (let i = 1; i <= n; i++) {
    const t = (i - 0.5) / n, e = clamp((t - 0.24) / 0.76, 0, 1), hook = e * e * (3 - 2 * e), slack = (1 - Math.min(1, lift)) ** 2;
    const ang = sway * (0.45 + 0.9 * t) - dir * rad(76) * slack * t ** 1.4 * (1 - bend) + dir * rad(218) * bend * hook - dir * rad(10) * bend * (1 - hook);
    th.push(ang); x += Math.sin(ang) * ds; y -= Math.cos(ang) * ds; sp.push([x, y]); top = Math.min(top, y);
  }
  const L: P2[] = [], Rv: P2[] = [];
  sp.forEach((q, i) => {
    const t = i / n, a2 = th[Math.min(n - 1, i)], w = wmax * (0.13 + 0.87 * Math.sin(Math.PI * Math.min(1, t ** 1.35)) ** 0.6);
    L.push([q[0] - Math.cos(a2) * w, q[1] - Math.sin(a2) * w]); Rv.push([q[0] + Math.cos(a2) * w, q[1] + Math.sin(a2) * w]);
  });
  const vane = [...L, ...Rv.slice().reverse()], col = P.col ?? "#fbf7ee", tip = P.tip ?? "#2c2438", i0 = Math.round(n * 0.74);
  p.gradFill(vane, col, mul(col, [0.82, 0.8, 0.9]), light, 0.3);
  p.clip(vane, () => {
    p.poly([...L.slice(i0), ...Rv.slice(i0).reverse()], tip, 0);
    for (let i = 4; i < n; i += 2) {
      const q = sp[i], a2 = th[Math.min(n - 1, i)], bc = i >= i0 ? mix(tip, WHITE, 0.3) : "#cdc7d6";
      for (const sg of [-1, 1]) p.stroke([q, [q[0] + sg * Math.cos(a2) * wmax + Math.sin(a2) * 6 * u, q[1] + sg * Math.sin(a2) * wmax - Math.cos(a2) * 6 * u]], 0.8 * u, bc);
    }
  });
  p.stroke(sp.slice(0, i0 + 1), 1.2 * u, "#a59eb4");
  p.inkLine(vane, ow * 0.55, thick);
  return top - wmax;
};
/** today's site helmet: a round shell with a centre ridge, a narrow brim all round and a short peak. No logo. */
const hardhat = (c: HeadCtx): number => {
  const { p, o, cx, u, light, thick, ow, HH, W } = c, prof = c.profile, col = o.hatCol ?? "#f2c230", sh = mul(col, [0.76, 0.62, 0.5]);
  const yb = c.crown + 0.275 * HH, X = cx + (prof ? -0.06 * W : 0), ht = 0.47 * HH, w = 0.53 * W, dome: P2[] = [];
  for (let i = 0; i <= 28; i++) { const t = Math.PI * (1 + i / 28), cs = Math.cos(t), sn = Math.sin(t); dome.push([X + w * Math.sign(cs) * Math.abs(cs) ** 0.8, yb + ht * Math.sign(sn) * Math.abs(sn) ** 0.86]); }
  const shell = R(c, dome);
  const brim = prof
    ? R(c, spline([[X - 1.06 * w, yb - 0.035 * HH], [X + 1.0 * w, yb - 0.04 * HH], [X + w + 0.21 * W, yb - 0.005 * HH], [X + w + 0.22 * W, yb + 0.035 * HH], [X + 0.6 * w, yb + 0.045 * HH], [X - 1.08 * w, yb + 0.03 * HH]], 4, true))
    : R(c, spline([[X - 1.1 * w, yb - 0.035 * HH], [X + 1.1 * w, yb - 0.035 * HH], [X + 1.12 * w, yb + 0.02 * HH], [X + 0.6 * w, yb + 0.06 * HH], [X, yb + 0.075 * HH], [X - 0.6 * w, yb + 0.06 * HH], [X - 1.12 * w, yb + 0.02 * HH]], 4, true));
  p.gradFill(shell, col, sh, light, 0.3);
  p.clip(shell, () => {
    if (!prof) p.band(R(c, [[X, yb + 2 * u], [X, yb - ht - 2 * u]]), mix(col, WHITE, 0.32), 0.09 * W, 0.8 * u);
    else p.stroke(R(c, curve([X - 0.8 * w, yb - 0.45 * ht], [X, yb - 1.1 * ht], [X + 0.8 * w, yb - 0.45 * ht], 10)), 1.3 * u, sh);
    p.arc(X - 0.42 * w, yb - 0.6 * ht, 0.2 * w, 0.22 * ht, 190, 262, 2.2 * u, mix(col, WHITE, 0.6));
  });
  p.inkRing(shell, ow * 0.85, thick, 0.4);
  p.gradFill(brim, mix(col, WHITE, 0.12), sh, light, 0.3); p.inkRing(brim, ow * 0.7, thick, 0.35);
  return yb - ht;
};
/** the winter cowl (BShawl k "cowl"): a shawl pulled over the turban and the ears and wound round the neck. Drawn with
 *  the head, over the turban: the face stays clear from the turban's front to below the mouth. */
const cowl = (c: HeadCtx, sh: BShawl, g: BTurbanGeo) => {
  const { p, cx, hc, H, u, light, thick, ow, HH } = c, a = H.a, b = H.b, col = sh.col, fold = foldOf(col), topT = Math.min(g.top, c.crown) - 0.05 * HH;
  let hood: P2[], open: P2[];
  if (c.profile) {
    hood = spline([[cx + 0.52 * a, topT + 0.02 * HH], [cx - 0.35 * a, topT - 0.08 * HH], [cx - 1.08 * a, topT + 0.03 * HH], [cx - 1.34 * a, hc - 0.5 * b], [cx - 1.38 * a, hc + 0.35 * b], [cx - 1.2 * a, c.chin + 0.2 * HH], [cx - 0.2 * a, c.chin + 0.3 * HH],
      [cx + 0.86 * a, c.chin + 0.2 * HH], [cx + 0.98 * a, c.chin - 0.01 * HH], [cx + 0.4 * a, hc + 0.9 * b], [cx + 0.02 * a, hc + 0.5 * b], [cx + 0.06 * a, hc - 0.5 * b], [cx + 0.5 * a, g.yb - 0.5 * (g.yb - g.top)]], 5, true);
    open = [];
  } else {
    hood = spline([[cx, topT - 0.03 * HH], [cx + 0.75 * a, topT + 0.06 * HH], [cx + 1.24 * a, hc - 0.45 * b], [cx + 1.3 * a, hc + 0.5 * b], [cx + 1.14 * a, c.chin + 0.17 * HH], [cx, c.chin + 0.27 * HH],
      [cx - 1.14 * a, c.chin + 0.17 * HH], [cx - 1.3 * a, hc + 0.5 * b], [cx - 1.24 * a, hc - 0.45 * b], [cx - 0.75 * a, topT + 0.06 * HH]], 5, true);
    const ty = g.yb - 0.62 * (g.yb - g.top);
    open = spline([[cx, ty], [cx + 0.62 * a, ty + 0.05 * HH], [cx + 0.86 * a, hc - 0.3 * b], [cx + 0.84 * a, hc + 0.5 * b], [cx + 0.5 * a, hc + 0.86 * b], [cx, hc + 0.9 * b],
      [cx - 0.5 * a, hc + 0.86 * b], [cx - 0.84 * a, hc + 0.5 * b], [cx - 0.86 * a, hc - 0.3 * b], [cx - 0.62 * a, ty + 0.05 * HH]], 5, true);
  }
  const hr = R(c, hood), or = R(c, open);
  const paint = () => {
    p.gradFill(hr, col, clothShadow(col), light, 0.25);
    p.clip(hr, () => {
      if (c.profile) {
        for (const t of [0.25, 0.5, 0.75]) p.stroke(R(c, curve([cx - 0.2 * a, topT + t * 0.1 * HH], [cx - (0.7 + 0.5 * t) * a, hc - 0.2 * b], [cx - (0.6 + 0.5 * t) * a, c.chin + 0.2 * HH], 10)), 1.3 * u, fold);
        p.stroke(R(c, curve([cx + 0.95 * a, c.chin + 0.03 * HH], [cx + 0.2 * a, c.chin + 0.12 * HH], [cx - 0.9 * a, c.chin + 0.02 * HH], 10)), 1.4 * u, fold);
        if (sh.border) p.stroke(R(c, [[cx + 0.5 * a, topT + 0.05 * HH], [cx + 0.1 * a, hc - 0.5 * b], [cx + 0.06 * a, hc + 0.5 * b], [cx + 0.44 * a, hc + 0.9 * b]]), 2.6 * u, sh.border);
      } else {
        for (const s of [-1, 1]) for (const t of [0.5, 1]) p.stroke(R(c, curve([cx + s * 0.3 * t * a, topT + 0.03 * HH], [cx + s * (0.9 + 0.2 * t) * a, hc - 0.3 * b], [cx + s * (0.95 + 0.2 * t) * a, c.chin + 0.1 * HH], 10)), 1.3 * u, fold);
        p.stroke(R(c, curve([cx - 1.1 * a, c.chin + 0.02 * HH], [cx, c.chin + 0.13 * HH], [cx + 1.1 * a, c.chin + 0.02 * HH], 10)), 1.4 * u, fold);
      }
    });
  };
  if (open.length) {
    p.clipOut(or, paint);
    if (sh.border) p.clipOut(or, () => p.clip(hr, () => p.stroke([...or, or[0]], 5.2 * u, sh.border!)));
    p.inkLine(or, ow * 0.7, thick);
  } else paint();
  p.inkLine(hr, ow * 0.85, thick);
};
const bHat = (c: HeadCtx): { brim: boolean; brow: number; top: number } | null => {
  const B0 = xb(c.o);
  if (c.o.hat === "akTurban") {
    const s: BTurban = B0?.turban ?? { k: "flat", col: c.o.hatCol ?? "#f3efe6" }, g = bTurban(c, s);
    let top = g.top;
    if ((s.pin || B0?.plume) && !c.back) {
      const bx = c.profile ? c.cx + 0.37 * c.W : c.cx + 0.05 * c.W * c.facing, by = g.yb - 0.47 * (g.yb - g.top);
      if (B0?.plume) top = Math.min(top, bPlume(c, bx, by - 4 * c.u, B0.plume));
      if (s.pin) bPin(c, bx, by, s.pin);
    }
    for (const sh of [B0?.shawl, B0?.shawl2]) if (sh?.k === "cowl") { cowl(c, sh, g); top = Math.min(top, g.top - 0.08 * c.HH); }
    return { brim: true, brow: 18, top };
  }
  if (c.o.hat === "hardhat") return { brim: true, brow: 18, top: hardhat(c) };
  if (c.o.hat === "paperCrown") return { brim: false, brow: 18, top: paperCrown(c) };
  return null;
};
/** a child's paper crown: a zigzag band with three paper jewels, tilting as it slips (BDress.slip) */
const paperCrown = (c: HeadCtx): number => {
  const { p, o, cx, u, light, thick, ow, HH, W } = c, prof = c.profile, col = o.hatCol ?? "#f3c63a", slip = xb(o)?.slip ?? 0;
  const yb = c.crown + 0.2 * HH, X = cx + (prof ? -0.04 * W : 0), w = (prof ? 0.44 : 0.5) * W, h = 0.2 * HH, n = prof ? 4 : 5;
  const pts: P2[] = [[X - w, yb]];
  for (let i = 0; i <= n * 2; i++) pts.push([X - w + (2 * w * i) / (n * 2), i % 2 === 0 ? yb - h : yb - 0.45 * h]);
  pts.push([X + w, yb]);
  const a = rad(slip), ox = slip >= 0 ? X + w : X - w;
  const rot = (q: P2): P2 => { const dx = q[0] - ox, dy = q[1] - yb; return [ox + dx * Math.cos(a) - dy * Math.sin(a), yb + dx * Math.sin(a) + dy * Math.cos(a)]; };
  const shape = R(c, pts.map(rot));
  p.gradFill(shape, col, mul(col, [0.82, 0.72, 0.5]), light, 0.25);
  p.clip(shape, () => p.stroke(R(c, ([[X - w, yb - 0.14 * h], [X + w, yb - 0.14 * h]] as P2[]).map(rot)), 1 * u, mix(col, INK, 0.3)));
  p.inkRing(shape, ow * 0.8, thick, 0.4);
  for (const t of [-0.5, 0, 0.5]) { const q = R(c, [rot([X + t * w, yb - 0.3 * h])])[0]; p.dot(q[0], q[1], 2.4 * u, INK); p.dot(q[0], q[1], 1.7 * u, t ? "#d8262d" : "#2f9a5a"); }
  return Math.min(...shape.map((q) => q[1]));
};
/** behind the head: a turban's loose end */
const bBehind = (c: HeadCtx) => {
  const t = xb(c.o)?.turban;
  if (c.o.hat === "akTurban" && t?.tail && !c.back) bTurbanTail(c, t);
};
/** moustaches of this film (front view; returns true when drawn). The profile's moustache stroke is toon.ts's own:
 *  bMarks adds the droop and the grey hairs to it. */
const bStache = (c: HeadCtx, mx: number, cy: number): boolean => {
  const { p, o, u } = c, B0 = xb(o), col = o.moustache;
  if (!B0 || !col) return false;
  if (B0.stache === "akbar") {
    // thick, falling past the corners of the mouth; the ends stay OUTSIDE the mouth so a laugh still reads
    for (const s of [-1, 1]) taperPath(p, spline([[mx + s * 0.6 * u, cy + 11.4 * u], [mx + s * 9.5 * u, cy + 12.2 * u], [mx + s * 18 * u, cy + 14.8 * u], [mx + s * 22.2 * u, cy + 21.6 * u]], 6), 7.2 * u, 2.2 * u, col);
    return true;
  }
  if (B0.stache) { qStache(c, mx, cy, B0.stache, B0.stacheS ?? 1); return true; }
  if (B0.grey) {
    // a neat thin moustache with grey in it: the dark shape, then a few pale hairs
    const g = mix(col, "#e9e6ee", 0.72);
    for (const s of [-1, 1]) {
      taper(p, [mx + s * 1.5 * u, cy + 12.5 * u], [mx + s * 15 * u, cy + 15 * u], 4.6 * u, 1.6 * u, col);
      if (B0.grey > 0.25) p.stroke([[mx + s * 3 * u, cy + 12 * u], [mx + s * 8.5 * u, cy + 13.2 * u]], 0.95 * u, g);
      p.stroke([[mx + s * 7 * u, cy + 14.2 * u], [mx + s * 12.5 * u, cy + 15 * u]], 0.9 * u, g);
    }
    return true;
  }
  return false;
};
/** face marks of this film: Birbal's one small red dot, the cold guard's drip, and the profile halves of the moustaches */
const bMarks = (c: HeadCtx, fx: number) => {
  const { p, o, hc, u } = c, B0 = xb(o);
  if (!B0) return;
  const hx = c.cx;
  if (B0.dot) {
    // between the brows, clear of a turban worn low; in profile it sits on the brow line at the front of the head
    const q = R(c, [c.profile ? [hx + 44.5 * u, hc - 10.5 * u] : [fx, hc - 10.8 * u]])[0];
    p.ell(q[0], q[1], (c.profile ? 1.5 : 2.2) * u, 2.5 * u, "#d8262d", 0);
  }
  if (B0.drip) {
    const q: P2 = c.profile ? [hx + 48.5 * u, hc + 12.5 * u] : [fx, hc + 7.5 * u];
    p.poly(spline([[q[0], q[1] - 3.6 * u], [q[0] + 2.2 * u, q[1] + 0.6 * u], [q[0], q[1] + 3 * u], [q[0] - 2.2 * u, q[1] + 0.6 * u]], 4, true), "#bfe3ff", 1.1 * u);
  }
  if (c.profile && o.moustache) {
    if (B0.stache === "akbar") taperPath(p, spline([[hx + 31 * u, hc + 12.4 * u], [hx + 26 * u, hc + 13 * u], [hx + 23 * u, hc + 16.6 * u], [hx + 22 * u, hc + 21.5 * u]], 5), 5.6 * u, 2 * u, o.moustache);
    else if (B0.grey) p.stroke([[hx + 37.5 * u, hc + 13.6 * u], [hx + 30 * u, hc + 14.9 * u]], 0.9 * u, mix(o.moustache, "#e9e6ee", 0.72));
    else if (B0.stache) qStacheSide(c, hx, hc, B0.stache, B0.stacheS ?? 1);
  }
  if (B0.jaw) {
    // the faintest blue-grey shade on the jaw below the mouth (affectionate: a hint, never stubble)
    const js = mix(o.skin ?? "#f2c9a2", "#7d8ca0", 0.13);
    if (c.profile) p.ell(hx + 29 * u, hc + 30 * u, 10 * u, 4.6 * u, js, 0);
    else p.ell(fx, hc + 31 * u, 13 * u, 5 * u, js, 0);
  }
  if (B0.lather) {
    // shaving lather: a cloud of white bubbles over the upper lip, clear of the mouth (a cup of foam, not a beard)
    const q: P2 = c.profile ? [hx + 36 * u, hc + 13 * u] : [fx, hc + 12.5 * u];
    const blobs: [number, number, number][] = c.profile
      ? [[0, 0, 6.5], [-6, 1.5, 5.5], [3.5, -2.5, 4], [-10, 0.5, 4.2]]
      : [[0, -0.5, 6.8], [-8.5, 0.8, 6.2], [8.5, 0.8, 6.2], [-15, 2.4, 4.6], [15, 2.4, 4.6], [-4, -4.2, 4.2], [4.5, -4, 4]];
    for (const [dx, dy, r] of blobs) p.ell(q[0] + dx * u, q[1] + dy * u, r * u, r * 0.82 * u, "#fbfbf7", 1.3 * u);
    for (const [dx, dy, r] of blobs) p.ell(q[0] + dx * u, q[1] + dy * u, r * 0.8 * u, r * 0.62 * u, "#fbfbf7", 0);
    p.ell(q[0] - 2 * u, q[1] - 2 * u, 1.6 * u, 1.1 * u, "#dfe8f0", 0);
  }
};
/** the moustache ladder, front view: every size is clear of the mouth (cy + 20u) so the mouth acts as before */
const qStache = (c: HeadCtx, mx: number, cy: number, k: QStache, s0: number) => {
  const { p, o, u } = c, col = o.moustache!;
  const X = (s: number, x: number) => mx + s * x * u * s0, Y = (y: number) => cy + y * u;
  for (const s of [-1, 1]) {
    if (k === "small") {
      // neat, short, proud: a trim brush with tips that lift a little
      taperPath(p, spline([[X(s, 0.5), Y(12.2)], [X(s, 5), Y(12.9)], [X(s, 9.5), Y(13.2)], [X(s, 11.5), Y(12.2)]], 5), 4.4 * u * s0, 1.6 * u, col);
    } else if (k === "full") {
      // full and dark, a little heavier at the corners (the ends stop above the mouth corners)
      taperPath(p, spline([[X(s, 0.6), Y(11.4)], [X(s, 8), Y(12.2)], [X(s, 15), Y(14.4)], [X(s, 19.5), Y(16.6)]], 6), 7 * u * s0, 2.4 * u, col);
    } else if (k === "handlebar") {
      // ENORMOUS and upswept: out past the cheeks, the ends curling up to the eye line
      taperPath(p, spline([[X(s, 0.6), Y(11.2)], [X(s, 10), Y(13.6)], [X(s, 22), Y(14)], [X(s, 32), Y(8)], [X(s, 35), Y(0.5)], [X(s, 32.5), Y(-3.5)]], 6), 8.6 * u * s0, 1.8 * u, col);
      p.stroke(spline([[X(s, 5), Y(12.2)], [X(s, 16), Y(12.9)], [X(s, 26), Y(9.6)]], 5), 0.9 * u, mix(col, INK, 0.28));
    } else {
      // huge: a great bush, thick all the way, the ends flaring up and out
      taperPath(p, spline([[X(s, 0.5), Y(10.6)], [X(s, 11), Y(12.4)], [X(s, 22), Y(15.2)], [X(s, 29.5), Y(12)], [X(s, 32), Y(6.5)]], 6), 11.5 * u * s0, 3.4 * u, col);
      for (const t of [6, 12, 18]) p.stroke([[X(s, t), Y(10.8 + t * 0.08)], [X(s, t + 2.6), Y(15 + t * 0.12)]], 0.9 * u, mix(col, WHITE, 0.22));
    }
  }
};
/** the moustache ladder in profile: drawn over toon.ts's one profile stroke, growing back across the cheek */
const qStacheSide = (c: HeadCtx, hx: number, hc: number, k: QStache, s0: number) => {
  const { p, o, u } = c, col = o.moustache!;
  const X = (x: number) => hx + 41 * u - (41 - x) * u * s0, Y = (y: number) => hc + y * u;
  if (k === "small") return;
  if (k === "full") taperPath(p, spline([[X(41), Y(13.2)], [X(33), Y(14.2)], [X(26.5), Y(16.6)], [X(24), Y(18.6)]], 5), 6.6 * u * s0, 2.2 * u, col);
  else if (k === "handlebar") taperPath(p, spline([[X(41.5), Y(13)], [X(32), Y(15.4)], [X(20), Y(13.6)], [X(13), Y(6.5)], [X(14), Y(1)]], 6), 8.2 * u * s0, 1.8 * u, col);
  else taperPath(p, spline([[X(42), Y(12.4)], [X(32), Y(14.6)], [X(22), Y(15.6)], [X(15.5), Y(10.5)], [X(15), Y(6)]], 6), 11 * u * s0, 3.2 * u, col);
};

// ---------------- cloth patterns (drawn inside a clip) ----------------
/** small sprigs in staggered rows (the emperor's coat): a leaning bud on a short stem, tilted left and right in turn.
 *  Ornament only: nothing here reads as a letter, a cross or an emblem. */
const sprigField = (p: Pen, x0: number, y0: number, x1: number, y1: number, u: number, col: string, step = 14) => {
  let r = 0;
  for (let y = y0; y < y1; y += step * 0.92 * u, r++) {
    let i = 0;
    for (let x = x0 + (r % 2) * step * 0.5 * u; x < x1; x += step * u, i++) {
      const s = (r + i) % 2 ? 1 : -1;
      p.ell(x, y, 1.75 * u, 2.9 * u, col, 0, 0, 360, s * 30);
      p.stroke([[x - s * 1.3 * u, y + 2.4 * u], [x - s * 1.5 * u, y + 4 * u], [x - s * 3 * u, y + 5.2 * u]], 0.95 * u, col);
    }
  }
};
/** the diamond stitching of a padded coat or a quilt */
const quiltField = (p: Pen, x0: number, y0: number, x1: number, y1: number, u: number, col: string, step = 11, w = 0.95) => {
  const h = y1 - y0;
  for (let d = x0 - h; d < x1; d += step * u) { p.stroke([[d, y0], [d + h, y1]], w * u, col); p.stroke([[d + h, y0], [d, y1]], w * u, col); }
};
/** a woven check (today's shirt): pale bands both ways */
const checkField = (p: Pen, x0: number, y0: number, x1: number, y1: number, u: number, lite: string, step = 9.5) => {
  const g = p.g, a0 = g.globalAlpha;
  g.globalAlpha = a0 * 0.62;
  for (let x = x0; x < x1; x += step * u) p.stroke([[x, y0], [x, y1]], 3.4 * u, lite);
  for (let y = y0; y < y1; y += step * u) p.stroke([[x0, y], [x1, y]], 3.4 * u, lite);
  g.globalAlpha = a0;
};
const bBig = (o: Outfit) => (o.build === "big" || o.build === "stout" ? 1.08 : o.build === "small" || o.build === "kid" ? 0.95 : 1);
/** strings of pearls on the chest (front view, inside the torso clip), a small gem on the lower one */
const pearlsFront = (c: BodyCtx, n: 1 | 2, gem = "#2e9a63") => {
  const { p, HH, u, tcx, chin, T, facing } = c;
  const arc = (dy: number, wk: number) => curve([tcx - wk * T.a, chin - 0.03 * HH], [tcx + u * facing, chin + dy * HH], [tcx + wk * T.a, chin - 0.03 * HH], 16);
  gems(p, along(arc(0.22, 0.6), 13, 0.05, 0.95), 1.9 * u, [PEARL], 0.6 * u);
  if (n > 1) { const a2 = arc(0.36, 0.72); gems(p, along(a2, 17, 0.04, 0.96), 1.9 * u, [PEARL], 0.6 * u); const q = a2[8]; p.ell(q[0], q[1] + 4.4 * u, 3.4 * u, 4.4 * u, gem, 1 * u); }
};

// ---------------- the coat, front view ----------------
/** the bodice (inside the torso bean's clip): quilting or sprigs, the round neck, the front flap crossing to its tie
 *  under the right arm (screen left; every coat of the film is tied the same way), pearls; today's checked shirt */
const bTorso = (c: BodyCtx, B0: BDress): boolean => {
  const { p, o, W, HH, u, tcx, chin, torsoBot, T, facing, light } = c, f = facing || 0, fx = tcx + 2 * u * f, K = B0.coat, col = o.jacket;
  if (B0.wc) {
    // Phalke: the striped shirt, its collar, and the dark waistcoat's two fronts meeting below a V, buttons down the edge
    const w = B0.wc, vy = chin + 0.34 * HH, bot = torsoBot + 20;
    if (w.stripe) for (let x = tcx - W; x < tcx + W; x += 5.5 * u) p.stroke([[x, chin - 0.3 * HH], [x, bot]], 1.1 * u, w.stripe);
    if (c.back) {
      // CAST-2 rear view: the waistcoat's back in one dark panel below the shirt's collar band, a centre seam, the
      // half-belt with its little buckle at the small of the back
      const cy0 = chin + 0.05 * HH, pan: P2[] = [[tcx - 1.3 * W, cy0 + 0.04 * HH], [tcx - 0.18 * W, cy0], [tcx + 0.18 * W, cy0], [tcx + 1.3 * W, cy0 + 0.04 * HH], [tcx + 1.3 * W, bot], [tcx - 1.3 * W, bot]];
      p.gradFill(pan, w.col, shadowOf(w.col), light, 0.3);
      p.stroke([[tcx - 0.18 * W, cy0], [tcx + 0.18 * W, cy0]], 1.1 * u, mix(w.col, WHITE, 0.3));
      p.band([[tcx - 0.2 * W, chin - 0.04 * HH], [tcx + 0.2 * W, chin - 0.04 * HH]], mix(col, WHITE, 0.3), 0.07 * HH, 1 * u);
      p.stroke([[tcx, cy0 + 0.02 * HH], [tcx, bot]], 1.2 * u, mix(w.col, WHITE, 0.2));
      const by = chin + 0.62 * HH;
      p.band([[tcx - 0.34 * W, by], [tcx + 0.34 * W, by]], mix(w.col, WHITE, 0.12), 0.06 * HH, 1 * u);
      p.poly([[tcx - 3.5 * u, by - 3 * u], [tcx + 3.5 * u, by - 3 * u], [tcx + 3.5 * u, by + 3 * u], [tcx - 3.5 * u, by + 3 * u]], "#b9a77a", 1.1 * u);
      return true;
    }
    for (const s of [-1, 1]) {
      const pan: P2[] = [[fx, vy], [fx + s * 0.2 * W, chin - 0.01 * HH], [fx + s * 0.26 * W, chin - 0.3 * HH], [tcx + s * 1.3 * W, chin - 0.3 * HH], [tcx + s * 1.3 * W, bot], [fx, bot]];
      p.gradFill(pan, w.col, shadowOf(w.col), light, 0.3);
      p.stroke([[fx, vy], [fx + s * 0.2 * W, chin - 0.01 * HH]], 1.1 * u, mix(w.col, WHITE, 0.3));
      p.stroke([[fx + s * 0.2 * W, chin + 0.48 * HH], [fx + s * 0.4 * W, chin + 0.47 * HH]], 1 * u, mix(w.col, WHITE, 0.22));
      p.poly([[fx, chin + 0.06 * HH], [fx + s * 0.15 * W, chin - 0.03 * HH], [fx + s * 0.13 * W, chin + 0.1 * HH]], mix(col, WHITE, 0.4), 1.2 * u);
    }
    p.stroke([[fx, vy], [fx, bot]], 1 * u, mix(w.col, WHITE, 0.3));
    for (let i = 0; i < 4; i++) { const y = vy + 0.04 * HH + i * 0.1 * HH; p.dot(fx + 1.6 * u, y, 1.9 * u, INK); p.dot(fx + 1.6 * u, y, 1.3 * u, "#c9c3b4"); }
    return true;
  }
  if (B0.check) {
    checkField(p, tcx - W, chin - 0.3 * HH, tcx + W, torsoBot + 20, u, B0.check);
    for (const s of [-1, 1]) p.poly([[fx, chin + 0.06 * HH], [fx + s * 0.16 * W, chin - 0.03 * HH], [fx + s * 0.14 * W, chin + 0.1 * HH]], mix(col, WHITE, 0.35), 1.2 * u);
    p.stroke([[fx, chin + 0.07 * HH], [fx, torsoBot]], 1.1 * u, mix(col, INK, 0.4));
    for (let i = 0; i < 3; i++) { p.dot(fx, chin + (0.21 + i * 0.17) * HH, 2 * u, INK); p.dot(fx, chin + (0.21 + i * 0.17) * HH, 1.3 * u, "#f4f1ea"); }
    const yW = torsoBot - 0.13 * HH, low = o.pants;
    p.gradFill([[tcx - W, yW], [tcx + W, yW], [tcx + W, torsoBot + 20], [tcx - W, torsoBot + 20]], low, mul(low, SH_CLOTH), light, 0.3);
    p.band([[tcx - W, yW], [tcx + W, yW]], "#3a2c28", 0.04 * HH, 0.5 * u);
    p.poly(rrect(fx - 3.6 * u, yW - 3 * u, fx + 3.6 * u, yW + 3 * u, 0.8 * u), "#cfd3da", 1 * u);
    return true;
  }
  if (!K) return false;
  const dk = foldOf(col), edge = K.edge ?? mix(col, INK, 0.32);
  if (K.quilt) quiltField(p, tcx - W, chin - 0.3 * HH, tcx + W, torsoBot + 20, u, K.quilt);
  if (K.sprigs) sprigField(p, tcx - W + 4 * u, chin - 0.13 * HH, tcx + W, torsoBot + 20, u, K.sprigs);
  const N: P2 = [fx + 0.07 * W, chin - 0.07 * HH], M: P2 = [fx - 0.08 * W, chin + 0.2 * HH], S: P2 = [tcx - 0.86 * T.a, chin + 0.44 * HH], ln = curve(N, M, S, 14);
  p.stroke(ln.map(([x, y]) => [x - 2.4 * u, y + 2 * u] as P2), 3.2 * u, mul(col, [0.76, 0.74, 0.82]));
  if (K.edge) { p.stroke(ln, 3.4 * u, K.edge); p.stroke(ln.map(([x, y]) => [x - 1.7 * u, y + 1.4 * u] as P2), 0.9 * u, mix(col, INK, 0.5)); }
  else p.stroke(ln, 1.6 * u, edge);
  const q: P2 = [S[0] + 3 * u, S[1] - 1 * u];
  for (const [dx, dy] of [[-1.5, 9], [3, 10]] as [number, number][]) { p.stroke([q, [q[0] + dx * u, q[1] + dy * u]], 1.5 * u, edge); p.dot(q[0] + dx * u, q[1] + dy * u, 1.5 * u, edge); }
  p.dot(q[0], q[1], 1.9 * u, edge);
  if (!K.quilt && !K.sprigs) for (const t of [-0.7, 0.45, 0.78]) p.stroke(curve([fx + t * 0.32 * W, chin + 0.5 * HH], [fx + t * 0.27 * W, chin + 0.66 * HH], [fx + t * 0.2 * W, torsoBot - 0.1 * HH], 8), 1.1 * u, dk);
  if (c.seated && K.sash) {
    const y = torsoBot - 0.16 * HH, L = curve([tcx - 1.4 * W, y], [tcx, y + 0.04 * HH], [tcx + 1.4 * W, y], 10);
    p.band(L, K.sash.col, 0.085 * HH, 0.9 * u);
    p.stroke(L.map(([x, yy]) => [x, yy - 0.018 * HH] as P2), 1.1 * u, K.sash.ends ?? mul(K.sash.col, [0.7, 0.68, 0.74]));
  }
  if (B0.pearls) pearlsFront(c, B0.pearls);
  return true;
};
/** the coat skirt (over the bottom of the bean): a flared skirt to BCoat.hem with its folds, pattern, front edge and hem
 *  band, then the sash. Squatting, the skirt hangs short between the knees. Returns the waist seam y. */
const bSkirt = (c: BodyCtx, K: BCoat): number => {
  const { p, o, W, HH, u, light, thick, ow, tcx, torsoBot, sole, hipY } = c, col = o.jacket, big = bBig(o);
  const top = torsoBot - 0.3 * HH, y = top + 0.02 * HH, squat = hipY > sole - 0.62 * HH;
  const hem = squat ? sole - 0.1 * HH : c.kneel ? sole - 0.02 * HH : sole - K.hem * HH, len = clamp((hem - top) / HH, 0.15, 2);
  const wTop = 0.36 * W * big, wHem = (K.flare ?? 0.4 + 0.2 * clamp(len / 1.45, 0, 1)) * W * big * (squat ? 0.72 : 1), sag = 0.014 + 0.006 * len;
  const pts: P2[] = [[tcx + wTop, top], [tcx + wHem * 0.96, hem - 0.14 * HH * Math.min(1, len)], [tcx + wHem, hem], [tcx + 0.5 * wHem, hem + sag * 0.7 * HH], [tcx, hem + sag * HH], [tcx - 0.5 * wHem, hem + sag * 0.7 * HH],
    [tcx - wHem, hem], [tcx - wHem * 0.96, hem - 0.14 * HH * Math.min(1, len)], [tcx - wTop, top]];
  const sp = spline(pts, 4, true);
  p.gradFill(sp, col, shadowOf(col), light, 0.22);
  p.clip(sp, () => {
    const dk = foldOf(col), lines = len > 1.1 ? 9 : 7;
    if (K.quilt) quiltField(p, tcx - 1.3 * wHem, top, tcx + 1.3 * wHem, hem + 0.05 * HH, u, K.quilt);
    else for (let i = 0; i < lines; i++) { const t = (i + 0.5) / lines - 0.5; p.stroke(curve([tcx + t * 1.3 * wTop, top + 0.06 * HH], [tcx + t * 1.6 * wHem, (top + hem) / 2], [tcx + t * 1.9 * wHem, hem], 8), 1.2 * u, dk); }
    if (K.sprigs) sprigField(p, tcx - 1.3 * wHem, top + 0.1 * HH, tcx + 1.3 * wHem, hem + 0.05 * HH, u, K.sprigs);
    // the front edge of the overlapping flap runs down the skirt
    const e0: P2 = [tcx - 0.14 * W, top], e1: P2 = [tcx - 0.26 * W * (wHem / (0.6 * W)), hem + 0.03 * HH];
    if (K.edge) { p.stroke([[e0[0] - 2.4 * u, e0[1]], [e1[0] - 2.4 * u, e1[1]]], 3.2 * u, mul(col, [0.74, 0.72, 0.8])); p.stroke([e0, e1], 3.2 * u, K.edge); }
    else p.stroke([e0, e1], 1.5 * u, mix(col, INK, 0.3));
    if (K.hemBand) {
      const hl = spline([[tcx - 1.2 * wHem, hem - 0.035 * HH], [tcx - 0.5 * wHem, hem - 0.03 * HH + sag * 0.7 * HH], [tcx, hem - 0.03 * HH + sag * HH], [tcx + 0.5 * wHem, hem - 0.03 * HH + sag * 0.7 * HH], [tcx + 1.2 * wHem, hem - 0.035 * HH]], 4);
      p.stroke(hl, 0.058 * HH, K.hemBand); p.stroke(hl.map(([x, yy]) => [x, yy - 0.031 * HH] as P2), 0.9 * u, mix(col, INK, 0.45));
    }
  });
  p.inkRing(sp, ow * 0.9, thick, 0.4);
  const S = K.sash;
  if (S) {
    if ((S.knot ?? "side") === "front") patka(c, { k: "jama", beltCol: S.col, tassel: S.ends ?? mul(S.col, [0.7, 0.68, 0.74]) }, y, wTop);
    else coatBelt(c, { k: "jama", belt: "sash", beltCol: S.col }, y, wTop);
  }
  return y;
};
/** ankle boots over the leg strokes (front view): a short shaft with a turned cuff, the foot redrawn. The legs are not
 *  leaned (toon.ts draws them with p.rot = null), so neither are the boots: a bend or a stoop keeps them on the feet */
const bBoots = (c: BodyCtx, col: string) => {
  const { p, u, HH, legs } = c, r0 = p.rot;
  p.rot = null;
  for (const L of legs) {
    const side = Math.sign(L.foot[0] - 300) || 1, yB = L.foot[1] - 2 * u, yA = yB - 0.16 * HH;
    const A: P2 = [legX(L, yA), yA], B: P2 = [legX(L, yB), yB];
    p.stroke([A, B], 12.4 * u, INK); p.stroke([A, B], 9.6 * u, col);
    p.stroke([[A[0] - 4.2 * u, A[1] + 1 * u], [A[0] + 4.2 * u, A[1] + 1 * u]], 2.4 * u, mix(col, WHITE, 0.3));
    const f0: P2 = [L.foot[0] - side * 4 * u, L.foot[1]], f1: P2 = [L.foot[0] + side * 14 * u, L.foot[1] + 0.5 * u];
    p.stroke([f0, f1], 11 * u, INK); p.stroke([f0, f1], 8.2 * u, col);
    p.stroke([[f0[0] + side * 4 * u, f0[1] - 2 * u], [f1[0] - side * 2 * u, f1[1] - 2 * u]], 1.4 * u, mix(col, WHITE, 0.3));
  }
  p.rot = r0;
};
/** lower body of this film (front view). Returns true when nothing else must be drawn (a seated coat's lap). */
const bLower = (c: BodyCtx, B0: BDress): boolean => {
  if (c.seated && B0.coat) { lapFront(c, c.o.jacket, B0.coat.hemBand); return true; }
  if (B0.boots && !c.seated && !c.kneel) bBoots(c, B0.boots);
  return false;
};
/** a shawl over both shoulders, its ends down the front. Thick (Birbal's camel shawl): it covers the shoulders and the
 *  upper arms, one end hangs longer, two stripes and a fringe at each end. Thin (BShawl.thin, the poor man's cloth):
 *  narrow, short, plain. Squatting, it falls round the figure like a soft cone. */
const shawlShoulders = (c: BodyCtx, sh: BShawl) => {
  const { p, W, HH, u, light, thick, ow, tcx, chin, T } = c, sc = sh.col, bd = sh.border, fold = foldOf(sc), thin = !!sh.thin;
  const squat = !c.seated && c.hipY > c.sole - 0.62 * HH;
  const sl = c.seated ? clamp((c.hipY - 0.1 * HH - chin) / (1.1 * HH), 0.4, 1) : squat ? 0.9 : 1, Y = (k: number) => chin + k * HH * (k > 0.1 ? sl : 1);
  // the thin cloth sits OUT on the shoulders and leaves the neck and chest bare (hanging from under the chin it read
  // as a long grey beard)
  const out = thin ? 6 : 14, inn = thin ? 0.2 : 0.085, top = thin ? 0.2 : 0.05, top2 = thin ? 0.19 : 0.03;
  for (const s of [-1, 1]) {
    const L = thin ? (s < 0 ? 0.84 : 0.76) : s < 0 ? 1.16 : 1.0, wEnd = thin ? 0.15 : 0.27;
    const pts = spline([[tcx + s * top * W, chin - (thin ? 0.1 : 0.14) * HH], [tcx + s * (T.a + out * u), chin - 0.03 * HH], [tcx + s * (T.a + (out + 3) * u), Y(0.42)], [tcx + s * (T.a + (out - 5) * u), Y(L - 0.03)],
      [tcx + s * (T.a + (out - 5) * u - wEnd * W), Y(L)], [tcx + s * inn * W, Y(0.48)], [tcx + s * top2 * W, chin + 0.06 * HH]], 5, true);
    p.gradFill(pts, sc, thin ? clothShadow(sc) : mul(sc, SH_CLOTH), light, 0.25);
    p.clip(pts, () => {
      p.stroke(curve([tcx + s * 0.3 * W, chin - 0.04 * HH], [tcx + s * (T.a + 0.02 * W), Y(0.4)], [tcx + s * (T.a - 0.03 * W), Y(L - 0.1)], 8), 1.3 * u, fold);
      p.stroke(curve([tcx + s * 0.16 * W, chin + 0.02 * HH], [tcx + s * (T.a - 0.1 * W), Y(0.5)], [tcx + s * (T.a - 0.12 * W), Y(L - 0.08)], 8), 1.1 * u, fold);
      if (!thin) p.stroke(curve([tcx + s * 0.42 * W, chin - 0.0 * HH], [tcx + s * (T.a + 0.07 * W), Y(0.3)], [tcx + s * (T.a + 0.04 * W), Y(0.7)], 8), 1.1 * u, fold);
      if (bd) for (const dy of [0.06, 0.115]) p.stroke([[tcx + s * (T.a + 0.2 * W), Y(L - dy) - 0.03 * HH], [tcx + s * (T.a - 0.4 * W), Y(L - dy) + 0.01 * HH]], (dy < 0.1 ? 0.03 : 0.014) * HH, bd);
    });
    p.inkLine(pts, ow * 0.78, thick);
    const e0: P2 = [tcx + s * (T.a + (out - 5) * u - wEnd * W), Y(L)], e1: P2 = [tcx + s * (T.a + (out - 6) * u), Y(L - 0.03)];
    for (let i = 0; i < (thin ? 3 : 5); i++) { const q = lerp2(e0, e1, (i + 0.5) / (thin ? 3 : 5)); p.stroke([q, [q[0], q[1] + 5.5 * u]], 1.2 * u, bd ?? fold); }
  }
};
/** a plain cloth folded over one shoulder (the wearer's left, screen right), hanging to the waist: what an ordinary
 *  man carries in winter. No thread, no bundle, no marker of any trade. */
const shawlWrap = (c: BodyCtx, sh: BShawl) => {
  const { p, W, HH, u, light, thick, ow, tcx, chin, T } = c, sc = sh.col, fold = foldOf(sc);
  const x0 = tcx + 0.52 * T.a, hw = 0.085 * W, y0 = chin - 0.14 * HH, y1 = chin + (c.seated ? 0.5 : 0.7) * HH;
  const band = spline([[x0 - hw, y0], [x0 + hw + 3 * u, y0 + 0.02 * HH], [x0 + hw + 5 * u, y1 - 0.02 * HH], [x0 - hw + 3 * u, y1], [x0 - hw - 1 * u, (y0 + y1) / 2]], 4, true);
  p.gradFill(band, sc, clothShadow(sc), light, 0.3);
  p.clip(band, () => {
    p.stroke([[x0 + 0.01 * W, y0], [x0 + 0.03 * W, y1]], 1.2 * u, fold);
    if (sh.border) p.stroke([[x0 - 2 * hw, y1 - 0.05 * HH], [x0 + 2 * hw, y1 - 0.07 * HH]], 0.026 * HH, sh.border);
  });
  p.inkLine(band, ow * 0.7, thick);
  for (let i = 0; i < 4; i++) { const q = lerp2([x0 - hw + 3 * u, y1], [x0 + hw + 5 * u, y1 - 0.02 * HH], (i + 0.5) / 4); p.stroke([q, [q[0], q[1] + 4.5 * u]], 1.1 * u, sh.border ?? fold); }
};
/** a stitched winter quilt round the shoulders (front view). Standing: two broad panels to the thighs, open in front.
 *  Seated: one mound from the shoulders to the ground (the guest on the charpai), the hands come out of it. */
const quiltCape = (c: BodyCtx, sh: BShawl) => {
  const { p, W, HH, u, light, thick, ow, tcx, chin, T, sole } = c, sc = sh.col, st = sh.stitch ?? mix(sc, INK, 0.28), bd = sh.border;
  if (c.seated) {
    const m = spline([[tcx - 0.1 * W, chin - 0.14 * HH], [tcx - T.a - 16 * u, chin + 0.04 * HH], [tcx - 0.86 * W, sole - 0.42 * HH], [tcx - 1.0 * W, sole - 0.08 * HH], [tcx - 0.9 * W, sole + 0.01 * HH], [tcx, sole + 0.02 * HH],
      [tcx + 0.9 * W, sole + 0.01 * HH], [tcx + 1.0 * W, sole - 0.08 * HH], [tcx + 0.86 * W, sole - 0.42 * HH], [tcx + T.a + 16 * u, chin + 0.04 * HH], [tcx + 0.1 * W, chin - 0.14 * HH], [tcx, chin + 0.02 * HH]], 5, true);
    p.gradFill(m, sc, mul(sc, SH_CLOTH), light, 0.25);
    p.clip(m, () => {
      quiltField(p, tcx - 1.1 * W, chin - 0.2 * HH, tcx + 1.1 * W, sole + 0.05 * HH, u, st, 15, 1.1);
      if (bd) p.stroke(spline([[tcx - 1.05 * W, sole - 0.1 * HH], [tcx - 0.9 * W, sole - 0.03 * HH], [tcx, sole - 0.02 * HH], [tcx + 0.9 * W, sole - 0.03 * HH], [tcx + 1.05 * W, sole - 0.1 * HH]], 4), 0.07 * HH, bd);
      p.stroke(curve([tcx + 0.02 * W, chin + 0.02 * HH], [tcx + 0.1 * W, chin + 0.6 * HH], [tcx + 0.02 * W, sole], 10), 1.6 * u, INK);
    });
    p.inkRing(m, ow * 0.9, thick, 0.4);
    return;
  }
  const bot = chin + 1.24 * HH;
  for (const s of [-1, 1]) {
    const pts = spline([[tcx + s * 0.07 * W, chin - 0.14 * HH], [tcx + s * (T.a + 15 * u), chin + 0.0 * HH], [tcx + s * (T.a + 19 * u), chin + 0.62 * HH], [tcx + s * (T.a + 13 * u), bot],
      [tcx + s * 0.12 * W, bot + 0.03 * HH], [tcx + s * 0.085 * W, chin + 0.5 * HH], [tcx + s * 0.04 * W, chin + 0.06 * HH]], 5, true);
    p.gradFill(pts, sc, mul(sc, SH_CLOTH), light, 0.25);
    p.clip(pts, () => {
      quiltField(p, tcx - 1.2 * W, chin - 0.2 * HH, tcx + 1.2 * W, bot + 0.1 * HH, u, st, 15, 1.1);
      if (bd) { p.stroke([[tcx + s * 0.05 * W, chin + 0.06 * HH], [tcx + s * 0.09 * W, chin + 0.5 * HH], [tcx + s * 0.125 * W, bot + 0.03 * HH]], 0.045 * W, bd); p.stroke([[tcx + s * 0.1 * W, bot], [tcx + s * (T.a + 16 * u), bot - 0.03 * HH]], 0.05 * HH, bd); }
    });
    p.inkLine(pts, ow * 0.85, thick);
  }
};
/** a fur collar: a fluffy horseshoe round the neck and over both shoulders */
const furCollar = (c: BodyCtx, fur: string) => {
  const { p, W, HH, u, light, thick, ow, tcx, chin } = c, outer: P2[] = [], inner: P2[] = [];
  for (let i = 0; i <= 28; i++) {
    const a = rad(200 + (140 * i) / 28), bump = 1 + 0.06 * Math.sin(i * 2.6);
    outer.push([tcx + Math.cos(a) * 0.45 * W * bump, chin + 0.1 * HH + Math.sin(a) * 0.21 * HH * bump]);
    inner.push([tcx + Math.cos(a) * 0.29 * W, chin + 0.12 * HH + Math.sin(a) * 0.1 * HH]);
  }
  const ring = [...outer, ...inner.reverse()];
  p.gradFill(ring, fur, mul(fur, [0.82, 0.8, 0.88]), light, 0.3);
  p.clip(ring, () => { for (let i = 0; i < 16; i++) { const q = outer[Math.round((i / 15) * (outer.length - 1))]; p.arc(q[0] + (tcx - q[0]) * 0.16, q[1] + (chin - q[1]) * 0.2 + 3 * u, 2.6 * u, 2.2 * u, 180, 450, 1 * u, mul(fur, [0.72, 0.7, 0.78])); } });
  p.inkLine(ring, ow * 0.75, thick);
};
/** things of this film worn over the body, before the front arms (front view) */
/** Phalke's loop of film: round the back of the neck, both ends hanging down the chest, sprocket holes along the edges */
const filmLoop = (c: BodyCtx) => {
  const { p, W, HH, u, tcx, chin, torsoBot } = c, FILM = "#2e2a29", HOLE = "#e9e4d8";
  if (c.back) {
    // CAST-2 rear view: the loop lies across the back of the collar, both ends gone over the shoulders
    const pts = curve([tcx - 0.36 * W, chin + 0.06 * HH], [tcx, chin - 0.02 * HH], [tcx + 0.36 * W, chin + 0.06 * HH], 14);
    p.band(pts, FILM, 8 * u, 0.8 * u);
    for (const q of along(pts, 9, 0.06, 0.94)) for (const e of [-1, 1]) p.poly(rrect(q[0] - 0.9 * u, q[1] + e * 2.7 * u - 0.7 * u, q[0] + 0.9 * u, q[1] + e * 2.7 * u + 0.7 * u, 0.3 * u), HOLE, 0);
    return;
  }
  for (const s of [-1, 1]) {
    const pts = curve([tcx + s * 0.22 * W, chin - 0.04 * HH], [tcx + s * 0.31 * W, chin + 0.3 * HH], [tcx + s * 0.25 * W, torsoBot - 0.1 * HH], 12);
    p.band(pts, FILM, 8 * u, 0.8 * u);
    for (const q of along(pts, 9, 0.06, 0.96)) {
      for (const e of [-1, 1]) p.poly(rrect(q[0] + e * 2.7 * u - 0.7 * u, q[1] - 0.9 * u, q[0] + e * 2.7 * u + 0.7 * u, q[1] + 0.9 * u, 0.3 * u), HOLE, 0);
      p.stroke([[q[0] - 1.6 * u, q[1] + 2.2 * u], [q[0] + 1.6 * u, q[1] + 2.2 * u]], 0.6 * u, "#6a625c");
    }
  }
};
/** CAST-2: the next cook's open collar: a V of skin under the chin, black curls of chest hair spilling over its edges */
const chestHair = (c: BodyCtx) => {
  const { p, u, HH, tcx, chin, T, skin } = c, y0 = chin - 0.01 * HH, w = 0.26 * T.a, y1 = chin + 0.27 * HH;
  const v: P2[] = [[tcx - w, y0], [tcx + w, y0], [tcx + 1.5 * u, y1], [tcx - 1.5 * u, y1]];
  p.poly(v, mix(skin, INK, 0.12), 0);
  p.stroke([[tcx - w, y0], [tcx - 1.5 * u, y1]], 1.4 * u, INK); p.stroke([[tcx + w, y0], [tcx + 1.5 * u, y1]], 1.4 * u, INK);
  for (let i = 0; i < 14; i++) {
    const f = (i * 0.618) % 1, y = y0 + 2 * u + (y1 - y0 - 5 * u) * ((i * 0.37) % 1), hw = w * (1 - (y - y0) / (y1 - y0)) + 2 * u;
    const x = tcx + (f * 2 - 1) * hw;
    p.arc(x, y, 2.8 * u, 2.2 * u, 200 + 40 * f, 470 + 40 * f, 1.3 * u, INK);
  }
};
const bOver = (c: BodyCtx, B0: BDress) => {
  if (B0.hairy && !c.back) chestHair(c);
  if (B0.film) filmLoop(c);
  if (B0.coat?.fur) furCollar(c, B0.coat.fur);
  for (const sh of [B0.shawl, B0.shawl2]) {
    if (!sh) continue;
    if (sh.k === "shoulders") shawlShoulders(c, sh);
    else if (sh.k === "wrap") shawlWrap(c, sh);
    else if (sh.k === "quilt") quiltCape(c, sh);
  }
};

// ---------------- the profile (toon.ts SideDress hook) ----------------
/** toon.ts SideCtx (kept structural here: dress.ts must not import toon.ts) */
export type BSideCtx = { p: Pen; o: Outfit; W: number; HH: number; u: number; light: number; thick: number; ow: number; seed: number; skin: string;
  tcx: number; T: Blob; tp: P2[]; chin: number; torsoBot: number; hipY: number; sole: number; knees: P2[]; ankles: P2[]; mode: string; lean: number };
/** inside the profile torso's clip: the coat's pattern and front edge, pearls, the thin chest wrap, today's shirt */
const bSideTorso = (c: BSideCtx, B0: BDress): boolean => {
  const { p, o, W, HH, u, light, tcx, T, chin, torsoBot } = c, K = B0.coat, col = o.jacket;
  if (B0.wc) {
    // the waistcoat in profile: the front edge a little behind the chest line, the striped shirt showing in front of it
    const w = B0.wc, bot = torsoBot + 20, ex = tcx + 0.5 * T.a;
    if (w.stripe) for (let x = tcx - W; x < tcx + W; x += 5.5 * u) p.stroke([[x, chin - 0.3 * HH], [x, bot]], 1.1 * u, w.stripe);
    const pan: P2[] = [[tcx - 1.3 * W, chin - 0.3 * HH], [tcx + 0.2 * T.a, chin - 0.3 * HH], [tcx + 0.35 * T.a, chin + 0.02 * HH], [ex, chin + 0.36 * HH], [ex + 0.04 * T.a, bot], [tcx - 1.3 * W, bot]];
    p.gradFill(pan, w.col, shadowOf(w.col), light, 0.3);
    p.stroke([[tcx + 0.35 * T.a, chin + 0.02 * HH], [ex, chin + 0.36 * HH], [ex + 0.04 * T.a, bot]], 1.1 * u, mix(w.col, WHITE, 0.3));
    for (let i = 0; i < 3; i++) { const y = chin + (0.42 + i * 0.1) * HH; p.dot(ex - 1.8 * u, y, 1.9 * u, INK); p.dot(ex - 1.8 * u, y, 1.3 * u, "#c9c3b4"); }
    return true;
  }
  if (B0.check) {
    checkField(p, tcx - W, chin - 0.3 * HH, tcx + W, torsoBot + 20, u, B0.check);
    p.poly([[tcx + 0.55 * T.a, chin + 0.07 * HH], [tcx + 0.05 * T.a, chin - 0.04 * HH], [tcx + 0.2 * T.a, chin + 0.1 * HH]], mix(col, WHITE, 0.35), 1.2 * u);
    for (let i = 0; i < 3; i++) { const y = chin + (0.2 + i * 0.2) * HH; p.dot(tcx + 0.8 * T.a, y, 2.2 * u, INK); p.dot(tcx + 0.8 * T.a, y, 1.5 * u, "#f4f1ea"); }
    const yW = torsoBot - 0.13 * HH, low = o.pants;
    p.gradFill([[tcx - W, yW], [tcx + W, yW], [tcx + W, torsoBot + 20], [tcx - W, torsoBot + 20]], low, mul(low, SH_CLOTH), light, 0.3);
    p.band([[tcx - W, yW], [tcx + W, yW]], "#3a2c28", 0.04 * HH, 0.5 * u);
    return true;
  }
  if (K) {
    if (K.quilt) quiltField(p, tcx - W, chin - 0.3 * HH, tcx + W, torsoBot + 20, u, K.quilt);
    if (K.sprigs) sprigField(p, tcx - W + 2 * u, chin - 0.13 * HH, tcx + W, torsoBot + 20, u, K.sprigs);
    const e = curve([tcx + 0.2 * T.a, chin - 0.07 * HH], [tcx + 0.72 * T.a, chin + 0.24 * HH], [tcx + 0.46 * T.a, torsoBot - 0.24 * HH], 10);
    if (K.edge) p.stroke(e, 3 * u, K.edge); else p.stroke(e, 1.5 * u, mix(col, INK, 0.32));
  }
  if (B0.pearls) for (const [dy, wk] of (B0.pearls > 1 ? [[0.2, 0.8], [0.34, 0.86]] : [[0.2, 0.8]]) as [number, number][])
    gems(p, along(curve([tcx - 0.3 * T.a, chin], [tcx + 0.55 * T.a, chin + dy * HH], [tcx + wk * T.a, chin + 0.02 * HH], 10), 9, 0.05, 0.95), 1.9 * u, [PEARL], 0.6 * u);
  return true;
};
/** over the profile body (before the near arm): ankle boots, the coat's skirt and sash, the shawls and the quilt */
const bSideOver = (c: BSideCtx, B0: BDress) => {
  const { p, o, W, HH, u, light, thick, ow, tcx, T, chin, torsoBot, hipY, sole, knees, ankles, lean, mode } = c, K = B0.coat, col = o.jacket;
  const r0 = p.rot, Rot = (q: P2): P2 => (lean ? rotPts([q], rad(lean), 300, hipY)[0] : q);
  const upright = mode !== "kneel" && mode !== "ride" && mode !== "swing";
  // the legs are not leaned: boots, hem and sash ends are drawn in the card's own frame
  p.rot = null;
  if (B0.boots && upright) ankles.forEach((an, i) => {
    const kn = knees[i] ?? [an[0], an[1] - 100], dx = kn[0] - an[0], dy = kn[1] - an[1], l = Math.hypot(dx, dy) || 1, near = i === ankles.length - 1;
    const A: P2 = [an[0] + (dx / l) * 0.17 * HH, an[1] + (dy / l) * 0.17 * HH], bc = near ? B0.boots! : mul(B0.boots!, [0.8, 0.78, 0.84]);
    p.stroke([A, [an[0], an[1] - 1 * u]], 12 * u, INK); p.stroke([A, [an[0], an[1] - 1 * u]], 9.2 * u, bc);
    p.stroke([[A[0] - 4 * u, A[1] + 1 * u], [A[0] + 4 * u, A[1] + 1 * u]], 2.2 * u, mix(bc, WHITE, 0.3));
  });
  if (K && upright) {
    const y0 = torsoBot - 0.3 * HH, hem = sole - K.hem * HH, hip: P2 = [300, hipY], big = bBig(o);
    const xAt = (i: number) => {
      const kn = knees[i], an = ankles[i];
      if (hem <= kn[1]) return hip[0] + (kn[0] - hip[0]) * clamp((hem - hip[1]) / Math.max(1, kn[1] - hip[1]), 0, 1);
      return kn[0] + (an[0] - kn[0]) * clamp((hem - kn[1]) / Math.max(1, an[1] - kn[1]), 0, 1);
    };
    const xs = ankles.map((_, i) => xAt(i)), len = clamp((hem - y0) / HH, 0.3, 2), m = (0.13 + 0.09 * len) * W * big * (K.flare ? K.flare / 0.6 : 1);
    const fwd = Math.max(...xs, 300 + 0.1 * W) + m, back = Math.min(...xs, 300 - 0.06 * W) - m;
    const TL = Rot([tcx - 0.32 * W, y0]), TR = Rot([tcx + 0.34 * W, y0]);
    const sk = spline([TL, TR, [fwd + 0.03 * W, hem - 0.07 * HH * Math.min(1, len)], [fwd, hem], [back, hem + 0.01 * HH], [back - 0.03 * W, hem - 0.08 * HH * Math.min(1, len)]], 4, true);
    p.gradFill(sk, col, shadowOf(col), light);
    p.clip(sk, () => {
      const dk = foldOf(col), mx = (fwd + back) / 2, hw = (fwd - back) / 2;
      if (K.quilt) quiltField(p, back - 0.2 * W, Math.min(TL[1], TR[1]) - 10, fwd + 0.2 * W, hem + 0.05 * HH, u, K.quilt);
      else for (let i = -2; i <= 3; i++) p.stroke([Rot([tcx + i * 0.06 * W, y0 + 0.05 * HH]), [mx + (i - 0.5) * 0.36 * hw, hem]], 1.2 * u, dk);
      if (K.sprigs) sprigField(p, back - 0.2 * W, Math.min(TL[1], TR[1]) + 0.1 * HH, fwd + 0.2 * W, hem + 0.05 * HH, u, K.sprigs);
      const e0 = Rot([tcx + 0.2 * W, y0]), e1: P2 = [fwd - 0.2 * hw, hem + 0.02 * HH];
      if (K.edge) p.stroke([e0, e1], 3 * u, K.edge); else p.stroke([e0, e1], 1.4 * u, mix(col, INK, 0.3));
      if (K.hemBand) { p.stroke([[back - 0.3 * W, hem - 0.03 * HH], [fwd + 0.3 * W, hem - 0.035 * HH]], 0.058 * HH, K.hemBand); p.stroke([[back - 0.3 * W, hem - 0.062 * HH], [fwd + 0.3 * W, hem - 0.067 * HH]], 0.9 * u, mix(col, INK, 0.45)); }
    });
    p.inkRing(sk, ow * 0.9, thick, 0.4);
    const S = K.sash;
    if (S) {
      const a0 = Rot([tcx - 0.335 * W, y0 + 0.025 * HH]), a1 = Rot([tcx + 0.355 * W, y0 + 0.025 * HH]), tipC = S.ends ?? mul(S.col, [0.7, 0.68, 0.74]);
      const front = (S.knot ?? "side") === "front", kq = Rot([tcx + (front ? 0.31 : 0.05) * W, y0 + 0.03 * HH]), L = (front ? 0.6 : 0.3) * HH;
      for (const [dx, k] of [[-0.025, 1], [0.045, 0.84]] as [number, number][]) {
        const x0 = kq[0] + dx * W, e: P2[] = [[x0 - 0.04 * W, kq[1]], [x0 + 0.04 * W, kq[1]], [x0 + 0.06 * W, kq[1] + L * k], [x0 - 0.04 * W, kq[1] + L * k + 0.012 * HH]];
        p.gradFill(e, S.col, mul(S.col, SH_CLOTH), light, 0.3);
        if (S.ends) p.clip(e, () => { for (const t of [0.8, 0.9]) p.stroke([[x0 - 0.08 * W, kq[1] + t * L * k], [x0 + 0.1 * W, kq[1] + t * L * k]], 1.6 * u, tipC); });
        p.inkLine(e, ow * 0.5, thick);
        if (S.ends) for (let i = 0; i < 4; i++) { const x = x0 - 0.035 * W + (0.09 * W * (i + 0.5)) / 4; p.stroke([[x, kq[1] + L * k + 0.004 * HH], [x, kq[1] + L * k + 0.036 * HH]], 1.4 * u, tipC); }
      }
      p.band([a0, a1], S.col, 0.085 * HH, 0.9 * u);
      p.stroke([[a0[0], a0[1] - 0.02 * HH], [a1[0], a1[1] - 0.02 * HH]], 1.1 * u, tipC);
      p.ell(kq[0], kq[1], 6 * u, 5 * u, S.col, 1.1 * u);
    }
  }
  p.rot = r0;
  if (K?.fur) {
    const f = spline([[tcx - 0.9 * T.a, chin - 0.02 * HH], [tcx - 0.2 * T.a, chin - 0.1 * HH], [tcx + 0.75 * T.a, chin - 0.03 * HH], [tcx + 0.9 * T.a, chin + 0.1 * HH], [tcx + 0.1 * T.a, chin + 0.17 * HH], [tcx - 0.95 * T.a, chin + 0.12 * HH]], 5, true);
    p.gradFill(f, K.fur, mul(K.fur, [0.82, 0.8, 0.88]), light, 0.3);
    p.clip(f, () => { for (let i = 0; i < 7; i++) p.arc(tcx - 0.8 * T.a + i * 0.27 * T.a, chin + 0.05 * HH, 2.6 * u, 2.2 * u, 180, 450, 1 * u, mul(K.fur!, [0.72, 0.7, 0.78])); });
    p.inkLine(f, ow * 0.75, thick);
  }
  for (const sh of [B0.shawl, B0.shawl2]) {
    if (!sh) continue;
    const sc = sh.col, fold = foldOf(sc), bd = sh.border;
    if (sh.k === "shoulders") {
      // over the near shoulder: down the back to the hips, the front end hanging to the thigh (thin: smaller, lighter)
      const g = sh.thin ? 0.78 : 1, o2 = sh.thin ? 4 : 10;
      const pts = spline([[tcx + 0.5 * T.a, chin - 0.13 * HH], [tcx - 0.25 * T.a, chin - 0.17 * HH], [tcx - T.a - o2 * u, chin + 0.05 * HH], [tcx - T.a - (o2 - 1) * u, chin + 0.58 * g * HH], [tcx - 0.35 * T.a, chin + 0.72 * g * HH],
        [tcx + 0.4 * T.a, chin + 0.68 * g * HH], [tcx + T.a + 0 * u, chin + 0.99 * g * HH], [tcx + T.a + o2 * u, chin + 0.92 * g * HH], [tcx + T.a + (o2 - 1) * u, chin + 0.1 * HH]], 5, true);
      p.gradFill(pts, sc, sh.thin ? clothShadow(sc) : mul(sc, SH_CLOTH), light, 0.25);
      p.clip(pts, () => {
        p.stroke(curve([tcx + 0.3 * T.a, chin - 0.1 * HH], [tcx - 0.5 * T.a, chin + 0.25 * HH], [tcx - 0.7 * T.a, chin + 0.7 * HH], 8), 1.3 * u, fold);
        p.stroke(curve([tcx + 0.6 * T.a, chin - 0.06 * HH], [tcx + 0.62 * T.a, chin + 0.4 * HH], [tcx + 0.9 * T.a, chin + 0.95 * HH], 8), 1.2 * u, fold);
        if (bd) for (const dy of [0.05, 0.1]) p.stroke([[tcx + 0.5 * T.a, chin + (0.95 - dy) * g * HH], [tcx + T.a + 14 * u, chin + (0.9 - dy) * g * HH]], (dy < 0.08 ? 0.03 : 0.014) * HH, bd);
      });
      p.inkLine(pts, ow * 0.78, thick);
      for (let i = 0; i < 3; i++) { const q = lerp2([tcx + T.a + 0 * u, chin + 0.99 * g * HH], [tcx + T.a + (o2 - 1) * u, chin + 0.93 * g * HH], (i + 0.5) / 3); p.stroke([q, [q[0], q[1] + 5 * u]], 1.2 * u, bd ?? fold); }
    } else if (sh.k === "wrap") {
      // the cloth over the shoulder: a strip down the front of the chest, a shorter one down the back
      for (const [x0, x1, len] of [[-0.95, -0.35, 0.5], [0.2, 0.95, 0.68]] as [number, number, number][]) {
        const e = spline([[tcx + x0 * T.a, chin - 0.13 * HH], [tcx + x1 * T.a, chin - 0.13 * HH], [tcx + (x1 + 0.12) * T.a, chin + len * HH], [tcx + (x0 + 0.1) * T.a, chin + (len + 0.02) * HH]], 4, true);
        p.gradFill(e, sc, clothShadow(sc), light, 0.3);
        p.clip(e, () => { p.stroke([[tcx + (x0 + x1) * 0.5 * T.a, chin - 0.1 * HH], [tcx + ((x0 + x1) * 0.5 + 0.1) * T.a, chin + len * HH]], 1.1 * u, fold); if (bd) p.stroke([[tcx + (x0 - 0.2) * T.a, chin + (len - 0.06) * HH], [tcx + (x1 + 0.3) * T.a, chin + (len - 0.08) * HH]], 0.026 * HH, bd); });
        p.inkLine(e, ow * 0.7, thick);
      }
    } else if (sh.k === "quilt") {
      const st = sh.stitch ?? mix(sc, INK, 0.28), bot = chin + 1.26 * HH;
      const pts = spline([[tcx + 0.55 * T.a, chin - 0.13 * HH], [tcx - 0.3 * T.a, chin - 0.18 * HH], [tcx - T.a - 15 * u, chin + 0.06 * HH], [tcx - T.a - 22 * u, chin + 0.7 * HH], [tcx - T.a - 17 * u, bot],
        [tcx + 0.5 * T.a, bot + 0.03 * HH], [tcx + T.a + 9 * u, bot - 0.02 * HH], [tcx + T.a + 12 * u, chin + 0.5 * HH], [tcx + T.a + 9 * u, chin + 0.08 * HH]], 5, true);
      p.gradFill(pts, sc, mul(sc, SH_CLOTH), light, 0.25);
      p.clip(pts, () => {
        quiltField(p, tcx - 1.3 * W, chin - 0.25 * HH, tcx + 1.3 * W, bot + 0.1 * HH, u, st, 15, 1.1);
        if (bd) p.stroke([[tcx - T.a - 20 * u, bot - 0.01 * HH], [tcx + 0.5 * T.a, bot + 0.01 * HH], [tcx + T.a + 12 * u, bot - 0.04 * HH]], 0.05 * HH, bd);
      });
      p.inkLine(pts, ow * 0.85, thick);
    }
  }
};
/** the profile costume hook of this film (toon.ts SideDress): rcast.ts registers it. Outfits without tx.b are left to
 *  toon.ts (undefined = the generic profile, exactly as before). */
export const sideDressB = (stage: "torso" | "over", c: BSideCtx): boolean | void => {
  const B0 = xb(c.o);
  if (!B0) return;
  if (stage === "torso") return bSideTorso(c, B0);
  bSideOver(c, B0);
};

export { SH_CLOTH, SH_SKIN, cw, rrect, ellPts, spline, curve, lerp2 };
