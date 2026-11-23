// KOLKATA: a North Kolkata lane on Kali Puja night (shot 17). Old three-storey houses in red-oxide, ochre and faded
// pink plaster: tall louvred green shutters with fanlights, wrought-iron balconies on brackets, cornices, roof
// parapets with balusters, rowak platforms along the ground floor. Overhead: red/gold chasing fairy lights, two
// Chandannagar-style light arches over the lane, tangled wires, red-glass lanterns. At the end, a bamboo-and-cloth
// puja pandal with a facade of patterned red/gold lights around an arched opening, red hibiscus garlands, a cloth
// canopy and a high stage where Kali (the CHAR agent's 6-8 m card, mark `kali`) towers over the lane, with a ring of
// lights behind her head; red diyas along the stage; the dhakis drum on the ground in front (dhak1..dhak3).
//
// Layout: lane along z (lens looks toward -z), facades at x = +-3.2, pandal front at z = -13.5, stage top at y = STAGE.
import * as THREE from "three";
import { Batch, lam, V } from "../build";
import { Diyas, DiyaSpec } from "../lamps";
import { ctex, rng } from "../paint";
import type { SetModule, SetInstance, SetCtx, SetFrame, GlowPoint, V3 } from "./types";
import { Frame, Hole, wallGeo, opening, plasterMat, woodMat, flatMat, litMat, slabTex, shutterTex, doorTex, TAU } from "./arch";
import { Bulbs, Kandils, KandilSpec, sag, StrandSpec, WARM, REDGOLD, ropeGeo, ropeMat, HIBISCUS, lightPools, rangoliMesh } from "./lanterns";
import { standIns } from "./standins";
import { NOINK } from "../ink";

const FX = 3.2;           // facades
const PZ = -13.5;         // pandal front
const STAGE = 2.0;        // stage top (Kali's feet)
const SZ = PZ - 3.4;      // stage centre z

export const MARKS: Record<string, V3> = {
  kali: [0, STAGE, SZ + 0.2],
  // the dhakis drum mid-lane, close enough to the lane_low lens to read (faces ~5 %), flanking Kali at the far end
  dhak1: [-1.5, 0, -1.0], dhak2: [-0.95, 0, -6.0], dhak3: [1.55, 0, -0.4],
  stage: [0, STAGE, SZ],
};

export const VIEWS = {
  default: { pos: [0.4, 0.6, 8.0], look: [0, 3.6, SZ + 0.2], fov: 58 },
  // low angle up the lane toward Kali (she fills the top half, the dhakis and the lane below)
  lane_low: { pos: [0.4, 0.6, 8.0], look: [0, 3.6, SZ + 0.2], fov: 58 },
  // medium shot of Kali's upper body from a raised lens in the lane, aimed at her face centre so a push keeps the face
  // put (eyes ~36 %, chin ~50 % of the frame height through the punch, clear of the caption band); the crown tip crops
  kali_ms: { pos: [0.2, 6.0, PZ + 7.5], look: [0, 5.9, SZ + 0.2], fov: 30 },
  // "this moonless night": craned up from lane_low and tilted to the sky over the pandal's crown, the house parapets
  // and the overhead light strings framing it (fireworks burst here, at 20-35 % of the frame height)
  lane_sky: { pos: [0.3, 1.6, 6.0], look: [0, 14, -14], fov: 58 },
} satisfies Record<string, { pos: V3; look: V3; fov?: number; roll?: number }>;

