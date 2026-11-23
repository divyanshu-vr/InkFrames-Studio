// SEQ 3 THE CLASSROOM (shots 3 + 4: set school, light interior, script line 10). Owner: SCENE-B. VISUAL_PLAN §4 + §4b.
// Shot 3 ("Imagine your teacher announcing any paper star counts as a gold star."), one continuous camera:
//   macro on the ROUND gold-star sticker spinning on the teacher's fingertips (seam ②: the pupil / coin lands on it)
//   -> burst pull-back to her medium close-up -> "teacher": she SLAPS it onto her notebook -> "announcing": finger up
//   -> "any paper star": a paper star held up high, lip-synced to the voice -> "counts": the lens flies BACK down the
//   aisle: the kids have turned round on their benches, trading sly looks behind her back, and the scissors kid slowly
//   pulls out his scissors with an evil-genius grin.
// Shot 4 (the film's one planned HARD CUT, "By lunch, the whole class owns scissors."): chaos, wide from the back
//   corner: every kid snipping stars at top speed, the scissors kid on his desk with two pairs, a paper-star blizzard,
//   the teacher buried to the chin in a mountain of stars with a sweat drop. The lunch bell over the door rings on
//   "lunch", everyone throws their stars UP, and the lens flies through the storm down the aisle to the buried
//   teacher while the stars flutter DOWN filling the frame (seam ③: falling stars -> falling copper).
import * as THREE from "three";
import { Key, Dof, Kick, Shot, burst, glide, full, mixCam, v3 } from "../camkit";
import { act, M, PT, ordered, handWorld, cardPoint, cardEyeWorld } from "./kit";
import type { Put } from "./kit";
import { track, speechBeats } from "./anim";
import type { ActKey, Act, Beat } from "./anim";
import { T, crowd } from "../tcast";
import { at, atE, atIn, FPS, hh, clamp01, smooth } from "../timing";
import { shotById, CUT_LUNCH } from "../shots";
import { paperSnow, heap } from "../coins";
import { glint, impact, sweat, speedLines } from "../fx2";
import { registerHold, handPos, INK } from "../toon";
import type { Pen } from "../toon";
import { newStage, light2D, LEAD } from "../cast";
import type { ShotDef } from "../shots";
import type { Stage, CamInfo, Place } from "../cast";
import type { V3 } from "../sets/types";
import { matchInto, pupilOf, pupilObj } from "../transit";
import { changerPut, CHANGER_EYE_SIDE } from "./village";

const S3 = shotById(3), S4 = shotById(4);
const fOf = (s: number) => s * FPS;
const w10 = (w: string, occ = 1) => atIn(10, w, occ);
// ---- the words (story seconds) ----
const T_IMAG = at(10, 0), T_TEACH = w10("teacher"), T_ANN = w10("announcing"), T_ANY = w10("any"), T_PAPER = w10("paper");
const T_STAR = w10("star"), T_COUNTS = w10("counts"), T_GOLD = w10("gold"), T_STAR2 = w10("star", 2), T_END_A = atE(10, 11);
const T_LUNCH = w10("lunch"), T_WHOLE = w10("whole"), T_CLASS = w10("class"), T_OWNS = w10("owns"), T_SCISS = w10("scissors"), T_END = atE(10, -1);
/** the slap of the sticker onto the notebook (on "teacher") and the bell (on "lunch") */
const T_SLAP = T_TEACH + 0.12, T_BELL = T_LUNCH - 0.02;

// ---- small maths ----
const add = (a: V3, b: V3, k = 1): V3 => [a[0] + b[0] * k, a[1] + b[1] * k, a[2] + b[2] * k];
const lerp = (a: V3, b: V3, k: number): V3 => [a[0] + (b[0] - a[0]) * k, a[1] + (b[1] - a[1]) * k, a[2] + (b[2] - a[2]) * k];
const bez = (a: V3, c: V3, b: V3, u: number): V3 => lerp(lerp(a, c, u), lerp(c, b, u), u);
/** a CamInfo for a lens at pos looking at look (cards turn to it; the light reads its right vector) */
const camInfo = (pos: V3, look: V3): CamInfo => {
  const fw = v3.norm(v3.sub(look, pos)), rt = v3.norm(v3.cross(fw, [0, 1, 0]));
  return { pos: new THREE.Vector3(...pos), right: new THREE.Vector3(...rt) };
};
const toward = (cam: CamInfo, p: V3, d: number): V3 => {
  const dx = cam.pos.x - p[0], dy = cam.pos.y - p[1], dz = cam.pos.z - p[2], l = Math.hypot(dx, dy, dz) || 1;
  return [p[0] + (dx / l) * d, p[1] + (dy / l) * d, p[2] + (dz / l) * d];
};
/** world point of a placed card's first held prop's tip (notebook cover centre, paper star centre) */
const tipWorld = (cam: CamInfo, pl: Place): V3 | null => {
  if (!pl.fo || !pl.o) return null;
  const hp = handPos(pl.o, { ...pl.fo, light: light2D(cam, !!pl.mirror), seed: pl.seed ?? 1 });
  return hp.tip ? cardPoint(cam, pl, hp.tip[0], hp.tip[1]) : null;
};

// ======================================================================================================
// scene-local hand props (registered here so they travel with this module)
// ======================================================================================================
/** an empty pinch (the hand twirling the sticker; the sticker itself is a crisp effect card) */
registerHold("sb_none", () => undefined);
/** a raised index finger on the ink-dot hand: "attention, class!" (o.k wags it) */
registerHold("sb_finger", (p, x, y, u, o) => {
  const s = o.side ?? 1, wag = Math.sin((o.k ?? 0) * Math.PI * 2) * 0.22;
  const a = -Math.PI / 2 + s * 0.12 + wag, L = 15 * u;
  p.stroke([[x + Math.cos(a) * 3 * u, y + Math.sin(a) * 3 * u], [x + Math.cos(a) * L, y + Math.sin(a) * L]], 4.2 * u, INK);
  p.dot(x + Math.cos(a) * L, y + Math.sin(a) * L, 2.3 * u, INK);
});

