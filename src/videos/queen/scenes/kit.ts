// Shared staging kit for the scene modules (scenes/*.ts): marks, card helpers, held-lamp flames, and act(), which puts
// one character on its card for one frame from an Act (scenes/anim.ts). OWNERS: act() / actOpts() / the idle hook are
// MOTION's; the other helpers are shared (ask main before changing a signature). Voice-tied times come from timing.ts
// (at / atw / lineStart); every reaction lands LEAD (2 f) before its word.
import * as THREE from "three";
import { person, blob, lidAt, Stage, CamInfo, Place, SU, LEAD, q, light2D, newStage } from "../cast";
import { Pen, FrontOpts, SideOpts, handPos, handPosSide, eyePos, eyePosSide, Expr } from "../toon";
import { smooth, hh, FPS } from "../timing";
import type { V3, AnySet } from "../sets/types";
import { SET_MARKS, SET_POINTS } from "../sets/index";
import type { Char } from "../rcast";
import { Act, idle, addAct, visemeAt, talkEnergy, laughK, laughHeave, shiverAct, chatterVis, pantAct, pantVis } from "./anim";
import type { Key } from "../camkit";

export type Dyn = Record<string, unknown>;
export const dyn = (m: unknown) => m as Dyn;

// ---------------- helpers ----------------
export const tmp = new THREE.Vector3();
/** a set's mark (feet position), or the fallback when the set does not have it (yet) */
export const M = (set: AnySet, name: string, fb: V3 = [0, 0, 0]): V3 => (SET_MARKS[set][name] as V3 | undefined) ?? fb;
/** a set's named anchor point (props, animals, coin paths: SetModule.POINTS), or the fallback */
export const PT = (set: AnySet, name: string, fb: V3 = [0, 0, 0]): V3 => (SET_POINTS[set][name] as V3 | undefined) ?? fb;
/** a reaction that lands LEAD before time t0 */
export const after = (t: number, t0: number) => t >= t0 - LEAD;
export const ramp = (t: number, a: number, b: number) => smooth((t - a) / Math.max(1e-3, b - a));
/** yaw of a camera-facing card at (x, z) */
export const yawTo = (cam: CamInfo, x: number, z: number) => Math.atan2(cam.pos.x - x, cam.pos.z - z);
/** world point of design point (dx, dy) on a placed card (anchor ax, ay; default body card: feet at 300, 975) */
export const cardPoint = (cam: CamInfo, pl: Place, dx: number, dy: number, ax = 300, ay = 975): V3 => {
  const yaw = pl.yaw ?? yawTo(cam, pl.x, pl.z), s = pl.scale ?? 1, m = pl.mirror ? -1 : 1, r = pl.roll ?? 0;
  const rx = Math.cos(yaw), rz = -Math.sin(yaw), fx = Math.sin(yaw), fz = Math.cos(yaw);
  const u0 = (dx - ax) * SU * s * m * (pl.sx ?? 1), v0 = (ay - dy) * SU * s * (pl.sy ?? 1);
  const u = u0 * Math.cos(r) - v0 * Math.sin(r), v = u0 * Math.sin(r) + v0 * Math.cos(r);
  return [pl.x + rx * u + fx * 0.03, pl.y + v, pl.z + rz * u + fz * 0.03];
};
/** the inverse of cardPoint: design point [dx, dy] of a placed card that covers world point P (in the card plane) */
export const cardInv = (cam: CamInfo, pl: Place, P: V3, ax = 300, ay = 975): [number, number] => {
  const yaw = pl.yaw ?? yawTo(cam, pl.x, pl.z), s = pl.scale ?? 1, m = pl.mirror ? -1 : 1, r = pl.roll ?? 0;
  const rx = Math.cos(yaw), rz = -Math.sin(yaw);
  const pu = (P[0] - pl.x) * rx + (P[2] - pl.z) * rz, pv = P[1] - pl.y;
  const u = pu * Math.cos(r) + pv * Math.sin(r), v = -pu * Math.sin(r) + pv * Math.cos(r);
  return [ax + u / (SU * s * m * (pl.sx ?? 1)), ay - v / (SU * s * (pl.sy ?? 1))];
};
/** canvas resolution for a custom card of design height dh shown dh*SU*s metres tall at distance d (2K final) */
export const kFor = (cam: CamInfo, x: number, y: number, z: number, card: [number, number, number, number], s: number) => {
  const d = Math.max(0.5, cam.pos.distanceTo(tmp.set(x, y + card[1] * SU * s * 0.5, z)));
  const px = (card[1] * SU * s) / (0.73 * d) * 2560;
  return Math.min(3, Math.max(0.12, (px / card[1]) * 1.1), 4096 / Math.max(card[0], card[1]));
};
/** a custom card (animal, prop card, effect drawing) placed like a character */
export const special = (cam: CamInfo, key: string, card: [number, number, number, number], draw: (p: Pen) => void, x: number, y: number, z: number, s: number, o: Partial<Place> = {}): Place => {
  const k = q(kFor(cam, x, y, z, card, s), 40);
  return { key, draw, x, y, z, scale: s, card, size: [Math.ceil(card[0] * k), Math.ceil(card[1] * k), k], ...o };
};

