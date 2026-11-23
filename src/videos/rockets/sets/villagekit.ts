// VILLAGE KIT (owner SETS-B): painted surfaces and builders for the goldsmiths' village, 1330 (research
// VILLAGE_MARKET_MODERN.md): flat-roofed mud houses with soft corners, parapets, lime trim, the red-ochre base band and
// plank doors; open-fronted smithies (charcoal pit with HDR coals, skin bellows, a small anvil in a log, crucible,
// copper pots, thatch awning); the money changer's takht, the tax point, the hitching post, the charas well, the
// bullock cart, rooftop life (charpai, grain bins, dung cakes, cloth lines) and the far plain with the Delhi walls and
// the 4-storey Qutb Minar. Every lit material goes through lam() (two-tone); self-lit coals are unlit HDR on NOINK.
// Painted lines stay thin and light (textures report: ~0.7x the ink width, half its contrast).
import * as THREE from "three";
import { Batch, lam, V } from "../build";
import { ctex, rng } from "../paint";
import { NOINK } from "../ink";
import { twoTone } from "../shade";
import { Frame, TAU, ropeGeo } from "./arch";
import { roundBox, logGeo, blobGeo, thatchSlab, coneThatch, roundWall, fbm } from "./organic";
import type { RoundOpts } from "./organic";
import { heroProp } from "./heroprops";
import type { V3 } from "./types";

type R = () => number;
type G = CanvasRenderingContext2D;
export const U = (r: R, a: number, b: number) => a + (b - a) * r();
export const pick = <T,>(r: R, a: T[]) => a[Math.floor(r() * a.length) % a.length];

// ======================================================================================================
// palette (research §1 + §4)
// ======================================================================================================
// muted, painterly: the research colours with value variation; nothing flat-saturated
export const PAL = {
  mud: "#b8976a", mud2: "#c2a479", mud3: "#a88a62", mudShade: "#8a6f4e", roofMud: "#a98b62",
  lime: "#e8e0cf", ochre: "#9a5a34", thatch: "#c0a262", wood: "#5b4330", wood2: "#7a5a3c", dung: "#5e4a33", dung2: "#7a634a",
  lane: "#d3bf98", sheet: "#efe9dc", copper: "#b06a3b", brass: "#c4a04e", hemp: "#b9a27c", terracotta: "#ad5a3e",
  zebu: "#e7e2d6", hump: "#9c978c", indigo: "#3a4a78", madder: "#9e3a33", turmeric: "#cfa23a", stone: "#a99c88",
};

// ======================================================================================================
// painting helpers (seamless tiles)
// ======================================================================================================
const wrap2 = (W: number, H: number, x: number, y: number, rad: number, fn: (x: number, y: number) => void) => {
  for (const ox of [0, -W, W]) for (const oy of [0, -H, H]) {
    const X = x + ox, Y = y + oy;
    if (X + rad > 0 && X - rad < W && Y + rad > 0 && Y - rad < H) fn(X, Y);
  }
};
const blotch = (g: G, x: number, y: number, rad: number, sx: number, rgb: string, a: number) => {
  g.save(); g.translate(x, y); g.scale(sx, 1);
  const gr = g.createRadialGradient(0, 0, 0, 0, 0, rad);
  gr.addColorStop(0, `rgba(${rgb},${a})`); gr.addColorStop(1, `rgba(${rgb},0)`);
  g.fillStyle = gr; g.fillRect(-rad, -rad, rad * 2, rad * 2);
  g.restore();
};
const hexRgb = (hex: string) => { const n = parseInt(hex.slice(1), 16); return `${(n >> 16) & 255},${(n >> 8) & 255},${n & 255}`; };
const shadeHex = (hex: string, k: number) => {
  const c = new THREE.Color(hex);
  c.r = Math.min(1, c.r * k); c.g = Math.min(1, c.g * k); c.b = Math.min(1, c.b * k);
  return "#" + c.getHexString();
};

// ======================================================================================================
// textures
// ======================================================================================================
/** hand-plastered mud (gobar-mitti): broad soft patches, curved hand smears, straw flecks, pits, a few hairline
 *  cracks. 1024 px = 4 m (wall uv in metres / 4). `k` scales the contrast of the marks. */
export const mudTex = (key: string, base: string, k = 1) => ctex("vkMud_" + key + base, 1024, 1024, (g, r) => {
  const S = 1024;
  g.fillStyle = base; g.fillRect(0, 0, S, S);
  for (let i = 0; i < 26; i++) {
    const x = U(r, 0, S), y = U(r, 0, S), rad = U(r, 90, 260), light = r() > 0.5;
    wrap2(S, S, x, y, rad * 1.6, (xx, yy) => blotch(g, xx, yy, rad, 1.6, light ? "255,244,220" : "120,86,55", (light ? 0.1 : 0.08) * k));
  }
  // hand smears: wide soft arcs (the plasterer's palm), very low contrast
  g.lineCap = "round";
  for (let i = 0; i < 46; i++) {
    const x = U(r, 0, S), y = U(r, 0, S), rad = U(r, 40, 90), a0 = U(r, 0, TAU), light = r() > 0.45;
    wrap2(S, S, x, y, rad + 30, (xx, yy) => {
      g.strokeStyle = light ? `rgba(255,246,226,${0.045 * k})` : `rgba(110,78,48,${0.035 * k})`; g.lineWidth = U(r, 14, 28);
      g.beginPath(); g.arc(xx, yy, rad, a0, a0 + U(r, 0.8, 1.8)); g.stroke();
    });
  }
  // straw flecks (mud plaster is tempered with chopped straw)
  for (let i = 0; i < 520; i++) {
    const x = r() * S, y = r() * S, l = U(r, 5, 13), a = U(r, 0, Math.PI);
    g.strokeStyle = r() < 0.7 ? `rgba(236,214,150,${0.5 * k})` : `rgba(110,84,52,${0.35 * k})`; g.lineWidth = U(r, 1.4, 2.2);
    g.beginPath(); g.moveTo(x, y); g.lineTo(x + Math.cos(a) * l, y + Math.sin(a) * l); g.stroke();
  }
  for (let i = 0; i < 240; i++) { g.fillStyle = `rgba(90,62,40,${0.28 * k})`; g.beginPath(); g.arc(r() * S, r() * S, U(r, 1.2, 2.6), 0, TAU); g.fill(); }
  // hairline cracks
  g.strokeStyle = `rgba(100,72,48,${0.42 * k})`; g.lineWidth = 1.6;
  for (let i = 0; i < 7; i++) {
    let x = U(r, 60, S - 60), y = U(r, 60, S - 220); g.beginPath(); g.moveTo(x, y);
    for (let j = 0; j < 6; j++) { x += U(r, -16, 16); y += U(r, 10, 30); g.lineTo(x, y); }
    g.stroke();
  }
});
/** lime wash (chuna): bright off-white, brush streaks, thin spots where the mud shows through. 512 px = 2 m */
export const limeTex = (key = "", base = PAL.lime) => ctex("vkLime" + key + base, 512, 512, (g, r) => {
  const S = 512;
  g.fillStyle = base; g.fillRect(0, 0, S, S);
  for (let i = 0; i < 60; i++) {
    const y = r() * S, x = r() * S, l = U(r, 60, 200);
    g.strokeStyle = r() < 0.5 ? "rgba(255,255,255,0.22)" : "rgba(170,150,120,0.10)"; g.lineWidth = U(r, 4, 10);
    wrap2(S, S, x, y, l, (xx, yy) => { g.beginPath(); g.moveTo(xx, yy); g.lineTo(xx + l, yy + U(r, -6, 6)); g.stroke(); });
  }
  for (let i = 0; i < 9; i++) { const x = r() * S, y = r() * S, rad = U(r, 10, 34); wrap2(S, S, x, y, rad, (xx, yy) => blotch(g, xx, yy, rad, 1.3, "190,160,118", 0.22)); }
});
/** red-ochre (geru) band: brushed, a little uneven */
export const ochreTex = () => ctex("vkOchre", 512, 128, (g, r) => {
  g.fillStyle = PAL.ochre; g.fillRect(0, 0, 512, 128);
  for (let i = 0; i < 70; i++) {
    const y = r() * 128, x = r() * 512, l = U(r, 40, 160);
    g.strokeStyle = r() < 0.5 ? "rgba(255,214,150,0.12)" : "rgba(80,34,10,0.12)"; g.lineWidth = U(r, 3, 8);
    for (const ox of [0, -512]) { g.beginPath(); g.moveTo(x + ox, y); g.lineTo(x + ox + l, y + U(r, -4, 4)); g.stroke(); }
  }
});
/** packed-earth lane: trodden darker centre, two cart ruts along v, hoof and foot prints, pebbles, straw, dung.
 *  1024 px = 8 m (u across, v along the lane) */
