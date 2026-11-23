// Scene module "hub" (shots 1, 16, 18, 24, 25): camera keys, lens (DOF), impact kicks and staging for these shots only.
// Owner edits stay in this file. Frames are first-take frames wrapped in F() (re-voice warp); voice-tied times come
// from the words (kit.W(), wt()). Views come from the hub set's VIEWS.
//
// Staging: the narrators pose on the main-door steps like a family photo (sets/hub.ts MARKS n1..n7), so every face
// clears the one in front of it in a 9:16 frame: front row on the bottom step, the Goan kid on the top step between
// them, the back row on the veranda. The Jain woman and the Sikh man walk in along the veranda in shot 18.
//
// Acting rules used here: every turn / take is a body beat (pose + head tilt + a 2-3 f hop), swaps are instant (no
// swap blink) and the eyes stay open (blink 0) while a take reads; second takes ripple left to right, 1 f apart.
/* eslint-disable @typescript-eslint/no-unused-vars */
import { vp, dolly, F, Key, Dof, Kick, Shot } from "../camkit";
import { act, cardPoint, flameAt, W, M, after, ramp, N, NKEYS, Pose } from "./kit";
import { Stage, CamInfo, LEAD, q, light2D } from "../cast";
import { Expr, Held, handPos, handPosSide, FrontOpts, SideOpts, Pen } from "../toon";
import { kid } from "../people";
import { GOD } from "../gods";
import * as FX from "../fxin";
import { FPS, glide, hh, wt, wi } from "../timing";
import type { ShotDef } from "../story";
import type { V3, View } from "../sets/types";
import { VIEWS as HV, HERO_FLAME } from "../sets/hub";
import { showNF } from "./kolkata"; // fireworks without fxin's moon-like ignition disc

// ---------------- words not in kit.W() ----------------
let _X: Record<string, number> | null = null;
const WX = () => {
  if (_X) return _X;
  const cb = wi("So", wi("Sikhs")), d = wi("Diwali");
  // twist: the "And" of "And those are only the Hindu answers" (kit.W().and2 resolves to the "and" of "Bengal, and this")
  const twist = wt("And", wi("Kali", wi("Bengal")));
  _X = { you: wt("you", d), five: wt("five", d), once: wt("once", wi("visits")), year: wt("year", wi("visits")), diwali2: wt("Diwali", cb), answers2: wt("answers", wi("seven", cb)), twist };
  return _X;
};

// ---------------- timing helpers ----------------
/** first frame on which a reaction to the word at t0 shows (LEAD before the word, rounded up to a whole frame) */
const frameOf = (t0: number) => Math.ceil((t0 - LEAD) * FPS - 1e-6);
/** a reaction that rides a left-to-right ripple: character j of 5 lands j - 1 frames after the usual LEAD (the first
 *  3 f before the word, the last 1 f after it) */
const rippleAt = (t0: number, j: number) => (frameOf(t0) - 1 + j) / FPS;
/** frames since frame fs (negative before) */
const since = (t: number, fs: number) => Math.round(t * FPS) - fs;
/** a 3-frame hop on a take: up `h` m on the swap frame, settled 3 f later */
const hopAt = (t: number, fs: number, h = 0.04) => { const n = since(t, fs); return n >= 0 && n < 3 ? h * [1, 0.55, 0.2][n] : 0; };
const inF = (t: number, a: number, b: number) => { const f = Math.round(t * FPS); return f >= a && f <= b; };

// ---------------- camera helpers ----------------
/** push-in factor since f0 at `rate`/f, plus punches [start frame, rate, frames] (8 f soft edges) that add on top of the
 *  running push without resetting it */
const pk = (f: number, f0: number, rate: number, punches: [number, number, number][] = []) => {
  let s = rate * Math.max(0, f - f0);
  for (const [a, r, n] of punches) for (let i = 0; i < Math.min(f - a, n); i++) s += (r - rate) * Math.max(0, Math.min(1, (i + 0.5) / 8, (n - i - 0.5) / 8));
  return Math.exp(-s);
};
/** a roll of r rad that glides in from frame a over `dur` frames (and back out from frame b) */
const rollAt = (f: number, r: number, a: number, dur = 20, b = Infinity, dur2 = 20) => r * glide((f - a) / dur) * (1 - glide((f - b) / dur2));
/** a VIEW with a continuous push from f0, punches and a roll curve */
const pv = (v: View, f0: number, rate: number, punches: [number, number, number][] = [], roll: (f: number) => number = () => v.roll ?? 0) => (f: number): Shot =>
  dolly(v.pos, v.look, pk(f, f0, rate, punches), { fov: v.fov ?? 40, roll: roll(f) });
