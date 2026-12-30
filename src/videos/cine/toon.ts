// Our own flat 2D cartoon cast + 2D effects, drawn on a canvas (owned by the CHAR agent).
// Construction v2 (characters.md): superellipse heads (pointed crown 1.75 / full jaw 2.3, chin taper, seeded side bulge
// + tilt), bean torsos, single-stroke limbs with ink-dot hands, a thick-thin plum outline weighted away from the light,
// soft painted crescents, deadpan lidded eyes, no blush, no catchlights.
// v3 (Diwali): the Indian costume system on top of the same construction: saree / nauvari / dhoti / kurta / angarkha /
// robes, turbans and crowns, jewellery, four arms, monkey and demon heads, 24 expressions, poses with held props
// (handPos() tells the stage where hands and flames are). Costume parts live in dress.ts, base types in toonbase.ts.
// Design space 600 x 1000 units (soles at y = 975); the canvas transform scales it.
export * from "./toonbase";
import {
  Pen, P2, Blob, Outfit, Build, Expr, Held, Pose, FrontOpts, SideOpts, INK, SKIN, WHITE, MOUTH, TONGUE, GOLD, SH_SKIN, SH_CLOTH, SH_FELT, SH_BLUE,
  rad, clamp, mul, shade, mix, luma, rnd, rotPts, rotAbout, lerp2, curve, ellPts, rrect, taper, taperPath, blobPts, headBlob, thickAngle, DEF_LIGHT, shadowOf, spline,
  warpPt,
} from "./toonbase";
import type { Warp, Viseme, FaceFrom } from "./toonbase";
import {
  headBehind, headFront, hairBack, beardDraw, stacheDraw, faceMarks, muzzleDraw, lowerFront, sareeFront, palluTail, skirtFront, torsoDetails,
  garlandFront, armJewels, drawHeld, dhakDrum, baseDraw, HeadCtx, BodyCtx, Leg, HeldOpt, Anchors, sheetFlame, halfAt,
} from "./dress";

// ---------------- hand-prop registry (extension point; CAST fills it from props.ts) ----------------
export type { HeldOpt, Anchors } from "./dress";
/** draws one hand prop at the dot hand (x, y) in design units; u = head width / 100 (the size unit of every prop);
 *  o.side = +1 screen-right hand / -1 left, o.k = pose phase, o.light = canvas light angle, o.ang = prop angle (deg).
 *  Return anchors in the same units (flame / tip points) if the stage needs them (handPos() reports them). */
export type HoldDraw = (p: Pen, x: number, y: number, u: number, o: HeldOpt) => Anchors | void;
const HOLDS = new Map<string, HoldDraw>();
/** register (or replace, built-ins included) a hand prop by name: registerHold("seal", (p, x, y, u, o) => { ... }).
 *  Characters then hold it with FrontOpts.hold / hold2 / SideOpts.hold = "seal" (or Act.hold in the scenes). */
export const registerHold = (name: string, draw: HoldDraw) => { HOLDS.set(name, draw); };
export const heldNames = () => [...HOLDS.keys()];
const held = (p: Pen, kind: Held, x: number, y: number, u: number, o: HeldOpt = {}): Anchors => {
  // MOTION (Birbal): "name@k" = the prop `name` with its own phase k, whatever the pose's k is ("casket@1": the casket
  // with its lid open while a pose's k tips it or sags under it)
  const at = kind.indexOf("@");
  if (at > 0) return held(p, kind.slice(0, at), x, y, u, { ...o, k: Number(kind.slice(at + 1)) || 0 });
  const d = HOLDS.get(kind);
  return d ? d(p, x, y, u, o) ?? {} : drawHeld(p, kind, x, y, u, o);
};
// MOTION (Birbal): the ONE twig Birbal feeds his fire (pose "feed" holds it between two fingers): a thin dry stick with
// one side shoot, along o.ang (default: out and a little down). CAST may replace it (registerHold("twig", ...)). tip =
// its far end
registerHold("twig", (p, x, y, u, o) => {
  const s = o.side ?? 1, a = rad(o.ang ?? 18), d: P2 = [Math.cos(a) * s, Math.sin(a)], n: P2 = [-d[1], d[0]];
  const at2 = (f: number, w: number): P2 => [x + d[0] * f * u + n[0] * w * u, y + d[1] * f * u + n[1] * w * u];
  const stick = [at2(-3, 0), at2(10, -1.2), at2(22, 0.6), at2(34, -0.4)], shoot = [at2(19, 0.3), at2(25, -4.2), at2(29, -5.6)];
  for (const pts of [stick, shoot]) p.stroke(pts, (pts === stick ? 4.6 : 3.6) * u, INK);
  p.stroke(stick, 2.5 * u, "#8a5a34"); p.stroke(shoot, 1.7 * u, "#9a6a40");
  p.stroke([at2(4, -0.9), at2(16, -0.8)], 0.8 * u, "#c79a68");
  return { tip: at2(34, -0.4) };
});

export const RIFLEMAN: Outfit = { jacket: "#357650", pants: "#3d4440", boots: INK, hat: "shako", belt: "#f1efe6", buttons: "#d9dde0", rifle: true };
export const OFFICER: Outfit = { ...RIFLEMAN, hat: "shako_tall", buttons: "#e8c45a", sash: "#c0353a", sword: true, moustache: "#4a3020", rifle: false, belt: null, build: "stout" };
export const KID: Outfit = { jacket: "#f08a2c", pants: "#3b5b9a", boots: "#f4f1ea", hat: "cap", cap: "#e2453c", build: "kid" };
export const PARENT: Outfit = { jacket: "#7b5ac9", pants: "#3b3f52", boots: "#5a3b2a", hat: "hair", hair: "#5a3b2a" };
export const SKINS = [SKIN, "#f5c9a0", "#ecd0b6", "#c99067"];

export const soldier = (v = 0, extra: Partial<Outfit> = {}): Outfit => {
  const o: Outfit = { ...RIFLEMAN, skin: SKINS[v % 4] };
  if (v % 4 === 1) o.moustache = "#4a3426";
  if (v % 4 === 3) o.moustache = "#2a201a";
  return { ...o, ...extra };
};

export const townsfolk = (v = 0): Outfit => {
  const coats = ["#3f6fb5", "#8c3b4a", "#5d7a3a", "#b5653f", "#2f5f6a", "#7b5ac9"];
  const o: Outfit = { jacket: coats[v % 6], pants: "#3b3f52", boots: "#4a3426", skin: SKINS[v % 4] };
  return v % 2 ? { ...o, hat: "bonnet", dress: ["#d9a441", "#c25a7a", "#5a8fc2"][v % 3] } : { ...o, hat: "tophat" };
};

// =====================================================================================================================
// FACES (MOTION). Every expression is a set of numbers (two eyes, two brows, one mouth), so any two expressions blend:
// brows and mouth interpolate with a small overshoot, eyes close through a lid in-between when their kind changes (ink
// <-> white sclera), the talking mouth (visemes) combines with the expression's mouth, and the head turn slides the
// whole face decal round the head (Pen.warp, bodyFront). Units: u = 1 % of the head width; y down from the eye line.
// =====================================================================================================================
type L3 = [P2, P2, P2];
/** one eye. x is OUTER-positive (mirrored for the left eye). fam 0 = ink (dot / lidded half-disc), 1 = white sclera
 *  with a pupil, 2 = spiral. lid = rest upper-lid cover (0 open .. 1 shut) at `tilt` (+ = inner end lower: angry,
 *  - = droopy); close 0 open .. 1 shut, when only the closed `line` shows (dash, happy ∩, closed ∪, squeeze >, squint
 *  ^; sharp = polyline); feet = crow's feet; look = glance gain (side-eye pushes the pupils into the corners) */
type EyeP = { fam: number; rx: number; ry: number; cy: number; lid: number; tilt: number; pr: number; pdx: number; pdy: number;
  close: number; line: L3; sharp: number; feet: number; look: number; gx: number };
const DASH: L3 = [[-8.5, 0], [0, 0], [8.5, 0]];
const eyeP = (o: Partial<EyeP> = {}): EyeP => ({ fam: 0, rx: 7, ry: 6, cy: -1, lid: 0.5, tilt: 0, pr: 3, pdx: 0, pdy: 0, close: 0, line: DASH, sharp: 0, feet: 0, look: 1, gx: 0, ...o });
const EYE = {
  lid: eyeP(),
  dot: eyeP({ rx: 3.8, ry: 5.5, cy: 0, lid: 0 }),
  small: eyeP({ rx: 3, ry: 4.4, cy: 0, lid: 0 }),
  slit: eyeP({ lid: 0.78 }),
  happy: eyeP({ close: 1, line: [[-7.5, 1], [0, -3], [7.5, 1]] }),
  closed: eyeP({ close: 1, line: [[-7.2, -0.8], [0, 2.5], [7.2, -0.8]] }),
  dash: eyeP({ close: 1 }),
  squeeze: eyeP({ close: 1, line: [[6, -5], [-6, 0], [6, 5]], sharp: 1 }),
  squint: eyeP({ close: 1, line: [[-7.5, 1], [0, -1.6], [7.5, 1]], sharp: 1, feet: 1 }),
  shock: eyeP({ fam: 1, rx: 11, ry: 11, cy: 0, lid: 0, pr: 3, pdx: -1.5, pdy: 1.5 }),
  round: eyeP({ fam: 1, rx: 8.5, ry: 9, cy: 0, lid: 0, pr: 2.9, pdy: 1 }),
  glare: eyeP({ fam: 1, rx: 9.5, ry: 7.5, cy: 0.5, lid: 0.2, tilt: 7, pr: 3.3, pdx: -1, pdy: 1.5 }),
  sad: eyeP({ rx: 6.5, ry: 5.5, cy: 0.5, lid: 0.46, tilt: -3.8 }),
  spiral: eyeP({ fam: 2, rx: 8, ry: 8, cy: 0, lid: 0 }),
};
/** brow: inner / outer end offsets (u, + = down), arch (u, + = middle up), width at the inner / outer end */
type BrowP = { i: number; o: number; a: number; w0: number; w1: number };
const br = (i: number, o: number, a = 0, w0 = 5, w1 = 2.5): BrowP => ({ i, o, a, w0, w1 });
const ARCH = br(-7, -7, 2.2, 4, 4);
/** mouth: half width w, corner lift up (+ smile / - frown), skew (+ = right corner up), opening (u) of which `hi` sits
 *  above the corner line (0 = a "D", 0.5 = an "O"), round 0..1, squareness sq 0..1, upper / lower teeth band (u),
 *  tongue 0..1, tongue out (tout), wobble (wave), tooth gaps, offset (dx, dy), closed line width lw, F/V lip tuck */
type MouthP = { w: number; up: number; skew: number; open: number; hi: number; round: number; sq: number; teeth: number; lower: number;
  tongue: number; tout: number; wave: number; gaps: number; dx: number; dy: number; lw: number; fv: number };
const mP = (o: Partial<MouthP> = {}): MouthP => ({ w: 5.5, up: 0, skew: 0, open: 0, hi: 0.1, round: 0, sq: 0, teeth: 0, lower: 0, tongue: 0, tout: 0, wave: 0, gaps: 0, dx: 0, dy: 0, lw: 4, fv: 0, ...o });
const MO = {
  dash: mP({ w: 5.5, skew: 0.4 }),
  flat: mP({ w: 4, lw: 3.6 }),
  frown: mP({ w: 6.1, up: -2.3, dy: -0.5 }),
  smirk: mP({ w: 6.45, up: 2.65, skew: 0.65, dx: 1.45, dy: 1 }),
  smile: mP({ w: 7.5, up: 2.96, dy: 1.5 }),
  soft: mP({ w: 5.4, up: 1.73, dy: 0.5, lw: 3.4 }),
  smileWide: mP({ w: 10.6, up: 4.45, dy: 2 }),
  grin: mP({ w: 12, dy: -1, open: 8, hi: 0, teeth: 3, lw: 3 }),
  laugh: mP({ w: 16, open: 11, hi: 0, teeth: 3, tongue: 1, lw: 3 }),
  roar: mP({ w: 14, dy: -1, open: 11, hi: 0, teeth: 3, lw: 3 }),
  o: mP({ w: 3.5, open: 8, hi: 0.5, round: 1, dx: 4, lw: 2.8 }),
  oc: mP({ w: 4.2, open: 10.8, hi: 0.5, round: 1, dy: 1, lw: 2.8 }),
  O: mP({ w: 9, open: 22, hi: 0.5, round: 1, dy: 2, lw: 3.2 }),
  wave: mP({ w: 9, wave: 1, lw: 3 }),
  teeth: mP({ w: 12, open: 8, hi: 0.5, sq: 0.85, teeth: 4, lower: 4, gaps: 1, lw: 3 }),
  snarl: mP({ w: 12, open: 11, hi: 0.5, sq: 0.7, teeth: 3.6, lower: 3, lw: 3 }),
  lick: mP({ w: 7.5, up: 2.96, dy: 1.5, tout: 1 }),
};
type FaceP = { e: [EyeP, EyeP]; b: [BrowP, BrowP]; m: MouthP; sweat: number; puff: number; twitch: number };
/** eyes [back, front], brows [back, front], mouth, extras (front = the screen-right eye unless the outfit faces) */
const fc = (eb: EyeP, ef: EyeP, bb: BrowP, bf: BrowP, m: MouthP, x: Partial<FaceP> = {}): FaceP => ({ e: [eb, ef], b: [bb, bf], m, sweat: 0, puff: 0, twitch: 0, ...x });
const fs = (e: EyeP, b: BrowP, m: MouthP, x: Partial<FaceP> = {}) => fc(e, e, b, b, m, x);
const FACE: Record<Expr, FaceP> = {
  neutral: fs(EYE.lid, br(0, -1), MO.dash),
  stern: fs(EYE.lid, br(3, -2), MO.frown),
  grin: fs(EYE.happy, br(-3, -3), MO.grin),
  laugh: fs(EYE.squeeze, br(-4, -4), MO.laugh),
  whistle: fs(EYE.dash, br(-2, -4), MO.o),
  nervous: fs(EYE.small, br(-3, 2), MO.wave, { sweat: 1 }),
  shock: fs(EYE.shock, ARCH, MO.O),
  relief: fs(EYE.happy, br(-2, 1), MO.smileWide),
  relief_open: fs(EYE.happy, br(-2, 1), MO.grin),
  dazed: fs(EYE.spiral, br(-3, 2), MO.wave),
  pained: fc(EYE.squeeze, EYE.lid, br(-3, 2), br(-3, 2), MO.teeth),
  smile: fs(EYE.dot, br(0, -1), MO.smirk),
  smile_closed: fs(EYE.happy, br(0, -1), MO.smile),
  lick: fs(EYE.dot, br(0, -1), MO.lick),
  serene: fs(EYE.closed, br(-1, 0), MO.soft),
  devotion: fs(EYE.closed, br(-3, 1), MO.soft),
  wink: fc(EYE.dot, EYE.happy, br(-4, -4), br(2, 0), MO.smirk),
  fierce: fs(EYE.glare, br(6, -3), MO.roar),
  sad: fs(EYE.sad, br(-4, 3), MO.frown),
  awe: fs(EYE.round, br(-6, -5), MO.oc),
  proud: fs(EYE.happy, br(-3, -5), MO.smileWide),
  smug: fc(EYE.slit, EYE.slit, br(-5, -6), br(2, 0), MO.smirk),
  doubletake: fs(EYE.round, br(-7, -6), MO.flat),
  confident: fs(EYE.lid, br(2, -2), MO.smirk),
  angry: fs(EYE.glare, br(7, -2), MO.snarl),
  // ---- MOTION additions ----
  /** half-lidded, pupils pushed into the corners (aim them with look / lookAt), mouth pursed to one side */
  side_eye: fs(eyeP({ lid: 0.6, look: 1.5, gx: 0.9 }), br(1.5, -0.5), mP({ w: 4.6, up: -0.6, skew: -0.9, dx: 3 })),
  /** half lids, flat brows, flat short mouth */
  deadpan: fs(eyeP({ lid: 0.64 }), br(1, 0.6), mP({ w: 5, up: -0.2 })),
  /** one brow up, lids down, one mouth corner up */
  scoff: fc(eyeP({ lid: 0.6 }), eyeP({ lid: 0.42 }), br(2.4, 0.5), br(-7.5, -5, 1.5), mP({ w: 6, up: 0.8, skew: 2.4, dx: 2.5 })),
  /** forced grin with teeth, eyes too wide (twitches with FrontOpts.tw) */
  frozen_smile: fs(eyeP({ fam: 1, rx: 9, ry: 9.5, cy: 0, lid: 0, pr: 2.2 }), br(-6, -4.5), mP({ w: 13.5, up: 3, open: 5.5, hi: 0.12, sq: 0.35, teeth: 5.5, gaps: 0.8, lw: 3 }), { twitch: 1 }),
  /** fainting: spinning spirals, slack open mouth */
  faint: fs(EYE.spiral, br(-4, 2), mP({ w: 4.5, open: 6, hi: 0.4, round: 0.7, tongue: 0.7, dy: 1, lw: 3 })),
  /** tender awe (cradling the silver coin like a newborn) */
  cradle_awe: fs(eyeP({ close: 1, line: [[-7, 0.6], [0, -2.4], [7, 0.6]] }), br(-5.5, 0.5, 1), mP({ w: 6.5, up: 2.2, open: 4, hi: 0.3, round: 0.35, dy: 1, lw: 3 })),
  /** evil-genius grin: angry lids, V brows, wide toothy grin */
  evil_grin: fs(eyeP({ lid: 0.55, tilt: 3.5, rx: 7.5 }), br(6, -4), mP({ w: 14, up: 5.5, skew: 0.8, open: 6.5, hi: 0.04, teeth: 3.4, gaps: 0.6, lw: 3 })),
  /** sly wink: the front eye shut in a smile, smirk */
  sly_wink: fc(eyeP({ lid: 0.5 }), eyeP({ close: 1, line: [[-7.5, 0.5], [0, -2.5], [7.5, 0.5]] }), br(-5, -6), br(2.5, 0.5), mP({ w: 7, up: 2.8, skew: 1.6, dx: 2, dy: 1 })),
  /** puffed cheeks (the drummer): pucker, cheeks bulge (the head contour swells) */
  puffed: fs(eyeP({ lid: 0.66 }), br(-4, -3), mP({ w: 2.8, open: 0.6, hi: 0.5, round: 1, lw: 3.6 }), { puff: 1 }),
  /** hot-ouch: squeezed eyes, gritted teeth, sweat */
  hot_ouch: fs(EYE.squeeze, br(-4, 3), mP({ w: 12, up: -1.6, open: 7, hi: 0.45, sq: 0.6, teeth: 3.2, lower: 3.2, gaps: 0.7, lw: 3 }), { sweat: 1 }),
  /** "hmph": eyes shut, flat brows, pout (lift the chin with nod < 0) */
  hmph: fs(eyeP({ close: 1, line: [[-7.2, -0.4], [0, 2.2], [7.2, -0.4]] }), br(2.5, -1.2), mP({ w: 5, up: -2.6, dy: 1.2, lw: 4.2 })),
  /** eye-roll: white eyes, pupils up under the lids (the eyeroll beat sweeps them) */
  eyeroll: fs(eyeP({ fam: 1, rx: 8, ry: 8.5, cy: 0, lid: 0.2, pr: 2.6, pdy: -4.6 }), br(-3, -4), mP({ w: 5.5, up: -0.8, skew: 1.2 })),
  /** biting a coin: squint, clenched teeth */
  bite: fs(eyeP({ lid: 0.7, tilt: 2 }), br(2, -1), mP({ w: 10, open: 4.5, hi: 0.5, sq: 0.6, teeth: 2.2, lower: 2.2, gaps: 0.6, lw: 3 })),
  /** a pleasant talking base (soft lids, light smile) */
  talk_smile: fs(eyeP({ lid: 0.42 }), br(-2, -2), mP({ w: 7.5, up: 2.4, dy: 1 })),
  /** after a face-plant: one eye spinning, one wide, mouth agape with the tongue out */
  dizzy: fc(EYE.spiral, eyeP({ fam: 1, rx: 9.5, ry: 10, cy: 0, lid: 0, pr: 2.2, pdx: 1.5, pdy: -1 }), br(-5, 2), br(-7, -3, 1.5), mP({ w: 8, up: -1, skew: 1.5, open: 7, hi: 0.3, sq: 0.3, teeth: 2.5, tout: 1, dx: 1, lw: 3 })),
  /** goofy: squeezed eyes, open grin, tongue out */
  tongue_out: fs(EYE.squeeze, br(-4, -4), mP({ w: 11, up: 2, open: 7, hi: 0.1, teeth: 3, tout: 1, lw: 3 })),
};

// ---------------- blending ----------------
const lr = (a: number, b: number, t: number) => a + (b - a) * t;
const lp = (a: P2, b: P2, t: number): P2 => [a[0] + (b[0] - a[0]) * t, a[1] + (b[1] - a[1]) * t];
const sm = (x: number) => { const t = clamp(x, 0, 1); return t * t * (3 - 2 * t); };
/** ease-out with a small overshoot (s 1.0 ~ 4 %, 1.3 ~ 6 %, 1.7 ~ 10 %): 0 -> 1, settles at exactly 1 */
export const easeBack = (x: number, s = 1.3) => { const y = clamp(x, 0, 1) - 1; return 1 + (s + 1) * y * y * y + s * y * y; };
const lerpEye = (a: EyeP, b: EyeP, t: number): EyeP => ({
  fam: a.fam, rx: lr(a.rx, b.rx, t), ry: lr(a.ry, b.ry, t), cy: lr(a.cy, b.cy, t), lid: lr(a.lid, b.lid, t), tilt: lr(a.tilt, b.tilt, t),
  pr: lr(a.pr, b.pr, t), pdx: lr(a.pdx, b.pdx, t), pdy: lr(a.pdy, b.pdy, t), close: lr(a.close, b.close, t),
  line: [lp(a.line[0], b.line[0], t), lp(a.line[1], b.line[1], t), lp(a.line[2], b.line[2], t)], sharp: lr(a.sharp, b.sharp, t), feet: lr(a.feet, b.feet, t), look: lr(a.look, b.look, t),
  gx: lr(a.gx, b.gx, t),
});
/** eyes of different kinds shut on the way (a lid in-between: the swap happens while closed) */
const mixEye = (a: EyeP, b: EyeP, m: number): EyeP => {
  const t = clamp(m, 0, 1);
  if (a.fam === b.fam) return lerpEye(a, b, sm(t));
  const line: L3 = [lp(a.line[0], b.line[0], sm(t)), lp(a.line[1], b.line[1], sm(t)), lp(a.line[2], b.line[2], sm(t))];
  if (t < 0.5) return { ...a, close: lr(a.close, 1, sm(t / 0.5)), line, sharp: lr(a.sharp, b.sharp, t), feet: lr(a.feet, b.feet, t) };
  return { ...b, close: lr(1, b.close, sm((t - 0.5) / 0.5)), line, sharp: lr(a.sharp, b.sharp, t), feet: lr(a.feet, b.feet, t) };
};
const mixBrow = (a: BrowP, b: BrowP, t: number): BrowP => ({ i: lr(a.i, b.i, t), o: lr(a.o, b.o, t), a: lr(a.a, b.a, t), w0: lr(a.w0, b.w0, t), w1: lr(a.w1, b.w1, t) });
const MKEYS = ["w", "up", "skew", "open", "hi", "round", "sq", "teeth", "lower", "tongue", "tout", "wave", "gaps", "dx", "dy", "lw", "fv"] as const;
const mixMouth = (a: MouthP, b: MouthP, t: number): MouthP => {
  const r = { ...a };
  for (const k of MKEYS) r[k] = lr(a[k], b[k], t);
  return r;
};
/** face A -> B at progress m (linear 0..1): eyes smooth (closing through a lid when their kind changes), brows and
 *  mouth ease out with a small overshoot */
const blendFace = (A: FaceP, B: FaceP, m: number): FaceP => {
  const t = clamp(m, 0, 1), eb = easeBack(t, 1.5), em = easeBack(t, 1.1);
  return {
    e: [mixEye(A.e[0], B.e[0], t), mixEye(A.e[1], B.e[1], t)], b: [mixBrow(A.b[0], B.b[0], eb), mixBrow(A.b[1], B.b[1], eb)],
    m: mixMouth(A.m, B.m, em), sweat: lr(A.sweat, B.sweat, sm(t)), puff: lr(A.puff, B.puff, em), twitch: lr(A.twitch, B.twitch, sm(t)),
  };
};
/** an expression or a (frozen, nested) blend of two */
const faceOf = (f: FaceFrom | undefined, depth = 0): FaceP => {
  if (!f) return FACE.neutral;
  if (typeof f === "string") return FACE[f] ?? FACE.neutral;
  if (depth > 3) return FACE[f.expr] ?? FACE.neutral;
  return blendFace(faceOf(f.from, depth + 1), FACE[f.expr] ?? FACE.neutral, f.mix);
};
/** the face this frame: expr, blended from exprFrom by exprMix */
const faceNow = (expr: Expr, from?: FaceFrom, m?: number): FaceP =>
  from !== undefined && m !== undefined && m < 1 ? blendFace(faceOf(from), FACE[expr] ?? FACE.neutral, m) : FACE[expr] ?? FACE.neutral;

/** the talking mouth: visemes (open / round / wide / F-V / M-B-P) shaped by the expression's own mouth (a smile talks
 *  wider, a scowl flatter), mixed in by v.k */
const talkMouth = (base: MouthP, v: Viseme): MouthP => {
  const smile = clamp(base.up / 4, -1, 1), o = clamp(v.open, 0, 1) * (1 - v.mbp), rd = clamp(v.round, 0, 1), wd = clamp(v.wide, 0, 1), fv = clamp(v.fv, 0, 1) * (1 - v.mbp);
  const T: MouthP = {
    ...base,
    w: Math.max(3.4, 6.5 + 5.2 * o * (1 - rd) + 5.5 * wd - 2.8 * rd * (0.5 + 0.5 * o) + 0.25 * (base.w - 6) + 2.6 * Math.max(0, smile)) * (1 + 0.05 * fv),
    open: (17.5 * o * (1 - 0.28 * wd) * (1 - 0.35 * Math.max(0, -smile)) + 3 * wd * clamp(o * 3, 0, 1) + 4.6 * fv) * (1 - 0.12 * rd),
    hi: 0.18 + 0.27 * rd - 0.08 * fv, round: rd * clamp(o * 2.5, 0, 1), sq: 0.14 * wd + 0.2 * fv,
    teeth: 1.6 + 3 * wd + 2.4 * o * (1 - rd) + 4.4 * fv, lower: 1.6 * wd * o,
    tongue: clamp((o - 0.5) * 2.2, 0, 1) * (1 - rd) * 0.8, tout: 0, wave: 0, gaps: 0,
    up: base.up * 0.65 + 1.5 * wd, skew: base.skew * 0.7, dx: base.dx * 0.7, dy: base.dy * 0.5 + 0.6 + 0.8 * o,
    lw: 4 + 0.7 * v.mbp, fv,
  };
  return mixMouth(base, T, clamp(v.k, 0, 1));
};

// ---------------- drawing ----------------
const qpts = (l: L3, sharp: number, n = 10): P2[] => (sharp >= 0.5 ? [l[0], l[1], l[2]] : curve(l[0], l[1], l[2], n));
/** eye capture for eyePos(): each drawn eye reports its centre, pupil (radii), white ring and openness, already through
 *  the Pen's transform (head warp + head / body rotation), so it is exactly where the drawing puts it */
type EyeCap = { c: P2; pupil: P2; rx: number; ry: number; ring: number; open: number };
let EYE_CAP: EyeCap[] | null = null;
const capEye = (p: Pen, c: P2, pupil: P2, rx: number, ry: number, ring: number, open: number) => {
  if (EYE_CAP) EYE_CAP.push({ c: p.P(c[0], c[1]), pupil: p.P(pupil[0], pupil[1]), rx, ry, ring, open });
};
/** one eye at design (x, ey). side +1 = the screen-right eye; sx squeezes it sideways (the far eye of a turned head);
 *  lookX / lookY glance -1..1 (relative to the head); lid = blink 0..1; spin = spiral phase (turns) */
const drawEye = (p: Pen, E: EyeP, x: number, ey: number, u: number, side: number, lookX: number, lookY: number, skin: string, sx: number, lid: number, spin: number) => {
  const c = clamp(Math.max(E.close, lid), 0, 1), lw = 3.8 * u;
  lookX += E.gx * (lookX < -0.05 ? -1 : 1);
  const X = (lx: number) => x + side * lx * u * sx, Y = (ly: number) => ey + ly * u;
  const ln: L3 = [[X(E.line[0][0]), Y(E.line[0][1])], [X(E.line[1][0]), Y(E.line[1][1])], [X(E.line[2][0]), Y(E.line[2][1])]];
  if (E.fam === 2) {
    capEye(p, [x, ey], [x, ey], 7.7 * u * sx, 7.7 * u * (1 - c), 0, 1 - c);
    if (c < 0.97) {
      const s: P2[] = [], k = 1 - c, a0 = spin * Math.PI * 2;
      for (let t = 1; t < 15; t++) s.push([x + Math.cos(t * 0.9 + a0) * t * 0.55 * u * sx, ey + Math.sin(t * 0.9 + a0) * t * 0.55 * u * k]);
      p.stroke(s, 2.4 * u);
    }
    if (c > 0.6) p.stroke(qpts(ln, E.sharp), lw * clamp((c - 0.6) * 3, 0, 1));
    return;
  }
  if (c >= 0.995) {
    capEye(p, ln[1], ln[1], E.rx * u * sx, 0, 0, 0);
    p.stroke(qpts(ln, E.sharp), lw);
    if (E.feet > 0.05) {
      const fw = 1.7 * u * clamp(E.feet, 0, 1);
      p.stroke([[X(8.5), Y(-3.5)], [X(12), Y(-6)]], fw); p.stroke([[X(8.5), Y(2.5)], [X(12), Y(4)]], fw);
    }
    return;
  }
  const midY = (E.line[0][1] + E.line[1][1] + E.line[2][1]) / 3;
  const cy = lr(E.cy, midY, c), ry = E.ry * (1 - c), ext = E.fam === 1 ? 0.6 : 2;
  const yl = lr(E.cy - E.ry + 2 * E.ry * E.lid, midY, c), ht = (E.tilt / 2) * (1 - c);
  const lidRaw: L3 = [[X(-(E.rx + ext)), Y(yl + ht)], [X(0), Y(yl)], [X(E.rx + ext), Y(yl - ht)]];
  const wl = sm((c - 0.55) / 0.45);
  const lidL: L3 = [lp(lidRaw[0], ln[0], wl), lp(lidRaw[1], ln[1], wl), lp(lidRaw[2], ln[2], wl)];
  const lidPts = qpts(lidL, wl > 0.5 ? E.sharp : 0);
  const bnd = E.lid > 0.05 || c > 0.05 ? E.rx + ext : E.rx + 30;
  const under: P2[] = [[X(-bnd), lidPts[0][1]], ...lidPts, [X(bnd), lidPts[lidPts.length - 1][1]], [X(bnd), Y(60)], [X(-bnd), Y(60)]];
  const ecx = x, ecy = Y(cy), erx = E.rx * u * sx, ery = Math.max(0.01, ry * u);
  const lidW = clamp(Math.max(E.lid, c) / 0.08, 0, 1);
  if (E.fam === 0) {
    const gx = lookX * 3 * u * E.look, gy = lookY * 1.6 * u;
    capEye(p, [ecx, ecy], [ecx + gx, ecy + gy], erx, ery, 0, 1 - c);
    p.clip(under, () => p.ell(ecx + gx, ecy + gy, erx, ery, INK, 0));
    if (lidW > 0) p.stroke(lidPts, lw * lidW);
  } else {
    const prr = E.pr * u * (1 - 0.3 * c);
    const mx = Math.max(0, erx - prr - 0.6 * u), my = Math.max(0, ery - prr - 0.6 * u);
    const px = ecx + clamp(side * E.pdx * u * sx + lookX * 3.2 * u * E.look, -mx, mx), py = ecy + clamp((E.pdy * (1 - c) + lookY * 3.2) * u, -my, my);
    capEye(p, [ecx, ecy], [px, py], prr, prr, erx, 1 - c);
    p.clip(under, () => {
      p.ell(ecx, ecy, erx, ery, WHITE, 2.4 * u);
      p.clip(ellPts(ecx, ecy, erx, ery), () => p.dot(px, py, prr));
    });
    if (lidW > 0 && (E.lid > 0.01 || c > 0.01)) p.stroke(lidPts, 2.6 * u * lidW);
  }
  void skin;
};

/** brow: a tapered curve over the eye at x (side +1 = screen right), by = brow line */
const drawBrow = (p: Pen, B: BrowP, x: number, by: number, u: number, side: number, sx: number, k = 1) => {
  const a: P2 = [x - side * 8.5 * u * sx, by + B.i * u], b: P2 = [x + side * 8.5 * u * sx, by + B.o * u];
  const m: P2 = [x, by + ((B.i + B.o) / 2 - B.a) * u];
  taperPath(p, curve(a, m, b, 8), Math.max(0.5, B.w0) * u * k, Math.max(0.5, B.w1) * u * k);
};

