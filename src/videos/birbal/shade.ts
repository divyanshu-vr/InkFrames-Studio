// World shading, LOOK v2 (owner LOOK): a stylised PBR / toon hybrid for EVERY world material. Same entry points as the
// old two-tone: lam() (build.ts) and twoTone(m) still take a MeshLambertMaterial or MeshPhongMaterial, so every set
// upgrades without an edit. Per fragment:
//   diffuse  = albedo x ( ambient + sun x soft terminator x shadow + ground bounce + lamp glow ) x (1 - metal)
//     ambient = preset shade x amb x HDRI irradiance SHAPE (9 SH, env.ts): skylit tops, darker undersides, a little of
//               the HDRI's hue; the old flat shade colour becomes soft global-illumination-like fill;
//     sun     = (preset lit - ambient) x wrapped cosine; the terminator fades over N.L -wrap .. term + wrap (painterly);
//   specular = GGX sun highlight + pre-blurred HDRI reflection (split-sum, Karis' analytic DFG), F0 = 0.03 for paint,
//              the albedo for metals; horizon occlusion kills reflections from below the surface.
//   haze     = three's linear fog + an exponential HEIGHT haze (thicker near the ground) with a sun-coloured glow toward
//              the sun (replaces fog_fragment).
// Per material (optional, see Surf): roughness, metalness, dielectric F0, sheen (cloth), roughness/metal map (glTF
// layout: G = roughness, B = metalness, same uv as `map`), extra wrap. Normal maps: pass `normalMap` / `normalScale` in
// the Lambert params as usual (three handles the tangent frame; the ink normal buffer ignores them on purpose).
// MeshPhongMaterial through twoTone() = METAL by default (it is how the sets make gold / brass / iron): roughness from
// shininess, colour = F0. Pass { metal: 0 } to keep a Phong dielectric.
// The sun visibility is still captured inside three's light loop (LFB, also used by cardshade.ts and water.ts), so
// the VSM soft shadows reach the cards too. world.ts sets TONE / CHAR every frame; env.ts lookFrame() sets LOOKU.
import * as THREE from "three";
import { getInputProps } from "remotion";

/** A/B only: inputProps { post: { legacy: true } } renders the OLD look (flat two-tone, black world ink, hard PCF
 *  shadows, no HDRI / AO / haze / shafts) from the same sets, for exact before / after pairs */
export const LOOK_LEGACY = (() => { try { return (getInputProps() as { post?: { legacy?: boolean } }).post?.legacy === true; } catch { return false; } })();

export const TONE = {
  uLitCol: { value: new THREE.Vector3(1.5, 1.44, 1.32) }, uShadeCol: { value: new THREE.Vector3(0.6, 0.58, 0.86) },
  uShadeLift: { value: new THREE.Vector3() }, uLambert: { value: 0.35 }, uSideK: { value: 0.84 }, uTerm: { value: 0.2 },
  uBounce: { value: new THREE.Vector3() }, // warm bounce on shaded faces turned to the camera (golden only; day = 0)
  uSat: { value: 1 }, // world albedo saturation around its luminance (characters are not twoTone, so unaffected)
};
/** LOOK v2 uniforms (env.ts lookFrame sets them per frame; the defaults give a soft procedural sky look) */
export const LOOKU = {
  uEnvMap: { value: null as THREE.Texture | null },
  uEnvCS: { value: new THREE.Vector2(1, 0) },             // cos / sin of the HDRI yaw (sun alignment)
  uSH: { value: Array.from({ length: 9 }, (_, i) => new THREE.Vector3(...(i === 0 ? [1.05, 1.05, 1.05] : i === 1 ? [0.35, 0.35, 0.38] : [0, 0, 0]))) },
  uAmbK: { value: 1.35 }, uEnvChroma: { value: 0.35 }, uShadeSat: { value: 0.82 }, uWrap: { value: 0.18 }, uLamK: { value: 0.55 }, uSunSpec: { value: 0.6 },
  uEnvSpecCol: { value: new THREE.Vector3(0.6, 0.6, 0.62) }, uEnvSpecChroma: { value: 0.45 },
  uGroundBounce: { value: new THREE.Vector3(0.1, 0.09, 0.07) },
  uHaze: { value: new THREE.Vector4(0.004, 0, 9, 0.6) },  // density /m at the base, base height, falloff (m), sun glow
  uHazeStart: { value: 30 },                                // m: no height haze nearer than this (haze lives in the distance)
  uHazeSun: { value: new THREE.Vector3(0.6, 0.5, 0.35) },
  uSunW: { value: new THREE.Vector3(0, 1, 0) },
};
// a 1 x 6 grey atlas until env.ts provides a real one (never sampled black)
const GREY = (() => {
  const t = new THREE.DataTexture(new Uint16Array(6 * 4).fill(THREE.DataUtils.toHalfFloat(0.9)), 1, 6, THREE.RGBAFormat, THREE.HalfFloatType);
  t.minFilter = t.magFilter = THREE.LinearFilter; t.needsUpdate = true; return t;
})();
LOOKU.uEnvMap.value = GREY;

