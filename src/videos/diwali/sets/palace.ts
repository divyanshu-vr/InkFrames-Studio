// King Bali's palace courtyard during his yajna (shots 10-15, golden light). Palace agent.
// Layout (metres, +y up, courtyard floor y = 0, havan kund at the origin, palace to the NORTH = -z, open terrace and
// the vista to the SOUTH = +z):
//   - square brick havan kund (3 tiers) at the origin with the yajna fire (fxin.fire)
//   - Bali's gilded seat on a dais north-west of the kund (facing the fire) under a royal parasol, the pillared
//     mandapa to the north (plinth 1.2 m,
//     12 carved pillars, central onion dome, four roof chhatris), the palace block at z -18.5 (jharokhas, friezes,
//     kangura merlons, pennants) between two round corner towers crowned by chhatris
//   - arcaded galleries (cusped arches) east and west, the courtyard opening south onto a balustraded terrace on a
//     10 m cliff above a plain of fields, a winding river, villages and hills (the giant Trivikrama strides there)
//   - a cloud layer 60-105 m above the plain around the giant for the second stride
//   - the sinking spot: a slab of the floor at KNEEL drops with sinkY(t) into a shaft (cracks + dust ring + warm glow)
// Times tied to words come from timing.ts (wt/wi), evaluated lazily (the voice may be re-recorded).
import * as THREE from "three";
import { getInputProps } from "remotion";
import { Batch, V, lam, quad, prop } from "../build";
import { grassHD, cloudHD, ctex } from "../paint";
import { LOOK } from "../lights";
import { wt, wi } from "../timing";
import { person, blob } from "../cast";
import type { Stage } from "../cast";
import type { Pen } from "../toon";
import { NOINK } from "../ink";
import { hh } from "../timing";
import { townsfolk, KID } from "../toon";
import * as FX from "../fxin";
import { Diyas } from "../lamps";
import type { SetModule, SetInstance, SetCtx, SetFrame, V3 } from "./types";
import {
  U, mtx, box, ashlar, plainStone, flagstones, brickTex, goldTex, clothTex, flagClothTex, friezeTex, archPanelTex, nicheTex,
  domeTex, fieldsTex, rockTex, pillar, chhatri, merlons, jharokha, finial, onionGeo, Pennants, hut, shrine, hill, river,
  CloudLayer, prng, sstep, clamp01, Mats, FriezeKind, band, cylU, ground, RED_SANDSTONE,
} from "./pal_kit";

// ---------------- anchors ----------------
export const KNEEL: V3 = [2.6, 0, -4.2];   // Bali kneels here for the foot (shot 14) and sinks here (shot 15)
const HOLE_R = 1.2;                         // radius of the sinking slab / shaft
export const FOOT_TOUCH = 1.42;             // sole height when the foot rests on the kneeling Bali's head (front kneel, shot 15)
export const FOOT_TOUCH_SIDE = 1.2;        // sole height on the crown of the side-view kneeling, bowing Bali (shot 14)
const PLAIN_Y = -10;                        // the plain below the terrace cliff
/** the terrace lens of shot 13 (foot_land / giant_up) */
const SKY_EYE: V3 = [-2.5, 3.3, 6.5];
/** shot 13b is built SKY_K x closer to that lens than first laid out (giant at ~90 m, not ~150): the same picture with
 *  ~13 % golden haze on the hero instead of ~35 % (plum ink stays plum, blue skin stays blue). Every 13b distance and
 *  size (giant scale, his aura, the sole, its burst, the cloud bank and belt) is multiplied by SKY_K. */
export const SKY_K = 0.6;
const nearer = (p: V3): V3 => [SKY_EYE[0] + (p[0] - SKY_EYE[0]) * SKY_K, SKY_EYE[1] + (p[1] - SKY_EYE[1]) * SKY_K, SKY_EYE[2] + (p[2] - SKY_EYE[2]) * SKY_K];
const GIANT0: V3 = [8, PLAIN_Y, 155];        // the first layout (the random sky scatter keeps it: other shots see the same sky)
export const GIANT: V3 = nearer(GIANT0);
/** first stride: the giant foot slams onto the plain on "earth" (seen from the terrace, shot 13a) */
export const STEP1: V3 = [5, PLAIN_Y, 70];
/** second stride: the raised foot (sole up) bursts through the cloud bank on "sky" (shot 13b), right of his head */
export const STEP2: V3 = nearer([-26, 120, 140]);

// ---------------- muted albedos ----------------
/** an albedo with `k` of its chroma removed (mixed toward its own luma, sRGB): the golden key light ([1.5, .68, .24])
 *  already pushes every lit surface orange, so the palace stone, floor, trim and gilding are painted ~25 % greyer
 *  (muted terracotta and buff) or the court reads as one orange blaze (lit C* p90 80-88 against a ~55 target) */
const MUTE_K = 0.35;
const mute = (hex: string, k = MUTE_K) => {
  const n = parseInt(hex.slice(1), 16), r = (n >> 16) & 255, g = (n >> 8) & 255, b = n & 255, y = 0.299 * r + 0.587 * g + 0.114 * b;
  const f = (v: number) => Math.round(v + (y - v) * k).toString(16).padStart(2, "0");
  return "#" + f(r) + f(g) + f(b);
};
const WALL = mute("#d99a76"), BUFF = mute("#efd5ad");
/** painted gilding (finials, throne, kalash), the pal_kit bands with a quarter of the chroma taken out */
const goldMuted = () => ctex("pal_goldM", 256, 256, (g) => {
  const gr = g.createLinearGradient(0, 0, 0, 256);
  ([[0, "#c98a2a"], [0.22, "#f2c25a"], [0.36, "#fff0b8"], [0.5, "#f0bc52"], [0.78, "#b97a24"], [1, "#d8a040"]] as [number, string][])
    .forEach(([o, c]) => gr.addColorStop(o, mute(c)));
  g.fillStyle = gr; g.fillRect(0, 0, 256, 256);
  for (let x = 0; x < 256; x += 32) { g.fillStyle = "rgba(120,80,30,0.18)"; g.fillRect(x, 0, 3, 256); g.fillStyle = "rgba(255,245,210,0.18)"; g.fillRect(x + 3, 0, 3, 256); }
});

// ---------------- Bali's throne (simhasana) frame ----------------
const SEAT_X = -4.6, SEAT_Z = -5.6, SEAT_YAW = Math.atan2(-SEAT_X, -SEAT_Z);
/** throne-local point -> world (x = screen right seen from the front, z = toward the fire, y up) */
export const atSeat = (x: number, y: number, z: number): V3 =>
  [SEAT_X + x * Math.cos(SEAT_YAW) + z * Math.sin(SEAT_YAW), y, SEAT_Z - x * Math.sin(SEAT_YAW) + z * Math.cos(SEAT_YAW)];

