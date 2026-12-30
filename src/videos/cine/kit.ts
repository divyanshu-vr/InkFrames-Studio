// PROCEDURAL MODELING kit: small parts with rounded edges, joined into things that look built by hand.
// Rule of the style: no bare box and no sharp edge ever reaches the camera. A thing is 3 sizes of shape: the big form, the
// parts bolted onto it, and the bolts. Units are metres; every builder returns geometry or a Group standing on y = 0.
import * as THREE from "three";
import { RoundedBoxGeometry } from "three/examples/jsm/geometries/RoundedBoxGeometry.js";
import { mergeGeometries } from "three/examples/jsm/utils/BufferGeometryUtils.js";
import { gloss, glow, pbr } from "./mat";
import { patchIBL } from "./mat";
import { U } from "./film";
import type { V3 } from "./film";

export type Geo = THREE.BufferGeometry;
export const rng = (seed: number) => () => { seed |= 0; seed = (seed + 0x6d2b79f5) | 0; let t = Math.imul(seed ^ (seed >>> 15), 1 | seed); t = (t + Math.imul(t ^ (t >>> 7), 61 | t)) ^ t; return ((t ^ (t >>> 14)) >>> 0) / 4294967296; };
const vec = (a: V3) => new THREE.Vector3(...a);
// ---------------- shapes ----------------
export const box = (w: number, h: number, d: number, r = 0.012): Geo => new RoundedBoxGeometry(w, h, d, 2, Math.min(r, w * 0.49, h * 0.49, d * 0.49));
export const cyl = (r0: number, r1: number, h: number, seg = 24): Geo => new THREE.CylinderGeometry(r0, r1, h, seg);
export const ball = (r: number, seg = 20): Geo => new THREE.SphereGeometry(r, seg, Math.round(seg * 0.7));
/** turned on a lathe: [radius, height] from bottom to top */
export const lathe = (p: [number, number][], seg = 28): Geo => new THREE.LatheGeometry(p.map((q) => new THREE.Vector2(q[0], q[1])), seg);
export const ring = (R: number, r: number, seg = 32): Geo => new THREE.TorusGeometry(R, r, 8, seg);
export const tube = (p: V3[], r: number, seg = 8): Geo => new THREE.TubeGeometry(new THREE.CatmullRomCurve3(p.map(vec)), Math.max(6, p.length * 7), r, seg);
/** a cable hanging between two points */
export const cable = (a: V3, b: V3, sag: number, r = 0.012): Geo => tube(Array.from({ length: 9 }, (_, i) => { const t = i / 8; return [a[0] + (b[0] - a[0]) * t, a[1] + (b[1] - a[1]) * t - sag * 4 * t * (1 - t), a[2] + (b[2] - a[2]) * t] as V3; }), r, 5);
/** flat outline [x, y] pushed out along z, edges bevelled */
export const cut = (pts: [number, number][], depth: number, bevel = 0.004, holes: [number, number][][] = []): Geo => {
  const s = new THREE.Shape(pts.map((p) => new THREE.Vector2(p[0], p[1]))); for (const h of holes) s.holes.push(new THREE.Path(h.map((p) => new THREE.Vector2(p[0], p[1]))));
  const g = new THREE.ExtrudeGeometry(s, { depth, bevelEnabled: bevel > 0, bevelSize: bevel, bevelThickness: bevel, bevelSegments: 2, curveSegments: 12 }); g.translate(0, 0, -depth / 2); return g;
};
/** corrugated sheet in the x (waves) / z (length) plane */
export const corrugated = (w: number, len: number, pitch = 0.09, amp = 0.012): Geo => {
  const n = Math.round((w / pitch) * 8), g = new THREE.PlaneGeometry(w, len, n, 1); g.rotateX(-Math.PI / 2); const p = g.attributes.position as THREE.BufferAttribute;
  for (let i = 0; i < p.count; i++) p.setY(i, amp * Math.sin((p.getX(i) / pitch) * 2 * Math.PI)); g.computeVertexNormals(); return g;
};
export const put = (g: Geo, p: V3 = [0, 0, 0], r: V3 = [0, 0, 0], s: number | V3 = 1): Geo => g.applyMatrix4(new THREE.Matrix4().compose(vec(p), new THREE.Quaternion().setFromEuler(new THREE.Euler(...r)), typeof s === "number" ? new THREE.Vector3(s, s, s) : vec(s)));
/** a round bar / square beam from a to b */
export const bar = (a: V3, b: V3, r: number, seg = 10): Geo => span(cyl(r, r, 1, seg), a, b);
export const beam = (a: V3, b: V3, w: number, d = w): Geo => { const L = vec(a).distanceTo(vec(b)); return span(box(w, L, d, 0.006), a, b, 1); };
const span = (g: Geo, a: V3, b: V3, k?: number): Geo => { const A = vec(a), D = vec(b).sub(A), L = D.length(), q = new THREE.Quaternion().setFromUnitVectors(new THREE.Vector3(0, 1, 0), D.clone().normalize()); return g.applyMatrix4(new THREE.Matrix4().compose(A.addScaledVector(D, 0.5), q, new THREE.Vector3(1, k ?? L, 1))); };
/** many parts of one material become one mesh (one draw call) */
export const join = (...gs: (Geo | Geo[])[]): Geo => {
  const l = gs.flat().map((g) => { const h = g.index ? g.toNonIndexed() : g; for (const k of Object.keys(h.attributes)) if (k !== "position" && k !== "normal") h.deleteAttribute(k); return h; });
  const m = mergeGeometries(l); if (!m) throw new Error("kit.join: parts do not fit together"); return m;
};
/** bolts and rivets along a line */
export const bolts = (a: V3, b: V3, n: number, r = 0.012, axis: "x" | "y" | "z" = "z"): Geo[] => Array.from({ length: n }, (_, i) => { const t = n < 2 ? 0.5 : i / (n - 1); return put(cyl(r * 0.8, r, r * 0.8, 6), [a[0] + (b[0] - a[0]) * t, a[1] + (b[1] - a[1]) * t, a[2] + (b[2] - a[2]) * t], axis === "z" ? [Math.PI / 2, 0, 0] : axis === "x" ? [0, 0, -Math.PI / 2] : [0, 0, 0]); });

