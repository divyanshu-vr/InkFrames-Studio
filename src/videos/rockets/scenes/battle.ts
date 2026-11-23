// SEQ BATTLE (shots 7-10, lines 9-12), staged by SCENE-B on the calm camera (study/ref_Mz72: slow pushes and drifts,
// short glides between subjects, near-holds while the characters act):
//   7  "Then the Battle of Pollilur begins, and something weird happens."  DAWN inside the British square on its rise,
//      low on three Highlanders (the officer of shots 3-6 and two of his men) against the sunrise, a slow track, then a
//      calm crane up over the east face's rank that reveals what they are cheering (Lt Lindsay, 73rd, eyewitness): the
//      SCARLET COLUMN of Mysore infantry and rocket men marching past beyond the face, taken for Munro's relief; the
//      cheer FREEZES on "weird" (Act.freeze), a Madras sepoy beside them does a double take.
//   8  "One rocket. Then fifty. Then hundreds, screaming in with the cannon fire, skipping across the ground like stones
//      on a pond."  The same place in the morning, low on the Highlanders against the sky: ONE rocket comes in through
//      the gap between them (the lens holds its slow push: no follow pan, round 2b) and drops SHORT of the face with a puff
//      of red earth (they scoff); fifty trails, then hundreds fill the sky while the framing eases wider on each beat;
//      the square's guns answer (one small kick on "cannon"); two ground rockets skip in like stones on a pond, through
//      the rank at kilt height and between a Highlander's feet (he hops, kilt flying). Nobody is hit.
//   9  "Somewhere in the chaos, two British ammunition carts blow up."  A steady frame on the two blue tumbrils from the
//      north face: trails streaking across the sky (away from the carts), a gunner striding away from cart 1 with his
//      rammer, a grenadier ducking; both carts erupt (FX tumbrilBlast lined up with SETS-PLAIN's wreck swap at "blow"
//      + 0.05 / + 0.35 s): NOTHING is shown hitting them (the cause is disputed); the gunner is pitched into a stumble,
//      arms (and rammer) flung up, his round hat popping off and spinning away; the grenadier flings his arms up too.
//   10 "By mid-morning, the British commander is waving his handkerchief. Wait, what?"  A slow push to Col. Baillie on
//      the door sill of his green palanquin (bandaged, biting his nails, hold: null), then the handkerchief on his sword
//      (pose flag, kerchiefSword, pad 160), waving, framed past the Highlander big in the foreground; ONE slow push
//      (round 2b: no move between them), a focus rack to him as he turns to the lens on "Wait, what?" (a double take);
//      the battle smoke rolls over the lens to white (FX whiteout) -> HARD CUT 2 to the chart.
// Sensitivity: no gore, nobody hit; bearers dignified (never the joke); sepoys in the square (never white vs brown).
import type { Key, Dof, Kick } from "../camkit";
import { rack } from "../camkit";
import type { V3, View } from "../sets/types";
import { act, M, PT, tipWorld } from "./kit";
import type { Put } from "./kit";
import { track } from "./anim";
import type { ActKey, Beat, Act } from "./anim";
import { R, crowd } from "../rcast";
import { BEATS, shotById } from "../shots";
import type { ShotDef } from "../shots";
import type { Stage, CamInfo } from "../cast";
import { FPS, clamp01, atIn, smooth } from "../timing";
import { V, push, drift, pull, hold, move, rise } from "./shotkit";
import { arcPath, skipPath, skipBounces, customPath, rocket, volley, tumbrilBlast, muzzle, dust, smokeBank, whiteout } from "../rocketfx";
import type { RocketPath } from "../rocketfx";
import { G, atScreen, aimEyes, fileAt, marcher, flyingHat, legs, scaleV, slide } from "./sceneb_kit";

const S7 = shotById(7), S8 = shotById(8), S9 = shotById(9), S10 = shotById(10);
const B = BEATS;
const F = (s: number) => Math.round(s * FPS);
const SQ = PT("plain", "squareCentre", [80, 3.6, -152]);
const gy = SQ[1];
/** the square's east face (toward the attack) and its north face */
const EAST_X = SQ[0] - 13, NORTH_Z = SQ[2] + 11;

// =====================================================================================================================
// SHOT 7 (dawn): inside the square; low on the cheering Highlanders, then a slow crane up over the rank that reveals
// what they are cheering: the scarlet column marching up (rocket staffs among the muskets); the cheer freezes
// =====================================================================================================================
/** the lens looks east-south-east across the square's east face (toward the attack); eyes at ~40 % of the frame */
const DIR7: [number, number] = [-0.971, -0.238];
const L7: V3 = [SQ[0] - 0.5, gy + 1.0, SQ[2] + 6.0];
const along = (p: V3, d: number, dy = 0): V3 => [p[0] + DIR7[0] * d, p[1] + dy, p[2] + DIR7[1] * d];
/** card eye height of a standing man (m above his feet) */
const EYE = 1.62;
const V7lo = aimEyes(L7, along(L7, 20), gy + EYE, 0.4, 42, 5.8);
/** the crane: up 2 m and back 1 m; the Highlanders settle at ~54 % of the frame, the column shows over the rank */
const L7hi: V3 = along([L7[0], gy + 3.3, L7[2]], -0.7);
const V7hi = aimEyes(L7hi, along(L7hi, 20), gy + EYE, 0.56, 40, 6.6);
/** the three cheering Highlanders (the officer of shots 3-6 and two of his men) and a doubtful Madras sepoy */
const HL7 = atScreen(V7lo, 0.3, 5.4), HA7 = atScreen(V7lo, -0.36, 6.3), HB7 = atScreen(V7lo, 0.74, 7.6), SP7 = atScreen(V7lo, -0.86, 8.4);
/** the scarlet column beyond the face: two files marching ACROSS the crane's framing (left to right, in profile:
 *  muskets and pennanted rocket staffs), 10-12 m out from the face */