// ======================================================================================================
// the ROUND gold-star sticker: a crisp effect card (gold foil seal, scalloped rim, an embossed star; the white paper
// backing on the reverse), flipping about the screen-vertical axis when it spins
// ======================================================================================================
export const STICKER_D = 0.12;
const STK_STEPS = 32;
const scallop = (n: number, R: number, r: number): [number, number][] => {
  const pts: [number, number][] = [];
  for (let i = 0; i < n * 6; i++) { const a = (i / (n * 6)) * Math.PI * 2, b = R - r + r * Math.cos(((i % 6) / 6) * Math.PI * 2 - Math.PI) * -1; pts.push([Math.cos(a) * b, Math.sin(a) * b]); }
  return pts;
};
const star5 = (R: number, r: number, rot = -Math.PI / 2): [number, number][] =>
  Array.from({ length: 10 }, (_, i) => { const a = rot + (i * Math.PI) / 5, q = i % 2 ? r : R; return [Math.cos(a) * q, Math.sin(a) * q] as [number, number]; });
const fillPath = (g: CanvasRenderingContext2D, pts: [number, number][]) => { g.beginPath(); pts.forEach(([x, y], i) => (i ? g.lineTo(x, y) : g.moveTo(x, y))); g.closePath(); };
const drawSticker = (step: number) => (p: Pen) => {
  const g = p.g, C = 128, R = 104, a = (step / STK_STEPS) * Math.PI * 2, c = Math.cos(a), s = Math.sin(a), sx = Math.max(0.045, Math.abs(c));
  g.save(); g.translate(C, C);
  // the rim seen edge-on (a gold band whose width grows as the face turns away)
  const edge = 9 * Math.abs(s);
  if (edge > 0.6) {
    g.save(); g.scale(sx, 1); g.translate((s > 0 ? -1 : 1) * edge / sx * 0.5, 0);
    fillPath(g, scallop(22, R, 5)); g.fillStyle = "#9a6416"; g.fill(); g.lineWidth = 7 / sx; g.strokeStyle = INK; g.stroke(); g.restore();
  }
  g.save(); g.scale(sx, 1);
  if (c >= 0) {
    // front: gold foil seal
    const rim = scallop(22, R, 5);
    const gr = g.createRadialGradient(-R * 0.35, -R * 0.4, R * 0.05, 0, 0, R * 1.05);
    gr.addColorStop(0, "#fff1a8"); gr.addColorStop(0.35, "#f6c843"); gr.addColorStop(0.8, "#d9951f"); gr.addColorStop(1, "#a86c12");
    fillPath(g, rim); g.fillStyle = gr; g.fill();
    g.lineWidth = 3.5; g.strokeStyle = "#fff0b0"; g.beginPath(); g.arc(0, 0, R * 0.8, 0, Math.PI * 2); g.stroke();
    g.lineWidth = 4; g.strokeStyle = "#b07a18"; g.beginPath(); g.arc(0, 0, R * 0.73, 0, Math.PI * 2); g.stroke();
    // the embossed star
    const st = star5(R * 0.56, R * 0.23);
    const sg = g.createLinearGradient(-R * 0.5, -R * 0.5, R * 0.5, R * 0.5);
    sg.addColorStop(0, "#fff7c8"); sg.addColorStop(0.5, "#ffd24a"); sg.addColorStop(1, "#d99a1e");
    fillPath(g, st); g.fillStyle = sg; g.fill(); g.lineWidth = 5; g.strokeStyle = "#8a5a10"; g.stroke();
    // a sweeping foil highlight (moves across as it turns)
    g.save(); fillPath(g, rim); g.clip();
    const hx = -s * R * 0.9;
    const hl = g.createLinearGradient(hx - R * 0.35, -R, hx + R * 0.35, R);
    hl.addColorStop(0, "rgba(255,255,240,0)"); hl.addColorStop(0.5, "rgba(255,255,240,0.55)"); hl.addColorStop(1, "rgba(255,255,240,0)");
    g.fillStyle = hl; g.fillRect(-R * 1.2, -R * 1.2, R * 2.4, R * 2.4); g.restore();
    fillPath(g, rim); g.lineWidth = 7 / Math.max(0.35, sx); g.strokeStyle = INK; g.stroke();
  } else {
    // back: the same gold foil, plainer (the star embossed from behind: a sunken outline)
    const rim = scallop(22, R, 5);
    const gr = g.createRadialGradient(R * 0.3, -R * 0.35, R * 0.05, 0, 0, R * 1.05);
    gr.addColorStop(0, "#ffe894"); gr.addColorStop(0.45, "#e8b236"); gr.addColorStop(1, "#9c6410");
    fillPath(g, rim); g.fillStyle = gr; g.fill();
    g.lineWidth = 4; g.strokeStyle = "#b07a18"; g.beginPath(); g.arc(0, 0, R * 0.76, 0, Math.PI * 2); g.stroke();
    fillPath(g, star5(R * 0.5, R * 0.2, -Math.PI / 2)); g.lineWidth = 4; g.strokeStyle = "#a8701a"; g.stroke();
    fillPath(g, rim); g.lineWidth = 7 / Math.max(0.35, sx); g.strokeStyle = INK; g.stroke();
  }
  g.restore(); g.restore();
};
/** the sticker card at P this frame: ang = flip angle (rad), d = diameter (m) */
const stickerCard = (out: Stage, P: V3, ang: number, d = STICKER_D, roll = 0) => {
  const st = ((Math.round((ang / (Math.PI * 2)) * STK_STEPS) % STK_STEPS) + STK_STEPS) % STK_STEPS, w = d / 0.83;
  out.fx.push({ key: `sbStk|${st}`, cw: 256, ch: 256, draw: drawSticker(st), x: P[0], y: P[1], z: P[2], w, h: w, rot: roll, mode: "cut" });
  const c = Math.cos((st / STK_STEPS) * Math.PI * 2);
  if (c > 0.9) glint(out, add(P, [d * 0.22, d * 0.24, 0]), d * 1.4 * (c - 0.9) * 10, Math.min(1, (c - 0.9) * 12), { gain: 3.2 });
};

