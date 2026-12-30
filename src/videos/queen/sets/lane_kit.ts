// SETS-LANE r3: the kit of the 1912 Girgaum lane (paint, houses, ground bays, jharokhas, shops, props, animated leaves).
// A house is built in a facade Frame (arch.ts): local x along the facade, local +z out into the lane, y up.
// Bays, jharokhas and the six animated windows are built in WORLD coordinates (every animated window faces +z, the lens).
import * as THREE from "three";
import { Batch, V, lam, SURF, boxGeo } from "../build";
import { ctex, rng } from "../paint";
import {
  Frame, type Hole, wallGeo, revealGeo, trimGeo, opening, bracketGeo, railing, plasterMat, plasterTex, woodTex, flatMat,
  tileRoofMat, roofPlane, sag, ropeGeo, shutterTex, jaliTex, doorTex, slabTex, TAU, U, pick,
} from "./arch";
import { clothGeo, latheGeo } from "./setsa_kit";
import type { V3 } from "./types";

type G = CanvasRenderingContext2D;
type Rn = () => number;
const PI = Math.PI;

// ---------------- palette ----------------
export const PAL = {
  shut: ["#4f7a6b", "#3f6d64", "#5b8672", "#476f5d"],
  tiles: ["#d4895a", "#c97c50", "#d99566", "#bf7448"],
};
export type Goods = "brass" | "grain" | "cloth" | "tea";
export type Pic = "teapot" | "pots" | "sari" | "grain" | "bangles" | "paan";