const COL_A = G(EAST_X - 11, SQ[2] + 13), COL_B = G(EAST_X - 11.5, SQ[2] - 12);
const COL_V = 1.15;
const T7 = { pollilur: B["7.pollilur"], weird: B["7.weird"], happens: B["7.weird"] + 0.32 };
const COL_T0 = T7.weird - 15.5 / COL_V;
/** the crane (round 2b: 66 f on a smoothstep instead of 58 f on a glide: ~30 % lower peak speed), landing in "weird" */
const RISE7 = F(B["7.pollilur"]) - 22, RISE7_DUR = 66;
/** the cheer that freezes: big grins, arms up and pumping from "Pollilur", frozen on "weird", the faces fall */
const cheerKeys = (i: number, look: number, turn: number): ActKey[] => [
  { t: 0, a: { expr: "neutral", turn, look, lookY: -0.1, brow: 0.5 } },
  { t: B["7"] + 0.1 + 0.12 * i, a: { expr: "smile", brow: 1.5 }, dur: 8 },
  { t: T7.pollilur - 0.4 + 0.1 * i, a: { pose: "cheer", rate: 1.5 + 0.2 * i, k: 0.1 * i, expr: "grin", turn: turn * 0.7 }, dur: 6 },
  { t: T7.pollilur + 0.35 + 0.08 * i, a: { expr: "laugh", laugh: 0.7 }, dur: 6 },
  { t: T7.weird - 0.07, a: { freeze: T7.weird - 0.07 + 0.03 * i, expr: "frozen_smile", brow: 2.5 }, dur: 4 },
  { t: T7.happens + 0.12 * i, a: { expr: "nervous", look: look * 0.3, lookY: 0.1, turn: turn * 0.2 }, dur: 9 },
];

// =====================================================================================================================
// SHOT 8 (morning): low on the Highlanders against the sky; one rocket, fifty, hundreds; the skips
// =====================================================================================================================
/** in the square's north-east quarter (clear of the tumbrils), low, looking east-south-east over the face at the sky */
const DIR8: [number, number] = [-0.97, -0.243];
const L8: V3 = [SQ[0] - 3.5, gy + 0.95, SQ[2] + 6.8];
const V8 = aimEyes(L8, [L8[0] + DIR8[0] * 20, 0, L8[2] + DIR8[1] * 20], gy + EYE, 0.4, 42, 5.6);
/** the Highlanders flank the open sky the ONE rocket comes down (heads ~18 % of the frame width); a third and two
 *  sepoys further back */
const HL8 = atScreen(V8, 0.38, 5.4), HA8 = atScreen(V8, -0.4, 6.0), HB8 = atScreen(V8, 0.82, 7.4);
const SP8 = [atScreen(V8, -0.78, 8.6), atScreen(V8, 0.28, 8.9)];
/** the Mysore line beyond the face (off the rise, east of the nullah) */
const LINE_A = G(SQ[0] - 44, SQ[2] - 20, 0.6), LINE_B = G(SQ[0] - 42, SQ[2] + 22, 0.6);
const T8 = { one: B["8"], fifty: B["8.fifty"], hundreds: B["8.hundreds"], cannon: B["8.cannon"], skip: B["8.skipping"], ground: atIn(10, "ground"), stones: B["8.stones"], pond: B["8.pond"] };
/** ONE rocket: up from the far line, in toward the face, and down SHORT of it (a plume of red earth over the rank) */
const HERO_A = atScreen(V8, 0.0, 40, 0.6), HERO_B = atScreen(V8, -0.03, 12.6);
const HERO: RocketPath = arcPath(HERO_A, HERO_B, T8.one - 0.6, 1.0, 6.5, 0.03, 11);
const heroLand = (HERO.t1 ?? T8.one + 1);
/** a GROUND rocket skipping in through the rank like a stone on a pond: its first bound lands just outside the face,
 *  the second carries it between the legs of the man at `gap` (knee height), the third lands between the feet of the
 *  man at `who` at time `tw`, then it skids out and fizzles (well clear of the lens). 3 bounds + the skid. */
