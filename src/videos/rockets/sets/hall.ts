// HALL: the Sultan's pillared audience hall, 1330 (SEQ 1, lines 1-5). Owner SETS-A.
// research/COURT_FORT_COSTUME.md §1 (Ibn Battuta: painted wooden pillars under a painted wooden roof; the Sultan kneels
// on a WHITE-DRAPED RAISED PLATFORM with a mattress, a big back cushion and side bolsters; a fly-whisk bearer behind
// him; audiences in the afternoon). Modelled from hallkit.ts (lathe-moulded pillars, bevelled corbels, cloth, props)
// and setsa_kit.ts (rounded boxes, metals, sun shafts, hero-prop GLB swap, birds).
// Layout (m, +y up, hall floor y = 0, courtyard y = -0.8):
//  - pillar grid on x = +-1.7, +-5.1, +-8.5 and z = 2.6, -0.8, -4.2, -7.6, -11.0 (3.4 m bays); the central columns stop
//    at z = -4.2, leaving the THRONE BAY open in front of the dais;
//  - rounded painted beams with gilt beads on the bracket capitals (5.5 m), star-panel coffers with gilt pendant bosses;
//  - open on three sides (east +x, west -x, south +z) under scalloped valances; silk hangings in the side aisles;
//  - back wall (north, z -12.6): an arcade of pointed arches with jali screens, the iwan behind the dais (lotus-bud
//    fringe, brocade hanging, tied-back curtains), hexagon-tile dado, carved cornice;
//  - HERO PROPS (setsa_kit heroProp: a GLB at public/rockets/models/<name>.glb replaces the procedural one):
//    dais, bolster, bolsterSide, parasol, lampstand, censer, chest (node "lid" animates), anvil, pots;
//  - outside: a paved court with a garden channel and fountain, neem trees, a two-storey arcaded gallery all round,
//    a domed gatehouse east, distant domes, birds; the coin leaves through the EAST bays into the bright sky.
// Light: main's "afternoon" (lights.ts / grade.ts carry the values tuned here).
// Per frame: chest lid + coin rattle (word-anchored), sun shafts from the frame's sun, flames / coals / incense.
import * as THREE from "three";
import { Batch, V, lam, quad, prop, boxGeo } from "../build";
import { ctex, cloudHD } from "../paint";
import { atIn, hh } from "../timing";
import { LOOK } from "../lights";
import { standIns } from "./standins";
import { flagstones, plainStone, prng, CloudLayer } from "./pal_kit";
import type { SetModule, SetInstance, SetCtx, SetFrame, V3, GlowPoint } from "./types";
import {
  TAU, mtx, metal, glowMat, noInk, Shafts, Opening, merlonsLine, merlonsRing, cachedGeo, backOut, clamp01, star8, rbox, bevelExtrude, latheGeo, tree,
  clothGeo, heroProp, heroModels, findPart, hingePart, Birds, masonryTex, reliefMat, archShape, archFrameShape, pointedArch, rgba,
} from "./setsa_kit";
import type { AddFn } from "./setsa_kit";
import {
  HALL_COL, lacquerTex, capitalTex, panelTex, beamTex, cofferTex, floorTex, rugTex, drapeTex, brocadeTex, hexTileTex, wallPanelTex, archBandTex,
  jaliTex, hallPillar, hallBeam, bossGeo, octGeo, daisProp, bolsterProp, parasolProp, lampStandProp, censerProp, chestProp, anvilProp, potPileProp,
  hangingProp, rugProp, rugTop, arcadeWall, archFringe, mintTools,
} from "./hallkit";
import type { HallMats } from "./hallkit";

// ---------------- light ----------------
/** the hall's light: main's "afternoon" (lights.ts, SETS-B: warm raking sun az 76 / el 19, warm interior shade, sun disc;
 *  values tuned on this set) */
export const HALL_LIGHT = "afternoon";

// ---------------- layout constants ----------------
const XS = [-8.5, -5.1, -1.7, 1.7, 5.1, 8.5], ZS = [2.6, -0.8, -4.2, -7.6, -11.0];
const ZW = -12.6, TOP = 5.5, BEAM = 0.45, CEIL = TOP + BEAM, COURT = -0.8, EAVE_X = 10.3, EAVE_Z = 4.4, VAL = 5.0;
const DAIS_H = 0.55, DAIS_Z1 = -8.2, MAT_TOP = DAIS_H + 0.17;
const hasPillar = (x: number, z: number) => !(Math.abs(x) < 2 && z < -5);
/** hero props this set can take as GLBs (public/rockets/models/<name>.glb) */
export const HALL_HEROES = ["dais", "bolster", "bolsterSide", "parasol", "lampstand", "censer", "chest", "dieLog", "mintHammer", "basket_flat", "bucket_wood", "pots"] as const;

// ---------------- anchors ----------------
export const SULTAN: V3 = [0, MAT_TOP, -9.75];
export const ANVIL_XZ: [number, number] = [-0.95, -6.95];
const ANVIL_YAW = 0;
/** a point of the mint corner's local frame in world space */
const mintLocal = (lx: number, ly: number, lz: number): V3 => { const p = V(lx, ly, lz).applyMatrix4(mtx(ANVIL_XZ[0], 0, ANVIL_XZ[1], ANVIL_YAW)); return [p.x, p.y, p.z]; };
export const CHEST_XZ: [number, number] = [3.25, -7.45];
const CHEST_YAW = -0.42;
/** the flicked coin's exit: up from the Sultan's hand, out between the east pillars (8.5, -4.2)/(8.5, -7.6) under
 *  the eave, then up into the bright sky over the courtyard gallery (CAMERA follows it; COINS flies it) */
export const COIN_PATH: V3[] = [[0.35, 1.8, -9.5], [2.6, 3.7, -8.3], [5.1, 4.25, -6.1], [8.5, 4.3, -5.8], [11.5, 5.6, -5.6], [17, 9, -5.3], [28, 16, -5], [48, 30, -4.5]];
/** a point along COIN_PATH (0 = the hand, 1 = high in the sky), Catmull-Rom smooth */
export const coinPathAt = (u: number): V3 => {
  const p = new THREE.CatmullRomCurve3(COIN_PATH.map((q) => V(...q))).getPoint(clamp01(u));
  return [p.x, p.y, p.z];
};
export const COIN_EXIT: V3 = COIN_PATH[COIN_PATH.length - 1];

export const MARKS: Record<string, V3> = {
  /** kneeling on his heels on the mattress (seat surface), back to the giant bolster */
  sultan: SULTAN,
  /** fly-whisk bearer standing on the dais behind-left of the Sultan, beside the bolster's end */
  whisk: [-1.95, DAIS_H, -10.55],
  /** treasurer at the foot of the dais, right, beside the chest */
  treasurer: [2.2, 0, -6.95],
  /** herald with the kettledrum, left of the steps */
  herald: [-2.95, 0, -7.6],
  /** mint worker squatting at the die log (west of it; his hammer swings over the log) */
  mint: [-1.68, 0, -6.88],
  /** the Sultan leaning off the front edge of his mattress for the snatch (1.1), ~1.4 m from the die */
  sultanEdge: [-0.25, MAT_TOP, -8.75],
  /** servant with the tower of pots: walks A -> B right past the treasurer_mcu / servant_wipe lens (the wipe of 1.4) */
  servantA: [2.9, 0, -3.5], servantB: [-1.4, 0, -3.75],
  /** guards: flanking the dais in the back bay (1, 2) and at the throne-bay pillars (3, 4) */
  guard1: [-3.25, 0, -10.9], guard2: [3.25, 0, -10.9], guard3: [-4.4, 0, -6.1], guard4: [4.55, 0, -5.9],
  /** courtiers (amirs) in two rows lining the side aisles, facing the dais */
  court1: [-3.4, 0, -4.0], court2: [-3.5, 0, -2.2], court3: [-3.4, 0, -0.4], court4: [3.45, 0, -3.8], court5: [3.5, 0, -2.0], court6: [3.4, 0, -0.2],
};

