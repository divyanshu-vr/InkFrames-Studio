// Downloaded ship candidates for the colachel look-dev, normalised to the procedural ship's frame (+z = bow, y = 0 =
// waterline) and converted to the engine's toon shading (twoTone Lambert).
//  - PBR base-colour maps can get a "toon restyle" (saturate / contrast on a canvas); normal / ARM maps are dropped.
//  - RE-SHADE (v2 review): flat toon colours by material name, plus object-space paint done in the shader: a colour
//    band between two heights (the buff chequer band of Company / Navy ships), plank seams, a copper bottom below the
//    waterline with a black boot-top line. So a realistic model is judged in OUR look, not in its stock textures.
//  - Our own CPU-cloth sails can be hung from the model's yards (yards found as connected components of the spar
//    mesh), its furled sails hidden; its flag is replaced by our ensign + pennant; rocket scuttles are placed on the
//    hull by raycasting.
//  - Rigging meshes go on NOINK (thin ropes under the outline pass become a doubled black mess). The waterline
//    outline for the ocean's foam is measured from the mesh itself.
import * as THREE from "three";
import { GLTFLoader } from "three/examples/jsm/loaders/GLTFLoader.js";
import { staticFile } from "remotion";
import { twoTone } from "../tughlaq/shade";
import type { Surf } from "../tughlaq/shade";
import { NOINK } from "../tughlaq/ink";
import { HULL_N } from "./ocean";
import { clothGeo, sailTex } from "./ship_proc";
import type { Cloth } from "./ship_proc";
import { eicFlagTex, redEnsignTex, scuttleGeo } from "./ship_v2";