// ======================================================================================================
// the teacher (shot 3)
// ======================================================================================================
const TE_P = M("school", "teacher");
const MAIN = 1 as const, OTHER = -1 as const;
/** where the paper star goes up (her other hand, high beside her head) */
const STAR_UP: V3 = [TE_P[0] - 0.62, TE_P[1] + 2.02, TE_P[2] + 0.1];
const TEACH3: ActKey[] = [
  // "Imagine your": twirling the gold sticker by her face, proud, eyes on it
  { t: T_IMAG - 1.5, a: { expr: "proud", pose: "coin_up", side: MAIN, hold: "sb_none", hold2: "notebook", turn: 0.1, tilt: -4, look: 0.55, lookY: -0.35, brow: 1.5 } },
  { t: T_IMAG + 0.18, a: { expr: "smug", look: 0.2, lookY: -0.1, tilt: 3 } },
  // "teacher": SLAP onto the notebook at her chest
  { t: T_TEACH - 0.02, a: { expr: "grin", pose: "hold", hold: "notebook", hold2: null, look: 0, lookY: 0.3, turn: 0, tilt: 0, brow: 0 }, dur: 5 },
  // "announcing": the notebook goes down, the finger goes up, chin up (a big breath)
  { t: T_ANN - 0.04, a: { expr: "confident", pose: "coin_up", side: MAIN, hold: "sb_finger", hold2: "notebook", lookAt: "cam", look: 0, lookY: 0, brow: 3.5, nod: -0.12, tilt: -5 }, dur: 7 },
  // "any paper star": the paper star (swapped in low, at her side) comes up high in the other hand; she says it
  { t: T_ANY - 0.2, a: { hold2: "paperStar" }, dur: 2 },
  { t: T_ANY - 0.08, a: { reach: { side: OTHER, at: STAR_UP, amt: 1 }, expr: "talk_smile", talk: true, brow: 1, tilt: 3, nod: 0 }, dur: 6 },
  { t: T_STAR, a: { expr: "confident", tilt: -2 } },
  { t: T_COUNTS, a: { expr: "talk_smile", tilt: 4, brow: 2.5 } },
  { t: T_GOLD - 0.04, a: { expr: "proud", brow: 4, tilt: -3 } },
  { t: T_END_A + 0.04, a: { talk: false, expr: "smile_closed", brow: 1.5 } },
];
const TEACH3_BEATS: Beat[] = [
  { t: T_SLAP, kind: "squash", amp: 0.9 }, { t: T_SLAP, kind: "jolt", amp: 0.6 },
  { t: T_ANN + 0.05, kind: "browLift", amp: 1.1, dur: 14 },
  ...speechBeats(T_ANY, T_END_A, 1.15, 3),
  { t: T_PAPER, kind: "browLift", amp: 0.9, dur: 10 }, { t: T_GOLD, kind: "nod", amp: 1.2 },
];
/** the finger wags on the stressed words (o.k of the held finger) */
const fingerK = (t: number) => (t < T_ANY ? 0 : 0.18 * Math.sin((t - T_ANY) * 9.5) * Math.min(1, (t - T_ANY) * 3));
const teacherAct3 = (t: number): Act => {
  const a: Act = { ...track(t, TEACH3, {}, TEACH3_BEATS), k: fingerK(t) };
  // the raised star waves on the stressed words (a small loop at the top of the reach)
  if (a.reach && t > T_ANY + 0.1) {
    const w = Math.min(1, (t - T_ANY - 0.1) * 4), ph = (t - T_ANY) * Math.PI * 2 * 2.1;
    a.reach = { ...a.reach, at: add(STAR_UP, [0.07 * Math.sin(ph) * w, 0.05 * Math.cos(ph) * w, 0]) };
  }
  return a;
};
const teacherPut3 = (t: number): Put => ({ who: T.teacher, p: TE_P, a: teacherAct3(t), swaps: [T_TEACH, T_ANN, T_ANY] });

// SEAM 2 (TRANSITIONS pass): the sticker faces the lens through the eye-match dissolve (a clean disc for the pupil),
// then spins up to 1.55 rev/s (C1: smoothstep angular speed)
const SPIN_A = (shotById(3).a + 7) / FPS, SPIN_R = 0.4, SPIN_W = Math.PI * 2 * 1.55;
const stickerSpin = (t: number) => { const u = clamp01((t - SPIN_A) / SPIN_R); return SPIN_W * (SPIN_R * (u * u * u - (u * u * u * u) / 2) + Math.max(0, t - SPIN_A - SPIN_R)); };
/** the sticker this frame (world point, flip angle, diameter) for a camera: twirling at her fingertips until the slap,
 *  then stuck flat on the notebook; null once the notebook has gone (pure; the TRANSITIONS pass locks seam ② on it) */
export const stickerAt = (t: number, cam: CamInfo): { p: V3; ang: number; d: number } | null => {
  const pl = act(newStage(), cam, t, teacherPut3(t));
  const tSlap = T_TEACH - 0.02 - LEAD + 5 / FPS;
  if (t < T_TEACH - 0.02 - LEAD) {
    const h = handWorld(cam, pl, MAIN);
    return { p: toward(cam, add(h, [0, 0.075, 0]), 0.05), ang: stickerSpin(t), d: STICKER_D };
  }
  if (t < tSlap) {
    // flying from the fingertips onto the notebook as the hands meet
    const h = add(handWorld(cam, pl, MAIN), [0, 0.06, 0]), nb = tipWorld(cam, pl) ?? h, u = smooth((t - (T_TEACH - 0.02 - LEAD)) / (tSlap - (T_TEACH - 0.02 - LEAD)));
    return { p: toward(cam, lerp(h, nb, u), 0.05), ang: 0.3 * (1 - u), d: STICKER_D };
  }
  // the notebook is swapped for the paper star (low, at her side) just before "any": the sticker goes with it
  if (t > T_ANY - 0.2 - LEAD + 1 / FPS) return null;
  const nb = tipWorld(cam, pl);
  return nb ? { p: toward(cam, nb, 0.04), ang: 0, d: STICKER_D * 0.9 } : null;
};
/** seam ② for the TRANSITIONS pass: the sticker at frame f seen from camera c ({ pos, look }), and its radius (m) */
export const SEAM2 = { at: (f: number, c: { pos: V3; look: V3 }): V3 => stickerAt(f / FPS, camInfo(c.pos, c.look))?.p ?? [TE_P[0] + 0.3, 1.75, TE_P[2] + 0.1], r: STICKER_D / 2 };
// SEAM 2 (TRANSITIONS pass): the EYE MATCH, the money changer's pupil (filling the frame) locked onto the sticker. "aim":
// this lens stays put and turns + zooms onto the sticker (it hangs off a card that turns to the lens: moving the lens
// would move the sticker), then zooms back out
const CHANGER_PUPIL = pupilOf(changerPut, CHANGER_EYE_SIDE);
matchInto(3, { kind: "eye", solve: "aim", from: pupilObj(CHANGER_PUPIL), fromR: CHANGER_PUPIL(shotById(3).a, [0, 1.6, 3]).r, to: (f, c) => SEAM2.at(Math.min(f, shotById(3).a + 5), c), toR: SEAM2.r, release: 16 });

