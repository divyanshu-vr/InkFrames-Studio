// ROCKETS FORK (owner SETS-WORLD): copied unchanged from src/videos/colachel_lab/ocean.ts (the Colachel look-dev the user
// approved; procedural ship v2 = shorts/rockets/research/SHIP_V2.md), only the imports point at this engine. Keep it
// deterministic and frame-driven: no clocks, no Math.random, nothing carried between frames.
//
// Stylised toon ocean (colachel look-dev). A polar grid that follows the lens (dense under the camera, 12 km to the
// horizon) displaced on the GPU by the Gerstner table in waves.ts (world-space phase, so moving the grid never makes
// the water swim). Per pixel:
//   body    = azure -> deep by view depression, turquoise in the crests (fake subsurface), turquoise shallows near shore;
//   sky     = fresnel reflection of the SAME 5-stop gradient the sky dome draws (detail normals from scrolling noise);
//   glitter = soft white streak patches: a broad stylised specular lobe toward uGlitDir (camera-relative, so the
//             glitter band sits in the frame like the reference's, whatever the key light does) + twinkling sparkles;
//   foam    = whitecaps where the Gerstner Jacobian folds, hull contact ring + bow wave + turbulent wake + Kelvin arms
//             from the ship uniforms, surf lines and swash along the shoreline;
//   shadow  = the sun's VSM visibility (ship shadows on the water), then the world's fog + height haze (LOOK_FOG).
// Colours are on-screen targets (untone()d: the composer ends in Neutral tone mapping). The mesh lives on NOINK (the
// ink pass renders world normals with an override material that cannot see the displacement).
import * as THREE from "three";
import { LFB, LOOKU, LOOK_FOG, LOOK_FOG_DECL, untone } from "../shade";
import { NOINK } from "../ink";
import { WAVE_U, WAVE_GLSL, SHORE_BAND } from "./waves";
import { SHORE_GLSL } from "./shore";

export const HULL_N = 24;
export type OceanLook = {
  deep: string; body: string; turq: string; shallow: string; glit: string; foam: string; foamShade: string;
  /** the sky stops (on-screen colours, elevation in degrees) the reflection uses: pass the dome's own */
  sky: { c: string[]; e: number[] };
  /** reflection share, glitter strength, glitter lobe power (lower = wider patches), detail-normal strength */
  refl: number; glitK: number; glitPow: number; detail: number;
  sparkle: number; whitecap: number; shade: [number, number, number];
  /** crest subsurface turquoise share, wake / hull aerated tint */
  sss: number; aer: number;
};
export const OCEAN_DAY: OceanLook = {
  deep: "#0b56b8", body: "#1593e0", turq: "#3fd2ea", shallow: "#45d9d0", glit: "#e2f5fd", foam: "#eef7fd", foamShade: "#b9d3f2",
  sky: { c: ["#d8f2ff", "#a9dcfa", "#5aa8ee", "#2f7fe2", "#1c58cc"], e: [0, 3, 10, 24, 55] },
  refl: 0.42, glitK: 0.8, glitPow: 70, detail: 0.5, sparkle: 1, whitecap: 0.6, shade: [0.62, 0.7, 0.86], sss: 0.45, aer: 0.3,
};
export const OCEAN_STORM: OceanLook = {
  deep: "#0d1240", body: "#1f2c86", turq: "#3d63c4", shallow: "#3a5fb0", glit: "#9fb6ff", foam: "#e8eeff", foamShade: "#8f9fd8",
  sky: { c: ["#47509a", "#323a86", "#232a6c", "#171d52", "#0d1238"], e: [0, 4, 12, 26, 60] },
  refl: 0.4, glitK: 0.3, glitPow: 70, detail: 0.7, sparkle: 0.2, whitecap: 1, shade: [0.6, 0.62, 0.8], sss: 0.6, aer: 0.5,
};

