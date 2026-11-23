// SCENE-C kit (owner SCENE-C): helpers shared by scenes/voyage.ts (14a, 14b, 15) and scenes/anthem.ts (16, 17a, 17b).
// Everything is a pure function of story time t (and the camera of the frame being drawn); no state between frames.
// (Key's sloop: WORLD's pure sloopPose / sloopDeck / keyAt in sets/mchenry.ts.)
//   boatSeat(name, t)             a masula-boat seat (sets/sea.ts MARKS boat1-4 / boatSteer) riding the boat THIS frame
//   erebusPort(n)                 n muzzles along Erebus's PORT (fort-side) scuttle row, and the scuttles' outward normal
//   beatK(t, hits, lead)          a cycle phase that lands an integer on every hit time (hammer blows on stressed words)
//   between(t, a, b)              0..1 smoothstep between two story times
//   drawStencilCrate / CRATE_CARD the CONGREVE ROCKETS crate (a toon prop card: pine boards, the broad arrow, the stencil
//                                 letters painted on one by one, k = 0..1)
//   drawCongreveRocket / CONGREVE_CARD  a big Congreve war rocket standing on its long stick (iron case, conical head;
//                                 Congreve's own design: the cone and the side stick are his, the Mysore rocket has none)
import * as THREE from "three";
import type { V3 } from "../sets/types";
import type { Pen } from "../toon";
import { masulaPoseAt } from "../sets/sea";
import { M, PT } from "./kit";
import { clamp01, smooth } from "../timing";

// ---------------- small math ----------------
export const between = (t: number, a: number, b: number) => smooth((t - a) / Math.max(1e-3, b - a));
export const lerp3 = (a: V3, b: V3, k: number): V3 => [a[0] + (b[0] - a[0]) * k, a[1] + (b[1] - a[1]) * k, a[2] + (b[2] - a[2]) * k];
export const add3 = (a: V3, b: V3): V3 => [a[0] + b[0], a[1] + b[1], a[2] + b[2]];
/** a cycle phase that is exactly the integer i at hits[i] (story s), linear in between; `pre` s of wind-up before the
 *  first hit (k runs from -1), and it keeps cycling at the last interval after the final hit until `stop` */
export const beatK = (t: number, hits: readonly number[], pre = 0.35, stop = Infinity) => {
  if (!hits.length) return 0;
  if (t <= hits[0]) return clamp01(1 - (hits[0] - t) / pre) - 1;
  for (let i = 1; i < hits.length; i++) if (t <= hits[i]) return i - 1 + (t - hits[i - 1]) / (hits[i] - hits[i - 1]);
  const n = hits.length - 1, last = n > 0 ? hits[n] - hits[n - 1] : 0.4;
  return Math.min(t, stop) - hits[n] < last * 0.9 ? n + (Math.min(t, stop) - hits[n]) / last : n + 0.9;
};

// ---------------- the masula boat (sets/sea.ts) ----------------
/** the seats in the boat's frame (+z bow, +x port; feet on the floor): the same table as sets/sea.ts BOAT_SEATS, whose
 *  MARKS boat1-4 / boatSteer are these seats at the set's tRef (the boat moves, so scenes pose them every frame) */
const BOAT_SEATS: Record<string, V3> = { boat1: [-0.55, -0.48, 2.9], boat2: [0.55, -0.48, 1.4], boat3: [-0.55, -0.48, -1.4], boat4: [0.55, -0.48, -2.9], boatSteer: [0.1, -0.2, -4.2] };
const BM = new THREE.Matrix4(), BQ = new THREE.Quaternion(), BE = new THREE.Euler(), BS = new THREE.Vector3(1, 1, 1), TV = new THREE.Vector3();
/** a masula-boat point (boat frame) at story time t, riding the boat THIS frame (masulaPoseAt reads the sea the set
 *  just drew: call it from stage()) */