export type ShipLike = {
  root: THREE.Group;
  dims: { halfL: number; halfB: number };
  waterline: number[];
  update(t: number): void;
  /** rocket scuttle muzzles in ship space (Erebus variants) */
  scuttles?: { p: THREE.Vector3; n: THREE.Vector3 }[];
};
/** flat toon re-paint of one source material; band / seams / copper heights are in the model's own units */
export type Reshade = { color: string; surf?: Surf; band?: [number, number, string]; seams?: "y" | "x"; copper?: number; emissive?: string; hide?: boolean };
export type GlbCfg = {
  file: string; label: string;
  /** scale to this overall length along z (m), yaw so the bow points +z (rad), lift so the waterline is at y = 0 (m, after scaling) */
  length: number; yaw: number; lift: number;
  /** texture restyle (CSS filter on a canvas) and flat colour overrides by material name */
  filter?: string; colors?: Record<string, string>;
  /** node / mesh names to put on NOINK and darken (rigging), and names to hide */
  rigging?: RegExp; hide?: RegExp;
  reshade?: Record<string, Reshade>;
  /** replace the model's sails with ours, hung from the yards of this spar material */
  ourSails?: { yardMat: string; furled: RegExp; deckY: number };
  /** our ensign on a staff over the taffrail (model units: staff foot) and a pennant at the main truck */
  ensign?: { foot: [number, number, number]; kind: "eic" | "red"; pennantAt?: [number, number, number] };
  /** rocket scuttles: a row at height y between z0 and z1 (model units), n a side */
  scuttles?: { y: number; z0: number; z1: number; n: number };
};
const BOUNTY_RESHADE: Record<string, Reshade> = {
  Hull__Bordganger: { color: "#221e1d", surf: { rough: 0.6 }, band: [2.35, 3.55, "#d6b064"], seams: "y", copper: 0.25 },
  Hull__SvarteBordganger1: { color: "#1b1817", surf: { rough: 0.55 }, band: [2.35, 3.55, "#d6b064"], seams: "y", copper: 0.25 },
  Hull__material: { color: "#e3b33f", surf: { metal: 1, rough: 0.34 } },
  Hull__AkterMatr: { color: "#e3b33f", surf: { metal: 1, rough: 0.34 } },
  Hull__Bronse: { color: "#c9993c", surf: { metal: 1, rough: 0.4 } },
  Hull__Plain: { color: "#6b4a33", surf: { rough: 0.75 } },
  Hull__Dekk: { color: "#d9b074", surf: { rough: 0.8 }, seams: "x" },
  Hull__Raud: { color: "#b8322a", surf: { rough: 0.8 } },
  Hull__Hvit: { color: "#efe8d6", surf: { rough: 0.7 } },
  Hull__JernBLank: { color: "#2b2a2d", surf: { metal: 1, rough: 0.5 } },
  Hull__Glass_Vindu: { color: "#22406a", surf: { rough: 0.15, spec: 0.08 } },
  Hull__Glass_lampe: { color: "#ffd98a", emissive: "#ffb444" },
  Hull__lambert1: { color: "#555555" },
  MastsSpars__Bordganger: { color: "#c99a5c", surf: { rough: 0.7 } },
  MastsSpars__SvarteBordganger1: { color: "#1b1817" },
  MastsSpars__Hvit: { color: "#efe8d6" },
  MastsSpars__JernBLank: { color: "#2b2a2d", surf: { metal: 1, rough: 0.5 } },
  MastsSpars__Plain: { color: "#6b4a33" },
  Sails__Seil: { color: "#efe3c6", surf: { rough: 0.95, sheen: 0.3 } },
  Flag__Flag: { color: "#ffffff", hide: true },
};
export const GLB_SHIPS: Record<string, GlbCfg> = {
  pinnace: { file: "colachel/lab/pinnace.glb", label: "Poly Haven Ship Pinnace (CC0)", length: 46, yaw: 0, lift: -0.2, filter: "saturate(1.55) contrast(1.12) brightness(1.08)", rigging: /rigging/i },
  quaternius: { file: "colachel/lab/quaternius_sailship.glb", label: "Quaternius Sail Ship (CC0)", length: 44, yaw: 0, lift: -1.7,
    colors: { Wood: "#8a4a2a", DarkWood: "#3a2a20", LightWood: "#d2a066", Fabric: "#f1e6c8", DarkRed: "#b8322a" } },
  kenney: { file: "colachel/lab/kenney_ship_large.glb", label: "Kenney Pirate Kit ship-large (CC0)", length: 40, yaw: 0, lift: -2.3 },
  /** HMS Bounty by Arkikon (sketchfab.com/ragnar), CC BY 4.0, via the Objaverse mirror; re-shaded as a Company ship */
  bounty: { file: "colachel/lab/bounty.glb", label: "HMS Bounty, Arkikon (CC BY 4.0), re-shaded", length: 43.5 * 1.12, yaw: 0, lift: 0, rigging: /rigging/i,
    reshade: BOUNTY_RESHADE, ourSails: { yardMat: "MastsSpars__Bordganger", furled: /Sails/i, deckY: 2.6 },
    ensign: { foot: [0, 5.0, -14.55], kind: "eic", pennantAt: [0.05, 30.9, 0.6] } },
  bountyErebus: { file: "colachel/lab/bounty.glb", label: "HMS Bounty as Erebus (re-shaded, scuttles)", length: 43.5 * 1.12, yaw: 0, lift: 0, rigging: /rigging/i,
    reshade: BOUNTY_RESHADE, ensign: { foot: [0, 5.0, -14.55], kind: "red", pennantAt: [0.05, 30.9, 0.6] },
    scuttles: { y: 1.75, z0: -8.5, z1: 10.5, n: 9 } },
};