const col = () => ({ value: new THREE.Color() });
/** ocean uniforms (one sea per page); OceanLab.update() writes them every frame */
export const OCEAN_U = {
  uDeep: col(), uBody: col(), uTurq: col(), uShallow: col(), uGlitC: col(), uFoamC: col(), uFoamS: col(),
  uSkyC: { value: Array.from({ length: 5 }, () => new THREE.Color()) }, uSkyE: { value: [0, 0.05, 0.17, 0.42, 0.96] as number[] },
  uReflK: { value: 0.85 }, uGlitK: { value: 1 }, uGlitPow: { value: 9 }, uDetail: { value: 0.5 }, uSparkle: { value: 1 }, uWhitecap: { value: 0.6 },
  uSss: { value: 0.45 }, uAer: { value: 0.55 },
  uShadeK: { value: new THREE.Vector3(0.62, 0.7, 0.86) },
  uGlitDir: { value: new THREE.Vector3(0, 0.2, -1).normalize() },
  /** ship: (x, z, heading x, heading z), (half length, half beam, speed m/s, wake strength), waterline half-widths stern -> bow */
  uShip: { value: new THREE.Vector4(0, 0, 0, -1) }, uShip2: { value: new THREE.Vector4(20, 5.5, 3, 0) },
  uHullW: { value: new Array(HULL_N).fill(0) as number[] },
};

const DECL_V = /* glsl */ `
${WAVE_GLSL}
${SHORE_GLSL}
varying vec3 vOW; varying vec3 vON; varying float vOJ; varying float vOH; varying float vOD;`;

const DECL_F = /* glsl */ `
${SHORE_GLSL}
${LOOK_FOG_DECL}
varying vec3 vOW; varying vec3 vON; varying float vOJ; varying float vOH; varying float vOD;
uniform float uT;
uniform vec3 uDeep, uBody, uTurq, uShallow, uGlitC, uFoamC, uFoamS;
uniform vec3 uSkyC[5]; uniform float uSkyE[5];
uniform float uReflK, uGlitK, uGlitPow, uDetail, uSparkle, uWhitecap, uSss, uAer;
uniform vec3 uShadeK, uGlitDir;
uniform vec4 uShip, uShip2;
uniform float uHullW[${HULL_N}];
float oHash(vec2 p) { vec3 p3 = fract(vec3(p.xyx) * 0.1031); p3 += dot(p3, p3.yzx + 33.33); return fract((p3.x + p3.y) * p3.z); }
vec3 oNoised(vec2 x) {
  vec2 i = floor(x), f = fract(x), u = f * f * (3.0 - 2.0 * f), du = 6.0 * f * (1.0 - f);
  float a = oHash(i), b = oHash(i + vec2(1.0, 0.0)), c = oHash(i + vec2(0.0, 1.0)), d = oHash(i + vec2(1.0, 1.0));
  return vec3(a + (b - a) * u.x + (c - a) * u.y + (a - b - c + d) * u.x * u.y, du * (vec2(b - a, c - a) + (a - b - c + d) * u.yx));
}
float oFbm(vec2 p) { return 0.55 * oNoised(p).x + 0.3 * oNoised(p * 2.07 + 5.3).x + 0.15 * oNoised(p * 4.13 + 1.7).x; }
vec3 oSky(float el) {
  vec3 c = mix(uSkyC[0], uSkyC[1], smoothstep(uSkyE[0], uSkyE[1], el));
  c = mix(c, uSkyC[2], smoothstep(uSkyE[1], uSkyE[2], el));
  c = mix(c, uSkyC[3], smoothstep(uSkyE[2], uSkyE[3], el));
  return mix(c, uSkyC[4], smoothstep(uSkyE[3], uSkyE[4], el));
}
float oHullW(float u) {
  float x = clamp(u, 0.0, 1.0) * ${(HULL_N - 1).toFixed(1)}; int i = int(floor(x)); int j = min(i + 1, ${HULL_N - 1});
  return mix(uHullW[i], uHullW[j], x - float(i));
}`;

