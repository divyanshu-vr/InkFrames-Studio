// The acting layer (owned by MOTION). A scene says what a character DOES as word-anchored keys (ActKey, times from
// timing.ts at()/atw()); track() turns them into ONE Act per character per frame; scenes/kit.ts act() applies that
// Act to the character's card (toon FrontOpts / SideOpts, plus world offsets: hop, lean, squash).
//
// How a key blends (every channel on its own clock, so an expression key and a pose key can overlap):
//   numbers (turn, tilt, nod, look, lookY, brow, lean, hop, squash, bend, shrug, hdx, hdy) ease out with a small
//     overshoot from wherever they were when the key started (an interrupted move continues smoothly);
//   the FACE (expr) blends from the previous expression (exprFrom / exprMix: toon.ts eases brows and mouth with
//     overshoot and closes the eyes through a lid when their kind changes);
//   the BODY (pose, hold, hold2, side, mode, sideView, sideMode, reach) blends from the previous body (from / mix,
//     nested when a key interrupts a running blend; toon.ts interpolates the arm polylines with overshoot);
//   talk fades in / out over 3 frames; lookAt glances jump in 3 frames (saccades).
// Keys land LEAD (2 f) before their time. `snap: true` = an instant comic pop. Beats (nod, browLift, hop, headShake,
// doubletake, shrug, squash, point, eyeroll, popup, faint, jolt) are additive gestures on top (decaying springs).
// idle() is the always-on life (breathing, weight shift, head sway, saccades, fidgets); visemeAt() the voice mouth.
//
// ROCKETS additions (MOTION, 2026-11-08). The pose phase k now EASES when a key changes only k (dur, default 7 f: a raise,
// a stoop, a sip), snaps with a pose change, or RUNS at `rate` cycles/s from its key (cycles); `freeze` stops the clock.
// A laughing face shakes the body (kit.act laughHeave; Act.laugh scales it, 0 = off). Poses bring their own crouch,
// bend, nod and a small head turn. New poses (side = the main hand's screen side; CAST props in brackets):
//   lash      k counts turns (rate ~0.8/s, done at k 6): the case of [swordRocket] held across the chest, the other hand
//             winds the cord, yank at k%1 0.74-0.86; Put.pad ~160 for the blade
//   light     k 0..1: [slowMatch] raised -> stooped, its ember on the nozzle of [rocketFire] (hold2) held low; no hold2 =
//             the rocket lies on the ground (ember low on the main side)
//   fire      [rocketFire] aimed low (a skimming shot): k 0 aim -> ~0.15 release (set hold: null) -> 1 follow-through
//   shoulder  [rocketStaff] on the shoulder, pennant up, head down (with mode "march"); profile: sideArm "shoulder"
//   spyglass  k 0..1: [spyglass] from the chest to the eye on the main side (it draws out), other hand on the hip
//   kneeslap  k cycle ~1.3/s: slap the thigh on the main side, the other hand on the belly (with expr "laugh")
//   sip       k 0..1: [teaCup] to the lips (hold2 = a saucer left at the chest, when CAST splits one off)
//   flag      k cycle ~1.4/s: [kerchiefSword] waved overhead; seated too (mode "sit" / "cross"); Put.pad ~160
//   heart     hand on heart (side = the heart's screen side); grip: both hands on a rail (k cycle = tremble)
//   scribble  k cycle ~1-1.5/s: [letterPencil] as hold2 (no hold): the writing hand follows its pencil, a line per cycle
//   bite      no prop = nail-biting at the mouth corner (k cycle ~2.5/s = nibble); flick with no prop: two fingers out
// Profile: sideMode "stoop" + sideArm "fire" (k as front). Cheer that freezes: pose "cheer" with rate, then
// { freeze: t } (idle, cycles, blinks stop; the face can still change). Long props: Put.pad; a prop tip: kit tipWorld().
//
// BIRBAL additions (MOTION, 2026-11-13; the faces are untouched). THE API NOTE FOR THE SCENE AGENTS: each example is
// an Act (ActKey.a). One-arm poses take `side` (-1 / 1 = the acting hand's screen side) and work standing and in mode
// "squat" / "heels" / "cross" (the other hand rests on its knee; hold2 = a prop in it). Sheets: out/birbal/motion/m_*.png
//   feed      { mode: "squat", pose: "feed", side: -1, hold: "twig", k: 0 }, then { k: 1 } (the low reach), { hold: null, k: 0 }
//   fan       { pose: "fan", side: -1, hold: "palmFan", rate: 2.2 } ... { rate: 0, k: 3 } = three strokes; amp = how hard
//   chin      { pose: "chin", side: 1, rate: 3 }   chin on fist; the other hand DRUMS its fingers with k (rate 0 = still)
//   finger    { pose: "finger", side: 1, hold2: "palmFan" }   one calm raised finger (hold = a glass in that hand)
//   aim       { pose: "aim", side: -1, hold: "palmFan", k: -0.25 }, then { k: 0 } with dur 40: the fan (no hold: a finger)
//             points along k TURNS on screen (0 right, -0.25 up, +-0.5 left, 0.25 down); kit.aimK(cam, p, target, h) aims it
//   sweep     { pose: "sweep", side: 1, k: 0 }, then { k: 1 } with dur 12   the open hand flung across a crowd
//   armsup    { pose: "armsup", k: 1 } with dur 5, then { k: 0 } with dur 60   BOTH arms thrown up, sinking slowly
//   dip tuck  profile: { sideView: true, sideMode: "stoop", sideArm: "dip", k: 1 } with dur 14; the yelp: { sideMode:
//             "stand", sideArm: "tuck", expr: "hot_ouch" } + the "jolt" beat. Front-on: pose "dip" (k 0..1), pose "tuck"
//   give      { pose: "give", side: 1, hold: "casket@1", k: 0 }, then { k: 1 }   ("name@k" = the prop's own phase: lid open)
//   heavy     { pose: "heavy", hold: "casket@1", k: 0 }, then { k: 1 } with dur 10   takes it and sags (+ the "sag" beat)
//   wade hug  { mode: "stroll", pose: "wade", rate: 1.2 };  { pose: "hug", rate: 2.5, shiver: 1, expr: "pained" }
//   catch out { pose: "catch", side: 1, reach: { side: 1, at: P } } a cupped palm;  { pose: "out", side: 1 } a hand held out
//   salute    { pose: "salute", side: -1 }   the palm to the forehead, the head bent (profile: sideArm "salute")
//   stir      { pose: "stir", rate: 1.6 } brisk; { rate: 0.85, amp: 0.75 } tired; { rate: 0.45, amp: 0.5 } one weak turn
//   others    { pose: "waist" } (the court's idle);  { pose: "titter", side: 1, expr: "laugh" };  { mode: "squat", pose:
//             "toast", rate: 0.6 };  { pose: "toast_side", side: -1 };  { pose: "tap", rate: 2.2 } (hips + a tapping foot)
// Profile arms (sideArm): dip, tuck, out, cup, salute, aim (k = turns in the card's own facing: 0 ahead, -0.25 up), stir,
// toast, give. A sideMode change now blends the legs: { sideMode: "stand" } with dur 4 after a walk = he STOPS DEAD.
// Act.shiver 0..1 (trembling in gusts; above 0.3 the teeth chatter on a toothy expr: "pained", "nervous"), Act.pant 0..1
// (chest, shoulders, open mouth), Act.amp. Beats: "breath" (ONE deep breath), "slump" (the drop; dur = how long it
// stays), "rise" (with { mode: "stand" }, dur 5: standing up fast), "step" (+ kit.stepTo(a, b, t, t0): one step back),
// "sag". kit.act pads the card of a long reach by itself. idle tier "extra" now sways, steps and breathes (still cached).
import type { Expr, Pose, Held, Talk, FrontOpts, SideOpts, FaceFrom, Viseme } from "../toon";
import type { V3 } from "../sets/types";
import { LEAD } from "../cast";
import { FPS, CW, hh } from "../timing";
import VIS_JSON from "../../../../public/birbal/visemes.json";

