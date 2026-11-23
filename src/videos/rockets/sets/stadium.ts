// THE STADIUM, today (owner SETS-WORLD): shot 17b, "...an American crowd sings about 'the rockets' red glare,' it's
// singing about the grandchild of a rocket from Mysore." A generic night stadium (VISUAL_REFS 3g): a striped turf field
// (#3E8E3A, white lines) under floodlight banks on a cantilevered roof, two tiers of stands round a rounded-rectangle bowl
// packed with crowd SILHOUETTES (#2A2A33 / navy / white shirts, hands on hearts, caps off, some holding up PHONE LIGHTS),
// a FIELD-SIZED FLAG (today's 50 stars, 13 stripes) held flat at waist height by a ring of people and rippling, a dark
// video board. NO team names, logos, mascots, sponsor boards, lettering or identifiable people; neutral, celebratory.
// The scene's fans (MARKS fan1..12) stand in the first rows of the north stand; the pyro is FX at POINTS.pyro / pyroExt.
// THE CARD STUNT: above the fans, the centre of the north stand's lower tier (13 rows, ~11 m wide) holds up coloured
// cards that make the STARS AND STRIPES (13 red and white rows, the blue canton with white star cards top left as seen
// from the field), each card a little askew and breathing in the holder's hands. Everyone else in the bowl is the same
// instanced silhouette crowd (one texture set, a few thousand quads).
import * as THREE from "three";
import { Batch, roundBox } from "../build";
import { ctex } from "../paint";
import { NOINK } from "../ink";
import type { SetModule, SetInstance, SetCtx, SetFrame, View, V3, GlowPoint } from "./types";
import { standIns } from "./standins";
import "./world_looks";
import { wm, wmap, addMesh, rod, V, TAU, hash, SURF, flag50Tex, glowMat, softDot, clamp01 } from "./world_kit";
import { lam } from "../build";

// ---------------- the bowl: a rounded rectangle (superellipse) ring round the field ----------------
const FA = 55, FB = 35;                 // the field half length (x) / half width (z)
const RA = 64, RB = 44, SE = 4;         // the bowl's front edge half axes and squareness
const LOW = { rows: 22, d: 0.85, h: 0.45, y0: 1.3 }, UP = { rows: 24, d: 0.85, h: 0.58 }, GAP = { d: 4, h: 4.5 };
/** the bowl's front edge at angle a (and the outward unit normal) offset `o` metres outward */
const edge = (a: number, o = 0) => {
  const c = Math.cos(a), s = Math.sin(a), e = 2 / SE;
  const x = RA * Math.sign(c) * Math.abs(c) ** e, z = RB * Math.sign(s) * Math.abs(s) ** e;
  // normal of the superellipse (gradient of |x/a|^n + |z/b|^n)
  const nx = Math.sign(x) * (Math.abs(x / RA) ** (SE - 1)) / RA, nz = Math.sign(z) * (Math.abs(z / RB) ** (SE - 1)) / RB, L = Math.hypot(nx, nz) || 1;
  return { x: x + (nx / L) * o, z: z + (nz / L) * o, nx: nx / L, nz: nz / L };
};
const NA = 400;
/** the stepped profile (outward distance, height) for row k of the whole bowl (lower tier, the gap, the upper tier) */
const rowAt = (k: number): [number, number] => {
  if (k < LOW.rows) return [k * LOW.d, LOW.y0 + k * LOW.h];
  const k2 = k - LOW.rows;
  return [LOW.rows * LOW.d + GAP.d + k2 * UP.d, LOW.y0 + LOW.rows * LOW.h + GAP.h + k2 * UP.h];
};
const ROWS = LOW.rows + UP.rows;
/** the card stunt: rows k0 .. k0 + 12 of the north stand, within w m (arc length) of its centre; the canton is the top 7
 *  rows and the first `canton` of the width from the left (seen from the field) */
