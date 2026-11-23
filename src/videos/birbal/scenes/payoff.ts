// PAYOFF: shots 18a, 18b, 18c, 19a, 19b (lines 18-19, courtyard). Owner SCENE-COURTYARD.
//   18a  MATCH 2 (a FIRE match): the tile view dissolves into TALL. "Akbar looks at the pot.": hand on his chin, his
//        head tips slowly back to the pot; the plume curls into a question mark.
//   18b  HARD CUT 3 (laugh_cu). "Then at the fire.": his eyes drop to the fire, its glow on his face, a frown. "Then
//        he": the eyes go wide. "laughs": the big laugh that scrunches his whole face, the body heaving, a hand slapping
//        his thigh, the plume shaking. The cat on the woodpile lays its ears flat and gives him its offended look.
//   18c  T14, 8 f crossfade: the payment two-shot. Still chuckling, he holds the casket in his own hands; the lid lifts
//        on "pays" and gold light falls on the poor man's face; on "man" he holds it out, tipped; on "every" the poor
//        man takes it and sags under the weight; on "coin" he grins. The pot still hangs high behind them.
//   19a  8 f crossfade back to the tall master at blue hour ("And to this day"): the guest hugs his casket on the
//        charpai, the emperor (hands on hips) chuckles at him, Birbal fans his fire.
//   19b  T15, the staged TIME DISSOLVE (camera locked): today. The contractor squats where Birbal sat and fans the
//        chai stove, eyes on his glass; a long sip on "drags on forever". The house owner, hands on hips where the
//        emperor stood, taps her foot, rolls her eyes and asks the last line. On "khichdi" he looks up at US with a
//        tiny smile and one raised finger. A cat dozes on the cement bags. A slow push after the dissolve.
import type { Key, Dof } from "../camkit";
import { LENS_PX } from "../camkit";
import type { ShotDef } from "../shots";
import type { Stage, CamInfo } from "../cast";
import type { View, V3 } from "../sets/types";
import { BEATS, shotByLabel } from "../shots";
import { V, hold, pushTo, HOLD, SLOW } from "./shotkit";
import { track, speechBeats } from "./anim";
import type { Act, ActKey, Beat } from "./anim";
import { act, PT, tipWorld, stepTo } from "./kit";
import { R } from "../rcast";
import * as FX from "../fx_beats";
import { steam } from "../fx2";
import {
  MK, FIRE, POT, BIRBAL_HEAD, EMPEROR_EYES, SC, BIRBAL_BASE,
  W, kf, birbal, emperor, shake, cat, guest, fireGlow, fanAcross, breathe, eyesOf, PAD,
} from "./courtyard_cast";

/** the emperor stands well left of the woodpile in the courtyard shots (a clear gap to the cat: no arm round it) */
const EMP_X = -1.0;
const S18A = shotByLabel("18a"), S18B = shotByLabel("18b"), S18C = shotByLabel("18c"), S19A = shotByLabel("19a"), S19B = shotByLabel("19b");

// ---------------- camera ----------------
const TALL = V("courtyard", "tall");
/** the end of the last push: the tall master 1.15x tighter, aimed a little right of the hearth (x 0.1: the owner keeps
 *  her place at the left edge, the contractor and the pot stay in) */
const TODAY_END: View = { pos: [0.1, TALL.pos[1] + 0.04, TALL.pos[2] / 1.15], look: [0.1, TALL.look[1] + 0.04, 0], fov: TALL.fov };
/** 19a-19b: ONE camera function across the time dissolve (locked); the push starts after the dissolve window and lands
 *  on the last frame */
const PUSH0 = S19B.a + 17, LAST_F = S19B.b - 1;
const LAST = pushTo(hold(TALL, S19A.a, SLOW), TODAY_END, LAST_F, LAST_F - PUSH0);
export const CAMS: Record<number, Key[]> = {
  /** MATCH 2 arrives here: exactly VIEWS.tall at shot 18a's first frame */
  18.1: [{ f: S18A.a, s: hold(TALL, S18A.a, HOLD) }],
  18.2: [{ f: S18B.a, s: hold(V("courtyard", "laugh_cu"), S18B.a, HOLD) }],
  18.3: [{ f: S18C.a, s: hold(V("courtyard", "pay"), S18C.a, HOLD) }],
  19.1: [{ f: S19A.a, s: LAST }], 19.2: [{ f: S19A.a, s: LAST }],
};
export const DOF: Dof[] = [
  { f: S18A.a, cInf: LENS_PX.master },
  { f: S18B.a, cInf: LENS_PX.close, focus: () => EMPEROR_EYES },
  { f: S18C.a, cInf: LENS_PX.talk, focus: () => PT("courtyard", "casket") },
  { f: S19A.a, cInf: LENS_PX.master },
];

