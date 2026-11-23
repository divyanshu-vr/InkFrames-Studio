// THE ROCKETS (rocketfx.ts, owner FX-ROCKETS): the film's rocket system, the way coins.ts was the Tughlaq coin system.
// world.ts makes ONE `Rockets` per canvas (build(kit) once, `group` added to the scene, update(fr) every frame AFTER the
// set and the cast). Scenes call the behaviours below in their stage() with word-anchored times, every frame they
// matter (immediate mode, like the fx cards): each call pushes a REQUEST into the frame's Stage; this canvas's Rockets
// turns the requests into GPU instances when world.ts calls update(fr) right after. Everything is a pure function of
// story time t and seeds (Remotion renders frames out of order): paths are closed-form, smoke puffs sit on a fixed
// emission grid (k / rate s after launch), nothing is carried between frames.
//
// WHAT IT DRAWS (all instanced; volleys of hundreds cost a few ms):
//   smoke   opaque toon PUFFS (low-poly icosahedra, 2-3 tone, faceted like the reference's cartoon blast): rocket trails
//           as chains of puffs STRETCHED along the trail (they merge into one billowing tube) that widen, drift
//           downwind, grey and dissolve, with smaller satellite lumps; launch puffs, red-earth skip dust, the blast's
//           fireball / black column / white puffs, steam, battle smoke banks, the whiteout. NOINK, depth-writing.
//   flames  HDR flame heads (camera-facing teardrops: core #FFF3C4 -> #FFD25A -> #FF7A2A, bloom), additive, NOINK.
//   sparks  HDR spark streaks (exhaust sprays, fuse sputter, blast sparks, pyro glitter, the glare-lit rain).
//   bodies  the Mysore iron rocket itself (hammered iron tube, cord lashing, iron spike, bamboo stick; NO fins, NO nose
//           cone) as instanced lit meshes: inked near the lens, NOINK far away, skipped when too small to see.
//   debris  the tumbril's curved lid, spoked wheels, round-shot and planks; paper scraps (lit, inked, shadows).
//   light   rocket heads / blasts light this canvas's smoke (own uniforms, no shared state) and push GlowPoints
//           into out.glows (the world's lamp lighting: the red glare on faces, hulls, ground).
//
// SCENE API (t = story seconds; times from timing.ts / shots.ts BEATS, never frames):
//   paths   arcPath(a, b, t0, dur, h, wobble, seed)       a flight a -> b (parabolic, launch acceleration)
//           corkPath(a, b, t0, dur, { kind, amp, short })   the first night: "cork" | "zig" | "loop" | "dud" | "spin"
//           skipPath(a, dir, t0, { hops, len, h, speed })    the Dirom ground rocket: 3-4 bounds, serpentine; + skid
//           flopPath(from, land, t0, { ... })               the cook-pot flop: lands, hops, skids, spins, fizzles
//           thrustPath(p, dir, t0, { v0, acc, g, dur })      a powered launch along dir (scuttles, pyro)
//           customPath(f, { t0, t1, dir?, thrust? })         any head-position function as a path
//           pathPose(path, t), target(path)                 head position / direction / speed; a frame-based clamped
//                                                           target for camkit follow()
//   draw    rocket(out, cam, t, path, opts)                 one rocket: flame, sparks, smoke trail, body, launch puff,
//                                                           dust at bounces, fizzle, glare; style mysore|pyro|congreve,
//                                                           morph (the stadium trail turning into a Mysore rocket)
//           volley(out, cam, t, { from, to, t0, n, ... })   n rockets (hundreds fine); kind arc|cork|skip
//           ladder(out, cam, t, { one, fifty, hundreds })   "One rocket. Then fifty. Then hundreds" (+ ladderHero())
//           flop(out, cam, t, { from, at, t0 })             the cook-pot flop in one call
//           blast(out, cam, p, t, t0, size, seed, o)        the cartoon TUMBRIL BLAST (no rocket ever drawn into it)
//           tumbrilBlast(out, cam, t, { p, swap, body, lid, wheels })  the same, lined up with SETS-PLAIN's wreck swap
//           muzzle(out, cam, p, t, t0, { dir | from })     a field gun firing (POINTS gun1-4)
//           salvo(out, cam, t, { from, dir, target, ... })  the night Congreve salvo from the scuttles (red glare)
//           glareSky / glareRain                            the glare on the cloud bases / on the rain near rockets
//           pyro(out, cam, t, { from, t0, t1, ... })        the stadium's red pyro comets + bursts
//           launchPuff, dust, skipDust, fuse, smokeBank, whiteout, whistle, paperBurst, puff (one toon puff)
//   other   onRockets(set | "*", fn)                       a per-set rocket script run inside update()
// Hardware facts (research/VISUAL_REFS.md §1, FACTCHECK §1, §12): a hammered-iron tube 20-25 cm x 4-6 cm lashed to a
// bamboo pole (1.3-1.5 m, sometimes 8-10 ft) or, in the hook only, to a straight sword; NO fins, NO nose cones (those
// are Congreve's), stick-stabilised; white -> grey smoke trail #F2EFE8 -> #A39E95, flame #FFF3C4 -> #FFD25A -> #FF7A2A
// (HDR, blooms); ground rockets skip 3-4 times with red-earth dust #B4643F; first volleys wobble and zigzag.
// SENSITIVITY: blast() never draws a rocket; never aim a path at a tumbril (the cause is disputed).
// Two canvases (crossfades): every material with per-frame uniforms belongs to its Rockets instance (no shared state);
// shader uniform names all start with rk (never LOOK's uSH / uLitCol / ...). Demo: src/sandboxes/rockets_fx/ (FxDemo).
import * as THREE from "three";
import { mergeGeometries } from "three/examples/jsm/utils/BufferGeometryUtils.js";
import type { Kit } from "./build";
import { lam, SURF } from "./build";
import type { SetFrame, SetName, V3 } from "./sets/types";
import type { Stage, CamInfo } from "./cast";
import { NOINK } from "./ink";
import { untone } from "./shade";
import { lightOf } from "./lights";
import { hh } from "./timing";
import { glare, registerFx, screamLines, hissLines, counterBadge } from "./fx2";
import { firework } from "./fxin";

// ======================================================================================================
// small math
// ======================================================================================================
const TAU = Math.PI * 2;
const clamp01 = (x: number) => (x < 0 ? 0 : x > 1 ? 1 : x);
const smooth = (x: number) => { const u = clamp01(x); return u * u * (3 - 2 * u); };
const easeOut = (x: number) => 1 - (1 - clamp01(x)) ** 3;
const lerp = (a: number, b: number, k: number) => a + (b - a) * k;
/** a light pop: attack over `at` s (>= 0.1 s = 3 frames: no flash may jump in one frame, CAMERA counts it as a cut),
 *  hold, then decay over `dec` s */
const pulse = (a: number, at: number, hold: number, dec: number) => (a <= 0 ? 0 : smooth(a / at) * (1 - smooth((a - at - hold) / dec)));
const lerp3 = (a: V3, b: V3, k: number): V3 => [a[0] + (b[0] - a[0]) * k, a[1] + (b[1] - a[1]) * k, a[2] + (b[2] - a[2]) * k];
const sub3 = (a: V3, b: V3): V3 => [a[0] - b[0], a[1] - b[1], a[2] - b[2]];
const len3 = (a: V3) => Math.hypot(a[0], a[1], a[2]);
const norm3 = (a: V3): V3 => { const l = len3(a) || 1; return [a[0] / l, a[1] / l, a[2] / l]; };
const cross3 = (a: V3, b: V3): V3 => [a[1] * b[2] - a[2] * b[1], a[2] * b[0] - a[0] * b[2], a[0] * b[1] - a[1] * b[0]];
const dot3 = (a: V3, b: V3) => a[0] * b[0] + a[1] * b[1] + a[2] * b[2];
/** a unit vector from two hashes (uniform on the sphere) */
const sph = (u: number, v: number): V3 => { const z = 2 * u - 1, r = Math.sqrt(Math.max(0, 1 - z * z)), a = TAU * v; return [r * Math.cos(a), z, r * Math.sin(a)]; };
/** horizontal unit side vector of a direction (right-hand, y up) */
const sideOf = (d: V3): V3 => { const l = Math.hypot(d[0], d[2]) || 1; return [-d[2] / l, 0, d[0] / l]; };

// ======================================================================================================
// palette (sRGB hex -> the linear value the Neutral tone map shows as that hex; cached)
// ======================================================================================================
type C3 = [number, number, number];
const UNT = new Map<string, C3>();
const lin = (hex: string): C3 => { let c = UNT.get(hex); if (!c) { const k = untone(hex); c = [k.r, k.g, k.b]; UNT.set(hex, c); } return c; };
const mixC = (a: C3, b: C3, k: number): C3 => [a[0] + (b[0] - a[0]) * k, a[1] + (b[1] - a[1]) * k, a[2] + (b[2] - a[2]) * k];
/** a toon puff colour pair: [lit, shade] (sRGB hex) */
export type PuffCol = [string, string];
export const PAL = {
  smoke: ["#f2efe8", "#b7b3c2"] as PuffCol, // fresh black-powder smoke (VISUAL_REFS 1e)
  smokeOld: ["#b9b4ab", "#7f7b88"] as PuffCol, // grey #A39E95 as it ages
  dust: ["#cf9a76", "#9a5a40"] as PuffCol, // red laterite earth #B4643F, lifted by the dust's own haze
  dustOld: ["#d8c2ae", "#a08a80"] as PuffCol,
  fireCore: ["#fff6d2", "#ffd25a"] as PuffCol,
  fire: ["#ffd25a", "#ff8a2a"] as PuffCol,
  fireOut: ["#ffa040", "#e0582a"] as PuffCol,
  black: ["#5e5856", "#3a3634"] as PuffCol, // the black column #3A3634
  white: ["#f0ede8", "#bdb6c6"] as PuffCol, // white puffs #F0EDE8
  steam: ["#ffffff", "#c6d0de"] as PuffCol,
  pyro: ["#e9dfe2", "#a8979f"] as PuffCol, // modern pyro smoke, thin and pinkish under red light
  congreve: ["#c8c2bb", "#6f6a76"] as PuffCol,
  storm: ["#4a4e66", "#24263a"] as PuffCol, // night cloud base (lit by the glare)
  paper: ["#efe3c6", "#c9a878"] as PuffCol,
};

// ======================================================================================================
// paths
// ======================================================================================================
/** where the rocket's HEAD (the iron tube) is at story time t; null = not in the air (before launch / after the end).
 *  Optional metadata (set by the path makers; a plain function works too): */
export type RocketPath = ((t: number) => V3 | null) & {
  /** launch and end of flight (landed / spent), story s */
  t0?: number; t1?: number;
  /** nose direction override (lying / tumbling rockets); default: the flight tangent */
  dir?: (t: number) => V3;
  /** flame strength 0..1 at t (default 1 in flight): sputters and fizzles */
  thrust?: (t: number) => number;
  /** the flame dies here (fizzle puff + wisp) */
  tOut?: number;
  /** story s of each ground strike (dust puffs, sound) */
  bounces?: number[];
  kind?: string;
  /** ground height under the path (dust) */
  ground?: number;
};
const withMeta = (f: (t: number) => V3 | null, m: Omit<RocketPath, never>): RocketPath => Object.assign(f, m);
/** a path from any head-position function plus its metadata (t0 = launch, t1 = end, thrust, dir, bounces, ...) */
export const customPath = (f: (t: number) => V3 | null, m: { t0: number; t1: number } & Omit<RocketPath, "t0" | "t1">): RocketPath => withMeta(f, m);

/** a flight from a to b launched at t0 taking dur s, a parabolic arc of peak height h above the chord, with a little
 *  launch acceleration; wobble 0..1 adds the early-volley serpentine / corkscrew (Forbes: "an uncertain operation").
 *  Long FLAT arcs: a small h for the distance (h ~ 4-8 % of the range). */
export const arcPath = (a: V3, b: V3, t0: number, dur: number, h = 6, wobble = 0, seed = 1): RocketPath => {
  const dx = b[0] - a[0], dy = b[1] - a[1], dz = b[2] - a[2], L = Math.hypot(dx, dz) || 1, sx = -dz / L, sz = dx / L;
  const f1 = 9 + 5 * hh(seed, 3), p1 = hh(seed, 4) * 6, f2 = 7 + 4 * hh(seed, 5), p2 = hh(seed, 6) * 6, acc = 0.2;
  const f = (t: number): V3 | null => {
    const u0 = (t - t0) / dur;
    if (u0 < 0 || u0 > 1) return null;
    const u = u0 + acc * (u0 * u0 - u0);
    const p: V3 = [a[0] + dx * u, a[1] + dy * u + 4 * h * u * (1 - u), a[2] + dz * u];
    if (wobble > 0) {
      const w = wobble * (0.4 + 2.2 * u0) * Math.sin(u0 * f1 * Math.PI + p1);
      const v = wobble * 0.6 * (0.3 + 1.6 * u0) * Math.cos(u0 * f2 * Math.PI + p2);
      p[0] += sx * w; p[2] += sz * w; p[1] += v;
    }
    return p;
  };
  return withMeta(f, { t0, t1: t0 + dur, kind: "arc", ground: b[1] });
};

export type CorkKind = "cork" | "zig" | "loop" | "dud" | "spin";
export type CorkOpts = {
  /** cork = a widening corkscrew; zig = sharp zigzags; loop = a loop-the-loop then a dive; dud = rises, stalls and
   *  nose-dives; spin = tumbles end over end. Default: picked from the seed */
  kind?: CorkKind;
  /** arc height (m), wobble amplitude (m), corkscrew turns, how far it gets (0..1 of a -> b: "drops short") */
  h?: number; amp?: number; turns?: number; short?: number; seed?: number;
};
const CORK_KINDS: CorkKind[] = ["cork", "zig", "cork", "loop", "dud", "spin", "zig", "cork"];
/** THE FIRST NIGHT ("the rockets wobble, zigzag, and barely hurt anyone"): a drunk flight from a toward b that ends
 *  on the ground SHORT of it (a dust puff, nobody hurt) */
export const corkPath = (a: V3, b: V3, t0: number, dur: number, o: CorkOpts = {}): RocketPath => {
  const seed = o.seed ?? 1, kind = o.kind ?? CORK_KINDS[Math.floor(hh(seed, 11) * CORK_KINDS.length) % CORK_KINDS.length];
  const short = o.short ?? 0.45 + 0.4 * hh(seed, 12), h = o.h ?? 8, amp = o.amp ?? 2.2, turns = o.turns ?? 2.5 + 2 * hh(seed, 13);
  const end: V3 = [lerp(a[0], b[0], short), b[1], lerp(a[2], b[2], short)];
  const d = norm3([end[0] - a[0], 0, end[2] - a[2]]), sd = sideOf(d), ph = hh(seed, 14) * TAU;
  const base = (u: number): V3 => [lerp(a[0], end[0], u), lerp(a[1], end[1], u) + 4 * h * u * (1 - u), lerp(a[2], end[2], u)];
  let f: (t: number) => V3 | null;
  let dirF: ((t: number) => V3) | undefined;
  if (kind === "dud") {
    // rises steeply, the powder sputters out at u = 0.45, it stalls and nose-dives into the ground short
    const up: V3 = norm3([d[0] * 0.45, 1, d[2] * 0.45]), tp = dur * 0.4, v0 = 13, top: V3 = [a[0] + up[0] * v0 * tp * 0.6, a[1] + up[1] * v0 * tp * 0.6, a[2] + up[2] * v0 * tp * 0.6];
    const vh = 4.5, vy0 = 3, fallT = (vy0 + Math.sqrt(vy0 * vy0 + 2 * 9.8 * (top[1] - b[1]))) / 9.8;
    f = (t: number) => {
      const tt = t - t0;
      if (tt < 0 || tt > tp + fallT) return null;
      if (tt < tp) { const s = v0 * (tt - 0.2 * tt * tt / tp); return [a[0] + up[0] * s, a[1] + up[1] * s, a[2] + up[2] * s].map((x, i) => x + (i === 1 ? 0 : sd[i] * 0.6 * Math.sin(tt * 9 + ph) * tt)) as V3; }
      const q = tt - tp, s0 = v0 * (tp - 0.2 * tp);
      const st: V3 = [a[0] + up[0] * s0, a[1] + up[1] * s0, a[2] + up[2] * s0];
      return [st[0] + d[0] * vh * q, Math.max(b[1] + 0.1, st[1] + vy0 * q - 4.9 * q * q), st[2] + d[2] * vh * q];
    };
    const tEnd = t0 + tp + fallT;
    return withMeta(f, { t0, t1: tEnd, kind, bounces: [tEnd], ground: b[1], thrust: (t) => (t - t0 < tp ? 1 : Math.max(0, 1 - (t - t0 - tp) * 2.5) * (0.6 + 0.4 * Math.sin(t * 21))) });
  }
  if (kind === "loop") {
    // flies the arc, then at u = 0.35 a vertical loop (forward progress pauses while it goes round), then dives in
    const u1 = 0.32 + 0.1 * hh(seed, 15), du = 0.28, R = 2.4 + 1.2 * hh(seed, 16);
    f = (t: number) => {
      const u = (t - t0) / dur;
      if (u < 0 || u > 1) return null;
      const w = clamp01((u - u1) / du), prog = u < u1 ? u : u < u1 + du ? u1 : u1 + (u - u1 - du) * (1 - u1) / (1 - u1 - du);
      const p = base(prog), th = w * TAU;
      return [p[0] + d[0] * R * Math.sin(th), p[1] + R * (1 - Math.cos(th)), p[2] + d[2] * R * Math.sin(th)];
    };
  } else if (kind === "zig") {
    // sharp zigzags: a triangle wave across the flight with uneven legs, growing
    const nz = 4 + Math.floor(3 * hh(seed, 17));
    f = (t: number) => {
      const u = (t - t0) / dur;
      if (u < 0 || u > 1) return null;
      const x = u * nz + hh(seed, 18), i = Math.floor(x), fr = x - i, sgn = i % 2 ? 1 : -1, legA = (0.6 + 0.8 * hh(i, seed)) * amp;
      const tri = sgn * (fr < 0.5 ? fr * 2 - 0.5 : 1.5 - fr * 2) * 2 * legA * (0.35 + 0.65 * u);
      const p = base(u);
      return [p[0] + sd[0] * tri, p[1] + 0.5 * Math.sin(u * 23 + ph) * u, p[2] + sd[2] * tri];
    };
  } else if (kind === "spin") {
    f = (t: number) => {
      const u = (t - t0) / dur;
      if (u < 0 || u > 1) return null;
      const p = base(u), w = amp * 0.4 * u;
      return [p[0] + sd[0] * w * Math.sin(u * 17 + ph), p[1] + w * Math.cos(u * 13 + ph), p[2] + sd[2] * w * Math.sin(u * 17 + ph)];
    };
    // tumbling end over end about the side axis (3 rev/s), the flame whirling round
    dirF = (t: number) => { const a2 = (t - t0) * 3 * TAU + ph; return norm3([d[0] * Math.cos(a2), Math.sin(a2), d[2] * Math.cos(a2)]); };
  } else {
    // cork: a corkscrew round the arc, the radius growing, the turn rate chirping
    f = (t: number) => {
      const u = (t - t0) / dur;
      if (u < 0 || u > 1) return null;
      const p = base(u), R = amp * (0.12 + 0.88 * u), th = ph + TAU * turns * (u + 0.35 * u * u);
      return [p[0] + sd[0] * R * Math.cos(th), p[1] + R * Math.sin(th) * 0.8, p[2] + sd[2] * R * Math.cos(th)];
    };
  }
  return withMeta(f, { t0, t1: t0 + dur, kind, bounces: [t0 + dur], ground: b[1], dir: dirF });
};