/** mouth outline: lower lip right -> left, upper lip left -> right (corners shared), superellipse squareness */
const mouthPts = (M: MouthP, mx: number, my: number, u: number, sx = 1) => {
  const n = 2 + 6 * clamp(M.sq, 0, 1), cy = my + M.dy * u, cx = mx + M.dx * u, w = Math.max(0.6, M.w) * u * sx;
  const open = Math.max(0, M.open) * u, hi = clamp(M.hi, 0, 0.5), loH = open * (1 - hi), hiH = open * hi;
  const e = 2 / n, N = 16, lo: P2[] = [], up: P2[] = [];
  const wav = (x: number) => M.wave * 1.5 * u * Math.sin(((x - cx) / w) * 7.8);
  for (let i = 0; i <= N; i++) {
    const th = (Math.PI * i) / N, c = Math.cos(th), s = Math.sin(th), C = Math.sign(c) * Math.abs(c) ** e, S = Math.abs(s) ** e;
    const xl = cx + w * C, xu = cx - w * C;
    lo.push([xl, cy + loH * S - M.up * u * c * c - M.skew * u * c + wav(xl)]);
    up.push([xu, cy - hiH * S - M.up * u * c * c + M.skew * u * c + wav(xu)]);
  }
  return { lo, up, cx, cy, w, loH, hiH };
};
/** the mouth: a line (closed) that opens into a filled shape with teeth bands, tongue, gaps; lineCol = outline colour
 *  of a closed mouth (a lighter parting on a dark beard) */
const drawMouth = (p: Pen, M: MouthP, mx: number, my: number, u: number, sx: number, lineCol: string) => {
  const { lo, up, cx, cy, w, loH } = mouthPts(M, mx, my, u, sx);
  const o = Math.max(0, M.open), fillK = clamp((o - 0.35) / 1.6, 0, 1);
  const shape = [...lo, ...up.slice(1, -1)];
  if (fillK > 0) {
    p.poly(shape, MOUTH, 0);
    p.clip(shape, () => {
      const tH = Math.min(M.teeth, o * 0.95) * u, lH = Math.min(M.lower, o * 0.9) * u, gc = mix(WHITE, INK, 0.5);
      const gaps = (band: P2[]) => { if (M.gaps > 0.05) p.clip(band, () => { for (const j of [-1, 0, 1]) { const gx = cx + j * w * 0.42; p.stroke([[gx, cy - 60 * u], [gx, cy + 60 * u]], 1.3 * u * M.gaps, gc); } }); };
      if (tH > 0.2 * u) { const band = [...up, ...up.slice().reverse().map(([x, y]) => [x, y + tH] as P2)]; p.poly(band, WHITE, 0); gaps(band); }
      if (lH > 0.2 * u) { const band = [...lo, ...lo.slice().reverse().map(([x, y]) => [x, y - lH] as P2)]; p.poly(band, WHITE, 0); gaps(band); }
      if (M.tongue > 0.02 && loH > 2 * u) p.ell(cx + 2 * u, cy + loH * 0.86, 0.46 * w, Math.max(1.4 * u, 0.36 * loH) * clamp(M.tongue, 0, 1), TONGUE, 0);
    });
  }
  const g = p.g;
  g.lineJoin = "round"; g.lineCap = "round";
  p.path(shape, true);
  g.strokeStyle = fillK > 0.5 ? INK : lineCol; g.lineWidth = lr(M.lw, 3, fillK) * u; g.stroke();
  if (M.fv > 0.05 && fillK > 0) p.stroke(curve([cx - w * 0.55, cy + loH * 0.98], [cx, cy + loH * 0.98 + 2.4 * u], [cx + w * 0.55, cy + loH * 0.98], 8), 2.2 * u * M.fv, INK);
  if (M.tout > 0.02) { const k = clamp(M.tout, 0, 1); p.ell(cx + 6 * u, cy + 3 * u * k, 3.6 * u * k, 4.6 * u * k, TONGUE, 2.4 * u * k); }
};

/** face options resolved per frame (bodyFront / bodySide) */
type FaceRun = { face: FaceP; look: number; lookY: number; lid: number; turn: number; brow: number; tw: number; vis?: Viseme };
type FaceCfg = { o: Outfit; skin: string; stout: boolean; brow: number; bow: number };
/** the expression's face, its blend, the talking mouth and the brow lift, for one frame */
const faceRun = (opts: { expr?: Expr; exprFrom?: FaceFrom; exprMix?: number; vis?: Viseme; look?: number; lookY?: number; blink?: boolean | number; turn?: number; brow?: number; tw?: number }): FaceRun => {
  const F = faceNow(opts.expr ?? "neutral", opts.exprFrom, opts.exprMix);
  const v = opts.vis;
  const face = v && v.k > 0.001 ? { ...F, m: talkMouth(F.m, v) } : F;
  return { face, look: opts.look ?? 0, lookY: opts.lookY ?? 0, lid: lidOf(opts.blink), turn: opts.turn ?? 0, brow: opts.brow ?? 0, tw: opts.tw ?? 0, vis: v };
};
/** under a hat or turban a raised brow stops at the rim */
const underBrim = (B: BrowP, brow: number): BrowP => (brow < 20 ? { ...B, i: Math.max(-3, B.i), o: Math.max(-3, B.o), a: Math.min(1.4, B.a) } : B);
/** brows lifted (+) or furrowed (-) by the acting layer */
const browLift = (B: BrowP, L: number): BrowP => (L >= 0 ? { ...B, i: B.i - 1.25 * L, o: B.o - 0.8 * L, a: B.a + 0.12 * L } : { ...B, i: B.i - 1.4 * L, o: B.o - 0.35 * L });
const lidOf = (b: boolean | number | undefined) => (b === true ? 1 : Number(b) || 0);

/** face v3 (front / 3-4). Eyes 26u apart on the centre line, brows ~20u up, mouth 20u down; the head turn slides it all
 *  (warp) and narrows the far eye here. No blush, no catchlights. Returns the eye-pair centre x. */
const faceFront = (p: Pen, c: HeadCtx, R: FaceRun, f: FaceCfg) => {
  const { cx, W } = c, u = W / 100, F = R.face, facing = c.facing, fx = cx + 7 * u * facing, o = f.o, tn = clamp(R.turn, -1.4, 1.4);
  const cy = c.hc + f.bow * 9 * u;
  const tw = R.tw, fr1 = (v: number) => v - Math.floor(v), twk = F.twitch > 0.5 && (fr1(tw * 1.3) < 0.07 || fr1(tw * 0.77 + 0.3) < 0.05) ? 1 : 0;
  for (const side of [-1, 1]) {
    const front = facing ? side === facing : side > 0;
    let E = F.e[front ? 1 : 0];
    if (o.squint && front) E = EYE.squint;
    if (f.bow > 0.5) E = { ...E, close: 1, line: EYE.closed.line };
    if (twk && front && E.fam !== 2) E = { ...E, lid: Math.min(1, E.lid + 0.25), close: E.close };
    const far = tn * side > 0, at = Math.abs(tn);
    const sx = far ? 1 - 0.32 * at : 1 + 0.05 * at;
    const ex = (13 - clamp((E.rx - 8.5) / 2.5, 0, 1)) * u * (far ? 1 - 0.1 * at : 1);
    const x = fx + side * ex;
    drawEye(p, E, x, cy, u, side, R.look, R.lookY, f.skin, sx, R.lid, tw * 0.9);
    const B = underBrim(browLift(F.b[front ? 1 : 0], R.brow + (twk && front ? 1.5 : 0)), f.brow), by = cy - f.brow * u;
    drawBrow(p, B, x, by, u, side, sx, o.face === "demon" ? 1.4 : 1);
  }
  const mx = cx + 8 * u * facing, my = cy + 20 * u;
  const M = twk ? { ...F.m, skew: F.m.skew + 1.2, up: F.m.up - 0.6 } : F.m;
  const beardDark = !!o.beard && luma(o.beard) < 0.6;
  const part = o.beard ? (beardDark ? mix(o.beard, WHITE, 0.6) : mix(o.beard, INK, 0.74)) : INK;
  drawMouth(p, o.beard ? { ...M, lw: M.lw + 0.8 } : M, mx, my + (o.beard ? 1.5 * u : 0), u, 1, part);
  if (o.fangs) for (const s of [-1, 1]) p.poly([[mx + s * 9 * u, my - 1 * u], [mx + s * 5 * u, my - 1 * u], [mx + s * 7.4 * u, my + 7 * u]], WHITE, 1.4 * u);
  stacheDraw(c, mx, cy, f.stout);
  // 3/4 view: a small nose tick on the facing side
  const at = Math.abs(tn);
  if (at > 0.22 && o.face !== "monkey") {
    const s = Math.sign(tn), g = p.g, a0 = g.globalAlpha;
    g.globalAlpha = a0 * clamp((at - 0.22) / 0.3, 0, 1);
    p.stroke([[fx + s * 3 * u, cy + 3 * u], [fx + s * 7.5 * u, cy + 10 * u], [fx + s * 2.5 * u, cy + 11 * u]], 3 * u);
    g.globalAlpha = a0;
  }
  if (F.sweat > 0.05) {
    // the drop slides down the temple and re-forms (with FrontOpts.tw = time)
    const k = clamp(F.sweat, 0, 1), ph = tw * 0.8 - Math.floor(tw * 0.8), sx0 = cx + 40 * u * (facing || 1), sy0 = cy - 22 * u + 14 * u * ph * ph;
    const g = p.g, a0 = g.globalAlpha; g.globalAlpha = a0 * (ph > 0.85 ? (1 - ph) / 0.15 : 1);
    p.ell(sx0, sy0, 3 * u * k, 5 * u * k, "#9fd4ff", 2 * u * k);
    g.globalAlpha = a0;
  }
  return fx;
};

/** profile face (facing screen-right): one eye, brow, nose tick, mouth near the front edge; no skin bump nose, no ear */
const faceSide = (p: Pen, c: HeadCtx, R: FaceRun, f: FaceCfg) => {
  const hx = c.cx, hy = c.hc + f.bow * 9 * c.u, u = c.W / 100, F = R.face, ex = hx + 27 * u, ey = hy, o = f.o;
  let E = F.e[1];
  if (f.bow > 0.5) E = { ...E, close: 1, line: EYE.closed.line };
  drawEye(p, E, ex, ey, u, 1, 0.6 + 0.4 * R.look, R.lookY, f.skin, 0.8, R.lid, R.tw * 0.9);
  const B = underBrim(browLift(F.b[1], R.brow), f.brow), by = ey - f.brow * u;
  if (B.a > 1.2) p.arc(ex, by - 6 * u, 9 * u, 3 * u, 200, 340, 4 * u);
  else taper(p, [ex + 8 * u, by + B.i * u], [ex - 7 * u, by - u + B.o * u], 5 * u, 2.5 * u);
  if (o.face !== "monkey") p.stroke([[hx + 44 * u, hy + 4 * u], [hx + 47.5 * u, hy + 9 * u], [hx + 43 * u, hy + 10 * u]], 3 * u);
  // the mouth always shows: on a beard a closed mouth is a parting line in a contrasting tone (the audit's "screaming
  // beard" was a dark wedge with no mouth on it)
  const M = { ...F.m, w: F.m.w * 0.62, dx: F.m.dx * 0.5 };
  const beardDark = !!o.beard && luma(o.beard) < 0.6;
  const part = o.beard ? (beardDark ? mix(o.beard, WHITE, 0.6) : mix(o.beard, INK, 0.74)) : INK;
  drawMouth(p, o.beard ? { ...M, lw: M.lw + 0.8, w: Math.max(M.w, 5) } : M, hx + 33 * u, hy + 21 * u + (o.beard ? 1.5 * u : 0), u, 1, part);
  const col = o.moustache ?? o.beard;
  if (col) taper(p, [hx + 41 * u, hy + 13.5 * u], [hx + 25 * u, hy + (f.stout ? 11.5 : 16) * u], f.stout ? 6 * u : 4.5 * u, 1.6 * u, col);
  if (F.sweat > 0.05) p.ell(hx - 30 * u, hy - 24 * u, 3 * u, 5 * u, "#9fd4ff", 2 * u);
};
/** every expression's face numbers (the faces sheet) */
export const faceTable = () => FACE;

// ---------------- legacy hats (bridge) ----------------
const BONNET = "#e9cf8f", BONNET_BRIM = "#d6b46a";
const hatBehindLegacy = (p: Pen, o: Outfit, H: Blob, cx: number, hc: number, light: number, thick: number, ow: number, side: boolean) => {
  if (o.hat !== "bonnet") return;
  const bb = blobPts(cx - (side ? 12 : 0) * (H.a / 50), hc - 0.07 * 2 * H.b, { ...H, a: H.a * 1.17, b: H.b * 1.13, asym: 0, egg: 0.04, seed: H.seed + 3 });
  p.shadedFill(bb, BONNET, mul(BONNET, SH_CLOTH), light, H.a * 1.17);
  p.inkRing(bb, ow * 0.85, thick);
};

const hatOnLegacy = (p: Pen, o: Outfit, hp: P2[], H: Blob, cx: number, hc: number, light: number, seed: number, facing: number, side: boolean) => {
  const W = 2 * H.a, HH = 2 * H.b, u = W / 100, crown = hc - H.b, ow = 0.85 * 5 * u;
  const a = H.rot + rad(4 * (rnd(seed, 20) - 0.5));
  const R = (pts: P2[]) => rotPts(pts, a, cx, hc);
  const sag = (yb: number, wb: number): P2[] => {
    const base: P2[] = [];
    for (let i = 0; i <= 12; i++) { const t = i / 12; base.push([cx + wb * (2 * t - 1), yb + 3 * u * (1 - (2 * t - 1) ** 2)]); }
    return base;
  };
  if (o.hat === "shako" || o.hat === "shako_tall") {
    const tall = o.hat === "shako_tall", yb = crown + 0.25 * HH, ht = (tall ? 0.66 : 0.56) * HH, wb = 46 * u, wt = 52 * u;
    const body = R([...sag(yb, wb).reverse(), [cx - wt, yb - ht], [cx + wt, yb - ht]]);
    p.shadedFill(body, "#3a3d47", "#24262d", light, wt, 0.4);
    if (tall) p.clip(body, () => p.band(R([[cx - wt - 5 * u, yb - ht + 0.07 * HH], [cx + wt + 5 * u, yb - ht + 0.07 * HH]]), "#e8c45a", 0.06 * HH, 1.5 * u));
    p.poly(body, null, ow);
    const deg = (a * 180) / Math.PI;
    if (side) {
      p.poly(R([[cx + 36 * u, yb - 1 * u], [cx + 60 * u, yb + 8 * u], [cx + 34 * u, yb + 6 * u]]), "#16171b", 2.5 * u);
      const [tx, ty] = R([[cx + 24 * u, yb - ht - 6 * u]])[0];
      p.ell(tx, ty, 7 * u, 7 * u, "#2b7a4b", 2.5 * u);
    } else {
      const [px, py] = R([[cx + 3 * u * facing, yb + 3 * u]])[0];
      p.ell(px, py, 34 * u, 0.045 * HH, "#16171b", 2.5 * u, 0, 180, deg);
      const [bx, by] = R([[cx, yb - 0.45 * ht]])[0];
      p.ell(bx, by, 7 * u, 6 * u, tall ? "#e8c45a" : "#c9ccd2", 2 * u, 0, 360, deg);
      p.arc(bx, by, 3.5 * u, 2.8 * u, 200, 500, 1.6 * u);
      const [tx, ty] = R([[cx, yb - ht - 6 * u]])[0];
      p.ell(tx, ty, 7 * u, 7 * u, "#2b7a4b", 2.5 * u);
    }
  } else if (o.hat === "cap" || o.hat === "hair") {
    const cut = crown + (o.hat === "cap" ? 0.3 : 0.42) * HH;
    const keep = (x: number, y: number) => y < cut || (side && o.hat === "hair" && x < cx - 6 * u && y < hc + 0.42 * H.b);
    const n = hp.length, startIdx = Math.max(0, hp.findIndex(([x, y], i) => keep(x, y) && !keep(hp[(i + n - 1) % n][0], hp[(i + n - 1) % n][1])));
    const arc = [...hp.slice(startIdx), ...hp.slice(0, startIdx)].filter(([x, y]) => keep(x, y))
      .map(([x, y]) => [cx + (x - cx) * 1.03, hc + (y - hc) * 1.03] as P2);
    if (arc.length < 3) return;
    if (o.hat === "hair") {
      const [x0, y0] = arc[arc.length - 1], [x1, y1] = arc[0];
      for (let i = 1; i < 6; i++) arc.push([x0 + ((x1 - x0) * i) / 6, y0 + ((y1 - y0) * i) / 6 + (i % 2 ? 4 * u : 0)]);
    }
    const col = o.hat === "cap" ? o.cap! : o.hair!;
    p.shadedFill(arc, col, mul(col, SH_FELT), light, H.a, 0.35);
    p.poly(arc, null, ow);
    if (o.hat === "hair") {
      const s = side ? -1 : facing || 1;
      p.stroke([[cx + s * 10 * u, cut - 30 * u], [cx + s * 2 * u, cut - 12 * u]], 1.2 * u);
    }
    if (o.hat === "cap") {
      const deg = (a * 180) / Math.PI;
      if (side) p.poly(R([[cx + 40 * u, cut - 2 * u], [cx + 74 * u, cut + 4 * u], [cx + 40 * u, cut + 6 * u]]), shade(col, 0.8), ow);
      else {
        const s = facing || (rnd(seed, 21) < 0.5 ? -1 : 1), [px, py] = R([[cx + s * 4 * u, cut + 1.5 * u]])[0];
        p.ell(px, py, 32 * u, 0.06 * HH, shade(col, 0.8), ow, 0, 180, deg);
      }
    }
  } else if (o.hat === "tophat") {
    const yb = crown + 0.22 * HH, ht = 0.8 * HH, wb = 0.31 * W, wt = 0.33 * W, col = "#2e2a36";
    const body = R([...sag(yb, wb).reverse(), [cx - wt, yb - ht], [cx + wt, yb - ht]]);
    p.shadedFill(body, col, mul(col, SH_FELT), light, wt, 0.4);
    p.clip(body, () => p.band(R([[cx - wt - 4 * u, yb - 0.13 * HH], [cx + wt + 4 * u, yb - 0.13 * HH]]), shade(o.jacket, 0.9), 0.14 * HH, 0.8 * u));
    p.poly(body, null, ow);
    const [bx, by] = R([[cx, yb + 1 * u]])[0];
    p.ell(bx, by, 0.45 * W, 0.05 * HH, "#1d1b22", ow, 0, 360, (a * 180) / Math.PI);
  } else if (o.hat === "bonnet") {
    const [bx, by] = R([[cx + (side ? 6 * u : 0), crown + 0.16 * HH]])[0];
    p.arc(bx, by, 0.5 * W, 0.2 * HH, 200, 340, 7 * u, BONNET_BRIM);
    p.arc(bx, by, 0.5 * W + 3.5 * u, 0.2 * HH + 3.5 * u, 200, 340, 1.2 * u);
    const cy = hc + H.b * 0.98;
    p.stroke([[cx - 14 * u, cy - 4 * u], [cx, cy + 2 * u], [cx + 14 * u, cy - 4 * u]], 2 * u, BONNET_BRIM);
  }
};
const LEGACY_HATS = ["shako", "shako_tall", "cap", "hair", "tophat", "bonnet"];

// ---------------- builds ----------------
export type Arms = [P2[], P2[]];
/** held prop (bridge); for the hammer the number is the strike 0 (raised) .. 1 (struck) */
export type Prop = null | "icecream" | "shako" | ["hammer", number];

export const BUILD: Record<Build, { a: number; torso: number; legs: number; tw: number }> = {
  adult: { a: 118, torso: 1.1, legs: 1.4, tw: 0.8 },
  stout: { a: 118, torso: 1.15, legs: 1.32, tw: 0.92 },
  kid: { a: 112, torso: 0.85, legs: 1.0, tw: 0.72 },
  elder: { a: 116, torso: 1.06, legs: 1.3, tw: 0.82 },
  big: { a: 122, torso: 1.2, legs: 1.26, tw: 1.06 },
  small: { a: 106, torso: 0.78, legs: 0.86, tw: 0.68 },
};

const footStroke = (p: Pen, a: P2, b: P2, w: number, col: string) => {
  if (col !== INK) p.stroke([a, b], w + 3, INK);
  p.stroke([a, b], w, col);
};
/** a do-nothing Pen: runs a drawing only to collect its anchor points (handPos) */
const NULLG: CanvasRenderingContext2D = (() => {
  const f: () => unknown = () => proxy;
  const proxy: unknown = new Proxy(f, { get: () => f, set: () => true, apply: () => proxy });
  return proxy as CanvasRenderingContext2D;
})();

// ---------------- front layout ----------------
/** an arm: shoulder / elbow / hand, its layer, the held prop; MOTION: `cord` = a lashing cord from the hand to that
 *  point (pose "lash"), hand "two" = two fingers out along the forearm (Hyder's flick) */
type ArmL = { pts: [P2, P2, P2]; layer: "back" | "front" | "over"; held?: Held | null; side: number; hand?: "dot" | "join" | "cup" | "none" | "palm" | "face" | "two"
  // MOTION (Birbal): pinch (two fingers along the forearm: a twig between them), index (one finger out along `fa`), fist,
  // tap (a resting hand whose fingers drum: hopt.k = the cycle), cup1 (one cupped palm), cover (a hand over the mouth)
  | "pinch" | "index" | "fist" | "tap" | "cup1" | "cover"
  // CAST-2 (TEA-FIX): frameL = a director's L (index along fa, thumb along ta, canvas degrees; hopt.k 0..1 = curled..open)
  | "frameL"; hopt?: HeldOpt; heldAt?: P2; cord?: P2; ta?: number;
  /** MOTION (Birbal): the finger's angle for hand "index" (canvas degrees in the upper-body frame; default: along the
   *  forearm); hrot = a turn of the held prop about its held point (degrees: a casket being tipped) */
  fa?: number; hrot?: number };
type FrontLayout = {
  Bd: { a: number; torso: number; legs: number; tw: number }; skin: string; H: Blob; W: number; HH: number; u: number; sole: number;
  torsoBot: number; chin: number; hc: number; crown: number; hipY: number; legs: Leg[]; A: number; Ah: number; bow: number;
  T: Blob; tcx: number; tp: P2[]; arms: ArmL[]; pose: Pose; seated: boolean; kneel: boolean; bell: boolean; dp: P2[] | null; k: number; main: number;
  legMode: "walk" | "sit" | "kneel" | "fall" | "dress" | "stride" | "squat" | "ride";
  /** MOTION: the pose's own head nod and turn (added to FrontOpts.nod / turn: a stooped man looks down, a sipper lifts
   *  his chin, a writer's head follows the pen) */
  nod: number; turn: number;
  /** MOTION (Birbal): a tapping foot (pose "tap"): the toe of the leg on screen side `side` lifts by `lift` units */
  tap?: { side: number; lift: number };
};
/** the knee-slap cycle (pose "kneeslap", phase x 0..1): hand height 0 (on the thigh) .. 1 (raised), the body dip on the
 *  slap. Rise 0..0.45, hang to 0.58, SLAP 0.58..0.65, rebound and rest */
const slapAt = (x: number): { h: number; dip: number } => {
  const s3 = (v: number) => { const t = clamp(v, 0, 1); return t * t * (3 - 2 * t); };
  if (x < 0.45) return { h: s3(x / 0.45), dip: 0 };
  if (x < 0.58) return { h: 1 + 0.06 * Math.sin(((x - 0.45) / 0.13) * Math.PI), dip: 0 };
  if (x < 0.65) { const t = (x - 0.58) / 0.07; return { h: 1 - t * t, dip: t * t }; }
  const y = (x - 0.65) / 0.35;
  return { h: 0.12 * Math.exp(-y * 9) * Math.abs(Math.sin(y * 16)), dip: Math.exp(-y * 6) };
};
/** MOTION (rockets): the body attitude a pose brings with it (blends with the pose): crouch 0..1 (hips down, knees
 *  out), a sideways bend toward the main hand (deg, the card-plane stoop of a front view), and a head nod */
const poseAttitude = (pose: Pose, k: number, main: number, alt = false, amp = 1, low = false): { crouch: number; lean: number; nod: number; turn: number; shrug?: number } => {
  const e = (v: number) => { const t = clamp(v, 0, 1); return t * t * (3 - 2 * t); }, x = ((k % 1) + 1) % 1;
  const a = poseAtt(pose, k, main, alt, e, x, amp, low);
  // the head follows the work: the writer's pen along the line, the face turned to the glass, the eyes on the wrap
  const turn = pose === "scribble" ? 0.16 * ((x < 0.82 ? x / 0.82 : 1 - e((x - 0.82) / 0.18)) - 0.5) : pose === "spyglass" ? main * 0.2 * e(k)
    : pose === "lash" ? -main * 0.1 : pose === "kneeslap" ? main * 0.1 * slapAt(x).dip : poseTurnB(pose, k, main, e, x, amp);
  return { ...a, turn };
};
/** MOTION (Birbal): one fanning stroke over a cycle x 0..1: -1 (cocked) -> +1 (a quick flap down, x 0..0.32) -> back up */
const fanStroke = (x: number) => (x < 0.32 ? -Math.cos((Math.PI * x) / 0.32) : Math.cos((Math.PI * (x - 0.32)) / 0.68));
/** MOTION (the Queen): a cough's jerk over one cycle x 0..1: a sharp hack at 0..0.12, a smaller one at 0.3..0.4, rest */
const qJerk = (x: number) => (x < 0.12 ? Math.sin((Math.PI * x) / 0.12) : x > 0.3 && x < 0.4 ? 0.6 * Math.sin((Math.PI * (x - 0.3)) / 0.1) : 0);
/** MOTION (Birbal): the head turn a Birbal pose brings (0 for every older pose): the head goes with the hand */
const poseTurnB = (pose: Pose, k: number, main: number, e: (v: number) => number, x: number, amp: number): number => {
  switch (pose) {
    case "feed": return main * 0.12 * e(k);
    case "sweep": return main * (-0.26 + 0.6 * e(k));
    case "dip": return main * 0.14 * e(k);
    case "give": return main * 0.2 * e(k);
    case "catch": return main * 0.16;
    case "out": return main * 0.14;
    case "stir": return 0.07 * amp * Math.cos(x * Math.PI * 2);
    case "titter": return -main * 0.1;
    case "toast_side": return main * 0.26;
    default: return 0;
  }
};
const poseAtt = (pose: Pose, k: number, main: number, alt: boolean, e: (v: number) => number, x: number, amp: number, low: boolean): { crouch: number; lean: number; nod: number; shrug?: number } => {
  switch (pose) {
    // MOTION (Birbal): low = squatting / seated (the legs do not crouch; the bend is smaller)
    case "feed": return { crouch: 0.75 * e(k), lean: main * (low ? 9 : 17) * e(k), nod: (low ? 0.2 : 0.3) * e(k) };
    case "fan": return { crouch: 0.06, lean: main * (1.8 + 1.3 * fanStroke(x) * amp), nod: 0.07 };
    case "chin": return { crouch: 0, lean: main * 2.5, nod: 0.1 };
    case "finger": return { crouch: 0, lean: -main * 1.2, nod: 0 };
    case "aim": return { crouch: 0, lean: 3.5 * Math.cos(k * Math.PI * 2), nod: 0 };
    case "sweep": return { crouch: 0, lean: main * (-3 + 7 * e(k)), nod: 0 };
    case "tuck": return { crouch: 0.1, lean: 0, nod: 0.12, shrug: 0.5 };
    case "dip": return { crouch: 0.15 + 0.85 * e(k), lean: main * (3 + 11 * e(k)), nod: 0.34 * e(k) };
    case "armsup": return { crouch: 0, lean: 0, nod: -0.1 * e(k), shrug: 0.25 * e(k) };
    case "give": return { crouch: 0.05, lean: main * 7 * e(k), nod: 0.14 * e(k) };
    case "heavy": return { crouch: 0.12 + 0.5 * e(k), lean: 0, nod: 0.1 * e(k), shrug: -0.25 * e(k) };
    case "wade": return { crouch: 0.06, lean: 3 * Math.sin(x * Math.PI * 2), nod: -0.04, shrug: 0.5 };
    case "hug": return { crouch: 0.06, lean: 0, nod: 0.1, shrug: 0.55 };
    case "catch": return { crouch: 0, lean: main * 2, nod: -0.05 };
    case "out": return { crouch: 0, lean: main * 3, nod: 0 };
    case "salute": return { crouch: 0.1, lean: 0, nod: 0.42 };
    case "stir": return { crouch: 0.05, lean: 3.2 * amp * Math.cos(x * Math.PI * 2), nod: 0.12 + 0.04 * amp * Math.sin(x * Math.PI * 2) };
    case "titter": return { crouch: 0.04, lean: -main * 3, nod: 0.14, shrug: 0.3 };
    case "toast": return { crouch: 0.05, lean: 0, nod: 0.1, shrug: 0.25 };
    case "toast_side": return { crouch: 0.05, lean: main * 5, nod: 0.08, shrug: 0.2 };
    case "light": return { crouch: 0.12 + 0.88 * e(k), lean: main * (alt ? 7 : 21) * e(k), nod: 0.4 * e(k) };
    case "fire": { const r = e(k / 0.4); return { crouch: 1 - 0.55 * r, lean: main * (15 - 11 * r), nod: 0.26 - 0.32 * r }; }
    case "kneeslap": { const s = slapAt(x); return { crouch: 0.3 + 0.16 * s.dip, lean: main * (5 + 5 * s.dip - 2 * s.h), nod: 0.1 * s.dip - 0.06 * s.h }; }
    case "lash": return { crouch: 0.08, lean: 0, nod: 0.24 };
    case "spyglass": return { crouch: 0, lean: -main * 3 * e(k), nod: -0.04 * e(k) };
    case "sip": return { crouch: 0, lean: -main * 1.5 * e(k), nod: -0.16 * e(k) };
    case "flag": return { crouch: 0, lean: main * 3.5 * Math.sin(x * Math.PI * 2 - 0.5), nod: 0 };
    case "heart": return { crouch: 0, lean: 0, nod: 0.05 };
    case "grip": return { crouch: 0.1, lean: 0, nod: 0.12 };
    case "scribble": return { crouch: 0.06, lean: main * 1.8 * ((x < 0.82 ? x / 0.82 : 1 - e((x - 0.82) / 0.18)) - 0.5), nod: 0.3 };
    // MOTION (the Queen)
    case "fingerframe": return { crouch: 0, lean: -main * 1.2 * e(k), nod: 0.06 * e(k) };
    case "crank": return { crouch: 0.04, lean: main * (1.2 + 0.8 * Math.sin(x * Math.PI * 2)), nod: 0.08 };
    case "swipe": return { crouch: 0.08, lean: main * (3 + 2 * e(x / 0.55)), nod: 0.18 };
    case "appeal": return { crouch: 0.03 * e(k), lean: 0, nod: -0.16 * e(k), shrug: 0.3 * e(k) };
    case "cover": return { crouch: 0.05 * e(k), lean: 0, nod: 0.12 * e(k), shrug: 0.4 * e(k) };
    case "armsCrossed": return { crouch: 0, lean: 0, nod: -0.06, shrug: 0.12 };
    case "twirl": return { crouch: 0, lean: -main * 1.5, nod: -0.08 };
    case "cough": { const j = qJerk(x); return { crouch: 0.04 + 0.1 * j, lean: main * 1.5 * j, nod: 0.12 + 0.2 * j, shrug: 0.15 + 0.5 * j }; }
    case "splutter": { const j = qJerk(x); return { crouch: 0.3 + 0.12 * j, lean: main * (3 + 2 * j), nod: 0.42 + 0.12 * j, shrug: 0.3 + 0.4 * j }; }
    default: return { crouch: 0, lean: 0, nod: 0 };
  }
};
/** prop angle (deg) for a hand of screen side `side` so that a prop drawn along [cos(a) * side, sin(a)] (the props.ts
 *  convention: x mirrored by the hand's side) points along the design vector (dx, dy) */
const angTo = (side: number, dx: number, dy: number) => (Math.atan2(dy, dx * (side || 1)) * 180) / Math.PI;
const CORD = "#b99464";

