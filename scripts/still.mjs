// Generic still renderer for any entry / composition (the Tughlaq tooling; scripts/diwali-still.mjs stays as it was).
// usage: node scripts/still.mjs <entry.tsx> <composition> <outPrefix> '<json specs>' [scale]
//   specs: [{"name":"a","frame":100}, {"name":"b","props":{"set":"hall","view":"wide","t":2}}]
//   Cast sheets (composition id ending in "Cast" or "CastSheet") render as PNG at scale 1; everything else as JPEG
//   (quality 90) at `scale` (default 0.5).
// Bundles ONCE, then renders every spec to <outPrefix><name>.jpg|png (GPU via ANGLE). Temp files stay on D:.
import { chromeMode, chromiumOptions } from "./browser.mjs";
import fs from "node:fs";
import path from "node:path";
const TMP = decodeURIComponent(new URL("../remotion-tmp", import.meta.url).pathname).replace(/^\/(?=[A-Za-z]:)/, "");
fs.mkdirSync(TMP, { recursive: true }); process.env.TEMP = process.env.TMP = TMP;
const { bundle } = await import("@remotion/bundler");
const { renderStill, selectComposition } = await import("@remotion/renderer");
const [entry, comp, prefix, specsJson, scale = "0.5"] = process.argv.slice(2);
if (!entry || !comp || !prefix || !specsJson) { console.error("usage: node scripts/still.mjs <entry.tsx> <composition> <outPrefix> '<json specs>' [scale]"); process.exit(2); }
const specs = JSON.parse(specsJson);
const sheet = /Cast(Sheet)?$/.test(comp);
fs.mkdirSync(path.dirname(path.resolve(prefix + "x")), { recursive: true });
const t0 = Date.now();
const serveUrl = await bundle({ entryPoint: path.resolve(entry), publicDir: path.resolve("public") });
console.log("bundled in", ((Date.now() - t0) / 1000).toFixed(1) + "s");
const onBrowserLog = (l) => { if (l.type === "error" || l.type === "warning") { const s = l.text.slice(0, 300); if (!/THREE\.(Clock|WebGLShadowMap)/.test(s)) console.log(`[${l.type}]`, s); } };
for (const s of specs) {
  const t1 = Date.now();
  const inputProps = s.props ?? {};
  const composition = await selectComposition({ serveUrl, id: comp, inputProps, chromiumOptions, chromeMode });
  const out = `${prefix}${s.name}.${sheet ? "png" : "jpg"}`;
  await renderStill({ composition, serveUrl, frame: s.frame ?? 0, output: out, imageFormat: sheet ? "png" : "jpeg", ...(sheet ? {} : { jpegQuality: 90 }),
    scale: sheet ? 1 : Number(scale), inputProps, chromiumOptions, chromeMode, timeoutInMilliseconds: 240000, onBrowserLog });
  console.log("still", out, ((Date.now() - t1) / 1000).toFixed(1) + "s");
}
