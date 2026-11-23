// Picture -> sound sync for the Mysore rockets short: runs the film's OWN code in node (esbuild bundles
// src/videos/rockets in memory; a tiny DOM shim lets the card / canvas modules load; nothing is drawn) and writes
// shorts/rockets/audio/events.json (seconds; [start, end] for spans; "name#k" for the hits of multi-hit events).
//
// What it reads:
//   1. LOCKED picture constants: the shot list (shots.ts SHOTS / XFADE / CUTS -> the crossfade centres X2..X17B and the
//      hard cuts CUT1..CUT4), the sets' own word cues (chart CHART_CUE, kitchen KITCHEN_CUE, seringa SERINGA_CUE, the
//      plain's tumbril swap "blow" + 0.05 / + 0.35).
//   2. (--scenes) the STAGED events: every scene module's stage() is run over its shots (every frame) with its imports
//      from ../rocketfx, ../fx2, ../fxin and ./anim REWRITTEN to recorders, so every FX call (rocket, volley, ladder,
//      blast, tumbrilBlast, muzzle, salvo, pyro, whistle, paperBurst, fuse, whiteout, sparks, puffs, ...) and every
//      acting track() (its keys: poses, expressions, beats) is captured with its timing arguments. No scene-private
//      constant names are needed; the RULES below map the captured calls to sound events. RE-CHECK THE RULES after
//      every scene change (`--dump` writes picture_calls.json with everything captured).
// Run from the project root after any picture change, then re-run mix.py + qa_audio.py:
//   node shorts/rockets/audio/picture_sync.mjs              (the shots + the staged events: always loads the scenes)
//   node shorts/rockets/audio/picture_sync.mjs --locked     (shot boundaries + the sets' default cues only)
//   node shorts/rockets/audio/picture_sync.mjs --dry --dump (print + write picture_calls.json, keep events.json)
import fs from "node:fs";
import path from "node:path";
import { pathToFileURL, fileURLToPath } from "node:url";
import { createRequire } from "node:module";
import os from "node:os";

const ARGS = process.argv.slice(2);
const HERE = path.dirname(fileURLToPath(import.meta.url));

// ---------------- a minimal DOM so the card / canvas modules load in node (nothing is drawn)
const ctx = new Proxy(function () {}, {
  get: (t, p) => {
    if (p === Symbol.toPrimitive) return () => 0;
    if (p === "canvas") return el("canvas");
    if (p === "data") return new Uint8ClampedArray(16);
    if (["width", "height", "actualBoundingBoxAscent", "actualBoundingBoxDescent"].includes(p)) return 10;
    return ctx;
  },
  apply: () => ctx, set: () => true,
});
function el(tag) {
  const base = { tagName: String(tag || "div").toUpperCase(), nodeName: String(tag || "div").toUpperCase(), width: 2, height: 2, style: {}, childNodes: [], getContext: () => ctx, toDataURL: () => "" };
  return new Proxy(base, { get: (t, p) => (p in t ? t[p] : typeof p === "symbol" ? undefined : () => undefined), set: (t, p, v) => { t[p] = v; return true; } });
}
const doc = { createElement: (t) => el(t), createElementNS: (_n, t) => el(t), body: el("body"), documentElement: el("html"), head: el("head") };
globalThis.document = new Proxy(doc, { get: (t, p) => (p in t ? t[p] : typeof p === "symbol" ? undefined : () => undefined) });
globalThis.window = globalThis;
globalThis.OffscreenCanvas = class { constructor(w, h) { this.width = w; this.height = h; } getContext() { return ctx; } };
globalThis.Image = class { constructor() { this.width = 2; this.height = 2; } };
globalThis.HTMLElement = class {};
globalThis.HTMLCanvasElement = class {};
globalThis.requestAnimationFrame = (f) => setTimeout(f, 16);
globalThis.addEventListener = () => {};
globalThis.removeEventListener = () => {};
globalThis.matchMedia = () => ({ matches: false, addListener() {}, removeListener() {}, addEventListener() {}, removeEventListener() {} });
globalThis.devicePixelRatio = 1;
globalThis.location = { href: "http://localhost/", search: "", hash: "", pathname: "/" };
globalThis.getComputedStyle = () => new Proxy({}, { get: () => "" });
const quietW = console.warn;
console.warn = (...a) => { const s = String(a[0]); if (!s.includes("getInputProps") && !s.includes("THREE.")) quietW(...a); };
const qlog = console.log;
console.log = (...a) => { const s = String(a[0]); if (!s.includes("getInputProps") && !s.includes("To hide this") && !s.includes("typeof window")) qlog(...a); };