// ---------------- the named times (s) ----------------
export const PAYOFF_T = {
  /** 18b: the eyes drop to the fire; they go wide; the laugh */
  drop: BEATS["18b"], wide: BEATS["18.then2"], laugh: BEATS["18.laughs"],
  /** 18c: the lid lifts (FX.T.lid18), the casket changes hands, the grin */
  lid: FX.T.lid18, give: W(18, "man"), take: BEATS["18.every"] - 0.04, grin: BEATS["18.coin"],
  /** 19b: the long sip, the look up at us */
  sip: W(19, "drags"), look: BEATS["19.khichdi"],
  /** 19b: the chai glass reaches the contractor's lips (the slurp; SOUND): the sip key lands 2 f early, 12 f up */
  lips: W(19, "drags") + 0.2 - 2 / 30 + 12 / 30,
};

// ---------------- the emperor ----------------
/** 18a-18b: one act (front-on, the emperor mark): thinking, the pot, the fire, the realisation, the laugh */
const EMP18: ActKey[] = [
  { t: S18A.a / 30 - 0.4, a: { pose: "fold", side: 1, k: 0, rate: 0, expr: "deadpan", lookAt: BIRBAL_HEAD, nod: 0.1, turn: 0.35 } },
  // "Akbar looks at the pot.": the head tips slowly back, eyes up the rig
  { t: BEATS["18a"] + 0.05, a: { lookAt: POT }, dur: 6 },
  { t: W(18, "looks"), a: { nod: -1.0, turn: 0.4, tilt: 7, expr: "stern", brow: 0.3 }, dur: 16 },
  { t: BEATS["18.pot"], a: { brow: 1.1 }, dur: 8 },
  // 18b "Then at the fire.": the eyes drop to the flame; a frown; the fingers drum on the chin
  { t: PAYOFF_T.drop, a: { lookAt: FIRE, nod: 0.3, turn: 0.25, tilt: 0, expr: "stern", brow: -1.5, rate: 2.2 }, dur: 8 },
  // "Then he": the eyes go wide; a flick up to the pot and back
  { t: PAYOFF_T.wide, a: { expr: "shock", brow: 1.2, nod: 0.05, rate: 0 }, dur: 4 },
  { t: PAYOFF_T.wide + 0.1, a: { lookAt: POT }, dur: 3 },
  // "laughs": the big laugh: the head goes back, the hand slaps the thigh, the body heaves
  { t: PAYOFF_T.laugh, a: { expr: "laugh", pose: "kneeslap", side: -1, k: 0, rate: 1.5, nod: -0.1, turn: 0.1, brow: 0, laugh: 1.2 }, dur: 5 },
];
const EMP18_BEATS: Beat[] = [
  { t: PAYOFF_T.drop, kind: "nod", amp: 0.4 },
  { t: PAYOFF_T.wide, kind: "jolt", amp: 0.9 },
  { t: PAYOFF_T.wide, kind: "browLift", amp: 1.0, dur: 10 },
  { t: PAYOFF_T.laugh, kind: "squash", amp: 1.2 },
];
const moodAt = (t: number) => ({
  bend: kf(t, [[0, 0.35], [W(18, "looks"), 0.8, 16], [PAYOFF_T.wide, 0, 6]]),
  lift: kf(t, [[0, 0.5], [PAYOFF_T.wide, 0.95, 5], [PAYOFF_T.laugh + 1.2, 0.7, 20]]),
  sway: shake(t, kf(t, [[0, 0], [PAYOFF_T.laugh, 1, 3], [S18C.a / 30 + 0.3, 0.55, 20], [PAYOFF_T.give, 0.25, 12], [PAYOFF_T.grin, 0.6, 4], [PAYOFF_T.grin + 0.8, 0.3, 14]]))
    + kf(t, [[0, 0], [PAYOFF_T.wide, -12, 4], [PAYOFF_T.wide + 0.16, 0, 9]]),
});

