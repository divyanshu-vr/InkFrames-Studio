// Scene module "jain" (shots 19, 20): camera keys, lens (DOF), impact kicks and staging for these shots only.
// Owner edits stay in this file. Frames are first-take frames wrapped in F() (re-voice warp); voice-tied times come
// from the words (kit.W()). Views come from the sets' VIEWS (vp) or inline framings (vpv).
/* eslint-disable @typescript-eslint/no-unused-vars */
import { vp, vpv, rolled, between, F, Key, Dof, Kick, pushK, dolly, Shot } from "../camkit";
import { act, special, flameAt, cardPoint, W, M, after, ramp, dyn, N, NKEYS, WORDS_AT, Pose } from "./kit";
import { blob, Stage, CamInfo, Place, LEAD, q, viewOf, light2D } from "../cast";
import { Pen, Outfit, Expr, handPos, FrontOpts } from "../toon";
import { NARRATOR, folk, kid, dhaki, priest, courtier, king } from "../people";
import { GOD, ELEPHANT, EFFIGY, FOOT, CLOAK } from "../gods";
import * as FX from "../fxin";
import { FPS, clamp01, smooth, hh } from "../timing";
import type { ShotDef } from "../story";
import type { V3 } from "../sets/types";
import * as PAL from "../sets/palace";
import * as GW from "../sets/gwalior";
import * as AYO from "../sets/ayodhya";
import * as OCN from "../sets/ocean";

import * as JAL from "../sets/jalmandir";
import { wt, wi } from "../timing";

/** the cut from the temple to Mahavira lands just before "Mahavira" (1361) */
const CUT19 = F(1359);
/** a slow extra push (per frame, soft edges) for n frames from f0 on top of a framing */
const pushOn = (s: (f: number) => Shot, f0: number, rate: number, n: number) => (f: number): Shot => {
  const a = s(f);
  return dolly(a.pos, a.look, pushK(f, f0, 0, rate, n), { fov: a.fov, roll: a.roll });
};
export const CAMS: Record<number, Key[]> = {
  // JAIN: across the pond, then cut close to Mahavira in the central arch; a gentle push on "nirvana" (1388)
  19: [
    { f: F(1328), s: vp("jalmandir", "temple_wide", F(1328), 0.0018) },
    { f: CUT19, cut: true, s: pushOn(vp("jalmandir", "mahavira_ms", CUT19, 0.0018), F(1386), 0.0035, 22) },
  ],
  // "the light ... had left the world" (dim; the beam fades from the sky), cut to eye level on the causeway beside
  // the file of eighteen kings (1456)
  20: [
    { f: F(1408), s: vp("jalmandir", "temple_wide", F(1408), 0.0012) },
    { f: F(1454), cut: true, s: vp("jalmandir", "causeway_low", F(1454), 0.0012) },
  ],
};

export const DOF: Dof[] = [
  { f: F(1328), cInf: 0 },
  { f: CUT19, cInf: 10 },
  { f: F(1408), cInf: 0 },
  // focus on the nearest king (~7 m from the lens; the file recedes to the temple, softening with distance)
  { f: F(1454), cInf: 8, focus: () => { const k = M("jalmandir", "king1", [96, 1.6, 1.2]); return [k[0], k[1] + 1.75, k[2]] as V3; } },
];

export const KICKS: Kick[] = [
];

// ---- the nirvana beam: a soft vertical shaft of warm light (additive, gain ~1: only its core blooms) ----
const drawBeam = (p: Pen) => {
  const g = p.g, W = 128, H = 512;
  const gx = g.createLinearGradient(0, 0, W, 0);
  gx.addColorStop(0, "rgba(255,226,170,0)"); gx.addColorStop(0.3, "rgba(255,230,180,0.3)"); gx.addColorStop(0.5, "rgba(255,252,242,1)");
  gx.addColorStop(0.7, "rgba(255,230,180,0.3)"); gx.addColorStop(1, "rgba(255,226,170,0)");
  g.fillStyle = gx; g.fillRect(0, 0, W, H);
  g.globalCompositeOperation = "destination-in";
  const gy = g.createLinearGradient(0, 0, 0, H);
  // soft top (into the sky); only a short fade at the base (the card is 40-120 m tall: a proportional base fade
  // would swallow the whole visible part of the shaft in the close shot)
  gy.addColorStop(0, "rgba(0,0,0,0)"); gy.addColorStop(0.28, "rgba(0,0,0,0.8)"); gy.addColorStop(0.97, "rgba(0,0,0,1)"); gy.addColorStop(1, "rgba(0,0,0,0.25)");
  g.fillStyle = gy; g.fillRect(0, 0, W, H);
  g.globalCompositeOperation = "source-over";
};
/** the beam grows up from base to `height` over `rise` s from t0 (ease-in: it visibly climbs out of the close shot,
 *  then shoots up into the sky); a soft orb of light (his glow) rises up the shaft; k scales the brightness */
