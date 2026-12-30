// THE HALL KIT (owner SETS-HALL): painted textures and furniture for the 1913 cinema hall and its school-day re-dress.
//   textures  gardenDropTex (the scene painter's garden drop), wingTex (cut-out tree wings), pelmetTex (maroon velvet
//             swags, gold braid and fringe), floorTex (stained floorboards), caneTex (bentwood cane weave), durrieTex,
//             palaceTex (the children's gold cardboard palace), bannerTex (a plain cloth banner: no words), glowDisc
//   furniture caneChair (1913 back rows: bentwood with a cane back), bench (1913 cheap rows: a plank bench),
//             monobloc (today: the plastic chair), bunting (a paper-flag string along a sagging cord), tassel()
// Nothing here carries writing (VISUAL_PLAN §3 period rules: picture boards only).
import * as THREE from "three";
import { ctex, jit } from "../paint";
import { V, tri } from "../build";
import { rbox, latheGeo } from "./setsa_kit";
import type { AddFn } from "./setsa_kit";
import type { V3 } from "./types";

const U = (r: () => number, a: number, b: number) => a + (b - a) * r();
const blob = (g: CanvasRenderingContext2D, x: number, y: number, rx: number, ry: number, col: string) => {
  g.fillStyle = col; g.beginPath(); g.ellipse(x, y, rx, ry, 0, 0, 7); g.fill();
};

// ======================================================================================================
// textures
// ======================================================================================================
/** the garden drop (4.2 x 3.8 m): a European scene-painter's garden as the Parsi stages bought them: a domed rotunda on
 *  the far terrace, a balustrade with urns, a gravel walk between flower beds, two framing trees. Painted loose. */
