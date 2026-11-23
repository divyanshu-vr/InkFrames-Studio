// Stylised water (from the bridge river): depression-angle colour gradient + drifting painted marks (crests, troughs,
// glints), two-tone sun visibility. Colours come from LOOK[light].water each frame (setWaterLook).
// Water pass additions:
//  - MirrorWater: a planar reflection (virtual mirrored camera rendered into a half-res target inside the water's
//    onBeforeRender, oblique near clip at the surface, like three's Reflector) mixed into the same stylised water:
//    ripple wobble, vertical light streaks (lamps and lit facades smear into wavy columns), fresnel share, marks on
//    top. Skips itself during the ink pass's normal render; re-projects the night lamp GLOW points into the mirror
//    camera's view space so reflected walls keep their warm pools. Characters (cards) are reflected for free.
//  - (SETS-LAKE, phase B) a WADER ZONE: round a man standing in the water (MirrorWater.wader(x, z, k, halfW)) the
//    reflection breaks into wobbly horizontal slivers, on the lens's side of him only (where his reflection lies);
//    off by default (k = 0), so every other use of MirrorWater draws exactly as before.
//  - oceanMaterial / swellAt: vertex-animated rolling swells (cosmic sea of milk), same function on the CPU so
//    floating things bob with the surface.
import * as THREE from "three";
import { waterNear, waterFar } from "./paint";
import { LFB, untone, twoTone, GLOW } from "./shade";
import { LOOK, LightName } from "./lights";

const WATER_DECL = `#include <common>
varying vec3 vWP;
uniform vec3 wNearC, wMidC, wFarC, wCrest, wTrough, wGlint, wShade;
uniform sampler2D wNearTex, wFarTex;
uniform float wTime, wFlow, wOpacity;`;
const WATER_COL = `
  vec3 wV = vWP - cameraPosition;
  float wd = length(wV);
  float wDep = asin(clamp(-wV.y / wd, 0.0, 1.0));
  float wf = 1.0 - smoothstep(0.0, 0.42, wDep);
  vec3 wc = mix(mix(wNearC, wMidC, smoothstep(0.0, 0.55, wf)), wFarC, smoothstep(0.55, 1.0, wf));
  vec2 wp = vWP.xz + vec2(wFlow * wTime, 0.0);
  vec4 mk = mix(texture2D(wNearTex, wp / 8.0), texture2D(wFarTex, wp / 40.0 + 0.37), smoothstep(25.0, 90.0, wd));
  wc = mix(wc, wTrough, mk.g * 0.6);
  wc = mix(wc, wCrest, mk.r * 0.7);
  wc = mix(wc, wGlint, mk.b * (0.3 + 0.5 * wf));
  diffuseColor.rgb = wc;
  diffuseColor.a = wOpacity;`;

