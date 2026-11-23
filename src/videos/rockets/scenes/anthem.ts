// SEQ ANTHEM (owner SCENE-C): shots 16, 17a, 17b (lines 18-20), on the calm camera grammar (BRIEF §2, ref_Mz72).
//  16  "In 1814, Britain fires them at an American fort, and a lawyer watching from a ship writes a poem."  FORT McHENRY,
//      night rain. ONE calm frame from the deck of Key's truce sloop (150 m seaward of Erebus: WORLD's pure sloopPose /
//      sloopDeck, the lens rides her heave and the swell's roll): Francis Scott Key at the port rail in the left
//      foreground, in lost profile facing the bombardment; Erebus mid-ground right, her rocket scuttles on her far side,
//      so the rounds rise from BEHIND her hull (a volley on "fires") and arc over onto the fort, small on the far shore in
//      front of his face; a red air-burst over the fort on "fort". Key watches (eyes up along the arcs, startled,
//      nervous), then brings up his letter on "writes", a dreamy closed-eye beat on "poem". Key a lawyer on a ship,
//      neither saint nor sailor.
//  17a "So every time an American"  DAWN: the 15-star, 15-stripe garrison flag (the set's cloth) fills the frame, a slow
//      push onto its stripes.
//  17b "crowd sings about 'the rockets' red glare,' it's singing about the grandchild of a rocket from Mysore."  the
//      STADIUM at night: low over the field-sized flag (its stripes take over from the dawn flag's), the people holding
//      its edge sing, the stand behind them with hands on hearts; on "rockets'" red pyro comets rise from the barrier and
//      burst ("red glare"); then a slow rise with the pyro, following one comet over the holders' heads; it decelerates
//      at the top and on "Mysore" turns into a Mysore iron rocket (rocketfx morph), which flies on across the sky into
//      the hard cut. Round 2b: one low frame, a slow tilt and boom from "sings", then near-still while the comet rises.
//      Neutral and celebratory: no teams, logos, sponsors or identifiable people.
import type { Key, Dof, Kick, Shot } from "../camkit";
import { v3, pushK } from "../camkit";
import { act, PT } from "./kit";
import { track } from "./anim";
import { R, crowd } from "../rcast";
import { BEATS, shotById } from "../shots";
import type { ShotDef } from "../shots";
import type { Stage, CamInfo } from "../cast";
import { LEAD } from "../cast";
import { FPS, atIn } from "../timing";
import type { V3, View } from "../sets/types";
import { push } from "./shotkit";
import { arcPath, customPath, rocket, salvo, glareSky, glareRain, pyro } from "../rocketfx";
import type { RocketPath } from "../rocketfx";
import { firework } from "../fxin";
import { erebusPort, lerp3 } from "./scenec_kit";
import { sloopDeck, sloopPose, sloopStatic, sloopLocal, keyAt, KEY_ON } from "../sets/mchenry";

const S16 = shotById(16), S17 = shotById(17), S175 = shotById(17.5);
const B = BEATS;
const f = (s: number) => Math.round(s * FPS);

// ======================================================================================================
// 16: Fort McHenry, night rain
// ======================================================================================================
const FORT = PT("mchenry", "fort", [40, 10, -1250.8]);
const FORT_TOP: V3 = [FORT[0] + 4, 30, FORT[2]];
const RAD = Math.PI / 180;
/** Key's eye at rest: WORLD's KEY_ON (the sloop's PORT rail forward of the mast, facing Erebus and the fort beyond) */
const EYE16 = sloopStatic(KEY_ON[0], KEY_ON[1], KEY_ON[2] + 1.47);
/** ONE calm frame from the sloop's deck (round 2b part 2; the cards have no back view, so WORLD's over-the-shoulder
 *  becomes Key's lost profile, facing into the frame): the aim's bearing (deg from -z toward +x: the fort at 5.7, Erebus
 *  14.9..25.7) and pitch, the lens fov, where Key's eye sits on screen (x, y from the top left: above the captions, the
 *  fort just in front of his face) and how far the lens stands from it */
