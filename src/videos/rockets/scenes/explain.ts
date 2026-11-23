// SEQ EXPLAIN (shots 11-13, lines 13-15), staged by SCENE-B on SETS-WORLD's chart plate and kitchen (the sets animate
// themselves on the words: CHART_CUE / KITCHEN_CUE; FX-ROCKETS adds the mechanism on top: the pressure arrows, the
// "pfft", the whistle's jet with its x1-x2-x3 count, the paper cooker's scraps; ONE source per element):
//   11 HARD CUT 2 from the battle smoke's white: the smoke clears onto the engraved plate. "You see, in Europe, rockets
//      were fireworks: paper tubes." a slow push to both specimens; "And paper can only hold so much pressure." the
//      arrows push out, the paper bulges and BURSTS ON "only" ("pfft", the cap pops, it flops), held wide with room
//      round it; then ONE push and drift onto the IRON case's round end (a circle right of centre: a "lock" match).
//   12 THE shape-match dissolve: the tube end -> the cooker lid; the release lands on a near-hold on the whistle: it
//      lifts and SCREAMS three times (x1 x2 x3: the dal count) over "Ever heard a pressure cooker whistle? That blast
//      needs thick metal."; a glide takes in the paper "cooker" beside it: "A paper cooker would burst first." it swells
//      and bursts with a sad puff. (FACTCHECK §2: the whole pot holds the pressure; the whistle is a limiter, never a bomb.)
//   13 a short crossfade back to the plate: "Mysore's rockets were iron." the arrows hit the iron wall and bounce back;
//      "More pressure," the gauge swings into the red; "more push," a thrust arrow; "more distance." it shoots off the
//      chart along its range bar (Congreve's own numbers: paper ~600 yd, Indian iron ~1,000 yd), the camera easing out
//      along the trail.
import type { Key, Dof, Kick, Shot, ShotFn } from "../camkit";
import { withLens, runKeys, camBasis, v3 } from "../camkit";
import type { V3, View } from "../sets/types";
import { PT } from "./kit";
import { BEATS, shotById } from "../shots";
import type { ShotDef } from "../shots";
import type { Stage, CamInfo } from "../cast";
import { FPS, atIn, clamp01, smooth, hh } from "../timing";
import { push, hold, move } from "./shotkit";
import { matchInto, SHAPE_MATCH } from "../transit";
import { CHART_CUE, ironRocketAt } from "../sets/chart";
import { KITCHEN_CUE } from "../sets/kitchen";
import { pressureArrows, hissLines, puffs, steam, counterBadge } from "../fx2";
import { sparkle } from "../fxin";
import { whistle, paperBurst, puff, rocket, customPath, PAL } from "../rocketfx";
import type { Pen } from "../toon";
import { legs } from "./sceneb_kit";

const S11 = shotById(11), S12 = shotById(12), S13 = shotById(13);
const B = BEATS;
const F = (s: number) => Math.round(s * FPS);

// =====================================================================================================================
// THE CUES (moved before the first frame: deterministic module state the sets read every frame)
// =====================================================================================================================
/** the paper rocket starts to strain on "And paper" and BURSTS ON "only" (2 f lead): the burst is seen whole for 15 f
 *  before the shape-match push leaves for the iron case ("paper can only -- pfft -- hold so much pressure") */
CHART_CUE.swell = atIn(13, "paper", 2) - 0.12;
CHART_CUE.burst = atIn(13, "only") - 2 / FPS;
/** "more distance": the iron rocket leaps on the last "more" so its bar passes the paper's 600 and reaches 1,000 yd
 *  (f ~1597) and the rocket leaves the plate before the crossfade to 14a */
CHART_CUE.launch = atIn(15, "more", 3) - 0.05;
/** THE SHAPE MATCH, calm (main, round 2b: the circles only need to coincide, nothing has to fill the frame): a "lock"
 *  match instead of CAMERA's "fill" approach. The chart camera is never taken over (no approach push): it ends its own
 *  slow push with the iron tube's round end as a mid-size circle right of centre, seen from 15 deg above; through the
 *  8 f dissolve the kitchen lens is solved (transit.ts solveLock, dolly) to put the cooker LID on the same spot at the
 *  same size, with the same pitch (orient "match": both round ends seen from 15 deg above), then eases over 40 f onto
 *  shot 12's own slow push. (Round 2c: the circle is smaller and further right than in 2b, ~0.12 of the half-width
 *  at x ~0.5, so the burst can be held wide and still reach it calmly.) */
