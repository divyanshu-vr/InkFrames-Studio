// Animals of this film (owned by CAST): the horse trader's stocky steppe horse (a light grey with dark points, a red
// felt saddle cloth with a patterned border, an expressive cartoon eye that SIDE-EYES the sack of copper).
//
// TWO PATHS, one API (horseCue):
//  - 3D (preferred, like the reference's horses): public/birbal/models/horse.glb (Quaternius CC0, rigged, clips Walk /
//    Idle / Idle_2 / Idle_Headlow / Eating / Gallop) repainted in our palette (twoTone world materials, so it gets the
//    world ink and light), its own eyes hidden under a 2D CARTOON EYE card that follows the Head bone (the gag needs
//    expressions a 3D model cannot do), a felt saddle cloth + saddle + an optional sack on the spine bone, and a 2D
//    rider card (a Char) seated on the saddle. Clips run DETERMINISTICALLY: AnimationMixer.setTime(t), never a clock.
//  - 2D card (fallback when the GLB is missing or no HorseRig is wired): registerAnimal("horse") below, side view with
//    a walk cycle (phase) and a front 3/4 view.
//
// WIRING (main, world.ts; see the final report): loadKit() must also await loadHorse() so frame 0 already has the GLB;
// World gets `readonly horses = new HorseRig()`, `R.add(this.horses.group)` and, after stage(), `this.horses.update(fr)`.
// Scenes then call horseCue(out, cam, {...}) every frame instead of drawing ANIMALS.horse themselves.
import * as THREE from "three";
import { GLTFLoader } from "three/examples/jsm/loaders/GLTFLoader.js";
import type { GLTF } from "three/examples/jsm/loaders/GLTFLoader.js";
import * as SkeletonUtils from "three/examples/jsm/utils/SkeletonUtils.js";
import { mergeVertices } from "three/examples/jsm/utils/BufferGeometryUtils.js";
import { continueRender, delayRender, getStaticFiles, staticFile } from "remotion";
import { Pen, P2, INK, WHITE, GOLD, rad, mix, mul, clamp, lerp2, curve, spline, ellPts, rrect, thickAngle, DEF_LIGHT, bodyFront, bodySide, BUILD, headBlob } from "./toon";
import type { FrontOpts, SideOpts, Outfit } from "./toon";
import { twoTone } from "./shade";
import { NOINK } from "./ink";
import { SU, q, tier, light2D, viewOf, blob, headVOf } from "./cast";
import type { Stage, CamInfo, Place } from "./cast";
import type { SetFrame, V3 } from "./sets/types";
import { drawCanopy } from "./props";

export type AnimalOpts = {
  /** walk-cycle phase 0..1 (side view); one cycle = one full stride (all four legs) */
  phase?: number;
  view?: "side" | "front";
  /** eye glance -1..1 (in the card: + = toward screen right) and eyelid 0 open .. 1 shut */
  look?: number; blink?: number;
  /** eye expression: "calm" | "sideEye" | "shock" | "smug" | "sleepy" */
  expr?: string;
  /** canvas angle the key light comes from */
  light?: number;
  /** a sack of copper tied behind the saddle */
  sack?: boolean;
  /** rockets: horse coat (grey = the Tughlaq steppe horse, bay / white / dark: the Mysore cavalry) and saddle-cloth
   *  colour (red / blue / green) */
  coat?: HorseCoat; cloth?: string;
  /** rockets (elephant, bullock): trunk / head sway -1..1, ear flap 0..1, tail swish phase, a load (yoke, blanket),
   *  the howdah's parasol and canopy, which layer of the elephant card to draw (body = everything behind the riders,
   *  front = only the howdah's near wall) */
  trunk?: number; ear?: number; tail?: number; yoke?: boolean; blanket?: string; parasol?: boolean; canopy?: boolean; layer?: "body" | "front";  /** "Birbal's Khichdi", the cat: its coat; head tipped back 0..1 (up), turned to the lens 0..1 (turn); ears laid flat
   *  0..1 (flat). For the cat `ear` is the near ear's twitch 0..1 and `tail` the tail tip's flick -1..1 (not a phase);
   *  expr "calm" | "offended" | "shock" | "sleepy" */
  cat?: CatCoat; up?: number; turn?: number; flat?: number;
};
export type HorseCoat = "grey" | "bay" | "white" | "dark";
/** card = [w, h, ax, ay] in design units (anchor = the point placed on the ground) */
export type AnimalCard = { card: [number, number, number, number]; draw: (p: Pen, o: AnimalOpts) => void };
export const ANIMALS: Record<string, AnimalCard> = {};
export const registerAnimal = (name: string, a: AnimalCard) => { ANIMALS[name] = a; };

// =====================================================================================================================
// THE CARTOON EYE (2D card and the 3D overlay)
// =====================================================================================================================
export const HORSE = {
  coat: "#e4dfd7", coatLight: "#f3efe9", coatShade: "#bdb5c0", points: "#5c5459", mane: "#3e363b", muzzle: "#ab9b99", hoof: "#2e282b",
  cloth: "#b3262c", clothBorder: "#f1e3bf", leather: "#6b4a33", brass: "#d0a34a", tassel: "#c8283a",
};
/** the horse's cartoon eye: white, an ink pupil, a heavy upper lid in the coat colour, a brow ridge. look -1..1 moves
 *  the pupil (screen x of the card), blink 0..1 closes it. Expressions: calm (relaxed), sideEye (half-lidded, squint,
 *  pupil hard to the side, flat skeptical brow), shock (wide, tiny pupil, high brow), smug (lids low, brow up), sleepy.
 *  No catchlight (the reference's faces have none). f = which way the face points on the card (+1 right). */
export const horseEye = (p: Pen, cx: number, cy: number, r: number, o: AnimalOpts & { f?: number; lid?: string }) => {
  const e = o.expr ?? "calm", f = o.f ?? 1, coat = o.lid ?? HORSE.coat, blink = clamp(o.blink ?? 0, 0, 1);
  const side = e === "sideEye", look = side ? clamp((o.look ?? -f) * 2.2, -1, 1) : clamp(o.look ?? 0, -1, 1), ry = 0.84 * r;
  const lid0 = side ? 0.4 : e === "sleepy" ? 0.66 : e === "smug" ? 0.5 : e === "shock" ? -0.25 : 0.24;
  const lid = lid0 + (1 - lid0) * blink, low = side ? 0.16 : e === "smug" ? 0.22 : 0.02;
  const ball = ellPts(cx, cy, r, ry);
  p.poly(ball, WHITE, 0);
  p.clip(ball, () => {
    p.ell(cx, cy - 0.55 * ry, 1.1 * r, 0.5 * ry, "#dcd6e6", 0);
    // the side-eye: the pupil slides all the way into the corner of a flat-lidded slit (the movement IS the joke)
    const pr = (e === "shock" ? 0.22 : side ? 0.33 : 0.36) * r, px = cx + look * (r - pr * (side ? 1.0 : 1.25)), py = cy + (side ? 0.2 : 0.06) * r;
    p.ell(px, py, pr, pr * 1.08, INK, 0);
    // the lids, in the coat colour
    const ly = cy - ry + 2 * ry * clamp(lid, -0.3, 1), tilt = e === "sideEye" ? -0.12 * f * r : e === "smug" ? 0.08 * f * r : 0;
    p.poly([[cx - 1.3 * r, cy - 1.4 * ry], [cx + 1.3 * r, cy - 1.4 * ry], [cx + 1.3 * r, ly + tilt], [cx - 1.3 * r, ly - tilt]], coat, 0);
    if (low > 0) p.poly([[cx - 1.3 * r, cy + 1.4 * ry], [cx + 1.3 * r, cy + 1.4 * ry], [cx + 1.3 * r, cy + ry - 2 * ry * low], [cx - 1.3 * r, cy + ry - 2 * ry * low]], coat, 0);
    if (lid > 0) p.stroke([[cx - 1.3 * r, ly - tilt], [cx + 1.3 * r, ly + tilt]], 0.16 * r, INK);
    if (low > 0) p.stroke([[cx - 1.3 * r, cy + ry - 2 * ry * low], [cx + 1.3 * r, cy + ry - 2 * ry * low]], 0.12 * r, INK);
  });
  p.inkRing(ball, 0.15 * r, thickAngle(o.light ?? DEF_LIGHT), 0.35);
  // lashes at the back corner and the brow ridge over the eye
  for (const k of [0, 1]) p.stroke([[cx - f * (0.82 - 0.1 * k) * r, cy - (0.5 - 0.22 * k) * ry], [cx - f * (1.2 - 0.06 * k) * r, cy - (0.78 - 0.3 * k) * ry]], 0.09 * r, INK);
  const by = cy - ry - 0.3 * r;
  if (e === "shock") p.arc(cx, by - 0.12 * r, 0.9 * r, 0.42 * r, 200, 340, 0.17 * r, INK);
  else if (e === "sideEye") p.stroke([[cx - f * 0.95 * r, by + 0.02 * r], [cx + f * 0.95 * r, by + 0.24 * r]], 0.19 * r, INK);
  else if (e === "smug") p.arc(cx, by + 0.08 * r, 0.85 * r, 0.3 * r, 210, 330, 0.17 * r, INK);
  else p.arc(cx, by + 0.12 * r, 0.85 * r, 0.24 * r, 210, 330, 0.15 * r, INK);
};

// =====================================================================================================================
// THE 2D CARD HORSE (fallback)
// =====================================================================================================================
/** coat palettes of the Mysore cavalry (VISUAL_REFS §4: bay #7A4A2E, white #E6E1D6, dark #3E2A22; red or blue cloths) */
export const HORSE_COATS: Record<HorseCoat, Partial<typeof HORSE>> = {
  grey: {},
  bay: { coat: "#9a6240", coatLight: "#b47a52", coatShade: "#6e4430", points: "#2e2220", mane: "#231a1a", muzzle: "#5a3a2e", hoof: "#2a2224" },
  white: { coat: "#ece8e0", coatLight: "#f8f6f1", coatShade: "#c6c0c8", points: "#d8d2d0", mane: "#e2dcd6", muzzle: "#c9b8b6", hoof: "#5a5052" },
  dark: { coat: "#5a4034", coatLight: "#6e5244", coatShade: "#3e2c26", points: "#241a18", mane: "#1c1414", muzzle: "#3e2e28", hoof: "#1c1618" },
};
/** the palette the 2D card draws with this call (swapped by the registered draw function) */
let HP: typeof HORSE = HORSE;
const horsePal = (coat?: HorseCoat, cloth?: string): typeof HORSE => ({ ...HORSE, ...(coat ? HORSE_COATS[coat] : {}), ...(cloth ? { cloth } : {}) });
const G = 975;
type Ink = { light: number; th: number };
const fillInk = (p: Pen, pts: P2[], col: string, sh: string, k: Ink, w = 11, flat = 0.25) => { p.gradFill(pts, col, sh, k.light, flat); p.inkRing(pts, w, k.th, 0.42); };
/** one leg: root -> knee -> fetlock -> hoof. a1 / a2 = segment angles from vertical (rad, + = forward/right) */
const legDraw = (p: Pen, root: P2, a1: number, a2: number, l1: number, l2: number, w: number, near: boolean, k: Ink, sock: boolean) => {
  const knee: P2 = [root[0] + Math.sin(a1) * l1, root[1] + Math.cos(a1) * l1];
  const fet: P2 = [knee[0] + Math.sin(a2) * l2, knee[1] + Math.cos(a2) * l2];
  const n1: P2 = [Math.cos(a1), -Math.sin(a1)], n2: P2 = [Math.cos(a2), -Math.sin(a2)];
  const col = near ? HP.coat : mul(HP.coat, [0.8, 0.78, 0.86]), dark = near ? HP.points : mul(HP.points, [0.78, 0.76, 0.82]);
  const shape: P2[] = [[root[0] - n1[0] * w * 0.5, root[1] - n1[1] * w * 0.5], [knee[0] - n1[0] * w * 0.3, knee[1] - n1[1] * w * 0.3], [fet[0] - n2[0] * w * 0.24, fet[1] - n2[1] * w * 0.24],
    [fet[0] + n2[0] * w * 0.24, fet[1] + n2[1] * w * 0.24], [knee[0] + n1[0] * w * 0.32, knee[1] + n1[1] * w * 0.32], [root[0] + n1[0] * w * 0.5, root[1] + n1[1] * w * 0.5]];
  const sp = spline(shape, 3, true);
  p.gradFill(sp, col, mul(col, [0.78, 0.76, 0.86]), k.light, 0.25);
  if (sock) p.clip(sp, () => { p.poly([[knee[0] - 80, knee[1] + 10], [knee[0] + 80, knee[1] + 10], [fet[0] + 80, fet[1] + 40], [fet[0] - 80, fet[1] + 40]], dark, 0); });
  p.inkRing(sp, 9, k.th, 0.4);
  const hw = w * 0.36, hoof: P2[] = [[fet[0] - hw * 0.8, fet[1] - 4], [fet[0] + hw * 0.9, fet[1] - 4], [fet[0] + hw * 1.2, fet[1] + 30], [fet[0] - hw * 1.0, fet[1] + 30]];
  fillInk(p, hoof, HP.hoof, "#151214", k, 7);
  return fet;
};
/** walk timing of one leg (4-beat walk): stance 62 % (hoof slides back), swing 38 % (hoof lifts and comes forward) */
const legPhase = (ph: number, off: number) => {
  const c = (((ph + off) % 1) + 1) % 1, duty = 0.62;
  if (c < duty) return { sw: 0.5 - c / duty, lift: 0 };
  const s = (c - duty) / (1 - duty);
  return { sw: -0.5 + s, lift: Math.sin(Math.PI * s) };
};
/** design points of the side card (for riders and loads) */
export const HORSE_SIDE = { seat: [640, 452] as P2, sack: [540, 520] as P2, card: [1300, 1000, 640, 975] as [number, number, number, number] };

