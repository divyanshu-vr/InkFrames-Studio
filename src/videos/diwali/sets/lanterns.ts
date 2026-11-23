// Festive dressing shared by the street sets (hub, goa, pol, kolkata): akash kandil star lanterns, round paper /
// red-glass lanterns, fairy-light strands (instanced HDR bulbs with twinkle / chase), marigold ropes, torans with
// mango leaves, painted rangoli / alpana floors, and the hero diya (inked clay lamp + detailed HDR flame).
// Self-lit parts (paper, bulbs, flames) are unlit HDR colours on NOINK (bloom makes them glow); the clay, rope and
// leaves are world materials (two-tone + lamp glow + ink). Everything animated is a pure function of the story time.
import * as THREE from "three";
import { mergeGeometries } from "three/examples/jsm/utils/BufferGeometryUtils.js";
import { NOINK } from "../ink";
import { lam, Batch, V } from "../build";
import { ctex, rng } from "../paint";
import type { V3, GlowPoint } from "./types";

type R = () => number;
type G = CanvasRenderingContext2D;
const TAU = Math.PI * 2;
const U = (r: R, a: number, b: number) => a + (b - a) * r();
const pick = <T,>(r: R, a: T[]) => a[Math.floor(r() * a.length) % a.length];
/** deterministic hash in [0, 1) */
export const hash = (i: number, s = 0) => { const v = Math.sin(i * 127.1 + s * 311.7) * 43758.5453; return v - Math.floor(v); };
const lin = (hex: string, k = 1): THREE.Vector3 => { const c = new THREE.Color(hex); return new THREE.Vector3(c.r * k, c.g * k, c.b * k); };

// ---------------- curves ----------------
/** points on a hanging cord from a to b with a parabolic sag s (m) at the middle */
export const sag = (a: V3, b: V3, s: number, n = 16): THREE.Vector3[] => {
  const out: THREE.Vector3[] = [];
  for (let i = 0; i <= n; i++) {
    const t = i / n;
    out.push(new THREE.Vector3(a[0] + (b[0] - a[0]) * t, a[1] + (b[1] - a[1]) * t - s * 4 * t * (1 - t), a[2] + (b[2] - a[2]) * t));
  }
  return out;
};
/** scallops: a chain of sagging spans through the anchor points (festoons along an eave) */
export const festoon = (anchors: V3[], s: number, n = 10) => {
  const out: THREE.Vector3[] = [];
  for (let i = 0; i + 1 < anchors.length; i++) {
    const seg = sag(anchors[i], anchors[i + 1], s, n);
    out.push(...(i ? seg.slice(1) : seg));
  }
  return out;
};
/** resample a polyline every `step` metres (positions + running length) */
const resample = (pts: THREE.Vector3[], step: number) => {
  const out: { p: THREE.Vector3; s: number }[] = [];
  let acc = 0, next = step * 0.5;
  for (let i = 1; i < pts.length; i++) {
    const a = pts[i - 1], b = pts[i], L = a.distanceTo(b);
    while (next <= acc + L) { out.push({ p: a.clone().lerp(b, (next - acc) / Math.max(L, 1e-6)), s: next }); next += step; }
    acc += L;
  }
  return out;
};

// ---------------- fairy lights ----------------
const BULB_VS = /* glsl */ `
attribute vec3 aCol; attribute vec3 aPh;
uniform float uTime;
varying vec3 vCol;
void main() {
  // aPh: x = twinkle phase, y = chase position along the strand (m), z = mode (0 steady twinkle, 1 chase, 2 alternate)
  float tw = 0.78 + 0.22 * sin( uTime * ( 2.1 + 1.3 * aPh.x ) + aPh.x * 6.2831 );
  float ch = 0.3 + 0.7 * smoothstep( 0.25, 0.5, abs( fract( aPh.y * 1.6 - uTime * 0.9 ) - 0.5 ) * 2.0 );
  float al = mod( floor( aPh.y * 4.0 + 0.5 ) + floor( uTime * 1.5 ), 2.0 ) < 0.5 ? 1.0 : 0.35;
  float k = aPh.z < 0.5 ? tw : ( aPh.z < 1.5 ? ch : al );
  vCol = aCol * k;
  gl_Position = projectionMatrix * modelViewMatrix * instanceMatrix * vec4( position, 1.0 );
}`;
const BULB_FS = /* glsl */ `
varying vec3 vCol;
void main() { gl_FragColor = vec4( vCol, 1.0 ); }`;

export type StrandSpec = {
  pts: THREE.Vector3[];
  /** bulb spacing (m) */
  step?: number;
  /** colours cycled along the strand (sRGB hex), times gain (HDR) */
  cols?: string[]; gain?: number;
  /** 0 steady twinkle, 1 chase, 2 alternate blink */
  mode?: number;
  /** bulb radius (m) */
  size?: number;
  /** draw the dark wire */
  wire?: boolean;
};
export const WARM = ["#ffd27a", "#ffc25a", "#ffe0a0"];
export const MULTI = ["#ff4a3a", "#ffc52e", "#3fd36b", "#3f8cff", "#ff5fc4", "#ffb12e"];
export const REDGOLD = ["#ff3324", "#ffbf2a", "#ff3324", "#ff7a1c"];

/** fairy-light strands: one InstancedMesh of tiny HDR bulbs (NOINK), plus thin dark wires */
export class Bulbs {
  readonly group = new THREE.Group();
  private u = { uTime: { value: 0 } };
  constructor(strands: StrandSpec[], detail = 1) {
    const P: { p: THREE.Vector3; c: THREE.Vector3; ph: V3; r: number }[] = [];
    const wire: number[] = [];
    let si = 0;
    for (const s of strands) {
      const cols = (s.cols ?? WARM).map((h) => lin(h, s.gain ?? 3.2)), step = s.step ?? 0.18;
      resample(s.pts, step).forEach((q, i) => P.push({ p: q.p, c: cols[i % cols.length], ph: [hash(si * 997 + i, 3), q.s, s.mode ?? 0], r: s.size ?? 0.02 }));
      if (s.wire !== false) for (let i = 1; i < s.pts.length; i++) { const a = s.pts[i - 1], b = s.pts[i]; wire.push(a.x, a.y + 0.004, a.z, b.x, b.y + 0.004, b.z); }
      si++;
    }
    if (P.length) {
      const geo = new THREE.IcosahedronGeometry(1, detail);
      const col = new Float32Array(P.length * 3), ph = new Float32Array(P.length * 3);
      const mesh = new THREE.InstancedMesh(geo, new THREE.ShaderMaterial({ uniforms: this.u, vertexShader: BULB_VS, fragmentShader: BULB_FS, fog: false }), P.length);
      const m4 = new THREE.Matrix4(), q = new THREE.Quaternion(), s3 = new THREE.Vector3();
      P.forEach((b, i) => {
        mesh.setMatrixAt(i, m4.compose(b.p, q, s3.setScalar(b.r)));
        col.set([b.c.x, b.c.y, b.c.z], i * 3); ph.set(b.ph, i * 3);
      });
      geo.setAttribute("aCol", new THREE.InstancedBufferAttribute(col, 3));
      geo.setAttribute("aPh", new THREE.InstancedBufferAttribute(ph, 3));
      mesh.frustumCulled = false; mesh.layers.set(NOINK); mesh.castShadow = false; mesh.receiveShadow = false;
      this.group.add(mesh);
    }
    if (wire.length) {
      const g = new THREE.BufferGeometry();
      g.setAttribute("position", new THREE.Float32BufferAttribute(wire, 3));
      const l = new THREE.LineSegments(g, new THREE.LineBasicMaterial({ color: "#14101c", transparent: true, opacity: 0.55, fog: true }));
      l.layers.set(NOINK); l.frustumCulled = false;
      this.group.add(l);
    }
  }
  update(t: number) { this.u.uTime.value = t; }
}

