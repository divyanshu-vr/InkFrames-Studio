// The coin system (owned by COINS). world.ts makes ONE Coins per canvas: build(kit) once, `group` added to the scene,
// update(fr) every frame AFTER the set and the cast (fr.set = this canvas's set, fr.out = the frame's Stage).
//
// HOW SCENES USE IT (immediate mode, like the fx cards): in a scene's stage() (or a set's update()) call the
// behaviours below with word-anchored times every frame they matter; they push a request into the frame's Stage
// (`out`), and this canvas's Coins draws them when world.ts calls update(fr) right after. Everything is a pure function
// of the request and the frame time (Remotion renders frames out of order): instance buffers are built from seeded
// hashes once per distinct request and reused; the shaders animate them from uTime.
//
//   flight(out, { t0, p0, v0 } | { t0, p0, to, t1 })   one coin flicked / tossed / caught (MOTION release() -> p0, v0)
//   hero(out, { p, face, d, shimmer, heat, ... })       the high-detail coin (swirl relief, shimmer sweep, heat glow)
//   rain(out, { c, size, rate, t0, t1, ping })          coin rain over an area (+ coins pinging off a turban)
//   pour(out, { from, to, t0, t1, count })              basket onto a sheet / sack onto a scale pan (a growing pile)
//   avalanche(out, { p, t0, r, h })                     a pile that buries someone to the neck (+ cascade, spill, dust)
//   heap(out, { p, r, h, grow })                        hills of copper: inked proxy mound + instanced coins, time-lapse
//   jingle(out, { p, t0, t1, n })                       a handful hopping in a palm;  burst(out, ...) a spray (pocket)
//   deflate(out, { p, t0 })                             the 20-rupee coin shrinking to half with a squash bounce
//   coinAt(out, ...) a still coin (the chest),  shed(out, ...) coins sliding off a head
//   flightPos(o, t) / heapTop(o, t) / heapScale(o, t)   where things are (CAMERA follows, the treasurer's summit)
//   onCoins(set, fn)                                    a per-set coin script (event table) run inside update()
//   paperSnow(out, ...) / motes(out, ...)               instanced FX (also by name through fx2 play())
//
// USAGE (in a scene's stage(shot, t, f, cam, out); times from timing.ts, never frames):
//   // 1.5 the flick: MOTION's release() hands the held coin over at its release time / hand point / velocity
//   flightFrom(out, release(...), { spin: 3, d: 0.12, trail: "gold", speed: 0.4 });       // or flight(out, { t0, p0, v0 })
//   // 2.1 out of the sky into the smith's palm (caught, settles facing the lens)
//   flight(out, { t0: lineStart(6) - 1.2, p0: [-1.9, 7, 1.5], to: PT("village", "coinLand"), t1: atIn(6, "goldsmith"), end: "catch" });
//   // 4.1 copper rain on the slumped Sultan, a few coins pinging off his turban
//   rain(out, { c: M("fort", "sultan"), size: 1.7, rate: 45, t0: BEATS["4.1"] - 1, t1: atIn(11, "up"), ping: [{ p: [x, y + 2.05, z] }] });
//   // 4.4 the hills: fort.ts HEAPS grow (time-lapse) past the battlements, glowing at sunset
//   HEAPS.forEach((h, i) => heap(out, { ...h, grow: { t0: BEATS["4.4"] + 0.3 * i, t1: atE(12, -1) }, glow: shot.light === "sunset" ? 1 : 0.3, feed: true }));
//   // 1.1 the hero coin on the die: hot, then the silver lie sweeps across it with a "ting"
//   hero(out, { p, face: "cam", heat: { t0: atw("made") }, shimmer: { t0: atIn(1, "silver"), energy: true } });
//
// Renderers: GPU "mass" layers (rain, pour, avalanche, heaps, paper stars; 50k+ instances; ballistic flight, landing,
// wobble-settle and heap pop-in in the vertex shader; NOINK with their own constant-pixel ink hull), CPU "near" coins
// (flights, handfuls, bursts; instanced with per-frame matrices on the WORLD layer so the world ink outlines them) and
// up to 4 HERO coins (relief from a height map, shimmer, heat). Materials are the world's two-tone (shade.ts twoTone)
// with a stylised metal layer on top (toon specular, sheen, metal-tinted shade) so copper, silver and gold read apart
// in every light. Coin art (abstract swirls only, never script): coinart.ts.
import * as THREE from "three";
import type { Kit } from "./build";
import type { SetFrame, SetName, V3 } from "./sets/types";
import type { Stage, CamInfo } from "./cast";
import { twoTone } from "./shade";
import { NOINK } from "./ink";
import { faceAtlas, heroMaps, pileTex, paperPileTex, HeroKind } from "./coinart";
import { registerFx, glint, ting, puffs, steam, streak, goldTrail, speedLines, energyBurst, impact } from "./fx2";

export type Metal = "copper" | "silver" | "gold" | "rupee20";
/** coin colours from VISUAL_PLAN §1 (sRGB) */
export const METAL: Record<Metal, string> = { copper: "#b06a3b", silver: "#bfbdb6", gold: "#e0b04a", rupee20: "#b8964f" };
export type CoinFrame = SetFrame & { set: SetName };
/** a metal, or a weighted mix: { copper: 8, silver: 1 } */
export type MetalMix = Metal | Partial<Record<Metal, number>>;
/** the hand-off from a held prop (MOTION release()): where the coin is at time t, and its velocity (m/s) */
export type Release = { t: number; p: V3; v?: V3 };

const MI: Record<Metal, number> = { copper: 0, silver: 1, gold: 2, rupee20: 3 };
/** half thickness / radius per metal (copper tokens are dumpy, the tankas thin, the 20-rupee coin thin) */
const HT = [0.17, 0.105, 0.115, 0.1, 1];
/** default coin DIAMETERS (m): cartoon-scaled so they read next to 0.5 m bean heads; heaps use big "hill" coins */
export const COIN_D = { hand: 0.12, rain: 0.11, pour: 0.095, pile: 0.1, heap: 0.42, hero: 0.13, paper: 0.12 };
const G = 9.8;
const TAU = Math.PI * 2;

// ---------------- small math ----------------
const hsh = (i: number, s = 0) => { const v = Math.sin(i * 127.1 + s * 311.7) * 43758.5453; return v - Math.floor(v); };
const fract = (x: number) => x - Math.floor(x);
const clamp01 = (x: number) => Math.max(0, Math.min(1, x));
const smooth = (x: number) => { const u = clamp01(x); return u * u * (3 - 2 * u); };
const easeOut = (x: number) => 1 - (1 - clamp01(x)) ** 3;
const V = (a: V3) => new THREE.Vector3(a[0], a[1], a[2]);
const add = (a: V3, b: V3, k = 1): V3 => [a[0] + b[0] * k, a[1] + b[1] * k, a[2] + b[2] * k];
const pickMetal = (m: MetalMix | undefined, h: number): number => {
  if (!m) return 0;
  if (typeof m === "string") return MI[m];
  const e = Object.entries(m).filter(([, w]) => (w ?? 0) > 0) as [Metal, number][];
  const s = e.reduce((a, [, w]) => a + w, 0) || 1;
  let acc = 0;
  for (const [k, w] of e) { acc += w / s; if (h < acc) return MI[k]; }
  return e.length ? MI[e[e.length - 1][0]] : 0;
};
/** stable key of a request (numbers rounded; functions left out) */
const keyOf = (k: string, o: unknown) => k + JSON.stringify(o, (_k, v) => (typeof v === "function" ? undefined : typeof v === "number" ? Math.round(v * 1000) / 1000 : v));

// ======================================================================================================
// REQUESTS
// ======================================================================================================
type Req = { k: string; o: unknown };
const CH = new WeakMap<Stage, Req[]>();
const push = (out: Stage, k: string, o: unknown) => { let l = CH.get(out); if (!l) { l = []; CH.set(out, l); } l.push({ k, o }); };
const SCRIPTS: { set: SetName | "*"; fn: (fr: CoinFrame) => void }[] = [];
/** a per-set coin script, run inside Coins.update() every frame for that set ("*" = every set). It may call any
 *  behaviour with fr.out. Use it for set-owned coins (the chest's three silver coins) and previews. */
export const onCoins = (set: SetName | "*", fn: (fr: CoinFrame) => void) => { SCRIPTS.push({ set, fn }); };

export type ShimmerOpts = { t0: number; dur?: number; hold?: number; fade?: number; dir?: number; ting?: boolean; /** gold energy streaks flaring up round the coin */ energy?: boolean };
export type HeatOpts = { t0: number; dur?: number; steam?: boolean };
export type HeroOpts = {
  /** centre of the coin (world m) */
  p: V3;
  metal?: Metal;
  /** diameter (m, default COIN_D.hero) */
  d?: number;
  /** which way the obverse looks: "cam" (default, upright on screen), "up" (lying flat), or a world direction */
  face?: "cam" | "up" | V3;
  /** extra rotations (deg): tilt about the coin's screen-horizontal axis, roll about its own axis */
  tilt?: number; roll?: number;
  /** flips about the screen-horizontal axis (rev/s, from t0 = 0) or an explicit flip angle (deg) */
  spin?: number; flipDeg?: number;
  /** show the reverse */
  back?: boolean;
  /** the silver lie: copper sweeps to silver (with a "ting") then fades back */
  shimmer?: ShimmerOpts;
  /** fresh from the die: glows hot, steams */
  heat?: HeatOpts | number;
  /** the die strikes: a blank coin until t0, then the swirls press in (with a CLANG flash unless flash: false) */
  stamp?: { t0: number; dur?: number; flash?: boolean };
  /** squash / stretch of the coin (deflate) */
  sx?: number; sy?: number;
  /** HDR warm self-glow (sunset hero shot) */
  glow?: number;
  /** a slot 0..3 when several hero coins share a frame */
  slot?: number;
  /** explicit orientation (overrides face / tilt / roll / spin) */
  q?: THREE.Quaternion;
};
/** the hero coin at a pose this frame (call every frame it is on screen) */
export const hero = (out: Stage, o: HeroOpts) => push(out, "hero", o);

export type FlightOpts = {
  /** release time (s), position (m) and velocity (m/s). Give v0, or a target `to` reached at t1 */
  t0: number; p0: V3; v0?: V3; to?: V3; t1?: number;
  /** gravity (m/s^2, default 9.8) */
  g?: number;
  /** flips per second about `axis` (default: horizontal, across the flight; a vertical toss flips about screen-right) */
  spin?: number; axis?: V3;
  /** what happens at t1 / on landing: catch (settle at `to`, face up or to camera), land (lie on y = to[1] with a
   *  wobble), vanish, fly (keep falling) */
  end?: "catch" | "land" | "vanish" | "fly";
  /** catch: which way the coin faces once caught; follow: a moving hand (world point at time t) */
  catchFace?: "cam" | "up"; follow?: (t: number) => V3;
  /** bounces: at time t the velocity becomes v (a coin pinging off a turban) */
  bounces?: { t: number; v: V3 }[];
  metal?: Metal; d?: number;
  /** render as the hero coin (relief, shimmer...) instead of a near coin */
  asHero?: boolean; shimmer?: ShimmerOpts; heat?: HeatOpts | number;
  /** a motion trail behind it (true = white streak, "gold" = gold energy streak), speed lines round it while it is
   *  fast (s after t0), sun glints when the face catches the light */
  trail?: boolean | "gold"; speed?: number; glints?: boolean;
  /** last time it is drawn (default: forever) */
  until?: number;
};
/** one coin in the air: flick, toss, catch (call every frame) */
export const flight = (out: Stage, o: FlightOpts) => push(out, "flight", o);
/** the hand-off: a held coin released by MOTION's release() flies on from there */
export const flightFrom = (out: Stage, r: Release, o: Omit<FlightOpts, "t0" | "p0"> = {}) => flight(out, { ...o, t0: r.t, p0: r.p, v0: o.v0 ?? r.v ?? [0, 2.5, 0] });

export type RainOpts = {
  /** centre of the area on the landing surface, its size (m: radius, or [x, z]) and the spawn height above it */
  c: V3; size?: number | [number, number]; top?: number;
  /** coins per second between t0 and t1, initial fall speed (m/s), tumbling (rad/s) */
  rate?: number; t0: number; t1: number; speed?: number; spin?: number;
  metal?: MetalMix; d?: number;
  /** landing height (default c[1]); stay = coins stay where they land (default), else they sink away after `life` s */
  floor?: number; stay?: boolean; life?: number;
  /** coins that ping off a head: a share of the rain aimed at p, bouncing off at p's height */
  ping?: { p: V3; share?: number }[];
  drift?: V3; max?: number; seed?: number; glints?: number;
};
export const rain = (out: Stage, o: RainOpts) => push(out, "rain", o);

export type PourOpts = {
  /** spout (basket lip / sack mouth) and the pile centre on the target (sheet, scale pan) */
  from: V3; to: V3; t0: number; t1: number;
  count?: number; spread?: number; pileH?: number; spout?: number; arc?: number;
  metal?: MetalMix; d?: number; seed?: number; glints?: number;
  /** offset added to every landed coin (the pan crashing down): a function of time */
  shift?: (t: number) => V3;
};
export const pour = (out: Stage, o: PourOpts) => push(out, "pour", o);

export type HeapGrow = number | { t0: number; t1: number; from?: number; ease?: "out" | "inOut" };
export type HeapOpts = {
  /** centre on the ground, base radius and full height (m): fort.ts HEAPS give these */
  p: V3; r: number; h: number;
  /** growth 0..1 (scale of the mound) or a time-lapse window */
  grow?: HeapGrow;
  metal?: MetalMix; d?: number; count?: number; seed?: number;
  /** warm HDR self-glow of the copper (sunset), twinkling glints per second, the inked proxy mound */
  glow?: number; glints?: number; proxy?: boolean;
  /** coins raining onto the summit and tumbling down the flanks while it grows */
  feed?: boolean;
  /** a mountain of PAPER STARS instead of coins (the teacher buried at lunch); d = star size */
  paper?: boolean;
};
export const heap = (out: Stage, o: HeapOpts) => push(out, "heap", o);