/** camera keys sorted by frame (the first key stays first: it is the base framing of the shot) */
export const ordered = (keys: Key[]): Key[] => [keys[0], ...keys.slice(1).sort((a, b) => a.f - b.f)];
/** linear interpolation between two marks (walkers), u clamped to 0..1 */
export const along = (a: V3, b: V3, u: number): V3 => { const k = Math.max(0, Math.min(1, u)); return [a[0] + (b[0] - a[0]) * k, a[1] + (b[1] - a[1]) * k, a[2] + (b[2] - a[2]) * k]; };

// ---- held lamp flames (brass lamp stands, torches): tiny HDR teardrops + a warm glow on the faces around ----
export const flameDraw = (k: number) => (p: Pen) => {
  const g = p.g, s = 1 + 0.08 * Math.sin(k * 6.283);
  g.save(); g.translate(32, 92); g.scale(1, s);
  const gr = g.createRadialGradient(0, -22, 2, 0, -26, 30);
  gr.addColorStop(0, "rgba(255,255,236,1)"); gr.addColorStop(0.35, "rgba(255,226,120,1)"); gr.addColorStop(0.75, "rgba(255,138,40,0.9)"); gr.addColorStop(1, "rgba(255,90,20,0)");
  g.fillStyle = gr; g.beginPath(); g.moveTo(0, -86); g.bezierCurveTo(16, -52, 22, -20, 0, -2); g.bezierCurveTo(-22, -20, -16, -52, 0, -86); g.fill();
  g.restore();
};
export const flameAt = (out: Stage, p: V3, t: number, i: number, size = 1, glow = true) => {
  const k = q(((t * 2.3 + hh(i, 4)) % 1), 8);
  out.fx.push({ key: `hflame|${k}`, cw: 64, ch: 96, draw: flameDraw(k), x: p[0], y: p[1] + 0.03 * size, z: p[2], w: 0.045 * size, h: 0.07 * size, mode: "add", gain: 2.6 });
  if (glow) out.glows.push({ p: [p[0], p[1] + 0.06, p[2]], col: [1.0, 0.56, 0.22], r: 1.5 * size });
};

// ---------------- people ----------------
export type Pose = NonNullable<FrontOpts["pose"]>;
/** one character on screen for one frame */
export type Put = {
  /** who (rcast.ts R.* or crowd()) */
  who: Char;
  /** feet position (world, m) */
  p: V3;
  /** what they do this frame (usually track(t, keys) from scenes/anim.ts) */
  a?: Act;
  /** raw toon options laid over the act (rarely needed) */
  fo?: FrontOpts; so?: SideOpts;
  /** card scale (default who.s ?? 1), mirror (side view), yaw override, card shadow override, no contact blob */
  s?: number; mirror?: boolean; yaw?: number; shadow?: boolean; noBlob?: boolean;
  /** draw HDR flames at a held lamp's wick (handPos().flame) */
  flames?: boolean;
  /** extra blink triggers (story seconds of expression swaps) */
  swaps?: number[];
  /** idle tier: "hero" (default), "extra" (cheap, background people), "none" */
  idle?: "hero" | "extra" | "none";
  /** ROCKETS: extra card margin (design units, each side) so a long prop fits on the card: a 10-ft rocket staff ~420,
   *  a raised sword with a handkerchief ~120, a parasol ~200 (bigger canvas: use it only while the prop needs it) */
  pad?: number;
  /** ROCKETS: card texel resolution. Default: heroes get finer tiers in close-ups automatically (cast.ts tier: ~1:1 at the
   *  final 2K within 2.8 m), extras keep the old tiers; 1 = old tiers; 1.5 / 2 = a multiplier (a telephoto close-up) */
  res?: number;
};

