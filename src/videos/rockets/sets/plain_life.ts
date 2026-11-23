// POLLILUR PLAIN LIFE (owner SETS-PLAIN): set-owned cards that keep the plain alive and make the India read: the
// Mysore army's caparisoned ELEPHANTS (red-and-gold jhool with green panels, a gold howdah under a green canopy, the
// CRIMSON PARASOL; a drum elephant with kettledrums; Pollilur painting pm_01b), KETTLEDRUM CAMELS, white cattle EGRETS
// in the paddy, and the far COLUMNS of soldiers (scarlet rocket men with pennanted staffs, Mysore line infantry, the
// British square's red coats and Madras sepoys), drawn with the cast's own person() so they wear CAST's costumes.
// Background extras only: the hero characters (Hyder, his elephant, the doubters, Baillie) are the scenes' job.
// Card style: flat fills, a broad light-to-shadow gradient, plum ink thicker on the shadow side (toon.ts Pen).
// Every card is a pure function of the frame (quantised keys, cached by the pool).
import * as THREE from "three";
import { INK, GOLD, mul, spline, curve, clamp, thickAngle, DEF_LIGHT } from "../toon";
import type { Pen, P2 } from "../toon";
import type { Stage, CamInfo, Place } from "../cast";
import * as castM from "../cast";
import * as rcastM from "../rcast";
import * as toonM from "../toon";
import type { V3 } from "./types";
import { hash } from "./plain_kit";

const TMP = new THREE.Vector3();
const fract = (x: number) => x - Math.floor(x);
const qn = (x: number, n: number) => Math.round(x * n) / n;
/** card pixel scale for an object `designH` units tall at the anchor p (like villagelife.zebu) */
const cardK = (cam: CamInfo, p: V3, designH: number, s: number, lift: number) => {
  const d = Math.max(0.5, cam.pos.distanceTo(TMP.set(p[0], p[1] + lift, p[2])));
  const px = (designH * castM.SU * s) / (0.73 * d) * 2560;
  return castM.q(Math.min(1.6, Math.max(0.1, (px / designH) * 1.1)), 40);
};

// =====================================================================================================================
// ELEPHANT (side view facing screen right; design units, ground at y = G)
// =====================================================================================================================
export type EleKind = "parasol" | "drum" | "standard";
export const ELE_CARD: [number, number, number, number] = [2500, 2860, 1250, 2820];
const EG = 2820;
const ELE = { skin: "#6a6466", skinSh: "#45404a", cloth: "#b8322b", clothSh: "#7e1f22", gold: "#e3b03a", goldSh: "#a87a24", green: "#2e7d5b", greenSh: "#1c5a40",
  cream: "#f3ead6", turbanG: "#2f7d52", jacket: "#b83a2e", skinH: "#f2c9a2" };