export const solid = (g: Geo, m: THREE.Material, p: V3 = [0, 0, 0], cast = true): THREE.Mesh => { const o = new THREE.Mesh(g, m); o.position.set(...p); o.castShadow = cast; o.receiveShadow = true; return o; };
export const group = (...o: THREE.Object3D[]): THREE.Group => { const g = new THREE.Group(); g.add(...o); return g; };
export type Copy = { p: V3; r?: V3; s?: number | V3 };
/** GPU INSTANCING: one model drawn hundreds of times in a single call (sleepers, stones, roof ribs, windows, crowds of things) */
export const many = (g: Geo, m: THREE.Material, l: Copy[], cast = true): THREE.InstancedMesh => {
  const o = new THREE.InstancedMesh(g, m, l.length), M = new THREE.Matrix4(), q = new THREE.Quaternion();
  l.forEach((c, i) => o.setMatrixAt(i, M.compose(vec(c.p), q.setFromEuler(new THREE.Euler(...(c.r ?? [0, 0, 0]))), typeof c.s === "number" || c.s === undefined ? new THREE.Vector3().setScalar(c.s ?? 1) : vec(c.s))));
  o.castShadow = cast; o.receiveShadow = true; o.computeBoundingSphere(); return o;
};
/** clear glass: almost nothing of its own, bright reflections */
export const glass = (tint = "#bcd0cc", op = 0.10, rough = 0.06): THREE.Material => {
  const m = new THREE.MeshStandardMaterial({ color: tint, roughness: rough, metalness: 0, transparent: true, opacity: op, depthWrite: false, side: THREE.DoubleSide, blending: THREE.CustomBlending, blendSrc: THREE.OneFactor, blendDst: THREE.OneMinusSrcAlphaFactor });
  m.onBeforeCompile = (s) => { s.uniforms.uFill = U.uFill; s.fragmentShader = patchIBL(s.fragmentShader.replace("#include <common>", "#include <common>\nuniform float uFill;"), "uFill", "1.0").replace("#include <opaque_fragment>", "gl_FragColor = vec4( totalSpecular + totalDiffuse * diffuseColor.a + totalEmissiveRadiance, diffuseColor.a );"); };
  return m;
};