export const WATER_U = {
  wNearC: { value: new THREE.Color() }, wMidC: { value: new THREE.Color() }, wFarC: { value: new THREE.Color() },
  wCrest: { value: new THREE.Color() }, wTrough: { value: new THREE.Color() }, wGlint: { value: new THREE.Color() },
  wShade: { value: new THREE.Vector3(0.5, 0.56, 0.72) }, wNearTex: { value: null as THREE.Texture | null }, wFarTex: { value: null as THREE.Texture | null },
  wTime: { value: 0 }, wFlow: { value: 0.35 }, wOpacity: { value: 1 },
};
let texReady = false;
const readyTex = () => {
  if (texReady) return;
  const n = waterNear(), f = waterFar();
  for (const t of [n, f]) { t.colorSpace = THREE.NoColorSpace; t.anisotropy = 16; t.needsUpdate = true; }
  WATER_U.wNearTex.value = n; WATER_U.wFarTex.value = f; texReady = true;
};
/** water material; opacity < 1 lets a mirrored reflection below the surface show through */
export const waterMaterial = (opacity = 1, flow = 0.35) => {
  readyTex();
  const m = new THREE.MeshLambertMaterial({ color: 0xffffff, transparent: opacity < 1, depthWrite: opacity >= 1 });
  m.onBeforeCompile = (sh) => {
    Object.assign(sh.uniforms, WATER_U, { wOpacity: { value: opacity }, wFlow: { value: flow } });
    sh.vertexShader = sh.vertexShader
      .replace("#include <common>", "#include <common>\nvarying vec3 vWP;")
      .replace("#include <project_vertex>", "#include <project_vertex>\nvWP = (modelMatrix * vec4(transformed, 1.0)).xyz;");
    sh.fragmentShader = sh.fragmentShader
      .replace("#include <common>", WATER_DECL)
      .replace("#include <map_fragment>", WATER_COL)
      .replace("#include <lights_fragment_begin>", "float sunVis = 1.0;\n" + LFB)
      .replace("#include <lights_fragment_end>", "#include <lights_fragment_end>\n  reflectedLight.directDiffuse = diffuseColor.rgb * mix(wShade, vec3(1.0), sunVis);\n  reflectedLight.indirectDiffuse = vec3(0.0);");
  };
  m.customProgramCacheKey = () => `water2_${opacity.toFixed(2)}_${flow.toFixed(2)}`;
  return m;
};
/** world.ts calls this once per frame */
export const setWaterLook = (light: LightName, t: number) => {
  const W = WATER_U, wc = LOOK[light].water;
  untone(wc.near, W.wNearC.value); untone(wc.mid, W.wMidC.value); untone(wc.far, W.wFarC.value);
  untone(wc.crest, W.wCrest.value); untone(wc.trough, W.wTrough.value); untone(wc.glint, W.wGlint.value);
  W.wShade.value.set(...wc.shade); W.wTime.value = t;
};