const horseSide = (p: Pen, o: AnimalOpts) => {
  const light = o.light ?? DEF_LIGHT, k: Ink = { light, th: thickAngle(light) }, ph = o.phase ?? 0, two = Math.PI * 2;
  const bob = -7 * Math.cos(2 * two * ph), nod = rad(2.5 * Math.cos(2 * two * ph + 1)), sway = rad(5 * Math.sin(two * ph));
  const dy = bob;
  // legs: far pair first (right side of the horse), then the body, then the near pair
  const L = (root: P2, front: boolean, off: number, near: boolean) => {
    const { sw, lift } = legPhase(ph, off), a = sw * rad(44);
    if (front) legDraw(p, [root[0], root[1] + dy], a + rad(3), a - lift * rad(62) + rad(2), 168, 136 - lift * 12, 74, near, k, true);
    else legDraw(p, [root[0], root[1] + dy], a - rad(14) - lift * rad(10), a + rad(12) + lift * rad(35), 160, 150 - lift * 14, 82, near, k, true);
  };
  L([818, 640], true, 0.75, false); L([462, 640], false, 0.5, false);
  L([790, 652], true, 0.25, true); L([436, 652], false, 0, true);
  // tail behind the rump
  const tr: P2 = [372, 482 + dy], tw = Math.sin(sway);
  const tail = spline([[tr[0] + 8, tr[1] - 12], [tr[0] - 48, tr[1] + 40], [tr[0] - 66 + tw * 30, tr[1] + 190], [tr[0] - 40 + tw * 46, tr[1] + 330], [tr[0] - 10 + tw * 40, tr[1] + 300], [tr[0] - 18 + tw * 18, tr[1] + 150], [tr[0] + 14, tr[1] + 30]], 5, true);
  fillInk(p, tail, HP.mane, mul(HP.mane, [0.7, 0.7, 0.76]), k, 10);
  p.clip(tail, () => { for (const d of [-20, 0, 18]) p.stroke(curve([tr[0] - 20 + d * 0.3, tr[1] + 40], [tr[0] - 52 + d + tw * 30, tr[1] + 170], [tr[0] - 34 + d + tw * 40, tr[1] + 300], 10), 3, mix(HP.mane, WHITE, 0.25)); });
  // body (barrel), dapples
  const body = spline([[430, 452], [392, 496], [372, 580], [396, 664], [480, 708], [620, 718], [760, 700], [834, 664], [872, 590], [866, 522], [800, 448], [700, 466], [560, 470]].map(([x, y]) => [x, y + dy] as P2), 6, true);
  fillInk(p, body, HP.coat, HP.coatShade, k, 12);
  p.clip(body, () => {
    for (let i = 0; i < 14; i++) { const x = 400 + ((i * 73) % 300), y = 520 + ((i * 47) % 140) + dy; p.ell(x, y, 16 + (i % 3) * 5, 13 + (i % 2) * 4, HP.coatLight, 0); }
    p.stroke(curve([470, 700 + dy], [620, 712 + dy], [770, 690 + dy], 10), 5, mul(HP.coat, [0.86, 0.84, 0.92]));
  });
  // neck + mane + head (nod about the withers)
  const piv: P2 = [800, 470 + dy];
  const RN = (pts: P2[]) => pts.map(([x, y]) => { const X = x - piv[0], Y = y + dy - piv[1]; return [piv[0] + X * Math.cos(nod) - Y * Math.sin(nod), piv[1] + X * Math.sin(nod) + Y * Math.cos(nod)] as P2; });
  const neck = RN(spline([[760, 452], [820, 352], [880, 282], [948, 252], [992, 300], [968, 372], [912, 470], [880, 580], [830, 612]], 5, true));
  fillInk(p, neck, HP.coat, HP.coatShade, k, 12);
  const mane = RN(spline([[742, 448], [790, 380], [838, 318], [890, 262], [944, 236], [960, 254], [912, 296], [866, 352], [826, 418], [792, 470]], 5, true));
  fillInk(p, mane, HP.mane, mul(HP.mane, [0.7, 0.7, 0.76]), k, 9);
  p.clip(mane, () => { for (let i = 0; i < 7; i++) { const a = RN([[780 + i * 24, 430 - i * 28]])[0]; p.stroke([a, [a[0] - 30, a[1] + 26]], 3, mix(HP.mane, WHITE, 0.25)); } });
  const head = RN(spline([[944, 236], [1004, 250], [1076, 318], [1138, 396], [1140, 432], [1108, 452], [1050, 438], [992, 420], [954, 372], [940, 300]], 6, true));
  fillInk(p, head, HP.coat, HP.coatShade, k, 12);
  p.clip(head, () => {
    p.poly(RN([[1060, 380], [1160, 360], [1160, 470], [1040, 470]]), HP.muzzle, 0);
    p.ell(...RN([[1000, 350]])[0], 52, 50, mul(HP.coat, [0.94, 0.93, 0.97]), 0);
  });
  p.inkRing(head, 12, k.th, 0.42);
  // ears (far, near), forelock
  for (const [x0, near] of [[972, false], [952, true]] as [number, boolean][]) {
    const ear = RN([[x0 - 14, 252], [x0 - 4, 182], [x0 + 22, 246]]);
    fillInk(p, ear, near ? HP.coat : mul(HP.coat, [0.82, 0.8, 0.88]), HP.coatShade, k, 8);
    p.poly(RN([[x0 - 7, 244], [x0, 200], [x0 + 12, 240]]), "#c9a8a8", 0);
  }
  p.poly(RN([[946, 238], [990, 236], [1012, 286], [972, 270]]), HP.mane, 6);
  // nostril, mouth (the side-eye gets a sour corner)
  p.stroke(RN(curve([1108, 400], [1124, 394], [1128, 412], 6)), 6);
  const sour = o.expr === "sideEye" || o.expr === "smug";
  p.stroke(RN(curve([1108, 438], [1086, sour ? 446 : 432], [1062, sour ? 432 : 430], 6)), 6);
  // bridle: noseband, cheek strap, browband, brass studs, the red throat tassel, reins to the pommel
  const bit = RN([[1062, 428]])[0];
  p.band(RN([[1048, 380], [1076, 384], [1104, 392], [1132, 402]]), "#3a2a24", 9, 2.5);
  p.band(RN([[962, 262], [1004, 330], [1062, 428]]), "#3a2a24", 9, 2.5);
  p.band(RN([[948, 290], [1000, 278]]), "#3a2a24", 8, 2.5);
  for (const q2 of RN([[984, 300], [1030, 384], [1090, 388]])) { p.dot(q2[0], q2[1], 6, INK); p.dot(q2[0], q2[1], 4.4, HP.brass); }
  const th = RN([[968, 400]])[0];
  p.poly([[th[0] - 10, th[1]], [th[0] + 10, th[1]], [th[0] + 16, th[1] + 50], [th[0] - 16, th[1] + 50]], HP.tassel, 4);
  p.dot(th[0], th[1], 8, INK); p.dot(th[0], th[1], 6, HP.brass);
  // saddle cloth (red felt, patterned border, tassels), girth, saddle, stirrup
  const cl = spline([[548, 452], [700, 452], [748, 470], [752, 640], [720, 676], [580, 680], [548, 650]].map(([x, y]) => [x, y + dy] as P2), 4, true);
  p.gradFill(cl, HP.cloth, mul(HP.cloth, [0.66, 0.6, 0.66]), light, 0.25);
  p.clip(cl, () => {
    p.stroke([[540, 650 + dy], [760, 650 + dy]], 34, HP.clothBorder);
    for (let i = 0; i < 9; i++) { const x = 556 + i * 24, y = 650 + dy; p.poly([[x, y - 11], [x + 9, y], [x, y + 11], [x - 9, y]], HP.cloth, 0); }
    p.stroke([[540, 630 + dy], [760, 630 + dy]], 4, GOLD); p.stroke([[540, 668 + dy], [760, 668 + dy]], 4, GOLD);
    p.stroke([[730, 470 + dy], [736, 660 + dy]], 22, HP.clothBorder);
  });
  p.inkRing(cl, 10, k.th, 0.4);
  for (const x of [566, 734]) { p.stroke([[x, 678 + dy], [x, 714 + dy]], 4, GOLD); p.ell(x, 724 + dy, 9, 13, HP.tassel, 4); }
  p.band([[770, 470 + dy], [776, 700 + dy]], HP.leather, 16, 3.5);
  const seat = spline([[580, 456], [610, 436], [690, 440], [726, 410], [744, 416], [736, 462], [600, 474]].map(([x, y]) => [x, y + dy] as P2), 4, true);
  fillInk(p, seat, HP.leather, mul(HP.leather, [0.62, 0.58, 0.6]), k, 9);
  p.dot(732, 416 + dy, 8, INK); p.dot(732, 416 + dy, 6, HP.brass);
  p.stroke([[660, 470 + dy], [668, 600 + dy]], 6, "#3a2a24");
  p.poly([[650, 598 + dy], [688, 598 + dy], [684, 622 + dy], [654, 622 + dy]], null, 6);
  p.stroke(curve(bit, [880, 470 + dy], [742, 418 + dy], 10), 5, "#3a2a24");
  if (o.sack) {
    const s0: P2 = [HORSE_SIDE.sack[0], HORSE_SIDE.sack[1] + dy];
    const sk = spline([[s0[0] - 12, s0[1] - 46], [s0[0] + 22, s0[1] - 40], [s0[0] + 56, s0[1] + 30], [s0[0] + 30, s0[1] + 120], [s0[0] - 50, s0[1] + 124], [s0[0] - 70, s0[1] + 40]], 5, true);
    fillInk(p, sk, "#e6dcc6", "#b5a588", k, 9);
    p.band([[s0[0] - 22, s0[1] - 34], [s0[0] + 22, s0[1] - 30]], "#7a5a3a", 8, 2.5);
    for (let i = 0; i < 3; i++) p.ell(s0[0] - 8 + i * 12, s0[1] - 52 - (i % 2) * 6, 11, 6, "#b06a3b", 3);
  }
  // the eye last (over the head)
  const ec = RN([[1004, 318]])[0];
  horseEye(p, ec[0], ec[1], 30, { ...o, f: 1, lid: HP.coat });
};

/** the horse coming toward the lens, turned a little to screen right (front 3/4) */
const horseFront = (p: Pen, o: AnimalOpts) => {
  const light = o.light ?? DEF_LIGHT, k: Ink = { light, th: thickAngle(light) }, t = (o.phase ?? 0) * Math.PI * 2;
  const bob = -5 * Math.cos(2 * t);
  const leg = (x: number, top: number, bottom: number, w: number, near: boolean, lift: number) => {
    const y1 = bottom - lift * 40, kneeY = top + (y1 - top) * 0.5;
    const sh: P2[] = spline([[x - w * 0.55, top], [x + w * 0.55, top], [x + w * 0.34, kneeY], [x + w * 0.24, y1 - 30], [x - w * 0.24, y1 - 30], [x - w * 0.34, kneeY]], 3, true);
    const col = near ? HP.coat : mul(HP.coat, [0.8, 0.78, 0.86]);
    p.gradFill(sh, col, mul(col, [0.78, 0.76, 0.86]), light, 0.25);
    p.clip(sh, () => p.poly([[x - 80, kneeY + 10], [x + 80, kneeY + 10], [x + 80, y1 + 10], [x - 80, y1 + 10]], near ? HP.points : mul(HP.points, [0.8, 0.78, 0.84]), 0));
    p.inkRing(sh, 9, k.th, 0.4);
    fillInk(p, [[x - w * 0.3, y1 - 30], [x + w * 0.3, y1 - 30], [x + w * 0.4, y1], [x - w * 0.4, y1]], HP.hoof, "#151214", k, 7);
  };
  // hind legs far back (higher on the card), the barrel and rump going back to screen left
  leg(420, 640 + bob, 900, 54, false, Math.max(0, Math.sin(t)));
  leg(500, 640 + bob, 912, 56, false, Math.max(0, -Math.sin(t)));
  const tail = spline([[330, 520], [290, 600], [296, 760], [318, 800], [336, 700], [350, 560]].map(([x, y]) => [x, y + bob] as P2), 5, true);
  fillInk(p, tail, HP.mane, mul(HP.mane, [0.7, 0.7, 0.76]), k, 9);
  const barrel = spline([[340, 520], [400, 440], [540, 420], [640, 450], [690, 560], [640, 680], [500, 700], [380, 660], [336, 600]].map(([x, y]) => [x, y + bob] as P2), 6, true);
  fillInk(p, barrel, HP.coat, HP.coatShade, k, 12);
  p.clip(barrel, () => { for (let i = 0; i < 9; i++) p.ell(380 + ((i * 61) % 220), 500 + ((i * 37) % 140) + bob, 15, 12, HP.coatLight, 0); });
  // saddle cloth on the flank we see, saddle on top
  const cl = spline([[420, 440], [600, 446], [620, 600], [590, 650], [440, 640], [410, 560]].map(([x, y]) => [x, y + bob] as P2), 4, true);
  p.gradFill(cl, HP.cloth, mul(HP.cloth, [0.66, 0.6, 0.66]), light, 0.25);
  p.clip(cl, () => {
    p.stroke([[400, 618 + bob], [640, 626 + bob]], 30, HP.clothBorder);
    for (let i = 0; i < 9; i++) { const x = 418 + i * 24, y = 620 + bob + i * 0.4; p.poly([[x, y - 10], [x + 8, y], [x, y + 10], [x - 8, y]], HP.cloth, 0); }
    p.stroke([[400, 600 + bob], [640, 608 + bob]], 4, GOLD);
  });
  p.inkRing(cl, 10, k.th, 0.4);
  const seat = spline([[440, 444], [500, 418], [580, 420], [610, 396], [626, 404], [606, 452], [460, 462]].map(([x, y]) => [x, y + bob] as P2), 4, true);
  fillInk(p, seat, HP.leather, mul(HP.leather, [0.62, 0.58, 0.6]), k, 9);
  if (o.sack) {
    const sk = spline([[420, 450], [470, 456], [480, 560], [440, 600], [390, 590], [380, 500]].map(([x, y]) => [x, y + bob] as P2), 5, true);
    fillInk(p, sk, "#e6dcc6", "#b5a588", k, 9);
  }
  // chest and front legs
  leg(600, 680 + bob, 975, 62, false, Math.max(0, -Math.sin(t + 1.2)) * 0.7);
  const chest = spline([[570, 470], [690, 440], [770, 520], [770, 650], [700, 720], [600, 700], [560, 600]].map(([x, y]) => [x, y + bob] as P2), 6, true);
  fillInk(p, chest, HP.coat, HP.coatShade, k, 12);
  leg(706, 690 + bob, 975, 66, true, Math.max(0, Math.sin(t + 1.2)) * 0.7);
  // neck rising toward the lens, mane on the far crest, the head turned a little to screen right
  const neck = spline([[600, 480], [612, 360], [652, 270], [742, 252], [770, 340], [760, 470], [700, 540]].map(([x, y]) => [x, y + bob] as P2), 5, true);
  fillInk(p, neck, HP.coat, HP.coatShade, k, 12);
  const mane = spline([[598, 470], [590, 360], [620, 270], [672, 214], [690, 236], [650, 300], [628, 380], [624, 470]].map(([x, y]) => [x, y + bob] as P2), 5, true);
  fillInk(p, mane, HP.mane, mul(HP.mane, [0.7, 0.7, 0.76]), k, 9);
  const hx = 712, hy = 250 + bob;
  for (const [ex, ey, near] of [[652, 150, false], [758, 142, true]] as [number, number, boolean][]) {
    const ear = [[ex - 16, ey + 40 + bob], [ex + (near ? 10 : -6), ey - 28 + bob], [ex + 18, ey + 38 + bob]] as P2[];
    fillInk(p, ear, near ? HP.coat : mul(HP.coat, [0.84, 0.82, 0.9]), HP.coatShade, k, 8);
    p.poly([[ex - 7, ey + 34 + bob], [ex + (near ? 6 : -3), ey - 10 + bob], [ex + 9, ey + 32 + bob]], "#c9a8a8", 0);
  }
  const head = spline([[hx - 70, hy - 90], [hx + 10, hy - 106], [hx + 80, hy - 80], [hx + 86, hy + 30], [hx + 62, hy + 150], [hx + 10, hy + 172], [hx - 46, hy + 160], [hx - 70, hy + 40]], 6, true);
  fillInk(p, head, HP.coat, HP.coatShade, k, 12);
  p.clip(head, () => {
    p.ell(hx + 8, hy + 140, 84, 46, HP.muzzle, 0);
    p.poly([[hx - 4, hy - 80], [hx + 26, hy - 80], [hx + 20, hy + 70], [hx + 4, hy + 70]], HP.coatLight, 0);
  });
  p.inkRing(head, 12, k.th, 0.42);
  p.poly([[hx - 40, hy - 100], [hx + 10, hy - 118], [hx + 40, hy - 96], [hx + 18, hy - 54], [hx - 10, hy - 66]], HP.mane, 6);
  for (const dx of [-22, 34]) p.ell(hx + dx, hy + 142, 9, 13, "#3a2a2e", 4, 0, 360, dx < 0 ? 20 : -20);
  const sour = o.expr === "sideEye" || o.expr === "smug";
  p.stroke(curve([hx - 30, hy + 166], [hx + 6, hy + (sour ? 176 : 170)], [hx + 46, hy + (sour ? 160 : 166)], 8), 6);
  // bridle: noseband + browband, the throat tassel
  p.band([[hx - 66, hy + 96], [hx + 8, hy + 112], [hx + 84, hy + 92]], "#3a2a24", 9, 2.5);
  p.band([[hx - 66, hy - 50], [hx + 84, hy - 56]], "#3a2a24", 8, 2.5);
  for (const sx of [-50, 8, 68]) { p.dot(hx + sx, hy + (sx === 8 ? 110 : 98), 6, INK); p.dot(hx + sx, hy + (sx === 8 ? 110 : 98), 4.4, HP.brass); }
  p.poly([[hx - 26, hy + 190], [hx - 6, hy + 190], [hx, hy + 240], [hx - 32, hy + 240]], HP.tassel, 4);
  // eyes: the far one peeks at the left edge of the face, the near one on the right side
  horseEye(p, hx - 54, hy - 6, 18, { ...o, lid: HP.coat, f: -1, look: (o.look ?? 0) - 0.2 });
  horseEye(p, hx + 60, hy - 12, 27, { ...o, f: 1, lid: HP.coat });
};