/** a snap zoom on a VIEW: it starts `wide` x further out and dollies in at a constant `rate`/f for n frames (the
 *  record scratch), then keeps creeping in at `creep`/f */
const snapIn = (v: View, f0: number, wide: number, rate: number, n: number, creep: number, roll: number) => (f: number): Shot => {
  const x = Math.max(0, f - f0);
  return dolly(v.pos, v.look, wide * Math.exp(-rate * Math.min(x, n) - creep * Math.max(0, x - n)), { fov: v.fov ?? 40, roll });
};

// the callback framing, shared by shots 24 and 25 so the cut between them is invisible: a slow push, a punch and a
// roll on "seven answers", then a 0.4-0.55 %/f push through "Which one did your" while the lamps are up
const cbCam = pv(HV.group7, F(1837), 0.0009, [[F(1914), 0.004, 30], [F(1950), 0.0055, 22]], (f) => rollAt(f, -0.06, F(1915), 20, F(1940), 16));
// the hook's pull back: focus slides from the flame to the faces with the glide (no focus pop)
const HOOK0 = F(14), HOOKD = 38;
const hookFocus = (f: number): V3 => {
  const k = glide((f - HOOK0) / HOOKD), g: V3 = [0, 1.62, -4.1];
  return [HERO_FLAME[0] + (g[0] - HERO_FLAME[0]) * k, HERO_FLAME[1] + (g[1] - HERO_FLAME[1]) * k, HERO_FLAME[2] + (g[2] - HERO_FLAME[2]) * k];
};
/** "Which one did your family tell you?": the lamps-up hold runs to CRANE0, then the crane rises over the town */
const CRANE0 = F(1964), CRANED = 36;

export const CAMS: Record<number, Key[]> = {
  // HOOK: one diya flame (a slow creep back), then a crane up and back to the five narrators on the steps by "Diwali"
  // (50); a punch with a roll while they turn smug one by one on "you'll get five different answers" (71-101)
  1: [
    { f: F(0), s: pv(HV.hook_flame, F(0), -0.0005) },
    { f: HOOK0, dur: HOOKD, s: pv(HV.group5, F(46), 0.0013, [[F(70), 0.0042, 34]], (f) => rollAt(f, 0.07, F(74), 22)) },
  ],
  // "but visits once a year": the doorway at night, a small punch on "once a year"
  16: [{ f: F(1158), s: pv(HV.door, F(1158), 0.002, [[F(1166), 0.0045, 20]]) }],
  // TWIST: the record scratch (hard cut at 1282): a snap zoom from 12 % wider onto the five (3 %/f for 5 f) with a
  // dutch roll and a kick, then an ease out to all seven (settled by 1302) as the two walk in on "those are only", and
  // a punch-in with a fresh roll on "Hindu" (1304)
  18: [
    { f: F(1282), s: snapIn(HV.group5, F(1282), 1.12, 0.03, 5, 0.002, -0.075) },
    { f: F(1284), dur: 18, s: pv(HV.group7, F(1284), 0.0018, [[F(1301), 0.008, 16]], (f) => rollAt(f, -0.052, F(1301), 18)) },
  ],
  // CALLBACK: all seven, punch on "seven answers" (1923)
  24: [{ f: F(1837), s: cbCam }],
  // "Which one did your family tell you?": seven lamps up around the faces, a push through "one did your", then the
  // crane over the lit town and the fireworks
  25: [
    { f: F(1952), s: cbCam },
    { f: CRANE0, dur: CRANED, s: vp("hub", "crane_top", CRANE0, 0.0006) },
  ],
};