// ---------------- painted pieces ----------------
/** wrought-iron balcony railing (cut-out: bars, a band of S-scrolls, a top rail), 1 tile = 1.2 m x 0.95 m */
const ironTex = () => ctex("kolIron", 256, 200, (g) => {
  g.clearRect(0, 0, 256, 200);
  g.strokeStyle = "#1c2420"; g.fillStyle = "#1c2420"; g.lineCap = "round";
  g.fillRect(0, 0, 256, 12); g.fillRect(0, 188, 256, 12); g.fillRect(0, 140, 256, 6);
  g.lineWidth = 5; for (let x = 8; x < 256; x += 21) { g.beginPath(); g.moveTo(x, 12); g.lineTo(x, 188); g.stroke(); }
  g.lineWidth = 4;
  for (let x = 0; x < 256; x += 64) { // S-scrolls between the rails
    g.beginPath(); g.arc(x + 16, 164, 11, Math.PI * 0.5, Math.PI * 2.2); g.stroke();
    g.beginPath(); g.arc(x + 48, 164, 11, Math.PI * 1.5, Math.PI * 3.2); g.stroke();
    g.beginPath(); g.arc(x + 32, 40, 14, 0, TAU); g.stroke();
  }
});
/** fanlight (semicircle of radiating glazing bars) + tall glazed door panel behind open louvres */
const kolWinTex = (lit: boolean) => ctex("kolWin" + (lit ? "L" : "D"), 256, 512, (g) => {
  const gr = g.createLinearGradient(0, 0, 0, 512);
  if (lit) { gr.addColorStop(0, "#ffe8b0"); gr.addColorStop(0.6, "#ffb058"); gr.addColorStop(1, "#d06a30"); }
  else { gr.addColorStop(0, "#3a4a7a"); gr.addColorStop(1, "#1c2244"); }
  g.fillStyle = gr; g.fillRect(0, 0, 256, 512);
  g.strokeStyle = lit ? "#4a2a18" : "#d8d0c0"; g.lineWidth = 6;
  for (let k = 0; k <= 6; k++) { const a = Math.PI + (k / 6) * Math.PI; g.beginPath(); g.moveTo(128, 128); g.lineTo(128 + Math.cos(a) * 128, 128 + Math.sin(a) * 128); g.stroke(); }
  g.beginPath(); g.moveTo(0, 128); g.lineTo(256, 128); g.stroke();
  g.lineWidth = 10; g.beginPath(); g.moveTo(128, 128); g.lineTo(128, 512); g.stroke();
  g.lineWidth = 5; for (let y = 200; y < 512; y += 80) { g.beginPath(); g.moveTo(0, y); g.lineTo(256, y); g.stroke(); }
});
/** pandal cloth: red / white / gold pleated panels with a ruffled hem band, 1 tile = 2 m */
const clothTex = (key: string, a: string, c: string) => ctex("kolCloth" + key, 512, 512, (g) => {
  for (let i = 0; i < 16; i++) {
    const x = i * 32, gr = g.createLinearGradient(x, 0, x + 32, 0);
    const col = i % 2 ? a : c;
    gr.addColorStop(0, col); gr.addColorStop(0.5, "#ffffff22"); gr.addColorStop(1, col);
    g.fillStyle = col; g.fillRect(x, 0, 32, 512);
    g.fillStyle = "rgba(0,0,0,0.12)"; g.fillRect(x + 26, 0, 6, 512);
    g.fillStyle = "rgba(255,255,255,0.12)"; g.fillRect(x + 2, 0, 5, 512);
  }
  g.fillStyle = "#e8b83a"; g.fillRect(0, 0, 512, 22); g.fillRect(0, 490, 512, 22);
  for (let x = 0; x < 512; x += 24) { g.fillStyle = "#ffd85a"; g.beginPath(); g.arc(x + 12, 22, 9, 0, Math.PI); g.fill(); }
});
/** the gate's cloth: deep red with gold borders, paisley bands and a lattice of small gold diamonds, 1 tile = 2 m */
const gateTex = () => ctex("kolGate", 512, 512, (g) => {
  g.fillStyle = "#b3121e"; g.fillRect(0, 0, 512, 512);
  g.fillStyle = "rgba(255,255,255,0.05)"; for (let x = 0; x < 512; x += 64) g.fillRect(x, 0, 6, 512);
  g.fillStyle = "#e8b83a";
  for (let y = 32; y < 512; y += 64) for (let x = (y / 32) % 4 ? 32 : 0; x < 512; x += 64) { g.beginPath(); g.moveTo(x, y - 9); g.lineTo(x + 7, y); g.lineTo(x, y + 9); g.lineTo(x - 7, y); g.closePath(); g.fill(); }
  for (const y of [0, 256]) { // two paisley bands per tile
    g.fillStyle = "#e8b83a"; g.fillRect(0, y + 96, 512, 8); g.fillRect(0, y + 152, 512, 8);
    for (let x = 0; x < 512; x += 64) {
      g.fillStyle = "#f2c64a"; g.beginPath(); g.ellipse(x + 32, y + 128, 14, 20, 0.5, 0, Math.PI * 2); g.fill();
      g.fillStyle = "#b3121e"; g.beginPath(); g.arc(x + 30, y + 124, 6, 0, Math.PI * 2); g.fill();
    }
  }
});
/** maroon backdrop with gold motifs behind the goddess */
const backdropTex = () => ctex("kolBackdrop", 512, 512, (g) => {
  g.fillStyle = "#5a0c18"; g.fillRect(0, 0, 512, 512);
  g.strokeStyle = "rgba(232,184,58,0.55)"; g.lineWidth = 4;
  for (let y = 32; y < 512; y += 64) for (let x = (y / 64) % 2 ? 32 : 0; x < 512; x += 64) {
    g.beginPath(); for (let k = 0; k < 6; k++) { const an = (k / 6) * TAU; g.lineTo(x + Math.cos(an) * 14, y + Math.sin(an) * 14); } g.closePath(); g.stroke();
    g.fillStyle = "rgba(232,184,58,0.5)"; g.beginPath(); g.arc(x, y, 4, 0, TAU); g.fill();
  }
});

