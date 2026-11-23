// SEQ 4 THE FORT (shot 5: golden, the young Sultan; shot 6: sunset, three years later; script lines 11-12). Owner:
// SCENE-C. VISUAL_PLAN §4 + §4b. One continuous camera for both shots (the same keys: the TIME dissolve on "years
// later" blends two renders of the same move):
//   4.1  seam ③ in: copper RAINS out of the sky, the lens tilts down with it onto the young Sultan slumped against his
//        bolster (hope, then a coin bonks his turban: worry) -> time dissolve -> the OLD Sultan (long beard, a pigeon on
//        his turban, a cobweb on the bolster, waist-deep in copper) sighs, his shoulders drop, he SLAPS a big palm onto
//        his forehead; the treasurer stands behind the bolster, arms folded, smug.
//   4.2  "Bring me your copper": the idea lands (the palm drops, eyes pop, a crouch), he RISES in 8 frames (one body:
//        the seat blends into the stance; the pigeon bolts) and marches to the parapet declaring, arms wide; the lens
//        tilts up with his head and backs out over the parapet ahead of him to the low angle against the sky; the
//        three-shot (the herald drumming, the treasurer scurrying round the bolster after him); "real gold and silver":
//        a whip-tilt down into the treasury passage (heaps of gold and silver coins glittering behind the opening
//        doors) and back up as the treasurer faints.
//   4.3  "And the whole country shows up with sacks": the lens rises off the balcony looking down, turns round the
//        vertical over the gate (an image rotation, never a smear) and tips up into the aerial over the plain BEFORE
//        "country": the queue (cotton sacks, head loads, a bullock cart, the horse trader riding his 3D horse, OUR
//        goldsmith with a suspicious pole of six sacks, waving, an evil grin on "sacks") walks toward the lens out of
//        the low sun, long shadows, dust haze, embers; the red-and-white tomb on its lake island on the horizon.
//   4.4  "The copper piles up inside his fort in heaps as tall as hills": the lens rises over the goldsmith looking
//        down, turns round the vertical (clear of the barbican's bastions) and tips up north onto the heaps growing
//        (time-lapse) above the battlements, porters streaming in, workers shovelling, the treasurer tiny on the
//        biggest summit with his ledger; then the lens DIVES at him (a beat on his deadpan face) and tips into the
//        coins at his feet until they fill the frame (seam ④ out).
// Seam handles for the transitions pass: fortSeamCoin / FORT_SEAM_COIN_R (③ in), fortDiveAt (④ out).
import * as THREE from "three";
import { Key, Dof, Kick, Shot, Ease, glide, burst, whipEase, v3, pushK, dolly, runKeys, project, full } from "../camkit";
import { act, special, cardPoint, handWorld, cardEyeWorld } from "./kit";
import type { Put } from "./kit";
import { track, ActKey, Beat, Act, speechBeats, listenBeats } from "./anim";
import { T, crowd, withLoad } from "../tcast";
import type { Char } from "../tcast";
import { FPS, atIn, atE, hh, clamp01, smooth } from "../timing";
import { shotById } from "../shots";
import type { ShotDef } from "../shots";
import type { Stage, CamInfo, Place } from "../cast";
import { q as quant, newStage } from "../cast";
import type { V3, View } from "../sets/types";
import { HEAPS, heapY, queueAt, gateOpen, fortSunAz } from "../sets/fort";
import { rain, heap, flight, hero, burst as coinBurst, heapScale, heapTop } from "../coins";
import type { HeapOpts } from "../coins";
import { ting, embers, haze, glare, dizzy, sweat, puffs, fallDust, speedLines, energyBurst, impact } from "../fx2";
import { horseCue } from "../animals";
import { eyePos, INK } from "../toon";
import { light2D } from "../cast";
import { foreground, matchInto, seamObject } from "../transit";
import { SEAM3 } from "./classroom";
import { Batch } from "../build";
import { Frame } from "../sets/arch";
import { bullockCart } from "../sets/villagespots";
import { zebu } from "../sets/villagelife";

const S5 = shotById(5), S6 = shotById(6);
const F = (s: number) => s * FPS;

// ======================================================================================================
// the words (line 11 / 12): every beat below hangs off these
// ======================================================================================================
const W = {
  three: atIn(11, "Three"), years: atIn(11, "years"), later: atIn(11, "later"), the: atIn(11, "the"), sultan: atIn(11, "Sultan"),
  gives: atIn(11, "gives"), up: atIn(11, "up"), upE: atE(11, 6),
  bring: atIn(11, "Bring"), me: atIn(11, "me"), copper: atIn(11, "copper"), copperE: atE(11, 10), he: atIn(11, "he"), says: atIn(11, "says"),
  and1: atIn(11, "and"), ill: atIn(11, "I'll"), pay: atIn(11, "pay"), you: atIn(11, "you"), in: atIn(11, "in"), real: atIn(11, "real"), gold: atIn(11, "gold"), and2: atIn(11, "and", 2),
  silver: atIn(11, "silver"), silverE: atE(11, -1),
  and3: atIn(12, "And"), whole: atIn(12, "whole"), country: atIn(12, "country"), shows: atIn(12, "shows"), upq: atIn(12, "up"), sacks: atIn(12, "sacks"),
  sacksE: atE(12, 7), the2: atIn(12, "The", 2), copper2: atIn(12, "copper"), piles: atIn(12, "piles"), inside: atIn(12, "inside"), fort: atIn(12, "fort"),
  heaps: atIn(12, "heaps"), tall: atIn(12, "tall"), hills: atIn(12, "hills"), hillsE: atE(12, -1),
};
/** the copper hills grow (time-lapse) from "copper" until "hills", one after another */
const growOf = (i: number): HeapOpts["grow"] => ({ t0: W.copper2 - 0.05 + 0.2 * i, t1: W.hills + 0.15 - 0.1 * i, from: 0.05, ease: "out" });
const heapOpt = (i: number): HeapOpts => ({ ...HEAPS[i], grow: growOf(i), glow: 1, feed: true, glints: 16, seed: 11 + i });
/** 4.2 the old Sultan gets up (between "up" and "Bring"): the idea lands and he crouches (A0, 4 f of anticipation),
 *  rises in 8 frames (R0 .. R1: sit blends into stand), and marches to the parapet (M0 .. M1, on "Bring me your copper") */
const A0 = W.upE - 0.12, R0 = A0 + 4 / FPS, R1 = R0 + 8 / FPS;
const M0 = R1 - 2 / FPS, M1 = M0 + 1.0;

// ======================================================================================================
// where everyone stands (terrace floor y 15.2; outside = +z)
// ======================================================================================================
const TY = 15.2;
/** slumped against the bolster (the set's sultanSlump), his head, his turban top (pings, the pigeon) */
const S0: V3 = [-0.9, TY + 0.06, -0.55], SH: V3 = [-0.9, 16.12, -0.55];
/** at the parapet (the set's sultan mark): feet, head */
const SP: V3 = [-0.65, TY, 2.2], SPH: V3 = [-0.65, 16.9, 2.2];
/** the treasurer: behind the bolster (4.1, smug), then right of the Sultan at the parapet (4.2, faints) */
const TQ: V3 = [-0.8, TY, -2.12], TP: V3 = [0.16, TY, 1.95];
/** the herald with his drum, left of the Sultan in the balcony */
const HP: V3 = [-1.5, TY, 1.95];
const add3 = (a: V3, b: V3, k = 1): V3 => [a[0] + b[0] * k, a[1] + b[1] * k, a[2] + b[2] * k];
const lerp3 = (a: V3, b: V3, k: number): V3 => [a[0] + (b[0] - a[0]) * k, a[1] + (b[1] - a[1]) * k, a[2] + (b[2] - a[2]) * k];

// ---------------- 4.2 the old Sultan's body path (the lens follows the same functions) ----------------
/** progress 0..1 of the march to the parapet: a trapezoid speed profile (ramps of 22 %) */
const marchS = (t: number) => {
  const u = clamp01((t - M0) / (M1 - M0)), r = 0.22, v = 1 / (1 - r);
  if (u < r) return (0.5 * v * u * u) / r;
  if (u > 1 - r) { const w = 1 - u; return 1 - (0.5 * v * w * w) / r; }
  return 0.5 * v * r + v * (u - r);
};
/** his feet: on the bolster's seat, then marching to his mark at the parapet */
const sultanAt = (t: number): V3 => lerp3(S0, SP, marchS(t));
/** the rise 0..1 as the card's body blend runs it (from R0 - LEAD over 8 frames, eased out with a small overshoot) */
const riseK = (t: number) => { const y = clamp01((t - R0 + 2 / FPS) * FPS / 8) - 1; return 1 + 2.25 * y * y * y + 1.25 * y * y; };
/** the march cycle phase from the distance walked (a stride of 0.85 m, two per cycle) */
const marchPhase = (t: number) => quant(((marchS(t) * 2.76) / 1.7) % 1, 16);