const isBell = (o: Outfit) => o.lower === "saree" || o.lower === "robe" || (!!o.dress && !o.lower);
/** two-bone arm: elbow for shoulder S and hand Hd (lengths l1, l2), bending toward +x when bend > 0 (outward), then down */
const ik2 = (S: P2, Hd: P2, l1: number, l2: number, bend: number): P2 => {
  const dx = Hd[0] - S[0], dy = Hd[1] - S[1], d = clamp(Math.hypot(dx, dy), 1, l1 + l2 - 0.01);
  const a = Math.acos(clamp((l1 * l1 + d * d - l2 * l2) / (2 * l1 * d), -1, 1)), base = Math.atan2(dy, dx);
  const e1: P2 = [S[0] + l1 * Math.cos(base + a), S[1] + l1 * Math.sin(base + a)], e2: P2 = [S[0] + l1 * Math.cos(base - a), S[1] + l1 * Math.sin(base - a)];
  const sc = (e: P2) => (e[0] - S[0]) * bend + 0.35 * (e[1] - S[1]);
  return sc(e1) >= sc(e2) ? e1 : e2;
};
/** keyframed point along a cycle phase k in 0..1 (keys ascending in k, wrapping), smoothstep between keys */
const kfP = (k: number, keys: [number, P2][]): P2 => {
  const x = ((k % 1) + 1) % 1, n = keys.length;
  for (let i = 0; i < n; i++) {
    const [k0, a] = keys[i], [k1r, b] = keys[(i + 1) % n], k1 = i + 1 < n ? k1r : k1r + 1;
    const xx = x < k0 && i === n - 1 ? x + 1 : x;
    if (xx >= k0 && xx < k1) { const t = (xx - k0) / Math.max(1e-6, k1 - k0); return lp(a, b, t * t * (3 - 2 * t)); }
  }
  return keys[0][1];
};
const kfN = (k: number, keys: [number, number][]): number => kfP(k, keys.map(([kk, v]) => [kk, [v, 0] as P2]))[0];