export const gardenDropTex = () => ctex("hl_gardenDrop", 1024, 1024, (g, r) => {
  const W = 1024, H = 1024, HZ = 560;
  let gr = g.createLinearGradient(0, 0, 0, HZ);
  gr.addColorStop(0, "#7d95a6"); gr.addColorStop(0.55, "#b5beb3"); gr.addColorStop(1, "#e0d2ab");
  g.fillStyle = gr; g.fillRect(0, 0, W, HZ + 40);
  // clouds: dry-brushed, a cool shadow under each
  for (let i = 0; i < 12; i++) {
    const cx = U(r, 60, 960), cy = U(r, 60, 320), cw = U(r, 70, 160);
    blob(g, cx, cy + 20, cw * 0.7, 10, "rgba(110,120,140,0.10)");
    for (let k = 0; k < 7; k++) blob(g, cx + U(r, -cw, cw) * 0.6, cy + U(r, -14, 14), cw * U(r, 0.3, 0.6), U(r, 12, 28), `rgba(244,238,222,${U(r, 0.08, 0.2).toFixed(3)})`);
  }
  // far hills and the tree line on the horizon
  const ridge = (y0: number, amp: number, col: string, s: number) => {
    g.fillStyle = col; g.beginPath(); g.moveTo(0, H);
    for (let x = 0; x <= W; x += 16) g.lineTo(x, y0 - amp * (0.5 + 0.5 * Math.sin(x * 0.006 + s)) - amp * 0.4 * Math.sin(x * 0.017 + s * 2));
    g.lineTo(W, H); g.closePath(); g.fill();
  };
  ridge(HZ - 40, 50, "#9aa79c", 1.3); ridge(HZ - 12, 34, "#86968a", 4.1);
  for (let i = 0; i < 70; i++) blob(g, U(r, 0, W), HZ - U(r, -6, 36), U(r, 16, 36), U(r, 14, 30), jit(r, "#5f7668", 0.12, 6, 0.1));
  g.fillStyle = "#5c7163"; g.fillRect(0, HZ, W, 50);
  // the rotunda on the far terrace: dark interior, six columns lit from the left, an entablature and a dome
  const px = 512, pb = HZ + 34;
  g.fillStyle = "#4c4a44"; g.fillRect(px - 80, pb - 122, 160, 110);
  for (let i = 0; i < 6; i++) {
    const x = px - 76 + i * 30.4;
    g.fillStyle = i < 3 ? "#e4dabd" : "#c6b997"; g.fillRect(x - 6, pb - 122, 12, 110);
    g.fillStyle = "rgba(80,70,60,0.35)"; g.fillRect(x + 2, pb - 122, 4, 110);
  }
  g.fillStyle = "#d6cbad"; g.fillRect(px - 92, pb - 140, 184, 20);
  g.fillStyle = "rgba(90,80,70,0.3)"; g.fillRect(px - 92, pb - 124, 184, 4);
  gr = g.createLinearGradient(px - 80, 0, px + 80, 0); gr.addColorStop(0, "#efe5c8"); gr.addColorStop(1, "#a99c7e");
  g.fillStyle = gr; g.beginPath(); g.ellipse(px, pb - 140, 80, 74, 0, Math.PI, 2 * Math.PI); g.fill();
  g.fillStyle = "#cfc3a3"; g.fillRect(px - 4, pb - 236, 8, 24); blob(g, px, pb - 238, 7, 7, "#cfc3a3");
  g.fillStyle = "#bdb193"; g.fillRect(px - 100, pb - 12, 200, 14);
  // the two framing trees (left and right): a trunk, then dark, mid and lit leaf masses (lit from the upper left)
  const tree = (x: number, side: number) => {
    g.fillStyle = "#4e3e32"; g.beginPath();
    g.moveTo(x - 24, 800); g.quadraticCurveTo(x - 12, 520, x + side * 40, 260); g.lineTo(x + side * 58, 272); g.quadraticCurveTo(x + 16, 540, x + 26, 800); g.closePath(); g.fill();
    g.strokeStyle = "rgba(30,20,15,0.5)"; g.lineWidth = 3; g.beginPath(); g.moveTo(x + 12, 790); g.quadraticCurveTo(x + 8, 560, x + side * 46, 300); g.stroke();
    const masses: [string, number, number][] = [["#34502f", 0, 0], ["#4f6e40", -10, -14], ["#7d9a5c", -22, -26]];
    for (const [col, ox, oy] of masses) for (let k = 0; k < 22; k++) {
      const fx = x + side * U(r, -60, 240) + ox, fy = U(r, -40, 500) + oy, rr = U(r, 46, 96) * (col === "#7d9a5c" ? 0.5 : 1);
      blob(g, fx, fy, rr, rr * 0.8, jit(r, col, 0.12, 8, 0.1));
    }
  };
  tree(80, 1); tree(944, -1);
  // the terrace balustrade (a gap with steps in the middle) and two urns on its piers
  const by = 668;
  g.fillStyle = "#bfb392"; g.fillRect(0, by + 58, W, 16);
  for (let x = 8; x < W; x += 21) {
    if (x > 462 && x < 562) continue;
    g.fillStyle = "#d2c6a5"; g.beginPath(); g.ellipse(x, by + 34, 7, 22, 0, 0, 7); g.fill();
    g.fillStyle = "rgba(80,70,60,0.28)"; g.beginPath(); g.ellipse(x + 3, by + 36, 3, 18, 0, 0, 7); g.fill();
  }
  g.fillStyle = "#dacfae"; g.fillRect(0, by, 462, 12); g.fillRect(562, by, W - 562, 12);
  for (const x of [240, 462, 562, 784]) {
    g.fillStyle = "#cdc19f"; g.fillRect(x - (x === 462 ? 26 : x === 562 ? 0 : 18), by - 14, 26, 88);
    if (x === 240 || x === 784) {
      g.fillStyle = "#b8ab88"; g.beginPath(); g.moveTo(x - 16, by - 14); g.quadraticCurveTo(x - 30, by - 60, x - 14, by - 74); g.lineTo(x + 14, by - 74); g.quadraticCurveTo(x + 30, by - 60, x + 16, by - 14); g.fill();
      for (let k = 0; k < 6; k++) blob(g, x + U(r, -22, 22), by - 84 - U(r, 0, 26), U(r, 10, 16), U(r, 9, 13), jit(r, k % 2 ? "#a04a52" : "#5b7a46", 0.15, 8, 0.1));
    }
  }
  for (let k = 0; k < 4; k++) { g.fillStyle = k % 2 ? "#c4b794" : "#d8cdab"; g.fillRect(462, by + 30 + k * 11, 100, 11); }
  // the lawn and the gravel walk converging on the steps; flower beds along it; painted grass strokes
  gr = g.createLinearGradient(0, by + 74, 0, H); gr.addColorStop(0, "#809a58"); gr.addColorStop(1, "#4a643a");
  g.fillStyle = gr; g.fillRect(0, by + 74, W, H - by - 74);
  g.fillStyle = "#c4ae80"; g.beginPath(); g.moveTo(470, by + 74); g.lineTo(554, by + 74); g.lineTo(780, H); g.lineTo(244, H); g.closePath(); g.fill();
  for (let i = 0; i < 260; i++) { const y = U(r, by + 80, H), k = (y - by - 74) / (H - by - 74), x = 512 + U(r, -1, 1) * (42 + 226 * k); blob(g, x, y, 2 + 3 * k, 1 + 1.5 * k, `rgba(${r() < 0.5 ? "120,100,70" : "230,215,180"},0.4)`); }
  for (const side of [-1, 1]) for (let i = 0; i < 90; i++) {
    const k = r(), y = by + 82 + k * (H - by - 100), x = 512 + side * (54 + 236 * k + U(r, 4, 60) * (0.4 + k));
    const col = ["#c24a5a", "#e6dccb", "#d9a43a", "#a83a46", "#e889a0"][Math.floor(r() * 5)];
    blob(g, x, y + 4, 6 + 9 * k, 4 + 5 * k, "rgba(40,60,30,0.55)"); blob(g, x, y, 3 + 6 * k, 2.5 + 4 * k, col);
  }
  g.strokeStyle = "rgba(150,180,100,0.35)"; g.lineWidth = 2;
  for (let i = 0; i < 420; i++) { const x = U(r, 0, W), y = U(r, by + 90, H); if (Math.abs(x - 512) < 40 + (y - by) * 0.75) continue; g.beginPath(); g.moveTo(x, y); g.lineTo(x + U(r, -3, 3), y - U(r, 6, 14)); g.stroke(); }
  // the canvas: faint vertical seams of the stitched cloth, a darker hem, an edge vignette
  g.fillStyle = "rgba(60,50,40,0.10)"; for (const x of [256, 512, 768]) g.fillRect(x - 1, 0, 2, H);
  gr = g.createLinearGradient(0, H - 70, 0, H); gr.addColorStop(0, "rgba(30,25,20,0)"); gr.addColorStop(1, "rgba(30,25,20,0.45)");
  g.fillStyle = gr; g.fillRect(0, H - 70, W, 70);
  gr = g.createRadialGradient(W / 2, H / 2, 300, W / 2, H / 2, 760); gr.addColorStop(0, "rgba(0,0,0,0)"); gr.addColorStop(1, "rgba(30,20,30,0.35)");
  g.fillStyle = gr; g.fillRect(0, 0, W, H);
});