type EleOpts = { kind: EleKind; trunk: number; ear: number; tail: number; blink: number; walk: number; light: number; rider: boolean };
/** a small seated rider (mahout / attendant / drummer): bean head, turban, jacket */
const rider = (p: Pen, x: number, y: number, s: number, turban: string, jacket: string, light: number, th: number, arm: "ankus" | "pole" | "sticks" | "rest", k = 0) => {
  const hw = 62 * s;
  const torso = spline([[x - 52 * s, y], [x - 46 * s, y - 120 * s], [x, y - 150 * s], [x + 46 * s, y - 120 * s], [x + 52 * s, y]], 5, true);
  p.gradFill(torso, jacket, mul(jacket, [0.7, 0.66, 0.72]), light, 0.3); p.inkRing(torso, 9 * s, th, 0.4);
  const hy = y - 150 * s - hw * 0.8;
  const head = spline([[x - hw * 0.5, hy], [x - hw * 0.46, hy - hw * 0.55], [x, hy - hw * 0.72], [x + hw * 0.46, hy - hw * 0.55], [x + hw * 0.5, hy], [x + hw * 0.3, hy + hw * 0.55], [x, hy + hw * 0.62], [x - hw * 0.3, hy + hw * 0.55]], 5, true);
  p.gradFill(head, ELE.skinH, mul(ELE.skinH, [0.84, 0.76, 0.78]), light, 0.35); p.inkRing(head, 8 * s, th, 0.4);
  p.dot(x + hw * 0.14, hy + hw * 0.02, 5 * s); p.dot(x + hw * 0.36, hy + hw * 0.0, 5 * s);
  p.stroke([[x + hw * 0.12, hy + hw * 0.3], [x + hw * 0.4, hy + hw * 0.28]], 5 * s);
  const tb = spline([[x - hw * 0.56, hy - hw * 0.1], [x - hw * 0.5, hy - hw * 0.62], [x, hy - hw * 0.92], [x + hw * 0.5, hy - hw * 0.62], [x + hw * 0.56, hy - hw * 0.1], [x, hy - hw * 0.3]], 5, true);
  p.gradFill(tb, turban, mul(turban, [0.7, 0.7, 0.74]), light, 0.3); p.inkRing(tb, 8 * s, th, 0.4);
  const sh: P2 = [x + 30 * s, y - 120 * s];
  if (arm === "ankus") { p.line([sh, [x + 120 * s, y - 70 * s]], jacket, 22 * s); p.stroke([[x + 120 * s, y - 70 * s], [x + 210 * s, y - 150 * s]], 8 * s, "#5a3a26"); }
  else if (arm === "pole") { p.line([sh, [x + 70 * s, y - 200 * s]], jacket, 22 * s); }
  else if (arm === "sticks") { const a = -0.6 - 0.9 * k; p.line([sh, [x + 90 * s, y - 100 * s]], jacket, 22 * s); p.stroke([[x + 90 * s, y - 100 * s], [x + 90 * s + Math.cos(a) * 120 * s, y - 100 * s + Math.sin(a) * 120 * s]], 9 * s, "#6a4a30"); }
  else p.line([sh, [x + 80 * s, y - 50 * s]], jacket, 22 * s);
};
export const drawElephant = (p: Pen, o: EleOpts) => {
  const light = o.light, th = thickAngle(light), ow = 16;
  const sk = ELE.skin, sks = ELE.skinSh;
  const legSwing = (i: number) => (o.walk >= 0 ? Math.sin((o.walk + i * 0.25) * Math.PI * 2) : 0);
  const leg = (x: number, near: boolean, i: number) => {
    const sw = legSwing(i) * 60, lift = Math.max(0, legSwing(i + 0.25)) * 40, col = near ? sk : mul(sk, [0.84, 0.82, 0.88]);
    const pts = spline([[x - 92, 1960], [x + 92, 1960], [x + 96 + sw * 0.5, EG - 90 - lift], [x + 100 + sw, EG - lift], [x - 100 + sw, EG - lift], [x - 96 + sw * 0.5, EG - 90 - lift]], 4, true);
    p.gradFill(pts, col, sks, light, 0.3); p.inkRing(pts, ow, th, 0.45);
    for (let k = 0; k < 3; k++) p.arc(x - 55 + k * 55 + sw, EG - 10 - lift, 20, 14, 180, 360, 6, "#e9e2d6");
    p.band([[x - 98 + sw * 0.55, EG - 150 - lift], [x + 98 + sw * 0.55, EG - 150 - lift]], ELE.gold, 22, 4);
  };
  // far legs, tail
  leg(860, false, 2); leg(1540, false, 0);
  const ta = -0.1 + 0.4 * o.tail, tx = 640 + Math.sin(ta) * 520, ty = 1640 + Math.cos(ta) * 520;
  p.stroke(curve([668, 1640], [610, 1900], [tx, ty], 10), 20, INK); p.stroke(curve([668, 1640], [610, 1900], [tx, ty], 10), 11, sk);
  p.poly([[tx - 18, ty - 10], [tx + 18, ty - 10], [tx + 10, ty + 60], [tx - 10, ty + 60]], "#2a2426", 6);
  // body
  const body = spline([[640, 1720], [700, 1500], [920, 1380], [1200, 1340], [1480, 1400], [1640, 1560], [1660, 1860], [1520, 2080], [1060, 2110], [760, 2060], [650, 1900]], 6, true);
  p.gradFill(body, sk, sks, light, 0.28); p.inkRing(body, ow, th, 0.45);
  // the jhool (caparison): red cloth with a broad gold border, green panels with gold roundels, tassels
  const cap = spline([[780, 1450], [1100, 1370], [1440, 1420], [1560, 1520], [1540, 2080], [1300, 2150], [940, 2140], [760, 2080], [740, 1700]], 5, true);
  p.gradFill(cap, ELE.cloth, ELE.clothSh, light, 0.3);
  p.clip(cap, () => {
    p.stroke(spline([[760, 2080], [940, 2140], [1300, 2150], [1540, 2080]], 6), 90, ELE.gold);
    p.stroke([[1548, 1520], [1540, 2080]], 70, ELE.gold); p.stroke([[740, 1700], [760, 2080]], 70, ELE.gold);
    const panel = spline([[900, 1560], [1380, 1540], [1400, 1960], [920, 1980]], 3, true);
    p.poly(panel, ELE.green, 6);
    for (let i = 0; i < 4; i++) for (let j = 0; j < 2; j++) { p.dot(990 + i * 120, 1660 + j * 190, 26, ELE.gold); p.dot(990 + i * 120, 1660 + j * 190, 12, ELE.cloth); }
  });
  p.inkRing(cap, ow * 0.8, th, 0.4);
  for (let i = 0; i < 9; i++) { const x = 800 + i * 88, y = 2120 + 22 * Math.sin(i * 0.9); p.stroke([[x, y], [x, y + 46]], 6, ELE.goldSh); p.ell(x, y + 60, 13, 20, ELE.gold, 4); }
  // near legs
  leg(800, true, 0); leg(1480, true, 2);
  // head: a domed forehead running down into the trunk, the red head cloth with a gold border
  const head = spline([[1580, 1480], [1660, 1340], [1800, 1300], [1920, 1360], [1960, 1500], [1950, 1700], [1880, 1880], [1760, 1930], [1640, 1880], [1600, 1700]], 6, true);
  p.gradFill(head, sk, sks, light, 0.3); p.inkRing(head, ow, th, 0.45);
  const hood = spline([[1690, 1350], [1810, 1318], [1910, 1380], [1940, 1520], [1900, 1640], [1820, 1600], [1740, 1480]], 5, true);
  p.gradFill(hood, ELE.cloth, ELE.clothSh, light, 0.3);
  p.clip(hood, () => { p.stroke(spline([[1690, 1350], [1810, 1318], [1910, 1380], [1940, 1520], [1900, 1640]], 6), 40, ELE.gold); p.dot(1850, 1470, 24, ELE.gold); p.dot(1850, 1470, 11, ELE.green); });
  p.inkRing(hood, 10, th, 0.4);
  // trunk: from the face down, swaying (o.trunk 0..1)
  const tsw = (o.trunk - 0.5) * 2;
  const tpath = spline([[1900, 1800], [1975 + tsw * 20, 2050], [1990 + tsw * 50, 2330], [1960 + tsw * 80, 2560], [2010 + tsw * 90, 2640]], 8);
  const tw = tpath.map((_, i, a) => 150 - 82 * (i / (a.length - 1)));
  const L: P2[] = [], R: P2[] = [];
  tpath.forEach((qq, i) => {
    const a = tpath[Math.max(0, i - 1)], b = tpath[Math.min(tpath.length - 1, i + 1)], dx = b[0] - a[0], dy = b[1] - a[1], l = Math.hypot(dx, dy) || 1;
    L.push([qq[0] - (dy / l) * tw[i] / 2, qq[1] + (dx / l) * tw[i] / 2]); R.push([qq[0] + (dy / l) * tw[i] / 2, qq[1] - (dx / l) * tw[i] / 2]);
  });
  const trunk = [...L, ...R.reverse()];
  p.gradFill(trunk, sk, sks, light, 0.3); p.inkRing(trunk, 13, th, 0.4);
  for (let i = 4; i < tpath.length - 3; i += 3) { const qq = tpath[i]; p.stroke([[qq[0] - tw[i] * 0.35, qq[1]], [qq[0] + tw[i] * 0.2, qq[1] + 6]], 4, mul(sk, [0.78, 0.76, 0.84])); }
  // tusk and mouth
  p.poly(spline([[1880, 1860], [1950, 1940], [2030, 1960], [2070, 1930], [2060, 1985], [1990, 2010], [1900, 1950]], 4, true), ELE.cream, 8);
  // ear: a flap behind the eye (o.ear flaps it out)
  const ex = -40 * o.ear;
  const ear = spline([[1640, 1450], [1720, 1420 + ex * 0.3], [1760 + ex, 1530], [1760 + ex, 1720], [1710 + ex, 1860], [1630, 1880], [1590, 1720], [1600, 1560]], 6, true);
  p.gradFill(ear, mul(sk, [0.95, 0.93, 0.97]), sks, light, 0.3); p.inkRing(ear, ow * 0.9, th, 0.45);
  // eye
  if (o.blink > 0.5) p.stroke([[1835, 1580], [1880, 1584]], 8);
  else { p.ell(1858, 1580, 16, 13, INK, 0); p.stroke([[1830, 1550], [1885, 1543]], 7); }
  // the mahout on the neck
  rider(p, 1690, 1390, 1.15, ELE.turbanG, ELE.jacket, light, th, "ankus");
  // the howdah: a gold box with red panels, a railing, a green domed canopy on four gold pillars
  const hx0 = 940, hx1 = 1400, hy1 = 1400, hy0 = 1130;
  if (o.kind !== "drum") {
    const box = spline([[hx0, hy1], [hx0 - 20, hy0], [hx1 + 20, hy0], [hx1, hy1]], 2, true);
    p.gradFill(box, ELE.gold, ELE.goldSh, light, 0.3);
    p.clip(box, () => { for (let i = 0; i < 4; i++) p.poly([[hx0 + 20 + i * 112, hy0 + 40], [hx0 + 112 + i * 112, hy0 + 40], [hx0 + 112 + i * 112, hy1 - 30], [hx0 + 20 + i * 112, hy1 - 30]], ELE.cloth, 5); });
    p.inkRing(box, 12, th, 0.4);
    p.band([[hx0 - 30, hy0], [hx1 + 30, hy0]], ELE.gold, 26, 5);
    if (o.kind === "parasol") {
      // a seated sardar in the howdah (background elephants only; Hyder's own elephant leaves the seat to his card),
      // the attendant behind him holding the CRIMSON PARASOL over the seat: its rim clears a seated head (seat 3.1 m)
      if (o.rider) rider(p, (hx0 + hx1) / 2 + 30, hy0 + 20, 1.25, "#f1ede4", "#2e7d5b", light, th, "rest");
      rider(p, hx0 + 40, hy0 - 10, 1.0, ELE.turbanG, ELE.jacket, light, th, "pole");
      const px = (hx0 + hx1) / 2 - 20, ptop = hy0 - 720;
      p.band([[hx0 + 110, hy0 - 200], [px, ptop + 60]], "#7a5636", 16, 4);
      const para = spline([[px - 360, ptop + 130], [px - 250, ptop + 10], [px, ptop - 46], [px + 250, ptop + 10], [px + 360, ptop + 130], [px, ptop + 88]], 6, true);
      p.gradFill(para, "#c42a2e", "#7e1a22", light, 0.3);
      p.clip(para, () => { for (let k = -3; k <= 3; k++) p.stroke([[px, ptop - 30], [px + k * 105, ptop + 115]], 6, "rgba(90,10,20,0.45)"); });
      p.inkRing(para, 12, th, 0.4);
      for (let k = 0; k <= 12; k++) { const x = px - 350 + k * 58, y = ptop + 128 - Math.abs(k - 6) * 6; p.ell(x, y + 18, 9, 16, ELE.gold, 4); }
      p.ell(px, ptop - 60, 22, 30, ELE.gold, 6);
    } else {
      // a round disc standard rising from the howdah (concentric rings: no script, no emblem)
      p.band([[hx1 - 60, hy0], [hx1 - 60, hy0 - 760]], "#c9a86a", 16, 4);
      for (let i = 0; i < 6; i++) p.ell(hx1 - 60, hy0 - 860, 160 - i * 26, 160 - i * 26, [ELE.gold, ELE.cloth, ELE.green, ELE.cream, ELE.gold, ELE.cloth][i], i ? 0 : 10);
      p.ell(hx1 - 60, hy0 - 1050, 16, 30, ELE.gold, 5);
      rider(p, (hx0 + hx1) / 2 - 40, hy0 - 10, 1.0, "#f1ede4", "#3b6fa8", light, th, "rest");
    }
  } else {
    // a pair of big kettledrums (naqqara) on a saddle cloth, the drummer behind them
    const pad = spline([[hx0 - 30, hy1], [hx0, hy0 + 110], [hx1, hy0 + 110], [hx1 + 30, hy1]], 3, true);
    p.gradFill(pad, ELE.green, ELE.greenSh, light, 0.3); p.inkRing(pad, 10, th, 0.4);
    rider(p, hx0 + 130, hy0 + 110, 1.1, "#b83a2e", "#e3b03a", light, th, "sticks", o.trunk);
    for (const [cx, rr] of [[hx1 - 160, 150], [hx1 + 40, 120]] as [number, number][]) {
      const kd = spline([[cx - rr, hy0 + 40], [cx + rr, hy0 + 40], [cx + rr * 0.7, hy0 + 40 + rr * 1.1], [cx, hy0 + 40 + rr * 1.35], [cx - rr * 0.7, hy0 + 40 + rr * 1.1]], 6, true);
      p.gradFill(kd, "#b06a3a", "#6e3c20", light, 0.3); p.inkRing(kd, 10, th, 0.4);
      p.ell(cx, hy0 + 40, rr, rr * 0.22, "#efe2c4", 8);
      p.stroke([[cx - rr * 0.8, hy0 + 90], [cx + rr * 0.8, hy0 + 90]], 10, ELE.cloth);
    }
  }
};
/** an elephant card on the ground at p, facing screen right unless mirrored; walk = -1 standing, else the stride phase */
export const elephant = (out: Stage, cam: CamInfo, p: V3, t: number, i: number, kind: EleKind, o: { mirror?: boolean; s?: number; walk?: number; rider?: boolean; back?: number } = {}) => {
  const trunk = qn(0.5 + 0.5 * Math.sin(t * 0.9 + i * 1.3), 5), ear = qn(Math.max(0, Math.sin(t * 2.4 + i * 2.1)), 2);
  const tail = qn(0.5 + 0.5 * Math.sin(t * 1.7 + i), 4), blink = fract(t * 0.23 + hash(i, 5)) < 0.04 ? 1 : 0;
  const walk = o.walk === undefined ? -1 : qn(fract(o.walk), 8);
  const rider = o.rider ?? true, eo: EleOpts = { kind, trunk, ear, tail, blink, walk, light: DEF_LIGHT, rider };
  const s = o.s ?? 1, k = cardK(cam, p, ELE_CARD[1], s, 2.8);
  // `back` pushes the card away from the lens (m) so riders' cards at the same spot draw in front of it
  const bk = o.back ?? 0, dx = p[0] - cam.pos.x, dz = p[2] - cam.pos.z, dl = Math.hypot(dx, dz) || 1;
  const pl: Place = { key: `plEle|${kind}|${trunk}|${ear}|${tail}|${blink}|${walk}|${rider ? 1 : 0}`, draw: (pen) => drawElephant(pen, eo), x: p[0] + (dx / dl) * bk, y: p[1], z: p[2] + (dz / dl) * bk, scale: s, mirror: !!o.mirror,
    card: ELE_CARD, size: [Math.ceil(ELE_CARD[0] * k), Math.ceil(ELE_CARD[1] * k), k], headV: 2, shadow: true };
  out.places.push(pl);
};