export type { Talk };
/** an arm reaching for a world point (or the act's lookAt target), amount 0..1 */
export type ActReach = { side: -1 | 1; at: V3 | "lookAt"; amt?: number };
/** what one character does at one frame. Every field is optional: unset = the character's default / previous key. */
export type Act = {
  /** face: any toonbase Expr (MOTION adds side_eye, deadpan, scoff, frozen_smile, faint, cradle_awe, evil_grin,
   *  sly_wink, puffed, hot_ouch, hmph, eyeroll, bite, talk_smile) */
  expr?: Expr;
  /** arm pose (toonbase Pose), its phase 0..1 (wave sway, drum hit, hammer / scissors / shovel / juggle cycle, flick,
   *  slap), and which arm does a one-arm pose */
  pose?: Pose; k?: number; side?: -1 | 1;
  /** props in the main hand / the second hand: built-in Held names or registerHold() names from props.ts */
  hold?: Held | null; hold2?: Held | null;
  /** head: turn -1..1 (yaw: -1 = toward screen-left, 1 = screen-right), tilt (deg, roll about the neck), nod -1..1
   *  (+ = chin down) */
  turn?: number; tilt?: number; nod?: number;
  /** eyes: a glance -1..1 relative to the head (+ = screen right), lookY (-1 up .. 1 down), or a world point / "cam"
   *  to look at (kit.act() resolves it) */
  look?: number; lookY?: number; lookAt?: V3 | "cam";
  /** extra brow lift (+) / furrow (-) in face units */
  brow?: number;
  /** mouth: true = lip-sync to the voice (visemes.json), "mime" = flap with the narration rhythm, number = open 0..1 */
  talk?: Talk;
  /** body: lean (deg, card roll about the feet: weight shift, falls), bend (deg, upper body about the hips), hop
   *  (m up; negative = below the mark, e.g. hidden behind a wall), squash (+ squash / - stretch, ~0.1), shrug 0..1,
   *  breath (-1..1), hdx / hdy (head offset, design units) */
  lean?: number; bend?: number; hop?: number; squash?: number; shrug?: number; breath?: number; hdx?: number; hdy?: number;
  /** arm IK toward a world point */
  reach?: ActReach | null;
  /** sand on the face (face-plant), 0..1; the hat has flown off (stage drawHat() as a flying card) */
  dirt?: number; hatOff?: boolean;
  /** secondary motion of the hat / turban (set by track(): a damped spring driven by the head's own motion) */
  hat?: { a: number; dx: number; dy: number };
  /** front-view body mode (FrontOpts.mode: stand / stroll / march / sit / fall / squat / heels) and its cycle phase */
  mode?: FrontOpts["mode"]; phase?: number;
  /** profile card instead of the front view, with its own mode (SideOpts.mode: walk / stand / kneel / ...) and its
   *  near-arm action (SideOpts.arm: tassel / hold / wave / namaste) */
  sideView?: boolean; sideMode?: SideOpts["mode"]; sideArm?: SideOpts["arm"];
  /** ROCKETS: k advances `rate` cycles/s from this key (0 = stop); `freeze` = story time from which idle, cycles, blinks
   *  and talk motion stand still (the cheer that freezes); `laugh` = strength of the laughing body (default 1, 0 = off) */
  rate?: number; freeze?: number; laugh?: number;
  /** BIRBAL: amp = the size of a cycle pose's movement (stir, fan; default 1; a change blends like a pose change);
   *  shiver 0..1 = trembling with cold (and chattering teeth above 0.3); pant 0..1 = panting. Both ease like numbers */
  amp?: number; shiver?: number; pant?: number;
  // ---- set by track() ----
  /** BODY blend: the act being left (nested when interrupted) and the progress 0..1 into this one */
  from?: Act; mix?: number;
  /** FACE blend: the expression being left and the progress 0..1 */
  exprFrom?: FaceFrom; exprMix?: number;
  /** talk strength 0..1 (fades over 3 f) */
  talkK?: number;
  /** look-at glance blend: the previous target and the progress 0..1 */
  lookAtFrom?: V3 | "cam"; lookAtMix?: number;
};

/** an acting key: from story time t (s; at()/atw() - LEAD is applied by track) blend into `a` over `dur` frames
 *  (default: face 6, body 7, head turn 7, brows 7, lean 10, look 3); `snap` = an instant comic pop (no blend) */
export type ActKey = { t: number; a: Act; dur?: number; snap?: boolean };

/** an additive gesture on top of the track */
export type Beat = {
  t: number;
  kind: "nod" | "browLift" | "hop" | "headShake" | "doubletake" | "shrug" | "squash" | "point" | "eyeroll" | "popup" | "faint" | "faceplant" | "jolt"
    // BIRBAL: breath (ONE deep breath: dur ~44 f), slump (the drop: shoulders and head sink and STAY for dur f, default 90),
    // rise (standing up fast: use with a mode key to "stand"), step (the body of one step of dur f, default 9; amp < 0 =
    // a step back), sag (a sudden weight: the knees give and stay bent for dur f, default 60)
    | "breath" | "slump" | "rise" | "step" | "sag";
  /** strength (1 = normal; nod / shake / eyeroll / doubletake: sign = direction), length in frames, a world target for
   *  "point" (and the side of the pointing arm) */
  amp?: number; dur?: number; target?: V3; side?: -1 | 1;
};