export type SkipOpts = { hops?: number; len?: number; h?: number; speed?: number; serp?: number; seed?: number; skid?: boolean };
const skipTable = (o: SkipOpts) => {
  const n = o.hops ?? 4, L0 = o.len ?? 9, v = o.speed ?? 34;
  const lens = Array.from({ length: n }, (_, i) => L0 * 0.72 ** i), vs = lens.map((_, i) => v * 0.9 ** i);
  const ts: number[] = []; let acc = 0;
  for (let i = 0; i < n; i++) { acc += lens[i] / vs[i]; ts.push(acc); }
  return { n, lens, vs, ts, tot: lens.reduce((s, x) => s + x, 0) };
};
/** a GROUND rocket fired flat (Dirom 1793: "had a serpentine motion, and on striking the ground, rose again, and
 *  bounded along till their force was spent"): from a (on the ground) along dir (xz), `hops` bounds of decreasing
 *  length / height / speed, a serpentine sway, then a skid to a stop; ground height y = a[1] */
export const skipPath = (a: V3, dir: V3, t0: number, o: SkipOpts = {}): RocketPath => {
  const T = skipTable(o), H0 = o.h ?? 1.6, dl = Math.hypot(dir[0], dir[2]) || 1, dx = dir[0] / dl, dz = dir[2] / dl;
  const serp = o.serp ?? 0.55, ph = hh(o.seed ?? 3, 2) * TAU, skidL = o.skid === false ? 0 : T.lens[T.n - 1] * 0.35, skidT = skidL > 0 ? (2 * skidL) / T.vs[T.n - 1] : 0;
  const at = (s: number, hgt: number): V3 => {
    const w = serp * Math.sin((s / 6.5) * TAU + ph) * (0.4 + 0.6 * Math.min(1, s / 8));
    return [a[0] + dx * s - dz * w, a[1] + 0.16 + hgt, a[2] + dz * s + dx * w];
  };
  const f = (t: number): V3 | null => {
    const tt = t - t0;
    if (tt < 0) return null;
    let i = 0, x0 = 0, tp = 0;
    while (i < T.n && tt > T.ts[i]) { x0 += T.lens[i]; tp = T.ts[i]; i++; }
    if (i >= T.n) {
      const q = tt - tp;
      if (q > skidT) return null;
      const s = skidT > 0 ? skidL * (1 - (1 - q / skidT) ** 2) : 0;
      return at(x0 + s, 0);
    }
    const u = (tt - tp) / (T.ts[i] - tp), hgt = H0 * 0.65 ** i * 4 * u * (1 - u);
    return at(x0 + u * T.lens[i], hgt);
  };
  const t1 = t0 + T.ts[T.n - 1] + skidT;
  return withMeta(f, { t0, t1, kind: "skip", bounces: T.ts.map((x) => t0 + x), ground: a[1], tOut: t1,
    thrust: (t) => (t - t0 < T.ts[T.n - 1] ? 1 : 0.42 + 0.18 * Math.sin(t * 19 + ph)) });
};
/** where a skip path touches the ground (story seconds of each bounce) for dust puffs and sound (same table as
 *  skipPath: pass the same hops / len / speed) */
export const skipBounces = (t0: number, o: SkipOpts = {}) => skipTable(o).ts.map((x) => t0 + x);

export type FlopOpts = { dur?: number; h?: number; hop?: number; skid?: number; spin?: number; spinDur?: number; seed?: number };
/** THE COOK-POT FLOP (shot 6): a wobbly rocket drops out of the night onto `land` (beside the officers' pot), hops once,
 *  skids, lies there SPINNING and sputtering like a pinwheel, then fizzles out (tOut) and just lies there smoking */
export const flopPath = (from: V3, land: V3, t0: number, o: FlopOpts = {}): RocketPath => {
  const dur = o.dur ?? 1.5, h = o.h ?? 5, seed = o.seed ?? 4, hopT = 0.32, hopH = o.hop ?? 0.45, skidT = 0.45, spinT = o.spinDur ?? 1.4;
  const d = norm3([land[0] - from[0], 0, land[2] - from[2]]), sd = sideOf(d), g = land[1];
  const hopL = 1.1, skidL = o.skid ?? 0.7, spin = o.spin ?? 2.2, ph = hh(seed, 3) * TAU;
  const tL = t0 + dur, tH = tL + hopT, tS = tH + skidT, tOut = tS + spinT;
  const lie: V3 = [land[0] + d[0] * (hopL + skidL), g + 0.07, land[2] + d[2] * (hopL + skidL)];
  /** spin angle while lying (slows down) */
  const spinA = (t: number) => { const q = clamp01((t - tS) / spinT); return spin * TAU * spinT * (q - 0.5 * q * q); };
  const f = (t: number): V3 | null => {
    if (t < t0) return null;
    if (t < tL) {
      const u = (t - t0) / dur, w = 0.9 * u * Math.sin(u * 14 + ph);
      return [lerp(from[0], land[0], u) + sd[0] * w, lerp(from[1], g + 0.12, u) + 4 * h * u * (1 - u) * (1 - u), lerp(from[2], land[2], u) + sd[2] * w];
    }
    if (t < tH) { const u = (t - tL) / hopT; return [land[0] + d[0] * hopL * u, g + 0.12 + hopH * 4 * u * (1 - u), land[2] + d[2] * hopL * u]; }
    if (t < tS) { const u = (t - tH) / skidT, s = skidL * (1 - (1 - u) ** 2); return [land[0] + d[0] * (hopL + s), g + 0.08, land[2] + d[2] * (hopL + s)]; }
    // lying: the tube (heavy end) is the pivot; the bamboo sweeps round
    return [lie[0], lie[1], lie[2]];
  };
  const dirF = (t: number): V3 => {
    if (t < tL) { const u = (t - t0) / dur; return norm3([d[0] + sd[0] * Math.sin(u * 14 + ph) * 0.5, -0.4 - 0.5 * u + 0.25 * Math.cos(u * 11), d[2] + sd[2] * Math.sin(u * 14 + ph) * 0.5]); }
    if (t < tS) { const u = (t - tL) / (tS - tL); return norm3([d[0], 0.3 * Math.sin(u * 9) * (1 - u), d[2]]); }
    const a2 = Math.atan2(d[2], d[0]) + spinA(t);
    return [Math.cos(a2), 0, Math.sin(a2)];
  };
  return withMeta(f, { t0, t1: tOut + 6, tOut, kind: "flop", bounces: [tL, tH], ground: g, dir: dirF,
    thrust: (t) => (t < tL ? 1 : t < tOut ? (0.45 + 0.3 * Math.sin(t * 17 + ph) * Math.sin(t * 7.3 + 1)) * (1 - 0.6 * (t - tL) / (tOut - tL)) : 0) });
};

export type ThrustOpts = { v0?: number; acc?: number; g?: number; dur?: number; wob?: number; seed?: number; burn?: number };
/** a POWERED launch from p along dir (a ship's scuttle, a pyro mortar): speed v0 + acc t along dir, gravity g pulling
 *  it into an arc, a little wobble; burns out after `burn` s (then coasts dark) and ends after dur */
export const thrustPath = (p: V3, dir: V3, t0: number, o: ThrustOpts = {}): RocketPath => {
  const d = norm3(dir), v0 = o.v0 ?? 26, acc = o.acc ?? 14, g = o.g ?? 7, dur = o.dur ?? 3, wob = o.wob ?? 0.25, seed = o.seed ?? 1;
  const sd = sideOf(d), ph = hh(seed, 7) * TAU, burn = o.burn ?? dur;
  const f = (t: number): V3 | null => {
    const s = t - t0;
    if (s < 0 || s > dur) return null;
    const along = v0 * s + 0.5 * acc * Math.min(s, burn) ** 2 + acc * burn * Math.max(0, s - burn), w = wob * s * Math.sin(s * 7 + ph);
    return [p[0] + d[0] * along + sd[0] * w, p[1] + d[1] * along - 0.5 * g * s * s + wob * s * 0.6 * Math.cos(s * 5.3 + ph), p[2] + d[2] * along + sd[2] * w];
  };
  return withMeta(f, { t0, t1: t0 + dur, kind: "thrust", tOut: t0 + burn, thrust: (t) => (t - t0 < burn ? 1 : 0) });
};

/** the head's pose at t: position, unit nose direction and speed (m/s); null when the path is not in the air */
export const pathPose = (path: RocketPath, t: number): { p: V3; dir: V3; speed: number } | null => {
  const p = path(t);
  if (!p) return null;
  const e = 1 / 60;
  let q = path(t - e), s = -1;
  if (!q) { q = path(t + e); s = 1; }
  let v: V3 = q ? (s < 0 ? sub3(p, q) : sub3(q, p)) : [0, 0, 1];
  const speed = len3(v) / e;
  if (path.dir) v = path.dir(t);
  else if (speed < 0.05) v = [0, 0, 1];
  return { p, dir: norm3(v), speed };
};
/** a frame-based target for CAMERA's camkit follow(): the head position, clamped to the flight (never null) */
export const target = (path: RocketPath, fps = 30, lead = 0) => (f: number): V3 => {
  const t0 = path.t0 ?? 0, t1 = path.t1 ?? t0 + 3, t = Math.max(t0, Math.min(t1 - 1e-3, f / fps + lead));
  return path(t) ?? path(t0 + 1e-3) ?? [0, 0, 0];
};

// ======================================================================================================
// REQUESTS (immediate mode: the scene calls push a request into the frame's Stage; update() draws them)
// ======================================================================================================
export type RocketStyle = "mysore" | "pyro" | "congreve";
export type RocketOpts = {
  /** flame length (m, default 0.9), smoke radius at the nozzle (m, 0.16), grown smoke radius (m, 1.0), smoke life (s, 2.6) */
  size?: number; width?: number; smokeSize?: number; trail?: number;
  /** smoke trail on (default true); puffs per second (default from the speed); drift (m/s, default [0.7, 0.05, 0.3]) */
  smoke?: boolean; rate?: number; wind?: V3;
  /** glare on the world (out.glows + the smoke's own glare; default: on at night) and the flame's HDR gain multiplier */
  light?: boolean; gain?: number; seed?: number;
  /** sparks per second (default 34; 0 = none) */
  sparks?: number;
  /** draw the iron rocket (default: when size >= 0.5 and it is big enough on screen) and its scale (default 1) */
  body?: boolean; bodyScale?: number;
  /** launch puff + flash at path.t0, scaled by size (default: when the launch point is on the ground, y < 1.6 m) */
  launch?: boolean;
  /** red-earth dust at the path's bounces (default true) and its size (m, default 1.5) */
  dust?: boolean; dustSize?: number;
  style?: RocketStyle;
  /** the stadium's final trail: a pyro comet that TURNS INTO a Mysore iron rocket at t0 (flash, puff, the body scales
   *  in, the flame turns orange, the trail turns to white black-powder smoke) */
  morph?: { t0: number; dur?: number };
  /** fresh smoke colours [lit, shade] (sRGB hex) */
  smokeCol?: PuffCol;
};
export type VolleyOpts = {
  /** launch line (two ends), target zone (two ends), first launch (s), number, launch spread (s), flight time (s) */
  from: [V3, V3]; to: [V3, V3]; t0: number; n: number; spread?: number; dur?: number;
  /** arc height (m), wobble 0..1 (the first night: 1 = corkscrews / zigzags / loops / duds that drop short; the battle:
   *  0.15), seed; kind: arc (default; cork when wobble >= 0.5) | cork | skip (ground rockets bounding in) */
  h?: number; wobble?: number; seed?: number; kind?: "arc" | "cork" | "skip";
  /** scatter of the launch / target points across the lines (m, default 1.5) */
  depth?: number;
} & Omit<RocketOpts, "seed">;
export type BlastOpts = {
  /** the cart's heading (rad) for the debris layout; cart debris (lid, 2 wheels, round-shot, planks; default true) */
  yaw?: number; cart?: boolean;
  /** white flash size multiplier, number of round-shot */
  flash?: number; shot?: number;
  /** how long the smoke column lingers (s, default 5) */
  linger?: number;
  /** the cart parts (world points, SETS-PLAIN POINTS tumbril{i}Body / Lid / WheelA / WheelB): the fireball rises from
   *  the body; the lid, the two wheels and the round-shot / planks fly from where they sit on the cart */
  body?: V3; lid?: V3; wheels?: V3[];
};
export type TumbrilBlastOpts = {
  /** the cart on the ground (POINTS tumbril{i}) and the moment the set swaps it for its wreck (SETS-PLAIN: cart 1 at
   *  "blow" + 0.05 s, cart 2 at "blow" + 0.35 s): the flash is already big at the swap and hides it */
  p: V3; swap: number; size?: number; seed?: number;
} & BlastOpts;
export type MuzzleOpts = { dir?: V3; from?: V3; size?: number; seed?: number };
export type SalvoOpts = {
  /** muzzles (world points: the scuttles), their outward direction (or one per muzzle), what they fire at */
  from: V3[]; dir?: V3 | V3[]; target?: V3;
  /** first launch (s), each muzzle fires again every `period` s (0 = once), muzzles stagger (s), number of rounds */
  t0: number; period?: number; stagger?: number; rounds?: number;
  /** launch speed (m/s), elevation (deg), flight time (s), glare strength */
  speed?: number; elev?: number; dur?: number; glare?: number; seed?: number;
};
export type PyroOpts = {
  /** launch points (or a line [a, b] to scatter along), launches per second between t0 and t1 */
  from: V3[]; line?: boolean; t0: number; t1: number; rate?: number;
  /** rise height (m) range, flight time (s), lean (m sideways), burst at the top (fxin firework) */
  h?: [number, number]; dur?: number; lean?: number; burst?: boolean; burstSize?: [number, number];
  /** burst palette (default the red glare: reds and golds) */
  palette?: string[]; seed?: number;
};
type Req =
  | { k: "rocket"; path: RocketPath; o: RocketOpts }
  | { k: "volley"; o: VolleyOpts }
  | { k: "blast"; p: V3; t0: number; size: number; seed: number; o: BlastOpts }
  | { k: "salvo"; o: SalvoOpts }
  | { k: "pyro"; o: PyroOpts }
  | { k: "launch"; p: V3; dir: V3; t0: number; size: number; seed: number; col: PuffCol }
  | { k: "dust"; p: V3; t0: number; size: number; seed: number; col: PuffCol; n: number; dur: number }
  | { k: "fuse"; p: V3; o: FuseOpts }
  | { k: "bank"; o: BankOpts }
  | { k: "whiteout"; o: WhiteoutOpts }
  | { k: "whistle"; p: V3; o: WhistleOpts }
  | { k: "paper"; p: V3; t0: number; o: PaperOpts }
  | { k: "puff"; p: V3; r: number; col: PuffCol; e: number; seed: number }
  | { k: "muzzle"; p: V3; t0: number; o: MuzzleOpts }
  | { k: "glareSky"; o: GlareSkyOpts }
  | { k: "glareRain"; o: GlareRainOpts };
const CH = new WeakMap<Stage, Req[]>();
const push = (out: Stage, r: Req) => { let l = CH.get(out); if (!l) { l = []; CH.set(out, l); } l.push(r); };
type Script = { set: SetName | "*"; fn: (fr: RocketFrame) => void };
const SCRIPTS: Script[] = [];
/** a per-set rocket script, run inside Rockets.update() every frame for that set ("*" = every set); it may call any
 *  behaviour with fr.out (set-owned rockets, previews, demos) */
export const onRockets = (set: SetName | "*", fn: (fr: RocketFrame) => void) => { SCRIPTS.push({ set, fn }); };

/** ONE rocket in flight at story time t (call every frame it, or its lingering smoke, may be on screen) */
export const rocket = (out: Stage, cam: CamInfo, t: number, path: RocketPath, o: RocketOpts = {}) => { void cam; void t; push(out, { k: "rocket", path, o }); };
/** a VOLLEY: n rockets from the launch line to the target zone, launches staggered over `spread` s (hundreds are fine) */
export const volley = (out: Stage, cam: CamInfo, t: number, o: VolleyOpts) => { void cam; void t; push(out, { k: "volley", o }); };
/** the CARTOON BLAST (an ammunition cart going up, shot 9): white flash -> fireball #FFD25A / #FF7A2A / #C8352B ->
 *  black smoke column + white puffs, the cart's lid, wheels, round-shot and planks flying. p = the cart on the ground.
 *  NOTHING is drawn hitting it (the cause is disputed). Hide / swap the set's cart under the flash (t0 + 0.05 s). */
export const blast = (out: Stage, cam: CamInfo, p: V3, t: number, t0: number, size = 3, seed = 3, o: BlastOpts = {}) => { void cam; void t; push(out, { k: "blast", p, t0, size, seed, o }); };
/** the TUMBRIL BLAST lined up with the set wreck swap: tumbrilBlast(out, cam, t, { p: PT("plain", "tumbril1"),
 *  swap: B["9.blow"] + 0.05, body: PT("plain", "tumbril1Body"), lid: (..Lid), wheels: [(..WheelA), (..WheelB)] }) */
export const tumbrilBlast = (out: Stage, cam: CamInfo, t: number, o: TumbrilBlastOpts) => blast(out, cam, o.p, t, o.swap - 0.1, o.size ?? 2.4, o.seed ?? 3, o);
/** a CANNON firing at t0 from the muzzle p (POINTS gun1-4): flash, a fire tongue, a smoke ring rolling out along the
 *  barrel, sparks, a light pop. dir = the barrel direction, or from = a point behind the muzzle (the square centre:
 *  the guns point outward) */
