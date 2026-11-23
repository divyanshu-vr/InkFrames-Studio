// LAKE: the lake below the palace ridge (masters BANK and NIGHT, and the TILE VIEW; dusk, midnight, first light,
// sunrise). Owner SETS-LAKE. Phase A = blocking (composition, scale, the main forms, the four lights). PHASE B (the
// user's notes on the night lake and main's direction, 2026-11-13):
//   - THE GOLD THREAD is a hand-drawn S of glints and brush dabs (path: sets/lake_thread.ts; drawn by FX goldThread); the shot-16
//     spark ride the same curve (fx_khichdi registerThreadPath); POINTS.threadStart is new
//   - THE MAN STANDS IN THE WATER, chest-deep, out in the lake at night (NIGHT_MAN): staged with sets/lake_wader.ts
//     (his submerged body, a drawn waterline, ripples); the water breaks his reflection (water.ts wader zone)
//   - THE NIGHT SHORE IS DRESSED (sets/lake_dress.ts): the ghat with his shawl and sandals, reeds, lotus, a moored boat,
//     the guards' charpai, tent and second shield, footprints, sand ripples, a driftwood log, the water pot
//   - FX hookups: bonfire(), lampDot(), goldThread() (which draws the thread itself) from fx_khichdi.ts
//   - BANK is tighter (33 deg) and a little higher, its water calmer; lake_sunrise has colour and contrast
// (builders: sets/lake_kit.ts, lake_dress.ts, lake_thread.ts; lights: sets/lake_looks.ts; staging: lake_wader.ts).
// Specs: research/VISUAL_REFS.md §2c, §3.4-3.6. Every VIEW / MARK / POINT name of the contract is kept.
//
// Axes (m, +y up, sand y = 0, water surface y = WATER_Y): the guards' bonfire is the origin. The NIGHT lens stands on
// the bank at +z and looks along -z across the water at the far ridge, so +x is SCREEN RIGHT at night. The waterline is
// z = WATERLINE. The BANK lens stands OVER THE WATER and looks back along +z at the near bank (so -x is screen right
// there): the royal canopy, the casket stand and the crowd stand on the strip of sand between the bonfire and the
// water (where the tile patches lie at night; the royal things are struck at night).
// THERE IS ONE PALACE RIDGE, ACROSS THE WATER (main's decision). BANK looks away from it: behind the royal canopy there
// are only tents, trees, plain standards and the winter sky. In shot 6 the courtiers point "across the lake" at the
// lamp window: toward and past the lens.
//
// THE NIGHT MASTER RHYMES WITH THE COURTYARD'S TALL MASTER (sets/masters.ts RHYME): the bonfire at the twig fire's
// spot (50 %, 60 %), the full moon at the pot's spot and width (50 %, 12 %; 30 % of the frame wide), the lamp dot at
// (82 %, 35 %). The moon and the lamp are placed by unprojecting those spots through VIEWS.night, and the pavilion is
// built round the lamp, so retuning the night lens moves them with it.
// NIGHT IS A LONG LENS FROM HIGH UP (22 deg, 24 m behind the bonfire, 2.4 m up; the plan: "high and tall"). Why: the
// man stands 20 m beyond the bonfire (the tile carpet lies between them), and through the stand-in's 50 deg lens his
// head was 4.5 % of the frame wide. Through this lens it is 6.3 %, the water is a 13 % band instead of 7 %, and the
// far ridge can be built at its true size (the gate's elephants are 5 m, the tusk tower 22 m).
//
// THE TILE VIEW (shot 17b): higher and steeper, down the tile path. Only the FIRE keeps the rhyme: the bonfire stays at
// (50 %, 60 %) through the crossfade from `night` and through MATCH 2 into TALL. Above the bonfire: the sand with the
// three tile patches, the water's edge, the man's head, the far lamp and its thread near the top. No moon.
//   night_tiles_close  where 17b opens: night_tiles moved TILE_REVEAL x closer along the line to the bonfire
//   night_tiles        where its reveal ends, and where MATCH 2 leaves from
//   The tiles are TILE = [0.9 m wide, 1.0 m deep], laid along TILE_DIR (straight toward the water): 1 tile at one pace
//   (1.2 m), 2 x 2 at 3.1 m, 10 x 10 centred at ten paces (12 m). The guards stand BESIDE their patches (screen right).
// Lights: lake_dusk (2-4a), lake_night (4b, 16-17b), lake_first (4c-5), lake_sunrise (6): sets/lake_looks.ts.
import * as THREE from "three";
import { Batch, V } from "../build";
import { NOINK } from "../ink";
import { ctex } from "../paint";
import { MirrorWater } from "../water";
import { fire } from "../fxin";
import { bonfire, lampDot, goldThread, registerThreadPath, smokeThread } from "../fx_khichdi";
import { atIn, smooth } from "../timing";
import { lakeStandIns } from "./lake_standins";
import type { StandIn } from "./lake_standins";
import { Mist } from "./mist";
import { RHYME, ASPECT, aimedView, atScreen, widthAt, pulledBack, axes, screenOf } from "./masters";
import { buildRidge, buildGround, buildReeds, buildBonfire, buildRoyalSpot, buildCamp, Valance } from "./lake_kit";
import { buildGhatSteps, buildShawl, buildShallowsSway, swayShallows, buildBoat, buildMooring, buildLotus, buildWaterPot, buildCharpai, buildTent, buildShield, buildFootprints, buildSand, buildDriftwood } from "./lake_dress";
import { threadPolyline } from "./lake_thread";
import type { ThreadDesign } from "./lake_thread";
import "./lake_looks";
import type { SetModule, SetInstance, SetCtx, SetFrame, V3, View, GlowPoint } from "./types";
import type { Pen } from "../toon";