/** 18c: the payment, the lid lifts on "pays" (the casket's own phase: "casket@k") */
const lidAt = (t: number) => Math.round(kf(t, [[0, 0], [PAYOFF_T.lid + 2 / 30, 1, 8]]) * 6) / 6;
const casketIn = (t: number) => `casket@${lidAt(t)}`;
/** the lid's phase on every casket the act draws, the pose blend's source included (no closed lid for a frame) */
const withLid = (a: Act, t: number): Act => {
  const from = a.from ? withLid(a.from, t) : undefined, cask = typeof a.hold === "string" && a.hold.startsWith("casket");
  return from === a.from && !cask ? a : { ...a, ...(from ? { from } : {}), ...(cask ? { hold: casketIn(t) } : {}) };
};
const POOR_HEAD: V3 = eyesOf(MK.payMan, 1.44 * SC.poorMan);
const EMP18C: ActKey[] = [
  { t: S18C.a / 30 - 0.4, a: { pose: "give", side: 1, hold: "casket@0", k: 0, expr: "laugh", laugh: 0.6, nod: -0.05, turn: 0.3, lookAt: POOR_HEAD } },
  { t: PAYOFF_T.lid - 0.1, a: { k: 0.3 }, dur: 8 },
  { t: PAYOFF_T.lid + 0.15, a: { expr: "grin", laugh: 0.3 }, dur: 8 },
  // "the man": held out to him and tipped
  { t: PAYOFF_T.give, a: { k: 1, nod: 0.1 }, dur: 12 },
  // "every": let go; hands to the hips, and the laugh comes back on "coin"
  // the handoff: he lets go on the frame the man's arms take it (the man's key lands 2 f earlier, 6 f long)
  { t: PAYOFF_T.take + 1 / 30, a: { hold: null }, dur: 1 },
  { t: PAYOFF_T.take + 0.16, a: { pose: "hips", k: 0, nod: -0.05 }, dur: 8 },
  { t: PAYOFF_T.grin, a: { expr: "laugh", laugh: 0.7, nod: -0.2 }, dur: 5 },
];
const EMP18C_BEATS: Beat[] = [{ t: PAYOFF_T.give, kind: "nod", amp: 0.5 }, { t: PAYOFF_T.give + 0.05, kind: "step", amp: 0.6, dur: 10 }, { t: PAYOFF_T.grin, kind: "squash", amp: 0.7 }];
/** the poor man: awe at the gold, one step in, takes it, sags under the weight, grins */
const POOR18C: ActKey[] = [
  { t: S18C.a / 30 - 0.4, a: { pose: "out", side: -1, expr: "awe", lookAt: PT("courtyard", "casket"), nod: 0.15 } },
  { t: PAYOFF_T.lid + 0.1, a: { expr: "awe", brow: 0.6, nod: 0.05 }, dur: 6 },
  // lands half a frame before the emperor lets go: the casket shows in his arms on the very frame it leaves the emperor's
  { t: PAYOFF_T.take - 1.5 / 30, a: { pose: "heavy", side: -1, hold: "casket@1", k: 0, expr: "shock", brow: 1 }, dur: 6 },
  { t: PAYOFF_T.take + 0.25, a: { expr: "cradle_awe", brow: 0.3 }, dur: 8 },
  { t: PAYOFF_T.take + 0.1, a: { k: 1 }, dur: 10 },
  { t: PAYOFF_T.grin, a: { expr: "grin", brow: 0, nod: -0.1, lookAt: EMPEROR_EYES }, dur: 6 },
];
const POOR18C_BEATS: Beat[] = [{ t: PAYOFF_T.lid + 0.1, kind: "browLift", amp: 1.2, dur: 20 }, { t: PAYOFF_T.take + 0.05, kind: "sag", amp: 1.1, dur: 70 }, { t: PAYOFF_T.grin + 0.1, kind: "nod", amp: 0.6 }];
/** his one step in toward the casket (on "the man"), and the weight's one step back (after "every") */
const POOR_IN: V3 = [MK.payMan[0] - 0.44, MK.payMan[1], MK.payMan[2] + 0.04], POOR_BACK: V3 = [MK.payMan[0] - 0.36, MK.payMan[1], MK.payMan[2] + 0.04];
const BACK_T = PAYOFF_T.take + 0.12;
const POOR_AT: V3 = [MK.payMan[0], MK.payMan[1], MK.payMan[2] + 0.04];
const poorFeet = (t: number): V3 => (t < BACK_T ? stepTo(POOR_AT, POOR_IN, t, PAYOFF_T.give, 10).p : stepTo(POOR_IN, POOR_BACK, t, BACK_T, 12).p);
/** ... and the emperor's one step toward him: the casket meets the man's hands at the set's POINT "casket" */
const EMP_IN: V3 = [MK.payEmperor[0] + 0.08, MK.payEmperor[1], MK.payEmperor[2]];