/** a cut-out tree wing (side = -1: stage left, the trunk on the offstage left edge; +1 mirrored); 512 x 1024 alpha */
export const wingTex = (side: number, k = 0) => ctex(`hl_wing${side}_${k}`, 512, 1024, (g, r) => {
  g.clearRect(0, 0, 512, 1024);
  const off = side < 0 ? 0 : 512, dir = side < 0 ? 1 : -1, X = (x: number) => off + dir * x;
  // the trunk rises along the offstage edge and leans onstage near the top
  g.fillStyle = "#4b3a2e"; g.beginPath();
  g.moveTo(X(30), 1024); g.quadraticCurveTo(X(60), 600, X(140 + 40 * k), 240); g.lineTo(X(210 + 40 * k), 260); g.quadraticCurveTo(X(150), 620, X(170), 1024); g.closePath(); g.fill();
  g.strokeStyle = "rgba(25,18,14,0.6)"; g.lineWidth = 4; g.beginPath(); g.moveTo(X(120), 1020); g.quadraticCurveTo(X(110), 640, X(170 + 40 * k), 270); g.stroke();
  // leaves: a mass at the top spilling onstage, and smaller clumps down the onstage edge (an irregular cut edge)
  const clumps: [number, number, number][] = [];
  for (let i = 0; i < 26; i++) clumps.push([U(r, 40, 470), U(r, 20, 330), U(r, 50, 90)]);
  for (let i = 0; i < 9; i++) clumps.push([U(r, 180, 330), U(r, 330, 760), U(r, 32, 58)]);
  for (const [x, y, rr] of clumps) blob(g, X(x), y + 6, rr + 5, rr * 0.82 + 5, "#1e2a1c");
  for (const [x, y, rr] of clumps) blob(g, X(x), y, rr, rr * 0.82, jit(r, "#35502f", 0.12, 8, 0.1));
  for (const [x, y, rr] of clumps) blob(g, X(x) - 10 * dir, y - 12, rr * 0.62, rr * 0.5, jit(r, "#557545", 0.14, 8, 0.12));
  for (const [x, y, rr] of clumps) if (r() < 0.6) blob(g, X(x) - 18 * dir, y - 22, rr * 0.3, rr * 0.24, jit(r, "#86a463", 0.12, 8, 0.12));
  // a ground row of shrubs at the foot
  for (let i = 0; i < 10; i++) blob(g, X(U(r, 0, 380)), U(r, 930, 990), U(r, 40, 70), U(r, 30, 50), jit(r, "#3a5634", 0.12, 8, 0.1));
});

/** the pelmet (4 m x 0.44 m, 2048 x 256 alpha): a maroon velvet header with gold braid and embroidered roundels,
 *  N swags below it (folds following the swag, a sheen on each fold), a gold fringe on every swag's hem. The joints
 *  between swags sit at v = JOINT (tassels hang there). */
