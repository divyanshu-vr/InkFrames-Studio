// AYODHYA (shots 2-4): Ram ki Paidi on the Saryu, Deepotsav night. A straight river along x (water y = -2.1,
// z -40..0); on both banks pale sandstone ghats step down to the water, wide lamp platforms (y = 0) carry grid patches
// of diyas, a terrace (y = 1.2) and a long row of white temple / palace facades floodlit pink, violet, gold and
// cool white (floodMat), with onion domes, Nagara shikharas and chhatris on the skyline. The river is a planar mirror
// (MirrorWater): facades, lamps and the vimana reflect as wavy streaks.
// Lamps: hero diyas (lamps.ts, real cups) around the near ghat where the lenses are, ~70k far lamps as HDR points +
// a glow quad under every patch. Ignition is timed to the words (timing.ts, evaluated lazily): scattered lamps
// always, the near rows in a fast wave on "lit lamps", then waves sweep out along both banks on "two and a half
// million", all lit by "world". The Pushpaka vimana (gilded swan-prowed flying barge, pillared pavilion with a little
// shikhara, pennants, lamp-lit gunwale) glides in on "Ayodhya ... fourteen years" and hovers off the near steps:
// vimanaAt(t) gives the deck point where the four riders stand.
import * as THREE from "three";
import { Batch, lam, V, boxGeo, quad, prop } from "../build";
import { Diyas, DiyaSpec } from "../lamps";
import { NOINK } from "../ink";
import { hh, clamp01, smooth } from "../timing";
import { ctex, rng } from "../paint";
import { MirrorWater } from "../water";
import { LampDots, PatchGlow, Dot, Patch } from "./lampfield";
import { wtx, lazy, TRS, dome, finial, shikhara, chhatri, kanguraGeo, arcadeGeo, floodMat, facadeTex, stoneTex, goldTex, lathe, flat, pick, setDetail, ChhatriMats, FacadeOpt } from "./temples";
import type { SetModule, SetInstance, SetCtx, V3, GlowPoint } from "./types";

// ---------------- layout constants ----------------
const WY = -2.1;               // water level
const HX = 0;                  // hero x: the near ghat the lenses film
const X0 = -330, X1 = 210;     // ghat riverfront
const NF = 31, FF = -63;       // facade lines (near bank fronts face -z, far bank fronts face +z)

// ---------------- timing (words, lazily) ----------------
const TT = lazy(() => {
  const lit = wtx("lit", "city", 7.62), him = wtx("him", "guide", 8.48);
  const two = wtx("two", "today", 9.82), half = wtx("half", "two", 10.34), world = wtx("world", "today", 11.3);
  const ayo = wtx("ayodhya", 0, 4.36), years = wtx("years", "ayodhya", 6.56);
  // near wave: starts at the first lamp-lighter's diya 2 f before "lit", sweeps the hero riverfront by "him"
  return { nearA: lit - 2 / 30, nearB: him + 0.3, allA: two, allB: world - 0.08, farA: half - 0.1, flyA: ayo - 0.2, flyB: years };
});
/** the first lamp-lighter (mark lit1): the "lit lamps" wave starts at her diya */
const LIT_O: [number, number] = [-10.7, 10.8];
const HERO_Z0 = -8.5;          // the hero riverfront (lit on "lit lamps") reaches into the river: the near floating lamps
/** ignition time (s) of a lamp at (x, z): a few always lit; the hero riverfront in a wave from the lamp-lighters on
 *  "lit lamps" (slow at first so it reads in the shot-3 frame, then racing along the bank); the rest in waves on
 *  "two and a half million" sweeping out along the river: near bank on "two", far bank from "half" */
const igniteAt = (x: number, z: number, seed: number) => {
  const T = TT();
  const dLit = Math.hypot(x - LIT_O[0], z - LIT_O[1]);
  if (hh(seed, 3) < 0.035 && dLit > 14) return -1;                  // a few always lit (none around the lamp-lighters)
  if (z > HERO_Z0 && z < 23 && Math.abs(x - HX) < 34) {
    // a steady front (16.5 m/s) for the first 10 m around the lamp-lighters (it reads in the shot-3 frame), then it
    // races along the bank so the whole hero riverfront is lit by "him"
    const v = 16.5, dN = 10, tN = T.nearA + dN / v;
    return (dLit <= dN ? T.nearA + dLit / v : tN + (T.nearB - tN) * Math.pow(Math.min(1, (dLit - dN) / 36), 0.8)) + 0.05 * hh(seed, 4);
  }
  const far = z < -20, d = Math.min(1, Math.abs(x - HX) / 300);
  const a = far ? T.farA : T.allA;
  return a + (T.allB - a - 0.12) * Math.pow(d, 0.8) + 0.12 * hh(seed, 5);
};

// ---------------- the vimana's path ----------------
const V_START: V3 = [5, 75, -110], V_CTRL: V3 = [-8, 24, -46], V_HOVER: V3 = [5.5, 6.0, -13.5];
const RIDE_Z = 0.75; // riders' row: deck local z (the side turned to the near bank)
const bez = (a: V3, b: V3, c: V3, k: number): V3 => [0, 1, 2].map((i) => (1 - k) * (1 - k) * a[i] + 2 * (1 - k) * k * b[i] + k * k * c[i]) as V3;
const vimanaPose = (t: number) => {
  const T = TT(), a = clamp01((t - T.flyA) / (T.flyB - T.flyA));
  const k = 1 - Math.pow(1 - smooth(a), 1.6);
  const c = bez(V_START, V_CTRL, V_HOVER, k), c2 = bez(V_START, V_CTRL, V_HOVER, Math.min(1, k + 0.02));
  const tx = c2[0] - c[0], tz = c2[2] - c[2], head = Math.atan2(-tz, tx + 1e-6);
  let dyaw = 0 - head; while (dyaw > Math.PI) dyaw -= 2 * Math.PI; while (dyaw < -Math.PI) dyaw += 2 * Math.PI;
  const settle = smooth((a - 0.55) / 0.45), yaw = head + dyaw * settle;
  const hov = smooth((t - T.flyB + 0.4) / 1.2);
  const bob = 0.11 * Math.sin(t * 1.7) * hov, sway = 0.035 * Math.sin(t * 1.1 + 0.6) * hov;
  const roll = -0.12 * (1 - settle) * Math.sin(Math.PI * a) + 0.015 * Math.sin(t * 1.3) * hov;
  return { c: [c[0], c[1] + bob, c[2]] as V3, yaw: yaw + sway, roll };
};
/** deck point (world, feet height) at the centre of the riders' row and the vimana's yaw (pure function of story time).
 *  Riders stand along the deck's long axis: p + (cos yaw, 0, -sin yaw) * k, k = -1.35, -0.45, 0.45, 1.35 (fits the
 *  vimana_ms frame; up to +-1.9 fits the deck); the row is on the side turned to the near bank (+z) once it hovers. */
