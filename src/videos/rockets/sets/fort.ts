// FORT: Tughlaqabad, 1330 (SEQ 4 lines 11-12 at golden hour, SEQ 6 line 14 at sunset). Owner SETS-A.
// research/COURT_FORT_COSTUME.md §2 + the reference's backlit horse shot (study/ref_LC8h): the queue walks TOWARD the
// lens out of a low sun, glowing dust haze, a glare star, long shadows toward the camera, walls framing the approach.
// Layout (m, +y up, plain y = 0; OUTSIDE = +z (south: the plain, the queue, the lake), INSIDE = -z (the heaps, the
// city)):
//  - the main wall: outer face line z = 0 at the walk (12.5 m), battered 78 deg, 5 m thick, close-set round bastions
//    every 26 m with arrow-slit tiers and ROUNDED merlons;
//  - the GATE at x = 0 between two big bastions (x +-12): a pointed arch with dressed voussoirs and a lotus-bud fringe,
//    the TREASURY DOORS (hero "doors": doorL / doorR) with the gold and silver glinting behind them in the passage;
//    the Sultan's TERRACE on the gatehouse (y 15.2) with a carpet, a bolster and his red parasol;
//  - a BARBICAN: two battered walls (x +-9, z 10..34) with end bastions framing the approach road;
//  - the road and the QUEUE polyline from the horizon (z 820) to the gate; thorn scrub, acacias and rocks;
//  - the dammed LAKE south-west with Ghiyasuddin's tomb on its walled island and the 27-arch causeway; ADILABAD on its
//    hill south-east; hazy ridges closing every horizon; birds; smoke from the city;
//  - inside: the HEAPS anchors (coins.ts draws the growing copper hills there; heapY() = its surface) rising above
//    the battlements, the city grid, the citadel with the palace's gold glint.
// Lights: main's "golden" (4.x) and "sunset" (6.x); fort_golden_front previews the inward views. Per frame: doors,
// glints, haze, glare, birds, smoke.
import * as THREE from "three";
import { Batch, V, lam, quad } from "../build";
import { ctex, cloudHD } from "../paint";
import { NOINK } from "../ink";
import { atIn, hh, clamp01 as c01 } from "../timing";
import { registerLight, LIGHTS, LOOK } from "../lights";
import { registerGrade, GRADES } from "../grade";
import { standIns } from "./standins";
import { waterMaterial } from "../water";
import { mergeGeometries as mergeGeos } from "three/examples/jsm/utils/BufferGeometryUtils.js";
import { prng, CloudLayer, plainStone } from "./pal_kit";
import type { SetModule, SetInstance, SetCtx, SetFrame, V3, GlowPoint } from "./types";
import {
  TAU, U, mtx, metal, glowMat, noInk, cachedGeo, rbox, bevelExtrude, latheGeo, heroProp, heroModels, findPart, hingePart, Birds, tree, archShape, archFrameShape,
  backOut, sstep, coinPileTex, merlonGeo, pointedArch,
} from "./setsa_kit";
import type { AddFn } from "./setsa_kit";
import {
  FORT_COL, fortMats, batteredWall, bastion, parapet, GATE as GA, gateDoorsProp, tomb, rockGeo, SunFX, earthTex, roadTex, stuccoTex, boxUVWorld, quartzite, friezeStoneTex,
} from "./fortkit";
import { bolsterProp, parasolProp, brocadeTex, rugTex, chestProp, archFringe, ogeeCorbelGeo } from "./hallkit";

// ---------------- lights ----------------
/** shot 5 uses main's "golden", shot 7 main's "sunset" (lights.ts, SETS-B: the violet sits in the SHADE multiplier so
 *  copper / brass stay warm metal in shade while stone goes violet). FORT_GOLDEN_FRONT is a preview helper: the same
 *  golden hour lit from behind the lens (the inward views as shot 5 lights them when its frozen sun sits low in the
 *  south, out beyond the queue: see fortSunAz). */
export const FORT_GOLDEN = "golden", FORT_SUNSET = "sunset", FORT_GOLDEN_FRONT = "fort_golden_front";
registerLight(FORT_GOLDEN_FRONT, { ...LIGHTS[FORT_GOLDEN], az: 160, el: 9 }, LOOK[FORT_GOLDEN]);
registerGrade(FORT_GOLDEN_FRONT, GRADES[FORT_GOLDEN] ?? GRADES.day);
/** az (deg) to give a light preset so that a shot whose mean view direction is (dx, dz) gets its frozen sun low in
 *  the SOUTH (+z, out beyond the queue): world.ts measures az from the mean view direction (positive toward +x when
 *  looking along -z... i.e. the same convention as shotSun) */
export const fortSunAz = (dx: number, dz: number, sunX = -0.15, sunZ = 1) => {
  const f = Math.atan2(dz, dx), s = Math.atan2(sunZ, sunX); // shotSun: sun = mean view dir rotated by +az in the (x, z) plane
  let a = ((s - f) * 180) / Math.PI; while (a > 180) a -= 360; while (a < -180) a += 360;
  return a;
};

// ---------------- layout ----------------
export const WALK_Y = 12.5;
const T = 5, TERR_Y = 15.2, GB_X = 12, GB_Z = 3.5, GB_R0 = 8.0, GB_R1 = 6.4, GB_H = 16.6, GH_X = 7, GH_ZF = 3.0, GH_ZB = -5;
const BASTIONS = [36, 62, 88, 114, 140, 166, 192, 218, 244].flatMap((x) => [x, -x]);
/** hero props this set can take as GLBs (public/rockets/models/<name>.glb) */
export const FORT_HEROES = ["doors", "bolsterFort", "parasol"] as const;

/** the treasury doors (the gate leaves): 0 shut .. 1 open (~95 deg, inward), easing open with a small overshoot from
 *  t0 (default: 2 f before "real gold and silver", line 11). Pure function of t. */
export const gateOpen = (t: number, t0 = 1e6 /* Tughlaq word anchor (stand-in set): never */, dur = 1.0) => c01(backOut((t - t0) / dur, 0.9));

// ---------------- anchors ----------------
export const GATE: V3 = [0, 0, 0];
/** the queue from the horizon to the gate (a polyline for walkers on the road; y = ground): they walk TOWARD the
 *  lens of queue_low / aerial, out of the low sun (VISUAL_PLAN 4.3) */
export const QUEUE: V3[] = [[30, 0, 820], [-40, 0, 640], [25, 0, 470], [-22, 0, 330], [14, 0, 210], [-8, 0, 120], [3, 0, 64], [0, 0, 30], [0, 0, 7]];
const queueCurve = new THREE.CatmullRomCurve3(QUEUE.map((p) => V(...p)));
/** a point on the queue road (0 = the horizon end, 1 = at the gate) */
export const queueAt = (u: number): V3 => { const p = queueCurve.getPointAt(c01(u)); return [p.x, 0, p.z]; };
/** copper heap ANCHORS inside the walls (coins.ts heap() draws the growing inked mound + the coins here): centre on the
 *  ground, base radius r, full height h. Grown, every heap rises above the battlements (~14.6 m) and its foot stays
 *  >= 10 m inside the wall's inner face (z -5). */
export const HEAPS: { p: V3; r: number; h: number }[] = [{ p: [-21, 0, -42], r: 27, h: 22 }, { p: [22, 0, -50], r: 29, h: 25 }, { p: [-1, 0, -86], r: 38, h: 31 }];
/** surface height of heap i at world (x, z) for mound scale s (0..1), with the SAME profile as coins.ts heapY (rounded
 *  top, concave flanks): marks on the slopes and the summit stay on the drawn mound */
export const heapY = (i: number, x: number, z: number, s = 1) => {
  const H = HEAPS[i], q = Math.hypot(x - H.p[0], z - H.p[2]) / Math.max(1e-3, H.r * s);
  if (q >= 1) return 0;
  const u = Math.min(1, q), sm = 1 - 3 * u * u + 2 * u * u * u;
  return H.h * s * (0.74 * sm + 0.26 * (1 - u));
};

