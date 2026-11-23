// Scene module "bali" (shots 10, 11, 12, 13, 14, 15): camera keys, lens (DOF), impact kicks and staging for these shots only.
// Owner edits stay in this file. Frames are first-take frames wrapped in F() (re-voice warp); voice-tied times come
// from the words (kit.W()). Views come from the sets' VIEWS (vp) or inline framings (vpv).
//   10  the court: tilt down from the mandapa to King Bali, proud before his throne; cut in on "King Bali"; the boy (low)
//       shows "three steps" (three golden footprints pop up the stairs of the air beside him)
//   11  the boy, Bali pouring the water of the promise into his cupped hands, Shukracharya behind: facepalm on "promise"
//   12  the wink close-up; on "Vishnu" he turns blue, glows and grows x3 while the camera pulls back and tilts up
//   13  a: the first giant foot slams onto the plain on "earth"; b: the giant in the sky, the second foot bursts up
//       through the clouds on "sky"
//   14  Bali kneels in profile and bows, offering his head; the foot settles gently on it on "head"
//   15  he sinks below the earth, waving
/* eslint-disable @typescript-eslint/no-unused-vars */
import { vp, vpv, rolled, between, F, Key, Dof, Kick } from "../camkit";
import { act, special, flameAt, cardPoint, W, M, after, ramp, dyn, N, NKEYS, WORDS_AT, Pose } from "./kit";
import { blob, Stage, CamInfo, Place, LEAD, q, viewOf, light2D, lidAt, SU } from "../cast";
import { Pen, Outfit, Expr, handPos, FrontOpts, bodySide } from "../toon";
import { INK, GOLD, mul, mix, rad, spline, curve, ellPts, thickAngle, DEF_LIGHT, SH_CLOTH, SH_GOLD } from "../toonbase";
import type { P2 } from "../toonbase";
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

const SUN_FRONT = { az: 140, el: 26 }; // a higher sun for the court: short shadows, no blotches over the throne

export const CAMS: Record<number, Key[]> = {
  // BALI: the court (tilt down from the mandapa roof to the king), cut in on "King Bali" (799), the boy on "little boy" (834)
  10: [
    // the opening tilt: 53 f from the chhatri line down to the court (peak 25 px/f at 720p), settled before the 797 cut
    { f: F(740), s: between(vp("palace", "court_top", F(740), 0.0015), vp("palace", "court_wide", F(740), 0.0035), F(740), F(793) - F(740)), sun: SUN_FRONT },
    { f: F(797), cut: true, s: vp("palace", "bali_ms", F(797), 0.0022, 0.006, 22), sun: SUN_FRONT },
    { f: F(832), cut: true, s: vp("palace", "vamana_low", F(832), 0.0025, 0.006, 25), sun: { az: 145, el: 24 } },
  ],
  // "Luckily, Bali never broke a promise": the boy, Bali pouring, the guru behind (facepalm on "promise")
  11: [{ f: F(877), s: vp("palace", "promise_2s", F(877), 0.0021) }],
  // "Unluckily, the boy was Vishnu": the wink close-up, then on "Vishnu" (979) he grows: pull back + tilt up with him
  12: [
    { f: F(944), s: rolled(vpv({ pos: [1.05, 0.98, -0.95], look: [0.58, 0.92, -2.65], fov: 32 }, F(944), 0.0022, 0.006, 40), -0.04), sun: { az: 145, el: 12 } },
    // CUT 2 f before "Vishnu" to the wide, aimed low at the 1x boy (face mid-frame), then tilt up with him as he grows
    // x3 (18 f, ~17 px/f peak), settled 2 f before the cut to the plain
    { f: F(977), cut: true, s: between(vp("palace", "grow_low", F(977), 0.0012), vp("palace", "grow", F(977), 0.0012), F(977), 18), sun: { az: 145, el: 12 } },
  ],
  // "Two steps covered earth and sky": the plain (foot lands on "earth", 1016), cut up to the giant in the sky (1023)
  13: [
    { f: F(997), s: vp("palace", "foot_land", F(997), 0.0016) },
    { f: F(1023), cut: true, s: vp("palace", "giant_up", F(1023), 0.0016) },
  ],
  // "For the third, Bali offered his own head" (1078-1101): low profile, the foot comes down gently
  // (a sun from behind the lens' left shoulder lays a warm patch on the floor and Bali: 13a / 15 are golden, 14 was violet)
  14: [{ f: F(1051), s: vp("palace", "head_step", F(1051), 0.0019, 0.004, 30), sun: { az: 150, el: 18 } }],
  // "Now he lives below the earth" (1119-1147): tilt down with him as he sinks
  15: [
    { f: F(1119), s: vp("palace", "sink", F(1119), 0.0025) },
    { f: F(1127), dur: 26, s: vp("palace", "sink_low", F(1127), 0.0018) },
  ],
};