export type AvalancheOpts = {
  /** the buried one's feet (pile centre), when it starts, how long it takes to bury him */
  p: V3; t0: number; dur?: number;
  /** pile radius and height (to the neck) */
  r?: number; h?: number;
  /** where the coins pour from (the tipping pan / sack); defaults to above the pile */
  from?: V3;
  count?: number; spill?: number; metal?: MetalMix; d?: number; seed?: number; dust?: boolean;
};
export const avalanche = (out: Stage, o: AvalancheOpts) => push(out, "avalanche", o);

export type JingleOpts = { p: V3; t0: number; t1: number; n?: number; metal?: MetalMix; d?: number; spread?: number; hop?: number; hz?: number; seed?: number; face?: "up" | "cam" };
/** a handful of coins hopping in a palm (call every frame) */
export const jingle = (out: Stage, o: JingleOpts) => push(out, "jingle", o);

export type BurstOpts = { p: V3; t0: number; n?: number; v?: V3; spread?: number; floor?: number; metal?: MetalMix; d?: number; spin?: number; seed?: number; until?: number };
/** a spray of coins (jingling out of a pocket, a sack bursting) */
export const burst = (out: Stage, o: BurstOpts) => push(out, "burst", o);

export type DeflateOpts = { p: V3; t0: number; dur?: number; from?: number; to?: number; d?: number; metal?: Metal; bounces?: number[]; face?: "cam" | "up"; tilt?: number; hiss?: boolean };
/** the 20-rupee coin in the palm: bounces (at the given times), then deflates to `to` x its size with a squash bounce */
export const deflate = (out: Stage, o: DeflateOpts) => push(out, "deflate", o);

export type CoinAtOpts = { p: V3; metal?: Metal; d?: number; face?: "cam" | "up" | V3; tilt?: number; roll?: number; back?: boolean; rattle?: { t0: number; t1: number } };
/** one still coin (three lonely silver coins in the chest); rattle = little hops */
export const coinAt = (out: Stage, o: CoinAtOpts) => push(out, "coinAt", o);

export type ShedOpts = { p: V3; t0: number; n?: number; r?: number; floor?: number; metal?: MetalMix; d?: number; seed?: number };
/** coins sliding off a point (a turban top) and dropping (2.4 the head pops out of the pile) */
export const shed = (out: Stage, o: ShedOpts) => push(out, "shed", o);

export type PaperOpts = { c: V3; size?: number | [number, number]; top?: number; t0: number; t1: number; rate?: number; d?: number; floor?: number; seed?: number; colors?: string[]; speed?: number; up?: number };
/** the paper-star snowstorm (classroom): instanced flat stars fluttering down, landing and staying */
export const paperSnow = (out: Stage, o: PaperOpts) => push(out, "paper", o);

export type MotesOpts = { min: V3; max: V3; n?: number; size?: number; gain?: number; seed?: number; shafts?: { a: V3; dir: V3; r: number }[] };
/** dust motes drifting in a box, bright inside the light shafts */
export const motes = (out: Stage, o: MotesOpts) => push(out, "motes", o);

// ======================================================================================================
// TIMING HELPERS (pure; scenes and CAMERA can ask where things are)
// ======================================================================================================
const flightV0 = (o: FlightOpts): V3 => {
  if (o.v0) return o.v0;
  const g = o.g ?? G, T = Math.max(0.05, (o.t1 ?? o.t0 + 1) - o.t0), to = o.to ?? add(o.p0, [0, 1, 0]);
  return [(to[0] - o.p0[0]) / T, (to[1] - o.p0[1] + 0.5 * g * T * T) / T, (to[2] - o.p0[2]) / T];
};
/** where a flight's coin is at time t (null before t0 / after until) */
export const flightPos = (o: FlightOpts, t: number): V3 | null => {
  if (t < o.t0 || (o.until !== undefined && t > o.until)) return null;
  const g = o.g ?? G, v0 = flightV0(o);
  let p = o.p0, v = v0, ts = o.t0;
  for (const b of o.bounces ?? []) {
    if (t < b.t) break;
    const a = b.t - ts; p = [p[0] + v[0] * a, p[1] + v[1] * a - 0.5 * g * a * a, p[2] + v[2] * a]; v = b.v; ts = b.t;
  }
  const end = o.end ?? (o.to ? "catch" : "fly");
  if (o.to && o.t1 !== undefined && t >= o.t1 && (end === "catch" || end === "land")) return o.follow ? o.follow(t) : o.to;
  const a = t - ts;
  return [p[0] + v[0] * a, p[1] + v[1] * a - 0.5 * g * a * a, p[2] + v[2] * a];
};
const growAt = (gr: HeapGrow | undefined, t: number) => {
  if (gr === undefined) return 1;
  if (typeof gr === "number") return clamp01(gr);
  const u = (t - gr.t0) / Math.max(1e-3, gr.t1 - gr.t0), f = gr.from ?? 0.04;
  return f + (1 - f) * (gr.ease === "inOut" ? smooth(u) : easeOut(u));
};
/** mound scale 0..1 of a heap at time t */
export const heapScale = (o: HeapOpts, t: number) => growAt(o.grow, t);
/** the mound profile (u = distance from the axis / radius): rounded top, concave flanks flaring into the ground */
const prof = (u: number) => { const x = clamp01(u), s = 1 - 3 * x * x + 2 * x * x * x; return 0.74 * s + 0.26 * (1 - x); };
/** the summit of a heap at time t (the treasurer sits there) */
export const heapTop = (o: HeapOpts, t: number): V3 => [o.p[0], o.p[1] + o.h * prof(0) * heapScale(o, t), o.p[2]];
/** height of a heap's surface above its base at horizontal offset (dx, dz) for mound scale s */
const heapY = (r: number, h: number, s: number, dx: number, dz: number) => { const q = Math.hypot(dx, dz) / Math.max(1e-3, r * s); return q >= 1 ? 0 : h * s * prof(q); };