export const muzzle = (out: Stage, cam: CamInfo, p: V3, t: number, t0: number, o: MuzzleOpts = {}) => { void cam; void t; push(out, { k: "muzzle", p, t0, o }); };
/** the night CONGREVE SALVO from a ship's side scuttles (shot 16): red-orange comets with long smoke, muzzle flashes,
 *  and the red glare on the smoke, hull, sails, water (out.glows) */
export const salvo = (out: Stage, cam: CamInfo, t: number, o: SalvoOpts) => { void cam; void t; push(out, { k: "salvo", o }); };
/** the stadium's red PYRO comets (17b), bursting at the top */
export const pyro = (out: Stage, cam: CamInfo, t: number, o: PyroOpts) => { void cam; void t; push(out, { k: "pyro", o }); };
/** a launch puff at p at t0: white smoke bursting out low and back along -dir, a flash */
export const launchPuff = (out: Stage, cam: CamInfo, p: V3, t: number, t0: number, o: { dir?: V3; size?: number; seed?: number; col?: PuffCol } = {}) => { void cam; void t; push(out, { k: "launch", p, dir: o.dir ?? [0, 0, 1], t0, size: o.size ?? 1, seed: o.seed ?? 1, col: o.col ?? PAL.smoke }); };
/** a burst of dust at p at t0 (red earth by default): toon puffs bursting out and settling */
export const dust = (out: Stage, cam: CamInfo, p: V3, t: number, t0: number, o: { size?: number; seed?: number; col?: PuffCol; n?: number; dur?: number } = {}) => { void cam; void t; push(out, { k: "dust", p, t0, size: o.size ?? 1.2, seed: o.seed ?? 1, col: o.col ?? PAL.dust, n: o.n ?? 7, dur: o.dur ?? 1.6 }); };
/** a ground skip's dust puffs (red earth #B4643F) at each bounce (rocket() already does this for paths with bounces;
 *  kept for the scenes that call it) */
export const skipDust = (out: Stage, path: RocketPath, bounces: number[], t: number, seed = 1) => {
  void t;
  if (path.bounces) return; // rocket() draws them
  bounces.forEach((tb, i) => { const q = path(tb - 1e-3); if (q) push(out, { k: "dust", p: [q[0], (path.ground ?? q[1] - 0.16), q[2]], t0: tb, size: 1.5 - 0.22 * i, seed: seed * 7 + i, col: PAL.dust, n: 7, dur: 1.6 }); });
};
/** one toon puff (r = radius m; col [lit, shade]; e = HDR self-glow) */
export const puff = (out: Stage, p: V3, r: number, col: PuffCol = PAL.smoke, e = 0, seed = 1) => push(out, { k: "puff", p, r, col, e, seed });

export type FuseOpts = { t0: number; dur?: number; dir?: V3; size?: number; seed?: number };
/** a lit FUSE at p from t0: sputtering sparks, a tiny glow, smoke curling up (the hook's slow-match, shot 5's men) */
export const fuse = (out: Stage, cam: CamInfo, p: V3, t: number, o: FuseOpts) => { void cam; void t; push(out, { k: "fuse", p, o }); };
export type BankOpts = { c: V3; ext: V3; n?: number; r?: [number, number]; t0?: number; rise?: number; drift?: V3; col?: PuffCol; seed?: number; k?: number };
/** BATTLE SMOKE: n big toon puffs in a box c +- ext, drifting and breathing (fade in over `rise` s from t0) */
export const smokeBank = (out: Stage, cam: CamInfo, t: number, o: BankOpts) => { void cam; void t; push(out, { k: "bank", o }); };
export type WhiteoutOpts = { t0: number; dur?: number; col?: PuffCol; seed?: number; dist?: number };
/** THE SMOKE WHITEOUT (end of shot 10 -> the chart): white smoke rolls over the lens from the edges until the frame is
 *  white at t0 + dur (camera-relative: works on any framing) */
export const whiteout = (out: Stage, cam: CamInfo, t: number, o: WhiteoutOpts) => { void cam; void t; push(out, { k: "whiteout", o }); };
export type WhistleOpts = { t0: number; n?: number; period?: number; burst?: number; dir?: V3; len?: number; size?: number; lines?: boolean; count?: boolean; seed?: number };
/** the PRESSURE-COOKER WHISTLE at the vent p (shot 12): n screams (default 3) from t0, each a hard white steam jet
 *  along dir (default up) with cartoon scream lines; count = a little "x1 x2 x3" badge (the dal joke) */
export const whistle = (out: Stage, cam: CamInfo, p: V3, t: number, o: WhistleOpts) => { void cam; void t; push(out, { k: "whistle", p, o }); };
export type PaperOpts = { size?: number; seed?: number; n?: number; dir?: V3 };
/** the PAPER COOKER bursting at p at t0 (shot 12): paper scraps flutter out and down, a sad puff, a "pfft" */
export const paperBurst = (out: Stage, cam: CamInfo, p: V3, t: number, t0: number, o: PaperOpts = {}) => { void cam; void t; push(out, { k: "paper", p, t0, o }); };
export type GlareSkyOpts = { y: number; c: V3; ext: [number, number]; n?: number; r?: [number, number]; col?: PuffCol; seed?: number; drift?: V3 };
/** a lumpy CLOUD BASE at height y over c +- ext (x, z), lit from below by this frame's rocket glare (shot 16: "the
 *  rocket glare on the cloud bases"); dark storm colours by default */
export const glareSky = (out: Stage, cam: CamInfo, t: number, o: GlareSkyOpts) => { void cam; void t; push(out, { k: "glareSky", o }); };
export type GlareRainOpts = { n?: number; box?: number; h?: number; fall?: number; wind?: V3; reach?: number; gain?: number; seed?: number };
/** RAIN LIT BY THE GLARE: rain streaks near the lens that light up red-orange near this frame's rocket heads (pair it
 *  with the set's own rain) */
export const glareRain = (out: Stage, cam: CamInfo, t: number, o: GlareRainOpts = {}) => { void cam; void t; push(out, { k: "glareRain", o }); };

export type LadderOpts = {
  /** launch line and target zone (two ends each), the beat onsets: "One rocket." / "Then fifty." / "Then hundreds" */
  from: [V3, V3]; to: [V3, V3]; one: number; fifty: number; hundreds: number;
  /** the hero rocket (default: the middle of the lines), its flight time / height; the counts (default 50, 260) */
  hero?: { a?: V3; b?: V3; dur?: number; h?: number }; n?: [number, number]; seed?: number; dur?: number; h?: number;
};
/** the hero rocket of the ladder (camkit follow: follow(target(ladderHero(o)), ...)) */
export const ladderHero = (o: LadderOpts): RocketPath => {
  const a = o.hero?.a ?? lerp3(o.from[0], o.from[1], 0.5), b = o.hero?.b ?? lerp3(o.to[0], o.to[1], 0.5);
  return arcPath(a, b, o.one - 0.35, o.hero?.dur ?? 3.2, o.hero?.h ?? 9, 0.04, (o.seed ?? 5) + 1);
};
/** "One rocket. Then fifty. Then hundreds": the hero rocket, a volley of ~50 on "fifty", ~260 more on "hundreds" */
export const ladder = (out: Stage, cam: CamInfo, t: number, o: LadderOpts) => {
  const seed = o.seed ?? 5, [n50, n100] = o.n ?? [50, 260], dur = o.dur ?? 2.6, h = o.h ?? 11;
  rocket(out, cam, t, ladderHero(o), { seed, size: 1.1, rate: 70, body: true });
  volley(out, cam, t, { from: o.from, to: o.to, t0: o.fifty - 0.35, n: n50, spread: 1.1, dur, h, wobble: 0.12, seed: seed + 10 });
  volley(out, cam, t, { from: o.from, to: o.to, t0: o.hundreds - 0.4, n: n100, spread: 1.9, dur, h: h * 1.1, wobble: 0.12, seed: seed + 20, rate: 18 });
};
export type FlopCall = { from: V3; at: V3; t0: number } & FlopOpts & Omit<RocketOpts, "seed">;
/** the cook-pot flop in one call (flopPath + rocket with the fizzle) */
export const flop = (out: Stage, cam: CamInfo, t: number, o: FlopCall) => rocket(out, cam, t, flopPath(o.from, o.at, o.t0, o), { body: true, size: 0.7, rate: 70, width: 0.05, smokeSize: 0.2, trail: 1.2, dustSize: 0.55, smokeCol: ["#d9d5d0", "#8e8a96"], ...o });

// ======================================================================================================
// GPU: shaders (uniform names all start with rk: never the LOOK names uSH / uLitCol / ...)
// ======================================================================================================
const PUFF_VS = /* glsl */ `
attribute vec4 aPS;   // centre (world), radius
attribute vec4 aLit;  // lit albedo (linear), HDR self-glow
attribute vec4 aShd;  // shade albedo (linear), seed
attribute vec4 aSq;   // stretch vector (world: unit direction x (stretch - 1)), glare pickup
uniform float rkSmooth;
varying vec3 vN; varying vec3 vW; varying vec4 vLit; varying vec4 vShd; varying float vGk;
mat3 rkRot(float s) {
  float a = fract(s * 0.6180339) * 6.2831853, b = fract(s * 0.7548777 + 0.3) * 6.2831853, c = fract(s * 0.5698403 + 0.7) * 6.2831853;
  float ca = cos(a), sa = sin(a), cb = cos(b), sb = sin(b), cc = cos(c), sc = sin(c);
  mat3 ry = mat3(ca, 0.0, -sa, 0.0, 1.0, 0.0, sa, 0.0, ca);
  mat3 rx = mat3(1.0, 0.0, 0.0, 0.0, cb, sb, 0.0, -sb, cb);
  mat3 rz = mat3(cc, sc, 0.0, -sc, cc, 0.0, 0.0, 0.0, 1.0);
  return ry * rx * rz;
}
void main() {
  mat3 R = rkRot(aShd.w);
  vec3 p = R * position * aPS.w, n = R * normalize(mix(normal, position, rkSmooth));
  float k = length(aSq.xyz);
  if (k > 1e-4) { vec3 d = aSq.xyz / k; p += d * dot(d, p) * k; n -= d * dot(d, n) * (k / (1.0 + k)); }
  vec3 w = aPS.xyz + p;
  vN = normalize(n);
  vW = w; vLit = aLit; vShd = aShd; vGk = aSq.w;
  gl_Position = projectionMatrix * viewMatrix * vec4(w, 1.0);
}`;
const PUFF_FS = /* glsl */ `
uniform vec3 rkSun; uniform vec3 rkLitK; uniform vec3 rkShdK; uniform vec3 rkAmb; uniform float rkRim;
uniform vec3 rkFogC; uniform vec2 rkFogR;
uniform vec4 rkGlP[ 8 ]; uniform vec3 rkGlC[ 8 ]; uniform int rkGlN;
varying vec3 vN; varying vec3 vW; varying vec4 vLit; varying vec4 vShd; varying float vGk;
void main() {
  vec3 n = normalize(vN);
  float d = dot(n, rkSun);
  float k = smoothstep(-0.14, 0.02, d) * 0.62 + smoothstep(0.34, 0.5, d) * 0.38;
  vec3 c = mix(vShd.rgb * rkShdK, vLit.rgb * rkLitK, k) + vLit.rgb * rkAmb;
  float j = fract(sin(dot(floor(n * 5.0 + 0.5), vec3(12.9898, 78.233, 37.719))) * 43758.5453);
  c *= 0.955 + 0.09 * j;
  vec3 V = normalize(cameraPosition - vW);
  float fr = 1.0 - clamp(dot(n, V), 0.0, 1.0);
  c *= 1.0 - rkRim * smoothstep(0.62, 0.98, fr);
  for (int i = 0; i < 8; i++) {
    if (i >= rkGlN) break;
    vec3 L = rkGlP[i].xyz - vW; float dl = length(L), q = dl / rkGlP[i].w;
    float att = (1.0 / (1.0 + q * q * q * q)) * (1.0 - smoothstep(2.0, 3.0, q));
    float wr = clamp(dot(n, L / max(dl, 1e-3)) * 0.6 + 0.4, 0.0, 1.0);
    c += vLit.rgb * rkGlC[i] * att * wr * vGk;
  }
  c += vLit.rgb * vLit.a;
  c = mix(c, rkFogC, smoothstep(rkFogR.x, rkFogR.y, length(vW - cameraPosition)));
  gl_FragColor = vec4(c, 1.0);
}`;
const HEAD_VS = /* glsl */ `
attribute vec4 aHP;  // nozzle (world), flame length (m)
attribute vec4 aHD;  // flight direction (world, unit), HDR gain
attribute vec4 aHS;  // style, seed, stretch, width
uniform float rkMinPx;
varying vec2 vUv; varying vec4 vS; varying float vG; varying float vLen; varying float vSide;
void main() {
  vec4 c0 = viewMatrix * vec4(aHP.xyz, 1.0);
  vec4 c1 = viewMatrix * vec4(aHP.xyz - aHD.xyz * aHP.w, 1.0);
  float z0 = max(-c0.z, 0.05), z1 = max(-c1.z, 0.05);
  vec2 d = c1.xy / z1 - c0.xy / z0; float L = length(d);
  vec2 ax = L > 1e-7 ? d / L : vec2(0.0, -1.0);
  float side = clamp(L * z0 / aHP.w, 0.0, 1.0);
  vec2 pp = vec2(-ax.y, ax.x);
  float wv = max(aHP.w, rkMinPx * z0 / projectionMatrix[1][1]);
  float len = wv * mix(0.42, 1.0 + aHS.z, side);
  float wd = wv * 0.42 * aHS.w;
  vec2 uv = position.xy;
  if (aHS.x > 2.5) { uv.y = (position.y + 0.3) / 1.3 * 2.0 - 1.0; len = wd; ax = vec2(0.0, 1.0); pp = vec2(1.0, 0.0); } // a round flash
  vec2 off = pp * uv.x * wd + ax * uv.y * len;
  gl_Position = projectionMatrix * vec4(c0.xy + off, c0.z, 1.0);
  vUv = uv; vS = aHS; vG = aHD.w; vLen = len / max(wd, 1e-5); vSide = side;
}`;
const HEAD_FS = /* glsl */ `
uniform float rkTime;
varying vec2 vUv; varying vec4 vS; varying float vG; varying float vLen; varying float vSide;
float rkH(vec2 p) { return fract(sin(dot(p, vec2(127.1, 311.7))) * 43758.5453); }
float rkN(vec2 p) { vec2 i = floor(p), f = fract(p); f = f * f * (3.0 - 2.0 * f);
  return mix(mix(rkH(i), rkH(i + vec2(1.0, 0.0)), f.x), mix(rkH(i + vec2(0.0, 1.0)), rkH(i + vec2(1.0, 1.0)), f.x), f.y); }
void main() {
  float x = vUv.x, y = vUv.y, sd = vS.y;
  int st = int(vS.x + 0.5);
  if (st == 3) {
    // a flash: hot round core, soft glow and a 4-point glint star, all falling to zero inside the quad
    float r = length(vUv), win = 1.0 - smoothstep(0.75, 1.0, r);
    float core = exp(-r * r * 22.0), glow = exp(-r * r * 4.5);
    float star = (exp(-abs(x) * 26.0) * exp(-abs(y) * 2.6) + exp(-abs(y) * 26.0) * exp(-abs(x) * 2.6)) * 0.6;
    vec3 c3 = vec3(1.0, 0.97, 0.88) * (core * 2.2 + star) + vec3(1.0, 0.62, 0.22) * glow * 0.55;
    gl_FragColor = vec4(c3 * win * vG, 1.0);
    return;
  }
  float fl = rkN(vec2(y * 4.0 - rkTime * 21.0, sd * 7.0)) * 0.6 + rkN(vec2(y * 9.0 - rkTime * 37.0, x * 2.0 + sd * 3.0)) * 0.4;
  float w = 0.66 * pow(clamp(1.0 - y, 0.0, 1.0), 0.7) * (0.7 + 0.55 * fl);
  if (y < 0.0) { float yq = y / 0.2; w = 0.66 * sqrt(max(0.0, 1.0 - yq * yq)); }
  float ax = abs(x);
  float body = 1.0 - smoothstep(w * 0.62, w, ax);
  float core = (1.0 - smoothstep(w * 0.12, w * 0.5, ax)) * (1.0 - smoothstep(0.08, 0.55, y));
  // seen end-on (a chase camera behind it): a round, flickering nozzle glow instead of a tongue
  float sk = smoothstep(0.12, 0.55, vSide);
  if (sk < 0.999) {
    float rr = length(vec2(x, (y - 0.35) * vLen)) * (0.92 + 0.16 * fl);
    body = mix(1.0 - smoothstep(0.42, 0.8, rr), body, sk);
    core = mix(1.0 - smoothstep(0.05, 0.38, rr), core, sk);
  }
  vec2 q = vec2(x, (y - 0.35 * (1.0 - sk)) * vLen) * 0.62;
  float halo = exp(-dot(q, q) * 1.3) * (1.0 - smoothstep(0.55, 1.0, abs(x))) * smoothstep(-0.3, -0.1, y) * (1.0 - smoothstep(0.7, 1.0, y));
  vec3 ce = vec3(1.0, 0.195, 0.024), cm = vec3(1.0, 0.644, 0.102), cc = vec3(1.0, 0.896, 0.552);
  if (st == 1) { ce = vec3(1.0, 0.03, 0.04); cm = vec3(1.0, 0.16, 0.12); cc = vec3(1.0, 0.85, 0.85); }
  else if (st == 2) { ce = vec3(1.0, 0.09, 0.012); cm = vec3(1.0, 0.36, 0.05); cc = vec3(1.0, 0.86, 0.5); }
  vec3 c = mix(ce, cm, smoothstep(0.9, 0.15, y)) * body;
  c = mix(c, cc * 1.7, core);
  c += cm * halo * 0.42;
  gl_FragColor = vec4(c * vG, 1.0);
}`;
const SPARK_VS = /* glsl */ `
attribute vec4 aSP;  // position, half width (m)
attribute vec4 aSV;  // velocity (m/s), heat 0..1
attribute vec4 aSG;  // HDR gain, style, smear (s), -
uniform float rkMinPx;
varying vec2 vUv; varying float vHeat; varying float vGain; varying float vSt;
void main() {
  vec4 c0 = viewMatrix * vec4(aSP.xyz, 1.0);
  vec4 c1 = viewMatrix * vec4(aSP.xyz - aSV.xyz * aSG.z, 1.0);
  float z0 = max(-c0.z, 0.05), z1 = max(-c1.z, 0.05);
  vec2 s0 = c0.xy / z0, s1 = c1.xy / z1, d = s1 - s0; float L = length(d);
  vec2 ax = L > 1e-7 ? d / L : vec2(0.0, 1.0), pp = vec2(-ax.y, ax.x);
  // a spark that passes right by the lens would become a fat smear across the frame (a one-frame light pop): one
  // whose apparent width outgrows a thin streak fades out, and every streak stays thin and bounded
  float wRaw = aSP.w / z0, kNear = 1.0 - smoothstep(0.012, 0.03, wRaw);
  float w = min(max(wRaw, rkMinPx / projectionMatrix[1][1]), 0.012);
  float len = min(max(L, w * 2.0), 0.3);
  vec2 s = s0 + pp * position.x * w + ax * position.y * len;
  gl_Position = projectionMatrix * vec4(s * z0, -z0, 1.0);
  vUv = position.xy; vHeat = aSV.w; vGain = aSG.x * min(1.0, w * 2.0 / max(len, 1e-6) * 3.0 + 0.35) * kNear; vSt = aSG.y;
}`;
const SPARK_FS = /* glsl */ `
varying vec2 vUv; varying float vHeat; varying float vGain; varying float vSt;
void main() {
  float a = (1.0 - vUv.x * vUv.x) * (1.0 - smoothstep(0.0, 1.0, vUv.y)) * smoothstep(-0.25, 0.0, vUv.y);
  vec3 c;
  if (vSt > 0.5 && vSt < 1.5) c = mix(vec3(1.0, 0.42, 0.18), vec3(1.0, 0.16, 0.06), vHeat);           // rain lit by the glare
  else if (vSt > 1.5) c = mix(vec3(1.0, 0.95, 0.8), vec3(1.0, 0.55, 0.3), vHeat);                       // pyro glitter
  else c = mix(mix(vec3(1.0, 0.92, 0.62), vec3(1.0, 0.45, 0.08), smoothstep(0.0, 0.55, vHeat)), vec3(0.55, 0.06, 0.01), smoothstep(0.55, 1.0, vHeat));
  gl_FragColor = vec4(c * a * vGain, 1.0);
}`;