// ---------------- akash kandil (paper star lanterns) and round lanterns ----------------
const KANDIL_VS = /* glsl */ `
attribute vec3 aB;
varying vec3 vB; varying vec3 vN; varying vec3 vV;
void main() {
  vB = aB;
  vec4 mv = modelViewMatrix * vec4( position, 1.0 );
  vN = normalize( normalMatrix * normal ); vV = normalize( -mv.xyz );
  gl_Position = projectionMatrix * mv;
}`;
const KANDIL_FS = /* glsl */ `
uniform vec3 uCol; uniform vec3 uHot; uniform vec3 uTrim; uniform float uGain;
varying vec3 vB; varying vec3 vN; varying vec3 vV;
void main() {
  float apex = vB.x;                                                     // 1 at the face apex .. 0 on the outline
  float rim = 1.0 - smoothstep( 0.07, 0.12, apex );                      // paper border along the star outline
  float crease = 1.0 - smoothstep( 0.018, 0.04, min( vB.y, vB.z ) );     // fold lines apex -> points
  vec3 c = mix( uCol, uHot, smoothstep( 0.35, 1.0, apex ) );             // hot centre (the lamp inside)
  c *= 0.62 + 0.38 * abs( dot( normalize( vN ), normalize( vV ) ) );     // faces turned to the lens read brighter
  c = mix( c, uTrim, max( rim * 0.9, crease * 0.55 ) );
  gl_FragColor = vec4( c * uGain, 1.0 );
}`;
/** 3D paper star: n points, front and back apexes; per-vertex barycentrics (aB) for borders and fold lines */
const starGeo = (n = 5, R = 1, r = 0.46, D = 0.36) => {
  const pos: number[] = [], bar: number[] = [], nor: number[] = [];
  const out: THREE.Vector3[] = [];
  for (let k = 0; k < 2 * n; k++) { const a = Math.PI / 2 + (k * Math.PI) / n, rad = k % 2 ? r : R; out.push(new THREE.Vector3(Math.cos(a) * rad, Math.sin(a) * rad, 0)); }
  const F = new THREE.Vector3(0, 0, D), B = new THREE.Vector3(0, 0, -D), e1 = new THREE.Vector3(), e2 = new THREE.Vector3();
  for (let k = 0; k < 2 * n; k++) {
    const a = out[k], b = out[(k + 1) % (2 * n)];
    for (const [ap, v1, v2] of [[F, a, b], [B, b, a]] as const) {
      pos.push(ap.x, ap.y, ap.z, v1.x, v1.y, v1.z, v2.x, v2.y, v2.z);
      bar.push(1, 0, 0, 0, 1, 0, 0, 0, 1);
      const nn = e1.subVectors(v1, ap).cross(e2.subVectors(v2, ap)).normalize();
      for (let j = 0; j < 3; j++) nor.push(nn.x, nn.y, nn.z);
    }
  }
  const g = new THREE.BufferGeometry();
  g.setAttribute("position", new THREE.Float32BufferAttribute(pos, 3));
  g.setAttribute("normal", new THREE.Float32BufferAttribute(nor, 3));
  g.setAttribute("aB", new THREE.Float32BufferAttribute(bar, 3));
  return g;
};
/** lantern ball (round paper lantern / red-glass lantern): lathe with ribs, barycentric-free (aB = apex from v) */
const ballGeo = (ribs = 10) => {
  const pts: THREE.Vector2[] = [];
  for (let i = 0; i <= 12; i++) { const a = -Math.PI / 2 + (i / 12) * Math.PI; pts.push(new THREE.Vector2(Math.max(0.0001, Math.cos(a) * 0.5), Math.sin(a) * 0.62)); }
  const g = new THREE.LatheGeometry(pts, ribs * 2).toNonIndexed();
  const n = g.attributes.position.count, bar = new Float32Array(n * 3), p = g.attributes.position;
  for (let i = 0; i < n; i++) {
    const x = p.getX(i), y = p.getY(i), z = p.getZ(i), a = Math.atan2(z, x), rib = Math.abs(Math.cos((a * ribs) / 2));
    bar[i * 3] = 0.55 + 0.45 * Math.sqrt(Math.max(0, 1 - (y / 0.62) ** 2)) * (1 - 0.6 * rib ** 8); // bright in the middle, rib lines darker
    bar[i * 3 + 1] = 0.5; bar[i * 3 + 2] = 0.5;
  }
  g.setAttribute("aB", new THREE.BufferAttribute(bar, 3));
  return g;
};
const STAR = starGeo(5), STAR6 = starGeo(6, 1, 0.55, 0.34), BALL = ballGeo(10);
const tailGeo = new THREE.PlaneGeometry(1, 1, 1, 4).translate(0, -0.5, 0);

export type KandilSpec = {
  /** where the lantern centre hangs */
  p: V3;
  /** paper colour (sRGB) */
  col: string;
  /** star radius (m) */
  size?: number;
  kind?: "star" | "star6" | "ball";
  /** cord length up to the hook (m) */
  hang?: number;
  /** yaw (rad) of the star face */
  yaw?: number;
  /** HDR gain */
  gain?: number;
  /** core colour override (red glass: an orange core instead of the default near-white) */
  hot?: string;
  /** light radius on walls / faces (0 = none) */
  light?: number;
};
type KandilObj = { g: THREE.Group; s: KandilSpec; seed: number; tails: THREE.Mesh[] };
const KCOL: Record<string, { hot: string; trim: string }> = {};
const hotOf = (col: string) => { const c = new THREE.Color(col); const h = c.clone().lerp(new THREE.Color("#fff3c8"), 0.6); return "#" + h.getHexString(); };
const trimOf = (col: string) => { const c = new THREE.Color(col); return "#" + c.clone().multiplyScalar(0.28).getHexString(); };

/** a set of hanging lanterns (stars / balls) that sway gently; each can light the walls / faces around it */
export class Kandils {
  readonly group = new THREE.Group();
  private list: KandilObj[] = [];
  constructor(specs: KandilSpec[]) {
    const cord = new THREE.MeshBasicMaterial({ color: "#1a1420", fog: true });
    specs.forEach((s, i) => {
      const k0 = KCOL[s.col] ?? (KCOL[s.col] = { hot: hotOf(s.col), trim: trimOf(s.col) }), k = s.hot ? { ...k0, hot: s.hot } : k0;
      const ball = s.kind === "ball";
      const mat = new THREE.ShaderMaterial({
        uniforms: { uCol: { value: lin(s.col) }, uHot: { value: lin(k.hot) }, uTrim: { value: lin(k.trim) }, uGain: { value: s.gain ?? (ball ? 2.2 : 2.6) } },
        vertexShader: KANDIL_VS, fragmentShader: KANDIL_FS, fog: false, side: THREE.DoubleSide,
      });
      const g = new THREE.Group(), sz = s.size ?? 0.32;
      const body = new THREE.Mesh(ball ? BALL : s.kind === "star6" ? STAR6 : STAR, mat);
      body.scale.setScalar(sz); body.layers.set(NOINK);
      g.add(body);
      const tails: THREE.Mesh[] = [];
      const tmat = new THREE.MeshBasicMaterial({ color: new THREE.Color(s.col).multiplyScalar(ball ? 0.9 : 1.35), side: THREE.DoubleSide, fog: true });
      const tops: [number, number, number][] = ball ? [[0, -0.62 * sz, 0.5]] : [[-0.59 * sz, -0.81 * sz, 1.1], [0.59 * sz, -0.81 * sz, 1.1], [0, -0.46 * sz, 0.8]];
      tops.forEach(([x, y, L], j) => {
        const t = new THREE.Mesh(tailGeo, tmat);
        t.position.set(x, y, 0); t.scale.set(ball ? 0.05 : 0.045 + 0.02 * (j % 2), L * sz * (ball ? 1.4 : 1.25), 1);
        t.layers.set(NOINK); g.add(t); tails.push(t);
      });
      const hang = s.hang ?? 0.6;
      const c = new THREE.Mesh(new THREE.CylinderGeometry(0.004, 0.004, hang, 4).translate(0, hang / 2, 0), cord);
      c.position.set(0, (ball ? 0.62 : 1) * sz, 0); c.layers.set(NOINK); g.add(c);
      g.position.set(...s.p); g.rotation.order = "YXZ"; g.rotation.y = s.yaw ?? 0;
      this.group.add(g);
      this.list.push({ g, s, seed: hash(i, 7) * 10, tails });
    });
  }
  /** sway (pure function of t) */
  update(t: number) {
    for (const k of this.list) {
      k.g.rotation.z = 0.035 * Math.sin(t * 1.1 + k.seed);
      k.g.rotation.x = 0.025 * Math.sin(t * 0.83 + k.seed * 1.7);
      k.g.rotation.y = (k.s.yaw ?? 0) + 0.12 * Math.sin(t * 0.37 + k.seed);
      k.tails.forEach((tl, j) => { tl.rotation.x = 0.18 * Math.sin(t * 1.9 + k.seed + j); tl.rotation.z = 0.08 * Math.sin(t * 1.3 + j * 2.1 + k.seed); });
    }
  }
  /** each lantern as a coloured glow (radius = spec.light, default 2.6 m) */
  glows(k = 1): GlowPoint[] {
    return this.list.filter((o) => (o.s.light ?? 2.6) > 0).map((o) => {
      const c = new THREE.Color(o.s.col).lerp(new THREE.Color("#ffd9a0"), 0.35);
      return { p: [o.s.p[0], o.s.p[1], o.s.p[2]] as V3, col: [c.r * 0.9 * k, c.g * 0.9 * k, c.b * 0.9 * k] as V3, r: o.s.light ?? 2.6 };
    });
  }
}