// ======================================================================================================
// GLSL
// ======================================================================================================
const GLSL_ROT = /* glsl */ `
mat3 rotAxis( vec3 a, float t ) {
  float c = cos( t ), s = sin( t ), k = 1.0 - c;
  return mat3( c + a.x * a.x * k, a.y * a.x * k + a.z * s, a.z * a.x * k - a.y * s,
               a.x * a.y * k - a.z * s, c + a.y * a.y * k, a.z * a.y * k + a.x * s,
               a.x * a.z * k + a.y * s, a.y * a.z * k - a.x * s, c + a.z * a.z * k );
}
mat3 rotY( float a ) { float c = cos( a ), s = sin( a ); return mat3( c, 0.0, -s, 0.0, 1.0, 0.0, s, 0.0, c ); }
mat3 rotX( float a ) { float c = cos( a ), s = sin( a ); return mat3( 1.0, 0.0, 0.0, 0.0, c, s, 0.0, -s, c ); }
mat3 basisY( vec3 n ) {
  vec3 h = abs( n.x ) < 0.9 ? vec3( 1.0, 0.0, 0.0 ) : vec3( 0.0, 0.0, 1.0 );
  vec3 z = normalize( cross( h, n ) ), x = cross( n, z );
  return mat3( x, n, z );
}
float htOf( float m ) { return m < 0.5 ? ${HT[0]} : m < 1.5 ? ${HT[1]} : m < 2.5 ? ${HT[2]} : m < 3.5 ? ${HT[3]} : 1.0; }
`;
// the coin's state (centre, rotation, radius) from its instance attributes and the time
const GLSL_STATE = /* glsl */ `
struct CoinState { vec3 P; mat3 R; float s; float ht; vec4 meta; };
#ifdef HEAP
CoinState coinState() {
  CoinState c;
  c.meta = aM; c.ht = htOf( aM.x );
  float k = clamp( ( uS * uS - aP.w ) / 0.03, 0.0, 1.0 );
  float pop = k * ( 1.0 + 0.8 * sin( 3.14159 * k ) );
  c.s = aM.y * pop;
  c.R = rotAxis( aS.xyz, aS.w ) * basisY( aV.xyz ) * rotY( aV.w );
  c.P = uC + aP.xyz * uS + aV.xyz * ( aM.y * c.ht * 0.6 );
  return c;
}
#else
CoinState coinState() {
  CoinState c;
  c.meta = aM; c.ht = htOf( aM.x ); c.s = aM.y;
  float age = uTime - aP.w, g = aV.w, tb = aB.x;
  vec3 p0 = aP.xyz, v0 = aV.xyz;
  float a = age;
  bool seg2 = tb > 0.0 && age > tb;
  if ( seg2 ) { p0 = p0 + v0 * tb - vec3( 0.0, 0.5 * g * tb * tb, 0.0 ); v0 = aB.yzw; a = age - tb; }
  float fl = aL.x, dy = p0.y - fl, aLand = 1e9;
  if ( fl > -1e3 && ( tb <= 0.0 || seg2 ) ) {
    if ( dy <= 0.0 ) aLand = 0.0;
    else if ( g > 1e-4 ) aLand = ( v0.y + sqrt( max( v0.y * v0.y + 2.0 * g * dy, 0.0 ) ) ) / g;
    else if ( v0.y < -1e-4 ) aLand = dy / -v0.y;
  }
  float sd = aM.z;
  mat3 R0 = rotAxis( normalize( vec3( fract( sd * 13.1 ) - 0.5, fract( sd * 7.7 ) - 0.5, fract( sd * 3.3 ) - 0.5 ) + 1e-3 ), sd * 40.0 );
  if ( a < aLand ) {
    c.P = p0 + v0 * a - vec3( 0.0, 0.5 * g * a * a, 0.0 );
    c.R = rotAxis( aS.xyz, aS.w * age ) * R0;
#ifdef PAPER
    c.P.x += 0.22 * sin( age * ( 2.6 + 2.0 * fract( sd * 5.3 ) ) + sd * 31.0 );
    c.P.z += 0.18 * cos( age * ( 2.1 + 1.6 * fract( sd * 9.1 ) ) + sd * 17.0 );
    c.R = rotAxis( aS.xyz, 0.9 * sin( age * 3.1 + sd * 11.0 ) + aS.w * age * 0.35 ) * R0;
#endif
  } else {
    float d = a - aLand;
    vec3 pl = p0 + v0 * aLand - vec3( 0.0, 0.5 * g * aLand * aLand, 0.0 );
#ifdef PAPER
    c.P = vec3( pl.x + 0.22 * sin( ( aLand + ( seg2 ? tb : 0.0 ) ) * ( 2.6 + 2.0 * fract( sd * 5.3 ) ) + sd * 31.0 ), fl + 0.004 + 0.006 * fract( sd * 3.7 ),
                pl.z + 0.18 * cos( ( aLand + ( seg2 ? tb : 0.0 ) ) * ( 2.1 + 1.6 * fract( sd * 9.1 ) ) + sd * 17.0 ) );
    c.R = rotY( aL.y ) * rotAxis( vec3( 1.0, 0.0, 0.0 ), 0.12 * ( fract( sd * 7.0 ) - 0.5 ) );
#else
    float vImp = abs( v0.y - g * aLand );
    float hop = c.s * min( 1.0, vImp * 0.16 ) * exp( -d * 7.0 ) * abs( sin( d * 19.0 ) ) * 1.3;
    c.P = vec3( pl.x, fl + c.s * c.ht + hop, pl.z ) + uShift;
    float tilt = 0.42 * exp( -d * 4.0 ) + 0.05 * fract( sd * 17.0 );
    float ph = d * ( 14.0 + 26.0 * ( 1.0 - exp( -d * 4.0 ) ) ) + sd * 6.283;
    c.R = rotAxis( vec3( cos( ph ), 0.0, sin( ph ) ), tilt ) * rotY( aL.y ) * ( aL.w > 0.5 ? rotX( 3.14159265 ) : mat3( 1.0 ) );
#endif
  }
  float vis = step( 0.0, age ) * step( age, aL.z );
  if ( aL.z < 1e8 && age > aL.z - 0.3 ) { c.P.y -= ( age - ( aL.z - 0.3 ) ) * c.s * 1.5; }   // sink away at the end of life
  c.s *= vis;
  return c;
}
#endif
`;
const V_DECL = /* glsl */ `
attribute vec4 aP; attribute vec4 aV; attribute vec4 aB; attribute vec4 aL; attribute vec4 aS; attribute vec4 aM;
uniform float uTime; uniform vec3 uShift; uniform float uDome; uniform vec3 uC; uniform float uS;
varying vec3 vLoc; varying vec4 vMeta;
${GLSL_ROT}
${GLSL_STATE}
`;
const V_POLY = /* glsl */ `
#ifndef PAPER
  if ( cs.meta.x > 2.5 && length( lp0.xz ) > 1e-4 ) {
    float th = atan( lp0.z, lp0.x ), kk = 0.5235988, m = mod( th, kk ) - kk * 0.5;
    lp0.xz *= cos( kk * 0.5 ) / cos( m );
  }
#endif
`;
const V_NORMAL = /* glsl */ `
  CoinState cs = coinState();
  vec3 lp0 = position;
  ${V_POLY}
  vec3 nn = normal; nn.y /= max( cs.ht, 1e-3 );
#ifndef PAPER
  if ( abs( normal.y ) > 0.99 && length( position.xz ) < 0.9 ) nn = vec3( position.x * uDome, sign( position.y ), position.z * uDome );
#endif
  vec3 objectNormal = cs.R * normalize( nn );
`;
const V_BEGIN = /* glsl */ `
  vec3 lpS = lp0; lpS.y *= cs.ht;
  vec3 transformed = cs.P + cs.R * ( lpS * cs.s );
  vLoc = lp0; vMeta = cs.meta;
`;
// ---- fragment: albedo (atlas faces, metal edge) + the metal light layer ----
const F_DECL = /* glsl */ `
uniform sampler2D uAtlas; uniform vec3 uHI[ 5 ]; uniform vec3 uCoinSH[ 5 ]; uniform vec4 uMP[ 5 ]; uniform vec3 uSIDE[ 5 ]; uniform vec3 uPaper[ 6 ];
uniform float uGlow; uniform float uENV[ 5 ];
varying vec3 vLoc; varying vec4 vMeta;
#ifdef NEAR
varying vec4 vFx;
#endif
#ifdef HERO
uniform sampler2D uHeight; uniform sampler2D uDetail; uniform vec4 uShim; uniform float uHeat; uniform float uBump; uniform float uRupee; uniform float uStamp;
uniform vec3 uPalA[ 3 ]; uniform vec3 uPalB[ 3 ]; uniform vec3 uPalC[ 3 ];
varying vec3 vT; varying vec3 vB2;
vec2 heroUv( vec2 xz, float bottom ) { vec2 f = vec2( xz.x * 0.5 + 0.5, 0.5 - xz.y * 0.5 ); f.y = mix( f.y, 1.0 - f.y, bottom ); return vec2( ( clamp( f.x, 0.0, 1.0 ) + bottom ) * 0.5, clamp( f.y, 0.0, 1.0 ) ); }
vec3 pal3( vec3 P[ 3 ], float t ) { return t < 0.47 ? mix( P[ 1 ], P[ 0 ], t / 0.47 ) : mix( P[ 0 ], P[ 2 ], ( t - 0.47 ) / 0.53 ); }
#endif
vec3 heatCol( float h ) { return h < 0.5 ? mix( vec3( 0.0 ), vec3( 1.6, 0.22, 0.02 ), h * 2.0 ) : mix( vec3( 1.6, 0.22, 0.02 ), vec3( 4.2, 1.9, 0.45 ), ( h - 0.5 ) * 2.0 ); }
`;
const F_ALBEDO = /* glsl */ `
  float mI = floor( vMeta.x + 0.5 );
  float cap = smoothstep( 0.55, 0.75, abs( vLoc.y ) );
  float bottomF = step( vLoc.y, 0.0 );
  vec3 alb;
  vec3 extraE = vec3( 0.0 );
  float sweep = 0.0;
#ifdef PAPER
  alb = uPaper[ int( vMeta.w ) ]; cap = 1.0;
#elif defined( HERO )
  vec2 huv = heroUv( vLoc.xz, bottomF );
  vec4 det = texture2D( uDetail, huv );
  float hgt = mix( 0.35, texture2D( uHeight, huv ).r, uStamp );
  float tone = mix( 0.47, clamp( det.r + ( hgt - 0.35 ) * 0.35, 0.0, 1.0 ), uStamp );
  vec3 base = pal3( uPalA, tone );
  if ( uRupee > 0.5 ) base = mix( pal3( uPalC, tone ), pal3( uPalA, tone ), det.g );
  base = mix( base, base * vec3( 0.55, 0.68, 0.6 ) + vec3( 0.03, 0.04, 0.035 ), det.b * 0.55 );
  // the shimmer: a front sweeps across the face, copper -> silver behind it, a hot white band on it
  float sd = dot( vLoc.xz, vec2( cos( uShim.w ), sin( uShim.w ) ) );
  float behind = 1.0 - smoothstep( uShim.x - 0.22, uShim.x, sd );
  float sil = clamp( behind * uShim.y, 0.0, 1.0 );
  alb = mix( base, pal3( uPalB, tone ), sil );
  sweep = exp( -pow( ( sd - uShim.x ) / 0.09, 2.0 ) ) * uShim.z;
  vec3 sideAlb = mix( mix( uPalA[ 1 ], uPalA[ 0 ], 0.55 ), mix( uPalB[ 1 ], uPalB[ 0 ], 0.55 ), uShim.y * 0.8 );
  float edgeAng = atan( vLoc.z, vLoc.x );
  sideAlb *= 0.86 + 0.14 * sin( edgeAng * 46.0 + 3.0 * sin( edgeAng * 9.0 ) );   // the rim's stamped wave
  alb = mix( sideAlb, alb, cap );
  extraE += heatCol( uHeat ) * ( 0.6 + 0.4 * hgt );
#else
  vec2 fuv = vec2( vLoc.x * 0.5 + 0.5, 0.5 - vLoc.z * 0.5 );
  fuv.y = mix( fuv.y, 1.0 - fuv.y, bottomF );
  vec2 auv = ( vec2( vMeta.w + bottomF, 3.0 - mI ) + 0.015 + clamp( fuv, 0.0, 1.0 ) * 0.97 ) * 0.25;
  vec3 face = texture2D( uAtlas, auv ).rgb;
  float ribs = ( mI > 0.5 && mI < 1.5 ) ? 0.8 + 0.2 * step( 0.5, fract( atan( vLoc.z, vLoc.x ) * 9.549 ) ) : 1.0;
  alb = mix( uSIDE[ int( mI ) ] * ribs, face, cap );
#ifdef NEAR
  // per-instance shimmer (x front, y silver amount, z heat, w flash)
  float sdN = vLoc.x * 0.8 - vLoc.z * 0.6;
  float silN = ( 1.0 - smoothstep( vFx.x - 0.22, vFx.x, sdN ) ) * vFx.y;
  float lumA = dot( alb, vec3( 0.2126, 0.7152, 0.0722 ) );
  alb = mix( alb, vec3( lumA ) * vec3( 1.55, 1.58, 1.62 ) + 0.03, clamp( silN, 0.0, 1.0 ) );
  sweep = exp( -pow( ( sdN - vFx.x ) / 0.09, 2.0 ) ) * vFx.w;
  extraE += heatCol( vFx.z );
#endif
#endif
  diffuseColor.rgb = alb;
`;
const F_LIGHT = /* glsl */ `
{
  vec3 N = normalize( normal );
#ifdef HERO
  {
    // relief from the height map (finite differences in the coin's local x / z), on the faces only
    float e = 0.004;
    float hx1 = texture2D( uHeight, heroUv( vLoc.xz + vec2( e, 0.0 ), bottomF ) ).r, hx0 = texture2D( uHeight, heroUv( vLoc.xz - vec2( e, 0.0 ), bottomF ) ).r;
    float hz1 = texture2D( uHeight, heroUv( vLoc.xz + vec2( 0.0, e ), bottomF ) ).r, hz0 = texture2D( uHeight, heroUv( vLoc.xz - vec2( 0.0, e ), bottomF ) ).r;
    vec2 gr = vec2( hx1 - hx0, hz1 - hz0 ) / ( 2.0 * e );
    N = normalize( N - ( gr.x * normalize( vT ) + gr.y * normalize( vB2 ) ) * uBump * cap * uStamp );
  }
#endif
  vec3 Vd = normalize( vViewPosition );
#if NUM_DIR_LIGHTS > 0
  vec3 Ls = directionalLights[ 0 ].direction;
#else
  vec3 Ls = vec3( 0.0, 1.0, 0.0 );
#endif
  int mi = int( mI );
  vec4 MP = uMP[ mi ];
  vec3 upV = normalize( ( viewMatrix * vec4( 0.0, 1.0, 0.0, 0.0 ) ).xyz );
  float ndl = dot( N, Ls );
  float sunT = sunVis * smoothstep( 0.0, max( uTerm, 0.12 ), ndl );
  vec3 LUM = vec3( 0.2126, 0.7152, 0.0722 );
  float lumL = dot( uLitCol, LUM );
  vec3 litC = mix( uLitCol, vec3( lumL ) * vec3( 1.04, 1.0, 0.93 ), MP.w );
  vec3 shC = mix( uShadeCol, vec3( dot( uShadeCol, LUM ) ), MP.w * 0.5 ) * 1.1 + uCoinSH[ mi ];
  float skyK = mix( uSideK, 1.0, 0.5 + 0.5 * dot( N, upV ) );
  vec3 col = diffuseColor.rgb * ( mix( shC, litC * mix( 1.0, max( ndl, 0.0 ), uLambert * 0.5 ), sunT ) * skyK ) + uShadeLift * ( 1.0 - sunT ) * 0.6;
  // metals mirror their surroundings: a soft environment lift keeps copper copper (not maroon) and silver bright in shade
  col += diffuseColor.rgb * uENV[ mi ] * ( 1.0 - 0.6 * sunT ) * ( 0.55 + 0.45 * lumL );
#if defined( HERO ) || defined( NEAR )
  // a painted reflection band across the face that slides as the coin turns (cartoon polished metal)
  float bdx = dot( vLoc.xz, vec2( 0.7071, 0.7071 ) ) - 1.7 * dot( N, normalize( vec3( 0.6, 0.5, 0.0 ) ) );
  col += uHI[ mi ] * exp( -bdx * bdx / 0.05 ) * cap * MP.z * 0.16 * ( 0.45 + 0.55 * lumL );
#endif
  col += diffuseColor.rgb * glowAt( - vViewPosition, N, 0.25 );
  // toon specular (HDR: blooms when the face flashes the sun at the lens) and a metal sheen at grazing angles
  vec3 H = normalize( Ls + Vd );
  float nh = max( dot( N, H ), 0.0 );
  float sp = smoothstep( MP.x, MP.x + ( 1.0 - MP.x ) * 0.3, nh ) * sunVis;
  col += uHI[ mi ] * sp * MP.y * lumL * ( 0.35 + 0.65 * cap );
  float fr = pow( 1.0 - max( dot( N, Vd ), 0.0 ), 3.0 );
  col += uHI[ mi ] * diffuseColor.rgb * fr * MP.z * ( 0.35 + 0.65 * sunT ) * lumL;
  // warm self-glow (sunset hills), heat, the shimmer's hot band
  col += ( diffuseColor.rgb * vec3( 1.5, 0.85, 0.42 ) + vec3( 0.06, 0.016, 0.0 ) ) * uGlow * ( 0.6 + 0.4 * sunT );
  col += extraE + vec3( 2.6, 2.7, 3.0 ) * sweep * cap;
  outgoingLight = col;
}
`;

// per-metal shading constants (linear): highlight colour, shade tint, [spec threshold, spec gain, sheen, light neutral]
const lin = (hex: string) => { const c = new THREE.Color(hex); return new THREE.Vector3(c.r, c.g, c.b); };
const COIN_U = {
  uAtlas: { value: null as THREE.Texture | null },
  uHI: { value: [lin("#ffb98a"), lin("#ffffff"), lin("#fff0a8"), lin("#fff0c8"), lin("#ffffff")] },
  uCoinSH: { value: [new THREE.Vector3(0.035, 0.008, 0.0), new THREE.Vector3(0.05, 0.065, 0.1), new THREE.Vector3(0.05, 0.03, 0.0), new THREE.Vector3(0.03, 0.03, 0.035), new THREE.Vector3(0.04, 0.04, 0.05)] },
  uMP: { value: [new THREE.Vector4(0.945, 0.75, 0.55, 0.25), new THREE.Vector4(0.905, 1.45, 1.0, 0.6), new THREE.Vector4(0.925, 1.2, 0.8, 0.35), new THREE.Vector4(0.925, 1.25, 0.9, 0.5), new THREE.Vector4(0.97, 0.15, 0.0, 0.2)] },
  uSIDE: { value: [lin("#7a4225"), lin("#8d8a83"), lin("#a87420"), lin("#8f7238"), lin("#ffffff")] },
  uPaper: { value: ["#ffd23a", "#fff8ea", "#ff8fb1", "#8fd0ff", "#9be37a", "#ffae3a"].map(lin) },
  uDome: { value: 0.22 },
  /** environment lift per metal (copper, silver, gold, rupee, paper) */
  uENV: { value: [0.26, 0.36, 0.22, 0.3, 0.08] },
};

type U = Record<string, THREE.IUniform>;
/** a two-tone coin material: mode FLY | HEAP | PAPER (GPU instanced), NEAR (CPU instanced), HERO (single mesh) */
const coinMat = (mode: "FLY" | "HEAP" | "PAPER" | "HEAP_PAPER" | "NEAR" | "HERO", u: U) => {
  const m = twoTone(new THREE.MeshLambertMaterial({ color: 0xffffff, side: mode === "PAPER" || mode === "HEAP_PAPER" ? THREE.DoubleSide : THREE.FrontSide }));
  m.defines = mode === "FLY" ? {} : mode === "HEAP_PAPER" ? { HEAP: "", PAPER: "" } : { [mode]: "" };
  const base = m.onBeforeCompile;
  m.onBeforeCompile = (sh, r) => {
    base.call(m, sh, r);
    if (!COIN_U.uAtlas.value) COIN_U.uAtlas.value = faceAtlas();
    Object.assign(sh.uniforms, COIN_U, u);
    let vs = sh.vertexShader;
    if (mode === "NEAR" || mode === "HERO") {
      vs = vs.replace("#include <common>", `#include <common>
        varying vec3 vLoc; varying vec4 vMeta; uniform float uDome;
        ${mode === "NEAR" ? "attribute vec4 aMeta; attribute vec4 aFx; varying vec4 vFx;" : "uniform vec4 uMeta; varying vec3 vT; varying vec3 vB2;"}
        float htOf( float m ) { return m < 0.5 ? ${HT[0]} : m < 1.5 ? ${HT[1]} : m < 2.5 ? ${HT[2]} : ${HT[3]}; }`)
        .replace("#include <beginnormal_vertex>", `
        vec4 metaV = ${mode === "NEAR" ? "aMeta" : "uMeta"};
        vec3 objectNormal = normal;
        ${mode === "NEAR" ? "if ( abs( normal.y ) > 0.99 && length( position.xz ) < 0.76 ) objectNormal = vec3( position.x * uDome, sign( position.y ) * htOf( metaV.x ), position.z * uDome );" : ""}`)
        .replace("#include <begin_vertex>", `vec3 transformed = position; vLoc = position; vMeta = metaV;
        ${mode === "NEAR" ? "vFx = aFx;" : "vT = normalize( normalMatrix * vec3( 1.0, 0.0, 0.0 ) ); vB2 = normalize( normalMatrix * vec3( 0.0, 0.0, 1.0 ) );"}`);
    } else {
      vs = vs.replace("#include <common>", "#include <common>\n" + V_DECL)
        .replace("#include <beginnormal_vertex>", V_NORMAL)
        .replace("#include <begin_vertex>", V_BEGIN);
    }
    sh.vertexShader = vs;
    sh.fragmentShader = sh.fragmentShader
      .replace("#include <map_pars_fragment>", "#include <map_pars_fragment>\n" + F_DECL)
      .replace("#include <map_fragment>", F_ALBEDO)
      .replace("#include <opaque_fragment>", F_LIGHT + "\n#include <opaque_fragment>");
  };
  m.customProgramCacheKey = () => "coinsV3_" + mode;
  return m;
};
/** the constant-pixel ink hull of the GPU coins (back faces pushed out ~2.4 px at 1080x1920, capped by the coin size) */
const hullMat = (mode: "FLY" | "HEAP" | "PAPER" | "HEAP_PAPER", u: U) => new THREE.ShaderMaterial({
  defines: mode === "FLY" ? {} : mode === "HEAP_PAPER" ? { HEAP: "", PAPER: "" } : { [mode]: "" },
  uniforms: THREE.UniformsUtils.merge([THREE.UniformsLib.fog, { uInk: { value: 2.4 }, uInkMax: { value: 0.16 }, uInkCol: { value: new THREE.Color("#060404") } }]) as U,
  vertexShader: /* glsl */ `
    #include <common>
    #include <fog_pars_vertex>
    ${V_DECL}
    uniform float uInk; uniform float uInkMax;
    void main() {
      CoinState cs = coinState();
      vec3 lp0 = position;
      ${V_POLY}
      vec3 lpS = lp0; lpS.y *= cs.ht;
      vec3 wp = cs.P + cs.R * ( lpS * cs.s );
      vec4 mvPosition = viewMatrix * vec4( wp, 1.0 );
#ifdef PAPER
      vec3 dl = vec3( lp0.x, sign( lp0.y ), lp0.z );
#else
      vec3 dl = vec3( lp0.x, clamp( lp0.y, -1.0, 1.0 ), lp0.z );
#endif
      float w = min( -mvPosition.z * 2.0 * uInk / ( projectionMatrix[ 1 ][ 1 ] * 1920.0 ), uInkMax * cs.s );
      mvPosition.xyz += ( viewMatrix * vec4( cs.R * dl * w, 0.0 ) ).xyz;
      gl_Position = projectionMatrix * mvPosition;
      vLoc = lp0; vMeta = cs.meta;
      #include <fog_vertex>
    }`,
  fragmentShader: /* glsl */ `
    #include <common>
    #include <fog_pars_fragment>
    uniform vec3 uInkCol; varying vec3 vLoc; varying vec4 vMeta;
    void main() { gl_FragColor = vec4( uInkCol, 1.0 );
      #include <fog_fragment>
    }`,
  side: THREE.BackSide, fog: true,
});

