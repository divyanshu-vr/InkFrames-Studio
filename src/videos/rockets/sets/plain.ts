// THE POLLILUR PLAIN, 9-10 Sep 1780 (owner SETS-PLAIN): ONE big set, three lights (morning, night, dawn). Shots 1-10
// and 18. Research: shorts/rockets/research/VISUAL_REFS.md §2-3 (terrain, palettes, the India signals, the square),
// refs/india_signal (Hunter's Conjeeveram camp is_01, the gopurams is_02-04, palmyras is_10-11, Pullalur today is_09),
// refs/pollilur_mural (pm_01a square / tumbril / palanquin / guns, pm_01b elephants / parasols / drums, pm_08b disc
// standards), refs/british_1780.
// Layout (plain_kit.ts; -z = SOUTH toward Kanchipuram, +x = WEST):
//   the Mysore army's camp (north, z 18..62): the hook's rocket man under his palmyra, columns of scarlet rocket men,
//     Hyder's elephant spot, set-owned elephants (crimson parasol, kettledrums, disc standard), kettledrum camels,
//     Hyder's white shamiana, disc standards, stacks of pennanted rocket staffs, rocket carts with white bullocks,
//     powder kegs, hearths with smoke;
//   the paddy between (z -28..12): young rice over water, flooded plots, bunds, euphorbia hedges, egrets;
//   the British camp (z -34..-82), composed like Hunter's Conjeeveram view: ridge and bell tents, the parked guns,
//     the officers' tea and cook-fire, the Union colours (1707), camp followers' fire, blue signal flares at night;
//   the Kanchipuram road through the BANYAN AVENUE past the village of Pullalur and its shrine (striped wall);
//   the RISE south-west of Pullalur with the British SQUARE (10 Sep): red coats + Madras sepoys two deep, two blue
//     TUMBRILS (they blow on "blow"), two round-shot pyramids, four field guns, Baillie's green palanquin, colours;
//     the nullah on its east; the irrigation tank and its palmyra bund to the north-west;
//   the horizon: the GOPURAMS of Kanchipuram (south), the painted Tamil band all round, monsoon cumulus.
// Every VIEW / MARK / POINT name of the stand-in is kept (the contract); more are added (see the lists below).
import * as THREE from "three";
import { getInputProps } from "remotion";
import * as animalsM from "../animals";
import { Batch, lam, roundBox } from "../build";
import { NOINK } from "../ink";
import { atIn } from "../timing";
import { waterMaterial } from "../water";
import type { SetModule, SetInstance, SetCtx, SetFrame, V3, View, GlowPoint } from "./types";
import { blockerTest, Frame } from "./arch";
import { standIns } from "./standins";
import { tree, palm } from "./nature";
import { zebu, smokePlume } from "./villagelife";
import { soaringBirds } from "./backdrop";
import { haystack } from "./villagekit";
import {
  TAU, U, V, TRS, rng, hash, sstep, H, on, ARMY, RM_XZ, RM_PALM, ELE_XZ, HOWDAH_Y, CAMP, VILLAGE, SHRINE, RISE, ROAD, NULLAH, TANK, BUND, GOPURAMS, PLOTS,
  STAMPS, polyAt, polyLen, roadS, distPoly, riseK, tankK, groundMat, terrainGeo, farGroundGeo, bundMat, cached,
} from "./plain_kit";
import { Palmyras, Hedges, Tufts, banyan } from "./plain_flora";
import { gopuram, shrine, tamilHouse, stripedWallMat } from "./plain_temple";
import {
  Ropes, ridgeTent, bellTent, fieldGun, tumbril, tumbrilWreck, shotPyramid, buildShots, palanquin, Flag, colourTex, teaTable, cookFire, pileArms, drum, cask, sacks,
  shamiana, discStandard, staffStack, rocketCart, hearth, pots, PM, tumbrilAnchors, gunMuzzle, rocketStaff,
} from "./plain_camp";
import { elephant, camel, egret, soldier } from "./plain_life";
import type { Soldier } from "./plain_life";
import { TamilBand, Cumulus } from "./plain_back";

// =====================================================================================================================
// MARKS / POINTS (module scope: published before the set is built)
// =====================================================================================================================
const RM = on(RM_XZ[0], RM_XZ[1]);
const ELE = on(ELE_XZ[0], ELE_XZ[1]);
const SQ = on(RISE.x, RISE.z);
const sq = (dx: number, dz: number, dy = 0): V3 => on(SQ[0] + dx, SQ[2] + dz, dy);
/** the square: a ring of red coats + sepoys round this oblong (half sizes) on the rise */
const SQX = 13, SQZ = 11;
/** inside the square: the two tumbrils, the palanquin (door to +z), the round-shot */
const TUM1 = { x: RISE.x - 1.6, z: RISE.z + 1.8, yaw: 0.25 }, TUM2 = { x: RISE.x + 1.8, z: RISE.z + 3.3, yaw: -0.18 };
const PALQ = { x: RISE.x + 4.2, z: RISE.z - 4.2, yaw: 0 };
const PALQ_SEAT: V3 = on(PALQ.x, PALQ.z + 0.05, 0.68);
/** the camp: the doubters' spot at the north edge, the officers' cook-fire and tea table */
const FIRE_XZ: [number, number] = [-20, -44.6];

export const MARKS: Record<string, V3> = {
  /** 1-2: the hook's rocket man (his hands at the tube, under the palmyra) and the file of rocket men behind him */
  rocketMan: RM,
  column1: on(-2.4, 58.2), column2: on(-1.2, 56.4), column3: on(0.0, 54.6), column4: on(1.2, 52.8), column5: on(2.4, 51.0), column6: on(3.6, 49.2),
  /** 3-4: the two doubters at the camp's north edge (tents and the gopurams behind them) */
  highlander: on(-17.2, -36.6), officer: on(-15.4, -37.2),
  /** 6: the same two by the officers' night cook-fire (POINTS.cookFire) */
  highlanderNight: on(-21.0, -42.9), officerNight: on(-19.0, -43.2),
  /** 5 / 18: Hyder SEATED in the howdah of his elephant (POINTS.elephant; y = the howdah seat, 3.1 m up) */
  hyder: [ELE[0], ELE[1] + HOWDAH_Y, ELE[2]],
  /** the mahout on foot at the elephant's head (the elephant faces east, -x); the parasol bearer standing in the howdah */
  mahout: on(ELE[0] - 2.7, ELE[2] + 1.1), parasol: [ELE[0] + 0.6, ELE[1] + HOWDAH_Y - 0.12, ELE[2] - 0.15],
  /** 5: rocket men touching slow-match to fuses behind Hyder */
  launcher1: on(13.6, 51.2), launcher2: on(15.6, 50.6), launcher3: on(17.6, 51.4),
  /** 10: Baillie SITTING in his palanquin (y = the seat), the four bearers at the poles' ends */
  baillie: PALQ_SEAT, bearer1: on(PALQ.x - 3.2, PALQ.z + 0.3), bearer2: on(PALQ.x + 3.2, PALQ.z + 0.3), bearer3: on(PALQ.x - 3.4, PALQ.z - 0.5), bearer4: on(PALQ.x + 3.4, PALQ.z - 0.5),
  /** 7-10: the Highlander inside the square (cheers the wrong army at dawn; "Wait, what?") */
  highlander2: sq(1.5, -1.9),
  /** 7-10: eight soldiers of the square's ranks the scenes act (east face toward the attack, north face, south face) */
  square1: sq(-SQX, 6), square2: sq(-SQX, 0.5), square3: sq(-SQX, -5.5), square4: sq(-7, SQZ), square5: sq(-0.5, SQZ), square6: sq(6.5, SQZ), square7: sq(-6.5, -SQZ), square8: sq(5.5, -SQZ),
};