export const SHAPE_LOCK = matchInto(12, {
  kind: "lock", orient: "match", from: SHAPE_MATCH.from, fromR: SHAPE_MATCH.fromR, to: SHAPE_MATCH.to, toR: SHAPE_MATCH.toR,
  release: 40, flash: 0, sharp: true,
});

/** named times for SOUND (story seconds) */
export const SFX = {
  burst: CHART_CUE.burst, swell: CHART_CUE.swell,
  whistles: [KITCHEN_CUE.whistle, KITCHEN_CUE.blast, KITCHEN_CUE.metal], paperCooker: KITCHEN_CUE.burst,
  ironPressure: CHART_CUE.ironPressure, push: CHART_CUE.paperBar, launch: CHART_CUE.launch,
};

// =====================================================================================================================
// SHOT 11: the plate
// =====================================================================================================================
const PAPER = PT("chart", "paperRocket", [-0.38, 1.775, 0.1]), IRON = PT("chart", "ironRocket", [0.38, 1.705, 0.1]);
const CAP = PT("chart", "paperCap", [-0.38, 2.05, 0.1]);
/** the whole plate (just wider than VIEWS.chart), the two specimens, then a touch toward the paper one */
const FLASH_IN = 9;
/** the smoke clears: a whiteout decaying over the first frames after the cut (the battle's whiteout lands on it) */
const clearing = (f: number) => 0.5 * (1 - smooth((f - S11.a) / FLASH_IN));
/** the plate seen from EL11 deg above (so the iron case's round top end reads as a round end, like the cooker lid) */
const EL11 = (15 * Math.PI) / 180, PLATE_Z = 0.1;
const plateCam = (cx: number, cy: number, d: number): Shot =>
  ({ pos: [cx, cy + d * Math.sin(EL11), PLATE_Z + d * Math.cos(EL11)], look: [cx, cy, PLATE_Z], fov: 40 });
/** ONE camera from the cut to the dissolve (main, round 2c: the burst is the key beat and needs breathing room). The
 *  plate is held wide (3.79 m -> 3.70 m by the burst, aimed left of centre): Fig. 1, its popping cap, the puff and the
 *  flop stay inside the frame with >= 10 % margin through f1333 (the cap flies left and the case flops ~0.4 m left of
 *  its stick, chart.ts). Then ONE push (a log-space Hermite, 3.70 m -> 2.50 m at f1366, still moving through the
 *  dissolve) with ONE smoothstep drift right (62 f) onto the iron tube's round end: a circle right of centre where the
 *  lock match puts the cooker lid. (Planned in out/rockets/sceneb/s11plan.py: margins, the circle, px/f, %/f.) */
const C11a = S11.a - 4, BURST_F = F(CHART_CUE.burst);
const P11 = { d0: 3.786, db: 3.7, fb: BURST_F, dc: 2.505, fc: shotById(12).a + 1, k2f: 0.972, xs: BURST_F - 0.88, xe: BURST_F + 60.64,
  cxA: -0.3035, cxB: 0.1755, cyA: 1.88, cyB: 1.87 };
const LN11 = (f: number) => {
  const l0 = Math.log(P11.d0), lb = Math.log(P11.db), lc = Math.log(P11.dc), k1 = (lb - l0) / (P11.fb - C11a);
  if (f <= P11.fb) return l0 + k1 * (Math.max(f, C11a) - C11a);
  const T = P11.fc - P11.fb, k2 = (P11.k2f * (lc - lb)) / T;
  if (f >= P11.fc) return lc + k2 * (f - P11.fc);
  const u = (f - P11.fb) / T;
  return (2 * u ** 3 - 3 * u ** 2 + 1) * lb + (u ** 3 - 2 * u ** 2 + u) * T * k1 + (-2 * u ** 3 + 3 * u ** 2) * lc + (u ** 3 - u ** 2) * T * k2;
};
const cam11: ShotFn = withLens((f: number): Shot => {
  const w = smooth((f - P11.xs) / (P11.xe - P11.xs));
  return plateCam(P11.cxA + (P11.cxB - P11.cxA) * w, P11.cyA + (P11.cyB - P11.cyA) * w, Math.exp(LN11(f)));
}, (f) => (f < S11.a + FLASH_IN ? { flash: Math.max(0, clearing(f)) } : {}));