// ---------------- lamp glow (Diwali night) ----------------
// Up to MAXG warm point "glows" (diyas, lanterns, fires) in VIEW space, picked per frame by world.ts (nearest to the
// lens / brightest). Added on top of the lit result for world materials and as a distance-only tint on cards.
export const MAXG = 20;
export const GLOW = {
  uGlowPos: { value: Array.from({ length: MAXG }, () => new THREE.Vector3()) },
  uGlowCol: { value: Array.from({ length: MAXG }, () => new THREE.Vector3()) },
  uGlowR: { value: new Array(MAXG).fill(1) as number[] },
  uGlowN: { value: 0 },
};
export const GLOW_DECL = `uniform vec3 uGlowPos[ ${MAXG} ]; uniform vec3 uGlowCol[ ${MAXG} ]; uniform float uGlowR[ ${MAXG} ]; uniform int uGlowN;
vec3 glowAt( vec3 pV, vec3 nV, float wrap ) {
  vec3 g = vec3( 0.0 );
  for ( int i = 0; i < ${MAXG}; i ++ ) {
    if ( i >= uGlowN ) break;
    vec3 d = uGlowPos[ i ] - pV; float r = length( d );
    float k = 1.0 - smoothstep( 0.0, uGlowR[ i ], r ); k *= k;
    float nd = mix( max( dot( nV, d / max( r, 1e-4 ) ), 0.0 ), 1.0, wrap );
    g += uGlowCol[ i ] * k * nd;
  }
  return g;
}`;
/** character-card uniforms (lighting.md 9.2 cardShade); world.ts keeps them in sync with LIGHTS for cardshade.ts */
export const CHAR = {
  uCharTint: { value: new THREE.Vector3(1, 0.94, 0.92) }, uCharShade: { value: 0.86 }, uGrad: { value: 0.07 },
  uBodyGrad: { value: 0.2 }, uSideTint: { value: new THREE.Vector3(0.92, 0.9, 0.96) },
};

// directional light 0 = the sun = the only shadow caster (three sorts shadow-casting lights first). Only the
// UNROLLED index 0 compiles the shadow block, so sunVis is written once.
export const LFB = THREE.ShaderChunk.lights_fragment_begin
  .replace("directLight.color *= ( directLight.visible && receiveShadow ) ? getShadow( directionalShadowMap[ i ]",
    "sunVis = ( directLight.visible && receiveShadow ) ? getShadow( directionalShadowMap[ i ]")
  .replace("vDirectionalShadowCoord[ i ] ) : 1.0;", "vDirectionalShadowCoord[ i ] ) : 1.0;\n\t\tdirectLight.color *= sunVis;");
if (!LFB.includes("directLight.color *= sunVis")) throw new Error("shade.ts: three lights_fragment_begin changed");