// ======================================================================================================
// the kids (shot 3: turned round on their benches behind her back)
// ======================================================================================================
const SK_P = M("school", "scissorsKid");
const kidMark = (i: number): V3 => M("school", `kid${i}`, [0, 0.42, 0]);
/** the fly back from her MCU to the conspiracy (starts between "star" and "counts") */
const F_BACK = fOf(T_COUNTS) - 5, BACK_DUR = 24;
const T_BACK = F_BACK / FPS;
/** the scissors kid: attentive -> side-eye at his seatmate -> smug -> slowly pulls the scissors out of his shirt pocket
 *  up beside his face, evil-genius grin, eyebrows wiggling, snip snip, a glint on the blades */
const POCKET: V3 = [SK_P[0] + 0.06, SK_P[1] + 0.52, SK_P[2]];
const T_PULL = T_BACK + 0.42;
const SK3: ActKey[] = [
  { t: S3.a / FPS - 0.5, a: { mode: "sit", pose: "coin_up", side: 1, hold: "scissors", k: 0.25, reach: { side: 1, at: POCKET, amt: 1 }, expr: "neutral", look: 0, turn: 0 } },
  { t: T_BACK + 0.12, a: { expr: "side_eye", look: -0.85, turn: -0.2, tilt: -3 } },
  { t: T_BACK + 0.36, a: { expr: "smug", look: 0.3, turn: 0.1, tilt: 2 } },
  { t: T_PULL, a: { reach: null, expr: "evil_grin", turn: 0.06, tilt: -7, lookAt: "cam" }, dur: 20 },
  { t: T_STAR2 + 0.02, a: { k: 0.78 }, dur: 3 },
  { t: T_STAR2 + 0.17, a: { k: 0.22 }, dur: 3 },
  { t: T_END_A + 0.02, a: { k: 0.8, brow: 2 }, dur: 3 },
];
const SK3_BEATS: Beat[] = [
  { t: T_PULL + 0.2, kind: "browLift", amp: 1.3, dur: 7 }, { t: T_PULL + 0.45, kind: "browLift", amp: 1.4, dur: 7 },
  { t: T_STAR2 + 0.05, kind: "browLift", amp: 1.5, dur: 8 }, { t: T_PULL + 0.1, kind: "nod", amp: -0.5 }, { t: T_END_A, kind: "squash", amp: 0.7 },
];
/** classmates turned round on their benches: [kid index, offset from the mark, keys] */
type Mate = { i: number; dx?: number; dz?: number; keys: ActKey[]; beats?: Beat[]; /** x offset while her MCU runs (out of its corner) */ dx0?: number };
const tb = (d: number) => T_BACK + d;
const MATES3: Mate[] = [
  // his seatmate (screen left): leans in, side-eye at him, then a sly wink to the lens
  { i: 9, dx: 0.05, keys: [
    { t: S3.a / FPS, a: { mode: "sit", expr: "neutral", look: 0 } },
    { t: tb(0.15), a: { expr: "side_eye", look: 0.9, turn: 0.28, lean: 5 } },
    { t: tb(0.55), a: { expr: "sly_wink", look: 0.1, turn: 0.1, lean: 3 } },
    { t: tb(0.85), a: { expr: "grin", lean: 6, look: 0.6 } },
  ], beats: [{ t: tb(0.6), kind: "nod", amp: 1.1 }] },
  // the front row, turned round: a smug grin, a side-eye, a nod
  { i: 4, dx: 0.17, keys: [
    { t: S3.a / FPS, a: { mode: "sit", expr: "smug", look: 0.2 } },
    { t: tb(0.2), a: { expr: "side_eye", look: -0.75, turn: -0.22 } },
    { t: tb(0.6), a: { expr: "grin", look: 0.2, turn: 0.08 } },
    { t: tb(0.95), a: { expr: "evil_grin", look: -0.4 } },
  ], beats: [{ t: tb(0.65), kind: "nod", amp: 1.2 }, { t: tb(0.3), kind: "hop", amp: 0.22, dur: 4 }, { t: tb(1.0), kind: "shrug", amp: 0.7, dur: 6 }, { t: tb(1.2), kind: "shrug", amp: 0.6, dur: 6 }] },
  { i: 3, dx: 1.43, dx0: 1.12, keys: [
    { t: S3.a / FPS, a: { mode: "sit", expr: "grin", look: 0.6 } },
    { t: tb(0.25), a: { expr: "sly_wink", look: 0.4, turn: 0.18 } },
    { t: tb(0.7), a: { expr: "smug", look: 0.8, turn: 0.1 } },
  ], beats: [{ t: tb(0.75), kind: "browLift", amp: 1 }, { t: tb(0.38), kind: "hop", amp: 0.2, dur: 4 }, { t: tb(1.05), kind: "shrug", amp: 0.7, dur: 6 }, { t: tb(1.25), kind: "shrug", amp: 0.6, dur: 6 }] },
  { i: 5, dx: -0.42, keys: [
    { t: S3.a / FPS, a: { mode: "sit", expr: "neutral", look: -0.4 } },
    { t: tb(0.18), a: { expr: "smug", look: -0.8, turn: -0.22 } },
    { t: tb(0.6), a: { expr: "side_eye", look: -0.9 } },
    { t: tb(0.9), a: { expr: "evil_grin", look: -0.5 } },
  ], beats: [{ t: tb(0.92), kind: "browLift", amp: 1.1 }] },
  { i: 10, dx: 0.1, keys: [
    { t: S3.a / FPS, a: { mode: "sit", expr: "side_eye", look: -0.9 } },
    { t: tb(0.3), a: { expr: "grin", look: -0.6, turn: -0.2 } },
    { t: tb(0.75), a: { expr: "sly_wink", look: -0.3 } },
  ], beats: [{ t: tb(0.8), kind: "nod", amp: 1 }] },
  { i: 6, keys: [{ t: S3.a / FPS, a: { mode: "sit", expr: "smug", look: -0.6 } }, { t: tb(0.5), a: { expr: "grin" } }] },
  { i: 2, keys: [{ t: S3.a / FPS, a: { mode: "sit", expr: "grin", look: 0.6 } }, { t: tb(0.4), a: { expr: "side_eye", look: 0.9 } }] },
  { i: 1, keys: [{ t: S3.a / FPS, a: { mode: "sit", expr: "neutral", look: 0.6 } }, { t: tb(0.3), a: { expr: "smug" } }] },
  { i: 8, keys: [{ t: S3.a / FPS, a: { mode: "sit", expr: "smug", look: 0.8 } }, { t: tb(0.6), a: { expr: "side_eye" } }] },
  { i: 7, keys: [{ t: S3.a / FPS, a: { mode: "sit", expr: "grin", look: 0.5 } }] },
  { i: 11, keys: [{ t: S3.a / FPS, a: { mode: "sit", expr: "side_eye", look: -0.8 } }] },
];