// =====================================================================================================================
// SHOT 12: the kitchen
// =====================================================================================================================
const LID = PT("kitchen", "cookerLid", [-0.17, 1.174, 0.31]), VENT = PT("kitchen", "steam", [-0.17, 1.253, 0.31]);
const PAPERC = PT("kitchen", "paperBurst", [0.17, 1.11, 0.31]);
/** the kitchen from 15 deg above at the dissolve (where the lock puts the lens: the lid right of centre, small: the
 *  kitchen wide, its side wall and window at the left), then
 *  ONE slow push to both pots from ~21 deg above (no pan between them: main, round 2b), spread over the whole shot and
 *  still easing through the dissolve into 13 (85 % of the way, both pots framed, by the paper cooker's burst) */
const kitCam = (cx: number, cy: number, d: number, el: number): Shot =>
  ({ pos: [cx, cy + d * Math.sin((el * Math.PI) / 180), LID[2] + d * Math.cos((el * Math.PI) / 180)], look: [cx, cy, LID[2]], fov: 40 });
const K12a = shotById(12).a - 6, K12b = S13.a + 8;
const T12 = { whistle: KITCHEN_CUE.whistle, blast: KITCHEN_CUE.blast, metal: KITCHEN_CUE.metal, paper: atIn(14, "paper"), burst: KITCHEN_CUE.burst };


// =====================================================================================================================
// SHOT 13: back on the plate
// =====================================================================================================================
const VI0: View = { pos: [0.3, 1.86, 1.78], look: [0.29, 1.74, 0.0], fov: 40 };
/** eased out along the trail: the bars and the yard scale above, the rocket leaving the top of the plate */
const VI1: View = { pos: [0.24, 2.05, 2.62], look: [0.23, 1.96, 0.0], fov: 40 };
const T13 = { iron: atIn(15, "iron"), pressure: CHART_CUE.ironPressure, push: atIn(15, "push"), launch: CHART_CUE.launch };
const PULL13 = F(T13.pressure) - 14, PULL13_DUR = 56;

export const CAMS: Record<number, Key[]> = {
  11: [{ f: S11.a, s: cam11 }],
  12: [{ f: S12.a, s: (f: number): Shot => {
    const u = Math.max(0, Math.min(1, (f - K12a) / (K12b - K12a))), e = 0.5 * u + 0.5 * smooth(u), k = Math.max(0, (f - K12b) / FPS);
    // the lid ~1/2 of the half-width right of centre at the start (the lock's spot), both pots centred at the end
    const cx0 = LID[0] - 0.52, cx = cx0 + (-0.005 - cx0) * e;
    // (5 m out and aimed 0.24 m below the lid so the lid sits where the lock leaves it, ~0.13 of the half-height above
    // centre and the same size: the 40 f release has nothing left to move)
    return kitCam(cx, LID[1] - 0.237 + 0.187 * e, Math.exp(Math.log(5.0) + (Math.log(1.95) - Math.log(5.0)) * e) * Math.exp(-0.0025 * k * FPS), 15 + 6 * e);
  } }],
  13: [
    { f: S13.a, s: push(VI0, S13.a - 8, 0.0012) },
    // "More pressure, more push, more distance": a gentle pull-out up along the trail to the bars
    { f: PULL13, dur: PULL13_DUR, path: "log", s: push(VI1, PULL13 + PULL13_DUR, -0.0006) },
  ],
};
export const DOF: Dof[] = [
  { f: S11.a, cInf: 3 },
  { f: S12.a - 4, dur: 8, cInf: 7 },
  { f: S13.a - 4, dur: 8, cInf: 3 },
];
export const KICKS: Kick[] = [];

