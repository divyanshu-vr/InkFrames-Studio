// SCENE-A's staging kit (owner SCENE-A; used by scenes/hook.ts, camp.ts, callback.ts). Pure functions of story time.
//   hyderRig(out, cam, t, a, o)   HYDER on his caparisoned elephant (CAST elephantCue at POINTS.elephant, facing east):
//                                 the body card, the mahout on the neck, Hyder ACTED (scenes/kit act(): idle, blinks,
//                                 the face blend, lip sync) sitting cross-legged in the howdah between the body and the
//                                 howdah's near wall, exactly where elephantCue seats a rider
//   marchFile(out, cam, t, o)     a file of rocket men marching in profile with TEN-FOOT staffs held upright
//                                 (CAST staffCard + rocketStaff, CAST's file look: "a thousand flagpoles")
//   camInfo(c)                    a CamInfo (cards turn to it) for a camera evaluated by the scene itself (launch points)
import * as THREE from "three";
import type { Cam, Shot } from "../camkit";
import { act, cardPoint, PT } from "./kit";
import type { Put } from "./kit";
import { addAct } from "./anim";
import type { Act } from "./anim";
import { elephantCue, ELE } from "../animals";
import { R, crowd } from "../rcast";
import type { Char } from "../rcast";
import { staffCard } from "../props";
import type { Stage, CamInfo, Place } from "../cast";
import { lidAt } from "../cast";
import type { V3 } from "../sets/types";
import { hh } from "../timing";

/** a CamInfo for a camera the scene evaluates itself (THREE's lookAt basis: right = forward x up) */
export const camInfo = (c: Shot | Cam): CamInfo => {
  const pos = new THREE.Vector3(...c.pos), f = new THREE.Vector3(...c.look).sub(pos).normalize();
  const right = new THREE.Vector3().crossVectors(f, new THREE.Vector3(0, 1, 0)).normalize();
  return { pos, right };
};

// ---------------- Hyder on his elephant ----------------
/** Hyder's elephant: POINTS.elephant, heading EAST (-x) */
export const ELE_P: V3 = PT("plain", "elephant", [10.5, 0, 47]);
export const ELE_YAW = -Math.PI / 2;
export type HyderOpts = {
  /** the mahout's look (-1..1) and nod over time (he idles: glances, a nod to the rocket men) */
  mahoutLook?: (t: number) => number;
  /** Hyder's card resolution multiplier (telephoto close-ups) */
  res?: number;
  /** a different rider (the hook's far shots could pass undefined to skip Hyder) */
  rider?: Char | null;
  /** extra Put fields for Hyder (pad for a raised hand) */
  pad?: number;
};
/** the elephant (idle: ear flaps, trunk and tail), the mahout on its neck, and HYDER acted with `a` (his track) in the
 *  howdah. Returns Hyder's Place (for cardEyeWorld / handWorld) and the elephant body. */
/** seated in the howdah through EVERY body: a pose change makes track() blend from the previous key's body (Act.from,
 *  and that body's own from while an older blend still runs), and those bodies never carry the seat, so a blend from
 *  an unseated "from" stood him up for 2-3 frames at every pose change (QA 2026-11-08: f504, f528, f2211). The seat
 *  goes on each body of the chain; a mode the keys set themselves wins. */