const nirvanaBeam = (out: Stage, base: V3, height: number, width: number, t: number, t0: number, rise: number, k: number, gain: number, orb: number) => {
  const u = (t - t0) / rise;
  if (u <= 0 || k <= 0.01) return;
  const H = Math.max(0.3, height * Math.min(1, u) ** 2);
  // the orb climbs slowly (still rising out of the top of the close shot at the cut, then on up the wide's shaft)
  const o = smooth((t - t0) / 3.0), ok = k * (1 - smooth((t - t0 - 2.2) / 0.9));
  if (ok > 0.02) FX.aura(out, [base[0], base[1] + orb * 1.1 + o * orb * 14, base[2] + 0.02], orb * (1 - 0.35 * o), t, { halo: true, rays: 0, gain: 1.5 * ok, col: "#fff2d0" });
  out.fx.push({ key: "jbeam", cw: 128, ch: 512, draw: drawBeam, x: base[0], y: base[1] + H / 2, z: base[2], w: width, h: H, mode: "add", gain: gain * k, yawOnly: true });
  for (let i = 0; i < 9; i++) { // motes drifting up the shaft
    const ph = ((t - t0) * 0.32 + hh(i, 3)) % 1, y = base[1] + ph * Math.min(H, height * 0.4);
    FX.sparkle(out, [base[0] + (hh(i, 4) - 0.5) * width * 0.7, y, base[2] + 0.05], width * 0.16, t, { seed: i, col: "#fff6d8", gain: 1.8 * k, hz: 0.8 });
  }
};

// ---- the kings' diya flames: opaque cartoon flames (ink outline) that read on any background, + a warm glow ----
const flamePath = (g: CanvasRenderingContext2D, w: number, h: number, lean: number) => {
  g.beginPath(); g.moveTo(lean, -h);
  g.quadraticCurveTo(w * 1.05, -h * 0.45, w, -w);
  g.arc(0, -w, w, 0, Math.PI, false);
  g.quadraticCurveTo(-w * 1.05, -h * 0.45, lean, -h);
  g.closePath();
};
export const drawToonFlame = (k: number) => (p: Pen) => {
  const g = p.g, s = 1 + 0.07 * Math.sin(k * 6.283), lean = 7 * Math.sin(k * 6.283 * 2);
  g.save(); g.translate(48, 138); g.scale(1, s); g.lineJoin = "round";
  flamePath(g, 30, 122, lean); g.fillStyle = "#ff7a22"; g.fill(); g.lineWidth = 7; g.strokeStyle = "#4a1a1c"; g.stroke();
  flamePath(g, 20, 88, lean * 0.7); g.fillStyle = "#ffc23a"; g.fill();
  flamePath(g, 10, 50, lean * 0.4); g.fillStyle = "#fff4cc"; g.fill();
  g.restore();
};
/** a king's held flame at world point p (pops in over ~4 f from t0) */
const kingFlame = (out: Stage, p: V3, t: number, t0: number, i: number, halo: number) => {
  const pop = Math.min(1, 0.3 + 0.7 * (t - t0) / 0.13), k = q(((t * 2.3 + hh(i, 4)) % 1), 8);
  out.fx.push({ key: `tflame|${k}`, cw: 96, ch: 144, draw: drawToonFlame(k), x: p[0], y: p[1] + 0.085 * pop, z: p[2] + 0.02, w: 0.12 * pop, h: 0.18 * pop });
  if (halo > 0.02) FX.aura(out, [p[0], p[1] + 0.08, p[2] - 0.01], 0.3, t, { halo: true, rays: 0, gain: 1.0 * halo, col: "#ffa040" });
  out.glows.push({ p: [p[0], p[1] + 0.1, p[2] + 0.05], col: [1.0, 0.56, 0.22], r: 2.4 });
};