// ---------------- the old Sultan's acting (the lens reads his card's eye height off this track) ----------------
/** the facepalm target: his forehead, seated (the arm reaches it; a big palm card is slapped onto it) */
const BROW: V3 = [S0[0] + 0.06, S0[1] + 0.85, S0[2] + 0.05];
const oldK: ActKey[] = [
  { t: 46, a: { mode: "sit", pose: "stand", expr: "sad", lookY: 0.4, nod: 0.24, bend: 3, shrug: 0.08 } },
  { t: W.sultan + 0.04, a: { shrug: 0.6, nod: -0.16, brow: 3, expr: "pained", lookY: -0.3, bend: 0 }, dur: 9 },     // the long inhale
  { t: W.gives, a: { shrug: -0.3, nod: 0.55, bend: 9, brow: -1.5, expr: "sad", lookY: 0.55 }, dur: 13 },           // ... the sigh
  // the facepalm: a big palm SLAPS onto his forehead (eyes screwed shut under it, the head knocked back), then he sags
  { t: W.up - 0.05, a: { pose: "facepalm", reach: { side: 1, at: BROW, amt: 1 }, expr: "hmph", nod: -0.14, bend: 2, shrug: 0.1, tilt: -6 }, dur: 4 },
  { t: W.up + 0.2, a: { nod: 0.16, tilt: 4, expr: "pained", shrug: 0 }, dur: 8 },
  // the idea: the palm comes off, his eyes POP, he crouches to spring (4 f of anticipation)
  { t: A0, a: { pose: "stand", reach: null, expr: "doubletake", nod: -0.12, bend: 14, squash: 0.1, shrug: 0.2, brow: 6, tilt: 0, lookY: -0.2, lookAt: "cam" }, dur: 4 },
  // the rise: ONE body, the seat blends into the stance over 8 frames, fists up, a stretch
  { t: R0, a: { mode: "stand", pose: "cheer", expr: "grin", bend: -5, squash: -0.07, shrug: 0, nod: -0.25, brow: 5 }, dur: 8 },
  // the march to the parapet, declaring (lip sync), arms wide; he halts at his mark on "he says"
  { t: M0, a: { mode: "march", pose: "announce", expr: "talk_smile", talk: true, bend: 0, squash: 0, nod: -0.05, brow: 3 }, dur: 6 },
  { t: W.copper, a: { expr: "grin", tilt: -4 } },
  { t: W.copperE + 0.06, a: { talk: false, expr: "smug", nod: -0.22, tilt: 5, lookAt: "cam" }, dur: 7 },             // "...he says"
  { t: M1 - 0.08, a: { mode: "stand" }, dur: 5 },
  { t: W.and1, a: { talk: true, expr: "talk_smile", nod: 0, tilt: 0 } },
  { t: W.pay - 0.04, a: { pose: "point", side: 1, expr: "talk_smile", tilt: -3, lookAt: [0.2, 4, 0.5] }, dur: 7 },   // ... points down at the treasury
  { t: W.real - 0.05, a: { pose: "announce", expr: "laugh", tilt: 3, lookAt: "cam", brow: 4 }, dur: 6 },
  { t: W.silver, a: { expr: "proud", brow: 2 } },
  { t: W.silverE + 0.04, a: { talk: false, expr: "proud", lookAt: [2, 2, 60], nod: 0.1 }, dur: 8 },
];
const oldB: Beat[] = [
  { t: W.up - 0.02, kind: "jolt", amp: 0.8 }, { t: W.up + 0.3, kind: "headShake", amp: 0.5, dur: 16 },
  { t: R1 - 0.03, kind: "squash", amp: 0.7 }, { t: M1 - 0.03, kind: "squash", amp: 0.9 },
  ...speechBeats(W.bring, W.copperE, 1.25, 4), ...speechBeats(W.and1, W.silverE, 1.3, 5),
  { t: W.says, kind: "nod", amp: -0.8 }, { t: W.gold, kind: "browLift", amp: 1.2 }, { t: W.silver, kind: "hop", amp: 0.5 },
];

/** the lens's view of his eyes: his card's own eye height (idle, lip sync and the march bob off, so nothing shakes the
 *  lens), averaged over 9 frames; x / z from his feet */
const REF_CAM: CamInfo = { pos: new THREE.Vector3(-0.3, 16.6, 7), right: new THREE.Vector3(1, 0, 0) };
const eyeYMemo = new Map<number, number>();
const cardEyeY = (t: number) => {
  const key = Math.round(t * FPS * 4);
  let y = eyeYMemo.get(key);
  if (y === undefined) {
    const a = track(t, oldK, {}, oldB);
    const pl = act(newStage(), REF_CAM, t, { who: T.sultanOld, p: sultanAt(t), a: { ...a, talk: false, mode: a.mode === "march" ? "stand" : a.mode }, idle: "none" });
    y = cardEyeWorld(REF_CAM, pl, 1).c[1];
    eyeYMemo.set(key, y);
  }
  return y;
};
const sultanEyes = (t: number): V3 => { const f = sultanAt(t); let y = 0; for (let d = -4; d <= 4; d++) y += cardEyeY(t + d / FPS); return [f[0] + 0.02, y / 9, f[2]]; };


// ======================================================================================================
// camera maths: framings by composition (put point P at x %, y % of the frame), rails, whips by explicit yaw
// ======================================================================================================
/** the framing from lens `pos` that puts world point P at (sx %, sy %) of the 9:16 frame (from the top-left) */
const aimAt = (pos: V3, fov: number, P: V3, sx: number, sy: number, dist = 5, roll = 0): View => {
  let yaw = Math.atan2(P[0] - pos[0], P[2] - pos[2]), pit = Math.atan2(P[1] - pos[1], Math.hypot(P[0] - pos[0], P[2] - pos[2]));
  const lk = (y: number, p: number): V3 => [pos[0] + dist * Math.cos(p) * Math.sin(y), pos[1] + dist * Math.sin(p), pos[2] + dist * Math.cos(p) * Math.cos(y)];
  const sc = (y: number, p: number) => { const r = project({ pos, look: lk(y, p), fov, roll }, P); return [(r.x + 1) * 50, (1 - r.y) * 50]; };
  for (let i = 0; i < 30; i++) {
    const e = 1e-4, [x0, y0] = sc(yaw, pit), [x1, y1] = sc(yaw + e, pit), [x2, y2] = sc(yaw, pit + e);
    const a = (x1 - x0) / e, b = (x2 - x0) / e, c = (y1 - y0) / e, d = (y2 - y0) / e, det = a * d - b * c;
    if (Math.abs(det) < 1e-9) break;
    const ex = sx - x0, ey = sy - y0;
    yaw += (d * ex - b * ey) / det; pit += (-c * ex + a * ey) / det;
  }
  return { pos, look: lk(yaw, pit), fov, roll };
};
const bez = (a: V3, b: V3, c: V3, d: V3, u: number): V3 => {
  const s = 1 - u, k0 = s * s * s, k1 = 3 * s * s * u, k2 = 3 * s * u * u, k3 = u * u * u;
  return [a[0] * k0 + b[0] * k1 + c[0] * k2 + d[0] * k3, a[1] * k0 + b[1] * k1 + c[1] * k2 + d[1] * k3, a[2] * k0 + b[2] * k1 + c[2] * k2 + d[2] * k3];
};
/** a view with a creeping push-in from f0 (rate per frame, pre-rolled so it never starts from a stop) */
const creep = (v: View, f0: number, rate = 0.0018) => (f: number): Shot => dolly(v.pos, v.look, pushK(f, f0, rate), { fov: v.fov ?? 40, roll: v.roll ?? 0 });
const D2R = Math.PI / 180;
/** ease-in-out with an adjustable shape */
const inOut = (p: number): Ease => (u) => { const x = clamp01(u); return x < 0.5 ? 0.5 * (2 * x) ** p : 1 - 0.5 * (2 - 2 * x) ** p; };

// ---------------- 4.1: the rain from the sky down onto the slumped Sultan ----------------
const F_RAIN0 = F(W.three) - 22;                         // ~1384: lens up in the falling copper
const RAIN_UP: View = { pos: [0.2, 16.45, 2.05], look: [-0.62, 21.4, -0.9], fov: 50 };
/** the two-shot: the Sultan slumped (head 40 % / 47 %), the treasurer behind the bolster above him */
const C41 = aimAt([0.05, 17.15, 2.78], 41, SH, 40, 47);
// SEAM 3 (TRANSITIONS pass): the tilt down starts before the fall-match dissolve (the lens is already moving at it)
const F_TILT = S5.a - 6, TILT_DUR = 24;
/** the two-shot hold: the designed creep, plus a gentle push through the TIME dissolve (S6.a +-9 f) so it never runs
 *  over a still frame (TRANSITIONS pass) */
const timePush = (f: number): Shot => dolly(C41.pos, C41.look, pushK(f, F_TILT + TILT_DUR, 0.0016) * pushK(f, S6.a - 18, 0, 0.0042, 44, 0), { fov: C41.fov ?? 40, roll: C41.roll ?? 0 });
// ---------------- 4.2: up with his head as he rises, back out ahead of his march; the three-shot; the doors ----------------
/** his eyes at his mark at the parapet (the march's end) */
const EYE_SP: V3 = [SP[0] + 0.02, SP[1] + 1.49, SP[2]];
/** the low angle just above the coping as he arrives: his eyes at 40 %, the sunset sky behind his head */
const C42 = aimAt([-0.6, 15.95, 6.55], 35, EYE_SP, 46, 40, 4.4);
/** the follow takes over right after the time dissolve (S6.a + 10 f, outside its window) */
const F_FOL = S6.a + 11;
/** the two-shot lens when the follow takes over, and where his eyes sit in it (the follow starts from there: no jump) */
const FOL0 = full(timePush(F_FOL));
const EYE0 = ((): [number, number] => { const r = project(FOL0, sultanEyes(F_FOL / FPS)); return [(r.x + 1) * 50, (1 - r.y) * 50]; })();
/** the follow: the two-shot's slow push carries on until he rises (the aim lifts his eyes from 51 % to 46 %, clear of
 *  the caption band; the lens dips a hair so the treasurer's turban stays in frame); the lens then lifts a little with his rise (a tilt that keeps his
 *  head) and backs out over the parapet, sinking to the coping while he marches at it; his eyes ride up to 40 % */
const followRise = (f: number): Shot => {
  const t = f / FPS, e = marchS(t), r = riseK(t), k = smooth((t - R0) / (M0 + 0.35 - R0)), k0 = smooth((f - F_FOL) / 14);
  const base = add3(full(timePush(Math.min(f, F(R0)))).pos, [0, -0.08, 0.06], k0), P1 = add3(base, [0, 0.22, 0.12]);
  const pos = add3(lerp3(base, P1, r), bez([0, 0, 0], [-0.15, 0.05, 1.5], v3.sub(add3(C42.pos, [0.08, 0.45, -1.3]), P1), v3.sub(C42.pos, P1), e));
  const E = sultanEyes(t);
  const sx = EYE0[0] + (46 - EYE0[0]) * smooth(e * 1.2), sy = EYE0[1] + (46 - EYE0[1]) * k0 + (40 - 46) * k;
  return aimAt(pos, (FOL0.fov ?? 41) + (35 - (FOL0.fov ?? 41)) * e, E, sx, sy, v3.len(v3.sub(E, pos)));
};
/** "...he says": out to the three-shot as he plants his feet (the herald drumming left, the treasurer arriving right) */
const C42W = aimAt([-0.68, 16.0, 7.6], 42, [-0.6, 16.66, 2.12], 49, 39, 5.5);
const F_WIDE = F(M1) - 6;
/** the whip-tilt INTO the treasury: back and low enough that the lens looks under the arch, down the passage, at the
 *  heaps of gold and silver behind the opening doors */
