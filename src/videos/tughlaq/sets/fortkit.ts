// FORT kit (owner SETS-A): modelled pieces + painted textures for Tughlaqabad, 1330 (research §2): coursed quartzite
// (#8A7862 / #5C4635 / #B3A592) with a relief normal map from the SAME block layout, battered walls (78 deg outer
// face), round battered bastions with arrow-slit tiers, stringcourses and ROUNDED merlons, the pointed-arch gate with
// dressed voussoirs and lotus-bud fringe, studded treasury doors (hero "doors": nodes doorL / doorR), Ghiyasuddin's
// tomb (red sandstone battered cube, white marble bands, white dome on an octagonal drum, walled island enclosure),
// the 27-arch causeway, rocks, warm dust ground + rutted road textures (bright: long shadows read), golden haze cards
// and a sun glare star (NOINK, additive HDR).
import * as THREE from "three";
import { Batch, V, lam, quad } from "../build";
import { ctex, rng } from "../paint";
import { NOINK } from "../ink";
import {
  TAU, U, pick, jit, blotch, shadeHex, rgba, mtx, mtxE, metal, cachedGeo, rbox, bevelExtrude, latheGeo, merlonGeo, masonryTex, reliefMat,
  pointedArch, archShape, archFrameShape, ntex, flatGeo, coinPileTex, glowMat,
} from "./setsa_kit";
import type { AddFn, G } from "./setsa_kit";
import { doorTex, flagstones } from "./pal_kit";

export const FORT_COL = {
  quartz: "#8a7862", quartzDk: "#5c4635", quartzLt: "#b3a592", sandstone: "#9b4a3a", marble: "#efefea",
  earth: "#c2b090", dust: "#d6cab0", scrub: "#7c8050", iron: "#4a4650",
};
const C = FORT_COL;

// ======================================================================================================
// textures
// ======================================================================================================
/** coursed RUBBLE (Tughlaqabad quartzite, research §2: #8A7862 / #5C4635 / #B3A592): irregular rounded stones of very
 *  different sizes in broken courses, small chinking stones, thick dark recessed joints, per-stone facet shading and a
 *  matching relief normal map (1024 px = 4 m). sq = squareness of the stones (2 = round .. 5 = squared rubble). */