// =====================================================================================================================
// KETTLEDRUM CAMEL (side view facing right)
// =====================================================================================================================
export const CAMEL_CARD: [number, number, number, number] = [1700, 1900, 820, 1880];
const CG = 1880;
const drawCamel = (p: Pen, o: { walk: number; head: number; k: number; light: number }) => {
  const light = o.light, th = thickAngle(light), ow = 13, coat = "#c79a62", coatSh = "#8a6440";
  const leg = (x: number, near: boolean, ph: number) => {
    const sw = o.walk >= 0 ? Math.sin((o.walk + ph) * Math.PI * 2) * 50 : 0, col = near ? coat : mul(coat, [0.84, 0.82, 0.86]);
    p.line([[x, 1180], [x + sw * 0.4, 1520], [x + sw, CG - 30]], col, 46);
    p.ell(x + sw * 0.4, 1520, 26, 26, col, 8);
    p.ell(x + sw + 10, CG - 16, 40, 20, mul(coat, [0.6, 0.55, 0.55]), 8);
  };
  leg(640, false, 0.5); leg(1110, false, 0);
  const body = spline([[520, 1080], [600, 900], [760, 700], [900, 660], [1040, 760], [1180, 900], [1240, 1080], [1150, 1240], [640, 1250]], 6, true);
  p.gradFill(body, coat, coatSh, light, 0.3); p.inkRing(body, ow, th, 0.45);
  p.stroke(curve([530, 1090], [470, 1200], [480, 1330], 8), 12, INK);
  // neck and head
  const hy = o.head * 20;
  const neck = spline([[1150, 960], [1260, 760], [1360, 560 + hy], [1440, 470 + hy], [1520, 470 + hy], [1550, 540 + hy], [1440, 620 + hy], [1340, 820], [1250, 1080]], 6, true);
  p.gradFill(neck, coat, coatSh, light, 0.3); p.inkRing(neck, ow, th, 0.45);
  p.poly(spline([[1520, 480 + hy], [1610, 500 + hy], [1620, 560 + hy], [1560, 590 + hy], [1500, 560 + hy]], 4, true), mul(coat, [0.92, 0.88, 0.86]), 10);
  p.ell(1490, 500 + hy, 10, 9, INK, 0); p.stroke([[1470, 486 + hy], [1505, 482 + hy]], 6);
  p.stroke([[1430, 470 + hy], [1410, 430 + hy]], 10, INK);
  // saddle cloth, the drums, the drummer
  const sc = spline([[680, 760], [1100, 760], [1150, 1100], [700, 1110]], 3, true);
  p.gradFill(sc, "#2e7d5b", "#1c5a40", light, 0.3);
  p.clip(sc, () => { p.stroke([[700, 1100], [1150, 1090]], 50, "#e3b03a"); });
  p.inkRing(sc, 10, th, 0.4);
  for (const [cx, rr] of [[760, 130], [1090, 115]] as [number, number][]) {
    const kd = spline([[cx - rr, 760], [cx + rr, 760], [cx + rr * 0.72, 760 + rr * 1.05], [cx, 760 + rr * 1.3], [cx - rr * 0.72, 760 + rr * 1.05]], 6, true);
    p.gradFill(kd, "#b06a3a", "#6e3c20", light, 0.3); p.inkRing(kd, 9, th, 0.4);
    p.ell(cx, 760, rr, rr * 0.22, "#efe2c4", 7);
  }
  rider(p, 920, 760, 1.0, "#b83a2e", "#e3b03a", light, th, "sticks", o.k);
  leg(600, true, 0); leg(1070, true, 0.5);
};
export const camel = (out: Stage, cam: CamInfo, p: V3, t: number, i: number, o: { mirror?: boolean; s?: number; walk?: number; drum?: boolean } = {}) => {
  const walk = o.walk === undefined ? -1 : qn(fract(o.walk), 8), head = qn(Math.sin(t * 0.7 + i), 3), k = o.drum ? qn(fract(t * 2.2 + hash(i, 2)) < 0.5 ? 0 : 1, 1) : 0;
  const s = o.s ?? 1, kk = cardK(cam, p, CAMEL_CARD[1], s, 2.2);
  out.places.push({ key: `plCamel|${walk}|${head}|${k}`, draw: (pen) => drawCamel(pen, { walk, head, k, light: DEF_LIGHT }), x: p[0], y: p[1], z: p[2], scale: s, mirror: !!o.mirror,
    card: CAMEL_CARD, size: [Math.ceil(CAMEL_CARD[0] * kk), Math.ceil(CAMEL_CARD[1] * kk), kk], headV: 2, shadow: true });
};