/** a gopuram's crown top (world) */
const gopTop = (i: number): V3 => { const g = GOPURAMS[i]; return [g.x, g.h + 1, g.z]; };
export const POINTS: Record<string, V3> = {
  /** the hook's iron tube on the sword (his hands) */
  hookTube: [RM[0], RM[1] + 1.0, RM[2]],
  /** Hyder's elephant (feet centre; it faces east, -x) and the set's own elephants (parasol, drums, disc standard) */
  elephant: ELE, elephant2: on(-0.6, 33.5), drumElephant: on(-9, 25.5), standardElephant: on(25, 31),
  camel1: on(-19.5, 30.5), camel2: on(-23, 34),
  /** the officers' night cook-fire (and their tea table), the camp followers' fire */
  cookFire: on(FIRE_XZ[0], FIRE_XZ[1], 0.15), teaTable: on(-13.2, -40.6, 0.78), followersFire: on(-5.2, -41.8, 0.15),
  /** the square: centre, the two tumbrils (ground under the box; *Body = box centre for blasts), the palanquin seat */
  squareCentre: SQ, tumbril1: on(TUM1.x, TUM1.z), tumbril2: on(TUM2.x, TUM2.z), palanquin: PALQ_SEAT,
  /** the Mysore launch line on 10 Sep (east of the nullah), the ground-skip start, the camp the night rockets hit */
  launchA: on(33, -176, 0.6), launchB: on(37.5, -128, 0.6), skipStart: on(42, -150), campTarget: on(-14, -50),
  /** 6: the first night's rockets come from the Mysore side, north of the camp across the paddy */
  nightLaunchA: on(-34, 6, 0.6), nightLaunchB: on(12, 10, 0.6),
  /** the Kanchipuram rajagopuram's crown (the main tower on the south horizon) */
  gopuram: gopTop(0), gopuram2: gopTop(1), gopuram3: gopTop(2),
  /** places */
  shamiana: on(27, 66), shrine: on(SHRINE[0], SHRINE[1]), village: on(VILLAGE.x, VILLAGE.z), tank: [TANK.x, TANK.y, TANK.z], rise: SQ,
  avenueN: on(4, -64), avenueS: on(6, -140), campCentre: on(CAMP.x, CAMP.z), army: on(ARMY.x, ARMY.z),
};
/** the square's four field guns (dx, dz from the centre, yaw: muzzles outward) */
const SQ_GUNS: [number, number, number][] = [[-SQX + 1.5, SQZ - 2, -Math.PI / 2 - 0.5], [-SQX + 1.5, -SQZ + 2, -Math.PI / 2 + 0.5], [SQX - 1.5, SQZ - 2, Math.PI / 2 + 0.4], [SQX - 1.5, -SQZ + 2, Math.PI / 2 - 0.4]];
{
  // debris anchors of the two tumbrils (FX-ROCKETS' blast: lid, body, wheels) and the guns' muzzles (cannon fire)
  const a1 = tumbrilAnchors(TUM1.x, H(TUM1.x, TUM1.z), TUM1.z, TUM1.yaw), a2 = tumbrilAnchors(TUM2.x, H(TUM2.x, TUM2.z), TUM2.z, TUM2.yaw);
  const t = (v: THREE.Vector3): V3 => [v.x, v.y, v.z];
  Object.assign(POINTS, {
    tumbril1Body: t(a1.body), tumbril1Lid: t(a1.lid), tumbril1WheelA: t(a1.wheelA), tumbril1WheelB: t(a1.wheelB),
    tumbril2Body: t(a2.body), tumbril2Lid: t(a2.lid), tumbril2WheelA: t(a2.wheelA), tumbril2WheelB: t(a2.wheelB),
  });
  SQ_GUNS.forEach(([dx, dz, yaw], i) => { const x = SQ[0] + dx, z = SQ[2] + dz; POINTS[`gun${i + 1}`] = t(gunMuzzle(x, H(x, z), z, yaw)); });
}

// =====================================================================================================================
// VIEWS
// =====================================================================================================================
const toward = (v: View, k: number, over: Partial<View> = {}): View => ({ ...v, pos: [v.look[0] + (v.pos[0] - v.look[0]) * k, v.look[1] + (v.pos[1] - v.look[1]) * k, v.look[2] + (v.pos[2] - v.look[2]) * k], ...over });
/** a close-up on a character's face: eyes at `eyesAt` of the frame height (captions sit at 70.5 %) */
const face = (m: V3, eyeY: number, from: [number, number], d = 2.3, fov = 36, eyesAt = 0.38): View => {
  const L = Math.hypot(from[0], from[1]) || 1, ux = from[0] / L, uz = from[1] / L, eye: V3 = [m[0], m[1] + eyeY, m[2]];
  const drop = 2 * (0.5 - eyesAt) * d * Math.tan((fov * Math.PI) / 360);
  return { pos: [eye[0] + ux * d, eye[1], eye[2] + uz * d], look: [eye[0], eye[1] - drop, eye[2]], fov };
};
const CAMP_PAIR: View = { pos: [-15.7, MARKS.highlander[1] + 1.62, -30.0], look: [-16.4, MARKS.highlander[1] + 1.3, -37.0], fov: 40 };
export const VIEWS: Record<string, View> = {
  /** 1: MACRO on the rocket man's hands at the tube (lens low beside him, looking south past the column) */
  hook_macro: { pos: [RM[0] - 0.55, RM[1] + 1.12, RM[2] + 1.45], look: [RM[0] + 0.05, RM[1] + 0.98, RM[2]], fov: 34 },
  /** 1: the end of the pull-back and rise: the rocket man under his palmyra, the scarlet file, the elephants with the
   *  crimson parasol, the plain, the British camp and the gopurams on the horizon */
  hook_rise: { pos: [-1.0, RM[1] + 5.8, 80], look: [3.2, 2.4, 38], fov: 46 },
  /** 2: high over the plain: the Mysore army below, the paddy, the British camp, the avenue, the gopurams */
  plain_high: { pos: [-14, 25, 104], look: [-4, 0, -18], fov: 50 },
  /** 3: the two doubters at the camp's edge, Hunter's composition (tents, parked guns, tree line, gopurams) */
  camp_pair: CAMP_PAIR,
  /** 4: near-hold on the laughing faces */
  camp_faces: toward(CAMP_PAIR, 0.6, { fov: 40 }),
  /** 3: the spyglass view: "a thousand flagpoles" (the Mysore columns with their pennanted staffs, telephoto) */
  spyglass: { pos: [-16.6, MARKS.highlander[1] + 1.75, -36.2], look: [-3, 2.6, 30], fov: 15 },
  /** 5: Hyder in the howdah (medium), the rocket men lighting behind him, the shamiana and standards beyond */
  hyder: { pos: [ELE[0] - 5.2, ELE[1] + 5.0, ELE[2] - 6.4], look: [ELE[0] + 0.3, ELE[1] + 4.1, ELE[2] + 0.4], fov: 38 },
  /** 5 / 18: Hyder's face */
  hyder_cu: face(MARKS.hyder, 0.7, [-0.68, -0.73], 3.0, 36),
  /** 6: low by the night cook-fire, the two doubters, the camp's tents behind them */
  camp_night: { pos: [-20.1, MARKS.highlanderNight[1] + 1.4, -36.4], look: [-20.0, MARKS.highlanderNight[1] + 1.1, -43.4], fov: 44 },
  /** 7: dawn: the square forming on the rise, looking east into the sunrise over the nullah and the palmyras */
  square_dawn: { pos: [SQ[0] + 25, SQ[1] + 2.1, SQ[2] + 8], look: [SQ[0] - 10, SQ[1] + 2.3, SQ[2] - 3], fov: 46 },
  /** 8: the ride-along start: behind the Mysore launch line, looking west at the square on the rise */
  battle_follow: { pos: [21, H(21, -147) + 3.0, -147], look: [72, SQ[1] + 0.6, -151], fov: 46 },
  battle_wide: { pos: [29, 10, -125], look: [78, 3, -153], fov: 52 },
  /** 9: inside the square, steady on the two tumbrils (the gopurams far beyond the south face) */
  carts: { pos: [SQ[0] + 1.2, SQ[1] + 4.6, SQ[2] + 15.5], look: [SQ[0] + 0.2, SQ[1] + 0.9, SQ[2] + 2.4], fov: 40 },
  /** 10: Baillie in the green palanquin (through its open door) */
  palanquin: { pos: [PALQ.x + 0.5, PALQ_SEAT[1] + 1.15, PALQ.z + 6.9], look: [PALQ.x, PALQ_SEAT[1] + 0.75, PALQ.z], fov: 40 },
  /** 10: the Highlander's face for "Wait, what?" */
  highlander_cu: face(MARKS.highlander2, 1.44, [0.42, 0.91], 2.1, 38),
  // ---- extra framings (free to use) ----
  /** the gopurams on a telephoto from the plain (the "15 km" read) */
  gopuram_tele: { pos: [-6, 6, 40], look: [-30, 40, -668], fov: 12 },
  /** the British camp wide, from the plain north of it */
  camp_wide: { pos: [-6, 6.5, -18], look: [-18, 1, -58], fov: 50 },
  /** the banyan avenue down the road toward Pullalur */
  avenue: { pos: [3.2, 1.8, -58], look: [6, 2.4, -110], fov: 46 },
  /** the village of Pullalur and its shrine from the road */
  village: { pos: [-7, 2.6, -68], look: [24, 4, -95], fov: 46 },
  /** the square on the rise, wide from the north-west */
  square_wide: { pos: [SQ[0] + 26, SQ[1] + 9, SQ[2] + 36], look: [SQ[0] - 2, SQ[1], SQ[2] - 2], fov: 50 },
  /** the Mysore camp: Hyder's shamiana, standards, elephants */
  army_wide: { pos: [-2, 5.5, 4], look: [6, 2, 46], fov: 50 },
};