// ---------------- marigold ropes, torans ----------------
/** dense marigold florets painted around a rope (u along the rope: 1 tile = 0.25 m; v around) */
const marigoldTex = (key: string, cols: string[]) => ctex("mgRope" + key, 256, 256, (g, r) => {
  g.fillStyle = cols[0]; g.fillRect(0, 0, 256, 256);
  for (let i = 0; i < 260; i++) {
    const x = r() * 256, y = r() * 256, rad = U(r, 9, 17), c = pick(r, cols);
    for (const ox of [-256, 0, 256]) for (const oy of [-256, 0, 256]) {
      const X = x + ox, Y = y + oy;
      if (X < -rad || X > 256 + rad || Y < -rad || Y > 256 + rad) continue;
      g.fillStyle = c; g.beginPath(); g.arc(X, Y, rad, 0, TAU); g.fill();
      g.strokeStyle = "rgba(120,40,0,0.35)"; g.lineWidth = 1.6;
      for (let k = 0; k < 7; k++) { const a = (k / 7) * TAU + x; g.beginPath(); g.arc(X, Y, rad * 0.62, a, a + 0.5); g.stroke(); } // petal ruffles
      g.fillStyle = "rgba(255,240,170,0.35)"; g.beginPath(); g.arc(X - rad * 0.25, Y - rad * 0.3, rad * 0.35, 0, TAU); g.fill();
    }
  }
});
export const MARIGOLD = ["#f39a12", "#ffb81c", "#f07d0e", "#ffc83a"];
export const HIBISCUS = ["#c8102a", "#e0262f", "#a80d22", "#ff3a3a"];
/** marigold rope (tube) along a polyline */
export const ropeGeo = (pts: THREE.Vector3[], r = 0.035) => {
  const curve = new THREE.CatmullRomCurve3(pts);
  const L = curve.getLength(), n = Math.max(8, Math.round(L / 0.05));
  const g = new THREE.TubeGeometry(curve, n, r, 8, false);
  const uv = g.attributes.uv as THREE.BufferAttribute;
  for (let i = 0; i < uv.count; i++) uv.setXY(i, (uv.getX(i) * L) / 0.25, uv.getY(i));
  return g;
};
export const ropeMat = (key = "marigold", cols = MARIGOLD, glow = key === "marigoldBright" ? 0.42 : 0.22) => lam("mgRope" + key, () => ({
  map: marigoldTex(key, cols), emissive: new THREE.Color(cols[0]).multiplyScalar(glow), emissiveMap: marigoldTex(key, cols),
}));
const leafTex = () => ctex("mangoLeaf", 128, 256, (g) => {
  g.clearRect(0, 0, 128, 256);
  g.beginPath(); g.moveTo(64, 6); g.bezierCurveTo(118, 70, 112, 170, 64, 250); g.bezierCurveTo(16, 170, 10, 70, 64, 6); g.closePath();
  const gr = g.createLinearGradient(0, 0, 128, 0); gr.addColorStop(0, "#2f7d2c"); gr.addColorStop(0.5, "#4fa83e"); gr.addColorStop(1, "#2a6f29");
  g.fillStyle = gr; g.fill();
  g.strokeStyle = "rgba(200,240,150,0.6)"; g.lineWidth = 3; g.beginPath(); g.moveTo(64, 14); g.lineTo(64, 244); g.stroke();
  g.strokeStyle = "rgba(30,70,25,0.5)"; g.lineWidth = 1.5;
  for (let y = 40; y < 230; y += 22) { g.beginPath(); g.moveTo(64, y); g.lineTo(34, y - 16); g.moveTo(64, y); g.lineTo(94, y - 16); g.stroke(); }
});
const leafMat = () => lam("mangoLeaf", () => ({ map: leafTex(), alphaTest: 0.5, side: THREE.DoubleSide }));
const LEAF = new THREE.PlaneGeometry(0.075, 0.17).translate(0, -0.085, 0);
const FLOWER = new THREE.IcosahedronGeometry(1, 1);
const flowerMat = (key: string, col: string) => lam("flower" + key, () => ({ color: col, emissive: new THREE.Color(col).multiplyScalar(0.18) }));

/** toran across a doorway: marigold rope swag from a to b, mango leaves hanging along it, small marigold drops */
export const toran = (b: Batch, a: V3, c: V3, o: { sag?: number; leaves?: boolean; drops?: number; key?: string; cols?: string[]; r?: number } = {}) => {
  const pts = sag(a, c, o.sag ?? 0.12, 24);
  b.add(ropeGeo(pts, o.r ?? 0.032), ropeMat(o.key ?? "marigold", o.cols ?? MARIGOLD));
  const dir = new THREE.Vector3(c[0] - a[0], 0, c[2] - a[2]).normalize(), yaw = Math.atan2(dir.x, dir.z) + Math.PI / 2;
  if (o.leaves !== false) {
    const sp = resample(pts, 0.085);
    sp.forEach((q, i) => {
      const m = new THREE.Matrix4().compose(q.p.clone().add(V(0, -0.02, 0)), new THREE.Quaternion().setFromEuler(new THREE.Euler(0.12 * Math.sin(i * 2.3), yaw + 0.25 * Math.sin(i * 1.7), 0.18 * Math.sin(i * 3.1))), V(1, 0.8 + 0.4 * hash(i, 2), 1));
      b.add(LEAF, leafMat(), m);
    });
  }
  const nd = o.drops ?? 5;
  for (let k = 0; k < nd; k++) { // short hanging strands ending in a marigold
    const t = (k + 0.5) / nd, i = Math.round(t * (pts.length - 1)), p = pts[i], L = 0.14 + 0.1 * (k % 2);
    b.add(ropeGeo([p, p.clone().add(V(0, -L * 0.5, 0)), p.clone().add(V(0, -L, 0))], 0.016), ropeMat(o.key ?? "marigold", o.cols ?? MARIGOLD));
    b.add(FLOWER, flowerMat(o.key ?? "marigold", (o.cols ?? MARIGOLD)[1]), new THREE.Matrix4().compose(p.clone().add(V(0, -L - 0.02, 0)), new THREE.Quaternion(), V(0.035, 0.035, 0.035)));
  }
};
/** vertical garland strings (down a door jamb / pillar) */
export const garlandDrop = (b: Batch, top: V3, len: number, key = "marigold", cols = MARIGOLD, r = 0.026) => {
  const p0 = V(...top);
  b.add(ropeGeo([p0, p0.clone().add(V(0.01, -len * 0.5, 0.005)), p0.clone().add(V(0, -len, 0))], r), ropeMat(key, cols));
  b.add(FLOWER, flowerMat(key, cols[1]), new THREE.Matrix4().compose(p0.clone().add(V(0, -len - 0.03, 0)), new THREE.Quaternion(), V(0.045, 0.045, 0.045)));
};

