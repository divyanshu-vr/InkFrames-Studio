// The far carpet of diyas (Ayodhya Deepotsav, causeway / tank-edge lamps far from the lens): every lamp is ONE HDR
// point (flame size in metres, perspective-scaled, with a pixel floor so far rows stay visible as dotted lines), and
// every lamp PATCH gets a soft additive glow quad on the ground (the warm carpet of light seen from the aerials).
// Both ignite per instance at a story time (s) with a short pop; everything is a pure function of the time uniform.
// Near the lens the set uses lamps.ts Diyas (real clay cups, teardrop flames, pools) instead.
import * as THREE from "three";
import { NOINK } from "../ink";

const DOT_VS = /* glsl */ `
attribute float aIgnite; attribute float aSeed;
uniform float uTime; uniform float uSize; uniform float uPx; uniform float uMin; uniform float uFade;
varying float vK; varying float vSeed;
void main() {
  vec4 mv = modelViewMatrix * vec4(position, 1.0);
  float k = clamp((uTime - aIgnite) / 0.14, 0.0, 1.0);
  vK = k * k * (3.0 - 2.0 * k) * (1.0 + 0.35 * sin(3.14159 * k));
  vSeed = aSeed;
  gl_Position = projectionMatrix * mv;
  float d = max(-mv.z, 0.05), px = uSize * uPx / d;
  vK *= mix(0.45, 1.0, clamp(px / uMin, 0.0, 1.0)) * (1.0 - 0.55 * smoothstep(uFade * 0.25, uFade, d));
  gl_PointSize = k > 0.0 ? max(px, uMin) : 0.0;
}`;
const DOT_FS = /* glsl */ `
uniform vec3 uCol; uniform float uTime;
varying float vK; varying float vSeed;
void main() {
  vec2 q = gl_PointCoord * 2.0 - 1.0;
  q.y *= 0.8;
  float d = dot(q, q);
  float a = exp(-d * 3.2) * (1.0 - smoothstep(0.7, 1.0, d));
  float fl = 0.84 + 0.16 * sin(uTime * 12.0 + vSeed * 53.0) * sin(uTime * 7.3 + vSeed * 17.0);
  if (a * vK < 0.01) discard;
  gl_FragColor = vec4(uCol * a * vK * fl, 1.0);
}`;
export type Dot = { x: number; y: number; z: number; on: number };
/** thousands of far lamps as HDR points (NOINK, additive, no fog: flames shine through the haze, a bit dimmer) */
export class LampDots {
  readonly points: THREE.Points;
  private U: Record<string, THREE.IUniform>;
  constructor(dots: Dot[], o: { size?: number; col?: [number, number, number]; minPx?: number; fade?: number } = {}) {
    const n = dots.length, pos = new Float32Array(n * 3), ign = new Float32Array(n), seed = new Float32Array(n);
    dots.forEach((d, i) => {
      pos[i * 3] = d.x; pos[i * 3 + 1] = d.y; pos[i * 3 + 2] = d.z;
      ign[i] = d.on; const s = Math.sin(i * 12.9898 + 0.7) * 43758.5453; seed[i] = s - Math.floor(s);
    });
    const g = new THREE.BufferGeometry();
    g.setAttribute("position", new THREE.BufferAttribute(pos, 3));
    g.setAttribute("aIgnite", new THREE.BufferAttribute(ign, 1));
    g.setAttribute("aSeed", new THREE.BufferAttribute(seed, 1));
    const minPx = o.minPx ?? 1.8;
    this.U = {
      uTime: { value: 0 }, uSize: { value: o.size ?? 0.1 }, uPx: { value: 2637 }, uMin: { value: minPx }, uFade: { value: o.fade ?? 420 },
      uCol: { value: new THREE.Vector3(...(o.col ?? [6.0, 3.0, 0.9])) },
    };
    const m = new THREE.ShaderMaterial({ uniforms: this.U, vertexShader: DOT_VS, fragmentShader: DOT_FS, transparent: true, depthWrite: false,
      blending: THREE.AdditiveBlending, fog: false });
    this.points = new THREE.Points(g, m);
    this.points.frustumCulled = false; this.points.layers.set(NOINK); this.points.renderOrder = 6;
    this.points.onBeforeRender = (r, _s, cam) => {
      const rt = r.getRenderTarget(), H = rt ? rt.height : r.domElement.height, c = cam as THREE.PerspectiveCamera;
      this.U.uPx.value = H / (2 * Math.tan(THREE.MathUtils.degToRad(c.fov ?? 40) / 2));
      this.U.uMin.value = minPx * H / 1920;
    };
  }
  update(t: number) { this.U.uTime.value = t; }
}