const skipVia = (gap: V3, who: V3, tw: number, seed: number) => {
  const d0: V3 = [who[0] - gap[0], 0, who[2] - gap[2]], dl = Math.hypot(d0[0], d0[2]), u: V3 = [d0[0] / dl, 0, d0[2] / dl];
  const span = dl + 7.7, L0 = span / (1 + 0.72 + 0.72 * 0.72), start = G(who[0] - u[0] * span, who[2] - u[2] * span);
  // no skid: it fizzles out where it strikes between his feet (a sputtering skid strobes FX's glow light on the nearest faces)
  const o = { hops: 3, len: L0, h: 1.35, speed: 12.5, seed, serp: 0.18, skid: false };
  const t3 = skipBounces(0, o)[2];
  const sk = skipPath(start, u, tw - t3, o), t0 = sk.t0 ?? tw - t3, th = sk.thrust;
  // the flame (and FX's glow light on the nearest faces) catches over 5 f instead of popping on in one frame
  return customPath((tt) => sk(tt), { ...sk, t0, t1: sk.t1 ?? tw, thrust: (tt) => smooth((tt - t0) / 0.17) * (th ? th(tt) : 1) });
};
/** when a skip path passes a point (story s, the nearest approach in xz) */
const passAt = (p: RocketPath, at: V3) => {
  let best = 1e9, tb = p.t0 ?? 0;
  for (let t = p.t0 ?? 0; t < (p.t1 ?? 0); t += 1 / 120) { const q = p(t); if (!q) continue; const d = Math.hypot(q[0] - at[0], q[2] - at[2]); if (d < best) { best = d; tb = t; } }
  return tb;
};
/** through the rank (between two men's legs) and on to the officer / his soldier */
const GAP1 = atScreen(V8, 0.18, 9.7), GAP2 = atScreen(V8, -0.42, 9.9);
const SKIP1 = skipVia(GAP1, HL8, T8.ground - 0.03, 21);
const SKIP2 = skipVia(GAP2, HA8, T8.pond - 0.05, 22);
const PASS1 = passAt(SKIP1, HL8), PASS2 = passAt(SKIP2, HA8);

// =====================================================================================================================
// SHOT 9: the carts from the north face
// =====================================================================================================================
const V9: View = { pos: [SQ[0] + 0.3, gy + 2.15, SQ[2] + 16.6], look: [SQ[0] + 0.1, gy + 1.0, SQ[2] + 1.8], fov: 46 };
const BLOW = B["9.blow"], SWAP1 = BLOW + 0.05, SWAP2 = BLOW + 0.35;
/** two soldiers between the lens and the carts, well clear of them: a sepoy and a grenadier */
const GR9 = atScreen(V9, 0.64, 10.2);
/** a gunner walks away from cart 1 toward the lens with his rammer (sent for the guns' cartridges), 5 m clear of it by
 *  "blow": the blast throws him into a stumble (no one hurt) */
const TUM1P = PT("plain", "tumbril1", [78.4, 3.6, -150.2]);
const GUN_A = G(TUM1P[0] + 0.15, TUM1P[2] + 1.6), GUN_B = G(TUM1P[0] + 1.75, TUM1P[2] + 7.2);

// =====================================================================================================================
// SHOT 10: Baillie in his palanquin; the Highlander's "Wait, what?"
// =====================================================================================================================
const PALQ = PT("plain", "palanquin", [84.2, 4.3, -156.2]);
/** Baillie sits cross-legged on the palanquin's door sill (its floor is 0.46 m up, the door faces +z): his card stands
 *  just in front of the door so the raised sword and handkerchief clear the lintel (a card inside the 2.4 m box would
 *  lose them behind it) */
const PG = G(PALQ[0], PALQ[2]);
const BAILLIE: V3 = [PALQ[0] + 0.05, PG[1] + 0.47, PALQ[2] + 0.78];
/** ONE framing for the whole shot, a slow push only (main, round 2b: no glide between subjects): the Highlander big in
 *  the left foreground (head ~28 % of the frame width), Baillie beyond him on the palanquin's sill, right of centre
 *  (the raised handkerchief on his right, clear of the Highlander); "Wait, what?" is the Highlander turning to the lens
 *  while the focus racks from Baillie to him */
const V10: View = { pos: [PALQ[0] - 0.35, PG[1] + 1.6, PALQ[2] + 8.3], look: [PALQ[0] - 0.05, PG[1] + 1.18, PALQ[2] + 1.0], fov: 38 };
const HL10 = atScreen(V10, -0.52, 3.9);
const T10 = { mid: B["10"], commander: B["10.commander"], waving: B["10.waving"], kerchief: B["10.handkerchief"], wait: B["10.wait"], what: B["10.wait"] + 0.27 };
/** the focus rack: Baillie's face -> the Highlander's, landing 2 f before "Wait" */
const RACK10 = F(T10.wait) - 2 - 10;
const BAILLIE_HEAD: V3 = [BAILLIE[0], BAILLIE[1] + 0.95, BAILLIE[2]], HL10_HEAD: V3 = [HL10[0], HL10[1] + 1.6, HL10[2]];
/** the smoke rolls over the lens to white by the cut */
const WHITE_T0 = (S10.b - 8) / FPS;

// =====================================================================================================================
// CAMERA
// =====================================================================================================================
const fifty = F(T8.fifty), hundreds = F(T8.hundreds);
/** shot 8's own framing: the vantage with a slow push, easing WIDER on each beat of the ladder (a lens pull on
 *  "fifty", a step back and up with a wider lens on "hundreds", never into the carts), then settling for the skip */
const W8a: View = { ...V8, fov: 46.5 }, W8b = slide({ ...V8, fov: 51 }, [-DIR8[0] * 0.8, 0.35, -DIR8[1] * 0.8]), W8c: View = { ...slide(V8, [-DIR8[0] * 0.3, 0.12, -DIR8[1] * 0.3]), fov: 45 };
const base8 = legs([
  { f: S8.a - 10, v: push(V8, S8.a - 10, 0.0012) },
  { f: fifty - 4, v: push(V8, S8.a - 10, 0.0012) },
  { f: fifty + 18, v: push(W8a, fifty + 18, 0.0008) },
  { f: hundreds - 4, v: push(W8a, fifty + 18, 0.0008) },
  { f: hundreds + 22, v: push(W8b, hundreds + 22, 0.0006) },
  { f: F(T8.skip) - 30, v: push(W8b, hundreds + 22, 0.0006) },
  { f: F(T8.skip) - 6, v: push(W8c, F(T8.skip) - 6, 0.0012) },
]);

