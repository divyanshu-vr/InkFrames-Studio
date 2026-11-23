// Picture -> sound sync for "Birbal's Khichdi": runs the film's OWN code in node (esbuild bundles src/videos/birbal in
// memory; a tiny DOM shim lets the card / canvas modules load; nothing is drawn) and writes, next to this file:
//   events.json       {name: seconds | [start, end], "name#k": hit k, "name#n": hit count} -> timeline.py overrides
//   length.json       {"frames": TOTAL, "fps": 30}  (TOTAL = timing.ts: last word end + TAIL, rounded up)
//   words_canon.json  the CANONICAL script words with the times the picture uses (timing.ts CW: words.json aligned to
//                     script.ts, mishearings fixed: "10" = "ten", "kichdi" = "khichdi", "Birbal ki" split): the sound's
//                     anchors are the same words the scenes anchor to
//   picture_calls.json (--dump) every recorded staging call (debugging the RULES below)
//
// What it reads:
//   1. the shot list: shots.ts SHOTS / XFADE / XKIND -> every boundary as a marker S_<label> (+ its kind), the hard cuts
//      CUT1..CUT3, the matches MATCH1 / MATCH2, the crossfades and the time dissolves
//   2. the scenes' NAMED times: fx_beats T (the spark, the moon, the fading fan, the lids), court_act T7 / T10, MW0 / MW1,
//      TWITCH, courtActs(); court PUSH_END; home HOME_T (v2.4: Birbal at home in 8-9b); hook HOOK_T, argue
//      ARGUE_T, payoff PAYOFF_T, lake LAKE_T
//   3. the STAGED acting: every scene's stage() is run over every frame of its shots with the real camera (story.ts
//      camAt) and its imports of act() (scenes/kit), the cat (animals catCue), the twig (courtyard_cast twigToss /
//      twigFlare), the water gags (lake_fx), dust (fxin dustPuff), the wader and the shiver gusts (lake_act shudders)
//      REWRITTEN to recorders. Footsteps come from the walk phases, fan strokes / knee slaps / the stirring from the
//      pose cycles (k), chattering teeth from Act.shiver exactly as anim.ts chatterVis draws the jaw.
// RE-CHECK THE RULES after every scene change (`--dump` writes picture_calls.json with everything captured).
// Run from the project root after any picture change, then re-run mix.py + qa_audio.py:
//   node shorts/birbal/audio/picture_sync.mjs            (writes events.json, length.json, words_canon.json)
//   node shorts/birbal/audio/picture_sync.mjs --dry      (print only)
//   node shorts/birbal/audio/picture_sync.mjs --dump     (+ picture_calls.json)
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
    if (p === "then") return undefined;
    if (p === "canvas") return el("canvas");
    if (p === "data") return new Uint8ClampedArray(16);
    if (["width", "height", "actualBoundingBoxAscent", "actualBoundingBoxDescent", "length"].includes(p)) return 10;
    return ctx;
  },
  apply: () => ctx, construct: () => ctx, set: () => true,
});
function el(tag) {
  const base = { tagName: String(tag || "div").toUpperCase(), nodeName: String(tag || "div").toUpperCase(), width: 2, height: 2, style: {}, childNodes: [], getContext: () => ctx, toDataURL: () => "", addEventListener() {}, removeEventListener() {}, appendChild() {} };
  return new Proxy(base, { get: (t, p) => (p in t ? t[p] : typeof p === "symbol" || p === "then" ? undefined : () => undefined), set: (t, p, v) => { t[p] = v; return true; } });
}
const doc = { createElement: (t) => el(t), createElementNS: (_n, t) => el(t), body: el("body"), documentElement: el("html"), head: el("head") };
globalThis.document = new Proxy(doc, { get: (t, p) => (p in t ? t[p] : typeof p === "symbol" || p === "then" ? undefined : () => undefined) });
globalThis.window = globalThis;
globalThis.OffscreenCanvas = class { constructor(w, h) { this.width = w; this.height = h; } getContext() { return ctx; } };
globalThis.Image = class { constructor() { this.width = 2; this.height = 2; } };
globalThis.ImageData = class { constructor(w, h) { this.width = w; this.height = h; this.data = new Uint8ClampedArray(4 * w * h); } };
globalThis.HTMLElement = class {};
globalThis.HTMLCanvasElement = class {};
globalThis.requestAnimationFrame = (f) => setTimeout(f, 16);
globalThis.addEventListener = () => {};
globalThis.removeEventListener = () => {};
globalThis.matchMedia = () => ({ matches: false, addListener() {}, removeListener() {}, addEventListener() {}, removeEventListener() {} });
globalThis.devicePixelRatio = 1;
globalThis.location = { href: "http://localhost/", search: "", hash: "", pathname: "/" };
globalThis.getComputedStyle = () => new Proxy({}, { get: () => "" });
const qlog = console.log;
const WARNS = [];
console.warn = (...a) => { const s = String(a[0]); if (!s.includes("getInputProps") && !s.includes("THREE.")) WARNS.push(s); };
console.log = (...a) => { const s = String(a[0]); if (!s.includes("getInputProps") && !s.includes("To hide this") && !s.includes("typeof window")) qlog(...a); };