// ---------------- the recorder (global, so the rewritten scene modules reach it without an import)
const REC = { on: false, t: 0, shot: 0, calls: [] };
globalThis.__REC = REC;
const isStage = (x) => x && typeof x === "object" && Array.isArray(x.places) && Array.isArray(x.fx);
const isVec = (x) => x && typeof x === "object" && typeof x.x === "number" && typeof x.y === "number" && typeof x.z === "number" && !Array.isArray(x);
/** a timing-relevant snapshot of an argument: numbers (the current time -> "T"), paths -> their metadata, options ->
 *  their scalar fields (recursively, shallow), V3 arrays kept short */
const snap = (x, depth = 0) => {
  if (typeof x === "number") return depth === 0 && x === REC.t ? "T" : +x.toFixed(4);
  if (typeof x === "string" || typeof x === "boolean" || x == null) return x;
  if (typeof x === "function") {
    if (typeof x.t0 === "number") return { path: { t0: x.t0, t1: x.t1, kind: x.kind ?? "arc", bounces: x.bounces, tOut: x.tOut } };
    return "fn";
  }
  if (isStage(x)) return "Stage";
  if (isVec(x)) return "Vec";
  if (Array.isArray(x)) return depth > 2 ? "arr" : x.slice(0, depth === 0 ? 96 : 12).map((y) => snap(y, depth + 1));
  if (typeof x === "object") {
    if (depth > 2) return "obj";
    const o = {};
    for (const [k, v] of Object.entries(x)) {
      if (k === "who") { o[k] = v && v.id; continue; }
      o[k] = snap(v, depth + 1);
    }
    return o;
  }
  return String(x);
};
REC.wrap = (mod, name, fn) => (typeof fn !== "function" ? fn : (...args) => {
  if (REC.on) REC.calls.push({ shot: REC.shot, t: REC.t, mod, name, args: args.map((a) => snap(a)) });
  return fn(...args);
});

// ---------------- bundle the engine with the scene modules' FX / acting imports rewritten to recorders
const ROOT = process.cwd();
const req = createRequire(path.join(ROOT, "package.json"));
const esbuild = req("esbuild");
const DIR = path.join(ROOT, "src", "videos", "rockets");
const SCENE_RE = /scenes[\\/](hook|camp|battle|explain|voyage|anthem|callback)\.ts$/;
const WATCH = { "../rocketfx": "rocketfx", "../fx2": "fx2", "../fxin": "fxin", "./anim": "anim", "./shotkit": "shotkit" };
const REC_NAMES = { anim: new Set(["track", "speechBeats", "listenBeats"]), shotkit: new Set(["card"]) };
const rewrite = (src) => src.replace(/import\s*\{([^}]*)\}\s*from\s*"([^"]+)";/g, (whole, names, from) => {
  const mod = WATCH[from];
  if (!mod) return whole;
  const items = names.split(",").map((s) => s.trim()).filter(Boolean).map((s) => {
    if (s.startsWith("type ")) return { type: true, s };
    const m = /^(\w+)(?:\s+as\s+(\w+))?$/.exec(s);
    return m ? { name: m[1], local: m[2] || m[1] } : { type: true, s };
  });
  const keep = items.filter((i) => i.type || (REC_NAMES[mod] && !REC_NAMES[mod].has(i.name)));
  const wrap = items.filter((i) => !i.type && (!REC_NAMES[mod] || REC_NAMES[mod].has(i.name)));
  const imp = [...keep.map((i) => i.s ?? (i.local !== i.name ? `${i.name} as ${i.local}` : i.name)), ...wrap.map((i) => `${i.name} as __o_${i.local}`)];
  return `import { ${imp.join(", ")} } from "${from}";\n` +
    wrap.map((i) => `const ${i.local} = globalThis.__REC.wrap("${mod}", "${i.name}", __o_${i.local});`).join("\n") + "\n";
});
const plugin = { name: "rec", setup(b) {
  b.onLoad({ filter: /\.ts$/ }, (a) => {
    if (!SCENE_RE.test(a.path)) return undefined;
    return { contents: rewrite(fs.readFileSync(a.path, "utf-8")), loader: "ts" };
  });
} };
// the scenes are ALWAYS loaded now: explain.ts re-assigns CHART_CUE at load (the burst on "only", the launch on the last
// "more"), so even the set cues are only right with the scene modules in the bundle. --locked = the old Phase 1 mode.
const SCENES_WANTED = !ARGS.includes("--locked");
const entry = [
  `export { SHOTS, XFADE, CUTS, BEATS } from "./shots";`,
  `export { TOTAL, FPS, atIn, atw, atwE, hh } from "./timing";`,
  SCENES_WANTED ? `export { SCENES, sceneOf } from "./scenes/index"; export * as THREE from "three";` : "",
  // the scenes' own named times for SOUND (import them before the cues: explain.ts moves CHART_CUE on load)
  SCENES_WANTED ? [`export { TIMES as HOOK_T } from "./scenes/hook";`, `export { TIMES as CAMP_T } from "./scenes/camp";`,
    `export { SFX as BATTLE_T, KICKS as BATTLE_KICKS } from "./scenes/battle";`, `export { SFX as EXPLAIN_T } from "./scenes/explain";`,
    `export { VOYAGE_T } from "./scenes/voyage";`, `export { ANTHEM_T } from "./scenes/anthem";`,
    `export { TIMES as CALLBACK_T } from "./scenes/callback";`].join("\n") : "",
  `export { CHART_CUE } from "./sets/chart"; export { KITCHEN_CUE } from "./sets/kitchen"; export { SERINGA_CUE } from "./sets/seringa";`,
].join("\n");
const r = await esbuild.build({ stdin: { contents: entry, resolveDir: DIR, loader: "ts" }, bundle: true, platform: "node", format: "esm",
  write: false, logLevel: "error", plugins: [plugin], loader: { ".json": "json", ".png": "dataurl", ".jpg": "dataurl", ".glb": "dataurl" } });
