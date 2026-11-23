// THE CHART STAGE (owner SETS-WORLD): shots 11 and 13, "You see, in Europe, rockets were fireworks: paper tubes. And
// paper can only hold so much pressure." / "Mysore's rockets were iron. More pressure, more push, more distance."
// An engraved parchment PLATE (#EFE3C6, ink #3B2A1E; the look of Ruggieri's and Congreve's plates, rh_05 / rh_14) in a
// walnut frame on a dark panelled study wall, with two SPECIMEN MODELS clipped to it in half-section (the front half cut
// away, the section face turned to the lens): left the European paper stick-rocket (rolled pasteboard with its spiral
// wrap, a string-choked neck, a red paper cap, the pine stick tied alongside), right the Mysore iron rocket (thick
// hammered iron, packed powder with its bore, the coir lashing sheath, the bamboo staff). Between them two brass
// pressure gauges (one per rocket); above each rocket its RANGE BAR rises along an engraved yard scale (paper ~600 yd,
// iron ~1,000 yd: Congreve's own numbers). A writing desk below (inkwell, quill, dividers, rolled plates).
// The set animates itself on the words (CHART_CUE, exported so scenes / SOUND can read or move them):
//   line 13 "pressure": the paper tube bulges, its cap pops, the case crumples and the rocket flops on its lower clip
//                       (its gauge flickers in the green, then drops); the scene adds the "pfft" puff (fx2)
//   line 15 "pressure": the iron gauge swings into the red; "push": the paper bar rises to 600; "distance": the iron
//                       rocket launches straight up along its bar, the bar following it to 1,000 and off the chart
// The iron case's round TOP END is the outgoing half of the film's ONE shape match (POINTS.tubeEnd, VIEWS.tube_end: the
// cap seen from 35 deg above, filling the frame width, like the cooker lid in kitchen VIEWS.lid).
import * as THREE from "three";
import { Batch, roundBox, roundCyl, bevelExtrude, roundRectShape } from "../build";
import { ctex, paintSurface } from "../paint";
import { atIn } from "../timing";
import type { SetModule, SetInstance, SetCtx, SetFrame, View, V3 } from "./types";
import { standIns } from "./standins";
import "./world_looks";
import { wm, wmap, addMesh, lathe, rod, tubeThrough, TRS, V, clamp01, sstep, backOut, springIn, TAU, merge, ropeTex, hash, noise1, SURF } from "./world_kit";

// ======================================================================================================
// layout (metres): the plate is the z = 0 plane, x in [-PW/2, PW/2], y in [PY0, PY1]; models stand in front of it
// ======================================================================================================
const PW = 2.1, PY0 = 0.4, PY1 = 3.2;
const PX = -0.38, IX = 0.38, MZ = 0.1;          // rocket axes (paper left, iron right), model axis depth
const CASE0 = 1.56, CASE1 = 1.98;                // case bottom / top
const GX = 0.145, GY = 1.8, GR = 0.1;             // gauges at (+-GX, GY), radius
const BAR0 = 2.08, BAR_YD = 0.00068;              // range bars start above the caps; 1,000 yd = 0.68 m
const PBX = PX + 0.12, IBX = IX - 0.12;          // the bars stand beside their rockets, nearer the yard scale
const DESK_Y = 0.78;

/** word cues (story seconds); scenes may move them before the first frame (deterministic module state) */
export const CHART_CUE = {
  /** the paper tube starts to swell (line 13 "hold") and bursts (line 13 "pressure") */
  swell: atIn(13, "hold"), burst: atIn(13, "pressure") + 0.12,
  /** the iron gauge swings into the red (line 15 "pressure"), the paper bar rises ("push"), the iron rocket launches ("distance") */
  ironPressure: atIn(15, "pressure"), paperBar: atIn(15, "push"), launch: atIn(15, "distance"),
};

// ======================================================================================================
// textures
// ======================================================================================================
const INK = "#3b2a1e";
type G = CanvasRenderingContext2D;
/** the engraved plate (1536 x 2048 over 2.1 x 2.8 m): parchment, plate mark, border, the yard scale, labels, the two
 *  cross-sections, a scale of inches, foxing */