export const boatPoint = (t: number, local: V3): V3 => {
  const P = masulaPoseAt(t);
  BM.compose(P.p, BQ.setFromEuler(BE.set(P.pitch, P.yaw, P.roll, "YXZ")), BS);
  const v = TV.set(...local).applyMatrix4(BM);
  return [v.x, v.y, v.z];
};
/** a masula-boat seat (boat1-4, boatSteer) at story time t; dx / dz shift it in the boat frame */
export const boatSeat = (name: string, t: number, dx = 0, dz = 0): V3 => {
  const s = BOAT_SEATS[name] ?? (M("sea", name) as V3);
  return boatPoint(t, [s[0] + dx, s[1], s[2] + dz]);
};

// ---------------- Erebus's port scuttles (sets/mchenry.ts: heading 90, PORT = -z faces the fort) ----------------
/** n muzzles spread along the port scuttle row (ship.ts EREBUS scuttles: 11 between 4 and 26 m of the side, 0.3 m
 *  outside the hull at the row's height) and their outward normal */
export const erebusPort = (n = 6): { from: V3[]; dir: V3 } => {
  const c = PT("mchenry", "ship", [-14, 0, -300]);
  const from: V3[] = [];
  for (let i = 0; i < n; i++) { const a = -11.2 + (21.6 * (i + 0.5)) / n; from.push([c[0] + a, 3.15, c[2] - 4.95]); }
  return { from, dir: [0, 0, -1] };
};

// ---------------- prop cards (toon style: gradient fills, plum ink) ----------------
const INK = "#241726";
/** a card's design size and anchor for kit.special(): [w, h, ax, ay] (the anchor sits on the floor) */
export const CRATE_CARD: [number, number, number, number] = [600, 740, 280, 730];
const STENCIL = ["CONGREVE", "ROCKETS"];
/** the crate face (design units) and the letter pitch */
const CF = { x0: 40, x1: 470, y0: 140, y1: 400 }, PITCH = 50;
/** the CONGREVE ROCKETS crate on a trestle, three-quarter view: pine boards with seams, corner battens, nail heads, the
 *  Board of Ordnance broad arrow (top left of the face) and the stencil letters painted on one by one (k 0..1; a
 *  letter fades in as the brush passes, wet black paint); the brush point for k is crateBrush(k) */