const STUNT = { k0: 3, rows: 13, w: 5.6, canton: 0.4 };
/** the arc length (along a row) of the north stand's centre (angle PI / 2) */
const northL = (cum: number[], angs: number[], total: number) => {
  for (let i = 1; i < angs.length; i++) if (angs[i] >= Math.PI / 2) return cum[i - 1] + (cum[i] - cum[i - 1]) * ((Math.PI / 2 - angs[i - 1]) / (angs[i] - angs[i - 1]));
  return total / 4;
};
/** a stunt card with a white five-point star on the canton blue (the plain cards are white, tinted per instance) */
const starCardTex = () => ctex("w_stStarCard", 128, 128, (g) => {
  g.fillStyle = "#ffffff"; g.fillRect(0, 0, 128, 128);
  g.fillStyle = "#33366e"; g.fillRect(0, 0, 128, 128);
  g.fillStyle = "#f6f6f2"; g.beginPath();
  for (let i = 0; i < 10; i++) { const a = -Math.PI / 2 + (i * Math.PI) / 5, r = i % 2 ? 22 : 54; g.lineTo(64 + Math.cos(a) * r, 66 + Math.sin(a) * r); }
  g.closePath(); g.fill();
});

// ---------------- textures ----------------
const turfTex = () => ctex("w_stTurf", 1024, 1024, (g, r) => {
  for (let k = 0; k < 10; k++) { g.fillStyle = k % 2 ? "#3e8e3a" : "#357f33"; g.fillRect(0, (k * 1024) / 10, 1024, 1024 / 10 + 1); }
  for (let i = 0; i < 9000; i++) { g.fillStyle = r() < 0.5 ? "rgba(90,160,70,0.25)" : "rgba(30,80,30,0.25)"; g.fillRect(r() * 1024, r() * 1024, 1.5, 3); }
  // white lines: the boundary, the halfway line, a centre circle (a generic field: no numbers, no markings of a league)
  g.strokeStyle = "#f4f4f0"; g.lineWidth = 7;
  g.strokeRect(24, 24, 976, 976); g.beginPath(); g.moveTo(512, 24); g.lineTo(512, 1000); g.stroke();
  g.beginPath(); g.arc(512, 512, 110, 0, TAU); g.stroke();
  for (const x of [24, 1000]) { g.strokeRect(x === 24 ? 24 : 1000 - 150, 300, 150, 424); }
});
/** the seat rows: navy and white blocks by sections, a row line at the top of each riser */
const seatTex = () => ctex("w_stSeats", 512, 64, (g, r) => {
  for (let k = 0; k < 16; k++) { g.fillStyle = (Math.floor(k / 4) % 2) ? "#3a4458" : "#2a3246"; g.fillRect(k * 32, 0, 32, 64); }
  for (let k = 0; k < 16; k++) { g.fillStyle = "rgba(0,0,0,0.25)"; g.fillRect(k * 32, 0, 2, 64); }
  g.fillStyle = "rgba(0,0,0,0.35)"; g.fillRect(0, 50, 512, 14);
  for (let i = 0; i < 200; i++) { g.fillStyle = `rgba(255,255,255,${0.03 + r() * 0.05})`; g.fillRect(r() * 512, r() * 50, 3, 3); }
});
/** crowd silhouettes, 4 variants side by side: arms down, hand on heart, a phone held up, a cap in hand (white figure,
 *  tinted per instance; a lighter top for the floodlight) */