const DOORS = aimAt([-0.3, 12.4, 14.8], 42, [0, 0.9, -2.9], 50, 52, 21);
const F_DOWN = F(W.in) - 2, F_BACK = F(W.and2) - 6;
/** back up on the Sultan and the treasurer as he topples (both pairs of eyes at 39 %) */
const C42B = aimAt([-0.35, 15.95, 7.35], 40, lerp3(EYE_SP, [0.15, 16.57, 1.98], 0.45), 52, 39, 5.2);
// ---------------- 4.3: off the balcony, the whip onto the plain, the fly-down along the queue into the low sun ----------------
/** a lens rail whose AIM turns by direction (slerp from framing a's view to framing b's, distance blended): a near
 *  look point and a far one never lerp through the lens */
const rail2 = (o: { pos: [V3, V3, V3, V3]; a: View; b: View; f0: number; dur: number; ease?: Ease; lookEase?: Ease; roll?: (u: number) => number; drift?: (f: number) => V3 }) => (f: number): Shot => {
  const x = (f - o.f0) / Math.max(1, o.dur), u = (o.ease ?? glide)(x), ul = (o.lookEase ?? o.ease ?? glide)(x), dr = o.drift?.(f) ?? [0, 0, 0];
  const pos = add3(bez(...o.pos, u), dr), dA = v3.sub(o.a.look, o.a.pos), dB = v3.sub(o.b.look, o.b.pos);
  const dir = v3.slerp(v3.norm(dA), v3.norm(dB), clamp01(ul)), L = v3.len(dA) + (v3.len(dB) - v3.len(dA)) * clamp01(ul);
  return { pos, look: add3(pos, v3.mul(dir, L)), fov: (o.a.fov ?? 40) + ((o.b.fov ?? 40) - (o.a.fov ?? 40)) * u, roll: o.roll ? o.roll(u) : 0 };
};
/** yaw (atan2(x, z)), pitch and length of a framing's aim */
const aimOf = (v: { pos: V3; look: V3 }) => { const d = v3.sub(v.look, v.pos); return { yaw: Math.atan2(d[0], d[2]), pitch: Math.atan2(d[1], Math.hypot(d[0], d[2])), L: v3.len(d) }; };
/** a DRONE TURN between two framings that face opposite ways (no whip): the lens rises off A tipping down (rise),
 *  turns round the vertical while it looks almost straight down (spin: near the nadir a yaw is an image ROTATION, never
 *  a smear), then tips up into B (land). Aim by explicit yaw (increasing for via +1) and pitch; the lens on two Bezier
 *  legs (A -> top mostly straight up, top -> B). Phases in frames from f0 (rise and land must not overlap). */
type DroneOpts = { a: Shot; b: Shot; f0: number; top: V3; pitchTop: number; Ltop: number; fovTop: number; rise: [number, number]; spin: [number, number]; land: [number, number]; via: 1 | -1; bank?: number };
const drone = (o: DroneOpts) => {
  const A = aimOf(o.a), B = aimOf(o.b), pt = o.pitchTop * D2R, dy = o.top[1] - o.a.pos[1], dyb = o.top[1] - o.b.pos[1];
  let yB = B.yaw;
  while (o.via > 0 ? yB < A.yaw : yB > A.yaw) yB += o.via * 2 * Math.PI;
  return (f: number): Shot => {
    const x = f - o.f0, ph = (p: [number, number]) => smooth((x - p[0]) / (p[1] - p[0]));
    const ur = ph(o.rise), us = ph(o.spin), ul = ph(o.land), up = x < o.land[0];
    const yaw = A.yaw + (yB - A.yaw) * us;
    const pitch = up ? A.pitch + (pt - A.pitch) * ur : pt + (B.pitch - pt) * ul;
    const pos = up ? bez(o.a.pos, add3(o.a.pos, [0, 0.22 * dy, 0]), add3(o.top, [0, -0.3 * dy, 0]), o.top, ur)
      : bez(o.top, add3(o.top, v3.mul(v3.sub(o.b.pos, o.top), 0.35)), add3(o.b.pos, [0, 0.3 * dyb, 0]), o.b.pos, ul);
    const L = up ? A.L + (o.Ltop - A.L) * ur : o.Ltop + (B.L - o.Ltop) * ul;
    const fov = up ? (o.a.fov ?? 40) + (o.fovTop - (o.a.fov ?? 40)) * ur : o.fovTop + ((o.b.fov ?? 40) - o.fovTop) * ul;
    return { pos, look: add3(pos, [L * Math.cos(pitch) * Math.sin(yaw), L * Math.sin(pitch), L * Math.cos(pitch) * Math.cos(yaw)]), fov, roll: (o.bank ?? 0) * D2R * Math.sin(Math.PI * us) };
  };
};
/** back on the Sultan and the treasurer after the doors (the base of the drone turn below) */
const backOn = creep(C42B, F_BACK, 0.0018);
/** "And the whole country...": as the treasurer keels over, the drone eases up off the balcony looking down at him,
 *  turns round over the gate and tips up into the aerial BEFORE "country": over the barbican, the sun low on the left,
 *  the red-and-white tomb right of centre */
const AIR0: View = { pos: [-0.6, 22.6, 15.5], look: [-22, 4, 95], fov: 48 };
const F_D1 = F(W.silver);
const droneUp1 = drone({ a: full(backOn(F_D1)), b: AIR0, f0: F_D1, top: [-0.4, 31, 14], pitchTop: -74, Ltop: 30, fovTop: 54, rise: [0, 14], spin: [10, 21], land: [18, 28], via: 1, bank: -4 });
const F_AIR = F_D1 + 28;
const airDrift = creep(AIR0, F_AIR, 0.0009);
/** the head of the queue, low: OUR goldsmith with his pole of sacks just right of centre (face at 40 %), the horse
 *  trader riding up behind him on the left, the queue snaking back into the glare (landed BEFORE "sacks") */
const Q_LOW = aimAt([1.5, 3.0, 38.8], 48, [0.9, 1.62, 46], 60, 40, 9);
const F_FLY = F(W.shows) - 6, FLY_DUR = 28;
const W_END = full(airDrift(F_FLY));
const flyOut = rail2({
  pos: [W_END.pos, add3(W_END.pos, [0, 0.5, 9]), add3(Q_LOW.pos, [0, 7, -9]), Q_LOW.pos], a: W_END, b: Q_LOW,
  f0: F_FLY, dur: FLY_DUR, ease: burst(0.3), lookEase: burst(0.34), roll: (u) => -4 * D2R * Math.sin(Math.PI * Math.min(1, u * 1.15)),
  drift: (f) => [0, -0.004 * Math.max(0, f - F_FLY - FLY_DUR), 0.035 * Math.max(0, f - F_FLY - FLY_DUR)],
});
// ---------------- 4.4: the drone up off the goldsmith, round, onto the hills over the battlements; the dive ----------------
/** from outside the gate, high: the big heap (the treasurer's) right of centre, the third behind, the battlements below */
const HEAPV2 = aimAt([8, 29.5, 29], 40, [13, 19, -58], 50, 48, 90);
/** the drone's landing over the barbican bastion: the courtyard inside the gate, the heaps rising above centre */
const HEAPV = aimAt([4, 26, 35], 46, [9, 9, -48], 50, 50, 85);
/** right after his grin on "sacks": up off him looking down (the queue streaming to the gate below), round the other
 *  way, clear of the barbican's bastions (the lens stays on the road's axis until it is above them), and up onto the
 *  heaps as "copper piles" lands */
const F_D2 = F(W.sacks);
const droneUp2 = drone({ a: full(flyOut(F_D2)), b: HEAPV, f0: F_D2, top: [0.3, 27, 35.5], pitchTop: -76, Ltop: 28, fovTop: 54, rise: [0, 13], spin: [9, 20], land: [17, 26], via: -1, bank: 4 });
const F_RISE = F_D2 + 26, F_DIVE = F(W.tall) + 2, RISE_DUR = F_DIVE + 4 - F_RISE;
const rise = rail2({ pos: [HEAPV.pos, add3(HEAPV.pos, [-0.3, 1.8, -1.6]), add3(HEAPV2.pos, [0.3, -1.6, 1.5]), HEAPV2.pos], a: HEAPV, b: HEAPV2, f0: F_RISE, dur: RISE_DUR, ease: glide });
/** the treasurer's head on the big heap's summit (he rides it up as it grows) */
const H2 = HEAPS[1];
const treasTop = (t: number): V3 => { const tp = heapTop({ ...H2, grow: growOf(1) }, t); return [tp[0] - 0.4, tp[1] + 0.82, tp[2] + 0.5]; };
/** seam ④ (out): the coins at the treasurer's feet the lens finally dives into (world point at frame f) */
export const fortDiveAt = (f: number): V3 => { const h = treasTop(f / FPS); return [h[0] - 0.55, h[1] - 1.25, h[2] + 1.6]; };
/** the dive: an exponential rush (steady zoom rate) at the treasurer, a beat on his deadpan face, then the lens tips down
 *  into the coins at his feet until they fill the frame */
// SEAM 4 (TRANSITIONS pass): the dive fills the frame with coins BEFORE the fill-match dissolve and keeps pushing into
// them through it (rush 16 f, a 2 f beat on his face, the tip-down 13 f, then a slow push)
const DIVE_DUR = 16, TIP0 = DIVE_DUR + 2, TIP_DUR = 13;
const dive = (f: number): Shot => {
  const R0 = full(rise(F_DIVE)), t = f / FPS, T = treasTop(t), x = clamp01((f - F_DIVE) / DIVE_DUR);
  const d0 = v3.len(v3.sub(R0.pos, T)), d1 = 2.4, k = x < 0.2 ? (x * x) / 0.4 : x - 0.1;
  const d = d0 * Math.exp(Math.log(d1 / d0) * Math.min(1, k / 0.9));
  const dir0 = v3.norm(v3.sub(R0.pos, T)), dir1 = v3.norm([dir0[0], dir0[1] * 0.4 + 0.12, dir0[2]]);
  let pos = v3.add(T, v3.mul(v3.slerp(dir0, dir1, smooth(x)), d));
  let look = v3.lerp(v3.add(R0.pos, v3.mul(v3.norm(v3.sub(R0.look, R0.pos)), d0)), add3(T, [0, -0.2, 0]), smooth(x * 1.6));
  // after the beat on his face: tip down and push into the coins at his feet
  const y = clamp01((f - F_DIVE - TIP0) / TIP_DUR), dv = fortDiveAt(f);
  const near = 0.75 * Math.exp(-0.022 * Math.max(0, f - F_DIVE - TIP0 - TIP_DUR));   // keeps pushing into the coins
  if (y > 0) { const e = smooth(y); pos = v3.lerp(pos, v3.add(dv, v3.mul(v3.norm(v3.sub(pos, dv)), near)), e * e); look = v3.lerp(look, dv, smooth(y * 1.4)); }
  return { pos, look, fov: 40 - 4 * smooth(x) + 6 * smooth(y), roll: 4 * D2R * smooth(x) - 8 * D2R * smooth(y) };
};

