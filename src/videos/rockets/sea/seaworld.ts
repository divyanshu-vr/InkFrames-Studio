// THE SEA STAGE (owner SETS-WORLD): the Colachel look-dev world (colachel_lab/labworld.ts) as a reusable engine piece
// that a set module wraps: its own sky (sky.ts: the gradient dome the ocean reflects, a sun disc, toon cumulus), the toon
// ocean (ocean.ts + waves.ts), one hero ship (ship.ts: procedural v2, East Indiaman or HMS Erebus), an optional palm
// coast (coast.ts) and the night rain (nightfx.ts; the scuttle salvo is FX's rocketfx.ts now). The ship sails along its heading
// and rides the CPU-sampled Gerstner sea, so it bobs on exactly the water that is drawn. PURE function of story time t:
// the pose is closed-form (position at tRef + speed x (t - tRef)), the waves are a table, nothing is carried between
// frames.
// Two canvases (a crossfade) may each hold a sea: the ocean's uniforms are module-level (one table per page), so this
// stage re-applies its own frame's values in the ocean mesh's onBeforeRender, right before its draw call.
import * as THREE from "three";
import type { V3, SetFrame, GlowPoint } from "../sets/types";
import { Sky, SkyLook } from "./sky";
import { Ocean, OceanLook } from "./ocean";
import { Coast, PalmSrc } from "./coast";
import { ShipV2 } from "./ship";
import type { ShipLike } from "./shipkit";
import { heightAt, setSea, Wave } from "./waves";
import { dShoreAt } from "./shore";
import { NightFx } from "./nightfx";
import { madrasShore } from "./madras";
import type { MadrasShore } from "./madras";

/** an extra ship riding at anchor (or sailing) in the stage: the Madras roads' Indiamen, McHenry's bomb vessels and
 *  Key's truce sloop (SETS-WORLD). Posed on the sampled sea every frame like the hero (no wake / hull foam: the ocean
 *  draws those for the hero only). */
export type FleetShip = { kind: "indiaman" | "erebus" | "bomb" | "sloop"; at: V3; heading: number; speed?: number; sails?: "set" | "furled"; scale?: number;
  /** a PURE pose for this ship (the set's own, e.g. McHenry's sloopPose: built on waves.ts swellPure, no shared wave
   *  state) used instead of the drawn-sea sampling, so scenes can stand characters on her with the same function; it
   *  gets the sea this frame is drawn with (the light's table and amplitude) */
  pose?: (t: number, sea: { waves: Wave[]; amp: number }) => { S: ShipPose; heave: number; pitch: number; roll: number } };
export type SeaOpts = {
  /** the hero ship: the East Indiaman (sails set, EIC ensign), HMS Erebus (red ensign, rocket scuttles), or none */
  ship: "indiaman" | "erebus" | "none";
  sails?: "set" | "furled"; scuttlesOpen?: boolean;
  /** where the ship is at story time tRef (waterline centre), its heading (deg; 0 = toward -z, the coast; 180 = out to
   *  sea, +z) and speed (m/s; 0 = at anchor: no wake, no heel) */
  at: V3; heading: number; speed: number; tRef: number;
  /** the wave table and its amplitude (the McHenry estuary chop: the storm table at 0.3) */
  waves: Wave[]; amp?: number;
  /** the palm coast (needs palm sources: the sea set loads public/rockets/sea/palm-*.glb through the kit) */
  coast?: PalmSrc[] | null;
  /** night rain + rockets out of the scuttles: first launch (story s), the salvo period (s) and where the rockets fly
   *  (world point; default 400 m off the lens-side beam) */
  night?: { t0: number; period: number; target?: V3 } | null;
  /** the coast's kind (the palms come through `coast`): the Colachel Kerala coast or the flat Madras shore with Fort St
   *  George at x = shoreX (SETS-WORLD) */
  shore?: "kerala" | "madras"; shoreX?: number;
  /** extra ships (SETS-WORLD) */
  fleet?: FleetShip[];
};
/** ship pose: position (waterline centre), forward / starboard unit vectors, size factor k = half length / 20 m */
export type ShipPose = { p: THREE.Vector3; fwd: THREE.Vector3; side: THREE.Vector3; k: number };
/** the sea under one light: ocean colours, the sky dome, the glitter lobe (camera-relative az / el, deg), optional wave
 *  table / amplitude overrides (a calmer dawn) and whether the night rain + scuttle rockets run (only when the stage
 *  has SeaOpts.night) */
export type SeaLook = { ocean: OceanLook; sky: SkyLook; glitAz?: number; glitEl?: number; waves?: Wave[]; amp?: number; night?: boolean };

const v3 = (x: number, y: number, z: number) => new THREE.Vector3(x, y, z);
const D2R = Math.PI / 180;

