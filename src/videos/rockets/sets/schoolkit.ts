// SCHOOL KIT (owner SETS-B): an Indian government-school classroom today and its canteen kiosk, modelled at the same
// bar as the village (rounded forms, dense dressing, painted views through every opening): cream walls over a
// teal-grey dado, a green board in a wooden frame with a chalk tray, dual desk-benches on metal frames, white
// ceiling fans and tube lights, barred windows with green shutters onto a painted schoolyard, charts (solar system,
// alphabet, tables, a STAR CHART), a wall clock and calendar, the teacher's desk on a low dais with notebooks and a
// brass hand bell, a steel almirah; the canteen: a yellow-and-maroon kiosk with a blue tarp awning, a counter with a
// glass case of samosas, jars with red lids, kulhad cups, a cash box, a kettle on a gas stove, a menu board.
// Hero props go through heroprops.ts (desk_bench, teacher_desk, fan, blackboard, counter, steel_cupboard).
import * as THREE from "three";
import { Batch, lam, V } from "../build";
import { ctex, rng } from "../paint";
import { NOINK } from "../ink";
import { twoTone } from "../shade";
import { Frame, TAU } from "./arch";
import type { V3 } from "./types";
import { roundBox, logGeo, blobGeo } from "./organic";
import type { RoundOpts } from "./organic";
import { heroProp } from "./heroprops";
import { cached, lathe, U, pick } from "./villagekit";

type G = CanvasRenderingContext2D;
const blotch = (g: G, x: number, y: number, rad: number, sx: number, rgb: string, a: number) => {
  g.save(); g.translate(x, y); g.scale(sx, 1);
  const gr = g.createRadialGradient(0, 0, 0, 0, 0, rad);
  gr.addColorStop(0, `rgba(${rgb},${a})`); gr.addColorStop(1, `rgba(${rgb},0)`);
  g.fillStyle = gr; g.fillRect(-rad, -rad, rad * 2, rad * 2);
  g.restore();
};
export const SPAL = {
  wall: "#ece4d2", dado: "#7f9ea2", dadoLine: "#5e7c82", floor: "#b9b6ac", board: "#2f4f3e", wood: "#8a5a35", woodDark: "#6a4428",
  frame: "#4f5e5a", fan: "#eeeae2", bar: "#4f6e58", shutter: "#5f8a64", kiosk: "#e2bd62", maroon: "#7e2e2a", tarp: "#3a6aa8",
  kulhad: "#b0603c", samosa: "#c8893a", steel: "#a9adb0",
};

