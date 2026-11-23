// HUB: a Maharashtrian wada courtyard (chowk) on Diwali night. Two-storey wings on four sides: basalt plinth, red-oxide
// veranda behind carved teak columns with bracket capitals, a teak gallery with turned balusters under the tiled eave,
// lime-washed walls with real door and window openings (lit interiors), akash kandil star lanterns hanging from the
// eaves, marigold swags and torans, diyas on steps / plinths / railings / sills, a big lotus rangoli ringed with diyas,
// Lakshmi's footprints, a tulsi vrindavan, a brass urli with floating flowers and lamps, fairy lights across the
// court, and a lamp-lit town with a temple spire around it. The film opens and closes here (shots 1, 16, 18, 24, 25).
//
// Layout (metres, +z toward the usual lens): rangoli centre (0, 0.4), r 1.7; the narrators pose on the main-door steps
// (z -3.7 .. -4.9, see MARKS); back wing wall at z = -6.6 (veranda edge -4.4, door steps to -3.72); side wings walls at x = +-8; front wing wall at
// z = 12.7 (veranda edge 10.5).
import * as THREE from "three";
import { Batch, lam, V } from "../build";
import { wt } from "../timing";
import { Diyas, DiyaSpec } from "../lamps";
import type { SetModule, SetInstance, SetCtx, SetFrame, GlowPoint, V3 } from "./types";
import {
  Frame, Hole, wallGeo, opening, columnGeo, bracketGeo, railing, plasterMat, woodMat, flatMat, litMat, tileRoofMat, roofPlane,
  slabTex, basaltTex, doorTex, shutterTex, town, temple, blockerTest,
} from "./arch";
import { Bulbs, Kandils, KandilSpec, HeroDiya, toran, garlandDrop, rangoliMesh, urli, tulsi, kalash, samai, sag, festoon, StrandSpec, WARM, MULTI, footprintsTex } from "./lanterns";
import { standIns } from "./standins";
import { bush } from "./nature";
import { NOINK } from "../ink";

// ---------------- layout ----------------
const RC: [number, number] = [0, 0.4];   // rangoli centre (x, z)
const RR = 1.7;                          // rangoli radius
const BZ = -6.6;                         // back wing wall plane
const VD = 2.2, PH = 0.6;                // veranda depth, plinth height
const GY = 3.8;                          // gallery floor
const EY = 6.6;                          // eave line
const HERO: V3 = [0.05, 0, 2.25];
/** centre of the hero diya's flame (the hook's first frame looks at it) */
export const HERO_FLAME: V3 = [0.144, 0.112, 2.305];
/** the doorstep rangoli at the foot of the main steps (dead centre in every hub shot, ~12 s on screen). "door" has a
 *  red swastik at its centre: correct and auspicious, but a global audience may misread it and it may trip
 *  moderation. USER DECISION PENDING: set "lotus" (or "kolam") to drop it; nothing else depends on this. */
export const DOOR_RANGOLI: "door" | "lotus" | "kolam" = "door";
// the main steps: top step 0.4 m high (z -4.4 .. -4.06), bottom step 0.2 m (z -4.06 .. -3.72), veranda floor PH + 0.012
const TOP = 0.4, BOT = 0.2, VER = PH + 0.012, ZT = -4.23, ZB = -3.89, ZV = -4.52;

export const MARKS: Record<string, V3> = {
  // the five narrators posed on the main steps like a family photo, so every face clears the one in front:
  // front row on the bottom step (Ayodhya grandmother left, Gujarati merchant right), the Goan kid between them on the
  // top step, the Maharashtrian and Bengali women behind on the veranda
  n1: [-0.7, BOT, ZB], n2: [0, TOP, ZT], n3: [0.7, BOT, ZB], n4: [-0.34, VER, ZV], n5: [0.34, VER, ZV],
  // the two who arrive in shot 18 step up onto the ends of the bottom step (a hair in front of the front row), so all
  // seven faces stay clear: the back row's gaps are taken by the women, the merchant's pagdi would hide anyone behind it
  n6: [-1.16, BOT, -3.85], n7: [1.16, BOT, -3.85],
  // ...walking in on the ground along the foot of the plinth from off-frame left / right (stage ramps them up the step)
  n6_in: [-2.2, 0, -3.85], n7_in: [2.2, 0, -3.85],
  // the hero diya on the near edge of the rangoli (cup base)
  hero_diya: HERO,
  rangoli: [RC[0], 0, RC[1]],
  // shot 16: the main door of the back wing; Bali pops up out of the top step in front of the lit doorway, the aarti
  // woman on the bottom step to his right (screen left), the kid with the sparkler on the veranda (screen right)
  door: [0, PH, BZ + 0.3],
  door_bali: [0, TOP, ZT],
  door_woman: [-0.66, BOT, ZB],
  door_kid: [0.6, VER, -4.6],
  tulsi: [-4.4, 0, -0.4],
  urli: [4.0, 0, 0.6],
};