export const laneTex = () => ctex("vkLane", 1024, 1024, (g, r) => {
  const S = 1024;
  g.fillStyle = PAL.lane; g.fillRect(0, 0, S, S);
  for (let i = 0; i < 46; i++) {
    const x = U(r, 0, S), y = U(r, 0, S), rad = U(r, 60, 200), light = r() < 0.5;
    wrap2(S, S, x, y, rad * 1.6, (xx, yy) => blotch(g, xx, yy, rad, 1.6, light ? "246,232,200" : "150,118,78", light ? 0.16 : 0.1));
  }
  for (const cx of [360, 664]) { // cart ruts
    const gr = g.createLinearGradient(cx - 34, 0, cx + 34, 0);
    gr.addColorStop(0, "rgba(130,100,64,0)"); gr.addColorStop(0.5, "rgba(120,90,58,0.38)"); gr.addColorStop(1, "rgba(130,100,64,0)");
    g.fillStyle = gr; g.fillRect(cx - 34, 0, 68, S);
    g.fillStyle = "rgba(250,238,210,0.18)"; g.fillRect(cx + 16, 0, 5, S);
  }
  for (let i = 0; i < 90; i++) { // hoof / foot prints
    const x = U(r, 100, S - 100), y = r() * S, a = U(r, -0.3, 0.3);
    g.save(); g.translate(x, y); g.rotate(a);
    g.fillStyle = "rgba(120,92,60,0.22)"; g.beginPath(); g.ellipse(0, 0, U(r, 5, 9), U(r, 8, 13), 0, 0, TAU); g.fill();
    g.restore();
  }
  for (let i = 0; i < 700; i++) { // pebbles: cream dab + a dark under-shadow
    const x = r() * S, y = r() * S, s = U(r, 1.5, 4.5);
    g.fillStyle = "rgba(110,84,56,0.35)"; g.beginPath(); g.ellipse(x + 1, y + 1.5, s, s * 0.7, 0, 0, TAU); g.fill();
    g.fillStyle = r() < 0.6 ? "rgba(250,240,218,0.75)" : "rgba(200,180,150,0.7)"; g.beginPath(); g.ellipse(x, y, s, s * 0.7, 0, 0, TAU); g.fill();
  }
  g.lineCap = "round";
  for (let i = 0; i < 160; i++) { const x = r() * S, y = r() * S, a = r() * TAU, l = U(r, 8, 20); g.strokeStyle = "rgba(226,196,110,0.55)"; g.lineWidth = 2; g.beginPath(); g.moveTo(x, y); g.lineTo(x + Math.cos(a) * l, y + Math.sin(a) * l); g.stroke(); }
  for (let i = 0; i < 2; i++) { // dung pats
    const x = U(r, 120, S - 120), y = r() * S, s = U(r, 10, 18);
    g.fillStyle = "rgba(94,74,51,0.85)"; g.beginPath(); g.ellipse(x, y, s, s * 0.75, U(r, 0, 3), 0, TAU); g.fill();
    g.fillStyle = "rgba(160,130,95,0.5)"; g.beginPath(); g.ellipse(x - s * 0.25, y - s * 0.2, s * 0.4, s * 0.25, 0, 0, TAU); g.fill();
  }
});
/** open village ground: dusty earth with dry grass patches and tufts; 1024 px = 10 m */
export const groundTex = () => ctex("vkGround", 1024, 1024, (g, r) => {
  const S = 1024;
  g.fillStyle = "#d2bd8e"; g.fillRect(0, 0, S, S);
  for (let i = 0; i < 40; i++) {
    const x = U(r, 0, S), y = U(r, 0, S), rad = U(r, 70, 220), kind = r();
    wrap2(S, S, x, y, rad * 1.5, (xx, yy) => blotch(g, xx, yy, rad, 1.5, kind < 0.4 ? "168,170,96" : kind < 0.7 ? "244,230,196" : "150,120,80", kind < 0.4 ? 0.3 : 0.14));
  }
  g.lineCap = "round";
  for (let i = 0; i < 900; i++) { // dry grass tufts
    const x = r() * S, y = r() * S, n = 3 + Math.floor(r() * 3), dry = r() < 0.55;
    g.strokeStyle = dry ? "rgba(196,170,96,0.75)" : "rgba(122,146,70,0.7)"; g.lineWidth = 1.8;
    for (let k = 0; k < n; k++) { g.beginPath(); g.moveTo(x + k * 2.2, y); g.lineTo(x + k * 2.2 + U(r, -5, 5), y - U(r, 6, 13)); g.stroke(); }
  }
  for (let i = 0; i < 400; i++) { const x = r() * S, y = r() * S, s = U(r, 1.5, 3.5); g.fillStyle = r() < 0.6 ? "rgba(250,240,218,0.7)" : "rgba(110,84,56,0.35)"; g.beginPath(); g.arc(x, y, s, 0, TAU); g.fill(); }
});
/** trampled mud roof: darker, cracked, a few straw bits */
export const roofMudTex = () => ctex("vkRoofMud", 512, 512, (g, r) => {
  const S = 512;
  g.fillStyle = PAL.roofMud; g.fillRect(0, 0, S, S);
  for (let i = 0; i < 18; i++) { const x = r() * S, y = r() * S, rad = U(r, 40, 120); wrap2(S, S, x, y, rad * 1.4, (xx, yy) => blotch(g, xx, yy, rad, 1.4, r() < 0.5 ? "240,222,186" : "110,82,52", 0.12)); }
  g.strokeStyle = "rgba(96,70,44,0.4)"; g.lineWidth = 1.4;
  for (let i = 0; i < 14; i++) { let x = r() * S, y = r() * S; g.beginPath(); g.moveTo(x, y); for (let k = 0; k < 4; k++) { x += U(r, -22, 22); y += U(r, -22, 22); g.lineTo(x, y); } g.stroke(); }
  for (let i = 0; i < 200; i++) { const x = r() * S, y = r() * S, a = r() * TAU, l = U(r, 4, 10); g.strokeStyle = "rgba(232,206,140,0.5)"; g.lineWidth = 1.5; g.beginPath(); g.moveTo(x, y); g.lineTo(x + Math.cos(a) * l, y + Math.sin(a) * l); g.stroke(); }
});
/** golden thatch: layered straw strokes, darker under-layers, a trimmed lower edge band (canvas bottom = eave) */
export const thatchTex = () => ctex("vkThatch", 512, 512, (g, r) => {
  const S = 512;
  g.fillStyle = PAL.thatch; g.fillRect(0, 0, S, S);
  g.lineCap = "round";
  for (let row = 0; row < 7; row++) {
    const y0 = row * (S / 7);
    g.fillStyle = "rgba(120,86,36,0.28)"; g.fillRect(0, y0 + S / 7 - 10, S, 10);
    for (let i = 0; i < 220; i++) {
      const x = r() * S, y = y0 + U(r, 0, S / 7 - 6), l = U(r, 20, 46);
      g.strokeStyle = r() < 0.5 ? "rgba(236,204,120,0.55)" : "rgba(150,110,46,0.45)"; g.lineWidth = U(r, 1.5, 2.6);
      for (const ox of [0, -S, S]) { g.beginPath(); g.moveTo(x + ox, y); g.lineTo(x + ox + U(r, -4, 4), y + l); g.stroke(); }
    }
  }
});
/** straw fringe along a thatch eave: cut-out strands (alpha), canvas top = the eave line */
export const fringeTex = () => ctex("vkFringe", 512, 64, (g, r) => {
  g.clearRect(0, 0, 512, 64);
  g.lineCap = "round";
  for (let i = 0; i < 260; i++) {
    const x = r() * 512, l = U(r, 22, 60);
    g.strokeStyle = r() < 0.55 ? "#d8b466" : "#a8813e"; g.lineWidth = U(r, 2.5, 4.5);
    g.beginPath(); g.moveTo(x, 0); g.lineTo(x + U(r, -6, 6), l); g.stroke();
  }
  g.fillStyle = "#b98f45"; g.fillRect(0, 0, 512, 8);
});
/** plank door (kivad): vertical planks with thin gaps, two battens, iron studs, a chain latch. 256 x 512 */
export const plankDoorTex = (key: string, base = PAL.wood) => ctex("vkDoor" + key + base, 256, 512, (g, r) => {
  const W = 256, H = 512, n = 5, pw = W / n;
  g.fillStyle = shadeHex(base, 0.55); g.fillRect(0, 0, W, H);
  for (let i = 0; i < n; i++) {
    g.fillStyle = shadeHex(base, U(r, 0.92, 1.1)); g.fillRect(i * pw + 2, 0, pw - 4, H);
    for (let k = 0; k < 4; k++) { g.strokeStyle = "rgba(40,24,12,0.18)"; g.lineWidth = 1.5; const x = i * pw + U(r, 6, pw - 6); g.beginPath(); g.moveTo(x, 0); g.lineTo(x + U(r, -3, 3), H); g.stroke(); }
    g.fillStyle = "rgba(255,230,190,0.10)"; g.fillRect(i * pw + 2, 0, 3, H);
  }
  for (const y of [70, 440]) {
    g.fillStyle = shadeHex(base, 0.85); g.fillRect(0, y, W, 34);
    g.fillStyle = "rgba(255,230,190,0.14)"; g.fillRect(0, y, W, 4);
    g.fillStyle = "rgba(30,16,8,0.4)"; g.fillRect(0, y + 30, W, 4);
    for (let x = 14; x < W; x += 30) { g.fillStyle = "#2e2b2c"; g.beginPath(); g.arc(x, y + 17, 5, 0, TAU); g.fill(); g.fillStyle = "rgba(220,220,220,0.5)"; g.beginPath(); g.arc(x - 1.5, y + 15.5, 1.8, 0, TAU); g.fill(); }
  }
  g.strokeStyle = "#2e2b2c"; g.lineWidth = 5; g.beginPath(); g.moveTo(W - 40, 250); g.lineTo(W - 20, 262); g.lineTo(W - 40, 274); g.stroke(); // chain latch
  g.fillStyle = "#2e2b2c"; g.beginPath(); g.arc(W - 46, 262, 9, 0, TAU); g.fill();
});
/** inside of a dark room seen through a doorway: warm brown dusk with a lighter floor patch near the door */
export const darkRoomTex = () => ctex("vkDarkRoom", 256, 512, (g) => {
  const gr = g.createLinearGradient(0, 0, 0, 512);
  gr.addColorStop(0, "#2a1f22"); gr.addColorStop(0.7, "#3a2b26"); gr.addColorStop(1, "#5a4232");
  g.fillStyle = gr; g.fillRect(0, 0, 256, 512);
  g.fillStyle = "rgba(255,220,170,0.08)"; g.beginPath(); g.ellipse(128, 520, 150, 90, 0, 0, TAU); g.fill();
});
/** smoke-blackened smithy wall: mud below, soot rising toward the top, darker plumes above the hearth */
export const sootTex = (base = "#8a6e50") => ctex("vkSoot" + base, 512, 512, (g, r) => {
  const S = 512;
  g.fillStyle = base; g.fillRect(0, 0, S, S);
  const gr = g.createLinearGradient(0, S, 0, 0);
  gr.addColorStop(0, "rgba(40,28,24,0.25)"); gr.addColorStop(0.45, "rgba(40,28,24,0.5)"); gr.addColorStop(1, "rgba(30,22,22,0.78)");
  g.fillStyle = gr; g.fillRect(0, 0, S, S);
  for (let i = 0; i < 16; i++) { const x = r() * S, y = U(r, 0, S * 0.6), rad = U(r, 30, 110); wrap2(S, S, x, y, rad * 1.2, (xx, yy) => blotch(g, xx, yy, rad, 0.8, "26,18,18", 0.22)); }
  for (let i = 0; i < 300; i++) { g.fillStyle = "rgba(236,214,150,0.25)"; g.fillRect(r() * S, U(r, S * 0.4, S), 2, 5); }
});
/** sheepskin bellows: tan hide, pale belly, wrinkles, a dark stitched seam, fur at the mouth (canvas left = mouth) */
export const hideTex = () => ctex("vkHide", 512, 256, (g, r) => {
  const W = 512, H = 256;
  const gr = g.createLinearGradient(0, 0, 0, H);
  gr.addColorStop(0, "#c49a68"); gr.addColorStop(0.55, "#b4854f"); gr.addColorStop(1, "#d8bf96");
  g.fillStyle = gr; g.fillRect(0, 0, W, H);
  g.lineCap = "round";
  for (let i = 0; i < 40; i++) { // wrinkles
    const x = U(r, 60, W - 20), y = U(r, 20, H - 20), l = U(r, 20, 60);
    g.strokeStyle = r() < 0.6 ? "rgba(90,58,30,0.35)" : "rgba(255,236,200,0.3)"; g.lineWidth = U(r, 2, 4);
    g.beginPath(); g.arc(x, y + l, l, -Math.PI * 0.62, -Math.PI * 0.38); g.stroke();
  }
  g.strokeStyle = "rgba(70,44,24,0.7)"; g.lineWidth = 4; g.beginPath(); g.moveTo(40, H * 0.52); g.lineTo(W, H * 0.52); g.stroke();
  for (let x = 50; x < W; x += 18) { g.lineWidth = 2; g.beginPath(); g.moveTo(x, H * 0.52 - 7); g.lineTo(x + 6, H * 0.52 + 7); g.stroke(); }
  for (let i = 0; i < 160; i++) { const y = r() * H, l = U(r, 8, 26); g.strokeStyle = r() < 0.5 ? "#e8d6b4" : "#9a7444"; g.lineWidth = 3; g.beginPath(); g.moveTo(0, y); g.lineTo(l, y + U(r, -5, 5)); g.stroke(); }
});
/** dung cake with palm prints */
export const dungTex = () => ctex("vkDung", 128, 128, (g, r) => {
  g.fillStyle = PAL.dung; g.fillRect(0, 0, 128, 128);
  for (let i = 0; i < 5; i++) { g.strokeStyle = "rgba(150,120,86,0.45)"; g.lineWidth = 4; g.beginPath(); g.arc(64 + U(r, -6, 6), 96, 22 + i * 9, Math.PI * 1.15, Math.PI * 1.85); g.stroke(); }
  for (let i = 0; i < 30; i++) { g.fillStyle = "rgba(200,170,110,0.45)"; g.fillRect(r() * 128, r() * 128, 6, 2); }
});
/** woven reed basket (tokri) */
export const basketTex = () => ctex("vkBasket", 256, 128, (g) => {
  g.fillStyle = "#c9a464"; g.fillRect(0, 0, 256, 128);
  for (let y = 0; y < 128; y += 10) for (let x = 0; x < 256; x += 16) {
    const o = (y / 10) % 2 ? 8 : 0;
    g.fillStyle = "rgba(255,236,186,0.35)"; g.fillRect(x + o + 1, y + 1, 12, 4);
    g.fillStyle = "rgba(96,66,28,0.3)"; g.fillRect(x + o + 1, y + 6, 12, 3);
  }
  g.fillStyle = "#8a6a36"; g.fillRect(0, 0, 256, 7);
});
/** white cotton sheet (chaddar) with a woven red-indigo border near both long edges */
export const sheetTex = () => ctex("vkSheet", 512, 512, (g, r) => {
  g.fillStyle = PAL.sheet; g.fillRect(0, 0, 512, 512);
  for (let y = 0; y < 512; y += 12) { g.fillStyle = "rgba(190,180,160,0.10)"; g.fillRect(0, y, 512, 5); }
  for (let i = 0; i < 18; i++) { g.strokeStyle = "rgba(170,160,140,0.18)"; g.lineWidth = 3; const x = r() * 512; g.beginPath(); g.moveTo(x, 0); g.quadraticCurveTo(x + U(r, -60, 60), 256, x + U(r, -40, 40), 512); g.stroke(); }
  for (const y of [22, 470]) { g.fillStyle = "#a8322d"; g.fillRect(0, y, 512, 8); g.fillStyle = "#2d3f73"; g.fillRect(0, y + 12, 512, 5); }
});
/** bolster (gol takiya): white cotton with thin grey-blue stripes along the roll, tied ends */
export const bolsterTex = () => ctex("vkBolster", 256, 256, (g) => {
  g.fillStyle = "#f4efe2"; g.fillRect(0, 0, 256, 256);
  for (let x = 0; x < 256; x += 24) { g.fillStyle = "rgba(90,110,150,0.28)"; g.fillRect(x, 0, 4, 256); }
  for (const y of [14, 242]) { g.fillStyle = "#a8322d"; g.fillRect(0, y - 6, 256, 12); }
});
/** the Sultan's decree (farman): cream paper, gold header band, big ABSTRACT calligraphy-like swirls (no letters,
 *  no real script), a red seal with a ribbon, nail heads in the corners. 384 x 512 */
export const decreeTex = () => ctex("vkDecree", 384, 512, (g, r) => {
  const W = 384, H = 512;
  g.fillStyle = "#f1e3bf"; g.fillRect(0, 0, W, H);
  for (let i = 0; i < 10; i++) blotch(g, U(r, 0, W), U(r, 0, H), U(r, 40, 120), 1.2, "200,170,110", 0.12);
  g.strokeStyle = "#b3832a"; g.lineWidth = 6; g.strokeRect(14, 14, W - 28, H - 28);
  g.strokeStyle = "#8a2a22"; g.lineWidth = 2; g.strokeRect(24, 24, W - 48, H - 48);
  g.fillStyle = "#c9993a"; g.fillRect(30, 30, W - 60, 46);
  g.strokeStyle = "#8a5a18"; g.lineWidth = 2.5;
  for (let x = 44; x < W - 44; x += 22) { g.beginPath(); g.arc(x, 53, 8, 0, TAU); g.stroke(); }
  // swirl "lines": long flowing strokes with loops and dots, right to left, like written lines (no letter shapes)
  g.strokeStyle = "#2a1c1a"; g.lineCap = "round"; g.lineJoin = "round";
  for (let line = 0; line < 6; line++) {
    const y = 120 + line * 52;
    g.lineWidth = line === 0 ? 7 : 5;
    g.beginPath(); g.moveTo(W - 46, y);
    let x = W - 46;
    while (x > 56) {
      const step = U(r, 26, 44), up = U(r, 10, 26);
      g.bezierCurveTo(x - step * 0.3, y - up, x - step * 0.7, y + up * 0.6, x - step, y);
      x -= step;
      if (r() < 0.35) { g.moveTo(x, y); g.arc(x - 6, y - 12, 6, 0, TAU * 0.85); g.moveTo(x, y); }
    }
    g.stroke();
    for (let k = 0; k < 4; k++) { g.fillStyle = "#2a1c1a"; g.beginPath(); g.arc(U(r, 70, W - 70), y - U(r, 16, 24), 3.5, 0, TAU); g.fill(); }
  }
  // seal + ribbon
  g.fillStyle = "#a8322d"; g.beginPath(); g.moveTo(W / 2 - 20, 440); g.lineTo(W / 2 - 34, 500); g.lineTo(W / 2 - 14, 486); g.lineTo(W / 2, 500); g.lineTo(W / 2 + 6, 440); g.fill();
  g.fillStyle = "#c0392b"; g.beginPath(); g.arc(W / 2, 430, 34, 0, TAU); g.fill();
  g.strokeStyle = "#7a1a14"; g.lineWidth = 4; g.beginPath(); g.arc(W / 2, 430, 26, 0, TAU); g.stroke();
  g.lineWidth = 3; g.beginPath(); g.arc(W / 2 + 4, 430, 12, 0.5, TAU * 0.85); g.stroke();
  for (const [x, y] of [[30, 30], [W - 30, 30], [30, H - 30], [W - 30, H - 30]]) { g.fillStyle = "#3a3436"; g.beginPath(); g.arc(x, y, 7, 0, TAU); g.fill(); g.fillStyle = "rgba(230,230,230,0.6)"; g.beginPath(); g.arc(x - 2, y - 2, 2.5, 0, TAU); g.fill(); }
});
/** folk wall art (mandana-like, white lime on mud): v = 0 sun disc + triangles, 1 = a vine with dots, 2 = a pair of
 *  peacock-like birds. Alpha cut-out decal. */
