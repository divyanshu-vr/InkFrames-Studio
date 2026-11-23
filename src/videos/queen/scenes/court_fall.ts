// THE FLOOR SOLVER (owner SCENE-COURT): grounded() puts a flat card on the carpet for one frame so that no part of it
// ever goes below the floor (used for the messenger in shot 7). The card's own drawing is replayed into a recording 2D
// context (silhouette()): every path point of the frame's pose, with its stroke radius, in card metres. The frame's
// roll / squash is applied to those points; the card is lifted so its lowest point rests ON the floor (y = 0) and slid
// so the pivot (the bottom point on the side it tips toward) stays where it touched. (It also corrects cards whose
// feet are drawn below their anchor.) A contact shadow is laid along whatever touches the carpet.
// v2.4: the messenger's kneel, the drop onto his knee and his faint (shots 8-9b, 10) are gone with the court's middle
// shots; this file keeps the solver only.
import type { Stage, CamInfo, Place } from "../cast";
import { blob, newStage, SU } from "../cast";
import { Pen } from "../toon";
import type { V3 } from "../sets/types";
import { act } from "./kit";
import type { Put } from "./kit";
import { idle, addAct, pantAct } from "./anim";
import type { Act } from "./anim";

const scaleAct = (a: Act, k: number): Act => {
  const r: Act = {};
  for (const [f, v] of Object.entries(a)) (r as Record<string, unknown>)[f] = typeof v === "number" ? v * k : v;
  return r;
};

// ---------------- the silhouette of a placed card ----------------
type Pt = [number, number, number];
/** a 2D context that draws nothing and records every filled / stroked path point (canvas units) with its radius.
 *  Paths drawn inside a clip are ignored (they paint inside a shape already recorded). */
const recorder = () => {
  let m = [1, 0, 0, 1, 0, 0];
  const stack: { m: number[]; clip: number }[] = [];
  let clip = 0, path: [number, number][] = [];
  const pts: Pt[] = [], props: Record<string, unknown> = { lineWidth: 1 };
  const T = (x: number, y: number): [number, number] => [m[0] * x + m[2] * y + m[4], m[1] * x + m[3] * y + m[5]];
  const mul = (a: number, b: number, c: number, d: number, e: number, f: number) => {
    m = [m[0] * a + m[2] * b, m[1] * a + m[3] * b, m[0] * c + m[2] * d, m[1] * c + m[3] * d, m[0] * e + m[2] * f + m[4], m[1] * e + m[3] * f + m[5]];
  };
  const scl = () => Math.sqrt(Math.abs(m[0] * m[3] - m[1] * m[2]));
  const add = (x: number, y: number) => path.push(T(x, y));
  const arcPts = (cx: number, cy: number, rx: number, ry: number, rot: number, a0: number, a1: number, ccw: boolean) => {
    let span = a1 - a0;
    if (ccw) span = span > 0 ? span - 2 * Math.PI : span; else span = span < 0 ? span + 2 * Math.PI : span;
    if (Math.abs(a1 - a0) >= 2 * Math.PI - 1e-6) span = ccw ? -2 * Math.PI : 2 * Math.PI;
    const n = Math.max(6, Math.ceil(Math.abs(span) / 0.3)), c = Math.cos(rot), s = Math.sin(rot);
    for (let i = 0; i <= n; i++) { const a = a0 + (span * i) / n, x = rx * Math.cos(a), y = ry * Math.sin(a); add(cx + x * c - y * s, cy + x * s + y * c); }
  };
  const flush = (r: number) => { if (!clip) for (const p of path) pts.push([p[0], p[1], r]); };
  const api: Record<string, (...a: never[]) => unknown> = {
    save: () => { stack.push({ m: [...m], clip }); },
    restore: () => { const s = stack.pop(); if (s) { m = s.m; clip = s.clip; } },
    translate: (x: number, y: number) => mul(1, 0, 0, 1, x, y),
    scale: (x: number, y: number) => mul(x, 0, 0, y, 0, 0),
    rotate: (a: number) => mul(Math.cos(a), Math.sin(a), -Math.sin(a), Math.cos(a), 0, 0),
    transform: (a: number, b: number, c: number, d: number, e: number, f: number) => mul(a, b, c, d, e, f),
    setTransform: (a: number, b: number, c: number, d: number, e: number, f: number) => { m = typeof a === "number" ? [a, b, c, d, e, f] : [1, 0, 0, 1, 0, 0]; },
    resetTransform: () => { m = [1, 0, 0, 1, 0, 0]; },
    beginPath: () => { path = []; },
    moveTo: (x: number, y: number) => add(x, y), lineTo: (x: number, y: number) => add(x, y), closePath: () => undefined,
    bezierCurveTo: (a: number, b: number, c: number, d: number, x: number, y: number) => { add(a, b); add(c, d); add(x, y); },
    quadraticCurveTo: (a: number, b: number, x: number, y: number) => { add(a, b); add(x, y); },
    arcTo: (a: number, b: number, x: number, y: number) => { add(a, b); add(x, y); },
    arc: (x: number, y: number, r: number, a0: number, a1: number, ccw?: boolean) => arcPts(x, y, r, r, 0, a0, a1, !!ccw),
    ellipse: (x: number, y: number, rx: number, ry: number, rot: number, a0: number, a1: number, ccw?: boolean) => arcPts(x, y, rx, ry, rot, a0, a1, !!ccw),
    rect: (x: number, y: number, w: number, h: number) => { add(x, y); add(x + w, y); add(x + w, y + h); add(x, y + h); },
    roundRect: (x: number, y: number, w: number, h: number) => { add(x, y); add(x + w, y); add(x + w, y + h); add(x, y + h); },
    fill: () => flush(0),
    stroke: () => flush(((props.lineWidth as number) || 1) * 0.5 * scl()),
    fillRect: (x: number, y: number, w: number, h: number) => { path = []; api.rect(x as never, y as never, w as never, h as never); flush(0); },
    strokeRect: (x: number, y: number, w: number, h: number) => { path = []; api.rect(x as never, y as never, w as never, h as never); flush(((props.lineWidth as number) || 1) * 0.5 * scl()); },
    clip: () => { clip++; },
  };
  const dummy = { addColorStop: () => undefined };
  const ctx = new Proxy({}, {
    get: (_t, k: string) => (k in api ? api[k] : k in props ? props[k] : k === "canvas" ? { width: 1, height: 1 } : () => dummy),
    set: (_t, k: string, v) => { props[k] = v; return true; },
  });
  return { ctx: ctx as unknown as CanvasRenderingContext2D, pts };
};
/** the silhouette of a placed card in its own frame, metres: [u (along the card's right, mirror applied), v (up from
 *  the anchor), stroke radius], BEFORE its roll and squash */
