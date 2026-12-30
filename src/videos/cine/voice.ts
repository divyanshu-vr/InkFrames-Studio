// THE VOICE drives the mouth, the captions and the timing. words.json ([{ w, s, e }] in seconds, spelled the way the caption
// must read) and visemes.json (scripts/voice_visemes.py voice.wav words.json out.json) are made from the locked
// voice-over; both are empty while a film has no narration.
import WORDS_JSON from "./words.json";
import VIS_JSON from "./visemes.json";
import type { Viseme } from "./toonbase";

export type Word = { w: string; s: number; e: number };
export type Chunk = { text: string; a: number; b: number };
export const WORDS = WORDS_JSON as Word[], FPS = 30;
const VIS = VIS_JSON as Record<"open" | "round" | "wide" | "fv" | "mbp", number[]>, plain = (w: string) => w.replace(/[.,!?;:"]+/g, "");
/** the frame a word starts. Hang cuts, looks and gestures on words, never on bare numbers: a new voice then re-times the film */
export const at = (word: string, nth = 0): number => { const q = WORDS.filter((x) => plain(x.w).toLowerCase() === word.toLowerCase())[nth]; if (!q) throw new Error(`voice.ts: word "${word}" number ${nth} is not in words.json`); return Math.round(q.s * FPS); };
/** Score.vis of a character who speaks the narration */
export const says = (f: number): Viseme | undefined => { const i = Math.round(f), v = (k: keyof typeof VIS) => VIS[k][i] ?? 0; return i >= 0 && i < VIS.open.length ? { open: v("open"), round: v("round"), wide: v("wide"), fv: v("fv"), mbp: v("mbp"), k: 1 } : undefined; };
/** captions of 1-3 words, each up 2 frames before it is heard, until the next one (at most 12 frames after the last word) */
export const chunks = (l: Word[]): Chunk[] => {
  const o: { t: string[]; s: number; e: number; end: boolean }[] = [];
  for (const w of l) { const c = o[o.length - 1], t = plain(w.w), head = c?.t.join(" ") ?? "", end = /[.,!?]$/.test(w.w); if (c && !c.end && c.t.length < 3 && w.s - c.s < 0.32 && (head + " " + t).length <= (head.length <= 2 ? 16 : 13)) { c.t.push(t); c.e = w.e; c.end = end; } else o.push({ t: [t], s: w.s, e: w.e, end }); }
  return o.map((c, i) => { const stop = Math.round(c.e * FPS) + 12; return { text: c.t.join(" "), a: Math.max(0, Math.round(c.s * FPS) - 2), b: i + 1 < o.length ? Math.min(stop, Math.round(o[i + 1].s * FPS) - 2) : stop }; });
};
