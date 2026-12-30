// Review pictures. CineSheet draws MANY frames or cameras in one browser page (one shader compile, a few seconds in all):
// use it for everything before the final render. Cells: { frame } = a moment of the film; { view | cam, light, z } = the
// bare set from any camera.
import React, { useEffect, useRef, useState } from "react";
import { AbsoluteFill, cancelRender, continueRender, delayRender, useVideoConfig } from "remotion";
import { Film, type Cam, type Lamp, type Shot } from "./film";
import { loadTextures } from "./mat";
import { LIGHTS, type LightName } from "./lights";
import { station, LAMPS, HALOS, RAIL_Y, TRACK_X } from "./sets/station";
import { train } from "./loco";
import { Drops, Puffs, plume, RAIN, splashes } from "./fx";
import { Actor } from "./card";
import { CAST, telegram } from "./cast";
import { shot } from "./camera";
import { lantern } from "./kit";
import { film as stage } from "./stage";

export type Cell = { frame?: number; view?: string; cam?: Cam; light?: LightName; z?: number; t?: number; rain?: boolean; /** lamps switched off, by number: finds out which light does what */ mute?: number[] };
const VIEWS: Record<string, Cam> = {
  wide: { pos: [0.75, 0.42, 4.6], look: [2.5, 1.45, -8], fov: 46, focus: 6, ap: 0.018 },
  rail: { pos: [-1.35, -0.52, 1.2], look: [-1.7, 0.1, -20], fov: 38, focus: 5, ap: 0.03 },
  high: { pos: [-4.8, 5.2, 9], look: [2, 0.3, -8], fov: 50, focus: 13, ap: 0.01 },
  wall: { pos: [1.2, 1.35, -1.6], look: [5.7, 1.35, -3.9], fov: 46, focus: 4.6, ap: 0.012 },
  loco: { pos: [-0.35, 0.55, 3.2], look: [-1.9, 1.35, -4], fov: 50, focus: 6.2, ap: 0.02 },
  far: { pos: [0.9, 1.1, -12], look: [1.4, 1.5, -24], fov: 46, focus: 9, ap: 0.02 },
  two: shot({ on: [1.05, 1.1, -3.1], size: "FS", az: 150, el: 4, mm: 35, at: [0, 0.2] })(0),
  face: shot({ on: [1.0, 1.32, -2.2], size: "CU", az: 200, el: 2, mm: 50 })(0),
  low: shot({ on: [1.1, 0.9, -3.4], size: 3.2, az: 20, el: -14, mm: 24, at: [0, 0.1] })(0),
  top: shot({ on: [1.05, 0.6, -3.1], size: 4.2, az: 230, el: 42, mm: 35, at: [0, 0] })(0),
  back: shot({ on: [1.0, 1.2, -2.2], size: "MS", az: 25, el: 6, mm: 50 })(0),
};
/** the bare set, from any camera */
export const setMaker = (film: Film) => {
  const S = station(), T = train(), P = new Puffs(), D = new Drops(RAIN()); film.scene.add(S.g, T.g, P.mesh, D.mesh);
  const man = new Actor(film, CAST.SIGNALMAN, { at: [1.0, -2.2], yaw: 180, seed: 4, L: [[0, [0.27, 0.98, 0.28]]], hands: [[0, "L", "hold"]], look: [[0, [0.95, 0.8, -4]]], face: [[0, "stern"]] }), kid = new Actor(film, CAST.BOY, { at: [2.6, -14], yaw: 180, k: 0.74, seed: 7, move: [{ f: 0, to: [1.1, -3.4], v: 3.2 }], R: [[118, [-0.05, 1.0, 0.44], 12]], hands: [[118, "R", "hold"]], look: [[100, [1.0, 1.3, -2.2]]], breath: [[90, 1, 20]], face: [[0, "nervous"]] }, (t) => (t > 112 ? [telegram(1)] : [])), lamp = lantern(); film.scene.add(man.group, kid.group, lamp.g);
  return (c: Cell): Shot => { const lampAt: [number, number, number] = [0, 0, 0], z = c.z ?? -400, on = z > -300; return { cam: () => c.cam ?? VIEWS[c.view ?? "wide"], light: LIGHTS[c.light ?? "fogNight"], mirror: 0, rain: c.rain ? 0.8 : 0,
    lamps: ([...LAMPS, { at: lampAt, col: "#ffa04a", I: 5, r: 0.02, shadow: true, reach: 7, fog: 1.2 }, { at: [TRACK_X, RAIL_Y + T.lampAt[1], z + T.lampAt[2]], col: "#ffe9c4", I: on ? 120 : 0, r: 0.1, shadow: true, reach: 160, cone: { to: [TRACK_X + 0.4, RAIL_Y, z + 40], ang: 34, pen: 0.7 }, fog: 1 }, ...HALOS] as Lamp[]).map((l, i) => (c.mute?.includes(i) ? { ...l, I: 0 } : l)),
    update: (q, cam) => { T.g.position.set(TRACK_X, RAIL_Y, z); const L = LIGHTS[c.light ?? "fogNight"]; man.update(q, L, LAMPS); kid.update(q, L, LAMPS); const h = man.hand(0); lamp.g.position.set(h[0], h[1], h[2]); [0, 1, 2].forEach((i) => { lampAt[i] = h[i] + (i === 1 ? lamp.at : 0); }); D.mesh.visible = !!c.rain; P.set([...(on ? plume(q, { at: () => [TRACK_X + T.chimney[0], RAIL_Y + T.chimney[1], z + T.chimney[2]], rate: 14, life: 3.4, v: [0, 3.2, -1.5], rise: 0.6, wind: [0.4, 0, -2], r0: 0.3, grow: 0.85, a: 0.75, w: 0.5 }) : []), ...(c.rain ? splashes(q, 0, 6, -8, 4, 0, 6) : [])], cam.position); } }; };
};
const filmMaker = (R: Film) => { const s = stage(R); return (c: Cell) => s(c.frame!); };
export const CineSheet: React.FC<{ cells: Cell[]; cols?: number; N?: number }> = ({ cells, cols = 4, N = 12 }) => {
  const make = cells[0].frame === undefined ? setMaker : filmMaker;
  const { width } = useVideoConfig(), ref = useRef<HTMLCanvasElement>(null), [h] = useState(() => delayRender("cine: sheet", { timeoutInMilliseconds: 600000 })), w = Math.floor(width / cols), hh = Math.round((w * 16) / 9);
  useEffect(() => { (async () => {
    await loadTextures(); const gl = document.createElement("canvas"), film = new Film(gl, w, hh), shot = make(film), g = ref.current!.getContext("2d")!, ms: number[] = [], w0 = performance.now(); await film.warm(cells[0].frame ?? cells[0].t ?? 0, shot(cells[0])); ms.push(Math.round(performance.now() - w0));
    for (const [i, c] of cells.entries()) { const t0 = performance.now(), f = c.frame ?? c.t ?? 0; film.render(f, { ...shot(c), N }); g.drawImage(gl, (i % cols) * w, Math.floor(i / cols) * hh); ms.push(Math.round(performance.now() - t0));
      g.font = `bold ${Math.round(w / 22)}px Arial`; g.fillStyle = "#ffe600"; g.strokeStyle = "#000"; g.lineWidth = 3; const s = c.frame !== undefined ? `f${c.frame}` : `${c.view ?? ""} ${c.light ?? ""}`; g.strokeText(s, (i % cols) * w + 8, Math.floor(i / cols) * hh + w / 18); g.fillText(s, (i % cols) * w + 8, Math.floor(i / cols) * hh + w / 18); }
    const gx = gl.getContext("webgl2")!, gi = gx.getExtension("WEBGL_debug_renderer_info"); console.warn(`cine ms, shaders then cells: ${ms.join(" ")} | ${gi ? gx.getParameter(gi.UNMASKED_RENDERER_WEBGL) : "?"}`); continueRender(h);
  })().catch(cancelRender); }, []);
  return <AbsoluteFill style={{ background: "#111" }}><canvas ref={ref} width={w * cols} height={hh * Math.ceil(cells.length / cols)} /></AbsoluteFill>;
};
