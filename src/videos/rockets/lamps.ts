// Diyas: thousands of clay oil lamps as three instanced meshes (clay cups, flame billboards, ground glow pools).
// Flames are HDR (linear > 1) so the composer's bloom (threshold 1.0) makes them glow; pools are additive warm discs
// on the ground (the "carpet of light" of the Deepotsav ghats). Every lamp has an ignite time (story seconds): the
// flame pops in over ~4 frames, so rows of lamps can light up in waves on a word. Everything is a pure function of
// the frame time (Remotion renders frames out of order). Cups, flames and pools live on the NOINK layer: a world ink
// line around every far cup would turn the carpet of lamps into black specks; hero lamps near the lens are drawn by
// the set with ink (heroDiya()).
import * as THREE from "three";
import { NOINK } from "./ink";
import { lam } from "./build";
import type { V3, GlowPoint } from "./sets/types";

export type DiyaSpec = {
  p: V3;
  /** story time (s) the flame lights; omit / -1 = always lit, Infinity = never */
  on?: number;
  /** size multiplier (1 = 9 cm cup) */
  s?: number;
};

/** clay diya profile (lathe), 9 cm wide, 3.4 cm tall, spout pinched toward +x */
const cupGeo = (() => {
  const pts = [[0, 0], [0.028, 0], [0.04, 0.008], [0.046, 0.022], [0.045, 0.034], [0.04, 0.03], [0.03, 0.02], [0.0, 0.016]]
    .map(([x, y]) => new THREE.Vector2(x, y));
  const g = new THREE.LatheGeometry(pts, 14);
  const pos = g.attributes.position as THREE.BufferAttribute;
  for (let i = 0; i < pos.count; i++) {
    const x = pos.getX(i), z = pos.getZ(i), a = Math.atan2(z, x), k = Math.max(0, Math.cos(a)) ** 6;
    pos.setX(i, x * (1 + 0.45 * k)); pos.setZ(i, z * (1 - 0.35 * k));
  }
  g.computeVertexNormals();
  return g;
})();

const FLAME_VS = /* glsl */ `
attribute float aIgnite; attribute float aSeed;
uniform float uTime; uniform float uSize;
varying vec2 vUv; varying float vK;
void main() {
  vUv = uv;
  float k = clamp( ( uTime - aIgnite ) / 0.13, 0.0, 1.0 );
  k = k * k * ( 3.0 - 2.0 * k ) * ( 1.0 + 0.25 * sin( 3.14159 * k ) );        // pop in with a little overshoot
  float fl = 1.0 + 0.09 * sin( uTime * 13.0 + aSeed * 31.0 ) + 0.05 * sin( uTime * 23.0 + aSeed * 7.0 );
  vK = k;
  vec4 c = modelViewMatrix * instanceMatrix * vec4( 0.0, 0.0, 0.0, 1.0 );     // instance centre in view space
  float sx = length( instanceMatrix[ 0 ].xyz );
  vec2 q = ( uv - vec2( 0.5, 0.0 ) ) * vec2( 1.0, fl ) * uSize * sx * k;
  q.x += 0.004 * sx * sin( uTime * 9.0 + aSeed * 17.0 ) * uv.y;               // the tip sways
  c.xy += q;
  gl_Position = projectionMatrix * c;
}`;
const FLAME_FS = /* glsl */ `
uniform vec3 uCore; uniform vec3 uOuter;
varying vec2 vUv; varying float vK;
void main() {
  // teardrop: round bottom (circle at y .32) pulled to a point at the top
  vec2 p = vec2( ( vUv.x - 0.5 ) * 2.0, vUv.y );
  float w = mix( 0.62, 0.0, smoothstep( 0.32, 1.0, p.y ) ) * smoothstep( -0.02, 0.32, p.y + 0.12 * ( 1.0 - p.y ) );
  float d = abs( p.x ) / max( w, 1e-3 );
  float a = 1.0 - smoothstep( 0.75, 1.0, d );
  a *= smoothstep( 0.0, 0.06, p.y ) * ( 1.0 - smoothstep( 0.92, 1.0, p.y ) );
  float core = ( 1.0 - smoothstep( 0.0, 0.55, d ) ) * ( 1.0 - smoothstep( 0.2, 0.7, p.y ) );
  vec3 col = mix( uOuter, uCore, core );
  if ( a * vK < 0.02 ) discard;
  gl_FragColor = vec4( col * a * vK, a * vK );
}`;
const POOL_FS = /* glsl */ `
uniform vec3 uPool; uniform float uTime;
varying vec2 vUv; varying float vK;
void main() {
  float r = length( vUv - 0.5 ) * 2.0;
  float a = exp( -r * r * 4.0 ) * ( 1.0 - smoothstep( 0.8, 1.0, r ) );
  if ( a * vK < 0.004 ) discard;
  gl_FragColor = vec4( uPool * a * vK, 1.0 );
}`;
const POOL_VS = /* glsl */ `
attribute float aIgnite;
uniform float uTime;
varying vec2 vUv; varying float vK;
void main() {
  vUv = uv;
  vK = clamp( ( uTime - aIgnite ) / 0.2, 0.0, 1.0 );
  gl_Position = projectionMatrix * modelViewMatrix * instanceMatrix * vec4( position, 1.0 );
}`;