// ---------------- the seam objects, for the transitions pass ----------------
/** seam ③ (in): big copper coins falling close in front of the lens as it tilts down with them (slow, paper-star
 *  gravity); NEAR[0] is the matched one (exported). Each: drop point, landing point on the terrace, start time. */
const G_NEAR = 4.2;
const NEAR: { p0: V3; to: V3; t0: number }[] = [
  { p0: [-0.06, 22.6, 1.0], to: [-0.1, TY + 0.03, 0.95], t0: 45.52 },
  { p0: [0.45, 22.2, 0.6], to: [0.5, TY + 0.03, 0.55], t0: 45.62 },
  { p0: [-0.55, 22.9, 0.7], to: [-0.6, TY + 0.03, 0.65], t0: 45.75 },
  { p0: [0.1, 23.3, 0.2], to: [0.12, TY + 0.03, 0.18], t0: 45.95 },
  { p0: [-0.3, 22.4, 1.35], to: [-0.32, TY + 0.03, 1.3], t0: 46.1 },
  { p0: [0.7, 23.0, 1.1], to: [0.72, TY + 0.03, 1.05], t0: 46.3 },
];
const nearT1 = (n: (typeof NEAR)[number]) => n.t0 + Math.sqrt((2 * (n.p0[1] - n.to[1])) / G_NEAR);
/** the matched falling coin of seam ③ (world point at film frame f) and its radius */
export const fortSeamCoin = (f: number): V3 => {
  const n = NEAR[0], t = Math.min(f / FPS, nearT1(n)) - n.t0;
  return t < 0 ? n.p0 : [n.p0[0] + (n.to[0] - n.p0[0]) * (t / (nearT1(n) - n.t0)), n.p0[1] - 0.5 * G_NEAR * t * t, n.p0[2] + (n.to[2] - n.p0[2]) * (t / (nearT1(n) - n.t0))];
};
export const FORT_SEAM_COIN_R = 0.07;
// SEAM 3 (TRANSITIONS pass): falling paper stars -> falling copper. Object solve: this lens is left alone and the
// matched coin is drawn exactly under the classroom's hero star (same screen spot and size), then falls on.
matchInto(5, { kind: "fall", from: (f) => SEAM3.at(f), fromR: SEAM3.r, toR: FORT_SEAM_COIN_R, g: G_NEAR });
// the same-set TIME dissolve on "years later": the incoming lens is the outgoing one (both shots share KEYS)
matchInto(6, { kind: "time" });

const KEYS: Key[] = [
  { f: F_RAIN0, s: creep(RAIN_UP, F_RAIN0, -0.0012) },                                           // up in the falling copper
  { f: F_TILT, dur: TILT_DUR, path: "turn", ease: inOut(1.6), s: timePush }, // ... tilt down with it (seam 3), pushing through the time dissolve
  { f: F_FOL, dur: 4, ease: glide, s: followRise },                                                // up with his rise, back out ahead of his march
  { f: F_WIDE, dur: 18, ease: glide, s: creep(C42W, F_WIDE + 18, 0.0012) },                       // "he says": the three-shot
  { f: F_DOWN, dur: 8, path: "turn", ease: whipEase(0.3), s: creep(DOORS, F_DOWN + 8, 0.006) },   // whip-tilt into the treasury
  { f: F_BACK, dur: 9, path: "turn", ease: whipEase(0.3), s: backOn },                             // ... and back up
  { f: F_D1, dur: 1, s: droneUp1 },                                                                // up, round over the gate, into the aerial
  { f: F_AIR, dur: 1, s: airDrift },                                                               // the whole country
  { f: F_FLY, dur: 2, s: flyOut },                                                                 // down along the queue
  { f: F_D2, dur: 1, s: droneUp2 },                                                                // up off the goldsmith, round, onto the hills
  { f: F_RISE, dur: 3, s: rise },                                                                  // the hills top the walls
  { f: F_DIVE, dur: 3, s: dive },                                                                  // into the heap
];
/** the frozen camera-relative sun of a shot: low in the south (+z) beyond the queue (fort.ts fortSunAz), measured
 *  from the mean view direction exactly as world.ts does (camAt every 3 frames over the shot) */
const sunFor = (a: number, b: number, el?: number) => {
  let x = 0, z = 0;
  for (let f = a; f < b; f += 3) { const c = runKeys(KEYS, f), dx = c.look[0] - c.pos[0], dz = c.look[2] - c.pos[2], n = Math.hypot(dx, dz) || 1; x += dx / n; z += dz / n; }
  return { az: fortSunAz(x, z), ...(el !== undefined ? { el } : {}) };
};
export const CAMS: Record<number, Key[]> = {
  5: [{ ...KEYS[0], sun: sunFor(S5.a, S5.b, 11) }, ...KEYS.slice(1)],
  6: [{ ...KEYS[0], sun: sunFor(S6.a, S6.b, 5.5) }, ...KEYS.slice(1)],
};
export const DOF: Dof[] = [
  { f: F_RAIN0, cInf: 4 },
  { f: F_TILT + 10, dur: 16, cInf: 11 },
  { f: F_FOL, dur: 14, cInf: 7 },
  { f: F_DOWN, dur: 6, cInf: 3 },
  { f: F_BACK, dur: 8, cInf: 7 },
  { f: F_D1, dur: 10, cInf: 1 },
  { f: F_FLY + 10, dur: 20, cInf: 0 },
  { f: F_DIVE + 6, dur: 18, cInf: 9 },
];
export const KICKS: Kick[] = [[M1 - 0.03, 0.35], [W.silver + 0.39, 0.55]];   // he stamps to a halt at the parapet; the treasurer hits the floor

// ======================================================================================================
// acting
// ======================================================================================================
/** three coins that bonk the young Sultan's turban, on the words (each falls from the rain and bounces off) */
const BONKS = [W.later + 0.22, W.later + 0.42, W.later + 0.62];
const youngK: ActKey[] = [
  { t: F_RAIN0 / FPS, a: { mode: "sit", pose: "offer", expr: "awe", lookY: -0.95, nod: -0.32, brow: 3.5, look: 0.08, tilt: -4 } },
  { t: W.three, a: { expr: "grin", brow: 5, tilt: 4 }, dur: 5 },                                           // hope: money from the sky!
  { t: W.years, a: { expr: "laugh", tilt: -3, lookY: -0.8 }, dur: 5 },
  { t: BONKS[0], a: { expr: "shock", lookY: -0.75, pose: "stand", brow: 4 }, snap: true },               // bonk
  { t: BONKS[0] + 0.14, a: { expr: "nervous", lookY: -0.5, look: -0.3, shrug: 0.45, tilt: -6, brow: -1 }, dur: 5 }, // worry
  { t: BONKS[2] + 0.05, a: { look: 0.4, lookY: -0.6 }, dur: 3 },
  { t: W.the - 0.12, a: { expr: "sad", look: 0, lookY: 0.15, shrug: 0.25, nod: 0.18, tilt: 0 }, dur: 9 },
];
const youngB: Beat[] = [...BONKS.map((t, i): Beat => ({ t: t + 0.03, kind: "jolt", amp: 1.2 - 0.2 * i })), { t: W.three, kind: "hop", amp: 0.3 }, { t: W.years, kind: "nod", amp: 0.8 }];

const FAINT_T = W.silver - 0.03;
/** shot 5 (three years earlier): behind the bolster with his ledger, deadpan at the raining copper, a scoff at the bonk */
const treasK5: ActKey[] = [
  { t: 45, a: { pose: "hold", hold: "ledger", expr: "deadpan", lookY: -0.65, look: 0.25 } },
  { t: W.three, a: { look: -0.2, lookY: -0.4 }, dur: 5 },
  { t: BONKS[0] + 0.05, a: { expr: "scoff", lookAt: SH }, dur: 6 },
  { t: BONKS[2], a: { expr: "deadpan", tilt: 6 }, dur: 8 },
];
const treasB5: Beat[] = [{ t: BONKS[0] + 0.1, kind: "eyeroll", amp: 1 }, { t: BONKS[2] + 0.1, kind: "headShake", amp: 0.5 }];
/** shot 6: he scurries after the Sultan, round the bolster's end (never through it), to his place at the parapet */
const TREAS_WALK0 = R1 - 0.05, TREAS_WALK1 = TREAS_WALK0 + 1.4;
const TREAS_PATH: V3[] = [TQ, [0.55, TY, -1.98], [0.5, TY, 0.3], TP];
const TREAS_LEN = TREAS_PATH.slice(1).reduce((s, p, i) => s + Math.hypot(p[0] - TREAS_PATH[i][0], p[2] - TREAS_PATH[i][2]), 0);
const treasAt = (t: number): V3 => {
  const u = clamp01((t - TREAS_WALK0) / (TREAS_WALK1 - TREAS_WALK0)), e = u * u * (3 - 2 * u);
  let d = e * TREAS_LEN;
  for (let i = 1; i < TREAS_PATH.length; i++) {
    const a = TREAS_PATH[i - 1], b = TREAS_PATH[i], L = Math.hypot(b[0] - a[0], b[2] - a[2]);
    if (d <= L || i === TREAS_PATH.length - 1) return lerp3(a, b, Math.min(1, d / L));
    d -= L;
  }
  return TP;
};
/** shot 6 (three years later, same spot): arms folded, smug, he watches the Sultan give up; then the parapet, the faint */
const treasK: ActKey[] = [
  { t: 46, a: { pose: "fold", hold: null, expr: "smug", lookAt: SH, tilt: 5 } },
  { t: W.gives + 0.05, a: { expr: "smile_closed", tilt: 8, nod: 0.1 }, dur: 8 },
  { t: W.up + 0.1, a: { expr: "smug", tilt: 3 } },
  // the Sultan springs up: a jolt, then he scurries after him round the bolster
  { t: R0 + 0.02, a: { expr: "shock", lookAt: "cam", pose: "stand", tilt: 0 }, snap: true },
  { t: TREAS_WALK0, a: { mode: "stroll", expr: "nervous" } },
  { t: TREAS_WALK1, a: { mode: "stand", pose: "fold", expr: "deadpan", lookAt: SPH } },
  { t: W.he, a: { expr: "scoff", tilt: -4 }, dur: 5 },
  { t: W.pay - 0.03, a: { expr: "shock", pose: "stand", tilt: 0, lookAt: SPH }, snap: true },
  { t: W.you + 0.02, a: { expr: "nervous", lookAt: [0, 4, 0.5] }, dur: 5 },
  { t: W.gold, a: { expr: "faint", pose: "stiff" }, dur: 3 },
];
const treasB: Beat[] = [
  { t: W.gives + 0.1, kind: "nod", amp: 0.9 }, { t: W.up + 0.06, kind: "browLift", amp: 1.1 }, { t: R0 + 0.02, kind: "jolt", amp: 1.4 },
  ...listenBeats(W.and1, W.pay, -1, 8), { t: W.says, kind: "eyeroll", amp: 1 },
  { t: W.pay - 0.03, kind: "doubletake", amp: 1.2 }, { t: FAINT_T, kind: "faint", amp: 1, dur: 12 },
];