export const PELMET = { n: 11, joint: 150 / 256 };
export const pelmetTex = () => ctex("hl_pelmet", 2048, 256, (g, r) => {
  const W = 2048, n = PELMET.n, sw = W / n, J = 150, B = 232, HD = 62;
  g.clearRect(0, 0, W, 256);
  // the header band
  let gr = g.createLinearGradient(0, 0, 0, HD); gr.addColorStop(0, "#5a141e"); gr.addColorStop(0.5, "#7c2230"); gr.addColorStop(1, "#5e1620");
  g.fillStyle = gr; g.fillRect(0, 0, W, HD + 4);
  // the swags: velvet sheen across each, darker toward the hem; fold arcs follow the swag's curve
  const hem = (x: number) => { const i = Math.floor(x / sw), m = (i + 0.5) * sw, u = (x - m) / (sw / 2); return J + (B - J) * (1 - u * u); };
  for (let i = 0; i < n; i++) {
    const x0 = i * sw, m = x0 + sw / 2;
    g.save(); g.beginPath(); g.moveTo(x0, HD);
    for (let x = x0; x <= x0 + sw + 0.5; x += 4) g.lineTo(x, hem(Math.min(x, x0 + sw - 0.01)));
    g.lineTo(x0 + sw, HD); g.closePath(); g.clip();
    gr = g.createLinearGradient(x0, 0, x0 + sw, 0);
    gr.addColorStop(0, "#4a0f18"); gr.addColorStop(0.3, "#86283a"); gr.addColorStop(0.55, "#9a3244"); gr.addColorStop(1, "#4a0f18");
    g.fillStyle = gr; g.fillRect(x0, HD, sw, 256);
    for (let k = 1; k <= 5; k++) {
      const yk = HD + (B - HD) * (k / 6), dip = (B - J) * (k / 6) * 0.9;
      g.strokeStyle = "rgba(30,4,10,0.45)"; g.lineWidth = 7; g.beginPath(); g.moveTo(x0, yk - dip); g.quadraticCurveTo(m, yk + dip, x0 + sw, yk - dip); g.stroke();
      g.strokeStyle = "rgba(230,140,150,0.16)"; g.lineWidth = 3; g.beginPath(); g.moveTo(x0, yk - dip - 6); g.quadraticCurveTo(m, yk + dip - 6, x0 + sw, yk - dip - 6); g.stroke();
    }
    g.restore();
  }
  // gold fringe on the hems (short strands, a braid line above them)
  for (let x = 0; x < W; x += 3) {
    const y = hem(x); g.strokeStyle = r() < 0.5 ? "#c99a3c" : "#e2b85a"; g.lineWidth = 2;
    g.beginPath(); g.moveTo(x, y - 3); g.lineTo(x + U(r, -1, 1), y + 14 + U(r, 0, 6)); g.stroke();
  }
  g.strokeStyle = "#d8ae52"; g.lineWidth = 5; g.beginPath();
  for (let x = 0; x <= W; x += 4) { const y = hem(Math.min(x, W - 0.01)) - 4; if (x === 0) g.moveTo(x, y); else g.lineTo(x, y); }
  g.stroke();
  // gold braid on the header (two cords and a running zigzag), an embroidered roundel above each swag
  for (const y of [10, HD - 2]) { g.fillStyle = "#c79a40"; g.fillRect(0, y - 4, W, 8); g.fillStyle = "rgba(255,230,160,0.5)"; g.fillRect(0, y - 3, W, 2); }
  g.strokeStyle = "#b8893a"; g.lineWidth = 3; g.beginPath();
  for (let x = 0; x <= W; x += 18) g.lineTo(x, (x / 18) % 2 ? 22 : 42);
  g.stroke();
  for (let i = 0; i < n; i++) {
    const m = (i + 0.5) * sw, cy = HD + 34;
    g.fillStyle = "#c99a3c"; g.beginPath(); g.arc(m, cy, 20, 0, 7); g.fill();
    g.fillStyle = "#6e1a28"; g.beginPath(); g.arc(m, cy, 13, 0, 7); g.fill();
    for (let k = 0; k < 8; k++) { const a = (k / 8) * Math.PI * 2; blob(g, m + Math.cos(a) * 28, cy + Math.sin(a) * 28, 6, 6, "#d6aa4c"); }
    blob(g, m, cy, 6, 6, "#e8c46a");
  }
  // the joints: a gold rosette where each tassel hangs
  for (let i = 0; i <= n; i++) { blob(g, i * sw, J - 6, 13, 13, "#c99a3c"); blob(g, i * sw, J - 6, 6, 6, "#f0cc78"); }
});

/** stained floorboards running along v (1 m x 1 m): 6 boards, butt joints, nails, wear down the middle of each */
export const floorTex = (key: string, base: string) => ctex("hl_floor" + key, 512, 512, (g, r) => {
  const n = 6, bw = 512 / n;
  for (let i = 0; i < n; i++) {
    const x = i * bw, col = jit(r, base, 0.12, 4, 0.12), j = U(r, 0, 512);
    g.fillStyle = col; g.fillRect(x, 0, bw, 512);
    for (let k = 0; k < 7; k++) { g.strokeStyle = `rgba(${r() < 0.6 ? "30,15,8,0.22" : "255,225,180,0.10"})`; g.lineWidth = U(r, 1, 3); const gx = x + U(r, 6, bw - 6); g.beginPath(); g.moveTo(gx, 0); g.bezierCurveTo(gx + U(r, -6, 6), 170, gx + U(r, -6, 6), 340, gx, 512); g.stroke(); }
    const wear = g.createLinearGradient(x, 0, x + bw, 0); wear.addColorStop(0, "rgba(0,0,0,0.1)"); wear.addColorStop(0.5, "rgba(255,230,200,0.06)"); wear.addColorStop(1, "rgba(0,0,0,0.1)");
    g.fillStyle = wear; g.fillRect(x, 0, bw, 512);
    g.fillStyle = "rgba(20,10,5,0.75)"; g.fillRect(x, 0, 2.5, 512); g.fillRect(x, j, bw, 2.5);
    for (const y of [j - 10, j + 12]) for (const dx of [12, bw - 12]) blob(g, x + dx, (y + 512) % 512, 2, 2, "rgba(20,15,10,0.8)");
  }
});

/** cane weave (the bentwood chair's back and seat): honey strands, dark open octagons */
export const caneTex = () => ctex("hl_cane", 256, 256, (g) => {
  g.fillStyle = "#2c1d14"; g.fillRect(0, 0, 256, 256);
  g.lineCap = "round";
  const S = 32;
  const line = (x0: number, y0: number, x1: number, y1: number) => {
    g.strokeStyle = "#b8925a"; g.lineWidth = 6; g.beginPath(); g.moveTo(x0, y0); g.lineTo(x1, y1); g.stroke();
    g.strokeStyle = "rgba(255,236,190,0.35)"; g.lineWidth = 2; g.beginPath(); g.moveTo(x0, y0 - 1); g.lineTo(x1, y1 - 1); g.stroke();
  };
  for (let i = -8; i <= 16; i++) { line(i * S, 0, i * S, 256); line(0, i * S, 256, i * S); line(i * S, 0, i * S + 256, 256); line(i * S + 256, 0, i * S, 256); }
});