// ======================================================================================================
// GEOMETRY
// ======================================================================================================
type ProfPt = { r: number; y: number; crease?: boolean };
/** a surface of revolution from a profile (top centre -> bottom centre); crease = hard edge at that ring;
 *  poly = 12-gon with flat facets (the 20-rupee coin). Positions are the UNIT coin (radius 1, y in [-1, 1]). */
const revolve = (prof: ProfPt[], S: number, poly = false) => {
  const rings: { r: number; y: number; seg: number }[] = [];
  prof.forEach((p, i) => {
    rings.push({ r: p.r, y: p.y, seg: i });
    if (p.crease && i > 0 && i < prof.length - 1) rings.push({ r: p.r, y: p.y, seg: i + 0.5 });
  });
  const cols: number[] = [];
  if (poly) for (let f = 0; f < 12; f++) { cols.push((f / 12) * TAU, ((f + 1) / 12) * TAU); }
  else for (let j = 0; j < S; j++) cols.push((j / S) * TAU);
  const C = cols.length, pos: number[] = [], idx: number[] = [];
  for (const rg of rings) for (const a of cols) pos.push(Math.cos(a) * rg.r, rg.y, Math.sin(a) * rg.r);
  for (let k = 0; k + 1 < rings.length; k++) {
    if (Math.floor(rings[k + 1].seg) !== rings[k + 1].seg && rings[k + 1].seg - 0.5 === rings[k].seg) continue; // crease duplicate pair
    for (let j = 0; j < C; j++) {
      if (poly && j % 2 === 1) continue;
      const j1 = poly ? j + 1 : (j + 1) % C;
      const a = k * C + j, b = k * C + j1, c = (k + 1) * C + j1, d = (k + 1) * C + j;
      idx.push(a, c, d, a, b, c); // counter-clockwise seen from outside (normals point out)
    }
  }
  const g = new THREE.BufferGeometry();
  g.setAttribute("position", new THREE.Float32BufferAttribute(pos, 3));
  g.setIndex(idx);
  g.computeVertexNormals();
  return g;
};
/** the GPU coins: flat faces, a chamfered rim (catches a highlight ring), straight edge */
const massGeo = (S: number) => revolve([{ r: 0, y: 1 }, { r: 0.84, y: 1, crease: true }, { r: 1, y: 0.68, crease: true }, { r: 1, y: -0.68, crease: true }, { r: 0.84, y: -1, crease: true }, { r: 0, y: -1 }], S);
/** near coins: the dumpy token (pillowed, no rim) and the tanka (field, raised lip, chamfer); the 12-gon */
const tokenGeo = () => revolve([{ r: 0, y: 1 }, { r: 0.45, y: 0.98 }, { r: 0.72, y: 0.92 }, { r: 0.88, y: 0.8 }, { r: 0.97, y: 0.6 }, { r: 1, y: 0.3 }, { r: 1, y: -0.3 }, { r: 0.97, y: -0.6 }, { r: 0.88, y: -0.8 }, { r: 0.72, y: -0.92 }, { r: 0.45, y: -0.98 }, { r: 0, y: -1 }], 56);
const tankaProf: ProfPt[] = [{ r: 0, y: 0.84 }, { r: 0.77, y: 0.84, crease: true }, { r: 0.81, y: 1, crease: true }, { r: 0.94, y: 1, crease: true }, { r: 1, y: 0.72, crease: true }, { r: 1, y: -0.72, crease: true }, { r: 0.94, y: -1, crease: true }, { r: 0.81, y: -1, crease: true }, { r: 0.77, y: -0.84, crease: true }, { r: 0, y: -0.84 }];
const tankaGeo = (S: number, poly = false) => revolve(tankaProf, S, poly);
/** a flat five-point paper star (unit radius, 0.035 thick), flat-shaded */
const starGeo = () => {
  const pts: [number, number][] = [];
  for (let i = 0; i < 10; i++) { const a = (i / 10) * TAU - Math.PI / 2, r = i % 2 ? 0.45 : 1; pts.push([Math.cos(a) * r, Math.sin(a) * r]); }
  const pos: number[] = [], T = 0.035;
  for (const s of [1, -1]) for (let i = 0; i < 10; i++) {
    const a = pts[i], b = pts[(i + 1) % 10];
    if (s > 0) pos.push(0, T, 0, b[0], T, b[1], a[0], T, a[1]); else pos.push(0, -T, 0, a[0], -T, a[1], b[0], -T, b[1]);
  }
  for (let i = 0; i < 10; i++) {
    const a = pts[i], b = pts[(i + 1) % 10];
    pos.push(a[0], T, a[1], b[0], T, b[1], b[0], -T, b[1], a[0], T, a[1], b[0], -T, b[1], a[0], -T, a[1]);
  }
  const g = new THREE.BufferGeometry();
  g.setAttribute("position", new THREE.Float32BufferAttribute(pos, 3));
  g.computeVertexNormals();
  return g;
};
/** the hero coin: fine rim, flat faces (the relief comes from the height map) */
const heroGeo = (kind: HeroKind) => kind === "token"
  ? revolve([{ r: 0, y: 1 }, { r: 0.5, y: 0.985 }, { r: 0.75, y: 0.93 }, { r: 0.88, y: 0.84 }, { r: 0.95, y: 0.7 }, { r: 0.99, y: 0.5 }, { r: 1, y: 0.25 }, { r: 1, y: -0.25 }, { r: 0.99, y: -0.5 }, { r: 0.95, y: -0.7 }, { r: 0.88, y: -0.84 }, { r: 0.75, y: -0.93 }, { r: 0.5, y: -0.985 }, { r: 0, y: -1 }], 128)
  : revolve([{ r: 0, y: 0.9 }, { r: 0.9, y: 0.9, crease: true }, { r: 0.95, y: 1, crease: true }, { r: 0.985, y: 0.97 }, { r: 1, y: 0.8, crease: true }, { r: 1, y: -0.8, crease: true }, { r: 0.985, y: -0.97 }, { r: 0.95, y: -1, crease: true }, { r: 0.9, y: -0.9, crease: true }, { r: 0, y: -0.9 }], 128, kind === "rupee20");

// ======================================================================================================
// GPU LAYERS (mass coins, paper, heaps, motes)
// ======================================================================================================
/** one ballistic coin (packed into 6 vec4 attributes) */
type FlyI = { p: V3; t0: number; v: V3; g: number; tb: number; vb: V3; floor: number; yaw: number; life: number; flip: number; ax: V3; w: number; m: number; r: number; seed: number; col: number };
const packFly = (L: FlyI[]) => {
  const n = L.length, a = { aP: new Float32Array(n * 4), aV: new Float32Array(n * 4), aB: new Float32Array(n * 4), aL: new Float32Array(n * 4), aS: new Float32Array(n * 4), aM: new Float32Array(n * 4) };
  L.forEach((c, i) => {
    const al = Math.hypot(c.ax[0], c.ax[1], c.ax[2]) || 1;           // the shader's rotation needs a UNIT axis
    c.ax = [c.ax[0] / al, c.ax[1] / al, c.ax[2] / al];
    a.aP.set([c.p[0], c.p[1], c.p[2], c.t0], i * 4); a.aV.set([c.v[0], c.v[1], c.v[2], c.g], i * 4);
    a.aB.set([c.tb, c.vb[0], c.vb[1], c.vb[2]], i * 4); a.aL.set([c.floor, c.yaw, c.life, c.flip], i * 4);
    a.aS.set([c.ax[0], c.ax[1], c.ax[2], c.w], i * 4); a.aM.set([c.m, c.r, c.seed, c.col], i * 4);
  });
  return a;
};
/** JS mirror of the shader flight (glints, CAMERA follows): centre and face normal at time t */
const rotAxisV = (ax: V3, a: number, v: THREE.Vector3) => v.applyAxisAngle(V(ax).normalize(), a);
const flyAt = (c: FlyI, t: number): { p: V3; n: THREE.Vector3; on: boolean; landed: boolean } => {
  const age = t - c.t0;
  if (age < 0 || age > c.life) return { p: c.p, n: new THREE.Vector3(0, 1, 0), on: false, landed: false };
  let p0 = c.p, v0 = c.v, a = age;
  const seg2 = c.tb > 0 && age > c.tb;
  if (seg2) { p0 = [p0[0] + v0[0] * c.tb, p0[1] + v0[1] * c.tb - 0.5 * c.g * c.tb * c.tb, p0[2] + v0[2] * c.tb]; v0 = c.vb; a = age - c.tb; }
  const dy = p0[1] - c.floor;
  let aLand = 1e9;
  if (c.floor > -1e3 && (c.tb <= 0 || seg2)) aLand = dy <= 0 ? 0 : c.g > 1e-4 ? (v0[1] + Math.sqrt(Math.max(0, v0[1] * v0[1] + 2 * c.g * dy))) / c.g : v0[1] < -1e-4 ? dy / -v0[1] : 1e9;
  if (a < aLand) {
    const n = new THREE.Vector3(0, 1, 0);
    rotAxisV([fract(c.seed * 13.1) - 0.5 + 1e-3, fract(c.seed * 7.7) - 0.5 + 1e-3, fract(c.seed * 3.3) - 0.5 + 1e-3], c.seed * 40, n);
    rotAxisV(c.ax, c.w * age, n);
    return { p: [p0[0] + v0[0] * a, p0[1] + v0[1] * a - 0.5 * c.g * a * a, p0[2] + v0[2] * a], n, on: true, landed: false };
  }
  return { p: [p0[0] + v0[0] * aLand, c.floor + c.r * HT[Math.min(4, c.m)], p0[2] + v0[2] * aLand], n: new THREE.Vector3(0, c.flip > 0.5 ? -1 : 1, 0), on: true, landed: true };
};

type Layer = { key: string; mesh: THREE.Mesh; hull: THREE.Mesh | null; u: U; last: number; fly?: FlyI[]; heap?: HeapData; proxy?: THREE.Mesh };
type HeapData = { pts: Float32Array; n: Float32Array; birth: Float32Array; r: number; h: number };

const layerU = (): U => ({ uTime: { value: 0 }, uShift: { value: new THREE.Vector3() }, uC: { value: new THREE.Vector3() }, uS: { value: 1 }, uGlow: { value: 0 } });
const instGeo = (base: THREE.BufferGeometry, n: number, attrs: Record<string, Float32Array>) => {
  // own copies of the (small) base buffers: disposing a freed layer must not delete buffers other layers still use
  const g = new THREE.InstancedBufferGeometry();
  g.index = base.index ? base.index.clone() : null;
  g.setAttribute("position", base.getAttribute("position").clone());
  g.setAttribute("normal", base.getAttribute("normal").clone());
  for (const [k, a] of Object.entries(attrs)) g.setAttribute(k, new THREE.InstancedBufferAttribute(a, 4));
  g.instanceCount = n;
  return g;
};