// ---------------- rangoli / alpana (painted floor decals) ----------------
type RangoliStyle = "lotus" | "alpana" | "door" | "kolam";
const RPAL = {
  magenta: "#d81b6a", pink: "#ff5fa2", orange: "#ff7a12", yellow: "#ffc81e", green: "#18a050", lime: "#8fd13a",
  blue: "#1f6fe0", sky: "#2fb3ff", purple: "#7b35c9", red: "#e02a2a", white: "#fbf6ea", teal: "#12a8a0",
};
const petal = (g: G, r0: number, r1: number, w: number) => {
  g.beginPath(); g.moveTo(r0, 0);
  g.quadraticCurveTo((r0 + r1) / 2, -w, r1, 0); g.quadraticCurveTo((r0 + r1) / 2, w, r0, 0); g.closePath();
};
const ring = (g: G, c: number, n: number, fn: (k: number) => void, rot = 0) => {
  for (let k = 0; k < n; k++) { g.save(); g.translate(c, c); g.rotate(rot + (k / n) * TAU); fn(k); g.restore(); }
};
const outlineFill = (g: G, fill: string, line = RPAL.white, lw = 5) => { g.fillStyle = fill; g.fill(); g.strokeStyle = line; g.lineWidth = lw; g.stroke(); };
const dotsRing = (g: G, c: number, rad: number, n: number, dr: number, col: string) => {
  g.fillStyle = col;
  for (let k = 0; k < n; k++) { const a = (k / n) * TAU; g.beginPath(); g.arc(c + Math.cos(a) * rad, c + Math.sin(a) * rad, dr, 0, TAU); g.fill(); }
};
const band = (g: G, c: number, r0: number, r1: number, col: string) => {
  g.beginPath(); g.arc(c, c, r1, 0, TAU); g.arc(c, c, r0, 0, TAU, true); g.fillStyle = col; g.fill();
};
/** powder-grain texture: speckles that make flat fills read as coloured powder */
const powder = (g: G, S: number, r: R, n: number) => {
  g.save(); g.globalCompositeOperation = "source-atop";
  for (let i = 0; i < n; i++) { g.fillStyle = r() < 0.5 ? "rgba(255,255,255,0.10)" : "rgba(0,0,0,0.09)"; g.fillRect(r() * S, r() * S, 2 + r() * 2, 2 + r() * 2); }
  g.restore();
};
/** rangoli painted on a transparent canvas, S px across the full diameter */
export const rangoliTex = (key: string, style: RangoliStyle, S = 2048) => ctex("rangoli" + key, S, S, (g, r) => {
  const c = S / 2, P = RPAL;
  g.clearRect(0, 0, S, S); g.lineJoin = "round"; g.lineCap = "round";
  const k = S / 2048;
  if (style === "lotus") {
    // outer scalloped border
    band(g, c, 900 * k, 1000 * k, P.purple);
    ring(g, c, 48, () => { g.beginPath(); g.arc(1000 * k, 0, 34 * k, -Math.PI / 2, Math.PI / 2); g.fillStyle = P.orange; g.fill(); g.strokeStyle = P.white; g.lineWidth = 5 * k; g.stroke(); });
    dotsRing(g, c, 950 * k, 72, 9 * k, P.white);
    band(g, c, 860 * k, 900 * k, P.yellow);
    // peacock-feather / paisley ring
    band(g, c, 640 * k, 860 * k, P.magenta);
    ring(g, c, 16, (i) => {
      g.save(); g.translate(750 * k, 0); g.rotate(Math.PI / 2);
      g.beginPath(); g.ellipse(0, 0, 62 * k, 100 * k, 0, 0, TAU); outlineFill(g, i % 2 ? P.teal : P.blue, P.white, 6 * k);
      g.beginPath(); g.ellipse(0, -12 * k, 34 * k, 56 * k, 0, 0, TAU); outlineFill(g, P.green, P.white, 4 * k);
      g.beginPath(); g.arc(0, -18 * k, 18 * k, 0, TAU); outlineFill(g, P.yellow, P.white, 3 * k);
      g.restore();
    }, Math.PI / 16);
    ring(g, c, 16, () => { g.beginPath(); g.arc(750 * k, 0, 16 * k, 0, TAU); g.fillStyle = P.yellow; g.fill(); });
    dotsRing(g, c, 650 * k, 64, 7 * k, P.white);
    // big petal ring
    band(g, c, 430 * k, 640 * k, P.yellow);
    ring(g, c, 16, (i) => { petal(g, 430 * k, 640 * k, 70 * k); outlineFill(g, i % 2 ? P.orange : P.red, P.white, 6 * k); });
    ring(g, c, 16, () => { petal(g, 470 * k, 600 * k, 26 * k); outlineFill(g, P.yellow, P.white, 3 * k); });
    ring(g, c, 16, () => { petal(g, 430 * k, 610 * k, 55 * k); outlineFill(g, P.green, P.white, 5 * k); }, Math.PI / 16);
    // inner lotus
    band(g, c, 0, 430 * k, P.purple);
    ring(g, c, 8, () => { petal(g, 90 * k, 420 * k, 120 * k); outlineFill(g, P.pink, P.white, 7 * k); });
    ring(g, c, 8, () => { petal(g, 90 * k, 330 * k, 80 * k); outlineFill(g, P.magenta, P.white, 5 * k); }, Math.PI / 8);
    dotsRing(g, c, 395 * k, 48, 7 * k, P.white);
    g.beginPath(); g.arc(c, c, 120 * k, 0, TAU); outlineFill(g, P.yellow, P.white, 7 * k);
    g.beginPath(); g.arc(c, c, 70 * k, 0, TAU); outlineFill(g, P.orange, P.white, 5 * k);
    dotsRing(g, c, 95 * k, 12, 8 * k, P.red);
    powder(g, S, r, 26000);
  } else if (style === "alpana") {
    // Bengali alpana: white rice-paste lines and dots with red / ochre accents on a dark floor
    const W = P.white;
    g.strokeStyle = W; g.lineWidth = 14 * k;
    g.beginPath(); g.arc(c, c, 960 * k, 0, TAU); g.stroke();
    ring(g, c, 24, () => { g.beginPath(); g.arc(960 * k, 0, 60 * k, Math.PI * 0.5, Math.PI * 1.5); g.lineWidth = 10 * k; g.stroke(); });
    ring(g, c, 24, () => { g.beginPath(); g.moveTo(880 * k, -40 * k); g.quadraticCurveTo(820 * k, 0, 880 * k, 40 * k); g.lineWidth = 9 * k; g.stroke(); }, Math.PI / 24);
    dotsRing(g, c, 860 * k, 48, 12 * k, W);
    ring(g, c, 12, () => { petal(g, 420 * k, 800 * k, 120 * k); g.lineWidth = 12 * k; g.strokeStyle = W; g.stroke(); petal(g, 480 * k, 740 * k, 55 * k); g.fillStyle = P.red; g.fill(); });
    ring(g, c, 12, () => { g.beginPath(); g.arc(640 * k, 0, 26 * k, 0, TAU); g.fillStyle = W; g.fill(); }, Math.PI / 12);
    g.beginPath(); g.arc(c, c, 400 * k, 0, TAU); g.lineWidth = 12 * k; g.strokeStyle = W; g.stroke();
    ring(g, c, 8, () => { petal(g, 60 * k, 380 * k, 110 * k); g.lineWidth = 11 * k; g.strokeStyle = W; g.stroke(); petal(g, 100 * k, 300 * k, 40 * k); g.fillStyle = "#e8a020"; g.fill(); });
    g.beginPath(); g.arc(c, c, 70 * k, 0, TAU); g.fillStyle = P.red; g.fill(); g.lineWidth = 10 * k; g.strokeStyle = W; g.stroke();
    // little feet (Lakshmi's footprints are Bengali alpana too): a ring of dots
    dotsRing(g, c, 520 * k, 36, 9 * k, W);
  } else if (style === "door") {
    // doorstep rangoli: a half-mandala with a swastik at the centre (no text)
    band(g, c, 860 * k, 980 * k, P.orange);
    ring(g, c, 32, () => { petal(g, 860 * k, 990 * k, 40 * k); outlineFill(g, P.yellow, P.white, 4 * k); });
    band(g, c, 560 * k, 860 * k, P.magenta);
    ring(g, c, 12, (i) => { petal(g, 560 * k, 850 * k, 90 * k); outlineFill(g, i % 2 ? P.green : P.blue, P.white, 6 * k); });
    dotsRing(g, c, 870 * k, 60, 8 * k, P.white);
    g.beginPath(); g.arc(c, c, 560 * k, 0, TAU); outlineFill(g, P.yellow, P.white, 8 * k);
    ring(g, c, 8, () => { petal(g, 200 * k, 540 * k, 90 * k); outlineFill(g, P.red, P.white, 6 * k); });
    g.beginPath(); g.arc(c, c, 210 * k, 0, TAU); outlineFill(g, P.white, P.white, 2 * k);
    // swastik (auspicious, drawn in red with four dots)
    g.save(); g.translate(c, c); g.strokeStyle = P.red; g.lineWidth = 34 * k; g.lineCap = "square";
    const s = 120 * k;
    g.beginPath(); g.moveTo(0, -s); g.lineTo(0, s); g.moveTo(-s, 0); g.lineTo(s, 0);
    g.moveTo(0, -s); g.lineTo(s, -s); g.moveTo(s, 0); g.lineTo(s, s); g.moveTo(0, s); g.lineTo(-s, s); g.moveTo(-s, 0); g.lineTo(-s, -s); g.stroke();
    g.fillStyle = P.red; for (const [x, y] of [[-55, -55], [55, -55], [55, 55], [-55, 55]]) { g.beginPath(); g.arc(x * k, y * k, 15 * k, 0, TAU); g.fill(); }
    g.restore();
    powder(g, S, r, 12000);
  } else {
    // kolam-like dot grid with loops (small, white + colour)
    const n = 7, sp = 220 * k;
    for (let i = 0; i < n; i++) for (let j = 0; j < n; j++) {
      const x = c + (i - 3) * sp, y = c + (j - 3) * sp;
      if (Math.hypot(i - 3, j - 3) > 3.3) continue;
      g.beginPath(); g.arc(x, y, 80 * k, 0, TAU); g.strokeStyle = P.white; g.lineWidth = 10 * k; g.stroke();
      g.beginPath(); g.arc(x, y, 22 * k, 0, TAU); g.fillStyle = (i + j) % 2 ? P.pink : P.yellow; g.fill();
    }
  }
});
/** a rangoli decal quad on the floor (y = 0 + lift), centred at (x, z), diameter d */
export const rangoliMesh = (key: string, style: RangoliStyle, x: number, z: number, d: number, glow = 0.32, rot = 0) => {
  const tex = rangoliTex(key, style);
  tex.anisotropy = 16;
  const m = lam("rangoli" + key, () => ({ map: tex, transparent: true, alphaTest: 0.04, depthWrite: false, emissive: new THREE.Color(1, 1, 1).multiplyScalar(glow), emissiveMap: tex,
    polygonOffset: true, polygonOffsetFactor: -3, polygonOffsetUnits: -3 }));
  const mesh = new THREE.Mesh(new THREE.PlaneGeometry(d, d).rotateX(-Math.PI / 2).rotateY(rot), m);
  mesh.position.set(x, 0.006, z); mesh.renderOrder = 1.5; mesh.receiveShadow = true;
  mesh.layers.set(NOINK); // painted, no geometry edges
  return mesh;
};
/** Lakshmi's footprints (pairs of small kumkum-and-white feet) as one decal strip from a to b */
export const footprintsTex = () => ctex("lakshmiFeet2", 256, 1024, (g) => {
  g.clearRect(0, 0, 256, 1024);
  const foot = (x: number, y: number, flip: number) => {
    g.save(); g.translate(x, y); g.scale(flip, 1);
    const sole = (k: number) => { // ball wide, arch pinched, heel round (canvas up = toes)
      g.beginPath(); g.moveTo(0, -78 * k);
      g.bezierCurveTo(34 * k, -78 * k, 40 * k, -30 * k, 26 * k, 10 * k);
      g.bezierCurveTo(18 * k, 36 * k, 30 * k, 70 * k, 0, 82 * k);
      g.bezierCurveTo(-30 * k, 70 * k, -26 * k, 36 * k, -24 * k, 10 * k);
      g.bezierCurveTo(-34 * k, -30 * k, -30 * k, -78 * k, 0, -78 * k); g.closePath();
    };
    sole(1.12); g.fillStyle = "#fbf3e2"; g.fill();
    sole(0.9); g.fillStyle = "#e0263c"; g.fill();
    const toes: [number, number, number][] = [[-20, -104, 13], [-1, -112, 11], [15, -108, 10], [27, -98, 9], [36, -84, 8]];
    for (const [tx, ty, tr] of toes) { g.fillStyle = "#fbf3e2"; g.beginPath(); g.arc(tx, ty, tr + 4, 0, TAU); g.fill(); g.fillStyle = "#e0263c"; g.beginPath(); g.arc(tx, ty, tr, 0, TAU); g.fill(); }
    g.fillStyle = "#ffd23a"; g.beginPath(); g.arc(0, -20, 9, 0, TAU); g.fill(); // a turmeric dot in the sole
    g.restore();
  };
  for (let i = 0; i < 3; i++) { foot(82, 860 - i * 300, -1); foot(174, 720 - i * 300, 1); }
});

