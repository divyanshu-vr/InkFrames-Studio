// Scene module "gujarat" (shots 7, 8, 9): camera keys, lens (DOF), impact kicks and staging for these shots only.
// Owner edits stay in this file. Frames are first-take frames wrapped in F() (re-voice warp); voice-tied times come
// from the words (kit.W()). Views come from the sets' VIEWS (vp) or inline framings (vpv).
/* eslint-disable @typescript-eslint/no-unused-vars */
import { vp, vpv, rolled, between, F, Key, Dof, Kick, pushK, dolly, Shot } from "../camkit";
import { act, special, flameAt, cardPoint, W, M, after, ramp, dyn, N, NKEYS, WORDS_AT, Pose } from "./kit";
import { blob, Stage, CamInfo, Place, LEAD, q, viewOf, light2D } from "../cast";
import { Pen, Outfit, Expr, handPos, FrontOpts } from "../toon";
import { NARRATOR, folk, kid, dhaki, priest, courtier, king } from "../people";
import { GOD, ELEPHANT, EFFIGY, FOOT, CLOAK } from "../gods";
import * as FX from "../fxin";
import { FPS, clamp01, smooth, hh } from "../timing";
import type { ShotDef } from "../story";
import type { V3 } from "../sets/types";
import * as PAL from "../sets/palace";
import * as GW from "../sets/gwalior";
import * as AYO from "../sets/ayodhya";
import * as OCN from "../sets/ocean";
import * as POL from "../sets/pol";
import { drawToonFlame } from "./jain";

/** an extra punch-in (push of `punch` per frame for n frames from f0, soft edges) on top of a framing */
const punchAt = (s: (f: number) => Shot, f0: number, punch: number, n: number) => (f: number): Shot => {
  const a = s(f);
  return dolly(a.pos, a.look, pushK(f, f0, 0, punch, n), { fov: a.fov, roll: a.roll });
};
/** shot 9: the cut from the merchant's namaste to the books lands just before "new" */
const CUT9 = F(708);

export const CAMS: Record<number, Key[]> = {
  // GUJARAT: the lane holds (creeping in) through "Gujarat", then CUT into the shop (a 70 deg turn + 13 m dolly is a
  // reframe, not a glide): the merchant writes with a smile for 17 f, and the push punches in on his awe at "Lakshmi's"
  7: [
    { f: F(545), s: vp("pol", "lane_wide", F(545), 0.002) },
    { f: F(576), cut: true, s: punchAt(vp("pol", "shop_ms", F(576), 0.0022), F(593), 0.0055, 26) },
  ],
  // the ocean of milk: the bud surfaces ("goddess" 620), opens on Lakshmi ("wealth" 631); on "rose" (642) the flower
  // surges out of the milk and the lens rises with it (one key: the push never resets)
  8: [{ f: F(617), s: between(vp("ocean", "rise_a", F(617), 0.0022), vp("ocean", "rise_b", F(639), 0.0022, 0.005, 30), F(639), 21) }],
  // "so they worship" (694): namaste in the shop; cut to the open chopda on the desk before "new" (710)
  9: [
    { f: F(680), s: vp("pol", "shop_ms", F(680), 0.0025) },
    { f: CUT9, cut: true, s: vp("pol", "book_cu", CUT9, 0.003) },
  ],
};

export const DOF: Dof[] = [
  { f: F(545), cInf: 0 },
  { f: F(576), cInf: 11 },
  { f: F(617), cInf: 4 },
  { f: F(680), cInf: 11 },
  { f: CUT9, cInf: 13 },
];

export const KICKS: Kick[] = [
];