registerAnimal("horse", { card: HORSE_SIDE.card, draw: (p, o) => {
  const prev = HP;
  HP = horsePal(o.coat, o.cloth);
  try { if (o.view === "front") horseFront(p, o); else horseSide(p, o); } finally { HP = prev; }
} });

// =====================================================================================================================
// THE 3D HORSE
// =====================================================================================================================
export const HORSE_GLB = "birbal/models/horse.glb";
/** seconds per walk cycle of the GLB's Walk clip at speed 1 (the 2D card uses the same), and ground speed (m/s) */
export const HORSE_WALK = { period: 1.167, speed: 1.3 };
export type Gait = "walk" | "idle" | "idle2" | "headLow" | "eat" | "gallop";
const CLIP: Record<Gait, string> = { walk: "Walk", idle: "Idle", idle2: "Idle_2", headLow: "Idle_Headlow", eat: "Eating", gallop: "Gallop" };

let horseP: Promise<GLTF | null> | null = null;
let horseG: GLTF | null = null;
const hasFile = (n: string) => { try { return getStaticFiles().some((s) => s.name === n); } catch { return false; } };
/** load the 3D horse once; resolves null when public/birbal/models/horse.glb is missing (the 2D card is used). Holds
 *  a delayRender handle while loading. world.ts loadKit() must await it so the first frame already has the horse. */
export const loadHorse = (): Promise<GLTF | null> => {
  if (horseP) return horseP;
  if (typeof window === "undefined" || !hasFile(HORSE_GLB)) return (horseP = Promise.resolve(null));
  const h = delayRender("horse glb");
  horseP = new GLTFLoader().loadAsync(staticFile(HORSE_GLB))
    .then((g) => { horseG = g; return g as GLTF | null; })
    .catch((e) => { console.warn("animals.ts: horse.glb failed to load, using the 2D card", e); return null; })
    .finally(() => continueRender(h));
  return horseP;
};
/** the loaded horse (null until loadHorse() resolved, or when the file is missing) */
export const horseGLTF = () => horseG;

/** one frame's order for one horse (scenes: horseCue). Times are story seconds; nothing carries over frames. */
export type HorseCue = {
  /** hooves on the ground at p (world, m); yaw = heading (rad, 0 = toward +z, PI/2 = toward +x) */
  p: V3; yaw: number;
  /** story seconds: drives the clips (and the 2D walk phase) */
  t: number;
  /** gait clip, a crossfade from the previous one (mix 0 = from .. 1 = gait), clip-speed multiplier */
  gait?: Gait; from?: Gait; mix?: number; speed?: number;
  /** the cartoon eye: expression, glance -1..1 (screen), a world point to glance at, eyelid 0..1 */
  expr?: "calm" | "sideEye" | "shock" | "smug" | "sleepy"; look?: number; lookAt?: V3; blink?: number;
  /** 3D horse: the head and neck swing toward the lens (or headAt) on top of the clip: 1 = all the way (up to 65 deg),
   *  0.5 = half, negative = away. Animate it for the turn (e.g. 0 -> 1 over 6 frames, with a small overshoot) */
  headTurn?: number; headAt?: V3;
  /** 3D horse: quick ear flicks starting at these times (s, on this cue's t clock): back and up again in ~4 frames
   *  with a smaller second flick; the ear nearer the lens first, the other 2 frames later */
  earFlick?: number | number[];
  /** 3D horse: size of the cartoon eye cards (1 = default; 1.5-2 for a side-eye close-up) */
  eyeK?: number;
  /** a character on the saddle, drawn astride by MOTION's ride pose (FrontOpts pose / mode "ride", SideOpts mode
   *  "ride": legs down the flanks, coat flaps over the thighs; the hips keep the standing height = the seat), and its
   *  acting options (another arm pose combines: riderFo { pose: "point" } keeps mode "ride") */
  rider?: { i: number; o: import("./toon").Outfit; okey: string }; riderFo?: FrontOpts; riderSo?: SideOpts;
  /** a sack of copper tied behind the saddle */
  sack?: boolean;
  /** size multiplier (1 = a 13-14 hand steppe horse, ~1.75 m to the ears) */
  s?: number;
  /** rockets: the coat (grey default; bay / white / dark for the Mysore cavalry) and the saddle-cloth colour */
  coat?: HorseCoat; cloth?: string;
};
const CUES = new WeakMap<Stage, HorseCue[]>();
let RIGS = 0;
/** stage one horse for this frame. With a HorseRig in the world (and the GLB loaded) the 3D horse is posed by the rig
 *  after the scenes run; otherwise the 2D card is drawn right here (plus rider, sack and a contact blob). */
export const horseCue = (out: Stage, cam: CamInfo, c: HorseCue) => {
  if (RIGS > 0 && horseG) { const l = CUES.get(out); if (l) l.push(c); else CUES.set(out, [c]); return; }
  horse2D(out, cam, c);
};

// ---------------- 2D fallback staging ----------------
const kFor = (cam: CamInfo, x: number, y: number, z: number, card: [number, number, number, number], s: number) => {
  const d = Math.max(0.5, cam.pos.distanceTo(new THREE.Vector3(x, y + card[1] * SU * s * 0.5, z)));
  const px = ((card[1] * SU * s) / (0.73 * d)) * 2560;
  return q(Math.min(3, Math.max(0.12, (px / card[1]) * 1.1), 4096 / Math.max(card[0], card[1])), 40);
};
const cardPoint = (cam: CamInfo, pl: Place, dx: number, dy: number, ax: number, ay: number): V3 => {
  const yaw = pl.yaw ?? Math.atan2(cam.pos.x - pl.x, cam.pos.z - pl.z), s = pl.scale ?? 1, m = pl.mirror ? -1 : 1;
  const rx = Math.cos(yaw), rz = -Math.sin(yaw), fx = Math.sin(yaw), fz = Math.cos(yaw);
  const u = (dx - ax) * SU * s * m, v = (ay - dy) * SU * s;
  return [pl.x + rx * u + fx * 0.03, pl.y + v, pl.z + rz * u + fz * 0.03];
};
/** screen glance (-1..1) from p toward a world point */
const glanceTo = (cam: CamInfo, p: V3, at: V3) => { const dx = at[0] - p[0], dz = at[2] - p[2], L = Math.hypot(dx, dz) || 1; return clamp(((dx * cam.right.x + dz * cam.right.z) / L) * 1.6, -1, 1); };
/** fallback legs astride, only for a rider a scene draws WITHOUT the ride mode (clipped at the hips): front = both
 *  legs down the flanks, side = the near thigh forward and the shin down to the stirrup; long coats over the thighs */
const riderLegs = (p: Pen, o: Outfit, side: boolean, hipY: number, HH: number, u: number, light: number) => {
  const leg = mix(o.pants, INK, 0.55), boot = o.boots, coat = o.top === "angarkha" ? o.jacket : null, th = thickAngle(light);
  const limb = (pts: P2[]) => { p.stroke(curve(pts[0], pts[1], pts[2], 8), 5.8 * u, leg); const f = pts[2]; p.stroke([[f[0] - 3 * u, f[1] - 18 * u], f], 9 * u, INK); p.stroke([[f[0] - 3 * u, f[1] - 17 * u], f], 6.6 * u, boot); };
  if (side) {
    const hip: P2 = [300, hipY], knee: P2 = [300 + 0.46 * HH, hipY + 0.1 * HH], foot: P2 = [300 + 0.38 * HH, hipY + 0.6 * HH];
    limb([hip, knee, foot]);
    p.stroke([[foot[0] - 2 * u, foot[1]], [foot[0] + 14 * u, foot[1] + 1 * u]], 7.5 * u, boot === INK ? INK : boot);
    if (coat) { const sk = spline([[300 - 0.18 * HH, hipY - 0.2 * HH], [300 + 0.16 * HH, hipY - 0.18 * HH], [knee[0] + 0.06 * HH, knee[1] - 0.04 * HH], [knee[0] + 0.02 * HH, knee[1] + 0.16 * HH], [300 - 0.2 * HH, hipY + 0.12 * HH]], 4, true); p.gradFill(sk, coat, mul(coat, [0.64, 0.66, 0.74]), light, 0.25); p.inkRing(sk, 4.4 * u, th, 0.4); }
    return;
  }
  for (const sd of [-1, 1]) {
    const hip: P2 = [300 + sd * 15 * u, hipY], knee: P2 = [300 + sd * 0.4 * HH * 1.05, hipY + 0.2 * HH], foot: P2 = [300 + sd * 0.46 * HH, hipY + 0.62 * HH];
    limb([hip, knee, foot]);
    p.stroke([[foot[0], foot[1]], [foot[0] + sd * 13 * u, foot[1] + 1 * u]], 7.5 * u, boot);
    if (coat) { const sk = spline([[300 + sd * 0.05 * HH, hipY - 0.22 * HH], [300 + sd * 0.36 * HH, hipY - 0.12 * HH], [knee[0] + sd * 0.08 * HH, knee[1] + 0.06 * HH], [knee[0] - sd * 0.06 * HH, knee[1] + 0.12 * HH], [300 + sd * 0.02 * HH, hipY + 0.05 * HH]], 4, true); p.gradFill(sk, coat, mul(coat, [0.64, 0.66, 0.74]), light, 0.25); p.inkRing(sk, 4.4 * u, th, 0.4); }
  }
};
const fkey = (o: object) => JSON.stringify(o, (_k, v) => (typeof v === "number" ? q(v) : v));
/** the rider card with its hips on the seat point. Side view: pushed toward the lens so the near leg lies over the
 *  horse's flank; front view: pushed by frontPush (3D horse: 0.2, the near leg over the barrel while the neck and head
 *  stay in front of the rider; 2D card: 0) */
const riderPlace = (cam: CamInfo, c: HorseCue, seat: V3, side: boolean, mirror: boolean, s: number, frontPush = 0): Place | null => {
  const who = c.rider;
  if (!who) return null;
  const d = cam.pos.distanceTo(new THREE.Vector3(seat[0], seat[1], seat[2])) / s, [w, h, k] = tier(d);
  const light = light2D(cam, mirror), seed = (who.i % 7) + 1, o = who.o, B = BUILD[o.build ?? "adult"];
  const H0 = headBlob(seed, B.a * (o.scale ?? 1)), HH = 2 * H0.b, u = (2 * H0.a) / 100;
  const hipY = side ? 975 - 4 * u - ((B.legs + 0.12) * HH - 4 * u) * 0.995 : 975 - B.legs * HH - 0.12 * HH;
  const fo: FrontOpts = { mode: "ride", pose: "ride", expr: "smug", ...(c.riderFo ?? {}), light, seed }, so: SideOpts = { mode: "ride", expr: "smug", ...(c.riderSo ?? {}), light, seed };
  const astride = side ? so.mode === "ride" : fo.mode === "ride" || fo.pose === "ride";
  const draw = (p: Pen) => {
    if (astride) { if (side) bodySide(p, o, so); else bodyFront(p, o, fo); return; }
    const g = p.g;
    g.save(); g.beginPath(); g.rect(-400, -400, 1400, hipY + 0.05 * HH + 400); g.clip();
    if (side) bodySide(p, o, so); else bodyFront(p, o, fo);
    g.restore();
    riderLegs(p, o, side, hipY, HH, u, light);
  };
  const toCam = new THREE.Vector3(cam.pos.x - seat[0], 0, cam.pos.z - seat[2]).normalize().multiplyScalar((side ? 0.26 : frontPush) * s);
  return { key: `ride|${side ? "S" : "F"}|${who.okey}|${fkey(side ? so : fo)}`, draw, x: seat[0] + toCam.x, y: seat[1] - (975 - hipY) * SU * s, z: seat[2] + toCam.z,
    scale: s, mirror, size: [w, h, k], headV: 0.42 };
};
const horse2D = (out: Stage, cam: CamInfo, c: HorseCue) => {
  const A = ANIMALS.horse, s = c.s ?? 1, [x, y, z] = c.p;
  const dir: V3 = [Math.sin(c.yaw), 0, Math.cos(c.yaw)], v = viewOf(cam, x, z, dir[0], dir[2]);
  const view: "side" | "front" = v.side ? "side" : "front", mirror = v.side && v.mirror;
  const walking = (c.gait ?? "walk") === "walk" || c.gait === "gallop";
  const phase = walking ? q((((c.t * (c.speed ?? 1)) / HORSE_WALK.period) % 1 + 1) % 1, 24) : 0;
  const look = c.lookAt ? glanceTo(cam, c.p, c.lookAt) * (mirror ? -1 : 1) : c.look;
  const light = light2D(cam, mirror);
  const o: AnimalOpts = { view, phase, look: look === undefined ? undefined : q(look, 10), blink: q(c.blink ?? 0, 4), expr: c.expr ?? "calm", light, sack: !!c.sack, coat: c.coat, cloth: c.cloth };
  const key = `horse|${view}|${o.phase}|${o.look}|${o.blink}|${o.expr}|${o.sack ? 1 : 0}|${light.toFixed(2)}|${c.coat ?? ""}|${c.cloth ?? ""}`;
  const kk = kFor(cam, x, y, z, A.card, s);
  const pl: Place = { key, draw: (p) => A.draw(p, o), x, y, z, scale: s, mirror, card: A.card, size: [Math.ceil(A.card[0] * kk), Math.ceil(A.card[1] * kk), kk] };
  out.places.push(pl);
  blob(out, x, y, z, 1.6 * s);
  const seatD = view === "side" ? HORSE_SIDE.seat : ([520, 430] as P2);
  const rp = riderPlace(cam, c, cardPoint(cam, pl, seatD[0], seatD[1], A.card[2], A.card[3]), view === "side", mirror, s);
  if (rp) out.places.push(rp);
};