const layoutFront = (o: Outfit, opts: FrontOpts): FrontLayout => {
  const { phase = 0, mode = "march", lift = 60, prop = null, tilt = 0, headTilt = 0, wave, facing = 0, seed = 1 } = opts;
  let pose: Pose = opts.pose ?? (wave !== undefined ? "wave" : mode === "sit" ? "sit" : mode === "cross" ? "sit_cross" : mode === "ride" ? "ride" : "stand");
  const k = opts.k ?? wave ?? 0, main = opts.side ?? 1;
  // MOTION (rockets): the pose's own crouch / bend / nod / head turn
  const amp = clamp(opts.amp ?? 1, 0, 2);
  const att = poseAttitude(pose, k, main, !!opts.hold2, amp, mode === "squat" || mode === "heels" || mode === "cross" || mode === "sit");
  const Bd = BUILD[o.build ?? "adult"], skin = o.skin ?? SKIN, two = Math.PI * 2;
  const sc = o.scale ?? 1;
  // the head bulges toward the turn (continuous 3/4 view; a frontal head keeps its seeded side)
  const H0 = headBlob(seed, Bd.a * sc, facing), tn = clamp((opts.turn ?? 0) + att.turn, -1.4, 1.4);
  const H: Blob = facing ? H0 : { ...H0, asym: lr(H0.asym, 0.1 * Math.sign(tn || 1), clamp(Math.abs(tn) * 1.4, 0, 1)), rot: H0.rot + rad(4 * tn) };
  const W = 2 * H.a, HH = 2 * H.b, u = W / 100;
  const tall = (1 + Bd.torso + Bd.legs) * HH, sole = 975;
  // leg stances: sit (cross-legged), heels (kneeling back on the heels), squat (on the heels, knees up)
  const heels = pose === "sit_heels" || mode === "heels", squat = pose === "squat" || mode === "squat";
  const cross = pose === "sit_cross" || mode === "cross", ride = pose === "ride" || mode === "ride";
  const seated = pose === "sit" || pose === "meditate" || mode === "sit" || heels || cross;
  const kneel = pose === "kneel_bow";
  const bell = isBell(o) && mode !== "fall";
  // the pose's crouch only on standing legs
  const crouch = !seated && !squat && !heels && !kneel && !ride && mode !== "fall" && pose !== "stride" ? att.crouch : 0;
  const bobA = mode === "march" ? 0.042 * tall : mode === "stroll" ? 0.03 * tall : 0, bob = bobA * Math.cos(2 * two * phase);
  // the head lags the body's bounce a little (overlap)
  const headLag = bobA * 0.35 * (Math.cos(2 * two * phase - 1.0) - Math.cos(2 * two * phase));
  let hipY: number;
  if (squat) hipY = sole - 0.5 * HH;
  else if (heels) hipY = sole - 0.42 * HH;
  else if (seated) hipY = sole - 0.2 * HH;
  else if (kneel) hipY = sole - 0.62 * HH;
  else hipY = sole - Bd.legs * HH + bob - 0.12 * HH + crouch * 0.26 * HH;
  const bow = kneel ? 0.35 + 0.65 * clamp(k, 0, 1) : 0;
  const torsoBot = hipY + 0.12 * HH;
  // breathing: the chest rises ~1.2 % of the torso (the head and shoulders ride on it)
  const breath = clamp(opts.breath ?? 0, -1.5, 1.5) * 0.012 * Bd.torso * HH;
  const chin = torsoBot - Bd.torso * HH * (1 - 0.18 * bow) * (seated ? 0.86 : squat ? 0.9 : 1) - breath, hc = chin - H.b + bow * 0.18 * HH + headLag, crown = hc - H.b;
  // ---- legs (design units, not rotated) ----
  const legs: Leg[] = [];
  let legMode: FrontLayout["legMode"] = "walk";
  if (squat) {
    legMode = "squat";
    for (const s of [-1, 1]) legs.push({ hip: [300 + s * 15 * u, hipY], knee: [300 + s * 0.46 * W, hipY - 0.17 * HH], foot: [300 + s * 0.27 * W, sole - 4 * u], up: 0 });
  } else if (heels) {
    legMode = "sit";
    for (const s of [-1, 1]) legs.push({ hip: [300 + s * 15 * u, hipY], knee: [300 + s * 0.34 * W, sole - 0.08 * HH], foot: [300 + s * 0.13 * W, sole - 0.025 * HH], up: 0 });
  } else if (seated) {
    legMode = "sit";
    for (const s of [-1, 1]) legs.push({ hip: [300 + s * 15 * u, hipY], knee: [300 + s * 0.56 * W, sole - 0.09 * HH], foot: [300 - s * 0.12 * W, sole - 0.03 * HH], up: 0 });
  } else if (kneel) {
    legMode = "kneel";
    for (const s of [-1, 1]) legs.push({ hip: [300 + s * 15 * u, hipY], knee: [300 + s * 26 * u, sole - 0.05 * HH], foot: [300 + s * 34 * u, sole - 0.03 * HH], up: 0 });
  } else if (mode === "fall") {
    legMode = "fall";
    legs.push({ hip: [300 - 15 * u, hipY], knee: [300 - 46 * u, hipY + 0.5 * HH], foot: [300 - 70 * u, hipY + 0.72 * HH], up: 0 });
    legs.push({ hip: [300 + 15 * u, hipY], knee: [300 + 50 * u, hipY + 0.45 * HH], foot: [300 + 76 * u, hipY + 0.22 * HH], up: 0 });
  } else if (ride) {
    // astride: thighs out over the saddle, shins down the flanks to the stirrups (the hips keep the standing height)
    legMode = "ride";
    for (const s of [-1, 1]) legs.push({ hip: [300 + s * 15 * u, hipY], knee: [300 + s * 0.44 * HH, hipY + 0.2 * HH], foot: [300 + s * 0.47 * HH, hipY + 0.62 * HH], up: 0 });
  } else if (pose === "stride") {
    // Trivikrama: one leg planted, the other swung up and out toward the sky (nearly straight, 35 deg off vertical)
    legMode = "stride";
    const s = main, hip: P2 = [300 + s * 15 * u, hipY], Lg = 1.36 * HH, ang = rad(47);
    legs.push({ hip: [300 - s * 15 * u, hipY], knee: [300 - s * 22 * u, hipY + 0.6 * HH], foot: [300 - s * 26 * u, sole - 4 * u], up: 0 });
    legs.push({ hip, knee: [hip[0] + s * Math.sin(ang) * Lg * 0.5 + s * 10 * u, hip[1] - Math.cos(ang) * Lg * 0.5 + 4 * u], foot: [hip[0] + s * Math.sin(ang) * Lg, hip[1] - Math.cos(ang) * Lg], up: 1 });
    if (s < 0) legs.reverse();
  } else {
    legMode = bell ? "dress" : "walk";
    const L = mode === "march" ? lift * 1.25 : mode === "stroll" ? lift * 0.55 : 0;
    // the stiff faint: legs straight and together
    const stiff = pose === "stiff";
    for (const [side, ph] of [[-1, 0], [1, 0.5]] as const) {
      const up = Math.max(0, Math.sin(two * (phase + ph))) * L;
      const hx = 300 + side * (stiff ? 9 : 15) * u, fx = 300 + side * (bell ? 12 : stiff ? 12 : 22) * u + side * crouch * 9 * u, fy = sole - 4 * u - up;
      // a crouch (MOTION) bends the knees outward
      const knee: P2 = [(hx + fx) / 2 + side * (1.5 * u + up * 0.16 + crouch * 0.17 * HH), (hipY + fy) / 2 - up * 0.08 - crouch * 0.03 * HH];
      legs.push({ hip: [hx, hipY], knee, foot: [fx, fy], up });
    }
  }
  // ---- upper body ----
  const sway = mode === "march" ? 1.6 * Math.sin(two * phase) : mode === "stroll" ? 1.0 * Math.sin(two * phase) : 0;
  const A = tilt + sway + (pose === "stride" ? -9 * main : 0) + (squat ? 0 : 0) + att.lean;
  const fl = o.top === "kurta" || o.top === "kameez";
  const tBot = fl && !seated && !kneel && !squat && !ride ? Math.min(sole - 0.5 * HH * (Bd.legs / 1.4), torsoBot + 0.5 * HH) : torsoBot;
  const T: Blob = { a: ((Bd.tw / 2) * W) / 1.06 * (fl ? 1.02 : 1) * (txB(o).wide ?? 1), b: 0.5 * (tBot - (chin - 0.25 * HH)), nTop: 2.2, nBot: fl ? 3.4 : 2.6,
    egg: o.build === "stout" || o.build === "big" ? 0.17 : fl ? 0.08 : 0.12, asym: 0.04 * (facing || clamp(tn, -1, 1)), rot: 0, noise: 0.006, seed: seed + 7 };
  const tcx = 300 + 3 * u * (facing || clamp(tn, -1, 1) * 0.6), tp = blobPts(tcx, tBot - T.b, T);
  // the bell silhouette of a saree / robe / dress
  let dp: P2[] | null = null;
  if (bell) {
    const robe = o.lower === "robe" || (!!o.dress && !o.lower);
    const top = chin - 0.2 * HH, bot = seated || squat || ride ? hipY + 0.02 * HH : kneel ? sole - 0.03 * HH : sole - (robe ? 0.08 : 0.1) * HH;
    const big = o.build === "stout" || o.build === "big";
    const D: Blob = { a: (robe ? 0.42 : 0.385) * W * (big ? 1.12 : 1), b: 0.5 * (bot - top), nTop: 2.0, nBot: 3.2, egg: robe ? 0.25 : 0.22,
      asym: 0.02 * (facing || clamp(tn, -1, 1)), rot: 0, noise: 0.005, seed: seed + 9 };
    dp = blobPts(tcx, bot - D.b, D);
  }
  const shrug = clamp((opts.shrug ?? 0) + (att.shrug ?? 0), -0.3, 1.3);
  const shY = chin + 0.12 * HH - shrug * 0.1 * HH;
  const shX = bell && dp ? Math.max(0.6 * T.a, halfAt(dp, shY, tcx) * 0.9) : 0.85 * T.a;
  const sh = (side: number): P2 => [tcx + side * shX, shY];
  const outX = (side: number, y: number) => (bell && dp ? Math.max(1.12 * T.a + 4 * u, halfAt(dp, y, tcx) + 9 * u) : 1.12 * T.a + 4 * u);
  const hang = (side: number, fwd: number): [P2, P2, P2] => {
    const S = sh(side), ey2 = S[1] + 0.48 * HH + shrug * 0.03 * HH, ex = tcx + side * outX(side, ey2) + side * shrug * 6 * u;
    const hy = chin + 1.04 * HH - Math.abs(fwd) * 9 * u - shrug * 0.06 * HH, hx = tcx + side * outX(side, hy) + side * 3 * u - side * 6 * u * Math.max(0, fwd) + side * 4 * u * Math.max(0, -fwd) + side * shrug * 10 * u;
    return [S, [ex, ey2], [hx, hy]];
  };
  const l1 = 0.5 * HH, l2 = 0.52 * HH;
  /** an arm whose hand goes to Hd, elbow solved outward */
  const armTo = (s: number, Hd: P2, extra: Partial<ArmL> = {}, bend: number = s): ArmL => {
    const S = sh(s), d = Math.hypot(Hd[0] - S[0], Hd[1] - S[1]), mx = l1 + l2 - 1;
    const H2: P2 = d > mx ? [S[0] + ((Hd[0] - S[0]) * mx) / d, S[1] + ((Hd[1] - S[1]) * mx) / d] : Hd;
    // bend (MOTION, Birbal): the elbow's preferred side (default: outward; 0 = hanging below the hand: an arm held out)
    return { pts: [S, ik2(S, H2, l1, l2, bend), H2], layer: "front", side: s, ...extra };
  };
  const sw = mode === "march" || mode === "stroll" ? Math.sin(two * phase) : 0;
  const arms: ArmL[] = [];
  const hold = opts.hold ?? null, hold2 = opts.hold2 ?? null;
  const hangArm = (s: number, held: Held | null = null): ArmL => {
    if (held === "umbrella") {
      // the parasol is held up beside the body, its shaft leaning in so the canopy covers the head
      const S = sh(s), Hd: P2 = [tcx + s * (T.a + 10 * u), chin + 0.26 * HH];
      return { pts: [S, [tcx + s * (T.a + 22 * u), chin + 0.52 * HH], Hd], layer: "back", held, side: s, hopt: { side: s, len: Hd[1] - (crown - 0.2 * HH), ang: -s * 13 } };
    }
    if (held === "kandil" || held === "sparkler" || held === "lotus") {
      const S = sh(s), Hd: P2 = [tcx + s * (T.a + 16 * u), chin + 0.5 * HH];
      return { pts: [S, [tcx + s * (T.a + 24 * u), chin + 0.66 * HH], Hd], layer: "back", held, side: s, hopt: { side: s } };
    }
    if (held) {
      // anything else hangs at the side, held a little forward
      const S = sh(s), Hd: P2 = [tcx + s * (T.a + 12 * u), chin + 0.86 * HH];
      return { pts: [S, [tcx + s * (T.a + 18 * u), chin + 0.5 * HH], Hd], layer: "front", held, side: s, hopt: { side: s } };
    }
    if (squat) {
      // forearms resting on the knees
      const Hd: P2 = [300 + s * 0.4 * W, hipY - 0.12 * HH];
      return { pts: [sh(s), [tcx + s * (T.a + 20 * u), chin + 0.42 * HH], Hd], layer: "front", side: s };
    }
    if (heels) {
      // hands on the thighs
      return { pts: [sh(s), [tcx + s * (T.a + 8 * u), chin + 0.56 * HH], [tcx + s * 0.62 * T.a, hipY - 0.04 * HH]], layer: "front", side: s };
    }
    return { pts: hang(s, s < 0 ? -sw : sw), layer: "back", held, side: s, hopt: { side: s } };
  };
  const hipHand = (s: number): ArmL => ({ pts: [sh(s), [tcx + s * (T.a + 26 * u), chin + 0.45 * HH], [tcx + s * (T.a - 2 * u), torsoBot - 0.3 * HH]], layer: "front", side: s });
  // MOTION (Birbal): where a resting hand lies (on the knee when squatting or cross-legged, on the thigh when kneeling on
  // the heels, hanging otherwise), and the resting arm of a one-arm pose (a prop in it rides on the knee)
  const lowS = squat || seated;
  const restAt = (s: number): P2 => (squat ? [300 + s * 0.4 * W, hipY - 0.12 * HH] : heels ? [tcx + s * 0.62 * T.a, hipY - 0.04 * HH] : seated ? [300 + s * 0.48 * W, sole - 0.15 * HH] : [tcx + s * (T.a + 9 * u), chin + 0.94 * HH]);
  const restArm = (s: number, held: Held | null = null): ArmL => {
    if (lowS && held) { const q = restAt(s); return armTo(s, [q[0], q[1] - 4 * u], { held, hopt: held.startsWith("palmFan") ? { side: s, ang: -20 } : { side: s } }); }
    return seated && !heels ? armTo(s, restAt(s)) : hangArm(s, held);
  };
  // four-armed: the raised back pair holds the attributes
  if (o.arms4) for (const s of [-1, 1]) {
    const S: P2 = [tcx + s * 0.7 * T.a, chin + 0.16 * HH];
    const item = o.upper ? o.upper[s < 0 ? 0 : 1] : null;
    arms.push({ pts: [S, [tcx + s * (T.a + 36 * u), chin + 0.12 * HH], [tcx + s * (T.a + 44 * u), chin - 0.3 * HH]], layer: "back", held: item, side: s, hopt: { side: s } });
  }
  const one = (s: number, a: ArmL) => { arms.push(a); void s; };
  const other = -main;
  const godFront = (s: number): ArmL => {
    const item = o.lowerHands ? o.lowerHands[s < 0 ? 0 : 1] : null;
    if (item === "bless") return { pts: [sh(s), [tcx + s * (T.a + 16 * u), chin + 0.6 * HH], [tcx + s * (T.a + 10 * u), chin + 0.3 * HH]], layer: "front", held: "bless", side: s, hand: "palm", hopt: { side: s, ang: -90 } };
    if (item === "coins") return { pts: [sh(s), [tcx + s * (T.a + 14 * u), chin + 0.55 * HH], [tcx + s * (T.a + 26 * u), chin + 0.66 * HH]], layer: "front", held: "coins", side: s, hand: "palm", hopt: { side: s, ang: 60 * s + 90 } };
    if (item) return { pts: [sh(s), [tcx + s * (T.a + 12 * u), chin + 0.55 * HH], [tcx + s * (T.a + 16 * u), chin + 0.8 * HH]], layer: "front", held: item, side: s, hopt: { side: s } };
    return hangArm(s);
  };
  const kk = ((k % 1) + 1) % 1;
  // MOTION (rockets): exact head geometry for poses that touch the face (spyglass at the eye, cup at the lips, nails at
  // the teeth): a face point -> the upper-body frame the arms are laid out in (head warp, head roll, neck offset)
  const Ah = A + headTilt + (pose === "flute" ? 6 * main : pose === "facepalm" ? -5 * main : pose === "chin" ? 6 * main : pose === "titter" ? -5 * main : 0);
  const ndH = clamp((opts.nod ?? 0) + att.nod, -1.2, 1.2);
  const hWarp: Warp | null = tn || ndH ? { cx: 300, cy: hc, rx: H.a * 1.04, ry: H.b * 1.04, s: 0.3 * tn, t: 0.16 * ndH, k: 1 - 0.045 * Math.abs(ndH) } : null;
  const [cpx0, cpy0] = rotAbout([300, chin], rad(A), [300, hipY]);
  const headPt = (q: P2): P2 => {
    const w = hWarp ? warpPt(hWarp, q[0], q[1]) : q, r = rotAbout(w, rad(Ah), [300, chin]);
    return rotAbout([r[0] + cpx0 - 300 + (opts.hdx ?? 0), r[1] + cpy0 - chin + (opts.hdy ?? 0)], -rad(A), [300, hipY]);
  };
  /** an unrotated card point (legs) -> the upper-body frame */
  const toBody = (q: P2): P2 => rotAbout(q, -rad(A), [300, hipY]);
  const legOf = (s: number) => legs.find((l) => Math.sign(l.foot[0] - 300) === s) ?? legs[0];
  /** a held prop's working point (its Anchors.tip: CAST's sword-rocket nozzle, slow-match ember, letter pencil point)
   *  relative to where the prop is drawn, from a dry run with a null pen */
  const tipRel = (kind: Held | null | undefined, ho: HeldOpt): P2 | undefined => {
    if (!kind) return undefined;
    const tp2 = held(new Pen(NULLG), kind, 0, 0, u, { ...ho, light: opts.light ?? DEF_LIGHT }).tip;
    return tp2 ? [tp2[0], tp2[1]] : undefined;
  };
  switch (pose) {
    // ---------------- MOTION poses (Birbal's Khichdi) ----------------
    case "feed": {
      // feed ONE twig to a low fire on the main side with two fingers (hold "twig": the built-in twig; set hold null
      // when it is placed): k 0 = the hand at rest .. 1 = reached out low, the body leaning after it. Put the fingertips
      // on the real fire with Act.reach
      const e = sm(clamp(k, 0, 1)), R0: P2 = lowS ? restAt(main) : [tcx + main * 0.5 * T.a, chin + 0.56 * HH];
      const L1: P2 = lowS ? [300 + main * (0.46 * W + 34 * u), sole - 0.22 * HH] : [tcx + main * (T.a + 30 * u), torsoBot + 0.32 * HH];
      arms.push(armTo(main, [lr(R0[0], L1[0], e), lr(R0[1], L1[1], e) - 8 * u * Math.sin(Math.PI * e)], { hand: "pinch", held: hold, hopt: { side: main, k } }));
      arms.push(restArm(other, hold2));
      break;
    }
    case "fan": {
      // fan a low fire on the main side with the palm-leaf fan (hold): k = strokes (a quick flap down, a slower lift
      // back; rate ~2 / s; three strokes = k 0 -> 3), amp = how hard. The forearm stays by the knee, the wrist works
      const st = fanStroke(kk) * amp;
      const P0: P2 = squat ? [300 + main * (0.46 * W + 3 * u), hipY - 0.2 * HH] : lowS ? [300 + main * (0.52 * W + 3 * u), sole - 0.42 * HH] : [tcx + main * (T.a + 15 * u), chin + 0.7 * HH];
      arms.push(armTo(main, [P0[0] + main * 2.5 * u * st, P0[1] + 5 * u * st], { held: hold, hopt: { side: main, ang: (squat || !lowS ? 37 : 22) + 24 * st } }));
      arms.push(restArm(other, hold2));
      break;
    }
    case "chin": {
      // chin on the fist (the main hand; the head tips onto it), the elbow on its knee when squatting or cross-legged.
      // The other hand rests and DRUMS its fingers: k = the drumming cycle (rate ~3 / s; 0 = still). Standing: the
      // other forearm lies across the belly under the elbow
      const a1 = armTo(main, headPt([300 + 7 * u * facing + main * 12 * u, hc + H.b + 4 * u]), { layer: "over", hand: "fist" });
      const tap: Partial<ArmL> = hold2 ? {} : { hand: "tap", hopt: { side: other, k } };
      if (lowS && !hold2) { const q = restAt(other); arms.push({ ...armTo(other, [q[0] + other * 3 * u, q[1] - 2 * u - 1.6 * u * Math.abs(Math.sin(kk * two * 2))]), ...tap }); }
      else if (lowS) arms.push(restArm(other, hold2));
      else arms.push(armTo(other, [a1.pts[1][0] - main * 3 * u, a1.pts[1][1] + 5 * u], hold2 ? { held: hold2, hopt: { side: other } } : tap));
      arms.push(a1);
      break;
    }
    case "finger": {
      // one calm raised finger beside the face (the main hand; `hold` stays in that hand: a glass of chai); k = a small
      // wag cycle (0 = still). The other hand rests (hold2: the fan on the knee)
      arms.push(armTo(main, [tcx + main * (T.a + 27 * u), chin - 0.02 * HH], { layer: "over", hand: "index", fa: -90 + main * (4 + 9 * Math.sin(kk * two)), held: hold, hopt: { side: main } }));
      arms.push(restArm(other, hold2));
      break;
    }
    case "aim": {
      // point anywhere: the main arm's finger (or the prop in it: the palm-leaf fan) points along k TURNS on screen:
      // 0 = screen right, -0.25 = straight up, +-0.5 = screen left, 0.25 = down. A key that changes only k sweeps it
      // (dur = how slowly); kit.aimK() gives the k that points at a world point. The arm passes BEHIND the head, so
      // nothing ever crosses the face. The head does not follow (Birbal never looks up): key turn / nod / lookAt
      const a = k * two - rad(A), d: P2 = [Math.cos(a), Math.sin(a)], acr = Math.max(0, -d[0] * main), up = Math.max(0, -d[1]);
      const C: P2 = [tcx + main * ((0.55 - 0.6 * acr) * T.a + 0.95 * T.a * up * (1 - acr)), chin + 0.2 * HH], Rr = (l1 + l2) * (0.93 - 0.28 * acr);
      arms.push(armTo(main, [C[0] + d[0] * Rr, C[1] + d[1] * Rr], { hand: hold ? "dot" : "index", fa: (a * 180) / Math.PI, held: hold, hopt: { side: main, ang: angTo(main, d[0], d[1]) } }));
      arms.push(restArm(other, hold2));
      break;
    }
    case "sweep": {
      // a wide sweep of the open hand across a crowd: k 0 = the hand across the chest at the far shoulder .. 1 = flung
      // out to the main side, the palm open; the head and the body turn with it
      const e = sm(clamp(k, 0, 1)), A0: P2 = [tcx - main * 0.6 * T.a, chin + 0.3 * HH], A1: P2 = [tcx + main * (T.a + 56 * u), chin + 0.14 * HH];
      arms.push(armTo(main, [lr(A0[0], A1[0], e), lr(A0[1], A1[1], e) + 9 * u * Math.sin(Math.PI * e)], { hand: "palm", hopt: { side: main, ang: main > 0 ? lr(-150, -22, e) : lr(-30, -158, e) } }));
      arms.push(restArm(other, hold2));
      break;
    }
    case "tuck": {
      // the cold hand tucked under the other arm (the main hand goes under the far armpit, that arm clamps down on it),
      // the shoulders up; k = a tremble cycle
      const tr = Math.sin(kk * two * 3) * 1.3 * u;
      arms.push(armTo(main, [tcx - main * 0.66 * T.a, chin + 0.36 * HH + tr], { hand: "none" }));
      arms.push({ pts: [sh(other), [tcx + other * (T.a + 3 * u), chin + 0.52 * HH - tr], [tcx + other * 0.34 * T.a, chin + 0.6 * HH]], layer: "front", side: other, held: hold2, hopt: { side: other } });
      break;
    }
    case "dip": {
      // dip ONE finger into water low on the main side: k 0 = upright, the hand at the chest .. 1 = stooped (crouch,
      // bend, bowed head), the arm straight down, the finger out; the other hand on its knee. (The yelp: expr
      // "hot_ouch" + the "jolt" beat, then pose "tuck")
      const e = sm(clamp(k, 0, 1)), H0: P2 = [tcx + main * (T.a + 6 * u), chin + 0.5 * HH], H1: P2 = [tcx + main * (T.a + 30 * u), torsoBot + 0.56 * HH];
      const lg = legOf(other), knee = toBody(lp(lg.hip, lg.knee, 0.82));
      arms.push(armTo(main, lp(H0, H1, e), { hand: "index", fa: 90 - att.lean }));
      arms.push(armTo(other, lp([tcx + other * (T.a + 4 * u), torsoBot - 0.02 * HH], [knee[0], knee[1] - 4 * u], e)));
      break;
    }
    case "give": {
      // tip a small heavy casket (hold; "casket@1" = its lid open) into someone's arms on the main side with both
      // hands: k 0 = held at the chest .. 1 = held out to that side and tipped toward them (then: hold null here, pose
      // "heavy" with the casket there)
      const e = sm(clamp(k, 0, 1)), at: P2 = [tcx + 1 * u + main * (T.a + 26 * u) * e, chin + (0.47 + 0.06 * e) * HH], tip = main * 30 * e;
      const hd = (s: number): P2 => rotAbout([at[0] + s * 13 * u, at[1] + 4 * u], rad(tip), at);
      arms.push(armTo(-1, hd(-1), { held: hold, heldAt: at, hrot: tip, hopt: { side: main, k: 0 } }));
      arms.push(armTo(1, hd(1)));
      break;
    }
    case "heavy": {
      // take something small and HEAVY (hold: the casket) in both arms and sag under it: k 0 = held at the chest .. 1 =
      // sunk to the belly, the knees bent, the shoulders dragged down
      const e = sm(clamp(k, 0, 1)), at: P2 = [tcx, chin + (0.46 + 0.24 * e) * HH];
      arms.push({ pts: [sh(-main), [tcx - main * (T.a + 11 * u), at[1] + 0.12 * HH], [tcx + main * 0.42 * T.a, at[1] + 0.14 * HH]], layer: "front", side: -main, hand: "none" });
      arms.push({ pts: [sh(main), [tcx + main * (T.a + 11 * u), at[1] + 0.1 * HH], [tcx - main * 0.4 * T.a, at[1] + 0.09 * HH]], layer: "front", side: main, hand: "none", held: hold, heldAt: at, hopt: { side: main, k: 0 } });
      break;
    }
    case "wade": {
      // wading into cold water: both arms lifted clear, the elbows out, the fists by the shoulders, the shoulders
      // hunched; k = the step cycle (give mode "stroll" the same phase: the arms rock against the steps)
      const sw2 = Math.sin(kk * two);
      for (const s of [-1, 1]) arms.push({ pts: [sh(s), [tcx + s * (T.a + 25 * u), chin + 0.48 * HH - s * 3 * u * sw2], [tcx + s * (T.a + 7 * u), chin + 0.17 * HH + s * 6 * u * sw2]], layer: "front", side: s, held: s === main ? hold : hold2, hopt: { side: s } });
      break;
    }
    case "hug": {
      // hugging himself against the cold: the arms crossed tight, each hand gripping the other upper arm, the shoulders
      // up; k = a tremble cycle (Act.shiver shakes the rest)
      const tr = Math.sin(kk * two * 2) * 1.6 * u;
      for (const s of [-1, 1]) arms.push({ pts: [sh(s), [tcx + s * (T.a + 5 * u), chin + 0.56 * HH], [tcx - s * 0.84 * T.a, chin + (s < 0 ? 0.3 : 0.37) * HH + s * tr]], layer: "front", side: s });
      break;
    }
    case "catch": {
      // one cupped palm raised to catch something small (a falling spark): the main hand, palm up, beside the shoulder;
      // move it under the thing with Act.reach. k = a small bob. The other hand rests
      arms.push(armTo(main, [tcx + main * (T.a + 30 * u), chin + 0.2 * HH - 4 * u * Math.sin(kk * two)], { hand: "cup1" }, 0));
      arms.push(restArm(other, hold2));
      break;
    }
    case "out": {
      // one hand held out toward something on the main side, the palm up (asking; aim it with Act.reach)
      arms.push(armTo(main, [tcx + main * (T.a + 46 * u), chin + 0.52 * HH], { hand: "palm", hopt: { side: main, ang: main > 0 ? -12 : -168 } }, 0));
      arms.push(restArm(other, hold2));
      break;
    }
    case "salute": {
      // the court salute: the flat palm of the main hand to the forehead, the head bent (side -1 = his right hand)
      arms.push(armTo(main, headPt([300 + 7 * u * facing + main * 0.56 * H.a, hc - 0.2 * H.b]), { layer: "over", hand: "palm", hopt: { side: -main, ang: main > 0 ? -150 : -30 } }));
      arms.push(restArm(other, hold2));
      break;
    }
    case "stir": {
      // the stirring mime: both fists stacked on an invisible ladle, round and round a big pot in front. k = turns
      // (brisk: rate ~1.5 / s; tired ~0.8; one weak turn: k 0 -> 1 over 2 s), amp = the size of the circle (1, 0.75,
      // 0.5). The shoulders and the head go round with it
      const th = kk * two, c: P2 = [tcx + 0.2 * W * amp * Math.cos(th), chin + 0.56 * HH + 0.07 * HH * amp * Math.sin(th)];
      arms.push(armTo(other, [c[0] - main * 1.5 * u, c[1] + 8 * u], { hand: "fist" }));
      arms.push(armTo(main, [c[0] + main * 1.5 * u, c[1] - 8 * u], { hand: "fist" }));
      break;
    }
    case "waist": {
      // hands crossed at the waist (how a courtier stands: the idle stance of the court)
      for (const s of [-1, 1]) arms.push({ pts: [sh(s), [tcx + s * (T.a + 1 * u), chin + 0.56 * HH], [tcx - s * 2.5 * u, torsoBot - (s < 0 ? 0.2 : 0.16) * HH]], layer: "front", side: s });
      break;
    }
    case "titter": {
      // giggling behind a raised hand: the main hand over the mouth, the shoulders up, the head ducked to it (with
      // expr "laugh" / "grin" the eyes show above the hand and the laughing body shakes it); k = a small shake
      const Mo = headPt([300 + 7 * u * facing + main * 3 * u, hc + 0.4 * H.b]);
      arms.push(armTo(main, [Mo[0], Mo[1] + 1.5 * u * Math.sin(kk * two)], { layer: "over", hand: "cover" }));
      arms.push(restArm(other, hold2));
      break;
    }
    case "toast": {
      // both palms held out to a fire in front (standing, or squatting behind it): k = a slow warming cycle (the
      // hands turn and rub: rate ~0.6 / s)
      const w2 = Math.sin(kk * two);
      for (const s of [-1, 1]) arms.push({ pts: [sh(s), [tcx + s * (T.a + 9 * u), chin + 0.62 * HH], [tcx + s * (0.8 * T.a + 2 * u * w2), chin + 0.44 * HH - s * 2.5 * u * w2]], layer: "front", side: s, hand: "palm", hopt: { side: s, ang: -90 + s * (14 + 7 * w2) } });
      break;
    }
    case "toast_side": {
      // both palms held out to a fire on the main side (standing or squatting beside it), leaning to it; k as "toast"
      const w2 = Math.sin(kk * two), ang = main > 0 ? -48 : -132;
      arms.push(armTo(other, [tcx + main * (T.a + 14 * u), chin + 0.44 * HH + 2.5 * u * w2], { hand: "palm", hopt: { side: other, ang: ang - main * 8 } }, 0));
      arms.push(armTo(main, [tcx + main * (T.a + 42 * u), chin + 0.58 * HH - 2.5 * u * w2], { hand: "palm", hopt: { side: main, ang } }, 0));
      break;
    }
    case "armsup": {
      // BOTH arms thrown up at the sky (k 1) and sinking (k -> 0: a key that changes only k, dur = how slowly; at 0 they
      // hang as in "stand"). The throw itself: key pose "armsup" with k 1 (the pose blend snaps them up with overshoot)
      const e = sm(clamp(k, 0, 1));
      for (const s of [-1, 1]) {
        const dn = hang(s, 0), up: [P2, P2, P2] = [sh(s), [tcx + s * (T.a + 32 * u), shY - 0.2 * HH], [tcx + s * (T.a + 42 * u), shY - 0.76 * HH]];
        arms.push({ pts: [lp(dn[0], up[0], e), lp(dn[1], up[1], e), lp(dn[2], up[2], e)], layer: "back", side: s, held: s === main ? hold : hold2, hopt: { side: s } });
      }
      break;
    }
    case "tap": for (const s of [-1, 1]) arms.push(hipHand(s)); break;   // hands on hips and a tapping foot (k = the tap cycle, ~2.2 / s; side = which foot)
    // ---------------- MOTION poses (rockets) ----------------
    case "lash": {
      // lash a tube onto a sword (hold: CAST swordRocket, o.ang 186 = the blade across the chest, o.k = lashing progress =
      // k / 6): the main hand holds the CASE (the prop is drawn so its nozzle anchor sits in the hand; a prop without one
      // is held at its grip), the other hand winds the cord round it just beyond, over the top, down the front, up behind
      // (k 0..0.74, behind the prop on the way up), YANKS it tight (0.74..0.86) and comes back. The blade needs Put.pad ~160
      const M0: P2 = [tcx + main * 0.5 * T.a, chin + 0.44 * HH], ang = 186, d: P2 = [Math.cos(rad(ang)) * main, Math.sin(rad(ang))];
      const ho: HeldOpt = { side: main, k: clamp(k / 6, 0, 1), ang }, nz = tipRel(hold, ho), wr = (nz ? 14 : 30) * u;
      const C: P2 = [M0[0] + d[0] * wr, M0[1] + d[1] * wr];
      const yank = kk < 0.74 ? 0 : kk < 0.8 ? sm((kk - 0.74) / 0.06) : kk < 0.86 ? 1 : 1 - sm((kk - 0.86) / 0.14);
      const th = kk < 0.74 ? (kk / 0.74) * two : 0, top: P2 = [C[0], C[1] - 17 * u];
      const Wd: P2 = kk < 0.74 ? [C[0] - main * 8 * u * Math.sin(th), C[1] - 17 * u * Math.cos(th)] : lp(top, [C[0] - main * 22 * u, C[1] + 9 * u], yank);
      const M: P2 = [M0[0] + main * 7 * u * yank, M0[1] - 3 * u * yank];
      const wind = armTo(other, Wd, { cord: [C[0] - main * 2 * u, C[1]], hopt: { side: other, k } });
      const hold1 = armTo(main, M, { held: hold, heldAt: nz ? [M[0] - nz[0], M[1] - nz[1]] : undefined, hopt: ho });
      // the winding hand passes behind the tube on the way up (drawn first)
      if (th > Math.PI) arms.push(wind, hold1); else arms.push(hold1, wind);
      break;
    }
    case "light": {
      // stoop and touch the slow-match (hold: CAST slowMatch, its tip = the ember) to the fuse: k 0 = upright, the match
      // raised at the shoulder .. 1 = stooped (crouch, bend, bowed head) with the ember ON the fuse = the nozzle (tip) of the
      // rocket held low in the other hand (hold2: CAST rocketFire, its case pointing out to that side, o.ang -14); with no
      // hold2 the rocket lies on the ground: the ember goes low out to the main side, the other hand on its knee
      const e = sm(clamp(k, 0, 1)), M0: P2 = [tcx + main * (T.a + 8 * u), chin + 0.42 * HH];
      if (hold2) {
        const O: P2 = lp([tcx + other * 0.3 * T.a, torsoBot + 0.02 * HH], [tcx + other * 0.36 * T.a, torsoBot + 0.16 * HH], e);
        const ro: HeldOpt = { side: other, k, ang: -14 }, nz = tipRel(hold2, ro);
        const F: P2 = nz ? [O[0] + nz[0], O[1] + nz[1]] : [O[0] + main * 8 * u, O[1] + 2.6 * u];
        const mo: HeldOpt = { side: main, k, ang: lr(-62, 125, e) }, em = tipRel(hold, { ...mo, ang: 125 });
        const M1: P2 = em ? [F[0] - em[0], F[1] - em[1]] : [F[0] + main * 13 * u, F[1] - 22 * u];
        arms.push(armTo(main, lp(M0, M1, e), { held: hold, hopt: mo }));
        arms.push(armTo(other, O, { held: hold2, hopt: ro }));
      } else {
        // the rocket lies on the ground: the tip goes low out to the main side, the other hand on its knee
        const M1: P2 = [tcx + main * (T.a + 24 * u), torsoBot + 0.3 * HH], lg = legOf(other), knee = toBody(lp(lg.hip, lg.knee, 0.82));
        arms.push(armTo(main, lp(M0, M1, e), { held: hold, hopt: { side: main, k, ang: lr(-62, 66, e) } }));
        arms.push(armTo(other, lp([tcx + other * (T.a + 4 * u), torsoBot - 0.02 * HH], [knee[0], knee[1] - 4 * u], e)));
      }
      break;
    }
    case "fire": {
      // fire a rocket by hand: stooped low, the rocket (hold: CAST rocketFire) gripped at its case in the main hand, the
      // other hand on the bamboo behind; o.ang = the case's aim, low and out to the main side (a skimming shot). k 0 = aim
      // .. ~0.15 = release (switch hold off there) .. 0.4+ = follow-through (hands up and apart, body rises)
      const r = sm(clamp(k / 0.4, 0, 1));
      const M0: P2 = [tcx + main * (T.a + 22 * u), torsoBot + 0.12 * HH], O0: P2 = [tcx - main * 0.18 * W, torsoBot - 0.04 * HH];
      const M1: P2 = [tcx + main * (T.a + 30 * u), chin + 0.22 * HH], O1: P2 = [tcx - main * 0.12 * W, chin + 0.36 * HH];
      arms.push(armTo(other, lp(O0, O1, r)));
      arms.push(armTo(main, lp(M0, M1, r), { held: hold, hopt: { side: main, k, ang: angTo(main, M0[0] - O0[0], M0[1] - O0[1]) } }));
      break;
    }
    case "shoulder": {
      // a staff on the shoulder (marching): the main hand grips it in front of the chest, the staff rests on the shoulder;
      // o.ang points from the grip up over the shoulder to the PENNANT (CAST rocketStaff; its iron head down in front). The
      // other arm swings with the march (or holds hold2)
      const S = sh(main), Hd: P2 = [tcx + main * 0.46 * T.a, chin + 0.42 * HH];
      arms.push(armTo(main, Hd, { held: hold, hopt: { side: main, k, ang: angTo(main, S[0] - Hd[0], S[1] - Hd[1]) } }));
      arms.push(hangArm(other, hold2));
      break;
    }
    case "spyglass": {
      // raise a spyglass (hold) to the eye on the main side: k 0 = at the chest .. 1 = at the eye, pointing out past the cheek
      // (o.ang -8; the grip 14u out from the eye: draw the eyepiece ~12u behind the grip); the other hand on the hip (or
      // holds hold2). The arm draws over the face
      const e = sm(clamp(k, 0, 1)), E = headPt([300 + 7 * u * facing + main * 13 * u, hc]), a1 = rad(-8);
      const H1: P2 = [E[0] + Math.cos(a1) * main * 14 * u, E[1] + Math.sin(a1) * 14 * u + 2.5 * u], H0: P2 = [tcx + main * 0.38 * T.a, chin + 0.5 * HH];
      const Hd: P2 = [lr(H0[0], H1[0], e) + main * 14 * u * Math.sin(Math.PI * e), lr(H0[1], H1[1], e)];
      arms.push(armTo(main, Hd, { layer: "over", held: hold, hopt: { side: main, k, ang: lr(62, -8, e) } }));
      arms.push(hold2 ? hangArm(other, hold2) : hipHand(other));
      break;
    }
    case "kneeslap": {
      // a knee-slapping laugh, k = cycle (about 1.3 / s): the main hand rises (k 0..0.45), hangs, SLAPS the thigh above the
      // knee (0.58..0.65, ~2 f), rebounds and rests; the other hand holds the belly; knees bent, the body dips on the slap
      const s = slapAt(kk), lg = legOf(main), K = toBody(lp(lg.hip, lg.knee, 0.86)), K2: P2 = [K[0], K[1] - 7 * u];
      const Top: P2 = [tcx + main * (T.a + 18 * u), chin + 0.26 * HH];
      arms.push(armTo(main, lp(K2, Top, s.h), { hand: s.h < 0.2 ? "palm" : "dot", hopt: { side: main, ang: 90 + main * 25 } }));
      arms.push(armTo(other, [tcx - main * 0.18 * T.a, torsoBot - 0.16 * HH], { held: hold2, hopt: { side: other, k } }));
      break;
    }
    case "sip": {
      // sip tea: the cup (hold, main hand) from its saucer (hold2, other hand, at the chest) up to the lips; k 0 = on the
      // saucer .. 1 = at the lips (o.k = the tilt 0..1, the chin lifts a little); the cup arm draws over the face
      const e = sm(clamp(k, 0, 1)), Sau: P2 = [tcx - main * 0.07 * W, chin + 0.6 * HH], Mo = headPt([300 + 8 * u * facing, hc + 20 * u]);
      const C0: P2 = [Sau[0] + main * 2 * u, Sau[1] - 6 * u], C1: P2 = [Mo[0] + main * 4 * u, Mo[1] + 4 * u];
      const C: P2 = [lr(C0[0], C1[0], e) + main * 16 * u * Math.sin(Math.PI * e), lr(C0[1], C1[1], e)];
      arms.push(armTo(other, [Sau[0] - main * 7 * u, Sau[1] + 3 * u], { held: hold2, heldAt: Sau, hopt: { side: other, k: e } }));
      arms.push(armTo(main, [C[0] + main * 10 * u, C[1] + 3 * u], { layer: "over", held: hold, heldAt: C, hopt: { side: main, k: e, ang: 32 * e } }));
      break;
    }
    case "flag": {
      // wave a flag / a handkerchief tied to a sword (hold) high on the main side, k = wave cycle: the hand sways, the blade
      // swings +-24 deg behind it (o.ang -90 = straight up; o.k = the cycle for the cloth). Works seated (palanquin)
      const sw2 = Math.sin(kk * two), Hd: P2 = [tcx + main * (T.a + 30 * u + 12 * u * sw2), crown - 0.02 * HH + 5 * u * Math.cos(kk * two * 2)];
      arms.push(armTo(main, Hd, { layer: "back", held: hold, hopt: { side: main, k: kk, ang: -90 + 24 * Math.sin(kk * two - 0.9) } }));
      arms.push(hangArm(other, hold2));
      break;
    }
    case "heart": {
      // hand on heart: `side` = the screen side of the heart (default +1: the left breast of a character facing us); the
      // far arm crosses to it, a flat palm; the heart-side arm hangs (or holds hold2: a hat)
      arms.push(armTo(-main, [tcx + main * 0.36 * T.a, chin + 0.3 * HH], { hand: "palm", hopt: { side: -main, ang: -90 + main * 38 } }));
      arms.push(hangArm(main, hold2));
      break;
    }
    case "grip": {
      // both hands grip a rail in front at the belly (move one onto the real rail with Act.reach); k = a tremble cycle
      // (the storm) with the shoulders up a little
      const tr = Math.sin(kk * two * 3) * 1.4 * u;
      for (const s of [-1, 1]) arms.push(armTo(s, [tcx + s * 0.64 * T.a, chin + 0.8 * HH + (s === main ? tr : -tr)], { held: s === main ? hold : hold2, hopt: { side: s, k } }));
      break;
    }
    case "scribble": {
      // scribble on a letter (hold2, held flat in front by the other hand; without hold2 that hand grips the rail): the
      // pencil (hold, main hand) writes one line per cycle of k, left to right in quick zigzags, then returns; floor(k)
      // picks the line (3 lines). Look down with lookY
      if (!hold && hold2) {
        // a letter that draws its own pencil (CAST letterPencil, o.k = 4 lines per cycle, so k / 4: one line per cycle of
        // k): the other hand holds the sheet's top edge at the chest, the writing hand follows its pencil
        const top: P2 = [tcx - main * 0.04 * W, chin + 0.4 * HH], lo: HeldOpt = { side: other, k: k / 4 }, pt = tipRel(hold2, lo);
        const tp3: P2 = pt ? [top[0] + pt[0], top[1] + pt[1]] : [top[0], top[1] + 20 * u];
        arms.push(armTo(other, top, { held: hold2, hopt: lo }));
        arms.push(armTo(main, [tp3[0] + 15 * u, tp3[1] + 18 * u], { layer: "over" }));
        break;
      }
      const Lp: P2 = [tcx - main * 0.05 * W, chin + 0.66 * HH], line = ((Math.floor(k) % 3) + 3) % 3;
      const sw3 = kk < 0.82 ? kk / 0.82 : 1 - sm((kk - 0.82) / 0.18);
      const tip: P2 = [Lp[0] - 11 * u + 22 * u * sw3, Lp[1] - 7 * u + line * 4.5 * u + 1.4 * u * Math.sin(kk * two * 9)];
      if (hold2) arms.push(armTo(other, [Lp[0] - main * 15 * u, Lp[1] + 6 * u], { held: hold2, heldAt: Lp, hopt: { side: other, k } }));
      else arms.push(armTo(other, [tcx + other * 0.64 * T.a, chin + 0.8 * HH]));
      arms.push(armTo(main, [tip[0] - main * 9 * u, tip[1] - 8 * u], { layer: "over", held: hold, hopt: { side: main, k, ang: 50 } }));
      break;
    }
    case "wave": {
      const S = sh(main), sway2 = Math.sin(k * two) * 8 * u;
      one(main, { pts: [S, [tcx + main * (T.a + 20 * u), S[1] - 0.06 * HH], [tcx + main * (T.a + 28 * u) + main * sway2, S[1] - 0.62 * HH]], layer: "back", side: main, held: hold });
      arms.push(o.arms4 && o.lowerHands ? godFront(other) : hangArm(other, hold2));
      break;
    }
    case "namaste": for (const s of [-1, 1]) arms.push({ pts: [sh(s), [tcx + s * (T.a + 6 * u), chin + 0.56 * HH], [tcx + s * 2.5 * u, chin + 0.36 * HH]], layer: "front", side: s, hand: s < 0 ? "join" : "none" }); break;
    case "point": {
      const S = sh(main);
      // CAST-2: hold "stickPoint" = the father's stick levelled out past the finger (it needs the side)
      one(main, { pts: [S, [tcx + main * (T.a + 30 * u), S[1] + 0.08 * HH], [tcx + main * (T.a + 62 * u), S[1] + 0.0 * HH]], layer: "back", side: main, held: hold,
        ...(hold === "stickPoint" ? { hopt: { side: main } } : {}) });
      arms.push(hangArm(other, hold2));
      break;
    }
    case "shrug": for (const s of [-1, 1]) arms.push({ pts: [sh(s), [tcx + s * (T.a + 12 * u), chin + 0.6 * HH], [tcx + s * (T.a + 40 * u), chin + 0.42 * HH - 2 * u * Math.sin(k * two)]], layer: "back", side: s, hand: "palm", hopt: { side: s, ang: s > 0 ? -18 : 198 } }); break;
    case "cheer": for (const s of [-1, 1]) arms.push({ pts: [sh(s), [tcx + s * (T.a + 24 * u), shY - 0.25 * HH], [tcx + s * (T.a + 32 * u), shY - 0.78 * HH - 6 * u * Math.abs(Math.sin(k * Math.PI))]], layer: "back", side: s, held: s === main ? hold : hold2 }); break;
    case "hold": case "lift": case "offer": {
      const y = pose === "lift" ? chin + 0.1 * HH : pose === "offer" ? chin + 0.78 * HH : chin + 0.47 * HH;
      const ey2 = pose === "lift" ? chin + 0.42 * HH : pose === "offer" ? chin + 0.7 * HH : chin + 0.62 * HH;
      const lay = pose === "lift" ? "over" : "front";
      arms.push({ pts: [sh(-1), [tcx - (T.a + 8 * u), ey2], [tcx - 9 * u, y]], layer: lay, side: -1, held: hold, heldAt: [tcx + 1 * u, y - 1 * u], hopt: { side: main, k } });
      arms.push({ pts: [sh(1), [tcx + (T.a + 8 * u), ey2], [tcx + 9 * u, y]], layer: lay, side: 1, held: null });
      break;
    }
    case "aarti": {
      const C: P2 = [tcx + main * 0.16 * W, chin + 0.44 * HH], r = 0.11 * HH, a = k * two;
      const Hd: P2 = [C[0] + Math.cos(a) * r * 1.2, C[1] + Math.sin(a) * r * 0.55];
      arms.push({ pts: [sh(main), [tcx + main * (T.a + 18 * u), chin + 0.66 * HH], Hd], layer: "front", side: main, held: hold ?? "thali", hopt: { side: main, k } });
      if (hold2) arms.push({ pts: [sh(other), [tcx + other * (T.a + 16 * u), chin + 0.6 * HH], [tcx + other * (T.a + 18 * u), chin + 0.36 * HH]], layer: "back", side: other, held: hold2, hopt: { side: other } });
      else arms.push(hangArm(other));
      break;
    }
    case "drum": {
      // alternating sticks: each hand lifts, hangs a beat, and drops fast onto the drum head
      const hitOf = (x: number) => { const v = ((x % 1) + 1) % 1; return v < 0.12 ? -1 + v / 0.12 * 0.3 : v < 0.5 ? -0.7 + 1.7 * sm((v - 0.12) / 0.38) : v < 0.86 ? 1 : 1 - 2 * ((v - 0.86) / 0.14) ** 2; };
      const hA = hitOf(k), hB = hitOf(k + 0.5);
      const y = chin + 0.42 * HH - hA * 0.12 * HH;
      arms.push({ pts: [sh(main), [tcx + main * (T.a + 22 * u), chin + 0.42 * HH], [tcx + main * (T.a + 12 * u), y]], layer: "front", side: main, held: "stick", hopt: { side: -main, ang: 160 + 25 * hA } });
      arms.push({ pts: [sh(other), [tcx + other * (T.a + 6 * u), chin + 0.6 * HH], [tcx + other * 0.05 * W, chin + 0.56 * HH - hB * 0.05 * HH]], layer: "front", side: other, held: "stick", hopt: { side: main, ang: -150 - 20 * hB } });
      break;
    }
    case "pour": {
      const C: P2 = [tcx + main * 0.42 * W, chin + 0.5 * HH];
      arms.push({ pts: [sh(main), [tcx + main * (T.a + 14 * u), chin + 0.62 * HH], [C[0] + main * 4 * u, C[1] - 2 * u]], layer: "front", side: main, held: hold ?? "jhari", heldAt: C, hopt: { side: main, k } });
      arms.push({ pts: [sh(other), [tcx + other * 0.4 * T.a, chin + 0.72 * HH], [C[0] - main * 14 * u, C[1] + 4 * u]], layer: "front", side: other, held: null });
      break;
    }
    case "cup": for (const s of [-1, 1]) arms.push({ pts: [sh(s), [tcx + s * (T.a + 6 * u), chin + 0.62 * HH], [tcx + s * 3 * u, chin + 0.56 * HH]], layer: "front", side: s, hand: s < 0 ? "cup" : "none" }); break;
    case "facepalm": {
      arms.push({ pts: [sh(main), [tcx + main * (T.a + 22 * u), chin + 0.2 * HH], [300 + main * 4 * u, hc - 2 * u]], layer: "over", side: main, hand: "face" });
      arms.push({ pts: [sh(other), [tcx + other * (T.a + 24 * u), chin + 0.45 * HH], [tcx + other * (T.a - 2 * u), torsoBot - 0.3 * HH]], layer: "front", side: other });
      break;
    }
    case "hips": for (const s of [-1, 1]) arms.push(hipHand(s)); break;
    case "tassel": {
      const S = sh(main);
      arms.push({ pts: [S, [tcx + main * (T.a + 22 * u), chin + 0.12 * HH], [tcx + main * (T.a + 6 * u), chin - 0.32 * HH]], layer: "back", side: main, held: "tassel", hopt: { side: main, k, cord: opts.cord ?? -90 } });
      arms.push(hangArm(other, hold2));
      break;
    }
    case "raise": {
      const S = sh(main);
      // nothing held = an empty raised hand (the Diwali chakra only when asked for)
      arms.push({ pts: [S, [tcx + main * (T.a + 22 * u), S[1] - 0.36 * HH], [tcx + main * (T.a + 18 * u), crown + 0.02 * HH]], layer: "back", side: main, held: hold, hopt: { side: main, k } });
      arms.push(o.arms4 && o.lowerHands ? godFront(other) : hangArm(other, hold2));
      break;
    }
    case "flute": {
      const my = hc + 0.36 * H.b, fx0 = 300 + main * 12 * u;
      arms.push({ pts: [sh(main), [tcx + main * (T.a + 30 * u), chin + 0.28 * HH], [fx0 + main * 40 * u, my + 6 * u]], layer: "over", side: main, held: hold ?? "flute", heldAt: [fx0, my + 4 * u], hopt: { side: main, ang: -6 } });
      arms.push({ pts: [sh(other), [tcx + other * 0.2 * T.a, chin + 0.5 * HH], [fx0 + main * 14 * u, my + 5 * u]], layer: "over", side: other, held: null });
      break;
    }
    case "bless": {
      arms.push({ pts: [sh(main), [tcx + main * (T.a + 16 * u), chin + 0.6 * HH], [tcx + main * (T.a + 10 * u), chin + 0.3 * HH]], layer: "front", side: main, held: "bless", hand: "palm", hopt: { side: main, ang: -90 } });
      arms.push(o.arms4 && o.lowerHands ? godFront(other) : hangArm(other, hold2));
      break;
    }
    case "kneel_bow": for (const s of [-1, 1]) arms.push({ pts: [sh(s), [tcx + s * (T.a + 6 * u), chin + 0.56 * HH], [tcx + s * 2.5 * u, chin + 0.38 * HH]], layer: "front", side: s, hand: s < 0 ? "join" : "none" }); break;
    case "meditate": for (const s of [-1, 1]) arms.push({ pts: [sh(s), [tcx + s * (T.a + 10 * u), chin + 0.66 * HH], [tcx + s * 4 * u, hipY - 0.03 * HH]], layer: "front", side: s, hand: s < 0 ? "cup" : "none" }); break;
    case "sit": {
      const bookAt: P2 = [tcx, hipY - 0.02 * HH];
      arms.push({ pts: [sh(-main), [tcx - main * (T.a + 8 * u), chin + 0.66 * HH], [tcx - main * 20 * u, bookAt[1] - 6 * u]], layer: "front", side: -main, held: hold === null && opts.hold !== undefined ? null : (hold ?? "bookOpen"), heldAt: bookAt, hopt: { side: main } });
      arms.push({ pts: [sh(main), [tcx + main * (T.a + 10 * u), chin + 0.6 * HH], [tcx + main * 14 * u, bookAt[1] - 12 * u]], layer: "front", side: main, held: hold2 ?? "pen", hopt: { side: main } });
      break;
    }
    case "stride": {
      arms.push({ pts: [sh(main), [tcx + main * (T.a + 26 * u), shY - 0.15 * HH], [tcx + main * (T.a + 40 * u), shY - 0.55 * HH]], layer: "back", side: main, held: o.arms4 ? (o.lowerHands?.[main < 0 ? 0 : 1] ?? null) : hold, hand: o.lowerHands?.[main < 0 ? 0 : 1] === "bless" ? "palm" : "dot", hopt: { side: main, ang: -90 } });
      arms.push({ pts: [sh(other), [tcx + other * (T.a + 28 * u), chin + 0.3 * HH], [tcx + other * (T.a + 50 * u), chin + 0.45 * HH]], layer: "back", side: other, held: o.arms4 ? (o.lowerHands?.[other < 0 ? 0 : 1] ?? null) : hold2, hopt: { side: other } });
      break;
    }
    // ---------------- MOTION poses (the Queen; qcast.ts header lists each with its k) ----------------
    case "fingerframe": {
      // a director's frame: k 0 = hands at the chest .. 1 = the frame up before the face. Each hand holds prop "fingerL"
      // (thumb and finger in an L); the main hand is the top corner, the other the bottom corner
      const e = sm(clamp(k, 0, 1));
      if (opts.rear) {
        // CAST-2 REAR (TEA-FIX): seen from BEHIND the frame is held up BESIDE the head on the main side (the camera looks
        // over his shoulder, past his ear, through it). k 0 = the hands in the lap .. 1 = up. The main arm reaches out to
        // the far bottom corner; the other arm crosses in front of him (hidden by his back and head) and its hand peeks
        // out by the ear at the near top corner. Both hands are big ink L's (hand "frameL"). Arms only: no face change.
        const m = main, near: P2 = [300 + m * 0.62 * W, hc - 0.5 * W], far: P2 = [300 + m * 1.47 * W, hc + 0.5 * W];
        for (const s of [-1, 1]) {
          const top = s !== m, Hd = top ? near : far, S = sh(s), R0: P2 = [tcx + s * 0.18 * W, chin + 0.78 * HH];
          const Hk = lp(R0, Hd, e), d = Math.hypot(Hk[0] - S[0], Hk[1] - S[1]), L2 = Math.max(l1 + l2, d * 1.06) / 2;
          arms.push({ pts: [S, ik2(S, Hk, L2, L2, top ? -s : s), Hk], layer: "front", side: s, hand: "frameL", hopt: { k: e },
            fa: top ? (m > 0 ? 0 : 180) : m > 0 ? 180 : 0, ta: top ? 90 : 270 });
        }
        break;
      }
      for (const s of [-1, 1]) {
        const top = s === main, F = headPt([300 + 7 * u * facing + s * 24 * u, hc + (top ? -0.3 : 0.42) * H.b]), C0: P2 = [tcx + s * 0.16 * W, chin + 0.5 * HH];
        arms.push(armTo(s, lp(C0, F, e), { layer: "over", held: "fingerL", hopt: { side: s, ang: top ? 0 : 180, k: e } }));
      }
      break;
    }
    case "crank": {
      // turning a camera crank on the main side: the fist circles the hub (radius 9u) once per k (about 2 turns / s)
      const hub: P2 = [tcx + main * (T.a + 36 * u), chin + 0.36 * HH], a = kk * two;
      arms.push(armTo(main, [hub[0] + main * 9 * u * Math.cos(a), hub[1] + 9 * u * Math.sin(a)], { layer: "front", hand: "fist", held: hold, hopt: { side: main, k: kk } }));
      arms.push(hangArm(other, hold2));
      break;
    }
    case "swipe": {
      // one razor stroke per k cycle (hold, default "razor"): x 0..0.55 the blade draws down and out along a cheek beside
      // him (a seated customer's face at about his shoulder height), then lifts back; hold2 (the lather bowl) at the chest
      const st = sm(clamp(kk / 0.55, 0, 1)), back = kk > 0.55 ? sm((kk - 0.55) / 0.45) : 0, t = st - back;
      const A: P2 = [tcx + main * (T.a + 30 * u), chin + 0.02 * HH], B: P2 = [tcx + main * (T.a + 44 * u), chin + 0.22 * HH], Hd = lp(A, B, t);
      arms.push(armTo(main, [Hd[0], Hd[1] - 5 * u * Math.sin(Math.PI * back)], { layer: "back", held: hold ?? "razor", hopt: { side: main, ang: 24 + 18 * t, k: t } }));
      arms.push(armTo(other, [tcx - main * 0.04 * W, chin + 0.56 * HH], { held: hold2, hopt: { side: other } }));
      break;
    }
    case "appeal": {
      // eyes up (pair it with Act look up), both hands out and low, palms up, lifting a little as k goes 0 -> 1
      const e = sm(clamp(k, 0, 1));
      for (const s of [-1, 1]) arms.push({ pts: [sh(s), [tcx + s * (T.a + 10 * u), chin + 0.62 * HH], [tcx + s * (T.a + 40 * u), chin + (0.62 - 0.12 * e) * HH]], layer: "back", side: s, hand: "palm", hopt: { side: s, ang: s > 0 ? -12 : 192 } });
      break;
    }
    case "cover": {
      // both hands clapped over the moustache, k 0 = hands low .. 1 = over the lip (the eyes stay clear above them)
      const e = sm(clamp(k, 0, 1));
      for (const s of [main, other]) {
        const F = headPt([300 + 7 * u * facing + s * 6 * u, hc + (s === main ? 0.3 : 0.38) * H.b]), C0: P2 = [tcx + s * (T.a + 6 * u), chin + 0.55 * HH];
        arms.push(armTo(s, lp(C0, F, e), { layer: "over", hand: e > 0.5 ? (s === main ? "cover" : "fist") : "dot" }));
      }
      break;
    }
    case "twirl": {
      // one hand twirls a moustache tip (the tip found from the moustache ladder size), k = the twirl cycle
      const sz = (o as { tx?: { b?: { stache?: string } } }).tx?.b?.stache ?? "";
      const tx0 = ({ small: 12, full: 20, handlebar: 33, huge: 31 } as Record<string, number>)[sz] ?? 15, ty0 = ({ handlebar: 1, huge: 7 } as Record<string, number>)[sz] ?? 14;
      const a = kk * two, Tp = headPt([300 + 7 * u * facing + main * (tx0 + 2 * Math.cos(a)) * u, hc + (ty0 + 2 * Math.sin(a)) * u]);
      arms.push(armTo(main, Tp, { layer: "over", hand: "pinch", fa: main > 0 ? -60 : -120 }));
      arms.push(hipHand(other));
      break;
    }
    case "cough": case "splutter": {
      // cough = a fist to the mouth, the shoulders jerking with each hack (k = the cycle: one hard hack, one small);
      // splutter = doubled over, the hand at the mouth, the other on the knee
      const j = qJerk(kk), Mo = headPt([300 + 7 * u * facing + main * 3 * u, hc + 0.46 * H.b]);
      arms.push(armTo(main, [Mo[0], Mo[1] + 2 * u * j], { layer: "over", hand: pose === "cough" ? "fist" : "cover" }));
      arms.push(pose === "cough" ? armTo(other, [tcx + main * 0.04 * W, chin + 0.42 * HH], { hand: "palm", hopt: { side: other, ang: 90 } }) : armTo(other, [tcx + other * 0.34 * W, hipY + 0.06 * HH]));
      break;
    }
    // ---------------- CAST-2 (Queen r3) ----------------
    case "carry": {
      // the prop (hold: "cushion") carried flat in front at the waist in both hands, k = a small walking bob. The
      // cushion is wider than the body, so from BEHIND (opts.rear) its ends, tassels and both hands still show
      const at: P2 = [tcx, chin + 0.6 * HH + 1.5 * u * Math.sin(two * kk)], half = T.a + 9 * u;
      arms.push(armTo(-1, [at[0] - half, at[1] + 2 * u], { held: hold, heldAt: at, hopt: { side: main, k: 0, len: (T.a + 14 * u) / u } }));
      arms.push(armTo(1, [at[0] + half, at[1] + 2 * u]));
      break;
    }
    case "hideBack": {
      // both hands behind the back, the prop (hold) in them: in front only the elbows show; from behind (opts.rear)
      // the hands and the prop come over the back
      const at: P2 = [tcx, torsoBot - 0.1 * HH];
      arms.push(armTo(-1, [tcx - 0.3 * T.a, at[1] + 2 * u], { layer: "back", held: hold, heldAt: at, hopt: { side: main, k: 0, len: (0.6 * T.a + 8 * u) / u } }));
      arms.push(armTo(1, [tcx + 0.3 * T.a, at[1] + 2 * u], { layer: "back" }));
      break;
    }
    case "shutter": {
      // the window woman pulls both shutters to: k 0 = her hands out wide on the open leaves .. 1 = met in the middle
      // (the set draws and turns the leaves on SHUTTER_T; FrontOpts.cutY hides her below the sill)
      const e = sm(clamp(k, 0, 1));
      for (const s of [-1, 1]) arms.push(armTo(s, lp([tcx + s * (T.a + 46 * u), chin + 0.16 * HH], [tcx + s * 6 * u, chin + 0.3 * HH], e), { hand: "fist" }));
      break;
    }
    case "curtain": {
      // one hand draws a curtain across (hold "curtain": the cloth hangs from the hand back to the main side's edge of
      // the window), k 0 = open .. 1 = drawn across her; the other arm hangs
      const e = sm(clamp(k, 0, 1)), Hd: P2 = [tcx + main * (T.a + 38 * u) - main * e * (2 * T.a + 60 * u), chin - 0.02 * HH];
      const edge = 300 + main * 1.25 * W;
      arms.push(armTo(main, Hd, { layer: "over", held: hold ?? "curtain", hopt: { side: main, k: e, len: Math.abs(edge - Hd[0]) / u }, hand: "fist" }));
      arms.push({ pts: hang(other, 0), layer: "front", side: other });
      break;
    }
    // ---------------- MOTION poses ----------------
    case "armsCrossed":
    case "fold": {
      // arms folded high across the chest: upper arms down the sides, forearms crossed, hands tucked
      for (const s of [-1, 1]) arms.push({ pts: [sh(s), [tcx + s * (T.a + 7 * u), chin + 0.58 * HH], [tcx - s * 0.55 * T.a, chin + (s < 0 ? 0.42 : 0.47) * HH]], layer: "front", side: s, hand: "none" });
      break;
    }
    case "announce": {
      // arms wide and up, open palms: "hear ye!" (the palm prop mirrors itself by side: -60 for both)
      for (const s of [-1, 1]) arms.push({ pts: [sh(s), [tcx + s * (T.a + 30 * u), shY - 0.06 * HH], [tcx + s * (T.a + 54 * u), shY - 0.46 * HH]], layer: "back", side: s, held: s === main ? hold : hold2, hand: (s === main ? hold : hold2) ? "dot" : "palm", hopt: { side: s, ang: -60 } });
      break;
    }
    case "ride": {
      // hands forward and low on the reins (any other arm pose combines with mode "ride")
      for (const s of [-1, 1]) arms.push(armTo(s, [tcx + s * 0.1 * W, chin + 0.68 * HH], { held: s === main ? hold : hold2, hopt: { side: s, k } }));
      break;
    }
    case "sit_cross": {
      // sitting cross-legged, hands resting on the knees (any other arm pose combines with mode "cross")
      for (const s of [-1, 1]) arms.push(armTo(s, [300 + s * 0.48 * W, sole - 0.15 * HH], { held: s === main ? hold : hold2, hopt: { side: s, k } }));
      break;
    }
    case "coin_up": {
      // the coin held up beside the face, chin high (the other hand on the hip)
      arms.push(armTo(main, [300 + main * 0.6 * W, hc + 0.1 * HH], { layer: "over", held: opts.hold === undefined ? "coin" : opts.hold, hopt: { side: main, k } }));
      arms.push(hold2 ? hangArm(other, hold2) : hipHand(other));
      break;
    }
    case "bite": {
      if (!opts.hold) {
        // MOTION (rockets): biting the nails (no prop; a named prop still goes to the teeth below): the fingertips at the
        // mouth corner, riding the head exactly, a nervous nibble with k (a cycle every ~0.4 s)
        const nb = Math.sin(kk * two * 2), Mo = headPt([300 + 8 * u * facing + main * 6 * u, hc + 21 * u + 1.2 * u * Math.abs(nb)]);
        arms.push(armTo(main, [Mo[0] + main * 1.5 * u * nb, Mo[1] + 2 * u], { layer: "over" }));
        arms.push(hangArm(other, hold2));
        break;
      }
      // the coin between the teeth
      arms.push(armTo(main, [300 + main * 13 * u, hc + 0.3 * HH], { layer: "over", held: opts.hold === undefined ? "coin" : opts.hold, heldAt: [300 + main * 3 * u, hc + 0.2 * HH], hopt: { side: main, k } }));
      arms.push(hangArm(other, hold2));
      break;
    }
    case "flick": {
      // k 0 cocked (coin on the thumb in front of the chest, a small dip = anticipation) .. 0.5 the snap .. 1 follow-through
      const r = kk < 0.36 ? -0.12 * sm(kk / 0.36) : kk < 0.5 ? -0.12 + 1.22 * ((kk - 0.36) / 0.14) ** 0.7 : 1.1 - 0.1 * sm((kk - 0.5) / 0.5);
      const H0: P2 = [tcx + main * 0.3 * T.a, chin + 0.44 * HH], H1: P2 = hold ? [tcx + main * (T.a + 6 * u), chin - 0.16 * HH] : [tcx + main * (T.a + 30 * u), chin + 0.04 * HH];
      // nothing held: two fingers flick out on the snap (Hyder's "Light them.")
      arms.push(armTo(main, lp(H0, H1, r), { layer: "front", held: hold, hopt: { side: main, k }, hand: !hold && r > 0.3 ? "two" : "dot" }));
      arms.push(hold2 ? hangArm(other, hold2) : hipHand(other));
      break;
    }
    case "slap": {
      // raise the hand beside the shoulder, then SLAP it flat onto a counter in front (~2 frames), hold
      const r = kk < 0.55 ? sm(kk / 0.55) : kk < 0.62 ? 1 - ((kk - 0.55) / 0.07) ** 2 : 0;
      const H0: P2 = [tcx + main * 0.12 * T.a, torsoBot + 0.06 * HH], H1: P2 = [tcx + main * (T.a + 12 * u), chin + 0.02 * HH];
      arms.push(armTo(main, lp(H0, H1, r), { layer: "front", held: hold, hand: "palm", hopt: { side: main, k, ang: 90 - 60 * r } }));
      arms.push(hangArm(other, hold2));
      break;
    }
    case "stiff": {
      for (const s of [-1, 1]) arms.push({ pts: [sh(s), [tcx + s * (T.a + 16 * u), chin + 0.42 * HH], [tcx + s * (T.a + 30 * u), chin + 0.82 * HH]], layer: "back", side: s, held: s === main ? hold : hold2 });
      break;
    }
    case "cradle": {
      // forearms cradling something at the chest like a newborn
      const at: P2 = [tcx, chin + 0.46 * HH];
      arms.push({ pts: [sh(-main), [tcx - main * (T.a + 11 * u), chin + 0.6 * HH], [tcx + main * 0.42 * T.a, chin + 0.6 * HH]], layer: "front", side: -main, hand: "none" });
      arms.push({ pts: [sh(main), [tcx + main * (T.a + 11 * u), chin + 0.56 * HH], [tcx - main * 0.4 * T.a, chin + 0.55 * HH]], layer: "front", side: main, hand: "none", held: hold, heldAt: at, hopt: { side: main, k } });
      break;
    }
    case "carry_head": {
      // a load balanced on the head, both hands up steadying it
      arms.push({ pts: [sh(other), [tcx + other * (T.a + 30 * u), chin - 0.04 * HH], [300 + other * 0.47 * W, crown + 0.04 * HH]], layer: "over", side: other });
      arms.push({ pts: [sh(main), [tcx + main * (T.a + 30 * u), chin - 0.04 * HH], [300 + main * 0.47 * W, crown + 0.04 * HH]], layer: "over", side: main, held: hold, heldAt: [300, crown - 3 * u], hopt: { side: main, k } });
      break;
    }
    case "sack_shoulder": {
      // a sack over the shoulder, the hand gripping its neck
      arms.push({ pts: [sh(main), [tcx + main * (T.a + 22 * u), chin + 0.3 * HH], [tcx + main * 0.62 * T.a, chin - 0.04 * HH]], layer: "front", side: main, held: hold, heldAt: [tcx + main * 0.95 * T.a, chin - 0.12 * HH], hopt: { side: main, k, ang: -30 * main } });
      arms.push(hangArm(other, hold2));
      break;
    }
    case "hammer": {
      // raise, hang at the top (anticipation), strike in ~2 frames, a small recoil: k = cycle phase
      const r = kk < 0.06 ? 0.14 * Math.sin((kk / 0.06) * Math.PI) : kk < 0.5 ? sm((kk - 0.06) / 0.44) : kk < 0.9 ? 1 + 0.05 * Math.sin(((kk - 0.5) / 0.4) * Math.PI) : 1 - ((kk - 0.9) / 0.1) ** 2;
      const lo: P2 = [tcx + main * 0.3 * W, chin + 0.7 * HH], hi: P2 = [tcx + main * (T.a + 12 * u), chin - 0.2 * HH];
      arms.push(armTo(main, lp(lo, hi, r), { held: hold ?? "hammer", hopt: { side: main, k: kk, ang: lr(15, -100, r) } }));
      arms.push(armTo(other, [tcx + main * 0.12 * W, chin + 0.74 * HH], { held: hold2, hopt: { side: other, k: kk } }));
      break;
    }
    case "scissors": {
      const snip = Math.sin(kk * two);
      arms.push(armTo(main, [tcx + main * 0.3 * W, chin + 0.42 * HH + 3 * u * snip], { held: hold ?? "scissors", hopt: { side: main, k: kk, ang: -20 * main } }));
      arms.push(armTo(other, [tcx - main * 0.12 * W, chin + 0.46 * HH - 1.5 * u * snip], { held: hold2, hopt: { side: other, k: kk } }));
      break;
    }
    case "shovel": {
      // dig (low, forward), lift, throw over the shoulder, return
      const mH = kfP(kk, [[0, [tcx + main * 0.5 * W, torsoBot + 0.18 * HH]], [0.3, [tcx + main * 0.42 * W, torsoBot + 0.08 * HH]], [0.55, [tcx + main * 0.4 * W, chin + 0.4 * HH]], [0.72, [tcx + main * 0.32 * W, chin - 0.12 * HH]], [0.85, [tcx + main * 0.42 * W, chin + 0.2 * HH]]]);
      const ang = kfN(kk, [[0, 72], [0.3, 60], [0.55, 25], [0.72, -45], [0.85, 20]]) * main;
      const oH: P2 = lp(mH, [tcx - main * 0.05 * W, chin + 0.5 * HH], 0.55);
      arms.push(armTo(main, mH, { held: hold ?? "shovel", hopt: { side: main, k: kk, ang } }));
      arms.push(armTo(other, oH));
      break;
    }
    case "juggle": {
      // a hot coin hopping hand to hand; the catching hand dips
      const xL = tcx - 0.3 * W, xR = tcx + 0.3 * W, y0 = chin + 0.52 * HH;
      const dipL = 4 * u * Math.max(0, Math.cos(kk * two)) ** 8, dipR = 4 * u * Math.max(0, -Math.cos(kk * two)) ** 8;
      const f = kk < 0.5 ? kk / 0.5 : (kk - 0.5) / 0.5, from = kk < 0.5 ? xL : xR, to = kk < 0.5 ? xR : xL;
      const coin: P2 = [from + (to - from) * f, y0 - 6 * u - 0.36 * HH * 4 * f * (1 - f)];
      arms.push(armTo(-1, [xL, y0 + dipL], { hand: "dot" }));
      // the coin arm draws after the head ("over"): at the top of its hop the coin passes the chin
      arms.push(armTo(1, [xR, y0 + dipR], { hand: "dot", layer: "over", held: hold, heldAt: coin, hopt: { side: 1, k: kk } }));
      break;
    }
    default: {
      // stand (and the bridge props); squat / heels rest the hands on the knees / thighs
      if (mode === "fall") for (const side of [-1, 1]) arms.push({ pts: [sh(side), [tcx + side * (1.15 * T.a + 12 * u), sh(side)[1] - 0.25 * HH], [tcx + side * (1.3 * T.a + 24 * u), sh(side)[1] - 0.68 * HH]], layer: "back", side });
      else if (o.arms4 && o.lowerHands) for (const s of [-1, 1]) arms.push(godFront(s));
      else if (prop) {
        arms.push({ pts: prop === "shako" ? hang(-1, 0) : hang(-1, -sw), layer: "back", side: -1 });
        if (o.rifle && (mode === "march" || mode === "stand" || mode === "stroll")) arms.push({ pts: [sh(1), [tcx + 1.12 * T.a + 5 * u, sh(1)[1] + 0.45 * HH], [0, 0]], layer: "back", side: 1 });
        else if (prop === "icecream") { const S = sh(1); arms.push({ pts: [S, [tcx + 1.05 * T.a + 4 * u, S[1] + 0.45 * HH], [tcx + 0.5 * T.a, S[1] + 0.4 * HH]], layer: "front", side: 1 }); }
        else if (Array.isArray(prop)) {
          const S = sh(1), kk2 = clamp(prop[1], 0, 1);
          const E = lerp2([tcx + 1.1 * T.a + 10 * u, S[1] - 0.15 * HH], [tcx + 1.2 * T.a + 10 * u, S[1] + 0.3 * HH], kk2);
          const Hd = lerp2([tcx + 1.15 * T.a + 14 * u, S[1] - 0.55 * HH], [tcx + 1.45 * T.a + 22 * u, S[1] + 0.35 * HH], kk2);
          arms.push({ pts: [S, E, Hd], layer: "front", side: 1 });
        } else arms.push({ pts: hang(1, sw), layer: "back", side: 1 });
      } else if (seated && !heels) for (const s of [-1, 1]) arms.push({ pts: [sh(s), [tcx + s * (1.1 * T.a + 6 * u), sh(s)[1] + 0.4 * HH], [tcx + s * (1.2 * T.a + 10 * u), torsoBot + 0.04 * HH]], layer: "back", side: s });
      else {
        arms.push(hangArm(-1, main < 0 ? hold : hold2));
        arms.push(hangArm(1, main > 0 ? hold : hold2));
      }
    }
  }
  if (pose === "sit_heels" || pose === "squat") void 0;
  // the rifle hand sits on the stock (bridge)
  if (o.rifle && !prop && (mode === "march" || mode === "stand" || mode === "stroll") && pose === "stand") {
    const R0: P2 = [300 + 47 * u, torsoBot + 0.12 * HH], R1: P2 = [300 + 64 * u, crown - 0.32 * HH];
    const i = arms.findIndex((a) => a.side === 1);
    if (i >= 0) arms[i] = { pts: [sh(1), [tcx + 1.12 * T.a + 5 * u, sh(1)[1] + 0.45 * HH], lerp2(R0, R1, 0.1)], layer: "back", side: 1 };
  }
  if (o.rifle && prop && (mode === "march" || mode === "stand" || mode === "stroll")) {
    const R0: P2 = [300 + 47 * u, torsoBot + 0.12 * HH], R1: P2 = [300 + 64 * u, crown - 0.32 * HH];
    const i = arms.findIndex((a) => a.side === 1);
    if (i >= 0) arms[i].pts[2] = lerp2(R0, R1, 0.1);
  }
  // shrug lifts every hanging arm with the shoulders (hang() already does; poses get a lift of the elbow / hand)
  if (shrug && pose !== "stand") for (const a of arms) { a.pts[1] = [a.pts[1][0], a.pts[1][1] - shrug * 0.05 * HH]; }
  // reach: the hand of one side goes to a design point of the card (undo the upper-body rotation first)
  const R = opts.reach;
  if (R && R.amt > 0.001) {
    const i = arms.map((a) => a.side).lastIndexOf(R.side);
    if (i >= 0) {
      const a = arms[i], tg = rotAbout([R.x, R.y], -rad(A), [300, hipY]), Hd = lp(a.pts[2], tg, clamp(R.amt, 0, 1.2));
      const S = a.pts[0], d = Math.hypot(Hd[0] - S[0], Hd[1] - S[1]), mx = l1 + l2 - 1;
      const H2: P2 = d > mx ? [S[0] + ((Hd[0] - S[0]) * mx) / d, S[1] + ((Hd[1] - S[1]) * mx) / d] : Hd;
      const E = lp(a.pts[1], ik2(S, H2, l1, l2, R.side), clamp(R.amt * 1.5, 0, 1));
      arms[i] = { ...a, pts: [S, E, H2], layer: R.amt > 0.5 ? (a.layer === "back" ? "front" : a.layer) : a.layer, heldAt: a.heldAt ? lp(a.heldAt, H2, clamp(R.amt, 0, 1)) : undefined };
    }
  }
  // MOTION (Birbal): a twig between two fingers lies along the forearm as it is now (after the reach)
  for (const a of arms) if (a.hand === "pinch" && a.held) a.hopt = { ...a.hopt, ang: angTo(a.side, a.pts[2][0] - a.pts[1][0], a.pts[2][1] - a.pts[1][1]) };
  const Lt: FrontLayout = { Bd, skin, H, W, HH, u, sole, torsoBot, chin, hc, crown, hipY, legs, A, Ah, bow, T, tcx, tp, arms, pose, seated: seated || squat || ride, kneel, bell, dp, k, main, legMode, nod: att.nod, turn: att.turn };
  // MOTION (Birbal): the tapping foot of pose "tap": the toe comes up and drops (a sharp tap, then a rest)
  if (pose === "tap") { const lift = kk < 0.5 ? Math.sin((kk / 0.5) * Math.PI) ** 0.7 * 11 * u : 0; if (lift > 0) Lt.tap = { side: main, lift }; }
  return Lt;
};

