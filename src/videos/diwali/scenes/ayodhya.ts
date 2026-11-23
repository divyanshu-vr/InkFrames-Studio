// Scene module "ayodhya" (shots 2, 3, 4): camera keys, lens (DOF), impact kicks and staging for these shots only.
// Owner edits stay in this file. Frames are first-take frames wrapped in F() (re-voice warp); voice-tied times come
// from the words (kit.W() + the few extra words below, resolved with wt/wi). Views come from the set's VIEWS.
//   shot 2: the vimana arrives (riders wave on "Ram"), townsfolk cheer on the near platform (folk1-12)
//   shot 3: three lamp-lighters at 7-12 m (lit1-3); lit1 lowers her diya and its flame drops as a spark onto the
//           first lamp at her feet, and the patches ignite outward from there on "lit lamps"; the vimana hovers over
//           the river above them; lit2 raises his lamp to it on "guide"
//   shot 4: a family on the platform (crane1-4), crane up and back to the aerial while the waves of ignition race
//           along both banks on "two and a half million"; fireworks burst over the far skyline on "world record"
/* eslint-disable @typescript-eslint/no-unused-vars */
import { vp, vpv, rolled, between, F, Key, Dof, Kick, pushK, dolly, Shot } from "../camkit";
import { act, special, flameAt, cardPoint, W, M, after, ramp, dyn, N, NKEYS, WORDS_AT, Pose } from "./kit";
import { blob, Stage, CamInfo, Place, LEAD, q, viewOf, light2D } from "../cast";
import { Pen, Outfit, Expr, handPos, FrontOpts } from "../toon";
import { NARRATOR, folk, kid, dhaki, priest, courtier, king } from "../people";
import { GOD, ELEPHANT, EFFIGY, FOOT, CLOAK } from "../gods";
import * as FX from "../fxin";
import { FPS, clamp01, smooth, hh, wt, wi } from "../timing";
import type { ShotDef } from "../story";
import type { V3, View } from "../sets/types";
import { SET_VIEWS } from "../sets/index";
import * as AYO from "../sets/ayodhya";

// ---------------- extra word times (s) for these shots ----------------
let _A: Record<string, number> | null = null;
const A = () => {
  if (_A) return _A;
  const ay = wi("Ayodhya"), lit = wi("lit", ay), today = wi("Today", ay);
  _A = { guide: wt("guide", lit), him: wt("him", lit), over: wt("over", today), half: wt("half", today), million: wt("million", today), world: wt("world", today) };
  return _A;
};
const fr = (s: number) => Math.round(s * FPS);

/** a set view held with a creeping push (rate/f from f0) plus an emphasis punch starting at frame fp */
const creepPunch = (name: string, f0: number, rate: number, fp: number, punch: number, n = 30) => (f: number): Shot => {
  const v: View = SET_VIEWS.ayodhya[name];
  return dolly(v.pos, v.look, pushK(f, f0, rate) * pushK(f, fp, 0, punch, n), { fov: v.fov ?? 40, roll: v.roll ?? 0 });
};

export const CAMS: Record<number, Key[]> = {
  // AYODHYA: vimana glides in ("Ram" 157), closer on "14 years" (185)
  2: [
    { f: F(125), s: vp("ayodhya", "vimana_arrive", F(125), 0.0018) },
    { f: F(170), dur: 30, s: vp("ayodhya", "vimana_ms", F(170), 0.0022) },
  ],
  // "so the city lit lamps to guide him": over the patches toward the river, creeping in, punch on "lit"
  3: [{ f: F(215), s: creepPunch("ghat_lighting", F(215), 0.0015, fr(W().lit) - 2, 0.0035, 24) }],
  // "Today it lights over two and a half million": a family on the platform, then a crane up and back to the aerial
  // while the waves race along both banks; hold on the aerial for the "world record" fireworks
  4: [
    { f: F(266), s: vp("ayodhya", "crane_start", F(266), 0.002) },
    { f: F(281), dur: 54, s: vp("ayodhya", "crane_end", F(281), 0.0013) },
  ],
};

export const DOF: Dof[] = [
  { f: F(125), cInf: 0 },
  { f: F(170), dur: 30, cInf: 8 },
  { f: F(215), cInf: 9, focus: () => [-9.7, 1.35, 10.6] },        // the lamp-lighters' faces
  { f: F(266), cInf: 6, focus: () => [-2.6, 1.3, 9.2] },          // the family at the crane start
  { f: F(281), dur: 24, cInf: 0, focus: () => [-2.6, 1.3, 9.2] },  // the aerial is sharp (focus stays: no jump)
];

export const KICKS: Kick[] = [
  [A().world - LEAD, 0.4],   // the first big burst on "world record"
];

