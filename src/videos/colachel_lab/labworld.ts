// The colachel look-dev world: sky + toon ocean + Kerala coast + one ship (procedural or a downloaded candidate),
// lit by the engine's LOOK v2 shading (tughlaq shade.ts / env.ts) with a private light preset, and posed per frame as
// a pure function of the frame: the ship sails along its heading and rides the CPU-sampled Gerstner sea.
import * as THREE from "three";
import { TONE, CHAR, GLOW, MAXG, untone, twoTone } from "../tughlaq/shade";
import { lookFrame, registerEnvLook } from "../tughlaq/env";
import { LIGHTS, LOOK, registerLight, lightOf, lookOf } from "../tughlaq/lights";
import type { LightPreset, WorldLook } from "../tughlaq/lights";
import { registerGrade } from "../tughlaq/grade";
import { Sky, SkyLook } from "./sky";
import { Ocean, OCEAN_DAY, OCEAN_STORM, OceanLook, HULL_N } from "./ocean";
import { Coast, PalmSrc } from "./coast";
import { ProcShip, procWaterline, PROC_DIM } from "./ship_proc";
import { GlbShip, GLB_SHIPS, ShipLike } from "./ship_glb";
import { heightAt, setSea, SEA_DAY, SEA_STORM } from "./waves";
import { dShoreAt } from "./shore";
import { ShipV2 } from "./ship_v2";
import { NightFx } from "./fx_night";

export const FPS = 30;
export type LabLight = "day" | "storm";
type C3 = [number, number, number];

// ---------------- light presets (registered once, in this bundle only) ----------------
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
registerLight("colachel_day", DAY, DAY_LOOK);
registerLight("colachel_storm", STORM, STORM_LOOK);
registerEnvLook("colachel_day", { hdri: "field", amb: 1.12, chroma: 0.3, haze: [0.00035, 0, 60, 0.35], hazeStart: 400, shafts: 0, ao: [60, 3.6], soft: 0.25, ink: 1 }, "day");
registerEnvLook("colachel_storm", { hdri: "field", amb: 1.05, spec: 0.8, sunSpec: 0.3, haze: [0.0012, 0, 30, 0.1], hazeStart: 150, shafts: 0, ao: [60, 3.6], soft: 0.3, ink: 1 }, "night");
registerGrade("colachel_day", { ky: [0.02, 0.12, 0.27, 0.54, 0.81, 0.95, 1], sat: [1.04, 1.22, 1.12], tintS: [0.018, 0.0], tintM: [0, 0], tintH: [-0.004, 0.003], vig: [0.12, 0.45] });
registerGrade("colachel_storm", { ky: [0, 0.08, 0.22, 0.5, 0.78, 0.93, 1], sat: [1.05, 1.12, 1.05], tintS: [0.03, -0.006], tintM: [0.006, -0.002], tintH: [-0.01, 0.01], vig: [0.24, 0.38] });
export const LIGHT_NAME: Record<LabLight, string> = { day: "colachel_day", storm: "colachel_storm" };
const SKY: Record<LabLight, SkyLook> = {
  day: { c: DAY_LOOK.sky.c, e: DAY_LOOK.sky.e, cloud: DAY_LOOK.cloud, clouds: 18, sun: "#fff2d0", sunSize: 1.4 },
  storm: { c: STORM_LOOK.sky.c, e: STORM_LOOK.sky.e, cloud: STORM_LOOK.cloud, clouds: 18, sun: "#8090ff", sunSize: 0.8 },
};
const OCEAN: Record<LabLight, OceanLook> = { day: { ...OCEAN_DAY, sky: DAY_LOOK.sky }, storm: { ...OCEAN_STORM, sky: STORM_LOOK.sky } };

