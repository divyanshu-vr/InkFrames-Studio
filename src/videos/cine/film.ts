// THE FILM RENDERER of the cinematic engine. One film frame = the average of N small renders ("samples"), each with its
// own moment inside the open shutter, its own point on the lens, on the sun's disc, on every lamp's flame and on the sky
// dome. The average gives, at once and without tricks: motion blur, lens blur with real bokeh, soft shadows, contact
// shadow under everything (the sky light is shadowed too), smooth edges and light shafts in fog.
//   order of one sample: shadow maps -> (mirror picture for wet floors) -> opaque world -> fog and light shafts ->
//   sprites (smoke, glow, rain: layer 1) -> added to the sum. Layer 2 = the world without its mirror picture (kit.ts `low`).   Then once: bloom, exposure, film curve, grade.
// Everything is a pure function of the frame number, so frames can render in any order and on any number of workers.
import * as THREE from "three";

export type V3 = [number, number, number];
/** fov = vertical, degrees; focus = metres from the lens; ap = lens radius in metres (0 = everything sharp) */
export type Cam = { pos: V3; look: V3; roll?: number; fov: number; focus: number; ap: number };
export type Light = {
  /** the key from outside: sun or moon. az 0 = from +z, 90 = from +x; soft = angular radius (0.3 hard .. 4 hazy), degrees */
  sun: { az: number; el: number; col: string; I: number; soft: number };
  /** sky dome: the soft fill and what glossy things reflect. glow = [colour, tight, wide] round the sun; cloud = [cover, lit, shade] */
  sky: { zen: string; hor: string; gnd: string; I: number; pow?: number; glow?: [string, number, number]; cloud?: [number, string, string]; stars?: number; moon?: number };
  /** light that reaches even hidden corners (0.1 = low-key, 0.4 = soft studio) */
  fill: number;
  /** d = density per metre at height y0, thinning upward over h metres; sky / sun = how much of each it scatters; g = forward
   *  glow (0.7 = strong backlight); mix = drifting banks 0..1; far = haze distance limit */
  fog: { d: number; y0: number; h: number; sky: number; sun: number; g: number; mix?: number; far?: number };
  exp: number;
  /** sat; con = contrast; lift / gain = shadow / highlight tint; vig = vignette; bloom */
  grade: { sat: number; con: number; lift: V3; gain: V3; vig: number; bloom: number };
};
/** a lamp in the world. r = flame radius (softness of its shadows); cone = a beam (headlight, window); fog = its halo in fog */
export type Lamp = { at: V3; col: string; I: number; r?: number; shadow?: boolean; cone?: { to: V3; ang: number; pen?: number }; fog?: number; reach?: number };
export type Shot = {
  cam: (t: number) => Cam; light: Light; lamps: Lamp[];
  /** poses everything for the moment t (film frames, fractional); called once per sample */
  update: (t: number, cam: THREE.PerspectiveCamera) => void;
  /** the box the sun and sky shadows cover: centre and radius (default: round the point in focus) */
  box?: { c: V3; r: number };
  /** height of a wet floor that mirrors the world */
  mirror?: number;
  /** 0..1: rings in the puddles (the falling drops are fx.ts) */
  rain?: number;
  /** share of the frame time the shutter is open: 0.5 = film normal, 0.25 = crisp and nervous, 1 = dreamy */
  shutter?: number; N?: number; fade?: number; seconds?: number;
};