// ---------------- things ----------------
/** hurricane lantern, 0.30 m, hanging from its handle at the origin. `flame` is the lit part */
export const lantern = (paint = "#5b6468"): { g: THREE.Group; flame: THREE.Mesh; at: number } => {
  const y = -0.36, iron = pbr("iron", { tint: paint, tile: 0.35, rough: 0.62, metal: 0.55, local: true, bump: 0.35, lit: 0.045 }), brass = gloss("#b98a3c", 0.32, 1, 1, 0.03);
  const tank = lathe([[0, 0], [0.066, 0], [0.074, 0.008], [0.076, 0.028], [0.07, 0.045], [0.045, 0.055], [0.034, 0.066], [0.034, 0.078]]), cap = lathe([[0.036, 0.205], [0.044, 0.208], [0.046, 0.222], [0.034, 0.232], [0.03, 0.25], [0.04, 0.254], [0.036, 0.268], [0.012, 0.276], [0, 0.277]]);
  const side = (s: number) => [tube([[s * 0.058, 0.03, 0], [s * 0.088, 0.055, 0], [s * 0.094, 0.13, 0], [s * 0.088, 0.21, 0], [s * 0.04, 0.24, 0]], 0.0075), bar([s * 0.05, 0.085, 0.045], [s * 0.05, 0.2, 0.045], 0.0022, 6), bar([s * 0.05, 0.085, -0.045], [s * 0.05, 0.2, -0.045], 0.0022, 6)];
  const body = join(tank, cap, side(1), side(-1), put(ring(0.056, 0.003), [0, 0.115, 0], [Math.PI / 2, 0, 0]), put(ring(0.052, 0.003), [0, 0.165, 0], [Math.PI / 2, 0, 0]), tube([[-0.09, 0.19, 0], [-0.085, 0.27, 0], [-0.04, 0.345, 0], [0, 0.36, 0], [0.04, 0.345, 0], [0.085, 0.27, 0], [0.09, 0.19, 0]], 0.0032));
  const burner = join(lathe([[0.03, 0.078], [0.033, 0.084], [0.028, 0.094], [0.014, 0.1], [0.008, 0.106]]), put(cyl(0.004, 0.004, 0.03, 8), [0.045, 0.082, 0], [0, 0, Math.PI / 2]), put(cyl(0.01, 0.01, 0.005, 12), [0.062, 0.082, 0], [0, 0, Math.PI / 2]));
  const globe = new THREE.Mesh(lathe([[0.032, 0.082], [0.044, 0.1], [0.05, 0.13], [0.047, 0.165], [0.037, 0.195], [0.034, 0.207]]), glass("#e8dcc0", 0.05, 0.08)); globe.castShadow = false; globe.renderOrder = 5;
  const flame = new THREE.Mesh(lathe([[0, 0], [0.006, 0.004], [0.0085, 0.014], [0.006, 0.028], [0.002, 0.042], [0, 0.047]], 14), glow("#ffb347", 26)); flame.position.y = 0.106 + y;
  const g = group(solid(put(body, [0, y, 0]), iron, [0, 0, 0], false), solid(put(burner, [0, y, 0]), brass), globe, flame); globe.position.y = y; return { g, flame, at: 0.125 + y };
};
/** enamel lamp shade on a goose-neck or a rod; light point = 0.05 under the origin */
export const shadeLamp = (rod = 0.6): THREE.Group => group(
  solid(join(lathe([[0.05, 0.11], [0.06, 0.07], [0.12, 0.05], [0.2, 0.0], [0.205, -0.006], [0.196, -0.004], [0.115, 0.042], [0.05, 0.062]]), cyl(0.035, 0.05, 0.08, 16).translate(0, 0.13, 0), bar([0, 0.15, 0], [0, 0.15 + rod, 0], 0.011)), pbr("iron", { tint: "#2e4a3e", tile: 0.6, rough: 0.5, metal: 0.2, local: true, bump: 0.3, env: 0.5 })),
  solid(ball(0.042, 14).translate(0, 0.012, 0), glow("#ffdca0", 34), [0, 0, 0], false));