export const silhouette = (pl: Place): Pt[] => {
  const rec = recorder();
  pl.draw(new Pen(rec.ctx));
  const ax = pl.card ? pl.card[2] : 300, ay = pl.card ? pl.card[3] : 975, s = (pl.scale ?? 1) * SU, mx = pl.mirror ? -1 : 1;
  return rec.pts.map(([x, y, r]) => [(x - ax) * s * mx, (ay - y) * s, r * s]);
};
/** the silhouette's points after a roll of `lean` degrees (+ = clockwise on screen, as kit.act) and a squash */
const turned = (S: Pt[], lean: number, squash: number) => {
  const th = (lean * Math.PI) / 180, c = Math.cos(th), s = Math.sin(th), sx = 1 + 0.5 * squash, sy = 1 - squash;
  return S.map(([u, v, r]) => [u * sx * c + v * sy * s, -u * sx * s + v * sy * c, r] as Pt);
};

/** GROUNDED: put one character (a profile or front card) on the carpet for this frame with the given extra roll
 *  (deg), squash and lift (m, a jump or a bounce): its idle composed here (scaled by `life`), its lowest drawn point
 *  resting ON the floor, the pivot where it touched, a contact shadow along what touches. `margin` = the clearance
 *  (m; a talking card moves a hair after the solve). Returns the placed card. */
export const grounded = (out: Stage, cam: CamInfo, t: number, put: Put, o: { roll?: number; squash?: number; lift?: number; life?: number; margin?: number; shadow?: number; pin?: number } = {}): Place => {
  const who = put.who, mark = put.p;
  let a = addAct(scaleAct(idle(t, who.i, "hero"), o.life ?? 1), put.a ?? {});
  if ((a.pant ?? 0) > 0.001) a = addAct({ ...a, pant: 0 }, pantAct(t, who.i, a.pant!, "hero"));
  const lean = (a.lean ?? 0) + (o.roll ?? 0), squash = (a.squash ?? 0) + (o.squash ?? 0), lift = o.lift ?? 0;
  const yaw = Math.atan2(cam.pos.x - mark[0], cam.pos.z - mark[2]), rx = Math.cos(yaw), rz = -Math.sin(yaw);
  // the pose's own silhouette, upright, then turned as this frame turns it
  const S = silhouette(act(newStage(), cam, t, { ...put, a: { ...a, lean: 0, squash: 0, hop: 0 }, idle: "none", noBlob: true }));
  const P = turned(S, lean, squash);
  // the pivot: the bottom point on the side he tips toward; it stays where it touched the carpet
  const bottom = S.filter(([, v]) => v < 0.06);
  const piv = bottom.length ? bottom.reduce((p, c) => ((lean >= 0 ? c[0] > p[0] : c[0] < p[0]) ? c : p)) : ([0, 0, 0] as Pt);
  // (o.pin: where the BACKWARD pivot (lean < 0: the heel) must sit, m along the card's right from the mark: keeps it in
  // place through a pose change; a forward sway pivots on its own front point, so the switch at lean 0 is seamless)
  const pivT = turned([piv], lean, squash)[0], du = (lean < 0 && o.pin !== undefined ? o.pin : piv[0]) - pivT[0];
  // lift: the lowest point of the turned silhouette rests ON the floor (plus the jump / bounce)
  const low = Math.min(...P.map(([, v, r]) => v - r)), hop = -low + (o.margin ?? 0.004) + lift;
  const p: V3 = [mark[0] + rx * du, mark[1], mark[2] + rz * du];
  const pl = act(out, cam, t, { ...put, p, a: { ...a, lean, squash, hop }, idle: "none", noBlob: true });
  // the contact shadow: along whatever touches the carpet (fading as he leaves it)
  const touch = P.filter(([, v, r]) => v - r + hop - lift < 0.07).map(([u]) => u + du);
  if (touch.length) {
    const u0 = Math.min(...touch), u1 = Math.max(...touch), n = Math.max(1, Math.round((u1 - u0) / 0.26) + 1), k = (o.shadow ?? 1) * Math.max(0, 1 - lift * 6);
    for (let i = 0; i < n; i++) {
      const u = n === 1 ? (u0 + u1) / 2 : u0 + ((u1 - u0) * i) / (n - 1);
      blob(out, mark[0] + rx * u, mark[1], mark[2] + rz * u, 0.62, k);
    }
  }
  return pl;
};

