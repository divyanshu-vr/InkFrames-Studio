// Runs the Queen engine's OWN code in node (esbuild bundles the TS modules in memory), so reports and QA metadata
// always match what the film does. No browser, no Remotion bundle; 1-5 s.
//   node scripts/queen-meta.mjs canon      [--dir src/videos/queen]                    canonical words
//   node scripts/queen-meta.mjs align      [<transcript.json>] [--dir ...]              alignment of a transcript (default: the fork's words.json)
//   node scripts/queen-meta.mjs transcript [--words <transcript.json>] [--dir ...]      the transcript as the aligner uses it (zero-length tokens repaired)
//   node scripts/queen-meta.mjs timing     [--words <transcript.json>] [--dir ...]      line starts / ends, TOTAL
//   node scripts/queen-meta.mjs shots      [--words <transcript.json>] [--dir ...] [--json]   the shot table; --json = shots.json for QA / sound
//   node scripts/queen-meta.mjs rhyme      [--dir ...] [--json]                         the master frames: key points in % of the frame, the two MATCHES (cook,
//                                                                                        screen) static and through the real cameras, the IRIS spots, the caption
//                                                                                        clearance. EXITS 1 when a check fails.
// --words swaps the module's words.json for another transcript (what-if checks). --dir points at a sandbox copy.
import fs from "node:fs";
import path from "node:path";
import { fileURLToPath, pathToFileURL } from "node:url";
import * as esbuild from "esbuild";

const args = process.argv.slice(2);
const cmd = args[0];
const opt = (k, d) => { const i = args.indexOf(k); return i >= 0 ? args[i + 1] : d; };
const has = (k) => args.includes(k);
const ROOT = path.resolve(path.dirname(fileURLToPath(import.meta.url)), "..");
const dir = path.resolve(ROOT, opt("--dir", "src/videos/queen"));
const words = opt("--words", cmd === "align" && args[1] && !args[1].startsWith("--") ? args[1] : undefined);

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
  return import("data:text/javascript;base64," + Buffer.from(r.outputFiles[0].text).toString("base64"));
};
/** the heavy modules (sets: three, painted textures, remotion) need a DOM stub and a file on disk (three is external) */
const loadHeavy = async (entrySource) => {
  const fn = () => anyProxy;
  const anyProxy = new Proxy(fn, {
    get: (_t, k) => (k === Symbol.toPrimitive ? () => 0 : k === "then" ? undefined : k === "length" ? 0 : k === "data" ? new Uint8ClampedArray(4) : anyProxy),
    apply: () => anyProxy, construct: () => anyProxy, set: () => true,
  });
  const canvas = () => ({ width: 2, height: 2, style: {}, getContext: () => anyProxy, toDataURL: () => "", addEventListener() {}, removeEventListener() {} });
  globalThis.document ??= { createElement: canvas, createElementNS: canvas, body: { appendChild() {} } };
  globalThis.OffscreenCanvas ??= function () { return canvas(); };
  globalThis.Image ??= function () { return {}; };
  globalThis.ImageData ??= function (w, h) { return { width: w, height: h, data: new Uint8ClampedArray(4 * w * h) }; };
  const warn = console.warn, error = console.error;
  console.warn = () => {}; console.error = () => {};
  fs.mkdirSync(path.join(ROOT, "out"), { recursive: true });
  const tmp = fs.mkdtempSync(path.join(ROOT, "out", ".queenmeta-")), outFile = path.join(tmp, "bundle.mjs");
  try {
    await esbuild.build({ stdin: { contents: entrySource, resolveDir: dir, loader: "ts", sourcefile: "meta-entry.ts" }, bundle: true, platform: "node", format: "esm", outfile: outFile, logLevel: "silent", loader: { ".json": "json" } });
    return await import(pathToFileURL(outFile).href);
  } finally {
    fs.rmSync(tmp, { recursive: true, force: true });
    console.warn = warn; console.error = error;
  }
};
const pad = (s, n) => String(s).padEnd(n), padL = (s, n) => String(s).padStart(n);