const F16 = { yaw: 6.8, pitch: 4.3, fov: 56, ex: 0.26, ey: 0.43, dist: 3.0 };
const DIR16: V3 = [Math.sin(F16.yaw * RAD) * Math.cos(F16.pitch * RAD), Math.sin(F16.pitch * RAD), -Math.cos(F16.yaw * RAD) * Math.cos(F16.pitch * RAD)];
/** the lens's spot on the sloop (a fwd, b starboard, c up), solved at rest so that Key's eye lands on (ex, ey) */
const LENS16_L = (() => {
  const R: V3 = [Math.cos(F16.yaw * RAD), 0, Math.sin(F16.yaw * RAD)], U = v3.cross(R, DIR16);
  const tv = Math.tan((F16.fov / 2) * RAD), th = (tv * 9) / 16;
  const ray = v3.norm(v3.add(DIR16, v3.add(v3.mul(R, (2 * F16.ex - 1) * th), v3.mul(U, (1 - 2 * F16.ey) * tv))));
  return sloopLocal(v3.sub(EYE16, v3.mul(ray, F16.dist)));
})();
/** the aim point 60 m out in the sloop's frame: the aim follows the deck halfway (Key, on the same deck, bobs half as
 *  much in the frame; the horizon carries the other half of the swell) */
const LOOK16_L = sloopLocal(v3.add(sloopStatic(LENS16_L[0], LENS16_L[1], LENS16_L[2]), v3.mul(DIR16, 60)));

export const ANTHEM_T = {
  /** the salvo: rounds already in the air at the fade-in; a fresh one rises from behind Erebus's hull on "fires" */
  salvo0: B["16.fires"] - 10.0, fires: B["16.fires"],
  /** the hero rocket: comes down over the fort and bursts above it on "fort" */
  hero0: B["16.fort"] - 4.3, hero1: B["16.fort"] - 0.05, burst: B["16.fort"] - 0.05,
  /** Key's beats (toKey: kept for SOUND, the moment the scene settles on Key after the burst; no camera move now) */
  toKey: B["16.fort"] + 0.1, lawyer: B["16.lawyer"], writes: atIn(18, "writes"), poem: B["16.poem"],
  /** 17b: the pyro along the barrier, the hero comet, the morph on "Mysore" */
  pyro0: B["17.rockets"] - 0.45, comet0: B["17.singing"] - 0.25, morph: B["17.mysore"] - LEAD,
};
/** the high arcs (they read from the sloop, 160 m behind Erebus): from her port scuttles, i.e. from behind her hull,
 *  up and over onto the fort (h = the arc's height over the chord) */
const ARC16 = (i: number, t0: number, dur: number, h: number, seed: number): RocketPath => {
  const m = erebusPort(6).from[i], aim: V3 = [FORT_TOP[0] + 12 * Math.sin(seed * 1.7), FORT_TOP[1] - 6 + 8 * Math.sin(seed * 0.9), FORT_TOP[2]];
  return arcPath(m, aim, t0, dur, h, 0.15, seed);
};
/** the hero lands on "fort" with the burst */
const HERO16: RocketPath = arcPath(erebusPort(6).from[3], FORT_TOP, ANTHEM_T.hero0, ANTHEM_T.hero1 - ANTHEM_T.hero0, 150, 0, 23);
/** the volley on "Britain fires them": five rounds from five scuttles, 0.2 s apart, rising from behind her hull */
const VOLLEY16 = [0, 1, 2, 4, 5].map((i, k) => ARC16(i, ANTHEM_T.fires - 0.25 + 0.2 * k, 5.6 + 0.4 * (k % 2), 135 + 20 * ((k * 3) % 4), 41 + k));
/** a few more high rounds: already in the air at the fade-in, then again on "lawyer" and "writes" */
const MORE16 = [
  ARC16(1, B["16"] - 3.6, 5.8, 150, 31), ARC16(4, B["16"] - 1.9, 6.0, 128, 32),
  ARC16(2, ANTHEM_T.lawyer - 0.9, 5.7, 145, 33), ARC16(5, ANTHEM_T.lawyer - 0.6, 6.1, 160, 34), ARC16(0, ANTHEM_T.writes - 0.2, 5.9, 140, 35),
];
/** Key's feet and eyes this frame: WORLD's pure sloop pose (the lens reads the same function, so he holds still on it) */
const keyFeet = (t: number) => keyAt(t);
const keyEyes = (t: number) => sloopDeck(t, KEY_ON[0], KEY_ON[1], KEY_ON[2] + 1.47);
/** the swell's roll (the user's rule: roll only from the swell): the lens looks across the sloop's beam, so her pitch is
 *  what it sees as a tilt of the horizon */