const shotPol = (id: number, t: number, f: number, cam: CamInfo, out: Stage) => {
  const w = W();
  const mp = M("pol", "merchant", [0, 0.25, -1.2]);
  const lak = id === 7 && after(t, w.lakshmis), worship = id === 9 && after(t, w.worship);
  // shot 7: writing in his book; on "Lakshmi's" he looks up in awe. Shot 9: palms together on "worship" (he is off
  // frame in the insert: his billboard would swing into its corner). No card base: the set has the gaddi and its
  // bolsters, and the card's own white bolster crossed behind him at elbow height (read as giant white arms)
  if (!(id === 9 && f >= CUT9)) act(out, cam, t, { o: N.gujarat, okey: "ngujarat", i: 80, p: mp, noBlob: true, swaps: id === 7 ? [w.lakshmis] : [w.worship],
    fo: { mode: "sit", pose: worship ? "namaste" : "sit", expr: id === 7 ? (lak ? "awe" : "smile") : worship ? "devotion" : "smile_closed" } });
  // the brass desk diya: an opaque ink-outlined cartoon flame at the wick (the HDR teardrop alone reads as a bare
  // orange bowl at phone size); the set keeps its glow and halo
  deskFlame(out, cam, t);
  if (lak) {
    // Lakshmi's night: a gold burst behind his head on the word, gold glints twinkle round him, and her picture in
    // the altar niche (beside his turban) glows
    const b0 = w.lakshmis - LEAD, g = ramp(t, b0, w.lakshmis + 0.3), bk = 1 - smooth((t - b0 - 0.3) / 0.3);
    if (bk > 0.01) FX.aura(out, [mp[0] - 0.3, mp[1] + 1.0, mp[2]], 1.6, t, { t0: b0, rise: 0.12, gain: 1.7 * bk, col: "#ffd27a", rays: 12, spin: 0.08, seed: 1 });
    FX.glitter(out, [mp[0] + 0.1, mp[1] + 1.05, mp[2] + 0.15], 0.8, 40, t, { seed: 7, col: "#ffd76a", gain: 2.6 * g, size: 0.26 * (0.5 + 0.5 * g), hz: 1.5 });
    const al = M("pol", "altar", [-5.28, 2.1, 0.45]);
    FX.aura(out, [al[0] + 0.12, al[1] - 0.05, al[2]], 1.3, t, { t0: w.lakshmis - LEAD, rise: 0.3, gain: 0.75, col: "#ffd27a", rays: 14 });
  }
  if (id === 9 && f >= CUT9) {
    // the insert: "brand new" -> a glint by the open chopda's swastik page (off the mark itself, toward the page's outer
    // corner); "books" -> one on the closed new chopda; a few small twinkles over the pages meanwhile
    const S = POL.polShopToWorld, OT = POL.POL_OT;
    const page = S(0.3, OT + 0.5, -1.04), corner = S(0.5, OT + 0.49, -1.08), cover = S(0.72, OT + 0.53, -0.94);
    FX.sparkle(out, page, 0.16, t, { t0: CUT9 / FPS + 0.03, dur: 0.55, gain: 3, col: "#fff0b0" });
    FX.sparkle(out, cover, 0.15, t, { t0: w.books - LEAD, dur: 0.55, gain: 3, col: "#ffe08a" });
    FX.glitter(out, corner, 0.13, 6, t, { seed: 19, col: "#ffe9a0", gain: 2.2, size: 0.04, hz: 1.4 });
  }
};

/** the desk diya's cartoon flame (~7 cm), nudged 2 cm toward the lens so the brass rim never clips it */
const deskFlame = (out: Stage, cam: CamInfo, t: number) => {
  const tip = POL.polDeskTip(), k = q((t * 2.3 + 0.37) % 1, 8), h = 0.07, ch = (144 / 122) * h;
  const dx = cam.pos.x - tip[0], dy = cam.pos.y - tip[1], dz = cam.pos.z - tip[2], d = Math.hypot(dx, dy, dz) || 1;
  out.fx.push({ key: `tflame|${k}`, cw: 96, ch: 144, draw: drawToonFlame(k), x: tip[0] + (dx / d) * 0.02, y: tip[1] - 0.004 + (66 / 144) * ch + (dy / d) * 0.02,
    z: tip[2] + (dz / d) * 0.02, w: (96 / 144) * ch, h: ch });
};

// ---- shot 8: Lakshmi rises from the ocean of milk (Gaja Lakshmi: two white elephants either side) ----
/** her prabhavali: an opaque gold ring with flame points and gems, ink-outlined (reads on the pale sky where a glow
 *  alone vanishes). Canvas 640; the band's outer edge (r 262 px) is the ring radius */