// ---------------- the recorder (global, so the rewritten modules reach it without an import)
const REC = { on: false, t: 0, f: 0, shot: 0, calls: [], loads: [] };
globalThis.__REC = REC;
const isStage = (x) => x && typeof x === "object" && Array.isArray(x.places) && Array.isArray(x.fx);
const isVec = (x) => x && typeof x === "object" && typeof x.x === "number" && typeof x.y === "number" && typeof x.z === "number" && !Array.isArray(x);
/** a timing-relevant snapshot of an argument: numbers, short arrays, option objects (shallow), who -> {id, i} */
const snap = (x, depth = 0) => {
  if (typeof x === "number") return +x.toFixed(4);
  if (typeof x === "string" || typeof x === "boolean" || x == null) return x;
  if (typeof x === "function") return "fn";
  if (isStage(x)) return "Stage";
  if (isVec(x)) return "Vec";
  if (Array.isArray(x)) return depth > 2 ? "arr" : x.slice(0, 16).map((y) => snap(y, depth + 1));
  if (typeof x === "object") {
    if (depth > 2) return "obj";
    if (x.pos && x.right) return "Cam";
    const o = {};
    for (const [k, v] of Object.entries(x)) {
      if (k === "who") { o[k] = v ? { id: v.id, i: v.i } : null; continue; }
      if (k === "o" || k === "fo" || k === "so" || k === "draw") continue;
      o[k] = snap(v, depth + 1);
    }
    return o;
  }
  return String(x);
};
REC.wrap = (mod, name, fn) => (typeof fn !== "function" ? fn : (...args) => {
  if (REC.on) REC.calls.push({ shot: REC.shot, f: REC.f, t: REC.t, mod, name, args: args.map((a) => snap(a)) });
  return fn(...args);
});
/** record the RESULT of a call, at load time too (module-level beat tables) */
REC.wrapRes = (mod, name, fn) => (typeof fn !== "function" ? fn : (...args) => {
  const r = fn(...args);
  REC.loads.push({ mod, name, args: args.map((a) => snap(a)), res: snap(r) });
  return r;
});

// ---------------- bundle the engine with the staging modules' imports rewritten to recorders
const ROOT = process.cwd();
const req = createRequire(path.join(ROOT, "package.json"));
const esbuild = req("esbuild");
const DIR = path.join(ROOT, "src", "videos", "birbal");
if (!fs.existsSync(path.join(DIR, "shots.ts"))) { console.error("picture_sync: run from the project root (src/videos/birbal/shots.ts not found)"); process.exit(2); }
const REWRITE_RE = /(scenes[\\/][a-z_]+\.ts|sets[\\/]lake_wader\.ts)$/;
/** import source -> module tag; REC_NAMES: which imported names are recorded (calls); RES_NAMES: results recorded */
const WATCH = { "./kit": "kit", "../scenes/kit": "kit", "../animals": "animals", "./courtyard_cast": "cy", "./lake_fx": "lakefx",
  "../fxin": "fxin", "./lake_act": "lakeact", "../sets/lake_wader": "wader" };
const REC_NAMES = { kit: new Set(["act"]), animals: new Set(["catCue"]), cy: new Set(["twigToss", "twigFlare"]),
  lakefx: new Set(["dipSplash", "drips", "wadeRings"]), fxin: new Set(["dustPuff"]), lakeact: new Set([]), wader: new Set(["wader"]) };