export const VIEWS = {
  // default = the five narrators on the steps (the hook's end framing)
  default: { pos: [0, 1.95, 4.0], look: [0, 1.25, -4.1], fov: 34 },
  // the five on the steps: faces ~10 % of the frame, back row ~33 %, the kid ~51 % (above the caption band)
  group5: { pos: [0, 1.95, 4.0], look: [0, 1.25, -4.1], fov: 34 },
  // all seven on the steps (front row of four on the bottom step): faces ~8.5 %
  group7: { pos: [0, 2.0, 4.4], look: [0, 1.35, -4.0], fov: 41 },
  // CU of the hero diya (flame centre HERO_FLAME at ~43 % height, 71 % across): lens 0.40 m from the flame, a little
  // above it, so the whole clay cup and its spout read under the flame; narrators soft at the top right behind
  hook_flame: { pos: [0.144, 0.147, 2.703], look: [-0.306, -0.502, -1.281], fov: 52 },
  // MS of the main door: Bali on the top step in the lit doorway, the aarti woman left, the kid with the sparkler right
  door: { pos: [0, 1.6, 2.3], look: [0, 1.4, -4.2], fov: 36 },
  // end crane: up over the front of the courtyard looking over the back wing: the seven on the lit steps at ~78 %
  // height (clear of the captions), the lamp-lit town and the temple spire in the middle, the sky (fireworks) on top
  crane_top: { pos: [0, 11, 13], look: [0, 4, -22], fov: 58 },
  // the same crane tilted up: lamp-lit town to the horizon, sky for fireworks
  crane_sky: { pos: [0, 22, 16], look: [0, 4, -48], fov: 56 },
} satisfies Record<string, { pos: V3; look: V3; fov?: number; roll?: number }>;

// ---------------- the hero diya's flame ----------------
// lanterns.ts HeroDiya draws a straight-sided cone (its profile narrows linearly-concave above a low belly). For the
// hook's first frame the hub swaps in this teardrop: round base, belly widest ~30 % up, convex sides, a fine tip with a
// slight curl, a white core over a blue base, a ~2.5 Hz sway and a flicker. Same uniforms as HeroDiya's material.
// (For main: lift TEAR_VS / TEAR_FS into lanterns.ts HeroDiya so the merchant's desk diya gets it too, then drop the swap.)
const TEAR_VS = /* glsl */ `
uniform float uTime; uniform float uH; uniform float uW;
varying vec2 vUv;
void main() {
  vUv = uv;
  float fl = 1.0 + 0.05 * sin( uTime * 15.7 ) + 0.035 * sin( uTime * 27.3 + 1.3 ) + 0.025 * sin( uTime * 6.1 + 0.4 );
  vec4 c = modelViewMatrix * vec4( 0.0, 0.0, 0.0, 1.0 );            // wick tip in view space; the quad faces the lens
  c.xy += vec2( ( uv.x - 0.5 ) * uW * 1.5, uv.y * uH * fl );        // 1.5 x the flame width: room for the sway and curl
  gl_Position = projectionMatrix * c;
}`;
const TEAR_FS = /* glsl */ `
uniform float uTime; uniform vec3 uCore; uniform vec3 uMid; uniform vec3 uOuter; uniform vec3 uBase;
varying vec2 vUv;
// half-width (flame-width units) at height y (0 wick .. 1 tip): round base, widest ~30 % up, convex sides, fine tip
float prof( float y ) { return ( y <= 0.0 || y >= 1.0 ) ? 0.0 : 0.95 * pow( y, 0.45 ) * pow( 1.0 - y, 1.05 ); }
void main() {
  float y = vUv.y * 1.06 - 0.03;
  float sway = 0.07 * sin( uTime * 15.7 ) + 0.03 * sin( uTime * 9.4 + 2.0 );
  float tc = smoothstep( 0.5, 1.0, y );
  float x = ( vUv.x - 0.5 ) * 1.5 - sway * y * y - 0.06 * tc * tc;   // the body sways, the tip curls a little
  float d = abs( x ) / max( prof( y ), 1e-4 );
  float aa = clamp( fwidth( d ) * 1.2, 0.002, 0.3 );
  float a = ( y <= 0.0 || y >= 1.0 ) ? 0.0 : 1.0 - smoothstep( 1.0 - aa, 1.0 + aa, d );
  if ( a < 0.01 ) discard;
  float yc = ( y - 0.05 ) / 0.6;                                    // the core: a smaller teardrop low in the flame
  float dc = abs( x ) / max( prof( yc ) * 0.55, 1e-4 );
  float core = ( yc <= 0.0 || yc >= 1.0 ) ? 0.0 : 1.0 - smoothstep( 0.72, 1.0, dc );
  vec3 col = mix( uOuter, uMid, 1.0 - smoothstep( 0.45, 0.8, d ) );
  col = mix( col, uCore, core );
  float base = ( 1.0 - smoothstep( 0.02, 0.17, y ) ) * ( 1.0 - 0.55 * core );   // blue at the wick
  col = mix( col, uBase, base * 0.85 );
  gl_FragColor = vec4( col * a, a );
}`;