const RING_PX = 262;
const drawHaloRing = (p: Pen) => {
  const g = p.g, C = 320, R0 = 230, R1 = RING_PX, INK = "#241726", TAU = Math.PI * 2;
  g.lineJoin = "round";
  for (let i = 0; i < 30; i++) { // flame points (jwala) round the outside, their roots under the band
    const a = (i / 30) * TAU;
    g.save(); g.translate(C + Math.cos(a) * (R1 - 6), C + Math.sin(a) * (R1 - 6)); g.rotate(a);
    g.beginPath(); g.moveTo(-6, -15); g.quadraticCurveTo(14, -14, 36, 0); g.quadraticCurveTo(14, 14, -6, 15); g.closePath();
    g.fillStyle = i % 2 ? "#ffd65a" : "#ffb83a"; g.fill(); g.lineWidth = 6; g.strokeStyle = INK; g.stroke();
    g.restore();
  }
  g.beginPath(); g.arc(C, C, R1, 0, TAU); g.moveTo(C + R0, C); g.arc(C, C, R0, 0, TAU, true);
  g.fillStyle = "#f2b83c"; g.fill();
  g.beginPath(); g.arc(C, C, R1 - 9, 0, TAU); g.lineWidth = 7; g.strokeStyle = "#ffe08a"; g.stroke();   // lit top edge
  g.beginPath(); g.arc(C, C, R0 + 8, 0, TAU); g.lineWidth = 6; g.strokeStyle = "#c4841c"; g.stroke();   // inner bevel
  for (let i = 0; i < 16; i++) { // gems and pearls on the band
    const a = (i / 16) * TAU + 0.1, r = (R0 + R1) / 2, x = C + Math.cos(a) * r, y = C + Math.sin(a) * r;
    g.beginPath(); g.arc(x, y, i % 2 ? 6 : 8.5, 0, TAU); g.fillStyle = i % 2 ? "#fff3c4" : "#d4283a"; g.fill(); g.lineWidth = 3.5; g.strokeStyle = INK; g.stroke();
  }
  g.lineWidth = 8; g.strokeStyle = INK;
  g.beginPath(); g.arc(C, C, R1, 0, TAU); g.stroke();
  g.beginPath(); g.arc(C, C, R0, 0, TAU); g.stroke();
};

/** the point on the view ray through p at depth z (world), and the scale that keeps a card's screen size there */
const behindOnRay = (cam: CamInfo, p: V3, z: number): { p: V3; s: number } => {
  const C = cam.pos, s = (C.z - z) / Math.max(0.1, C.z - p[2]);
  return { p: [C.x + (p[0] - C.x) * s, C.y + (p[1] - C.y) * s, z], s };
};

// ---- the elephants' abhisheka: an arc of water from each kalash onto her crown ----
type P2 = [number, number];
/** one camera-facing card through the landing point: the 3D parabola (apex `lift` m above the chord's middle) is slid
 *  along the view rays onto that plane, so the drawn stream sits exactly on the screen path of the 3D arc */
