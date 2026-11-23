// Picture -> sound sync for "The Sultan Who Minted His Own Problem": runs the film's OWN scene code in node (esbuild
// bundles src/videos/tughlaq/scenes/*.ts in memory, a tiny DOM shim lets the card / canvas modules load, and each
// scene's private timing constants are exposed with an appended export), computes the exact time of every sound event
// and music marker from it, and writes shorts/tughlaq/audio/events.json (seconds; [start, end] for spans; "name#k" for
// the hits of multi-hit events). Run from the project root after any picture change, then re-run mix.py + qa_audio.py:
//   node shorts/tughlaq/audio/picture_sync.mjs            (writes events.json, prints a table)
//   node shorts/tughlaq/audio/picture_sync.mjs --dry      (prints only)
import fs from "node:fs";
import path from "node:path";
import { pathToFileURL, fileURLToPath } from "node:url";
import { createRequire } from "node:module";
import os from "node:os";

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
const quiet = console.warn;
console.warn = (...a) => { if (!String(a[0]).includes("getInputProps")) quiet(...a); };
const qlog = console.log;
console.log = (...a) => { if (!String(a[0]).includes("getInputProps") && !String(a[0]).includes("To hide this") && !String(a[0]).includes("typeof window")) qlog(...a); };

// ---------------- bundle the scenes with their timing constants exposed
const ROOT = process.cwd();
const req = createRequire(path.join(ROOT, "package.json"));
const esbuild = req("esbuild");
const DIR = path.join(ROOT, "src", "videos", "tughlaq");
const EXPOSE = {
  court: "S1, S2, P_MINT, T_CATCH, T_JUG, T_COINUP, T_SILVER1, T_L1E, F_REV, T_RUN, T_MOTH0, T_MOTH1, T_NOSE, T_SO, T_SLAM, T_BOUNCE1, T_BCATCH, T_DFLICK, T_DREL, T_LAND, T_DEND, T_BOOM1, T_BOOM2, T_SILVER3, T_NOW, T_TOSS, T_TCATCH, T_MAKE4, T_POTS, T_FLIPBACK, T_SCATCH, F_WIPE, T_DOESNT, T_REL, DECREE, laid, pathAt",
  village: "T_APEX, T_SMACK, T_GETS, T_VERY, T_POUR0, T_POUR1, F_HORSE, T_HAND, T_WITH7, F_ROOF, T_JUG0, T_L7E, T_SULTANS, T_FROM, T_FAKESE, T_GOLD_LAND, T_POURA0, T_AVAL, T_POP, F_SNAP, T_DIG, T_CRADLE, T_HIS9, T_NEAR, T_AWAY, F_EYE, BEAT0, BEAT",
  classroom: "SPIN_A, T_SLAP, T_ANY, F_BACK, BACK_DUR, T_PULL, T_BELL, F_FLY, F_FLY_DUR, T_CLASS, T_SCISS, T_END",
  fort: "W, R0, R1, BONKS, FAINT_T, F_DOWN, F_BACK, F_D1, F_AIR, F_FLY, FLY_DUR, F_D2, F_RISE, RISE_DUR, F_DIVE, DIVE_DUR, TIP0, TIP_DUR",
  pocket: "T_OUT, T_PICK, T_SLAP, T_TAKE, T_SWEEP, T_POCKET, T_WORKS, T_EXACTLY, T_HIS, T_METAL, B1, B1_DUR, B2, B2_DUR, T_DEFL, T_TW2, FLICK",
  punch: "T_CATCH, T_UP, TING, BOING, STING, F_SIGH",
};
const plugin = { name: "expose", setup(b) {
  b.onLoad({ filter: /\.ts$/ }, (a) => {
    const m = /scenes.(court|village|classroom|fort|pocket|punch)\.ts$/.exec(a.path);
    if (!m) return undefined;
    return { contents: fs.readFileSync(a.path, "utf-8") + `\nexport const __X = { ${EXPOSE[m[1]]} };\n`, loader: "ts" };
  });
} };
const entry = Object.keys(EXPOSE).map((k) => `export { __X as ${k} } from "./scenes/${k}";`).join("\n") +
  `\nexport { SHOTS, XFADE, CUTS } from "./shots"; export { TOTAL, FPS } from "./timing"; export { gateOpen } from "./sets/fort";`;
const r = await esbuild.build({ stdin: { contents: entry, resolveDir: DIR, loader: "ts" }, bundle: true, platform: "node", format: "esm",
  write: false, logLevel: "error", plugins: [plugin], loader: { ".json": "json", ".png": "dataurl", ".jpg": "dataurl" } });