// ---------------- the hero diya: detailed clay lamp + layered HDR flame ----------------
const HERO_FLAME_VS = /* glsl */ `
uniform float uTime; uniform float uH; uniform float uW;
varying vec2 vUv;
void main() {
  vUv = uv;
  float fl = 1.0 + 0.07 * sin( uTime * 11.0 ) + 0.04 * sin( uTime * 23.0 + 1.3 ) + 0.03 * sin( uTime * 5.3 );
  vec4 c = modelViewMatrix * vec4( 0.0, 0.0, 0.0, 1.0 );   // wick tip in view space; the quad faces the lens
  vec2 q = vec2( ( uv.x - 0.5 ) * uW, uv.y * uH * fl );
  q.x += uH * 0.06 * sin( uTime * 6.0 + 0.7 ) * uv.y * uv.y;      // the tip sways
  c.xy += q;
  gl_Position = projectionMatrix * c;
}`;
const HERO_FLAME_FS = /* glsl */ `
uniform float uTime; uniform vec3 uCore; uniform vec3 uMid; uniform vec3 uOuter; uniform vec3 uBase;
varying vec2 vUv;
float prof( float y ) {                       // half width of the teardrop at height y (0 wick .. 1 tip)
  float b = 0.26;
  float lo = sqrt( max( 0.0, b * b - ( y - b ) * ( y - b ) ) ) / b;
  float hi = pow( max( 0.0, 1.0 - ( y - b ) / ( 1.0 - b ) ), 1.35 );
  return 0.46 * ( y < b ? lo : hi );
}
void main() {
  float y = vUv.y * 1.12 - 0.04;
  float x = ( vUv.x - 0.5 );
  x -= 0.035 * sin( uTime * 6.0 + 0.7 ) * y * y;
  float w = prof( y );
  float d = abs( x ) / max( w, 1e-4 );                 // 0 centre .. 1 edge
  float aa = clamp( fwidth( d ) * 1.2, 0.002, 0.3 );
  float a = 1.0 - smoothstep( 1.0 - aa, 1.0 + aa, d );
  if ( y < 0.0 || y > 1.0 ) a = 0.0;
  if ( a < 0.01 ) discard;
  float wc = prof( clamp( y * 1.35 - 0.02, 0.0, 1.0 ) ) * 0.55;
  float dc = abs( x ) / max( wc, 1e-4 );
  float core = ( 1.0 - smoothstep( 0.75, 1.05, dc ) ) * step( 0.0, y ) * ( 1.0 - smoothstep( 0.62, 0.75, y ) );
  float mid = 1.0 - smoothstep( 0.55, 0.82, d );
  vec3 col = mix( uOuter, uMid, mid );
  col = mix( col, uCore, core );
  float base = ( 1.0 - smoothstep( 0.02, 0.16, y ) ) * ( 1.0 - core * 0.5 );
  col = mix( col, uBase, base * 0.7 );
  gl_FragColor = vec4( col * a, a );
}`;
const HALO_FS = /* glsl */ `
uniform vec3 uCol; varying vec2 vUv;
void main() { float r = length( vUv - 0.5 ) * 2.0; float a = exp( -r * r * 5.0 ) * ( 1.0 - smoothstep( 0.85, 1.0, r ) ); gl_FragColor = vec4( uCol * a, a ); }`;
const HALO_VS = /* glsl */ `
uniform float uS; varying vec2 vUv;
void main() { vUv = uv; vec4 c = modelViewMatrix * vec4( 0.0, 0.0, 0.0, 1.0 ); c.xy += ( uv - 0.5 ) * uS; gl_Position = projectionMatrix * c; }`;

