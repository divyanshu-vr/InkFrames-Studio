// Scene module "goa" (shots 5, 6): camera keys, lens (DOF), impact kicks and staging for these shots only.
// Owner edits stay in this file. Frames are first-take frames wrapped in F() (re-voice warp); voice-tied times come
// from the words (kit.W() + a few extra words resolved here with wt/wi). Views come from the set's VIEWS.
//   shot 5: street at dawn; cut (2 f before "Krishna") to the fight staged in depth: Krishna (near, left) spins the
//           Sudarshana chakra above his raised hand; on "killed" it leaves that hand as a spinning blur of light (his
//           arm follows through to point at the demon), crosses the frame evenly into depth and hits Narakasura's
//           belly on "demon" (flash + kick, pained face); he recoils, topples to the right (dazed) and lands on
//           "Narakasura" (dust + kick); the chakra flies back to Krishna's raised hand
//   shot 6: low up at the giant effigy (kids cheer and the lens punches in on "giant"); cut on "burn": a burst column
//           of flame on the stand with a spray of embers, then the fire climbs from the deck to the horns (engulfed
//           ~0.4 s later), smoke + a warm glow over the street, three kids cheer in the foreground, and the gold sun
//           (the set's disc, sets/goa.ts sunriseAt) comes up over the paddy hills right of the effigy on "before
//           sunrise" (half clear on "sunrise")
/* eslint-disable @typescript-eslint/no-unused-vars */
import { vp, vpv, rolled, between, F, Key, Dof, Kick, pushK, dolly, zoom, Shot } from "../camkit";
import { act, special, flameAt, cardPoint, W, M, after, ramp, dyn, N, NKEYS, WORDS_AT, Pose } from "./kit";
import { blob, Stage, CamInfo, Place, LEAD, q, viewOf, light2D, FxPlace, lidAt, headVOf } from "../cast";
import { Pen, Outfit, Expr, handPos, FrontOpts, bodyFront } from "../toon";
import { NARRATOR, folk, kid, dhaki, priest, courtier, king } from "../people";
import { GOD, ELEPHANT, EFFIGY, FOOT, CLOAK } from "../gods";
import * as FX from "../fxin";
import { FPS, clamp01, smooth, hh, wt, wi } from "../timing";
import type { ShotDef } from "../story";
import type { V3, View } from "../sets/types";
import { SET_VIEWS } from "../sets/index";
import { sunriseAt } from "../sets/goa";

// ---------------- extra word times (s) ----------------
let _G: Record<string, number> | null = null;
const G = () => {
  if (_G) return _G;
  const goa = wi("Goa");
  _G = { naraka: wt("Narakasura", goa), before: wt("before", goa), sunrise: wt("sunrise", goa), end: wt("Ask", wi("sunrise", goa)) };
  return _G;
};
const fr = (s: number) => Math.round(s * FPS);
const view = (name: string): View => SET_VIEWS.goa[name];
/** a set view held with a creeping dolly (rate/f from f0) plus a punch from frame fp for n frames */
const creepPunch = (name: string, f0: number, rate: number, fp: number, punch: number, n: number) => (f: number): Shot => {
  const v = view(name);
  return dolly(v.pos, v.look, pushK(f, f0, rate) * pushK(f, fp, 0, punch, n), { fov: v.fov ?? 40, roll: v.roll ?? 0 });
};
/** a set view held with a creeping ZOOM (foreground kids and the far effigy grow together) */
const creepZoom = (name: string, f0: number, rate: number) => (f: number): Shot => {
  const v = view(name);
  return zoom(v.pos, v.look, v.fov ?? 40, pushK(f, f0, rate), { roll: v.roll ?? 0 });
};

// ---------------- timeline of the fight (s) ----------------
const fight = () => {
  const w = W(), g = G();
  const launch = w.killed - LEAD, hit = w.demon - LEAD, land = g.naraka - LEAD;
  return { launch, hit, land, topple: hit + 3 / FPS, back0: land + 2 / FPS, back1: land + 13 / FPS };
};

/** the cut from the street wide to the fight, 2 f before "Krishna": the fight opens on the raised chakra */
const CUT5 = F(392);
/** the cut to the burning effigy: 2 f before the whoosh + kick on "burn" (503), so the new framing settles first */
const CUT6 = F(499);