/** numeric fields that ADD when acts are layered (idle + track + beats); everything else overrides */
const ADD = ["turn", "tilt", "nod", "brow", "lean", "hop", "squash", "look", "lookY", "bend", "shrug", "breath", "hdx", "hdy", "dirt", "shiver", "pant"] as const;
type NumKey = (typeof ADD)[number];
/** layer b over a (numeric body / head offsets add, the rest of b overrides) */
export const addAct = (a: Act, b: Act): Act => {
  const r: Act = { ...a, ...b };
  for (const k of ADD) if (a[k] !== undefined && b[k] !== undefined) (r as Record<string, unknown>)[k] = (a[k] as number) + (b[k] as number);
  return r;
};

// ---------------- easing ----------------
const clamp = (x: number, a: number, b: number) => Math.max(a, Math.min(b, x));
const sm = (x: number) => { const t = clamp(x, 0, 1); return t * t * (3 - 2 * t); };
/** ease-out with a small overshoot (s 1.3 ~ 6 %), lands exactly on 1 */
export const easeBack = (x: number, s = 1.3) => { const y = clamp(x, 0, 1) - 1; return 1 + (s + 1) * y * y * y + s * y * y; };
/** decaying spring 0 -> 1 -> 0 ... (period P frames, decay tau frames), starts at 0 with a positive lobe */
const spring = (x: number, P: number, tau: number) => (x < 0 ? 0 : Math.exp(-x / tau) * Math.sin((2 * Math.PI * x) / P));
/** attack / hold / release envelope over frames */
const env = (x: number, a: number, h: number, r: number) => (x < 0 ? 0 : x < a ? sm(x / a) : x < a + h ? 1 : x < a + h + r ? 1 - sm((x - a - h) / r) : 0);

// ---------------- track ----------------
const NUM: NumKey[] = ["turn", "tilt", "nod", "look", "lookY", "brow", "lean", "hop", "squash", "bend", "shrug", "hdx", "hdy", "dirt", "shiver", "pant"];
const NUM_DUR: Record<NumKey, number> = { turn: 7, tilt: 8, nod: 6, look: 3, lookY: 3, brow: 7, lean: 10, hop: 6, squash: 4, bend: 9, shrug: 6, breath: 8, hdx: 6, hdy: 6, dirt: 4, shiver: 12, pant: 10 };
/** overshoot per channel (s of easeBack): head turns and brows overshoot, glances snap */
const NUM_OS: Record<NumKey, number> = { turn: 1.6, tilt: 1.4, nod: 1.2, look: 0.6, lookY: 0.6, brow: 1.8, lean: 1.2, hop: 1.0, squash: 0.8, bend: 1.2, shrug: 1.5, breath: 0, hdx: 1.2, hdy: 1.2, dirt: 0, shiver: 0, pant: 0 };
const BODY = ["pose", "k", "side", "hold", "hold2", "mode", "phase", "sideView", "sideMode", "sideArm", "reach", "hatOff", "amp"] as const;
type BodyAct = Pick<Act, (typeof BODY)[number]>;
const bodyOf = (a: Act): BodyAct => { const r: Record<string, unknown> = {}; for (const k of BODY) if (k in a) r[k] = a[k]; return r as BodyAct; };
const bodyChanges = (cur: BodyAct, a: Act) => BODY.some((k) => k in a && k !== "k" && k !== "phase" && JSON.stringify(a[k]) !== JSON.stringify(cur[k]));
type NumS = { from: number; to: number; s: number; d: number; os: number };
const numAt = (n: NumS, t: number) => (n.d <= 0 ? n.to : n.from + (n.to - n.from) * easeBack((t - n.s) * FPS / n.d, n.os));

/** the Act at story time t: `base`, then every key whose time (minus LEAD) has passed, each channel blending on its own
 *  clock (see the header), then the beats, then the hat's secondary motion. Pure function of t. */
export const track = (t: number, keys: readonly ActKey[], base: Act = {}, beats: readonly Beat[] = []): Act => {
  const a = trackCore(t, keys, base, beats);
  const h = hatLag(t, (tt) => (tt === t ? a : trackCore(tt, keys, base, beats)));
  if (Math.abs(h.a) > 0.05 || Math.abs(h.dx) > 0.1 || Math.abs(h.dy) > 0.1) a.hat = h;
  return a;
};
/** the head's motion as the hat feels it: roll (deg), height (design units, up), sideways (design units) */
const headSig = (a: Act): [number, number, number] => [
  (a.tilt ?? 0) + (a.bend ?? 0) + (a.lean ?? 0),
  (a.hop ?? 0) / 0.00216 - (a.hdy ?? 0) - 700 * (a.squash ?? 0) - 40 * (a.nod ?? 0),
  (a.hdx ?? 0) + 26 * (a.turn ?? 0) - 12 * (a.lean ?? 0),
];
/** secondary motion of a hat / turban: a damped spring (period ~10 f, damping 0.3) on each channel, driven by the head's
 *  acceleration over the last 24 frames. Overlap and settle, still a pure function of t (the past is re-evaluated). */
