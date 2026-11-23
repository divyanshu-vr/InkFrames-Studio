// THE MODERN INDIAN KITCHEN (owner SETS-WORLD): shot 12, "Ever heard a pressure cooker whistle? That blast needs thick
// metal. A paper cooker would burst first." A sunny home kitchen today: white wall tiles with one teal band, a black
// granite platform, a black two-burner gas stove with blue flames, the classic aluminium WHISTLE COOKER (an inner lid,
// black bakelite handles, the black weight on the vent pipe) on the left ring, and beside it, on the right ring, a
// PAPER "cooker" (kraft paper folded and taped into the same shape). Behind: a steel wall rack with plates and tumblers,
// a steel masala dabba, a bowl of dal, a window with a grille onto a sunny neighbourhood. No brands, logos, lettering,
// deity calendars or icons; the cooker never looks like a bomb (pressure leaves through the whistle, as in life).
// The set animates itself on the words (KITCHEN_CUE): the whistle weight lifts and rattles on "whistle", again on
// "blast" and a third time on "metal" (the scene's x1 / x2 / x3 counter); the paper cooker swells and bursts open on
// "burst" (the scene adds the steam jet, the counter and the burst puff: fx2 steam / puffs at POINTS.steam /
// paperCooker). Scenes may re-time any cue by assigning it (explain.ts: KITCHEN_CUE.metal = ...).
// The cooker LID is the incoming half of the film's ONE shape match (POINTS.cookerLid; VIEWS.lid frames it from 35 deg
// above, filling the frame width, like chart VIEWS.tube_end).
import * as THREE from "three";
import { Batch, roundBox, roundCyl } from "../build";
import { ctex, paintSurface } from "../paint";
import { atIn } from "../timing";
import type { SetModule, SetInstance, SetCtx, SetFrame, View, V3, GlowPoint } from "./types";
import { standIns } from "./standins";
import "./world_looks";
import { wm, wmap, addMesh, lathe, rod, V, clamp01, sstep, backOut, TAU, merge, hash, noise1, SURF, glowMat, softDot } from "./world_kit";

// ======================================================================================================
// layout: the tiled wall is the z = 0 plane (facing +z), the platform runs along it, top at TOP
// ======================================================================================================
const TOP = 0.86, DEPTH = 0.62;
const STOVE_H = 0.085, GRATE = TOP + STOVE_H + 0.035;   // the pots stand on the grates
const BX = 0.17, BZ = 0.31;                             // burners at (-BX, BZ) [the cooker] and (+BX, BZ) [the paper cooker]
const CR = 0.12, CH = 0.2;                              // cooker body radius / height
const LID_Y = GRATE + CH - 0.012;                       // the lid surface (inner lid, just below the rim)
const CX = -BX, PCX = BX;

export const KITCHEN_CUE = {
  /** the whistle lifts and screams (line 14 "whistle"), blows again on "blast" and a third time on "metal" (the x1 / x2 /
   *  x3 lifts); the paper cooker swells from "paper" and bursts on "burst" */
  whistle: atIn(14, "whistle") - 0.06, blast: atIn(14, "blast") - 0.04, metal: atIn(14, "metal") - 0.08,
  swell: atIn(14, "paper") - 0.1, burst: atIn(14, "burst") + 0.04,
};

