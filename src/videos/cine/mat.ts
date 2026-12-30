// SURFACES of the cinematic engine: physically based materials that need no UVs. Every surface picks its texture by where
// it is in the world (or in its own model, `local`, for things that move), hides the repeat of the tile, collects dirt
// near the ground, and can be wet: damp stone goes dark and glossy, low spots fill with puddles that mirror the world.
import * as THREE from "three";
import { staticFile } from "remotion";
import { U, RND } from "./film";
import PHOTOS from "./photos.json"; // photo textures from Poly Haven, written by scripts/cine_fetch.py

type Baked = "ballast" | "slab" | "brick" | "plaster" | "wood" | "iron" | "earth" | "cloth";
export type TexName = Baked | keyof typeof PHOTOS;
const PHOTO = Object.entries(PHOTOS as Record<string, { id: string; tile: number; loose: boolean }>);
/** real size of one tile in metres; BOMB = a random surface whose repeat may be broken up (brickwork may not) */
const TILE: Record<TexName, number> = { ballast: 1, slab: 2, brick: 1, plaster: 3, wood: 1.2, iron: 1, earth: 3, cloth: 0.5, ...Object.fromEntries(PHOTO.map(([n, p]) => [n, p.tile])) } as Record<TexName, number>;
const BOMB: string[] = ["ballast", "plaster", "iron", "earth", ...PHOTO.filter(([, p]) => p.loose).map(([n]) => n)];
export const TEX = {} as Record<TexName | "puff", { c: THREE.Texture; n: THREE.Texture; m: THREE.Texture }>;

const loadOne = (f: string, srgb: boolean) => new Promise<THREE.Texture>((ok, bad) => new THREE.TextureLoader().load(staticFile(`cine/tex/${f}`), (t) => {
  t.wrapS = t.wrapT = THREE.RepeatWrapping; t.anisotropy = 8; t.colorSpace = srgb ? THREE.SRGBColorSpace : THREE.NoColorSpace; ok(t);
}, undefined, () => bad(new Error(`cine: missing texture ${f} (run scripts/cine_fetch.py, or cine_tex.py for a baked one)`))));
/** call once before the first frame */
export const loadTextures = async (names: TexName[] = Object.keys(TILE) as TexName[]) => {
  const p = loadOne("puff.png", false).then((t) => { t.wrapS = t.wrapT = THREE.ClampToEdgeWrapping; t.premultiplyAlpha = false; TEX.puff = { c: t, n: t, m: t }; });
  await Promise.all([p, ...names.map(async (n) => { const [c, nn, m] = await Promise.all([loadOne(`${n}_c.jpg`, true), loadOne(`${n}_n.jpg`, false), loadOne(`${n}_m.jpg`, false)]); TEX[n] = { c, n: nn, m }; })]);
};

export type Pbr = {
  /** paint / dye. On iron only the paint takes it, rust stays rust */
  tint?: string;
  tile?: number;
  /** roughness = map * rough + gloss offset (rough 0.4 = varnished, 1 = as baked, 1.3 = chalky) */
  rough?: number; metal?: number; bump?: number;
  /** texture follows the model, not the world: everything that moves */
  local?: boolean;
  /** turn the texture by 90 degrees (planks across) */
  rot?: boolean;
  /** dirt creeping up from height y0 over h metres: [amount, y0, h] */
  grime?: V3;
  /** 0 dry .. 1 flooded; floors only get puddles */
  wet?: number;
  /** how much open sky it may reflect (0.2 under a roof) */
  env?: number;
  /** large-scale unevenness */
  macro?: number;
  emissive?: string; glow?: number; side?: THREE.Side;
  /** share of the lamp light it takes: 0.05 for the body of a lamp itself, which sits at its own flame */
  lit?: number;
};
type V3 = [number, number, number];

