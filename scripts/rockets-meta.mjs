// Runs the Rockets engine's OWN timing code in node (esbuild bundles the pure TS modules in memory), so reports and QA
// metadata always match what the film does. No browser, no Remotion bundle; ~1 s.
//   node scripts/rockets-meta.mjs canon  [--dir src/videos/rockets]                       canonical words
//   node scripts/rockets-meta.mjs align  <transcript.json> [--dir ...]                    alignment of a transcript
//   node scripts/rockets-meta.mjs shots  [--words <transcript.json>] [--dir ...]          shots / dissolves / cuts / total
//   node scripts/rockets-meta.mjs timing [--words <transcript.json>] [--dir ...]          line starts/ends, TOTAL
// Prints JSON on stdout. --words swaps the module's words.json for another transcript (what-if checks).
import fs from "node:fs";
import path from "node:path";
import { fileURLToPath } from "node:url";
import * as esbuild from "esbuild";

const args = process.argv.slice(2);
const cmd = args[0];
const opt = (k, d) => { const i = args.indexOf(k); return i >= 0 ? args[i + 1] : d; };
const ROOT = path.resolve(path.dirname(fileURLToPath(import.meta.url)), "..");
const dir = path.resolve(ROOT, opt("--dir", "src/videos/rockets"));
const words = opt("--words", cmd === "align" ? args[1] : undefined);

const load = async (entrySource) => {
  const plugins = [];
  if (words) {
    const wpath = path.resolve(words);
    plugins.push({ name: "words", setup(b) { b.onResolve({ filter: /words\.json$/ }, () => ({ path: wpath })); } });
  }
  const r = await esbuild.build({
    stdin: { contents: entrySource, resolveDir: dir, loader: "ts", sourcefile: "meta-entry.ts" },
    bundle: true, platform: "node", format: "esm", write: false, logLevel: "silent", plugins, loader: { ".json": "json" },
  });
  const code = r.outputFiles[0].text;
  return import("data:text/javascript;base64," + Buffer.from(code).toString("base64"));
};

let out;
if (cmd === "canon") {
  const m = await load(`export { canonWords } from "./align"; export { LINES, SAY } from "./script";`);
  out = { lines: m.LINES, words: m.canonWords(m.LINES) };
} else if (cmd === "align") {
  if (!words || !fs.existsSync(words)) { console.error("usage: rockets-meta.mjs align <transcript.json>"); process.exit(2); }
  const m = await load(`export { alignScript } from "./align"; export { LINES, SAY, HEARD } from "./script";`);
  const T = JSON.parse(fs.readFileSync(words, "utf-8"));
  out = m.alignScript(m.LINES, T, m.SAY, m.HEARD);
} else if (cmd === "timing") {
  const m = await load(`export * from "./timing";`);
  const lines = [];
  for (let n = 1; n <= m.LINE_COUNT; n++) lines.push({ line: n, s: m.lineStart(n), e: m.lineEnd(n) });
  out = { fps: m.FPS, total: m.TOTAL, tail: m.TAIL, lines, stats: m.ALIGNMENT.stats };
} else if (cmd === "shots") {
  const m = await load(`export * from "./shots"; export { TOTAL, FPS } from "./timing";`);
  const starts = Object.fromEntries(m.SHOTS.map((s) => [s.id, s.a]));
  out = {
    fps: m.FPS, total: m.TOTAL,
    shots: m.SHOTS.map((s) => ({ id: s.id, label: s.label, a: s.a, b: s.b, set: s.set, light: s.light, seq: s.seq, beat: s.beat })),
    xfadeKinds: m.XKIND ?? {},
    // short_qa.py ignores frame jumps inside these spans (planned dissolves) and at shot starts (planned cuts)
    xfade: Object.entries(m.XFADE).map(([id, x]) => [starts[id] - Math.floor(x / 2) - 1, starts[id] + Math.ceil(x / 2) + 1]),
    cuts: m.CUTS, beats: m.BEATS,
  };
} else {
  console.error("commands: canon | align <transcript.json> | timing | shots   [--words file] [--dir src/videos/rockets]");
  process.exit(2);
}
process.stdout.write(JSON.stringify(out, null, 1) + "\n");