// ======================================================================================================
// textures
// ======================================================================================================
/** plaster wall: soft distemper patches, faint roller marks, a few scuffs. 1024 px = 4 m */
export const wallTex = (key: string, base: string) => ctex("scWall" + key + base, 1024, 1024, (g, r) => {
  g.fillStyle = base; g.fillRect(0, 0, 1024, 1024);
  for (let i = 0; i < 24; i++) blotch(g, r() * 1024, r() * 1024, U(r, 80, 240), 1.4, r() < 0.5 ? "255,255,250" : "150,140,120", 0.06);
  for (let x = 0; x < 1024; x += U(r, 30, 60)) { g.fillStyle = "rgba(160,150,130,0.035)"; g.fillRect(x, 0, U(r, 20, 40), 1024); }
  for (let i = 0; i < 40; i++) { g.strokeStyle = "rgba(90,80,70,0.12)"; g.lineWidth = U(r, 1, 2.5); const x = r() * 1024, y = r() * 1024; g.beginPath(); g.moveTo(x, y); g.lineTo(x + U(r, -14, 14), y + U(r, -4, 4)); g.stroke(); }
});
/** the lower dado band: oil paint, slightly glossy streaks, a darker line on top, chair scuffs */
export const dadoTex = (base = SPAL.dado) => ctex("scDado" + base, 1024, 256, (g, r) => {
  g.fillStyle = base; g.fillRect(0, 0, 1024, 256);
  for (let i = 0; i < 30; i++) { g.fillStyle = "rgba(255,255,255,0.05)"; g.fillRect(r() * 1024, r() * 256, U(r, 40, 160), U(r, 3, 6)); }
  for (let i = 0; i < 40; i++) { g.fillStyle = "rgba(30,40,40,0.12)"; g.beginPath(); g.ellipse(r() * 1024, U(r, 100, 240), U(r, 6, 20), U(r, 2, 5), 0, 0, TAU); g.fill(); }
  g.fillStyle = SPAL.dadoLine; g.fillRect(0, 0, 1024, 14);
});
/** mosaic (terrazzo) floor: grey with marble chips, faint 0.6 m panel joints. 1024 px = 3 m */
export const floorTex = () => ctex("scFloor", 1024, 1024, (g, r) => {
  g.fillStyle = SPAL.floor; g.fillRect(0, 0, 1024, 1024);
  for (let i = 0; i < 18; i++) blotch(g, r() * 1024, r() * 1024, U(r, 80, 220), 1.2, r() < 0.5 ? "230,226,214" : "120,116,108", 0.08);
  for (let i = 0; i < 5200; i++) { g.fillStyle = pick(r, ["#e6e2d8", "#8a877e", "#cfc6b4", "#a39e92", "#d9cfc0", "#6e6b66"]); const s = U(r, 1.5, 4.5); g.beginPath(); g.ellipse(r() * 1024, r() * 1024, s, s * U(r, 0.5, 1), r() * 3, 0, TAU); g.fill(); }
  g.strokeStyle = "rgba(80,78,72,0.22)"; g.lineWidth = 2.5;
  for (let k = 0; k <= 1024; k += 1024 / 5) { g.beginPath(); g.moveTo(k, 0); g.lineTo(k, 1024); g.stroke(); g.beginPath(); g.moveTo(0, k); g.lineTo(1024, k); g.stroke(); }
});
/** the green board with today's chalk: CLASS V, a big chalk star and "= Good work!", sums, chalk dust */
export const boardTex = () => ctex("scBoard", 2048, 768, (g, r) => {
  const W = 2048, H = 768;
  g.fillStyle = SPAL.board; g.fillRect(0, 0, W, H);
  for (let i = 0; i < 40; i++) blotch(g, r() * W, r() * H, U(r, 60, 260), 2.0, "220,235,225", U(r, 0.03, 0.08));                 // erased chalk haze
  for (let i = 0; i < 26; i++) { g.strokeStyle = "rgba(230,240,232,0.06)"; g.lineWidth = U(r, 20, 50); g.beginPath(); const x = r() * W, y = r() * H; g.arc(x, y, U(r, 60, 140), 0, Math.PI * 0.8); g.stroke(); }
  g.fillStyle = "rgba(244,246,240,0.92)"; g.strokeStyle = "rgba(244,246,240,0.92)"; g.lineCap = "round"; g.lineJoin = "round";
  g.font = "bold 72px 'Comic Sans MS', 'Segoe Print', sans-serif"; g.fillText("CLASS - V", 90, 120);
  g.font = "56px 'Comic Sans MS', 'Segoe Print', sans-serif"; g.fillText("Date: 4 / 11", 1640, 112);
  g.fillRect(90, 140, 330, 5);
  // the chalk star (gold-star rule)
  const cx = 860, cy = 410, R = 190;
  g.lineWidth = 12; g.beginPath();
  for (let k = 0; k <= 10; k++) { const a = -Math.PI / 2 + (k * Math.PI) / 5, rr = k % 2 ? R * 0.42 : R; g.lineTo(cx + Math.cos(a) * rr, cy + Math.sin(a) * rr); }
  g.stroke();
  for (let k = 0; k < 6; k++) { const a = (k / 6) * TAU + 0.3; g.lineWidth = 7; g.beginPath(); g.moveTo(cx + Math.cos(a) * (R + 26), cy + Math.sin(a) * (R + 26)); g.lineTo(cx + Math.cos(a) * (R + 70), cy + Math.sin(a) * (R + 70)); g.stroke(); }
  g.font = "bold 92px 'Comic Sans MS', 'Segoe Print', sans-serif"; g.fillText("= Good work!", 1100, 440);
  g.font = "60px 'Comic Sans MS', 'Segoe Print', sans-serif"; g.fillText("7 x 8 = 56", 110, 380); g.fillText("9 x 6 = 54", 110, 470); g.fillText("12 + 19 = 31", 110, 560);
  g.fillStyle = "rgba(255,215,90,0.85)"; g.font = "bold 64px 'Comic Sans MS', sans-serif"; g.fillText("Homework: Ch. 4", 1240, 660);
});
/** a chart for the walls: solar system, alphabet, multiplication tables, the STAR CHART, a calendar */
export type ChartKind = "solar" | "abc" | "tables" | "stars" | "calendar" | "notice";
export const chartTex = (k: ChartKind) => ctex("scChart" + k, 512, 512, (g, r) => {
  const W = 512, H = 512;
  const bg = { solar: "#13284a", abc: "#fff6dc", tables: "#e8f4ff", stars: "#fff2c4", calendar: "#ffffff", notice: "#b98a5a" }[k];
  g.fillStyle = bg; g.fillRect(0, 0, W, H);
  g.font = "bold 40px 'Segoe UI', sans-serif"; g.textAlign = "center";
  if (k === "solar") {
    g.fillStyle = "#ffcf40"; g.beginPath(); g.arc(-40, H / 2, 150, 0, TAU); g.fill();
    const cols = ["#b0a090", "#e8b860", "#4a90d0", "#d05a3a", "#e0a868", "#e8cf90", "#8ad0e0", "#4a6ad0"];
    cols.forEach((c, i) => {
      const x = 140 + i * 46, s = [8, 12, 13, 10, 26, 22, 16, 15][i];
      g.strokeStyle = "rgba(255,255,255,0.25)"; g.lineWidth = 2; g.beginPath(); g.arc(-40, H / 2, x + 40, -0.6, 0.6); g.stroke();
      g.fillStyle = c; g.beginPath(); g.arc(x, H / 2 + Math.sin(i * 1.7) * 60, s, 0, TAU); g.fill();
    });
    g.fillStyle = "#ffffff"; g.fillText("OUR SOLAR SYSTEM", W / 2, 56);
    for (let i = 0; i < 60; i++) { g.fillStyle = "rgba(255,255,255,0.7)"; g.fillRect(r() * W, r() * H, 2, 2); }
  } else if (k === "abc") {
    g.fillStyle = "#c0392b"; g.fillText("A B C", W / 2, 56);
    const cols = ["#e74c3c", "#e67e22", "#f1c40f", "#2ecc71", "#3498db", "#9b59b6"];
    g.font = "bold 44px 'Segoe UI', sans-serif";
    for (let i = 0; i < 25; i++) { const x = 60 + (i % 5) * 98, y = 120 + Math.floor(i / 5) * 84; g.fillStyle = cols[i % 6]; g.fillRect(x - 40, y - 34, 80, 70); g.fillStyle = "#ffffff"; g.fillText(String.fromCharCode(65 + i), x, y + 16); }
  } else if (k === "tables") {
    g.fillStyle = "#1f4f8f"; g.fillText("TABLES", W / 2, 56);
    g.font = "26px 'Segoe UI', sans-serif"; g.textAlign = "left";
    for (let c = 0; c < 3; c++) for (let i = 1; i <= 10; i++) { g.fillStyle = ["#c0392b", "#16a085", "#8e44ad"][c]; g.fillText(`${c + 2} x ${i} = ${(c + 2) * i}`, 26 + c * 165, 92 + i * 38); }
  } else if (k === "stars") {
    g.fillStyle = "#b03a2e"; g.fillText("STAR CHART", W / 2, 56);
    const names = ["Aarav", "Diya", "Kabir", "Meera", "Rohan", "Saanvi", "Vihaan", "Zoya"];
    g.font = "26px 'Segoe UI', sans-serif"; g.textAlign = "left";
    names.forEach((n, i) => {
      const y = 104 + i * 50;
      g.strokeStyle = "rgba(120,90,40,0.5)"; g.lineWidth = 2; g.strokeRect(20, y - 32, 472, 46);
      g.fillStyle = "#3a2a1a"; g.fillText(n, 32, y);
      const nS = 1 + Math.floor(r() * 5);
      for (let s = 0; s < nS; s++) {
        const cx = 200 + s * 52, cy = y - 10; g.fillStyle = "#e8b930"; g.beginPath();
        for (let q = 0; q <= 10; q++) { const a = -Math.PI / 2 + (q * Math.PI) / 5, rr = q % 2 ? 8 : 19; g.lineTo(cx + Math.cos(a) * rr, cy + Math.sin(a) * rr); }
        g.fill(); g.strokeStyle = "#b07a10"; g.lineWidth = 2; g.stroke();
      }
    });
  } else if (k === "calendar") {
    g.fillStyle = "#c0392b"; g.fillRect(0, 0, W, 90); g.fillStyle = "#ffffff"; g.fillText("NOVEMBER", W / 2, 60);
    g.font = "26px 'Segoe UI', sans-serif";
    for (let i = 0; i < 30; i++) { const x = 46 + (i % 7) * 70, y = 140 + Math.floor(i / 7) * 70; g.fillStyle = i % 7 === 6 ? "#c0392b" : "#333333"; g.fillText(String(i + 1), x, y); }
  } else {
    for (let i = 0; i < 6; i++) { const x = U(r, 20, 330), y = U(r, 20, 340), w = U(r, 120, 170), h = U(r, 140, 180); g.fillStyle = pick(r, ["#fffaf0", "#e8f0ff", "#fff0f0", "#f0fff0"]); g.fillRect(x, y, w, h); g.fillStyle = "rgba(60,60,60,0.5)"; for (let l = 0; l < 6; l++) g.fillRect(x + 12, y + 20 + l * 22, w - 30, 5); g.fillStyle = "#c0392b"; g.beginPath(); g.arc(x + w / 2, y + 8, 6, 0, TAU); g.fill(); }
  }
});
/** wall clock face (red rim) */
export const clockTex = () => ctex("scClock", 256, 256, (g) => {
  g.fillStyle = "#c0392b"; g.beginPath(); g.arc(128, 128, 126, 0, TAU); g.fill();
  g.fillStyle = "#fbf8f0"; g.beginPath(); g.arc(128, 128, 104, 0, TAU); g.fill();
  g.fillStyle = "#333"; g.font = "bold 26px 'Segoe UI', sans-serif"; g.textAlign = "center";
  for (let k = 1; k <= 12; k++) { const a = (k / 12) * TAU - Math.PI / 2; g.fillText(String(k), 128 + Math.cos(a) * 80, 128 + Math.sin(a) * 80 + 9); }
  g.strokeStyle = "#222"; g.lineCap = "round"; g.lineWidth = 7; g.beginPath(); g.moveTo(128, 128); g.lineTo(128 + 42, 128 - 30); g.stroke();
  g.lineWidth = 4; g.beginPath(); g.moveTo(128, 128); g.lineTo(128 - 6, 128 - 78); g.stroke();
});
/** the schoolyard seen through the windows (painted, self-lit): a yellow school block with maroon trim and a
 *  corridor, a neem tree, the boundary wall, a flag pole, bicycles, sky */