/** a striped cotton durrie (the musicians sit on it): indigo, madder red and cream bands */
export const durrieTex = () => ctex("hl_durrie", 256, 256, (g, r) => {
  const cols = ["#2e3a6a", "#9a3030", "#e0d4b4", "#9a3030", "#2e3a6a", "#c08a3a"];
  let y = 0, i = 0;
  while (y < 256) { const h = [36, 10, 6, 10, 36, 8][i % 6]; g.fillStyle = jit(r, cols[i % 6], 0.06, 3, 0.08); g.fillRect(0, y, 256, h); y += h; i++; }
  g.fillStyle = "rgba(255,255,255,0.05)"; for (let x = 0; x < 256; x += 4) g.fillRect(x, 0, 1, 256);
});

/** the children's palace (1024 x 1024 alpha): gold paint on cut cardboard, felt-pen outlines, painted windows and an
 *  arched door, glitter; the brown card shows at the cut edge */
export const palaceTex = () => ctex("hl_palace", 1024, 1024, (g, r) => {
  g.clearRect(0, 0, 1024, 1024);
  const path = new Path2D();
  const dome = (cx: number, base: number, rw: number, rh: number) => {
    path.moveTo(cx - rw, base); path.bezierCurveTo(cx - rw * 1.15, base - rh * 0.7, cx - rw * 0.3, base - rh * 0.9, cx, base - rh * 1.15);
    path.bezierCurveTo(cx + rw * 0.3, base - rh * 0.9, cx + rw * 1.15, base - rh * 0.7, cx + rw, base); path.closePath();
    path.rect(cx - 3, base - rh * 1.15 - 34, 6, 36);
  };
  // the body, the central drum and dome, two side towers with small domes, crenellations
  path.rect(150, 470, 724, 554);
  path.rect(380, 330, 264, 150); dome(512, 340, 150, 210);
  for (const x of [150, 874]) { path.rect(x - 70, 300, 140, 724); dome(x, 306, 80, 120); }
  for (let x = 222; x < 380; x += 36) path.rect(x, 448, 22, 26);
  for (let x = 650; x < 800; x += 36) path.rect(x, 448, 22, 26);
  g.lineJoin = "round";
  g.strokeStyle = "#8a6a44"; g.lineWidth = 18; g.stroke(path);
  const gr = g.createLinearGradient(0, 100, 0, 1024); gr.addColorStop(0, "#f2cf68"); gr.addColorStop(0.5, "#dcaa3c"); gr.addColorStop(1, "#c08a2c");
  g.fillStyle = gr; g.fill(path);
  g.strokeStyle = "#7a4e18"; g.lineWidth = 5; g.stroke(path);
  // windows, door, outlines of the courses, glitter
  g.fillStyle = "#3a2a6a";
  const arch = (x: number, y: number, w: number, h: number) => { g.beginPath(); g.moveTo(x - w / 2, y); g.lineTo(x - w / 2, y - h + w / 2); g.quadraticCurveTo(x - w / 2, y - h - w * 0.3, x, y - h - w * 0.45); g.quadraticCurveTo(x + w / 2, y - h - w * 0.3, x + w / 2, y - h + w / 2); g.lineTo(x + w / 2, y); g.closePath(); g.fill(); g.strokeStyle = "#7a4e18"; g.lineWidth = 4; g.stroke(); };
  arch(512, 1024, 170, 300);
  for (const x of [290, 734]) { arch(x, 700, 70, 110); arch(x, 900, 70, 110); }
  for (const x of [150, 874]) { arch(x, 520, 50, 80); arch(x, 760, 50, 80); }
  for (const x of [450, 512, 574]) arch(x, 460, 34, 70);
  g.strokeStyle = "rgba(120,70,20,0.55)"; g.lineWidth = 3;
  for (const y of [560, 790]) { g.beginPath(); g.moveTo(160, y); g.lineTo(864, y + U(r, -4, 4)); g.stroke(); }
  for (let i = 0; i < 500; i++) { const x = U(r, 90, 940), y = U(r, 120, 1010); if (g.getImageData(x, y, 1, 1).data[3] < 200) continue; blob(g, x, y, 1.6, 1.6, r() < 0.5 ? "rgba(255,250,210,0.9)" : "rgba(255,210,120,0.7)"); }
});

/** a plain cotton banner (no words): cream, a saffron border, a marigold rosette at each end */
export const bannerTex = () => ctex("hl_banner", 1024, 256, (g, r) => {
  g.fillStyle = "#efe6d0"; g.fillRect(0, 0, 1024, 256);
  g.fillStyle = "#e88a1e"; g.fillRect(0, 0, 1024, 26); g.fillRect(0, 230, 1024, 26);
  g.fillStyle = "#c63a3a"; g.fillRect(0, 26, 1024, 6); g.fillRect(0, 224, 1024, 6);
  for (const x of [90, 934]) for (let k = 0; k < 18; k++) { const a = (k / 18) * Math.PI * 2; blob(g, x + Math.cos(a) * 34, 128 + Math.sin(a) * 34, 16, 16, jit(r, "#f0a01e", 0.1, 6, 0.1)); }
  for (const x of [90, 934]) blob(g, x, 128, 22, 22, "#c8641a");
  g.fillStyle = "rgba(120,100,70,0.08)"; for (let y = 0; y < 256; y += 3) g.fillRect(0, y, 1024, 1);
});