// ---------------- an old Kolkata house ----------------
type KolOpts = { w: number; wall: string; shut: string; seed: number; rowak?: boolean };
type KolOut = { lantern: V3; sills: V3[]; glow: V3; rowak: [V3, V3] | null; parapet: [V3, V3] };
const kolHouse = (b: Batch, f: Frame, o: KolOpts): KolOut => {
  const { w } = o, hw = w / 2, r = rng(o.seed * 7 + 3);
  const wall = plasterMat("kol" + o.wall, o.wall, 1.25), trim = plasterMat("kolTrim", "#e6d8bc", 0.6);
  const shut = lam("kolShut" + o.shut, () => ({ map: shutterTex("kol" + o.shut, o.shut) }));
  const iron = lam("kolIron", () => ({ map: ironTex(), alphaTest: 0.5, side: THREE.DoubleSide, color: "#ffffff" }));
  const winL = lam("kolWinL", () => ({ color: "#000000", emissive: new THREE.Color(1.15, 1.15, 1.15), emissiveMap: kolWinTex(true) })), winD = lam("kolWinD", () => ({ map: kolWinTex(false) }));
  const H = [3.7, 3.4, 3.4], Y = [0, 3.7, 7.1, 10.5];
  f.box(wall, -hw, 0, -8, hw, Y[3], -0.9, 4);
  for (const s of [-1, 1]) f.box(wall, s < 0 ? -hw : hw - 0.25, 0, -0.9, s < 0 ? -hw + 0.25 : hw, Y[3], 0, 4);
  const sills: V3[] = [];
  const nW = Math.max(2, Math.round(w / 2.1));
  for (let fl = 0; fl < 3; fl++) {
    const holes: Hole[] = [];
    for (let i = 0; i < nW; i++) {
      const x = -hw + ((i + 0.5) * w) / nW;
      holes.push(fl === 0 ? { x, y: o.rowak ? 0.6 : 0, w: 1.2, h: 2.75, arch: 0.6 } : { x, y: Y[fl] + 0.45, w: 1.0, h: 2.45, arch: 0.5 });
    }
    f.geo(wallGeo(-hw, hw, Y[fl] - 0.02, Y[fl + 1], holes, 4), wall);
    holes.forEach((h, i) => {
      const lit = r() < 0.5, door = fl === 0 && i === Math.floor(nW / 2);
      opening(f, h, { reveal: wall, fill: door ? (lit ? litMat("kolDoorway", 1.1, "#ff9c45", "#ffe0a0", "room") : lam("kolDoor", () => ({ map: doorTex("kol", "#3a5a3a", { brass: true }) }))) : lit ? winL : winD, trim, sill: fl > 0 ? trim : undefined }, door ? 0.7 : 0.25, 0.1, 0.05, fl === 0);
      if (!door) for (const s of [-1, 1]) { // tall louvred shutters folded open beside the opening
        const hh = h.h - (h.arch ?? 0) - 0.05;
        f.box(shut, h.x + s * (h.w / 2 + 0.3) - 0.27, h.y + 0.02, 0.06, h.x + s * (h.w / 2 + 0.3) + 0.27, h.y + hh, 0.1, 0);
      }
      if (fl > 0) sills.push(f.w(h.x, h.y + 0.01, 0.35));
    });
    // cornice band at the top of each floor
    f.ub(trim, -hw - 0.05, Y[fl + 1] - 0.3, -0.02, hw + 0.05, Y[fl + 1] - 0.02, fl === 2 ? 0.32 : 0.2);
  }
  // wrought-iron balconies on the first and second floors (slab on brackets, railing)
  for (const fl of [1, 2]) {
    const by = Y[fl] + 0.42, d = 0.75;
    f.box(flatMat("#7a7066"), -hw + 0.2, by - 0.12, 0, hw - 0.2, by, d, 1, true);
    for (const x of [-hw + 0.4, 0, hw - 0.4]) f.geo(new THREE.BoxGeometry(0.08, 0.45, 0.08).applyMatrix4(new THREE.Matrix4().makeRotationX(0.7)), flatMat("#2a2a2a"), x, by - 0.32, 0.3);
    const railQ = (x0: number, x1: number, z0: number, z1: number) => {
      const g = new THREE.BufferGeometry(), L = Math.hypot(x1 - x0, z1 - z0);
      g.setAttribute("position", new THREE.Float32BufferAttribute([x0, by, z0, x1, by, z1, x1, by + 0.95, z1, x0, by, z0, x1, by + 0.95, z1, x0, by + 0.95, z0], 3));
      g.setAttribute("uv", new THREE.Float32BufferAttribute([0, 0, L / 1.2, 0, L / 1.2, 1, 0, 0, L / 1.2, 1, 0, 1], 2));
      g.computeVertexNormals(); f.geo(g, iron);
    };
    railQ(-hw + 0.2, hw - 0.2, d, d);
    railQ(-hw + 0.2, -hw + 0.2, 0, d);
    railQ(hw - 0.2, hw - 0.2, d, 0);
  }
  // parapet with balusters on the roof
  f.ub(trim, -hw, Y[3], -0.5, hw, Y[3] + 0.12, 0.25);
  for (let x = -hw + 0.15; x < hw; x += 0.22) f.geo(new THREE.CylinderGeometry(0.045, 0.06, 0.6, 6), trim, x, Y[3] + 0.42, 0.05);
  f.ub(trim, -hw, Y[3] + 0.72, -0.5, hw, Y[3] + 0.85, 0.25);
  // rowak: the raised platform along the ground floor
  let rowak: [V3, V3] | null = null;
  if (o.rowak) {
    f.box(lam("kolRowak", () => ({ map: slabTex("kolRowak", ["#a89a88", "#9e9080", "#b0a290"], "#6a6058", 0.6) })), -hw, 0, 0, hw, 0.6, 0.95, 4);
    rowak = [f.w(-hw + 0.3, 0.605, 0.8), f.w(hw - 0.3, 0.605, 0.8)];
  }
  return { lantern: f.w(0, Y[1] + 0.1, 0.9), sills, glow: f.w(0, 2.4, 1.2), rowak, parapet: [f.w(-hw, Y[3] + 0.9, 0.2), f.w(hw, Y[3] + 0.9, 0.2)] };
};

