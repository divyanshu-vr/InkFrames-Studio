// THE CAMERA A SCENE MAY USE (owner CAMERA-TRANSITIONS). This film has THREE kinds of move and nothing else
// (VISUAL_PLAN §5; the user found an earlier film's camera "a bit too much"; the approved rockets film is the yardstick):
//
//   hold(view, f0, rate?, slide?)     a HOLD: the framing creeps in at about 0.2 % per frame so nothing reads as frozen.
//                                     It is exactly `view` at frame f0 (wider before, tighter after), so two holds
//                                     anchored on the same frame agree: that is how a match dissolve gets the same
//                                     framing on both sides. Long holds (over ~150 f) take CALM.slow (0.1 %/f).
//   push(a, b, f0, dur, ease?)        a PUSH: one slow push-in from framing a to framing b (at most 1.3x tighter),
//                                     creeping before and after. More than 1.3x THROWS.
//   reveal(a, b, f0, dur, ease?)      a REVEAL: one pull-back from framing a to framing b (at most 2.5x wider) that
//                                     brings something new into the frame, then b's creep. Only in the shots flagged
//                                     "reveal" in shots.ts (1, 11, 17b): elsewhere the 1 %/f zoom limit stops it.
// Two variants of the same moves (no new kind of move):
//   creep(view, anchor, rates, slide?) a HOLD whose creep EASES between rates: [[frame, rate], ...]. Exactly `view` at
//                                     `anchor`. Slow a hold to a near-stop while a line lands, let it breathe a little
//                                     faster on an outburst (shot 14), settle it to 0 into a match.
//   pushTo(a, b, end, dur, o?)        a PUSH that lands on framing b at frame `end` (b exact there, or at o.land: a
//                                     match centre), starting dur frames before it.
// The matches and the crossfade into the tile view need NOTHING from the scenes beyond holds anchored on the incoming
// shot's first frame: transit.ts PINS both cameras through them (they ease to a stop, so the rhyme points sit still).
//
// There is NO whip, snap zoom, orbit, arc, crane, follow, dutch tilt, roll, shake or motion blur: camkit throws if you
// call one. To change angle, use the transition shots.ts gives the boundary (a crossfade on moving cameras, or one of
// the three hard cuts). Every helper is a pure function of the frame; anchor frames to words (F(BEATS[...])).
//
// THE ONE COMMAND EVERY SCENE AGENT RUNS after touching a camera key (no render, ~5 s):
//   node scripts/birbal_camstudy.mjs --dir src/videos/birbal_<role>
// It prints the per-shot table and EXITS NON-ZERO on any breach of camkit CALM_LIMITS (film p90 speed <= 6 px/f, peak
// <= 12, zoom <= 1 %/f or 3.3 in reveal shots, no roll, cuts <= 4, matches <= 2, the rhyme of the two matches within
// 2 % of the frame, time dissolves locked), naming the shot and the frame.
import type { Ease, Shot, ShotFn } from "../camkit";
import { full, mixLog, mixCam, camBasis, CALM, CALM_LIMITS, v3 } from "../camkit";
import type { View, V3 } from "../sets/types";
import { SET_VIEWS } from "../sets/index";
import type { SetName } from "../sets/types";
import { FPS, glide } from "../timing";
import type { Pen } from "../toon";
import type { Stage } from "../cast";
export { CALM, CALM_LIMITS };

/** story seconds -> frame */
export const F = (s: number) => Math.round(s * FPS);
/** a reaction lands 2 f before its word (seconds) */
export const LEAD_S = 2 / FPS;
/** push rates per frame AS SEEN: HOLD = a hold's creep (0.2 %/f), SLOW = a long hold's (0.1 %/f) */
export const HOLD = CALM.hold, SLOW = CALM.slow;
/** a set's VIEW by name. A missing name THROWS: the VIEW names are the contract between the sets and the scenes. */
export const V = (set: SetName, name: string): View => {
  const v = SET_VIEWS[set][name];
  if (!v) throw new Error(`shotkit.ts: set "${set}" has no VIEW "${name}" (the VIEW names are the set contract, BRIEF §5)`);
  return v;
};

/** how a creep of `rate` splits so the WHOLE FRAME grows at about `rate` (what study_motion.py measures): a pure dolly
 *  reads only ~0.55 x its rate (the background grows slower than the subject), so it is 0.9 x rate of dolly (depth:
 *  the subject still grows a little faster than the background) plus 0.5 x rate of lens zoom */