const RES_NAMES = { lakeact: new Set(["shudders"]) };
const rewrite = (src) => src.replace(/import\s*\{([^}]*)\}\s*from\s*"([^"]+)";/g, (whole, names, from) => {
  const mod = WATCH[from];
  if (!mod) return whole;
  const items = names.split(",").map((s) => s.trim()).filter(Boolean).map((s) => {
    if (s.startsWith("type ")) return { type: true, s };
    const m = /^(\w+)(?:\s+as\s+(\w+))?$/.exec(s);
    return m ? { name: m[1], local: m[2] || m[1] } : { type: true, s };
  });
  const recd = (i) => !i.type && ((REC_NAMES[mod] && REC_NAMES[mod].has(i.name)) || (RES_NAMES[mod] && RES_NAMES[mod].has(i.name)));
  const keep = items.filter((i) => !recd(i)), wrap = items.filter(recd);
  if (!wrap.length) return whole;
  const imp = [...keep.map((i) => i.s ?? (i.local !== i.name ? `${i.name} as ${i.local}` : i.name)), ...wrap.map((i) => `${i.name} as __o_${i.local}`)];
  return `import { ${imp.join(", ")} } from "${from}";\n` +
    wrap.map((i) => `const ${i.local} = globalThis.__REC.${RES_NAMES[mod] && RES_NAMES[mod].has(i.name) ? "wrapRes" : "wrap"}("${mod}", "${i.name}", __o_${i.local});`).join("\n") + "\n";
});
const plugin = { name: "rec", setup(b) {
  b.onLoad({ filter: /\.ts$/ }, (a) => {
    if (!REWRITE_RE.test(a.path)) return undefined;
    return { contents: rewrite(fs.readFileSync(a.path, "utf-8")), loader: "ts" };
  });
} };
const entry = [
  `export { SHOTS, XFADE, XKIND, CUTS, BEATS, JOIN, MATCHES, shotByLabel } from "./shots";`,
  `export { TOTAL, FPS, CW, TAIL, hh } from "./timing";`,
  `export { SCENES, sceneOf } from "./scenes/index";`,
  `export { camAt } from "./story";`,
  `export * as THREE from "three";`,
  // the scenes' own named times for SOUND
  `export { T as FX_T } from "./fx_beats";`,
  `export { T7, T10, MW0, MW1, TWITCH, courtActs } from "./scenes/court_act";`,
  `export { PUSH_END, HOLD_RATES } from "./scenes/court";`,
  `export { HOME_T } from "./scenes/home";`,
  `export { HOOK_T } from "./scenes/hook";`,
  `export { ARGUE_T } from "./scenes/argue";`,
  `export { PAYOFF_T } from "./scenes/payoff";`,
  `export { LAKE_T } from "./scenes/lake";`,
].join("\n");
const r = await esbuild.build({ stdin: { contents: entry, resolveDir: DIR, loader: "ts", sourcefile: "sound-sync-entry.ts" }, bundle: true, platform: "node", format: "esm",
  write: false, logLevel: "error", plugins: [plugin], loader: { ".json": "json", ".png": "dataurl", ".jpg": "dataurl", ".glb": "dataurl", ".ttf": "dataurl" } });
const tmp = path.join(os.tmpdir(), `birbal_picture_sync_${process.pid}.mjs`);
fs.writeFileSync(tmp, r.outputFiles[0].text);
const P = await import(pathToFileURL(tmp).href);
fs.unlinkSync(tmp);
const FPS = P.FPS;
const sec = (f) => f / FPS;

const ev = {};
const put = (k, v) => {
  if (v === undefined || (typeof v === "number" && !isFinite(v)) || (Array.isArray(v) && v.some((x) => !isFinite(x)))) { console.error(`picture_sync: ${k} undefined`); return; }
  ev[k] = Array.isArray(v) ? v.map((x) => +(+x).toFixed(4)) : +(+v).toFixed(4);
};
/** a multi-hit event: "name" = [first hit, end?], "name#k" = each hit, "name#n" = the count */
const hits = (k, ts, end) => {
  ts = ts.filter((x) => typeof x === "number" && isFinite(x)).sort((a, b) => a - b);
  if (!ts.length) { console.error(`picture_sync: ${k} has no hits`); return; }
  put(k, end !== undefined ? [ts[0], end] : ts[0]);
  ts.forEach((t, i) => put(`${k}#${i + 1}`, t));
  put(`${k}#n`, ts.length);
};
/** the stereo position (-1 left .. +1 right) of a world point in shot `id` at frame f (real camera) */
const panOf = (id, f, p) => {
  const c = P.camAt(id, f), d = [c.look[0] - c.pos[0], c.look[1] - c.pos[1], c.look[2] - c.pos[2]];
  const L = Math.hypot(...d), dn = d.map((x) => x / L), right = [-dn[2], 0, dn[0]], rl = Math.hypot(right[0], right[2]) || 1;
  const v = [p[0] - c.pos[0], p[1] - c.pos[1], p[2] - c.pos[2]], fwd = v[0] * dn[0] + v[1] * dn[1] + v[2] * dn[2];
  const x = (v[0] * right[0] + v[2] * right[2]) / rl, halfW = Math.max(0.1, fwd) * Math.tan((c.fov * Math.PI) / 360) * (9 / 16);
  return +Math.max(-1, Math.min(1, x / halfW)).toFixed(2);
};

