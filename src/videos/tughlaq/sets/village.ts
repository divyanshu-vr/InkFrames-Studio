// VILLAGE: the goldsmiths' village outside Delhi, 1330 (SEQ 2, lines 6-9, light "day" = midday). Owner SETS-B.
// research/VILLAGE_MARKET_MODERN.md + refs/village, refs/market; the reference town street (study/ref_LC8h): a LOW
// lane packed on both sides with modelled facades, the vanishing point closed off, a painted ground, props near the lens.
// Layout (metres, +y up, the lane runs along z, cameras mostly look north = -z toward Delhi):
//   the lane x in [-2.8, 2.8] from the south entrance (z 34) to the chowk (z -14); 9 + 9 hand-plastered mud houses,
//   7 of them open smithies (W1..W4 left, W5..W7 right; W1 = the forger, where the coin lands);
//   the chowk x in [-13, 13], z in [-14, -38]: pipal on its platform + the tax point (west), hitching post + bullock
//   cart (east), the money changer's takht with the decree against the north-east house, the exit path north;
//   back lanes and courtyards west and east, huts and sheds at the edges, the charas well and the fields (wheat,
//   barley, sugarcane, fallow) with workers, the pond with buffaloes (west), painted distance bands all round, the
//   Delhi walls (stone below, brick above) and the 4-storey Qutb Minar on the northern horizon, kites and black kites.
// Hooks: forge smoke = play("forgeSmoke", ...) at every POINTS.smokeNN when COINS registers it (else a set-owned
// cartoon column); sparks at POINTS.anvilN (the scene's hammer rhythm); hero props via heroprops.ts (GLB slots).
import * as THREE from "three";
import { Batch, V } from "../build";
import type { SetModule, SetInstance, SetCtx, SetFrame, V3, GlowPoint } from "./types";
import { Frame, blockerTest } from "./arch";
import { standIns } from "./standins";
import { tree } from "./nature";
import type { TreeKind } from "./nature";
import { degchiGeo, mudTex, M, PAL, mudHouse, smithyLocal, rb, plank, charpai, grainBin, fodder, haystack, potCluster, lowWall, thornFence, dungStack, roundHut, shed, ladder, metal, cached, basketGeo, potGeo, lotaGeo, U, pick, cropSideTex, doorway, niche, pegs } from "./villagekit";
import type { HouseOpts, Front, SmithyOut } from "./villagekit";
import { takht, taxPoint, hitchingPost, charasWell, bullockCart, looseWheel, qutbMinar, delhiWalls, tiltBalance, panWorld, TAKHT_LOCAL, TAX_LOCAL, sackGeo, hempMat } from "./villagespots";
import type { BalanceRig } from "./villagespots";
import { zebu, smokePlume, fieldWorker } from "./villagelife";
import { panoramaBand, soaringBirds, PaperKites, tuftTex } from "./backdrop";
import { roundBox, blobGeo } from "./organic";
import { hasFx, play } from "../fx2";
import { atIn, smooth, clamp01 } from "../timing";
import { rng, ctex } from "../paint";
import { lam } from "../build";
import { NOINK } from "../ink";

// ======================================================================================================
// layout data (module scope: MARKS / POINTS are published before the set is built)
// ======================================================================================================
const LANE = 2.5, Z0 = 34;
type Spec = { w: number; d: number; h: number; front: Front; o?: Partial<HouseOpts> };
/** the lane rows, south (z 34) to north (z -14) */
const LEFT: Spec[] = [
  { w: 6.2, d: 8, h: 3.0, front: "door", o: { platform: true, art: 0, dung: false, roof: ["charpai", "pots"], window: true } },
  { w: 5.6, d: 8.5, h: 5.9, front: "door", o: { niche: true, roof: ["cloth"] } },
  { w: 5.0, d: 8, h: 3.1, front: "smithy", o: { roof: ["bin"] } },                                   // W1 the forger
  { w: 4.8, d: 8, h: 2.9, front: "smithy", o: { parapet: "merlons", roof: ["fodder"] } },              // W2
  { w: 4.8, d: 7.5, h: 3.2, front: "smithy", o: { roof: ["pots"] } },                                // W3
  { w: 4.8, d: 8, h: 3.0, front: "smithy", o: { parapet: "merlons", roof: ["dung"] } },                // W4
  { w: 5.6, d: 8, h: 6.0, front: "openDoor", o: { platform: true, art: 1, roof: ["charpai"] } },
  { w: 5.4, d: 7.5, h: 2.9, front: "door", o: { niche: true, ladder: -1, roof: ["grain", "pots"] } },
  { w: 5.8, d: 8, h: 3.1, front: "door", o: { window: true, sideVigas: true, roof: ["cloth", "bin"] } },
];
const RIGHT: Spec[] = [
  { w: 6.0, d: 8, h: 3.1, front: "door", o: { platform: true, art: 2, window: true, roof: ["fodder", "charpai"] } },
  { w: 5.4, d: 8.5, h: 5.8, front: "door", o: { niche: true, roof: ["pots"] } },
  { w: 5.0, d: 8, h: 3.0, front: "smithy", o: { roof: ["grain"] } },                                // W5
  { w: 5.8, d: 8, h: 3.2, front: "openDoor", o: { platform: true, window: true, art: 0, roof: ["cloth"] } },
  { w: 4.8, d: 8, h: 3.1, front: "smithy", o: { parapet: "merlons", roof: ["bin"] } },              // W6
  { w: 5.2, d: 7.5, h: 2.9, front: "door", o: { window: true, niche: true, dung: true, roof: ["charpai", "pots"] } },
  { w: 4.8, d: 8, h: 3.2, front: "smithy", o: { roof: ["dung"] } },                                // W7
  { w: 5.4, d: 8, h: 3.0, front: "door", o: { platform: true, art: 1, ladder: 1, roof: ["fodder"] } },
  { w: 5.6, d: 8.5, h: 6.1, front: "door", o: { sideVigas: true, roof: ["grain"] } },
];
const centres = (row: Spec[]) => { let z = Z0; return row.map((s) => { const c = z - s.w / 2; z -= s.w; return c; }); };
const LZ = centres(LEFT), RZ = centres(RIGHT);
/** local -> world for a left-row frame (facade at x = -LANE facing +x) and a right-row frame (facing -x) */
const lw = (zc: number, l: readonly number[]): V3 => [-LANE + l[2], l[1], zc - l[0]];
const rw = (zc: number, l: readonly number[]): V3 => [LANE - l[2], l[1], zc + l[0]];
type Smithy = { side: -1 | 1; zc: number; s: Spec };
const SMITHIES: Smithy[] = [
  ...LEFT.map((s, i) => ({ side: -1 as const, zc: LZ[i], s })).filter((x) => x.s.front === "smithy"),
  ...RIGHT.map((s, i) => ({ side: 1 as const, zc: RZ[i], s })).filter((x) => x.s.front === "smithy"),
];
const smw = (k: number, key: keyof ReturnType<typeof smithyLocal>): V3 => {
  const S = SMITHIES[k], l = smithyLocal(S.s.w, S.s.h)[key];
  return S.side < 0 ? lw(S.zc, l) : rw(S.zc, l);
};
/** the takht (money changer) against the north house of the chowk, facing south (+z): it closes the lane's axis */
const TK = { x: 0.4, z: -30.95 };
const tkw = (l: readonly number[]): V3 => [TK.x + l[0], l[1], TK.z + l[2]];
/** the tax point on the west side of the chowk, facing east (+x) */
const TX = { x: -7.15, z: -19.8 };
const txw = (l: readonly number[]): V3 => [TX.x + l[2], l[1], TX.z - l[0]];
const POST: V3 = [7.6, 0, -20.4], HORSE: V3 = [6.1, 0, -22.4], CART: V3 = [6.2, 0, -27.8], WELL: V3 = [-14, 0, -49];
const PIPAL: V3 = [-5.6, 0, -27.0], POND: V3 = [-62, 0, 8], QUTB: V3 = [-12, 0, -790];

