// AIR: things that float in it. Smoke, steam and breath (Puffs) and rain, dust, embers, snow (Drops). They are drawn after
// the fog on layer 1 and are lit by the scene's own lamps and sun, so rain shows only where there is light to catch it.
// All of it is a pure function of time: particle i is born at a fixed moment and its place follows from its age.
import * as THREE from "three";
import { U } from "./film";
import type { V3 } from "./film";
import { TEX } from "./mat";
import { rng } from "./kit";

/** fog between two points and the light of all lamps at a point (shared by everything on layer 1) */
export const AIR = /* glsl */ `
uniform vec4 uFogP; uniform vec3 uFogC, uSunD, uSunC, uSkyC; uniform vec4 uLP[ 8 ]; uniform vec3 uLC[ 8 ]; uniform int uNL; uniform vec4 uBeamP, uBeamD; uniform vec3 uBeamC; uniform float uBeamOn, uSamp, uTime, uExp; uniform sampler2D tFog;
float airT( vec3 a, vec3 b ) { vec3 y = exp( - max( vec3( a.y, ( a.y + b.y ) * 0.5, b.y ) - uFogP.y, 0.0 ) / uFogP.z ); return exp( - uFogP.x * distance( a, b ) * ( y.x + 4.0 * y.y + y.z ) / 6.0 ); }
vec3 beamAt( vec3 p, vec3 v ) { if ( uBeamOn < 0.5 ) return vec3( 0.0 ); vec3 b = p - uBeamP.xyz; float r = length( b ); b /= r; float mu = max( dot( b, - v ), 0.0 ); return uBeamC * smoothstep( uBeamP.w, uBeamD.w, dot( b, uBeamD.xyz ) ) / ( r * r + 0.5 ) * ( 0.5 + 6.0 * pow( mu, 6.0 ) ); }
`;
/** the glow of the lamps in the fog that lies nearer than d metres on this pixel's ray: what the fog pass drew without the even
 *  haze, times the share of the 1 / r^2 glow in front. Without it smoke behind a lamp is a black hole in the glow. */
const GLOW = /* glsl */ `
vec3 glowBefore( vec3 v, float d ) { vec4 F = texelFetch( tFog, ivec2( gl_FragCoord.xy ), 0 ); float near = 0.0, all = 1e-6;
  for ( int i = 0; i < 8; i ++ ) { if ( i >= uNL ) break; vec3 q = cameraPosition - uLP[ i ].xyz; float b = dot( q, v ), h = sqrt( max( dot( q, q ) - b * b, 1e-3 ) + 0.004 ), g = dot( uLC[ i ], vec3( 0.3, 0.6, 0.1 ) ) * uLP[ i ].w / h, a = atan( b / h ); near += g * ( atan( ( d + b ) / h ) - a ); all += g * ( 1.5708 - a ); }
  return max( F.rgb - uFogC * ( 1.0 - F.a ), 0.0 ) * min( near / all, 1.0 ); }
`;
const uni = () => ({ uFogP: U.uFogP, uFogC: U.uFogC, uSunD: U.uSunD, uSunC: U.uSunC, uSkyC: U.uSkyC, uLP: U.uLP, uLC: U.uLC, uNL: U.uNL, uBeamP: U.uBeamP, uBeamD: U.uBeamD, uBeamC: U.uBeamC, uBeamOn: U.uBeamOn, uSamp: U.uSamp, uTime: U.uTime, uExp: U.uExp, tFog: U.tFog });
const quad = (n: number) => {
  const g = new THREE.InstancedBufferGeometry(); g.setAttribute("position", new THREE.BufferAttribute(new Float32Array([-1, -1, 0, 1, -1, 0, 1, 1, 0, -1, 1, 0]), 3)); g.setIndex([0, 1, 2, 0, 2, 3]);
  const a = (k: string, s: number) => { const b = new THREE.InstancedBufferAttribute(new Float32Array(n * s), s); b.setUsage(THREE.DynamicDrawUsage); g.setAttribute(k, b); return b; };
  return { g, a };
};
const over = { transparent: true, depthWrite: false, blending: THREE.CustomBlending, blendSrc: THREE.OneFactor, blendDst: THREE.OneMinusSrcAlphaFactor, blendEquation: THREE.AddEquation, toneMapped: false } as const;

