// POL: an old Ahmedabad pol lane on Diwali night (Lakshmi Puja, shots 7 and 9). Tall narrow three-storey carved timber
// houses in green, red, cream, blue and yellow: red turned columns carrying the projecting upper floors, carved
// brackets, cream window frames with red panels and open shutters, jali lattice bands, sloping corrugated-tin awnings
// on red struts, a glazed gallery on the top floor. Hanging lanterns, festoons and fairy lights across the lane, diyas
// on every otla step. On the left, a merchant's open shopfront: white gaddi with maroon velvet bolsters, a low desk
// with the red chopda account books (one open, one closed) and a brass diya, a Lakshmi-Ganesh altar niche with
// marigolds, red swastiks and kumkum marks at the door, a rangoli at the doorstep.
//
// Layout: lane along z (lens looks toward -z), ground-floor facades at x = +-2.6, upper floors project into the lane.
// The shop is the left house at z = 0 (opening faces +x).
import * as THREE from "three";
import { Batch, lam, V } from "../build";
import { Diyas, DiyaSpec } from "../lamps";
import { ctex, rng } from "../paint";
import type { SetModule, SetInstance, SetCtx, SetFrame, GlowPoint, V3 } from "./types";
import { Frame, Hole, wallGeo, opening, columnGeo, bracketGeo, plasterMat, woodMat, flatMat, litMat, slabTex, jaliTex, tinTex, shutterTex, doorTex, TAU } from "./arch";
import { Bulbs, Kandils, KandilSpec, HeroDiya, sag, StrandSpec, WARM, MULTI, toran, garlandDrop, rangoliMesh, lightPools, ropeGeo, ropeMat, MARIGOLD } from "./lanterns";
import { standIns } from "./standins";

const FX = 2.6;          // ground-floor facade distance from the lane axis
const OT = 0.55;         // otla (raised plinth) height
// shop: left house at z = 0, local frame yaw = +pi/2 (local +z -> world +x, local x -> world -z)
const SHOP_Z = 0;
const SD = 2.8;          // shop depth behind the facade
const shopW = (lx: number, ly: number, lz: number): V3 => [-FX + lz, ly, SHOP_Z - lx]; // local -> world for the shop
/** the Lakshmi-Ganesh altar niche (shop-local x): just left of the merchant's turban in shop_ms, so the altar's glow on
 *  "Lakshmi's" plays on screen */
const ALTAR_X = -0.45;
/** the brass desk diya (shop-local) and its HeroDiya scale / yaw */
const DESK_DIYA = [0.35 - 0.37, OT + 0.3 + 0.19, -0.95 - 0.04] as const, DESK_S = 0.9, DESK_YAW = -0.3;

export const MARKS: Record<string, V3> = {
  // the merchant sits cross-legged on the gaddi facing the lane (card anchor = where he sits)
  merchant: shopW(0.35, OT + 0.16, -1.75),
  // the open chopda on the desk top
  book: shopW(0.35, OT + 0.43, -0.95),
  // the Lakshmi-Ganesh altar niche (centre)
  altar: shopW(ALTAR_X, OT + 1.55, -SD + 0.12),
  // the doorstep rangoli in the lane
  rangoli: [-FX + 0.95, 0, SHOP_Z],
};

export const VIEWS = {
  default: { pos: [0.95, 1.45, 13.5], look: [-0.55, 3.3, -10], fov: 52 },
  // MS of the merchant on his gaddi, from the lane: face ~39 % down the frame, his hands and the desk above the
  // caption band
  shop_ms: { pos: [-0.45, 1.62, -0.05], look: shopW(0.2, OT + 0.55, -1.7), fov: 46 },
  // the lane: tall carved houses, lanterns and lights converging, the shop's warm glow on the left
  lane_wide: { pos: [0.95, 1.45, 13.5], look: [-0.55, 3.3, -10], fov: 52 },
  // insert along the desk (from the merchant's left, he stays out of frame): the brass diya near the lens, the open
  // chopda with the kumkum swastik in the middle, the closed new chopda behind it
  book_cu: { pos: shopW(-0.72, OT + 1.3, -0.5), look: shopW(0.27, OT + 0.37, -0.97), fov: 40 },
} satisfies Record<string, { pos: V3; look: V3; fov?: number; roll?: number }>;