export const rubbleTex = (key: string, o: { course: [number, number]; width: [number, number]; cols: string[]; mortar: string; sq: number; chink: number; relief?: number; pts?: number; jit?: number; shear?: number; line?: number; fill?: [number, number]; gap?: number }) => {
  const S = 1024;
  type St = { cx: number; cy: number; pts: [number, number][]; col: string; s: number };
  const stones: St[] = [];
  {
    const r = rng([...key].reduce((h, c) => (h * 31 + c.charCodeAt(0)) >>> 0, 7) % 1000003 + 11);
    const blob = (cx: number, cy: number, rx: number, ry: number, n: number, jit: number): [number, number][] => {
      const pts: [number, number][] = [], a0 = r() * TAU, sh = U(r, -1, 1) * (o.shear ?? 0);
      for (let k = 0; k < n; k++) {
        const a = a0 + (k / n) * TAU + U(r, -0.12, 0.12) * (14 / n), c = Math.cos(a), sn = Math.sin(a), e = 2 / o.sq;
        const kk = U(r, 1 - jit, 1), py = ry * Math.sign(sn) * Math.pow(Math.abs(sn), e) * kk;
        pts.push([cx + rx * Math.sign(c) * Math.pow(Math.abs(c), e) * kk + py * sh, cy + py]);
      }
      return pts;
    };
    let y = 0;
    while (y < S) {
      const ch = Math.min(U(r, o.course[0], o.course[1]), S - y);
      if (ch < o.course[0] * 0.5) break;
      let x = U(r, 0, o.width[1]);
      const x0 = x;
      while (x < x0 + S - o.width[0] * 0.5) {
        const w = Math.min(U(r, o.width[0], o.width[1]), x0 + S - x);
        const hh = ch * U(r, o.fill?.[0] ?? 0.66, o.fill?.[1] ?? 0.97), oy = y + (ch - hh) * r();
        stones.push({ cx: x + w / 2, cy: oy + hh / 2, pts: blob(x + w / 2, oy + hh / 2, w / 2 - (o.gap ?? 5), hh / 2 - (o.gap ?? 5), o.pts ?? 14, o.jit ?? 0.12), col: jit(r, pick(r, o.cols), 0.07, 4, 0.1), s: Math.min(w, hh) });
        // chinking stones in the gap the shorter stone leaves above / below it
        if (ch - hh > 16 && r() < o.chink) { const cy2 = oy > y + 8 ? y + (oy - y) / 2 : oy + hh + (y + ch - oy - hh) / 2, cs = Math.min(ch - hh, 22); for (let k = 0; k < 2; k++) stones.push({ cx: x + w * (0.3 + 0.4 * k), cy: cy2, pts: blob(x + w * (0.3 + 0.4 * k), cy2, cs * 0.8, cs * 0.42, 9, 0.2), col: jit(r, pick(r, o.cols), 0.1, 4, 0.12), s: cs }); }
        x += w;
      }
      y += ch;
    }
  }
  const path = (g: G, st: St, ox: number, oy: number) => {
    g.beginPath();
    const n = st.pts.length;
    for (let i = 0; i < n; i++) { const a = st.pts[i], b2 = st.pts[(i + 1) % n], mx = (a[0] + b2[0]) / 2 + ox, my = (a[1] + b2[1]) / 2 + oy; if (i === 0) g.moveTo(mx, my); const c = st.pts[(i + 1) % n], d = st.pts[(i + 2) % n]; g.quadraticCurveTo(c[0] + ox, c[1] + oy, (c[0] + d[0]) / 2 + ox, (c[1] + d[1]) / 2 + oy); }
    g.closePath();
  };
  const each = (f: (st: St, ox: number, oy: number) => void) => { for (const st of stones) for (const ox of [-S, 0, S]) for (const oy of [-S, 0, S]) { if (st.cx + ox < -st.s * 2 || st.cx + ox > S + st.s * 2 || st.cy + oy < -st.s * 2 || st.cy + oy > S + st.s * 2) continue; f(st, ox, oy); } };
  const map = ctex("ft_rub_" + key, S, S, (g, r) => {
    g.fillStyle = o.mortar; g.fillRect(0, 0, S, S);
    for (let i = 0; i < 900; i++) { g.fillStyle = r() < 0.5 ? "rgba(20,16,14,0.35)" : "rgba(150,140,124,0.25)"; g.beginPath(); g.arc(U(r, 0, S), U(r, 0, S), U(r, 1, 3), 0, TAU); g.fill(); } // grit in the joints
    each((st, ox, oy) => {
      path(g, st, ox, oy); g.fillStyle = st.col; g.fill();
      g.save(); g.clip();
      const R = st.s * 0.9, gr = g.createLinearGradient(st.cx + ox - R, st.cy + oy - R, st.cx + ox + R, st.cy + oy + R);
      gr.addColorStop(0, "rgba(255,250,236,0.22)"); gr.addColorStop(0.45, "rgba(255,250,236,0)"); gr.addColorStop(0.62, "rgba(30,24,20,0)"); gr.addColorStop(1, "rgba(30,24,20,0.3)");
      g.fillStyle = gr; g.fillRect(st.cx + ox - st.s * 3, st.cy + oy - st.s * 3, st.s * 6, st.s * 6);
      if (st.s > 40 && r() < 0.6) { g.strokeStyle = "rgba(40,32,28,0.28)"; g.lineWidth = 1.6; g.beginPath(); g.moveTo(st.cx + ox + U(r, -0.4, 0.4) * st.s, st.cy + oy - st.s * 0.4); g.lineTo(st.cx + ox + U(r, -0.4, 0.4) * st.s, st.cy + oy + st.s * 0.3); g.stroke(); } // a fracture line
      for (let i = 0; i < 5; i++) { g.fillStyle = r() < 0.6 ? "rgba(40,32,28,0.3)" : "rgba(255,250,240,0.3)"; g.beginPath(); g.arc(st.cx + ox + U(r, -0.4, 0.4) * st.s * 1.5, st.cy + oy + U(r, -0.3, 0.3) * st.s, U(r, 1, 2.5), 0, TAU); g.fill(); }
      g.restore();
      path(g, st, ox, oy); g.strokeStyle = `rgba(30,24,22,${o.line ?? 0.55})`; g.lineWidth = 2.2; g.stroke();
    });
    for (let i = 0; i < 14; i++) blotch(g, U(r, 0, S), U(r, 0, S), U(r, S * 0.05, S * 0.16), 1.3, r() < 0.7 ? "60,50,42" : "230,225,210", U(r, 0.05, 0.09));
  });
  const normal = ntex("ft_rubN_" + key, S / 2, S / 2, (g) => {
    g.save(); g.scale(0.5, 0.5);
    each((st, ox, oy) => { const gr = g.createRadialGradient(st.cx + ox, st.cy + oy, st.s * 0.05, st.cx + ox, st.cy + oy, st.s * 0.75); gr.addColorStop(0, "#ffffff"); gr.addColorStop(0.6, "#dcdcdc"); gr.addColorStop(1, "#6a6a6a"); path(g, st, ox, oy); g.fillStyle = gr; g.fill(); });
    g.restore();
  }, o.relief ?? 6);
  return { map, normal };
};
/** Tughlaqabad quartzite rubble (walls, bastions): greyer stones, a few dark and a few pale ones, dark joints */
export const quartzite = () => rubbleTex("q5", { course: [48, 124], width: [52, 220], sq: 2.6, chink: 0.6, mortar: "#564a40", line: 0.45, pts: 8, jit: 0.24, shear: 0.22,
  cols: ["#8a8274", "#7f776a", "#958b7a", "#6f685c", "#a39886", "#8a7862", "#b3a592", "#6e6252", "#867c6c"], relief: 6 });
/** squared rubble (gate frames, merlons, parapets, stringcourses): larger, more regular, a paler grey-buff */
export const dressed = () => rubbleTex("d6", { course: [70, 120], width: [110, 230], sq: 4.2, chink: 0.3, mortar: "#6c6255", pts: 10, jit: 0.1, shear: 0.08, line: 0.38, fill: [0.88, 0.98], gap: 3,
  cols: ["#bdb4a4", "#c7beae", "#b1a897", "#cec5b3", "#b7ae9c"], relief: 5 }); // pale: the backlit punch parapet stays mid-value