export const yardTex = (key: string, mirror = false) => ctex("scYard" + key, 1024, 512, (g, r) => {
  const W = 1024, H = 512;
  const sky = g.createLinearGradient(0, 0, 0, H * 0.6); sky.addColorStop(0, "#9cc8f0"); sky.addColorStop(1, "#e6f0f6");
  g.fillStyle = sky; g.fillRect(0, 0, W, H);
  g.save(); if (mirror) { g.translate(W, 0); g.scale(-1, 1); }
  for (let i = 0; i < 5; i++) { g.fillStyle = "rgba(255,255,255,0.9)"; const x = r() * W, y = U(r, 30, 120), s = U(r, 30, 60); for (let k = 0; k < 4; k++) { g.beginPath(); g.arc(x + k * s * 0.7, y + Math.sin(k) * 8, s * (0.7 + 0.3 * Math.sin(k * 2)), 0, TAU); g.fill(); } }
  // far school block: yellow with a maroon band and a long corridor of arches
  g.fillStyle = "#e6c46e"; g.fillRect(380, 170, 660, 200);
  g.fillStyle = "#7e2e2a"; g.fillRect(380, 170, 660, 18); g.fillRect(380, 352, 660, 18);
  for (let x = 400; x < 1040; x += 70) { g.fillStyle = "#b8944a"; g.fillRect(x, 220, 46, 120); g.fillStyle = "#e6c46e"; g.fillRect(x - 10, 212, 66, 10); }
  g.fillStyle = "#3a6aa8"; g.fillRect(860, 150, 80, 24);       // a water tank? (rooftop)
  g.fillStyle = "#2a2a2e"; g.beginPath(); g.ellipse(900, 146, 36, 12, 0, 0, TAU); g.fill();
  // flag pole
  g.fillStyle = "#d8d8d8"; g.fillRect(300, 110, 6, 270);
  // neem tree
  g.fillStyle = "#5a4636"; g.fillRect(150, 230, 26, 150);
  for (const [x, y, s] of [[160, 200, 90], [100, 230, 70], [225, 220, 75], [160, 150, 70], [120, 175, 60], [205, 165, 60]]) { g.fillStyle = "#3e6a38"; g.beginPath(); g.arc(x, y, s, 0, TAU); g.fill(); g.fillStyle = "#5e8e48"; g.beginPath(); g.arc(x - s * 0.2, y - s * 0.25, s * 0.6, 0, TAU); g.fill(); }
  // ground, boundary wall, bicycles
  g.fillStyle = "#cdb48c"; g.fillRect(0, 370, W, H - 370);
  g.fillStyle = "#e8dcc4"; g.fillRect(0, 390, W, 50); g.fillStyle = "#7e2e2a"; g.fillRect(0, 428, W, 12);
  for (let i = 0; i < 4; i++) { const x = 520 + i * 70; g.strokeStyle = "#2a2a2e"; g.lineWidth = 5; g.beginPath(); g.arc(x, 470, 22, 0, TAU); g.arc(x + 52, 470, 22, 0, TAU); g.stroke(); g.beginPath(); g.moveTo(x, 470); g.lineTo(x + 24, 446); g.lineTo(x + 52, 470); g.stroke(); }
  g.restore();
});
/** corridor seen through the classroom door: pillars, the yard in sunlight */
export const corridorTex = () => ctex("scCorr", 512, 1024, (g) => {
  const W = 512, H = 1024;
  g.fillStyle = "#e6dcc6"; g.fillRect(0, 0, W, H);
  g.fillStyle = "#cdb48c"; g.fillRect(0, H * 0.7, W, H * 0.3);
  g.fillStyle = "#f4f1e6"; g.fillRect(0, H * 0.12, W, H * 0.58);
  for (let x = 40; x < W; x += 180) { g.fillStyle = "#e6c46e"; g.fillRect(x, H * 0.08, 60, H * 0.64); g.fillStyle = "#7e2e2a"; g.fillRect(x, H * 0.64, 60, H * 0.08); }
  g.fillStyle = "#b8b0a0"; g.fillRect(0, H * 0.72, W, 30);
});
/** blue tarp with folds and sun-faded patches */
export const tarpTex = () => ctex("scTarp", 512, 512, (g, r) => {
  g.fillStyle = SPAL.tarp; g.fillRect(0, 0, 512, 512);
  for (let x = 0; x < 512; x += 64) { const gr = g.createLinearGradient(x, 0, x + 64, 0); gr.addColorStop(0, "rgba(255,255,255,0.10)"); gr.addColorStop(0.5, "rgba(0,0,0,0.08)"); gr.addColorStop(1, "rgba(255,255,255,0.06)"); g.fillStyle = gr; g.fillRect(x, 0, 64, 512); }
  for (let i = 0; i < 10; i++) blotch(g, r() * 512, r() * 512, U(r, 40, 120), 1.4, "200,220,240", 0.12);
  g.strokeStyle = "rgba(255,255,255,0.5)"; g.lineWidth = 4; g.strokeRect(6, 6, 500, 500);
  for (let x = 20; x < 512; x += 60) { g.fillStyle = "#c8c8c8"; g.beginPath(); g.arc(x, 14, 6, 0, TAU); g.fill(); }
});
/** the kiosk's menu board (hand-painted): SAMOSA Rs 20 (the rupee sign is fine today), CHAI, BISCUIT, BUN */
export const menuTex = () => ctex("scMenu", 512, 384, (g) => {
  g.fillStyle = "#1f3a5a"; g.fillRect(0, 0, 512, 384);
  g.strokeStyle = "#e8c46a"; g.lineWidth = 10; g.strokeRect(8, 8, 496, 368);
  g.fillStyle = "#ffe08a"; g.font = "bold 52px 'Segoe UI', sans-serif"; g.textAlign = "center"; g.fillText("CANTEEN", 256, 72);
  g.font = "bold 40px 'Segoe UI', 'Nirmala UI', sans-serif"; g.textAlign = "left"; g.fillStyle = "#ffffff";
  ([["SAMOSA", "₹ 20"], ["CHAI", "₹ 10"], ["BISCUIT", "₹ 5"], ["BUN", "₹ 15"]] as [string, string][]).forEach(([a, p], i) => { g.fillText(a, 40, 140 + i * 62); g.textAlign = "right"; g.fillText(p, 470, 140 + i * 62); g.textAlign = "left"; });
});
/** a strip of hanging snack packets (colourful foil packs) */
export const packetsTex = () => ctex("scPackets", 512, 512, (g, r) => {
  g.clearRect(0, 0, 512, 512);
  for (let c = 0; c < 4; c++) for (let k = 0; k < 6; k++) {
    const x = 20 + c * 124, y = 10 + k * 82, col = pick(r, ["#e74c3c", "#f39c12", "#2ecc71", "#3498db", "#9b59b6", "#f1c40f"]);
    g.fillStyle = col; g.fillRect(x, y, 100, 74);
    g.fillStyle = "rgba(255,255,255,0.45)"; g.fillRect(x + 8, y + 14, 84, 18); g.fillStyle = "rgba(0,0,0,0.15)"; g.fillRect(x, y + 64, 100, 10);
    g.fillStyle = "#e8e0d0"; g.beginPath(); g.arc(x + 50, y + 48, 12, 0, TAU); g.fill();
  }
});

