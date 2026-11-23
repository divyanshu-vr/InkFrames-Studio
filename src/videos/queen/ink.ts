// World pass, LOOK v2 (owner LOOK). Still exported as InkPass (the composer's first pass, before the motion blur and the
// lens), it now does four things from ONE world-only re-render (camera layer 0: character cards, effect cards, sky,
// clouds and smoke live on NOINK and are never part of it):
//   1. AMBIENT OCCLUSION: N8AO (n8ao 1.10.3, deterministic blue noise, no temporal accumulation) on the world-only depth,
//      applied only where the world is the front-most surface, so the 2D cards are never darkened (they keep their own
//      contact blobs). Warm-tinted (blue darkens most), radius in metres per light (env.ts), denoise radius in px x
//      output height / 1920.
//   2. SUN SHAFTS: a 28-step ray march through the sun's VSM shadow map at half resolution (exponential height density,
//      Henyey-Greenstein forward scattering), blurred, added on top: light shafts between pillars, glow in lit haze.
//      Needs the canvas in VSM shadow mode (`shadows="variance"`); silently off otherwise.
//   3. WORLD CONTOUR: the old heavy black ink is gone. Silhouettes only (no creases, no box edges), thin (1.5 -> 0.9 px
//      at 1080x1920), drawn as a DARKER SHADE OF THE LOCAL COLOUR (not black), fading with distance. Strength per light.
//      `{ classic: true }` restores the old 5 px black ink (A/B only).
//   4. Composite back into the input buffer (colour only; the composer's depth texture stays intact).
// A/B switches for test stills (inputProps.post): ao, vol, wink ("off" | "contour" | "classic"), aoDebug.
// The world-only normal + depth render uses vertex normals (normal maps never make ink noise).
import * as THREE from "three";
import { Pass } from "postprocessing";
import { getInputProps } from "remotion";
// @ts-ignore n8ao ships no type declarations (typed below)
import { N8AOPostPass } from "n8ao";
import type { LookPost } from "./env";
import { LOOK_LEGACY } from "./shade";

/** Layer for things that must never be outlined (camera-facing sprites, sky, clouds, smoke). */
export const NOINK = 3;

type N8Config = { aoSamples: number; aoRadius: number; denoiseSamples: number; denoiseRadius: number; distanceFalloff: number; intensity: number;
  denoiseIterations: number; renderMode: number; color: THREE.Color; gammaCorrection: boolean; screenSpaceRadius: boolean; halfRes: boolean;
  colorMultiply: boolean; transparencyAware: boolean; accumulate: boolean };
type N8Pass = { configuration: N8Config; setDepthTexture(t: THREE.Texture): void; setSize(w: number, h: number): void;
  render(r: THREE.WebGLRenderer, i: THREE.WebGLRenderTarget, o: THREE.WebGLRenderTarget | null): void; dispose(): void };
const N8 = N8AOPostPass as unknown as new (scene: THREE.Scene, camera: THREE.Camera, w: number, h: number) => N8Pass;

export type InkOptions = {
  color?: THREE.ColorRepresentation; // sRGB hex of the ink
  strength?: number; // max opacity
  widthNear?: number; // silhouette / depth-jump line width in px at distNear (1080x1920 output)
  widthFar?: number; // ... at distFar
  distNear?: number; // m
  distFar?: number; // m
  creaseScale?: number; // crease line width / silhouette line width (0 = no creases)
  depthLo?: number; // relative depth jump (1 - z_near / z_far) where lines start
  depthHi?: number; // ... where they are full strength
  angleLo?: number; // crease angle (deg) where lines start
  angleHi?: number; // ... where they are full strength
  concaveGain?: number; // strength of concave folds (object meets ground, inner corners)
  farOpacity?: number; // opacity multiplier reached at distFar
  fadeNear?: number; // m: start of the far fade-out
  fadeFar?: number; // m: lines gone
  /** 0 = ink colour, 1 = a darker shade of the local colour (selfMul x the pixel, in display space) */
  selfInk?: number;
  selfMul?: number;
  /** the old heavy black world ink (5.1 -> 3.3 px, creases): A/B only */
  classic?: boolean;
  /** screen-space AO / sun shafts on (defaults true; inputProps post.ao / post.vol override) */
  ao?: boolean;
  vol?: boolean;
};

/** LOOK v2: thin, low-contrast silhouette contour in the local colour (no creases, no box edges) */
const DEF: Required<Omit<InkOptions, "classic" | "ao" | "vol">> = {
  color: "#241a20", strength: 0.55,
  widthNear: 1.5, widthFar: 0.9, distNear: 6, distFar: 90, creaseScale: 0,
  depthLo: 0.03, depthHi: 0.09, angleLo: 35, angleHi: 50, concaveGain: 0,
  farOpacity: 0.5, fadeNear: 60, fadeFar: 220, selfInk: 0.9, selfMul: 0.5,
};
/** the HEAVY comic ink of the Colachel ship look-dev (colachel_lab ColachelLab.tsx INK.heavy): the storm-oil reference
 *  outlines its ships like characters. The user picked ship v2 on stills rendered with this preset, so the sea sets
 *  (sets/sea.ts) use it as their SetModule.INK. */