// ---------------- 1. the shot list: every boundary, in film order
const SH = P.SHOTS;
const KIND = (s, i) => (i === 0 ? "start" : P.XKIND[s.id] ?? (P.JOIN.includes(s.id) ? "join" : "cut"));
let nCut = 0, nMatch = 0;
const boundaries = [];
SH.forEach((s, i) => {
  const k = KIND(s, i);
  put(`S_${s.label}`, sec(s.a));
  if (i === 0) return;
  boundaries.push({ label: s.label, id: s.id, f: s.a, kind: k, x: P.XFADE[s.id] ?? 0 });
  if (k === "cut") put(`CUT${++nCut}`, sec(s.a));
  if (k === "match") put(`MATCH${++nMatch}`, sec(s.a));
});
put("END_PICTURE", sec(P.TOTAL));

// ---------------- 2. the scenes' named times
const B = P.BEATS, T = P.FX_T;
for (const [k, v] of Object.entries(T)) put(`fx_${k}`, v);
for (const [grp, obj] of [["hook", P.HOOK_T], ["argue", P.ARGUE_T], ["payoff", P.PAYOFF_T], ["lake", P.LAKE_T], ["home", P.HOME_T]])
  for (const [k, v] of Object.entries(obj)) if (typeof v === "number") put(`${grp}_${k}`, k === "PUSH_START" ? sec(v) : v);
put("court_MW0", P.MW0); put("court_MW1", P.MW1);
put("court_PUSH_END", sec(P.PUSH_END));
hits("twitch", [...P.TWITCH]);

// ---------------- 3. the staged acting: every frame of every shot, real camera
const THREE = P.THREE;
for (const shot of SH) {
  const sc = P.sceneOf(shot.id);
  if (!sc) { console.error(`picture_sync: no scene stages shot ${shot.label}`); continue; }
  for (let f = shot.a; f < shot.b; f++) {
    const c = P.camAt(shot.id, f), d = new THREE.Vector3(c.look[0] - c.pos[0], c.look[1] - c.pos[1], c.look[2] - c.pos[2]).normalize();
    const cam = { pos: new THREE.Vector3(...c.pos), right: new THREE.Vector3(-d.z, 0, d.x).normalize(), sun: new THREE.Vector3(0, 1, 0) };
    const out = { places: [], fx: [], glows: [] };
    REC.on = true; REC.t = f / FPS; REC.f = f; REC.shot = shot.id;
    try { sc.stage(shot, f / FPS, f, cam, out); } catch (e) { if (f === shot.a) console.error(`picture_sync: shot ${shot.label} stage() threw: ${e.message}`); }
    REC.on = false;
  }
}
const calls = REC.calls;

// =====================================================================================================================
// THE RULES: recorded acting -> the sound's event names. RE-CHECK after every scene change.
// =====================================================================================================================
const W = (line, w, occ = 1) => { const ws = P.CW.filter((c) => c.line === line), k = w.toLowerCase().replace(/[^a-z0-9'-]/g, ""); let n = 0; for (const c of ws) if (c.text.toLowerCase().replace(/[^a-z0-9'-]/g, "") === k && ++n === occ) return c; return null; };
const wS = (line, w, occ = 1) => W(line, w, occ)?.s, wE = (line, w, occ = 1) => W(line, w, occ)?.e;
const shotL = (label) => SH.find((s) => s.label === label);
const inShot = (label, t) => { const s = shotL(label); return t >= sec(s.a) && t < sec(s.b); };
/** every act() of a character (by who.id) in the given shots: [{t, f, shot, a, p}] */
const acts = (id, labels) => calls.filter((c) => c.name === "act" && c.args[3]?.who?.id === id && (!labels || labels.some((l) => shotL(l).id === c.shot)))
  .map((c) => ({ t: c.t, f: c.f, shot: c.shot, a: c.args[3].a ?? {}, p: c.args[3].p, i: c.args[3].who.i, idle: c.args[3].idle }));
