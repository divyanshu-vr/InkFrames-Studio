// THE SEA (owner SETS-WORLD): shot 14b, "... and some of those rockets end up in England". The Colachel look-dev world
// the user approved (sea/seaworld.ts: own sky, toon ocean, procedural ship v2 with the EIC ensign, heavy ship ink)
// re-staged as the MADRAS ROADS, May 1799: the East Indiaman stands OUT to sea (heading 180, away from the shore; main's
// decision), sails set; a MASULA BOAT rides alongside with the broad-arrow crates and one crate swings up on the
// main-yard whip; astern, the low flat Coromandel shore with FORT ST GEORGE (sea face, bastions, sea gate, St Mary's
// steeple, the Exchange lighthouse, the flagstaff with the pre-1801 Union flag), Black Town's gopurams among palms,
// masula boats on the beach (sea/madras.ts); two Company ships and a sloop ride at anchor in the roads.
// The ship v2 got the SHIP_V2.md polish (sea/ship.ts): deck furniture, a carved trailboard scroll and cheeks, a slimmer
// upper gallery tier (and the bomb vessel / truce sloop variants McHenry uses).
// Also the home of the SEA LIGHTS (sea_day, sea_storm, sea_dawn: the lab's presets, registered here with their env
// look and grade) and the ship-relative camera helpers both sea sets use (sets/mchenry.ts imports them).
import * as THREE from "three";
import { LIGHTS, LOOK, registerLight } from "../lights";
import type { LightPreset, WorldLook } from "../lights";
import { registerEnvLook } from "../env";
import { registerGrade } from "../grade";
import { INK_HEAVY_SHIP } from "../ink";
import { twoTone } from "../shade";
import { atIn } from "../timing";
import { SeaStage, SeaOpts, SeaLook, ShipPose, shipPoseAt, onShip, palmSrc } from "../sea/seaworld";
import { heightAt } from "../sea/waves";
import { dShoreAt, coastZ } from "../sea/shore";
import { masulaHero } from "../sea/madras";
import { NOINK } from "../ink";
import { wm, wmap, rod, V, SURF, crateTex, crateGeo } from "./world_kit";
import { OCEAN_DAY, OCEAN_STORM } from "../sea/ocean";
import type { OceanLook } from "../sea/ocean";
import type { PalmSrc } from "../sea/coast";
import { SEA_DAY } from "../sea/waves";
import type { SetModule, SetInstance, SetCtx, SetFrame, View, V3, GlowPoint } from "./types";
import { standIns } from "./standins";