const restyle = (t: THREE.Texture, filter: string) => {
  const img = t.image as CanvasImageSource & { width: number; height: number };
  if (!img || !img.width) return t;
  const cv = document.createElement("canvas"); cv.width = img.width; cv.height = img.height;
  const g = cv.getContext("2d")!; g.filter = filter; g.drawImage(img, 0, 0);
  const c = new THREE.CanvasTexture(cv);
  c.flipY = t.flipY; c.colorSpace = THREE.SRGBColorSpace; c.wrapS = t.wrapS; c.wrapT = t.wrapT; c.anisotropy = 8;
  c.offset.copy(t.offset); c.repeat.copy(t.repeat); c.rotation = t.rotation; c.center.copy(t.center);
  return c;
};
/** a re-shaded toon material: flat colour, object-space band, plank seams and copper (in the model's own units) */
const reshadeMat = (key: string, r: Reshade) => {
  const m = twoTone(new THREE.MeshLambertMaterial({ color: new THREE.Color(r.color), side: THREE.DoubleSide,
    ...(r.emissive ? { emissive: new THREE.Color(r.emissive), emissiveIntensity: 0.3 } : {}) }), 1, r.surf ?? { rough: 0.8 });
  if (!r.band && !r.seams && r.copper === undefined) return m;
  const prev = m.onBeforeCompile, band = r.band;
  const bc = band ? new THREE.Color(band[2]) : new THREE.Color();
  m.onBeforeCompile = (sh, rr) => {
    prev.call(m, sh, rr);
    sh.uniforms.uBandC = { value: bc };
    sh.vertexShader = sh.vertexShader.replace("#include <common>", "#include <common>\nvarying vec3 vObj;")
      .replace("#include <begin_vertex>", "#include <begin_vertex>\nvObj = position;");
    sh.fragmentShader = sh.fragmentShader.replace("#include <common>", "#include <common>\nvarying vec3 vObj; uniform vec3 uBandC;")
      .replace("#include <map_fragment>", `#include <map_fragment>
  {
    ${band ? `float bk = smoothstep(${(band[0] - 0.02).toFixed(3)}, ${(band[0] + 0.02).toFixed(3)}, vObj.y) * (1.0 - smoothstep(${(band[1] - 0.02).toFixed(3)}, ${(band[1] + 0.02).toFixed(3)}, vObj.y));
    diffuseColor.rgb = mix(diffuseColor.rgb, uBandC, bk);
    float edge = max(1.0 - smoothstep(0.0, 0.035, abs(vObj.y - ${band[0].toFixed(3)})), 1.0 - smoothstep(0.0, 0.035, abs(vObj.y - ${band[1].toFixed(3)})));
    diffuseColor.rgb *= 1.0 - 0.85 * edge;` : ""}
    ${r.seams ? `float sv = fract(${r.seams === "y" ? "vObj.y / 0.3" : "vObj.x / 0.25"});
    diffuseColor.rgb *= 1.0 - 0.32 * (1.0 - smoothstep(0.0, 0.07, min(sv, 1.0 - sv)));` : ""}
    ${r.copper !== undefined ? `float cu = 1.0 - smoothstep(${(r.copper - 0.03).toFixed(3)}, ${(r.copper + 0.03).toFixed(3)}, vObj.y);
    vec2 pl = vec2(vObj.z / 1.2 + 0.5 * floor(vObj.y / 0.36), vObj.y / 0.36);
    float seam = max(smoothstep(0.93, 0.98, fract(pl.x)), smoothstep(0.9, 0.97, fract(pl.y)));
    vec3 copper = mix(vec3(0.52, 0.2, 0.07), vec3(0.24, 0.42, 0.3), 0.18 * fract(sin(dot(floor(pl), vec2(12.9898, 78.233))) * 43758.5453)) * (1.0 - 0.35 * seam);
    diffuseColor.rgb = mix(diffuseColor.rgb, copper, cu);
    diffuseColor.rgb = mix(diffuseColor.rgb, vec3(0.012), smoothstep(${(r.copper - 0.01).toFixed(3)}, ${(r.copper + 0.02).toFixed(3)}, vObj.y) * (1.0 - smoothstep(${(r.copper + 0.09).toFixed(3)}, ${(r.copper + 0.12).toFixed(3)}, vObj.y)));` : ""}
  }`);
  };
  m.customProgramCacheKey = () => "reshade1_" + key;
  return m;
};

const cache = new Map<string, Promise<THREE.Group | null>>();
/** load one candidate (once per page) */
export const loadGlbShip = (key: string) => {
  const cfg = GLB_SHIPS[key];
  if (!cfg) return Promise.resolve(null);
  let p = cache.get(cfg.file);
  if (!p) {
    p = new GLTFLoader().loadAsync(staticFile(cfg.file)).then((g) => g.scene as THREE.Group).catch((e) => { console.error("ship_glb: " + cfg.file, e); return null; });
    cache.set(cfg.file, p);
  }
  return p;
};

