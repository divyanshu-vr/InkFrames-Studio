// FORT McHENRY, 13-14 Sep 1814 (owner SETS-WORLD): shot 16 (night rain, light "sea_storm": "In 1814, Britain fires them
// at an American fort, and a lawyer watching from a ship writes a poem.") and shot 17a (dawn, "sea_dawn": the giant
// garrison flag). The Colachel sea stage (sets/sea.ts seaSet) on the storm table flattened to estuary chop (0.3):
//  - HMS EREBUS at anchor, her PORT broadside (the rocket scuttles, lids up) toward the fort. The SALVO itself is FX's
//    (rocketfx.ts salvo / glareSky / glareRain, staged by the anthem scene; aim it at POINTS.fort from POINTS.scuttles):
//    the set only rains (sea/nightfx.ts) and keeps its storm clouds, lightning and the fort lit without rocket light;
//  - two BOMB VESSELS (the hull family with two sea mortars) further out, and KEY'S TRUCE SLOOP (one mast, white flag of
//    truce) SEAWARD of the line, 150 m behind Erebus (Key watched from behind the British fleet): Key at her PORT rail
//    (MARKS.key) sees Erebus mid-ground, her scuttles on the far side toward the fort, and the fort small beyond. Her
//    pose is PURE (sloopPose / sloopDeck below: the swell sum of waves.ts swellPure, no shared wave state), and the
//    drawn sloop rides the same function, so scenes stand Key on her with it;
//  - WHETSTONE POINT (sea/mchfort.ts): the brick star fort with five bastions, the ravelin, the water battery, barracks,
//    the flagpole: the STORM FLAG flies at night, the 30 x 42 ft GARRISON FLAG (15 stars, 15 stripes) at dawn;
//  - the night sky: storm clouds (their red under-glow and the water glare pools only answer the stage's own glow points,
//    none now: FX's glare owns the red), two lightning strikes; at dawn, river mist over the water.
// Views: the ship-relative "night" (the scuttles spitting rockets), "key" (over Key's shoulder at the rail: Erebus
// mid-ground, the fort small on the far shore, the sky for the arcs), "fort_night" (the fort under the arcs), "flag"
// (dawn: the flag fills the frame), "fort_dawn".
import * as THREE from "three";
import { at } from "../timing";
import { onShip, shipPoseAt } from "../sea/seaworld";
import type { ShipPose, FleetShip } from "../sea/seaworld";
import { SEA_STORM, SEA_DAY, swellPure } from "../sea/waves";
import type { Wave } from "../sea/waves";
import { mchenryShore, NightGlare, DawnMist, fortCentre } from "../sea/mchfort";
import { seaSet, SHIP_VIEWS } from "./sea";
import type { ShipViewFn } from "./sea";
import type { View, V3, SetFrame } from "./types";

/** the salvo starts 1.5 s before "In 1814" (rockets are already in the air when the shot fades in) and every scuttle
 *  fires again every 3 s */
const T_FIRE = at(18, 0) - 1.5;
const C = fortCentre();
const FORT_AIM: V3 = [C.x, 26, C.z];
/** Erebus at anchor 950 m off the fort, heading 90 (bow +x): starboard = +z (seaward), PORT = -z (toward the fort) */
const EREBUS_AT: V3 = [-14, 0, -300];
const OPTS = { ship: "erebus" as const, sails: "furled" as const, scuttlesOpen: true, at: EREBUS_AT, heading: 90, speed: 0, tRef: T_FIRE, waves: SEA_STORM, amp: 0.3 };
const S0 = shipPoseAt(OPTS, T_FIRE, 16.2);
const P = (a: number, b: number): V3 => onShip(S0, a, b, 0);

// ---------------- Key's truce sloop: a PURE pose (scenes import these) ----------------
/** the McHenry water as the stage draws it (sets/sea.ts SEA_LOOKS): night (sea_storm) the storm table at 0.3, dawn
 *  (sea_dawn) the day table at 0.35: the same tables as CAMERA's shotkit SEA_STATES.mchenry / sea_dawn */
export type SeaTable = { waves: Wave[]; amp: number };
export const MCH_SEA: SeaTable = { waves: SEA_STORM, amp: 0.3 };
export const MCH_DAWN_SEA: SeaTable = { waves: SEA_DAY, amp: 0.35 };
/** the sloop: 150 m seaward of Erebus and 60 m astern of her (behind the British line), riding to her anchor like the
 *  fleet (heading 95: PORT side toward the fort); ship.ts SLOOP is the Erebus hull (half length 16.2 m, half beam
 *  5.0 m) shown at scale 0.5 */