/** red sandstone ashlar of the tomb */
export const sandstoneTex = () => masonryTex("ftSand", { S: 1024, course: [96, 120], block: [180, 320], joint: 5, irregular: 0.04, cols: ["#9b4a3a", "#a5523f", "#924436", "#a95a46"], mortar: "#6a3026", facets: 1, relief: 3.5, specks: 4, dirt: 8 });
/** warm dust ground: flat bright earth, soft broad drift, pebbles, dry grass dabs, hairline cracks (8 m per repeat) */
export const earthTex = () => ctex("ft_earth3", 1024, 1024, (g, r) => {
  g.fillStyle = C.earth; g.fillRect(0, 0, 1024, 1024);
  for (let i = 0; i < 60; i++) blotch(g, U(r, 0, 1024), U(r, 0, 1024), U(r, 40, 120), 1.3, r() < 0.55 ? "170,130,80" : "250,230,190", U(r, 0.04, 0.07)); // fine, low-contrast drift (no visible repeat)
  for (let i = 0; i < 26; i++) { // dry grass dabs
    const x = U(r, 0, 1024), y = U(r, 0, 1024);
    for (let k = 0; k < 7; k++) { g.strokeStyle = rgba(pick(r, ["#8e8a62", "#a29c72", "#7e7a56"]), 0.7); g.lineWidth = 2; g.beginPath(); g.moveTo(x, y); g.lineTo(x + U(r, -10, 10), y - U(r, 8, 18)); g.stroke(); }
  }
  for (let i = 0; i < 420; i++) { g.fillStyle = r() < 0.6 ? "rgba(120,90,60,0.4)" : "rgba(255,245,220,0.5)"; g.beginPath(); g.ellipse(U(r, 0, 1024), U(r, 0, 1024), U(r, 1.5, 4), U(r, 1, 3), r() * 3, 0, TAU); g.fill(); }
  g.strokeStyle = "rgba(130,95,60,0.25)"; g.lineWidth = 1.5;
  for (let i = 0; i < 18; i++) { let x = U(r, 0, 1024), y = U(r, 0, 1024); g.beginPath(); g.moveTo(x, y); for (let k = 0; k < 5; k++) { x += U(r, -30, 30); y += U(r, -30, 30); g.lineTo(x, y); } g.stroke(); }
});
/** the road (u across 0..1, v along, 7 x 14 m per repeat): golden sand (#d8b878: under the orange golden key a paler
 *  #d6c29a still reads salmon) with soft worn shoulders, two soft cart ruts, hoof and foot prints */