const heraldK: ActKey[] = [
  { t: 45, a: { pose: "drum", expr: "grin", k: 0 } },
  { t: W.bring, a: { expr: "puffed" } }, { t: W.he, a: { expr: "grin", lookAt: SPH } }, { t: W.and1, a: { expr: "puffed", lookAt: "cam" } },
  { t: W.real, a: { expr: "fierce" } }, { t: W.silver, a: { expr: "laugh" } },
];
/** drum phase: a steady march beat, a roll on "real gold and silver", a big hit on "silver" */
const drumK = (t: number) => {
  if (t < W.bring - 0.1) return 0.3;
  if (t > W.real && t < W.silver) return (t * 7.5) % 1;
  return (t * 2.3) % 1;
};

// ======================================================================================================
// custom cards: the pigeon, the cobweb, the goldsmith's pole of sacks, a sigh puff
// ======================================================================================================
const PIGEON: [number, number, number, number] = [240, 200, 120, 186];
/** the pigeon: sitting (ph = head bob 0..1) or flying (flap 0..1) */
const drawPigeon = (fly: number, ph: number, look: number) => (p: { g: CanvasRenderingContext2D }) => {
  const g = p.g, lw = 7;
  g.save(); g.lineJoin = "round"; g.lineCap = "round";
  const body = "#9aa2b3", dark = "#6d7486", neck = "#5f8f7e", neck2 = "#8a6aa0";
  if (fly > 0) {
    // flying: body tilted up, both wings beating
    g.translate(120, 120); g.rotate(-0.35);
    const w = Math.sin(fly * Math.PI * 2);
    for (const s of [-1, 1]) {
      g.beginPath(); g.moveTo(-6, -6); g.quadraticCurveTo(s * 40 - 10, -30 - 50 * w, s * 95 - 20, -20 - 70 * w); g.quadraticCurveTo(s * 50, 10 - 10 * w, 14, 4); g.closePath();
      g.fillStyle = s < 0 ? dark : body; g.fill(); g.strokeStyle = INK; g.lineWidth = lw; g.stroke();
    }
    g.beginPath(); g.ellipse(0, 0, 46, 26, 0, 0, Math.PI * 2); g.fillStyle = body; g.fill(); g.stroke();
    g.beginPath(); g.arc(44, -18, 17, 0, Math.PI * 2); g.fillStyle = neck; g.fill(); g.stroke();
    g.fillStyle = INK; g.beginPath(); g.arc(49, -21, 4.5, 0, Math.PI * 2); g.fill();
    g.fillStyle = "#e8b04a"; g.beginPath(); g.moveTo(59, -17); g.lineTo(72, -14); g.lineTo(59, -11); g.closePath(); g.fill();
    g.restore(); return;
  }
  // sitting, facing screen-left, head bobbing forward / back
  const bob = Math.sin(ph * Math.PI * 2), hx = 70 - 16 * Math.max(0, bob), hy = 92 + 6 * Math.max(0, bob);
  // tail
  g.beginPath(); g.moveTo(150, 132); g.lineTo(206, 150); g.lineTo(200, 166); g.lineTo(140, 156); g.closePath(); g.fillStyle = dark; g.fill(); g.strokeStyle = INK; g.lineWidth = lw; g.stroke();
  // body
  g.beginPath(); g.ellipse(124, 140, 62, 40, -0.12, 0, Math.PI * 2); g.fillStyle = body; g.fill(); g.stroke();
  // wing with two bars
  g.beginPath(); g.ellipse(140, 136, 40, 24, -0.25, 0, Math.PI * 2); g.fillStyle = "#b4bccb"; g.fill(); g.lineWidth = 5; g.stroke();
  g.strokeStyle = "#4b4f5e"; g.lineWidth = 6; g.beginPath(); g.moveTo(128, 130); g.lineTo(150, 136); g.moveTo(134, 144); g.lineTo(158, 148); g.stroke();
  // neck (iridescent) + head
  g.beginPath(); g.moveTo(84, 128); g.quadraticCurveTo(hx - 4, hy + 30, hx + 6, hy + 4); g.lineTo(hx + 30, hy + 10); g.quadraticCurveTo(104, 120, 104, 134); g.closePath();
  const gr = g.createLinearGradient(hx, hy, 104, 134); gr.addColorStop(0, neck); gr.addColorStop(1, neck2); g.fillStyle = gr; g.fill(); g.strokeStyle = INK; g.lineWidth = lw; g.stroke();
  g.beginPath(); g.arc(hx + 6, hy - 6, 22, 0, Math.PI * 2); g.fillStyle = body; g.fill(); g.stroke();
  // eye (orange ring) looking around, beak
  const ex = hx - 1 + 4 * look, ey = hy - 10;
  g.fillStyle = "#f08a2a"; g.beginPath(); g.arc(ex, ey, 7.5, 0, Math.PI * 2); g.fill();
  g.fillStyle = INK; g.beginPath(); g.arc(ex - 1 + 2 * look, ey, 4, 0, Math.PI * 2); g.fill();
  g.fillStyle = "#e8b04a"; g.strokeStyle = INK; g.lineWidth = 4; g.beginPath(); g.moveTo(hx - 13, hy - 6); g.lineTo(hx - 28, hy); g.lineTo(hx - 13, hy + 3); g.closePath(); g.fill(); g.stroke();
  // feet
  g.strokeStyle = "#d86a6a"; g.lineWidth = 6; g.beginPath(); g.moveTo(112, 176); g.lineTo(108, 190); g.moveTo(132, 176); g.lineTo(134, 190); g.stroke();
  g.restore();
};
const COBWEB: [number, number, number, number] = [400, 400, 0, 400];
const drawCobweb = (p: { g: CanvasRenderingContext2D }) => {
  const g = p.g, O = [8, 392];
  g.save(); g.lineCap = "round";
  const spokes = 7, rings = 6;
  const ang = (i: number) => -Math.PI / 2 + (i / (spokes - 1)) * (Math.PI / 2);
  g.strokeStyle = "rgba(250,248,255,0.85)"; g.lineWidth = 3.2;
  for (let i = 0; i < spokes; i++) { const a = ang(i); g.beginPath(); g.moveTo(O[0], O[1]); g.lineTo(O[0] + Math.cos(a) * 380, O[1] + Math.sin(a) * 380); g.stroke(); }
  g.lineWidth = 2.4;
  for (let r = 1; r <= rings; r++) {
    const R = r * 58 + (r % 2) * 6;
    g.beginPath();
    for (let i = 0; i < spokes; i++) {
      const a = ang(i), x = O[0] + Math.cos(a) * R, y = O[1] + Math.sin(a) * R;
      if (i === 0) g.moveTo(x, y);
      else { const am = (ang(i - 1) + a) / 2, Rm = R * 0.86; g.quadraticCurveTo(O[0] + Math.cos(am) * Rm, O[1] + Math.sin(am) * Rm, x, y); }
    }
    g.stroke();
  }
  // a dusty strand hanging loose + a tiny spider
  g.strokeStyle = "rgba(250,248,255,0.7)"; g.lineWidth = 2; g.beginPath(); g.moveTo(O[0] + 250, O[1] - 300); g.quadraticCurveTo(O[0] + 300, O[1] - 160, O[0] + 290, O[1] - 90); g.stroke();
  g.fillStyle = INK; g.beginPath(); g.arc(O[0] + 290, O[1] - 84, 9, 0, Math.PI * 2); g.fill();
  g.strokeStyle = INK; g.lineWidth = 2.5; for (const s of [-1, 1]) for (const k of [-1, 0, 1]) { g.beginPath(); g.moveTo(O[0] + 290, O[1] - 84); g.lineTo(O[0] + 290 + s * 16, O[1] - 84 + k * 8 - 4); g.stroke(); }
  g.restore();
};
/** the goldsmith's pole across his shoulders with SIX sacks of "copper" hanging off it (undyed off-white cotton) */
const POLE: [number, number, number, number] = [1100, 560, 550, 120];
const drawPole = (sw: number) => (p: { g: CanvasRenderingContext2D }) => {
  const g = p.g;
  g.save(); g.lineJoin = "round"; g.lineCap = "round";
  // the pole (bowing under the load)
  g.strokeStyle = INK; g.lineWidth = 34; g.beginPath(); g.moveTo(40, 150); g.quadraticCurveTo(550, 104, 1060, 150); g.stroke();
  g.strokeStyle = "#a8774a"; g.lineWidth = 22; g.beginPath(); g.moveTo(40, 150); g.quadraticCurveTo(550, 104, 1060, 150); g.stroke();
  g.strokeStyle = "rgba(255,230,190,0.6)"; g.lineWidth = 6; g.beginPath(); g.moveTo(60, 142); g.quadraticCurveTo(550, 97, 1040, 142); g.stroke();
  const sack = (x: number, y: number, s: number, a: number) => {
    g.save(); g.translate(x, y); g.rotate(a);
    g.strokeStyle = "#7a6440"; g.lineWidth = 7; g.beginPath(); g.moveTo(0, 0); g.lineTo(0, 46 * s); g.stroke();       // rope
    g.beginPath(); g.moveTo(-58 * s, 120 * s); g.quadraticCurveTo(-82 * s, 300 * s, -10 * s, 330 * s); g.quadraticCurveTo(70 * s, 336 * s, 80 * s, 270 * s);
    g.quadraticCurveTo(86 * s, 140 * s, 30 * s, 92 * s); g.lineTo(18 * s, 50 * s); g.lineTo(-16 * s, 50 * s); g.lineTo(-24 * s, 90 * s); g.closePath();
    const gr = g.createLinearGradient(-60 * s, 0, 80 * s, 0); gr.addColorStop(0, "#f3ecdc"); gr.addColorStop(1, "#d3c6aa");
    g.fillStyle = gr; g.fill(); g.strokeStyle = INK; g.lineWidth = 9; g.stroke();
    g.strokeStyle = "#8a7350"; g.lineWidth = 7; g.beginPath(); g.moveTo(-22 * s, 62 * s); g.lineTo(22 * s, 62 * s); g.stroke();      // tie
    // a copper coin peeking out of a hole
    g.fillStyle = "#c87a42"; g.strokeStyle = INK; g.lineWidth = 5; g.beginPath(); g.ellipse(36 * s, 250 * s, 15 * s, 11 * s, 0.3, 0, Math.PI * 2); g.fill(); g.stroke();
    g.restore();
  };
  const xs = [70, 190, 300, 800, 910, 1030];
  xs.forEach((x, i) => sack(x, 148 - (i === 2 || i === 3 ? 18 : 0), i % 3 === 1 ? 1.12 : 0.96, (i < 3 ? 1 : -1) * 0.06 * sw + 0.04 * Math.sin(i * 2.3 + sw * 3)));
  g.restore();
};