const plateTex = () => ctex("w_chartPlate3", 1536, 2048, (g, r) => {
  const W = 1536, H = 2048;
  const X = (x: number) => ((x + PW / 2) / PW) * W, Y = (y: number) => H - ((y - PY0) / (PY1 - PY0)) * H;
  // parchment: warm base, soft mottling, darker edges
  g.fillStyle = "#ecd9ae"; g.fillRect(0, 0, W, H);
  for (let i = 0; i < 260; i++) {
    const x = r() * W, y = r() * H, rr = 40 + r() * 220, a = 0.025 + r() * 0.05, dark = r() < 0.55;
    const gr = g.createRadialGradient(x, y, 0, x, y, rr);
    gr.addColorStop(0, dark ? `rgba(196,170,120,${a})` : `rgba(255,250,232,${a})`); gr.addColorStop(1, "rgba(0,0,0,0)");
    g.fillStyle = gr; g.fillRect(x - rr, y - rr, rr * 2, rr * 2);
  }
  const vg = g.createRadialGradient(W / 2, H / 2, W * 0.35, W / 2, H / 2, W * 0.95);
  vg.addColorStop(0, "rgba(0,0,0,0)"); vg.addColorStop(1, "rgba(150,112,60,0.32)");
  g.fillStyle = vg; g.fillRect(0, 0, W, H);
  // fibres and foxing
  for (let i = 0; i < 2600; i++) { g.fillStyle = `rgba(140,110,70,${0.04 + r() * 0.06})`; const x = r() * W, y = r() * H; g.fillRect(x, y, 1 + r() * 6, 1); }
  for (let i = 0; i < 70; i++) {
    const x = r() * W, y = r() * H, rr = 2 + r() * 7;
    g.fillStyle = `rgba(150,96,46,${0.12 + r() * 0.2})`; g.beginPath(); g.arc(x, y, rr, 0, TAU); g.fill();
  }
  // the plate mark (the copper plate's pressed edge) and a double ruled border
  const m = 46;
  g.strokeStyle = "rgba(120,92,56,0.35)"; g.lineWidth = 5; g.strokeRect(m, m, W - 2 * m, H - 2 * m);
  g.fillStyle = "rgba(255,248,226,0.18)"; g.fillRect(m + 3, m + 3, W - 2 * m - 6, H - 2 * m - 6);
  g.strokeStyle = INK; g.lineWidth = 6; g.strokeRect(m + 40, m + 40, W - 2 * m - 80, H - 2 * m - 80);
  g.lineWidth = 2; g.strokeRect(m + 54, m + 54, W - 2 * m - 108, H - 2 * m - 108);
  // corner flourishes (open scrolls, no symbols)
  const scroll = (cx: number, cy: number, sx: number, sy: number) => {
    g.strokeStyle = INK; g.lineWidth = 2.5; g.beginPath();
    for (let k = 0; k <= 60; k++) { const a = k * 0.18, rr = 34 - k * 0.5; const x = cx + sx * (Math.cos(a) * rr + 40), y = cy + sy * (Math.sin(a) * rr + 40); if (k) g.lineTo(x, y); else g.moveTo(x, y); }
    g.stroke();
    g.beginPath(); g.moveTo(cx + sx * 6, cy + sy * 110); g.quadraticCurveTo(cx + sx * 20, cy + sy * 20, cx + sx * 110, cy + sy * 6); g.stroke();
  };
  scroll(m + 54, m + 54, 1, 1); scroll(W - m - 54, m + 54, -1, 1); scroll(m + 54, H - m - 54, 1, -1); scroll(W - m - 54, H - m - 54, -1, -1);
  const font = (px: number, it = true) => `${it ? "italic " : ""}${px}px Georgia, 'Times New Roman', serif`;
  g.fillStyle = INK; g.textAlign = "center"; g.textBaseline = "middle";
  g.font = font(54); g.fillText("Pl. I.", X(0.78), Y(3.02));
  // the yard scale between the two range bars: a ruled column, a tick every 100 yd, numbers every 200
  const sx = X(0), b0 = Y(BAR0), b1 = Y(BAR0 + 1000 * BAR_YD);
  g.strokeStyle = INK; g.lineWidth = 3; g.beginPath(); g.moveTo(sx - 9, b0); g.lineTo(sx - 9, b1); g.moveTo(sx + 9, b0); g.lineTo(sx + 9, b1); g.stroke();
  for (let yd = 0; yd <= 1000; yd += 100) {
    const y = Y(BAR0 + yd * BAR_YD), big = yd % 200 === 0;
    g.lineWidth = big ? 3 : 2; g.beginPath(); g.moveTo(sx - (big ? 26 : 16), y); g.lineTo(sx + (big ? 26 : 16), y); g.stroke();
    if (big && yd) { g.font = font(30, false); g.fillText(String(yd), sx + 64, y); }
    // faint dotted guide lines across to both bars
    g.save(); g.setLineDash([3, 9]); g.strokeStyle = "rgba(59,42,30,0.35)"; g.lineWidth = 1.5;
    g.beginPath(); g.moveTo(X(PBX - 0.06), y); g.lineTo(sx - 30, y); g.moveTo(sx + 110, y); g.lineTo(X(IBX + 0.06), y); g.stroke(); g.restore();
  }
  g.font = font(30); g.fillText("yds.", sx + 64, b1 - 44);
  // bar sockets: engraved ground lines where the bars stand
  for (const x of [PBX, IBX]) { g.lineWidth = 3; g.beginPath(); g.moveTo(X(x) - 52, b0 + 6); g.lineTo(X(x) + 52, b0 + 6); g.stroke();
    for (let k = -48; k < 50; k += 9) { g.lineWidth = 1.5; g.beginPath(); g.moveTo(X(x) + k, b0 + 8); g.lineTo(X(x) + k - 8, b0 + 18); g.stroke(); } }
  // figure numbers under the models
  g.font = font(40); g.fillText("Fig. 1.", X(PX + 0.02), Y(1.42)); g.fillText("Fig. 2.", X(IX - 0.03), Y(1.42));
  // Fig. 3 / Fig. 4: the two sections as rings (thin paper wall vs thick iron wall) with section hatching
  const ring = (cx: number, cy: number, R: number, t: number, hatch: boolean) => {
    g.strokeStyle = INK; g.lineWidth = 3; g.beginPath(); g.arc(cx, cy, R, 0, TAU); g.stroke(); g.beginPath(); g.arc(cx, cy, R - t, 0, TAU); g.stroke();
    g.save(); g.beginPath(); g.arc(cx, cy, R, 0, TAU); g.arc(cx, cy, R - t, 0, TAU, true); g.clip();
    g.lineWidth = 1.6; for (let k = -R; k < R; k += hatch ? 7 : 5) { g.beginPath(); g.moveTo(cx + k - R, cy + R); g.lineTo(cx + k + R, cy - R); g.stroke(); }
    g.restore();
    // the powder: stippled
    g.fillStyle = "rgba(59,42,30,0.55)"; for (let i = 0; i < 260; i++) { const a = r() * TAU, d = Math.sqrt(r()) * (R - t - 3); g.fillRect(cx + Math.cos(a) * d, cy + Math.sin(a) * d, 2, 2); }
    g.fillStyle = "#efe3c6"; g.beginPath(); g.arc(cx, cy, (R - t) * 0.22, 0, TAU); g.fill(); g.strokeStyle = INK; g.lineWidth = 2; g.stroke();
  };
  ring(X(-0.2), Y(1.08), 58, 7, false); ring(X(0.2), Y(1.08), 66, 22, true);
  g.fillStyle = INK; g.font = font(34); g.fillText("Fig. 3.", X(-0.2), Y(0.92)); g.fillText("Fig. 4.", X(0.2), Y(0.92));
  // a scale of inches along the foot
  const s0 = X(-0.3), s1 = X(0.3), sy0 = Y(0.66);
  g.lineWidth = 2.5; g.strokeRect(s0, sy0 - 8, s1 - s0, 16);
  for (let k = 0; k < 12; k++) if (k % 2) { g.fillStyle = INK; g.fillRect(s0 + ((s1 - s0) * k) / 12, sy0 - 8, (s1 - s0) / 12, 16); }
  g.fillStyle = INK; g.font = font(28); g.fillText("Scale of Inches", X(0), Y(0.6));
  // light hatched horizon lines behind the models (an engraved "sky" field), fading out
  g.save(); g.globalAlpha = 0.16; g.strokeStyle = INK; g.lineWidth = 1.4;
  for (let y = Y(2.0); y < Y(1.55); y += 9) { g.beginPath(); g.moveTo(X(-0.9), y); g.lineTo(X(-0.62), y); g.moveTo(X(0.62), y); g.lineTo(X(0.9), y); g.stroke(); }
  g.restore();
});
/** parchment grain (tiling normal detail for the plate) */
const grainSurf = () => paintSurface("w_chartGrain", 512, 512, (g, h, r) => {
  g.fillStyle = "#ffffff"; g.fillRect(0, 0, 512, 512);
  for (let i = 0; i < 2400; i++) { const x = r() * 512, y = r() * 512, v = 100 + r() * 60; h.fillStyle = `rgba(${v},${v},${v},0.5)`; h.fillRect(x, y, 1 + r() * 9, 1 + r() * 1.5); }
}, { strength: 1.2 });
/** the gauge dial: cream face, a hand-coloured arc green -> amber -> red over 270 deg, ticks, a centre boss ring */
const dialTex = () => ctex("w_chartDial", 512, 512, (g) => {
  const c = 256;
  g.fillStyle = "#f3ead2"; g.beginPath(); g.arc(c, c, 252, 0, TAU); g.fill();
  const a0 = (135 * Math.PI) / 180, span = (270 * Math.PI) / 180;
  const band = (k0: number, k1: number, col: string) => { g.strokeStyle = col; g.lineWidth = 44; g.beginPath(); g.arc(c, c, 182, a0 + span * k0, a0 + span * k1); g.stroke(); };
  band(0, 0.55, "#5f9a52"); band(0.55, 0.78, "#d9a43a"); band(0.78, 1, "#c23a2c");
  g.strokeStyle = INK; g.lineWidth = 3; g.beginPath(); g.arc(c, c, 206, a0, a0 + span); g.stroke(); g.beginPath(); g.arc(c, c, 158, a0, a0 + span); g.stroke();
  for (let k = 0; k <= 20; k++) {
    const a = a0 + span * (k / 20), big = k % 5 === 0, r0 = big ? 128 : 142;
    g.lineWidth = big ? 7 : 3; g.beginPath(); g.moveTo(c + Math.cos(a) * r0, c + Math.sin(a) * r0); g.lineTo(c + Math.cos(a) * 158, c + Math.sin(a) * 158); g.stroke();
  }
  g.strokeStyle = "rgba(59,42,30,0.5)"; g.lineWidth = 2; g.beginPath(); g.arc(c, c, 236, 0, TAU); g.stroke();
});
/** the half-section faces: wall strips + the powder with its bore (u across the full diameter, v up the band).
 *  kind "paper": thin layered pasteboard; "iron": thick hatched iron; "burst": the paper section torn and emptied */