export const vimanaAt = (t: number): { p: V3; yaw: number } => {
  const v = vimanaPose(t);
  return { p: [v.c[0] + Math.sin(v.yaw) * RIDE_Z, v.c[1], v.c[2] + Math.cos(v.yaw) * RIDE_Z], yaw: v.yaw };
};

// ---------------- views + marks ----------------
const VIEWS = {
  default: { pos: [-4, 2.4, 15] as V3, look: [-6, 7, -40] as V3, fov: 40 },
  vimana_arrive: { pos: [-6, 2.3, 20] as V3, look: [8, 11, -40] as V3, fov: 46 },
  vimana_ms: { pos: [5.1, 7.7, -0.3] as V3, look: [5.4, 7.55, -12.75] as V3, fov: 40 },
  // shot 3: from the inland walkway over the lamp patches toward the river: the lamp-lighters (lit1-4) at 7-12 m, the
  // patches igniting outward from lit1 on "lit lamps", the vimana hovering over the water in the upper third
  // (look y 1.6: the vimana's shikhara finial clears the top edge, the lamp-lighters' faces stay at ~51 %)
  ghat_lighting: { pos: [-14, 2.0, 17] as V3, look: [-9.5, 1.6, 10.5] as V3, fov: 40 },   // look = the lamp-lighters (balanced push)
  // shot 4: low over the near platform looking upstream (crane1-4 at 9-16 m), then a crane up and back to the aerial:
  // near-bank lamp carpet, the river of floating lamps, the floodlit far bank, sky for the "world record" fireworks
  crane_start: { pos: [7, 2.3, 15] as V3, look: [-2.3, 0.76, 9.2] as V3, fov: 40 },  // look = the family (balanced push)
  crane_end: { pos: [40, 30, 30] as V3, look: [-100, 8, -32] as V3, fov: 50 },
};
// folk1-8: the near platform in the vimana_arrive frame (shot 2); folk9-12: across the river on the far platform.
// lit1-4: the lamp-lighters of shot 3 on the walkways between the patches (lit1 lights the first lamp);
// crane1-4: a family on the walkways in the crane_start frame (shot 4)
const MARKS: Record<string, V3> = {
  folk1: [-6.6, 0, 5.8], folk2: [-6.9, 0, 4.35], folk3: [-4.8, -0.75, 2.3], folk4: [-5.6, -1.0, 1.9],
  folk5: [0.9, 0, 10.8], folk6: [-3.3, 0, 9.2], folk7: [-4.2, 0, 7.5], folk8: [-6.6, 0, 6.6],
  folk9: [-8, 0, -44.4], folk10: [-2, 0, -44.4], folk11: [6, 0, -44.4], folk12: [12, 0, -44.4],
  lit1: [LIT_O[0], 0, LIT_O[1]], lit2: [-8.7, 0, 10.8], lit3: [-7.6, 0, 7.5], lit4: [-6.6, 0, 9.3],
  crane1: [-1.4, 0, 10.8], crane2: [-3.3, 0, 9.0], crane3: [-3.3, 0, 7.2], crane4: [-4.4, 0, 7.5],
  vimana: V_HOVER,
};

// ---------------- materials + textures ----------------
const FLOODS: Record<string, [string, string]> = {
  pink: ["#ff74b4", "#b87cff"], violet: ["#a57dff", "#6670ff"], gold: ["#ffb24f", "#ff7f86"], white: ["#ffeede", "#aebcff"], rose: ["#ff8f86", "#ff6fd2"],
};
const FK = 0.72; // flood gain
type Lay = { w: number; h: number; o: FacadeOpt };
const LAYS: Record<string, Lay> = {
  pal: { w: 46, h: 15, o: { wall: "#f1e8db", trim: "#fdf8f0", band: "#e4d6c2", recess: "#3d3160", floors: 3, bays: 11, cusps: 5, gate: true, lit: 0.6, seed: 1 } },
  hav: { w: 16, h: 12, o: { wall: "#f0e4d4", trim: "#fbf5ec", band: "#e2d0ba", recess: "#3a2f5a", floors: 3, bays: 4, cusps: 3, lit: 0.55, seed: 2 } },
  hav2: { w: 22, h: 10.5, o: { wall: "#f2e9dc", trim: "#fdf8ef", band: "#e6d8c4", recess: "#3d3160", floors: 2, bays: 6, lit: 0.5, seed: 3 } },
  tmp: { w: 18, h: 9, o: { wall: "#f3ebe0", trim: "#fefaf2", band: "#e6d8c6", recess: "#3a2c58", floors: 1, bays: 3, cusps: 5, gate: true, lit: 1, seed: 4 } },
  sm: { w: 11, h: 8.5, o: { wall: "#efe2d0", trim: "#fbf4ea", band: "#dfccb4", recess: "#3a2f5a", floors: 2, bays: 3, lit: 0.45, seed: 5 } },
};
// floods shine from the ghats toward the facades: full on faces turned to the river, less elsewhere (modelling)
let BANK: 1 | -1 = 1;
const fdir = (): [number, number, number] => [0, 0.45, BANK * 0.9];
const facadeMat = (lay: string, fl: string) => {
  const L = LAYS[lay], tx = facadeTex("ayo_" + lay, L.w, L.h, L.o), [lo, hi] = FLOODS[fl];
  return floodMat(`ayo_f_${lay}_${fl}_${BANK}`, { map: tx.map, emissive: 0xffffff, emissiveMap: tx.glow, emissiveIntensity: 1.7 }, lo, hi, 0, 26, FK, fdir(), 0.45);
};
const plasterTex = () => stoneTex("ayo_plaster", "#efe4d4", "#ddcdb8", 2.0, 1.0, 0, 0.02);
const sideMat = (fl: string) => { const [lo, hi] = FLOODS[fl]; return floodMat(`ayo_side_${fl}_${BANK}`, { map: plasterTex() }, lo, hi, 0, 26, FK * 0.8, fdir(), 0.3); };
const domeMat = (fl: string) => { const [lo, hi] = FLOODS[fl]; return floodMat(`ayo_dome_${fl}_${BANK}`, { color: "#f7f2ec" }, lo, hi, 4, 34, FK * 1.05, fdir(), 0.22); };
const trimMat = (fl: string) => { const [lo, hi] = FLOODS[fl]; return floodMat(`ayo_trim_${fl}_${BANK}`, { color: "#f6efe4" }, lo, hi, 0, 26, FK, fdir(), 0.35); };
const goldMat = () => floodMat("ayo_gold", { map: goldTex("ayo") }, "#ffb040", "#ffc860", 0, 40, 0.75);
const ghatMat = () => lam("ayo_ghat", () => ({ map: stoneTex("ayo_ghat", "#d2bba2", "#a8927c", 1.0, 0.5, 0, 0.03) }));
const paveMat = () => lam("ayo_pave", () => ({ map: stoneTex("ayo_pave", "#cbb49b", "#a38d76", 1.6, 1.2, 0, 0.035) }));