// ======================================================================================================
// materials
// ======================================================================================================
export const SM = {
  wall: () => lam("scWallM", () => ({ map: wallTex("w", SPAL.wall) })),
  dado: () => lam("scDadoM", () => ({ map: dadoTex() })),
  floor: () => lam("scFloorM", () => ({ map: floorTex() })),
  board: () => lam("scBoardM", () => ({ map: boardTex(), emissive: new THREE.Color(0.05, 0.06, 0.05), emissiveMap: boardTex() })),
  chart: (k: ChartKind) => lam("scChartM" + k, () => ({ map: chartTex(k), emissive: new THREE.Color(0.1, 0.1, 0.1), emissiveMap: chartTex(k) })),
  clock: () => lam("scClockM", () => ({ map: clockTex(), emissive: new THREE.Color(0.1, 0.1, 0.1), emissiveMap: clockTex() })),
  wood: (c = SPAL.wood) => lam("scWood" + c, () => ({ map: woodTexS(c) })),
  flat: (c: string) => lam("scFlat" + c, () => ({ color: c })),
  tarp: () => lam("scTarpM", () => ({ map: tarpTex(), side: THREE.DoubleSide })),
  menu: () => lam("scMenuM", () => ({ map: menuTex(), emissive: new THREE.Color(0.08, 0.08, 0.08), emissiveMap: menuTex() })),
  kiosk: () => lam("scKioskM", () => ({ map: wallTex("k", SPAL.kiosk) })),
  packets: () => lam("scPacketsM", () => ({ map: packetsTex(), alphaTest: 0.5, side: THREE.DoubleSide })),
};
export const woodTexS = (base: string) => ctex("scWoodT" + base, 256, 256, (g, r) => {
  g.fillStyle = base; g.fillRect(0, 0, 256, 256);
  for (let i = 0; i < 22; i++) { const y = r() * 256; g.strokeStyle = r() < 0.7 ? "rgba(50,28,14,0.16)" : "rgba(255,232,196,0.12)"; g.lineWidth = U(r, 1.5, 3.5); g.beginPath(); g.moveTo(0, y); for (let x = 0; x <= 256; x += 32) g.lineTo(x, y + Math.sin(x * 0.03 + i) * U(r, 2, 5)); g.stroke(); }
});
const metals = new Map<string, THREE.Material>();
/** painted / bare metals with a soft highlight: steel, frame (dark green-grey enamel), brass, white enamel (fans) */
export const smetal = (k: "steel" | "frame" | "brass" | "enamel" | "glass") => {
  let m = metals.get(k);
  if (!m) {
    const spec: Record<string, [string, string, number]> = { steel: ["#a6aaae", "#f0f2f4", 50], frame: ["#4f5e5a", "#a0a8a4", 24], brass: ["#c4a04e", "#fff0b0", 40], enamel: ["#eeeae2", "#ffffff", 30], glass: ["#cfe4ea", "#ffffff", 80] };
    const [c, s, sh] = spec[k];
    const p = new THREE.MeshPhongMaterial({ color: c, specular: s, shininess: sh });
    if (k === "glass") { p.transparent = true; p.opacity = 0.35; p.depthWrite = false; }
    // LOOK v2: Phong through twoTone is METAL by default; the frame (painted enamel), the fan enamel and glass are not
    m = twoTone(p, k === "brass" ? 0.25 : 1, k === "frame" ? { metal: 0, rough: 0.5, spec: 0.04 } : k === "enamel" ? { metal: 0, rough: 0.35, spec: 0.05 } : k === "glass" ? { metal: 0 } : {}); metals.set(k, m);
  }
  return m;
};
const rbx = (f: Frame, mat: THREE.Material, w: number, h: number, d: number, x: number, y: number, z: number, o: RoundOpts = {}, ry = 0) =>
  f.geo(cached(`scRb${w.toFixed(3)}_${h.toFixed(3)}_${d.toFixed(3)}_${JSON.stringify(o)}`, () => roundBox(w, h, d, { step: 0.5, tile: 1, ...o })), mat, x, y, z, ry);
