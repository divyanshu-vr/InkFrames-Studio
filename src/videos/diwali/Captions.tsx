// Word-by-word captions (the user's choice for this channel; the reference style): white heavy sans, thin black
// outline, lower-middle of the frame, hard swaps on each word, short fast words grouped 2-3 at a time. Timed to the
// voice (words.json); a chunk shows from its first word's onset (2 f early, like every reaction) to the next chunk.
import React, { useEffect, useState } from "react";
import { AbsoluteFill, continueRender, delayRender, staticFile, useCurrentFrame, useVideoConfig } from "remotion";
import { WORDS, FPS } from "./timing";

type Chunk = { text: string; a: number; b: number };
const clean = (w: string) => w.replace(/[.,!?;:"]+/g, "");
/** group a word into the running chunk when the chunk is still short in time and text */
export const CHUNKS: Chunk[] = (() => {
  const out: { words: string[]; s: number; e: number; end: boolean }[] = [];
  for (const w of WORDS) {
    const cur = out[out.length - 1], txt = clean(w.w);
    const joinable = cur && !cur.end && cur.words.length < 3 && w.s - cur.s < 0.32 && (cur.words.join(" ") + " " + txt).length <= 13;
    if (joinable) { cur.words.push(txt); cur.e = w.e; cur.end = /[.,!?]$/.test(w.w); }
    else out.push({ words: [txt], s: w.s, e: w.e, end: /[.,!?]$/.test(w.w) });
  }
  return out.map((c, i) => ({
    text: c.words.join(" "),
    a: Math.max(0, Math.round(c.s * FPS) - 2),
    b: i + 1 < out.length ? Math.round(out[i + 1].s * FPS) - 2 : Math.round(c.e * FPS) + 12,
  }));
})();

let fontReady: Promise<void> | null = null;
const loadCaptionFont = () => {
  if (!fontReady) {
    const ff = new FontFace("DiwaliCaption", `url(${staticFile("diwali/fonts/Poppins-ExtraBold.ttf")}) format("truetype")`, { weight: "800" });
    fontReady = ff.load().then((f) => { document.fonts.add(f); });
  }
  return fontReady;
};

export const Captions: React.FC = () => {
  const f = useCurrentFrame();
  const { width } = useVideoConfig();
  const [handle] = useState(() => delayRender("caption font"));
  useEffect(() => { loadCaptionFont().then(() => continueRender(handle)).catch(() => continueRender(handle)); }, [handle]);
  const c = CHUNKS.find((k) => f >= k.a && f < k.b);
  if (!c) return null;
  const k = width / 1080; // sizes are specified at 1080 wide
  const len = c.text.length, size = (len > 11 ? 84 : 96) * k;
  return (
    <AbsoluteFill style={{ justifyContent: "flex-start", alignItems: "center", pointerEvents: "none" }}>
      <div style={{
        position: "absolute", top: `${66}%`, transform: "translateY(-50%)", width: "86%", textAlign: "center",
        fontFamily: "DiwaliCaption, 'Arial Black', sans-serif", fontWeight: 800, fontSize: size, lineHeight: 1.05,
        color: "#ffffff", WebkitTextStroke: `${7 * k}px #0b0a0c`, paintOrder: "stroke fill", letterSpacing: `${-0.5 * k}px`,
        textShadow: `0 ${4 * k}px ${10 * k}px rgba(0,0,0,0.25)`,
      }}>{c.text}</div>
    </AbsoluteFill>
  );
};