// ---------------- materials ----------------
const M = () => ({
  plaster: plasterMat("wadaCream", "#efdcb4"),
  plaster2: plasterMat("wadaOchre", "#e8c27e"),
  // upper floors: a cool lime wash (reads moon-blue at night; the lamp-lit veranda below stays warm)
  upper: plasterMat("wadaLime", "#dfe4ee"),
  terraceFloor: lam("hubTerrace", () => ({ map: slabTex("hubTerrace", ["#b9b2a6", "#b1aa9e", "#c1baae"], "#8a8478", 0.5) })),
  parapet: plasterMat("wadaParapet", "#e6dccb", 0.7),
  basalt: lam("hubBasalt", () => ({ map: basaltTex() })),
  oxide: lam("redOxide", () => ({ map: slabTex("redOxide", ["#a8402e", "#9e3a2a", "#b04632"], "#7a2a20", 0.45) })),
  floor: lam("hubSlabs", () => ({ map: slabTex("hubSlabs", ["#aeb3c0", "#a5aab8", "#b7bcc8", "#9ea3b2", "#b2b5bf"], "#767a8a", 0.75) })),
  teak: woodMat("teak", "#9a6036"),
  teakDark: woodMat("teakDark", "#6e3f22"),
  stoneBase: flatMat("#cfc6b8"),
  roof: tileRoofMat("#8a4a40"),
  ridge: flatMat("#6a3a32"),
  fascia: woodMat("fascia", "#7a4426"),
  lit: litMat("hubRoom", 1.0, "#ffad55", "#ffe4a8", "room"),
  litC: litMat("hubCurtain", 0.95, "#ffa84e", "#ffdf9c", "curtain"),
  dark: flatMat("#1c1a2c"),
  door: lam("hubDoor", () => ({ map: doorTex("hub", "#7a4526") })),
  shutter: lam("hubShutter", () => ({ map: shutterTex("hubGreen", "#2f6a4e") })),
  geru: flatMat("#a84a30"),
});
type Mats = ReturnType<typeof M>;