// ---- behaviours -> ballistic coins ----
const rainCoins = (o: RainOpts): FlyI[] => {
  const seed = o.seed ?? 1, rate = o.rate ?? 30, N = Math.min(o.max ?? 6000, Math.max(0, Math.ceil(rate * (o.t1 - o.t0))));
  const [sx, sz] = typeof o.size === "number" || o.size === undefined ? [o.size ?? 1.5, o.size ?? 1.5] : o.size;
  const round = typeof o.size === "number" || o.size === undefined;
  const top = o.top ?? 6, fl = o.floor ?? o.c[1], d = o.d ?? COIN_D.rain, out: FlyI[] = [];
  const pings = o.ping ?? [];
  for (let i = 0; i < N; i++) {
    const h = (k: number) => hsh(i, seed * 13 + k);
    let x: number, z: number;
    if (round) { const a = h(1) * TAU, q = Math.sqrt(h(2)); x = o.c[0] + Math.cos(a) * q * sx; z = o.c[2] + Math.sin(a) * q * sz; }
    else { x = o.c[0] + (h(1) - 0.5) * sx; z = o.c[2] + (h(2) - 0.5) * sz; }
    const t0 = o.t0 + (i + 0.8 * h(3)) / rate, sp = (o.speed ?? 2.5) * (0.6 + 0.6 * h(4));
    const drift = o.drift ?? [0, 0, 0];
    let tb = -1, vb: V3 = [0, 0, 0];
    const y0 = o.c[1] + top * (0.85 + 0.3 * h(5));
    let v: V3 = [drift[0] + (h(6) - 0.5) * 0.5, -sp, drift[2] + (h(7) - 0.5) * 0.5];
    for (const pg of pings) {
      if (h(20) < (pg.share ?? 0.12) / Math.max(1, pings.length)) {
        x = pg.p[0] + (h(21) - 0.5) * 0.12; z = pg.p[2] + (h(22) - 0.5) * 0.12; v = [0, -sp, 0];
        const dy = y0 - pg.p[1];
        tb = (sp * -1 * -1 > 0 ? (-sp + Math.sqrt(sp * sp + 2 * G * dy)) / G : 0);
        const a = h(23) * TAU;
        vb = [Math.cos(a) * (1.2 + h(24)), 1.6 + 1.4 * h(25), Math.sin(a) * (1.2 + h(24)) * 0.6];
      }
    }
    out.push({ p: [x, y0, z], t0, v, g: G, tb, vb, floor: fl, yaw: h(8) * TAU, life: o.stay === false ? Math.max(1.5, top / sp) + (o.life ?? 0.8) : 1e9, flip: h(9) < 0.5 ? 1 : 0,
      ax: [h(10) - 0.5, h(11) - 0.5, h(12) - 0.5].map((q) => q + 1e-3) as V3, w: (o.spin ?? 9) * (0.6 + 0.8 * h(13)) * (h(14) < 0.5 ? -1 : 1), m: pickMetal(o.metal, h(15)), r: (d / 2) * (0.92 + 0.16 * h(16)), seed: h(17), col: h(18) < 0.5 ? 0 : 2 });
  }
  return out;
};
/** a pile landing spot: radius grows with the share already poured, height is a cone that rises */
const pourCoins = (o: PourOpts): FlyI[] => {
  const seed = o.seed ?? 3, N = Math.max(1, Math.round(o.count ?? 120)), spread = o.spread ?? 0.22, pileH = o.pileH ?? 0.12, d = o.d ?? COIN_D.pour, out: FlyI[] = [];
  for (let i = 0; i < N; i++) {
    const h = (k: number) => hsh(i, seed * 7 + k), u = (i + 0.5) / N;
    const t0 = o.t0 + (o.t1 - o.t0) * Math.min(0.999, (i + 0.85 * h(1)) / N);
    const p0: V3 = [o.from[0] + (h(2) - 0.5) * (o.spout ?? 0.06), o.from[1] + (h(3) - 0.5) * 0.03, o.from[2] + (h(4) - 0.5) * (o.spout ?? 0.06)];
    const R = spread * (0.3 + 0.7 * Math.sqrt(u)), a = h(5) * TAU, q = R * Math.sqrt(h(6));
    const lx = o.to[0] + Math.cos(a) * q, lz = o.to[2] + Math.sin(a) * q;
    const ly = o.to[1] + pileH * Math.sqrt(u) * Math.max(0, 1 - q / Math.max(1e-3, R * 1.05)) + 0.004 * h(7);
    const vy = (o.arc ?? 0.3) * (0.4 + 0.6 * h(8)), dh = p0[1] - ly;
    const T = (vy + Math.sqrt(Math.max(1e-4, vy * vy + 2 * G * Math.max(0.01, dh)))) / G;
    out.push({ p: p0, t0, v: [(lx - p0[0]) / T, vy, (lz - p0[2]) / T], g: G, tb: -1, vb: [0, 0, 0], floor: ly, yaw: h(9) * TAU, life: 1e9, flip: h(10) < 0.5 ? 1 : 0,
      ax: [h(11) - 0.5, h(12) - 0.5 + 1e-3, h(13) - 0.5], w: 10 * (0.6 + 0.8 * h(14)) * (h(15) < 0.5 ? -1 : 1), m: pickMetal(o.metal, h(16)), r: (d / 2) * (0.92 + 0.16 * h(17)), seed: h(18), col: h(19) < 0.5 ? 0 : 2 });
  }
  return out;
};
/** coins dropping onto a growing mound (avalanche cascade, heap feed): they land on its surface at landing time */
const moundRain = (seed: number, c: V3, r: number, h: number, s: (t: number) => number, t0: number, t1: number, rate: number, from: V3 | null, spreadK: number, d: number, metal: MetalMix | undefined, bounce: number): FlyI[] => {
  const N = Math.max(0, Math.ceil(rate * (t1 - t0))), out: FlyI[] = [];
  for (let i = 0; i < N; i++) {
    const hh = (k: number) => hsh(i, seed * 11 + k);
    const T0 = t0 + (t1 - t0) * (i + 0.8 * hh(1)) / N;
    const a = hh(2) * TAU, q = Math.sqrt(hh(3)) * spreadK;
    const top = c[1] + h * s(T0) + 0.6 + 2.2 * hh(4);
    const p0: V3 = from ? [from[0] + (hh(5) - 0.5) * 0.2, from[1] + (hh(6) - 0.5) * 0.1, from[2] + (hh(7) - 0.5) * 0.2] : [c[0] + Math.cos(a) * q * r * 0.5, top, c[2] + Math.sin(a) * q * r * 0.5];
    // the landing spot on the mound (iterate: the landing time depends on the landing height)
    const lx = c[0] + Math.cos(a) * q * r * 0.75, lz = c[2] + Math.sin(a) * q * r * 0.75;
    let T = 0.6, ly = c[1];
    for (let k = 0; k < 4; k++) { ly = c[1] + heapY(r, h, s(T0 + T), lx - c[0], lz - c[2]); T = Math.sqrt(Math.max(0.02, 2 * (p0[1] - ly) / G)); }
    const v: V3 = [(lx - p0[0]) / T, 0, (lz - p0[2]) / T];
    let tb = -1, vb: V3 = [0, 0, 0], floor = ly;
    if (hh(8) < bounce) { // bounce off the mound and tumble down the flank
      tb = T;
      const out2 = 1.4 + 1.8 * hh(9), ux = Math.cos(a), uz = Math.sin(a);
      vb = [ux * out2, 0.8 + 1.2 * hh(10), uz * out2];
      let T2 = 0.4, ly2 = c[1];
      for (let k = 0; k < 4; k++) { const x2 = lx + vb[0] * T2, z2 = lz + vb[2] * T2; ly2 = c[1] + heapY(r, h, s(T0 + T + T2), x2 - c[0], z2 - c[2]); T2 = (vb[1] + Math.sqrt(Math.max(0, vb[1] * vb[1] + 2 * G * Math.max(0, ly - ly2)))) / G; }
      floor = ly2;
    }
    out.push({ p: p0, t0: T0, v, g: G, tb, vb, floor, yaw: hh(11) * TAU, life: 1e9, flip: hh(12) < 0.5 ? 1 : 0, ax: [hh(13) - 0.5, hh(14) - 0.5, hh(15) - 0.5 + 1e-3],
      w: 11 * (0.6 + 0.8 * hh(16)) * (hh(17) < 0.5 ? -1 : 1), m: pickMetal(metal, hh(18)), r: (d / 2) * (0.9 + 0.2 * hh(19)), seed: hh(20), col: hh(21) < 0.5 ? 0 : 2 });
  }
  return out;
};
/** coins sliding out of a pile's base across the ground (avalanche spill) */
const spillCoins = (seed: number, c: V3, r: number, t0: number, t1: number, n: number, d: number, metal: MetalMix | undefined): FlyI[] => {
  const out: FlyI[] = [];
  for (let i = 0; i < n; i++) {
    const hh = (k: number) => hsh(i, seed * 5 + k), a = hh(1) * TAU, T0 = t0 + (t1 - t0) * hh(2);
    const p0: V3 = [c[0] + Math.cos(a) * r * 0.75, c[1] + 0.15 + 0.2 * hh(3), c[2] + Math.sin(a) * r * 0.75];
    const sp = 1.2 + 1.8 * hh(4);
    out.push({ p: p0, t0: T0, v: [Math.cos(a) * sp, 0.6 + 1.2 * hh(5), Math.sin(a) * sp], g: G, tb: -1, vb: [0, 0, 0], floor: c[1], yaw: hh(6) * TAU, life: 1e9, flip: hh(7) < 0.5 ? 1 : 0,
      ax: [hh(8) - 0.5, hh(9) - 0.5, hh(10) - 0.5 + 1e-3], w: 13 * (0.6 + 0.8 * hh(11)), m: pickMetal(metal, hh(12)), r: (d / 2) * (0.9 + 0.2 * hh(13)), seed: hh(14), col: hh(15) < 0.5 ? 0 : 2 });
  }
  return out;
};
const paperCoins = (o: PaperOpts): FlyI[] => {
  const seed = o.seed ?? 9, rate = o.rate ?? 60, N = Math.min(4000, Math.ceil(rate * (o.t1 - o.t0)));
  const [sx, sz] = typeof o.size === "number" || o.size === undefined ? [o.size ?? 3, o.size ?? 3] : o.size;
  const fl = o.floor ?? o.c[1], top = o.top ?? 3, d = o.d ?? COIN_D.paper, out: FlyI[] = [];
  const cols = Math.min(6, Math.max(1, o.colors?.length ?? 6));
  for (let i = 0; i < N; i++) {
    const hh = (k: number) => hsh(i, seed * 3 + k), t0 = o.t0 + (i + 0.8 * hh(1)) / rate;
    const sp = (o.speed ?? 0.9) * (0.6 + 0.8 * hh(2)), up = (o.up ?? 0) * (0.5 + hh(9));
    out.push({ p: [o.c[0] + (hh(3) - 0.5) * sx, o.c[1] + top * (0.8 + 0.4 * hh(4)), o.c[2] + (hh(5) - 0.5) * sz], t0, v: [(hh(6) - 0.5) * 0.3 * (1 + up), -sp + up, (hh(7) - 0.5) * 0.3 * (1 + up)],
      g: up > 0 ? 2.0 : 0, tb: -1, vb: [0, 0, 0], floor: fl, yaw: hh(8) * TAU, life: 1e9, flip: 0, ax: [hh(10) - 0.5, 0.2, hh(11) - 0.5], w: 4 + 4 * hh(12), m: 4, r: (d / 2) * (0.85 + 0.3 * hh(13)), seed: hh(14), col: Math.floor(hh(15) * cols) % cols });
  }
  return out;
};

// ---- heap: the proxy mound + coins on its surface ----
const lump = (th: number, u: number, sd: number) => (0.5 * Math.sin(3 * th + 2.1 + 5 * u + sd) + 0.3 * Math.sin(7 * th - 1.3 + 9 * u + 2 * sd) + 0.2 * Math.sin(13 * th + 0.7 - 13 * u + 3 * sd)) * Math.sin(Math.PI * Math.min(1, u * 1.1));
const surf = (r: number, h: number, sd: number, th: number, u: number): V3 => {
  const rho = u * r, y = h * prof(u) + h * 0.03 * lump(th, u, sd) + r * 0.012 * Math.sin(th * 23 + u * 31 + sd);
  return [Math.cos(th) * rho, y, Math.sin(th) * rho];
};
const proxyGeoCache = new Map<string, THREE.BufferGeometry>();
const proxyGeo = (r: number, h: number, sd: number) => {
  const k = `${r}|${h}|${sd}`;
  let g = proxyGeoCache.get(k);
  if (g) return g;
  const NR = 44, NS = 120, pos: number[] = [], idx: number[] = [];
  for (let i = 0; i <= NR + 1; i++) {
    const u = i <= NR ? i / NR : 1.05;
    for (let j = 0; j <= NS; j++) {
      const th = (j / NS) * TAU, p = i <= NR ? surf(r * 0.985, h * 0.985, sd, th, u) : [Math.cos(th) * r * 1.05, -0.3, Math.sin(th) * r * 1.05];
      pos.push(p[0], p[1], p[2]);
    }
  }
  for (let i = 0; i <= NR; i++) for (let j = 0; j < NS; j++) {
    const a = i * (NS + 1) + j, b = a + 1, c = a + NS + 1, d = c + 1;
    idx.push(a, b, c, b, d, c);
  }
  g = new THREE.BufferGeometry();
  g.setAttribute("position", new THREE.Float32BufferAttribute(pos, 3));
  g.setIndex(idx);
  g.computeVertexNormals();
  proxyGeoCache.set(k, g);
  return g;
};
const heapCoins = (r: number, h: number, sd: number, n: number, d: number, metal: MetalMix | undefined, paper = false) => {
  // inverse-CDF area sampling along u (dA ~ rho * ds)
  const B = 200, cdf: number[] = [0];
  for (let i = 1; i <= B; i++) { const u = (i - 0.5) / B, ds = Math.hypot(r / B, h * (prof(u + 0.5 / B) - prof(u - 0.5 / B))); cdf.push(cdf[i - 1] + u * r * ds); }
  const tot = cdf[B];
  const aP = new Float32Array(n * 4), aV = new Float32Array(n * 4), aS = new Float32Array(n * 4), aM = new Float32Array(n * 4), aB = new Float32Array(n * 4), aL = new Float32Array(n * 4);
  const pts = new Float32Array(n * 3), nrm = new Float32Array(n * 3), birth = new Float32Array(n);
  for (let i = 0; i < n; i++) {
    const hh = (k: number) => hsh(i, sd * 19 + k);
    const x = hh(1) * tot;
    let lo = 0, hi = B;
    while (hi - lo > 1) { const m = (lo + hi) >> 1; if (cdf[m] < x) lo = m; else hi = m; }
    const u = Math.min(0.985, (lo + (x - cdf[lo]) / Math.max(1e-9, cdf[hi] - cdf[lo])) / B), th = hh(2) * TAU;
    const p = surf(r, h, sd, th, u);
    const e = 0.01, pu = surf(r, h, sd, th, Math.min(1, u + e)), pt = surf(r, h, sd, th + e, u);
    const du = V([pu[0] - p[0], pu[1] - p[1], pu[2] - p[2]]), dt = V([pt[0] - p[0], pt[1] - p[1], pt[2] - p[2]]);
    const nn = new THREE.Vector3().crossVectors(dt, du).normalize();
    if (nn.y < 0) nn.negate();
    const ta = new THREE.Vector3(hh(3) - 0.5, hh(4) - 0.5, hh(5) - 0.5).cross(nn).normalize();
    const b = hh(6);
    aP.set([p[0], p[1], p[2], b], i * 4); aV.set([nn.x, nn.y, nn.z, hh(7) * TAU], i * 4);
    aS.set([ta.x, ta.y, ta.z, (0.15 + 0.5 * hh(8)) * (hh(9) < 0.5 ? -1 : 1)], i * 4);
    aM.set([paper ? 4 : pickMetal(metal, hh(10)), (d / 2) * (0.85 + 0.3 * hh(11)), hh(12), paper ? Math.floor(hh(13) * 6) % 6 : hh(13) < 0.5 ? 0 : 2], i * 4);
    pts.set(p, i * 3); nrm.set([nn.x, nn.y, nn.z], i * 3); birth[i] = b;
  }
  return { attrs: { aP, aV, aB, aL, aS, aM }, data: { pts, n: nrm, birth, r, h } as HeapData };
};
const proxyMat = (u: U, tex: THREE.Texture = pileTex()) => {
  const m = twoTone(new THREE.MeshLambertMaterial({ color: 0xffffff }));
  const base = m.onBeforeCompile;
  m.onBeforeCompile = (sh, r) => {
    base.call(m, sh, r);
    Object.assign(sh.uniforms, u, { uPile: { value: tex }, uTile: { value: tex === pileTex() ? 0.32 : 0.6 } });
    sh.vertexShader = sh.vertexShader.replace("#include <common>", "#include <common>\nvarying vec3 vLp; varying vec3 vLn;")
      .replace("#include <begin_vertex>", "#include <begin_vertex>\nvLp = position; vLn = normal;");
    sh.fragmentShader = sh.fragmentShader
      .replace("#include <map_pars_fragment>", "#include <map_pars_fragment>\nuniform sampler2D uPile; uniform float uTile; uniform float uGlow; varying vec3 vLp; varying vec3 vLn;")
      .replace("#include <map_fragment>", `
        vec3 wN = pow( abs( normalize( vLn ) ), vec3( 4.0 ) ); wN /= ( wN.x + wN.y + wN.z );
        diffuseColor.rgb = texture2D( uPile, vLp.zy * uTile ).rgb * wN.x + texture2D( uPile, vLp.xz * uTile ).rgb * wN.y + texture2D( uPile, vLp.xy * uTile ).rgb * wN.z;`)
      .replace("#include <opaque_fragment>", "outgoingLight += ( diffuseColor.rgb * vec3( 1.5, 0.85, 0.42 ) + vec3( 0.06, 0.016, 0.0 ) ) * uGlow * ( 0.6 + 0.4 * sunVis );\n#include <opaque_fragment>");
  };
  m.customProgramCacheKey = () => "coinPile3";
  return m;
};