// ======================================================================================================
// GPU: geometry
// ======================================================================================================
/** a low-poly puff template (radius 1, flat normals: faceted like the reference's cartoon smoke) */
const puffGeo = (detail: number) => {
  const g0 = new THREE.IcosahedronGeometry(1, detail), g = g0.index ? g0.toNonIndexed() : g0;
  g.deleteAttribute("uv");
  g.computeVertexNormals();
  return g;
};
const quadGeo = (y0: number, y1: number) => {
  const g = new THREE.BufferGeometry();
  g.setAttribute("position", new THREE.BufferAttribute(new Float32Array([-1, y0, 0, 1, y0, 0, 1, y1, 0, -1, y1, 0]), 3));
  g.setIndex([0, 1, 2, 0, 2, 3]);
  return g;
};
type Layer = { geo: THREE.InstancedBufferGeometry; ib: THREE.InstancedInterleavedBuffer; cap: number; stride: number; mesh: THREE.Mesh };
const makeLayer = (tpl: THREE.BufferGeometry, mat: THREE.Material, names: string[], cap: number): Layer => {
  const stride = names.length * 4, geo = new THREE.InstancedBufferGeometry();
  geo.index = tpl.index;
  for (const k of Object.keys(tpl.attributes)) geo.setAttribute(k, tpl.getAttribute(k));
  const ib = new THREE.InstancedInterleavedBuffer(new Float32Array(cap * stride), stride, 1);
  ib.setUsage(THREE.DynamicDrawUsage);
  names.forEach((n, i) => geo.setAttribute(n, new THREE.InterleavedBufferAttribute(ib, 4, i * 4)));
  geo.instanceCount = 0;
  const mesh = new THREE.Mesh(geo, mat);
  mesh.frustumCulled = false; mesh.layers.set(NOINK);
  return { geo, ib, cap, stride, mesh };
};
const upload = (L: Layer, src: Float32Array, n: number) => {
  const m = Math.min(n, L.cap);
  (L.ib.array as Float32Array).set(src.subarray(0, m * L.stride));
  L.ib.clearUpdateRanges(); if (m > 0) L.ib.addUpdateRange(0, m * L.stride);
  L.ib.needsUpdate = true;
  L.geo.instanceCount = m; L.mesh.visible = m > 0;
  return m < n;
};

/** paint per-vertex colours on a (non-indexed) geometry: one colour per triangle from pick(triangle centre) */
const paint = (g: THREE.BufferGeometry, pick: (c: THREE.Vector3, i: number) => string) => {
  const ng = g.index ? g.toNonIndexed() : g, pos = ng.getAttribute("position"), n = pos.count, col = new Float32Array(n * 3), c = new THREE.Vector3(), cc = new THREE.Color();
  for (let i = 0; i < n; i += 3) {
    c.set(0, 0, 0);
    for (let k = 0; k < 3; k++) c.x += pos.getX(i + k) / 3, c.y += pos.getY(i + k) / 3, c.z += pos.getZ(i + k) / 3;
    cc.set(pick(c, i / 3));
    for (let k = 0; k < 3; k++) col.set([cc.r, cc.g, cc.b], (i + k) * 3);
  }
  ng.setAttribute("color", new THREE.BufferAttribute(col, 3));
  if (ng.getAttribute("uv")) ng.deleteAttribute("uv");
  ng.computeVertexNormals();
  return ng;
};
const along = (g: THREE.BufferGeometry) => { g.rotateX(Math.PI / 2); return g; }; // cylinder y axis -> z axis
/** THE MYSORE ROCKET (local +z = nose): a hammered iron tube (0.40 x 0.12 m; cartoon 1.5x for phones) lashed with cord
 *  to the front of a bamboo stick (2.1 m) whose iron spike projects a little beyond the tube. NO fins, NO nose cone. */
const ironGeo = () => {
  const L = 0.4, R = 0.06;
  const tube = paint(along(new THREE.CylinderGeometry(R, R, L, 10, 3)), (c, i) => (hh(i, 3) < 0.18 ? "#7a4a2e" : hh(i, 4) < 0.5 ? "#55504b" : "#3b3633"));
  const parts: THREE.BufferGeometry[] = [tube];
  for (let k = 0; k < 6; k++) { // the ribbed cord sheath over ~80 % of the case
    const ring = paint(along(new THREE.TorusGeometry(R * 1.06, 0.011, 4, 12)), () => (k % 2 ? "#b08a55" : "#9b7646"));
    ring.rotateX(Math.PI / 2); ring.rotateX(-Math.PI / 2); ring.translate(0, 0, -L * 0.42 + k * L * 0.15);
    parts.push(ring);
  }
  const spike = paint(along(new THREE.CylinderGeometry(0.004, 0.012, 0.13, 6)), () => "#2b2b2e");
  spike.translate(R + 0.026, 0, L / 2 + 0.06);
  parts.push(spike);
  return mergeGeometries(parts, false)!;
};
const bambooGeo = () => {
  const R = 0.026, L = 2.1, x = 0.06 + R, z0 = 0.2 - L / 2;
  const stick = paint(along(new THREE.CylinderGeometry(R, R * 1.08, L, 7, 1)), () => "#d6b56b");
  stick.translate(x, 0, z0);
  const parts: THREE.BufferGeometry[] = [stick];
  for (let k = 1; k < 6; k++) {
    const node = paint(along(new THREE.CylinderGeometry(R * 1.18, R * 1.18, 0.03, 7, 1)), () => "#9c7a3f");
    node.translate(x, 0, 0.2 - k * (L / 6));
    parts.push(node);
  }
  for (let k = 0; k < 3; k++) { // the lashing round the stick where it meets the tube
    const band = paint(along(new THREE.CylinderGeometry(R * 1.25, R * 1.25, 0.035, 7, 1)), () => "#b08a55");
    band.translate(x, 0, -0.14 + k * 0.13);
    parts.push(band);
  }
  return mergeGeometries(parts, false)!;
};
/** the tumbril's curved lid (2.0 x 1.0 m, ordnance blue, iron straps); local origin = its centre */
const lidGeo = () => {
  // a cylinder segment round +z, its length turned to x, then its convex side turned up (+y)
  const shell = paint(new THREE.CylinderGeometry(0.62, 0.62, 2.0, 12, 1, false, -0.85, 1.7), (c) => (Math.abs(c.y) > 0.9 ? "#2b2b2e" : "#3e6fa8"));
  shell.rotateZ(Math.PI / 2); shell.rotateX(-Math.PI / 2); shell.translate(0, -0.5, 0);
  const parts: THREE.BufferGeometry[] = [shell];
  for (const x of [-0.55, 0.55]) { const s = paint(new THREE.CylinderGeometry(0.635, 0.635, 0.07, 12, 1, true, -0.85, 1.7), () => "#2b2b2e"); s.rotateZ(Math.PI / 2); s.rotateX(-Math.PI / 2); s.translate(x, -0.5, 0); parts.push(s); }
  return mergeGeometries(parts, false)!;
};
/** a tumbril wheel (diameter 1.35 m, 12 spokes, iron tyre); local axis = x */
const wheelGeo = () => {
  const parts: THREE.BufferGeometry[] = [];
  const rim = paint(new THREE.TorusGeometry(0.62, 0.05, 5, 22), () => "#33557a"); rim.rotateY(Math.PI / 2); parts.push(rim);
  const tyre = paint(new THREE.TorusGeometry(0.665, 0.028, 4, 22), () => "#2b2b2e"); tyre.rotateY(Math.PI / 2); parts.push(tyre);
  const hub = paint(new THREE.CylinderGeometry(0.12, 0.12, 0.26, 10), () => "#2b2b2e"); hub.rotateZ(Math.PI / 2); parts.push(hub);
  for (let k = 0; k < 12; k++) { const s = paint(new THREE.BoxGeometry(0.045, 0.52, 0.045), () => "#33557a"); s.translate(0, 0.36, 0); s.rotateX((k / 12) * TAU); parts.push(s); }
  return mergeGeometries(parts, false)!;
};
const shotGeo = () => paint(new THREE.IcosahedronGeometry(0.1, 1), () => "#2b2b2e");
const plankGeo = () => paint(new THREE.BoxGeometry(0.95, 0.05, 0.15), (c, i) => (i % 5 === 0 ? "#2b4f7c" : "#3e6fa8"));
const scrapGeo = () => {
  const g = new THREE.BufferGeometry(); // an irregular torn paper scrap
  g.setAttribute("position", new THREE.BufferAttribute(new Float32Array([-0.5, 0, -0.38, 0.42, 0, -0.5, 0.55, 0, 0.3, -0.2, 0, 0.5, -0.55, 0, 0.1]), 3));
  g.setIndex([0, 1, 2, 0, 2, 3, 0, 3, 4]);
  return paint(g, (c, i) => (i % 2 ? "#efe3c6" : "#e2d2ad"));
};

// ======================================================================================================
// light per film light (multipliers on the smoke albedo): lit side, shade side, ambient lift, rim, glare pickup
// ======================================================================================================
type SmokeLight = { lit: C3; shd: C3; amb: C3; rim: number; glare: number };
const DAY_LIT: C3 = [1.6, 1.5, 1.32];
const smokeLightOf = (name: string): SmokeLight => {
  const L = lightOf(name);
  const night = name === "night" || name === "stadium" || name.includes("storm");
  const k = (c: number[], i: number, ref: number) => Math.max(0.05, c[i] / ref);
  const lit: C3 = [k(L.lit, 0, DAY_LIT[0]), k(L.lit, 1, DAY_LIT[1]), k(L.lit, 2, DAY_LIT[2])];
  const sh = L.shade.reduce((s, x) => s + x, 0) / 3;
  const shd: C3 = night ? [L.shade[0] * 2.4, L.shade[1] * 2.4, L.shade[2] * 2.0] : [lerp(0.66, L.shade[0] / sh * 0.66, 0.35), lerp(0.66, L.shade[1] / sh * 0.66, 0.35), lerp(0.7, L.shade[2] / sh * 0.7, 0.35)];
  return { lit: night ? [lit[0] * 0.92, lit[1] * 0.86, lit[2] * 0.72] : lit, shd, amb: [L.lift[0] * 1.2, L.lift[1] * 1.2, L.lift[2] * 1.2], rim: night ? 0.18 : 0.24, glare: night ? 1 : 0.12 };
};

// ======================================================================================================
// THE ROCKET SYSTEM (one per canvas)
// ======================================================================================================
export type RocketFrame = SetFrame & { set: SetName };
/** a glare source: world glow radius r (out.glows), smoke-lighting radius rs (tighter: the trail glows only near the head) */
type Light = { p: V3; col: C3; r: number; pri: number; rs: number; world: boolean };
type BodyKind = "iron" | "bamboo";
type DebKind = "lid" | "wheel" | "shot" | "plank" | "scrap";
const PUFF_CAP = 60000, HEAD_CAP = 1200, SPARK_CAP = 16000, BODY_CAP = 160, DEB_CAP: Record<DebKind, number> = { lid: 8, wheel: 16, shot: 96, plank: 64, scrap: 96 };
const PUFF_STRIDE = 16, HEAD_STRIDE = 12, SPARK_STRIDE = 12;
const H_PX = 1920; // the canvas buffer height the LOD thresholds are tuned for (stills and review)

type Ctx = { t: number; cam: THREE.PerspectiveCamera; info: CamInfo; night: boolean; fwd: V3; px: number; frustum: THREE.Frustum; light: string };

export class Rockets {
  readonly group = new THREE.Group();
  private built = false;
  // CPU staging (this frame)
  private P = new Float32Array(PUFF_CAP * PUFF_STRIDE); private np = 0;
  private H = new Float32Array(HEAD_CAP * HEAD_STRIDE); private nh = 0;
  private S = new Float32Array(SPARK_CAP * SPARK_STRIDE); private ns = 0;
  private lights: Light[] = [];
  private bodies: { near: Record<BodyKind, THREE.InstancedMesh>; far: Record<BodyKind, THREE.InstancedMesh>; n: Record<"near" | "far", number> } | null = null;
  private deb: Record<DebKind, { mesh: THREE.InstancedMesh; n: number }> | null = null;
  // GPU layers
  private puffHi: Layer | null = null; private puffLo: Layer | null = null; private heads: Layer | null = null; private sparks: Layer | null = null;
  private puffU = {
    rkSun: { value: new THREE.Vector3(0.4, 0.8, 0.3) }, rkLitK: { value: new THREE.Vector3(1, 1, 1) }, rkShdK: { value: new THREE.Vector3(0.6, 0.6, 0.7) },
    rkAmb: { value: new THREE.Vector3(0.05, 0.05, 0.06) }, rkRim: { value: 0.22 }, rkSmooth: { value: 0.3 },
    rkFogC: { value: new THREE.Vector3(0.8, 0.8, 0.85) }, rkFogR: { value: new THREE.Vector2(80, 1900) },
    rkGlP: { value: Array.from({ length: 8 }, () => new THREE.Vector4()) }, rkGlC: { value: Array.from({ length: 8 }, () => new THREE.Vector3()) }, rkGlN: { value: 0 },
  };
  private headU = { rkTime: { value: 0 }, rkMinPx: { value: 3.2 / H_PX * 2 } };
  private sparkU = { rkMinPx: { value: 1.1 / H_PX * 2 } };
  private tmpQ = new THREE.Quaternion(); private tmpM = new THREE.Matrix4(); private tmpV = new THREE.Vector3(); private tmpS = new THREE.Vector3(); private tmpE = new THREE.Euler();
  private sph = new THREE.Sphere(); private fr = new THREE.Frustum(); private m4 = new THREE.Matrix4();
  private warned = false;
  private stat = { puffs: 0, heads: 0, sparks: 0, bodies: 0, rockets: 0 };

  /** once per canvas (the kit is loaded): instanced layers, materials */
  build(_kit: Kit) {
    if (this.built) return;
    this.built = true;
    const puffMat = new THREE.ShaderMaterial({ vertexShader: PUFF_VS, fragmentShader: PUFF_FS, uniforms: this.puffU, fog: false });
    const P = ["aPS", "aLit", "aShd", "aSq"];
    this.puffHi = makeLayer(puffGeo(1), puffMat, P, 16000);
    this.puffLo = makeLayer(puffGeo(0), puffMat, P, PUFF_CAP);
    const add = { transparent: true, depthWrite: false, blending: THREE.AdditiveBlending, fog: false, side: THREE.DoubleSide } as const;
    this.heads = makeLayer(quadGeo(-0.3, 1), new THREE.ShaderMaterial({ vertexShader: HEAD_VS, fragmentShader: HEAD_FS, uniforms: this.headU, ...add }), ["aHP", "aHD", "aHS"], HEAD_CAP);
    this.sparks = makeLayer(quadGeo(-0.25, 1), new THREE.ShaderMaterial({ vertexShader: SPARK_VS, fragmentShader: SPARK_FS, uniforms: this.sparkU, ...add }), ["aSP", "aSV", "aSG"], SPARK_CAP);
    this.heads.mesh.renderOrder = 7.5; this.sparks.mesh.renderOrder = 7.4;
    for (const L of [this.puffHi, this.puffLo, this.heads, this.sparks]) this.group.add(L.mesh);
    // the iron rocket (near: inked + shadows; far: NOINK)
    const ironM = lam("rk_iron", () => ({ color: "#ffffff", vertexColors: true, flatShading: true }), SURF.iron);
    const bambooM = lam("rk_bamboo", () => ({ color: "#ffffff", vertexColors: true }), SURF.wood);
    const ig = ironGeo(), bg = bambooGeo();
    const mk = (g: THREE.BufferGeometry, m: THREE.Material, near: boolean) => {
      const im = new THREE.InstancedMesh(g, m, BODY_CAP);
      im.instanceMatrix.setUsage(THREE.DynamicDrawUsage); im.count = 0; im.frustumCulled = false; im.visible = false;
      if (near) { im.castShadow = true; im.receiveShadow = true; } else im.layers.set(NOINK);
      this.group.add(im);
      return im;
    };
    this.bodies = { near: { iron: mk(ig, ironM, true), bamboo: mk(bg, bambooM, true) }, far: { iron: mk(ig, ironM, false), bamboo: mk(bg, bambooM, false) }, n: { near: 0, far: 0 } };
    // debris
    const dm = (key: string, surf: object, side = false) => lam(key, () => ({ color: "#ffffff", vertexColors: true, ...(side ? { side: THREE.DoubleSide } : {}) }), surf);
    const geos: Record<DebKind, [THREE.BufferGeometry, THREE.Material]> = {
      lid: [lidGeo(), dm("rk_lid", SURF.paint, true)], wheel: [wheelGeo(), dm("rk_wheel", SURF.paint)], shot: [shotGeo(), dm("rk_shot", SURF.iron)],
      plank: [plankGeo(), dm("rk_plank", SURF.paint)], scrap: [scrapGeo(), dm("rk_scrap", SURF.paint, true)],
    };
    this.deb = Object.fromEntries((Object.keys(geos) as DebKind[]).map((k) => {
      const im = new THREE.InstancedMesh(geos[k][0], geos[k][1], DEB_CAP[k]);
      im.instanceMatrix.setUsage(THREE.DynamicDrawUsage); im.count = 0; im.frustumCulled = false; im.visible = false; im.castShadow = true; im.receiveShadow = true;
      this.group.add(im);
      return [k, { mesh: im, n: 0 }];
    })) as Record<DebKind, { mesh: THREE.InstancedMesh; n: number }>;
  }