/** the facepalm: a BIG open hand (the back of it toward us) slapped flat on his forehead, fingers spread up over the
 *  turban's rim; the wrist (anchor) sits on the arm's end */
const PALM: [number, number, number, number] = [360, 380, 196, 352];
const drawPalm = (skin: string) => (p: { g: CanvasRenderingContext2D }) => {
  const g = p.g;
  g.save(); g.lineJoin = "round"; g.lineCap = "round";
  const shade = (c: string, k: number) => { const n = parseInt(c.slice(1), 16), f = (v: number) => Math.max(0, Math.min(255, Math.round(v * k))); return `rgb(${f(n >> 16)},${f((n >> 8) & 255)},${f(n & 255)})`; };
  const finger = (x: number, y: number, len: number, w: number, a: number) => {
    g.save(); g.translate(x, y); g.rotate(a);
    g.beginPath(); g.moveTo(-w / 2, 0); g.lineTo(-w / 2, -len + w / 2); g.arc(0, -len + w / 2, w / 2, Math.PI, 0); g.lineTo(w / 2, 0); g.closePath();
    g.fillStyle = skin; g.fill(); g.strokeStyle = INK; g.lineWidth = 11; g.stroke();
    g.strokeStyle = shade(skin, 0.72); g.lineWidth = 5; g.beginPath(); g.moveTo(-w * 0.22, -len * 0.48); g.lineTo(w * 0.22, -len * 0.48); g.stroke();   // knuckle crease
    g.restore();
  };
  // four fingers fanned up over the brow (drawn first: the back of the hand overlaps their roots), the thumb to the side
  finger(118, 168, 132, 46, -0.42); finger(166, 148, 158, 48, -0.16); finger(214, 150, 150, 48, 0.1); finger(258, 170, 120, 44, 0.36);
  g.save(); g.translate(286, 250); g.rotate(1.05);
  g.beginPath(); g.ellipse(0, -46, 26, 58, 0, 0, Math.PI * 2); g.fillStyle = skin; g.fill(); g.strokeStyle = INK; g.lineWidth = 11; g.stroke(); g.restore();
  // the back of the hand + the wrist
  g.beginPath(); g.moveTo(96, 176); g.quadraticCurveTo(86, 262, 150, 316); g.lineTo(156, 360); g.lineTo(236, 360); g.lineTo(240, 314);
  g.quadraticCurveTo(300, 262, 284, 178); g.quadraticCurveTo(190, 146, 96, 176); g.closePath();
  const gr = g.createLinearGradient(90, 150, 290, 330); gr.addColorStop(0, skin); gr.addColorStop(1, shade(skin, 0.86));
  g.fillStyle = gr; g.fill(); g.strokeStyle = INK; g.lineWidth = 12; g.stroke();
  // knuckles + two tendon lines
  g.strokeStyle = shade(skin, 0.7); g.lineWidth = 6;
  for (const [x, y] of [[128, 190], [170, 176], [214, 178], [254, 194]] as const) { g.beginPath(); g.arc(x, y, 9, Math.PI * 1.1, Math.PI * 1.9); g.stroke(); }
  g.lineWidth = 4; g.beginPath(); g.moveTo(170, 214); g.quadraticCurveTo(178, 262, 186, 300); g.moveTo(222, 214); g.quadraticCurveTo(216, 262, 210, 300); g.stroke();
  g.restore();
};

/** the turban top of a placed character (above the eye line, along the head's own up): pigeon perch, coin pings */
const turbanTop = (cam: CamInfo, pl: Place, up = 175): V3 => {
  if (!pl.o || !pl.fo) return [pl.x, pl.y + 2.0 * (pl.scale ?? 1), pl.z];
  const e = eyePos(pl.o, { ...pl.fo, light: light2D(cam, !!pl.mirror), seed: pl.seed ?? 1 });
  const mx = (e.cL[0] + e.cR[0]) / 2, my = (e.cL[1] + e.cR[1]) / 2, dx = e.cR[0] - e.cL[0], dy = e.cR[1] - e.cL[1], L = Math.hypot(dx, dy) || 1;
  // the head's up in design space = the eye line turned -90 deg
  return cardPoint(cam, pl, mx + (dy / L) * up, my - (dx / L) * up);
};

// ======================================================================================================
// 4.3 the queue
// ======================================================================================================
const QN = 150;
/** walkers advance toward the gate at about 0.9 m/s (u per second on the ~860 m road) */
const QV = 0.9 / 860;
const roadSide = (u: number): V3 => { const a = queueAt(Math.max(0, u - 0.002)), b = queueAt(Math.min(1, u + 0.002)), dx = b[0] - a[0], dz = b[2] - a[2], L = Math.hypot(dx, dz) || 1; return [dz / L, 0, -dx / L]; };
const heading = (u: number) => { const a = queueAt(Math.max(0, u - 0.002)), b = queueAt(Math.min(1, u + 0.002)); return Math.atan2(b[0] - a[0], b[2] - a[2]); };
/** u of the road point at distance z out from the gate (the last 120 m run straight away from it) */
const uAtZ = (z: number) => { let lo = 0.8, hi = 1; for (let i = 0; i < 26; i++) { const m = (lo + hi) / 2; if (queueAt(m)[2] > z) lo = m; else hi = m; } return (lo + hi) / 2; };
/** the head of the queue: the horse trader and OUR goldsmith reach the low lens just as "...with sacks" lands (z of
 *  each at that moment; they walk on toward the gate at ~0.9 m/s) */