const roll16 = (fr: number) => sloopPose(fr / FPS).pitch * 0.8;
/** the frame: the lens rides the deck (heave and roll), the aim half follows it; a slow lens push through the dissolve
 *  that eases out by "Britain", then a near-hold on the swell */
const PUSH16 = { a: S16.a - 10, b: f(atIn(18, "Britain")), ease: 16, rate: 0.0008 };
const push16 = (fr: number) => {
  const { a, b, ease, rate } = PUSH16, x = Math.min(fr, b) - a, y = Math.min(Math.max(fr - b, 0), ease);
  return x <= 0 ? 0 : rate * (x + y - (y * y) / (2 * ease));
};
const frame16 = (fr: number): Shot => {
  const p = sloopDeck(fr / FPS, LENS16_L[0], LENS16_L[1], LENS16_L[2]);
  const fov = (360 / Math.PI) * Math.atan(Math.tan((F16.fov / 2) * RAD) * Math.exp(-push16(fr)));
  const onDeck = v3.norm(v3.sub(sloopDeck(fr / FPS, LOOK16_L[0], LOOK16_L[1], LOOK16_L[2]), p));
  return { pos: p, look: v3.add(p, v3.mul(v3.norm(v3.add(DIR16, onDeck)), 60)), fov, roll: roll16(fr) };
};

