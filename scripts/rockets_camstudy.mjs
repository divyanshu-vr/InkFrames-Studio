// CAMERA STUDY without a render (owner CAMERA): runs the engine's own camera (story.ts camAt + transit.ts layersAt) in
// node for every frame and measures what scripts/study_motion.py would measure from the camera alone: per frame, the
// similarity fit (centre motion px/f at 1080 wide, zoom %/f, roll deg/f) of the picture motion of a grid of points at
// --depth x the look distance (default 1.8: CALIBRATED against study_motion.py on a real render, MOTION's clip of film
// 241-560: the fit there follows the background, which grows ~0.55 x as fast as the subject plane under a dolly push;
// --depth 1 = the subject plane, the strictest reading). Prints
// the film summary in study_motion.py's terms (the storm-oil reference: median 1.19 px/f when moving, p90 6.05,
// zoom median 0.18 %/f, camera moving 66 %), a per-shot table, the dissolves (both cameras must move through them) and
// the hard cuts. ~5-20 s, no GPU.
//   node scripts/rockets_camstudy.mjs [--dir src/videos/rockets_camera] [--range a-b] [--depth 1.8] [--csv out.csv] [--json out.json]
import path from "node:path";
import fs from "node:fs";
import os from "node:os";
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
const dir = path.resolve(ROOT, opt("--dir", "src/videos/rockets"));
const depthK = Number(opt("--depth", "1.8"));
const tmp = fs.mkdtempSync(path.join(ROOT, "out", ".camstudy-"));
const outFile = path.join(tmp, "bundle.mjs");
let m;
try {
  await esbuild.build({
    stdin: { contents: `export { camAt, HARD_CUTS, SHOTS, XFADE, layersAt, TOTAL, FPS } from "./story";`, resolveDir: dir, loader: "ts", sourcefile: "camstudy-entry.ts" },
    bundle: true, platform: "node", format: "esm", outfile: outFile, logLevel: "silent", loader: { ".json": "json" },
  });
  m = await import(pathToFileURL(outFile).href);
} finally {
  fs.rmSync(tmp, { recursive: true, force: true });
}
console.warn = warn; console.error = error; console.log = log;

// ---- projection (exactly camkit camBasis / project: THREE lookAt with up +y, then rotateZ(roll)) ----
const ASPECT = 9 / 16;
const sub = (a, b) => [a[0] - b[0], a[1] - b[1], a[2] - b[2]], add = (a, b) => [a[0] + b[0], a[1] + b[1], a[2] + b[2]];
const mul = (a, s) => [a[0] * s, a[1] * s, a[2] * s], dot = (a, b) => a[0] * b[0] + a[1] * b[1] + a[2] * b[2];
const cross = (a, b) => [a[1] * b[2] - a[2] * b[1], a[2] * b[0] - a[0] * b[2], a[0] * b[1] - a[1] * b[0]];
const norm = (a) => { const l = Math.hypot(...a) || 1; return [a[0] / l, a[1] / l, a[2] / l]; };
const basis = (c) => {
  const F = norm(sub(c.look, c.pos));
  let X = cross(F, [0, 1, 0]); const l = Math.hypot(...X);
  X = l < 1e-6 ? [1, 0, 0] : mul(X, 1 / l);
  const Y = cross(X, F), r = c.roll ?? 0, cr = Math.cos(r), sr = Math.sin(r);
  return { F, X: add(mul(X, cr), mul(Y, sr)), Y: add(mul(X, -sr), mul(Y, cr)) };
};
/** the similarity fit (Procrustes) of the picture motion from camera a to camera b: grid points of b's frame on the
 *  plane at depthK x b's look distance, re-projected into a. Returns centre motion px (1080 wide), zoom %, roll deg. */