/** a metal tube between two local points (frames, legs) */
const tube = (f: Frame, mat: THREE.Material, a: V3, c: V3, r = 0.018) => {
  const A = V(...a), C = V(...c), d = C.clone().sub(A), L = d.length();
  f.b.add(cached("scTube" + r, () => new THREE.CylinderGeometry(r, r, 1, 8).translate(0, 0.5, 0)), mat,
    f.m.clone().multiply(new THREE.Matrix4().compose(A, new THREE.Quaternion().setFromUnitVectors(V(0, 1, 0), d.normalize()), V(1, L, 1))));
};

// ======================================================================================================
// hero props
// ======================================================================================================
/** dual desk-bench (government-school pattern): enamelled metal frame, sloped wooden desk top with a lip and a bag
 *  shelf, a bench seat behind it. Local frame: kids sit facing -z (toward the board); seat top at y 0.42, z +0.42 */
export const deskBench = (b: Batch, f: Frame, parent: THREE.Object3D, seed: number) => {
  heroProp("desk_bench", parent, f.m.clone(), () => {
    const wood = SM.wood(), fr = smetal("frame"), W = 2.0;
    for (const sx of [-W / 2 + 0.08, W / 2 - 0.08]) {
      tube(f, fr, [sx, 0, -0.25], [sx, 0.7, -0.25]); tube(f, fr, [sx, 0, 0.62], [sx, 0.4, 0.62]);
      tube(f, fr, [sx, 0.04, -0.28], [sx, 0.04, 0.65]); tube(f, fr, [sx, 0.4, 0.2], [sx, 0.4, 0.65]); tube(f, fr, [sx, 0.7, -0.25], [sx, 0.4, 0.2]);
    }
    // desk top (sloped toward the kid), front lip, bag shelf
    f.geo(cached("scDeskTop", () => roundBox(W, 0.035, 0.5, { r: 0.02, rTop: 0.012, step: 0.6, tile: 1 }).applyMatrix4(new THREE.Matrix4().makeRotationX(0.1))), wood, 0, 0.7, -0.2);
    rbx(f, wood, W, 0.05, 0.035, 0, 0.66, 0.05, { r: 0.01, rTop: 0.01 });
    rbx(f, SM.wood(SPAL.woodDark), W - 0.1, 0.02, 0.36, 0, 0.5, -0.24, { r: 0.008, rTop: 0.006 });
    // bench seat
    rbx(f, wood, W, 0.04, 0.32, 0, 0.38, 0.45, { r: 0.02, rTop: 0.015 });
    // a pen groove on the desk
    f.geo(cached("scGroove", () => new THREE.BoxGeometry(W * 0.6, 0.004, 0.03)), SM.flat("#4a3020"), 0, 0.73, -0.38);
  });
  // per-desk clutter (not part of the hero prop): notebooks, pencil box, a water bottle, a school bag on the shelf
  const r = rng(seed * 7 + 1);
  for (let k = 0; k < 2; k++) {
    const x = (k ? 0.45 : -0.45) + U(r, -0.12, 0.12);
    rbx(f, SM.flat(pick(r, ["#8a5a3a", "#3a6aa8", "#c0392b", "#2e8b57"])), 0.2, 0.012, 0.27, x, 0.735, -0.2, { r: 0.004, rTop: 0.003 }, U(r, -0.3, 0.3));
    if (r() < 0.6) rbx(f, SM.flat(pick(r, ["#e74c3c", "#3498db", "#9b59b6"])), 0.22, 0.03, 0.06, x + 0.22, 0.75, -0.3, { r: 0.012, rTop: 0.01 }, 0.2);
    if (r() < 0.5) f.geo(cached("scBottle", () => lathe([[0, 0], [0.035, 0], [0.036, 0.16], [0.02, 0.2], [0.018, 0.23], [0, 0.23]], 12)), SM.flat(pick(r, ["#3aa0d8", "#e8508a", "#40c070"])), x - 0.25, 0.73, -0.12);
    f.geo(cached("scBag", () => blobGeo(1, 1, 3, 0.1, 14).scale(0.17, 0.28, 0.1)), SM.flat(pick(r, ["#c0392b", "#2c3e8f", "#16a085", "#e67e22", "#8e44ad"])), x, 0.52, -0.24, U(r, -0.3, 0.3));
  }
};
/** the teacher's table: wooden top on four legs, two drawers, notebooks in stacks, a register, a pen stand, a brass
 *  hand bell, a chalk box and the duster, a glass of water. Local frame: the teacher stands at -z behind it. */