/** body fields of FrontOpts that a pose blend interpolates (everything else is the current frame's) */
const BODY_FO = ["pose", "k", "side", "hold", "hold2", "mode", "phase", "reach", "hatOff", "amp"] as const;
/** expressions whose drawing moves with time (spinning spirals, a twitching forced smile) */
const TIMED = new Set<Expr>(["faint", "dazed", "frozen_smile", "dizzy", "nervous", "hot_ouch"]);
const timed = (a: Act) => (a.expr !== undefined && TIMED.has(a.expr)) || (typeof a.exprFrom === "string" && TIMED.has(a.exprFrom));

/** Act -> toon options for the front and side views (MOTION). Numbers pass straight through (track() already blended
 *  them); the FACE blend (exprFrom / exprMix) and the talking mouth (visemes at story time t) go to toon.ts; the BODY
 *  blend source (a.from) is resolved by act(). Without t there is no lip sync. */
export const actOpts = (a: Act, t?: number): { fo: FrontOpts; so: SideOpts } => {
  const fo: FrontOpts = {}, so: SideOpts = {};
  if (a.expr) { fo.expr = a.expr; so.expr = a.expr; }
  if (a.exprFrom !== undefined && a.exprMix !== undefined && a.exprMix < 1) { fo.exprFrom = a.exprFrom; fo.exprMix = a.exprMix; so.exprFrom = a.exprFrom; so.exprMix = a.exprMix; }
  if (a.pose) fo.pose = a.pose;
  if (a.k !== undefined) { fo.k = a.k; so.k = a.k; }
  if (a.amp !== undefined) { fo.amp = a.amp; so.amp = a.amp; }
  if (a.side) fo.side = a.side;
  if (a.hold !== undefined) { fo.hold = a.hold; so.hold = a.hold; }
  if (a.hold2 !== undefined) fo.hold2 = a.hold2;
  if (a.look !== undefined) { fo.look = a.look; so.look = a.look; }
  if (a.lookY !== undefined) { fo.lookY = a.lookY; so.lookY = a.lookY; }
  if (a.mode) fo.mode = a.mode;
  if (a.sideMode) so.mode = a.sideMode;
  if (a.sideArm !== undefined) so.arm = a.sideArm;
  if (a.phase !== undefined) { fo.phase = a.phase; so.phase = a.phase; }
  if (a.tilt !== undefined) { fo.headTilt = a.tilt; so.headTilt = a.tilt; }
  if (a.bend !== undefined) fo.tilt = a.bend;
  if (a.turn !== undefined) fo.turn = a.turn;
  if (a.nod !== undefined) { fo.nod = a.nod; so.nod = a.nod; }
  if (a.brow !== undefined) { fo.brow = a.brow; so.brow = a.brow; }
  if (a.shrug !== undefined) fo.shrug = a.shrug;
  if (a.breath !== undefined) fo.breath = a.breath;
  if (a.hdx !== undefined) fo.hdx = a.hdx;
  if (a.hdy !== undefined) fo.hdy = a.hdy;
  if (a.talk !== undefined) { fo.talk = a.talk; so.talk = a.talk; }
  if (a.hat) fo.hat = a.hat;
  if (a.hatOff) fo.hatOff = true;
  if (a.dirt) fo.dirt = a.dirt;
  if (t !== undefined) {
    const v = visemeAt(t, a.talk, a.talkK ?? (a.talk !== undefined && a.talk !== false && a.talk !== 0 ? 1 : 0));
    if (v) { fo.vis = v; so.vis = v; }
    if (timed(a)) { fo.tw = t; so.tw = t; }
  }
  return { fo, so };
};

/** BIRBAL: the card margin (design units) a long reach needs so it is not cut at the card's edge: a profile stoop (the
 *  head goes far forward), a fan on a pointing arm, a pointing finger, the fan at the fire. act() adds it by itself */