export const CAMS: Record<number, Key[]> = {
  // a slow track along the inside of the face, then the crane up that reveals the column (lands on "weird")
  7: [{ f: S7.a, s: rise(drift(V7lo, [-0.12, 0, -0.7], S7.a - 16, RISE7 + 12, 0.0008), push(V7hi, RISE7 + RISE7_DUR, 0.0005), RISE7, RISE7_DUR, 0.15, smooth) }],
  // (round 2b: no follow pan on the hero rocket: it whipped at ~20 px/f; the rocket lands near the centre of frame)
  8: [{ f: S8.a, s: base8 }],
  9: [{ f: S9.a, s: push(V9, S9.a, 0.0016) }],
  // one slow push through the whole shot (0.15 %/f as seen): no move between subjects, the acting carries "Wait, what?"
  10: [{ f: S10.a, s: push(V10, S10.a, 0.0015, [0.25, 0]) }],
};
export const DOF: Dof[] = [
  { f: S7.a - 4, dur: 8, cInf: 6, focus: () => [HL7[0], HL7[1] + 1.5, HL7[2]] },
  { f: RISE7, dur: RISE7_DUR, cInf: 3, focus: () => [HL7[0], HL7[1] + 1.5, HL7[2]] },
  { f: S8.a - 4, dur: 8, cInf: 6, focus: () => [HL8[0], HL8[1] + 1.5, HL8[2]] },
  { f: S9.a - 4, dur: 8, cInf: 5 },
  { f: S10.a - 4, dur: 8, cInf: 8, focus: () => BAILLIE_HEAD },
  { f: RACK10, dur: 10, cInf: 9, focus: rack(BAILLIE_HEAD, HL10_HEAD, RACK10, 10) },
];
/** one small kick on the cannon, one short shake on each blast */
export const KICKS: Kick[] = [[T8.cannon, 0.3], [SWAP1 - 0.02, 0.55], [SWAP2 - 0.02, 0.3]];

/** named times for SOUND (story seconds): the cheer, its freeze, the hero rocket's launch and landing, the volleys, the
 *  cannon, the skips (each bounce), the blasts, the handkerchief, the whiteout */
export const SFX = {
  cheer: T7.pollilur - 0.35, freeze: T7.weird - 0.07,
  heroLaunch: HERO.t0 ?? 0, heroLand, fifty: T8.fifty - 0.6, hundreds: T8.hundreds - 0.6, cannon: T8.cannon - 0.03,
  skip1: SKIP1.bounces ?? [], skip2: SKIP2.bounces ?? [], pass1: PASS1, pass2: PASS2,
  blast1: SWAP1 - 0.1, blast2: SWAP2 - 0.1, hatPop: SWAP1 + 0.02, kerchief: T10.waving - 0.45, waitWhat: T10.wait, whiteout: WHITE_T0,
};

// =====================================================================================================================
// STAGING
// =====================================================================================================================
/** look values that read on SCREEN (billboards cannot look into the frame): from a character at p toward a target q,
 *  the glance follows q's screen side; lookY follows its height */
const glanceAt = (cam: CamInfo, p: V3, q: V3): { look: number; lookY: number; turn: number } => {
  const dx = q[0] - p[0], dz = q[2] - p[2], side = dx * cam.right.x + dz * cam.right.z, dist = Math.hypot(dx, dz) || 1;
  const s = Math.max(-1, Math.min(1, (side / Math.max(2.5, dist * 0.45)) * 1.4));
  const up = Math.atan2(q[1] - (p[1] + 1.5), Math.max(1, dist)) / (Math.PI / 4);
  return { look: s, lookY: Math.max(-1, Math.min(1, -up)), turn: 0.35 * s };
};

/** the acted soldiers of the square's ranks (SETS-PLAIN leaves gaps for them): idle extras facing out, flinching */
const ranks = (out: Stage, cam: CamInfo, t: number, flinch: number[] = [], hops: Record<number, number> = {}, skip: number[] = []) => {
  for (let i = 0; i < 8; i++) {
    if (skip.includes(i)) continue;
    const p = M("plain", `square${i + 1}`, SQ), who = i % 3 === 1 ? crowd(i + 3, "redcoat") : crowd(i, "sepoy");
    const out_: [number, number] = i < 3 ? [-1, 0] : i < 6 ? [0, 1] : [0, -1];
    const tx = cam.pos.x - p[0], tz = cam.pos.z - p[2], c = (tx * out_[0] + tz * out_[1]) / (Math.hypot(tx, tz) || 1);
    const beats: Beat[] = flinch.map((tf, k) => ({ t: tf + 0.05 * ((i + k) % 3), kind: "jolt", amp: 0.8 }));
    if (hops[i] !== undefined) beats.push({ t: hops[i] - 0.1, kind: "hop", amp: 1.3, dur: 10 });
    const a = track(t, [{ t: 0, a: { hold: "brownBess", pose: "hold", expr: "neutral" } }], {}, beats);
    if (c < 0.57) act(out, cam, t, { who, p, idle: "extra", mirror: out_[0] * cam.right.x + out_[1] * cam.right.z < 0, a: { ...a, sideView: true, sideMode: "stand" } });
    else act(out, cam, t, { who, p, idle: "extra", a });
  }
};

