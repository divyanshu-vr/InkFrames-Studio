// Numeric regression of the acting layer of "Birbal's Khichdi" (MOTION): runs the sandbox's own scenes/anim.ts in node
// (esbuild, like birbal-meta.mjs) and hashes what the EXISTING vocabulary produces: idle (both tiers), the laughing and
// talking body, the voice mouth, speech / listen beats, and track() over key lists that use every key feature and every
// beat kind that existed before MOTION's pass. The hash must not move when poses, beats or cycles are ADDED.
//   node scripts/birbal_actnum.mjs base  [--dir src/videos/birbal_motion]   write out/birbal/motion/base/actnum.json
//   node scripts/birbal_actnum.mjs check [--dir src/videos/birbal_motion]   compare; exit 1 on any difference
//   node scripts/birbal_actnum.mjs idle  [--dir src/videos/birbal_motion]   the longest still run of the idle, per tier
import fs from "node:fs";
import path from "node:path";
import crypto from "node:crypto";
import { fileURLToPath, pathToFileURL } from "node:url";
import * as esbuild from "esbuild";

const args = process.argv.slice(2), cmd = args[0];
const opt = (k, d) => { const i = args.indexOf(k); return i >= 0 ? args[i + 1] : d; };
const ROOT = path.resolve(path.dirname(fileURLToPath(import.meta.url)), "..");
const dir = path.resolve(ROOT, opt("--dir", "src/videos/birbal_motion"));
const OUT = path.join(ROOT, "out", "birbal", "motion", "base", "actnum.json");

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
  const tmp = fs.mkdtempSync(path.join(ROOT, "out", ".birbalact-")), outFile = path.join(tmp, "bundle.mjs");
  try {
    await esbuild.build({ stdin: { contents: entrySource, resolveDir: dir, loader: "ts", sourcefile: "act-entry.ts" }, bundle: true, platform: "node", format: "esm", outfile: outFile, logLevel: "silent", loader: { ".json": "json" } });
    return await import(pathToFileURL(outFile).href);
  } finally {
    fs.rmSync(tmp, { recursive: true, force: true });
    console.warn = warn; console.error = error;
  }
};

const m = await loadHeavy(`export * from "./scenes/anim";`);
const { idle, track, laughHeave, talkEnergy, visemeAt, speechBeats, listenBeats, addAct, laughK } = m;
const FPS = 30, r5 = (_k, v) => (typeof v === "number" ? Math.round(v * 1e5) / 1e5 : v);

if (cmd === "idle") {
  // the idle as the screen sees it: a 2.16 m card about 560 px tall at 1080 wide (a figure in the tall master). The head's
  // position from lean (roll about the feet), bend, hdx / hdy, turn, squash, breath; the eyes from look and brow.
  // "frozen" = the head and the eyes together move less than 0.1 px a frame
  const PX = 560 / 1000, HEAD = 760;                                         // px per design unit; head height above the feet (design units)
  let fail = 0;
  for (const tier of ["hero", "extra"]) {
    let worst = 0, worstI = -1, worstT = 0, sum = 0, n = 0, slow = 0;
    // --cast = the seeds this film's people really have (rcast.ts: leads 1-6, courtiers 20+7k, lake guards 60+7k, crowd 100+7i / 150+7i)
    const SEEDS = args.includes("--seeds") ? opt("--seeds", "1").split(",").map(Number) : args.includes("--cast") ? [1, 2, 3, 4, 5, 6, 20, 27, 34, 41, 48, 55, 60, 67, 74, 100, 107, 114, 121, 128, 135, 142, 149, 150, 157, 164, 171] : Array.from({ length: 54 }, (_, j) => 1 + 3 * j);
    for (const i of SEEDS) {
      let run = 0, run2 = 0, prev = null;
      for (let f = 0; f <= 30 * 60; f++) {
        const a = idle(f / FPS, i, tier), rad = Math.PI / 180;
        const hx = (Math.sin((a.lean ?? 0) * rad) * HEAD + Math.sin((a.bend ?? 0) * rad) * 380 + (a.hdx ?? 0) + 26 * (a.turn ?? 0)) * PX;
        const hy = ((a.hdy ?? 0) - 1000 * (a.squash ?? 0) * 0.76 + 0.9 * (a.tilt ?? 0) + 12 * (a.nod ?? 0) + 2.7 * (a.breath ?? 0) - 24 * (a.shrug ?? 0) - (a.hop ?? 0) / 0.00216) * PX;
        const ex = ((a.look ?? 0) * 6 + (a.brow ?? 0)) * PX;
        const cur = [hx, hy, ex];
        if (prev) {
          const d = Math.hypot(cur[0] - prev[0], cur[1] - prev[1]) + Math.abs(cur[2] - prev[2]);
          sum += d; n++;
          if (d < 0.1) { run++; if (run > worst) { worst = run; worstI = i; worstT = f / FPS; } } else run = 0;
          if (d < 0.25) { run2++; slow = Math.max(slow, run2); } else run2 = 0;
        }
        prev = cur;
      }
    }
    if (worst >= 12) fail++;
    console.log(`idle ${tier.padEnd(5)}: mean ${(sum / n).toFixed(2)} px/f at 560 px tall; longest FROZEN run (< 0.1 px/f): ${worst} f (seed ${worstI}, t ${worstT.toFixed(1)} s) ${worst >= 12 ? "FAIL" : "ok"}; longest slow run (< 0.25 px/f): ${slow} f  [blinks come on top: every 0.5-2.3 s]`);
  }
  process.exit(fail ? 1 : 0);
}