const tmp = path.join(os.tmpdir(), `tughlaq_picture_sync_${process.pid}.mjs`);
fs.writeFileSync(tmp, r.outputFiles[0].text);
const P = await import(pathToFileURL(tmp).href);
fs.unlinkSync(tmp);
const FPS = P.FPS, C = P.court, V = P.village, K = P.classroom, F = P.fort, Q = P.pocket, H = P.punch;
const fs_ = (f) => f / FPS;

// ---------------- the dissolves and the cut, from the shot list
const shotA = Object.fromEntries(P.SHOTS.map((s) => [s.id, s.a]));
const xf = (id) => [fs_(shotA[id] - P.XFADE[id] / 2), fs_(shotA[id]), fs_(shotA[id] + P.XFADE[id] / 2)];
const ids = P.SHOTS.map((s) => s.id).filter((id) => P.XFADE[id]);
// the five place changes + the time dissolve, in order: the one whose two shots share a set is the TIME dissolve
const X = {};
const placeIds = [], timeIds = [];
for (const id of ids) {
  const prev = P.SHOTS[P.SHOTS.findIndex((s) => s.id === id) - 1], cur = P.SHOTS.find((s) => s.id === id);
  (prev.set === cur.set ? timeIds : placeIds).push(id);
}
placeIds.forEach((id, i) => { X[`X${i + 1}`] = xf(id); });
if (timeIds.length) X.XT = xf(timeIds[0]);
const CUT = fs_(P.CUTS[0]);

// ---------------- derived picture moments
const range = (a, b, step) => { const o = []; for (let t = a; t < b - 1e-9; t += step) o.push(t); return o; };
// court: the mint keeps striking every P_MINT after the second strike (soft, far) while the hall is on screen
const mint = range(C.S2 + C.P_MINT, C.T_SO, C.P_MINT);
// the three lonely coins hop (|sin 9x| bounces, staggered 70 ms): impacts at x = k pi / 9
const hop0 = C.T_RUN - 0.25, hops = [];
for (let k = 1; k <= 3; k++) for (let i = 0; i < 3; i++) hops.push(hop0 + 0.07 * i + (k * Math.PI) / 9);
hops.sort((a, b) => a - b);
// the decree: release, landing on the mattress, the four risers it rolls off, the stop
const risers = [];
{
  let prev = -1;
  for (let f = Math.floor(C.T_LAND * FPS); f <= Math.ceil(C.T_DEND * FPS) + 2; f += 0.25) {
    const q = C.pathAt(C.laid(Math.min(f / FPS, C.T_DEND)));
    if (q.i !== prev && prev >= 0 && !C.DECREE[q.i].up && C.DECREE[prev].up) risers.push(f / FPS);
    prev = q.i;
  }
}
// the fly-whisk swishes (its card cycles at 1.15 Hz) while the hall is wide
const whisk = range(Math.ceil(3.4 * 1.15) / 1.15, C.T_SO - 0.3, 1 / 1.15);
// the weeble: rocks from "doesn't" (1.5 Hz, decaying): one bump per extreme
const wob0 = C.T_DOESNT + 0.05, wobble = [1 / 6, 0.5, 5 / 6, 7 / 6].map((x) => wob0 + x);
// the scissors glint peaks (sin((t - T_PULL - 0.4) * 6.5))
const shingPeak = K.T_PULL + 0.4 + Math.PI / 2 / 6.5;
// the fort herald: a steady 2.3 Hz march stroke, a 7.5 Hz roll on "real gold and silver", the big hit on "silver"
const heraldStrokes = range(Math.ceil((F.R1 - 0.1) * 2.3) / 2.3, F.W.real, 1 / 2.3);  // fix round 1: the leap became a rise R0->R1
const herald0 = heraldStrokes.reduce((b, t) => (Math.abs(t - F.W.bring) < Math.abs(b - F.W.bring) ? t : b), heraldStrokes[0]);
const gate0 = F.W.real - 2 / 30;