export const SLOOP = { at: P(-60, 150), heading: 95, scale: 0.5, halfL: 16.2, halfB: 5.0 };
const SLOOP_O = { at: SLOOP.at, heading: SLOOP.heading, speed: 0, tRef: 0 };
const SLOOP_REST = shipPoseAt(SLOOP_O, 0, SLOOP.halfL * SLOOP.scale);
/** the sloop's pose at story time t: heave (m), pitch and roll (rad), sampled like SeaStage.poseOf (ten points round
 *  the hull's footprint, 0.35 s lag) but on swellPure: a pure function of t and the table, nothing shared. The drawn
 *  sloop rides exactly this (FleetShip.pose), so a card stood on sloopDeck stays on her deck */
export const sloopPose = (t: number, sea: SeaTable = MCH_SEA) => {
  const k = SLOOP.scale, S = shipPoseAt(SLOOP_O, t, SLOOP.halfL * k);
  const hL = SLOOP.halfL * 0.8 * k, hB = SLOOP.halfB * 0.8 * k, lag = 0.35;
  let sum = 0, sz = 0, sx = 0, n = 0, zz = 0, xx = 0;
  for (const a of [-1, -0.5, 0, 0.5, 1]) for (const b of [-1, 1]) {
    const qx = S.p.x + S.fwd.x * a * hL + S.side.x * b * hB, qz = S.p.z + S.fwd.z * a * hL + S.side.z * b * hB;
    const h = swellPure(sea.waves, sea.amp, qx, qz, t - lag, 0.01).h;
    sum += h; sz += h * a * hL; sx += h * b * hB; zz += (a * hL) ** 2; xx += (b * hB) ** 2; n++;
  }
  return { S, heave: (sum / n) * 0.9, pitch: -Math.atan(sz / zz) * 0.85, roll: Math.atan(sx / xx) * 0.8 };
};
/** a point on the sloop at story time t: a m forward, b m to starboard (negative = port), c m above her waterline
 *  (world metres), riding sloopPose */
export const sloopDeck = (t: number, a: number, b: number, c: number, sea: SeaTable = MCH_SEA): V3 => {
  const P2 = sloopPose(t, sea);
  // the hull root's axes: +z forward, +x port, +y up (Euler YXZ: yaw, then pitch, then roll)
  const v = new THREE.Vector3(-b, c, a).applyEuler(new THREE.Euler(P2.pitch, Math.atan2(P2.S.fwd.x, P2.S.fwd.z), P2.roll, "YXZ"));
  return [P2.S.p.x + v.x, P2.heave + v.y, P2.S.p.z + v.z];
};
/** the same point on the sloop at rest (no sea): MARKS.key's frame */
export const sloopStatic = (a: number, b: number, c: number): V3 => onShip(SLOOP_REST, a, b, c);
/** a world point -> the sloop's frame at rest [a fwd, b starboard, c up] (define deck spots in the world, pose them
 *  with sloopDeck every frame) */
export const sloopLocal = (W: V3): V3 => {
  const dx = W[0] - SLOOP_REST.p.x, dz = W[2] - SLOOP_REST.p.z;
  return [dx * SLOOP_REST.fwd.x + dz * SLOOP_REST.fwd.z, dx * SLOOP_REST.side.x + dz * SLOOP_REST.side.z, W[1]];
};
/** Key's feet in the sloop's frame: her PORT rail forward of the mast (the boom and the furled main are aft of it),
 *  facing Erebus and the fort; his eyes are 1.47 m above his feet */
export const KEY_ON: V3 = [4.2, -1.5, 1.95];
const KEY: V3 = sloopStatic(KEY_ON[0], KEY_ON[1], KEY_ON[2]);

const FLEET: FleetShip[] = [
  { kind: "sloop", at: SLOOP.at, heading: SLOOP.heading, sails: "furled", scale: SLOOP.scale, pose: sloopPose },
  { kind: "bomb", at: P(-95, 75), heading: 95, sails: "furled", scale: 0.92 },
  { kind: "bomb", at: P(125, 120), heading: 82, sails: "furled", scale: 0.92 },
];

/** the McHenry framings: Erebus's fort-side broadside at night (the scuttles toward the lens) */
const MCH_VIEWS: Record<string, ShipViewFn> = {
  ...SHIP_VIEWS,
  night: (S: ShipPose) => ({ pos: onShip(S, 36 * S.k, -19 * S.k, 5 * S.k), look: onShip(S, -12 * S.k, 1.5 * S.k, 8.5 * S.k), fov: 52, roll: 0.03 }),
};
/** over Key's right shoulder: the frame spans the fort's west bastion to Erebus's bow (the fort left, Erebus right, a
 *  gap of open water between them), tilted up a little for the arcs; the lens stands 2.3 m behind his eyes, which sit
 *  low in the left of the frame */
