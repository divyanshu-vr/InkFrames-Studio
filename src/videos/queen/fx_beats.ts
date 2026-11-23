// "BIRBAL'S KHICHDI": THE EFFECTS, WORD-ANCHORED, FOR THE SCENE MODULES (owner FX). Thin wrappers round fx_khichdi.ts
// that fill in the film's BEATS (shots.ts) and the sets' POINTS, so a scene's stage() needs one line per effect.
// NOT set-safe (it imports shots.ts, sets/index.ts and scenes/kit.ts): sets call fx_khichdi.ts directly.
// Every function is a pure function of t; call it EVERY FRAME of the shots named (it draws nothing outside its times).
//
//   import * as FX from "../fx_beats";                         // in scenes/*.ts
//   FX.T                                                       the named times (s) below, for acting and for SOUND
//   FX.breathAll(out, cam, t, o?)                              LAST line of stage(): breath for every character placed
//   FX.breathOf(out, cam, pl, t, o?)                           ...or one character (pl = what act() returned). The puff
//                                                              leaves the MOUTH (mouthOf: from the card's own face layout,
//                                                              any size), soft and see-through (FX.puff, not fx_khichdi's)
//   FX.spark(out, cam, t, { palm })                            16: leaves the lamp T.sparkLeaves, dies in `palm` T.sparkDies
//   FX.moon(out, cam, t, { head })                             16-17a: settles from T.moonSettles, fades in 17a
//   FX.rays(out, cam, t, { view, guards })                    17a + 17b: THE FADING FAN (fx_rays.ts): the rays on the sand,
//                                                              the strokes leaning out of the flames, the strokes lifting
//                                                              into the guards, their palm glows, guard 1's sweat, the
//                                                              lone spark into guard 3's palm. Returns { reach, spark }
//   FX.raySpots() / FX.rayHeat(t) / FX.fanField()               the guards' feet in the rays (1, 2, 10 paces) / how warm
//                                                              each is now (1, 0.25, 0.01 when reached) / the layout
//   FX.tiles(out, cam, t, { guards })                          (OLD, replaced by FX.rays; kept so nothing breaks)
//   FX.coins(out, cam, p, t, "3" | "18c" | "6", o?)            the casket's gold light (p = the middle of its mouth)
//   FX.bubble(out, cam, p, t, o?)                              8: the picture bubble, pops on T.bubble
//   FX.mouthOf(cam, pl) / FX.headOf(cam, pl)                   a placed card's mouth point / head centre
// For a set that has not been wired yet (or a preview): FX.twigFire(out, cam, t, o?), FX.bonfire(out, cam, t, o?),
// FX.lamp(out, cam, "courtyard" | "lake", t, fov), FX.thread(out, cam, t, fov). The SETS should draw these four
// themselves with fx_khichdi.ts (then never call them from a scene: each thing is drawn once).
import type { Stage, CamInfo, Place, FxPlace } from "./cast";
import { SU } from "./cast";
import type { Pen, Outfit } from "./toon";
import { eyePos } from "./toon";
import type { V3, SetName } from "./sets/types";
import { BEATS } from "./shots";
import { SET_POINTS, SET_VIEWS } from "./sets/index";
import * as LAKE from "./sets/lake";
import { cardEyeWorld, handWorld } from "./scenes/kit";
import * as K from "./fx_khichdi";
import * as RY from "./fx_rays";
import type { FanField, FanTimes } from "./fx_rays";
import type { TileField, TileTimes, BreathOpts, TilesOpts, CoinGlowOpts, BubbleOpts, TwigFireOpts, BonfireOpts, MoonGlowOpts, SparkOpts } from "./fx_khichdi";

/** a reaction lands 2 f before its word */
export const LEAD = 2 / 30;
const P = (set: SetName, name: string, fb: V3 = [0, 0, 0]): V3 => (SET_POINTS[set][name] as V3 | undefined) ?? fb;
const fovOf = (set: SetName, view: string, fb: number) => SET_VIEWS[set][view]?.fov ?? fb;
/** the lake's tile path and pace, read defensively (SETS-LAKE may retire the tile constants with the tiles) */
const LK = LAKE as unknown as { TILE?: [number, number]; TILE_DIR?: [number, number]; PACE?: number };
const TILE_DIR: [number, number] = LK.TILE_DIR ?? [0, -1], TILE: [number, number] = LK.TILE ?? [0.9, 1.0], PACE = LK.PACE ?? 1.2;