export const DOF: Dof[] = [
  { f: F(0), cInf: 16, focus: hookFocus },
  { f: HOOK0, dur: HOOKD, cInf: 10, focus: hookFocus },
  { f: F(1158), cInf: 10 },
  { f: F(1282), cInf: 10 },
  { f: F(1284), dur: 18, cInf: 9 },
  { f: F(1837), cInf: 9 },
  { f: CRANE0, dur: 30, cInf: 0 },
];

export const KICKS: Kick[] = [
  [F(1282) / FPS, 0.6], // record scratch
];

// ---------------- held diya flames that read over light costumes ----------------
/** a flat 3-tone cartoon teardrop (orange rim, yellow body, cream core) drawn with alpha, so a lamp held in front of a
 *  white sari or a cream face still shows its flame (kit.flameAt alone is additive: over light cloth it washes out) */
const softFlameDraw = (k: number) => (p: Pen) => {
  const g = p.g, s = 1 + 0.08 * Math.sin(k * 6.283), sw = 3 * Math.sin(k * 6.283 + 1.1);
  const tear = (sc: number, col: string) => {
    g.save(); g.translate(32, 92); g.scale(sc, sc * s);
    g.beginPath(); g.moveTo(sw / sc, -86); g.bezierCurveTo(17, -52, 23, -18, 0, -2); g.bezierCurveTo(-23, -18, -17, -52, sw / sc, -86);
    g.fillStyle = col; g.fill(); g.restore();
  };
  tear(1, "#ff6618"); tear(0.76, "#ffb02a"); tear(0.46, "#fff1c2");
};
const heldFlame = (out: Stage, p: V3, t: number, i: number, size: number) => {
  const k = q(((t * 2.3 + hh(i, 4)) % 1), 8);
  out.fx.push({ key: `sflame|${k}`, cw: 64, ch: 96, draw: softFlameDraw(k), x: p[0], y: p[1] + 0.03 * size, z: p[2], w: 0.045 * size, h: 0.07 * size, mode: "soft" });
  flameAt(out, p, t, i, size * 0.85); // the additive HDR flame on top: the glow, the bloom and the warm light on the faces
};

// ---------------- the narrators ----------------
/** k = index into NKEYS (0 ayodhya, 1 goa kid, 2 gujarat, 3 maharashtra, 4 bengal, 5 jain, 6 sikh) */
type NOpt = { expr: Expr; pose?: Pose; facing?: -1 | 0 | 1; tilt?: number; look?: number; side?: -1 | 1; k?: number; dy?: number; swaps?: number[]; flame?: number; blink?: number };
/** screen order left to right of the first five: n1 grandmother, n4 Maharashtrian, n2 kid, n5 Bengali, n3 merchant */
const ORDER = [0, 3, 1, 4, 2];
/** which way is "out" (toward the newcomer on that side) for each of the seven */
const OUT: (-1 | 1)[] = [-1, -1, 1, -1, 1, -1, 1];
/** the outer side of each of the seven (lamps raised there frame the faces instead of covering a neighbour) */
const OUTER: (-1 | 1)[] = [-1, -1, 1, -1, 1, -1, 1];
const markOf = (k: number): V3 => M("hub", "n" + (k + 1), [0, 0, -4]);
const narr = (t: number, cam: CamInfo, out: Stage, k: number, o: NOpt, p: V3 = markOf(k)) => {
  const key = NKEYS[k], pose = o.pose ?? "hold";
  const hold: Held | null = pose === "shrug" || pose === "hips" ? null : "diya";
  const fo: FrontOpts = { mode: "stand", expr: o.expr, pose, hold, facing: o.facing ?? 0, headTilt: o.tilt ?? 0, look: o.look ?? 0, side: o.side, k: o.k, ...(o.blink !== undefined ? { blink: o.blink } : {}) };
  const s = key === "goa" ? 0.74 : 1, i = 10 + k;
  const pl = act(out, cam, t, { o: N[key], okey: "n" + key, i, p: [p[0], p[1] + (o.dy ?? 0), p[2]], s, fo, flames: false, swaps: o.swaps });
  // the held flame(s), sized up when the lamps are raised to the lens (they must read at phone size)
  const hp = handPos(N[key], { ...fo, light: light2D(cam, false), seed: (i % 7) + 1 });
  for (const f of hp.flames ?? (hp.flame ? [hp.flame] : [])) heldFlame(out, cardPoint(cam, pl, f[0], f[1]), t, i, s * (o.flame ?? 1));
};
/** a narrator walking in along the foot of the steps (side view, lamp held in front), with the lamp's flame */
const walker = (t: number, cam: CamInfo, out: Stage, k: number, p: V3, dir: 1 | -1, dist: number) => {
  const key = NKEYS[k], o = N[key], i = 10 + k, mirror = dir < 0;
  const so: SideOpts = { mode: "walk", phase: q((dist / 1.45) % 1, 30), arm: "hold", hold: "diya", expr: "smile", stride: 0.9 };
  const pl = act(out, cam, t, { o, okey: "n" + key, i, p, side: true, mirror, fo: { expr: "smile" }, so });
  const hs = handPosSide(o, { ...so, light: light2D(cam, mirror), seed: (i % 7) + 1 });
  if (hs.flame) heldFlame(out, cardPoint(cam, pl, hs.flame[0], hs.flame[1]), t, i, 1);
};