export const DOF: Dof[] = [
  { f: F(740), cInf: 0 },
  { f: F(797), cInf: 11 },
  { f: F(832), cInf: 12 },
  { f: F(877), cInf: 0 },   // the stream of water is an alpha card: sharp lens or it smears into the background
  { f: F(944), cInf: 14 },
  { f: F(977), cInf: 7 },
  { f: F(997), cInf: 0 },
  { f: F(1051), cInf: 9 },
  { f: F(1119), cInf: 10 },
];

/** impact: the first giant foot lands on "earth" (sets/palace.ts giantTimes). The second foot bursting up through the
 *  clouds on "sky" hits nothing, so it gets no kick */
export const KICKS: Kick[] = (() => {
  const g = PAL.giantTimes();
  return [[g.land, 1.6]];
})();

// ---------------- custom drawings ----------------
const PITAMBAR = "#f6c228";
/** the giant's leg: Trivikrama's blue FOOT (side view, gods.ts) under a long fall of yellow dhoti that runs `len` design
 *  units up out of the frame. card = [1000, 760 + len, 470, 745 + len] (anchor on the sole line, like FOOT.card) */
const LEG_LEN = 2600;
const legCard = (len = LEG_LEN): [number, number, number, number] => [1000, 760 + len, 470, 745 + len];
const legDraw = (len: number, light: number) => (p: Pen) => {
  const g = p.g;
  g.save(); g.translate(0, len);
  FOOT.draw(p, { view: "side", light });
  g.restore();
  // the dhoti column: hides the FOOT cloth's top edge, flares a little toward the knee, a few long folds
  const col: P2[] = [[298, len + 70], [302, len * 0.55], [290, 0], [604, 0], [596, len * 0.5], [590, len + 70]];
  p.gradFill(col, PITAMBAR, mul(PITAMBAR, SH_CLOTH), light, 0.3);
  p.clip(col, () => {
    for (let i = 0; i < 4; i++) { const x = 342 + i * 74; p.stroke(curve([x - 8, 0], [x + 10, len * 0.5], [x - 4, len + 70], 10), 7, mul(PITAMBAR, [0.8, 0.7, 0.5])); }
  });
  for (const side of [0, 1]) p.stroke(side ? [[604, -4], [596, len * 0.5], [590, len + 60]] : [[290, -4], [302, len * 0.55], [298, len + 60]], 15, INK);
};
/** Trivikrama's raised leg in 13b: a long tapered column of yellow dhoti (design width 440, length len; the hip at the
 *  bottom centre, the ankle at the top, buried in the cloud bank) with long folds and a red border down its front */