export const INK_HEAVY_SHIP: InkOptions = {
  color: "#0d0a0b", strength: 1, widthNear: 7.5, widthFar: 5.0, distNear: 10, distFar: 180, creaseScale: 0.62, depthLo: 0.012, depthHi: 0.04,
  angleLo: 34, angleHi: 50, concaveGain: 0.4, farOpacity: 0.9, fadeNear: 700, fadeFar: 1600, selfInk: 0, selfMul: 0.5,
};
/** the old heavy black world ink (bridge / Diwali look) */
const CLASSIC: Required<Omit<InkOptions, "classic" | "ao" | "vol">> = {
  color: "#030303", strength: 1.0,
  widthNear: 5.1, widthFar: 3.3, distNear: 6, distFar: 90, creaseScale: 0.8,
  depthLo: 0.01, depthHi: 0.03, angleLo: 35, angleHi: 50, concaveGain: 0.7,
  farOpacity: 0.95, fadeNear: 150, fadeFar: 450, selfInk: 0, selfMul: 0.5,
};

const FS_VERT = /* glsl */ `
varying vec2 vUv;
void main() { vUv = uv; gl_Position = vec4(position.xy, 0.0, 1.0); }`;

// world-only normal pass (scene.overrideMaterial); works for Mesh, InstancedMesh and SkinnedMesh (ASSETS request:
// the skinning chunks are no-ops unless the object is skinned, so animated GLBs get their contour and AO from the
// posed mesh, not the bind pose). Cut-out materials (map + alphaTest) keep their shape: see onBeforeRender below.
const NORMAL_VERT = /* glsl */ `
#include <common>
#include <skinning_pars_vertex>
uniform mat3 cutUv;
varying vec3 vN;
varying vec3 vV;
varying vec2 vCut;
void main() {
  #include <beginnormal_vertex>
  #include <skinbase_vertex>
  #include <skinnormal_vertex>
  #include <defaultnormal_vertex>
  vN = transformedNormal;
  vCut = (cutUv * vec3(uv, 1.0)).xy;
  #include <begin_vertex>
  #include <skinning_vertex>
  #include <project_vertex>
  vV = mvPosition.xyz;
}`;
const NORMAL_FRAG = /* glsl */ `
uniform sampler2D tCut;
uniform float cut;
varying vec3 vN;
varying vec3 vV;
varying vec2 vCut;
void main() {
  if (cut > 0.0 && texture2D(tCut, vCut).a < cut) discard;
  vec3 n;
  if (dot(vN, vN) < 1e-8) n = normalize(cross(dFdx(vV), dFdy(vV)));   // geometry without normals
  else n = normalize(vN) * (gl_FrontFacing ? 1.0 : -1.0);            // back faces of double-sided planes
  gl_FragColor = vec4(n, 1.0);
}`;