/** a proscenium pilaster (256 x 1024 = 1.14 x 5 m): cream-ochre distemper, a recessed panel with a stencilled vine,
 *  a gilt capital band; the INNER edge (u = 1) carries a maroon band and a gilt line (mirror the u for the right side) */
export const prosTex = () => ctex("hl_pros", 256, 1024, (g, r) => {
  g.fillStyle = "#c9b38a"; g.fillRect(0, 0, 256, 1024);
  for (let i = 0; i < 160; i++) blob(g, U(r, 0, 256), U(r, 0, 1024), U(r, 10, 40), U(r, 10, 50), `rgba(${r() < 0.5 ? "120,90,60" : "240,225,190"},0.06)`);
  // the panel
  g.fillStyle = "#b39a6c"; g.fillRect(36, 96, 150, 840);
  g.strokeStyle = "#6a1c26"; g.lineWidth = 6; g.strokeRect(36, 96, 150, 840);
  g.strokeStyle = "#c99a3c"; g.lineWidth = 3; g.strokeRect(46, 106, 130, 820);
  g.strokeStyle = "#6e6a3a"; g.lineWidth = 4; g.beginPath();
  for (let y = 120; y <= 910; y += 6) { const x = 111 + 22 * Math.sin(y * 0.03); if (y === 120) g.moveTo(x, y); else g.lineTo(x, y); }
  g.stroke();
  for (let y = 130; y < 910; y += 26) {
    const x = 111 + 22 * Math.sin(y * 0.03), s = Math.cos(y * 0.03) > 0 ? 1 : -1;
    blob(g, x + s * 14, y, 11, 5, "#7a7a44"); if ((y / 26) % 3 < 1) blob(g, x - s * 10, y + 8, 6, 6, "#8a2a34");
  }
  // the capital band (gilt dentils) and the plinth
  g.fillStyle = "#b8893a"; g.fillRect(0, 0, 256, 60);
  for (let x = 4; x < 256; x += 16) { g.fillStyle = "#e0b85a"; g.fillRect(x, 14, 9, 30); }
  g.fillStyle = "#6a1c26"; g.fillRect(0, 60, 256, 10);
  g.fillStyle = "#7a5a3e"; g.fillRect(0, 960, 256, 64); g.fillStyle = "#c99a3c"; g.fillRect(0, 956, 256, 5);
  // the inner edge: gilt line, maroon band
  g.fillStyle = "#c99a3c"; g.fillRect(206, 0, 5, 1024);
  g.fillStyle = "#6a1c26"; g.fillRect(214, 0, 42, 1024);
  g.fillStyle = "rgba(255,200,120,0.25)"; g.fillRect(214, 0, 4, 1024);
});

/** the stage's front board (1024 x 128 = 4.4 x 0.6 m): maroon paint, cream-framed panels with gilt corner dots, a dark
 *  skirting, scuffs from the musicians' feet */
export const stageFrontTex = () => ctex("hl_stageFront", 1024, 128, (g, r) => {
  g.fillStyle = "#5a1a22"; g.fillRect(0, 0, 1024, 128);
  g.fillStyle = "#3a1016"; g.fillRect(0, 108, 1024, 20);
  g.fillStyle = "#c9a35a"; g.fillRect(0, 4, 1024, 5);
  const n = 8, pw = 1024 / n;
  for (let i = 0; i < n; i++) {
    const x = i * pw + 12;
    g.strokeStyle = "#cdb88e"; g.lineWidth = 5; g.strokeRect(x, 20, pw - 24, 78);
    g.strokeStyle = "rgba(20,5,8,0.5)"; g.lineWidth = 2; g.strokeRect(x + 5, 25, pw - 34, 68);
    for (const [dx, dy] of [[0, 0], [pw - 24, 0], [0, 78], [pw - 24, 78]]) blob(g, x + dx, 20 + dy, 5, 5, "#e0b85a");
  }
  for (let i = 0; i < 40; i++) blob(g, U(r, 0, 1024), U(r, 80, 120), U(r, 6, 30), U(r, 2, 5), "rgba(30,15,10,0.25)");
});

/** the ground row (1024 x 160 alpha; 3.8 x 0.6 m): a cut-out of low hedges and flower beds along the drop's foot */
export const groundRowTex = () => ctex("hl_groundRow", 1024, 160, (g, r) => {
  g.clearRect(0, 0, 1024, 160);
  for (let i = 0; i < 60; i++) blob(g, U(r, 0, 1024), U(r, 70, 150), U(r, 30, 60), U(r, 24, 44), "#1e2a1c");
  for (let i = 0; i < 60; i++) blob(g, U(r, 0, 1024), U(r, 74, 150), U(r, 26, 52), U(r, 20, 38), jit(r, "#3e5a34", 0.12, 8, 0.1));
  for (let i = 0; i < 50; i++) blob(g, U(r, 0, 1024), U(r, 64, 120), U(r, 12, 26), U(r, 9, 18), jit(r, "#65864c", 0.14, 8, 0.12));
  for (let i = 0; i < 90; i++) blob(g, U(r, 0, 1024), U(r, 60, 130), U(r, 4, 7), U(r, 4, 6), ["#c24a5a", "#e6dccb", "#d9a43a", "#e889a0"][Math.floor(r() * 4)]);
  g.fillStyle = "#2a2018"; g.fillRect(0, 148, 1024, 12);
});