// ---- motes: additive camera-facing specks, brightest inside the light shafts ----
const motesMat = (u: U) => new THREE.ShaderMaterial({
  uniforms: u,
  vertexShader: /* glsl */ `
    attribute vec4 aP; attribute vec4 aM;
    uniform float uTime; uniform vec3 uSA[ 4 ]; uniform vec3 uSD[ 4 ]; uniform float uSR[ 4 ]; uniform int uSN; uniform float uSize;
    varying vec2 vUv; varying float vK;
    void main() {
      vUv = position.xy + 0.5;
      float ph = aP.w;
      vec3 p = aP.xyz + vec3( sin( uTime * 0.23 + ph * 7.0 ) * 0.35, mod( uTime * ( 0.05 + 0.06 * aM.x ) + ph, 1.0 ) * 0.9 - 0.45, cos( uTime * 0.19 + ph * 5.0 ) * 0.35 );
      float k = uSN > 0 ? 0.0 : 1.0;
      for ( int i = 0; i < 4; i ++ ) {
        if ( i >= uSN ) break;
        vec3 d = p - uSA[ i ]; float t = dot( d, uSD[ i ] ); float q = length( d - uSD[ i ] * t );
        k = max( k, ( 1.0 - smoothstep( uSR[ i ] * 0.55, uSR[ i ], q ) ) * step( 0.0, t ) );
      }
      vK = ( 0.25 + 0.75 * k ) * ( 0.55 + 0.45 * sin( uTime * ( 2.0 + 3.0 * aM.y ) + ph * 13.0 ) ) * aM.z;
      vec4 mv = viewMatrix * vec4( p, 1.0 );
      mv.xy += position.xy * uSize * ( 0.6 + 0.8 * aM.x );
      gl_Position = projectionMatrix * mv;
    }`,
  fragmentShader: /* glsl */ `
    uniform vec3 uCol; varying vec2 vUv; varying float vK;
    void main() { float r = length( vUv - 0.5 ) * 2.0; float a = exp( -r * r * 5.0 ) * ( 1.0 - smoothstep( 0.8, 1.0, r ) ); if ( a * vK < 0.003 ) discard; gl_FragColor = vec4( uCol * a * vK, 1.0 ); }`,
  transparent: true, depthWrite: false, blending: THREE.AdditiveBlending, fog: false,
});

// ======================================================================================================
// CPU COINS (near + hero): poses
// ======================================================================================================
type NearPose = { p: V3; q: THREE.Quaternion; r: number; m: number; col: number; fx?: [number, number, number, number]; sx?: number; sy?: number };
const _x = new THREE.Vector3(), _y = new THREE.Vector3(), _z = new THREE.Vector3(), _m4 = new THREE.Matrix4();
/** orientation with the coin's +y along n and its local x along `right` (projected): the face reads upright to the lens */
const faceQ = (n: THREE.Vector3, right: THREE.Vector3, out = new THREE.Quaternion()) => {
  _y.copy(n).normalize();
  _x.copy(right).addScaledVector(_y, -right.dot(_y));
  if (_x.lengthSq() < 1e-6) _x.set(1, 0, 0).addScaledVector(_y, -_y.x);
  _x.normalize();
  _z.crossVectors(_x, _y);
  _m4.makeBasis(_x, _y, _z);
  return out.setFromRotationMatrix(_m4);
};
const qAxis = (ax: V3 | THREE.Vector3, a: number) => new THREE.Quaternion().setFromAxisAngle(Array.isArray(ax) ? V(ax).normalize() : ax.clone().normalize(), a);
/** "cam" / "up" / a direction -> base orientation */
const baseQ = (face: "cam" | "up" | V3 | undefined, p: V3, cam: CamInfo) => {
  if (face === "up") return faceQ(new THREE.Vector3(0, 1, 0), cam.right);
  if (Array.isArray(face)) return faceQ(V(face), cam.right);
  return faceQ(cam.pos.clone().sub(V(p)), cam.right);
};
const shimmerAt = (s: ShimmerOpts | undefined, t: number): [number, number, number] => {
  if (!s) return [-2, 0, 0];
  const dur = s.dur ?? 0.38, hold = s.hold ?? 0.5, fade = s.fade ?? 0.75, u = (t - s.t0) / dur;
  if (u < 0) return [-2, 0, 0];
  const front = -1.35 + 2.7 * smooth(u);
  const silver = u < 1 ? 1 : 1 - smooth((t - s.t0 - dur - hold) / fade);
  const flash = u < 1.15 ? 1 - smooth((u - 0.85) / 0.3) : 0;
  return [front, silver, flash];
};
const heatAt = (h: HeatOpts | number | undefined, t: number) => {
  if (h === undefined) return 0;
  if (typeof h === "number") return h;
  const u = (t - h.t0) / (h.dur ?? 1.8);
  return u < 0 ? 0 : Math.max(0, 1 - u) ** 1.6;
};

// ======================================================================================================
// THE COIN SYSTEM (one per canvas)
// ======================================================================================================
const NEAR_MAX = 384;
type NearMesh = { mesh: THREE.InstancedMesh; meta: THREE.InstancedBufferAttribute; fx: THREE.InstancedBufferAttribute; n: number };
type HeroSlot = { mesh: THREE.Mesh; u: U; kind: HeroKind };

export class Coins {
  /** everything the coin system draws lives under this group (world.ts adds it to the canvas root) */
  readonly group = new THREE.Group();
  private layers = new Map<string, Layer>();
  private frameNo = 0;
  private near: Record<"token" | "tanka" | "dodeca", NearMesh> | null = null;
  private heroes: HeroSlot[] = [];
  private geo: { fly: THREE.BufferGeometry; heapG: THREE.BufferGeometry; star: THREE.BufferGeometry; quad: THREE.BufferGeometry } | null = null;
  private cam: CamInfo | null = null;
  private camObj: THREE.PerspectiveCamera | null = null;

  /** once per canvas */
  build(kit: Kit) {
    void kit;
    this.geo = { fly: massGeo(24), heapG: massGeo(14), star: starGeo(), quad: new THREE.PlaneGeometry(1, 1) };
    const mk = (geo: THREE.BufferGeometry): NearMesh => {
      const meta = new THREE.InstancedBufferAttribute(new Float32Array(NEAR_MAX * 4), 4), fx = new THREE.InstancedBufferAttribute(new Float32Array(NEAR_MAX * 4), 4);
      meta.setUsage(THREE.DynamicDrawUsage); fx.setUsage(THREE.DynamicDrawUsage);
      geo.setAttribute("aMeta", meta); geo.setAttribute("aFx", fx);
      const mesh = new THREE.InstancedMesh(geo, coinMat("NEAR", { uGlow: { value: 0 } }), NEAR_MAX);
      mesh.instanceMatrix.setUsage(THREE.DynamicDrawUsage);
      mesh.count = 0; mesh.frustumCulled = false; mesh.castShadow = true; mesh.receiveShadow = true;
      this.group.add(mesh);
      return { mesh, meta, fx, n: 0 };
    };
    this.near = { token: mk(tokenGeo()), tanka: mk(tankaGeo(56)), dodeca: mk(tankaGeo(12, true)) };
  }

  // ---------------- per frame ----------------
  /** every frame, after the set and the cast */
  update(fr: CoinFrame) {
    if (!this.geo) this.build({});
    this.frameNo++;
    this.cam = fr.info; this.camObj = fr.cam;
    for (const s of SCRIPTS) if (s.set === fr.set || s.set === "*") s.fn(fr);
    const reqs = CH.get(fr.out) ?? [];
    CH.delete(fr.out);
    for (const nm of Object.values(this.near!)) nm.n = 0;
    for (const h of this.heroes) if (h) h.mesh.visible = false;
    for (const r of reqs) {
      try { this.handle(r, fr); } catch (e) { console.warn("coins.ts: request failed", r.k, e); }
    }
    for (const nm of Object.values(this.near!)) {
      nm.mesh.count = nm.n;
      nm.mesh.instanceMatrix.needsUpdate = true; nm.meta.needsUpdate = true; nm.fx.needsUpdate = true;
      nm.mesh.visible = nm.n > 0;
    }
    // layers not asked for this frame hide; long-unused ones are freed
    for (const [k, L] of this.layers) {
      const on = L.last === this.frameNo;
      L.mesh.visible = on; if (L.hull) L.hull.visible = on; if (L.proxy) L.proxy.visible = on;
      if (!on && this.frameNo - L.last > 90) {
        this.group.remove(L.mesh); if (L.hull) this.group.remove(L.hull); if (L.proxy) this.group.remove(L.proxy);
        L.mesh.geometry.dispose(); this.layers.delete(k);
      }
    }
  }

  /** what this canvas drew this frame: GPU instances (coins + paper + motes), near coins, hero coins, live layers */
  stats() {
    let gpu = 0, live = 0;
    for (const L of this.layers.values()) if (L.mesh.visible) { live++; gpu += (L.mesh.geometry as THREE.InstancedBufferGeometry).instanceCount ?? 0; }
    const near = Object.values(this.near ?? {}).reduce((a, m) => a + m.n, 0), heroes = this.heroes.filter((h) => h && h.mesh.visible).length;
    return { gpu, near, heroes, layers: live };
  }

  private handle(r: Req, fr: CoinFrame) {
    const t = fr.t;
    switch (r.k) {
      case "rain": { const o = r.o as RainOpts; const L = this.flyLayer(keyOf("rain", o), () => rainCoins(o), "FLY"); L.u.uTime.value = t; this.glints(L, fr, o.glints ?? 6, o.d ?? COIN_D.rain); break; }
      case "pour": {
        const o = r.o as PourOpts; const L = this.flyLayer(keyOf("pour", o), () => pourCoins(o), "FLY"); L.u.uTime.value = t;
        if (o.shift) (L.u.uShift.value as THREE.Vector3).set(...o.shift(t)); else (L.u.uShift.value as THREE.Vector3).set(0, 0, 0);
        this.glints(L, fr, o.glints ?? 3, o.d ?? COIN_D.pour);
        break;
      }
      case "paper": { const o = r.o as PaperOpts; const L = this.flyLayer(keyOf("paper", o), () => paperCoins(o), "PAPER"); L.u.uTime.value = t; break; }
      case "heap": this.heapLayer(r.o as HeapOpts, fr); break;
      case "avalanche": this.avalanche(r.o as AvalancheOpts, fr); break;
      case "motes": this.motes(r.o as MotesOpts, fr); break;
      case "flight": this.flight(r.o as FlightOpts, fr); break;
      case "hero": this.hero(r.o as HeroOpts, fr); break;
      case "jingle": this.jingle(r.o as JingleOpts, fr); break;
      case "burst": this.burst(r.o as BurstOpts, fr); break;
      case "deflate": this.deflate(r.o as DeflateOpts, fr); break;
      case "coinAt": this.coinAt(r.o as CoinAtOpts, fr); break;
      case "shed": this.shed(r.o as ShedOpts, fr); break;
    }
  }