// =====================================================================================================================
// helpers
// =====================================================================================================================
/** an engraved ink arrow (the plate's ink #3B2A1E) drawn on a card: "more push" */
const drawThrust = (p: Pen, k: number) => {
  const g = p.g, W = 256, H = 512, L = 60 + (H - 120) * k;
  g.clearRect(0, 0, W, H);
  g.lineJoin = "round"; g.lineCap = "round";
  const x = W / 2, y1 = H - 30, y0 = y1 - L;
  g.fillStyle = "#3b2a1e"; g.strokeStyle = "#3b2a1e";
  g.beginPath(); g.moveTo(x - 22, y1); g.lineTo(x - 22, y0 + 60); g.lineTo(x - 56, y0 + 60); g.lineTo(x, y0); g.lineTo(x + 56, y0 + 60); g.lineTo(x + 22, y0 + 60); g.lineTo(x + 22, y1); g.closePath(); g.fill();
  g.fillStyle = "#efe3c6"; g.beginPath(); g.moveTo(x - 9, y1 - 8); g.lineTo(x - 9, y0 + 66); g.lineTo(x + 9, y0 + 66); g.lineTo(x + 9, y1 - 8); g.closePath(); g.fill();
  g.lineWidth = 3; for (let yy = y0 + 76; yy < y1 - 10; yy += 14) { g.beginPath(); g.moveTo(x - 20, yy); g.lineTo(x - 11, yy - 6); g.stroke(); }
};

/** the smoke clearing off the lens after the cut: white puffs rolling out to the frame edges and shrinking */
const clearSmoke = (out: Stage, f: number) => {
  const a = f - S11.a;
  if (a < 0 || a > 16) return;
  const c = runKeys(CAMS[11], f), b = camBasis(c), u = smooth(a / 16), th = Math.tan((c.fov * Math.PI) / 360);
  for (let k = 0; k < 14; k++) {
    const ang = hh(k, 3) * Math.PI * 2, D = 1.9 + 0.5 * hh(k, 4), hw = D * th, ww = hw * (9 / 16);
    const x = Math.cos(ang) * ww * (0.35 + 1.5 * u), y = Math.sin(ang) * hw * (0.3 + 1.4 * u), r = hw * (0.55 + 0.25 * hh(k, 5)) * (1 - 0.7 * u);
    const p = v3.add(v3.add(c.pos, v3.mul(b.F, D)), v3.add(v3.mul(b.X, x), v3.mul(b.Y, y)));
    if (r > 0.01) puff(out, p, r, PAL.white, 0.25 * (1 - u), 30 + k);
  }
};

// =====================================================================================================================
// STAGING
// =====================================================================================================================
const stage11 = (t: number, f: number, cam: CamInfo, out: Stage) => {
  clearSmoke(out, f);
  // "rockets were fireworks": a few star glints round the paper rocket's red cap
  const fw = atIn(13, "fireworks");
  for (let i = 0; i < 4; i++) {
    const t0 = fw - 0.05 + 0.13 * i, a = (i / 4) * Math.PI * 2 + 0.6;
    if (t > t0 && t < t0 + 0.6) sparkle(out, [CAP[0] + Math.cos(a) * 0.11, CAP[1] + 0.05 + Math.sin(a) * 0.08, CAP[2] + 0.04], 0.05, t, { seed: i, t0, dur: 0.55, col: "#fff2c0" });
  }
  // "And paper can only hold so much pressure": the arrows push out through the paper wall, growing, until it bursts
  pressureArrows(out, [PAPER[0], PAPER[1], PAPER[2] + 0.003], t, { t0: CHART_CUE.swell, t1: CHART_CUE.burst - 0.01, len: 0.28, r: 0.05, mode: "burst", n: 4, rot: Math.PI / 2 });
  // the burst: "pfft" (hiss lines), a paper-coloured puff, a few scraps
  const tb = CHART_CUE.burst;
  if (t >= tb) {
    hissLines(out, [PAPER[0] + 0.09, PAPER[1] + 0.04, PAPER[2] + 0.05], 0.2, t, { t0: tb, seed: 4 });
    puffs(out, [PAPER[0], PAPER[1] + 0.02, PAPER[2] + 0.03], 0.3, t, tb, { seed: 4, n: 7, dur: 1.0, lit: "#efe3c6", shade: "#c9a878" });
    paperBurst(out, cam, [PAPER[0], PAPER[1], PAPER[2] + 0.02], t, tb, { size: 0.16, seed: 4, n: 10 });
    if (t > tb + 0.5) steam(out, [PAPER[0] - 0.02, PAPER[1] - 0.04, PAPER[2] + 0.02], 0.12, t, { seed: 4, k: Math.max(0, 1 - (t - tb - 0.5) / 1.6), n: 2 });
  }
};