// ---------------- paint ----------------
const rr = (g: G, x: number, y: number, w: number, h: number, k: number) => {
  g.beginPath(); g.moveTo(x + k, y); g.arcTo(x + w, y, x + w, y + h, k); g.arcTo(x + w, y + h, x, y + h, k);
  g.arcTo(x, y + h, x, y, k); g.arcTo(x, y, x + w, y, k); g.closePath();
};
const grime = (g: G, r: Rn, W: number, H: number, n: number, a: number) => {
  for (let i = 0; i < n; i++) {
    g.fillStyle = `rgba(80,58,40,${(a * r()).toFixed(3)})`;
    g.beginPath(); g.ellipse(r() * W, r() * H, 8 + r() * 30, 5 + r() * 16, r() * 3, 0, TAU); g.fill();
  }
};
const lotaDraw = (g: G, cx: number, by: number, s: number, col = "#d6a548") => {
  g.fillStyle = col; g.beginPath(); g.ellipse(cx, by - 30 * s, 34 * s, 30 * s, 0, 0, TAU); g.fill();
  g.fillRect(cx - 12 * s, by - 76 * s, 24 * s, 22 * s);
  g.beginPath(); g.ellipse(cx, by - 78 * s, 22 * s, 6 * s, 0, 0, TAU); g.fill();
  g.strokeStyle = "rgba(255,245,200,0.7)"; g.lineWidth = 5 * s; g.beginPath(); g.arc(cx - 10 * s, by - 34 * s, 18 * s, PI * 1.05, PI * 1.45); g.stroke();
  g.strokeStyle = "#3a2418"; g.lineWidth = 3; g.beginPath(); g.ellipse(cx, by - 30 * s, 34 * s, 30 * s, 0, 0, TAU); g.stroke();
};
/** a shop's picture board (no lettering, 1912): framed, hand-painted goods */
export const pictureTex = (kind: Pic) => ctex("lane_pic_" + kind, 512, 320, (g, r) => {
  g.fillStyle = "#3d2618"; g.fillRect(0, 0, 512, 320);
  g.fillStyle = "#c79a4a"; g.fillRect(10, 10, 492, 300);
  g.fillStyle = kind === "sari" ? "#f1dfc9" : "#f1e4c4"; g.fillRect(20, 20, 472, 280);
  g.strokeStyle = "#a33a2c"; g.lineWidth = 5; g.strokeRect(36, 36, 440, 248);
  g.fillStyle = "#a33a2c"; for (const [x, y] of [[36, 36], [476, 36], [36, 284], [476, 284]]) { g.beginPath(); g.arc(x, y, 9, 0, TAU); g.fill(); }
  g.lineJoin = "round"; g.lineCap = "round"; g.strokeStyle = "#3a2418"; g.lineWidth = 4;
  if (kind === "teapot") {
    g.fillStyle = "#2f5f8e"; g.beginPath(); g.ellipse(210, 196, 80, 64, 0, 0, TAU); g.fill(); g.stroke();
    g.fillStyle = "#f4efe2"; g.fillRect(140, 186, 140, 12);
    g.fillStyle = "#2f5f8e"; g.beginPath(); g.ellipse(210, 134, 46, 14, 0, 0, TAU); g.fill(); g.stroke();
    g.beginPath(); g.arc(210, 116, 10, 0, TAU); g.fill(); g.stroke();
    g.strokeStyle = "#2f5f8e"; g.lineWidth = 18; g.beginPath(); g.moveTo(282, 206); g.quadraticCurveTo(330, 198, 344, 146); g.stroke();
    g.lineWidth = 13; g.beginPath(); g.arc(134, 192, 34, PI * 0.5, PI * 1.5); g.stroke();
    g.fillStyle = "#f7f2e6"; g.strokeStyle = "#3a2418"; g.lineWidth = 4;
    g.beginPath(); g.ellipse(392, 262, 58, 13, 0, 0, TAU); g.fill(); g.stroke();
    g.beginPath(); g.moveTo(352, 206); g.lineTo(432, 206); g.quadraticCurveTo(428, 256, 392, 256); g.quadraticCurveTo(356, 256, 352, 206); g.closePath(); g.fill(); g.stroke();
    g.beginPath(); g.arc(438, 226, 14, -PI * 0.5, PI * 0.5); g.stroke();
    g.fillStyle = "#8a4a22"; g.beginPath(); g.ellipse(392, 208, 38, 7, 0, 0, TAU); g.fill();
    g.strokeStyle = "rgba(120,104,92,0.75)"; g.lineWidth = 5;
    for (const dx of [-16, 4, 22]) { g.beginPath(); g.moveTo(392 + dx, 196); g.bezierCurveTo(380 + dx, 176, 404 + dx, 160, 390 + dx, 136); g.stroke(); }
  } else if (kind === "pots") {
    g.fillStyle = "#7a5030"; g.fillRect(70, 266, 372, 10);
    lotaDraw(g, 150, 266, 1.15); lotaDraw(g, 262, 266, 1.45, "#c98d3a"); lotaDraw(g, 370, 266, 1.05, "#b8763a");
  } else if (kind === "sari") {
    ["#b8406a", "#2f6a8e", "#d9a03a", "#4f7a3b", "#7a3b6e"].forEach((c, i) => {
      const y = 236 - i * 36; g.fillStyle = c; rr(g, 110 + i * 6, y, 250 - i * 12, 34, 8); g.fill(); g.stroke();
      g.fillStyle = "#e9c25a"; g.fillRect(114 + i * 6, y + 25, 242 - i * 12, 5);
    });
    g.fillStyle = "#b8406a"; g.beginPath(); g.moveTo(380, 92); g.quadraticCurveTo(436, 160, 410, 272); g.lineTo(368, 272); g.quadraticCurveTo(388, 170, 352, 100); g.closePath(); g.fill(); g.stroke();
    g.fillStyle = "#e9c25a"; g.fillRect(368, 250, 42, 10);
  } else if (kind === "grain") {
    g.fillStyle = "#c9a76c"; g.beginPath(); g.moveTo(110, 272); g.quadraticCurveTo(96, 170, 140, 130); g.lineTo(250, 130); g.quadraticCurveTo(292, 170, 278, 272); g.closePath(); g.fill(); g.stroke();
    g.fillStyle = "#e8c55a"; g.beginPath(); g.ellipse(195, 134, 58, 18, 0, 0, TAU); g.fill();
    for (let i = 0; i < 40; i++) { g.fillStyle = "#c9a03a"; g.beginPath(); g.arc(150 + r() * 90, 126 + r() * 14, 2.5, 0, TAU); g.fill(); }
    g.strokeStyle = "#3a2418"; g.lineWidth = 6; g.beginPath(); g.moveTo(380, 70); g.lineTo(380, 110); g.moveTo(312, 110); g.lineTo(448, 110); g.stroke();
    g.lineWidth = 3;
    for (const x of [318, 442]) {
      g.beginPath(); g.moveTo(x, 110); g.lineTo(x - 26, 190); g.moveTo(x, 110); g.lineTo(x + 26, 190); g.stroke();
      g.fillStyle = "#c9953e"; g.beginPath(); g.ellipse(x, 192, 32, 9, 0, 0, PI); g.fill(); g.stroke();
    }
  } else if (kind === "bangles") {
    g.strokeStyle = "#6a4426"; g.lineWidth = 8; g.beginPath(); g.moveTo(256, 60); g.lineTo(256, 270); g.moveTo(170, 270); g.lineTo(342, 270); g.stroke();
    const bc = ["#c8283a", "#2c8a4a", "#e0b040", "#2f5fa0", "#d0508a"];
    for (let i = 0; i < 9; i++) { g.strokeStyle = bc[i % 5]; g.lineWidth = 9; g.beginPath(); g.ellipse(256, 90 + i * 19, 44, 12, 0, 0, TAU); g.stroke(); }
    for (const x of [140, 372]) for (let i = 0; i < 5; i++) { g.strokeStyle = bc[(i + 2) % 5]; g.lineWidth = 8; g.beginPath(); g.ellipse(x, 140 + i * 22, 36, 10, 0, 0, TAU); g.stroke(); }
  } else {
    g.fillStyle = "#4f8a3a"; g.beginPath(); g.moveTo(230, 270); g.bezierCurveTo(90, 200, 120, 70, 230, 110); g.bezierCurveTo(340, 70, 370, 200, 230, 270); g.fill(); g.stroke();
    g.strokeStyle = "#2f5a24"; g.lineWidth = 4; g.beginPath(); g.moveTo(230, 266); g.lineTo(230, 118);
    for (const k of [0, 1, 2]) { const y = 230 - k * 38; g.moveTo(230, y); g.lineTo(190 - k * 4, y - 30); g.moveTo(230, y); g.lineTo(270 + k * 4, y - 30); }
    g.stroke();
    g.fillStyle = "#c99a45"; rr(g, 340, 200, 100, 60, 10); g.fill(); g.strokeStyle = "#3a2418"; g.stroke();
  }
  grime(g, r, 512, 320, 24, 0.09);
});
const jasmineTex = () => ctex("lane_jasmine", 128, 64, (g, r) => {
  g.fillStyle = "#3d6a33"; g.fillRect(0, 0, 128, 64);
  for (let i = 0; i < 80; i++) {
    const x = r() * 128, y = r() * 64, s = 3 + r() * 3.5;
    g.fillStyle = r() < 0.85 ? "#fbf8ee" : "#f1e2a8";
    for (let k = 0; k < 5; k++) { const a = (k / 5) * TAU; g.beginPath(); g.ellipse(x + Math.cos(a) * s * 0.55, y + Math.sin(a) * s * 0.55, s * 0.5, s * 0.3, a, 0, TAU); g.fill(); }
  }
});
const silkTex = () => ctex("lane_silk", 256, 512, (g, r) => {
  g.fillStyle = "#b8406a"; g.fillRect(0, 0, 256, 512);
  for (let i = 0; i < 7; i++) {
    const x = r() * 256, gr = g.createLinearGradient(x - 24, 0, x + 24, 0);
    gr.addColorStop(0, "rgba(255,210,230,0)"); gr.addColorStop(0.5, "rgba(255,210,230,0.22)"); gr.addColorStop(1, "rgba(255,210,230,0)");
    g.fillStyle = gr; g.fillRect(x - 24, 0, 48, 512);
  }
  g.fillStyle = "#e4b84c"; g.fillRect(0, 470, 256, 42); g.fillRect(0, 0, 256, 10); g.fillRect(0, 0, 12, 512); g.fillRect(244, 0, 12, 512);
  for (let y = 30; y < 450; y += 40) for (let x = (y / 40) % 2 ? 30 : 60; x < 240; x += 60) { g.beginPath(); g.arc(x, y, 4, 0, TAU); g.fill(); }
});
export const sariTex = (body: string, border: string, buti = "#e7c25a") => ctex(`lane_sari_${body}_${border}`, 256, 512, (g, r) => {
  g.fillStyle = body; g.fillRect(0, 0, 256, 512);
  for (let y = 20; y < 420; y += 34) for (let x = (y / 34) % 2 ? 16 : 34; x < 256; x += 38) { g.fillStyle = buti; g.beginPath(); g.arc(x, y, 3.2, 0, TAU); g.fill(); }
  g.fillStyle = border; g.fillRect(0, 440, 256, 72); g.fillRect(0, 0, 12, 512); g.fillRect(244, 0, 12, 512);
  g.fillStyle = buti; g.fillRect(0, 452, 256, 6); g.fillRect(0, 494, 256, 4);
  for (let x = 8; x < 256; x += 18) { g.beginPath(); g.moveTo(x, 470); g.lineTo(x + 7, 482); g.lineTo(x + 14, 470); g.fill(); }
  for (let i = 0; i < 5; i++) {
    const x = r() * 256, gr = g.createLinearGradient(x - 20, 0, x + 20, 0);
    gr.addColorStop(0, "rgba(0,0,0,0)"); gr.addColorStop(0.5, "rgba(0,0,0,0.12)"); gr.addColorStop(1, "rgba(0,0,0,0)");
    g.fillStyle = gr; g.fillRect(x - 20, 0, 40, 512);
  }
});
const chickTex = () => ctex("lane_chick", 256, 512, (g, r) => {
  g.fillStyle = "#5a4630"; g.fillRect(0, 0, 256, 512);
  for (let y = 0; y < 512; y += 6) { g.fillStyle = `rgb(${Math.round(196 + r() * 20)},${Math.round(164 + r() * 18)},${Math.round(104 + r() * 14)})`; g.fillRect(0, y, 256, 4); }
  g.fillStyle = "#7a2e24"; for (const x of [44, 128, 212]) g.fillRect(x - 2, 0, 4, 512);
  g.fillStyle = "#8c3228"; g.fillRect(0, 0, 14, 512); g.fillRect(242, 0, 14, 512); g.fillRect(0, 0, 256, 14);
});
const shelfTex = (kind: Goods) => ctex("lane_shelf_" + kind, 512, 512, (g, r) => {
  g.fillStyle = "#3b2b20"; g.fillRect(0, 0, 512, 512);
  for (const y of [170, 320, 460]) {
    let x = 12;
    while (x < 492) {
      const w = 36 + r() * 46;
      if (kind === "brass") lotaDraw(g, x + w / 2, y, 0.7 + r() * 0.5, pick(r, ["#b08a3e", "#a87a3a", "#9a6e34"]));
      else if (kind === "grain") {
        g.fillStyle = pick(r, ["#8f7a52", "#9a8458"]); rr(g, x, y - 70, w, 70, 14); g.fill();
        g.fillStyle = pick(r, ["#d2b25a", "#c07a3a", "#e0cf9a", "#8a4a2a"]); g.beginPath(); g.ellipse(x + w / 2, y - 68, w / 2 - 4, 9, 0, 0, TAU); g.fill();
      } else if (kind === "cloth") {
        for (let k = 0; k < 4; k++) { g.fillStyle = pick(r, ["#a8325a", "#2f5f86", "#c9952e", "#4f7a3b", "#6b2f5f", "#d0c0a0"]); g.fillRect(x, y - 24 - k * 24, w, 22); }
      } else {
        g.fillStyle = pick(r, ["#5d6e5a", "#7a5a3a", "#3f5f6f", "#b08a3e"]); g.fillRect(x + 4, y - 64, w - 8, 64);
        g.fillStyle = "rgba(255,240,210,0.18)"; g.fillRect(x + 6, y - 60, 6, 56);
      }
      x += w + 8;
    }
    g.fillStyle = "#6b4a30"; g.fillRect(0, y, 512, 14); g.fillStyle = "rgba(0,0,0,0.4)"; g.fillRect(0, y + 14, 512, 10);
  }
  const gr = g.createLinearGradient(0, 0, 0, 512); gr.addColorStop(0, "rgba(10,5,0,0.5)"); gr.addColorStop(1, "rgba(10,5,0,0.1)");
  g.fillStyle = gr; g.fillRect(0, 0, 512, 512);
});
const roomTex = () => ctex("lane_room", 512, 512, (g) => {
  g.fillStyle = "#c29a92"; g.fillRect(0, 0, 512, 512);
  g.fillStyle = "#93605a"; g.fillRect(0, 300, 512, 212); g.fillStyle = "#e0c070"; g.fillRect(0, 296, 512, 6);
  g.fillStyle = "#5e3d3a"; g.beginPath(); g.moveTo(52, 250); g.lineTo(52, 170); g.quadraticCurveTo(92, 120, 132, 170); g.lineTo(132, 250); g.closePath(); g.fill();
  g.fillStyle = "#c99a45"; g.beginPath(); g.ellipse(92, 238, 18, 7, 0, 0, TAU); g.fill(); g.fillRect(88, 214, 8, 24);
  g.fillStyle = "#7e2436"; g.fillRect(190, 50, 150, 210); g.strokeStyle = "#d9b050"; g.lineWidth = 8; g.strokeRect(198, 58, 134, 194);
  g.fillStyle = "#d9b050"; g.beginPath(); g.arc(265, 150, 34, 0, TAU); g.fill(); g.fillStyle = "#7e2436"; g.beginPath(); g.arc(265, 150, 22, 0, TAU); g.fill();
  g.fillStyle = "#c9a04a"; g.beginPath(); g.ellipse(420, 150, 46, 62, 0, 0, TAU); g.fill(); g.fillStyle = "#8f9aa4"; g.beginPath(); g.ellipse(420, 150, 36, 52, 0, 0, TAU); g.fill();
  g.fillStyle = "#7a4a26"; g.beginPath(); g.arc(452, 410, 44, 0, TAU); g.fill(); g.fillRect(444, 230, 16, 160); g.fillStyle = "#e8d9b8"; g.fillRect(447, 226, 10, 12);
  g.fillStyle = "#5a3a26"; g.fillRect(300, 380, 44, 56); g.fillStyle = "#9a7a4a"; g.beginPath(); g.ellipse(368, 410, 28, 26, 0, 0, TAU); g.fill();
  g.fillStyle = "#2a2a2a"; g.beginPath(); g.ellipse(322, 380, 20, 6, 0, 0, TAU); g.fill();
  const gr = g.createRadialGradient(256, 220, 60, 256, 256, 380); gr.addColorStop(0, "rgba(0,0,0,0)"); gr.addColorStop(1, "rgba(30,10,10,0.45)");
  g.fillStyle = gr; g.fillRect(0, 0, 512, 512);
});
const rugTex = () => ctex("lane_rug", 256, 256, (g) => {
  g.fillStyle = "#2c3a6a"; g.fillRect(0, 0, 256, 256); g.fillStyle = "#9a2a2c"; g.fillRect(22, 22, 212, 212);
  g.strokeStyle = "#e0b850"; g.lineWidth = 4; g.strokeRect(30, 30, 196, 196);
  g.fillStyle = "#2c3a6a"; g.beginPath(); g.moveTo(128, 64); g.lineTo(192, 128); g.lineTo(128, 192); g.lineTo(64, 128); g.closePath(); g.fill();
  g.fillStyle = "#e0b850"; g.beginPath(); g.arc(128, 128, 18, 0, TAU); g.fill();
});
const carvedTex = () => ctex("lane_carved", 512, 128, (g) => {
  g.fillStyle = "#74462a"; g.fillRect(0, 0, 512, 128);
  g.strokeStyle = "rgba(35,18,8,0.8)"; g.lineWidth = 5; g.strokeRect(6, 6, 500, 116);
  g.lineWidth = 4; g.beginPath();
  for (let x = 0; x <= 512; x += 4) { const y = 64 + Math.sin((x / 512) * TAU * 4) * 26; if (x === 0) g.moveTo(x, y); else g.lineTo(x, y); }
  g.stroke();
  for (let i = 0; i < 8; i++) {
    const cx = 32 + i * 64, cy = 64 - Math.sin(((cx) / 512) * TAU * 4) * 14;
    for (let k = 0; k < 6; k++) { const a = (k / 6) * TAU; g.beginPath(); g.ellipse(cx + Math.cos(a) * 11, cy + Math.sin(a) * 10, 9, 4, a, 0, TAU); g.stroke(); }
  }
  g.strokeStyle = "rgba(255,220,170,0.22)"; g.lineWidth = 2; g.strokeRect(12, 12, 488, 104);
});
const awnTex = (a: string, c: string) => ctex(`lane_awn_${a}_${c}`, 256, 256, (g, r) => {
  g.fillStyle = a; g.fillRect(0, 0, 256, 256);
  g.fillStyle = c; for (let x = 0; x < 256; x += 64) g.fillRect(x + 8, 0, 26, 256);
  grime(g, r, 256, 256, 18, 0.1);
});
const burlapTex = () => ctex("lane_burlap", 128, 128, (g, r) => {
  g.fillStyle = "#b39a6c"; g.fillRect(0, 0, 128, 128);
  for (let i = 0; i < 128; i += 4) { g.fillStyle = "rgba(90,70,40,0.25)"; g.fillRect(i, 0, 2, 128); g.fillRect(0, i, 128, 2); }
  grime(g, r, 128, 128, 10, 0.15);
});
const mattingTex = () => ctex("lane_matting", 256, 256, (g) => {
  g.fillStyle = "#b8955a"; g.fillRect(0, 0, 256, 256);
  for (let y = 0; y < 256; y += 16) for (let x = 0; x < 256; x += 16) { g.fillStyle = (x + y) % 32 ? "rgba(90,60,30,0.3)" : "rgba(255,230,180,0.18)"; g.fillRect(x, y, 16, 8); }
});
const clockTex = () => ctex("lane_clock", 256, 256, (g) => {
  g.fillStyle = "#c8bfac"; g.fillRect(0, 0, 256, 256);
  g.fillStyle = "#f1ead8"; g.beginPath(); g.arc(128, 128, 120, 0, TAU); g.fill(); g.strokeStyle = "#3a3430"; g.lineWidth = 10; g.stroke();
  for (let k = 0; k < 12; k++) { const a = (k / 12) * TAU; g.lineWidth = k % 3 ? 5 : 9; g.beginPath(); g.moveTo(128 + Math.cos(a) * 92, 128 + Math.sin(a) * 92); g.lineTo(128 + Math.cos(a) * 110, 128 + Math.sin(a) * 110); g.stroke(); }
  g.lineWidth = 9; g.beginPath(); g.moveTo(128, 128); g.lineTo(128, 52); g.moveTo(128, 128); g.lineTo(184, 150); g.stroke();
});