export type DiyaOpts = {
  /** clay colour (painted terracotta) */
  clay?: string;
  /** flame colours (linear HDR) */
  core?: V3; outer?: V3;
  /** ground pool colour (linear, additive) and radius (m); 0 = no pools */
  pool?: V3; poolR?: number;
  /** flame height in metres at s = 1 */
  flameH?: number;
};

export class Diyas {
  readonly group = new THREE.Group();
  private specs: DiyaSpec[];
  private flameU: Record<string, THREE.IUniform>;
  private poolU: Record<string, THREE.IUniform>;
  constructor(specs: DiyaSpec[], o: DiyaOpts = {}) {
    this.specs = specs;
    const n = specs.length, m4 = new THREE.Matrix4(), q = new THREE.Quaternion(), one = new THREE.Vector3();
    const cups = new THREE.InstancedMesh(cupGeo, lam("diyaClay" + (o.clay ?? ""), () => ({ color: o.clay ?? "#b8573a" })), n);
    const quad = new THREE.PlaneGeometry(1, 1).translate(0, 0.5, 0);
    const ign = new Float32Array(n), seed = new Float32Array(n);
    specs.forEach((d, i) => {
      const s = d.s ?? 1;
      cups.setMatrixAt(i, m4.compose(new THREE.Vector3(...d.p), q.setFromAxisAngle(new THREE.Vector3(0, 1, 0), (i * 2.399) % 6.283), one.set(s, s, s)));
      ign[i] = d.on === undefined || d.on < 0 ? -1e6 : d.on === Infinity ? 1e9 : d.on;
      seed[i] = (Math.sin(i * 12.9898) * 43758.5453) % 1;
    });
    cups.castShadow = false; cups.receiveShadow = true; cups.frustumCulled = false; cups.layers.set(NOINK);
    this.group.add(cups);
    // flames: the instance matrix carries the wick position (cup top) and size
    const flameGeo = quad.clone() as THREE.BufferGeometry;
    const fl = new THREE.InstancedMesh(flameGeo, new THREE.ShaderMaterial({
      uniforms: this.flameU = {
        uTime: { value: 0 }, uSize: { value: o.flameH ?? 0.075 },
        uCore: { value: new THREE.Vector3(...(o.core ?? [9.0, 7.2, 3.6])) }, uOuter: { value: new THREE.Vector3(...(o.outer ?? [5.2, 1.9, 0.35])) },
      },
      vertexShader: FLAME_VS, fragmentShader: FLAME_FS, transparent: true, depthWrite: false, blending: THREE.AdditiveBlending, fog: false,
    }), n);
    specs.forEach((d, i) => { const s = d.s ?? 1; fl.setMatrixAt(i, m4.compose(new THREE.Vector3(d.p[0] + 0.03 * s, d.p[1] + 0.034 * s, d.p[2]), q.identity(), one.set(s, s, s))); });
    flameGeo.setAttribute("aIgnite", new THREE.InstancedBufferAttribute(ign, 1));
    flameGeo.setAttribute("aSeed", new THREE.InstancedBufferAttribute(seed, 1));
    fl.frustumCulled = false; fl.layers.set(NOINK); fl.renderOrder = 6;
    this.group.add(fl);
    // ground pools
    const pr = o.poolR ?? 0.45;
    if (pr > 0) {
      const pg = new THREE.PlaneGeometry(1, 1).rotateX(-Math.PI / 2);
      const pools = new THREE.InstancedMesh(pg, new THREE.ShaderMaterial({
        uniforms: this.poolU = { uTime: { value: 0 }, uPool: { value: new THREE.Vector3(...(o.pool ?? [0.55, 0.26, 0.07])) } },
        vertexShader: POOL_VS, fragmentShader: POOL_FS, transparent: true, depthWrite: false, blending: THREE.AdditiveBlending, fog: false,
        polygonOffset: true, polygonOffsetFactor: -4, polygonOffsetUnits: -4,
      }), n);
      specs.forEach((d, i) => { const s = (d.s ?? 1) * pr * 2; pools.setMatrixAt(i, m4.compose(new THREE.Vector3(d.p[0], d.p[1] + 0.004, d.p[2]), q.identity(), one.set(s, 1, s))); });
      pg.setAttribute("aIgnite", new THREE.InstancedBufferAttribute(ign, 1));
      pools.frustumCulled = false; pools.layers.set(NOINK); pools.renderOrder = 2;
      this.group.add(pools);
    } else this.poolU = { uTime: { value: 0 }, uPool: { value: new THREE.Vector3() } };
  }
  /** story time in seconds (lamps ignite against their spec.on) */
  update(t: number) { this.flameU.uTime.value = t; this.poolU.uTime.value = t; }
  /** up to n lit lamps nearest to `near` as glow points (radius r, colour col x the ignite ramp) */
  glows(t: number, near: THREE.Vector3, n = 6, r = 1.6, col: V3 = [1.0, 0.55, 0.2]): GlowPoint[] {
    const best: { d: number; i: number }[] = [];
    for (let i = 0; i < this.specs.length; i++) {
      const s = this.specs[i];
      if (s.on !== undefined && s.on >= 0 && t < s.on) continue;
      const d = (s.p[0] - near.x) ** 2 + (s.p[1] - near.y) ** 2 + (s.p[2] - near.z) ** 2;
      if (best.length < n || d < best[best.length - 1].d) {
        best.push({ d, i }); best.sort((a, b) => a.d - b.d); if (best.length > n) best.pop();
      }
    }
    return best.map(({ i }) => {
      const s = this.specs[i], on = s.on === undefined || s.on < 0 ? 1 : Math.min(1, Math.max(0, (t - s.on) / 0.2));
      return { p: [s.p[0], s.p[1] + 0.08, s.p[2]] as V3, col: col.map((c) => c * on) as V3, r: r * (s.s ?? 1) };
    });
  }
}

/** grid of lamps over a rectangle (x0..x1, z0..z1) at height y, spacing sp, with a jitter; returns specs */
export const lampGrid = (x0: number, x1: number, z0: number, z1: number, y: number, sp: number, on?: (x: number, z: number, i: number) => number, jit = 0.25): DiyaSpec[] => {
  const out: DiyaSpec[] = [];
  let i = 0;
  for (let x = x0; x <= x1 + 1e-6; x += sp) for (let z = z0; z <= z1 + 1e-6; z += sp) {
    const h = (Math.sin(i * 91.7) * 43758.5453) % 1, h2 = (Math.sin(i * 47.3 + 3) * 43758.5453) % 1;
    const px = x + (h - 0.5) * sp * jit, pz = z + (h2 - 0.5) * sp * jit;
    out.push({ p: [px, y, pz], on: on ? on(px, pz, i) : undefined });
    i++;
  }
  return out;
};