const reachPad = (a: Act | undefined): number => {
  if (!a) return 0;
  if (a.sideView) return a.sideMode === "stoop" ? 190 : a.sideArm === "aim" ? (a.hold ? 170 : 40) : 0;
  return a.pose === "aim" ? (a.hold ? 170 : 70) : a.pose === "fan" || a.pose === "sweep" || a.pose === "armsup" ? 60 : a.pose === "feed" ? 40 : 0;
};
/** BIRBAL: the k of pose "aim" (turns on screen) that points from a character's chest at world point P. p = the
 *  character's feet, h = the chest's height above them in metres (about 1.1 standing, 0.6 squatting, 0.5 cross-legged).
 *  For a profile card (sideArm "aim") pass mirror = the card's mirror flag: k in the card's own facing */
export const aimK = (cam: CamInfo, p: V3, P: V3, h = 1.1, mirror = false): number => {
  const dx = (P[0] - p[0]) * cam.right.x + (P[2] - p[2]) * cam.right.z, dy = P[1] - (p[1] + h);
  return Math.atan2(-dy, mirror ? -dx : dx) / (2 * Math.PI);
};
/** BIRBAL: ONE step from mark a to mark b, starting LEAD before t0 and taking `dur` frames (the townsfolk's step back in
 *  unison): p = the feet this frame, phase = the walk phase of that step (0 -> 0.5: give it to mode "stroll"), u = 0..1.
 *  Add the body with the "step" beat ({ t: t0, kind: "step", amp: -1 }) */
export const stepTo = (a: V3, b: V3, t: number, t0: number, dur = 9): { p: V3; u: number; phase: number } => {
  const u = Math.max(0, Math.min(1, ((t - (t0 - LEAD)) * FPS) / dur)), e = u * u * (3 - 2 * u);
  return { p: along(a, b, e), u, phase: 0.5 * e };
};

/** head height (m, unscaled) of a standing card: where look-at rays start */
const HEAD_Y = 1.44;
const lookOf = (cam: CamInfo, x: Put, target: V3 | "cam", hop: number, s: number): [number, number] => {
  if (target === "cam") return [0, 0];
  const hy = x.p[1] + hop + HEAD_Y * s, dx = target[0] - x.p[0], dy = target[1] - hy, dz = target[2] - x.p[2];
  const tcx = cam.pos.x - x.p[0], tcz = cam.pos.z - x.p[2], tl = Math.hypot(tcx, tcz) || 1;
  const side = dx * cam.right.x + dz * cam.right.z, fwd = (dx * tcx + dz * tcz) / tl;
  const lx = Math.max(-1, Math.min(1, (Math.atan2(side, Math.max(0, fwd)) / (Math.PI / 2)) * 1.3));
  const ly = Math.max(-1, Math.min(1, Math.atan2(-dy, Math.hypot(dx, dz) + 0.05) / (Math.PI / 4)));
  return [lx, ly];
};

/** put one character on its card for this frame: idle + track Act -> toon options (face blend, body blend, look-at,
 *  lip sync, arm reach) -> person() card + contact blob. The Place carries the resolved options (handWorld / release). */