// ======================================================================================================
// MARKS (character feet), POINTS (props, coin path, FX hooks), VIEWS
// ======================================================================================================
export const MARKS: Record<string, V3> = {
  /** 2.1 the forger squats at W1 (the coin lands in his palm); smith2..smith7 squat at the other smithies */
  smith: smw(0, "smith"), smith2: smw(1, "smith"), smith3: smw(2, "smith"), smith4: smw(3, "smith"), smith5: smw(4, "smith"), smith6: smw(5, "smith"), smith7: smw(6, "smith"),
  /** apprentices at the bellows of W1 and W5 */
  helper1: smw(0, "helper"), helper2: smw(4, "helper"),
  /** 2.2 the tax point: the farmer pours copper onto the official's sheet, the scribe writes in the register */
  farmer: txw(TAX_LOCAL.farmer), taxman: txw(TAX_LOCAL.official), scribe: txw(TAX_LOCAL.scribe),
  /** 2.2 the horse trader and the merchant with the sack, by the hitching post (the horse is POINTS.horse) */
  trader: [5.5, 0, -20.0], merchant: [4.3, 0, -21.0],
  /** 2.3-2.6 the money changer, SITTING on his takht (y = the takht top) */
  changer: tkw(TAKHT_LOCAL.sit),
  /** village life: women at a platform / the well / the pond, kids in the lane, a kid carrying pots into W2 */
  woman1: [1.55, 0, 23.6], woman2: [-12.2, 0, -45.6], woman3: [POND[0] + 12, 0, POND[2] + 1.5], kid1: [0.9, 0, 15.5], kid2: [-0.6, 0, 3.0], kidPot: [0.5, 0, 9.5],
  /** the bullock driver on the well ramp, the carter by the cart */
  wellman: [-14.6, 0, -57], carter: [4.9, 0, -26.4],
};
/** the line of villagers with baskets: from the fields up the north path into the chowk to the tax point */
const QUEUE: V3[] = [[-6.2, 0, -70], [-6.4, 0, -63], [-6.6, 0, -56], [-6.7, 0, -49], [-6.7, 0, -42.5], [-6.6, 0, -36.5], [-4.6, 0, -31.6], [-3.4, 0, -24.4]];
QUEUE.forEach((p, i) => { MARKS[`queue${i + 1}`] = p; });

export const POINTS: Record<string, V3> = {
  /** the coin's descent: high over the plain (sky-to-sky match), mid-air over the lane, the forger's palm */
  coinSky: [1.5, 44, -6], coinMid: [-0.6, 13, 22], coinLand: [MARKS.smith[0] + 0.12, 1.02, MARKS.smith[2] + 0.18],
  /** sideways tracking rail (camera) along the left smithies W1 -> W4, and where it looks */
  railA: [1.5, 1.3, 26.0], railB: [1.5, 1.3, 9.0], railLookA: [-2.4, 0.9, 21.0], railLookB: [-2.4, 0.9, 4.0],
  /** the money changer's stall: the decree on the right pole, the spot beside it where a coin shimmers, the touchstone,
   *  the hanging balance's hook and its two pans at rest (gold on the left pan, copper poured on the right), the small
   *  balance, the copper avalanche centre (buries him to the neck) */
  takht: tkw([0, 0, 0]), decree: tkw(TAKHT_LOCAL.decree), decreeCoin: tkw(TAKHT_LOCAL.decreeCoin), touchstone: tkw(TAKHT_LOCAL.touchstone),
  balanceHook: tkw(TAKHT_LOCAL.hook), panGold: tkw([TAKHT_LOCAL.hook[0] - 0.3, TAKHT_LOCAL.hook[1] - 1.05, TAKHT_LOCAL.hook[2]]),
  panCopper: tkw([TAKHT_LOCAL.hook[0] + 0.3, TAKHT_LOCAL.hook[1] - 1.05, TAKHT_LOCAL.hook[2]]), smallScale: tkw(TAKHT_LOCAL.smallScale),
  avalanche: tkw([0.05, 0.43, 0.25]),
  /** the tax point: the sheet the copper is poured onto, the tripod balance hook, three baskets */
  taxSheet: txw(TAX_LOCAL.sheet), tripodHook: txw(TAX_LOCAL.tripodHook), basket1: txw(TAX_LOCAL.basket1), basket2: txw(TAX_LOCAL.basket2), basket3: txw(TAX_LOCAL.basket3),
  /** animals and big props (the horse is CAST's card: hooves here, side view) */
  horse: HORSE, post: POST, cart: CART, zebu1: [8.0, 0, -25.0], well: WELL, pipal: PIPAL, pond: POND,
  /** the kid carrying copper pots into W2 walks from A to B */
  kidPathA: [1.4, 0, 8.0], kidPathB: [-1.7, 0, 14.4],
  /** the far city */
  qutb: [QUTB[0], 82, QUTB[2]], delhiGate: [-26, 8, -718],
};
SMITHIES.forEach((_, k) => {
  POINTS[`anvil${k + 1}`] = smw(k, "anvil"); POINTS[`forge${k + 1}`] = smw(k, "forge"); POINTS[`crucible${k + 1}`] = smw(k, "crucible");
  POINTS[`smoke0${k + 1}`] = smw(k, "smoke");
});
/** forge-smoke sources: the 7 smithy chimneys (smoke01..07, thick) then house chimneys (smoke08.., thinner); filled
 *  in at module load from the same layout the builder uses */
const SMOKE: { p: V3; big: boolean }[] = SMITHIES.map((_, k) => ({ p: smw(k, "smoke"), big: true }));