// ---------------- the 3D rig ----------------
type EyeRef = { bone: THREE.Object3D; local: THREE.Vector3; dir: THREE.Vector3 };
type HorseInst = {
  root: THREE.Group; mixer: THREE.AnimationMixer; acts: Map<Gait, THREE.AnimationAction>; eyes: EyeRef[]; head: THREE.Object3D | null;
  seat: { bone: THREE.Object3D; local: THREE.Vector3 }; sack: THREE.Object3D; k: number;
  /** Neck1..3 + Head (head turn), Ear1 L / R (flicks), and their rest rotations (reset every frame: no carry-over) */
  neck: THREE.Object3D[]; ears: THREE.Object3D[]; rest: [THREE.Object3D, THREE.Quaternion][];
};
const UP = new THREE.Vector3(0, 1, 0), qP = new THREE.Quaternion(), qA = new THREE.Quaternion();
/** rotate a bone by angle a (rad) about a WORLD axis through its own origin, on top of its current pose */
const turnBone = (b: THREE.Object3D, a: number, axis: THREE.Vector3) => {
  if (!b.parent || !a) return;
  b.parent.getWorldQuaternion(qP);
  qA.setFromAxisAngle(axis, a);
  b.quaternion.premultiply(qP.clone().invert().multiply(qA).multiply(qP));
  b.updateMatrixWorld(true);
};
/** one ear flick: back fast, back again smaller, settle (dt = seconds since its start) */
const flickAt = (dt: number) => (dt < 0 ? 0 : dt < 0.12 ? Math.sin((Math.PI * dt) / 0.12) : dt < 0.26 ? 0.45 * Math.sin((Math.PI * (dt - 0.12)) / 0.14) : 0);
const v3 = new THREE.Vector3(), v4 = new THREE.Vector3(), m4 = new THREE.Matrix4();
/** albedos for the 3D model (the world's two-tone light lifts lit faces ~1.5x, so the coat sits below the card's) */
const PAL: Record<string, string> = { Main: "#bdb4ac", Main_Light: "#d3cbc3", Main_Dark: "#958c91", Hair: "#2f292d", Muzzle: "#8d7e7c", Hooves: "#2a2427" };
/** rockets: the 3D albedos per coat (bay / white / dark: the Mysore cavalry), and the cartoon eye's lid colour */
const PALS: Record<HorseCoat, Record<string, string>> = {
  grey: PAL,
  bay: { Main: "#8a5638", Main_Light: "#a06844", Main_Dark: "#5e3a28", Hair: "#1f1818", Muzzle: "#4a3028", Hooves: "#262022" },
  white: { Main: "#d6d0c8", Main_Light: "#e4dfd8", Main_Dark: "#aaa2a8", Hair: "#cfc8c2", Muzzle: "#b8a8a6", Hooves: "#4a4244" },
  dark: { Main: "#4e382e", Main_Light: "#5e463a", Main_Dark: "#34241e", Hair: "#181212", Muzzle: "#36281f", Hooves: "#1e1819" },
};
const LIDS: Record<HorseCoat, string> = { grey: "#d8d1ca", bay: "#a8704c", white: "#ece7e0", dark: "#5e4638" };
const matOf = new Map<string, THREE.MeshLambertMaterial>();
/** the model ships flat-shaded (split vertices): weld it and recompute smooth normals once per source geometry, so the
 *  coat shades softly and the world ink keeps to the silhouette instead of every facet crease */
const smoothOf = new Map<string, THREE.BufferGeometry>();
/** the horse's own ink: ink.ts's normal pass has no skinning (it would outline the bind pose), so the body meshes live
 *  on NOINK and carry an inverted hull: back faces pushed out along the posed normal by a constant screen width
 *  (~4 px at 1920 high, scaling with the output like the world ink), in the world's near-black ink */
let hullMat: THREE.MeshBasicMaterial | null = null;
const hull = () => {
  if (hullMat) return hullMat;
  hullMat = new THREE.MeshBasicMaterial({ color: new THREE.Color("#140f13"), side: THREE.BackSide });
  hullMat.onBeforeCompile = (sh) => {
    sh.uniforms.uPx = { value: 0.0045 };
    sh.vertexShader = sh.vertexShader.replace("#include <common>", "#include <common>\nuniform float uPx;")
      .replace("#include <fog_vertex>", [
        "#include <fog_vertex>",
        "#ifdef USE_SKINNING",
        "{ vec3 nV = normalize( normalMatrix * objectNormal ); vec2 d = ( projectionMatrix * vec4( nV, 0.0 ) ).xy;",
        "  gl_Position.xy += normalize( d + 1e-6 ) * uPx * gl_Position.w; }",
        "#endif"].join("\n"));
  };
  hullMat.customProgramCacheKey = () => "horseHull1";
  return hullMat;
};
const smooth = (g: THREE.BufferGeometry) => {
  let m = smoothOf.get(g.uuid);
  if (!m) { const c = g.clone(); c.deleteAttribute("normal"); m = mergeVertices(c, 1e-6); m.computeVertexNormals(); smoothOf.set(g.uuid, m); }
  return m;
};
const lamb = (key: string, col: string, map?: THREE.Texture) => {
  let m = matOf.get(key);
  if (!m) { m = twoTone(new THREE.MeshLambertMaterial({ color: new THREE.Color(col), map: map ?? null })); matOf.set(key, m); }
  return m;
};
/** the felt saddle cloth texture (one per cloth colour): the felt, a cream border band with diamonds and gold piping */
const clothTex = new Map<string, THREE.CanvasTexture>();
const feltTex = (cloth: string = HORSE.cloth) => {
  const have = clothTex.get(cloth);
  if (have) return have;
  const cv = document.createElement("canvas"); cv.width = 512; cv.height = 256;
  const g = cv.getContext("2d")!;
  g.fillStyle = cloth; g.fillRect(0, 0, 512, 256);
  for (let i = 0; i < 900; i++) { const x = (i * 97.3) % 512, y = (i * 61.7) % 256; g.fillStyle = i % 2 ? "rgba(255,255,255,0.05)" : "rgba(0,0,0,0.06)"; g.fillRect(x, y, 3, 2); }
  for (const x0 of [0, 452]) {
    g.fillStyle = HORSE.clothBorder; g.fillRect(x0, 0, 60, 256);
    g.fillStyle = GOLD; g.fillRect(x0 + (x0 ? 0 : 52), 0, 8, 256); g.fillRect(x0 + (x0 ? 52 : 0), 0, 8, 256);
    g.fillStyle = cloth;
    for (let y = 8; y < 256; y += 34) { g.beginPath(); g.moveTo(x0 + 30, y); g.lineTo(x0 + 44, y + 14); g.lineTo(x0 + 30, y + 28); g.lineTo(x0 + 16, y + 14); g.closePath(); g.fill(); }
  }
  const t = new THREE.CanvasTexture(cv); t.colorSpace = THREE.SRGBColorSpace; t.anisotropy = 8;
  clothTex.set(cloth, t);
  return t;
};
/** bind-pose position of a skinned vertex group (model-root space), its dominant bone, and that bone's local point */
const boneLocal = (bone: THREE.Object3D, worldP: THREE.Vector3) => bone.worldToLocal(worldP.clone());
const nearestBone = (bones: THREE.Object3D[], p: THREE.Vector3, names: string[]) => {
  let best: THREE.Object3D | null = null, bd = Infinity;
  for (const b of bones) { if (!names.some((n) => b.name === n)) continue; b.getWorldPosition(v3); const d = v3.distanceTo(p); if (d < bd) { bd = d; best = b; } }
  return best ?? bones[0];
};
const buildHorse = (g: GLTF, coat: HorseCoat = "grey", clothCol: string = HORSE.cloth): HorseInst => {
  const model = SkeletonUtils.clone(g.scene) as THREE.Object3D;
  const root = new THREE.Group();
  root.add(model);
  root.updateMatrixWorld(true);
  const box = new THREE.Box3().setFromObject(model), height = box.max.y - box.min.y || 1, k = 1.75 / height;
  model.scale.multiplyScalar(k); model.position.y -= box.min.y * k;
  root.updateMatrixWorld(true);
  const bones: THREE.Object3D[] = [];
  let mainMesh: THREE.SkinnedMesh | null = null;
  const eyeMeshes: THREE.SkinnedMesh[] = [], hulls: THREE.SkinnedMesh[] = [];
  model.traverse((o) => {
    if ((o as THREE.Bone).isBone) bones.push(o);
    const m = o as THREE.SkinnedMesh;
    if (!m.isMesh) return;
    const name = (m.material as THREE.Material).name;
    m.castShadow = true; m.receiveShadow = true; m.frustumCulled = false;
    if (name.startsWith("Eye")) { eyeMeshes.push(m); m.visible = false; return; }
    m.material = lamb(`h3d:${coat}:${name}`, PALS[coat][name] ?? PAL[name] ?? HORSE.coat);
    m.geometry = smooth(m.geometry);
    m.layers.set(NOINK);
    hulls.push(m);
    if (name === "Main") mainMesh = m;
  });
  for (const m of hulls) {
    const h = new THREE.SkinnedMesh(m.geometry, hull());
    h.bind(m.skeleton, m.bindMatrix); h.layers.set(NOINK); h.frustumCulled = false; h.castShadow = false; h.receiveShadow = false;
    h.position.copy(m.position); h.quaternion.copy(m.quaternion); h.scale.copy(m.scale);
    m.parent!.add(h);
  }
  // ---- eyes: centroids of the hidden eye meshes (left / right), tied to their bone ----
  const eyes: EyeRef[] = [];
  const head = bones.find((b) => b.name === "Head") ?? null;
  for (const m of eyeMeshes.slice(0, 1)) {
    const pos = m.geometry.attributes.position, sums = [new THREE.Vector3(), new THREE.Vector3()], n = [0, 0];
    for (let i = 0; i < pos.count; i++) { v3.fromBufferAttribute(pos, i).applyMatrix4(m.matrixWorld); const sIdx = v3.x >= 0 ? 0 : 1; sums[sIdx].add(v3); n[sIdx]++; }
    for (let sIdx = 0; sIdx < 2; sIdx++) {
      if (!n[sIdx]) continue;
      const c = sums[sIdx].multiplyScalar(1 / n[sIdx]), bone = head ?? bones[0];
      const local = boneLocal(bone, c);
      const out = new THREE.Vector3(sIdx === 0 ? 0.78 : -0.78, 0.08, 0.62).normalize();
      bone.getWorldQuaternion(new THREE.Quaternion());
      const dir = out.clone().applyQuaternion(bone.getWorldQuaternion(new THREE.Quaternion()).invert());
      eyes.push({ bone, local, dir });
    }
  }
  // ---- the barrel at the saddle: back top, half-width, belly (bind pose, from the Main mesh) ----
  const mb = new THREE.Box3().setFromObject(mainMesh ?? model), Lz = mb.max.z - mb.min.z, zs = mb.min.z + 0.47 * Lz;
  let top = -Infinity, hw = 0, belly = Infinity;
  if (mainMesh) {
    const mm = mainMesh as THREE.SkinnedMesh, pos = mm.geometry.attributes.position;
    for (let i = 0; i < pos.count; i++) {
      v3.fromBufferAttribute(pos, i).applyMatrix4(mm.matrixWorld);
      if (Math.abs(v3.z - zs) > 0.1 * Lz || v3.y < mb.min.y + 0.35 * (mb.max.y - mb.min.y)) continue;
      top = Math.max(top, v3.y); hw = Math.max(hw, Math.abs(v3.x));
    }
    for (let i = 0; i < pos.count; i++) {
      v3.fromBufferAttribute(pos, i).applyMatrix4(mm.matrixWorld);
      if (Math.abs(v3.z - zs) > 0.08 * Lz || Math.abs(v3.x) > 0.4 * hw || v3.y < mb.min.y + 0.35 * (mb.max.y - mb.min.y)) continue;
      belly = Math.min(belly, v3.y);
    }
  }
  if (!isFinite(top)) { top = mb.min.y + 0.75 * (mb.max.y - mb.min.y); hw = 0.2; belly = top - 0.45; }
  const cy = (top + belly) / 2, rx = hw * 1.1, ry = ((top - belly) / 2) * 1.08;
  const spine = nearestBone(bones, new THREE.Vector3(0, cy, zs), ["Torso", "Torso2", "Body", "Back"]);
  // ---- saddle cloth: a felt shell over the back, hanging down both flanks ----
  const shell = new THREE.BufferGeometry(), A0 = rad(-28), A1 = rad(208), NA = 28, NZ = 6, len = 0.34 * Lz, P: number[] = [], UV: number[] = [], I: number[] = [];
  for (let i = 0; i <= NA; i++) for (let j = 0; j <= NZ; j++) {
    const a = A0 + ((A1 - A0) * i) / NA, zz = zs - len / 2 + (len * j) / NZ, bulge = 1 + 0.03 * Math.sin((Math.PI * j) / NZ);
    P.push(Math.cos(a) * rx * bulge, cy + Math.sin(a) * ry * bulge, zz); UV.push(i / NA, j / NZ);
  }
  for (let i = 0; i < NA; i++) for (let j = 0; j < NZ; j++) { const a = i * (NZ + 1) + j, b = a + NZ + 1; I.push(a, b, a + 1, b, b + 1, a + 1); }
  shell.setAttribute("position", new THREE.Float32BufferAttribute(P, 3)); shell.setAttribute("uv", new THREE.Float32BufferAttribute(UV, 2)); shell.setIndex(I); shell.computeVertexNormals();
  const clothMat = lamb(`h3d:cloth:${clothCol}`, "#ffffff", feltTex(clothCol)); clothMat.side = THREE.DoubleSide;
  const cloth = new THREE.Mesh(shell, clothMat);
  // saddle: leather seat, a high pommel in front, a cantle behind
  const sad = new THREE.Group(), leather = lamb("h3d:leather", HORSE.leather), brass = lamb("h3d:brass", HORSE.brass);
  const seatM = new THREE.Mesh(new THREE.SphereGeometry(1, 20, 10, 0, Math.PI * 2, 0, Math.PI / 2), leather);
  seatM.scale.set(rx * 0.62, 0.07, len * 0.38); seatM.position.set(0, top + 0.01, zs);
  const pommel = new THREE.Mesh(new THREE.CylinderGeometry(0.035, 0.05, 0.16, 10), leather); pommel.position.set(0, top + 0.08, zs + len * 0.34); pommel.rotation.x = rad(20);
  const knob = new THREE.Mesh(new THREE.SphereGeometry(0.04, 10, 8), brass); knob.position.set(0, top + 0.17, zs + len * 0.37);
  const cantle = new THREE.Mesh(new THREE.BoxGeometry(rx * 0.9, 0.12, 0.05), leather); cantle.position.set(0, top + 0.06, zs - len * 0.34); cantle.rotation.x = rad(-18);
  sad.add(seatM, pommel, knob, cantle);
  for (const sx of [-1, 1]) {
    const strap = new THREE.Mesh(new THREE.BoxGeometry(0.025, 0.42, 0.035), leather); strap.position.set(sx * (rx * 1.04), cy + ry * 0.2, zs + 0.02);
    const stir = new THREE.Mesh(new THREE.TorusGeometry(0.06, 0.012, 6, 14), brass); stir.position.set(sx * (rx * 1.06), cy - ry * 0.05, zs + 0.02); stir.rotation.y = Math.PI / 2;
    sad.add(strap, stir);
  }
  // the sack of copper tied behind the saddle (shown on demand)
  const sackG = new THREE.IcosahedronGeometry(1, 2), sp = sackG.attributes.position;
  for (let i = 0; i < sp.count; i++) { v3.fromBufferAttribute(sp, i); const n2 = 1 + 0.08 * Math.sin(v3.x * 7) * Math.cos(v3.y * 5 + v3.z * 3); sp.setXYZ(i, v3.x * n2, v3.y * n2 * (v3.y > 0 ? 0.85 : 1), v3.z * n2); }
  sackG.computeVertexNormals();
  const sack = new THREE.Group();
  const sackM = new THREE.Mesh(sackG, lamb("h3d:sack", "#d6ccb6")); sackM.scale.set(0.17, 0.22, 0.15);
  const neckM = new THREE.Mesh(new THREE.ConeGeometry(0.06, 0.1, 8), lamb("h3d:sack", "#d6ccb6")); neckM.position.y = 0.24;
  const tie = new THREE.Mesh(new THREE.TorusGeometry(0.045, 0.012, 6, 12), leather); tie.position.y = 0.2; tie.rotation.x = Math.PI / 2;
  sack.add(sackM, neckM, tie); sack.position.set(rx * 0.95, cy + ry * 0.35, zs - len * 0.5); sack.rotation.z = rad(-12);
  for (const o of [cloth, sad, sack]) {
    o.traverse((x) => { const m = x as THREE.Mesh; if (m.isMesh) { m.castShadow = true; m.receiveShadow = true; } });
    // re-parent onto the spine bone, keeping the bind-pose placement
    o.updateMatrixWorld(true);
    m4.copy(spine.matrixWorld).invert().multiply(o.matrixWorld);
    spine.add(o);
    o.matrix.copy(m4); o.matrix.decompose(o.position, o.quaternion, o.scale);
  }
  const seatP = new THREE.Vector3(0, top + 0.06, zs - 0.02);
  // ---- clips ----
  const mixer = new THREE.AnimationMixer(model), acts = new Map<Gait, THREE.AnimationAction>();
  for (const [gait, name] of Object.entries(CLIP) as [Gait, string][]) {
    const clip = g.animations.find((a) => a.name === name) ?? g.animations.find((a) => a.name.endsWith("|" + name));
    if (clip) { const a = mixer.clipAction(clip); a.play(); a.setEffectiveWeight(0); acts.set(gait, a); }
  }
  // GLTFLoader strips "." from node names (Ear1.L -> Ear1L)
  const byName = (n: string) => bones.find((b) => b.name === n || b.name === n.replace(/\./g, ""));
  const neck = ["Neck1", "Neck2", "Neck3", "Head"].map(byName).filter((b): b is THREE.Object3D => !!b);
  const ears = ["Ear1.L", "Ear1.R"].map(byName).filter((b): b is THREE.Object3D => !!b);
  const rest: [THREE.Object3D, THREE.Quaternion][] = [...neck, ...ears].map((b) => [b, b.quaternion.clone()]);
  return { root, mixer, acts, eyes, head, seat: { bone: spine, local: boneLocal(spine, seatP) }, sack, k, neck, ears, rest };
};

