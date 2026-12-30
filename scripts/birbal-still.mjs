// Still renderer for "Birbal's Khichdi" (a fork of scripts/still.mjs, which stays as it was for the other films):
// the same arguments and output, plus
//   - THE GPU QUEUE (scripts/birbal_gpu.mjs): the renders wait for remotion-tmp/birbal-gpu.lock, so agents working in
//     parallel never render at once (the bundle is built before the lock is taken: it needs no GPU);
//   - a film-only public dir (remotion-tmp/birbal-public): the bundle copies public/birbal only, not every film;
//   - the bundle folder is deleted when the run ends (remotion-tmp no longer fills up).
// usage: node scripts/birbal-still.mjs <entry.tsx> <composition> <outPrefix> '<json specs>' [scale]
//   film frame with the HUD:  ... src/sandboxes/birbal_main/index.tsx BirbalShort out/birbal/x/f_ '[{"name":"f430","frame":430,"props":{"preview":true}}]' 0.5
//   by plan label and place:  '[{"name":"s7","shot":"7","at":0.5,"props":{"preview":true}}]'   (at = 0..1 through the shot; needs the meta tool, same --dir)
//   set preview:              ... BirbalPreview out/birbal/x/p_ '[{"name":"tall","props":{"set":"courtyard","view":"tall","light":"cy_blue","t":45,"marks":true}}]' 0.5
//   cast sheet (PNG, scale 1): ... BirbalCast out/birbal/x/c_ '[{"name":"p0","props":{"page":0,"cols":7,"rows":3,"only":["C "]}}]'
//   env BIRBAL_DIR=src/videos/birbal_<role> picks the shot table a "shot" spec is resolved against (default: main).
// Specs render to <outPrefix><name>.jpg (quality 90) at `scale` (default 0.5); cast sheets to .png at scale 1.
import { chromeMode, chromiumOptions } from "./browser.mjs";
import fs from "node:fs";
import path from "node:path";
import { execFileSync } from "node:child_process";
import { fileURLToPath } from "node:url";
import { TMP, gpuLock, filmPublic } from "./birbal_gpu.mjs";

fs.mkdirSync(TMP, { recursive: true }); process.env.TEMP = process.env.TMP = TMP;
const ROOT = path.resolve(path.dirname(fileURLToPath(import.meta.url)), "..");
const { bundle } = await import("@remotion/bundler");
const { renderStill, selectComposition } = await import("@remotion/renderer");
const [entry, comp, prefix, specsJson, scale = "0.5"] = process.argv.slice(2);
if (!entry || !comp || !prefix || !specsJson) { console.error("usage: node scripts/birbal-still.mjs <entry.tsx> <composition> <outPrefix> '<json specs>' [scale]"); process.exit(2); }
const specs = JSON.parse(specsJson);
// "shot": plan label (+ "at": 0..1 through the shot, default 0.5) -> a film frame, from the engine's own shot table
if (specs.some((s) => s.shot !== undefined)) {
  const dir = process.env.BIRBAL_DIR ?? "src/videos/birbal";
  const meta = JSON.parse(execFileSync("node", [path.join(ROOT, "scripts", "birbal-meta.mjs"), "shots", "--json", "--dir", dir], { cwd: ROOT, encoding: "utf-8" }));
  for (const s of specs) {
    if (s.shot === undefined) continue;
    const sh = meta.shots.find((x) => x.label === String(s.shot));
    if (!sh) { console.error(`no shot "${s.shot}" (labels: ${meta.shots.map((x) => x.label).join(" ")})`); process.exit(2); }
    s.frame = Math.min(sh.b - 1, Math.round(sh.a + (s.at ?? 0.5) * (sh.b - 1 - sh.a)));
  }
}
const sheet = /Cast(Sheet)?$/.test(comp);
fs.mkdirSync(path.dirname(path.resolve(prefix + "x")), { recursive: true });
const t0 = Date.now();
const serveUrl = await bundle({ entryPoint: path.resolve(entry), publicDir: filmPublic(ROOT) });
console.log("bundled in", ((Date.now() - t0) / 1000).toFixed(1) + "s");
const cleanup = () => { try { if (/remotion-webpack-bundle-/.test(serveUrl)) fs.rmSync(serveUrl, { recursive: true, force: true }); } catch { /* in use */ } };
process.on("exit", cleanup);
const release = await gpuLock(`stills ${comp} -> ${prefix} (${specs.length})`);
const onBrowserLog = (l) => { if (l.type === "error" || l.type === "warning") { const s = l.text.slice(0, 300); if (!/THREE\.(Clock|WebGLShadowMap)/.test(s)) console.log(`[${l.type}]`, s); } };
let failed = 0;
for (const s of specs) {
  const t1 = Date.now();
  const inputProps = s.props ?? {};
  const out = `${prefix}${s.name}.${sheet ? "png" : "jpg"}`;
  try {
    const composition = await selectComposition({ serveUrl, id: comp, inputProps, chromiumOptions, chromeMode });
    await renderStill({ composition, serveUrl, frame: s.frame ?? 0, output: out, imageFormat: sheet ? "png" : "jpeg", ...(sheet ? {} : { jpegQuality: 90 }),
      scale: sheet ? 1 : Number(scale), inputProps, chromiumOptions, chromeMode, timeoutInMilliseconds: 240000, onBrowserLog });
    console.log("still", out, s.frame !== undefined ? `f${s.frame}` : "", ((Date.now() - t1) / 1000).toFixed(1) + "s");
  } catch (e) { failed++; console.error("FAILED", out, String(e && e.message ? e.message : e).slice(0, 1200)); }
}
release();
process.exit(failed ? 1 : 0);