/** pose blend: two layouts at progress m (linear 0..1), eased out with a small overshoot. Arms are matched by screen
 *  side and their polylines interpolated; held props, layers and leg styles switch half way */
const blendLayout = (A: FrontLayout, B: FrontLayout, m: number): FrontLayout => {
  const t = easeBack(m, 1.25), late = m >= 0.5;
  const n = (a: number, b: number) => a + (b - a) * t;
  const pts = (a: P2[], b: P2[]) => (a.length === b.length ? a.map((q, i) => lp(q, b[i], t)) : late ? b : a);
  const blob = (a: Blob, b: Blob): Blob => ({ ...b, a: n(a.a, b.a), b: n(a.b, b.b), nTop: n(a.nTop, b.nTop), nBot: n(a.nBot, b.nBot), egg: n(a.egg, b.egg), asym: n(a.asym, b.asym), rot: n(a.rot, b.rot) });
  const used = new Set<number>(), arms: ArmL[] = [];
  const sameCount = A.arms.length === B.arms.length;
  B.arms.forEach((bb, bi) => {
    let j = sameCount && A.arms[bi]?.side === bb.side && !used.has(bi) ? bi : A.arms.findIndex((aa, i) => !used.has(i) && aa.side === bb.side);
    if (j < 0) { arms.push(bb); return; }
    used.add(j);
    const aa = A.arms[j];
    if ((aa.pts[2][0] === 0 && aa.pts[2][1] === 0) || (bb.pts[2][0] === 0 && bb.pts[2][1] === 0)) { arms.push(late ? bb : aa); return; }
    const P: [P2, P2, P2] = [lp(aa.pts[0], bb.pts[0], t), lp(aa.pts[1], bb.pts[1], t), lp(aa.pts[2], bb.pts[2], t)];
    const pick = late ? bb : aa;
    const hAt = pick.heldAt ? lp(aa.heldAt ?? aa.pts[2], bb.heldAt ?? bb.pts[2], t) : undefined;
    const arm: ArmL = { ...pick, pts: P, heldAt: hAt };
    // MOTION (Birbal): a tipped prop, a pointing finger and a pinched twig turn smoothly through a blend
    if (aa.hrot !== undefined || bb.hrot !== undefined) arm.hrot = lr(aa.hrot ?? 0, bb.hrot ?? 0, t);
    if (aa.fa !== undefined && bb.fa !== undefined) arm.fa = lr(aa.fa, bb.fa, t);
    if (arm.hand === "pinch" && arm.held) arm.hopt = { ...arm.hopt, ang: angTo(arm.side, P[2][0] - P[1][0], P[2][1] - P[1][1]) };
    arms.push(arm);
  });
  const legs = A.legs.length === B.legs.length ? A.legs.map((a, i) => ({ hip: lp(a.hip, B.legs[i].hip, t), knee: lp(a.knee, B.legs[i].knee, t), foot: lp(a.foot, B.legs[i].foot, t), up: n(a.up, B.legs[i].up) })) : late ? B.legs : A.legs;
  // MOTION (Birbal): standing up from a seat (the emperor on "dal"): the standing legs and coat from the first frames
  // (a seated lap stretched up to a standing hip is the one in-between that looks broken); every other change as before
  const legsB = A.seated && !B.seated && !A.kneel && !B.kneel ? m >= 0.08 : late, LG = legsB ? B : A;
  return {
    ...(late ? B : A), seated: LG.seated, legMode: LG.legMode, H: blob(A.H, B.H), W: B.W, HH: B.HH, u: B.u, sole: B.sole,
    torsoBot: n(A.torsoBot, B.torsoBot), chin: n(A.chin, B.chin), hc: n(A.hc, B.hc), crown: n(A.crown, B.crown), hipY: n(A.hipY, B.hipY),
    legs, A: n(A.A, B.A), Ah: n(A.Ah, B.Ah), bow: n(A.bow, B.bow), T: blob(A.T, B.T), tcx: n(A.tcx, B.tcx), tp: pts(A.tp, B.tp), arms,
    dp: A.dp && B.dp ? pts(A.dp, B.dp) : late ? B.dp : A.dp, k: n(A.k, B.k), nod: n(A.nod, B.nod), turn: n(A.turn, B.turn),
  };
};
/** the body layout this frame: opts, blended from opts.from by opts.mix (nested blends resolve recursively) */
const resolveLayout = (o: Outfit, opts: FrontOpts, depth = 0): FrontLayout => {
  const B = layoutFront(o, opts);
  if (!opts.from || opts.mix === undefined || opts.mix >= 1 || depth > 3) return B;
  const A = resolveLayout(o, { ...opts, ...opts.from, from: opts.from.from, mix: opts.from.mix, light: opts.light, seed: opts.seed, turn: opts.turn, breath: opts.breath, shrug: opts.shrug, tilt: opts.tilt, headTilt: opts.headTilt }, depth + 1);
  return blendLayout(A, B, Math.max(0, opts.mix));
};

/** where the hands (and a held flame / sparkler tip) are, in final design units of the 600 x 1000 card (unmirrored).
 *  L / R are the screen-left / screen-right hands; flame = wick tip(s) of a held diya, thali, lamp or kandil; held =
 *  where the main held prop sits (for release(): the coin leaving the hand) */
export const handPos = (o: Outfit, opts: FrontOpts): { L: P2; R: P2; flame?: P2; flames?: P2[]; tip?: P2; held?: P2 } => {
  const Lt = resolveLayout(o, opts), toWorld = (q: P2) => rotAbout(q, rad(Lt.A), [300, Lt.hipY]);
  const byX = Lt.arms.slice(o.arms4 ? 2 : 0).filter((a) => !(a.pts[2][0] === 0 && a.pts[2][1] === 0)).sort((a, b) => a.pts[2][0] - b.pts[2][0]);
  const Lh = byX.length ? byX[0].pts[2] : [300, 600] as P2, Rh = byX.length ? byX[byX.length - 1].pts[2] : [300, 600] as P2;
  const np = new Pen(NULLG);
  const flames: P2[] = [];
  let tip: P2 | undefined, heldP: P2 | undefined;
  const lightK = opts.light ?? DEF_LIGHT;
  for (const a of Lt.arms) {
    if (!a.held) continue;
    const at = a.heldAt ?? a.pts[2];
    if (!heldP) heldP = at;
    const an: Anchors = held(np, a.held, at[0], at[1], Lt.u, { ...a.hopt, light: lightK });
    if (an.flame) flames.push(...an.flame);
    if (an.tip && !tip) tip = a.hrot ? rotAbout(an.tip, rad(a.hrot), at) : an.tip;
  }
  const F = flames.map(toWorld);
  return { L: toWorld(Lh), R: toWorld(Rh), flame: F[0], flames: F.length ? F : undefined, tip: tip ? toWorld(tip) : undefined, held: heldP ? toWorld(heldP) : undefined };
};
/** where the hand of screen side `side` is (final design units), e.g. the target of a catch */
export const handAt = (o: Outfit, opts: FrontOpts, side: -1 | 1): P2 => { const h = handPos(o, opts); return side < 0 ? h.L : h.R; };

/** CAST-2: dress.ts tx.b flags read structurally (toon.ts does not import dress.ts): wide = the torso width times this
 *  (the next cook's bulk), hairy = sleeves rolled to the elbow over dark-haired forearms */
const txB = (o: Outfit) => (o as { tx?: { b?: { wide?: number; hairy?: boolean } } }).tx?.b ?? {};
const drawArmStroke = (p: Pen, o: Outfit, a: ArmL, col: string, u: number) => {
  if (a.pts[2][0] === 0 && a.pts[2][1] === 0) return;
  p.stroke(curve(a.pts[0], a.pts[1], a.pts[2]), 5.2 * u, col);
  if (txB(o).hairy && o.skin) {
    // the rolled cuff at the elbow, the bare forearm, hair strokes bristling out of both edges
    const [S0, E, Hd] = a.pts, at = (t: number): P2 => [E[0] + (Hd[0] - E[0]) * t, E[1] + (Hd[1] - E[1]) * t];
    const dl = Math.hypot(Hd[0] - E[0], Hd[1] - E[1]) || 1, d: P2 = [(Hd[0] - E[0]) / dl, (Hd[1] - E[1]) / dl], n: P2 = [-d[1], d[0]];
    p.stroke([at(0.08), at(0.97)], 5.4 * u, mix(o.skin, INK, 0.38));
    p.stroke([at(0.02), at(0.2)], 6.6 * u, mix(o.jacket ?? col, INK, 0.25));
    if (S0) for (let i = 0; i < 9; i++) {
      const s = i % 2 ? 1 : -1, m = at(0.3 + i * 0.075), r = 2.2 * u;
      p.stroke([[m[0] + n[0] * s * r, m[1] + n[1] * s * r], [m[0] + n[0] * s * (r + 2.6 * u) + d[0] * 1.6 * u, m[1] + n[1] * s * (r + 2.6 * u) + d[1] * 1.6 * u]], 0.95 * u, INK);
    }
  }
  armJewels(p, o, a.pts, u);
};
const drawHand = (p: Pen, a: ArmL, u: number, light: number, showFx: boolean, sleeve: string = INK) => {
  const [hx, hy] = a.pts[2];
  if (a.held && a.held !== "bless" && a.held !== "palm") {
    const at = a.heldAt ?? a.pts[2];
    if (a.hrot) {
      // MOTION (Birbal): the prop turned about its held point (a casket being tipped)
      const g = p.g, [X, Y] = p.P(at[0], at[1]);
      g.save(); g.translate(X, Y); g.rotate(rad(a.hrot)); g.translate(-X, -Y);
      held(p, a.held, at[0], at[1], u, { ...a.hopt, light, showFx });
      g.restore();
    } else held(p, a.held, at[0], at[1], u, { ...a.hopt, light, showFx });
  }
  // the lashing cord: from the hand to the wrap on the tube (pose "lash")
  if (a.cord) { p.stroke([[hx, hy], a.cord], 3.2 * u, INK); p.stroke([[hx, hy], a.cord], 1.7 * u, CORD); }
  switch (a.hand ?? "dot") {
    case "none": break;
    case "two": {
      // two fingers together, flicked out away from the body (the forearm direction bent toward the horizontal)
      const dx = hx - a.pts[1][0], dy = hy - a.pts[1][1], l = Math.hypot(dx, dy) || 1, gx = dx / l + 1.1 * a.side, gy = dy / l - 0.1, gl = Math.hypot(gx, gy) || 1, fx = gx / gl, fy = gy / gl;
      for (const sp of [-0.09, 0.09]) { const c = Math.cos(sp), s = Math.sin(sp), ex = fx * c - fy * s, ey = fx * s + fy * c; p.stroke([[hx, hy], [hx + ex * 15 * u, hy + ey * 15 * u]], 3.6 * u); }
      p.dot(hx, hy, 5.5 * u);
      break;
    }
    case "join": p.ell(hx + 2.5 * u, hy - 3 * u, 5.5 * u, 10 * u, INK, 0); break;
    case "cup": p.ell(hx + 3 * u, hy + 1 * u, 9 * u, 5.5 * u, INK, 0, 0, 180); p.ell(hx + 3 * u, hy, 9 * u, 2 * u, INK, 0); break;
    // ---- MOTION (Birbal) ----
    case "pinch": {
      // two fingers together along the forearm (a twig between them)
      const dx = hx - a.pts[1][0], dy = hy - a.pts[1][1], l = Math.hypot(dx, dy) || 1, fx = dx / l, fy = dy / l;
      for (const sp of [-0.14, 0.14]) { const c = Math.cos(sp), s = Math.sin(sp); p.stroke([[hx, hy], [hx + (fx * c - fy * s) * 12 * u, hy + (fx * s + fy * c) * 12 * u]], 3.4 * u); }
      p.dot(hx, hy, 5.2 * u);
      break;
    }
    case "index": {
      // one finger out along a.fa (default: along the forearm), the fist behind it
      const fa = a.fa !== undefined ? rad(a.fa) : Math.atan2(hy - a.pts[1][1], hx - a.pts[1][0]);
      // with something in the hand (a glass of chai) the finger stands beside it
      const bx = a.held ? hx + a.side * 9.5 * u : hx, by = a.held ? hy - 1 * u : hy, fl = a.held ? 22 : 19;
      p.stroke([[bx, by], [bx + Math.cos(fa) * fl * u, by + Math.sin(fa) * fl * u]], 4.3 * u);
      p.dot(hx, hy, 5.9 * u);
      break;
    }
    case "fist": p.dot(hx, hy, 7.4 * u); break;
    case "frameL": {
      // CAST-2 (TEA-FIX): thumb and index at a right angle, long enough to read as a frame corner across the room
      const fa = rad(a.fa ?? 0), ta = rad(a.ta ?? 90), ln = 0.3 + 0.7 * clamp(a.hopt?.k ?? 1, 0, 1);
      p.stroke([[hx, hy], [hx + Math.cos(fa) * 27 * ln * u, hy + Math.sin(fa) * 27 * ln * u]], 5.2 * u);
      p.stroke([[hx, hy], [hx + Math.cos(ta) * 20 * ln * u, hy + Math.sin(ta) * 20 * ln * u]], 5.6 * u);
      p.dot(hx, hy, 7 * u);
      break;
    }
    case "tap": {
      // a hand lying on a knee / a bolster, four fingers drumming one after another (hopt.k = the cycle; 0 = at rest)
      const kq = a.hopt?.k ?? 0, s = a.side || 1;
      for (let i = 0; i < 4; i++) {
        const ph = (((kq - i * 0.17) % 1) + 1) % 1, lift = ph > 0 && ph < 0.32 ? Math.sin((ph / 0.32) * Math.PI) : 0;
        const bx = hx + s * (i * 4.3 - 4) * u;
        p.stroke([[bx, hy + 1 * u], [bx + s * 3 * u, hy + (13 - 10 * lift) * u]], 3.5 * u);
      }
      p.ell(hx + s * 2.5 * u, hy, 9.6 * u, 5.6 * u, INK, 0);
      break;
    }
    case "cup1": p.ell(hx, hy + 1 * u, 12 * u, 7.5 * u, INK, 0, 0, 180); p.ell(hx, hy, 12 * u, 2.8 * u, INK, 0); break;
    case "cover": {
      // a hand raised to the mouth, the wide sleeve hanging from the wrist: the giggle hides behind the cloth (the
      // knuckles show above it)
      const dx = hx - a.pts[1][0], dy = hy - a.pts[1][1], l = Math.hypot(dx, dy) || 1, fx = dx / l, fy = dy / l;
      const q = (f2: number, dn: number): P2 => [hx - fx * f2 * u, hy - fy * f2 * u + dn * u];
      const cloth = spline([q(-7, -6), q(8, -8), q(22, -3), q(25, 8), q(14, 19), q(0, 15), q(-8, 5)], 4, true);
      p.gradFill(cloth, sleeve, shadowOf(sleeve), light, 0.3);
      p.clip(cloth, () => { for (const t of [0.3, 0.62]) p.stroke([q(22 * t - 2, -6), q(22 * t + 2, 18)], 1.1 * u, shadowOf(sleeve)); });
      p.inkRing(cloth, 2.6 * u, thickAngle(light), 0.35);
      p.ell(hx, hy - 6.5 * u, 6.5 * u, 3.6 * u, INK, 0, 0, 360, (Math.atan2(fy, fx) * 180) / Math.PI);
      break;
    }
    case "palm": held(p, a.held === "bless" ? "bless" : "palm", hx, hy, u, { ...a.hopt, light }); if (a.held === "coins") held(p, "coins", hx, hy, u, { ...a.hopt, light }); break;
    case "face": {
      const palm = ellPts(hx, hy, 12 * u, 9.5 * u, 0, 360, -20 * a.side);
      p.poly(palm, INK, 0);
      for (let i = 0; i < 3; i++) p.ell(hx - a.side * (4 - i * 5) * u, hy - 9 * u, 2.4 * u, 5 * u, INK, 0, 0, 360, -12 * a.side);
      break;
    }
    default: p.dot(hx, hy, 5.5 * u);
  }
};

/** puffed cheeks: the lower half of the head contour swells sideways */
const puffPts = (hp: P2[], cx: number, hc: number, a: number, b: number, k: number): P2[] =>
  k < 0.01 ? hp : hp.map(([x, y]) => { const v = clamp((y - hc) / b, -1, 1), w = Math.max(0, Math.sin(Math.PI * clamp(v * 1.1 + 0.15, 0, 1))); return [cx + (x - cx) * (1 + 0.075 * k * w), y] as P2; });