export const wallArtTex = (v: number) => ctex("vkArt" + v, 256, 256, (g) => {
  g.clearRect(0, 0, 256, 256);
  g.strokeStyle = "#f6f0e2"; g.fillStyle = "#f6f0e2"; g.lineCap = "round"; g.lineJoin = "round"; g.lineWidth = 7;
  if (v === 0) {
    g.beginPath(); g.arc(128, 120, 34, 0, TAU); g.stroke();
    for (let k = 0; k < 12; k++) { const a = (k / 12) * TAU; g.beginPath(); g.moveTo(128 + Math.cos(a) * 46, 120 + Math.sin(a) * 46); g.lineTo(128 + Math.cos(a) * 66, 120 + Math.sin(a) * 66); g.stroke(); }
    g.beginPath(); g.arc(128, 120, 12, 0, TAU); g.fill();
    for (let x = 24; x < 240; x += 36) { g.beginPath(); g.moveTo(x, 232); g.lineTo(x + 16, 204); g.lineTo(x + 32, 232); g.stroke(); }
  } else if (v === 1) {
    g.beginPath(); g.moveTo(20, 128); for (let x = 20; x <= 236; x += 4) g.lineTo(x, 128 + Math.sin(x * 0.06) * 26); g.stroke();
    for (let x = 34; x < 236; x += 52) { g.beginPath(); g.ellipse(x, 128 + Math.sin(x * 0.06) * 26 - 30, 9, 18, 0.4, 0, TAU); g.stroke(); g.beginPath(); g.arc(x + 20, 128 + Math.sin((x + 20) * 0.06) * 26 + 30, 6, 0, TAU); g.fill(); }
  } else {
    for (const s of [-1, 1]) {
      g.save(); g.translate(128 + s * 58, 150); g.scale(s, 1);
      g.beginPath(); g.ellipse(0, 0, 30, 20, -0.2, 0, TAU); g.stroke();
      g.beginPath(); g.moveTo(-16, -12); g.quadraticCurveTo(-30, -50, -12, -64); g.stroke();
      g.beginPath(); g.arc(-12, -68, 7, 0, TAU); g.fill();
      for (let k = 0; k < 4; k++) { g.beginPath(); g.moveTo(26, 0); g.quadraticCurveTo(56, -30 + k * 18, 66, -40 + k * 22); g.stroke(); }
      g.restore();
    }
    g.beginPath(); g.arc(128, 200, 10, 0, TAU); g.fill();
  }
});
/** small Lakhori bricks with lime mortar (well parapet): 1024 px = 2 m */
export const brickTex = () => ctex("vkBrick", 1024, 1024, (g, r) => {
  const S = 1024, BH = 26, BW = 104, J = 5;
  g.fillStyle = "#e6d3b0"; g.fillRect(0, 0, S, S);
  for (let row = 0; row * BH < S; row++) {
    const off = (row % 2) * BW / 2;
    for (let i = -1; i < S / BW + 1; i++) {
      const x = i * BW + off;
      g.fillStyle = pick(r, ["#b8603e", "#ad5636", "#c26a46", "#a9543a", "#bb6844"]);
      g.fillRect(x + J / 2, row * BH + J / 2, BW - J, BH - J);
      g.fillStyle = "rgba(255,226,196,0.14)"; g.fillRect(x + J, row * BH + J / 2, BW - 2 * J, 3);
    }
  }
});
/** wheat / barley / ploughed / sugarcane-ground crop rows: 1024 px = 12 m, rows along v */
export type Crop = "wheat" | "barley" | "fallow" | "cane";
const CROP: Record<Crop, { base: string; row: string; hi: string; spot: string }> = {
  wheat: { base: "#b7a866", row: "#94884a", hi: "#cfc28a", spot: "#a69858" },
  barley: { base: "#b7b074", row: "#999258", hi: "#d0cb98", spot: "#aba468" },
  fallow: { base: "#a28462", row: "#86694c", hi: "#b99c7a", spot: "#977a58" },
  cane: { base: "#6c5a3c", row: "#584830", hi: "#7c8a46", spot: "#5f7a38" },
};
export const cropTex = (c: Crop) => ctex("vkCrop" + c, 1024, 1024, (g, r) => {
  const S = 1024, P = CROP[c];
  g.fillStyle = P.base; g.fillRect(0, 0, S, S);
  for (let i = 0; i < 20; i++) { const x = r() * S, y = r() * S, rad = U(r, 80, 240); wrap2(S, S, x, y, rad * 1.5, (xx, yy) => blotch(g, xx, yy, rad, 1.5, hexRgb(r() < 0.5 ? P.hi : P.spot), 0.22)); }
  for (let x = 0; x < S; x += 21) { // rows
    g.fillStyle = P.row; g.globalAlpha = 0.55; g.fillRect(x, 0, 6, S);
    g.fillStyle = P.hi; g.globalAlpha = 0.4; g.fillRect(x + 9, 0, 4, S);
    g.globalAlpha = 1;
  }
  if (c === "wheat" || c === "barley") for (let i = 0; i < 1600; i++) { const x = r() * S, y = r() * S; g.fillStyle = r() < 0.5 ? P.hi : P.spot; g.fillRect(x, y, 3, 6); }
});
/** the far plain, a patchwork of rabi fields (golden wheat, pale barley, green cane and fodder, ploughed earth), bunds
 *  and tree clumps; 2048 px over the whole plane (several hundred metres) */
export const plainTex = () => ctex("vkPlain", 2048, 2048, (g, r) => {
  const S = 2048, pal = ["#b9a668", "#a9a46c", "#8c9a5e", "#7e9258", "#87985c", "#a08a68", "#bfa96a", "#94a064"];
  g.fillStyle = "#a8a46e"; g.fillRect(0, 0, S, S);
  const N = 14, cell = S / N, pts: [number, number][][] = [];
  for (let j = 0; j <= N; j++) { pts.push([]); for (let i = 0; i <= N; i++) pts[j].push([i * cell + (i % N ? U(r, -36, 36) : 0), j * cell + (j % N ? U(r, -36, 36) : 0)]); }
  for (let j = 0; j < N; j++) for (let i = 0; i < N; i++) {
    const a = pts[j][i], b = pts[j][i + 1], c = pts[j + 1][i + 1], d = pts[j + 1][i];
    g.beginPath(); g.moveTo(...a); g.lineTo(...b); g.lineTo(...c); g.lineTo(...d); g.closePath();
    const col = pick(r, pal); g.fillStyle = col; g.fill();
    g.save(); g.clip();
    const ang = r() < 0.5 ? 0 : Math.PI / 2;
    g.translate((a[0] + c[0]) / 2, (a[1] + c[1]) / 2); g.rotate(ang);
    for (let k = -cell; k < cell; k += 9) { g.fillStyle = "rgba(90,70,30,0.12)"; g.fillRect(-cell, k, cell * 2, 3); }
    g.restore();
    g.strokeStyle = "rgba(150,120,80,0.7)"; g.lineWidth = 4; g.stroke();
  }
  for (let i = 0; i < 300; i++) { // tree clumps on the bunds
    const j = Math.floor(r() * N), k = Math.floor(r() * N), a = pts[j][k], b = pts[j][k + 1], t2 = r();
    const x = a[0] + (b[0] - a[0]) * t2, y = a[1] + (b[1] - a[1]) * t2, rad = U(r, 5, 11);
    g.fillStyle = "rgba(70,80,50,0.35)"; g.beginPath(); g.ellipse(x + 3, y + 4, rad, rad * 0.8, 0, 0, TAU); g.fill();
    g.fillStyle = pick(r, ["#5f8a3e", "#6a9444", "#577e38"]); g.beginPath(); g.arc(x, y, rad, 0, TAU); g.fill();
  }
});
/** standing crop side (wheat / barley ears, sugarcane stalks): cut-out strip, canvas bottom = ground */
export const cropSideTex = (c: "wheat" | "barley" | "cane") => ctex("vkCropSide" + c, 512, 256, (g, r) => {
  g.clearRect(0, 0, 512, 256);
  const P = c === "cane" ? { stem: "#6f9a3c", hi: "#9cc45a", dark: "#4f7a2c" } : c === "wheat" ? { stem: "#c9a440", hi: "#f0d27a", dark: "#a07c2c" } : { stem: "#b5b45a", hi: "#dcd890", dark: "#8e8c3e" };
  g.lineCap = "round";
  const n = c === "cane" ? 46 : 150;
  for (let i = 0; i < n; i++) {
    const x = r() * 512, top = c === "cane" ? U(r, 10, 60) : U(r, 70, 120), lean = U(r, -12, 12);
    g.strokeStyle = r() < 0.4 ? P.dark : P.stem; g.lineWidth = c === "cane" ? U(r, 6, 9) : U(r, 2, 3);
    g.beginPath(); g.moveTo(x, 256); g.quadraticCurveTo(x + lean * 0.3, (256 + top) / 2, x + lean, top); g.stroke();
    if (c === "cane") {
      for (let k = 0; k < 3; k++) { // long arching leaves
        const y = U(r, top, 200), s = r() < 0.5 ? -1 : 1, L = U(r, 50, 110);
        g.strokeStyle = r() < 0.5 ? P.hi : P.stem; g.lineWidth = U(r, 4, 7);
        g.beginPath(); g.moveTo(x, y); g.quadraticCurveTo(x + s * L * 0.6, y - 30, x + s * L, y + U(r, 10, 40)); g.stroke();
      }
      for (let y = 220; y > top + 20; y -= 34) { g.strokeStyle = "rgba(60,80,30,0.6)"; g.lineWidth = 2; g.beginPath(); g.moveTo(x - 4, y); g.lineTo(x + 4, y); g.stroke(); }
    } else {
      g.fillStyle = r() < 0.5 ? P.hi : P.stem; // ear
      g.save(); g.translate(x + lean, top); g.rotate(lean * 0.02);
      g.beginPath(); g.ellipse(0, -10, 4.5, 14, 0, 0, TAU); g.fill();
      if (c === "barley") { g.strokeStyle = P.hi; g.lineWidth = 1.2; for (let k = 0; k < 4; k++) { g.beginPath(); g.moveTo(0, -18); g.lineTo(-8 + k * 5, -40); g.stroke(); } }
      g.restore();
    }
  }
});
/** glowing charcoal (unlit, used with an HDR colour gain): black lumps, red-orange hot seams, yellow cores */
export const coalTex = () => ctex("vkCoal", 256, 256, (g, r) => {
  g.fillStyle = "#3a1208"; g.fillRect(0, 0, 256, 256);
  const gr = g.createRadialGradient(128, 128, 10, 128, 128, 128);
  gr.addColorStop(0, "rgba(255,200,90,0.95)"); gr.addColorStop(0.5, "rgba(240,90,20,0.75)"); gr.addColorStop(1, "rgba(120,20,5,0.2)");
  g.fillStyle = gr; g.fillRect(0, 0, 256, 256);
  for (let i = 0; i < 60; i++) {
    const x = r() * 256, y = r() * 256, s = U(r, 10, 22), d = Math.hypot(x - 128, y - 128) / 128;
    g.fillStyle = d < 0.5 && r() < 0.5 ? "#5a1c0c" : "#1e0c08";
    g.beginPath(); for (let k = 0; k < 6; k++) { const a = (k / 6) * TAU + r() * 0.4, rr = s * U(r, 0.7, 1.1); g.lineTo(x + Math.cos(a) * rr, y + Math.sin(a) * rr); } g.closePath(); g.fill();
  }
});
/** wooden lattice grill for small windows */
export const grillTex = () => ctex("vkGrill", 128, 128, (g) => {
  g.fillStyle = "#2a1f22"; g.fillRect(0, 0, 128, 128);
  g.fillStyle = PAL.wood2;
  for (let x = 10; x < 128; x += 28) g.fillRect(x, 0, 10, 128);
  g.fillRect(0, 56, 128, 10);
});