export const MARKS: Record<string, V3> = {
  /** 4.2 / 6.x the Sultan at the terrace parapet (in a crenel; visible from the chest up from outside) */
  sultan: [-0.65, TERR_Y, 2.2],
  /** 4.1 slumped against the bolster on the terrace carpet (seat surface) */
  sultanSlump: [-0.9, TERR_Y + 0.06, -0.55],
  /** the treasurer beside him (4.1 smug, 4.2 faints backwards toward treasurerFaint) */
  treasurer: [-2.55, TERR_Y, 1.75], treasurerFaint: [-3.0, TERR_Y, 0.2],
  /** 4.1 the treasurer standing smug beside the slumped Sultan */
  treasurerSmug: [0.7, TERR_Y, -1.2],
  /** the herald with the drum on the terrace */
  herald: [-4.6, TERR_Y, 1.25],
  /** 6.2 the goldsmith pops up from behind the merlon right of the Sultan (terrace floor; he rises from y - 0.9) */
  smithPop: [0.42, TERR_Y, 2.3],
  /** 6.2 alternative: he climbs up the OUTSIDE face of the parapet (outside the wall, feet ~1 m below the terrace) */
  smithClimb: [0.45, TERR_Y - 1.05, 3.45],
  /** 6.2 "a hand rises beside him... then another": two more forgers rising behind the next merlons */
  hands1: [-2.95, TERR_Y, 2.0], hands2: [1.75, TERR_Y, 2.0],
  /** gate guards outside the treasury doors */
  gateGuard1: [-3.4, 0, 5.2], gateGuard2: [3.4, 0, 5.2],
  /** 4.4 the treasurer sits tiny on the big heap's summit (full growth); workers shovelling on the slopes */
  summit: [HEAPS[1].p[0], HEAPS[1].h, HEAPS[1].p[2]],
  shovel1: [HEAPS[0].p[0] + 6, heapY(0, HEAPS[0].p[0] + 6, HEAPS[0].p[2] + 4), HEAPS[0].p[2] + 4],
  shovel2: [HEAPS[2].p[0] - 9, heapY(2, HEAPS[2].p[0] - 9, HEAPS[2].p[2] + 8), HEAPS[2].p[2] + 8],
  shovel3: [HEAPS[1].p[0] - 7, heapY(1, HEAPS[1].p[0] - 7, HEAPS[1].p[2] + 3), HEAPS[1].p[2] + 3],
};
export const POINTS: Record<string, V3> = {
  /** the gate (treasury doors) centre on the ground; the treasure glinting in the passage behind them */
  gate: GATE, doors: [0, 3.5, 0], treasure: [0, 0.8, -2.6],
  /** heap centres, the queue's ends */
  heap1: HEAPS[0].p, heap2: HEAPS[1].p, heap3: HEAPS[2].p, queueHead: QUEUE[QUEUE.length - 1], queueTail: QUEUE[0],
  /** 4.1 the copper rain falls onto the slumped Sultan from here; 6.1 he holds the coin up to the sky about here */
  rainTop: [-0.9, TERR_Y + 9, -0.4], coinUp: [-0.5, TERR_Y + 2.5, 2.0],
  /** landmarks: the tomb, the causeway's ends, Adilabad, the palace's gold glint, city smoke */
  tomb: [-122, 1.3, 378], causewayN: [-122, 0, 196], causewayS: [-122, 0, 350], adilabad: [118, 30, 610], palaceGlint: [-118, 30, -238],
  smoke1: [-60, 6, -140], smoke2: [70, 6, -170], smoke3: [-20, 6, -230],
};

// ---------------- views (9:16; faces above ~58 % of the frame height) ----------------
export const VIEWS: Record<string, { pos: V3; look: V3; fov?: number; roll?: number }> = {
  default: { pos: [-70, 2.4, 470], look: [-118, 8, 360], fov: 40 },
  /** outside, establishing: low from across the lake: tomb + causeway in front, the wall of round bastions behind */
  establishing: { pos: [-88, 14, 520], look: [-112, 6, 300], fov: 40 },
  /** the gate from the plain, between the barbican walls */
  wide: { pos: [-5, 2.2, 46], look: [0, 9, 0], fov: 52 },
  gate: { pos: [-5, 2.2, 46], look: [0, 9, 0], fov: 52 },
  /** 4.1 the Sultan slumped against his bolster + the treasurer, from above the parapet (copper rains in from the top) */
  terrace: { pos: [1.9, 16.85, 1.75], look: [-0.95, 15.75, -0.75], fov: 46 },
  /** 4.2 / 6.1 low angle up at the Sultan at the parapet against the sky */
  terrace_low: { pos: [-1.1, 14.3, 7.2], look: [-0.6, 16.5, 2.2], fov: 42 },
  /** 4.2 the quick tilt down to the treasury doors (same lens position as terrace_low) */
  doors: { pos: [-1.1, 14.3, 7.2], look: [0, 3.6, 0.6], fov: 48 },
  /** 4.3 start of the fly-out: over the Sultan's shoulder, out over the barbican to the queue and the low sun */
  over_shoulder: { pos: [-1.6, 17.6, -1.4], look: [1, 7, 70], fov: 46 },
  /** 4.3 the big aerial: high over the barbican, the queue snaking to the horizon toward the lens, lake + tomb right,
   *  Adilabad left, backlit by the low sun */
  aerial: { pos: [4, 46, -18], look: [-22, 0, 190], fov: 50 },
  /** 4.3 the low horse-shot variant: on the road in the barbican's mouth, walkers come toward the lens out of the sun */
  queue_low: { pos: [1.2, 1.25, 16], look: [-2, 3.0, 110], fov: 62 },
  /** 4.4 start of the arc over the wall (outside, above the battlements) ... */
  wall_over: { pos: [-15, 22, 21], look: [-5, 13, -24], fov: 48 },
  /** ... looking down into the fort: the copper hills rising inside the walls */
  heaps_reveal: { pos: [-22, 31, 15], look: [2, 10, -62], fov: 50 },
  /** 4.4 the slow rise: from outside, the heaps' tops above the battlements like hills behind the wall */
  heaps_top: { pos: [14, 4.0, 128], look: [0, 15.5, -40], fov: 30 },
  /** 6.1 the heroic sunset low angle (closer than terrace_low) */
  punch_low: { pos: [-1.2, 14.6, 6.3], look: [-0.55, 16.9, 2.2], fov: 42 },
  /** 6.2 the two-shot: the Sultan and the goldsmith popping up beside him */
  punch_two: { pos: [0.1, 16.3, 8.2], look: [-0.12, 16.55, 2.25], fov: 36 },
};

// ---------------- textures only used here ----------------
const goldPile = () => coinPileTex("goldPile", ["#e0b04a", "#ecc35c", "#d2a03e", "#f2d27a"], "#8a6420", "#fff6d8", 26);
const silverPile = () => coinPileTex("silverPile", ["#bfbdb6", "#cfcdc6", "#adaba4", "#dddbd4"], "#6e6c68", "#ffffff", 26);
const smokeTex = () => ctex("ft_smoke", 64, 256, (g) => {
  const gr = g.createLinearGradient(0, 256, 0, 0); gr.addColorStop(0, "rgba(255,255,255,0.0)"); gr.addColorStop(0.1, "rgba(255,255,255,0.5)"); gr.addColorStop(1, "rgba(255,255,255,0)");
  g.fillStyle = gr; g.fillRect(0, 0, 64, 256);
  g.globalCompositeOperation = "destination-in";
  const gx = g.createLinearGradient(0, 0, 64, 0); gx.addColorStop(0, "rgba(0,0,0,0)"); gx.addColorStop(0.5, "rgba(0,0,0,1)"); gx.addColorStop(1, "rgba(0,0,0,0)");
  g.fillStyle = gx; g.fillRect(0, 0, 64, 256);
});

// ---------------- terrain ----------------
const LAKE = { x: -128, z: 372, rx: 96, rz: 78 };
const TOMB: [number, number] = [-122, 378];
const ADIL: [number, number] = [118, 610];
const inLake = (x: number, z: number) => { const a = Math.atan2(z - LAKE.z, x - LAKE.x), k = 1 + 0.12 * Math.sin(a * 3 + 1) + 0.07 * Math.sin(a * 7); return Math.hypot((x - LAKE.x) / LAKE.rx, (z - LAKE.z) / LAKE.rz) / k; };
let roadPts: THREE.Vector3[] | null = null;
const roadDist = (x: number, z: number) => { roadPts ??= queueCurve.getSpacedPoints(160); let d = Infinity; for (const p of roadPts) d = Math.min(d, (p.x - x) ** 2 + (p.z - z) ** 2); return Math.sqrt(d); };
/** ground height: the plain at 0, the lake basin (water at -1.2), the tomb island mound, gentle far swells */
export const groundY = (x: number, z: number) => {
  let y = 0;
  const l = inLake(x, z);
  if (l < 1.12) y -= 2.6 * sstep(1.12, 0.86, l);
  const di = Math.hypot(x - TOMB[0], z - TOMB[1]);
  if (di < 46) y = Math.max(y, 1.3 * sstep(46, 30, di) - 2.6 * (1 - sstep(46, 30, di)));
  const far = sstep(160, 420, Math.hypot(x, z - 120));
  y += far * (2.5 * Math.sin(x / 95 + 1.3) * Math.sin(z / 80) + 1.5 * Math.sin(x / 41 + z / 57));
  return y;
};