/** the 3D horses of one canvas (World): built from the loaded GLB, posed every frame from the scenes' horseCue()s.
 *  Coins-like contract: add `group` to the world root once, call update(fr) every frame AFTER the scenes staged. */
export class HorseRig {
  readonly group = new THREE.Group();
  private gltf: GLTF | null = horseG;
  /** one pool of built horses per look (coat + saddle cloth) */
  private inst = new Map<string, HorseInst[]>();
  constructor() { if (this.gltf) RIGS++; }
  private get(c: HorseCue, i: number) {
    const coat = c.coat ?? "grey", cloth = c.cloth ?? HORSE.cloth, key = `${coat}|${cloth}`;
    let l = this.inst.get(key);
    if (!l) { l = []; this.inst.set(key, l); }
    while (l.length <= i) { const h = buildHorse(this.gltf!, coat, cloth); l.push(h); this.group.add(h.root); }
    return l[i];
  }
  update(fr: SetFrame) {
    const cues = this.gltf ? CUES.get(fr.out) ?? [] : [];
    const used = new Map<string, number>();
    for (const c of cues) { const key = `${c.coat ?? "grey"}|${c.cloth ?? HORSE.cloth}`, i = used.get(key) ?? 0; used.set(key, i + 1); this.pose(this.get(c, i), c, fr); }
    for (const [key, l] of this.inst) for (let i = used.get(key) ?? 0; i < l.length; i++) l[i].root.visible = false;
  }
  private pose(h: HorseInst, c: HorseCue, fr: SetFrame) {
    const cam = fr.info, s = c.s ?? 1;
    h.root.visible = true;
    h.root.position.set(...c.p); h.root.rotation.set(0, c.yaw, 0); h.root.scale.setScalar(s);
    // deterministic clips: weights for this frame, then mixer.setTime (no clock, no carried state)
    const gait = c.gait ?? "walk", cur = h.acts.get(gait) ?? h.acts.get("idle"), prev = c.from ? h.acts.get(c.from) : undefined, mx = clamp(c.mix ?? 1, 0, 1);
    for (const a of h.acts.values()) a.setEffectiveWeight(0);
    if (cur) cur.setEffectiveWeight(prev && prev !== cur ? mx : 1);
    if (prev && prev !== cur) prev.setEffectiveWeight(1 - mx);
    for (const [b, q0] of h.rest) b.quaternion.copy(q0);
    h.mixer.setTime(Math.max(0, c.t * (c.speed ?? 1)));
    h.sack.visible = !!c.sack;
    h.root.updateMatrixWorld(true);
    // the head turn, shared down the neck (each bone about the world up through its own root)
    const ht = clamp(c.headTurn ?? 0, -1.2, 1.2);
    if (Math.abs(ht) > 1e-3 && h.neck.length) {
      const base = h.neck[0].getWorldPosition(new THREE.Vector3()), tg = c.headAt ? new THREE.Vector3(...c.headAt) : cam.pos.clone();
      const fx = Math.sin(c.yaw), fz = Math.cos(c.yaw), dx = tg.x - base.x, dz = tg.z - base.z;
      const need = Math.atan2(fz * dx - fx * dz, fx * dx + fz * dz), ang = clamp(need, -rad(65), rad(65)) * ht;
      const share = [0.18, 0.24, 0.26, 0.32];
      h.neck.forEach((b, i) => turnBone(b, ang * (share[i] ?? 0.25), UP));
    }
    // ear flicks: about the head's side axis, the ear nearer the lens first
    const flicks = c.earFlick === undefined ? [] : Array.isArray(c.earFlick) ? c.earFlick : [c.earFlick];
    if (flicks.length && h.ears.length && h.head) {
      const hp = h.head.getWorldPosition(new THREE.Vector3()), np = (h.neck[h.neck.length - 2] ?? h.head).getWorldPosition(new THREE.Vector3());
      const side = new THREE.Vector3().subVectors(hp, np).normalize().cross(UP).normalize();
      const ears = [...h.ears].sort((a, b) => a.getWorldPosition(v3).distanceTo(cam.pos) - b.getWorldPosition(v4).distanceTo(cam.pos));
      ears.forEach((ear, j) => {
        let e = 0;
        for (const t0 of flicks) e += flickAt(c.t - t0 - j * 0.07);
        if (e) turnBone(ear, e * rad(52) * (j ? 0.75 : 1), side);
      });
    }
    // the cartoon eyes: one card per eye that faces the lens, a hair in front of the head, squashed by the turn
    const light = light2D(cam, false);
    for (const e of h.eyes) {
      const ew = e.bone.localToWorld(v3.copy(e.local)), n = v4.copy(e.dir).applyQuaternion(e.bone.getWorldQuaternion(new THREE.Quaternion())).normalize();
      const toCam = cam.pos.clone().sub(ew).normalize(), vis = n.dot(toCam);
      if (vis < 0.08) continue;
      const f = Math.sign(cam.right.dot(new THREE.Vector3(Math.sin(c.yaw), 0, Math.cos(c.yaw)))) || 1;
      const look = c.lookAt ? glanceTo(cam, [ew.x, ew.y, ew.z], c.lookAt) : c.look;
      const o: AnimalOpts & { f: number; lid: string } = { expr: c.expr ?? "calm", look: look === undefined ? undefined : q(look, 10), blink: q(c.blink ?? 0, 4), light, f, lid: LIDS[c.coat ?? "grey"] };
      const ek = clamp(c.eyeK ?? 1, 0.5, 3), card: [number, number, number, number] = [150, 130, 75, 65], pos = ew.addScaledVector(toCam, 0.05 * s * ek);
      const kk = kFor(cam, pos.x, pos.y, pos.z, card, 0.62 * s * ek);
      out(fr.out, {
        key: `horseEye|${o.expr}|${o.look}|${o.blink}|${f}|${light.toFixed(2)}|${o.lid}`, draw: (p) => horseEye(p, 75, 65, 44, o), yaw: Math.atan2(cam.pos.x - pos.x, cam.pos.z - pos.z), x: pos.x, y: pos.y, z: pos.z,
        scale: 0.62 * s * ek, card, size: [Math.ceil(card[0] * kk), Math.ceil(card[1] * kk), kk], sx: clamp(vis * 1.15, 0.45, 1), shadow: false, headV: 2,
      });
    }
    // the rider on the saddle
    if (c.rider) {
      const seat = h.seat.bone.localToWorld(v3.copy(h.seat.local)), dir: V3 = [Math.sin(c.yaw), 0, Math.cos(c.yaw)];
      const v = viewOf(cam, seat.x, seat.z, dir[0], dir[2]);
      const rp = riderPlace(cam, c, [seat.x, seat.y, seat.z], v.side, v.side && v.mirror, s, 0.2);
      if (rp) out(fr.out, rp);
    }
  }
}
const out = (st: Stage, p: Place) => { st.places.push(p); };
void lerp2; void rrect;

// =====================================================================================================================
// THE ELEPHANT (Pollilur mural pm_01b): the caparisoned war elephant, grey with a red / gold / green jhool and head
// cloth, gold anklets and tusk caps, a gold howdah on a cushion and the CRIMSON PARASOL with a gold fringe (an optional
// green canopy). Side view facing screen right (mirror for left), a 4-beat lateral walk (phase), ear flaps, trunk and
// tail swing, the cartoon eye (expr / look / blink). Two layers on the same card geometry: "body" (everything behind
// the riders) and "front" (the howdah's near wall): elephantCue() stages body, mahout, rider and front in depth order.
// =====================================================================================================================
export const ELE = {
  card: [1800, 2300, 820, 2260] as [number, number, number, number],
  /** design points: the howdah floor (a seated rider's feet), the mahout's seat on the neck, the parasol canopy */
  seat: [855, 952] as P2, neck: [1222, 1050] as P2, parasol: [775, 250] as P2,
  /** seconds per walk cycle (all four legs) and the ground speed (m/s) */
  walk: { period: 2.1, speed: 1.1 },
};
const EC = { body: "#958c8e", lite: "#aaa1a3", shade: "#665d64", dark: "#4b434a", tusk: "#f2ead6", nail: "#e6dcc4", freckle: "#c9a3a6",
  red: "#b8322b", redD: "#7a1d1b", gold: "#e3b03a", goldD: "#a8762a", green: "#2e7d5b", greenD: "#1e5a40", howdah: "#d9a441", plush: "#3c8c5a" };
