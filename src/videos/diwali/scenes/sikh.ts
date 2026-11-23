// Scene module "sikh" (shots 21, 22, 23): camera keys, lens (DOF), impact kicks and staging for these shots only.
// Owner edits stay in this file. Frames are first-take frames wrapped in F() (re-voice warp); voice-tied times come
// from the words (kit.W()). Views come from the sets' VIEWS (vp) or inline framings (vpv).
/* eslint-disable @typescript-eslint/no-unused-vars */
import { vp, vpv, rolled, between, F, Key, Dof, Kick } from "../camkit";
import { act, special, flameAt, cardPoint, W, M, after, ramp, dyn, N, NKEYS, WORDS_AT, Pose } from "./kit";
import { blob, Stage, CamInfo, Place, LEAD, q, viewOf, light2D, SU } from "../cast";
import { Pen, Outfit, Expr, handPos, handPosSide, FrontOpts, SideOpts, GOLD, mul } from "../toon";
import type { P2 } from "../toonbase";
import { NARRATOR, folk, kid, dhaki, priest, courtier, king } from "../people";
import { GOD, ELEPHANT, EFFIGY, FOOT, CLOAK } from "../gods";
import * as FX from "../fxin";
import { FPS, clamp01, smooth, hh, wt, wi } from "../timing";
import type { ShotDef } from "../story";
import type { V3 } from "../sets/types";
import * as PAL from "../sets/palace";
import * as GW from "../sets/gwalior";
import * as AYO from "../sets/ayodhya";
import * as OCN from "../sets/ocean";

/** one gentle push over the imprisoned kings, 1660 -> 1769 across the 22 / 23 boundary (no reset on "Told") */
const KINGS_PUSH = 0.0012;
/** the cut to the tassel MS: the procession is already walking on its first frame (no front-view frame, no pop) */
const WALK_CUT = F(1769);
export const CAMS: Record<number, Key[]> = {
  // SIKH: the Golden Temple, glide closer on "Bandi Chhor Divas" (1542)
  21: [
    { f: F(1518), s: vp("golden", "sarovar_wide", F(1518), 0.0015) },
    { f: F(1530), dur: 34, s: vp("golden", "temple_ms", F(1530), 0.0012) },
  ],
  // Gwalior: the fort, the gate opening on "freed" (1598), the imprisoned kings (1662)
  22: [
    { f: F(1574), s: vp("gwalior", "fort_wide", F(1574), 0.0015) },
    { f: F(1594), cut: true, s: vp("gwalior", "freed", F(1594), 0.002) },
    { f: F(1660), cut: true, s: vp("gwalior", "kings_ms", F(1660), KINGS_PUSH), sun: { az: 160, el: 12 } },
  ],
  // "Told only those holding his cloak could go" -> "a cloak with fifty-two tassels": they walk out. Cut to the front
  // kings holding their tassels (the cloak train above them), then crane back on "with fifty-two" to reveal the long
  // procession walking into the light at the gate. The low sun comes in through the gate (az ~53 = along +z here),
  // so the path of the kings is a sunlit strip through the shaded courtyard. Everything stays above the caption band.
  23: [
    // the SAME push as shot 22's last key (from 1660): shot 22 -> 23 has no cut on screen, so the framing must not reset
    { f: F(1706), s: vp("gwalior", "kings_ms", F(1660), KINGS_PUSH), sun: { az: 160, el: 12 } },
    { f: WALK_CUT, cut: true, s: vp("gwalior", "tassels_ms", WALK_CUT, 0.0018), sun: { az: 53, el: 11 } },
    { f: F(1787), dur: 38, s: vp("gwalior", "walkout", F(1787), 0.0012) },
  ],
};

export const DOF: Dof[] = [
  { f: F(1518), cInf: 0 },
  { f: F(1530), dur: 34, cInf: 5 },
  { f: F(1574), cInf: 0 },
  { f: F(1660), cInf: 10, focus: () => [0, 1.55, -8.6] },
  { f: F(1706), cInf: 10, focus: () => [0, 1.55, -8.6] },
  { f: F(1769), cInf: 9, focus: (f) => [-0.75, 1.4, -2.2 + walkD(f / FPS)] },
  { f: F(1787), dur: 38, cInf: 0 },
];

export const KICKS: Kick[] = [
];