const sectionTex = (kind: "paper" | "iron" | "burst", wallK: number) => ctex("w_chartSec_" + kind, 256, 512, (g, r) => {
  const W = 256, H = 512, wpx = Math.max(6, Math.round(W * wallK));
  // powder: dark granular, a little lighter at the packed edge
  g.fillStyle = kind === "burst" ? "#8c7a64" : "#57524c"; g.fillRect(0, 0, W, H);
  for (let i = 0; i < 3200; i++) { const v = 50 + r() * 80; g.fillStyle = `rgba(${v},${v - 3},${v - 8},0.9)`; g.fillRect(r() * W, r() * H, 2 + r() * 2.5, 2 + r() * 2.5); }
  for (let y = 0; y < H; y += 24) { g.fillStyle = "rgba(30,26,22,0.18)"; g.fillRect(0, y, W, 2); } // the rammed layers
  // the bore: a hollow cone from the nozzle (bottom) up through ~70 % of the charge
  if (kind !== "burst") {
    g.fillStyle = "#9a8e80"; g.beginPath(); g.moveTo(W / 2 - 26, H); g.lineTo(W / 2 - 7, H * 0.3); g.lineTo(W / 2 + 7, H * 0.3); g.lineTo(W / 2 + 26, H); g.closePath(); g.fill();
    const gr = g.createLinearGradient(W / 2 - 26, 0, W / 2 + 26, 0); gr.addColorStop(0, "rgba(0,0,0,0.5)"); gr.addColorStop(0.5, "rgba(255,240,220,0.15)"); gr.addColorStop(1, "rgba(0,0,0,0.5)");
    g.fillStyle = gr; g.beginPath(); g.moveTo(W / 2 - 26, H); g.lineTo(W / 2 - 7, H * 0.3); g.lineTo(W / 2 + 7, H * 0.3); g.lineTo(W / 2 + 26, H); g.closePath(); g.fill();
  } else {
    // the burst: the charge blown out through a ragged split, scorched paper shreds round it
    g.fillStyle = "rgba(34,28,24,0.85)"; g.beginPath();
    for (let k = 0; k <= 24; k++) { const a = (k / 24) * TAU, rr = 0.75 + 0.35 * Math.sin(k * 2.7) * Math.cos(k * 1.3); const x = W / 2 + Math.cos(a) * W * 0.26 * rr, y = H * 0.48 + Math.sin(a) * H * 0.28 * rr; if (k) g.lineTo(x, y); else g.moveTo(x, y); }
    g.closePath(); g.fill();
    for (let i = 0; i < 60; i++) { g.fillStyle = r() < 0.6 ? "#e2cda2" : "#6a4a2c"; g.save(); g.translate(r() * W, r() * H); g.rotate(r() * 3); g.fillRect(-6, -2, 6 + r() * 14, 3 + r() * 4); g.restore(); }
  }
  // the walls
  const wall = (x0: number) => {
    if (kind === "iron") {
      g.fillStyle = "#4a4541"; g.fillRect(x0, 0, wpx, H);
      g.strokeStyle = "rgba(20,18,16,0.85)"; g.lineWidth = 2.2;
      for (let k = -H; k < H; k += 9) { g.beginPath(); g.moveTo(x0, k); g.lineTo(x0 + wpx, k + wpx); g.stroke(); }
      g.fillStyle = "rgba(255,255,255,0.08)"; g.fillRect(x0, 0, 3, H);
    } else {
      g.fillStyle = kind === "burst" ? "#c9a878" : "#ead6aa"; g.fillRect(x0, 0, wpx, H);
      g.strokeStyle = "rgba(110,80,44,0.85)"; g.lineWidth = 1.2;
      for (let k = 1; k < 4; k++) { g.beginPath(); g.moveTo(x0 + (wpx * k) / 4, 0); g.lineTo(x0 + (wpx * k) / 4, H); g.stroke(); }
    }
    g.strokeStyle = INK; g.lineWidth = 3; g.strokeRect(x0, -2, wpx, H + 4);
  };
  wall(0); wall(W - wpx);
});
/** the paper case: rolled pasteboard with the helical wrap seam, faint print-free tone bands */
const paperCaseTex = () => ctex("w_chartPaperCase", 512, 512, (g, r) => {
  g.fillStyle = "#d4b789"; g.fillRect(0, 0, 512, 512);
  for (let i = 0; i < 900; i++) { g.fillStyle = `rgba(120,90,50,${0.05 + r() * 0.08})`; g.fillRect(r() * 512, r() * 512, 2 + r() * 14, 1); }
  // the helical wrap: diagonal seams (one turn per 128 px of v), a lighter overlap band beside each seam
  for (let k = -6; k < 10; k++) {
    g.fillStyle = "rgba(255,244,214,0.35)"; g.beginPath(); g.moveTo(0, k * 96); g.lineTo(512, k * 96 + 128); g.lineTo(512, k * 96 + 140); g.lineTo(0, k * 96 + 12); g.closePath(); g.fill();
    g.strokeStyle = "rgba(96,66,34,0.85)"; g.lineWidth = 3; g.beginPath(); g.moveTo(0, k * 96); g.lineTo(512, k * 96 + 128); g.stroke();
  }
});
/** hammered iron: dark with facet dabs and a little rust bloom */
const ironSurf = () => paintSurface("w_chartIron4", 512, 512, (g, h, r) => {
  // cool dark wrought iron (the warm study light must not turn it brown), hammer facets, dull rust in the pits
  g.fillStyle = "#2c2e32"; g.fillRect(0, 0, 512, 512);
  for (let i = 0; i < 420; i++) {
    const x = r() * 512, y = r() * 512, rr = 6 + r() * 16, v = r();
    g.fillStyle = v < 0.5 ? "rgba(78,82,88,0.5)" : "rgba(26,27,30,0.5)"; g.beginPath(); g.ellipse(x, y, rr, rr * 0.7, r() * 3, 0, TAU); g.fill();
    h.fillStyle = v < 0.5 ? "rgba(200,200,200,0.35)" : "rgba(40,40,40,0.35)"; h.beginPath(); h.ellipse(x, y, rr, rr * 0.7, 0, 0, TAU); h.fill();
  }
  for (let i = 0; i < 46; i++) { const x = r() * 512, y = r() * 512, rr = 10 + r() * 34; const gr = g.createRadialGradient(x, y, 0, x, y, rr); gr.addColorStop(0, "rgba(92,58,40,0.3)"); gr.addColorStop(1, "rgba(92,58,40,0)"); g.fillStyle = gr; g.fillRect(x - rr, y - rr, rr * 2, rr * 2); }
}, { strength: 2.2 });
/** the iron case's forged top end (lathe uv: u around, v from the rim to the centre): hammer rings, a bright rim lip */
const capTex = () => ctex("w_chartIronCap2", 64, 512, (g) => {
  // lathe uv: v runs from the rim (canvas bottom) to the centre (canvas top): smooth forged rings, a bright worn rim lip
  const gr = g.createLinearGradient(0, 512, 0, 0);
  gr.addColorStop(0, "#6c665e"); gr.addColorStop(0.12, "#857e74"); gr.addColorStop(0.2, "#4a4540"); gr.addColorStop(0.55, "#3e3935"); gr.addColorStop(1, "#2e2a27");
  g.fillStyle = gr; g.fillRect(0, 0, 64, 512);
  for (const [y, a] of [[360, 0.18], [250, 0.12], [150, 0.1]] as [number, number][]) { g.fillStyle = `rgba(150,140,128,${a})`; g.fillRect(0, y, 64, 6); g.fillStyle = `rgba(0,0,0,${a})`; g.fillRect(0, y + 6, 64, 4); }
  g.fillStyle = "rgba(122,74,46,0.25)"; g.fillRect(0, 300, 64, 40);
});
/** the coir lashing: ribbed horizontal turns with a darker knot row (rh_01a) */
const lashTex = () => ctex("w_chartLash2", 256, 256, (g) => {
  g.fillStyle = "#7a5a36"; g.fillRect(0, 0, 256, 256);
  for (let y = 0; y < 256; y += 16) {
    const gr = g.createLinearGradient(0, y, 0, y + 16); gr.addColorStop(0, "#4e3822"); gr.addColorStop(0.35, "#9a7448"); gr.addColorStop(0.7, "#7c5a36"); gr.addColorStop(1, "#43301e");
    g.fillStyle = gr; g.fillRect(0, y, 256, 16);
    g.strokeStyle = "rgba(60,40,20,0.35)"; g.lineWidth = 1; for (let x = 0; x < 256; x += 6) { g.beginPath(); g.moveTo(x, y + 2); g.lineTo(x + 5, y + 14); g.stroke(); }
  }
});
const bambooTex = () => ctex("w_chartBamboo", 128, 512, (g, r) => {
  g.fillStyle = "#d6b56b"; g.fillRect(0, 0, 128, 512);
  for (let i = 0; i < 60; i++) { g.fillStyle = `rgba(150,110,50,${0.08 + r() * 0.12})`; g.fillRect(r() * 128, 0, 1 + r() * 2, 512); }
  for (const y of [0, 256]) { g.fillStyle = "#9c7a3f"; g.fillRect(0, y, 128, 10); g.fillStyle = "rgba(255,240,200,0.35)"; g.fillRect(0, y + 10, 128, 4); }
});
/** the dark study wall: green-black panelling with lighter mouldings (2 m x 2 m repeat) */
const wallTex = () => ctex("w_chartWall", 512, 512, (g, r) => {
  g.fillStyle = "#2b3a33"; g.fillRect(0, 0, 512, 512);
  for (let i = 0; i < 300; i++) { g.fillStyle = `rgba(0,0,0,${0.03 + r() * 0.05})`; g.fillRect(r() * 512, r() * 512, 1, 20 + r() * 60); }
  for (const [x, y, w, h] of [[24, 24, 216, 464], [272, 24, 216, 464]]) {
    g.strokeStyle = "rgba(160,190,170,0.22)"; g.lineWidth = 6; g.strokeRect(x, y, w, h);
    g.strokeStyle = "rgba(0,0,0,0.45)"; g.lineWidth = 4; g.strokeRect(x + 7, y + 7, w - 14, h - 14);
  }
});

