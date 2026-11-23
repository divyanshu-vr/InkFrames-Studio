// Timeline of the Mysore rockets short (owned by main): the shot list and crossfades (shots.ts), the camera keys /
// lens / kicks of the scene modules (scenes/*.ts) and the camera evaluation world.ts and the composer need. Everything
// is anchored to the canonical script's words (timing.ts), so a new words.json re-times the film.
// Camera grammar (the user's verdict 2026-11-08: Tughlaq's camera was "a bit too much"; match the storm-oil reference,
// study/ref_Mz72/NOTES.md): slow pushes and drifts (zoom ~0.18 %/f, median ~1.2 px/f at 720p), a quick arc or
// pull-back to move between subjects, then a near-hold while characters act; roll only from the sea swell or for
// drama. 4 hard cuts (shot boundaries without a dissolve), 6-8 f crossfades, ONE shape-match dissolve.
import type { V3 } from "./sets/types";
import { CAMS, DOF, KICKS } from "./scenes/index";
import type { Cam, Key, Dof } from "./camkit";
export type { Cam, Key, Dof };
import { runKeys, kickCam } from "./camkit";
import { FPS } from "./timing";
import { shotById } from "./shots";
import { countCuts, matchCam } from "./transit";
export { FPS, TOTAL, D0, clamp01, smooth, easeOut, glide, hh, fr, WORDS, CW, wf, wi, wt, at, atE, atw, atwE, atIn, gapBefore, lineStart, lineEnd } from "./timing";
export type { Word } from "./timing";
export { SHOTS, XFADE, XKIND, CUTS, BEATS, CUT_HYDER, CUT_CHART, CUT_SEA, CUT_CALLBACK, gapFrame, shotById, shotByLabel, shotIndex } from "./shots";
export type { ShotDef, Seq, XKind } from "./shots";
export { layersAt, shotAt, CUT_BUDGET } from "./transit";
export type { V3 };

// ---------------- camera (keys, DOF and kicks live in the scene modules: scenes/*.ts) ----------------
export const kickAt = (t: number) => {
  let a = 0;
  for (const [t0, g] of KICKS) {
    const n = Math.floor((t - t0) * FPS + 1e-6);
    if (n >= 0 && n < 7) a += g * (n % 2 ? -1 : 1) * (1 - n / 7) ** 1.5;
  }
  return a;
};
/** the shot's own keys (camkit runKeys: eases, arc / turn paths, lens fields) plus the impact kicks */
const rawCam = (id: number, f: number): Cam => {
  const keys = CAMS[id];
  if (!keys || !keys.length) return { pos: [0, 1.6, 9], look: [0, 1.3, 0], fov: 40, roll: 0 };
  return kickCam(runKeys(keys, f), kickAt(f / FPS));
};
/** the camera of shot `id` at frame f (any f: dissolves draw a shot a few frames outside its own range), with the
 *  moving match-dissolves solved (transit.ts matchCam) */
export const camAt = (id: number, f: number): Cam => matchCam(id, f, rawCam);
/** the lighting segment of a shot at frame f: from the last cut key (or the shot start) to the next cut key. The
 *  camera-relative sun is frozen per segment (a cut may relight; a glide never does). */
export const camSeg = (id: number, f: number) => {
  const s = shotById(id), keys = CAMS[id] ?? [];
  let seg = 0;
  for (let i = 1; i < keys.length; i++) if (keys[i].cut && f >= keys[i].f) seg = i;
  let b = s.b;
  for (let i = seg + 1; i < keys.length; i++) if (keys[i].cut) { b = keys[i].f; break; }
  return { seg, a: seg ? keys[seg].f : s.a, b, sun: keys[seg]?.sun };
};
/** frame at which the current key's move has finished (billboard views are picked per key, not per frame) */
export const keyEnd = (id: number, f: number) => {
  let e = 0;
  for (const k of CAMS[id] ?? []) if (f >= k.f) e = k.f + (k.cut ? 0 : k.dur ?? 24);
  return Math.max(f, e);
};
/** hard-cut frames of the film, incl. hidden camera jumps (console.error above the 4-cut budget) */
export const HARD_CUTS = countCuts(CAMS, camAt);

// ---------------- lens: depth of field + foreground framing ----------------
export const dofAt = (f: number) => {
  if (!DOF.length) return { cInf: 0, focus: undefined };
  let i = 0; while (i + 1 < DOF.length && f >= DOF[i + 1].f) i++;
  const d = DOF[i], p = DOF[Math.max(0, i - 1)];
  const k = d.dur ? Math.min(1, (f - d.f) / d.dur) : 1;
  return { cInf: p.cInf + (d.cInf - p.cInf) * k, focus: d.focus };
};
/** near-lens framing objects and wipes: scenes register them with transit.ts foreground() */
export { FOREGROUND } from "./transit";
export type { Fg } from "./transit";