const MASK_FRAG = /* glsl */ `
#include <packing>
uniform sampler2D tNormal;
uniform sampler2D tDepth;
uniform sampler2D tMainDepth;
uniform vec2 texel;
uniform float cNear;
uniform float cFar;
uniform float p00;
uniform float p11;
uniform float wNear;
uniform float wFar;
uniform float dNear;
uniform float dFar;
uniform float creaseScale;
uniform float depthLo;
uniform float depthHi;
uniform float cosLo;
uniform float cosHi;
uniform float concaveGain;
uniform float farOpacity;
uniform float fadeNear;
uniform float fadeFar;
uniform float strength;
uniform float useMain;
uniform float pxScale;   // output px per 1080x1920 px
uniform vec2 fogRange;   // scene fog near / far (m); far <= near = no fog tint
uniform float fogStart;  // ink stays pure up to here (m), then tints toward the fog colour
varying vec2 vUv;

const vec2 STEP[4] = vec2[4](vec2(1.0, 0.0), vec2(0.0, 1.0), vec2(1.0, 1.0), vec2(1.0, -1.0));
const float SLEN[4] = float[4](1.0, 1.0, 1.41421, 1.41421);
#define RMAX 9

float dist(sampler2D t, vec2 uv) { return -perspectiveDepthToViewZ(textureLod(t, uv, 0.0).x, cNear, cFar); }
vec3 viewPos(vec2 uv, float d) { vec2 n = uv * 2.0 - 1.0; return vec3(n.x * d / p00, n.y * d / p11, -d); }

float crease(vec3 n0, vec3 P0, float zc, vec2 uq, float zq) {
  vec4 nq = textureLod(tNormal, uq, 0.0);
  if (nq.a < 0.5 || abs(zq - zc) > zc * depthLo) return 0.0;
  float k = 1.0 - smoothstep(cosHi, cosLo, dot(n0, nq.xyz));
  if (dot(viewPos(uq, zq) - P0, n0) > 0.0) k *= concaveGain;
  return k;
}

void main() {
  vec4 nc = textureLod(tNormal, vUv, 0.0);
  if (nc.a < 0.5 || strength <= 0.0) { gl_FragColor = vec4(0.0); return; }
  float zc = dist(tDepth, vUv);
  if (useMain > 0.5) {
    float zm = dist(tMainDepth, vUv);
    zm = min(zm, dist(tMainDepth, vUv + vec2(texel.x, 0.0)));
    zm = min(zm, dist(tMainDepth, vUv - vec2(texel.x, 0.0)));
    zm = min(zm, dist(tMainDepth, vUv + vec2(0.0, texel.y)));
    zm = min(zm, dist(tMainDepth, vUv - vec2(0.0, texel.y)));
    if (zm < zc * 0.985 - 0.03) { gl_FragColor = vec4(0.0); return; }
  }
  float t = clamp(log(zc / dNear) / log(dFar / dNear), 0.0, 1.0);
  float w = mix(wNear, wFar, t) * pxScale;
  float hc = 0.5 * w * creaseScale;
  float Wc = 1.0 / zc;
  vec3 n0 = nc.xyz;
  vec3 P0 = viewPos(vUv, zc);
  float eD = 0.0, eN = 0.0;
  for (int a = 0; a < 4; a++) {
    for (int r = 1; r <= RMAX; r++) {
      vec2 o = STEP[a] * texel * float(r);
      float d = (float(r) - 0.5) * SLEN[a];
      float cw = clamp(w + 0.5 - d, 0.0, 1.0);
      float ch = clamp(hc + 0.5 - d, 0.0, 1.0);
      if (cw <= 0.0 && ch <= 0.0) break;
      float z1 = dist(tDepth, vUv - o), z2 = dist(tDepth, vUv + o);
      float s = (1.0 / z1 + 1.0 / z2 - 2.0 * Wc) / Wc;
      eD = max(eD, smoothstep(depthLo, depthHi, -s) * cw);
      if (ch > 0.0) eN = max(eN, max(crease(n0, P0, zc, vUv - o, z1), crease(n0, P0, zc, vUv + o, z2)) * ch);
    }
  }
  float ink = max(eD, eN) * strength * mix(1.0, farOpacity, t) * (1.0 - smoothstep(fadeNear, fadeFar, zc));
  float f0 = max(fogRange.x, fogStart);
  float fogK = fogRange.y > f0 ? clamp((zc - f0) / (fogRange.y - f0), 0.0, 1.0) : 0.0;
  gl_FragColor = vec4(ink, fogK, 0.0, 1.0);
}`;

// ---- sun shafts: ray march through the VSM shadow map (half resolution) ----
const VOL_FRAG = /* glsl */ `
uniform sampler2D tMainDepth;
uniform sampler2D tVsm;
uniform mat4 shadowMat;
uniform mat4 projInv;
uniform mat4 viewInv;
uniform vec3 camPos;
uniform vec3 sunDir;
uniform vec3 sunCol;
uniform float maxDist;
uniform float k;
uniform float g;
uniform float base;
uniform float falloff;
uniform float bias;
uniform float hazeK;   // share of the uniform lit-air glow kept (0 = shafts only where light and shadow alternate)
varying vec2 vUv;
#define STEPS 28
float ign(vec2 p) { return fract(52.9829189 * fract(dot(p, vec2(0.06711056, 0.00583715)))); }
float vis(vec4 s) {
  vec3 sc = s.xyz / s.w;
  if (sc.x < 0.0 || sc.x > 1.0 || sc.y < 0.0 || sc.y > 1.0 || sc.z > 1.0) return 1.0;
  vec2 m = textureLod(tVsm, sc.xy, 0.0).rg;
  float z = sc.z + bias;
  if (z <= m.x) return 1.0;
  float v = max(m.y * m.y, 1e-7), d = z - m.x;
  return clamp((v / (v + d * d) - 0.3) / 0.65, 0.0, 1.0);
}
void main() {
  float d = textureLod(tMainDepth, vUv, 0.0).x;
  vec4 vp = projInv * vec4(vUv * 2.0 - 1.0, d * 2.0 - 1.0, 1.0);
  vp /= vp.w;
  float dist = d >= 0.99999 ? maxDist : min(length(vp.xyz), maxDist);
  vec3 dirW = normalize((viewInv * vec4(normalize(vp.xyz), 0.0)).xyz);
  float stepL = dist / float(STEPS), j = ign(gl_FragCoord.xy), acc = 0.0, tot = 0.0;
  for (int i = 0; i < STEPS; i++) {
    vec3 p = camPos + dirW * ((float(i) + j) * stepL);
    float rho = exp(-max(p.y - base, 0.0) / falloff);
    acc += vis(shadowMat * vec4(p, 1.0)) * rho; tot += rho;
  }
  // a ray through uniformly lit air is just haze (the fog already paints it): keep only the light that sits next to
  // shadow along the ray (shafts between pillars, crepuscular rays past towers), plus hazeK of the uniform glow
  float occl = 1.0 - acc / max(tot, 1e-4);
  float w = mix(hazeK, 1.0, smoothstep(0.03, 0.3, occl));
  float c = dot(dirW, sunDir);
  float hg = (1.0 - g * g) / pow(max(1.0 + g * g - 2.0 * g * c, 1e-4), 1.5);
  gl_FragColor = vec4(sunCol * (acc * stepL * k * w * (0.3 + 0.7 * hg)), 1.0);
}`;
const BLUR_FRAG = /* glsl */ `
uniform sampler2D tSrc;
uniform vec2 dir;
varying vec2 vUv;
void main() {
  vec3 c = texture2D(tSrc, vUv).rgb * 0.2270270;
  c += (texture2D(tSrc, vUv + dir * 1.3846154).rgb + texture2D(tSrc, vUv - dir * 1.3846154).rgb) * 0.3162162;
  c += (texture2D(tSrc, vUv + dir * 3.2307692).rgb + texture2D(tSrc, vUv - dir * 3.2307692).rgb) * 0.0702703;
  gl_FragColor = vec4(c, 1.0);
}`;