  /** what this canvas drew this frame (perf checks) */
  stats() { return { ...this.stat }; }

  /** every frame, after the set and the cast: draw this frame's requests (pure function of fr.t and the requests) */
  update(fr: RocketFrame) {
    if (!this.built) this.build({});
    for (const s of SCRIPTS) if (s.set === fr.set || s.set === "*") { try { s.fn(fr); } catch (e) { console.warn("rocketfx: script failed", e); } }
    const reqs = CH.get(fr.out) ?? [];
    CH.delete(fr.out);
    // the scene's / set's own glows this frame (cook-fires, lamps): they light the smoke too (never re-pushed)
    const stageL: Light[] = fr.out.glows.map((g) => ({ p: g.p, col: [g.col[0], g.col[1], g.col[2]] as C3, r: g.r, pri: 1, rs: g.r * 0.6, world: false }));
    this.np = this.nh = this.ns = 0; this.lights = [];
    this.bodies!.n.near = this.bodies!.n.far = 0;
    for (const d of Object.values(this.deb!)) d.n = 0;
    this.stat = { puffs: 0, heads: 0, sparks: 0, bodies: 0, rockets: 0 };
    const cam = fr.cam, fwdV = cam.getWorldDirection(this.tmpV);
    const night = fr.light === "night" || fr.light === "stadium" || String(fr.light).includes("storm");
    this.fr.setFromProjectionMatrix(this.m4.multiplyMatrices(cam.projectionMatrix, cam.matrixWorldInverse));
    const c: Ctx = { t: fr.t, cam, info: fr.info, night, fwd: [fwdV.x, fwdV.y, fwdV.z], px: H_PX / 2 / Math.tan((cam.fov * Math.PI) / 360), frustum: this.fr, light: fr.light };
    // glare-lit layers (cloud base, rain) need every light of the frame: draw them last
    const late: Req[] = [];
    for (const r of reqs) {
      if (r.k === "glareSky" || r.k === "glareRain") { late.push(r); continue; }
      try { this.handle(r, c, fr); } catch (e) { console.warn("rocketfx: request failed", r.k, e); }
    }
    // the lights: the nearest few light the smoke (own uniforms) and the world (out.glows)
    const foc: V3 = [cam.position.x + c.fwd[0] * 12, cam.position.y + c.fwd[1] * 12, cam.position.z + c.fwd[2] * 12];
    const ls = this.lights.map((l) => ({ l, d: Math.hypot(l.p[0] - foc[0], l.p[1] - foc[1], l.p[2] - foc[2]) / Math.max(0.3, l.pri) })).sort((a, b) => a.d - b.d).map((x) => x.l);
    for (const r of late) { try { this.handle(r, c, fr, ls); } catch (e) { console.warn("rocketfx: request failed", r.k, e); } }
    const U = this.puffU, SL = smokeLightOf(fr.light), L = lightOf(fr.light);
    // the best n lights, each WEIGHTED by how far its score is from the first one left out: a light fades in / out as
    // it enters / leaves the set (no one-frame pop on a card or a puff), a pure function of this frame's lights
    const pick = (cand: Light[], n: number) => {
      const sc = cand.map((l) => ({ l, s: Math.hypot(l.p[0] - foc[0], l.p[1] - foc[1], l.p[2] - foc[2]) / Math.max(0.3, l.pri) / Math.max(0.02, (l.col[0] + l.col[1] + l.col[2]) / 3) }))
        .filter((x) => Number.isFinite(x.s)).sort((a, b) => a.s - b.s);
      const cut = sc.length > n ? sc[n].s : Infinity;
      return sc.slice(0, n).map(({ l, s }) => ({ l, w: cut === Infinity ? 1 : smooth((cut - s) / (0.35 * cut)) })).filter((x) => x.w > 0.004);
    };
    const sm = pick([...this.lights, ...stageL], 8);
    sm.forEach(({ l, w }, i) => { U.rkGlP.value[i].set(l.p[0], l.p[1], l.p[2], l.rs); U.rkGlC.value[i].set(l.col[0] * w * SL.glare, l.col[1] * w * SL.glare, l.col[2] * w * SL.glare); });
    U.rkGlN.value = sm.length;
    for (const { l, w } of pick(this.lights.filter((l) => l.world), 6)) fr.out.glows.push({ p: l.p, col: [l.col[0] * w, l.col[1] * w, l.col[2] * w], r: l.r });
    const sun = fr.info.sun;
    if (sun) U.rkSun.value.copy(sun).normalize(); else U.rkSun.value.set(0.4, 0.8, 0.3).normalize();
    U.rkLitK.value.set(...SL.lit); U.rkShdK.value.set(...SL.shd); U.rkAmb.value.set(...SL.amb); U.rkRim.value = SL.rim;
    const fc = lin(L.fog); U.rkFogC.value.set(fc[0], fc[1], fc[2]); U.rkFogR.value.set(L.fogNear, L.fogFar);
    this.headU.rkTime.value = fr.t;
    // upload
    this.flushPuffs(c);
    const overH = upload(this.heads!, this.H, this.nh), overS = upload(this.sparks!, this.S, this.ns);
    if ((overH || overS) && !this.warned) { this.warned = true; console.warn("rocketfx: instance capacity reached (heads / sparks)"); }
    for (const tier of ["near", "far"] as const) for (const k of ["iron", "bamboo"] as BodyKind[]) {
      const im = this.bodies![tier][k]; im.count = this.bodies!.n[tier]; im.visible = im.count > 0; im.instanceMatrix.needsUpdate = true;
    }
    for (const d of Object.values(this.deb!)) { d.mesh.count = d.n; d.mesh.visible = d.n > 0; d.mesh.instanceMatrix.needsUpdate = true; }
    this.stat.heads = this.nh; this.stat.sparks = this.ns; this.stat.bodies = this.bodies!.n.near + this.bodies!.n.far;
  }

  // ---------------- emitters ----------------
  /** one toon puff; st = optional world stretch vector (unit direction x (stretch - 1)) */
  private puff(x: number, y: number, z: number, r: number, lit: C3, shd: C3, e: number, seed: number, gk = 1, st?: V3) {
    if (!(r > 0.004) || this.np >= PUFF_CAP || !Number.isFinite(x + y + z + r + e)) return; // never let a NaN reach the HDR buffer (the bloom spreads it)
    const o = this.np++ * PUFF_STRIDE, A = this.P;
    A[o] = x; A[o + 1] = y; A[o + 2] = z; A[o + 3] = r;
    A[o + 4] = lit[0]; A[o + 5] = lit[1]; A[o + 6] = lit[2]; A[o + 7] = e;
    A[o + 8] = shd[0]; A[o + 9] = shd[1]; A[o + 10] = shd[2]; A[o + 11] = seed;
    A[o + 12] = st ? st[0] : 0; A[o + 13] = st ? st[1] : 0; A[o + 14] = st ? st[2] : 0; A[o + 15] = gk;
  }
  private head(p: V3, d: V3, size: number, gain: number, style: number, seed: number, stretch = 0.9, width = 1) {
    if (this.nh >= HEAD_CAP || !(gain > 0.01) || !Number.isFinite(p[0] + p[1] + p[2] + d[0] + d[1] + d[2] + size + gain)) return;
    const o = this.nh++ * HEAD_STRIDE, A = this.H;
    A[o] = p[0]; A[o + 1] = p[1]; A[o + 2] = p[2]; A[o + 3] = size;
    A[o + 4] = d[0]; A[o + 5] = d[1]; A[o + 6] = d[2]; A[o + 7] = gain;
    A[o + 8] = style; A[o + 9] = seed % 97; A[o + 10] = stretch; A[o + 11] = width;
  }
  private spark(x: number, y: number, z: number, w: number, vx: number, vy: number, vz: number, heat: number, gain: number, style = 0, smear = 0.035) {
    if (this.ns >= SPARK_CAP || !(gain > 0.01) || !Number.isFinite(x + y + z + vx + vy + vz + w + gain + heat)) return;
    const o = this.ns++ * SPARK_STRIDE, A = this.S;
    A[o] = x; A[o + 1] = y; A[o + 2] = z; A[o + 3] = w;
    A[o + 4] = vx; A[o + 5] = vy; A[o + 6] = vz; A[o + 7] = heat;
    A[o + 8] = gain; A[o + 9] = style; A[o + 10] = smear; A[o + 11] = 0;
  }
  private light(p: V3, col: C3, r: number, pri = 1, rs = r * 0.4, world = true) {
    if (!(r > 0.05) || !(rs > 0.05) || !Number.isFinite(p[0] + p[1] + p[2] + col[0] + col[1] + col[2])) return;
    this.lights.push({ p, col, r, pri, rs, world });
  }
  private body(c: Ctx, p: V3, d: V3, roll: number, s: number) {
    const B = this.bodies!, dist = Math.hypot(p[0] - c.cam.position.x, p[1] - c.cam.position.y, p[2] - c.cam.position.z);
    if ((2.2 * s) / dist * c.px < 5) return; // too small to read: the flame and smoke carry it
    if (!c.frustum.intersectsSphere(this.sph.set(this.tmpV.set(p[0], p[1], p[2]), 2.2 * s))) return;
    const tier = dist < 32 ? "near" : "far";
    if (B.n[tier] >= BODY_CAP) return;
    this.tmpQ.setFromUnitVectors(this.tmpS.set(0, 0, 1), this.tmpV.set(d[0], d[1], d[2]).normalize());
    const qr = new THREE.Quaternion().setFromAxisAngle(this.tmpS.set(0, 0, 1), roll);
    this.tmpQ.multiply(qr);
    this.tmpM.compose(this.tmpV.set(p[0], p[1], p[2]), this.tmpQ, this.tmpS.set(s, s, s));
    const i = B.n[tier]++;
    B[tier].iron.setMatrixAt(i, this.tmpM); B[tier].bamboo.setMatrixAt(i, this.tmpM);
  }
  private debris(k: DebKind, p: V3, q: THREE.Quaternion, s = 1) {
    const D = this.deb![k];
    if (D.n >= DEB_CAP[k]) return;
    this.tmpM.compose(this.tmpV.set(p[0], p[1], p[2]), q, this.tmpS.set(s, s, s));
    D.mesh.setMatrixAt(D.n++, this.tmpM);
  }
  /** cull puffs outside the view, split near (detailed) / far (low-poly), upload */
  private flushPuffs(c: Ctx) {
    const A = this.P, hi = this.puffHi!, lo = this.puffLo!, HA = hi.ib.array as Float32Array, LA = lo.ib.array as Float32Array;
    let nh = 0, nl = 0;
    const cp = c.cam.position;
    for (let i = 0; i < this.np; i++) {
      const o = i * PUFF_STRIDE, r = A[o + 3];
      this.sph.center.set(A[o], A[o + 1], A[o + 2]); this.sph.radius = r * 1.2;
      if (!c.frustum.intersectsSphere(this.sph)) continue;
      const d = Math.hypot(A[o] - cp.x, A[o + 1] - cp.y, A[o + 2] - cp.z), rpx = (r / Math.max(0.1, d)) * c.px;
      if (rpx < 0.35) continue;
      if (rpx > 9 && nh < hi.cap) { HA.set(A.subarray(o, o + PUFF_STRIDE), nh * PUFF_STRIDE); nh++; }
      else if (nl < lo.cap) { LA.set(A.subarray(o, o + PUFF_STRIDE), nl * PUFF_STRIDE); nl++; }
    }
    for (const [L, n] of [[hi, nh], [lo, nl]] as const) {
      L.ib.clearUpdateRanges(); if (n > 0) L.ib.addUpdateRange(0, n * PUFF_STRIDE);
      L.ib.needsUpdate = true; L.geo.instanceCount = n; L.mesh.visible = n > 0;
    }
    this.stat.puffs = nh + nl;
  }

  // ---------------- request dispatch ----------------
  private handle(r: Req, c: Ctx, fr: RocketFrame, ls: Light[] = []) {
    switch (r.k) {
      case "rocket": this.drawRocket(c, fr, r.path, r.o); break;
      case "volley": this.drawVolley(c, fr, r.o); break;
      case "blast": this.drawBlast(c, fr, r.p, r.t0, r.size, r.seed, r.o); break;
      case "salvo": this.drawSalvo(c, fr, r.o); break;
      case "pyro": this.drawPyro(c, fr, r.o); break;
      case "launch": this.drawLaunch(c, r.p, r.dir, r.t0, r.size, r.seed, r.col); break;
      case "dust": this.drawDust(c, r.p, r.t0, r.size, r.seed, r.col, r.n, r.dur); break;
      case "fuse": this.drawFuse(c, fr, r.p, r.o); break;
      case "bank": this.drawBank(c, r.o); break;
      case "whiteout": this.drawWhiteout(c, r.o); break;
      case "whistle": this.drawWhistle(c, fr, r.p, r.o); break;
      case "paper": this.drawPaper(c, fr, r.p, r.t0, r.o); break;
      case "puff": this.puff(r.p[0], r.p[1], r.p[2], r.r, lin(r.col[0]), lin(r.col[1]), r.e, r.seed); break;
      case "muzzle": this.drawMuzzle(c, r.p, r.t0, r.o); break;
      case "glareSky": this.drawGlareSky(c, r.o, ls); break;
      case "glareRain": this.drawGlareRain(c, r.o, ls); break;
    }
  }