const tmp = path.join(os.tmpdir(), `rockets_picture_sync_${process.pid}.mjs`);
fs.writeFileSync(tmp, r.outputFiles[0].text);
const P = await import(pathToFileURL(tmp).href);
fs.unlinkSync(tmp);
const FPS = P.FPS;
const fs_ = (f) => f / FPS;
const W = (line, w, occ = 1) => P.atIn(line, w, occ);

const ev = {};
const put = (k, v) => { if (v === undefined || (typeof v === "number" && !isFinite(v))) { console.warn(`picture_sync: ${k} undefined`); return; } ev[k] = Array.isArray(v) ? v.map((x) => +(+x).toFixed(4)) : +(+v).toFixed(4); };
/** a multi-hit event: "name" = [first hit (or start), end?], "name#k" = each hit, "name#n" = the count */
const hits = (k, ts, start, end) => {
  ts = ts.filter((x) => typeof x === "number" && isFinite(x)).sort((a, b) => a - b);
  if (!ts.length) { console.warn(`picture_sync: ${k} has no hits`); return; }
  const s0 = start ?? ts[0];
  put(k, end !== undefined ? [s0, end] : s0);
  ts.forEach((t, i) => put(`${k}#${i + 1}`, t));
  put(`${k}#n`, ts.length);
};

// ---------------- 1. LOCKED: shot boundaries (crossfade centres and hard cuts, in film order)
const xNames = ["X2", "X3", "X4", "CUT1", "X6", "X7", "X8", "X9", "X10", "CUT2", "X12", "X13", "X14", "CUT3", "X15", "X16", "X17", "X17B", "CUT4"];
const bounds = P.SHOTS.slice(1).map((s) => ({ id: s.id, a: s.a, x: P.XFADE[s.id] ?? 0 }));
if (bounds.length !== xNames.length) console.warn(`picture_sync: ${bounds.length} shot boundaries, expected ${xNames.length}: CHECK the marker names`);
bounds.forEach((b, i) => {
  const nm = xNames[i] ?? `B${i}`;
  const cut = !b.x;
  if (cut !== nm.startsWith("CUT")) console.warn(`picture_sync: boundary ${nm} (shot ${b.id}) is ${cut ? "a hard cut" : "a crossfade"}: CHECK`);
  put(nm, fs_(b.a));
});
const shotT = (id) => { const s = P.SHOTS.find((x) => x.id === id); return [fs_(s.a), fs_(s.b)]; };