export const roadTex = () => ctex("ft_road6", 512, 1024, (g, r) => {
  g.fillStyle = "#d8b878"; g.fillRect(0, 0, 512, 1024);
  const edge = g.createLinearGradient(0, 0, 512, 0); edge.addColorStop(0, "rgba(226,208,170,0.9)"); edge.addColorStop(0.14, "rgba(226,208,170,0)"); edge.addColorStop(0.86, "rgba(226,208,170,0)"); edge.addColorStop(1, "rgba(226,208,170,0.9)");
  g.fillStyle = edge; g.fillRect(0, 0, 512, 1024);
  for (let i = 0; i < 26; i++) blotch(g, U(r, 0, 512), U(r, 0, 1024), U(r, 60, 160), 0.6, r() < 0.5 ? "160,128,80" : "240,224,184", U(r, 0.06, 0.1));
  for (const x of [150, 362]) { // soft ruts: a darker hollow with a pale lip on the sunward side
    const rut = g.createLinearGradient(x - 16, 0, x + 16, 0); rut.addColorStop(0, "rgba(130,92,56,0)"); rut.addColorStop(0.5, "rgba(130,92,56,0.36)"); rut.addColorStop(1, "rgba(130,92,56,0)");
    g.fillStyle = rut; g.fillRect(x - 16, 0, 32, 1024); g.fillStyle = "rgba(255,244,220,0.3)"; g.fillRect(x - 19, 0, 3, 1024);
  }
  for (let i = 0; i < 60; i++) { // prints
    const x = U(r, 40, 470), y = U(r, 0, 1024);
    g.fillStyle = "rgba(140,100,60,0.3)"; g.beginPath(); g.ellipse(x, y, 5, 9, U(r, -0.3, 0.3), 0, TAU); g.fill();
  }
  for (let i = 0; i < 200; i++) { g.fillStyle = r() < 0.6 ? "rgba(120,90,60,0.35)" : "rgba(255,248,230,0.5)"; g.beginPath(); g.arc(U(r, 0, 512), U(r, 0, 1024), U(r, 1, 3), 0, TAU); g.fill(); }
});
/** lime-washed stucco (city houses): warm white / pale ochre with grime streaks (one per box, world-projected) */
export const stuccoTex = (key: string, base: string) => ctex("ft_stucco_" + key, 512, 512, (g, r) => {
  g.fillStyle = base; g.fillRect(0, 0, 512, 512);
  for (let i = 0; i < 14; i++) blotch(g, U(r, 0, 512), U(r, 0, 512), U(r, 40, 140), 1.2, r() < 0.6 ? "120,90,60" : "255,250,235", U(r, 0.06, 0.12));
  for (let i = 0; i < 10; i++) { const x = U(r, 0, 512), y = U(r, 0, 300), gr = g.createLinearGradient(0, y, 0, y + 200); gr.addColorStop(0, "rgba(110,80,55,0.16)"); gr.addColorStop(1, "rgba(110,80,55,0)"); g.fillStyle = gr; g.fillRect(x, y, U(r, 8, 22), 200); }
});
/** carved cream stone frieze (u along, v across): bead mouldings top and bottom, a lotus-bud and lozenge band */
export const friezeStoneTex = () => ctex("ft_frieze", 512, 128, (g) => {
  g.fillStyle = "#d9cdb4"; g.fillRect(0, 0, 512, 128);
  g.fillStyle = "#e9dfc8"; g.fillRect(0, 0, 512, 14); g.fillStyle = "#a89a80"; g.fillRect(0, 14, 512, 4); g.fillStyle = "#e9dfc8"; g.fillRect(0, 110, 512, 12); g.fillStyle = "#a89a80"; g.fillRect(0, 108, 512, 3);
  for (let x = 8; x < 512; x += 16) { g.fillStyle = "#c2b59a"; g.beginPath(); g.arc(x, 7, 4, 0, TAU); g.fill(); g.beginPath(); g.arc(x, 117, 4, 0, TAU); g.fill(); }
  for (let x = 0; x < 512; x += 64) {
    g.fillStyle = "#b8aa8e"; g.beginPath(); g.moveTo(x + 32, 30); g.quadraticCurveTo(x + 56, 64, x + 32, 98); g.quadraticCurveTo(x + 8, 64, x + 32, 30); g.fill();
    g.fillStyle = "#e6dcc6"; g.beginPath(); g.moveTo(x + 32, 40); g.quadraticCurveTo(x + 46, 64, x + 32, 88); g.quadraticCurveTo(x + 18, 64, x + 32, 40); g.fill();
    g.fillStyle = "#a89a80"; g.beginPath(); g.moveTo(x, 64); g.lineTo(x + 8, 56); g.lineTo(x + 16, 64); g.lineTo(x + 8, 72); g.closePath(); g.fill();
  }
});
/** white marble with soft grey veins (tomb bands, dome) */
export const marbleTex = () => ctex("ft_marble", 512, 512, (g, r) => {
  g.fillStyle = C.marble; g.fillRect(0, 0, 512, 512);
  for (let i = 0; i < 12; i++) blotch(g, U(r, 0, 512), U(r, 0, 512), U(r, 50, 140), 1.3, "190,186,180", 0.08);
  g.lineCap = "round";
  for (let i = 0; i < 10; i++) { let x = U(r, 0, 512), y = U(r, 0, 512), a = U(r, 0, TAU); g.strokeStyle = `rgba(160,156,166,${U(r, 0.12, 0.24)})`; g.lineWidth = U(r, 1, 2); g.beginPath(); g.moveTo(x, y); for (let k = 0; k < 12; k++) { a += U(r, -0.5, 0.5); x += Math.cos(a) * 18; y += Math.sin(a) * 18; g.lineTo(x, y); } g.stroke(); }
  g.strokeStyle = "rgba(170,166,160,0.45)"; g.lineWidth = 2; for (let y = 0; y < 512; y += 128) { g.beginPath(); g.moveTo(0, y); g.lineTo(512, y); g.stroke(); }
});
/** the sun glare star: a hot core, a soft halo, 6 long rays + 6 short (additive) */
export const glareTex = () => ctex("ft_glare", 512, 512, (g) => {
  const c = 256;
  const halo = g.createRadialGradient(c, c, 0, c, c, 256); halo.addColorStop(0, "rgba(255,240,210,1)"); halo.addColorStop(0.06, "rgba(255,226,170,0.85)"); halo.addColorStop(0.2, "rgba(255,190,120,0.25)"); halo.addColorStop(1, "rgba(255,170,100,0)");
  g.fillStyle = halo; g.fillRect(0, 0, 512, 512);
  for (let k = 0; k < 12; k++) {
    const a = (k / 12) * TAU + 0.26, L = k % 2 ? 150 : 250, w = k % 2 ? 5 : 8;
    g.save(); g.translate(c, c); g.rotate(a);
    const gr = g.createLinearGradient(0, 0, L, 0); gr.addColorStop(0, "rgba(255,240,215,0.9)"); gr.addColorStop(1, "rgba(255,200,140,0)");
    g.fillStyle = gr; g.beginPath(); g.moveTo(0, -w); g.lineTo(L, 0); g.lineTo(0, w); g.closePath(); g.fill();
    g.restore();
  }
});
/** a soft round haze puff (additive dust glow; alpha in the texture) */
export const hazeTex = () => ctex("ft_haze", 256, 128, (g) => {
  const gr = g.createRadialGradient(128, 70, 4, 128, 70, 120); gr.addColorStop(0, "rgba(255,255,255,0.9)"); gr.addColorStop(0.5, "rgba(255,255,255,0.35)"); gr.addColorStop(1, "rgba(255,255,255,0)");
  g.fillStyle = gr; g.save(); g.scale(1, 0.55); g.fillRect(0, 0, 256, 256 * 1.9); g.restore();
});