  // ---------------- one rocket ----------------
  private drawRocket(c: Ctx, fr: RocketFrame, path: RocketPath, o: RocketOpts) {
    const t = c.t, seed = o.seed ?? 1, t0 = path.t0 ?? t - 2, life = o.trail ?? 2.6;
    const t1 = path.t1 ?? t0 + 3;
    if (t < t0 - 0.05 || t > t1 + life + 0.5) return;
    this.stat.rockets++;
    const style0: RocketStyle = o.style ?? "mysore", morph = o.morph, mT = morph?.t0 ?? 1e9, mD = morph?.dur ?? 0.45;
    const styleAt = (te: number): RocketStyle => (morph ? (te < mT ? style0 : "mysore") : style0);
    const thrustF = path.thrust ?? (() => 1);
    const tOut = Math.min(path.tOut ?? t1, t1);
    const pose = pathPose(path, t);
    const flying = !!pose && t <= tOut;
    const thr = flying ? thrustF(t) : 0;
    // the flame never pops: in over 3 frames at launch, out over 4 before the path ends
    const lk = smooth((t - t0) / 0.1) * (1 - smooth((t - (t1 - 0.13)) / 0.13)) * (path.tOut !== undefined ? 1 - smooth((t - path.tOut + 0.13) / 0.13) : 1);
    // --- smoke trail ---
    if (o.smoke !== false) this.trail(c, path, o, styleAt, seed, life, tOut);
    // --- the head ---
    if (pose) {
      const st = styleAt(t), sMul = st === "congreve" ? 1.6 : st === "pyro" ? 1.15 : 1;
      const size = (o.size ?? 0.9) * sMul, gain = (o.gain ?? 1) * (st === "pyro" ? 7 : st === "congreve" ? 5.5 : 4.2);
      const noz: V3 = [pose.p[0] - pose.dir[0] * 0.22, pose.p[1] - pose.dir[1] * 0.22, pose.p[2] - pose.dir[2] * 0.22];
      const fl = 0.88 + 0.12 * Math.sin(t * 23 + seed) * Math.sin(t * 13 + seed * 2);
      // the morph flash: white burst + the body scaling in
      let flash = 0, bodyK = st === "mysore" ? 1 : 0;
      if (morph) { const u = (t - mT) / mD; flash = u > -0.15 && u < 1 ? Math.sin(Math.PI * clamp01(u + 0.15)) : 0; bodyK = smooth(u * 1.4); }
      if (thr > 0.02) {
        const styleN = st === "pyro" ? 1 : st === "congreve" ? 2 : 0;
        // a rocket WHOOSHING past the lens (its head jumps > 5 % of the frame height between frames) fades its flame: a
        // flame quad that big for one frame reads as a light pop on whatever it crosses
        let kw = 1;
        const pv = path(t - 1 / 30);
        if (pv) {
          const A = this.tmpV.set(pose.p[0], pose.p[1], pose.p[2]).project(c.cam), ax = A.x, ay = A.y, az = A.z;
          const Bv = this.tmpS.set(pv[0], pv[1], pv[2]).project(c.cam);
          if (az < 1 && Bv.z < 1) kw = 1 - smooth((Math.hypot((ax - Bv.x) * c.cam.aspect, ay - Bv.y) - 0.1) / 0.2);
        }
        // ... and one flying almost AT the lens: a flame filling more than ~18-30 % of the frame height fades (the flop by
        // the cook-pot or a followed rocket stay well under it)
        const dCam = Math.hypot(pose.p[0] - c.cam.position.x, pose.p[1] - c.cam.position.y, pose.p[2] - c.cam.position.z);
        kw *= 1 - smooth(((size / Math.max(0.05, dCam)) * c.px / H_PX - 0.18) / 0.12);
        this.head(noz, pose.dir, size * (0.45 + 0.55 * thr) * fl, gain * thr * fl * lk * kw, styleN, seed, st === "pyro" ? 0.6 : 0.95, st === "pyro" ? 0.8 : 1);
        if (flash > 0.01) this.head(pose.p, pose.dir, size * (1.2 + 2.2 * flash), 6 * flash, 3, seed + 5, 0.1, 2.2);
        // exhaust sparks
        const rate = (o.sparks ?? (st === "pyro" ? 150 : 34)) * thr;
        if (rate > 0) this.exhaustSparks(path, t, rate, seed, st, Math.max(t0, t - (st === "pyro" ? 1.0 : 0.45)), Math.min(t, tOut));
      }
      // the iron rocket itself
      const showBody = (o.body ?? (o.size ?? 0.9) >= 0.5) && bodyK > 0.02 && st !== "congreve";
      if (showBody) {
        const roll = path.dir ? 0 : (t - t0) * 2.4 + seed;
        this.body(c, pose.p, pose.dir, roll, (o.bodyScale ?? 1) * bodyK * (1 + 0.25 * flash));
      }
      if (morph && flash > 0.02) glare(fr.out, pose.p, (o.size ?? 0.9) * 3.5, t, { k: flash, gain: 6, aspect: 1.6 });
    }
    // --- the glare: averaged over the last 4 frames (position weighted by brightness), so a rocket's light fades in /
    //     out, sputters and moves past a face without a one-frame jump (a pure function of t). By day it lights only its
    //     own smoke (a flame is nothing next to the sun, and a passing light strobes the cards) unless light: true.
    {
      let sI = 0, sx = 0, sy = 0, sz = 0;
      for (let k = 0; k < 4; k++) {
        const tk = t - k / 30, pk = path(tk);
        if (!pk || tk < t0 || tk > tOut) continue;
        const ik = smooth((tk - t0) / 0.1) * (1 - smooth((tk - (t1 - 0.13)) / 0.13)) * (path.tOut !== undefined ? 1 - smooth((tk - path.tOut + 0.13) / 0.13) : 1) * thrustF(tk);
        sI += ik; sx += pk[0] * ik; sy += pk[1] * ik; sz += pk[2] * ik;
      }
      if (sI > 0.004) {
        const I = sI / 4, P: V3 = [sx / sI, sy / sI, sz / sI], st = styleAt(t), world = o.light ?? (c.night || st !== "mysore");
        if (world) this.light(P, st === "pyro" ? [1.6 * I, 0.25 * I, 0.2 * I] : [1.2 * I, 0.48 * I, 0.14 * I], (st === "congreve" ? 26 : 12) * (o.gain ?? 1), st === "congreve" ? 1.6 : 1);
        else this.light(P, [1.0 * I, 0.5 * I, 0.16 * I], 3.5, 0.4, 1.4, false);
      }
    }
    // --- launch puff ---
    const lp = path(t0 + 1e-3);
    const launchOn = o.launch ?? (lp ? lp[1] < 1.6 && styleAt(t0) === "mysore" : false);
    if (launchOn && lp && t - t0 < 3.2) {
      const p1 = path(t0 + 0.05) ?? lp, dir = norm3(sub3(p1, lp));
      this.drawLaunch(c, lp, dir, t0, Math.max(0.3, Math.min(1.6, (o.size ?? 0.9) / 0.9)), seed, PAL.smoke);
    }
    // --- dust where it strikes the ground ---
    if ((o.dust ?? true) && path.bounces) {
      path.bounces.forEach((tb, i) => {
        if (t < tb || t > tb + 2.4) return;
        const q = path(Math.max(t0, tb - 1e-3)) ?? path(tb - 0.02);
        if (q) this.drawDust(c, [q[0], path.ground ?? q[1] - 0.16, q[2]], tb, (o.dustSize ?? 1.5) * (1 - 0.13 * i), seed * 13 + i, PAL.dust, 10, 1.8);
        if (q && t - tb < 0.25) for (let k = 0; k < 10; k++) { // a few sparks off the strike
          const a = t - tb, life2 = 0.2 + 0.15 * hh(k, seed + i), v = sph(0.55 + 0.45 * hh(k, seed + 3 + i), hh(k, seed + 4 + i));
          if (a < life2) this.spark(q[0] + v[0] * 4 * a, q[1] + Math.abs(v[1]) * 4 * a - 4.9 * a * a, q[2] + v[2] * 4 * a, 0.02, v[0] * 4, Math.abs(v[1]) * 4 - 9.8 * a, v[2] * 4, a / life2, 3 * smooth(a / 0.08));
        }
      });
    }
    // --- the fizzle: when the flame dies, a sad grey "pfft" and a thin wisp curling up ---
    if (path.tOut !== undefined && t >= path.tOut - 0.02) {
      const q = path(path.tOut) ?? path(path.tOut - 0.02), a = t - path.tOut;
      if (q && a < 5) {
        const g = path.ground ?? q[1] - 0.1;
        // pale warm-grey smoke with a lighter core: by night it glows softly (lit by the fire it lies by), never a dark blob
        const pL = lin("#e8ddd0"), pS = lin("#a89e98"), cL = lin("#fbf5ec"), cS = lin("#d8cec4"), night = c.night;
        if (a < 0.9) {
          const u = a / 0.9;
          for (let k = 0; k < 4; k++) { // the pfft
            const ang = hh(k, seed + 31) * TAU, rr = 0.18 + 0.35 * easeOut(u * 1.5);
            this.puff(q[0] + Math.cos(ang) * rr * 0.6, g + 0.15 + 0.25 * u + k * 0.05, q[2] + Math.sin(ang) * rr * 0.6, (0.16 + 0.12 * hh(k, seed)) * (1 - u * 0.7), pL, pS, (night ? 0.3 : 0.04) * (1 - 0.6 * u), seed * 3 + k);
          }
          // the lighter core, a little toward the lens so it reads inside the cluster
          const cp = c.cam.position, tc = norm3([cp.x - q[0], cp.y - g - 0.3, cp.z - q[2]]);
          this.puff(q[0] + tc[0] * 0.12, g + 0.3 + 0.25 * u + tc[1] * 0.12, q[2] + tc[2] * 0.12, 0.13 * (1 - u * 0.6), cL, cS, (night ? 0.55 : 0.1) * (1 - 0.7 * u), seed * 3 + 7);
        }
        for (let k = 0; k < 9; k++) { // the wisp: small puffs rising and curling, thinning
          const te = path.tOut + k * 0.28, age = t - te;
          if (age < 0 || age > 2.4) continue;
          const u = age / 2.4, sw = Math.sin(age * 3 + k) * 0.12 * (1 + u * 2);
          this.puff(q[0] + sw, g + 0.2 + age * 0.55, q[2] + Math.cos(age * 2.3 + k) * 0.08 * (1 + u * 2), 0.07 + 0.09 * u - 0.12 * smooth((u - 0.6) / 0.4), lin("#eee6dc"), lin("#aea6a2"), night ? 0.22 * (1 - u) : 0, seed * 5 + k);
        }
      }
    }
  }

  /** the smoke trail as a chain of toon puffs on a fixed emission grid (k / rate s after launch): each puff is born at
   *  the nozzle, grows, drifts downwind, rises, greys and dissolves; a short "jet" of young puffs fills the gap to the
   *  flame. Stable from frame to frame (no popping), whatever the frame order. */
  private trail(c: Ctx, path: RocketPath, o: RocketOpts, styleAt: (te: number) => RocketStyle, seed: number, life: number, tOut: number) {
    const t = c.t, t0 = path.t0 ?? t - life, cp = c.cam.position;
    const r0 = o.width ?? 0.14, r1 = o.smokeSize ?? 0.85, bodyS = o.bodyScale ?? 1, flameL = o.size ?? 0.9;
    // the emission rate: from the flight speed so neighbouring puffs overlap (stable per rocket)
    const pm = path(t0 + 0.6) ?? path(t0 + 0.2), pa = path(t0 + 0.05);
    const v = pm && pa ? len3(sub3(pm, pa)) / 0.55 : 30;
    const rate = o.rate ?? Math.max(14, Math.min(80, v / (1.1 * (r0 + 0.3 * r1))));
    const wind = o.wind ?? [0.7, 0.05, 0.3], rise = 0.35, turb = 0.45 * r1;
    const cf0 = o.smokeCol ?? PAL.smoke;
    const freshL = lin(cf0[0]), freshS = lin(cf0[1]), oldL = lin(PAL.smokeOld[0]), oldS = lin(PAL.smokeOld[1]);
    const pyL = lin(PAL.pyro[0]), pyS = lin(PAL.pyro[1]), cgL = lin(PAL.congreve[0]), cgS = lin(PAL.congreve[1]);
    const thrustF = path.thrust ?? (() => 1);
    const tEnd = Math.min(t, tOut);
    const kA = Math.ceil((Math.max(t0, t - life) - t0) * rate), kB = Math.floor((tEnd - t0) * rate);
    const emit = (te: number, k: number, young: boolean) => {
      const age = t - te;
      if (age < 0) return;
      const q = path(te);
      if (!q) return;
      const thr = thrustF(te);
      if (thr < 0.05 && !young) return;
      const st = styleAt(te), u = age / life;
      const g1 = st === "pyro" ? 0.5 : st === "congreve" ? 1.25 : 1;
      const h0 = hh(k, seed), h4 = hh(k, seed + 4), h5 = hh(k, seed + 5);
      let r = (r0 + (r1 * g1 - r0) * (1 - Math.exp(-age * 2.4))) * (0.62 + 0.76 * h0 * h0 + 0.12 * h4);
      r *= 1 - smooth((u - 0.68) / 0.32);
      r *= 0.55 + 0.45 * thr;
      if (r < 0.01) return;
      const tb = turb * Math.min(1, age * 1.4);
      let x = q[0] + wind[0] * age + (hh(k, seed + 1) - 0.5) * tb * 2;
      let y = q[1] + wind[1] * age + rise * age * age / (age + 0.6) + (hh(k, seed + 2) - 0.5) * tb;
      let z = q[2] + wind[2] * age + (hh(k, seed + 3) - 0.5) * tb * 2;
      const cg = smooth(u * 1.25);
      let L: C3, S: C3;
      if (st === "pyro") { L = mixC(pyL, oldL, cg * 0.6); S = mixC(pyS, oldS, cg * 0.6); }
      else if (st === "congreve") { L = mixC(cgL, oldL, cg); S = mixC(cgS, oldS, cg); }
      else { L = mixC(freshL, oldL, cg); S = mixC(freshS, oldS, cg); }
      // the youngest smoke glows from the flame
      const heat = Math.max(0, 1 - age / 0.14) * (st === "pyro" ? 1.4 : 0.9) * thr, gk = c.night ? 1 : 0.5;
      // stretched along the trail (neighbours merge into one billowing tube): long and thin when young, rounder old
      const qb = path(te - 0.02) ?? path(te + 0.02);
      let dx = 0, dy = 0, dz = 0;
      if (qb) { dx = q[0] - qb[0]; dy = q[1] - qb[1]; dz = q[2] - qb[2]; const dl = Math.hypot(dx, dy, dz) || 1; dx /= dl; dy /= dl; dz /= dl; if (!path(te - 0.02)) { dx = -dx; dy = -dy; dz = -dz; } }
      const sk = (young ? 1.6 : 0.45 + 1.0 * Math.exp(-age * 2.2)) * (0.8 + 0.4 * h5);
      // born at the NOZZLE, young smoke behind the flame, the stretch reaching backward only: the flame and the iron
      // rocket always stay in front of their own smoke
      const back = 0.3 * bodyS + flameL * 0.55 * Math.max(0, 1 - age / 0.3) + r * sk;
      x -= dx * back; y -= dy * back; z -= dz * back;
      // keep the lens clear (a chase camera rides inside the trail)
      const dc = Math.hypot(x - cp.x, y - cp.y, z - cp.z);
      if (dc < r + 1.6) { r *= smooth((dc - 0.6) / (r + 1.0)); if (r < 0.02) return; }
      this.puff(x, y, z, r, L, S, heat, (k * 0.618 + seed * 0.37) % 97, gk, [dx * sk, dy * sk, dz * sk]);
      // lumps: every few puffs a smaller satellite off to one side (a billowing, uneven outline)
      if (!young && age > 0.12 && k % 3 !== 0) {
        const d = sph(hh(k, seed + 7), hh(k, seed + 8)), off = r * (0.55 + 0.25 * h5);
        x += d[0] * off; y += d[1] * off * 0.8; z += d[2] * off;
        this.puff(x, y, z, r * (0.42 + 0.22 * h4), L, S, heat * 0.5, (k * 0.618 + seed * 0.37 + 41.3) % 97, gk);
      }
    };
    for (let k = kA; k <= kB; k++) emit(t0 + k / rate, k, false);
    // the jet: a few young puffs between the newest grid puff and the flame (they ride with the head)
    if (t <= tOut && t >= t0) {
      const newest = t0 + kB / rate;
      for (let j = 1; j <= 3; j++) { const te = t - (j / 4) * (t - newest); if (te > newest + 1e-4 && te > t0) emit(te, kB + 1000 + j, true); }
    }
  }

  private exhaustSparks(path: RocketPath, t: number, rate: number, seed: number, st: RocketStyle, ta: number, tb: number) {
    const t0 = path.t0 ?? 0, kA = Math.ceil((ta - t0) * rate), kB = Math.floor((tb - t0) * rate), pyro = st === "pyro";
    for (let k = kA; k <= kB; k++) {
      const te = t0 + k / rate, a = t - te, lifeK = (pyro ? 0.45 : 0.18) + (pyro ? 0.55 : 0.26) * hh(k, seed + 41);
      if (a < 0 || a > lifeK) continue;
      const P = pathPose(path, te);
      if (!P) continue;
      const v = sph(hh(k, seed + 42), hh(k, seed + 43)), sp = pyro ? 2.5 + 3 * hh(k, seed + 44) : 5 + 7 * hh(k, seed + 44), spread = pyro ? 2.2 : 2.6;
      const vx = -P.dir[0] * sp + v[0] * spread, vy = -P.dir[1] * sp + v[1] * spread, vz = -P.dir[2] * sp + v[2] * spread;
      const g = pyro ? 2.5 : 9.8, nz: V3 = [P.p[0] - P.dir[0] * 0.25, P.p[1] - P.dir[1] * 0.25, P.p[2] - P.dir[2] * 0.25];
      const tw = pyro ? (Math.sin(t * 40 + k * 7.1) > 0.2 ? 1 : 0.25) : 1;
      this.spark(nz[0] + vx * a, nz[1] + vy * a - 0.5 * g * a * a, nz[2] + vz * a, pyro ? 0.025 : 0.018, vx, vy - g * a, vz, a / lifeK, (pyro ? 4 : 3.2) * (1 - 0.5 * a / lifeK) * tw, pyro ? 2 : 0);
    }
  }

  // ---------------- volley ----------------
  private drawVolley(c: Ctx, fr: RocketFrame, o: VolleyOpts) {
    const seed = o.seed ?? 7, dur = o.dur ?? 1.8, spread = o.spread ?? 1.2, life = o.trail ?? 2.4, dep = o.depth ?? 1.5;
    const kind = o.kind ?? ((o.wobble ?? 0) >= 0.5 ? "cork" : "arc");
    for (let i = 0; i < o.n; i++) {
      const t0 = o.t0 + spread * hh(i, seed), di = dur * (0.85 + 0.3 * hh(i, seed + 3));
      if (c.t < t0 - 0.05 || c.t > t0 + di + life + 0.6) continue;
      const a0 = lerp3(o.from[0], o.from[1], hh(i, seed + 1)), b0 = lerp3(o.to[0], o.to[1], hh(i, seed + 2));
      const sa = sideOf(sub3(b0, a0)), ja = (hh(i, seed + 5) - 0.5) * dep, jb = (hh(i, seed + 6) - 0.5) * dep * 2.5;
      const a: V3 = [a0[0] + sa[0] * ja, a0[1], a0[2] + sa[2] * ja], b: V3 = [b0[0] + sa[0] * jb, b0[1], b0[2] + sa[2] * jb];
      const s2 = seed * 31 + i, h = (o.h ?? 6) * (0.7 + 0.6 * hh(i, seed + 4));
      let path: RocketPath;
      if (kind === "cork") path = corkPath(a, b, t0, di, { h, seed: s2, amp: 1.2 + 1.8 * hh(i, seed + 8) });
      else if (kind === "skip") path = skipPath(a, sub3(b, a), t0, { hops: 3 + (i % 2), len: 7 + 4 * hh(i, seed + 9), speed: 26 + 10 * hh(i, seed + 10), seed: s2 });
      else path = arcPath(a, b, t0, di, h, o.wobble ?? 0, s2);
      this.drawRocket(c, fr, path, { ...o, seed: s2, trail: life, rate: o.rate, launch: o.launch ?? true, light: o.light ?? (c.night && i % 3 === 0 ? true : undefined) });
    }
  }

  // ---------------- launch puff / dust ----------------
  private drawLaunch(c: Ctx, p: V3, dir: V3, t0: number, size: number, seed: number, col: PuffCol) {
    const a = c.t - t0;
    if (a < 0 || a > 3.2) return;
    const L0 = lin(col[0]), S0 = lin(col[1]), L1 = lin(PAL.smokeOld[0]), S1 = lin(PAL.smokeOld[1]);
    const back: V3 = norm3([-dir[0], 0, -dir[2]]), sd = sideOf(back);
    for (let k = 0; k < 9; k++) {
      const ang = (k / 9 - 0.5) * 2.6 + (hh(k, seed) - 0.5) * 0.4, out = 1.6 * size * (0.5 + 0.6 * hh(k, seed + 1)) * easeOut(a / 0.7);
      const dx = back[0] * Math.cos(ang) + sd[0] * Math.sin(ang), dz = back[2] * Math.cos(ang) + sd[2] * Math.sin(ang);
      const u = a / 3.2, r = size * (0.22 + 0.42 * easeOut(a / 0.5)) * (0.8 + 0.4 * hh(k, seed + 2)) * (1 - smooth((u - 0.6) / 0.4));
      this.puff(p[0] + dx * out + 0.3 * a, p[1] + r * 0.6 + 0.3 * a * hh(k, seed + 3), p[2] + dz * out, r, mixC(L0, L1, smooth(u * 1.5)), mixC(S0, S1, smooth(u * 1.5)), 0.8 * pulse(a, 0.1, 0, 0.18), seed * 7 + k);
    }
    const kf = pulse(a, 0.1, 0, 0.18);
    if (kf > 0.01) { this.head(p, [0, 1, 0], 1.6 * size, 5 * kf, 3, seed, 0.1, 2.4); this.light(p, [2 * kf, 1.2 * kf, 0.5 * kf], 8, 2); }
  }
  private drawDust(c: Ctx, p: V3, t0: number, size: number, seed: number, col: PuffCol, n: number, dur: number) {
    const a = c.t - t0;
    if (a < 0 || a > dur) return;
    const u = a / dur, L = mixC(lin(col[0]), lin(PAL.dustOld[0]), smooth(u * 1.4)), S = mixC(lin(col[1]), lin(PAL.dustOld[1]), smooth(u * 1.4));
    for (let k = 0; k < n; k++) {
      const ang = (k / n) * TAU + hh(k, seed) * 0.7, out = size * 0.55 * easeOut(a / 0.45) * (0.6 + 0.5 * hh(k, seed + 1));
      const r = size * (0.13 + 0.17 * easeOut(a / 0.35)) * (0.65 + 0.7 * hh(k, seed + 2)) * (1 - smooth((u - 0.5) / 0.5));
      const up = size * (0.15 + 0.45 * hh(k, seed + 3)) * easeOut(a / 0.6) - 0.15 * a * a;
      this.puff(p[0] + Math.cos(ang) * out, p[1] + r * 0.55 + Math.max(0, up), p[2] + Math.sin(ang) * out, r, L, S, 0, seed * 11 + k, 0.6);
    }
    // a centre pop
    if (u < 0.5) this.puff(p[0], p[1] + size * 0.2, p[2], size * 0.28 * easeOut(a / 0.15) * (1 - smooth((u - 0.2) / 0.3)), L, S, 0, seed * 11 + 99, 0.6);
  }