const arcPour = (out: Stage, cam: CamInfo, from: V3, to: V3, t: number, t0: number, side: number, lift = 0.35) => {
  if (t < t0) return;
  const n = 28, C = cam.pos, R = cam.right;
  let fx = to[0] - C.x, fy = to[1] - C.y, fz = to[2] - C.z; const fl = Math.hypot(fx, fy, fz) || 1; fx /= fl; fy /= fl; fz /= fl;
  const ux = R.y * fz - R.z * fy, uy = R.z * fx - R.x * fz, uz = R.x * fy - R.y * fx; // up = right x fwd (as fxin)
  const uv: P2[] = [];
  for (let i = 0; i <= n; i++) {
    const u = i / n, x = from[0] + (to[0] - from[0]) * u, y = from[1] + (to[1] - from[1]) * u + 4 * lift * u * (1 - u), z = from[2] + (to[2] - from[2]) * u;
    const dx = x - C.x, dy = y - C.y, dz = z - C.z, s = fl / Math.max(0.1, dx * fx + dy * fy + dz * fz);
    const px = dx * s - fx * fl, py = dy * s - fy * fl, pz = dz * s - fz * fl;
    uv.push([px * R.x + py * R.y + pz * R.z, px * ux + py * uy + pz * uz]);
  }
  let x0 = 1e9, x1 = -1e9, y0 = 1e9, y1 = -1e9;
  for (const [a, b] of uv) { x0 = Math.min(x0, a); x1 = Math.max(x1, a); y0 = Math.min(y0, b); y1 = Math.max(y1, b); }
  const S = Math.max(x1 - x0, y1 - y0) / 0.8 + 0.3, cx = (x0 + x1) / 2, cy = (y0 + y1) / 2, CW = 1024, k = CW / S;
  const px: P2[] = uv.map(([a, b]) => [CW / 2 + (a - cx) * k, CW / 2 - (b - cy) * k]);
  const head = Math.min(1, Math.ceil(clamp01((t - t0) / 0.25) * 8) / 8), ph = Math.floor(t * 20) % 8;
  const key = `warc|${side}|${head}|${ph}|` + px.filter((_, i) => i % 4 === 0).map(([a, b]) => `${Math.round(a)},${Math.round(b)}`).join(";");
  out.fx.push({ key, cw: CW, ch: CW, draw: drawArc(px, 0.075 * k, 0.11 * k, 0.014 * k, head, ph), x: to[0] + R.x * cx + ux * cy, y: to[1] + R.y * cx + uy * cy,
    z: to[2] + R.z * cx + uz * cy, w: S, h: S, mode: "soft" });
};
const drawArc = (P: P2[], w0: number, w1: number, ink: number, head: number, ph: number) => (p: Pen) => {
  const g = p.g, n = P.length - 1, m = Math.max(2, Math.round(n * head)), L: P2[] = [], Rr: P2[] = [];
  for (let i = 0; i <= m; i++) {
    const a = P[Math.max(0, i - 1)], b = P[Math.min(n, i + 1)], dx = b[0] - a[0], dy = b[1] - a[1], l = Math.hypot(dx, dy) || 1;
    const hw = ((w0 + (w1 - w0) * (i / n)) / 2) * (1 + 0.12 * Math.sin(i * 1.7 + ph * 0.8)) * (i === m && head < 1 ? 0.5 : 1);
    L.push([P[i][0] - (dy / l) * hw, P[i][1] + (dx / l) * hw]); Rr.push([P[i][0] + (dy / l) * hw, P[i][1] - (dx / l) * hw]);
  }
  g.lineJoin = "round"; g.lineCap = "round";
  g.beginPath(); [...L, ...Rr.reverse()].forEach(([x, y], i) => (i ? g.lineTo(x, y) : g.moveTo(x, y))); g.closePath();
  g.fillStyle = "rgba(124,198,255,0.96)"; g.fill(); g.lineWidth = ink; g.strokeStyle = "rgba(30,84,160,1)"; g.stroke();
  // white ripple dashes running down the stream
  g.strokeStyle = "rgba(255,255,255,0.95)"; g.lineWidth = Math.max(3, w0 * 0.2);
  for (let i = 1 + (ph % 4); i < m - 1; i += 4) {
    const a = P[i], b = P[Math.min(m, i + 2)], dx = b[0] - a[0], dy = b[1] - a[1], l = Math.hypot(dx, dy) || 1, o = w0 * 0.18;
    g.beginPath(); g.moveTo(a[0] - (dy / l) * o, a[1] + (dx / l) * o); g.lineTo(b[0] - (dy / l) * o, b[1] + (dx / l) * o); g.stroke();
  }
  if (head >= 1) { // droplets bouncing off her crown
    const e = P[n], r = (i: number) => hh(i + ph * 7, 3);
    for (let i = 0; i < 7; i++) {
      const a = -Math.PI * (0.15 + 0.7 * r(i)), d = w1 * (0.8 + 1.6 * r(i + 20)), x = e[0] + Math.cos(a) * d, y = e[1] + Math.sin(a) * d * 0.8;
      g.beginPath(); g.arc(x, y, w0 * (0.16 + 0.14 * r(i + 40)), 0, Math.PI * 2); g.fillStyle = "rgba(150,212,255,0.98)"; g.fill(); g.lineWidth = ink * 0.7; g.strokeStyle = "rgba(30,84,160,1)"; g.stroke();
    }
  }
};