const PATCH_VS = /* glsl */ `
attribute float aIgnite;
uniform float uTime;
varying vec2 vUv; varying float vK; varying float vD;
void main() {
  vUv = uv;
  vK = clamp((uTime - aIgnite) / 0.3, 0.0, 1.0);
  vec4 mv = modelViewMatrix * instanceMatrix * vec4(position, 1.0);
  vD = -mv.z;
  gl_Position = projectionMatrix * mv;
}`;
const PATCH_FS = /* glsl */ `
uniform vec3 uCol; uniform vec2 uFog; uniform float uEdge;
varying vec2 vUv; varying float vK; varying float vD;
void main() {
  vec2 q = abs(vUv - 0.5) * 2.0;
  float r = length(max(q - uEdge, 0.0)) / (1.0 - uEdge);
  float a = (1.0 - smoothstep(0.0, 1.0, r)) * (0.7 + 0.3 * (1.0 - max(q.x, q.y)));
  a *= 1.0 - 0.75 * smoothstep(uFog.x, uFog.y, vD);
  if (a * vK < 0.003) discard;
  gl_FragColor = vec4(uCol * a * vK, 1.0);
}`;
export type Patch = { x: number; y: number; z: number; w: number; d: number; on: number; yaw?: number };
/** warm additive light on the ground under each lamp patch (instanced quads, slightly larger than the patch) */
export class PatchGlow {
  readonly mesh: THREE.InstancedMesh;
  private U: Record<string, THREE.IUniform>;
  constructor(patches: Patch[], o: { col?: [number, number, number]; margin?: number; fog?: [number, number]; edge?: number } = {}) {
    const n = patches.length, g = new THREE.PlaneGeometry(1, 1).rotateX(-Math.PI / 2), ign = new Float32Array(n);
    this.U = { uTime: { value: 0 }, uCol: { value: new THREE.Vector3(...(o.col ?? [0.5, 0.21, 0.05])) },
      uFog: { value: new THREE.Vector2(...(o.fog ?? [60, 420])) }, uEdge: { value: o.edge ?? 0.45 } };
    const m = new THREE.ShaderMaterial({ uniforms: this.U, vertexShader: PATCH_VS, fragmentShader: PATCH_FS, transparent: true, depthWrite: false,
      blending: THREE.AdditiveBlending, fog: false, polygonOffset: true, polygonOffsetFactor: -4, polygonOffsetUnits: -4 });
    this.mesh = new THREE.InstancedMesh(g, m, n);
    const M = new THREE.Matrix4(), q = new THREE.Quaternion(), mg = o.margin ?? 1.0;
    patches.forEach((p, i) => {
      q.setFromAxisAngle(new THREE.Vector3(0, 1, 0), p.yaw ?? 0);
      this.mesh.setMatrixAt(i, M.compose(new THREE.Vector3(p.x, p.y + 0.012, p.z), q, new THREE.Vector3(p.w + mg, 1, p.d + mg)));
      ign[i] = p.on;
    });
    g.setAttribute("aIgnite", new THREE.InstancedBufferAttribute(ign, 1));
    this.mesh.frustumCulled = false; this.mesh.layers.set(NOINK); this.mesh.renderOrder = 2;
  }
  update(t: number) { this.U.uTime.value = t; }
}