// ---------------- the night master, from the rhyme numbers ----------------
export const WATERLINE = -17.2, WATER_Y = -0.3;
const tanHalf = (fov: number) => Math.tan((fov * Math.PI) / 360), deg = (r: number) => (r * 180) / Math.PI, rad = (d: number) => (d * Math.PI) / 180;
/** the bonfire's flame centre (the flames stand FLAME_H tall on the log cone) */
const BONFIRE: V3 = [0, 0.5, 0], FLAME_H = 1.0;
/** a lens `d` m (on the ground) behind the bonfire, looking along -z, pitched so the far shore sits at `horizon` % of
 *  the frame height and raised so the bonfire's flame centre sits at RHYME.fire (60 %) */
const fireView = (fov: number, horizon: number, d: number): View => {
  const T = tanHalf(fov), pitch = deg(Math.atan(((50 - horizon) / 50) * T));
  const y = BONFIRE[1] + d * Math.tan(rad(pitch) + Math.atan(((RHYME.fire[1] - 50) / 50) * T));
  return aimedView([0, y, d], 0, pitch, fov, 6);
};
/** the same lens turned and tightened so that screen point `c` (%) of `v` becomes the centre, `k` x closer */
const zoomTo = (v: View, c: [number, number], k: number): View => {
  const { F, X, Y, T } = axes(v), dx = ((c[0] - 50) / 50) * T * ASPECT, dy = ((50 - c[1]) / 50) * T;
  const dir: V3 = [F[0] + X[0] * dx + Y[0] * dy, F[1] + X[1] * dx + Y[1] * dy, F[2] + X[2] * dx + Y[2] * dy], l = Math.hypot(...dir);
  return { pos: v.pos, look: [v.pos[0] + (dir[0] / l) * 6, v.pos[1] + (dir[1] / l) * 6, v.pos[2] + (dir[2] / l) * 6], fov: deg(Math.atan(T / k)) * 2 };
};
const FOV = 22, HORIZON = 40;
const NIGHT: View = fireView(FOV, HORIZON, 24);
/** depth (m along the night view axis) of the moon disc and of the palace window */
const MOON_Z = 1400, LAMP_Z = 420;
const MOON: V3 = atScreen(NIGHT, RHYME.pot, MOON_Z);
/** the moon's diameter (m): as wide on screen as the pot (30 % of the frame width) */
export const MOON_D = (RHYME.potW / 100) * widthAt(NIGHT, MOON_Z);
const LAMP: V3 = atScreen(NIGHT, RHYME.lamp, LAMP_Z);
/** the far waterline (the quay of the palace ridge) */
const SHORE_Z = LAMP[2] + 4.5;

// ---------------- the tile view ----------------
/** one tile: [width, depth] in metres; the path's unit direction on the ground [x, z] (straight toward the water); the
 *  reveal inside shot 17b (1.8 x: with it the nearest tile is a quarter of the frame wide when the view opens AND a
 *  carpet tile is 80 x 24 px when it ends) */
export const TILE: [number, number] = [0.9, 1.0], TILE_DIR: [number, number] = [0, -1], TILE_REVEAL = 1.8;
/** the three patches' distances from the bonfire along the path (m): one pace, "two" paces (the patches must not
 *  touch, so it is 3.1 m), ten paces. THE DISTANCES ARE A CARTOON: at true scale the carpet would be a sliver. */
export const PACE = 1.2;
/** (the single tile lies 15 cm beyond one pace: seen from behind the bonfire, the flames would hide it)*/
const G1 = PACE + 0.15, G4 = 3.2, G100 = 10 * PACE;
const tileAt = (g: number, y = 0, side = 0): V3 => [TILE_DIR[0] * g - TILE_DIR[1] * side, y, TILE_DIR[1] * g + TILE_DIR[0] * side];
const NIGHT_TILES: View = fireView(60, 5.5, 6.25);
const NIGHT_TILES_CLOSE: View = pulledBack(NIGHT_TILES, BONFIRE, 1 / TILE_REVEAL);

// ---------------- the bank master ----------------
/** the BANK lens's x (the middle of its frame); screen right is -x, so a spot `u` m right of the middle is at XB - u */
const XB = -1.6, BX = (u: number) => XB - u;
/** the BANK master: from over the water toward the near bank, level and low so the wading man stays above the captions */
const BANK: View = { pos: [XB, 0.95, -32.6], look: [XB, 0.82, -14.8], fov: 33 };
/** the emperor's platform (a low carpeted takht, PLAT_H high) under the royal canopy: the middle of its footprint and
 *  its half size [x, z]. The canopy's four poles stand at its corners, so no mark is behind a pole. */