// ---------------- shot 3: the lamp-lighters ----------------
/** lit1 lowers her diya 3 f before "lit" and its flame jumps down to the first lamp at her feet in 3 frames, landing
 *  as the set's "lit lamps" wave starts there (sets/ayodhya.ts igniteAt: the wave grows out of LIT_O = her mark) */
const LIGHT_T = () => W().lit - LEAD - 1 / FPS;
const SPARK_F = 3;
const lighters = (t: number, cam: CamInfo, out: Stage) => {
  const w = W(), a = A();
  const o1 = folk(5, "up"), m1 = M("ayodhya", "lit1", [-10.7, 0, 10.8]), tl = LIGHT_T();
  const fo1: FrontOpts = { pose: t >= tl ? "offer" : "hold", hold: "diya", expr: after(t, w.lamps) ? "grin" : "smile" };
  const p1 = act(out, cam, t, { o: o1, okey: "lit1", i: 80, p: m1, fo: fo1, flames: true, swaps: [w.lamps] });
  // frames of the spark, counted from the first frame of the "offer" pose: 0..SPARK_F-1 it drops from the diya flame
  // to the first lamp in front of her feet (lands on the last one), then 2 frames of a flash on that lamp
  const f0 = Math.ceil(tl * FPS - 1e-6), n = Math.round(t * FPS) - f0;
  if (n >= 0 && n < SPARK_F + 2) {
    const hp = handPos(o1, { mode: "stand", ...fo1, light: light2D(cam, false), seed: (80 % 7) + 1 });
    const fl = hp.flame ?? hp.flames?.[0];
    if (fl) {
      const s0 = cardPoint(cam, p1, fl[0], fl[1]), s1: V3 = [m1[0] - 0.1, 0.07, m1[2] + 0.62];
      const at = (e: number): V3 => [s0[0] + (s1[0] - s0[0]) * e, s0[1] + (s1[1] - s0[1]) * e, s0[2] + (s1[2] - s0[2]) * e];
      if (n < SPARK_F) {
        // a falling spark (accelerates) with two fading glints behind it, lighting the floor as it drops
        for (let k = 0; k < 3; k++) {
          const sk = n / (SPARK_F - 1) - k * 0.18;
          if (sk < 0) continue;
          const sp = at(sk ** 1.6);
          FX.sparkle(out, sp, 0.26 * (1 - 0.3 * k), t, { seed: 3 + k, col: "#ffe08a", gain: 3.4 * (1 - 0.3 * k), t0: (f0 - 1) / FPS, dur: (SPARK_F + 1) / FPS });
          if (k === 0) out.glows.push({ p: sp, col: [1.5, 0.9, 0.35], r: 1.3 });
        }
      } else {
        // the flash on the first lamp: the "lit lamps" wave grows out of here
        FX.sparkle(out, s1, 0.5, t, { seed: 7, col: "#ffe9a0", gain: 3.6, t0: (f0 + SPARK_F - 1) / FPS, dur: 3 / FPS });
        out.glows.push({ p: s1, col: [1.6, 0.95, 0.4], r: 1.6 });
      }
    }
  }
  // lit2 holds his lamp, then raises it to the vimana on "guide"
  act(out, cam, t, { o: folk(2, "up"), okey: "lit2", i: 81, p: M("ayodhya", "lit2", [-8.7, 0, 10.8]),
    fo: { pose: after(t, a.guide) ? "raise" : "hold", hold: "diya", side: 1, expr: after(t, a.guide) ? "devotion" : after(t, w.lit) ? "smile" : "smile_closed" }, flames: true, swaps: [w.lit, a.guide] });
  // lit3 circles the aarti thali (bell in the other hand)
  act(out, cam, t, { o: folk(7, "up"), okey: "lit3", i: 82, p: M("ayodhya", "lit3", [-7.6, 0, 7.5]),
    fo: { pose: "aarti", hold: "thali", hold2: "bell", side: -1, k: q((t * 0.8) % 1, 16), expr: "devotion" }, flames: true });
};