export const VIEWS: Record<string, { pos: V3; look: V3; fov?: number; roll?: number }> = {
  /** the low lane (reference town street): down the packed lane to the chowk; the money changer's stall closes the
   *  axis, the pipal and the 4-storey Qutb rise behind (the default framing) */
  default: { pos: [0.7, 1.0, 31.5], look: [0.0, 2.6, -32], fov: 46 },
  lane_low: { pos: [0.7, 1.0, 31.5], look: [0.0, 2.6, -32], fov: 46 },
  /** the lane a little higher and further in, the smithy awnings left and right */
  lane_mid: { pos: [0.5, 1.7, 27.5], look: [-0.6, 1.5, 6], fov: 46 },
  /** wide: high above the plain looking north over the village to Delhi */
  wide: { pos: [2, 30, 72], look: [0, 2, -6], fov: 55 },
  /** 2.1 sky-to-sky: open sky with the Qutb and Delhi low on the horizon (the coin comes in from the court) */
  sky_open: { pos: [1, 24, 84], look: [0, 50, -12], fov: 50 },
  /** 2.1 high above the plain looking down into the village and the lane (the coin's descent) */
  sky_high: { pos: [2, 30, 72], look: [0, 2, -6], fov: 55 },
  /** 2.1 following the coin down into the lane toward W1 */
  descent: { pos: [1.8, 8.5, 34.5], look: [MARKS.smith[0], 1.2, MARKS.smith[2]], fov: 50 },
  /** 2.1 the forger's palm (the coin lands), close */
  smith_land: { pos: [MARKS.smith[0] + 1.7, 0.98, MARKS.smith[2] - 1.25], look: [MARKS.smith[0] + 0.1, 0.72, MARKS.smith[2] + 0.1], fov: 34 },
  /** 2.1 the forger at W1, medium shot */
  smith_ms: { pos: [MARKS.smith[0] + 2.9, 1.08, MARKS.smith[2] - 1.45], look: [MARKS.smith[0], 0.72, MARKS.smith[2] + 0.1], fov: 40 },
  /** 2.1 sideways tracking along the left smithies: start (W1) and end (W4); the rail is POINTS.railA -> railB */
  track: { pos: [1.5, 1.3, 26.0], look: [-2.4, 0.9, 21.0], fov: 46 },
  track_end: { pos: [1.5, 1.3, 9.0], look: [-2.4, 0.9, 4.0], fov: 46 },
  /** 2.2 the tax point (farmer, official, scribe, tripod balance) under the pipal */
  tax: { pos: [-1.4, 1.5, -16.4], look: [-6.9, 0.95, -20.2], fov: 44 },
  /** 2.2 the horse trader, the horse and the merchant at the hitching post */
  horse: { pos: [1.2, 1.5, -17.0], look: [6.3, 1.15, -22.0], fov: 44 },
  /** 2.2 crane up over the roofs: smoke columns, the chowk, the queue on the north path, the fields, Delhi */
  roofs: { pos: [0.5, 16, -3], look: [-1, 0, -40], fov: 52 },
  /** looking back south over the rooftops of the whole village (every forge smoking) */
  roofs_back: { pos: [6.5, 16, -44], look: [1, 1.5, 6], fov: 52 },
  /** 2.3 crane down into the money changer's stall (start) */
  changer_high: { pos: [0.5, 6.3, -21.8], look: [0.45, 0.8, -30.5], fov: 46 },
  /** 2.3 the money changer on his takht, medium shot */
  changer_ms: { pos: [0.55, 1.3, -27.6], look: [0.45, 0.95, -31.0], fov: 40 },
  /** 2.4 the snap-zoom target: his face (the copper pile up to his neck) */
  changer_cu: { pos: [0.45, 1.32, -28.85], look: [0.45, 1.22, -31.0], fov: 34 },
  /** 2.3 the hanging balance: one gold coin against the copper */
  scale_cu: { pos: [0.1, 1.3, -28.4], look: [0.0, 1.1, -30.3], fov: 38 },
  /** 2.6 the decree on the post beside the changer (two-shot) */
  decree: { pos: [1.15, 1.42, -28.0], look: [1.05, 1.3, -30.5], fov: 40 },
  /** 2.6 the coin flicked up toward the lens */
  flick: { pos: [0.6, 1.45, -28.4], look: [0.5, 1.75, -30.7], fov: 44 },
  /** village life extras */
  well: { pos: [-8.6, 2.4, -42], look: [-14.6, 0.9, -50], fov: 46 },
  pond: { pos: [-33, 2.0, 12], look: [-45, 0.5, 5], fov: 46 },
};

// ======================================================================================================
// build
// ======================================================================================================
const groundPlane = (b: Batch, mat: THREE.Material, x0: number, x1: number, z0: number, z1: number, y: number, tile: number) => {
  const g = new THREE.PlaneGeometry(x1 - x0, z1 - z0).rotateX(-Math.PI / 2), uv = g.attributes.uv as THREE.BufferAttribute;
  for (let i = 0; i < uv.count; i++) uv.setXY(i, (uv.getX(i) * (x1 - x0)) / tile, (uv.getY(i) * (z1 - z0)) / tile);
  b.add(g, mat, new THREE.Matrix4().makeTranslation((x0 + x1) / 2, y, (z0 + z1) / 2));
};
/** a field plot: crop texture + optional standing crop (a slab with cut-out crop sides) */
const plot = (b: Batch, x0: number, x1: number, z0: number, z1: number, crop: "wheat" | "barley" | "fallow" | "cane", stand: number) => {
  groundPlane(b, M.crop(crop), x0, x1, z0, z1, 0.008, 12);
  if (stand > 0 && crop !== "fallow") {
    const side = M.cropSide(crop === "cane" ? "cane" : crop), top = M.crop(crop), w = x1 - x0, d = z1 - z0, h = stand;
    b.add(new THREE.PlaneGeometry(w - 0.3, d - 0.3).rotateX(-Math.PI / 2), top, new THREE.Matrix4().makeTranslation((x0 + x1) / 2, h * 0.86, (z0 + z1) / 2));
    for (const [px, pz, ry, L] of [[(x0 + x1) / 2, z1 - 0.15, 0, w - 0.3], [(x0 + x1) / 2, z0 + 0.15, Math.PI, w - 0.3], [x1 - 0.15, (z0 + z1) / 2, Math.PI / 2, d - 0.3], [x0 + 0.15, (z0 + z1) / 2, -Math.PI / 2, d - 0.3]] as [number, number, number, number][]) {
      const g = new THREE.PlaneGeometry(L, h).translate(0, h / 2, 0), uv = g.attributes.uv as THREE.BufferAttribute;
      for (let i = 0; i < uv.count; i++) uv.setX(i, (uv.getX(i) * L) / (crop === "cane" ? 3 : 2.2));
      b.add(g, side, new THREE.Matrix4().makeRotationY(ry).setPosition(px, 0, pz));
    }
  }
};
/** bund (raised earth border) between plots */
const bund = (b: Batch, x0: number, z0: number, x1: number, z1: number) => {
  const L = Math.hypot(x1 - x0, z1 - z0), a = Math.atan2(x1 - x0, z1 - z0);
  b.add(cached("vBund", () => roundBox(0.6, 0.22, 1, { r: 0.12, rTop: 0.12, step: 2, tile: 4, bottom: false })), M.mud(PAL.mud3),
    new THREE.Matrix4().compose(V((x0 + x1) / 2, 0, (z0 + z1) / 2), new THREE.Quaternion().setFromAxisAngle(V(0, 1, 0), a), V(1, 1, L)));
};