/** painted clay: terracotta with a white-dot band, ochre and red stripes around the outer wall (lathe uv: u around, v up the profile) */
const diyaTex = () => ctex("heroDiyaClay", 512, 256, (g) => {
  const W = 512, H = 256;
  const gr = g.createLinearGradient(0, 0, 0, H); gr.addColorStop(0, "#5a2412"); gr.addColorStop(0.18, "#a8462a"); gr.addColorStop(1, "#c25a34");
  g.fillStyle = gr; g.fillRect(0, 0, W, H);
  // v runs along the profile from the base (v=0, canvas bottom) over the lip to the inside (v=1, canvas top)
  g.fillStyle = "#e8a73a"; g.fillRect(0, H * 0.52, W, H * 0.06);
  g.fillStyle = "#c8202c"; g.fillRect(0, H * 0.6, W, H * 0.05);
  g.fillStyle = "#f6ecd6"; for (let x = 8; x < W; x += 21) { g.beginPath(); g.arc(x, H * 0.69, 4.5, 0, TAU); g.fill(); }
  g.strokeStyle = "#f6ecd6"; g.lineWidth = 3; g.beginPath();
  for (let x = 0; x <= W; x += 32) { g.moveTo(x, H * 0.78); g.quadraticCurveTo(x + 16, H * 0.72, x + 32, H * 0.78); } g.stroke();
  g.fillStyle = "#e8a73a"; g.fillRect(0, H * 0.82, W, H * 0.03);
  g.fillStyle = "rgba(60,20,10,0.25)"; g.fillRect(0, 0, W, H * 0.1);
});
/** clay diya cup profile (lathe), 1 = 12 cm across, spout pinched toward +x */
const heroCupGeo = (() => {
  const pts = [[0, 0], [0.034, 0], [0.046, 0.006], [0.056, 0.02], [0.06, 0.034], [0.058, 0.042], [0.052, 0.04], [0.04, 0.03], [0.02, 0.024], [0, 0.022]]
    .map(([x, y]) => new THREE.Vector2(x, y));
  const g = new THREE.LatheGeometry(pts, 40);
  const pos = g.attributes.position as THREE.BufferAttribute;
  for (let i = 0; i < pos.count; i++) {
    const x = pos.getX(i), z = pos.getZ(i), y = pos.getY(i), a = Math.atan2(z, x), k = Math.max(0, Math.cos(a)) ** 8;
    pos.setX(i, x * (1 + 0.55 * k)); pos.setZ(i, z * (1 - 0.3 * k)); pos.setY(i, y + 0.012 * k * (y / 0.042));
  }
  g.computeVertexNormals();
  return g;
})();

export class HeroDiya {
  readonly group = new THREE.Group();
  private fu: Record<string, THREE.IUniform>;
  private flame: THREE.Mesh; private halo: THREE.Mesh;
  /** world position of the wick tip */
  readonly tip: THREE.Vector3;
  constructor(p: V3, s = 1.25, yaw = 0, private on = -1, brass = false) {
    const g = this.group;
    g.position.set(...p); g.rotation.y = yaw; g.scale.setScalar(s);
    const cup = new THREE.Mesh(heroCupGeo, brass ? lam("brassDiya", () => ({ color: "#e0ac3e", emissive: new THREE.Color("#6a4008").multiplyScalar(0.35) })) : lam("heroDiyaClay", () => ({ map: diyaTex() })));
    cup.castShadow = false; cup.receiveShadow = true;
    g.add(cup);
    const oil = new THREE.Mesh(new THREE.CircleGeometry(0.043, 28).rotateX(-Math.PI / 2), lam("heroDiyaOil", () => ({ color: "#5a3010", emissive: new THREE.Color("#ff8a20").multiplyScalar(0.22) })));
    oil.position.y = 0.031; oil.scale.set(1.12, 1, 0.84); oil.position.x = 0.004;
    g.add(oil);
    const wick = new THREE.Mesh(new THREE.CylinderGeometry(0.0035, 0.005, 0.03, 8).translate(0, 0.015, 0), lam("heroWick", () => ({ color: "#f2e6cc" })));
    wick.position.set(0.07, 0.03, 0); wick.rotation.z = -0.75;
    g.add(wick);
    const char = new THREE.Mesh(new THREE.SphereGeometry(0.0045, 8, 6), lam("heroWickTip", () => ({ color: "#2a1a14" })));
    char.position.set(0.082, 0.047, 0);
    g.add(char);
    this.tip = new THREE.Vector3(0.084, 0.05, 0).applyAxisAngle(V(0, 1, 0), yaw).multiplyScalar(s).add(V(...p));
    this.fu = {
      uTime: { value: 0 }, uH: { value: 0.072 * s }, uW: { value: 0.052 * s },
      uCore: { value: new THREE.Vector3(3.4, 2.9, 1.7) }, uMid: { value: new THREE.Vector3(2.3, 1.15, 0.2) },
      uOuter: { value: new THREE.Vector3(1.35, 0.32, 0.04) }, uBase: { value: new THREE.Vector3(0.35, 0.45, 1.6) },
    };
    this.flame = new THREE.Mesh(new THREE.PlaneGeometry(1, 1), new THREE.ShaderMaterial({ uniforms: this.fu, vertexShader: HERO_FLAME_VS, fragmentShader: HERO_FLAME_FS,
      transparent: true, depthWrite: false, blending: THREE.CustomBlending, blendSrc: THREE.OneFactor, blendDst: THREE.OneMinusSrcAlphaFactor, fog: false }));
    this.flame.position.copy(this.tip).add(V(0, -0.006 * s, 0)); this.flame.frustumCulled = false; this.flame.layers.set(NOINK); this.flame.renderOrder = 8;
    this.halo = new THREE.Mesh(new THREE.PlaneGeometry(1, 1), new THREE.ShaderMaterial({ uniforms: { uS: { value: 0.36 * s }, uCol: { value: new THREE.Vector3(0.42, 0.17, 0.03) } },
      vertexShader: HALO_VS, fragmentShader: HALO_FS, transparent: true, depthWrite: false, blending: THREE.AdditiveBlending, fog: false }));
    this.halo.position.copy(this.tip).add(V(0, 0.03 * s, 0)); this.halo.frustumCulled = false; this.halo.layers.set(NOINK); this.halo.renderOrder = 7;
  }
  /** flame + halo live in world space (the set adds them to its root) */
  get fx() { return [this.flame, this.halo]; }
  update(t: number) {
    this.fu.uTime.value = t;
    const k = this.on < 0 ? 1 : Math.min(1, Math.max(0, (t - this.on) / 0.15));
    this.flame.visible = this.halo.visible = k > 0;
    this.flame.scale.setScalar(Math.max(0.001, k));
  }
  glow(t: number, r = 1.6, gain = 1): GlowPoint {
    const k = this.on < 0 ? 1 : Math.min(1, Math.max(0, (t - this.on) / 0.15));
    const f = 1 + 0.06 * Math.sin(t * 11) + 0.04 * Math.sin(t * 23 + 1.3);
    return { p: [this.tip.x, this.tip.y + 0.06, this.tip.z], col: [1.25 * f * k * gain, 0.6 * f * k * gain, 0.18 * f * k * gain], r };
  }
}