/** 19a: hands on hips, chuckling at his guest (the owner takes his place and his pose in 19b) */
const GUEST_HEAD: V3 = eyesOf(MK.poorMan, 0.95 * SC.poorMan);
const EMP19: ActKey[] = [
  { t: S19A.a / 30 - 0.4, a: { pose: "hips", expr: "grin", laugh: 0.4, lookAt: GUEST_HEAD, turn: 0.35, nod: -0.05 } },
  { t: W(19, "to"), a: { expr: "laugh", laugh: 0.5 }, dur: 6 },
  { t: BEATS["19.day"], a: { expr: "smile_closed", nod: 0.1 }, dur: 8 },
];

// ---------------- Birbal (18a-19a: one act; fanning gently, eyes on the fire, a small smile at the laugh) ----------
const FAN0 = 63, FAN_RATE = 1.3;
/** a slow sway (deg of card lean) for the living layer on top of the keys */
const sway = (t: number, amp: number, per: number, ph = 0) => amp * Math.sin(2 * Math.PI * (t / per + ph));
const BIRBAL_PAY: ActKey[] = [
  { t: FAN0, a: { ...BIRBAL_BASE, pose: "fan", side: 1, hold: "palmFan", hold2: null, k: 0, rate: FAN_RATE, amp: 0.75 } },
  { t: PAYOFF_T.laugh + 0.3, a: { expr: "confident" }, dur: 10 },
  { t: BEATS["19a"], a: { expr: "talk_smile" }, dur: 10 },
];

// ---------------- the cat ----------------
const catPay = (t: number) => ({
  up: kf(t, [[0, 0.88], [PAYOFF_T.laugh + 0.25, 0.35, 6], [PAYOFF_T.laugh + 1.3, 0.88, 10]]),
  turn: kf(t, [[0, 0], [PAYOFF_T.laugh + 0.25, 1, 6], [PAYOFF_T.laugh + 1.3, 0, 10]]),
  look: kf(t, [[0, 0], [PAYOFF_T.laugh + 0.3, -0.9, 3], [PAYOFF_T.laugh + 1.25, 0, 4]]),
  flat: kf(t, [[0, 0], [PAYOFF_T.laugh, 1, 3], [PAYOFF_T.laugh + 1.5, 0, 12]]),
  expr: t >= PAYOFF_T.laugh - 0.07 && t < PAYOFF_T.laugh + 1.35 ? "offended" as const : "calm" as const,
  flick: kf(t, [[0, 0], [PAYOFF_T.laugh, 1, 2], [PAYOFF_T.laugh + 0.2, -0.6, 4], [PAYOFF_T.laugh + 0.45, 0, 8]]),
});