export const act = (out: Stage, cam: CamInfo, t: number, x: Put): Place => {
  const who = x.who, s = x.s ?? who.s ?? 1, a0 = x.a ?? {};
  // a frozen character (Act.freeze) keeps its idle, laugh and talk motion at the freeze time and stops blinking
  const tl = a0.freeze !== undefined && t > a0.freeze ? a0.freeze : t;
  let a = x.idle === "none" ? a0 : addAct(idle(tl, who.i, x.idle ?? "hero"), a0);
  // a laughing face shakes the body (anim.ts laughHeave; Act.laugh scales it)
  const lk = laughK(a);
  if (lk > 0.001) a = addAct(a, laughHeave(tl, who.i, lk, x.idle === "extra" ? "extra" : "hero"));
  // BIRBAL: the shivering and the panting body (anim.ts shiverAct / pantAct), additive like the laugh
  const tierX = x.idle === "extra" ? "extra" : "hero";
  if ((a.shiver ?? 0) > 0.001) a = addAct(a, shiverAct(tl, who.i, a.shiver!, tierX));
  if ((a.pant ?? 0) > 0.001) a = addAct(a, pantAct(tl, who.i, a.pant!, tierX));
  const hop = a.hop ?? 0;
  // look-at: a world point / "cam" becomes a glance (relative to the head turn), blended over a 3-frame saccade
  if (a.lookAt !== undefined) {
    let [lx, ly] = lookOf(cam, x, a.lookAt, hop, s);
    if (a.lookAtFrom !== undefined && a.lookAtMix !== undefined && a.lookAtMix < 1) {
      const [fx2, fy2] = lookOf(cam, x, a.lookAtFrom, hop, s), k = smooth(a.lookAtMix);
      lx = fx2 + (lx - fx2) * k; ly = fy2 + (ly - fy2) * k;
    }
    a = { ...a, look: (a.look ?? 0) + lx - 0.6 * (a.turn ?? 0), lookY: (a.lookY ?? 0) + ly };
  }
  // the voice moves the talker: the jaw opens (the head rises and tips back), every word swings head and body to a
  // new side, every syllable bounces (anim.ts talkEnergy)
  const vis = visemeAt(t, a.talk, a.talkK ?? 0);
  if (vis) a = addAct({ ...a, hdy: (a.hdy ?? 0) - 2.4 * vis.open * vis.k, nod: (a.nod ?? 0) - 0.09 * vis.open * vis.k }, talkEnergy(tl, who.i, vis.k));
  const { fo, so } = actOpts(a, t);
  // BIRBAL: chattering teeth / the panting mouth while nobody talks (an existing talking mouth; heroes only)
  if (!fo.vis && tierX === "hero") { const cv = chatterVis(tl, who.i, a.shiver ?? 0) ?? pantVis(tl, who.i, a.pant ?? 0); if (cv) { fo.vis = cv; so.vis = cv; } }
  const blink = tl < t ? 0 : lidAt(t, who.i, x.swaps);
  const f2: FrontOpts = { mode: "stand", blink, ...fo, ...(x.fo ?? {}) };
  const s2: SideOpts = { mode: "stand", blink, ...so, ...(x.so ?? {}) };
  const y = x.p[1] + hop;
  const yaw = x.yaw ?? yawTo(cam, x.p[0], x.p[2]);
  const proto: Place = { key: "", draw: () => undefined, x: x.p[0], y, z: x.p[2], scale: s, mirror: !!x.mirror, yaw,
    roll: a.lean ? (-a.lean * Math.PI) / 180 : 0, sx: a.squash ? 1 + 0.5 * a.squash : 1, sy: a.squash ? 1 - a.squash : 1 };
  // arm reach: the world target -> a design point on this card
  const reachFo = (r: Act["reach"] | undefined, look: Act["lookAt"]): FrontOpts["reach"] => {
    if (!r) return null;
    const P = r.at === "lookAt" ? (look && look !== "cam" ? look : null) : r.at;
    if (!P) return null;
    const [dx, dy] = cardInv(cam, proto, P);
    return { side: r.side, x: dx, y: dy, amt: r.amt ?? 1 };
  };
  if (a.reach) f2.reach = reachFo(a.reach, a.lookAt);
  // body blend source: every body field explicit (an absent one would inherit the current frame's)
  const fromFo = (b: Act | undefined, depth: number): FrontOpts | undefined => {
    if (!b || depth > 3) return undefined;
    const base: FrontOpts = { pose: undefined, k: undefined, side: undefined, hold: undefined, hold2: undefined, mode: "stand", phase: undefined, reach: null, hatOff: false };
    for (const k of BODY_FO) if (x.fo && k in x.fo) (base as Record<string, unknown>)[k] = (x.fo as Record<string, unknown>)[k];
    const f: FrontOpts = { ...base };
    for (const k of BODY_FO) if (k !== "reach" && b[k] !== undefined) (f as Record<string, unknown>)[k] = b[k];
    if (b.reach) f.reach = reachFo(b.reach, a.lookAt);
    if (b.k === undefined && f2.k !== undefined) f.k = f2.k;
    if (b.from && b.mix !== undefined && b.mix < 1) { f.from = fromFo(b.from, depth + 1); f.mix = b.mix; }
    return f;
  };
  if (a.from && a.mix !== undefined && a.mix < 1) {
    f2.from = fromFo(a.from, 0); f2.mix = a.mix;
    const b = a.from;
    s2.from = { arm: b.sideArm ?? x.so?.arm ?? null, k: b.k ?? s2.k, hold: b.hold ?? null, mode: b.sideMode ?? x.so?.mode ?? "stand" }; s2.mix = a.mix;
  }
  // BIRBAL: a long reach pads its own card (and keeps the pad through the blend out of it)
  const pad = Math.max(x.pad ?? 0, reachPad(a), a.from && a.mix !== undefined && a.mix < 1 ? reachPad(a.from) : 0);
  const pl = person(cam, who, x.p[0], y, x.p[2], { side: !!a.sideView, mirror: !!x.mirror }, f2, s2, s, pad || x.pad, x.res ?? (x.idle === "extra" ? 1 : undefined));
  if (x.yaw !== undefined) pl.yaw = x.yaw;
  if (x.shadow !== undefined) pl.shadow = x.shadow;
  if (a.lean) pl.roll = proto.roll;
  if (a.squash) { pl.sx = proto.sx; pl.sy = proto.sy; }
  pl.fo = f2; pl.o = who.o; pl.seed = (who.i % 7) + 1;
  if (a.sideView) pl.so = s2;
  out.places.push(pl);
  if (!x.noBlob && hop > -0.3) blob(out, x.p[0], x.p[1], x.p[2], s, Math.max(0, 1 - Math.max(0, hop) * 2.5));
  if (x.flames && !a.sideView) {
    const hp = handPos(who.o, { ...f2, light: light2D(cam, false), seed: (who.i % 7) + 1 });
    for (const fl of hp.flames ?? (hp.flame ? [hp.flame] : [])) flameAt(out, cardPoint(cam, pl, fl[0], fl[1]), t, who.i, s);
  }
  return pl;
};