// ---------------- buildings ----------------
type Blk = { x: number; lay: string; fl: string; kind: "palace" | "temple" | "haveli"; d: number };
/** lamp lines along the rooflines and floor ledges of every facade (filled by block(), ignited with the waves) */
let ROOF: { x: number; y: number; z: number }[] = [];
/** one block on a facade line: front quad (painted + window glow), plastered volume, floor ledges, kangura parapet,
 *  and its skyline (domes, shikharas, chhatris) */
const block = (b: Batch, k: Blk, zf: number, face: 1 | -1, yb: number, r: () => number) => {
  const L = LAYS[k.lay], x0 = k.x - L.w / 2, x1 = k.x + L.w / 2, h = L.h, d = k.d, zb = zf - face * d;
  const fm = facadeMat(k.lay, k.fl), sm = sideMat(k.fl), tm = trimMat(k.fl), dm = domeMat(k.fl), gm = goldMat();
  // jharokhas: projecting balconies (floor slab on brackets, canopy, little dome) under the middle-floor windows
  if (k.lay === "pal" || k.lay === "hav") {
    const lay = facadeTex("ayo_" + k.lay, L.w, L.h, L.o).layout;
    lay.wins.forEach((wn, i) => {
      const fl = Math.floor((wn.y0 - lay.pl + 0.01) / lay.fh);
      if (wn.big || fl !== 1 || i % 2) return;
      const cx = face > 0 ? x0 + (wn.x0 + wn.x1) / 2 : x1 - (wn.x0 + wn.x1) / 2, hw = (wn.x1 - wn.x0) / 2 + 0.3, y0 = yb + wn.y0;
      const zo = (dz: number) => zf + face * dz;
      b.add(boxGeo(V(cx - hw, y0 - 0.32, Math.min(zo(0), zo(0.75))), V(cx + hw, y0, Math.max(zo(0), zo(0.75))), 1), tm);
      for (const s of [-1, 1]) b.add(boxGeo(V(cx + s * (hw - 0.15) - 0.09, y0 - 0.85, Math.min(zo(0), zo(0.5))), V(cx + s * (hw - 0.15) + 0.09, y0 - 0.32, Math.max(zo(0), zo(0.5))), 1), tm);
      const top = yb + wn.spring + wn.rise + 0.25;
      b.add(flat(new THREE.CylinderGeometry((hw + 0.05) * Math.SQRT2 * 0.82, (hw + 0.25) * Math.SQRT2, 0.3, 4, 1).rotateY(Math.PI / 4)), tm,
        new THREE.Matrix4().compose(V(cx, top, zo(0.4)), new THREE.Quaternion(), V(1, 1, 0.55)));
      dome(b, dm, cx, top + 0.15, zo(0.35), 0.42, 0.62, "onion");
    });
  }
  if (face > 0) b.add(quad(V(x0, yb, zf), V(x1, yb, zf), V(x1, yb + h, zf), V(x0, yb + h, zf)), fm);
  else b.add(quad(V(x1, yb, zf), V(x0, yb, zf), V(x0, yb + h, zf), V(x1, yb + h, zf)), fm);
  b.add(boxGeo(V(x0, yb, Math.min(zb, zf - face * 0.02)), V(x1, yb + h, Math.max(zb, zf - face * 0.02)), 4), sm);
  // floor ledges + top cornice (3D relief: ink lines and shadow bands across the facade)
  const fl = L.o.floors, pl = L.o.plinth ?? 1.2, fh = (h - pl - 1.6) / fl;
  for (let f = 1; f <= fl; f++) {
    const y = yb + pl + f * fh + 0.2;
    b.add(boxGeo(V(x0 - 0.15, y, Math.min(zf, zf + face * 0.35)), V(x1 + 0.15, y + 0.2, Math.max(zf, zf + face * 0.35)), 2), tm);
    if (f < fl) for (let x = x0 + 0.2; x < x1; x += 0.5) ROOF.push({ x, y: y + 0.24, z: zf + face * 0.25 });
  }
  for (let x = x0 - 0.1; x < x1 + 0.3; x += 0.7) ROOF.push({ x: x + 0.35, y: yb + h + 1.06, z: zf + face * 0.35 });
  b.add(boxGeo(V(x0 - 0.3, yb + h - 0.05, Math.min(zf + face * 0.5, zb)), V(x1 + 0.3, yb + h + 0.3, Math.max(zf + face * 0.5, zb)), 2), tm);
  // kangura parapet along the front
  const kg = kanguraGeo(L.w + 0.6, 0.7, 0.3, 0.7, 0.42);
  b.add(kg, tm, new THREE.Matrix4().makeTranslation(x0 - 0.3, yb + h + 0.3, face > 0 ? zf + 0.2 : zf - 0.5));
  const top = yb + h + 0.3, zc = zf - face * d * 0.5, cm: ChhatriMats = { base: tm, pillar: tm, dome: dm, gold: gm };
  if (k.kind === "palace") {
    b.add(lathe([[0, 0], [4.6, 0], [4.6, 0.5], [4.1, 0.6], [4.1, 2.2], [4.5, 2.4], [4.5, 2.7], [0, 2.7]], 32), tm, TRS(k.x, top, zc));
    dome(b, dm, k.x, top + 2.7, zc, 4.1, 6.4, "onion");
    finial(b, gm, k.x, top + 2.7 + 6.2, zc, 2.6);
    for (const s of [-1, 1]) {
      const sx = k.x + s * 12.5;
      b.add(lathe([[0, 0], [2.7, 0], [2.7, 1.3], [2.9, 1.5], [0, 1.5]], 24), tm, TRS(sx, top, zc));
      dome(b, dm, sx, top + 1.5, zc, 2.5, 3.8, "onion");
      finial(b, gm, sx, top + 1.5 + 3.7, zc, 1.5);
      shikhara(b, dm, gm, k.x + s * 19.5, top, zf - face * 4.5, 3.4, 8.5, { tiers: 7 });
      chhatri(b, cm, x0 + (s < 0 ? 2.2 : L.w - 2.2), top, zf - face * 2.2, 3.0, { kind: "hemi" });
      chhatri(b, cm, k.x + s * 6.3, top, zf - face * 2.0, 2.4, { kind: "onion" });
    }
  } else if (k.kind === "temple") {
    shikhara(b, dm, gm, k.x, top, zf - face * d * 0.58, L.w * 0.5, 15 + r() * 3, { tiers: 10 });
    for (const s of [-1, 1]) shikhara(b, dm, gm, k.x + s * L.w * 0.33, top, zf - face * d * 0.5, L.w * 0.2, 6.5, { tiers: 5 });
    b.add(lathe([[0, 0], [2.8, 0], [2.8, 1.0], [0, 1.0]], 24), tm, TRS(k.x, top, zf - face * 3.4));
    dome(b, dm, k.x, top + 1.0, zf - face * 3.4, 2.7, 3.0, "hemi");
    finial(b, gm, k.x, top + 3.9, zf - face * 3.4, 1.4);
  } else {
    const n = L.w > 14 ? 2 : 1;
    for (let i = 0; i < n; i++) {
      const cx = n === 1 ? k.x + (r() < 0.5 ? -1 : 1) * (L.w / 2 - 2.2) : x0 + 2.2 + i * (L.w - 4.4);
      chhatri(b, cm, cx, top, zf - face * 2.3, 2.8, { kind: r() < 0.5 ? "hemi" : "onion" });
    }
    if (r() < 0.4) { dome(b, dm, k.x, top, zc, 2.4, 3.2, "onion"); finial(b, gm, k.x, top + 3.1, zc, 1.3); }
  }
};
/** a whole facade line from x a..b: curated hero blocks + random blocks */
const facadeRow = (b: Batch, zf: number, face: 1 | -1, yb: number, a: number, bEnd: number, hero: Blk[], seed: number) => {
  BANK = face;
  const r = rng(seed), list: Blk[] = [...hero];
  const kinds: [string, Blk["kind"]][] = [["hav", "haveli"], ["hav2", "haveli"], ["sm", "haveli"], ["tmp", "temple"], ["hav", "haveli"], ["pal", "palace"], ["sm", "haveli"]];
  const fls = Object.keys(FLOODS);
  const heroMin = Math.min(...hero.map((k) => k.x - LAYS[k.lay].w / 2)), heroMax = Math.max(...hero.map((k) => k.x + LAYS[k.lay].w / 2));
  for (const dir of [-1, 1]) {
    let x = dir < 0 ? heroMin - 1.5 : heroMax + 1.5;
    while (dir < 0 ? x > a : x < bEnd) {
      const [lay, kind] = pick(r, kinds), w = LAYS[lay].w;
      const cx = x + dir * w / 2;
      list.push({ x: cx, lay, fl: pick(r, fls), kind, d: 13 + r() * 5 });
      x += dir * (w + 1.2 + r() * 3);
    }
  }
  for (const k of list) { setDetail(face > 0 && Math.abs(k.x - HX) < 75 ? 1 : 0.5); block(b, k, zf, face, yb, r); }
  setDetail(1);
  return list;
};

