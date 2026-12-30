// The cast sheet: every way a figure is seen and moves, as flat drawings. Look at it before a character enters a scene.
import React, { useEffect, useRef, useState } from "react";
import { cancelRender, continueRender, delayRender } from "remotion";
import { CAST, telegram } from "./cast";
import { drawFigure, type HeldDraw, type View, type Wear } from "./figure";
import { Human, type Score } from "./human";

export const viewFrom = (az: number, pitch = 0): View => { const a = (az * Math.PI) / 180, p = (pitch * Math.PI) / 180, to: [number, number, number] = [Math.sin(a) * Math.cos(p), Math.sin(p), Math.cos(a) * Math.cos(p)]; return { toward: to, right: [Math.cos(a), 0, -Math.sin(a)], up: [-Math.sin(a) * Math.sin(p), Math.cos(p), -Math.cos(a) * Math.sin(p)], az, pitch }; };
type Cell = { w: Wear; s: Score; t: number; az: number; pitch?: number; held?: HeldDraw[]; tag: string };
const cells = (): Cell[] => {
  const o: Cell[] = [], M = CAST.SIGNALMAN, B = CAST.BOY, stand: Score = { at: [0, 0], yaw: 0 }, kid = { ...stand, k: 0.74, seed: 3 };
  for (const a of [0, 35, 65, 90, 135, 180, 235, 300]) o.push({ w: M, s: stand, t: 20, az: a, tag: `turn ${a}` });
  const walk: Score = { at: [0, 0], yaw: 90, move: [{ f: 0, to: [6, 0], v: 1.25 }] }, run: Score = { at: [0, 0], yaw: 90, k: 0.74, move: [{ f: 0, to: [9, 0], v: 3.1 }], seed: 3 };
  for (let i = 0; i < 8; i++) o.push({ w: M, s: walk, t: 30 + i * 4, az: 0, tag: `walk ${i}` });
  for (let i = 0; i < 8; i++) o.push({ w: B, s: run, t: 30 + i * 2.6, az: 0, tag: `run ${i}` });
  for (let i = 0; i < 4; i++) o.push({ w: B, s: run, t: 30 + i * 5, az: 62, tag: `run 3/4 ${i}` }); for (let i = 0; i < 4; i++) o.push({ w: M, s: walk, t: 30 + i * 8, az: 60, tag: `walk 3/4 ${i}` });
  const lamp: Score = { ...stand, L: [[0, [0.3, 1.0, 0.3]]], hands: [[0, "L", "hold"]], look: [[0, [18, 6]]], face: [[0, "stern"]] }, read: Score = { ...stand, R: [[0, [-0.07, 0.86, 0.3]]], L: [[0, [0.12, 0.85, 0.3]]], hands: [[0, "R", "hold"], [0, "L", "hold"]], look: [[0, [-4, -30]]], face: [[0, "sad"]], pose: [[0, { slump: 0.35 }]] };
  const pant: Score = { ...kid, pose: [[0, { lean: 40, crouch: 0.07 }]], L: [[0, "knee"]], R: [[0, "knee"]], breath: [[0, 1]], face: [[0, "pained"]], look: [[0, [0, 25]]] }, give: Score = { ...kid, R: [[0, [-0.06, 0.98, 0.44]]], hands: [[0, "R", "hold"]], look: [[0, [0, 20]]], face: [[0, "nervous"]] };
  o.push({ w: M, s: lamp, t: 10, az: 0, tag: "lantern" }, { w: M, s: read, t: 10, az: 28, held: [telegram(1)], tag: "reads" }, { w: B, s: pant, t: 10, az: 25, tag: "out of breath" }, { w: B, s: pant, t: 10, az: 80, tag: "side" }, { w: B, s: give, t: 10, az: 70, held: [telegram(1)], tag: "gives" }, { w: M, s: { ...stand, R: [[0, [-0.32, 1.02, 0.4]]], hands: [[0, "R", "point"]], look: [[0, [-20, 0]]], face: [[0, "angry"]], pose: [[0, { lean: 8, twist: -10 }]] }, t: 10, az: -40, tag: "points" }, { w: M, s: { ...stand, pose: [[0, { sit: 1 }]], L: [[0, "knee"]], R: [[0, "knee"]], face: [[0, "sad"]] }, t: 10, az: 55, tag: "sits" }, { w: M, s: { ...stand, R: [[0, [-0.26, 1.72, 0.12]]], hands: [[0, "R", "hold"]], look: [[0, [10, 10]]], face: [[0, "shock"]], pose: [[0, { weight: -1, side: -3 }]] }, t: 10, az: 20, tag: "raises" });
  return o;
};
export const CineCast: React.FC = () => {
  const ref = useRef<HTMLCanvasElement>(null), [h] = useState(() => delayRender("cine: cast"));
  useEffect(() => { try { const g = ref.current!.getContext("2d")!, C = 8, w = 300, hh = 430, S = 215; g.fillStyle = "#8f93a3"; g.fillRect(0, 0, w * C, hh * 6); cells().forEach((c, i) => { const x = (i % C) * w, y = Math.floor(i / C) * hh, b = new Human(c.s).at(c.t); g.save(); g.beginPath(); g.rect(x, y, w, hh); g.clip(); g.fillStyle = "#7c8092"; g.fillRect(x, y + hh - 34, w, 34); g.save(); drawFigure(g, S, x + w / 2, y + hh - 34, c.w, b, viewFrom(c.az, c.pitch), (-120 * Math.PI) / 180, c.held); g.restore(); g.fillStyle = "#fff"; g.font = "bold 18px Arial"; g.fillText(c.tag, x + 8, y + 22); g.restore(); }); continueRender(h); } catch (e) { cancelRender(e as Error); } }, []);
  return <canvas ref={ref} width={2400} height={2580} />;
};