const CANOPY: V3 = [BX(0.6), 0, -14.55], CAN_HALF: [number, number] = [1.0, 0.9], PLAT_H = 0.45;
/** the man's spot in the water in BANK (x), the ghat he walks down (x0..x1; its top step at GHAT_Z) */
const POOR_X = -2.2, GHAT: [number, number] = [-3.3, -1.0], GHAT_Z = WATERLINE + 0.2;
/** CHEST-DEEP (phase B, main's direction): the water at his chest, shoulders, upper chest and arms above it. The feet
 *  of a man of card scale s stand CHEST x s under the surface. */
export const CHEST = 0.95;
const chestDeep = (s = 1) => WATER_Y - CHEST * s, MAN_Y = chestDeep(0.97);
/** WHERE HE STANDS AT NIGHT (phase B): OUT IN THE LAKE, 25 m beyond the near shore. Why: the NIGHT lens is a long
 *  lens from 2.4 m up, so it looks across the water at 3.5 deg. Standing 2.5 m off the shore (blocking) his waterline
 *  was 0.9 % of the frame above the shore line and the sand in front hid him up to the chin ("half cut, in the
 *  ground"). The near shore cannot come closer (the tile carpet lies on the sand right up to the water). Out here the
 *  water runs 4.4 % of the frame below his waterline: his submerged body, the ripples and his broken reflection have
 *  room, and his head sits against the far water and the quay. */
const NIGHT_MAN: [number, number] = [-3.45, -42];
/** FOR SCENE-LAKE: in the night shots (4b, 4c, 5, 16, 17a, 17b) draw the poor man THIS MUCH LARGER, standing on
 *  MARKS.poorWaterNight (chest-deep for this scale). Use sets/lake_wader.ts:
 *    wader(out, cam, t, poorManIn("water"), M("lake", "poorWaterNight"), { s: POOR_NIGHT_SCALE, a, shiver })
 *  (the card + his submerged body + the waterline + the ripples). Nothing near him gives the scale away; his head is
 *  about 9 % of the night frame's width. In BANK (4a, 6) he is 1x, on MARKS.poorWater / poorWade / poorBank. */
export const POOR_NIGHT_SCALE = 2.45;

// ---------------- the gold thread: a hand-drawn S on the water (sets/lake_thread.ts) ----------------
/** the stroke, as drawn in the NIGHT frame: from the water just in front of the quay under the lamp to the water just
 *  in front of the man's chest (he faces it); a gentle S that first lifts toward the horizon, then dips to him */
const manNightWater = screenOf(NIGHT, [NIGHT_MAN[0], WATER_Y, NIGHT_MAN[1]]);
/** the lamp's own reflection on the water as the NIGHT lens sees it (the mirror image of the lamp): the thread grows
 *  out of the foot of that column */
const LAMP_REFL = screenOf(NIGHT, [LAMP[0], 2 * WATER_Y - LAMP[1], LAMP[2]]);
const THREAD_D: ThreadDesign = {
  // from the reflection column it lifts away across the far water, then sweeps down past the fire's side of the lake
  // and comes in, nearly level, to just in front of his chest: an S you can see at phone size
  pts: [
    [LAMP_REFL.x + 0.2, LAMP_REFL.y + 0.5], [74, 46.6], [64, 45.8], [54, 47.7], [45, 50.5], [37.6, 51.25],
    [manNightWater.x + 5.4, manNightWater.y + 0.08],
  ],
};
/** the thread's polyline on the water (lamp end first): the spark of shot 16 and FX's glints ride on it */
export const THREAD: V3[] = threadPolyline(NIGHT, THREAD_D, WATER_Y);
registerThreadPath(THREAD);

// ---------------- the contract ----------------
/** props and FX spots. bonfire = the CENTRE OF THE FLAMES (the logs are under it at y = 0); moon = the disc's centre;
 *  lampWindow = the lamp in the far palace window; tile1 / tile4 / tile100 = the CENTRES of the three tile patches on
 *  the sand (1 tile, 2 x 2 tiles, 10 x 10 tiles of size TILE along TILE_DIR); threadEnd = where the painted gold thread
 *  on the water ends, just in front of the man's chest at night (the end of the hand-drawn curve THREAD); casket = the casket's
 *  centre on its waist-high draped stand (the stand's top is 0.16 m below); canopy = the middle of the emperor's
 *  platform under the royal canopy, on the sand (the platform's top is PLAT_H = 0.45 m up: MARKS.emperor). */