const MS = 1.2;  // Mahavira's scale (the seated figure ~1.3 m with the halo; face ~16 % of the MS frame)
const shotJal = (id: number, t: number, f: number, cam: CamInfo, out: Stage) => {
  const w = W();
  const mp = M("jalmandir", "mahavira", [0, 1.6, 11.2]);
  const had = wt("had", wi("nirvana")), nirv = w.nirvana - LEAD;
  if (id === 19 || f < F(1454)) {
    // Mahavira, serene in meditation; his glow rises with the beam on "nirvana", then the light leaves the world
    act(out, cam, t, { o: GOD.mahavira, okey: "mahavira", i: 140, p: mp, s: MS, fo: { pose: "meditate", mode: "sit", expr: "serene" }, noBlob: true });
    const fade = 1 - smooth((t - had) / (w.left + 0.55 - had));
    // his soft halo glow; on "nirvana" it bursts into 16 rays (0.3 s) as the beam rises (the burst IS the beat), then
    // the rays fade out by the cut so the beam climbing out of the frame carries the rest of the shot
    const hp: V3 = [mp[0], mp[1] + 0.95 * MS, mp[2] - 0.2], burst = ramp(t, nirv, nirv + 0.3), settle = ramp(t, nirv + 0.35, nirv + 0.75);
    FX.aura(out, hp, 2.1, t, { t0: w.jains, col: "#fff2c0", gain: (0.55 + 0.3 * burst - 0.3 * settle) * fade, halo: true, rays: 0 });
    const rg = (0.5 + 0.6 * burst) * (1 - settle) * fade;
    if (t >= nirv && rg > 0.01) FX.aura(out, hp, 1.8 * (0.7 + 0.3 * burst), t, { t0: nirv, rise: 0.3, col: "#fff2c0", gain: rg, halo: false, rays: 16, seed: 2 });
    // the beam: narrow behind him in the MS, a slim shaft into the sky over the temple in the wide (shot 20)
    const wide = id === 20;
    nirvanaBeam(out, [mp[0], mp[1] + 0.25, mp[2] - 0.45], wide ? 120 : 40, wide ? 1.5 : 0.58, t, nirv, 1.4, fade, wide ? 1.15 : 2.2, wide ? 1.6 : 0.62);
  }
  if (id === 20 && f >= F(1454)) {
    // the eighteen kings light their diyas one after another from the shore end toward the temple; each face warms
    // as his flame catches (expression swap covered by a blink)
    for (let i = 0; i < 18; i++) {
      const p = M("jalmandir", "king" + (i + 1), [96 - 2.7 * i, 1.6, 1.2]);
      const tl = JAL.kingLitAt(i), lit = t >= tl;
      // unlit: the diya held at the chest. Lit: the two nearest kings keep it at the chest (the flame sits under the
      // face and lights it from below; raised, it would sit on the crown of the king behind); the rest raise it high
      // on the screen-left side, the side the file leaves exposed, so the flames read all the way down the file
      const fo: FrontOpts = lit ? (i < 2 ? { pose: "hold", hold: "diya", expr: "serene" } : { pose: "raise", hold: "diya", side: -1, expr: "serene" }) : { pose: "hold", hold: "diya", expr: "sad" };
      const pl = act(out, cam, t, { o: king(i, "ancient"), okey: `ka${i}`, i: 150 + i, p, fo, swaps: [tl + LEAD] });
      if (!lit) continue;
      // his diya catches: a flame ~2x a held one (it carries the ripple at phone size) whose glow warms his face, and
      // a quick glint as it catches
      const hp = handPos(king(i, "ancient"), { ...fo, mode: "stand", light: light2D(cam, false), seed: ((150 + i) % 7) + 1 });
      const fp = hp.flame ?? hp.flames?.[0];
      if (!fp) continue;
      const wp = cardPoint(cam, pl, fp[0], fp[1]);
      kingFlame(out, wp, t, tl, 150 + i, i < 3 ? 1 : 0); // small halos only on the three nearest kings (more merge into a haze)
      if (i < 7) FX.sparkle(out, [wp[0], wp[1] + 0.05, wp[2] + 0.03], 0.3, t, { t0: tl, dur: 0.3, gain: 2.4, col: "#ffe2a0" });
    }
  }
};

export const stage = (shot: ShotDef, t: number, f: number, cam: CamInfo, out: Stage) => {
  shotJal(shot.id, t, f, cam, out);
};