const HAT_K = 24, HAT_W = (2 * Math.PI) / 10, HAT_Z = 0.3;
const hatLag = (t: number, at: (t: number) => Act): { a: number; dx: number; dy: number } => {
  const sig: [number, number, number][] = [];
  for (let k = HAT_K + 1; k >= 0; k--) sig.push(headSig(at(t - k / FPS)));
  const y = [0, 0, 0], v = [0, 0, 0];
  for (let n = 1; n < sig.length - 1; n++) for (let c = 0; c < 3; c++) {
    const acc = sig[n + 1][c] - 2 * sig[n][c] + sig[n - 1][c];
    v[c] += -HAT_W * HAT_W * y[c] - 2 * HAT_Z * HAT_W * v[c] - acc;
    y[c] += v[c];
  }
  return { a: clamp(y[0] * 0.9, -14, 14), dy: -clamp(y[1] * 0.8, -2, 40), dx: clamp(y[2] * 0.7, -16, 16) };
};
const trackCore = (t: number, keys: readonly ActKey[], base: Act = {}, beats: readonly Beat[] = []): Act => {
  const ks = keys.slice().sort((a, b) => a.t - b.t);
  const num: Partial<Record<NumKey, NumS>> = {};
  for (const k of NUM) if (base[k] !== undefined) num[k] = { from: base[k]!, to: base[k]!, s: -1e9, d: 0, os: 1 };
  let face = { cur: base.expr, from: undefined as FaceFrom | undefined, s: -1e9, d: 0 };
  let body = { cur: bodyOf(base), from: undefined as Act | undefined, s: -1e9, d: 0 };
  let talk = { cur: base.talk, prev: undefined as Talk | undefined, s: -1e9 };
  let look = { cur: base.lookAt, from: undefined as V3 | "cam" | undefined, s: -1e9 };
  let rest: Act = {};
  // the pose phase k (ROCKETS): eased when a key changes only k, snapped with a pose change (the body blend carries it),
  // or running at `rate` cycles/s from its key; `freeze` stops the clock
  let frz = base.freeze ?? Infinity;
  let kq = { from: base.k ?? 0, to: base.k ?? 0, s: 0, d: 0, rate: base.rate ?? 0, on: base.k !== undefined || !!base.rate };
  const kAt = (tt: number) => { const t2 = Math.min(tt, frz); return kq.rate ? kq.to + (t2 - kq.s) * kq.rate : kq.d > 0 ? kq.from + (kq.to - kq.from) * sm(((t2 - kq.s) * FPS) / kq.d) : kq.to; };
  for (const k of ks) {
    const ts = k.t - LEAD;
    if (t < ts) break;
    const a = k.a, snap = !!k.snap;
    for (const f of NUM) {
      const v = a[f];
      if (v === undefined) continue;
      const st = num[f], now = st ? numAt(st, ts) : 0;
      num[f] = { from: now, to: v, s: ts, d: snap ? 0 : k.dur ?? NUM_DUR[f], os: NUM_OS[f] };
    }
    if (a.expr !== undefined && a.expr !== face.cur) {
      const m = face.d > 0 ? ((ts - face.s) * FPS) / face.d : 1;
      const from: FaceFrom | undefined = face.cur === undefined ? undefined : m >= 1 || face.from === undefined ? face.cur : { expr: face.cur, from: face.from, mix: m };
      face = { cur: a.expr, from: snap ? undefined : from, s: ts, d: snap ? 0 : k.dur ?? 6 };
    }
    const kNow = kq.on ? kAt(ts) : body.cur.k ?? 0;
    if (kq.on) body.cur = { ...body.cur, k: kNow };
    const changed = bodyChanges(body.cur, a);
    if (changed) {
      const m = body.d > 0 ? ((ts - body.s) * FPS) / body.d : 1;
      const from: Act = m >= 1 || !body.from ? { ...body.cur } : { ...body.cur, from: body.from, mix: m };
      body = { cur: { ...body.cur, ...bodyOf(a) }, from: snap ? undefined : from, s: ts, d: snap ? 0 : k.dur ?? 7 };
    } else if ("phase" in a) body.cur = { ...body.cur, phase: a.phase };
    if (a.freeze !== undefined) frz = a.freeze;
    if (a.rate !== undefined) kq = { from: kNow, to: a.k ?? kNow, s: ts, d: 0, rate: a.rate, on: true };
    else if (a.k !== undefined) kq = changed || snap ? { from: a.k, to: a.k, s: ts, d: 0, rate: 0, on: true } : { from: kNow, to: a.k, s: ts, d: k.dur ?? 7, rate: 0, on: true };
    if (a.talk !== undefined && a.talk !== talk.cur) talk = { cur: a.talk, prev: talk.cur, s: snap ? -1e9 : ts };
    if (a.lookAt !== undefined && a.lookAt !== look.cur) look = { cur: a.lookAt, from: look.cur, s: ts };
    rest = { ...rest, ...(a.breath !== undefined ? { breath: a.breath } : {}), ...(a.freeze !== undefined ? { freeze: a.freeze } : {}), ...(a.laugh !== undefined ? { laugh: a.laugh } : {}) };
  }
  const r: Act = { ...base, ...rest, ...body.cur };
  if (kq.on) r.k = kAt(t);
  for (const f of NUM) { const st = num[f]; if (st) r[f] = numAt(st, t); }
  if (face.cur !== undefined) {
    r.expr = face.cur;
    const m = face.d > 0 ? ((t - face.s) * FPS) / face.d : 1;
    if (m < 1 && face.from !== undefined) { r.exprFrom = face.from; r.exprMix = Math.max(0, m); }
  }
  const bm = body.d > 0 ? ((t - body.s) * FPS) / body.d : 1;
  if (bm < 1 && body.from) { r.from = body.from; r.mix = Math.max(0, bm); }
  // talk: 3-frame fade in / out (switching between lip sync and mime is instant)
  const isOn = (x: Talk | undefined) => x !== undefined && x !== false && x !== 0;
  const tk = talk.s > -1e8 ? clamp(((t - talk.s) * FPS) / 3, 0, 1) : 1;
  if (isOn(talk.cur)) { r.talk = talk.cur; r.talkK = isOn(talk.prev) ? 1 : tk; }
  else if (isOn(talk.prev) && tk < 1) { r.talk = talk.prev; r.talkK = 1 - tk; }
  else { r.talk = talk.cur; r.talkK = 0; }
  if (look.cur !== undefined) {
    r.lookAt = look.cur;
    const lm = ((t - look.s) * FPS) / 3;
    if (lm < 1 && look.from !== undefined) { r.lookAtFrom = look.from; r.lookAtMix = Math.max(0, lm); }
  }
  return beats.length ? applyBeats(r, t, beats) : r;
};