/** the cloth screen: bleached cotton, a faint weave, two stitched seams, a little darker toward the hem */
export const clothTex = () => ctex("hl_cloth", 256, 256, (g, r) => {
  g.fillStyle = "#f4f2ec"; g.fillRect(0, 0, 256, 256);
  for (let y = 0; y < 256; y += 2) { g.fillStyle = `rgba(150,140,120,${U(r, 0.02, 0.05).toFixed(3)})`; g.fillRect(0, y, 256, 1); }
  for (let x = 0; x < 256; x += 2) { g.fillStyle = `rgba(150,140,120,${U(r, 0.015, 0.04).toFixed(3)})`; g.fillRect(x, 0, 1, 256); }
  g.fillStyle = "rgba(120,110,90,0.08)"; for (const x of [85, 171]) g.fillRect(x - 1, 0, 2, 256);
  const gr = g.createLinearGradient(0, 200, 0, 256); gr.addColorStop(0, "rgba(90,80,70,0)"); gr.addColorStop(1, "rgba(90,80,70,0.08)");
  g.fillStyle = gr; g.fillRect(0, 200, 256, 56);
});

// ======================================================================================================
// furniture (all into a Batch add(); the chair / bench faces -z, toward the stage)
// ======================================================================================================
const cyl = (r0: number, r1: number, h: number) => new THREE.CylinderGeometry(r1, r0, h, 10, 1);
/** a round rod of radius r from a to b */
export const along = (add: AddFn, mat: THREE.Material, a: THREE.Vector3, b: THREE.Vector3, r: number) => {
  const d = b.clone().sub(a), g = cyl(r, r, d.length());
  g.applyQuaternion(new THREE.Quaternion().setFromUnitVectors(V(0, 1, 0), d.clone().normalize()));
  g.translate((a.x + b.x) / 2, (a.y + b.y) / 2, (a.z + b.z) / 2);
  add(g, mat);
};
export type ChairMats = { wood: THREE.Material; cane: THREE.Material };
/** a bentwood cane-back chair: seat top `seat` high at (x, z), its back toward +z (the lens) */
export const caneChair = (add: AddFn, m: ChairMats, x: number, z: number, seat = 0.45, yaw = 0) => {
  const R = new THREE.Matrix4().makeRotationY(yaw), P = (dx: number, y: number, dz: number) => V(dx, y, dz).applyMatrix4(R).add(V(x, 0, z));
  // the back rakes toward +z (behind the sitter): RK = its lean (rad), H = the posts' height above the seat
  const zb = 0.19, hw = 0.19, H = 0.3, RK = 0.16, zAt = (h: number) => zb + Math.tan(RK) * h;
  // the back posts run from the floor up into the bent top hoop
  for (const s of [-1, 1]) {
    along(add, m.wood, P(s * 0.17, 0, zb + 0.05), P(s * hw, seat, zb), 0.016);
    along(add, m.wood, P(s * hw, seat, zb), P(s * hw, seat + H, zAt(H)), 0.016);
    along(add, m.wood, P(s * 0.16, 0, -0.18), P(s * 0.17, seat - 0.02, -0.15), 0.017);
  }
  const hoop = new THREE.TorusGeometry(hw, 0.017, 6, 16, Math.PI).applyMatrix4(new THREE.Matrix4().makeRotationX(RK));
  hoop.translate(0, seat + H, zAt(H)); hoop.applyMatrix4(R); hoop.translate(x, 0, z); add(hoop, m.wood);
  // the cane panel between the posts (both faces), framed by two rails
  const panel = new THREE.PlaneGeometry(hw * 2 - 0.03, 0.2);
  const pm = new THREE.Matrix4().makeRotationX(RK).setPosition(0, seat + 0.18, zAt(0.18));
  for (const ry of [0, Math.PI]) { const pg = panel.clone().applyMatrix4(new THREE.Matrix4().makeRotationY(ry)).applyMatrix4(pm).applyMatrix4(R); pg.translate(x, 0, z); add(pg, m.cane); }
  along(add, m.wood, P(-hw, seat + 0.08, zAt(0.08)), P(hw, seat + 0.08, zAt(0.08)), 0.012);
  along(add, m.wood, P(-hw, seat + 0.28, zAt(0.28)), P(hw, seat + 0.28, zAt(0.28)), 0.012);
  // the round seat: a bent rim and the cane inside; a leg ring below
  const rim = new THREE.TorusGeometry(0.205, 0.018, 6, 24).rotateX(Math.PI / 2); rim.translate(0, seat - 0.015, 0); rim.applyMatrix4(R); rim.translate(x, 0, z); add(rim, m.wood);
  const disc = new THREE.CircleGeometry(0.2, 24).rotateX(-Math.PI / 2); disc.translate(x, seat - 0.008, z); add(disc, m.cane);
  const ring = new THREE.TorusGeometry(0.2, 0.009, 5, 20).rotateX(Math.PI / 2); ring.translate(x, 0.22, z + 0.02); add(ring, m.wood);
};
/** a backless plank bench along x from x0 to x1 at z (seat top `seat`, 0.3 m deep), trestle legs every metre */
export const bench = (add: AddFn, wood: THREE.Material, dark: THREE.Material, x0: number, x1: number, z: number, seat = 0.45) => {
  rbox(add, wood, x0, x1, seat - 0.05, seat, z - 0.15, z + 0.15, 0.012, { tile: 1 });
  rbox(add, dark, x0 + 0.05, x1 - 0.05, 0.1, 0.14, z - 0.025, z + 0.025, 0.01);
  const n = Math.max(2, Math.round((x1 - x0) / 1.0) + 1);
  for (let i = 0; i < n; i++) {
    const x = x0 + 0.12 + ((x1 - x0 - 0.24) * i) / (n - 1);
    for (const s of [-1, 1]) {
      const g = new THREE.BoxGeometry(0.05, seat - 0.05, 0.05).translate(0, (seat - 0.05) / 2, 0).applyMatrix4(new THREE.Matrix4().makeRotationX(s * 0.12));
      g.translate(x, 0, z + s * 0.1); add(g, dark);
    }
    rbox(add, dark, x - 0.03, x + 0.03, seat - 0.09, seat - 0.05, z - 0.14, z + 0.14, 0.008);
  }
};
/** the plastic monobloc chair (today): a moulded seat, a slotted back raked toward +z, splayed legs, armrests */
export const monobloc = (add: AddFn, mat: THREE.Material, x: number, z: number, seat = 0.44) => {
  rbox(add, mat, x - 0.22, x + 0.22, seat - 0.035, seat, z - 0.2, z + 0.2, 0.03, { seg: 2 });
  const back = new THREE.Matrix4().makeRotationX(0.2).setPosition(x, seat, z + 0.2);
  for (const [y0, y1] of [[0.06, 0.12], [0.16, 0.22], [0.26, 0.32], [0.35, 0.43]] as [number, number][])
    rbox(add, mat, -0.21, 0.21, y0, y1, -0.012, 0.012, 0.012, { m: back });
  for (const s of [-1, 1]) {
    rbox(add, mat, s * 0.21 - 0.025, s * 0.21 + 0.025, 0.0, 0.43, -0.014, 0.014, 0.012, { m: back });
    rbox(add, mat, x + s * 0.235 - 0.02, x + s * 0.235 + 0.02, seat + 0.17, seat + 0.2, z - 0.16, z + 0.2, 0.012);
    for (const dz of [-0.17, 0.17]) {
      const leg = new THREE.BoxGeometry(0.045, seat - 0.02, 0.045).translate(0, -(seat - 0.02) / 2, 0).applyMatrix4(new THREE.Matrix4().makeRotationFromEuler(new THREE.Euler(-Math.sign(dz) * 0.1, 0, s * 0.1)));
      leg.translate(x + s * 0.19, seat - 0.03, z + dz); add(leg, mat);
    }
  }
};
/** a paper-flag string from a to b sagging by `sag` at the middle: n triangles in turn of `mats`, a thin cord */
export const bunting = (add: AddFn, mats: THREE.Material[], cord: THREE.Material, a: V3, b: V3, sag: number, n: number, seed = 0, flag = 0.17) => {
  const P = (u: number) => V(a[0] + (b[0] - a[0]) * u, a[1] + (b[1] - a[1]) * u - 4 * sag * u * (1 - u), a[2] + (b[2] - a[2]) * u);
  const pts = Array.from({ length: 25 }, (_, i) => P(i / 24));
  add(new THREE.TubeGeometry(new THREE.CatmullRomCurve3(pts), 48, 0.005, 4), cord);
  for (let i = 0; i < n; i++) {
    const u0 = (i + 0.12) / n, u1 = (i + 0.88) / n, p0 = P(u0), p1 = P(u1);
    const sw = Math.sin(i * 12.9898 + seed * 78.233) * 43758.5453, j = sw - Math.floor(sw);
    const tip = p0.clone().lerp(p1, 0.5).add(V(0, -flag * (0.9 + 0.2 * j), (j - 0.5) * 0.08));
    add(tri(p0, p1, tip), mats[(i + seed) % mats.length]);
  }
};
/** a gold tassel hanging from (x, y, z): a cord, a knob and a fringed bell (local y up from its tip) */
export const tassel = (add: AddFn, gold: THREE.Material, x: number, y: number, z: number, len = 0.2) => {
  const k = len / 0.2;
  const g = latheGeo("hl_tassel", [[0.0, 0], [0.03, 0.005], [0.034, 0.03], [0.026, 0.085], [0.012, 0.1], [0.022, 0.112], [0.024, 0.13], [0.012, 0.145], [0.005, 0.15], [0.004, 0.2]], 12).clone();
  g.scale(k, k, k); g.translate(x, y - len, z); add(g, gold);
};