// ---------------- shot 1: the hook ----------------
/** the "I'm right" turn each of the five makes on "you'll get five different answers" (by NKEYS index): lamp up to
 *  the chin with a bigger flame, chin up (head tilted away from the one they eye), open-eyed side-eyes at a neighbour */
const SMUG0: NOpt[] = [
  { expr: "proud", tilt: -11 },                               // grandmother: chin up, eyes shut, a wide satisfied smile
  { expr: "wink", tilt: 10 },                                 // Goan kid: a cheeky wink at the lens
  { expr: "confident", facing: -1, look: -1, tilt: 11 },      // merchant: lidded side-eye left at the others
  { expr: "confident", facing: 1, look: 1, tilt: -11 },       // Maharashtrian: side-eye at the Bengali
  { expr: "confident", facing: -1, look: -1, tilt: 11 },      // Bengali: side-eye straight back at her
  { expr: "smile" }, { expr: "smile" },
];
const SMUG: NOpt[] = SMUG0.map((o) => ({ pose: "lift", flame: 1.6, ...o }));
const turnTimes = () => {
  const w = W(), x = WX();
  return [x.you, x.five, (x.five + w.different) / 2, w.different, w.answers];
};
const shot1 = (t: number, cam: CamInfo, out: Stage) => {
  const w = W(), turns = turnTimes();
  ORDER.forEach((k, j) => {
    // the turn is a body beat on its word: a hop, the lamp up, the chin up; instant swap and eyes open to the cut
    const fs = frameOf(turns[j]);
    if (since(t, fs) >= 0) narr(t, cam, out, k, { ...SMUG[k], dy: hopAt(t, fs), blink: 0 });
    else narr(t, cam, out, k, { expr: after(t, w.diwali) ? "smile" : "smile_closed", swaps: [w.diwali] });
  });
  const hd = M("hub", "hero_diya", [0, 0, 1.6]);
  out.glows.push({ p: [hd[0], hd[1] + 0.1, hd[2]], col: [1.2, 0.62, 0.24], r: 2.2 });
};

