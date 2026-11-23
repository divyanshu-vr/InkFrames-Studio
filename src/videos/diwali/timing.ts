// Shared timing helpers with NO project imports (sets, cast and story all import this; story.ts imports the sets,
// so sets must never import story.ts at module level).
import WORDS_JSON from "./words.json";
import WORDS_V1 from "./words_v1.json";

export const FPS = 30;
export const D0 = 0; // ground height used by build.ts helpers (every set has its ground at y = 0)

export const clamp01 = (x: number) => Math.max(0, Math.min(1, x));
export const smooth = (x: number) => { const u = clamp01(x); return u * u * (3 - 2 * u); };
export const easeOut = (u: number) => 1 - (1 - clamp01(u)) ** 4;
/** reference camera ease: symmetric smootherstep */
export const glide = (u: number) => { const x = clamp01(u); return x * x * x * (x * (6 * x - 15) + 10); };
/** deterministic hash in [0, 1) */
export const hh = (i: number, s = 0) => { const v = Math.sin(i * 127.1 + s * 311.7) * 43758.5453; return v - Math.floor(v); };

// ---------------- words (voice: shorts/diwali/voice/voice.wav) ----------------
export type Word = { w: string; s: number; e: number };
export const WORDS: Word[] = WORDS_JSON as Word[];
/** frame of the onset of word i (0-based) */
export const wf = (i: number) => Math.round(WORDS[i].s * FPS);
/** first word index whose text starts with `w` at or after word index `from` */
export const wi = (w: string, from = 0) => {
  const k = w.toLowerCase().replace(/[^a-z0-9]/g, "");
  for (let i = from; i < WORDS.length; i++) if (WORDS[i].w.toLowerCase().replace(/[^a-z0-9]/g, "").startsWith(k)) return i;
  throw new Error("timing.ts: word not found: " + w);
};
/** onset (s) of the first word starting with `w` at/after word index `from` */
export const wt = (w: string, from = 0) => WORDS[wi(w, from)].s;
/** film length: 14 frames after the last word ends (2000 for the first take) */
export const TOTAL = Math.ceil(WORDS[WORDS.length - 1].e * FPS) + 14;

// ---------------- re-voice warp ----------------
// The shot list, cameras, kicks and DOF were authored in frames against the FIRST take (words_v1.json). F(frame) maps a
// first-take frame onto the current take by piecewise-linear interpolation between matching word onsets (same script,
// same 237 words), so a new voice file only needs a new words.json.
const V1: Word[] = WORDS_V1 as Word[];
const OLD = [0, ...V1.map((w) => w.s * FPS), Math.ceil(V1[V1.length - 1].e * FPS) + 14];
const NEW = [0, ...WORDS.map((w) => w.s * FPS), TOTAL];
if (V1.length !== WORDS.length) throw new Error("timing.ts: words.json must have the same words as words_v1.json");
export const F = (f: number) => {
  if (f <= 0) return f;
  let i = 1;
  while (i < OLD.length - 1 && OLD[i] < f) i++;
  const a = OLD[i - 1], b = OLD[i], k = b > a ? (f - a) / (b - a) : 0;
  return Math.round(NEW[i - 1] + (NEW[i] - NEW[i - 1]) * Math.min(1, Math.max(0, k)) + (f > b ? f - b : 0));
};