// ---------------- light pools and street lamps ----------------
const POOL2_FS = /* glsl */ `
uniform vec3 uCol; varying vec2 vUv;
void main() { float r = length( vUv - 0.5 ) * 2.0; float a = exp( -r * r * 3.2 ) * ( 1.0 - smoothstep( 0.75, 1.0, r ) ); if ( a < 0.004 ) discard; gl_FragColor = vec4( uCol * a, 1.0 ); }`;
const POOL2_VS = /* glsl */ `varying vec2 vUv; void main() { vUv = uv; gl_Position = projectionMatrix * modelViewMatrix * instanceMatrix * vec4( position, 1.0 ); }`;
/** additive warm discs on the ground under lamps (radius r), one InstancedMesh, NOINK */
export const lightPools = (pts: V3[], r: number, col: V3 = [0.32, 0.15, 0.04]) => {
  const g = new THREE.PlaneGeometry(1, 1).rotateX(-Math.PI / 2);
  const m = new THREE.InstancedMesh(g, new THREE.ShaderMaterial({ uniforms: { uCol: { value: new THREE.Vector3(...col) } }, vertexShader: POOL2_VS, fragmentShader: POOL2_FS,
    transparent: true, depthWrite: false, blending: THREE.AdditiveBlending, fog: false, polygonOffset: true, polygonOffsetFactor: -4, polygonOffsetUnits: -4 }), pts.length);
  const m4 = new THREE.Matrix4();
  pts.forEach((p, i) => m.setMatrixAt(i, m4.compose(V(p[0], p[1] + 0.01, p[2]), new THREE.Quaternion(), V(r * 2, 1, r * 2))));
  m.frustumCulled = false; m.layers.set(NOINK); m.renderOrder = 2;
  return m;
};
/** a street lamp: iron post with a curled bracket and a lantern head (HDR bulb inside); returns the bulb position */
export const streetLamp = (b: Batch, x: number, z: number, yaw: number, h = 4.6): V3 => {
  const iron = lam("lampIron", () => ({ color: "#2e3440" })), dir = V(Math.sin(yaw), 0, Math.cos(yaw));
  b.add(new THREE.CylinderGeometry(0.06, 0.09, h, 8).translate(0, h / 2, 0), iron, new THREE.Matrix4().makeTranslation(x, 0, z));
  b.add(new THREE.CylinderGeometry(0.16, 0.2, 0.5, 8).translate(0, 0.25, 0), iron, new THREE.Matrix4().makeTranslation(x, 0, z));
  const arm = ropeGeo([V(x, h - 0.3, z), V(x, h, z).addScaledVector(dir, 0.35), V(x, h - 0.05, z).addScaledVector(dir, 0.75)], 0.03);
  b.add(arm, iron);
  const hx = x + dir.x * 0.75, hz = z + dir.z * 0.75;
  b.add(new THREE.ConeGeometry(0.22, 0.2, 6).translate(0, -0.1, 0), iron, new THREE.Matrix4().makeTranslation(hx, h - 0.02, hz));
  b.add(new THREE.CylinderGeometry(0.12, 0.09, 0.3, 6).translate(0, -0.35, 0), lam("lampGlass", () => ({ color: "#ffe2a0", emissive: new THREE.Color(2.4, 1.7, 0.8) })), new THREE.Matrix4().makeTranslation(hx, h - 0.02, hz));
  return [hx, h - 0.38, hz];
};
/** scattered red firecracker paper (and a few marigold petals) on a transparent decal canvas, 1024 px = 8 m */
export const litterTex = () => ctex("crackerLitter", 1024, 1024, (g, r) => {
  g.clearRect(0, 0, 1024, 1024);
  for (let i = 0; i < 1500; i++) {
    const x = r() * 1024, y = r() * 1024, w = 3 + r() * 7, h = 2 + r() * 4, c = r() < 0.82 ? pick(r, ["#d8202a", "#c41a24", "#e8402a", "#b81830"]) : pick(r, ["#ffb01e", "#f6efe2"]);
    g.save(); g.translate(x, y); g.rotate(r() * 3); g.fillStyle = c; g.fillRect(-w / 2, -h / 2, w, h); g.restore();
  }
  for (let i = 0; i < 30; i++) { // little clusters where a string went off
    const cx = r() * 1024, cy = r() * 1024;
    for (let k = 0; k < 40; k++) { const a = r() * 6.28, d = r() * 30; g.fillStyle = r() < 0.85 ? "#d02028" : "#3a2a24"; g.fillRect(cx + Math.cos(a) * d, cy + Math.sin(a) * d, 4 + r() * 4, 3); }
  }
});

// ---------------- small festive props (merged into a batch) ----------------
/** brass urli: wide shallow bowl on a foot with water, floating marigold heads and petals (diyas are added by the set) */
export const urli = (b: Batch, x: number, z: number, d = 0.95, seed = 3) => {
  const r = rng(seed), R = d / 2;
  const brass = lam("brass", () => ({ color: "#d9a43a", emissive: new THREE.Color("#5a3a08").multiplyScalar(0.25) }));
  const prof = [[0, 0], [0.16, 0], [0.18, 0.04], [0.14, 0.07], [0.2, 0.09], [0.38, 0.14], [0.46, 0.2], [0.5, 0.235], [0.52, 0.25], [0.5, 0.255], [0.47, 0.235], [0.4, 0.19], [0.2, 0.15], [0, 0.14]]
    .map(([px, py]) => new THREE.Vector2(px * R * 2, py * R * 2 * 0.62));
  b.add(new THREE.LatheGeometry(prof, 40), brass, new THREE.Matrix4().makeTranslation(x, 0, z));
  const wy = 0.205 * R * 2 * 0.62;
  b.add(new THREE.CircleGeometry(R * 0.86, 40).rotateX(-Math.PI / 2), lam("urliWater", () => ({ color: "#1d3a6a", emissive: new THREE.Color("#ff9a40").multiplyScalar(0.12) })), new THREE.Matrix4().makeTranslation(x, wy, z));
  // marigold heads and rose petals floating in rings
  for (let i = 0; i < 14; i++) {
    const a = (i / 14) * TAU + r() * 0.2, rr = R * (0.62 + 0.12 * r());
    b.add(FLOWER, flowerMat("urliMg" + (i % 2), i % 2 ? "#ffb81c" : "#f2820e"), new THREE.Matrix4().compose(V(x + Math.cos(a) * rr, wy + 0.01, z + Math.sin(a) * rr), new THREE.Quaternion(), V(0.045, 0.028, 0.045)));
  }
  for (let i = 0; i < 26; i++) {
    const a = r() * TAU, rr = R * 0.8 * Math.sqrt(r());
    b.add(new THREE.CircleGeometry(0.018, 8).rotateX(-Math.PI / 2), flowerMat("rose", "#e8285a"), new THREE.Matrix4().compose(V(x + Math.cos(a) * rr, wy + 0.004, z + Math.sin(a) * rr), new THREE.Quaternion().setFromAxisAngle(V(0, 1, 0), r() * 6), V(1, 1, 0.6)));
  }
  return wy;
};
/** samai: a tall brass standing oil lamp (domed base, ringed stem, wick dish, a peacock-crest finial); returns the
 *  five wick positions (the set lights them with its Diyas) */