/** story time the procession starts walking: just before "wore", or at the cut if that comes first */
const walk0 = () => Math.min(W().wore - 0.15, WALK_CUT / FPS);
/** metres the procession has walked at story time t */
const WALK_SPEED = 1.15;
const walkD = (t: number) => Math.max(0, t - walk0()) * WALK_SPEED;
/** the cloak train's card origin z (its first tassel pair sits over the last rank) */
const cloakZ = (d: number) => -3.2 - 25 * 0.82 - 0.6 + d;

// ---- held tassels: each king's cord runs from his hand up to the cloak's lower edge right above it ----
/** in-plane rotation + length of a camera-facing card that should run from a to b on screen (as fxin.beam) */
const span = (a: V3, b: V3, cam: CamInfo) => {
  const mx = (a[0] + b[0]) / 2, my = (a[1] + b[1]) / 2, mz = (a[2] + b[2]) / 2;
  let fx = mx - cam.pos.x, fy = my - cam.pos.y, fz = mz - cam.pos.z; const fl = Math.hypot(fx, fy, fz) || 1; fx /= fl; fy /= fl; fz /= fl;
  const rx = cam.right.x, ry = cam.right.y, rz = cam.right.z;
  const ux = ry * fz - rz * fy, uy = rz * fx - rx * fz, uz = rx * fy - ry * fx;
  const dx0 = b[0] - a[0], dy0 = b[1] - a[1], dz0 = b[2] - a[2];
  const dx = dx0 * rx + dy0 * ry + dz0 * rz, dy = dx0 * ux + dy0 * uy + dz0 * uz;
  return { mid: [mx, my, mz] as V3, rot: Math.atan2(dx, -dy), len: Math.hypot(dx, dy) };
};
const CORD = "#b8620e";
/** a thin saffron cord (8 x 256 px card: dark edges, warm core) */
const cordDraw = (p: Pen) => { const g = p.g; g.fillStyle = "#6e3208"; g.fillRect(0, 0, 8, 256); g.fillStyle = CORD; g.fillRect(2, 0, 4, 256); };
/** the tassel hanging from a king's hand: gold cap (its centre at canvas 32, 16) + a saffron tassel below (64 x 128 px) */
const tasselDraw = (sw: number, light: number) => (p: Pen) => {
  const tt: P2[] = [[21, 30], [43, 30], [54 + sw, 112], [10 + sw, 112]];
  p.gradFill(tt, "#f39c1f", mul("#f39c1f", [0.75, 0.7, 0.66]), light, 0.3); p.poly(tt, null, 4);
  for (let k = -2; k <= 2; k++) p.stroke([[32 + k * 4, 34], [32 + k * 8 + sw, 110]], 2.6, "#a8560a");
  p.ell(32, 18, 14, 12, GOLD, 4);
};
/** z of the point (x, y, z) on a line along +z that projects `off` metres to the screen right of `hand` (closed form in
 *  the plane through the hand facing the lens, like span()) */
const edgeZ = (cam: CamInfo, hand: V3, x: number, y: number, off: number) => {
  const hx = hand[0] - cam.pos.x, hy = hand[1] - cam.pos.y, hz = hand[2] - cam.pos.z, hl = Math.hypot(hx, hy, hz) || 1;
  const D = [hx / hl, hy / hl, hz / hl], R = [cam.right.x, cam.right.y, cam.right.z];
  const dH = hl, hR = hx * R[0] + hy * R[1] + hz * R[2] + off;
  const px = x - cam.pos.x, py = y - cam.pos.y, pz0 = -cam.pos.z;
  const A0 = px * R[0] + py * R[1] + pz0 * R[2], B0 = px * D[0] + py * D[1] + pz0 * D[2];
  const den = R[2] * dH - hR * D[2];
  return Math.abs(den) < 1e-6 ? hand[2] : (hR * B0 - A0 * dH) / den;
};
const tassel = (out: Stage, cam: CamInfo, hand: V3, edge: V3, t: number, i: number) => {
  // the cord (between the hand and the cloth, so it passes behind the king's own head where they overlap)
  const s = span(edge, hand, cam);
  if (s.len > 0.02) out.fx.push({ key: "kcord", cw: 8, ch: 256, draw: cordDraw, x: s.mid[0], y: s.mid[1], z: s.mid[2], w: 0.016, h: s.len, rot: s.rot, mode: "cut" });
  // the tassel in front of the hand (it hides the hand dot: the king grips the cap)
  const tx = cam.pos.x - hand[0], ty = cam.pos.y - hand[1], tz = cam.pos.z - hand[2], tl = Math.hypot(tx, ty, tz) || 1, k = 0.06 / tl;
  const sw = q(4 * Math.sin(t * 3.1 + i * 0.9), 2);
  out.fx.push({ key: `ktas|${sw}`, cw: 64, ch: 128, draw: tasselDraw(sw, light2D(cam, false)), x: hand[0] + tx * k, y: hand[1] - (64 - 16) * SU + ty * k, z: hand[2] + tz * k, w: 64 * SU, h: 128 * SU, mode: "cut" });
};