const byName = (name, labels) => calls.filter((c) => c.name === name && (!labels || labels.some((l) => shotL(l).id === c.shot)));
const frac = (x) => x - Math.floor(x);
/** the times a running cycle k crosses phase `at` (fan stroke flap 0.0 -> 0.32, knee slap 0.62, stir 0) */
const cycleHits = (rows, at, test = () => true) => {
  const out = [];
  for (let j = 1; j < rows.length; j++) {
    const a = rows[j - 1], b = rows[j];
    if (b.f !== a.f + 1 || !test(a.a) || !test(b.a)) continue;
    const ka = a.a.k, kb = b.a.k;
    if (typeof ka !== "number" || typeof kb !== "number" || Math.abs(kb - ka) < 1e-6) continue;
    const lo = Math.min(ka, kb), hi = Math.max(ka, kb);
    for (let n = Math.ceil(lo - at); n + at <= hi; n++) { const x = n + at; if (x > lo && x <= hi) out.push(a.t + ((x - ka) / (kb - ka)) / FPS); }
  }
  return out;
};
/** footfalls from a walk phase (cycles of two steps): a step at every half cycle */
const stepHits = (rows, key = "phase", test = () => true) => {
  const out = [];
  for (let j = 1; j < rows.length; j++) {
    const a = rows[j - 1], b = rows[j];
    if (b.f !== a.f + 1 || !test(a.a) || !test(b.a)) continue;
    const pa = a.a[key], pb = b.a[key];
    if (typeof pa !== "number" || typeof pb !== "number" || pb <= pa) continue;
    for (let n = Math.ceil(pa * 2); n / 2 <= pb; n++) { const x = n / 2; if (x > pa && x <= pb) out.push(a.t + ((x - pa) / (pb - pa)) / FPS); }
  }
  return out;
};
/** the first time a predicate on the act turns true (with a row) */
const first = (rows, pred) => rows.find((r) => pred(r.a));
/** anim.ts chatterVis, replayed: the jaw clap (shut on the first of each 4-frame cycle) while shiver > 0.3, not talking,
 *  outside the burst gaps; only hero-tier cards chatter */
const hhJ = (i, s = 0) => { const v = Math.sin(i * 127.1 + s * 311.7) * 43758.5453; return v - Math.floor(v); };
const chatterClacks = (rows) => {
  const out = [];
  for (const r of rows) {
    if (r.idle === "extra") continue;
    const k = r.a.shiver ?? 0, tl = r.t;
    if (k <= 0.3 || r.a.talk || Math.sin(2 * Math.PI * (tl * 0.37 + hhJ(r.i, 67))) < -0.6) continue;
    if ((Math.round(tl * FPS) + Math.floor(hhJ(r.i, 68) * 4)) % 4 === 0) out.push([r.t, +Math.min(1, k).toFixed(2)]);
  }
  return out;
};
const ff = (x) => +x.toFixed(4);

// ---- 1 HOOK: the twig, the cat, the chin
{
  const toss = byName("twigToss", ["1"]).map((c) => c.args[2]).filter((x) => typeof x === "number");
  const flare = byName("twigFlare", ["1"]).map((c) => c.args[3]).filter((x) => typeof x === "number");
  put("twig1_toss", toss.length ? toss[0] : P.HOOK_T.twig);
  put("twig1_land", flare.length ? flare[0] : P.HOOK_T.twig + 0.18);
  put("chin1", P.HOOK_T.chin);
  // the cat's tail flick on "ten" and the ear twitch on "waited" (catCue flick / twitch peaks)
  const cats = byName("catCue", ["1"]).map((c) => ({ t: c.t, flick: c.args[2]?.flick ?? 0, twitch: c.args[2]?.twitch ?? 0 }));
  const pk = (key) => { const m = cats.reduce((b, x) => (x[key] > (b?.[key] ?? 0.2) ? x : b), null); return m ? m.t : undefined; };
  if (pk("flick") !== undefined) put("cat_flick1", pk("flick"));
  put("pot_in", B["1.ten"] - 0.1);
  const bir = acts("birbal", ["1"]);
  const drum = cycleHits(bir, 0.0, (a) => a.pose === "chin").filter((t) => t > P.HOOK_T.chin + 0.25);
  if (drum.length) hits("drum1", drum);
}