// ---------------- ghats ----------------
/** steps from the water up to a platform: n steps along x0..x1, step k's tread from zs(k) toward the bank */
const steps = (b: Batch, x0: number, x1: number, zEdge: number, dir: 1 | -1, y0: number, n: number, rise: number, tread: number, m: THREE.Material) => {
  for (let k = 0; k < n; k++) {
    const za = zEdge + dir * k * tread, zb = za + dir * tread, top = y0 + (k + 1) * rise;
    b.add(boxGeo(V(x0, y0 - 1, Math.min(za, zb)), V(x1, top, Math.max(za, zb)), 4), m);
  }
};

// ---------------- the vimana ----------------
const hullTex = () => ctex("ayo_hull", 1024, 256, (g) => {
  const W = 1024, H = 256;
  const gr = g.createLinearGradient(0, 0, 0, H);
  gr.addColorStop(0, "#9a2a34"); gr.addColorStop(0.45, "#6a1a30"); gr.addColorStop(0.55, "#6a1a30"); gr.addColorStop(1, "#9a2a34");
  g.fillStyle = gr; g.fillRect(0, 0, W, H);
  for (const y0 of [0, 248]) { g.fillStyle = "#e8b850"; g.fillRect(0, y0, W, 8); }
  for (const [y0, dir] of [[10, 1], [246, -1]] as const) for (let x = 0; x < W; x += 40) { // lotus-petal frieze under the rim
    g.fillStyle = "#e9b54e"; g.beginPath(); g.moveTo(x + 3, y0); g.quadraticCurveTo(x + 20, y0 + dir * 62, x + 37, y0); g.closePath(); g.fill();
    g.fillStyle = "#7c1f30"; g.beginPath(); g.moveTo(x + 11, y0); g.quadraticCurveTo(x + 20, y0 + dir * 36, x + 29, y0); g.closePath(); g.fill();
    g.strokeStyle = "rgba(60,20,10,0.45)"; g.lineWidth = 1.5; g.beginPath(); g.moveTo(x + 3, y0); g.quadraticCurveTo(x + 20, y0 + dir * 62, x + 37, y0); g.stroke();
  }
  for (let x = 20; x < W; x += 40) for (const y of [96, 160]) { g.fillStyle = "#d9a648"; g.beginPath(); g.arc(x, y, 4, 0, Math.PI * 2); g.fill(); }
});
/** tapered tube along a curve (radius r0 -> r1), smooth normals, closed tip */
const taper = (c: THREE.Curve<THREE.Vector3>, r0: number, r1: number, n = 24, rad = 12) => {
  const tube = new THREE.TubeGeometry(c, n, 1, rad, false), p = tube.attributes.position as THREE.BufferAttribute;
  const pt = new THREE.Vector3();
  for (let i = 0; i <= n; i++) {
    c.getPointAt(i / n, pt);
    const rr = r0 + (r1 - r0) * Math.pow(i / n, 0.9);
    for (let j = 0; j <= rad; j++) {
      const idx = i * (rad + 1) + j, v = new THREE.Vector3(p.getX(idx), p.getY(idx), p.getZ(idx)).sub(pt);
      p.setXYZ(idx, pt.x + v.x * rr, pt.y + v.y * rr, pt.z + v.z * rr);
    }
  }
  tube.computeVertexNormals();
  return tube;
};
const buildVimana = () => {
  const g = new THREE.Group(), b = new Batch();
  const L = 7.6, B = 3.5, D = 1.35;
  const hull = lam("ayo_vHull", () => ({ map: hullTex() }));
  const gold = goldMat(), swan = floodMat("ayo_vSwan", { color: "#fbf7f0" }, "#ffd3a0", "#fff0d8", -1.5, 4, 0.42, [0, -0.6, 0.8], 0.45);
  const deck = lam("ayo_vDeck", () => ({ map: stoneTex("ayo_vdeck", "#d9b27a", "#a87c48", 0.6, 0.3, 0, 0.03) }));
  const red = lam("ayo_vRed", () => ({ color: "#b8342c" })), saffron = lam("ayo_vFlag", () => ({ color: "#ff9a2e", side: THREE.DoubleSide }));
  const hw = (u: number) => (B / 2) * Math.pow(Math.max(0, 1 - Math.pow(Math.abs(u), 2.4)), 0.55);
  const sheer = (u: number) => 0.55 * Math.pow(Math.abs(u), 3) + (u > 0 ? 0.25 * Math.pow(u, 6) : 0);
  const depth = (u: number) => D * Math.pow(Math.max(0, 1 - Math.pow(Math.abs(u), 3)), 0.5) + 0.02;
  // hull: elliptical half-sections along x
  const NX = 44, NT = 18, pos: number[] = [], uv: number[] = [], idx: number[] = [];
  for (let i = 0; i <= NX; i++) {
    const u = -1 + (2 * i) / NX;
    for (let j = 0; j <= NT; j++) {
      const th = -Math.PI / 2 + (Math.PI * j) / NT;
      pos.push(u * L / 2, sheer(u) - depth(u) * Math.cos(th) + 0.04, hw(u) * Math.sin(th) * (1 + 0.06 * Math.cos(th)));
      uv.push(i / NX * 4, j / NT);
    }
  }
  for (let i = 0; i < NX; i++) for (let j = 0; j < NT; j++) {
    const a = i * (NT + 1) + j, c = a + NT + 1;
    idx.push(a, c, a + 1, a + 1, c, c + 1);
  }
  const hg = new THREE.BufferGeometry();
  hg.setAttribute("position", new THREE.Float32BufferAttribute(pos, 3)); hg.setAttribute("uv", new THREE.Float32BufferAttribute(uv, 2));
  hg.setIndex(idx); hg.computeVertexNormals();
  b.add(hg, hull);
  // deck (flat at y = 0 inside the outline)
  const sh = new THREE.Shape();
  for (let i = 0; i <= 40; i++) { const u = -1 + (2 * i) / 40, x = u * L / 2 * 0.985; if (i) sh.lineTo(x, hw(u) * 0.97); else sh.moveTo(x, hw(u) * 0.97); }
  for (let i = 40; i >= 0; i--) { const u = -1 + (2 * i) / 40; sh.lineTo(u * L / 2 * 0.985, -hw(u) * 0.97); }
  const dg = new THREE.ShapeGeometry(sh, 2).rotateX(Math.PI / 2);
  const dp = dg.attributes.position as THREE.BufferAttribute;
  for (let i = 0; i < dp.count; i++) dp.setZ(i, -dp.getZ(i));
  dg.computeVertexNormals();
  const duv = dg.attributes.uv as THREE.BufferAttribute;
  for (let i = 0; i < duv.count; i++) duv.setXY(i, duv.getX(i) / 4, duv.getY(i) / 4);
  b.add(dg, deck, new THREE.Matrix4().makeTranslation(0, 0.02, 0));
  // gilded gunwale rail along the outline
  for (const s of [-1, 1]) {
    const pts: THREE.Vector3[] = [];
    for (let i = 1; i < 40; i++) { const u = -1 + (2 * i) / 40; pts.push(V(u * L / 2, sheer(u) + 0.08, s * hw(u))); }
    b.add(new THREE.TubeGeometry(new THREE.CatmullRomCurve3(pts), 60, 0.075, 8, false), gold);
    // low railing posts + top rail (crosses the riders' shins, not their bodies)
    for (let i = 4; i <= 36; i += 2) { const u = -1 + (2 * i) / 40; b.add(new THREE.CylinderGeometry(0.035, 0.04, 0.42, 6).translate(0, 0.21, 0), gold, TRS(u * L / 2, sheer(u), s * hw(u) * 0.94)); }
    const rp: THREE.Vector3[] = [];
    for (let i = 4; i <= 36; i++) { const u = -1 + (2 * i) / 40; rp.push(V(u * L / 2, sheer(u) + 0.43, s * hw(u) * 0.94)); }
    b.add(new THREE.TubeGeometry(new THREE.CatmullRomCurve3(rp), 48, 0.045, 6, false), gold);
  }
  // hamsa prow: neck, head, beak, crest
  const neck = new THREE.CatmullRomCurve3([V(3.45, 0.2, 0), V(4.1, 0.9, 0), V(4.35, 1.9, 0), V(4.1, 2.75, 0), V(4.25, 3.35, 0), V(4.55, 3.6, 0)]);
  b.add(taper(neck, 0.42, 0.17, 30, 14), swan);
  b.add(new THREE.SphereGeometry(0.3, 18, 14).scale(1.25, 0.95, 0.9), swan, TRS(4.65, 3.62, 0));
  b.add(new THREE.ConeGeometry(0.12, 0.55, 12).rotateZ(-Math.PI / 2 - 0.15), gold, TRS(5.1, 3.55, 0));
  finial(b, gold, 4.6, 3.86, 0, 0.55);
  for (const s of [-1, 1]) b.add(new THREE.TorusGeometry(0.44, 0.05, 6, 20), gold, new THREE.Matrix4().compose(V(4.05, 0.85, 0), new THREE.Quaternion().setFromEuler(new THREE.Euler(0, 0, s * 0.5 + 0.5)), V(1, 1, 1)));
  // tail feathers at the stern (fan curling up and back)
  for (let i = 0; i < 5; i++) {
    const a = (i - 2) * 0.32, tc = new THREE.CatmullRomCurve3([V(-3.5, 0.4, 0), V(-4.0, 1.1, Math.sin(a) * 0.5), V(-4.1, 1.9, Math.sin(a) * 0.9), V(-3.8, 2.5 - Math.abs(i - 2) * 0.25, Math.sin(a) * 1.15)]);
    b.add(taper(tc, 0.2, 0.06, 16, 8), i % 2 ? gold : swan);
  }
  // pavilion: 6 gilded pillars on the far half of the deck, canopy slab, small shikhara, pennants
  const px0 = -1.6, px1 = 1.0, pz0 = -1.45, pz1 = -0.2, ph = 2.45;
  b.add(boxGeo(V(px0 - 0.2, 0, pz0 - 0.2), V(px1 + 0.2, 0.16, pz1 + 0.2), 1), red);
  for (const x of [px0, (px0 + px1) / 2, px1]) for (const z of [pz0, pz1]) {
    b.add(new THREE.CylinderGeometry(0.09, 0.11, ph, 10).translate(0, ph / 2 + 0.16, 0), gold, TRS(x, 0, z));
    b.add(boxGeo(V(-0.16, 0, -0.16), V(0.16, 0.2, 0.16), 1), gold, TRS(x, 0.16, z));
  }
  const cy = ph + 0.16;
  b.add(boxGeo(V(px0 - 0.45, cy, pz0 - 0.45), V(px1 + 0.45, cy + 0.2, pz1 + 0.45), 1), red);
  b.add(flat(new THREE.CylinderGeometry(1.5, 2.15, 0.35, 4, 1).rotateY(Math.PI / 4)), gold, new THREE.Matrix4().compose(V((px0 + px1) / 2, cy + 0.37, (pz0 + pz1) / 2), new THREE.Quaternion(), V(1.15, 1, 0.62)));
  shikhara(b, red, gold, (px0 + px1) / 2, cy + 0.55, (pz0 + pz1) / 2, 1.35, 1.75, { tiers: 5 });
  for (const x of [px0 - 0.35, px1 + 0.35]) for (const z of [pz0 - 0.35, pz1 + 0.35]) {
    b.add(new THREE.CylinderGeometry(0.025, 0.025, 1.5, 6).translate(0, 0.75, 0), gold, TRS(x, cy + 0.2, z));
    const fl = new THREE.BufferGeometry();
    fl.setAttribute("position", new THREE.Float32BufferAttribute([0, 1.65, 0, 0, 1.15, 0, 0.75, 1.42, 0.08], 3));
    fl.setAttribute("uv", new THREE.Float32BufferAttribute([0, 1, 0, 0, 1, 0.5], 2)); fl.computeVertexNormals();
    b.add(fl, saffron, TRS(x, cy + 0.2, z, Math.PI));
  }
  b.build(g, true);
  // lamps on the gunwale (real diyas, no ground pools) + a warm levitation glow under the hull
  const specs: DiyaSpec[] = [];
  for (const s of [-1, 1]) for (let i = 3; i <= 37; i += 2) { const u = -1 + (2 * i) / 40; specs.push({ p: [u * L / 2, sheer(u) + 0.14, s * hw(u) * 1.0], s: 0.9 }); }
  const dy = new Diyas(specs, { poolR: 0, flameH: 0.08 });
  g.add(dy.group);
  const halo = new THREE.Mesh(new THREE.PlaneGeometry(9, 5.5).rotateX(-Math.PI / 2), new THREE.MeshBasicMaterial({
    map: ctex("ayo_vhalo", 128, 128, (c) => { const gr = c.createRadialGradient(64, 64, 0, 64, 64, 64); gr.addColorStop(0, "rgba(255,200,120,0.9)"); gr.addColorStop(0.5, "rgba(255,150,80,0.3)"); gr.addColorStop(1, "rgba(255,120,60,0)"); c.fillStyle = gr; c.fillRect(0, 0, 128, 128); }),
    color: new THREE.Color(1.4, 0.95, 0.55), transparent: true, depthWrite: false, blending: THREE.AdditiveBlending, fog: false, side: THREE.DoubleSide }));
  halo.position.y = -1.5; halo.layers.set(NOINK); halo.renderOrder = 3;
  g.add(halo);
  return { group: g, lamps: dy };
};