/** CAST-2: FrontOpts.cutY draws a half figure (a woman in a window: nothing below the sill line) */
export const bodyFront = (p: Pen, o: Outfit, opts: FrontOpts) => {
  if (opts.cutY === undefined) return bodyFront0(p, o, opts);
  const g = p.g; g.save(); g.beginPath(); g.rect(-20000, -20000, 40000, 20000 + opts.cutY); g.clip();
  bodyFront0(p, o, opts); g.restore();
};
const bodyFront0 = (p: Pen, o: Outfit, opts: FrontOpts) => {
  const { expr = "neutral", mode = "march", prop = null, light = DEF_LIGHT, facing = 0, seed = 1, showFx = false } = opts;
  const L = resolveLayout(o, opts);
  const { H, W, HH, u, sole, torsoBot, chin, hc, crown, hipY, legs, A, Ah, T, tcx, tp, skin } = L;
  const only = opts.headOnly, g0 = p.g, hide = () => { if (only) p.g = NULLG; }, show = (part: "back" | "head") => { if (only) p.g = only.part === part ? g0 : NULLG; };
  if (only) { only.chin = chin; only.HH = HH; only.u = u; }
  hide();
  const thick = thickAngle(light), ow = 5 * u;
  const legCol = mix(o.pants, INK, 0.55), footCol = o.boots;
  const bare = o.top === "bare";
  const sleeve = bare ? skin : o.lower === "saree" || o.lower === "nauvari" ? (o.blouse ?? o.jacket) : o.jacket;
  const armCol = mix(sleeve, INK, bare ? 0.42 : 0.5);
  const legW = 5.8 * u, footW = 7.5 * u;
  // CAST-2 REAR VIEW (opts.rear): the same layout seen from behind: front-layer arms go behind the body, back-layer arms
  // (hands behind the back) come over it, the feet are heels, the head shows hair (no face), dress.ts draws the backs
  const rear = !!opts.rear;
  const bc: BodyCtx = { p, o, W, HH, u, light, thick, ow, facing, seed, tcx, T, tp, chin, torsoBot, hipY, sole, legs, pose: L.pose, skin, seated: L.seated, kneel: L.kneel, back: rear };
  const fS = rear ? (pp: Pen, a0: P2, b0: P2, w: number, col: string) => footStroke(pp, a0, lerp2(a0, b0, 0.28), w * 1.05, col) : footStroke;
  // ---- the face this frame (expression blend + the talking mouth) ----
  const R = faceRun(L.turn ? { ...opts, turn: (opts.turn ?? 0) + L.turn } : opts);
  // ---- seat / pedestal behind ----
  if (opts.base) baseDraw(p, opts.base, 300, sole, W, HH, u, light, thick, ow, true);
  // ---- legs + feet (not rotated) ----
  p.rot = null;
  if (L.legMode === "sit") {
    if (!o.lower || o.lower === "pants" || o.lower === "churidar" || o.lower === "shorts") for (const lg of legs) {
      p.stroke(spline([lg.hip, lg.knee, lg.foot], 6), legW, legCol);
      fS(p, [lg.foot[0], lg.foot[1]], [lg.foot[0] + Math.sign(lg.knee[0] - 300) * 12 * u, lg.foot[1] - 4 * u], footW, footCol);
    }
  } else if (L.legMode === "ride") {
    for (const lg of legs) {
      const s = Math.sign(lg.knee[0] - 300) || 1;
      p.stroke(curve(lg.hip, lg.knee, lg.foot, 10), legW, legCol);
      fS(p, [lg.foot[0] - s * 2 * u, lg.foot[1]], [lg.foot[0] + s * 13 * u, lg.foot[1] + 1.5 * u], footW, footCol);
    }
  } else if (L.legMode === "squat") {
    for (const lg of legs) {
      const s = Math.sign(lg.knee[0] - 300) || 1;
      p.stroke([lg.knee, lerp2(lg.knee, lg.foot, 0.5), lg.foot], legW, legCol);
      fS(p, [lg.foot[0] - s * 3 * u, lg.foot[1]], [lg.foot[0] + s * 14 * u, lg.foot[1] + 0.5 * u], footW, footCol);
    }
  } else if (L.legMode === "kneel") {
    for (const lg of legs) {
      const s = Math.sign(lg.knee[0] - 300);
      p.stroke(curve(lg.hip, lerp2(lg.hip, lg.knee, 0.5), lg.knee), legW, legCol);
      fS(p, [lg.knee[0] + s * 2 * u, sole - 6 * u], [lg.knee[0] + s * 16 * u, sole - 4 * u], footW, footCol);
    }
  } else if (L.legMode === "fall") {
    legs.forEach((lg, i) => {
      p.stroke(curve(lg.hip, lg.knee, lg.foot), legW, legCol);
      fS(p, lg.foot, [lg.foot[0] + (i ? 14 : -14) * u, lg.foot[1] + (i ? -6 : 4) * u], footW, footCol);
    });
  } else if (L.legMode === "dress") {
    for (const lg of legs) {
      const side = Math.sign(lg.foot[0] - 300), fx = lg.foot[0], fy = lg.foot[1];
      p.stroke([[fx, sole - 0.4 * HH], [fx + side * u, fy]], legW, legCol);
      if (L.tap && L.tap.side === side) fS(p, [fx - side * 3 * u, fy], [fx + side * 12 * u, fy + u - L.tap.lift], footW, footCol);
      else fS(p, [fx - side * 3 * u, fy], [fx + side * 12 * u, fy + u], footW, footCol);
    }
  } else {
    for (const lg of legs) {
      if (L.legMode === "stride" && lg.up) continue; // drawn over the dhoti below
      const side = Math.sign(lg.foot[0] - 300) || 1;
      p.stroke(curve(lg.hip, lg.knee, lg.foot), legW, legCol);
      if (L.tap && L.tap.side === side) fS(p, [lg.foot[0] - side * 3 * u, lg.foot[1]], [lg.foot[0] + side * 13 * u, lg.foot[1] + 0.5 * u - L.tap.lift], footW, footCol);
      else fS(p, [lg.foot[0] - side * 3 * u, lg.foot[1]], [lg.foot[0] + side * 13 * u, lg.foot[1] + 0.5 * u], footW, footCol);
      if (o.anklets) { p.stroke([[lg.foot[0] - 5 * u, lg.foot[1] - 6 * u], [lg.foot[0] + 5 * u, lg.foot[1] - 6 * u]], 3 * u, INK); p.stroke([[lg.foot[0] - 4.5 * u, lg.foot[1] - 6 * u], [lg.foot[0] + 4.5 * u, lg.foot[1] - 6 * u]], 1.8 * u, GOLD); }
    }
  }
  /** the raised Trivikrama leg: the dhoti wraps the thigh, then the shin and the foot pointing up */
  const strideLeg = () => {
    const lg = legs.find((l) => l.up);
    if (!lg) return;
    const side = Math.sign(lg.foot[0] - 300) || 1, col = o.lowerCol ?? o.pants;
    p.stroke(curve(lg.knee, lerp2(lg.knee, lg.foot, 0.5), lg.foot), legW, legCol);
    fS(p, [lg.foot[0] - side * 2 * u, lg.foot[1] + 3 * u], [lg.foot[0] + side * 7 * u, lg.foot[1] - 12 * u], footW, footCol);
    if (o.anklets) p.band([[lg.foot[0] - 6 * u, lg.foot[1] + 9 * u], [lg.foot[0] + 6 * u, lg.foot[1] + 6 * u]], GOLD, 2.4 * u, 0.7 * u);
    const thigh = [lg.hip, lerp2(lg.hip, lg.knee, 0.3), lerp2(lg.hip, lg.knee, 0.62)] as P2[];
    p.band(thigh, col, 0.2 * W, 1.1 * u, "round");
    if (o.border) p.band([lerp2(lg.hip, lg.knee, 0.56), lerp2(lg.hip, lg.knee, 0.66)], o.border, 0.21 * W, 0.9 * u);
  };
  // ---- upper body: rotates about the hips (tilt + a small weight-shift sway on every step) ----
  const bodyRot: number[] | null = A ? [rad(A), 300, hipY] : null;
  const [cpx, cpy] = rotAbout([300, chin], rad(A), [300, hipY]);
  const hdx = opts.hdx ?? 0, hdy = opts.hdy ?? 0;
  const headRot: number[] | null = Ah || hdx || hdy || cpx !== 300 || cpy !== chin ? [rad(Ah), 300, chin, cpx - 300 + hdx, cpy - chin + hdy] : null;
  // 2.5D head: turn slides the face round the head, nod slides it down with a slight squash (decaying spring upstream)
  const tn = clamp((opts.turn ?? 0) + L.turn, -1.4, 1.4), nd = clamp((opts.nod ?? 0) + L.nod, -1.2, 1.2);
  const headWarp: Warp | null = tn || nd ? { cx: 300, cy: hc, rx: H.a * 1.04, ry: H.b * 1.04, s: 0.3 * tn, t: 0.16 * nd, k: 1 - 0.045 * Math.abs(nd) } : null;
  const F = R.face;
  const hp = puffPts(blobPts(300, hc, H), 300, hc, H.a, H.b, F.puff);
  const hctx: HeadCtx = { p, o, H, hp, cx: 300, hc, W, HH, u, crown, chin, light, thick, ow, facing, profile: false, seed, skin, back: rear };
  // long hair hangs behind everything
  show("back"); p.rot = headRot; p.warp = headWarp; if (!rear) hairBack(hctx); p.warp = null; hide();
  p.rot = bodyRot;
  // things on the back: monkey tail, bow + quiver, mace on the shoulder, the pallu end
  if (o.tail) {
    // a thick tail curling up beside the body, ending in a little spiral
    const s = -(facing || L.main), b0: P2 = [tcx + s * 0.3 * T.a, torsoBot - 0.1 * HH], X = (k: number) => tcx + s * (T.a + k * u);
    const pts = spline([b0, [X(34), torsoBot + 0.06 * HH], [X(60), chin + 0.42 * HH], [X(56), chin + 0.02 * HH], [X(40), chin - 0.2 * HH], [X(24), chin - 0.12 * HH], [X(30), chin - 0.02 * HH], [X(40), chin - 0.08 * HH]], 6);
    p.stroke(pts, 13 * u, INK); p.stroke(pts, 9.5 * u, o.tail);
    p.stroke(pts.slice(0, Math.round(pts.length * 0.55)).map(([x, y]) => [x - s * 1.5 * u, y] as P2), 2.2 * u, mix(o.tail, WHITE, 0.25));
  }
  if (o.back === "bow") {
    // quiver behind the left shoulder (screen left), feathers above it
    const qx = tcx - 0.55 * T.a, qy = chin + 0.1 * HH;
    const quiver = [[qx - 9 * u, qy - 0.32 * HH], [qx + 9 * u, qy - 0.36 * HH], [qx + 13 * u, qy + 0.3 * HH], [qx - 5 * u, qy + 0.32 * HH]] as P2[];
    for (let i = 0; i < 3; i++) { const x0 = qx - 4 * u + i * 5 * u, y0 = qy - 0.34 * HH; p.stroke([[x0, y0], [x0 - 2 * u, y0 - 18 * u]], 1.6 * u, "#7a5230"); p.poly([[x0 - 2 * u, y0 - 18 * u], [x0 - 7 * u, y0 - 28 * u], [x0 + 1 * u, y0 - 24 * u]], "#f6f1e6", 1.1 * u); }
    p.gradFill(quiver, "#9a5a2c", mul("#9a5a2c", SH_CLOTH), light); p.poly(quiver, null, 2 * u);
    p.stroke([[qx - 9 * u, qy - 0.25 * HH], [qx + 10 * u, qy - 0.28 * HH]], 2.6 * u, GOLD);
    // the bow slung across the back: upper tip beside the head on the screen right, lower tip by the left hip
    const b1: P2 = [tcx + T.a + 40 * u, crown + 0.1 * HH], b0: P2 = [tcx - T.a - 34 * u, torsoBot + 0.2 * HH];
    const mid = lerp2(b0, b1, 0.5), dx = b1[0] - b0[0], dy = b1[1] - b0[1], l = Math.hypot(dx, dy), nx = dy / l, ny = -dx / l;
    const limb = spline([b0, [mid[0] + nx * 20 * u - dx * 0.3, mid[1] + ny * 20 * u - dy * 0.3], [mid[0] + nx * 26 * u, mid[1] + ny * 26 * u], [mid[0] + nx * 20 * u + dx * 0.3, mid[1] + ny * 20 * u + dy * 0.3], b1], 6);
    p.band(limb, "#c07a34", 6 * u, 1.1 * u, "round");
    p.stroke(limb, 1.4 * u, "#e8b46a");
    for (const q of [b0, b1]) { p.dot(q[0], q[1], 4.6 * u, INK); p.dot(q[0], q[1], 3.6 * u, GOLD); }
  }
  if (o.back === "gada") {
    const s = -(facing || L.main);
    held(p, "mace", tcx + s * (T.a + 4 * u), chin + 0.3 * HH, u, { ang: -100 + 18 * s, light });
  }
  if (o.lower === "saree" || o.lower === "nauvari") palluTail(bc);
  // rifle / sword behind (bridge)
  const rifle = !!o.rifle && (mode === "march" || mode === "stand" || mode === "stroll") && L.pose === "stand";
  if (rifle) {
    const R0: P2 = [300 + 47 * u, torsoBot + 0.12 * HH], R1: P2 = [300 + 64 * u, crown - 0.32 * HH];
    p.band([R0, R1], "#7a4b2a", 5 * u, 1.5 * u, "round");
    p.band([lerp2(R0, R1, 0.6), R1], "#8d949c", 2.4 * u, 1.2 * u, "round");
  }
  if (o.sword && mode !== "sit") {
    const s0: P2 = [tcx - 0.75 * T.a, torsoBot - 0.2 * HH];
    p.band([s0, [s0[0] - Math.sin(rad(25)) * 0.8 * HH, s0[1] + Math.cos(rad(25)) * 0.8 * HH]], "#c9ccd2", 3 * u, 1.2 * u, "round");
  }
  // back arms (and the raised back pair of a four-armed god)
  for (const a of L.arms) if (rear ? a.layer !== "back" : a.layer === "back") { drawArmStroke(p, o, a, armCol, u); drawHand(p, a, u, light, showFx, sleeve); }
  // ---- lower garment / skirt, then the torso (or the full bell of a saree / robe / dress) ----
  if (L.bell) {
    if (o.lower === "saree" || o.lower === "robe") sareeFront(bc, L.dp!);
    else {
      // legacy dress (bridge bonnet women)
      const dp = L.dp!;
      p.gradFill(dp, o.dress!, mul(o.dress!, SH_CLOTH), light);
      p.inkRing(dp, ow, thick);
      const Sw: Blob = { a: 0.37 * W, b: 0.3 * HH, nTop: 2.2, nBot: 2.4, egg: 0.1, asym: 0, rot: 0, noise: 0.006, seed: seed + 8 };
      const sp = blobPts(300, chin + 0.12 * HH, Sw);
      p.gradFill(sp, o.jacket, mul(o.jacket, SH_CLOTH), light);
      p.inkRing(sp, ow * 0.9, thick);
    }
  } else {
    if (!L.seated) {
      // the stride hangs the dhoti on the planted leg only (the raised thigh gets its own wrap)
      lowerFront(L.legMode === "stride" ? { ...bc, legs: legs.map((lg) => (lg.up ? { ...lg, knee: [lg.hip[0] + 6 * u, (lg.hip[1] + sole) / 2] as P2, foot: [lg.hip[0] + 10 * u, sole - 4 * u] as P2, up: 0 } : lg)) } : bc);
      if (L.legMode === "stride") strideLeg();
    }
    const tfill = bare ? skin : o.lower === "nauvari" ? (o.lowerCol ?? o.pants) : o.jacket;
    p.gradFill(tp, tfill, bare ? mul(skin, luma(skin) > 0.8 ? [0.9, 0.8, 0.78] : SH_BLUE) : mul(tfill, SH_CLOTH), light);
    p.clip(tp, () => {
      if (o.belt) {
        for (const s of [-1, 1]) p.band([[tcx - s * 0.75 * T.a, chin - 0.05 * HH], [tcx + s * 0.8 * T.a, torsoBot - 0.1 * HH]], o.belt!, 5.5 * u, 1.8 * u);
        const xc = tcx + 0.025 * T.a, yc = chin - 0.05 * HH + (torsoBot - 0.1 * HH - (chin - 0.05 * HH)) * (0.75 / 1.55);
        p.poly([[xc - 3.5 * u, yc - 3.5 * u], [xc + 3.5 * u, yc - 3.5 * u], [xc + 3.5 * u, yc + 3.5 * u], [xc - 3.5 * u, yc + 3.5 * u]], "#d9dde0", 1.5 * u);
      }
      if (o.sash && !o.top) p.band([[tcx - 1.3 * T.a, torsoBot - 0.32 * HH], [tcx + 1.3 * T.a, torsoBot - 0.32 * HH]], o.sash, 0.13 * HH, 1.8 * u);
      if (o.rifle || o.belt || (o.sash && !o.top)) for (let i = 0; i < 4; i++) {
        const y = chin + 0.12 * HH + i * 0.2 * HH;
        if (o.sash && Math.abs(y - (torsoBot - 0.32 * HH)) < 0.08 * HH) continue;
        p.dot(tcx + 2 * u * facing, y, 2.2 * u + 0.8 * u, INK); p.dot(tcx + 2 * u * facing, y, 2.2 * u, o.buttons ?? shade(o.jacket, 0.7));
      }
      else torsoDetails(bc);
      if (o.lower === "nauvari") {
        // nauvari pallu over the left shoulder, blouse above
        const bl = o.blouse ?? o.jacket;
        p.gradFill([[tcx - W, chin - 0.3 * HH], [tcx + W, chin - 0.3 * HH], [tcx + W, chin + 0.45 * HH], [tcx - W, chin + 0.45 * HH]], bl, mul(bl, SH_CLOTH), light);
        p.stroke([[tcx - W, chin + 0.45 * HH], [tcx + W, chin + 0.45 * HH]], 1.3 * u, mul(bl, [0.6, 0.6, 0.66]));
        const pc = o.palluCol ?? o.lowerCol ?? o.jacket, bd = o.border ?? GOLD;
        const a0: P2 = [tcx - 0.62 * T.a, torsoBot - 0.05 * HH], b0: P2 = [tcx + 0.62 * T.a, chin - 0.06 * HH];
        p.band([a0, b0], pc, 0.3 * W, 0.9 * u, "butt");
        const dx = b0[0] - a0[0], dy = b0[1] - a0[1], l = Math.hypot(dx, dy), nx = -dy / l, ny = dx / l;
        for (const sg of [-1, 1]) p.stroke([[a0[0] + nx * sg * 0.12 * W, a0[1] + ny * sg * 0.12 * W], [b0[0] + nx * sg * 0.12 * W, b0[1] + ny * sg * 0.12 * W]], 0.05 * W, bd);
      }
    });
    if (o.sash && !o.top) { const s = facing || 1; p.poly([[tcx + s * 0.55 * T.a, torsoBot - 0.3 * HH], [tcx + s * 0.75 * T.a, torsoBot + 0.05 * HH], [tcx + s * 0.45 * T.a, torsoBot + 0.02 * HH]], o.sash, 1.6 * u); }
    p.inkRing(tp, ow, thick);
    // angarkha / kediyu / frock skirts hang over the bottom of the bean, the waist band hides the seam
    const seam = skirtFront(bc);
    if (o.patka) {
      const s = -(facing || 1), y = seam ?? torsoBot - 0.14 * HH;
      p.poly(spline([[tcx + s * 0.22 * T.a, y], [tcx + s * 0.42 * T.a, y + 0.4 * HH], [tcx + s * 0.26 * T.a, y + 0.72 * HH], [tcx + s * 0.06 * T.a, y + 0.7 * HH], [tcx + s * 0.06 * T.a, y]], 4, true), o.patka, 1.6 * u);
      p.stroke([[tcx + s * 0.27 * T.a, y + 0.66 * HH], [tcx + s * 0.1 * T.a, y + 0.66 * HH]], 2.6 * u, GOLD);
      if (seam !== undefined) { p.band(curve([tcx - 1.12 * T.a, y], [tcx, y + 0.035 * HH], [tcx + 1.12 * T.a, y], 10), o.patka, 0.09 * HH, 0.9 * u); p.stroke(curve([tcx - 1.1 * T.a, y - 0.025 * HH], [tcx, y + 0.01 * HH], [tcx + 1.1 * T.a, y - 0.025 * HH], 10), 1.1 * u, GOLD); }
    }
    if (L.legMode === "squat") squatThighs(bc, legs);
    else if (L.legMode === "ride") rideFlaps(bc, legs);
    else if (L.seated) lowerFront(bc);
  }
  if (L.bell && L.legMode === "ride") rideFlaps(bc, legs);
  else if (L.bell && L.seated) robeLap(bc, o.lowerCol ?? o.dress ?? o.jacket, o.border ?? o.trim);
  if (L.bell && (o.lower === "saree" || o.lower === "robe")) {
    // jewellery and threads still sit on the chest of a saree / robe
    p.clip(L.dp!, () => torsoDetailsMin(bc));
  }
  garlandFront(bc);
  if (o.dhak) dhakDrum(p, tcx - L.main * 0.38 * W, chin + 0.72 * HH, u, light, L.main);
  if (o.back === "bow") {
    const b0: P2 = [tcx + 0.95 * T.a + 18 * u, torsoBot + 0.25 * HH], b1: P2 = [tcx - 0.7 * T.a - 10 * u, crown - 0.15 * HH];
    p.stroke([b0, b1], 1.3 * u, "#efe6d0");
  }
  // ---- front arms + held props ----
  for (const a of L.arms) if (a.layer === (rear ? "back" : "front")) { drawArmStroke(p, o, a, armCol, u); drawHand(p, a, u, light, showFx, sleeve); }
  // bridge props (icecream, hammer, shako)
  if (prop === "icecream") { const a = L.arms.find((x) => x.side === 1)!; const [hx, hy] = a.pts[2]; p.poly([[hx - 8 * u, hy - 12 * u], [hx + 8 * u, hy - 12 * u], [hx, hy + 7 * u]], "#e0a35a", 1.8 * u); p.ell(hx, hy - 19 * u, 11 * u, 10 * u, "#f7c6d9", 2.2 * u); p.dot(hx, hy, 5.5 * u); }
  else if (Array.isArray(prop)) {
    const a = L.arms.find((x) => x.side === 1)!; const [hx, hy] = a.pts[2];
    const ang = rad(-70 + 105 * clamp(prop[1], 0, 1)), Rh = (pts: P2[]) => rotPts(pts, ang, hx, hy);
    p.band(Rh([[hx, hy + 12 * u], [hx, hy - 44 * u]]), "#8a5a34", 5 * u, 1.5 * u, "round");
    p.poly(Rh([[hx - 12 * u, hy - 58 * u], [hx + 20 * u, hy - 58 * u], [hx + 20 * u, hy - 42 * u], [hx - 12 * u, hy - 42 * u]]), "#7d848c", 2.2 * u);
    p.dot(hx, hy, 5.5 * u);
  } else if (prop === "shako") {
    const [hx, hy] = L.arms[0].pts[2];
    p.poly([[hx - 14 * u, hy + 3 * u], [hx + 14 * u, hy + 3 * u], [hx + 16 * u, hy + 30 * u], [hx - 16 * u, hy + 30 * u]], "#3a3d47", 2.2 * u);
    p.ell(hx, hy + 31 * u, 3.5 * u, 3.5 * u, "#2b7a4b", 1.5 * u);
    p.dot(hx, hy, 5.5 * u);
  }
  // ---- head: rotates with the body, plus its own tilt about the chin; turn / nod warp the head group. The hat rides
  // on it with its own lag (opts.hat: secondary motion from the acting layer) or has flown off (hatOff) ----
  show("head"); p.rot = headRot; p.warp = headWarp;
  const oh: Outfit = opts.hatOff ? { ...o, hat: null, plume: undefined } : o;
  const hctxH: HeadCtx = { ...hctx, o: oh };
  const hs = opts.hat, hatPre = hs && (hs.a || hs.dx || hs.dy) ? [rad(hs.a), 300, crown + 0.12 * HH, hs.dx, hs.dy] : null;
  p.pre = hatPre;
  hatBehindLegacy(p, oh, H, 300, hc, light, thick, ow, false);
  headBehind(hctxH);
  p.pre = null;
  const headFill = skin;
  p.shadedFill(hp, headFill, mul(headFill, luma(headFill) > 0.8 ? SH_SKIN : SH_BLUE), light, H.a);
  if (rear) {
    // the back of the head: hair down to the nape in a soft scalloped edge, a shadow on the neck below it; the ears'
    // rims at the sides
    const hair = o.hair ?? "#2a1d2e", ny = hc + (o.hairK === "long" || o.hairK === "braid" || o.hairK === "bun" ? 0.84 : 0.66) * H.b;
    const cap: P2[] = [[300 - 1.3 * H.a, hc - 1.3 * H.b], [300 + 1.3 * H.a, hc - 1.3 * H.b], [300 + 1.3 * H.a, ny - 0.1 * H.b]];
    for (let i = 0; i <= 12; i++) { const x = 300 + 1.3 * H.a - (2.6 * H.a * i) / 12; cap.push([x, ny + 0.06 * H.b * Math.sin((i / 12) * Math.PI * 5) + 0.1 * H.b * (1 - ((x - 300) / H.a) ** 2)]); }
    p.clip(hp, () => {
      p.ell(300, hc + 0.95 * H.b, 0.5 * H.a, 0.3 * H.b, mul(skin, SH_SKIN), 0);
      p.gradFill(cap, hair, mul(hair, [0.8, 0.78, 0.9]), light, 0.3);
      for (const t of [-0.5, -0.15, 0.2, 0.55]) p.stroke(curve([300 + t * H.a, hc - 0.7 * H.b], [300 + t * 1.1 * H.a, hc - 0.1 * H.b], [300 + t * 1.05 * H.a, ny - 0.05 * H.b], 8), 1.1 * u, mix(hair, WHITE, 0.16));
    });
  }
  p.inkRing(hp, ow, thick);
  const dirt = clamp(opts.dirt ?? 0, 0, 1);
  if (dirt > 0.02) p.clip(hp, () => {
    // sand on the face after a face-plant: a smudge and grains
    p.ell(300 + 0.25 * H.a, hc + 0.35 * H.b, 0.45 * H.a, 0.3 * H.b, `rgba(176,138,90,${(0.35 * dirt).toFixed(3)})`, 0);
    for (let i = 0; i < Math.round(34 * dirt); i++) {
      const a = rnd(seed + 71, i) * Math.PI * 2, r = Math.sqrt(rnd(seed + 73, i)) * 0.95;
      p.dot(300 + Math.cos(a) * r * H.a, hc + 0.1 * H.b + Math.sin(a) * r * H.b * 0.9, (0.9 + 1.4 * rnd(seed + 77, i)) * u, i % 3 ? "#a8824f" : "#7d5b36");
    }
  });
  if (F.puff > 0.05) for (const s of [-1, 1]) p.arc(300 + s * 0.68 * H.a, hc + 0.42 * H.b, 0.16 * H.a, 0.12 * H.b, s > 0 ? 200 : -20, s > 0 ? 290 : 70, 1.6 * u * clamp(F.puff, 0, 1));
  const fxs = 300 + 7 * u * facing;
  if (o.face === "monkey" && !rear) muzzleDraw(hctx, fxs);
  if (!rear) beardDraw(hctx, fxs);
  let browY = 20;
  p.pre = hatPre;
  if (oh.hat && LEGACY_HATS.includes(oh.hat)) {
    hatOnLegacy(p, oh, hp, H, 300, hc, light, seed, facing, false);
    if (oh.hat !== "hair" && oh.hat !== "bonnet" && oh.hat !== "cap") browY = 17;
  }
  const hf = headFront(hctxH);
  p.pre = null;
  if (hf.brim) browY = hf.brow;
  if (!rear) {
    const ex = faceFront(p, hctx, R, { o, skin, stout: o.build === "stout" || o.build === "big", brow: browY, bow: L.bow });
    faceMarks(hctx, ex, ex);
  }
  p.warp = null; hide();
  // ---- arms over the head (facepalm, flute, lifted lamp, coin beside the face) ----
  p.rot = bodyRot;
  if (!rear) for (const a of L.arms) if (a.layer === "over") { drawArmStroke(p, o, a, armCol, u); drawHand(p, a, u, light, showFx, sleeve); }
  p.rot = null;
  if (opts.base === "lotus") baseDraw(p, "lotus", 300, sole, W, HH, u, light, thick, ow, false);
  if (opts.base === "gaddi") baseDraw(p, "gaddi", 300, sole, W, HH, u, light, thick, ow, false);
  void expr; p.g = g0;
};

/** just the hat / turban of an outfit, centred where its head centre would be (x, y), scaled k, rotated ang (deg):
 *  for a hat flying off (scenes stage it as an effect card; the character draws with FrontOpts.hatOff) */
export const drawHat = (p: Pen, o: Outfit, x: number, y: number, k = 1, ang = 0, light = DEF_LIGHT, seed = 1) => {
  const Bd = BUILD[o.build ?? "adult"], H = headBlob(seed, Bd.a * (o.scale ?? 1), 0), W = 2 * H.a, HH = 2 * H.b, u = W / 100;
  const g = p.g;
  g.save(); g.translate(x, y); g.rotate(rad(ang)); g.scale(k, k); g.translate(-300, -300);
  const oh: Outfit = { ...o, hairK: undefined, hair: undefined, beard: undefined, moustache: undefined, halo: undefined, horns: undefined, face: undefined, pallu: undefined };
  const hp = blobPts(300, 300, H), thick = thickAngle(light), ow = 5 * u;
  const hctx: HeadCtx = { p, o: oh, H, hp, cx: 300, hc: 300, W, HH, u, crown: 300 - H.b, chin: 300 + H.b, light, thick, ow, facing: 0, profile: false, seed, skin: oh.skin ?? SKIN };
  hatBehindLegacy(p, oh, H, 300, 300, light, thick, ow, false);
  headBehind(hctx);
  if (oh.hat && LEGACY_HATS.includes(oh.hat)) hatOnLegacy(p, oh, hp, H, 300, 300, light, seed, 0, false);
  headFront(hctx);
  g.restore();
};

/** riding: the coat / robe / dhoti falls in two flaps over the thighs, down the horse's flanks to the knees (trousers
 *  show as the leg strokes) */
const rideFlaps = (c: BodyCtx, legs: Leg[]) => {
  const { p, o, HH, light, thick, ow } = c;
  const coat = o.top === "angarkha" || o.top === "robe" || o.top === "kurta" || o.top === "kameez" || o.top === "frock" || o.top === "kediyu";
  const robe = o.lower === "robe" || o.lower === "saree" || o.lower === "dhoti" || o.lower === "longdhoti" || o.lower === "skirt" || o.lower === "salwar" || o.lower === "nauvari";
  const col = coat ? o.jacket : robe ? (o.lowerCol ?? o.dress ?? o.pants) : null;
  if (!col) return;
  for (const lg of legs) {
    const sd = Math.sign(lg.knee[0] - 300) || 1, hipY = lg.hip[1], kn = lg.knee, long = robe && (o.lower === "robe" || o.lower === "saree" || o.lower === "longdhoti") ? 0.18 * HH : 0.06 * HH;
    const sk = spline([[300 + sd * 0.04 * HH, hipY - 0.2 * HH], [300 + sd * 0.34 * HH, hipY - 0.1 * HH], [kn[0] + sd * 0.08 * HH, kn[1] + 0.04 * HH], [kn[0] + sd * 0.02 * HH, kn[1] + long + 0.1 * HH],
      [kn[0] - sd * 0.1 * HH, kn[1] + long + 0.06 * HH], [300 + sd * 0.04 * HH, hipY + 0.06 * HH]], 4, true);
    p.gradFill(sk, col, shadowOf(col), light, 0.25);
    const edge = o.trim ?? o.border;
    if (edge && edge !== col) p.clip(sk, () => p.stroke([[kn[0] - sd * 0.2 * HH, kn[1] + long + 0.06 * HH], [kn[0] + sd * 0.14 * HH, kn[1] + long + 0.1 * HH]], 0.05 * HH, edge));
    p.inkRing(sk, ow * 0.85, thick, 0.4);
  }
};
/** squatting: the thighs as two cloth (or skin) bands from the hips up to the knees, over the shins */
const squatThighs = (c: BodyCtx, legs: Leg[]) => {
  const { p, o, W, u, light, thick } = c;
  const col = o.lower && o.lower !== "pants" ? (o.lowerCol ?? o.pants) : o.pants;
  for (const lg of legs) {
    const s = Math.sign(lg.knee[0] - 300) || 1, mid: P2 = [lg.hip[0] + (lg.knee[0] - lg.hip[0]) * 0.55, lg.hip[1] + (lg.knee[1] - lg.hip[1]) * 0.75 + 4 * u];
    const pts = curve(lg.hip, mid, [lg.knee[0] + s * 2 * u, lg.knee[1]], 10);
    p.band(pts, col, 0.19 * W, 1.2 * u, "round");
    p.stroke(curve([lg.hip[0], lg.hip[1] + 5 * u], [mid[0], mid[1] + 6 * u], [lg.knee[0], lg.knee[1] + 7 * u], 8), 1.1 * u, shadowOf(col));
  }
  void light; void thick;
};
/** a robe / saree spread on the floor in front of a seated figure (sitting on the heels, cross-legged) */
const robeLap = (c: BodyCtx, col: string, border?: string) => {
  const { p, W, HH, u, light, thick, ow, tcx, hipY, sole } = c;
  const top = hipY - 0.1 * HH, bot = sole - 0.015 * HH, wl = 0.62 * W;
  const pts: P2[] = [[tcx + 0.28 * W, top], [tcx + wl, bot - 0.14 * HH], [tcx + wl * 0.96, bot - 0.01 * HH], [tcx + 0.3 * W, bot], [tcx, bot - 0.025 * HH],
    [tcx - 0.3 * W, bot], [tcx - wl * 0.96, bot - 0.01 * HH], [tcx - wl, bot - 0.14 * HH], [tcx - 0.28 * W, top]];
  const sp = spline(pts, 5, true);
  p.gradFill(sp, col, shadowOf(col), light, 0.25);
  p.clip(sp, () => {
    const dk = mul(col, [0.72, 0.7, 0.78]);
    for (const s of [-1, 1]) p.stroke(curve([tcx + s * 0.08 * W, top + 0.08 * HH], [tcx + s * 0.32 * W, bot - 0.12 * HH], [tcx + s * 0.52 * W, bot - 0.06 * HH], 8), 1.3 * u, dk);
    if (border) p.stroke([[tcx - wl, bot - 0.025 * HH], [tcx + wl, bot - 0.025 * HH]], 0.05 * HH, border);
  });
  p.inkRing(sp, ow * 0.9, thick, 0.4);
};