const COMP_FRAG = /* glsl */ `
#include <packing>
uniform sampler2D inputBuffer;
uniform sampler2D tMask;
uniform sampler2D tNormal;
uniform sampler2D tDepth;
uniform sampler2D tMainDepth;
uniform sampler2D tAO;
uniform sampler2D tVol;
uniform vec2 texel;
uniform vec3 inkColor;
uniform vec3 fogColor;
uniform float fogInk;
uniform float selfInk;
uniform float selfMul;
uniform float aoOn;
uniform vec3 aoGamma;
uniform float volOn;
uniform float useMain;
uniform float cNear;
uniform float cFar;
uniform int debug;
varying vec2 vUv;
float m(float x, float y) { return texture2D(tMask, vUv + vec2(x, y) * texel).r; }
float dist(sampler2D t, vec2 uv) { return -perspectiveDepthToViewZ(texture2D(t, uv).x, cNear, cFar); }
void main() {
  float a = (4.0 * m(0.0, 0.0)
    + 2.0 * (m(1.0, 0.0) + m(-1.0, 0.0) + m(0.0, 1.0) + m(0.0, -1.0))
    + m(1.0, 1.0) + m(-1.0, 1.0) + m(1.0, -1.0) + m(-1.0, -1.0)) / 16.0;
  vec4 c = texture2D(inputBuffer, vUv);
  if (debug == 1) { gl_FragColor = vec4(vec3(1.0 - a), 1.0); return; }
  if (debug == 2) { gl_FragColor = vec4(texture2D(tNormal, vUv).xyz * 0.5 + 0.5, 1.0); return; }
  // ambient occlusion on world pixels only (no card / effect in front of the world here)
  if (aoOn > 0.5) {
    float ao = texture2D(tAO, vUv).r;
    float front = texture2D(tNormal, vUv).a;
    if (useMain > 0.5 && front > 0.5) { float zw = dist(tDepth, vUv), zm = dist(tMainDepth, vUv); if (zm < zw * 0.985 - 0.03) front = 0.0; }
    vec3 k = pow(vec3(clamp(ao, 0.0, 1.0)), aoGamma);
    if (debug == 3) { gl_FragColor = vec4(mix(vec3(1.0), k, front), 1.0); return; }
    c.rgb *= mix(vec3(1.0), k, front);
  }
  if (volOn > 0.5) {
    vec3 v = texture2D(tVol, vUv).rgb;
    if (debug == 4) { gl_FragColor = vec4(v, 1.0); return; }
    c.rgb += v;
  }
  // contour / ink in display space (like Canvas2D): coverage -> darkness is linear on screen
  float fk = texture2D(tMask, vUv).g;
  fk = max(fk, max(texture2D(tMask, vUv + vec2(texel.x, 0.0)).g, texture2D(tMask, vUv - vec2(texel.x, 0.0)).g));
  fk = max(fk, max(texture2D(tMask, vUv + vec2(0.0, texel.y)).g, texture2D(tMask, vUv - vec2(0.0, texel.y)).g));
  vec3 inkC = mix(inkColor, fogColor, fk * fogInk);
  vec3 g = pow(max(c.rgb, 0.0), vec3(1.0 / 2.2));
  vec3 ig = mix(pow(inkC, vec3(1.0 / 2.2)), g * selfMul, selfInk);
  gl_FragColor = vec4(pow(mix(g, ig, a), vec3(2.2)), c.a);
}`;

const COPY_FRAG = /* glsl */ `
uniform sampler2D tSrc;
varying vec2 vUv;
void main() {
  gl_FragColor = texture2D(tSrc, vUv);
  #include <colorspace_fragment>
}`;

const postToggles = () => (getInputProps() as { post?: { ao?: boolean; vol?: boolean; wink?: string; inkDebug?: number; aoR?: number; aoI?: number; aoSS?: number } }).post ?? {};