// ---------------- beats ----------------
/** one beat's contribution at story time t: additive numbers, plus optional overrides with an envelope */
const beatAt = (b: Beat, t: number): { add: Partial<Record<NumKey, number>>; expr?: Expr; exprK?: number; reach?: ActReach } | null => {
  const x = (t - (b.t - LEAD)) * FPS, A = b.amp ?? 1, D = b.dur;
  if (x < 0) return null;
  switch (b.kind) {
    case "nod": {
      // chin dips on a decaying spring (first dip ~3 f), with a small head drop
      const d = D ?? 18;
      if (x > d) return null;
      const s = spring(x, 11, 6.5) * A;
      return { add: { nod: 0.5 * s, hdy: 9 * s, bend: 1.6 * s, brow: 0.8 * Math.abs(s) } };
    }
    case "browLift": {
      const d = D ?? 16;
      const e = env(x, 5, Math.max(0, d - 11), 6);
      return e > 0 || x < d ? { add: { brow: 4.5 * A * e, nod: -0.06 * A * e } } : null;
    }
    case "hop": {
      // 3 f crouch, airborne d f (stretch), landing squash that springs back
      const d = D ?? 10;
      if (x > d + 14) return null;
      if (x < 3) return { add: { squash: 0.1 * A * sm(x / 3), hdy: 3 * sm(x / 3) } };
      if (x < 3 + d) { const s = (x - 3) / d; return { add: { hop: 0.22 * A * 4 * s * (1 - s), squash: -0.08 * A * (1 - Math.abs(2 * s - 1)) } }; }
      const y = x - 3 - d;
      return { add: { squash: 0.13 * A * Math.exp(-y / 3) * Math.cos(y * 0.9), hdy: 4 * Math.exp(-y / 3) } };
    }
    case "headShake": {
      const d = D ?? 20;
      if (x > d) return null;
      return { add: { turn: 0.34 * A * Math.sin((2 * Math.PI * x) / 7) * Math.exp(-x / (d * 0.6)), tilt: -2 * A * Math.sin((2 * Math.PI * x) / 7) * Math.exp(-x / (d * 0.6)) } };
    }
    case "doubletake": {
      // glance away (4 f), back to neutral, then SNAP: head jerks back and up, eyes go wide, a stretch, settle
      const d = D ?? 26;
      if (x > d) return null;
      const g = x < 8 ? Math.sin((Math.PI * x) / 8) : 0;
      const k = x >= 8 ? x - 8 : -1;
      const snapE = k < 0 ? 0 : env(k, 1.5, d - 16, 6);
      const sp = k < 0 ? 0 : spring(k, 9, 5);
      return {
        add: { turn: -0.32 * A * g + 0.12 * A * sp, hdy: -7 * snapE - 4 * sp, nod: -0.35 * snapE, squash: -0.07 * sp, brow: 6 * snapE },
        expr: "doubletake", exprK: k < 0 ? 0 : clamp(k / 2, 0, 1) * (x > d - 6 ? clamp((d - x) / 6, 0, 1) : 1),
      };
    }
    case "shrug": {
      const d = D ?? 22;
      const e = env(x, 5, Math.max(0, d - 12), 7);
      if (x > d) return null;
      return { add: { shrug: 0.9 * A * e, tilt: 6 * A * e, brow: 3 * e, hdy: 2 * e } };
    }
    case "squash": {
      if (x > 14) return null;
      return { add: { squash: 0.12 * A * Math.exp(-x / 3) * Math.cos((2 * Math.PI * x) / 8) } };
    }
    case "point": {
      const d = D ?? 24;
      if (x > d || !b.target) return null;
      return { add: { lean: 1.5 * A * env(x, 4, d - 10, 6) }, reach: { side: b.side ?? 1, at: b.target, amt: env(x, 5, d - 11, 6) } };
    }
    case "eyeroll": {
      // white eyes, pupils sweep up and across under the lids, the head tips back and sideways
      const d = D ?? 20;
      if (x > d + 4) return null;
      const s = clamp(x / d, 0, 1), e = env(x, 4, d - 8, 6);
      return { add: { look: 0.9 * A * Math.cos(Math.PI * s) * e, lookY: -0.9 * Math.sin(Math.PI * s) * e, tilt: 6 * A * Math.sin(Math.PI * s), nod: -0.25 * Math.sin(Math.PI * s) }, expr: "eyeroll", exprK: e };
    }
    case "popup": {
      // up from behind something (hop from -1.2 m) with a stretch, overshoot and a squash at the top
      const d = D ?? 9;
      if (x > d + 16) return null;
      if (x < d) { const s = x / d; return { add: { hop: -1.25 * A * (1 - easeBack(s, 2.2)), squash: -0.1 * Math.sin(Math.PI * s) } }; }
      const y = x - d;
      return { add: { squash: 0.1 * Math.exp(-y / 3.5) * Math.cos(y * 0.8) } };
    }
    case "faint": {
      // stiff topple (card roll about the feet, accelerating like a plank), bounce on landing, then lie there
      const d = D ?? 13;
      const s = clamp(x / d, 0, 1), fall = s * s * s, y = x - d, land = x > d ? Math.exp(-y / 3) * Math.cos(y * 1.1) : 0;
      return { add: { lean: 86 * A * fall - 5 * A * land, squash: x > d ? 0.1 * land : -0.03 * s, hdy: x > d ? 9 * Math.exp(-y / 4) * Math.cos(y * 0.8) : 0,
        hop: x > d ? 0.035 * Math.exp(-y / 4) * Math.abs(Math.sin(y * 0.55)) : 0 }, expr: "faint", exprK: clamp(x / 3, 0, 1) };
    }
    case "faceplant": {
      // a fast forward topple (card roll toward the sign of amp), a HARD landing: big squash, two body bounces, the
      // head flops, sand on the face (dirt), a dizzy face with the tongue out; then lies there. Stage the hat flying
      // off with hatOff + drawHat, the dust puff with the effects (COINS)
      const d = D ?? 9, dir = Math.sign(A) || 1, s = clamp(x / d, 0, 1);
      if (x < d) return { add: { lean: -88 * dir * Math.pow(s, 2.2), squash: -0.05 * s, hdy: -4 * s }, expr: "shock", exprK: clamp(x / 2, 0, 1) };
      const y = x - d, e = Math.exp(-y / 3.5);
      return { add: { lean: -88 * dir + 5 * dir * e * Math.sin(y * 0.9), squash: 0.26 * Math.exp(-y / 2.5) * Math.cos(y * 0.95), hop: 0.06 * e * Math.abs(Math.sin(y * 0.5)),
        hdy: 14 * e * Math.cos(y * 0.8), tilt: 12 * dir * Math.exp(-y / 6) * Math.sin(y * 0.6), dirt: clamp(y / 2, 0, 1) }, expr: "dizzy", exprK: clamp(y / 2, 0, 1) };
    }
    case "jolt": {
      if (x > 16) return null;
      const sp = spring(x, 10, 5);
      return { add: { squash: -0.08 * A * sp, hdy: -6 * A * sp, brow: 5 * A * env(x, 1, 6, 8), nod: -0.2 * A * sp } };
    }
    // ---------------- BIRBAL ----------------
    case "breath": {
      // ONE deep breath: the chest fills and lifts the shoulders and the head (in over 40 % of the beat), a short hold,
      // then a long breath out that sinks a little below rest
      const d = D ?? 44, s = x / d;
      if (x > d + 12) return null;
      const up = s < 0.4 ? sm(s / 0.4) : s < 0.52 ? 1 : s < 1 ? 1 - sm((s - 0.52) / 0.48) : 0, out = s > 0.52 ? Math.sin(Math.PI * clamp((s - 0.52) / 0.75, 0, 1)) : 0;
      return { add: { breath: 2.2 * A * up - 0.8 * A * out, shrug: 0.5 * A * up - 0.12 * A * out, hdy: -7 * A * up + 3 * A * out, squash: -0.03 * A * up + 0.012 * A * out, nod: -0.14 * A * up + 0.08 * A * out, bend: -1.2 * A * up } };
    }
    case "slump": {
      // the DROP: the shoulders fall, the head sinks and tips, the body gives; it stays down for dur frames, then eases back
      const d = D ?? 90, e = env(x, 9, Math.max(0, d - 9), 16), b = spring(x, 12, 6);
      if (x > d + 16) return null;
      return { add: { shrug: -0.3 * A * e, hdy: (9 * e + 3 * b) * A, nod: 0.3 * A * e, bend: 2.2 * A * e, squash: 0.022 * A * e + 0.012 * A * b, tilt: 3 * A * e } };
    }
    case "rise": {
      // standing up FAST: a 2-frame crouch, a stretch as he shoots up, a small overshoot off the ground, a settle
      if (x > 24) return null;
      if (x < 2) return { add: { squash: 0.06 * A * sm(x / 2), hdy: 4 * sm(x / 2) } };
      const y = x - 2, sp = spring(y, 9, 4.5);
      return { add: { squash: -0.11 * A * sp, hop: 0.05 * A * Math.max(0, sp), hdy: -6 * A * sp, nod: -0.18 * A * sp, brow: 3 * env(y, 1, 6, 8) } };
    }
    case "step": {
      // the body of ONE step (kit.stepTo moves the feet): a small hop, the body tips against the direction, a landing squash
      const d = D ?? 9;
      if (x > d + 12) return null;
      if (x < d) { const s = Math.sin((Math.PI * x) / d); return { add: { hop: 0.045 * Math.abs(A) * s, squash: -0.03 * s, bend: -3 * A * s, hdy: 3 * s } }; }
      const y = x - d;
      return { add: { squash: 0.05 * Math.exp(-y / 3) * Math.cos(y * 0.9), hdy: 4 * Math.exp(-y / 3) } };
    }
    case "sag": {
      // a sudden weight in the arms: the knees give (a squash that bounces and stays), the head dips
      const d = D ?? 60, e = env(x, 3, Math.max(0, d - 3), 10), sp = spring(x, 10, 5);
      if (x > d + 10) return null;
      return { add: { squash: (0.035 * e + 0.05 * sp) * A, nod: 0.16 * A * e + 0.1 * sp, bend: 2 * A * e, hdy: 5 * A * sp } };
    }
  }
  return null;
};
const applyBeats = (a: Act, t: number, beats: readonly Beat[]): Act => {
  let r: Act = { ...a };
  for (const b of beats) {
    const c = beatAt(b, t);
    if (!c) continue;
    for (const [k, v] of Object.entries(c.add) as [NumKey, number][]) r[k] = (r[k] ?? 0) + v;
    if (c.expr && (c.exprK ?? 0) > 0.001) {
      // the beat's face blends over the track's (and back as its envelope falls)
      const base: FaceFrom | undefined = r.expr === undefined ? undefined : r.exprFrom !== undefined && r.exprMix !== undefined ? { expr: r.expr, from: r.exprFrom, mix: r.exprMix } : r.expr;
      r = { ...r, expr: c.expr, exprFrom: base ?? "neutral", exprMix: c.exprK };
    }
    if (c.reach && (c.reach.amt ?? 0) > 0.001) r.reach = c.reach;
  }
  return r;
};