// ---------------- materials (lam caches by key) ----------------
export const MAT = {
  wall: (c: string) => plasterMat("lane_" + c, c, 0.8),
  wallD: (c: string) => lam("lane_wallD" + c, () => ({ map: plasterTex("lane_" + c, c, 0.8), side: THREE.DoubleSide }), SURF.plaster),
  trim: () => plasterMat("lane_trim", "#efe7d8", 0.5),
  wood: () => lam("lane_teak", () => ({ map: woodTex("lane_teak", "#7a4a2c") }), SURF.wood),
  woodD: () => lam("lane_teakD", () => ({ map: woodTex("lane_teakD", "#55331f") }), SURF.wood),
  shut: (c: string) => lam("lane_shut" + c, () => ({ map: shutterTex("lane" + c, c) }), SURF.paint),
  jali: () => lam("lane_jali", () => ({ map: jaliTex("lane", "#6e4428", "#22150f") }), SURF.wood),
  dark: () => flatMat("#2b211d"),
  stone: () => lam("lane_stone", () => ({ map: slabTex("lane_plinth", ["#a99d88", "#a0947f", "#b3a792", "#998d79"], "#7a6f5d", 1.2) }), SURF.stone),
  road: () => lam("lane_road", () => ({ map: slabTex("lane_road", ["#b0a48d", "#a69a84", "#b8ac96", "#a0947e"], "#7d725f", 0.7) }), SURF.stone),
  chowk: () => lam("lane_chowkF", () => ({ map: slabTex("lane_chowk", ["#b9ab92", "#ae9f86", "#c2b49b", "#a89a82"], "#857862", 0.9) }), SURF.stone),
  roof: (c: string) => tileRoofMat(c),
  iron: () => lam("lane_iron", () => ({ color: "#3a393b" }), SURF.iron),
  brass: () => lam("lane_brass", () => ({ color: "#c99a45" }), SURF.brass),
  clay: () => lam("lane_clay", () => ({ color: "#b8693e" }), SURF.plaster),
  leaf: () => lam("lane_leaf", () => ({ color: "#5d8a3a" }), SURF.foliage),
  rope: () => lam("lane_rope", () => ({ color: "#d8cbb0" }), SURF.cloth),
  water: () => lam("lane_water", () => ({ color: "#5f7a74" }), SURF.glazed),
  cotton: () => lam("lane_cotton", () => ({ color: "#efe6d6" }), SURF.cloth),
  cloth: (key: string, map: () => THREE.Texture) => lam("lane_cloth" + key, () => ({ map: map(), side: THREE.DoubleSide }), SURF.cloth),
  pic: (k: Pic) => lam("lane_pic" + k, () => ({ map: pictureTex(k) }), SURF.paint),
  chick: () => lam("lane_chick", () => ({ map: chickTex(), side: THREE.DoubleSide }), SURF.wood),
  shelf: (k: Goods) => lam("lane_shelf" + k, () => ({ map: shelfTex(k) }), SURF.wood),
  awn: (a: string, c: string) => lam(`lane_awn${a}${c}`, () => ({ map: awnTex(a, c), side: THREE.DoubleSide }), SURF.cloth),
  door: (k: number) => { const c = ["#6e3f22", "#4f6f5c", "#7a4526", "#5e4a3a"][k % 4]; return lam("lane_door" + c, () => ({ map: doorTex("lane" + c, c, { leaves: 2 }) }), SURF.wood); },
  burlap: () => lam("lane_burlap", () => ({ map: burlapTex() }), SURF.cloth),
};

// ---------------- geometry helpers ----------------
const gc = new Map<string, THREE.BufferGeometry>();
const cg = (k: string, mk: () => THREE.BufferGeometry) => { let g = gc.get(k); if (!g) { g = mk(); gc.set(k, g); } return g; };
/** world matrix: position, yaw, scale */
export const at = (x: number, y: number, z: number, ry = 0, s: number | V3 = 1) =>
  new THREE.Matrix4().compose(V(x, y, z), new THREE.Quaternion().setFromAxisAngle(V(0, 1, 0), ry), Array.isArray(s) ? V(s[0], s[1], s[2]) : V(s, s, s));
/** frame-local matrix with an euler rotation */
const fm = (f: Frame, x: number, y: number, z: number, rx: number, ry: number, rz: number, s: V3 = [1, 1, 1]) =>
  f.m.clone().multiply(new THREE.Matrix4().compose(V(x, y, z), new THREE.Quaternion().setFromEuler(new THREE.Euler(rx, ry, rz)), V(s[0], s[1], s[2])));
/** world axis box (any corner order) */
export const box = (b: Batch, m: THREE.Material, x0: number, y0: number, z0: number, x1: number, y1: number, z1: number, tile = 0, bottom = false) =>
  b.add(boxGeo(V(Math.min(x0, x1), Math.min(y0, y1), Math.min(z0, z1)), V(Math.max(x0, x1), Math.max(y0, y1), Math.max(z0, z1)), tile, bottom), m);
const leafGeo = (w: number, h: number, dir: 1 | -1) =>
  cg(`leaf${w.toFixed(3)}_${h.toFixed(3)}_${dir}`, () => boxGeo(V(dir > 0 ? 0 : -w, 0, -0.016), V(dir > 0 ? w : 0, h, 0.016), 0));