const crowdTex = () => ctex("w_stCrowd", 1024, 512, (g) => {
  const fig = (ox: number, v: number) => {
    g.save(); g.translate(ox, 0);
    const grd = g.createLinearGradient(0, 40, 0, 512); grd.addColorStop(0, "#ffffff"); grd.addColorStop(1, "#c8c8d0");
    g.fillStyle = grd;
    g.beginPath(); g.ellipse(128, 120, 46, 54, 0, 0, TAU); g.fill();                 // head
    g.beginPath(); g.moveTo(40, 512); g.lineTo(50, 250); g.quadraticCurveTo(60, 190, 128, 185); g.quadraticCurveTo(196, 190, 206, 250); g.lineTo(216, 512); g.closePath(); g.fill(); // shoulders + torso
    g.fillRect(108, 160, 40, 40);                                                     // neck
    g.strokeStyle = "#d8d8e0"; g.lineCap = "round"; g.lineWidth = 26;
    if (v === 1) { g.beginPath(); g.moveTo(186, 250); g.quadraticCurveTo(170, 320, 120, 300); g.stroke(); }   // hand on heart
    if (v === 2) { g.beginPath(); g.moveTo(196, 240); g.lineTo(226, 120); g.lineTo(232, 40); g.stroke(); g.fillStyle = "#2a2a33"; g.fillRect(214, 12, 34, 52); } // the phone held up
    if (v === 3) { g.beginPath(); g.moveTo(70, 250); g.quadraticCurveTo(80, 330, 132, 300); g.stroke(); g.fillStyle = "#ffffff"; g.beginPath(); g.ellipse(134, 300, 40, 18, 0, 0, TAU); g.fill(); } // cap held at the chest
    g.restore();
  };
  for (let v = 0; v < 4; v++) fig(v * 256, v);
});
/** the floodlight bank face: a grid of lamp discs (white-hot centres) */
const lampsTex = () => ctex("w_stLamps", 512, 128, (g) => {
  g.fillStyle = "#202430"; g.fillRect(0, 0, 512, 128);
  for (let i = 0; i < 16; i++) for (let j = 0; j < 4; j++) {
    const x = 16 + i * 32, y = 16 + j * 32, gr = g.createRadialGradient(x, y, 0, x, y, 14);
    gr.addColorStop(0, "#ffffff"); gr.addColorStop(0.5, "#fff4dc"); gr.addColorStop(1, "rgba(255,240,210,0.1)");
    g.fillStyle = gr; g.beginPath(); g.arc(x, y, 14, 0, TAU); g.fill();
  }
});

// ---------------- views / marks / points ----------------
/** the fans in the first three rows of the north stand (feet on the row treads), staggered */
const fanAt = (i: number): V3 => {
  const row = Math.floor(i / 4), col = i % 4;
  const a = Math.PI / 2 + (col - 1.5) * 0.024 + (row % 2) * 0.012, e = edge(a, 0), [o, y] = rowAt(row);
  const q = edge(a, o + LOW.d * 0.5);
  void e;
  return [q.x, y, q.z];
};
const MARKS: Record<string, V3> = Object.fromEntries(Array.from({ length: 12 }, (_, i) => [`fan${i + 1}`, fanAt(i)]));
const VIEWS: Record<string, View> = {
  /** the crowd, low from the north touchline: the fans in the first rows, the packed stands and phone lights behind,
   *  the floodlit roof and the dark sky where the pyro goes (slow rise) */
  crowd: { pos: [0.8, 1.6, 37.6], look: [0, 6.2, 56], fov: 50 },
  /** the field flag and the stands, high from the west end: the flag along the view, its ring of holders, the bowl */
  stadium_wide: { pos: [-96, 36, 6], look: [-6, 0, 0], fov: 52 },
  /** straight down onto the field flag's stripes (the crossfade from the dawn flag) */
  flag_close: { pos: [6, 24, 2], look: [6, 0, -1.5], fov: 50, roll: 0.0 },
};
const POINTS: Record<string, V3> = {
  /** the field flag's centre, the pyro launch line on the north roof (and the opposite one), the video board */
  fieldFlag: [0, 1.1, 0], pyro: [0, 44, 62], pyroExt: [0, 44, -62], board: [-88, 30, 0],
};