const stage16 = (t: number, cam: CamInfo, out: Stage) => {
  const T = ANTHEM_T;
  // FX's salvo from Erebus's port scuttles (the far side of her hull from the sloop: the rounds rise from behind her)
  // toward the fort, the glare on the cloud bases and the rain; plus the high arcs that read from here
  const port = erebusPort(5);
  salvo(out, cam, t, { from: port.from, dir: port.dir, target: FORT, t0: T.salvo0, period: 2.5, stagger: 0.37, elev: 17.5, dur: 9.6, speed: 24, glare: 1.1, seed: 11 });
  glareSky(out, cam, t, { y: 112, c: [22, 0, -720], ext: [260, 360], n: 170, r: [20, 36] });
  glareRain(out, cam, t, { n: 6000, gain: 1.1 });
  [...VOLLEY16, ...MORE16].forEach((pth, i) => rocket(out, cam, t, pth, { style: "congreve", size: 3.2, width: 0.5, smokeSize: 3.6, trail: 3.2, light: true, gain: 1.3, body: false, seed: 51 + i }));
  // the hero rocket, and its burst over the fort ("the bombs bursting in air": a red air-burst on "fort")
  rocket(out, cam, t, HERO16, { style: "congreve", size: 3.6, width: 0.55, smokeSize: 4.0, trail: 3.4, light: true, gain: 1.5, body: false, seed: 23 });
  // (1.1 km off: big and high enough to read over the far shore, in front of Key's face). Launch = word - FW_RISE (0.55)
  // - 0.05: the bloom starts 1.5 f before "fort" / "watching" (main 2026-11-08; it landed 0.4 s early, SOUND Phase 2)
  firework(out, [FORT[0] + 4, 75, FORT[2]], 120, t, T.burst - 0.55, { type: "peony", col: "#ff5a2a", col2: "#ffd25a", variant: 2, trail: false, light: true, gain: 7 });
  firework(out, [FORT[0] - 40, 95, FORT[2] + 30], 105, t, atIn(18, "watching") - 0.6, { type: "peony", col: "#ff3a2a", col2: "#ffd25a", variant: 1, trail: false, light: true, gain: 6 });
  // KEY at the port rail, in lost profile facing the bombardment (he never plays to the lens): watching the arcs rise
  // from behind Erebus and come down on the fort (eyes up and along them), startled by the volley on "fires", nervous
  // as it lands on "fort", wide-eyed again on "a lawyer watching", sobered "from a ship"; on "writes" he brings up the
  // letter and looks down at it; on "poem" a short dreamy beat (eyes closed, chin lifting), then back to the page. A
  // faint red-orange glare on his face from the bombardment in front of him
  const feet = keyFeet(t), ey = keyEyes(t);
  const fl = 0.8 + 0.2 * Math.sin(t * 7.3) * Math.sin(t * 4.1 + 1.1);
  out.glows.push({ p: [ey[0] + DIR16[0] * 3.2, ey[1] + 1.2, ey[2] + DIR16[2] * 3.2], col: [1.5 * fl, 0.45 * fl, 0.14 * fl], r: 4.5 });
  const k = track(t, [
    { t: 0, a: { sideView: true, sideMode: "stand", sideArm: null, hold: null, expr: "nervous", nod: -0.45, lookY: -0.75, look: 0.3 } },
    // "Britain fires them": the volley rises from behind Erebus: startled, the head comes up after it
    { t: T.fires - 0.1, a: { expr: "doubletake", nod: -0.55, lookY: -1, look: 0.5, brow: 1 }, dur: 5 },
    // "at an American fort": his eyes ride the arcs down onto the fort, nervous (the burst on "fort")
    { t: B["16.fort"] - 0.3, a: { expr: "nervous", nod: -0.15, lookY: -0.2, look: 0.7, tilt: -3, brow: 0 }, dur: 8 },
    // "a lawyer watching": up again to the next rounds, wide-eyed
    { t: T.lawyer - 0.15, a: { expr: "doubletake", nod: -0.55, lookY: -0.95, look: 0.4, tilt: 3, brow: 0.6 }, dur: 8 },
    // "from a ship": he follows one across, sobered, the brow knitting
    { t: atIn(18, "watching") + 0.2, a: { expr: "sad", nod: -0.5, lookY: -0.7, look: 0.5, tilt: 0, brow: -0.6 }, dur: 12 },
    // "writes": the letter comes up to his chest, he looks down at it
    { t: T.writes - 0.25, a: { sideArm: "hold", hold: "letterPencil", expr: "neutral", nod: 0.75, lookY: 1, look: 0.2, tilt: -3, brow: 0 }, dur: 8 },
    // "a poem": a short dreamy beat, eyes closed, the chin lifting
    { t: T.poem - 0.05, a: { expr: "devotion", nod: -0.3, lookY: -0.3, tilt: 4, brow: 1.2 }, dur: 8 },
    // ... and back to the page with a small smile (into the dissolve)
    { t: T.poem + 0.3, a: { expr: "talk_smile", nod: 0.75, lookY: 1, tilt: -2, brow: 0.3 }, dur: 8 },
  ], {}, [
    { t: T.fires + 0.05, kind: "jolt", amp: 0.6 },
    { t: B["16.fort"] + 0.05, kind: "jolt", amp: 0.4 },
    { t: atIn(18, "watching") - 0.1, kind: "browLift", amp: 0.6 },
    { t: T.writes + 0.1, kind: "browLift", amp: 0.8 },
  ]);
  act(out, cam, t, { who: R.keyRain, p: feet, a: k });
};

// ======================================================================================================
// 17a: the dawn flag
// ======================================================================================================
const FLAG = PT("mchenry", "flag", [46, 25.8, -1248.8]);
/** a lens below and in front of the garrison flag: the whole flag at the dissolve, then a slow push until its stripes
 *  fill the frame (the stripes the stadium's field flag takes over) */
const V17A: View = { pos: [FLAG[0] + 0.6, FLAG[1] - 6.6, FLAG[2] + 19.5], look: [FLAG[0] + 1.2, FLAG[1] - 0.9, FLAG[2]], fov: 46 };