// ---------------- shots ----------------
/** k = ship size factor (half length / 20 m): the judging shots scale with it so every candidate is framed alike */
export type ShipPose = { p: THREE.Vector3; fwd: THREE.Vector3; side: THREE.Vector3; k: number };
export type ShotOut = { pos: THREE.Vector3; look: THREE.Vector3; fov: number; roll: number; sunAz: number; sunEl: number; glitAz: number; glitEl: number; cInf: number; focus?: THREE.Vector3; shadowR: number };
const v3 = (x: number, y: number, z: number) => new THREE.Vector3(x, y, z);
/** p + fwd * a + side * b + up * c */
const at = (S: ShipPose, a: number, b: number, c: number) => S.p.clone().addScaledVector(S.fwd, a).addScaledVector(S.side, b).add(v3(0, c, 0));
export const SHOTS: Record<string, (t: number, S: ShipPose) => ShotOut> = {
  /** the opening: behind the starboard quarter, the ship sailing toward the palm coast */
  wide: (t, S) => ({ pos: at(S, -66 + t * 0.6, 38, 11), look: at(S, 2, -3, 14), fov: 50, roll: 0.02, sunAz: 145, sunEl: 36, glitAz: 0, glitEl: 9, cInf: 0, shadowR: 48 }),
  /** low at the water ahead of the port bow, looking up at the bow cutting the waves */
  bow: (t, S) => ({ pos: at(S, 37 - t * 0.25, -11, 1.7), look: at(S, 19, 0, 7.5), fov: 60, roll: -0.04, sunAz: 120, sunEl: 34, glitAz: 25, glitEl: 12, cInf: 9, focus: at(S, 22, 0, 6), shadowR: 30 }),
  /** 3/4 broadside from the starboard bow quarter, a little above the rail */
  broad: (t, S) => ({ pos: at(S, 34 - t * 0.3, 60, 10), look: at(S, -3, 0, 13.5), fov: 46, roll: 0, sunAz: 150, sunEl: 40, glitAz: -30, glitEl: 10, cInf: 0, shadowR: 46 }),
  /** water level beside the hull looking forward along it (the reference's favourite hull shot) */
  hull: (t, S) => ({ pos: at(S, -10 + t * 0.2, 13.5, 1.5), look: at(S, 28, 4.5, 9), fov: 68, roll: 0.05, sunAz: 115, sunEl: 40, glitAz: 0, glitEl: 8, cInf: 0, shadowR: 40 }),
  /** debug: port side from above the rail, and a high three-quarter from the port bow */
  portdbg: (t, S) => ({ pos: at(S, 20, -55, 16), look: at(S, 6, 0, 8), fov: 46, roll: 0, sunAz: 150, sunEl: 40, glitAz: 0, glitEl: 9, cInf: 0, shadowR: 46 }),
  bowdbg: (t, S) => ({ pos: at(S, 48, -22, 24), look: at(S, 16, 0, 6), fov: 46, roll: 0, sunAz: 150, sunEl: 40, glitAz: 0, glitEl: 9, cInf: 0, shadowR: 40 }),
  // ---- v2 review shots (scaled by the ship's size k) ----
  /** bow 3/4 close-up from the starboard bow, a little above the rail */
  bow34: (t, S) => ({ pos: at(S, 44 * S.k - t * 0.2, 13 * S.k, 7 * S.k), look: at(S, 17 * S.k, 0, 6.2 * S.k), fov: 48, roll: -0.03, sunAz: 140, sunEl: 36, glitAz: 0, glitEl: 9, cInf: 0, shadowR: 40 }),
  /** stern 3/4 close-up from the starboard quarter */
  stern34: (t, S) => ({ pos: at(S, -38 * S.k + t * 0.2, 18 * S.k, 8.5 * S.k), look: at(S, -15.5 * S.k, 0, 6.2 * S.k), fov: 48, roll: 0.03, sunAz: 150, sunEl: 38, glitAz: 0, glitEl: 9, cInf: 0, shadowR: 40 }),
  /** broadside, slightly from the bow quarter */
  side: (t, S) => ({ pos: at(S, 10 * S.k - t * 0.3, 68 * S.k, 9 * S.k), look: at(S, 0, 0, 11.5 * S.k), fov: 44, roll: 0, sunAz: 150, sunEl: 40, glitAz: -20, glitEl: 9, cInf: 0, shadowR: 46 }),
  /** wide on the sea toward the coast */
  sea: (t, S) => ({ pos: at(S, -70 * S.k + t * 0.6, 40 * S.k, 12 * S.k), look: at(S, 2 * S.k, -3 * S.k, 14 * S.k), fov: 50, roll: 0.02, sunAz: 145, sunEl: 36, glitAz: 0, glitEl: 9, cInf: 0, shadowR: 48 }),
  /** night rain off the fort: anchored, scuttles toward the lens, rockets arcing over */
  night: (t, S) => ({ pos: at(S, 30 * S.k - t * 0.15, 34 * S.k, 4.2 * S.k), look: at(S, -2 * S.k, 0, 10 * S.k), fov: 54, roll: -0.04, sunAz: 120, sunEl: 32, glitAz: 0, glitEl: 9, cInf: 0, shadowR: 44 }),
  /** debug: straight down on the ship (plan shape), head-on at the bow, dead astern */
  plan: (t, S) => ({ pos: at(S, 0.01, 0, 95 * S.k), look: at(S, 0, 0, 0), fov: 34, roll: 0, sunAz: 150, sunEl: 60, glitAz: 0, glitEl: 9, cInf: 0, shadowR: 46 }),
  front: (t, S) => ({ pos: at(S, 55 * S.k, 0.01, 6 * S.k), look: at(S, 0, 0, 6 * S.k), fov: 30, roll: 0, sunAz: 150, sunEl: 40, glitAz: 0, glitEl: 9, cInf: 0, shadowR: 46 }),
  astern: (t, S) => ({ pos: at(S, -55 * S.k, 0.01, 7 * S.k), look: at(S, 0, 0, 6 * S.k), fov: 30, roll: 0, sunAz: 150, sunEl: 40, glitAz: 0, glitEl: 9, cInf: 0, shadowR: 46 }),
  /** ocean only, toward the coast */
  ocean: (t) => ({ pos: v3(0, 4.2, 120 - t * 1.5), look: v3(0, 0.5, -500), fov: 50, roll: 0, sunAz: 140, sunEl: 36, glitAz: 0, glitEl: 9, cInf: 0, shadowR: 40 }),
};