export const teacherDesk = (b: Batch, f: Frame, parent: THREE.Object3D) => {
  const wood = SM.wood("#7a4a2c");
  heroProp("teacher_desk", parent, f.m.clone(), () => {
    rbx(f, wood, 1.3, 0.05, 0.65, 0, 0.73, 0, { r: 0.025, rTop: 0.015 });
    for (const [x, z] of [[-0.6, -0.27], [0.6, -0.27], [0.6, 0.27], [-0.6, 0.27]]) f.geo(cached("scTLeg", () => lathe([[0.032, 0], [0.028, 0.6], [0.04, 0.7], [0, 0.7]], 10)), wood, x, 0.03, z);
    rbx(f, wood, 1.2, 0.18, 0.04, 0, 0.53, 0.3, { r: 0.012, rTop: 0.01 });
    for (const x of [-0.3, 0.3]) f.geo(cached("scKnob", () => new THREE.SphereGeometry(0.015, 8, 6)), smetal("brass"), x, 0.62, 0.33);
  });
  // notebooks in two stacks (brown-paper covers with white labels), the register, a pen stand, the bell, chalk, duster
  const r = rng(91);
  for (const [sx, n] of [[-0.42, 9], [-0.12, 6]] as [number, number][]) for (let k = 0; k < n; k++)
    rbx(f, SM.flat(pick(r, ["#a8784a", "#b88a58", "#9a6a40", "#3a6aa8"])), 0.2, 0.012, 0.27, sx + U(r, -0.015, 0.015), 0.755 + k * 0.013, -0.05, { r: 0.004, rTop: 0.003 }, U(r, -0.08, 0.08));
  rbx(f, SM.flat("#2c3e50"), 0.3, 0.035, 0.22, 0.22, 0.755, 0.08, { r: 0.008, rTop: 0.01 }, 0.1);
  f.geo(cached("scPenStand", () => lathe([[0, 0], [0.04, 0], [0.04, 0.1], [0, 0.1]], 12)), SM.flat("#c0392b"), 0.5, 0.755, -0.15);
  for (let k = 0; k < 3; k++) f.geo(cached("scPen", () => new THREE.CylinderGeometry(0.005, 0.005, 0.14, 6)), SM.flat(pick(r, ["#1f3a8a", "#c0392b", "#222"])), 0.5 + (k - 1) * 0.012, 0.86, -0.15, 0, 1, 1, 1);
  f.geo(cached("scBell", () => lathe([[0, 0.0], [0.05, 0.0], [0.045, 0.04], [0.025, 0.07], [0.012, 0.08], [0.012, 0.14], [0.02, 0.16], [0, 0.17]], 14)), smetal("brass"), 0.42, 0.755, 0.15);
  rbx(f, SM.flat("#f4f1e6"), 0.12, 0.05, 0.08, -0.5, 0.755, 0.2, { r: 0.01, rTop: 0.01 });
  rbx(f, SM.flat("#6a4a2c"), 0.14, 0.04, 0.06, -0.3, 0.755, 0.22, { r: 0.012, rTop: 0.015 });
  f.geo(cached("scGlass", () => lathe([[0, 0], [0.035, 0], [0.04, 0.11], [0, 0.11]], 14)), smetal("glass"), 0.05, 0.755, 0.18);
  // the teacher's chair
  rbx(f, wood, 0.46, 0.04, 0.44, 0, 0.45, -0.55, { r: 0.02, rTop: 0.015 });
  rbx(f, wood, 0.46, 0.5, 0.04, 0, 0.47, -0.78, { r: 0.02, rTop: 0.03 });
  for (const [x, z] of [[-0.2, -0.36], [0.2, -0.36], [0.2, -0.75], [-0.2, -0.75]]) f.geo(cached("scCLeg", () => new THREE.CylinderGeometry(0.02, 0.02, 0.45, 8).translate(0, 0.225, 0)), wood, x, 0, z);
};
/** ceiling fan hanging from (0, 0, 0) of its anchor: downrod, motor housing, three blades. Returns the rotor group
 *  (spin it about y) -- or the GLB group if a modelled fan exists. */