/** speech-beat nods (and brow lifts on the most stressed words) for the words spoken in [t0, t1): longer / louder words
 *  get bigger nods; alternating small head turns keep a talker alive. amp scales everything. */
export const speechBeats = (t0: number, t1: number, amp = 1, seed = 1): Beat[] => {
  const out: Beat[] = [];
  let n = 0;
  for (const c of CW) {
    if (c.s < t0 || c.s >= t1) continue;
    const len = c.e - c.s, word = c.text.replace(/[^a-z]/gi, "");
    const stress = clamp((len - 0.14) / 0.3, 0, 1) * (word.length > 3 ? 1 : 0.55) + visPeak(c.s, c.e) * 0.6;
    if (stress > 0.35) out.push({ t: c.s, kind: "nod", amp: amp * (0.55 + 0.8 * stress) * (hh(seed, n) < 0.5 ? 1 : 0.8) });
    if (stress > 0.85 && n % 2 === 0) out.push({ t: c.s, kind: "browLift", amp: amp * 0.7, dur: Math.round(len * FPS) + 8 });
    n++;
  }
  return out;
};

/** a listener's beats for the words spoken in [t0, t1): small nods and head tilts ~0.25 s after the speaker's stressed
 *  words (a listener reacts after hearing), alternating sides. amp scales them; sign < 0 = a doubtful listener (the head
 *  shakes a little instead of nodding). */
export const listenBeats = (t0: number, t1: number, amp = 1, seed = 2): Beat[] => {
  const out: Beat[] = [];
  let n = 0;
  for (const c of CW) {
    if (c.s < t0 || c.s >= t1) continue;
    const len = c.e - c.s, stress = clamp((len - 0.16) / 0.3, 0, 1) + visPeak(c.s, c.e) * 0.5;
    if (stress > 0.55 && hh(seed, n) < 0.75) out.push({ t: c.s + 0.25, kind: amp < 0 ? "headShake" : "nod", amp: Math.abs(amp) * (amp < 0 ? 0.35 : 0.5 + 0.4 * stress), dur: amp < 0 ? 14 : 16 });
    n++;
  }
  return out;
};

// ---------------- idle ----------------
const TAU = Math.PI * 2;
/** idle motion of character `i` at story time t, as an additive Act: breathing, weight shift (lean about the feet),
 *  upper-body sway, head sway, saccades, and a fidget every 2-4 s (head tip, shoulder lift, weight step, brow twitch,
 *  glance). tier "hero" = full idle (redraws every frame), "extra" = cheap idle for background people (card-level
 *  lean + breathing squash only, so their drawing stays cached). Pure function of (t, i). */