// ======================================================================================================
// 17b: the stadium
// ======================================================================================================
const FIELD = PT("stadium", "fieldFlag", [0, 1.1, 0]);
/** the north edge of the field flag (the holders stand there; the flag is 31.6 m deep, held at waist height) */
const EDGE_Z = FIELD[2] + 15.8 + 0.25;
/** the barrier in front of the north stand (the pyro launchers sit on it), and a second line of field launchers just
 *  behind the flag holders (closer to the lens: the comets read big, their glare reaches the faces) */
const BARRIER_Z = 43.3, FIELD_PYRO_Z = EDGE_Z + 3.6;
/** the flag holders: cards exactly over the set's own faceless holders (stadium.ts: one every 1.6 m from x = -30, at
 *  the flag edge + 0.45 m), 0.26 m in front of them so they hide them */
const HOLDERS: V3[] = [-4.4, -2.8, -1.2, 0.4, 2.0, 3.6].map((x) => [x, 0, FIELD[2] + 15.8 + 0.45 - 0.27]);
/** the hero comet: up from a field launcher between the holders and the stand (it appears between the two framed
 *  holders' heads), decelerating like a comet into the open sky above the roof (~19 % from the top of the still frame);
 *  at the top it heels over and after the morph flies on as a Mysore iron rocket, picking up speed, climbing away over
 *  the stand. The ROCKET travels, the lens holds (round 2b) */
const COMET: RocketPath = (() => {
  const t0 = ANTHEM_T.comet0, tm = ANTHEM_T.morph, t1 = tm + 4.0;
  const P0: V3 = [-0.9, 1.2, 27.0], P1: V3 = [-0.6, 12.7, 28.0];
  const P2: V3 = [2.9, 15.1, 29.5], P3: V3 = [12.4, 20.0, 35];
  const f0 = (t: number): V3 | null => {
    if (t < t0 || t > t1) return null;
    if (t <= tm) {
      // the rise: a comet decelerating toward its top (ease out), bowing a little to the right
      const u = (t - t0) / (tm - t0), e = 1 - (1 - u) ** 2.4;
      return [P0[0] + (P1[0] - P0[0]) * e + 0.6 * Math.sin(Math.PI * e), P0[1] + (P1[1] - P0[1]) * e, P0[2] + (P1[2] - P0[2]) * e];
    }
    // after the morph: the Mysore rocket's own thrust along P1 -> P2 -> P3, picking up speed
    const u = (t - tm) / (t1 - tm), s = 0.22 * u + 0.78 * u * u;
    return lerp3(lerp3(P1, P2, s), lerp3(P2, P3, s), s);
  };
  return customPath(f0, { t0, t1, kind: "comet" });
})();
/** a few near pyro comets on "the rockets' red glare" (bigger than the set-wide pyro: their flames and glare read on
 *  the faces), rising from the field just behind the holders, each with a red burst at its top */
const NEAR_PYRO = [[-6.5, 0.0], [4.5, 0.18], [-2.6, 0.33], [7.5, 0.5], [-8.5, 0.7], [2.2, 0.86]].map(([x, dt], i) => {
  const t0 = ANTHEM_T.pyro0 + 0.1 + dt, h = 8.5 + 3 * ((i * 37) % 7) / 6, top: V3 = [x + (i % 2 ? 1.0 : -1.0), 1.2 + h, FIELD_PYRO_Z + 4.0];
  const from: V3 = [x, 1.2, FIELD_PYRO_Z + 3.0], dur = 1.15;
  return { t0, top, path: customPath((t) => { const u = (t - t0) / dur; if (u < 0 || u > 1) return null; const e = 1 - (1 - u) ** 2; return lerp3(from, top, e); }, { t0, t1: t0 + dur, kind: "pyro" }) };
});
/** 17b, ONE low frame (round 2b: the user's calm-camera note; the rocket travels, the lens does not): the lens just
 *  above the field flag's edge, 4 m in front of two singing holders (their faces at ~53 % of the height, the flag's
 *  stripes along the bottom, the packed stand behind); a slow push from the dissolve; from "sings" it tilts up 10.5 deg
 *  at an even, slow rate (<= 0.17 deg/f), so the red pyro climbs into a widening strip of night sky over the roof
 *  ("the rockets' red glare"); the tilt has eased out as the hero comet launches, so the comet rises through a
 *  near-still frame and turns into the Mysore rocket on "Mysore". Under it all the lens rises 0.42 m at a steady
 *  ~3 mm/f to the end (a slow boom: the near heads sink onto the bottom edge while the stand and sky hold; slow enough
 *  that the parallax reads well under 0.18 %/f of "zoom") */