// ---- 2-6 THE LAKE
{
  const L = P.LAKE_T;
  // the casket lands (dust on the stand) and the bare pole drops (dust on the sand): fxin dustPuff t0s
  const dust = [...new Set(byName("dustPuff", ["2", "3"]).map((c) => c.args[4]).filter((x) => typeof x === "number").map(ff))].sort((a, b) => a - b);
  put("casket_lower", [L.CK_TOUCH - 0.62, L.CK_TOUCH]);
  put("casket_land", dust[0] ?? L.CK_TOUCH);
  put("pole_drop", dust[1] !== undefined ? dust[1] + 0.02 : L.CK_TOUCH + 0.82);
  put("lid_lift3", T.lid3);
  put("crowd_step", L.STEP_BACK);
  // the emperor: down off the platform to the ghat, the step down, the stoop, the dip, the yelp, back up
  const emp = acts("akbar", ["2", "3", "4a"]);
  const walk = stepHits(emp, "phase", (a) => a.mode === "stroll").filter((t) => t < L.T_STEP);
  if (walk.length) hits("emp_walk3", walk);
  hits("emp_stepdown", [L.T_STEP, L.T_STEP + 0.23]);
  put("dip_touch", L.T_TOUCH); put("yelp", L.T_YELP); put("plume_yelp", L.T_YELP);
  hits("emp_stepback", [L.T_BACK, L.T_BACK + 0.23]);
  const dip = byName("dipSplash", ["3"]).map((c) => c.args[4]).filter((x) => typeof x === "number");
  if (dip.length) put("dip_touch", dip[0]);
  // the poor man: the breath, the shawl, the wade (walk phase in the water)
  put("pm_breath", L.PM_BREATH); put("pm_shawl", L.PM_SHAWL);
  const pm = acts("poorMan", ["3", "4a"]).concat(acts("poorMan@water", ["3", "4a"]));
  const pmw = calls.filter((c) => c.name === "act" && /poor/i.test(c.args[3]?.who?.id ?? "") && [3, 4.1].includes(c.shot)).map((c) => ({ t: c.t, f: c.f, a: c.args[3].a ?? {} }));
  const wade = stepHits(pmw.sort((a, b) => a.f - b.f), "phase").filter((t) => t >= L.PM_D0 - 0.1 && t <= L.PM_D1 + 0.1);
  if (wade.length) hits("wade", wade, L.PM_D1);
  void pm;
  // NIGHT: the man's chattering teeth (his act through the wader: who.id poorMan...), the dozing guard wakes on "How?"
  const man = calls.filter((c) => c.name === "act" && /poor/i.test(c.args[3]?.who?.id ?? "") && [4.2, 4.3, 5].includes(c.shot))
    .map((c) => ({ t: c.t, f: c.f, a: c.args[3].a ?? {}, i: c.args[3].who.i, idle: c.args[3].idle })).sort((a, b) => a.f - b.f);
  const cl = chatterClacks(man);
  if (cl.length) hits("teeth_night", cl.map((x) => x[0]));
  put("guard_wakes", B["5"] - 0.02);
  // 6 sunrise: the flick and the lid's CLACK on "No"
  // the lid starts falling at FX.T.shut6 and hits closed 3 frames later (lake.ts lid6: u = (t - shut6) / (3 / 30)); it
  // bounces up and lands again at u = 3.5 (0.25 s later)
  put("emp_flick6", L.T_FLICK); put("lid_shut6", T.shut6 + 3 / FPS);
  const pm6 = calls.filter((c) => c.name === "drips" && c.shot === 6);
  if (pm6.length) put("drips6", [sec(shotL("6").a), sec(shotL("6").b)]);
}

// ---- 7 + 10 THE COURT (v2.4: no kneel, mime, bubble or faint for the messenger; 8-9b are Birbal at home)
{
  put("bonfire1", [sec(shotL("4b").a) - 0.3, sec(shotL("6").a) + 0.3]);
  // the messenger (7 only): in at a run (MW0 -> MW1), panting, the salute; his steps from the walk phase
  const m = calls.filter((c) => c.name === "act" && c.args[3]?.who?.id === "messenger" && c.shot === 7)
    .map((c) => ({ t: c.t, f: c.f, a: c.args[3].a ?? {} })).sort((a, b) => a.f - b.f);
  const run = stepHits(m, "phase").filter((t) => t >= P.MW0 - 0.05 && t <= P.MW1 + 0.02);
  if (run.length) hits("mess_run", run, P.MW1);
  const sal = first(m, (a) => a.sideArm === "salute");
  put("mess_stop", P.MW1); put("mess_salute", sal ? sal.t : P.MW1 + 0.06);
  // he pants from his entrance until the crossfade to home (the court's last frame)
  put("mess_pant", [P.MW0, sec(shotL("8").a) + 0.15]);
  put("murmur7", [P.T7.next + 0.1, sec(shotL("8").a) + 0.2]);
  // 10: the emperor's drumming fingers (pose chin, its k cycle)
  const ce = [];
  for (let f = shotL("10").a; f < shotL("10").b; f++) { const t = f / FPS, a = P.courtActs("C", t).emperor; ce.push({ t, f, a }); }
  const drum = cycleHits(ce, 0.0, (a) => a.pose === "chin");
  if (drum.length) hits("drum_court", drum);
  // 10: the rivals mime the stirring, then LAUGH with a thigh slapped (pose kneeslap: the slap at k % 1 = 0.62); the
  // laughing stops dead when the emperor stands on "dal"
  const slaps = [];
  for (let i = 1; i <= 6; i++) slaps.push(...cycleHits(acts(`courtier${i}`, ["10"]), 0.62, (a) => a.pose === "kneeslap"));
  const sl = [...new Set(slaps.map(ff))].sort((a, b) => a - b).filter((t) => t < P.T10.dal);
  if (sl.length) hits("rival_slaps", sl);
  put("giggle", [P.T10.court - 0.05, P.T10.dal + 0.08]);
  put("laugh10", P.T10.india);
  put("emp_stand", P.T10.dal); put("plume_dal", P.T10.dal + 0.03);
}