// ======================================================================================================
// textures
// ======================================================================================================
/** glossy white wall tiles 15 cm, a teal band row, grout lines (1 repeat = 1.2 m x 1.2 m = 8 x 8 tiles) */
const tileSurf = (teal: boolean) => paintSurface("w_kitTiles2" + (teal ? "T" : "W"), 1024, 1024, (g, h, r) => {
  const n = 8, s = 1024 / n;
  g.fillStyle = "#d6d8d3"; g.fillRect(0, 0, 1024, 1024);
  h.fillStyle = "#606060"; h.fillRect(0, 0, 1024, 1024);
  for (let i = 0; i < n; i++) for (let j = 0; j < n; j++) {
    const x = i * s + 3, y = j * s + 3, w = s - 6;
    const k = 0.97 + r() * 0.05;
    g.fillStyle = teal ? `rgb(${Math.round(62 * k)},${Math.round(140 * k)},${Math.round(140 * k)})` : `rgb(${Math.round(241 * k)},${Math.round(241 * k)},${Math.round(236 * k)})`;
    g.fillRect(x, y, w, w);
    const gr = g.createLinearGradient(x, y, x + w, y + w); gr.addColorStop(0, "rgba(255,255,255,0.12)"); gr.addColorStop(1, "rgba(0,0,0,0.05)");
    g.fillStyle = gr; g.fillRect(x, y, w, w);
    h.fillStyle = "#a0a0a0"; h.fillRect(x + 2, y + 2, w - 4, w - 4);
  }
}, { strength: 1.6 });
/** black granite: speckled with grey, white and a little gold mica */
const graniteSurf = () => paintSurface("w_kitGranite", 1024, 1024, (g, h, r) => {
  g.fillStyle = "#1d1c1e"; g.fillRect(0, 0, 1024, 1024);
  h.fillStyle = "#808080"; h.fillRect(0, 0, 1024, 1024);
  for (let i = 0; i < 9000; i++) {
    const x = r() * 1024, y = r() * 1024, k = r(), s = 1 + r() * 3.5;
    g.fillStyle = k < 0.55 ? "rgba(70,68,72,0.9)" : k < 0.8 ? "rgba(120,118,122,0.8)" : k < 0.96 ? "rgba(200,200,205,0.75)" : "rgba(196,160,92,0.8)";
    g.fillRect(x, y, s, s);
  }
}, { strength: 0.6 });
/** kraft paper, folded: brown with crease lines, a strip of tape, no print */
const kraftTex = () => ctex("w_kitKraft", 512, 512, (g, r) => {
  g.fillStyle = "#b98c58"; g.fillRect(0, 0, 512, 512);
  for (let i = 0; i < 1600; i++) { g.fillStyle = `rgba(${r() < 0.5 ? "120,84,46" : "222,184,132"},${0.08 + r() * 0.1})`; g.fillRect(r() * 512, r() * 512, 2 + r() * 10, 1 + r() * 2); }
  // creases: a few sharp folds with a light and a dark side
  for (let k = 0; k < 7; k++) {
    const x0 = r() * 512, y0 = r() * 512, a = r() * Math.PI, L = 200 + r() * 300;
    const x1 = x0 + Math.cos(a) * L, y1 = y0 + Math.sin(a) * L;
    g.strokeStyle = "rgba(96,64,32,0.55)"; g.lineWidth = 2.5; g.beginPath(); g.moveTo(x0, y0); g.lineTo(x1, y1); g.stroke();
    g.strokeStyle = "rgba(240,210,160,0.45)"; g.lineWidth = 2; g.beginPath(); g.moveTo(x0 + 3, y0 + 3); g.lineTo(x1 + 3, y1 + 3); g.stroke();
  }
  // clear tape strips (slightly glossy, yellowed)
  for (const y of [120, 360]) { g.fillStyle = "rgba(240,224,170,0.45)"; g.fillRect(0, y, 512, 46); g.fillStyle = "rgba(255,255,255,0.18)"; g.fillRect(0, y + 6, 512, 6); }
});
/** brushed aluminium (vertical brushing for the cooker body) */
const aluTex = () => ctex("w_kitAlu", 512, 256, (g, r) => {
  g.fillStyle = "#c3c8cd"; g.fillRect(0, 0, 512, 256);
  for (let i = 0; i < 900; i++) { const v = 170 + r() * 70; g.fillStyle = `rgba(${v},${v + 3},${v + 6},0.35)`; g.fillRect(r() * 512, 0, 1 + r() * 2, 256); }
  for (let i = 0; i < 40; i++) { g.fillStyle = "rgba(120,124,128,0.12)"; g.fillRect(r() * 512, r() * 256, 30 + r() * 80, 2); }
});
/** a spun-aluminium lid: fine concentric turning rings (lathe uv v runs from the centre to the rim) */
const spunTex = () => ctex("w_kitSpun", 64, 512, (g, r) => {
  g.fillStyle = "#c9ced3"; g.fillRect(0, 0, 64, 512);
  for (let y = 0; y < 512; y += 3) { const v = 180 + r() * 60; g.fillStyle = `rgba(${v},${v + 3},${v + 6},0.5)`; g.fillRect(0, y, 64, 1 + r() * 2); }
  g.fillStyle = "rgba(90,94,98,0.35)"; for (const y of [60, 140, 330, 470]) g.fillRect(0, y, 64, 3);
});
/** the sunny view out of the window: a neighbour's pastel facade, a neem tree, a sliver of sky (painted, bright) */
const viewTex = () => ctex("w_kitView", 512, 768, (g, r) => {
  const sky = g.createLinearGradient(0, 0, 0, 300); sky.addColorStop(0, "#8fc2ec"); sky.addColorStop(1, "#d8ecf6");
  g.fillStyle = sky; g.fillRect(0, 0, 512, 768);
  g.fillStyle = "#e9c99c"; g.fillRect(170, 160, 342, 608);           // the facade
  for (let y = 210; y < 760; y += 150) for (let x = 210; x < 500; x += 110) {
    g.fillStyle = "#6f8aa0"; g.fillRect(x, y, 60, 80); g.fillStyle = "#f4ead8"; g.fillRect(x - 6, y + 80, 72, 8);
    g.strokeStyle = "#41505c"; g.lineWidth = 3; for (let k = 1; k < 4; k++) { g.beginPath(); g.moveTo(x + k * 15, y); g.lineTo(x + k * 15, y + 80); g.stroke(); }
  }
  g.fillStyle = "#d9b98a"; g.fillRect(170, 150, 342, 14);
  for (let i = 0; i < 26; i++) { // the neem
    const x = 40 + r() * 230, y = 200 + r() * 380, rr = 40 + r() * 70;
    g.fillStyle = r() < 0.5 ? "#4f8a3c" : "#6aa84c"; g.beginPath(); g.arc(x, y, rr, 0, TAU); g.fill();
  }
  g.fillStyle = "#5a4630"; g.fillRect(120, 520, 22, 248);
});