const raisedLeg = (len: number, light: number) => (p: Pen) => {
  // card 600 wide: the thigh 500 wide at the hip (bottom), the shin 250 at the ankle (top), a soft calf swell
  const y0 = 20, y1 = len + 20, ym = y0 + (y1 - y0) * 0.45;
  const L: P2[] = spline([[175, y0], [150, ym], [90, y1 - (y1 - y0) * 0.18], [50, y1]], 8), R: P2[] = spline([[425, y0], [470, ym], [525, y1 - (y1 - y0) * 0.18], [550, y1]], 8);
  const col: P2[] = [...L, ...R.slice().reverse()];
  p.gradFill(col, PITAMBAR, mul(PITAMBAR, SH_CLOTH), light, 0.3);
  p.clip(col, () => {
    for (let i = 0; i < 6; i++) { const xb = 110 + i * 76, xt = 200 + i * 40; p.stroke(curve([xt, y0], [xt + (xb - xt) * 0.4 + 16, (y0 + y1) / 2], [xb, y1], 12), 8, mul(PITAMBAR, [0.8, 0.7, 0.5])); }
    p.stroke(spline([[410, y0], [452, ym], [505, y1 - (y1 - y0) * 0.18], [528, y1]], 8), 7, GOLD);
  });
  p.stroke(L, 16, INK); p.stroke(R, 16, INK);
};
/** a little golden footprint (128 x 192): heel down, toes up, plum ink; mirror for the right foot */
const footprintDraw = (right: boolean) => (p: Pen) => {
  const g = p.g;
  g.save();
  if (right) { g.translate(128, 0); g.scale(-1, 1); }
  const sole = spline([[64, 60], [92, 74], [100, 104], [90, 132], [86, 160], [70, 182], [50, 180], [38, 160], [36, 130], [30, 100], [40, 72]], 5, true);
  p.poly(sole, GOLD, 9);
  p.clip(sole, () => { p.ell(56, 104, 16, 26, "#ffe9a0", 0); p.ell(58, 162, 13, 12, "#ffe9a0", 0); });
  for (const [x, y, r] of [[38, 52, 13], [60, 38, 11], [79, 38, 9.5], [95, 46, 8.5], [106, 60, 7.5]] as [number, number, number][]) p.ell(x, y, r, r * 1.12, GOLD, 7);
  g.restore();
};

// ---- the water of the promise: a parabolic stream from the jhari's spout into the boy's cupped hands ----
/** the stream in the card's own frame (canvas units): leaves the spout almost level, falls steeply into the hands */
const drawPour = (p: Pen, cw: number, ch: number, dir: number, k: number, fill: number, wS: number, wE: number, m: number) => {
  const g = p.g, N = 24, P: P2[] = [];
  for (let i = 0; i <= N; i++) {
    const u = (i / N) * fill, x = dir > 0 ? m + (cw - 2 * m) * u : cw - m - (cw - 2 * m) * u;
    P.push([x, m + (ch - 2 * m) * (0.22 * u + 0.78 * u * u)]);
  }
  const L: P2[] = [], R: P2[] = [];
  P.forEach(([x, y], i) => {
    const a = P[Math.max(0, i - 1)], b = P[Math.min(N, i + 1)], dx = b[0] - a[0], dy = b[1] - a[1], dl = Math.hypot(dx, dy) || 1;
    const wk = (wS + (wE - wS) * (i / N)) / 2;
    L.push([x - (dy / dl) * wk, y + (dx / dl) * wk]); R.push([x + (dy / dl) * wk, y - (dx / dl) * wk]);
  });
  g.beginPath(); [...L, ...R.reverse()].forEach(([x, y], i) => (i ? g.lineTo(x, y) : g.moveTo(x, y))); g.closePath();
  g.fillStyle = "rgba(140,198,236,0.93)"; g.fill(); g.lineWidth = Math.max(2, wS * 0.2); g.strokeStyle = "rgba(52,112,178,0.95)"; g.stroke();
  g.strokeStyle = "rgba(236,248,255,0.85)"; g.lineCap = "round"; g.lineWidth = Math.max(1.2, wS * 0.12);
  for (let i = (k % 4) + 2; i < N * fill - 2; i += 7) { const a = P[i], b = P[Math.min(N, i + 2)]; g.beginPath(); g.moveTo(a[0], a[1]); g.lineTo(b[0], b[1]); g.stroke(); }
};
const drawSplash = (p: Pen, k: number) => {
  const g = p.g, r = ((n: number) => () => { n = (n * 16807) % 2147483647; return (n - 1) / 2147483646; })(k * 5 + 2);
  g.fillStyle = "rgba(200,238,255,0.97)"; g.strokeStyle = "rgba(64,140,205,0.9)"; g.lineWidth = 3;
  g.beginPath(); g.moveTo(40, 120);
  for (let i = 0; i <= 8; i++) { const x = 40 + i * 22, y = 120 - (i % 2 ? 40 + r() * 30 : 12); g.lineTo(x, y); }
  g.lineTo(216, 120); g.closePath(); g.fill(); g.stroke();
  for (let i = 0; i < 6; i++) { g.beginPath(); g.arc(30 + r() * 196, 30 + r() * 50, 4 + r() * 4, 0, Math.PI * 2); g.fill(); g.stroke(); }
};
/** the pour, drawn on ONE screen-aligned card over the arc's bounding box and pulled `pull` m toward the lens (kept the
 *  same size on screen), so it lands IN FRONT of the cupped hands instead of slipping behind the boy's arm */