/** THE NAMED TIMES (seconds, from the words): acting and sound key off the same numbers the effects use */
export const T = {
  /** 16: the spark leaves the lamp just before "across" and dies in his palm 2 f before "less" (the "tss") */
  sparkLeaves: BEATS["16.across"] - 0.15, sparkDies: BEATS["16.less"] - LEAD,
  /** 16: the silver glow begins to settle on "the full" and has settled on "moon"; it fades from the start of line 17 */
  moonSettles: BEATS["16.moon"] - 0.4, moonFades: BEATS["17"] + 0.1,
  /** 17a: the warm light begins to fan out on "heat" */
  fan: BEATS["17.heat"] - LEAD,
  /** 17b: the three patches pop on (2 f before "bonfire", "quarter", "hundredth"); the bright front sets off for the
   *  four on "Twice"; the carpet lights as a wave that STARTS at waveStarts and ends on tile100 */
  tile1: BEATS["17.bonfire"] - LEAD, twice: BEATS["17.twice"], tile4: BEATS["17.quarter"] - LEAD, tile100: BEATS["17.hundredth"] - LEAD,
  waveStarts: BEATS["17.hundredth"] - LEAD - K.TILE_WAVE,
  /** 17a-17b, THE FADING FAN: the first strokes lean out of the flames 2 f before "heat"; the fan's front grows out
   *  log-linearly and reaches one pace (guard 1) 2 f before "bonfire", two paces (guard 2) at rayReach2 (just after
   *  "Twice as far away") and ten paces (guard 3) 2 f before "Ten"; the lone spark leaves the fire then and dies in
   *  guard 3's palm 2 f before "hundredth" (SOUND: a tiny "tss" there, the same as the lamp spark's in 16) */
  rayLean: BEATS["17.heat"] - LEAD, rayReach1: BEATS["17.bonfire"] - LEAD, rayReach10: BEATS["17.ten"] - LEAD,
  raySpark0: BEATS["17.ten"] - LEAD, raySparkDies: BEATS["17.hundredth"] - LEAD,
  /** two paces: when the front reaches guard 2 (derived: reach1 + log10(2) of the way to reach10) */
  rayReach2: BEATS["17.bonfire"] - LEAD + Math.log10(2) * (BEATS["17.ten"] - BEATS["17.bonfire"]),
  /** the casket's lid: lifts on "thousand" (3) and on "pays" (18c); drops on "No" (6) */
  lid3: BEATS["3.thousand"] - LEAD, lid18: BEATS["18.pays"] - LEAD, shut6: BEATS["6.no"] - LEAD,
  /** 8: the picture bubble pops on "come" */
  bubble: BEATS["8"] + 0.2 - LEAD,
};
/** the tile picture's layout (the lake's contract) and its times */
export const tileField = (): TileField => ({ fire: P("lake", "bonfire"), dir: TILE_DIR, tile: TILE, centres: [P("lake", "tile1"), P("lake", "tile4"), P("lake", "tile100")] });
export const TILE_T: TileTimes = { fan: T.fan, bonfire: T.tile1, twice: T.twice, quarter: T.tile4, hundredth: T.tile100 };

// ---------------- characters ----------------
/** one face unit of an outfit (toon.ts faces are laid out in units u = head width / 100; the two eyes are 26 u apart),
 *  in design units, measured once per outfit from its own front face */
const UNIT = new WeakMap<Outfit, number>();
const faceUnit = (o: Outfit) => {
  let u = UNIT.get(o);
  if (u === undefined) { const e = eyePos(o, {}); u = Math.max(0.5, Math.abs(e.cR[0] - e.cL[0]) / 26); UNIT.set(o, u); }
  return u;
};
/** A PLACED CARD'S MOUTH in the world, whether it is front-on, and which way its breath goes on screen. Read off the
 *  card's own face layout (toon.ts): front-on, the mouth is 20 u below the middle of the two eyes; in profile it is 6 u
 *  ahead of the eye and 21 u below it, and the breath goes the way the face looks. Any size: u comes from the card
 *  (the eyes it actually drew), so a child, a giant or the man in the lake at POOR_NIGHT_SCALE all breathe from the lips. */