// ---------------- build ----------------
const build = (_ctx: SetCtx): SetInstance => {
  const root = new THREE.Group(), b = new Batch();
  // ---- the field, the apron (a dark track), the barrier wall ----
  {
    const f = new THREE.PlaneGeometry(2 * FA + 8, 2 * FB + 8).rotateX(-Math.PI / 2);
    b.add(f, wmap("stTurf", turfTex, SURF.foliage));
    b.add(new THREE.PlaneGeometry(300, 220).rotateX(-Math.PI / 2).translate(0, -0.02, 0), wm("stApron", "#2a3a2c", SURF.stone));
  }
  // ---- the bowl: a swept stepped profile (risers + treads) round the superellipse, textured as seat rows ----
  const seatM = wmap("stSeats", seatTex, { rough: 0.6, spec: 0.04 });
  const concrete = wm("stConcrete", "#5a5f6a", SURF.stone), fascia = wm("stFascia", "#151924", { rough: 0.5, spec: 0.05 });
  {
    const prof: [number, number][] = [[-0.3, 0], [-0.3, LOW.y0]];
    for (let k = 0; k < ROWS; k++) {
      const [o, y] = rowAt(k), d = k < LOW.rows ? LOW.d : UP.d, h = k + 1 < ROWS ? rowAt(k + 1)[1] - y : 1.2;
      prof.push([o, y], [o + d, y]);
      if (k === LOW.rows - 1) prof.push([o + d, y + 1.2]);
      prof.push([o + d, y + h]);
    }
    const NP = prof.length, pos: number[] = [], uv: number[] = [], idx: number[] = [];
    for (let i = 0; i <= NA; i++) {
      const a = (i / NA) * TAU, e = edge(a);
      for (let j = 0; j < NP; j++) { const [o, y] = prof[j]; pos.push(e.x + e.nx * o, y, e.z + e.nz * o); uv.push((i / NA) * 140, j / 2); }
    }
    for (let i = 0; i < NA; i++) for (let j = 0; j < NP - 1; j++) { const a = i * NP + j, c = a + NP; idx.push(a, a + 1, c, c, a + 1, c + 1); }
    const g = new THREE.BufferGeometry(); g.setAttribute("position", new THREE.Float32BufferAttribute(pos, 3)); g.setAttribute("uv", new THREE.Float32BufferAttribute(uv, 2)); g.setIndex(idx); g.computeVertexNormals();
    const m = new THREE.Mesh(g, seatM); m.receiveShadow = true; root.add(m);
    // the front barrier wall (dark padded) and the fascia between the tiers (a dark band with a soft cool light strip)
    const ring = (o: number, y0: number, y1: number, mat: THREE.Material) => {
      const P: number[] = [], I: number[] = [];
      for (let i = 0; i <= NA; i++) { const e = edge((i / NA) * TAU, o); P.push(e.x, y0, e.z, e.x, y1, e.z); }
      for (let i = 0; i < NA; i++) { const a = i * 2; I.push(a, a + 2, a + 1, a + 1, a + 2, a + 3); }
      const gg = new THREE.BufferGeometry(); gg.setAttribute("position", new THREE.Float32BufferAttribute(P, 3)); gg.setIndex(I); gg.computeVertexNormals();
      b.add(gg, mat);
    };
    ring(-0.32, 0, LOW.y0 + 0.4, fascia);
    const [oG, yG] = rowAt(LOW.rows - 1);
    ring(oG + LOW.d + 0.02, yG + 1.2, yG + 1.2 + GAP.h, fascia);
    const strip = glowMat("stStrip", [0.6, 0.75, 1.1]);
    const P: number[] = [], I: number[] = [];
    for (let i = 0; i <= NA; i++) { const e = edge((i / NA) * TAU, oG + LOW.d - 0.02); P.push(e.x, yG + 3.0, e.z, e.x, yG + 3.35, e.z); }
    for (let i = 0; i < NA; i++) { const a = i * 2; I.push(a, a + 2, a + 1, a + 1, a + 2, a + 3); }
    const sg = new THREE.BufferGeometry(); sg.setAttribute("position", new THREE.Float32BufferAttribute(P, 3)); sg.setIndex(I);
    addMesh(root, sg, strip, { cast: false, recv: false, noink: true });
    // the back wall and the roof: a cantilevered slab with a deep fascia, the floodlight banks along its front
    const [oT, yT] = rowAt(ROWS - 1);
    ring(oT + UP.d + 0.5, 0, yT + 6, concrete);
    const R: number[] = [], RI: number[] = [];
    for (let i = 0; i <= NA; i++) { const a = (i / NA) * TAU, e1 = edge(a, oT - 14), e2 = edge(a, oT + 3); R.push(e1.x, yT + 10, e1.z, e2.x, yT + 7.5, e2.z); }
    for (let i = 0; i < NA; i++) { const a = i * 2; RI.push(a, a + 1, a + 2, a + 1, a + 3, a + 2); }
    const rg = new THREE.BufferGeometry(); rg.setAttribute("position", new THREE.Float32BufferAttribute(R, 3)); rg.setIndex(RI); rg.computeVertexNormals();
    const roofM = wm("stRoof", "#3a3f4c", { rough: 0.6, spec: 0.04 }, { side: THREE.DoubleSide });
    b.add(rg, roofM);
    ring(oT - 14, yT + 8.6, yT + 10, fascia);
  }
  // ---- floodlight banks along the roof's front edge (HDR faces, NOINK) ----
  const [oT, yT] = rowAt(ROWS - 1);
  const lampM = glowMat("stLamps", [3.2, 3.1, 2.9], { map: lampsTex() });
  const lampPts: V3[] = [];
  for (let i = 0; i < 18; i++) {
    const a = (i / 18) * TAU + 0.1, e = edge(a, oT - 13.6);
    const g = new THREE.PlaneGeometry(9, 2.2);
    const m = addMesh(root, g, lampM, { cast: false, recv: false, noink: true });
    m.position.set(e.x, yT + 8.9, e.z); m.lookAt(0, 0, 0); m.rotateX(-0.25);
    lampPts.push([e.x, yT + 8.9, e.z]);
  }
  // the video board at the west end (dark, a faint cool glow: no content, no lettering)
  {
    const e = edge(Math.PI, oT - 4);
    b.add(roundBox([e.x - 1.2, yT + 10.5, -14], [e.x, yT + 20, 14], 0.3), fascia);
    const scr = addMesh(root, new THREE.PlaneGeometry(26, 8.4), glowMat("stBoard", [0.1, 0.14, 0.24]), { cast: false, recv: false, noink: true });
    scr.position.set(e.x + 0.1, yT + 15.2, 0); scr.rotation.y = Math.PI / 2;
  }
  // ---- the crowd: instanced silhouettes on every tread (4 variants), phone lights on the "phone" variant; the card
  //      stunt's holders (every seat taken, no phones) carry a card in front of the face ----
  const cards: { p: THREE.Vector3; yaw: number; r: number; u: number; c: number; id: number }[] = [];
  {
    const tex = crowdTex();
    const mats = [0, 1, 2, 3].map((v) => lam("w_stCrowdM" + v, () => {
      const t = tex.clone(); t.repeat.set(0.25, 1); t.offset.set(v * 0.25, 0); t.needsUpdate = true;
      return { map: t, alphaTest: 0.5, side: THREE.DoubleSide };
    }, { rough: 0.9, sheen: 0.2, wrap: 0.3 }));
    const quad = new THREE.PlaneGeometry(0.62, 1.24).translate(0, 0.62, 0);
    const per: THREE.Matrix4[][] = [[], [], [], []], cols: THREE.Color[][] = [[], [], [], []], phones: THREE.Matrix4[] = [];
    const palette = ["#f2f2f4", "#4a5c9e", "#e2e4ea", "#7d88b4", "#ffffff", "#3c4c8c", "#aab3d0", "#5468b0", "#d4d7e2", "#c23a52", "#eeeef2", "#6a78a8"];
    const q = new THREE.Quaternion(), sc = new THREE.Vector3(), m4 = new THREE.Matrix4();
    let n = 0;
    for (let k = 0; k < ROWS; k++) {
      const [o, y] = rowAt(k), d = k < LOW.rows ? LOW.d : UP.d;
      // seats along the row every ~0.62 m of ARC LENGTH (the superellipse's angle parameter bunches points at the
      // corners and spreads them on the straights: resample by length)
      const NS2 = 2400, cum = [0], angs: number[] = [0];
      let prev = edge(0, o + d * 0.55);
      for (let i = 1; i <= NS2; i++) { const a2 = (i / NS2) * TAU, e2 = edge(a2, o + d * 0.55); cum.push(cum[i - 1] + Math.hypot(e2.x - prev.x, e2.z - prev.z)); angs.push(a2); prev = e2; }
      const total = cum[NS2], nS = Math.floor(total / 0.62);
      const nL = northL(cum, angs, total);
      let seg = 0;
      for (let s = 0; s < nS; s++) {
        const id = k * 1000 + s;
        const L = ((s + 0.5 * (k % 2)) / nS) * total;
        while (seg < NS2 - 1 && cum[seg + 1] < L) seg++;
        const f = (L - cum[seg]) / Math.max(1e-6, cum[seg + 1] - cum[seg]);
        // the seat on the sampled polyline itself (lerping the ANGLE bunches the seats away from the stands' centres,
        // where the superellipse's angle runs fastest, and left a false aisle in the middle of every stand)
        const a = angs[seg] + (angs[seg + 1] - angs[seg]) * f, e0 = edge(angs[seg], o + d * 0.55), e1 = edge(angs[seg + 1], o + d * 0.55);
        const enx = e0.nx + (e1.nx - e0.nx) * f, enz = e0.nz + (e1.nz - e0.nz) * f, enl = Math.hypot(enx, enz) || 1;
        const e = { x: e0.x + (e1.x - e0.x) * f, z: e0.z + (e1.z - e0.z) * f, nx: enx / enl, nz: enz / enl };
        // the card stunt: the north stand's centre, rows k0 .. k0 + 12 (arc distance from its centre)
        const stunt = k >= STUNT.k0 && k < STUNT.k0 + STUNT.rows && Math.abs(L - nL) < STUNT.w;
        if (!stunt && hash(id, 1) < 0.12) continue;                         // a few empty seats (none in the stunt)
        // keep the fans' own spot (the first rows of the north stand, the scene's cast) clear
        if (k < 3 && Math.abs(a - Math.PI / 2) < 0.06) continue;
        const v = stunt ? (hash(id, 3) < 0.5 ? 1 : 0) : hash(id, 2) < 0.34 ? 2 : hash(id, 3) < 0.5 ? 1 : hash(id, 4) < 0.15 ? 3 : 0;
        const h = 0.92 + hash(id, 5) * 0.2;
        q.setFromAxisAngle(V(0, 1, 0), Math.atan2(-e.nx, -e.nz) + (hash(id, 6) - 0.5) * 0.3);
        sc.set(h, h, h);
        m4.compose(V(e.x + (hash(id, 7) - 0.5) * 0.1, y + 0.02, e.z), q, sc);
        per[v].push(m4.clone()); cols[v].push(new THREE.Color(palette[Math.floor(hash(id, 8) * palette.length)]));
        if (v === 2) phones.push(new THREE.Matrix4().compose(V(e.x, y + 1.2 * h, e.z).add(V(-e.nx, 0, -e.nz).multiplyScalar(0.04)).add(new THREE.Vector3(0.28 * h, 0, 0).applyQuaternion(q)), q, V(1, 1, 1)));
        // the holder's card: in front of the face (13 cm toward the field), at head height; its row r (0 = the top
        // stripe), its place across the flag u (0 = the left edge seen from the field) and its column c
        if (stunt) cards.push({ p: V(e.x - e.nx * 0.13, y + 1.12 * h, e.z - e.nz * 0.13), yaw: Math.atan2(-e.nx, -e.nz), r: STUNT.k0 + STUNT.rows - 1 - k, u: (L - nL + STUNT.w) / (2 * STUNT.w), c: Math.floor((L - nL + STUNT.w) / 0.62), id });
        n++;
      }
    }
    const inst = (P: THREE.Matrix4[][], Cc: THREE.Color[][], Ph: THREE.Matrix4[], parent: THREE.Object3D) => {
      P.forEach((list, v) => {
        if (!list.length) return;
        const im = new THREE.InstancedMesh(quad, mats[v], list.length);
        list.forEach((mm, i) => { im.setMatrixAt(i, mm); im.setColorAt(i, Cc[v][i]); });
        im.instanceMatrix.needsUpdate = true; if (im.instanceColor) im.instanceColor.needsUpdate = true;
        im.frustumCulled = false; im.castShadow = false; im.receiveShadow = true; im.layers.set(NOINK);
        parent.add(im);
      });
      if (!Ph.length) return;
      const ph = new THREE.InstancedMesh(new THREE.PlaneGeometry(0.3, 0.3), glowMat("stPhone", [3.0, 3.3, 3.8], { map: softDot("phone", 0.3), add: true }), Ph.length);
      Ph.forEach((mm, i) => ph.setMatrixAt(i, mm));
      ph.instanceMatrix.needsUpdate = true; ph.frustumCulled = false; ph.layers.set(NOINK); ph.renderOrder = 4;
      parent.add(ph);
    };
    inst(per, cols, phones, root);
    void n;
  }
  // ---- the card stunt: one plain-card mesh (red / white / blue by instance colour) and one star-card mesh ----
  const cardGeo = new THREE.PlaneGeometry(0.6, 0.56);
  const RED = new THREE.Color("#c41e3a"), WHITE = new THREE.Color("#f4f4ef"), BLUE = new THREE.Color("#33366e");
  const plainCards: typeof cards = [], starCards: typeof cards = [];
  for (const cd of cards) {
    const canton = cd.r <= 6 && cd.u < STUNT.canton;
    // stars on a staggered lattice inside a blue margin (the canton's outer column and the 8th row stay blue)
    const star = canton && cd.r <= 5 && (cd.r + cd.c) % 2 === 0 && cd.u > 0.03 && cd.u < STUNT.canton - 0.05;
    (star ? starCards : plainCards).push(cd);
  }
  const cardMesh = (list: typeof cards, mat: THREE.Material, colOf: (cd: (typeof cards)[number]) => THREE.Color) => {
    const im = new THREE.InstancedMesh(cardGeo, mat, Math.max(1, list.length));
    list.forEach((cd, i) => im.setColorAt(i, colOf(cd).clone().multiplyScalar(0.93 + 0.1 * hash(cd.id, 21))));
    if (im.instanceColor) im.instanceColor.needsUpdate = true;
    im.count = list.length; im.frustumCulled = false; im.castShadow = false; im.receiveShadow = true; im.layers.set(NOINK);
    root.add(im);
    return im;
  };
  const plainIm = cardMesh(plainCards, lam("w_stCard", () => ({ color: "#ffffff", side: THREE.DoubleSide }), { rough: 0.8, sheen: 0.1, wrap: 0.3 }),
    (cd) => (cd.r <= 6 && cd.u < STUNT.canton ? BLUE : cd.r % 2 === 0 ? RED : WHITE));
  const starIm = cardMesh(starCards, lam("w_stCardStar", () => ({ map: starCardTex(), side: THREE.DoubleSide }), { rough: 0.8, sheen: 0.1, wrap: 0.3 }), () => WHITE);
  const cq = new THREE.Quaternion(), ce = new THREE.Euler(), cm = new THREE.Matrix4(), cp = new THREE.Vector3(), one = new THREE.Vector3(1, 1, 1);
  /** the cards this frame: held a little askew, tipped toward the field, breathing in the hands (pure in t) */
  const poseCards = (im: THREE.InstancedMesh, list: typeof cards, t: number) => {
    list.forEach((cd, i) => {
      const ph = hash(cd.id, 22) * TAU;
      ce.set(0.1 + 0.03 * Math.sin(t * 1.1 + ph), cd.yaw + (hash(cd.id, 23) - 0.5) * 0.12 + 0.03 * Math.sin(t * 0.9 + ph * 1.3), (hash(cd.id, 24) - 0.5) * 0.08 + 0.025 * Math.sin(t * 1.3 + ph), "YXZ");
      cp.copy(cd.p).setY(cd.p.y + 0.01 * Math.sin(t * 2.0 + ph));
      im.setMatrixAt(i, cm.compose(cp, cq.setFromEuler(ce), one));
    });
    im.instanceMatrix.needsUpdate = true;
  };
  // ---- the field flag: 60 x 31.6 m, held at waist height by a ring of people, rippling (CPU cloth) ----
  const FW = 60, FH = 31.6, nx = 60, nz = 32;
  const flagGeo = new THREE.PlaneGeometry(FW, FH, nx, nz).rotateX(-Math.PI / 2);
  const flagBase = (flagGeo.attributes.position.array as Float32Array).slice();
  const flag = addMesh(root, flagGeo, lam("w_stFlag", () => ({ map: flag50Tex(), side: THREE.DoubleSide }), { rough: 0.85, sheen: 0.35, wrap: 0.15 }), { cast: true });
  flag.position.set(0, 1.1, 0);
  {
    // the holders: simple faceless figures (white shirts, navy trousers) every ~1.6 m round the edge, facing in
    const body = new THREE.CapsuleGeometry(0.22, 0.75, 4, 8).translate(0, 1.0, 0), head = new THREE.SphereGeometry(0.15, 10, 8).translate(0, 1.72, 0), legs = new THREE.CapsuleGeometry(0.17, 0.55, 4, 8).translate(0, 0.42, 0);
    const shirt = wm("stShirt", "#eef0f4", SURF.cloth), trous = wm("stTrousers", "#1f2c55", SURF.cloth), skin = wm("stSkin", "#c89a78", SURF.paint);
    const ring: [number, number, number][] = [];
    for (let x = -FW / 2; x <= FW / 2; x += 1.6) { ring.push([x, -FH / 2 - 0.45, 0]); ring.push([x, FH / 2 + 0.45, Math.PI]); }
    for (let z = -FH / 2 + 1.6; z < FH / 2; z += 1.6) { ring.push([-FW / 2 - 0.45, z, Math.PI / 2]); ring.push([FW / 2 + 0.45, z, -Math.PI / 2]); }
    for (const [x, z, yaw] of ring) {
      const mm = new THREE.Matrix4().compose(V(x, 0, z), new THREE.Quaternion().setFromAxisAngle(V(0, 1, 0), yaw), V(1, 1, 1));
      b.add(body, shirt, mm); b.add(head, skin, mm); b.add(legs, trous, mm);
    }
  }
  b.build(root);
  const glowPts: GlowPoint[] = lampPts.map((p) => ({ p: [p[0] * 0.8, p[1] - 4, p[2] * 0.8], col: [1.4, 1.38, 1.32], r: 70 }));
  return {
    root,
    update: (fr: SetFrame) => {
      const t = fr.t, pos = flagGeo.attributes.position as THREE.BufferAttribute, a = pos.array as Float32Array;
      for (let i = 0; i < pos.count; i++) {
        const x = flagBase[i * 3], z = flagBase[i * 3 + 2];
        const ex = 1 - Math.abs(x) / (FW / 2), ez = 1 - Math.abs(z) / (FH / 2), inner = clamp01(Math.min(ex * 4, ez * 3));
        // a slow sag in the middle, waves the holders send across (travelling along x), a fine flutter
        const y = -0.35 * inner + inner * (0.28 * Math.sin(x * 0.32 - t * 2.4 + z * 0.05) + 0.12 * Math.sin(z * 0.5 + t * 1.7) + 0.05 * Math.sin(x * 1.3 + z * 0.9 - t * 4.1));
        a[i * 3 + 1] = y;
      }
      pos.needsUpdate = true; flagGeo.computeVertexNormals();
      // the card stunt
      poseCards(plainIm, plainCards, t); poseCards(starIm, starCards, t);
      standIns(fr, MARKS);
    },
    glows: () => glowPts,
  };
};

export const SET: SetModule = { name: "stadium", build, VIEWS: { default: VIEWS.crowd, ...VIEWS }, MARKS, POINTS, KENNEY: [], LIGHT: "w_stadium", T: 70.2 };
void rod;