const EG = 2260;
const SH_HOWDAH: [number, number, number] = [0.72, 0.6, 0.5];
const eleLeg = (p: Pen, x0: number, top: number, front: boolean, ph: number, off: number, near: boolean, k: Ink) => {
  const { sw, lift } = legPhase(ph, off);
  const fx = x0 + sw * 220, fy = EG - lift * 62, w = front ? 194 : 206;
  const kx = (x0 + fx) / 2 + (front ? 1 : -1) * lift * 36, ky = (top + fy) / 2 + 40;
  const col = near ? EC.body : mul(EC.body, [0.8, 0.78, 0.84]), sh = near ? EC.shade : mul(EC.shade, [0.82, 0.8, 0.86]);
  const pts = spline([[x0 - w / 2, top], [x0 + w / 2, top], [kx + w * 0.46, ky], [fx + w * 0.47, fy - 60], [fx + w * 0.52, fy], [fx - w * 0.52, fy], [fx - w * 0.47, fy - 60], [kx - w * 0.46, ky]], 4, true);
  fillInk(p, pts, col, sh, k, 12);
  for (const dy of [-16, 0, 16]) p.stroke(curve([kx - w * 0.3, ky + dy], [kx, ky + dy + 7], [kx + w * 0.3, ky + dy], 6), 3.4, mul(col, [0.8, 0.78, 0.84]));
  for (const t of [-0.3, 0, 0.3]) p.arc(fx + t * w + (front ? 10 : 4), fy - 6, 16, 13, 180, 360, 6, near ? EC.nail : mul(EC.nail, [0.84, 0.82, 0.86]));
  p.band([[fx - w * 0.5, fy - 112], [fx + w * 0.5, fy - 112]], near ? EC.gold : EC.goldD, 18, 3);
};
/** a tapered tube along a path (trunk, horns), width w0 at the start to w1 at the end */
const trunkShape = (path: P2[], w0: number, w1: number): P2[] => {
  const L2: P2[] = [], R2: P2[] = [];
  path.forEach((q0, i) => {
    const a = path[Math.max(0, i - 1)], b = path[Math.min(path.length - 1, i + 1)], dx = b[0] - a[0], dy = b[1] - a[1], l = Math.hypot(dx, dy) || 1;
    const w = (w0 + (w1 - w0) * (i / (path.length - 1))) / 2;
    L2.push([q0[0] - (dy / l) * w, q0[1] + (dx / l) * w]); R2.push([q0[0] + (dy / l) * w, q0[1] - (dx / l) * w]);
  });
  return [...L2, ...R2.reverse()];
};
const elephantSide = (p: Pen, o: AnimalOpts) => {
  const light = o.light ?? DEF_LIGHT, k: Ink = { light, th: thickAngle(light) }, ph = o.phase ?? 0, two = Math.PI * 2;
  const bob = -9 * Math.cos(2 * two * ph), ear = clamp(o.ear ?? 0.3, 0, 1), tr = clamp(o.trunk ?? 0, -1, 1);
  const B = (pts: P2[]) => pts.map(([x, y]) => [x, y + bob] as P2);
  if (o.layer === "front") { howdahFront(p, o, bob, k); return; }
  // far legs, tail, body
  eleLeg(p, 650, 1500 + bob, false, ph, 0.5, false, k);
  eleLeg(p, 1075, 1480 + bob, true, ph, 0.75, false, k);
  const tw = Math.sin((o.tail ?? 0) * two) * 32, tb: P2 = [445, 1205 + bob];
  const tp = curve(tb, [418 + tw * 0.3, 1450 + bob], [404 + tw, 1700 + bob], 12);
  p.stroke(tp, 30, INK); p.stroke(tp, 20, EC.body);
  const te = tp[tp.length - 1];
  p.poly(spline([[te[0] - 14, te[1] - 18], [te[0] + 14, te[1] - 18], [te[0] + 18, te[1] + 40], [te[0], te[1] + 58], [te[0] - 18, te[1] + 40]], 3, true), EC.dark, 7);
  const body = spline(B([[440, 1190], [500, 1090], [640, 1040], [800, 1032], [960, 1040], [1110, 1062], [1225, 1130], [1268, 1300], [1240, 1470], [1150, 1605], [980, 1648], [760, 1655], [560, 1632], [450, 1545], [415, 1380]]), 6, true);
  fillInk(p, body, EC.body, EC.shade, k, 13);
  p.clip(body, () => {
    for (const [x, y] of [[470, 1300], [490, 1420], [1180, 1480]] as P2[]) p.stroke(curve([x, y + bob], [x + 22, y + 30 + bob], [x + 12, y + 70 + bob], 6), 3.4, mul(EC.body, [0.8, 0.78, 0.84]));
    p.stroke(curve([560, 1610 + bob], [800, 1636 + bob], [1050, 1606 + bob], 10), 4, mul(EC.body, [0.84, 0.82, 0.88]));
  });
  // near legs (their tops under the cloth)
  eleLeg(p, 600, 1510 + bob, false, ph, 0, true, k);
  eleLeg(p, 1120, 1490 + bob, true, ph, 0.25, true, k);
  // the jhool: red with a broad gold border, green panels with gold rosettes, gold tassels at the hem
  const cap = spline(B([[520, 1050], [700, 1030], [900, 1033], [1080, 1048], [1188, 1082], [1176, 1300], [1152, 1562], [870, 1594], [600, 1588], [522, 1522], [500, 1300]]), 5, true);
  p.gradFill(cap, EC.red, EC.redD, light, 0.25);
  const hem = spline(B([[480, 1540], [600, 1570], [870, 1576], [1160, 1546]]), 6);
  p.clip(cap, () => {
    const pan = (x0: number, x1: number) => {
      const r = rrect(x0, 1150 + bob, x1, 1470 + bob, 26);
      p.gradFill(r, EC.green, EC.greenD, light, 0.3); p.poly(r, null, 5);
      p.poly(rrect(x0 + 16, 1166 + bob, x1 - 16, 1454 + bob, 18), null, 3);
      for (let i = 0; i < 2; i++) for (let j = 0; j < 3; j++) {
        const cx = x0 + (x1 - x0) * (0.3 + 0.4 * i), cy = 1220 + bob + j * 95;
        p.dot(cx, cy, 13, INK); p.dot(cx, cy, 10, EC.gold);
        for (let a = 0; a < 6; a++) p.dot(cx + Math.cos(a * 1.047) * 19, cy + Math.sin(a * 1.047) * 19, 5, EC.gold);
      }
    };
    pan(580, 830); pan(870, 1120);
    p.stroke(hem, 74, EC.gold);
    p.stroke(hem.map(([x, y]) => [x, y - 38] as P2), 6, EC.goldD);
    for (let i = 0; i < 14; i++) { const q0 = hem[Math.round((i / 13) * (hem.length - 1))]; p.poly([[q0[0] - 11, q0[1]], [q0[0], q0[1] - 14], [q0[0] + 11, q0[1]], [q0[0], q0[1] + 14]], EC.red, 0); }
    for (const x of [540, 1140]) p.stroke(B([[x, 1060], [x - 6, 1540]]), 60, EC.gold);
  });
  p.inkRing(cap, 12, k.th, 0.4);
  for (let i = 0; i < 12; i++) { const x = 545 + i * 54, y = 1590 + bob + 6 * Math.sin(i * 1.7); p.stroke([[x, y], [x, y + 40]], 5, EC.goldD); p.ell(x, y + 52, 11, 16, i % 2 ? EC.red : EC.gold, 4); }
  // the cushion and the howdah's back wall, the parasol behind the rider, an optional green canopy
  const cush = rrect(600, 968 + bob, 1104, 1048 + bob, 34);
  p.gradFill(cush, EC.red, EC.redD, light, 0.3); p.inkRing(cush, 9, k.th, 0.35);
  p.stroke(B([[612, 1026], [1094, 1026]]), 7, EC.gold);
  if (o.canopy) for (const x of [672, 1036]) p.band(B([[x, 1000], [x, 560]]), EC.goldD, 16, 4);
  const back = spline(B([[648, 1000], [646, 800], [700, 770], [760, 792], [855, 740], [950, 792], [1010, 770], [1062, 800], [1060, 1000]]), 4, true);
  p.gradFill(back, EC.howdah, mul(EC.howdah, SH_HOWDAH), light, 0.3);
  p.clip(back, () => {
    p.gradFill(spline(B([[680, 1000], [680, 820], [730, 805], [855, 776], [980, 805], [1030, 820], [1030, 1000]]), 4, true), EC.plush, EC.greenD, light, 0.3);
    for (let i = 0; i < 9; i++) p.dot(700 + i * 40, 840 + bob, 6, EC.gold);
  });
  p.inkRing(back, 10, k.th, 0.35);
  if (o.parasol !== false) {
    const top: P2 = [ELE.parasol[0], ELE.parasol[1] + bob];
    p.band([[712, 990 + bob], top], "#9a2a2a", 20, 4);
    for (const t of [0.25, 0.5, 0.75]) { const q0 = lerp2([712, 990 + bob], top, t); p.dot(q0[0], q0[1], 15, INK); p.dot(q0[0], q0[1], 11, GOLD); }
    drawCanopy(p, top[0], top[1], 310, 2.6, { light });
  }
  if (o.canopy) {
    const roof = spline(B([[600, 600], [700, 520], [855, 492], [1010, 520], [1110, 600], [1086, 618], [855, 604], [624, 618]]), 5, true);
    p.gradFill(roof, EC.plush, EC.greenD, light, 0.3);
    p.clip(roof, () => { for (let i = 0; i < 9; i++) p.stroke(B([[855, 492], [612 + i * 61, 615]]), 3, EC.greenD); });
    p.inkRing(roof, 10, k.th, 0.35);
    for (let i = 0; i < 12; i++) p.ell(620 + i * 43, 624 + bob, 20, 14, EC.gold, 4, 0, 180);
    p.ell(855, 482 + bob, 16, 14, EC.gold, 4);
  }
  // the head nods about the neck: the trunk, the head with its cloth, the ear, the mouth, the tusk, the eye
  const nod = rad(1.6 * Math.cos(2 * two * ph + 1)), piv: P2 = [1220, 1150 + bob], HS = 1.17;
  const N = (pts: P2[]) => pts.map(([x, y]) => { const X = (x - piv[0]) * HS, Y = (y + bob - piv[1]) * HS; return [piv[0] + X * Math.cos(nod) - Y * Math.sin(nod), piv[1] + X * Math.sin(nod) + Y * Math.cos(nod)] as P2; });
  const trunkPath = N(spline([[1470, 1262], [1500 + 18 * tr, 1470], [1492 + 40 * tr, 1690], [1512 + 54 * tr, 1880], [1552 + 54 * tr, 1990], [1596 + 44 * tr, 1972]], 8));
  const trunk = trunkShape(trunkPath, 170, 62);
  fillInk(p, trunk, EC.body, EC.shade, k, 12);
  p.clip(trunk, () => {
    for (let i = 4; i < trunkPath.length - 3; i += 3) {
      const a = trunkPath[i - 1], b = trunkPath[i + 1], q0 = trunkPath[i], dx = b[0] - a[0], dy = b[1] - a[1], l = Math.hypot(dx, dy) || 1, nx = -dy / l, ny = dx / l, h = 70 * (1 - i / trunkPath.length) + 26;
      p.stroke([[q0[0] - nx * h, q0[1] - ny * h], [q0[0] + nx * h * 0.5, q0[1] + ny * h * 0.5]], 3.4, mul(EC.body, [0.8, 0.78, 0.84]));
    }
  });
  const head = N(spline([[1222, 1080], [1268, 962], [1360, 905], [1442, 900], [1506, 950], [1536, 1052], [1530, 1172], [1500, 1270], [1440, 1345], [1352, 1384], [1265, 1342], [1214, 1240]], 6, true));
  fillInk(p, head, EC.body, EC.shade, k, 13);
  const cloth = N(spline([[1336, 918], [1446, 896], [1512, 952], [1540, 1060], [1530, 1170], [1500, 1262], [1462, 1212], [1470, 1100], [1440, 1000], [1380, 950]], 4, true));
  p.gradFill(cloth, EC.red, EC.redD, light, 0.3);
  p.clip(cloth, () => {
    p.stroke(N(spline([[1336, 918], [1446, 896], [1512, 952], [1540, 1060], [1530, 1170], [1500, 1262]], 6)), 30, EC.gold);
    for (const [x, y] of [[1470, 990], [1494, 1080], [1490, 1170]] as P2[]) { const q0 = N([[x, y]])[0]; p.dot(q0[0], q0[1], 14, INK); p.dot(q0[0], q0[1], 10, EC.gold); }
  });
  p.inkRing(cloth, 8, k.th, 0.35);
  const pend = N([[1486, 1262]])[0];
  p.stroke([pend, [pend[0] + 4, pend[1] + 54]], 5, EC.goldD); p.ell(pend[0] + 4, pend[1] + 66, 12, 15, EC.gold, 4);
  const earRoot: P2 = [1236, 1100], ea = -rad(9) * ear;
  const earPts = N(spline([[1250, 1030], [1332, 1000], [1388, 1064], [1384, 1180], [1344, 1290], [1272, 1336], [1226, 1258], [1224, 1104]], 5, true)
    .map(([x, y]) => { const X = x - earRoot[0], Y = y - earRoot[1]; return [earRoot[0] + X * Math.cos(ea) - Y * Math.sin(ea), earRoot[1] + X * Math.sin(ea) + Y * Math.cos(ea)] as P2; }));
  fillInk(p, earPts, EC.lite, EC.shade, k, 11);
  p.clip(earPts, () => {
    for (let i = 0; i < 9; i++) { const q0 = N([[1300 + ((i * 37) % 80), 1220 + ((i * 53) % 90)]])[0]; p.dot(q0[0], q0[1], 7 + (i % 3) * 2, EC.freckle); }
    p.stroke(N(curve([1262, 1060], [1300, 1160], [1272, 1290], 8)), 4, mul(EC.body, [0.8, 0.78, 0.84]));
  });
  const mouth = N([[1404, 1360], [1428, 1378], [1452, 1366]]);
  p.stroke(curve(mouth[0], mouth[1], mouth[2], 6), 7);
  const tusk = N(spline([[1418, 1336], [1468, 1330], [1556, 1352], [1628, 1322], [1612, 1360], [1546, 1392], [1452, 1380], [1414, 1366]], 4, true));
  fillInk(p, tusk, EC.tusk, "#cbbfa4", k, 8);
  p.band(N([[1560, 1340], [1556, 1392]]), EC.gold, 14, 3);
  p.poly(N([[1600, 1324], [1630, 1320], [1620, 1352]]), EC.gold, 4);
  const ec = N([[1420, 1092]])[0];
  horseEye(p, ec[0], ec[1], 27, { ...o, f: 1, lid: EC.body });
};
/** the howdah's near wall (the "front" layer): a gold panel with three cusped niches, studs, the rail, the corner
 *  posts with finials; the near canopy posts */
const howdahFront = (p: Pen, o: AnimalOpts, bob: number, k: Ink) => {
  // the near wall dips in the middle (an ornate curved front) so the rider's hands and lap show above it
  const light = k.light, B = (pts: P2[]) => pts.map(([x, y]) => [x, y + bob] as P2);
  const topY = (x: number) => 900 + 54 * Math.sin(Math.PI * Math.min(1, Math.max(0, (x - 640) / 430)));
  const edge: P2[] = [];
  for (let i = 0; i <= 16; i++) { const x = 640 + (430 * i) / 16; edge.push([x, topY(x)]); }
  const wall = B([[640, 1012], ...edge, [1070, 1012]]);
  p.gradFill(wall, EC.howdah, mul(EC.howdah, SH_HOWDAH), light, 0.3);
  p.clip(wall, () => {
    for (let i = 0; i < 3; i++) {
      const x0 = 682 + i * 132, t0 = Math.max(topY(x0), topY(x0 + 104)) + 14;
      const niche = spline(B([[x0, 1000], [x0, t0 + 22], [x0 + 18, t0 + 8], [x0 + 52, t0], [x0 + 86, t0 + 8], [x0 + 104, t0 + 22], [x0 + 104, 1000]]), 4, true);
      p.gradFill(niche, EC.red, EC.redD, light, 0.3); p.poly(niche, null, 5);
      p.dot(x0 + 52, (t0 + 1000) / 2 + 6 + bob, 8, EC.gold);
    }
    for (let i = 0; i < 12; i++) p.dot(656 + i * 37, 1000 + bob, 4.5, EC.goldD);
  });
  p.inkRing(wall, 10, k.th, 0.35);
  p.band(spline(B(edge.map(([x, y]) => [x, y - 4] as P2)), 4), EC.gold, 20, 5, "round");
  for (const x of [640, 1070]) {
    p.band(B([[x, 1012], [x, 856]]), EC.howdah, 20, 4);
    const f0: P2 = [x, 844 + bob];
    p.ell(f0[0], f0[1], 15, 15, EC.gold, 4);
    p.poly([[f0[0] - 6, f0[1] - 10], [f0[0], f0[1] - 34], [f0[0] + 6, f0[1] - 10]], EC.gold, 3);
  }
  if (o.canopy) for (const x of [700, 1012]) p.band(B([[x, topY(x)], [x, 600]]), EC.howdah, 16, 4);
};
registerAnimal("elephant", { card: ELE.card, draw: (p, o) => elephantSide(p, o) });

/** one frame's order for the elephant (scenes: elephantCue). Times are story seconds; nothing carries over frames. */
export type ElephantCue = {
  /** feet on the ground at p (world, m), heading yaw (rad, 0 = toward +z, PI/2 = toward +x) */
  p: V3; yaw: number;
  /** story seconds (walk phase, ear flaps, trunk and tail swing) */
  t: number;
  gait?: "walk" | "idle"; speed?: number;
  /** the cartoon eye */
  expr?: "calm" | "sideEye" | "shock" | "smug" | "sleepy"; look?: number; lookAt?: V3; blink?: number;
  /** the rider in the howdah, facing the lens (Hyder: mode "cross" by default; his acting in riderFo) */
  rider?: { i: number; o: Outfit; okey: string }; riderFo?: FrontOpts;
  /** the mahout astride the neck (mode "ride"; acting in mahoutFo) */
  mahout?: { i: number; o: Outfit; okey: string }; mahoutFo?: FrontOpts;
  /** the crimson parasol (default on), the green canopy (default off) */
  parasol?: boolean; canopy?: boolean;
  /** size multiplier (1 = about 2.6 m at the shoulder) */
  s?: number;
};
/** stage the elephant for this frame: the body card, the mahout, the rider, the howdah's near wall (in that depth
 *  order toward the lens: the near wall is the body card scaled about the camera, so it lines up exactly). Returns the
 *  placed cards (body, rider, mahout) for handWorld / cardEyeWorld. SIDE VIEW ONLY: keep the camera within ~55 deg of
 *  the elephant's flank. */