// ======================================================================================================
// the sea lights (the Colachel lab presets, colachel_lab/labworld.ts) + a dawn for Fort McHenry's flag
// ======================================================================================================
const DAY: LightPreset = {
  ...LIGHTS.day, az: 140, el: 38,
  lit: [1.66, 1.58, 1.42], shade: [0.44, 0.52, 0.76], lift: [0.04, 0.05, 0.09], lambert: 0.32, sideK: 0.85, term: 0.18,
  top: "#1c58cc", hor: "#d8f2ff", fog: "#cdebfb", fogNear: 600, fogFar: 9000, sunDisc: "#fff6e0",
  sunCol: "#fff4e2", sunI: 2.9, sky: "#d6ebff", ground: "#c9b48a", hemiI: 0.55, actorShadow: false,
  bias: -0.0003, normalBias: 0.02,
};
const DAY_LOOK: WorldLook = {
  ...LOOK.day,
  sky: { c: ["#d8f2ff", "#a9dcfa", "#5aa8ee", "#2f7fe2", "#1c58cc"], e: [0, 3, 10, 24, 55] },
  cloud: { lit: "#ffffff", mid: "#e4ebfa", shade: "#a9b6e8" }, bounce: [0.02, 0.02, 0.03], sat: 1.12,
};
const STORM: LightPreset = {
  ...LIGHTS.night, az: 120, el: 30,
  lit: [0.62, 0.7, 1.15], shade: [0.16, 0.18, 0.4], lift: [0.03, 0.035, 0.1],
  fog: "#2c3274", fogNear: 120, fogFar: 2600, sunDisc: "#000000", sunCol: "#a9b8ff", sunI: 1.2,
};
const STORM_LOOK: WorldLook = {
  ...LOOK.night,
  sky: { c: ["#47509a", "#323a86", "#232a6c", "#171d52", "#0d1238"], e: [0, 4, 12, 26, 60] },
  cloud: { lit: "#5b62a8", mid: "#3c4386", shade: "#252a5c" }, sat: 1.05,
};
/** dawn over the Patapsco, the morning after (VISUAL_REFS §3f: sky #FFD08A -> #8FB2D8, river mist #E8E2D4). ROUGH */
const DAWN: LightPreset = { ...LIGHTS.dawn, az: 20, el: 8, fog: "#efd9c0", fogNear: 400, fogFar: 6000, actorShadow: false };
const DAWN_LOOK: WorldLook = {
  ...LOOK.dawn,
  sky: { c: ["#ffd08a", "#f7c9a0", "#d9bcc0", "#a9b9d6", "#8fb2d8"], e: [0, 3, 9, 22, 50] },
  cloud: { lit: "#ffe2c0", mid: "#f0c0a8", shade: "#a8a8c8" },
};
registerLight("sea_day", DAY, DAY_LOOK);
registerLight("sea_storm", STORM, STORM_LOOK);
registerLight("sea_dawn", DAWN, DAWN_LOOK);
registerEnvLook("sea_day", { hdri: "field", amb: 1.12, chroma: 0.3, haze: [0.00035, 0, 60, 0.35], hazeStart: 400, shafts: 0, ao: [60, 3.6], soft: 0.25, ink: 1 }, "day");
registerEnvLook("sea_storm", { hdri: "field", amb: 1.05, spec: 0.8, sunSpec: 0.3, haze: [0.0012, 0, 30, 0.1], hazeStart: 150, shafts: 0, ao: [60, 3.6], soft: 0.3, ink: 1 }, "night");
registerEnvLook("sea_dawn", { hdri: "ridge", amb: 1.1, chroma: 0.35, haze: [0.0006, 0, 40, 0.4], hazeStart: 300, shafts: 0, ao: [60, 3.6], soft: 0.25, ink: 1 }, "dawn");
registerGrade("sea_day", { ky: [0.02, 0.12, 0.27, 0.54, 0.81, 0.95, 1], sat: [1.04, 1.22, 1.12], tintS: [0.018, 0.0], tintM: [0, 0], tintH: [-0.004, 0.003], vig: [0.12, 0.45] });
registerGrade("sea_storm", { ky: [0, 0.08, 0.22, 0.5, 0.78, 0.93, 1], sat: [1.05, 1.12, 1.05], tintS: [0.03, -0.006], tintM: [0.006, -0.002], tintH: [-0.01, 0.01], vig: [0.24, 0.38] });
registerGrade("sea_dawn", { ky: [0.01, 0.1, 0.25, 0.52, 0.8, 0.94, 1], sat: [1.0, 1.08, 1.02], tintS: [0.02, -0.01], tintM: [0.004, 0], tintH: [-0.012, 0.006], vig: [0.16, 0.42] });

/** the sea's look per light: ocean colours (+ the sky stops it reflects), the sky dome, optional wave overrides */
const OCEAN_DAWN: OceanLook = {
  ...OCEAN_DAY, deep: "#1d3a74", body: "#3f6aa8", turq: "#7aa6d0", shallow: "#8ab2c8", glit: "#ffe6c4", foam: "#fff2e6", foamShade: "#c0b0c8",
  refl: 0.5, glitK: 1.0, sparkle: 0.7,
};
export const SEA_LOOKS: Record<string, SeaLook> = {
  sea_day: { ocean: { ...OCEAN_DAY, sky: DAY_LOOK.sky }, sky: { c: DAY_LOOK.sky.c, e: DAY_LOOK.sky.e, cloud: DAY_LOOK.cloud, clouds: 18, sun: "#fff2d0", sunSize: 1.4 } },
  sea_storm: { ocean: { ...OCEAN_STORM, sky: STORM_LOOK.sky }, sky: { c: STORM_LOOK.sky.c, e: STORM_LOOK.sky.e, cloud: STORM_LOOK.cloud, clouds: 18, sun: "#8090ff", sunSize: 0.8 }, night: true },
  // dawn after the bombardment: the storm is over (the day table, calm), no rain, no rockets
  sea_dawn: { ocean: { ...OCEAN_DAWN, sky: DAWN_LOOK.sky }, sky: { c: DAWN_LOOK.sky.c, e: DAWN_LOOK.sky.e, cloud: DAWN_LOOK.cloud, clouds: 14, sun: "#ffd6a6", sunSize: 1.6 }, waves: SEA_DAY, amp: 0.35, night: false },
};
/** the sea look of a light (an unknown light: storm when its name says so, else day) */
export const seaLookOf = (light: string) => SEA_LOOKS[light] ?? (light.includes("storm") || light.includes("night") ? SEA_LOOKS.sea_storm : SEA_LOOKS.sea_day);