/** yards of a spar mesh: welded connected components that are long across the ship and short in y / z */
const findYards = (mesh: THREE.Mesh) => {
  const pa = mesh.geometry.attributes.position, ix = mesh.geometry.index;
  const key = new Map<string, number>(), weld = new Int32Array(pa.count), v = new THREE.Vector3();
  for (let i = 0; i < pa.count; i++) {
    v.fromBufferAttribute(pa, i);
    const k = `${Math.round(v.x * 200)}|${Math.round(v.y * 200)}|${Math.round(v.z * 200)}`;
    let id = key.get(k); if (id === undefined) { id = key.size; key.set(k, id); } weld[i] = id;
  }
  const par = Array.from({ length: key.size }, (_, i) => i), find = (a: number): number => { while (par[a] !== a) { par[a] = par[par[a]]; a = par[a]; } return a; };
  const tri = ix ? (ix.array as ArrayLike<number>) : Array.from({ length: pa.count }, (_, i) => i);
  for (let t = 0; t < tri.length; t += 3) { const a = find(weld[tri[t]]), b = find(weld[tri[t + 1]]), c = find(weld[tri[t + 2]]); par[b] = a; par[find(c)] = a; }
  const boxes = new Map<number, THREE.Box3>();
  mesh.updateMatrixWorld(true);
  for (let i = 0; i < pa.count; i++) {
    const r = find(weld[i]); let b = boxes.get(r); if (!b) { b = new THREE.Box3(); boxes.set(r, b); }
    b.expandByPoint(v.fromBufferAttribute(pa, i).applyMatrix4(mesh.matrixWorld));
  }
  const yards: { a: THREE.Vector3; b: THREE.Vector3; c: THREE.Vector3 }[] = [];
  for (const b of boxes.values()) {
    const s = b.getSize(new THREE.Vector3()), c = b.getCenter(new THREE.Vector3());
    if (s.x > 3.5 && s.y < 1.2 && s.z < 1.6) yards.push({ a: new THREE.Vector3(b.min.x, c.y, c.z), b: new THREE.Vector3(b.max.x, c.y, c.z), c });
  }
  return yards;
};