const GRID = [];
for (let gx = -0.8; gx <= 0.801; gx += 0.2) for (let gy = -0.8; gy <= 0.801; gy += 0.2) GRID.push([gx, gy]);
const fit = (a, b) => {
  const fa = (a.fov ?? 40), fb = (b.fov ?? 40), ba = basis(a), bb = basis(b);
  const ta = Math.tan((fa * Math.PI) / 360), tb = Math.tan((fb * Math.PI) / 360);
  const L = Math.max(0.3, Math.hypot(...sub(b.look, b.pos))) * depthK;
  const P = [], Q = [];
  for (const [gx, gy] of GRID) {
    const dir = add(bb.F, add(mul(bb.X, gx * tb * ASPECT), mul(bb.Y, gy * tb)));
    const w = add(b.pos, mul(dir, L)), d = sub(w, a.pos), z = dot(d, ba.F);
    if (z <= 0.02) continue;
    // px in a 1080 x 1920 frame, origin at the centre, y down (as the video)
    P.push([(dot(d, ba.X) / (z * ta * ASPECT)) * 540, -(dot(d, ba.Y) / (z * ta)) * 960]);
    Q.push([gx * 540, -gy * 960]);
  }
  if (P.length < 6) return { speed: 1e4, zoom: 0, roll: 0, tx: 0, ty: 0 };
  const n = P.length, mp = [0, 0], mq = [0, 0];
  for (let i = 0; i < n; i++) { mp[0] += P[i][0] / n; mp[1] += P[i][1] / n; mq[0] += Q[i][0] / n; mq[1] += Q[i][1] / n; }
  let sxx = 0, sxy = 0, vp = 0;
  for (let i = 0; i < n; i++) {
    const px = P[i][0] - mp[0], py = P[i][1] - mp[1], qx = Q[i][0] - mq[0], qy = Q[i][1] - mq[1];
    sxx += px * qx + py * qy; sxy += px * qy - py * qx; vp += px * px + py * py;
  }
  const s = Math.hypot(sxx, sxy) / (vp || 1), th = Math.atan2(sxy, sxx);
  // Q = s R P + t; the frame centre (0, 0) of a moves to t
  const c = Math.cos(th), sn = Math.sin(th);
  const tx = mq[0] - s * (c * mp[0] - sn * mp[1]), ty = mq[1] - s * (sn * mp[0] + c * mp[1]);
  return { speed: Math.hypot(tx, ty), zoom: (s - 1) * 100, roll: (th * 180) / Math.PI, tx, ty };
};

// ---- per frame: the camera the viewer sees (the base layer; during a dissolve the two layers are averaged by alpha)
const total = m.TOTAL;
const [ra, rb] = (opt("--range", `0-${total - 1}`)).split("-").map(Number);
const rows = [];
for (let f = Math.max(1, ra); f <= Math.min(total - 1, rb); f++) {
  const L = m.layersAt(f), L0 = m.layersAt(f - 1);
  const cut = L.length === 1 && L0.length === 1 && L[0].id !== L0[0].id;
  if (cut) { rows.push({ f, id: L[0].id, cut: 1, speed: 0, zoom: 0, roll: 0, diss: 0 }); continue; }
  // one fit per visible layer that exists in both frames, weighted by its opacity
  let w = 0, sp = 0, zm = 0, rl = 0;
  const each = [];
  for (const l of L) {
    const a = m.camAt(l.id, f - 1), b = m.camAt(l.id, f), q = fit(a, b), k = l.alpha * (L.length > 1 && l === L[0] ? 1 - L[1].alpha : 1);
    each.push({ id: l.id, ...q });
    w += k; sp += q.speed * k; zm += q.zoom * k; rl += q.roll * k;
  }
  rows.push({ f, id: L[0].id, cut: 0, speed: sp / w, zoom: zm / w, roll: rl / w, diss: L.length > 1 ? 1 : 0, each });
}