// ---------------- the world ----------------
export type LabAssets = { palms: THREE.Group[]; ships: Record<string, THREE.Group | null> };
export type LabProps = { ship: string; shot: string; light: LabLight; t0: number };

const palmSrc = (g: THREE.Group): PalmSrc | null => {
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

export class LabWorld {
  readonly root = new THREE.Group();
  private sky = new Sky();
  private ocean = new Ocean();
  private coast: Coast;
  private ship: ShipLike | null = null;
  private hemi = new THREE.HemisphereLight("#d6ebff", "#c9b48a", 0.5);
  private sun = new THREE.DirectionalLight("#fff4e2", 2.9);
  private fog = new THREE.Fog("#cdebfb", 600, 9000);
  private p: LabProps;
  private fx: NightFx | null = null;
  constructor(a: LabAssets, p: LabProps) {
    this.p = p;
    // the night off the fort is an estuary: storm palette, a flattened chop
    setSea(p.light === "storm" ? SEA_STORM : SEA_DAY, p.shot === "night" ? 0.3 : 1);
    if (p.shot === "night") { this.fx = new NightFx(); this.root.add(this.fx.root); }

    const palms = a.palms.map(palmSrc).filter((x): x is PalmSrc => !!x).map((s) => ({ ...s, mat: twoTone(s.mat as THREE.MeshLambertMaterial, 1, { rough: 0.9, wrap: 0.25 }) }));
    this.coast = new Coast(palms);
    this.root.add(this.sky.root, this.ocean.mesh, this.coast.root, this.hemi, this.sun, this.sun.target);
    this.sun.castShadow = true; this.sun.shadow.mapSize.set(4096, 4096);
    if (p.ship === "v2" || p.ship === "v2erebus" || p.ship === "v2indiamanNight") {
      const s = new ShipV2(p.ship === "v2erebus" ? "erebus" : "indiaman", p.shot === "night" ? { sails: "furled", scuttlesOpen: true } : {});
      this.ship = s;
    } else if (p.ship === "proc") {
      const s = new ProcShip();
      this.ship = { root: s.root, dims: { halfL: PROC_DIM.halfL, halfB: PROC_DIM.halfB }, waterline: procWaterline(HULL_N), update: (t) => s.update(t) };
    } else if (a.ships[p.ship] && GLB_SHIPS[p.ship]) {
      this.ship = new GlbShip(a.ships[p.ship]!, GLB_SHIPS[p.ship]);
    }
    if (this.ship) this.root.add(this.ship.root);
    if (p.shot === "night") this.coast.root.visible = false;
  }

  /** ship pose at story time t: sails along -z at 3.2 m/s (about 6 knots), riding the sampled sea */
  private pose(t: number, lens: THREE.Vector3) {
    const anchored = this.p.shot === "night", fwd = v3(0, 0, -1), side = v3(1, 0, 0), speed = anchored ? 0 : 3.2;
    const p = v3(-14, 0, 180).addScaledVector(fwd, speed * t);
    const S: ShipPose = { p, fwd, side, k: this.ship ? this.ship.dims.halfL / 20 : 1 };
    if (!this.ship) return { S, heave: 0, pitch: 0, roll: 0, speed };
    const hL = this.ship.dims.halfL * 0.8, hB = this.ship.dims.halfB * 0.8, lag = 0.35;
    let sum = 0, sz = 0, sx = 0, n = 0, zz = 0, xx = 0;
    for (const a of [-1, -0.5, 0, 0.5, 1]) for (const b of [-1, 1]) {
      const q = p.clone().addScaledVector(fwd, a * hL).addScaledVector(side, b * hB);
      const h = heightAt(q.x, q.z, t - lag, lens.x, lens.z, dShoreAt(q.x, q.z)).y;
      sum += h; sz += h * a * hL; sx += h * b * hB; zz += (a * hL) ** 2; xx += (b * hB) ** 2; n++;
    }
    const heave = sum / n, slopeZ = sz / zz, slopeX = sx / xx;
    return { S, heave: heave * 0.9, pitch: -Math.atan(slopeZ) * 0.85, roll: Math.atan(slopeX) * 0.8 + THREE.MathUtils.degToRad(anchored ? 0 : 2.5), speed };
  }

  /** one frame: pure function of f. Returns the shot (camera already set) */
  update(f: number, cam: THREE.PerspectiveCamera, scene: THREE.Scene): ShotOut {
    const t = (f + this.p.t0) / FPS, lightName = LIGHT_NAME[this.p.light], L = lightOf(lightName), K = lookOf(lightName);
    // the shot needs the ship pose; the pose needs the lens (wave fade): one cheap fixed-point pass
    let po = this.pose(t, v3(0, 0, 180));
    const shotFn = SHOTS[this.p.shot] ?? SHOTS.wide;
    let sh = shotFn(t, po.S);
    po = this.pose(t, sh.pos);
    sh = shotFn(t, po.S);
    cam.position.copy(sh.pos); cam.up.set(0, 1, 0); cam.lookAt(sh.look); cam.rotateZ(sh.roll);
    cam.fov = sh.fov; cam.near = 0.1; cam.far = 30000; cam.updateProjectionMatrix(); cam.updateMatrixWorld();
    // ---- ship ----
    if (this.ship) {
      const yaw = Math.atan2(po.S.fwd.x, po.S.fwd.z);
      this.ship.root.position.copy(po.S.p).setY(po.heave);
      this.ship.root.rotation.set(po.pitch, yaw, po.roll, "YXZ");
      this.ship.root.visible = this.p.shot !== "ocean";
      this.ship.update(t);
      this.ship.root.updateMatrixWorld(true);
      this.ocean.setShip(this.ship.root.visible, po.S.p.x, po.S.p.z, po.S.fwd.x, po.S.fwd.z, this.ship.dims.halfL, this.ship.dims.halfB, po.speed, this.ship.waterline);
    } else this.ocean.setShip(false);
    // ---- sun: camera-relative azimuth (0 = ahead, + = screen right, 180 = behind), frozen per shot ----
    const fw = sh.look.clone().sub(sh.pos).setY(0).normalize();
    const dirAt = (az: number, el: number) => {
      const a = THREE.MathUtils.degToRad(az), e = THREE.MathUtils.degToRad(el);
      const hx = fw.x * Math.cos(a) - fw.z * Math.sin(a), hz = fw.z * Math.cos(a) + fw.x * Math.sin(a);
      return v3(hx * Math.cos(e), Math.sin(e), hz * Math.cos(e)).normalize();
    };
    const sunDir = dirAt(sh.sunAz, sh.sunEl), glitDir = dirAt(sh.glitAz, sh.glitEl);
    // ---- light rig + shading uniforms (as tughlaq world.ts) ----
    this.hemi.color.set(L.sky); this.hemi.groundColor.set(L.ground); this.hemi.intensity = L.hemiI;
    this.sun.color.set(L.sunCol); this.sun.intensity = L.sunI;
    const focus = this.ship && this.p.shot !== "ocean" ? po.S.p.clone().setY(8) : sh.look.clone();
    const Rr = sh.shadowR;
    this.sun.position.copy(focus).addScaledVector(sunDir, 220); this.sun.target.position.copy(focus);
    const sc = this.sun.shadow.camera;
    sc.left = -Rr; sc.right = Rr; sc.top = Rr; sc.bottom = -Rr; sc.near = 20; sc.far = 480; sc.updateProjectionMatrix();
    this.sun.shadow.bias = L.bias; this.sun.shadow.normalBias = L.normalBias * (Rr / 12);
    TONE.uLitCol.value.set(...L.lit); TONE.uShadeCol.value.set(...L.shade); TONE.uShadeLift.value.set(...L.lift);
    TONE.uLambert.value = L.lambert; TONE.uSideK.value = L.sideK; TONE.uTerm.value = L.term; TONE.uBounce.value.set(...(K.bounce as C3)); TONE.uSat.value = K.sat;
    CHAR.uCharTint.value.set(...L.charTint); CHAR.uCharShade.value = L.charShade; CHAR.uGrad.value = L.charGrad;
    GLOW.uGlowN.value = 0;
    // night: rain + rockets from the scuttles; their glare lights the world through the engine's GLOW points
    if (this.fx) {
      const mz = (this.ship?.scuttles ?? []).map((m) => ({ p: m.p.clone().applyMatrix4(this.ship!.root.matrixWorld), n: m.n.clone().transformDirection(this.ship!.root.matrixWorld) }));
      const target = (this.ship ? po.S.p.clone() : v3(0, 0, 0)).addScaledVector(po.S.side, 400).add(v3(0, 0, -150));
      const glows = this.fx.update(t, cam, mz, target);
      const n = Math.min(MAXG, glows.length);
      for (let i = 0; i < n; i++) {
        GLOW.uGlowPos.value[i].copy(glows[i].p).applyMatrix4(cam.matrixWorldInverse);
        GLOW.uGlowCol.value[i].set(...glows[i].col).multiplyScalar(0.55);
        GLOW.uGlowR.value[i] = glows[i].r;
      }
      GLOW.uGlowN.value = n;
    }
    untone(L.fog, this.fog.color); this.fog.near = L.fogNear; this.fog.far = L.fogFar;
    scene.fog = this.fog; scene.background = null;
    lookFrame({ scene, light: lightName, L, dimK: 1, sun: this.sun, sunDir, shadowR: Rr });
    // ---- sky, ocean ----
    this.sky.update(cam.position, sunDir, SKY[this.p.light], t);
    this.ocean.update(t, cam.position, OCEAN[this.p.light], glitDir);
    return sh;
  }
}