export const POINTS: Record<string, V3> = {
  bonfire: BONFIRE,
  moon: MOON,
  lampWindow: LAMP,
  tile1: tileAt(G1, 0.02), tile4: tileAt(G4, 0.02), tile100: tileAt(G100, 0.02),
  threadEnd: THREAD[THREAD.length - 1],
  /** NEW (phase B): where the painted thread starts on the water, under the lamp (fx_beats threadStart() reads it) */
  threadStart: THREAD[0],
  casket: [BX(-1.1), 1.0, -15.9],
  canopy: CANOPY,
};
/** where the cast stands (feet). The marks in the water are BELOW the surface (y < 0): the water hides the body. */
export const MARKS: Record<string, V3> = {
  // BANK (dusk and sunrise). THE FRAME HAS A CENTRE: the emperor stands on his low platform under the middle of the
  // canopy (his head is the highest in the frame; nobody stands in front of him or at his left).
  emperor: [BX(0.6), PLAT_H, -14.6],
  // the three courtiers in a group at his right shoulder (screen left of him), behind the casket: its glow reaches them
  courtier1: [BX(-1.52), 0, -14.8], courtier2: [BX(-1.1), 0, -14.45], courtier3: [BX(-0.74), 0, -14.8],
  // the casket stand is at the front, centre-left (POINTS.casket); the two bearers stand beside it, screen left
  bearer1: [BX(-1.9), 0, -15.85], bearer2: [BX(-1.75), 0, -15.2],
  // six townsfolk in a clump on the left third (two rows)
  crowd1: [BX(-3.05), 0, -15.9], crowd2: [BX(-2.67), 0, -15.95], crowd3: [BX(-2.3), 0, -15.9], crowd4: [BX(-2.87), 0, -15.2], crowd5: [BX(-2.5), 0, -15.25], crowd6: [BX(-2.12), 0, -15.2],
  // Birbal alone at the right edge, clear sand between him and the canopy
  birbalWatch: [BX(2.45), 0, -15.3],
  // the poor man. THE LANE AT FRONT-CENTRE IS HIS: he steps out of the crowd to poorBank (just right of the casket
  // stand: in shot 6 his hand reaches left toward it, the emperor is above and right of him), walks down the ghat
  // (poorWade is its third step) and wades on past its foot until he stands chest-deep (poorWater), toward the bank lens.
  poorBank: [BX(-0.3), 0, -16.4], poorWade: [BX(0.15), -0.51, GHAT_Z - 1.6], poorWater: [POOR_X, MAN_Y, -20.2],
  // the night spot (phase B: out in the lake, see NIGHT_MAN), feet deep enough for a figure drawn POOR_NIGHT_SCALE x
  // to stand chest-deep
  poorWaterNight: [NIGHT_MAN[0], chestDeep(POOR_NIGHT_SCALE), NIGHT_MAN[1]],
  // THE GUARDS HAVE TWO SETS OF MARKS (main's decision):
  //   fireside1..3 (NEW)  the NIGHT master, shots 4b, 4c, 5, 16 and 17a: they squat or sit by the bonfire, hands to
  //                       the fire, all on its right, clear of the line between the man and the lamp (their heads sit
  //                       below the gold thread and below the man's head on screen)
  //   guard1..3           the tile view, shot 17b ONLY: FX-B's spots IN the fading fan, at 1, 2 and 10 paces from the
  //                       bonfire's centre (fx_rays RAY_GUARDS): guard1 sits cross-legged, guard2 squats, guard3 stands
  fireside1: [1.72, 0, 0.9], fireside2: [1.15, 0, 0.0], fireside3: [0.6, 0, -0.95],
  guard1: [0.919, 0, -0.771], guard2: [-1.014, 0, -2.175], guard3: [2.495, 0, -11.738],
};
export const VIEWS: Record<string, View> = {
  default: NIGHT,
  /** THE BANK MASTER (2-4a, 6) and the end of the slow push that runs through 2, 3 and 4a (1.25x; the lens sinks a
   *  little so the head of the man in the water stays above the captions, and drifts 0.5 m to screen right so Birbal
   *  stays inside the frame's edge) */
  bank: BANK,
  bank_push: { pos: [BX(0.45), 0.82, -29.04], look: [BX(0.45), 0.72, -14.8], fov: 33 },
  /** THE NIGHT MASTER (4b-5, 16, 17a): it rhymes with the courtyard's `tall` */
  night: NIGHT,
  /** shot 5's push end, 1.2x tighter, eased toward the lamp side: his profile at the left, the dot at the right, the
   *  moon whole at the top (phase B: re-aimed for the man out in the lake; his face stays above the caption band) */
  night_lamp: zoomTo(NIGHT, [53, 44.8], 1.2),
  /** THE TILE VIEW (17b): where it opens, and where its reveal ends (MATCH 2, the fire match, leaves from here) */
  night_tiles_close: NIGHT_TILES_CLOSE,
  night_tiles: NIGHT_TILES,
};

// ---------------- painted cards ----------------
const softDisc = (key: string, stops: [number, number][]) => ctex(key, 256, 256, (g) => {
  const gr = g.createRadialGradient(128, 128, 0, 128, 128, 128);
  for (const [at, a] of stops) gr.addColorStop(at, `rgba(255,255,255,${a})`);
  g.fillStyle = gr; g.fillRect(0, 0, 256, 256);
});
/** the tree line that closes the horizon behind the camp (an alpha silhouette, fogged by the scene) */
const treeLineTex = () => ctex("lkTreeLine", 2048, 256, (g, r) => {
  g.clearRect(0, 0, 2048, 256); g.fillStyle = "#ffffff";
  for (let x = -40; x < 2090; x += 22 + r() * 30) { const rad = 34 + r() * 46, y = 250 - rad * (0.9 + r() * 0.9); g.beginPath(); g.ellipse(x, y, rad * 1.25, rad, 0, 0, 7); g.fill(); g.fillRect(x - rad * 1.2, y, rad * 2.4, 260 - y); }
});
const unlit = (o: THREE.MeshBasicMaterialParameters) => new THREE.MeshBasicMaterial({ fog: false, ...o });