/** word times (story seconds), looked up lazily from words.json */
let _w: Record<string, number> | null = null;
const W = () => {
  if (!_w) {
    const v = wi("Vishnu");
    _w = { vishnu: wt("Vishnu"), two: wt("Two", v), earth: wt("earth", v), sky: wt("sky", v), for3: wt("For", v), third: wt("third", v),
      offered: wt("offered", v), own: wt("own", v), head: wt("head", v), now: wt("Now", v), lives: wt("lives", v), below: wt("below", v),
      earth2: wt("earth", wi("below", v)) };
  }
  return _w;
};
/** Bali's base height while he sinks into the courtyard floor (shot 15): 0 -> -2.2 m from "Now" to "... earth" */
export const sinkY = (t: number) => {
  const w = W(), a = w.now + 0.03, b = w.earth2 + 0.12;
  const u = clamp01((t - a) / (b - a));
  return -2.2 * sstep(0, 1, u);
};
/** Bali's bow in shot 14: from "offered" to "own" (finished before the foot settles), 0 upright .. 1 full bow */
export const bowK = (t: number) => { const w = W(); return sstep(0, 1, clamp01((t - (w.offered - 2 / 30)) / (w.own - w.offered))); };
/** sole height of the giant foot above KNEEL (touch = sole height on his head): it comes down from "For the third",
 *  hovers 15 cm over the crown from "own" (the bow is finished by then), settles over ~5 f so the touch lands 2 f
 *  before "head" (14); on "Now" it presses him down for a few frames, then lifts away so the sinking reads (15) */
export const footY = (t: number, touch = FOOT_TOUCH) => {
  const w = W(), HOVER = 0.15, own = w.own, rest = w.head - 2 / 30;
  if (t < w.for3) return touch + 16;
  if (t < own) { const u = clamp01((t - w.for3) / (own - w.for3)); return touch + HOVER + (16 - HOVER) * (1 - u) ** 2.4; }
  if (t < rest) return touch + HOVER * (1 - sstep(0, 1, (t - own) / (rest - own)));
  const lift0 = w.now + 0.2, u = Math.max(0, (t - lift0) / 0.4);
  return touch + sinkY(t) + 9 * u * u;
};
/** shot 15: Bali stops bowing and waves from the hole once the foot has lifted off his head */
export const waveT = () => W().now + 0.36;
/** giant strides: the first foot lands on "earth", the second bursts through the clouds on "sky" (story seconds) */
export const giantTimes = () => { const w = W(); return { land: w.earth - 0.03, cloud: w.sky - 0.07, start: w.two, sky: w.sky }; };

// ---------------- cartoon dust and cracks (palace scenes) ----------------
const ease3 = (u: number) => 1 - (1 - clamp01(u)) ** 3;
const smooth01 = (u: number) => { const x = clamp01(u); return x * x * (3 - 2 * x); };
const lcg = (seed: number) => { let n = Math.floor(seed) % 2147483646 + 1; return () => { n = (n * 16807) % 2147483647; return (n - 1) / 2147483646; }; };
export type Dust = [string, string, string]; // lit top, shaded belly, rim
export const DUST_FLOOR: Dust = ["#f3dcbc", "#c9a8a6", "#8a6a74"];
export const DUST_SKY: Dust = ["#fff0dc", "#dcc2d2", "#a58aa6"];
const drawPuffSolid = (p: Pen, v: number, col: Dust) => {
  const g = p.g, r = lcg(v * 977 + 13);
  const lobes: [number, number, number][] = [];
  for (let i = 0; i < 5; i++) lobes.push([128 + (r() - 0.5) * 110, 142 + (r() - 0.5) * 52 - (i === 2 ? 26 : 0), 42 + r() * 32]);
  const blob = (dx: number, dy: number, k: number) => { g.beginPath(); for (const [x, y, rr] of lobes) { g.moveTo(x + dx + rr * k, y + dy); g.arc(x + dx, y + dy, rr * k, 0, Math.PI * 2); } };
  g.fillStyle = col[2]; blob(0, 0, 1.06); g.fill();                    // a soft rim so the puff has an edge (no ink line)
  g.fillStyle = col[1]; blob(0, 0, 1.0); g.fill();
  g.fillStyle = col[0]; blob(-6, -13, 0.8); g.fill();
};
/** dust that bursts out and then SHRINKS away (opaque cards: an alpha fade reads as soap bubbles). size = overall
 *  width (m); spread pushes the puffs outward (x size), rise lifts them, depth squashes the spread toward the lens */
export const puffs = (out: Stage, p: V3, size: number, t: number, t0: number,
  o: { seed?: number; dur?: number; col?: Dust; n?: number; spread?: number; rise?: number; depth?: number; lobe?: number } = {}) => {
  const dur = o.dur ?? 0.8, u = (t - t0) / dur;
  if (u < 0 || u >= 1) return;
  const seed = o.seed ?? 0, col = o.col ?? DUST_FLOOR, n = o.n ?? 6, e = ease3(u), shrink = 1 - smooth01((u - 0.45) / 0.55);
  for (let i = 0; i < n; i++) {
    const ang = (i / n) * Math.PI * 2 + hh(i, seed) * 0.8, d = size * (o.spread ?? 0.45) * e * (0.6 + 0.5 * hh(i, seed + 1));
    const s = size * (o.lobe ?? 0.3) * (0.85 + 0.6 * e) * (0.75 + 0.5 * hh(i, seed + 2)) * Math.max(0.02, shrink);
    const v = (i + seed) % 4;
    out.fx.push({ key: `mpuff|${v}|${col[0]}`, cw: 256, ch: 256, draw: (pp) => drawPuffSolid(pp, v, col), x: p[0] + Math.cos(ang) * d,
      y: p[1] + s * 0.35 + size * (o.rise ?? 0.25) * e * hh(i, seed + 3), z: p[2] + Math.sin(ang) * d * (o.depth ?? 0.6), w: s, h: s, mode: "cut" });
  }
};
const drawCrackStar = (p: Pen, v: number, grow: number, col: string, inner: number) => {
  const g = p.g, r = lcg(v * 613 + 7), C = 256, R0 = Math.max(24, inner * 256);
  g.fillStyle = col;
  // one tapered, zig-zag crack: sharp kinks every 14-26 px, width falling from w0 to a hairline tip, a few short forks
  const crack = (x0: number, y0: number, a0: number, L: number, w0: number, depth: number) => {
    const pts: [number, number][] = [[x0, y0]];
    let x = x0, y = y0, a = a0, s = 0;
    while (s < L) { const st = 14 + r() * 12; a += (r() - 0.5) * 1.1; x += Math.cos(a) * st; y += Math.sin(a) * st; s += st; pts.push([x, y]); }
    const left: [number, number][] = [], right: [number, number][] = [];
    pts.forEach(([px, py], k) => {
      const q = pts[Math.min(pts.length - 1, k + 1)], o2 = pts[Math.max(0, k - 1)], dx = q[0] - o2[0], dy = q[1] - o2[1], dl = Math.hypot(dx, dy) || 1;
      const wk = w0 * (1 - k / Math.max(1, pts.length - 1)) ** 1.3 + 0.6;
      left.push([px - (dy / dl) * wk, py + (dx / dl) * wk]); right.push([px + (dy / dl) * wk, py - (dx / dl) * wk]);
    });
    g.beginPath(); [...left, ...right.reverse()].forEach(([px, py], k) => (k ? g.lineTo(px, py) : g.moveTo(px, py))); g.closePath(); g.fill();
    if (depth > 0) for (let k = 2; k < pts.length - 2; k += 3) if (r() < 0.5) crack(pts[k][0], pts[k][1], a0 + (r() < 0.5 ? -1 : 1) * (0.6 + r() * 0.5), L * 0.35 * (1 - k / pts.length), w0 * 0.45, depth - 1);
  };
  for (let i = 0; i < 9; i++) {
    const a = (i / 9) * Math.PI * 2 + r() * 0.5;
    crack(C + Math.cos(a) * R0, C + Math.sin(a) * R0, a, Math.min(240 - R0, 110 + r() * 120) * grow, 5.5, grow > 0.6 ? 1 : 0);
  }
};
/** star of jagged ground cracks (flat at p), growing over 0.15 s from t0; inner = clear centre (fraction of radius) */
export const crackStar = (out: Stage, p: V3, radius: number, t: number, t0: number, o: { seed?: number; col?: string; inner?: number } = {}) => {
  if (t < t0) return;
  const grow = Math.min(4, 1 + Math.floor((t - t0) * 26 + 1e-4)) / 4, v = (o.seed ?? 0) % 3, col = o.col ?? "#4a3040", inner = Math.round((o.inner ?? 0) * 20) / 20;
  out.fx.push({ key: `mcracks|${v}|${grow}|${col}|${inner}`, cw: 512, ch: 512, draw: (pp) => drawCrackStar(pp, v, grow, col, inner), x: p[0], y: p[1] + 0.012, z: p[2], w: radius * 2, h: radius * 2, flat: true, rot: hh(v, 5) * Math.PI * 2 });
};