// ---------------- shot 4: the family at the crane start + the fireworks ----------------
const family = (t: number, cam: CamInfo, out: Stage) => {
  act(out, cam, t, { o: folk(0, "up"), okey: "cr1", i: 84, p: M("ayodhya", "crane1", [-1.4, 0, 10.8]), fo: { pose: "hold", hold: "diya", expr: "smile" }, flames: true });
  act(out, cam, t, { o: folk(9, "up"), okey: "cr2", i: 85, p: M("ayodhya", "crane2", [-3.3, 0, 8.9]), fo: { pose: "aarti", hold: "thali", side: 1, k: q((t * 0.8) % 1, 16), expr: "devotion" }, flames: true });
  const ko = kid(1), kfo: FrontOpts = { pose: "wave", hold: "sparkler", side: -1, k: q((t * 1.2) % 1, 12), expr: "laugh" };
  const kp = act(out, cam, t, { o: ko, okey: "cr3", i: 86, p: M("ayodhya", "crane3", [-4.6, 0, 7.5]), s: 0.92, fo: kfo });
  const tip = handPos(ko, { ...kfo, light: light2D(cam, false), seed: (86 % 7) + 1 }).tip;
  if (tip) FX.sparkler(out, cardPoint(cam, kp, tip[0], tip[1]), t, { seed: 7, size: 0.4 });
  act(out, cam, t, { o: folk(6, "up"), okey: "cr4", i: 87, p: M("ayodhya", "crane4", [-6.6, 0, 6.4]), fo: { pose: "namaste", expr: "serene" } });
};
/** "a world record": scripted bursts over the far skyline in the crane_end frame (first one on "world"), plus a
 *  denser background show until the cut */
const record = (t: number, out: Stage) => {
  const a = A(), R = 0.55 + LEAD;      // launch -> burst (fxin FW_RISE) and the 2 f lead
  // (no "ring" bursts: a flat hoop mirrored in the river reads as an object floating in the water)
  const shots: [V3, number, number, FX.BurstType, string, string][] = [
    [[-158, 64, -58], 70, a.world, "peony", "#ffd24a", "#ffffff"],
    [[-198, 53, -40], 58, a.world + 0.2, "chrys", "#ff5a7a", "#ffd24a"],
    [[-138, 66, -80], 58, a.world + 0.4, "chrys", "#5ad8ff", "#ffffff"],
    [[-215, 88, -65], 64, a.world + 0.62, "willow", "#ffcf6a", "#ff9a2a"],
    [[-151, 45, -80], 52, a.world + 0.85, "crackle", "#c58cff", "#ffffff"],
    [[-129, 74, -53], 52, a.world + 1.1, "peony", "#9dff6a", "#ffd24a"],
  ];
  shots.forEach(([p, size, tb, type, col, col2], i) => FX.firework(out, p, size, t, tb - R, { type, col, col2, variant: i, gain: 5 }));
  FX.fireworks(out, [-172, 62, -64], [40, 14, 26], t, { seed: 11, t0: a.world - 0.4, t1: a.world + 2.2, rate: 2.6, size: [34, 48], types: ["peony", "chrys", "crackle", "willow", "peony"] });
};

const shotAyodhya = (id: number, t: number, cam: CamInfo, out: Stage) => {
  const w = W();
  const vAt = dyn(AYO).vimanaAt as ((t: number) => { p: V3; yaw: number }) | undefined;
  if (vAt) {
    const v = vAt(t), cy = Math.cos(v.yaw), sy = Math.sin(v.yaw);
    const riders: [Outfit, string, number, Pose, Expr][] = [
      [GOD.sita, "sita", -0.85, "namaste", "serene"], [GOD.rama, "rama", 0, after(t, w.ram) ? "wave" : "stand", "smile"],
      [GOD.lakshmana, "lak", 0.85, "stand", "proud"], [GOD.hanuman, "han", 1.65, after(t, w.ram) ? "cheer" : "stand", after(t, w.ram) ? "laugh" : "grin"],
    ];
    riders.forEach(([o, okey, dx, pose, expr], i) => {
      const p: V3 = [v.p[0] + cy * dx, v.p[1], v.p[2] - sy * dx];
      act(out, cam, t, { o, okey, i: 30 + i, p, s: 0.95, fo: { pose, expr, k: q((t * 1.4) % 1, 12), hold: okey === "rama" || okey === "lak" ? "bow" : okey === "han" ? "mace" : null }, noBlob: true });
    });
  }
  if (id === 2) {
    // townsfolk on the ghats cheer for Ram
    for (let i = 0; i < 12; i++) {
      const p = M("ayodhya", "folk" + (i + 1), [-6 + i * 1.1, 0, 4 + (i % 3) * 0.8]);
      const cheer = after(t, w.ram + (i % 4) * 0.08);
      const pose: Pose = cheer ? (i % 2 ? "cheer" : "wave") : "hold";
      act(out, cam, t, { o: folk(i, "up"), okey: `fup${i}`, i: 40 + i, p, fo: { pose, expr: cheer ? "laugh" : "smile_closed", k: q((t * 1.7 + i * 0.3) % 1, 12), hold: pose === "hold" ? "diya" : null }, flames: pose === "hold" });
    }
  }
  if (id === 3) lighters(t, cam, out);
  if (id === 4) { family(t, cam, out); record(t, out); }
};

export const stage = (shot: ShotDef, t: number, f: number, cam: CamInfo, out: Stage) => {
  shotAyodhya(shot.id, t, cam, out);
};