let out;
if (cmd === "canon") {
  const m = await load(`export { canonWords } from "./align"; export { LINES, SAY } from "./script";`);
  out = { lines: m.LINES, words: m.canonWords(m.LINES) };
} else if (cmd === "align") {
  const m = await load(`export { alignScript, repairTranscript } from "./align"; export { LINES, SAY, HEARD } from "./script"; export { RAW } from "./timing";`);
  const T = words ? JSON.parse(fs.readFileSync(words, "utf-8")) : m.RAW;
  out = { ...m.alignScript(m.LINES, T, m.SAY, m.HEARD), repaired: m.repairTranscript(T).map((w, j) => ({ j, ...w })).filter((w) => w.fixed) };
} else if (cmd === "transcript") {
  const m = await load(`export { repairTranscript } from "./align"; export { RAW } from "./timing";`);
  out = m.repairTranscript(m.RAW).map(({ w, s, e, p }) => ({ w, s: +s.toFixed(3), e: +e.toFixed(3), ...(p !== undefined ? { p } : {}) }));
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
    shots: m.SHOTS.map((s) => ({ id: s.id, label: s.label, a: s.a, b: s.b, set: s.set, light: s.light, seq: s.seq, master: s.master, move: s.move, in: m.inKind(s.id), xfade: m.XFADE[s.id] ?? 0, beat: s.beat })),
    xfadeKinds: m.XKIND,
    // short_qa.py ignores frame jumps inside these spans (planned dissolves) and at shot starts (planned cuts)
    xfade: Object.entries(m.XFADE).map(([id, x]) => [starts[id] - Math.floor(x / 2) - 1, starts[id] + Math.ceil(x / 2) + 1]),
    cuts: m.CUTS, joins: m.JOIN.map((id) => starts[id]), matches: m.MATCHES, reveals: m.REVEALS, beats: m.BEATS,
  };
  if (!has("--json")) {
    const n = (k) => out.shots.filter((s) => s.in === k).length;
    console.log(`"The Queen Had a Moustache": ${out.shots.length} shots, TOTAL ${out.total} frames (${(out.total / out.fps).toFixed(2)} s at ${out.fps} fps)`);
    console.log(`${pad("shot", 5)} ${pad("frames", 10)} ${padL("len", 4)}  ${pad("in", 6)} ${padL("x", 2)}  ${pad("master", 6)} ${pad("move", 7)} ${pad("set", 10)} ${pad("light", 14)} seq`);
    for (const s of out.shots) console.log(`${pad(s.label, 5)} ${pad(`${s.a}-${s.b - 1}`, 10)} ${padL(s.b - s.a, 4)}  ${pad(s.in.toUpperCase() === "CUT" ? "CUT" : s.in, 6)} ${padL(s.xfade || "", 2)}  ${pad(s.master, 6)} ${pad(s.move, 7)} ${pad(s.set, 10)} ${pad(s.light, 14)} ${s.seq}`);
    console.log(`\nhard cuts: ${out.cuts.length} at frames ${out.cuts.join(", ")} (budget 4)   matches: ${out.matches.length} (into shots ${out.matches.join(", ")}; limit 2)`);
    console.log(`crossfades: ${n("cross")}   time dissolves: ${n("time")}   joins (no transition): ${n("join")}   reveal shots: ${out.reveals.join(", ")}`);
    process.exit(0);
  }
} else if (cmd === "rhyme") {
  const m = await loadHeavy(`export { queenReport, IRIS_AT, irisSpot } from "./sets/qmasters"; export { RHYME_TOL, ACTION_MAX_Y } from "./sets/masters"; export { camAt } from "./story"; export { matchStudy } from "./transit"; export { SHOTS, IRIS, shotByLabel } from "./shots";`);
  const r = m.queenReport();
  const problems = [...r.problems];
  // the two matches frame by frame through each dissolve (the real cameras, pins included): the worst frame per window
  const study = m.matchStudy(m.camAt), worst = {};
  for (const w of study) { const k = `${w.from} -> ${w.into}`; if (!worst[k] || w.worst > worst[k].worst) worst[k] = w; }
  for (const [k, w] of Object.entries(worst)) if (!(w.worst <= m.RHYME_TOL)) problems.push(`match ${k}: ${w.worst.toFixed(2)} % apart at frame ${w.f} (limit ${m.RHYME_TOL})`);
  // the iris spots: where the closing point and the opening point land through the real cameras (shots.ts IRIS should match)
  const iris = Object.entries(m.IRIS_AT).map(([id, q]) => {
    const B = m.SHOTS.find((s) => s.id === +id), A = m.SHOTS[m.SHOTS.indexOf(B) - 1];
    const close = m.irisSpot(m.camAt(A.id, B.a - 1), q.close), open = m.irisSpot(m.camAt(B.id, B.a), q.open), set = m.IRIS[id];
    const off = set ? Math.max(Math.hypot(close[0] - set.close[0], close[1] - set.close[1]), Math.hypot(open[0] - set.open[0], open[1] - set.open[1])) * 100 : Infinity;
    return { id: +id, close, open, set, off };
  });
  out = { tolerance: m.RHYME_TOL, actionMaxY: m.ACTION_MAX_Y, ...r, study: Object.values(worst), iris, problems };
  if (!has("--json")) {
    const f = (v) => padL(v.toFixed(1), 6);
    console.log(`MASTER FRAMES of ${path.relative(ROOT, dir)}: key points in % of the frame (x from the left, y from the TOP; captions at 70.5)`);
    let last = "";
    for (const p of r.points) {
      const k = `${p.set}.${p.view}`;
      if (k !== last) { console.log(`  ${k}`); last = k; }
      console.log(`    ${pad(p.point, 12)} x ${f(p.x)}   y ${f(p.y)}${p.w !== undefined ? `   width ${p.w.toFixed(1)} %` : ""}${p.x < 0 || p.x > 100 || p.y < 0 || p.y > 100 ? "   (out of frame)" : ""}`);
    }
    console.log(`\nTHE MATCHES (static views; pairs within ${m.RHYME_TOL} % of the frame)`);
    for (const g of r.matches) for (const q of g.rows) console.log(`  ${q.ok ? "ok  " : "FAIL"} ${pad(g.pair, 34)} ${pad(q.a, 22)} ${f(q.ax)}, ${f(q.ay)}  ${pad(q.b, 22)} ${f(q.bx)}, ${f(q.by)}  apart ${q.d.toFixed(2)} %`);
    console.log(`THE MATCHES through the real cameras (worst frame of each dissolve)`);
    for (const [k, w] of Object.entries(worst)) console.log(`  ${w.worst <= m.RHYME_TOL ? "ok  " : "FAIL"} ${pad(k, 12)} worst ${w.worst.toFixed(2)} % at frame ${w.f}${w.moved !== undefined ? `   moved ${w.moved.toFixed(2)} %` : ""}`);
    console.log(`\nIRIS SPOTS (fractions of the frame; measured through the cameras vs shots.ts IRIS)`);
    for (const q of iris) console.log(`  ${q.off <= 3 ? "ok  " : "UPDATE"} into ${pad(q.id, 3)} close ${q.close.join(", ")}  open ${q.open.join(", ")}   shots.ts close ${q.set?.close.join(", ")}  open ${q.set?.open.join(", ")}  (${q.off.toFixed(1)} % off)`);
    console.log(`\nCAPTION CLEARANCE (ground-level action above ${m.ACTION_MAX_Y} % of the height)`);
    for (const a of r.action) if (!a.ok) console.log(`  FAIL ${pad(`${a.set}.${a.view}`, 22)} ${pad(a.point, 20)} y ${f(a.y)}`);
    console.log(`  ${r.action.filter((a) => a.ok).length} of ${r.action.length} marks clear`);
    if (problems.length) { console.log(`\n${problems.length} PROBLEM(S):\n  ` + problems.join("\n  ")); process.exit(1); }
    console.log("\nALL MASTER CHECKS PASS");
    process.exit(0);
  }
  process.stdout.write(JSON.stringify(out, null, 1) + "\n");
  process.exit(problems.length ? 1 : 0);
} else {
  console.error("commands: canon | align [transcript.json] | transcript | timing | shots [--json] | rhyme [--json]   [--words file] [--dir src/videos/queen]");
  process.exit(2);
}
process.stdout.write(JSON.stringify(out, null, 1) + "\n");