// ---------------- views (checked framings; story.ts glides between them) ----------------
// Golden light is camera-relative and BACKLIT (sun 6 deg right of the lens axis, 7 deg up): views looking south toward
// the open terrace get a lit floor, long shadows toward the lens and the sunset vista; views looking north get the
// palace as a violet backlit silhouette (characters stay bright: card shade floor .88), which makes glows pop.
const VIEWS = {
  default: { pos: [11.0, 8.6, -7.0], look: [-2.0, 0.6, 7.0], fov: 48 },
  // shot 10: the court from the fire side: tilt down from the mandapa roof to King Bali, proud before his throne
  court_top: { pos: [-0.2, 2.7, 3.4], look: [-3.4, 5.2, -9.2], fov: 44 }, // the chhatri line: the 53 f tilt down peaks 25 px/f
  court_wide: { pos: [-0.2, 2.7, 3.4], look: [-4.0, 1.3, -4.9], fov: 44 },
  terrace_wide: { pos: [11.0, 8.6, -7.0], look: [-2.0, 0.6, 7.0], fov: 48 },
  palace_wide: { pos: [-3.0, 2.0, 10.8], look: [0.5, 6.8, -12], fov: 52 },
  // "King Bali": cut in on the same axis to his medium shot, the throne and the red parasol behind him
  bali_ms: { pos: [-2.2, 1.86, -0.86], look: [-4.12, 1.62, -5.02], fov: 30 },
  vamana_low: { pos: [1.85, 0.32, -0.55], look: [0.58, 0.97, -2.65], fov: 44 }, // face above the caption band, the havan kund corner off the lens
  // shot 11: boy, Bali pouring, Shukracharya a step behind (facepalm on "promise"); lens past the mandapa steps
  promise_2s: { pos: [0.1, 1.75, -9.4], look: [-0.2, 1.0, -2.4], fov: 40 },
  reveal: { pos: [0.85, 0.86, -1.2], look: [0.58, 0.6, -2.65], fov: 30 },
  // shot 12: pulled back + tilted up so the growing blue boy keeps his head in frame (Bali and the guru beside him)
  grow: { pos: [3.1, 1.5, 3.6], look: [0.1, 1.8, -2.75], fov: 48 },
  // the cut on "Vishnu" lands on this (same lens, aimed low: the 1x boy's face mid-frame), then tilts up to `grow`
  grow_low: { pos: [3.1, 1.5, 3.6], look: [0.1, 1.0, -2.75], fov: 48 },
  // shot 13a: from the terrace, the plain where the first giant foot lands on "earth"; 13b: up at the giant in the sky
  foot_land: { pos: [-2.5, 3.3, 6.5], look: [4, -5, 70], fov: 50 },
  giant_up: { pos: [-2.5, 3.3, 6.5], look: [4, 70, 150], fov: 54 },
  tilt_low: { pos: [-2.5, 3.3, 6.5], look: [3, -3.0, 90], fov: 52 },
  tilt_high: { pos: [-2.5, 3.3, 6.5], look: [8, 92, 150], fov: 52 },
  giant_sky: { pos: [-72, 6, 36], look: [8, 58, 160], fov: 54 },
  // shot 14: low side view from the south, the backlit mandapa behind: Bali kneels in profile, the foot comes down
  head_step: { pos: [3.0, 0.8, 2.1], look: [3.03, 0.9, -4.2], fov: 40 },
  sink: { pos: [4.9, 3.7, -8.8], look: [2.6, 0.1, -4.2], fov: 36 },
  // shot 15 follows him down the shaft so his waving face stays above the caption band
  sink_low: { pos: [4.9, 3.25, -8.8], look: [2.6, -0.75, -4.2], fov: 36 },
} as Record<string, { pos: V3; look: V3; fov?: number; roll?: number }>;

const MARKS: Record<string, V3> = {
  altar: [0, 0, 0],
  bali: [-0.62, 0, -2.5],
  vamana: [0.58, 0, -2.65],
  shukra: [-1.85, 0, -3.35],
  seat: [-4.6, 0.3, -5.6],
  kneel: KNEEL,
  // shot 10 court: the king on the dais before his throne, the guru beside him, courtiers flanking, priests at the fire
  baliThrone: atSeat(0, 0.3, 0.75),
  shukraThrone: atSeat(-1.3, 0.3, 0.55),
  // (c2 sits 0.45 m left of where it stacked over c1; c4 steps out past the left edge instead of hiding behind the guru)
  c1: [-2.43, 0, -4.28], c2: [-3.70, 0.3, -6.42], c3: [-5.42, 0, -2.45], c4: [-7.95, 0, -6.65],
  c5: [1.35, 0, -0.95], c6: [1.2, 0, 1.35],
  // shot 11: the guru a step behind Bali (screen right of him from the mandapa side)
  shukra2: [-1.35, 0, -1.3],
  giant: GIANT, step1: STEP1, step2: STEP2,
};