export const mouthOf = (cam: CamInfo, pl: Place): { p: V3; front: boolean; dir: -1 | 1 } => {
  const s = pl.scale ?? 1;
  if (pl.so) {
    const e = cardEyeWorld(cam, pl, 1).c, dir = pl.mirror ? -1 : 1, u = pl.o ? faceUnit(pl.o) * SU * s : 0.003 * s;
    return { p: K.inPlane(cam, e, dir * 6 * u, -21 * u), front: false, dir };
  }
  const l = cardEyeWorld(cam, pl, -1).c, r = cardEyeWorld(cam, pl, 1).c, u = Math.max(Math.hypot(r[0] - l[0], r[1] - l[1], r[2] - l[2]) / 26, 0.0015 * s);
  return { p: [(l[0] + r[0]) / 2, (l[1] + r[1]) / 2 - 20 * u, (l[2] + r[2]) / 2], front: true, dir: Math.sin(pl.x * 12.9 + pl.z * 78.2) > 0 ? 1 : -1 };
};
/** the centre of a placed card's head */
export const headOf = (cam: CamInfo, pl: Place): V3 => {
  if (pl.so) return K.inPlane(cam, cardEyeWorld(cam, pl, 1).c, (pl.mirror ? 1 : -1) * 0.08 * (pl.scale ?? 1), 0);
  const l = cardEyeWorld(cam, pl, -1).c, r = cardEyeWorld(cam, pl, 1).c;
  return [(l[0] + r[0]) / 2, (l[1] + r[1]) / 2, (l[2] + r[2]) / 2];
};
const seedOf = (pl: Place) => Math.abs(Math.round(pl.x * 37.3 + pl.z * 91.7 + (pl.seed ?? 0) * 7));
const isChar = (pl: Place) => !!pl.o && (!!pl.fo || !!pl.so);
// ---------------- breath: a soft see-through puff that leaves the mouth ----------------
/** where a puff is, u = 0..1 through its life, as [right, up] offsets (m, for a character of scale 1) from the MOUTH:
 *  it appears at the lips (a front-on face: at the corner of the mouth), drifts out the way it is blown (dir) and lifts
 *  a little as it spreads; low = it stays under the jaw line (a tight row of faces) */
export const puffPath = (front: boolean, dir: number, u: number, low = false): [number, number] => {
  const e = 1 - (1 - Math.max(0, Math.min(1, u))) ** 3;
  return [dir * ((front ? 0.035 : 0.025) + 0.3 * e), (low ? -0.03 : 0.005) + (low ? 0.01 : 0.075) * u * u];
};
const PUFF = 128;
/** one soft puff: three overlapping blurred lobes, see-through (alpha a), a faint cool underside */
const drawPuff = (p: Pen, v: number, a: number) => {
  const g = p.g, H = (i: number, k: number) => { const x = Math.sin((i + v * 5) * 127.1 + k * 311.7) * 43758.5453; return x - Math.floor(x); };
  try { g.filter = "blur(3px)"; } catch { /* no filter: stays a little crisper */ }
  for (let i = 0; i < 3; i++) {
    const x = 64 + (H(i, 1) - 0.5) * 34, y = 64 + (H(i, 2) - 0.5) * 16, r = 26 + 14 * H(i, 3);
    const gr = g.createRadialGradient(x, y + 4, 0, x, y + 4, r);
    gr.addColorStop(0, `rgba(196,204,232,${(0.16 * a).toFixed(3)})`); gr.addColorStop(1, "rgba(196,204,232,0)");
    g.fillStyle = gr; g.fillRect(0, 0, PUFF, PUFF);
    const gw = g.createRadialGradient(x, y, 0, x, y, r);
    gw.addColorStop(0, `rgba(250,251,255,${(0.62 * a).toFixed(3)})`); gw.addColorStop(0.55, `rgba(246,248,255,${(0.34 * a).toFixed(3)})`); gw.addColorStop(1, "rgba(244,246,255,0)");
    g.fillStyle = gw; g.fillRect(0, 0, PUFF, PUFF);
  }
  try { g.filter = "none"; } catch { /* */ }
};
/** A BREATH from the mouth point m (mouthOf): two soft puffs per breath on a slow rhythm of its own. Options as
 *  fx_khichdi BreathOpts (period, life, size, k, seed, scale, dir, front, low). */
