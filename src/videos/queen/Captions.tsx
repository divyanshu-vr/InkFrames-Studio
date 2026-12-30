// Word-by-word captions (the user's choice for this channel; the reference style): white heavy sans, thin black
// outline, lower-middle of the frame, hard swaps on each word, short fast words grouped 2-3 at a time. The TEXT is the
// canonical script (script.ts: "1330", "Majesty", hyphens), the TIMES are the voice's (words.json aligned by
// timing.ts); a chunk shows from its first word's onset (2 f early, like every reaction) to the next chunk.
import React, { useEffect, useState } from "react";
import { AbsoluteFill, continueRender, delayRender, staticFile, useCurrentFrame, useVideoConfig } from "remotion";
import { WORDS, FPS } from "./timing";
import { COUGH_T } from "./shots";

type Chunk = { text: string; a: number; b: number };
const clean = (w: string) => w.replace(/[.,!?;:"]+/g, "");
/** group a word into the running chunk when the chunk is still short in time and text (a lone 1-2 letter word may
 *  take a longer partner: "A twenty-rupee", else it would flash for 2 frames) */
export const CHUNKS: Chunk[] = (() => {
  const out: { words: string[]; s: number; e: number; end: boolean }[] = [];
  for (const w of WORDS) {
    const cur = out[out.length - 1], txt = clean(w.w);
    const head = cur ? cur.words.join(" ") : "";
    // "Wait, what?" (16) is ONE chunk from "Wait" until "Indian" ("what?" alone flashed 5 f)
    const joinable = cur && head === "Wait" && txt === "what" || cur && !cur.end && cur.words.length < 3 && w.s - cur.s < 0.32 && (head + " " + txt).length <= (head.length <= 2 ? 16 : 13);
    if (joinable) { cur.words.push(txt); cur.e = w.e; cur.end = /[.,!?]$/.test(w.w); }
    else out.push({ words: [txt], s: w.s, e: w.e, end: /[.,!?]$/.test(w.w) });
  }
  // the cough (line 14, between "and" and "Sita.") is a sound, not a word: the caption is OFF through it
  const c0 = Math.round(COUGH_T.start * FPS), c1 = Math.ceil(COUGH_T.end * FPS);
  return out.map((c, i) => {
    const a0 = Math.max(0, Math.round(c.s * FPS) - 2), a = a0 >= c0 && a0 < c1 ? c1 : a0;
    const b = i + 1 < out.length ? Math.round(out[i + 1].s * FPS) - 2 : Math.round(c.e * FPS) + 12;
    return { text: c.words.join(" "), a, b: a < c0 && b > c0 ? c0 : b };
  });
})();

let fontReady: Promise<void> | null = null;
const loadCaptionFont = () => {
  if (!fontReady) {
    const ff = new FontFace("QueenCaption", `url(${staticFile("queen/fonts/Poppins-ExtraBold.ttf")}) format("truetype")`, { weight: "800" });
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
        position: "absolute", top: `${70.5}%`, transform: "translateY(-50%)", width: "86%", textAlign: "center",
        fontFamily: "QueenCaption, 'Arial Black', sans-serif", fontWeight: 800, fontSize: size, lineHeight: 1.05,
        color: "#ffffff", WebkitTextStroke: `${7 * k}px #0b0a0c`, paintOrder: "stroke fill", letterSpacing: `${-0.5 * k}px`,
        textShadow: `0 ${4 * k}px ${10 * k}px rgba(0,0,0,0.25)`,
      }}>{c.text}</div>
    </AbsoluteFill>
  );
};