// ---------------- today (19b) ----------------
/** the contractor's chai glass (his left hand on the knee): where his eyes are until "khichdi" */
const CHAI: V3 = [MK.contractor[0] - 0.22, 0.42, MK.contractor[2] + 0.05];
const CON_HEAD: V3 = eyesOf(MK.contractor, 0.95 * (R.contractor.s ?? 1));
const CONTRACTOR: ActKey[] = [
  { t: 68, a: { mode: "squat", pose: "fan", side: 1, hold: "palmFan", hold2: "chaiGlass", k: 0, rate: 1.4, amp: 0.75, expr: "talk_smile", lookAt: CHAI, nod: 0.3 } },
  // "drags on forever": one long, slow sip
  { t: PAYOFF_T.sip, a: { pose: "sip", side: -1, hold: "chaiGlass", hold2: "palmFan", k: 0, rate: 0 }, dur: 9 },
  { t: PAYOFF_T.sip + 0.2, a: { k: 1, expr: "serene", nod: 0 }, dur: 12 },
  { t: BEATS["19.hindi"] - 0.05, a: { k: 0, expr: "talk_smile", nod: 0.2 }, dur: 9 },
  { t: BEATS["19.hindi"] + 0.3, a: { pose: "fan", side: 1, hold: "palmFan", hold2: "chaiGlass", k: 0, rate: 1.4, amp: 0.75 }, dur: 7 },
  { t: BEATS["19.cooking"], a: { expr: "side_eye", lookAt: eyesOf(MK.owner, 1.44 * (R.owner.s ?? 1)), nod: 0.05 }, dur: 4 },
  { t: BEATS["19.birbal"] + 0.1, a: { expr: "talk_smile", lookAt: CHAI, nod: 0.3 }, dur: 5 },
  // "khichdi": he looks up at US, a tiny smile, one raised finger (the glass still in that hand)
  { t: PAYOFF_T.look, a: { pose: "finger", side: 1, hold: "palmFanLow", hold2: "chaiGlass", k: 0, rate: 0, lookAt: "cam", nod: -0.15, turn: 0, expr: "smile" }, dur: 8 },
  { t: PAYOFF_T.look + 0.2, a: { rate: 1.2 }, dur: 4 },
];
const CONTRACTOR_BEATS: Beat[] = [{ t: PAYOFF_T.look, kind: "jolt", amp: 0.6 }, { t: PAYOFF_T.look, kind: "browLift", amp: 1.2, dur: 16 }, { t: PAYOFF_T.look + 0.06, kind: "nod", amp: -0.4 }];
/** the owner's pointing hand at the contractor (k of pose "aim", screen turns: right and a little down, under the board) */
const OWNER_POT_K = 0.03;
const OWNER: ActKey[] = [
  { t: 68, a: { pose: "tap", k: 0, rate: 2.4, expr: "stern", lookAt: CON_HEAD, turn: 0.35, hold: "phone" } },
  // "drags on": her eyes go to the board, then up the scaffolding; "forever": the eye-roll
  { t: BEATS["19.job"], a: { lookAt: PT("courtyard", "board"), brow: 0.8 }, dur: 6 },
  { t: BEATS["19.forever"], a: { expr: "eyeroll", lookAt: POT }, dur: 5 },
  { t: BEATS["19.forever"] + 0.6, a: { expr: "stern", brow: 0.8, lookAt: CON_HEAD }, dur: 6 },
  // "Hindi speakers ask": the finger at him
  { t: BEATS["19.hindi"], a: { pose: "aim", side: 1, k: OWNER_POT_K + 0.04, rate: 0, hold: null, hold2: "phone", expr: "scoff" }, dur: 9 },
  // "are you cooking Birbal ki khichdi?": she asks it (lip-synced), leaning in, the finger up at the pot (the emperor's
  // jab, a few hundred years later)
  { t: W(19, "are"), a: { k: OWNER_POT_K, talk: true, bend: 7, turn: 0.45, lookAt: CON_HEAD }, dur: 7 },
  { t: BEATS["19.cooking"], a: { k: OWNER_POT_K - 0.04 }, dur: 3 },
  { t: BEATS["19.cooking"] + 0.12, a: { k: OWNER_POT_K }, dur: 4 },
  { t: BEATS["19.khichdi"], a: { k: OWNER_POT_K - 0.035, brow: 1.2 }, dur: 3 },
  { t: BEATS["19.khichdi"] + 0.12, a: { k: OWNER_POT_K }, dur: 4 },
];
const OWNER_BEATS: Beat[] = [
  { t: BEATS["19.forever"], kind: "eyeroll", amp: 1, dur: 20 },
  { t: BEATS["19.hindi"] + 0.15, kind: "nod", amp: 0.6 },
  ...speechBeats(W(19, "are"), BEATS["19.khichdi"] + 0.4, 0.9, 13),
  { t: BEATS["19.cooking"], kind: "browLift", amp: 0.8 },
];