// ======================================================================================================
// ship-relative framings (the lab's review shots, k = ship size factor): VIEWS are these at the set's tRef; scenes
// follow the moving ship with shipView(name, t). onShip(S, a, b, c): a metres forward, b to STARBOARD, c up.
// ======================================================================================================
export type ShipViewFn = (S: ShipPose) => View;
export const SHIP_VIEWS: Record<string, ShipViewFn> = {
  /** the lab's opening wide: behind the starboard quarter, looking forward along the ship (f_proc_wide.jpg) */
  wide: (S) => ({ pos: onShip(S, -66, 38, 11), look: onShip(S, 2, -3, 14), fov: 50, roll: 0.02 }),
  /** low at the water ahead of the port bow, looking up at the bow cutting the waves */
  bow: (S) => ({ pos: onShip(S, 37, -11, 1.7), look: onShip(S, 19, 0, 7.5), fov: 60, roll: -0.04 }),
  /** 3/4 broadside from the starboard bow quarter, a little above the rail */
  broad: (S) => ({ pos: onShip(S, 34, 60, 10), look: onShip(S, -3, 0, 13.5), fov: 46, roll: 0 }),
  /** water level beside the hull looking forward along it */
  hull: (S) => ({ pos: onShip(S, -10, 13.5, 1.5), look: onShip(S, 28, 4.5, 9), fov: 68, roll: 0.05 }),
  /** bow 3/4 close-up from the starboard bow, a little above the rail */
  bow34: (S) => ({ pos: onShip(S, 44 * S.k, 13 * S.k, 7 * S.k), look: onShip(S, 17 * S.k, 0, 6.2 * S.k), fov: 48, roll: -0.03 }),
  /** stern 3/4 close-up from the starboard quarter */
  stern34: (S) => ({ pos: onShip(S, -38 * S.k, 18 * S.k, 8.5 * S.k), look: onShip(S, -15.5 * S.k, 0, 6.2 * S.k), fov: 48, roll: 0.03 }),
  /** broadside, slightly from the bow quarter */
  side: (S) => ({ pos: onShip(S, 10 * S.k, 68 * S.k, 9 * S.k), look: onShip(S, 0, 0, 11.5 * S.k), fov: 44, roll: 0 }),
  /** night rain off the fort: anchored, scuttles toward the lens, rockets arcing over */
  night: (S) => ({ pos: onShip(S, 30 * S.k, 34 * S.k, 4.2 * S.k), look: onShip(S, -2 * S.k, 0, 10 * S.k), fov: 54, roll: -0.04 }),
};
/** the Madras roads (shot 14b): the Indiaman sails OUT to sea (+z), the shore is astern. These framings look back at
 *  her from the seaward side, so Fort St George and the flat Coromandel shore stand on the horizon beside her. */
export const ROADS_VIEWS: Record<string, ShipViewFn> = {
  ...SHIP_VIEWS,
  /** THE 14b FRAME: low off the starboard bow, looking aft at her (sails set, coming toward the lens) with the masula
   *  boat alongside, the broad-arrow crate swinging up on the main-yard whip, the fort and the shore astern */
  wide: (S) => ({ pos: onShip(S, 44, 34, 5.2), look: onShip(S, -9, 5, 9.5), fov: 56, roll: -0.015 }),
  /** low at the water by the masula boat: the crates, the oars, the Indiaman's side towering over them */
  boat: (S) => ({ pos: onShip(S, 18, 19, 2.2), look: onShip(S, -4, 6.5, 5), fov: 56, roll: 0.02 }),
  /** the crate on the whip against the sails (close) */
  hoist: (S) => ({ pos: onShip(S, 16, 22, 7.5), look: onShip(S, -3, 7.5, 5.5), fov: 44, roll: 0 }),
  /** high and wide over the roads: the Indiaman standing out to sea, the anchored ships, the white fort on the shore */
  roads: (S) => ({ pos: onShip(S, 130, 70, 46), look: onShip(S, -150, -40, 4), fov: 50, roll: 0 }),
};