/** cast-iron column of an old station, with ring mouldings and four brackets */
export const column = (h = 3.3, r = 0.062): { iron: Geo; } => {
  const p: [number, number][] = [[r * 2.5, 0], [r * 2.5, 0.10], [r * 2.15, 0.12], [r * 2.15, 0.34], [r * 1.9, 0.38], [r * 1.35, 0.42], [r * 1.5, 0.45], [r * 1.35, 0.48], [r * 1.12, 0.55], [r * 1.0, h * 0.62], [r * 1.25, h * 0.62 + 0.02], [r * 1.25, h * 0.62 + 0.06], [r, h * 0.62 + 0.08], [r * 0.92, h - 0.34], [r * 1.35, h - 0.31], [r * 1.35, h - 0.27], [r * 1.05, h - 0.24], [r * 1.5, h - 0.1], [r * 2.1, h - 0.05], [r * 2.1, h]];
  const br = (a: number) => { const q = (x: number, y: number): V3 => [Math.cos(a) * x, y, Math.sin(a) * x]; return [tube([q(r, h - 0.86), q(0.12, h - 0.62), q(0.34, h - 0.26), q(0.72, h - 0.05)], 0.018), tube([q(r, h - 0.32), q(0.16, h - 0.36), q(0.26, h - 0.28), q(0.24, h - 0.16), q(0.16, h - 0.17)], 0.011), put(ring(0.052, 0.009, 20), q(0.42, h - 0.12), [0, -a, 0])]; };
  return { iron: join(lathe(p, 20), br(0), br(Math.PI / 2), br(Math.PI), br(-Math.PI / 2), bolts([r * 2.2, 0.06, r * 1.0], [r * 2.2, 0.06, -r * 1.0], 2, 0.014, "x")) };
};
/** flat-bottomed rail, foot at y = 0, 0.15 high, along z */
export const rail = (len: number): Geo => { const p: [number, number][] = [[-0.068, 0], [0.068, 0], [0.068, 0.012], [0.02, 0.03], [0.0085, 0.045], [0.0085, 0.105], [0.034, 0.118], [0.035, 0.143], [0.026, 0.152], [-0.026, 0.152], [-0.035, 0.143], [-0.034, 0.118], [-0.0085, 0.105], [-0.0085, 0.045], [-0.02, 0.03], [-0.068, 0.012]]; return cut(p, len, 0); };
/** a broad-gauge track along z: rails (their polished top apart), sleepers, clips, stones near the camera. y = 0 is the ballast */
/** small stuff on the ground (gravel, clips): it throws no shadow anyone would see and stays out of the mirror picture */
export const low = <T extends THREE.Object3D>(o: T): T => { o.layers.set(2); return o; };
export const track = (z0: number, z1: number, stones: [number, number], gauge = 1.676, wet = 0.12): THREE.Group => {
  const L = z1 - z0, zc = (z0 + z1) / 2, n = Math.floor(L / 0.65), R = rng(5), sl: Copy[] = [], cl: Copy[] = [], st: Copy[] = [], hw = gauge / 2 + 0.036;
  for (let i = 0; i < n; i++) { const z = z0 + (i + 0.5) * 0.65; sl.push({ p: [(R() - 0.5) * 0.05, -0.005 + (R() - 0.5) * 0.02, z], r: [0, (R() - 0.5) * 0.03, 0] }); for (const s of [-1, 1]) for (const q of [-1, 1]) cl.push({ p: [s * hw + q * 0.082, 0.085, z], r: [0, q > 0 ? 0 : Math.PI, 0] }); }
  for (let i = 0, k = Math.round((stones[1] - stones[0]) * 620); i < k; i++) { const x = (R() - 0.5) * 3.9, a = Math.abs(x); st.push({ p: [x, 0.012 + R() * 0.05 - Math.max(0, a - 1.35) * 0.35, stones[0] + R() * (stones[1] - stones[0])], r: [R() * 6, R() * 6, R() * 6], s: [0.6 + R() * 0.8, 0.5 + R() * 0.5, 0.6 + R() * 0.7] }); }
  const rock = new THREE.IcosahedronGeometry(0.031, 1), pp = rock.attributes.position as THREE.BufferAttribute; for (let i = 0; i < pp.count; i++) { const q = new THREE.Vector3().fromBufferAttribute(pp, i), k = 0.72 + 0.5 * Math.abs(Math.sin(q.x * 62 + 1.1) * Math.cos(q.y * 74 - 0.6) + 0.5 * Math.sin(q.z * 88 + q.x * 40)); pp.setXYZ(i, q.x * k, q.y * k, q.z * k); } rock.computeVertexNormals();
  const bed = cut([[-3.1, -0.9], [3.1, -0.9], [1.75, 0.0], [-1.75, 0.0]], L, 0);
  return group(solid(put(bed, [0, 0, zc]), pbr("ballast", { wet, rough: 0.9 })), many(box(2.75, 0.13, 0.25, 0.014), pbr("wood", { tint: "#8a7a6c", rough: 1, wet: 0.18, rot: true }), sl), low(many(join(box(0.05, 0.016, 0.075, 0.004), put(cyl(0.013, 0.013, 0.03, 6), [0.002, 0.018, 0])), pbr("iron", { tint: "#5a3a28", metal: 0.6, local: true }), cl, false)),
    ...[-1, 1].flatMap((s) => [solid(put(rail(L), [s * hw, 0.06, zc]), pbr("iron", { tint: "#4a2f22", metal: 0.55, rough: 0.9, tile: 0.8 })), solid(put(box(0.05, 0.004, L, 0.0019), [s * hw, 0.2125, zc]), gloss("#b9bcc0", 0.16, 1))]), low(many(rock, pbr("ballast", { tile: 0.45, rough: 0.8, bump: 0.7, tint: "#d9d4cc" }), st, false)));
};
/** slatted platform bench with cast-iron ends */
export const bench = (w = 1.7): THREE.Group => {
  const end = (x: number) => [tube([[x, 0, 0.24], [x, 0.2, 0.2], [x, 0.41, 0.23], [x, 0.44, 0.0], [x, 0.42, -0.2]], 0.018), tube([[x, 0, -0.26], [x, 0.24, -0.2], [x, 0.44, -0.2], [x, 0.7, -0.27], [x, 0.93, -0.34]], 0.018), tube([[x, 0.44, 0.2], [x, 0.62, 0.22], [x, 0.66, 0.1], [x, 0.64, -0.24]], 0.015), tube([[x, 0.2, 0.2], [x, 0.14, 0.02], [x, 0.2, -0.2]], 0.012)];
  return group(solid(join(end(-w / 2 + 0.1), end(w / 2 - 0.1), end(0)), pbr("iron", { tint: "#23302c", metal: 0.6, rough: 0.7 })), solid(join(...[0.19, 0.1, 0.01, -0.08].map((z) => put(box(w, 0.028, 0.075, 0.008), [0, 0.462, z])), ...[0.56, 0.68, 0.8].map((y, i) => put(box(w, 0.082, 0.024, 0.008), [0, y, -0.235 - i * 0.042], [-0.32, 0, 0]))), pbr("wood", { tint: "#b08a62", rot: true, rough: 0.75, wet: 0.08 })));
};
/** tin trunk, wooden crate, milk can: the luggage of an Indian platform */
export const trunk = (w = 0.8, h = 0.34, d = 0.45, col = "#2f5d52"): THREE.Group => group(solid(join(box(w, h * 0.72, d, 0.012).translate(0, h * 0.36, 0), box(w + 0.014, h * 0.28, d + 0.014, 0.012).translate(0, h * 0.86, 0)), pbr("iron", { tint: col, metal: 0.25, rough: 0.6, tile: 0.7 })),
  solid(join(...[-1, 1].flatMap((s) => [put(box(0.03, h * 1.02, d + 0.026, 0.004), [s * w * 0.32, h * 0.5, 0]), put(box(0.07, 0.07, 0.02, 0.006), [s * w * 0.46, 0.04, d / 2 + 0.004]), put(ring(0.04, 0.006, 16), [s * (w / 2 + 0.012), h * 0.5, 0], [0, Math.PI / 2, 0])]), put(box(0.07, 0.09, 0.02, 0.005), [0, h * 0.7, d / 2 + 0.012])), gloss("#8d7a4e", 0.42, 0.9, 0.5)));