const shotGwalior = (id: number, t: number, cam: CamInfo, out: Stage, f: number, cutF: (k: number) => number) => {
  const w = W();
  // the gate-opening segment (camera inside the courtyard among the kings): the gate alone, the light pouring in
  if (id === 22 && f < cutF(2)) { if (after(t, w.freed)) FX.godRays(out, GW.LIGHT, 9, t, { t0: w.freed, gain: 1.2 }); return; }
  const t0 = walk0();
  const walkout = id === 23 && f >= cutF(1);   // after the cut: the two files walk out holding the cloak's tassels
  const d = walkout ? walkD(t) : 0;
  const sway = q((t * 0.7) % 1, 16);
  // the cloak train runs back over the two files from the light (no wearer); it faces the side camera. Its own tassels
  // are not drawn: every tassel is in a king's hand (tassel() below), so none dangles unheld over their heads.
  const cloak: Place | null = walkout ? special(cam, `cloak|${sway}|nt`, CLOAK.card, (p) => CLOAK.draw(p, { sway, tassels: false }), 0, 0.05, cloakZ(d), 1, { yaw: -Math.PI / 2, shadow: false }) : null;
  if (cloak) out.places.push(cloak);
  // the train's held-up line at every tassel x, two more past the front (where it rises toward the unseen wearer)
  const tas = CLOAK.tassels(sway, 28).near;
  for (let i = 0; i < 52; i++) {
    const file = i % 2, rank = Math.floor(i / 2);
    let p: V3 = GW.prisonSlot(i);
    if (walkout) p = [file ? 0.75 : -0.75, 0, -3.2 - rank * 0.82 + d]; // two files behind the gate, walking +z, 0.82 m apart
    const view = viewOf(cam, p[0], p[2], 0, 1), side = walkout && view.side;
    // front view (22 and 23 before the cut): sad on "kings", hopeful on "cloak" (hands joined: the cloak is not here yet)
    const hope = id === 23 && after(t, w.cloak + (i % 7) * 0.04);
    // side view walkers are beardless: a dark side-view beard under shut happy eyes reads as a screaming mouth
    const o = side ? { ...king(i, "rajput"), beard: undefined } : king(i, "rajput");
    const so: SideOpts = { mode: "walk", phase: q(((t - t0) * 1.4 + rank * 0.13) % 1, 30), arm: "tassel", hold: null, expr: after(t, w.tassels) ? "relief" : "smile", stride: view.fs, seed: (200 + i) % 7 + 1 };
    const pl = act(out, cam, t, {
      o, okey: side ? `krs${i % 26}` : `kr${i % 26}`, i: 200 + i, p,
      fo: { pose: hope ? "namaste" : "stand", expr: hope ? "relief" : after(t, w.kings52) ? "sad" : "neutral", side: file ? 1 : -1 },
      side, mirror: view.mirror, so,
    });
    if (cloak && side) {
      // his tassel: the cord runs from his hand up to the cloak's lower edge. The attach point is the spot on the edge
      // that sits right above the hand ON SCREEN (a touch ahead, so the cord clears his own turban): with the train
      // between the files and the lens up on the near side, the edge straight above in the world hides behind his head.
      const hp = handPosSide(o, so), hand = cardPoint(cam, pl, hp.near[0], hp.near[1]);
      const zc = edgeZ(cam, hand, cloak.x - 0.03, 1.5, 0.1 * (pl.mirror ? -1 : 1));
      const z = Math.min(hand[2] + 0.85, Math.max(hand[2] - 0.25, zc));
      const ex = Math.min(10500, Math.max(300, (z - cloak.z) / SU)), u = (ex - 300) / CLOAK.gap, j = Math.min(26, Math.floor(u)), fr = u - j;
      // the cloth's lower edge there: between the tassel points (cap - 112) plus the soft sag of the cloth between them
      const ey = tas[j][1] + (tas[j + 1][1] - tas[j][1]) * fr - 112 + 26 * Math.sin(Math.PI * fr) ** 2;
      tassel(out, cam, hand, cardPoint(cam, cloak, ex, ey, 0, 980), t, i);
    }
  }
  if (walkout) {
    // the light ahead of the kings (the Guru is never shown): a warm glow just ahead of the cloak's front, into the gate
    FX.godRays(out, GW.LIGHT, 9, t, { t0: w.freed, gain: 1.4 });
    FX.aura(out, [0, 2.3, -0.9 + d], 4.2, t, { col: "#fff0c8", gain: 1.3, rays: 20, spin: 0.02, seed: 2 });
    FX.aura(out, [0, 2.6, 1.4], 7.5, t, { col: "#ffe6b8", gain: 0.9, rays: 0 });
    FX.aura(out, [0, 2.7, -1.3], 3.4, t, { col: "#fff2d0", gain: 0.95, rays: 16, spin: 0.015, seed: 1 });   // the gate's mouth, ahead of the line
    // soft shafts of the low sun streaming in through the gate onto the path of the kings
    FX.beam(out, [0.4, 7.2, -0.2], [0.2, 0.4, -9.5], 3.6, t, cam, { col: "#ffe2b0", gain: 0.42 });
    FX.beam(out, [-1.2, 6.8, -0.2], [-1.6, 0.3, -8.0], 2.4, t, cam, { col: "#ffe9c4", gain: 0.3 });
    out.glows.push({ p: [0, 2.0, -1.0 + d], col: [1.6, 1.25, 0.8], r: 7 });
  }
};

