// SCENE-COURTYARD: the courtyard's people, shared by hook.ts (1), argue.ts (11-15) and payoff.ts (18a-19b).
// Every character is staged FRONT-ON or IN PROFILE (the cards have no back view):
//   Birbal      front-on, squatting on his heels right of his fire. His eyes stay on the fire in every shot of the film
//               (lookAt FIRE in his base act: no key ever moves them up). The palm-leaf fan lives in his LEFT hand (the
//               fire side: fanning and pointing), the next twig in his RIGHT hand. One small red dot (rcast.ts).
//   the emperor front-on (or in profile while he walks in, shot 11). THE PLUME IS HIS MOOD: plumed(R.akbar, mood) per
//               frame; mood keys below (bend = a question mark, lift = upright, sway = a shake / a whip).
//   the cat     on the woodpile, facing the pot, staring up (animals.ts catCue), with its own idle.
//   the guest   the poor man under a quilt on the charpai from shot 12 (poorManIn("quilt"), cross-legged, a clay cup).
// Acting keys come from scenes/anim.ts track(); every key is anchored to a word (timing.ts atIn / shots.ts BEATS) and
// lands LEAD (2 f) before it (track() applies the lead).
import type { Stage, CamInfo, Place } from "../cast";
import type { Pen } from "../toon";
import type { V3 } from "../sets/types";
import { R, plumed, plumeShake, poorManIn } from "../rcast";
import type { Char } from "../rcast";
import { catCue } from "../animals";
import type { CatCue } from "../animals";
import { act, M, PT } from "./kit";
import type { Put } from "./kit";
import type { Act } from "./anim";
import { fire } from "../fxin";
import { sparks } from "../fx2";
import { atIn, smooth, FPS } from "../timing";
import * as FX from "../fx_beats";

// ---------------- the courtyard's places (the set contract: names only; the numbers are the set's) ----------------
export const FIRE = PT("courtyard", "fire"), POT = PT("courtyard", "potHang"), CATP = PT("courtyard", "cat"), LAMP = PT("courtyard", "lampWindow");
export const MK = {
  birbal: M("courtyard", "birbal"), emperor: M("courtyard", "emperor"), emperorEnter: M("courtyard", "emperorEnter"), poorMan: M("courtyard", "poorMan"),
  payEmperor: M("courtyard", "payEmperor"), payMan: M("courtyard", "payMan"), owner: M("courtyard", "owner"), contractor: M("courtyard", "contractor"),
};
/** card scales (rcast.ts) */
export const SC = { birbal: R.birbal.s ?? 1, akbar: R.akbar.s ?? 1, poorMan: R.poorMan.s ?? 1 };
/** eye points for the lens's focus (camkit LENS table: about 1.44 m standing, 0.95 squatting, x the card scale) */
export const eyesOf = (m: V3, h: number): V3 => [m[0], m[1] + h, m[2]];
export const BIRBAL_EYES = eyesOf(MK.birbal, 0.95 * SC.birbal), EMPEROR_EYES = eyesOf(MK.emperor, 1.44 * SC.akbar);
/** Birbal's head (where the emperor's insults are aimed) and the cat's head */
export const BIRBAL_HEAD = eyesOf(MK.birbal, 0.95 * SC.birbal), CAT_HEAD: V3 = [CATP[0] + 0.05, CATP[1] + 0.36, CATP[2]];

/** a word's onset (s) in a script line: the anchor of every key */
export const W = (line: number, word: string, occ = 1) => atIn(line, word, occ);
/** frames -> seconds */
export const fs = (n: number) => n / FPS;

/** A NUMBER THAT MOVES ON WORDS: keys [t, value, dur frames = 6]: from LEAD (2 f) before t the value eases (smooth)
 *  from where it was to `value` over dur frames. Pure function of t. (Plume moods, the cat's head, a lid.) */
export const kf = (t: number, keys: readonly (readonly [number, number, number?])[]): number => {
  let v = keys.length ? keys[0][1] : 0;
  for (let i = 1; i < keys.length; i++) {
    const [t0, to, d = 6] = keys[i], s = t0 - 2 / FPS;
    if (t < s) break;
    v = v + (to - v) * smooth(((t - s) * FPS) / Math.max(1, d));
  }
  return v;
};