// ======================================================================================================
// geometry pieces
// ======================================================================================================
export type FortMats = { wall: THREE.Material; dressed: THREE.Material; merlon: THREE.Material; slit: THREE.Material; walk: THREE.Material };
export const fortMats = (): FortMats => {
  const q = quartzite(), d = dressed();
  return {
    wall: reliefMat("ft_wallM", q, 0.9),
    dressed: reliefMat("ft_dressedM", d, 0.7),
    // merlonGeo uvs run 1.2 m per repeat: the dressed stones shrank to brick size on the merlons (review v1, frame
    // 1700); a 0.4 repeat brings them to the parapet's 3 m tile
    merlon: lam("ft_merlonM2", () => {
      const m = d.map.clone(), n = d.normal.clone();
      for (const t of [m, n]) { t.repeat.set(0.4, 0.4); t.needsUpdate = true; }
      return { map: m, normalMap: n, normalScale: new THREE.Vector2(0.6, 0.6) };
    }),
    slit: lam("ft_slit", () => ({ color: "#2e2228" })),
    // grey-buff flagstone paving (terrace, wall walks, causeway): 0.4 m courses at the 4 m tile
    walk: lam("ft_walk2", () => ({ map: flagstones("ftWalk", ["#b6ad9c", "#c0b6a5", "#aaa190", "#bab09f", "#b1a897"], "#6e665a") })),
  };
};
/** a straight battered wall segment from (x0, z0) to (x1, z1) along its OUTER face line at the walk height; the outer
 *  face leans back `batter` (rad) toward the inside; the inside is on the LEFT of the direction a->b... i.e. the
 *  normal (dz, -dx) points OUT. height h, top thickness t. World-projected uvs (4 m tile). */
export const batteredWall = (add: AddFn, mat: THREE.Material, x0: number, z0: number, x1: number, z1: number, h: number, t: number, batter = 0.21, y0 = 0) => {
  const dx = x1 - x0, dz = z1 - z0, L = Math.hypot(dx, dz), ux = dx / L, uz = dz / L, nx = uz, nz = -ux; // out normal
  const b = h * Math.tan(batter);
  const P = (s: number, out: number, y: number) => V(x0 + ux * s + nx * out, y0 + y, z0 + uz * s + nz * out);
  // outer (battered) face: bottom pushed out by b; inner face vertical at -t; top (walk) slab
  const g = new THREE.BufferGeometry();
  const quads: THREE.Vector3[][] = [
    [P(0, b, 0), P(L, b, 0), P(L, 0, h), P(0, 0, h)],             // outer
    [P(L, -t, 0), P(0, -t, 0), P(0, -t, h), P(L, -t, h)],         // inner
    [P(0, 0, h), P(L, 0, h), P(L, -t, h), P(0, -t, h)],           // top
    [P(0, -t, 0), P(0, b, 0), P(0, 0, h), P(0, -t, h)],           // end a
    [P(L, b, 0), P(L, -t, 0), P(L, -t, h), P(L, 0, h)],           // end b
  ];
  const pos: number[] = [];
  for (const [a, b2, c, d] of quads) for (const v of [a, b2, c, a, c, d]) pos.push(v.x, v.y, v.z);
  g.setAttribute("position", new THREE.Float32BufferAttribute(pos, 3));
  g.computeVertexNormals();
  boxUVWorld(g, 4);
  add(g, mat);
};
/** world-projected uvs for walls: horizontal faces use x/z, vertical faces use (along-face, y) */
export const boxUVWorld = (g: THREE.BufferGeometry, tile: number) => {
  const p = g.attributes.position as THREE.BufferAttribute, n = g.attributes.normal as THREE.BufferAttribute, uv = new Float32Array(p.count * 2);
  for (let i = 0; i < p.count; i++) {
    const nx = n.getX(i), ny = n.getY(i), nz = n.getZ(i);
    if (Math.abs(ny) > 0.75) { uv[i * 2] = p.getX(i) / tile; uv[i * 2 + 1] = p.getZ(i) / tile; continue; }
    const hl = Math.hypot(nx, nz) || 1, tx = -nz / hl, tz = nx / hl; // horizontal tangent of the face
    uv[i * 2] = (p.getX(i) * tx + p.getZ(i) * tz) / tile; uv[i * 2 + 1] = p.getY(i) / tile;
  }
  g.setAttribute("uv", new THREE.BufferAttribute(uv, 2));
  return g;
};
/** a round battered bastion at (x, z): base radius r0, top radius r1, height h; masonry uv ~4 m around; a dressed
 *  stringcourse near the top, two tiers of arrow slits (facing the outside half, around `face` +- spread), rounded
 *  merlons around the top */