// ---------------- per-material surface ----------------
export type Surf = {
  /** GGX roughness 0..1 (default .85: painted, matte; metals .25-.45) */
  rough?: number;
  /** 0 = paint / stone / cloth, 1 = metal (albedo becomes the reflection colour) */
  metal?: number;
  /** dielectric reflectance F0 (default .03; glazed tile / lacquer .05) */
  spec?: number;
  /** velvet / cloth grazing brightening 0..1 */
  sheen?: number;
  /** extra soft wrap for this material (foliage, cloth): added to the light's wrap */
  wrap?: number;
  /** HDRI reflection multiplier (default 1) */
  env?: number;
  /** glTF-style map: G x roughness, B x metalness (uses the colour map's uv; needs `map`) */
  roughMap?: THREE.Texture | null;
};
type SurfU = { uRough: { value: number }; uMetal: { value: number }; uSpecF0: { value: number }; uSheen: { value: number }; uWrapM: { value: number };
  uEnvK: { value: number }; uRoughMap: { value: THREE.Texture | null } };
const SURF = new WeakMap<THREE.Material, SurfU>();
/** the live surface uniforms of a twoTone material (change .value any time) */
export const surfOf = (m: THREE.Material) => SURF.get(m);

const DECL = `#include <common>
${GLOW_DECL}
uniform vec3 uLitCol; uniform vec3 uShadeCol; uniform vec3 uShadeLift; uniform float uLambert; uniform float uSideK; uniform float uTerm; uniform vec3 uBounce; uniform float uSat;
uniform sampler2D uEnvMap; uniform vec2 uEnvCS; uniform vec3 uSH[ 9 ];
uniform float uAmbK; uniform float uEnvChroma; uniform float uShadeSat; uniform float uWrap; uniform float uLamK; uniform float uSunSpec;
uniform vec3 uEnvSpecCol; uniform float uEnvSpecChroma; uniform vec3 uGroundBounce; uniform vec4 uHaze; uniform float uHazeStart; uniform vec3 uHazeSun; uniform vec3 uSunW;
uniform float uRough; uniform float uMetal; uniform float uSpecF0; uniform float uSheen; uniform float uWrapM; uniform float uEnvK;
#ifdef LK_RMAP
uniform sampler2D uRoughMap;
#endif
#define LK_LEV 6.0
#define LK_H 128.0
const vec3 LK_LUMA = vec3( 0.2126, 0.7152, 0.0722 );
vec3 lkRot( vec3 d ) { return vec3( d.x * uEnvCS.x + d.z * uEnvCS.y, d.y, d.z * uEnvCS.x - d.x * uEnvCS.y ); }
vec3 lkSH( vec3 n ) {
  return uSH[ 0 ] + uSH[ 1 ] * n.y + uSH[ 2 ] * n.z + uSH[ 3 ] * n.x + uSH[ 4 ] * ( n.x * n.y ) + uSH[ 5 ] * ( n.y * n.z )
    + uSH[ 6 ] * ( 3.0 * n.z * n.z - 1.0 ) + uSH[ 7 ] * ( n.x * n.z ) + uSH[ 8 ] * ( n.x * n.x - n.y * n.y );
}
vec3 lkEnvLev( vec3 d, float lev ) {
  float u = atan( d.z, d.x ) * RECIPROCAL_PI2 + 0.5;
  float row = clamp( ( 0.5 - asin( clamp( d.y, -1.0, 1.0 ) ) * RECIPROCAL_PI ) * LK_H, 0.5, LK_H - 0.5 );
  return texture2D( uEnvMap, vec2( u, ( lev * LK_H + row ) / ( LK_LEV * LK_H ) ) ).rgb;
}
vec3 lkEnv( vec3 d, float rough ) {
  float x = clamp( rough, 0.0, 1.0 ) * ( LK_LEV - 1.0 ), l0 = floor( x );
  return mix( lkEnvLev( d, l0 ), lkEnvLev( d, min( l0 + 1.0, LK_LEV - 1.0 ) ), x - l0 );
}
vec2 lkDFG( float rough, float ndv ) {   // Karis, "Physically Based Shading on Mobile"
  const vec4 c0 = vec4( -1.0, -0.0275, -0.572, 0.022 );
  const vec4 c1 = vec4( 1.0, 0.0425, 1.04, -0.04 );
  vec4 r = rough * c0 + c1;
  float a004 = min( r.x * r.x, exp2( -9.28 * ndv ) ) * r.x + r.y;
  return vec2( -1.04, 1.04 ) * a004 + r.zw;
}`;