export const puff = (out: Stage, cam: CamInfo, m: V3, t: number, o: BreathOpts = {}) => {
  const seed = o.seed ?? 0, period = o.period ?? 3.4, life = Math.min(period * 0.8, o.life ?? 1.3), k = Math.max(0, Math.min(1, o.k ?? 1)), sc = o.scale ?? 1;
  if (k <= 0.02) return;
  const hs = (i: number, q: number) => { const x = Math.sin(i * 127.1 + q * 311.7) * 43758.5453; return x - Math.floor(x); };
  const c = t / period + hs(seed, 11), ph = (c - Math.floor(c)) * period, cyc = Math.floor(c);
  if (ph > life + 0.2) return;
  const dir = o.dir ?? (hs(seed, 5) < 0.5 ? -1 : 1), front = !!o.front, size = (o.size ?? 0.23) * (o.low ? 0.8 : 1);
  const m0 = K.toCam(cam, m, 0.05);
  for (let j = 0; j < 2; j++) {
    const u = (ph - j * 0.18) / life;
    if (u <= 0 || u >= 1) continue;
    const sj = size * (j ? 0.7 : 1) * (0.2 + 0.8 * (1 - (1 - Math.min(1, u * 1.25)) ** 3)), [bx, by] = puffPath(front, dir, u, o.low);
    const q = K.inPlane(cam, m0, bx * sc, by * sc + Math.sin(u * 5 + seed + j) * 0.01 * sc);
    const env = (u < 0.12 ? (u / 0.12) * (u / 0.12) * (3 - 2 * (u / 0.12)) : 1) * (1 - u) ** 1.3 * (j ? 0.75 : 1);
    const aq = Math.round(Math.max(0, Math.min(1, k * env)) * 10) / 10, v = (((cyc + j + Math.round(seed)) % 3) + 3) % 3;
    if (aq <= 0) continue;
    const f: FxPlace = { key: `bpuff|${v}|${aq}`, cw: PUFF, ch: PUFF, draw: (pp) => drawPuff(pp, v, aq), x: q[0], y: q[1], z: q[2], w: sj * 1.35, h: sj, rot: -dir * 0.2 * u, mode: "soft" };
    out.fx.push(f);
  }
};
/** ONE CHARACTER'S BREATH (pl = the Place act() returned): from the mouth, a slow rhythm of its own */
export const breathOf = (out: Stage, cam: CamInfo, pl: Place, t: number, o: BreathOpts = {}) => {
  if (!isChar(pl)) return;
  const m = mouthOf(cam, pl), sc = pl.scale ?? 1;
  puff(out, cam, m.p, t, { front: m.front, dir: m.dir, seed: seedOf(pl), scale: sc, ...o, size: (o.size ?? 0.23) * sc });
};
/** how far apart two world points are AS SEEN (radians) */
const seenApart = (cam: CamInfo, a: V3, b: V3) => {
  const ax = a[0] - cam.pos.x, ay = a[1] - cam.pos.y, az = a[2] - cam.pos.z, bx = b[0] - cam.pos.x, by = b[1] - cam.pos.y, bz = b[2] - cam.pos.z;
  return Math.acos(Math.max(-1, Math.min(1, (ax * bx + ay * by + az * bz) / (Math.hypot(ax, ay, az) * Math.hypot(bx, by, bz)))));
};
/** BREATH FOR EVERYONE in the frame so far: call it as the LAST line of a period scene's stage(). Every puff leaves its
 *  own MOUTH and never crosses ANOTHER face: a front-on character blows to the side where no other head is in its way
 *  on screen (whatever the depth); in a tight row it stays low, under the jaw line; where even that would cross a face,
 *  that character's breath is left out, and so is a profile's whose puff would cross one. `skip` leaves characters out
 *  (do not call this in the today shot). */