// ======================================================================================================
// geometry helpers
// ======================================================================================================
/** the half-section of a case: back half of the shell over the band [b0, b1], full rings above / below, the flat
 *  section face (meridian plane, facing +z) and the band's top / bottom steps. Returns base geometries (axis at x = z = 0) */
const halfSection = (rOut: number, rIn: number, y0: number, y1: number, b0: number, b1: number, seg = 40) => {
  const shellFull = merge([lathe([[rOut, y0], [rOut, b0]], seg), lathe([[rOut, b1], [rOut, y1]], seg)]);
  // back half: phi in [90, 270] deg (lathe phi 0 = +z): start PI/2, length PI
  const shellBack = lathe([[rOut, b0], [rOut, (b0 + b1) / 2], [rOut, b1]], seg, [Math.PI / 2, Math.PI]);
  // section face: a grid in the plane z = 0 (x from -rOut to rOut), deformable
  const face = new THREE.PlaneGeometry(2 * rOut, b1 - b0, 2, 16); face.translate(0, (b0 + b1) / 2, 0);
  // the steps: half annuli + half discs (powder) facing up at b0 and down at b1 (front half, phi -90..90)
  const step = (y: number, up: boolean) => {
    const g = new THREE.CircleGeometry(rOut, seg / 2, -Math.PI / 2, Math.PI); // a half disc in xy, the +x half
    g.rotateX(up ? -Math.PI / 2 : Math.PI / 2); // into the xz plane, facing up / down
    g.rotateY(-Math.PI / 2);                     // the +x half -> the +z (front) half
    g.translate(0, y, 0);
    return g;
  };
  return { shellFull, shellBack, face, stepLo: step(b0, true), stepHi: step(b1, false), rIn };
};
/** brass clip: a ring round the case + a short arm to a screw plate on the plate */
const clipGeo = (x: number, y: number, r: number, z: number) => {
  const ring = new THREE.TorusGeometry(r + 0.008, 0.007, 8, 28); ring.rotateX(Math.PI / 2); ring.translate(x, y, z);
  const arm = new THREE.BoxGeometry(0.018, 0.016, z - r); arm.translate(x, y, (z - r) / 2 + 0.002);
  const plate = new THREE.CylinderGeometry(0.022, 0.022, 0.006, 16); plate.rotateX(Math.PI / 2); plate.translate(x, y, 0.004);
  return merge([ring, arm, plate]);
};

// ======================================================================================================
// views, marks, points
// ======================================================================================================
/** the flat face of the iron end (its lip circle is 0.122 m across: kitchen VIEWS.lid's rim circle is 0.252 m, framed at
 *  0.66 m, so this one is framed at 0.66 x 0.122 / 0.252 m from the same 35 deg: the two circles fill the frame alike) */