export const crate = (w = 0.6, h = 0.5, d = 0.5): THREE.Mesh => solid(join(box(w - 0.03, h - 0.02, d - 0.03, 0.004).translate(0, h / 2, 0), ...[0, 1, 2, 3].flatMap((i) => [-1, 1].flatMap((s) => [put(box(w, h / 4 - 0.012, 0.02, 0.004), [0, (i + 0.5) * (h / 4), (s * d) / 2]), put(box(0.02, h / 4 - 0.012, d, 0.004), [(s * w) / 2, (i + 0.5) * (h / 4), 0])])), ...[-1, 1].flatMap((a) => [-1, 1].map((b) => put(box(0.06, h, 0.024, 0.004), [a * (w / 2 - 0.035), h / 2, b * (d / 2 + 0.014)])))), pbr("wood", { tile: 0.9, rot: true, tint: "#c9a77c" }));
export const milkcan = (): THREE.Mesh => solid(join(lathe([[0, 0], [0.15, 0], [0.16, 0.015], [0.16, 0.4], [0.15, 0.44], [0.1, 0.53], [0.095, 0.58], [0.12, 0.59], [0.125, 0.62], [0.11, 0.64], [0.04, 0.655], [0, 0.655]]), put(ring(0.05, 0.008, 16), [0.165, 0.42, 0], [0, 0, 0]), put(ring(0.05, 0.008, 16), [-0.165, 0.42, 0])), pbr("iron", { tint: "#9aa0a0", metal: 0.85, rough: 0.55, tile: 0.5 }));
/** telegraph pole with cross arms and insulators */
export const pole = (h = 6.5): THREE.Group => group(solid(join(cyl(0.07, 0.11, h, 12).translate(0, h / 2, 0), ...[0.25, 0.75].map((y) => put(box(1.5, 0.09, 0.07, 0.01), [0, h - y, 0.08])), bar([0.5, h - 0.27, 0.08], [0.02, h - 1.0, 0.02], 0.012), bar([-0.5, h - 0.27, 0.08], [-0.02, h - 1.0, 0.02], 0.012)), pbr("wood", { tint: "#6b5a4a", local: true })),
  solid(join(...[0.25, 0.75].flatMap((y) => [-0.65, -0.35, 0.35, 0.65].map((x) => put(lathe([[0.012, 0], [0.012, 0.05], [0.034, 0.055], [0.036, 0.085], [0.022, 0.095], [0.03, 0.115], [0.014, 0.135], [0, 0.137]], 12), [x, h - y + 0.045, 0.08])))), gloss("#d9e2de", 0.18)));