/** the ship's pose at story time t (no heave / pitch / roll): pure, usable by scenes for ship-relative cameras */
export const shipPoseAt = (o: Pick<SeaOpts, "at" | "heading" | "speed" | "tRef">, t: number, halfL = 20): ShipPose => {
  const h = o.heading * D2R, fwd = v3(Math.sin(h), 0, -Math.cos(h)), side = v3(-fwd.z, 0, fwd.x);
  const p = v3(...o.at).addScaledVector(fwd, o.speed * (t - o.tRef));
  return { p, fwd, side, k: halfL / 20 };
};
/** p + fwd * a + side * b + up * c (ship-relative point, the lab's `at`) */
export const onShip = (S: ShipPose, a: number, b: number, c: number): V3 => {
  const q = S.p.clone().addScaledVector(S.fwd, a).addScaledVector(S.side, b).add(v3(0, c, 0));
  return [q.x, q.y, q.z];
};

export class SeaStage {
  readonly root = new THREE.Group();
  readonly sky = new Sky();
  readonly ocean = new Ocean();
  readonly ship: ShipLike | null;
  private coast: Coast | null = null;
  private madras: MadrasShore | null = null;
  private fx: NightFx | null = null;
  /** the extra ships and their options (posed in update) */
  readonly fleet: { ship: ShipV2; o: FleetShip }[] = [];
  private glowsNow: GlowPoint[] = [];
  /** the frame this stage drew last (re-applied to the shared ocean uniforms right before the ocean draws) */
  private frameArgs: { t: number; lens: THREE.Vector3; look: SeaLook; glit: THREE.Vector3; waves: Wave[]; amp: number; ship: [boolean, number, number, number, number, number, number, number, number[] | undefined] } | null = null;

  constructor(readonly o: SeaOpts) {
    setSea(o.waves, o.amp ?? 1);
    if (o.ship !== "none") {
      this.ship = new ShipV2(o.ship, { sails: o.sails ?? (o.speed > 0 ? "set" : "furled"), scuttlesOpen: o.scuttlesOpen ?? o.ship === "erebus" });
      this.root.add(this.ship.root);
    } else this.ship = null;
    if (o.coast && o.coast.length) { this.coast = new Coast(o.coast, { kind: o.shore ?? "kerala" }); this.root.add(this.coast.root); }
    if (o.shore === "madras") { this.madras = madrasShore(o.shoreX ?? 0); this.root.add(this.madras.root); }
    for (const f of o.fleet ?? []) {
      const sh = new ShipV2(f.kind, { sails: f.sails ?? "furled", scuttlesOpen: false });
      if (f.scale && f.scale !== 1) sh.root.scale.setScalar(f.scale);
      this.root.add(sh.root); this.fleet.push({ ship: sh, o: f });
    }
    if (o.night) { this.fx = new NightFx(); this.root.add(this.fx.root); }
    this.root.add(this.sky.root, this.ocean.mesh);
    this.ocean.mesh.onBeforeRender = () => this.applyOcean();
  }

  /** the pose at t, riding the sampled sea seen from `lens` (the wave fade depends on the lens): heave, pitch, roll */
  pose(t: number, lens: THREE.Vector3) {
    return this.poseOf(this.o, this.ship, t, lens);
  }
  /** the pose of any ship of this stage (the hero or a fleet ship) */
  poseOf(o: Pick<SeaOpts, "at" | "heading" | "speed" | "tRef">, ship: ShipLike | null, t: number, lens: THREE.Vector3, k = 1) {
    const S = shipPoseAt(o, t, (ship?.dims.halfL ?? 20) * k);
    if (!ship) return { S, heave: 0, pitch: 0, roll: 0 };
    const hL = ship.dims.halfL * 0.8 * k, hB = ship.dims.halfB * 0.8 * k, lag = 0.35;
    let sum = 0, sz = 0, sx = 0, n = 0, zz = 0, xx = 0;
    for (const a of [-1, -0.5, 0, 0.5, 1]) for (const b of [-1, 1]) {
      const q = S.p.clone().addScaledVector(S.fwd, a * hL).addScaledVector(S.side, b * hB);
      const h = heightAt(q.x, q.z, t - lag, lens.x, lens.z, dShoreAt(q.x, q.z)).y;
      sum += h; sz += h * a * hL; sx += h * b * hB; zz += (a * hL) ** 2; xx += (b * hB) ** 2; n++;
    }
    const heave = sum / n, slopeZ = sz / zz, slopeX = sx / xx;
    const heel = o.speed > 0 ? 2.5 * D2R : 0;
    return { S, heave: heave * 0.9, pitch: -Math.atan(slopeZ) * 0.85, roll: Math.atan(slopeX) * 0.8 + heel };
  }