// ---- the existing vocabulary, exercised (in named sections) ----
const S = {};
const sec = (name) => (S[name] ??= []);
for (const i of [1, 2, 3, 4, 27, 60, 114]) for (let f = 0; f < 600; f += 1) { sec("idle hero").push(idle(f / FPS, i, "hero")); sec("idle extra").push(idle(f / FPS, i, "extra")); }
for (const i of [1, 2, 5]) for (let f = 0; f < 300; f++) { sec("laugh").push(laughHeave(f / FPS, i, 1, "hero"), laughHeave(f / FPS, i, 0.6, "extra")); sec("talk body").push(talkEnergy(f / FPS, i, 1)); }
for (let f = 1100; f < 1500; f++) sec("visemes").push(visemeAt(f / FPS, true, 1), visemeAt(f / FPS, "mime", 0.7), visemeAt(f / FPS, 0.4, 1));
sec("speech beats").push(speechBeats(37.9, 48.7, 1, 1), listenBeats(37.9, 48.7, 1, 2), listenBeats(37.9, 48.7, -1, 3));
const KEYS = [
  [{ t: 1.0, a: { expr: "smile", turn: 0.4 } }, { t: 1.6, a: { pose: "cheer", rate: 2 } }, { t: 2.4, a: { expr: "laugh", pose: "kneeslap", rate: 1.3 } }, { t: 3.5, a: { freeze: 3.8 } }, { t: 4.2, a: { expr: "shock", pose: "stand", k: 0 }, snap: true }],
  [{ t: 0.5, a: { mode: "squat", lookAt: [1, 0.3, 2], talk: true } }, { t: 1.2, a: { pose: "sip", hold: "teaCup", k: 0 } }, { t: 1.8, a: { k: 1 }, dur: 9 }, { t: 2.6, a: { k: 0, talk: false, lookAt: "cam" } }, { t: 3.1, a: { mode: "stand", pose: "point", side: -1, lean: 3, bend: 2, nod: 0.2 }, dur: 5 }],
  [{ t: 0.4, a: { sideView: true, sideMode: "walk", phase: 0.2 } }, { t: 1.1, a: { sideArm: "wave", k: 0.2, tilt: -20 } }, { t: 1.9, a: { sideMode: "stoop", sideArm: "fire", hold: "rocketStaff" } }, { t: 2.5, a: { k: 0.5 }, dur: 6 }, { t: 3.0, a: { sideView: false, expr: "grin", brow: 3, shrug: 0.5, hop: 0.1, squash: 0.05 } }],
  [{ t: 0.3, a: { expr: "stern", reach: { side: 1, at: [0.5, 1.2, 0.3], amt: 1 } } }, { t: 1.0, a: { reach: null, pose: "flick", k: 0 } }, { t: 1.3, a: { k: 1 }, dur: 8 }, { t: 2.0, a: { pose: "fold", expr: "smug", laugh: 0.5, breath: 0.5, hatOff: true } }],
];
const BEATS = [{ t: 0.8, kind: "nod" }, { t: 1.4, kind: "browLift", amp: 1.2 }, { t: 2.0, kind: "hop" }, { t: 2.9, kind: "headShake", amp: -1 }, { t: 3.6, kind: "doubletake" }, { t: 4.6, kind: "shrug" }, { t: 5.3, kind: "squash" },
  { t: 5.8, kind: "point", target: [1, 1, 1], side: -1 }, { t: 6.8, kind: "eyeroll" }, { t: 7.6, kind: "popup" }, { t: 8.6, kind: "jolt", amp: 1.3 }, { t: 9.3, kind: "faint", dur: 12 }, { t: 10.6, kind: "faceplant", amp: -1 }];