// ---------------- painted pieces ----------------
/** carved window frame panel for the upper floors: cream frame with red inset panels (u across, v up) */
const polWinFrameTex = (key: string, frame: string, accent: string) => ctex("polFrame" + key, 256, 512, (g) => {
  g.fillStyle = frame; g.fillRect(0, 0, 256, 512);
  g.fillStyle = accent; g.fillRect(24, 24, 208, 40); g.fillRect(24, 448, 208, 40);
  g.strokeStyle = "rgba(60,30,20,0.6)"; g.lineWidth = 4; g.strokeRect(24, 24, 208, 40); g.strokeRect(24, 448, 208, 40);
  for (let i = 0; i < 6; i++) { g.fillStyle = frame; g.beginPath(); g.arc(44 + i * 34, 44, 9, 0, TAU); g.fill(); }
});
/** the altar picture: Lakshmi (pink, on a lotus) and Ganesh (orange, elephant head) as simple painted icons in frames */
const altarTex = () => ctex("polAltar", 512, 512, (g) => {
  g.fillStyle = "#8a1a1a"; g.fillRect(0, 0, 512, 512);
  for (let i = 0; i < 40; i++) { g.fillStyle = "rgba(255,200,80,0.25)"; g.beginPath(); g.arc((i * 97) % 512, (i * 53) % 512, 3, 0, TAU); g.fill(); }
  const frame = (x: number) => { g.fillStyle = "#e3b04a"; g.fillRect(x, 70, 190, 300); g.fillStyle = "#fff2d0"; g.fillRect(x + 14, 84, 162, 272); };
  frame(40); frame(282);
  // Lakshmi: pink sari, gold crown, seated on a pink lotus, four arms suggested by two gold arcs
  g.save(); g.translate(135, 220);
  g.fillStyle = "#ff8fb0"; g.beginPath(); g.ellipse(0, 120, 70, 20, 0, 0, TAU); g.fill();                    // lotus base
  for (let k = -3; k <= 3; k++) { g.fillStyle = k % 2 ? "#ff6f9a" : "#ffa8c4"; g.beginPath(); g.ellipse(k * 18, 104, 12, 26, k * 0.25, 0, TAU); g.fill(); }
  g.fillStyle = "#d8205a"; g.beginPath(); g.moveTo(-42, 100); g.quadraticCurveTo(-30, -10, 0, -20); g.quadraticCurveTo(30, -10, 42, 100); g.closePath(); g.fill(); // sari
  g.fillStyle = "#f6c79a"; g.beginPath(); g.arc(0, -42, 24, 0, TAU); g.fill();                              // face
  g.fillStyle = "#e3b04a"; g.beginPath(); g.moveTo(-20, -60); g.lineTo(-12, -86); g.lineTo(0, -68); g.lineTo(12, -86); g.lineTo(20, -60); g.closePath(); g.fill(); // crown
  g.strokeStyle = "#e3b04a"; g.lineWidth = 6; g.beginPath(); g.arc(0, 10, 52, 3.6, 5.8); g.stroke();
  g.fillStyle = "#ffd23a"; for (const dx of [-30, 0, 30]) { g.beginPath(); g.arc(dx, 135, 6, 0, TAU); g.fill(); }     // coins
  g.restore();
  // Ganesh: orange body, big head with ears and trunk, gold crown, a laddoo
  g.save(); g.translate(377, 230);
  g.fillStyle = "#ff8a2a"; g.beginPath(); g.ellipse(0, 70, 56, 66, 0, 0, TAU); g.fill();                    // belly
  g.fillStyle = "#e8302a"; g.fillRect(-56, 96, 112, 36);                                                   // dhoti
  g.fillStyle = "#ff9a3a"; g.beginPath(); g.ellipse(-46, -38, 30, 38, -0.3, 0, TAU); g.fill(); g.beginPath(); g.ellipse(46, -38, 30, 38, 0.3, 0, TAU); g.fill(); // ears
  g.fillStyle = "#ffa84a"; g.beginPath(); g.arc(0, -40, 36, 0, TAU); g.fill();                              // head
  g.strokeStyle = "#ffa84a"; g.lineWidth = 18; g.lineCap = "round"; g.beginPath(); g.moveTo(0, -24); g.quadraticCurveTo(4, 20, 26, 26); g.stroke(); // trunk
  g.fillStyle = "#3a1a10"; g.beginPath(); g.arc(-12, -46, 4, 0, TAU); g.fill(); g.beginPath(); g.arc(12, -46, 4, 0, TAU); g.fill();
  g.fillStyle = "#e3b04a"; g.beginPath(); g.moveTo(-26, -66); g.lineTo(-14, -100); g.lineTo(0, -78); g.lineTo(14, -100); g.lineTo(26, -66); g.closePath(); g.fill();
  g.fillStyle = "#ffcf3a"; g.beginPath(); g.arc(-40, 70, 12, 0, TAU); g.fill();                             // laddoo
  g.restore();
  // marigold garlands across both frames
  for (const x of [40, 282]) { g.strokeStyle = "#f39a12"; g.lineWidth = 16; g.beginPath(); g.moveTo(x + 6, 80); g.quadraticCurveTo(x + 95, 230, x + 184, 80); g.stroke(); }
});
/** red cloth chopda cover with a gold border and a swastik (closed book) */
const chopdaTex = () => ctex("chopdaCover", 256, 384, (g) => {
  g.fillStyle = "#b8161e"; g.fillRect(0, 0, 256, 384);
  g.strokeStyle = "#e8b84a"; g.lineWidth = 10; g.strokeRect(16, 16, 224, 352);
  g.strokeStyle = "#e8b84a"; g.lineWidth = 3; g.strokeRect(30, 30, 196, 324);
  g.save(); g.translate(128, 192); g.strokeStyle = "#f2c64a"; g.lineWidth = 12; g.lineCap = "square";
  const s = 40; g.beginPath(); g.moveTo(0, -s); g.lineTo(0, s); g.moveTo(-s, 0); g.lineTo(s, 0); g.moveTo(0, -s); g.lineTo(s, -s); g.moveTo(s, 0); g.lineTo(s, s); g.moveTo(0, s); g.lineTo(-s, s); g.moveTo(-s, 0); g.lineTo(-s, -s); g.stroke();
  g.restore();
  for (let i = 0; i < 300; i++) { g.fillStyle = "rgba(0,0,0,0.06)"; g.fillRect((i * 37) % 256, (i * 71) % 384, 2, 2); }
});
/** an open account-book page pair: cream paper, red ruled columns, a kumkum swastik and squiggle "entries" (no text) */
const pagesTex = () => ctex("chopdaPages", 512, 384, (g) => {
  g.fillStyle = "#f6ecd2"; g.fillRect(0, 0, 512, 384);
  g.fillStyle = "rgba(160,120,60,0.15)"; g.fillRect(244, 0, 24, 384);                          // gutter shade
  for (const x0 of [0, 268]) {
    g.strokeStyle = "rgba(200,40,40,0.7)"; g.lineWidth = 2;
    for (const cx of [x0 + 40, x0 + 170]) { g.beginPath(); g.moveTo(cx, 20); g.lineTo(cx, 364); g.stroke(); }
    g.strokeStyle = "rgba(120,110,160,0.35)"; g.lineWidth = 1.5;
    for (let y = 40; y < 370; y += 22) { g.beginPath(); g.moveTo(x0 + 14, y); g.lineTo(x0 + 230, y); g.stroke(); }
  }
  // left page: the swastik and the four dots in kumkum, with turmeric dots
  g.save(); g.translate(130, 150); g.strokeStyle = "#d0202a"; g.lineWidth = 9; g.lineCap = "square";
  const s = 34; g.beginPath(); g.moveTo(0, -s); g.lineTo(0, s); g.moveTo(-s, 0); g.lineTo(s, 0); g.moveTo(0, -s); g.lineTo(s, -s); g.moveTo(s, 0); g.lineTo(s, s); g.moveTo(0, s); g.lineTo(-s, s); g.moveTo(-s, 0); g.lineTo(-s, -s); g.stroke();
  g.fillStyle = "#d0202a"; for (const [x, y] of [[-17, -17], [17, -17], [17, 17], [-17, 17]]) { g.beginPath(); g.arc(x, y, 5, 0, TAU); g.fill(); }
  g.restore();
  g.fillStyle = "#e8a020"; for (const x of [70, 190]) { g.beginPath(); g.arc(x, 250, 8, 0, TAU); g.fill(); }
  // right page: squiggle "entries" in ink (illegible on purpose)
  g.strokeStyle = "rgba(40,30,80,0.75)"; g.lineWidth = 2.2;
  for (let row = 0; row < 12; row++) {
    const y = 52 + row * 22; let x = 300;
    g.beginPath(); g.moveTo(x, y);
    while (x < 420) { x += 6; g.lineTo(x, y - 4 * Math.abs(Math.sin(x * 0.9 + row))); }
    g.stroke();
    g.beginPath(); g.moveTo(450, y); for (let k = 0; k < 6; k++) g.lineTo(450 + k * 8, y - (k % 2) * 6); g.stroke();
  }
});
/** white gaddi mattress cloth with a faint woven stripe */
const gaddiTex = () => ctex("gaddi", 512, 512, (g) => {
  g.fillStyle = "#f4f1ea"; g.fillRect(0, 0, 512, 512);
  for (let y = 0; y < 512; y += 16) { g.fillStyle = "rgba(180,170,150,0.12)"; g.fillRect(0, y, 512, 6); }
  g.strokeStyle = "rgba(160,150,130,0.25)"; g.lineWidth = 2; for (let i = 0; i < 20; i++) { g.beginPath(); g.moveTo((i * 61) % 512, 0); g.quadraticCurveTo((i * 29) % 512, 256, (i * 83) % 512, 512); g.stroke(); }
});
const bolsterTex = () => ctex("bolsterVelvet", 256, 256, (g) => {
  // maroon velvet (a soft sheen band along the roll) with gold zari bands near both ends
  g.fillStyle = "#8e1f2f"; g.fillRect(0, 0, 256, 256);
  const gr = g.createLinearGradient(0, 0, 256, 0);
  gr.addColorStop(0, "rgba(255,190,200,0)"); gr.addColorStop(0.35, "rgba(255,190,200,0.10)"); gr.addColorStop(0.5, "rgba(255,190,200,0.16)"); gr.addColorStop(0.65, "rgba(255,190,200,0.10)"); gr.addColorStop(1, "rgba(255,190,200,0)");
  g.fillStyle = gr; g.fillRect(0, 0, 256, 256);
  for (const y of [36, 220]) {
    g.fillStyle = "#e8b84a"; g.fillRect(0, y - 9, 256, 18);
    g.fillStyle = "#b07a1e"; g.fillRect(0, y - 9, 256, 2); g.fillRect(0, y + 7, 256, 2);
    g.fillStyle = "#fff0b8"; for (let x = 6; x < 256; x += 16) g.fillRect(x, y - 2, 6, 4);
  }
});
/** red swastik on a turmeric square, with kumkum dots (painted beside the shop door) */
const swastikTex = () => ctex("polSwastik", 256, 256, (g) => {
  g.clearRect(0, 0, 256, 256);
  g.fillStyle = "#f2b72a"; g.beginPath(); g.arc(128, 128, 112, 0, TAU); g.fill();
  g.save(); g.translate(128, 128); g.strokeStyle = "#c8141e"; g.lineWidth = 20; g.lineCap = "square";
  const s = 62; g.beginPath(); g.moveTo(0, -s); g.lineTo(0, s); g.moveTo(-s, 0); g.lineTo(s, 0); g.moveTo(0, -s); g.lineTo(s, -s); g.moveTo(s, 0); g.lineTo(s, s); g.moveTo(0, s); g.lineTo(-s, s); g.moveTo(-s, 0); g.lineTo(-s, -s); g.stroke();
  g.fillStyle = "#c8141e"; for (const [x, y] of [[-30, -30], [30, -30], [30, 30], [-30, 30]]) { g.beginPath(); g.arc(x, y, 9, 0, TAU); g.fill(); }
  g.restore();
});