const TUBE_END: V3 = [IX, CASE1 + 0.006, MZ];
const endView = (p: V3, d: number, el = 35, fov = 40): View => {
  const e = (el * Math.PI) / 180;
  return { pos: [p[0], p[1] + d * Math.sin(e), p[2] + d * Math.cos(e)], look: p, fov };
};
const VIEWS: Record<string, View> = {
  /** the whole plate: both specimens, the two gauges, the range bars above (slow push) */
  chart: { pos: [0, 1.95, 3.05], look: [0, 1.77, 0], fov: 40 },
  /** close on the iron specimen and its gauge (shot 13; a gentle pull-out reveals the bars) */
  chart_close: { pos: [0.24, 1.9, 1.7], look: [0.24, 1.8, 0], fov: 40 },
  /** close on the paper specimen and its gauge (shot 11's push) */
  paper_close: { pos: [-0.24, 1.9, 1.7], look: [-0.24, 1.8, 0], fov: 40 },
  /** THE SHAPE MATCH (out): the iron case's round top end seen from 35 deg above, filling the frame width (kitchen
   *  VIEWS.lid frames the cooker lid the same way) */
  tube_end: endView(TUBE_END, ((0.66 * 0.122) / 0.252) * 0.88),
  /** the plate with the desk, wider (a pull-out target) */
  study: { pos: [0.05, 1.75, 4.6], look: [0, 1.75, 0], fov: 42 },
};
const POINTS: Record<string, V3> = {
  /** the plate centre, the two specimens' section centres, the gauges, the iron tube's round end (the shape match) */
  chart: [0, 1.8, 0], paperRocket: [PX, 1.775, MZ], ironRocket: [IX, CASE0 + 0.145, MZ], gauge: [0, GY, 0.05], tubeEnd: TUBE_END,
  gaugePaper: [-GX, GY, 0.05], gaugeIron: [GX, GY, 0.05],
  /** the paper case's cap (it pops on the burst), the iron nozzle (the exhaust: flame / smoke FX on "push"), the range
   *  bars' feet and the 600 / 1,000 yd marks */
  paperCap: [PX, CASE1 + 0.07, MZ], ironNozzle: [IX, CASE0 - 0.03, MZ],
  barPaper: [PBX, BAR0, 0.02], barIron: [IBX, BAR0, 0.02], yd600: [PBX, BAR0 + 600 * BAR_YD, 0.02], yd1000: [IBX, BAR0 + 1000 * BAR_YD, 0.02],
};

// ======================================================================================================
// animation state (pure functions of story time)
// ======================================================================================================
/** paper: swell 0..1, burst 0..1 (cap popped, crumpled), flop angle (rad), gauge 0..1 */
const paperState = (t: number) => {
  const c = CHART_CUE;
  const swell = t < c.burst ? 0.55 * sstep(c.swell, c.burst, t) + 0.1 * Math.sin(t * 40) * sstep(c.burst - 0.35, c.burst, t) : 0;
  const burst = clamp01((t - c.burst) / 0.12);
  const ft = t - c.burst - 0.18;
  const flop = ft <= 0 ? 0 : 0.8 * springIn(ft, 8.5, 3.6);
  const gauge = t < c.burst ? 0.12 + 0.32 * sstep(c.swell - 0.8, c.burst, t) + 0.03 * Math.sin(t * 23) : Math.max(0, 0.44 * (1 - clamp01((t - c.burst) / 0.35)));
  return { swell, burst, flop, gauge };
};
const ironState = (t: number) => {
  const c = CHART_CUE;
  const g0 = 0.12 + 0.05 * sstep(c.ironPressure - 1.2, c.ironPressure, t);
  const gauge = t < c.ironPressure ? g0 : 0.17 + 0.72 * backOut((t - c.ironPressure) / 0.45, 2.2) + 0.02 * Math.sin(t * 31) * (t < c.launch + 0.6 ? 1 : 0);
  const shake = t > c.ironPressure && t < c.launch ? 0.0015 * Math.sin(t * 90) : 0;
  const lt = t - c.launch;
  const rise = lt <= 0 ? 0 : 0.6 * lt * lt * 9 + 0.4 * lt; // accelerating (m)
  const paperBar = backOut((t - c.paperBar) / 0.35, 1.2) * (t > c.paperBar ? 1 : 0);
  const ironBar = lt <= 0 ? 0 : Math.min(1, (rise + 0.0) / (1000 * BAR_YD)) ;
  return { gauge: Math.min(0.97, gauge), shake, rise, paperBar, ironBar };
};