// ---------------- the people ----------------
/** BIRBAL, front-on, squatting by his fire, eyes on the fire (the base act; keys never take his eyes off it) */
export const BIRBAL_BASE: Act = { mode: "squat", lookAt: FIRE, expr: "talk_smile" };
/** one fanning stroke over a cycle x 0..1 (toon.ts fanStroke: -1 cocked, +1 the quick flap down, back up) */
const stroke = (x: number) => (x < 0.32 ? -Math.cos((Math.PI * x) / 0.32) : Math.cos((Math.PI * (x - 0.32)) / 0.68));
/** THE FAN ACROSS: his fan is in the RIGHT hand (the left one feeds the twigs and raises the finger, on the side that
 *  faces the frame's centre), so to fan the fire on his left the right hand reaches ACROSS his body to a point just
 *  above the flame's near side, flapping with each stroke (pose "fan", side 1). Pure: from the act's own k and amp. */
export const fanAcross = (a: Act, m: V3 = MK.birbal, h = 1): Act => {
  // the act being left in a pose blend (a.from, nested) gets the same reach, or its arm would jump on the key's first frame
  const from = a.from ? fanAcross(a.from, m, h) : undefined, b: Act = from === a.from ? a : { ...a, from };
  if (b.pose !== "fan" || b.side !== 1) return b;
  const st = stroke((((b.k ?? 0) % 1) + 1) % 1) * (b.amp ?? 1);
  return { ...b, reach: { side: 1, at: [m[0] - 0.33 * h - 0.025 * st, m[1] + (0.55 + 0.05 * st) * h, m[2] + 0.06], amt: 1 } };
};
/** THE TWIG IN HIS FINGERS (pose "feed", left hand): the hand carries it toward `at` as k rises (Act.reach), so the
 *  twig is held out where it reads (TALK: above the 62 % line) before the flick sends it into the flame. Applied to the
 *  blend's source act too (no jump when he leaves the pose) */
export const feedReach = (a: Act, at: V3, k1 = 0.6): Act => {
  const from = a.from ? feedReach(a.from, at, k1) : undefined, b: Act = from === a.from ? a : { ...a, from };
  return b.pose === "feed" && b.side === -1 ? { ...b, reach: { side: -1, at, amt: Math.min(1, Math.max(0, (b.k ?? 0) / k1)) } } : b;
};
/** ONE CARD MARGIN PER CHARACTER for the whole scene (design units): kit.act pads a card by the pose (a long reach),
 *  and a pad that changes between two poses moves the card on that frame (the pop at 1424). The largest pad each one
 *  needs, always: Birbal (the fan aimed: 170), the emperor and the owner (a pointing arm: 70), the contractor (fan: 60) */
export const PAD = { birbal: 170, akbar: 70, owner: 70, contractor: 60 } as const;
export const birbal = (out: Stage, cam: CamInfo, t: number, a: Act, x: Partial<Put> = {}): Place =>
  act(out, cam, t, { who: R.birbal, p: MK.birbal, a: { ...fanAcross(a), lookAt: FIRE }, pad: PAD.birbal, ...x });
/** THE EMPEROR with his plume's mood (bend 0..1 a question mark, lift 0..1.2 upright, sway deg) */
export type Mood = { bend?: number; lift?: number; sway?: number };
export const emperor = (out: Stage, cam: CamInfo, t: number, p: V3, a: Act, mood: Mood, x: Partial<Put> = {}): Place =>
  act(out, cam, t, { who: plumed(R.akbar, mood), p, a, pad: PAD.akbar, ...x });
/** the plume shaking while he laughs (amp 0..1, eased in and out by the caller) */
export const shake = plumeShake;
/** THE CAT on the woodpile: facing the pot (screen right), staring up unless told otherwise */
export const cat = (out: Stage, cam: CamInfo, t: number, o: Partial<CatCue> = {}): Place => catCue(out, cam, { p: CATP, t, dir: 1, ...o });
/** THE GUEST: the poor man under the quilt on the charpai (cross-legged, a clay cup) */
export const GUEST: Char = poorManIn("quilt");
export const guest = (out: Stage, cam: CamInfo, t: number, a: Act, x: Partial<Put> = {}): Place =>
  act(out, cam, t, { who: GUEST, p: MK.poorMan, a: { mode: "cross", ...a }, noBlob: true, ...x });