const isNight = (l: string) => l === "lake_night" || l === "lake_first";

/** the NIGHT shore's dressing (phase B, sets/lake_dress.ts), placed for what the NIGHT lens sees: no grit or grass on
 *  the sand the fading fan of rays lies on (flat sand, |x| < 10.4, z 0..-15.6: fx_rays.ts), nothing crosses the moon,
 *  the lamp dot or the thread; only flat sand in the caption band (z about -1..7) */
const onTilePath = (x: number, z: number) => (z < 0.6 && z > -17.3 && Math.abs(x) < 10.4);
/** the man's footprints from the camp to the ghat's top step (they pass between the bonfire and the woodpile) */
const PRINTS: [number, number][] = [[0.35, 14.6], [-0.15, 9.5], [-0.9, 4.6], [-1.12, 0.6], [-1.25, -4.5], [-1.75, -11.5], [-2.25, -16.95]];
/** the moored boat (centre, yaw: the prow points out into the lake and into the frame) */
/** (the boat lies side-on at the left edge, 13 m out, its prow toward the man: clear of his column) */
const BOAT: V3 = [-5.65, WATER_Y, -30], BOAT_YAW = Math.PI / 2 + 0.3;

/** when the man drops his shawl and sandals on the ghat's top step: scenes/lake.ts PM_SHAWL = BEATS["3.sunrise"] + 0.22
 *  (BEATS["3.sunrise"] is timing.ts atIn(3, "sunrise"); a set may not import shots.ts). Keep the two in step. */
const SHAWL_T = atIn(3, "sunrise") + 0.22;
const drawGlint = (p: Pen) => {
  const g = p.g, gr = g.createRadialGradient(64, 16, 0, 64, 16, 64);
  gr.addColorStop(0, "rgba(255,255,255,1)"); gr.addColorStop(0.2, "rgba(255,255,255,0.7)"); gr.addColorStop(0.5, "rgba(255,255,255,0.18)"); gr.addColorStop(1, "rgba(255,255,255,0)");
  g.save(); g.scale(1, 0.25); g.fillStyle = gr; g.fillRect(0, 0, 128, 128); g.restore();
};
const gh = (i: number, s: number) => { const v = Math.sin(i * 127.1 + s * 311.7) * 43758.5453; return v - Math.floor(v); };
/** a few slow glints lying on the water ahead of the lens: at night beyond the near shore (silver; never on the man or
 *  the thread's end), at dusk / sunrise in the strip of water below the caption band (warm). Each lives 2-3.5 s. */
const waterGlints = (fr: SetFrame, night: boolean) => {
  const c = fr.cam, fwd = new THREE.Vector3(); c.getWorldDirection(fwd);
  const hl = Math.hypot(fwd.x, fwd.z) || 1, fx = fwd.x / hl, fz = fwd.z / hl, th = Math.tan((c.fov * Math.PI) / 360) * ASPECT;
  const n = night ? 9 : 5, gain = night ? 0.85 : 0.55, col = fr.light === "lake_sunrise" ? [1.0, 0.86, 0.7] : fr.light === "lake_dusk" ? [0.95, 0.85, 0.8] : [0.85, 0.92, 1.0];
  for (let i = 0; i < n; i++) {
    const per = 2 + 1.5 * gh(i, 1), cc = fr.t / per + gh(i, 2), ph = cc - Math.floor(cc), cyc = Math.floor(cc);
    const env = Math.sin(Math.PI * ph) ** 2;
    if (env < 0.03) continue;
    const d = night ? 46 + 110 * gh(i + cyc * 13, 3) ** 1.6 : 3.9 + 2.0 * gh(i + cyc * 13, 3), lat = (gh(i + cyc * 13, 4) - 0.5) * 1.8 * d * th;
    const x = c.position.x + fx * d - fz * lat, z = c.position.z + fz * d + fx * lat;
    if (night && z > WATERLINE - 1) continue;
    if (night && Math.abs(lat / (d * th) * 50 + 50 - 26) < 8) continue;         // not on the man (NIGHT x 26 %)
    const w = (16 / 1080) * 2 * d * th * (0.7 + 0.6 * gh(i + cyc * 13, 5));
    fr.out.fx.push({ key: "lkGlint", cw: 128, ch: 32, draw: drawGlint, x, y: WATER_Y + w * 0.12 + 0.01, z, w, h: w * 0.25, mode: "add", gain: gain * env * (col[0] + col[1] + col[2]) / 3 });
  }
};