// ---------------- the build ----------------
const build = (ctx: SetCtx): SetInstance => {
  const root = new THREE.Group(), b = new Batch(), r = prng(4242);
  const M: Mats = {
    stone: lam("pal_redM", () => ({ map: ashlar("redHDm", RED_SANDSTONE.map((c) => mute(c)), mute("#b07a5e")) })),
    trim: lam("pal_buffM", () => ({ map: plainStone("buffM", BUFF) })),
    dome: lam("pal_domeM", () => ({ map: domeTex(mute("#f1dcba")) })),
    gold: lam("pal_goldM", () => ({ map: goldMuted() })),
  };
  const redPlain = lam("pal_redPlainM", () => ({ map: plainStone("redM", WALL) }));
  const fz = (k: FriezeKind, bg = "#e8c296") => lam("pal_fzM" + k + bg, () => ({ map: friezeTex(k, mute(bg)) }));
  const floorMat = lam("pal_floorM", () => ({ map: flagstones("courtM", ["#ecd3ab", "#e3c79d", "#f0dab5", "#dcc095", "#e8cfa5"].map((c) => mute(c)), mute("#b8956c")) }));
  const grass = lam("pal_grass", () => ({ map: grassHD() }));
  const rock = lam("pal_rockM", () => ({ map: rockTex("cliffM", mute("#d8ae7c")) }));
  const earth = lam("pal_earth", () => ({ map: rockTex("earth", "#a8714e"), side: THREE.BackSide }));
  const brick = lam("pal_brick", () => ({ map: brickTex() }));
  const clothRed = lam("pal_clothRed", () => ({ map: clothTex("#b8323a"), side: THREE.DoubleSide }));
  const wood = lam("pal_wood", () => ({ color: "#8a5636" }));

  // ===== courtyard floor with the sinking slab's hole =====
  const FX0 = -12.4, FX1 = 12.4, FZ0 = -18.5, FZ1 = 12.4, SEG = 40;
  const shape = new THREE.Shape([V(FX0, -FZ1, 0), V(FX1, -FZ1, 0), V(FX1, -FZ0, 0), V(FX0, -FZ0, 0)].map((p) => new THREE.Vector2(p.x, p.y)));
  const hole = new THREE.Path();
  for (let i = 0; i <= SEG; i++) { const a = (i / SEG) * Math.PI * 2; hole.lineTo(KNEEL[0] + Math.cos(a) * HOLE_R, -KNEEL[2] + Math.sin(a) * HOLE_R); }
  shape.holes.push(hole);
  const floorGeo = (sh: THREE.Shape) => {
    const g = new THREE.ShapeGeometry(sh, 4).rotateX(-Math.PI / 2);
    const uv = g.attributes.uv as THREE.BufferAttribute;
    for (let i = 0; i < uv.count; i++) uv.setXY(i, uv.getX(i) / 8, uv.getY(i) / 8);
    return g;
  };
  b.add(floorGeo(shape), floorMat);
  // the slab (moves with sinkY) + the shaft under it
  const disc = new THREE.Shape();
  for (let i = 0; i <= SEG; i++) { const a = (i / SEG) * Math.PI * 2; const x = KNEEL[0] + Math.cos(a) * HOLE_R, y = -KNEEL[2] + Math.sin(a) * HOLE_R; if (i) disc.lineTo(x, y); else disc.moveTo(x, y); }
  const slab = new THREE.Mesh(floorGeo(disc), floorMat);
  slab.receiveShadow = true; slab.castShadow = false;
  root.add(slab);
  const shaft = new THREE.Mesh(cylU(HOLE_R, 3.2, SEG, 2.5, 1.2, true).translate(KNEEL[0], -3.2, KNEEL[2]), earth);
  shaft.receiveShadow = true; root.add(shaft);
  const pitBottom = new THREE.Mesh(new THREE.CircleGeometry(HOLE_R, SEG).rotateX(-Math.PI / 2).translate(KNEEL[0], -3.2, KNEEL[2]), lam("pal_pitDark", () => ({ color: "#5a3a3a" })));
  root.add(pitBottom);

  // ===== havan kund (3 brick tiers, hollow top) =====
  box(b, brick, -1.05, 1.05, 0, 0.26, -1.05, 1.05, 2);
  box(b, brick, -0.82, 0.82, 0.26, 0.5, -0.82, 0.82, 2);
  for (const [x0, x1, z0, z1] of [[-0.62, 0.62, -0.62, -0.38], [-0.62, 0.62, 0.38, 0.62], [-0.62, -0.38, -0.38, 0.38], [0.38, 0.62, -0.38, 0.38]])
    box(b, brick, x0, x1, 0.5, 0.74, z0, z1, 2);
  box(b, lam("pal_ash", () => ({ color: "#6b4a44" })), -0.38, 0.38, 0.5, 0.56, -0.38, 0.38);
  for (let i = 0; i < 4; i++) { // crossed logs
    const a = (i / 4) * Math.PI + 0.3;
    b.add(new THREE.CylinderGeometry(0.06, 0.07, 0.72, 8).rotateZ(Math.PI / 2), wood, new THREE.Matrix4().compose(V(0, 0.6 + 0.05 * (i % 2), 0), new THREE.Quaternion().setFromAxisAngle(V(0, 1, 0), a), V(1, 1, 1)));
  }
  // ritual vessels around the kund (kept off the marks north of it)
  const brass = lam("pal_brassM", () => ({ map: goldMuted(), color: mute("#e8b070") }));
  const potGeo = new THREE.LatheGeometry([[0, 0], [0.12, 0.01], [0.2, 0.1], [0.21, 0.2], [0.15, 0.3], [0.1, 0.34], [0.12, 0.4], [0.11, 0.42]].map(([x, y]) => new THREE.Vector2(x, y)), 16);
  // (no kalash on the south-east side: 2.5-2.8 m from the grow lens it was a huge blurred blob in the frame on "Vishnu")
  for (const [x, z, s] of [[-1.55, 1.1, 0.9], [-1.45, -0.55, 0.75]] as const) b.add(potGeo, brass, mtx(x, 0, z, 0, s));
  for (const [x, z] of [[-1.55, 1.1]] as const) { // mango leaves + coconut on the kalash
    b.add(new THREE.SphereGeometry(0.12, 12, 8), lam("pal_coconut", () => ({ color: "#a8743c" })), mtx(x, 0.5, z, 0, 1, 1.2, 1));
    for (let k = 0; k < 5; k++) b.add(new THREE.ConeGeometry(0.05, 0.3, 4).rotateZ(-1.1), lam("pal_leaf", () => ({ color: "#4f9a3c" })), mtx(x, 0.47, z, (k / 5) * Math.PI * 2));
  }
  box(b, wood, -0.45, 0.45, 0, 0.18, 1.75, 2.15); box(b, wood, -0.38, 0.38, 0.18, 0.32, 1.8, 2.1); // samidha stack (south side, off every lens)
  // (no vedi canopy: posts and swags crossed the faces in the low and two-shot framings)

  // ===== Bali's gilded seat (simhasana) on a dais NW of the kund, facing the fire, royal parasol =====
  {
    const SX = -4.6, SZ = -5.6, m = mtx(SX, 0, SZ, Math.atan2(-SX, -SZ)); // local +z faces the fire
    box(b, M.trim, -1.8, 1.8, 0, 0.3, -1.15, 1.05, 0, m);
    box(b, M.trim, -1.2, 1.2, 0, 0.15, 1.05, 1.4, 0, m);
    box(b, M.gold, -0.85, 0.85, 0.3, 0.82, -0.55, 0.45, 0, m);
    box(b, clothRed, -0.82, 0.82, 0.82, 0.98, -0.5, 0.45, 0, m);
    box(b, M.gold, -0.9, 0.9, 0.82, 2.35, -0.62, -0.48, 0, m);
    box(b, clothRed, -0.62, 0.62, 1.0, 2.0, -0.48, -0.38, 0, m);
    b.add(new THREE.CylinderGeometry(0.9, 0.9, 0.14, 24, 1, false, -Math.PI / 2, Math.PI).rotateX(Math.PI / 2), M.gold, m.clone().multiply(mtx(0, 2.35, -0.55)));
    const fp = new THREE.Vector3(0, 3.22, -0.55).applyMatrix4(m);
    finial(b, M.gold, fp.x, fp.y, fp.z, 0.45);
    for (const s of [-1, 1]) {
      box(b, M.gold, s * 0.86, s * 1.04, 0.82, 1.28, -0.55, 0.42, 0, m);
      b.add(new THREE.SphereGeometry(0.15, 14, 10), M.gold, m.clone().multiply(mtx(s * 0.95, 1.36, 0.38)));
      b.add(new THREE.SphereGeometry(0.1, 12, 8), M.gold, m.clone().multiply(mtx(s * 0.95, 1.13, 0.5)));
    }
    // parasol (chhatra): gold pole behind the seat, red cloth cone with a gold fringe
    const pp = new THREE.Vector3(0, 0, -0.85).applyMatrix4(m);
    b.add(new THREE.CylinderGeometry(0.045, 0.06, 3.5, 10).translate(0, 1.75, 0), M.gold, mtx(pp.x, 0.3, pp.z));
    // the parasol cloth never casts: its shadow broke the gold throne and the king into blotches in the court shots
    const pb0 = new Batch();
    pb0.add(new THREE.CylinderGeometry(0.06, 1.75, 0.55, 20, 1, true), clothRed, mtx(pp.x, 3.75, pp.z));
    pb0.add(cylU(1.76, 0.32, 20, 2, 1, true).translate(0, -0.6, 0), lam("pal_fringe", () => ({ map: clothTex("#c43a3a", "#f0c050"), side: THREE.DoubleSide })), mtx(pp.x, 3.75, pp.z));
    pb0.build(root, false);
    finial(b, M.gold, pp.x, 4.02, pp.z, 0.5);
  }

  // ===== mandapa =====
  const MZ0 = -17.6, MZ1 = -9.6, MX = 7.6, PL = 1.2;
  box(b, M.stone, -MX, MX, 0, PL, MZ0, MZ1, 4);
  band(b, fz("lotus"), M.trim, 2 * MX, 0.25, 1.0, 0.06, mtx(0, 0, MZ1));
  for (const s of [-1, 1]) band(b, fz("lotus"), M.trim, MZ1 - MZ0, 0.25, 1.0, 0.06, mtx(s * MX, 0, (MZ0 + MZ1) / 2, s * Math.PI / 2));
  for (let k = 0; k < 6; k++) box(b, M.trim, -4.6, 4.6, 0, PL - 0.2 * k, MZ1, MZ1 + 0.3 * (k + 1));
  for (const s of [-1, 1]) { // stair pedestals with gold kalash
    box(b, M.stone, s * 4.65, s * 5.45, 0, 1.15, MZ1 - 0.2, MZ1 + 1.9, 4);
    box(b, M.trim, s * 4.55, s * 5.55, 1.15, 1.3, MZ1 - 0.3, MZ1 + 2.0);
    finial(b, M.gold, s * 5.05, 1.3, MZ1 + 1.4, 0.8);
  }
  const PILH = 4.4, ROOF = PL + PILH;
  for (const x of [-6.6, -2.2, 2.2, 6.6]) for (const z of [-10.2, -13.4, -16.6]) pillar(b, M, x, PL, z, PILH, 0.62);
  box(b, M.trim, -8.6, 8.6, ROOF - 0.18, ROOF, MZ0 - 0.8, MZ1 + 0.85);                // chajja
  box(b, M.stone, -7.9, 7.9, ROOF, ROOF + 0.55, MZ0 - 0.3, MZ1 + 0.3, 4);
  band(b, fz("rosette", "#e6bb8e"), M.trim, 15.8, ROOF + 0.02, ROOF + 0.53, 0.05, mtx(0, 0, MZ1 + 0.3));
  for (const s of [-1, 1]) band(b, fz("rosette", "#e6bb8e"), M.trim, MZ1 - MZ0 + 0.6, ROOF + 0.02, ROOF + 0.53, 0.05, mtx(s * 7.9, 0, (MZ0 + MZ1) / 2, s * Math.PI / 2));
  const RT = ROOF + 0.55;
  merlons(b, M.trim, -7.8, MZ1 + 0.18, 7.8, MZ1 + 0.18, RT, 0.6, 0.78);
  for (const s of [-1, 1]) merlons(b, M.trim, s * 7.78, MZ1 + 0.2, s * 7.78, MZ0 - 0.2, RT, 0.6, 0.78);
  // central drum + onion dome
  const DZ = -13.4;
  b.add(cylU(2.6, 1.2, 32, 4, 1), M.stone, mtx(0, RT, DZ));
  b.add(cylU(2.66, 0.5, 32, 4, 1), fz("petal", "#e9c59a"), mtx(0, RT + 0.6, DZ));
  b.add(new THREE.CylinderGeometry(2.9, 2.9, 0.16, 32).translate(0, 0.08, 0), M.trim, mtx(0, RT + 1.2, DZ));
  b.add(onionGeo(), M.dome, mtx(0, RT + 1.36, DZ, 0, 2.75));
  finial(b, M.gold, 0, RT + 1.36 + 1.3 * 2.75, DZ, 1.7);
  for (const x of [-6.7, 6.7]) for (const z of [-10.6, -16.6]) chhatri(b, M, x, RT, z, 1.7, true);

  // ===== palace block + towers =====
  const PZ = -18.5, PZB = -23, PH2 = 12.4, PX = 16.6;
  box(b, M.stone, -PX, PX, 0, PH2, PZB, PZ, 4);
  band(b, fz("petal"), M.trim, 2 * PX, 6.5, 7.1, 0.12, mtx(0, 0, PZ));
  band(b, fz("arch", "#e4b98c"), M.trim, 2 * PX, PH2 - 0.75, PH2, 0.12, mtx(0, 0, PZ));
  box(b, M.trim, -PX - 0.1, PX + 0.1, PH2, PH2 + 0.12, PZB - 0.1, PZ + 0.3);
  merlons(b, M.trim, -PX, PZ + 0.12, PX, PZ + 0.12, PH2 + 0.12, 0.7, 0.85, 0.32);
  const niche = lam("pal_nicheM", () => ({ map: nicheTex("palM", WALL, BUFF) }));
  for (const x of [-14.2, -11, -7.8, -4.6, 4.6, 7.8, 11, 14.2]) {
    b.add(quad(V(x - 0.85, 1.4, PZ + 0.03), V(x + 0.85, 1.4, PZ + 0.03), V(x + 0.85, 4.0, PZ + 0.03), V(x - 0.85, 4.0, PZ + 0.03)), niche);
    b.add(quad(V(x - 0.7, 8.4, PZ + 0.03), V(x + 0.7, 8.4, PZ + 0.03), V(x + 0.7, 10.6, PZ + 0.03), V(x - 0.7, 10.6, PZ + 0.03)), niche);
  }
  for (const x of [-12.6, -9.4, 9.4, 12.6]) jharokha(b, M, niche, x, 7.3, PZ, 0, 2.3);
  for (const x of [-7, 7]) chhatri(b, M, x, PH2 + 0.12, -20.8, 2.8, true);
  for (const s of [-1, 1]) { // corner towers
    const tx = s * PX, tz = -20.6, TR = 3.1, TH = 15;
    b.add(cylU(TR, TH, 36, 4, TH / 4), M.stone, mtx(tx, 0, tz));
    b.add(cylU(TR + 0.08, 0.6, 36, 4, 1), fz("petal"), mtx(tx, 6.5, tz));
    b.add(cylU(TR + 0.08, 0.75, 36, 4, 1), fz("arch", "#e4b98c"), mtx(tx, TH - 0.95, tz));
    b.add(new THREE.CylinderGeometry(TR + 0.35, TR + 0.25, 0.22, 36).translate(0, 0.11, 0), M.trim, mtx(tx, TH - 0.2, tz));
    for (let k = 0; k < 16; k++) {
      const a = (k / 16) * Math.PI * 2, a2 = ((k + 1) / 16) * Math.PI * 2, R2 = TR + 0.1;
      merlons(b, M.trim, tx + Math.cos(a) * R2, tz + Math.sin(a) * R2, tx + Math.cos(a2) * R2, tz + Math.sin(a2) * R2, TH, 0.7, 1.2, 0.3);
    }
    for (const y of [3.2, 9.4]) for (const a of [0.6, 1.6, 2.6]) {
      const ang = s > 0 ? Math.PI - a + Math.PI : a + Math.PI;
      const nx = Math.cos(ang), nz = Math.sin(ang);
      if (nz < 0.1) continue;
      b.add(quad(V(-0.55, 0, 0.02), V(0.55, 0, 0.02), V(0.55, 1.7, 0.02), V(-0.55, 1.7, 0.02)), niche, mtx(tx + nx * TR, y, tz + nz * TR, Math.atan2(nx, nz)));
    }
    chhatri(b, M, tx, TH, tz, 3.8, true, 8);
  }

  // ===== galleries east and west =====
  const GZ0 = PZ, GZ1 = FZ1, GX0 = 12.4, GX1 = 16.6, GH = 4.25, NB = 9;
  const bay = (GZ1 - 0.3 - (GZ0 + 0.3)) / NB;
  const arch = lam("pal_archM", () => ({ map: archPanelTex("galM", bay, GH - 0.45, bay - 0.62, 2.0, 3.15, WALL, BUFF, 96), alphaTest: 0.5, side: THREE.DoubleSide }));
  for (const s of [-1, 1]) {
    const yawIn = s > 0 ? -Math.PI / 2 : Math.PI / 2; // local +z points into the court
    box(b, M.trim, s * GX0, s * GX1, 0, 0.45, GZ0, GZ1);
    box(b, M.stone, s * (GX1 - 0.4), s * GX1, 0.45, GH + 0.95, GZ0, GZ1, 4);
    for (let k = 0; k <= NB; k++) pillar(b, M, s * (GX0 + 0.35), 0.45, GZ0 + 0.3 + k * bay, GH - 0.45, 0.5, 0, false);
    for (let k = 0; k < NB; k++) {
      const zc = GZ0 + 0.3 + (k + 0.5) * bay, x = s * (GX0 + 0.35);
      b.add(quad(V(-bay / 2, 0.45, 0), V(bay / 2, 0.45, 0), V(bay / 2, GH, 0), V(-bay / 2, GH, 0)), arch, mtx(x, 0, zc, yawIn));
      b.add(quad(V(-0.8, 1.1, 0), V(0.8, 1.1, 0), V(0.8, 3.5, 0), V(-0.8, 3.5, 0)), niche, mtx(s * (GX1 - 0.42), 0, zc, yawIn));
    }
    band(b, fz("diamond", "#e6bb8e"), M.trim, GZ1 - GZ0, GH, GH + 0.6, 0.06, mtx(s * (GX0 + 0.05), 0, (GZ0 + GZ1) / 2, yawIn));
    box(b, M.stone, s * (GX0 + 0.05), s * GX1, GH, GH + 0.6, GZ0, GZ1);
    box(b, M.trim, s * (GX0 - 0.45), s * (GX1 + 0.1), GH + 0.6, GH + 0.78, GZ0, GZ1 + 0.4);
    merlons(b, M.trim, s * (GX0 - 0.25), GZ1 + 0.1, s * (GX0 - 0.25), GZ0 + 0.3, GH + 0.78, 0.55, 0.8, 0.28);
    box(b, M.stone, s * GX0, s * GX1, 0.45, GH + 0.6, GZ1 - 0.05, GZ1 + 0.3, 4);                // south end wall
    chhatri(b, M, s * 14.5, GH + 0.78, GZ1 - 1.6, 2.6, true);
  }

  // ===== balustrade on the terrace edge =====
  const BZ = 12.0, NPOST = 21;
  box(b, M.trim, -GX0, GX0, 0, 0.14, BZ - 0.2, BZ + 0.2);
  box(b, M.trim, -GX0, GX0, 0.84, 0.98, BZ - 0.17, BZ + 0.17);
  for (let k = 0; k < NPOST; k++) {
    const x = -GX0 + (k * 2 * GX0) / (NPOST - 1);
    box(b, M.trim, x - 0.13, x + 0.13, 0, 1.08, BZ - 0.13, BZ + 0.13);
    b.add(new THREE.ConeGeometry(0.13, 0.22, 4).rotateY(Math.PI / 4).translate(0, 0.11, 0), M.trim, mtx(x, 1.08, BZ));
    if (k < NPOST - 1) for (let j = 1; j <= 3; j++) {
      const bx = x + (j * 2 * GX0) / (NPOST - 1) / 4;
      b.add(new THREE.CylinderGeometry(0.045, 0.06, 0.7, 8).translate(0, 0.35, 0), M.trim, mtx(bx, 0.14, BZ));
    }
  }
  for (const s of [-1, 1]) finial(b, M.gold, s * GX0, 1.08, BZ, 0.5);

  // ===== plateau, cliff, scree =====
  ground(b, grass, -70, -GX1, -95, FZ1, 0, 4);
  ground(b, grass, GX1, 70, -95, FZ1, 0, 4);
  ground(b, grass, -GX1, GX1, -95, PZB, 0, 4);
  b.add(quad(V(-GX1 - 0.1, PLAIN_Y, FZ1), V(GX1 + 0.1, PLAIN_Y, FZ1), V(GX1 + 0.1, 0, FZ1), V(-GX1 - 0.1, 0, FZ1), (2 * GX1) / 4, 10 / 4), M.stone);
  band(b, fz("petal"), M.trim, 2 * GX1 + 0.2, -0.75, -0.05, 0.1, mtx(0, 0, FZ1));
  for (const s of [-1, 1]) b.add(quad(V(s < 0 ? -70 : GX1, PLAIN_Y, FZ1), V(s < 0 ? -GX1 : 70, PLAIN_Y, FZ1), V(s < 0 ? -GX1 : 70, 0, FZ1), V(s < 0 ? -70 : GX1, 0, FZ1), (70 - GX1) / 10, 1), rock);
  for (const s of [-1, 1]) b.add(quad(V(s * 70, PLAIN_Y, s > 0 ? FZ1 : -95), V(s * 70, PLAIN_Y, s > 0 ? -95 : FZ1), V(s * 70, 0, s > 0 ? -95 : FZ1), V(s * 70, 0, s > 0 ? FZ1 : -95), 10, 1), rock);
  b.add(quad(V(-70, PLAIN_Y - 0.02, 21), V(70, PLAIN_Y - 0.02, 21), V(70, -6.2, FZ1 + 0.05), V(-70, -6.2, FZ1 + 0.05), 14, 1), lam("pal_screeM", () => ({ map: rockTex("screeM", mute("#d9b689")) })));

  b.build(root);
  // ===== the plain: fields, river, villages, trees, hills (own batch: receives, never casts shadows) =====
  const fb = new Batch();
  fb.add(quad(V(-560, PLAIN_Y, 700), V(560, PLAIN_Y, 700), V(560, PLAIN_Y, 12), V(-560, PLAIN_Y, 12), 1120 / 220, 688 / 220), lam("pal_fields", () => ({ map: fieldsTex("plain") })));
  river(root, [[-560, 128], [-330, 104], [-160, 72], [-40, 92], [60, 116], [170, 92], [300, 70], [560, 104]], 17, PLAIN_Y + 0.12, 0.5);
  const VM: Mats = { stone: lam("pal_vstone", () => ({ color: "#e3c39a" })), trim: lam("pal_vtrim", () => ({ color: "#f2e2c4" })), dome: lam("pal_vspire", () => ({ color: "#e9b886" })), gold: M.gold };
  const villages: [number, number, number][] = [[-62, 46, 9], [58, 50, 8], [-150, 130, 10], [118, 148, 9], [-28, 212, 8], [190, 60, 7], [-230, 70, 8]];
  for (const [vx, vz, n] of villages) {
    for (let i = 0; i < n; i++) {
      const a = U(r, 0, Math.PI * 2), d = U(r, 4, 16);
      hut(fb, r, vx + Math.cos(a) * d, PLAIN_Y, vz + Math.sin(a) * d, U(r, 0, Math.PI), 1);
    }
    shrine(fb, VM, vx + 3, PLAIN_Y, vz - 3, 1);
    for (let i = 0; i < 7; i++) { const a = U(r, 0, Math.PI * 2), d = U(r, 12, 26); prop(fb, ctx.kit, i % 3 ? "tree_oak" : "tree_fat", vx + Math.cos(a) * d, PLAIN_Y, vz + Math.sin(a) * d, U(r, 7, 11), r() * 6); }
  }
  for (let i = 0; i < 120; i++) {
    const x = U(r, -330, 330), z = U(r, 24, 330);
    if (Math.abs(x - GIANT0[0]) < 30 && Math.abs(z - GIANT0[2]) < 24) continue;
    prop(fb, ctx.kit, ["tree_oak", "tree_default", "tree_fat", "tree_detailed"][i % 4], x, PLAIN_Y, z, U(r, 7, 12), r() * 6);
  }
  for (let i = 0; i < 26; i++) { const x = U(r, -60, 60), z = U(r, -90, -30); if (Math.abs(x) > 20 || z < -30) prop(fb, ctx.kit, i % 2 ? "tree_oak" : "tree_fat", x, 0, z, U(r, 7, 10), r() * 6); }
  for (let i = 0; i < 18; i++) { const s = i % 2 ? 1 : -1; prop(fb, ctx.kit, "tree_fat", s * U(r, 22, 66), 0, U(r, -20, 10), U(r, 7, 10), r() * 6); }
  // the hills sit 170-480 m out, 35-100 % into the golden fog: drawn without world ink (NOINK), or their outlines stay
  // behind as ghost ridge lines and creases across the sky while their fill has melted into the haze
  const hb = new Batch();
  const hm = ["#a7c26e", "#98b866", "#b7c47a", "#8fae62"].map((c, i) => lam("pal_hill" + i, () => ({ color: c })));
  ([[-260, 300, 150, 52, 90], [-60, 360, 170, 70, 110], [150, 330, 160, 58, 100], [330, 280, 150, 46, 110], [-420, 230, 150, 40, 120],
    [470, 210, 150, 44, 120], [40, 470, 260, 96, 140], [-260, 470, 220, 80, 120], [300, 480, 220, 84, 130], [-180, 170, 60, 22, 40], [230, 190, 70, 26, 40]] as const)
    .forEach(([x, z, sx, sy, sz], i) => hill(hb, hm[i % 4], x, PLAIN_Y - 1, z, sx, sy, sz));
  fb.build(root, false);
  const hills = new THREE.Group();
  hb.build(hills, false);
  hills.traverse((o) => o.layers.set(NOINK));
  root.add(hills);

  // ===== pennants (waving) =====
  const penS = new Pennants(), penR = new Pennants();
  const pole = lam("pal_pole", () => ({ color: "#6e4b33" }));
  const pb = new Batch();
  const flagPole = (x: number, y: number, z: number, h: number, i: number, big = false) => {
    pb.add(new THREE.CylinderGeometry(0.05, 0.07, h, 8).translate(0, h / 2, 0), pole, mtx(x, y, z));
    pb.add(new THREE.SphereGeometry(0.1, 10, 8), M.gold, mtx(x, y + h + 0.05, z));
    (i % 2 ? penR : penS).add(x, y + h - (big ? 0.75 : 0.45), z, Math.PI * 0.5 + 0.35 * Math.sin(i * 1.7), big ? 2.6 : 1.5, big ? 1.3 : 0.8, i * 1.3, true);
  };
  let fi = 0;
  for (const x of [-14, -10.5, -3.6, 3.6, 10.5, 14]) flagPole(x, PH2 + 0.12, PZ - 0.6, 3.2, fi++);
  for (const s of [-1, 1]) for (const z of [-12, -2, 8]) flagPole(s * 13.2, GH + 0.78, z, 2.6, fi++);
  for (const s of [-1, 1]) flagPole(s * 16.6, 15 + 3.8 * 1.5, -20.6, 3.4, fi++, true);
  flagPole(0, RT + 1.36 + 1.3 * 2.75 + 1.7, DZ, 3.0, fi++, true);
  pb.build(root);
  penS.build(root, lam("pal_penS", () => ({ map: flagClothTex("#f28a1e"), side: THREE.DoubleSide })));
  penR.build(root, lam("pal_penR", () => ({ map: flagClothTex("#d8343a"), side: THREE.DoubleSide })));

  // ===== cloud layer around the giant (second stride) =====
  // a closer-toned palette than LOOK.golden.cloud: its salmon mid band and lavender belly peeked out round the lit crown
  // as magenta / blue fringes; these read as soft shading
  void LOOK;
  const maps = [0, 1, 2, 3].map((k) => cloudHD(k, { lit: "#ffe3c6", mid: "#f9cfb7", shade: "#dfc0c6" }));
  // clouds sit around the giant's shins and behind him (never between the courtyard lens and his face)
  const cl: { p: V3; w: number; k?: number }[] = [];
  const cr = prng(77);
  for (let i = 0; i < 18; i++) {
    const behind = i < 11, x = behind ? U(cr, -190, 220) : U(cr, -170, 200), z = behind ? U(cr, GIANT0[2] + 25, 300) : U(cr, 95, GIANT0[2] - 10);
    const y = behind ? U(cr, 40, 115) : U(cr, 16, 34);
    if (!behind && Math.abs(x - GIANT0[0]) < 60) continue;
    cl.push({ p: [x, y, z], w: U(cr, 60, 120) });
  }
  // the bank the second foot bursts through (sole up, right of his head, clear of the chakra hand and the face) and
  // a low belt round his knees on both sides (below the caption band in the up shot, hides the planted legs)
  // (laid out at the first, farther 13b scale and pulled in with the giant: K = SKY_K)
  const K = SKY_K, S0: V3 = [-26, 120, 140];
  for (const [p, w, k] of [[[S0[0], S0[1] - 22, S0[2] - 4], 52, 1], [[S0[0] + 15, S0[1] - 19, S0[2] - 6], 30, 2], [[S0[0] - 14, S0[1] - 21, S0[2] - 3], 32, 3],
    [[GIANT0[0] - 40, 20, GIANT0[2] - 9], 62, 0], [[GIANT0[0] + 38, 18, GIANT0[2] - 8], 60, 2]] as [V3, number, number][]) cl.push({ p: nearer(p), w: w * K, k });
  // a high deck far behind his head so the tilt-up sky is not empty
  for (const [x, y, z, w] of [[-120, 190, 380, 170], [60, 240, 420, 200], [200, 200, 360, 150], [-20, 300, 470, 230], [-230, 260, 430, 180]] as const) cl.push({ p: [x, y, z], w });
  const clouds = new CloudLayer(maps, cl);
  root.add(clouds.group);

  // gold glints (seat finials, lion heads, parasol top): little twinkles so the gilding reads in the violet shade
  const GLINTS: V3[] = [];
  {
    const SX = -4.6, SZ = -5.6, m = mtx(SX, 0, SZ, Math.atan2(-SX, -SZ));
    for (const p of [[0, 3.55, -0.55], [-0.95, 1.4, 0.38], [0.95, 1.4, 0.38]] as const) { const v = new THREE.Vector3(...p).applyMatrix4(m); GLINTS.push([v.x, v.y, v.z]); }
    const pp = new THREE.Vector3(0, 4.45, -0.85).applyMatrix4(m); GLINTS.push([pp.x, pp.y, pp.z]);
    for (const s of [-1, 1]) GLINTS.push([s * 5.05, 2.2, -8.2]);
  }
  // a ring of hero diyas on the floor around the vedi (lit for the yajna)
  const ring: { p: V3; s: number }[] = [];
  for (let i = 0; i < 20; i++) { const a = (i / 20) * Math.PI * 2 + 0.08; ring.push({ p: [Math.cos(a) * 1.5, 0, Math.sin(a) * 1.5], s: 1.5 }); }
  for (let k = 0; k < 6; k++) for (let i = 0; i < 13; i++) {
    const x = -4.2 + (i * 8.4) / 12, y = 1.2 - 0.2 * k, z = -9.6 + 0.3 * (k + 1) - 0.12;
    if (i % 2 === k % 2) ring.push({ p: [x, y, z], s: 1.2 });
  }
  for (let k = 0; k < 20; k++) ring.push({ p: [-12.4 + ((k + 0.5) * 24.8) / 20, 0.98, 12.0], s: 1.3 }); // on the top rail
  const diyas = new Diyas(ring, { poolR: 0.5 });
  root.add(diyas.group);

  const props = getInputProps() as { cast?: boolean; fxtest?: boolean };
  return {
    root,
    glows: (fr: SetFrame) => diyas.glows(fr.t, fr.cam.position, 4, 1.4),
    update: (fr: SetFrame) => {
      const t = fr.t;
      penS.update(t); penR.update(t); diyas.update(t);
      const sy = sinkY(t);
      slab.position.y = sy;
      clouds.face(fr.cam.position);
      // yajna fire (always burning in the palace)
      FX.fire(fr.out, [0, 0.58, 0], 1.45, t, { seed: 1, smoke: true });
      for (let i = 0; i < GLINTS.length; i++) FX.sparkle(fr.out, GLINTS[i], 0.32, t, { seed: i * 7 + 3, hz: 0.55, gain: 2.4 });
      // (the giant's strides, their dust and cloud bursts are staged by scenes/bali.ts, shot 13)
      // the sinking slab: cracks, dust ring at the rim, a warm glow from the shaft (Sutala below)
      const w = W();
      crackStar(fr.out, [KNEEL[0], 0, KNEEL[2]], 2.4, t, w.now - 0.05, { seed: 2, inner: (HOLE_R + 0.05) / 2.4 });
      // a low ring of small puffs round the rim, then one puff rising out of the shaft BEHIND him (0.6 m further from
      // the lens, from below the floor) so nothing drifts across his face on "below the"
      puffs(fr.out, [KNEEL[0], 0, KNEEL[2]], 2 * (HOLE_R + 0.9), t, w.now, { n: 10, dur: 0.85, spread: 0.52, lobe: 0.1, rise: 0.05, depth: 1, seed: 9 });
      const bx = KNEEL[0] - fr.cam.position.x, bz = KNEEL[2] - fr.cam.position.z, bl = Math.hypot(bx, bz) || 1;
      puffs(fr.out, [KNEEL[0] + (bx / bl) * 0.6, -0.3, KNEEL[2] + (bz / bl) * 0.6], 1.4, t, w.now + 0.45, { dur: 0.7, spread: 0.35, depth: 0.3, seed: 11 });
      if (sy < -0.05) FX.aura(fr.out, [KNEEL[0], sy + 0.3, KNEEL[2]], 2.6, t, { col: "#ffc86a", rays: 0, gain: 1.2 * clamp01(-sy / 0.6) });
      if (props.cast) previewCast(fr);
      if (props.fxtest) fxTest(fr);
    },
  };
};