// ======================================================================================================
// the set factory (sea + mchenry)
// ======================================================================================================
/** palm models for the coast (public/rockets/sea/, Kenney Pirate Kit CC0; world.ts loads KENNEY names relative to
 *  public/rockets/kenney/) */
export const PALMS = ["../sea/palm-detailed-bend", "../sea/palm-detailed-straight", "../sea/palm-bend"];
/** set-specific additions built into the stage (SETS-WORLD): their own objects + a per-frame update + glows */
export type SeaExtras = { root?: THREE.Object3D; update?(fr: SetFrame, st: SeaStage): void; glows?(fr: SetFrame): GlowPoint[] };
export type SeaSetCfg = {
  name: "sea" | "mchenry"; light: string; opts: Omit<SeaOpts, "coast">; coast: boolean;
  views: string[]; marks: Record<string, (S: ShipPose) => V3>; points?: Record<string, (S: ShipPose) => V3>;
  /** the ship-relative framing table (default SHIP_VIEWS) and fixed (world) framings */
  table?: Record<string, ShipViewFn>; fixed?: Record<string, View>;
  /** fixed MARKS / POINTS (world) on top of the ship-relative ones */
  marksFixed?: Record<string, V3>; pointsFixed?: Record<string, V3>;
  extras?: (st: SeaStage, ctx: SetCtx) => SeaExtras;
};
const halfOf = (cfg: SeaSetCfg) => (cfg.opts.ship === "erebus" ? 16.2 : 19.5);
const viewAt = (cfg: SeaSetCfg, name: string, t: number): View => {
  if (cfg.fixed?.[name]) return cfg.fixed[name];
  const S = shipPoseAt(cfg.opts, t, halfOf(cfg)), tab = cfg.table ?? SHIP_VIEWS;
  return (tab[name] ?? tab.wide)(S);
};
export const seaSet = (cfg: SeaSetCfg): SetModule & { shipView: (name: string, t: number) => View; shipPose: (t: number) => ShipPose } => {
  const S0 = shipPoseAt(cfg.opts, cfg.opts.tRef, halfOf(cfg));
  const VIEWS: Record<string, View> = { default: viewAt(cfg, cfg.views[0], cfg.opts.tRef) };
  for (const v of cfg.views) VIEWS[v] = viewAt(cfg, v, cfg.opts.tRef);
  for (const [k, v] of Object.entries(cfg.fixed ?? {})) VIEWS[k] = v;
  const MARKS = { ...Object.fromEntries(Object.entries(cfg.marks).map(([k, f]) => [k, f(S0)])), ...(cfg.marksFixed ?? {}) };
  const POINTS: Record<string, V3> = { ship: [S0.p.x, 0, S0.p.z], ...Object.fromEntries(Object.entries(cfg.points ?? {}).map(([k, f]) => [k, f(S0)])), ...(cfg.pointsFixed ?? {}) };
  const build = (ctx: SetCtx): SetInstance => {
    const palms = cfg.coast ? PALMS.map((n) => ctx.kit[n]).filter((g): g is THREE.Group => !!g).map(palmSrc).filter((s): s is PalmSrc => !!s)
      .map((s) => ({ ...s, mat: twoTone(s.mat as THREE.MeshLambertMaterial, 1, { rough: 0.9, wrap: 0.25 }) })) : null;
    const st = new SeaStage({ ...cfg.opts, coast: palms });
    const ex = cfg.extras?.(st, ctx) ?? {};
    if (ex.root) st.root.add(ex.root);
    return {
      root: st.root,
      update: (fr: SetFrame) => { st.update(fr, seaLookOf(fr.light)); ex.update?.(fr, st); standIns(fr, MARKS); },
      glows: (fr: SetFrame) => [...st.glows(), ...(ex.glows?.(fr) ?? [])],
    };
  };
  return {
    name: cfg.name, build, VIEWS, MARKS, POINTS, KENNEY: cfg.coast ? PALMS : [], LIGHT: cfg.light,
    SKY: "own", FAR: 30000, INK: INK_HEAVY_SHIP, T: cfg.opts.tRef,
    /** a ship-relative framing at story time t (the camera rides along with the sailing ship) */
    shipView: (name, t) => viewAt(cfg, name, t),
    /** the ship's pose at story time t (no heave): for scene cameras and deck staging */
    shipPose: (t) => shipPoseAt(cfg.opts, t, halfOf(cfg)),
  };
};