const PARS = /* glsl */ `
varying vec3 vMP, vMN, vWPos; flat varying mat3 vTV;
uniform sampler2D tC, tN, tM, tMirror; uniform vec3 uTint, uGrime; uniform vec4 uPbr; uniform vec4 uPb2; uniform float uSamp, uFill, uMirOn, uTime, uRain; uniform mat4 uMirM;
${RND}
float h31( vec3 p ) { p = fract( p * 0.1031 ); p += dot( p, p.zyx + 31.32 ); return fract( ( p.x + p.y ) * p.z ); }
float n3( vec3 p ) { vec3 i = floor( p ), f = fract( p ); f = f * f * ( 3.0 - 2.0 * f );
  return mix( mix( mix( h31( i ), h31( i + vec3( 1, 0, 0 ) ), f.x ), mix( h31( i + vec3( 0, 1, 0 ) ), h31( i + vec3( 1, 1, 0 ) ), f.x ), f.y ),
              mix( mix( h31( i + vec3( 0, 0, 1 ) ), h31( i + vec3( 1, 0, 1 ) ), f.x ), mix( h31( i + vec3( 0, 1, 1 ) ), h31( i + vec3( 1, 1, 1 ) ), f.x ), f.y ), f.z ); }
// rings of rain drops on water: slope of the surface
vec2 rings( vec2 p ) { vec2 s = vec2( 0.0 );
  for ( float k = 0.0; k < 3.0; k ++ ) { vec2 q = p * ( 2.2 + k * 0.7 ) + k * 17.3, c = floor( q ); float h = h31( vec3( c, k ) ), t = uTime * ( 1.2 + h ) + h * 9.0, id = floor( t ); t = fract( t );
    vec2 o = q - c - 0.5 - 0.28 * ( vec2( h31( vec3( c, id + 3.0 ) ), h31( vec3( c, id + 8.0 ) ) ) - 0.5 ); float r = length( o ), w = ( r - t * 0.42 ) * 34.0;
    s += o / max( r, 1e-3 ) * sin( w ) * exp( - w * w * 0.05 ) * ( 1.0 - t ) * step( h31( vec3( c, id ) ), uRain ); }
  return s; }
float mEnv = 1.0, mMir = 0.0; vec3 mMirC = vec3( 0.0 );
`;
const BODY = /* glsl */ `
{
  vec3 gn = normalize( vMN );
  #ifdef DOUBLE_SIDED
  gn *= faceDirection;
  #endif
  vec3 an = pow( abs( gn ), vec3( 6.0 ) ); float ar = rnd1( 11.0 ) * ( an.x + an.y + an.z );
  vec3 px = dFdx( vMP ), py = dFdy( vMP ), T, B; vec2 uv, dx, dy;
  if ( ar < an.y ) { float s = gn.y < 0.0 ? - 1.0 : 1.0; uv = vec2( vMP.x, - vMP.z * s ); dx = vec2( px.x, - px.z * s ); dy = vec2( py.x, - py.z * s ); T = vec3( 1, 0, 0 ); B = vec3( 0, 0, - s ); }
  else if ( ar < an.y + an.z ) { float s = gn.z < 0.0 ? - 1.0 : 1.0; uv = vec2( vMP.x * s, vMP.y ); dx = vec2( px.x * s, px.y ); dy = vec2( py.x * s, py.y ); T = vec3( s, 0, 0 ); B = vec3( 0, 1, 0 ); }
  else { float s = gn.x < 0.0 ? - 1.0 : 1.0; uv = vec2( - vMP.z * s, vMP.y ); dx = vec2( - px.z * s, px.y ); dy = vec2( - py.z * s, py.y ); T = vec3( 0, 0, - s ); B = vec3( 0, 1, 0 ); }
  #ifdef ROT
  uv = vec2( uv.y, - uv.x ); dx = vec2( dx.y, - dx.x ); dy = vec2( dy.y, - dy.x ); vec3 T0 = T; T = B; B = - T0;
  #endif
  // half-size footprint: the renderer averages many sub-pixel positions, so the texture may stay crisp
  uv /= uPbr.x; dx *= 0.55 / uPbr.x; dy *= 0.55 / uPbr.x;
  #ifdef BOMB
  float kb = n3( vec3( uv * 0.45, 3.7 ) ) * 8.0, ib = floor( kb ) + step( rnd1( 12.0 ), smoothstep( 0.2, 0.8, fract( kb ) ) ); uv += fract( vec2( ib * 0.3711, ib * 0.7353 ) );
  #endif
  vec3 tc = textureGrad( tC, uv, dx, dy ).rgb, tn = textureGrad( tN, uv, dx, dy ).xyz * 2.0 - 1.0, tm = textureGrad( tM, uv, dx, dy ).rgb;
  float hi = max( tc.r, max( tc.g, tc.b ) ), paint = 1.0;
  #ifdef PAINT
  paint = 1.0 - smoothstep( 0.34, 0.62, ( hi - min( tc.r, min( tc.g, tc.b ) ) ) / max( hi, 1e-3 ) );
  tc = mix( tc * vec3( 0.52, 0.44, 0.40 ), uTint * clamp( tc.g * 2.4, 0.35, 1.6 ), paint );
  #else
  tc *= uTint;
  #endif
  float n1 = n3( vMP * 0.37 + 5.0 ), n2 = n3( vMP * 1.9 );
  tc *= mix( 1.0, 0.62 + 0.52 * n1 + 0.24 * n2, uPb2.z );
  float rough = clamp( tm.g * uPbr.y * mix( 1.0, 0.8 + 0.4 * n2, uPb2.z ), 0.05, 1.0 ), metal = uPbr.z * mix( 0.35, 1.0, paint );
  float gr = uGrime.x * ( 1.0 - smoothstep( 0.0, uGrime.z, vWPos.y - uGrime.y + 0.25 * uGrime.z * ( n2 - 0.5 ) ) ); tc *= mix( vec3( 1.0 ), vec3( 0.30, 0.26, 0.22 ), gr * 0.85 ); rough = mix( rough, 0.92, gr * 0.7 );
  float bump = uPbr.w;
  #ifdef WET
  float up = smoothstep( 0.75, 0.97, gn.y ), hg = tm.b * 0.42 + n3( vec3( vWPos.xz * 0.62, 1.0 ) ) * 0.42 + n3( vec3( vWPos.xz * 2.3, 4.0 ) ) * 0.16;
  float pud = up * smoothstep( uPb2.x + 0.018, uPb2.x - 0.018, hg ), damp = max( smoothstep( uPb2.x + 0.40, uPb2.x + 0.02, hg ), pud ) * mix( 0.45, 1.0, up );
  tc *= mix( 1.0, 0.42, damp ); rough = mix( rough, 0.24, damp * 0.9 ); rough = mix( rough, 0.05, pud ); bump *= ( 1.0 - 0.45 * damp ) * ( 1.0 - 0.97 * pud );
  #endif
  diffuseColor.rgb *= tc * mix( 1.0, tm.r, 0.75 ); roughnessFactor = rough; metalnessFactor = metal; mEnv = uPb2.y * tm.r;
  normal = normalize( normal + ( normalize( vTV * T ) * tn.x + normalize( vTV * B ) * tn.y ) * bump );
  #ifdef WET
  vec2 rg = uRain > 0.0 && pud > 0.01 ? rings( vWPos.xz ) * pud : vec2( 0.0 ); normal = normalize( normal + mat3( viewMatrix ) * vec3( rg.x, 0.0, rg.y ) * 0.16 );
  if ( uMirOn > 0.0 && up > 0.5 ) {
    vec3 V = normalize( vWPos - cameraPosition ), Nw = normalize( ( vec4( normal, 0.0 ) * viewMatrix ).xyz );
    float a = rnd1( 13.0 ) * 6.2832, q = rnd1( 14.0 ), al = rough * rough, tq = al * sqrt( q / max( 1.0 - q, 0.02 ) ); Nw = normalize( Nw + vec3( cos( a ), 0.0, sin( a ) ) * min( tq, 0.9 ) );
    vec3 Rf = reflect( V, Nw ); Rf.y = abs( Rf.y ); vec4 mq = uMirM * vec4( vWPos + Rf * 8.0, 1.0 ); vec2 mu = mq.xy / mq.w;
    mMirC = min( texture2D( tMirror, clamp( mu, 0.002, 0.998 ) ).rgb, vec3( 24.0 ) ); mMir = up * damp;
  }
  #endif
}
`;
const cache = new Map<string, THREE.MeshStandardMaterial>();
export const pbr = (tex: TexName, o: Pbr = {}): THREE.MeshStandardMaterial => {
  const key = tex + JSON.stringify(o), hit = cache.get(key); if (hit) return hit;
  const m = new THREE.MeshStandardMaterial({ side: o.side ?? THREE.FrontSide, emissive: o.emissive ?? "#000000", emissiveIntensity: o.glow ?? 0 });
  m.defines = { ...m.defines, ...(o.local ? { LOCAL_MAP: "" } : {}), ...(o.rot ? { ROT: "" } : {}), ...(BOMB.includes(tex) ? { BOMB: "" } : {}), ...(tex === "iron" ? { PAINT: "" } : {}), ...(o.wet ? { WET: "" } : {}) };
  const c = new THREE.Color(o.tint ?? "#ffffff");
  const own = {
    tC: { value: TEX[tex].c }, tN: { value: TEX[tex].n }, tM: { value: TEX[tex].m }, uTint: { value: new THREE.Vector3(c.r, c.g, c.b) }, uGrime: { value: new THREE.Vector3(...(o.grime ?? [0, 0, 1])) },
    uPbr: { value: new THREE.Vector4(o.tile ?? TILE[tex], o.rough ?? 1, o.metal ?? 0, o.bump ?? 1) }, uPb2: { value: new THREE.Vector4(0.26 + 0.36 * (o.wet ?? 0), o.env ?? 1, o.macro ?? 0.7, o.lit ?? 1) },
  };
  m.onBeforeCompile = (s) => {
    Object.assign(s.uniforms, own, { uSamp: U.uSamp, uFill: U.uFill, uTime: U.uTime, uRain: U.uRain, tMirror: U.tMirror, uMirM: U.uMirM, uMirOn: U.uMirOn });
    s.vertexShader = s.vertexShader.replace("#include <common>", "#include <common>\nvarying vec3 vMP, vMN, vWPos; flat varying mat3 vTV;").replace("#include <project_vertex>", `#include <project_vertex>
      vec4 cw = vec4( transformed, 1.0 ); vec3 cn = objectNormal;
      #ifdef USE_INSTANCING
      cw = instanceMatrix * cw; cn = normalize( mat3( instanceMatrix ) * cn );
      #endif
      vWPos = ( modelMatrix * cw ).xyz;
      #ifdef LOCAL_MAP
      vMP = cw.xyz; vMN = cn; vTV = mat3( modelViewMatrix );
      #else
      vMP = vWPos; vMN = mat3( modelMatrix ) * cn; vTV = mat3( viewMatrix );
      #endif`);
    s.fragmentShader = patchIBL(s.fragmentShader.replace("#include <common>", "#include <common>\n" + PARS).replace("#include <normal_fragment_maps>", BODY), "uFill", "mEnv")
      .replace("/*mirror*/", "radiance = mix( radiance, mMirC, mMir );").replace("#include <lights_fragment_end>", "#include <lights_fragment_end>\nreflectedLight.directDiffuse *= uPb2.w; reflectedLight.directSpecular *= uPb2.w;");
  };
  cache.set(key, m); return m;
};
/** the sky already lights the scene as a shadowed lamp (film.ts), so the unshadowed environment only gives `fill` of it */
export const patchIBL = (frag: string, fill: string, spec: string) => {
  const a = "iblIrradiance += getIBLIrradiance( geometryNormal );", b = "radiance += iblRadiance;", ch = THREE.ShaderChunk.lights_fragment_maps;
  if (!ch.includes(a) || !ch.includes(b)) throw new Error("mat.ts: three changed lights_fragment_maps; re-check the two patch lines");
  return frag.replace("#include <lights_fragment_maps>", ch.replace(a, `iblIrradiance += getIBLIrradiance( geometryNormal ) * ${fill};`).replace(b, `radiance += iblRadiance * ${spec};\n/*mirror*/`));
};
const plain = new Map<string, THREE.Material>();
/** something that shines: lamp glass, lit window, ember. I well above 1 blooms */
export const glow = (col: string, I: number, side: THREE.Side = THREE.FrontSide) => {
  const k = `g${col}${I}${side}`, h = plain.get(k); if (h) return h as THREE.MeshBasicMaterial;
  const m = new THREE.MeshBasicMaterial({ color: new THREE.Color(col).multiplyScalar(I), side, toneMapped: false }); plain.set(k, m); return m;
};
/** plain glossy stuff without a texture: glass, brass, enamel. Its colour is even, so keep it for small parts */
export const gloss = (col: string, rough: number, metal = 0, env = 1, lit = 1) => {
  const k = `p${col}${rough}${metal}${env}${lit}`, h = plain.get(k); if (h) return h as THREE.MeshStandardMaterial;
  const m = new THREE.MeshStandardMaterial({ color: col, roughness: rough, metalness: metal });
  m.onBeforeCompile = (s) => { s.uniforms.uFill = U.uFill; s.uniforms.uEnv1 = { value: env }; s.uniforms.uLit = { value: lit }; s.fragmentShader = patchIBL(s.fragmentShader.replace("#include <common>", "#include <common>\nuniform float uFill, uEnv1, uLit;"), "uFill", "uEnv1").replace("#include <lights_fragment_end>", "#include <lights_fragment_end>\nreflectedLight.directDiffuse *= uLit; reflectedLight.directSpecular *= uLit;"); };
  plain.set(k, m); return m;
};
/** a canvas painted onto a surface: sign boards, posters, clock faces, paper */
export const painted = (w: number, h: number, draw: (g: CanvasRenderingContext2D) => void, o: { rough?: number; glow?: number; alpha?: boolean } = {}) => {
  const c = document.createElement("canvas"); c.width = w; c.height = h; const g = c.getContext("2d")!; draw(g);
  const t = new THREE.CanvasTexture(c); t.colorSpace = THREE.SRGBColorSpace; t.anisotropy = 8;
  const m = new THREE.MeshStandardMaterial({ map: t, roughness: o.rough ?? 0.6, transparent: false, alphaTest: o.alpha ? 0.5 : 0, side: o.alpha ? THREE.DoubleSide : THREE.FrontSide });
  if (o.glow) { m.emissiveMap = t; m.emissive.set("#ffffff"); m.emissiveIntensity = o.glow; }
  m.onBeforeCompile = (s) => { s.uniforms.uFill = U.uFill; s.fragmentShader = patchIBL(s.fragmentShader.replace("#include <common>", "#include <common>\nuniform float uFill;"), "uFill", "1.0"); };
  return m;
};
