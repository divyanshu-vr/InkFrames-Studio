// Scene module "kolkata" (shot 17): camera keys, lens (DOF), impact kicks and staging for this shot only.
// Owner edits stay in this file. Frames are first-take frames wrapped in F() (re-voice warp); voice-tied times come
// from the words (kit.W()). Views come from the set's VIEWS.
//
// Beats: "Ask in Bengal" = the lane, dhakis drumming in front, Kali towering at the end (open-eyed, calm and proud);
// "this moonless night" = crane up to the moonless sky over the pandal, fireworks bursting; "belongs to Kali" = cut
// to her medium shot, a punch and a kick as she turns fierce on "Kali" (an instant swap, no blink).
/* eslint-disable @typescript-eslint/no-unused-vars */
import { vp, dolly, F, Key, Dof, Kick, Shot } from "../camkit";
import { act, W, M, after } from "./kit";
import { Stage, CamInfo, q } from "../cast";
import { dhaki } from "../people";
import { GOD } from "../gods";
import * as FX from "../fxin";
import { FPS, wt, wi, hh } from "../timing";
import type { ShotDef } from "../story";
import type { V3, View } from "../sets/types";
import { VIEWS as KV } from "../sets/kolkata";

/** push-in factor since f0 at `rate`/f, plus punches [start frame, rate, frames] (8 f soft edges) on top of it */
const pk = (f: number, f0: number, rate: number, punches: [number, number, number][] = []) => {
  let s = rate * Math.max(0, f - f0);
  for (const [a, r, n] of punches) for (let i = 0; i < Math.min(f - a, n); i++) s += (r - rate) * Math.max(0, Math.min(1, (i + 0.5) / 8, (n - i - 0.5) / 8));
  return Math.exp(-s);
};
const pv = (v: View, f0: number, rate: number, punches: [number, number, number][] = [], roll = v.roll ?? 0) => (f: number): Shot =>
  dolly(v.pos, v.look, pk(f, f0, rate, punches), { fov: v.fov ?? 40, roll });

/** the crane / tilt from the lane up to the sky: 42 f (peak ~26 px/f at 720p with lane_sky's look at y 14) */
const SKY0 = F(1205), SKYD = 42;
/** Kali's fierce turn: no blinks from here to the cut (a swap blink with the open roar mouth read as a yawn) */
const KALI_STILL = F(1262);

export const CAMS: Record<number, Key[]> = {
  17: [
    // BENGAL: low up the lane (dhakis in front, Kali at the end)
    { f: F(1195), s: vp("kolkata", "lane_low", F(1195), 0.002) },
    // "and this moonless night": crane up and tilt to the sky over the pandal (fireworks)
    { f: SKY0, dur: SKYD, s: vp("kolkata", "lane_sky", SKY0, 0.0015) },
    // "belongs to Kali": cut to her medium shot (aimed at her face, so the punch keeps it put); a punch on "Kali" (1268)
    { f: F(1250), cut: true, s: pv(KV.kali_ms, F(1250), 0.0022, [[F(1263), 0.008, 16]], 0.03) },
  ],
};

export const DOF: Dof[] = [
  { f: F(1195), cInf: 0 },
  { f: F(1250), cInf: 13 },
];

export const KICKS: Kick[] = [
  [F(1267) / FPS, 0.45], // "Kali": her fierce turn on the dhak beat (same frame as the swap)
];

// ---------------- fireworks without the ignition flash ----------------
/** fxin's burst rise (s) and the ignition flash it draws in the first two 15 Hz drawing steps (4 frames) of a burst */
const FW_RISE = 0.55, FW_FLASH = 2 / 15;
/** one scripted burst with the white ignition disc skipped: the burst life runs FW_FLASH ahead, so it opens on its
 *  third drawing step (already a star of sparks, no "full moon" in the moonless sky). Drop the time shift once
 *  fxin.ts draws a small 4-point ignition star. */
export const burstNF = (out: Stage, p: V3, size: number, t: number, tLaunch: number, o: FX.FireworkOpts = {}) =>
  FX.firework(out, p, size, t - tLaunch >= FW_RISE ? t + FW_FLASH : t, tLaunch, o);