/** prop / coin / FX anchors (not people) */
export const POINTS: Record<string, V3> = {
  /** the die face (strike point) and the copper blank on it */
  anvil: mintLocal(0, 0.547, 0), anvilBlank: mintLocal(0.004, 0.553, -0.003),
  /** the mint brazier's coals (steam / heat), the basket of struck coins, the quench bucket */
  brazier: mintLocal(-0.86, 0.3, 0.72), coinBasket: mintLocal(0.58, 0.08, 0.62), bucket: mintLocal(0.78, 0.22, 0.12), spareHammer: mintLocal(-0.12, 0.49, -0.17),
  /** the chest (floor centre), its inside floor (the 3 lonely coins; the moth starts here) */
  chest: [CHEST_XZ[0], 0, CHEST_XZ[1]], chestInside: [CHEST_XZ[0], 0.12, CHEST_XZ[1]],
  /** copper pot piles: left (mint side) and right (treasurer side); the pot he lifts stands at potLift */
  potsL: [-3.75, 0, -6.2], potsR: [4.05, 0, -6.75], potLift: [2.75, 0.0, -6.35],
  /** the low table beside the Sultan where he slams the seal (top surface) */
  sealTable: [1.3, DAIS_H + 0.36, -9.05],
  /** the decree tumbles down the steps: from the dais front edge to the floor in front of the steps */
  decreeTop: [0, DAIS_H + 0.02, -8.25], decreeBottom: [0, 0.01, -6.9],
  /** lamp crowns (brass stands at the dais corners) and the censer's smoke */
  lampL: [-2.85, 1.66, -8.3], lampR: [2.85, 1.66, -8.3], censer: [1.95, 0.8, -7.75],
  /** parasol canopy centre (top) and the giant bolster */
  parasol: [0, 3.5, -11.1], bolster: [0, MAT_TOP + 0.46, -10.55],
  /** dust motes: centre of the brightest sun-shaft region in front of the dais (COINS: motes FX; see hallShafts()) */
  motes: [2.6, 2.4, -6.0],
  /** the coin's exit (see COIN_PATH / coinPathAt): the flick, the gap between the east pillars, high in the sky */
  coinFlick: COIN_PATH[0], coinGap: COIN_PATH[3], coinExit: COIN_EXIT,
};

// ---------------- views (9:16; faces above ~58 % of the frame height, the caption band is 60-72 %) ----------------
export const VIEWS: Record<string, { pos: V3; look: V3; fov?: number; roll?: number }> = {
  default: { pos: [0.3, 3.4, 5.6], look: [0, 1.7, -9.0], fov: 50 },
  /** the whole hall from the open south side (above the steps) */
  wide: { pos: [0.3, 3.4, 5.6], look: [0, 1.7, -9.0], fov: 50 },
  /** 1.1 hook: EXTREME close-up of the die log: die face + copper blank (the strike), the dais blurred behind */
  hook_macro: { pos: [-0.77, 0.8, -6.3], look: [-0.95, 0.55, -6.97], fov: 36 },
  /** 1.1 crane midpoint: rising off the anvil toward the Sultan */
  crane_mid: { pos: [-0.35, 1.3, -5.35], look: [-0.4, 1.2, -9.0], fov: 40 },
  /** the Sultan in medium close-up (head ~28 % of the frame width), parasol fringe at the top */
  sultan_mcu: { pos: [0.2, 1.62, -5.15], look: [0, 1.5, -9.75], fov: 38 },
  /** 1.2 the reveal (end of the crane up and back): the throne bay, ceiling, hangings, dais under the parasol */
  reveal: { pos: [0.4, 3.9, 2.4], look: [0, 1.55, -9.4], fov: 50 },
  /** 1.2 the push toward the chest: treasurer + chest (lid opening) with the Sultan in the background */
  chest: { pos: [1.55, 1.5, -4.75], look: [2.75, 0.95, -7.3], fov: 46 },
  /** 1.3 the dais orbit: start (front-left) ... */
  dais: { pos: [-1.0, 2.2, -3.0], look: [0, 1.4, -9.5], fov: 44 },
  /** ... middle (front-right, low: the decree tumbles down the steps toward the lens) ... */
  dais_orbit_b: { pos: [2.4, 1.15, -4.6], look: [-0.2, 1.1, -9.3], fov: 42 },
  /** ... end (right side: the courtiers' row nodding in the background) */
  dais_orbit_c: { pos: [4.2, 2.3, -6.6], look: [-0.6, 1.35, -9.6], fov: 44 },
  /** 1.4 the treasurer in medium close-up (copper pots + the open chest beside him) */
  treasurer_mcu: { pos: [0.25, 1.6, -3.0], look: [2.2, 1.35, -6.95], fov: 40 },
  /** 1.4 the wipe: the servant crosses right past this lens (servantA -> servantB) */
  servant_wipe: { pos: [0.2, 1.55, -2.95], look: [1.6, 1.3, -7.2], fov: 42 },
  /** 1.5 the Sultan, arms folded (a slightly lower, more heroic MCU) */
  sultan_fold: { pos: [-0.25, 1.35, -5.6], look: [0, 1.62, -9.75], fov: 36 },
  /** 1.5 the coin leaves: from the dais front looking out through the east bay into the bright sky */
  fly_out: { pos: [3.2, 2.2, -6.4], look: [14, 6.5, -5.4], fov: 46 },
  /** 1.5 end of the whip-tilt: outside under the eave, looking up into the bright sky (sky-to-sky dissolve) */
  sky_exit: { pos: [11.2, 3.2, -5.6], look: [30, 22, -4.8], fov: 50 },
  /** extra: backlit beams: from the west aisle looking east into the sun shafts (dust motes, silhouetted pillars) */
  shafts: { pos: [-6.4, 1.7, -2.6], look: [4.0, 2.4, -5.6], fov: 48 },
  /** extra: the painted ceiling and capitals from the floor (insert / transition) */
  ceiling: { pos: [0, 1.8, -2.4], look: [0, 5.9, -6.0], fov: 52 },
};

// ---------------- word-anchored animation ----------------
/** the chest lid: 0 shut .. 1 open (~108 deg), a bouncy ease-out from t0 (default: as the treasurer reveals the
 *  empty chest on "running out of silver", line 2) */
export const chestOpen = (t: number, t0 = 1e6 /* Tughlaq word anchor (stand-in set): never */, dur = 0.45) => clamp01(backOut((t - t0) / dur, 1.7));
const rattle = (t: number, i: number, t0: number) => {
  const u = t - t0 - 0.06 * i;
  if (u < 0 || u > 0.9) return 0;
  return Math.abs(Math.sin(u * 22)) * 0.035 * Math.exp(-u * 5.5);
};