export class GlbShip implements ShipLike {
  readonly root = new THREE.Group();
  dims = { halfL: 21, halfB: 5.5 };
  waterline: number[] = new Array(HULL_N).fill(0);
  scuttles: { p: THREE.Vector3; n: THREE.Vector3 }[] = [];
  private cloth: Cloth[] = [];
  private wind = new THREE.Vector3(-0.34, 0, 1).normalize();
  constructor(src: THREE.Group, cfg: GlbCfg) {
    const model = src.clone(true);
    model.rotation.y = cfg.yaw;
    const wrap = new THREE.Group(); wrap.add(model); wrap.updateMatrixWorld(true);
    const box = new THREE.Box3().setFromObject(wrap), size = box.getSize(new THREE.Vector3());
    const k = cfg.length / Math.max(size.z, 1e-3);
    model.scale.multiplyScalar(k);
    wrap.updateMatrixWorld(true);
    const b2 = new THREE.Box3().setFromObject(wrap), c = b2.getCenter(new THREE.Vector3());
    // the source's own y = 0 (scaled) is the waterline guess, shifted by cfg.lift
    model.position.set(-c.x, cfg.lift, -c.z);
    wrap.updateMatrixWorld(true);
    const mats = new Map<THREE.Material, THREE.Material>();
    const conv = (m: THREE.Material) => {
      let o = mats.get(m);
      if (!o) {
        const rs = cfg.reshade?.[m.name];
        if (rs) o = reshadeMat((cfg.file + m.name).replace(/\W/g, "_"), rs);
        else {
          const s = m as THREE.MeshStandardMaterial, over = cfg.colors?.[m.name];
          const map = s.map ? (cfg.filter ? restyle(s.map, cfg.filter) : s.map) : null;
          o = twoTone(new THREE.MeshLambertMaterial({ color: over ? new THREE.Color(over) : s.color?.clone() ?? new THREE.Color("#ffffff"), map,
            side: s.side, alphaTest: s.alphaTest > 0 && s.map ? s.alphaTest : 0 }), 1, { rough: 0.8 });
        }
        mats.set(m, o);
      }
      return o;
    };
    const ropeMat = twoTone(new THREE.MeshLambertMaterial({ color: "#2a1c14" }), 1, { rough: 0.9 });
    let yardMesh: THREE.Mesh | null = null, hullMesh: THREE.Mesh[] = [];
    model.traverse((o) => {
      const mesh = o as THREE.Mesh;
      if (!mesh.isMesh) return;
      const name = mesh.name + " " + (mesh.parent?.name ?? ""), mname = (mesh.material as THREE.Material).name ?? "";
      if (cfg.hide && cfg.hide.test(name)) { mesh.visible = false; return; }
      if (cfg.reshade?.[mname]?.hide) { mesh.visible = false; return; }
      if (cfg.ourSails && cfg.ourSails.furled.test(name)) { mesh.visible = false; return; }
      mesh.castShadow = true; mesh.receiveShadow = true;
      if (cfg.rigging && cfg.rigging.test(name)) { mesh.material = ropeMat; mesh.layers.set(NOINK); return; }
      if (cfg.ourSails && mname === cfg.ourSails.yardMat) yardMesh = mesh;
      if (/Bordganger/.test(mname) && /^Hull/.test(mname)) hullMesh.push(mesh);
      mesh.material = Array.isArray(mesh.material) ? mesh.material.map(conv) : conv(mesh.material);
    });
    this.root.add(wrap);
    // dims + waterline from the mesh: vertices within 0.5 m of y = 0, max |x| per station along z
    wrap.updateMatrixWorld(true);
    const bb = new THREE.Box3().setFromObject(wrap);
    const z0 = bb.min.z, z1 = bb.max.z, wl = new Array(HULL_N).fill(0), v = new THREE.Vector3();
    let zLo = Infinity, zHi = -Infinity;
    model.traverse((o) => {
      const mesh = o as THREE.Mesh;
      if (!mesh.isMesh || !mesh.visible || mesh.layers.mask === 1 << NOINK) return;
      const pa = mesh.geometry.attributes.position;
      for (let i = 0; i < pa.count; i += 1) {
        v.fromBufferAttribute(pa, i).applyMatrix4(mesh.matrixWorld);
        if (Math.abs(v.y) > 0.5) continue;
        const u = (v.z - z0) / (z1 - z0), j = Math.round(u * (HULL_N - 1));
        if (j >= 0 && j < HULL_N) { wl[j] = Math.max(wl[j], Math.abs(v.x)); zLo = Math.min(zLo, v.z); zHi = Math.max(zHi, v.z); }
      }
    });
    let dz = 0;
    if (isFinite(zLo)) {
      const out = new Array(HULL_N).fill(0);
      for (let i = 0; i < HULL_N; i++) { const z = zLo + ((zHi - zLo) * i) / (HULL_N - 1), j = Math.round(((z - z0) / (z1 - z0)) * (HULL_N - 1)); out[i] = wl[Math.max(0, Math.min(HULL_N - 1, j))]; }
      this.waterline = out;
      this.dims = { halfL: (zHi - zLo) / 2, halfB: Math.max(...out) };
      dz = -(zLo + zHi) / 2;
      model.position.z += dz;
      wrap.updateMatrixWorld(true);
    }
    // model units -> ship space
    const toShip = (p: [number, number, number]) => new THREE.Vector3(...p).applyMatrix4(model.matrixWorld);
    // our sails on the model's yards
    if (cfg.ourSails && yardMesh) this.hangSails(findYards(yardMesh), toShip([0, cfg.ourSails.deckY, 0]).y);
    // our ensign + pennant
    if (cfg.ensign) {
      const f = toShip(cfg.ensign.foot), top = f.clone().add(new THREE.Vector3(0, 5.6, -1.9));
      const staff = new THREE.Mesh(new THREE.CylinderGeometry(0.07, 0.1, f.distanceTo(top), 8).translate(0, f.distanceTo(top) / 2, 0)
        .applyQuaternion(new THREE.Quaternion().setFromUnitVectors(new THREE.Vector3(0, 1, 0), top.clone().sub(f).normalize())).translate(f.x, f.y, f.z),
        twoTone(new THREE.MeshLambertMaterial({ color: "#c99a5c" }), 1, { rough: 0.7 }));
      staff.castShadow = true; this.root.add(staff);
      this.flag(top.clone().add(new THREE.Vector3(0, -0.1, 0)), 3.0, cfg.ensign.kind === "red" ? 5.4 : 4.6, cfg.ensign.kind === "red" ? redEnsignTex() : eicFlagTex(), 0.4);
      if (cfg.ensign.pennantAt) this.pennant(toShip(cfg.ensign.pennantAt), 12, 0.75);
    }
    // rocket scuttles by raycasting the hull planking from outside
    if (cfg.scuttles && hullMesh.length) {
      const s = cfg.scuttles, rc = new THREE.Raycaster(), geos: Record<string, THREE.BufferGeometry[]> = { hole: [], lid: [], lidIn: [], head: [] };
      for (let i = 0; i < s.n; i++) for (const sd of [-1, 1]) {
        const p = toShip([0, s.y, s.z0 + ((s.z1 - s.z0) * i) / (s.n - 1)]);
        rc.set(new THREE.Vector3(sd * 30, p.y, p.z), new THREE.Vector3(-sd, 0, 0));
        const hit = rc.intersectObjects(hullMesh, false)[0];
        if (!hit) continue;
        const n = new THREE.Vector3(sd, 0, 0);
        if (hit.face) { n.copy(hit.face.normal).transformDirection(hit.object.matrixWorld); if (n.x * sd < 0) n.negate(); n.y = 0; n.normalize(); }
        const g = scuttleGeo(hit.point, n, 0.36, true);
        for (const kk of Object.keys(geos)) geos[kk].push(g[kk as keyof typeof g]);
        this.scuttles.push({ p: hit.point.clone().addScaledVector(n, 0.3), n });
      }
      const mk = (gs: THREE.BufferGeometry[], col: string, s2: Surf = { rough: 0.8 }) => { if (!gs.length) return; const m = new THREE.Mesh(mergeAll(gs), twoTone(new THREE.MeshLambertMaterial({ color: col }), 1, s2)); m.castShadow = true; this.root.add(m); };
      mk(geos.hole, "#120c0a"); mk(geos.lid, "#1b1817"); mk(geos.lidIn, "#b8322a"); mk(geos.head, "#2b2a2d", { metal: 1, rough: 0.5 });
    }
  }
  private hangSails(yards: { a: THREE.Vector3; b: THREE.Vector3; c: THREE.Vector3 }[], deckY: number) {
    // group yards into masts by z, lowest first; the bowsprit's spritsail yard (far forward) is left bare
    const zMax = Math.max(...yards.map((y) => y.c.z));
    const masts: (typeof yards)[] = [];
    for (const y of yards.filter((q) => q.c.z < zMax - 0.5 || yards.length < 4).sort((a, b) => a.c.z - b.c.z)) {
      const m = masts.find((g) => Math.abs(g[0].c.z - y.c.z) < 2.2); if (m) m.push(y); else masts.push([y]);
    }
    const sailM = twoTone(new THREE.MeshLambertMaterial({ map: sailTex(), side: THREE.DoubleSide }), 1, { rough: 0.95, sheen: 0.35, wrap: 0.18 });
    for (const g of masts) {
      g.sort((a, b) => a.c.y - b.c.y);
      g.forEach((top, k) => {
        const lowCourse = k === 0;
        const bl = lowCourse ? top.a.clone().setY(deckY + 2.2).addScaledVector(new THREE.Vector3(1, 0, 0), -0.3) : g[k - 1].a.clone().add(new THREE.Vector3(0.6, 0.25, 0));
        const br = lowCourse ? top.b.clone().setY(deckY + 2.2).addScaledVector(new THREE.Vector3(1, 0, 0), 0.3) : g[k - 1].b.clone().add(new THREE.Vector3(-0.6, 0.25, 0));
        if (top.c.y - bl.y < 1.5) return;
        const corners: [THREE.Vector3, THREE.Vector3, THREE.Vector3, THREE.Vector3] = [top.a.clone().add(new THREE.Vector3(0.2, -0.25, 0.25)), top.b.clone().add(new THREE.Vector3(-0.2, -0.25, 0.25)), br.add(new THREE.Vector3(0, 0, 0.25)), bl.add(new THREE.Vector3(0, 0, 0.25))];
        const { g: geo, base, S, T } = clothGeo(corners, 14, 10);
        const mesh = new THREE.Mesh(geo, sailM); mesh.castShadow = true; mesh.receiveShadow = true; this.root.add(mesh);
        const width = corners[0].distanceTo(corners[1]), height = corners[0].distanceTo(corners[3]), depth = (lowCourse ? 0.17 : 0.15) * Math.max(width, height * 0.8), ph = this.cloth.length * 1.37;
        const shape = lowCourse ? (s: number, t: number) => Math.sin(Math.PI * s) ** 0.8 * Math.sin(Math.PI * (0.1 + 0.78 * t)) ** 0.85 : (s: number, t: number) => Math.sin(Math.PI * s) ** 0.8 * Math.sin(Math.PI * t) ** 0.85;
        this.cloth.push({ mesh, base, s: S, t: T, nw: 14, nh: 10, dir: this.wind.clone(), disp: (s, t, time) => depth * shape(s, t) * (1 + 0.035 * Math.sin(time * 1.3 + ph)) + 0.06 * Math.max(0, 1 - Math.min(s, 1 - s) * 5) * t * Math.sin(time * 9 - t * 6 + s * 4 + ph) });
      });
    }
  }
  private flag(hoist: THREE.Vector3, h: number, w: number, tex: THREE.Texture, ph: number) {
    const fly = this.wind.clone().setY(0).normalize();
    const c: [THREE.Vector3, THREE.Vector3, THREE.Vector3, THREE.Vector3] = [hoist.clone(), hoist.clone().addScaledVector(fly, w), hoist.clone().addScaledVector(fly, w).add(new THREE.Vector3(0, -h, 0)), hoist.clone().add(new THREE.Vector3(0, -h, 0))];
    const { g, base, S, T } = clothGeo(c, 18, 10);
    const mesh = new THREE.Mesh(g, twoTone(new THREE.MeshLambertMaterial({ map: tex, side: THREE.DoubleSide }), 1, { rough: 0.9, sheen: 0.3, wrap: 0.2 }));
    mesh.castShadow = true; this.root.add(mesh);
    const side = new THREE.Vector3(0, 1, 0).cross(fly).normalize();
    this.cloth.push({ mesh, base, s: S, t: T, nw: 18, nh: 10, dir: side, side: new THREE.Vector3(0, -1, 0),
      disp: (s, t, time) => s * (0.32 * h) * Math.sin(time * 6.5 - s * 7.5 + ph) + s * s * 0.12 * h * Math.sin(time * 11 - s * 13 + t * 2 + ph),
      sdisp: (s, _t, time) => s * s * 0.1 * h * (1 + Math.sin(time * 2.1 + ph)) });
  }
  private pennant(at: THREE.Vector3, len: number, w: number) {
    const fly = this.wind.clone().setY(0).normalize();
    const c: [THREE.Vector3, THREE.Vector3, THREE.Vector3, THREE.Vector3] = [at.clone(), at.clone().addScaledVector(fly, len).add(new THREE.Vector3(0, -w * 0.45, 0)), at.clone().addScaledVector(fly, len).add(new THREE.Vector3(0, -w * 0.55, 0)), at.clone().add(new THREE.Vector3(0, -w, 0))];
    const { g, base, S, T } = clothGeo(c, 24, 2);
    const tex = (() => { const cv = document.createElement("canvas"); cv.width = 256; cv.height = 32; const x = cv.getContext("2d")!; x.fillStyle = "#b22234"; x.fillRect(0, 0, 256, 16); x.fillStyle = "#f2efe6"; x.fillRect(0, 16, 256, 16); const t = new THREE.CanvasTexture(cv); t.colorSpace = THREE.SRGBColorSpace; return t; })();
    const mesh = new THREE.Mesh(g, twoTone(new THREE.MeshLambertMaterial({ map: tex, side: THREE.DoubleSide }), 1, { rough: 0.9 }));
    mesh.castShadow = true; this.root.add(mesh);
    const side = new THREE.Vector3(0, 1, 0).cross(fly).normalize();
    this.cloth.push({ mesh, base, s: S, t: T, nw: 24, nh: 2, dir: side, side: new THREE.Vector3(0, -1, 0),
      disp: (s, _t, time) => s * 1.1 * Math.sin(time * 5.2 - s * 9), sdisp: (s, _t, time) => s * s * 0.8 * (0.8 + 0.4 * Math.sin(time * 1.7)) });
  }
  update(t: number) {
    for (const c of this.cloth) {
      const pa = c.mesh.geometry.attributes.position as THREE.BufferAttribute, p = pa.array as Float32Array;
      for (let k = 0; k < c.s.length; k++) {
        const s = c.s[k], tt = c.t[k], d = c.disp(s, tt, t), e = c.sdisp ? c.sdisp(s, tt, t) : 0;
        p[k * 3] = c.base[k * 3] + c.dir.x * d + (c.side ? c.side.x * e : 0);
        p[k * 3 + 1] = c.base[k * 3 + 1] + c.dir.y * d + (c.side ? c.side.y * e : 0);
        p[k * 3 + 2] = c.base[k * 3 + 2] + c.dir.z * d + (c.side ? c.side.z * e : 0);
      }
      pa.needsUpdate = true; c.mesh.geometry.computeVertexNormals(); c.mesh.geometry.computeBoundingSphere();
    }
  }
}
import { mergeGeometries } from "three/examples/jsm/utils/BufferGeometryUtils.js";
const mergeAll = (gs: THREE.BufferGeometry[]) => mergeGeometries(gs.map((g) => (g.index ? g.toNonIndexed() : g)));