  // ---------------- the cartoon tumbril blast ----------------
  private drawBlast(c: Ctx, fr: RocketFrame, p: V3, t0: number, S: number, seed: number, o: BlastOpts) {
    const u0 = c.t - t0, linger = o.linger ?? 5;
    if (u0 < 0 || u0 > 3.1 + linger) return;
    const g = p[1], C: V3 = o.body ? [o.body[0], Math.max(o.body[1], g + S * 0.3), o.body[2]] : [p[0], g + S * 0.45, p[2]];
    const fire = [PAL.fireCore, PAL.fire, PAL.fireOut].map((x) => [lin(x[0]), lin(x[1])] as [C3, C3]);
    const blk: [C3, C3] = [lin(PAL.black[0]), lin(PAL.black[1])], wht: [C3, C3] = [lin(PAL.white[0]), lin(PAL.white[1])];
    // 1. the white flash: grows over 3 frames (never a one-frame pop), fully grown 0.1 s in (tumbrilBlast puts the set's
    //    wreck swap there), then fades; its light ramps the same way
    if (u0 < 0.32) {
      const k = pulse(u0, 0.1, 0.03, 0.18), R = S * (0.3 + 1.3 * easeOut(u0 / 0.1)) * (o.flash ?? 1) * (u0 < 0.13 ? 1 : 1 - 0.4 * smooth((u0 - 0.13) / 0.19));
      if (k > 0.01) this.puff(C[0], C[1], C[2], R, [1, 1, 1], [1, 0.95, 0.85], 6 * k, seed, 0);
      const kg = pulse(u0, 0.1, 0, 0.14);
      if (kg > 0.02) { // the glint sits in front of the opaque flash (toward the lens), or the flash would hide it
        const cp = c.cam.position, tc = norm3([cp.x - C[0], cp.y - C[1], cp.z - C[2]]), off = R + 0.3;
        glare(fr.out, [C[0] + tc[0] * off, C[1] + S * 0.2 + tc[1] * off, C[2] + tc[2] * off], S * 3.2 * (o.flash ?? 1), c.t, { k: kg, gain: 7, aspect: 1.5 });
      }
    }
    const kL = pulse(u0, 0.1, 0.05, 1.5);
    if (kL > 0.01) this.light([C[0], C[1] + S * 0.3, C[2]], [2.2 * kL, 1.1 * kL, 0.35 * kL], S * 7, 3, S * 2.2);
    // the fireball, the columns and the debris start inside the flash
    const u = u0 - 0.07;
    if (u < 0) return;
    // 2. the fireball: three shells of puffs (yellow core, orange, red edge) bursting out, cooling to dark smoke
    if (u < 2.6) {
      for (let k = 0; k < 16; k++) {
        const shell = k < 4 ? 0 : k < 10 ? 1 : 2, d = sph(0.35 + 0.65 * hh(k, seed + 1), hh(k, seed + 2)), dd: V3 = [d[0], Math.abs(d[1]) * 0.8 + 0.2, d[2]];
        const reach = S * (0.15 + 0.3 * shell + 0.2 * hh(k, seed + 3)) * easeOut(u / 0.32);
        const rise = S * 0.55 * smooth((u - 0.4) / 1.6);
        const r = S * (0.42 - 0.08 * shell + 0.12 * hh(k, seed + 4)) * easeOut(u / 0.22) * (1 - 0.65 * smooth((u - 1.2) / 1.4));
        const cool = smooth((u - 0.45 - 0.1 * shell) / 0.9);
        const [fl, fs] = fire[shell];
        const fe = [1.5, 0.75, 0.35][shell] * (1 - smooth(u / (1.0 + 0.25 * shell))) * (0.9 + 0.1 * Math.sin(c.t * 37 + k));
        this.puff(C[0] + dd[0] * reach, C[1] + dd[1] * reach + rise, C[2] + dd[2] * reach, r, mixC(fl, blk[0], cool), mixC(fs, blk[1], cool), fe * (1 - cool), seed * 17 + k, 0);
      }
      // pops inside the fireball
      for (let j = 0; j < 3; j++) { const tp = 0.18 + j * 0.22, a = u - tp; if (a > 0 && a < 0.3) { const d = sph(hh(j, seed + 9), hh(j, seed + 10)); this.head([C[0] + d[0] * S * 0.4, C[1] + Math.abs(d[1]) * S * 0.4, C[2] + d[2] * S * 0.4], [0, 1, 0], S * 0.6, 5 * pulse(a, 0.1, 0, 0.16), 3, seed + j, 0.1, 2.2); } }
    }
    // 3. the black column: dark puffs boiling up off the fireball's top
    for (let k = 0; k < 22; k++) {
      const te = 0.12 + k * 0.07, a = u - te;
      if (a < 0) continue;
      const lifeK = 2.4 + linger * 0.6, q = a / lifeK;
      if (q > 1) continue;
      const h = S * (0.7 + 2.8 * (1 - Math.exp(-a * 0.9))) + 0.4 * a, sw = (hh(k, seed + 20) - 0.5) * S * 0.8 * (0.5 + q);
      const r = S * (0.3 + 0.32 * (1 - Math.exp(-a * 1.2))) * (0.8 + 0.4 * hh(k, seed + 21)) * (1 - smooth((q - 0.7) / 0.3));
      this.puff(C[0] + sw + 0.35 * a, C[1] + h, C[2] + (hh(k, seed + 22) - 0.5) * S * 0.6, r, blk[0], blk[1], Math.max(0, 0.5 - a * 1.5), seed * 23 + k, 0.4);
    }
    // 4. the white column above it (the reference's cartoon blast: white billows on top, dark at the fire)
    for (let k = 0; k < 18; k++) {
      const te = 0.2 + k * 0.1, a = u - te;
      if (a < 0) continue;
      const lifeK = 2.8 + linger * 0.7, q = a / lifeK;
      if (q > 1) continue;
      const h = S * (1.3 + 4.2 * (1 - Math.exp(-a * 0.6))) + 0.3 * a, sw = (hh(k, seed + 30) - 0.5) * S * 1.1 * (0.4 + q);
      const r = S * (0.38 + 0.42 * (1 - Math.exp(-a * 0.8))) * (0.8 + 0.4 * hh(k, seed + 31)) * (1 - smooth((q - 0.72) / 0.28));
      this.puff(C[0] + sw + 0.5 * a, C[1] + h, C[2] + (hh(k, seed + 32) - 0.5) * S * 0.7, r, wht[0], wht[1], 0, seed * 29 + k, 0.3);
    }
    // 5. the white base ring rolling out along the ground
    for (let k = 0; k < 10; k++) {
      const a = u - 0.06;
      if (a < 0) continue;
      const q = a / (2.6 + linger * 0.4);
      if (q > 1) continue;
      const ang = (k / 10) * TAU + hh(k, seed + 40) * 0.4, out = S * (0.6 + 1.3 * easeOut(a / 0.9)) * (0.8 + 0.3 * hh(k, seed + 41));
      const r = S * (0.2 + 0.18 * easeOut(a / 0.8)) * (0.75 + 0.5 * hh(k, seed + 42)) * (1 - smooth((q - 0.6) / 0.4));
      this.puff(p[0] + Math.cos(ang) * out, g + r * 0.7, p[2] + Math.sin(ang) * out * 0.8, r, wht[0], wht[1], 0, seed * 37 + k, 0.3);
    }
    // 6. sparks
    if (u < 0.9) for (let k = 0; k < 48; k++) {
      const lifeK = 0.45 + 0.4 * hh(k, seed + 50);
      if (u > lifeK) continue;
      const d = sph(0.25 + 0.75 * hh(k, seed + 51), hh(k, seed + 52)), sp = S * (3 + 4 * hh(k, seed + 53)), dy = Math.abs(d[1]);
      this.spark(C[0] + d[0] * sp * u, C[1] + dy * sp * u - 4.9 * u * u, C[2] + d[2] * sp * u, 0.03 * S / 3 + 0.015, d[0] * sp, dy * sp - 9.8 * u, d[2] * sp, u / lifeK, 3.5 * smooth(u / 0.1));
    }
    // 8. debris: lid, two wheels, round-shot, planks (ballistic, bouncing, settling)
    if (o.cart !== false) this.blastDebris(c, p, u, S / 3, seed, o);
  }
  private blastDebris(c: Ctx, p: V3, u: number, k: number, seed: number, o: BlastOpts) {
    const yaw = o.yaw ?? 0, cy = Math.cos(yaw), sy = Math.sin(yaw);
    const W = (x: number, z: number): [number, number] => [x * cy - z * sy, x * sy + z * cy];
    const fly = (kind: DebKind, i: number, p0: V3, v: V3, spin: number, s: number, rest: number, restQ?: THREE.Quaternion) => {
      const b = ballistic(p0, v, u, p[1] + (kind === "wheel" ? 0.05 : kind === "shot" ? 0.1 : 0.04), rest);
      const ax = norm3(sph(hh(i, seed + 61), hh(i, seed + 62)));
      const ang = spin * b.tAir;
      const q = new THREE.Quaternion().setFromAxisAngle(this.tmpS.set(ax[0], ax[1], ax[2]), ang);
      if (b.rest > 0 && restQ) q.slerp(restQ, smooth(b.rest / 0.25));
      this.debris(kind, b.p, q, s);
    };
    // the parts start where they sit on the cart (SETS-PLAIN anchors), else laid out round p
    const body: V3 = o.body ?? [p[0], p[1] + 0.9, p[2]], lid: V3 = o.lid ?? [p[0], p[1] + 1.1, p[2]];
    const wheels: V3[] = o.wheels && o.wheels.length >= 2 ? o.wheels : [-1, 1].map((s) => [p[0] + s * cy * 0.9, p[1] + 0.7, p[2] + s * sy * 0.9] as V3);
    // the lid: straight up, tumbling, lands on its back
    const [lx, lz] = W(0.4, -0.3);
    fly("lid", 0, lid, [lx * 1.5, 9.5 * k ** 0.5, lz * 1.5], 7, 1, 0.3, new THREE.Quaternion().setFromEuler(this.tmpE.set(Math.PI, yaw + 0.6, 0)));
    // the two wheels, thrown out sideways (away from the body), rolling a little and falling flat
    wheels.slice(0, 2).forEach((wp, j) => {
      const s = j === 0 ? -1 : 1, ox = wp[0] - body[0], oz = wp[2] - body[2], ol = Math.hypot(ox, oz);
      const [wx, wz] = ol > 0.2 ? [(ox / ol) * 4.2, (oz / ol) * 4.2] : W(s * 4.2, 0.6 * s);
      fly("wheel", 1 + j, wp, [wx, 6.5, wz], 9, 1, 0.35, new THREE.Quaternion().setFromEuler(this.tmpE.set(0, 0, Math.PI / 2 + 0.1 * s)));
    });
    // round-shot spraying out of the box and bouncing
    const ns = o.shot ?? 10;
    for (let i = 0; i < ns; i++) {
      const a = (i / ns) * TAU + hh(i, seed + 63), sp = 4 + 4 * hh(i, seed + 64);
      fly("shot", 10 + i, body, [Math.cos(a) * sp, 4 + 6 * hh(i, seed + 65), Math.sin(a) * sp], 3, 1, 0.45);
    }
    // planks / splinters of the box
    for (let i = 0; i < 6; i++) {
      const a = (i / 6) * TAU + hh(i, seed + 66), sp = 3 + 3 * hh(i, seed + 67);
      fly("plank", 30 + i, body, [Math.cos(a) * sp, 5 + 5 * hh(i, seed + 68), Math.sin(a) * sp], 11, 0.9 + 0.3 * hh(i, seed + 69), 0.25, new THREE.Quaternion().setFromEuler(this.tmpE.set(0, a, 0)));
    }
    void c;
  }

  // ---------------- the night Congreve salvo ----------------
  private drawSalvo(c: Ctx, fr: RocketFrame, o: SalvoOpts) {
    const seed = o.seed ?? 9, per = o.period ?? 0, stag = o.stagger ?? 0.42, rounds = o.rounds ?? (per > 0 ? 40 : 1), dur = o.dur ?? 3.2;
    const elev = ((o.elev ?? 24) * Math.PI) / 180;
    o.from.forEach((m, k) => {
      const n0: V3 = Array.isArray(o.dir) && Array.isArray(o.dir[0]) ? (o.dir as V3[])[k % (o.dir as V3[]).length] : (o.dir as V3 | undefined) ?? [0, 0, 1];
      let d = norm3([n0[0], 0, n0[2]]);
      if (o.target) { const tt = norm3([o.target[0] - m[0], 0, o.target[2] - m[2]]); d = norm3([d[0] * 0.5 + tt[0] * 0.5, 0, d[2] * 0.5 + tt[2] * 0.5]); }
      const dir: V3 = norm3([d[0] * Math.cos(elev), Math.sin(elev), d[2] * Math.cos(elev)]);
      // the rounds that can be on screen now
      const j0 = per > 0 ? Math.max(0, Math.floor((c.t - o.t0 - stag * k - dur - 3.5) / per)) : 0, j1 = per > 0 ? Math.min(rounds - 1, Math.floor((c.t - o.t0 - stag * k) / per)) : 0;
      for (let j = j0; j <= j1; j++) {
        const t0 = o.t0 + stag * k + j * per + 0.08 * hh(k * 17 + j, seed);
        if (c.t < t0) continue;
        const s2 = seed * 101 + k * 13 + j;
        const path = thrustPath(m, dir, t0, { v0: o.speed ?? 24, acc: 16, g: 6, dur, wob: 0.35, seed: s2 });
        this.drawRocket(c, fr, path, { style: "congreve", seed: s2, trail: 3.0, smokeSize: 0.95, width: 0.16, size: 1.0, gain: o.glare ?? 1, light: true, launch: false, body: false, sparks: 40 });
        // the muzzle flash and the puff out of the scuttle
        const a = c.t - t0;
        const km = pulse(a, 0.1, 0.02, 0.2);
        if (km > 0.01) { this.head([m[0] + d[0] * 0.5, m[1], m[2] + d[2] * 0.5], d, 2.2, 7 * km, 3, s2, 0.2, 2); this.light(m, [2.4 * km, 1.2 * km, 0.4 * km], 14, 2); }
        if (a < 2.5) for (let q = 0; q < 5; q++) {
          const u = a / 2.5, out = 1.2 * easeOut(a / 0.5) * (0.6 + 0.6 * hh(q, s2)), r = (0.35 + 0.5 * easeOut(a / 0.4)) * (1 - smooth((u - 0.5) / 0.5));
          this.puff(m[0] + d[0] * out + (hh(q, s2 + 1) - 0.5) * 0.8, m[1] + 0.2 * q * u + 0.3 * a, m[2] + d[2] * out + (hh(q, s2 + 2) - 0.5) * 0.8, r, lin(PAL.congreve[0]), lin(PAL.congreve[1]), 0.9 * pulse(a, 0.1, 0, 0.2), s2 * 3 + q);
        }
      }
    });
  }
  private drawGlareSky(c: Ctx, o: GlareSkyOpts, ls: Light[]) {
    const n = o.n ?? 140, seed = o.seed ?? 3, [ra, rb] = o.r ?? [9, 18], col = o.col ?? PAL.storm, drift = o.drift ?? [1.2, 0, 0.4];
    const L = lin(col[0]), S = lin(col[1]);
    for (let k = 0; k < n; k++) {
      const x = o.c[0] + (hh(k, seed) - 0.5) * 2 * o.ext[0] + drift[0] * c.t, z = o.c[2] + (hh(k, seed + 1) - 0.5) * 2 * o.ext[1] + drift[2] * c.t;
      const r = ra + (rb - ra) * hh(k, seed + 2);
      const d = norm3([Math.cos(k * 2.4), 0, Math.sin(k * 2.4)]);
      this.puff(x, o.y + r * 0.35 + (hh(k, seed + 3) - 0.5) * r * 0.5, z, r * 0.8, L, S, 0, seed * 7 + k, 2.2, [d[0] * 0.8, 0, d[2] * 0.8]);
    }
    void ls;
  }
  private drawGlareRain(c: Ctx, o: GlareRainOpts, ls: Light[]) {
    const n = o.n ?? 5000, box = o.box ?? 40, H = o.h ?? 30, fall = o.fall ?? 11, wind = o.wind ?? [1.8, 0, -0.9], reach = o.reach ?? 1, gain = o.gain ?? 1, seed = o.seed ?? 5;
    const lens = c.cam.position, near = ls.filter((l) => l.r > 6).slice(0, 6);
    if (!near.length) return;
    for (let i = 0; i < n; i++) {
      const x0 = (hh(i, seed) - 0.5) * 2 * box, z0 = (hh(i, seed + 1) - 0.5) * 2 * box, ph = hh(i, seed + 2) * H;
      const y = lens.y + H - ((ph + fall * c.t) % H) - 6;
      const x = lens.x + ((((x0 - lens.x) % (2 * box)) + 3 * box) % (2 * box)) - box, z = lens.z + ((((z0 - lens.z) % (2 * box)) + 3 * box) % (2 * box)) - box;
      let k = 0, hot = 0;
      for (const l of near) { const d = Math.hypot(x - l.p[0], y - l.p[1], z - l.p[2]), r = l.r * reach; const a = r * r / (r * r + d * d * 4); k += a * (l.col[0] + l.col[1]) * 0.5; hot = Math.max(hot, a); }
      if (k < 0.04) continue;
      this.spark(x, y, z, 0.012, wind[0], -fall, wind[2], 1 - hot, Math.min(3, k * 2.2) * gain, 1, 0.09);
    }
  }