// ---------------- 2. STAGED: run every scene's stage() over its shots (every frame) with the FX / acting calls recorded
let calls = [];
if (SCENES_WANTED) {
  const THREE = P.THREE;
  const cam = { pos: new THREE.Vector3(0, 1.6, 10), right: new THREE.Vector3(1, 0, 0), sun: new THREE.Vector3(0, 1, 0) };
  for (const shot of P.SHOTS) {
    const sc = P.sceneOf(shot.id);
    if (!sc) { console.warn(`picture_sync: no scene stages shot ${shot.id}`); continue; }
    for (let f = shot.a; f < shot.b; f++) {
      const out = { places: [], fx: [], glows: [] };
      REC.on = true; REC.t = f / FPS; REC.shot = shot.id;
      try { sc.stage(shot, f / FPS, f, cam, out); } catch (e) { if (f === shot.a) console.warn(`picture_sync: shot ${shot.id} stage() threw: ${e.message}`); }
      REC.on = false;
    }
  }
  // dedupe: the same call with the same timing arguments at every frame -> once, with the frames it was seen
  const seen = new Map();
  for (const c of REC.calls) {
    const key = `${c.shot}|${c.mod}.${c.name}|${JSON.stringify(c.args)}`;
    const s = seen.get(key);
    if (s) { s.last = c.t; s.n++; } else seen.set(key, { ...c, first: c.t, last: c.t, n: 1 });
  }
  calls = [...seen.values()];
  mapScenes(calls);
} else {
  // Phase 1 (--locked): the set cues as the sets define them
  const C = P.CHART_CUE, K = P.KITCHEN_CUE, Sg = P.SERINGA_CUE;
  put("HOLD", C.swell); put("PFFT", C.burst); put("PRESS", C.ironPressure); put("PUSH", C.paperBar); put("LAUNCH", C.launch);
  put("WHISTLE", K.whistle); put("PSWELL", K.swell); put("PBURST", K.burst); put("LID", Sg.lid);
}

