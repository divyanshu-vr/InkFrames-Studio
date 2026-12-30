// THE CALM-CAMERA GATE of "The Queen Had a Moustache" (owner CAMERA-TRANSITIONS). Runs the engine's own camera and its own
// audit (story.ts camAt + transit.ts calmStudy) in node, for every frame, without a render (~5 s, no GPU), prints the
// per-shot table and EXITS NON-ZERO on any breach of camkit CALM_LIMITS, naming the shot and the frame:
//   film p90 speed <= 6 px/f, peak speed <= 12 px/f, zoom <= 1 %/f (<= 3.3 %/f in the reveal shots 1, 11, 17b), no
//   roll, hard cuts <= 4, matches <= 2, the two matches within 2 % of the frame through their dissolves (MATCH 1: fire,
//   pot / moon and lamp; MATCH 2: the fire), the bonfire held through the crossfade into the tile view, time dissolves
//   locked, joins continuous.
// Units: px per frame at 1080 wide on the plane at --depth x the look distance (default 1.8: what study_motion.py's
// similarity fit reads on a real render; the approved rockets film measured p90 5.6, peak 11.6 this way).
//   node scripts/queen_camstudy.mjs [--dir src/videos/queen_<role>] [--depth 1.8] [--csv out.csv] [--json out.json]
// EVERY SCENE AND CAMERA AGENT RUNS THIS after touching a camera key, a VIEW or a shot boundary. Exit 0 = pass.
import path from "node:path";
import fs from "node:fs";
import { pathToFileURL, fileURLToPath } from "node:url";
import * as esbuild from "esbuild";

// ---- a minimal DOM / canvas stub: the engine's modules draw textures at load; nothing drawn here is ever used ----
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
const warn = console.warn, error = console.error, log = console.log;
const engineMsgs = [];
console.warn = (...a) => engineMsgs.push("warn  " + a.join(" "));
console.error = (...a) => engineMsgs.push("ERROR " + a.join(" "));

const args = process.argv.slice(2);
const opt = (k, d) => { const i = args.indexOf(k); return i >= 0 ? args[i + 1] : d; };
const ROOT = path.resolve(path.dirname(fileURLToPath(import.meta.url)), "..");
const dir = path.resolve(ROOT, opt("--dir", "src/videos/queen"));
const depthK = Number(opt("--depth", "1.8"));
fs.mkdirSync(path.join(ROOT, "out"), { recursive: true });
const tmp = fs.mkdtempSync(path.join(ROOT, "out", ".camstudy-"));
const outFile = path.join(tmp, "bundle.mjs");
const fail = (msg) => { console.warn = warn; console.error = error; console.log = log; error("\nCAMERA STUDY: FAIL\n  " + msg); process.exit(1); };
let m;
try {
  // the cut and match counters THROW at module load (story.ts HARD_CUTS = auditCuts(...)): that is a failure too
  await esbuild.build({
    stdin: { contents: `export { camAt, calmStudy, SHOTS, XFADE, TOTAL, FPS } from "./story"; export { CAMS } from "./scenes/index"; export { CALM_LIMITS } from "./camkit";`, resolveDir: dir, loader: "ts", sourcefile: "camstudy-entry.ts" },
    bundle: true, platform: "node", format: "esm", outfile: outFile, logLevel: "silent", loader: { ".json": "json" },
  });
  m = await import(pathToFileURL(outFile).href);
} catch (e) {
  fs.rmSync(tmp, { recursive: true, force: true });
  fail(String(e && e.errors ? e.errors.map((x) => `${x.location?.file}:${x.location?.line} ${x.text}`).join("\n  ") : e && e.message ? e.message : e));
}
fs.rmSync(tmp, { recursive: true, force: true });
console.warn = warn; console.error = error; console.log = log;