// =====================================================================================================================
// CATTLE EGRETS in the paddy (white, standing / stalking / a peck)
// =====================================================================================================================
const drawEgret = (p: Pen, pose: number) => {
  const th = thickAngle(DEF_LIGHT), w = "#fbf9f4", sh = "#cfd2e0", y = pose === 2 ? 60 : 0;
  p.line([[140, 200], [138, 290]], "#3a3436", 5, false); p.line([[160, 200], [168, 290]], "#3a3436", 5, false);
  const body = spline([[90, 170], [120, 130], [190, 130], [225, 160], [200, 200], [120, 205]], 5, true);
  p.gradFill(body, w, sh, DEF_LIGHT, 0.4); p.inkRing(body, 6, th, 0.4);
  const nx = pose === 1 ? 20 : 0;
  p.line(curve([200, 145], [215 + nx, 110 + y * 0.6], [205 + nx, 70 + y]), w, 14);
  p.ell(208 + nx, 66 + y, 16, 13, w, 5);
  p.poly([[220 + nx, 64 + y], [262 + nx, 72 + y], [222 + nx, 76 + y]], "#e3b03a", 3);
  p.dot(212 + nx, 62 + y, 3);
};
export const egret = (out: Stage, p: V3, t: number, i: number) => {
  const ph = fract(t * 0.18 + hash(i, 1)), pose = ph < 0.15 ? 2 : ph < 0.55 ? 1 : 0;
  out.fx.push({ key: `plEgret|${pose}`, cw: 300, ch: 300, draw: (pen) => drawEgret(pen as unknown as Pen, pose), x: p[0], y: p[1] + 0.32, z: p[2], w: 0.65, h: 0.65, mode: "cut", yawOnly: true });
};