// ======================================================================================================
// build
// ======================================================================================================
const build = (_ctx: SetCtx): SetInstance => {
  const root = new THREE.Group(), b = new Batch();
  // ---- the room: the panelled wall, the floor, the walnut frame round the plate ----
  const wallM = wmap("chartWall", () => { const t = wallTex().clone(); t.repeat.set(3, 2); t.needsUpdate = true; return t; }, SURF.wood);
  b.add(new THREE.PlaneGeometry(12, 8).translate(0, 3, -0.06), wallM);
  b.add(new THREE.PlaneGeometry(12, 8).rotateX(-Math.PI / 2).translate(0, 0, 3), wm("chartFloor", "#3a2a1e", SURF.wood));
  const walnut = wm("chartWalnut", "#4a2e1c", { rough: 0.45, spec: 0.04 });
  const gold = wm("chartGilt", "#c99a45", SURF.gold);
  {
    const fw = 0.12, x0 = -PW / 2, x1 = PW / 2;
    b.add(roundBox([x0 - fw, PY0 - fw, -0.05], [x1 + fw, PY0, 0.05], 0.025), walnut);
    b.add(roundBox([x0 - fw, PY1, -0.05], [x1 + fw, PY1 + fw, 0.05], 0.025), walnut);
    b.add(roundBox([x0 - fw, PY0, -0.05], [x0, PY1, 0.05], 0.025), walnut);
    b.add(roundBox([x1, PY0, -0.05], [x1 + fw, PY1, 0.05], 0.025), walnut);
    // an inner gilt bead
    for (const [a, c] of [[[x0, PY0], [x1, PY0]], [[x0, PY1], [x1, PY1]], [[x0, PY0], [x0, PY1]], [[x1, PY0], [x1, PY1]]] as [[number, number], [number, number]][])
      b.add(rod(V(a[0], a[1], 0.03), V(c[0], c[1], 0.03), 0.012, 0.012, 8), gold);
  }
  // ---- the engraved plate: one panel, a gently cockled sheet (the light rakes over it) ----
  {
    const g = new THREE.PlaneGeometry(PW, PY1 - PY0, 42, 56);
    const p = g.attributes.position as THREE.BufferAttribute;
    for (let i = 0; i < p.count; i++) {
      const x = p.getX(i), y = p.getY(i);
      const ex = Math.min(x + PW / 2, PW / 2 - x), ey = Math.min(y + (PY1 - PY0) / 2, (PY1 - PY0) / 2 - y);
      const edge = Math.min(1, Math.min(ex, ey) / 0.15);
      p.setZ(i, 0.004 + edge * (0.004 * Math.sin(x * 7.1 + y * 2.3) * Math.cos(y * 5.3 - x) + 0.002 * Math.sin(x * 19 + y * 13)));
    }
    g.translate(0, (PY0 + PY1) / 2, 0); g.computeVertexNormals();
    const grain = grainSurf();
    const m = wmap("chartPlate", plateTex, { rough: 0.92, sheen: 0.12 }, { normalMap: (() => { const n = grain.normalMap.clone(); n.repeat.set(5, 7); n.needsUpdate = true; return n; })(), normalScale: new THREE.Vector2(0.6, 0.6) });
    addMesh(root, g, m, { cast: false });
    // brass pins at the corners
    for (const [x, y] of [[-PW / 2 + 0.05, PY0 + 0.05], [PW / 2 - 0.05, PY0 + 0.05], [-PW / 2 + 0.05, PY1 - 0.05], [PW / 2 - 0.05, PY1 - 0.05]])
      b.add(new THREE.SphereGeometry(0.014, 12, 8).translate(x, y, 0.012), gold);
  }
  // ---- the desk below the plate (foreground at the frame foot): top, edge moulding, props ----
  {
    const oak = wm("chartDesk", "#6b4528", { rough: 0.5, spec: 0.04 });
    b.add(roundBox([-1.6, DESK_Y - 0.05, 0.12], [1.6, DESK_Y, 0.95], 0.02), oak);
    b.add(roundBox([-1.6, DESK_Y - 0.75, 0.15], [1.6, DESK_Y - 0.05, 0.9], 0.03), wm("chartDeskBody", "#4f321d", SURF.wood));
    const green = wm("chartBaize", "#3f5a3a", SURF.cloth);
    b.add(roundBox([-1.3, DESK_Y, 0.2], [1.3, DESK_Y + 0.004, 0.85], 0.002), green);
    // inkwell + quill (left), a rolled plate with a ribbon, brass dividers, a small stack of books (right)
    const glass = wm("chartInk", "#1c2430", { rough: 0.15, spec: 0.08 });
    b.add(lathe([[0, 0], [0.05, 0], [0.055, 0.02], [0.05, 0.06], [0.022, 0.075], [0.022, 0.09], [0, 0.09]], 24).translate(-0.98, DESK_Y + 0.004, 0.5), glass);
    b.add(tubeThrough([V(-0.98, DESK_Y + 0.08, 0.5), V(-0.94, DESK_Y + 0.25, 0.47), V(-0.86, DESK_Y + 0.42, 0.42)], 0.004, 12, 5), wm("chartQuillShaft", "#e9e2d0", SURF.paint));
    {
      const vane = new THREE.PlaneGeometry(0.05, 0.26, 1, 6);
      const pp = vane.attributes.position as THREE.BufferAttribute;
      for (let i = 0; i < pp.count; i++) { const y = pp.getY(i); pp.setX(i, pp.getX(i) * (0.4 + 0.6 * Math.sin(((y + 0.13) / 0.26) * Math.PI))); pp.setZ(i, 0.01 * Math.sin(y * 12)); }
      vane.rotateZ(-0.38); vane.translate(-0.91, DESK_Y + 0.36, 0.44); vane.computeVertexNormals();
      addMesh(root, vane, wm("chartQuill", "#f2ede0", SURF.cloth, { side: THREE.DoubleSide }), { cast: true });
    }
    const roll = rod(V(0.25, DESK_Y + 0.045, 0.62), V(0.95, DESK_Y + 0.045, 0.5), 0.04, 0.04, 20);
    b.add(roll, wm("chartRoll", "#e8dcbc", SURF.paint));
    b.add(new THREE.TorusGeometry(0.043, 0.006, 6, 20).rotateY(Math.PI / 2 - 0.17).translate(0.6, DESK_Y + 0.045, 0.56), wm("chartRibbon", "#9c2a2a", SURF.cloth));
    for (const [x0, x1, sg] of [[0.98, 1.25, 0], [1.0, 1.22, 1], [0.97, 1.24, 2]] as [number, number, number][])
      b.add(roundBox([x0, DESK_Y + 0.004 + sg * 0.05, 0.25 + sg * 0.01], [x1, DESK_Y + 0.05 + sg * 0.05, 0.6 - sg * 0.02], 0.008), wm("chartBook" + sg, ["#6e2a24", "#2d4058", "#5a4a2a"][sg], SURF.paint));
    const brass = wm("chartBrass", "#c99a45", SURF.brass);
    b.add(rod(V(-0.2, DESK_Y + 0.01, 0.42), V(0.02, DESK_Y + 0.03, 0.62), 0.006, 0.004, 8), brass);
    b.add(rod(V(-0.2, DESK_Y + 0.01, 0.42), V(-0.05, DESK_Y + 0.03, 0.7), 0.006, 0.004, 8), brass);
    b.add(new THREE.SphereGeometry(0.014, 10, 8).translate(-0.2, DESK_Y + 0.014, 0.42), brass);
  }

  // ---- the paper rocket (Fig. 1): the stick stays clipped to the plate; the case droops on its neck when it bursts ----
  const paper = new THREE.Group(); paper.position.set(PX, 0, MZ); root.add(paper);
  const NECK = CASE0 - 0.035;                                   // the droop pivot (the string-choked neck)
  const caseG = new THREE.Group(); caseG.position.set(0, NECK, 0); paper.add(caseG);
  const inCase = (g: THREE.BufferGeometry) => g.translate(0, -NECK, 0);
  const pr = 0.05, pIn = 0.044, pb0 = CASE0 + 0.06, pb1 = CASE1 - 0.05;
  const ph = halfSection(pr, pIn, CASE0, CASE1, pb0, pb1);
  const caseM = wmap("chartPaperCase", paperCaseTex, { rough: 0.95, sheen: 0.1 });
  const pSecM = wmap("chartPaperSec", () => sectionTex("paper", 0.11), { rough: 0.95 });
  const pBurstM = wmap("chartPaperBurst", () => sectionTex("burst", 0.11), { rough: 0.95 });
  const stepM = wm("chartPowderStep", "#2f2c2a", { rough: 1 });
  const pShellFull = addMesh(caseG, inCase(ph.shellFull), caseM), pShellBack = addMesh(caseG, inCase(ph.shellBack), caseM);
  const pFace = addMesh(caseG, inCase(ph.face), pSecM), pLo = addMesh(caseG, inCase(ph.stepLo), stepM), pHi = addMesh(caseG, inCase(ph.stepHi), stepM);
  const deform = [pShellFull, pShellBack, pFace, pLo, pHi].map((m) => ({ m, base: (m.geometry.attributes.position.array as Float32Array).slice() }));
  // the neck: string-choked below the case; the red cap on top; the pine stick tied alongside (left)
  const red = wm("chartRedPaper", "#b3302e", { rough: 0.85, sheen: 0.15 });
  const neck = lathe([[0, CASE0 - 0.06], [pr * 0.45, CASE0 - 0.06], [pr * 0.6, CASE0 - 0.05], [pr * 0.55, CASE0 - 0.03], [pr * 0.86, CASE0 - 0.012], [pr, CASE0]], 32);
  addMesh(caseG, inCase(neck), caseM);
  const string = wm("chartString", "#e6dcc4", SURF.cloth);
  for (const y of [CASE0 - 0.026, CASE0 - 0.036]) addMesh(caseG, new THREE.TorusGeometry(pr * 0.57, 0.004, 6, 24).rotateX(Math.PI / 2).translate(0, y - NECK, 0), string);
  const cap = new THREE.Group(); caseG.add(cap);
  addMesh(cap, lathe([[0, -0.004], [pr * 1.1, -0.004], [pr * 1.12, 0.008], [pr * 0.55, 0.075], [pr * 0.12, 0.118], [0, 0.124]], 32), red);
  addMesh(cap, new THREE.TorusGeometry(pr * 1.08, 0.004, 6, 28).rotateX(Math.PI / 2).translate(0, 0.004, 0), string);
  const stickM = wm("chartPine", "#d9b98a", SURF.wood);
  addMesh(paper, roundBox([-pr - 0.02, 0.45, -0.009], [-pr - 0.002, CASE1 - 0.02, 0.009], 0.004), stickM);
  for (const y of [CASE0 + 0.03, CASE1 - 0.06]) addMesh(paper, new THREE.TorusGeometry(0.016, 0.0035, 6, 16).rotateX(Math.PI / 2).translate(-pr - 0.011, y, 0), string);
  // two clips hold the stick; one holds the case below the section band (it stays when the case droops)
  b.add(clipGeo(PX - pr - 0.011, 0.98, 0.012, MZ), gold); b.add(clipGeo(PX - pr - 0.011, 1.35, 0.012, MZ), gold);

  // ---- the iron rocket (Fig. 2): a dull hammered-iron case (rust-brown, never chrome) bound in a ribbed coir lashing
  //      to its bamboo staff; the cutaway window in the lower half shows the thick wall and the packed charge; the closed
  //      top is a FLAT round iron end with a forged lip and a centre boss (THE shape match: it lines up with the cooker
  //      lid in kitchen VIEWS.lid, same 35 deg angle, same screen size); launches upward ----
  const iron = new THREE.Group(); iron.position.set(IX, 0, MZ); root.add(iron);
  const ir = 0.056, iIn = 0.04, ib0 = CASE0 + 0.05, ib1 = CASE0 + 0.24;
  const ih = halfSection(ir, iIn, CASE0, CASE1, ib0, ib1);
  const iron0 = ironSurf();
  const ironM = wmap("chartIronCase4", () => iron0.map, { metal: 0.3, rough: 0.62 }, { normalMap: iron0.normalMap, normalScale: new THREE.Vector2(0.8, 0.8) });
  addMesh(iron, ih.shellFull, ironM); addMesh(iron, ih.shellBack, ironM);
  addMesh(iron, ih.face, wmap("chartIronSec", () => sectionTex("iron", 0.27), { rough: 0.9 }));
  addMesh(iron, ih.stepLo, stepM); addMesh(iron, ih.stepHi, stepM);
  // the closed top: a flat iron disc inside a forged lip (walked bottom -> lip -> face so every face points outward)
  const capM = wm("chartCapIron3", "#2e3034", { metal: 0.3, rough: 0.6 }), lipM = wm("chartCapLip3", "#45484e", { metal: 0.38, rough: 0.5 });
  const TOP = CASE1 + 0.006;
  addMesh(iron, lathe([[ir, CASE1 - 0.008], [ir + 0.005, CASE1 + 0.003], [ir + 0.002, CASE1 + 0.009], [ir - 0.005, TOP]], 64), lipM);
  addMesh(iron, lathe([[ir - 0.005, TOP], [ir * 0.6, TOP - 0.0006], [0, TOP - 0.001]], 64), capM);
  // rust bloom on the end (flat stains just above the face) and the forged boss at its centre
  addMesh(iron, lathe([[0.016, TOP - 0.001], [0.017, TOP + 0.005], [0.012, TOP + 0.01], [0, TOP + 0.0115]], 32), lipM);
  addMesh(iron, lathe([[0, CASE0 - 0.012], [ir * 0.34, CASE0 - 0.012], [ir * 0.3, CASE0 - 0.03], [ir * 0.38, CASE0 - 0.03], [ir * 0.45, CASE0 - 0.012], [ir * 0.75, CASE0 - 0.006], [ir, CASE0], [ir, CASE0 + 0.002], [0, CASE0 + 0.002]], 32), ironM);
  // the coir lashing: ribbed turns over the case and the bamboo together, from the nozzle up to just under the end
  // (only the back half over the cutaway window, so the cut reads)
  const lashM = wmap("chartLash", lashTex, { rough: 0.95, sheen: 0.2 });
  const BX = ir + 0.022, br = 0.017, lr = ir + 0.012, blr = br + 0.011, l0 = CASE0 - 0.005, l1 = CASE1 - 0.055;
  const ribs = (g: THREE.BufferGeometry, k: number) => { const uv = g.attributes.uv as THREE.BufferAttribute; for (let i = 0; i < uv.count; i++) uv.setXY(i, uv.getX(i) * 3, uv.getY(i) * k); return g; };
  const lashParts = [
    ribs(lathe([[lr * 0.98, l0], [lr, l0 + 0.01], [lr, ib0]], 40), 0.5),
    ribs(lathe([[lr, ib0], [lr, ib1]], 40, [Math.PI / 2, Math.PI]), 1.6),
    ribs(lathe([[lr, ib1], [lr, l1]], 40), 1.3),
    ribs(lathe([[lr, l1], [lr * 0.97, l1 + 0.008], [ir, l1 + 0.012]], 40), 0.1),
    // round the bamboo (beside the case, to the right): the same turns bind both
    ribs(lathe([[blr * 0.98, l0], [blr, l0 + 0.01], [blr, l1], [blr * 0.9, l1 + 0.008], [br, l1 + 0.012]], 24), 3.2).translate(BX, 0, -0.005),
  ];
  addMesh(iron, merge(lashParts), lashM);
  // the lashing's cut edges at the window (thin coir strips each side, and the half rings at the window's foot / head)
  addMesh(iron, new THREE.PlaneGeometry(lr - ir, ib1 - ib0).translate(-(ir + lr) / 2, (ib0 + ib1) / 2, 0.0005), lashM);
  addMesh(iron, new THREE.PlaneGeometry(lr - ir, ib1 - ib0).translate((ir + lr) / 2, (ib0 + ib1) / 2, 0.0005), lashM);
  for (const [y, up] of [[ib0, true], [ib1, false]] as [number, boolean][]) {
    const ring = new THREE.RingGeometry(ir, lr, 24, 1, -Math.PI / 2, Math.PI); ring.rotateX(up ? -Math.PI / 2 : Math.PI / 2); ring.rotateY(-Math.PI / 2); ring.translate(0, y, 0);
    addMesh(iron, ring, lashM, { cast: false });
  }
  for (let k = 0; k < 13; k++) addMesh(iron, new THREE.SphereGeometry(0.009, 8, 6).scale(1, 0.8, 1).translate(-lr + 0.002, l0 + 0.02 + k * 0.029, -0.012), wm("chartKnot", "#6e5232", SURF.cloth));
  // the bamboo staff: from under the lashing's top down past the frame foot (right of the case)
  const bambooM = wmap("chartBamboo", bambooTex, { rough: 0.6, spec: 0.04 });
  const bam = roundCyl(br, l1 - 0.45, 0.004, 20); bam.translate(BX, 0.45, -0.005);
  addMesh(iron, bam, bambooM);
  for (const y of [0.75, 1.1, 1.45]) addMesh(iron, new THREE.TorusGeometry(br + 0.0015, 0.004, 6, 18).rotateX(Math.PI / 2).translate(BX, y, -0.005), wm("chartNode", "#9c7a3f", SURF.wood));
  // iron clips (they stay when the rocket leaves): one round the lashing at the foot, one on the bamboo
  b.add(clipGeo(IX, CASE0 + 0.025, lr, MZ), gold); b.add(clipGeo(IX + BX, 1.0, br, MZ), gold);

  // ---- the gauges: brass bezel, dial face, needle on a brass boss ----
  const dialM = wmap("chartDial", dialTex, { rough: 0.6, spec: 0.04 });
  const brass = wm("chartBrassG", "#c99a45", SURF.brass);
  const needles: THREE.Group[] = [];
  for (const sx of [-1, 1]) {
    const x = sx * GX;
    b.add(new THREE.CylinderGeometry(GR + 0.012, GR + 0.016, 0.03, 48).rotateX(Math.PI / 2).translate(x, GY, 0.016), wm("chartGaugeBack", "#3a2a1e", SURF.wood));
    b.add(new THREE.TorusGeometry(GR + 0.006, 0.011, 10, 56).translate(x, GY, 0.034), brass);
    b.add(new THREE.CircleGeometry(GR, 48).translate(x, GY, 0.032), dialM);
    const n = new THREE.Group(); n.position.set(x, GY, 0.04); root.add(n); needles.push(n);
    const blade = new THREE.Shape(); blade.moveTo(-0.006, -0.018); blade.lineTo(0.006, -0.018); blade.lineTo(0.0022, GR * 0.84); blade.lineTo(-0.0022, GR * 0.84); blade.closePath();
    addMesh(n, new THREE.ExtrudeGeometry(blade, { depth: 0.003, bevelEnabled: false }), wm("chartNeedle", "#1c1714", { rough: 0.4, metal: 0.6 }));
    addMesh(n, new THREE.CylinderGeometry(0.012, 0.012, 0.008, 20).rotateX(Math.PI / 2).translate(0, 0, 0.004), brass);
  }
  // ---- the range bars (3D inlays that rise along the yard scale) ----
  const barGeo = bevelExtrude(roundRectShape(1, 1, 0.06, 0, 0.5), 0.014, 0.004);
  const paperBar = addMesh(root, barGeo, wm("chartBarPaper", "#d9bf91", { rough: 0.85 }), { cast: true });
  const ironBar = addMesh(root, barGeo, wm("chartBarIron", "#3b3633", { metal: 0.5, rough: 0.5 }), { cast: true });
  const paperTip = addMesh(root, lathe([[0, 0], [0.03, 0], [0.016, 0.03], [0, 0.04]], 20), red);
  const ironTip = addMesh(root, lathe([[0, 0], [0.034, 0], [0.02, 0.03], [0, 0.046]], 20), ironM);

  b.build(root);

  return {
    root,
    update: (fr: SetFrame) => {
      const t = fr.t;
      // ---- paper ----
      const P = paperState(t), crumple = P.burst;
      for (const d of deform) {
        const pos = d.m.geometry.attributes.position as THREE.BufferAttribute, a = pos.array as Float32Array;
        for (let i = 0; i < pos.count; i++) {
          const x = d.base[i * 3], y = d.base[i * 3 + 1], z = d.base[i * 3 + 2];
          const u = clamp01((y + NECK - CASE0) / (CASE1 - CASE0)), bul = Math.sin(Math.PI * u) ** 1.4;
          const ang = Math.atan2(x, z);
          const crum = crumple * (0.16 * noise1(ang * 2.2 + y * 31, 3) + 0.1 * noise1(ang * 5 + y * 60, 7) - 0.12);
          const k = 1 + P.swell * 0.42 * bul + crum * (0.4 + bul);
          a[i * 3] = x * k; a[i * 3 + 1] = y + crumple * 0.006 * noise1(ang * 3 + y * 40, 9); a[i * 3 + 2] = z * k;
        }
        pos.needsUpdate = true; d.m.geometry.computeVertexNormals();
      }
      pFace.material = P.burst > 0.3 ? pBurstM : pSecM;
      // the cap pops: up and off to the left, spinning, then falls past the frame foot
      const ct = t - CHART_CUE.burst, top = CASE1 - NECK;
      if (ct > 0) {
        cap.position.set(-0.22 * ct, top + 0.9 * ct - 2.6 * ct * ct, 0.25 * ct);
        cap.rotation.set(5 * ct, 0, 7.5 * ct);
      } else { cap.position.set(0, top + 0.012 * P.swell, 0); cap.rotation.set(0, 0, 0); }
      cap.visible = ct < 1.4;
      caseG.rotation.z = P.flop;                    // + = counter-clockwise: the burst case droops to the left on its neck
      // ---- iron ----
      const I = ironState(t);
      iron.position.set(IX + I.shake, I.rise, MZ);
      iron.visible = I.rise < 3.5;
      needles[0].rotation.z = (0.5 - P.gauge) * 1.5 * Math.PI;
      needles[1].rotation.z = (0.5 - I.gauge) * 1.5 * Math.PI;
      // ---- range bars ----
      const pb = Math.max(0.0005, I.paperBar) * 600 * BAR_YD, ib = Math.max(0.0005, I.ironBar) * 1000 * BAR_YD;
      paperBar.scale.set(0.07, pb, 1); paperBar.position.set(PBX, BAR0, 0.006);
      ironBar.scale.set(0.08, ib, 1); ironBar.position.set(IBX, BAR0, 0.006);
      paperBar.visible = I.paperBar > 0.002; ironBar.visible = I.ironBar > 0.002;
      paperTip.position.set(PBX, BAR0 + pb, 0.013); paperTip.visible = paperBar.visible;
      ironTip.position.set(IBX, BAR0 + ib, 0.013); ironTip.visible = ironBar.visible;
      standIns(fr, MARKS);
    },
  };
};
const MARKS: Record<string, V3> = {};

export const SET: SetModule = { name: "chart", build, VIEWS: { default: VIEWS.chart, ...VIEWS }, MARKS, POINTS, KENNEY: [], LIGHT: "w_chart", T: CHART_CUE.burst - 1.2 };
/** the iron rocket's position at story time t (FX: the exhaust flame and trail follow the launched model) */
export const ironRocketAt = (t: number): V3 => [IX, ironState(t).rise + CASE0 - 0.03, MZ];
void hash; void TAU; void TRS; void rod;