// ---------------- planar reflection water ----------------
export type MirrorOpts = {
  /** rectangle x0..x1, z0..z1 at water level y */
  x0: number; x1: number; z0: number; z1: number; y: number;
  /** reflection render-target scale vs the frame buffer (0.5 = half res) */
  res?: number;
  /** reflection share looking steeply down / at grazing angles (fresnel) */
  refl?: [number, number];
  /** multiply on the reflected image (sRGB hex; darker + bluer reads as water) */
  tint?: string;
  /** ripple wobble (uv units of the reflection), vertical light-streak tap spacing (uv), mark strength, mark drift m/s */
  wobble?: number; streak?: number; marks?: number; flow?: [number, number];
  /** ripple scale (1 = river chop, 0.3 = still pond) and speed */
  chop?: number; speed?: number;
  /** override the per-light water colours (sRGB on-screen targets) for this water only */
  colors?: { near: string; mid: string; far: string };
};
const MIRROR_DECL = `
varying vec3 vWP; varying vec4 vRef;
uniform vec3 wNearC, wMidC, wFarC, wCrest, wTrough, wGlint;
uniform sampler2D wNearTex, wFarTex, tRefl;
uniform float wTime, uHas, uWob, uStreak, uMarks, uChop, uSpeed, uOwn;
uniform vec2 uRefl, uFlow;
uniform vec3 uTint, uNearO, uMidO, uFarO;
uniform vec4 uWad; uniform float uWadW;`;
const MIRROR_COL = `
  vec3 wV = vWP - cameraPosition;
  float wd = length(wV);
  float wDep = asin(clamp(-wV.y / wd, 0.0, 1.0));
  float wf = 1.0 - smoothstep(0.0, 0.42, wDep);
  vec3 cN = mix(wNearC, uNearO, uOwn), cM = mix(wMidC, uMidO, uOwn), cF = mix(wFarC, uFarO, uOwn);
  vec3 wc = mix(mix(cN, cM, smoothstep(0.0, 0.55, wf)), cF, smoothstep(0.55, 1.0, wf));
  // ripples: a few drifting sines in world space, amplitude faded with distance (no shimmer far away)
  vec2 P = vWP.xz * uChop; float T = wTime * uSpeed;
  float ry = sin(P.y * 1.9 + P.x * 0.31 + T * 1.7) + 0.6 * sin(P.y * 3.7 - P.x * 0.53 - T * 2.3) + 0.3 * sin(P.x * 1.1 + P.y * 6.1 + T * 2.9);
  float rx = sin(P.x * 0.9 - P.y * 2.6 - T * 1.3) + 0.5 * sin(P.x * 2.1 + P.y * 4.4 + T * 2.1);
  float fade = 1.0 - 0.6 * smoothstep(30.0, 160.0, wd);
  vec2 uv = vRef.xy / vRef.w + vec2(rx, ry) * uWob * fade;
  // the wader zone: a wedge of water between him and the lens (as seen: within uWadW radians of him, nearer than he is)
  float wz = 0.0;
  if (uWad.z > 0.0) {
    vec2 wa = vWP.xz - cameraPosition.xz, wb = uWad.xy - cameraPosition.xz;
    float la = length(wa), lb = length(wb);
    float lat = abs(wa.x * wb.y - wa.y * wb.x) / max(1e-4, la * lb);
    wz = uWad.z * (1.0 - smoothstep(uWadW * 0.55, uWadW, lat)) * (1.0 - smoothstep(lb - 0.5, lb + 1.5, la)) * smoothstep(lb * 0.35, lb * 0.75, la);
    float sy = uv.y;
    uv.x += wz * (0.0045 * sin(sy * 760.0 + wTime * 2.6) + 0.0025 * sin(sy * 1900.0 - wTime * 4.1));
  }
  vec3 acc = vec3(0.0), mx = vec3(0.0);
  for (int k = -3; k <= 3; k++) {
    vec3 s = texture2D(tRefl, uv + vec2(0.0, float(k) * uStreak)).rgb;
    acc += s; mx = max(mx, s);
  }
  vec3 refl = mix(acc / 7.0, mx, 0.42) * uTint;
  float rk = mix(uRefl.x, uRefl.y, wf) * uHas;
  if (wz > 0.0) { float br = smoothstep(-0.1, 0.55, sin(uv.y * 520.0 - wTime * 1.7 + sin(vWP.x * 1.3) * 1.5)); rk *= 1.0 - wz * 0.62 * (1.0 - br); }
  wc = mix(wc, refl, rk);
  vec2 wp = vWP.xz + uFlow * wTime;
  vec4 mk = mix(texture2D(wNearTex, wp / 8.0), texture2D(wFarTex, wp / 40.0 + 0.37), smoothstep(25.0, 90.0, wd));
  wc = mix(wc, wTrough, mk.g * 0.55 * uMarks);
  wc = mix(wc, wCrest, mk.r * 0.6 * uMarks);
  wc += wGlint * mk.b * (0.25 + 0.5 * wf) * uMarks * 0.6;
  diffuseColor.rgb = wc;`;

const _m = new THREE.Matrix4(), _r = new THREE.Matrix4(), _p = new THREE.Vector3(), _l = new THREE.Vector3(), _n = new THREE.Vector3(0, 1, 0);
const _plane = new THREE.Plane(), _clip = new THREE.Vector4(), _q = new THREE.Vector4();
const _saved = Array.from({ length: 16 }, () => new THREE.Vector3());