const COLOR = /* glsl */ `
  vec3 oV = normalize(cameraPosition - vOW);
  float oDist = vOD;
  // ---- detail normals: three scrolling noise octaves, each fading before it can alias ----
  vec2 oP = vOW.xz;
  vec2 g = vec2(0.0);
  { vec3 n1 = oNoised(oP * 0.11 + vec2(0.05, 0.21) * uT); g += n1.yz * 0.11 * 1.0;
    vec3 n2 = oNoised(oP * 0.29 + vec2(-0.17, 0.09) * uT + 3.1); g += n2.yz * 0.29 * 0.55 * (1.0 - smoothstep(120.0, 420.0, oDist));
    vec3 n3 = oNoised(oP * 0.83 + vec2(0.12, -0.26) * uT + 7.7); g += n3.yz * 0.83 * 0.3 * (1.0 - smoothstep(40.0, 150.0, oDist)); }
  vec3 oN = normalize(vON);
  vec3 oNd = normalize(oN - vec3(g.x, 0.0, g.y) * uDetail);
  float oNdV = clamp(dot(oNd, oV), 0.0, 1.0);
  // ---- body: azure, deeper looking down, turquoise crests, turquoise shallows ----
  float oDown = clamp(oV.y, 0.0, 1.0);
  vec3 oc = mix(uBody, uDeep, smoothstep(0.08, 0.75, oDown) * 0.75);
  float oCrest = smoothstep(-0.15, 0.7, vOH);
  oc = mix(oc, uTurq, oCrest * uSss * (0.35 + 0.65 * smoothstep(0.0, 0.4, 1.0 - oDown)));
  float oDs = dShoreAt(vOW.xz);
  oc = mix(oc, uShallow, (1.0 - smoothstep(10.0, 150.0, oDs)) * 0.9);
  // ---- ship: hull ring, bow wave, wake, Kelvin arms (all in ship coordinates) ----
  float oShipFoam = 0.0, oAerK = 0.0, oHullDark = 0.0;
  if (uShip2.w > 0.0) {
    vec2 q = vOW.xz - uShip.xy, fw = uShip.zw, sd = vec2(fw.y, -fw.x);
    float lz = dot(q, fw), lx = dot(q, sd), hL = uShip2.x, hB = uShip2.y, spd = uShip2.z;
    float u = (lz + hL) / (2.0 * hL);
    float hw = oHullW(u);
    float dH = length(vec2(max(abs(lx) - hw, 0.0), max(abs(lz) - hL, 0.0)));
    // the foam pattern flows aft along the hull at the ship's speed (fixed in the water, born at the bow)
    vec2 sp = vec2(lx * 0.9, (lz + uT * spd) * 0.45);
    float nb = oFbm(sp + 11.0), nc = oFbm(vec2(lx * 0.5, (lz + uT * spd) * 0.16) + 4.0);
    float bowK = smoothstep(0.5, 0.95, u);
    float ring = smoothstep(1.4 + 2.6 * bowK, 0.05, dH) * (u > -0.05 ? 1.0 : 0.0);
    oShipFoam = max(oShipFoam, ring * smoothstep(0.25, 0.6, nb + 0.25 * bowK) * (0.65 + 0.35 * bowK));
    oHullDark = smoothstep(2.5, 0.0, dH) * 0.25;
    // turbulent wake behind the transom, widening and dying out
    float s = -(lz + hL);
    if (s > -1.0) {
      float w = hB * 0.6 + 0.045 * max(s, 0.0), fade = exp(-max(s, 0.0) / 90.0);
      float core = smoothstep(w, w * 0.35, abs(lx)) * fade;
      // broken foam lines along the track (stretched noise), denser at the transom
      float lines = oFbm(vec2(lx * 0.55, (lz + uT * spd) * 0.045) + 6.0);
      oShipFoam = max(oShipFoam, core * smoothstep(0.5, 0.62, lines + 0.12 * fade));
      oAerK = max(oAerK, core);
    }
    // Kelvin arms from the bow (19.5 deg), thin broken foam lines
    float sb = hL - lz;
    if (sb > 2.0) {
      float armX = sb * 0.354 + hB * 0.55, aw = 0.45 + 0.03 * sb;
      float d = (abs(lx) - armX) / aw, k = exp(-d * d) * exp(-sb / 210.0);
      float br = oFbm(vec2((abs(lx) - armX) * 0.3, sb * 0.07) + 2.0);
      oShipFoam = max(oShipFoam, k * smoothstep(0.38, 0.62, br) * 0.85);
      oAerK = max(oAerK, k * 0.5);
    }
    oShipFoam *= uShip2.w; oAerK *= uShip2.w; oHullDark *= uShip2.w;
  }
  oc = mix(oc, uTurq * 1.05, oAerK * uAer * 0.7);
  oc *= 1.0 - oHullDark;
  // ---- sky reflection + glitter ----
  vec3 oR = reflect(-oV, oNd);
  vec3 oSkyR = oSky(asin(clamp(oR.y, 0.0, 1.0)));
  float oF = 0.03 + 0.97 * pow(1.0 - oNdV, 5.0);
  oc = mix(oc, oSkyR, clamp(oF * uReflK, 0.0, 1.0));
  float oLobe = pow(max(dot(oR, normalize(uGlitDir)), 0.0), uGlitPow);
  // painted streak patches (the reference's soft white sky-glare marks): world-space noise stretched across the
  // view, coverage rising toward the horizon and inside the glitter lobe; soft edges
  float oSt = oFbm(oP * vec2(0.035, 0.1) + vec2(uT * 0.04, uT * 0.015)) + 0.12 * oNoised(oP * vec2(0.12, 0.35) - uT * 0.05).x;
  float oTh = mix(0.66, 0.46, smoothstep(25.0, 700.0, oDist)) - 0.22 * oLobe;
  float oGl = smoothstep(oTh, oTh + 0.1, oSt) * (0.55 + 0.45 * smoothstep(0.0, 0.5, oLobe + smoothstep(80.0, 900.0, oDist)));
  vec3 oGlit = uGlitC * oGl * uGlitK;
  // sparkles: one candidate per cell, twinkling, only inside the glitter lobe
  vec2 cp = oP * 0.8; vec2 ci = floor(cp), cf = fract(cp) - 0.5;
  float hr = oHash(ci), tw = fract(uT * (0.7 + hr) + hr * 17.0);
  vec2 off = vec2(oHash(ci + 7.1), oHash(ci + 3.3)) - 0.5;
  float sp = smoothstep(0.16, 0.0, length(cf - off * 0.6)) * step(0.86, hr) * smoothstep(0.0, 0.08, tw) * smoothstep(0.3, 0.08, tw);
  oGlit += uGlitC * 2.2 * sp * uSparkle * smoothstep(0.05, 0.4, oLobe) * (1.0 - smoothstep(60.0, 260.0, oDist));
  // ---- foam: whitecaps (Jacobian), ship, shoreline surf ----
  float wn = oFbm(oP * 0.35 + vec2(0.0, uT * 0.12));
  float oWc = smoothstep(0.92, 0.8, vOJ) * smoothstep(0.42, 0.7, wn) * uWhitecap;
  float oSurf = 0.0;
  if (oDs < 90.0) {
    float ph = oDs / 11.0 + uT * 0.55;
    float band = smoothstep(0.82, 0.97, sin(ph * 6.2832) * 0.5 + 0.5) * (1.0 - smoothstep(20.0, 90.0, oDs));
    oSurf = max(band * smoothstep(0.3, 0.6, oFbm(oP * vec2(0.06, 0.3) + 9.0)), smoothstep(6.0, 1.0, oDs));
  }
  float oFoam = clamp(max(max(oWc, oShipFoam), oSurf), 0.0, 1.0);
  diffuseColor.rgb = oc;
  diffuseColor.a = 1.0;`;