export class InkPass extends Pass {
  /** 0 = normal, 1 = ink mask, 2 = world normals, 3 = AO, 4 = sun shafts */
  debug = 0;
  private world: THREE.Scene;
  private cam: THREE.PerspectiveCamera;
  private rt: THREE.WebGLRenderTarget;
  private maskRT: THREE.WebGLRenderTarget;
  private tmpRT: THREE.WebGLRenderTarget;
  private aoRT: THREE.WebGLRenderTarget;
  private volA: THREE.WebGLRenderTarget;
  private volB: THREE.WebGLRenderTarget;
  private normalMat: THREE.ShaderMaterial;
  private maskMat: THREE.ShaderMaterial;
  private compMat: THREE.ShaderMaterial;
  private copyMat: THREE.ShaderMaterial;
  private volMat: THREE.ShaderMaterial;
  private blurMat: THREE.ShaderMaterial;
  private n8: N8Pass | null = null;
  private fsScene = new THREE.Scene();
  private fsCam = new THREE.OrthographicCamera(-1, 1, 1, -1, 0, 1);
  private quad: THREE.Mesh;
  private clearCol = new THREE.Color();
  private aoOn: boolean;
  private volOn: boolean;
  private inkStrength: number;
  private sun: THREE.DirectionalLight | null = null;
  private hPx = 1920;
  private tune: { aoR?: number; aoI?: number; aoSS?: number };
  /** this pass's own options (constructor) and the per-set preset currently laid over them (usePreset) */
  private base: InkOptions = {};
  private forceOff = false;
  private presetKey = "";

  constructor(scene: THREE.Scene, camera: THREE.PerspectiveCamera, options: InkOptions = {}) {
    super("InkPass");
    const tg = postToggles();
    const classic = options.classic ?? (tg.wink === "classic" || LOOK_LEGACY);
    const o = { ...(classic ? CLASSIC : DEF), ...options };
    this.forceOff = tg.wink === "off";
    if (this.forceOff) o.strength = 0;
    this.base = { ...o };
    this.inkStrength = o.strength;
    this.aoOn = (options.ao ?? true) && tg.ao !== false && !LOOK_LEGACY;
    this.volOn = (options.vol ?? true) && tg.vol !== false && !LOOK_LEGACY;
    this.debug = tg.inkDebug ?? 0;
    this.tune = { aoR: tg.aoR, aoI: tg.aoI, aoSS: tg.aoSS };
    this.world = scene;
    this.cam = camera;
    this.cam.layers.enable(NOINK); // the main render still shows the NOINK layer (and its shadows)
    this.needsSwap = false; // writes back into the input buffer (keeps the composer's depth texture intact)
    this.needsDepthTexture = true;

    this.rt = new THREE.WebGLRenderTarget(1, 1, {
      type: THREE.HalfFloatType, minFilter: THREE.NearestFilter, magFilter: THREE.NearestFilter,
      generateMipmaps: false, depthBuffer: true, samples: 0,
      depthTexture: new THREE.DepthTexture(1, 1, THREE.UnsignedIntType),
    });
    const lin = { minFilter: THREE.LinearFilter, magFilter: THREE.LinearFilter, generateMipmaps: false, depthBuffer: false };
    this.maskRT = new THREE.WebGLRenderTarget(1, 1, { type: THREE.UnsignedByteType, minFilter: THREE.NearestFilter, magFilter: THREE.NearestFilter, generateMipmaps: false, depthBuffer: false });
    this.tmpRT = new THREE.WebGLRenderTarget(1, 1, { type: THREE.HalfFloatType, ...lin });
    this.aoRT = new THREE.WebGLRenderTarget(1, 1, { type: THREE.UnsignedByteType, ...lin });
    this.volA = new THREE.WebGLRenderTarget(1, 1, { type: THREE.HalfFloatType, ...lin });
    this.volB = new THREE.WebGLRenderTarget(1, 1, { type: THREE.HalfFloatType, ...lin });

    this.normalMat = new THREE.ShaderMaterial({
      vertexShader: NORMAL_VERT, fragmentShader: NORMAL_FRAG, side: THREE.DoubleSide,
      uniforms: { tCut: { value: null }, cut: { value: 0 }, cutUv: { value: new THREE.Matrix3() } },
    });
    this.normalMat.onBeforeRender = (_r, _s, _c, _g, object, group) => {
      const mat = (object as THREE.Mesh).material as THREE.Material | THREE.Material[];
      const gi = (group as unknown as { materialIndex?: number } | null)?.materialIndex ?? 0;
      const src = (Array.isArray(mat) ? mat[gi] : mat) as THREE.MeshLambertMaterial;
      const u = this.normalMat.uniforms;
      const map = src && src.alphaTest > 0 ? src.map : null;
      u.tCut.value = map; u.cut.value = map ? src.alphaTest : 0;
      if (map) { map.updateMatrix(); (u.cutUv.value as THREE.Matrix3).copy(map.matrix); }
      this.normalMat.uniformsNeedUpdate = true;
    };
    const fs = (fragmentShader: string, uniforms: Record<string, THREE.IUniform>) =>
      new THREE.ShaderMaterial({ vertexShader: FS_VERT, fragmentShader, uniforms, depthTest: false, depthWrite: false });
    const texel = new THREE.Vector2(1, 1);
    this.maskMat = fs(MASK_FRAG, {
      tNormal: { value: this.rt.texture }, tDepth: { value: this.rt.depthTexture }, tMainDepth: { value: null },
      texel: { value: texel }, cNear: { value: 0.2 }, cFar: { value: 1500 }, p00: { value: 1 }, p11: { value: 1 },
      wNear: { value: o.widthNear }, wFar: { value: o.widthFar }, dNear: { value: o.distNear }, dFar: { value: o.distFar },
      creaseScale: { value: o.creaseScale }, depthLo: { value: o.depthLo }, depthHi: { value: o.depthHi },
      cosLo: { value: Math.cos((o.angleLo * Math.PI) / 180) }, cosHi: { value: Math.cos((o.angleHi * Math.PI) / 180) },
      concaveGain: { value: o.concaveGain }, farOpacity: { value: o.farOpacity },
      fadeNear: { value: o.fadeNear }, fadeFar: { value: o.fadeFar }, strength: { value: o.strength }, useMain: { value: 0 }, pxScale: { value: 1 },
      fogRange: { value: new THREE.Vector2(0, 0) }, fogStart: { value: 60 },
    });
    this.compMat = fs(COMP_FRAG, {
      inputBuffer: { value: null }, tMask: { value: this.maskRT.texture }, tNormal: { value: this.rt.texture },
      tDepth: { value: this.rt.depthTexture }, tMainDepth: { value: null }, tAO: { value: this.aoRT.texture }, tVol: { value: this.volA.texture },
      texel: { value: texel }, inkColor: { value: new THREE.Color(o.color) }, debug: { value: 0 },
      fogColor: { value: new THREE.Color() }, fogInk: { value: 0.3 }, selfInk: { value: o.selfInk }, selfMul: { value: o.selfMul },
      aoOn: { value: 0 }, aoGamma: { value: new THREE.Vector3(1, 1.08, 1.22) }, volOn: { value: 0 }, useMain: { value: 0 },
      cNear: { value: 0.1 }, cFar: { value: 1500 },
    });
    this.copyMat = fs(COPY_FRAG, { tSrc: { value: this.tmpRT.texture } });
    this.volMat = fs(VOL_FRAG, {
      tMainDepth: { value: null }, tVsm: { value: null }, shadowMat: { value: new THREE.Matrix4() }, projInv: { value: new THREE.Matrix4() },
      viewInv: { value: new THREE.Matrix4() }, camPos: { value: new THREE.Vector3() }, sunDir: { value: new THREE.Vector3(0, 1, 0) },
      sunCol: { value: new THREE.Vector3(1, 1, 1) }, maxDist: { value: 60 }, k: { value: 0 }, g: { value: 0.55 }, base: { value: 0 },
      falloff: { value: 8 }, bias: { value: 0 }, hazeK: { value: 0 },
    });
    this.blurMat = fs(BLUR_FRAG, { tSrc: { value: null }, dir: { value: new THREE.Vector2() } });
    this.quad = new THREE.Mesh(new THREE.PlaneGeometry(2, 2), this.maskMat);
    this.quad.frustumCulled = false;
    this.fsScene.add(this.quad);
    if (this.aoOn) {
      const n8 = new N8(scene, camera, 1, 1), c = n8.configuration;
      c.transparencyAware = false; // also stops the per-frame scene scan for transparent materials
      c.accumulate = false; c.halfRes = false; c.screenSpaceRadius = false; c.gammaCorrection = false;
      c.aoSamples = 16; c.denoiseSamples = 8; c.denoiseIterations = 2; c.denoiseRadius = 12;
      c.renderMode = 1; c.colorMultiply = false; c.color = new THREE.Color(0, 0, 0);
      n8.setDepthTexture(this.rt.depthTexture!);
      this.n8 = n8;
    }
  }