// ======================================================================================================
// views / points
// ======================================================================================================
const LID: V3 = [CX, LID_Y + 0.006, BZ];
const endView = (p: V3, d: number, el = 35, fov = 40): View => {
  const e = (el * Math.PI) / 180;
  return { pos: [p[0], p[1] + d * Math.sin(e), p[2] + d * Math.cos(e)], look: p, fov };
};
const COOKER: View = { pos: [-0.06, 1.58, 1.3], look: [-0.1, 1.1, 0.3], fov: 40 };
const VIEWS: Record<string, View> = {
  /** the cooker and the paper cooker on their rings (near-hold on the whistle; the lid at ~38 % of the frame) */
  cooker: COOKER,
  /** tighter on the cooker and its whistle */
  cooker_close: { pos: [-0.12, 1.42, 0.86], look: [-0.15, 1.12, 0.3], fov: 40 },
  /** the kitchen wide: the platform, the stove, both cookers, the rack and the window */
  kitchen_wide: { pos: [0.35, 1.62, 2.3], look: [-0.1, 1.15, 0.2], fov: 46 },
  /** THE SHAPE MATCH (in): the cooker lid from 35 deg above, filling the frame width (chart VIEWS.tube_end) */
  lid: endView(LID, 0.66),
  /** the paper cooker (its burst) */
  paper: { pos: [0.34, 1.48, 1.12], look: [0.13, 1.08, 0.3], fov: 40 },
};
const POINTS: Record<string, V3> = {
  /** the cooker (base on the ring), the lid centre (the shape match), the whistle weight, the paper cooker (base) */
  cooker: [CX, GRATE, BZ], cookerLid: LID, whistle: [CX, LID_Y + 0.07, BZ], paperCooker: [PCX, GRATE, BZ],
  /** the steam jet out of the vent under the lifted weight (fx2 steam), the paper cooker's burst centre, the flames */
  steam: [CX, LID_Y + 0.085, BZ], paperBurst: [PCX, GRATE + 0.13, BZ], flameL: [-BX, TOP + STOVE_H + 0.01, BZ], flameR: [BX, TOP + STOVE_H + 0.01, BZ],
};

// ======================================================================================================
// animation (pure in t)
// ======================================================================================================
/** the whistle weight: lift (m) and tilt (rad) */
const whistleAt = (t: number) => {
  const c = KITCHEN_CUE;
  const burst = (t0: number, dur: number) => { const u = (t - t0) / dur; return u > 0 && u < 1 ? Math.sin(Math.PI * Math.min(1, u * 3)) ** 0.5 * (1 - sstep(0.75, 1, u)) : 0; };
  // three separate lifts (the scene counts them x1 / x2 / x3): each settles back on the vent just before the next
  const d = (t0: number, next: number, dur: number) => Math.max(0.3, Math.min(dur, next - t0 - 0.08));
  const k = Math.max(burst(c.whistle, d(c.whistle, c.blast, 0.95)), 0.8 * burst(c.blast, d(c.blast, c.metal, 0.8)), burst(c.metal, 0.9));
  const rattle = k > 0 ? Math.abs(Math.sin(t * 61)) * 0.006 + Math.abs(Math.sin(t * 37 + 1)) * 0.004 : 0;
  // between the blows the weight jiggles a little (the cooker is under pressure)
  const idle = 0.0012 * Math.abs(Math.sin(t * 23)) * sstep(c.whistle - 1.2, c.whistle - 0.2, t);
  return { lift: k * 0.012 + rattle * k + idle, tilt: k * 0.12 * Math.sin(t * 47), k };
};
/** the paper cooker: swell 0..1, burst 0..1 (time since the burst, s) */
const paperAt = (t: number) => {
  const c = KITCHEN_CUE;
  const swell = t < c.burst ? 0.5 * sstep(c.swell, c.burst, t) + 0.05 * Math.sin(t * 34) * sstep(c.burst - 0.3, c.burst, t) : 0;
  return { swell, bt: t - c.burst };
};