  // ---------------- GPU layers ----------------
  private flyLayer(key: string, make: () => FlyI[], mode: "FLY" | "PAPER", hull = true): Layer {
    let L = this.layers.get(key);
    if (!L) {
      const list = make(), u = layerU();
      const geo = instGeo(mode === "PAPER" ? this.geo!.star : this.geo!.fly, list.length, packFly(list));
      const mesh = new THREE.Mesh(geo, coinMat(mode, u));
      mesh.frustumCulled = false; mesh.layers.set(NOINK); mesh.receiveShadow = true; mesh.castShadow = false;
      this.group.add(mesh);
      let hm: THREE.Mesh | null = null;
      if (hull) {
        const mat = hullMat(mode, u); Object.assign(mat.uniforms, u);
        if (mode === "PAPER") { mat.uniforms.uInk.value = 1.6; mat.uniforms.uInkMax.value = 0.09; (mat.uniforms.uInkCol.value as THREE.Color).set("#2a1a26"); }
        hm = new THREE.Mesh(geo, mat); hm.frustumCulled = false; hm.layers.set(NOINK);
        this.group.add(hm);
      }
      L = { key, mesh, hull: hm, u, last: 0, fly: list };
      this.layers.set(key, L);
    }
    L.last = this.frameNo;
    return L;
  }

  private heapLayer(o: HeapOpts, fr: CoinFrame, keyExtra = "") {
    const sd = o.seed ?? 7, d = o.d ?? (o.paper ? COIN_D.paper : COIN_D.heap);
    const area = Math.PI * o.r * Math.hypot(o.r, o.h);
    const n = Math.round(o.count ?? Math.min(18000, (area / (Math.PI * (d / 2) ** 2)) * 1.6));
    const key = keyOf("heap", { p: o.p, r: o.r, h: o.h, sd, d, n, m: o.metal ?? "copper", px: o.proxy !== false, pa: !!o.paper }) + keyExtra;
    let L = this.layers.get(key);
    if (!L) {
      const { attrs, data } = heapCoins(o.r, o.h, sd, n, d, o.metal ?? "copper", !!o.paper);
      const u = layerU(), md = o.paper ? "HEAP_PAPER" : "HEAP";
      const geo = instGeo(o.paper ? this.geo!.star : this.geo!.heapG, n, attrs);
      const mesh = new THREE.Mesh(geo, coinMat(md, u));
      mesh.frustumCulled = false; mesh.layers.set(NOINK); mesh.receiveShadow = true;
      const mat = hullMat(md, u); Object.assign(mat.uniforms, u);
      if (o.paper) { mat.uniforms.uInk.value = 1.6; mat.uniforms.uInkMax.value = 0.09; (mat.uniforms.uInkCol.value as THREE.Color).set("#2a1a26"); }
      const hm = new THREE.Mesh(geo, mat); hm.frustumCulled = false; hm.layers.set(NOINK);
      this.group.add(mesh, hm);
      let px: THREE.Mesh | undefined;
      if (o.proxy !== false) {
        px = new THREE.Mesh(proxyGeo(o.r, o.h, sd), proxyMat(u, o.paper ? paperPileTex() : pileTex()));
        px.castShadow = true; px.receiveShadow = true;
        this.group.add(px);
      }
      L = { key, mesh, hull: hm, u, last: 0, heap: data, proxy: px };
      this.layers.set(key, L);
    }
    L.last = this.frameNo;
    const s = Math.max(0.001, heapScale(o, fr.t));
    (L.u.uC.value as THREE.Vector3).set(...o.p); L.u.uS.value = s; L.u.uTime.value = fr.t; L.u.uGlow.value = o.glow ?? 0;
    if (L.proxy) { L.proxy.position.set(...o.p); L.proxy.scale.setScalar(s); L.proxy.updateMatrixWorld(); }
    // twinkling glints on the visible face
    const ng = o.paper ? 0 : Math.round((o.glints ?? 10) * Math.min(1, s * 1.5));
    const H = L.heap!, cam = fr.info.pos, N = H.birth.length;
    for (let k = 0; k < ng; k++) {
      const per = 0.42, ph = hsh(k, 3), w = Math.floor(fr.t / per + ph), u = fract(fr.t / per + ph);
      const i = Math.floor(hsh(w * 37 + k, sd) * N);
      if (H.birth[i] > s * s) continue;
      const p: V3 = [o.p[0] + H.pts[i * 3] * s, o.p[1] + H.pts[i * 3 + 1] * s, o.p[2] + H.pts[i * 3 + 2] * s];
      const nv = V([H.n[i * 3], H.n[i * 3 + 1], H.n[i * 3 + 2]]);
      if (nv.dot(cam.clone().sub(V(p)).normalize()) < 0.15) continue;
      glint(fr.out, add(p, [H.n[i * 3], H.n[i * 3 + 1], H.n[i * 3 + 2]], d * 0.3), d * (1.6 + 1.4 * hsh(k, w)) * (1 + (o.glow ?? 0) * 0.5), Math.sin(Math.PI * u), { gain: 2.5 + 2 * (o.glow ?? 0) });
    }
    // feed: coins showering onto the summit while it grows
    if (o.feed && typeof o.grow === "object") {
      const gr = o.grow, sf = (tt: number) => growAt(gr, tt);
      const F = this.flyLayer(keyOf("heapFeed", { o: o.p, r: o.r, h: o.h, g: gr, sd }), () => moundRain(sd + 5, o.p, o.r, o.h, sf, gr.t0, gr.t1, 70, null, 0.45, d * 0.9, o.metal, 0.55), "FLY");
      F.u.uTime.value = fr.t;
    }
    return L;
  }

  private avalanche(o: AvalancheOpts, fr: CoinFrame) {
    const dur = o.dur ?? 0.9, r = o.r ?? 0.95, h = o.h ?? 1.2, d = o.d ?? COIN_D.pile, sd = o.seed ?? 21;
    const grow = { t0: o.t0, t1: o.t0 + dur, from: 0.05, ease: "out" as const };
    const ho: HeapOpts = { p: o.p, r, h, grow, d, metal: o.metal ?? "copper", seed: sd, glints: 4, count: Math.round(o.count ?? 2600) };
    if (fr.t >= o.t0 - 0.05) this.heapLayer(ho, fr, "|aval");
    const sf = (tt: number) => growAt(grow, tt);
    const from = o.from ?? null;
    const C = this.flyLayer(keyOf("avalC", { ...o, from }), () => moundRain(sd + 1, o.p, r, h, sf, o.t0 - 0.25, o.t0 + dur * 0.9, (o.count ?? 2600) * 0.22 / dur, from, 0.9, d, o.metal, 0.35), "FLY");
    C.u.uTime.value = fr.t;
    const S = this.flyLayer(keyOf("avalS", o), () => spillCoins(sd + 2, o.p, r, o.t0 + dur * 0.25, o.t0 + dur * 1.2, o.spill ?? 90, d, o.metal), "FLY");
    S.u.uTime.value = fr.t;
    this.glints(C, fr, 4, d);
    if (o.dust !== false) for (let k = 0; k < 3; k++) {
      const a = hsh(k, sd) * TAU;
      puffs(fr.out, [o.p[0] + Math.cos(a) * r * 0.9, o.p[1], o.p[2] + Math.sin(a) * r * 0.9 + 0.2], r * 1.1, fr.t, o.t0 + dur * (0.25 + 0.3 * k), { seed: sd + k, n: 6 });
    }
  }

  private motes(o: MotesOpts, fr: CoinFrame) {
    const key = keyOf("motes", o);
    let L = this.layers.get(key);
    if (!L) {
      const n = o.n ?? 400, aP = new Float32Array(n * 4), aM = new Float32Array(n * 4), sd = o.seed ?? 4;
      for (let i = 0; i < n; i++) {
        aP.set([o.min[0] + hsh(i, sd) * (o.max[0] - o.min[0]), o.min[1] + hsh(i, sd + 1) * (o.max[1] - o.min[1]), o.min[2] + hsh(i, sd + 2) * (o.max[2] - o.min[2]), hsh(i, sd + 3)], i * 4);
        aM.set([hsh(i, sd + 4), hsh(i, sd + 5), 0.6 + 0.8 * hsh(i, sd + 6), 0], i * 4);
      }
      const geo = new THREE.InstancedBufferGeometry();
      geo.index = this.geo!.quad.index!.clone(); geo.setAttribute("position", this.geo!.quad.getAttribute("position").clone());
      geo.setAttribute("aP", new THREE.InstancedBufferAttribute(aP, 4)); geo.setAttribute("aM", new THREE.InstancedBufferAttribute(aM, 4));
      geo.instanceCount = n;
      const sh = o.shafts ?? [];
      const u: U = { uTime: { value: 0 }, uSize: { value: o.size ?? 0.018 }, uCol: { value: new THREE.Vector3(2.4, 2.0, 1.4).multiplyScalar(o.gain ?? 1) },
        uSA: { value: [0, 1, 2, 3].map((i) => V(sh[i]?.a ?? [0, 0, 0])) }, uSD: { value: [0, 1, 2, 3].map((i) => V(sh[i]?.dir ?? [0, -1, 0]).normalize()) },
        uSR: { value: [0, 1, 2, 3].map((i) => sh[i]?.r ?? 1) }, uSN: { value: Math.min(4, sh.length) } };
      const mesh = new THREE.Mesh(geo, motesMat(u));
      mesh.frustumCulled = false; mesh.layers.set(NOINK); mesh.renderOrder = 8;
      this.group.add(mesh);
      L = { key, mesh, hull: null, u, last: 0 };
      this.layers.set(key, L);
    }
    L.last = this.frameNo;
    L.u.uTime.value = fr.t;
  }

  /** sparkle cards on a few falling / landed coins whose face flashes the sun at the lens */
  private glints(L: Layer, fr: CoinFrame, n: number, d: number) {
    const list = L.fly;
    if (!list || !list.length || n <= 0) return;
    const sun = fr.info.sun ?? new THREE.Vector3(0.3, 0.8, 0.2), cam = fr.info.pos;
    const cand = Math.min(list.length, n * 10), win = Math.floor(fr.t / 0.6);
    let shown = 0;
    for (let k = 0; k < cand && shown < n; k++) {
      const i = Math.floor(hsh(win * 131 + k, 7) * list.length);
      const s = flyAt(list[i], fr.t);
      if (!s.on) continue;
      const toCam = cam.clone().sub(V(s.p)).normalize(), hv = toCam.clone().add(sun).normalize();
      const fl = Math.abs(s.n.dot(hv));
      if (fl < 0.9) continue;
      glint(fr.out, s.p, d * (1.5 + 2.5 * (fl - 0.9) * 10), Math.min(1, (fl - 0.9) * 12), { gain: 3 });
      shown++;
    }
  }

  // ---------------- CPU coins ----------------
  private nearPut(c: NearPose) {
    const nm = c.m === 3 ? this.near!.dodeca : c.m === 0 ? this.near!.token : this.near!.tanka;
    if (nm.n >= NEAR_MAX) return;
    const i = nm.n++, ht = HT[c.m];
    _m4.compose(V(c.p), c.q, _x.set(c.r * (c.sx ?? 1), c.r * ht * (c.sy ?? 1), c.r * (c.sx ?? 1)));
    nm.mesh.setMatrixAt(i, _m4);
    nm.meta.setXYZW(i, c.m, c.col, 0, c.col);
    const fx = c.fx ?? [-2, 0, 0, 0];
    nm.fx.setXYZW(i, fx[0], fx[1], fx[2], fx[3]);
  }

  private heroSlot(i: number, kind: HeroKind): HeroSlot {
    while (this.heroes.length <= i) this.heroes.push(null as unknown as HeroSlot);
    let h = this.heroes[i];
    if (!h || h.kind !== kind) {
      if (h) this.group.remove(h.mesh);
      const maps = heroMaps(kind);
      const pal = (a: string, b: string, c: string) => [lin(a), lin(b), lin(c)];
      const P: Record<HeroKind, THREE.Vector3[]> = {
        token: pal("#b06a3b", "#5e2e16", "#f2b27c"), tanka: pal("#c6c4bd", "#6e6a62", "#fbfaf6"), gold: pal("#e2b04a", "#93600f", "#ffeaa8"), rupee20: pal("#c9a457", "#7d5f26", "#f4dc9c"),
      };
      const u: U = {
        uHeight: { value: maps.height }, uDetail: { value: maps.detail }, uShim: { value: new THREE.Vector4(-2, 0, 0, -0.6) }, uHeat: { value: 0 }, uBump: { value: 0.05 },
        uRupee: { value: kind === "rupee20" ? 1 : 0 }, uMeta: { value: new THREE.Vector4(0, 0, 0, 0) }, uGlow: { value: 0 }, uStamp: { value: 1 },
        uPalA: { value: P[kind] }, uPalB: { value: P.tanka }, uPalC: { value: pal("#c6c5bf", "#6f6e68", "#f7f7f3") },
      };
      const mesh = new THREE.Mesh(heroGeo(kind), coinMat("HERO", u));
      mesh.castShadow = true; mesh.receiveShadow = true; mesh.visible = false;
      this.group.add(mesh);
      h = { mesh, u, kind };
      this.heroes[i] = h;
    }
    return h;
  }

