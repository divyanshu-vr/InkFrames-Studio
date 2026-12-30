// Renders the film (or a stretch of it) to mp4, picture only; the sound is laid on by ffmpeg afterwards.
// usage: node scripts/cine-render.mjs <entry.tsx> <composition> <out.mp4> [--from 0] [--to 449] [--scale 1] [--props '{"N":48}']
//   draft: --scale 0.5 --props '{"N":10,"res":0.5}'   final: --props '{"N":48}'   2K: --scale 1.3334 --props '{"N":48,"res":1.3334}'
import { chromeMode, chromiumOptions } from "./browser.mjs";
import fs from "node:fs";
import path from "node:path";
import { fileURLToPath } from "node:url";
import { TMP, gpuLock, filmPublic } from "./cine_gpu.mjs"; // first: it patches how the browser starts

fs.mkdirSync(TMP, { recursive: true }); process.env.TEMP = process.env.TMP = TMP;
const ROOT = path.resolve(path.dirname(fileURLToPath(import.meta.url)), ".."), [entry, comp, out, ...rest] = process.argv.slice(2);
if (!entry || !comp || !out) { console.error("usage: node scripts/cine-render.mjs <entry.tsx> <composition> <out.mp4> [--from a] [--to b] [--scale s] [--props json]"); process.exit(2); }
const arg = (k, d) => { const i = rest.indexOf("--" + k); return i < 0 ? d : rest[i + 1]; };
const { bundle } = await import("@remotion/bundler");
const { renderMedia, selectComposition } = await import("@remotion/renderer");
const inputProps = JSON.parse(arg("props", "{}")), serveUrl = await bundle({ entryPoint: path.resolve(entry), publicDir: filmPublic(ROOT) });
process.on("exit", () => { try { if (/remotion-webpack-bundle-/.test(serveUrl)) fs.rmSync(serveUrl, { recursive: true, force: true }); } catch { /* in use */ } });
const release = await gpuLock(`film ${comp} -> ${out}`), composition = await selectComposition({ serveUrl, id: comp, inputProps, chromiumOptions, chromeMode, logLevel: "error" });
const a = Number(arg("from", 0)), b = Number(arg("to", composition.durationInFrames - 1)), t0 = Date.now(); let told = 0, bad = 0;
fs.mkdirSync(path.dirname(path.resolve(out)), { recursive: true });
await renderMedia({ composition, serveUrl, codec: "h264", crf: Number(arg("crf", 15)), pixelFormat: "yuv420p", x264Preset: "medium", colorSpace: "bt709", imageFormat: "jpeg", jpegQuality: 97, muted: true, outputLocation: out, frameRange: [a, b], scale: Number(arg("scale", 1)), concurrency: 1, inputProps, chromiumOptions, chromeMode, timeoutInMilliseconds: 240000, logLevel: "error",
  onBrowserLog: (l) => { if (l.type === "error" && bad++ < 5) console.log("[error]", l.text.slice(0, 300)); },
  onProgress: ({ renderedFrames }) => { if (Date.now() - told > 20000) { told = Date.now(); const s = (told - t0) / 1000; console.log(`${renderedFrames}/${b - a + 1} frames, ${s.toFixed(0)} s, ${(s / Math.max(1, renderedFrames)).toFixed(2)} s/frame`); } } });
console.log("film", out, `${b - a + 1} frames in ${((Date.now() - t0) / 1000).toFixed(0)} s`); release(); process.exit(0);
