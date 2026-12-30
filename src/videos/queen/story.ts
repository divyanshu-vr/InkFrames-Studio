// Timeline of "The Queen Had a Moustache" (owned by main): the shot list and boundaries (shots.ts), the camera keys and lens of
// the scene modules (scenes/*.ts) and the camera evaluation world.ts and the composer need. Everything is anchored to
// the canonical script's words (timing.ts), so a new words.json re-times the film.
// Camera grammar (VISUAL_PLAN §5, ENFORCED: camkit CALM_LIMITS, transit.ts calmStudy, scripts/queen_camstudy.mjs):
// held master frames with a creeping push, slow pushes of up to 1.3x, one pull-back reveal (the hook); 2 hard cuts,
// 8 f crossfades, time dissolves with a locked camera, the two matches and the two irises. No roll, no shake, no motion blur.
import type { V3 } from "./sets/types";
import { CAMS, DOF } from "./scenes/index";
import type { Cam, Key, Dof } from "./camkit";
export type { Cam, Key, Dof };
import { runKeys } from "./camkit";
import { shotById, runOf } from "./shots";
import { auditCuts, matchCam } from "./transit";
export { FPS, TOTAL, D0, clamp01, smooth, easeOut, glide, hh, fr, WORDS, CW, wf, wi, wt, at, atE, atw, atwE, atIn, gapBefore, lineStart, lineEnd } from "./timing";
export type { Word } from "./timing";
export { SHOTS, XFADE, XKIND, JOIN, CUTS, MATCHES, REVEALS, BEATS, CUT_LANE, CUT_STRIP, IRIS, IRISES, COUGH_T, MATCH_PAIRS, gapFrame, shotById, shotByLabel, shotIndex, runOf, isJoin, inKind } from "./shots";
export type { ShotDef, Seq, XKind, InKind, MoveKind } from "./shots";
export { layersAt, shotAt, calmStudy, matchStudy } from "./transit";
export type { V3 };

// ---------------- camera (keys and DOF live in the scene modules: scenes/*.ts) ----------------
/** the shot's own keys (camkit runKeys: eases, "line" / "log" paths, lens fields); never any roll */
const rawCam = (id: number, f: number): Cam => {
  const keys = CAMS[id];
  if (!keys || !keys.length) return { pos: [0, 1.6, 9], look: [0, 1.3, 0], fov: 40, roll: 0 };
  return runKeys(keys, f);
};
/** the camera of shot `id` at frame f (any f: dissolves draw a shot a few frames outside its own range), with the
 *  time dissolves locked (transit.ts matchCam) */
export const camAt = (id: number, f: number): Cam => matchCam(id, f, rawCam);
/** the lighting run of a shot: the joined run it belongs to (shots.ts runOf). The camera-relative sun is frozen over
 *  the whole run, so a JOIN never relights; `sun` = an override on the run's first key. */
export const camSeg = (id: number, _f: number) => {
  const run = runOf(id), first = run[0], last = run[run.length - 1];
  return { seg: 0, key: first.id, a: first.a, b: last.b, ids: run.map((s) => s.id), sun: (CAMS[first.id] ?? [])[0]?.sun };
};
/** hard-cut frames of the film, incl. hidden camera jumps. THROWS above the budget of 4 (and above 2 matches). */
export const HARD_CUTS = auditCuts(CAMS, camAt);

// ---------------- lens: depth of field + foreground framing ----------------
export const dofAt = (f: number) => {
  if (!DOF.length) return { cInf: 0, focus: undefined };
  let i = 0; while (i + 1 < DOF.length && f >= DOF[i + 1].f) i++;
  const d = DOF[i], p = DOF[Math.max(0, i - 1)];
  const k = d.dur ? Math.min(1, (f - d.f) / d.dur) : 1;
  return { cInf: p.cInf + (d.cInf - p.cInf) * k, focus: d.focus };
};
/** near-lens framing objects: scenes register them with transit.ts foreground() */
export { FOREGROUND } from "./transit";
export type { Fg } from "./transit";
void shotById;
