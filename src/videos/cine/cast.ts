// CAST: who is in the film. The head is an approved toon.ts outfit; Wear dresses the jointed body of figure.ts.
import type { TOutfit } from "./dress";
import type { Wear } from "./figure";

const SK = ["#ffe8d2", "#fbdcbc", "#f7d2ae", "#fae3c8", "#f2c9a2"] as const; // the one skin range of the channel
/** the old signalman: heavy blue coat, brass buttons, madder turban, grey moustache */
export const SIGNALMAN: Wear = {
  head: { jacket: "#2f3d5c", pants: "#2b2f3a", boots: "#2a1d18", skin: SK[2], build: "elder", hat: "akTurban", moustache: "#4d4853", hair: "#8d8790", tx: { b: { stache: "full", stacheS: 1.15, turban: { k: "loose", col: "#b23a2a", tail: true } } } } as TOutfit, skin: SK[2], seed: 4, w: 1.06,
  top: { k: "coat", col: "#33456b", sleeve: 1, hem: 0.17, collar: "#2a3a5a", buttons: "#e3b55a", belt: "#4a2d1c", buckle: "#d9a94a", pockets: true }, low: { k: "trouser", col: "#3a3f4e" }, feet: { k: "boot", col: "#33221a" },
};
/** the telegram boy, ten years old: cream kurta, shorts, barefoot, a satchel strap */
export const BOY: Wear = {
  head: { jacket: "#efe2c4", pants: "#6b4a34", boots: "#3a2a24", skin: SK[1], build: "kid", hair: "#251a22", hat: "hair" } as TOutfit, skin: SK[1], seed: 7, headK: 1.06, w: 0.98,
  top: { k: "kurta", col: "#efdfba", sleeve: 0.45, hem: 0.2, collar: "#e2cfa2", buttons: "#8a5a34" }, low: { k: "shorts", col: "#7a5238" }, feet: { k: "bare", col: "#7a5238" }, over: [{ k: "strap", col: "#8a4f2c" }],
};
export const CAST = { SIGNALMAN, BOY };
/** a crumpled telegram form: held by a hand, drawn with the figure */
export const telegram = (side: 0 | 1, open = 1) => ({ side, draw: (g: CanvasRenderingContext2D, x: number, y: number, ang: number, S: number) => {
  const w = 0.21 * S, h = 0.15 * S * open; g.save(); g.translate(x, y); g.rotate(ang * 0.35 - 0.12); g.translate(-w * 0.5, -h * 0.9); const p = [[0, 0.04], [0.5, 0], [1, 0.05], [0.985, 0.55], [1.01, 1], [0.48, 0.96], [0, 1.02], [0.02, 0.5]] as [number, number][]; g.beginPath(); p.forEach((q, i) => (i ? g.lineTo(q[0] * w, q[1] * h) : g.moveTo(q[0] * w, q[1] * h))); g.closePath(); g.lineWidth = 0.017 * S; g.lineJoin = "round"; g.strokeStyle = "#241726"; g.stroke(); g.fillStyle = "#e9cf95"; g.fill(); g.strokeStyle = "#8a6a4a"; g.lineWidth = 0.004 * S; for (let i = 0; i < 4; i++) { g.beginPath(); g.moveTo(w * 0.1, h * (0.24 + i * 0.18)); g.lineTo(w * (i === 3 ? 0.5 : 0.9), h * (0.23 + i * 0.18)); g.stroke(); } g.restore(); } });