/** a rectangle of reflective stylised water (planar mirror rendered per frame) */
export class MirrorWater {
  readonly mesh: THREE.Mesh;
  readonly U: Record<string, THREE.IUniform>;
  private rt: THREE.WebGLRenderTarget | null = null;
  private vcam = new THREE.PerspectiveCamera();
  private tm = new THREE.Matrix4();
  private y: number;
  private res: number;
  constructor(o: MirrorOpts) {
    readyTex();
    this.y = o.y; this.res = o.res ?? 0.5;
    const own = o.colors;
    this.U = {
      tRefl: { value: null }, uHas: { value: 0 }, uTexMat: { value: this.tm },
      uRefl: { value: new THREE.Vector2(...(o.refl ?? [0.45, 0.85])) }, uTint: { value: new THREE.Color(o.tint ?? "#c8c8e6") },
      uWob: { value: o.wobble ?? 0.004 }, uStreak: { value: o.streak ?? 0.004 }, uMarks: { value: o.marks ?? 0.6 },
      uFlow: { value: new THREE.Vector2(...(o.flow ?? [0.3, 0])) }, uChop: { value: o.chop ?? 1 }, uSpeed: { value: o.speed ?? 1 },
      uOwn: { value: own ? 1 : 0 }, uWad: { value: new THREE.Vector4(0, 0, 0, 1) }, uWadW: { value: 0.02 },
      uNearO: { value: own ? untone(own.near) : new THREE.Color() }, uMidO: { value: own ? untone(own.mid) : new THREE.Color() },
      uFarO: { value: own ? untone(own.far) : new THREE.Color() },
    };
    const m = new THREE.MeshBasicMaterial({ color: 0xffffff });
    m.onBeforeCompile = (sh) => {
      Object.assign(sh.uniforms, WATER_U, this.U);
      sh.vertexShader = sh.vertexShader
        .replace("#include <common>", "#include <common>\nvarying vec3 vWP; varying vec4 vRef; uniform mat4 uTexMat;")
        .replace("#include <project_vertex>", "#include <project_vertex>\nvWP = (modelMatrix * vec4(transformed, 1.0)).xyz;\nvRef = uTexMat * vec4(vWP, 1.0);");
      sh.fragmentShader = sh.fragmentShader
        .replace("#include <common>", "#include <common>\n" + MIRROR_DECL)
        .replace("#include <map_fragment>", MIRROR_COL);
    };
    m.customProgramCacheKey = () => "mirrorWater4";
    const g = new THREE.PlaneGeometry(o.x1 - o.x0, o.z1 - o.z0, 1, 1).rotateX(-Math.PI / 2).translate((o.x0 + o.x1) / 2, o.y, (o.z0 + o.z1) / 2);
    this.mesh = new THREE.Mesh(g, m);
    this.mesh.receiveShadow = false; this.mesh.castShadow = false; this.mesh.frustumCulled = false;
    this.mesh.onBeforeRender = (renderer, scene, camera) => this.mirror(renderer, scene as THREE.Scene, camera as THREE.PerspectiveCamera);
  }
  /** per-frame animation time (s) */
  update(t: number) { WATER_U.wTime.value = t; }
  /** a man standing in the water at (x, z): his reflection breaks into wobbly slivers (k 0..1; 0 = off), in a wedge
   *  halfW metres to either side of him as seen from the lens, on the lens's side of him */
  wader(x: number, z: number, k: number, halfW: number, lens: THREE.Vector3) {
    (this.U.uWad.value as THREE.Vector4).set(x, z, k, 1);
    this.U.uWadW.value = halfW / Math.max(1, Math.hypot(x - lens.x, z - lens.z));
  }
  /** per-frame calm controls: ripple wobble (uv), light-streak tap spacing (uv), reflection share [steep, grazing] */
  calm(wobble: number, streak: number, refl: [number, number]) {
    this.U.uWob.value = wobble; this.U.uStreak.value = streak; (this.U.uRefl.value as THREE.Vector2).set(refl[0], refl[1]);
  }