const lotaGeo = () => latheGeo("lane_lota", [[0, 0], [0.07, 0], [0.11, 0.04], [0.12, 0.09], [0.1, 0.14], [0.05, 0.17], [0.045, 0.2], [0.065, 0.22], [0.06, 0.23], [0, 0.23]], 14);
const matkaGeo = () => latheGeo("lane_matka", [[0, 0], [0.1, 0], [0.2, 0.08], [0.24, 0.2], [0.2, 0.33], [0.11, 0.4], [0.1, 0.44], [0.13, 0.46], [0.11, 0.47], [0, 0.47]], 16);
const ppotGeo = () => latheGeo("lane_ppot", [[0, 0], [0.08, 0], [0.11, 0.14], [0.125, 0.16], [0, 0.16]], 10);
const sackGeo = () => latheGeo("lane_sack", [[0, 0], [0.19, 0], [0.23, 0.12], [0.24, 0.3], [0.22, 0.42], [0.25, 0.46], [0.27, 0.5], [0.22, 0.5]], 12);
const grainGeo = () => cg("lane_grain", () => new THREE.SphereGeometry(0.215, 12, 5, 0, TAU, 0, PI / 2).scale(1, 0.32, 1));
const bushGeo = () => cg("lane_bush", () => new THREE.IcosahedronGeometry(0.15, 1).scale(1, 0.8, 1));
const mariGeo = () => cg("lane_mari", () => new THREE.IcosahedronGeometry(0.045, 1));

// ---------------- small props ----------------
const potPlant = (f: Frame, x: number, y: number, z: number) => {
  f.geo(ppotGeo(), MAT.clay(), x, y, z);
  f.geo(bushGeo(), MAT.leaf(), x, y + 0.24, z);
};
const goods = (f: Frame, kind: Goods, x: number, y: number, z: number, r: Rn) => {
  if (kind === "grain") {
    f.geo(sackGeo(), MAT.burlap(), x, y, z, r() * 3, 1 + 0.1 * r(), 0.9 + 0.2 * r(), 1);
    const c = pick(r, ["#e0c25a", "#c8792e", "#efe2b8", "#9a4a2a"]);
    f.geo(grainGeo(), lam("lane_grain" + c, () => ({ color: c }), SURF.cloth), x, y + 0.47, z);
  } else if (kind === "cloth") {
    for (let k = 0; k < 4; k++) {
      const c = pick(r, ["#a8325a", "#2f5f86", "#c9952e", "#4f7a3b", "#6b2f5f", "#e8dcc0"]);
      f.ub(lam("lane_bolt" + c, () => ({ color: c }), SURF.cloth), x - 0.26, y + k * 0.1, z - 0.18, x + 0.26, y + k * 0.1 + 0.09, z + 0.18);
    }
  } else {
    const m = MAT.brass();
    f.geo(lotaGeo(), m, x - 0.14, y, z, 0, 1.3); f.geo(lotaGeo(), m, x + 0.12, y, z + 0.05, 0, 1.1); f.geo(lotaGeo(), m, x, y + 0.3, z, 0, 0.9);
    f.ub(MAT.woodD(), x - 0.3, y, z - 0.15, x + 0.3, y + 0.04, z + 0.2);
  }
};
const planeG = (w: number, h: number) => new THREE.PlaneGeometry(w, h);
const rollGeo = (w: number) => cg("lane_roll" + w.toFixed(2), () => new THREE.CylinderGeometry(0.06, 0.06, w, 10).rotateZ(PI / 2));
const boardGeo = () => cg("lane_board", () => boxGeo(V(-0.32, -0.2, -0.025), V(0.32, 0.2, 0.025), 0));

// ---------------- openings ----------------
/** a pair of shutter leaves hinged on the jambs of hole h, open by angle a (rad, 0 = shut), static */
const leaves = (f: Frame, h: Hole, m: THREE.Material, a: number, z = 0.06) => {
  const lw = h.w / 2 + 0.02, hh = h.h - (h.arch ?? 0) + 0.02;
  f.geo(leafGeo(lw, hh, 1), m, h.x - h.w / 2 - 0.02, h.y - 0.01, z, -a);
  f.geo(leafGeo(lw, hh, -1), m, h.x + h.w / 2 + 0.02, h.y - 0.01, z, a);
};
const win = (f: Frame, h: Hole, wall: THREE.Material, sh: THREE.Material, o: { a?: number; pot?: boolean } = {}) => {
  opening(f, h, { reveal: wall, fill: MAT.dark(), trim: MAT.trim(), sill: MAT.trim() }, 0.28, 0.09, 0.04);
  const n = Math.max(3, Math.round(h.w / 0.16)), top = h.y + h.h - (h.arch ?? 0) * 0.4;
  for (let k = 1; k < n; k++) { const x = h.x - h.w / 2 + (k * h.w) / n; f.ub(MAT.iron(), x - 0.011, h.y, -0.15, x + 0.011, top, -0.128); }
  leaves(f, h, sh, o.a ?? 2.75, 0.062);
  if (o.pot) potPlant(f, h.x + 0.12, h.y - 0.09 + 0.08, 0.07);
};
const doorway = (f: Frame, h: Hole, wall: THREE.Material, k: number) => {
  opening(f, h, { reveal: wall, fill: MAT.door(k), trim: MAT.wood() }, 0.22, 0.12, 0.06, true);
  f.box(MAT.stone(), h.x - h.w / 2 - 0.15, 0, 0.06, h.x + h.w / 2 + 0.15, 0.3, 0.34, 1);
  f.box(MAT.stone(), h.x - h.w / 2 - 0.25, 0, 0.34, h.x + h.w / 2 + 0.25, 0.15, 0.62, 1);
};
/** the awning cloth sloping from the wall (y yA) out to lz D, `drop` lower, with a little sag */
const awnGeo = (W: number, D: number, drop: number) => {
  const g = new THREE.PlaneGeometry(W, 1, 8, 5), p = g.attributes.position as THREE.BufferAttribute;
  for (let i = 0; i < p.count; i++) {
    const x = p.getX(i), t = 0.5 - p.getY(i), s = 0.05 * Math.sin(PI * t) * (0.6 + 0.4 * Math.cos((x / W) * TAU * 2));
    p.setXYZ(i, x, -drop * t - s, 0.02 + D * t);
  }
  g.computeVertexNormals();
  return g;
};
export type Ground = { k: "door" | "win" | "shop"; x: number; w?: number; h?: number; pic?: Pic; fascia?: boolean; blade?: 1 | -1; goods?: Goods; awn?: [string, string] };
const shop = (f: Frame, h: Hole, q: Ground, near: 1 | -1, seed: number) => {
  const wood = MAT.wood(), r = rng(seed + 7);
  opening(f, h, { reveal: wood, fill: MAT.shelf(q.goods ?? "brass"), trim: wood }, 0.9, 0.14, 0.06, true);
  const xa = h.x - h.w / 2 - 0.1, xb = h.x + h.w / 2 + 0.1;
  f.box(MAT.stone(), xa, 0, 0, xb, 0.48, 0.7, 1);
  f.ub(wood, xa - 0.02, 0.48, -0.02, xb + 0.02, 0.55, 0.74);
  const n = Math.max(2, Math.round(h.w / 0.75));
  for (let i = 0; i < n; i++) goods(f, q.goods ?? "brass", h.x - h.w / 2 + 0.35 + (i * (h.w - 0.7)) / (n - 1), 0.55, 0.38, r);
  f.geo(planeG(h.w - 0.1, 0.72), MAT.chick(), h.x, h.y + h.h - 0.41, 0.075);
  f.geo(rollGeo(h.w - 0.06), MAT.chick(), h.x, h.y + h.h - 0.04, 0.08);
  const [ca, cb] = q.awn ?? ["#efe2c4", "#c9873e"], W = h.w + 0.5, yA = h.y + h.h + 0.2, D = 0.95, drop = 0.46;
  f.geo(awnGeo(W, D, drop), MAT.awn(ca, cb), h.x, yA, 0);
  f.geo(clothGeo(W, 0.2, Math.round(W * 3), 0.02, { hem: 0.12, seed }), MAT.awn(ca, cb), h.x, yA - drop + 0.01, D + 0.02);
  for (const s of [-1, 1]) { // bamboo struts from the wall to the front corners (against the facade, above head height)
    const x = h.x + (s * W) / 2 - s * 0.05, L = Math.hypot(D, 0.3 + drop), a = Math.atan2(0.3 + drop, D);
    f.b.add(cg("lane_strut", () => new THREE.CylinderGeometry(0.018, 0.018, 1, 6)), MAT.wood(), fm(f, x, yA + 0.3 - (0.3 + drop) / 2, D / 2, -(PI / 2 - a), 0, 0, [1, L, 1]));
  }
  if (q.pic && q.fascia) f.geo(boardGeo(), MAT.pic(q.pic), h.x, yA - drop + 0.42, D + 0.04, 0, 2.2, 1.15, 1);
  else if (q.pic) {
    const xbld = (q.blade ?? near) > 0 ? xb + 0.12 : xa - 0.12;
    f.ub(MAT.iron(), xbld - 0.02, yA + 0.44, 0, xbld + 0.02, yA + 0.48, 0.95);
    for (const zz of [0.32, 0.84]) f.ub(MAT.iron(), xbld - 0.008, yA + 0.4, zz - 0.008, xbld + 0.008, yA + 0.45, zz + 0.008);
    f.geo(boardGeo(), MAT.pic(q.pic), xbld, yA + 0.2, 0.58, PI / 2);
  }
};