const LS = 1.5;   // Lakshmi's scale (~2.9 m: the goddess towers over the lotus; face ~9 % of the frame)
const ES = 1.4;   // elephants' scale (they stand ~6 m behind her, heads toward her)
const shotOcean = (t: number, cam: CamInfo, out: Stage) => {
  const T = OCN.oceanT(), L = OCN.lotusAt(t), lp = L.p;
  // revealed on "wealth" as the petals part (a warm flash in front of her covers the entrance)
  if (after(t, T.wealth)) {
    const woke = after(t, T.rose);
    act(out, cam, t, { o: GOD.lakshmi, okey: "lakshmi", i: 90, p: lp, s: LS, noBlob: true, swaps: [T.rose],
      fo: { pose: "bless", expr: woke ? "smile" : "serene", hold: "lotus", hold2: "coins", base: "lotus" } });
    const fk = (1 - smooth((t - (T.wealth - LEAD)) / 0.24)) ** 2;
    if (fk > 0.02) FX.aura(out, [lp[0], lp[1] + 1.4, lp[2] + 0.6], 3.2, t, { halo: true, rays: 0, gain: 2.2 * fk, col: "#ffe2a0" });
    // her gold halo ring hugging the head behind the crown (pops in with her, turns slowly; kept inside her raised
    // arms: wider, it hides the elephants' raised kalashes), a warm glow + slow rays behind it; wider on "rose"
    const big = ramp(t, T.rose - LEAD, T.rose + 0.45), pop = 0.7 + 0.3 * ramp(t, T.wealth - LEAD, T.wealth + 0.1);
    const rc: V3 = [lp[0], lp[1] + 2.28, lp[2] - 0.3], rs = ((2 * 0.52 * 320) / RING_PX) * pop;
    out.fx.push({ key: "lring", cw: 640, ch: 640, draw: drawHaloRing, x: rc[0], y: rc[1], z: rc[2], w: rs, h: rs, rot: 0.12 * t });
    // (the glow is slid back along the view ray to behind the elephants, scaled to keep its size on screen: in front
    // of them, the additive glow washed their raised trunks and kalashes to white)
    const ap = behindOnRay(cam, [lp[0], lp[1] + 2.25, lp[2] - 0.35], -7);
    FX.aura(out, ap.p, (1.9 + 0.4 * big) * ap.s, t, { t0: T.wealth - LEAD, rise: 0.3, halo: true, gain: 1.4 + 0.4 * big, col: "#ffd77a" });
    // gold coins pour from her lower right hand in a steady stream and pile up on the pod ("goddess of wealth")
    FX.coins(out, [lp[0] + 0.54, lp[1] + 1.18, lp[2] + 0.08], t, { t0: T.wealth - LEAD, t1: 99, rate: 26, spread: 0.12, up: 0.15, ground: lp[1] + 0.02, seed: 8, size: 0.2 });
  }
  // the Gaja elephants raise their kalashes on "rose" and pour over the lotus on "churning"
  for (const [k, side] of [["elephantL", -1], ["elephantR", 1]] as const) {
    const ep = M("ocean", k, [side * 3.0, 0.16, -6]);
    const tr = q(0.3 + 0.7 * ramp(t, T.rose - LEAD, T.rose + 0.75), 24);
    const pl = special(cam, `ele|${tr}`, ELEPHANT.card, (p) => ELEPHANT.draw(p, { trunk: tr }), ep[0], ep[1] + OCN.PAD_SURGE * L.surge, ep[2], ES, { mirror: side > 0 });
    out.places.push(pl);
    if (after(t, T.churning)) {
      // the water arcs from the kalash mouth onto her crown and shoulders
      const tip = ELEPHANT.pot(tr), tilt = clamp01((tr - 0.75) / 0.25) * (70 * Math.PI) / 180;
      const from = cardPoint(cam, pl, tip[0] + 10 + 45 * Math.sin(tilt), tip[1] - 52 - 45 * Math.cos(tilt), 640, 1125);
      if (after(t, T.wealth)) arcPour(out, cam, from, [side * 0.3, lp[1] + 2.3, lp[2] + 0.1], t, T.churning - LEAD, side);
    }
  }
};

export const stage = (shot: ShotDef, t: number, f: number, cam: CamInfo, out: Stage) => {
  if (shot.id === 8) shotOcean(t, cam, out); else shotPol(shot.id, t, f, cam, out);
};