const LIGHT = /* glsl */ `
#if NUM_DIR_LIGHTS > 0
{
  vec3 N = geometryNormal, Vv = geometryViewDir, Ls = directionalLights[ 0 ].direction;
  vec3 nW = normalize( ( vec4( N, 0.0 ) * viewMatrix ).xyz );
  vec3 gW = normalize( ( vec4( lkGeoN, 0.0 ) * viewMatrix ).xyz );
  vec3 vW = normalize( ( vec4( Vv, 0.0 ) * viewMatrix ).xyz );
  vec3 alb = max( mix( vec3( dot( diffuseColor.rgb, LK_LUMA ) ), diffuseColor.rgb, uSat ), 0.0 );
  float rough = uRough, metal = uMetal;
  #if defined( LK_RMAP ) && defined( USE_MAP )
  { vec4 rm = texture2D( uRoughMap, vMapUv ); rough *= rm.g; metal *= rm.b; }
  #endif
  rough = clamp( rough, 0.04, 1.0 ); metal = clamp( metal, 0.0, 1.0 );
  float ndl = dot( N, Ls ), nl = max( ndl, 0.0 ), ndv = clamp( dot( N, Vv ), 1e-3, 1.0 );
  // ---- diffuse: HDRI-shaped ambient + soft wrapped sun + ground bounce + lamp pools ----
  vec3 sh = max( lkSH( lkRot( nW ) ), vec3( 0.0 ) );
  vec3 envAmb = mix( vec3( dot( sh, LK_LUMA ) ), sh, uEnvChroma );
  vec3 amb = uShadeCol * uAmbK * envAmb + uShadeLift * LIFT_K;
  float wrap = uWrap + uWrapM;
  float sunT = sunVis * smoothstep( -wrap, uTerm + wrap, ndl );
  vec3 direct = max( uLitCol - uShadeCol * uAmbK, 0.0 ) * mix( 1.0, clamp( ( ndl + wrap ) / ( 1.0 + wrap ), 0.0, 1.0 ), uLamK );
  vec3 bounce = uGroundBounce * clamp( 0.55 - 0.55 * nW.y, 0.0, 1.0 )
    + uBounce * max( dot( N, Vv ), 0.0 ) * ( 1.0 - sunT ) * clamp( 1.0 - nW.y, 0.0, 1.0 );
  vec3 light = amb + direct * sunT + bounce;
  // painterly: what only the sky / bounce lights is a little less saturated than what the sun hits
  vec3 albS = mix( vec3( dot( alb, LK_LUMA ) ), alb, uShadeSat );
  vec3 diff = albS * ( amb + bounce ) + alb * ( direct * sunT + glowAt( - vViewPosition, N, 0.25 ) );
  diff += alb * light * uSheen * pow( 1.0 - ndv, 3.0 );
  diff *= 1.0 - metal;
  // ---- specular: GGX sun + pre-blurred HDRI (split sum) ----
  vec3 F0 = mix( vec3( uSpecF0 ), alb, metal );
  vec3 H = normalize( Ls + Vv );
  float ndh = max( dot( N, H ), 0.0 ), vdh = max( dot( Vv, H ), 0.0 );
  float a = rough * rough, a2 = a * a, dd = ndh * ndh * ( a2 - 1.0 ) + 1.0;
  float D = a2 / ( PI * dd * dd );
  float Vis = 0.5 / max( nl * ( ndv * ( 1.0 - a ) + a ) + ndv * ( nl * ( 1.0 - a ) + a ), 1e-4 );
  vec3 Fs = F0 + ( 1.0 - F0 ) * pow( 1.0 - vdh, 5.0 );
  vec3 spec = uLitCol * min( D * Vis, 24.0 ) * Fs * nl * sunVis * uSunSpec;
  vec3 Rw = reflect( - vW, nW );
  float hor = clamp( 1.0 + 1.3 * dot( Rw, gW ), 0.0, 1.0 );
  vec2 AB = lkDFG( rough, ndv );
  vec3 envR = lkEnv( lkRot( Rw ), rough );
  envR = mix( vec3( dot( envR, LK_LUMA ) ), envR, uEnvSpecChroma );
  spec += envR * uEnvSpecCol * uEnvK * ( F0 * AB.x + AB.y ) * hor * hor * mix( 0.55 + 0.45 * sunVis, 1.0, metal );
  reflectedLight.directDiffuse = diff + spec;
  reflectedLight.indirectDiffuse = vec3( 0.0 );
  reflectedLight.directSpecular = vec3( 0.0 );
  reflectedLight.indirectSpecular = vec3( 0.0 );
}
#endif
`;