let st;
try { st = m.calmStudy(m.camAt, m.CAMS, depthK); } catch (e) { fail(String(e && e.message ? e.message : e)); }
const L = m.CALM_LIMITS, pad = (s, n) => String(s).padEnd(n), padL = (s, n) => String(s).padStart(n);
log(`camera study of ${path.relative(ROOT, dir)}: ${m.TOTAL} frames (points at ${depthK} x the look distance; px per frame at 1080 wide)`);
log(`limits   p90 <= ${L.p90}   peak <= ${L.peak}   zoom <= ${L.zoom} %/f (reveal shots <= ${L.zoomReveal})   roll 0   cuts <= ${L.cuts}   matches <= ${L.matches}   rhyme <= ${L.rhyme} %`);
log(`film     moving ${st.film.movingPct} %   speed median ${st.film.speedMed}   p90 ${st.film.speedP90}   peak ${st.film.speedMax}   zoom median ${st.film.zoomMed}   p90 ${st.film.zoomP90}   peak ${st.film.zoomMax} %/f   roll ${st.film.rollMax}`);
log(`rockets  (approved, the yardstick)   speed median 1.3   p90 5.6   peak 11.6   zoom 0.1-0.5 %/f, 3.3 in the hook's pull-back`);
log(`\n${pad("shot", 5)} ${pad("frames", 10)} ${pad("in", 6)} ${pad("move", 7)} ${padL("med", 6)} ${padL("p90", 6)} ${padL("max", 6)}   ${padL("zoom med", 8)} ${padL("max", 6)} ${padL("limit", 6)}`);
for (const s of st.shots) {
  const sh = s.shot;
  log(`${pad(sh.label, 5)} ${pad(`${sh.a}-${sh.b - 1}`, 10)} ${pad(s.in === "cut" ? "CUT" : s.in, 6)} ${pad(sh.move, 7)} ${padL(s.med.toFixed(2), 6)} ${padL(s.p90.toFixed(2), 6)} ${padL(s.max.toFixed(2), 6)}   ${padL(s.zoomMed.toFixed(3), 8)} ${padL(s.zoomMax.toFixed(2), 6)} ${padL(s.zoomLimit, 6)}${s.breaches.length ? "   BREACH" : ""}`);
}
for (const p of st.pans ?? []) log(`pan   ${pad(`${p.f0}-${p.f1}`, 10)} (${p.shots})   p90 ${p.p90}   peak ${p.max} px/f   zoom peak ${p.zoomMax} %/f`);
for (const o of st.orbits ?? []) log(`orbit ${pad(`${o.f0}-${o.f1}`, 10)} (${o.shots})   turn ${o.turnDeg} deg, peak ${o.peakDeg} deg/f   pivot ${o.pivotPx} px/f (<= ${L.orbit.pivotPx}), stray ${o.wander} % (<= ${L.orbit.pivotWander})   ends ${(100 * o.easeEnd).toFixed(1)} % of peak (<= ${100 * L.orbit.easeEnd})   background ${o.bgPeak} px/f (reported only; out of the film p90)${o.breaches.length ? "   BREACH" : ""}`);
log(`\nhard cuts: ${st.cuts.length} at frames ${st.cuts.join(", ")}`);
const byMatch = new Map();
for (const r of st.matches) { const k = `${r.from} -> ${r.into}`, o = byMatch.get(k) ?? { w: 0, pairs: r.rows.map((x) => x.pair).join(", ") }; o.w = Math.max(o.w, r.worst); byMatch.set(k, o); }
for (const [k, o] of byMatch) log(`dissolve ${k}: ${o.pairs} at most ${o.w.toFixed(2)} % of the frame apart, all the way through`);
const msgs = [...new Set(engineMsgs)].filter((s) => !s.includes("getInputProps"));
if (msgs.length) log("\nengine messages:\n  " + msgs.join("\n  "));
const csv = opt("--csv", null);
if (csv) fs.writeFileSync(csv, "f,id,label,cut,diss,speed,zoom,roll\n" + st.rows.map((r) => [r.f, r.id, r.label, +r.cut, +r.diss, r.speed.toFixed(3), r.zoom.toFixed(4), r.roll.toFixed(4)].join(",")).join("\n"));
const js = opt("--json", null);
if (js) fs.writeFileSync(js, JSON.stringify({ limits: L, film: st.film, shots: st.shots.map((s) => ({ label: s.shot.label, a: s.shot.a, b: s.shot.b, in: s.in, move: s.shot.move, med: s.med, p90: s.p90, max: s.max, zoomMed: s.zoomMed, zoomMax: s.zoomMax, breaches: s.breaches })), pans: st.pans, orbits: st.orbits, cuts: st.cuts, breaches: st.breaches }, null, 1));
if (st.breaches.length) {
  error(`\nCAMERA STUDY: FAIL (${st.breaches.length} breach${st.breaches.length > 1 ? "es" : ""} of the calm-camera limits)\n  ` + st.breaches.join("\n  "));
  process.exit(1);
}
log("\nCAMERA STUDY: PASS");