// ======================================================================================================
// shot 4: lunch chaos
// ======================================================================================================
const BELL = PT("school", "bell"), PILE = PT("school", "starPile", TE_P), SNOW = PT("school", "paperSnow");
/** the star mountain the teacher is buried in (to the chin) */
const PILE_R = 1.35, PILE_H = 1.22;
/** where each kid is in the chaos (hand placed so the wide reads): standing on the bench, on the desk, or sitting */
type Spot = { p: V3; up: boolean };
const DESK_Y = 0.735;
const ROW_Z = [-0.6, 1.1, 2.8];
const bench = (i: number, dx = 0): Spot => { const m = kidMark(i); return { p: [m[0] + dx, 0.42, m[2]], up: true }; };
const seat = (i: number, dx = 0): Spot => { const m = kidMark(i); return { p: [m[0] + dx, 0.42, m[2]], up: false }; };
const desk = (i: number, row: number, dx = 0): Spot => { const m = kidMark(i); return { p: [m[0] + dx, DESK_Y, ROW_Z[row] - 0.22], up: true }; };
const CHAOS: Record<number, Spot> = {
  1: bench(1), 2: desk(2, 0, 0.1), 3: seat(3), 4: bench(4, -0.05), 5: seat(5), 6: desk(6, 0, -0.1),
  7: seat(7), 8: seat(8), 9: desk(9, 1, 0.3), 10: desk(10, 1, 0.05), 11: bench(11),
  12: seat(12, 0.2), 13: bench(13, 0.15), 14: desk(14, 2, 0.05), 15: bench(15), 16: seat(16), 17: bench(17, -0.1),
};
/** the blizzard area (x -3.5..4.3, z -3.0..3.4) cut into rectangles: the nine desk tops (the stars settle on them at
 *  y 0.735) and the floor round them; ~3 stars / s / m2 everywhere (REVIEW_V1 polish: no stars sinking through desks) */
const BLIZZARD: { x: number; y: number; z: number; w: number; d: number; rate: number; seed: number }[] = (() => {
  const X0 = -3.5, X1 = 4.3, Z0 = -3.0, Z1 = 3.4, dens = 3.0, out: { x: number; y: number; z: number; w: number; d: number; rate: number; seed: number }[] = [];
  const rect = (x0: number, x1: number, z0: number, z1: number, y: number) => { if (x1 - x0 > 0.02 && z1 - z0 > 0.02) out.push({ x: (x0 + x1) / 2, y, z: (z0 + z1) / 2, w: x1 - x0, d: z1 - z0, rate: dens * (x1 - x0) * (z1 - z0), seed: 70 + out.length }); };
  const bands = ROW_Z.map((r) => [r - 0.2 - 0.25, r - 0.2 + 0.25] as [number, number]);
  const units: [number, number][] = [[-3.6, -1.6], [-1.0, 1.0], [1.6, 3.6]];
  let z = Z0;
  for (const [b0, b1] of bands) {
    rect(X0, X1, z, b0, 0);                                                                              // the floor before the row
    let x = X0;
    for (const [u0, u1] of units) { const a0 = Math.max(X0, u0); rect(x, a0, b0, b1, 0); rect(a0, Math.min(X1, u1), b0, b1, DESK_Y); x = Math.min(X1, u1); }
    rect(x, X1, b0, b1, 0);
    z = b1;
  }
  rect(X0, X1, z, Z1, 0);
  return out;
})();
/** the kids' reaction to the bell: when each one throws (s) */
const throwAt = (i: number) => T_BELL + 0.1 + 0.24 * hh(i, 63);
const kidChaos = (i: number, t: number, sp: Spot): Act => {
  const rate = 4.2 + 1.6 * hh(i, 64), tt = throwAt(i);
  const exprs: Act["expr"][] = ["tongue_out", "laugh", "grin", "evil_grin", "tongue_out", "laugh"];
  const ex = exprs[Math.floor(hh(i, 65) * 6 + t * 1.3) % 6];
  const base: Act = { mode: sp.up ? "stand" : "sit", expr: ex, look: Math.sin(t * 3 + i) * 0.5 };
  if (t >= tt - LEAD && t < tt + 0.62) {
    // the throw: both arms up, the stars leave the hands at the top
    const u = (t - tt) / 0.62;
    return { ...base, pose: "cheer", k: u, hold: u < 0.22 ? "paperStar" : null, hold2: u < 0.22 ? "paperStar" : null, expr: "laugh", hop: sp.up ? 0.14 * Math.sin(Math.PI * clamp01(u * 1.4)) : 0, lean: (hh(i, 66) - 0.5) * 8, lookY: -0.6 };
  }
  return { ...base, pose: "scissors", k: (t * rate + hh(i, 67)) % 1, side: (hh(i, 68) < 0.5 ? -1 : 1) as -1 | 1, hold: "scissors", hold2: "paperStar", tilt: 6 * Math.sin(t * 7 + i), lean: 2 * Math.sin(t * 5.3 + i * 2), hdy: -2 * Math.abs(Math.sin(t * 9 + i)) };
};
/** the scissors kid on his desk: two pairs at top speed, the big throw on the bell, then snipping again with a cackle */
const SK_DESK: V3 = [0.05, DESK_Y, ROW_Z[0] - 0.22];
const skChaos = (t: number): Act => {
  const tt = T_BELL + 0.06;
  if (t >= tt - LEAD && t < tt + 0.62) {
    const u = (t - tt) / 0.62;
    return { mode: "stand", pose: "cheer", k: u, hold: u < 0.2 ? "paperStar" : "scissors", hold2: u < 0.2 ? "paperStar" : "scissors", expr: "laugh", hop: 0.18 * Math.sin(Math.PI * clamp01(u * 1.3)), squash: -0.05 * Math.sin(Math.PI * clamp01(u * 1.3)), lookY: -0.7 };
  }
  const ex: Act["expr"] = t < T_BELL ? "evil_grin" : t < T_OWNS ? "laugh" : "evil_grin";
  return { mode: "stand", pose: "scissors", k: (t * 6.5) % 1, side: 1, hold: "scissors", hold2: "scissors", expr: ex, tilt: 7 * Math.sin(t * 9), lean: 3 * Math.sin(t * 6), hdy: -3 * Math.abs(Math.sin(t * 13)), brow: 2 + 2 * Math.sin(t * 11) };
};
/** the buried teacher: nervous, eyes darting, a jolt on the bell, a gulp on "scissors", frozen smile, sweat */
const TE4: ActKey[] = [
  { t: CUT_LUNCH / FPS - 0.5, a: { expr: "nervous", pose: "stand", hold: null, hold2: null, look: -0.6, lookY: -0.4, tilt: -6 } },
  { t: T_BELL + 0.05, a: { expr: "shock", look: 0.8, lookY: -0.6, brow: 4, tilt: 4 }, dur: 3 },
  { t: T_WHOLE, a: { expr: "nervous", look: -0.7, lookY: -0.5, brow: 1, tilt: -5 } },
  { t: T_CLASS + 0.05, a: { look: 0.6, lookY: -0.4, tilt: 3 } },
  { t: T_OWNS, a: { expr: "frozen_smile", look: 0, lookY: 0, lookAt: "cam", tilt: -2 } },
];
const TE4_BEATS: Beat[] = [{ t: T_BELL + 0.05, kind: "jolt", amp: 1.4 }, { t: T_SCISS, kind: "squash", amp: 1.2 }, { t: T_SCISS + 0.1, kind: "nod", amp: 0.8 }];