export const ceilingFan = (parent: THREE.Object3D, anchor: THREE.Matrix4): THREE.Object3D => {
  const rotor = new THREE.Group();
  const g = heroProp("fan", parent, anchor, () => {
    const hold = new THREE.Group(); hold.matrixAutoUpdate = false; hold.matrix.copy(anchor); parent.add(hold);
    const en = smetal("enamel");
    const mesh = (geo: THREE.BufferGeometry, m: THREE.Material, p?: THREE.Object3D, y = 0) => { const o = new THREE.Mesh(geo, m); o.position.y = y; o.castShadow = false; o.receiveShadow = true; (p ?? hold).add(o); return o; };
    mesh(cached("scFanCup", () => lathe([[0, 0], [0.07, 0], [0.06, -0.06], [0, -0.06]], 14)), en);
    mesh(cached("scFanRod", () => new THREE.CylinderGeometry(0.014, 0.014, 0.45, 8).translate(0, -0.285, 0)), en);
    rotor.position.y = -0.5; hold.add(rotor);
    mesh(cached("scFanMotor", () => lathe([[0, 0.07], [0.12, 0.06], [0.15, 0.02], [0.15, -0.03], [0.1, -0.07], [0, -0.075]], 22)), en, rotor);
    const blade = cached("scFanBlade", () => roundBox(0.55, 0.012, 0.12, { r: 0.05, rTop: 0.005, step: 0.6, tile: 1, bottom: true }).translate(0.42, 0, 0).applyMatrix4(new THREE.Matrix4().makeRotationX(0.12)));
    for (let k = 0; k < 3; k++) { const o = mesh(blade, en, rotor, -0.01); o.rotation.y = (k / 3) * TAU; }
  });
  return g ?? rotor;
};
/** tube light on a wall facing +z: holder + glowing tube (self-lit, blooms softly) */
export const tubeLight = (f: Frame, x: number, y: number, on = true, parent?: THREE.Object3D) => {
  rbx(f, smetal("enamel"), 1.25, 0.05, 0.07, x, y - 0.025, 0.035, { r: 0.015, rTop: 0.015 });
  const t = new THREE.Mesh(cached("scTube", () => new THREE.CylinderGeometry(0.02, 0.02, 1.18, 10).rotateZ(Math.PI / 2)),
    new THREE.MeshBasicMaterial({ color: on ? new THREE.Color(1.25, 1.3, 1.32) : new THREE.Color(0.85, 0.87, 0.88), fog: false }));
  t.position.set(...f.w(x, y, 0.09)); t.rotation.y = f.yaw; t.layers.set(NOINK);
  (parent ?? new THREE.Group()).add(t);
};
/** a barred window in a wall facing +z (inside): wooden frame, green iron bars, green shutters folded open inside,
 *  the painted yard outside (self-lit daylight card behind) */