// ---------------- a pol house ----------------
type PolOpts = { w: number; wall: string; frame: string; accent: string; shut: string; seed: number; shop?: boolean; lit?: number };
type PolOut = { lanterns: V3[]; steps: V3[]; sills: V3[]; glow: V3; eave: [V3, V3] };
const polHouse = (b: Batch, f: Frame, o: PolOpts): PolOut => {
  const { w } = o, hw = w / 2, r = rng(o.seed * 13 + 1);
  const wall = plasterMat("pol" + o.wall, o.wall), red = woodMat("polRed" + o.accent, o.accent), cream = woodMat("polCream" + o.frame, o.frame);
  const stone = lam("polStone", () => ({ map: slabTex("polStone", ["#9a9488", "#8f897e", "#a49e92"], "#5e5a52", 0.5) }));
  const tin = lam("polTin", () => ({ map: tinTex("pol", "#a7a9a6"), side: THREE.DoubleSide }));
  const jali = lam("polJali" + o.frame, () => ({ map: jaliTex("pol" + o.frame, o.frame, "#2c1a16") }));
  const shutter = lam("polShut" + o.shut, () => ({ map: shutterTex("pol" + o.shut, o.shut) }));
  const lit = litMat("polRoom", 1.05, "#ffb050", "#ffe2a0", "curtain"), lit2 = litMat("polRoom2", 1.0, "#ffa448", "#ffd890", "room"), dark = flatMat("#1e1a30");
  const H0 = 3.3, H1 = 3.0, H2 = 2.8, P1 = 0.55, P2 = 0.95;  // storey heights and projections
  const y1 = H0, y2 = H0 + H1, y3 = H0 + H1 + H2;
  // house body behind the facades
  const zb = o.shop ? -SD - 0.25 : -1.2;
  f.box(wall, -hw, 0, -8, hw, y3, zb, 4);
  for (const s of [-1, 1]) { // side walls closing the projecting floors (hidden between neighbours, seen at gaps)
    const xa = s < 0 ? -hw : hw - 0.04, xb = s < 0 ? -hw + 0.04 : hw;
    if (!o.shop) f.box(wall, xa, 0, zb, xb, y1, 0, 4);
    f.box(wall, xa, y1, zb, xb, y2, P1, 4);
    f.box(wall, xa, y2, zb, xb, y3, P2, 4);
  }
  // otla and ground floor
  if (!o.shop) f.box(stone, -hw, 0, -1.2, hw, OT, 0.85, 4);
  const sills: V3[] = [], steps: V3[] = [];
  if (!o.shop) {
    const door: Hole = { x: 0, y: OT, w: 1.15, h: 2.3 };
    const win: Hole = { x: hw * 0.55, y: OT + 0.9, w: 0.8, h: 1.1 };
    f.geo(wallGeo(-hw, hw, OT - 0.05, y1, w > 4.8 ? [door, win] : [door], 4), wall);
    const open = o.seed % 2 === 1;
    opening(f, door, { reveal: red, fill: open ? litMat("polDoorway", 1.15, "#ff9c45", "#ffe0a0", "room") : lam("polDoor" + o.accent, () => ({ map: doorTex("pol" + o.accent, "#6a3a22", { brass: true }) })), trim: cream }, open ? 0.9 : 0.25, 0.12, 0.06, true);
    if (open) for (const s of [-1, 1]) f.ub(lam("polDoor" + o.accent, () => ({ map: doorTex("pol" + o.accent, "#6a3a22", { brass: true }) })), s * 0.54 - 0.03, OT, -0.7, s * 0.54 + 0.03, OT + 2.25, -0.12);
    if (w > 4.8) opening(f, win, { reveal: wall, fill: r() < 0.5 ? lit : lit2, trim: cream, sill: cream }, 0.22, 0.1, 0.05);
    f.box(stone, -0.7, 0, 0.85, 0.7, OT * 0.5, 1.2, 2);
    steps.push(f.w(-0.55, OT * 0.5 + 0.005, 1.03), f.w(0.55, OT * 0.5 + 0.005, 1.03), f.w(-0.5, OT + 0.005, 0.7), f.w(0.5, OT + 0.005, 0.7));
  }
  // red turned columns carrying the first floor, beam, carved brackets
  const col = columnGeo(y1 - OT - 0.2, 0.1);
  for (const x of [-hw + 0.32, hw - 0.32]) {
    f.geo(col, red, x, OT, 0.6);
    f.ub(cream, x - 0.17, y1 - 0.2, 0.43, x + 0.17, y1 - 0.05, 0.77); // white capital
  }
  f.box(red, -hw, y1 - 0.06, -1.2, hw, y1 + 0.16, P1 + 0.08, 1, true);
  for (const x of [-hw + 0.32, 0, hw - 0.32]) f.geo(bracketGeo(0.42, 0.3, 0.09), red, x, y1 - 0.36, 0.2, -Math.PI / 2);
  // first floor (projects P1): jali band, carved windows with open shutters, tin awning on red struts
  const nW = w > 5 ? 3 : 2, wins1: Hole[] = [];
  for (let i = 0; i < nW; i++) wins1.push({ x: -hw + ((i + 0.5) * w) / nW, y: y1 + 0.95, w: 0.8, h: 1.35 });
  f.geo(wallGeo(-hw, hw, y1 + 0.16, y2, wins1, 4), wall, 0, 0, P1);
  const f1 = f.offset(0, 0, P1);
  for (const [i, h] of wins1.entries()) {
    const fill = (i + o.seed) % 4 === 3 ? dark : (i + o.seed) % 2 ? lit : lit2;
    opening(f1, h, { reveal: wall, fill, trim: cream, sill: cream }, 0.24, 0.13, 0.06);
    for (const s of [-1, 1]) f1.box(shutter, h.x + s * (h.w / 2 + 0.31) - 0.2, h.y, 0.06, h.x + s * (h.w / 2 + 0.31) + 0.2, h.y + h.h, 0.1, 0);
    sills.push(f1.w(h.x, h.y - 0.08, 0.16));
  }
  f1.box(jali, -hw + 0.05, y1 + 0.18, 0.02, hw - 0.05, y1 + 0.78, 0.08, 0);
  f1.ub(red, -hw, y1 + 0.78, 0, hw, y1 + 0.86, 0.12);
  // tin awning over the first-floor windows, on red struts
  const ay = y2 - 0.25;
  const awn = new THREE.BufferGeometry();
  awn.setAttribute("position", new THREE.Float32BufferAttribute([-hw, ay, 0.1, hw, ay, 0.1, hw, ay - 0.35, 0.95, -hw, ay, 0.1, hw, ay - 0.35, 0.95, -hw, ay - 0.35, 0.95], 3));
  awn.setAttribute("uv", new THREE.Float32BufferAttribute([0, 1, w / 2, 1, w / 2, 0, 0, 1, w / 2, 0, 0, 0], 2));
  awn.computeVertexNormals(); f1.geo(awn, tin);
  for (const x of [-hw + 0.2, 0, hw - 0.2]) f1.geo(new THREE.BoxGeometry(0.06, 0.06, 0.95).applyMatrix4(new THREE.Matrix4().makeRotationX(-0.6)), red, x, ay - 0.45, 0.42);
  f1.ub(red, -hw, y2 - 0.08, -0.3, hw, y2 + 0.1, 0.42);
  // second floor (projects P2): glazed gallery (row of narrow lit windows), deep tin roof on red rafters
  const f2 = f.offset(0, 0, P2);
  const nG = Math.max(3, Math.round(w / 0.9)), gw = (w - 0.4) / nG, wins2: Hole[] = [];
  for (let i = 0; i < nG; i++) wins2.push({ x: -hw + 0.2 + (i + 0.5) * gw, y: y2 + 0.85, w: gw - 0.16, h: 1.2 });
  f2.geo(wallGeo(-hw, hw, y2 + 0.1, y3, wins2, 4), wall);
  wins2.forEach((h, i) => opening(f2, h, { reveal: cream, fill: (i + o.seed) % 3 === 0 ? dark : lit2, trim: cream }, 0.12, 0.06, 0.04));
  f2.box(jali, -hw + 0.05, y2 + 0.12, 0.02, hw - 0.05, y2 + 0.72, 0.08, 0);
  f2.ub(red, -hw, y2 + 0.72, 0, hw, y2 + 0.8, 0.12);
  const ry = y3 + 0.1;
  const roof = new THREE.BufferGeometry();
  roof.setAttribute("position", new THREE.Float32BufferAttribute([-hw - 0.1, ry, -0.4, hw + 0.1, ry, -0.4, hw + 0.1, ry - 0.42, 0.95, -hw - 0.1, ry, -0.4, hw + 0.1, ry - 0.42, 0.95, -hw - 0.1, ry - 0.42, 0.95], 3));
  roof.setAttribute("uv", new THREE.Float32BufferAttribute([0, 1, w / 2, 1, w / 2, 0, 0, 1, w / 2, 0, 0, 0], 2));
  roof.computeVertexNormals(); f2.geo(roof, tin);
  for (let x = -hw + 0.1; x <= hw; x += 0.55) f2.geo(new THREE.BoxGeometry(0.05, 0.08, 1.35).applyMatrix4(new THREE.Matrix4().makeRotationX(-0.3)), red, x, ry - 0.27, 0.28);
  f2.ub(red, -hw - 0.1, ry - 0.5, 0.9, hw + 0.1, ry - 0.38, 0.98); // fascia
  // terrace railing on top
  f.box(cream, -hw, y3, -8, hw, y3 + 0.12, -1.2 + P2, 2);
  for (let x = -hw + 0.1; x < hw; x += 0.25) f.ub(cream, x - 0.02, y3 + 0.12, -0.32 + P2 - 0.06, x + 0.02, y3 + 0.85, -0.32 + P2 - 0.02);
  f.ub(red, -hw, y3 + 0.85, -0.36 + P2 - 0.08, hw, y3 + 0.92, -0.32 + P2);
  return {
    lanterns: [f.w(0, y1 - 0.75, P1 + 0.1)],
    steps, sills, glow: f.w(0, 2.2, 1.0),
    eave: [f2.w(-hw, ry - 0.5, 0.95), f2.w(hw, ry - 0.5, 0.95)],
  };
};