// ======================================================================================================
// cameras
// ======================================================================================================
const DEG = Math.PI / 180;
const rotY = (v: V3, a: number): V3 => [v[0] * Math.cos(a) + v[2] * Math.sin(a), v[1], -v[0] * Math.sin(a) + v[2] * Math.cos(a)];
/** shot 3, the announcement: a low medium close-up from the front-row aisle (the student's POV: she towers a little) */
const MCU3 = { pos: [1.38, 1.38, 0.55] as V3, look: [1.26, 1.33, -2.75] as V3, fov: 52 };
/** shot 3, the conspiracy: at seated eye level behind the scissors kid's row, looking at the board over the kids */
const CONSP = { pos: [1.0, 0.98, 3.62] as V3, look: [0.5, 0.5, -1.0] as V3, fov: 56 };
/** the macro on the sticker: the lens solved on the sticker itself (three passes: the card turns to the lens) */
const MACRO_OFF: V3 = [-0.3, -0.04, 0.55];
const macroCam = (f: number): Shot => {
  // SEAM 2 (TRANSITIONS pass): the macro holds its framing once the eye match is done, so her slap (which flies the
  // sticker down to the notebook) never drags the lens; the pull-back takes over from there
  const t = Math.min(f, shotById(3).a + 5) / FPS;
  let pos = add(add(TE_P, [0.33, 1.6, 0.0]), MACRO_OFF), look: V3 = add(TE_P, [0.33, 1.6, 0.0]);
  for (let i = 0; i < 3; i++) {
    const s = stickerAt(t, camInfo(pos, look));
    if (!s) break;
    look = s.p; pos = add(s.p, MACRO_OFF);
  }
  return { pos, look, fov: 30, roll: -0.05 };
};
/** the MCU: a slow arc round her (left to right), a creep in, the dutch on "any", a lift toward the raised star */
const mcuCam = (f: number): Shot => {
  const x = f - fOf(T_TEACH), k = Math.exp(-0.0016 * x), az = (-5 + 10 * smooth(x / 70)) * DEG;
  const d = rotY(v3.sub(MCU3.pos, MCU3.look), az);
  const up = smooth((f - fOf(T_ANY - 0.1)) / 14) * 0.05;
  return { pos: add(MCU3.look, d, k), look: add(MCU3.look, [0, up, 0]), fov: MCU3.fov, roll: -0.075 * smooth((f - fOf(T_ANY - 0.05)) / 14) };
};
/** the conspiracy after the arrival: a slow push toward the scissors kid, a punch on the evil grin */
const conspCam = (f: number): Shot => {
  const x = Math.max(0, f - fOf(T_PULL)), k = Math.exp(-0.0025 * x - 0.04 * smooth((f - fOf(T_STAR2)) / 6));
  const d = v3.sub(CONSP.pos, CONSP.look), aim: V3 = lerp(CONSP.look, [SK_P[0] - 0.12, 0.62, SK_P[2] - 2.4], smooth(x / 40) * 0.3);
  return { pos: add(aim, d, k), look: aim, fov: CONSP.fov, roll: 0.045 };
};
/** the fly back down the aisle: up over the front-row heads and down again behind the scissors kid (burst) */
const backCam = (f: number): Shot => {
  const A = full(mcuCam(f)), B = full(conspCam(f)), u = burst(0.24)((f - F_BACK) / BACK_DUR), ul = burst(0.3)((f - F_BACK) / BACK_DUR);
  const pos = bez(A.pos, [1.3, 1.95, 1.7], B.pos, u);
  return { pos, look: lerp(A.look, B.look, ul), fov: A.fov + (B.fov - A.fov) * u, roll: A.roll * (1 - u) + B.roll * u - 0.05 * Math.sin(Math.PI * u), cull: false };
};
/** shot 4: the wide from the back corner (the bell top right, the star mountain at the front) */
const WIDE4 = { pos: [-3.7, 3.22, 3.8] as V3, look: [0.7, 0.8, -1.2] as V3, fov: 60 };
/** shot 4 end: the buried teacher, close (stars raining in front) */
const BURIED = { pos: [1.08, 1.98, 0.42] as V3, look: [1.26, 1.22, -2.75] as V3, fov: 46 };
const wideCam = (f: number): Shot => {
  const x = f - CUT_LUNCH, k = Math.exp(-0.0045 * x - 0.03 * (1 - Math.exp(-x / 6)));
  return { pos: add(WIDE4.look, v3.sub(WIDE4.pos, WIDE4.look), k), look: WIDE4.look, fov: WIDE4.fov, roll: -0.025 };
};
/** the fly-through: a curve over the benches into the right aisle (burst ease), the aim swinging onto her; then a slow
 *  push and a tilt down with the falling stars (seam ③) */
const F_FLY = fOf(T_BELL + 0.3), F_FLY_DUR = 40;
const flyCam = (f: number): Shot => {
  const u = burst(0.26)((f - F_FLY) / F_FLY_DUR), ul = burst(0.2)((f - F_FLY + 4) / (F_FLY_DUR - 6)), A = full(wideCam(f));
  const pos = bez(A.pos, [0.15, 3.0, 1.7], BURIED.pos, u);
  const look = lerp(A.look, BURIED.look, ul);
  const late = Math.max(0, f - (F_FLY + F_FLY_DUR));
  const tilt = smooth((f - fOf(T_SCISS - 0.1)) / 22) * 0.26, k = Math.exp(-0.0028 * late);
  const p2 = add(BURIED.look, v3.sub(pos, BURIED.look), u >= 0.999 ? k : 1);
  return { pos: p2, look: add(look, [0, -tilt, 0]), fov: A.fov + (BURIED.fov - A.fov) * u, roll: A.roll * (1 - u) + 0.07 * Math.sin(Math.PI * u) - 0.035 * smooth(late / 20), cull: false };
};