/** semaphore-style signal post with lit lens; `lens(col)` recolours it */
export const signal = (h = 5.2): { g: THREE.Group; arm: THREE.Object3D; lens: THREE.Mesh } => {
  const arm = group(solid(join(box(1.15, 0.24, 0.02, 0.006).translate(-0.62, 0, 0), box(0.16, 0.3, 0.05, 0.02)), pbr("iron", { tint: "#b32018", local: true, metal: 0.1, rough: 0.6 })), solid(put(box(0.12, 0.242, 0.024, 0.004), [-0.98, 0, 0]), pbr("iron", { tint: "#e8e4da", local: true, metal: 0.1 }))), lens = solid(put(cyl(0.085, 0.085, 0.03, 20), [0.2, -0.1, 0.09], [Math.PI / 2, 0, 0]), glow("#ff2a14", 30), [0, 0, 0], false);
  arm.position.set(-0.08, h - 0.35, 0.1); const post = solid(join(beam([-0.14, 0, 0], [-0.05, h, 0], 0.045), beam([0.14, 0, 0], [0.05, h, 0], 0.045), ...Array.from({ length: Math.floor(h / 0.42) }, (_, i) => { const a = 0.14 - (0.09 * (i * 0.42)) / h, s = i % 2 ? 1 : -1; return bar([-a * s, i * 0.42, 0], [a * s, (i + 1) * 0.42, 0], 0.009, 6); }), lathe([[0.03, h], [0.05, h + 0.06], [0.02, h + 0.12], [0.035, h + 0.2], [0, h + 0.34]], 12), put(box(0.16, 0.2, 0.16, 0.02), [0.14, h - 0.45, 0.03])), pbr("iron", { tint: "#d8d4c8", metal: 0.2, rough: 0.7 }));
  lens.position.set(-0.08, h - 0.35, 0.02); return { g: group(post, arm, lens), arm, lens };
};