// =====================================================================================================================
// THE RULES: the scenes' named times (hook / camp TIMES, battle / explain SFX, VOYAGE_T, ANTHEM_T, callback TIMES) and the
// recorded FX calls -> the sound's event and marker names. RE-CHECK after every scene change.
// =====================================================================================================================
function mapScenes(calls) {
  const by = (id, name) => calls.filter((c) => c.shot === id && c.name === name);
  const opt = (c, i) => (c.args[i] && typeof c.args[i] === "object" && !Array.isArray(c.args[i]) ? c.args[i] : {});
  const pathOf = (c) => c.args.find((a) => a && a.path)?.path;
  const uniq = (xs) => [...new Set(xs.filter((x) => typeof x === "number").map((x) => +x.toFixed(4)))].sort((a, b) => a - b);
  const H = P.HOOK_T, Cp = P.CAMP_T, Bt = P.BATTLE_T, Ex = P.EXPLAIN_T, Vy = P.VOYAGE_T, An = P.ANTHEM_T, Cb = P.CALLBACK_T;
  const C = P.CHART_CUE, K = P.KITCHEN_CUE;
  /** a volley's launches (FX: t0 + spread * hh(i, seed)) and flight times (dur * (0.85 + 0.3 hh(i, seed + 3))) */
  const volleyLaunches = (o) => Array.from({ length: o.n ?? 1 }, (_, i) => ({ t: o.t0 + (o.spread ?? 1) * P.hh(i, o.seed ?? 1), d: (o.dur ?? 2.6) * (0.85 + 0.3 * P.hh(i, (o.seed ?? 1) + 3)) }));

  // ---- 1-2 the hook: the lashing (the last turn, the yank), the ember, the fuse catching, the launch on "lit", the paddy
  hits("cord_lash", [0.0, H.yank - 0.43]);
  put("cord_snap", H.yank);
  put("match_fizz", [H.yank + 0.16, H.fuseCatch]);
  put("fuse_spark", H.fuseCatch);
  put("fuse_burn", [H.fuseCatch, H.launch]);
  const hookPath = [...by(1, "rocket"), ...by(2, "rocket")].map(pathOf).filter(Boolean).sort((a, b) => a.t0 - b.t0)[0];
  put("hook_launch", hookPath ? [hookPath.t0, hookPath.t1] : [H.launch - 0.04, H.launchEnd]);
  put("paddy_land", hookPath ? hookPath.t1 : H.launchEnd);
  put("LIT", H.launch);

  // ---- 3-6 the camp
  put("spyglass", Cp.spyglass);
  put("laugh", [Cp.laugh, W(4, "Fireworks") - 0.02]);
  put("BUBBLE", Cp.bubble); put("bubble_pop", Cp.bubble);
  {
    // the knee-slap loop: k = 0.42 + rate (t - kneeslap); a slap at k % 1 ~ 0.6, until the hard cut
    const ks = [], cut1 = shotT(5)[0];
    for (let n = 0; n < 8; n++) { const t = Cp.kneeslap + (0.6 - 0.42 + n) / 1.55; if (t < cut1 - 0.04) ks.push(t); }
    hits("knee_slap", ks);
  }
  put("pen", [shotT(5)[0], Cp.flick]);
  put("flick", Cp.flick);
  const fz = uniq(by(5, "fuse").map((c) => opt(c, 4).t0));
  if (fz.length) hits("fuses_lit", fz, fz[0], fz[fz.length - 1] + 0.9);
  {
    const v6 = by(6, "volley").map((c) => opt(c, 3)).filter((o) => typeof o.t0 === "number");
    const ls = v6.flatMap(volleyLaunches).map((x) => x.t);
    const zig = by(6, "rocket").map(pathOf).filter((p) => p && (p.kind === "zig" || p.kind === "cork" || p.kind === "loop" || p.kind === "dud")).map((p) => p.t0);
    hits("night_rockets", [...ls, ...zig]);
    if (zig.length) put("night_zig", zig[0]);
  }
  put("flop", [Cp.flopLand, Cp.flopOut]);
  {
    // the teacup: the officer's sip track; the cup goes back down (k -> small) over that key's dur
    let clink;
    for (const c of calls.filter((c) => c.shot === 6 && c.mod === "anim" && c.name === "track")) {
      const keys = Array.isArray(c.args[1]) ? c.args[1] : [];
      if (!keys.some((k) => k && k.a && k.a.pose === "sip")) continue;
      let up = false;
      for (const k of keys) {
        if (!k || !k.a || typeof k.a.k !== "number") continue;
        if (k.a.k >= 0.9) up = true;
        else if (up && k.a.k <= 0.25) { clink = k.t + (k.dur ?? 7) / FPS; break; }
      }
    }
    put("sip", Cp.sip);
    if (clink !== undefined) put("CLINK", clink), put("teacup", clink);
  }

  // ---- 7-10 the battle
  put("cheer", [Bt.cheer, Bt.freeze]);
  put("rocket_one", [Bt.heroLaunch, Bt.heroLand]);
  put("hero_land", Bt.heroLand);
  {
    const v8 = by(8, "volley").map((c) => opt(c, 3)).filter((o) => typeof o.t0 === "number").sort((a, b) => a.t0 - b.t0);
    const fifty = v8.filter((o) => Math.abs(o.t0 - Bt.fifty) < 0.5), hund = v8.filter((o) => Math.abs(o.t0 - Bt.hundreds) < 0.5);
    const span = (vs) => [Math.min(...vs.map((o) => o.t0)), Math.max(...vs.map((o) => o.t0 + (o.spread ?? 1) + (o.dur ?? 2.6)))];
    if (fifty.length) put("rockets_fifty", span(fifty)); else put("rockets_fifty", [Bt.fifty, Bt.fifty + 2.6]);
    if (hund.length) put("rockets_hundreds", span(hund)); else put("rockets_hundreds", [Bt.hundreds, Bt.hundreds + 4.0]);
    put("fifty_spread", Math.max(...fifty.map((o) => o.spread ?? 1), 0.9));
    put("hundreds_spread", Math.max(...hund.map((o) => o.spread ?? 1), 2.2));
  }
  const mz = uniq(by(8, "muzzle").map((c) => c.args[4]));
  if (mz.length) { hits("cannon", mz); put("CANNON", mz[0]); } else { put("cannon", Bt.cannon); put("CANNON", Bt.cannon); }
  {
    const sk = by(8, "rocket").map(pathOf).filter((p) => p && p.kind === "skip").sort((a, b) => a.t0 - b.t0);
    // the two skippers (FX skipPath through customPath keeps kind "skip"): launch, bounces, the pass
    const one = (nm, p, bounces, pass) => {
      const b = (bounces && bounces.length ? bounces : p?.bounces) ?? [];
      if (!p && !b.length) return;
      put(nm, [p ? p.t0 : b[0] - 0.4, p ? p.t1 : b[b.length - 1]]);
      b.forEach((t, i) => put(`${nm}#${i + 1}`, t)); put(`${nm}#n`, b.length);
      if (pass !== undefined) put(`${nm}_pass`, pass);
    };
    one("skip", sk[0], Bt.skip1, Bt.pass1);
    one("skip2", sk[1], Bt.skip2, Bt.pass2);
  }
  hits("tumbril_blast", [Bt.blast1 + 0.07, Bt.blast2 + 0.07]);
  put("BLOW_FX", Bt.blast1);
  put("hat_pop", Bt.hatPop);
  {
    const s9 = shotT(9), v9 = by(9, "volley").map((c) => opt(c, 3)).filter((o) => typeof o.t0 === "number");
    const passes = v9.flatMap(volleyLaunches).map((x) => x.t + x.d * 0.45).filter((t) => t > s9[0] + 0.1 && t < Bt.blast1 - 0.3).sort((a, b) => a - b);
    const pick = []; for (const t of passes) if (!pick.length || t - pick[pick.length - 1] > 0.38) pick.push(t);
    if (pick.length) hits("whizz", pick.slice(0, 5));
  }
  put("kerchief", [Bt.kerchief, P.atwE("handkerchief") + 0.35]);
  put("whiteout", [Bt.whiteout, shotT(11)[0]]);

  // ---- 11-13 the chart, the kitchen, iron (CHART_CUE as explain.ts re-assigned it)
  put("HOLD", Ex.swell); put("PFFT", Ex.burst);
  put("paper_creak", [Ex.swell, Ex.burst]); put("paper_pfft", Ex.burst);
  hits("cooker_whistle", Ex.whistles);
  put("WHISTLE", Ex.whistles[0]);
  {
    const wb = uniq(by(12, "whistle").map((c) => opt(c, 4).burst ?? 0.7));
    put("whistle_dur", wb.length ? wb[0] : 0.5);
  }
  put("PSWELL", K.swell); put("pcooker_creak", [K.swell, Ex.paperCooker]);
  put("PBURST", Ex.paperCooker); put("pcooker_puff", Ex.paperCooker);
  put("PRESS", Ex.ironPressure); put("gauge", [Ex.ironPressure, Ex.ironPressure + 0.55]);
  put("PUSH", Ex.push); put("LAUNCH", Ex.launch);
  put("iron_launch", [Ex.launch - 0.02, shotT(14)[0] + 0.9]);

  // ---- 14a-15 Seringapatam, the sea, Woolwich
  put("LID", Vy.lid); put("crate_lid", Vy.lid);
  hits("hammer", [...Vy.hammer]);
  put("hoist", [Vy.pull, Vy.england + 0.3]);
  put("lift", Vy.lift); put("jewel", Vy.lift + 0.22);
  put("CONGREVE", Vy.name);
  put("stencil", [Vy.stencil0, Vy.stencil1]);
  put("HIMSELF", Vy.himself);

  // ---- 16-17b McHenry, the dawn flag, the stadium
  put("FIRES", An.fires); put("LAWYER", An.lawyer);
  {
    const s16 = shotT(16);
    const arcs = by(16, "rocket").map(pathOf).filter((p) => p && p.kind !== "comet").sort((a, b) => a.t0 - b.t0);
    const hero = arcs.find((p) => Math.abs(p.t0 - An.hero0) < 0.02);
    if (hero) put("hero16", [Math.max(hero.t0, s16[0] - 0.2), hero.t1]);
    const near = arcs.filter((p) => p !== hero && p.t0 > An.fires - 0.45 && p.t0 < An.fires + 0.7).map((p) => p.t0);
    if (near.length) hits("salvo", near);
    // the far launches the lens sees in this shot: the other high rounds + the background salvo (FX: muzzle k, round j at
    // t0 + stagger k + j period + 0.08 hh(17k + j, seed))
    const far = arcs.filter((p) => p !== hero && !near.includes(p.t0) && p.t1 > s16[0] + 0.3).map((p) => Math.max(p.t0, s16[0] + 0.15));
    for (const o of by(16, "salvo").map((c) => opt(c, 3))) {
      const per = o.period ?? 0, st = o.stagger ?? 0.42, rounds = o.rounds ?? (per > 0 ? 40 : 1), nm = Array.isArray(o.from) ? o.from.length : 6;
      for (let k = 0; k < nm; k++) for (let j = 0; j < rounds; j++) {
        const t = o.t0 + st * k + j * per + 0.08 * P.hh(k * 17 + j, o.seed ?? 9);
        if (t >= s16[0] && t < s16[1] - 0.3) far.push(t);
      }
    }
    const pick = []; for (const t of far.sort((a, b) => a - b)) if (!pick.length || t - pick[pick.length - 1] > 0.6) pick.push(t);
    if (pick.length) hits("salvo_far", pick);
    // the air-bursts over the fort: an fxin firework blooms FW_RISE (0.55 s) after its launch time
    const fw = uniq(by(16, "firework").map((c) => c.args[4]).filter((x) => typeof x === "number").map((x) => x + 0.55));
    if (fw.length) hits("airburst", fw);
  }
  put("scribble", [An.writes, An.poem + 0.1]);
  put("SINGS", P.BEATS["17.sings"]);
  {
    // the stadium pyro: the near comets (featured: launch + their red bursts 1.25 s later) and the set-wide pyro (a bed)
    const s17 = shotT(17.5);
    const nearC = by(17.5, "rocket").map(pathOf).filter((p) => p && p.kind === "pyro").map((p) => p.t0);
    if (nearC.length) hits("pyro", uniq(nearC));
    const bed = [];
    for (const o of by(17.5, "pyro").map((c) => opt(c, 3))) {
      const rate = o.rate ?? 2.5, dur = o.dur ?? 1.4;
      for (let i = 0; i < 400; i++) { const t = o.t0 + (i + 0.7 * P.hh(i, o.seed ?? 4)) / rate; if (t > o.t1 || t > s17[1]) break; bed.push(t); bed.push(t + dur); }
    }
    if (bed.length) { const b = uniq(bed); put("pyro_bed", [b[0], s17[1] + 0.3]); put("pyro_bed_density", b.length / Math.max(0.5, s17[1] - b[0])); }
    const comet = by(17.5, "rocket").map((c) => ({ p: pathOf(c), o: opt(c, 4) })).find((x) => x.p && x.o.morph);
    if (comet) { put("morph_rocket", [comet.p.t0, Math.min(comet.p.t1, shotT(18)[0])]); put("COMET_MORPH", comet.o.morph.t0); }
    else { put("morph_rocket", [An.comet0, shotT(18)[0]]); put("COMET_MORPH", An.morph); }
  }

  // ---- 18 the callback: Hyder's pen until he looks up, the trail he looks at
  put("pen2", [shotT(18)[0], Cb.penStops]);
  const r18 = by(18, "rocket").map(pathOf).filter(Boolean).sort((a, b) => a.t0 - b.t0);
  put("far_rocket", [r18.length ? r18[0].t0 : Cb.trailLaunch, P.atIn(21, "firework") - 0.02]);
}

// ---------------- write
const out = path.join(HERE, "events.json");
if (!ARGS.includes("--dry")) fs.writeFileSync(out, JSON.stringify(ev, null, 1) + "\n");
if (ARGS.includes("--dump")) fs.writeFileSync(path.join(HERE, "picture_calls.json"), JSON.stringify(calls, null, 1) + "\n");
for (const [k, v] of Object.entries(ev)) {
  if (k.includes("#")) continue;
  const s = Array.isArray(v) ? `${v[0].toFixed(3)} -> ${v[1].toFixed(3)} s  (f ${(v[0] * FPS).toFixed(1)} -> ${(v[1] * FPS).toFixed(1)})` : `${v.toFixed(3)} s  (f ${(v * FPS).toFixed(1)})`;
  qlog(`${k.padEnd(18)} ${s}`);
}
qlog(`\n${Object.keys(ev).length} entries${ARGS.includes("--dry") ? " (dry run)" : " -> " + out}; picture ${P.TOTAL} frames` +
  (SCENES_WANTED ? `; ${calls.length} distinct staged calls recorded` : "; --locked: staged events NOT read"));
process.exit(0);