type WingOut = { hooks: V3[]; plinth: [V3, V3][]; rail: [V3, V3]; eave: V3[]; doors: V3[]; ridge: [V3, V3]; back: [V3, V3] };
/** one wada wing in a local frame: wall plane z = 0 facing +z, from x0 to x1; veranda, columns, gallery, roof */
const wing = (b: Batch, f: Frame, mt: Mats, o: {
  x0: number; x1: number; cols: number[]; doors1: Hole[]; wins1: Hole[]; wins2: Hole[]; steps?: { x: number; w: number }[];
  ends?: boolean; mainDoor?: Hole; plaster?: THREE.Material; upper?: THREE.Material;
  /** flat roof terrace with a lamp-lined parapet behind a short tiled lean-to over the gallery */
  terrace?: boolean;
}): WingOut => {
  const { x0, x1 } = o, ge = VD + 0.35, cz = VD - 0.22, beamY = GY - 0.28;
  const pl = o.plaster ?? mt.plaster;
  // plinth (basalt), coping and red-oxide veranda floor
  f.box(mt.basalt, x0, 0, 0, x1, PH, VD, 4);
  f.ub(mt.stoneBase, x0, PH - 0.05, VD - 0.28, x1, PH + 0.015, VD + 0.06);
  f.box(mt.oxide, x0, PH, 0, x1, PH + 0.012, VD - 0.28, 4);
  // steps down to the court
  for (const s of o.steps ?? []) {
    f.box(mt.basalt, s.x - s.w / 2, 0, VD, s.x + s.w / 2, 0.4, VD + 0.34, 4);
    f.box(mt.basalt, s.x - s.w / 2, 0, VD + 0.34, s.x + s.w / 2, 0.2, VD + 0.68, 4);
    f.ub(mt.stoneBase, s.x - s.w / 2, 0.37, VD + 0.06, s.x + s.w / 2, 0.41, VD + 0.36);
    f.ub(mt.stoneBase, s.x - s.w / 2, 0.17, VD + 0.36, s.x + s.w / 2, 0.21, VD + 0.7);
  }
  // ground-floor wall with doors and windows (holes, reveals, lit or door panels, trims)
  const holes1 = [...o.doors1, ...o.wins1, ...(o.mainDoor ? [o.mainDoor] : [])];
  f.geo(wallGeo(x0, x1, PH - 0.06, GY, holes1, 4), pl);
  f.ub(mt.geru, x0, PH, 0, x1, PH + 0.32, 0.015); // painted geru dado (red ochre)
  for (const d of o.doors1) opening(f, d, { reveal: mt.teakDark, fill: mt.door, trim: mt.teak }, 0.22, 0.12, 0.06, true);
  for (const w of o.wins1) opening(f, w, { reveal: pl, fill: w.x % 2 ? mt.lit : mt.litC, trim: mt.teak, sill: mt.stoneBase }, 0.28, 0.1, 0.05);
  // upper wall with tall gallery windows (round tops), lit
  const pu = o.upper ?? mt.upper;
  f.geo(wallGeo(x0, x1, GY, EY + 0.3, o.wins2, 4), pu);
  o.wins2.forEach((w, i) => opening(f, w, { reveal: pu, fill: i % 3 === 1 ? mt.dark : i % 2 ? mt.litC : mt.lit, trim: mt.teak, sill: mt.teak }, 0.26, 0.1, 0.05));
  for (const w of o.wins2) for (const s of [-1, 1]) // open shutters beside each upper window
    f.box(mt.shutter, w.x + s * (w.w / 2 + 0.14) - 0.22, w.y + 0.05, 0.06, w.x + s * (w.w / 2 + 0.14) + 0.22, w.y + w.h - (w.arch ?? 0) - 0.05, 0.1, 0);
  // columns with stone bases, bracket capitals; the beam over them
  const col = columnGeo(beamY - PH - 0.24, 0.115), br = bracketGeo(0.55, 0.32, 0.14);
  for (const x of o.cols) {
    f.ub(mt.stoneBase, x - 0.2, PH, cz - 0.2, x + 0.2, PH + 0.24, cz + 0.2);
    f.geo(col, mt.teak, x, PH + 0.24, cz);
    f.ub(mt.teak, x - 0.2, beamY - 0.12, cz - 0.15, x + 0.2, beamY, cz + 0.15);
    f.geo(br, mt.teak, x + 0.12, beamY - 0.32, cz);
    f.geo(br, mt.teak, x - 0.12, beamY - 0.32, cz, Math.PI);
  }
  f.box(mt.teak, x0, beamY, cz - 0.15, x1, GY, cz + 0.15, 1, true);
  // gallery floor (underside = veranda ceiling), railing, posts, eave beam
  f.box(mt.teakDark, x0, GY, 0, x1, GY + 0.16, ge, 1, true);
  railing(f, mt.teak, x0 + 0.05, x1 - 0.05, ge - 0.1, GY + 0.16, 0.9, 0.17);
  const post = columnGeo(EY - GY - 0.36, 0.07);
  for (const x of o.cols) {
    f.geo(post, mt.teak, x, GY + 0.16, ge - 0.12);
    f.geo(bracketGeo(0.42, 0.26, 0.1), mt.teak, x + 0.08, EY - 0.46, ge - 0.12);
    f.geo(bracketGeo(0.42, 0.26, 0.1), mt.teak, x - 0.08, EY - 0.46, ge - 0.12, Math.PI);
  }
  f.box(mt.teak, x0, EY - 0.2, ge - 0.24, x1, EY, ge, 1, true);
  // roof: tiles from the eave (overhanging the gallery) back to the ridge; fascia board with a dentil row
  const TY = EY + 0.62; // terrace floor
  if (o.terrace) {
    roofPlane(f, mt.roof, x0 - 0.2, x1 + 0.2, ge + 0.7, EY - 0.05, 0.05, TY - 0.02);
    f.box(mt.terraceFloor, x0, EY + 0.3, -3.9, x1, TY, 0.05, 4);
    for (const [za, zb] of [[-0.12, 0.08], [-3.9, -3.7]] as const) f.box(mt.parapet, x0, TY, za, x1, TY + 0.8, zb, 4);
    for (const xs of [x0, x1 - 0.2]) f.box(mt.parapet, xs, TY, -3.9, xs + 0.2, TY + 0.8, 0.08, 4);
    f.ub(mt.stoneBase, x0 - 0.04, TY + 0.8, -0.16, x1 + 0.04, TY + 0.88, 0.12);
  } else {
    roofPlane(f, mt.roof, x0 - 0.2, x1 + 0.2, ge + 0.7, EY - 0.05, -1.3, EY + 1.75);
    roofPlane(f, mt.roof, x1 + 0.2, x0 - 0.2, -3.75, EY + 0.75, -1.3, EY + 1.75);
    f.geo(new THREE.CylinderGeometry(0.11, 0.11, x1 - x0 + 0.4, 8, 1, true).rotateZ(Math.PI / 2), mt.ridge, (x0 + x1) / 2, EY + 1.78, -1.3);
  }
  f.box(mt.fascia, x0 - 0.2, EY - 0.22, ge + 0.62, x1 + 0.2, EY + 0.02, ge + 0.72, 1, true);
  for (let x = x0 + 0.1; x < x1; x += 0.3) f.ub(mt.fascia, x - 0.05, EY - 0.34, ge + 0.64, x + 0.05, EY - 0.22, ge + 0.71);
  // veranda end walls
  if (o.ends) for (const x of [x0, x1]) f.box(pl, x - 0.15, PH, 0, x + 0.15, GY, VD - 0.3, 4);
  const hooks: V3[] = [];
  for (let i = 0; i + 1 < o.cols.length; i++) hooks.push(f.w((o.cols[i] + o.cols[i + 1]) / 2, EY - 0.2, ge - 0.12));
  return {
    hooks,
    plinth: [[f.w(x0 + 0.3, PH + 0.016, VD - 0.12), f.w(x1 - 0.3, PH + 0.016, VD - 0.12)]],
    rail: [f.w(x0 + 0.2, GY + 1.07, ge - 0.1), f.w(x1 - 0.2, GY + 1.07, ge - 0.1)],
    eave: o.cols.map((x) => f.w(x, EY - 0.22, ge + 0.73)),
    doors: o.doors1.map((d) => f.w(d.x, 0, 0)),
    ridge: o.terrace ? [f.w(x0 + 0.15, TY + 0.91, -0.02), f.w(x1 - 0.15, TY + 0.91, -0.02)] : [f.w(x0 - 0.1, EY + 1.92, -1.3), f.w(x1 + 0.1, EY + 1.92, -1.3)],
    back: o.terrace ? [f.w(x0 + 0.15, TY + 0.83, -3.8), f.w(x1 - 0.15, TY + 0.83, -3.8)] : [f.w(x0 - 0.1, EY + 0.72, -3.8), f.w(x1 + 0.1, EY + 0.72, -3.8)],
  };
};

