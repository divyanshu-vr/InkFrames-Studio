// STAND-IN sets (foundation, main): until a set owner lands the real place, a rockets set name (plain, chart,
// kitchen, seringa, woolwich, stadium) is the BUILD of a Tughlaq set (village.ts, school.ts, fort.ts, hall.ts, kept in
// sets/ read-only for this) under the rockets VIEW / MARK / POINT names. Those names are the CONTRACT: the scenes use
// them, so the real set must provide every one of them (positions may move; the scenes read them by name).
// When the real set lands, its file replaces the wrapper (same export `SET`); the Tughlaq set files can then be deleted
// by main once no wrapper uses them.
import type { SetModule, SetName, View, V3 } from "./types";
import type { LightName } from "../lights";

/** a stand-in: `base`'s geometry under a rockets set name, with the rockets VIEWS / MARKS / POINTS */
export const standin = (base: SetModule, name: SetName, o: { LIGHT: LightName; VIEWS: Record<string, View>; MARKS: Record<string, V3>; POINTS?: Record<string, V3> }): SetModule => {
  const first = Object.values(o.VIEWS)[0];
  return { name, build: base.build, KENNEY: base.KENNEY, LIGHT: o.LIGHT, VIEWS: { default: first, ...o.VIEWS }, MARKS: o.MARKS, POINTS: o.POINTS ?? {} };
};

/** the same framing pushed toward its look point (k = the remaining fraction of the distance: 0.6 = 40 % closer) */
export const toward = (v: View, k: number, over: Partial<View> = {}): View => ({
  ...v, pos: [v.look[0] + (v.pos[0] - v.look[0]) * k, v.look[1] + (v.pos[1] - v.look[1]) * k, v.look[2] + (v.pos[2] - v.look[2]) * k], ...over,
});
/** a medium close-up of a character whose feet are at m, seen from the ground direction `from` (x, z toward the
 *  lens) at distance d: the lens at eye height, the look point lowered so the eyes sit at `eyesAt` of the frame height
 *  from the top (0.38: VISUAL_PLAN puts eyes at 35-42 %, captions at 70.5 %) */
export const faceView = (m: V3, from: [number, number], d = 2.4, fov = 38, eyeY = 1.44, eyesAt = 0.38): View => {
  const L = Math.hypot(from[0], from[1]) || 1, ux = from[0] / L, uz = from[1] / L;
  const eye: V3 = [m[0], m[1] + eyeY, m[2]];
  const drop = 2 * (0.5 - eyesAt) * d * Math.tan((fov * Math.PI) / 360);
  return { pos: [eye[0] + ux * d, eye[1], eye[2] + uz * d], look: [eye[0], eye[1] - drop, eye[2]], fov };
};
/** a point between two others */
export const mid = (a: V3, b: V3, k = 0.5): V3 => [a[0] + (b[0] - a[0]) * k, a[1] + (b[1] - a[1]) * k, a[2] + (b[2] - a[2]) * k];