  /** the per-set world-ink preset (SetModule.INK, e.g. INK_HEAVY_SHIP on the sea sets) laid over this pass's own
   *  options; undefined restores them. Called by the composer every frame; touches the uniforms only when the preset
   *  changes. The A/B switch post.wink "off" always wins. */
  usePreset(over?: InkOptions) {
    const key = over ? JSON.stringify(over) : "";
    if (key === this.presetKey) return;
    this.presetKey = key;
    this.set({ ...this.base, ...(over ?? {}) });
    if (this.forceOff) this.inkStrength = 0;
  }

  /** live tuning, e.g. ink.set({ widthNear: 4.2, concaveGain: 0.5 }) */
  set(options: InkOptions) {
    const u = this.maskMat.uniforms;
    const map: [keyof InkOptions, string][] = [["widthNear", "wNear"], ["widthFar", "wFar"], ["distNear", "dNear"], ["distFar", "dFar"],
      ["creaseScale", "creaseScale"], ["depthLo", "depthLo"], ["depthHi", "depthHi"], ["concaveGain", "concaveGain"],
      ["farOpacity", "farOpacity"], ["fadeNear", "fadeNear"], ["fadeFar", "fadeFar"]];
    for (const [k, n] of map) if (options[k] !== undefined) u[n].value = options[k];
    if (options.strength !== undefined) this.inkStrength = options.strength;
    if (options.angleLo !== undefined) u.cosLo.value = Math.cos((options.angleLo * Math.PI) / 180);
    if (options.angleHi !== undefined) u.cosHi.value = Math.cos((options.angleHi * Math.PI) / 180);
    if (options.color !== undefined) (this.compMat.uniforms.inkColor.value as THREE.Color).set(options.color);
    if (options.selfInk !== undefined) this.compMat.uniforms.selfInk.value = options.selfInk;
    if (options.selfMul !== undefined) this.compMat.uniforms.selfMul.value = options.selfMul;
  }