// ---------------- preview-only stand-ins (DiwaliPreview props {"cast": true}); never active in the film ----------------
const previewCast = (fr: SetFrame) => {
  const { info, out, t } = fr, front = { side: false, mirror: false };
  const put = (i: number, o: ReturnType<typeof townsfolk>, okey: string, p: V3, sc: number) => {
    out.places.push(person(info, { i, o, okey }, p[0], p[1], p[2], front, { mode: "stand", expr: "smile", blink: 0 }, {}, sc));
    blob(out, p[0], p[1], p[2], sc);
  };
  put(0, { ...townsfolk(2), jacket: "#7b3fa0" }, "bali", MARKS.bali, 1.15);
  put(1, { ...KID, jacket: "#f2c94c", skin: "#5b8de0" }, "vamana", MARKS.vamana, 0.62);
  put(2, townsfolk(4), "shukra", MARKS.shukra, 1);
  for (let i = 1; i <= 6; i++) put(2 + i, townsfolk(i), "c" + i, MARKS["c" + i], 1);
  put(10, { ...KID, jacket: "#f2c94c", skin: "#5b8de0" }, "giant", GIANT, 82);
  out.places[out.places.length - 1].shadow = false; // a 150 m card at a 7 deg sun would shade a kilometre of land
  const k = [KNEEL[0] + 0.0, sinkY(t), KNEEL[2]] as V3;
  if (fr.t > 35) put(11, { ...townsfolk(2), jacket: "#7b3fa0" }, "baliK", k, 0.75);
};