// ======================================================================================================
// materials (cached through lam: two-tone light, lamp glow, ink)
// ======================================================================================================
export const M = {
  mud: (c = PAL.mud) => lam("vkMud" + c, () => ({ map: mudTex("w", c) })),
  mudRoof: () => lam("vkRoofMud", () => ({ map: roofMudTex() })),
  lime: (c = PAL.lime) => lam("vkLime" + c, () => ({ map: limeTex("", c) })),
  ochre: () => lam("vkOchre", () => ({ map: ochreTex() })),
  lane: () => lam("vkLane", () => ({ map: laneTex() })),
  ground: () => lam("vkGround", () => ({ map: groundTex() })),
  thatch: () => lam("vkThatch", () => ({ map: thatchTex(), side: THREE.DoubleSide })),
  fringe: () => lam("vkFringe", () => ({ map: fringeTex(), alphaTest: 0.5, side: THREE.DoubleSide })),
  door: (c = PAL.wood) => lam("vkDoor" + c, () => ({ map: plankDoorTex("d", c) })),
  dark: () => lam("vkDarkRoom", () => ({ map: darkRoomTex() })),
  // the smithy interior sits in deep shade: these half-mirror the sky less (else the HDRI turns soot / hide navy-violet)
  soot: () => lam("vkSoot", () => ({ map: sootTex() }), { env: 0.35 }),
  hide: () => lam("vkHide", () => ({ map: hideTex() }), { env: 0.3 }),
  dung: () => lam("vkDung", () => ({ map: dungTex() })),
  basket: () => lam("vkBasket", () => ({ map: basketTex(), side: THREE.DoubleSide })),
  sheet: () => lam("vkSheet", () => ({ map: sheetTex() })),
  bolster: () => lam("vkBolster", () => ({ map: bolsterTex() })),
  decree: () => lam("vkDecree", () => ({ map: decreeTex(), emissive: new THREE.Color(0.08, 0.07, 0.05), emissiveMap: decreeTex() })),
  art: (v: number) => lam("vkArt" + v, () => ({ map: wallArtTex(v), alphaTest: 0.5, transparent: false })),
  brick: () => lam("vkBrick", () => ({ map: brickTex() })),
  crop: (c: Crop) => lam("vkCrop" + c, () => ({ map: cropTex(c) })),
  cropSide: (c: "wheat" | "barley" | "cane") => lam("vkCropSide" + c, () => ({ map: cropSideTex(c), alphaTest: 0.5, side: THREE.DoubleSide })),
  plain: () => lam("vkPlain", () => ({ map: plainTex() })),
  grill: () => lam("vkGrill", () => ({ map: grillTex() })),
  flat: (c: string) => lam("vkFlat" + c, () => ({ color: c })),
  wood: (c = PAL.wood2) => lam("vkWood" + c, () => ({ map: woodGrainTex(c) })),
  stone: () => lam("vkStone", () => ({ map: mudTex("st", PAL.stone, 0.6) })),
  clay: () => lam("vkClay", () => ({ map: mudTex("cl", PAL.terracotta, 0.5) })),
  clayHearth: () => lam("vkClayH", () => ({ map: hearthTex() })),
  awnCloth: (seed: number) => clothMat(seed),
};
/** striped cotton awning cloth (stripes run down the slope) */
export const stripeTex = (a: string, b: string) => ctex("vkStripe" + a + b, 256, 256, (g, r) => {
  for (let x = 0; x < 256; x += 32) { g.fillStyle = (x / 32) % 2 ? a : b; g.fillRect(x, 0, 32, 256); }
  for (let i = 0; i < 30; i++) { g.fillStyle = "rgba(60,30,20,0.06)"; g.fillRect(r() * 256, r() * 256, U(r, 20, 80), 3); }
  g.fillStyle = "rgba(255,255,255,0.10)"; for (let y = 0; y < 256; y += 6) g.fillRect(0, y, 256, 1);
});
/** PERIOD CLOTH (replaces the candy stripes): hand-loomed cotton, undyed or dyed madder / indigo, block-printed in the
 *  Gujarati manner known from the 13th-14th c. Fustat finds: a border band of rosettes between thin rules along the
 *  HEM (canvas bottom, v = 0), small half-drop butis over the field, a slight print misregistration, uneven dye.
 *  512 px = 1.25 m. base = cloth, a = main print colour, b = second colour. */
export const blockPrintTex = (key: string, base: string, a: string, b: string) => ctex("vkBlock" + key + base + a + b, 512, 512, (g, r) => {
  const W = 512, H = 512;
  g.fillStyle = base; g.fillRect(0, 0, W, H);
  for (let i = 0; i < 14; i++) { const x = r() * W, y = r() * H, rad = U(r, 60, 160); wrap2(W, H, x, y, rad, (xx, yy) => blotch(g, xx, yy, rad, 1.6, r() < 0.5 ? "255,250,235" : "90,60,40", 0.06)); }
  for (let y = 0; y < H; y += 4) { g.fillStyle = "rgba(255,255,255,0.05)"; g.fillRect(0, y, W, 1.5); }
  for (let x = 0; x < W; x += 4) { g.fillStyle = "rgba(0,0,0,0.03)"; g.fillRect(x, 0, 1.5, H); }
  const rosette = (x: number, y: number, s: number, c1: string, c2: string) => {
    g.fillStyle = c1;
    for (let k = 0; k < 6; k++) { const ang = (k / 6) * TAU; g.beginPath(); g.ellipse(x + Math.cos(ang) * s * 0.55, y + Math.sin(ang) * s * 0.55, s * 0.42, s * 0.24, ang, 0, TAU); g.fill(); }
    g.fillStyle = c2; g.beginPath(); g.arc(x + 1.5, y - 1, s * 0.26, 0, TAU); g.fill();       // second block, a hair off
  };
  // the field: half-drop butis
  for (let row = 0; row < 5; row++) for (let col = 0; col < 6; col++) {
    const x = col * (W / 6) + (row % 2 ? W / 12 : 0) + U(r, -2, 2), y = 40 + row * 74 + U(r, -2, 2);
    if (y > H - 130) continue;
    g.fillStyle = a; g.beginPath(); g.moveTo(x, y - 11); g.lineTo(x + 8, y); g.lineTo(x, y + 11); g.lineTo(x - 8, y); g.closePath(); g.fill();
    g.fillStyle = b; g.beginPath(); g.arc(x + 1, y, 3.2, 0, TAU); g.fill();
  }
  // the border band along the hem: rules + a row of rosettes + a dotted edge
  const by = H - 96;
  g.fillStyle = a; g.fillRect(0, by, W, 6); g.fillRect(0, H - 18, W, 6);
  g.fillStyle = b; g.fillRect(0, by + 10, W, 3); g.fillRect(0, H - 26, W, 3);
  for (let x = 32; x < W; x += 64) rosette(x, by + 42, 26, a, b);
  for (let x = 8; x < W; x += 16) { g.fillStyle = b; g.beginPath(); g.arc(x, H - 6, 3, 0, TAU); g.fill(); }
});
/** a sagging cloth canopy: from its back edge (y 0, z 0) out to the front hem (y -drop, z len), width w (x centred);
 *  sags `sag` m in the middle, the free side edges droop a little; uv u = x / 1.25, v = distance from the hem / 1.25 */
export const clothCanopy = (w: number, len: number, drop: number, sag: number, seed = 0) => {
  const nx = 16, nz = 10, pos: number[] = [], uv: number[] = [], idx: number[] = [];
  for (let j = 0; j <= nz; j++) for (let i = 0; i <= nx; i++) {
    const t = j / nz, u = i / nx, x = (u - 0.5) * w, side = Math.abs(u - 0.5) * 2;
    const y = -drop * t - sag * Math.sin(Math.PI * t) * (1 - 0.35 * side * side) - 0.05 * side ** 4 * t + 0.012 * fbm(x * 2, t * 3, seed, seed);
    pos.push(x, y, len * t); uv.push(x / 1.25, (len * (1 - t)) / 1.25);
  }
  for (let j = 0; j < nz; j++) for (let i = 0; i < nx; i++) { const p0 = j * (nx + 1) + i, p1 = p0 + nx + 1; idx.push(p0, p1, p0 + 1, p0 + 1, p1, p1 + 1); }
  const g = new THREE.BufferGeometry();
  g.setAttribute("position", new THREE.Float32BufferAttribute(pos, 3)); g.setAttribute("uv", new THREE.Float32BufferAttribute(uv, 2)); g.setIndex(idx);
  g.computeVertexNormals();
  return g;
};
/** the hanging printed hem (valance) under a canopy's front edge: a wavy cloth strip w x h hanging from y 0 */
export const clothHem = (w: number, h: number, seed = 0) => {
  const g = new THREE.PlaneGeometry(w, h, 24, 3).translate(0, -h / 2, 0), p = g.attributes.position as THREE.BufferAttribute, uv = g.attributes.uv as THREE.BufferAttribute;
  for (let i = 0; i < p.count; i++) { const x = p.getX(i), y = p.getY(i); p.setZ(i, 0.025 * Math.sin(x * 9 + seed) * (-y / h + 0.3)); uv.setXY(i, (x + w / 2) / 1.25, (uv.getY(i) * h) / 1.25 * 1.0); }
  g.computeVertexNormals();
  return g;
};
/** period cloth materials: 0 undyed cotton with a madder + indigo print, 1 indigo with a white resist print, 2 madder
 *  with an off-white print (cloth: soft sheen, no metal) */
export const PERIOD_CLOTH: [string, string, string][] = [["#e2d6bd", "#9a3a2e", "#3a4a78"], ["#3e4f7c", "#e6dcc6", "#9a3a2e"], ["#9a3e32", "#ecdfc6", "#3a4a78"]];
export const clothMat = (k: number) => { const [base, a, b] = PERIOD_CLOTH[((k % 3) + 3) % 3]; return lamCloth("vkCloth" + k % 3, blockPrintTex("p" + (k % 3), base, a, b)); };
const clothMats = new Map<string, THREE.Material>();
const lamCloth = (key: string, map: THREE.Texture) => {
  let m = clothMats.get(key);
  if (!m) { m = twoTone(new THREE.MeshLambertMaterial({ map, side: THREE.DoubleSide }), 1, { sheen: 0.35, wrap: 0.2, rough: 0.9 }); clothMats.set(key, m); }
  return m;
};
/** clay hearth: fired-clay red-brown, soot-blackened toward the top rim */
export const hearthTex = () => ctex("vkHearthT", 512, 512, (g, r) => {
  g.fillStyle = "#9a5a3c"; g.fillRect(0, 0, 512, 512);
  for (let i = 0; i < 20; i++) { const x = r() * 512, y = r() * 512, rad = U(r, 40, 120); wrap2(512, 512, x, y, rad, (xx, yy) => blotch(g, xx, yy, rad, 1.3, r() < 0.5 ? "230,170,130" : "70,40,30", 0.14)); }
  const gr = g.createLinearGradient(0, 0, 0, 512);
  gr.addColorStop(0, "rgba(30,20,18,0.62)"); gr.addColorStop(0.35, "rgba(30,20,18,0.18)"); gr.addColorStop(1, "rgba(30,20,18,0)");
  g.fillStyle = gr; g.fillRect(0, 0, 512, 512);
});
/** wood with soft grain (posts, beams, takht): 256 px = 1 m along v */
export const woodGrainTex = (base: string) => ctex("vkWoodG" + base, 256, 256, (g, r) => {
  g.fillStyle = base; g.fillRect(0, 0, 256, 256);
  for (let i = 0; i < 26; i++) {
    const x = r() * 256, dark = r() < 0.7;
    g.strokeStyle = dark ? "rgba(50,28,14,0.18)" : "rgba(255,232,196,0.12)"; g.lineWidth = U(r, 1.5, 3.5);
    g.beginPath(); g.moveTo(x, 0); for (let y = 0; y <= 256; y += 32) g.lineTo(x + Math.sin(y * 0.03 + i) * U(r, 2, 5), y); g.stroke();
  }
});
/** shiny metals (one soft highlight, as the reference paints copper pots and iron) */
const phong = new Map<string, THREE.Material>();
export const metal = (key: "copper" | "brass" | "iron" | "copperDark", ) => {
  let m = phong.get(key);
  if (!m) {
    const spec: Record<string, [string, string, number]> = {
      copper: ["#b8683a", "#ffd2a8", 34], copperDark: ["#8e4a2a", "#e0a070", 24], brass: ["#c9a043", "#fff0b0", 40], iron: ["#4f4c49", "#bdbcbc", 22],
    };
    const [c, s, sh] = spec[key];
    // forged iron is blackened (scale), so it shades as a dark dielectric with a soft highlight: as a mirror metal in the
    // smithy shade it showed only the blue sky and every anvil read as a blue box
    m = twoTone(new THREE.MeshPhongMaterial({ color: c, specular: s, shininess: sh }), 0.25, key === "iron" ? { metal: 0, rough: 0.42, spec: 0.06, env: 0.5 } : {});
    phong.set(key, m);
  }
  return m;
};
/** unlit HDR glow material (coals, molten copper): NOINK meshes only */
export const glowMat = (col: [number, number, number], map?: THREE.Texture) =>
  new THREE.MeshBasicMaterial({ color: new THREE.Color(...col), map: map ?? null, fog: false, toneMapped: true });

// ======================================================================================================
// geometry
// ======================================================================================================
const geoCache = new Map<string, THREE.BufferGeometry>();
export const cached = (k: string, mk: () => THREE.BufferGeometry) => { let g = geoCache.get(k); if (!g) { g = mk(); geoCache.set(k, g); } return g; };
export const UBOX = new THREE.BoxGeometry(1, 1, 1);
/** lathe from [r, y] pairs */
export const lathe = (pts: number[][], seg = 16) => new THREE.LatheGeometry(pts.map(([r, y]) => new THREE.Vector2(Math.max(r, 0.0005), y)), seg);
/** clay pot (matka) of height h */
export const potGeo = (h = 0.42, seg = 14) => cached("vkPot" + h + seg, () => lathe([[0, 0], [0.11, 0.0], [0.19, 0.08], [0.24, 0.2], [0.23, 0.3], [0.17, 0.37], [0.1, 0.4], [0.11, 0.43], [0.13, 0.45], [0.0, 0.45]].map(([r, y]) => [r * h / 0.45, y * h / 0.45]), seg));
/** copper cooking pot (degchi): straight-ish sides, a rolled rim */
export const degchiGeo = (r = 0.2, h = 0.22) => cached("vkDeg" + r + h, () => lathe([[0, 0], [r * 0.82, 0], [r * 0.98, h * 0.18], [r, h * 0.7], [r * 0.9, h * 0.92], [r * 0.94, h], [r * 1.02, h * 1.04], [r * 0.88, h * 1.02], [0.0, h * 0.95]], 18));
/** brass / copper water pot (lota) */
export const lotaGeo = (s = 1) => cached("vkLota" + s, () => lathe([[0, 0], [0.05, 0], [0.09, 0.03], [0.11, 0.08], [0.1, 0.13], [0.06, 0.17], [0.05, 0.2], [0.07, 0.23], [0.0, 0.23]].map(([r, y]) => [r * s, y * s]), 16));
/** shallow basket (tokri) radius r */
export const basketGeo = (r = 0.32, h = 0.16) => cached("vkBas" + r + h, () => lathe([[0, 0.02], [r * 0.7, 0], [r * 0.95, h * 0.6], [r, h], [r * 0.96, h], [r * 0.9, h * 0.6], [r * 0.66, 0.05], [0, 0.06]], 20));