// ---- 8, 9a, 9b BIRBAL AT HOME (v2.4, scenes/home.ts): the twig on "cooked", the lazy fan at noon, sunset
{
  const H = P.HOME_T;
  const toss = byName("twigToss", ["8"]).map((c) => c.args[2]).filter((x) => typeof x === "number");
  const flare = byName("twigFlare", ["8"]).map((c) => c.args[3]).filter((x) => typeof x === "number");
  put("twig8_toss", toss.length ? toss[0] : H.twig); put("twig8_land", flare.length ? flare[0] : H.twig + 0.26);
  const fan = cycleHits(acts("birbal", ["9a"]), 0.16, (a) => a.pose === "fan");
  if (fan.length) hits("fan9a", fan);
  put("sweat9a", H.sweat);
  put("home_noon", H.noon); put("home_sunset", H.sunset);
}

// ---- 11-15 THE ARGUMENT
{
  const A = P.ARGUE_T;
  const emp = calls.filter((c) => c.name === "act" && c.args[3]?.who?.id === "akbar" && c.shot === 11).map((c) => ({ t: c.t, f: c.f, a: c.args[3].a ?? {} })).sort((a, b) => a.f - b.f);
  // the march: the profile walk phase wraps 0..1 (argue.ts ph % 1): unwrap it
  let off = 0, prev = null;
  const un = emp.map((r) => { const ph = r.a.phase; if (typeof ph !== "number") return r; if (prev !== null && ph < prev - 0.5) off += 1; prev = ph; return { ...r, a: { ...r.a, phase: ph + off } }; });
  const march = stepHits(un, "phase", (a) => a.sideMode === "walk").filter((t) => t <= A.stop + 0.02);
  if (march.length) hits("march", march, A.stop);
  put("march_stop", A.stop);
  put("reveal11", B["11.this"]);
  // the cat's one "mrrp" comes with its offended look, but never on top of the word "cat?" (just after it)
  put("cat_look", A.catLook); put("mrrp", Math.max(A.catLook + 0.06, wE(12, "cat?") ?? 0));
  // 13: Birbal's twig and three fan strokes (the fan's flap = pose "fan", k crossing 0.0 -> the 0.32 flap)
  const toss = byName("twigToss", ["13"]).map((c) => c.args[2]).filter((x) => typeof x === "number");
  const flare = byName("twigFlare", ["13"]).map((c) => c.args[3]).filter((x) => typeof x === "number");
  put("twig13_toss", toss.length ? toss[0] : A.twig); put("twig13_land", flare.length ? flare[0] : A.twig + 0.3);
  const bir = acts("birbal", ["11", "12", "13", "14", "15"]);
  const fanAll = cycleHits(bir, 0.16, (a) => a.pose === "fan");
  const fan3 = fanAll.filter((t) => t >= A.fan3 - 0.1 && t < A.fan3 + 1.1);
  if (fan3.length) hits("fan3", fan3);
  const fanSlow = fanAll.filter((t) => !(t >= A.fan3 - 0.1 && t < A.fan3 + 1.1));
  if (fanSlow.length) hits("fan_slow", fanSlow);
  put("finger_up", B["13.give"]);
  // 14: the outburst: arms up, the stamp on "never", the plume vibrates
  put("arms_up14", B["14"]); put("stamp14", B["14.never"]); put("plume14", [B["14"], B["14.there"] + 0.45]);
  // 15: the fan points: the fire, the pot, the lamp
  hits("fan_point", [wS(15, "my") ?? B["15.fire"] - 0.2, wS(15, "is") ?? B["15.closer"] - 0.1, wS(15, "than") ?? B["15.lamp"] - 0.3]);
  // the guest's clay cup: sips (sipK up) in 12-14
  const g = acts("poorMan@quilt", ["12", "13", "14", "15"]);
  void g;
}