export const idle = (t: number, i: number, tier: "hero" | "extra" = "hero"): Act => {
  const ph = (k: number) => hh(i, k) * TAU, rate = (k: number, a: number, b: number) => a + (b - a) * hh(i, k);
  const breathe = Math.sin((TAU * t) / rate(1, 3.1, 3.9) + ph(2));
  if (tier === "extra") {
    // BIRBAL: a held crowd must not stand still (the film is mostly holds). Still card-level only (the drawing stays
    // cached): a slow sway with a quicker one on top, breathing (the card stretches and lifts a hair), and a weight
    // step from foot to foot every 3-6 s
    const st = extraStep(t, i);
    return { lean: 1.0 * Math.sin((TAU * t) / rate(3, 4.2, 6.2) + ph(4)) + 0.6 * Math.sin((TAU * t) / rate(5, 1.5, 2.2) + ph(6)) + st[0],
      squash: -0.009 * breathe + 0.004 * Math.sin((TAU * t) / rate(7, 2.3, 3.1) + ph(8)) + st[1],
      hop: 0.003 * (1 + Math.sin((TAU * t) / rate(9, 1.05, 1.45) + ph(10))) };
  }
  // weight shift: the whole body rocks over the feet (lean), the upper body sways at the hips, the knees give a little
  // the main rock is a loop: sideways (lean) with a dip in quadrature (squash), so the body never comes to a dead stop
  const wl = (TAU * t) / rate(3, 3.0, 3.9) + ph(4);
  const lean = 2.0 * Math.sin(wl) + 0.6 * Math.sin((TAU * t) / rate(5, 1.5, 2.0) + ph(6));
  const bend = 1.7 * Math.sin((TAU * t) / rate(7, 2.5, 3.3) + ph(8));
  const knee = Math.sin((TAU * t) / rate(17, 2.1, 2.7) + ph(18));
  const tilt = 3.2 * Math.sin((TAU * t) / rate(9, 3.4, 4.6) + ph(10)) + 1.3 * Math.sin((TAU * t) / rate(11, 1.3, 1.9) + ph(12));
  const turn = 0.08 * Math.sin((TAU * t) / rate(13, 4.5, 6.5) + ph(14));
  const nod = 0.08 * Math.sin((TAU * t) / rate(15, 2.2, 3.0) + ph(16));
  const a: Act = { breath: breathe, lean, bend, tilt, turn, nod, hdy: -2.2 * breathe, squash: 0.006 * knee + 0.007 * Math.cos(wl) };
  // saccades: the eyes hop to a new small offset every 0.5-1.8 s (2-frame moves)
  const sac = saccade(t, i);
  a.look = sac[0]; a.lookY = sac[1];
  // a fidget every 2-4 s
  const fg = fidget(t, i);
  return fg ? addAct(a, fg) : a;
};
/** BIRBAL: the weight step of a background figure: [lean (deg), squash], a 28-frame shift to one side that stays until the
 *  next one (every 3-6 s), with a small dip as the weight goes over */
const extraStep = (t: number, i: number): [number, number] => {
  let s = -6 * hh(i, 81), side = hh(i, 82) < 0.5 ? -1 : 1, prev = 0, t0 = s;
  for (let n = 0; s <= t && n < 400; n++) { t0 = s; prev = side; side = -side; s += 3 + 3 * hh(i * 29 + n, 83); }
  const x = (t - t0) * FPS, e = sm(x / 28), from = -prev * 1.1, to = prev * 1.1;
  return [t0 > t ? 0 : from + (to - from) * e, 0.012 * Math.sin(Math.PI * clamp(x / 28, 0, 1))];
};
const saccade = (t: number, i: number): [number, number] => {
  let s = -3 * hh(i, 21), prev: [number, number] = [0, 0], cur: [number, number] = [0, 0], t0 = s;
  for (let n = 0; s <= t && n < 400; n++) {
    prev = cur; t0 = s;
    cur = [0.32 * (hh(i * 13 + n, 22) - 0.5) * 2, 0.22 * (hh(i * 17 + n, 23) - 0.5) * 2];
    s += 0.5 + 1.3 * hh(i * 31 + n, 24);
  }
  const k = sm(((t - t0) * FPS) / 2);
  return [prev[0] + (cur[0] - prev[0]) * k, prev[1] + (cur[1] - prev[1]) * k];
};
const fidget = (t: number, i: number): Act | null => {
  let s = 0.4 + 1.4 * hh(i, 31);
  for (let n = 0; s <= t && n < 400; n++) {
    const x = (t - s) * FPS, kind = Math.floor(hh(i * 7 + n, 32) * 6), dir = hh(i * 5 + n, 33) < 0.5 ? -1 : 1;
    if (x >= 0 && x < 26) {
      const e = env(x, 6, 9, 11);
      if (kind === 0) return { tilt: 6 * dir * e, nod: 0.1 * e, bend: 1 * dir * e };
      if (kind === 1) return { shrug: 0.42 * e, hdy: 2.5 * e, squash: -0.008 * e };
      if (kind === 2) return { lean: 2.4 * dir * e, bend: -1.8 * dir * e, squash: 0.008 * e };
      if (kind === 3) return { brow: 3 * e, nod: -0.08 * e, hdy: -2 * e };
      if (kind === 4) return { look: 0.6 * dir * e, turn: 0.14 * dir * e, tilt: 2 * dir * e };
      return { squash: 0.014 * Math.sin((x / 26) * Math.PI * 2) * e, hdy: 3 * e, bend: 1.2 * dir * e };
    }
    s += 1.4 + 1.4 * hh(i * 31 + n, 34);
  }
  return null;
};

// ---------------- talking body ----------------
/** a talker acts on the words: each word swings the head / body to a new side (eased over 7 f), each syllable
 *  bounces the body a little (the voice envelope). Additive Act for kit.act(); k = talk strength. */
export const talkEnergy = (t: number, i: number, k: number): Act => {
  if (k <= 0.001) return {};
  let n = -1;
  for (let j = 0; j < CW.length; j++) { if (CW[j].s - LEAD > t) break; n = j; }
  if (n < 0) return {};
  const w = CW[n], gap = t - w.e > 0.35;                          // a pause relaxes back to centre
  const side = (j: number) => (j < 0 ? 0 : ((j + Math.floor(hh(i, 41) * 2)) % 2 ? 1 : -1) * (0.55 + 0.45 * hh(i * 3 + j, 42)));
  const cur = gap ? 0 : side(n), prev = side(n - 1), e = sm(((t - (w.s - LEAD)) * FPS) / 7);
  const v = (prev + (cur - prev) * e) * k;
  const o = vAt(VIS.open, Math.round(t * FPS)) * k;
  return { tilt: 4.2 * v, turn: 0.12 * v, lean: 0.8 * v, bend: 1.2 * v + 1.6 * o, hdy: -5 * o, squash: -0.012 * (o - 0.25 * k) };
};

// ---------------- the laughing body (ROCKETS) ----------------
/** how much the face is laughing (expr "laugh", blending in / out), times Act.laugh (default 1) */
export const laughK = (a: Act): number => {
  const m = a.exprFrom !== undefined && a.exprMix !== undefined ? clamp(a.exprMix, 0, 1) : 1;
  const k = (a.expr === "laugh" ? m : 0) + (a.exprFrom === "laugh" ? 1 - m : 0);
  return k * (a.laugh ?? 1);
};
/** the body of a laugh, additive (kit.act adds it while the face laughs, weight k): "ha" pulses at ~4.5 / s (the
 *  shoulders hop, the head bobs up and back, a stretch on each "ha") over a slower rock of the body and a rolling head;
 *  tier "extra" = card-level only (bounce + rock, the drawing stays cached). Pure function of (t, i). */