// ---------------- the merchant's shop ----------------
const shop = (b: Batch, f: Frame, w: number) => {
  const hw = w / 2;
  const wall = plasterMat("polShopWall", "#dcc092"), red = woodMat("polRed#c0392b", "#c0392b"), teak = woodMat("polTeak", "#8a5230");
  const stone = lam("polStone", () => ({ map: slabTex("polStone", ["#9a9488", "#8f897e", "#a49e92"], "#5e5a52", 0.5) }));
  // the open front: two wall stubs, the big opening, the shop room behind (floor, back wall, side walls, ceiling)
  f.geo(wallGeo(-hw, hw, -0.05, 3.3, [{ x: 0, y: OT, w: w - 1.0, h: 2.55 }], 4), plasterMat("polShopFront", "#d8b25a"));
  f.box(stone, -hw, 0, -SD, hw, OT, 0.85, 4);
  f.box(wall, -hw + 0.3, OT, -SD - 0.2, hw - 0.3, 3.2, -SD, 4);                                      // back wall
  for (const s of [-1, 1]) f.box(wall, s < 0 ? -hw + 0.3 : hw - 0.5, OT, -SD, s < 0 ? -hw + 0.5 : hw - 0.3, 3.2, 0, 4); // side walls
  f.box(teak, -hw + 0.3, 3.05, -SD, hw - 0.3, 3.2, 0, 1, true);                                        // ceiling
  f.box(lam("polShopFloor", () => ({ map: slabTex("polShopFloor", ["#c8a878", "#bf9f70", "#d0b080"], "#8a6a48", 0.4) })), -hw + 0.3, OT, -SD, hw - 0.3, OT + 0.01, 0, 2);
  // folding shutters pushed back to both sides (dark teak panels)
  for (const s of [-1, 1]) for (let k = 0; k < 3; k++) f.ub(teak, s * (hw - 0.58) - 0.03 + s * k * 0.05, OT + 0.05, -0.15 - k * 0.22, s * (hw - 0.58) + 0.03 + s * k * 0.05, OT + 2.45, -0.02 - k * 0.22);
  // gaddi: white mattress over most of the floor, bolsters along the back wall
  const gaddi = lam("gaddi", () => ({ map: gaddiTex() })), bol = lam("bolsterVelvet", () => ({ map: bolsterTex() }));
  const gz0 = -SD + 0.05, gz1 = -0.55;
  f.box(gaddi, -hw + 0.55, OT, gz0, hw - 0.55, OT + 0.14, gz1, 1);
  f.ub(gaddi, -hw + 0.5, OT, gz1 - 0.02, hw - 0.5, OT + 0.13, gz1 + 0.06); // rolled front edge
  for (const x of [-1.35, 1.35]) f.geo(new THREE.CylinderGeometry(0.17, 0.17, 0.72, 16).rotateZ(Math.PI / 2), bol, x * (hw - 0.9) / 1.35, OT + 0.31, -SD + 0.32);
  f.geo(new THREE.CylinderGeometry(0.15, 0.15, 0.6, 16).rotateX(Math.PI / 2), bol, hw - 0.9, OT + 0.29, -1.6);
  // low desk (dhalio) with a sloped top, carved legs, brass corners
  const dx = 0.35, dz = -0.95, dw = 1.0, dd = 0.5, dh = 0.3;
  f.box(teak, dx - dw / 2, OT + 0.14, dz - dd / 2, dx + dw / 2, OT + 0.2, dz + dd / 2, 1, true);
  for (const [lx, lz] of [[-1, -1], [1, -1], [1, 1], [-1, 1]]) f.geo(new THREE.CylinderGeometry(0.035, 0.03, dh - 0.06, 8), teak, dx + lx * (dw / 2 - 0.06), OT + 0.2 + (dh - 0.06) / 2, dz + lz * (dd / 2 - 0.06));
  const top = new THREE.BoxGeometry(dw, 0.05, dd).applyMatrix4(new THREE.Matrix4().makeRotationX(-0.18));
  f.geo(top, teak, dx, OT + dh + 0.12, dz);
  for (const lx of [-1, 1]) f.ub(flatMat("#e3b04a", "#7a5010", 0.25), dx + lx * (dw / 2 - 0.03) - 0.025, OT + dh + 0.1, dz + dd / 2 - 0.05, dx + lx * (dw / 2 - 0.03) + 0.025, OT + dh + 0.15, dz + dd / 2 + 0.005); // small brass caps
  // the chopdas: the open one on the desk, a closed one beside it, a small stack on the gaddi
  const cover = lam("chopdaCover", () => ({ map: chopdaTex() })), pages = lam("chopdaPages", () => ({ map: pagesTex(), emissive: new THREE.Color(0.035, 0.03, 0.025), emissiveMap: pagesTex() }));
  const pg = new THREE.PlaneGeometry(0.44, 0.31, 22, 1).rotateX(-Math.PI / 2);
  const pp = pg.attributes.position as THREE.BufferAttribute;
  for (let i = 0; i < pp.count; i++) { const x = Math.abs(pp.getX(i)); pp.setY(i, 0.022 * Math.min(1, x / 0.05) * (1 - 0.35 * x / 0.22)); }
  pg.computeVertexNormals();
  const tilt = new THREE.Matrix4().makeRotationX(-0.18);
  f.geo(new THREE.BoxGeometry(0.47, 0.012, 0.33).applyMatrix4(tilt), cover, dx - 0.02, OT + dh + 0.152, dz);
  f.geo(pg.clone().applyMatrix4(tilt), pages, dx - 0.02, OT + dh + 0.162, dz);
  f.geo(new THREE.BoxGeometry(0.24, 0.045, 0.33).applyMatrix4(tilt), cover, dx + 0.37, OT + dh + 0.172, dz + 0.01); // a closed new chopda beside it
  f.geo(new THREE.BoxGeometry(0.24, 0.05, 0.33), cover, dx + 0.36, OT + 0.17, dz + 0.42); // and one on the gaddi edge
  f.geo(new THREE.BoxGeometry(0.24, 0.05, 0.33), cover, -1.0, OT + 0.17, -1.9);
  f.geo(new THREE.BoxGeometry(0.24, 0.05, 0.33), cover, -1.0, OT + 0.22, -1.9, 0.2);
  // altar niche in the back wall: arched recess with the painted Lakshmi-Ganesh picture, marigolds, a diya, flowers
  const ax = ALTAR_X, ay = OT + 1.0;
  f.ub(lam("polAltar", () => ({ map: altarTex(), emissive: new THREE.Color(0.28, 0.24, 0.2), emissiveMap: altarTex() })), ax - 0.42, ay + 0.15, -SD + 0.005, ax + 0.42, ay + 1.0, -SD + 0.02);
  f.ub(red, ax - 0.5, ay + 0.02, -SD, ax + 0.5, ay + 0.12, -SD + 0.32);   // altar shelf
  f.geo(new THREE.TorusGeometry(0.46, 0.05, 6, 20, Math.PI), red, ax, ay + 0.98, -SD + 0.04);
  for (const s of [-1, 1]) f.ub(red, ax + s * 0.46 - 0.05, ay + 0.12, -SD, ax + s * 0.46 + 0.05, ay + 0.98, -SD + 0.08);
  // a hanging brass bell lamp and a calendar-like red cloth on the side wall
  f.ub(flatMat("#a01c24"), hw - 0.52, OT + 1.0, -2.2, hw - 0.5, OT + 1.9, -1.3);
  return {
    altarLamp: f.w(ax, ay + 0.13, -SD + 0.2), altarFlowers: f.w(ax, ay + 0.15, -SD + 0.22), deskDiya: f.w(...DESK_DIYA),
    toran: [f.w(-hw + 0.5, OT + 2.62, 0.08), f.w(hw - 0.5, OT + 2.62, 0.08)] as [V3, V3],
    swastiks: [f.w(-hw + 0.25, OT + 1.6, 0.012), f.w(hw - 0.25, OT + 1.6, 0.012)],
    steps: [f.w(-0.9, OT + 0.005, 0.72), f.w(-0.3, OT + 0.005, 0.72), f.w(0.3, OT + 0.005, 0.72), f.w(0.9, OT + 0.005, 0.72)],
    inside: f.w(0, 1.9, -1.2),
  };
};