  /** legacy A/B: the old hard PCF shadows (the canvas asks for VSM) */
  override initialize(renderer: THREE.WebGLRenderer, alpha: boolean, frameBufferType: number) {
    super.initialize(renderer, alpha, frameBufferType);
    if (LOOK_LEGACY && renderer.shadowMap.type !== THREE.PCFShadowMap) renderer.shadowMap.type = THREE.PCFShadowMap;
  }

  override setDepthTexture(depthTexture: THREE.Texture) {
    this.maskMat.uniforms.tMainDepth.value = depthTexture ?? null;
    this.maskMat.uniforms.useMain.value = depthTexture ? 1 : 0;
    this.compMat.uniforms.tMainDepth.value = depthTexture ?? null;
    this.compMat.uniforms.useMain.value = depthTexture ? 1 : 0;
    this.volMat.uniforms.tMainDepth.value = depthTexture ?? null;
  }

  override setSize(width: number, height: number) {
    this.rt.setSize(width, height);
    this.maskRT.setSize(width, height);
    this.tmpRT.setSize(width, height);
    this.aoRT.setSize(width, height);
    const hw = Math.max(1, Math.round(width / 2)), hh = Math.max(1, Math.round(height / 2));
    this.volA.setSize(hw, hh); this.volB.setSize(hw, hh);
    this.n8?.setSize(width, height);
    (this.maskMat.uniforms.texel.value as THREE.Vector2).set(1 / width, 1 / height);
    this.maskMat.uniforms.pxScale.value = height / 1920; // widths are specified at 1080x1920
    this.hPx = height;
  }

  private findSun() {
    if (this.sun && this.sun.parent) return this.sun;
    this.sun = null;
    this.world.traverse((o) => { const l = o as THREE.DirectionalLight; if (!this.sun && l.isDirectionalLight && l.castShadow) this.sun = l; });
    return this.sun;
  }

  private fsRender(renderer: THREE.WebGLRenderer, mat: THREE.Material, target: THREE.WebGLRenderTarget | null) {
    this.quad.material = mat;
    renderer.setRenderTarget(target);
    renderer.render(this.fsScene, this.fsCam);
  }