/** a cusped (multifoil) depressed pointed arch intrados from (x0, y0) to (x1, y0), `rise` above the springing: a
 *  pointed arch squashed to the rise (vertical at the feet, pointed crown), with `lobes` scallops cut into the stone
 *  (cusp tips stand A into the opening; an odd count keeps a lobe on the crown) */
const cuspedArch = (x0: number, x1: number, y0: number, rise: number, lobes: number, A: number, seg = 126): [number, number][] => {
  const w = x1 - x0, k = rise / (w * 0.6);
  const p = pointedArch(x0, x1, 0, w * 0.6, seg).map(([x, y]) => [x, y0 + y * k] as [number, number]);
  const L = [0];
  for (let i = 1; i < p.length; i++) L.push(L[i - 1] + Math.hypot(p[i][0] - p[i - 1][0], p[i][1] - p[i - 1][1]));
  return p.map(([x, y], i) => {
    const a = p[Math.max(0, i - 1)], b2 = p[Math.min(p.length - 1, i + 1)], tx = b2[0] - a[0], ty = b2[1] - a[1], tl = Math.hypot(tx, ty) || 1;
    const f = ((L[i] / L[L.length - 1]) * lobes) % 1, off = A * (1 - Math.sin(Math.PI * f));
    return [x + (ty / tl) * off, y - (tx / tl) * off] as [number, number];
  });
};