export const CAMS: Record<number, Key[]> = {
  // GOA: street at dawn, cut to the fight on "Krishna" (394); push on the throw ("killed" 403) that stops on the hit
  5: [
    { f: F(364), s: vp("goa", "street_dawn", F(364), 0.002) },
    { f: CUT5, cut: true, s: creepPunch("fight", CUT5, 0.0016, fr(fight().launch), 0.0045, 12) },
  ],
  // "so Goans build giant demons" (445-480): low up at the effigy, creeping in, punch on "giant" (467); cut on "burn"
  // (503) to the burning effigy with the kids in the foreground and the sunrise (the world sun is moved out of frame:
  // the visible sun is the set's disc rising over the hills, sets/goa.ts sunriseAt)
  6: [
    { f: F(445), s: creepPunch("effigy_low", F(445), 0.002, fr(W().giant) - 2, 0.0045, 26), sun: { az: 4, el: 6 } },
    { f: CUT6, cut: true, s: creepZoom("burn", CUT6, 0.0013), sun: { az: 64, el: 7 } },
  ],
};

export const DOF: Dof[] = [
  { f: F(364), cInf: 0 },
  { f: CUT5, cInf: 7, focus: () => [-0.2, 1.3, 5.3] },       // between Krishna (4 m) and Narakasura (6.6 m)
  { f: F(445), cInf: 8 },
  { f: CUT6, cInf: 0 },
];

export const KICKS: Kick[] = [
  [W().demon - LEAD, 0.6],      // the chakra hits Narakasura
  [G().naraka - LEAD, 1.0],     // Narakasura hits the ground
  [W().burn - LEAD, 0.8],       // the effigy bursts into flame
];

// ---------------- effect cards drawn here ----------------
const INKC = "#241726";
/** soft light blob (chakra trail, fire glow, sun halo) */
const drawBlob = (col: string, core: string) => (p: Pen) => {
  const g = p.g, gr = g.createRadialGradient(64, 64, 0, 64, 64, 64);
  gr.addColorStop(0, core); gr.addColorStop(0.25, col); gr.addColorStop(1, "rgba(0,0,0,0)");
  g.fillStyle = gr; g.fillRect(0, 0, 128, 128);
};
/** the chakra in flight: a spinning blur of gold light (rim, rings, spokes smeared into arcs). Drawn ADDITIVE, so the
 *  demon's face reads through it as it streaks past (the solid chakra is drawn at the wind-up and the return) */
const drawChakraBlur = (p: Pen) => {
  const g = p.g, C = 128, TAU2 = Math.PI * 2;
  const gr = g.createRadialGradient(C, C, 0, C, C, 124);
  gr.addColorStop(0, "rgba(255,244,190,0.95)"); gr.addColorStop(0.28, "rgba(255,206,90,0.4)"); gr.addColorStop(0.78, "rgba(255,186,64,0.3)"); gr.addColorStop(1, "rgba(255,160,40,0)");
  g.fillStyle = gr; g.fillRect(0, 0, 256, 256);
  const ring = (r: number, w: number, a: number) => { g.strokeStyle = `rgba(255,214,96,${a})`; g.lineWidth = w; g.beginPath(); g.arc(C, C, r, 0, TAU2); g.stroke(); };
  ring(106, 16, 0.95); ring(84, 6, 0.7); ring(52, 5, 0.6); ring(20, 9, 0.95);
  g.lineCap = "round";
  for (let i = 0; i < 8; i++) { const a = (i / 8) * TAU2; g.strokeStyle = "rgba(255,170,50,0.6)"; g.lineWidth = 7; g.beginPath(); g.arc(C, C, 68, a, a + 0.55); g.stroke(); }
};
/** impact star: 8 sharp white-gold spikes (one 4-frame flash) */
const drawImpact = (p: Pen) => {
  const g = p.g, C = 128;
  g.fillStyle = "rgba(255,246,200,1)";
  g.beginPath();
  for (let i = 0; i < 16; i++) { const a = (i / 16) * Math.PI * 2, r = i % 2 ? 34 : i % 4 ? 92 : 124; g.lineTo(C + Math.cos(a) * r, C + Math.sin(a) * r); }
  g.closePath(); g.fill();
  g.fillStyle = "rgba(255,255,255,1)"; g.beginPath(); g.arc(C, C, 30, 0, Math.PI * 2); g.fill();
};
const fx = (out: Stage, f: FxPlace) => out.fx.push(f);