/** a = opacity 0..1, r = radius, k = which of the 4 painted puffs, w = whiteness (steam 0.9, coal smoke 0.12) */
export type Puff = { p: V3; r: number; a: number; rot: number; k: number; w: number };
export class Puffs {
  mesh: THREE.Mesh; private A; private B; private g: THREE.InstancedBufferGeometry;
  constructor(public max = 260) {
    const { g, a } = quad(max); this.g = g; this.A = a("aP", 4); this.B = a("aQ", 4);
    this.mesh = new THREE.Mesh(g, new THREE.ShaderMaterial({ ...over, uniforms: { ...uni(), tP: { value: TEX.puff.c } }, vertexShader: `attribute vec4 aP, aQ; varying vec2 vUv, vR; varying vec4 vQ; varying vec3 vW; uniform float uSamp;
      void main() { vec3 v = normalize( aP.xyz - cameraPosition ); vec3 c = aP.xyz + v * aP.w * 1.3 * ( fract( uSamp * 0.61803 + aQ.y * 3.7 ) - 0.5 ); vec4 m = viewMatrix * vec4( c, 1.0 ); float s = sin( aQ.y ), k = cos( aQ.y ); vR = vec2( s, k );
        m.xy += mat2( k, s, - s, k ) * position.xy * aP.w; gl_Position = projectionMatrix * m; vUv = position.xy * 0.5 + 0.5; vUv = ( vUv * 0.98 + 0.01 + vec2( mod( aQ.z, 2.0 ), floor( aQ.z * 0.5 ) ) ) * 0.5; vQ = aQ; vW = c; }`,
      fragmentShader: `varying vec2 vUv, vR; varying vec4 vQ; varying vec3 vW; uniform sampler2D tP; ${AIR}${GLOW}
      void main() { vec4 t = texture2D( tP, vUv ); vec2 n2 = t.xy * 2.0 - 1.0; n2 = mat2( vR.y, vR.x, - vR.x, vR.y ) * n2; vec3 nv = vec3( n2, sqrt( max( 1.0 - dot( n2, n2 ), 0.0 ) ) ), n = normalize( ( vec4( nv, 0.0 ) * viewMatrix ).xyz ), v = normalize( vW - cameraPosition );
        float a = t.a * vQ.x, thin = 1.0 - t.b * 0.7; vec3 L = uSkyC * ( 0.65 + 0.35 * n.y );
        L += uSunC * ( 0.28 * clamp( dot( n, uSunD ) * 0.6 + 0.4, 0.0, 1.0 ) + 0.5 * thin * pow( max( dot( v, uSunD ), 0.0 ), 5.0 ) );
        for ( int i = 0; i < 8; i ++ ) { if ( i >= uNL ) break; vec3 d = uLP[ i ].xyz - vW; float r2 = dot( d, d ) + 0.03; L += uLC[ i ] * 0.24 * clamp( dot( n, d ) / sqrt( r2 ) * 0.5 + 0.5, 0.0, 1.0 ) / r2; }
        L += beamAt( vW, v ) * 0.12; L /= 1.0 + 0.9 * uExp * dot( L, vec3( 0.3, 0.6, 0.1 ) ); a *= smoothstep( 0.3, 1.1, distance( cameraPosition, vW ) ); float T = airT( cameraPosition, vW ); gl_FragColor = vec4( ( L * vQ.w * T + uFogC * ( 1.0 - T ) + glowBefore( v, distance( cameraPosition, vW ) ) ) * a, a ); }` }));
    this.mesh.frustumCulled = false; this.mesh.layers.set(1); this.mesh.renderOrder = 10;
  }
  set(l: Puff[], eye: THREE.Vector3) {
    const d = (q: Puff) => (q.p[0] - eye.x) ** 2 + (q.p[1] - eye.y) ** 2 + (q.p[2] - eye.z) ** 2, s = l.filter((q) => q.a > 0.004).sort((a, b) => d(b) - d(a)).slice(0, this.max);
    s.forEach((q, i) => { this.A.setXYZW(i, q.p[0], q.p[1], q.p[2], q.r); this.B.setXYZW(i, q.a, q.rot, q.k, q.w); }); this.g.instanceCount = s.length; this.A.needsUpdate = this.B.needsUpdate = true;
  }
}
export type Plume = {
  /** where the mouth of the pipe is at time f (frames) */
  at: (f: number) => V3; from?: number; to?: number; rate: number; life: number;
  /** start speed (m/s) and how fast it is braked (1/s) */
  v: V3; drag?: number; rise?: number; wind?: V3; r0: number; grow: number; a: number; w: number; spread?: number; seed?: number;
};
/** smoke, steam or breath as a list of puffs at time f. rate per second, life in seconds */
export const plume = (f: number, P: Plume): Puff[] => {
  const t = f / 30, o: Puff[] = [], i0 = Math.max(Math.ceil((P.from ?? -1e6) / 30 * P.rate), Math.floor((t - P.life) * P.rate)), i1 = Math.min(Math.floor(t * P.rate), Math.floor((P.to ?? 1e6) / 30 * P.rate)), k = P.drag ?? 1.6;
  for (let i = i0; i <= i1; i++) {
    const R = rng((P.seed ?? 1) * 7919 + i * 31), b = i / P.rate, g = t - b; if (g < 0 || g > P.life) continue; const q = P.at(b * 30), x = g / P.life, s = P.spread ?? 0.25, m = (1 - Math.exp(-k * g)) / k, w = P.wind ?? [0, 0, 0], u = (P.rise ?? 0.4) * g;
    const j = (c: number) => (R() - 0.5) * 2 * s * (0.3 + 1.6 * x) * c;
    o.push({ p: [q[0] + P.v[0] * m + w[0] * g + j(P.r0 * 3), q[1] + P.v[1] * m + u + w[1] * g + j(P.r0 * 2), q[2] + P.v[2] * m + w[2] * g + j(P.r0 * 3)], r: (P.r0 + P.grow * Math.sqrt(g)) * (0.75 + 0.5 * R()), a: P.a * Math.min(1, g * 9) * (1 - x) ** 1.4, rot: R() * 6.28 + (R() - 0.5) * g * 0.7, k: Math.floor(R() * 4), w: P.w * (0.85 + 0.3 * R()) });
  }
  return o;
};
/** rain (v = fall speed vector, len = streak), dust in a light shaft, embers, snow: n specks in a box that follows the camera */
export type DropsOpt = { n: number; box: V3; v: V3; len: number; w: number; bright: number; sway?: number; round?: boolean; seed?: number; col?: string };
export class Drops {
  mesh: THREE.Mesh;
  constructor(o: DropsOpt) {
    const { g, a } = quad(o.n), A = a("aP", 4), R = rng(o.seed ?? 3); for (let i = 0; i < o.n; i++) A.setXYZW(i, R(), R(), R(), R()); g.instanceCount = o.n; const c = new THREE.Color(o.col ?? "#dfe8ff");
    this.mesh = new THREE.Mesh(g, new THREE.ShaderMaterial({ ...over, uniforms: { ...uni(), uBox: { value: new THREE.Vector3(...o.box) }, uV: { value: new THREE.Vector3(...o.v) }, uK: { value: new THREE.Vector4(o.len, o.w, o.bright, o.sway ?? 0) }, uC: { value: new THREE.Vector3(c.r, c.g, c.b) }, uFwd: { value: new THREE.Vector3() }, uRound: { value: o.round ? 1 : 0 } },
      vertexShader: `attribute vec4 aP; varying vec2 vUv; varying vec4 vL; uniform vec3 uBox, uV, uFwd, uC; uniform vec4 uK; ${AIR}
      void main() { vec3 b = aP.xyz * uBox + uV * uTime * ( 0.8 + 0.4 * aP.w ); b += uK.w * vec3( sin( uTime * 0.9 + aP.w * 40.0 ), sin( uTime * 0.7 + aP.x * 50.0 ), cos( uTime * 0.8 + aP.y * 60.0 ) ); vec3 o = cameraPosition + uFwd * uBox.z * 0.42; vec3 p = o + mod( b - o, uBox ) - uBox * 0.5;
        vec3 v = p - cameraPosition; float d = length( v ); v /= d; vec3 ax = length( uV ) > 0.5 ? normalize( uV ) : vec3( 0, 1, 0 ), sd = normalize( cross( ax, v ) ); float wd = max( uK.y, d * 0.00055 );
        p += ax * position.y * max( uK.x, wd ) + sd * position.x * wd; gl_Position = projectionMatrix * viewMatrix * vec4( p, 1.0 ); vUv = position.xy;
        vec3 L = uSkyC * 0.5 + uSunC * ( 0.10 + 1.2 * pow( max( dot( v, uSunD ), 0.0 ), 8.0 ) ); for ( int i = 0; i < 8; i ++ ) { if ( i >= uNL ) break; vec3 q = uLP[ i ].xyz - p; float r2 = dot( q, q ) + 0.04; L += uLC[ i ] * ( 0.06 + 0.5 * pow( max( dot( v, q ) / sqrt( r2 ), 0.0 ), 6.0 ) ) / r2; }
        L += beamAt( p, v ) * 0.5; float k = uK.y / wd; vL = vec4( L * uC * uK.z * k * airT( cameraPosition, p ), 0.14 * k * uK.z ) * smoothstep( 0.25, 0.8, d ) * smoothstep( 0.5, 0.40, distance( p, o ) / uBox.z ); }`,
      fragmentShader: `varying vec2 vUv; varying vec4 vL; uniform float uRound; void main() { float a = uRound > 0.5 ? smoothstep( 1.0, 0.2, length( vUv ) ) : ( 1.0 - abs( vUv.x ) ) * smoothstep( 1.0, 0.4, abs( vUv.y ) ); gl_FragColor = vL * a; }` }));
    this.mesh.frustumCulled = false; this.mesh.layers.set(1); this.mesh.renderOrder = 12;
    this.mesh.onBeforeRender = (_r, _s, cam) => { const u = (this.mesh.material as THREE.ShaderMaterial).uniforms; (u.uFwd.value as THREE.Vector3).set(0, 0, -1).applyQuaternion(cam.quaternion); (this.mesh.material as THREE.ShaderMaterial).uniformsNeedUpdate = true; };
  }
}
export const RAIN = (n = 2600, slant = 0.9): DropsOpt => ({ n, box: [14, 9, 14], v: [slant, -8.5, 0.6], len: 0.09, w: 0.0016, bright: 1.1 });
export const DUST = (n = 700): DropsOpt => ({ n, box: [7, 5, 7], v: [0.05, 0.02, 0.03], len: 0, w: 0.0026, bright: 1.0, sway: 0.18, round: true, col: "#fff2dc" });
/** little crowns where drops hit the ground: n specks per second per square metre inside the rectangle, y = ground */
export const splashes = (f: number, x0: number, x1: number, z0: number, z1: number, y: number, n = 5, seed = 9): Puff[] => {
  const t = f / 30, per = n * (x1 - x0) * (z1 - z0), o: Puff[] = []; for (let i = Math.floor((t - 0.16) * per); i <= t * per; i++) { const g = t - i / per; if (g < 0 || g > 0.16) continue; const R = rng(seed + i * 17), x = x0 + R() * (x1 - x0), z = z0 + R() * (z1 - z0), k = g / 0.16; for (let j = 0; j < 3; j++) { const a = R() * 6.28, s = 0.05 * k; o.push({ p: [x + Math.cos(a) * s, y + 0.006 + 0.05 * k * (1 - k) * 3, z + Math.sin(a) * s], r: 0.006, a: 0.7 * (1 - k), rot: 0, k: 0, w: 1.6 }); } } return o;
};