/** world point of a placed character's held prop (side undefined) or hand (side -1 / +1 = screen left / right) */
export const handWorld = (cam: CamInfo, pl: Place, side?: -1 | 1): V3 => {
  if (!pl.fo || !pl.o) return [pl.x, pl.y + 1.0 * (pl.scale ?? 1), pl.z];
  const hp = handPos(pl.o, { ...pl.fo, light: light2D(cam, !!pl.mirror), seed: pl.seed ?? 1 });
  const q2 = side === undefined ? (hp.held ?? hp.R) : side < 0 ? hp.L : hp.R;
  return cardPoint(cam, pl, q2[0], q2[1]);
};
/** ROCKETS: world point of a placed character's held-prop TIP (the prop's Anchors.tip: the slow-match ember, a staff's
 *  iron head, a spyglass's objective, a sword's point; front or profile card), else its held point / hand */
export const tipWorld = (cam: CamInfo, pl: Place): V3 => {
  if (!pl.o || (!pl.fo && !pl.so)) return [pl.x, pl.y + 1.0 * (pl.scale ?? 1), pl.z];
  const light = light2D(cam, !!pl.mirror), seed = pl.seed ?? 1;
  if (pl.so) { const h = handPosSide(pl.o, { ...pl.so, light, seed }), q = h.tip ?? h.near; return cardPoint(cam, pl, q[0], q[1]); }
  const h = handPos(pl.o, { ...pl.fo!, light, seed }), q = h.tip ?? h.held ?? h.R;
  return cardPoint(cam, pl, q[0], q[1]);
};
/** world point of a placed character's pupil (side -1 / +1 = the screen-left / screen-right eye; a profile has one), the
 *  pupil radius and the white ring radius in metres, the eye centre, and how open the eye is: exactly where the card
 *  draws it this frame (idle, blink, turn, nod, tilt included). For the eye / pupil match (CAMERA transit.ts). */