const seated = (x: Act): Act => addAct({ mode: "cross" }, x.from ? { ...x, from: seated(x.from) } : x);
export const hyderRig = (out: Stage, cam: CamInfo, t: number, a: Act, o: HyderOpts = {}): { hyder: Place | null; body: Place } => {
  const ml = o.mahoutLook ? o.mahoutLook(t) : 0.35 * Math.sin(t * 0.9 + 1.3) + 0.2 * Math.sin(t * 2.3);
  const mahoutFo = { pose: "hold" as const, hold: "ankus", expr: "neutral" as const, look: Math.round(ml * 10) / 10, blink: lidAt(t, R.mahout.i), nod: Math.round(0.06 * Math.sin(t * 1.7) * 20) / 20 };
  const res = elephantCue(out, cam, { p: ELE_P, yaw: ELE_YAW, t, gait: "idle", expr: "calm", mahout: R.mahout, mahoutFo, parasol: true });
  const who = o.rider === undefined ? R.hyder : o.rider;
  if (!who) return { hyder: null, body: res.body };
  // where elephantCue seats a rider: the howdah floor (ELE.seat, the idle bob -9) pushed 0.2 m toward the lens
  const fl = cardPoint(cam, res.body, ELE.seat[0], ELE.seat[1] - 9, ELE.card[2], ELE.card[3]);
  const toCam = new THREE.Vector3(cam.pos.x - fl[0], 0, cam.pos.z - fl[2]).normalize().multiplyScalar(0.2);
  const p: V3 = [fl[0] + toCam.x, fl[1], fl[2] + toCam.z];
  const put: Put = { who, p, a: seated(a), noBlob: true, shadow: false, ...(o.res ? { res: o.res } : {}), ...(o.pad ? { pad: o.pad } : {}) };
  return { hyder: act(out, cam, t, put), body: res.body };
};
/** Hyder's eye point in the howdah (for lookAt targets, focus and framing), measured on a render: ~3.6 m up */
export const HYDER_EYE: V3 = [ELE_P[0], ELE_P[1] + 3.6, ELE_P[2]];

// ---------------- a file of rocket men with ten-foot staffs ----------------
export type FileOpts = {
  /** the path the file walks (xz polyline, y from `ground`), the number of men, spacing (m), speed (m/s), start offset */
  path: [number, number][]; n: number; gap?: number; v?: number; s0?: number;
  /** ground height under the path (m) */
  ground?: number | ((x: number, z: number) => number);
  /** crowd seed base and the per-man card scale jitter */
  seed?: number;
  /** "extra" idle (cheap, default) or "hero" */
  idle?: "extra" | "hero";
  /** pennant flutter rate */
  flutter?: number;
};
const polyAt = (P: [number, number][], s: number) => {
  let acc = 0;
  for (let i = 0; i < P.length - 1; i++) {
    const [ax, az] = P[i], [bx, bz] = P[i + 1], L = Math.hypot(bx - ax, bz - az);
    if (s <= acc + L || i === P.length - 2) { const u = Math.max(0, Math.min(1, (s - acc) / (L || 1))); return { x: ax + (bx - ax) * u, z: az + (bz - az) * u, tx: (bx - ax) / (L || 1), tz: (bz - az) / (L || 1) }; }
    acc += L;
  }
  return { x: P[0][0], z: P[0][1], tx: 1, tz: 0 };
};
const polyLen = (P: [number, number][]) => { let L = 0; for (let i = 0; i < P.length - 1; i++) L += Math.hypot(P[i + 1][0] - P[i][0], P[i + 1][1] - P[i][1]); return L; };
/** a file of rocket men marching along `path` in PROFILE, the ten-foot staff held upright (pennant up, iron head
 *  down by the feet: CAST's file), pennants streaming back; each man his own step phase. Returns the placed cards. */
export const marchFile = (out: Stage, cam: CamInfo, t: number, o: FileOpts): Place[] => {
  const L = polyLen(o.path), gap = o.gap ?? 1.35, v = o.v ?? 1.25, s0 = o.s0 ?? 0, seed = o.seed ?? 60, res: Place[] = [];
  for (let k = 0; k < o.n; k++) {
    const s = s0 + t * v - k * gap;
    if (s < 0 || s > L) continue;
    const q = polyAt(o.path, s), y = typeof o.ground === "function" ? o.ground(q.x, q.z) : o.ground ?? 0;
    const mirror = q.tx * cam.right.x + q.tz * cam.right.z < 0;
    const who = crowd(seed + k, "rocket"), ph = (t * v / 1.55 + hh(k, seed)) % 1;
    const a: Act = { sideView: true, sideMode: "walk", sideArm: "hold", hold: "rocketStaff", phase: ph, k: (t * (o.flutter ?? 1.3) + hh(k, seed + 1)) % 1, expr: "neutral" };
    res.push(staffCard(act(out, cam, t, { who, p: [q.x, y, q.z], a, mirror, idle: o.idle ?? "extra" })));
  }
  return res;
};