/** the old two-tone (legacy A/B only) */
const LEGACY = /* glsl */ `
#if NUM_DIR_LIGHTS > 0
{
  vec3 sunV = directionalLights[ 0 ].direction;
  vec3 upV = normalize( ( viewMatrix * vec4( 0.0, 1.0, 0.0, 0.0 ) ).xyz );
  float ndl = max( dot( geometryNormal, sunV ), 0.0 );
  float sunTerm = sunVis * smoothstep( 0.0, uTerm, ndl );
  float skyK = mix( uSideK, 1.0, 0.5 + 0.5 * dot( geometryNormal, upV ) );
  vec3 lit = uLitCol * mix( 1.0, ndl, uLambert );
  float facing = max( dot( geometryNormal, geometryViewDir ), 0.0 );
  vec3 alb = max( mix( vec3( dot( diffuseColor.rgb, LK_LUMA ) ), diffuseColor.rgb, uSat ), 0.0 );
  reflectedLight.directDiffuse = alb * ( mix( uShadeCol, lit, sunTerm ) * skyK + uBounce * facing * clamp( 1.0 - dot( geometryNormal, upV ), 0.0, 1.0 ) * ( 1.0 - sunTerm ) )
    + uShadeLift * LIFT_K * ( 1.0 - sunTerm );
  reflectedLight.directDiffuse += alb * glowAt( - vViewPosition, geometryNormal, 0.25 );
  reflectedLight.indirectDiffuse = vec3( 0.0 );
}
#endif
`;

/** linear distance fog (three's, from the preset) + exponential height haze with a sun glow. Exported (with its
 *  declarations) so card materials can share the world's haze: add LOOKU to the uniforms, LOOK_FOG_DECL after
 *  #include <common>, and replace #include <fog_fragment> with LOOK_FOG (needs vViewPosition: Lambert / Phong). */
export const LOOK_FOG_DECL = "uniform vec4 uHaze; uniform float uHazeStart; uniform vec3 uHazeSun; uniform vec3 uSunW;";
export const LOOK_FOG = /* glsl */ `
#ifdef USE_FOG
{
  vec3 lkP = cameraPosition + ( vec4( - vViewPosition, 0.0 ) * viewMatrix ).xyz;
  float lkD = length( vViewPosition );
  #ifdef FOG_EXP2
  float lkF = 1.0 - exp( - fogDensity * fogDensity * vFogDepth * vFogDepth );
  #else
  float lkF = smoothstep( fogNear, fogFar, vFogDepth );
  #endif
  float k = 1.0 / max( uHaze.z, 0.1 ), hc = cameraPosition.y - uHaze.y, dh = lkP.y - cameraPosition.y;
  float od = uHaze.x * max( lkD - uHazeStart, 0.0 ) * exp( - k * hc ) * ( abs( k * dh ) > 1e-3 ? ( 1.0 - exp( - k * dh ) ) / ( k * dh ) : 1.0 );
  float hz = 1.0 - exp( - clamp( od, 0.0, 20.0 ) );
  float f = 1.0 - ( 1.0 - lkF ) * ( 1.0 - hz );
  float sg = pow( max( dot( normalize( lkP - cameraPosition ), uSunW ), 0.0 ), 6.0 ) * uHaze.w;
  gl_FragColor.rgb = mix( gl_FragColor.rgb, fogColor + uHazeSun * sg, f );
}
#endif
`;

/** default surface: Lambert = painted dielectric; Phong = metal (roughness from shininess, colour = F0), except a
 *  see-through Phong (opacity < 1) = glass (glossy dielectric). Painted / enamel Phong: pass { metal: 0 }. */