// ---------------- textures only used here ----------------
const valanceTex = () => ctex("ha2_valance", 512, 256, (g) => {
  g.clearRect(0, 0, 512, 256);
  g.fillStyle = HALL_COL.red; g.fillRect(0, 0, 512, 200);
  g.fillStyle = HALL_COL.gold; g.fillRect(0, 0, 512, 28); g.fillRect(0, 168, 512, 14);
  for (let x = 0; x < 512; x += 64) { g.fillStyle = HALL_COL.gold; star8(g, x + 32, 100, 26, 0.6); g.fill(); g.fillStyle = HALL_COL.red; g.beginPath(); g.arc(x + 32, 100, 8, 0, TAU); g.fill(); }
  g.fillStyle = HALL_COL.red; for (let x = 0; x < 512; x += 64) { g.beginPath(); g.moveTo(x, 196); g.quadraticCurveTo(x + 32, 262, x + 64, 196); g.fill(); }
  g.fillStyle = HALL_COL.gold; for (let x = 0; x < 512; x += 64) { g.beginPath(); g.arc(x + 32, 226, 8, 0, TAU); g.fill(); }
});
const darkTex = () => ctex("ha2_dark", 64, 64, (g) => { const gr = g.createLinearGradient(0, 0, 0, 64); gr.addColorStop(0, "#3a2c34"); gr.addColorStop(1, "#5a4044"); g.fillStyle = gr; g.fillRect(0, 0, 64, 64); });
const tableTex = () => ctex("ha2_table", 256, 256, (g) => {
  g.fillStyle = "#6e4228"; g.fillRect(0, 0, 256, 256);
  g.strokeStyle = HALL_COL.gold; g.lineWidth = 8; g.strokeRect(14, 14, 228, 228);
  g.fillStyle = HALL_COL.goldLt; star8(g, 128, 128, 40, 0.6); g.fill();
});
const smokeTex = () => ctex("ha2_smoke", 64, 256, (g) => {
  const gr = g.createLinearGradient(0, 256, 0, 0); gr.addColorStop(0, "rgba(255,255,255,0.0)"); gr.addColorStop(0.15, "rgba(255,255,255,0.55)"); gr.addColorStop(1, "rgba(255,255,255,0)");
  g.fillStyle = gr; g.fillRect(0, 0, 64, 256);
  g.globalCompositeOperation = "destination-in";
  const gx = g.createLinearGradient(0, 0, 64, 0); gx.addColorStop(0, "rgba(0,0,0,0)"); gx.addColorStop(0.5, "rgba(0,0,0,1)"); gx.addColorStop(1, "rgba(0,0,0,0)");
  g.fillStyle = gx; g.fillRect(0, 0, 64, 256);
});