export const CAMS: Record<number, Key[]> = {
  3: ordered([
    { f: S3.a - 12, s: macroCam },                                                                      // macro on the spinning sticker
    { f: S3.a + 5, dur: 28, ease: burst(0.3), path: "arc", s: mcuCam },                                              // pull back to her MCU (as the eye match releases: seam 2)
    { f: F_BACK, dur: 1, s: backCam },                                                                   // fly back down the aisle
  ]),
  4: [
    { f: CUT_LUNCH, s: wideCam },                                                                       // HARD CUT: the chaos
    { f: F_FLY, dur: 1, s: flyCam },                                                                     // through the storm to her
  ],
};
export const DOF: Dof[] = [
  { f: S3.a - 12, cInf: 15 },
  { f: S3.a + 6, dur: 16, cInf: 11 },
  { f: F_BACK + 14, dur: 12, cInf: 8, focus: () => [SK_P[0], SK_P[1] + 0.62, SK_P[2]] },
  { f: CUT_LUNCH, cInf: 0 },
  { f: F_FLY + 18, dur: 18, cInf: 9 },
];
export const KICKS: Kick[] = [[T_SLAP, 0.9], [T_BELL, 1.6], [T_SCISS, 0.6]];

// ======================================================================================================
// staging
// ======================================================================================================
/** the lunch bell ringing: the red gong card shaking over the real one, ring arcs and motion ticks (cut-out cards) */
const drawRing = (v: number) => (p: Pen) => {
  const g = p.g, C = 256;
  g.lineCap = "round";
  for (let k = 0; k < 3; k++) {
    const r = 92 + k * 52 + v * 10;
    for (const s of [-1, 1]) {
      const a0 = s > 0 ? -0.62 : Math.PI - 0.62, a1 = s > 0 ? 0.62 : Math.PI + 0.62;
      g.strokeStyle = INK; g.lineWidth = 22 - k * 4; g.beginPath(); g.arc(C, C, r, a0, a1); g.stroke();
      g.strokeStyle = "#fff6c8"; g.lineWidth = 11 - k * 2; g.beginPath(); g.arc(C, C, r, a0 + 0.04, a1 - 0.04); g.stroke();
    }
  }
};
const drawBell = (p: Pen) => {
  const g = p.g, C = 128;
  g.lineJoin = "round";
  // the gong: a red dome seen from the front, a chrome boss, the striker
  g.beginPath(); g.arc(C, C + 6, 84, 0, Math.PI * 2); g.fillStyle = "#c0392b"; g.fill(); g.lineWidth = 12; g.strokeStyle = INK; g.stroke();
  const gr = g.createRadialGradient(C - 26, C - 24, 6, C, C, 84); gr.addColorStop(0, "rgba(255,200,190,0.9)"); gr.addColorStop(0.5, "rgba(230,90,70,0.2)"); gr.addColorStop(1, "rgba(120,20,10,0.35)");
  g.beginPath(); g.arc(C, C + 6, 78, 0, Math.PI * 2); g.fillStyle = gr; g.fill();
  g.beginPath(); g.arc(C, C + 6, 20, 0, Math.PI * 2); g.fillStyle = "#d9dde2"; g.fill(); g.lineWidth = 8; g.stroke();
  g.beginPath(); g.moveTo(C + 50, C + 70); g.lineTo(C + 74, C + 104); g.lineWidth = 14; g.stroke();
  g.beginPath(); g.arc(C + 78, C + 110, 14, 0, Math.PI * 2); g.fillStyle = "#d9dde2"; g.fill(); g.lineWidth = 8; g.stroke();
};
const bellFx = (out: Stage, t: number) => {
  const u = (t - T_BELL) / 1.4;
  if (u < -0.02 || u > 1) return;
  const v = Math.floor(t * 30) % 4, k = 1 - smooth((u - 0.6) / 0.4), shake = 0.035 * Math.sin(t * 95) * k;
  const P = add(BELL, [-0.08, 0, 0]);
  out.fx.push({ key: "sbBell", cw: 256, ch: 256, draw: drawBell, x: P[0], y: P[1] + Math.abs(shake) * 0.5, z: P[2] + shake, w: 0.62, h: 0.62, rot: shake * 6, mode: "cut" });
  out.fx.push({ key: `sbRing|${v}`, cw: 512, ch: 512, draw: drawRing(v), x: P[0] - 0.03, y: P[1], z: P[2], w: 2.4 * k + 0.4, h: 2.4 * k + 0.4, rot: v % 2 ? 0.1 : -0.1, mode: "cut" });
  glint(out, add(P, [-0.05, 0.05, 0]), 0.7, k * (0.6 + 0.4 * (v % 2)), { gain: 2.4 });
};
/** a big paper star tumbling down through the frame centre at the end of shot 4 (seam ③'s matched object) */
const drawPaperStar = (step: number) => (p: Pen) => {
  const g = p.g, C = 128, a = (step / 16) * Math.PI * 2, sx = Math.max(0.08, Math.abs(Math.cos(a)));
  g.save(); g.translate(C, C); g.scale(sx, 1); g.rotate(0.1);
  const st = star5(112, 48);
  fillPath(g, st); g.fillStyle = Math.cos(a) >= 0 ? "#ffd23a" : "#f3c12e"; g.fill();
  g.save(); fillPath(g, st); g.clip(); g.strokeStyle = "rgba(160,110,20,0.35)"; g.lineWidth = 3;
  for (let y = -110; y < 110; y += 18) { g.beginPath(); g.moveTo(-120, y); g.lineTo(120, y + 6); g.stroke(); }
  g.restore();
  fillPath(g, st); g.lineWidth = 9 / Math.max(0.4, sx); g.strokeStyle = INK; g.lineJoin = "round"; g.stroke();
  g.restore();
};
// SEAM 3 (TRANSITIONS pass): the hero star crosses the frame centre on the fall-match dissolve (centred on shot 5's
// start), face-on there and tumbling faster away from it
const F_STAR_X = shotById(5).a, F_HERO_STAR = F_STAR_X - 34, STAR_Y0 = 0.08;
const starFlip = (f: number) => { const d = f - F_STAR_X; return 0.08 * d + 0.0012 * d * d * d; };
/** the hero paper star falling through the frame at frame f (world point) */
const heroStarAt = (f: number): V3 => {
  const t = (f - F_STAR_X) / FPS, c = BURIED.look, cam = BURIED.pos;
  const at = lerp(cam, c, 0.32);                                                   // ~1 m in front of the lens
  return [at[0] + 0.1 * Math.sin(t * 5.2), at[1] + STAR_Y0 - 0.85 * t - 0.05 * Math.sin(t * 7), at[2] + 0.05 * Math.cos(t * 4.1)];
};
/** seam ③ for the TRANSITIONS pass: the hero paper star (world point at frame f) and its radius (m) */
export const SEAM3 = { at: (f: number): V3 => heroStarAt(f), r: 0.11 };