/** chest jewellery / thread on a saree or robe (the bell has no torso bean) */
const torsoDetailsMin = (c: BodyCtx) => {
  const o = c.o, keep = { top: o.top };
  const tmp: Outfit = { ...o, top: "bare", jacket: o.jacket };
  torsoDetails({ ...c, o: tmp });
  void keep;
};

// =====================================================================================================================
// SIDE VIEW
// =====================================================================================================================
/** two-bone leg, knee bending forward (+x) */
const ik = (hip: P2, ank: P2, l1: number, l2: number): P2 => {
  const dx = ank[0] - hip[0], dy = ank[1] - hip[1], d = clamp(Math.hypot(dx, dy), 1, l1 + l2 - 0.01);
  const A = Math.acos(clamp((l1 * l1 + d * d - l2 * l2) / (2 * l1 * d), -1, 1)), k = Math.atan2(dy, dx) - A;
  return [hip[0] + l1 * Math.cos(k), hip[1] + l1 * Math.sin(k)];
};

/** MOTION (rockets): the profile body's costume hook, for CAST to register from dress.ts (none registered = the generic
 *  profile coat, unchanged). "torso" runs inside the torso clip after the fill (return true to skip the generic belt,
 *  sash and buttons); "over" after the torso outline and skirt (kilt, cloak, crossbelts over the edge). Same drawing
 *  frame as the body (the lean is applied); knees / ankles are the leg joints (near leg last) */
export type SideCtx = { p: Pen; o: Outfit; W: number; HH: number; u: number; light: number; thick: number; ow: number; seed: number; skin: string;
  tcx: number; T: Blob; tp: P2[]; chin: number; torsoBot: number; hipY: number; sole: number; knees: P2[]; ankles: P2[]; mode: string; lean: number };
export type SideDress = (stage: "torso" | "over", c: SideCtx) => boolean | void;
let SIDE_DRESS: SideDress | null = null;
export const registerSideDress = (f: SideDress | null) => { SIDE_DRESS = f; };
/** hip height of the seated kid in `swing` mode (design units); swingKid seats the torso bottom on the plank */
const SWING_HIP = 733;
/** the side-view kneeling bow is drawn shifted back by this many head widths so the bowed head stays on the card */
const KNEEL_SHIFT = 0.32;

/** side view facing screen-right; march footfalls land at phase 0 (near foot) and 0.5 (far foot), like the front view.
 *  The stance foot is planted: it slides back at exactly the walking speed while the hip rises and falls over it. */
export type SideHands = { near: P2; far?: P2; flame?: P2; tip?: P2 };
/** side view facing screen-right (see below); returns where the near / far hands and a held flame end up (design units) */
export const bodySide = (p: Pen, o: Outfit, opts: SideOpts): SideHands => {
  const { phase = 0, expr = "neutral", blink = false, stomp = 1, pose = 0, stride = 1, light = DEF_LIGHT, seed = 1, showFx = false } = opts;
  const walk = opts.mode === "walk", mode = walk ? "march" : opts.mode ?? "march", only = opts.headOnly, g1 = p.g;
  if (only) p.g = NULLG;
  const Bd = BUILD[o.build ?? "adult"], skin = o.skin ?? SKIN, two = Math.PI * 2, lid = lidOf(blink);
  const H: Blob = { ...headBlob(seed, Bd.a * (o.scale ?? 1), 1), asym: 0.12, rot: rad(3 + 3 * (rnd(seed, 7) - 0.5)) };
  const W = 2 * H.a, HH = 2 * H.b, u = W / 100, sole = 975, ankY = sole - 4 * u;
  const thick = thickAngle(light), ow = 5 * u;
  const legLen = (Bd.legs + 0.12) * HH - 4 * u, l1 = legLen / 2, l2 = legLen / 2;
  const nearCol = mix(o.pants, INK, 0.55), farCol = mix(o.pants, INK, 0.75), footCol = o.boots;
  const kneel = mode === "kneel", ride = opts.mode === "ride", bell = isBell(o) && !kneel && !ride;
  // the kneeling bow reaches forward: draw it shifted back so it stays inside the card
  if (kneel) { p.g.save(); p.g.translate(-KNEEL_SHIFT * W, 0); }
  type LegS = { ank: P2; pitch: number; near: boolean };
  type LegSet = { legs: LegS[]; hipY: number; lean: number; nearFwd: number; bow: number; kneeK: P2 };
  /** the legs, hip height and body lean of a profile mode (MOTION, Birbal: a function, so that a mode change can blend
   *  them; the numbers are the same as before) */
  const legSet = (om: SideOpts["mode"], kq: number | undefined, armQ: SideOpts["arm"], poseQ: number | undefined): LegSet => {
    const walk = om === "walk", mode = walk ? "march" : om ?? "march", kneel = mode === "kneel", ride = om === "ride", pose = poseQ ?? 0;
    const legs: LegS[] = [];
    let hipY = ankY - legLen * 0.995, lean = 0, nearFwd = 0, bow = 0;
    let kneeK: P2 = [0, 0];
    if (mode === "march") {
      // long garments take short steps (the feet stay under the hem)
      const S = 370 * stride * (bell ? 0.4 : 1), liftH = Math.max(bell ? 12 : 22, (40 + 70 * ((walk ? 0.55 : stomp) - 1)) * (bell ? 0.45 : 1));
      const st = (ph: number) => {
        const c = (((phase + ph) % 1) + 1) % 1;
        if (c < 0.5) { const s = c / 0.5; return { x: S / 2 - S * s, h: 0, stance: true, s }; }
        const s = (c - 0.5) / 0.5;
        return { x: -S / 2 + S * s - (S / Math.PI) * Math.sin(2 * Math.PI * s), h: liftH * Math.sin(Math.PI * s), stance: false, s };
      };
      const nL = st(0), fL = st(0.5), stance = nL.stance ? nL : fL;
      const Leff = legLen * (1 - 0.035 * Math.sin(Math.PI * stance.s));
      hipY = ankY - Math.sqrt(Math.max(1, Leff * Leff - stance.x * stance.x));
      for (const [L, near] of [[fL, false], [nL, true]] as const)
        legs.push({ ank: [300 + L.x, ankY - L.h], pitch: L.stance ? 0 : rad(35 * Math.sin(Math.PI * L.s) * (1 - 1.6 * L.s)), near });
      lean = walk ? 2 + 1.5 * Math.cos(2 * two * phase) : 4 + 3 * Math.cos(2 * two * phase);
      nearFwd = nL.x / (S / 2);
    } else if (mode === "push") {
      hipY = ankY - 0.87 * legLen;
      legs.push({ ank: [300 - 0.5 * legLen, ankY], pitch: rad(-8), near: false }, { ank: [300 + 0.32 * legLen, ankY], pitch: 0, near: true });
      lean = 14 * pose;
    } else if (mode === "swing") {
      hipY = SWING_HIP;
      const a = rad(60 * pose);
      for (const [dx, near] of [[-6, false], [0, true]] as const) {
        const knee: P2 = [300 + l1 * 0.98 + dx * u, hipY + 6 * u];
        legs.push({ ank: [knee[0] + l2 * Math.sin(a), knee[1] + l2 * Math.cos(a)], pitch: -a * 0.5, near });
      }
    } else if (ride) {
      // astride, seen from the side: the near thigh forward along the saddle, the shin down to the stirrup (the far leg is
      // behind the horse); the hips keep the standing height (animals.ts seats them on the saddle point)
      legs.push({ ank: [300 + 0.36 * HH, hipY + 0.6 * HH], pitch: rad(22), near: true });
      lean = 4;
    } else if (om === "stoop") {
      // MOTION (rockets): stooping low to fire a rocket (Home's watercolour): feet apart, the near foot forward, knees bent,
      // the upper body pitched forward (pose 0..1 = how deep; default 1, rising with arm "fire"'s follow-through)
      const rl = clamp((kq ?? 0) / 0.4, 0, 1), dp = clamp(poseQ ?? (armQ === "fire" ? 1 - 0.5 * rl * rl * (3 - 2 * rl) : 1), 0, 1);
      // MOTION (Birbal): arm "dip" goes deeper with its k (the knees bent, the back nearly level: a finger in the water)
      const dq = armQ === "dip" ? sm(clamp(kq ?? 0, 0, 1)) : 0;
      hipY = ankY - legLen * (1 - 0.2 * dp - 0.24 * dq);
      legs.push({ ank: [300 - 0.36 * legLen, ankY], pitch: 0, near: false }, { ank: [300 + 0.3 * legLen, ankY], pitch: 0, near: true });
      lean = 6 + 30 * dp + 14 * dq;
    } else if (kneel) {
      // kneeling, sitting back toward the heels, bowing forward (Bali offering his head): knees down in front, shins back
      bow = clamp(kq ?? 1, 0, 1);
      hipY = sole - 0.5 * HH;
      const dy = sole - 6 * u - hipY, kx = Math.sqrt(Math.max(1, l1 * l1 - dy * dy));
      kneeK = [300 + kx, sole - 6 * u];
      legs.push({ ank: [kneeK[0] - l2 * 0.97 - 8 * u, ankY], pitch: 0, near: false }, { ank: [kneeK[0] - l2 * 0.97, ankY], pitch: 0, near: true });
      lean = 8 + 20 * bow;
    } else if (om === "sit") {
      // CAST-2: sitting cross-legged on a bench or a takht (the front view's "sit"; the card stands on the seat): the hips
      // at the front view's height, the knees forward (sitK below), the feet tucked under them
      hipY = sole - 0.2 * HH;
      legs.push({ ank: [300 + 0.2 * legLen, sole - 0.035 * HH], pitch: 0, near: false }, { ank: [300 + 0.3 * legLen, sole - 0.03 * HH], pitch: 0, near: true });
      lean = 3;
    } else {
      legs.push({ ank: [300 - 4 * u, ankY], pitch: 0, near: false }, { ank: [300 + 4 * u, ankY], pitch: 0, near: true });
    }
    return { legs, hipY, lean, nearFwd, bow, kneeK };
  };
  const LS = legSet(opts.mode, opts.k, opts.arm, opts.pose);
  let legs = LS.legs, hipY = LS.hipY, lean = LS.lean, nearFwd = LS.nearFwd;
  const bow = LS.bow, kneeK = LS.kneeK;
  // MOTION (Birbal): a mode change blends the legs, the hips and the lean (a walk that STOPS DEAD in 4 frames, a stoop
  // that straightens), for the modes whose knees are solved: march / walk / stand / stoop / push
  const solved = (m: SideOpts["mode"]) => m === "march" || m === "walk" || m === "stand" || m === "stoop" || m === "push" || m === "sit";
  // CAST-2: how far the knees are folded into the cross-legged sit (1 = mode "sit"; blends with a stand -> sit change)
  let sitW = opts.mode === "sit" ? 1 : 0;
  if (opts.from && opts.mix !== undefined && opts.mix < 1 && opts.from.mode !== undefined && opts.from.mode !== opts.mode && solved(opts.mode) && solved(opts.from.mode)) {
    const L0 = legSet(opts.from.mode, opts.from.k, opts.from.arm, opts.from.pose), tb = easeBack(opts.mix, 1.1);
    if (L0.legs.length === legs.length) {
      legs = legs.map((L, i) => ({ ank: lp(L0.legs[i].ank, L.ank, tb), pitch: lr(L0.legs[i].pitch, L.pitch, tb), near: L.near }));
      hipY = lr(L0.hipY, hipY, tb); lean = lr(L0.lean, lean, tb); nearFwd = lr(L0.nearFwd, nearFwd, tb);
      if (opts.mode === "sit") sitW = clamp(tb, 0, 1); else if (opts.from.mode === "sit") sitW = clamp(1 - tb, 0, 1);
    }
  }
  const torsoBot = hipY + 0.12 * HH, chin = torsoBot - Bd.torso * HH, hc = chin - H.b, crown = hc - H.b, hip: P2 = [300, hipY];
  p.rot = null;
  const knees: P2[] = [];
  for (const L of legs) {
    let knee: P2;
    if (mode === "swing") knee = [300 + l1 * 0.98 + (L.near ? 0 : -6 * u), hipY + 6 * u];
    else if (kneel) knee = [kneeK[0] + (L.near ? 0 : -8 * u), kneeK[1]];
    else if (ride) knee = [300 + 0.46 * HH, hipY + 0.1 * HH];
    else {
      knee = ik(hip, L.ank, l1, l2);
      if (sitW > 0) knee = lp(knee, [300 + 0.92 * l1 + (L.near ? 0 : -6 * u), sole - 0.09 * HH - (L.near ? 0 : 3 * u)], sitW);
    }
    knees.push(knee);
    const hp0: P2 = [300 + (L.near ? 0 : -5 * u), hipY], col = L.near ? nearCol : farCol;
    if (!bell) p.stroke([hp0, knee, L.ank], 5.8 * u, col);
    else p.stroke([[L.ank[0], Math.min(L.ank[1], sole - 0.3 * HH)], L.ank], 5.8 * u, col);
    const c = Math.cos(L.pitch), s = Math.sin(L.pitch), fc = L.near ? footCol : footCol === INK ? INK : shade(footCol, 0.82);
    if (sitW > 0.5) footStroke(p, [L.ank[0] - 2 * u, L.ank[1]], [L.ank[0] + 9 * u, L.ank[1] + 1.5 * u], 7.5 * u, fc);
    else if (kneel) footStroke(p, [L.ank[0] + 2 * u, L.ank[1]], [L.ank[0] - 14 * u, L.ank[1] + 0.5 * u], 7.5 * u, fc);
    else footStroke(p, [L.ank[0] - 3 * u * c, L.ank[1] - 3 * u * s], [L.ank[0] + 13 * u * c, L.ank[1] + 13 * u * s + 0.5 * u], 7.5 * u, fc);
  }
  const garment = o.lowerCol ?? (o.top === "angarkha" || o.top === "kediyu" ? o.jacket : o.pants);
  if (kneel || (sitW > 0.5 && !bell && !!o.lower && o.lower !== "pants" && o.lower !== "churidar")) {
    // the robe / dhoti over the folded legs: a lap from the waist along the thighs to the knee (CAST-2: also the
    // cross-legged sit, its knee the near one)
    const col = o.lower === "robe" ? (o.lowerCol ?? o.jacket) : o.top === "angarkha" || o.dress ? o.jacket : garment;
    const kneeK: P2 = kneel ? LS.kneeK : [knees[knees.length - 1][0] + 0.04 * W, knees[knees.length - 1][1] + 2 * u];
    const lap = spline([[300 - 0.32 * W, hipY - 0.2 * HH], [300 + 0.22 * W, hipY - 0.22 * HH], [kneeK[0] + 0.1 * W, kneeK[1] - 0.16 * HH], [kneeK[0] + 0.08 * W, sole], [300 - 0.4 * W, sole], [300 - 0.42 * W, hipY + 0.12 * HH]], 5, true);
    p.gradFill(lap, col, shadowOf(col), light, 0.2);
    const edge = o.trim ?? o.border;
    p.clip(lap, () => { if (edge) p.stroke([[300 - 0.5 * W, sole - 0.03 * HH], [kneeK[0] + 0.2 * W, sole - 0.03 * HH]], 0.06 * HH, edge); p.stroke(curve([300 - 0.1 * W, hipY], [300 + 0.3 * W, hipY + 0.2 * HH], [kneeK[0], sole - 0.05 * HH], 8), 1.3 * u, mul(col, [0.72, 0.72, 0.8])); });
    p.inkRing(lap, ow * 0.9, thick, 0.4);
  } else if (ride) {
    // the coat / robe / dhoti over the near thigh, down to the knee
    const coat = o.top === "angarkha" || o.top === "robe" || o.top === "kurta" || o.top === "kameez";
    const col = coat ? o.jacket : o.lower && o.lower !== "pants" && o.lower !== "churidar" ? (o.lowerCol ?? o.pants) : null;
    if (col) {
      const kn = knees[0] ?? [300 + 0.46 * HH, hipY + 0.1 * HH] as P2;
      const lap = spline([[300 - 0.3 * W, hipY - 0.24 * HH], [300 + 0.2 * W, hipY - 0.22 * HH], [kn[0] + 0.1 * W, kn[1] - 0.06 * HH], [kn[0] + 0.08 * W, kn[1] + 0.14 * HH],
        [kn[0] - 0.12 * W, kn[1] + 0.12 * HH], [300 - 0.34 * W, hipY + 0.16 * HH]], 5, true);
      p.gradFill(lap, col, shadowOf(col), light, 0.2);
      const edge = o.trim ?? o.border;
      if (edge && edge !== col) p.clip(lap, () => p.stroke([[300 - 0.4 * W, hipY + 0.14 * HH], [kn[0] + 0.12 * W, kn[1] + 0.12 * HH]], 0.05 * HH, edge));
      p.inkRing(lap, ow * 0.9, thick, 0.4);
    }
  } else if (!bell && o.lower && o.lower !== "pants" && o.lower !== "churidar") {
    // lower garment around the legs (dhoti / long dhoti / shorts / nauvari / salwar): a skirt that follows both knees
    const col = o.lowerCol ?? o.pants;
    const hemK = o.lower === "shorts" ? 0.55 : o.lower === "langot" ? 0.25 : o.lower === "longdhoti" || o.lower === "salwar" ? 0.97 : o.lower === "nauvari" ? 0.85 : 0.78;
    const pts: P2[] = [[300 - 0.3 * W, torsoBot - 0.25 * HH], [300 + 0.34 * W, torsoBot - 0.25 * HH]];
    const fr = legs.map((L, i) => { const kn = knees[i]; return hemK <= 0.5 ? lerp2(hip, kn, hemK * 2) : lerp2(kn, L.ank, (hemK - 0.5) * 2); });
    const xs = fr.map((q) => q[0]), maxX = Math.max(...xs), minX = Math.min(...xs), hy = Math.max(...fr.map((q) => q[1]));
    pts.push([maxX + 0.13 * W, hy - 0.2 * HH], [maxX + 0.1 * W, hy], [minX - 0.1 * W, hy + 0.01 * HH], [minX - 0.14 * W, hy - 0.2 * HH]);
    const sp = spline(pts, 5, true);
    p.gradFill(sp, col, shadowOf(col), light, 0.2);
    p.clip(sp, () => { if (o.border) p.stroke([[minX - 0.2 * W, hy - 0.01 * HH], [maxX + 0.2 * W, hy - 0.01 * HH]], 0.06 * HH, o.border); p.stroke(curve([300, torsoBot - 0.1 * HH], [300 + 0.05 * W, (torsoBot + hy) / 2], [300 - 0.02 * W, hy], 8), 1.3 * u, mul(col, [0.72, 0.72, 0.8])); });
    p.inkRing(sp, ow * 0.9, thick, 0.4);
  }
  // CAST-2: the cough jerks the shoulders forward; the splutter doubles him over
  if (opts.arm === "cough" || opts.arm === "splutter") {
    const j = qJerk((((opts.k ?? 0) % 1) + 1) % 1);
    lean += (opts.arm === "splutter" ? 12 : 2) + 4 * j;
  }
  // ---- upper body leans about the hip ----
  p.rot = lean ? [rad(lean), 300, hipY] : null;
  const fl = (o.top === "kurta" || o.top === "kameez") && !kneel;
  // CAST-2: a seated kurta stops at the seat (it would hang through the bench)
  const tBot = fl ? Math.min(torsoBot + 0.42 * HH, Math.max(torsoBot + 0.1 * HH, sole - 0.04 * HH)) : torsoBot;
  const T: Blob = { a: (o.build === "stout" || o.build === "big" ? 0.36 : 0.31) * W * (txB(o).wide ?? 1), b: 0.5 * (tBot - (chin - 0.25 * HH)), nTop: 2.2, nBot: fl ? 3.2 : 2.5, egg: fl ? 0.22 : 0.1, asym: 0.06,
    rot: 0, noise: 0.006, seed: seed + 7 };
  const tcx = 300 + 2 * u, tcy = tBot - T.b, tp = blobPts(tcx, tcy, T);
  const bare = o.top === "bare";
  const sleeve = bare ? skin : o.lower === "saree" || o.lower === "nauvari" ? (o.blouse ?? o.jacket) : o.jacket;
  const armCol = mix(sleeve, INK, 0.5), farArm = mix(sleeve, INK, 0.68);
  const S: P2 = [tcx + 0.05 * T.a, chin + 0.14 * HH], aLen = 0.95 * HH;
  const swingArm = (ang: number): [P2, P2, P2] => {
    const e: P2 = [S[0] + Math.sin(ang) * aLen * 0.5, S[1] + Math.cos(ang) * aLen * 0.5], a2 = ang + rad(16) * Math.sign(ang || 1);
    return [S, e, [e[0] + Math.sin(a2) * aLen * 0.5, e[1] + Math.cos(a2) * aLen * 0.5]];
  };
  const rifle = !!o.rifle && (mode === "march" || mode === "stand");
  const B0: P2 = [tcx + 0.72 * T.a, chin + 0.58 * HH], B1: P2 = [tcx - 0.95 * T.a - 22 * u, crown - 0.4 * HH];
  /** near / far arms of an arm mode (the current one and, while blending, the one being left) */
  type SHand = "dot" | "join" | "index" | "flat" | "cup1" | "fist" | "none";
  const armsFor = (armK: SideOpts["arm"], kk: number, holdK: Held | null | undefined) => {
  let near: [P2, P2, P2], far: [P2, P2, P2] | null;
  let nearHeld: Held | null = null, nearHand: SHand = "dot", nearAng: number | undefined;
  // MOTION (Birbal): the finger / flat-hand angle (canvas degrees, body frame), the far hand, a turn of the held prop
  // about the hand (degrees), and the head pitch the arm brings (degrees, + = chin down)
  let nearFa: number | undefined, farHand: SHand = "dot", nearRot = 0, headA = 0;
  /** an arm whose hand goes to Hd, the elbow solved below the line */
  const armS = (Hd: P2, bend = 0): [P2, P2, P2] => {
    const d = Math.hypot(Hd[0] - S[0], Hd[1] - S[1]), mx = aLen * 0.985, H2: P2 = d > mx ? [S[0] + ((Hd[0] - S[0]) * mx) / d, S[1] + ((Hd[1] - S[1]) * mx) / d] : Hd;
    return [S, ik2(S, H2, aLen * 0.5, aLen * 0.5, bend), H2];
  };
  const hang = (): [P2, P2, P2] => (mode === "march" ? swingArm(rad(30) * nearFwd) : swingArm(0));
  if (mode === "swing") { near = [S, [S[0] + 12 * u, S[1] - 0.16 * HH], [300 + 6 * u, chin - 0.3 * HH]]; far = [S, [S[0] + 8 * u, S[1] - 0.18 * HH], [300 + 2 * u, chin - 0.36 * HH]]; }
  else if (armK === "shoulder") {
    // MOTION: a staff sloped on the near shoulder (marching in profile): the hand grips it in front of the chest; o.ang
    // points from the grip up-back over the shoulder to the PENNANT (CAST rocketStaff), the iron head down in front
    const Hd: P2 = [S[0] + 0.17 * HH, S[1] + 0.2 * HH];
    near = [S, [S[0] + 0.02 * HH, S[1] + 0.3 * HH], Hd];
    far = mode === "march" ? swingArm(rad(30) * nearFwd) : swingArm(0);
    nearHeld = holdK ?? null; nearAng = angTo(1, S[0] - Hd[0], S[1] - Hd[1]);
  } else if (armK === "fire") {
    // MOTION: the staff held low in front, both hands on it near the head end (mode "stoop"): o.ang points down-forward to
    // the head end, the bamboo trails up behind; kk 0 = aim .. 1 = released (the hands spring up)
    const r = clamp(kk / 0.4, 0, 1), rr = r * r * (3 - 2 * r);
    const Hd: P2 = [S[0] + lr(0.42, 0.5, rr) * HH, S[1] + lr(0.36, 0.02, rr) * HH], F2: P2 = [S[0] + lr(0.16, 0.3, rr) * HH, S[1] + lr(0.3, 0.06, rr) * HH];
    near = [S, [S[0] + 0.2 * HH, S[1] + lr(0.3, 0.16, rr) * HH], Hd];
    far = [S, [S[0] + 0.06 * HH, S[1] + 0.26 * HH], F2];
    nearHeld = holdK ?? null; nearAng = 24;
  }
  // ---------------- MOTION (Birbal's Khichdi) ----------------
  else if (armK === "dip") {
    // one finger down into the water in front: kk 0 = the hand at the chest .. 1 = the arm plumb (whatever the stoop),
    // the finger out; the far hand on its knee. With mode "stoop" the same k bends him right down (legSet above)
    const e = sm(clamp(kk, 0, 1)), dn = rad(lean + 24);
    near = armS(lp([S[0] + 0.2 * HH, S[1] + 0.32 * HH], [S[0] + Math.sin(dn) * aLen * 0.97, S[1] + Math.cos(dn) * aLen * 0.97], e));
    far = armS([S[0] + (0.06 + 0.1 * e) * HH, S[1] + 0.58 * HH], -1);
    nearHand = "index"; nearFa = 90 - lean; headA = -12 * e;
  } else if (armK === "tuck") {
    // the cold hand tucked under the other arm, both arms clamped across the chest; kk = a tremble cycle
    const tr = Math.sin(kk * two * 3) * 1.2 * u;
    near = [S, [S[0] - 0.1 * HH, S[1] + 0.36 * HH + tr], [tcx + 0.62 * T.a, S[1] + 0.2 * HH]];
    far = [S, [S[0] + 0.12 * HH, S[1] + 0.34 * HH], [tcx + 0.92 * T.a, S[1] + 0.3 * HH - tr]];
    nearHand = "none"; headA = 4;
  } else if (armK === "out") {
    // the hand held out in front, the palm up (toward the casket)
    near = armS([S[0] + 0.66 * HH, S[1] + 0.24 * HH]); far = hang(); nearHand = "flat"; nearFa = -8;
  } else if (armK === "cup") {
    // one cupped palm raised in front (to catch a falling spark); kk = a small bob. kit.tipWorld() gives the palm
    near = armS([S[0] + 0.5 * HH, S[1] + 0.04 * HH - 3 * u * Math.sin(kk * two)]); far = hang(); nearHand = "cup1";
  } else if (armK === "salute") {
    // the court salute: the flat palm to the forehead, the head bent (the near arm of a man facing right is his right)
    const hx0 = 300 + 4 * u, ht = (opts.headTilt ?? 0) + 11 * clamp(opts.nod ?? 0, -1.2, 1.2) + 13;
    near = armS(rotAbout([hx0 + 0.86 * H.a, hc - 0.28 * H.b], rad(ht), [hx0, chin])); far = hang();
    nearHand = "flat"; nearFa = -58 + ht; headA = 13;
  } else if (armK === "aim") {
    // point: the finger (or the held prop: the fan) along kk TURNS in the card's own facing: 0 = ahead, -0.25 = straight
    // up, 0.25 = down, 0.5 = behind. A raised arm goes up in FRONT of the face (the finger still points true)
    const a = kk * two - rad(lean), d: P2 = [Math.cos(a), Math.sin(a)], up = Math.max(0, -d[1]), ax = d[0] + 1.5 * up, al = Math.hypot(ax, d[1]) || 1, ad: P2 = [ax / al, d[1] / al];
    near = [S, [S[0] + ad[0] * aLen * 0.47 - ad[1] * 0.05 * HH, S[1] + ad[1] * aLen * 0.47 + ad[0] * 0.05 * HH], [S[0] + ad[0] * aLen * 0.93, S[1] + ad[1] * aLen * 0.93]];
    far = hang();
    nearHeld = holdK ?? null; nearAng = (a * 180) / Math.PI; nearHand = holdK ? "dot" : "index"; nearFa = (a * 180) / Math.PI;
  } else if (armK === "stir") {
    // the stirring mime in profile: both fists on an invisible ladle, round a pot in front (seen edge on: the hands go
    // out and back, a little up and down); kk = turns, opts.amp = the size
    const th = kk * two, am = clamp(opts.amp ?? 1, 0, 2), c: P2 = [S[0] + 0.4 * HH + 0.15 * HH * am * Math.cos(th), S[1] + 0.36 * HH + 0.035 * HH * am * Math.sin(th)];
    near = armS([c[0], c[1] - 7 * u]); far = armS([c[0] - 2 * u, c[1] + 7 * u]); nearHand = "fist"; farHand = "fist"; headA = 4;
  } else if (armK === "toast") {
    // both palms held out to a fire in front; kk = a slow warming cycle
    const w2 = Math.sin(kk * two);
    near = armS([S[0] + 0.6 * HH, S[1] + 0.3 * HH - 2.5 * u * w2]); far = armS([S[0] + 0.55 * HH, S[1] + 0.14 * HH + 2.5 * u * w2]);
    nearHand = "flat"; farHand = "flat"; nearFa = -74;
  } else if (armK === "give") {
    // both hands hold a small heavy thing (hold: "casket@1") out in front: kk 0 = held close .. 1 = held out and tipped
    // away (the giver); a taker holds it at kk ~0.2 and sags (Act lean / hop / squash)
    const e = sm(clamp(kk, 0, 1)), Hd: P2 = [S[0] + lr(0.3, 0.66, e) * HH, S[1] + lr(0.34, 0.3, e) * HH];
    near = armS(Hd); far = armS([Hd[0] + 0.06 * HH, Hd[1] - 0.02 * HH]);
    nearHeld = holdK ?? null; nearRot = 28 * e;
  }
  // ---------------- CAST-2 (The Queen Had a Moustache) ----------------
  else if (armK === "carry") {
    // both hands hold a flat thing (hold: "cushion" with len ~14) level in front of the chest; kk = a slow bob
    const Hd: P2 = [S[0] + 0.34 * HH, S[1] + 0.3 * HH + 1.5 * u * Math.sin(kk * two)];
    near = armS([Hd[0] + 5 * u, Hd[1] + 2 * u], 0); far = armS([Hd[0] - 9 * u, Hd[1] + 1 * u], 0);
    nearHeld = holdK ?? null; nearAng = 0;
  } else if (armK === "hideBack") {
    // both hands behind the back, the held thing (hold) sticking out behind him, hidden from whoever is in front
    const Hd: P2 = [tcx - T.a - 3 * u, torsoBot - 0.1 * HH];
    near = armS(Hd, -1); far = armS([Hd[0] + 5 * u, Hd[1] - 2 * u], -1);
    nearHeld = holdK ?? null; nearAng = 0;
  } else if (armK === "cough" || armK === "splutter") {
    // a fist to the mouth, the shoulders jerking (qJerk on kk: one fit per k cycle); splutter also doubles him over
    // (the lean added above) and the far hand braces on the knee
    const j = qJerk(((kk % 1) + 1) % 1), hx0 = 300 + 4 * u;
    headA = (armK === "splutter" ? 8 : 4) + 6 * j;
    const ht = (opts.headTilt ?? 0) + 11 * clamp(opts.nod ?? 0, -1.2, 1.2) + headA;
    near = armS(rotAbout([hx0 + 0.95 * H.a, hc + 0.5 * H.b + 2 * u * j], rad(ht), [hx0, chin])); nearHand = "fist";
    far = armK === "splutter" ? armS([S[0] + 0.32 * HH, S[1] + 0.56 * HH], 1) : hang();
  }
  else if (ride && !armK) {
    // hands forward and low on the reins
    near = [S, [S[0] + 0.12 * HH, S[1] + 0.36 * HH], [S[0] + 0.42 * HH, S[1] + 0.34 * HH]];
    far = [S, [S[0] + 0.1 * HH, S[1] + 0.34 * HH], [S[0] + 0.38 * HH, S[1] + 0.3 * HH]];
  }
  else if (mode === "push") {
    const reach = 0.55 * HH + 0.45 * HH * pose;
    let hN: P2 = [S[0] + reach, S[1] + 0.06 * HH];
    if (opts.hand) {
      const th = -rad(lean), dx = opts.hand[0] - 300, dy = opts.hand[1] - hipY;
      const tg: P2 = [300 + dx * Math.cos(th) - dy * Math.sin(th), hipY + dx * Math.sin(th) + dy * Math.cos(th)];
      hN = [hN[0] + (tg[0] - hN[0]) * pose, hN[1] + (tg[1] - hN[1]) * pose];
    }
    near = [S, [(S[0] + hN[0]) / 2, (S[1] + hN[1]) / 2 + 0.06 * HH], hN];
    far = [S, [(S[0] + hN[0]) / 2 - 4 * u, (S[1] + hN[1]) / 2 - 0.02 * HH], [hN[0] - 6 * u, hN[1] - 0.08 * HH]];
  } else if (kneel) {
    // hands folded in front of the chest, offering
    near = [S, [S[0] + 0.06 * HH, S[1] + 0.36 * HH], [S[0] + 0.3 * HH, S[1] + 0.18 * HH]];
    far = [S, [S[0] + 0.04 * HH, S[1] + 0.34 * HH], [S[0] + 0.28 * HH, S[1] + 0.17 * HH]];
    nearHand = "join";
  } else if (rifle) { near = [S, [S[0] - 4 * u, S[1] + 0.42 * HH], B0]; far = mode === "march" ? swingArm(rad(30) * nearFwd) : swingArm(0); }
  else if (armK === "tassel") {
    near = [S, [S[0] + 0.26 * HH, S[1] + 0.02 * HH], [S[0] + 0.5 * HH, S[1] - 0.24 * HH]];
    far = mode === "march" ? swingArm(rad(30) * nearFwd) : swingArm(0);
    nearHeld = holdK === null ? null : "tassel";
  } else if (armK === "hold") {
    near = [S, [S[0] + 0.05 * HH, S[1] + 0.42 * HH], [S[0] + 0.3 * HH, S[1] + 0.3 * HH]];
    far = [S, [S[0] + 0.02 * HH, S[1] + 0.4 * HH], [S[0] + 0.26 * HH, S[1] + 0.32 * HH]];
    nearHeld = holdK ?? null;
  } else if (armK === "namaste") {
    near = [S, [S[0] + 0.06 * HH, S[1] + 0.38 * HH], [S[0] + 0.3 * HH, S[1] + 0.2 * HH]];
    far = [S, [S[0] + 0.04 * HH, S[1] + 0.36 * HH], [S[0] + 0.28 * HH, S[1] + 0.19 * HH]];
    nearHand = "join";
  } else if (armK === "wave") {
    near = [S, [S[0] + 0.44 * HH, S[1] - 0.06 * HH], [S[0] + 0.8 * HH + Math.sin(kk * two) * 6 * u, S[1] - 0.58 * HH]];
    far = mode === "march" ? swingArm(rad(30) * nearFwd) : swingArm(0);
  } else { near = swingArm(rad(-30) * nearFwd); far = mode === "march" ? swingArm(rad(30) * nearFwd) : null; }
  return { near, far, nearHeld, nearHand, nearAng, nearFa, farHand, nearRot, headA };
  };
  const AR = armsFor(opts.arm, opts.k ?? 0, opts.hold);
  let { near, far, nearHeld, nearHand, nearAng, nearFa, farHand, nearRot, headA } = AR;
  if (opts.from && opts.mix !== undefined && opts.mix < 1) {
    // arm-mode blend: interpolate the polylines with a small overshoot, switch props / hands half way
    const A0 = armsFor(opts.from.arm ?? null, opts.from.k ?? 0, opts.from.hold), tb = easeBack(opts.mix, 1.25);
    near = [lp(A0.near[0], AR.near[0], tb), lp(A0.near[1], AR.near[1], tb), lp(A0.near[2], AR.near[2], tb)];
    far = A0.far && AR.far ? [lp(A0.far[0], AR.far[0], tb), lp(A0.far[1], AR.far[1], tb), lp(A0.far[2], AR.far[2], tb)] : opts.mix < 0.5 ? A0.far : AR.far;
    if (opts.mix < 0.5) { nearHeld = A0.nearHeld; nearHand = A0.nearHand; nearAng = A0.nearAng; }
    // MOTION (Birbal): the tipped prop, the head pitch and a finger's angle turn smoothly; hands switch half way
    nearRot = lr(A0.nearRot, AR.nearRot, tb); headA = lr(A0.headA, AR.headA, tb);
    if (A0.nearFa !== undefined && AR.nearFa !== undefined) nearFa = lr(A0.nearFa, AR.nearFa, tb); else if (opts.mix < 0.5) nearFa = A0.nearFa;
    if (opts.mix < 0.5) farHand = A0.farHand;
  }
  // things on the back: tail, bow
  if (o.tail) {
    const X = (k: number) => tcx - T.a - k * u;
    const pts = spline([[tcx - 0.7 * T.a, torsoBot - 0.12 * HH], [X(30), torsoBot + 0.02 * HH], [X(60), chin + 0.4 * HH], [X(58), chin], [X(40), chin - 0.2 * HH], [X(24), chin - 0.1 * HH], [X(32), chin - 0.01 * HH], [X(42), chin - 0.07 * HH]], 6);
    p.stroke(pts, 13 * u, INK); p.stroke(pts, 9.5 * u, o.tail);
  }
  if (o.back === "bow") {
    const b0: P2 = [tcx - 0.9 * T.a, torsoBot + 0.25 * HH], b1: P2 = [tcx - 0.5 * T.a, crown + 0.05 * HH];
    p.band(spline([b0, [tcx - T.a - 26 * u, (b0[1] + b1[1]) / 2], b1], 8), "#c07a34", 5.5 * u, 1 * u, "round");
    p.stroke([b0, b1], 1.2 * u, "#efe6d0");
  }
  if (far) {
    p.stroke(curve(far[0], far[1], far[2]), 5.2 * u, farArm);
    if (farHand === "flat") p.ell(far[2][0] + 1 * u, far[2][1] - 5 * u, 4.2 * u, 9 * u, INK, 0, 0, 360, 10);
    else if (farHand === "fist") p.dot(far[2][0], far[2][1], 6.4 * u);
    else p.dot(far[2][0], far[2][1], 5.5 * u);
  }
  // body: bell (saree / robe) or bean + clothing
  if (bell) {
    const col = o.lowerCol ?? o.dress ?? o.jacket, top = chin - 0.2 * HH, bot = sole - 0.1 * HH;
    const D: Blob = { a: (o.build === "stout" || o.build === "big" ? 0.4 : 0.35) * W, b: 0.5 * (bot - top), nTop: 2.0, nBot: 3.0, egg: 0.25, asym: 0.08, rot: 0, noise: 0.005, seed: seed + 9 };
    const dp = blobPts(tcx - 2 * u, bot - D.b, D);
    p.gradFill(dp, col, shadowOf(col), light, 0.2);
    p.clip(dp, () => {
      if (o.lower === "saree") {
        const bl = o.blouse ?? o.jacket;
        p.gradFill([[tcx - W, top], [tcx + W, top], [tcx + W, chin + 0.45 * HH], [tcx - W, chin + 0.45 * HH]], bl, shadowOf(bl), light);
        if (o.pallu !== "none") {
          const pc = o.palluCol ?? col;
          p.band([[tcx + 0.55 * T.a, chin - 0.12 * HH], [tcx - 0.2 * T.a, chin + 0.6 * HH], [tcx - 0.6 * T.a, chin + 1.2 * HH]], pc, 0.26 * W, 0.8 * u);
          if (o.border) p.stroke([[tcx + 0.55 * T.a + 0.1 * W, chin - 0.1 * HH], [tcx - 0.2 * T.a + 0.1 * W, chin + 0.62 * HH], [tcx - 0.6 * T.a + 0.1 * W, chin + 1.22 * HH]], 0.04 * W, o.border);
        }
      }
      const bc = o.border ?? (o.lower === "saree" ? GOLD : undefined);
      if (bc) { const hem = dp.filter(([, y]) => y > bot - 0.3 * D.b); p.stroke(hem, 0.14 * HH, bc); }
      if (o.pattern === "check") for (let x = tcx - W; x < tcx + W; x += 9 * u) p.stroke([[x, chin + 0.45 * HH], [x, sole]], 1 * u, "#f6efe0");
    });
    p.inkRing(dp, ow, thick);
  } else {
    const tfill = bare ? skin : o.lower === "nauvari" ? (o.lowerCol ?? o.pants) : o.jacket;
    p.gradFill(tp, tfill, bare ? mul(skin, luma(skin) > 0.8 ? [0.9, 0.8, 0.78] : SH_BLUE) : mul(tfill, SH_CLOTH), light);
    const sdc: SideCtx | null = SIDE_DRESS ? { p, o, W, HH, u, light, thick, ow, seed, skin, tcx, T, tp, chin, torsoBot, hipY, sole, knees, ankles: legs.map((L) => L.ank), mode: opts.mode ?? "march", lean } : null;
    p.clip(tp, () => {
      if (sdc && SIDE_DRESS!("torso", sdc)) return;
      if (o.belt) p.band([[tcx - 0.65 * T.a, chin - 0.05 * HH], [tcx + 0.75 * T.a, torsoBot - 0.1 * HH]], o.belt!, 5.5 * u, 1.8 * u);
      if (o.sash && !o.top) p.band([[tcx - 1.3 * T.a, torsoBot - 0.32 * HH], [tcx + 1.3 * T.a, torsoBot - 0.32 * HH]], o.sash, 0.13 * HH, 1.8 * u);
      if (o.waist) p.band([[tcx - 1.3 * T.a, torsoBot - 0.1 * HH], [tcx + 1.3 * T.a, torsoBot - 0.1 * HH]], o.waist, 0.07 * HH, 0.9 * u);
      if (o.lower === "nauvari") {
        const bl = o.blouse ?? o.jacket;
        p.gradFill([[tcx - W, chin - 0.3 * HH], [tcx + W, chin - 0.3 * HH], [tcx + W, chin + 0.45 * HH], [tcx - W, chin + 0.45 * HH]], bl, shadowOf(bl), light);
        p.band([[tcx + 0.6 * T.a, chin - 0.1 * HH], [tcx - 0.5 * T.a, torsoBot]], o.palluCol ?? o.lowerCol ?? o.pants, 0.24 * W, 0.8 * u);
      }
      if (o.thread) p.stroke([[tcx - 0.2 * T.a, chin - 0.05 * HH], [tcx + 0.5 * T.a, torsoBot - 0.1 * HH]], 1.5 * u, "#fff7e2");
      if (o.stole && o.stoleK === "cross") p.band([[tcx + 0.4 * T.a, chin - 0.08 * HH], [tcx - 0.2 * T.a, torsoBot - 0.15 * HH]], o.stole, 0.13 * W, 0.8 * u);
      if (o.necklace === "pearl" || o.necklace === "haar" || o.necklace === "gold3") p.stroke(curve([tcx - 0.3 * T.a, chin], [tcx + 0.55 * T.a, chin + 0.2 * HH], [tcx + 0.8 * T.a, chin + 0.02 * HH], 8), 2.4 * u, o.necklace === "pearl" ? "#fbf6ec" : GOLD);
      if (o.top === "kurta" || o.top === "shirt" || (!o.top && !o.lower && !o.dress)) for (let i = 0; i < 3; i++) { const y = chin + 0.16 * HH + i * 0.24 * HH; p.dot(tcx + 0.8 * T.a, y, 3 * u, INK); p.dot(tcx + 0.8 * T.a, y, 2.2 * u, o.buttons ?? shade(o.jacket, 0.7)); }
    });
    p.inkRing(tp, ow, thick);
    if ((o.top === "angarkha" || o.top === "kediyu" || o.top === "frock") && !kneel && !ride) {
      // the skirt of the robe hangs over the bottom of the bean, swinging with the legs
      const col = o.jacket, top = torsoBot - (o.top === "kediyu" ? 0.36 : 0.3) * HH;
      const hem = o.top === "angarkha" ? sole - 0.32 * HH : o.top === "kediyu" ? torsoBot + 0.16 * HH : torsoBot + 0.42 * HH;
      const kx = knees.map((k) => k[0]), fwd = Math.max(...kx, 300 + 0.25 * W), back = Math.min(...kx, 300 - 0.2 * W);
      const sk = spline([[tcx - 0.32 * W, top], [tcx + 0.34 * W, top], [fwd + 0.16 * W, hem - 0.05 * HH], [fwd + 0.12 * W, hem], [back - 0.18 * W, hem + 0.01 * HH], [back - 0.2 * W, hem - 0.06 * HH]], 4, true);
      p.gradFill(sk, col, shadowOf(col), light);
      p.clip(sk, () => { for (let i = -2; i <= 3; i++) p.stroke([[tcx + i * 0.06 * W, top + 0.05 * HH], [tcx + i * 0.12 * W, hem]], 1.2 * u, mul(col, [0.74, 0.72, 0.8])); if (o.trim) p.stroke([[back - 0.3 * W, hem - 0.035 * HH], [fwd + 0.3 * W, hem - 0.035 * HH]], 0.06 * HH, o.trim); });
      p.inkRing(sk, ow * 0.9, thick, 0.4);
      if (o.patka) { p.band([[tcx - 0.34 * W, top + 0.02 * HH], [tcx + 0.36 * W, top + 0.02 * HH]], o.patka, 0.09 * HH, 0.9 * u); p.poly([[tcx + 0.22 * W, top], [tcx + 0.3 * W, top + 0.55 * HH], [tcx + 0.18 * W, top + 0.55 * HH], [tcx + 0.12 * W, top]], o.patka, 1.4 * u); }
    } else if (o.patka) p.clip(tp, () => p.band([[tcx - 1.3 * T.a, torsoBot - 0.14 * HH], [tcx + 1.3 * T.a, torsoBot - 0.14 * HH]], o.patka!, 0.1 * HH, 0.9 * u));
    if (sdc) SIDE_DRESS!("over", sdc);
  }
  if (rifle) {
    p.band([B0, B1], "#7a4b2a", 5 * u, 1.5 * u, "round");
    p.band([lerp2(B0, B1, 0.6), B1], "#8d949c", 2.4 * u, 1.2 * u, "round");
  }
  if (o.dhak) dhakDrum(p, tcx + 0.25 * W, chin + 0.7 * HH, u * 0.9, light, 1);
  if (o.back === "gada") held(p, "mace", S[0] - 0.05 * HH, S[1] + 0.25 * HH, u, { ang: -112, light });
  let anchors: Anchors = {};
  const drawNear = () => {
    p.stroke(curve(near[0], near[1], near[2]), 5.2 * u, armCol);
    armJewels(p, o, near, u);
    if (nearHeld && nearRot) {
      // MOTION (Birbal): the prop turned about the hand (the casket tipped away)
      const g = p.g, [X, Y] = p.P(near[2][0], near[2][1]);
      g.save(); g.translate(X, Y); g.rotate(rad(nearRot)); g.translate(-X, -Y);
      anchors = held(p, nearHeld, near[2][0], near[2][1], u, { side: 1, k: opts.k ?? 0, cord: opts.cord ?? -60, light, showFx, ...(nearAng !== undefined ? { ang: nearAng } : {}) });
      g.restore();
    } else if (nearHeld) { const an = held(p, nearHeld, near[2][0], near[2][1], u, { side: 1, k: opts.k ?? 0, cord: opts.cord ?? -60, light, showFx, ...(nearAng !== undefined ? { ang: nearAng } : {}) }); anchors = an; }
    const [nx, ny] = near[2];
    if (nearHand === "join") p.ell(near[2][0] + 1 * u, near[2][1] - 3 * u, 5 * u, 9 * u, INK, 0, 0, 360, 20);
    else if (nearHand === "index") { const fa = rad(nearFa ?? 0); p.stroke([[nx, ny], [nx + Math.cos(fa) * 17 * u, ny + Math.sin(fa) * 17 * u]], 4 * u); p.dot(nx, ny, 5.9 * u); }
    else if (nearHand === "flat") { const fd = nearFa ?? -80, fa = rad(fd); p.ell(nx + Math.cos(fa) * 6 * u, ny + Math.sin(fa) * 6 * u, 9.6 * u, 4.4 * u, INK, 0, 0, 360, fd); }
    else if (nearHand === "cup1") { p.ell(nx, ny + 1 * u, 12 * u, 7.5 * u, INK, 0, 0, 180); p.ell(nx, ny, 12 * u, 2.8 * u, INK, 0); }
    else if (nearHand === "fist") p.dot(nx, ny, 6.6 * u);
    else if (nearHand !== "none") p.dot(near[2][0], near[2][1], 5.5 * u);
  };
  // a waving hand goes up in front of the face, so that arm is drawn after the head
  // (MOTION, Birbal: so do a salute and a pointing arm; a blend out of one keeps it in front until half way)
  const lateOf = (a: SideOpts["arm"]) => a === "salute" || a === "aim";
  const lateArm = (opts.arm === "wave" || lateOf(opts.arm) || (!!opts.from && opts.mix !== undefined && opts.mix < 0.5 && lateOf(opts.from.arm))) && mode !== "kneel";
  if (!lateArm) drawNear();
  // ---- head (bows forward in the kneel) ----
  const hx = 300 + 4 * u;
  if (only) { p.g = g1; p.rot = null; only.chin = chin; only.HH = HH; only.u = u; only.hx = hx; }
  // the head pitches (nod: + = chin down) and rolls (headTilt) about the chin, on top of the body lean / kneel bow
  const hTilt = (opts.headTilt ?? 0) + 11 * clamp(opts.nod ?? 0, -1.2, 1.2) + headA, bodyA = lean + (kneel ? 16 * bow : 0);
  if (kneel || hTilt) {
    const [cpx, cpy] = rotAbout([hx, chin], rad(bodyA), [300, hipY]);
    p.rot = [rad(bodyA + hTilt), hx, chin, cpx - hx, cpy - chin];
  }
  const hp = blobPts(hx, hc, H);
  const hctx: HeadCtx = { p, o, H, hp, cx: hx, hc, W, HH, u, crown, chin, light, thick, ow, facing: 1, profile: true, seed, skin };
  hatBehindLegacy(p, o, H, hx, hc, light, thick, ow, true);
  if (o.hairK === "long" || (o.lower === "saree" && o.pallu === "head")) {
    // long hair (or the pallu over the head) falls down the back
    const hood = o.pallu === "head";
    const col = hood ? (o.palluCol ?? o.lowerCol ?? CREAM_C) : (o.hair ?? "#2a1d2e");
    const mass = spline([[hx - 0.2 * H.a, crown + (hood ? -0.02 : 0.1) * HH], [hx - 1.12 * H.a, hc], [hx - 0.95 * H.a, chin + 0.55 * HH], [hx - 0.4 * H.a, chin + 0.6 * HH], [hx - 0.3 * H.a, hc + 0.5 * H.b]], 5, true);
    p.gradFill(mass, col, mul(col, SH_CLOTH), light); p.inkLine(mass, ow * 0.85, thick);
  }
  headBehind(hctx);
  p.shadedFill(hp, skin, mul(skin, luma(skin) > 0.8 ? SH_SKIN : SH_BLUE), light, H.a);
  p.inkRing(hp, ow, thick);
  if (o.face === "monkey") {
    const m = spline([[hx + 0.05 * H.a, hc - 0.35 * H.b], [hx + 0.75 * H.a, hc - 0.4 * H.b], [hx + 1.02 * H.a, hc + 0.2 * H.b], [hx + 0.75 * H.a, hc + 0.8 * H.b], [hx + 0.2 * H.a, hc + 0.75 * H.b], [hx - 0.05 * H.a, hc + 0.2 * H.b]], 5, true);
    p.clip(hp, () => { p.gradFill(m, o.muzzle ?? "#fde3c0", mul(o.muzzle ?? "#fde3c0", SH_SKIN), light); p.inkLine(m, 1.6 * u, thick, mix(skin, INK, 0.55)); });
  }
  if (o.beard) {
    const k = o.beardK ?? "full", col = o.beard;
    const bd = spline([[hx + 0.1 * H.a, hc + 0.1 * H.b], [hx + 0.6 * H.a, hc + 0.42 * H.b], [hx + 0.86 * H.a, hc + 0.6 * H.b], [hx + 0.6 * H.a, hc + (k === "long" ? 2.1 : 1.12) * H.b], [hx + 0.05 * H.a, hc + 0.95 * H.b], [hx - 0.3 * H.a, hc + 0.55 * H.b]], 5, true);
    p.gradFill(bd, col, luma(col) > 0.7 ? mul(col, [0.86, 0.84, 0.92]) : mul(col, SH_CLOTH), light); p.inkRing(bd, ow * 0.8, thick, 0.4);
  }
  let browY = 20;
  if (o.hat && LEGACY_HATS.includes(o.hat)) { hatOnLegacy(p, o, hp, H, hx, hc, light, seed, 1, true); if (o.hat !== "hair" && o.hat !== "bonnet" && o.hat !== "cap") browY = 17; }
  const hf = headFront(hctx);
  if (hf.brim) browY = hf.brow;
  faceSide(p, hctx, faceRun({ ...opts, expr }), { o, skin, stout: o.build === "stout" || o.build === "big", brow: browY, bow: kneel ? bow * 0.6 : 0 });
  faceMarks(hctx, hx + 27 * u, hx + 27 * u);
  if (only) p.g = NULLG;
  if (lateArm) {
    // MOTION (Birbal): a salute / a pointing arm belongs to the BODY's frame, not the tilted head's (a wave: as before)
    if (lateOf(opts.arm) || (!!opts.from && lateOf(opts.from.arm))) p.rot = lean ? [rad(lean), 300, hipY] : null;
    drawNear();
  }
  if (only) p.g = g1;
  if (kneel) p.g.restore();
  p.rot = null;
  // hands / flame in final card units: undo the lean rotation (and the kneel shift)
  const toCard = (q: P2): P2 => { const r = rotAbout(q, rad(lean), [300, hipY]); return [r[0] - (kneel ? KNEEL_SHIFT * W : 0), r[1]]; };
  return { near: toCard(near[2]), far: far ? toCard(far[2]) : undefined, flame: anchors.flame?.[0] ? toCard(anchors.flame[0]) : undefined, tip: anchors.tip ? toCard(anchors.tip) : undefined };
};
const CREAM_C = "#f6ecd6";
/** side-view hand positions without drawing (same numbers as bodySide): near / far hand, held flame, tassel cord end */
export const handPosSide = (o: Outfit, opts: SideOpts): SideHands => bodySide(new Pen(NULLG), o, opts);