// One shadow tap instead of five: the average of the samples already softens it, and the shaders compile much faster.
{
  const C = THREE.ShaderChunk, a = /shadow = \(\s*texture\([\s\S]*?\) \* 0\.2;/, b = /for \( int i = 0; i < 5; i \+\+ \) \{\s*vec2 offset = vogelDiskSample\( i, 5, phi \);/, s = C.shadowmap_pars_fragment;
  if (!a.test(s) || !b.test(s)) throw new Error("film.ts: three changed its shadow filter; re-check the one-tap patch");
  C.shadowmap_pars_fragment = s.replace(a, "shadow = texture( shadowMap, shadowCoord.xyz );").replace(b, "{ vec2 offset = vec2( 0.0 );").replace("shadow *= 0.2;", "");
}
const lin = (h: string) => new THREE.Color(h);
const v = (a: V3) => new THREE.Vector3(a[0], a[1], a[2]);
const lerp = (a: number, b: number, t: number) => a + (b - a) * t;
const fr = (x: number) => x - Math.floor(x);
const hex = (a: string, b: string, t: number) => "#" + lin(a).lerp(lin(b), t).getHexString();
/** a light between two lights (dusk falling, a door opening) */
export const mixLight = (a: Light, b: Light, t: number): Light => {
  const go = (x: unknown, y: unknown): unknown => {
    if (typeof x === "number" || typeof y === "number") return lerp((x as number) ?? 0, (y as number) ?? 0, t);
    if (typeof x === "string") return hex(x, (y as string) ?? x, t);
    if (Array.isArray(x)) return x.map((q, i) => go(q, (y as unknown[])?.[i] ?? q));
    if (x && typeof x === "object") return Object.fromEntries([...new Set([...Object.keys(x), ...Object.keys((y as object) ?? {})])].map((k) => [k, go((x as never)[k], ((y as never) ?? x)[k])]));
    return x ?? y;
  };
  return t <= 0 ? a : t >= 1 ? b : (go(a, b) as Light);
};
export const sunDir = (L: Light): THREE.Vector3 => {
  const a = (L.sun.az * Math.PI) / 180, e = (L.sun.el * Math.PI) / 180;
  return new THREE.Vector3(Math.sin(a) * Math.cos(e), Math.sin(e), Math.cos(a) * Math.cos(e));
};

/** uniforms every material of the engine shares (mat.ts, card.ts and fx.ts read them) */
const N8v4 = Array.from({ length: 8 }, () => new THREE.Vector4()), N8v3 = Array.from({ length: 8 }, () => new THREE.Vector3());
export const U = {
  uSamp: { value: 0 }, uFill: { value: 0.2 }, uTime: { value: 0 }, uSunD: { value: new THREE.Vector3(0, 1, 0) }, uSunC: { value: new THREE.Vector3() },
  uSkyC: { value: new THREE.Vector3() }, uFogP: { value: new THREE.Vector4() }, tMirror: { value: null as THREE.Texture | null }, uMirM: { value: new THREE.Matrix4() }, uMirOn: { value: 0 }, uRain: { value: 0 },
  uFogC: { value: new THREE.Vector3() }, uLP: { value: N8v4 }, uLC: { value: N8v3 }, uNL: { value: 0 }, uBeamP: { value: new THREE.Vector4() }, uBeamD: { value: new THREE.Vector4() }, uBeamC: { value: new THREE.Vector3() }, uBeamOn: { value: 0 }, tFog: { value: null as THREE.Texture | null },
  /** 1 while the mirror picture is drawn; radius of the sun's shadow box */
  uMirP: { value: 0 }, uShR: { value: 14 }, uExp: { value: 1 },
};
/** per-pixel, per-sample random number (static in time: it averages out inside a frame and never flickers) */
export const RND = `float ign( vec2 p ) { return fract( 52.9829189 * fract( dot( p, vec2( 0.06711056, 0.00583715 ) ) ) ); }
float rnd1( float k ) { return fract( ign( gl_FragCoord.xy + 5.588 * k ) + ( uSamp + k * 7.0 ) * 0.61803399 ); }`;
const NOISE = `float h31( vec3 p ) { p = fract( p * 0.1031 ); p += dot( p, p.zyx + 31.32 ); return fract( ( p.x + p.y ) * p.z ); }
float n3( vec3 p ) { vec3 i = floor( p ), f = fract( p ); f = f * f * ( 3.0 - 2.0 * f );
  return mix( mix( mix( h31( i ), h31( i + vec3( 1, 0, 0 ) ), f.x ), mix( h31( i + vec3( 0, 1, 0 ) ), h31( i + vec3( 1, 1, 0 ) ), f.x ), f.y ),
              mix( mix( h31( i + vec3( 0, 0, 1 ) ), h31( i + vec3( 1, 0, 1 ) ), f.x ), mix( h31( i + vec3( 0, 1, 1 ) ), h31( i + vec3( 1, 1, 1 ) ), f.x ), f.y ), f.z ); }`;

// ---------------- full-screen passes ----------------
const tri = new THREE.BufferGeometry();
tri.setAttribute("position", new THREE.BufferAttribute(new Float32Array([-1, -1, 0, 3, -1, 0, -1, 3, 0]), 3));
type Uni = Record<string, { value: unknown }>;
const pass = (frag: string, uniforms: Uni, extra: THREE.ShaderMaterialParameters = {}) => {
  const m = new THREE.Mesh(tri, new THREE.ShaderMaterial({
    vertexShader: "varying vec2 vUv; void main() { vUv = position.xy * 0.5 + 0.5; gl_Position = vec4( position.xy, 0.0, 1.0 ); }",
    fragmentShader: "varying vec2 vUv;\n" + frag, uniforms, depthTest: false, depthWrite: false, toneMapped: false, blending: THREE.NoBlending, ...extra,
  }));
  m.frustumCulled = false;
  const s = new THREE.Scene(); s.add(m); s.matrixWorldAutoUpdate = false;
  return { s, u: uniforms };
};
const add = { blending: THREE.CustomBlending, blendEquation: THREE.AddEquation, blendSrc: THREE.OneFactor, transparent: true } as const;

const SKY = /* glsl */ `
varying vec3 vD; uniform vec3 uZen, uHor, uGnd, uGlow, uSunD, uClA, uClB; uniform vec4 uK; uniform vec3 uCl; uniform float uMoon, uSkyI;
${NOISE}
float fb( vec3 p ) { return 0.5 * n3( p ) + 0.27 * n3( p * 2.1 + 3.1 ) + 0.15 * n3( p * 4.3 + 7.7 ) + 0.08 * n3( p * 8.9 + 1.3 ); }
void main() {
  vec3 d = normalize( vD ); float e = d.y, mu = max( dot( d, uSunD ), 0.0 );
  vec3 c = mix( uHor, uZen, pow( clamp( e, 0.0, 1.0 ), uK.x ) );
  c = mix( c, uGnd, smoothstep( 0.0, -0.06, e ) );
  float up = smoothstep( -0.03, 0.06, e );
  if ( uK.w > 0.0 && e > 0.0 ) {
    vec3 q = d * 210.0, id = floor( q ); float r = h31( id ), s = smoothstep( 0.42, 0.0, length( fract( q ) - 0.5 - 0.3 * vec3( h31( id + 7.0 ), h31( id + 9.0 ), h31( id + 4.0 ) ) + 0.15 ) );
    c += uK.w * step( 0.9925, r ) * s * ( 0.3 + 2.2 * fract( r * 9173.0 ) ) * smoothstep( 0.02, 0.35, e );
  }
  c += uGlow * ( uK.y * ( pow( mu, 900.0 ) * 6.0 + pow( mu, 90.0 ) ) + uK.z * pow( mu, 7.0 ) ) * up;
  if ( uMoon > 0.0 ) { float a = acos( clamp( dot( d, uSunD ), -1.0, 1.0 ) ), R = 0.034; vec3 q = d * 60.0;
    c = mix( c, uGlow * uMoon * ( 0.62 + 0.5 * fb( q ) ), smoothstep( R, R * 0.93, a ) ); }
  if ( uCl.x > 0.0 && e > 0.0 ) {
    vec3 p = vec3( d.xz / ( e + 0.16 ) * 1.25, uCl.y * 0.02 ); p.x += uCl.y * 0.03; p.z += 0.0;
    float n = fb( p ), n2 = fb( p + vec3( normalize( uSunD.xz + 1e-4 ) * 0.22, 0.0 ) );
    float m = smoothstep( 1.0 - uCl.x, 1.24 - uCl.x, n + 0.2 ) * smoothstep( 0.0, 0.16, e );
    c = mix( c, mix( uClB, uClA, clamp( ( n - n2 ) * 3.2 + 0.45 + 0.5 * pow( mu, 5.0 ), 0.0, 1.0 ) ), m * 0.88 );
  }
  gl_FragColor = vec4( c * uSkyI, 1.0 );
}`;

const FOG = /* glsl */ `
uniform sampler2D tDepth; uniform mat4 uInvPV, uSunM, uBeamM; uniform vec3 uEye, uSunD, uSunC, uFogC, uFogC2; uniform vec4 uFog; uniform vec4 uFogS; uniform float uSamp, uTime;
uniform highp sampler2DShadow tSun, tBeam; uniform float uFrom; uniform vec4 uBeamP, uBeamD; uniform vec3 uBeamC; uniform float uBeamOn, uSunOn;
uniform vec4 uLP[ 8 ]; uniform vec3 uLC[ 8 ]; uniform int uNL;
${RND}
${NOISE}
float hg( float c, float g ) { float q = 1.0 + g * g - 2.0 * g * c; return ( 1.0 - g * g ) / ( 12.566 * q * sqrt( q ) ); }
void main() {
  float z = texture2D( tDepth, vUv ).x;
  vec4 w = uInvPV * vec4( vUv * 2.0 - 1.0, z * 2.0 - 1.0, 1.0 ); vec3 P = w.xyz / w.w, D = P - uEye; float L = length( D ); D /= L;
  float S0 = D.y > 1e-3 ? clamp( ( uFrom - uEye.y ) / D.y, 0.0, L ) : 0.0, S = min( L, uFogS.w + S0 ) - S0, xi = rnd1( 3.0 ), T = 1.0; vec3 I = vec3( 0.0 );
  float mu = dot( D, uSunD ); vec3 sunP = uSunC * mix( hg( mu, uFogS.x ), 0.08, 0.25 );
  vec3 amb = mix( uFogC, uFogC2, clamp( D.y * 1.6 + 0.25, 0.0, 1.0 ) );
  const float M = 7.0; float s0 = 0.0;
  for ( float k = 0.0; k < M; k ++ ) {
    float a = ( k + 1.0 ) / M, s1 = S * a * a, ds = s1 - s0, s = s0 + ds * xi; s0 = s1;
    vec3 p = uEye + D * ( S0 + s ); float h = max( p.y - uFog.y, 0.0 );
    float den = uFog.x * exp( - h / uFog.z );
    if ( uFog.w > 0.0 ) { float n = n3( p * vec3( 0.16, 0.42, 0.16 ) + vec3( uTime * 0.10, 0.0, uTime * 0.04 ) ) * 0.65 + n3( p * vec3( 0.5, 1.1, 0.5 ) + vec3( uTime * 0.2, 0.0, 0.0 ) ) * 0.35; den *= mix( 1.0, smoothstep( 0.22, 0.85, n ) * 2.0, uFog.w ); }
    vec3 Li = amb;
    if ( uSunOn > 0.0 ) { vec4 q = uSunM * vec4( p, 1.0 ); float vis = 1.0;
      if ( q.x > 0.0 && q.x < 1.0 && q.y > 0.0 && q.y < 1.0 && q.z < 1.0 ) vis = texture( tSun, vec3( q.xy, q.z - 0.0005 ) );
      Li += sunP * vis; }
    if ( uBeamOn > 0.0 ) { vec3 b = p - uBeamP.xyz; float r = length( b ), c = dot( b / r, uBeamD.xyz ), e = smoothstep( uBeamP.w, uBeamD.w, c );
      if ( e > 0.0 ) { vec4 q = uBeamM * vec4( p, 1.0 ); q.xyz /= q.w; float vis = q.z < 1.0 ? texture( tBeam, vec3( q.xy, q.z - 0.0002 ) ) : 1.0; Li += uBeamC * e * vis / ( r * r + 0.6 ) * ( 0.25 + 3.0 * hg( dot( - D, - b / r ), 0.55 ) ); } }
    float e = exp( - den * ds ); I += T * Li * ( 1.0 - e ); T *= e;
  }
  // the halo of a lamp in fog: the exact integral of 1 / r^2 along the ray
  for ( int i = 0; i < 8; i ++ ) { if ( i >= uNL ) break;
    vec3 q = uEye - uLP[ i ].xyz; float b = dot( q, D ), h = sqrt( max( dot( q, q ) - b * b, 1e-3 ) + 0.004 );
    float dl = uFog.x * exp( - max( uLP[ i ].y - uFog.y, 0.0 ) / uFog.z ) + 0.0025;
    I += uLC[ i ] * uLP[ i ].w * dl * ( atan( ( S0 + S + b ) / h ) - atan( ( S0 + b ) / h ) ) / h * exp( - dl * max( - b, 0.0 ) ); }
  gl_FragColor = vec4( I, T );
}`;

const GRADE = /* glsl */ `
uniform sampler2D tSum, tB0, tB1, tB2, tB3, tB4; uniform float uExp, uBloom, uSat, uCon, uVig, uFade; uniform vec3 uLift, uGain;
void main() {
  vec3 c = texture2D( tSum, vUv ).rgb;
  vec3 b = texture2D( tB0, vUv ).rgb * 0.30 + texture2D( tB1, vUv ).rgb * 0.25 + texture2D( tB2, vUv ).rgb * 0.20 + texture2D( tB3, vUv ).rgb * 0.15 + texture2D( tB4, vUv ).rgb * 0.10;
  c = mix( c, b, uBloom ) * uExp;
  vec2 q = ( vUv - vec2( 0.5, 0.54 ) ) * vec2( 0.8, 1.0 ); c *= 1.0 - uVig * smoothstep( 0.10, 0.62, dot( q, q ) * 2.0 );
  // film curve: true colours up to 0.62, then a soft shoulder in which bright light also loses colour
  float pk = max( c.r, max( c.g, c.b ) );
  if ( pk > 0.62 ) { float n = 1.0 - 0.38 * exp( - ( pk - 0.62 ) / 0.62 ); c *= n / pk; c = mix( c, vec3( n ), 1.0 - 1.0 / ( 0.13 * ( pk - n ) + 1.0 ) ); }
  c = pow( clamp( c, 0.0, 1.0 ), vec3( 1.0 / 2.2 ) );
  float y = dot( c, vec3( 0.2126, 0.7152, 0.0722 ) );
  c = mix( vec3( y ), c, uSat );
  c = mix( c, c * c * ( 3.0 - 2.0 * c ), uCon );
  c = c * uGain + uLift * ( 1.0 - c ) * ( 1.0 - c );
  c += ( fract( 52.9829189 * fract( dot( gl_FragCoord.xy, vec2( 0.06711056, 0.00583715 ) ) ) ) - 0.5 ) / 255.0;
  gl_FragColor = vec4( c * uFade, 1.0 );
}`;

const MAXL = 8;
export class Film {
  r: THREE.WebGLRenderer; scene = new THREE.Scene(); cam = new THREE.PerspectiveCamera(40, 9 / 16, 0.05, 1500);
  sun = new THREE.DirectionalLight("#fff", 1); dome = new THREE.DirectionalLight("#fff", 1);
  lampObj: (THREE.PointLight | THREE.SpotLight)[] = [];
  /** the camera of this sample without lens and pixel offsets; first = first sample of a frame; open = shutter in frames;
   *  sweep = pixels the point in focus travels across the picture while the shutter is open */
  eye = { p: new THREE.Vector3(), f: new THREE.Vector3(), r: new THREE.Vector3(), u: new THREE.Vector3(), th: 1, asp: 9 / 16, focus: 5, ap: 0 }; first = true; open = 0.5; sweep = 0;
  private skyU: Uni; private skyScene = new THREE.Scene(); private pm: THREE.PMREMGenerator; private env: THREE.WebGLRenderTarget | null = null; private envKey = "";
  private rt: THREE.WebGLRenderTarget; private fogRT: THREE.WebGLRenderTarget; private fogMir: THREE.WebGLRenderTarget; private sum: THREE.WebGLRenderTarget; private mir: THREE.WebGLRenderTarget; private bl: THREE.WebGLRenderTarget[] = [];
  private fog; private over; private acc; private down; private fin; private mcam = new THREE.PerspectiveCamera(); private shot: Shot | null = null;
  constructor(canvas: HTMLCanvasElement, public W: number, public H: number) {
    const r = this.r = new THREE.WebGLRenderer({ canvas, antialias: false, alpha: false, preserveDrawingBuffer: true, powerPreference: "high-performance", stencil: false });
    r.setPixelRatio(1); r.setSize(W, H, false); r.shadowMap.enabled = true; r.shadowMap.type = THREE.PCFShadowMap; r.toneMapping = THREE.NoToneMapping; r.info.autoReset = false; r.sortObjects = true;
    if (!r.extensions.has("EXT_color_buffer_float") || !r.extensions.has("EXT_float_blend")) throw new Error("film.ts: this GPU cannot sum float pictures (EXT_float_blend)");
    const rt = (w: number, h: number, type: THREE.TextureDataType, depth = false) => {
      const t = new THREE.WebGLRenderTarget(Math.max(1, w | 0), Math.max(1, h | 0), { type, format: THREE.RGBAFormat, minFilter: THREE.LinearFilter, magFilter: THREE.LinearFilter, depthBuffer: depth, generateMipmaps: false });
      if (depth) t.depthTexture = new THREE.DepthTexture(w | 0, h | 0, THREE.UnsignedIntType);
      return t;
    };
    this.rt = rt(W, H, THREE.HalfFloatType, true); this.fogRT = rt(W, H, THREE.HalfFloatType); U.tFog.value = this.fogRT.texture; this.fogMir = rt(W / 2, H / 2, THREE.HalfFloatType); this.sum = rt(W, H, THREE.FloatType); this.mir = rt(W / 2, H / 2, THREE.HalfFloatType, true);
    for (let i = 0, k = 2; i < 5; i++, k *= 2) this.bl.push(rt(W / k, H / k, THREE.HalfFloatType));
    // the sky dome (also the environment that glossy things reflect)
    this.skyU = { uZen: { value: new THREE.Color() }, uHor: { value: new THREE.Color() }, uGnd: { value: new THREE.Color() }, uGlow: { value: new THREE.Color() }, uSunD: U.uSunD, uClA: { value: new THREE.Color() }, uClB: { value: new THREE.Color() },
      uK: { value: new THREE.Vector4() }, uCl: { value: new THREE.Vector3() }, uMoon: { value: 0 }, uSkyI: { value: 1 } };
    const domeMat = new THREE.ShaderMaterial({ vertexShader: "varying vec3 vD; void main() { vD = position; vec4 p = projectionMatrix * mat4( mat3( modelViewMatrix ) ) * vec4( position, 1.0 ); gl_Position = p.xyww; }", fragmentShader: SKY, uniforms: this.skyU, side: THREE.BackSide, depthWrite: false, toneMapped: false });
    const dome = new THREE.Mesh(new THREE.SphereGeometry(10, 48, 32), domeMat); dome.frustumCulled = false; dome.renderOrder = 1000; this.scene.add(dome);
    this.skyScene.add(new THREE.Mesh(dome.geometry, domeMat)); this.pm = new THREE.PMREMGenerator(r);
    for (const [l, n] of [[this.sun, 2048], [this.dome, 1536]] as const) {
      l.castShadow = true; l.shadow.mapSize.set(n, n); l.shadow.bias = -0.0004; l.shadow.normalBias = 0.02; l.shadow.radius = 0.8; l.layers.enableAll(); this.scene.add(l, l.target);
    }
    this.sun.shadow.bias = -0.0002;
    this.fog = pass(FOG, { tDepth: { value: this.rt.depthTexture }, uInvPV: { value: new THREE.Matrix4() }, uSunM: { value: this.sun.shadow.matrix }, uBeamM: { value: new THREE.Matrix4() }, uEye: { value: new THREE.Vector3() }, uSunD: U.uSunD, uSunC: U.uSunC,
      uFogC: U.uFogC, uFogC2: { value: new THREE.Vector3() }, uFog: { value: new THREE.Vector4() }, uFogS: { value: new THREE.Vector4() }, uSamp: U.uSamp, uTime: U.uTime, tSun: { value: null }, tBeam: { value: null }, uBeamP: U.uBeamP, uBeamD: U.uBeamD,
      uBeamC: U.uBeamC, uBeamOn: U.uBeamOn, uSunOn: { value: 1 }, uLP: U.uLP, uLC: U.uLC, uNL: U.uNL, uFrom: { value: -1e9 } });
    this.over = pass("uniform sampler2D tF; void main() { gl_FragColor = texture2D( tF, vUv ); }", { tF: { value: this.fogRT.texture } }, { ...add, blendDst: THREE.SrcAlphaFactor, blendSrcAlpha: THREE.ZeroFactor, blendDstAlpha: THREE.OneFactor });
    this.acc = pass("uniform sampler2D tF; uniform float uN; void main() { vec3 c = texture2D( tF, vUv ).rgb; if ( ! ( c.r + c.g + c.b < 1e5 ) ) c = vec3( 0.0 ); gl_FragColor = vec4( clamp( c, 0.0, 30.0 ) * uN, uN ); }", { tF: { value: this.rt.texture }, uN: { value: 1 } }, { ...add, blendDst: THREE.OneFactor });
    this.down = pass(`uniform sampler2D tF; uniform vec2 uT; uniform float uUp; void main() { vec3 c = vec3( 0.0 ); float w = 0.0;
      for ( float y = -2.0; y <= 2.0; y ++ ) for ( float x = -2.0; x <= 2.0; x ++ ) { float k = exp( - ( x * x + y * y ) * 0.42 ); c += k * min( texture2D( tF, vUv + vec2( x, y ) * uT ).rgb, vec3( 12.0 ) ); w += k; } gl_FragColor = vec4( c / w, 1.0 ); }`, { tF: { value: null }, uT: { value: new THREE.Vector2() }, uUp: { value: 0 } });
    this.fin = pass(GRADE, { tSum: { value: this.sum.texture }, tB0: { value: this.bl[0].texture }, tB1: { value: this.bl[1].texture }, tB2: { value: this.bl[2].texture }, tB3: { value: this.bl[3].texture }, tB4: { value: this.bl[4].texture }, uExp: { value: 1 }, uBloom: { value: 0.1 }, uSat: { value: 1 }, uCon: { value: 0 }, uVig: { value: 0 }, uFade: { value: 1 }, uLift: { value: new THREE.Vector3() }, uGain: { value: new THREE.Vector3(1, 1, 1) } });
  }
  /** colour of the sky in a direction (the shader's sky without clouds and stars): the dome light reads it */
  private skyAt(L: Light, d: THREE.Vector3, sd: THREE.Vector3): THREE.Color {
    const c = lin(L.sky.hor).lerp(lin(L.sky.zen), Math.pow(Math.min(1, Math.max(0, d.y)), L.sky.pow ?? 0.5));
    if (L.sky.glow) c.add(lin(L.sky.glow[0]).multiplyScalar(L.sky.glow[2] * Math.pow(Math.max(0, d.dot(sd)), 7)));
    return c.multiplyScalar(L.sky.I);
  }
  private setLight(L: Light) {
    const s = L.sky, u = this.skyU, sd = sunDir(L), C = (k: string, h: string) => (u[k].value as THREE.Color).copy(lin(h));
    U.uSunD.value.copy(sd); C("uZen", s.zen); C("uHor", s.hor); C("uGnd", s.gnd); C("uGlow", s.glow?.[0] ?? "#000000"); C("uClA", s.cloud?.[1] ?? "#ffffff"); C("uClB", s.cloud?.[2] ?? "#8899aa");
    (u.uK.value as THREE.Vector4).set(s.pow ?? 0.5, s.glow?.[1] ?? 0, s.glow?.[2] ?? 0, s.stars ?? 0); (u.uCl.value as THREE.Vector3).set(s.cloud?.[0] ?? 0, U.uTime.value, 0); u.uMoon.value = s.moon ?? 0; u.uSkyI.value = s.I;
    const key = JSON.stringify([L.sun, L.sky]);
    if (key !== this.envKey) { this.env?.dispose(); this.env = this.pm.fromScene(this.skyScene, 0.02, 0.1, 100); this.scene.environment = this.env.texture; this.envKey = key; }
    const sc = lin(L.sun.col).multiplyScalar(L.sun.I); U.uSunC.value.set(sc.r, sc.g, sc.b);
    const hz = lin(s.hor).multiplyScalar(s.I), zn = lin(s.zen).multiplyScalar(s.I); U.uSkyC.value.set((hz.r + zn.r) / 2, (hz.g + zn.g) / 2, (hz.b + zn.b) / 2);
    const f = L.fog, fu = this.fog.u; U.uFill.value = L.fill; U.uFogP.value.set(f.d, f.y0, f.h, f.sky);
    U.uFogC.value.set(hz.r, hz.g, hz.b).multiplyScalar(f.sky); (fu.uFogC2.value as THREE.Vector3).set(lerp(hz.r, zn.r, 0.6), lerp(hz.g, zn.g, 0.6), lerp(hz.b, zn.b, 0.6)).multiplyScalar(f.sky);
    (fu.uFog.value as THREE.Vector4).set(f.d, f.y0, f.h, f.mix ?? 0); (fu.uFogS.value as THREE.Vector4).set(f.g, 0, 0, f.far ?? 160);
    const g = L.grade, o = this.fin.u; o.uExp.value = U.uExp.value = L.exp; o.uBloom.value = g.bloom; o.uSat.value = g.sat; o.uCon.value = g.con; o.uVig.value = g.vig; (o.uLift.value as THREE.Vector3).set(...g.lift); (o.uGain.value as THREE.Vector3).set(...g.gain);
  }
  private setLamps(ls: Lamp[], i: number, n0: number) {
    // the lamp objects are made once (their number and kind are part of the shaders): a scene keeps its lamp list constant
    if (this.lampObj.length !== ls.length) {
      for (const l of this.lampObj) { this.scene.remove(l); if (l instanceof THREE.SpotLight) this.scene.remove(l.target); l.dispose(); }
      this.lampObj = ls.map((q) => {
        const l = q.cone ? new THREE.SpotLight("#fff", 1, 0, (q.cone.ang * Math.PI) / 360, q.cone.pen ?? 0.4, 2) : new THREE.PointLight("#fff", 1, 0, 2);
        l.castShadow = !!q.shadow; l.shadow.mapSize.set(q.cone ? 1024 : 512, q.cone ? 1024 : 512); l.shadow.bias = q.cone ? -0.0004 : -0.003; l.shadow.normalBias = 0.015; l.shadow.radius = 1; l.shadow.camera.near = 0.06; l.shadow.camera.far = q.reach ?? 30;
        l.layers.enableAll(); l.shadow.autoUpdate = false; this.scene.add(l); if (l instanceof THREE.SpotLight) this.scene.add(l.target);
        return l;
      });
    }
    const fu = this.fog.u; let n = 0; U.uBeamOn.value = 0;
    ls.forEach((q, k) => {
      // every lamp takes a new place on its flame, with a new shadow map, at every third sample: the average hides it
      const l = this.lampObj[k], fresh = n0 === 0 || (n0 % 3 === k % 3 && q.I > 0); l.shadow.needsUpdate = fresh;
      const c = lin(q.col), a = fr(i * 0.754877 + k * 0.37) * 6.2832, z = fr(i * 0.569841 + k * 0.61) * 2 - 1, r = (q.r ?? 0.02) * Math.cbrt(fr(i * 0.8191 + 0.3)), s = Math.sqrt(1 - z * z);
      if (fresh) l.position.set(q.at[0] + r * s * Math.cos(a), q.at[1] + r * z, q.at[2] + r * s * Math.sin(a)); l.color.copy(c); l.intensity = q.I;
      if (l instanceof THREE.SpotLight && q.cone) {
        l.angle = (q.cone.ang * Math.PI) / 360; l.target.position.set(...q.cone.to); l.target.updateMatrixWorld();
        if (q.fog) {
          const d = v(q.cone.to).sub(v(q.at)).normalize(); U.uBeamOn.value = q.I > 0 ? 1 : 0; U.uBeamP.value.set(...q.at, Math.cos(l.angle)); U.uBeamD.value.set(d.x, d.y, d.z, Math.cos(l.angle * (1 - (q.cone.pen ?? 0.4))));
          U.uBeamC.value.set(c.r, c.g, c.b).multiplyScalar(q.I * q.fog); fu.uBeamM.value = l.shadow.matrix; fu.tBeam.value = l.shadow.map?.depthTexture ?? null; if (!q.shadow) throw new Error("film.ts: a beam that shows in fog needs shadow: true");
        }
      }
      if (n < MAXL && q.I > 0) { U.uLP.value[n].set(...q.at, (q.fog ?? 0) * (q.cone ? 0.05 : 0.08)); U.uLC.value[n].set(c.r, c.g, c.b).multiplyScalar(q.I); n++; }
    });
    U.uNL.value = n;
  }
  private setCam(c: Cam, jx: number, jy: number, lx: number, ly: number) {
    const k = this.cam, p = v(c.pos), f = v(c.look).sub(p).normalize(), up0 = Math.abs(f.y) > 0.999 ? new THREE.Vector3(0, 0, -1) : new THREE.Vector3(0, 1, 0);
    const R = new THREE.Vector3().crossVectors(f, up0).normalize(), Uu = new THREE.Vector3().crossVectors(R, f), a = ((c.roll ?? 0) * Math.PI) / 180;
    const r2 = R.clone().multiplyScalar(Math.cos(a)).addScaledVector(Uu, Math.sin(a)), u2 = Uu.clone().multiplyScalar(Math.cos(a)).addScaledVector(R, -Math.sin(a));
    this.eye = { p: p.clone(), f, r: r2, u: u2, th: Math.tan((c.fov * Math.PI) / 360), asp: this.W / this.H, focus: c.focus, ap: c.ap };
    k.fov = c.fov; k.aspect = this.W / this.H; k.clearViewOffset(); k.updateProjectionMatrix();
    k.position.copy(p).addScaledVector(r2, lx * c.ap).addScaledVector(u2, ly * c.ap);
    k.quaternion.setFromRotationMatrix(new THREE.Matrix4().makeBasis(r2, u2, f.clone().negate()));
    // sheared lens: the plane in focus stays put while the lens point moves
    const m = k.projectionMatrix.elements; m[8] += -(m[0] * lx * c.ap) / c.focus - (jx * 2) / this.W; m[9] += -(m[5] * ly * c.ap) / c.focus - (jy * 2) / this.H;
    k.projectionMatrixInverse.copy(k.projectionMatrix).invert(); k.updateMatrixWorld();
  }
  private aim(l: THREE.DirectionalLight, d: THREE.Vector3, c: THREE.Vector3, r: number) {
    l.position.copy(c).addScaledVector(d, r * 3); l.target.position.copy(c); l.target.updateMatrixWorld(); l.updateMatrixWorld();
    const s = l.shadow.camera; if (s.right !== r) { s.left = s.bottom = -r; s.right = s.top = r; s.near = 0.1; s.far = r * 6; s.updateProjectionMatrix(); }
  }
  /** the picture a wet floor at height h reflects (three's Reflector: a mirrored eye and a near plane laid on the floor) */
  private mirror(h: number) {
    const e = this.cam.position, m = this.mcam, f = new THREE.Vector3(0, 0, -1).applyQuaternion(this.cam.quaternion), up = new THREE.Vector3(0, 1, 0).applyQuaternion(this.cam.quaternion);
    m.position.set(e.x, 2 * h - e.y, e.z); m.up.set(up.x, -up.y, up.z); m.lookAt(m.position.x + f.x, m.position.y - f.y, m.position.z + f.z); m.updateMatrixWorld(); m.projectionMatrix.copy(this.cam.projectionMatrix);
    U.uMirM.value.set(0.5, 0, 0, 0.5, 0, 0.5, 0, 0.5, 0, 0, 0.5, 0.5, 0, 0, 0, 1).multiply(m.projectionMatrix).multiply(m.matrixWorldInverse);
    const pl = new THREE.Plane().setFromNormalAndCoplanarPoint(new THREE.Vector3(0, 1, 0), new THREE.Vector3(0, h + 0.004, 0)).applyMatrix4(m.matrixWorldInverse), c = new THREE.Vector4(pl.normal.x, pl.normal.y, pl.normal.z, pl.constant), p = m.projectionMatrix.elements;
    const q = new THREE.Vector4((Math.sign(c.x) + p[8]) / p[0], (Math.sign(c.y) + p[9]) / p[5], -1, (1 + p[10]) / p[14]); c.multiplyScalar(2 / c.dot(q));
    p[2] = c.x; p[6] = c.y; p[10] = c.z + 1; p[14] = c.w; m.projectionMatrixInverse.copy(m.projectionMatrix).invert();
    U.uMirOn.value = 0; U.tMirror.value = null; U.uMirP.value = 1; this.draw(this.mir, () => { this.r.clear(); this.r.render(this.scene, m); }); U.uMirP.value = 0; this.air(this.mir, this.fogMir, m, h); U.uMirOn.value = 1; U.tMirror.value = this.mir.texture;
  }
  /** fog and light shafts over a finished picture; `from` = the floor height at which a mirrored ray starts */
  private air(t: THREE.WebGLRenderTarget, tmp: THREE.WebGLRenderTarget, c: THREE.PerspectiveCamera, from: number) {
    const fu = this.fog.u, S = this.shot!; (fu.uInvPV.value as THREE.Matrix4).multiplyMatrices(c.matrixWorld, c.projectionMatrixInverse); (fu.uEye.value as THREE.Vector3).setFromMatrixPosition(c.matrixWorld); fu.uFrom.value = from; fu.tDepth.value = t.depthTexture;
    fu.tSun.value = this.sun.shadow.map?.depthTexture ?? null; fu.uSunOn.value = S.light.sun.I > 0 && S.light.fog.sun > 0 ? 1 : 0; fu.uSunC.value = U.uSunC.value.clone().multiplyScalar(S.light.fog.sun);
    const b = S.lamps.findIndex((q) => q.cone && q.fog); if (b >= 0) fu.tBeam.value = this.lampObj[b].shadow.map?.depthTexture ?? null;
    this.over.u.tF.value = tmp.texture; this.draw(tmp, () => this.r.render(this.fog.s, this.cam)); this.draw(t, () => this.r.render(this.over.s, this.cam));
  }
  private draw(t: THREE.WebGLRenderTarget | null, f: () => void) { this.r.setRenderTarget(t); f(); }
  /** call once before the first frame: compiles every shader of the scene at once on all cores (one by one they take 40 s) */
  async warm(frame: number, S: Shot) {
    this.shot = S; this.setLight(S.light); this.setCam(S.cam(frame), 0, 0, 0, 0); S.update(frame, this.cam); this.setLamps(S.lamps, 0, 0); this.sun.castShadow = S.light.sun.I > 0;
    this.r.setRenderTarget(this.rt); await this.r.compileAsync(this.scene, this.cam);
  }
  render(frame: number, S: Shot) {
    const r = this.r, shutter = S.shutter ?? 0.5; this.shot = S;
    // how far the point in focus travels while the shutter is open; a whip gets twice the samples, or its streaks break into bars
    { this.setCam(S.cam(frame + shutter / 2), 0, 0, 0, 0); const c = S.cam(frame - shutter / 2), E = this.eye, q = v(c.look).sub(v(c.pos)).setLength(c.focus).add(v(c.pos)).sub(E.p), z = Math.max(q.dot(E.f), 0.1); this.sweep = Math.min(2000, (Math.hypot(q.dot(E.r), q.dot(E.u)) / (z * E.th)) * (this.H / 2)); }
    const N = (S.N ?? 32) * (this.sweep > this.H * 0.06 ? 2 : 1); U.uRain.value = S.rain ?? 0; r.autoClear = false; r.info.reset();
    this.draw(this.sum, () => { r.setClearColor("#000000", 0); r.clear(); });
    // independent low-discrepancy sequences, the same in every frame (no flicker); in time order, so that a figure is
    // redrawn only when its pose has really moved
    const when = (i: number) => frame + shutter * (fr(i * 0.61803399 + 0.5 / N) - 0.5);
    this.open = shutter;
    for (const [n, i] of Array.from({ length: N }, (_, k) => k).sort((a, b) => when(a) - when(b)).entries()) {
      this.first = n === 0; const t = when(i), la = i * 2.39996323, lr = Math.sqrt((fr(i * 0.7548776662 + 0.5) * 0.98 + 0.01));
      U.uSamp.value = i; U.uTime.value = t / 30; this.setLight(S.light);
      const c = S.cam(t);
      this.setCam(c, fr(i * 0.7548776662 + 0.25) - 0.5, fr(i * 0.5698402909 + 0.75) - 0.5, lr * Math.cos(la), lr * Math.sin(la));
      S.update(t, this.cam);
      const eye = v(c.pos), foc = S.box ? v(S.box.c) : eye.clone().add(v(c.look).sub(eye).normalize().multiplyScalar(Math.min(c.focus, 14))), R = S.box?.r ?? 14; if (!S.box) foc.y = Math.min(foc.y, 1.5);
      U.uShR.value = R; const sd = U.uSunD.value.clone(), t1 = new THREE.Vector3(0, 1, 0).cross(sd).normalize(), t2 = sd.clone().cross(t1), sr = Math.tan((S.light.sun.soft * Math.PI) / 180) * Math.sqrt(fr(i * 0.8191725134 + 0.1)), sa = 6.2832 * fr(i * 0.6710436067 + 0.6);
      this.aim(this.sun, sd.clone().addScaledVector(t1, sr * Math.cos(sa)).addScaledVector(t2, sr * Math.sin(sa)).normalize(), foc, R);
      this.sun.color.copy(lin(S.light.sun.col)); this.sun.intensity = S.light.sun.I; this.sun.castShadow = S.light.sun.I > 0;
      // the sky light: one direction of the dome per sample, by its share of the light (cosine lobe about straight up)
      const h2 = Math.sqrt((i + 0.5) / N) * 0.985, ph = 6.2832 * fr(i * 0.5497004779 + 0.2), dd = new THREE.Vector3(h2 * Math.cos(ph), Math.sqrt(1 - h2 * h2), h2 * Math.sin(ph)), sc = this.skyAt(S.light, dd, sd);
      this.aim(this.dome, dd, foc, R); this.dome.color.copy(sc); this.dome.intensity = (Math.PI * (1 - S.light.fill)) / Math.max(dd.y, 0.17);
      this.setLamps(S.lamps, i, n);
      r.shadowMap.autoUpdate = true; r.shadowMap.needsUpdate = true; this.cam.layers.set(0); this.cam.layers.enable(2);
      if (S.mirror !== undefined) { this.mirror(S.mirror); r.shadowMap.autoUpdate = false; } else U.uMirOn.value = 0;
      this.draw(this.rt, () => { r.setClearColor("#000000", 1); r.clear(); r.render(this.scene, this.cam); });
      r.shadowMap.autoUpdate = false;
      this.air(this.rt, this.fogRT, this.cam, -1e9);
      this.cam.layers.set(1); this.draw(this.rt, () => r.render(this.scene, this.cam)); this.cam.layers.set(0); this.cam.layers.enable(2);
      this.acc.u.uN.value = 1 / N; this.draw(this.sum, () => r.render(this.acc.s, this.cam));
    }
    let src: THREE.Texture = this.sum.texture, w = this.W, hh = this.H;
    for (const b of this.bl) { this.down.u.tF.value = src; (this.down.u.uT.value as THREE.Vector2).set(1.5 / w, 1.5 / hh); this.draw(b, () => r.render(this.down.s, this.cam)); src = b.texture; w = b.width; hh = b.height; }
    this.fin.u.uFade.value = S.fade ?? 1; this.draw(null, () => r.render(this.fin.s, this.cam));
    r.getContext().finish();
  }
}