// ---------------- shot 16: Bali pops up at the door ----------------
const shotDoor = (t: number, cam: CamInfo, out: Stage, a: number) => {
  const w = W(), x = WX(), once = x.once, year = x.year;
  // a jack-in-the-box pop out of the top step: up past his mark (top of the overshoot at n 4-5), a bounce back down,
  // settled in ~12 f
  const n = Math.round((t - a) * FPS) - 1, H = 2.4;
  const off = n < 0 ? -H : -H * Math.exp(-0.34 * n) * Math.cos(0.62 * n);
  const db = M("hub", "door_bali", [0, 0.4, -4.23]), dw = M("hub", "door_woman", [-0.7, 0.2, -3.89]), dk = M("hub", "door_kid", [0.7, 0.61, -4.6]);
  const tPop = a + 3 / FPS;
  // Bali: a round-eyed "ta-da!" from the pop through the overshoot and settle (on "visits"), then on "once" a wave
  // and a wink at the lens (eye contact on "once a year"); no blinks through the gag
  const bExpr: Expr = n < 2 ? "grin" : !after(t, once) ? "awe" : "wink";
  act(out, cam, t, {
    o: GOD.bali, okey: "bali", i: 110, p: [db[0], db[1] + off, db[2]], noBlob: Math.abs(off) > 0.05,
    fo: { pose: after(t, once) ? "wave" : "cheer", expr: bExpr, k: after(t, once) ? q((t * 1.7) % 1, 12) : q(Math.min(1, Math.max(0, n) / 10), 10), side: -1, blink: 0 },
  });
  // the pop's dust: small, above the caption band, gone by ~1169
  FX.dustPuff(out, [db[0], db[1] + 0.27, db[2] + 0.12], 0.665, t, tPop - 1 / FPS, { seed: 16, dur: 0.28 });
  for (let i = 0; i < 5; i++) {
    const ang = -0.35 + (i / 4) * Math.PI * 0.7 + 0.15, r = 0.85 + 0.25 * hh(i, 16);
    FX.sparkle(out, [db[0] + Math.cos(Math.PI - ang) * r, db[1] + 1.55 + Math.sin(ang) * r * 0.8, db[2] + 0.25], 0.32, t, { t0: tPop + i * 0.04, dur: 0.45, seed: i, col: "#ffe08a" });
  }
  // the Maharashtrian woman doing aarti with the thali: eyes shut in prayer, a start at the pop, then delight
  const wExpr: Expr = t < tPop - LEAD ? "smile_closed" : t < tPop + 0.4 ? "awe" : "grin";
  act(out, cam, t, { o: N.maharashtra, okey: "nmaha", i: 13, p: dw, fo: { pose: "aarti", hold: "thali", k: q((t * 0.9) % 1, 16), expr: wExpr, facing: 1 }, flames: true, swaps: [tPop, tPop + 0.4] });
  // the kid with a sparkler held high on his outer side: round-eyed wonder at Bali through "once a", a grin on "year"
  const kExpr: Expr = t < tPop - LEAD ? "grin" : !after(t, year) ? "awe" : "grin";
  const kpl = act(out, cam, t, { o: kid(3), okey: "kid3", i: 74, p: dk, s: 0.74, fo: { pose: "raise", hold: "sparkler", expr: kExpr, side: 1, facing: -1, ...(t >= tPop - LEAD - 1 / FPS ? { blink: 0 } : {}) } });
  const hk = handPos(kid(3), { pose: "raise", hold: "sparkler", side: 1, facing: -1, light: light2D(cam, false), seed: (74 % 7) + 1 }).tip;
  if (hk) FX.sparkler(out, cardPoint(cam, kpl, hk[0], hk[1]), t, { light: true, size: 0.4 });
};

// ---------------- shot 18: the twist ----------------
const shotTwist = (t: number, cam: CamInfo, out: Stage) => {
  const w = W(), and = WX().twist, t0 = and - 0.05, t1 = w.hindu - 0.1;
  // the five: frame 1 of the twist IS the take (the scratch is a hard cut): wide round eyes, heads snapped toward the
  // newcomer on their side; on "Hindu" the second take, straight at the lens, rippling left to right with a little
  // hop. No blinks anywhere in the shot (a blink on a take reads as boredom)
  ORDER.forEach((k, j) => {
    const fs = Math.round(rippleAt(w.hindu, j) * FPS);
    if (since(t, fs) < 0) narr(t, cam, out, k, { expr: "doubletake", facing: k === 1 ? -1 : OUT[k], tilt: 8 * OUT[k], blink: 0 });
    else narr(t, cam, out, k, { expr: "shock", facing: 0, tilt: -3 * OUT[k], dy: hopAt(t, fs, 0.03), blink: 0 });
  });
  // the Jain woman (left) and the Sikh man (right) walk in along the foot of the plinth, step up onto the ends of the
  // bottom step and face the lens
  for (const k of [5, 6]) {
    const dir: 1 | -1 = k === 5 ? 1 : -1, end = markOf(k), from = M("hub", `n${k + 1}_in`, [end[0] - 1.2 * dir, end[1], end[2]]);
    const u = Math.min(1, Math.max(0, (t - t0) / (t1 - t0)));
    if (u < 1) {
      const x = from[0] + (end[0] - from[0]) * u, ax = Math.abs(x);
      const y = from[1] + (end[1] - from[1]) * glide((1.44 - ax) / 0.16); // up the 0.2 m step at its end (|x| 1.3)
      walker(t, cam, out, k, [x, y, end[2]], dir, Math.abs(x - from[0]));
    } else narr(t, cam, out, k, { expr: k === 5 ? "smile_closed" : "smile", facing: dir });
  }
};