/** where the eyes are on a card this frame (final design units of the 600 x 1000 card, unmirrored, like handPos):
 *  L / R = pupil centres of the screen-left / screen-right eye, rx / ry = pupil radii (white eyes: the pupil dot;
 *  ink eyes: the ink half-disc; a shut eye: its line), cL / cR = eye centres, ring = radius of the white (0 = an ink
 *  eye), open = 0 shut (blink / closed expression) .. 1. Exact for the opts the card is drawn with (expression and
 *  its blend, turn, nod, tilt, idle head motion, blink): it runs the same drawing with a null pen. A profile has one
 *  eye (L = R). For the eye / pupil match transition (CAMERA transit.ts pupilOf / eyeMacro). */
export type EyePos = { L: P2; R: P2; rx: number; ry: number; cL: P2; cR: P2; ring: number; open: number };
const eyesOf = (draw: () => void): EyePos => {
  const cap: EyeCap[] = [];
  EYE_CAP = cap;
  try { draw(); } finally { EYE_CAP = null; }
  if (!cap.length) return { L: [300, 300], R: [300, 300], rx: 4, ry: 4, cL: [300, 300], cR: [300, 300], ring: 0, open: 1 };
  const e = cap.slice().sort((a, b) => a.c[0] - b.c[0]), l = e[0], r = e[e.length - 1];
  return { L: l.pupil, R: r.pupil, rx: Math.max(l.rx, r.rx), ry: Math.max(l.ry, r.ry), cL: l.c, cR: r.c, ring: Math.max(l.ring, r.ring), open: Math.min(l.open, r.open) };
};
export const eyePos = (o: Outfit, opts: FrontOpts): EyePos => eyesOf(() => bodyFront(new Pen(NULLG), o, opts));
export const eyePosSide = (o: Outfit, opts: SideOpts): EyePos => eyesOf(() => bodySide(new Pen(NULLG), o, opts));


/** rope + seat + seated kid on a 700 x 2300 canvas; the pivot is design (350, 20); kid drawn at 0.92 scale */
export const swingKid = (p: Pen, o: Outfit, kick: number, expr: Expr, light = DEF_LIGHT, blink: number = 0) => {
  const rope = 1830, k = 1.1, HH = 2 * headBlob(5, BUILD[o.build ?? "adult"].a, 1).b;
  const seat = rope + 18, x0 = 150, x1 = 550;
  p.line([[350, 20], [x0 + 16, seat + 4]], "#a07a4c", 10);
  p.poly(rrect(x0, seat, x1, seat + 36, 10), "#b5653f", 9);
  const g = p.g;
  g.save();
  g.translate(350 - 300 * k, rope + 18 - (SWING_HIP + 0.12 * HH) * k);
  g.scale(k, k);
  bodySide(new Pen(g), o, { expr, mode: "swing", pose: kick, light, seed: 5, blink });
  g.restore();
  p.line([[350, 20], [x1 - 16, seat + 4]], "#a07a4c", 10);
};

// ---------------- effects ----------------
export const fxNote = (p: Pen, kind: number, col = "#1f2a44") => {
  p.ell(70, 200, 46, 34, col, 8, 0, 360, -20);
  p.stroke([[110, 190], [110, 40]], 14);
  if (kind === 0) p.poly([[110, 40], [170, 70], [170, 110], [110, 82]], col, 8);
  else {
    p.ell(150, 170, 40, 30, col, 8, 0, 360, -20);
    p.stroke([[186, 160], [186, 20]], 14);
    p.poly([[110, 40], [186, 20], [186, 50], [110, 70]], col, 8);
  }
};

/** spark / impact star on a 500 x 500 canvas; t in 0..1 */
export const fxBurst = (p: Pen, t: number, col = "#fff3b0", rays = 10, r0 = 40, r1 = 230) => {
  const c = 250, e = 1 - (1 - t) ** 3;
  for (let i = 0; i < rays; i++) {
    const a = rad((i * 360) / rays + 7 * (i % 2)), ra = r0 + (r1 - r0) * e * (0.75 + 0.25 * (i % 2));
    p.poly([[c + r0 * 0.5 * Math.cos(a + 0.18), c + r0 * 0.5 * Math.sin(a + 0.18)], [c + ra * Math.cos(a), c + ra * Math.sin(a)],
      [c + r0 * 0.5 * Math.cos(a - 0.18), c + r0 * 0.5 * Math.sin(a - 0.18)]], col, Math.max(3, 8 * (1 - t)));
  }
  if (t < 0.5) p.ell(c, c, r0 * (1.4 - t), r0 * (1.4 - t), WHITE, 8);
};

/** water splash crown on an 800 x 800 canvas; t in 0..1 */
export const fxSplash = (p: Pen, t: number) => {
  const c = 400, size = 800, rise = Math.sin(Math.min(1, t * 1.3) * Math.PI);
  const blue = "#bfe8ff", deep = "#6cc0f0";
  if (rise > 0.02) {
    const pts: P2[] = [];
    for (let i = 0; i < 19; i++) {
      const h = (i % 2 ? 260 : 130) * rise * (0.7 + 0.3 * Math.sin(i * 1.7));
      pts.push([c - 330 + (660 * i) / 18, size - 120 - h]);
    }
    p.poly([...pts, [c + 330, size - 90], [c - 330, size - 90]], blue, 10);
    p.ell(c, size - 100, 360, 46, deep, 10);
  }
  for (let i = 0; i < 8; i++) {
    const a = rad(200 + i * 18), d = 120 + 380 * t, y = size - 160 + d * Math.sin(a) + 520 * t * t, r = 26 * (1 - t) + 6;
    if (t > 0.08 && y < size - 40) p.ell(c + d * Math.cos(a), y, r, r * 1.25, blue, 7);
  }
};

/** dust puff on a 300 x 300 canvas; t in 0..1 */
export const fxPuff = (p: Pen, t: number) => {
  for (let i = 0; i < 5; i++) {
    const a = rad(160 + i * 55), d = 40 + 70 * t, r = (34 + 20 * (i % 2)) * (1 - 0.6 * t);
    p.ell(150 + d * Math.cos(a), 180 + d * 0.45 * Math.sin(a), r, r * 0.8, `rgba(238,225,205,${(1 - t).toFixed(3)})`, 0);
  }
};

/** circling stars on a 420 x 210 canvas */
export const fxStars = (p: Pen, t: number) => {
  for (let i = 0; i < 4; i++) {
    const a = t * Math.PI * 2 + (i * Math.PI) / 2, x = 210 + 150 * Math.cos(a), y = 110 + 40 * Math.sin(a), pts: P2[] = [];
    for (let k = 0; k < 10; k++) { const r = k % 2 ? 14 : 34, b = rad(k * 36 - 90); pts.push([x + r * Math.cos(b), y + r * Math.sin(b)]); }
    p.poly(pts, "#ffd84a", 6);
  }
};

/** three jittering strain ticks on a 300 x 300 canvas */
export const fxCreak = (p: Pen, t: number) => {
  const j = 6 * Math.sin(t * 40);
  for (const a of [-30, 0, 30]) {
    const b = rad(a - 90);
    p.stroke([[150 + 70 * Math.cos(b) + j, 230 + 70 * Math.sin(b)], [150 + 100 * Math.cos(b) + 10 + j, 230 + 100 * Math.sin(b)],
      [150 + 130 * Math.cos(b) + j, 230 + 130 * Math.sin(b)]], 10);
  }
};

/** flat water ring (drawn top-down) on a 600 x 600 canvas; t in 0..1 */
export const fxRing = (p: Pen, t: number) => {
  const g = p.g;
  for (let k = 0; k < 3; k++) {
    const u = t - k * 0.22;
    if (u <= 0 || u >= 1) continue;
    g.beginPath(); g.ellipse(300, 300, 60 + 230 * u, 60 + 230 * u, 0, 0, Math.PI * 2);
    g.strokeStyle = k === 0 ? "#f6fcff" : "#cfe8fa"; g.lineWidth = 9 * (1 - u) + 3; g.stroke();
  }
};

/** soft cartoon cloud on a 600 x 300 canvas */
export const fxCloud = (p: Pen, seed: number) => {
  const blobs: [number, number, number][] = [[150, 190, 80], [250, 150, 105], [360, 160, 95], [450, 195, 70], [300, 210, 90]];
  for (const [x, y, r] of blobs) p.ell(x + ((seed * 37) % 20) - 10, y, r, r * 0.8, "#ffffff", 0);
  p.ell(300, 235, 230, 40, "#ffffff", 0);
};

/** cast shadow on a 128 x 256 canvas: dark soft contact pool at the feet (y 205) and a softer tail that runs up the
 *  canvas = away from the sun, fading with distance; multiply colour (sRGB-encoded linear ratio), white = no change */
export const fxShadow = (p: Pen, col: string) => {
  const g = p.g;
  g.fillStyle = WHITE; g.fillRect(0, 0, 128, 256);
  g.save(); g.filter = "blur(9px)";
  const lg = g.createLinearGradient(0, 205, 0, 22);
  lg.addColorStop(0, mix(col, WHITE, 0.08)); lg.addColorStop(0.55, mix(col, WHITE, 0.3)); lg.addColorStop(1, mix(col, WHITE, 0.85));
  g.fillStyle = lg;
  g.beginPath(); g.moveTo(40, 205); g.bezierCurveTo(36, 120, 46, 50, 64, 30); g.bezierCurveTo(82, 50, 92, 120, 88, 205); g.closePath(); g.fill();
  g.fillStyle = col; g.beginPath(); g.ellipse(64, 205, 30, 17, 0, 0, Math.PI * 2); g.fill();
  g.restore();
};

/** tight contact shadow right under the feet on a 128 x 128 canvas: dark core, short fall-off (multiply colour) */
export const fxContact = (p: Pen, col: string) => {
  const g = p.g;
  g.fillStyle = WHITE; g.fillRect(0, 0, 128, 128);
  const gr = g.createRadialGradient(64, 64, 0, 64, 64, 64);
  for (const [r, k] of [[0, 0], [0.32, 0.02], [0.5, 0.22], [0.66, 0.58], [0.82, 0.88], [1, 1]] as const) gr.addColorStop(r, mix(col, WHITE, k));
  g.fillStyle = gr; g.fillRect(0, 0, 128, 128);
};

/** soft ground contact blob on a 128 x 128 canvas, multiply colour (sRGB-encoded linear ratio) in the centre */
export const fxBlob = (p: Pen, col: string) => {
  const g = p.g;
  g.fillStyle = WHITE; g.fillRect(0, 0, 128, 128);
  const gr = g.createRadialGradient(64, 64, 0, 64, 64, 64);
  for (const [r, k] of [[0, 0], [0.5, 0.04], [0.64, 0.18], [0.76, 0.42], [0.87, 0.72], [0.95, 0.92], [1, 1]] as const) gr.addColorStop(r, mix(col, WHITE, k));
  g.fillStyle = gr; g.fillRect(0, 0, 128, 128);
};

/** small static flame for the review sheet */
export const fxFlameStatic = (p: Pen, x: number, y: number, u: number) => sheetFlame(p, x, y, u);
void SH_SKIN; void spline;