// ---------------- build ----------------
const build = (_ctx: SetCtx): SetInstance => {
  const root = new THREE.Group(), b = new Batch();
  // lane paving (worn stone setts) and the cross-lane at the far end
  const pave = lam("polPave", () => ({ map: slabTex("polPave", ["#8e8a84", "#85817b", "#97938c", "#7d7a75"], "#55524e", 0.35) }));
  const pg = new THREE.PlaneGeometry(12, 70).rotateX(-Math.PI / 2), puv = pg.attributes.uv as THREE.BufferAttribute;
  for (let i = 0; i < puv.count; i++) puv.setXY(i, puv.getX(i) * 3, puv.getY(i) * 17.5);
  b.add(pg, pave, new THREE.Matrix4().makeTranslation(0, 0, -5));
  // houses: left side (facades face +x) and right side (face -x)
  const PAL: [string, string, string, string][] = [
    ["#5aa36a", "#efe0c0", "#c0392b", "#2f6a4e"], ["#c8443a", "#efe0c0", "#7a2a1a", "#2f5a8a"], ["#ecdcb8", "#f4ead2", "#c0392b", "#3a6a5a"],
    ["#4f86c6", "#efe0c0", "#c0392b", "#2a4a7a"], ["#e8b84a", "#f4ead2", "#c0392b", "#5a3a22"], ["#e58a9a", "#f4ead2", "#a8302a", "#2f6a4e"],
  ];
  const outs: PolOut[] = [];
  const left = [[9.8, 5.2], [4.78, 4.8], [-4.92, 4.6], [-9.78, 5.0], [-14.82, 5.0], [-19.66, 4.6]] as const;
  const right = [[10.25, 4.6], [5.42, 5.0], [0.5, 4.8], [-4.32, 4.8], [-9.14, 4.8], [-14.18, 5.2], [-19.22, 4.8]] as const;
  left.forEach(([z, w], i) => outs.push(polHouse(b, new Frame(b, -FX, 0, z, Math.PI / 2), { w, wall: PAL[i % 6][0], frame: PAL[i % 6][1], accent: PAL[i % 6][2], shut: PAL[i % 6][3], seed: i + 1 })));
  right.forEach(([z, w], i) => outs.push(polHouse(b, new Frame(b, FX, 0, z, -Math.PI / 2), { w, wall: PAL[(i + 3) % 6][0], frame: PAL[(i + 3) % 6][1], accent: PAL[(i + 3) % 6][2], shut: PAL[(i + 3) % 6][3], seed: i + 11 })));
  // the shop house (left, z = 0): its upper floors from polHouse with an open shop below
  const shopF = new Frame(b, -FX, 0, SHOP_Z, Math.PI / 2);
  const shopOut = polHouse(b, shopF, { w: 4.6, wall: "#3f8a5a", frame: "#efe0c0", accent: "#c0392b", shut: "#2a4a7a", seed: 7, shop: true });
  outs.push(shopOut);
  const S = shop(b, shopF, 4.6);
  // the far end: a cross-wall with a carved khadki gate (closes the lane, lit)
  outs.push(polHouse(b, new Frame(b, 0, 0, -22.4, 0), { w: 7.0, wall: "#e8b84a", frame: "#f4ead2", accent: "#c0392b", shut: "#2f6a4e", seed: 21 }));

  // toran and swastiks at the shop, garlands, rangoli at the doorstep
  toran(b, S.toran[0], S.toran[1], { sag: 0.14, drops: 9 });
  garlandDrop(b, S.toran[0], 1.5); garlandDrop(b, S.toran[1], 1.5);
  b.build(root);
  const swm = lam("polSwastik", () => ({ map: swastikTex(), transparent: true, alphaTest: 0.1, emissive: new THREE.Color(0.2, 0.2, 0.2), emissiveMap: swastikTex() }));
  for (const p of S.swastiks) { const m = new THREE.Mesh(new THREE.PlaneGeometry(0.36, 0.36), swm); m.position.set(...p); m.rotation.y = Math.PI / 2; root.add(m); }
  root.add(rangoliMesh("polDoor", "door", MARKS.rangoli[0], MARKS.rangoli[2], 1.25, 0.34, Math.PI / 2));

  // ---- lamps ----
  const ledge: DiyaSpec[] = [];
  for (const o of outs) { for (const p of o.steps) ledge.push({ p, s: 0.95 }); for (const p of o.sills) ledge.push({ p, s: 0.85 }); }
  for (const p of S.steps) ledge.push({ p, s: 1 });
  ledge.push({ p: S.altarLamp, s: 0.9 });
  const ground: DiyaSpec[] = [];
  for (let i = 0; i < 9; i++) { const a = (i / 9) * Math.PI * 2; ground.push({ p: [MARKS.rangoli[0] + Math.cos(a) * 0.72, 0, MARKS.rangoli[2] + Math.sin(a) * 0.72], s: 0.9 }); }
  const dL = new Diyas(ledge, { poolR: 0 }), dG = new Diyas(ground, { poolR: 0.45, pool: [0.32, 0.15, 0.04] });
  root.add(dL.group, dG.group);
  const desk = new HeroDiya(S.deskDiya, DESK_S, DESK_YAW, -1, true);
  root.add(desk.group, ...desk.fx);
  // hanging lanterns (round paper and star) under the first-floor beams, lights and festoons across the lane
  const KC = ["#ff3f3a", "#ffb21e", "#ff6a2a", "#ff4f9a", "#3fd06a", "#ffd23a"];
  const ks: KandilSpec[] = outs.map((o, i) => ({ p: o.lanterns[0], col: KC[i % KC.length], size: 0.24, hang: 0.4, kind: i % 3 === 0 ? "star" : "ball", light: 0, gain: o === shopOut ? 1.35 : 2.3 }) as KandilSpec);
  const strands: StrandSpec[] = [];
  for (const z of [11, 6, 1.5, -3, -7.5, -12, -16.5]) {
    const y = 7.6 + 0.4 * Math.sin(z);
    strands.push({ pts: sag([-1.7, y, z], [1.7, y, z - 0.6], 0.55, 16), step: 0.15, cols: z % 2 ? WARM : MULTI, gain: 3.0, size: 0.018 });
  }
  for (const z of [8.5, -0.5, -9.8]) { // festoons of marigold rope + a hanging star lantern in the middle of each
    const pts = sag([-1.55, 6.9, z], [1.55, 6.9, z + 0.4], 0.7, 20);
    const fb = new Batch(); fb.add(ropeGeo(pts, 0.03), ropeMat()); fb.build(root);
    ks.push({ p: [pts[10].x, pts[10].y - 0.6, pts[10].z], col: KC[Math.abs(Math.round(z)) % KC.length], size: 0.3, hang: 0.45, light: 0, gain: 2.4 });
  }
  for (const o of outs) strands.push({ pts: sag(o.eave[0], o.eave[1], 0.12, 10), step: 0.16, cols: WARM, gain: 2.8, size: 0.016 });
  ks.push({ p: [S.inside[0] + 0.4, 2.95, S.inside[2] + 0.6], col: "#ff9a2a", hot: "#ffd890", size: 0.13, kind: "ball", hang: 0.12, light: 0, gain: 1.3 });
  const kand = new Kandils(ks), bulbs = new Bulbs(strands, 1);
  root.add(kand.group, bulbs.group);
  root.add(lightPools([[MARKS.rangoli[0] + 0.6, 0, 0], [-FX - 1.2, OT, 0]], 2.2, [0.3, 0.14, 0.04]));

  // lamp light: strong inside the shop (a lit room), warm pools at every house front (the world keeps the 12 nearest)
  const glows: GlowPoint[] = [
    { p: S.inside, col: [1.0, 0.55, 0.2], r: 2.6 },
    { p: [S.altarLamp[0], S.altarLamp[1] + 0.3, S.altarLamp[2]], col: [1.0, 0.5, 0.15], r: 1.6 },
    { p: shopW(0.4, OT + 1.2, -SD + 0.5), col: [0.665, 0.364, 0.133], r: 2.0 },   // soft warm fill on the back wall + bolsters
    { p: [MARKS.rangoli[0] + 0.5, 0.5, MARKS.rangoli[2]], col: [1.5, 0.75, 0.22], r: 2.8 },
    ...outs.map((o) => ({ p: o.glow, col: [1.7, 0.92, 0.34] as V3, r: 3.4 })),
  ];
  return {
    root,
    update: (fr: SetFrame) => { const t = fr.t; dL.update(t); dG.update(t); desk.update(t); kand.update(t); bulbs.update(t); standIns(fr, MARKS, { merchant: 0.85 }); },
    glows: (fr: SetFrame) => [desk.glow(fr.t, 1.3, 0.8), ...glows],
  };
};

export const SET: SetModule = { name: "pol", build, VIEWS, MARKS, KENNEY: [] };
// re-exported helpers for the camera agent / stage: shop-local -> world, and the otla (shop floor) height
export const polShopToWorld = shopW;
export const POL_OT = OT;
/** world position of the brass desk diya's wick tip (HeroDiya: tip (0.084, 0.05, 0) turned by yaw, scaled) */
export const polDeskTip = (): V3 => {
  const p = shopW(...DESK_DIYA), x = 0.084 * DESK_S, c = Math.cos(DESK_YAW), s = Math.sin(DESK_YAW);
  return [p[0] + x * c, p[1] + 0.05 * DESK_S, p[2] - x * s];
};