// ---------------- upper storeys ----------------
const balconette = (f: Frame, xa: number, xb: number, y: number, D: number, cloth?: THREE.Material) => {
  const woodD = MAT.woodD(), wood = MAT.wood();
  f.ub(woodD, xa, y - 0.09, 0, xb, y, D + 0.04);
  for (let x = xa + 0.15; x < xb; x += 0.9) f.geo(bracketGeo(D, 0.3, 0.06), woodD, x, y - 0.39, 0, -PI / 2);
  railing(f, wood, xa + 0.03, xb - 0.03, D - 0.02, y, 0.85, 0.13);
  for (const x of [xa, xb]) f.ub(wood, x - 0.03, y, 0, x + 0.03, y + 0.85, D);
  if (cloth) f.geo(clothGeo(0.95, 0.75, 3, 0.04, { seed: xa }), cloth, (xa + xb) / 2 + 0.2, y + 0.88, D + 0.06);
};
/** full-length enclosed timber balcony on carved brackets (Bombay first floor): jali / shutter / open cells */
export const enclosed = (f: Frame, xa: number, xb: number, shut: string, roof: string, r: Rn, y0 = 3.42, P = 0.8, onOpen?: (x: number, y: number, z: number) => void) => {
  const wood = MAT.wood(), woodD = MAT.woodD(), sh = MAT.shut(shut);
  f.ub(woodD, xa - 0.04, y0 - 0.12, 0, xb + 0.04, y0, P + 0.08);
  const nb = Math.max(2, Math.round((xb - xa) / 1.2) + 1);
  for (let i = 0; i < nb; i++) f.geo(bracketGeo(P - 0.02, 0.55, 0.09), woodD, xa + 0.15 + (i * (xb - xa - 0.3)) / (nb - 1), y0 - 0.67, 0, -PI / 2);
  f.ub(wood, xa, y0, P - 0.06, xb, y0 + 0.8, P);
  for (let x = xa + 0.08; x < xb - 0.4; x += 0.5) f.ub(woodD, x + 0.04, y0 + 0.14, P - 0.01, x + 0.42, y0 + 0.66, P + 0.02);
  const yb = y0 + 0.8, yt = y0 + 2.0, n = Math.max(2, Math.round((xb - xa) / 0.68)), cw = (xb - xa) / n;
  for (let i = 0; i <= n; i++) { const x = xa + i * cw; f.ub(wood, x - 0.045, yb, P - 0.07, x + 0.045, yt, P + 0.01); }
  let opened = false;
  for (let i = 0; i < n; i++) {
    const cx = xa + (i + 0.5) * cw, k = r();
    if (k < 0.42) f.ub(MAT.jali(), cx - cw / 2 + 0.04, yb, P - 0.045, cx + cw / 2 - 0.04, yt, P - 0.025);
    else if (k < 0.72 || (opened && !onOpen)) {
      f.ub(sh, cx - cw / 2 + 0.04, yb + 0.02, P - 0.05, cx, yt - 0.02, P - 0.02);
      f.ub(sh, cx, yb + 0.02, P - 0.05, cx + cw / 2 - 0.04, yt - 0.02, P - 0.02);
    } else {
      f.ub(MAT.dark(), cx - cw / 2 + 0.04, yb, P - 0.32, cx + cw / 2 - 0.04, yt, P - 0.3);
      leaves(f, { x: cx, y: yb + 0.02, w: cw - 0.1, h: yt - yb - 0.06 }, sh, 1.75, P - 0.02);
      f.geo(planeG(cw - 0.1, 0.42), MAT.chick(), cx, yt - 0.23, P - 0.06);
      if (onOpen && !opened) onOpen(cx, yb, P - 0.18);
      opened = true;
    }
  }
  f.ub(wood, xa, yt, P - 0.06, xb, yt + 0.42, P);
  for (let x = xa + 0.1; x < xb - 0.05; x += 0.17) f.ub(woodD, x - 0.025, yt - 0.07, P - 0.03, x + 0.025, yt, P + 0.01);
  f.ub(woodD, xa - 0.06, yt + 0.42, -0.02, xb + 0.06, yt + 0.52, P + 0.12);
  for (const x of [xa, xb - 0.06]) f.ub(wood, x, y0, 0, x + 0.06, yt + 0.42, P);
  roofPlane(f, MAT.roof(roof), xa - 0.1, xb + 0.1, P + 0.32, yt + 0.5, 0, yt + 0.86);
};
const eaveRoof = (f: Frame, x0: number, x1: number, eave: number, roof: string) => {
  const wood = MAT.wood(), woodD = MAT.woodD();
  for (let x = x0 + 0.18; x < x1 - 0.05; x += 0.42) f.ub(woodD, x - 0.035, eave - 0.13, -0.02, x + 0.035, eave - 0.03, 0.98);
  f.box(wood, x0 - 0.03, eave - 0.03, 0, x1 + 0.03, eave + 0.01, 1.0, 1, true);
  f.ub(wood, x0 - 0.03, eave - 0.2, 0.96, x1 + 0.03, eave + 0.04, 1.03);
  roofPlane(f, MAT.roof(roof), x0 - 0.03, x1 + 0.03, 1.05, eave + 0.05, -4.2, eave + 1.8);
};
const sideWall = (f: Frame, x: number, eave: number, c: string) => {
  f.box(MAT.wall(c), x - 0.1, 0, -6, x + 0.1, eave, 0, 4);
  const s = new THREE.Shape([new THREE.Vector2(1.05, eave), new THREE.Vector2(-4.2, eave), new THREE.Vector2(-4.2, eave + 1.8)]);
  f.geo(new THREE.ShapeGeometry(s), MAT.wallD(c), x, 0, 0, -PI / 2);
};

// ---------------- the house ----------------
export type HouseOpt = {
  wall: string; shut: string; roof: string; seed: number; near: 1 | -1; storeys?: 2 | 3; ground: Ground[];
  first: "balcony" | "flush" | "balconette"; skip?: [number, number][]; side0?: boolean; side1?: boolean; cloth?: THREE.Material;
  /** first === "balcony": the balcony spans only bal (facade x), flush first-floor windows elsewhere */
  bal?: [number, number];
};
/** a lane house x0..x1 along the facade of frame f: plinth, ground floor (door / window / shop), first floor (enclosed
 *  balcony, flush windows or a balconette), second floor, eave + Mangalore tile roof. `skip`: spans kept free of
 *  upper windows (a jharokha or a bay sits there). */
export const house = (f: Frame, x0: number, x1: number, o: HouseOpt) => {
  const r = rng(o.seed), wall = MAT.wall(o.wall), sh = MAT.shut(o.shut), woodD = MAT.woodD();
  const st = o.storeys ?? 3, eave = st === 3 ? 9.0 + U(r, -0.15, 0.25) : 6.45, holes: Hole[] = [], after: (() => void)[] = [];
  const balS: [number, number][] = o.first === "balcony" && o.bal ? [o.bal] : [];
  const free = (x: number, w: number, sp: [number, number][]) => !sp.some(([a, b]) => x + w / 2 > a - 0.1 && x - w / 2 < b + 0.1);
  const row = (y: number, w: number, h: number, arch: number, sp: [number, number][]) => {
    const L = x1 - x0, n = Math.max(1, Math.floor(L / 1.75)), out: Hole[] = [];
    for (let i = 0; i < n; i++) { const x = x0 + ((i + 0.5) * L) / n; if (free(x, w + 0.9, sp)) out.push({ x, y, w, h, arch }); }
    return out;
  };
  for (const q of o.ground) {
    if (q.k === "door") { const h = { x: q.x, y: 0.45, w: q.w ?? 1.0, h: 2.3 }; holes.push(h); after.push(() => doorway(f, h, wall, o.seed)); }
    else if (q.k === "win") { const h = { x: q.x, y: 1.15, w: q.w ?? 0.85, h: q.h ?? 1.55, arch: 0.22 }; holes.push(h); after.push(() => win(f, h, wall, sh, { pot: r() < 0.6 })); }
    else { const h = { x: q.x, y: 0.45, w: q.w ?? 2.4, h: 2.4 }; holes.push(h); after.push(() => shop(f, h, q, o.near, o.seed)); }
  }
  if (o.first !== "balcony" || o.bal) for (const h of row(3.95, 0.8, 1.6, 0.2, [...(o.skip ?? []), ...balS])) { holes.push(h); after.push(() => win(f, h, wall, sh, { pot: r() < 0.4 })); }
  if (st === 3) for (const h of row(6.8, 0.72, 1.4, 0.18, [])) { holes.push(h); after.push(() => win(f, h, wall, sh)); }
  f.geo(wallGeo(x0, x1, 0.45, eave, holes, 4), wall);
  after.forEach((fn) => fn());
  f.box(MAT.stone(), x0, 0, -0.3, x1, 0.45, 0.08, 1.5);
  for (const y of st === 3 ? [3.4, 6.3] : [3.4]) {
    f.ub(woodD, x0, y - 0.07, -0.02, x1, y + 0.07, 0.1);
    for (let x = x0 + 0.3; x < x1 - 0.1; x += 0.6) f.ub(woodD, x - 0.05, y - 0.05, 0.1, x + 0.05, y + 0.05, 0.18);
  }
  if (o.first === "balcony" && o.bal) enclosed(f, Math.min(...o.bal), Math.max(...o.bal), o.shut, o.roof, r);
  else if (o.first === "balcony") {
    // split the balcony around skipped spans
    let a = x0 + 0.12;
    const spans = [...(o.skip ?? [])].sort((p, q) => p[0] - q[0]);
    for (const [s0, s1] of spans) { if (s0 - 0.15 - a > 1.2) enclosed(f, a, s0 - 0.15, o.shut, o.roof, r); a = Math.max(a, s1 + 0.15); }
    if (x1 - 0.12 - a > 1.2) enclosed(f, a, x1 - 0.12, o.shut, o.roof, r);
  }
  if (o.first === "balconette") balconette(f, x0 + 0.3, x1 - 0.3, 3.47, 0.34, o.cloth);
  if (st === 3 && r() < 0.5) balconette(f, x0 + 0.4, x1 - 0.4, 6.4, 0.26, r() < 0.5 ? o.cloth : undefined);
  eaveRoof(f, x0, x1, eave, o.roof);
  if (o.side0) sideWall(f, x0, eave, o.wall);
  if (o.side1) sideWall(f, x1, eave, o.wall);
};