// ---------------- build ----------------
const build = (ctx: SetCtx): SetInstance => {
  const root = new THREE.Group(), b = new Batch(), r = prng(1321), kit = ctx.kit;
  const add: AddFn = (g, m, mm) => b.add(g, m, mm);
  const M = fortMats();
  const earth = lam("ft_earthMV", () => ({ map: earthTex(), vertexColors: true }));
  const road = lam("ft_roadM", () => ({ map: roadTex() }));
  const stuccoA = lam("ft_stuccoA", () => ({ map: stuccoTex("a", "#e6d6b6") })), stuccoB = lam("ft_stuccoB", () => ({ map: stuccoTex("b", "#d9c094") })), stuccoC = lam("ft_stuccoC", () => ({ map: stuccoTex("c", "#cfae86") }));
  const rockM = [lam("ft_rock0", () => ({ color: "#a08a70" })), lam("ft_rock1", () => ({ color: "#8e7a62" })), lam("ft_rock2", () => ({ color: "#b09a7e" }))];

  // ===== ground: a heightfield (dense near the gate, coarse far away) with world uvs; the lake water; the road =====
  {
    const N = 150, ext = 1500, xs: number[] = [];
    for (let i = 0; i <= N; i++) { const u = (i / N) * 2 - 1; xs.push(Math.sign(u) * Math.pow(Math.abs(u), 1.9) * ext); }
    const pos: number[] = [], uv: number[] = [], col: number[] = [], idx: number[] = [];
    for (let j = 0; j <= N; j++) for (let i = 0; i <= N; i++) {
      const x = xs[i], z = xs[j] + 250, y = groundY(x, z);
      pos.push(x, y, z); uv.push(x / 8, -z / 8);
      // low-frequency tint (breaks the 8 m texture repeat): broad lighter / darker earth, paler dust near the road,
      // greener damp ground around the lake
      const n = 0.13 * Math.sin(x / 37 + z / 53) + 0.09 * Math.sin(x / 13.7 - z / 19.3 + 1.3) + 0.06 * Math.sin(x / 7.1 + z / 9.7) + 0.08 * Math.sin(x / 91 - z / 67 + 2.1);
      const nearRoad = Math.max(0, 1 - roadDist(x, z) / 26) * (Math.hypot(x, z) < 900 ? 1 : 0), damp = Math.max(0, 1 - Math.abs(inLake(x, z) - 1.15) / 0.35);
      col.push(1 + n + 0.1 * nearRoad - 0.12 * damp, 1 + n * 0.9 + 0.08 * nearRoad - 0.02 * damp, 1 + n * 0.7 + 0.03 * nearRoad - 0.1 * damp);
    }
    for (let j = 0; j < N; j++) for (let i = 0; i < N; i++) { const a = j * (N + 1) + i, b2 = a + 1, c = a + N + 1, d = c + 1; idx.push(a, c, b2, b2, c, d); }
    const g = new THREE.BufferGeometry();
    g.setAttribute("position", new THREE.Float32BufferAttribute(pos, 3)); g.setAttribute("uv", new THREE.Float32BufferAttribute(uv, 2));
    g.setAttribute("color", new THREE.Float32BufferAttribute(col, 3));
    g.setIndex(idx); g.computeVertexNormals();
    const gm = new THREE.Mesh(g, earth); gm.receiveShadow = true; gm.castShadow = false; root.add(gm); // own mesh: Batch drops vertex colours
    // lake water (shows where the basin dips under it)
    const wm = lam("ft_lakeM", () => ({ color: "#5a6e8a" }));
    void wm;
    const water = new THREE.Mesh(new THREE.PlaneGeometry(LAKE.rx * 2.6, LAKE.rz * 2.6).rotateX(-Math.PI / 2), new THREE.MeshLambertMaterial({ color: "#6a7a94" }));
    water.material = waterMaterial(1, 0.06);
    water.position.set(LAKE.x, -1.2, LAKE.z); water.receiveShadow = true;
    root.add(water);
    // the road ribbon (follows the queue curve and runs on through the barbican to the gate). FIX ROUND 1: its
    // triangles faced DOWN (culled: the road never rendered, the pale near-road earth stood in for it); now wound up,
    // and seated on the ground MESH (the coarse far cells interpolate above the true surface in the hollows)
    const cellOf = (v: number) => { let lo = 0, hi = N - 1; while (lo < hi) { const m = (lo + hi + 1) >> 1; if (xs[m] <= v) lo = m; else hi = m - 1; } return lo; };
    const meshY = (x: number, z: number) => {
      const i = cellOf(x), j = cellOf(z - 250), s = (x - xs[i]) / (xs[i + 1] - xs[i]), t = (z - 250 - xs[j]) / (xs[j + 1] - xs[j]);
      const ya = pos[(j * (N + 1) + i) * 3 + 1], yb = pos[(j * (N + 1) + i + 1) * 3 + 1], yc = pos[((j + 1) * (N + 1) + i) * 3 + 1], yd = pos[((j + 1) * (N + 1) + i + 1) * 3 + 1];
      return s + t <= 1 ? ya + s * (yb - ya) + t * (yc - ya) : yd + (1 - s) * (yc - yd) + (1 - t) * (yb - yd);
    };
    const n = 220, rp: number[] = [], ruv: number[] = [], ri: number[] = [];
    let len = 0, prev = queueCurve.getPointAt(0);
    for (let i = 0; i <= n; i++) {
      const u = i / n, p = queueCurve.getPointAt(u), tg = queueCurve.getTangentAt(u), nx = -tg.z, nz = tg.x, l = Math.hypot(nx, nz) || 1;
      len += p.distanceTo(prev); prev = p;
      const w = 4.2 + 0.4 * Math.sin(u * 23) + (1 - u) * 2.5;
      for (const s of [-1, 1]) { const x = p.x + (nx / l) * s * w, z = p.z + (nz / l) * s * w; rp.push(x, Math.max(groundY(x, z), meshY(x, z)) + 0.05, z); ruv.push((s + 1) / 2, len / 14); }
      if (i < n) { const a = i * 2; ri.push(a, a + 1, a + 2, a + 1, a + 3, a + 2); }
    }
    const rg = new THREE.BufferGeometry();
    rg.setAttribute("position", new THREE.Float32BufferAttribute(rp, 3)); rg.setAttribute("uv", new THREE.Float32BufferAttribute(ruv, 2));
    rg.setIndex(ri); rg.computeVertexNormals();
    add(rg, road);
  }

  // ===== the main wall (battered, walk, parapet with rounded merlons and loopholes) and its bastions =====
  const gapX = GH_X; // the gatehouse fills x -7..7
  for (const [x0, x1] of [[-270, -gapX], [gapX, 270]] as const) {
    batteredWall(add, M.wall, x0, 0, x1, 0, WALK_Y, T, 0.21);
    rbox(add, M.walk, x0, x1, WALK_Y - 0.05, WALK_Y + 0.02, -T, 0, 0.02, { tile: 4 });
    parapet(add, M, x0, -0.3, x1, -0.3, WALK_Y, { h: 1.0, th: 0.6, skip: (x) => BASTIONS.some((bx) => Math.abs(x - bx) < 6.2) || Math.abs(x) < GB_X + 6.6 });
    rbox(add, M.dressed, x0, x1, WALK_Y, WALK_Y + 0.8, -T, -T + 0.45, 0.03, { tile: 3 });
  }
  for (const bx of BASTIONS) bastion(add, M, bx, 3.4, 7.2, 5.6, WALK_Y + 1.3, Math.PI / 2, Math.PI * 1.1);
  // the two gate bastions (bigger, taller) + the gatehouse with the pointed arch, the terrace on top
  for (const s of [-1, 1]) bastion(add, M, s * GB_X, GB_Z, GB_R0, GB_R1, GB_H, Math.PI / 2 + s * 0.35, Math.PI * 1.0);
  {
    // gatehouse block with the arch notched through its whole depth (the vaulted passage)
    const sh = new THREE.Shape(); sh.moveTo(-GH_X, 0); sh.lineTo(-GA.half, 0);
    for (const [x, y] of archShape(GA.half, 0, GA.spring, GA.rise).getPoints(28).slice(1, -2)) sh.lineTo(x, y);
    // (top 6 cm low: the extrude bevel pushes the outline out by 5.4 cm, which put the rubble wall top OVER the terrace
    // paving and the carpet: the Sultan sat on wall rubble)
    sh.lineTo(GA.half, 0); sh.lineTo(GH_X, 0); sh.lineTo(GH_X, TERR_Y - 0.06); sh.lineTo(-GH_X, TERR_Y - 0.06); sh.closePath();
    const gh = bevelExtrude(sh, GH_ZF - GH_ZB, 0.06, 4, 6).translate(0, 0, GH_ZB);
    boxUVWorld(gh, 4);
    add(gh, M.wall);
    // dressed voussoir frame, a rectangular alfiz, the lotus-bud fringe, two small arched windows above
    add(bevelExtrude(archFrameShape(GA.half, 0.75, 0, GA.spring, GA.rise), 0.22, 0.05, 1.5), M.dressed, mtx(0, 0, GH_ZF - 0.02));
    for (const [x0, x1, y0, y1] of [[-GA.half - 1.25, -GA.half - 0.95, 0, GA.spring + GA.rise + 1.4], [GA.half + 0.95, GA.half + 1.25, 0, GA.spring + GA.rise + 1.4], [-GA.half - 1.25, GA.half + 1.25, GA.spring + GA.rise + 1.1, GA.spring + GA.rise + 1.4]] as const)
      rbox(add, M.dressed, x0, x1, y0, y1, GH_ZF - 0.02, GH_ZF + 0.22, 0.04);
    archFringe(add, lam("ft_fringe", () => ({ color: "#d8c8a8" })), mtx(0, 0, GH_ZF + 0.12), GA.half, GA.spring, GA.rise, 0.16);
    for (const s of [-1, 1]) {
      const wx = s * 3.6, wy = 11.3;
      add(new THREE.ShapeGeometry(archShape(0.42, 0, 1.0, 0.45), 8), lam("ft_dark", () => ({ color: "#3a2a30" })), mtx(wx, wy, GH_ZF + 0.03));
      add(bevelExtrude(archFrameShape(0.42, 0.16, 0, 1.0, 0.45), 0.12, 0.03, 1), M.dressed, mtx(wx, wy, GH_ZF));
    }
    // the terrace: paving, the front parapet with merlons (crenels at chest height), side parapets, the back parapet
    rbox(add, M.walk, -GH_X, GH_X, TERR_Y - 0.05, TERR_Y + 0.02, GH_ZB, GH_ZF, 0.02, { tile: 4 });
    parapet(add, M, -GH_X + 0.3, GH_ZF - 0.3, GH_X - 0.3, GH_ZF - 0.3, TERR_Y, { h: 1.0, th: 0.6, low: [-2.15, 0.85, 0.55] });
    // the jharokha over the balcony opening: two slim octagonal pillars with bracket capitals carry a cusped, depressed
    // pointed arch (rosettes in the spandrels), a lotus-bud frieze lintel and a thin chhajja on a row of S-brackets.
    // All pale carved stone: from the low lenses under it, it reads as lit carving (never as a dark bar).
    {
      const cream = lam("ft_creamM", () => ({ map: plainStone("ftCream", "#dccfb5") })), frieze = lam("ft_friezeM", () => ({ map: friezeStoneTex() }));
      const P0 = -2.15, P1 = 0.85, zc = GH_ZF - 0.36, y0 = TERR_Y + 0.55, y1 = TERR_Y + 2.66, ph = y1 - y0;
      const pil = latheGeo(`ft_jpil_${ph.toFixed(2)}`, [[0.15, 0], [0.15, 0.07], [0.11, 0.12], [0.09, 0.2], [0.08, ph - 0.36], [0.11, ph - 0.3], [0.09, ph - 0.26], [0.13, ph - 0.18], [0.17, ph - 0.08], [0.17, ph], [0, ph]], 8, true);
      for (const x of [P0, P1]) {
        add(pil, cream, mtx(x, y0, zc));
        for (const sd of [-1, 1]) add(ogeeCorbelGeo(0.32, 0.12, 0.2, 0.05), cream, mtx(x, y1 - 0.2, zc, sd < 0 ? Math.PI : 0)); // bracket capital
      }
      // the arch panel: the spandrels between the cusped intrados and the lintel
      const ax0 = P0 + 0.1, ax1 = P1 - 0.1, sp = TERR_Y + 1.92, arch = cuspedArch(ax0, ax1, sp, y1 - 0.05 - sp, 7, 0.1);
      const sh = new THREE.Shape(); sh.moveTo(P0, sp); sh.lineTo(P0, y1); sh.lineTo(P1, y1); sh.lineTo(P1, sp);
      for (let i = arch.length - 1; i >= 0; i--) sh.lineTo(arch[i][0], arch[i][1]);
      sh.closePath();
      add(bevelExtrude(sh, 0.16, 0.02, 1.2, 2), cream, mtx(0, 0, zc - 0.08));
      const ros = latheGeo("ft_rosette", [[0.13, 0], [0.13, 0.02], [0.1, 0.035], [0.11, 0.05], [0.05, 0.06], [0.06, 0.08], [0, 0.09]], 12, true);
      for (const x of [ax0 + 0.3, ax1 - 0.3]) add(ros, cream, mtx(x, y1 - 0.2, zc + 0.08).multiply(new THREE.Matrix4().makeRotationX(Math.PI / 2)));
      // the lintel (lotus-bud frieze on its face), the S-brackets and the chhajja sloping out over the opening
      const L0 = P0 - 0.32, L1 = P1 + 0.32, ly1 = y1 + 0.22;
      rbox(add, cream, L0, L1, y1, ly1, zc - 0.12, zc + 0.12, 0.02);
      add(quad(V(L0 + 0.02, y1 + 0.01, zc + 0.124), V(L1 - 0.02, y1 + 0.01, zc + 0.124), V(L1 - 0.02, ly1 - 0.01, zc + 0.124), V(L0 + 0.02, ly1 - 0.01, zc + 0.124), (L1 - L0) / 0.8, 1), frieze);
      for (let i = 0; i < 6; i++) add(ogeeCorbelGeo(0.5, 0.1, 0.24, 0.05), cream, mtx(L0 + 0.16 + (i * (L1 - L0 - 0.32)) / 5, ly1 - 0.34, zc + 0.12, -Math.PI / 2));
      const eave = new THREE.BoxGeometry(L1 - L0 + 0.4, 0.07, 0.95).translate((L0 + L1) / 2, 0, 0.34).rotateX(0.16);
      boxUVWorld(eave, 1.2);
      add(eave, cream, mtx(0, ly1 + 0.035, zc));
      rbox(add, cream, L0 - 0.08, L1 + 0.08, ly1 + 0.04, ly1 + 0.12, zc - 0.14, zc + 0.04, 0.035); // a low rounded cornice (no merlons: they loomed in over_shoulder)
    }
    rbox(add, M.dressed, -GH_X, GH_X, TERR_Y, TERR_Y + 0.75, GH_ZB, GH_ZB + 0.45, 0.03, { tile: 3 });
    // passage floor (worn flagstones)
    rbox(add, lam("ft_passFloor", () => ({ map: plainStone("ftPass", "#a8977c") })), -GA.half, GA.half, -0.02, 0.03, GH_ZB - 0.5, GH_ZF + 1.0, 0.02);
  }
  // the barbican: two battered walls framing the approach, with end bastions; low parapets with merlons
  for (const s of [-1, 1]) {
    batteredWall(add, M.wall, s * 7, s < 0 ? 36 : 9, s * 7, s < 0 ? 9 : 36, 8, 3, 0.18);
    parapet(add, M, s * 7 - s * 0.3, s < 0 ? 36 : 9, s * 7 - s * 0.3, s < 0 ? 9 : 36, 8, { h: 0.9, th: 0.55 });
    bastion(add, M, s * 8.2, 38.5, 4.6, 3.7, 9.2, Math.PI / 2 + s * 0.6, Math.PI * 1.2);
    // a low rubble field wall along the road beyond the barbican (frames the queue)
    for (let k = 0; k < 9; k++) { const z = 46 + k * 7.5; rbox(add, M.wall, s * 6.2 - 0.4, s * 6.2 + 0.4, 0, 0.9 + 0.2 * Math.sin(k * 2.1 + s), z, z + 6.6, 0.25, { tile: 2 }); }
  }

  // ===== the treasury doors (HERO "doors") and the treasure behind them in the passage =====
  const doorsHero = heroProp(kit, "doors", mtx(0, 0, 0.1), { h: GA.spring + GA.rise }, () => gateDoorsProp());
  root.add(doorsHero);
  const doorL = hingePart(doorsHero, findPart(doorsHero, "doorL", ["doorl", "door_l", "left"]), "x0"), doorR = hingePart(doorsHero, findPart(doorsHero, "doorR", ["doorr", "door_r", "right"]), "x1");
  {
    const gold = metal("ft_goldPile", "#ffffff", { spec: "#8a7040", shin: 12, map: goldPile() }), silver = metal("ft_silverPile", "#ffffff", { spec: "#707070", shin: 12, map: silverPile() });
    const mound = (x: number, z: number, rad: number, h: number, mat: THREE.Material) => add(latheGeo("ft_mound2", [[1, 0], [0.9, 0.1], [0.72, 0.32], [0.5, 0.62], [0.24, 0.88], [0.08, 0.98], [0, 1]], 9, true), mat, mtx(x, 0, z, x * 3, rad, h * 0.75, rad));
    mound(-1.3, -2.4, 1.3, 0.95, gold); mound(1.2, -2.0, 1.15, 0.8, silver); mound(0.1, -3.8, 1.6, 1.25, gold); mound(-1.7, -4.3, 0.9, 0.6, silver); mound(1.8, -4.1, 0.9, 0.7, gold);
    for (const [x, z, yaw] of [[-2.0, -1.3, 0.4], [1.9, -3.0, -0.6]] as const) { const c = chestProp(0.9, 0.55, 0.45); c.g.position.set(x, 0, z); c.g.rotation.y = yaw; if (c.lid) c.lid.rotation.x = -1.6; root.add(c.g); }
  }
  // glints in the treasure (HDR stars, NOINK): twinkle when the doors are open
  const glintM = glowMat("ft_glint", [5, 4.2, 2.6], { add: true, map: ctex("ft_glintT", 64, 64, (g) => { const gr = g.createRadialGradient(32, 32, 0, 32, 32, 30); gr.addColorStop(0, "rgba(255,255,255,1)"); gr.addColorStop(0.2, "rgba(255,240,200,0.6)"); gr.addColorStop(1, "rgba(255,220,160,0)"); g.fillStyle = gr; g.fillRect(0, 0, 64, 64); g.fillStyle = "rgba(255,255,255,0.9)"; g.fillRect(30, 2, 4, 60); g.fillRect(2, 30, 60, 4); }) });
  const glints: THREE.Mesh[] = [];
  for (let i = 0; i < 14; i++) { const m = new THREE.Mesh(new THREE.PlaneGeometry(0.5, 0.5), glintM); m.position.set(U(r, -2, 2), U(r, 0.4, 1.4), U(r, -4.4, -1.6)); m.renderOrder = 9; root.add(noInk(m)); glints.push(m); }

  // ===== the Sultan's terrace dressing: carpet, bolster (HERO "bolsterFort"), his parasol (HERO "parasol") =====
  {
    // a white durbar floor-cloth (chandni) with a madder + indigo border: the red-robed Sultan and the copper read on
    // it by value, without adding colour to the frame. 8 mm thin: the scene's coins land at TERR_Y + 0.03, just on it
    const rug = lam("ft_chandni", () => ({ map: ctex("ft_chandniT", 512, 512, (g, rr) => {
      g.fillStyle = "#e8dec8"; g.fillRect(0, 0, 512, 512);
      for (let y = 0; y < 512; y += 4) { g.fillStyle = rr() < 0.5 ? "rgba(255,255,255,0.08)" : "rgba(120,100,70,0.06)"; g.fillRect(0, y, 512, 2); } // weave
      for (let i = 0; i < 10; i++) { g.fillStyle = "rgba(150,120,80,0.05)"; g.beginPath(); g.ellipse(rr() * 512, rr() * 512, 30 + rr() * 60, 20 + rr() * 40, rr() * 3, 0, Math.PI * 2); g.fill(); } // wear
      for (const [o, w, c] of [[6, 14, "#8e3a2c"], [24, 4, "#e8dec8"], [30, 7, "#33416e"], [41, 3, "#b08a48"]] as const) { g.strokeStyle = c; g.lineWidth = w; g.strokeRect(o + w / 2, o + w / 2, 512 - 2 * o - w, 512 - 2 * o - w); }
    }) }));
    void rugTex;
    rbox(add, rug, -3.2, 1.6, TERR_Y + 0.02, TERR_Y + 0.028, -2.4, 1.4, 0.004);
    const brocade = lam("ft_brocade", () => ({ map: brocadeTex("fortRed", "#8e2a26", "#c9a43a") }));
    root.add(heroProp(kit, "bolsterFort", mtx(-0.9, TERR_Y + 0.42, -1.45), { h: 0.8 }, () => bolsterProp(2.2, 0.4, brocade)));
    root.add(heroProp(kit, "parasol", mtx(-3.4, TERR_Y + 0.02, -3.2), { h: 3.2 }, () => parasolProp(2.75, 1.5)));
  }

  // ===== inside: the courtyard, the city grid, the citadel with the palace's gold glint =====
  {
    const nearHeap = (x: number, z: number, pad: number) => HEAPS.some((H) => Math.hypot(x - H.p[0], z - H.p[2]) < H.r + pad);
    const stuccos = [stuccoA, stuccoB, stuccoC];
    const rc = prng(4747); // the city detail draws its own randoms: the shared sequence (and all placed after it) stays put
    const pbox = (m: THREE.Material, x0: number, x1: number, y0: number, y1: number, z0: number, z1: number, tile: number) => {
      const g = new THREE.BoxGeometry(x1 - x0, y1 - y0, z1 - z0).translate((x0 + x1) / 2, (y0 + y1) / 2, (z0 + z1) / 2);
      boxUVWorld(g, tile); add(g, m);
    };
    const doorM = lam("ft_cityDoor", () => ({ color: "#5a4030" })), winM = lam("ft_cityWin", () => ({ color: "#3a2e30" })), limeM = lam("ft_cityLime", () => ({ color: "#efe7d4" }));
    const coping = lam("ft_coping", () => ({ color: "#e6dcc6" })), woodM = lam("ft_cityWood", () => ({ color: "#7a5a3e" })), cordM = lam("ft_cityCord", () => ({ color: "#c8b48a" }));
    const jarM = lam("ft_cityJar", () => ({ color: "#a8644a" })), jarG = latheGeo("ft_jar", [[0, 0], [0.14, 0], [0.22, 0.1], [0.24, 0.24], [0.17, 0.38], [0.1, 0.42], [0.12, 0.47], [0, 0.47]], 12);
    const awnings = ["#8e4a3a", "#3e4e72", "#b08a48", "#7a6a4a"].map((c, i) => lam("ft_awning" + i, () => ({ side: THREE.DoubleSide, map: ctex("ft_awningT" + i, 64, 64, (g) => {
      g.fillStyle = c; g.fillRect(0, 0, 64, 64); g.fillStyle = "rgba(240,232,214,0.6)"; for (let k = 0; k < 64; k += 16) g.fillRect(k, 0, 6, 64);
    }) })));
    const cloths = ["#a8443a", "#3e5488", "#d0a040", "#6e8a5a"].map((c, i) => lam("ft_drying" + i, () => ({ color: c, side: THREE.DoubleSide })));
    const legG = cachedGeo("ft_cotLeg", () => new THREE.BoxGeometry(0.07, 0.36, 0.07).translate(0, 0.18, 0));
    /** a near house gets life: a lime-washed doorway with a dark door, small windows on its front and on the side
     *  facing the avenue, an awning, a charpoy and water jars on the roof, cloth drying over the parapet */
    const houseLife = (x: number, z: number, w: number, d: number, h: number) => {
      const fz = z + d / 2 + 0.05, dx = x + U(rc, -w * 0.2, w * 0.2);
      const face = (m: THREE.Material, x0: number, x1: number, y0: number, y1: number, zz: number) => add(quad(V(x0, y0, zz), V(x1, y0, zz), V(x1, y1, zz), V(x0, y1, zz)), m);
      face(limeM, dx - 0.62, dx + 0.62, 0, 2.3, fz); face(doorM, dx - 0.44, dx + 0.44, 0, 2.0, fz + 0.03);
      if (h > 4.2) for (const wx of [x - w * 0.32, x + w * 0.32]) if (Math.abs(wx - dx) > 1.0) { face(limeM, wx - 0.34, wx + 0.34, h - 1.75, h - 0.85, fz); face(winM, wx - 0.24, wx + 0.24, h - 1.65, h - 0.95, fz + 0.03); }
      const sgn = x < 0 ? 1 : -1, sx = x + sgn * (w / 2 + 0.05);
      const sface = (m: THREE.Material, za: number, zb: number, y0: number, y1: number, xx: number) => sgn > 0
        ? add(quad(V(xx, y0, zb), V(xx, y0, za), V(xx, y1, za), V(xx, y1, zb)), m)
        : add(quad(V(xx, y0, za), V(xx, y0, zb), V(xx, y1, zb), V(xx, y1, za)), m);
      if (h > 4.2) { const wz = z + U(rc, -d * 0.2, d * 0.2); sface(limeM, wz - 0.34, wz + 0.34, h - 1.75, h - 0.85, sx); sface(winM, wz - 0.24, wz + 0.24, h - 1.65, h - 0.95, sx + sgn * 0.03); }
      if (rc() < 0.4) add(new THREE.PlaneGeometry(1.8, 1.0).rotateX(-1.05).translate(0, 0, 0.45), awnings[Math.floor(rc() * 4) % 4], mtx(dx, 2.6, fz));
      if (rc() < 0.45) { // a charpoy (string bed) on the roof
        const m = mtx(x + U(rc, -w * 0.15, w * 0.15), h, z + U(rc, -d * 0.15, d * 0.15), rc() * 3);
        rbox(add, cordM, -0.45, 0.45, 0.33, 0.4, -0.95, 0.95, 0.02, { m });
        for (const [lx, lz] of [[-0.4, -0.9], [0.4, -0.9], [-0.4, 0.9], [0.4, 0.9]]) add(legG, woodM, m.clone().multiply(mtx(lx, 0, lz)));
      }
      for (let k = 0, n = Math.floor(rc() * 3); k < n; k++) add(jarG, jarM, mtx(x + w / 2 - 0.55 - k * 0.5, h, z - d / 2 + 0.55, 0, 0.9 + 0.3 * rc()));
      if (rc() < 0.3) { const cx = x + U(rc, -w * 0.25, w * 0.25); pbox(cloths[Math.floor(rc() * 4) % 4], cx - 0.55, cx + 0.55, h - 0.55, h + 0.72, fz - 0.02, fz + 0.02, 1); }
    };
    for (let gx = -190; gx < 190; gx += 14) for (let gz = -24; gz > -330; gz -= 14) {
      if (Math.abs(gx) < 9) continue;                      // the avenue from the gate
      if (gz > -36 && Math.abs(gx) < 60) continue;          // the open yard behind the gate
      for (let k = 0; k < 2; k++) {
        const x = gx + U(r, 1.5, 6.5) + k * 6.5, z = gz - U(r, 1.5, 6), w = U(r, 3.6, 6), d = U(r, 3.6, 6), h = U(r, 3.6, 7.5);
        if (nearHeap(x, z, 6) || r() < 0.12) continue;
        const mat = pick3(stuccos, r);
        rbox(add, mat, x - w / 2, x + w / 2, 0, h, z - d / 2, z + d / 2, 0.12, { tile: 3 });
        // a parapet wall round the flat roof (the roof reads sunk inside it) with a pale lime coping
        for (const [a0, a1, b0, b1] of [[-w / 2, w / 2, d / 2 - 0.2, d / 2], [-w / 2, w / 2, -d / 2, -d / 2 + 0.2], [-w / 2, -w / 2 + 0.2, -d / 2 + 0.2, d / 2 - 0.2], [w / 2 - 0.2, w / 2, -d / 2 + 0.2, d / 2 - 0.2]] as const)
          pbox(mat, x + a0, x + a1, h, h + 0.62, z + b0, z + b1, 3);
        for (const [a0, a1, b0, b1] of [[-w / 2 - 0.04, w / 2 + 0.04, d / 2 - 0.24, d / 2 + 0.04], [-w / 2 - 0.04, w / 2 + 0.04, -d / 2 - 0.04, -d / 2 + 0.24], [-w / 2 - 0.04, -w / 2 + 0.24, -d / 2 + 0.24, d / 2 - 0.24], [w / 2 - 0.24, w / 2 + 0.04, -d / 2 + 0.24, d / 2 - 0.24]] as const)
          pbox(coping, x + a0, x + a1, h + 0.62, h + 0.7, z + b0, z + b1, 3);
        if (r() < 0.25) rbox(add, mat, x - w * 0.2, x + w * 0.25, h, h + 2.6, z - d * 0.2, z + d * 0.25, 0.1, { tile: 3 }); // a roof room
        if (Math.abs(x) < 120 && z > -190) houseLife(x, z, w, d, h);
      }
    }
    // small domed tombs / mosques and neem trees among the houses (the skyline is not only boxes)
    const domeW = lam("ft_cityDome", () => ({ color: "#ece6da" }));
    for (let i = 0; i < 26; i++) {
      const x = U(r, -180, 180), z = U(r, -60, -320);
      if (nearHeap(x, z, 8) || Math.abs(x) < 12) continue;
      const w = U(r, 6, 10), h = U(r, 5, 8);
      add(new THREE.CylinderGeometry(w * 0.62, w * 0.72, h, 4, 1).rotateY(Math.PI / 4).translate(0, h / 2, 0), stuccoB, mtx(x, 0, z));
      add(latheGeo("ft_cdome", [[1, 0], [0.98, 0.25], [0.86, 0.55], [0.6, 0.82], [0.3, 0.97], [0, 1.02]], 20), domeW, mtx(x, h, z, 0, w * 0.42, w * 0.4, w * 0.42));
    }
    for (let i = 0; i < 46; i++) {
      const x = U(r, -185, 185), z = U(r, -40, -330);
      if (nearHeap(x, z, 4) || Math.abs(x) < 9) continue;
      tree(add, "round", x, 0, z, U(r, 6, 9), i + 3000, "neem", 2);
    }
    for (let i = 0; i < 70; i++) { // more neem trees between the roofs (own randoms)
      const x = U(rc, -160, 160), z = U(rc, -38, -280);
      if (nearHeap(x, z, 4) || Math.abs(x) < 9) continue;
      tree(add, "round", x, 0, z, U(rc, 5, 8.5), i + 5000, "neem", Math.abs(x) < 90 && z > -160 ? 1 : 2);
    }
    // three slender minarets (galleries, a small cupola) beside three-domed prayer halls: the city's mosques
    for (const [mx, mz, mh] of [[-46, -112, 26], [54, -150, 30], [10, -214, 32]] as const) {
      add(latheGeo(`ft_minar_${mh}`, [[1.5, 0], [1.5, 0.05 * mh], [1.2, 0.07 * mh], [1.05, 0.42 * mh], [1.55, 0.43 * mh], [1.55, 0.46 * mh], [0.95, 0.47 * mh], [0.82, 0.76 * mh],
        [1.3, 0.77 * mh], [1.3, 0.8 * mh], [0.78, 0.81 * mh], [0.72, 0.9 * mh], [0.92, 0.91 * mh], [0.92, 0.93 * mh], [0.6, 0.97 * mh], [0.25, mh], [0.05, 1.06 * mh], [0, 1.06 * mh]], 12), stuccoA, mtx(mx, 0, mz));
      rbox(add, stuccoA, mx + 2, mx + 16, 0, 7, mz - 5, mz + 3, 0.12, { tile: 3 });
      for (let k = 0; k < 3; k++) add(latheGeo("ft_cdome", [[1, 0], [0.98, 0.25], [0.86, 0.55], [0.6, 0.82], [0.3, 0.97], [0, 1.02]], 20), domeW, mtx(mx + 4.5 + k * 4.5, 7, mz - 1, 0, 1.9, 2.1, 1.9));
    }
    // the citadel: a rocky rise with higher walls and bastions; the palace with the gold-plated glint
    const cx = -120, cz = -235;
    add(cachedGeo("ft_rise", () => new THREE.SphereGeometry(1, 24, 10, 0, TAU, 0, Math.PI / 2)), lam("ft_riseM", () => ({ map: earthTex() })), mtx(cx, -1, cz, 0, 70, 14, 55));
    for (let i = 0; i < 10; i++) {
      const a0 = (i / 10) * TAU, a1 = ((i + 1) / 10) * TAU, R = 52;
      batteredWall(add, M.wall, cx + Math.cos(a1) * R, cz + Math.sin(a1) * R * 0.8, cx + Math.cos(a0) * R, cz + Math.sin(a0) * R * 0.8, 16, 4, 0.2, 9);
      bastion(add, M, cx + Math.cos(a0) * R, cz + Math.sin(a0) * R * 0.8, 5.6, 4.6, 17, a0, Math.PI, 9);
    }
    rbox(add, stuccoA, cx - 16, cx + 16, 9, 24, cz - 10, cz + 10, 0.2, { tile: 3 });
    add(latheGeo("ft_palaceDome", [[1, 0], [0.97, 0.3], [0.85, 0.6], [0.6, 0.85], [0.3, 0.98], [0, 1.02]], 28), metal("ft_palaceGold", "#e2b24c", { spec: "#fff2c8", shin: 60 }), mtx(cx, 24, cz, 0, 7, 7.5, 7));
  }

  // ===== outside: thorn scrub, acacias, rocks (dense at the wall foot and framing the road), never on the road =====
  {
    const rd = (x: number, z: number) => roadDist(x, z);
    const okAt = (x: number, z: number, pad: number) => inLake(x, z) > 1.15 && rd(x, z) > pad && !(z < 44 && Math.abs(x) < 20) && z > 6;
    for (let i = 0; i < 520; i++) {
      const near = i < 220, x = near ? U(r, -90, 90) : U(r, -520, 520), z = near ? U(r, 8, 160) : U(r, 8, 900);
      if (!okAt(x, z, near ? 6 : 9)) continue;
      const y = groundY(x, z), dq = Math.hypot(x, z - 20), q = dq < 55 ? 0 : dq < 220 ? 1 : 2;
      const k = r();
      if (k < 0.62) tree(add, "bush", x, y, z, U(r, 0.8, 1.8), i, "dry", q);
      else if (k < 0.8) tree(add, "umbrella", x, y, z, U(r, 4.5, 7.5), i, "acacia", q);
      else add(rockGeo(i), rockM[i % 3], mtx(x, y, z, r() * 6, U(r, 0.5, 1.6), U(r, 0.4, 1.2), U(r, 0.5, 1.6)));
    }
    // scrub and rocks hugging the wall foot outside (fort_02 / fort_01)
    for (let i = 0; i < 160; i++) {
      const x = U(r, -200, 200), z = U(r, 4, 14);
      if (Math.abs(x) < 26) continue;
      if (r() < 0.55) tree(add, "bush", x, 0, z, U(r, 0.8, 1.6), i + 900, "dry", 1);
      else add(rockGeo(i + 3), rockM[(i + 1) % 3], mtx(x, 0, z, r() * 6, U(r, 0.6, 1.8), U(r, 0.4, 1.0), U(r, 0.6, 1.8)));
    }
    // a few boulders and bushes lining the barbican mouth and the first stretch of road (the framing of queue_low)
    for (const [x, z, s] of [[-9.5, 41, 1.4], [10, 44, 1.7], [-8.6, 53, 1.1], [9.4, 58, 1.2], [-11, 66, 1.6], [12, 78, 1.3]] as const) add(rockGeo(Math.round(x * z)), rockM[0], mtx(x, 0, z, x, s, s * 0.7, s));
    for (const [x, z, h] of [[-9.8, 47, 1.6], [10.5, 50, 1.4], [-13, 60, 6.5], [13.5, 70, 6.8], [-9.5, 74, 1.3], [11, 86, 1.5], [-12, 92, 5.8]] as const) tree(add, h > 3 ? "umbrella" : "bush", x, 0, z, h, x + z, h > 3 ? "acacia" : "dry", 0);
  }

  // ===== near-road ground detail (catches the long backlit shadows): pebbles, and dry grass tufts on NOINK =====
  {
    const pebM = [lam("ft_peb0", () => ({ color: "#b8a080" })), lam("ft_peb1", () => ({ color: "#9a8468" }))];
    for (let i = 0; i < 260; i++) {
      const u = U(r, 0.82, 1), p = queueCurve.getPointAt(u), side = r() < 0.5 ? -1 : 1, off = U(r, 2.5, 12) * side;
      const tg = queueCurve.getTangentAt(u), x = p.x - tg.z * off, z = p.z + tg.x * off;
      if (z < 10 || (Math.abs(x) > 5.6 && z < 38)) continue;
      add(rockGeo(i + 40), pebM[i % 2], mtx(x, 0, z, r() * 6, U(r, 0.06, 0.2), U(r, 0.05, 0.12), U(r, 0.06, 0.2)));
    }
    const tuftM = lam("ft_tuft", () => ({ color: "#a8925a", side: THREE.DoubleSide }));
    const tuftG = cachedGeo("ft_tuftG", () => {
      const parts: THREE.BufferGeometry[] = [];
      for (let k = 0; k < 7; k++) { const a = (k / 7) * TAU; parts.push(new THREE.ConeGeometry(0.018, 0.32 + 0.1 * Math.sin(k * 2.3), 3).translate(0, 0.16, 0).rotateZ(0.35 * Math.cos(a)).rotateX(0.35 * Math.sin(a))); }
      return mergeGeos(parts);
    });
    const tufts = new Batch();
    for (let i = 0; i < 220; i++) {
      const u = U(r, 0.8, 1), p = queueCurve.getPointAt(u), side = r() < 0.5 ? -1 : 1, off = U(r, 3.2, 14) * side;
      const tg = queueCurve.getTangentAt(u), x = p.x - tg.z * off, z = p.z + tg.x * off;
      if (z < 10 || (Math.abs(x) > 5.6 && z < 38)) continue;
      tufts.add(tuftG, tuftM, mtx(x, 0, z, r() * 6, U(r, 0.7, 1.4)));
    }
    const tg2 = new THREE.Group(); tufts.build(tg2, true); root.add(noInk(tg2)); // thin clutter: no world ink (skill rule)
  }

  // ===== the lake's tomb island, its enclosure, the causeway; Adilabad; the far ridges =====
  {
    const [tx, tz] = TOMB;
    tomb(add, tx, 1.3, tz, 15);
    // the island enclosure: pentagonal battered walls with round bastions and rounded merlons
    const pts = Array.from({ length: 5 }, (_, i) => { const a = (i / 5) * TAU + 0.3; return [tx + Math.cos(a) * 27, tz + Math.sin(a) * 27] as [number, number]; });
    for (let i = 0; i < 5; i++) {
      const [ax, az] = pts[i], [bx, bz] = pts[(i + 1) % 5];
      batteredWall(add, M.wall, bx, bz, ax, az, 6.5, 2.2, 0.2, 1.3);
      parapet(add, M, bx + (ax - bx) * 0.0, bz, ax, az, 7.8, { h: 0.7, th: 0.5 });
      bastion(add, M, ax, az, 3.6, 3.0, 7.6, Math.atan2(az - tz, ax - tx), Math.PI * 1.2, 1.3);
    }
    // the causeway: 27 arches on piers from the fort wall south to the island
    const cw = M.dressed;
    const n = 27, z0 = 198, z1 = tz - 27, span = (z1 - z0) / n;
    for (let i = 0; i < n; i++) {
      const zc = z0 + (i + 0.5) * span;
      const sh = new THREE.Shape(); sh.moveTo(-span / 2, -2.6); sh.lineTo(-span * 0.32, -2.6);
      for (let k = 0; k <= 12; k++) { const a = Math.PI - (k / 12) * Math.PI; sh.lineTo(Math.cos(a) * span * 0.32, 0.4 + Math.sin(a) * span * 0.34); }
      sh.lineTo(span * 0.32, -2.6); sh.lineTo(span / 2, -2.6); sh.lineTo(span / 2, 2.6); sh.lineTo(-span / 2, 2.6); sh.closePath();
      const g = bevelExtrude(sh, 3.4, 0.04, 3, 4).translate(0, 0, -1.7);
      add(g, cw, mtx(tx, 0, zc, Math.PI / 2));
    }
    rbox(add, M.walk, tx - 1.8, tx + 1.8, 2.6, 2.7, z0, z1, 0.02, { tile: 4 });
    // Adilabad on its hill (south-east): a ring of battered walls with bastions, a gate tower, roofs inside
    const [ax, az] = ADIL;
    add(cachedGeo("ft_hill", () => new THREE.SphereGeometry(1, 30, 12, 0, TAU, 0, Math.PI / 2)), lam("ft_hillM", () => ({ map: earthTex() })), mtx(ax, -2, az, 0, 130, 30, 100));
    for (let i = 0; i < 9; i++) {
      const a0 = (i / 9) * TAU, a1 = ((i + 1) / 9) * TAU, R = 50;
      batteredWall(add, M.wall, ax + Math.cos(a1) * R, az + Math.sin(a1) * R * 0.8, ax + Math.cos(a0) * R, az + Math.sin(a0) * R * 0.8, 10, 3, 0.2, 21);
      bastion(add, M, ax + Math.cos(a0) * R, az + Math.sin(a0) * R * 0.8, 4.4, 3.6, 11, a0, Math.PI, 21);
    }
    for (let i = 0; i < 12; i++) { const x = ax + U(r, -32, 32), z = az + U(r, -26, 26), w = U(r, 6, 11); rbox(add, stuccoB, x - w / 2, x + w / 2, 22, 22 + U(r, 4, 8), z - w / 2, z + w / 2, 0.15, { tile: 3 }); }
    // the far ridges (hazy) all round the horizon
    const ridge = lam("ft_ridge", () => ({ color: "#b08e76" }));
    for (let i = 0; i < 18; i++) {
      const a = (i / 18) * TAU, d = 1150 + 180 * Math.sin(i * 1.9);
      add(cachedGeo("ft_hill", () => new THREE.SphereGeometry(1, 30, 12, 0, TAU, 0, Math.PI / 2)), ridge, mtx(Math.cos(a) * d, -4, 250 + Math.sin(a) * d, a, 260, 40 + 30 * Math.sin(i * 2.7), 120));
    }
  }
  // ===== the north backdrop: a hazy ridge with the northern ramparts stepping along its crest =====
  {
    const ridgeN = lam("ft_ridgeN", () => ({ color: "#a29282" }));
    const hills: [number, number, number, number, number][] = [];
    for (let i = 0; i < 10; i++) hills.push([-585 + i * 130 + 30 * Math.sin(i * 2.1), -575 - 35 * Math.cos(i * 1.3), 125, 30 + 14 * Math.sin(i * 1.7 + 1), 75]);
    const ridgeY = (x: number, z: number) => hills.reduce((m, [hx, hz, sx, sy, sz]) => { const q = 1 - ((x - hx) / sx) ** 2 - ((z - hz) / sz) ** 2; return q > 0 ? Math.max(m, sy * Math.sqrt(q) - 2) : m; }, 0);
    for (const [hx, hz, sx, sy, sz] of hills) add(cachedGeo("ft_hill", () => new THREE.SphereGeometry(1, 30, 12, 0, TAU, 0, Math.PI / 2)), ridgeN, mtx(hx, -2, hz, 0, sx, sy, sz));
    for (let i = 0; i < 16; i++) {
      const x0 = -330 + i * 40, x1 = x0 + 40, zz = -548, ya = ridgeY(x0, zz), yb = ridgeY(x1, zz), y0 = Math.min(ya, yb) - 1.5;
      batteredWall(add, M.wall, x1, zz, x0, zz, 9 + Math.abs(ya - yb), 4, 0.2, y0);
      if (i % 2 === 0) bastion(add, M, x0, zz + 2.5, 4.4, 3.6, 10.5 + Math.abs(ya - yb), Math.PI / 2, Math.PI, y0);
    }
  }
  b.build(root);

  // ===== atmosphere: haze cards down the road toward the sun, the glare star, birds, clouds, city smoke =====
  const haze: { p: [number, number, number]; w: number; h: number }[] = [];
  for (let i = 0; i < 16; i++) { const u = 0.08 + i * 0.055, p = queueCurve.getPointAt(Math.min(0.95, 1 - u)); haze.push({ p: [p.x + U(r, -30, 30), 0, p.z + U(r, -10, 10)], w: 70 + i * 16, h: 16 + i * 3 }); }
  // (the six 260 m far haze cards are gone: LOOK v2 height haze closes the horizon now)
  const sunfx = new SunFX(haze, 1);
  root.add(sunfx.group);
  const birds = new Birds(14, [10, WALK_Y + 14, 30], 70, 14, 0.9, "#4a3640", 7);
  root.add(birds.group);
  const birdsN = new Birds(12, [2, TERR_Y + 16, -30], 18, 8, 0.8, "#3e3040", 11); // pigeons wheeling behind the terrace
  root.add(birdsN.group);
  const clouds = new CloudLayer([0, 1, 2, 3].map((k) => cloudHD(k + 20, LOOK.golden.cloud)), [
    { p: [-160, 120, 700], w: 220 }, { p: [120, 150, 760], w: 260 }, { p: [320, 100, 600], w: 200 }, { p: [-400, 130, 520], w: 240 }, { p: [10, 210, 900], w: 300 },
    { p: [-200, 160, -500], w: 260 }, { p: [260, 140, -560], w: 240 },
    // cumulus in the north sky above the terrace: what the low lenses under the Sultan see over his head
    { p: [28, 116, -123], w: 34 }, { p: [-7, 109, -133], w: 32 }, { p: [-15, 75, -143], w: 34 }, { p: [46, 70, -150], w: 38 },
  ]);
  root.add(clouds.group);
  const smokeM = new THREE.MeshBasicMaterial({ map: smokeTex(), transparent: true, depthWrite: false, opacity: 0.32, color: "#d8c4b8", side: THREE.DoubleSide });
  const smokes: THREE.Mesh[] = [];
  for (const p of [POINTS.smoke1, POINTS.smoke2, POINTS.smoke3]) for (let k = 0; k < 2; k++) { const m = new THREE.Mesh(new THREE.PlaneGeometry(5, 34, 1, 16).translate(0, 17, 0), smokeM); m.position.set(p[0] + k * 1.5, p[1], p[2]); root.add(noInk(m)); smokes.push(m); }
  void quad; void merlonGeo; void quartzite; void FORT_COL; void hh;

  return {
    root,
    update: (fr: SetFrame) => {
      const t = fr.t;
      const ang = (gateOpen(t) * 95 * Math.PI) / 180;
      if (doorL) doorL.rotation.y = ang;
      if (doorR) doorR.rotation.y = -ang;
      const open = gateOpen(t);
      glints.forEach((m, i) => { m.quaternion.copy(fr.cam.quaternion); const tw = Math.max(0, Math.sin(t * (3 + (i % 5)) + i * 1.7)); m.scale.setScalar(open * (0.3 + 1.2 * tw * tw)); m.visible = open > 0.02; });
      sunfx.update(fr.cam, fr.info.sun, fr.light === FORT_SUNSET ? 1.15 : 1);
      birds.update(t); birdsN.update(t); clouds.face(fr.cam.position);
      smokes.forEach((m, i) => { m.rotation.y = Math.atan2(fr.cam.position.x - m.position.x, fr.cam.position.z - m.position.z); m.rotation.z = 0.05 * Math.sin(t * 0.3 + i); m.scale.x = 1 + 0.2 * Math.sin(t * 0.4 + i * 1.3); });
      standIns(fr, MARKS);
    },
    glows: (fr: SetFrame): GlowPoint[] => {
      const open = gateOpen(fr.t);
      return open > 0.02 ? [{ p: [0, 1.4, -1.0], col: [1.0, 0.75, 0.35].map((c) => c * (0.8 + 0.6 * open)) as V3, r: 7 }] : [];
    },
  };
};
const pick3 = <T,>(a: T[], r: () => number) => a[Math.floor(r() * a.length) % a.length];

export const SET: SetModule = {
  name: "fort", build, VIEWS, MARKS, POINTS, LIGHT: FORT_GOLDEN,
  /** hero GLBs found in public/rockets/models/ (world.ts loads them with the Kenney kit) */
  get KENNEY() { return heroModels(FORT_HEROES); },
};