const stage7 = (t: number, cam: CamInfo, out: Stage) => {
  ranks(out, cam, t);
  // the scarlet column: two files of Mysore line infantry (muskets) with rocket men among them (pennants up)
  for (let k = 0; k < 18; k++) {
    for (const lane of [-0.7, 0.7]) {
      const m = fileAt(COL_A, COL_B, t, COL_T0, COL_V, k, 1.25), p: V3 = G(m.p[0] - m.dir[1] * lane, m.p[2] + m.dir[0] * lane);
      const rocketMan = (k + (lane > 0 ? 1 : 0)) % 2 === 0;
      const who = rocketMan ? crowd(k * 2 + 31, "rocket") : crowd(k * 2 + (lane > 0 ? 1 : 0) + 61, "mysore");
      marcher(out, cam, t, who, p, m.dir, m.s + (lane > 0 ? 0.6 : 0), { hold: rocketMan ? "rocketStaff" : "matchlock" });
    }
  }
  // the cheering Highlanders (looking left, at the column), the officer in front
  const colAt: V3 = [(COL_A[0] + COL_B[0]) / 2, gy + 1.6, (COL_A[2] + COL_B[2]) / 2];
  const hl: [Put["who"], V3, number][] = [[R.highlander, HL7, 0], [crowd(1, "redcoat"), HA7, 1], [crowd(3, "redcoat"), HB7, 2]];
  for (const [who, p, i] of hl) {
    const g = glanceAt(cam, p, colAt);
    const beats: Beat[] = [{ t: T7.pollilur + 0.05 * i, kind: "hop", amp: 0.45 }, { t: T7.pollilur + 0.75 + 0.07 * i, kind: "hop", amp: 0.35 },
      { t: T7.weird - 0.05, kind: "jolt", amp: 0.7 }];
    act(out, cam, t, { who, p, pad: 40, a: track(t, cheerKeys(i, g.look, g.turn), {}, beats) });
  }
  // a Madras sepoy who is not so sure (a slow side-eye, then alarm)
  act(out, cam, t, { who: crowd(5, "sepoy"), p: SP7, a: track(t, [
    { t: 0, a: { hold: "brownBess", pose: "hold", expr: "neutral", look: -0.8, turn: -0.3 } },
    { t: T7.pollilur + 0.2, a: { expr: "side_eye", look: 0.9, turn: 0.15 }, dur: 8 },
    { t: T7.weird - 0.05, a: { expr: "shock", look: -0.9, turn: -0.3, brow: 2 }, dur: 5 },
  ], {}, [{ t: T7.weird, kind: "doubletake", amp: 1 }]) });
};

