// Shared timing with NO project imports except the script and the aligner (sets, cast, shots and story all import
// this; story.ts imports the sets, so sets must never import story.ts at module level).
//
// EVERYTHING in the film is anchored to WORDS OF THE CANONICAL SCRIPT (script.ts), never to raw frames:
//   at(line, i)       onset (s) of word i (0-based; negative counts from the end) of script line `line` (1-based)
//   atE(line, i)      end (s) of that word
//   atw("blacksmith") onset of the first canonical word matching "blacksmith"; atw("copper", 3) = its 3rd occurrence
//   lineStart(n) / lineEnd(n), fr(s) = frame, TOTAL = frames (last word end + TAIL)
// words.json is whatever the speech-to-text gave for the current voice (provisional until the real voice lands);
// align.ts maps it onto the canonical words, so swapping in a new words.json re-times the whole film (shots, cameras,
// acting keys, captions, the composition length) with no other edit. Nothing here ever throws on a missing word: a
// lookup that fails logs one warning and returns a fallback. Check a new transcript with
//   ./.venv/Scripts/python.exe scripts/tughlaq_words.py src/videos/tughlaq/words.json
import RAW_JSON from "./words.json";
import { LINES, SAY } from "./script";
import { alignScript, atomsOf, Word, Aligned } from "./align";
export type { Word, Aligned };

export const FPS = 30;
export const D0 = 0; // ground height used by build.ts helpers (every set has its ground at y = 0)
/** seconds of picture after the end of the last word */
export const TAIL = 0.6;

export const clamp01 = (x: number) => Math.max(0, Math.min(1, x));
export const smooth = (x: number) => { const u = clamp01(x); return u * u * (3 - 2 * u); };
export const easeOut = (u: number) => 1 - (1 - clamp01(u)) ** 4;
/** reference camera ease: symmetric smootherstep */
export const glide = (u: number) => { const x = clamp01(u); return x * x * x * (x * (6 * x - 15) + 10); };
/** deterministic hash in [0, 1) */
export const hh = (i: number, s = 0) => { const v = Math.sin(i * 127.1 + s * 311.7) * 43758.5453; return v - Math.floor(v); };
/** story seconds -> frame (rounded) */
export const fr = (s: number) => Math.round(s * FPS);

// ---------------- the transcript, aligned to the canonical script ----------------
/** the raw transcript (words.json, [{w, s, e}] in seconds) */
export const RAW: Word[] = RAW_JSON as Word[];
export const ALIGNMENT = alignScript(LINES, RAW, SAY);
/** canonical words with aligned times: { line (1-based), i (0-based in the line), n (0-based global), text, s, e, how } */
export const CW: Aligned[] = ALIGNMENT.words;
/** the canonical display words with their aligned times (captions, wt/wi/wf). Same shape as the Diwali engine's. */
export const WORDS: Word[] = CW.map((c) => ({ w: c.text, s: c.s, e: c.e }));
export const LINE_COUNT = LINES.length;
const BYLINE: Aligned[][] = LINES.map((_, k) => CW.filter((c) => c.line === k + 1));

const warned = new Set<string>();
const warn = (msg: string) => { if (!warned.has(msg)) { warned.add(msg); console.warn("timing.ts: " + msg); } };
const key = (w: string) => atomsOf(w, SAY).join(" ");

/** the canonical word i (0-based, negative = from the end) of line `line` (1-based), clamped into range */
export const wordOf = (line: number, i = 0): Aligned => {
  const L = Math.max(1, Math.min(LINE_COUNT, Math.round(line)));
  if (L !== line) warn(`line ${line} out of range 1..${LINE_COUNT}`);
  const ws = BYLINE[L - 1];
  const k = i < 0 ? ws.length + i : i;
  if (k < 0 || k >= ws.length) warn(`line ${L} has no word ${i} (it has ${ws.length})`);
  return ws[Math.max(0, Math.min(ws.length - 1, k))];
};
/** onset (s) of word i of line `line` */
export const at = (line: number, i = 0) => wordOf(line, i).s;
/** end (s) of word i of line `line` (default: the last word) */
export const atE = (line: number, i = -1) => wordOf(line, i).e;
export const lineStart = (n: number) => at(n, 0);
export const lineEnd = (n: number) => atE(n, -1);
/** global index of the `occ`-th (1-based) canonical word matching `w` (case / punctuation / digit-insensitive; a
 *  prefix match is used only when no word matches exactly), at or after global index `from`; -1 if none */
export const findWord = (w: string, occ = 1, from = 0): number => {
  const k = key(w);
  if (!k) return -1;
  for (const exact of [true, false]) {
    let seen = 0;
    for (let n = Math.max(0, from); n < CW.length; n++) {
      const c = key(CW[n].text);
      if (exact ? c === k : c.startsWith(k)) { seen++; if (seen === occ) return n; }
    }
  }
  return -1;
};
/** onset (s) of the `occ`-th canonical word matching `w`; `fb` (default 0) and a warning when there is none */
export const atw = (w: string, occ = 1, fb = 0) => {
  const n = findWord(w, occ);
  if (n < 0) { warn(`no canonical word "${w}" (occurrence ${occ}); using ${fb} s`); return fb; }
  return CW[n].s;
};
/** end (s) of the `occ`-th canonical word matching `w` */
export const atwE = (w: string, occ = 1, fb = 0) => {
  const n = findWord(w, occ);
  if (n < 0) { warn(`no canonical word "${w}" (occurrence ${occ}); using ${fb} s`); return fb; }
  return CW[n].e;
};
/** onset (s) of the `occ`-th word matching `w` INSIDE script line `line`: atIn(10, "By") = "By lunch" */
export const atIn = (line: number, w: string, occ = 1) => {
  const ws = BYLINE[Math.max(1, Math.min(LINE_COUNT, Math.round(line))) - 1], k = key(w);
  let seen = 0;
  for (const exact of [true, false]) {
    seen = 0;
    for (const c of ws) { const ck = key(c.text); if (exact ? ck === k : ck.startsWith(k)) { seen++; if (seen === occ) return c.s; } }
  }
  warn(`line ${line} has no word "${w}" (occurrence ${occ}); using the line start`);
  return ws[0].s;
};
/** the canonical word being spoken at story time t (index into CW / WORDS), or -1 between words */
export const wordAt = (t: number) => { for (let n = 0; n < CW.length; n++) if (t >= CW[n].s && t < CW[n].e) return n; return -1; };
/** the script line being spoken (or last spoken) at story time t */
export const lineAt = (t: number) => { let L = 1; for (const c of CW) if (c.s <= t) L = c.line; return L; };

// ---------------- the Diwali helpers, on top of the canonical words ----------------
/** frame of the onset of canonical word n (global index) */
export const wf = (n: number) => Math.round(WORDS[Math.max(0, Math.min(WORDS.length - 1, n))].s * FPS);
/** first canonical word index matching `w` at or after index `from` (never throws: `from` clamped, with a warning) */
export const wi = (w: string, from = 0) => {
  const n = findWord(w, 1, from);
  if (n < 0) { warn(`word not found: "${w}" after ${from}`); return Math.max(0, Math.min(WORDS.length - 1, from)); }
  return n;
};
/** onset (s) of the first canonical word matching `w` at or after index `from` */
export const wt = (w: string, from = 0) => WORDS[wi(w, from)].s;

/** film length in frames: TAIL after the end of the last word */
export const TOTAL = Math.ceil(((WORDS.length ? WORDS[WORDS.length - 1].e : 0) + TAIL) * FPS);