// ======================================================================================================
// organic placement helpers
// ======================================================================================================
/** a rounded, hand-made box in a frame: base centre at local (x, y, z), yaw ry about local y */
export const rb = (f: Frame, mat: THREE.Material, w: number, h: number, d: number, x: number, y: number, z: number, o: RoundOpts = {}, ry = 0) =>
  f.geo(roundBox(w, h, d, o), mat, x, y, z, ry);
/** rounded wood plank / beam (light bevel, no wobble): w x h x d */
export const plank = (f: Frame, mat: THREE.Material, w: number, h: number, d: number, x: number, y: number, z: number, ry = 0, r = 0.02) =>
  f.geo(cached(`vkPlk${w.toFixed(2)}_${h.toFixed(2)}_${d.toFixed(2)}_${r}`, () => roundBox(w, h, d, { r, rTop: r, step: 0.6, tile: 1, bottom: true })), mat, x, y, z, ry);
/** projecting roof-beam ends (vigas) along local x from x0 to x1 at height y, poking out of a wall at z (toward +z) */
export const beamEnds = (f: Frame, x0: number, x1: number, y: number, z: number, seed: number, sp = 0.62) => {
  const r = rng(seed * 17 + 5), wood = M.wood("#6a5038"), grain = lam("vkEndGrain", () => ({ map: endGrainTex() }));
  for (let x = x0; x <= x1 + 1e-3; x += sp * U(r, 0.85, 1.15)) {
    const rad = U(r, 0.065, 0.085), len = U(r, 0.26, 0.4), yy = y + U(r, -0.025, 0.025), k = Math.floor(r() * 4);
    const g = cached(`vkViga${k}`, () => logGeo(0.075, 0.5, k, 0.1));
    f.b.add(g, wood, f.m.clone().multiply(new THREE.Matrix4().compose(V(x, yy, z - 0.18), new THREE.Quaternion().setFromEuler(new THREE.Euler(U(r, -0.06, 0.06), -Math.PI / 2 + U(r, -0.08, 0.08), 0)), V((len + 0.18) / 0.5, rad / 0.075, rad / 0.075))));
    f.geo(cached("vkGrainDisc", () => new THREE.CircleGeometry(1, 10)), grain, x, yy, z + len + 0.001, 0, rad * 0.95, rad * 0.95, 1);
  }
};
const endGrainTex = () => ctex("vkEndGrainT", 128, 128, (g) => {
  g.fillStyle = "#b08a5e"; g.fillRect(0, 0, 128, 128);
  for (let k = 8; k < 64; k += 9) { g.strokeStyle = "rgba(90,60,36,0.45)"; g.lineWidth = 3; g.beginPath(); g.arc(64, 64, k, 0, TAU); g.stroke(); }
  g.strokeStyle = "rgba(60,40,24,0.6)"; g.lineWidth = 4; g.beginPath(); g.moveTo(64, 64); g.lineTo(118, 30); g.stroke();
});
/** wooden ladder from (x, 0, z) leaning to the top at height h against a wall facing +z */
export const ladder = (f: Frame, x: number, z: number, h: number, w = 0.46) => {
  const wood = M.wood("#8a6a46"), lean = 0.55, L = Math.hypot(h, lean), tilt = -Math.atan2(lean, h);
  for (const s of [-1, 1]) f.b.add(cached("vkLadRail", () => logGeo(0.035, 1, 3, 0.15).rotateZ(Math.PI / 2).translate(0, 0, 0)), wood,
    f.m.clone().multiply(new THREE.Matrix4().compose(V(x + (s * w) / 2, 0, z + lean), new THREE.Quaternion().setFromEuler(new THREE.Euler(tilt, 0, 0)), V(1, L, 1))));
  for (let y = 0.3; y < h - 0.1; y += 0.32) {
    const zz = z + lean * (1 - y / h);
    f.geo(cached("vkRung", () => logGeo(0.022, 1, 5, 0.1).translate(-0.5, 0, 0)), wood, x, y, zz, 0, w + 0.08, 1, 1);
  }
};
/** rows of dung cakes stuck on a wall facing +z */
export const dungCakes = (f: Frame, x0: number, x1: number, y0: number, rows: number, seed: number) => {
  const r = rng(seed), g = cached("vkDungG", () => blobGeo(0.12, 0.035, 3, 0.15, 12).rotateX(Math.PI / 2));
  for (let j = 0; j < rows; j++) for (let x = x0 + 0.14; x < x1 - 0.1; x += U(r, 0.27, 0.33)) if (r() < 0.86) f.geo(g, M.dung(), x + U(r, -0.03, 0.03), y0 + j * 0.28 + U(r, -0.03, 0.03), 0.0, U(r, 0, 3), U(r, 0.85, 1.05), U(r, 0.85, 1.05), 1);
};
/** conical stack of dung cakes (bitauda) with a mud-plastered skin and a thatch cap */
export const dungStack = (f: Frame, x: number, z: number, r0 = 0.9, h = 1.7, seed = 0) => {
  f.geo(cached("vkBit" + seed, () => coneThatch(1, 1, 0.1, seed)), M.mud(PAL.dung2), x, 0, z, seed, r0, h, r0);
  f.geo(cached("vkBitCap", () => coneThatch(1, 1, 0.12, 9)), M.thatch(), x, h * 0.72, z, 0, r0 * 0.38, h * 0.36, r0 * 0.38);
};
/** rope bed (charpai), long axis along local x */
export const charpai = (b: Batch, f: Frame, x: number, y: number, z: number, yaw = 0, parent?: THREE.Object3D) => {
  const ff = f.offset(x, y, z), anchor = ff.m.clone().multiply(new THREE.Matrix4().makeRotationY(yaw));
  const build = () => {
    const wood = M.wood("#9a6a3e"), af = new Frame(b, 0, 0, 0); af.m = anchor;
    const L = 1.9, W = 0.9, H = 0.42;
    for (const [lx, lz] of [[-1, -1], [1, -1], [1, 1], [-1, 1]]) af.geo(cached("vkCLeg", () => lathe([[0.045, 0], [0.05, 0.08], [0.038, 0.18], [0.05, 0.3], [0.045, 0.42], [0, 0.42]], 10)), wood, lx * (L / 2 - 0.05), 0, lz * (W / 2 - 0.05));
    for (const lz of [-1, 1]) af.b.add(cached("vkCRail", () => logGeo(0.035, 1.9, 7, 0.06).translate(-0.95, 0, 0)), wood, anchor.clone().multiply(new THREE.Matrix4().makeTranslation(0, H - 0.04, lz * (W / 2 - 0.04))));
    for (const lx of [-1, 1]) af.b.add(cached("vkCRail2", () => logGeo(0.035, 0.9, 8, 0.06).translate(-0.45, 0, 0)), wood, anchor.clone().multiply(new THREE.Matrix4().makeTranslation(lx * (L / 2 - 0.04), H - 0.04, 0)).multiply(new THREE.Matrix4().makeRotationY(Math.PI / 2)));
    af.geo(cached("vkWeave", () => { const g = new THREE.PlaneGeometry(1, 1, 6, 3).rotateX(-Math.PI / 2); const p = g.attributes.position as THREE.BufferAttribute; for (let i = 0; i < p.count; i++) p.setY(i, -0.03 * (1 - (2 * p.getX(i)) ** 2) * (1 - (2 * p.getZ(i)) ** 2)); g.computeVertexNormals(); return g; }),
      lam("vkWeaveM", () => ({ map: weaveTex(), alphaTest: 0.5, side: THREE.DoubleSide })), 0, H - 0.03, 0, 0, L - 0.1, 1, W - 0.08);
  };
  heroProp("charpai", parent ?? new THREE.Group(), anchor, build);
};
const weaveTex = () => ctex("vkWeaveT", 256, 128, (g) => {
  g.clearRect(0, 0, 256, 128);
  g.strokeStyle = "#d9c08a"; g.lineWidth = 6;
  for (let k = -128; k < 256; k += 14) { g.beginPath(); g.moveTo(k, 0); g.lineTo(k + 128, 128); g.stroke(); g.beginPath(); g.moveTo(k + 128, 0); g.lineTo(k, 128); g.stroke(); }
  g.strokeStyle = "#7a5634"; g.lineWidth = 8; g.strokeRect(2, 2, 252, 124);
});
/** mud grain bin (kothi): a rounded, slightly lumpy jar with a lid */
export const grainBin = (f: Frame, x: number, z: number, h = 1.2, r0 = 0.38, seed = 0) => {
  f.geo(cached("vkBin" + seed, () => { const g = lathe([[0, 0], [0.92, 0], [1.0, 0.18], [1.04, 0.55], [0.96, 0.86], [0.62, 0.98], [0.34, 1.0], [0.3, 1.05], [0, 1.05]], 16); const p = g.attributes.position as THREE.BufferAttribute; for (let i = 0; i < p.count; i++) { const k = 1 + 0.05 * fbm(p.getX(i) * 2, p.getY(i) * 2, p.getZ(i) * 2, seed); p.setXYZ(i, p.getX(i) * k, p.getY(i), p.getZ(i) * k); } g.computeVertexNormals(); return g; }), M.mud(PAL.mud2), x, 0, z, 0, r0, h, r0);
  f.geo(cached("vkBinLid", () => blobGeo(1, 1, 4, 0.08, 12)), M.wood("#8a6a46"), x, h * 1.04, z, 0, 0.13, 0.06, 0.13);
};
/** straw / fodder stack: a lumpy thatch dome */
export const fodder = (f: Frame, x: number, z: number, r0 = 0.8, h = 1.0, seed = 0) => f.geo(cached("vkFod" + (seed % 4), () => blobGeo(1, 1, seed % 4, 0.14, 18)), M.thatch(), x, 0, z, seed, r0, h, r0);
/** haystack on a central pole, conical with a bound top */
export const haystack = (f: Frame, x: number, z: number, r0 = 1.4, h = 3.2, seed = 0) => {
  f.geo(cached("vkHay" + (seed % 3), () => coneThatch(1, 1, 0.08, seed % 3)), M.thatch(), x, 0, z, seed, r0, h, r0);
  f.geo(cached("vkHayBase", () => roundWall(1, 1, 2, 0.04, 0.02)), M.thatch(), x, 0, z, 0, r0 * 0.97, h * 0.22, r0 * 0.97);
  f.geo(cached("vkHayPole", () => new THREE.CylinderGeometry(0.035, 0.04, 1, 6).translate(0, 0.5, 0)), M.wood("#6e5034"), x, h * 0.9, z, 0, 1, 0.6, 1);
};
/** cloth line with drying cloths between two poles (local x from xa to xb at z, height h) */
export const clothLine = (f: Frame, xa: number, xb: number, z: number, h: number, seed: number) => {
  const r = rng(seed), wood = M.wood("#8a6a46");
  for (const x of [xa, xb]) f.geo(cached("vkPole", () => logGeo(0.03, 1, 2, 0.1).rotateZ(Math.PI / 2).translate(0, 0, 0)), wood, x, 0, z, 0, 1, h + 0.1, 1);
  const a = f.w(xa, h, z), c = f.w(xb, h, z);
  f.b.add(ropeGeo([V(...a), V((a[0] + c[0]) / 2, (a[1] + c[1]) / 2 - 0.12, (a[2] + c[2]) / 2), V(...c)], 0.012), M.flat("#d8c8a0"));
  const cols = [PAL.indigo, PAL.madder, PAL.turmeric, "#ece6d8", "#5a7a5a"];
  for (let x = xa + 0.3; x < xb - 0.4; x += U(r, 0.55, 0.85)) {
    const w = U(r, 0.35, 0.6), hh = U(r, 0.5, 0.85), t = (x - xa) / (xb - xa), sagY = h - 0.12 * 4 * t * (1 - t) - 0.01, c2 = pick(r, cols);
    f.geo(cached("vkCloth" + Math.round(w * 20) + Math.round(hh * 20), () => clothGeo(w, hh)), lam("vkClothC" + c2, () => ({ map: clothTex(c2), side: THREE.DoubleSide })), x, sagY, z);
  }
};
const clothGeo = (w: number, h: number) => {
  const g = new THREE.PlaneGeometry(w, h, 5, 5).translate(0, -h / 2, 0);
  const p = g.attributes.position as THREE.BufferAttribute;
  for (let i = 0; i < p.count; i++) p.setZ(i, 0.035 * Math.sin(p.getX(i) * 11) * (-p.getY(i) / h) + 0.02 * Math.sin(p.getY(i) * 7));
  g.computeVertexNormals();
  return g;
};
const clothTex = (c: string) => ctex("vkClothT" + c, 128, 128, (g, r) => {
  g.fillStyle = c; g.fillRect(0, 0, 128, 128);
  for (let i = 0; i < 26; i++) { g.fillStyle = r() < 0.5 ? "rgba(255,255,255,0.32)" : "rgba(0,0,0,0.08)"; g.beginPath(); g.arc(r() * 128, r() * 128, U(r, 2, 4), 0, TAU); g.fill(); } // tie-dye dots
  g.fillStyle = "rgba(255,255,255,0.18)"; g.fillRect(0, 118, 128, 6);
});
/** a cluster of clay pots and a brass lota (on a roof or by a door) */
export const potCluster = (f: Frame, x: number, z: number, seed: number) => {
  const r = rng(seed);
  for (let i = 0; i < 3; i++) f.geo(potGeo(U(r, 0.34, 0.46)), M.clay(), x + U(r, -0.35, 0.35), 0, z + U(r, -0.3, 0.3), r() * 3);
  if (r() < 0.6) f.geo(lotaGeo(1), metal("brass"), x + 0.4, 0, z + 0.2);
};
/** low mud boundary wall with a rounded top along local x from x0 to x1 at z (courtyards, cattle pens) */
export const lowWall = (f: Frame, x0: number, x1: number, z: number, h = 1.2, seed = 0, gap?: [number, number]) => {
  const parts: [number, number][] = gap ? [[x0, gap[0]], [gap[1], x1]] : [[x0, x1]];
  for (const [a, c] of parts) if (c - a > 0.3) rb(f, M.mud(PAL.mud2), c - a, h, 0.32, (a + c) / 2, 0, z, { r: 0.1, rTop: 0.14, wob: 0.025, seed: seed + a, batter: 0.06, uo: a });
};
/** thorn-and-stick fence (babul branches between rough posts) along local x */
export const thornFence = (f: Frame, x0: number, x1: number, z: number, seed = 0) => {
  const r = rng(seed * 3 + 1), wood = M.wood("#6e5034");
  for (let x = x0; x <= x1; x += U(r, 1.2, 1.7)) f.geo(cached("vkFPost" + (seed % 3), () => logGeo(0.045, 1, seed % 3, 0.2).rotateZ(Math.PI / 2)), wood, x, 0, z + U(r, -0.05, 0.05), 0, 1, U(r, 0.9, 1.2), 1);
  for (const y of [0.35, 0.75]) f.b.add(ropeGeo([V(...f.w(x0, y, z)), V(...f.w((x0 + x1) / 2, y - 0.05, z + 0.04)), V(...f.w(x1, y, z))], 0.025), wood);
  f.geo(cached("vkThorn" + Math.round(x1 - x0), () => { const g = new THREE.PlaneGeometry(x1 - x0, 0.9); const uv = g.attributes.uv as THREE.BufferAttribute; for (let i = 0; i < uv.count; i++) uv.setX(i, uv.getX(i) * (x1 - x0) / 2); return g.translate((x1 - x0) / 2, 0.45, 0); }),
    lam("vkThornM", () => ({ map: thornTex(), alphaTest: 0.5, side: THREE.DoubleSide })), x0, 0, z);
};
const thornTex = () => ctex("vkThornT", 512, 256, (g, r) => {
  g.clearRect(0, 0, 512, 256); g.lineCap = "round";
  for (let i = 0; i < 70; i++) {
    let x = r() * 512, y = 256 - r() * 40, a = -Math.PI / 2 + U(r, -1.1, 1.1);
    g.strokeStyle = r() < 0.5 ? "#6e5034" : "#8a6a46"; g.lineWidth = U(r, 3, 6); g.beginPath(); g.moveTo(x, y);
    for (let k = 0; k < 6; k++) { a += U(r, -0.5, 0.5); x += Math.cos(a) * 26; y += Math.sin(a) * 26; g.lineTo(x, y); }
    g.stroke();
    if (r() < 0.5) { g.fillStyle = "#6a8a3e"; g.beginPath(); g.arc(x, y, U(r, 6, 12), 0, TAU); g.fill(); }
  }
});