/** Harmandir Sahib on Bandi Chhor Divas: a few soft gold-and-white fireworks behind the temple, one bursting on each of
 *  "Bandi", "Chhor" and "Divas" (reverent: slow willows and chrysanthemums, no crackle) */
/** a thin rising spark trail (no ball head: a white disc in the sky reads as a moon on the moonless night) */
const riseDraw = (p: Pen) => {
  const g = p.g, gr = g.createLinearGradient(0, 0, 0, 256);
  gr.addColorStop(0, "rgba(255,250,225,1)"); gr.addColorStop(0.12, "rgba(255,214,140,0.85)"); gr.addColorStop(1, "rgba(255,150,60,0)");
  g.fillStyle = gr; g.beginPath(); g.moveTo(14, 2); g.lineTo(18, 2); g.lineTo(17, 256); g.lineTo(15, 256); g.closePath(); g.fill();
};
const FW_RISE = 0.55;
/** one reverent firework that bursts at tb: a rising streak, a 2-frame star flash at the burst point (in place of the
 *  burst's white core disc), then the expanding burst from its 5th frame on (fxin.firework evaluated 0.15 s ahead) */
const fw = (out: Stage, p: V3, size: number, t: number, tb: number, o: FX.FireworkOpts) => {
  const a = t - (tb - FW_RISE);
  if (a < 0) return;
  if (t < tb) {
    const u = 1 - (1 - a / FW_RISE) ** 3, L = size * 0.32, y = p[1] - size * 0.9 * (1 - u);
    out.fx.push({ key: "fwRise", cw: 32, ch: 256, draw: riseDraw, x: p[0], y: y - L / 2, z: p[2], w: 0.6, h: L, mode: "add", gain: 2.6, yawOnly: true });
    return;
  }
  FX.sparkle(out, p, size * 0.42, t, { t0: tb - 0.04, dur: 0.1, col: "#fff2c8", gain: 4.5 });
  FX.firework(out, p, size, t + 0.15, tb - FW_RISE, { ...o, trail: false });
};
const shotGolden = (t: number, out: Stage) => {
  const b = wi("Bandi"), tb = wt("Bandi"), tc = wt("Chhor", b), td = wt("Divas", b);
  fw(out, [-11, 33, -40], 12, t, tb - LEAD, { type: "chrys", col: "#ffd24a", col2: "#ffffff", gain: 3.6 });
  fw(out, [12, 36, -42], 13, t, tc - LEAD, { type: "peony", col: "#ffe9a8", col2: "#ff9a2a", gain: 3.4, variant: 1 });
  fw(out, [-1, 47, -56], 15, t, td - LEAD, { type: "willow", col: "#ffcf6a", col2: "#ffffff", gain: 3.8, variant: 2 });
  fw(out, [9, 30, -38], 10, t, td + 0.45, { type: "ring", col: "#ffffff", col2: "#ffd24a", gain: 3.2, variant: 3 });
};

export const stage = (shot: ShotDef, t: number, f: number, cam: CamInfo, out: Stage) => {
  if (shot.id === 21) shotGolden(t, out);
  else shotGwalior(shot.id, t, cam, out, f, (k) => CAMS[shot.id][k]?.f ?? Infinity);
};