const pour = (out: Stage, from: V3, to: V3, t: number, cam: CamInfo, o: { t0: number; width?: number; pull?: number }) => {
  if (t < o.t0) return;
  const fill = Math.min(1, Math.ceil(clamp01((t - o.t0) / 0.2) * 6) / 6), k = Math.floor(t * 20 + 1e-4) % 8;
  const mid: V3 = [(from[0] + to[0]) / 2, (from[1] + to[1]) / 2, (from[2] + to[2]) / 2];
  let fx = mid[0] - cam.pos.x, fy = mid[1] - cam.pos.y, fz = mid[2] - cam.pos.z; const dM = Math.hypot(fx, fy, fz) || 1; fx /= dM; fy /= dM; fz /= dM;
  const rx = cam.right.x, ry = cam.right.y, rz = cam.right.z, ux = ry * fz - rz * fy, uy = rz * fx - rx * fz, uz = rx * fy - ry * fx;
  // both ends on the plane through the midpoint facing the lens (perspective-correct), in metres (a right, b up)
  const loc = (P: V3) => {
    const dx = P[0] - cam.pos.x, dy = P[1] - cam.pos.y, dz = P[2] - cam.pos.z, s = dM / (dx * fx + dy * fy + dz * fz);
    const qx = cam.pos.x + dx * s - mid[0], qy = cam.pos.y + dy * s - mid[1], qz = cam.pos.z + dz * s - mid[2];
    return [qx * rx + qy * ry + qz * rz, qx * ux + qy * uy + qz * uz];
  };
  const [a0, b0] = loc(from), [a1, b1] = loc(to), wd = o.width ?? 0.06, m = wd * 0.8;
  const W = Math.abs(a1 - a0) + 2 * m, H = Math.abs(b0 - b1) + 2 * m;
  const dir = a1 >= a0 ? 1 : -1, cw = 128, asp = Math.round(Math.min(4, Math.max(0.25, H / W)) * 20) / 20, ch = Math.round(cw * asp);
  const pxm = cw / W, ca = (a0 + a1) / 2, cb = (b0 + b1) / 2, pull = o.pull ?? 0.2, sc = (dM - pull) / dM;
  const cx = mid[0] + rx * ca + ux * cb, cy = mid[1] + ry * ca + uy * cb, cz = mid[2] + rz * ca + uz * cb;
  const px = cam.pos.x + (cx - cam.pos.x) * sc, py = cam.pos.y + (cy - cam.pos.y) * sc, pz = cam.pos.z + (cz - cam.pos.z) * sc;
  const wS = q(wd * pxm, 2), wE = q(wd * 0.7 * pxm, 2), mm = q(m * pxm, 2);
  out.fx.push({ key: `pour|${dir}|${asp}|${k}|${fill}|${wS}|${wE}|${mm}`, cw, ch, draw: (pp) => drawPour(pp, cw, ch, dir, k, fill, wS, wE, mm),
    x: px, y: py, z: pz, w: W * sc, h: ch / pxm * sc, mode: "soft" });
  if (fill >= 1) {
    // the splash in the cupped hands (also pulled toward the lens)
    const ks = Math.floor(t * 15 + 1e-4) % 4, sz = wd * 4.2, dT = Math.max(0.5, Math.hypot(to[0] - cam.pos.x, to[1] - cam.pos.y, to[2] - cam.pos.z)), ts = (dT - pull) / dT;
    out.fx.push({ key: `msplash|${ks}`, cw: 256, ch: 128, draw: (pp) => drawSplash(pp, ks), x: cam.pos.x + (to[0] - cam.pos.x) * ts, y: cam.pos.y + (to[1] + sz * 0.16 - cam.pos.y) * ts,
      z: cam.pos.z + (to[2] - cam.pos.z) * ts, w: sz * ts, h: sz * 0.5 * ts, mode: "soft" });
  }
};