// ======================================================================================================
// doors, windows, niches (applied to an unbroken wall: jambs and lintel stand proud, so the wall reads thick)
// ======================================================================================================
export type DoorOpts = { x: number; w?: number; h?: number; open?: boolean; seed: number; z?: number; lime?: boolean };
/** a doorway on a wall facing +z at local z (default 0): lime-washed mud jambs (wall depth), a projecting wooden
 *  lintel, a plank door (or the dark room behind, ajar), a stone threshold. Returns the threshold point. */
export const doorway = (f: Frame, o: DoorOpts): V3 => {
  const r = rng(o.seed * 5 + 9), w = o.w ?? 1.0, h = o.h ?? 1.85, z = o.z ?? 0, jw = 0.2, jd = 0.32, jamb = o.lime === false ? M.mud(PAL.mud3) : M.lime();
  for (const s of [-1, 1]) rb(f, jamb, jw, h + 0.06, jd, o.x + s * (w / 2 + jw / 2 - 0.02), 0, z + jd / 2 - 0.1, { r: 0.06, rTop: 0.04, wob: 0.01, seed: o.seed + s, step: 0.5 });
  f.b.add(cached("vkLintel" + Math.round(w * 10), () => logGeo(0.1, w + 0.9, 11, 0.08).translate(-(w + 0.9) / 2, 0, 0)), M.wood("#5e4632"),
    f.m.clone().multiply(new THREE.Matrix4().compose(V(o.x, h + 0.12, z + 0.06), new THREE.Quaternion(), V(1, 1.15, 1.6))));
  rb(f, jamb, w + 0.7, 0.16, jd - 0.06, o.x, h + 0.2, z + 0.03, { r: 0.05, rTop: 0.06, wob: 0.01, seed: o.seed + 7, step: 0.5 });
  const dz = z + 0.07;
  if (o.open) {
    f.geo(cached("vkDarkQ" + w + h, () => new THREE.PlaneGeometry(w + 0.04, h + 0.04).translate(0, (h + 0.04) / 2, 0)), M.dark(), o.x, 0, dz - 0.02);
    plank(f, M.door(pick(r, [PAL.wood, "#6a4a32"])), 0.06, h - 0.04, w * 0.55, o.x - w / 2 + 0.06, 0.02, dz + w * 0.27 - 0.04, 0.0);
  } else {
    plank(f, M.door(pick(r, [PAL.wood, "#6a4a32", "#4e3a2c"])), w, h, 0.06, o.x, 0, dz);
  }
  rb(f, M.stone(), w + 0.5, 0.13, 0.5, o.x, 0, z + 0.32, { r: 0.05, rTop: 0.04, step: 0.6, tile: 1 });
  return f.w(o.x, 0, z + 0.85);
};
/** small window: lime surround, wooden frame and grill, projecting sill and lintel */
export const smallWindow = (f: Frame, x: number, y: number, seed: number, w = 0.56, h = 0.52, z = 0) => {
  rb(f, M.lime(), w + 0.24, h + 0.24, 0.07, x, y - 0.12, z + 0.035, { r: 0.05, rTop: 0.05, step: 0.5, wob: 0.006, seed });
  f.geo(cached("vkWinQ" + w + h, () => new THREE.PlaneGeometry(w, h).translate(0, h / 2, 0)), M.grill(), x, y, z + 0.08);
  for (const [ww, hh, dx, dy] of [[w + 0.08, 0.06, 0, -0.03], [w + 0.08, 0.06, 0, h - 0.03], [0.06, h, -w / 2, 0], [0.06, h, w / 2, 0]] as [number, number, number, number][])
    plank(f, M.wood("#5e4632"), ww, hh, 0.08, x + dx, y + dy, z + 0.11);
  plank(f, M.wood("#6a5038"), w + 0.3, 0.07, 0.2, x, y - 0.1, z + 0.12);
};
/** wooden wall pegs with things hanging from them: a basket, a coil of rope, a cloth bag, a brass lota on a cord */
export const pegs = (f: Frame, x: number, y: number, seed: number) => {
  const r = rng(seed * 11 + 2), wood = M.wood("#6a5038");
  for (let k = 0; k < 3; k++) {
    const px = x + (k - 1) * 0.42;
    f.b.add(cached("vkPeg", () => logGeo(0.025, 0.22, 4, 0.1).rotateY(-Math.PI / 2)), wood, f.m.clone().multiply(new THREE.Matrix4().makeTranslation(px, y, -0.04)));
    const kind = Math.floor(r() * 4);
    if (kind === 0) f.geo(basketGeo(0.17, 0.1), M.basket(), px, y - 0.3, 0.16, 0, 1, 1, 1);
    else if (kind === 1) f.geo(cached("vkCoil", () => new THREE.TorusGeometry(0.13, 0.03, 8, 20)), M.flat("#c8b080"), px, y - 0.15, 0.13);
    else if (kind === 2) f.geo(cached("vkBag", () => blobGeo(1, 1, 6, 0.12, 12).scale(0.14, 0.3, 0.1).translate(0, -0.3, 0)), M.flat(pick(r, ["#9e3a33", "#3a4a78", "#cfa23a", "#efe9dc"])), px, y - 0.02, 0.12);
    else f.geo(lotaGeo(0.9), metal("brass"), px, y - 0.32, 0.13);
  }
};
/** lamp niche (taak): lime-framed arched recess (dark inside), with a small clay lamp */
export const niche = (f: Frame, x: number, y: number, seed: number, z = 0) => {
  rb(f, M.lime(), 0.36, 0.48, 0.06, x, y - 0.06, z + 0.035, { r: 0.12, rTop: 0.16, step: 0.3, seed });
  f.geo(cached("vkNicheQ", () => { const s = new THREE.Shape(); s.moveTo(-0.11, 0); s.lineTo(0.11, 0); s.lineTo(0.11, 0.22); s.absarc(0, 0.22, 0.11, 0, Math.PI, false); s.lineTo(-0.11, 0); return new THREE.ShapeGeometry(s, 6); }), M.flat("#4a3628"), x, y, z + 0.068);
  f.geo(cached("vkDiyaS", () => lathe([[0, 0], [0.04, 0], [0.05, 0.02], [0.0, 0.015]], 10)), M.clay(), x, y + 0.005, z + 0.1);
};

// ======================================================================================================
// the mud house and the smithy
// ======================================================================================================
export type Front = "door" | "smithy" | "blank" | "openDoor";
export type HouseOpts = {
  w: number; d: number; h: number; seed: number; front?: Front; wall?: string;
  parapet?: "plain" | "merlons" | "none"; platform?: boolean; ladder?: -1 | 0 | 1; dung?: boolean; art?: number;
  upper?: boolean; niche?: boolean; window?: boolean; vigas?: boolean; spouts?: boolean; sideVigas?: boolean; pegs?: boolean;
  /** roof clutter */
  roof?: ("charpai" | "bin" | "fodder" | "cloth" | "pots" | "dung" | "grain")[];
  /** level of detail: 0 hero (lane), 1 background (no small props), 2 far (body + parapet only) */
  lod?: 0 | 1 | 2;
};
export type SmithyOut = {
  smith: V3; anvil: V3; forge: V3; smoke: V3; bellows: { o: THREE.Object3D; base: THREE.Matrix4 }[]; crucible: V3; helper: V3; coals: THREE.Mesh; rack: V3;
};
export type HouseOut = { roofY: number; door?: V3; smoke?: V3; smithy?: SmithyOut; roofSpots: V3[]; chimney?: V3 };

const PH = 0.42, PT = 0.24, WALL_SEAL = 0.35;
/** a flat-roofed, hand-plastered mud house in a local frame (front facade at z = 0 facing +z, body behind it to
 *  z = -d, x centred): soft bulging body with batter, parapet with rounded tops and lime coping, projecting beam
 *  ends, clay spouts, red-ochre base band, doorway with lime jambs and a wooden lintel, optional window / niche /
 *  platform / ladder / dung cakes / folk art / upper room / roof clutter / smithy front */