// =====================================================================================================================
// ground stamps (painted into the layout map before the ground is built)
// =====================================================================================================================
STAMPS.push(
  { x: CAMP.x, z: CAMP.z + 2, r: 30, ch: 0, k: 0.55, sx: 1.3 },                     // the camp: trodden earth
  { x: -16, z: -40, r: 9, ch: 0, k: 0.85, sx: 1.4 },                                 // the officers' patch
  { x: ARMY.x + 4, z: ARMY.z + 4, r: 34, ch: 0, k: 0.5, sx: 1.4 },                   // the army camp ground
  { x: 26, z: 63, r: 10, ch: 0, k: 0.8, sx: 1.2 },                                   // before the shamiana
  { x: VILLAGE.x, z: VILLAGE.z, r: 20, ch: 0, k: 0.75, sx: 1.3 },                    // the village ground
  { x: SHRINE[0], z: SHRINE[1], r: 9, ch: 0, k: 0.9 },
  { x: FIRE_XZ[0], z: FIRE_XZ[1], r: 2.4, ch: 2, k: 0.8 },                           // fire scars (mud / ash)
  { x: -5.2, z: -41.8, r: 2.2, ch: 2, k: 0.8 },
  { x: 2, z: -10, r: 3.5, ch: 2, k: 0.9, sx: 1.8, rot: 0.2 },                         // puddles on the road
  { x: -1.6, z: 18, r: 2.6, ch: 2, k: 0.85, sx: 2 }, { x: 5.5, z: -122, r: 2.8, ch: 2, k: 0.85, sx: 1.7 },
);