// ---------------- staging ----------------
const shotPalace = (id: number, t: number, f: number, cam: CamInfo, out: Stage, cutF: (k: number) => number) => {
  const w = W();
  const vam = M("palace", "vamana", [0.58, 0, -2.65]);
  if (id <= 12) {
    // ---- the cast of the court ----
    const court = id === 10 && f < cutF(2);
    const bp: V3 = id === 10 ? M("palace", "baliThrone", PAL.atSeat(0, 0.3, 0.75)) : id === 11 ? [vam[0] - 0.78, 0, vam[2] + 0.12] : M("palace", "bali", [-0.62, 0, -2.5]);
    const sp: V3 = id === 10 ? M("palace", "shukraThrone", PAL.atSeat(-1.3, 0.3, 0.55)) : id === 11 ? M("palace", "shukra2", [-1.35, 0, -1.3]) : M("palace", "shukra", [-1.85, 0, -3.35]);
    if (court) for (let i = 0; i < 6; i++) {
      const p = M("palace", "c" + (i + 1), [-5 + i * 2, 0, 0]), pr = i >= 4;
      act(out, cam, t, { o: pr ? priest(i - 4) : courtier(i + 1), okey: `crt${i}`, i: 100 + i, p, fo: { pose: pr ? "namaste" : i === 1 ? "hips" : i === 0 ? "namaste" : "stand", expr: pr ? "serene" : i === 2 ? "proud" : "smile_closed", side: i % 2 ? 1 : -1 } });
    }
    // Bali: proud before his throne (10), pouring the water of the promise (11), grinning, then shocked on "Vishnu" (12)
    const pourK = id === 11 ? ramp(t, w.luckily - 0.1, w.luckily + 0.5) : 0;
    // (10) a raised hand on "promised" (the king gives his word: an oath, not a wave, so the hand holds still)
    const grant = id === 10 && after(t, w.promised);
    const bExpr: Expr = id === 10 ? (grant ? "grin" : "proud") : id === 11 ? "grin" : after(t, w.vishnu) ? "shock" : "grin";
    const bPose: Pose = id === 11 ? "pour" : id === 10 ? (grant ? "wave" : "hips") : "stand";
    const balPl = act(out, cam, t, { o: GOD.bali, okey: "bali", i: 110, p: bp, fo: { pose: bPose, hold: id === 11 ? "jhari" : null, k: grant ? 0.25 : q(pourK, 20), side: -1, expr: bExpr }, swaps: id === 12 ? [w.vishnu] : id === 10 ? [w.promised] : [] });
    // Vamana: little boy (umbrella + water pot); on "three" he raises a hand as three footprints pop up beside him;
    // the wink on "the boy"; blue, glowing and growing on "Vishnu"
    const blue = id === 12 && after(t, w.vishnu);
    const grow = id === 12 ? 1 + 2.05 * ramp(t, w.vishnu - LEAD, w.vishnu + 0.46) : 1;
    const three = id === 10 && after(t, w.three);
    const vexpr: Expr = id === 12 ? (after(t, w.vishnu) ? "confident" : after(t, w.boy) ? "wink" : "smile") : id === 11 ? "smile_closed" : three ? "grin" : "smile";
    const vfo: FrontOpts = id === 11 ? { pose: "cup", expr: vexpr, side: 1 }
      : three ? { pose: "wave", hold: null, hold2: "umbrella", k: 0, expr: vexpr, side: -1 }
      : { pose: "stand", hold: "umbrella", hold2: "kamandalu", expr: vexpr, side: 1 };
    const vamPl = court ? null : act(out, cam, t, { o: blue ? GOD.vamanaBlue : GOD.vamana, okey: blue ? "vamB" : "vam", i: 111, p: vam, s: grow, fo: vfo, swaps: id === 12 ? [w.boy, w.vishnu] : id === 10 ? [w.three] : [] });
    if (blue) {
      // the divine glow sits 2 m BEHIND him along the lens axis (Bali and the guru stand in front of it, unwashed) and
      // spans ~1.2x his height on screen: it rims him instead of fogging the frame
      const H = 1.3 * grow, cx = vam[0] - cam.pos.x, cy = vam[1] + 0.5 * H - cam.pos.y, cz = vam[2] - cam.pos.z, d = Math.hypot(cx, cy, cz) || 1, back = 2.0, kb = (d + back) / d;
      FX.aura(out, [cam.pos.x + cx * kb, cam.pos.y + cy * kb, cam.pos.z + cz * kb], 1.2 * H * kb, t, { t0: w.vishnu - LEAD, col: "#8fd0ff", gain: 0.6, halo: true });
      FX.glitter(out, [vam[0], vam[1] + 0.9 * grow, vam[2] + 0.05], 0.5 * grow, 10, t, { seed: 4, col: "#dff3ff" });
    }
    if (three) {
      // "three steps": golden footprints pop one by one up the air beside his raised hand (left, right, left)
      const pops = [w.three - LEAD, w.three + 0.2, w.three + 0.4];
      const right: V3 = [cam.right.x, 0, cam.right.z];
      pops.forEach((t0, k) => {
        const a = (t - t0) * FPS;
        if (a < 0) return;
        const s = a < 3 ? 0.35 + 0.3 * a : a < 5 ? 1.25 - 0.125 * (a - 3) : 1, size = 0.21 * s;
        // climbing from his raised hand up over his head like stairs (left, right, left)
        const d = 0.32 - 0.17 * k, y = 1.27 + 0.23 * k;
        const p: V3 = [vam[0] - right[0] * d, y, vam[2] - right[2] * d + 0.02];
        out.fx.push({ key: `fprint|${k % 2}`, cw: 128, ch: 192, draw: footprintDraw(k % 2 === 0), x: p[0], y: p[1], z: p[2], w: size * 0.667, h: size, mode: "cut", rot: (k % 2 ? 1 : -1) * 0.12 });
        if (a < 9) FX.sparkle(out, [p[0], p[1] + 0.05, p[2] + 0.02], 0.34, t, { seed: 7 + k, hz: 1.6, gain: 2.6 });
        FX.aura(out, [p[0], p[1], p[2] - 0.02], 0.34, t, { t0, col: "#ffd77a", gain: 0.7, rays: 0, rise: 0.12 });
      });
    }
    // Shukracharya: beside the throne (10), warning Bali (11) until the facepalm on "promise"; shocked on "Vishnu" (12)
    const palm = id === 11 && after(t, w.promise);
    const sExpr: Expr = id === 12 && after(t, w.vishnu) ? "shock" : palm ? "pained" : "stern";
    act(out, cam, t, { o: GOD.shukra, okey: "shukra", i: 112, p: sp, fo: { pose: palm ? "facepalm" : id === 11 ? "point" : "stand", expr: sExpr, side: id === 11 ? -1 : 1 }, swaps: id === 11 ? [w.promise] : id === 12 ? [w.vishnu] : [] });
    if (id === 11) {
      // the water of the promise: a clear stream from the jhari's spout into the boy's cupped hands
      const hpB = handPos(GOD.bali, { pose: "pour", hold: "jhari", k: q(pourK, 20), side: -1, light: light2D(cam, false), seed: (110 % 7) + 1 });
      const hpV = handPos(GOD.vamana, { pose: "cup", side: 1, light: light2D(cam, false), seed: (111 % 7) + 1 });
      if (hpB.tip && vamPl) pour(out, cardPoint(cam, balPl, hpB.tip[0], hpB.tip[1]), cardPoint(cam, vamPl, (hpV.L[0] + hpV.R[0]) / 2, (hpV.L[1] + hpV.R[1]) / 2 - 8), t, cam, { t0: w.luckily + 0.32, width: 0.05, pull: 0.2 });
    }
  } else if (id === 13) {
    const g = PAL.giantTimes();
    if (f < cutF(1)) {
      // 13a: the plain from the terrace: a shadow grows (from 1 s out, dark at the end), the giant blue foot slams down on
      // "earth": dust that shrinks away, jagged cracks, kick
      const L = PAL.STEP1, fall = clamp01((t - (g.land - 0.36)) / 0.36), h = 72 * (1 - fall * fall);
      const sh = clamp01((t - (g.land - 1.0)) / 1.0);
      const rx = cam.right.x, rz = cam.right.z, C: V3 = [L[0] + rx * 3.2, L[1], L[2] + rz * 3.2];
      if (sh > 0) { blob(out, C[0], C[1], C[2], 40 * (0.5 + 0.5 * sh), 0.45 + 0.8 * sh); blob(out, C[0], C[1], C[2], 26 * (0.4 + 0.6 * sh), 0.3 + 0.7 * sh * sh); }
      out.places.push(special(cam, "gleg13", legCard(), legDraw(LEG_LEN, light2D(cam, false)), L[0], L[1] + h, L[2], 9.5, { shadow: false }));
      // a low ring of smaller puffs round the sole and the big puff BEHIND the foot: the foot itself stays readable
      PAL.puffs(out, C, 38, t, g.land, { n: 18, dur: 1.4, spread: 0.5, lobe: 0.19, rise: 0.04, depth: 1, seed: 3 });
      PAL.puffs(out, [C[0], C[1] + 1, C[2] + 6], 22, t, g.land + 0.03, { dur: 1.1, seed: 5 });
      PAL.crackStar(out, [C[0], C[1], C[2] - 1], 15, t, g.land, { seed: 1, inner: 0.5 });
    } else {
      // 13b: the giant Trivikrama in the sky (four arms, serene), knees in a cloud belt; his raised leg (yellow dhoti)
      // runs from his hip up into the cloud bank right of his head, where the sole bursts through on "sky". Everything
      // here is SKY_K x nearer the lens than first laid out (less golden haze on the hero, same picture).
      const K = PAL.SKY_K, G = M("palace", "giant", PAL.GIANT), GS = 62 * K;
      act(out, cam, t, { o: GOD.vishnu, okey: "vishnu", i: 120, p: G, s: GS, fo: { pose: "stand", expr: after(t, g.sky) ? "confident" : "serene" }, swaps: [g.sky], noBlob: true, shadow: false });
      FX.aura(out, [G[0], G[1] + 92 * K, G[2] + 6 * K], 70 * K, t, { col: "#ffe2a0", gain: 0.55, rays: 22, spin: 0.01 });
      const S = PAL.STEP2, heel: V3 = [S[0], S[1] - 22 * K, S[2]];
      // the raised leg: an upright card hinged at his screen-right hip, 1 m behind his card, rolled to point at the heel
      // (where the heel's ray crosses the leg's plane), its top end buried in the bank
      {
        const hip = cardPoint(cam, { key: "", draw: () => {}, x: G[0], y: G[1], z: G[2], scale: GS }, 347, 668);
        let nx = cam.pos.x - hip[0], nz = cam.pos.z - hip[2]; const nl = Math.hypot(nx, nz) || 1; nx /= nl; nz /= nl;
        const H0: V3 = [hip[0] - nx, hip[1], hip[2] - nz];
        const dx0 = heel[0] - cam.pos.x, dy0 = heel[1] - cam.pos.y, dz0 = heel[2] - cam.pos.z;
        const lam = ((H0[0] - cam.pos.x) * nx + (H0[2] - cam.pos.z) * nz) / (dx0 * nx + dz0 * nz);
        const I: V3 = [cam.pos.x + dx0 * lam, cam.pos.y + dy0 * lam, cam.pos.z + dz0 * lam];
        const ddx = (I[0] - H0[0]) * nz - (I[2] - H0[2]) * nx, ddy = I[1] - H0[1], len = Math.hypot(ddx, ddy) * 1.04, ls = 9.8;
        const LU = Math.round(len / (SU * ls) / 20) * 20;
        out.places.push(special(cam, `gleg13b|${LU}`, [600, LU + 40, 300, LU + 20], raisedLeg(LU, light2D(cam, false)), H0[0], H0[1], H0[2], ls,
          { shadow: false, roll: -Math.atan2(ddx, ddy), yaw: Math.atan2(nx, nz), headV: 2 }));
      }
      // (the sole grows up out of the bank from its heel, hidden inside the bank, in 7 f, landing on "sky")
      const a = (t - g.cloud) * FPS;
      const k = a < -7 ? 0 : a < 0 ? 0.25 + 0.75 * smooth((a + 7) / 7) : a < 2 ? 1 + 0.06 * (a / 2) : a < 5 ? 1.06 - 0.06 * ((a - 2) / 3) : 1;
      if (k > 0) out.places.push(special(cam, "gsole13", FOOT.cardSole, (p) => FOOT.draw(p, { view: "sole", light: light2D(cam, false) }), heel[0], heel[1], heel[2], 22 * K * k, { shadow: false }));
      // the burst on "sky": big cloud puffs flung outward round the sole, all BEHIND it (the card hides what it covers)
      PAL.puffs(out, [S[0], S[1] - 19 * K, S[2] + 7 * K], 64 * K, t, g.cloud - 0.03, { n: 14, dur: 1.3, spread: 0.62, lobe: 0.2, rise: 0.12, depth: 0.45, col: PAL.DUST_SKY, seed: 7 });
      PAL.puffs(out, [S[0], S[1] - 20 * K, S[2] + 9 * K], 46 * K, t, g.cloud, { n: 9, dur: 1.0, spread: 0.5, lobe: 0.3, rise: 0.35, depth: 0.4, col: PAL.DUST_SKY, seed: 9 });
    }
  } else if (id === 14) {
    // Bali kneels in profile (wider card so the bowed crown is never clipped), bows from "offered" to "own", offering
    // his head; the giant foot (side view under its dhoti) comes down, hovers over the crown, and settles 2 f before "head"
    const kp = M("palace", "kneel", PAL.KNEEL);
    const bow = 0.12 + 0.88 * PAL.bowK(t), light = light2D(cam, false);
    const bExpr: Expr = after(t, w.head) ? "devotion" : "smile_closed";
    const lid = lidAt(t, 110, [w.head]);
    const kneel = special(cam, `baliK|${q(bow, 24)}|${bExpr}|${lid}|${light}`, [860, 1000, 300, 975],
      (p) => { bodySide(p, GOD.bali, { mode: "kneel", k: q(bow, 24), expr: bExpr, blink: lid, light, seed: (110 % 7) + 1 }); }, kp[0], kp[1], kp[2], 1, { headV: 0.47 });
    out.places.push(kneel);
    blob(out, kp[0] - 0.05, kp[1], kp[2], 1.35);
    // the crown of the bowed head (design point of the side kneel at full bow), the foot's sole centred over it
    const crown = cardPoint(cam, kneel, 560, 440, 300, 975);
    const s = 0.8, fy = PAL.footY(t, PAL.FOOT_TOUCH_SIDE);
    const off = 0.33 * s; // the sole's middle sits ~153 design units toe-side of the FOOT anchor; toes point screen-left
    const fx = crown[0] + cam.right.x * off, fz = crown[2] + cam.right.z * off;
    out.places.push(special(cam, "gleg14", legCard(2000), legDraw(2000, light2D(cam, true)), fx, kp[1] + fy, fz + 0.02, s, { shadow: false, mirror: true }));
    if (after(t, w.head)) FX.aura(out, [crown[0], kp[1] + PAL.FOOT_TOUCH_SIDE, crown[2] + 0.06], 0.62, t, { t0: w.head - LEAD, col: "#ffe2a0", gain: 1.0, rays: 10, rise: 0.25 });
  } else if (id === 15) {
    // "Now he lives below the earth": the same giant leg presses him down for a few frames on "Now", lifts away, and
    // he waves from the sinking slab (no foot over his head while he waves, nothing across his face)
    const kp = M("palace", "kneel", PAL.KNEEL);
    const y = PAL.sinkY(t), waving = t >= PAL.waveT() - LEAD;
    act(out, cam, t, { o: GOD.bali, okey: "bali", i: 110, p: [kp[0], kp[1] + y, kp[2]], fo: { pose: waving ? "wave" : "kneel_bow", expr: "smile_closed", k: q((t * 1.5) % 1, 12) }, swaps: [PAL.waveT()], noBlob: true });
    const fy = PAL.footY(t), s = 0.8, off = 0.33 * s;
    if (fy < 8) {
      let tx = cam.pos.x - kp[0], tz = cam.pos.z - kp[2]; const tl = Math.hypot(tx, tz) || 1; tx /= tl; tz /= tl;
      out.places.push(special(cam, "gleg15", legCard(2000), legDraw(2000, light2D(cam, true)), kp[0] + cam.right.x * off + tx * 0.06, kp[1] + fy, kp[2] + cam.right.z * off + tz * 0.06, s, { shadow: false, mirror: true }));
    }
  }
};

export const stage = (shot: ShotDef, t: number, f: number, cam: CamInfo, out: Stage) => {
  shotPalace(shot.id, t, f, cam, out, (k) => CAMS[shot.id][k]?.f ?? Infinity);
};