// ---------------- build ----------------
const build = (ctx: SetCtx): SetInstance => {
  const root = new THREE.Group(), b = new Batch(), mt = M();
  const blocks = blockerTest(ctx.rays);
  // floor of the court (and under the wings)
  const fl = new THREE.PlaneGeometry(40, 40).rotateX(-Math.PI / 2);
  const fuv = fl.attributes.uv as THREE.BufferAttribute;
  for (let i = 0; i < fuv.count; i++) fuv.setXY(i, fuv.getX(i) * 10, fuv.getY(i) * 10);
  b.add(fl, mt.floor, new THREE.Matrix4().makeTranslation(0, 0, 3));
  const street = lam("hubStreet", () => ({ map: slabTex("hubStreet", ["#8f8578", "#877d71", "#968c7f"], "#5e564c", 1.0) }));
  const sg = new THREE.PlaneGeometry(400, 400).rotateX(-Math.PI / 2);
  const suv = sg.attributes.uv as THREE.BufferAttribute;
  for (let i = 0; i < suv.count; i++) suv.setXY(i, suv.getX(i) * 100, suv.getY(i) * 100);
  b.add(sg, street, new THREE.Matrix4().makeTranslation(0, -0.02, -40));

  // ---- the four wings ----
  const cols16 = [-6.6, -4.0, -1.35, 1.35, 4.0, 6.6];
  const back = wing(b, new Frame(b, 0, 0, BZ, 0), mt, {
    x0: -8, x1: 8, cols: cols16, ends: true, terrace: true,
    mainDoor: { x: 0, y: PH, w: 1.55, h: 2.55 },
    doors1: [{ x: -5.3, y: PH, w: 1.1, h: 2.25 }, { x: 5.3, y: PH, w: 1.1, h: 2.25 }],
    wins1: [{ x: -2.75, y: PH + 0.95, w: 1.05, h: 1.35 }, { x: 2.75, y: PH + 0.95, w: 1.05, h: 1.35 }, { x: -7.2, y: PH + 0.95, w: 0.8, h: 1.3 }, { x: 7.2, y: PH + 0.95, w: 0.8, h: 1.3 }],
    wins2: [-5.3, -2.7, 0, 2.7, 5.3].map((x) => ({ x, y: GY + 0.35, w: 1.0, h: 2.0, arch: 0.42 })),
    steps: [{ x: 0, w: 2.6 }],
  });
  // the main door: a big opening with a heavy carved frame, open leaves, lit hall behind (Lakshmi's night: doors open)
  const fb = new Frame(b, 0, 0, BZ, 0);
  const md: Hole = { x: 0, y: PH, w: 1.55, h: 2.55 };
  opening(fb, md, { reveal: mt.teakDark, fill: litMat("hubHall", 1.05, "#ff9c45", "#ffe2a0", "room"), trim: mt.teak }, 1.5, 0.24, 0.12, true);
  for (const s of [-1, 1]) fb.box(mt.door, s * 0.735 - 0.035, PH, -0.86, s * 0.735 + 0.035, PH + 2.5, -0.1, 0); // leaves folded back against the jambs
  fb.ub(flatMat("#3a1c12", "#ffb060", 0.35), -0.74, PH, -1.5, 0.74, PH + 0.012, -0.02);        // lamp-lit threshold floor
  fb.ub(mt.teak, -1.25, PH + 2.79, 0, 1.25, PH + 3.0, 0.2);                 // carved lintel
  fb.ub(flatMat("#ff8a1a", "#ff6a00", 0.25), -0.18, PH + 2.82, 0.2, 0.18, PH + 2.97, 0.23); // ganesh-patti (saffron panel)
  const ty = PH + 2.72;
  toran(b, fb.w(-0.98, ty, 0.2), fb.w(0.98, ty, 0.2), { sag: 0.1, drops: 7 });
  garlandDrop(b, fb.w(-0.95, ty, 0.22), 1.6); garlandDrop(b, fb.w(0.95, ty, 0.22), 1.6);
  for (const d of back.doors) toran(b, [d[0] - 0.66, PH + 2.42, d[2] + 0.18], [d[0] + 0.66, PH + 2.42, d[2] + 0.18], { sag: 0.08, drops: 4 });
  // purna kalash on both sides of the main door, marigold strands hanging from the gallery beside every column
  for (const s of [-1, 1]) kalash(b, s * 1.12, PH + 0.012, BZ + 0.42, 1.25);
  for (const x of cols16) for (const dx of [Math.sign(x) * 0.3]) { // outer side of each column only (clear of the door marks)
    const L = 1.15 + 0.25 * Math.abs(Math.sin(x * 3 + dx * 7));
    garlandDrop(b, [x + dx, GY + 0.02, BZ + VD - 0.04], L, "marigoldBright", undefined, 0.04);
  }
  const sideCols = [-3.9, -1.3, 1.3, 3.9, 6.5, 9.1];
  const left = wing(b, new Frame(b, -8, 0, 3.05, Math.PI / 2), mt, {
    x0: -7.45, x1: 7.45, cols: sideCols.map((c) => c - 2.6), plaster: mt.plaster2,
    doors1: [{ x: -2.6, y: PH, w: 1.1, h: 2.25 }, { x: 3.9, y: PH, w: 1.1, h: 2.25 }],
    wins1: [{ x: 0.65, y: PH + 0.95, w: 1.0, h: 1.35 }, { x: -5.6, y: PH + 0.95, w: 1.0, h: 1.35 }, { x: 6.4, y: PH + 0.95, w: 0.9, h: 1.3 }],
    wins2: [-5.2, -2.6, 0, 2.6, 5.2].map((x) => ({ x, y: GY + 0.35, w: 0.95, h: 1.95, arch: 0.4 })),
    steps: [{ x: -2.6, w: 1.6 }, { x: 3.9, w: 1.6 }],
  });
  const right = wing(b, new Frame(b, 8, 0, 3.05, -Math.PI / 2), mt, {
    x0: -7.45, x1: 7.45, cols: sideCols.map((c) => c - 2.6), plaster: mt.plaster2,
    doors1: [{ x: 2.6, y: PH, w: 1.1, h: 2.25 }, { x: -3.9, y: PH, w: 1.1, h: 2.25 }],
    wins1: [{ x: -0.65, y: PH + 0.95, w: 1.0, h: 1.35 }, { x: 5.6, y: PH + 0.95, w: 1.0, h: 1.35 }, { x: -6.4, y: PH + 0.95, w: 0.9, h: 1.3 }],
    wins2: [-5.2, -2.6, 0, 2.6, 5.2].map((x) => ({ x, y: GY + 0.35, w: 0.95, h: 1.95, arch: 0.4 })),
    steps: [{ x: 2.6, w: 1.6 }, { x: -3.9, w: 1.6 }],
  });
  const front = wing(b, new Frame(b, 0, 0, 12.7, Math.PI), mt, {
    x0: -8, x1: 8, cols: cols16, ends: true,
    doors1: [{ x: 0, y: PH, w: 1.5, h: 2.5 }],
    wins1: [{ x: -2.75, y: PH + 0.95, w: 1.05, h: 1.35 }, { x: 2.75, y: PH + 0.95, w: 1.05, h: 1.35 }, { x: -5.3, y: PH + 0.95, w: 1.0, h: 1.35 }, { x: 5.3, y: PH + 0.95, w: 1.0, h: 1.35 }],
    wins2: [-5.3, -2.7, 0, 2.7, 5.3].map((x) => ({ x, y: GY + 0.35, w: 1.0, h: 2.0, arch: 0.42 })),
    steps: [{ x: 0, w: 2.2 }],
  });
  // outer walls of the wada (seen from the crane): lime-washed boxes behind each wing
  const outer = plasterMat("wadaOuter", "#e9d8b8", 0.8);
  // (front faces 1.7 m behind the courtyard walls: door / window recesses must stay visible)
  b.add(new THREE.BoxGeometry(17.4, EY + 0.3, 1.8).translate(0, (EY + 0.3) / 2, 0), outer, new THREE.Matrix4().makeTranslation(0, 0, BZ - 2.6));
  b.add(new THREE.BoxGeometry(17.4, EY + 0.6, 1.8).translate(0, (EY + 0.6) / 2, 0), outer, new THREE.Matrix4().makeTranslation(0, 0, 12.7 + 2.6));
  for (const sx of [-1, 1]) b.add(new THREE.BoxGeometry(1.8, EY + 0.6, 19.3).translate(0, (EY + 0.6) / 2, 0), outer, new THREE.Matrix4().makeTranslation(sx * (8 + 2.6), 0, 3.05));

  // ---- marigold swags along the veranda beams, torans on every door ----
  const beamSwag = (fr: Frame, cols: number[]) => {
    for (let i = 0; i + 1 < cols.length; i++) {
      const a = fr.w(cols[i] + 0.22, GY - 0.32, VD - 0.22 + 0.17), c = fr.w(cols[i + 1] - 0.22, GY - 0.32, VD - 0.22 + 0.17);
      toran(b, a, c, { sag: 0.32, leaves: false, drops: 3 });
    }
  };
  beamSwag(new Frame(b, 0, 0, BZ, 0), cols16);
  beamSwag(new Frame(b, -8, 0, 3.05, Math.PI / 2), sideCols.map((c) => c - 2.6));
  beamSwag(new Frame(b, 8, 0, 3.05, -Math.PI / 2), sideCols.map((c) => c - 2.6));
  for (const d of [...left.doors, ...right.doors]) {
    const out = d[0] < 0 ? 1 : -1;
    toran(b, [d[0] + out * 0.18, PH + 2.42, d[2] - 0.66], [d[0] + out * 0.18, PH + 2.42, d[2] + 0.66], { sag: 0.08, drops: 4 });
  }

  // ---- the back terrace: potted plants along the far parapet, kandils on bamboo poles at the front ----
  const TYW = EY + 0.62, potM = flatMat("#b8603a"), bamboo = flatMat("#b8a060");
  for (let i = 0; i < 7; i++) {
    const x = -6.6 + i * 2.2, z = BZ - 3.45;
    b.add(new THREE.CylinderGeometry(0.22, 0.16, 0.4, 12).translate(0, 0.2, 0), potM, new THREE.Matrix4().makeTranslation(x, TYW, z));
    bush(b, x, z, 0.42, i + 40, i % 2 ? "#e8408a" : "#ffb21e", "#3f7a34", TYW + 0.3);
  }
  const terraceKandils: V3[] = [];
  for (const x of [-5.3, 0, 5.3]) {
    b.add(new THREE.CylinderGeometry(0.03, 0.04, 2.3, 6).translate(0, 1.15, 0), bamboo, new THREE.Matrix4().makeTranslation(x, TYW, BZ - 0.45));
    terraceKandils.push([x, TYW + 1.75, BZ - 0.3]);
  }
  // ---- court furniture: tulsi vrindavan, urli, hero diya ----
  const tul = tulsi(b, MARKS.tulsi[0], MARKS.tulsi[2], 0.5, 1.05);
  const samaiWicks = [...samai(b, -1.25, 4.4), ...samai(b, 1.25, 4.4)];
  const uwy = urli(b, MARKS.urli[0], MARKS.urli[2], 1.0);
  b.build(root);

  // ---- rangoli + footprints + doorstep rangolis (decals, NOINK) ----
  root.add(rangoliMesh("hubLotus", "lotus", RC[0], RC[1], RR * 2, 0.36));
  root.add(rangoliMesh("hubDoor" + DOOR_RANGOLI, DOOR_RANGOLI, 0, -3.05, 1.25, 0.32)); // at the foot of the main steps
  const ft = footprintsTex(); ft.anisotropy = 8;
  const feet = new THREE.Mesh(new THREE.PlaneGeometry(0.56, 2.6).rotateX(-Math.PI / 2), lam("lakshmiFeet", () => ({ map: ft, transparent: true, alphaTest: 0.05, depthWrite: false,
    emissive: new THREE.Color(0.14, 0.14, 0.14), emissiveMap: ft, polygonOffset: true, polygonOffsetFactor: -3, polygonOffsetUnits: -3 })));
  feet.position.set(0, 0.006, 3.85); feet.layers.set(NOINK); feet.renderOrder = 1.5;
  root.add(feet);

  // ---- hero diya (the film's first image): a teardrop flame swapped into its flame material ----
  const hero = new HeroDiya(HERO, 1.3, -0.53);
  const fm = hero.fx[0].material as THREE.ShaderMaterial;
  fm.vertexShader = TEAR_VS; fm.fragmentShader = TEAR_FS; fm.needsUpdate = true;
  root.add(hero.group, ...hero.fx);

  // ---- diyas ----
  const ground: DiyaSpec[] = [], ledge: DiyaSpec[] = [];
  for (let i = 0; i < 30; i++) { const a = (i / 30) * Math.PI * 2; if (Math.abs(Math.sin(a) - 1) < 0.04) continue; ground.push({ p: [RC[0] + Math.cos(a) * (RR + 0.16), 0, RC[1] + Math.sin(a) * (RR + 0.16)], s: 1.05 }); }
  for (let z = 2.75; z < 5.9; z += 0.5) for (const x of [-0.52, 0.52]) ground.push({ p: [x + 0.03 * Math.sin(z * 7), 0, z], s: 1.0 });
  // lamps on the main steps, clear of where the narrators stand (bottom step x +-0.7 and +-1.16, top step x 0)
  for (const [x, y, z] of [[-1.15, 0.4, -4.33], [-0.42, 0.4, -4.3], [0.42, 0.4, -4.3], [1.15, 0.4, -4.33], [-0.3, 0.2, -3.95], [0.3, 0.2, -3.95],
    [-1.18, 0, -3.6], [1.18, 0, -3.6]] as const) ground.push({ p: [x, y, z], s: 1.0 });
  for (const w of [back, left, right, front]) for (const [a, c] of w.plinth) {
    const L = Math.hypot(c[0] - a[0], c[2] - a[2]), n = Math.floor(L / 0.42);
    for (let i = 0; i <= n; i++) {
      const t = i / n, x = a[0] + (c[0] - a[0]) * t, z = a[2] + (c[2] - a[2]) * t;
      if (Math.abs(x) < 1.45 && Math.abs(z - (BZ + VD - 0.12)) < 0.2) continue; // the main steps
      ledge.push({ p: [x, a[1], z], s: 0.95 });
    }
  }
  for (const w of [back, left, right]) {
    const [a, c] = w.rail, L = Math.hypot(c[0] - a[0], c[2] - a[2]), n = Math.floor(L / 0.55);
    for (let i = 0; i <= n; i++) { const t = i / n; ledge.push({ p: [a[0] + (c[0] - a[0]) * t, a[1], a[2] + (c[2] - a[2]) * t], s: 0.9 }); }
  }
  // around the tulsi base and in its niche; floating in the urli
  for (let i = 0; i < 6; i++) { const a = (i / 6) * Math.PI * 2 + 0.3; ground.push({ p: [MARKS.tulsi[0] + Math.cos(a) * 0.72, 0, MARKS.tulsi[2] + Math.sin(a) * 0.72], s: 1 }); }
  ledge.push({ p: [tul.niche.x, tul.niche.y, tul.niche.z], s: 0.9 });
  for (const p of samaiWicks) ledge.push({ p, s: 0.55 });
  const floatD: DiyaSpec[] = [];
  for (let i = 0; i < 5; i++) { const a = (i / 5) * Math.PI * 2; floatD.push({ p: [MARKS.urli[0] + Math.cos(a) * 0.24, uwy, MARKS.urli[2] + Math.sin(a) * 0.24], s: 0.85 }); }
  floatD.push({ p: [MARKS.urli[0], uwy, MARKS.urli[2]], s: 1.0 });
  // the hook: only the hero diya burns at first; on "Diwali" the oil lamps light in a wave running out from it
  const TW = hubLampWave(), ign = (p: V3) => TW + Math.hypot(p[0] - HERO[0], p[2] - HERO[2]) / LAMP_WAVE_SPEED;
  for (const d of [...ground, ...ledge, ...floatD]) d.on = ign(d.p);
  const dG = new Diyas(ground, { poolR: 0.5, pool: [0.36, 0.17, 0.05] }), dL = new Diyas(ledge, { poolR: 0 }), dF = new Diyas(floatD, { poolR: 0 });
  root.add(dG.group, dL.group, dF.group);

  // ---- akash kandils ----
  const KC = ["#ff7a12", "#ff3f8e", "#2fcf6a", "#9a4dff", "#ffc21e", "#ff4a3a"];
  const ks: KandilSpec[] = [];
  back.hooks.forEach((h, i) => {
    const big = i === 2;
    ks.push({ p: [h[0], h[1] - (big ? 1.25 : 0.85), h[2]], col: big ? KC[0] : KC[[1, 2, 0, 3, 4][i]], size: big ? 0.42 : 0.32, hang: big ? 0.85 : 0.5, kind: i % 2 && !big ? "star6" : "star", light: big ? 3.2 : 2.8 });
  });
  for (const [w, off] of [[left, 1], [right, 3]] as const) w.hooks.forEach((h, i) => { if (i % 2 === 0) ks.push({ p: [h[0], h[1] - 0.85, h[2]], col: KC[(i + off) % KC.length], size: 0.3, hang: 0.5, yaw: Math.PI / 2, kind: i % 4 ? "star" : "ball", light: 0 }); });
  front.hooks.forEach((h, i) => { if (i % 2 === 0) ks.push({ p: [h[0], h[1] - 0.85, h[2]], col: KC[(i + 2) % KC.length], size: 0.3, hang: 0.5, light: 0 }); });
  terraceKandils.forEach((p, i) => ks.push({ p, col: KC[(i * 2 + 1) % KC.length], size: 0.3, hang: 0.2, light: 0, kind: i === 1 ? "star6" : "star" }));
  const kand = new Kandils(ks);
  root.add(kand.group);

  // ---- fairy lights: eave festoons, gallery rails, swags across the court ----
  const strands: StrandSpec[] = [];
  for (const w of [back, left, right, front]) {
    strands.push({ pts: festoon(w.eave, 0.22, 10), step: 0.16, cols: WARM, gain: 3.2, size: 0.018 });
    // lights along the ridges and the outer eaves (the crane sees a lit wada from above)
    strands.push({ pts: [V(...w.ridge[0]), V(...w.ridge[1])], step: 0.3, cols: WARM, gain: 3.6, size: 0.03, wire: false });
    strands.push({ pts: [V(...w.back[0]), V(...w.back[1])], step: 0.3, cols: ["#ffb347", "#ffd27a"], gain: 3.6, size: 0.03, wire: false });
  }
  for (const w of [back, left, right]) strands.push({ pts: [V(...w.rail[0]).add(V(0, -0.05, 0.1)), V(...w.rail[1]).add(V(0, -0.05, 0.1))], step: 0.2, cols: MULTI, gain: 2.6, size: 0.016, mode: 2 });
  for (const [za, zb, s] of [[-2.6, 0.2, 1.4], [1.2, 4.6, 1.5], [5.5, 8.6, 1.4]] as const) {
    strands.push({ pts: sag([-5.55, EY - 0.3, za], [5.55, EY - 0.3, zb], s, 30), step: 0.22, cols: za > 0 ? MULTI : WARM, gain: 3.0, size: 0.02, mode: za > 0 ? 0 : 0 });
  }

  // ---- the town and the temple ----
  const tp = temple(b, -16, -66, 0.9, 0.35);
  const tw = town(b, { keep: [[-16, -14.5, 16, 20], [-28, -80, -4, -54]], area: [-120, -150, 120, 70], seed: 9, block: 24, street: 6, blocks: (x0, x1, y0, y1, z0, z1) => blocks(x0, x1, y0, y1, z0, z1), lamps: 0.9 });
  b.build(root);
  const bulbs = new Bulbs(strands, 1), tbulbs = new Bulbs([...tp.strands, ...tw.strands], 0);
  root.add(bulbs.group, tbulbs.group);
  const townK = new Kandils(tw.stars.map((s) => ({ p: s.p, col: s.col, size: 0.28, hang: 0.4, light: 0, gain: 2.4 })));
  root.add(townK.group);

  // ---- glows (11 in all, so nothing pops in or out as the lens moves; the cast may add its own lamps) ----
  const kg = kand.glows(1.5);
  const fixed: GlowPoint[] = [
    { p: [RC[0] - 1.25, 0.35, RC[1] - 0.6], col: [1.5, 0.8, 0.26], r: 3.0 },
    { p: [RC[0] + 1.25, 0.35, RC[1] - 0.6], col: [1.5, 0.8, 0.26], r: 3.0 },
    { p: [0, 1.0, -4.0], col: [1.9, 1.0, 0.34], r: 3.6 },
    { p: [-4.4, 1.0, -4.6], col: [1.35, 0.7, 0.24], r: 3.2 },
    { p: [4.4, 1.0, -4.6], col: [1.35, 0.7, 0.24], r: 3.2 },
    { p: [MARKS.urli[0], 0.45, MARKS.urli[2]], col: [1.3, 0.68, 0.22], r: 1.8 },
    { p: [MARKS.tulsi[0], 0.6, MARKS.tulsi[2] + 0.5], col: [1.3, 0.68, 0.22], r: 1.9 },
  ];
  const kandGlow = [kg[2], kg[1], kg[3]].filter(Boolean);

  return {
    root,
    update: (fr: SetFrame) => {
      const t = fr.t;
      dG.update(t); dL.update(t); dF.update(t); bulbs.update(t); tbulbs.update(t); kand.update(t); townK.update(t); hero.update(t);
      standIns(fr, MARKS);
    },
    glows: (fr: SetFrame) => [hero.glow(fr.t), ...fixed.map((g) => {
      const k = Math.min(1, Math.max(0, (fr.t - ign(g.p)) / 0.35));
      return { ...g, col: [g.col[0] * k, g.col[1] * k, g.col[2] * k] as V3 };
    }), ...kandGlow],
  };
};

/** story time (s) at which the courtyard's oil lamps start to light: a wave running out from the hero diya at
 *  LAMP_WAVE_SPEED, timed so it reaches the lamps on the main steps (6.4 m away, where the narrators stand) just
 *  before the voice says "Diwali" in the hook. Re-read from words.json, so a new voice take moves it. */
export const LAMP_WAVE_SPEED = 13;
export const hubLampWave = () => { try { return wt("Diwali") - 6.4 / LAMP_WAVE_SPEED - 0.05; } catch { return 1.1; } };

export const SET: SetModule = { name: "hub", build, VIEWS, MARKS, KENNEY: [] };