// ---- summaries (study_motion.py's definitions) ----
const pct = (a, p) => { if (!a.length) return 0; const s = [...a].sort((x, y) => x - y), i = (s.length - 1) * p / 100, lo = Math.floor(i), hi = Math.ceil(i); return s[lo] + (s[hi] - s[lo]) * (i - lo); };
const med = (a) => pct(a, 50);
const summ = (rs) => {
  const nc = rs.filter((r) => !r.cut), sp = nc.map((r) => r.speed), zm = nc.map((r) => Math.abs(r.zoom)), rl = nc.map((r) => Math.abs(r.roll));
  const moving = nc.filter((r) => r.speed > 0.5 || Math.abs(r.zoom) > 0.05).length;
  return {
    frames: rs.length, moving_pct: +(100 * moving / Math.max(1, nc.length)).toFixed(1),
    speed_med_moving: +med(sp.filter((v) => v > 0.5)).toFixed(2), speed_p90: +pct(sp, 90).toFixed(2), speed_max: +Math.max(0, ...sp).toFixed(1),
    zoom_active_pct: +(100 * zm.filter((v) => v > 0.05).length / Math.max(1, zm.length)).toFixed(1), zoom_med: +med(zm.filter((v) => v > 0.05)).toFixed(3),
    zoom_p90: +pct(zm, 90).toFixed(2), roll_active_pct: +(100 * rl.filter((v) => v > 0.02).length / Math.max(1, rl.length)).toFixed(1),
  };
};
const film = summ(rows);
const REF = { moving_pct: 66.4, speed_med_moving: 1.19, speed_p90: 6.05, zoom_active_pct: 53.2, zoom_med: 0.18, roll_active_pct: 47.1 };
log(`camera study of ${path.relative(ROOT, dir)} frames ${Math.max(1, ra)}-${Math.min(total - 1, rb)} (points at ${depthK} x the look distance; study_motion.py units: px/f at 1080 wide)`);
log("film      " + JSON.stringify(film));
log("reference " + JSON.stringify(REF) + "  (storm oil, study/ref_Mz72)");
log("\nshot   frames      moving%  med>0.5  p90    max    zoom%  zoom_med  zoom_p90");
for (const s of m.SHOTS) {
  const rs = rows.filter((r) => r.f >= s.a && r.f < s.b);
  if (!rs.length) continue;
  const q = summ(rs);
  log(`${String(s.label).padEnd(6)} ${String(s.a).padStart(4)}-${String(s.b - 1).padEnd(5)} ${String(q.moving_pct).padStart(6)}  ${q.speed_med_moving.toFixed(2).padStart(6)}  ${q.speed_p90.toFixed(2).padStart(5)}  ${q.speed_max.toFixed(1).padStart(5)}  ${String(q.zoom_active_pct).padStart(5)}   ${q.zoom_med.toFixed(3)}    ${q.zoom_p90.toFixed(2)}`);
}
log("\ndissolves (both cameras should move: speed px/f or zoom %/f of each layer at the centre frame)");
for (const s of m.SHOTS) {
  const x = m.XFADE[s.id];
  if (!x || s.a < ra || s.a > rb) continue;
  const r = rows.find((q) => q.f === s.a);
  if (!r || !r.each) continue;
  log(`  into ${String(s.label).padEnd(4)} (${x} f at ${s.a}): ` + r.each.map((e) => `shot ${e.id}: ${e.speed.toFixed(2)} px/f, zoom ${e.zoom.toFixed(3)} %/f`).join(" | "));
}
log(`\nhard cuts (transit.ts countCuts): ${m.HARD_CUTS.length} at ${m.HARD_CUTS.join(", ")}`);
if (engineMsgs.length) log("\nengine messages:\n  " + [...new Set(engineMsgs)].filter((s) => !s.includes("getInputProps")).join("\n  "));
const csv = opt("--csv", null);
if (csv) fs.writeFileSync(csv, "f,id,cut,diss,speed,zoom,roll\n" + rows.map((r) => [r.f, r.id, r.cut, r.diss, r.speed.toFixed(3), r.zoom.toFixed(4), r.roll.toFixed(4)].join(",")).join("\n"));
const js = opt("--json", null);
if (js) fs.writeFileSync(js, JSON.stringify({ film, ref: REF, cuts: m.HARD_CUTS }, null, 1));
void os;
