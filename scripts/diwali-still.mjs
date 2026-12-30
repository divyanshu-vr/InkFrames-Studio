// usage: node scripts/diwali-still.mjs <entry.tsx> <composition> <outPrefix> '<json specs>' [scale]
//   specs: [{"name":"a","frame":100}, {"name":"b","props":{"set":"hub","light":"night","view":"default","t":2}}]
// Bundles ONCE, then renders every spec to <outPrefix><name>.jpg (GPU via ANGLE). Temp files stay on D:.
import { chromeMode, chromiumOptions } from "./browser.mjs";
import fs from "node:fs";
import path from "node:path";
const TMP = decodeURIComponent(new URL("../remotion-tmp", import.meta.url).pathname).replace(/^\/(?=[A-Za-z]:)/, "");
fs.mkdirSync(TMP, { recursive: true }); process.env.TEMP = process.env.TMP = TMP;
const { bundle } = await import("@remotion/bundler");
const { renderStill, selectComposition } = await import("@remotion/renderer");
const [entry, comp, prefix, specsJson, scale = "0.5"] = process.argv.slice(2);
const specs = JSON.parse(specsJson);
fs.mkdirSync(path.dirname(path.resolve(prefix + "x")), { recursive: true });
const t0 = Date.now();
const serveUrl = await bundle({ entryPoint: path.resolve(entry), publicDir: path.resolve("public") });
console.log("bundled in", ((Date.now() - t0) / 1000).toFixed(1) + "s");
const onBrowserLog = (l) => { if (l.type === "error" || l.type === "warning") { const s = l.text.slice(0, 300); if (!/THREE\.(Clock|WebGLShadowMap)/.test(s)) console.log(`[${l.type}]`, s); } };
for (const s of specs) {
  const t1 = Date.now();
  const inputProps = s.props ?? {};
  const composition = await selectComposition({ serveUrl, id: comp, inputProps, chromiumOptions, chromeMode });
  const out = `${prefix}${s.name}.${comp === "CastSheet" ? "png" : "jpg"}`;
  await renderStill({ composition, serveUrl, frame: s.frame ?? 0, output: out, imageFormat: comp === "CastSheet" ? "png" : "jpeg", ...(comp === "CastSheet" ? {} : { jpegQuality: 90 }),
    scale: comp === "CastSheet" ? 1 : Number(scale), inputProps, chromiumOptions, chromeMode, timeoutInMilliseconds: 240000, onBrowserLog });
  console.log("still", out, ((Date.now() - t1) / 1000).toFixed(1) + "s");
}