// ---------------- build ----------------
const build = (ctx: SetCtx): SetInstance => {
  const root = new THREE.Group(), b = new Batch(), r = prng(1330);
  const add: AddFn = (g, m, mm) => b.add(g, m, mm);
  const C = HALL_COL, kit = ctx.kit;
  // ---- materials ----
  const gold = metal("ha2_gold", C.gold, { spec: "#fff0c0", shin: 30 });
  const M: HallMats = {
    lacquer: lam("ha2_lacq", () => ({ color: C.lacquer })),
    shaft: lam("ha2_shaft", () => ({ map: lacquerTex() })),
    panel: lam("ha2_panelM", () => ({ map: panelTex("red", C.lacquer, C.gold) })),
    gold,
    stone: lam("ha2_plinth", () => ({ map: plainStone("ha2Plinth", "#ddc59c") })),
    capital: lam("ha2_capitalM", () => ({ map: capitalTex() })),
  };
  const beamM = lam("ha2_beamM", () => ({ map: beamTex() }));
  const floorM = lam("ha2_floorM", () => ({ map: floorTex() }));
  const coffer = [0, 1, 2].map((v) => lam("ha2_cofferM" + v, () => ({ map: cofferTex(v) })));
  const soffit = lam("ha2_soffit", () => ({ map: panelTex("blue", "#2f4a86", C.gold) }));
  const rug = [0, 1].map((v) => lam("ha2_rugM" + v, () => ({ map: rugTex(v) })));
  const rugEdge = lam("ha2_rugEdge", () => ({ color: C.madder }));
  const brocade = lam("ha2_brocadeM", () => ({ map: brocadeTex("red", "#962a26", C.gold) }));
  const brocadeG = lam("ha2_brocadeGM", () => ({ map: brocadeTex("green", "#2f6248", C.goldLt), side: THREE.DoubleSide }));
  const brocadeB = lam("ha2_brocadeBM", () => ({ map: brocadeTex("blue", "#2c3f72", C.goldLt), side: THREE.DoubleSide }));
  const brocadeR = lam("ha2_brocadeRM", () => ({ map: brocadeTex("redH", "#8e2a26", C.goldLt), side: THREE.DoubleSide }));
  const hex = lam("ha2_hexM", () => ({ map: hexTileTex() }));
  const band = lam("ha2_bandM", () => ({ map: archBandTex() }));
  const wallP = lam("ha2_wallP", () => ({ map: wallPanelTex("a") }));
  const plaster = lam("ha2_wallPlaster", () => ({ map: plainStone("ha2WallBack", "#e2cfa8") }));
  const jali = lam("ha2_jaliM", () => ({ map: jaliTex(), alphaTest: 0.5, side: THREE.DoubleSide }));
  const court = lam("ha2_court", () => ({ map: flagstones("ha2Court", ["#dcc29a", "#d2b68e", "#e2caa4", "#ccae86", "#d8bd96"], "#ab8d6a") }));
  const ashlar = masonryTex("ha2Ashlar", { course: [70, 110], block: [140, 260], joint: 7, irregular: 0.06, cols: ["#d8bd94", "#cfb18a", "#dec6a0", "#c8a982"], mortar: "#a58a68", facets: 1, relief: 4 });
  const plinthM = reliefMat("ha2_plinthA", ashlar, 0.6);
  const galleryPl = lam("ha2_gallery", () => ({ map: plainStone("ha2Gallery", "#e3cda4") }));
  const valance = lam("ha2_valanceM", () => ({ map: valanceTex(), side: THREE.DoubleSide, alphaTest: 0.5 }));
  const dark = lam("ha2_darkM", () => ({ map: darkTex() }));
  const mer = lam("ha2_merlon", () => ({ map: plainStone("ha2Merlon", "#e6d0a6") }));

  // ===== platform (hall floor), kerb, steps, and the courtyard =====
  rbox(add, plinthM, -10.6, 10.6, COURT, 0, ZW - 0.6, 4.8, 0.06, { tile: 2 });
  add(quad(V(-10.6, 0.002, 4.8), V(10.6, 0.002, 4.8), V(10.6, 0.002, ZW), V(-10.6, 0.002, ZW), 21.2 / 6.8, (4.8 - ZW) / 6.8), floorM);
  rbox(add, lam("ha2_kerb", () => ({ map: plainStone("ha2Kerb", "#e8d2aa") })), -10.78, 10.78, -0.16, -0.004, ZW - 0.76, 4.98, 0.06, { seg: 2 }); // a moulded lip just proud of the platform's edge
  for (let k = 0; k < 4; k++) rbox(add, plinthM, -4.4, 4.4, COURT, -0.2 * (k + 1) + 0.0, 4.95 + k * 0.32, 4.95 + (k + 1) * 0.32, 0.03, { tile: 2 });
  add(quad(V(-90, COURT, 90), V(90, COURT, 90), V(90, COURT, -80), V(-90, COURT, -80), 180 / 8, 170 / 8), court);

  // ===== rugs (cotton dhurries with knotted fringes) =====
  rugProp(add, rugEdge, -1.05, 1.05, -7.55, 4.6); rugTop(add, rug[0], -1.05, 1.05, -7.55, 4.6);
  rugProp(add, rugEdge, -4.3, -2.6, -4.9, 0.5); rugTop(add, rug[1], -4.3, -2.6, -4.9, 0.5);
  rugProp(add, rugEdge, 2.6, 4.3, -4.9, 0.5); rugTop(add, rug[1], 2.6, 4.3, -4.9, 0.5);
  rugProp(add, rugEdge, -1.65, 1.65, -7.5, -5.7, 0.002); rugTop(add, rug[1], -1.65, 1.65, -7.5, -5.7, 0.021);

  // ===== pillars, beams, coffers with bosses, eaves, roof =====
  for (const x of XS) for (const z of ZS) if (hasPillar(x, z)) hallPillar(add, M, x, z, TOP);
  const roof = new Batch();
  const radd: AddFn = (g, m, mm) => roof.add(g, m, mm);
  const bw = 0.19;
  for (const z of ZS) hallBeam(radd, beamM, gold, -EAVE_X + 0.4, z, EAVE_X - 0.4, z, TOP, CEIL, 2 * bw);
  for (const x of XS) hallBeam(radd, beamM, gold, x, ZW + 0.05, x, EAVE_Z - 0.4, TOP + 0.02, CEIL - 0.02, 2 * bw);
  for (let i = 0; i < XS.length - 1; i++) for (let k = 0; k < ZS.length - 1; k++) {
    const x0 = XS[i] + bw, x1 = XS[i + 1] - bw, z0 = ZS[k + 1] + bw, z1 = ZS[k] - bw;
    const v = Math.abs(XS[i] + XS[i + 1]) < 0.1 && k >= 2 ? 2 : (i + k) % 2;
    radd(quad(V(x0, CEIL, z0), V(x1, CEIL, z0), V(x1, CEIL, z1), V(x0, CEIL, z1)), coffer[v]);
    for (const [a0, a1, c0, c1] of [[x0, x1, z0, z0 + 0.08], [x0, x1, z1 - 0.08, z1], [x0, x0 + 0.08, z0, z1], [x1 - 0.08, x1, z0, z1]] as const)
      rbox(radd, gold, a0, a1, CEIL - 0.08, CEIL + 0.01, c0, c1, 0.025);
    radd(bossGeo(0.3), gold, mtx((x0 + x1) / 2, CEIL, (z0 + z1) / 2));
  }
  const soff = (x0: number, x1: number, z0: number, z1: number) => radd(quad(V(x0, CEIL, z0), V(x1, CEIL, z0), V(x1, CEIL, z1), V(x0, CEIL, z1), Math.max(1, Math.round((x1 - x0) / 1.7)), Math.max(1, Math.round((z1 - z0) / 1.7))), soffit);
  soff(-EAVE_X, -8.5 - bw, ZW, EAVE_Z); soff(8.5 + bw, EAVE_X, ZW, EAVE_Z); soff(-8.5 - bw, 8.5 + bw, 2.6 + bw, EAVE_Z); soff(-8.5 - bw, 8.5 + bw, ZW, -11.0 - bw);
  radd(boxGeo(V(-EAVE_X, CEIL + 0.005, ZW - 0.6), V(EAVE_X, CEIL + 0.55, EAVE_Z), 0, false), lam("ha2_fascia", () => ({ map: panelTex("fascia", C.lacquer, C.gold) })));
  rbox(radd, lam("ha2_cornice", () => ({ map: plainStone("ha2Cornice", "#e6d0a6") })), -EAVE_X - 0.14, EAVE_X + 0.14, CEIL + 0.55, CEIL + 0.72, ZW - 0.74, EAVE_Z + 0.14, 0.05, { seg: 2 });
  merlonsLine(radd, mer, -EAVE_X, EAVE_Z, EAVE_X, EAVE_Z, CEIL + 0.72, { w: 0.6, h: 0.8, th: 0.35, pitch: 1.05 });
  merlonsLine(radd, mer, EAVE_X, EAVE_Z, EAVE_X, ZW - 0.6, CEIL + 0.72, { w: 0.6, h: 0.8, th: 0.35, pitch: 1.05 });
  merlonsLine(radd, mer, -EAVE_X, ZW - 0.6, -EAVE_X, EAVE_Z, CEIL + 0.72, { w: 0.6, h: 0.8, th: 0.35, pitch: 1.05 });
  roof.build(root, true);

  // ===== scalloped valances on the open sides =====
  const valQ = (ax: number, az: number, bx: number, bz: number) => add(quad(V(ax, VAL, az), V(bx, VAL, bz), V(bx, TOP, bz), V(ax, TOP, az), Math.max(1, Math.round(Math.hypot(bx - ax, bz - az) / 1.6)), 1), valance);
  for (let k = 0; k < ZS.length - 1; k++) for (const s of [-1, 1]) valQ(s * (8.5 + 0.22), ZS[k + 1] + 0.25, s * (8.5 + 0.22), ZS[k] - 0.25);
  for (let i = 0; i < XS.length - 1; i++) valQ(XS[i] + 0.25, 2.6 + 0.22, XS[i + 1] - 0.25, 2.6 + 0.22);

  // ===== silk hangings in the side aisles (frame the throne bay from above) =====
  for (const [x, z, mat, s] of [[-3.4, -0.8, brocadeB, 1], [3.4, -0.8, brocadeB, 2], [-3.4, -4.2, brocadeR, 3], [3.4, -4.2, brocadeR, 4], [-6.8, -7.6, brocadeG, 5], [6.8, -7.6, brocadeG, 6]] as const) {
    const hg = hangingProp(1.7, 2.1, mat, s);
    hg.position.set(x, TOP - 0.02, z + 0.22); root.add(hg);
  }

  // ===== back wall: arcade with jali screens, the iwan behind the dais, dado, cornice, curtains =====
  {
    const arches = [-7.0, -3.85, 3.85, 7.0].map((cx) => ({ cx, half: Math.abs(cx) > 5 ? 0.95 : 0.7, base: Math.abs(cx) > 5 ? 0.9 : 0, spring: Math.abs(cx) > 5 ? 3.0 : 2.0, rise: Math.abs(cx) > 5 ? 1.25 : 0.85 }));
    const iw = { cx: 0, half: 2.05, base: MAT_TOP, spring: 3.05, rise: 2.05 };
    add(arcadeWall(2 * EAVE_X, CEIL, 0.6, [...arches, iw], 2), plaster, mtx(0, 0, ZW));
    // jali screens set mid-depth in the outer arches; dark doorways in the inner ones; the iwan's hanging + reveal
    for (const a of arches) {
      if (a.base > 0) add(new THREE.ShapeGeometry(archShape(a.half, a.base, a.spring, a.rise), 12).translate(a.cx, 0, 0), jali, mtx(0, 0, ZW - 0.3));
      else add(new THREE.ShapeGeometry(archShape(a.half, 0, a.spring, a.rise), 12).translate(a.cx, 0, 0), dark, mtx(0, 0, ZW - 0.55));
      add(bevelExtrude(archFrameShape(a.half, 0.16, a.base, a.spring, a.rise), 0.08, 0.02, 1), lam("ha2_archFrame", () => ({ map: panelTex("arch", "#2f4a86", C.gold) })), mtx(a.cx, 0, ZW));
      archFringe(add, gold, mtx(a.cx, 0, ZW + 0.06), a.half, a.spring, a.rise, 0.06);
    }
    const back = new THREE.ShapeGeometry(archShape(iw.half, iw.base, iw.spring, iw.rise), 16);
    { const uv = back.attributes.uv as THREE.BufferAttribute; for (let i = 0; i < uv.count; i++) uv.setXY(i, (uv.getX(i) + iw.half) / 1.4, uv.getY(i) / 1.4); }
    add(back, brocadeG, mtx(0, 0, ZW - 0.58));
    add(bevelExtrude(archFrameShape(iw.half, 0.34, iw.base, iw.spring, iw.rise), 0.12, 0.03, 1.2), lam("ha2_iwanFrame", () => ({ map: panelTex("iwan", "#2f4a86", C.gold) })), mtx(0, 0, ZW));
    archFringe(add, gold, mtx(0, 0, ZW + 0.1), iw.half, iw.spring, iw.rise, 0.09);
    // tied-back curtains in the iwan (cloth with folds, gathered)
    for (const s of [-1, 1]) add(clothGeo(0.9, iw.spring + 0.6 - iw.base, 4, 0.08, { gather: 0.45, seed: s + 3 }), brocadeR, mtx(s * (iw.half - 0.38), iw.spring + 0.6, ZW - 0.12));
    // rectangular frame (alfiz) around the iwan + painted spandrels
    const top = iw.spring + iw.rise + 0.75;
    const sp = new THREE.Shape(); const outer = pointedArch(-iw.half - 0.34, iw.half + 0.34, iw.spring, iw.rise + 0.34, 28);
    sp.moveTo(-iw.half - 0.6, iw.base); sp.lineTo(-iw.half - 0.34, iw.base); for (const [px, py] of outer) sp.lineTo(px, py);
    sp.lineTo(iw.half + 0.34, iw.base); sp.lineTo(iw.half + 0.6, iw.base); sp.lineTo(iw.half + 0.6, top); sp.lineTo(-iw.half - 0.6, top); sp.closePath();
    const spg = new THREE.ShapeGeometry(sp, 8);
    { const uv = spg.attributes.uv as THREE.BufferAttribute; for (let i = 0; i < uv.count; i++) uv.setXY(i, (uv.getX(i) + iw.half + 0.6) / (2 * iw.half + 1.2), (uv.getY(i) - iw.base) / (top - iw.base)); }
    add(spg, lam("ha2_spandrel", () => ({ map: wallPanelTex("sp", "#eddcb8") })), mtx(0, 0, ZW + 0.004));
    for (const [x0, x1, y0, y1] of [[-iw.half - 0.82, -iw.half - 0.6, iw.base, top], [iw.half + 0.6, iw.half + 0.82, iw.base, top], [-iw.half - 0.82, iw.half + 0.82, top, top + 0.22]] as const)
      rbox(add, band, x0, x1, y0, y1, ZW, ZW + 0.1, 0.03);
    // dado tiles, a carved skirting and a cornice band
    add(quad(V(-EAVE_X, 0, ZW + 0.006), V(EAVE_X, 0, ZW + 0.006), V(EAVE_X, 1.1, ZW + 0.006), V(-EAVE_X, 1.1, ZW + 0.006), 2 * EAVE_X / 1.1, 1), hex);
    rbox(add, gold, -EAVE_X, EAVE_X, 1.08, 1.18, ZW, ZW + 0.07, 0.02);
    rbox(add, plinthM, -EAVE_X, EAVE_X, 0, 0.16, ZW, ZW + 0.08, 0.03, { tile: 2 });
    rbox(add, band, -EAVE_X, EAVE_X, CEIL - 0.42, CEIL - 0.18, ZW, ZW + 0.1, 0.03);
    for (const [x0, x1] of [[-EAVE_X, -8.15], [8.15, EAVE_X]] as const) add(quad(V(x0 + 0.1, 1.4, ZW + 0.005), V(x1 - 0.1, 1.4, ZW + 0.005), V(x1 - 0.1, CEIL - 0.55, ZW + 0.005), V(x0 + 0.1, CEIL - 0.55, ZW + 0.005)), wallP);
    // lamp niches between the arches
    for (const x of [-5.45, 5.45]) {
      add(new THREE.ShapeGeometry(archShape(0.32, 1.9, 2.45, 0.42), 8).translate(x, 0, 0), dark, mtx(0, 0, ZW + 0.007));
      add(bevelExtrude(archFrameShape(0.32, 0.07, 1.9, 2.45, 0.42), 0.05, 0.015), gold, mtx(x, 0, ZW));
      add(latheGeo("ha2_nicheLamp", [[0, 0], [0.05, 0], [0.09, 0.03], [0.1, 0.05], [0.06, 0.05], [0, 0.04]], 12), metal("ha2_brass", "#c89a3e", { spec: "#fff0b8", shin: 36 }), mtx(x, 1.9, ZW + 0.12));
    }
  }

  // ===== the dais, bolsters, low table, parasol, lamp stands, censer (HERO PROPS) =====
  root.add(heroProp(kit, "dais", mtx(0, 0, DAIS_Z1), { h: MAT_TOP }, () => daisProp(4.6, DAIS_Z1 - ZW, DAIS_H)));
  root.add(heroProp(kit, "bolster", mtx(0, MAT_TOP + 0.46, -10.55), { h: 1.0 }, () => bolsterProp(3.0, 0.5, brocade)));
  for (const s of [-1, 1]) root.add(heroProp(kit, "bolsterSide", mtx(s * 1.6, MAT_TOP + 0.22, -9.55, Math.PI / 2), { h: 0.48 }, () => bolsterProp(1.45, 0.24, brocade)));
  rbox(add, lam("ha2_tableM", () => ({ map: tableTex() })), 0.98, 1.62, DAIS_H + 0.26, DAIS_H + 0.31, -9.32, -8.78, 0.02, { seg: 2 });
  for (const [dx, dz] of [[-1, -1], [1, -1], [-1, 1], [1, 1]]) add(latheGeo("ha2_tleg", [[0.03, 0], [0.035, 0.05], [0.025, 0.1], [0.04, 0.16], [0.025, 0.22], [0.03, 0.26], [0, 0.26]], 10), gold, mtx(1.3 + dx * 0.26, DAIS_H, -9.05 + dz * 0.22));
  add(latheGeo("ha2_tray", [[0, 0], [0.2, 0], [0.24, 0.02], [0.245, 0.035], [0.22, 0.03], [0, 0.02]], 24), metal("ha2_brass", "#c89a3e", { spec: "#fff0b8", shin: 36 }), mtx(1.3, DAIS_H + 0.31, -9.05));
  root.add(heroProp(kit, "parasol", mtx(0, DAIS_H, -11.1), { h: 2.9 }, () => parasolProp(2.85 - DAIS_H, 1.45)));
  const wicksW: V3[] = [];
  for (const s of [-1, 1]) {
    const ls = lampStandProp(1.75);
    root.add(heroProp(kit, "lampstand", mtx(s * 2.85, 0, -8.3), { h: 1.75 }, () => ls.g));
    for (const w of ls.wicks) wicksW.push([w[0] + s * 2.85, w[1], w[2] - 8.3]);
  }
  root.add(heroProp(kit, "censer", mtx(1.95, 0, -7.75), { h: 0.8 }, () => censerProp()));
  // the royal standards flanking the dais (black silk with a gold border: the Sultanate's Abbasid black) on gold poles
  {
    const blackSilk = lam("ha2_blackSilk", () => ({ map: ctex("ha2_blackSilkT", 256, 512, (g) => {
      g.fillStyle = "#24202a"; g.fillRect(0, 0, 256, 512);
      for (let x = 0; x < 256; x++) { const k = Math.sin((x / 256) * TAU * 3); g.fillStyle = k > 0 ? `rgba(255,255,255,${0.06 * k})` : `rgba(0,0,0,${-0.2 * k})`; g.fillRect(x, 0, 1, 512); }
      g.strokeStyle = HALL_COL.gold; g.lineWidth = 14; g.strokeRect(10, 10, 236, 492);
      g.fillStyle = HALL_COL.gold; star8(g, 128, 190, 46, 0.6); g.fill(); g.fillStyle = "#24202a"; star8(g, 128, 190, 24, 0.6); g.fill();
    }), side: THREE.DoubleSide }));
    for (const sx of [-1, 1]) {
      const px = sx * 2.75, pz = -11.75;
      add(latheGeo("ha2_stdPole", [[0.05, 0], [0.06, 0.06], [0.035, 0.12], [0.032, 4.2], [0.05, 4.25], [0.03, 4.3], [0, 4.3]], 10), gold, mtx(px, 0, pz));
      add(latheGeo("ha2_stdFin", [[0, 0], [0.06, 0], [0.09, 0.08], [0.05, 0.16], [0.07, 0.22], [0.025, 0.3], [0, 0.42]], 10), gold, mtx(px, 4.3, pz));
      add(cachedGeo("ha2_stdBar", () => new THREE.CylinderGeometry(0.02, 0.02, 1.0, 8).rotateZ(Math.PI / 2)), gold, mtx(px, 4.05, pz + 0.04));
      add(clothGeo(0.9, 1.9, 3, 0.07, { seed: sx + 7, hem: 0.08 }), blackSilk, mtx(px, 4.05, pz + 0.06));
    }
  }
  // floor cushions on the side rugs (round, tasselled) and a small casket + rolled decree on the low table
  {
    const cush = [lam("ha2_cushA", () => ({ map: brocadeTex("cushA", "#9c3b2c", HALL_COL.goldLt) })), lam("ha2_cushB", () => ({ map: brocadeTex("cushB", "#2e3f6e", HALL_COL.goldLt) }))];
    for (const sx of [-1, 1]) for (let k = 0; k < 4; k++) {
      const x = sx * (k % 2 ? 2.85 : 4.05), z = -4.5 + k * 1.3;
      add(cachedGeo("ha2_cushion", () => new THREE.SphereGeometry(1, 20, 12).scale(0.32, 0.11, 0.32).translate(0, 0.1, 0)), cush[(k + (sx > 0 ? 1 : 0)) % 2], mtx(x, 0.02, z, k));
    }
    rbox(add, lam("ha2_casket", () => ({ map: panelTex("casket", "#5a3420", HALL_COL.gold) })), 1.16, 1.44, DAIS_H + 0.31, DAIS_H + 0.45, -9.22, -9.02, 0.015, { seg: 2 });
    add(cachedGeo("ha2_scroll", () => new THREE.CylinderGeometry(0.035, 0.035, 0.36, 12).rotateZ(Math.PI / 2)), lam("ha2_paper", () => ({ color: "#efe2c2" })), mtx(1.3, DAIS_H + 0.345, -8.9, 0.3));
  }

  // ===== mint corner, treasure chest, copper pots (HERO PROPS) =====
  const anv = anvilProp();
  root.add(heroProp(kit, "dieLog", mtx(ANVIL_XZ[0], 0, ANVIL_XZ[1], ANVIL_YAW), { h: 0.56, w: 0.8 }, () => anv.g));
  // the mint tools: each its own hero slot (modelled GLBs when present); the dais side (local -z) stays clear
  const ml = (lx: number, ly: number, lz: number, yaw = 0) => mtx(ANVIL_XZ[0], 0, ANVIL_XZ[1], ANVIL_YAW).multiply(mtx(lx, ly, lz, yaw));
  // the hero hammer of the opening close-up: its own slot "mintHammer" (the library hammer.glb carries a modern stamp)
  root.add(heroProp(kit, "mintHammer", ml(-0.12, 0.487, -0.17, -2.19).multiply(new THREE.Matrix4().makeRotationX(-Math.PI / 2)), { h: 0.36 }, () => mintTools.hammer())); // resting on its cheek, head beside the die
  { const tg = mintTools.tongs(); tg.applyMatrix4(ml(0.22, 0, 0.62, 0.5)); root.add(tg); } // procedural only (the library tongs stand upright at 7 m)
  root.add(heroProp(kit, "basket_flat", ml(0.58, 0, 0.62, 0.3), { h: 0.13, w: 0.4 }, () => mintTools.basket()));
  root.add(heroProp(kit, "bucket_wood", ml(0.78, 0, 0.12, 1.1), { h: 0.28, w: 0.36 }, () => mintTools.bucket()));
  const blankM = metal("ha2_blank", "#c2763f", { spec: "#e09a6a", shin: 40 });
  for (let i = 0; i < 11; i++) { const a = i * 2.4, rr2 = 0.03 + 0.09 * ((i * 37) % 10) / 10; add(cachedGeo("ha2_coin", () => new THREE.CylinderGeometry(0.034, 0.034, 0.007, 18)), blankM, ml(0.58 + Math.cos(a) * rr2, 0.075 + (i % 3) * 0.007, 0.62 + Math.sin(a) * rr2).multiply(new THREE.Matrix4().makeRotationX(0.3 * Math.sin(i)))); }
  const ch = chestProp();
  const chestHero = heroProp(kit, "chest", mtx(CHEST_XZ[0], 0, CHEST_XZ[1], CHEST_YAW), { h: 0.92, w: 1.15 }, () => ch.g);
  root.add(chestHero);
  const lid = hingePart(chestHero, findPart(chestHero, "lid", ["lid"]), "back");
  const chestM = mtx(CHEST_XZ[0], 0, CHEST_XZ[1], CHEST_YAW);
  const silver = metal("ha2_silver", "#c9c7c0", { spec: "#ffffff", shin: 50 });
  const coinG = cachedGeo("ha2_coinS", () => new THREE.CylinderGeometry(0.035, 0.035, 0.008, 20));
  const chestCoins: THREE.Mesh[] = [];
  const coinSpots: [number, number, number][] = [[-0.22, 0.12, 0.3], [0.05, -0.08, 1.4], [0.27, 0.1, 2.2]];
  for (const [lx, lz, a] of coinSpots) {
    const m = new THREE.Mesh(coinG, silver); m.castShadow = true; m.receiveShadow = true;
    m.position.copy(V(lx, ch.inner + 0.005, lz).applyMatrix4(chestM)); m.rotation.set(0.04 * Math.sin(a), a, 0.05 * Math.cos(a));
    root.add(m); chestCoins.push(m);
  }
  root.add(heroProp(kit, "pots", mtx(POINTS.potsL[0], 0, POINTS.potsL[2], 0.1), { h: 1.6 }, () => potPileProp(0, true)));
  root.add(heroProp(kit, "pots", mtx(POINTS.potsR[0], 0, POINTS.potsR[2], -0.3), { h: 1.3 }, () => potPileProp(1, false)));

  // ===== outside: garden court, fountain, neem trees, the arcaded gallery all round, gatehouse, domes =====
  {
    // water channel north-south through the court east of the hall + a square fountain basin
    const cw = lam("ha2_channel", () => ({ map: plainStone("ha2Chan", "#d8c09a") })), water = lam("ha2_waterC", () => ({ color: "#4e8aa0" }));
    for (const [x0, x1, z0, z1] of [[19.2, 20.8, -40, 40], [-20.8, -19.2, -40, 40]] as const) {
      rbox(add, cw, x0 - 0.25, x0, COURT, COURT + 0.25, z0, z1, 0.04); rbox(add, cw, x1, x1 + 0.25, COURT, COURT + 0.25, z0, z1, 0.04);
      add(quad(V(x0, COURT + 0.12, z1), V(x1, COURT + 0.12, z1), V(x1, COURT + 0.12, z0), V(x0, COURT + 0.12, z0)), water);
    }
    for (const fx of [20, -20]) {
      rbox(add, cw, fx - 2.4, fx + 2.4, COURT, COURT + 0.45, -2.4, 2.4, 0.06, { seg: 2 });
      add(quad(V(fx - 2.1, COURT + 0.4, 2.1), V(fx + 2.1, COURT + 0.4, 2.1), V(fx + 2.1, COURT + 0.4, -2.1), V(fx - 2.1, COURT + 0.4, -2.1)), water);
      add(latheGeo("ha2_fount", [[0, 0], [0.5, 0], [0.55, 0.12], [0.2, 0.2], [0.14, 0.7], [0.4, 0.78], [0.42, 0.86], [0.1, 0.9], [0.06, 1.2], [0, 1.25]], 18), cw, mtx(fx, COURT + 0.4, 0));
    }
    // flower beds with low hedging along the channels
    for (const s of [-1, 1]) for (const z of [-30, -18, 12, 24, 34]) tree(add, "bush", s * 23, COURT, z, 1.1, z + s, "neem", 1);
    // neem trees in the court
    for (const [x, z, h] of [[-17, 10, 9.5], [16, 12, 10], [-25, -16, 10.5], [24, -19, 9], [-14, 26, 8.5], [27, 7, 9.5], [-30, 3, 10], [31, -6, 9], [14, -32, 10], [-15, -33, 9.5], [0, 30, 9], [-31, 28, 9.5], [30, 30, 10]] as const)
      tree(add, "round", x, COURT, z, h, x * 0.37 + z, "neem", 0);
    // the gallery: a two-storey arcade of pointed arches on all four sides of the court, flat roof, rounded merlons
    const gal = (cx: number, cz: number, len: number, yaw: number) => {
      const m0 = mtx(cx, COURT, cz, yaw), n1 = Math.round(len / 3.6), n2 = Math.round(len / 2.4);
      const a1 = Array.from({ length: n1 }, (_, i) => ({ cx: -len / 2 + (i + 0.5) * (len / n1), half: 1.2, base: 0, spring: 2.6, rise: 1.3 }));
      const a2 = Array.from({ length: n2 }, (_, i) => ({ cx: -len / 2 + (i + 0.5) * (len / n2), half: 0.7, base: 4.9, spring: 6.1, rise: 0.8 }));
      add(arcadeWall(len, 8.2, 0.7, [...a1, ...a2], 2.5), galleryPl, m0);
      add(quad(V(-len / 2, 0, -3.2), V(len / 2, 0, -3.2), V(len / 2, 8.2, -3.2), V(-len / 2, 8.2, -3.2)), dark, m0);   // the gallery's back wall
      rbox(add, galleryPl, -len / 2, len / 2, 4.2, 4.6, -3.2, -0.7, 0.03, { m: m0 });                                // floor between storeys
      rbox(add, galleryPl, -len / 2 - 0.2, len / 2 + 0.2, 8.2, 8.55, -3.4, 0.25, 0.05, { m: m0 });                   // roof + cornice
      rbox(add, band, -len / 2, len / 2, 4.4, 4.8, 0, 0.12, 0.03, { m: m0 });                                         // painted string course
      const p0 = V(-len / 2, 0, 0.1).applyMatrix4(m0), p1 = V(len / 2, 0, 0.1).applyMatrix4(m0);
      merlonsLine(add, mer, p0.x, p0.z, p1.x, p1.z, COURT + 8.55, { w: 0.7, h: 0.95, th: 0.4, pitch: 1.25 });
    };
    gal(0, -46, 92, 0); gal(0, 46, 92, Math.PI); gal(46, 0, 92, Math.PI / 2); gal(-46, 0, 92, -Math.PI / 2);
    // round bastions at the corners, the domed gatehouse on the east gallery, domes beyond the galleries
    const bast = lam("ha2_bast", () => ({ map: ashlar.map }));
    for (const [x, z] of [[46, -46], [46, 46], [-46, 46], [-46, -46]] as const) {
      add(new THREE.CylinderGeometry(3.6, 4.6, 11, 32, 1).translate(0, 5.5, 0), bast, mtx(x, COURT, z));
      merlonsRing(add, mer, x, z, 3.75, COURT + 11, { w: 0.75, h: 1.0, th: 0.45, pitch: 1.4 });
    }
    const domeW = lam("ha2_domeW", () => ({ color: "#f1ece2" }));
    const domeAt = (x: number, z: number, s: number, h0: number) => {
      add(new THREE.CylinderGeometry(4.2 * s, 5.0 * s, h0, 4, 1).rotateY(Math.PI / 4).translate(0, h0 / 2, 0), galleryPl, mtx(x, COURT, z));
      add(octGeo(3.3 * s, 0.7 * s), galleryPl, mtx(x, COURT + h0, z));
      add(latheGeo("ha2_domeL", [[1, 0], [0.99, 0.15], [0.92, 0.42], [0.76, 0.66], [0.52, 0.86], [0.26, 0.97], [0, 1.0]], 28), domeW, mtx(x, COURT + h0 + 0.7 * s, z, 0, 3.1 * s, 3.0 * s, 3.1 * s));
      add(latheGeo("ha2_domeFin", [[0, 0], [0.18, 0], [0.24, 0.1], [0.14, 0.24], [0.2, 0.36], [0.08, 0.5], [0, 0.8]], 10), lam("ha2_finRed", () => ({ color: "#a2493a" })), mtx(x, COURT + h0 + 0.7 * s + 3.0 * s, z, 0, s));
    };
    domeAt(46, -12, 1, 12.5);
    // beyond the galleries: the city (flat-roofed houses with parasol-less roofs, walls, trees) fading into the haze
    const city = lam("ha2_city", () => ({ map: plainStone("ha2City", "#dcc49c") })), cityR = lam("ha2_cityR", () => ({ map: plainStone("ha2CityR", "#c9a27a") }));
    for (let i = 0; i < 70; i++) {
      const a = (i / 70) * TAU + r() * 0.05, d = 62 + r() * 70, x = Math.cos(a) * d, z = Math.sin(a) * d;
      const w = 4 + r() * 6, dd = 4 + r() * 6, h = 4 + r() * 7;
      rbox(add, i % 3 ? city : cityR, x - w / 2, x + w / 2, COURT, COURT + h, z - dd / 2, z + dd / 2, 0.15, { tile: 3 });
      if (i % 4 === 0) tree(add, "round", x + w * 0.8, COURT, z + dd * 0.6, 8 + r() * 3, i, "neem", 2);
    }
    domeAt(66, 22, 1.3, 13); domeAt(-70, -28, 1.5, 14); domeAt(-62, 40, 1.0, 11); domeAt(12, -78, 1.6, 15); domeAt(-24, 72, 1.2, 12); domeAt(70, -48, 1.1, 12);
    // the far ridge closing every horizon: a long hazy rocky ridge with the citadel's walls and round bastions on it
    const ridge = lam("ha2_ridge", () => ({ color: "#b89c78" })), cw2 = lam("ha2_citadel", () => ({ color: "#c2aa86" }));
    for (let i = 0; i < 14; i++) {
      const a = (i / 14) * TAU, d = 260 + 40 * Math.sin(i * 2.3);
      add(cachedGeo("ha2_ridgeG", () => new THREE.SphereGeometry(1, 20, 8, 0, TAU, 0, Math.PI / 2)), ridge, new THREE.Matrix4().compose(V(Math.cos(a) * d, COURT - 2, Math.sin(a) * d), new THREE.Quaternion(), V(90, 16 + 8 * Math.sin(i * 1.7), 50)));
      const wx = Math.cos(a) * (d - 10), wz = Math.sin(a) * (d - 10), wy = COURT + 12 + 6 * Math.sin(i * 1.7);
      rbox(add, cw2, -22, 22, 0, 9, -2.5, 2.5, 0.4, { m: mtx(wx, wy, wz, -a + Math.PI / 2) });
      for (const s2 of [-1, 1]) add(new THREE.CylinderGeometry(3.2, 4.0, 11, 16, 1).translate(0, 5.5, 0), cw2, mtx(wx + s2 * 22 * Math.sin(a), wy, wz - s2 * 22 * Math.cos(a)));
    }
  }
  b.build(root);

  // ===== self-lit bits (NOINK, HDR): lamp flames, brazier coals, niche lamps; incense smoke; birds =====
  const flames: THREE.Mesh[] = [];
  const flameM = glowMat("ha2_flameM", [4.2, 2.3, 0.8]);
  const flameG = cachedGeo("ha2_flame", () => new THREE.SphereGeometry(1, 12, 10).scale(0.02, 0.05, 0.02).translate(0, 0.04, 0));
  for (const p of [...wicksW, [-5.45, 1.97, ZW + 0.12] as V3, [5.45, 1.97, ZW + 0.12] as V3]) { const f = new THREE.Mesh(flameG, flameM); f.position.set(p[0], p[1], p[2]); root.add(noInk(f)); flames.push(f); }
  const brazierW = mintLocal(-0.86, 0.3, 0.72);
  const coals = new THREE.Mesh(cachedGeo("ha2_coalGlow", () => new THREE.SphereGeometry(0.16, 14, 8, 0, TAU, 0, Math.PI / 2).scale(1, 0.25, 1)), glowMat("ha2_coals", [3.0, 0.85, 0.22]));
  coals.position.set(brazierW[0], brazierW[1] - 0.06, brazierW[2]);
  root.add(noInk(coals));
  const smokeM = new THREE.MeshBasicMaterial({ map: smokeTex(), transparent: true, depthWrite: false, opacity: 0.35, color: "#efe4d8", side: THREE.DoubleSide });
  const smoke: THREE.Mesh[] = [];
  for (let i = 0; i < 3; i++) {
    const s = new THREE.Mesh(new THREE.PlaneGeometry(0.22, 1.1, 1, 12).translate(0, 0.55, 0), smokeM);
    s.position.set(POINTS.censer[0], POINTS.censer[1], POINTS.censer[2]); root.add(noInk(s)); smoke.push(s);
  }
  const birds = new Birds(9, [10, 16, -8], 28, 10, 0.7, "#5a4650", 3);
  // painted cartoon clouds high in the east sky (the coin's exit / sky-to-sky dissolve frame is never an empty blue)
  const cmaps = [0, 1, 2, 3].map((k) => cloudHD(k + 10, LOOK.afternoon.cloud));
  const clouds = new CloudLayer(cmaps, [
    { p: [70, 46, -30], w: 46 }, { p: [80, 70, 20], w: 60 }, { p: [55, 88, -6], w: 40 }, { p: [96, 40, 46], w: 70 }, { p: [64, 112, -40], w: 52 },
    { p: [40, 60, 36], w: 34 }, { p: [110, 64, -70], w: 80 }, { p: [-60, 60, -80], w: 70 }, { p: [-90, 44, 30], w: 64 }, { p: [10, 70, -110], w: 70 },
  ]);
  root.add(clouds.group);
  root.add(birds.group);

  // ===== sun shafts through the open sides (east, west, south bays under the valances) =====
  const ops: Opening[] = [];
  for (let k = 0; k < ZS.length - 1; k++) {
    const z0 = ZS[k + 1] + 0.24, z1 = ZS[k] - 0.24;
    ops.push({ o: [8.75, 0, z1], e1: [0, 0, z0 - z1], e2: [0, VAL - 0.05, 0], n: [1, 0, 0] });
    ops.push({ o: [-8.75, 0, z0], e1: [0, 0, z1 - z0], e2: [0, VAL - 0.05, 0], n: [-1, 0, 0] });
  }
  for (let i = 0; i < XS.length - 1; i++) ops.push({ o: [XS[i] + 0.24, 0, 2.85], e1: [XS[i + 1] - XS[i] - 0.48, 0, 0], e2: [0, VAL - 0.05, 0], n: [0, 0, 1] });
  const shafts = new Shafts(ops, { col: [1.0, 0.8, 0.52], k: 0.018, floor: 0.02, maxLen: 16 }); // soft: LOOK v2 adds engine shafts + haze
  root.add(shafts.group);
  hallShaftsRef = shafts;
  void r; void rgba;

  return {
    root,
    update: (fr: SetFrame) => {
      const t = fr.t;
      // chest lid (opens on "running out of silver") + the rattle of the three coins
      const k = chestOpen(t), t0 = 1e6;
      if (lid) lid.rotation.x = -k * (108 * Math.PI) / 180;
      chestCoins.forEach((m, i) => {
        const p = V(coinSpots[i][0], ch.inner + 0.005, coinSpots[i][1]).applyMatrix4(chestM), h = rattle(t, i, t0);
        m.position.set(p.x, p.y + h, p.z);
        m.rotation.x = 0.04 * Math.sin(coinSpots[i][2]) + h * 9 * Math.sin(t * 40 + i);
      });
      flames.forEach((f, i) => { const q = Math.floor(t * 12) + i * 7; f.scale.set(1 + 0.12 * (hh(q, 1) - 0.5), 0.9 + 0.25 * hh(q, 2), 1 + 0.12 * (hh(q, 3) - 0.5)); });
      coals.scale.setScalar(0.96 + 0.08 * hh(Math.floor(t * 6), 9));
      smoke.forEach((s, i) => {
        s.rotation.y = Math.atan2(fr.cam.position.x - s.position.x, fr.cam.position.z - s.position.z);
        s.position.x = POINTS.censer[0] + 0.03 * Math.sin(t * 0.9 + i * 2.1); s.rotation.z = 0.12 * Math.sin(t * 0.7 + i * 1.3);
        s.scale.set(1 + 0.3 * Math.sin(t * 0.5 + i), 0.85 + 0.25 * Math.sin(t * 0.37 + i * 2), 1);
      });
      birds.update(t); clouds.face(fr.cam.position);
      shafts.update(fr.info.sun, fr.cam.position, t);
      standIns(fr, MARKS);
    },
    glows: (fr: SetFrame): GlowPoint[] => {
      const q = Math.floor(fr.t * 12);
      return [
        { p: POINTS.lampL, col: [1.0, 0.62, 0.3].map((c) => c * (0.95 + 0.2 * hh(q, 4))) as V3, r: 2.4 },
        { p: POINTS.lampR, col: [1.0, 0.62, 0.3].map((c) => c * (0.95 + 0.2 * hh(q, 5))) as V3, r: 2.4 },
        { p: [brazierW[0], brazierW[1] + 0.1, brazierW[2]], col: [1.0, 0.42, 0.15], r: 1.7 },
      ];
    },
  };
};

let hallShaftsRef: Shafts | null = null;
/** unit-cube -> world matrices of the sun shafts lit this frame (COINS: put the dust motes inside them) */
export const hallShafts = () => hallShaftsRef?.boxes() ?? [];

export const SET: SetModule = {
  name: "hall", build, VIEWS, MARKS, POINTS, LIGHT: HALL_LIGHT,
  /** hero GLBs found in public/rockets/models/ (world.ts loads them with the Kenney kit) */
  get KENNEY() { return heroModels(HALL_HEROES); },
};