  /** one frame (call from SetInstance.update): ship pose + cloth, ocean, sky, night FX. Returns nothing; glows() has
   *  this frame's rocket glare. */
  update(fr: SetFrame, look: SeaLook) {
    const waves = look.waves ?? this.o.waves, amp = look.amp ?? this.o.amp ?? 1;
    setSea(waves, amp);
    const t = fr.t, lens = fr.cam.position.clone();
    const po = this.pose(t, lens);
    let ship: [boolean, number, number, number, number, number, number, number, number[] | undefined] = [false, 0, 0, 0, -1, 20, 5.5, 3, undefined];
    if (this.ship) {
      const yaw = Math.atan2(po.S.fwd.x, po.S.fwd.z);
      this.ship.root.position.copy(po.S.p).setY(po.heave);
      this.ship.root.rotation.set(po.pitch, yaw, po.roll, "YXZ");
      this.ship.update(t);
      this.ship.root.updateMatrixWorld(true);
      ship = [true, po.S.p.x, po.S.p.z, po.S.fwd.x, po.S.fwd.z, this.ship.dims.halfL, this.ship.dims.halfB, this.o.speed, this.ship.waterline];
    }
    // the glitter lobe sits in the frame like the reference's: camera-relative (az 0 = straight ahead, el ~9 deg)
    const fw = new THREE.Vector3(); fr.cam.getWorldDirection(fw); fw.setY(0).normalize();
    const az = (look.glitAz ?? 0) * D2R, el = (look.glitEl ?? 9) * D2R;
    const gx = fw.x * Math.cos(az) - fw.z * Math.sin(az), gz = fw.z * Math.cos(az) + fw.x * Math.sin(az);
    const glit = v3(gx * Math.cos(el), Math.sin(el), gz * Math.cos(el)).normalize();
    this.frameArgs = { t, lens, look, glit, waves, amp, ship };
    this.applyOcean();
    const sun = fr.info.sun ?? v3(0.4, 0.6, -0.5).normalize();
    this.sky.update(lens, sun, look.sky, t);
    this.madras?.update(t);
    for (const f of this.fleet) {
      const fo = { at: f.o.at, heading: f.o.heading, speed: f.o.speed ?? 0, tRef: this.o.tRef }, k = f.o.scale ?? 1;
      const fp = f.o.pose ? f.o.pose(t, { waves, amp }) : this.poseOf(fo, f.ship, t, lens, k);
      f.ship.root.position.copy(fp.S.p).setY(fp.heave);
      f.ship.root.rotation.set(fp.pitch, Math.atan2(fp.S.fwd.x, fp.S.fwd.z), fp.roll, "YXZ");
      f.ship.update(t + k * 3.1);
    }
    this.glowsNow = [];
    const night = !!(this.o.night && look.night);
    if (this.fx) this.fx.root.visible = night;
    if (this.fx && this.ship && night && this.o.night) {
      const mz = (this.ship.scuttles ?? []).map((m) => ({ p: m.p.clone().applyMatrix4(this.ship!.root.matrixWorld), n: m.n.clone().transformDirection(this.ship!.root.matrixWorld) }));
      const target = this.o.night.target ? v3(...this.o.night.target) : po.S.p.clone().addScaledVector(po.S.side, 400).add(v3(0, 0, -150));
      for (const g of this.fx.update(t, fr.cam, mz, target, this.o.night)) this.glowsNow.push({ p: [g.p.x, g.p.y, g.p.z], col: [g.col[0] * 0.55, g.col[1] * 0.55, g.col[2] * 0.55], r: g.r });
    }
  }
  /** this frame's glow points (the rocket glare on hull and sails) */
  glows(): GlowPoint[] { return this.glowsNow; }

  /** write this stage's frame into the shared ocean / wave uniforms (update(), and again right before the ocean draws) */
  private applyOcean() {
    const a = this.frameArgs;
    if (!a) return;
    setSea(a.waves, a.amp);
    this.ocean.setShip(...a.ship);
    this.ocean.update(a.t, a.lens, a.look.ocean, a.glit);
  }
}

/** a deterministic roll (rad) for a camera floating at (x, z): the local water slope across the lens's right axis,
 *  for "roll only from the sea swell" (the user's camera rule). k scales it (deck cameras ~1, water-level ~0.5). */
export const swellRoll = (t: number, x: number, z: number, right: [number, number], k = 0.6) => {
  const s = heightAt(x, z, t, x, z, dShoreAt(x, z));
  return Math.atan2(s.nx * right[0] + s.nz * right[1], s.ny) * k;
};
/** palm sources from loaded GLB scenes (the lab's palmSrc): the first mesh, baked to world space */
export const palmSrc = (g: THREE.Object3D): PalmSrc | null => {
  let src: PalmSrc | null = null;
  g.updateMatrixWorld(true);
  g.traverse((o) => {
    const m = o as THREE.Mesh;
    if (src || !m.isMesh) return;
    const geo = m.geometry.clone().applyMatrix4(m.matrixWorld);
    geo.computeBoundingBox();
    const s = m.material as THREE.MeshStandardMaterial;
    const mat = new THREE.MeshLambertMaterial({ map: s.map, color: "#ffffff", side: THREE.DoubleSide });
    src = { geo, mat, h: geo.boundingBox!.max.y - geo.boundingBox!.min.y };
  });
  return src;
};