const Z_HORSE = 54, Z_SMITH = 46, Q_WALK = 0.85;
/** their feet: the goldsmith just left of the road's crown (screen right of it), the horse trader behind him on the far side */
const headPos = (z0: number, dx: number, t: number): V3 => { const c = queueAt(headAt(z0, t)); return [c[0] + dx, 0, c[2]]; };
const headAt = (z0: number, t: number) => uAtZ(z0 + Q_WALK * (W.sacks - t));
const queueStage = (out: Stage, cam: CamInfo, t: number) => {
  const ctx = { out, cam, t, f: t * FPS };
  for (let i = 0; i < QN; i++) {
    // denser toward the gate (the near end is where the lens is), a few gaps
    const s0 = (i + 0.6 * hh(i, 3)) / QN, u0 = 0.12 + 0.86 * (1 - (1 - s0) ** 1.35);
    const u = u0 + (t - 53) * QV * (0.85 + 0.3 * hh(i, 4));
    if (u > 0.972 || Math.abs(u - headAt(Z_HORSE, t)) < 0.004 || Math.abs(u - headAt(Z_SMITH, t)) < 0.003) continue;
    const side = roadSide(u), off = (hh(i, 5) - 0.5) * 3.2 + (i % 2 ? 0.7 : -0.7);
    const c = queueAt(u), p: V3 = [c[0] + side[0] * off, 0, c[2] + side[2] * off];
    if (p[2] < Z_SMITH + 4.5 && p[2] > Q_LOW.pos[2] - 3) continue;   // keep the lane round the goldsmith clear
    const dcam = Math.hypot(cam.pos.x - p[0], cam.pos.z - p[2]);
    const near = dcam < 40;
    const ph = quant((t * 1.75 + hh(i, 6)) % 1, near ? 12 : 6);
    const who = i % 11 === 4 ? T.farmer : i % 13 === 7 ? T.woman : i % 17 === 9 ? T.villageKid : crowd(i, "queue");
    const load = who === T.woman ? { pose: "carry_head" as const, hold: "potHead" } : who === T.farmer ? { pose: "carry_head" as const, hold: "basketHead" } : who === T.villageKid ? { pose: "hold" as const, hold: "pot" } : {};
    act(out, cam, t, { who, p, a: { mode: "stroll", phase: ph, expr: hh(i, 8) < 0.5 ? "smile" : "neutral", ...load, look: (hh(i, 9) - 0.5) * 0.6 }, idle: "extra" });
    if (near && i % 3 === 0) embers(out, p, t, cam, { r: 0.7, n: 8, air: 3, seed: i, gain: 2.2 });
  }
  // the horse trader on his 3D horse (a sack of copper behind the saddle), smug, whip raised
  const uh = headAt(Z_HORSE, t), ph = headPos(Z_HORSE, 0.45, t);
  horseCue(out, cam, { p: ph, yaw: heading(uh), t, gait: "walk", speed: 0.72, expr: "smug", lookAt: [cam.pos.x, cam.pos.y, cam.pos.z], sack: true,
    rider: { i: T.trader.i, o: T.trader.o, okey: T.trader.okey }, riderFo: { pose: "wave", side: 1, k: (t * 1.1) % 1, hold: "whip", expr: "smug" } });
  embers(out, ph, t, cam, { r: 1.1, n: 22, air: 9, seed: 77, gain: 3 });
  play3(ctx, "puffHooves", ph);
  // OUR goldsmith: a pole across his shoulders with six sacks of "his" copper; he grins and waves at the lens on "sacks"
  const psm = headPos(Z_SMITH, -0.5, t);
  const waving = t > W.upq - 0.1;
  const smithA: Act = track(t, [
    { t: 52, a: { mode: "stroll", pose: "stand", expr: "grin", lookAt: "cam" } },
    { t: W.upq - 0.1, a: { pose: "wave", side: -1, expr: "laugh", brow: 4 }, dur: 6 },
    { t: W.sacks, a: { expr: "evil_grin", tilt: 6 }, dur: 4 },               // a suspicious grin (the wink is saved for the punch)
    { t: W.sacksE + 0.1, a: { expr: "grin" } },
  ], {}, [{ t: W.upq - 0.1, kind: "hop", amp: 0.6 }, { t: W.sacks, kind: "nod", amp: 1 }]);
  const pl = act(out, cam, t, { who: T.smith, p: psm, a: { ...smithA, phase: quant((t * 1.6) % 1, 12), k: waving ? (t * 2.2) % 1 : 0 } });
  // the pole sits on his shoulders, a hair behind his card
  const sh2 = cardPoint(cam, pl, 300, 975 - 0.62 * (975 - 120));
  const toCam = v3.norm([cam.pos.x - psm[0], 0, cam.pos.z - psm[2]]);
  out.places.push(special(cam, `pole|${quant(Math.sin(t * 5.5), 6)}`, POLE, drawPole(Math.sin(t * 5.5)), sh2[0] - toCam[0] * 0.06, sh2[1] - 0.26, sh2[2] - toCam[2] * 0.06, 0.92));
  embers(out, psm, t, cam, { r: 0.8, n: 12, air: 5, seed: 41, gain: 2.4 });
  // the bullock cart, overloaded, turning in from the side track; two zebu (profile cards) leaning into the yoke
  const cartP = cartAt(t);
  zebu(out, cam, [cartP[0] - 2.7, 0, cartP[2] - 0.8], t, 3, { mirror: true, s: 0.95 });
  zebu(out, cam, [cartP[0] - 2.7, 0, cartP[2] + 0.8], t, 4, { mirror: true, s: 0.95 });
  act(out, cam, t, { who: crowd(5, "village"), p: [cartP[0] - 1.6, 0, cartP[2] + 1.7], a: { mode: "stroll", phase: quant((t * 1.5) % 1, 8), pose: "hold", hold: "goad", expr: "grin" }, idle: "extra" });
  // the dust the queue raises, glowing in the low sun (volumes along the road), and a glare on the horizon
  for (let k = 0; k < 7; k++) {
    const u = 0.66 + k * 0.045, c = queueAt(u);
    haze(out, [c[0], 0, c[2]], t, cam, { w: 14 + k * 3, h: 3.2 + k * 0.4, d: 6, n: 7, seed: 300 + k * 7, gain: 0.55 });
  }
  haze(out, [ph[0] + 1, 0, ph[2] + 3], t, cam, { w: 7, h: 2.2, d: 4, n: 6, seed: 211, gain: 0.5 });
};
/** a queue extra without his own load (the sack goes on the shoulder pose instead) */
const porter = (i: number): Char => { const c = crowd(i, "queue"); return { ...c, o: withLoad(c.o, null), okey: `${c.okey}|bare` }; };
/** the cart creeps along a side track into the road (heading -x, so the zebu read in profile) */
const CART0: V3 = [17, 0, 93];
const cartAt = (t: number): V3 => [CART0[0] - 0.55 * Math.max(0, t - 52), 0, CART0[2]];
foreground({
  a: Math.round(F(W.and3) - 30), b: Math.round(F(W.piles) + 10), shot: 6, s: 1,
  make: () => {
    const b = new Batch(), g = new THREE.Group();
    bullockCart(b, new Frame(b, 0, 0, 0, 0), true);
    // the "overloaded" part: a mountain of extra sacks lashed on top
    const sackG = new THREE.SphereGeometry(1, 12, 8).scale(0.34, 0.42, 0.4);
    const hemp = new THREE.MeshLambertMaterial({ color: "#e8dfca" });   // undyed cotton
    for (let i = 0; i < 9; i++) { const m = new THREE.Mesh(sackG, hemp); m.position.set(((i % 3) - 1) * 0.42, 1.55 + Math.floor(i / 3) * 0.42 + 0.06 * Math.sin(i), -0.9 + (i % 4) * 0.55); m.rotation.set(0.2 * Math.sin(i), i, 0.15 * Math.cos(i)); g.add(m); }
    b.build(g);
    return g;
  },
  path: (f) => cartAt(f / FPS), yaw: -Math.PI / 2,
});
/** small named effect helper (so the queue code reads) */
const play3 = (c: { out: Stage; cam: CamInfo; t: number }, kind: "puffHooves", p: V3) => {
  if (kind === "puffHooves") for (let k = 0; k < 3; k++) puffs(c.out, [p[0] + (k - 1) * 0.5, 0, p[2] + 0.3], 0.35, c.t, Math.floor(c.t / 0.29 + k / 3) * 0.29 - k * 0.1, { seed: k + Math.floor(c.t / 0.29) * 3, n: 3, dur: 0.6 });
};

// ======================================================================================================
// 4.4 the heaps, the porters, the shovellers, the treasurer on the summit
// ======================================================================================================
/** a point on heap i's surface at a fraction q of its radius, angle a (rad), at mound scale s */
const onHeap = (i: number, q: number, a: number, s: number): V3 => {
  const H = HEAPS[i], x = H.p[0] + Math.cos(a) * q * H.r * s, z = H.p[2] + Math.sin(a) * q * H.r * s;
  return [x, heapY(i, x, z, s), z];
};
const heapsStage = (out: Stage, cam: CamInfo, t: number) => {
  const ctx = { out, cam, t, f: t * FPS };
  for (let i = 0; i < HEAPS.length; i++) heap(out, heapOpt(i));
  // the shovellers (time-lapse quick) riding up their heaps, facing the lens side
  const sh: [number, number, number][] = [[0, 0.32, 1.9], [0, 0.55, 1.2], [1, 0.42, 2.1], [2, 0.36, 1.6], [2, 0.6, 2.4], [1, 0.62, 1.5]];
  sh.forEach(([i, qq, a], k) => {
    const s = heapScale(heapOpt(i), t), p = onHeap(i, qq, a, s);
    if (s < 0.2) return;
    act(out, cam, t, { who: crowd(10 + k, "village"), p, a: { pose: "shovel", hold: "shovel", k: (t * 2.6 + k * 0.37) % 1, expr: k % 2 ? "grin" : "puffed" }, idle: "extra" });
  });
  // porters: a time-lapse stream from the gate passage up the flanks, dumping sacks
  for (let k = 0; k < 18; k++) {
    const i = k % 2 === 0 ? 0 : 1, H = HEAPS[i], s = heapScale(heapOpt(i), t);
    const u = (t * 0.55 + k / 18) % 1, a = Math.atan2(-H.p[2] - 6, -H.p[0]) + (hh(k, 2) - 0.5) * 0.5;
    if (u < 0.03 || u > 0.94) continue;                       // out of the gate passage ... over the summit
    const foot: V3 = [H.p[0] + Math.cos(a) * H.r * s * 1.05, 0, H.p[2] + Math.sin(a) * H.r * s * 1.05];
    const gate: V3 = [(hh(k, 3) - 0.5) * 3, 0, -7];
    const p = u < 0.5 ? lerp3(gate, foot, u / 0.5) : onHeap(i, 1.05 - (u - 0.5) * 1.4, a, s);
    if (u >= 0.5) p[1] = Math.max(p[1], 0);
    act(out, cam, t, { who: porter(20 + k), p, a: { mode: "stroll", phase: quant((t * 3.2 + k * 0.3) % 1, 6), pose: "sack_shoulder", hold: "sackBig", expr: "puffed" }, idle: "extra" });
  }
  // the treasurer, cross-legged on the biggest summit, writing it all down; he looks up at the lens as it dives past
  const top = heapTop(heapOpt(1), t);
  const tr = track(t, [
    { t: 54, a: { mode: "cross", pose: "hold", hold: "ledgerOpen", hold2: "reedPen", expr: "deadpan", lookY: 0.6 } },
    { t: W.tall, a: { lookAt: "cam", expr: "deadpan", lookY: 0 }, dur: 4 },
    { t: W.hills, a: { expr: "scoff", brow: 2 } },
  ], {}, [{ t: W.hills + 0.05, kind: "browLift", amp: 1.2 }]);
  act(out, cam, t, { who: T.treasurer, p: [top[0] - 0.4, top[1] - 0.08, top[2] + 0.5], a: tr });
  // coins showering on the summits sparkle in the low sun
  if (t > W.piles) for (const i of [0, 2]) { const tp = heapTop(heapOpt(i), t); glare(out, add3(tp, [0, 1.0, 0]), 1.8, t, { k: 0.4 + 0.4 * Math.sin(t * 6 + i), gain: 1.6 }); }
  void ctx;
};