// ---------------- the pandal ----------------
const pandal = (b: Batch, strands: StrandSpec[]) => {
  // a tall cloth-and-bamboo gate across the lane (wider than the lane only by its pillars), its pediment rising above
  // the rooftops, the goddess inside under a canopy
  const f = new Frame(b, 0, 0, PZ, 0);
  const W = 7.0, H = 16.0, aw = 5.4, ah = 11.2;
  const red = lam("kolGateCloth", () => ({ map: gateTex(), emissive: new THREE.Color(0.22, 0.05, 0.04) }));
  const gold = lam("kolClothGold", () => ({ map: clothTex("gold", "#e8a82a", "#c8162a"), emissive: new THREE.Color(0.2, 0.12, 0.02) }));
  const opening0: Hole = { x: 0, y: 0, w: aw, h: ah, arch: aw / 2 };
  f.geo(wallGeo(-W / 2, W / 2, -0.02, H, [opening0], 2), red);
  // the arch reveal (0.6 m deep, gold cloth, both sides)
  const rv = (() => {
    const pts: THREE.Vector2[] = [], hw = aw / 2;
    pts.push(new THREE.Vector2(-hw, 0));
    for (let i = 0; i <= 24; i++) { const t = (i / 24) * Math.PI; pts.push(new THREE.Vector2(-Math.cos(t) * hw, ah - hw + Math.sin(t) * hw)); }
    pts.push(new THREE.Vector2(hw, 0));
    const pos: number[] = [], uv: number[] = [];
    let acc = 0;
    for (let i = 0; i + 1 < pts.length; i++) {
      const a = pts[i], c = pts[i + 1], L = a.distanceTo(c);
      pos.push(a.x, a.y, 0, c.x, c.y, -0.6, c.x, c.y, 0, a.x, a.y, 0, a.x, a.y, -0.6, c.x, c.y, -0.6);
      uv.push(acc / 2, 1, (acc + L) / 2, 0.7, (acc + L) / 2, 1, acc / 2, 1, acc / 2, 0.7, (acc + L) / 2, 0.7);
      acc += L;
    }
    const g = new THREE.BufferGeometry(); g.setAttribute("position", new THREE.Float32BufferAttribute(pos, 3)); g.setAttribute("uv", new THREE.Float32BufferAttribute(uv, 2)); g.computeVertexNormals();
    return g;
  })();
  f.geo(rv, lam("kolClothGold2", () => ({ map: clothTex("gold", "#e8a82a", "#c8162a"), emissive: new THREE.Color(0.2, 0.12, 0.02), side: THREE.DoubleSide })));
  // side pillars (in front of the last houses), the crown with three spires
  for (const s of [-1, 1]) {
    f.box(gold, s * (W / 2) - 0.4, 0, -0.7, s * (W / 2) + 0.4, H + 0.6, 0.35, 2);
    f.geo(new THREE.ConeGeometry(0.55, 1.8, 8), gold, s * (W / 2), H + 1.5, -0.17);
  }
  f.box(gold, -2.2, H, -0.6, 2.2, H + 1.1, 0.25, 2);
  f.geo(new THREE.ConeGeometry(1.25, 3.0, 12), red, 0, H + 2.6, -0.17, 0, 1, 1, 0.35);
  // interior: cloth side walls between the last houses, sloping canopy, the stage with a skirt, the backdrop
  const D = 8.5, IW = 3.3;
  for (const s of [-1, 1]) f.box(red, s * IW - 0.08, 0, -D, s * IW + 0.08, ah + 1.2, -0.6, 2);
  const can = new THREE.BufferGeometry(), cy0 = ah + 0.6, cy1 = ah - 0.6;
  can.setAttribute("position", new THREE.Float32BufferAttribute([-IW, cy0, -0.6, IW, cy0, -0.6, IW, cy1, -D, -IW, cy0, -0.6, IW, cy1, -D, -IW, cy1, -D], 3));
  can.setAttribute("uv", new THREE.Float32BufferAttribute([0, 0, IW, 0, IW, D / 2, 0, 0, IW, D / 2, 0, D / 2], 2));
  can.computeVertexNormals();
  f.geo(can, lam("kolCanopy", () => ({ map: clothTex("canopy", "#f2e6d0", "#e8a82a"), side: THREE.DoubleSide })));
  f.box(red, -2.7, 0, -5.2, 2.7, STAGE, -1.6, 2);
  f.ub(gold, -2.75, STAGE - 0.18, -5.25, 2.75, STAGE, -1.55);
  f.box(lam("kolBackdrop", () => ({ map: backdropTex(), emissive: new THREE.Color(0.18, 0.04, 0.05), emissiveMap: backdropTex() })), -IW, 0, -D - 0.2, IW, ah + 1.2, -D, 2);
  // a gold halo ring behind the goddess's head with an aureole of bulbs and rays
  const hy = STAGE + 6.1, hz = SZ - 1.4;
  f.geo(new THREE.TorusGeometry(2.0, 0.12, 8, 48), lam("kolHalo", () => ({ color: "#e8b83a", emissive: new THREE.Color(0.6, 0.38, 0.05) })), 0, hy, hz - PZ);
  for (const rr of [2.15, 2.55]) {
    const pts: THREE.Vector3[] = []; for (let i = 0; i <= 48; i++) { const a = (i / 48) * TAU; pts.push(V(Math.cos(a) * rr, hy + Math.sin(a) * rr, hz + 0.05)); }
    strands.push({ pts, step: 0.16, cols: rr < 2.4 ? ["#ffd24a", "#ff9a2a"] : REDGOLD, gain: 3.6, size: 0.04, mode: 1 });
  }
  for (let k = 0; k < 16; k++) {
    const a = (k / 16) * TAU, p0 = V(Math.cos(a) * 2.75, hy + Math.sin(a) * 2.75, hz + 0.05), p1 = V(Math.cos(a) * 3.2, hy + Math.sin(a) * 3.2, hz + 0.05);
    strands.push({ pts: [p0, p1], step: 0.16, cols: ["#ffbf2a"], gain: 3.4, size: 0.035, mode: 1 });
  }
  // patterned lights on the gate: arches around the opening, pillar strips, a big rosette with rays in the pediment
  const zf = PZ + 0.08;
  const arch = (g: number) => {
    const pts: THREE.Vector3[] = [], hw = aw / 2 + g;
    pts.push(V(-hw, 0.4, zf));
    for (let i = 0; i <= 40; i++) { const t = (i / 40) * Math.PI; pts.push(V(-Math.cos(t) * hw, ah - aw / 2 + Math.sin(t) * hw, zf)); }
    pts.push(V(hw, 0.4, zf));
    return pts;
  };
  strands.push({ pts: arch(0.14), step: 0.16, cols: REDGOLD, gain: 3.8, size: 0.04, mode: 1 });
  strands.push({ pts: arch(0.42), step: 0.18, cols: ["#ffd24a"], gain: 3.8, size: 0.04, mode: 2 });
  for (const s of [-1, 1]) for (const dx of [-0.2, 0.2]) strands.push({ pts: [V(s * (W / 2) + dx, 0.3, PZ + 0.38), V(s * (W / 2) + dx, H + 0.4, PZ + 0.38)], step: 0.2, cols: dx < 0 ? REDGOLD : ["#ffd24a"], gain: 3.6, size: 0.038, mode: 1 });
  const rc = V(0, 13.6, zf + 0.02);
  for (const [rr, n, cols, mode] of [[1.5, 96, REDGOLD, 1], [1.05, 64, ["#ffd24a"], 2], [0.55, 40, ["#ff3324"], 1]] as const) {
    const pts: THREE.Vector3[] = []; for (let i = 0; i <= n; i++) { const a = (i / n) * TAU, q = rr * (1 + 0.12 * Math.cos(a * 8)); pts.push(rc.clone().add(V(Math.cos(a) * q, Math.sin(a) * q, 0))); }
    strands.push({ pts, step: 0.11, cols: [...cols], gain: 3.8, size: 0.035, mode });
  }
  for (let k = 0; k < 12; k++) { const a = (k / 12) * TAU; strands.push({ pts: [rc.clone().add(V(Math.cos(a) * 1.75, Math.sin(a) * 1.75, 0)), rc.clone().add(V(Math.cos(a) * 2.25, Math.sin(a) * 2.25, 0))], step: 0.14, cols: ["#ff6a1a"], gain: 3.5, size: 0.032, mode: 1 }); }
  strands.push({ pts: [V(-W / 2, H + 0.5, zf + 0.3), V(-2.2, H + 1.1, zf + 0.3), V(0, H + 4.0, zf + 0.3), V(2.2, H + 1.1, zf + 0.3), V(W / 2, H + 0.5, zf + 0.3)], step: 0.18, cols: REDGOLD, gain: 3.6, size: 0.04, mode: 2 });
  // hibiscus swags across the arch and down its sides
  const hib = ropeMat("hibiscus", HIBISCUS, 0.25);
  for (const [y, s] of [[ah - 0.55, 0.9], [ah - 1.25, 1.25]] as const) b.add(ropeGeo(sag([-aw / 2 + 0.25, y, PZ + 0.15], [aw / 2 - 0.25, y, PZ + 0.15], s, 30), 0.05), hib);
  for (const s of [-1, 1]) for (let k = 0; k < 3; k++) { const x = s * (aw / 2 - 0.2), y = 2 + k * 2.4; b.add(ropeGeo(sag([x, y + 1.1, PZ + 0.12], [x, y, PZ + 0.12], 0.05, 6), 0.05), hib); }
  // red diyas along the stage front and on the ground before it
  const diyas: V3[] = [];
  for (let i = 0; i < 11; i++) diyas.push([-2.5 + i * 0.5, STAGE + 0.005, PZ - 1.72]);
  for (let i = 0; i < 7; i++) diyas.push([-1.5 + i * 0.5, 0.005, PZ - 1.2]);
  return { diyas, halo: [0, hy, hz] as V3, stageFront: [0, STAGE + 0.8, PZ - 1.4] as V3 };
};