// =====================================================================================================================
// FAR SOLDIERS: the cast's own drawing (rcast.crowd + cast.person), defensive (CAST may rename while we work)
// =====================================================================================================================
type PersonFn = (cam: CamInfo, who: { i: number; o: unknown; okey: string }, x: number, y: number, z: number, view: { side: boolean; mirror: boolean },
  fo: Record<string, unknown>, so: Record<string, unknown>, scale: number) => Place;
const C = castM as unknown as { person?: PersonFn; viewOf?: (cam: CamInfo, x: number, z: number, dx: number, dz: number) => { side: boolean; mirror: boolean }; blob?: (out: Stage, x: number, y: number, z: number, sc?: number, k?: number) => void };
const RC = rcastM as unknown as { crowd?: (i: number, kind: string) => { i: number; o: unknown; okey: string } };
const PR = toonM as unknown as { heldNames?: () => string[] };
let heldCache: Record<string, string> | null = null;
/** the best registered hand prop for a soldier kind (CAST's rocket staff / musket when they exist, else "stick") */
const heldFor = (kind: string) => {
  if (!heldCache) {
    const names = (() => { try { return PR.heldNames ? PR.heldNames() : []; } catch { return []; } })();
    const find = (re: RegExp) => names.find((n) => re.test(n));
    heldCache = { rocket: find(/rocket.*staff|staff.*rocket|rocketstaff|pennant/i) ?? find(/staff/i) ?? "stick", musket: find(/musket|firelock|brown.?bess/i) ?? "stick" };
  }
  return kind === "rocket" ? heldCache.rocket : kind === "mysore" ? heldCache.musket : kind === "sepoy" || kind === "redcoat" ? heldCache.musket : "stick";
};
export type Soldier = { kind: "rocket" | "mysore" | "sepoy" | "redcoat" | "bearer"; i: number; p: V3; dir: [number, number]; march: boolean; phase: number; s?: number; sit?: boolean };
/** draw one far soldier (marching or standing at ease) */
export const soldier = (out: Stage, cam: CamInfo, sd: Soldier) => {
  if (!C.person || !RC.crowd) return;
  try {
    const who = RC.crowd(sd.i, sd.kind);
    const v = sd.sit ? { side: false, mirror: false } : C.viewOf ? C.viewOf(cam, sd.p[0], sd.p[2], sd.dir[0], sd.dir[1]) : { side: false, mirror: false };
    const hold = heldFor(sd.kind), ph = qn(fract(sd.phase), 6);
    const fo: Record<string, unknown> = sd.sit ? { mode: "sit", pose: "sit", expr: "neutral", blink: 0, look: qn(Math.sin(sd.phase * 6.28), 2) * 0.5 }
      : sd.march ? { mode: "march", phase: ph, pose: "hold", hold, expr: "neutral", blink: 0 } : { mode: "stand", pose: "hold", hold, expr: "neutral", blink: 0 };
    const so: Record<string, unknown> = sd.march ? { mode: "march", phase: ph, hold, expr: "neutral", blink: 0 } : { mode: "stand", hold, expr: "neutral", blink: 0 };
    out.places.push(C.person(cam, who, sd.p[0], sd.p[1], sd.p[2], v, fo, so, sd.s ?? 1));
    if (C.blob && cam.pos.distanceTo(TMP.set(sd.p[0], sd.p[1], sd.p[2])) < 60) C.blob(out, sd.p[0], sd.p[1], sd.p[2], sd.s ?? 1, 0.8);
  } catch { /* a far extra is never worth a crash */ }
};
void clamp; void GOLD;