// ======================================================================================================
// stage
// ======================================================================================================
/** the treasure in the passage behind the doors (deep enough that the swinging leaves never pass through it) */
const TREASURE: HeapOpts[] = [
  { p: [-1.05, 0, -3.3], r: 1.05, h: 0.85, metal: "gold", d: 0.09, count: 700, glow: 0.55, glints: 14, seed: 61, proxy: true },
  { p: [1.15, 0, -3.1], r: 0.95, h: 0.75, metal: "silver", d: 0.09, count: 600, glow: 0.4, glints: 14, seed: 62, proxy: true },
  { p: [0.05, 0, -4.45], r: 1.5, h: 1.25, metal: { gold: 2, silver: 1 }, d: 0.1, count: 1100, glow: 0.5, glints: 18, seed: 63, proxy: true },
];
export const stage = (shot: ShotDef, t: number, f: number, cam: CamInfo, out: Stage) => {
  const young = shot.id === 5, ctx = { out, cam, t, f };
  void ctx;
  // ---------- 4.1 the terrace ----------
  if (t < W.and3 + 0.6) {
    if (young) {
      const pl = act(out, cam, t, { who: T.sultan, p: S0, a: track(t, youngK, {}, youngB) });
      const tt = turbanTop(cam, pl);
      // the rain (it started before the shot: the lens opens on coins already falling) + three bonks on the words;
      // no trails or glints on anything that passes his face
      rain(out, { c: [S0[0] + 0.2, TY + 0.03, S0[2] + 0.35], size: 1.7, top: 9, rate: 70, t0: 45.2, t1: 48.6, floor: TY + 0.03, seed: 5, glints: 4, speed: 3 });
      BONKS.forEach((tb, i) => {
        flight(out, { t0: tb - 0.55, p0: [SH[0] + 0.04, SH[1] + 0.48 + 0.55 * 3.4 + 0.5 * 9.8 * 0.3, SH[2] + 0.02], v0: [0, -3.4, 0], spin: 4 + i, end: "fly", d: 0.12,
          bounces: [{ t: tb, v: [1.3 - i * 1.1, 2.6 - 0.3 * i, 0.9] }], until: tb + 1.2, trail: false, glints: false });
        ting(out, tt, 0.32, t, tb, { seed: i });
      });
      if (t > BONKS[1]) sweat(out, add3(SH, [0.12, 0.05, 0]), t, cam, { t0: BONKS[1] + 0.05, side: 1, size: 0.1 });
      act(out, cam, t, { who: T.treasurer, p: TQ, a: track(t, treasK5, {}, treasB5) });
      // seam ③: the big coins tumbling down right in front of the lens (the matched one first)
      NEAR.forEach((n, i) => { if (i > 0) flight(out, { t0: n.t0, p0: n.p0, to: n.to, t1: nearT1(n), g: G_NEAR, end: "land", spin: 1.6 + 0.4 * i, d: 0.14, trail: false, glints: false }); });
      const mc = seamObject(5, f);
      if (mc && mc[1] > TY + 0.05 && f < S5.a + 40) hero(out, { p: mc, metal: "copper", d: 2 * FORT_SEAM_COIN_R, face: "cam", flipDeg: (180 / Math.PI) * (0.08 * (f - S5.a) + 0.0012 * (f - S5.a) ** 3) });
    } else {
      const marching = t > M0 - 0.1 && t < M1 + 0.15;
      const put = (tt0: number): Put => ({ who: T.sultanOld, p: sultanAt(tt0), a: { ...track(tt0, oldK, {}, oldB), ...(marching ? { phase: marchPhase(tt0) } : {}) } });
      const pl = act(out, cam, t, put(t));
      const tt = turbanTop(cam, pl);
      // three years of copper around him, a little drizzle still coming down, the cobweb from the bolster's end to his
      // shoulder (he has not moved in three years)
      heap(out, { p: [S0[0] + 0.15, TY + 0.02, S0[2] + 0.45], r: 1.45, h: 0.5, d: 0.11, count: 1900, glow: 0.2, glints: 5, seed: 31, proxy: true });
      if (t < W.up) rain(out, { c: [S0[0] + 0.2, TY + 0.4, S0[2] + 0.4], size: 1.4, top: 9, rate: 9, t0: 46.4, t1: W.up, floor: TY + 0.45, seed: 9, glints: 2, speed: 3 });
      out.places.push(special(cam, "cobweb", COBWEB, drawCobweb, -1.9, 15.58, -0.95, 0.72, { yaw: Math.atan2(cam.pos.x + 1.9, cam.pos.z + 0.95) }));
      // the pigeon on his turban (bobbing), bolting as he rises
      if (t < R0) {
        const ph = quant(((t * 1.6) % 1), 8), look = Math.sin(t * 2.3) > 0.4 ? 1 : 0;
        const hop = t > W.up - 0.05 && t < W.up + 0.3 ? 0.12 * Math.sin((Math.PI * (t - W.up + 0.05)) / 0.35) : 0;
        out.places.push(special(cam, `pigeon|${ph}|${look}`, PIGEON, drawPigeon(0, ph, look), tt[0], tt[1] - 0.06 + hop, tt[2] + 0.02, 0.85));
      } else if (t < R0 + 1.6) {
        const t0 = turbanTop(cam, act(newStage(), cam, R0, put(R0))), u = t - R0;
        const fp = add3(t0, [1.6 * u + 0.4 * u * u, -0.06 + 2.2 * u + 0.6 * u * u, -0.4 * u]);
        out.places.push(special(cam, `pigeonF|${quant((t * 9) % 1, 4)}`, PIGEON, drawPigeon(Math.max(0.01, (t * 9) % 1), 0, 0), fp[0], fp[1], fp[2], 0.85));
        puffs(out, t0, 0.35, t, R0, { seed: 3, n: 5, dur: 0.5 });
      }
      // the facepalm: a big palm slapped flat on his forehead (it rides the arm's end until the hand comes off)
      if (t > W.up - 0.05 && t < A0) {
        const h = handWorld(cam, pl, 1), pop = 1 + 0.16 * Math.exp(-Math.max(0, t - W.up + 0.03) * 22);
        const skin = pl.o?.skin ?? "#f2c28f", tc = v3.norm([cam.pos.x - h[0], 0, cam.pos.z - h[2]]);
        out.places.push(special(cam, `palm|${skin}`, PALM, drawPalm(skin), h[0] + tc[0] * 0.04, h[1] - 0.05, h[2] + tc[2] * 0.04, 0.42 * pop, { roll: 0.3, yaw: Math.atan2(cam.pos.x - h[0], cam.pos.z - h[2]) }));
        impact(out, add3(h, [0.1, 0.16, 0.05]), 0.2, t, W.up - 0.01);
      }
      // the coins in his lap spill as he rises; he stamps to a halt at the parapet
      coinBurst(out, { p: [S0[0], TY + 0.45, S0[2] + 0.2], t0: R0 + 0.04, n: 20, v: [0, 2.2, 1.0], spread: 1.3, floor: TY + 0.02, d: 0.11, seed: 7, until: R0 + 2.5 });
      if (t > M1 - 0.08 && t < M1 + 0.8) fallDust(out, [SP[0], TY + 0.02, SP[2] - 0.15], 0.45, t, cam, { t0: M1 - 0.03, seed: 5, debris: 2 });
      // the sigh: a little puff of breath on "gives"
      if (t > W.gives && t < W.gives + 0.7) puffs(out, add3(SH, [-0.12, -0.12, 0.2]), 0.22, t, W.gives + 0.02, { seed: 9, n: 3, dur: 0.6, lit: "#f4eee8", shade: "#c9c2cf" });
      // ---------- 4.2 at the parapet: the herald (there all along, drumming from "Bring"), the treasurer ----------
      act(out, cam, t, { who: T.herald, p: HP, a: { ...track(t, heraldK, {}, [{ t: W.silver, kind: "hop", amp: 0.6 }, ...speechBeats(W.bring, W.silverE, 0.6, 9)]), k: drumK(t) } });
      const tp = treasAt(t);
      act(out, cam, t, { who: T.treasurer, p: tp, a: { ...track(t, treasK, {}, treasB), phase: quant((t * 3.1) % 1, 10) } });
      if (t > TREAS_WALK0 && t < TREAS_WALK1) sweat(out, [tp[0] + 0.1, 16.75, tp[2]], t, cam, { t0: TREAS_WALK0 + 0.1, side: 1, size: 0.09, mode: "fly", n: 2 });
      if (t > W.you && t < W.gold) sweat(out, [tp[0] + 0.1, 16.75, tp[2]], t, cam, { t0: W.you + 0.05, side: 1, size: 0.1, mode: "fly", n: 3 });
      if (t > FAINT_T + 0.4) {
        fallDust(out, [tp[0] + 0.9, TY + 0.02, tp[2]], 0.8, t, cam, { t0: FAINT_T + 0.42, seed: 8, debris: 7 });
        dizzy(out, [tp[0] + 1.2, 16.25, tp[2] + 0.1], t, cam, { t0: FAINT_T + 0.5, t1: FAINT_T + 2.5, r: 0.28, n: 4, size: 0.11 });
      }
      // the treasury: the doors swing open on heaps of gold and silver coins glittering in the passage
      const open = gateOpen(t);
      if (t > W.in - 0.4 && t < W.and2 + 0.6) {
        for (const h of TREASURE) heap(out, h);
        if (open > 0.05) {
          out.glows.push({ p: [0, 2.2, -2.6], col: [1.7 * open, 1.25 * open, 0.62 * open], r: 6.5 });
          out.glows.push({ p: [0, 1.0, 0.8], col: [0.7 * open, 0.55 * open, 0.32 * open], r: 5 });
          out.glows.push({ p: [1.15, 1.4, -2.5], col: [0.85 * open, 0.95 * open, 1.1 * open], r: 2.6 });     // the silver gleams cool
          glare(out, [0.05, 1.1, -3.4], 1.6, t, { k: open, gain: 1.1 });
          for (let k = 0; k < 12; k++) {
            const H = TREASURE[k % 4 === 1 || k % 4 === 3 ? 1 : k % 4 === 0 ? 0 : 2], a = hh(k, 4) * 6.283, q = 0.25 + 0.5 * hh(k, 5), top = heapTop(H, t);
            ting(out, [H.p[0] + Math.cos(a) * q * H.r, top[1] * (1 - 0.6 * q * q) + 0.05, H.p[2] + Math.sin(a) * q * H.r + 0.2], 0.42, t, W.real + 0.05 + k * 0.07, { seed: 20 + k, gain: 4 });
          }
          coinBurst(out, { p: [0, 0.35, -2.4], t0: W.real + 0.12, n: 10, v: [0, 1.4, 2.2], spread: 1.4, floor: 0.02, metal: { gold: 1, silver: 1 }, d: 0.1, spin: 6, seed: 12, until: W.and2 + 0.6 });
        }
      }
    }
  }
  if (young) return;
  // ---------- 4.3 the queue ----------
  if (t > W.and3 - 0.3 && t < W.piles + 1.3) queueStage(out, cam, t);
  // ---------- 4.4 the heaps ----------
  if (t > W.the2 - 0.4) heapsStage(out, cam, t);
};