  // ---------------- stadium pyro ----------------
  private drawPyro(c: Ctx, fr: RocketFrame, o: PyroOpts) {
    const seed = o.seed ?? 4, rate = o.rate ?? 2.5, dur = o.dur ?? 1.4, [h0, h1] = o.h ?? [26, 38], pal = o.palette ?? ["#ff3a2a", "#ff6a3a", "#ffd25a", "#ff2a4a"];
    const i0 = Math.max(0, Math.floor((c.t - o.t0 - dur - 3) * rate)), i1 = Math.floor((Math.min(c.t, o.t1) - o.t0) * rate);
    for (let i = i0; i <= i1; i++) {
      const t0 = o.t0 + (i + 0.7 * hh(i, seed)) / rate;
      if (t0 > o.t1 || t0 > c.t) continue;
      const from = o.line && o.from.length >= 2 ? lerp3(o.from[0], o.from[1], hh(i, seed + 1)) : o.from[Math.floor(hh(i, seed + 1) * o.from.length) % o.from.length];
      const h = h0 + (h1 - h0) * hh(i, seed + 2), lean = (o.lean ?? 4) * (hh(i, seed + 3) - 0.5) * 2;
      const top: V3 = [from[0] + lean, from[1] + h, from[2] + lean * 0.3];
      const s2 = seed * 53 + i;
      const path = withMeta((t: number) => { const u = (t - t0) / dur; if (u < 0 || u > 1) return null; const e = 1 - (1 - u) ** 2; return lerp3(from, top, e); }, { t0, t1: t0 + dur, kind: "pyro" });
      this.drawRocket(c, fr, path, { style: "pyro", seed: s2, trail: 1.2, width: 0.05, smokeSize: 0.34, rate: 48, size: 1.0, light: true, launch: false, body: false, sparks: 170 });
      if (o.burst !== false) {
        const [bs0, bs1] = o.burstSize ?? [14, 22], ci = Math.floor(hh(i, seed + 4) * pal.length) % pal.length;
        firework(fr.out, top, bs0 + (bs1 - bs0) * hh(i, seed + 5), c.t, t0 + dur - 0.55, { type: i % 3 === 2 ? "willow" : "peony", col: pal[ci], col2: "#ffffff", variant: i, trail: false, light: true });
      }
    }
  }

  // ---------------- small effects ----------------
  private drawMuzzle(c: Ctx, p: V3, t0: number, o: MuzzleOpts) {
    const a = c.t - t0, seed = o.seed ?? 5, S = o.size ?? 1;
    if (a < 0 || a > 3.2) return;
    const d0: V3 = o.dir ?? (o.from ? [p[0] - o.from[0], 0, p[2] - o.from[2]] : [0, 0, 1]), d = norm3(d0), sd = sideOf(d);
    const k = pulse(a, 0.1, 0.02, 0.2);
    if (k > 0.01) { // the flash and a fire tongue out of the barrel (3-frame attack)
      this.head(p, [0, 1, 0], 2.2 * S * (0.6 + 0.4 * k), 7 * k, 3, seed, 0.1, 2.2);
      this.head([p[0] + d[0] * 0.2, p[1], p[2] + d[2] * 0.2], [-d[0], 0, -d[2]], 1.6 * S, 6 * k, 2, seed, 1.4, 1.2);
      this.light(p, [2.6 * k, 1.6 * k, 0.6 * k], 10 * S, 3);
    }
    // the smoke ring rolling out along the barrel, then lazily rising
    const L = lin(PAL.white[0]), Sh = lin(PAL.white[1]), Lo = lin(PAL.smokeOld[0]), So = lin(PAL.smokeOld[1]);
    for (let k = 0; k < 11; k++) {
      const u = a / 3.2, along = S * (1.2 + 2.6 * hh(k, seed)) * easeOut(a / 0.55), off = (hh(k, seed + 1) - 0.5) * 1.6 * S * easeOut(a / 0.4);
      const r = S * (0.25 + 0.4 * easeOut(a / 0.4)) * (0.75 + 0.5 * hh(k, seed + 2)) * (1 - smooth((u - 0.55) / 0.45));
      const cg = smooth(u * 1.4);
      this.puff(p[0] + d[0] * along + sd[0] * off, p[1] + (hh(k, seed + 3) - 0.4) * 0.6 * S + 0.35 * a, p[2] + d[2] * along + sd[2] * off, r, mixC(L, Lo, cg), mixC(Sh, So, cg), 0.9 * pulse(a, 0.1, 0, 0.15), seed * 7 + k, 0.4);
    }
    if (a < 0.4) for (let k = 0; k < 18; k++) { // burning grains
      const lifeK = 0.2 + 0.2 * hh(k, seed + 9);
      if (a > lifeK) continue;
      const v = sph(hh(k, seed + 10), hh(k, seed + 11)), sp = 9 + 6 * hh(k, seed + 12);
      const vx = d[0] * sp + v[0] * 3, vy = 1 + v[1] * 2, vz = d[2] * sp + v[2] * 3;
      this.spark(p[0] + vx * a, p[1] + vy * a - 4.9 * a * a, p[2] + vz * a, 0.025 * S, vx, vy - 9.8 * a, vz, a / lifeK, 3.5 * smooth(a / 0.08));
    }
  }
  private drawFuse(c: Ctx, fr: RocketFrame, p: V3, o: FuseOpts) {
    const a = c.t - o.t0, dur = o.dur ?? 1.6, seed = o.seed ?? 2, s = o.size ?? 1, dir = norm3(o.dir ?? [0, 1, 0]);
    if (a < 0 || a > dur + 1.5) return;
    if (a < dur) {
      const fl = 0.8 + 0.2 * Math.sin(c.t * 23 + seed), kf = smooth(a / 0.1) * (1 - smooth((a - dur + 0.1) / 0.1));
      this.head(p, dir, 0.24 * s, 4.5 * fl * kf, 3, seed, 0.3, 1.4);
      this.light(p, [1.4 * kf, 0.8 * kf, 0.3 * kf], 2.2, 2);
      const rate = 95, kA = Math.ceil((a - 0.3) * rate), kB = Math.floor(a * rate);
      for (let k = Math.max(0, kA); k <= kB; k++) {
        const te = k / rate, ag = a - te, lifeK = 0.12 + 0.2 * hh(k, seed + 1);
        if (ag > lifeK) continue;
        const v = sph(hh(k, seed + 2), hh(k, seed + 3)), sp = (1.6 + 2.8 * hh(k, seed + 4)) * s;
        const vx = v[0] * sp + dir[0] * sp * 0.6, vy = v[1] * sp + dir[1] * sp * 0.6, vz = v[2] * sp + dir[2] * sp * 0.6;
        this.spark(p[0] + vx * ag, p[1] + vy * ag - 4.9 * ag * ag, p[2] + vz * ag, 0.012 * s, vx, vy - 9.8 * ag, vz, ag / lifeK, 4);
      }
    }
    for (let k = 0; k < 10; k++) { // smoke curling up from the fuse
      const te = k * 0.22, ag = a - te;
      if (ag < 0 || ag > 1.6 || te > dur) continue;
      const u = ag / 1.6;
      this.puff(p[0] + Math.sin(ag * 4 + k) * 0.05 * s + 0.15 * ag, p[1] + 0.06 + ag * 0.45 * s, p[2] + Math.cos(ag * 3 + k) * 0.05 * s, (0.035 + 0.07 * u) * s * (1 - smooth((u - 0.6) / 0.4)), lin("#e8e4dc"), lin("#9a96a2"), 0, seed * 3 + k);
    }
    void fr;
  }
  private drawBank(c: Ctx, o: BankOpts) {
    const n = o.n ?? 24, seed = o.seed ?? 6, [ra, rb] = o.r ?? [1.5, 3.5], col = o.col ?? PAL.smoke, drift = o.drift ?? [0.5, 0, 0.15];
    const kIn = o.t0 === undefined ? 1 : smooth((c.t - o.t0) / (o.rise ?? 1.2)) * (o.k ?? 1);
    if (kIn <= 0.01) return;
    const L = mixC(lin(col[0]), lin(PAL.smokeOld[0]), 0.25), S = mixC(lin(col[1]), lin(PAL.smokeOld[1]), 0.25);
    for (let k = 0; k < n; k++) {
      const br = 1 + 0.06 * Math.sin(c.t * (0.8 + 0.5 * hh(k, seed + 5)) + k);
      const r = (ra + (rb - ra) * hh(k, seed + 3)) * br * kIn;
      const x = o.c[0] + (hh(k, seed) - 0.5) * 2 * o.ext[0] + drift[0] * c.t, y = o.c[1] + (hh(k, seed + 1) - 0.5) * 2 * o.ext[1] + r * 0.4 + drift[1] * c.t, z = o.c[2] + (hh(k, seed + 2) - 0.5) * 2 * o.ext[2] + drift[2] * c.t;
      this.puff(x, y, z, r, L, S, 0, seed * 13 + k, 0.5);
    }
  }
  private drawWhiteout(c: Ctx, o: WhiteoutOpts) {
    const dur = o.dur ?? 0.9, a = c.t - o.t0;
    if (a < 0) return;
    const u = clamp01(a / dur), seed = o.seed ?? 8, col = o.col ?? PAL.white, L = lin(col[0]), S = lin(col[1]);
    const cam = c.cam, f = c.fwd, cp = cam.position, up = this.tmpS.set(0, 1, 0).applyQuaternion(cam.quaternion), rt = this.tmpV.set(1, 0, 0).applyQuaternion(cam.quaternion);
    const U: V3 = [up.x, up.y, up.z], R: V3 = [rt.x, rt.y, rt.z];
    const D = o.dist ?? 2.2, th = Math.tan((cam.fov * Math.PI) / 360), hw = D * th, ww = hw * cam.aspect;
    for (let k = 0; k < 26; k++) {
      // each puff rolls in from the frame edge toward its spot; late ones fill the middle
      const ang = hh(k, seed) * TAU, start = 0.08 + 0.55 * hh(k, seed + 1) * (k < 18 ? 1 : 0.6), q = smooth((u - start * 0.7) / 0.5);
      if (q <= 0) continue;
      const ex = Math.cos(ang) * ww * 1.6, ey = Math.sin(ang) * hw * 1.5;
      const sx = (hh(k, seed + 2) - 0.5) * ww * 1.4 * (k < 18 ? 1 : 0.4), sy = (hh(k, seed + 3) - 0.5) * hw * 1.6 * (k < 18 ? 1 : 0.4);
      const x = lerp(ex, sx, q), y = lerp(ey, sy, q), dd = D * (0.85 + 0.5 * hh(k, seed + 4));
      const r = hw * (0.45 + 0.35 * hh(k, seed + 5)) * (0.35 + 0.9 * q) + hw * 0.6 * smooth((u - 0.75) / 0.25);
      this.puff(cp.x + f[0] * dd + R[0] * x + U[0] * y, cp.y + f[1] * dd + R[1] * x + U[1] * y, cp.z + f[2] * dd + R[2] * x + U[2] * y, r, L, S, 0.25 * q + 0.9 * smooth((u - 0.8) / 0.2), seed * 7 + k, 0);
    }
  }
  private drawWhistle(c: Ctx, fr: RocketFrame, p: V3, o: WhistleOpts) {
    const n = o.n ?? 3, per = o.period ?? 1.1, bl = o.burst ?? 0.7, seed = o.seed ?? 3, d = norm3(o.dir ?? [0, 1, 0]), len = o.len ?? 1.2, s = o.size ?? 1;
    const a = c.t - o.t0;
    if (a < -0.2 || a > n * per + 2.5) return;
    const L = lin(PAL.steam[0]), S = lin(PAL.steam[1]), sd = sideOf(d[1] > 0.9 ? [1, 0, 0] : d);
    for (let j = 0; j < n; j++) {
      const tb = j * per, ab = a - tb;
      // the jet: hard white puffs shooting out along d while the whistle screams, then a lazy cloud
      const rate = 72, kB = Math.floor(Math.min(ab, bl) * rate);
      for (let k = 0; k <= kB; k++) {
        const te = k / rate, ag = ab - te;
        if (ag < 0 || ag > 1.3) continue;
        const u = ag / 1.3, sp = (7 - 3 * hh(k, seed + j)) * len, dist = sp * (1 - Math.exp(-ag * 3.2)) / 3.2;
        const wob = (hh(k, seed + 10 + j) - 0.5) * 0.25 * dist;
        const r = (0.05 + 0.32 * (1 - Math.exp(-ag * 2.4))) * s * (0.8 + 0.4 * hh(k, seed + 20 + j)) * (1 - smooth((u - 0.6) / 0.4));
        const sk = 1.4 * Math.exp(-ag * 2.5);
        this.puff(p[0] + d[0] * dist + sd[0] * wob, p[1] + d[1] * dist + 0.15 * ag, p[2] + d[2] * dist + sd[2] * wob, r, L, S, 0, seed * 7 + j * 100 + k, 0, [d[0] * sk, d[1] * sk, d[2] * sk]);
      }
      if (o.lines !== false && ab > 0 && ab < bl) screamLines(fr.out, [p[0] + d[0] * 0.3 * s, p[1] + d[1] * 0.3 * s + 0.12 * s, p[2] + d[2] * 0.3 * s], 0.9 * s, c.t, { seed: seed + j });
      if (o.count && ab > 0) counterBadge(fr.out, [p[0] + 0.55 * s, p[1] + 0.45 * s, p[2]], 0.3 * s, c.t, { n: j + 1, t0: o.t0 + tb, t1: o.t0 + (j + 1 < n ? tb + per : n * per + 1.5) });
    }
  }
  private drawPaper(c: Ctx, fr: RocketFrame, p: V3, t0: number, o: PaperOpts) {
    const a = c.t - t0, s = o.size ?? 1, seed = o.seed ?? 5, n = o.n ?? 14;
    if (a < 0 || a > 4) return;
    for (let i = 0; i < n; i++) { // scraps: pop out, then flutter down
      const ang = (i / n) * TAU + hh(i, seed), sp = (1.6 + 1.6 * hh(i, seed + 1)) * s, up = (2 + 2.5 * hh(i, seed + 2)) * s;
      const drag = 2.2, ex = (sp * (1 - Math.exp(-drag * a))) / drag, ey = (up * (1 - Math.exp(-drag * a))) / drag - 1.2 * a;
      const y = Math.max(p[1] - 0.2 * s + 0.01, p[1] + ey), fl = a * (4 + 3 * hh(i, seed + 3));
      const q = new THREE.Quaternion().setFromEuler(this.tmpE.set(Math.sin(fl) * 1.2, ang + fl * 0.5, Math.cos(fl * 1.3) * 0.9));
      this.debris("scrap", [p[0] + Math.cos(ang) * ex + Math.sin(fl) * 0.05, y, p[2] + Math.sin(ang) * ex], q, 0.11 * s * (0.7 + 0.6 * hh(i, seed + 4)));
    }
    // the sad puff: a quick grey burst that sags and deflates
    const L = lin("#e6e2dc"), S = lin("#a9a3ae");
    for (let k = 0; k < 6; k++) {
      const u = a / 1.6;
      if (u > 1) break;
      const ang = (k / 6) * TAU + hh(k, seed + 9) * 0.5, out = 0.35 * s * easeOut(a / 0.3);
      this.puff(p[0] + Math.cos(ang) * out, p[1] + 0.1 * s + 0.2 * s * easeOut(a / 0.4) - 0.25 * s * smooth((u - 0.3) / 0.7), p[2] + Math.sin(ang) * out, s * (0.12 + 0.16 * easeOut(a / 0.25)) * (1 - smooth((u - 0.45) / 0.55)), L, S, 0, seed * 3 + k);
    }
    if (a < 0.7) hissLines(fr.out, [p[0] + 0.2 * s, p[1] + 0.25 * s, p[2]], 0.5 * s, c.t, { t0, seed });
  }
}

/** a deterministic bouncing ballistic flight: position at age u (floor y, restitution), airborne time (for spin) and
 *  how long it has been resting */
const ballistic = (p0: V3, v0: V3, u: number, floor: number, rest: number) => {
  let px = p0[0], py = p0[1], pz = p0[2], vx = v0[0], vy = v0[1], vz = v0[2], tt = u, tAir = 0;
  for (let b = 0; b < 4; b++) {
    const C = py - floor, disc = vy * vy + 2 * 9.8 * Math.max(0, C), tau = (vy + Math.sqrt(disc)) / 9.8;
    if (tt < tau) return { p: [px + vx * tt, py + vy * tt - 4.9 * tt * tt, pz + vz * tt] as V3, tAir: tAir + tt, rest: 0 };
    px += vx * tau; pz += vz * tau; py = floor; tAir += tau; tt -= tau;
    vy = -(vy - 9.8 * tau) * rest; vx *= 0.55; vz *= 0.55;
    if (vy < 0.6) break;
  }
  // sliding to a stop
  const k = 3.2, sl = (1 - Math.exp(-k * tt)) / k;
  return { p: [px + vx * sl, floor, pz + vz * sl] as V3, tAir: tAir + Math.min(tt, 0.4) * 0.5, rest: tt };
};

// ======================================================================================================
// by name (fx2 play()): rocketBlast, launchPuff, dust, fuse, whistle, paperBurst, smokeBank, whiteout
// ======================================================================================================
const num = (o: Record<string, unknown>, k: string, d: number) => (typeof o[k] === "number" ? (o[k] as number) : d);
registerFx("rocketBlast", (c, p, o) => blast(c.out, c.cam, p, c.t, num(o, "t0", 0), num(o, "size", 3), num(o, "seed", 3), o as BlastOpts));
registerFx("launchPuff", (c, p, o) => launchPuff(c.out, c.cam, p, c.t, num(o, "t0", 0), o as { dir?: V3; size?: number }));
registerFx("rocketDust", (c, p, o) => dust(c.out, c.cam, p, c.t, num(o, "t0", 0), o as { size?: number; seed?: number }));
registerFx("fuse", (c, p, o) => fuse(c.out, c.cam, p, c.t, { t0: num(o, "t0", 0), ...(o as Partial<FuseOpts>) }));
registerFx("whistle", (c, p, o) => whistle(c.out, c.cam, p, c.t, { t0: num(o, "t0", 0), ...(o as Partial<WhistleOpts>) }));
registerFx("paperBurst", (c, p, o) => paperBurst(c.out, c.cam, p, c.t, num(o, "t0", 0), o as PaperOpts));
registerFx("smokeBank", (c, p, o) => smokeBank(c.out, c.cam, c.t, { c: p, ext: (o.ext as V3) ?? [6, 1, 6], ...(o as Partial<BankOpts>) }));
registerFx("whiteout", (c, _p, o) => whiteout(c.out, c.cam, c.t, { t0: num(o, "t0", 0), ...(o as Partial<WhiteoutOpts>) }));
registerFx("muzzle", (c, p, o) => muzzle(c.out, c.cam, p, c.t, num(o, "t0", 0), o as MuzzleOpts));