export const laughHeave = (t: number, i: number, k: number, tier: "hero" | "extra" = "hero"): Act => {
  if (k <= 0.001) return {};
  const x = t * (4.2 + 0.6 * hh(i, 51)) + hh(i, 52), puls = Math.pow(Math.abs(Math.sin(Math.PI * x)), 1.6);
  const rock = Math.sin(TAU * (t * 0.85 + hh(i, 53))), roll = Math.sin(TAU * (t * 0.6 + hh(i, 54)));
  if (tier === "extra") return { squash: -0.022 * puls * k, hop: 0.014 * puls * k, lean: 1.4 * rock * k };
  return { shrug: 0.34 * puls * k, hdy: -6.5 * puls * k, nod: -(0.1 * puls + 0.1) * k, squash: -0.013 * puls * k, bend: 2.8 * rock * k, tilt: 4.5 * roll * k, lean: 0.9 * rock * k };
};

// ---------------- cold and breath (BIRBAL) ----------------
/** the SHIVER, additive (kit.act adds it while Act.shiver > 0): the head and shoulders tremble at ~11 Hz in gusts that
 *  never quite stop, the shoulders hunch, the body shakes on its feet. A profile card takes the head pitch / roll, the
 *  card roll and the hop of it; tier "extra" = card-level only. Pure function of (t, i). */
export const shiverAct = (t: number, i: number, k: number, tier: "hero" | "extra" = "hero"): Act => {
  if (k <= 0.001) return {};
  const gust = 0.62 + 0.38 * Math.sin(TAU * (t * 0.47 + hh(i, 61))) * Math.sin(TAU * (t * 0.19 + hh(i, 62)));
  const a = Math.sin(TAU * (t * (11.2 + 1.4 * hh(i, 63)) + hh(i, 64))), b = Math.sin(TAU * (t * (8.3 + 1.2 * hh(i, 65)) + hh(i, 66))), K = k * gust;
  if (tier === "extra") return { lean: 0.55 * a * K, hop: 0.004 * b * K, squash: 0.006 * a * K };
  return { hdx: 3.2 * a * K, hdy: 1.8 * b * K, shrug: (0.3 + 0.17 * b) * K, lean: 0.5 * a * K, tilt: 1.5 * b * K, nod: (0.06 + 0.07 * a) * K, bend: 0.8 * b * K, squash: 0.005 * a * K, hop: 0.003 * b * K };
};
/** chattering teeth (kit.act makes it the mouth while Act.shiver > 0.3 and nobody talks): the jaw claps shut for two
 *  frames and springs open for two, in bursts. It is an EXISTING talking mouth (wide, nearly shut, teeth showing) mixed
 *  over the expression's own: give a toothy expression ("pained", "nervous", "hot_ouch") */
export const chatterVis = (t: number, i: number, k: number): Viseme | undefined => {
  if (k <= 0.3 || Math.sin(TAU * (t * 0.37 + hh(i, 67))) < -0.6) return undefined;
  const shut = (Math.round(t * FPS) + Math.floor(hh(i, 68) * 4)) % 4 < 2, K = Math.min(1, k);
  return { open: shut ? 0.04 : 0.2, round: 0, wide: 1, fv: 0, mbp: 0, k: (shut ? 0.9 : 0.25) * K };
};
/** PANTING, additive (kit.act adds it while Act.pant > 0): the chest pumps ~2.3 times a second, the shoulders ride up
 *  on each breath in, the head bobs, the body hangs forward a little; tier "extra" = card-level only */
export const pantAct = (t: number, i: number, k: number, tier: "hero" | "extra" = "hero"): Act => {
  if (k <= 0.001) return {};
  const s = Math.sin(TAU * (t * (2.2 + 0.3 * hh(i, 71)) + hh(i, 72))), up = Math.max(0, s) ** 0.8;
  if (tier === "extra") return { squash: -0.02 * up * k, hop: 0.006 * up * k, lean: 0.4 * s * k };
  return { breath: 1.4 * s * k, shrug: 0.32 * up * k, hdy: (2 - 4.5 * up) * k, nod: (0.12 - 0.1 * up) * k, bend: (2.2 + 1.2 * s) * k, squash: -0.014 * up * k };
};
/** the panting mouth: open and a little round, wider on each breath in (an existing talking mouth) */
export const pantVis = (t: number, i: number, k: number): Viseme | undefined => {
  if (k <= 0.3) return undefined;
  const s = Math.sin(TAU * (t * (2.2 + 0.3 * hh(i, 71)) + hh(i, 72)));
  return { open: 0.26 + 0.14 * Math.max(0, s), round: 0.35, wide: 0, fv: 0, mbp: 0, k: 0.8 * Math.min(1, k) };
};

// ---------------- the voice mouth ----------------
type VisFile = { fps: number; lead: number; n: number; open: number[]; round: number[]; wide: number[]; fv: number[]; mbp: number[] };
const VIS = VIS_JSON as unknown as VisFile;
const vAt = (arr: number[] | undefined, f: number) => (arr && f >= 0 && f < arr.length ? arr[f] : 0);
/** peak openness of the voice in [t0, t1) (stress of a word) */
const visPeak = (t0: number, t1: number) => { let m = 0; for (let f = Math.floor(t0 * FPS); f < Math.ceil(t1 * FPS); f++) m = Math.max(m, vAt(VIS.open, f)); return m; };
/** the mouth this frame: true = lip sync to the narration (visemes.json, already leading the audio by 1 f), "mime" =
 *  the same rhythm with simpler shapes (an announcer mouthing along), a number = a fixed opening; k = talk strength */
export const visemeAt = (t: number, talk: Talk | undefined, k = 1): Viseme | undefined => {
  if (talk === undefined || talk === false || k <= 0.001) return undefined;
  const f = Math.round(t * FPS);
  if (typeof talk === "number") return { open: clamp(talk, 0, 1), round: 0, wide: 0.2, fv: 0, mbp: 0, k };
  const o = vAt(VIS.open, f);
  if (talk === "mime") {
    const o2 = Math.max(o, 0.6 * vAt(VIS.open, f - 1));
    return { open: clamp(o2 * 1.15, 0, 1), round: 0.25 * vAt(VIS.round, f), wide: 0.25 + 0.3 * vAt(VIS.wide, f), fv: 0, mbp: vAt(VIS.mbp, f) * 0.6, k };
  }
  return { open: o, round: vAt(VIS.round, f), wide: vAt(VIS.wide, f), fv: vAt(VIS.fv, f), mbp: vAt(VIS.mbp, f), k };
};
/** convenience for scenes: is the narrator speaking at t (a word in progress)? */
export const voiceOpen = (t: number) => vAt(VIS.open, Math.round(t * FPS));
