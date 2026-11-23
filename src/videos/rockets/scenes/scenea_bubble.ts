// The DIWALI THOUGHT BUBBLE (shot 4, owner SCENE-A): "Is it Diwali already?" pops out of the Company officer's head.
// Inside, after "Ladies Celebrating Diwali" (c. 1760, Cleveland Museum of Art; research/VISUAL_REFS.md §2.5, §5.1): a
// night terrace under a moonless new-moon sky (Diwali falls on amavasya), three women in ghagras and odhnis holding
// sparklers (CAST crowd "lady": stylised and respectful), clay diyas along the parapet, a rangoli on the floor. NO
// deities, no text, no fake script. One camera-facing fx card (unlit: a thought is self-lit), redrawn per frame for the
// sparkler glitter and the diya flicker. bubble(out, at, size, t, t0): pops at t0 (scale with overshoot), thought dots
// trail down to the thinker's head.
import { Pen, INK, bodyFront, handPos, ellPts } from "../toon";
import type { P2, FrontOpts } from "../toon";
import { crowd } from "../rcast";
import type { Stage } from "../cast";
import type { V3 } from "../sets/types";
import { hh } from "../timing";

const W = 1000, H = 860;
/** the cloud outline: overlapping lobes round an ellipse (cx, cy, rx, ry) */
const LOBES: [number, number, number][] = (() => {
  const out: [number, number, number][] = [], cx = W / 2, cy = H / 2 - 20, rx = 395, ry = 300, n = 13;
  for (let i = 0; i < n; i++) { const a = (i / n) * Math.PI * 2 + 0.2, r = 92 + 26 * Math.sin(i * 2.3); out.push([cx + Math.cos(a) * rx, cy + Math.sin(a) * ry, r]); }
  return out;
})();
const cloudPath = (g: CanvasRenderingContext2D, grow = 0) => {
  g.beginPath();
  for (const [x, y, r] of LOBES) { g.moveTo(x + r + grow, y); g.arc(x, y, r + grow, 0, Math.PI * 2); }
  g.moveTo(W / 2 + 395 + grow, H / 2 - 20); g.ellipse(W / 2, H / 2 - 20, 395 + grow, 300 + grow, 0, 0, Math.PI * 2);
};
const LADIES = [crowd(0, "lady"), crowd(1, "lady"), crowd(2, "lady")];
/** the three women: x, scale, sparkler side, head tilt, look */
const POSE: [number, number, 1 | -1, number, number][] = [[300, 0.34, -1, -5, -0.3], [505, 0.37, 1, 3, 0.15], [705, 0.34, 1, 6, 0.35]];
const FLOOR = 640, PARAPET = 470;
/** one frame of the bubble's inside: k = time (s) for the glitter */
const drawInside = (p: Pen, k: number) => {
  const g = p.g;
  // the new-moon night sky: indigo, a few stars
  const sky = g.createLinearGradient(0, 120, 0, PARAPET);
  sky.addColorStop(0, "#15183f"); sky.addColorStop(1, "#3a2f6e");
  g.fillStyle = sky; g.fillRect(0, 0, W, H);
  for (let i = 0; i < 26; i++) {
    const x = 120 + hh(i, 3) * 760, y = 150 + hh(i, 4) * 280, tw = 0.6 + 0.4 * Math.sin(k * 5 + i * 1.7);
    g.fillStyle = `rgba(255,248,220,${(0.5 + 0.5 * tw).toFixed(2)})`; g.beginPath(); g.arc(x, y, 2.2 + 2 * hh(i, 5), 0, Math.PI * 2); g.fill();
  }
  // the parapet behind them (cream stucco) with its coping, and the warm terrace floor
  g.fillStyle = "#e7d6b4"; g.fillRect(0, PARAPET, W, FLOOR - PARAPET);
  g.fillStyle = "#cdb48a"; g.fillRect(0, PARAPET, W, 16);
  g.fillStyle = "#b9946a"; for (let x = 40; x < W; x += 120) g.fillRect(x, PARAPET + 40, 54, FLOOR - PARAPET - 60);
  const fl = g.createLinearGradient(0, FLOOR, 0, H);
  fl.addColorStop(0, "#c7955f"); fl.addColorStop(1, "#9a6a42");
  g.fillStyle = fl; g.fillRect(0, FLOOR, W, H - FLOOR);
  g.strokeStyle = INK; g.lineWidth = 6; g.beginPath(); g.moveTo(0, PARAPET); g.lineTo(W, PARAPET); g.moveTo(0, FLOOR); g.lineTo(W, FLOOR); g.stroke();
  // the rangoli on the floor (a ring of coloured petals round a lotus, seen in perspective)
  const rc: P2 = [W / 2, 742];
  for (let ring = 0; ring < 3; ring++) {
    const n = 8 + ring * 4, R = 34 + ring * 38, col = ["#e8454a", "#f3b33d", "#2fa07a"][ring];
    for (let i = 0; i < n; i++) {
      const a = (i / n) * Math.PI * 2 + ring * 0.2, x = rc[0] + Math.cos(a) * R * 1.9, y = rc[1] + Math.sin(a) * R * 0.5;
      g.fillStyle = col; g.beginPath(); g.ellipse(x, y, 16 + ring * 4, 7 + ring, a, 0, Math.PI * 2); g.fill();
    }
  }
  g.fillStyle = "#fbf3e2"; g.beginPath(); g.ellipse(rc[0], rc[1], 30, 11, 0, 0, Math.PI * 2); g.fill();
  // clay diyas along the parapet coping, flames flickering
  for (let i = 0; i < 9; i++) {
    const x = 70 + i * 107, y = PARAPET - 2, fk = 1 + 0.12 * Math.sin(k * 13 + i * 2.1);
    g.fillStyle = "#b8643a"; g.beginPath(); g.ellipse(x, y, 26, 11, 0, 0, Math.PI); g.closePath(); g.fill();
    g.strokeStyle = INK; g.lineWidth = 4; g.stroke();
    const fg = g.createRadialGradient(x, y - 24 * fk, 2, x, y - 22 * fk, 30);
    fg.addColorStop(0, "rgba(255,255,230,1)"); fg.addColorStop(0.45, "rgba(255,200,80,1)"); fg.addColorStop(1, "rgba(255,120,30,0)");
    g.fillStyle = fg; g.beginPath(); g.moveTo(x, y - 46 * fk); g.bezierCurveTo(x + 13, y - 26, x + 11, y - 8, x, y - 6); g.bezierCurveTo(x - 11, y - 8, x - 13, y - 26, x, y - 46 * fk); g.fill();
  }
  // the three women with sparklers (the faces stay the approved Ink Frames faces)
  POSE.forEach(([cx, s, side, tilt, look], i) => {
    const fo: FrontOpts = { mode: "stand", pose: "stand", hold: "sparkler", side, expr: i === 1 ? "smile" : "smile_closed", headTilt: tilt + 3 * Math.sin(k * 2.2 + i), look, seed: 2 + i, light: -2.2, blink: 0 };
    const o = LADIES[i].o;
    g.save(); g.translate(cx - 300 * s, FLOOR + 40 - 975 * s); g.scale(s, s);
    bodyFront(p, o, fo);
    const tip = handPos(o, fo).tip;
    g.restore();
    if (tip) {
      // the burning end: a white-hot core and a spray of gold sparks (redrawn every frame: they crackle)
      const tx = cx - 300 * s + tip[0] * s, ty = FLOOR + 40 - 975 * s + tip[1] * s;
      const gl = g.createRadialGradient(tx, ty, 1, tx, ty, 46);
      gl.addColorStop(0, "rgba(255,255,240,1)"); gl.addColorStop(0.3, "rgba(255,230,140,0.85)"); gl.addColorStop(1, "rgba(255,180,60,0)");
      g.fillStyle = gl; g.beginPath(); g.arc(tx, ty, 46, 0, Math.PI * 2); g.fill();
      g.lineCap = "round";
      for (let j = 0; j < 16; j++) {
        const a = hh(j + i * 31 + Math.floor(k * 18), 7) * Math.PI * 2, r0 = 8, r1 = 26 + 40 * hh(j + Math.floor(k * 18), 9);
        g.strokeStyle = j % 3 ? "#ffe38a" : "#fffbe8"; g.lineWidth = 3.4;
        g.beginPath(); g.moveTo(tx + Math.cos(a) * r0, ty + Math.sin(a) * r0); g.lineTo(tx + Math.cos(a) * r1, ty + Math.sin(a) * r1); g.stroke();
      }
    }
  });
};
/** the whole bubble card: ink rim, cream cloud, the inside clipped to an inner ellipse */
const drawBubble = (p: Pen, k: number) => {
  const g = p.g;
  g.fillStyle = INK; cloudPath(g, 12); g.fill();
  g.fillStyle = "#fff8ea"; cloudPath(g, 0); g.fill();
  g.save();
  g.beginPath(); g.ellipse(W / 2, H / 2 - 20, 372, 286, 0, 0, Math.PI * 2); g.clip();
  drawInside(p, k);
  g.restore();
  g.strokeStyle = INK; g.lineWidth = 10; g.beginPath(); g.ellipse(W / 2, H / 2 - 20, 372, 286, 0, 0, Math.PI * 2); g.stroke();
};
const drawDot = (p: Pen) => { const g = p.g; g.fillStyle = INK; g.beginPath(); g.arc(64, 64, 62, 0, Math.PI * 2); g.fill(); g.fillStyle = "#fff8ea"; g.beginPath(); g.arc(64, 64, 50, 0, Math.PI * 2); g.fill(); };
void ellPts;

