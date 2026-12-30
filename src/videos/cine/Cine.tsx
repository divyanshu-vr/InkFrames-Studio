// The film as a Remotion component: one canvas, one Film, a Shot for every frame.
import React, { useEffect, useLayoutEffect, useRef, useState } from "react";
import { AbsoluteFill, cancelRender, continueRender, delayRender, staticFile, useCurrentFrame, useVideoConfig } from "remotion";
import { Film, type Shot } from "./film";
import { loadTextures } from "./mat";
import { film as stage } from "./stage";
import { chunks, WORDS } from "./voice";

export type Maker = (film: Film) => (frame: number) => Shot;
export const FilmCanvas: React.FC<{ make: Maker; frame?: number; N?: number; res?: number }> = ({ make, frame, N, res = 1 }) => {
  const f0 = useCurrentFrame(), f = frame ?? f0, { width, height } = useVideoConfig(), ref = useRef<HTMLCanvasElement>(null);
  const [handle] = useState(() => delayRender("cine: textures", { timeoutInMilliseconds: 240000 })), [film, setFilm] = useState<{ r: Film; shot: (f: number) => Shot } | null>(null);
  useEffect(() => { (async () => { await loadTextures(); const r = new Film(ref.current!, Math.round(width * res), Math.round(height * res)), shot = make(r); await r.warm(f, shot(f)); setFilm({ r, shot }); })().catch(cancelRender); }, []);
  useLayoutEffect(() => {
    if (!film) return; const h = delayRender("cine: frame", { timeoutInMilliseconds: 240000 });
    try { const s = film.shot(f), t0 = performance.now(); film.r.render(f, { ...s, N: N ?? s.N }); if (N && N < 0) console.warn(performance.now() - t0); (window as unknown as { cineMs: number }).cineMs = performance.now() - t0; } catch (e) { cancelRender(e as Error); }
    continueRender(h); continueRender(handle);
  }, [film, f, N]);
  return <AbsoluteFill style={{ background: "#000" }}><canvas ref={ref} style={{ width: "100%", height: "100%" }} /></AbsoluteFill>;
};
const CAPTIONS = chunks(WORDS);
/** white, heavy, dark outline, at 70 % of the height; hard swaps, no animation: the picture moves, the words stand */
export const Captions: React.FC = () => {
  const f = useCurrentFrame(), k = useVideoConfig().width / 1080, [h] = useState(() => delayRender("cine: caption font")), c = CAPTIONS.find((q) => f >= q.a && f < q.b);
  useEffect(() => { new FontFace("CineCaption", `url(${staticFile("cine/fonts/Poppins-ExtraBold.ttf")})`, { weight: "800" }).load().then((x) => { document.fonts.add(x); continueRender(h); }).catch(cancelRender); }, [h]);
  return c ? <AbsoluteFill><div style={{ position: "absolute", top: "70%", left: "7%", width: "86%", transform: "translateY(-50%)", textAlign: "center", fontFamily: "CineCaption", fontWeight: 800, fontSize: (c.text.length > 11 ? 84 : 96) * k, lineHeight: 1.05, color: "#fff", WebkitTextStroke: `${9 * k}px #14101c`, paintOrder: "stroke fill" }}>{c.text}</div></AbsoluteFill> : null;
};
export const CineShort: React.FC<{ N?: number; res?: number }> = (p) => <><FilmCanvas make={stage} {...p} />{CAPTIONS.length > 0 && <Captions />}</>;