for (const ks of KEYS) for (let f = 0; f < 180; f++) sec("track").push(track(f / FPS, ks), track(f / FPS, ks, { expr: "neutral", pose: "hips", k: 0.2, turn: -0.2 }));
for (let f = 0; f < 400; f++) { const a = track(f / FPS, KEYS[0], { expr: "neutral" }, BEATS); sec("beats").push(a, addAct(idle(f / FPS, 3), a), laughK(a)); }
/** sections MOTION changed ON PURPOSE in the Birbal pass (body only): the background idle is livelier (anim.ts idle "extra") */
const INTENDED = new Set(["idle extra"]);
const H = {};
for (const [k, v] of Object.entries(S)) H[k] = { n: v.length, hash: crypto.createHash("sha256").update(JSON.stringify(v, r5)).digest("hex") };
if (cmd === "base") {
  if (fs.existsSync(OUT) && !args.includes("--force")) { console.error("baseline exists (use --force only from a pristine tree, e.g. --dir src/videos/birbal)"); process.exit(2); }
  fs.mkdirSync(path.dirname(OUT), { recursive: true });
  fs.writeFileSync(OUT, JSON.stringify({ from: path.relative(ROOT, dir), sections: H }, null, 1));
  fs.writeFileSync(OUT.replace(/\.json$/, ".data.json"), JSON.stringify(S, r5));
  console.log("acting baseline from", path.relative(ROOT, dir), "->", path.relative(ROOT, OUT), Object.entries(H).map(([k, v]) => `${k} ${v.n}`).join(", "));
} else if (cmd === "check") {
  const b = JSON.parse(fs.readFileSync(OUT, "utf-8")).sections;
  let bad = 0;
  for (const [k, v] of Object.entries(H)) {
    const same = b[k] && b[k].hash === v.hash;
    if (same) console.log(`ok       ${k.padEnd(13)} ${String(v.n).padStart(5)} samples identical`);
    else if (INTENDED.has(k)) console.log(`CHANGED  ${k.padEnd(13)} ${String(v.n).padStart(5)} samples (on purpose: MOTION's livelier background idle)`);
    else {
      bad++;
      console.log(`FAIL     ${k}`);
      const old = JSON.parse(fs.readFileSync(OUT.replace(/\.json$/, ".data.json"), "utf-8"))[k] ?? [], now = JSON.parse(JSON.stringify(S[k], r5));
      let shown = 0;
      for (let i = 0; i < Math.max(old.length, now.length) && shown < 4; i++) if (JSON.stringify(old[i]) !== JSON.stringify(now[i])) { console.log(`  sample ${i}:\n    was ${JSON.stringify(old[i])}\n    now ${JSON.stringify(now[i])}`); shown++; }
    }
  }
  console.log("ACTING NUMBERS:", bad ? "FAIL" : "PASS (hero idle, laugh, talking body, visemes, speech beats, track and beats are identical to main's)");
  process.exit(bad ? 1 : 0);
} else { console.error("usage: birbal_actnum.mjs base | check | idle [--dir ...]"); process.exit(2); }