// ======================================================================================================
// shot 14b: the Madras roads, May 1799
// ======================================================================================================
/** the Indiaman is at `at` in the middle of the shot ("rockets", line 16), standing OUT to sea (heading 180 = +z, away
 *  from the shore at z ~ -1150) at 1.6 m/s, sails set; Fort St George on the shore at x = FORT_X */
const T_REF = atIn(16, "rockets");
const FORT_X = 175;
const SEA_OPTS: Omit<SeaOpts, "coast"> = {
  ship: "indiaman", sails: "set", at: [-14, 0, -600], heading: 180, speed: 1.6, tRef: T_REF, waves: SEA_DAY, amp: 0.85, night: null,
  shore: "madras", shoreX: FORT_X,
  // two Company ships at anchor in the roads behind her (sails furled), a third far out
  fleet: [
    { kind: "indiaman", at: [55, 0, -850], heading: 205, sails: "furled" },
    { kind: "indiaman", at: [215, 0, -800], heading: 160, sails: "furled", scale: 0.9 },
    { kind: "erebus", at: [-160, 0, -880], heading: 190, sails: "furled", scale: 0.8 },
  ],
};
/** the masula boat alongside (ship frame: a forward, b starboard) and the crate on the main-yard whip (ship-local) */
const BOAT_AB: [number, number] = [-3.5, 9.9];
const YARDARM: [number, number, number] = [-9.3, 19.2, -3.1];
const CRATE0: [number, number, number] = [-9.1, 3.2, -2.7];
/** the crate's height on the whip at story time t (it rises as the hands haul on the whip; a small swing) */
const crateAt = (t: number): [number, number, number] => {
  const u = t - T_REF;
  return [CRATE0[0] - 0.25 * Math.sin(u * 2.1), CRATE0[1] + 0.9 * u + 1.2, CRATE0[2] + 0.18 * Math.sin(u * 1.7 + 0.6)];
};
const SEA_POSE = (t: number) => shipPoseAt(SEA_OPTS, t, 19.5);
/** the masula boat's pose at story time t (it rides alongside the ship; heave / roll from the drawn sea) */
export const masulaPoseAt = (t: number) => {
  const S = SEA_POSE(t), p = onShip(S, BOAT_AB[0], BOAT_AB[1], 0);
  const h = heightAt(p[0], p[2], t - 0.2, p[0], p[2], dShoreAt(p[0], p[2]));
  return { p: new THREE.Vector3(p[0], h.y * 0.9 + 0.15, p[2]), yaw: Math.atan2(S.fwd.x, S.fwd.z), roll: Math.atan2(h.nx * S.side.x + h.nz * S.side.z, h.ny) * 0.8, pitch: -Math.atan2(h.nx * S.fwd.x + h.nz * S.fwd.z, h.ny) * 0.8 };
};
/** a point in the masula boat's frame (x starboard... local: +z bow, +x port side) to world, at story time t */
export const masulaPoint = (t: number, local: V3): V3 => {
  const P = masulaPoseAt(t), m = new THREE.Matrix4().compose(P.p, new THREE.Quaternion().setFromEuler(new THREE.Euler(P.pitch, P.yaw, P.roll, "YXZ")), new THREE.Vector3(1, 1, 1));
  const v = new THREE.Vector3(...local).applyMatrix4(m);
  return [v.x, v.y, v.z];
};
/** rowers on the thwarts (feet on the floor) and the steersman, in the boat frame (+z bow) */
const BOAT_SEATS: Record<string, V3> = { boat1: [-0.55, -0.48, 2.9], boat2: [0.55, -0.48, 1.4], boat3: [-0.55, -0.48, -1.4], boat4: [0.55, -0.48, -2.9], boatSteer: [0.1, -0.2, -4.2] };