export const drawStencilCrate = (p: Pen, k: number) => {
  const g = p.g;
  // the trestle under it: two splayed legs each end and a cross bar (oak), drawn first
  g.lineCap = "round";
  for (const [x, s] of [[CF.x0 + 60, -1], [CF.x1 - 30, 1], [CF.x0 + 150, 1], [CF.x1 + 40, -1]] as [number, number][]) {
    g.strokeStyle = INK; g.lineWidth = 22; g.beginPath(); g.moveTo(x, CF.y1 - 6); g.lineTo(x + s * 34, 726); g.stroke();
    g.strokeStyle = "#8a6440"; g.lineWidth = 13; g.beginPath(); g.moveTo(x, CF.y1 - 6); g.lineTo(x + s * 34, 722); g.stroke();
  }
  g.strokeStyle = INK; g.lineWidth = 16; g.beginPath(); g.moveTo(CF.x0 + 46, 560); g.lineTo(CF.x1 + 14, 560); g.stroke();
  g.strokeStyle = "#7a5636"; g.lineWidth = 8; g.beginPath(); g.moveTo(CF.x0 + 46, 560); g.lineTo(CF.x1 + 14, 560); g.stroke();
  // geometry (design units): front face, top, right side in a 3/4 view
  const F = CF, dx = 90, dy = -70;
  const poly = (pts: [number, number][], fill: string) => { g.beginPath(); pts.forEach(([x, y], i) => (i ? g.lineTo(x, y) : g.moveTo(x, y))); g.closePath(); g.fillStyle = fill; g.fill(); };
  // top (lighter, lit), side (darker), front
  poly([[F.x0, F.y0], [F.x1, F.y0], [F.x1 + dx, F.y0 + dy], [F.x0 + dx, F.y0 + dy]], "#e2c38c");
  poly([[F.x1, F.y0], [F.x1 + dx, F.y0 + dy], [F.x1 + dx, F.y1 + dy], [F.x1, F.y1]], "#a9804e");
  const front = g.createLinearGradient(0, F.y0, 0, F.y1); front.addColorStop(0, "#d6b07a"); front.addColorStop(1, "#c29a62");
  g.fillStyle = front; g.fillRect(F.x0, F.y0, F.x1 - F.x0, F.y1 - F.y0);
  // boards: seams and grain on the front, the side and the top
  g.strokeStyle = "rgba(96,62,28,0.85)"; g.lineWidth = 4;
  for (let i = 1; i < 4; i++) { const y = F.y0 + ((F.y1 - F.y0) * i) / 4; g.beginPath(); g.moveTo(F.x0, y); g.lineTo(F.x1, y); g.stroke(); g.beginPath(); g.moveTo(F.x1, y); g.lineTo(F.x1 + dx, y + dy); g.stroke(); }
  for (let i = 1; i < 3; i++) { const u = i / 3; g.beginPath(); g.moveTo(F.x0 + dx * u, F.y0 + dy * u); g.lineTo(F.x1 + dx * u, F.y0 + dy * u); g.stroke(); }
  g.strokeStyle = "rgba(120,80,40,0.22)"; g.lineWidth = 2;
  for (let i = 0; i < 18; i++) { const y = F.y0 + 10 + ((F.y1 - F.y0 - 20) * ((i * 37) % 100)) / 100; g.beginPath(); g.moveTo(F.x0 + 20, y); g.bezierCurveTo(F.x0 + 140, y + 4, F.x0 + 260, y - 4, F.x1 - 20, y + 2); g.stroke(); }
  // corner battens (front) and nail heads
  g.fillStyle = "#b48a54"; g.fillRect(F.x0, F.y0, 34, F.y1 - F.y0); g.fillRect(F.x1 - 34, F.y0, 34, F.y1 - F.y0);
  g.fillStyle = "#3a2a1c"; for (const x of [F.x0 + 17, F.x1 - 17]) for (let y = F.y0 + 24; y < F.y1; y += 64) { g.beginPath(); g.arc(x, y, 5, 0, Math.PI * 2); g.fill(); }
  // the broad arrow, small, top left of the face (government stores; no lettering)
  const ax = F.x0 + 78, ay = F.y0 + 58;
  g.strokeStyle = "rgba(24,18,16,0.88)"; g.lineWidth = 9; g.lineCap = "butt";
  g.beginPath(); g.moveTo(ax, ay + 36); g.lineTo(ax, ay - 24); g.moveTo(ax - 20, ay - 2); g.lineTo(ax, ay - 26); g.lineTo(ax + 20, ay - 2); g.stroke();
  // the stencil letters: two lines, painted left to right, line by line (stencil bridges: small gaps in the strokes)
  const total = STENCIL.join("").length, shown = clamp01(k) * total;
  g.font = "900 74px 'Courier New', 'Arial Black', monospace"; g.textBaseline = "middle"; g.textAlign = "center";
  let n = 0;
  STENCIL.forEach((word, li) => {
    for (let i = 0; i < word.length; i++, n++) {
      const a = clamp01(shown - n);
      if (a <= 0) continue;
      const [x, y] = letterAt(li, i);
      g.globalAlpha = a; g.fillStyle = "#16120f"; g.fillText(word[i], x, y);
      // stencil bridges: thin pine-coloured cuts across each letter
      g.fillStyle = "#cba571"; g.fillRect(x - 27, y - 4, 54, 4); g.fillRect(x - 2, y - 34, 4, 15);
      g.globalAlpha = 1;
    }
  });
  // ink: the box outline and the inner edges (plum, thicker on the shadow side)
  g.strokeStyle = INK; g.lineJoin = "round"; g.lineWidth = 9;
  g.beginPath(); g.moveTo(F.x0, F.y0); g.lineTo(F.x0 + dx, F.y0 + dy); g.lineTo(F.x1 + dx, F.y0 + dy); g.lineTo(F.x1 + dx, F.y1 + dy); g.lineTo(F.x1, F.y1); g.lineTo(F.x0, F.y1); g.closePath(); g.stroke();
  g.lineWidth = 6; g.beginPath(); g.moveTo(F.x0, F.y0); g.lineTo(F.x1, F.y0); g.lineTo(F.x1, F.y1); g.moveTo(F.x1, F.y0); g.lineTo(F.x1 + dx, F.y0 + dy); g.stroke();
};
/** the centre of letter i of stencil line li (design units on CRATE_CARD) */
const letterAt = (li: number, i: number): [number, number] => {
  const word = STENCIL[li], cx = (CF.x0 + CF.x1) / 2 + 12;
  return [cx - ((word.length - 1) * PITCH) / 2 + i * PITCH, CF.y0 + 118 + li * 92];
};
/** where the brush is at stencil progress k (design units on CRATE_CARD): the letter being painted */
export const crateBrush = (k: number): [number, number] => {
  const total = STENCIL.join("").length, n = Math.min(total - 1, Math.floor(clamp01(k) * total)), li = n < STENCIL[0].length ? 0 : 1;
  return letterAt(li, li ? n - STENCIL[0].length : n);
};
/** a big CONGREVE war rocket stood on its stick (design units; anchor = the stick's foot on the floor): a sheet-iron
 *  case with a conical head and the long wooden guide stick along one side (Congreve 1814, FACTCHECK §12) */