export const SEEN = { dolly: 0.9, zoom: 0.5 };
/** a framing pushed in by e^(s) AS SEEN (s = rate x frames; s < 0 = wider): dolly + lens zoom */
const pushed = (v: View, s: number): Shot => {
  const fov = v.fov ?? 40, t = Math.tan((fov * Math.PI) / 360) * Math.exp(-s * SEEN.zoom), k = Math.exp(-s * SEEN.dolly);
  return { pos: [v.look[0] + (v.pos[0] - v.look[0]) * k, v.look[1] + (v.pos[1] - v.look[1]) * k, v.look[2] + (v.pos[2] - v.look[2]) * k], look: v.look, fov: (360 / Math.PI) * Math.atan(t), roll: 0 };
};
/** the framing slid by (sx, sy) px of a 1080 x 1920 frame (screen right / up) at its look distance: the aim moves the
 *  full amount, the lens 40 % of it */
const slid = (c: Shot, sx: number, sy: number): Shot => {
  if (!sx && !sy) return c;
  const C = full(c), b = camBasis(C), L = v3.len(v3.sub(C.look, C.pos)), t = Math.tan((C.fov * Math.PI) / 360);
  const d = v3.add(v3.mul(b.X, (sx / 540) * L * t * (9 / 16)), v3.mul(b.Y, (sy / 960) * L * t));
  return { ...c, pos: v3.add(C.pos, v3.mul(d, 0.4)), look: v3.add(C.look, d) };
};
const asFn = (s: View | ShotFn, f0: number, rate: number): ShotFn => (typeof s === "function" ? s : hold(s, f0, rate));
/** the size of a framing: the frame's height (m) at its look point */
const sizeOf = (c: Shot) => 2 * v3.len(v3.sub(c.look, c.pos)) * Math.tan(((c.fov ?? 40) * Math.PI) / 360);

/** A HOLD: `view` creeping in at `rate` per frame as seen (default HOLD = 0.2 %/f; SLOW for long holds). The framing
 *  is EXACTLY `view` at frame f0: wider before it, tighter after it, always moving (dissolves never sit on a still
 *  frame). slide = [x, y] px per frame of sideways drift (default none; keep it under 0.5). */
export const hold = (view: View, f0: number, rate: number = HOLD, slide: [number, number] = [0, 0]): ShotFn => {
  if (Math.abs(rate) > 0.004) throw new Error(`shotkit.ts: hold rate ${rate} is ${(rate * 100).toFixed(2)} %/f; a hold creeps at about 0.2 %/f (use push or reveal for a move)`);
  if (Math.hypot(slide[0], slide[1]) > 1) throw new Error("shotkit.ts: a hold's slide is at most 1 px/f (a hold is not a pan)");
  return (f: number): Shot => slid(pushed(view, rate * (f - f0)), slide[0] * (f - f0), slide[1] * (f - f0));
};
/** the integral of glide over [0, u] (glide's mean over [0, 1] is 1/2) */
const G = (u: number) => { const x = Math.max(0, Math.min(1, u)); return x * x * x * x * (x * (x - 3) + 2.5); };
/** A HOLD WHOSE CREEP EASES: `view` creeping in at a rate that glides between keyed rates (per frame as seen, like
 *  hold's rate; each at most 0.4 %/f): rates = [[frame, rate], ...] sorted by frame; before the first key the first
 *  rate, after the last the last. The framing is EXACTLY `view` at `anchor` (wider before, tighter after when the rate
 *  is positive). slide = [x, y] px per frame of sideways drift AT THE PEAK RATE: it eases with the rate, so a creep
 *  that stops also stops sliding. Examples:
 *    a line lands, the hold settles:  creep(V("courtyard", "talk"), S12.a, [[S12.a, HOLD], [F(BEATS["12.cat"]), SLOW / 2]])
 *    an outburst breathes faster:     creep(TALK, S12.a, [[S14.a - 6, 0.0005], [S14.a + 8, 0.0025], [S14.b - 10, 0.001]])
 *    settles to a stop into a match:  creep(V("courtyard", "tall"), S16.a, [[S16.a - 30, HOLD], [S16.a - 7, 0]])
 *  Pure; exact (a closed-form integral of the eased rate). */