const LENS17: V3 = [-0.4, 1.38, HOLDERS[0][2] - 4.0];
const BOOM17 = 0.42;
/** the aim: elevations from the lens (rad); azimuth 0 (looking +z: the two framed holders sit symmetric, ~18 % / 82 %) */
const E17_0 = (5.5 * Math.PI) / 180, E17_1 = (16.0 * Math.PI) / 180;
const dirOf = (el: number, az: number): V3 => [Math.cos(el) * Math.sin(az), Math.sin(el), Math.cos(el) * Math.cos(az)];
/** an even-rate move with eased ends (12 f each): 0..1 over [a, b] (frames) */
const evenRamp = (fr: number, a: number, b: number, ease = 12) => {
  const T = Math.max(1, b - a), e = Math.min(ease, T / 2), v = 1 / (T - e);
  const x = fr - a;
  if (x <= 0) return 0;
  if (x >= T) return 1;
  if (x < e) return (v * x * x) / (2 * e);
  if (x > T - e) return 1 - (v * (T - x) * (T - x)) / (2 * e);
  return v * (x - e / 2);
};
/** the tilt window: from just before "sings" until 12 f after the comet's launch (its ease-out) */
const TILT17: [number, number] = [f(B["17.sings"]) - 6, f(ANTHEM_T.comet0) + 12];
/** the lens creeps forward along its view (the slow push: 4 m x the pushK factor, ~4 mm/f onto the holders) and rises
 *  BOOM17 over the whole shot; it aims at the stand and the sky (30 m out: the frame's background, so the look point is where
 *  the picture's motion is read; the focus stays on the holders, DOF below) */
/** the slow push on the singing holders through the dissolve (a lens zoom, 0.16 %/f, easing out by "sings" + 0.5 s,
 *  as the tilt takes over): the log of the zoom so far */
const PUSH17 = { a: S175.a - 13, b: f(B["17.sings"]), ease: 14, rate: 0.0016 };
const push17 = (fr: number) => {
  const { a, b, ease, rate } = PUSH17, x = Math.min(fr, b) - a, y = Math.min(Math.max(fr - b, 0), ease);
  return x <= 0 ? 0 : rate * (x + y - (y * y) / (2 * ease));
};
const low17 = (fr: number): Shot => {
  const g = evenRamp(fr, TILT17[0], TILT17[1]), el = E17_0 + (E17_1 - E17_0) * g, d = dirOf(el, 0);
  const gb = evenRamp(fr, TILT17[0], S175.b, 14);
  const pos = v3.add([LENS17[0], LENS17[1] + BOOM17 * gb, LENS17[2]], v3.mul(d, 4.0 * (1 - pushK(fr, S175.a - 4, 0.0011))));
  const fov = (360 / Math.PI) * Math.atan(Math.tan((58 * Math.PI) / 360) * Math.exp(-push17(fr)));
  return { pos, look: v3.add(pos, v3.mul(d, 30)), fov, roll: 0 };
};
/** the holders' faces (the focus plane of 17b) */
const FOCUS17: V3 = [-0.4, 1.62, HOLDERS[0][2]];