export const breathAll = (out: Stage, cam: CamInfo, t: number, o: BreathOpts & { skip?: (pl: Place) => boolean } = {}) => {
  const { skip, ...b } = o;
  const cast = out.places.filter(isChar), heads = cast.map((pl) => { const c = headOf(cam, pl); return { c, r: (0.3 * (pl.scale ?? 1)) / Math.hypot(c[0] - cam.pos.x, c[1] - cam.pos.y, c[2] - cam.pos.z) }; });
  cast.forEach((pl, i) => {
    if (skip?.(pl)) return;
    const m = mouthOf(cam, pl), sc = pl.scale ?? 1, dm = Math.hypot(m.p[0] - cam.pos.x, m.p[1] - cam.pos.y, m.p[2] - cam.pos.z);
    const free = (dir: number, low: boolean) => [0.12, 0.45, 0.85].every((u) => {
      const [dx, dy] = puffPath(m.front, dir, u, low), q = K.inPlane(cam, m.p, dx * sc, dy * sc), rq = ((low ? 0.09 : 0.12) * sc) / dm;
      return heads.every((h, k) => k === i || seenApart(cam, q, h.c) > h.r + rq);
    });
    const tries: [number, boolean][] = m.front ? [[m.dir, false], [-m.dir, false], [m.dir, true], [-m.dir, true]] : [[m.dir, false]];
    const ok = tries.find(([d, low]) => free(d, low));
    if (ok) puff(out, cam, m.p, t, { front: m.front, seed: seedOf(pl), scale: sc, ...b, dir: ok[0] as -1 | 1, low: ok[1], size: (b.size ?? 0.23) * sc });
  });
};

// ---------------- shot 16: the spark and the moon ----------------
/** where the painted thread starts on the water under the lamp: the lake's POINTS.threadStart when the set gives one
 *  (it should: the far end of its painted strip), else a point on the water under the lamp window */
export const threadStart = (): V3 => {
  const own = SET_POINTS.lake.threadStart as V3 | undefined;
  if (own) return own;
  const l = P("lake", "lampWindow"), e = P("lake", "threadEnd");
  return [l[0], e[1], l[2] + 6];
};
/** THE TRAVELLING SPARK: lamp -> the water under it -> down the gold thread -> `palm` (his cupped hand: handWorld()).
 *  Returns its world point while it lives (his eyes and hand follow it), else null. */
export const spark = (out: Stage, cam: CamInfo, t: number, o: { palm: V3 } & Partial<SparkOpts>): V3 | null => {
  const { palm, ...rest } = o;
  return K.travelSpark(out, cam, t, { path: [P("lake", "lampWindow"), threadStart(), P("lake", "threadEnd"), palm], t0: T.sparkLeaves, t1: T.sparkDies, fov: fovOf("lake", "night", 50), ...rest });
};
/** THE MOON GLOW over `head` (headOf(cam, pl)): settles on "moon", stays through "Wait, what?", fades in 17a. Returns 0..1. */
export const moon = (out: Stage, cam: CamInfo, t: number, o: { head: V3 } & Partial<MoonGlowOpts>): number => {
  const { head, ...rest } = o;
  return K.moonGlow(out, cam, head, t, { t0: T.moonSettles, t1: T.moonFades, from: P("lake", "moon"), water: P("lake", "threadEnd")[1], ...rest });
};

// ---------------- shots 17a, 17b: the cone and the tiles ----------------
/** THE CONE AND THE TILES. Call it in 17a and 17b. guards = the three guards' feet (M("lake", "guard1..3")): each is lit
 *  as brightly as his patch. Returns how lit the patches are now, 0..[1, 0.45, 0.15] (the guards' acting). */
export const tiles = (out: Stage, cam: CamInfo, t: number, o: TilesOpts & { cone?: boolean } = {}): [number, number, number] => {
  const F = tileField();
  if (o.cone !== false) K.lightCone(out, cam, F, TILE_T, t, { k: o.k });
  return K.tiles(out, cam, F, TILE_T, t, o);
};
/** how lit the three patches are at time t without drawing anything */
export const tileLevels = (t: number) => K.tileLevels(TILE_T, t);