  override render(renderer: THREE.WebGLRenderer, inputBuffer: THREE.WebGLRenderTarget) {
    const scene = this.world, cam = this.cam;
    const post = scene.userData.lookPost as LookPost | undefined;
    const autoClear = renderer.autoClear, shadowAuto = renderer.shadowMap.autoUpdate;
    const mask = cam.layers.mask, override = scene.overrideMaterial, background = scene.background;
    renderer.getClearColor(this.clearCol);
    const clearAlpha = renderer.getClearAlpha();
    renderer.autoClear = false;

    // 1) world-only normals + depth (no characters / sprites / sky; shadow maps are not re-rendered)
    cam.layers.disable(NOINK);
    scene.overrideMaterial = this.normalMat;
    scene.background = null;
    renderer.shadowMap.autoUpdate = false;
    renderer.setClearColor(0x000000, 0);
    renderer.setRenderTarget(this.rt);
    renderer.clear(true, true, false);
    renderer.render(scene, cam);
    cam.layers.mask = mask;
    scene.overrideMaterial = override;
    scene.background = background;
    renderer.setClearColor(this.clearCol, clearAlpha);

    const e = cam.projectionMatrix.elements;
    // 2) ambient occlusion (world-only depth) -> aoRT
    const aoOn = !!(this.n8 && post);
    if (aoOn && this.n8 && post) {
      // screen-space radius (px at 1080x1920, scaled to the output): contact-sized on close-ups, metres on wides;
      // post.aoR (m) switches to a world radius for tests
      const c = this.n8.configuration, ss = this.tune.aoR === undefined;
      const rad = ss ? (this.tune.aoSS ?? post.ao.radius) * (this.hPx / 1920) : this.tune.aoR!, inten = this.tune.aoI ?? post.ao.intensity;
      if (c.screenSpaceRadius !== ss) c.screenSpaceRadius = ss;
      if (c.aoRadius !== rad) c.aoRadius = rad;
      if (c.intensity !== inten) c.intensity = inten;
      const dr = Math.max(4, Math.round(12 * (this.hPx / 1920)));
      if (c.denoiseRadius !== dr) c.denoiseRadius = dr;
      if (c.distanceFalloff !== 1) c.distanceFalloff = 1;
      this.n8.render(renderer, inputBuffer, this.aoRT);
      (this.compMat.uniforms.aoGamma.value as THREE.Vector3).set(...post.ao.tint);
    }
    renderer.shadowMap.autoUpdate = shadowAuto;
    this.compMat.uniforms.aoOn.value = aoOn ? 1 : 0;

    // 3) contour mask
    const u = this.maskMat.uniforms;
    u.cNear.value = cam.near; u.cFar.value = cam.far; u.p00.value = e[0]; u.p11.value = e[5];
    u.strength.value = this.inkStrength * (post ? post.ink : 1);
    const fog = scene.fog as THREE.Fog | null;
    if (fog && (fog as THREE.Fog).isFog) { (u.fogRange.value as THREE.Vector2).set(fog.near, fog.far); (this.compMat.uniforms.fogColor.value as THREE.Color).copy(fog.color); }
    else (u.fogRange.value as THREE.Vector2).set(0, 0);
    this.fsRender(renderer, this.maskMat, this.maskRT);

    // 4) sun shafts (VSM shadow map) -> volA (half res)
    const sun = this.volOn && post && post.vol.k > 0 ? this.findSun() : null;
    const vsm = sun && renderer.shadowMap.type === THREE.VSMShadowMap && sun.shadow.map ? sun.shadow.map.texture : null;
    let volOn = false;
    if (sun && vsm && post) {
      const v = this.volMat.uniforms;
      v.tVsm.value = vsm;
      (v.shadowMat.value as THREE.Matrix4).copy(sun.shadow.matrix);
      (v.projInv.value as THREE.Matrix4).copy(cam.projectionMatrixInverse);
      (v.viewInv.value as THREE.Matrix4).copy(cam.matrixWorld);
      (v.camPos.value as THREE.Vector3).setFromMatrixPosition(cam.matrixWorld);
      (v.sunDir.value as THREE.Vector3).subVectors(sun.position, sun.target.position).normalize();
      (v.sunCol.value as THREE.Vector3).set(...post.vol.col);
      v.k.value = post.vol.k; v.g.value = post.vol.g; v.maxDist.value = post.vol.dist; v.base.value = post.vol.base; v.falloff.value = post.vol.falloff;
      v.bias.value = sun.shadow.bias; v.hazeK.value = post.vol.haze;
      this.fsRender(renderer, this.volMat, this.volA);
      const b = this.blurMat.uniforms;
      for (let i = 0; i < 2; i++) {
        b.tSrc.value = this.volA.texture; (b.dir.value as THREE.Vector2).set(1 / this.volA.width, 0); this.fsRender(renderer, this.blurMat, this.volB);
        b.tSrc.value = this.volB.texture; (b.dir.value as THREE.Vector2).set(0, 1 / this.volA.height); this.fsRender(renderer, this.blurMat, this.volA);
      }
      volOn = true;
    }
    this.compMat.uniforms.volOn.value = volOn ? 1 : 0;

    // 5) composite into a temp target, 6) copy back into the input buffer (colour only; depth untouched)
    const cu = this.compMat.uniforms;
    cu.inputBuffer.value = inputBuffer.texture;
    cu.debug.value = this.debug;
    cu.cNear.value = cam.near; cu.cFar.value = cam.far;
    this.fsRender(renderer, this.compMat, this.tmpRT);
    this.fsRender(renderer, this.copyMat, this.renderToScreen ? null : inputBuffer);

    renderer.autoClear = autoClear;
  }

  override dispose() {
    this.rt.depthTexture?.dispose();
    this.rt.dispose(); this.maskRT.dispose(); this.tmpRT.dispose(); this.aoRT.dispose(); this.volA.dispose(); this.volB.dispose();
    this.normalMat.dispose(); this.maskMat.dispose(); this.compMat.dispose(); this.copyMat.dispose(); this.volMat.dispose(); this.blurMat.dispose();
    this.quad.geometry.dispose();
    this.n8?.dispose();
  }
}

/** Safety net for the NOINK contract (CHAR / WORLD put cards, sky, clouds and smoke on NOINK themselves): anything
 *  that does not write depth in the main render (sky sphere, cloud and smoke cards, soft effect sprites) and every
 *  camera-facing billboard (meshes with a customDepthMaterial cut-out = cast actors; alpha-tested MeshBasicMaterial
 *  effect cards) goes on NOINK. Idempotent, cheap (one traversal), safe to call every frame. */
export function noInkFallback(root: THREE.Object3D) {
  root.traverse((o) => {
    const m = o as THREE.Mesh;
    if (!(m.isMesh || (o as THREE.Sprite).isSprite || (o as THREE.Points).isPoints || (o as THREE.Line).isLine)) return;
    if (o.layers.mask === 1 << NOINK) return;
    const mats = (Array.isArray(m.material) ? m.material : [m.material]) as THREE.Material[];
    const card = !!m.customDepthMaterial || (o as THREE.Sprite).isSprite || (o as THREE.Points).isPoints || (o as THREE.Line).isLine;
    const noDepth = mats.some((x) => x && x.depthWrite === false);
    const basicCut = mats.some((x) => x && (x as THREE.MeshBasicMaterial).isMeshBasicMaterial && x.alphaTest > 0);
    if (card || noDepth || basicCut) o.layers.set(NOINK);
  });
}