export const bastion = (add: AddFn, M: FortMats, x: number, z: number, r0: number, r1: number, h: number, face = Math.PI / 2, spread = Math.PI * 0.8, y0 = 0) => {
  const seg = 40;
  const g = new THREE.CylinderGeometry(r1, r0, h, seg, 4, false).translate(0, h / 2, 0);
  const uv = g.attributes.uv as THREE.BufferAttribute, k = Math.max(1, Math.round((TAU * (r0 + r1) / 2) / 4));
  for (let i = 0; i < uv.count; i++) uv.setXY(i, uv.getX(i) * k, uv.getY(i) * (h / 4));
  add(g, M.wall, mtx(x, y0, z));
  // stringcourse (dressed, slightly proud) + top cornice
  const rAt = (y: number) => r0 + (r1 - r0) * (y / h);
  add(new THREE.CylinderGeometry(rAt(h - 1.2) + 0.12, rAt(h - 1.5) + 0.12, 0.3, seg, 1).translate(0, h - 1.35, 0), M.dressed, mtx(x, y0, z));
  add(new THREE.CylinderGeometry(r1 + 0.18, r1 + 0.12, 0.35, seg, 1).translate(0, h - 0.17, 0), M.dressed, mtx(x, y0, z));
  // arrow slits: two tiers
  for (const [yy, n] of [[h * 0.38, 7], [h * 0.68, 6]] as [number, number][]) {
    for (let i = 0; i < n; i++) {
      const a = face - spread / 2 + (spread * (i + 0.5)) / n, rr2 = rAt(yy) + 0.02, cx = x + Math.cos(a) * rr2, cz = z + Math.sin(a) * rr2;
      const yaw = -a + Math.PI / 2, tilt = Math.atan2(r0 - r1, h);
      const m = mtx(cx, y0 + yy, cz, yaw).multiply(new THREE.Matrix4().makeRotationX(-tilt));
      rbox(add, M.dressed, -0.24, 0.24, -0.75, 0.75, -0.06, 0.1, 0.04, { m });
      rbox(add, M.slit, -0.06, 0.06, -0.6, 0.6, 0.0, 0.12, 0.015, { m });
    }
  }
  // rounded merlons around the top edge
  const n = Math.round((TAU * r1) / 1.35), mg = merlonGeo(0.78, 1.05, 0.55);
  for (let i = 0; i < n; i++) { const a = (i / n) * TAU, cx = x + Math.cos(a) * (r1 - 0.25), cz = z + Math.sin(a) * (r1 - 0.25); add(mg, M.merlon, mtx(cx, y0 + h, cz, -a + Math.PI / 2)); }
  // the bastion's walk (a disc) inside the parapet
  add(cachedGeo(`bs_disc_${r1}`, () => new THREE.CircleGeometry(r1, seg).rotateX(-Math.PI / 2)), M.walk, mtx(x, y0 + h + 0.01, z));
};
/** a parapet with loopholes + rounded merlons along a line (outer edge of a wall walk); the outside on the right of
 *  a -> b... normal (dz, -dx) */
export const parapet = (add: AddFn, M: FortMats, x0: number, z0: number, x1: number, z1: number, y: number, o: { h?: number; th?: number; skip?: (x: number, z: number) => boolean; low?: [number, number, number] } = {}) => {
  const dx = x1 - x0, dz = z1 - z0, L = Math.hypot(dx, dz), yaw = Math.atan2(-dz, dx), h = o.h ?? 1.0, th = o.th ?? 0.6;
  const m0 = mtx((x0 + x1) / 2, y, (z0 + z1) / 2, yaw);
  if (o.low) { // a lower stretch (a balcony opening): local x from low[0] to low[1] at height low[2]
    const [a, b2, lh] = o.low;
    rbox(add, M.dressed, -L / 2, a, 0, h, -th / 2, th / 2, 0.04, { m: m0, tile: 3 });
    rbox(add, M.dressed, a, b2, 0, lh, -th / 2, th / 2, 0.04, { m: m0, tile: 3 });
    rbox(add, M.dressed, a - 0.06, b2 + 0.06, lh, lh + 0.1, -th / 2 - 0.08, th / 2 + 0.08, 0.04, { m: m0 }); // a coping on the low stretch
    rbox(add, M.dressed, b2, L / 2, 0, h, -th / 2, th / 2, 0.04, { m: m0, tile: 3 });
  } else rbox(add, M.dressed, -L / 2, L / 2, 0, h, -th / 2, th / 2, 0.04, { m: m0, tile: 3 });
  const n = Math.max(1, Math.round(L / 1.35)), mg = merlonGeo(0.78, 1.05, th * 0.92);
  for (let i = 0; i < n; i++) {
    const t = (i + 0.5) / n, x = x0 + dx * t, z = z0 + dz * t;
    if (o.skip?.(x, z)) continue;
    if (o.low) { const lx = (t - 0.5) * L; if (lx > o.low[0] - 0.45 && lx < o.low[1] + 0.45) continue; }
    add(mg, M.merlon, mtx(x, y + h, z, yaw));
    if (i % 3 === 1) rbox(add, M.slit, -0.05, 0.05, 0.25, 0.75, -th / 2 - 0.01, th / 2 + 0.01, 0.01, { m: mtx(x, y, z, yaw) }); // loophole through the parapet
  }
};

// ---------------- the gate (hero "doors" for the leaves) ----------------
export const GATE = { half: 2.7, spring: 6.2, rise: 3.1 };
/** a studded treasury door leaf (hinge on its outer edge at x = 0, the leaf spans x 0..w*s), pointed top following
 *  the arch; s = +1 right leaf (spans -x), -1 left; thickness th; local +z = outside */