// ---------------- shot 5: the fight ----------------
/** Narakasura's card: the 600 x 1000 body design shifted 100 units right inside a 1500-wide card, feet at (400, 975) */
const NCARD: [number, number, number, number] = [1500, 1000, 400, 975];
const shotFight = (t: number, f: number, cam: CamInfo, out: Stage) => {
  const w = W(), T = fight();
  const kp = M("goa", "krishna", [-0.5, 0, 6.5]), np = M("goa", "naraka", [0.12, 0, 3.9]);
  const NS = 1.12;                                                   // the demon king is a head taller
  // "after Krishna" from the cut on (CUT5 is 2.2 f before the word): the fight never opens on the flute pose
  const afterK = after(t, w.krishna) || f >= CUT5;
  // Krishna: flute in the wide shot; from the cut his raised hand spins the chakra (the wind-up, held); on "killed"
  // it leaves that hand (his arm stays up for the release frames, so it visibly flies off his hand), then his arm
  // follows through to point at the demon; when it has flown back, he raises it again. (A release from the pointing
  // hand has no screen travel in this lens: the hand sits right in front of Narakasura's belly.)
  const tFollow = T.launch + 2 / FPS;
  const raised = afterK && (t < tFollow || t >= T.back1);
  const kfo: FrontOpts = !afterK ? { pose: "flute", hold: "flute", expr: "confident", k: q((t * 3) % 1, 12) }
    : raised ? { pose: "raise", hold: "palm", side: 1, expr: t >= T.back1 ? "proud" : t >= T.launch ? "fierce" : "confident" }
    : t < T.land ? { pose: "point", side: 1, expr: "fierce" } : { pose: "hips", expr: "proud" };
  // (no blink on the cut or on the throw: the eyes stay open through the action)
  const kpl = act(out, cam, t, { o: GOD.krishna, okey: "krishna", i: 60, p: kp, fo: kfo, swaps: [T.land, T.back1] });
  // the chakra spins just above the raised hand (the wind-up and the release; the return ends there)
  const hand = handPos(GOD.krishna, { mode: "stand", pose: "raise", hold: "palm", side: 1, light: light2D(cam, false), seed: (60 % 7) + 1 }).R;
  const handW = cardPoint(cam, kpl, hand[0], hand[1] - 110);
  // Narakasura: smug, angry from the cut, shocked by the throw; hit on "demon": pained (3 f), recoil, topple right,
  // dazed, land (positive tilt = the head goes to screen right, away from Krishna)
  const tip = t < T.hit ? 0 : t < T.topple ? 14 * smooth((t - T.hit) / (T.topple - T.hit)) : 14 + 70 * Math.pow(clamp01((t - T.topple) / (T.land - T.topple)), 2);
  const down = t >= T.land, fallK = clamp01((t - T.topple) / (T.land - T.topple));
  const nfo: FrontOpts = {
    pose: t < T.hit ? (afterK ? "point" : "hips") : "shrug", side: -1,
    expr: down || t >= T.topple ? "dazed" : t >= T.hit ? "pained" : t >= T.launch ? "shock" : afterK ? "angry" : "smug",
    tilt: down ? 86 : tip, mode: t >= T.topple + 2 / FPS ? "fall" : "stand", k: 0.3,
    blink: lidAt(t, 61, [T.launch]), light: light2D(cam, false), seed: (61 % 7) + 1,
  };
  // drawn on a wide card (the standard 600-unit body card + room on the right) so the toppled head is not clipped;
  // the card sinks as he lands so the body lies on the street instead of floating at hip height
  const nkey = "nar|" + [nfo.pose, nfo.expr, q(nfo.tilt ?? 0, 1), nfo.mode, q(Number(nfo.blink), 4), q(nfo.light ?? 0, 100)].join("|");
  const npl = special(cam, nkey, NCARD, (p) => { p.g.translate(100, 0); bodyFront(p, GOD.narakasura, nfo); }, np[0], np[1] - 0.3 * NS * Math.pow(fallK, 2), np[2], NS);
  npl.headV = headVOf(GOD.narakasura, nfo);
  out.places.push(npl);
  blob(out, np[0] + 0.45 * fallK, np[1], np[2], NS * (1 + 0.6 * fallK));
  // the target is his belly (the chakra and the impact star stay below his face, so the hit reaction reads)
  const belly: V3 = [np[0], 1.0 * NS, np[2]];
  // the chakra: spinning above the raised hand, then thrown into depth along a slightly dipping path (as a spinning
  // blur of light: his face sits on the line from the hand to his belly in this lens and reads through it), then back
  // to the raised hand
  const arc = (a: V3, b: V3, u: number, hgt: number): V3 => [a[0] + (b[0] - a[0]) * u, a[1] + (b[1] - a[1]) * u + hgt * Math.sin(Math.PI * u), a[2] + (b[2] - a[2]) * u];
  const ARC = -0.1;
  // the throw moves evenly ACROSS THE SCREEN (inverse perspective: at constant 3D speed it would cross in 4 frames and
  // then hover at his belly while it recedes), easing in a little so it slams into him on "demon"
  const dist = (p: V3) => Math.hypot(p[0] - cam.pos.x, p[1] - cam.pos.y, p[2] - cam.pos.z);
  const d0 = dist(handW), d1 = dist(belly);
  const flyAt = (tt: number): V3 => {
    const s = Math.pow(clamp01((tt - T.launch) / (T.hit - T.launch)), 1.15);
    return arc(handW, belly, (d0 * s) / (d1 - (d1 - d0) * s), ARC);
  };
  let cp: V3 | null = null, fly = 0;
  if (afterK && t < T.launch) cp = handW;
  else if (t >= T.launch && t < T.hit + 1 / FPS) { fly = 1; cp = flyAt(t); }
  else if (t >= T.back0 && t < T.back1) { const u = smooth((t - T.back0) / (T.back1 - T.back0)); cp = arc(belly, handW, u, 0.9); fly = 0.5; }
  else if (t >= T.back1) cp = handW;
  if (cp) {
    // motion trail while flying: fading light blobs at the previous positions
    if (fly > 0 && t < T.hit + 1 / FPS) for (let k = 1; k <= 4; k++) {
      if (t - k / FPS <= T.launch) continue;
      const p = flyAt(t - k / FPS);
      fx(out, { key: "ctrail", cw: 128, ch: 128, draw: drawBlob("rgba(255,190,70,0.55)", "rgba(255,240,190,0.9)"), x: p[0], y: p[1], z: p[2], w: 0.5 * (1 - k * 0.15), h: 0.5 * (1 - k * 0.15), mode: "add", gain: 1.4 * (1 - k * 0.2) });
    }
    // solid on the hand and on the release frame, a spinning blur of light once it streaks away
    if (fly === 1 && t >= T.launch + 1.5 / FPS) {
      fx(out, { key: "chakraBlur", cw: 256, ch: 256, draw: drawChakraBlur, x: cp[0], y: cp[1], z: cp[2], w: 0.5, h: 0.5, rot: -t * 1.4 * Math.PI * 2, mode: "add", gain: 1.25 });
      out.glows.push({ p: cp, col: [1.6, 1.2, 0.4], r: 1.7 });
    } else FX.chakra(out, cp, 0.42, t, { spin: 1.4, gain: 0.7, glow: true, light: true });
  }
  // the hit: an impact star + glints on the demon's belly (5 frames), then a dust puff where he lands
  if (t >= T.hit && t < T.hit + 5 / FPS) {
    const a = 1 - (t - T.hit) * FPS / 5;
    fx(out, { key: "impact", cw: 256, ch: 256, draw: drawImpact, x: belly[0], y: belly[1], z: belly[2] + 0.2, w: 1.0 * (0.7 + 0.3 * a), h: 1.0 * (0.7 + 0.3 * a), rot: 0.3, mode: "add", gain: 2.6 * a });
  }
  FX.glitter(out, belly, 0.7, 7, t, { seed: 5, t0: T.hit, dur: 0.4, size: 0.3, col: "#fff1b0", gain: 3 });
  FX.dustPuff(out, [np[0] + 0.6, 0, np[2] - 0.2], 1.25, t, T.land, { seed: 5, dur: 0.6 });
  FX.dustRing(out, [np[0] + 0.55, 0, np[2] - 0.2], 0.9, t, T.land, { seed: 6, dur: 0.7, size: 0.45 });
};