const stage3 = (t: number, f: number, cam: CamInfo, out: Stage) => {
  void f;
  // the teacher and her sticker
  act(out, cam, t, teacherPut3(t));
  const s = stickerAt(t, cam);
  if (s) stickerCard(out, s.p, s.ang, s.d);
  if (Math.abs(t - T_SLAP) < 0.2) impact(out, s?.p ?? add(TE_P, [0, 1.3, 0.1]), 0.36, t, T_SLAP - 0.02);
  // the scissors kid (turned round on his bench) and the classmates
  const skA = track(t, SK3, {}, SK3_BEATS);
  const sk = act(out, cam, t, { who: T.scissorsKid, p: SK_P, a: skA, swaps: [T_BACK + 0.12, T_PULL] });
  if (t > T_PULL + 0.4) {
    const tip = tipWorld(cam, sk);
    if (tip) glint(out, toward(cam, add(tip, [0.03, 0.05, 0]), 0.06), 0.22, Math.max(0, Math.sin((t - T_PULL - 0.4) * 6.5)), { gain: 4 });
  }
  for (const m of MATES3) {
    const p0 = kidMark(m.i);
    const dx = m.dx0 === undefined ? (m.dx ?? 0) : m.dx0 + ((m.dx ?? 0) - m.dx0) * smooth((t - T_BACK - 0.1) / 0.25);
    act(out, cam, t, { who: crowd(m.i, "class"), p: [p0[0] + dx, p0[1], p0[2] + (m.dz ?? 0)], a: track(t, m.keys, {}, m.beats ?? []), idle: "hero" });
  }
};

const stage4 = (t: number, f: number, cam: CamInfo, out: Stage) => {
  // the star mountain with the teacher in it (her card sinks so only the head shows)
  heap(out, { p: PILE, r: PILE_R, h: PILE_H, paper: true, grow: { t0: CUT_LUNCH / FPS - 3, t1: T_END + 0.4, from: 0.92, ease: "inOut" }, seed: 12 });
  const tp = act(out, cam, t, { who: T.teacher, p: [TE_P[0], TE_P[1] - 0.04, TE_P[2] + 0.03], a: track(t, TE4, {}, TE4_BEATS), noBlob: true });
  const eye = cardEyeWorld(cam, tp, 1);
  for (const t0 of [CUT_LUNCH / FPS - 0.2, T_BELL + 0.35, T_CLASS, T_SCISS - 0.1]) sweat(out, add(eye.c, [0.12, 0.1, 0.04]), t, cam, { t0, side: 1, size: 0.12, mode: "bead", dur: 1.0 });
  // every kid snipping at top speed; the throw on the bell
  for (let i = 1; i <= 17; i++) {
    const sp = CHAOS[i], a = kidChaos(i, t, sp);
    const near = Math.hypot(sp.p[0] - cam.pos.x, sp.p[2] - cam.pos.z) < 4.2;
    act(out, cam, t, { who: crowd(i, "class"), p: sp.p, a, idle: near ? "hero" : "extra" });
    // the stars they throw: a burst up from their hands, fluttering down after
    const tt = throwAt(i);
    paperSnow(out, { c: [sp.p[0], sp.p[1] + (sp.up ? 1.35 : 0.85), sp.p[2]], size: 0.5, top: 0, t0: tt + 0.12, t1: tt + 0.3, rate: 45, up: 3.1, speed: 0.5, floor: 0, d: 0.13, seed: 30 + i });
  }
  // the scissors kid on his desk: two pairs, speed lines round the blades, the big throw
  act(out, cam, t, { who: T.scissorsKid, p: SK_DESK, a: skChaos(t) });
  speedLines(out, add(SK_DESK, [0, 1.0, 0.05]), t, cam, { t0: CUT_LUNCH / FPS - 0.1, t1: T_BELL, size: 0.9, n: 10, radial: true, gain: 0.9 });
  paperSnow(out, { c: add(SK_DESK, [0, 1.5, 0]), size: 0.7, top: 0, t0: T_BELL + 0.2, t1: T_BELL + 0.42, rate: 110, up: 3.6, speed: 0.4, floor: 0, d: 0.14, seed: 29 });
  // the blizzard over the whole room (already going at the cut), and the curtain of stars falling in front of her
  for (const L of BLIZZARD) paperSnow(out, { c: [L.x, L.y, L.z], size: [L.w, L.d], top: 3.3 - L.y, t0: CUT_LUNCH / FPS - 4.5, t1: T_END + 1, rate: L.rate, speed: 0.85, floor: L.y, d: 0.12, seed: L.seed });
  paperSnow(out, { c: [TE_P[0] - 0.05, 0, TE_P[2] + 1.45], size: [2.1, 1.7], top: 3.2, t0: T_WHOLE - 0.9, t1: T_END + 1, rate: 110, speed: 0.75, floor: 0, d: 0.11, seed: 23 });
  // the hero paper star tumbling through the frame at the end
  if (f >= F_HERO_STAR - 2) {
    const P = heroStarAt(f), st = ((Math.round((starFlip(f) / (Math.PI * 2)) * 16) % 16) + 16) % 16;
    out.fx.push({ key: `sbPStar|${st}`, cw: 256, ch: 256, draw: drawPaperStar(st), x: P[0], y: P[1], z: P[2], w: 0.24, h: 0.24, rot: 0.3 * Math.sin((f - F_HERO_STAR) * 0.12), mode: "cut" });
  }
  // the lunch bell rings
  bellFx(out, t);
};

export const stage = (shot: ShotDef, t: number, f: number, cam: CamInfo, out: Stage) => {
  if (shot.id === 4) stage4(t, f, cam, out);
  else stage3(t, f, cam, out);
};
void glide; void mixCam; void S4; void T_STAR; void T_PAPER;