export const doorLeafGeo = (w: number, s: number, th = 0.22) => {
  const top = (x: number) => { // arch height above the springing at distance x from the arch axis
    const pts = pointedArch(-GATE.half, GATE.half, GATE.spring, GATE.rise, 40);
    let best = GATE.spring; for (const [px, py] of pts) if (Math.abs(Math.abs(px) - x) < 0.08) best = Math.max(best, py);
    return best;
  };
  const sh = new THREE.Shape(); sh.moveTo(0, 0); sh.lineTo(-s * w, 0);
  for (let i = 0; i <= 16; i++) { const q = i / 16, lx = w * (1 - q); sh.lineTo(-s * lx, top(GATE.half - lx) - 0.03); }
  sh.lineTo(0, top(GATE.half) - 0.03); sh.closePath();
  const g = new THREE.ExtrudeGeometry(sh, { depth: th, bevelEnabled: false, curveSegments: 4 }).translate(0, 0, -th / 2);
  const uv = g.attributes.uv as THREE.BufferAttribute;
  for (let i = 0; i < uv.count; i++) uv.setXY(i, Math.abs(uv.getX(i)) / w, uv.getY(i) / (GATE.spring + GATE.rise));
  return g;
};
/** the two gate leaves, each in its own pivot group named doorL / doorR (hinged at the passage sides), studded iron
 *  straps as geometry. Origin = gate centre on the ground, local +z = outside. */
export const gateDoorsProp = () => {
  const g = new THREE.Group();
  const wood = lam("ft_doorWood", () => ({ map: doorTex() })), iron = metal("ft_doorIron", "#4c4852", { spec: "#8a8a96", shin: 28 });
  const stud = cachedGeo("ft_stud", () => new THREE.SphereGeometry(0.035, 8, 6, 0, TAU, 0, Math.PI / 2).rotateX(Math.PI / 2));
  for (const s of [-1, 1]) {
    const piv = new THREE.Group(); piv.name = s < 0 ? "doorL" : "doorR";
    piv.position.set(s * GATE.half, 0, 0);
    const b = new Batch();
    b.add(doorLeafGeo(GATE.half, s), wood);
    for (const y of [0.9, 2.6, 4.3, 6.0]) {
      rbox((geo, mat, m) => b.add(geo, mat, m), iron, -s * 0.05, -s * (GATE.half - 0.08), y - 0.09, y + 0.09, 0.1, 0.16, 0.02);
      for (let x = 0.25; x < GATE.half - 0.1; x += 0.32) b.add(stud, iron, mtx(-s * x, y, 0.17));
    }
    for (let y = 0.4; y < 6.6; y += 0.42) for (let x = 0.42; x < GATE.half - 0.2; x += 0.64) b.add(stud, iron, mtx(-s * x, y + 0.2, 0.12));
    // iron spikes (elephant guard) on the outer face
    for (let y = 1.6; y < 4.2; y += 0.85) for (let x = 0.5; x < GATE.half - 0.3; x += 0.8) b.add(cachedGeo("ft_spike", () => new THREE.ConeGeometry(0.06, 0.28, 6).rotateX(Math.PI / 2).translate(0, 0, 0.14)), iron, mtx(-s * x, y, 0.12));
    b.build(piv);
    g.add(piv);
  }
  return g;
};

// ---------------- Ghiyasuddin's tomb on its walled island ----------------
/** the tomb (hero-like but static): a battered red sandstone cube (walls lean ~75 deg), white marble bands and arch
 *  frames, a pointed entrance on each side, a crenellated parapet, an octagonal drum, a white marble dome with a
 *  red finial. Base centre at (x, y, z), base width w. */
export const tomb = (add: AddFn, x: number, y: number, z: number, w = 15) => {
  const sand = reliefMat("ft_sandM", sandstoneTex(), 0.5), marble = lam("ft_marbleM", () => ({ map: marbleTex() }));
  const h = w * 0.82, top = w * 0.62, dark = lam("ft_tombDark", () => ({ color: "#3a2a2e" }));
  // the battered body: a 4-sided frustum (flat sides), uv world-projected
  const body = flatGeo(new THREE.CylinderGeometry(top / Math.SQRT2, w / Math.SQRT2, h, 4, 1).rotateY(Math.PI / 4).translate(0, h / 2, 0));
  boxUVWorld(body, 4); add(body, sand, mtx(x, y, z));
  const lean = Math.atan2((w - top) / 2, h);
  for (let side = 0; side < 4; side++) {
    const yaw = (side * Math.PI) / 2, m = (lx: number, ly: number, lz: number) => mtx(x, y, z, yaw).multiply(mtx(lx, ly, lz)).multiply(new THREE.Matrix4().makeRotationX(-lean));
    const off = (yy: number) => w / 2 - (w - top) / 2 * (yy / h) + 0.02;
    // horizontal marble bands (two) along this face
    for (const yy of [h * 0.42, h * 0.78]) rbox(add, marble, -(off(yy)) + 0.1, off(yy) - 0.1, -0.22, 0.22, -0.04, 0.06, 0.03, { m: m(0, yy, off(yy)) });
    // the entrance: a recessed pointed arch framed in marble with a dark doorway
    const fm = m(0, 0, off(h * 0.3));
    add(bevelExtrude(archFrameShape(1.25, 0.35, 0, h * 0.42, h * 0.2), 0.12, 0.03, 1), marble, fm);
    add(new THREE.ShapeGeometry(archShape(1.25, 0, h * 0.42, h * 0.2), 12), dark, fm.clone().multiply(mtx(0, 0, -0.05)));
    // small arched panels flanking the entrance (marble frames)
    for (const sx of [-1, 1]) {
      const pm = m(sx * w * 0.3, h * 0.5, off(h * 0.6));
      add(bevelExtrude(archFrameShape(0.45, 0.12, 0, 0.9, 0.45), 0.08, 0.02, 1), marble, pm);
    }
  }
  // parapet with small rounded merlons, octagonal drum, the dome, the finial
  const py = y + h;
  rbox(add, sand, -top / 2 - 0.2, top / 2 + 0.2, py - 0.1, py + 0.6, -top / 2 - 0.2, top / 2 + 0.2, 0.05, { m: mtx(x, 0, z), tile: 2 });
  const mg = merlonGeo(0.5, 0.7, 0.3);
  for (let side = 0; side < 4; side++) for (let i = 0; i < Math.round(top / 0.8); i++) {
    const yaw = (side * Math.PI) / 2, lx = -top / 2 + (i + 0.5) * (top / Math.round(top / 0.8));
    add(mg, sand, mtx(x, py + 0.6, z, yaw).multiply(mtx(lx, 0, top / 2 + 0.05)));
  }
  const dr = top * 0.42;
  add(latheGeo("ft_drum", [[dr * 1.08, 0], [dr * 1.08, 0.3], [dr, 0.4], [dr, 1.5], [dr * 1.06, 1.6], [dr * 1.06, 1.8], [0, 1.8]], 8, true), marble, mtx(x, py + 0.6, z));
  add(latheGeo("ft_dome", [[1, 0], [1.0, 0.1], [0.97, 0.32], [0.88, 0.55], [0.72, 0.76], [0.5, 0.92], [0.25, 1.02], [0.06, 1.07], [0, 1.08]].map(([a, c]) => [a, c] as [number, number]), 32), marble, mtx(x, py + 2.4, z, 0, dr * 1.02, dr * 0.95, dr * 1.02));
  add(latheGeo("ft_finial", [[0, 0], [0.35, 0], [0.45, 0.25], [0.3, 0.55], [0.42, 0.75], [0.2, 1.0], [0.1, 1.5], [0, 1.7]], 12), lam("ft_finialRed", () => ({ color: "#8e3a2e" })), mtx(x, py + 2.4 + dr * 1.0, z, 0, dr * 0.18));
};