const keyView = (): View => {
  const eye = new THREE.Vector3(...sloopStatic(KEY_ON[0], KEY_ON[1], KEY_ON[2] + 1.47));
  const brg = (x: number, z: number) => Math.atan2(x - eye.x, eye.z - z);
  const yaw = (brg(C.x, C.z) - 0.065 + brg(EREBUS_AT[0], EREBUS_AT[2]) + 0.105) / 2, pitch = 0.05, fov = 50;
  const F = new THREE.Vector3(Math.sin(yaw) * Math.cos(pitch), Math.sin(pitch), -Math.cos(yaw) * Math.cos(pitch));
  const R = new THREE.Vector3(Math.cos(yaw), 0, Math.sin(yaw)), U = new THREE.Vector3().crossVectors(R, F);
  const tv = Math.tan(((fov / 2) * Math.PI) / 180), th = (tv * 9) / 16;
  const pos = eye.clone().sub(F.clone().addScaledVector(R, -0.62 * th).addScaledVector(U, -0.5 * tv).normalize().multiplyScalar(2.3));
  const look = pos.clone().addScaledVector(F, 60);
  return { pos: [pos.x, pos.y, pos.z], look: [look.x, look.y, look.z], fov };
};
const FIXED: Record<string, View> = {
  /** over Key's shoulder at the sloop's rail: Erebus mid-ground, the fort small on the far shore, the arcs between */
  key: keyView(),
  /** from the water off the fort, long lens: the star fort under the arcs */
  fort_night: { pos: [14, 7, -860], look: [C.x, 55, C.z], fov: 40 },
  /** dawn: the 30 x 42 ft garrison flag fills the frame over the seaward rampart (shot 17a) */
  flag: { pos: [C.x - 4, 12.6, C.z + 31], look: [C.x + 6, 24.2, C.z + 2], fov: 50 },
  /** dawn: the fort from the water, the flag over the ramparts, the water battery, mist */
  fort_dawn: { pos: [C.x + 120, 70, C.z + 320], look: [C.x, 6, C.z], fov: 40 },
};

export const SET = seaSet({
  name: "mchenry", light: "sea_storm", coast: false,
  opts: { ...OPTS, night: { t0: T_FIRE, period: 3.0, target: FORT_AIM }, fleet: FLEET },
  table: MCH_VIEWS, fixed: FIXED,
  views: ["night", "wide", "broad", "side", "bow34", "stern34", "hull"],
  marks: {
    deckMid: (S) => onShip(S, -1, 0, 4.2),
  },
  marksFixed: { key: KEY },
  points: { scuttles: (S) => onShip(S, 2, -4.8, 3.2) },
  pointsFixed: {
    /** the fort (the rockets' aim), the garrison flag's centre at dawn, the flagpole top, the sloop, Key's face */
    fort: [C.x, 10, C.z], flag: [C.x + 6, 25.8, C.z + 2], flagTop: [C.x, 31.4, C.z], sloop: SLOOP.at, keyFace: sloopStatic(KEY_ON[0], KEY_ON[1], KEY_ON[2] + 1.45),
  },
  extras: () => {
    const root = new THREE.Group();
    const shore = mchenryShore(); root.add(shore.root);
    const glare = new NightGlare(C, new THREE.Vector3(...EREBUS_AT), [at(18, 6) - 0.1, at(18, -3)]);
    root.add(glare.root);
    const mist = new DawnMist(C); root.add(mist.root);
    let lastGlows: { p: V3; col: V3; r: number }[] = [];
    return {
      root,
      update: (fr: SetFrame, st) => {
        const night = fr.light !== "sea_dawn";
        shore.update(fr.t, night);
        lastGlows = st.glows();
        glare.update(fr.t, fr.cam.position, lastGlows, night);
        mist.update(fr.t, fr.cam.position, !night);
      },
      glows: (fr: SetFrame) => (fr.light !== "sea_dawn" ? glare.glows(fr.t, new THREE.Vector3(C.x, 0, C.z)) : []),
    };
  },
});
/** Key's feet at story time t, riding the sloop (pure: sloopDeck on the night sea) */
export const keyAt = (t: number, sea: SeaTable = MCH_SEA): V3 => sloopDeck(t, KEY_ON[0], KEY_ON[1], KEY_ON[2], sea);