  private mirror(renderer: THREE.WebGLRenderer, scene: THREE.Scene, cam: THREE.PerspectiveCamera) {
    if (scene.overrideMaterial) return;                       // the ink pass's world-normal render: no reflection needed
    if (!(cam as THREE.PerspectiveCamera).isPerspectiveCamera) return;
    _p.setFromMatrixPosition(cam.matrixWorld);
    if (_p.y <= this.y + 0.01) { this.U.uHas.value = 0; return; }
    const cur = renderer.getRenderTarget();
    const W = cur ? cur.width : renderer.domElement.width, H = cur ? cur.height : renderer.domElement.height;
    const rw = Math.max(64, Math.round(W * this.res)), rh = Math.max(64, Math.round(H * this.res));
    if (!this.rt) this.rt = new THREE.WebGLRenderTarget(rw, rh, { type: THREE.HalfFloatType, samples: 4 });
    else if (this.rt.width !== rw || this.rt.height !== rh) this.rt.setSize(rw, rh);
    // mirrored camera: position, look target and up reflected across the plane y = this.y (three's Reflector)
    const vc = this.vcam, y = this.y;
    vc.copy(cam, false);
    _r.extractRotation(cam.matrixWorld);
    _l.set(0, 0, -1).applyMatrix4(_r).add(_p);
    vc.position.set(_p.x, 2 * y - _p.y, _p.z);
    vc.up.set(0, 1, 0).applyMatrix4(_r).reflect(_n);
    vc.lookAt(_l.x, 2 * y - _l.y, _l.z);
    vc.near = cam.near; vc.far = cam.far;
    vc.updateMatrixWorld(true);
    vc.projectionMatrix.copy(cam.projectionMatrix);
    vc.projectionMatrixInverse.copy(cam.projectionMatrixInverse);
    this.tm.set(0.5, 0, 0, 0.5, 0, 0.5, 0, 0.5, 0, 0, 0.5, 0.5, 0, 0, 0, 1).multiply(vc.projectionMatrix).multiply(vc.matrixWorldInverse);
    // oblique near plane = the water surface (nothing below it is drawn)
    _plane.setFromNormalAndCoplanarPoint(_n, _l.set(0, y, 0)).applyMatrix4(vc.matrixWorldInverse);
    _clip.set(_plane.normal.x, _plane.normal.y, _plane.normal.z, _plane.constant);
    const e = vc.projectionMatrix.elements;
    _q.set((Math.sign(_clip.x) + e[8]) / e[0], (Math.sign(_clip.y) + e[9]) / e[5], -1, (1 + e[10]) / e[14]);
    _clip.multiplyScalar(2 / _clip.dot(_q));
    e[2] = _clip.x; e[6] = _clip.y; e[10] = _clip.z + 1; e[14] = _clip.w;
    vc.layers.mask = cam.layers.mask;
    // lamp glows live in the main camera's view space: re-project them for the mirror camera
    const n = Math.min(GLOW.uGlowN.value, _saved.length);
    _m.multiplyMatrices(vc.matrixWorldInverse, cam.matrixWorld);
    for (let i = 0; i < n; i++) { _saved[i].copy(GLOW.uGlowPos.value[i]); GLOW.uGlowPos.value[i].applyMatrix4(_m); }
    const vis = this.mesh.visible, xr = renderer.xr.enabled, sh = renderer.shadowMap.autoUpdate;
    this.mesh.visible = false; renderer.xr.enabled = false; renderer.shadowMap.autoUpdate = false;
    renderer.setRenderTarget(this.rt);
    renderer.state.buffers.depth.setMask(true);
    renderer.clear(true, true, true);
    renderer.render(scene, vc);
    renderer.setRenderTarget(cur);
    renderer.xr.enabled = xr; renderer.shadowMap.autoUpdate = sh; this.mesh.visible = vis;
    for (let i = 0; i < n; i++) GLOW.uGlowPos.value[i].copy(_saved[i]);
    this.U.tRefl.value = this.rt.texture; this.U.uHas.value = 1;
  }
}