/** rocks: a lumpy flat-shaded boulder (icosahedron with deterministic noise) of size s */
export const rockGeo = (seed: number) => cachedGeo("ft_rock" + (seed % 6), () => {
  const g = new THREE.IcosahedronGeometry(1, 1), p = g.attributes.position as THREE.BufferAttribute;
  for (let i = 0; i < p.count; i++) {
    const x = p.getX(i), y = p.getY(i), z = p.getZ(i);
    const k = 1 + 0.22 * Math.sin(x * 3.1 + seed) * Math.cos(z * 2.7 + seed * 1.3) + 0.12 * Math.sin(y * 4.3 + seed * 2.1);
    p.setXYZ(i, x * k, Math.max(-0.2, y * k * 0.7), z * k);
  }
  return flatGeo(g);
});

// ======================================================================================================
// sky FX owned by the set: a glare star at the sun and golden haze cards (NOINK, additive)
// ======================================================================================================
export class SunFX {
  group = new THREE.Group();
  private glare: THREE.Mesh; private haze: THREE.Mesh[] = [];
  constructor(hazeSpots: { p: [number, number, number]; w: number; h: number }[], private gain = 1) {
    this.glare = new THREE.Mesh(new THREE.PlaneGeometry(1, 1), new THREE.MeshBasicMaterial({ map: glareTex(), transparent: true, depthWrite: false, blending: THREE.AdditiveBlending, fog: false, color: new THREE.Color(1.6, 1.25, 0.9) }));
    this.glare.renderOrder = 8; this.group.add(this.glare);
    const hm = new THREE.MeshBasicMaterial({ map: hazeTex(), transparent: true, depthWrite: false, blending: THREE.AdditiveBlending, fog: false, color: new THREE.Color(0.2, 0.13, 0.065) });
    for (const s of hazeSpots) { const m = new THREE.Mesh(new THREE.PlaneGeometry(s.w, s.h).translate(0, s.h * 0.4, 0), hm); m.position.set(...s.p); m.renderOrder = 7; this.haze.push(m); this.group.add(m); }
    this.group.traverse((o) => o.layers.set(NOINK));
  }
  update(cam: THREE.PerspectiveCamera, sun: THREE.Vector3 | undefined, k = 1) {
    if (!sun) { this.group.visible = false; return; }
    this.group.visible = true;
    const fwd = new THREE.Vector3(); cam.getWorldDirection(fwd);
    const back = Math.max(0, fwd.dot(sun)); // how much we look into the sun
    this.glare.position.copy(cam.position).addScaledVector(sun, 800);
    this.glare.quaternion.copy(cam.quaternion);
    const s = 800 * 0.5 * (0.8 + 0.4 * back);
    this.glare.scale.set(s, s, 1);
    (this.glare.material as THREE.MeshBasicMaterial).opacity = Math.min(0.55, back * 0.8) * this.gain * k;
    this.glare.visible = back > 0.05 && sun.y > -0.02;
    for (const m of this.haze) {
      m.rotation.y = Math.atan2(cam.position.x - m.position.x, cam.position.z - m.position.z);
      (m.material as THREE.MeshBasicMaterial).opacity = (0.12 + 0.48 * back) * k;
    }
  }
}

export { quad, U, shadeHex, mtxE, coinPileTex, glowMat, ntex };
export type { G };