// ======================================================================================================
// build
// ======================================================================================================
const build = (_ctx: SetCtx): SetInstance => {
  const root = new THREE.Group(), b = new Batch();
  // ---- the room: tiled wall (white, a teal band), side wall with the window, ceiling, floor ----
  const tw = tileSurf(false), tt = tileSurf(true);
  const tileM = wmap("kitTile", () => { const m = tw.map.clone(); m.repeat.set(1, 1); m.needsUpdate = true; return m; }, { rough: 0.22, spec: 0.05 },
    { normalMap: tw.normalMap, normalScale: new THREE.Vector2(0.8, 0.8) });
  const tealM = wmap("kitTeal", () => tt.map, { rough: 0.22, spec: 0.05 }, { normalMap: tt.normalMap, normalScale: new THREE.Vector2(0.8, 0.8) });
  const tilePanel = (x0: number, x1: number, y0: number, y1: number, m: THREE.Material) => {
    const g = new THREE.PlaneGeometry(x1 - x0, y1 - y0); g.translate((x0 + x1) / 2, (y0 + y1) / 2, 0);
    const uv = g.attributes.uv as THREE.BufferAttribute;
    for (let i = 0; i < uv.count; i++) uv.setXY(i, (x0 + uv.getX(i) * (x1 - x0)) / 0.8, (y0 + uv.getY(i) * (y1 - y0)) / 0.8);
    b.add(g, m);
  };
  const BAND0 = 1.3, BAND1 = 1.4;
  tilePanel(-2.4, 2.4, TOP, BAND0, tileM); tilePanel(-2.4, 2.4, BAND0, BAND1, tealM); tilePanel(-2.4, 2.4, BAND1, 2.7, tileM);
  b.add(new THREE.PlaneGeometry(4.8, TOP).translate(0, TOP / 2, 0), wm("kitWallLow", "#e9e6de", SURF.plaster));
  b.add(new THREE.PlaneGeometry(4.8, 0.3).translate(0, 2.85, 0), wm("kitWallTop", "#f1eee6", SURF.plaster));
  b.add(new THREE.PlaneGeometry(6, 6).rotateX(-Math.PI / 2).translate(0, 0, 2), wm("kitFloor", "#bfb6a6", { rough: 0.4, spec: 0.04 }));
  b.add(new THREE.PlaneGeometry(6, 6).rotateX(Math.PI / 2).translate(0, 3.0, 2), wm("kitCeil", "#f3f1ec", SURF.plaster));
  // the left wall with the window (x = -1.6, facing +x)
  {
    const WX = -1.6;
    const lw = wm("kitWallL", "#e9e6de", SURF.plaster);
    b.add(new THREE.PlaneGeometry(3, 1.05).rotateY(Math.PI / 2).translate(WX, 0.525, 1.5), lw);
    b.add(new THREE.PlaneGeometry(3, 0.95).rotateY(Math.PI / 2).translate(WX, 2.525, 1.5), lw);
    b.add(new THREE.PlaneGeometry(0.6, 1.0).rotateY(Math.PI / 2).translate(WX, 1.55, 0.3), lw);
    b.add(new THREE.PlaneGeometry(1.2, 1.0).rotateY(Math.PI / 2).translate(WX, 1.55, 2.4), lw);
    // the window opening z in [0.6, 1.8], y in [1.05, 2.05]: frame, grille, the bright view behind
    const frameM = wm("kitWinFrame", "#e8e4dc", { rough: 0.5, spec: 0.04 });
    for (const z of [0.6, 1.2, 1.8]) b.add(roundBox([WX - 0.03, 1.05, z - 0.03], [WX + 0.04, 2.05, z + 0.03], 0.008), frameM);
    for (const y of [1.05, 2.05]) b.add(roundBox([WX - 0.03, y - 0.03, 0.6], [WX + 0.06, y + 0.03, 1.8], 0.008), frameM);
    const grille = wm("kitGrille", "#3f4a44", { metal: 0.6, rough: 0.5 });
    for (let k = 1; k < 12; k++) b.add(rod(V(WX + 0.06, 1.06, 0.6 + k * 0.1), V(WX + 0.06, 2.04, 0.6 + k * 0.1), 0.007, 0.007, 6), grille);
    b.add(rod(V(WX + 0.06, 1.55, 0.6), V(WX + 0.06, 1.55, 1.8), 0.008, 0.008, 6), grille);
    const view = new THREE.PlaneGeometry(2.4, 3.6).rotateY(Math.PI / 2).translate(WX - 1.2, 1.7, 1.2);
    addMesh(root, view, glowMat("kitView", [1.25, 1.25, 1.25], { map: viewTex() }), { cast: false, recv: false, noink: true });
    // a cotton curtain gathered at the right of the window (plain blue check)
    const cur = new THREE.PlaneGeometry(0.42, 1.15, 12, 6);
    const cp = cur.attributes.position as THREE.BufferAttribute;
    for (let i = 0; i < cp.count; i++) { const x = cp.getX(i); cp.setZ(i, 0.035 * Math.sin(x * 46)); }
    cur.computeVertexNormals(); cur.rotateY(Math.PI / 2); cur.translate(WX + 0.12, 1.5, 1.95);
    b.add(cur, wmap("kitCurtain", () => ctex("w_kitCheck", 256, 256, (g) => {
      g.fillStyle = "#dfe8f2"; g.fillRect(0, 0, 256, 256);
      g.fillStyle = "rgba(62,106,160,0.45)"; for (let k = 0; k < 256; k += 32) { g.fillRect(k, 0, 10, 256); g.fillRect(0, k, 256, 10); }
    }), SURF.cloth, { side: THREE.DoubleSide }));
  }
  // ---- the platform: black granite slab with a bullnose edge, cabinets below ----
  const gr = graniteSurf();
  const graniteM = wmap("kitGranite", () => { const m = gr.map.clone(); m.repeat.set(2, 1); m.needsUpdate = true; return m; }, { rough: 0.18, spec: 0.06 },
    { normalMap: gr.normalMap, normalScale: new THREE.Vector2(0.4, 0.4) });
  b.add(roundBox([-1.6, TOP - 0.035, 0], [2.4, TOP, DEPTH + 0.02], 0.012, 0.8), graniteM);
  b.add(roundBox([-1.6, TOP - 0.12, -0.0], [2.4, TOP, 0.03], 0.006, 0.8), graniteM); // the small skirting upstand
  const cab = wm("kitCab", "#d8cdb8", { rough: 0.5, spec: 0.04 });
  for (let k = 0; k < 6; k++) {
    const x0 = -1.58 + k * 0.6;
    b.add(roundBox([x0 + 0.01, 0.1, DEPTH - 0.04], [x0 + 0.59, TOP - 0.05, DEPTH - 0.01], 0.01), cab);
    b.add(rod(V(x0 + 0.5, TOP - 0.2, DEPTH), V(x0 + 0.5, TOP - 0.38, DEPTH), 0.007, 0.007, 8), wm("kitSteel", "#c9ced3", SURF.silver));
  }
  b.add(new THREE.BoxGeometry(4, 0.1, 0.5).translate(0.4, 0.05, DEPTH - 0.27), wm("kitPlinth", "#3a3530", SURF.paint));
  // ---- the gas stove: black glass top on a black body, two brass burners with cast-iron grates, two knobs ----
  {
    const black = wm("kitStoveBody", "#1f1f22", { rough: 0.35, spec: 0.05 });
    const glass = wm("kitStoveGlass", "#121214", { rough: 0.08, spec: 0.07 });
    b.add(roundBox([-0.38, TOP, 0.1], [0.38, TOP + STOVE_H - 0.008, 0.52], 0.02), black);
    b.add(roundBox([-0.375, TOP + STOVE_H - 0.012, 0.105], [0.375, TOP + STOVE_H, 0.515], 0.008), glass);
    const brass = wm("kitBrass", "#b98c3e", SURF.brass), iron = wm("kitGrate", "#18181a", { metal: 0.4, rough: 0.6 });
    for (const x of [-BX, BX]) {
      const y = TOP + STOVE_H;
      b.add(lathe([[0, 0], [0.06, 0], [0.062, 0.008], [0.052, 0.016], [0.04, 0.02], [0.038, 0.026], [0, 0.026]], 32).translate(x, y, BZ), brass);
      b.add(lathe([[0, 0.026], [0.03, 0.026], [0.03, 0.032], [0, 0.034]], 24).translate(x, y, BZ), wm("kitCap", "#2a2a2c", { metal: 0.5, rough: 0.5 }));
      // the grate: a ring and five prongs
      b.add(new THREE.TorusGeometry(0.12, 0.007, 6, 40).rotateX(Math.PI / 2).translate(x, y + 0.012, BZ), iron);
      for (let k = 0; k < 5; k++) {
        const a = (k / 5) * TAU + 0.3, c = Math.cos(a), s = Math.sin(a);
        b.add(roundBox([-0.006, 0, 0.055], [0.006, 0.035, 0.125], 0.003).rotateY(a).translate(x, y, BZ), iron);
        void c; void s;
      }
      // the knob at the front edge
      b.add(roundCyl(0.026, 0.026, 0.006, 24).rotateX(Math.PI / 2).translate(x, TOP + 0.04, 0.52), wm("kitKnob", "#151517", { rough: 0.4, spec: 0.05 }));
      b.add(new THREE.TorusGeometry(0.027, 0.0035, 6, 24).translate(x, TOP + 0.04, 0.523), wm("kitChrome", "#d6dadf", SURF.silver));
    }
  }
  // the blue flames: tongues round each burner (unlit HDR, NOINK), flickering
  const flameM = glowMat("kitFlame", [0.22, 0.5, 1.9], { add: true });
  const flameCore = glowMat("kitFlameCore", [0.55, 0.95, 2.4], { add: true });
  const flames: THREE.Mesh[] = [];
  for (const [x, k] of [[-BX, 1], [BX, 0.7]] as [number, number][]) {
    for (let i = 0; i < 18; i++) {
      const a = (i / 18) * TAU;
      const g = new THREE.ConeGeometry(0.008, 0.03 * k, 6, 1, true); g.translate(0, 0.015 * k, 0);
      g.rotateZ(-0.6); g.rotateY(-a); g.translate(x + Math.cos(a) * 0.04, TOP + STOVE_H + 0.018, BZ + Math.sin(a) * 0.04);
      flames.push(addMesh(root, g, i % 3 ? flameM : flameCore, { cast: false, recv: false, noink: true, order: 3 }));
    }
  }
  // ---- the whistle cooker (aluminium body, inner lid, bakelite handles, the weight on the vent) ----
  const alu = wmap("kitAlu", aluTex, { metal: 0.85, rough: 0.32 });
  const aluBright = wm("kitAluRim", "#e4e8ec", { metal: 0.9, rough: 0.22 });
  const bake = wm("kitBakelite", "#18181b", { rough: 0.3, spec: 0.05 });
  const cooker = new THREE.Group(); cooker.position.set(CX, GRATE, BZ); cooker.rotation.y = -2.21; root.add(cooker); // handles to the front-left
  addMesh(cooker, lathe([[0, 0.003], [CR * 0.82, 0.003], [CR * 0.95, 0.012], [CR, 0.04], [CR, CH - 0.015], [CR + 0.006, CH - 0.006], [CR + 0.004, CH], [CR - 0.004, CH], [CR - 0.006, CH - 0.012]], 64), alu);
  addMesh(cooker, new THREE.TorusGeometry(CR + 0.003, 0.0045, 8, 64).rotateX(Math.PI / 2).translate(0, CH - 0.002, 0), aluBright);
  // the inner lid: slightly domed, a raised boss with the vent pipe, a safety plug, the lid handle bar
  const lidG = lathe([[CR - 0.008, LID_Y - GRATE - 0.01], [CR - 0.006, LID_Y - GRATE - 0.004], [CR * 0.75, LID_Y - GRATE + 0.002], [CR * 0.3, LID_Y - GRATE + 0.007], [0, LID_Y - GRATE + 0.008]], 64);
  addMesh(cooker, lidG, wmap("kitLid", spunTex, { metal: 0.55, rough: 0.42 }));
  addMesh(cooker, new THREE.TorusGeometry(CR - 0.007, 0.0028, 6, 64).rotateX(Math.PI / 2).translate(0, LID_Y - GRATE - 0.008, 0), wm("kitGasket", "#2a2a2c", { rough: 0.8 }));
  const ly = LID_Y - GRATE + 0.008;
  addMesh(cooker, lathe([[0, ly], [0.022, ly], [0.02, ly + 0.012], [0.011, ly + 0.016], [0, ly + 0.016]], 32), aluBright);
  addMesh(cooker, roundCyl(0.0045, 0.03, 0.001, 12).translate(0, ly + 0.012, 0), aluBright);              // the vent pipe
  addMesh(cooker, roundCyl(0.008, 0.012, 0.003, 16).translate(0.055, ly - 0.003, -0.03), wm("kitPlug", "#6a6e72", { metal: 0.5, rough: 0.4 })); // safety plug
  // the lid handle: a black bar along +x from the boss out past the rim, on a steel bridge
  addMesh(cooker, roundBox([0.02, ly + 0.012, -0.016], [CR + 0.17, ly + 0.034, 0.016], 0.008), bake);
  addMesh(cooker, roundBox([0.04, ly - 0.002, -0.01], [0.09, ly + 0.014, 0.01], 0.003), aluBright);
  // the body handle under it (long, black, on a riveted steel bracket) and the small helper handle opposite
  addMesh(cooker, roundBox([CR - 0.01, CH - 0.05, -0.014], [CR + 0.03, CH - 0.02, 0.014], 0.004), aluBright);
  addMesh(cooker, roundBox([CR + 0.02, CH - 0.048, -0.019], [CR + 0.19, CH - 0.012, 0.019], 0.012), bake);
  addMesh(cooker, roundBox([-CR - 0.06, CH - 0.07, -0.026], [-CR + 0.005, CH - 0.045, 0.026], 0.01), bake);
  // the whistle weight (animated): a black cylinder with a ring knob on top
  const weight = new THREE.Group(); weight.position.set(0, ly + 0.03, 0); cooker.add(weight);
  addMesh(weight, lathe([[0, 0], [0.019, 0], [0.021, 0.006], [0.021, 0.03], [0.016, 0.036], [0.008, 0.038], [0, 0.038]], 32), wm("kitWeight", "#1e1e22", { metal: 0.5, rough: 0.35 }));
  addMesh(weight, new THREE.TorusGeometry(0.009, 0.0035, 8, 20).translate(0, 0.047, 0), wm("kitWeight", "#1e1e22", { metal: 0.5, rough: 0.35 }));
  // ---- the paper "cooker": eight kraft-paper strips (they peel open on the burst), a paper lid with a paper weight ----
  const kraft = wmap("kitKraft", kraftTex, { rough: 0.95, sheen: 0.12 }, { side: THREE.DoubleSide });
  const paper = new THREE.Group(); paper.position.set(PCX, GRATE, BZ); paper.rotation.y = 0.93; root.add(paper);
  const PR = 0.108, PH = 0.19, NS = 8;
  const strips: { m: THREE.Mesh; a: number; base: Float32Array }[] = [];
  for (let i = 0; i < NS; i++) {
    const a0 = (i / NS) * TAU, len = TAU / NS;
    const w = 1 + 0.035 * (hash(i, 7) - 0.5);
    const g = lathe([[PR * 0.85 * w, 0.004], [PR * 0.97 * w, 0.014], [PR * w, 0.04], [PR * 1.02 * w, PH * 0.5], [PR * 1.01 * w, PH - 0.02], [PR * 1.04 * w, PH - 0.006], [PR * 1.02 * w, PH]], 6, [a0, len]);
    const m = addMesh(paper, g, kraft);
    strips.push({ m, a: a0 + len / 2, base: (g.attributes.position.array as Float32Array).slice() });
  }
  addMesh(paper, new THREE.CircleGeometry(PR * 0.85, 24).rotateX(-Math.PI / 2).translate(0, 0.004, 0), kraft);
  const plid = new THREE.Group(); plid.position.set(0, PH - 0.01, 0); paper.add(plid);
  addMesh(plid, lathe([[PR * 1.02, -0.006], [PR * 0.98, 0.002], [PR * 0.5, 0.012], [0, 0.014]], 24), kraft);
  addMesh(plid, lathe([[0, 0.012], [0.02, 0.012], [0.014, 0.045], [0, 0.05]], 12), kraft);  // a folded paper "weight"
  addMesh(plid, roundBox([0.02, 0.008, -0.014], [PR + 0.14, 0.03, 0.014], 0.006), kraft);     // a rolled paper handle
  // ---- dressing on the platform ----
  const steel = wm("kitSteelPot", "#cfd4d9", { metal: 0.9, rough: 0.2 });
  // the masala dabba (round steel spice box, lid on), a bowl of yellow dal, a steel tumbler, a ladle stand
  b.add(lathe([[0, 0], [0.105, 0], [0.11, 0.01], [0.11, 0.075], [0.113, 0.08], [0.108, 0.088], [0.06, 0.092], [0, 0.093]], 48).translate(0.62, TOP, 0.34), steel);
  b.add(lathe([[0, 0], [0.06, 0], [0.085, 0.03], [0.095, 0.06], [0.09, 0.062], [0.082, 0.034], [0, 0.03]], 40).translate(-0.62, TOP, 0.38), steel);
  {
    const dal = new THREE.Group();
    const r = (k: number) => hash(k, 4);
    const lentil = wm("kitDal", "#e7b33a", { rough: 0.7 });
    const pile = lathe([[0, 0.05], [0.07, 0.048], [0.084, 0.052], [0.06, 0.062], [0, 0.066]], 24);
    b.add(pile.translate(-0.62, TOP, 0.38), lentil);
    for (let k = 0; k < 60; k++) { const a = r(k) * TAU, d = Math.sqrt(r(k + 99)) * 0.075; b.add(new THREE.SphereGeometry(0.006, 6, 4).scale(1, 0.5, 1).translate(-0.62 + Math.cos(a) * d, TOP + 0.058 + 0.008 * (1 - d / 0.075), 0.38 + Math.sin(a) * d), lentil); }
    void dal;
  }
  b.add(lathe([[0, 0], [0.034, 0], [0.04, 0.13], [0.038, 0.132], [0.032, 0.004], [0, 0.004]], 32).translate(0.86, TOP, 0.2), steel);
  b.add(lathe([[0, 0], [0.034, 0], [0.04, 0.13], [0.038, 0.132], [0.032, 0.004], [0, 0.004]], 32).translate(0.95, TOP, 0.26), steel);
  // a chopping board with chopped onion and green chillies, a knife
  b.add(roundBox([-1.05, TOP, 0.2], [-0.72, TOP + 0.02, 0.48], 0.008), wm("kitBoard", "#c9a36b", SURF.wood));
  for (let k = 0; k < 14; k++) b.add(new THREE.SphereGeometry(0.012, 6, 5).scale(1, 0.5, 1).translate(-0.97 + hash(k, 2) * 0.14, TOP + 0.024, 0.28 + hash(k, 3) * 0.14), wm("kitOnion", "#efe1ea", { rough: 0.5 }));
  for (let k = 0; k < 3; k++) b.add(rod(V(-0.82, TOP + 0.026, 0.3 + k * 0.04), V(-0.75, TOP + 0.026, 0.33 + k * 0.04), 0.006, 0.004, 8), wm("kitChilli", "#3f8f2e", { rough: 0.4, spec: 0.05 }));
  b.add(roundBox([-1.0, TOP + 0.021, 0.42], [-0.8, TOP + 0.026, 0.45], 0.002), wm("kitKnife", "#d9dde2", SURF.silver));
  // ---- the steel wall rack above the platform (in every framing): two shelves on brackets with a front rail, the
  //      tumblers, a stack of thalis, round steel dabbas, a kadai; a rail of hanging ladles and a strainer below;
  //      a plate rack with thalis on edge at the right; a tawa on its hook ----
  {
    const rx0 = -0.7, rx1 = 0.72, y1 = 1.66, y2 = 2.0, dz = 0.26;
    const bar = wm("kitRack", "#c3c8cd", SURF.silver);
    for (const y of [y1, y2]) {
      b.add(roundBox([rx0, y, 0.02], [rx1, y + 0.014, dz], 0.004), bar);
      b.add(rod(V(rx0, y + 0.055, dz), V(rx1, y + 0.055, dz), 0.0055, 0.0055, 6), bar);
      for (let x = rx0 + 0.04; x < rx1; x += 0.12) b.add(rod(V(x, y + 0.012, dz), V(x, y + 0.055, dz), 0.0035, 0.0035, 5), bar);
    }
    for (const x of [rx0 + 0.03, rx1 - 0.03]) {
      b.add(rod(V(x, y1 - 0.08, 0.015), V(x, y2 + 0.09, 0.015), 0.009, 0.009, 8), bar);
      for (const y of [y1, y2]) b.add(rod(V(x, y - 0.07, 0.015), V(x, y, dz - 0.02), 0.006, 0.006, 6), bar);
    }
    // lower shelf: six tumblers, a stack of katoris, a stack of thalis lying flat
    for (let k = 0; k < 6; k++) b.add(lathe([[0, 0], [0.03, 0], [0.036, 0.11], [0.034, 0.112], [0.028, 0.004], [0, 0.004]], 24).translate(-0.62 + k * 0.08, y1 + 0.014, 0.13), steel);
    for (let k = 0; k < 4; k++) b.add(lathe([[0, 0], [0.04, 0], [0.055, 0.035], [0.052, 0.036], [0.037, 0.004], [0, 0.004]], 24).translate(-0.08, y1 + 0.014 + k * 0.012, 0.14), steel);
    for (let k = 0; k < 6; k++) b.add(lathe([[0, 0], [0.12, 0], [0.135, 0.012], [0.13, 0.014], [0.115, 0.004], [0, 0.004]], 40).translate(0.22, y1 + 0.014 + k * 0.012, 0.14), steel);
    b.add(lathe([[0, 0], [0.08, 0.005], [0.13, 0.05], [0.14, 0.08], [0.134, 0.082], [0.12, 0.052], [0, 0.012]], 40).translate(0.52, y1 + 0.014, 0.13), steel);
    // upper shelf: round steel dabbas of three sizes, a pressure-cooker gasket box (plain), two jars of lentils
    const dab = (x: number, r: number, h: number) => b.add(lathe([[0, 0], [r, 0], [r, h], [r * 1.03, h + 0.004], [r * 0.98, h + 0.016], [r * 0.3, h + 0.02], [0, h + 0.02]], 32).translate(x, y2 + 0.014, 0.13), steel);
    dab(-0.6, 0.06, 0.12); dab(-0.46, 0.06, 0.12); dab(-0.32, 0.05, 0.1); dab(-0.2, 0.05, 0.1); dab(0.35, 0.07, 0.15); dab(0.52, 0.07, 0.15);
    const jar = wm("kitJar", "#d9e6ea", { rough: 0.08, spec: 0.08 });
    for (const [x, col] of [[0.0, "#e7b33a"], [0.13, "#7a9a3a"]] as [number, string][]) {
      b.add(lathe([[0, 0], [0.045, 0], [0.048, 0.13], [0.03, 0.14], [0, 0.14]], 24).translate(x, y2 + 0.014, 0.13), jar);
      b.add(lathe([[0, 0.004], [0.042, 0.004], [0.042, 0.09], [0, 0.09]], 20).translate(x, y2 + 0.014, 0.13), wm("kitJarFill" + col, col, { rough: 0.7 }));
      b.add(roundCyl(0.032, 0.02, 0.004, 20).translate(x, y2 + 0.15, 0.13), wm("kitJarLid", "#c03a2a", { rough: 0.4, spec: 0.05 }));
    }
    // the ladle rail under the lower shelf with S-hooks: two ladles, a perforated spoon, a strainer, a flat spatula
    const ry = y1 - 0.09;
    b.add(rod(V(rx0 + 0.05, ry, 0.06), V(rx1 - 0.05, ry, 0.06), 0.006, 0.006, 8), bar);
    for (const [k, kind] of [[0, 0], [1, 1], [2, 0], [3, 2], [4, 1]] as [number, number][]) {
      const x = -0.55 + k * 0.22, top = ry - 0.012;
      b.add(new THREE.TorusGeometry(0.012, 0.0025, 5, 14, Math.PI * 1.3).rotateY(Math.PI / 2).translate(x, ry - 0.004, 0.06), bar);
      b.add(rod(V(x, top, 0.06), V(x, top - 0.2, 0.06), 0.005, 0.0045, 6), steel);
      if (kind === 0) b.add(lathe([[0, 0], [0.04, 0.005], [0.045, 0.03], [0.042, 0.032], [0, 0.004]], 20).rotateX(-1.25).translate(x, top - 0.23, 0.07), steel);
      else if (kind === 1) b.add(roundBox([-0.03, -0.004, -0.045], [0.03, 0.004, 0.045], 0.004).rotateX(1.35).translate(x, top - 0.24, 0.062), steel);
      else { b.add(new THREE.TorusGeometry(0.055, 0.004, 6, 30).translate(x, top - 0.26, 0.065), steel); b.add(new THREE.CircleGeometry(0.054, 30).translate(x, top - 0.26, 0.064), wm("kitMesh", "#9aa0a6", { metal: 0.6, rough: 0.6 }, { side: THREE.DoubleSide })); }
    }
    // a plate rack with thalis on edge, right of the platform
    for (let k = 0; k < 7; k++) b.add(new THREE.CylinderGeometry(0.15, 0.15, 0.012, 40).rotateZ(Math.PI / 2).translate(0.95 + k * 0.05, TOP + 0.16, 0.18), steel);
    b.add(roundBox([0.9, TOP, 0.06], [1.32, TOP + 0.02, 0.3], 0.004), bar);
    for (const x of [0.92, 1.3]) for (const z of [0.08, 0.28]) b.add(rod(V(x, TOP, z), V(x, TOP + 0.2, z), 0.005, 0.005, 6), bar);
    // the tawa (black iron griddle) on a hook beside the rack
    b.add(new THREE.CylinderGeometry(0.15, 0.15, 0.008, 40).rotateX(Math.PI / 2).translate(0.95, 1.5, 0.012), wm("kitTawa", "#26262a", { metal: 0.4, rough: 0.5 }));
    b.add(roundBox([0.93, 1.65, 0.006], [0.97, 1.8, 0.018], 0.006), wm("kitTawa", "#26262a", { metal: 0.4, rough: 0.5 }));
  }
  // a few small steel containers and a glass jar of rice on the left of the stove
  for (let k = 0; k < 3; k++) b.add(lathe([[0, 0], [0.055, 0], [0.055, 0.12 - k * 0.025], [0.05, 0.125 - k * 0.025], [0, 0.125 - k * 0.025]], 32).translate(-1.3 + k * 0.13, TOP, 0.16), steel);
  b.build(root);

  return {
    root,
    update: (fr: SetFrame) => {
      const t = fr.t;
      // flames flicker (scale + a slow lean)
      flames.forEach((m, i) => { const k = 0.85 + 0.25 * Math.abs(noise1(t * 9 + i * 1.7, i)); m.scale.set(1, k, 1); });
      // the whistle weight lifts and rattles
      const W = whistleAt(t);
      weight.position.set(0, ly + 0.03 + W.lift, 0); weight.rotation.set(W.tilt, 0, W.tilt * 0.6);
      // the paper cooker: swells, then the strips peel open like petals and the lid flies up and tumbles
      const P = paperAt(t);
      for (const s of strips) {
        const pos = s.m.geometry.attributes.position as THREE.BufferAttribute, a = pos.array as Float32Array;
        const open = P.bt <= 0 ? 0 : backOut(P.bt / 0.25, 1.4) * (0.8 + 0.3 * hash(s.a * 10, 2));
        const ca = Math.cos(s.a), sa = Math.sin(s.a); // lathe phi: x = r sin(phi), z = r cos(phi)
        for (let i = 0; i < pos.count; i++) {
          let x = s.base[i * 3], y = s.base[i * 3 + 1], z = s.base[i * 3 + 2];
          const u = clamp01(y / PH), bul = Math.sin(Math.PI * u) ** 1.2;
          const k = 1 + P.swell * 0.35 * bul;
          x *= k; z *= k;
          if (open > 0) {
            // rotate outward about the strip's foot, around the tangent axis
            const radial = x * sa + z * ca, tang = x * ca - z * sa, th = open * (0.6 + 0.6 * u);
            const r2 = radial + Math.sin(th) * y * 0.9, y2 = Math.cos(th) * y;
            x = r2 * sa + tang * ca; z = r2 * ca - tang * sa; y = y2 + 0.01 * open;
          }
          a[i * 3] = x; a[i * 3 + 1] = y; a[i * 3 + 2] = z;
        }
        pos.needsUpdate = true; s.m.geometry.computeVertexNormals();
      }
      if (P.bt > 0) {
        const bt = P.bt;
        plid.position.set(0.06 * bt, PH - 0.01 + 0.9 * bt - 2.2 * bt * bt, -0.05 * bt);
        plid.rotation.set(-4 * bt, 0, 3 * bt);
        plid.visible = plid.position.y > -0.2;
      } else { plid.position.set(0, PH - 0.01 + 0.03 * P.swell, 0); plid.rotation.set(0, 0, 0.02 * P.swell * Math.sin(t * 30)); plid.visible = true; }
      standIns(fr, MARKS);
    },
    glows: (fr: SetFrame): GlowPoint[] => {
      const f = 0.85 + 0.15 * Math.abs(noise1(fr.t * 7, 3));
      return [
        { p: [-BX, TOP + STOVE_H + 0.03, BZ], col: [0.25 * f, 0.5 * f, 1.4 * f], r: 0.3 },
        { p: [BX, TOP + STOVE_H + 0.03, BZ], col: [0.18 * f, 0.36 * f, 1.0 * f], r: 0.26 },
      ];
    },
  };
};
const MARKS: Record<string, V3> = {};

export const SET: SetModule = { name: "kitchen", build, VIEWS: { default: COOKER, ...VIEWS }, MARKS, POINTS, KENNEY: [], LIGHT: "w_kitchen", T: KITCHEN_CUE.whistle + 0.25 };
void softDot; void merge; void rod;
