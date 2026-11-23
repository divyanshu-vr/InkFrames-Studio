// HERO PROPS (owner SETS-B): every hero prop of the village and the school is placed through heroProp(name, ...).
// When a modelled asset exists at public/rockets/models/<name>.glb it is loaded (GLTFLoader, Remotion waits with
// delayRender), its materials become the world's two-tone Lambert, it is scaled to the prop's target size and set
// on the same anchor (base on the anchor's y = 0, centred on its x / z, facing the anchor's +z). Otherwise the
// procedural fallback builds the prop into the set's batch as before. Drop a GLB in that folder and re-render: no code
// change. Names (and the box each one is fitted to, in metres, w x h x d along the anchor's x / y / z) are listed in
// HERO_FIT; animated props (bellows bag, balance, fan) return their group so the set keeps animating it.
import * as THREE from "three";
import { GLTFLoader } from "three/examples/jsm/loaders/GLTFLoader.js";
import { getStaticFiles, staticFile, delayRender, continueRender } from "remotion";
import { twoTone } from "../shade";

export type Fit = { w: number; h: number; d: number; mode?: "height" | "contain" };
/** hero props and their target boxes (procedural sizes); mode "height" scales to h only, "contain" fits w x h x d */
export const HERO_FIT: Record<string, Fit> = {
  // village
  anvil_block: { w: 0.44, h: 0.48, d: 0.44, mode: "contain" },      // a small iron BLOCK sunk in a log (no horned European anvil)
  bellows: { w: 0.8, h: 0.3, d: 0.42, mode: "contain" },            // one sheepskin bag, neck toward -x
  hearth: { w: 0.95, h: 0.32, d: 0.95, mode: "contain" },           // clay hearth mound with the coal bed
  takht: { w: 1.86, h: 0.43, d: 1.3, mode: "contain" },             // the money changer's platform with sheet + bolster
  balance: { w: 0.8, h: 1.15, d: 0.36, mode: "contain" },           // hanging beam balance, hook at the top
  tripod_balance: { w: 1.7, h: 2.6, d: 1.7, mode: "contain" },
  well: { w: 2.6, h: 2.4, d: 2.6, mode: "contain" },                 // charas well head (parapet + frame)
  cart: { w: 2.2, h: 1.6, d: 5.2, mode: "contain" },                 // bullock cart, draw pole toward +z
  charpai: { w: 1.9, h: 0.45, d: 0.9, mode: "contain" },
  hitching_post: { w: 1.5, h: 1.55, d: 1.2, mode: "contain" },
  // school
  desk_bench: { w: 2.0, h: 0.8, d: 1.05, mode: "contain" },         // dual desk + bench, kids face -z
  teacher_desk: { w: 1.3, h: 0.78, d: 0.65, mode: "contain" },
  fan: { w: 1.25, h: 0.5, d: 1.25, mode: "contain" },               // ceiling fan, hangs from its top
  blackboard: { w: 3.6, h: 1.5, d: 0.12, mode: "contain" },
  counter: { w: 4.2, h: 1.05, d: 0.7, mode: "contain" },            // canteen counter with the glass case
  steel_cupboard: { w: 0.9, h: 1.9, d: 0.5, mode: "contain" },
};

const path = (n: string) => `rockets/models/${n}.glb`;
let files: Set<string> | null = null;
const fileSet = () => {
  if (!files) { try { files = new Set(getStaticFiles().map((f) => f.name.replace(/\\/g, "/"))); } catch { files = new Set(); } }
  return files;
};
/** is a modelled asset available for this hero prop? */
export const hasHero = (name: string) => fileSet().has(path(name));
const ready = new Map<string, THREE.Object3D | null>();
const pending = new Map<string, Promise<THREE.Object3D | null>>();
const load = (name: string) => {
  let p = pending.get(name);
  if (!p) {
    const h = delayRender(`hero model ${name}`);
    p = new GLTFLoader().loadAsync(staticFile(path(name)))
      .then((g) => { ready.set(name, g.scene); return g.scene as THREE.Object3D; })
      .catch((e) => { console.warn(`heroprops: ${path(name)} failed to load (${String(e).slice(0, 120)}); using the procedural prop`); ready.set(name, null); return null; })
      .finally(() => continueRender(h));
    pending.set(name, p);
  }
  return p;
};
// preload every modelled hero prop that exists (Remotion holds the first frame until they are in)
for (const n of Object.keys(HERO_FIT)) if (hasHero(n)) load(n);

const mats = new Map<string, THREE.Material>();
const conv = (m: THREE.Material): THREE.Material => {
  let l = mats.get(m.uuid);
  if (!l) {
    const s = m as THREE.MeshStandardMaterial;
    l = twoTone(new THREE.MeshLambertMaterial({ color: s.color?.clone() ?? new THREE.Color("#ffffff"), map: s.map ?? null, side: s.side, alphaTest: s.alphaTest, transparent: s.transparent, opacity: s.opacity }));
    mats.set(m.uuid, l);
  }
  return l;
};
/** clone a loaded scene, convert its materials and fit it into the box (base at y = 0, centred on x / z) */
export const fitModel = (src: THREE.Object3D, fit: Fit) => {
  const o = src.clone(true);
  o.traverse((c) => {
    const m = c as THREE.Mesh;
    if (m.isMesh) { m.material = Array.isArray(m.material) ? m.material.map(conv) : conv(m.material); m.castShadow = true; m.receiveShadow = true; }
  });
  o.updateMatrixWorld(true);
  const box = new THREE.Box3().setFromObject(o), size = box.getSize(new THREE.Vector3()), c = box.getCenter(new THREE.Vector3());
  const s = fit.mode === "height" ? fit.h / Math.max(1e-3, size.y) : Math.min(fit.w / Math.max(1e-3, size.x), fit.h / Math.max(1e-3, size.y), fit.d / Math.max(1e-3, size.z));
  const g = new THREE.Group();
  o.scale.multiplyScalar(s); o.position.set(-c.x * s, -box.min.y * s, -c.z * s);
  g.add(o);
  return g;
};
/** place a hero prop on `anchor` (world matrix: base point + facing). With a GLB: returns its group (already in
 *  `parent`, animate it if you like); without: runs `fallback` (procedural, usually into the set's batch) and returns
 *  null. `fit` defaults to HERO_FIT[name]. */
export const heroProp = (name: string, parent: THREE.Object3D, anchor: THREE.Matrix4, fallback: () => void, fit: Fit = HERO_FIT[name] ?? { w: 1, h: 1, d: 1 }): THREE.Group | null => {
  if (!hasHero(name)) { fallback(); return null; }
  const g = new THREE.Group();
  g.name = "hero:" + name; g.matrixAutoUpdate = false; g.matrix.copy(anchor);
  parent.add(g);
  const r = ready.get(name);
  if (r) g.add(fitModel(r, fit));
  else if (r === null) { parent.remove(g); fallback(); return null; }
  else {
    const h = delayRender(`hero place ${name}`);
    load(name).then((s) => { if (s) g.add(fitModel(s, fit)); }).finally(() => continueRender(h));
  }
  return g;
};
/** names of hero props that have a modelled asset (for the report / debugging) */
export const heroesPresent = () => Object.keys(HERO_FIT).filter(hasHero);