// ---------------- shot 6: the effigy ----------------
/** fire parts climbing the effigy: [dx, dy above the deck, flame height, delay after "burn" (s), smoke] */
const FIRE: [number, number, number, number, boolean][] = [
  [0, 0.1, 3.4, 0.0, false], [-1.0, 0.25, 2.6, 0.04, false], [1.0, 0.25, 2.6, 0.07, false],
  [-0.45, 1.8, 2.9, 0.16, false], [0.5, 2.0, 2.7, 0.2, true],
  [0, 3.2, 3.6, 0.32, false],
  [-0.65, 4.3, 3.1, 0.46, true], [0.65, 4.5, 2.9, 0.52, false],
  [0, 5.7, 3.4, 0.66, true],
  [-1.35, 5.5, 2.3, 0.8, false], [1.4, 5.7, 2.3, 0.86, false],
];
/** a spray of ~20 embers flung out of the stand on "burn" (0.5 s): each glint flies out and up, slows, drops a little */
const embers = (out: Stage, c: V3, t: number, t0: number, n = 20, dur = 0.5) => {
  const u = (t - t0) / dur;
  if (u < 0 || u > 1) return;
  const e = 1 - (1 - u) ** 2;
  for (let i = 0; i < n; i++) {
    const a = (i / n) * Math.PI * 2 + 0.9 * hh(i, 41), r = 2.2 + 2.0 * hh(i, 42), up = 0.4 + 1.2 * hh(i, 43);
    const p: V3 = [c[0] + Math.cos(a) * r * e, c[1] + up * r * e - 1.6 * u * u, c[2] + Math.sin(a) * r * 0.45 * e];
    FX.sparkle(out, p, 0.38 + 0.25 * hh(i, 44), t, { t0: t0 - 1 / FPS, dur: dur + 2 / FPS, seed: 60 + i, col: i % 3 ? "#ffcf6a" : "#fff1b0", gain: 3 });
  }
};
const shotEffigy = (t: number, f: number, cam: CamInfo, out: Stage) => {
  const w = W(), g = G();
  const ep = M("goa", "effigy", [0, 1.05, -8.35]);
  const tB = w.burn - LEAD, burnView = f >= CUT6;
  const burn = clamp01((t - tB) / 1.7);
  out.places.push(special(cam, `effigy|${q(burn, 20)}`, EFFIGY.card, (p) => EFFIGY.draw(p, { burn: q(burn, 20) }), ep[0], ep[1], ep[2], 2.0, { shadow: false }));
  if (!burnView) {
    // effigy_low: the kids around the cart cheer on "giant"
    for (let i = 0; i < 6; i++) {
      const p = M("goa", "kid" + (i + 1), [-2.6 + i * 1.05, 0, 1.5 + (i % 2) * 0.6]);
      const o = i === 2 ? N.goa : kid(i);
      const cheer = after(t, w.giant + i * 0.06);
      act(out, cam, t, { o, okey: i === 2 ? "ngoa" : `kid${i}`, i: 70 + i, p, s: 0.74, fo: { pose: cheer ? "cheer" : "point", expr: "grin", k: q((t * 2.2 + i * 0.2) % 1, 12), side: i % 2 ? 1 : -1 } });
    }
    return;
  }
  // "burn": a whoosh and a tall burst column of flame on the stand with a spray of embers, then the fire climbs from
  // the deck to the horns (engulfed ~0.4 s later)
  const wu = (t - tB) * FPS + 1e-6;
  // (a moderate flash: brighter, it washed the burst column into a white glow and hid the flame tongues)
  if (wu >= 0 && wu < 8) fx(out, { key: "whoosh", cw: 128, ch: 128, draw: drawBlob("rgba(255,170,60,0.7)", "rgba(255,245,200,1)"), x: ep[0], y: ep[1] + 1.4, z: ep[2] + 0.8, w: 6, h: 6, mode: "add", gain: 1.2 * (1 - wu / 8) });
  FIRE.forEach(([dx, dy, h, d0, smoke], i) => {
    const d = d0 * 0.45, k = ramp(t, tB + d, tB + d + 0.1);
    if (k <= 0) return;
    const hb = i === 0 ? h + (5.5 - h) * (1 - smooth((t - tB - 0.3) / 0.3)) : h;   // the burst column: 5.5 m, then settles
    FX.fire(out, [ep[0] + dx, ep[1] + dy, ep[2] + 0.3], hb * (0.9 + 0.1 * Math.sin(t * 5 + i)), t, { seed: 10 + i, k, smoke, light: i % 2 === 0, gain: 2.6 });
  });
  embers(out, [ep[0], ep[1] + 0.6, ep[2] + 0.5], t, tB);
  // a warm glow over the whole effigy (behind the flames) and on the street in front of it
  const gk = ramp(t, tB, tB + 0.9) * (0.92 + 0.08 * Math.sin(t * 11));
  fx(out, { key: "effGlow", cw: 128, ch: 128, draw: drawBlob("rgba(255,140,50,0.45)", "rgba(255,200,120,0.75)"), x: ep[0], y: ep[1] + 4.6, z: ep[2] - 0.6, w: 13, h: 15, mode: "add", gain: 1.1 * gk, yawOnly: true });
  out.glows.push({ p: [ep[0], ep[1] + 3.5, ep[2] + 2.5], col: [1.9 * gk, 0.9 * gk, 0.28 * gk], r: 16 });
  // the sun comes up over the paddy hills right of the effigy (the gold disc is the set's, sets/goa.ts sunriseAt;
  // the world sun is out of frame): rays and a tight halo behind it, a hot core on it (blooms); the hills hide the
  // part below the horizon. Half the disc is clear on "sunrise".
  const sr = sunriseAt(t), sp = sr.p, su = sr.su;
  FX.godRays(out, [sp[0], sp[1], sp[2] - 40], 260, t, { col: "#ffd9a0", n: 18, gain: 0.3 + 0.3 * su, spin: 0.01, core: false, seed: 2 });
  fx(out, { key: "sunHalo", cw: 128, ch: 128, draw: drawBlob("rgba(255,196,120,0.45)", "rgba(255,236,190,0.85)"), x: sp[0], y: sp[1], z: sp[2] - 30, w: 120, h: 120, mode: "add", gain: 0.3 + 0.2 * su });
  fx(out, { key: "sunCore", cw: 128, ch: 128, draw: drawBlob("rgba(255,200,90,0.5)", "rgba(255,240,170,1)"), x: sp[0], y: sp[1], z: sp[2] + 2, w: sr.d * 0.75, h: sr.d * 0.75, mode: "add", gain: 0.8 });
  // three kids in the foreground cheer the fire (faces below the caption band)
  const kids: [number, Expr, number][] = [[1, "laugh", 0], [3, "awe", 1], [4, "laugh", 2]];
  kids.forEach(([ki, expr, j]) => {
    const p = M("goa", "bkid" + (j + 1), [0.2 + j * 0.6, 0, 4.4]);
    act(out, cam, t, { o: j === 1 ? N.goa : kid(ki), okey: j === 1 ? "ngoaB" : `bkid${j}`, i: 76 + j, p, s: 0.74,
      fo: { pose: "cheer", expr: after(t, w.burn + 0.1 * j) ? expr : "grin", k: q((t * 2.4 + j * 0.33) % 1, 12), side: j % 2 ? 1 : -1 }, swaps: [w.burn] });
  });
};

const shotGoa = (id: number, t: number, f: number, cam: CamInfo, out: Stage) => {
  if (id === 5) shotFight(t, f, cam, out);
  else shotEffigy(t, f, cam, out);
};

export const stage = (shot: ShotDef, t: number, f: number, cam: CamInfo, out: Stage) => {
  shotGoa(shot.id, t, f, cam, out);
};