const stage12 = (t: number, f: number, cam: CamInfo, out: Stage) => {
  // the whistle SCREAMS three times (x1 x2 x3: the dal count), each on the set's own weight lift (KITCHEN_CUE.whistle /
  // blast / metal: WORLD round 1c settles the weight between them)
  for (const [j, t0] of [[0, T12.whistle], [1, T12.blast], [2, T12.metal]] as const) {
    whistle(out, cam, VENT, t, { t0, n: 1, burst: 0.5, len: 0.065, size: 0.19, seed: 3 + j, count: false });
  }
  const counts: [number, number, number][] = [[1, T12.whistle + 0.05, T12.blast], [2, T12.blast + 0.05, T12.metal], [3, T12.metal + 0.05, T12.burst + 0.4]];
  for (const [n, t0, t1] of counts) badge(out, [VENT[0] + 0.115, VENT[1] + 0.13, VENT[2] + 0.02], 0.075, t, n, t0, t1);
  // between the screams the vent breathes a little steam (the pot under pressure)
  if (t > T12.whistle - 0.6) steam(out, [VENT[0], VENT[1] + 0.01, VENT[2]], 0.09, t, { seed: 6, k: 0.5, n: 2 });
  // "A paper cooker would burst first": scraps, a sad puff, a "pfft" (the set swells and peels it open)
  paperBurst(out, cam, PAPERC, t, T12.burst, { size: 0.22, seed: 7, n: 14 });
  void f;
};
/** the x1 / x2 / x3 badge (fx2 counterBadge), popping in on each scream */
const badge = (out: Stage, p: V3, size: number, t: number, n: number, t0: number, t1: number) => counterBadge(out, p, size, t, { n, t0, t1 });

const stage13 = (t: number, f: number, cam: CamInfo, out: Stage) => {
  // "Mysore's rockets were iron": the arrows reach the thick wall and bounce back in (the iron holds)
  pressureArrows(out, [IRON[0], IRON[1], IRON[2] + 0.003], t, { t0: T13.iron - 0.1, t1: T13.launch - 0.02, len: 0.17, r: 0.042, mode: "hold", n: 3, rot: Math.PI / 2 });
  // "more push": an engraved thrust arrow grows beside the case, pointing up its range bar
  const k = smooth((t - T13.push + 0.07) / 0.35);
  if (k > 0.01 && t < T13.launch + 0.4) {
    const kq = Math.round(k * 10) / 10, rise = ironRocketAt(t)[1] - ironRocketAt(0)[1];
    out.fx.push({ key: `sbThrust|${kq}`, cw: 256, ch: 512, draw: (p: Pen) => drawThrust(p, kq), x: IRON[0] + 0.15, y: 2.08 + rise * 0.6, z: IRON[2] + 0.02, w: 0.13, h: 0.26, mode: "cut", yawOnly: true });
  }
  // "more distance": it fires: the exhaust flame and white black-powder smoke follow the launched model up its bar
  const tl = T13.launch;
  // the flame catches over 5 f (a light pop that jumps in one frame reads as a cut)
  const exhaust = customPath((tt) => (tt < tl || tt > tl + 1.4 ? null : ironRocketAt(tt)), { t0: tl, t1: tl + 1.4, thrust: (tt) => smooth((tt - tl) / 0.17) });
  rocket(out, cam, t, exhaust, { body: false, size: 0.16, width: 0.025, smokeSize: 0.12, trail: 0.9, rate: 60, sparks: 20, launch: false, dust: false, seed: 13 });
  void f;
};

export const stage = (shot: ShotDef, t: number, f: number, cam: CamInfo, out: Stage) => {
  if (shot.id === 11) stage11(t, f, cam, out);
  else if (shot.id === 12) stage12(t, f, cam, out);
  else if (shot.id === 13) stage13(t, f, cam, out);
};
void clamp01; void ({} as Shot);