// ---------------- shots 17a, 17b: THE FADING FAN (the user's redesign; fx_rays.ts) ----------------
/** the fan's layout: the bonfire, the path toward the water (lake TILE_DIR), one pace (lake PACE) */
export const fanField = (): FanField => ({ fire: P("lake", "bonfire"), dir: TILE_DIR, pace: PACE });
export const FAN_T: FanTimes = { lean: T.rayLean, reach1: T.rayReach1, reach10: T.rayReach10, spark0: T.raySpark0, spark1: T.raySparkDies };
/** THE GUARDS' FEET IN THE RAYS: 1, 2 and 10 paces from the fire's centre (fx_rays RAY_GUARDS: right of the flames,
 *  left, right by the water). SETS-LAKE is asked to make MARKS.guard1..3 these points; until then the scene uses these. */
export const raySpots = (): [V3, V3, V3] => { const F = fanField(); return [RY.guardSpot(F, 0), RY.guardSpot(F, 1), RY.guardSpot(F, 2)]; };
/** HOW WARM EACH GUARD IS AT TIME t: 0 until the fan's front reaches him, then (pace / r)² = 1, 0.25, 0.01 (eased in
 *  over 0.4 s). Drive the acting with it (guard 1 too hot, guard 2 content, guard 3 still blue). */
export const rayHeat = (t: number): [number, number, number] => {
  const F = fanField();
  return [0, 1, 2].map((i) => { const r = F.pace * RY.RAY_GUARDS[i].paces; return RY.heatAt(F, r) * smooth01((t - RY.reachTime(F, FAN_T, r - 0.3)) / 0.4); }) as [number, number, number];
};
const smooth01 = (x: number) => { const u = Math.max(0, Math.min(1, x)); return u * u * (3 - 2 * u); };
export type RaysOpts = {
  /** which lens the shot is on: "night" (17a: only the strokes leaning out of the flames show) or "tiles" (17b) */
  view: "night" | "tiles";
  /** the three guards as act() placed them in the tile view (guard 1 at one pace ... guard 3 at ten), or null. Their
   *  palms (handWorld) get the lifting strokes and the glows; guard 1 sweats; guard 3's cupped hand (screen-left hand,
   *  pose "cup") catches the lone spark. */
  guards?: (Place | null)[];
  /** overall strength 0..1 */
  k?: number;
};
/** THE FADING FAN, word-anchored (17a and 17b; call it every frame of both, after placing the cast). Returns how far
 *  the front has grown (m) and the lone spark's point while it flies (guard 3's eyes follow it). */
export const rays = (out: Stage, cam: CamInfo, t: number, o: RaysOpts): { reach: number; spark: V3 | null } => {
  const F = fanField(), k = o.k ?? 1, fov = fovOf("lake", o.view === "night" ? "night" : "night_tiles", o.view === "night" ? 22 : 60);
  const reach = RY.rayFan(out, cam, F, FAN_T, t, { k, sand: o.view === "tiles", lean: o.view === "night" ? "night" : false });
  let spark: V3 | null = null;
  const g = o.guards ?? [], heat = rayHeat(t);
  // guard 1, one pace, in the thick bundle: seven strokes curl up into his chest and lap, his front glows, he sweats
  if (g[0]) {
    // the strokes curl up into his lap and shins (never across his chest or face: he must not look on fire); his front
    // is lit warm by the light alone, no glow card over him
    const pl = g[0], h = headOf(cam, pl), sc = pl.scale ?? 1, lap: V3 = [pl.x, pl.y + 0.2 * sc, pl.z];
    const to: V3[] = [-0.24, 0.06, 0.2, -0.12, 0.16, -0.02, 0.27, -0.2].map((dx, j) => K.inPlane(cam, lap, dx * sc, ((j * 5) % 3) * 0.07 * sc - 0.06 * sc));
    RY.rayLift(out, cam, F, FAN_T, t, { i: 0, to, k, gain: 1.15 });
    RY.palmGlow(out, cam, [pl.x, pl.y + 0.55 * sc, pl.z], heat[0] * k, t, { card: false });
    RY.hotSweat(out, cam, K.inPlane(cam, h, 0.17 * sc, 0.1 * sc), t, { t0: T.rayReach1 + 0.25, size: 0.085 * sc });
  }
  // guard 2, two paces: a quarter as many strokes (two), thinner, into his palms; his palms glow softly
  if (g[1]) {
    const pl = g[1], palms = [handWorld(cam, pl, -1), handWorld(cam, pl, 1)];
    RY.rayLift(out, cam, F, FAN_T, t, { i: 1, to: palms, k, gain: 1.8 });
    for (const p of palms) RY.palmGlow(out, cam, p, heat[1] * k, t, { size: 0.42 * (pl.scale ?? 1) });
  }
  // guard 3, ten paces: nothing reaches his hands but ONE lone spark, on "hundredth"
  if (g[2] && o.view === "tiles") spark = RY.loneSpark(out, cam, F, FAN_T, t, { palm: handWorld(cam, g[2], -1), fov });
  return { reach, spark };
};

