// Tughlaq GLB normaliser (ASSETS pass, 2026-11-04). Makes any glTF/GLB engine-ready for src/videos/tughlaq (plain
// GLTFLoader + build.ts toLambert): metres, +Y up, origin at the base centre (one wrapper node), no draco / meshopt /
// KTX2 / webp, textures <= --maxtex, only the base-colour map kept (the engine ignores normal/ORM/emissive), vertex
// colours baked into per-colour materials (toLambert drops COLOR_0), Kenney-recolour material names avoided,
// spec-gloss converted, optional clip de-dup (Quaternius "AnimalArmature|X" duplicates) and recolour by material name.
// It lives OUTSIDE the project's packages. One-time setup (any folder, e.g. %TEMP%/gltools):
//   npm init -y && npm i @gltf-transform/core@4 @gltf-transform/extensions@4 @gltf-transform/functions@4 draco3dgltf meshoptimizer
//   copy this file there, then: node tughlaq_glb_norm.mjs <in.gltf|glb> <out.glb> [options]
// Options: --scale s | --height h | --size x:metres | --max longest_side   --yaw deg  --rotx deg  --maxtex 1024
//          --dedupe-anims  --keep-anims re  --drop-anims re  --color "Main=#E7E2D6,Main_Light=#9C978C"
//          --bounds minx,miny,minz,maxx,maxy,maxz (posed bounds of a skinned model, original units)  --keep-pbr --keep-vcol
// The exact command for every model in public/tughlaq/models is in shorts/tughlaq/assets/ASSETS.md.
import { NodeIO } from "@gltf-transform/core";
import { ALL_EXTENSIONS } from "@gltf-transform/extensions";
import { prune, dedup, getBounds, textureCompress, metalRough } from "@gltf-transform/functions";
import { createRequire } from "node:module";
const req = createRequire(import.meta.url);
// use the sharp build that @gltf-transform/functions (ndarray-pixels) loads: two libvips copies in one process break
const sharp = (() => { try { return req("ndarray-pixels/node_modules/sharp"); } catch { return req("sharp"); } })();
import draco3d from "draco3dgltf";
import { MeshoptDecoder } from "meshoptimizer";
import path from "node:path";

const [inp, out, ...rest] = process.argv.slice(2);
const opt = {};
for (let i = 0; i < rest.length; i++) {
  const k = rest[i].replace(/^--/, "");
  const v = rest[i + 1] && !rest[i + 1].startsWith("--") ? rest[++i] : true;
  opt[k] = v;
}
await MeshoptDecoder.ready;
const io = new NodeIO().registerExtensions(ALL_EXTENSIONS).registerDependencies({ "draco3d.decoder": await draco3d.createDecoderModule(), "meshopt.decoder": MeshoptDecoder });
const doc = await io.read(inp);
const root = doc.getRoot();
// the engine's GLTFLoader has no draco / meshopt / KTX2 decoders: drop the compression extensions (data is decoded on read)
for (const e of root.listExtensionsUsed()) if (/draco|meshopt/i.test(e.extensionName)) e.dispose();
if (root.listExtensionsUsed().some((e) => /basisu|ktx/i.test(e.extensionName))) { console.error("KTX2/basisu textures: unsupported"); process.exit(3); }
// three r150+ dropped KHR_materials_pbrSpecularGlossiness: convert to metal/rough so the base colour survives
if (root.listExtensionsUsed().some((e) => e.extensionName === "KHR_materials_pbrSpecularGlossiness")) await doc.transform(metalRough());
// the engine (build.ts toLambert) only reads baseColor (+ map, side, alphaTest): drop the other PBR maps (smaller files)
if (!opt["keep-pbr"]) for (const m of root.listMaterials()) {
  m.setNormalTexture(null).setOcclusionTexture(null).setMetallicRoughnessTexture(null).setEmissiveTexture(null);
}
// build.ts toLambert recolours Kenney material names (grass, wood, stone, dirt, leafs...): avoid collisions
const RECOLOR = new Set(["leafsGreen", "grass", "leafsDark", "woodBark", "woodInner", "wood", "woodDark", "dirt", "stone"]);
for (const m of root.listMaterials()) if (RECOLOR.has(m.getName())) m.setName(m.getName() + "_glb");

