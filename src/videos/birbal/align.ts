// Tolerant alignment of a speech-to-text transcript (words.json: [{w, s, e}]) to the canonical script (script.ts).
// Pure TypeScript with NO imports: timing.ts runs it at module load, and scripts/birbal-meta.mjs runs the very same
// code in node for the alignment report (scripts/birbal_words.py), so the report always shows what the film does.
//
// 1. Both sides become ATOMS: lower case, punctuation dropped, apostrophes removed (it's -> its), hyphens split
//    (mid-morning -> mid morning), digits spelled out (1780 -> seventeen eighty, 10 -> ten, ten-foot -> ten foot),
//    bracketed vocalisations and fillers dropped ("(chuckles)", "[sighing]", "*scoff*", "um", "hmm", "pfft").
// 2. Global alignment (Needleman-Wunsch) of canonical atoms against transcript atoms: equal +3, similar +1.5 (edit
//    ratio >= 0.7, or the same first 4 letters: Pollilur ~ Polilur, "a" ~ "one"), different -1
//    (a substitution: still a positional match), skipping a canonical atom -1.2, skipping a transcript atom -0.6
//    (extra words are cheap; transcript words before the first / after the last canonical word are free).
// 3. A canonical word takes its time span from the transcript words its atoms were paired with. Canonical words that
//    share one transcript word ("a hundred" <- "100") split its span by length. Canonical words paired with nothing
//    are interpolated between their timed neighbours (by length). Onsets are made monotonic. Nothing ever throws.

export type Word = { w: string; s: number; e: number; p?: number };
export type CanonWord = { line: number; i: number; n: number; text: string };
/** hit = matched (equal / similar), subst = paired with a different word (timing still taken from it), miss = no
 *  transcript word (timing interpolated) */
export type How = "hit" | "subst" | "miss";
export type Aligned = CanonWord & { s: number; e: number; how: How; heard: string };
export type Alignment = {
  words: Aligned[];
  /** transcript words no canonical word uses (vocalisations, ad-libs, repeated takes) */
  extra: { j: number; w: string; s: number; e: number }[];
  stats: { hit: number; subst: number; miss: number; extra: number; canon: number; transcript: number };
};

// ---------------- numbers ----------------
const ONES = ["zero", "one", "two", "three", "four", "five", "six", "seven", "eight", "nine", "ten", "eleven", "twelve", "thirteen",
  "fourteen", "fifteen", "sixteen", "seventeen", "eighteen", "nineteen"];
const TENS = ["", "", "twenty", "thirty", "forty", "fifty", "sixty", "seventy", "eighty", "ninety"];
const below100 = (n: number): string[] => (n < 20 ? [ONES[n]] : n % 10 ? [TENS[Math.floor(n / 10)], ONES[n % 10]] : [TENS[Math.floor(n / 10)]]);
const below1000 = (n: number): string[] => (n >= 100 ? [ONES[Math.floor(n / 100)], "hundred", ...(n % 100 ? below100(n % 100) : [])] : below100(n));
/** a whole number as spoken words; 1100-1999 (not whole hundreds) are read as years: 1330 -> thirteen thirty */
export const numWords = (x: number): string[] => {
  if (!Number.isFinite(x) || x < 0) return [];
  const n = Math.floor(x);
  if (n >= 1100 && n <= 1999 && n % 100 !== 0) return [...below100(Math.floor(n / 100)), ...(n % 100 < 10 ? ["oh", ONES[n % 100]] : below100(n % 100))];
  if (n < 1000) return below1000(n);
  if (n < 1000000) return [...below1000(Math.floor(n / 1000)), "thousand", ...(n % 1000 ? below1000(n % 1000) : [])];
  return String(n).split("").map((d) => ONES[Number(d)]);
};

// ---------------- atoms ----------------
const FILLERS = new Set(["um", "umm", "uh", "uhh", "erm", "er", "hmm", "hm", "mm", "mhm", "hmph", "pfft", "pff", "psh", "psst", "tsk", "tch",
  "heh", "hah", "ha", "haha", "ahem", "ugh"]);
/** the spoken atoms of one token (display word or transcript word). `say` maps a bare lower-case display word to its
 *  spoken form (script.ts SAY). Bracketed vocalisations and fillers give no atoms. */