// ---------------- shots 24 / 25: the callback ----------------
const shotCallback = (id: number, t: number, cam: CamInfo, out: Stage) => {
  const w = W(), x = WX(), seven = w.seven, laugh = x.answers2, lift = w.which;
  const fLift = frameOf(lift), fCrane = CRANE0;
  // eyes open (no blinks) while the "seven" take reads (to the laugh) and while the lamps are up (to the crane)
  const steady = inF(t, frameOf(seven) - 2, frameOf(laugh) - 1) || inF(t, fLift - 2, fCrane + 4);
  ORDER.forEach((k, j) => {
    const fTake = Math.round(rippleAt(seven, j) * FPS);
    if (after(t, lift)) {
      // "Which one did your family tell you?": the five raise their lamps high on their outer sides (the back row's
      // and the kid's over the front row, the front row's beside the newcomers' heads), open-eyed to the lens, a hop
      narr(t, cam, out, k, { expr: k === 1 ? "grin" : "smile", pose: "raise", side: OUTER[k], flame: 2.5, dy: hopAt(t, fLift, 0.03), ...(steady ? { blink: 0 } : { swaps: [lift] }) });
    } else if (after(t, laugh)) {
      // "seven answers": they crack up at themselves, two throw their lamps up in a cheer, the kid hops
      const cheer = k === 1 || k === 3;
      const hop = k === 1 ? 0.1 * Math.abs(Math.sin((t - laugh) * 9)) * Math.max(0, 1 - (t - laugh) / 0.9) : 0;
      narr(t, cam, out, k, { expr: "laugh", pose: cheer ? "cheer" : "hold", side: OUT[k], k: q(((t - laugh) * 2.2) % 1, 12), tilt: 7 * (j % 2 ? 1 : -1), dy: hop, swaps: [laugh] });
    } else if (since(t, fTake) >= 0) {
      // the "seven" take ripples left to right, a hop each, eyes wide open
      narr(t, cam, out, k, { expr: "doubletake", facing: k === 1 ? 1 : OUT[k], tilt: 6 * OUT[k], dy: hopAt(t, fTake, 0.03), blink: 0 });
    } else narr(t, cam, out, k, { expr: after(t, x.diwali2) ? "smile_closed" : "smile", swaps: [x.diwali2], ...(steady ? { blink: 0 } : {}) });
  });
  // the Jain woman and the Sikh man: warm and still (reverent: no comedy); on "Which" they hold their lamps up at the
  // chin, a big flame each (a lamp raised on their outer side would leave the frame at the ends of the row)
  for (const k of [5, 6]) {
    if (after(t, lift)) narr(t, cam, out, k, { expr: "smile", pose: "lift", flame: 2.0, ...(steady ? { blink: 0 } : { swaps: [lift] }) });
    else narr(t, cam, out, k, { expr: k === 5 ? "smile_closed" : "smile", facing: (k === 5 ? 1 : -1) });
  }
  // fireworks over the town, placed for the crane's final frame (bursts in the top third, over the lit roofs)
  if (id === 25) {
    showNF(out, [0, 21, -44], [14, 3, 6], t, { seed: 25, t0: w.which - 0.1, rate: 4.2, size: [13, 20] });
    showNF(out, [0, 17, -26], [10, 2, 4], t, { seed: 52, t0: w.which + 0.25, rate: 2.2, size: [7, 11] }); // nearer, low: seen early in the crane
  }
};

export const stage = (shot: ShotDef, t: number, f: number, cam: CamInfo, out: Stage) => {
  switch (shot.id) {
    case 1: return shot1(t, cam, out);
    case 16: return shotDoor(t, cam, out, shot.a / FPS);
    case 18: return shotTwist(t, cam, out);
    default: return shotCallback(shot.id, t, cam, out);
  }
};