/** pop scale at t (s) from t0: 0 -> 1.14 -> 1 over ~0.3 s (a cartoon pop), 0 before t0 */
const popAt = (t: number, t0: number) => {
  const x = (t - t0) / 0.3;
  if (x <= 0) return 0;
  if (x >= 1) return 1;
  const y = x - 1;
  return 1 + 3.2 * y * y * y + 2.2 * y * y;
};
/** THE BUBBLE: centred at `at` (world), `size` m wide when fully open, popping at t0; the thought dots run from `from`
 *  (the thinker's head top, world) up to the bubble's lower edge (they pop first, 2 f apart) */
export const diwaliBubble = (out: Stage, at: V3, size: number, from: V3, t: number, t0: number) => {
  const dots = 3;
  for (let i = 0; i < dots; i++) {
    const s = popAt(t, t0 - 0.2 + 0.07 * i);
    if (s <= 0.01) continue;
    const u = (i + 1) / (dots + 1), r = size * (0.035 + 0.025 * i) * s;
    const p: V3 = [from[0] + (at[0] - from[0]) * u, from[1] + (at[1] - size * 0.3 - from[1]) * u, from[2] + (at[2] - from[2]) * u];
    out.fx.push({ key: "tbDot", cw: 128, ch: 128, draw: drawDot, x: p[0], y: p[1], z: p[2], w: r * 2, h: r * 2, mode: "cut" });
  }
  const s = popAt(t, t0);
  if (s <= 0.01) return;
  const k = Math.round(t * 30) / 30;
  out.fx.push({ key: `tbDiwali|${k}`, cw: W, ch: H, draw: (p) => drawBubble(p, k), x: at[0], y: at[1], z: at[2], w: size * s, h: size * (H / W) * s, mode: "cut" });
};