const surfDefaults = (m: THREE.Material, s: Surf): Required<Omit<Surf, "roughMap">> & { roughMap: THREE.Texture | null } => {
  const ph = (m as THREE.MeshPhongMaterial).isMeshPhongMaterial ? (m as THREE.MeshPhongMaterial) : null;
  const glass = !!ph && m.transparent && m.opacity < 1;
  const metal = s.metal ?? (ph && !glass ? 1 : 0);
  const rough = s.rough ?? (glass ? 0.08 : ph ? THREE.MathUtils.clamp(Math.sqrt(2 / (ph.shininess + 2)) * 1.45, 0.18, 0.7) : 0.85);
  return { rough, metal, spec: s.spec ?? (glass ? 0.05 : 0.03), sheen: s.sheen ?? 0, wrap: s.wrap ?? 0, env: s.env ?? 1, roughMap: s.roughMap ?? null };
};

/** Lambert or Phong -> LOOK v2 world material (call once per material). liftK scales the preset's shade lift. */
export function twoTone<T extends THREE.MeshLambertMaterial | THREE.MeshPhongMaterial>(m: T, liftK = 1, surf: Surf = {}): T {
  const s = surfDefaults(m, surf);
  const U: SurfU = { uRough: { value: s.rough }, uMetal: { value: s.metal }, uSpecF0: { value: s.spec }, uSheen: { value: s.sheen },
    uWrapM: { value: s.wrap }, uEnvK: { value: s.env }, uRoughMap: { value: s.roughMap } };
  SURF.set(m, U);
  const rmap = !!s.roughMap;
  m.onBeforeCompile = (sh) => {
    Object.assign(sh.uniforms, TONE, GLOW, LOOKU, U);
    sh.fragmentShader = sh.fragmentShader
      .replace("#include <common>", DECL + `\n#define LIFT_K ${liftK.toFixed(3)}` + (rmap ? "\n#define LK_RMAP" : ""))
      .replace("#include <normal_fragment_begin>", "#include <normal_fragment_begin>\nvec3 lkGeoN = normal;")
      .replace("#include <lights_fragment_begin>", "float sunVis = 1.0;\n" + LFB)
      .replace("#include <lights_fragment_end>", "#include <lights_fragment_end>\n" + (LOOK_LEGACY ? LEGACY : LIGHT));
    if (!LOOK_LEGACY) sh.fragmentShader = sh.fragmentShader.replace("#include <fog_fragment>", LOOK_FOG);
  };
  m.customProgramCacheKey = () => (LOOK_LEGACY ? "legacy_" : "lookv2a_") + liftK.toFixed(3) + (rmap ? "_r" : "");
  return m;
}

// ---------------- tone-map inversion ----------------
// The composer ends in PBR-Neutral tone mapping, so a colour written to the scene buffer is NOT what lands on screen
// (toe: -0.04 linear offset, shoulder above 0.76). Self-lit things whose on-screen colour is a measured target (sky,
// fog, river) are written as untone(target): the linear value that the Neutral curve maps onto the target.
const neutral = (c: number[]) => {
  const x = Math.min(c[0], c[1], c[2]), off = x < 0.08 ? x - 6.25 * x * x : 0.04;
  const v = c.map((k) => k - off), peak = Math.max(v[0], v[1], v[2]), S = 0.76;
  if (peak < S) return v;
  const d = 1 - S, np = 1 - (d * d) / (peak + d - S), g = 1 - 1 / (0.15 * (peak - np) + 1);
  return v.map((k) => (k * np) / peak * (1 - g) + np * g);
};
/** linear input that the Neutral tone map turns into the given on-screen colour (hex or THREE.Color, sRGB target) */
export const untone = (target: THREE.ColorRepresentation, out = new THREE.Color()) => {
  const t = new THREE.Color(target); // linear working space
  const tt = [t.r, t.g, t.b].map((k) => Math.min(k, 0.985));
  let c = tt.slice();
  for (let i = 0; i < 60; i++) { const y = neutral(c); c = c.map((k, j) => Math.max(0, k + (tt[j] - y[j]))); }
  return out.setRGB(c[0], c[1], c[2]);
};