export const CONGREVE_CARD: [number, number, number, number] = [220, 1280, 110, 1270];
export const drawCongreveRocket = (p: Pen) => {
  const g = p.g, cx = 110;
  // the stick (pale ash, a little taper), from the floor up the case's side
  const st = g.createLinearGradient(cx - 14, 0, cx + 14, 0); st.addColorStop(0, "#c9a36a"); st.addColorStop(0.5, "#e1c48c"); st.addColorStop(1, "#a9824e");
  g.fillStyle = st; g.beginPath(); g.moveTo(cx + 2, 1270); g.lineTo(cx + 22, 1270); g.lineTo(cx + 26, 330); g.lineTo(cx + 6, 330); g.closePath(); g.fill();
  g.strokeStyle = INK; g.lineWidth = 6; g.stroke();
  // the case: dull dark iron, riveted bands, the conical head on top
  const top = 70, cone = 150, bot = 560, r = 58;
  const iron = g.createLinearGradient(cx - r, 0, cx + r, 0); iron.addColorStop(0, "#2a2725"); iron.addColorStop(0.35, "#5a5450"); iron.addColorStop(0.6, "#3d3835"); iron.addColorStop(1, "#1e1c1b");
  g.fillStyle = iron; g.fillRect(cx - r, cone, 2 * r, bot - cone);
  g.beginPath(); g.moveTo(cx - r, cone); g.lineTo(cx, top); g.lineTo(cx + r, cone); g.closePath(); g.fill();
  g.strokeStyle = "rgba(140,130,120,0.55)"; g.lineWidth = 3;
  for (const y of [cone + 40, cone + 170, bot - 40]) { g.beginPath(); g.moveTo(cx - r, y); g.lineTo(cx + r, y); g.stroke(); }
  g.fillStyle = "#8a827a"; for (const y of [cone + 40, cone + 170, bot - 40]) for (const x of [cx - r + 14, cx, cx + r - 14]) { g.beginPath(); g.arc(x, y, 4, 0, Math.PI * 2); g.fill(); }
  g.fillStyle = "#14110f"; g.beginPath(); g.ellipse(cx, bot, r, 14, 0, 0, Math.PI * 2); g.fill();
  // the straps that bind the stick to the case
  g.fillStyle = "#2b2b2e"; for (const y of [cone + 90, bot - 90]) g.fillRect(cx + r - 4, y - 7, 34, 14);
  g.strokeStyle = INK; g.lineWidth = 8; g.lineJoin = "round";
  g.beginPath(); g.moveTo(cx - r, bot); g.lineTo(cx - r, cone); g.lineTo(cx, top); g.lineTo(cx + r, cone); g.lineTo(cx + r, bot); g.stroke();
};
