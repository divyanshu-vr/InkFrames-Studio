// Animals of this film (owned by CAST): the horse trader's stocky steppe horse (a light grey with dark points, a red
// felt saddle cloth with a patterned border, an expressive cartoon eye that SIDE-EYES the sack of copper).
//
// TWO PATHS, one API (horseCue):
//  - 3D (preferred, like the reference's horses): public/tughlaq/models/horse.glb (Quaternius CC0, rigged, clips Walk /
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
import { SU, q, tier, light2D, viewOf, blob } from "./cast";
import type { Stage, CamInfo, Place } from "./cast";
import type { SetFrame, V3 } from "./sets/types";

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
};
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
export const horseEye = (p: Pen, cx: number, cy: number, r: number, o: AnimalOpts & { f?: number; coat?: string }) => {
  const e = o.expr ?? "calm", f = o.f ?? 1, coat = o.coat ?? HORSE.coat, blink = clamp(o.blink ?? 0, 0, 1);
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
const G = 975;
type Ink = { light: number; th: number };
const fillInk = (p: Pen, pts: P2[], col: string, sh: string, k: Ink, w = 11, flat = 0.25) => { p.gradFill(pts, col, sh, k.light, flat); p.inkRing(pts, w, k.th, 0.42); };
/** one leg: root -> knee -> fetlock -> hoof. a1 / a2 = segment angles from vertical (rad, + = forward/right) */
const legDraw = (p: Pen, root: P2, a1: number, a2: number, l1: number, l2: number, w: number, near: boolean, k: Ink, sock: boolean) => {
  const knee: P2 = [root[0] + Math.sin(a1) * l1, root[1] + Math.cos(a1) * l1];
  const fet: P2 = [knee[0] + Math.sin(a2) * l2, knee[1] + Math.cos(a2) * l2];
  const n1: P2 = [Math.cos(a1), -Math.sin(a1)], n2: P2 = [Math.cos(a2), -Math.sin(a2)];
  const col = near ? HORSE.coat : mul(HORSE.coat, [0.8, 0.78, 0.86]), dark = near ? HORSE.points : mul(HORSE.points, [0.78, 0.76, 0.82]);
  const shape: P2[] = [[root[0] - n1[0] * w * 0.5, root[1] - n1[1] * w * 0.5], [knee[0] - n1[0] * w * 0.3, knee[1] - n1[1] * w * 0.3], [fet[0] - n2[0] * w * 0.24, fet[1] - n2[1] * w * 0.24],
    [fet[0] + n2[0] * w * 0.24, fet[1] + n2[1] * w * 0.24], [knee[0] + n1[0] * w * 0.32, knee[1] + n1[1] * w * 0.32], [root[0] + n1[0] * w * 0.5, root[1] + n1[1] * w * 0.5]];
  const sp = spline(shape, 3, true);
  p.gradFill(sp, col, mul(col, [0.78, 0.76, 0.86]), k.light, 0.25);
  if (sock) p.clip(sp, () => { p.poly([[knee[0] - 80, knee[1] + 10], [knee[0] + 80, knee[1] + 10], [fet[0] + 80, fet[1] + 40], [fet[0] - 80, fet[1] + 40]], dark, 0); });
  p.inkRing(sp, 9, k.th, 0.4);
  const hw = w * 0.36, hoof: P2[] = [[fet[0] - hw * 0.8, fet[1] - 4], [fet[0] + hw * 0.9, fet[1] - 4], [fet[0] + hw * 1.2, fet[1] + 30], [fet[0] - hw * 1.0, fet[1] + 30]];
  fillInk(p, hoof, HORSE.hoof, "#151214", k, 7);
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
  fillInk(p, tail, HORSE.mane, mul(HORSE.mane, [0.7, 0.7, 0.76]), k, 10);
  p.clip(tail, () => { for (const d of [-20, 0, 18]) p.stroke(curve([tr[0] - 20 + d * 0.3, tr[1] + 40], [tr[0] - 52 + d + tw * 30, tr[1] + 170], [tr[0] - 34 + d + tw * 40, tr[1] + 300], 10), 3, mix(HORSE.mane, WHITE, 0.25)); });
  // body (barrel), dapples
  const body = spline([[430, 452], [392, 496], [372, 580], [396, 664], [480, 708], [620, 718], [760, 700], [834, 664], [872, 590], [866, 522], [800, 448], [700, 466], [560, 470]].map(([x, y]) => [x, y + dy] as P2), 6, true);
  fillInk(p, body, HORSE.coat, HORSE.coatShade, k, 12);
  p.clip(body, () => {
    for (let i = 0; i < 14; i++) { const x = 400 + ((i * 73) % 300), y = 520 + ((i * 47) % 140) + dy; p.ell(x, y, 16 + (i % 3) * 5, 13 + (i % 2) * 4, HORSE.coatLight, 0); }
    p.stroke(curve([470, 700 + dy], [620, 712 + dy], [770, 690 + dy], 10), 5, mul(HORSE.coat, [0.86, 0.84, 0.92]));
  });
  // neck + mane + head (nod about the withers)
  const piv: P2 = [800, 470 + dy];
  const RN = (pts: P2[]) => pts.map(([x, y]) => { const X = x - piv[0], Y = y + dy - piv[1]; return [piv[0] + X * Math.cos(nod) - Y * Math.sin(nod), piv[1] + X * Math.sin(nod) + Y * Math.cos(nod)] as P2; });
  const neck = RN(spline([[760, 452], [820, 352], [880, 282], [948, 252], [992, 300], [968, 372], [912, 470], [880, 580], [830, 612]], 5, true));
  fillInk(p, neck, HORSE.coat, HORSE.coatShade, k, 12);
  const mane = RN(spline([[742, 448], [790, 380], [838, 318], [890, 262], [944, 236], [960, 254], [912, 296], [866, 352], [826, 418], [792, 470]], 5, true));
  fillInk(p, mane, HORSE.mane, mul(HORSE.mane, [0.7, 0.7, 0.76]), k, 9);
  p.clip(mane, () => { for (let i = 0; i < 7; i++) { const a = RN([[780 + i * 24, 430 - i * 28]])[0]; p.stroke([a, [a[0] - 30, a[1] + 26]], 3, mix(HORSE.mane, WHITE, 0.25)); } });
  const head = RN(spline([[944, 236], [1004, 250], [1076, 318], [1138, 396], [1140, 432], [1108, 452], [1050, 438], [992, 420], [954, 372], [940, 300]], 6, true));
  fillInk(p, head, HORSE.coat, HORSE.coatShade, k, 12);
  p.clip(head, () => {
    p.poly(RN([[1060, 380], [1160, 360], [1160, 470], [1040, 470]]), HORSE.muzzle, 0);
    p.ell(...RN([[1000, 350]])[0], 52, 50, mul(HORSE.coat, [0.94, 0.93, 0.97]), 0);
  });
  p.inkRing(head, 12, k.th, 0.42);
  // ears (far, near), forelock
  for (const [x0, near] of [[972, false], [952, true]] as [number, boolean][]) {
    const ear = RN([[x0 - 14, 252], [x0 - 4, 182], [x0 + 22, 246]]);
    fillInk(p, ear, near ? HORSE.coat : mul(HORSE.coat, [0.82, 0.8, 0.88]), HORSE.coatShade, k, 8);
    p.poly(RN([[x0 - 7, 244], [x0, 200], [x0 + 12, 240]]), "#c9a8a8", 0);
  }
  p.poly(RN([[946, 238], [990, 236], [1012, 286], [972, 270]]), HORSE.mane, 6);
  // nostril, mouth (the side-eye gets a sour corner)
  p.stroke(RN(curve([1108, 400], [1124, 394], [1128, 412], 6)), 6);
  const sour = o.expr === "sideEye" || o.expr === "smug";
  p.stroke(RN(curve([1108, 438], [1086, sour ? 446 : 432], [1062, sour ? 432 : 430], 6)), 6);
  // bridle: noseband, cheek strap, browband, brass studs, the red throat tassel, reins to the pommel
  const bit = RN([[1062, 428]])[0];
  p.band(RN([[1048, 380], [1076, 384], [1104, 392], [1132, 402]]), "#3a2a24", 9, 2.5);
  p.band(RN([[962, 262], [1004, 330], [1062, 428]]), "#3a2a24", 9, 2.5);
  p.band(RN([[948, 290], [1000, 278]]), "#3a2a24", 8, 2.5);
  for (const q2 of RN([[984, 300], [1030, 384], [1090, 388]])) { p.dot(q2[0], q2[1], 6, INK); p.dot(q2[0], q2[1], 4.4, HORSE.brass); }
  const th = RN([[968, 400]])[0];
  p.poly([[th[0] - 10, th[1]], [th[0] + 10, th[1]], [th[0] + 16, th[1] + 50], [th[0] - 16, th[1] + 50]], HORSE.tassel, 4);
  p.dot(th[0], th[1], 8, INK); p.dot(th[0], th[1], 6, HORSE.brass);
  // saddle cloth (red felt, patterned border, tassels), girth, saddle, stirrup
  const cl = spline([[548, 452], [700, 452], [748, 470], [752, 640], [720, 676], [580, 680], [548, 650]].map(([x, y]) => [x, y + dy] as P2), 4, true);
  p.gradFill(cl, HORSE.cloth, mul(HORSE.cloth, [0.66, 0.6, 0.66]), light, 0.25);
  p.clip(cl, () => {
    p.stroke([[540, 650 + dy], [760, 650 + dy]], 34, HORSE.clothBorder);
    for (let i = 0; i < 9; i++) { const x = 556 + i * 24, y = 650 + dy; p.poly([[x, y - 11], [x + 9, y], [x, y + 11], [x - 9, y]], HORSE.cloth, 0); }
    p.stroke([[540, 630 + dy], [760, 630 + dy]], 4, GOLD); p.stroke([[540, 668 + dy], [760, 668 + dy]], 4, GOLD);
    p.stroke([[730, 470 + dy], [736, 660 + dy]], 22, HORSE.clothBorder);
  });
  p.inkRing(cl, 10, k.th, 0.4);
  for (const x of [566, 734]) { p.stroke([[x, 678 + dy], [x, 714 + dy]], 4, GOLD); p.ell(x, 724 + dy, 9, 13, HORSE.tassel, 4); }
  p.band([[770, 470 + dy], [776, 700 + dy]], HORSE.leather, 16, 3.5);
  const seat = spline([[580, 456], [610, 436], [690, 440], [726, 410], [744, 416], [736, 462], [600, 474]].map(([x, y]) => [x, y + dy] as P2), 4, true);
  fillInk(p, seat, HORSE.leather, mul(HORSE.leather, [0.62, 0.58, 0.6]), k, 9);
  p.dot(732, 416 + dy, 8, INK); p.dot(732, 416 + dy, 6, HORSE.brass);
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
  horseEye(p, ec[0], ec[1], 30, { ...o, f: 1 });
};

/** the horse coming toward the lens, turned a little to screen right (front 3/4) */
const horseFront = (p: Pen, o: AnimalOpts) => {
  const light = o.light ?? DEF_LIGHT, k: Ink = { light, th: thickAngle(light) }, t = (o.phase ?? 0) * Math.PI * 2;
  const bob = -5 * Math.cos(2 * t);
  const leg = (x: number, top: number, bottom: number, w: number, near: boolean, lift: number) => {
    const y1 = bottom - lift * 40, kneeY = top + (y1 - top) * 0.5;
    const sh: P2[] = spline([[x - w * 0.55, top], [x + w * 0.55, top], [x + w * 0.34, kneeY], [x + w * 0.24, y1 - 30], [x - w * 0.24, y1 - 30], [x - w * 0.34, kneeY]], 3, true);
    const col = near ? HORSE.coat : mul(HORSE.coat, [0.8, 0.78, 0.86]);
    p.gradFill(sh, col, mul(col, [0.78, 0.76, 0.86]), light, 0.25);
    p.clip(sh, () => p.poly([[x - 80, kneeY + 10], [x + 80, kneeY + 10], [x + 80, y1 + 10], [x - 80, y1 + 10]], near ? HORSE.points : mul(HORSE.points, [0.8, 0.78, 0.84]), 0));
    p.inkRing(sh, 9, k.th, 0.4);
    fillInk(p, [[x - w * 0.3, y1 - 30], [x + w * 0.3, y1 - 30], [x + w * 0.4, y1], [x - w * 0.4, y1]], HORSE.hoof, "#151214", k, 7);
  };
  // hind legs far back (higher on the card), the barrel and rump going back to screen left
  leg(420, 640 + bob, 900, 54, false, Math.max(0, Math.sin(t)));
  leg(500, 640 + bob, 912, 56, false, Math.max(0, -Math.sin(t)));
  const tail = spline([[330, 520], [290, 600], [296, 760], [318, 800], [336, 700], [350, 560]].map(([x, y]) => [x, y + bob] as P2), 5, true);
  fillInk(p, tail, HORSE.mane, mul(HORSE.mane, [0.7, 0.7, 0.76]), k, 9);
  const barrel = spline([[340, 520], [400, 440], [540, 420], [640, 450], [690, 560], [640, 680], [500, 700], [380, 660], [336, 600]].map(([x, y]) => [x, y + bob] as P2), 6, true);
  fillInk(p, barrel, HORSE.coat, HORSE.coatShade, k, 12);
  p.clip(barrel, () => { for (let i = 0; i < 9; i++) p.ell(380 + ((i * 61) % 220), 500 + ((i * 37) % 140) + bob, 15, 12, HORSE.coatLight, 0); });
  // saddle cloth on the flank we see, saddle on top
  const cl = spline([[420, 440], [600, 446], [620, 600], [590, 650], [440, 640], [410, 560]].map(([x, y]) => [x, y + bob] as P2), 4, true);
  p.gradFill(cl, HORSE.cloth, mul(HORSE.cloth, [0.66, 0.6, 0.66]), light, 0.25);
  p.clip(cl, () => {
    p.stroke([[400, 618 + bob], [640, 626 + bob]], 30, HORSE.clothBorder);
    for (let i = 0; i < 9; i++) { const x = 418 + i * 24, y = 620 + bob + i * 0.4; p.poly([[x, y - 10], [x + 8, y], [x, y + 10], [x - 8, y]], HORSE.cloth, 0); }
    p.stroke([[400, 600 + bob], [640, 608 + bob]], 4, GOLD);
  });
  p.inkRing(cl, 10, k.th, 0.4);
  const seat = spline([[440, 444], [500, 418], [580, 420], [610, 396], [626, 404], [606, 452], [460, 462]].map(([x, y]) => [x, y + bob] as P2), 4, true);
  fillInk(p, seat, HORSE.leather, mul(HORSE.leather, [0.62, 0.58, 0.6]), k, 9);
  if (o.sack) {
    const sk = spline([[420, 450], [470, 456], [480, 560], [440, 600], [390, 590], [380, 500]].map(([x, y]) => [x, y + bob] as P2), 5, true);
    fillInk(p, sk, "#e6dcc6", "#b5a588", k, 9);
  }
  // chest and front legs
  leg(600, 680 + bob, 975, 62, false, Math.max(0, -Math.sin(t + 1.2)) * 0.7);
  const chest = spline([[570, 470], [690, 440], [770, 520], [770, 650], [700, 720], [600, 700], [560, 600]].map(([x, y]) => [x, y + bob] as P2), 6, true);
  fillInk(p, chest, HORSE.coat, HORSE.coatShade, k, 12);
  leg(706, 690 + bob, 975, 66, true, Math.max(0, Math.sin(t + 1.2)) * 0.7);
  // neck rising toward the lens, mane on the far crest, the head turned a little to screen right
  const neck = spline([[600, 480], [612, 360], [652, 270], [742, 252], [770, 340], [760, 470], [700, 540]].map(([x, y]) => [x, y + bob] as P2), 5, true);
  fillInk(p, neck, HORSE.coat, HORSE.coatShade, k, 12);
  const mane = spline([[598, 470], [590, 360], [620, 270], [672, 214], [690, 236], [650, 300], [628, 380], [624, 470]].map(([x, y]) => [x, y + bob] as P2), 5, true);
  fillInk(p, mane, HORSE.mane, mul(HORSE.mane, [0.7, 0.7, 0.76]), k, 9);
  const hx = 712, hy = 250 + bob;
  for (const [ex, ey, near] of [[652, 150, false], [758, 142, true]] as [number, number, boolean][]) {
    const ear = [[ex - 16, ey + 40 + bob], [ex + (near ? 10 : -6), ey - 28 + bob], [ex + 18, ey + 38 + bob]] as P2[];
    fillInk(p, ear, near ? HORSE.coat : mul(HORSE.coat, [0.84, 0.82, 0.9]), HORSE.coatShade, k, 8);
    p.poly([[ex - 7, ey + 34 + bob], [ex + (near ? 6 : -3), ey - 10 + bob], [ex + 9, ey + 32 + bob]], "#c9a8a8", 0);
  }
  const head = spline([[hx - 70, hy - 90], [hx + 10, hy - 106], [hx + 80, hy - 80], [hx + 86, hy + 30], [hx + 62, hy + 150], [hx + 10, hy + 172], [hx - 46, hy + 160], [hx - 70, hy + 40]], 6, true);
  fillInk(p, head, HORSE.coat, HORSE.coatShade, k, 12);
  p.clip(head, () => {
    p.ell(hx + 8, hy + 140, 84, 46, HORSE.muzzle, 0);
    p.poly([[hx - 4, hy - 80], [hx + 26, hy - 80], [hx + 20, hy + 70], [hx + 4, hy + 70]], HORSE.coatLight, 0);
  });
  p.inkRing(head, 12, k.th, 0.42);
  p.poly([[hx - 40, hy - 100], [hx + 10, hy - 118], [hx + 40, hy - 96], [hx + 18, hy - 54], [hx - 10, hy - 66]], HORSE.mane, 6);
  for (const dx of [-22, 34]) p.ell(hx + dx, hy + 142, 9, 13, "#3a2a2e", 4, 0, 360, dx < 0 ? 20 : -20);
  const sour = o.expr === "sideEye" || o.expr === "smug";
  p.stroke(curve([hx - 30, hy + 166], [hx + 6, hy + (sour ? 176 : 170)], [hx + 46, hy + (sour ? 160 : 166)], 8), 6);
  // bridle: noseband + browband, the throat tassel
  p.band([[hx - 66, hy + 96], [hx + 8, hy + 112], [hx + 84, hy + 92]], "#3a2a24", 9, 2.5);
  p.band([[hx - 66, hy - 50], [hx + 84, hy - 56]], "#3a2a24", 8, 2.5);
  for (const sx of [-50, 8, 68]) { p.dot(hx + sx, hy + (sx === 8 ? 110 : 98), 6, INK); p.dot(hx + sx, hy + (sx === 8 ? 110 : 98), 4.4, HORSE.brass); }
  p.poly([[hx - 26, hy + 190], [hx - 6, hy + 190], [hx, hy + 240], [hx - 32, hy + 240]], HORSE.tassel, 4);
  // eyes: the far one peeks at the left edge of the face, the near one on the right side
  horseEye(p, hx - 54, hy - 6, 18, { ...o, f: -1, look: (o.look ?? 0) - 0.2 });
  horseEye(p, hx + 60, hy - 12, 27, { ...o, f: 1 });
};

registerAnimal("horse", { card: HORSE_SIDE.card, draw: (p, o) => (o.view === "front" ? horseFront(p, o) : horseSide(p, o)) });

// =====================================================================================================================
// THE 3D HORSE
// =====================================================================================================================
export const HORSE_GLB = "tughlaq/models/horse.glb";
/** seconds per walk cycle of the GLB's Walk clip at speed 1 (the 2D card uses the same), and ground speed (m/s) */
export const HORSE_WALK = { period: 1.167, speed: 1.3 };
export type Gait = "walk" | "idle" | "idle2" | "headLow" | "eat" | "gallop";
const CLIP: Record<Gait, string> = { walk: "Walk", idle: "Idle", idle2: "Idle_2", headLow: "Idle_Headlow", eat: "Eating", gallop: "Gallop" };

let horseP: Promise<GLTF | null> | null = null;
let horseG: GLTF | null = null;
const hasFile = (n: string) => { try { return getStaticFiles().some((s) => s.name === n); } catch { return false; } };
/** load the 3D horse once; resolves null when public/tughlaq/models/horse.glb is missing (the 2D card is used). Holds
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
  const o: AnimalOpts = { view, phase, look: look === undefined ? undefined : q(look, 10), blink: q(c.blink ?? 0, 4), expr: c.expr ?? "calm", light, sack: !!c.sack };
  const key = `horse|${view}|${o.phase}|${o.look}|${o.blink}|${o.expr}|${o.sack ? 1 : 0}|${light.toFixed(2)}`;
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
/** the felt saddle cloth texture: red felt, a cream border band with red diamonds and gold piping at both hems */
let clothTex: THREE.CanvasTexture | null = null;
const feltTex = () => {
  if (clothTex) return clothTex;
  const cv = document.createElement("canvas"); cv.width = 512; cv.height = 256;
  const g = cv.getContext("2d")!;
  g.fillStyle = HORSE.cloth; g.fillRect(0, 0, 512, 256);
  for (let i = 0; i < 900; i++) { const x = (i * 97.3) % 512, y = (i * 61.7) % 256; g.fillStyle = i % 2 ? "rgba(255,255,255,0.05)" : "rgba(0,0,0,0.06)"; g.fillRect(x, y, 3, 2); }
  for (const x0 of [0, 452]) {
    g.fillStyle = HORSE.clothBorder; g.fillRect(x0, 0, 60, 256);
    g.fillStyle = GOLD; g.fillRect(x0 + (x0 ? 0 : 52), 0, 8, 256); g.fillRect(x0 + (x0 ? 52 : 0), 0, 8, 256);
    g.fillStyle = HORSE.cloth;
    for (let y = 8; y < 256; y += 34) { g.beginPath(); g.moveTo(x0 + 30, y); g.lineTo(x0 + 44, y + 14); g.lineTo(x0 + 30, y + 28); g.lineTo(x0 + 16, y + 14); g.closePath(); g.fill(); }
  }
  clothTex = new THREE.CanvasTexture(cv); clothTex.colorSpace = THREE.SRGBColorSpace; clothTex.anisotropy = 8;
  return clothTex;
};
/** bind-pose position of a skinned vertex group (model-root space), its dominant bone, and that bone's local point */
const boneLocal = (bone: THREE.Object3D, worldP: THREE.Vector3) => bone.worldToLocal(worldP.clone());
const nearestBone = (bones: THREE.Object3D[], p: THREE.Vector3, names: string[]) => {
  let best: THREE.Object3D | null = null, bd = Infinity;
  for (const b of bones) { if (!names.some((n) => b.name === n)) continue; b.getWorldPosition(v3); const d = v3.distanceTo(p); if (d < bd) { bd = d; best = b; } }
  return best ?? bones[0];
};
const buildHorse = (g: GLTF): HorseInst => {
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
    m.material = lamb(`h3d:${name}`, PAL[name] ?? HORSE.coat);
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
  const clothMat = lamb("h3d:cloth", "#ffffff", feltTex()); clothMat.side = THREE.DoubleSide;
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
  private inst: HorseInst[] = [];
  constructor() { if (this.gltf) RIGS++; }
  private get(i: number) {
    while (this.inst.length <= i) { const h = buildHorse(this.gltf!); this.inst.push(h); this.group.add(h.root); }
    return this.inst[i];
  }
  update(fr: SetFrame) {
    const cues = this.gltf ? CUES.get(fr.out) ?? [] : [];
    cues.forEach((c, i) => this.pose(this.get(i), c, fr));
    for (let i = cues.length; i < this.inst.length; i++) this.inst[i].root.visible = false;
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
      const o: AnimalOpts & { f: number; coat: string } = { expr: c.expr ?? "calm", look: look === undefined ? undefined : q(look, 10), blink: q(c.blink ?? 0, 4), light, f, coat: "#d8d1ca" };
      const ek = clamp(c.eyeK ?? 1, 0.5, 3), card: [number, number, number, number] = [150, 130, 75, 65], pos = ew.addScaledVector(toCam, 0.05 * s * ek);
      const kk = kFor(cam, pos.x, pos.y, pos.z, card, 0.62 * s * ek);
      out(fr.out, {
        key: `horseEye|${o.expr}|${o.look}|${o.blink}|${f}|${light.toFixed(2)}`, draw: (p) => horseEye(p, 75, 65, 44, o), yaw: Math.atan2(cam.pos.x - pos.x, cam.pos.z - pos.z), x: pos.x, y: pos.y, z: pos.z,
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