const LIGHT = /* glsl */ `
#include <lights_fragment_end>
  {
    vec3 sh = mix(uShadeK, vec3(1.0), sunVis);
    vec3 c = mix(diffuseColor.rgb * sh, uGlitC, clamp(length(oGlit) / max(length(uGlitC), 1e-3), 0.0, 1.0) * (0.35 + 0.65 * sunVis));
    c = mix(c, mix(uFoamS, uFoamC, sunVis), oFoam);
    reflectedLight.directDiffuse = c;
    reflectedLight.indirectDiffuse = vec3(0.0);
  }`;

/** polar grid around the origin: nr rings growing geometrically from `first` m to `rmax` m, na segments */
const polarGrid = (nr = 360, na = 480, first = 0.12, rmax = 12000) => {
  // r_i = first * (exp(a i) - 1) / a with r_nr = rmax: solve a by bisection
  let lo = 1e-4, hi = 0.2;
  for (let k = 0; k < 60; k++) { const a = (lo + hi) / 2; if ((first * (Math.exp(a * nr) - 1)) / a > rmax) hi = a; else lo = a; }
  const a = (lo + hi) / 2;
  const pos = new Float32Array((1 + nr * na) * 3), nor = new Float32Array((1 + nr * na) * 3);
  nor[1] = 1;
  for (let i = 1; i <= nr; i++) {
    const r = (first * (Math.exp(a * i) - 1)) / a;
    for (let j = 0; j < na; j++) {
      const th = (j / na) * Math.PI * 2, o = (1 + (i - 1) * na + j) * 3;
      pos[o] = Math.cos(th) * r; pos[o + 2] = Math.sin(th) * r; nor[o + 1] = 1;
    }
  }
  const idx: number[] = [];
  for (let j = 0; j < na; j++) idx.push(0, 1 + ((j + 1) % na), 1 + j);
  for (let i = 1; i < nr; i++) for (let j = 0; j < na; j++) {
    const a0 = 1 + (i - 1) * na + j, a1 = 1 + (i - 1) * na + ((j + 1) % na), b0 = a0 + na, b1 = a1 + na;
    idx.push(a0, a1, b0, a1, b1, b0);
  }
  const g = new THREE.BufferGeometry();
  g.setAttribute("position", new THREE.BufferAttribute(pos, 3));
  g.setAttribute("normal", new THREE.BufferAttribute(nor, 3));
  g.setIndex(idx);
  return g;
};