const build = (ctx: SetCtx): SetInstance => {
  const root = new THREE.Group(), b = new Batch(), dyn = new THREE.Group(), heroes = new THREE.Group();
  root.add(dyn, heroes);
  const blocks = blockerTest(ctx.rays);
  const free = (x: number, z: number, rad: number, h: number) => !blocks(x - rad, x + rad, 0, h, z - rad, z + rad, true);
  const r = rng(4242);
  // ---------------- ground ----------------
  const plainG = new THREE.PlaneGeometry(2600, 2600).rotateX(-Math.PI / 2), puv = plainG.attributes.uv as THREE.BufferAttribute;
  for (let i = 0; i < puv.count; i++) puv.setXY(i, puv.getX(i) * 4.3, puv.getY(i) * 4.3);
  b.add(plainG, M.plain(), new THREE.Matrix4().makeTranslation(0, -0.06, -200));
  groundPlane(b, M.ground(), -70, 70, -80, 70, -0.02, 10);
  groundPlane(b, M.lane(), -LANE, LANE, -14.5, Z0 + 6, 0.012, 5);                       // the lane
  groundPlane(b, M.lane(), -9.2, 9.2, -32.2, -14, 0.01, 5);                              // the chowk
  groundPlane(b, M.lane(), -2.4, 2.4, Z0 + 6, 190, 0.01, 5);                             // road south
  groundPlane(b, M.lane(), -8.6, -4.8, -150, -32, 0.01, 5);                              // exit path north (NW corner)
  groundPlane(b, M.lane(), -20.8, -17.0, -36, 40, 0.01, 5);                              // west back lane
  groundPlane(b, M.lane(), 17.0, 20.8, -36, 40, 0.01, 5);                                // east back lane
  // ---------------- the lane rows ----------------
  const smithies: SmithyOut[] = [];
  const house = (f: Frame, s: Spec, seed: number, lod: 0 | 1 | 2 = 0) => {
    const out = mudHouse(b, f, { w: s.w, d: s.d, h: s.h, seed, front: s.front, lod, ...(s.o ?? {}) }, dyn, heroes);
    if (out.smithy) smithies.push(out.smithy);
    if (out.smithy && lod > 0) SMOKE.push({ p: out.smithy.smoke, big: true });
    else if (out.chimney && SMOKE.filter((x) => !x.big).length < 22) SMOKE.push({ p: out.chimney, big: false });
    return out;
  };
  LEFT.forEach((s, i) => house(new Frame(b, -LANE, 0, LZ[i], Math.PI / 2), s, 100 + i));
  RIGHT.forEach((s, i) => house(new Frame(b, LANE, 0, RZ[i], -Math.PI / 2), s, 200 + i));
  // ---------------- the chowk perimeter (its north house closes the lane axis behind the takht) ----------------
  const chowk: [number, number, number, Spec][] = [
    [-9.2, -16.9, Math.PI / 2, { w: 5.6, d: 7, h: 3.0, front: "door", o: { platform: true, art: 2, roof: ["charpai"] } }],
    [-9.2, -23.4, Math.PI / 2, { w: 7.4, d: 7.5, h: 3.4, front: "openDoor", o: { upper: true, window: true, roof: ["cloth"] } }],
    [-9.2, -29.6, Math.PI / 2, { w: 5.0, d: 7, h: 3.0, front: "door", o: { niche: true, ladder: 1, roof: ["dung", "pots"] } }],
    [9.2, -17.0, -Math.PI / 2, { w: 5.8, d: 7, h: 3.1, front: "door", o: { window: true, art: 0, roof: ["fodder"] } }],
    [9.2, -23.5, -Math.PI / 2, { w: 7.2, d: 7.5, h: 3.3, front: "openDoor", o: { platform: true, upper: true, roof: ["pots"] } }],
    [9.2, -29.8, -Math.PI / 2, { w: 4.8, d: 7, h: 2.9, front: "door", o: { niche: true, roof: ["bin", "charpai"] } }],
    [0.0, -32.2, 0, { w: 9.2, d: 8, h: 3.4, front: "blank", o: { window: false, parapet: "merlons", pegs: false, roof: ["cloth", "pots"] } }],
    [6.9, -32.2, 0, { w: 4.6, d: 7.5, h: 3.1, front: "door", o: { window: true, roof: ["charpai"] } }],
    [-13.2, -32.2, 0, { w: 8.6, d: 7.5, h: 3.2, front: "door", o: { platform: true, window: true, roof: ["grain"] } }],
  ];
  chowk.forEach(([x, z, yaw, s], i) => house(new Frame(b, x, 0, z, yaw), s, 300 + i));
  // the wall behind the money changer: his shop door, a lamp niche, folk art, pegs with pouches and baskets
  const nf = new Frame(b, 0, 0, -32.2, 0);
  doorway(nf, { x: -2.7, w: 0.95, h: 1.8, open: true, seed: 391 });
  niche(nf, 2.75, 1.15, 392);
  nf.geo(cached("vArtQ2", () => new THREE.PlaneGeometry(0.8, 0.8)), M.art(2), -1.25, 2.05, 0.035);
  pegs(nf, 3.6, 2.05, 393);
  // the whitewashed shop front behind the takht with a painted border (frames the changer in his close-ups)
  rb(nf, lam("vWhitewash", () => ({ map: mudTex("ww", "#e9e2d2", 0.35) })), 3.7, 2.35, 0.07, TK.x + 0.15, 0.35, 0.065, { r: 0.04, rTop: 0.06, step: 0.5, seed: 394 });
  nf.geo(cached("vShopBorder", () => new THREE.PlaneGeometry(3.6, 2.25).translate(0, 1.125, 0)), lam("vShopBorderM", () => ({ map: shopBorderTex(), alphaTest: 0.5 })), TK.x + 0.15, 0.4, 0.106);
  // ---------------- background village: rows packed back to back along the back lanes ----------------
  const kinds: Front[] = ["door", "door", "openDoor", "door", "blank", "smithy"];
  type RoofK = NonNullable<HouseOpts["roof"]>[number];
  const roofKinds: RoofK[] = ["charpai", "pots", "bin", "cloth", "dung", "fodder", "grain"];
  /** pack houses along z between z0 and z1 with the facade at x = fx facing yaw (pi/2 = +x, -pi/2 = -x) */
  const packZ = (z0: number, z1: number, fx: number, yaw: number, seed: number, lod: 1 | 2, dep: [number, number]) => {
    let z = z0, i = 0;
    while (z - z1 > 3.6) {
      const w = Math.min(U(r, 4.6, 6.8), z - z1), zc = z - w / 2, k = pick(r, kinds);
      const front: Front = lod === 2 ? "blank" : k === "smithy" && r() < 0.6 ? "door" : k;
      house(new Frame(b, fx, 0, zc, yaw), { w, d: U(r, dep[0], dep[1]), h: U(r, 2.7, 3.5), front, o: {
        upper: r() < 0.3, parapet: r() < 0.28 ? "merlons" : "plain", ladder: lod === 1 && r() < 0.25 ? 1 : 0, dung: r() < 0.25, platform: lod === 1 && r() < 0.25,
        art: lod === 1 && r() < 0.3 ? Math.floor(r() * 3) : undefined, roof: [pick(r, roofKinds), ...(r() < 0.5 ? [pick(r, roofKinds)] : [])] } }, seed + i, lod);
      z -= w; i++;
    }
  };
  // west: second row back-to-back with the lane row (faces the west back lane), third + fourth rows beyond it
  packZ(Z0, -14.2, -17.0, -Math.PI / 2, 400, 1, [6.2, 6.8]);
  packZ(Z0 + 6, -34, -20.8, Math.PI / 2, 440, 1, [6.6, 7.2]);
  packZ(Z0 + 4, -30, -34.6, -Math.PI / 2, 480, 2, [6.4, 7.0]);
  // east, mirrored
  packZ(Z0, -14.2, 17.0, Math.PI / 2, 500, 1, [6.2, 6.8]);
  packZ(Z0 + 6, -34, 20.8, -Math.PI / 2, 540, 1, [6.6, 7.2]);
  packZ(Z0 + 4, -30, 34.6, Math.PI / 2, 580, 2, [6.4, 7.0]);
  // behind the chowk sides (west / east), facing the back lanes
  packZ(-14.2, -32, -16.6, -Math.PI / 2, 620, 1, [6.6, 7.4]);
  packZ(-14.2, -32, 16.6, Math.PI / 2, 640, 1, [6.6, 7.4]);
  /** pack houses along x (facing +z = south when yaw 0, -z = north when yaw PI) */
  const packX = (x0: number, x1: number, fz: number, yaw: number, seed: number, lod: 1 | 2, dep: [number, number]) => {
    let x = x0, i = 0;
    while (x1 - x > 3.6) {
      const w = Math.min(U(r, 4.6, 6.8), x1 - x), xc = x + w / 2;
      house(new Frame(b, xc, 0, fz, yaw), { w, d: U(r, dep[0], dep[1]), h: U(r, 2.7, 3.4), front: lod === 2 ? "blank" : pick(r, kinds.slice(0, 4)), o: {
        upper: r() < 0.3, parapet: r() < 0.3 ? "merlons" : "plain", roof: [pick(r, roofKinds)] } }, seed + i, lod);
      x += w; i++;
    }
  };
  // the north face (behind the chowk north houses, facing the fields) and the south face (facing the road)
  packX(-4.6, 30, -47.6, Math.PI, 660, 1, [6.6, 7.2]);
  packX(-34, -8.8, -40.4, Math.PI, 680, 1, [6.2, 7.0]);
  packX(-34, -2.4, Z0 + 12, 0, 700, 1, [5.6, 6.0]);
  packX(2.4, 34, Z0 + 12, 0, 720, 1, [5.6, 6.0]);
  // courtyard walls closing the alleys where rows meet
  for (const [x, z, yaw, x0, x1] of [[-10.5, Z0 + 4.2, 0, -7.9, 7.9], [10.5, Z0 + 4.2, 0, -7.9, 7.9], [-24.2, Z0 + 4.4, 0, -3.3, 3.3], [24.2, Z0 + 4.4, 0, -3.3, 3.3]] as [number, number, number, number, number][])
    lowWall(new Frame(b, x, 0, z, yaw), x0, x1, 0, 1.4, Math.round(x * 3), [-0.7, 0.7]);
  // huts, sheds, haystacks, dung stacks at the edges
  const edge = new Frame(b, 0, 0, 0);
  for (const [x, z, s] of [[-44, 30, 1], [-47, 20, 2], [44, 26, 3], [47, -6, 4], [-47, -16, 5], [-30, -52, 6], [34, -50, 7], [26, 50, 8], [-26, 52, 9]] as [number, number, number][]) if (free(x, z, 3, 4)) roundHut(b, edge, x, z, U(r, 1.7, 2.1), 2.0, s, r() * 6);
  for (const [x, z, yaw, s] of [[-40, 42, 0.3, 1], [40, 40, -0.4, 2], [-42, -30, 0.2, 3], [40, -32, 2.8, 4], [12, -52, 0, 5], [-24, -48, 0.3, 6]] as [number, number, number, number][]) if (free(x, z, 3, 3)) shed(b, edge, x, z, 4.2, 2.6, s, yaw);
  for (const [x, z, s] of [[-48, 36, 1], [-52, 26, 2], [48, 34, 3], [52, 20, 4], [-24, -60, 5], [-30, -64, 6], [16, -62, 7], [22, -58, 8], [8, 56, 9], [-9, 58, 10], [-38, 50, 11], [40, 54, 12]] as [number, number, number][]) if (free(x, z, 2, 4)) haystack(edge, x, z, U(r, 1.2, 1.6), U(r, 2.6, 3.4), s);
  for (const [x, z, s] of [[-19, 41, 1], [19, 42, 2], [-18.9, -10, 3], [18.9, -11, 4], [-6.5, 52, 5], [5.5, -36.6, 6]] as [number, number, number][]) if (free(x, z, 1.2, 2)) dungStack(edge, x, z, U(r, 0.8, 1.0), U(r, 1.5, 1.9), s);
  // ---------------- story spots ----------------
  const tk = takht(b, new Frame(b, TK.x, 0, TK.z, 0), heroes);
  dyn.add(tk.balance.group);
  const tx = taxPoint(b, new Frame(b, TX.x, 0, TX.z, Math.PI / 2));
  dyn.add(tx.tripod.group);
  hitchingPost(b, new Frame(b, POST[0], 0, POST[2], -Math.PI / 2), heroes);
  bullockCart(b, new Frame(b, CART[0], 0, CART[2], Math.PI + 0.06), true, heroes);
  const well = charasWell(b, new Frame(b, WELL[0], 0, WELL[2], Math.PI / 2), heroes);
  void well;
  // the pipal on its round platform (red threads round the trunk) in the chowk
  rb(new Frame(b, 0, 0, 0), M.mud(PAL.mud2), 4.2, 0.5, 4.2, PIPAL[0], 0, PIPAL[2], { r: 2.05, rTop: 0.12, wob: 0.02, seed: 61, step: 0.4 });
  rb(new Frame(b, 0, 0, 0), M.lime(), 4.26, 0.06, 4.26, PIPAL[0], 0.47, PIPAL[2], { r: 2.08, rTop: 0.03, step: 0.6 });
  tree(b, "pipal", PIPAL[0], PIPAL[2], 14, 7, 0.45);
  for (let k = 0; k < 3; k++) b.add(cached("vThread" + k, () => new THREE.TorusGeometry(0.62 - k * 0.02, 0.018, 6, 24).rotateX(Math.PI / 2)), M.flat("#b03028"), new THREE.Matrix4().makeTranslation(PIPAL[0], 1.3 + k * 0.12, PIPAL[2]));
  // ---------------- lane dressing: props near the lens, ground clutter, spilled copper ----------------
  const lane = new Frame(b, 0, 0, 0), fine = new Batch();
  const W = LANE - 0.42; // wall-base line for props
  const dress: [number, number, string][] = [
    [-W, 32.6, "pots"], [W, 30.6, "baskets"], [-W, 27.0, "wheel"], [W, 25.0, "charpaiUp"], [W, 16.6, "pots"], [-W, 13.0, "baskets"],
    [W, 6.2, "sacks"], [-W, -1.2, "charpaiUp"], [W, -4.0, "baskets"], [-W, -6.6, "pots"], [W, -10.3, "wheel"], [-W, -12.6, "sacks"],
    [-8.2, -14.9, "pots"], [8.3, -26.4, "sacks"], [-8.3, -31.2, "baskets"], [3.9, -31.4, "pots"], [-3.6, -31.5, "baskets"], [8.2, -15.2, "baskets"],
  ];
  dress.forEach(([x, z, kind], i) => {
    const s = 300 + i, side = x < 0 ? 1 : -1;
    if (kind === "pots") potCluster(lane, x, z, s);
    else if (kind === "baskets") { for (let k = 0; k < 3; k++) lane.geo(basketGeo(U(r, 0.24, 0.32), U(r, 0.14, 0.2)), M.basket(), x + U(r, -0.25, 0.25), k === 2 ? 0.17 : 0, z + U(r, -0.4, 0.4)); }
    else if (kind === "wheel") looseWheel(lane, x - side * 0.05, z, side > 0 ? Math.PI / 2 : -Math.PI / 2, 0.22);
    else if (kind === "sacks") { for (let k = 0; k < 3; k++) lane.geo(sackGeo(), hempMat(), x + U(r, -0.2, 0.2), 0, z + U(r, -0.5, 0.5), r() * 3); }
    else if (kind === "charpaiUp") { // a rope bed stood on end against the wall: the classic village image
      const cf = new Frame(b, x - side * 0.05, 0, z, side > 0 ? Math.PI / 2 : -Math.PI / 2);
      cf.m.multiply(new THREE.Matrix4().makeRotationX(-1.32)).multiply(new THREE.Matrix4().makeTranslation(0, -0.42, 0));
      charpai(b, cf, 0, 0, 0, 0, heroes);
    }
  });
  // near-lens foreground for the low lane view (blurred by the lens like the reference's porch posts): copper pots
  // waiting to be melted, piled on a sack, and a cart wheel leaning on them
  lane.geo(sackGeo(), hempMat(), 1.62, 0, 27.6, 0.4);
  for (const [dx, dy, dz, k] of [[-0.12, 0.42, 0.0, 0.2], [0.1, 0.4, 0.14, 0.17], [0.0, 0.58, 0.05, 0.14], [-0.2, 0.0, 0.32, 0.2], [0.18, 0.0, -0.28, 0.18]] as [number, number, number, number][])
    lane.geo(degchiGeo(k, k * 1.05), metal(k > 0.17 ? "copper" : "copperDark"), 1.62 + dx, dy, 27.6 + dz, k * 9);
  looseWheel(lane, 1.98, 28.5, -Math.PI / 2 + 0.25, 0.3);
  // ladders against two lane facades (foreground for the low lane view)
  ladder(new Frame(b, -LANE, 0, LZ[1] - 1.3, Math.PI / 2), 0, 0.03, 3.9);
  ladder(new Frame(b, LANE, 0, RZ[3] + 1.8, -Math.PI / 2), 0, 0.03, 3.7);
  // chowk life: a grain heap on a sheet, a stack of copper pots waiting for the smiths, a lone charpai, pots
  rb(lane, M.sheet(), 2.0, 0.02, 1.5, 3.6, 0, -17.6, { r: 0.05, rTop: 0.01, step: 0.5, tile: 1.4 });
  lane.geo(cached("vGrainHeap", () => blobGeo(1, 1, 3, 0.08, 18)), M.flat("#d2ad5e"), 3.6, 0.02, -17.6, 0, 0.75, 0.34, 0.55);
  charpai(b, lane, -3.4, 0, -16.6, 0.3, heroes);
  // grass tufts, spilled copper and pebbles: thin clutter on the NOINK layer
  const tuft = lam("vTuft", () => ({ map: tuftTex(), alphaTest: 0.5, side: THREE.DoubleSide }));
  const tuftG = cached("vTuftG", () => { const g1 = new THREE.PlaneGeometry(0.5, 0.25).translate(0, 0.125, 0); const g2 = g1.clone().rotateY(Math.PI / 2); return mergeTwo(g1, g2); });
  for (let i = 0; i < 110; i++) {
    const side = i % 2 ? 1 : -1, z = U(r, -14, Z0 + 5), x = side * U(r, LANE - 0.55, LANE - 0.05);
    fine.add(tuftG, tuft, new THREE.Matrix4().compose(V(x, 0, z), new THREE.Quaternion().setFromAxisAngle(V(0, 1, 0), r() * 3), V(U(r, 0.6, 1.3), U(r, 0.6, 1.4), 1)));
  }
  for (let i = 0; i < 80; i++) { const x = U(r, -8.8, 8.8), z = U(r, -31.8, -14.4); if (Math.abs(x) < 2.2 && z > -24) continue; fine.add(tuftG, tuft, new THREE.Matrix4().compose(V(x, 0, z), new THREE.Quaternion().setFromAxisAngle(V(0, 1, 0), r() * 3), V(U(r, 0.6, 1.2), U(r, 0.6, 1.2), 1))); }
  for (let i = 0; i < 160; i++) { const x = (i % 2 ? 1 : -1) * U(r, 17.1, 20.7), z = U(r, -35, 39); fine.add(tuftG, tuft, new THREE.Matrix4().compose(V(x, 0, z), new THREE.Quaternion().setFromAxisAngle(V(0, 1, 0), r() * 3), V(U(r, 0.6, 1.3), U(r, 0.6, 1.3), 1))); }
  const coinG = cached("vCoinG", () => new THREE.CylinderGeometry(0.012, 0.012, 0.004, 10));
  SMITHIES.forEach((_, k) => {
    const a = smw(k, "anvil");
    for (let i = 0; i < 16; i++) { const ang = r() * Math.PI * 2, d = U(r, 0.15, 1.0); fine.add(coinG, metal(r() < 0.8 ? "copper" : "copperDark"), new THREE.Matrix4().compose(V(a[0] + Math.cos(ang) * d, 0.016, a[2] + Math.sin(ang) * d), new THREE.Quaternion().setFromEuler(new THREE.Euler(U(r, -0.2, 0.2), r() * 3, U(r, -0.2, 0.2))), V(1, 1, 1))); }
  });
  for (let i = 0; i < 26; i++) { const z = U(r, -14, Z0 + 4), x = U(r, -1.6, 1.6); fine.add(coinG, metal("copper"), new THREE.Matrix4().compose(V(x, 0.016, z), new THREE.Quaternion().setFromEuler(new THREE.Euler(0, r() * 3, 0)), V(1, 1, 1))); }
  for (let i = 0; i < 46; i++) fine.add(cached("vPebble" + (i % 3), () => blobGeo(1, 1, i % 3, 0.25, 8)), M.flat("#c8b48e"), new THREE.Matrix4().compose(V(U(r, -LANE + 0.2, LANE - 0.2), 0, U(r, -13, Z0 + 4)), new THREE.Quaternion().setFromAxisAngle(V(0, 1, 0), r() * 3), V(U(r, 0.04, 0.09), U(r, 0.025, 0.045), U(r, 0.04, 0.08))));
  const fineG = new THREE.Group(); fine.build(fineG, false); fineG.traverse((o) => o.layers.set(NOINK)); root.add(fineG);
  // ---------------- trees in layers ----------------
  const trees: [TreeKind, number, number, number][] = [
    // in the back lanes (crowns over the roofs, seen from the lane)
    ["neem", -18.9, 28, 10], ["neem", -18.9, 12, 9.5], ["neem", -18.9, -4, 10], ["neem", 18.9, 22, 9.5], ["neem", 18.9, 4, 10.5], ["mango", 18.9, -12, 9], ["neem", -18.9, -24, 9],
    // the north side and the exit path
    ["neem", -10.8, -36.5, 8.5], ["babul", -2.5, -62, 6.5], ["neem", 12, -60, 9],
    // the village edge ring: mango and banyan groves
    ["mango", -48, 40, 9.5], ["mango", 48, 44, 9], ["banyan", -50, -36, 14], ["banyan", 50, 12, 13], ["mango", -50, 4, 10], ["mango", 50, -20, 9.5], ["neem", -30, -60, 9], ["neem", 30, -62, 9.5],
    ["mango", -62, 22, 10], ["neem", 62, -2, 9], ["mango", 60, -34, 9.5], ["neem", -60, -14, 10], ["banyan", -72, -2, 15], ["neem", 26, 62, 9], ["mango", -24, 64, 9.5],
    // fields: babul and lone neems
    ["babul", -16, -84, 6], ["babul", 18, -96, 6.5], ["neem", -34, -116, 9], ["babul", 46, -76, 6], ["neem", 74, -40, 9], ["babul", -74, -36, 6], ["neem", -70, 58, 9], ["babul", 62, 66, 6.5],
    ["babul", 8, 78, 6], ["neem", -16, 100, 9], ["mango", 24, 108, 9], ["babul", -44, 84, 6],
  ];
  trees.forEach(([kind, x, z, h], i) => { if (free(x, z, h * 0.3, h)) tree(b, kind, x, z, h, 30 + i, 0, Math.hypot(x, z) > 70 ? 2 : Math.hypot(x, z) > 40 ? 1 : 0); });
  // ---------------- fields: plots, bunds, standing crops ----------------
  const fieldsN: [number, number, number, number, "wheat" | "barley" | "fallow" | "cane", number][] = [
    [-34, -9, -110, -58, "wheat", 0.9], [-5, 30, -104, -58, "barley", 0.8], [-34, -3, -160, -112, "barley", 0], [3, 36, -160, -106, "wheat", 0], [34, 76, -116, -58, "fallow", 0],
    [-78, -38, -116, -58, "wheat", 0.9], [-70, -46, 26, 58, "cane", 2.6], [46, 74, -40, 0, "wheat", 0.9], [46, 76, 6, 46, "barley", 0.8], [-80, -48, -50, -14, "fallow", 0],
    [-32, -4, 56, 104, "wheat", 0.9], [4, 28, 58, 96, "cane", 2.6], [28, 64, 58, 106, "barley", 0.8], [-66, -34, 56, 100, "fallow", 0],
  ];
  for (const [x0, x1, z0, z1, crop, stand] of fieldsN) {
    const near = Math.hypot((x0 + x1) / 2, (z0 + z1) / 2) < 150;
    plot(b, Math.min(x0, x1), Math.max(x0, x1), z0, z1, crop, near ? stand : 0);
    bund(b, Math.min(x0, x1), z0, Math.min(x0, x1), z1); bund(b, Math.min(x0, x1), z1, Math.max(x0, x1), z1);
  }
  thornFence(new Frame(b, 0, 0, -56.2, 0), -30, -9.4, 0, 3);
  thornFence(new Frame(b, 0, 0, -56.2, 0), -4.2, 26, 0, 4);
  // ---------------- the pond (johad) west of the village ----------------
  const pondShape = new THREE.Shape();
  for (let i = 0; i <= 40; i++) { const a = (i / 40) * Math.PI * 2, rr = 9 + 1.6 * Math.sin(a * 3 + 1) + 0.9 * Math.sin(a * 5); (i ? pondShape.lineTo : pondShape.moveTo).call(pondShape, POND[0] + Math.cos(a) * rr * 1.3, -(POND[2] + Math.sin(a) * rr)); }
  b.add(new THREE.ShapeGeometry(pondShape, 2).rotateX(-Math.PI / 2), lam("vPondW", () => ({ color: "#5d8a8e" })), new THREE.Matrix4().makeTranslation(0, 0.03, 0));
  b.add(cached("vPondBank", () => new THREE.TorusGeometry(1, 0.08, 6, 48).rotateX(Math.PI / 2)), M.mud(PAL.mud3), new THREE.Matrix4().compose(V(POND[0], 0.02, POND[2]), new THREE.Quaternion(), V(12.6, 1, 9.6)));
  const reeds = new Batch();
  for (let i = 0; i < 30; i++) { const a = r() * Math.PI * 2, rr = U(r, 8.6, 10.5); reeds.add(tuftG, tuft, new THREE.Matrix4().compose(V(POND[0] + Math.cos(a) * rr * 1.3, 0, POND[2] + Math.sin(a) * rr), new THREE.Quaternion().setFromAxisAngle(V(0, 1, 0), r() * 3), V(U(r, 1.2, 2.2), U(r, 1.6, 3.0), 1))); }
  const reedG = new THREE.Group(); reeds.build(reedG, false); reedG.traverse((o) => o.layers.set(NOINK)); root.add(reedG);
  for (let k = 0; k < 4; k++) rb(new Frame(b, 0, 0, 0), M.stone(), 2.6 - k * 0.3, 0.16, 0.5, POND[0] + 13.2 - k * 0.45, -0.1 + k * 0.08, POND[2] + 1.5, { r: 0.08, rTop: 0.05, step: 0.6 }, Math.PI / 2);
  // ---------------- the far city and the painted distance ----------------
  delhiWalls(b, -520, 470, -720, 13);
  qutbMinar(b, QUTB[0], QUTB[2], 80);
  const hz = "#e2ddd0";
  panoramaBand(root, [0, 0, -10], 330, -1, 34, { kind: "village", seed: 7, haze: hz, low: [[-14, 12]], segs: 4, px: 4096 });
  panoramaBand(root, [0, 0, -10], 1150, -6, 120, { kind: "hills", seed: 3, haze: hz, low: [[-26, 22]], segs: 4, px: 2048 });
  b.build(root);
  // ---------------- animated / sky ----------------
  const kites = new PaperKites([
    { anchor: lw(LZ[1], [0.5, 3.6, -5]), at: [-9, 24, -6], col: "#9e3a33", col2: "#e8e0cf" },
    { anchor: rw(RZ[8], [0, 3.8, -4]), at: [11, 27, -40], col: "#cfa23a", col2: "#3a4a78" },
    { anchor: [19, 3.4, 14], at: [16, 22, -2], col: "#3a4a78", col2: "#cfa23a" },
  ]);
  root.add(kites.group);
  const smokeTop = SMOKE.slice(0, 30);
  return {
    root,
    update: (fr: SetFrame) => {
      const t = fr.t;
      // bellows squeeze in turn; the coals breathe with them
      smithies.forEach((sm, k) => {
        const ph = t * 1.5 * Math.PI * 2 + k * 1.7;
        sm.bellows.forEach((bl, j) => {
          const s = 0.5 + 0.5 * Math.sin(ph + j * Math.PI);
          bl.o.matrixAutoUpdate = false;
          bl.o.matrix.copy(bl.base).multiply(new THREE.Matrix4().makeScale(1 + 0.05 * (1 - s), 0.66 + 0.34 * s, 1 + 0.08 * (1 - s)));
        });
        const pump = 0.5 + 0.5 * Math.sin(ph * 2), kk = 0.82 + 0.32 * pump;
        (sm.coals.material as THREE.MeshBasicMaterial).color.setRGB(2.3 * kk, 1.05 * kk, 0.45 * kk);
      });
      // the money changer's balance: level, one gold coin tips it ("gold"), copper pours (costs .. hundred), then the
      // copper side crashes down ("ones")
      tiltBalance(tk.balance, balanceTilt(t));
      tiltBalance(tx.tripod, 0.04 * Math.sin(t * 0.9));
      // forge smoke: COINS' effect when registered, else the set's cartoon columns
      const ctx2 = { out: fr.out, cam: fr.info, t, f: fr.f };
      smokeTop.forEach((s, i) => {
        if (hasFx("forgeSmoke")) play("forgeSmoke", ctx2, s.p, { i, big: s.big });
        else smokePlume(fr.out, s.p, t, i + 1, { h: s.big ? 8.5 : 5.5, w: s.big ? 2.1 : 1.5, rate: s.big ? 0.6 : 0.45, dark: s.big });
      });
      // animals, field workers, birds and kites
      zebu(fr.out, fr.info, POINTS.zebu1, t, 1, { mirror: true });
      zebu(fr.out, fr.info, [CART[0] + 1.75, 0, CART[2] + 1.2], t, 2, { mirror: false });
      zebu(fr.out, fr.info, [CART[0] + 1.85, 0, CART[2] - 1.3], t, 3, { mirror: true });
      zebu(fr.out, fr.info, [WELL[0] - 0.5, -0.25, WELL[2] - 6.0], t, 4, { mirror: true });
      zebu(fr.out, fr.info, [WELL[0] + 0.5, -0.25, WELL[2] - 6.3], t, 5, { mirror: true });
      zebu(fr.out, fr.info, [-22, 0, -66], t, 6, { mirror: false });
      zebu(fr.out, fr.info, [52, 0, -4], t, 7, { mirror: true });
      zebu(fr.out, fr.info, [-56, 0, -26], t, 8, { mirror: false });
      zebu(fr.out, fr.info, [6, 0, 62], t, 9, { mirror: true });
      WORKERS.forEach(([x, z, kind], i) => fieldWorker(fr.out, fr.info, [x, 0, z], t, i, kind));
      soaringBirds(fr.out, [0, 0, -20], t, 5, 26, 38, 3);
      soaringBirds(fr.out, [-30, 0, 20], t, 3, 18, 30, 9);
      kites.update(fr.out, t);
      standIns(fr, MARKS);
    },
    glows: () => smithies.map((sm): GlowPoint => {
      const c = new THREE.Vector3(); sm.coals.getWorldPosition(c);
      return { p: [c.x, c.y + 0.35, c.z], col: [1.7, 0.62, 0.22], r: 2.6 };
    }),
  };
};
/** painted border of the money changer's whitewashed shop front: an ochre band with indigo dots and a vine frieze */
const shopBorderTex = () => ctex("vShopBorderT", 512, 320, (g) => {
  g.clearRect(0, 0, 512, 320);
  g.fillStyle = "#94553a"; g.fillRect(0, 0, 512, 18); g.fillRect(0, 0, 18, 320); g.fillRect(494, 0, 18, 320);
  g.fillStyle = "#3a4a78"; for (let x = 30; x < 500; x += 26) { g.beginPath(); g.arc(x, 30, 5, 0, Math.PI * 2); g.fill(); }
  for (let y = 46; y < 300; y += 26) for (const x of [30, 482]) { g.beginPath(); g.arc(x, y, 5, 0, Math.PI * 2); g.fill(); }
  g.strokeStyle = "#5a7a4a"; g.lineWidth = 4; g.beginPath(); for (let x = 40; x <= 472; x += 4) g.lineTo(x, 50 + Math.sin(x * 0.07) * 8); g.stroke();
  g.fillStyle = "#94553a"; for (let x = 52; x < 472; x += 45) { g.beginPath(); g.ellipse(x, 50 + Math.sin(x * 0.07) * 8 - 9, 6, 10, 0.4, 0, Math.PI * 2); g.fill(); }
});
/** the money changer's balance beam tilt (rad, + = the copper pan side down) at story time t: level with a little
 *  sway, tipped by the gold coin ("gold"), creeping back as the copper pours ("costs" .. "hundred"), then crashing
 *  down on "ones" with a damped bounce (line 8). Pure function of t (the set animates the rig with it). */