  private hero(o: HeroOpts, fr: CoinFrame) {
    const t = fr.t, cam = fr.info, metal = o.metal ?? "copper";
    const kind: HeroKind = metal === "copper" ? "token" : metal === "silver" ? "tanka" : metal === "gold" ? "gold" : "rupee20";
    const h = this.heroSlot(o.slot ?? 0, kind);
    let q: THREE.Quaternion;
    if (o.q) q = o.q.clone();
    else {
      q = baseQ(o.face ?? "cam", o.p, cam);
      const ax = new THREE.Vector3(1, 0, 0).applyQuaternion(q);
      const flip = ((o.flipDeg ?? 0) * Math.PI) / 180 + (o.spin ? o.spin * TAU * t : 0) + ((o.tilt ?? 0) * Math.PI) / 180;
      if (flip) q.premultiply(qAxis(ax, flip));
      if (o.roll) q.multiply(qAxis([0, 1, 0], (o.roll * Math.PI) / 180));
      if (o.back) q.multiply(qAxis([1, 0, 0], Math.PI));
    }
    const r = (o.d ?? COIN_D.hero) / 2, ht = HT[MI[metal]];
    h.mesh.position.set(...o.p); h.mesh.quaternion.copy(q); h.mesh.scale.set(r * (o.sx ?? 1), r * ht * (o.sy ?? 1), r * (o.sx ?? 1));
    h.mesh.visible = true; h.mesh.updateMatrixWorld();
    const [front, silver, flash] = shimmerAt(o.shimmer, t);
    (h.u.uShim.value as THREE.Vector4).set(front, silver, flash * 1.0, o.shimmer?.dir ?? -0.6);
    const heat = heatAt(o.heat, t);
    h.u.uHeat.value = heat; h.u.uGlow.value = o.glow ?? 0;
    h.u.uStamp.value = o.stamp ? easeOut((t - o.stamp.t0) / (o.stamp.dur ?? 0.07)) : 1;
    if (o.stamp && o.stamp.flash !== false) impact(fr.out, o.p, r * 3.2, t, o.stamp.t0);
    (h.u.uMeta.value as THREE.Vector4).set(MI[metal], 0, 0, 0);
    // the "ting": a star on the rim as the sweep finishes
    if (o.shimmer && o.shimmer.ting !== false) {
      const end = o.shimmer.t0 + (o.shimmer.dur ?? 0.38) * 0.82;
      const rimDir = new THREE.Vector3(Math.cos(o.shimmer.dir ?? -0.6), 0, Math.sin(o.shimmer.dir ?? -0.6)).applyQuaternion(q).multiplyScalar(r * 0.78);
      ting(fr.out, add(o.p, [rimDir.x, rimDir.y, rimDir.z]), r * 4.2, t, end, { seed: 3 });
    }
    if (o.shimmer?.energy) energyBurst(fr.out, o.p, t, cam, { t0: o.shimmer.t0 + (o.shimmer.dur ?? 0.38) * 0.35, dur: 0.55, r0: r * 1.08, len: r * 1.25, n: 12, gain: 2.2, seed: 4 });
    if (o.heat !== undefined && typeof o.heat !== "number" && o.heat.steam !== false && heat > 0.08) steam(fr.out, add(o.p, [0, r * 0.4, 0]), r * 3.2, t, { seed: 2, k: Math.min(1, heat * 2.2) });
  }

  private flight(o: FlightOpts, fr: CoinFrame) {
    const t = fr.t;
    const p = flightPos(o, t);
    if (!p) return;
    const metal = o.metal ?? "copper", m = MI[metal], cam = fr.info;
    const v0 = flightV0(o), end = o.end ?? (o.to ? "catch" : "fly");
    const caught = !!(o.to && o.t1 !== undefined && t >= o.t1 && (end === "catch" || end === "land"));
    if (end === "vanish" && o.t1 !== undefined && t > o.t1) return;
    let q: THREE.Quaternion;
    const spin = (o.spin ?? 3) * TAU;
    if (!caught) {
      let ax: THREE.Vector3;
      if (o.axis) ax = V(o.axis).normalize();
      else { const hz = new THREE.Vector3(v0[0], 0, v0[2]); ax = hz.length() > 0.3 * Math.hypot(...v0) ? hz.cross(new THREE.Vector3(0, 1, 0)).normalize() : cam.right.clone(); }
      q = faceQ(cam.pos.clone().sub(V(o.p0)), cam.right);
      q.premultiply(qAxis(ax, spin * (t - o.t0)));
    } else {
      const k = smooth((t - o.t1!) / 0.18);
      const qa = faceQ(cam.pos.clone().sub(V(p)), cam.right), qb = o.catchFace === "up" || end === "land" ? faceQ(new THREE.Vector3(0, 1, 0), cam.right) : qa.clone();
      q = qa.slerp(qb, k);
      const wob = Math.sin((t - o.t1!) * 30) * Math.exp(-(t - o.t1!) * 8) * 0.35;
      q.premultiply(qAxis(cam.right, wob));
    }
    const d = o.d ?? COIN_D.hand;
    if (o.asHero) this.hero({ p, metal, d, q, shimmer: o.shimmer, heat: o.heat, slot: 1 }, fr);
    else {
      const [front, silver, flash] = shimmerAt(o.shimmer, t);
      this.nearPut({ p, q, r: d / 2, m, col: 0, fx: [front, silver, heatAt(o.heat, t), flash] });
    }
    if (!caught && o.trail !== false) {
      const p2 = flightPos(o, Math.max(o.t0, t - (o.trail === "gold" ? 0.12 : 0.09)));
      if (p2) { if (o.trail === "gold") goldTrail(fr.out, p2, p, d * 0.9, t, cam, { gain: 2.4 }); else streak(fr.out, p2, p, d * 0.55, cam, { gain: 1.6 }); }
    }
    if (!caught && o.speed && t - o.t0 < o.speed) {
      const pv = flightPos(o, t + 0.02) ?? p, dv: V3 = [pv[0] - p[0], pv[1] - p[1], pv[2] - p[2]];
      const sx = dv[0] * cam.right.x + dv[1] * cam.right.y + dv[2] * cam.right.z, up = new THREE.Vector3().crossVectors(cam.right, V(p).sub(cam.pos).normalize());
      const sy = dv[0] * up.x + dv[1] * up.y + dv[2] * up.z;
      speedLines(fr.out, p, t, cam, { t0: o.t0, t1: o.t0 + o.speed, size: d * 9, n: 12, ang: Math.atan2(sx, sy), w: d * 0.05, gain: 1.2 });
    }
    if (o.glints !== false && !caught) {
      const n = new THREE.Vector3(0, 1, 0).applyQuaternion(q), hv = cam.pos.clone().sub(V(p)).normalize().add(cam.sun ?? new THREE.Vector3(0, 1, 0)).normalize();
      const fl = Math.abs(n.dot(hv));
      if (fl > 0.86) glint(fr.out, p, d * (2 + 6 * (fl - 0.86)), Math.min(1, (fl - 0.86) * 9), { gain: 3.5 });
    }
  }

  private jingle(o: JingleOpts, fr: CoinFrame) {
    const t = fr.t, n = o.n ?? 6, sd = o.seed ?? 5, d = o.d ?? COIN_D.hand * 0.75, cam = fr.info, spread = o.spread ?? d * 0.9, hz = o.hz ?? 3.2;
    for (let i = 0; i < n; i++) {
      const hh = (k: number) => hsh(i, sd * 7 + k), m = pickMetal(o.metal, hh(1));
      const a = hh(2) * TAU, q0 = Math.sqrt(hh(3)) * spread;
      const act = t >= o.t0 && t <= o.t1;
      const ph = (t - o.t0) * hz + hh(4) * 0.35, hop = act ? Math.abs(Math.sin(Math.PI * ph)) * (o.hop ?? d * 0.9) * (0.6 + 0.6 * hh(5)) : 0;
      const p: V3 = [o.p[0] + Math.cos(a) * q0, o.p[1] + hop + i * d * HT[m] * 0.6, o.p[2] + Math.sin(a) * q0 * 0.6];
      const qq = baseQ(o.face ?? "up", p, cam);
      const tl = act ? Math.sin(TAU * ph * 0.5 + hh(6) * 6) * 0.6 : 0.15 * (hh(7) - 0.5);
      qq.premultiply(qAxis(cam.right, tl)).multiply(qAxis([0, 1, 0], hh(8) * TAU));
      this.nearPut({ p, q: qq, r: d / 2, m, col: hh(9) < 0.5 ? 0 : 2 });
      if (act && hop > (o.hop ?? d * 0.9) * 0.75 && hh(10) < 0.35) glint(fr.out, p, d * 1.6, 0.8, { gain: 3 });
    }
  }

  private burst(o: BurstOpts, fr: CoinFrame) {
    const t = fr.t;
    if (t < o.t0 || (o.until !== undefined && t > o.until)) return;
    const n = o.n ?? 10, sd = o.seed ?? 6, d = o.d ?? COIN_D.hand * 0.8, v = o.v ?? [0, 2.2, 1.2], sp = o.spread ?? 1.0;
    for (let i = 0; i < n; i++) {
      const hh = (k: number) => hsh(i, sd * 9 + k);
      const t0 = o.t0 + hh(1) * 0.12;
      if (t < t0) continue;
      const vi: V3 = [v[0] + (hh(2) - 0.5) * sp, v[1] * (0.7 + 0.5 * hh(3)), v[2] + (hh(4) - 0.5) * sp];
      const fo: FlightOpts = { t0, p0: o.p, v0: vi, spin: (o.spin ?? 2.5) * (0.6 + 0.8 * hh(5)), axis: [hh(6) - 0.5, hh(7) - 0.5, hh(8) - 0.5], metal: (["copper", "silver", "gold", "rupee20"] as Metal[])[pickMetal(o.metal ?? "rupee20", hh(9))], d, trail: false };
      let p = flightPos(fo, t)!;
      let q: THREE.Quaternion;
      if (o.floor !== undefined && p[1] < o.floor) { // landed: lie flat with a wobble
        const tl = (vi[1] + Math.sqrt(vi[1] ** 2 + 2 * G * Math.max(0, o.p[1] - o.floor))) / G, dd = t - t0 - tl;
        p = [o.p[0] + vi[0] * tl, o.floor + (d / 2) * HT[MI[fo.metal!]], o.p[2] + vi[2] * tl];
        q = qAxis([Math.cos(dd * 20), 0, Math.sin(dd * 20)], 0.4 * Math.exp(-dd * 4)).multiply(qAxis([0, 1, 0], hh(10) * TAU));
      } else {
        q = faceQ(fr.info.pos.clone().sub(V(p)), fr.info.right).premultiply(qAxis(fo.axis!, fo.spin! * TAU * (t - t0)));
      }
      this.nearPut({ p, q, r: d / 2, m: MI[fo.metal!], col: hh(11) < 0.5 ? 0 : 2 });
    }
  }

  private deflate(o: DeflateOpts, fr: CoinFrame) {
    const t = fr.t, d0 = o.d ?? COIN_D.hand, metal = o.metal ?? "rupee20", dur = o.dur ?? 0.7, from = o.from ?? 1, to = o.to ?? 0.5;
    // palm bounces before the deflate
    let hop = 0, flip = 0;
    for (const b of o.bounces ?? []) { const u = (t - b) / 0.42; if (u >= 0 && u < 1) { hop = Math.sin(Math.PI * u) * d0 * 1.6; flip = u * TAU; } }
    const u = (t - o.t0) / dur;
    let s = from, sx = 1, sy = 1;
    if (u >= 0) {
      const e = 1 - Math.exp(-4 * Math.max(0, u)) * Math.cos(Math.min(u, 3) * 9);
      s = from + (to - from) * Math.min(1.15, e);
      const wob = Math.exp(-3 * u) * Math.sin(u * 22);
      sx = 1 + 0.22 * wob; sy = 1 - 0.45 * wob;
      if (u < 0.25) { sx *= 1 - 0.12 * Math.sin((u / 0.25) * Math.PI); sy *= 1 + 0.6 * Math.sin((u / 0.25) * Math.PI); }
    }
    const d = d0 * s, p: V3 = [o.p[0], o.p[1] + hop + (d / 2) * HT[MI[metal]] * sy, o.p[2]];
    const q = baseQ(o.face ?? "cam", p, fr.info);
    q.premultiply(qAxis(fr.info.right, ((o.tilt ?? (o.face === "up" ? 0 : -35)) * Math.PI) / 180 + flip));
    this.hero({ p, metal, d, q, sx, sy, slot: 2 }, fr);
    if (o.hiss !== false && u >= 0 && u < 0.9) puffs(fr.out, add(p, [d * 0.45, d * 0.1, 0]), d * 1.2, t, o.t0, { n: 4, seed: 9, dur: 0.6, hiss: true });
  }

  private coinAt(o: CoinAtOpts, fr: CoinFrame) {
    const t = fr.t, metal = o.metal ?? "silver";
    let hop = 0, tl = 0;
    if (o.rattle && t >= o.rattle.t0 && t <= o.rattle.t1) { const ph = (t - o.rattle.t0) * 7 + o.p[0] * 3; hop = Math.abs(Math.sin(Math.PI * ph)) * 0.025; tl = Math.sin(ph * 4) * 0.3; }
    const d = o.d ?? COIN_D.hand, p: V3 = [o.p[0], o.p[1] + hop + (d / 2) * HT[MI[metal]], o.p[2]];
    const q = baseQ(o.face ?? "up", p, fr.info);
    if (o.tilt || tl) q.premultiply(qAxis(fr.info.right, ((o.tilt ?? 0) * Math.PI) / 180 + tl));
    if (o.roll) q.multiply(qAxis([0, 1, 0], (o.roll * Math.PI) / 180));
    if (o.back) q.multiply(qAxis([1, 0, 0], Math.PI));
    this.nearPut({ p, q, r: d / 2, m: MI[metal], col: 0 });
  }

  private shed(o: ShedOpts, fr: CoinFrame) {
    const n = o.n ?? 6, sd = o.seed ?? 8, d = o.d ?? COIN_D.pile;
    for (let i = 0; i < n; i++) {
      const hh = (k: number) => hsh(i, sd * 3 + k), a = hh(1) * TAU, sp = 0.7 + 0.9 * hh(2);
      this.flight({ t0: o.t0 + hh(3) * 0.35, p0: add(o.p, [Math.cos(a) * (o.r ?? 0.12), 0.02, Math.sin(a) * (o.r ?? 0.12) * 0.5]), v0: [Math.cos(a) * sp, 0.6 + 0.8 * hh(4), Math.sin(a) * sp * 0.5],
        spin: 2 + 2 * hh(5), metal: (["copper", "silver", "gold", "rupee20"] as Metal[])[pickMetal(o.metal ?? "copper", hh(6))], d, trail: false, glints: false,
        end: o.floor !== undefined ? "vanish" : "fly", until: o.t0 + 2.5 }, fr);
    }
  }
}

// paper snow and motes are effects too: reachable through the fx2 registry by name
registerFx("paperSnow", (c, p, o) => paperSnow(c.out, { c: p, t0: (o.t0 as number) ?? 0, t1: (o.t1 as number) ?? 5, ...(o as Partial<PaperOpts>) }));
registerFx("motes", (c, p, o) => { const s = (o.size as number) ?? 4; motes(c.out, { min: [p[0] - s, p[1], p[2] - s], max: [p[0] + s, p[1] + s, p[2] + s], ...(o as Partial<MotesOpts>) }); });