const stage8 = (t: number, f: number, cam: CamInfo, out: Stage) => {
  ranks(out, cam, t, [heroLand, T8.cannon]);
  // the ladder: ONE rocket, then fifty, then hundreds (flat-ish arcs into and over the square; nothing aimed at people)
  // (FX 09:18: daylight flames light the cards only with light: true; the hero rocket and the two skippers warm the
  // Highlanders they pass, the volleys stay unlit: hundreds of passing lights would strobe the cards)
  rocket(out, cam, t, HERO, { seed: 11, size: 1.1, rate: 70, body: true, light: true });
  if (t > heroLand - 0.02) dust(out, cam, HERO_B, t, heroLand, { size: 1.3, seed: 4 });
  const fromTo = (k: number): { from: [V3, V3]; to: [V3, V3] } => k === 0
    ? { from: [LINE_A, LINE_B], to: [G(EAST_X - 9, SQ[2] - 14), G(EAST_X - 6, SQ[2] + 18)] }
    : { from: [G(LINE_A[0] - 4, LINE_A[2] - 10, 0.6), G(LINE_B[0] - 4, LINE_B[2] + 10, 0.6)], to: [G(SQ[0] + 30, SQ[2] - 30), G(SQ[0] + 34, SQ[2] + 30)] };
  volley(out, cam, t, { ...fromTo(0), t0: T8.fifty - 0.75, n: 32, spread: 0.9, dur: 1.5, h: 6, wobble: 0.1, seed: 41 });
  volley(out, cam, t, { ...fromTo(1), t0: T8.fifty - 0.55, n: 18, spread: 0.9, dur: 2.1, h: 16, wobble: 0.08, seed: 42 });
  volley(out, cam, t, { ...fromTo(0), t0: T8.hundreds - 0.7, n: 150, spread: 2.2, dur: 1.5, h: 6.5, wobble: 0.12, seed: 43, rate: 18 });
  volley(out, cam, t, { ...fromTo(1), t0: T8.hundreds - 0.6, n: 110, spread: 2.2, dur: 2.2, h: 17, wobble: 0.1, seed: 44, rate: 16 });
  // the square's guns answer (smoke rolling out over the plain), Mysore's guns' earth plumes beyond the face
  muzzle(out, cam, PT("plain", "gun1", [68.5, 4.6, -143]), t, T8.cannon - 0.03, { from: SQ, seed: 2 });
  muzzle(out, cam, PT("plain", "gun2", [68.5, 4.6, -161]), t, T8.cannon + 0.38, { from: SQ, seed: 3 });
  for (let i = 0; i < 3; i++) {
    const t0 = T8.cannon + 0.15 + 0.32 * i, p = G(EAST_X - 9 - 4 * i, SQ[2] + 8 - 9 * i);
    if (t > t0 - 0.02) dust(out, cam, p, t, t0, { size: 2.2, seed: 60 + i, n: 9, dur: 2.0 });
  }
  // battle smoke drifting over the face as the hundreds land
  smokeBank(out, cam, t, { c: [EAST_X - 6, gy + 2.5, SQ[2] + 2], ext: [5, 2, 16], n: 14, r: [1.4, 2.6], t0: T8.hundreds + 0.6, rise: 1.6, drift: [0.6, 0.15, 0.2], seed: 8, k: 0.8 });
  // the skips: two ground rockets bounding across the square, each between a Highlander's legs
  // (their smoke drifts away from the lens and thins fast: a puff blowing past the lens would veil the faces)
  rocket(out, cam, t, SKIP1, { seed: 21, size: 0.7, rate: 40, body: true, smokeSize: 0.26, trail: 0.7, dustSize: 0.8, wind: [-0.7, 0.05, -0.25], light: true });
  rocket(out, cam, t, SKIP2, { seed: 22, size: 0.7, rate: 40, body: true, smokeSize: 0.26, trail: 0.7, dustSize: 0.8, wind: [-0.7, 0.05, -0.25], light: true });

  // the Highlanders: watch the ONE (curious), scoff when it lands short, alarm on fifty, cower under the hundreds,
  // jump the skippers
  const heroNow = HERO(Math.min(heroLand - 0.01, Math.max(HERO.t0 ?? 0, t))) ?? HERO_B;
  const people: [Put["who"], V3, number, number][] = [[R.highlander, HL8, 0, PASS1], [crowd(1, "redcoat"), HA8, 1, PASS2], [crowd(3, "redcoat"), HB8, 2, 0]];
  for (const [who, p, i, pass] of people) {
    const g = glanceAt(cam, p, heroNow), sky: V3 = [p[0] - 6, p[1] + 9, p[2] - 1.5 * (i - 1)], gs = glanceAt(cam, p, sky);
    const keys: ActKey[] = [
      { t: 0, a: { expr: "neutral", hold: i === 0 ? null : "brownBess", pose: i === 0 ? "hips" : "hold" } },
      { t: T8.one - 0.1 + 0.08 * i, a: { expr: "awe", brow: 1.5, look: g.look, lookY: -0.6, turn: g.turn }, dur: 8 },
      { t: heroLand + 0.06, a: { expr: "scoff", brow: -0.5, look: g.look * 0.5, lookY: 0.2, turn: g.turn * 0.5 }, dur: 5 },
      { t: heroLand + 0.22 + 0.05 * i, a: { expr: i === 0 ? "smug" : "grin", laugh: 0.6, look: 0, lookY: 0, turn: 0 }, dur: 6 },
      { t: T8.fifty - 0.07 + 0.04 * i, a: { expr: "shock", look: gs.look, lookY: -0.9, turn: gs.turn, brow: 3, laugh: 0 }, dur: 5 },
      { t: T8.hundreds - 0.15 + 0.05 * i, a: { expr: "pained", lean: i === 1 ? -4 : 4, bend: 6, lookY: -1 }, dur: 8 },
      { t: T8.cannon - 0.08, a: { expr: "nervous", lookY: -0.3, bend: 3 }, dur: 6 },
    ];
    if (pass) keys.push({ t: pass - 0.35, a: { expr: "shock", look: -0.2, lookY: 0.8, turn: -0.1, bend: 0, lean: 0 }, dur: 4 }, { t: pass + 0.55, a: { expr: "dazed", lookY: 0.3 }, dur: 8 });
    const beats: Beat[] = [{ t: heroLand + 0.02, kind: "jolt", amp: 0.6 }, { t: T8.hundreds + 0.4, kind: "squash", amp: 0.8 }, { t: T8.cannon, kind: "jolt", amp: 0.9 }];
    if (pass) beats.push({ t: pass - 0.12, kind: "hop", amp: 1.6, dur: 12 }); else beats.push({ t: PASS1 + 0.1, kind: "doubletake", amp: 1 });
    act(out, cam, t, { who, p, pad: 40, a: track(t, keys, {}, beats) });
  }
  // two sepoys beyond: brace, flinch, look up
  SP8.forEach((p, i) => act(out, cam, t, { who: crowd(6 + i, "sepoy"), p, a: track(t, [
    { t: 0, a: { hold: "brownBess", pose: "hold", expr: "neutral", look: i ? -0.4 : 0.4 } },
    { t: T8.fifty - 0.2 + 0.1 * i, a: { expr: "shock", lookY: -0.9, brow: 2 }, dur: 6 },
    { t: T8.hundreds + 0.1 * i, a: { expr: "pained", bend: 5 }, dur: 8 },
    { t: PASS1 + 0.05, a: { expr: "shock", look: i ? -0.9 : 0.9, lookY: 0.4 }, dur: 4 },
  ], {}, [{ t: T8.cannon + 0.05 * i, kind: "jolt", amp: 0.8 }, { t: PASS1, kind: "hop", amp: 0.5 }]) }));
  void f;
};