// ---------------- build ----------------
const build = (_ctx: SetCtx): SetInstance => {
  const root = new THREE.Group(), b = new Batch();
  const pave = lam("kolPave", () => ({ map: slabTex("kolPave", ["#6e6a68", "#66625f", "#76716d", "#5f5b58"], "#45413f", 0.5) }));
  const pg = new THREE.PlaneGeometry(14, 70).rotateX(-Math.PI / 2), puv = pg.attributes.uv as THREE.BufferAttribute;
  for (let i = 0; i < puv.count; i++) puv.setXY(i, puv.getX(i) * 3.5, puv.getY(i) * 17.5);
  b.add(pg, pave, new THREE.Matrix4().makeTranslation(0, 0, -6));
  const strands: StrandSpec[] = [];
  // houses
  const PAL: [string, string][] = [["#b0503a", "#2f6a3a"], ["#c99545", "#2f6a3a"], ["#d89a8a", "#2a5a40"], ["#8aa0b0", "#2f6a3a"], ["#b86848", "#2a5a40"], ["#d8b870", "#2f6a3a"]];
  const outs: KolOut[] = [];
  const left = [[11.0, 5.6], [5.4, 5.6], [-0.2, 5.6], [-5.6, 5.2], [-10.9, 5.4]] as const;
  const right = [[10.6, 6.0], [4.7, 5.8], [-1.0, 5.6], [-6.6, 5.6], [-11.6, 4.4]] as const;
  left.forEach(([z, w], i) => outs.push(kolHouse(b, new Frame(b, -FX, 0, z, Math.PI / 2), { w, wall: PAL[i % 6][0], shut: PAL[i % 6][1], seed: i + 1, rowak: i % 2 === 0 })));
  right.forEach(([z, w], i) => outs.push(kolHouse(b, new Frame(b, FX, 0, z, -Math.PI / 2), { w, wall: PAL[(i + 3) % 6][0], shut: PAL[(i + 3) % 6][1], seed: i + 11, rowak: i % 2 === 1 })));
  // houses behind the pandal (above its crown) and beside it
  for (const [x, z, w] of [[-9.5, -20, 6], [9.5, -20, 6], [0, -26, 14]] as const) outs.push(kolHouse(b, new Frame(b, x, 0, z, 0), { w, wall: PAL[Math.abs(x) % 5 ? 1 : 3][0], shut: "#2f6a3a", seed: 30 + z }));
  const P = pandal(b, strands);
  // light arches over the lane (bamboo poles + pattern bulbs), chasing red/gold strings, red lanterns
  const bam = flatMat("#b8a060");
  for (const [z, k] of [[1.0, 0], [-6.0, 1]] as const) {
    for (const s of [-1, 1]) b.add(new THREE.CylinderGeometry(0.06, 0.07, 7.6, 8).translate(0, 3.8, 0), bam, new THREE.Matrix4().makeTranslation(s * 2.75, 0, z));
    for (const [rr, cols] of [[2.75, REDGOLD], [2.45, ["#ffd24a"]], [2.15, ["#ff3324", "#ffd24a"]]] as const) {
      const pts: THREE.Vector3[] = [];
      for (let i = 0; i <= 36; i++) { const t = (i / 36) * Math.PI; pts.push(V(-Math.cos(t) * rr, 4.9 + Math.sin(t) * rr * 0.9, z)); }
      strands.push({ pts, step: 0.17, cols: [...cols], gain: 3.6, size: 0.035, mode: 1 + ((k + Math.round(rr * 10)) % 2) });
    }
    for (let i = 0; i < 9; i++) { const t = ((i + 0.5) / 9) * Math.PI, rr = 2.15; strands.push({ pts: [V(-Math.cos(t) * 0.5, 4.9 + Math.sin(t) * 0.45, z), V(-Math.cos(t) * (rr - 0.12), 4.9 + Math.sin(t) * (rr - 0.12) * 0.9, z)], step: 0.17, cols: ["#ff6a1a"], gain: 3.4, size: 0.03, mode: 1 }); }
  }
  for (const z of [9, 6, 0, -2.5, -8, -10.5]) strands.push({ pts: sag([-3.05, 8.6, z], [3.05, 8.6, z - 0.8], 0.6, 20), step: 0.18, cols: REDGOLD, gain: 3.2, size: 0.022, mode: 1 });
  // tangled overhead wires, all nearer than z -4 (behind the kali_ms lens at z -6, so none crosses her face)
  const wr = rng(5), wires: number[] = [];
  for (let i = 0; i < 9; i++) {
    const za = 12 - i * 1.85 + wr() * 1.2, zb = Math.max(-3.8, za - 2 + wr() * 4), y = 5.5 + wr() * 2.5;
    sag([-3.1, y, za], [3.1, y + wr() - 0.5, zb], 0.4 + wr() * 0.6, 14).forEach((p, k, a) => { if (k) wires.push(a[k - 1].x, a[k - 1].y, a[k - 1].z, p.x, p.y, p.z); });
  }
  const wg = new THREE.BufferGeometry(); wg.setAttribute("position", new THREE.Float32BufferAttribute(wires, 3));
  const wl = new THREE.LineSegments(wg, new THREE.LineBasicMaterial({ color: "#14101a" })); wl.layers.set(NOINK); root.add(wl);
  b.build(root);
  // alpana at the pandal entrance (Bengali white rice-paste pattern)
  root.add(rangoliMesh("kolAlpana", "alpana", 0, PZ + 1.6, 2.6, 0.3));
  root.add(rangoliMesh("kolAlpana", "alpana", 0, 1.5, 3.3, 0.3, 0.4)); // a second alpana mid-lane, ringed with red diyas

  // lamps
  const ledge: DiyaSpec[] = [];
  for (const o of outs) { for (const p of o.sills.slice(0, 2)) ledge.push({ p, s: 0.9 }); if (o.rowak) for (let t = 0; t <= 1; t += 0.25) ledge.push({ p: [o.rowak[0][0] + (o.rowak[1][0] - o.rowak[0][0]) * t, o.rowak[0][1], o.rowak[0][2] + (o.rowak[1][2] - o.rowak[0][2]) * t], s: 0.95 }); }
  for (const p of P.diyas) ledge.push({ p, s: 1.0 });
  // rows of red diyas along both edges of the lane, leading to the pandal
  const lane: DiyaSpec[] = [];
  for (let z = 9; z > PZ + 1.0; z -= 0.55) for (const s of [-1, 1]) if (Math.abs(z - 1.5) > 1.9) lane.push({ p: [s * 2.05 + 0.04 * Math.sin(z * 5), 0, z], s: 1.0 });
  for (let i = 0; i < 16; i++) { const a = (i / 16) * Math.PI * 2; lane.push({ p: [Math.cos(a) * 1.75, 0, 1.5 + Math.sin(a) * 1.75], s: 1.0 }); } // ring around the alpana
  const dL = new Diyas(ledge, { poolR: 0, clay: "#b8302a" }), dLane = new Diyas(lane, { poolR: 0.42, clay: "#b8302a", pool: [0.3, 0.1, 0.04] });
  root.add(dL.group, dLane.group);
  const ks: KandilSpec[] = outs.slice(0, 10).map((o, i) => ({ p: o.lantern, col: i % 3 ? "#e01818" : "#ff4a12", hot: "#ff9a50", size: 0.22, hang: 0.5, kind: "ball", light: 0, gain: 2.4 }) as KandilSpec);
  for (const [x, z] of [[-2.2, PZ - 1.0], [2.2, PZ - 1.0], [-2.6, PZ - 3.5], [2.6, PZ - 3.5]]) ks.push({ p: [x, 8.4, z], col: "#e01818", hot: "#ff9a50", size: 0.36, hang: 2.6, kind: "ball", light: 0, gain: 2.6 });
  const kand = new Kandils(ks), bulbs = new Bulbs(strands, 1);
  root.add(kand.group, bulbs.group);
  root.add(lightPools([[0, 0, PZ + 1.5], [0, 0, PZ + 4.5], ...outs.slice(0, 10).map((o) => [o.glow[0] * 0.75, 0, o.glow[2]] as V3)], 2.6, [0.34, 0.08, 0.04]));

  const glows: GlowPoint[] = [
    { p: P.stageFront, col: [2.6, 0.6, 0.3], r: 6.5 },
    { p: [0, STAGE + 5.0, SZ + 0.6], col: [1.8, 0.9, 0.3], r: 5.0 },
    { p: [0, 1.2, PZ + 1.8], col: [2.2, 0.55, 0.25], r: 5.0 },
    { p: [0, 5.0, 3.0], col: [1.4, 0.6, 0.2], r: 4.5 },
    { p: [0, 5.0, -5.0], col: [1.4, 0.6, 0.2], r: 4.5 },
    ...outs.slice(0, 10).map((o) => ({ p: o.glow, col: [1.4, 0.55, 0.25] as V3, r: 3.2 })),
  ];
  return {
    root,
    update: (fr: SetFrame) => { const t = fr.t; dL.update(t); dLane.update(t); kand.update(t); bulbs.update(t); standIns(fr, MARKS, { kali: 3.4 }); },
    glows: () => glows,
  };
};

export const SET: SetModule = { name: "kolkata", build, VIEWS, MARKS, KENNEY: [] };
export const KOLKATA_STAGE = STAGE;