export const samai = (b: Batch, x: number, z: number, h = 1.15): V3[] => {
  const brass = lam("brass", () => ({ color: "#d9a43a", emissive: new THREE.Color("#5a3a08").multiplyScalar(0.25) }));
  const k = h / 1.15;
  const prof = [[0, 0], [0.2, 0], [0.21, 0.03], [0.16, 0.08], [0.07, 0.14], [0.045, 0.2], [0.07, 0.24], [0.04, 0.28], [0.035, 0.6], [0.06, 0.63], [0.035, 0.66],
    [0.032, 0.86], [0.05, 0.88], [0.03, 0.9], [0.03, 0.93], [0.16, 0.95], [0.19, 0.99], [0.17, 1.0], [0.03, 0.98], [0.025, 1.08], [0.045, 1.11], [0, 1.15]]
    .map(([px, py]) => new THREE.Vector2(px * k, py * k));
  b.add(new THREE.LatheGeometry(prof, 20), brass, new THREE.Matrix4().makeTranslation(x, 0, z));
  // peacock crest: a flat fan on top
  const fan = new THREE.Shape(); fan.moveTo(0, 0); fan.bezierCurveTo(-0.09, 0.05, -0.08, 0.16, 0, 0.2); fan.bezierCurveTo(0.08, 0.16, 0.09, 0.05, 0, 0);
  b.add(new THREE.ExtrudeGeometry(fan, { depth: 0.012, bevelEnabled: false }).scale(k, k, 1).translate(0, 1.14 * k, -0.006), brass, new THREE.Matrix4().makeTranslation(x, 0, z));
  const wicks: V3[] = [];
  for (let i = 0; i < 5; i++) { const a = (i / 5) * TAU + 0.3; wicks.push([x + Math.cos(a) * 0.15 * k, 0.985 * k, z + Math.sin(a) * 0.15 * k]); }
  return wicks;
};
/** purna kalash: brass pot with a red thread, a crown of mango leaves and a coconut, at (x, y, z) */
export const kalash = (b: Batch, x: number, y: number, z: number, s = 1) => {
  const brass = lam("brass", () => ({ color: "#d9a43a", emissive: new THREE.Color("#5a3a08").multiplyScalar(0.25) }));
  const M = (px: number, py: number, pz: number, k = 1) => new THREE.Matrix4().compose(V(x + px * s, y + py * s, z + pz * s), new THREE.Quaternion(), V(k * s, k * s, k * s));
  const prof = [[0, 0], [0.07, 0], [0.08, 0.02], [0.13, 0.09], [0.15, 0.16], [0.12, 0.24], [0.07, 0.29], [0.075, 0.33], [0.1, 0.35], [0.06, 0.36], [0, 0.36]].map(([px, py]) => new THREE.Vector2(px, py));
  b.add(new THREE.LatheGeometry(prof, 24), brass, M(0, 0, 0));
  b.add(new THREE.TorusGeometry(0.152, 0.008, 6, 24).rotateX(Math.PI / 2), lam("kalashThread", () => ({ color: "#d8202a" })), M(0, 0.16, 0));
  for (let i = 0; i < 7; i++) {
    const a = (i / 7) * TAU, m = new THREE.Matrix4().compose(V(x + Math.cos(a) * 0.07 * s, y + 0.36 * s, z + Math.sin(a) * 0.07 * s),
      new THREE.Quaternion().setFromEuler(new THREE.Euler(0, -a + Math.PI / 2, -2.2, "YXZ")), V(1.1 * s, 1.1 * s, 1.1 * s));
    b.add(LEAF, leafMat(), m);
  }
  b.add(new THREE.SphereGeometry(0.075, 12, 10).scale(1, 1.25, 1), lam("coconutHusk", () => ({ color: "#9a6a3a" })), M(0, 0.44, 0));
  b.add(new THREE.ConeGeometry(0.03, 0.06, 8), lam("coconutHusk", () => ({ color: "#9a6a3a" })), M(0, 0.54, 0));
};
/** tulsi vrindavan: square lime-washed planter with a lamp niche, corner horns, painted bands, and the tulsi bush on top */
export const tulsi = (b: Batch, x: number, z: number, yaw = 0, s = 1) => {
  const M = (px: number, py: number, pz: number, sx: number, sy: number, sz: number) =>
    new THREE.Matrix4().makeTranslation(x, 0, z).multiply(new THREE.Matrix4().makeRotationY(yaw)).multiply(new THREE.Matrix4().compose(V(px * s, py * s, pz * s), new THREE.Quaternion(), V(sx * s, sy * s, sz * s)));
  const box = new THREE.BoxGeometry(1, 1, 1);
  const lime = lam("tulsiLime", () => ({ map: tulsiTex() }));
  const ochre = lam("tulsiOchre", () => ({ color: "#e0752a" }));
  const red = lam("tulsiRed", () => ({ color: "#b8282c" }));
  b.add(box, ochre, M(0, 0.07, 0, 1.0, 0.14, 1.0));
  b.add(box, lime, M(0, 0.5, 0, 0.78, 0.74, 0.78));
  b.add(box, red, M(0, 0.89, 0, 0.9, 0.06, 0.9));
  b.add(box, ochre, M(0, 0.95, 0, 0.84, 0.07, 0.84));
  for (const [cx, cz] of [[-1, -1], [1, -1], [1, 1], [-1, 1]]) {
    b.add(new THREE.ConeGeometry(0.075, 0.26, 4).rotateY(Math.PI / 4).translate(0, 0.13, 0), red, M(cx * 0.36, 0.985, cz * 0.36, 1, 1, 1));
  }
  // lamp niche (dark recess with a little arch frame) on the front face (+z local)
  b.add(box, lam("tulsiNiche", () => ({ color: "#3a1a14" })), M(0, 0.48, 0.391, 0.24, 0.3, 0.01));
  b.add(new THREE.TorusGeometry(0.12, 0.022, 6, 16, Math.PI), ochre, M(0, 0.6, 0.395, 1, 1, 1));
  // tulsi bush: clustered small leaf balls (dark green with a purple tint)
  const leaf = lam("tulsiLeaf", () => ({ color: "#3f7a34" })), leaf2 = lam("tulsiLeaf2", () => ({ color: "#5b6a3a" }));
  const r = rng(77);
  const ball = new THREE.IcosahedronGeometry(1, 2);
  for (let i = 0; i < 16; i++) {
    const a = r() * TAU, rr = 0.05 + 0.16 * r(), y = 1.02 + 0.06 + r() * 0.42, rad = 0.07 + 0.05 * r() * (1 - (y - 1.05) / 0.6);
    b.add(ball, i % 3 ? leaf : leaf2, M(Math.cos(a) * rr * (1.2 - (y - 1) * 0.8), y, Math.sin(a) * rr * (1.2 - (y - 1) * 0.8), rad, rad * 1.15, rad));
  }
  b.add(new THREE.CylinderGeometry(0.012, 0.018, 0.5, 6).translate(0, 0.25, 0), lam("tulsiStem", () => ({ color: "#5a3a24" })), M(0, 0.99, 0, 1, 1, 1));
  return { niche: new THREE.Vector3(0, 0.36, 0.42).multiplyScalar(s).applyAxisAngle(V(0, 1, 0), yaw).add(V(x, 0, z)) };
};
const tulsiTex = () => ctex("tulsiLime", 256, 256, (g) => {
  g.fillStyle = "#f2e6cf"; g.fillRect(0, 0, 256, 256);
  g.fillStyle = "#e0752a"; g.fillRect(0, 0, 256, 18); g.fillRect(0, 238, 256, 18);
  g.fillStyle = "#b8282c"; g.fillRect(0, 22, 256, 8); g.fillRect(0, 226, 256, 8);
  g.strokeStyle = "#2f8a3a"; g.lineWidth = 5;
  for (const sx of [40, 216]) { // painted leaf sprigs
    g.beginPath(); g.moveTo(sx, 200); g.lineTo(sx, 70); g.stroke();
    for (let y = 80; y < 200; y += 24) { g.fillStyle = "#3fa04a"; g.beginPath(); g.ellipse(sx - 14, y, 12, 6, -0.5, 0, TAU); g.fill(); g.beginPath(); g.ellipse(sx + 14, y + 10, 12, 6, 0.5, 0, TAU); g.fill(); }
  }
  g.fillStyle = "rgba(120,90,60,0.12)"; for (let i = 0; i < 40; i++) { g.beginPath(); g.arc((i * 61) % 256, (i * 97) % 256, 6 + (i % 5), 0, TAU); g.fill(); }
});

/** merged geometry helper (geometries already placed) */
export const merge = (gs: THREE.BufferGeometry[]) => mergeGeometries(gs.map((g) => (g.index ? g.toNonIndexed() : g)), false);