// ---------------- the river mirror sees the effect cards dimmed ----------------
/** Additive effect cards (fireworks, sparks, held flames: cast.ts Fx on the shared 1 x 1 card) are drawn at FX_REFLECT
 *  gain while the river renders its mirror image (water.ts mirror(), called from the water mesh's onBeforeRender), and
 *  restored right after, before the main pass draws them. At full HDR gain the "world record" bursts mirrored as white
 *  blobs in the water. STOPGAP: remove once water.ts skips / dims additive FX cards in its own mirror pass. */
const FX_REFLECT = 0.3;
const dimFxInMirror = (water: MirrorWater) => {
  const pass = water.mesh.onBeforeRender, dimmed = new Set<THREE.MeshBasicMaterial>();
  water.mesh.onBeforeRender = function (r, s, c, g, m, gr) {
    if (!(s as THREE.Scene).overrideMaterial) s.traverseVisible((o) => {
      const me = o as THREE.Mesh, mat = me.material as THREE.MeshBasicMaterial, geo = me.geometry as THREE.PlaneGeometry | undefined;
      if (!me.isMesh || !mat || Array.isArray(mat) || !mat.isMeshBasicMaterial || mat.blending !== THREE.AdditiveBlending || dimmed.has(mat)) return;
      if (geo?.parameters?.width !== 1 || geo.parameters.height !== 1) return;
      mat.color.multiplyScalar(FX_REFLECT); dimmed.add(mat);
    });
    try { pass.call(this, r, s, c, g, m, gr); } finally { for (const mat of dimmed) mat.color.multiplyScalar(1 / FX_REFLECT); dimmed.clear(); }
  };
};