// ---- vertex colours: the engine ignores COLOR_0. Few flat colours per primitive -> split by colour into materials
// whose baseColorFactor carries the colour (Quaternius "_Vertex" trim materials); many (AO / gradients) -> dropped.
if (!opt["keep-vcol"]) {
  const buf = root.listBuffers()[0] || doc.createBuffer();
  const el = [];
  for (const mesh of root.listMeshes()) for (const prim of mesh.listPrimitives()) {
    const col = prim.getAttribute("COLOR_0");
    if (!col) continue;
    const pos = prim.getAttribute("POSITION"), idx = prim.getIndices(), ia = idx ? idx.getArray() : null;
    const nTri = (idx ? idx.getCount() : pos.getCount()) / 3;
    const key = (i) => { col.getElement(i, el); return [0, 1, 2].map((c) => Math.round(el[c] * 50) / 50).join(","); };
    const groups = new Map();
    for (let t = 0; t < nTri; t++) {
      const a = ia ? ia[3 * t] : 3 * t, b = ia ? ia[3 * t + 1] : 3 * t + 1, c = ia ? ia[3 * t + 2] : 3 * t + 2;
      const k = key(a);
      if (!groups.has(k)) groups.set(k, []);
      groups.get(k).push(a, b, c);
    }
    const allWhite = groups.size === 1 && [...groups.keys()][0] === "1,1,1";
    if (groups.size > 8 || allWhite) { prim.setAttribute("COLOR_0", null); continue; }
    for (const [k, list] of groups) {
      const p2 = prim.clone();
      p2.setAttribute("COLOR_0", null);
      p2.setIndices(doc.createAccessor().setType("SCALAR").setArray(new Uint32Array(list)).setBuffer(buf));
      const [r, g, b] = k.split(",").map(Number);
      const src = prim.getMaterial();
      const m2 = src ? src.clone() : doc.createMaterial("vcol");
      const f = m2.getBaseColorFactor();
      m2.setBaseColorFactor([f[0] * r, f[1] * g, f[2] * b, f[3]]).setName((m2.getName() || "m") + "_vc");
      p2.setMaterial(m2);
      mesh.addPrimitive(p2);
    }
    mesh.removePrimitive(prim);
    prim.dispose();
  }
}

// ---- recolour by material name: --color "Main=#E7E2D6,Main_Light=#9C978C" (sRGB hex -> linear baseColorFactor) ----
if (opt.color) {
  const lin = (c) => (c <= 0.04045 ? c / 12.92 : Math.pow((c + 0.055) / 1.055, 2.4));
  for (const kv of String(opt.color).split(",")) {
    const [n, hex] = kv.split("=");
    const h = hex.replace("#", ""), rgb = [0, 2, 4].map((i) => lin(parseInt(h.slice(i, i + 2), 16) / 255));
    for (const m of root.listMaterials()) if (m.getName() === n) m.setBaseColorFactor([...rgb, m.getBaseColorFactor()[3]]);
  }
}
// ---- animations ----
const anims = root.listAnimations();
if (opt["dedupe-anims"]) {
  const seen = new Map();
  for (const a of anims) {
    const base = a.getName().replace(/^.*\|/, "");
    if (seen.has(base)) { a.dispose(); continue; }
    seen.set(base, a); a.setName(base);
  }
}
for (const a of root.listAnimations()) {
  if (opt["keep-anims"] && !new RegExp(opt["keep-anims"]).test(a.getName())) a.dispose();
  else if (opt["drop-anims"] && new RegExp(opt["drop-anims"]).test(a.getName())) a.dispose();
}

// ---- materials to drop (e.g. a ground plane baked into the model) ----
if (opt["drop-mats"]) {
  const re = new RegExp(opt["drop-mats"]);
  for (const mesh of root.listMeshes()) for (const prim of mesh.listPrimitives()) {
    const m = prim.getMaterial();
    if (m && re.test(m.getName())) prim.dispose();
  }
}