export const balanceTilt = (t: number) => {
  const tg = atIn(8, "gold"), tc = atIn(8, "costs"), th = atIn(8, "hundred"), to = atIn(8, "ones");
  let a = 0.02 * Math.sin(t * 1.3);
  if (t > tg) a = -0.2 * smooth((t - tg) / 0.25) + 0.015 * Math.sin(t * 6) * Math.exp(-(t - tg) * 2);
  if (t > tc) a = -0.2 + 0.12 * clamp01((t - tc) / Math.max(0.3, th - tc + 0.4)) + 0.01 * Math.sin(t * 9);
  if (t > to - 0.05) { const u = t - (to - 0.05); a = 0.42 - 0.12 * Math.exp(-u * 6) * Math.cos(u * 22); }
  return a;
};
/** world position of a pan bowl of the money changer's balance at time t (side -1 = the gold pan, +1 = the copper
 *  pan): for COINS to drop the gold coin / pour the copper exactly into the moving pans */
export const balancePanAt = (side: -1 | 1, t: number): V3 => {
  const a = balanceTilt(t), half = 0.3, drop = 0.95, H = tkw(TAKHT_LOCAL.hook);
  const x = side * half * Math.cos(a) - 0.13 * Math.sin(a), y = -side * half * Math.sin(a) - 0.13 * Math.cos(a);
  return [H[0] + x, H[1] + y - drop + 0.03, H[2]];
};
/** far field workers (reapers, women with sheaves): positions in the plots around the village */
const WORKERS: [number, number, "reap" | "carry"][] = [
  [-20, -70, "reap"], [-16, -74, "reap"], [-12, -68, "carry"], [10, -76, "reap"], [14, -82, "reap"], [20, -72, "carry"], [-26, -88, "reap"], [24, -94, "reap"],
  [-56, -74, "reap"], [-50, -80, "carry"], [56, -22, "reap"], [60, -14, "reap"], [-14, 72, "reap"], [-20, 80, "carry"], [44, 74, "reap"], [-2, -66, "carry"],
];
const mergeTwo = (a: THREE.BufferGeometry, c: THREE.BufferGeometry) => {
  const out = new THREE.BufferGeometry();
  for (const k of ["position", "normal", "uv"]) {
    const A = a.attributes[k] as THREE.BufferAttribute, C = c.attributes[k] as THREE.BufferAttribute;
    out.setAttribute(k, new THREE.Float32BufferAttribute([...(A.array as Float32Array), ...(C.array as Float32Array)], A.itemSize));
  }
  const ia = a.index ? Array.from(a.index.array) : [], ic = c.index ? Array.from(c.index.array) : [];
  out.setIndex([...ia, ...ic.map((v) => v + (a.attributes.position as THREE.BufferAttribute).count)]);
  return out;
};
void panWorld; void cropSideTex; void plank; void grainBin; void fodder; void potGeo; void lotaGeo; void dungStack;
export type { BalanceRig };

export const SET: SetModule = { name: "village", build, VIEWS, MARKS, POINTS, KENNEY: [], LIGHT: "day" };