export const mudHouse = (b: Batch, f: Frame, o: HouseOpts, dyn?: THREE.Group, parent?: THREE.Object3D): HouseOut => {
  const r = rng(o.seed * 7 + 3), { w, d, h } = o, lod = o.lod ?? 0;
  const wallC = o.wall ?? pick(r, [PAL.mud, PAL.mud2, PAL.mud3]);
  const mud = M.mud(wallC), front = o.front ?? "door";
  const bat = 0, wob = lod === 2 ? 0 : 0.026, uo = o.seed * 1.37;
  const BO: RoundOpts = { r: 0.24, rTop: 0.07, wob, freq: 0.75, seed: o.seed, batter: bat, uo, step: lod === 2 ? 1.2 : lod === 1 ? 0.6 : 0.42 };
  let smithy: SmithyOut | undefined;
  if (front === "smithy") smithy = smithyBody(b, f, o, mud, BO, dyn, parent);
  else rb(f, mud, w, h, d, 0, 0, -d / 2, BO);
  // red-ochre base band: follows the body's batter, 3 cm proud
  const BH = 0.44, wTop = (k: number) => k * (1 + bat * (1 - BH / h)) + 0.06;
  if (front !== "smithy") rb(f, M.ochre(), wTop(w), BH, wTop(d), 0, 0, -d / 2, { r: 0.27, rTop: 0.025, wob, freq: 0.75, seed: o.seed, uo, step: BO.step, tile: 2 });
  // parapet: four rounded segments with lime caps
  const roofY = h;
  if (o.parapet !== "none") {
    const segs: [number, number, number, number][] = [[w, PT, 0, -PT / 2], [w, PT, 0, -d + PT / 2], [PT, d - 2 * PT + 0.02, -w / 2 + PT / 2, -d / 2], [PT, d - 2 * PT + 0.02, w / 2 - PT / 2, -d / 2]];
    segs.forEach(([sw, sd, sx, sz], k) => {
      rb(f, mud, sw, PH, sd, sx, h - 0.04, sz, { r: 0.08, rTop: 0.1, wob: wob * 0.6, seed: o.seed + k, step: BO.step, uo: uo + k });
      rb(f, M.lime(), sw + 0.03, 0.08, sd + 0.03, sx, h - 0.04 + PH - 0.03, sz, { r: 0.05, rTop: 0.05, wob: wob * 0.4, seed: o.seed + k, step: 0.8 });
    });
    if (o.parapet === "merlons" && lod < 2) {
      const n = Math.max(3, Math.round((w - 0.5) / 0.6));
      for (let i = 0; i < n; i++) rb(f, M.lime(), 0.3, 0.26, PT + 0.02, -w / 2 + 0.25 + ((i + 0.5) * (w - 0.5)) / n, h - 0.04 + PH + 0.04, -PT / 2, { r: 0.1, rTop: 0.14, step: 0.3 });
    }
  } else rb(f, M.lime(), w + 0.04, 0.07, d + 0.04, 0, h - 0.02, -d / 2, { r: 0.24, rTop: 0.04, step: 0.9 });
  if (lod === 2) return { roofY, roofSpots: [] };
  // projecting roof-beam ends under the parapet, clay spouts
  if (o.vigas !== false) beamEnds(f, -w / 2 + 0.45, w / 2 - 0.45, h - 0.3, 0.02, o.seed);
  if (o.sideVigas) { const sf = new Frame(b, 0, 0, 0); sf.m = f.m.clone().multiply(new THREE.Matrix4().makeTranslation(w / 2, 0, -d / 2)).multiply(new THREE.Matrix4().makeRotationY(Math.PI / 2)); beamEnds(sf, -d / 2 + 0.45, d / 2 - 0.45, h - 0.3, 0.02, o.seed + 3); }
  if (o.spouts !== false) for (const sx of [-1, 1]) if (r() < 0.75) f.geo(cached("vkSpout", () => lathe([[0.07, 0], [0.065, 0.5], [0.05, 0.5], [0.055, 0]], 8).rotateX(Math.PI / 2).translate(0, 0, -0.1)), M.clay(), sx * (w / 2 - 0.7 - r() * 0.5), h + 0.04, 0);
  // door / window / niche
  let doorP: V3 | undefined;
  const dx = front === "smithy" ? 0 : U(r, -w * 0.16, w * 0.16);
  if (front === "door" || front === "openDoor") doorP = doorway(f, { x: dx, open: front === "openDoor", seed: o.seed });
  if (o.window && lod === 0) { const wx = dx > 0 ? dx - 1.7 : dx + 1.7; if (Math.abs(wx) < w / 2 - 0.6) smallWindow(f, wx, 1.45, o.seed); }
  if (o.niche && lod === 0 && front !== "smithy") { const nx = dx + (dx > 0 ? -0.95 : 0.95); if (Math.abs(nx) < w / 2 - 0.4) niche(f, nx, 1.05, o.seed); }
  // folk art beside the door
  if (o.art !== undefined && lod === 0 && front !== "smithy") {
    const ax = dx + (dx > 0 ? -1.15 : 1.15);
    if (Math.abs(ax) < w / 2 - 0.5) f.geo(cached("vkArtQ", () => new THREE.PlaneGeometry(0.7, 0.7)), M.art(o.art), ax, 1.3, 0.04);
  }
  // platform (chabutra) beside the door
  if (o.platform && front !== "smithy" && lod === 0) {
    const px0 = -w / 2 + 0.25, px1 = dx - 0.75;
    const qx0 = dx + 0.75, qx1 = w / 2 - 0.25, [a0, a1] = px1 - px0 > qx1 - qx0 ? [px0, px1] : [qx0, qx1];
    if (a1 - a0 > 1.0) {
      rb(f, mud, a1 - a0, 0.5, 1.15, (a0 + a1) / 2, 0, 0.5, { r: 0.12, rTop: 0.08, wob: 0.015, seed: o.seed + 21, step: 0.5, uo });
      rb(f, M.ochre(), a1 - a0 + 0.04, 0.2, 1.19, (a0 + a1) / 2, 0, 0.5, { r: 0.13, rTop: 0.02, step: 0.6, tile: 2 });
      rb(f, M.lime(), a1 - a0 + 0.02, 0.05, 1.17, (a0 + a1) / 2, 0.48, 0.5, { r: 0.13, rTop: 0.03, step: 0.8 });
    }
  }
  if (o.ladder && lod === 0) ladder(f, o.ladder * (w / 2 - 0.6), 0.03, h + PH + 0.3);
  // two-storey houses: a row of floor-beam ends and small upper windows with shutters
  if (h > 4.5 && lod < 2) {
    beamEnds(f, -w / 2 + 0.4, w / 2 - 0.4, 2.9, 0.02, o.seed + 77, 0.55);
    const nW = w > 5.5 ? 2 : 1;
    for (let i = 0; i < nW; i++) smallWindow(f, nW === 1 ? (dx > 0 ? -0.9 : 0.9) : (i ? 1 : -1) * w * 0.22, 3.55, o.seed + 80 + i, 0.6, 0.62);
  }
  if (lod === 0 && front !== "smithy" && o.pegs !== false) pegs(f, dx + (dx > 0 ? -1.0 : 1.0) * (o.art !== undefined ? 1.9 : 1.15), 1.95, o.seed);
  if (o.dung) {
    const sf = new Frame(b, 0, 0, 0); sf.m = f.m.clone().multiply(new THREE.Matrix4().makeTranslation(w / 2 + 0.03, 0, -d / 2)).multiply(new THREE.Matrix4().makeRotationY(Math.PI / 2));
    dungCakes(sf, -d / 2 + 0.6, d / 2 - 0.6, 0.8, 3, o.seed);
  }
  // upper room (barsati) at the back of the roof
  const roofSpots: V3[] = [];
  let chimney: V3 | undefined;
  if (o.upper) {
    const uw = Math.min(w - 0.9, U(r, 2.6, 3.4)), ud = Math.min(d - 1.4, U(r, 2.4, 3.0)), uh = 2.3, ux = U(r, -0.3, 0.3) * (w - uw), uz = -d + PT + 0.15 + ud / 2;
    rb(f, mud, uw, uh, ud, ux, h, uz, { r: 0.18, rTop: 0.06, wob, seed: o.seed + 40, batter: 0.02, step: BO.step, uo: uo + 3 });
    for (const [sw, sd, sx, sz] of [[uw + 0.06, 0.2, 0, ud / 2 - 0.07], [uw + 0.06, 0.2, 0, -ud / 2 + 0.07], [0.2, ud - 0.2, -uw / 2 + 0.07, 0], [0.2, ud - 0.2, uw / 2 - 0.07, 0]] as [number, number, number, number][])
      rb(f, M.lime(), sw, 0.14, sd, ux + sx, h + uh - 0.04, uz + sz, { r: 0.06, rTop: 0.06, step: 0.8 });
    const uf = f.offset(ux, h, uz + ud / 2);
    doorway(uf, { x: 0, w: 0.8, h: 1.6, seed: o.seed + 41 });
    beamEnds(uf, -uw / 2 + 0.4, uw / 2 - 0.4, uh - 0.25, 0.0, o.seed + 42, 0.6);
  }
  // roof clutter
  const spots: [number, number][] = [[U(r, -w / 2 + 1.1, -0.3), U(r, -d * 0.5, -1.1)], [U(r, 0.3, w / 2 - 1.1), U(r, -d * 0.5, -1.1)], [U(r, -w / 2 + 1.1, w / 2 - 1.1), U(r, -d + 1.2, -d * 0.55)]];
  (o.roof ?? []).forEach((kind, k) => {
    const [x, z] = spots[k % 3], rf = f.offset(0, h, 0);
    if (kind === "charpai") charpai(b, rf, x, 0, z, r() * 3, parent);
    else if (kind === "bin") grainBin(rf, x, z, U(r, 0.9, 1.2), 0.36, k);
    else if (kind === "fodder") fodder(rf, x, z, U(r, 0.6, 0.9), U(r, 0.7, 1.0), o.seed + k);
    else if (kind === "cloth") clothLine(rf, -w / 2 + 0.6, w / 2 - 0.6, z, 1.6, o.seed);
    else if (kind === "dung") dungStack(rf, x, z, 0.6, 1.1, k);
    else if (kind === "grain") rf.geo(cached("vkGrainSpread", () => blobGeo(1, 1, 5, 0.1, 16)), M.flat("#d8b25a"), x, 0, z, 0, 1.1, 0.06, 0.8);
    else potCluster(rf, x, z, o.seed + k);
    roofSpots.push(f.w(x, h, z));
  });
  if (lod < 2 && front !== "smithy" && r() < 0.55) { // kitchen chimney pot (smoke source)
    const cx = U(r, -w / 2 + 0.8, w / 2 - 0.8), cz = -d + PT + 0.6;
    f.geo(cached("vkChim2", () => lathe([[0.16, 0], [0.18, 0.1], [0.12, 0.42], [0.14, 0.48], [0.1, 0.48], [0.08, 0.1], [0.12, 0]], 12)), M.clay(), cx, h, cz);
    chimney = f.w(cx, h + 0.55, cz);
  }
  return { roofY, door: doorP, smoke: smithy?.smoke ?? chimney, smithy, roofSpots, chimney };
};

/** local anchor points of a smithy front of width w and wall height h (same numbers as smithyBody uses): where the
 *  smith squats, the anvil top, the hearth's coal bed, the chimney top (smoke), the bellows helper, crucible, rack */
export const smithyLocal = (w: number, h: number) => {
  const bayW = Math.min(3.1, w - 1.2), hx = -bayW / 2 + 0.7, hz = 0.5;
  return {
    smith: [0.25, 0, 0.72] as V3, anvil: [0.2, 0.4, 1.28] as V3, forge: [hx, 0.24, hz] as V3, smoke: [hx, h + 0.62, -0.8] as V3,
    helper: [hx - 1.35, 0, hz] as V3, crucible: [hx + 0.05, 0.3, hz - 0.03] as V3, rack: [bayW / 2 - 0.25, 1.0, -0.4] as V3,
  };
};
/** the smithy house: rear block, two thick piers framing an open bay, a heavy wooden lintel and the roof slab over the
 *  bay, the sooty room inside, a volumetric thatch awning on bamboo poles, and the forge under it: a clay hearth
 *  mound with glowing coals and a crucible, two sheepskin bellows, the anvil in its log, a tool rack, copper pots */