const stage9 = (t: number, cam: CamInfo, out: Stage) => {
  // (the north face's middle man, square5, would stand 5 m in front of this lens: his place stays open for the view)
  ranks(out, cam, t, [SWAP1, SWAP2], {}, [4]);
  // smoke and trails overhead: the chaos (nothing aimed at the carts)
  // rockets streaking ACROSS the sky behind the carts (east -> west, 10 m up over the square's south half, flying away
  // from the carts: at "blow" the last ones are 25 m past them, so nothing reads as hitting a cart)
  volley(out, cam, t, { from: [G(SQ[0] - 46, SQ[2] - 14, 0.6), G(SQ[0] - 44, SQ[2] - 4, 0.6)], to: [G(SQ[0] + 44, SQ[2] - 16), G(SQ[0] + 46, SQ[2] - 8)], t0: S9.a / FPS - 1.2, n: 16, spread: 1.7, dur: 2.4, h: 11, wobble: 0.06, seed: 51, rate: 14, smokeSize: 0.7 });
  // THE CARTS: the set swaps each tumbril to its wreck under the flash
  for (const [i, swap, size, seed] of [[1, SWAP1, 2.4, 3], [2, SWAP2, 2.0, 7]] as const) {
    tumbrilBlast(out, cam, t, { p: PT("plain", `tumbril${i}`), swap, size, seed,
      body: PT("plain", `tumbril${i}Body`), lid: PT("plain", `tumbril${i}Lid`), wheels: [PT("plain", `tumbril${i}WheelA`), PT("plain", `tumbril${i}WheelB`)] });
  }
  // the grenadier on the right: ducks the trails overhead, eyes on the sky, a glance at the carts... blown back
  const carts: V3 = [SQ[0], gy + 0.8, SQ[2] + 1.8], g = glanceAt(cam, GR9, carts);
  act(out, cam, t, { who: crowd(4, "redcoat"), p: GR9, a: track(t, [
    { t: 0, a: { hold: "brownBess", pose: "hold", expr: "nervous", lookY: -0.8, look: -0.4 } },
    { t: B["9"] - 0.1, a: { look: 0.7, turn: 0.25, lookY: -0.9, bend: 8, lean: 5, expr: "pained" }, dur: 6 },
    { t: B["9"] + 0.3, a: { bend: 0, lean: -2, look: -0.6, turn: -0.25 }, dur: 7 },
    { t: B["9.chaos"] - 0.1, a: { expr: "pained", lookY: -1, bend: 11, lean: 6, look: 0.6, turn: 0.25 }, dur: 6 },
    { t: B["9.chaos"] + 0.4, a: { bend: 1, lean: -3, look: -0.4, turn: -0.15, expr: "nervous" }, dur: 7 },
    { t: B["9.two"] + 0.05, a: { expr: "side_eye", look: g.look, lookY: 0.3, turn: g.turn, bend: 0 }, dur: 7 },
    { t: B["9.carts"] + 0.05, a: { expr: "nervous", brow: 2 }, dur: 6 },
    { t: SWAP1 - 0.08, a: { pose: "cheer", expr: "shock", lean: 10, bend: -6, look: 0, lookY: 0, turn: 0, brow: 4 }, dur: 4 },
    { t: SWAP2 + 0.25, a: { pose: "hold", expr: "dazed", lean: 5, bend: -2 }, dur: 10 },
  ], {}, [{ t: B["9.chaos"], kind: "squash", amp: 0.8 }, { t: B["9.chaos"] + 0.2, kind: "jolt", amp: 0.7 }, { t: SWAP1 - 0.04, kind: "jolt", amp: 1.4 },
    { t: SWAP1, kind: "hop", amp: 0.5, dur: 8 }, { t: SWAP2, kind: "jolt", amp: 1 }]) });
  // the gunner: strides away from cart 1 toward the lens, glancing back over his shoulder; the blast pitches him into
  // a stumbling hop with his arms (and rammer) flung up, his round hat pops off and spins away (his eyes follow it up);
  // no one hurt, he ends up dazed
  act(out, cam, t, gunner9(t));
  flyingHat(out, cam, t, gunner9(HAT9 - 1e-3), HAT9, [0.5, 4.2, 1.0], -3);
};
/** the gunner's hat leaves on the first blast (the top of his hop) */
const HAT9 = SWAP1 + 0.02;
const gunner9 = (t: number): Put => {
  const u = Math.max(0, Math.min(1, (t - (S9.a / FPS - 0.3)) / (SWAP1 + 0.5 - (S9.a / FPS - 0.3)))), walking = t < SWAP1 + 0.15;
  const gp: V3 = G(GUN_A[0] + (GUN_B[0] - GUN_A[0]) * u, GUN_A[2] + (GUN_B[2] - GUN_A[2]) * u);
  const gkeys: ActKey[] = [
    { t: 0, a: { mode: "march", hold: "stick", pose: "hold", expr: "nervous", lookY: -0.4 } },
    { t: B["9.chaos"] + 0.1, a: { look: 0.9, turn: 0.35, expr: "side_eye" }, dur: 6 },
    { t: B["9.two"] - 0.2, a: { look: 0, turn: 0, expr: "nervous" }, dur: 6 },
    { t: B["9.carts"] - 0.1, a: { look: 0.8, turn: 0.3, lookY: 0.2, expr: "side_eye", brow: 2 }, dur: 5 },
    { t: SWAP1 - 0.06, a: { mode: "stand", pose: "cheer", expr: "shock", look: 0, turn: 0, lean: -12, bend: 8, brow: 4 }, dur: 4 },
    { t: SWAP1 + 0.2, a: { look: -0.5, lookY: -0.9, turn: -0.15 }, dur: 6 },
    { t: SWAP2 + 0.3, a: { pose: "hold", expr: "dazed", lean: -4, bend: 3, lookY: 0.2 }, dur: 10 },
  ];
  return { who: crowd(1, "gunner"), p: gp, a: { ...track(t, gkeys, {}, [{ t: SWAP1 - 0.03, kind: "hop", amp: 1.2, dur: 9 }, { t: SWAP2, kind: "jolt", amp: 1 }]),
    ...(walking ? { phase: ((u * 7.8) / 1.4) % 1 } : {}), hatOff: t >= HAT9 } };
};

