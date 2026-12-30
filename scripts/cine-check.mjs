// The film in numbers, without rendering (2 seconds): run it after every change of story.ts, before any picture.
//   camera   cuts, bridges, pan / zoom / roll speed against the reference (Segment Zero reels, measured 2026-12-30)
//   framing  every face that matters: inside the picture, above the captions, big enough to act
//   bodies   planted feet that slide, hands that jump, props that change hands across a gap
//   sound    shorts/cine/audio/cues.json: every foot landing and planned cue with loudness and side as the camera hears it
// usage: node scripts/cine-check.mjs [--dir src/videos/cine] [--out shorts/cine/audio/cues.json]
import fs from "node:fs";
import path from "node:path";
import { fileURLToPath, pathToFileURL } from "node:url";
import { build } from "esbuild";

const ROOT = path.resolve(path.dirname(fileURLToPath(import.meta.url)), ".."), arg = (k, d) => { const i = process.argv.indexOf("--" + k); return i < 0 ? d : process.argv[i + 1]; };
const dir = path.join(ROOT, arg("dir", "src/videos/cine")), out = path.join(ROOT, arg("out", "shorts/cine/audio/cues.json")), tmp = path.join(ROOT, "remotion-tmp", `cine-check-${process.pid}.mjs`);
fs.mkdirSync(path.dirname(tmp), { recursive: true });
await build({ stdin: { contents: 'export * from "./story"; export { grip } from "./human";', resolveDir: dir, loader: "ts" }, bundle: true, format: "esm", platform: "node", outfile: tmp, logLevel: "error" });
const st = await import(pathToFileURL(tmp)); fs.rmSync(tmp);
const { CAMERA, FRAMES, BLACK, MAN, KID, PAPER, grip, cues, W, H } = st;
const sub = (a, b) => a.map((x, i) => x - b[i]), dot = (a, b) => a.reduce((s, x, i) => s + x * b[i], 0), len = (a) => Math.hypot(...a), unit = (a) => { const l = len(a) || 1; return a.map((x) => x / l); }, cross = (a, b) => [a[1] * b[2] - a[2] * b[1], a[2] * b[0] - a[0] * b[2], a[0] * b[1] - a[1] * b[0]], q = (l, p) => { const s = [...l].sort((a, b) => a - b); return s[Math.min(s.length - 1, Math.floor(p * s.length))] ?? 0; };
const eye = (c) => { const f = unit(sub(c.look, c.pos)), r = unit(cross(f, [0, 1, 0])); return { f, r, u: cross(r, f), th: Math.tan((c.fov * Math.PI) / 360), p: c.pos }; };
/** picture place of a point: x, y -1..1, z = metres in front of the lens */
const see = (e, p) => { const d = sub(p, e.p), z = dot(d, e.f); return { x: dot(d, e.r) / (z * e.th * (W / H)), y: dot(d, e.u) / (z * e.th), z }; };
let warn = 0; const say = (s) => { warn++; console.log("  ! " + s); };

// ---------------- camera ----------------
const l = CAMERA.list, pan = [], zoom = [], roll = []; let still = 0, hard = 0, prev = null, prevPart = -1;
for (let f = 0; f < BLACK; f++) {
  const { i, cam } = CAMERA.at(f), c = cam(f), e = eye(c), cut = prev && i !== prevPart && !l[i].d; if (cut) hard++;
  if (prev && !cut) { // how far does the point in focus travel on the screen in one frame
    const target = c.pos.map((x, k) => x + e.f[k] * c.focus), a = see(prev.e, target), dx = Math.hypot(a.x * W * 0.5, a.y * H * 0.5), z = Math.abs(Math.log((a.z * prev.e.th) / (c.focus * e.th))) * 100; pan.push(dx); zoom.push(z); roll.push(Math.abs((c.roll ?? 0) - (prev.c.roll ?? 0))); if (dx < 1 && z < 0.1) still++;
  }
  if (!Number.isFinite(c.pos[0] + c.look[1] + c.focus)) say(`f${f}: the camera is not a number`);
  prev = { c, e }; prevPart = i;
}
const sec = BLACK / 30, bridges = l.filter((c) => c.d).length;
console.log(`camera   ${sec.toFixed(1)} s, ${l.length} shots, ${hard} hard cuts (one per ${(sec / Math.max(1, hard)).toFixed(1)} s; reference 4-6.5 s), ${bridges} bridges (one per ${(sec / Math.max(1, bridges)).toFixed(1)} s; reference 3.7-6)`);
const row = (n, v, ref) => console.log(`  ${n.padEnd(22)} median ${q(v, 0.5).toFixed(2).padStart(6)}  p75 ${q(v, 0.75).toFixed(2).padStart(6)}  p90 ${q(v, 0.9).toFixed(2).padStart(6)}   reference ${ref}`);
row("pan px / frame", pan, "4.3-8.9 / 11-18 / 21-36"); row("zoom % / frame", zoom, "0.43-1.25 / - / 1.9-4.5"); row("roll deg / frame", roll, "- / - / 0.3-0.7"); console.log(`  standing still          ${((100 * still) / pan.length).toFixed(0)} %                                       reference 1-17 %`);