// ---------------- the six animated windows ----------------
/** a window whose shutter pair the set animates: centre x, sill y, w x h, face z (all face +z, toward `lane`),
 *  the woman's feet-equivalent mark, the window centre point, open angles [left leaf, right leaf] (rad) */
export type Win = { cx: number; y: number; w: number; h: number; z: number; mark: V3; pt: V3; open: [number, number] };
export const bayWin = (s: 1 | -1, zf: number): Win => ({
  cx: s * 1.36, y: 1.35, w: 0.5, h: 1.0, z: zf + 0.045, mark: [s * 1.36, 0.45, zf - 0.28], pt: [s * 1.36, 1.85, zf],
  open: s > 0 ? [1.85, 2.75] : [2.75, 1.85],
});
export const jharWin = (s: 1 | -1, zf: number): Win => ({
  cx: s * 1.5, y: 4.25, w: 0.56, h: 1.05, z: zf + 0.035, mark: [s * 1.5, 3.3, zf - 0.3], pt: [s * 1.5, 4.78, zf], open: [1.85, 1.85],
});
/** a ground-floor bay projecting from a lane facade (s = +1: right side, facade x 1.9; -1: left), +z end face at zf */
export const groundBay = (b: Batch, s: 1 | -1, zf: number, len: number, wallC: string, roofC: string) => {
  const wall = MAT.wall(wallC), xi = s * 1.05, xo = s * 1.9, xA = Math.min(xi, xo), xB = Math.max(xi, xo), za = zf - len, w = bayWin(s, zf);
  box(b, MAT.stone(), xi - s * 0.05, 0, za - 0.02, xo, 0.45, zf + 0.05, 1.5);
  const fe = new Frame(b, 0, 0, zf, 0), hole: Hole = { x: w.cx, y: w.y, w: w.w, h: w.h };
  fe.geo(wallGeo(xA, xB, 0.45, 2.78, [hole], 4), wall);
  opening(fe, hole, { reveal: wall, fill: MAT.dark(), trim: MAT.wood(), sill: MAT.trim() }, 0.55, 0.05, 0.035);
  new Frame(b, 0, 0, za, PI).geo(wallGeo(-xB, -xA, 0.45, 2.78, [], 4), wall);
  const ff = new Frame(b, xi, 0, zf - len / 2, s > 0 ? -PI / 2 : PI / 2), h2: Hole = { x: 0, y: 1.35, w: 0.46, h: 0.78 };
  ff.geo(wallGeo(-len / 2, len / 2, 0.45, 2.78, [h2], 4), wall);
  opening(ff, h2, { reveal: wall, fill: MAT.jali(), trim: MAT.wood(), sill: MAT.trim() }, 0.12, 0.05, 0.04);
  box(b, MAT.woodD(), xi - s * 0.07, 2.78, za - 0.07, xo, 2.9, zf + 0.07);
  roofPlane(ff, MAT.roof(roofC), -len / 2 - 0.12, len / 2 + 0.12, 0.22, 2.9, -0.85, 3.24);
  return w;
};
/** a first-floor jharokha (enclosed timber window box on two carved brackets), +z end face at zf with the animated window */
export const jharokha = (b: Batch, s: 1 | -1, zf: number, len: number, roofC: string) => {
  const wood = MAT.wood(), woodD = MAT.woodD(), xi = s * 1.1, xo = s * 1.9, xA = Math.min(xi, xo), xB = Math.max(xi, xo), za = zf - len, w = jharWin(s, zf);
  const y0 = 3.3, yb = 4.18, yt = 5.38, fF = new Frame(b, xo, 0, 0, s > 0 ? -PI / 2 : PI / 2);
  for (const z of [zf - 0.18, za + 0.18]) fF.geo(bracketGeo(0.78, 0.62, 0.1), woodD, s * z, y0 - 0.72, 0, -PI / 2);
  box(b, woodD, xi - s * 0.04, y0 - 0.1, za - 0.04, xo, y0, zf + 0.04);
  box(b, wood, xi, y0, za, xi + s * 0.06, yb, zf);
  box(b, wood, xi, y0, zf - 0.06, xo, yb, zf);
  for (const k of [0.12, 0.47]) box(b, woodD, xi + s * k, y0 + 0.14, zf, xi + s * (k + 0.28), yb - 0.14, zf + 0.02);
  for (const k of [0, 0.5, 1]) { const z = za + 0.05 + k * (len - 0.1); box(b, wood, xi - s * 0.01, yb, z - 0.045, xi + s * 0.07, yt, z + 0.045); }
  for (const k of [0, 1]) { const z0 = za + 0.09 + (k * (len - 0.1)) / 2; box(b, MAT.jali(), xi + s * 0.015, yb, z0, xi + s * 0.035, yt, z0 + (len - 0.1) / 2 - 0.08); }
  const fe = new Frame(b, 0, 0, zf, 0), hole: Hole = { x: w.cx, y: w.y, w: w.w, h: w.h };
  fe.geo(wallGeo(xA, xB, yb, yt, [hole], 1), wood);
  opening(fe, hole, { reveal: wood, fill: MAT.dark(), trim: woodD }, 0.45, 0.05, 0.03);
  box(b, wood, xo - s * 0.06, yb, zf - 0.08, xo, yt, zf + 0.01);
  box(b, wood, xi, y0, za, xo, yt + 0.4, za + 0.05);
  box(b, wood, xi, yt, za, xi + s * 0.06, yt + 0.4, zf);
  box(b, wood, xi, yt, zf - 0.06, xo, yt + 0.4, zf);
  for (let z = za + 0.08; z < zf - 0.02; z += 0.16) box(b, woodD, xi - s * 0.012, yt - 0.06, z - 0.022, xi + s * 0.02, yt, z + 0.022);
  for (let x = 0.1; x < 0.78; x += 0.16) box(b, woodD, xi + s * x - 0.022, yt - 0.06, zf - 0.02, xi + s * x + 0.022, yt, zf + 0.012);
  box(b, woodD, xi - s * 0.1, yt + 0.4, za - 0.1, xo, yt + 0.5, zf + 0.1);
  roofPlane(fF, MAT.roof(roofC), Math.min(s * (za - 0.16), s * (zf + 0.16)), Math.max(s * (za - 0.16), s * (zf + 0.16)), 1.1, yt + 0.48, 0, 6.25);
  return w;
};
const slam = (t: number, T: number, dur: number) => {
  if (t <= T - dur) return 0;
  if (t < T) { const u = (t - T + dur) / dur; return u * u; }
  const k = t - T;
  if (k < 0.16) return 1 - 0.07 * Math.sin((PI * k) / 0.16);
  if (k < 0.27) return 1 - 0.018 * Math.sin((PI * (k - 0.16)) / 0.11);
  return 1;
};
const pivot = (root: THREE.Object3D, g: THREE.BufferGeometry, m: THREE.Material, x: number, y: number, z: number) => {
  const p = new THREE.Group(); p.position.set(x, y, z);
  const mesh = new THREE.Mesh(g, m); mesh.castShadow = true; mesh.receiveShadow = true;
  p.add(mesh); root.add(p);
  return p;
};
/** the animated shutter pair of window w: set(t, T) closes it at story time T (an accelerating pull, a small bounce) */
export const shutterPair = (root: THREE.Object3D, w: Win, m: THREE.Material) => {
  const lw = w.w / 2 + 0.025, hh = w.h + 0.03;
  const L = pivot(root, leafGeo(lw, hh, 1), m, w.cx - w.w / 2 - 0.025, w.y - 0.015, w.z);
  const R = pivot(root, leafGeo(lw, hh, -1), m, w.cx + w.w / 2 + 0.025, w.y - 0.015, w.z);
  return { set: (t: number, T: number) => { L.rotation.y = -w.open[0] * (1 - slam(t, T, 0.3)); R.rotation.y = w.open[1] * (1 - slam(t, T + 0.06, 0.3)); } };
};