// ---------------- fx test page (DiwaliPreview props {"fxtest": true}) ----------------
const fxTest = (fr: SetFrame) => {
  const { out, t, info } = fr, L = (p: number) => t % p, z = 4.5, X = [-2.4, 0, 2.4];
  // row 1 (y ~ 8.4): aura, chakra, god rays
  FX.aura(out, [X[0], 8.4, z], 2.2, t, { col: "#ffd77a" });
  FX.chakra(out, [X[1], 8.4, z], 1.4, t);
  FX.godRays(out, [X[2], 8.4, z], 3.0, t, { n: 20 });
  // row 2 (y ~ 5.6): sparkle + glitter, coins, light column (from the floor)
  FX.sparkle(out, [X[0], 5.9, z], 0.9, t, { seed: 1, hz: 0.8 });
  FX.glitter(out, [X[0], 5.4, z], 0.8, 12, t, { seed: 3 });
  FX.coins(out, [X[1], 6.6, z], L(2.4), { t0: 0, t1: 1.8, ground: 3.9, rate: 16, spread: 0.6 });
  FX.lightColumn(out, [X[2], 0, z - 0.6], 7.4, 0.9, L(3.2), { t0: 0.1 });
  // row 3 (y ~ 2.8): sparkler, water pour, beam
  FX.sparkler(out, [X[0], 3.0, z], t, { seed: 1, size: 0.7 });
  FX.waterPour(out, [X[1] - 0.1, 3.6, z], [X[1] + 0.1, 2.2, z], t, info, { width: 0.07 });
  FX.beam(out, [X[2] + 0.4, 4.3, z], [X[2] - 0.3, 1.6, z], 1.0, t, info, { gain: 1.0 });
  // row 4 (floor): fire, dust puff + ring, cracks
  FX.fire(out, [X[0], 0, z + 1.5], 1.3, t, { seed: 2, smoke: true });
  puffs(out, [X[1], 0, z + 1.5], 1.3, L(1.2), 0.05);
  puffs(out, [X[1], 0, z + 1.5], 2.2, L(1.4), 0.05, { n: 12, spread: 0.5, lobe: 0.15, depth: 1 });
  crackStar(out, [X[2], 0, z + 1.5], 0.9, L(1.5), 0.05);
  // sky: a firework show over the palace
  FX.fireworks(out, [0, 62, -110], [55, 14, 10], t, { rate: 2.5, size: [28, 46] });
};

export const SET: SetModule = { name: "palace", build, VIEWS, MARKS, KENNEY: [] };