const stage10 = (t: number, f: number, cam: CamInfo, out: Stage) => {
  // Baillie, sitting in the palanquin's door: biting his nails, eyes darting; then the handkerchief on his sword
  const KS = T10.commander - 0.1;
  act(out, cam, t, { who: R.baillie, p: BAILLIE, pad: 160, a: track(t, [
    { t: 0, a: { mode: "cross", pose: "bite", hold: null, k: 0, rate: 2.5, expr: "nervous", look: 0.5, lookY: -0.1 } },
    { t: T10.mid + 0.25, a: { look: -0.6, turn: -0.12 }, dur: 5 },
    { t: T10.mid + 0.7, a: { look: 0.4, turn: 0.1, expr: "pained" }, dur: 5 },
    { t: T10.commander - 0.15, a: { look: 0, turn: 0, expr: "nervous", lookAt: "cam" }, dur: 5 },
    { t: KS, a: { pose: "flag", hold: "kerchiefSword", k: 0, rate: 1.9, expr: "frozen_smile", brow: 1.5 }, dur: 8 },
    { t: T10.kerchief, a: { expr: "pained", brow: 2.5, tilt: -6 }, dur: 6 },
  ], {}, [{ t: T10.mid + 0.05, kind: "jolt", amp: 0.7 }, { t: T10.commander + 0.05, kind: "nod", amp: -0.6 }, { t: T10.waving, kind: "shrug", amp: 0.6 }]) });
  // the Highlander, big in the foreground: grim, watching the battle off to the left; a glance back at his commander;
  // disbelief as the handkerchief goes up (a slow head shake); "Wait, what?": he turns to the lens, a double take
  act(out, cam, t, { who: R.highlander, p: HL10, pad: 40, a: track(t, [
    { t: 0, a: { expr: "stern", pose: "hips", look: -0.7, lookY: -0.25, turn: -0.2 } },
    { t: T10.mid + 0.1, a: { expr: "nervous", look: -0.9, turn: -0.3, brow: 1 }, dur: 6 },
    { t: T10.mid + 0.6, a: { look: -0.4, turn: -0.1, lookY: -0.4, expr: "stern", brow: -1 }, dur: 8 },
    { t: T10.commander - 0.05, a: { expr: "side_eye", look: 0.85, turn: 0.3, lookY: 0.05, brow: 0 }, dur: 6 },
    // (each face change lands in 3 f, the head and brows ease on their own clocks: a 6-7 f face blend read as side-eye,
    // neutral, side-eye, frown, frame by frame; QA 2c)
    { t: T10.waving + 0.05, a: { expr: "nervous" }, dur: 3 },
    { t: T10.waving + 0.05, a: { brow: 2.5, look: 0.9, turn: 0.35 }, dur: 6 },
    { t: T10.kerchief + 0.1, a: { expr: "pained" }, dur: 3 },
    { t: T10.kerchief + 0.1, a: { brow: 3, look: 0.75, turn: 0.25, bend: -2 }, dur: 7 },
    { t: T10.wait - 0.05, a: { expr: "shock", look: 0, turn: 0, lookAt: "cam", brow: 3, bend: 0 }, dur: 5 },
    { t: T10.what, a: { expr: "doubletake", pose: "stand" }, dur: 4 },
  ], {}, [{ t: T10.mid + 0.08, kind: "jolt", amp: 0.6 }, { t: T10.kerchief + 0.1, kind: "headShake", amp: 0.9, dur: 22 },
    { t: T10.wait, kind: "doubletake", amp: 1 }, { t: T10.what + 0.05, kind: "jolt", amp: 0.8 }]) });
  // the smoke of the blasts drifting through the square, a few late rockets; the whiteout at the end
  smokeBank(out, cam, t, { c: [SQ[0] - 1, gy + 3.5, SQ[2] - 8], ext: [9, 2.5, 4], n: 10, r: [1.6, 2.8], t0: S10.a / FPS - 2.5, rise: 0.4, drift: [0.4, 0.1, 0.1], seed: 10, k: 0.6 });
  whiteout(out, cam, t, { t0: WHITE_T0, dur: 0.26, seed: 8 });
  void f;
};

export const stage = (shot: ShotDef, t: number, f: number, cam: CamInfo, out: Stage) => {
  if (shot.id === 7) stage7(t, cam, out);
  else if (shot.id === 8) stage8(t, f, cam, out);
  else if (shot.id === 9) stage9(t, cam, out);
  else if (shot.id === 10) stage10(t, f, cam, out);
};
void tipWorld; void clamp01; void move; void pull; void V; void ({} as Act);