export const creep = (view: View, anchor: number, rates: readonly (readonly [number, number])[], slide: [number, number] = [0, 0]): ShotFn => {
  if (!rates.length) return hold(view, anchor, 0, [0, 0]);
  for (const [, r] of rates) if (Math.abs(r) > 0.004) throw new Error(`shotkit.ts: creep rate ${r} is ${(r * 100).toFixed(2)} %/f; a hold creeps at about 0.2 %/f (use push or reveal for a move)`);
  if (Math.hypot(slide[0], slide[1]) > 1) throw new Error("shotkit.ts: a creep's slide is at most 1 px/f (a hold is not a pan)");
  for (let i = 1; i < rates.length; i++) if (!(rates[i][0] > rates[i - 1][0])) throw new Error("shotkit.ts: creep rates must be sorted by frame");
  const R = rates.map((k) => [k[0], k[1]] as [number, number]), peak = Math.max(1e-9, ...R.map((k) => Math.abs(k[1])));
  /** the integral of the rate from the first key to f */
  const phi = (f: number): number => {
    if (f <= R[0][0]) return (f - R[0][0]) * R[0][1];
    let s = 0;
    for (let i = 0; i + 1 < R.length; i++) {
      const [fa, ra] = R[i], [fb, rb] = R[i + 1], L = fb - fa;
      if (f <= fb) return s + (f - fa) * ra + (rb - ra) * L * G((f - fa) / L);
      s += L * (ra + rb) / 2;
    }
    const [fl, rl] = R[R.length - 1];
    return s + (f - fl) * rl;
  };
  const p0 = phi(anchor);
  return (f: number): Shot => {
    const s = phi(f) - p0, k = s / peak;
    return slid(pushed(view, s), slide[0] * k, slide[1] * k);
  };
};
/** A PUSH WITH A GIVEN END FRAME: push(a, b) that lands on b at frame `end`, starting dur frames before it. b is exact
 *  at `end`, or at o.land when given (e.g. the centre of a match: the push lands a little early and b's creep carries
 *  it onto the master there); rate = b's creep after it lands (default HOLD). a is exact where the move starts. */
export const pushTo = (a: View | ShotFn, b: View | ShotFn, end: number, dur: number, o: { ease?: Ease; land?: number; rate?: number } = {}): ShotFn =>
  push(a, typeof b === "function" ? b : hold(b, o.land ?? end, o.rate ?? HOLD), end - dur, dur, o.ease ?? glide);
/** A PUSH: one slow push-in from framing a to framing b over [f0, f0 + dur] (eased), at most CALM_LIMITS.pushMax (1.3x)
 *  tighter; a creeps before it and b keeps creeping after it (pass shot fns to control that). The move is straight
 *  ("line": the aim glides from a's look point to b's), so b may sit a little off a's axis (a push toward one side),
 *  never a pan to another subject. Keep dur long: 1.3x over 90 f is 0.3 %/f on average, 0.55 at its peak. */
export const push = (a: View | ShotFn, b: View | ShotFn, f0: number, dur: number, ease: Ease = glide): ShotFn => {
  const A = asFn(a, f0, HOLD), B = asFn(b, f0 + dur, HOLD);
  const k = sizeOf(A(f0)) / sizeOf(B(f0 + dur));
  if (k > CALM_LIMITS.pushMax * 1.02) throw new Error(`shotkit.ts: push of ${k.toFixed(2)}x (a push tightens the frame by at most ${CALM_LIMITS.pushMax}x; VISUAL_PLAN §5)`);
  if (k < 0.98) throw new Error(`shotkit.ts: push() from a tighter to a wider framing (${k.toFixed(2)}x): a pull-back is reveal(), and only in a reveal shot`);
  return (f: number): Shot => {
    const u = (f - f0) / Math.max(1, dur);
    if (u <= 0) return A(f);
    if (u >= 1) return B(f);
    return mixCam(full(A(f)), full(B(f)), ease(u), "line");
  };
};
/** A REVEAL: one pull-back from framing a to framing b over [f0, f0 + dur], at most CALM_LIMITS.revealMax (2.5x) wider,
 *  in log space (the zoom rate stays even and a's subject holds its place on screen while the world opens round it),
 *  then b's creep. path "line" keeps the two view directions parallel instead (the pull-back of shot 17b that keeps the
 *  bonfire in place: lake night_tiles_close -> night_tiles). 2.3x over 70 f peaks near 2.2 %/f, under the 3.3 limit of a reveal shot. */