const build = (_ctx: SetCtx): SetInstance => {
  const root = new THREE.Group(), royal = new THREE.Group(), nightG = new THREE.Group(), fireAlive = new THREE.Group(), fireDead = new THREE.Group();
  root.add(royal, nightG, fireAlive, fireDead);
  const P = POINTS;
  // ---- the world: sand, the far ridge, the camp behind the bank ----
  const b = new Batch();
  buildGround(b, WATERLINE, SHORE_Z, GHAT);
  buildRidge(b, LAMP, SHORE_Z);
  const pennants = buildCamp(b, root, NIGHT.pos[2] + 2);
  // reed beds along the bank outside the night frame (BANK sees them)
  buildReeds(b, [[7.6, WATERLINE - 1.1, 12], [-7.4, WATERLINE - 0.6, 12], [11, WATERLINE - 0.9, 14], [-11.5, WATERLINE - 1.0, 12]]);
  // ---- the night shore (phase B): the ghat below the man with his shawl and sandals, the shallows, the moorings ----
  const shawlAt = buildGhatSteps(b, GHAT[0], GHAT[1], WATERLINE, WATER_Y);
  // his shawl and sandals: their own group, shown from the moment he drops them (SHAWL_T)
  const shawl = new THREE.Group(), sb = new Batch(); buildShawl(sb, shawlAt); sb.build(shawl); root.add(shawl);
  // the reeds and bulrushes sway (round 3): their own pivoting groups, on the NOINK layer so the world ink's outline
  // pass never draws a still copy of them
  const reeds = buildShallowsSway(root, [[-4.45, WATERLINE - 0.75, 16, 1.05], [-3.75, WATERLINE - 1.5, 9, 0.75], [4.1, WATERLINE - 0.7, 14, 0.95], [4.65, WATERLINE - 1.4, 10, 1.15], [5.6, WATERLINE - 0.9, 12, 1.0], [-5.6, WATERLINE - 1.1, 12, 0.9]], WATER_Y);
  for (const g of reeds) g.traverse((o) => o.layers.set(NOINK));
  buildLotus(b, [[-0.45, WATERLINE - 1.2, 0.32], [0.35, WATERLINE - 2.0, 0.27], [-0.05, WATERLINE - 3.1, 0.36], [0.95, WATERLINE - 1.6, 0.25], [1.6, WATERLINE - 2.7, 0.3], [-4.1, WATERLINE - 2.4, 0.3], [-3.55, WATERLINE - 3.5, 0.26]],
    [[0.5, WATERLINE - 1.6, 0.55], [-0.6, WATERLINE - 2.4, 0.45], [1.15, WATERLINE - 2.6, 0.7], [-3.95, WATERLINE - 1.9, 0.6]], WATER_Y);
  const bf: [number, number] = [Math.sin(BOAT_YAW), Math.cos(BOAT_YAW)];
  buildMooring(b, [-4.75, WATER_Y - 0.6, -29.2], [-5.75, 3.3, -29.9], [-4.35, WATER_Y, -27.6], [BOAT[0] + bf[0] * 1.35, WATER_Y + 0.32, BOAT[2] + bf[1] * 1.35]);
  // ---- the guards' camp round the bonfire: a charpai behind the spears, a guard tent at the right edge, a second shield ----
  buildCharpai(b, -2.35, -3.75, 1.8, 0.8, 0.42, 0.06);
  buildTent(b, 3.95, -3.7, 1.35, -1.9);
  buildShield(b, [-1.38, 0.32, 1.55], 0.9, 0.4);
  // ---- the sand: the man's footprints to the ghat, grit and dry grass; in the foreground a driftwood log and the
  //      guards' big clay water pot with a brass lota on it ----
  // (the prints are their own mesh: the tile view hides them, they must not draw over the lit carpet)
  const pb = new Batch(), prints = new THREE.Group(); root.add(prints);
  buildFootprints(pb, PRINTS); pb.build(prints, false);
  buildSand(b, -3.6, 3.6, 7.6, 14, onTilePath);   // (below the caption band only)
  buildDriftwood(b, -2.95, 10.4, 1.9, 0.18);
  buildWaterPot(b, 1.08, 11.5, 1.0, true);
  b.build(root);
  const boat = buildBoat(root);
  boat.position.set(...BOAT); boat.rotation.y = BOAT_YAW;
  buildBonfire(root, fireAlive, fireDead);
  const water = new MirrorWater({ x0: -700, x1: 700, z0: SHORE_Z - 0.6, z1: WATERLINE + 0.25, y: WATER_Y, res: 0.5, refl: [0.4, 0.88], tint: "#8f98c4", chop: 0.34, speed: 0.95, marks: 0.5, flow: [0.42, 0.1] });
  root.add(water.mesh);
  // the tree line far behind the camp (BANK only: it stands behind the night lenses)
  const treeLine = new THREE.Mesh(new THREE.PlaneGeometry(900, 34).rotateY(Math.PI), new THREE.MeshBasicMaterial({ map: treeLineTex(), transparent: true, alphaTest: 0.5, fog: true }));
  treeLine.position.set(0, 16.5, 190); treeLine.layers.set(NOINK); root.add(treeLine);
  // ---- the royal spot (dusk, sunrise): canopy, carpet, bolster, the casket stand, torch poles ----
  const rb = new Batch();
  const torches = buildRoyalSpot(rb, P.canopy, CAN_HALF, PLAT_H, P.casket, [[BX(-2.6), -13.7], [BX(2.15), -13.6]]);
  rb.build(royal);
  const valance = new Valance(royal, P.canopy, CAN_HALF);
  // a plain casket for the set previews (in the film the scene draws the casket, and its lid)
  const casket = new THREE.Mesh(new THREE.BoxGeometry(0.52, 0.3, 0.34), new THREE.MeshBasicMaterial({ color: "#5e3b26" }));
  casket.position.set(P.casket[0], P.casket[1], P.casket[2]); royal.add(casket);
  // ---- the night things: the moon, the hand-drawn gold thread, the stand-in tiles (the lamp dot is FX's lampDot) ----
  const moon = new THREE.Mesh(new THREE.CircleGeometry(MOON_D / 2, 72), unlit({ color: new THREE.Color(1.5, 1.46, 1.3) }));
  moon.layers.set(NOINK); moon.renderOrder = -0.4; nightG.add(moon);
  const moonHalo = new THREE.Sprite(new THREE.SpriteMaterial({ map: softDisc("lkMoonHalo", [[0, 0.5], [0.42, 0.42], [0.5, 0.2], [0.75, 0.06], [1, 0]]), color: new THREE.Color(0.5, 0.6, 0.9), fog: false, depthWrite: false, transparent: true, blending: THREE.AdditiveBlending }));
  moonHalo.layers.set(NOINK); moonHalo.renderOrder = -0.45; moonHalo.scale.setScalar(MOON_D * 2.3); nightG.add(moonHalo);
  // (the gold thread is drawn by FX goldThread() along THREAD: glints and brush dabs on the ripples)
  // (the stand-in tiles are gone: the explanation is FX's fading fan of rays, fx_rays.ts, drawn on the flat sand)
  // ---- mist: wisps far out over the water (beyond the man), at the foot of the ridge, and a few thin wisps on the
  //      shallows right of the man (his waterline stays clear: it is drawn now, lake_wader.ts) ----
  const mistLake = new Mist({ at: [0, WATER_Y, -80], spread: [40, 26], n: 16, w: [12, 26], h: [0.6, 1.4], lift: [0.2, 0.8], opacity: 0.28, seed: 3, drift: 1.1 });
  const mistFar = new Mist({ at: [0, WATER_Y, SHORE_Z + 60], spread: [150, 45], n: 12, w: [70, 150], h: [4, 9], lift: [1, 4.5], opacity: 0.22, seed: 7 });
  const mistNear = new Mist({ at: [3.2, WATER_Y, -26], spread: [3.4, 3], n: 4, w: [3, 5.5], h: [0.22, 0.4], lift: [0.04, 0.18], opacity: 0.22, seed: 13, drift: 0.4 });
  root.add(mistLake.root, mistFar.root, mistNear.root);
  const fwd = new THREE.Vector3();
  return {
    root,
    update: (fr: SetFrame) => {
      const L = fr.light, night = isNight(L), first = L === "lake_first", dusk = L === "lake_dusk", sunrise = L === "lake_sunrise";
      royal.visible = !night; nightG.visible = night;
      casket.visible = fr.id === 0;
      // the moored boat rides the water a little
      boat.position.y = BOAT[1] + 0.025 * Math.sin(fr.t * 0.85); boat.rotation.z = 0.025 * Math.sin(fr.t * 0.6 + 1.1); boat.rotation.x = 0.012 * Math.sin(fr.t * 0.7);
      // the bonfire (FX): burning at night (flames to the waist, sparks, the warm pool that stops, its light on the
      // guards), laid and unlit at dusk, dead and grey at sunrise (a thin thread off the ash)
      fireAlive.visible = !sunrise; fireDead.visible = sunrise;
      if (night) {
        bonfire(fr.out, fr.info, P.bonfire, fr.t, { k: 1, light: 1.5, glowR: 3.2 });
        // a thin smoke rises off it and fades below the gold thread's line (round 3: background life)
        smokeThread(fr.out, fr.info, [P.bonfire[0] + 0.05, P.bonfire[1] + 0.45, P.bonfire[2] - 0.05], fr.t, { top: P.bonfire[1] + 0.85, w: 0.05, col: "#9a9cb2", shade: "#5c5f7e", warm: 0.35, k: 0.7, cycle: 5.4, seed: 21 });
      }
      if (sunrise) bonfire(fr.out, fr.info, P.bonfire, fr.t, { k: 0 });
      if (dusk) torches.forEach((p, i) => {
        fire(fr.out, p, 0.36, fr.t, { seed: 3 + i * 5, embers: false, smoke: false });
        smokeThread(fr.out, fr.info, [p[0], p[1] + 0.32, p[2]], fr.t, { top: p[1] + 1.25, w: 0.035, col: "#8e8798", shade: "#5f5a72", warm: 0.4, k: 0.5, cycle: 4.6, seed: 31 + i * 7 });
      });
      if (!night) valance.update(fr.t);
      shawl.visible = fr.t >= SHAWL_T;
      swayShallows(reeds, fr.t);
      // a few glints on the water (moonlight at night, sky at dusk and sunrise): slow, never in the caption band
      waterGlints(fr, night);
      water.update(fr.t);
      (water.U.uTint.value as THREE.Color).set(night ? "#8f98c4" : sunrise ? "#e6dcd6" : "#b9bcd8");
      // BANK's water is calmer (less wobble, no long streaks, a smaller share of reflection): the crowd's mirror image
      // under the bank reads as water, not as a second busy picture. At night the man's reflection breaks up.
      water.U.uMarks.value = night ? 0.58 : 0.4;
      if (night) { water.calm(0.004, 0.004, [0.4, 0.88]); water.wader(NIGHT_MAN[0], NIGHT_MAN[1], 1, 0.36 * POOR_NIGHT_SCALE, fr.cam.position); }
      else { water.calm(0.002, 0.0014, [0.2, 0.42]); water.wader(MARKS.poorWater[0], MARKS.poorWater[2], 0.8, 0.45, fr.cam.position); }
      for (const p of pennants) p.update(fr.t);
      (treeLine.material as THREE.MeshBasicMaterial).color.set(dusk ? "#3f4a66" : sunrise ? "#b9a8a4" : "#141c30");
      fr.cam.getWorldDirection(fwd);
      if (night) {
        // at first light the moon only PALES (round 3: it used to sink 3 %, and the 4b -> 4c time dissolve showed two
        // moons). The sky, the rose horizon and his blue face carry first light.
        const mp = MOON;
        // the tile view has no moon (main's decision): from that high lens its mirror image would lie on the water
        // like a second moon, so the disc is put out while the lens looks steeply down
        moon.visible = moonHalo.visible = fwd.y > -0.3;
        moon.position.set(...mp); moon.lookAt(fr.cam.position);
        (moon.material as THREE.MeshBasicMaterial).color.setRGB(first ? 1.22 : 1.5, first ? 1.16 : 1.46, first ? 1.1 : 1.3);
        moonHalo.position.set(...mp); (moonHalo.material as THREE.SpriteMaterial).opacity = first ? 0.6 : 1;
        // the lamp dot (FX): a 12 px core and a 45 px halo at 1080 wide in every lens, a slow flicker, never moves
        lampDot(fr.out, fr.info, P.lampWindow, fr.t, { fov: fr.cam.fov });
        // the thread: FX draws it along the hand-placed S (glints and brush dabs on the ripples, redrawn on fours)
        goldThread(fr.out, fr.info, THREAD[0], THREAD[THREAD.length - 1], fr.t, { fov: fr.cam.fov, path: THREAD, k: first ? 0.85 : 1 });
      }
      // mist: thin at dusk, silver at night, rose-grey at first light, thick peach fog at sunrise
      const mc: V3 = night ? (first ? [0.62, 0.6, 0.78] : [0.46, 0.55, 0.8]) : sunrise ? [1.0, 0.9, 0.82] : [0.56, 0.6, 0.78];
      const mk = sunrise ? 1.5 : dusk ? 0.55 : first ? 1.15 : 1;
      // seen from high up (the tile view) the upright mist bands read as sheets: thin them out with the lens's pitch
      const flat = 1 - smooth((-fwd.y - 0.2) / 0.3);
      mistLake.update(fr.t, fr.cam.position, true, mc, mk * flat);
      mistFar.update(fr.t, fr.cam.position, night, mc, mk);
      mistNear.update(fr.t, fr.cam.position, night, mc, mk * flat);
      // preview stand-ins. Night: the man at POOR_NIGHT_SCALE; the guards squatting at the fireside marks in the
      // night master, standing beside their tile patches in the tile view. Day: the bank cast (the poor man twice: at
      // the head of his lane and chest-deep at its end).
      const tileView = fwd.y < -0.3, at = (n: string, o: Partial<StandIn> = {}): StandIn => ({ name: n, p: MARKS[n], ...o });
      prints.visible = !tileView;
      lakeStandIns(fr, night
        ? [at("poorWaterNight", { s: POOR_NIGHT_SCALE, noBlob: true }), ...(tileView ? [at("guard1", { mode: "cross" }), at("guard2", { mode: "squat" }), at("guard3")] : [at("fireside1", { mode: "squat" }), at("fireside2", { mode: "squat" }), at("fireside3", { mode: "squat" })])]
        : [...["emperor", "courtier1", "courtier2", "courtier3", "bearer1", "bearer2", "crowd1", "crowd2", "crowd3", "crowd4", "crowd5", "crowd6", "birbalWatch", "poorBank"].map((n) => at(n)), at("poorWater", { noBlob: true })]);
    },
    glows: (fr: SetFrame): GlowPoint[] => {
      // (at night the bonfire's own light comes from FX bonfire())
      if (fr.light === "lake_dusk") return torches.map((p) => ({ p: [p[0], p[1], p[2] - 0.2] as V3, col: [0.9, 0.5, 0.2] as V3, r: 2.4 }));
      return [];
    },
  };
};

export const SET: SetModule = { name: "lake", build, VIEWS, MARKS, POINTS, KENNEY: [], LIGHT: "lake_night", FAR: 4000, T: 15 };