// ---------------- the dancers' house (closes the lane behind the `lane` lens; front at z 5.4, facing -z) ----------------
export const DANCE = { z: 5.4, door: { x0: -2.1, x1: -0.5, y: 0.8, h: 2.45 } };
export const dancersHouse = (b: Batch, root: THREE.Object3D) => {
  const f = new Frame(b, 0, 0, DANCE.z, PI);   // local x = -world x, local +z = world -z (toward the lane)
  const c = "#e8cfc8", wall = MAT.wall(c), sh = MAT.shut("#4f7a6b"), wood = MAT.wood(), woodD = MAT.woodD(), r = rng(51);
  const D: Hole = { x: 1.3, y: 0.75, w: 1.6, h: 2.5 };
  const wins: Hole[] = [-1.15, 3.75, 5.2].map((x) => ({ x, y: 1.55, w: 0.82, h: 1.6, arch: 0.3 }));
  const up1: Hole[] = [-1.25, 3.9, 5.25].map((x) => ({ x, y: 4.65, w: 0.78, h: 1.55, arch: 0.22 }));
  const up2: Hole[] = [-1.2, 0.3, 1.8, 3.3, 4.8].map((x) => ({ x, y: 7.35, w: 0.72, h: 1.4, arch: 0.18 }));
  f.geo(wallGeo(-1.9, 6.0, 0.75, 9.6, [D, ...wins, ...up1, ...up2], 4), wall);
  f.box(MAT.stone(), 3.6, 0, -0.25, 6.0, 0.75, 0.08, 1.5);
  // the otla (raised plinth) and two steps (outside the orbit circle, z >= 3.6)
  f.box(MAT.stone(), -1.9, 0, -0.05, 3.6, 0.75, 1.3, 1.5);
  f.ub(MAT.stone(), -1.9, 0.72, 0, 3.6, 0.8, 1.36);
  f.box(MAT.stone(), 0.2, 0, 1.3, 2.4, 0.5, 1.55, 1);
  f.box(MAT.stone(), 0.2, 0, 1.55, 2.4, 0.25, 1.8, 1);
  // the doorway: deep reveal, carved teak frame and moulding, threshold, carved lintel board
  f.geo(revealGeo(D, 0.32), MAT.wall("#c9aaa2"));
  f.geo(trimGeo(D, 0.18, 0.08, 0), wood);
  f.geo(trimGeo({ x: D.x, y: D.y, w: D.w + 0.36, h: D.h + 0.18 }, 0.07, 0.13, 0), woodD);
  f.ub(MAT.stone(), D.x - D.w / 2, 0.74, -0.32, D.x + D.w / 2, 0.8, 0.06);
  f.ub(lam("lane_carved", () => ({ map: carvedTex() }), SURF.wood), D.x - 1.0, 3.5, 0, D.x + 1.0, 3.9, 0.14);
  f.ub(woodD, D.x - 1.1, 3.9, -0.02, D.x + 1.1, 3.99, 0.22);
  // the room inside (dim: ambient only), seen through the open door
  const inner = lam("lane_inner", () => ({ color: "#a98884" }), SURF.plaster);
  f.geo(planeG(3.3, 2.75), lam("lane_room", () => ({ map: roomTex() }), SURF.plaster), 1.25, 0.75 + 1.375, -2.0);
  f.geo(planeG(3.3, 1.7).rotateX(-PI / 2), lam("lane_rug", () => ({ map: rugTex() }), SURF.cloth), 1.25, 0.752, -1.15);
  f.geo(planeG(1.7, 2.75), inner, -0.4, 2.125, -1.15, PI / 2);
  f.geo(planeG(1.7, 2.75), inner, 2.9, 2.125, -1.15, -PI / 2);
  f.geo(planeG(3.3, 1.7).rotateX(PI / 2), inner, 1.25, 3.5, -1.15);
  f.ub(MAT.cotton(), 0.0, 0.75, -1.95, 2.6, 0.92, -1.45);
  const silk = MAT.cloth("silk", silkTex);
  for (const x of [0.3, 2.3]) f.b.add(cg("lane_bolster", () => new THREE.CylinderGeometry(0.1, 0.1, 0.42, 12)), silk, fm(f, x, 1.03, -1.72, PI / 2, 0, 0));
  // the door leaves (animated): hinged at the jambs, at the inner end of the reveal, swinging into the room
  const leafM = lam("lane_dleaf", () => ({ map: doorTex("lane_dancers", "#6e3f22", { leaves: 1 }) }), SURF.wood);
  const { x0, x1, y, h } = DANCE.door, lw = (x1 - x0) / 2, zp = DANCE.z + 0.27;
  const L = pivot(root, cg("lane_dlL", () => boxGeo(V(0, 0, -0.03), V(lw, h, 0.03), 0)), leafM, x0, y, zp);
  const R = pivot(root, cg("lane_dlR", () => boxGeo(V(-lw, 0, -0.03), V(0, h, 0.03), 0)), leafM, x1, y, zp);
  // silk curtain: valance + two drapes tied back to the jambs (inside the reveal, clear of the leaves)
  f.geo(clothGeo(1.62, 0.36, 6, 0.05, { gather: 0.1, seed: 3 }), silk, D.x, 3.24, -0.07);
  for (const s of [-1, 1]) f.geo(clothGeo(0.3, 2.38, 2, 0.05, { seed: 5 + s }), silk, D.x + s * 0.64, 3.24, -0.09);
  // jasmine garland on the lintel: two swags, three tails, marigolds
  const jas = lam("lane_jasmine", () => ({ map: jasmineTex() }), SURF.foliage), mari = lam("lane_marigold", () => ({ color: "#f09a22" }), SURF.cloth);
  const A = f.w(D.x - 0.95, 3.52, 0.2), Bm = f.w(D.x, 3.52, 0.2), C = f.w(D.x + 0.95, 3.52, 0.2);
  for (const [p, q] of [[A, Bm], [Bm, C]]) {
    const pts = sag(p, q, 0.2, 16); b.add(ropeGeo(pts, 0.045), jas);
    pts.forEach((v, i) => { if (i % 3 === 1) b.add(mariGeo(), mari, at(v.x, v.y - 0.035, v.z)); });
  }
  for (const P of [A, Bm, C]) {
    b.add(ropeGeo([V(P[0], P[1], P[2]), V(P[0], P[1] - 0.25, P[2] - 0.004), V(P[0], P[1] - 0.48, P[2])], 0.035), jas);
    b.add(mariGeo(), mari, at(P[0], P[1] - 0.53, P[2], 0, 1.4));
  }
  // the UNLIT brass lantern on an iron arm (world x -2.95: 0.7 m clear of the lead dancer)
  const lx = 2.95, ly = 3.2, glass = lam("lane_glass", () => ({ color: "#d9d3c2" }), SURF.glazed);
  f.ub(MAT.iron(), lx - 0.02, ly + 0.02, 0, lx + 0.02, ly + 0.06, 0.5);
  f.ub(MAT.iron(), lx - 0.06, ly - 0.32, 0, lx + 0.06, ly + 0.1, 0.03);
  f.b.add(cg("lane_lbrace", () => new THREE.CylinderGeometry(0.012, 0.012, 0.5, 5)), MAT.iron(), fm(f, lx, ly - 0.12, 0.2, -0.85, 0, 0));
  f.ub(MAT.iron(), lx - 0.006, ly - 0.06, 0.444, lx + 0.006, ly + 0.03, 0.456);
  f.geo(cg("lane_lcap", () => new THREE.ConeGeometry(0.13, 0.12, 6)), MAT.brass(), lx, ly - 0.12, 0.45);
  f.geo(cg("lane_lbody", () => new THREE.CylinderGeometry(0.1, 0.085, 0.24, 6)), glass, lx, ly - 0.3, 0.45);
  f.geo(cg("lane_lcup", () => new THREE.CylinderGeometry(0.09, 0.05, 0.07, 6)), MAT.brass(), lx, ly - 0.455, 0.45);
  // ground windows, a lota and pots on the otla
  for (const hw of wins) win(f, hw, wall, sh, { pot: true, a: 2.7 });
  f.geo(lotaGeo(), MAT.brass(), 3.3, 0.8, 0.6, 0, 1.2);
  // first floor: the enclosed jali balcony over the door (a birdcage in its open cell) + windows; second floor + balconette
  enclosed(f, -0.15, 2.75, "#4f7a6b", PAL.tiles[0], r, 4.15, 0.92, (x, yy, z) => {
    const fx = f.w(x, yy + 0.62, z), br = MAT.brass();
    b.add(cg("lane_cbase", () => new THREE.CylinderGeometry(0.15, 0.16, 0.04, 16)), br, at(fx[0], fx[1], fx[2]));
    for (let k = 0; k < 12; k++) { const a = (k / 12) * TAU; b.add(cg("lane_cbar", () => new THREE.CylinderGeometry(0.006, 0.006, 0.3, 4)), br, at(fx[0] + Math.cos(a) * 0.145, fx[1] + 0.17, fx[2] + Math.sin(a) * 0.145)); }
    b.add(cg("lane_cdome", () => new THREE.SphereGeometry(0.15, 14, 6, 0, TAU, 0, PI / 2)), br, at(fx[0], fx[1] + 0.32, fx[2]));
    b.add(cg("lane_cchain", () => new THREE.CylinderGeometry(0.005, 0.005, 0.4, 4)), MAT.iron(), at(fx[0], fx[1] + 0.67, fx[2]));
    const green = lam("lane_parrot", () => ({ color: "#4caa3c" }), SURF.paint), red = lam("lane_beak", () => ({ color: "#d0382c" }), SURF.paint);
    b.add(cg("lane_pbody", () => new THREE.SphereGeometry(0.045, 10, 8).scale(0.8, 1.2, 0.8)), green, at(fx[0], fx[1] + 0.12, fx[2]));
    b.add(cg("lane_phead", () => new THREE.SphereGeometry(0.03, 10, 8)), green, at(fx[0], fx[1] + 0.19, fx[2] - 0.01));
    b.add(cg("lane_pbeak", () => new THREE.ConeGeometry(0.012, 0.03, 6).rotateX(-PI / 2)), red, at(fx[0], fx[1] + 0.185, fx[2] - 0.045));
  });
  for (const hw of up1) win(f, hw, wall, sh, { a: 2.7, pot: true });
  for (const yy of [4.15, 6.95]) f.ub(woodD, -1.9, yy - 0.07, -0.02, 6.0, yy + 0.07, 0.1);
  balconette(f, -0.2, 5.6, 7.0, 0.38, MAT.cloth("sariD", () => sariTex("#2f6a8e", "#b8406a")));
  for (const hw of up2) win(f, hw, wall, sh, { a: 2.7 });
  eaveRoof(f, -1.9, 6.0, 9.6, PAL.tiles[1]);
  // the annex (local 6..9, world x -6..-9): one storey, an arched gate, a lean-to roof
  const gate: Hole = { x: 7.5, y: 0, w: 1.4, h: 2.4, arch: 0.5 }, aw = MAT.wall("#ddd7d6");
  f.geo(wallGeo(6.0, 9.0, 0, 3.8, [gate], 4), aw);
  opening(f, gate, { reveal: aw, fill: MAT.door(3), trim: MAT.trim() }, 0.3, 0.12, 0.05, true);
  f.ub(woodD, 6.0, 3.7, -0.02, 9.0, 3.82, 0.12);
  roofPlane(f, MAT.roof(PAL.tiles[2]), 5.95, 9.05, 0.9, 3.8, -3.0, 4.9);
  return { set: (t: number, T: number) => { L.rotation.y = -1.62 * (1 - slam(t, T, 0.42)); R.rotation.y = 1.62 * (1 - slam(t, T + 0.08, 0.42)); } };
};

