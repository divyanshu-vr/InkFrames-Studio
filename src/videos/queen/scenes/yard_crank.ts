// THE CRANK (STAGING-YARD-2, round 3): when the hero camera's crank turns. sets/yard.ts update() turns the pivot
// "yd_crank" by crankAngle(f) (about the rig's own x axis) and the cranker's hand rides knobAt(hub, f). Pure functions
// of the GLOBAL frame; imports only shots + timing (sets/yard.ts imports this file: no cycle).
//   shot 2   from "shooting" to Phalke's "stop" (raise) on "feature": 2 turns a second
//   shot 3   one show-off turn on "camera" ("He's got a camera")
//   shot 13  from "camera" ("The camera rolls") to the end of the take (into MATCH 2): 2 turns a second
import { BEATS } from "../shots";
import { FPS } from "../timing";
import type { V3 } from "../sets/types";

const F = (s: number) => Math.round(s * FPS);
/** [first frame, last frame, turns a second] */
const RUNS: readonly (readonly [number, number, number])[] = [
  [F(BEATS["2.shooting"]) - 2, F(BEATS["2.feature"]) + 4, 2],
  [F(BEATS["3.camera"]) - 2, F(BEATS["3.camera"]) + 18, 2],
  [F(BEATS["13.camera"]) - 4, F(BEATS["13.camera"]) + 400, 2],
];
/** frames to come up to speed and to stop */
const RAMP = 5;
/** the integral of a trapezoid speed (0 .. 1 over RAMP, 1, 1 .. 0 over RAMP) from a to x, in frames */
const ramped = (x: number, a: number, b: number) => {
  const r = Math.min(RAMP, (b - a) / 2), y = Math.max(a, Math.min(b, x));
  if (y <= a + r) return ((y - a) ** 2) / (2 * r);
  if (y <= b - r) return r / 2 + (y - a - r);
  return r / 2 + (b - a - 2 * r) + r / 2 - ((b - y) ** 2) / (2 * r);
};
/** turns made so far at global frame f */
export const crankTurns = (f: number) => RUNS.reduce((n, [a, b, rate]) => n + (f > a ? (ramped(f, a, b) * rate) / FPS : 0), 0);
/** is someone cranking at frame f (inside a run) */
export const cranking = (f: number) => RUNS.some(([a, b]) => f >= a && f <= b);
/** the pivot's rotation about the rig's x axis (radians) */
export const crankAngle = (f: number) => 2 * Math.PI * crankTurns(f);
/** the rig's yaw (sets/yard.ts RIG.yaw) and the knob's grip on the arm (sets/yard_kit.ts: knob at local (0.034, -0.115, 0),
 *  its 0.08 m handle along +x; the hand closes about its middle) */
const YAW = -0.42, ARM = 0.115, GRIP_X = 0.07;
/** the knob's world position at frame f, from the hub (POINTS.crank) */
export const knobAt = (hub: V3, f: number): V3 => {
  const a = crankAngle(f), c = Math.cos(YAW), s = Math.sin(YAW);
  // rig local x -> world (c, 0, -s); local z -> world (s, 0, c); the knob (GRIP_X, -ARM cos a, -ARM sin a) about local x
  const ly = -ARM * Math.cos(a), lz = -ARM * Math.sin(a);
  return [hub[0] + GRIP_X * c + lz * s, hub[1] + ly, hub[2] - GRIP_X * s + lz * c];
};