const ev = {};
const put = (k, v) => { ev[k] = Array.isArray(v) ? v.map((x) => +x.toFixed(4)) : +v.toFixed(4); };
const hits = (k, ts) => { put(k, ts[0]); ts.forEach((t, i) => put(`${k}#${i + 1}`, t)); };
// ---- markers (music)
put("X1", X.X1[1]); put("X2", X.X2[1]); put("X3", X.X3[1]); put("X4", X.X4[1]); put("X5", X.X5[1]);
if (X.XT) put("XT", X.XT[1]);
put("CUT", CUT);
put("CLANG", C.S1); put("CLANG2", C.S2); put("STAMP", C.T_SLAM); put("BOOM1", C.T_BOOM1); put("BOOM2", C.T_BOOM2);
put("DREL", C.T_DREL); put("FLICK1", C.T_REL);
put("CRASH", V.T_AVAL); put("EYE", fs_(V.F_EYE));
put("LUNCH", K.T_BELL); put("THROW", K.T_BELL + 0.16); put("FALL", fs_(K.F_FLY + K.F_FLY_DUR));
put("HERALD0", herald0); put("FAINT", F.FAINT_T); put("DIVE", fs_(F.F_DIVE));
put("DEFLATE", Q.T_DEFL); put("HERO0", H.T_CATCH); put("SIGH", fs_(H.F_SIGH)); put("STING", H.STING);
// ---- court
put("anvil_clang", C.S1); put("anvil_clang2", C.S2); put("coin_pop", [C.S2, C.T_CATCH]);
hits("mint_far", mint);
put("sizzle_snatch", [C.T_CATCH, C.T_COINUP + 0.05]); put("shimmer_silver", C.T_SILVER1 - 0.03); put("wink_court", C.T_L1E + 0.05);
put("hall_reveal", [fs_(C.F_REV), fs_(C.F_REV + 34)]);
hits("whisk", whisk);
put("chest_creak", hop0); hits("three_coins", hops); put("moth", [C.T_MOTH0, C.T_MOTH1]);
put("seal_slam", C.T_SLAM); put("swirls", C.T_SLAM + 1 / FPS); put("coin_hop_catch", [C.T_BOUNCE1, C.T_BCATCH]);
put("decree_unroll", [C.T_DFLICK, C.T_DEND]); put("decree_release", C.T_DREL); put("decree_land", C.T_LAND); hits("decree_bumps", risers);
put("nagara_boomboom", [C.T_BOOM1, C.T_BOOM2]); put("shimmer_law", C.T_SILVER3 - 0.02);
hits("court_hmm", [C.T_SILVER3 + 0.02, C.T_NOW + 0.02]);
put("toss", [C.T_TOSS, C.T_TCATCH]); put("pot_lift", C.T_MAKE4 - 0.05); put("pot_glint", C.T_POTS + 0.08);
put("flipback", [C.T_FLIPBACK, C.T_SCATCH]); put("servant_pots", [fs_(C.F_WIPE) - 0.25, fs_(C.F_WIPE) + 0.26]);
hits("weeble", wobble); put("coin_flick", C.T_REL); put("whoosh_sky", [C.T_REL + 0.02, X.X1[0] + 0.05]);
put("x1_sky", [X.X1[1] - 0.55, X.X1[1] + 0.7]);
// ---- village
put("coin_fall", [V.T_APEX, V.T_SMACK]); put("coin_palm", V.T_SMACK); put("bite_tink", V.T_GETS); put("wink", V.T_VERY + 0.06);
put("basket_pour", [V.T_POUR0, V.T_POUR1]); put("whip_horse", [fs_(V.F_HORSE - 3), fs_(V.F_HORSE + 14)]); put("sack_thud", V.T_HAND);
put("villagers", [fs_(V.F_ROOF), V.T_L7E + 0.3]); put("hot_coin", [V.T_JUG0, V.T_L7E + 0.3]);
put("touchstone", [V.T_SULTANS, V.T_FROM]); put("changer_bite", V.T_FROM); put("shrug", V.T_FAKESE - 0.02);
put("scale_gold", V.T_GOLD_LAND); put("scale_creak", [V.T_POURA0, V.T_AVAL - 0.04]); put("scale_pour", [V.T_POURA0, V.T_AVAL - 0.03]);
put("scale_crash", V.T_AVAL); put("head_pop", V.T_POP); put("coins_slide", [V.T_POP + 0.03, V.T_POP + 1.0]); put("snap_zoom", fs_(V.F_SNAP));
put("dig", V.T_DIG); put("halo", [V.T_CRADLE, V.T_HIS9 - 0.15]); put("shimmer_near", V.T_NEAR); put("dull_fwip", V.T_AWAY);
put("eye_push", [fs_(V.F_EYE), X.X2[1] + 0.1]); put("x2_class", [X.X2[1] - 0.15, K.T_SLAP]);
// ---- classroom
put("sticker_pat", K.T_SLAP); put("paper_star", K.T_ANY + 0.02); put("fly_back", [fs_(K.F_BACK), fs_(K.F_BACK + K.BACK_DUR)]);
put("kids_giggle", [fs_(K.F_BACK) + 0.25, shingPeak + 0.1]); put("scissors_shing", shingPeak);
put("snip_chorus", [CUT, X.X3[1] + 0.1]); put("school_bell", [K.T_BELL, K.T_BELL + 1.05]); put("stars_throw", [K.T_BELL + 0.1, K.T_BELL + 0.6]);
put("fly_storm", [fs_(K.F_FLY), fs_(K.F_FLY + K.F_FLY_DUR)]); hits("sweat_drop", [K.T_BELL + 0.35, K.T_CLASS, K.T_SCISS - 0.1]);
put("x3_fort", [X.X3[1] - 0.2, X.X3[1] + 0.5]);
// ---- fort
put("coin_rain", [X.X3[0], X.XT ? X.XT[2] : X.X3[1] + 1.5]); hits("bonks", F.BONKS);
if (X.XT) put("time_swirl", [X.XT[0] - 0.15, X.XT[2] + 0.1]);
put("sigh_drop", F.W.gives + 0.02); put("facepalm", F.W.up + 0.1);
put("pigeon_bolt", F.R0); put("lap_coins", F.R0); put("rise_swish", F.R0 - 0.02); put("leap_land", F.R1);
hits("herald_drum", [...heraldStrokes, F.W.silver]); put("herald_roll", [F.W.real, F.W.silver]);
put("whip_doors", [fs_(F.F_DOWN), fs_(F.F_DOWN + 8)]); put("treasury_doors", [gate0, gate0 + 0.62]);
put("treasure_burst", F.W.real + 0.12); hits("glint", [0, 1, 2, 3, 4, 5].map((k) => F.W.real + 0.15 + k * 0.09));
put("whip_back", [fs_(F.F_BACK), fs_(F.F_BACK) + 0.33]); put("faint", [F.FAINT_T, F.W.silver + 0.39]); put("dizzy", [F.FAINT_T + 0.5, F.FAINT_T + 1.6]);
// fix round 1: the pull-back + whip west became drone turn 1 (F_D1 -> F_AIR, its spin at +10..+21 f)
put("aerial_whoosh", [fs_(F.F_D1), fs_(F.F_AIR)]); put("whip_west", [fs_(F.F_D1 + 10), fs_(F.F_D1 + 21)]);
put("fly_road", [fs_(F.F_FLY), fs_(F.F_FLY + F.FLY_DUR)]); put("hooves", [fs_(F.F_FLY) + 0.1, fs_(F.F_FLY + F.FLY_DUR) + 0.3]);
// fix round 1: the arc + crane became drone turn 2 (F_D2) + the rise onto the hills (F_RISE .. +RISE_DUR)
put("whip_north", [fs_(F.F_D2), fs_(F.F_RISE + F.RISE_DUR)]);
put("x4_dive", [fs_(F.F_DIVE), X.X4[2] + 0.05]); put("DIVE_TIP", fs_(F.F_DIVE + F.TIP0));
// ---- pocket
put("pocket_jingle", [Q.T_OUT - 0.3, Q.T_PICK]); put("counter_slap", Q.T_SLAP); put("coin_take", Q.T_SWEEP);
put("phone_six", [Q.T_POCKET - 0.18, Q.T_WORKS + 0.25]);
hits("samosa_munch", [Q.T_TAKE + 0.12, Q.T_TAKE + 0.42, Q.T_POCKET + 0.05, Q.T_EXACTLY + 0.2, Q.T_HIS - 0.05, Q.T_METAL - 0.1]);
// fix round 1: two palm bounces B1/B2 (each lands at its start + duration)
hits("coin_bounce", [Q.B1 + Q.B1_DUR, Q.B2 + Q.B2_DUR]); put("deflate", [Q.T_DEFL, Q.T_DEFL + 0.75]);
put("coin_flip", [Q.FLICK.t0, X.X5[1] + 0.3]); put("x5_fort", [X.X5[1] - 0.25, H.T_CATCH]);
// ---- punch
put("palm_land", H.T_CATCH); hits("ting_copy", H.TING); put("boing", H.BOING); put("final_wink", H.STING);

const out = path.join(path.dirname(fileURLToPath(import.meta.url)), "events.json");
if (!process.argv.includes("--dry")) fs.writeFileSync(out, JSON.stringify(ev, null, 1) + "\n");
for (const [k, v] of Object.entries(ev)) {
  if (k.includes("#")) continue;
  const s = Array.isArray(v) ? `${v[0].toFixed(3)} -> ${v[1].toFixed(3)} s  (f ${(v[0] * FPS).toFixed(1)} -> ${(v[1] * FPS).toFixed(1)})` : `${v.toFixed(3)} s  (f ${(v * FPS).toFixed(1)})`;
  qlog(`${k.padEnd(16)} ${s}`);
}
qlog(`\n${Object.keys(ev).length} entries${process.argv.includes("--dry") ? " (dry run)" : " -> " + out}; picture ${P.TOTAL} frames`);
process.exit(0);