// ---------------- lane dressing ----------------
/** a washing line across the lane (hooks in the walls: no poles) with cloths hanging face-on to the lens */
export const washLine = (b: Batch, a: V3, c: V3, s: number, items: { u: number; w: number; h: number; m: THREE.Material }[]) => {
  b.add(ropeGeo(sag(a, c, s, 20), 0.012), MAT.rope());
  items.forEach((it, i) => {
    const x = a[0] + (c[0] - a[0]) * it.u, y = a[1] + (c[1] - a[1]) * it.u - s * 4 * it.u * (1 - it.u), z = a[2] + (c[2] - a[2]) * it.u;
    b.add(clothGeo(it.w, it.h, Math.max(2, Math.round(it.w * 3)), 0.05, { seed: i * 1.7 + a[2], hem: 0.06 }), it.m, at(x, y + 0.01, z));
  });
};
const wheel = (f: Frame, x: number, y: number, z: number, R: number) => {
  f.b.add(cg("lane_rim" + R, () => new THREE.TorusGeometry(R, R * 0.08, 6, 28)), MAT.woodD(), fm(f, x, y, z, 0, 0, 0));
  for (let k = 0; k < 5; k++) f.b.add(cg("lane_spoke" + R, () => new THREE.BoxGeometry(0.035, R * 1.9, 0.03)), MAT.wood(), fm(f, x, y, z, 0, 0, (k * PI) / 5));
  f.b.add(cg("lane_hub" + R, () => new THREE.CylinderGeometry(R * 0.16, R * 0.16, 0.16, 10)), MAT.woodD(), fm(f, x, y, z, PI / 2, 0, 0));
};
/** a handcart parked on its legs, loaded with sacks */
export const handcart = (b: Batch, x: number, z: number, yaw: number, seed: number) => {
  const f = new Frame(b, x, 0, z, yaw), wood = MAT.wood(), woodD = MAT.woodD(), r = rng(seed);
  wheel(f, 0, 0.36, 0.46, 0.36); wheel(f, 0, 0.36, -0.46, 0.36);
  f.ub(woodD, -0.04, 0.33, -0.5, 0.04, 0.39, 0.5);
  f.ub(wood, -0.8, 0.52, -0.38, 0.8, 0.6, 0.38);
  for (const s of [-1, 1]) f.ub(wood, -0.8, 0.6, s * 0.38 - 0.025, 0.8, 0.74, s * 0.38 + 0.025);
  for (const s of [-1, 1]) f.b.add(cg("lane_handle", () => new THREE.BoxGeometry(1.05, 0.05, 0.05)), wood, fm(f, 1.25, 0.36, s * 0.3, 0, 0, -0.44));
  f.ub(woodD, -0.78, 0, -0.3, -0.72, 0.52, -0.24); f.ub(woodD, -0.78, 0, 0.24, -0.72, 0.52, 0.3);
  for (let i = 0; i < 3; i++) f.geo(sackGeo(), MAT.burlap(), -0.45 + i * 0.42, 0.6, U(r, -0.1, 0.1), r() * 3, 0.9, 0.8, 0.9);
};
/** an unhitched bullock cart: big spoked wheels, matting hood, shafts and yoke resting on the ground */
export const bullockCart = (b: Batch, x: number, z: number, yaw: number) => {
  const f = new Frame(b, x, 0, z, yaw), wood = MAT.wood(), woodD = MAT.woodD();
  wheel(f, 0, 0.72, 0.68, 0.72); wheel(f, 0, 0.72, -0.68, 0.72);
  f.ub(woodD, -0.05, 0.68, -0.75, 0.05, 0.76, 0.75);
  f.ub(wood, -1.1, 0.9, -0.55, 1.1, 0.98, 0.55);
  for (const s of [-1, 1]) {
    f.ub(wood, -1.1, 1.3, s * 0.55 - 0.03, 1.1, 1.36, s * 0.55 + 0.03);
    for (let k = 0; k < 6; k++) f.ub(wood, -1.0 + k * 0.4 - 0.02, 0.98, s * 0.55 - 0.02, -1.0 + k * 0.4 + 0.02, 1.3, s * 0.55 + 0.02);
    f.b.add(cg("lane_shaft", () => new THREE.BoxGeometry(2.1, 0.07, 0.07)), wood, fm(f, 2.05, 0.52, s * 0.16, 0, s * 0.07, -0.42));
  }
  f.ub(woodD, 2.85, 0.05, -0.55, 2.95, 0.15, 0.55);
  f.b.add(cg("lane_hood", () => new THREE.CylinderGeometry(0.62, 0.62, 1.5, 14, 1, true, 0, PI)), MAT.cloth("matting", mattingTex), fm(f, -0.25, 0.98, 0, 0, 0, PI / 2));
  for (let i = 0; i < 2; i++) f.geo(sackGeo(), MAT.burlap(), 0.55 + i * 0.25, 0.98, -0.2 + i * 0.4, i, 0.9, 0.8, 0.9);
};
/** stone water trough with water */
export const trough = (b: Batch, x0: number, z0: number, x1: number, z1: number, hh = 0.5) => {
  const st = MAT.stone(), t = 0.09;
  box(b, st, x0, 0, z0, x1, hh, z0 + t, 0.5); box(b, st, x0, 0, z1 - t, x1, hh, z1, 0.5);
  box(b, st, x0, 0, z0, x0 + t, hh, z1, 0.5); box(b, st, x1 - t, 0, z0, x1, hh, z1, 0.5);
  b.add(new THREE.PlaneGeometry(x1 - x0 - 2 * t, z1 - z0 - 2 * t).rotateX(-PI / 2), MAT.water(), at((x0 + x1) / 2, hh - 0.08, (z0 + z1) / 2));
};
export const matka = (b: Batch, x: number, y: number, z: number, s = 1, brass = false) => b.add(brass ? lotaGeo() : matkaGeo(), brass ? MAT.brass() : MAT.clay(), at(x, y, z, x * 3, s));
/** a pale far clock tower (in the sea haze) */
export const clockTower = (b: Batch, x: number, z: number, H: number) => {
  const st = lam("lane_tower", () => ({ color: "#ddd6c6" }), SURF.stone), st2 = lam("lane_tower2", () => ({ color: "#c9c0ad" }), SURF.stone);
  const w = H * 0.12, w2 = w * 1.25;
  box(b, st, x - w / 2, 0, z - w / 2, x + w / 2, H * 0.62, z + w / 2);
  for (let k = 0.2; k < 0.6; k += 0.12) box(b, st2, x - w / 2 - 0.3, H * k, z - w / 2 - 0.3, x + w / 2 + 0.3, H * k + 0.7, z + w / 2 + 0.3);
  box(b, st, x - w2 / 2, H * 0.62, z - w2 / 2, x + w2 / 2, H * 0.76, z + w2 / 2);
  b.add(cg("lane_clockface", () => new THREE.CircleGeometry(1, 32)), lam("lane_clock", () => ({ map: clockTex() }), SURF.paint), at(x, H * 0.69, z + w2 / 2 + 0.05, 0, w * 0.42));
  box(b, st, x - w / 2, H * 0.76, z - w / 2, x + w / 2, H * 0.86, z + w / 2);
  box(b, flatMat("#8f8a80"), x - w * 0.28, H * 0.775, z + w / 2, x + w * 0.28, H * 0.845, z + w / 2 + 0.06);
  for (const [sx, sz] of [[-1, -1], [1, -1], [-1, 1], [1, 1]]) box(b, st2, x + sx * w * 0.5 - 0.6, H * 0.86, z + sz * w * 0.5 - 0.6, x + sx * w * 0.5 + 0.6, H * 0.92, z + sz * w * 0.5 + 0.6);
  b.add(cg("lane_spire", () => new THREE.ConeGeometry(1, 1, 4, 1).rotateY(PI / 4)), st2, at(x, H * 0.93, z, 0, [w * 0.74, H * 0.14, w * 0.74]));
};
/** the chowk's low west sheds (one storey, a lean-to roof) along a frame */
export const shed = (f: Frame, x0: number, x1: number, c: string, roof: string) => {
  const wall = MAT.wall(c), holes: Hole[] = [];
  for (let x = x0 + 1.4; x < x1 - 0.8; x += 2.6) holes.push({ x, y: 0.2, w: 1.1, h: 2.1 });
  f.geo(wallGeo(x0, x1, 0, 3.3, holes, 4), wall);
  for (const h of holes) { opening(f, h, { reveal: wall, fill: MAT.dark(), trim: MAT.wood() }, 0.25, 0.1, 0.04, true); f.geo(planeG(h.w - 0.06, 1.3), MAT.chick(), h.x, h.y + h.h - 0.7, 0.07); }
  f.box(MAT.stone(), x0, 0, -0.2, x1, 0.2, 0.3, 1);
  f.ub(MAT.woodD(), x0, 3.2, -0.02, x1, 3.32, 0.12);
  roofPlane(f, MAT.roof(roof), x0 - 0.05, x1 + 0.05, 1.0, 3.3, -2.6, 4.5);
};