export const barredWindow = (f: Frame, x: number, y0: number, w: number, h: number, yard: THREE.Material, seed: number) => {
  const fr = SM.wood("#6e4a30"), bar = smetal("frame");
  for (const [ww, hh, dx, dy] of [[w + 0.16, 0.08, 0, -0.04], [w + 0.16, 0.08, 0, h - 0.04], [0.08, h, -w / 2, 0], [0.08, h, w / 2, 0]] as [number, number, number, number][])
    rbx(f, fr, ww, hh, 0.14, x + dx, y0 + dy, 0.02, { r: 0.015, rTop: 0.015 });
  for (let k = 1; k < 8; k++) tube(f, bar, [x - w / 2 + (k * w) / 8, y0, 0.0], [x - w / 2 + (k * w) / 8, y0 + h, 0.0], 0.012);
  for (const yy of [y0 + h * 0.35, y0 + h * 0.7]) tube(f, bar, [x - w / 2, yy, -0.01], [x + w / 2, yy, -0.01], 0.01);
  // shutters folded open against the inner wall
  for (const s of [-1, 1]) rbx(f, SM.flat(SPAL.shutter), w / 2, h, 0.04, x + s * (w / 2 + w / 4 + 0.06), y0, 0.05, { r: 0.015, rTop: 0.015 });
  // the sill
  rbx(f, SM.flat("#d8d2c4"), w + 0.3, 0.05, 0.22, x, y0 - 0.06, 0.08, { r: 0.015, rTop: 0.015 });
  // the yard beyond (a self-lit painted card 3 m outside)
  f.geo(cached("scYardQ" + w + h, () => new THREE.PlaneGeometry(w * 2.6, h * 1.9)), yard, x, y0 + h / 2, -3.0);
  void seed;
};