// ---------------- the casket and the bubble ----------------
/** THE COIN GLOW at p (the middle of the casket's mouth): "3" = the lid lifts on "thousand", "18c" = on "pays",
 *  "6" = open from the start, shut on "No gold". Or pass o.open (0..1) to follow your own lid. Returns 0..1. */
/** the casket's own bloom (the hot oval, the spill above it, the glints) is held to this share of fx_khichdi's: at full
 *  strength it bloomed over the courtiers' faces in shot 3 and washed the poor man's face flat in 18c */
export const COIN_BLOOM = 0.5;
/** ...and the gold light on the faces round it (card light + the gold wash), per shot: it warms them, never whites them */
const COIN_LIGHT = { "3": 0.5, "18c": 0.4, "6": 0.5 } as const;
export const coins = (out: Stage, cam: CamInfo, p: V3, t: number, when: "3" | "18c" | "6", o: CoinGlowOpts = {}): number => {
  const ease = (x: number) => 1 - (1 - Math.max(0, Math.min(1, x))) ** 3;
  const lid = o.open ?? (when === "3" ? ease((t - T.lid3) / (8 / 30)) : when === "18c" ? ease((t - T.lid18) / (8 / 30)) : 1 - smooth01((t - T.shut6) / 0.1));
  if (lid < 0.02) return 0;
  const base = when === "3" ? { t0: T.lid3, r: 1.6, size: 0.38 } : when === "18c" ? { t0: T.lid18, r: 1.3, size: 0.34 } : { r: 1.6, size: 0.38 };
  const light = (o.light ?? COIN_LIGHT[when]) / COIN_BLOOM;
  K.coinGlow(out, cam, p, t, { ...base, glints: 3, ...o, open: lid * COIN_BLOOM, light });
  return lid;
};
/** THE PICTURE BUBBLE (shot 8) with its centre at p: pops on "come" */
export const bubble = (out: Stage, cam: CamInfo, p: V3, t: number, o: Partial<BubbleOpts> = {}): number => K.pictureBubble(out, cam, p, t, { t0: T.bubble, ...o });

// ---------------- the four things the SETS should draw (here for previews and unwired sets) ----------------
/** the height where the courtyard's smoke thread gives up: half-way up to the pot's underside */
export const smokeReach = () => { const pot = P("courtyard", "potHang", [0, 2.6, 0]); return 0.52 * (pot[1] - 0.43); };
export const twigFire = (out: Stage, cam: CamInfo, t: number, o: TwigFireOpts = {}) => K.twigFire(out, cam, P("courtyard", "fire"), t, { reach: smokeReach(), ...o });
export const bonfire = (out: Stage, cam: CamInfo, t: number, o: BonfireOpts = {}) => K.bonfire(out, cam, P("lake", "bonfire"), t, o);
export const lamp = (out: Stage, cam: CamInfo, set: "courtyard" | "lake", t: number, fov: number, k = 1) => K.lampDot(out, cam, P(set, "lampWindow"), t, { fov, k });
export const thread = (out: Stage, cam: CamInfo, t: number, fov: number, body = true) => K.goldThread(out, cam, threadStart(), P("lake", "threadEnd"), t, { fov, body });
