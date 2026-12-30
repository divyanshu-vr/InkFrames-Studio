// Stills of the film engine: review sheets, single frames, cast sheets.
// usage: node scripts/cine-still.mjs <entry.tsx> <composition> <outPrefix> '<json specs>' [scale]
//   many frames of the film in one picture (fast: one browser page, shaders compiled once):
//     ... src/sandboxes/cine_main/index.tsx CineSheet out/cine/a_ '[{"name":"s2","props":{"cols":5,"w":384,"N":12,"cells":[{"frame":90},{"frame":110}]}}]' 1
//   one full frame:   ... CineShort out/cine/f_ '[{"name":"f120","frame":120}]' 1
//   the cast sheet:   ... CineCast out/cine/cast_ '[{"name":"a"}]' 1
import { chromeMode, chromiumOptions } from "./browser.mjs";
import fs from "node:fs";
import path from "node:path";
import { fileURLToPath } from "node:url";
import { TMP, gpuLock, filmPublic } from "./cine_gpu.mjs"; // first: it patches how the browser starts

fs.mkdirSync(TMP, { recursive: true }); process.env.TEMP = process.env.TMP = TMP;
const ROOT = path.resolve(path.dirname(fileURLToPath(import.meta.url)), "..");
const [entry, comp, prefix, specsJson, scale = "1"] = process.argv.slice(2);
if (!entry || !comp || !prefix || !specsJson) { console.error("usage: node scripts/cine-still.mjs <entry.tsx> <composition> <outPrefix> '<json specs>' [scale]"); process.exit(2); }
const { bundle } = await import("@remotion/bundler");
const { renderStill, selectComposition } = await import("@remotion/renderer");
const specs = JSON.parse(specsJson), t0 = Date.now(), png = /Cast$/.test(comp);
fs.mkdirSync(path.dirname(path.resolve(prefix + "x")), { recursive: true });
const serveUrl = await bundle({ entryPoint: path.resolve(entry), publicDir: filmPublic(ROOT) });
console.log("bundled in", ((Date.now() - t0) / 1000).toFixed(1) + "s");
process.on("exit", () => { try { if (/remotion-webpack-bundle-/.test(serveUrl)) fs.rmSync(serveUrl, { recursive: true, force: true }); } catch { /* in use */ } });
const release = await gpuLock(`stills ${comp} -> ${prefix} (${specs.length})`);
const onBrowserLog = (l) => { if ((l.type === "error" || l.type === "warning") && !/THREE\.(Clock|WebGLShadowMap)|\[Tab|Tab 0/.test(l.text)) console.log(`[${l.type}]`, l.text.slice(0, 400)); };
let failed = 0;
for (const s of specs) {
  const t1 = Date.now(), inputProps = s.props ?? {}, out = `${prefix}${s.name}.${png ? "png" : "jpg"}`;
  try {
    const composition = await selectComposition({ serveUrl, id: comp, inputProps, chromiumOptions, chromeMode, logLevel: "error" });
    await renderStill({ composition, serveUrl, frame: s.frame ?? 0, output: out, imageFormat: png ? "png" : "jpeg", ...(png ? {} : { jpegQuality: 92 }), scale: Number(scale), inputProps, chromiumOptions, chromeMode, timeoutInMilliseconds: 240000, onBrowserLog, logLevel: "error" });
    console.log("still", out, ((Date.now() - t1) / 1000).toFixed(1) + "s");
  } catch (e) { failed++; console.error("FAILED", out, String(e?.message ?? e).slice(0, 1200)); }
}
release();
process.exit(failed ? 1 : 0);