/** the guest's sips: k of pose "sip" at time t (a sip every `every` s, the cup up for about a second) */
export const sipK = (t: number, every = 3.4, off = 0) => {
  const x = (((t + off) % every) + every) % every;
  return x < 0.35 ? smooth(x / 0.35) : x < 1.0 ? 1 : x < 1.35 ? 1 - smooth((x - 1.0) / 0.35) : 0;
};

// ---------------- the fire ----------------
/** ONE TWIG LANDS at t0: the flames jump (a second flame over the set's, easing back), a few small sparks rise */
export const twigFlare = (out: Stage, cam: CamInfo, t: number, t0: number, size = 1) => {
  const u = t - t0;
  if (u < 0 || u > 1.4) return;
  const k = u < 0.12 ? smooth(u / 0.12) : 1 - smooth((u - 0.12) / 1.25);
  // fxin.fire's own light is all-or-nothing (a switch would pop the scene's lighting): our own glow, eased with k
  fire(out, [FIRE[0] + 0.02, 0.05, FIRE[2] + 0.02], 0.3 * size, t, { k, seed: 7, gain: 2.0, light: false });
  if (k > 0.01) out.glows.push({ p: [FIRE[0] + 0.02, 0.05 + 0.14 * size * k, FIRE[2] + 0.02], col: [1.6 * k, 0.75 * k, 0.22 * k], r: 2.5 });
  sparks(out, [FIRE[0], FIRE[1] + 0.05, FIRE[2]], t, cam, { t0, n: 9, speed: 0.9 * size, size: 0.018 * size, seed: 5, flash: false, light: false });
};
/** ONE TWIG TOSSED into the fire: released at `from` (his fingers) at t0, a short arc that lands in the flame `dur` s
 *  later, turning end over end once (a small card drawn like toon.ts's twig) */
const drawTwig = (p: Pen) => {
  const g = p.g;
  g.lineCap = "round"; g.lineJoin = "round";
  const stick = (w: number, col: string) => { g.strokeStyle = col; g.lineWidth = w; g.beginPath(); g.moveTo(10, 34); g.lineTo(60, 30); g.lineTo(110, 35); g.lineTo(150, 31); g.moveTo(84, 33); g.lineTo(108, 18); g.lineTo(122, 12); g.stroke(); };
  stick(15, "#241726"); stick(8, "#8a5a34");
};
export const twigToss = (out: Stage, t: number, t0: number, from: V3, dur = 0.32) => {
  const u = (t - t0) / dur;
  if (u < 0 || u >= 1) return;
  const to: V3 = [FIRE[0] + 0.03, FIRE[1] - 0.04, FIRE[2] + 0.02], arc = 0.16 + 0.25 * Math.max(0, from[1] - to[1]);
  const x = from[0] + (to[0] - from[0]) * u, y = from[1] + (to[1] - from[1]) * u + 4 * arc * u * (1 - u), z = from[2] + (to[2] - from[2]) * u;
  out.fx.push({ key: "cytwig", cw: 160, ch: 48, draw: drawTwig, x, y, z, w: 0.15, h: 0.045, rot: 0.6 + 5.2 * u, mode: "cut" });
};
/** a warm glow from the fire on a face (the set lights the scene; this is the close-up's extra) */
export const fireGlow = (out: Stage, t: number, p: V3, r = 1.4, k = 1) => {
  const fl = 0.85 + 0.15 * Math.sin(t * 9.1) * Math.sin(t * 5.3 + 0.7);
  out.glows.push({ p, col: [1.25 * fl * k, 0.6 * fl * k, 0.22 * fl * k], r });
};

/** breath for everyone placed so far (the LAST line of a period stage) */
export const breathe = (out: Stage, cam: CamInfo, t: number) => FX.breathAll(out, cam, t);