export const atomsOf = (raw: string, say: Readonly<Record<string, string>> = {}): string[] => {
  const t = String(raw ?? "").trim();
  if (!t || /^[[(*{<].*[\])*}>]$/.test(t)) return [];
  const low = t.toLowerCase().replace(/[‘’ʼ`´]/g, "'");
  const bare = low.replace(/[^a-z0-9'₹$-]/g, "").replace(/'/g, "");
  if (say[bare]) return atomsOf(say[bare]);
  const out: string[] = [];
  // numbers keep their digits together across "," and ":" ("1,330", "13:30"); currency signs go
  const parts = low.replace(/(\d)[,:](?=\d)/g, "$1").replace(/[₹$]/g, " ").split(/[\s\-‐-―/]+/);
  for (const p0 of parts) {
    const p = p0.replace(/'/g, "").replace(/[^a-z0-9]/g, "");
    if (!p) continue;
    if (/^\d+$/.test(p)) { out.push(...numWords(Number(p))); continue; }
    const m = /^(\d+)(st|nd|rd|th|s)$/.exec(p);
    if (m) { out.push(...numWords(Number(m[1]))); continue; }
    if (FILLERS.has(p)) continue;
    out.push(p);
  }
  return out;
};

// ---------------- similarity ----------------
const lev = (a: string, b: string) => {
  const n = a.length, m = b.length;
  if (!n) return m;
  if (!m) return n;
  let prev = new Array(m + 1).fill(0).map((_, j) => j), cur = new Array(m + 1).fill(0);
  for (let i = 1; i <= n; i++) {
    cur[0] = i;
    for (let j = 1; j <= m; j++) cur[j] = Math.min(prev[j] + 1, cur[j - 1] + 1, prev[j - 1] + (a[i - 1] === b[j - 1] ? 0 : 1));
    [prev, cur] = [cur, prev];
  }
  return prev[m];
};
const EQUAL = 3, SIMILAR = 1.5, DIFFERENT = -1, SKIP_CANON = -1.2, SKIP_HEARD = -0.6;
export const atomScore = (a: string, b: string) => {
  if (a === b) return EQUAL;
  if ((a === "a" && b === "one") || (a === "one" && b === "a")) return SIMILAR;
  const L = Math.max(a.length, b.length);
  if (L >= 4 && 1 - lev(a, b) / L >= 0.7) return SIMILAR;
  if (a.length >= 4 && b.length >= 4 && a.slice(0, 4) === b.slice(0, 4)) return SIMILAR;
  return DIFFERENT;
};

// ---------------- canonical words ----------------
export const canonWords = (lines: readonly string[]): CanonWord[] => {
  const out: CanonWord[] = [];
  lines.forEach((l, k) => l.split(/\s+/).filter(Boolean).forEach((text, i) => out.push({ line: k + 1, i, n: out.length, text })));
  return out;
};

// ---------------- transcript repair ----------------
/** The transcript as the aligner uses it: bad rows dropped, and ZERO-LENGTH tokens repaired. The speech-to-text now and
 *  then gives a word no length and parks it at the end of its real span ("Majesty?" 50.33-50.33 in this voice, while
 *  the audio speaks it from 49.97 to 50.45). Such a token (shorter than 20 ms) inside a gap of at least 0.15 s takes
 *  the gap: from the previous token's end to 80 ms before the next token. `fixed` marks the repaired tokens (the report
 *  lists them). words.json itself is never edited (it is the locked transcript). */
export const repairTranscript = (transcript: readonly Word[]): (Word & { fixed?: boolean })[] => {
  const T: (Word & { fixed?: boolean })[] = (Array.isArray(transcript) ? transcript : []).filter((w) => w && Number.isFinite(w.s) && Number.isFinite(w.e))
    .map((w) => ({ w: String(w.w ?? ""), s: Number(w.s), e: Math.max(Number(w.s), Number(w.e)), ...(w.p !== undefined ? { p: w.p } : {}) }));
  for (let k = 0; k < T.length; k++) {
    if (T[k].e - T[k].s >= 0.02) continue;
    const prevE = k > 0 ? T[k - 1].e : T[k].s, nextS = k + 1 < T.length ? T[k + 1].s : T[k].e;
    if (nextS - prevE < 0.15) continue;
    T[k] = { ...T[k], s: Math.min(prevE, T[k].s), e: Math.max(T[k].e, nextS - 0.08), fixed: true };
  }
  return T;
};

// ---------------- alignment ----------------
const len = (s: string) => Math.max(1, s.replace(/[^a-z0-9]/gi, "").length);
export const alignScript = (lines: readonly string[], transcript: readonly Word[], say: Readonly<Record<string, string>> = {}, heard: Readonly<Record<string, string>> = {}): Alignment => {
  const C = canonWords(lines);
  const T = repairTranscript(transcript);
  // atoms with their owners
  const A: { a: string; c: number }[] = [], B: { a: string; t: number }[] = [];
  C.forEach((c, k) => { for (const a of atomsOf(c.text, say)) A.push({ a, c: k }); });
  // known mishearings (script.ts HEARD: "hide" -> "light") are read as the canonical word they stand for
  // An alias keyed "<token>#<n>" applies only to the n-th occurrence (1-based) of that transcript token ("birbal#4":
  // the last "Birbal" also carries the swallowed "ki").
  const seen: Record<string, number> = {};
  T.forEach((w, k) => {
    const bare = w.w.trim().toLowerCase().replace(/[‘’ʼ`´]/g, "'").replace(/[^a-z0-9'₹$-]/g, "").replace(/'/g, "");
    seen[bare] = (seen[bare] ?? 0) + 1;
    const nth = heard[`${bare}#${seen[bare]}`];
    for (const a of (nth ? atomsOf(nth) : atomsOf(w.w, heard))) B.push({ a, t: k });
  });
  const n = A.length, m = B.length, W = m + 1;
  // DP (Needleman-Wunsch, free transcript skips at both ends)
  const D = new Float64Array((n + 1) * W), P = new Uint8Array((n + 1) * W); // P: 1 diag, 2 up (skip canon), 3 left (skip heard)
  for (let j = 1; j <= m; j++) { D[j] = 0; P[j] = 3; }
  for (let i = 1; i <= n; i++) { D[i * W] = D[(i - 1) * W] + SKIP_CANON; P[i * W] = 2; }
  for (let i = 1; i <= n; i++) for (let j = 1; j <= m; j++) {
    const d = D[(i - 1) * W + j - 1] + atomScore(A[i - 1].a, B[j - 1].a), u = D[(i - 1) * W + j] + SKIP_CANON, l = D[i * W + j - 1] + SKIP_HEARD;
    if (d >= u && d >= l) { D[i * W + j] = d; P[i * W + j] = 1; } else if (u >= l) { D[i * W + j] = u; P[i * W + j] = 2; } else { D[i * W + j] = l; P[i * W + j] = 3; }
  }
  let jEnd = m;
  for (let j = 0; j <= m; j++) if (D[n * W + j] > D[n * W + jEnd]) jEnd = j;
  // traceback: atom pairs
  const pairs: { c: number; t: number; good: boolean }[] = [];
  for (let i = n, j = jEnd; i > 0 || j > 0;) {
    const p = i > 0 && j > 0 ? P[i * W + j] : i > 0 ? 2 : 3;
    if (p === 1) { pairs.push({ c: A[i - 1].c, t: B[j - 1].t, good: atomScore(A[i - 1].a, B[j - 1].a) > 0 }); i--; j--; }
    else if (p === 2) i--;
    else j--;
  }
  pairs.reverse();
  // canonical word -> transcript words; transcript word -> canonical words (in order)
  const byC = C.map(() => ({ ts: [] as number[], good: false }));
  const byT = T.map(() => [] as number[]);
  for (const q of pairs) {
    const bc = byC[q.c];
    if (!bc.ts.includes(q.t)) bc.ts.push(q.t);
    bc.good = bc.good || q.good;
    if (!byT[q.t].includes(q.c)) byT[q.t].push(q.c);
  }
  // spans (a transcript word shared by several canonical words is split by their lengths)
  const span = (t: number, c: number) => {
    const cs = byT[t], w = T[t];
    if (cs.length <= 1) return [w.s, w.e];
    const tot = cs.reduce((x, k) => x + len(C[k].text), 0);
    let acc = 0;
    for (const k of cs) {
      const a = w.s + ((w.e - w.s) * acc) / tot;
      acc += len(C[k].text);
      if (k === c) return [a, w.s + ((w.e - w.s) * acc) / tot];
    }
    return [w.s, w.e];
  };
  const out: Aligned[] = C.map((c, k) => {
    const b = byC[k];
    if (!b.ts.length) return { ...c, s: NaN, e: NaN, how: "miss" as How, heard: "" };
    let s = Infinity, e = -Infinity;
    for (const t of b.ts) { const [a, z] = span(t, k); s = Math.min(s, a); e = Math.max(e, z); }
    return { ...c, s, e, how: (b.good ? "hit" : "subst") as How, heard: b.ts.map((t) => T[t].w).join(" ") };
  });
  // interpolate the misses between timed neighbours (by length); ends extrapolate at ~0.3 s per word
  for (let k = 0; k < out.length;) {
    if (out[k].how !== "miss") { k++; continue; }
    let z = k; while (z < out.length && out[z].how === "miss") z++;
    const prev = k > 0 ? out[k - 1].e : NaN, next = z < out.length ? out[z].s : NaN, cnt = z - k;
    const a = Number.isFinite(prev) ? prev : Number.isFinite(next) ? Math.max(0, next - 0.3 * cnt) : 0;
    const b = Number.isFinite(next) ? Math.max(a, next) : a + 0.3 * cnt;
    const tot = out.slice(k, z).reduce((x, w) => x + len(w.text), 0);
    let acc = 0;
    for (let q = k; q < z; q++) {
      const s = a + ((b - a) * acc) / tot; acc += len(out[q].text);
      out[q].s = s; out[q].e = a + ((b - a) * acc) / tot;
    }
    k = z;
  }
  // monotonic onsets, minimum length
  for (let k = 0; k < out.length; k++) {
    if (k > 0 && out[k].s < out[k - 1].s) out[k].s = out[k - 1].s;
    if (out[k].e < out[k].s + 0.03) out[k].e = out[k].s + 0.03;
  }
  const used = new Set(pairs.map((q) => q.t));
  const extra = T.map((w, j) => ({ j, ...w })).filter((w) => !used.has(w.j));
  const cnt = (h: How) => out.filter((w) => w.how === h).length;
  return { words: out, extra, stats: { hit: cnt("hit"), subst: cnt("subst"), miss: cnt("miss"), extra: extra.length, canon: C.length, transcript: T.length } };
};