// ---------------- rolling swells (cosmic ocean of milk) ----------------
/** directional swells: [dir x, dir z, wavelength m, amplitude m, speed m/s] */
export const SWELLS: [number, number, number, number, number][] = [
  [0.94, 0.34, 23, 0.42, 3.1], [-0.6, 0.8, 14, 0.24, 2.4], [0.2, -0.98, 9, 0.12, 1.9], [0.75, -0.66, 5.5, 0.05, 1.5],
];
/** swell height at (x, z), time t (same as the shader) */
export const swellAt = (x: number, z: number, t: number) => {
  let h = 0;
  for (const [dx, dz, L, a, c] of SWELLS) { const k = (2 * Math.PI) / L; h += a * Math.sin((dx * x + dz * z) * k - t * c * k); }
  return h;
};
const SWELL_GLSL = () => {
  const terms = SWELLS.map(([dx, dz, L, a, c]) => {
    const k = ((2 * Math.PI) / L).toFixed(5);
    return `{ float ph = dot(vec2(${dx.toFixed(4)}, ${dz.toFixed(4)}), p) * ${k} - uSwT * ${(c * 2 * Math.PI / L).toFixed(5)};
      h += ${a.toFixed(4)} * sin(ph); g += ${a.toFixed(4)} * ${k} * cos(ph) * vec2(${dx.toFixed(4)}, ${dz.toFixed(4)}); }`;
  }).join("\n");
  return `uniform float uSwT; uniform float uSwK; varying float vSwH;
float swellH(vec2 p, out vec3 n) { float h = 0.0; vec2 g = vec2(0.0);
${terms}
  h *= uSwK; g *= uSwK; n = normalize(vec3(-g.x * 3.0, 1.0, -g.y * 3.0)); return h; }`;
};
export const OCEAN_U = { uSwT: { value: 0 }, uSwK: { value: 1 } };
/** milky sea: two-tone lit albedo (crest cream -> trough rose), swell displacement + analytic normals. Put the mesh
 *  on NOINK (the ink's normal pass would see the flat plane). Geometry: a horizontal grid with y = 0. */
export const oceanMaterial = (crest = "#fff6ee", trough = "#f2c9d6", far = "#ffd9d6") => {
  const m = twoTone(new THREE.MeshLambertMaterial({ color: 0xffffff }), 0.6);
  const prev = m.onBeforeCompile, mm = m;
  const cC = new THREE.Color(crest), cT = new THREE.Color(trough), cF = new THREE.Color(far);
  m.onBeforeCompile = (sh, r) => {
    prev.call(mm, sh, r);
    Object.assign(sh.uniforms, OCEAN_U, { uCr: { value: cC }, uTr: { value: cT }, uFa: { value: cF } });
    sh.vertexShader = sh.vertexShader
      .replace("#include <common>", "#include <common>\n" + SWELL_GLSL() + "\nvarying vec3 vOW;")
      .replace("#include <beginnormal_vertex>", "vec3 swN; float swH = swellH(position.xz, swN); vec3 objectNormal = swN;")
      .replace("#include <begin_vertex>", "vec3 transformed = vec3(position.x, position.y + swH, position.z); vSwH = swH;")
      .replace("#include <project_vertex>", "#include <project_vertex>\nvOW = (modelMatrix * vec4(transformed, 1.0)).xyz;");
    sh.fragmentShader = sh.fragmentShader
      .replace("#include <common>", "#include <common>\nvarying float vSwH; varying vec3 vOW; uniform vec3 uCr, uTr, uFa; uniform float uSwK;")
      .replace("#include <map_fragment>", `
  float swk = smoothstep(-0.55, 0.6, vSwH / max(uSwK, 0.01));
  vec3 oc = mix(uTr, uCr, swk);
  oc = mix(oc, vec3(1.0), 0.55 * smoothstep(0.42, 0.62, vSwH / max(uSwK, 0.01)));
  float od = length(vOW.xz - cameraPosition.xz);
  diffuseColor.rgb = mix(oc, uFa, smoothstep(40.0, 260.0, od));`);
  };
  m.customProgramCacheKey = () => "ocean3";
  return m;
};