const stage175 = (t: number, cam: CamInfo, out: Stage) => {
  const T = ANTHEM_T, end = B["17.mysore"] + 1.5;
  // the pyro: red comets from the field launchers behind the holders and from the barrier in front of the stand, red
  // and gold bursts above the crowd ("the rockets' red glare"); their glare lights the faces
  pyro(out, cam, t, { from: [[-12, 1.2, FIELD_PYRO_Z], [12, 1.2, FIELD_PYRO_Z]], line: true, t0: T.pyro0 + 0.9, t1: end, rate: 2.2, h: [15, 24], dur: 1.3, lean: 2.5, burst: true, burstSize: [10, 15], seed: 6,
    palette: ["#ff3a2a", "#ff5a3a", "#ffd25a", "#ff2a4a"] });
  pyro(out, cam, t, { from: [[-16, 1.6, BARRIER_Z], [16, 1.6, BARRIER_Z]], line: true, t0: T.pyro0 + 0.2, t1: end, rate: 3.0, h: [24, 34], dur: 1.5, lean: 3, burst: true, burstSize: [12, 20], seed: 8 });
  NEAR_PYRO.forEach((c, i) => {
    rocket(out, cam, t, c.path, { style: "pyro", size: 1.7, width: 0.08, smokeSize: 0.35, trail: 1.0, rate: 48, light: true, gain: 1.4, launch: false, body: false, sparks: 190, seed: 61 + i });
    firework(out, c.top, 12 + 2 * (i % 3), t, c.t0 + 1.25 - 0.55, { type: i % 3 === 1 ? "willow" : "peony", col: i % 2 ? "#ff3a2a" : "#ff5a3a", col2: "#ffd25a", variant: i, trail: false, light: true });
  });
  // the hero comet: a pyro trail until the morph, then a Mysore iron rocket (white black-powder smoke, orange flame); a
  // thin, short trail (it rises beside the lens)
  rocket(out, cam, t, COMET, { style: "pyro", morph: { t0: T.morph, dur: 0.3 }, size: 1.2, width: 0.08, smokeSize: 0.4, trail: 1.3, rate: 60, light: true, launch: false, body: true, bodyScale: 3.0, seed: 31 });
  // the holders: hands on the flag's edge, singing (a slow open-close: the anthem's long notes), eyes up at the pyro
  HOLDERS.forEach((p, i) => {
    const sing = 0.3 + 0.28 * Math.sin((t - 68) * 2 * Math.PI * (0.55 + 0.05 * (i % 3)) + i * 1.3);
    const a = track(t, [
      { t: 0, a: { pose: "grip", k: 0, expr: i % 2 ? "proud" : "smile_closed", lookY: -0.3 + 0.05 * (i % 3), look: (i - 2.5) * -0.1 } },
      { t: B["17.rockets"] + 0.05 + i * 0.04, a: { expr: i === 2 ? "awe" : i % 2 ? "proud" : "smile", lookY: -0.85, look: (i - 2.5) * -0.05 }, dur: 7 },
      { t: B["17.grandchild"] + i * 0.05, a: { expr: i % 2 ? "smile" : "proud", lookY: -0.95 }, dur: 8 },
    ], {}, [{ t: B["17.glare"] + i * 0.05, kind: "browLift", amp: 0.7 }]);
    act(out, cam, t, { who: crowd(20 + i * 3, "fan"), p, s: 1.08, a: { ...a, talk: sing } });
  });
};

// ======================================================================================================
// cameras, lens, staging
// ======================================================================================================
export const CAMS: Record<number, Key[]> = {
  16: [{ f: S16.a, s: frame16 }],
  17: [{ f: S17.a, s: push(V17A, S17.a - 6, 0.0035) }],
  17.5: [{ f: S175.a, s: low17 }],
};
export const DOF: Dof[] = [
  { f: S16.a - 4, dur: 8, cInf: 3, focus: (fr) => keyEyes(fr / FPS) },
  { f: S17.a - 4, dur: 8, cInf: 0 },
  { f: S175.a - 4, dur: 8, cInf: 2.5, focus: () => FOCUS17 },
];
export const KICKS: Kick[] = [];

export const stage = (shot: ShotDef, t: number, fr: number, cam: CamInfo, out: Stage) => {
  void fr;
  if (shot.id === 16) stage16(t, cam, out);
  else if (shot.id === 17.5) stage175(t, cam, out);
};