// ---- transform: wrap every scene root in one node T * Ry * Rx * S ----
const scene = root.getDefaultScene() || root.listScenes()[0];
let b;
if (opt.bounds) { const v = String(opt.bounds).split(",").map(Number); b = { min: v.slice(0, 3), max: v.slice(3, 6) }; }
else b = getBounds(scene);
const deg = (d) => (Number(d || 0) * Math.PI) / 180;
const yaw = deg(opt.yaw), rx = deg(opt.rotx);
// corners of the box after Rx then Ry (scale applied after we know the size)
const corners = [];
for (const x of [b.min[0], b.max[0]]) for (const y of [b.min[1], b.max[1]]) for (const z of [b.min[2], b.max[2]]) {
  const y1 = y * Math.cos(rx) - z * Math.sin(rx), z1 = y * Math.sin(rx) + z * Math.cos(rx);
  const x2 = x * Math.cos(yaw) + z1 * Math.sin(yaw), z2 = -x * Math.sin(yaw) + z1 * Math.cos(yaw);
  corners.push([x2, y1, z2]);
}
const mn = [0, 1, 2].map((i) => Math.min(...corners.map((c) => c[i]))), mx = [0, 1, 2].map((i) => Math.max(...corners.map((c) => c[i])));
const size = mx.map((v, i) => v - mn[i]);
let s = 1;
if (opt.scale) s = Number(opt.scale);
else if (opt.height) s = Number(opt.height) / size[1];
else if (opt.size) { const [ax, m] = String(opt.size).split(":"); s = Number(m) / size["xyz".indexOf(ax)]; }
else if (opt.max) s = Number(opt.max) / Math.max(...size);
const T = [-(mn[0] + mx[0]) / 2 * s, -mn[1] * s, -(mn[2] + mx[2]) / 2 * s];
// quaternion for Ry(yaw) * Rx(rx)
const qy = [0, Math.sin(yaw / 2), 0, Math.cos(yaw / 2)], qx = [Math.sin(rx / 2), 0, 0, Math.cos(rx / 2)];
const qm = (a, c) => [a[3] * c[0] + a[0] * c[3] + a[1] * c[2] - a[2] * c[1], a[3] * c[1] - a[0] * c[2] + a[1] * c[3] + a[2] * c[0],
  a[3] * c[2] + a[0] * c[1] - a[1] * c[0] + a[2] * c[3], a[3] * c[3] - a[0] * c[0] - a[1] * c[1] - a[2] * c[2]];
const q = qm(qy, qx);
const wrap = doc.createNode(path.basename(out, ".glb") + "_root").setTranslation(T).setRotation(q).setScale([s, s, s]);
for (const n of scene.listChildren()) { scene.removeChild(n); wrap.addChild(n); }
scene.addChild(wrap);
if (opt["merge-scene"]) for (const sc of root.listScenes()) if (sc !== scene) sc.dispose();

// ---- textures: <= maxtex, keep format ----
const maxtex = Number(opt.maxtex || 2048);
await doc.transform(dedup(), prune({ keepAttributes: false }));
for (const t of root.listTextures()) {
  const img = t.getImage(), sz = t.getSize(), mime = t.getMimeType();
  if (!img || !sz) continue;
  const k = Math.min(1, maxtex / Math.max(sz[0], sz[1]));
  if (k >= 1 && mime !== "image/webp") continue;
  const W = Math.max(1, Math.round(sz[0] * k)), H = Math.max(1, Math.round(sz[1] * k));
  let buf;
  try {
    const s = sharp(Buffer.from(img)).resize(W, H);
    buf = mime === "image/jpeg" ? await s.jpeg({ quality: 90 }).toBuffer() : await s.png({ compressionLevel: 9 }).toBuffer();
  } catch (e) {
    // some PNGs (palette / odd colour types) trip sharp's colourspace step: decode to raw RGBA first
    const { data, info } = await sharp(Buffer.from(img)).ensureAlpha().raw().toBuffer({ resolveWithObject: true });
    const s = sharp(data, { raw: { width: info.width, height: info.height, channels: 4 } }).resize(W, H);
    buf = mime === "image/jpeg" ? await s.flatten().jpeg({ quality: 90 }).toBuffer() : await s.png({ compressionLevel: 9 }).toBuffer();
    console.error("texture fallback", t.getURI() || t.getName(), String(e.message).slice(0, 60));
  }
  t.setImage(new Uint8Array(buf));
  if (mime === "image/webp") { t.setMimeType("image/png"); if (t.getURI()) t.setURI(t.getURI().replace(/\.webp$/i, ".png")); }
}
for (const e of root.listExtensionsUsed()) if (e.extensionName === "EXT_texture_webp") e.dispose();
await io.write(out, doc);
const nb = getBounds(doc.getRoot().getDefaultScene() || doc.getRoot().listScenes()[0]);
const r3 = (a) => a.map((v) => Math.round(v * 1000) / 1000);
console.log(JSON.stringify({ out: path.basename(out), scale: +s.toPrecision(5), srcSize: r3(size), size: r3(nb.max.map((v, i) => v - nb.min[i])), min: r3(nb.min),
  anims: doc.getRoot().listAnimations().map((a) => a.getName()), tex: doc.getRoot().listTextures().map((t) => `${t.getMimeType()} ${t.getSize()?.join("x")}`) }));