export const elephantCue = (out: Stage, cam: CamInfo, c: ElephantCue): { body: Place; rider?: Place; mahout?: Place } => {
  const A = ANIMALS.elephant, s = c.s ?? 1, [x, y, z] = c.p, two = Math.PI * 2;
  const dir: V3 = [Math.sin(c.yaw), 0, Math.cos(c.yaw)], v = viewOf(cam, x, z, dir[0], dir[2]), mirror = v.mirror;
  const walking = (c.gait ?? "walk") === "walk", t = c.t;
  const phase = walking ? q((((t * (c.speed ?? 1)) / ELE.walk.period) % 1 + 1) % 1, 36) : 0;
  const ear = q(0.5 + 0.5 * Math.sin((t * two) / 3.1), 10), trunk = q(Math.sin((t * two) / 2.6) * (walking ? 0.7 : 0.45), 10), tail = q(((t / 1.9) % 1 + 1) % 1, 12);
  const look = c.lookAt ? glanceTo(cam, c.p, c.lookAt) * (mirror ? -1 : 1) : c.look, light = light2D(cam, mirror);
  const o: AnimalOpts = { view: "side", phase, look: look === undefined ? undefined : q(look, 10), blink: q(c.blink ?? 0, 4), expr: c.expr ?? "calm", light, ear, trunk, tail, parasol: c.parasol ?? true, canopy: !!c.canopy, layer: "body" };
  const key = `ele|${o.phase}|${o.look}|${o.blink}|${o.expr}|${ear}|${trunk}|${tail}|${o.parasol ? 1 : 0}${o.canopy ? 1 : 0}|${light.toFixed(2)}`;
  const kk = kFor(cam, x, y, z, A.card, s), size: [number, number, number] = [Math.ceil(A.card[0] * kk), Math.ceil(A.card[1] * kk), kk];
  const body: Place = { key, draw: (p) => A.draw(p, o), x, y, z, scale: s, mirror, card: A.card, size, headV: 2 };
  out.places.push(body);
  blob(out, x, y, z, 2.9 * s);
  const bob = -9 * Math.cos(2 * two * phase), toCam = new THREE.Vector3(cam.pos.x - x, 0, cam.pos.z - z).normalize();
  const push = (pt: V3, m: number): V3 => [pt[0] + toCam.x * m * s, pt[1], pt[2] + toCam.z * m * s];
  const res: { body: Place; rider?: Place; mahout?: Place } = { body };
  if (c.mahout) {
    const seat = push(cardPoint(cam, body, ELE.neck[0], ELE.neck[1] + bob, A.card[2], A.card[3]), 0.42);
    const rp = riderPlace(cam, { p: c.p, yaw: c.yaw, t, rider: c.mahout, riderFo: { mode: "ride", pose: "ride", expr: "neutral", ...(c.mahoutFo ?? {}) } }, seat, false, false, s, 0);
    if (rp) { out.places.push(rp); res.mahout = rp; }
  }
  if (c.rider) {
    const floor = push(cardPoint(cam, body, ELE.seat[0], ELE.seat[1] + bob, A.card[2], A.card[3]), 0.2), who = c.rider;
    const d = cam.pos.distanceTo(new THREE.Vector3(floor[0], floor[1] + 0.9 * s, floor[2])) / s, [w, h, kt] = tier(d);
    const fo: FrontOpts = { mode: "cross", expr: "deadpan", ...(c.riderFo ?? {}), light: light2D(cam, false), seed: (who.i % 7) + 1 };
    const rp: Place = { key: `howdah|${who.okey}|${fkey(fo)}`, draw: (p) => bodyFront(p, who.o, fo), x: floor[0], y: floor[1], z: floor[2], scale: s, size: [w, h, kt], headV: headVOf(who.o, fo), fo, o: who.o, seed: (who.i % 7) + 1 };
    out.places.push(rp); res.rider = rp;
  }
  // the howdah's near wall: the body card scaled about the camera so it projects exactly over the body card
  const P0 = new THREE.Vector3(x, y, z), dist = cam.pos.distanceTo(P0), m = Math.max(0.2, (dist - 0.62 * s) / dist);
  const Fp = cam.pos.clone().add(P0.clone().sub(cam.pos).multiplyScalar(m));
  const of: AnimalOpts = { ...o, layer: "front" };
  out.places.push({ key: `eleFront|${o.phase}|${o.canopy ? 1 : 0}|${light.toFixed(2)}`, draw: (p) => A.draw(p, of), x: Fp.x, y: Fp.y, z: Fp.z, scale: s * m, mirror, card: A.card, size, headV: 2, shadow: false });
  return res;
};

// =====================================================================================================================
// THE WHITE KANGAYAM BULLOCK (the tumbrils' and carts' draught animals): grey-white with a big grey hump and dewlap,
// lyre horns with brass caps, an optional yoke and a black blanket (the mural's white bullock); side view facing
// screen right with a 4-beat walk. bullockCue() stages it.
// =====================================================================================================================
export const BULL = { card: [1300, 1000, 620, 975] as [number, number, number, number], walk: { period: 1.3, speed: 1.0 } };
const BC = { coat: "#e2ded6", lite: "#f0ede8", shade: "#b6b0aa", hump: "#a6a097", humpSh: "#7e7870", points: "#6a6466", horn: "#4a4448", hoof: "#2e2a2c", muzzle: "#4a4446" };
const bullockSide = (p: Pen, o: AnimalOpts) => {
  const light = o.light ?? DEF_LIGHT, k: Ink = { light, th: thickAngle(light) }, ph = o.phase ?? 0, two = Math.PI * 2;
  const bob = -5 * Math.cos(2 * two * ph), B = (pts: P2[]) => pts.map(([x, y]) => [x, y + bob] as P2);
  const leg = (x0: number, top: number, front: boolean, off: number, near: boolean) => {
    const { sw, lift } = legPhase(ph, off), fx = x0 + sw * 120, fy = 975 - lift * 46;
    const kx = (x0 + fx) / 2 + (front ? 1 : -1) * lift * 22, ky = (top + bob + fy) / 2 + (front ? 0 : -10);
    const col = near ? BC.coat : mul(BC.coat, [0.8, 0.78, 0.84]), w = front ? 48 : 56;
    const pts = spline([[x0 - w / 2, top + bob], [x0 + w / 2, top + bob], [kx + w * 0.34, ky], [fx + w * 0.22, fy - 40], [fx - w * 0.22, fy - 40], [kx - w * 0.38, ky]], 4, true);
    fillInk(p, pts, col, mul(col, [0.76, 0.74, 0.82]), k, 9);
    fillInk(p, [[fx - w * 0.26, fy - 42], [fx + w * 0.3, fy - 42], [fx + w * 0.36, fy], [fx - w * 0.3, fy]], BC.hoof, "#151214", k, 6);
  };
  leg(452, 690, false, 0.5, false); leg(838, 690, true, 0.75, false);
  const tw = Math.sin((o.tail ?? 0) * two) * 18, tp = curve([338, 535 + bob], [316 + tw * 0.3, 680 + bob], [312 + tw, 830 + bob], 10);
  p.stroke(tp, 15, INK); p.stroke(tp, 8, BC.coat);
  const te = tp[tp.length - 1];
  p.poly(spline([[te[0] - 9, te[1] - 10], [te[0] + 9, te[1] - 10], [te[0] + 11, te[1] + 30], [te[0] - 11, te[1] + 30]], 3, true), BC.points, 5);
  const body = spline(B([[340, 530], [430, 478], [600, 486], [760, 478], [866, 520], [892, 620], [858, 722], [700, 764], [480, 764], [360, 724], [322, 622]]), 6, true);
  p.gradFill(body, BC.coat, BC.shade, light, 0.25);
  p.clip(body, () => { p.gradFill(B([[760, 400], [1000, 400], [1000, 760], [720, 760]]), BC.hump, BC.humpSh, light, 0.4); });
  p.inkRing(body, 11, k.th, 0.42);
  if (o.blanket) {
    const bl = spline(B([[540, 482], [720, 478], [790, 520], [780, 690], [560, 696], [520, 600]]), 4, true);
    p.gradFill(bl, o.blanket, mix(o.blanket, INK, 0.4), light, 0.3);
    p.clip(bl, () => p.stroke(B([[520, 684], [800, 678]]), 18, "#b3302e"));
    p.inkRing(bl, 9, k.th, 0.4);
    for (let i = 0; i < 9; i++) p.stroke(B([[560 + i * 26, 694], [560 + i * 26, 714]]), 4, "#b3302e");
  }
  leg(418, 700, false, 0, true); leg(806, 700, true, 0.25, true);
  // the hump, the dewlap, neck and head (nodding with the walk)
  const hump = spline(B([[752, 486], [784, 404], [842, 388], [884, 436], [878, 520], [800, 526]]), 5, true);
  fillInk(p, hump, BC.hump, BC.humpSh, k, 10);
  const dew = spline(B([[870, 600], [946, 640], [992, 704], [962, 738], [904, 706], [862, 668]]), 4, true);
  fillInk(p, dew, BC.coat, BC.shade, k, 9);
  const nod = rad(2 * Math.cos(2 * two * ph + 1)), piv: P2 = [880, 520 + bob];
  const N = (pts: P2[]) => pts.map(([x, y]) => { const X = x - piv[0], Y = y + bob - piv[1]; return [piv[0] + X * Math.cos(nod) - Y * Math.sin(nod), piv[1] + X * Math.sin(nod) + Y * Math.cos(nod)] as P2; });
  const neck = N(spline([[846, 470], [940, 478], [1008, 512], [1022, 590], [950, 640], [870, 628]], 5, true));
  fillInk(p, neck, BC.coat, BC.shade, k, 10);
  // the lyre horns rising from the poll and sweeping back, the far one behind, brass caps
  for (const far of [true, false]) {
    const ox = far ? -34 : 0, col = far ? mul(BC.horn, [0.78, 0.76, 0.82]) : BC.horn;
    const hp = N(curve([1018 + ox, 494], [1012 + ox, 420], [972 + ox, 352], 12)), sh = trunkShape(hp, 26, 9);
    fillInk(p, sh, col, mix(col, INK, 0.4), k, 6);
    const tip = hp[hp.length - 1];
    p.ell(tip[0], tip[1], 8, 10, "#d9b45a", 3);
  }
  // the ear stands out sideways behind the poll (pink inside)
  const earB = N(spline([[1004, 512], [960, 494], [912, 504], [930, 524], [998, 532]], 4, true));
  fillInk(p, earB, BC.coat, BC.shade, k, 8);
  p.poly(N(spline([[996, 516], [958, 504], [930, 510], [952, 520], [994, 524]], 3, true)), "#d9b1b0", 0);
  // the long face sloping down to a dark muzzle
  const head = N(spline([[994, 496], [1046, 492], [1086, 540], [1126, 640], [1138, 694], [1106, 720], [1064, 706], [1010, 620], [986, 552]], 6, true));
  p.gradFill(head, BC.coat, BC.shade, light, 0.25);
  p.clip(head, () => { p.poly(N([[1078, 642], [1160, 630], [1160, 760], [1046, 760]]), BC.muzzle, 0); p.stroke(N(curve([1030, 520], [1062, 560], [1090, 620], 6)), 3, mul(BC.coat, [0.86, 0.84, 0.9])); });
  p.inkRing(head, 11, k.th, 0.42);
  const nos = N([[1120, 670]])[0]; p.ell(nos[0], nos[1], 7, 5, "#2a2426", 0);
  p.stroke(N(curve([1072, 704], [1092, 712], [1112, 706], 5)), 4);
  if (o.yoke) {
    const y0 = N([[912, 470]])[0];
    p.poly([[y0[0] - 26, y0[1] - 18], [y0[0] + 26, y0[1] - 18], [y0[0] + 22, y0[1] + 8], [y0[0] - 22, y0[1] + 8]], "#8a5a34", 6);
    p.ell(y0[0], y0[1] - 6, 16, 16, "#6e4628", 5);
    p.stroke(N(curve([1050, 560], [1010, 600], [960, 640], 6)), 4, "#b08a55");
  }
  const ec = N([[1040, 552]])[0];
  horseEye(p, ec[0], ec[1], 20, { ...o, f: 1, lid: BC.coat });
};
registerAnimal("bullock", { card: BULL.card, draw: (p, o) => bullockSide(p, o) });
export type BullockCue = { p: V3; yaw: number; t: number; gait?: "walk" | "idle"; speed?: number; yoke?: boolean; blanket?: string;
  expr?: "calm" | "sideEye" | "shock" | "smug" | "sleepy"; look?: number; blink?: number; s?: number };
/** stage one bullock (a side-view card + its contact shadow); returns the card */
export const bullockCue = (out: Stage, cam: CamInfo, c: BullockCue): Place => {
  const A = ANIMALS.bullock, s = c.s ?? 1, [x, y, z] = c.p;
  const dir: V3 = [Math.sin(c.yaw), 0, Math.cos(c.yaw)], v = viewOf(cam, x, z, dir[0], dir[2]), mirror = v.mirror;
  const walking = (c.gait ?? "walk") === "walk";
  const phase = walking ? q((((c.t * (c.speed ?? 1)) / BULL.walk.period) % 1 + 1) % 1, 24) : 0, tail = q(((c.t / 1.5) % 1 + 1) % 1, 10);
  const light = light2D(cam, mirror);
  const o: AnimalOpts = { view: "side", phase, look: c.look === undefined ? undefined : q(c.look, 10), blink: q(c.blink ?? 0, 4), expr: c.expr ?? "calm", light, tail, yoke: !!c.yoke, blanket: c.blanket };
  const kk = kFor(cam, x, y, z, A.card, s);
  const pl: Place = { key: `bull|${o.phase}|${o.look}|${o.blink}|${o.expr}|${tail}|${o.yoke ? 1 : 0}|${o.blanket ?? ""}|${light.toFixed(2)}`, draw: (p) => A.draw(p, o), x, y, z, scale: s, mirror,
    card: A.card, size: [Math.ceil(A.card[0] * kk), Math.ceil(A.card[1] * kk), kk], headV: 2 };
  out.places.push(pl);
  blob(out, x, y, z, 1.7 * s);
  return pl;
};

// =====================================================================================================================
// THE CAT ("Birbal's Khichdi", the running gag of VISUAL_PLAN §1): a lean, long-legged street tabby sitting upright,
// three-quarter view facing screen right (mirror the card to face left), its head tipped back to stare up at the pot.
// It never gives up. Acting: the head tips back (up), turns to the lens (turn: the one long offended look, with expr
// "offended" and look = the pupils' side glance), ears twitch (ear) and go flat (flat), the tail tip flicks (tail), it
// blinks. A second coat for today ("ginger"; "pied" is spare). catCue() stages it with a living idle. Big head, big
// ears and a ringed tail, so the silhouette reads at 15 % of the frame width.
// =====================================================================================================================
export type CatCoat = "tabby" | "ginger" | "pied";
export const CAT = { card: [700, 720, 330, 682] as [number, number, number, number],
  /** the drawn cat is 612 design units tall (ear tips to paws); h = its default height in metres */
  tall: 612, h: 0.44 };