export class Ocean {
  readonly mesh: THREE.Mesh;
  constructor() {
    const m = new THREE.MeshLambertMaterial({ color: 0xffffff });
    m.onBeforeCompile = (sh) => {
      Object.assign(sh.uniforms, WAVE_U, OCEAN_U, LOOKU);
      sh.vertexShader = sh.vertexShader
        .replace("#include <common>", "#include <common>\n" + DECL_V)
        .replace("#include <beginnormal_vertex>", `
  vec4 oW0 = modelMatrix * vec4(position, 1.0);
  float oLd = length(oW0.xz - vec2(uLens[0], uLens[1]));
  float oSk = pow(clamp(dShoreAt(oW0.xz) / ${SHORE_BAND.toFixed(1)}, 0.0, 1.0), 0.7);
  vec3 oNrm; float oJac;
  vec3 oDsp = gerstner(oW0.xz, oLd, oSk, oNrm, oJac);
  vec3 objectNormal = oNrm;`)
        .replace("#include <begin_vertex>", "vec3 transformed = position + oDsp; vOJ = oJac; vOH = oDsp.y; vON = oNrm; vOD = oLd;")
        .replace("#include <worldpos_vertex>", "#include <worldpos_vertex>\n  vOW = (modelMatrix * vec4(transformed, 1.0)).xyz;");
      sh.fragmentShader = sh.fragmentShader
        .replace("#include <common>", "#include <common>\n" + DECL_F)
        .replace("#include <map_fragment>", COLOR)
        .replace("#include <lights_fragment_begin>", "float sunVis = 1.0;\n" + LFB)
        .replace("#include <lights_fragment_end>", LIGHT)
        .replace("#include <fog_fragment>", LOOK_FOG);
    };
    m.customProgramCacheKey = () => "colachelOcean3";
    this.mesh = new THREE.Mesh(polarGrid(), m);
    this.mesh.frustumCulled = false;
    this.mesh.receiveShadow = true;
    this.mesh.castShadow = false;
    this.mesh.layers.set(NOINK);
    this.mesh.renderOrder = -0.2;
  }
  /** per frame: follow the lens, set the look and the clock */
  update(t: number, lens: THREE.Vector3, look: OceanLook, glitDir: THREE.Vector3) {
    // snap the grid origin to 2 m so vertices do not slide over the far swell every frame
    this.mesh.position.set(Math.round(lens.x / 2) * 2, 0, Math.round(lens.z / 2) * 2);
    WAVE_U.uT.value = t;
    WAVE_U.uLens.value = [lens.x, lens.z];
    const U = OCEAN_U;
    untone(look.deep, U.uDeep.value); untone(look.body, U.uBody.value); untone(look.turq, U.uTurq.value);
    untone(look.shallow, U.uShallow.value); untone(look.glit, U.uGlitC.value); untone(look.foam, U.uFoamC.value); untone(look.foamShade, U.uFoamS.value);
    look.sky.c.forEach((c, i) => untone(c, U.uSkyC.value[i]));
    U.uSkyE.value = look.sky.e.map((d) => THREE.MathUtils.degToRad(d));
    U.uReflK.value = look.refl; U.uGlitK.value = look.glitK; U.uGlitPow.value = look.glitPow; U.uDetail.value = look.detail;
    U.uSparkle.value = look.sparkle; U.uWhitecap.value = look.whitecap; U.uSss.value = look.sss; U.uAer.value = look.aer;
    U.uShadeK.value.set(...look.shade);
    U.uGlitDir.value.copy(glitDir).normalize();
  }
  /** the ship this frame (pos / heading in world xz), or off */
  setShip(on: boolean, x = 0, z = 0, hx = 0, hz = -1, halfL = 20, halfB = 5.5, speed = 3, hullW?: number[]) {
    OCEAN_U.uShip.value.set(x, z, hx, hz);
    OCEAN_U.uShip2.value.set(halfL, halfB, speed, on ? 1 : 0);
    if (hullW) for (let i = 0; i < HULL_N; i++) OCEAN_U.uHullW.value[i] = hullW[i] ?? 0;
  }
}