// ---------------- staging ----------------
export const stage = (shot: ShotDef, t: number, _f: number, cam: CamInfo, out: Stage) => {
  const L = shot.label;
  if (L === "19b") {
    act(out, cam, t, { who: R.contractor, p: MK.contractor, a: fanAcross(track(t, CONTRACTOR, {}, CONTRACTOR_BEATS), MK.contractor), pad: PAD.contractor });
    const ow = track(t, OWNER, {}, OWNER_BEATS);
    act(out, cam, t, { who: R.owner, p: MK.owner, a: { ...ow, lean: (ow.lean ?? 0) + sway(t, 1.6, 1.8, 0.1) }, pad: PAD.owner });
    cat(out, cam, t, { coat: "ginger", up: 0.12, expr: "sleepy", seed: 3, flick: 0.25 * Math.sin(2 * Math.PI * t / 2.4), twitch: kf(t, [[0, 0], [PAYOFF_T.look, 1, 2], [PAYOFF_T.look + 0.15, 0, 5]]) });
    // the chai on the gas stove steams (the chai is done; the khichdi never is)
    steam(out, [FIRE[0] + 0.01, 0.44, FIRE[2] + 0.03], 0.32, t, { n: 3, k: 0.75, seed: 4 });
    return;
  }
  const bp0 = track(t, BIRBAL_PAY, BIRBAL_BASE), bp = { ...bp0, lean: (bp0.lean ?? 0) + sway(t, 1.1, 2.6, 0.3) };
  if (L === "18c") {
    // the payment two-shot: Birbal squats by his fire behind them, the casket goes from the emperor's hands to his
    birbal(out, cam, t, bp);
    cat(out, cam, t, catPay(t));
    // he draws the casket until half way through his 1-frame letting go (the gold light follows whoever shows it)
    const e0 = track(t, EMP18C, {}, EMP18C_BEATS), holding = t < PAYOFF_T.take - 0.5 / 30;
    const e = withLid(e0, t);
    const es = stepTo(MK.payEmperor, EMP_IN, t, PAYOFF_T.give + 0.05, 10);
    const pe = emperor(out, cam, t, es.p, e, moodAt(t));
    const pa = track(t, POOR18C, {}, [...POOR18C_BEATS, { t: PAYOFF_T.give, kind: "step", amp: 0.6, dur: 10 }, { t: BACK_T, kind: "step", amp: -0.8, dur: 12 }]);
    const pm = act(out, cam, t, { who: R.poorMan, p: poorFeet(t), a: pa });
    // the gold light from the casket's mouth, sized to the held casket (smaller than the stand's in shot 3)
    FX.coins(out, cam, tipWorld(cam, holding ? pe : pm), t, "18c", { size: 0.26, r: 1.25 });
    breathe(out, cam, t);
    return;
  }
  // the tall master (18a, 19a) and the laugh (18b)
  birbal(out, cam, t, bp);
  if (L === "19a") {
    emperor(out, cam, t, [EMP_X - 0.05, MK.emperor[1], MK.emperor[2]], track(t, EMP19), { lift: 0.65, bend: 0, sway: shake(t, 0.3) });
    // the guest hugs his casket and rocks with joy
    guest(out, cam, t, { ...track(t, [{ t: 68, a: { expr: "grin", lookAt: EMPEROR_EYES } }, { t: BEATS["19.day"], a: { expr: "cradle_awe", lookAt: PT("courtyard", "charpai") }, dur: 10 }]), pose: "cradle", hold: "casket@0", lean: sway(t, 3.5, 1.1) });
    cat(out, cam, t, { up: 0.9 });
  } else {
    const e18 = track(t, EMP18, {}, EMP18_BEATS);
    emperor(out, cam, t, [EMP_X, MK.emperor[1], MK.emperor[2]], { ...e18, lean: (e18.lean ?? 0) + sway(t, 1.3, 2.2, 0.15) }, moodAt(t));
    if (L === "18a") guest(out, cam, t, { ...track(t, [{ t: 63, a: { expr: "relief", lookAt: EMPEROR_EYES } }]), pose: "sip", side: 1, hold: "clayCup", k: 0 });
    cat(out, cam, t, catPay(t));
    // 18b: the fire's glow on his face as his eyes drop to it
    if (L === "18b") fireGlow(out, t, [FIRE[0] - 0.25, FIRE[1] + 0.45, FIRE[2] + 0.45], 1.3, kf(t, [[0, 0.3], [PAYOFF_T.drop, 1, 8], [PAYOFF_T.laugh + 0.3, 0.6, 12]]));
  }
  breathe(out, cam, t);
};