const smithyBody = (b: Batch, f: Frame, o: HouseOpts, mud: THREE.Material, BO: RoundOpts, dyn?: THREE.Group, parent?: THREE.Object3D): SmithyOut => {
  const r = rng(o.seed * 13 + 5), { w, d, h } = o, D = Math.min(3.2, d - 1.4), bayW = Math.min(3.1, w - 1.2), pw = (w - bayW) / 2, LY = 2.3;
  rb(f, mud, w, h, d - D, 0, 0, -D - (d - D) / 2, { ...BO, seed: o.seed });
  for (const s of [-1, 1]) {
    rb(f, mud, pw + 0.1, h, D + 0.05, s * (w / 2 - pw / 2 + 0.05) - s * 0.05, 0, -D / 2, { ...BO, batter: 0, seed: o.seed + s * 3, uo: (BO.uo ?? 0) + s });
    rb(f, M.ochre(), pw + 0.18, 0.44, D + 0.1, s * (w / 2 - pw / 2 + 0.05) - s * 0.05, 0, -D / 2 + 0.02, { r: 0.25, rTop: 0.025, step: 0.6, tile: 2 });
  }
  rb(f, M.ochre(), w + 0.08, 0.44, d - D + 0.08, 0, 0, -D - (d - D) / 2, { r: 0.27, rTop: 0.025, step: 0.6, tile: 2 });
  rb(f, mud, bayW + 0.2, h - LY - 0.2, D + 0.02, 0, LY + 0.2, -D / 2, { r: 0.04, rTop: 0.07, wob: 0.015, seed: o.seed + 9, step: 0.5, bottom: true });
  // heavy lintel beam across the bay, poking out past the piers
  f.b.add(cached("vkSmLintel" + Math.round(w * 10), () => logGeo(0.13, bayW + 1.0, 21, 0.06).translate(-(bayW + 1.0) / 2, 0, 0)), M.wood("#5b4330"),
    f.m.clone().multiply(new THREE.Matrix4().compose(V(0, LY + 0.1, 0.02), new THREE.Quaternion(), V(1, 1, 1.5))));
  // the sooty room: back wall, side linings, earth floor, ceiling beams
  // the room is a closed solid shell (thick sooty linings + a solid block above the ceiling): the wobbly hand-made
  // blocks meet with hairline slits, and the sun must not leak through them onto the back wall
  f.box(M.soot(), -bayW / 2 - 0.1, 0, -D - 0.3, bayW / 2 + 0.1, LY + 0.3, -D + 0.07, 3);
  for (const s of [-1, 1]) f.box(M.soot(), s < 0 ? -bayW / 2 - 0.3 : bayW / 2 - 0.09, 0, -D - 0.3, s < 0 ? -bayW / 2 + 0.09 : bayW / 2 + 0.3, LY + 0.3, -WALL_SEAL, 3);
  f.box(M.flat("#3a2c26"), -bayW / 2 - 0.3, LY + 0.19, -D - 0.3, bayW / 2 + 0.3, h - 0.05, -0.02, 0, true);
  f.geo(cached("vkSmFloor" + bayW + D, () => new THREE.PlaneGeometry(bayW + 0.3, D + 0.2).rotateX(-Math.PI / 2)), M.flat("#6e5a44"), 0, 0.012, -D / 2);
  for (let x = -bayW / 2 + 0.35; x < bayW / 2; x += 0.55) f.b.add(cached("vkSmJoist" + D, () => logGeo(0.06, D, 23, 0.1).translate(-D / 2, 0, 0)), M.wood("#4a3628"), f.m.clone().multiply(new THREE.Matrix4().compose(V(x, LY + 0.14, -D / 2), new THREE.Quaternion().setFromAxisAngle(V(0, 1, 0), Math.PI / 2), V(1, 1, 1))));
  f.geo(cached("vkSmCeil" + bayW + D, () => new THREE.PlaneGeometry(bayW + 0.2, D).rotateX(Math.PI / 2)), M.flat("#3a2c26"), 0, LY + 0.2, -D / 2);
  // shelf with pots and hanging tools on the back wall, a tool rack by the right pier
  for (const sy of [1.15, 1.6]) {
    plank(f, M.wood("#6e4e30"), bayW - 0.5, 0.05, 0.28, 0, sy, -D + 0.24);
    for (let x = -bayW / 2 + 0.45; x < bayW / 2 - 0.35; x += U(r, 0.3, 0.42)) f.geo(r() < 0.4 ? lotaGeo(0.85) : r() < 0.7 ? degchiGeo(0.12, 0.14) : potGeo(0.26), r() < 0.7 ? metal(r() < 0.5 ? "copper" : "brass") : M.clay(), x, sy + 0.05, -D + 0.24, r() * 3);
  }
  for (let x = -bayW / 2 + 0.5; x < bayW / 2 - 0.5; x += 0.36) f.geo(cached("vkHang" + (Math.round(x * 10) % 3), () => roundBox(0.035, 0.42, 0.02, { r: 0.01, step: 1 })), metal("iron"), x, 1.95, -D + 0.1);
  // sacks of charcoal and a basket of broken pots in the back corners, a clay water trough for quenching
  for (const [x, z] of [[-bayW / 2 + 0.35, -D + 0.45], [-bayW / 2 + 0.75, -D + 0.4]]) f.geo(cached("vkCharSack", () => blobGeo(1, 1, 7, 0.12, 14).scale(0.28, 0.5, 0.24)), M.flat("#3a3230"), x, 0, z, r() * 3);
  f.geo(basketGeo(0.3, 0.2), M.basket(), bayW / 2 - 0.45, 0, -D + 0.5);
  f.geo(cached("vkScrap2", () => blobGeo(0.26, 0.14, 63, 0.35, 12)), metal("copper"), bayW / 2 - 0.45, 0.12, -D + 0.5);
  f.geo(cached("vkTrough", () => roundBox(0.7, 0.26, 0.34, { r: 0.08, rTop: 0.06, wob: 0.01, seed: 3, step: 0.3, tile: 1 })), M.clay(), -0.15, 0, -0.75);
  const rack = { x: bayW / 2 - 0.25, z: -0.4 };
  for (const dz of [-0.35, 0.35]) f.geo(cached("vkRackPost", () => logGeo(0.035, 1.3, 31, 0.1).rotateZ(Math.PI / 2)), M.wood("#7a5634"), rack.x, 0, rack.z + dz);
  f.b.add(cached("vkRackBar", () => logGeo(0.03, 0.8, 32, 0.05).translate(-0.4, 0, 0)), M.wood("#7a5634"), f.m.clone().multiply(new THREE.Matrix4().compose(V(rack.x, 1.15, rack.z), new THREE.Quaternion().setFromAxisAngle(V(0, 1, 0), Math.PI / 2), V(1, 1, 1))));
  for (let k = 0; k < 4; k++) f.geo(cached("vkTongR" + k, () => roundBox(0.03, 0.55 + k * 0.05, 0.02, { r: 0.008, step: 1 })), metal("iron"), rack.x + 0.02, 1.15 - 0.55 - k * 0.05, rack.z - 0.27 + k * 0.18);
  // volumetric thatch awning (chhappar) on bamboo poles, straw fringe along the eave
  const aw = bayW + 1.1, AY = LY + 0.42, alen = 1.35, adrop = 0.4, clothAwn = o.seed % 3 === 1;
  if (clothAwn) { // a period cotton awning: sagging, block-printed, its printed hem hanging at the front
    f.geo(cached("vkClothAwn" + Math.round(aw * 10), () => clothCanopy(aw, alen, adrop, 0.1, o.seed % 5)), M.awnCloth(o.seed), 0, AY, 0.0);
    f.geo(cached("vkClothHem" + Math.round(aw * 10), () => clothHem(aw, 0.2, o.seed % 5)), M.awnCloth(o.seed), 0, AY - adrop + 0.005, alen);
  } else f.geo(cached("vkAwn" + Math.round(aw * 10), () => thatchSlab(aw, alen, adrop, 0.16, o.seed % 5)), M.thatch(), 0, AY, 0.0);
  for (const s of [-1, 1]) f.geo(cached("vkBamboo", () => logGeo(0.05, 1, 33, 0.06).rotateZ(Math.PI / 2)), M.flat("#c9b070"), s * (aw / 2 - 0.15), 0, alen - 0.12, 0, 1, AY - adrop - 0.05, 1);
  f.b.add(cached("vkPurlin" + Math.round(aw * 10), () => logGeo(0.045, aw, 34, 0.05).translate(-aw / 2, 0, 0)), M.flat("#c9b070"), f.m.clone().multiply(new THREE.Matrix4().makeTranslation(0, AY - adrop - 0.12, alen - 0.12)));
  // ---- the forge ----
  const hx = -bayW / 2 + 0.7, hz = 0.5;
  const hearthAnchor = f.m.clone().multiply(new THREE.Matrix4().makeTranslation(hx, 0, hz));
  heroProp("hearth", parent ?? new THREE.Group(), hearthAnchor, () => {
    f.geo(cached("vkHearth" + (o.seed % 3), () => { const g = blobGeo(0.48, 0.3, o.seed % 3, 0.08, 22); const p = g.attributes.position as THREE.BufferAttribute; for (let i = 0; i < p.count; i++) { const rr = Math.hypot(p.getX(i), p.getZ(i)); if (rr < 0.26) p.setY(i, Math.min(p.getY(i), 0.17 + (rr / 0.26) * 0.06)); } g.computeVertexNormals(); return g; }), M.clayHearth(), hx, 0, hz);
  });
  const coals = new THREE.Mesh(cached("vkCoals", () => blobGeo(0.25, 0.12, 2, 0.25, 18)), glowMat([2.3, 1.05, 0.45], coalTex()));
  coals.position.set(...f.w(hx, 0.17, hz)); coals.layers.set(NOINK);
  if (dyn) dyn.add(coals);
  f.geo(cached("vkCruc", () => lathe([[0, 0], [0.07, 0], [0.09, 0.05], [0.1, 0.14], [0.085, 0.14], [0.075, 0.05], [0, 0.04]], 14)), M.flat("#7a6a5a"), hx + 0.05, 0.17, hz - 0.03);
  const molten = new THREE.Mesh(cached("vkMolten", () => new THREE.CircleGeometry(0.082, 14).rotateX(-Math.PI / 2)), glowMat([3.0, 1.55, 0.6]));
  molten.position.set(...f.w(hx + 0.05, 0.3, hz - 0.03)); molten.layers.set(NOINK);
  if (dyn) dyn.add(molten);
  // bellows: two sheepskin bags behind the hearth (animated by the set: squeeze in turn)
  const bellows: { o: THREE.Object3D; base: THREE.Matrix4 }[] = [];
  for (const [k, dz] of [[0, -0.25], [1, 0.25]] as const) {
    const base = f.m.clone().multiply(new THREE.Matrix4().compose(V(hx - 1.05, 0, hz + dz), new THREE.Quaternion().setFromAxisAngle(V(0, 1, 0), Math.PI + (k ? 0.24 : -0.24)), V(1, 1, 1)));
    const grp = heroProp("bellows", dyn ?? new THREE.Group(), base, () => {
      const bag = new THREE.Mesh(bagGeo(), M.hide());
      bag.matrixAutoUpdate = false; bag.matrix.copy(base); bag.castShadow = true; bag.receiveShadow = true;
      if (dyn) dyn.add(bag);
      bellows.push({ o: bag, base });
    });
    if (grp) bellows.push({ o: grp, base });
    f.b.add(cached("vkNoz", () => new THREE.CylinderGeometry(0.022, 0.03, 0.36, 8).rotateZ(Math.PI / 2)), metal("iron"), base.clone().multiply(new THREE.Matrix4().makeTranslation(-0.86, 0.1, 0)));
    for (const s of [-1, 1]) f.b.add(cached("vkLip", () => roundBox(0.05, 0.04, 0.36, { r: 0.015, step: 1 })), M.wood("#6e4e30"), base.clone().multiply(new THREE.Matrix4().makeTranslation(-0.01, 0.1 + s * 0.06, 0)));
  }
  // the anvil in its log, in front of the smith
  const smith = { x: 0.25, z: 0.72 }, anv = { x: 0.2, z: 1.28 };
  heroProp("anvil_block", parent ?? new THREE.Group(), f.m.clone().multiply(new THREE.Matrix4().makeTranslation(anv.x, 0, anv.z)), () => {
    f.geo(cached("vkLog", () => logGeo(0.21, 0.34, 41, 0.07).rotateZ(Math.PI / 2).translate(0, 0, 0)), M.wood("#8a6640"), anv.x, 0, anv.z);
    f.geo(cached("vkLogTop", () => new THREE.CircleGeometry(0.205, 16).rotateX(-Math.PI / 2)), lam("vkRings", () => ({ map: ringsTex() })), anv.x, 0.342, anv.z);
    f.geo(cached("vkAnvil", () => roundBox(0.16, 0.13, 0.16, { r: 0.018, rTop: 0.015, step: 1, tile: 1 })), metal("iron"), anv.x, 0.33, anv.z, 0.3);
  });
  // tools on the ground, copper pots and scrap, a lota, a thali
  f.geo(cached("vkHammerH", () => logGeo(0.014, 0.32, 51, 0.05)), M.wood("#7a5634"), anv.x + 0.14, 0.03, anv.z - 0.05, 0.4);
  f.geo(cached("vkHammerHd", () => roundBox(0.05, 0.05, 0.1, { r: 0.01, step: 1 })), metal("iron"), anv.x + 0.14, 0.012, anv.z - 0.05, 0.4);
  f.geo(cached("vkTongs", () => roundBox(0.44, 0.016, 0.03, { r: 0.006, step: 1 })), metal("iron"), anv.x - 0.32, 0.01, anv.z + 0.12, -0.3);
  const pots = [[bayW / 2 - 0.55, -0.85], [bayW / 2 - 0.95, -1.15], [bayW / 2 - 0.6, -1.6]];
  for (const [px, pz] of pots) { let y = 0; for (let k = 0; k < 3; k++) { f.geo(degchiGeo(0.2 - k * 0.035, 0.2 - k * 0.02), metal(k % 2 ? "copperDark" : "copper"), px, y, pz, r() * 3); y += 0.16 - k * 0.02; } }
  f.geo(cached("vkScrap" + (o.seed % 2), () => blobGeo(0.32, 0.16, 61 + (o.seed % 2), 0.3, 14)), metal("copperDark"), bayW / 2 - 0.5, 0, 0.25);
  f.geo(lotaGeo(1), metal("brass"), bayW / 2 - 0.15, 0, 0.75);
  f.geo(cached("vkThali", () => lathe([[0, 0], [0.16, 0], [0.18, 0.025], [0.17, 0.028], [0, 0.01]], 18)), metal("copper"), anv.x + 0.45, 0.0, anv.z + 0.1);
  // clay chimney pot on the roof above the hearth (the smoke source)
  f.geo(cached("vkChim", () => lathe([[0.17, 0], [0.19, 0.1], [0.13, 0.48], [0.15, 0.55], [0.11, 0.55], [0.09, 0.1], [0.13, 0]], 12)), M.clay(), hx, h, -0.8);
  const chim = f.w(hx, h + 0.62, -0.8);
  return {
    smith: f.w(smith.x, 0, smith.z), anvil: f.w(anv.x, 0.4, anv.z), forge: f.w(hx, 0.24, hz), smoke: chim, bellows,
    crucible: f.w(hx + 0.05, 0.3, hz - 0.03), helper: f.w(hx - 1.35, 0, hz), coals, rack: f.w(rack.x, 1.0, rack.z),
  };
};
const bagGeo = () => cached("vkBag", () => {
  const g = new THREE.SphereGeometry(1, 20, 14), p = g.attributes.position as THREE.BufferAttribute;
  for (let i = 0; i < p.count; i++) {
    const x = p.getX(i), t = (x + 1) / 2, k = 1 + 0.06 * fbm(x * 3, p.getY(i) * 3, p.getZ(i) * 3, 5);
    p.setY(i, p.getY(i) * (0.55 + 0.45 * Math.sin(t * Math.PI * 0.95)) * k); p.setZ(i, p.getZ(i) * (0.6 + 0.4 * t) * k);
  }
  g.computeVertexNormals();
  return g.scale(0.36, 0.2, 0.2).translate(-0.36, 0.12, 0); // neck toward -x, wide back end at x = 0, on the floor
});
const ringsTex = () => ctex("vkRingsT", 128, 128, (g) => {
  g.fillStyle = "#d8b07a"; g.fillRect(0, 0, 128, 128);
  for (let k = 6; k < 64; k += 7) { g.strokeStyle = "rgba(120,80,40,0.45)"; g.lineWidth = 2; g.beginPath(); g.arc(64, 64, k, 0, TAU); g.stroke(); }
  g.strokeStyle = "rgba(80,50,30,0.7)"; g.lineWidth = 3; g.beginPath(); g.moveTo(64, 64); g.lineTo(120, 40); g.stroke();
});

// ======================================================================================================
// huts and sheds (thatch with volume)
// ======================================================================================================
/** round mud hut with a conical thatch roof, a doorway, a little ochre band */
export const roundHut = (b: Batch, f: Frame, x: number, z: number, r0 = 1.9, h = 2.1, seed = 0, yaw = 0) => {
  const hf = f.offset(x, 0, z);
  hf.geo(cached("vkHutW" + (seed % 3), () => roundWall(1, 1, seed % 3, 0.03, 0.06)), M.mud(PAL.mud2), 0, 0, 0, 0, r0, h, r0);
  hf.geo(cached("vkHutB" + (seed % 3), () => roundWall(1, 1, seed % 3, 0.03, 0.06)), M.ochre(), 0, 0, 0, 0, r0 + 0.03, 0.4, r0 + 0.03);
  hf.geo(cached("vkHutR" + (seed % 3), () => coneThatch(1, 1, 0.12, seed % 3)), M.thatch(), 0, h - 0.15, 0, yaw, r0 + 0.55, 1.9, r0 + 0.55);
  const df = new Frame(b, 0, 0, 0); df.m = hf.m.clone().multiply(new THREE.Matrix4().makeRotationY(yaw)).multiply(new THREE.Matrix4().makeTranslation(0, 0, r0 - 0.04));
  doorway(df, { x: 0, w: 0.8, h: 1.55, seed: seed + 3, open: true, lime: false });
};
/** open cattle shed: thatch slab on four rough posts, a manger along the back */
export const shed = (b: Batch, f: Frame, x: number, z: number, w = 4.0, d = 2.6, seed = 0, yaw = 0) => {
  const sf = f.offset(x, 0, z), m = sf.m.clone().multiply(new THREE.Matrix4().makeRotationY(yaw)), af = new Frame(b, 0, 0, 0); af.m = m;
  for (const [px, pz, ph] of [[-w / 2 + 0.2, -d / 2, 2.45], [w / 2 - 0.2, -d / 2, 2.45], [-w / 2 + 0.2, d / 2 - 0.1, 1.95], [w / 2 - 0.2, d / 2 - 0.1, 1.95]] as [number, number, number][])
    af.geo(cached("vkShedPost" + (seed % 2), () => logGeo(0.07, 1, 71 + (seed % 2), 0.12).rotateZ(Math.PI / 2)), M.wood("#6e5034"), px, 0, pz, 0, 1, ph, 1);
  af.geo(cached("vkShedRoof" + w + d, () => thatchSlab(w + 0.6, d + 0.5, 0.55, 0.2, seed % 3)), M.thatch(), 0, 2.55, -d / 2 - 0.3);
  rb(af, M.mud(PAL.mud3), w - 0.4, 0.55, 0.45, 0, 0, -d / 2 + 0.35, { r: 0.12, rTop: 0.14, wob: 0.02, seed, step: 0.5 });
};