const CATC: Record<CatCoat, { base: string; lite: string; stripe: string; ear: string; eye: string; nose: string }> = {
  tabby: { base: "#a8957c", lite: "#efe3cf", stripe: "#4d413c", ear: "#dba9a2", eye: "#d6e37a", nose: "#d98a8a" },
  ginger: { base: "#e0923f", lite: "#f9f0e1", stripe: "#a9591f", ear: "#ebb3a8", eye: "#c9e58c", nose: "#d98a8a" },
  pied: { base: "#3d3742", lite: "#f6f2ea", stripe: "#241f2a", ear: "#dba9a2", eye: "#f2d362", nose: "#4a3c44" },
};
const catSit = (p: Pen, o: AnimalOpts) => {
  const light = o.light ?? DEF_LIGHT, k: Ink = { light, th: thickAngle(light) }, C = CATC[o.cat ?? "tabby"], G = 632;
  const up = clamp(o.up ?? 0.85, 0, 1), turn = clamp(o.turn ?? 0, 0, 1), flat = clamp(o.flat ?? 0, 0, 1), tw = clamp(o.ear ?? 0, 0, 1), fl = clamp(o.tail ?? 0, -1, 1);
  const sh = (c: string) => mul(c, [0.76, 0.72, 0.82]), far = (c: string) => mul(c, [0.82, 0.8, 0.86]), pied = (o.cat ?? "tabby") === "pied";
  // ---- the tail: along the ground behind, the last third lifts and flicks ----
  const tip: P2 = [30 + 10 * fl, G - 40 - 74 * Math.max(0, fl) + 12 * Math.min(0, fl)];
  const tail = spline([[214, G - 44], [150, G - 20], [92, G - 22], [56, G - 30 - 22 * Math.max(0, fl)], tip], 6), ts = trunkShape(tail, 34, 20);
  fillInk(p, ts, C.base, sh(C.base), k, 9);
  p.clip(ts, () => {
    for (const t of [0.22, 0.4, 0.58, 0.76]) { const i = Math.round(t * (tail.length - 1)), a = tail[Math.max(0, i - 1)], b = tail[Math.min(tail.length - 1, i + 1)], dx = b[0] - a[0], dy = b[1] - a[1], l = Math.hypot(dx, dy) || 1, q0 = tail[i]; p.stroke([[q0[0] - (dy / l) * 30, q0[1] + (dx / l) * 30], [q0[0] + (dy / l) * 30, q0[1] - (dx / l) * 30]], 11, C.stripe); }
    p.dot(tip[0], tip[1], 22, C.stripe);
  });
  p.inkRing(ts, 9, k.th, 0.42);
  // ---- the far front leg ----
  const legF = spline([[378, 430], [418, 436], [426, G - 30], [440, G - 5], [394, G - 3], [390, G - 34]], 4, true);
  fillInk(p, legF, far(C.base), sh(far(C.base)), k, 8);
  // ---- body: a narrow pear, the back curving down to the haunch ----
  const body = spline([[322, 262], [254, 316], [198, 424], [184, 536], [218, G - 6], [336, G - 2], [404, G - 34], [410, 470], [394, 362], [370, 276]], 6, true);
  p.gradFill(body, C.base, sh(C.base), light, 0.25);
  p.clip(body, () => {
    p.poly(spline([[366, 292], [426, 380], [430, G], [338, G], [356, 486], [344, 362]], 5, true), C.lite, 0);
    if (!pied) for (const [x0, y0, x1, y1] of [[236, 326, 290, 356], [208, 388, 270, 410], [192, 448, 256, 462], [186, 508, 246, 514]] as [number, number, number, number][])
      p.stroke(curve([x0 - 34, y0 - 8], [(x0 + x1) / 2, (y0 + y1) / 2 - 9], [x1, y1], 8), 13, C.stripe);
    else p.poly(spline([[180, 300], [330, 250], [352, 330], [300, 420], [250, 520], [170, 560]], 4, true), C.base, 0);
  });
  p.inkRing(body, 10, k.th, 0.42);
  // ---- the haunch and the hind paw ----
  const haunch = spline([[194, 474], [240, 430], [300, 452], [324, 532], [306, G - 8], [218, G - 5], [184, 562]], 5, true);
  p.gradFill(haunch, C.base, sh(C.base), light, 0.25);
  if (!pied) p.clip(haunch, () => { for (const d of [0, 34]) p.stroke(curve([212 + d, 462 + d * 0.5], [262 + d, 470 + d], [276 + d * 0.6, 540 + d], 8), 12, C.stripe); });
  p.inkRing(haunch, 9, k.th, 0.42);
  const paw = ellPts(322, G - 14, 42, 15);
  fillInk(p, paw, C.lite, sh(C.lite), k, 7);
  // ---- the near front leg, a pale paw ----
  const legN = spline([[340, 404], [386, 404], [394, G - 30], [408, G - 5], [358, G - 3], [352, G - 34]], 4, true);
  p.gradFill(legN, C.base, sh(C.base), light, 0.25);
  p.clip(legN, () => { p.poly([[300, G - 44], [460, G - 44], [460, G + 10], [300, G + 10]], C.lite, 0); if (!pied) for (const y of [470, 520]) p.stroke([[330, y], [400, y - 8]], 10, C.stripe); });
  p.inkRing(legN, 8, k.th, 0.42);
  for (const dx of [-10, 6]) p.stroke([[382 + dx, G - 16], [382 + dx, G - 4]], 3.4, INK);
  // ---- the head: tips back about the neck, turns to the lens ----
  const tilt = rad(-38 * up * (1 - 0.86 * turn) - 3), pv: P2 = [338, 270], hx = 348, hy = 176, fx = 36 * (1 - turn);
  const Rh = (pts: P2[]) => pts.map(([x, y]) => { const X = x - pv[0], Y = y - pv[1]; return [pv[0] + X * Math.cos(tilt) - Y * Math.sin(tilt), pv[1] + X * Math.sin(tilt) + Y * Math.cos(tilt)] as P2; });
  // ears (behind the head): big triangles; a twitch turns the near one, flat lays both out sideways
  for (const sd of [-1, 1]) {
    const bx = hx + sd * 62 + fx * 0.25, by = hy - 62, ang = rad(sd * (12 + 62 * flat) + (sd > 0 ? 22 * tw : -8 * tw)), hgt = 86 * (1 - 0.22 * flat);
    const E = (pts: P2[]) => Rh(pts.map(([x, y]) => { const X = x - bx, Y = y - by; return [bx + X * Math.cos(ang) - Y * Math.sin(ang), by + X * Math.sin(ang) + Y * Math.cos(ang)] as P2; }));
    const ear = E(spline([[bx - 38, by + 14], [bx - 8, by - hgt * 0.7], [bx + 2, by - hgt], [bx + 14, by - hgt * 0.66], [bx + 38, by + 14]], 4));
    fillInk(p, ear, sd < 0 ? far(C.base) : C.base, sh(C.base), k, 9);
    p.poly(E([[bx - 18, by + 6], [bx + 1, by - hgt * 0.7], [bx + 20, by + 6]]), C.ear, 0);
  }
  const head = Rh(spline([[hx, hy - 86], [hx + 72, hy - 64], [hx + 108, hy - 6], [hx + 100, hy + 44], [hx + 44, hy + 78], [hx, hy + 84], [hx - 44, hy + 78], [hx - 100, hy + 44], [hx - 108, hy - 6], [hx - 72, hy - 64]], 6, true));
  p.gradFill(head, C.base, sh(C.base), light, 0.3);
  const ex = [hx + fx - 40, hx + fx + 40], ey = hy - 6, sq = [1, 1 - 0.22 * (1 - turn)], expr = o.expr ?? "calm";
  const lid0 = expr === "offended" ? 0.5 : expr === "sleepy" ? 0.72 : expr === "shock" ? 0 : 0.14, lid = Math.max(lid0, clamp(o.blink ?? 0, 0, 1));
  p.clip(head, () => {
    // the pale muzzle and chin, the tabby's forehead and cheek stripes
    p.poly(Rh(ellPts(hx + fx, hy + 44, 58, 44)), C.lite, 0);
    if (pied) p.poly(Rh([[hx + fx - 16, hy - 100], [hx + fx + 16, hy - 100], [hx + fx + 30, hy + 10], [hx + fx - 30, hy + 10]]), C.lite, 0);
    else {
      for (const d of [-22, 0, 22]) p.stroke(Rh([[hx + fx * 0.7 + d, hy - 84], [hx + fx * 0.8 + d * 0.8, hy - 50]]), 9, C.stripe);
      for (const sd of [-1, 1]) for (const dy of [0, 22]) p.stroke(Rh([[hx + sd * 112, hy + 6 + dy], [hx + sd * 78 + fx * 0.3, hy + 12 + dy * 0.8]]), 8, C.stripe);
    }
  });
  p.inkRing(head, 10, k.th, 0.42);
  // eyes: an iris, a slit pupil, a lid that comes down flat (the offended look) or shuts (blink)
  for (let i = 0; i < 2; i++) {
    const rx = (expr === "shock" ? 27 : 24) * sq[i], ry = expr === "shock" ? 27 : 24, c0: P2 = [ex[i], ey];
    const eye = Rh(ellPts(c0[0], c0[1], rx, ry));
    if (lid >= 0.96) { p.stroke(Rh(curve([c0[0] - rx, c0[1] + 2], [c0[0], c0[1] + 9], [c0[0] + rx, c0[1] + 2], 8)), 6.5, INK); continue; }
    p.poly(eye, C.eye, 0);
    p.clip(eye, () => {
      const px = c0[0] + clamp(o.look ?? 0, -1, 1) * rx * 0.42, py = c0[1] - up * (1 - turn) * ry * 0.3 + (expr === "offended" ? 4 : 0);
      p.poly(Rh(ellPts(px, py, (expr === "shock" ? 6 : 9) * sq[i], expr === "shock" ? 11 : 17)), "#1c1620", 0);
      if (lid > 0.02) p.poly(Rh([[c0[0] - rx - 6, c0[1] - ry - 6], [c0[0] + rx + 6, c0[1] - ry - 6], [c0[0] + rx + 6, c0[1] - ry + 2 * ry * lid], [c0[0] - rx - 6, c0[1] - ry + 2 * ry * lid]]), C.base, 0);
    });
    p.inkRing(eye, 6.5, k.th, 0.3);
    if (lid > 0.1) p.stroke(Rh([[c0[0] - rx - 3, c0[1] - ry + 2 * ry * lid], [c0[0] + rx + 3, c0[1] - ry + 2 * ry * lid]]), 6.5, INK);
  }
  // nose, mouth, whiskers
  const nz: P2 = [hx + fx, hy + 28];
  p.poly(Rh([[nz[0] - 10, nz[1] - 6], [nz[0] + 10, nz[1] - 6], [nz[0], nz[1] + 6]]), C.nose, 4);
  if (expr === "offended") p.stroke(Rh(curve([nz[0] - 15, nz[1] + 25], [nz[0], nz[1] + 15], [nz[0] + 15, nz[1] + 25], 8)), 5, INK);
  else if (expr === "shock") p.poly(Rh(ellPts(nz[0], nz[1] + 24, 8, 10)), "#5a1e28", 4);
  else for (const sd of [-1, 1]) p.stroke(Rh(curve([nz[0], nz[1] + 7], [nz[0] + sd * 4, nz[1] + 22], [nz[0] + sd * 17, nz[1] + 17], 8)), 4.6, INK);
  for (const sd of [-1, 1]) for (const [dy, a2] of [[-4, -10], [6, 4], [16, 18]] as [number, number][]) {
    const x0 = nz[0] + sd * 34, y0 = nz[1] + 12 + dy * 0.6, L = 56 - Math.abs(dy);
    p.stroke(Rh([[x0, y0], [x0 + sd * L * Math.cos(rad(a2)), y0 + L * Math.sin(rad(a2))]]), 3, INK);
  }
};
// the drawing sits 30 right and 50 down in its card: room for the ears when the head tips back, and for the tail
registerAnimal("cat", { card: CAT.card, draw: (p, o) => { p.g.save(); p.g.translate(30, 50); catSit(p, o); p.g.restore(); } });
export type CatCue = {
  /** where it sits (world, m: the seat under its paws); dir = which way it faces along the screen (+1 right) */
  p: V3; dir?: 1 | -1;
  /** story seconds (the idle: breathing tail, flicks, ear twitches, blinks) */
  t: number;
  coat?: CatCoat;
  /** head: up 0..1 (default 0.85: staring up at the pot), turn 0..1 (1 = to the lens: the offended look) */
  up?: number; turn?: number;
  expr?: "calm" | "offended" | "shock" | "sleepy";
  /** pupils -1..1 (in the card: + = the way it faces) */
  look?: number;
  /** ears flat 0..1 (line 14: "the cat's ears go flat") */
  flat?: number;
  /** an extra tail flick (-1..1) and ear twitch (0..1) on top of the idle ones; idle false = no idle motion */
  flick?: number; twitch?: number; idle?: boolean;
  /** height in metres (default CAT.h = 0.44), a seed for the idle rhythm, no contact shadow */
  h?: number; seed?: number; noBlob?: boolean;
};
/** stage the cat for this frame (a card + its contact shadow); returns the card. The idle keeps it alive every frame:
 *  the tail tip sways, flicks hard every few seconds, an ear twitches, it blinks. */
export const catCue = (out: Stage, cam: CamInfo, c: CatCue): Place => {
  const A = ANIMALS.cat, s = (c.h ?? CAT.h) / (CAT.tall * SU), [x, y, z] = c.p, mirror = (c.dir ?? 1) < 0, two = Math.PI * 2, sd = c.seed ?? 0, t = c.t + sd * 1.37;
  const idle = c.idle !== false, pulse = (per: number, len: number, off: number) => { const v = (((t + off) % per) + per) % per; return v < len ? Math.sin((Math.PI * v) / len) : 0; };
  const tail = clamp((idle ? 0.16 * Math.sin((t * two) / 2.3) + 0.95 * pulse(3.1, 0.36, 0.4) - 0.5 * pulse(3.1, 0.3, 0.08) : 0) + (c.flick ?? 0), -1, 1);
  const ear = clamp((idle ? pulse(4.3, 0.2, 1.1) + pulse(4.3, 0.18, 0.82) : 0) + (c.twitch ?? 0), 0, 1), blink = idle ? pulse(3.7, 0.14, 2.2) : 0;
  const light = light2D(cam, mirror);
  const o: AnimalOpts = { cat: c.coat ?? "tabby", up: q(c.up ?? 0.85, 16), turn: q(c.turn ?? 0, 12), expr: c.expr ?? "calm", look: q(c.look ?? 0, 8), flat: q(c.flat ?? 0, 6), tail: q(tail, 14), ear: q(ear, 4), blink: blink > 0.5 ? 1 : 0, light };
  const kk = kFor(cam, x, y, z, A.card, s);
  const pl: Place = { key: `cat|${o.cat}|${o.up}|${o.turn}|${o.expr}|${o.look}|${o.flat}|${o.tail}|${o.ear}|${o.blink}|${light.toFixed(2)}`, draw: (p) => A.draw(p, o), x, y, z, scale: s, mirror,
    card: A.card, size: [Math.ceil(A.card[0] * kk), Math.ceil(A.card[1] * kk), kk], headV: 2 };
  out.places.push(pl);
  if (!c.noBlob) blob(out, x, y, z, 0.8 * (c.h ?? CAT.h) / CAT.h);
  return pl;
};