export const reveal = (a: View | ShotFn, b: View | ShotFn, f0: number, dur: number, ease: Ease = glide, path: "log" | "line" = "log"): ShotFn => {
  const A = asFn(a, f0, HOLD), B = asFn(b, f0 + dur, HOLD);
  const k = sizeOf(B(f0 + dur)) / sizeOf(A(f0)), far = v3.len(v3.sub(full(B(f0 + dur)).pos, full(A(f0)).pos)) / Math.max(1e-6, v3.len(v3.sub(full(A(f0)).look, full(A(f0)).pos)));
  // a pull-back shows either as a wider frame at the look point (k) or as a lens that has backed away (far)
  const wide = Math.max(k, 1 + far);
  if (wide > CALM_LIMITS.revealMax * 1.02) throw new Error(`shotkit.ts: reveal of ${wide.toFixed(2)}x (a reveal widens the frame by at most ${CALM_LIMITS.revealMax}x; VISUAL_PLAN §5)`);
  if (k < 0.98) throw new Error(`shotkit.ts: reveal() from a wider to a tighter framing (${k.toFixed(2)}x): a push-in is push()`);
  return (f: number): Shot => {
    const u = (f - f0) / Math.max(1, dur);
    if (u <= 0) return A(f);
    if (u >= 1) return B(f);
    return path === "log" ? mixLog(full(A(f)), full(B(f)), ease(u)) : mixCam(full(A(f)), full(B(f)), ease(u), "line");
  };
};

// ---------------- placeholder prop cards (fx cards; the CAST / FX owners replace them with the real thing) ----------
/** push a placeholder prop card (camera-facing) */
export const card = (out: Stage, key: string, draw: (p: Pen) => void, cw: number, ch: number, p: V3, w: number, h: number, o: { mode?: "cut" | "soft" | "add"; yawOnly?: boolean; rot?: number } = {}) =>
  out.fx.push({ key, cw, ch, draw, x: p[0], y: p[1], z: p[2], w, h, mode: o.mode ?? "cut", yawOnly: o.yawOnly, rot: o.rot });
const INKC = "#241726";
/** PLACEHOLDER cat: a sitting tabby looking up (CAST replaces it with a registered animal card) */
export const drawCat = (p: Pen) => {
  const g = p.g;
  g.lineWidth = 9; g.strokeStyle = INKC; g.fillStyle = "#b98a55";
  g.beginPath(); g.ellipse(128, 200, 62, 78, 0, 0, Math.PI * 2); g.fill(); g.stroke();
  g.beginPath(); g.ellipse(128, 98, 50, 46, 0, 0, Math.PI * 2); g.fill(); g.stroke();
  for (const sx of [-1, 1]) { g.beginPath(); g.moveTo(128 + sx * 44, 78); g.lineTo(128 + sx * 40, 30); g.lineTo(128 + sx * 14, 60); g.closePath(); g.fill(); g.stroke(); }
  g.fillStyle = INKC; for (const sx of [-1, 1]) { g.beginPath(); g.arc(128 + sx * 18, 86, 5, 0, Math.PI * 2); g.fill(); }
  g.lineWidth = 7; g.beginPath(); g.moveTo(186, 250); g.quadraticCurveTo(240, 240, 226, 190); g.stroke();
};
/** PLACEHOLDER picture bubble (shot 8): a pot over a fire, no writing (FX replaces it) */
export const drawPotBubble = (p: Pen) => {
  const g = p.g;
  g.fillStyle = "#fffaf0"; g.strokeStyle = INKC; g.lineWidth = 10;
  g.beginPath(); g.ellipse(256, 210, 210, 160, 0, 0, Math.PI * 2); g.fill(); g.stroke();
  for (const [x, y, r] of [[150, 420, 26], [112, 468, 15]]) { g.beginPath(); g.arc(x, y, r, 0, Math.PI * 2); g.fill(); g.stroke(); }
  g.fillStyle = "#2b2526"; g.beginPath(); g.ellipse(256, 190, 86, 70, 0, 0, Math.PI * 2); g.fill();
  g.fillStyle = "#8c4630"; g.fillRect(206, 112, 100, 20);
  g.fillStyle = "#ff9a3c"; g.beginPath(); g.moveTo(256, 262); g.quadraticCurveTo(300, 310, 256, 334); g.quadraticCurveTo(212, 310, 256, 262); g.fill();
};
/** PLACEHOLDER casket: a small dark box with brass straps; open = the lid lifted with gold showing (0..1) */
export const drawCasket = (p: Pen, open: number) => {
  const g = p.g;
  g.lineWidth = 8; g.strokeStyle = INKC;
  if (open > 0.05) { g.fillStyle = "#e8c14a"; g.beginPath(); g.ellipse(128, 118, 84, 26 * open, 0, 0, Math.PI * 2); g.fill(); g.stroke(); }
  g.fillStyle = "#5e3b26"; g.fillRect(36, 118, 184, 104); g.strokeRect(36, 118, 184, 104);
  g.save(); g.translate(36, 118); g.rotate(-1.1 * open); g.fillRect(0, -30, 184, 30); g.strokeRect(0, -30, 184, 30); g.restore();
  g.fillStyle = "#c9a043"; for (const x of [70, 170]) g.fillRect(x, 118, 14, 104);
};