// ---------------- the set ----------------
export const SET: SetModule = {
  name: "ayodhya",
  KENNEY: [],
  VIEWS,
  MARKS,
  build: (ctx: SetCtx): SetInstance => {
    const root = new THREE.Group(), b = new Batch(), r = rng(31);
    const gm = ghatMat(), pm = paveMat();
    // ---- ghats: near bank (z > 0) and far bank (z < -40) ----
    steps(b, X0 - 150, X1 + 120, -1.5, 1, WY - 0.65, 11, 0.25, 0.5, gm);              // near: water -> platform (z 4)
    b.add(boxGeo(V(X0 - 150, -1, 4), V(X1 + 120, 0, 22), 4), pm);                      // near lamp platform
    steps(b, X0 - 150, X1 + 120, 22, 1, 0, 4, 0.3, 0.5, gm);                           // up to the terrace
    b.add(boxGeo(V(X0 - 150, -1, 24), V(X1 + 120, 1.2, NF + 0.5), 4), pm);             // near terrace
    steps(b, X0 - 150, X1 + 120, -38.5, -1, WY - 0.65, 11, 0.25, 0.5, gm);            // far: water -> platform (z -44)
    b.add(boxGeo(V(X0 - 150, -1, -56), V(X1 + 120, 0, -44), 4), pm);
    steps(b, X0 - 150, X1 + 120, -56, -1, 0, 4, 0.3, 0.5, gm);
    b.add(boxGeo(V(X0 - 150, -1, FF - 0.5), V(X1 + 120, 1.2, -58), 4), pm);
    // terrace balustrades (low walls with a lamp line on top)
    BANK = 1; const bal = trimMat("white");
    b.add(boxGeo(V(X0 - 150, 1.2, 24.05), V(X1 + 120, 1.75, 24.35), 4), bal);
    b.add(boxGeo(V(X0 - 150, 1.2, -58.35), V(X1 + 120, 1.75, -58.05), 4), bal);
    // ---- facade rows (each block adds its roofline / ledge lamp line to ROOF) ----
    ROOF = [];
    const heroFar: Blk[] = [
      { x: -51, lay: "hav2", fl: "gold", kind: "haveli", d: 15 }, { x: -30.5, lay: "tmp", fl: "violet", kind: "temple", d: 16 },
      { x: 4, lay: "pal", fl: "pink", kind: "palace", d: 18 }, { x: 37.5, lay: "tmp", fl: "white", kind: "temple", d: 16 },
      { x: 56, lay: "hav", fl: "rose", kind: "haveli", d: 14 },
    ];
    facadeRow(b, FF, 1, 1.2, X0 - 90, X1 + 60, heroFar, 7);
    const heroNear: Blk[] = [{ x: -8, lay: "pal", fl: "violet", kind: "palace", d: 18 }, { x: 26, lay: "hav", fl: "gold", kind: "haveli", d: 14 }];
    facadeRow(b, NF, -1, 1.2, X0 - 90, X1 + 40, heroNear, 19);
    // the river's far end upstream: a low shore with a tree line and a few domes (closes the aerial vista)
    b.add(boxGeo(V(-720, -1, -260), V(-505, 0.6, 220), 8), pm);
    for (let i = 0; i < 40; i++) {
      const z = -200 + i * 10 + r() * 5, x = -512 - r() * 40;
      prop(b, ctx.kit, pick(r, ["nature-kit/tree_oak", "nature-kit/tree_fat", "nature-kit/tree_default", "nature-kit/tree-high-round"]), x, 0.6, z, 14 + r() * 9, r() * 6);
    }
    BANK = 1;
    for (const [z, h] of [[-48, 22], [-12, 17], [26, 25]] as const) {
      shikhara(b, domeMat("violet"), goldMat(), -548, 0.6, z, 9, h, { tiers: 9 });
    }
    // trees between and behind the rows (dark storybook canopies)
    for (let i = 0; i < 44; i++) {
      const x = X0 - 90 + r() * (X1 - X0 + 150), far = r() < 0.6, z = far ? FF - 24 - r() * 30 : NF + 22 + r() * 30;
      prop(b, ctx.kit, pick(r, ["nature-kit/tree_oak", "nature-kit/tree_fat", "nature-kit/tree_default"]), x, 1.2, z, 9 + r() * 6, r() * 6);
    }
    // a stone bridge across the river upstream (arches, parapets, lamp line): closes the vista of the aerials
    const BX = -292, bdeck = 1.6;
    BANK = 1; const bm = trimMat("white");
    b.add(arcadeGeo(56, bdeck + 3.6, 7, 8, { span: 4.6, spring: 1.6, rise: 2.4 }), gm, new THREE.Matrix4().compose(V(BX - 3.5, -3.6, 8), new THREE.Quaternion().setFromAxisAngle(V(0, 1, 0), Math.PI / 2), V(1, 1, 1)));
    for (const x of [BX - 3.5, BX + 3.2]) b.add(boxGeo(V(x, bdeck, -48), V(x + 0.3, bdeck + 0.85, 8), 2), bm);
    b.build(root);

    // ---- city glow over the far skyline upstream (additive card, no fog, NOINK) ----
    // (5 km wide with soft ends and an empty top: from the aerials its edges were visible as a flat rectangle)
    const glowT = ctex("ayo_cityglow2", 256, 256, (g) => {
      const gr = g.createLinearGradient(0, 256, 0, 0);
      gr.addColorStop(0, "rgba(255,150,110,0.85)"); gr.addColorStop(0.25, "rgba(220,110,160,0.45)"); gr.addColorStop(0.6, "rgba(150,90,200,0.12)"); gr.addColorStop(0.85, "rgba(120,80,200,0)"); gr.addColorStop(1, "rgba(120,80,200,0)");
      g.fillStyle = gr; g.fillRect(0, 0, 256, 256);
      g.globalCompositeOperation = "destination-in";
      const hz = g.createLinearGradient(0, 0, 256, 0);
      hz.addColorStop(0, "rgba(0,0,0,0)"); hz.addColorStop(0.3, "rgba(0,0,0,1)"); hz.addColorStop(0.7, "rgba(0,0,0,1)"); hz.addColorStop(1, "rgba(0,0,0,0)");
      g.fillStyle = hz; g.fillRect(0, 0, 256, 256);
      g.globalCompositeOperation = "source-over";
    });
    glowT.generateMipmaps = false; glowT.minFilter = THREE.LinearFilter; glowT.wrapS = glowT.wrapT = THREE.ClampToEdgeWrapping;
    const cg = new THREE.Mesh(new THREE.PlaneGeometry(5000, 190).translate(0, 75, 0), new THREE.MeshBasicMaterial({ map: glowT, transparent: true, depthWrite: false, blending: THREE.AdditiveBlending, fog: false, color: new THREE.Color(0.55, 0.42, 0.5) }));
    cg.position.set(-980, -20, -20); cg.rotation.y = Math.PI / 2; cg.layers.set(NOINK); cg.renderOrder = -0.6;
    root.add(cg);
    // ---- river: planar mirror ----
    const water = new MirrorWater({ x0: -700, x1: 500, z0: -39.75, z1: -0.25, y: WY, refl: [0.55, 0.9], tint: "#c9c3ea", wobble: 0.0035, streak: 0.0042, marks: 0.12, flow: [0.25, 0], chop: 0.9 });
    dimFxInMirror(water);
    root.add(water.mesh);

    // ---- lamps ----
    const heroSpecs: DiyaSpec[] = [], inkSpecs: DiyaSpec[] = [], dots: Dot[] = [], patches: Patch[] = [];
    let seed = 0;
    const isHero = (x: number, z: number) => z > -2 && z < 22 && x > -24 && x < 13;
    const addLamp = (x: number, y: number, z: number, on: number, s = 1) => {
      seed++;
      if (isHero(x, z)) {
        const near = Math.hypot(x - VIEWS.ghat_lighting.pos[0], z - VIEWS.ghat_lighting.pos[2]) < 7.5;
        (near ? inkSpecs : heroSpecs).push({ p: [x, y, z], on, s });
      } else dots.push({ x, y: y + 0.06, z, on });
    };
    // lamp patches: 8 x 8 diyas at 0.29 m on a 3.3 m grid, walkways between; two rangoli rings near the hero lens.
    // Hand-laid, not LED panels: about a third of the far patches are rangoli rings, about a third of the squares are
    // smaller 6 x 6 diamonds (turned 45 deg), and every lamp sits a little off its grid point
    const patchRows: [number, number][] = [[5.85, 0], [9.15, 0], [12.45, 0], [15.75, 0], [19.05, 0], [-46.0, 0], [-49.3, 0], [-52.6, 0]];
    const rings: [number, number][] = [[-4.95, 12.45], [1.65, 9.15]];
    const D45 = Math.SQRT1_2;
    for (const [zc, y] of patchRows) {
      for (let x = HX - 1.65 - Math.floor((HX - X0) / 3.3) * 3.3; x < X1; x += 3.3) {
        if (x < X0) continue;
        const pOn = igniteAt(x, zc, Math.round(x * 7 + zc * 131));
        const hp = hh(Math.round(x * 3.3 + zc * 17), 61);
        if (!isHero(x, zc) && hp < 0.1) continue;                         // a few missing patches: walkways, gaps
        const ring = rings.find(([rx, rz]) => Math.abs(rx - x) < 0.1 && Math.abs(rz - zc) < 0.1) || (!isHero(x, zc) && hp > 0.65);
        // (the shot-3 near field stays square: dense rows in front of the lamp-lighters, the first lamp at lit1's feet)
        const nearLens = Math.hypot(x - VIEWS.ghat_lighting.pos[0], zc - VIEWS.ghat_lighting.pos[2]) < 9;
        const diamond = !ring && !nearLens && hh(Math.round(x * 5.1 + zc * 29), 62) < 0.34;
        const ps = ring ? 2.0 : diamond ? 1.75 : 2.2;
        patches.push({ x, y, z: zc, w: ps, d: ps, on: pOn, yaw: diamond ? Math.PI / 4 : 0 });
        if (ring) {
          for (const [rad, n] of [[1.05, 26], [0.7, 18], [0.36, 9]] as const) for (let i = 0; i < n; i++) {
            const a = (i / n) * Math.PI * 2 + rad;
            addLamp(x + Math.cos(a) * rad, y, zc + Math.sin(a) * rad, pOn + 0.02 * i / n + 0.03 * hh(seed, 6));
          }
          addLamp(x, y, zc, pOn, 1.2);
          continue;
        }
        const n = diamond ? 6 : 8;
        for (let i = 0; i < n; i++) for (let j = 0; j < n; j++) {
          let ox = (i - (n - 1) / 2) * 0.29 + (hh(seed, 7) - 0.5) * 0.08, oz = (j - (n - 1) / 2) * 0.29 + (hh(seed, 8) - 0.5) * 0.08;
          if (diamond) [ox, oz] = [(ox - oz) * D45, (ox + oz) * D45];
          const lx = x + ox, lz = zc + oz;
          const heroWave = zc > HERO_Z0 && zc < 23 && Math.abs(x - HX) < 34;   // hero riverfront: a smooth front lamp by lamp
          const on = heroWave ? igniteAt(lx, lz, seed + 999) : pOn < 0 ? (hh(seed, 9) < 0.5 ? -1 : igniteAt(lx, lz, seed + 999)) : hh(seed, 12) < 0.03 ? -1 : pOn + 0.14 * hh(seed, 10);
          addLamp(lx, y, lz, on);
        }
      }
    }
    // step-edge lines on every step above the water (the Deepotsav ghats are lamps from the platform to the river)
    // and the terrace balustrades
    for (let k = 3; k <= 10; k++) for (const bank of [1, -1]) {
      const z = bank > 0 ? -1.5 + k * 0.5 + 0.25 : -38.5 - k * 0.5 - 0.25, y = -2.75 + (k + 1) * 0.25;
      for (let x = X0; x < X1; x += 0.32) addLamp(x + (hh(seed, 11) - 0.5) * 0.06, y, z, igniteAt(x, z, seed + 77));
    }
    for (const [z, y] of [[24.2, 1.75], [-58.2, 1.75]] as const) for (let x = X0; x < X1; x += 0.6) addLamp(x, y, z, igniteAt(x, z, seed + 55));
    // terrace patches (smaller, between the balustrade and the facades) and the rooflines
    for (const zc of [27.4, -60.6]) for (let x = X0 + 1; x < X1; x += 4.4) {
      const pOn = igniteAt(x, zc, Math.round(x * 13 + zc * 7));
      patches.push({ x, y: 1.2, z: zc, w: 2.6, d: 1.4, on: pOn });
      for (let i = 0; i < 9; i++) for (let j = 0; j < 5; j++) addLamp(x - 1.16 + i * 0.29, 1.2, zc - 0.58 + j * 0.29, hh(seed, 13) < 0.03 ? -1 : pOn + 0.14 * hh(seed, 14));
    }
    for (const q of ROOF) addLamp(q.x, q.y, q.z, igniteAt(q.x, q.z < -20 ? -70 : q.z, seed + 31));
    for (let z = -46; z <= 6; z += 0.5) for (const x of [-295.35, -288.65]) addLamp(x, 1.6 + 0.85, z, igniteAt(x, -20, seed + 41));
    const pool: [number, number, number] = [0.16, 0.07, 0.018];
    // floating deep-daan lamps drifting with the current (denser along both banks; the near ones are real cups)
    const floatNear: DiyaSpec[] = [], floatFar: Dot[] = [];
    // (a dense river of lights from the hero ghat upstream, x -260..60, where the shot-4 aerial looks; thinner elsewhere)
    for (let i = 0; i < 16000; i++) {
      const band = hh(i, 21), z = band < 0.4 ? -1.2 - 8 * Math.pow(hh(i, 22), 1.5) : band < 0.75 ? -38.4 + 8 * Math.pow(hh(i, 23), 1.5) : -34 + 30 * hh(i, 24);
      const up = hh(i, 27) < 0.72, x = up ? -260 + 320 * hh(i, 25) : X0 - 60 + (X1 - X0 + 60) * hh(i, 25);
      const on = hh(i, 26) < 0.1 ? -1 : igniteAt(x, z < -20 ? -45 : z, i + 5000);
      if (Math.abs(x - 6) < 40 && z > -30) floatNear.push({ p: [x, WY + 0.01, z], on, s: 0.85 }); else floatFar.push({ x, y: WY + 0.05, z, on });
    }
    const floatD = new Diyas(floatNear, { pool: [0.12, 0.05, 0.012], poolR: 0.55 });
    const floatP = new LampDots(floatFar, { size: 0.13, col: [7.0, 3.3, 0.9], minPx: 2.2 });
    const drift = new THREE.Group(); drift.add(floatD.group, floatP.points); root.add(drift);
    const hero = new Diyas(heroSpecs, { pool, poolR: 0.32 });
    const inked = new Diyas(inkSpecs, { pool, poolR: 0.32 });
    inked.group.children[0].layers.set(0); // the closest cups keep the world ink (low lenses only: see update())
    const far = new LampDots(dots, { size: 0.15, col: [7.5, 3.6, 1.0], minPx: 2.4 });
    const glow = new PatchGlow(patches, { col: [0.17, 0.065, 0.016], margin: 1.8, edge: 0.0 });
    root.add(hero.group, inked.group, far.points, glow.mesh);

    // ---- the vimana ----
    const vim = buildVimana();
    root.add(vim.group);

    const allGlows = (t: number, near: THREE.Vector3) => [...hero.glows(t, near, 6, 1.7), ...inked.glows(t, near, 4, 1.7)];
    return {
      root,
      update: (fr) => {
        const t = fr.t;
        // the shot-4 aerial: a choppier mirror (the fireworks' reflections break into shimmering streaks instead of
        // reading as white debris in the water), a warmer carpet glow under the patches and slightly bigger far lamps
        // (they carry the "two and a half million")
        const aerial = fr.id === 4;
        water.U.uStreak.value = aerial ? 0.004 : 0.0042; water.U.uWob.value = aerial ? 0.007 : 0.0035;
        // the near hero cups keep their ink only for the low lenses (shots 2-3): from the crane / aerial the ink of
        // every cup turns their patches into dark dot grids with no flames; without it they read lit like the rest
        inked.group.children[0].layers.set(aerial || fr.cam.position.y > 5 ? NOINK : 0);
        const gm = glow.mesh.material as THREE.ShaderMaterial, dm = far.points.material as THREE.ShaderMaterial;
        (gm.uniforms.uCol.value as THREE.Vector3).set(0.17, 0.065, 0.016).multiplyScalar(aerial ? 1.55 : 1);
        dm.uniforms.uSize.value = aerial ? 0.19 : 0.15;
        water.update(t); hero.update(t); inked.update(t); far.update(t); glow.update(t); vim.lamps.update(t);
        floatD.update(t); floatP.update(t); drift.position.x = 0.22 * t;
        const v = vimanaPose(t);
        vim.group.position.set(...v.c);
        vim.group.rotation.set(v.roll, v.yaw, 0, "YXZ");
        vim.group.updateMatrixWorld(true);
      },
      glows: (fr): GlowPoint[] => {
        const v = vimanaPose(fr.t);
        const near = fr.cam.getWorldDirection(new THREE.Vector3()).multiplyScalar(6).add(fr.cam.position);
        return [...allGlows(fr.t, near), { p: [v.c[0], v.c[1] + 1.2, v.c[2]], col: [1.0, 0.62, 0.3], r: 5.5 }];
      },
    };
  },
};