/** a deterministic show like fxin.fireworks (bursts at ~rate/s from t0 inside the box c +- ext), with flash-free bursts */
export const showNF = (out: Stage, c: V3, ext: V3, t: number, o: FX.ShowOpts = {}) => {
  const seed = o.seed ?? 1, t0 = o.t0 ?? 0, t1 = o.t1 ?? 1e9, rate = o.rate ?? 1.6, pal = o.palette ?? FX.FESTIVE;
  const types: FX.BurstType[] = o.types ?? ["peony", "chrys", "crackle", "willow", "ring", "peony"];
  const [s0, s1] = o.size ?? [24, 48];
  const i0 = Math.max(0, Math.floor((t - FW_RISE - 2.2 - t0) * rate) - 1), i1 = Math.floor((Math.min(t, t1) - t0) * rate) + 1;
  for (let i = i0; i <= i1; i++) {
    const tl = t0 + (i + 0.8 * hh(i, seed)) / rate;
    if (tl > t1 || tl > t) continue;
    const p: V3 = [c[0] + (2 * hh(i, seed + 1) - 1) * ext[0], c[1] + (2 * hh(i, seed + 2) - 1) * ext[1], c[2] + (2 * hh(i, seed + 3) - 1) * ext[2]];
    const ci = Math.floor(hh(i, seed + 4) * pal.length) % pal.length, type = types[Math.floor(hh(i, seed + 5) * types.length) % types.length];
    burstNF(out, p, s0 + (s1 - s0) * hh(i, seed + 6), t, tl, { type, col: pal[ci], col2: pal[(ci + 2) % pal.length], gain: o.gain, variant: i, light: true });
  }
};

/** composed bursts for the sky beat: [launch frame (first take), centre, diameter m, type, colours]; each bursts
 *  FW_RISE (16-17 f) after its launch: on "moonless" (1229), two more, one on "night" (1243), the last before the cut,
 *  all at 20-35 % of the frame height in lane_sky */
const SKY: [number, V3, number, FX.BurstType, string, string][] = [
  [1212, [-3.4, 23, -15], 10, "peony", "#ffd24a", "#ff5a7a"],
  [1218, [3.9, 29.5, -19], 12, "chrys", "#ff5a7a", "#ffffff"],
  [1223, [-1.2, 33.5, -24], 13, "willow", "#ffcf6a", "#ffd24a"],
  [1227, [4.4, 22.5, -17], 9, "crackle", "#5ad8ff", "#ffffff"],
  [1231, [-4.6, 28.5, -21], 11, "ring", "#c58cff", "#ffd24a"],
];

const shotKolkata = (t: number, cam: CamInfo, out: Stage) => {
  const w = W(), f = Math.round(t * FPS);
  const kp = M("kolkata", "kali", [0, 2, -16.7]);
  // open-eyed, calm and proud until her name, then fierce in one frame on the kick (instant swap, no blink)
  act(out, cam, t, {
    o: GOD.kali, okey: "kali", i: 130, p: kp, s: 3.2, noBlob: true, shadow: false,
    fo: { pose: "bless", expr: after(t, w.kali) ? "fierce" : "smile", headTilt: after(t, w.kali) ? 0 : -5, hold: "sword", hold2: "trident", ...(f >= KALI_STILL ? { blink: 0 } : {}) },
  });
  FX.aura(out, [kp[0], kp[1] + 3.6, kp[2] - 0.4], 8, t, { t0: w.moonless, col: "#ff6a5a", gain: 1.3, halo: true });
  for (let i = 0; i < 3; i++) {
    const p = M("kolkata", "dhak" + (i + 1), [-1.5 + i * 1.5, 0, -1]);
    act(out, cam, t, { o: dhaki(i), okey: `dhak${i}`, i: 131 + i, p, fo: { pose: "drum", k: q(((t * 2.4 + i * 0.33) % 1), 12), expr: after(t, w.kali) ? "laugh" : "grin", side: i === 2 ? -1 : 1 } });
  }
  // fireworks over the lane and the pandal crown, composed for lane_sky ("moonless night"): left, right, high centre,
  // then two more, bursting on the words; a thinner random show keeps their coloured light flashing on Kali after the cut
  for (const [fl, p, size, type, col, col2] of SKY) burstNF(out, p, size, t, F(fl) / FPS, { type, col, col2, light: true });
  showNF(out, [0, 28, -30], [16, 5, 6], t, { seed: 71, t0: wt("night", wi("moonless")), rate: 1.4, size: [12, 18] });
};

export const stage = (shot: ShotDef, t: number, f: number, cam: CamInfo, out: Stage) => {
  shotKolkata(t, cam, out);
};