export const SET = seaSet({
  name: "sea", light: "sea_day", coast: true,
  opts: SEA_OPTS,
  table: ROADS_VIEWS,
  views: ["wide", "bow", "broad", "hull", "bow34", "stern34", "side", "boat", "hoist", "roads"],
  // deck spots (feet on the main deck at tRef; the deck is ~4.6 m above the waterline amidships)
  marks: { deckMid: (S) => onShip(S, -2, 0, 4.7), deckAft: (S) => onShip(S, -9, 0, 6.3), rail: (S) => onShip(S, 2, 4.6, 4.7) },
  marksFixed: Object.fromEntries(Object.entries(BOAT_SEATS).map(([k, v]) => [k, masulaPoint(T_REF, v)])),
  points: {
    bow: (S) => onShip(S, 19.5, 0, 6), stern: (S) => onShip(S, -19, 0, 7),
    /** the crate on the main-yard whip (it rises through the shot), the masula boat */
    crateHoist: (S) => { const c = crateAt(T_REF); return onShip(S, c[2], -c[0], c[1]); },
    masula: (S) => onShip(S, BOAT_AB[0], BOAT_AB[1], 0.5),
  },
  pointsFixed: { fortStGeorge: [FORT_X + 40, 30, coastZ(FORT_X + 40) - 60] },
  extras: (st) => {
    const root = new THREE.Group();
    // the hero masula boat with its crates (posed on the water every frame)
    const boat = masulaHero(); root.add(boat);
    // the crate on the whip: a child of the ship (it sways with her), the whip from the yardarm, a block at the top
    const ship = st.ship!;
    const crateM = wmap("w_crateSide", () => crateTex("seringa", { arrow: true }), SURF.wood);
    const cg = crateGeo(1.6, 1.05, 1.0), crate = new THREE.Group();
    for (const g of [cg.box, cg.lid]) { const m = new THREE.Mesh(g.clone().translate(0, -0.5, 0), crateM); m.castShadow = true; m.receiveShadow = true; crate.add(m); }
    const slingM = wm("seaSling", "#3a2a1c", SURF.cloth);
    for (const s of [-1, 1]) { const m = new THREE.Mesh(rod(V(0, 0.9, 0), V(s * 0.72, 0.5, 0), 0.03, 0.03, 5), slingM); crate.add(m); }
    ship.root.add(crate);
    const whip = new THREE.Mesh(new THREE.CylinderGeometry(0.035, 0.035, 1, 5, 1, true), wm("seaWhip", "#2a1c14", SURF.cloth));
    whip.layers.set(NOINK); ship.root.add(whip);
    const block = new THREE.Mesh(new THREE.SphereGeometry(0.22, 8, 6).scale(0.8, 1.2, 0.6), wm("seaBlock", "#5a3a22", SURF.wood));
    block.position.set(...YARDARM).add(V(0, -0.35, 0)); ship.root.add(block);
    const up = V(0, 1, 0);
    return {
      root,
      update: (fr: SetFrame) => {
        const P = masulaPoseAt(fr.t);
        boat.position.copy(P.p); boat.rotation.set(P.pitch, P.yaw, P.roll, "YXZ");
        const c = crateAt(fr.t);
        crate.position.set(c[0], c[1], c[2]); crate.rotation.set(0.05 * Math.sin(fr.t * 1.7), 0.3 * Math.sin(fr.t * 0.8), 0.06 * Math.sin(fr.t * 2.1));
        const a = V(...YARDARM).add(V(0, -0.5, 0)), b2 = V(c[0], c[1] + 0.9, c[2]), d = b2.clone().sub(a);
        whip.position.copy(a).addScaledVector(d, 0.5); whip.scale.set(1, d.length(), 1); whip.quaternion.setFromUnitVectors(up, d.normalize());
      },
    };
  },
});