// =====================================================================================================================
// build
// =====================================================================================================================
type Item = { x: number; z: number };
const build = (ctx: SetCtx): SetInstance => {
  const root = new THREE.Group(), b = new Batch(), dyn = new THREE.Group(), lifeG = new THREE.Group();
  root.add(dyn, lifeG);
  const blocks = blockerTest(ctx.rays);
  const free = (x: number, z: number, rad: number, h: number, y0 = 0) => !blocks(x - rad, x + rad, y0, y0 + h, z - rad, z + rad, true);
  const r = rng(1780);
  const ropes = new Ropes(), palms = new Palmyras(), hedges = new Hedges(), tufts = new Tufts(), shots: THREE.Matrix4[] = [];
  const Hf = (x: number, z: number) => H(x, z);

  // ---------------- ground, water ----------------
  const ground = new THREE.Mesh(terrainGeo(), groundMat());
  ground.receiveShadow = true; ground.matrixAutoUpdate = false;
  root.add(ground);
  const far = new THREE.Mesh(farGroundGeo(), groundMat());
  far.receiveShadow = true; far.matrixAutoUpdate = false;
  root.add(far);
  const water = waterMaterial(1, 0.05);
  // the tank
  const tg = new THREE.PlaneGeometry(TANK.rx * 2.5, TANK.rz * 2.5, 1, 1).rotateX(-Math.PI / 2);
  const tank = new THREE.Mesh(tg, water); tank.position.set(TANK.x, TANK.y, TANK.z); tank.receiveShadow = true; root.add(tank);
  // flooded plots and puddles (the stylised water of the light)
  for (const p of PLOTS) if (p[4] === "flood") {
    const g = new THREE.PlaneGeometry(p[1] - p[0] - 0.3, p[3] - p[2] - 0.3).rotateX(-Math.PI / 2);
    const m = new THREE.Mesh(g, water); m.position.set((p[0] + p[1]) / 2, -0.035, (p[2] + p[3]) / 2); m.receiveShadow = true; root.add(m);
  }
  for (const s of STAMPS) if (s.ch === 2 && s.r < 4 && Math.abs(s.x - FIRE_XZ[0]) + Math.abs(s.z - FIRE_XZ[1]) > 1 && Math.abs(s.x + 5.2) + Math.abs(s.z + 41.8) > 1) {
    const g = cached("plPuddle", () => { const sh = new THREE.Shape(); for (let i = 0; i <= 24; i++) { const a = (i / 24) * TAU, rr = 1 + 0.18 * Math.sin(a * 3 + 1) + 0.1 * Math.sin(a * 5); (i ? sh.lineTo : sh.moveTo).call(sh, Math.cos(a) * rr, Math.sin(a) * rr); } return new THREE.ShapeGeometry(sh).rotateX(-Math.PI / 2); });
    const m = new THREE.Mesh(g, water); m.position.set(s.x, H(s.x, s.z) + 0.03, s.z); m.rotation.y = s.rot ?? 0; m.scale.set(s.r * 0.55 * (s.sx ?? 1), 1, s.r * 0.55); root.add(m);
  }
  // the nullah's trickle along its bed
  {
    const L = polyLen(NULLAH), n = Math.round(L / 2), pos: number[] = [], idx: number[] = [];
    for (let i = 0; i <= n; i++) {
      const p = polyAt(NULLAH, (i / n) * L), nx = -p.tz, nz = p.tx, w = 1.3 + 0.4 * Math.sin(i * 0.7);
      const y = H(p.x, p.z) + 0.16;
      pos.push(p.x + nx * w, y, p.z + nz * w, p.x - nx * w, y, p.z - nz * w);
      if (i < n) { const a = i * 2; idx.push(a, a + 2, a + 1, a + 1, a + 2, a + 3); }
    }
    const g = new THREE.BufferGeometry(); g.setAttribute("position", new THREE.Float32BufferAttribute(pos, 3)); g.setIndex(idx); g.computeVertexNormals();
    const m = new THREE.Mesh(g, water); m.receiveShadow = true; root.add(m);
  }
  // bunds round the paddy plots near the cameras (raised earth strips with grass)
  const bm = bundMat(), bg = cached("plBundG", () => roundBox([-0.5, 0, -0.32], [0.5, 0.34, 0.32], 0.14, 1.2));
  const bund = (x0: number, z0: number, x1: number, z1: number) => {
    const L = Math.hypot(x1 - x0, z1 - z0), a = Math.atan2(x1 - x0, z1 - z0), n = Math.max(1, Math.round(L / 6));
    for (let i = 0; i < n; i++) {
      const t0 = i / n, t1 = (i + 1) / n, xa = x0 + (x1 - x0) * t0, za = z0 + (z1 - z0) * t0, xb = x0 + (x1 - x0) * t1, zb = z0 + (z1 - z0) * t1;
      const xm = (xa + xb) / 2, zm = (za + zb) / 2, y = Math.min(H(xa, za), H(xb, zb), H(xm, zm)) - 0.08;
      b.add(bg, bm, new THREE.Matrix4().compose(V(xm, y, zm), new THREE.Quaternion().setFromAxisAngle(V(0, 1, 0), a + Math.PI / 2), V(L / n + 0.3, 1, 1)));
    }
  };
  for (const p of PLOTS) {
    if (Math.hypot((p[0] + p[1]) / 2 - 0, (p[2] + p[3]) / 2 + 20) > 260) continue;
    bund(p[0] - 0.3, p[2] - 0.3, p[1] + 0.3, p[2] - 0.3); bund(p[0] - 0.3, p[3] + 0.3, p[1] + 0.3, p[3] + 0.3);
    bund(p[0] - 0.3, p[2] - 0.3, p[0] - 0.3, p[3] + 0.3); bund(p[1] + 0.3, p[2] - 0.3, p[1] + 0.3, p[3] + 0.3);
  }
  // young rice in the plots nearest the cameras (instanced tufts in rows)
  for (const p of PLOTS) {
    if (p[4] !== "rice") continue;
    const cx = (p[0] + p[1]) / 2, cz = (p[2] + p[3]) / 2;
    if (Math.hypot(cx, cz - 10) > 75) continue;
    for (let x = p[0] + 0.4; x < p[1] - 0.3; x += 0.42) for (let z = p[2] + 0.4; z < p[3] - 0.3; z += 0.5)
      tufts.add("rice", x + U(r, -0.06, 0.06), -0.07, z + U(r, -0.06, 0.06), U(r, 0.4, 0.55), r() * TAU, U(r, 0.55, 0.8));
  }

  // ---------------- the horizon: gopurams, the town at their feet, the band, the clouds ----------------
  GOPURAMS.forEach((g, i) => gopuram(b, g, i + 1));
  const town = new Batch(), r2 = rng(99);
  for (const g of GOPURAMS) { // the striped temple compound walls and mandapas at the gopurams' feet, houses and trees round them
    const wl = stripedWallMat(), L = g.w * 2.8, wg = roundBox([-L / 2, 0, -0.6], [L / 2, 6, 0.6], 0.15, 0);
    const uv = wg.attributes.uv as THREE.BufferAttribute, pp = wg.attributes.position as THREE.BufferAttribute;
    for (let i = 0; i < uv.count; i++) uv.setXY(i, (pp.getX(i) + L / 2) / 4, pp.getY(i) / 6);
    for (const sx of [-1, 1]) town.add(wg, wl, new THREE.Matrix4().makeTranslation(g.x + sx * (L / 2 + g.w * 0.5 + 0.5), 0, g.z + g.d * 0.55));
    town.add(roundBox([g.x - g.w * 0.9, 0, g.z - g.d * 2.6], [g.x + g.w * 0.9, 7.5, g.z - g.d * 1.2], 0.2, 4), PM.cream());
    for (let k = 0; k < 6; k++) { const x = g.x + U(r2, -g.w * 2.5, g.w * 2.5), z = g.z + U(r2, 18, 60), w = U(r2, 8, 16); town.add(roundBox([x - w / 2, 0, z - 4], [x + w / 2, U(r2, 4, 7), z + 4], 0.2, 4), lam("plTownWall" + (k % 2), () => ({ color: k % 2 ? "#c9a27a" : "#d8c8a8" }), { rough: 0.95 })); }
  }
  for (let i = 0; i < 70; i++) {
    const x = U(r2, -260, 200), z = U(r2, -760, -600);
    if (GOPURAMS.some((g) => Math.abs(x - g.x) < g.w * 0.9 && Math.abs(z - g.z) < g.d * 1.6)) continue;
    tree(town, i % 3 ? "mango" : "neem", x, z, U(r2, 12, 22), 400 + i, 0, 2);
  }
  for (let i = 0; i < 46; i++) { const x = U(r2, -320, 260), z = U(r2, -780, -560); palms.add(x, 0, z, U(r2, 13, 19), 600 + i, { q: 1 }); }
  town.build(root);
  const band = new TamilBand([20, 0, -40], 1040, -3, 74, 5, 8, 2048, []);
  root.add(band.group);
  const clouds = new Cumulus([20, 0, -40], 16, 9);
  root.add(clouds.group);

  // ---------------- palmyras: the dominant tree ----------------
  const pal = (x: number, z: number, h: number, seed: number, q: 0 | 1 = 0, check = true) => {
    if (check && !free(x, z, 1.6, h + 1.5)) return;
    palms.add(x, H(x, z), z, h, seed, { q });
  };
  pal(RM_PALM[0], RM_PALM[1], 14.5, 1, 0, false);                                     // the hook's palmyra
  // along the tank bund (the classic Tamil line of palmyras on an eri bund)
  { const L = polyLen(BUND); for (let s = 4; s < L; s += U(r, 7, 12)) { const p = polyAt(BUND, s); pal(p.x + U(r, -1.5, 1.5), p.z + U(r, -1.5, 1.5), U(r, 13, 18), 20 + Math.round(s)); } }
  // scattered over the plain, denser in groups (near: full, far: light)
  for (let i = 0; i < 420; i++) {
    const a = r() * TAU, d = 30 + Math.pow(r(), 0.7) * 430, x = 10 + Math.cos(a) * d, z = -40 + Math.sin(a) * d * 0.9;
    if (distPoly(x, z, ROAD) < 6 || tankK(x, z) < 1.05 || riseK(x, z) > 0.02 || distPoly(x, z, NULLAH) < 7) continue;
    if (Math.hypot(x - CAMP.x, z - CAMP.z) < 36 || Math.hypot(x - ARMY.x, z - ARMY.z) < 30 || Math.hypot(x - VILLAGE.x, z - VILLAGE.z) < 16) continue;
    if (PLOTS.some((p) => x > p[0] - 0.5 && x < p[1] + 0.5 && z > p[2] - 0.5 && z < p[3] + 0.5)) continue;
    const n = r() < 0.4 ? 2 + Math.floor(r() * 3) : 1;
    for (let k = 0; k < n; k++) pal(x + U(r, -6, 6) * (k ? 1 : 0), z + U(r, -6, 6) * (k ? 1 : 0), U(r, 11, 18), 100 + i * 7 + k, d > 190 ? 1 : 0);
  }
  // framing palmyras placed by hand: round the army, the camp, the rise's eastern skyline (dawn), the village
  for (const [x, z, h] of [[-22, 64, 15], [30, 67, 16], [-36, 30, 13], [44, 26, 15], [-14, 16, 12], [18, 15, 14], [-30, -30, 13], [12, -28, 15], [-52, -40, 16], [24, -44, 14],
    [-60, -70, 15], [-44, -92, 17], [26, -60, 13], [54, -70, 15], [-6, -186, 14], [16, -196, 16], [-30, -150, 15], [-24, -170, 13], [-40, -130, 17], [-50, -180, 14],
    [22, -118, 14], [44, -86, 15], [48, -112, 13], [118, -132, 15], [124, -160, 17], [112, -190, 14], [96, -108, 16]] as [number, number, number][]) pal(x, z, h, Math.round(x * 13 + z * 7));

  // ---------------- banyan avenue, village trees, groves ----------------
  const tb = (kind: "banyan" | "mango" | "neem" | "pipal" | "babul", x: number, z: number, h: number, seed: number, q = 0, check = true) => {
    if (check && !free(x, z, h * 0.35, h)) return;
    tree(b, kind, x, z, h, seed, H(x, z) - 0.05, q);
  };
  { const s0 = roadS(-62), s1 = roadS(-148); let i = 0; for (let s = s0; s < s1; s += U(r, 11, 15), i++) { const p = polyAt(ROAD, s); for (const side of [-1, 1]) { const x = p.x + side * (-p.tz) * U(r, 7.5, 9.5), z = p.z + side * p.tx * U(r, 7.5, 9.5), h = U(r, 10, 12.5); if (free(x, z, 1.2, h) && !blocks(x - h * 0.78, x + h * 0.78, h * 0.32, h * 1.05, z - h * 0.78, z + h * 0.78, true)) banyan(b, x, H(x, z) - 0.05, z, h, 50 + i * 2 + (side > 0 ? 1 : 0), 0, (rx, rz) => distPoly(rx, rz, ROAD) > 4.5); } } }
  for (const [k, x, z, h] of [["pipal", 12, -80, 15], ["neem", 46, -88, 11], ["mango", 50, -104, 10], ["neem", 22, -112, 10], ["mango", -46, -60, 11], ["neem", -48, -34, 10], ["mango", 34, 40, 11], ["neem", -30, 60, 10],
    ["babul", 60, -128, 7], ["babul", 104, -176, 7], ["babul", 64, -190, 6], ["mango", -70, -12, 12], ["mango", 70, -12, 11], ["neem", 108, -120, 10]] as ["mango" | "neem" | "pipal" | "babul", number, number, number][]) tb(k, x, z, h, Math.round(x * 3 - z));
  for (let i = 0; i < 40; i++) { const a = r() * TAU, d = U(r, 220, 420), x = 10 + Math.cos(a) * d, z = -40 + Math.sin(a) * d; tb(pickT(r), x, z, U(r, 10, 18), 700 + i, 2); }

  // ---------------- euphorbia hedges and tufts ----------------
  const hok = (x: number, z: number) => free(x, z, 1.0, 2.8);
  hedges.line(8.5, 8, 8.5, -24, Hf, 2, 6, hok);                                                         // along the road through the paddy
  hedges.line(-46, -30, -24, -30, Hf, 3, 9, hok); hedges.line(-46, -32, -46, -80, Hf, 4, 8, hok);        // the camp's north-east corner and east edge
  hedges.line(20, -82, 46, -82, Hf, 5, 5, hok); hedges.line(46, -82, 46, -110, Hf, 6, 6, hok); hedges.line(20, -110, 46, -110, Hf, 7, 7, hok); // the village
  hedges.line(-34, 18, -34, 60, Hf, 8, 9, hok);                                                          // the army's east edge
  for (let i = 0; i < 26; i++) { const x = U(r, -60, 70), z = U(r, -30, 20); if (distPoly(x, z, ROAD) > 5 && free(x, z, 0.8, 2.6)) hedges.clump(x, z, H(x, z), U(r, 0.7, 1.1), i); }
  const near = [RM, MARKS.highlander, MARKS.highlanderNight, ELE, SQ, PALQ_SEAT, MARKS.launcher2, POINTS.launchA, POINTS.launchB];
  for (const m of near) for (let i = 0; i < 160; i++) {
    const a = r() * TAU, d = U(r, 1.5, 16), x = m[0] + Math.cos(a) * d, z = m[2] + Math.sin(a) * d;
    if (distPoly(x, z, ROAD) < 3) continue;
    tufts.add(riseK(x, z) > 0.1 ? "dry" : "grass", x, H(x, z) - 0.02, z, U(r, 0.35, 0.65), r() * TAU);
  }
  for (let i = 0; i < 260; i++) { const a = r() * TAU, k = U(r, 0.95, 1.08), x = TANK.x + Math.cos(a) * TANK.rx * k, z = TANK.z + Math.sin(a) * TANK.rz * k; tufts.add("reed", x, H(x, z) - 0.1, z, U(r, 0.8, 1.4), r() * TAU, U(r, 0.9, 1.6)); }
  { const L = polyLen(NULLAH); for (let s = 0; s < L; s += 1.6) { const p = polyAt(NULLAH, s); for (const side of [-1, 1]) { const x = p.x - p.tz * side * U(r, 1.5, 2.6), z = p.z + p.tx * side * U(r, 1.5, 2.6); tufts.add("reed", x, H(x, z) - 0.05, z, U(r, 0.6, 1.1), r() * TAU, U(r, 0.7, 1.2)); } } }

  // ---------------- the village of Pullalur and its shrine ----------------
  shrine(b, SHRINE[0], SHRINE[1], H(SHRINE[0], SHRINE[1]), -Math.PI / 2);
  const houses: [number, number, number, number, number][] = [[28, -88, -Math.PI / 2, 6, 5], [36, -86, Math.PI, 5.5, 5], [44, -94, Math.PI / 2, 6, 5.5], [30, -100, -Math.PI / 2, 6.5, 5],
    [40, -104, 0, 5.5, 5], [24, -108, -Math.PI / 2, 5, 4.5], [34, -112, Math.PI, 6, 5], [46, -110, Math.PI / 2, 5, 4.5], [20, -98, -Math.PI / 2, 5, 4.5]];
  houses.forEach(([x, z, yaw, w, d], i) => { if (free(x, z, 4, 5)) tamilHouse(b, x, H(x, z), z, yaw, w, d, 40 + i); });
  const vf = new Frame(b, 0, 0, 0);
  for (const [x, z, s] of [[50, -100, 1], [52, -90, 2], [24, -116, 3], [40, -88, 4]] as [number, number, number][]) if (free(x, z, 2, 4)) { const f = new Frame(b, 0, H(x, z), 0); haystack(f, x, z, U(r, 1.3, 1.6), U(r, 3.4, 4.2), s); }
  void vf;
  for (const [x, z, s] of [[30, -80, 1], [50, -96, 2], [18, -104, 3], [14, -94, 5]] as [number, number, number][]) pal(x, z, U(r, 10, 14), 900 + s);

  // ---------------- the British camp (9 Sep), Hunter's composition ----------------
  const tent = (x: number, z: number, yaw: number, o: Parameters<typeof ridgeTent>[6] = {}) => { if (free(x, z, 3.2, 3)) ridgeTent(b, ropes, x, H(x, z), z, yaw, o); };
  tent(-25.5, -41.5, 0.15, { L: 5.4, W: 3.8, wh: 1.45, rh: 3.3, seed: 1, noRopes: true }); // the officers' marquee (left foreground)
  tent(-31, -46, 0.3, { seed: 2 }); tent(-38, -50, 0.1, { seed: 3 }); tent(-10.5, -48, -0.2, { seed: 4 }); tent(-30, -58, 0.05, { seed: 5 });
  tent(-40, -62, 0.2, { seed: 6 }); tent(-18, -66, -0.1, { seed: 7 }); tent(-8, -62, 0.25, { seed: 8 }); tent(-34, -72, 0, { seed: 9 }); tent(-22, -78, 0.15, { seed: 10 });
  for (const [x, z, s] of [[-2, -50, 1], [-44, -40, 2], [-12, -74, 3], [-28, -86, 4], [-44, -80, 5]] as [number, number, number][]) if (free(x, z, 2.6, 3)) bellTent(b, ropes, x, H(x, z), z, r() * TAU, 2.0, s);
  // the parked guns in a row (Hunter's middle distance) and two camp tumbrils
  const campGuns: V3[] = [];
  for (let k = 0; k < 6; k++) { const x = -22 + k * 3.6, z = -55.5; if (free(x, z, 1.6, 1.6)) campGuns.push(fieldGun(b, x, H(x, z), z, Math.PI + 0.02 * k, 1).toArray() as V3); }
  for (const [x, z, yaw] of [[-4, -57, 0.2], [-1, -59.5, 0.1]] as [number, number, number][]) { const t = tumbril(x, H(x, z), z, yaw); if (free(x, z, 1.5, 2)) dyn.add(t.group); }
  const teaTop = teaTable(b, -13.2, H(-13.2, -40.6), -40.6, -0.4);
  const fire = cookFire(b, FIRE_XZ[0], H(FIRE_XZ[0], FIRE_XZ[1]), FIRE_XZ[1], 3, true);
  const ffire = cookFire(b, -5.2, H(-5.2, -41.8), -41.8, 7, false);
  void teaTop;
  pileArms(b, -9.5, H(-9.5, -38), -38, 0.4); pileArms(b, -7.6, H(-7.6, -39.4), -39.4, 1.1); pileArms(b, -36, H(-36, -44), -44, 0.2);
  drum(b, -26.6, H(-26.6, -44.5), -44.5); drum(b, -26.2, H(-26.2, -45.2), -45.2, 0.0); drum(b, -27.2, H(-27.2, -45.0) + 0.2, -45.0, Math.PI / 2);
  for (const [x, z] of [[-33, -44], [-33.7, -44.6], [-6, -45], [-36, -56]] as [number, number][]) cask(b, x, H(x, z), z, r() * TAU, 1, r() < 0.3);
  sacks(b, -4, H(-4, -44.5), -44.5, 0.4, 5, 1); sacks(b, -40, H(-40, -56), -56, 1.2, 4, 2);
  const flags: Flag[] = [];
  flags.push(new Flag(dyn, b, -28, H(-28, -39), -39, 1.3, { pole: 5.2, w: 2.0, h: 1.3, seed: 1 }));
  const signalFlames: THREE.Mesh[] = [];
  const lanterns: V3[] = [on(-24.5, -40.6, 1.9), on(-31, -45.2, 1.4), on(-10.5, -47.2, 1.4), on(-22.2, -43.4, 2.2)];
  b.add(cached("plLanternPost", () => new THREE.CylinderGeometry(0.03, 0.04, 2.3, 6).translate(0, 1.15, 0)), PM.pole(), new THREE.Matrix4().makeTranslation(-22.2, H(-22.2, -43.4), -43.4));
  const lanternGlass = new THREE.Mesh(cached("plLanternG", () => new THREE.CylinderGeometry(0.09, 0.07, 0.24, 8)), new THREE.MeshBasicMaterial({ color: new THREE.Color(2.4, 1.5, 0.6) }));
  lanternGlass.position.set(-22.2, H(-22.2, -43.4) + 2.34, -43.4); lanternGlass.layers.set(NOINK); dyn.add(lanternGlass);
  const signals: V3[] = [];
  for (const [x, z] of [[-3, -35], [-44, -36], [-26, -86]] as [number, number][]) {
    b.add(cached("plSignalPole", () => new THREE.CylinderGeometry(0.035, 0.045, 3.4, 6).translate(0, 1.7, 0)), PM.pole(), new THREE.Matrix4().makeTranslation(x, H(x, z), z));
    b.add(cached("plSignalCan", () => new THREE.CylinderGeometry(0.1, 0.08, 0.22, 8).translate(0, 3.5, 0)), PM.ironDull(), new THREE.Matrix4().makeTranslation(x, H(x, z), z));
    signals.push([x, H(x, z) + 3.75, z]);
    const fl = new THREE.Mesh(cached("plFlareG", () => new THREE.ConeGeometry(0.09, 0.42, 8).translate(0, 0.21, 0)), new THREE.MeshBasicMaterial({ color: new THREE.Color(0.9, 1.6, 3.2) }));
    fl.position.set(x, H(x, z) + 3.6, z); fl.layers.set(NOINK); dyn.add(fl); signalFlames.push(fl);
  }

  // ---------------- the square on the rise (10 Sep) ----------------
  const tum1 = tumbril(TUM1.x, H(TUM1.x, TUM1.z), TUM1.z, TUM1.yaw), tum2 = tumbril(TUM2.x, H(TUM2.x, TUM2.z), TUM2.z, TUM2.yaw);
  dyn.add(tum1.group, tum2.group);
  const wreck1 = tumbrilWreck(TUM1.x, H(TUM1.x, TUM1.z), TUM1.z, TUM1.yaw), wreck2 = tumbrilWreck(TUM2.x, H(TUM2.x, TUM2.z), TUM2.z, TUM2.yaw);
  wreck1.visible = wreck2.visible = false; dyn.add(wreck1, wreck2);
  shotPyramid(shots, SQ[0] - 8.2, H(SQ[0] - 8.2, SQ[2] - 2.6), SQ[2] - 2.6, 0.2, 8, 0.07);
  shotPyramid(shots, SQ[0] - 5.4, H(SQ[0] - 5.4, SQ[2] - 4.8), SQ[2] - 4.8, -0.1, 7, 0.07);
  for (const [dx, dz, yaw] of SQ_GUNS) fieldGun(b, SQ[0] + dx, H(SQ[0] + dx, SQ[2] + dz), SQ[2] + dz, yaw, 1);
  palanquin(b, PALQ.x, H(PALQ.x, PALQ.z), PALQ.z, PALQ.yaw);
  flags.push(new Flag(dyn, b, SQ[0] - SQX + 0.8, H(SQ[0] - SQX + 0.8, SQ[2] + SQZ - 0.8), SQ[2] + SQZ - 0.8, 0.4, { pole: 4.6, w: 1.8, h: 1.4, seed: 2, tex: colourTex }));
  flags.push(new Flag(dyn, b, SQ[0] + SQX - 0.8, H(SQ[0] + SQX - 0.8, SQ[2] - SQZ + 0.8), SQ[2] - SQZ + 0.8, -2.2, { pole: 4.6, w: 1.8, h: 1.2, seed: 3 }));
  drum(b, SQ[0] - 1.5, H(SQ[0] - 1.5, SQ[2] - 8.4), SQ[2] - 8.4); drum(b, SQ[0] - 0.9, H(SQ[0] - 0.9, SQ[2] - 8.9), SQ[2] - 8.9);
  for (const [dx, dz] of [[6.5, 1.5], [7.1, 2.0], [-9.5, -6.2]] as [number, number][]) cask(b, SQ[0] + dx, H(SQ[0] + dx, SQ[2] + dz), SQ[2] + dz, r() * TAU, 1, false);
  sacks(b, SQ[0] + 8.5, H(SQ[0] + 8.5, SQ[2] - 6), SQ[2] - 6, 0.3, 5, 4);

  // ---------------- the Mysore battle position on 10 Sep (east bank of the nullah, behind the launch line) ----------
  for (const [x, z, yaw] of [[26, -162, 1.4], [28, -134, 1.75]] as [number, number, number][]) if (free(x, z, 1.5, 2)) rocketCart(b, x, H(x, z), z, yaw, Math.round(-z));
  for (const [x, z, s2] of [[27.2, -150.4, 41], [28.5, -170, 42], [33, -118, 43], [26.5, -138, 44]] as [number, number, number][]) if (free(x, z, 1, 3.2)) staffStack(b, x, H(x, z), z, 9, s2);
  for (const [x, z, k] of [[25.4, -144.4, 0], [29, -124, 1], [26, -174, 2]] as [number, number, number][]) if (free(x, z, 0.4, 5)) discStandard(b, x, H(x, z), z, r() * TAU, k);
  for (const [x, z] of [[29.6, -152.2], [30.2, -151.5], [29.2, -151.2], [29.5, -129], [30.1, -128.4]] as [number, number][]) cask(b, x, H(x, z), z, r() * TAU, 0.9, false, true);
  // on the ride-along lens axis (battle_follow looks along +x at z ~ -147.5; a portrait frame is only ~3 m wide here):
  // a staff stack, kegs, a standard and staffs laid ready on the grass
  staffStack(b, 27.4, H(27.4, -149.0), -149.0, 9, 51);
  for (const [x, z] of [[28.6, -146.7], [29.1, -146.2], [28.2, -146.1]] as [number, number][]) cask(b, x, H(x, z), z, r() * TAU, 0.85, false, true);
  discStandard(b, 31.2, H(31.2, -149.2), -149.2, Math.PI / 2 + 0.35, 1);
  for (let k = 0; k < 4; k++) rocketStaffAt(b, 25.2 + k * 0.12, H(25.2, -147.4), -147.4 + k * 0.16, 1.62, k);
  // the field north of the nullah: scattered palmyras, euphorbia clumps, a lost wheel (nobody hurt in the picture)
  for (const [x, z, h] of [[30, -104, 14], [46, -100, 16], [12, -128, 13], [58, -96, 15], [8, -176, 14]] as [number, number, number][]) pal(x, z, h, Math.round(x * 5 + z));
  for (let i = 0; i < 14; i++) { const x = U(r, 14, 44), z = U(r, -126, -104); if (free(x, z, 0.8, 2.6) && distPoly(x, z, ROAD) > 4) hedges.clump(x, z, H(x, z), U(r, 0.7, 1.0), 60 + i); }
  for (const [x, z, h] of [[24, -122, 15], [21, -168, 16], [27, -186, 14], [18, -140, 17]] as [number, number, number][]) pal(x, z, h, Math.round(x * 7 - z));
  // ---------------- the Mysore army camp (9 Sep) ----------------
  shamiana(b, ropes, 27, H(27, 66), 66, Math.PI + 0.55);
  const standards: V3[] = [];
  for (const [x, z, k] of [[14, 52.5, 0], [29.5, 52, 1], [-12, 46, 2], [-24, 40, 0], [6, 30, 1], [17, 23, 2], [-4, 21, 0]] as [number, number, number][]) if (free(x, z, 0.6, 5)) standards.push(discStandard(b, x, H(x, z), z, r() * TAU, k).toArray() as V3);
  for (const [x, z, s] of [[-14, 54, 1], [-20, 50.5, 2], [-7, 44, 3], [21, 40, 4], [31, 45, 5], [11, 60.5, 6], [-28, 58, 7], [36, 60, 8]] as [number, number, number][]) if (free(x, z, 1, 3.2)) staffStack(b, x, H(x, z), z, 9, s);
  const carts: [number, number, number][] = [[-29, 47, -0.15], [-33, 39.5, 0.2], [33, 35, 2.9], [-6.5, 53, 0.35]];
  carts.slice(0, 3).forEach(([x, z, yaw], i) => { if (free(x, z, 1.5, 2)) rocketCart(b, x, H(x, z), z, yaw, i + 1); });
  for (const [x, z] of [[-26, 50.5], [-26.8, 51.2], [-25.6, 51.6], [-36, 41.5], [35, 38.6], [34.2, 39.4]] as [number, number][]) cask(b, x, H(x, z), z, r() * TAU, 0.9, false, true);
  for (const [x, z, n] of [[-30, 53, 5], [27, 37, 4], [8, 56, 5]] as [number, number, number][]) sacks(b, x, H(x, z), z, r() * TAU, n, Math.round(x));
  const hearths: V3[] = [];
  for (const [x, z] of [[-18, 58.5], [-7.5, 60.5], [26, 46.5], [-30, 33.5], [8, 24.5], [40, 52]] as [number, number][]) { hearths.push(hearth(b, x, H(x, z), z, Math.round(x + z)).toArray() as V3); pots(b, x + 0.8, H(x + 0.8, z + 0.3), z + 0.3, Math.round(z)); }
  for (const [x, z, yaw, s] of [[-38, 56, 0.4, 11], [-42, 46, 0.1, 12], [40, 58, -0.3, 13], [44, 46, -0.1, 14], [-6, 68, 0, 15], [-30, 64, 0.2, 16], [-44, 36, 0.5, 17], [44, 34, -0.4, 18],
    [-16, 66, -0.1, 19], [34, 66, 0.3, 20], [-38, 26, 0.0, 21], [38, 24, 0.2, 22], [-24, 26, 1.4, 23], [26, 20, 1.6, 24]] as [number, number, number, number][])
    if (free(x, z, 3, 3)) ridgeTent(b, ropes, x, H(x, z), z, yaw, { white: true, L: 3.6, W: 2.6, wh: 1.0, rh: 2.4, seed: s });
  for (const [x, z, s] of [[-16, 36, 9], [-22, 44, 10], [2, 40, 11], [10, 34, 12], [-4, 52, 13], [24, 26, 14], [-10, 28, 15], [30, 30, 16]] as [number, number, number][]) if (free(x, z, 1, 3.2)) staffStack(b, x, H(x, z), z, 8, s);
  for (const [x, z, k] of [[-30, 26, 1], [36, 42, 2], [-2, 60, 0], [20, 64, 1]] as [number, number, number][]) if (free(x, z, 0.6, 5)) standards.push(discStandard(b, x, H(x, z), z, r() * TAU, k).toArray() as V3);
  // a small camp bazaar: cloth awnings on poles over sacks, pots and baskets
  for (const [x, z, yaw, k] of [[-36, 30, 0.3, 0], [-40, 38, 0.6, 1], [36, 52, -0.4, 2]] as [number, number, number, number][]) {
    if (!free(x, z, 2.4, 2.6)) continue;
    const F = TRS(x, H(x, z), z, yaw), cl = PM.cloth(["#b8322b", "#e3b03a", "#2c3e74"][k]);
    for (const [px, pz, ph] of [[-1.5, -1.1, 2.4], [1.5, -1.1, 2.4], [-1.5, 1.1, 1.9], [1.5, 1.1, 1.9]] as [number, number, number][]) b.add(cached("plAwnPost", () => new THREE.CylinderGeometry(0.035, 0.04, 1, 6).translate(0, 0.5, 0)), PM.pole(), F.clone().multiply(new THREE.Matrix4().compose(V(px, 0, pz), new THREE.Quaternion(), V(1, ph, 1))));
    b.add(cached("plAwning", () => new THREE.PlaneGeometry(3.4, 2.6, 6, 4).rotateX(-Math.PI / 2 + 0.2)), cl, F.clone().multiply(new THREE.Matrix4().makeTranslation(0, 2.2, 0)));
    sacks(b, x + 0.4, H(x, z), z + 0.2, yaw, 4, 30 + k); pots(b, x - 0.9, H(x, z), z - 0.4, 40 + k);
  }
  // the hook's middle ground: a rocket cart with its bullocks, a disc standard, a staff stack, kegs (left of the file)
  rocketCart(b, -6.5, H(-6.5, 53), 53, 0.35, 9);
  for (const [x, z] of [[-9.2, 51.4], [-9.8, 52.2]] as [number, number][]) cask(b, x, H(x, z), z, r() * TAU, 0.9, false, true);
  if (free(-1.5, 47, 0.6, 5)) standards.push(discStandard(b, -1.5, H(-1.5, 47), 47, 0.4, 2).toArray() as V3);
  staffStack(b, 8.5, H(8.5, 55.5), 55.5, 9, 31);
  // near the hook's rocket man: rocket staffs laid on the grass, a keg, a coil of slow-match, a clay pot
  for (let k = 0; k < 3; k++) rocketStaffAt(b, RM[0] + 1.6 + k * 0.18, RM[1] + 0.03, RM[2] - 1.2 + k * 0.12, 1.45 + k * 0.06, k);
  cask(b, RM[0] + 2.6, RM[1], RM[2] + 0.9, 0.4, 0.85, false, true); cask(b, RM[0] + 3.2, RM[1], RM[2] + 1.5, 1.4, 0.85, true, true);
  b.add(cached("plMatchCoil", () => new THREE.TorusGeometry(0.16, 0.03, 6, 18).rotateX(Math.PI / 2)), PM.rope(), new THREE.Matrix4().makeTranslation(RM[0] + 1.3, RM[1] + 0.03, RM[2] + 1.1));
  pots(b, RM[0] + 2.2, RM[1], RM[2] - 2.4, 77);

  b.build(root);
  palms.build(root); hedges.build(root); tufts.build(root); buildShots(root, shots, 0.07); ropes.build(root);

  // ---------------- per-frame life ----------------
  const BLOW = atIn(11, "blow");
  /** Mysore columns on 9 Sep: files marching south-west across the army ground toward the plain (pure function of t) */
  const COLS: { path: [number, number][]; n: number; kind: Soldier["kind"]; v: number; s0: number }[] = [
    { path: [[-30, 70], [-16, 44], [-4, 26], [10, 12], [28, -6]], n: 22, kind: "rocket", v: 1.3, s0: 0 },
    { path: [[-40, 64], [-26, 40], [-14, 24], [-2, 8]], n: 18, kind: "mysore", v: 1.3, s0: 6 },
    { path: [[34, 70], [24, 40], [14, 18], [6, 2]], n: 16, kind: "rocket", v: 1.25, s0: 3 },
    // a near file crossing behind the hook's column (left to right), pennants up
    { path: [[-22, 47.5], [-8, 45.6], [6, 43.8], [20, 42], [34, 40]], n: 14, kind: "rocket", v: 1.3, s0: 9 },
    // the column the doubters' spyglass finds: three files crossing the paddy edge ("a thousand flagpoles")
    { path: [[-40, 23], [-20, 21.5], [0, 20], [20, 18.5], [40, 17]], n: 24, kind: "rocket", v: 1.2, s0: 2 },
    { path: [[-44, 26.5], [-24, 25], [-4, 23.5], [16, 22], [36, 20.5]], n: 20, kind: "mysore", v: 1.2, s0: 5 },
  ];
  /** 10 Sep: Mysore columns advancing from the east on the square, and the launch line */
  const BCOLS: { path: [number, number][]; n: number; kind: Soldier["kind"]; v: number; s0: number }[] = [
    // the Mysore infantry closing round the square on every side (the painting: the square ringed by the army)
    { path: [[10, -112], [30, -116], [50, -118], [62, -122]], n: 16, kind: "mysore", v: 0.9, s0: 0 },
    { path: [[22, -120], [34, -128], [44, -136], [56, -142]], n: 14, kind: "rocket", v: 0.9, s0: 4 },
    { path: [[14, -196], [34, -190], [54, -186], [64, -182]], n: 16, kind: "mysore", v: 0.9, s0: 3 },
    { path: [[150, -110], [134, -118], [118, -126], [110, -132]], n: 14, kind: "mysore", v: 0.9, s0: 6 },
    { path: [[152, -200], [136, -190], [120, -180], [112, -174]], n: 14, kind: "rocket", v: 0.9, s0: 2 },
    { path: [[80, -84], [80, -100], [80, -112], [80, -120]], n: 12, kind: "rocket", v: 0.9, s0: 5 },
    { path: [[84, -232], [82, -214], [80, -198], [80, -190]], n: 12, kind: "mysore", v: 0.9, s0: 1 },
  ];
  const ringSoldiers: Soldier[] = [];
  {
    const avoid = Object.keys(MARKS).filter((k) => /^square\d$/.test(k)).map((k) => MARKS[k]);
    let i = 0;
    const face = (x0: number, z0: number, x1: number, z1: number, out: [number, number]) => {
      const L = Math.hypot(x1 - x0, z1 - z0), n = Math.floor(L / 1.15);
      for (let k = 0; k <= n; k++) for (const rank of [0, 1]) {
        const t = k / n, x = x0 + (x1 - x0) * t - out[0] * rank * 0.95, z = z0 + (z1 - z0) * t - out[1] * rank * 0.95;
        if (avoid.some((m) => Math.hypot(m[0] - x, m[2] - z) < 1.1)) continue;
        if (Math.hypot(x - MARKS.highlander2[0], z - MARKS.highlander2[2]) < 1.2) continue;
        if (z > SQ[2] + SQZ - 2 && Math.abs(x - (SQ[0] + 0.8)) < 2.6) continue;   // the carts view looks in over this gap
        const company = Math.floor(k / 5) % 3;
        ringSoldiers.push({ kind: company === 1 ? "redcoat" : "sepoy", i: i++, p: on(x, z), dir: out, march: false, phase: hash(i, 3) });
      }
    };
    face(SQ[0] - SQX, SQ[2] - SQZ, SQ[0] - SQX, SQ[2] + SQZ, [-1, 0]);   // east face (toward the attack)
    face(SQ[0] + SQX, SQ[2] - SQZ, SQ[0] + SQX, SQ[2] + SQZ, [1, 0]);    // west face
    face(SQ[0] - SQX, SQ[2] + SQZ, SQ[0] + SQX, SQ[2] + SQZ, [0, 1]);    // north face
    face(SQ[0] - SQX, SQ[2] - SQZ, SQ[0] + SQX, SQ[2] - SQZ, [0, -1]);   // south face
  }
  const launchLine: Soldier[] = [];
  for (let k = 0; k < 18; k++) { const t = k / 17, x = 33 + 5 * t + U(r, -0.4, 0.4), z = -178 + 52 * t; launchLine.push({ kind: "rocket", i: 200 + k, p: on(x, z), dir: [1, 0], march: false, phase: 0 }); }
  // a second rank and the men at the carts, nearer the lens of the ride-along start
  for (let k = 0; k < 10; k++) { const t = k / 9, x = 30.5 + 4.5 * t + U(r, -0.4, 0.4), z = -170 + 40 * t; launchLine.push({ kind: k % 3 ? "rocket" : "mysore", i: 230 + k, p: on(x, z), dir: [1, 0], march: false, phase: 0 }); }
  // keep a clear zone round the lenses that film the launch line
  { const bf = VIEWS.battle_follow.pos; for (let k = launchLine.length - 1; k >= 0; k--) if (Math.hypot(launchLine[k].p[0] - bf[0], launchLine[k].p[2] - bf[2]) < 7) launchLine.splice(k, 1); }
  // groups sitting round the army's hearths (9 Sep)
  const hearthFolk: Soldier[] = [];
  hearths.forEach((h, j) => { for (let k = 0; k < 3; k++) { const a = j * 1.3 + k * 2.1, d = 1.25; hearthFolk.push({ kind: k === 1 ? "mysore" : "rocket", i: 400 + j * 3 + k, p: on(h[0] + Math.cos(a) * d, h[2] + Math.sin(a) * d), dir: [-Math.cos(a), -Math.sin(a)], march: false, phase: j * 0.37 + k * 0.21, sit: true }); } });
  const campFolk: Soldier[] = [[-6.4, -42.8], [-4.0, -42.6], [-5.6, -40.6], [-35, -48], [-12.4, -51], [-28, -52]].map(([x, z], k) => ({ kind: "bearer" as const, i: 300 + k, p: on(x, z), dir: [0, 1] as [number, number], march: false, phase: 0 }));
  const egrets: V3[] = [];
  for (const p of PLOTS) { const cx = (p[0] + p[1]) / 2, cz = (p[2] + p[3]) / 2; if (Math.hypot(cx, cz - 10) < 120 && egrets.length < 26 && p[4] !== "fallow") for (let k = 0; k < 2; k++) egrets.push(on(U(r, p[0] + 1, p[1] - 1), U(r, p[2] + 1, p[3] - 1), -0.05)); }
  const zebuSpots: [V3, boolean][] = carts.flatMap(([x, z, yaw]) => { const fx = Math.sin(yaw), fz = Math.cos(yaw); return [[on(x + fx * 4.0 + fz * 0.7, z + fz * 4.0 - fx * 0.7), fz < 0] as [V3, boolean], [on(x + fx * 4.0 - fz * 0.7, z + fz * 4.0 + fx * 0.7), fz < 0] as [V3, boolean]]; });

  type Phase = "sep9" | "night" | "sep10";
  const phaseOf = (fr: SetFrame): Phase => {
    if (fr.light === "night") return "night";
    if (fr.id >= 7 && fr.id <= 10) return "sep10";
    if (fr.id !== 0) return "sep9";
    if (fr.light === "dawn") return "sep10";
    return fr.cam.position.distanceTo(V(SQ[0], SQ[1], SQ[2])) < 95 ? "sep10" : "sep9";
  };
  const marchers = (fr: SetFrame, cols: typeof COLS, t: number) => {
    for (const c of cols) {
      const L = polyLen(c.path);
      for (let k = 0; k < c.n; k++) {
        const s = (((c.s0 + t * c.v - k * 1.25) % L) + L) % L, p = polyAt(c.path, s);
        for (const lane of [-0.55, 0.55]) {
          const x = p.x - p.tz * lane, z = p.z + p.tx * lane;
          soldier(fr.out, fr.info, { kind: c.kind, i: k * 2 + (lane > 0 ? 1 : 0), p: on(x, z), dir: [p.tx, p.tz], march: true, phase: (t * c.v) / 1.6 + k * 0.5 + (lane > 0 ? 0.5 : 0) });
        }
      }
    }
  };

  return {
    root,
    update: (fr: SetFrame) => {
      const t = fr.t, ph = phaseOf(fr), cam = fr.cam.position;
      band.update(fr.light); clouds.update(fr.light, cam);
      flags.forEach((f, i) => f.update(t + i * 1.7, ph === "night" ? 0.55 : 1));
      lanternGlass.visible = ph === "night";
      signalFlames.forEach((m, i) => { m.visible = ph === "night"; m.scale.y = 1 + 0.25 * Math.sin(t * 11 + i * 2.3); });
      // the tumbrils blow on "blow" (the FX covers the swap with its flash)
      const blown1 = fr.id === 9 || fr.id === 10 ? t >= BLOW + 0.05 : false, blown2 = fr.id === 9 || fr.id === 10 ? t >= BLOW + 0.35 : false;
      tum1.group.visible = !blown1; wreck1.visible = blown1; tum2.group.visible = !blown2; wreck2.visible = blown2;
      // background life
      const night = ph === "night";
      // a card drawn facing screen-right is mirrored when its heading (hx, hz) points to screen-left
      const mir = (hx: number, hz: number) => hx * fr.info.right.x + hz * fr.info.right.z < 0;
      if (!night) {
        elephant(fr.out, fr.info, POINTS.elephant2, t, 1, "parasol", { mirror: mir(-1, -0.2) });
        elephant(fr.out, fr.info, POINTS.drumElephant, t, 2, "drum", { mirror: mir(-1, 0.3) });
        elephant(fr.out, fr.info, POINTS.standardElephant, t, 3, "standard", { mirror: mir(0.6, -1) });
        camel(fr.out, fr.info, POINTS.camel1, t, 1, { drum: true, mirror: mir(-1, -0.5) });
        camel(fr.out, fr.info, POINTS.camel2, t, 2, { drum: true, mirror: mir(-1, -0.4) });
        zebuSpots.forEach(([p, m], i) => zebu(fr.out, fr.info, p, t, 20 + i, { mirror: m }));
        egrets.forEach((p, i) => egret(fr.out, p, t, i));
        soaringBirds(fr.out, [0, 0, -20], t, 5, 40, 44, 3);
        soaringBirds(fr.out, [60, 0, -150], t, 3, 26, 36, 9);
        campFolk.forEach((s) => soldier(fr.out, fr.info, s));
      }
      if (ph === "sep9") { marchers(fr, COLS, t); hearthFolk.forEach((sd) => soldier(fr.out, fr.info, sd)); }
      if (ph === "sep10") {
        marchers(fr, BCOLS, t);
        ringSoldiers.forEach((s) => soldier(fr.out, fr.info, s));
        launchLine.forEach((s) => soldier(fr.out, fr.info, s));
      }
      // smoke from the hearths and the camp fires (thin by day, none at night: the fires glow)
      if (!night) {
        hearths.forEach((p, i) => smokePlume(fr.out, p, t, i + 3, { h: 7, w: 1.6, rate: 0.4, dark: false }));
        smokePlume(fr.out, ffire.toArray() as V3, t, 21, { h: 6, w: 1.4, rate: 0.45, dark: false });
        if (ph === "sep9") smokePlume(fr.out, fire.toArray() as V3, t, 22, { h: 6, w: 1.4, rate: 0.45, dark: false });
      }
      // preview only (RocketsPreview with marks): the seated marks sit, and Hyder's elephant stands in at its spot
      // (CAST's card in the film)
      const seated = new Set(["hyder", "baillie"]);
      standIns(fr, Object.fromEntries(Object.entries(MARKS).filter(([k]) => !seated.has(k))));
      // HYDER'S ELEPHANT (facing east, -x): a set fallback at POINTS.elephant in his shots (1-5, 18) until CAST
      // registers the hero card (animals.ts ANIMALS.elephant), so he never floats over an empty spot
      const heroShot = fr.id === 0 ? previewMarks() : [1, 2, 3, 4, 5, 18].includes(fr.id);
      if (heroShot && !heroElephantRegistered()) elephant(fr.out, fr.info, POINTS.elephant, t, 9, "parasol", { mirror: mir(-1, 0), s: 1, rider: false, back: 0.6 });
      if (fr.id === 0 && previewMarks()) soldier(fr.out, fr.info, { kind: "mysore", i: 777, p: MARKS.hyder, dir: [0, -1], march: false, phase: 0, sit: true });
      if (fr.id === 0 && previewWants("baillie")) soldier(fr.out, fr.info, { kind: "redcoat", i: 778, p: MARKS.baillie, dir: [0, 1], march: false, phase: 0, sit: true });
    },
    glows: (fr: SetFrame): GlowPoint[] => {
      const out: GlowPoint[] = [];
      if (fr.light === "night") {
        out.push({ p: fire.toArray() as V3, col: [1.8, 0.7, 0.24], r: 6 });
        out.push({ p: ffire.toArray() as V3, col: [1.5, 0.6, 0.2], r: 5 });
        for (const s of signals) out.push({ p: s, col: [0.35, 0.6, 1.8], r: 7 });
        lanterns.forEach((l, i) => out.push({ p: l, col: i === 3 ? [1.6, 0.9, 0.35] : [1.3, 0.75, 0.3], r: i === 3 ? 4 : 3.2 }));
        for (const h of hearths) out.push({ p: h, col: [1.4, 0.55, 0.2], r: 4 });
      } else if (fr.light === "dawn") {
        out.push({ p: fire.toArray() as V3, col: [0.9, 0.35, 0.12], r: 3 });
      }
      return out;
    },
  };
};
/** a rocket staff lying on the ground at (x, y, z), pointing along yaw */
const rocketStaffAt = (b: Batch, x: number, y: number, z: number, yaw: number, k: number) =>
  rocketStaff(b, TRS(x, y + 0.03, z, yaw).multiply(new THREE.Matrix4().makeRotationZ(-Math.PI / 2)), k, k === 0);
const previewWants = (name: string) => { try { const m = (getInputProps() as { marks?: boolean | string[] }).marks; return m === true || (Array.isArray(m) && m.includes(name)); } catch { return false; } };
const previewMarks = () => { try { const m = (getInputProps() as { marks?: boolean | string[] }).marks; return m === true || (Array.isArray(m) && m.some((n) => /hyder|mahout|parasol|elephant/.test(n))); } catch { return false; } };
const heroElephantRegistered = () => { try { return !!(animalsM as unknown as { ANIMALS?: Record<string, unknown> }).ANIMALS?.elephant; } catch { return false; } };
const pickT = (r: () => number): "mango" | "neem" | "banyan" | "babul" => { const k = r(); return k < 0.35 ? "mango" : k < 0.65 ? "neem" : k < 0.85 ? "banyan" : "babul"; };
void sstep; void TRS; void NOINK; void hash; void roadS;
export type { Item };

export const SET: SetModule = { name: "plain", build, VIEWS: { default: VIEWS.hook_rise, ...VIEWS }, MARKS, POINTS, KENNEY: [], LIGHT: "morning", T: 2.5 };