// ---- 16-17 THE EXPLANATION
{
  put("spark_leaves", T.sparkLeaves); put("spark_dies", T.sparkDies); put("moon_settles", T.moonSettles);
  put("WAIT", wS(16, "wait")); put("WHAT_E", wE(16, "what?") ?? wE(16, "what"));
  put("ray_lean", T.rayLean); put("ray_reach1", T.rayReach1); put("ray_reach2", T.rayReach2); put("ray_reach10", T.rayReach10);
  put("ray_spark0", T.raySpark0); put("ray_spark_dies", T.raySparkDies);
  // guard 1's "phew" as the bundle reaches him (rayReach1), kept off the word "bonfire?" (just after it)
  put("phew", Math.max(T.rayReach1, wE(17, "bonfire?") ?? 0)); put("sigh", T.rayReach2); put("spark_trail", [T.sparkLeaves, T.sparkDies]);
  // guard 1 fans himself (pose fan, side -1): his flutter strokes
  const g1 = acts("lakeGuard1", ["17b"]);
  const fl = cycleHits(g1, 0.16, (a) => a.pose === "fan");
  if (fl.length) hits("fan_flutter", fl);
  // the man (16, 17a) and guard 3 (17b): chattering teeth
  const man = calls.filter((c) => c.name === "act" && /poor/i.test(c.args[3]?.who?.id ?? "") && [16, 17.1, 17.2].includes(c.shot))
    .map((c) => ({ t: c.t, f: c.f, a: c.args[3].a ?? {}, i: c.args[3].who.i, idle: c.args[3].idle })).sort((a, b) => a.f - b.f);
  const g3 = acts("lakeGuard3", ["17b"]).map((r) => ({ ...r }));
  const cl = [...chatterClacks(man), ...chatterClacks(g3)].sort((a, b) => a[0] - b[0]);
  if (cl.length) hits("teeth_explain", cl.map((x) => x[0]));
}

// ---- 18-19 THE PAYOFF
{
  const Pf = P.PAYOFF_T;
  put("look_pot", wS(18, "looks")); put("eyes_drop", Pf.drop); put("eyes_wide", Pf.wide); put("plume_wide", Pf.wide - 2 / FPS); put("laugh", [Pf.laugh - 2 / FPS, T.lid18]);
  const emp = acts("akbar", ["18b"]);
  const slaps = cycleHits(emp, 0.62, (a) => a.pose === "kneeslap");
  if (slaps.length) hits("knee_slap", slaps);
  put("lid_lift18", T.lid18); put("give", Pf.give); put("take", Pf.take); put("grin", Pf.grin);
  // the slurp: the glass reaches his lips 0.35 s after the sip key (7 f + the 12 f lift)
  put("sip19", Pf.sip + 0.35); put("look_up", Pf.look);
  const ow = acts("owner", ["19b"]);
  const taps = cycleHits(ow, 0.5, (a) => a.pose === "tap");
  if (taps.length) hits("foot_tap", taps);
  const con = acts("contractor", ["19b"]);
  const cf = cycleHits(con, 0.16, (a) => a.pose === "fan");
  if (cf.length) hits("fan_today", cf);
}

// ---------------- write
const dry = ARGS.includes("--dry");
if (!dry) {
  fs.writeFileSync(path.join(HERE, "events.json"), JSON.stringify(ev, null, 1) + "\n");
  fs.writeFileSync(path.join(HERE, "length.json"), JSON.stringify({ frames: P.TOTAL, fps: FPS }) + "\n");
  fs.writeFileSync(path.join(HERE, "words_canon.json"), JSON.stringify(P.CW.map((c) => ({ w: c.text, s: +c.s.toFixed(4), e: +c.e.toFixed(4), line: c.line, how: c.how })), null, 0) + "\n");
  fs.writeFileSync(path.join(HERE, "boundaries.json"), JSON.stringify(boundaries, null, 1) + "\n");
}
if (ARGS.includes("--dump")) {
  fs.writeFileSync(path.join(HERE, "picture_calls.json"), JSON.stringify({ calls: calls.slice(0, 200000), loads: REC.loads }) + "\n");
}
for (const [k, v] of Object.entries(ev)) {
  if (k.includes("#")) continue;
  const s = Array.isArray(v) ? `${v[0].toFixed(3)} -> ${v[1].toFixed(3)} s  (f ${(v[0] * FPS).toFixed(1)} -> ${(v[1] * FPS).toFixed(1)})` : `${v.toFixed(3)} s  (f ${(v * FPS).toFixed(1)})`;
  const n = ev[`${k}#n`];
  qlog(`${k.padEnd(18)} ${s}${n ? `  x${n}` : ""}`);
}
qlog(`\nboundaries: ${boundaries.map((b) => `${b.label}@${b.f}:${b.kind}`).join(" ")}`);
const uniqW = [...new Set(WARNS)];
if (uniqW.length) qlog(`\n${uniqW.length} engine warnings (first 8):\n  ` + uniqW.slice(0, 8).join("\n  "));
qlog(`\n${Object.keys(ev).length} entries${dry ? " (dry run)" : " -> " + path.join(HERE, "events.json")}; picture ${P.TOTAL} frames; ${calls.length} staged calls recorded`);
void panOf;
process.exit(0);