// ---------------- framing ----------------
const headAt = (b) => [b.neck[0], b.neck[1] + 0.22 * b.k, b.neck[2]], who = [["man", MAN], ["kid", KID]]; console.log("framing  (face centre x,y from -1 to 1; h = head height as a share of the picture; captions sit at y -0.4)");
l.forEach((c, i) => {
  const a = Math.ceil(c.f + (c.d ?? 0) / 2), z = i + 1 < l.length ? Math.floor(l[i + 1].f - (l[i + 1].d ?? 0) / 2) - 1 : BLACK - 1, cells = [];
  for (const f of [a, Math.round((a + z) / 2), z]) { const e = eye(CAMERA.at(f).cam(f)); cells.push(`f${f} ` + who.map(([n, h]) => { const b = h.at(f), p = see(e, headAt(b)), hh = (0.62 * b.k) / (2 * p.z * e.th); return p.z > 0.1 && Math.abs(p.x) < 1.15 && Math.abs(p.y) < 1.1 ? `${n} ${p.x.toFixed(2)},${p.y.toFixed(2)} h${hh.toFixed(2)}${p.y - hh < -0.37 && p.y + hh > -0.55 && hh > 0.12 ? " (captions!)" : ""}` : ""; }).filter(Boolean).join(" ")); }
  console.log(`  ${String(i).padStart(2)} ${c.name.padEnd(24)} ${c.d ? (c.whip ? "whip  " : "bridge") : "cut   "} ${a}-${z}  ${cells.join(" | ")}`);
});

// ---------------- bodies ----------------
for (const [n, h] of who) {
  let slide = 0, sf = 0, jump = 0, jf = 0, before = null; const land = h.contacts();
  for (let f = 0; f < BLACK; f++) { const b = h.at(f);
    if (before) for (const i of [0, 1]) {
      const d = Math.hypot(b.toe[i][0] - before.toe[i][0], b.toe[i][2] - before.toe[i][2]), planted = b.fp[i] <= 0.01 && Math.abs(b.an[i][1] - before.an[i][1]) < 1e-4 && b.an[i][1] < 0.07 * b.k + 0.002; if (planted && d > slide) { slide = d; sf = f; }
      const root = [b.root[0] - before.root[0], 0, b.root[2] - before.root[2]], v = len(sub(sub(b.ha[i], before.ha[i]), root)) * 30; if (v > jump) { jump = v; jf = f; }
    }
    before = b; }
  console.log(`${n.padEnd(8)} ${land.length} steps, planted feet slide at most ${(slide * 100).toFixed(1)} cm (f${sf}), fastest hand ${jump.toFixed(1)} m/s (f${jf})`); if (slide > 0.02) say(`${n}: a planted foot slides at f${sf}`); if (jump > 6.5) say(`${n}: a hand jumps at f${jf} (a fast human gesture is 3-5 m/s)`);
}
if (PAPER) { const a = grip(MAN.at(PAPER.given), 1), b = grip(KID.at(PAPER.given), 1), d = len(sub(a, b)); console.log(`props    the telegram changes hands at f${PAPER.given} across ${(d * 100).toFixed(1)} cm`); if (d > 0.08) say("the two hands do not meet"); }

// ---------------- sound ----------------
const list = cues().map((c) => { const f = Math.min(BLACK - 1, Math.max(0, Math.round(c.f))), e = eye(CAMERA.at(f).cam(f)); if (!c.at) return c; const p = sub(c.at, e.p), d = Math.max(0.5, len(p)); return { ...c, f: +c.f.toFixed(2), at: c.at.map((x) => +x.toFixed(2)), dist: +d.toFixed(2), pan: +Math.max(-1, Math.min(1, dot(p, e.r) / d)).toFixed(2) }; }).sort((a, b) => a.f - b.f);
fs.mkdirSync(path.dirname(out), { recursive: true }); fs.writeFileSync(out, JSON.stringify({ fps: 30, frames: FRAMES, black: BLACK, cuts: l.map((c) => ({ f: c.f, name: c.name, bridge: !!c.d })), train: Array.from({ length: Math.ceil(FRAMES / 5) + 1 }, (_, k) => +st.trainZ(k * 5).toFixed(2)), cues: list }, null, 1));
console.log(`sound    ${list.length} cues -> ${path.relative(ROOT, out)}`); console.log(warn ? `${warn} warning(s)` : "all checks passed"); process.exit(warn ? 1 : 0);