export const cardEyeWorld = (cam: CamInfo, pl: Place, side: -1 | 1 = 1): { p: V3; c: V3; r: number; ring: number; open: number } => {
  const s = (pl.scale ?? 1) * SU;
  if (!pl.o || (!pl.fo && !pl.so)) { const q2: V3 = [pl.x, pl.y + 1.44 * (pl.scale ?? 1), pl.z]; return { p: q2, c: q2, r: 4 * s, ring: 0, open: 1 }; }
  const light = light2D(cam, !!pl.mirror), seed = pl.seed ?? 1;
  const e = pl.so ? eyePosSide(pl.o, { ...pl.so, light, seed }) : eyePos(pl.o, { ...pl.fo!, light, seed });
  const left = pl.mirror ? side > 0 : side < 0;                              // a mirrored card swaps screen sides
  const q2 = left ? e.L : e.R, c2 = left ? e.cL : e.cR;
  return { p: cardPoint(cam, pl, q2[0], q2[1]), c: cardPoint(cam, pl, c2[0], c2[1]), r: Math.max(e.rx, e.ry) * s, ring: e.ring * s, open: e.open };
};
/** release(): the moment a held prop leaves the hand. Evaluate the character AT the release time (`put.a` =
 *  track(tRel, ...)): returns the prop's world point and time, the start of a COINS flight (from = p, t0 = t).
 *  Pure function of tRel and the camera (cards face the camera). Nothing is drawn. */
export const release = (cam: CamInfo, put: Put, tRel: number, side?: -1 | 1): { p: V3; t: number } => {
  const pl = act(newStage(), cam, tRel, put);
  return { p: handWorld(cam, pl, side), t: tRel };
};
/** catchAt(): where a hand will be at the catch time (`put.a` = track(tCatch, ...)): the end of a flight (to = p) */
export const catchAt = (cam: CamInfo, put: Put, tCatch: number, side?: -1 | 1): { p: V3; t: number } => release(cam, put, tCatch, side);

// ---------------- CAST-2 (The Queen Had a Moustache): the back view and the turning card ----------------
/** seen from BEHIND (toon FrontOpts.rear): the hair, the turban and the waistcoat back; no face. Poses read the same as
 *  the front (his right hand is still on screen left, so keep two-handed poses: "carry", "hideBack", "stand") */
export const back = (out: Stage, cam: CamInfo, t: number, who: Char, p: V3, a: Act = {}, x: Partial<Put> = {}) =>
  act(out, cam, t, { who, p, a: { ...a, sideView: false }, ...x, fo: { ...(x.fo ?? {}), rear: true } });
/** arm poses that exist in both views under the same name (the profile gets them as sideArm) */
const SIDE_TOO = new Set<string>(["carry", "hideBack", "cough", "splutter"]);
/** the view of someone FACING world yaw `facing` (0 = +z, same convention as yawTo) seen from this camera: the
 *  camera's azimuth round him relative to his facing picks front (< 60 deg), profile (60..120, facing the right way on
 *  screen) or back (> 120). A clean swap at the thresholds (an orbit crosses each once). */
export const viewOf = (cam: CamInfo, p: V3, facing: number): { view: "front" | "side" | "back"; dir: 1 | -1; rel: number } => {
  let rel = yawTo(cam, p[0], p[2]) - facing;
  rel = Math.atan2(Math.sin(rel), Math.cos(rel));
  const ar = Math.abs(rel), dir: 1 | -1 = Math.sin(facing) * cam.right.x + Math.cos(facing) * cam.right.z >= 0 ? 1 : -1;
  return { view: ar < Math.PI / 3 ? "front" : ar > (2 * Math.PI) / 3 ? "back" : "side", dir, rel };
};
/** a card that TURNS as the camera goes round him (shot 5's 180-degree orbit): the same act in all three views. A
 *  front pose named in SIDE_TOO becomes the profile's sideArm (pose "carry" + hold "cushion" reads in every view) */
export const turnable = (out: Stage, cam: CamInfo, t: number, who: Char, p: V3, facing: number, a: Act = {}, x: Partial<Put> = {}) => {
  const v = viewOf(cam, p, facing);
  if (v.view === "front") return act(out, cam, t, { who, p, a: { ...a, sideView: false }, ...x });
  if (v.view === "back") return back(out, cam, t, who, p, a, x);
  const arm = a.sideArm ?? (a.pose && SIDE_TOO.has(a.pose) ? (a.pose as SideOpts["arm"]) : undefined);
  return act(out, cam, t, { who, p, a: { ...a, sideView: true, ...(arm !== undefined ? { sideArm: arm } : {}) }, mirror: v.dir < 0, ...x });
};
