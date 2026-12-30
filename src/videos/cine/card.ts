// AN ACTOR IN THE 3D WORLD. The ink drawing of figure.ts stands in the set as a flat card that always faces the lens, yet it
// takes part in everything the world does: real lamps light it (the card is "inflated", so a light from the side or from
// behind draws an edge on it), the world throws shadows on it, it throws its own soft shadow, it is blurred by the lens and
// by its own movement, it fades in fog and stands in the puddles. Its joints are projected with the true perspective of the
// camera, so a planted foot stays planted while the camera flies and a 3D prop (lantern) stays in the drawn hand.
import * as THREE from "three";
import { drawFigure, place, type HeldDraw, type View, type Wear } from "./figure";
import { grip, Human, type Bones, type Score } from "./human";
import { sunDir, U, type Film, type Lamp, type Light, type V3 } from "./film";
import { patchIBL } from "./mat";

const v3 = (a: V3) => new THREE.Vector3(a[0], a[1], a[2]), arr = (a: THREE.Vector3): V3 => [a.x, a.y, a.z], UP = new THREE.Vector3(0, 1, 0), D2 = 180 / Math.PI;
const ROWS = 12, TH = 160;
const cut = (s: string, a: string, b: string) => { if (!s.includes(a)) throw new Error("card.ts: three changed its shader text; re-check: " + a.slice(0, 60)); return s.replace(a, b); };

const cardMaterial = (map: THREE.Texture, soft: THREE.Texture, own: Record<string, { value: unknown }>) => {
  const m = new THREE.MeshStandardMaterial({ map, roughness: 1, metalness: 0, alphaTest: 0.5, side: THREE.DoubleSide });
  m.onBeforeCompile = (s) => {
    Object.assign(s.uniforms, own, { tSoft: { value: soft }, uFill: U.uFill, uSkyC: U.uSkyC, uMirP: U.uMirP, uShR: U.uShR, uExp: U.uExp });
    // the drawing is laid on the picture plane; light, shadow, fog and depth use the place where the body really is (aT)
    s.vertexShader = s.vertexShader.replace("#include <common>", "#include <common>\nattribute vec3 aT; uniform float uMirP;").replace("#include <begin_vertex>", "vec3 transformed = aT;")
      .replace("#include <project_vertex>", "#include <project_vertex>\nif ( uMirP < 0.5 ) { vec4 cq = projectionMatrix * viewMatrix * vec4( position, 1.0 ); gl_Position = vec4( cq.xy, gl_Position.z / gl_Position.w * cq.w, cq.w ); }");
    const C = THREE.ShaderChunk; let L = C.lights_fragment_begin, R = C.lights_physical_pars_fragment;
    // the card ignores blockers as close as its own body can be along the ray (longer for a lamp overhead): no shadow of itself
    L = cut(L, "directionalLightShadow.shadowBias,", "directionalLightShadow.shadowBias - ownLen( directLight.direction ) / ( 6.0 * uShR ),"); L = cut(L, "vSpotLightCoord[ i ] ) : 1.0;", "ownSpot( vSpotLightCoord[ i ], ownLen( directLight.direction ) ) ) : 1.0;"); L = cut(L, "vPointShadowCoord[ i ], pointLightShadow.shadowCameraNear", "ownPoint( vPointShadowCoord[ i ], ownLen( directLight.direction ) ), pointLightShadow.shadowCameraNear");
    // light wraps a little round the body, as it does on skin and cloth
    R = cut(R, "float dotNL = saturate( dot( geometryNormal, directLight.direction ) );", "float dotNL = saturate( ( dot( geometryNormal, directLight.direction ) + 0.35 ) / 1.35 );");
    let f = s.fragmentShader.replace("#include <common>", `#include <common>
      uniform sampler2D tSoft; uniform vec4 uSoft; uniform vec3 uCR, uCU, uCT, uSkyC; uniform float uFill, uShR, uPop, uGloss, uExp;
      float ownLen( vec3 d ) { float s = clamp( dot( d, viewMatrix[ 1 ].xyz ), 0.0, 0.96 ); return 0.5 / sqrt( 1.0 - s * s ); }
      vec4 ownSpot( vec4 c, float o ) { float z = c.z / c.w, d = 0.06 / max( 1.0 - z, 1e-5 ); c.z = ( 1.0 - 0.06 / max( d - o, 0.08 ) ) * c.w; return c; }
      vec4 ownPoint( vec4 c, float o ) { c.xyz *= 1.0 - min( o / max( length( c.xyz ), 1e-3 ), 0.9 ); return c; }`)
      .replace("#include <normal_fragment_maps>", `vec2 e = uSoft.xy, gr = 3.0 * vec2( texture2D( tSoft, vMapUv - vec2( e.x, 0.0 ) ).a - texture2D( tSoft, vMapUv + vec2( e.x, 0.0 ) ).a, texture2D( tSoft, vMapUv - vec2( 0.0, e.y ) ).a - texture2D( tSoft, vMapUv + vec2( 0.0, e.y ) ).a );
        normal = normalize( mat3( viewMatrix ) * ( uCR * gr.x * 0.95 + uCU * ( gr.y * 0.95 + 0.16 ) + uCT ) );
        diffuseColor.rgb *= mix( 0.25, 1.0, smoothstep( 0.012, 0.05, dot( diffuseColor.rgb, vec3( 0.3, 0.6, 0.1 ) ) ) ); // ink stays ink in any light
        totalEmissiveRadiance += diffuseColor.rgb * uPop * ( uSkyC + 0.02 );`)
      .replace("#include <lights_physical_pars_fragment>", R).replace("#include <lights_fragment_begin>", L);
    f = cut(f, "vec3 totalSpecular = reflectedLight.directSpecular + reflectedLight.indirectSpecular;", "vec3 totalSpecular = ( reflectedLight.directSpecular + reflectedLight.indirectSpecular ) * uGloss;");
    // next to a lamp the figure holds its own colour and never burns out
    f = cut(f, "vec3 totalDiffuse = reflectedLight.directDiffuse + reflectedLight.indirectDiffuse;", `vec3 cA = max( diffuseColor.rgb, vec3( 1e-3 ) ), cE = ( reflectedLight.directDiffuse + reflectedLight.indirectDiffuse ) / cA; float cL = dot( cE, vec3( 0.3, 0.6, 0.1 ) ), cY = cL * uExp;
      vec3 totalDiffuse = cA * mix( cE, vec3( cL ), 0.3 ) * ( cY < 0.5 ? 1.0 : ( 0.5 + ( cY - 0.5 ) / ( 0.5 + cY ) ) / cY );`);
    s.fragmentShader = patchIBL(f, "uFill", "uGloss");
  };
  return m;
};

// willReadFrequently keeps the drawing in main memory. Without it Chrome draws on the graphics card, reads it back and uploads it again: 100 ms a redraw instead of a few
const sheet = (w: number, h: number) => { const c = document.createElement("canvas"); c.width = w; c.height = h; const t = new THREE.CanvasTexture(c); t.colorSpace = THREE.SRGBColorSpace; t.generateMipmaps = false; t.minFilter = t.magFilter = THREE.LinearFilter; t.premultiplyAlpha = false; return { c, g: c.getContext("2d", { willReadFrequently: true })!, t }; };
/** a canvas that fits: the whole of it is uploaded at every redraw, so after a close-up it must shrink again. A texture is made anew when its size changes */
const fit = (s: ReturnType<typeof sheet>, w: number, h: number) => { const W = Math.ceil(w / 128) * 128, H = Math.ceil(h / 128) * 128, { width: a, height: b } = s.c; if (W > a || H > b || W * H < 0.5 * a * b) { s.c.width = W; s.c.height = H; s.t.dispose(); } };

export type Pose = {
  /** what must be sharp: by default the part of the body nearest to the middle of the picture; a hand for an insert */
  sharp?: "L" | "R" | "head";
  /** metres the card is moved toward the lens in the depth test (sitting on a chair, reaching over a table) */
  near?: number;
  /** self-light, only to keep a face readable in deep night (0..0.4) */
  pop?: number;
  /** wet clothes and skin 0..1 */
  gloss?: number;
  hide?: boolean;
};
export class Actor {
  human: Human; group = new THREE.Group(); b!: Bones;
  private mesh: THREE.Mesh; private pos: THREE.BufferAttribute; private tru: THREE.BufferAttribute; private uv: THREE.BufferAttribute; private pic = sheet(256, 256); private soft = sheet(64, 64); private sil = sheet(384, 384);
  private own = { uSoft: { value: new THREE.Vector4() }, uCR: { value: new THREE.Vector3() }, uCU: { value: new THREE.Vector3() }, uCT: { value: new THREE.Vector3() }, uPop: { value: 0 }, uGloss: { value: 0 } };
  private last: { P: number[]; yaw: number; h: number; win: [number, number, number, number]; S: number } | null = null; private lastS: number[] | null = null; private thr = 2; private shRight = new THREE.Vector3(1, 0, 0);
  constructor(private film: Film, public wear: Wear, score: Score, private held: (t: number, b: Bones) => HeldDraw[] = () => []) {
    this.human = new Human(score); const g = new THREE.BufferGeometry(), n = (ROWS + 1) * 2, idx: number[] = [], at = (k: string, s: number) => { const a = new THREE.BufferAttribute(new Float32Array(n * s), s); a.setUsage(THREE.DynamicDrawUsage); g.setAttribute(k, a); return a; };
    this.pos = at("position", 3); this.tru = at("aT", 3); this.uv = at("uv", 2); at("normal", 3).array.fill(0.577); for (let i = 0; i < ROWS; i++) idx.push(i * 2, i * 2 + 1, i * 2 + 2, i * 2 + 2, i * 2 + 1, i * 2 + 3); g.setIndex(idx);
    this.mesh = new THREE.Mesh(g, cardMaterial(this.pic.t, this.soft.t, this.own)); this.mesh.frustumCulled = false; this.mesh.receiveShadow = true; this.mesh.castShadow = false;
    // the caster: a silhouette that turns toward every light just before that light looks at it
    const k = this.human.k, W = 384 / TH, sg = new THREE.PlaneGeometry(W * k, W * k).translate(0, (W / 2 - 0.1) * k, 0), sh = new THREE.Mesh(sg, new THREE.MeshBasicMaterial({ map: this.sil.t, alphaTest: 0.5, side: THREE.DoubleSide, colorWrite: false, depthWrite: false }));
    sh.frustumCulled = false; sh.castShadow = true; const M = new THREE.Matrix4();
    sh.onBeforeShadow = (_r, o, _c, sc) => {
      const e = sc.matrixWorld.elements, d = (sc as THREE.PerspectiveCamera).isPerspectiveCamera ? new THREE.Vector3(e[12], e[13] - 0.8 * k, e[14]).sub(v3(this.b.root)).normalize() : new THREE.Vector3(e[8], e[9], e[10]);
      const n2 = new THREE.Vector3(d.x, 0, d.z); if (n2.lengthSq() < 1e-6) n2.set(0, 0, 1); n2.normalize(); const x = UP.clone().cross(n2); if (x.dot(this.shRight) < 0) { x.negate(); }
      const t = Math.min(0.44, Math.max(0, Math.asin(Math.min(1, d.y)) - 0.7) * 0.6), y = UP.clone().multiplyScalar(Math.cos(t)).addScaledVector(n2, -Math.sin(t)), z = x.clone().cross(y);
      M.makeBasis(x, y, z).setPosition(...this.b.root); o.modelViewMatrix.multiplyMatrices(sc.matrixWorldInverse, M);
    };
    this.group.add(this.mesh, sh); this.group.matrixAutoUpdate = false;
  }
  /** the grip of a hand (0 left, 1 right) and the mouth, in the world: for 3D props, breath, light */
  hand(i: 0 | 1): V3 { return grip(this.b, i); }
  mouth(): V3 { const b = this.b, a = b.headYaw / D2; return [b.neck[0] + Math.sin(a) * 0.17 * b.k, b.neck[1] + 0.1 * b.k, b.neck[2] + Math.cos(a) * 0.17 * b.k]; }
  /** pose the actor for the moment t: call it from Shot.update, after the camera is set, before props that hang on a hand */
  update(t: number, L: Light, lamps: Lamp[], o: Pose = {}) {
    const f = this.film, E = f.eye, first = f.first, b = (this.b = this.human.at(t)), k = b.k, root = v3(b.root); this.mesh.visible = !o.hide; this.own.uPop.value = o.pop ?? 0; this.own.uGloss.value = o.gloss ?? 0;
    // the picture plane goes through the part of the body in the middle of the frame
    let A: THREE.Vector3; const eb = E.p.clone().sub(root), bb = E.f.y, h0 = (eb.y - bb * E.f.dot(eb)) / Math.max(1 - bb * bb, 0.02);
    if (first || !this.last) this.last = { P: [], yaw: 0, h: Math.max(0.25 * k, Math.min(1.32 * k, h0)), win: [0, 0, 0, 0], S: 1 };
    if (o.sharp === "L" || o.sharp === "R") A = v3(this.hand(o.sharp === "L" ? 0 : 1)); else if (o.sharp === "head") A = v3(b.neck).add(new THREE.Vector3(0, 0.2 * k, 0)); else A = root.clone().addScaledVector(UP, this.last.h);
    const T = E.p.clone().sub(A), D = T.length(); T.divideScalar(D); let R = UP.clone().cross(T); if (R.lengthSq() < 1e-3) R = E.r.clone(); R.normalize(); const Q = T.clone().cross(R), az = Math.atan2(T.x, T.z) * D2;
    const V: View = { right: arr(R), up: arr(Q), toward: arr(T), az, pitch: Math.asin(T.y) * D2, eye: arr(E.p), D }; this.shRight.copy(R);
    // has the drawing moved on the screen since it was made?
    const P1 = place(V, b, 1, 0, 0), J: V3[] = [b.pelvis, b.chest, b.neck, ...b.sh, ...b.el, ...b.ha, ...b.kn, ...b.an, ...b.toe], hd: V3 = [b.neck[0] + b.headUp[0] * 0.2 * k, b.neck[1] + b.headUp[1] * 0.2 * k, b.neck[2] + b.headUp[2] * 0.2 * k], pts = [...J, hd].flatMap((q) => { const r = P1(q); return [r[0], r[1]]; });
    const zA = Math.max(0.05, A.clone().sub(E.p).dot(E.f)), ppm = f.H / 2 / (E.th * zA), blur = ((E.ap * Math.abs(zA - E.focus)) / (zA * E.focus * E.th)) * (f.H / 2), // radius of the lens blur here, pixels
      moved = (a: number[], q: number[], s: number) => (a.length ? Math.max(...a.map((x, i) => Math.abs(x - q[i]))) * s : 1e9);
    if (first) { const e = this.human.at(t + f.open), r = place(V, e, 1, 0, 0), q = [e.neck, ...e.ha, ...e.toe].flatMap((z) => { const y = r(z); return [y[0], y[1]]; }), q0 = [b.neck, ...b.ha, ...b.toe].flatMap((z) => { const y = P1(z); return [y[0], y[1]]; }); this.thr = Math.max(1.6, moved(q0, q, ppm) / 7, blur / 5, f.sweep / 12); }
    if (this.mesh.visible && (first || moved(this.last.P, pts, ppm) > this.thr || Math.abs(this.last.yaw - b.headYaw) > 4)) {
      // the window of the drawing: the body, cut to what the lens can see
      let u0 = 1e9, u1 = -1e9, w0 = 1e9, w1 = -1e9; const inc = (q: V3, r: number) => { const z = P1(q), e = r * k * z[3]; u0 = Math.min(u0, z[0] - e); u1 = Math.max(u1, z[0] + e); w0 = Math.min(w0, -z[1] - e); w1 = Math.max(w1, -z[1] + e); };
      J.forEach((q) => inc(q, 0.13)); b.ha.forEach((q) => inc(q, 0.24)); inc(hd, 0.42);
      let c0 = 1e9, c1 = -1e9, d0 = 1e9, d1 = -1e9, open = false; for (const [x, y] of [[-1, -1], [1, -1], [1, 1], [-1, 1]]) { const d = E.f.clone().addScaledVector(E.r, x * 1.05 * E.th * E.asp).addScaledVector(E.u, y * 1.05 * E.th), q = d.dot(T); if (q > -0.05) { open = true; break; } d.multiplyScalar(-D / q).add(E.p).sub(A); const a = d.dot(R), c = d.dot(Q); c0 = Math.min(c0, a); c1 = Math.max(c1, a); d0 = Math.min(d0, c); d1 = Math.max(d1, c); }
      if (!open) { const e = 0.14 * k + f.sweep / ppm; u0 = Math.max(u0, c0 - e); u1 = Math.min(u1, c1 + e); w0 = Math.max(w0, d0 - e); w1 = Math.min(w1, d1 + e); }
      if (u1 <= u0 || w1 <= w0) { this.mesh.visible = false; this.last.P = pts; } else {
        const S = Math.min(ppm * Math.min(1.2, Math.max(0.25, 5 / blur)), 2040 / (u1 - u0), 2550 / (w1 - w0)), cw = Math.ceil((u1 - u0) * S) + 4, ch = Math.ceil((w1 - w0) * S) + 4, pc = this.pic; fit(pc, cw, ch); this.last = { P: pts, yaw: b.headYaw, h: this.last.h, win: [u0, u1, w0, w1], S };
        const g = pc.g; g.setTransform(1, 0, 0, 1, 0, 0); g.clearRect(0, 0, pc.c.width, pc.c.height); g.save(); drawFigure(g, S, 2 - u0 * S, 2 + w1 * S, this.wear, b, V, this.ink(L, lamps, b, R, Q), this.held(t, b)); g.restore(); pc.t.needsUpdate = true;
        const sf = this.soft, q = Math.min(1, 40 / S); fit(sf, pc.c.width * q, pc.c.height * q); sf.g.clearRect(0, 0, sf.c.width, sf.c.height); sf.g.imageSmoothingQuality = "high"; sf.g.filter = `blur(${(0.085 * k * S * sf.c.width) / pc.c.width}px)`; sf.g.drawImage(pc.c, 0, 0, sf.c.width, sf.c.height); sf.g.filter = "none"; sf.t.needsUpdate = true; this.own.uSoft.value.set((0.04 * k * S) / pc.c.width, (0.04 * k * S) / pc.c.height, 0, 0);
      }
    }
    // the card: on the picture plane for the drawing; upright through the body, then flat on the floor, for light and depth
    const [u0, u1, w0, w1] = this.last.win, S = this.last.S, n = new THREE.Vector3(T.x, 0, T.z).normalize(), base = root.clone().addScaledVector(n, o.near ?? 0.1), fy = b.root[1], bd = base.clone().sub(E.p).dot(n), foot = base.clone().sub(E.p), fz = -foot.dot(T), g0 = Math.max(w0, Math.min(w1, (foot.dot(Q) * D) / fz)), m = g0 > w0 + 1e-4 ? 3 : 0;
    for (let i = 0; i <= ROWS; i++) { const y = i < m ? w0 + ((g0 - w0) * i) / m : (m ? g0 : w0) + ((w1 - (m ? g0 : w0)) * (i - m)) / (ROWS - m);
      for (const [j, x] of [u0, u1].entries()) { const p = A.clone().addScaledVector(R, x).addScaledVector(Q, y), d = p.clone().sub(E.p), dn = d.dot(n); let s = dn < -1e-3 ? bd / dn : 1; const ty = E.p.y + d.y * s; if (ty < fy + 0.012 && E.p.y > fy + 0.05 && d.y < 0) s = Math.min(s, (fy + 0.012 - E.p.y) / d.y); s = Math.max(s, 0.3); const c = i * 2 + j; this.pos.setXYZ(c, p.x, p.y, p.z); this.tru.setXYZ(c, E.p.x + d.x * s, E.p.y + d.y * s, E.p.z + d.z * s); this.uv.setXY(c, ((x - u0) * S + 2) / this.pic.c.width, 1 - ((w1 - y) * S + 2) / this.pic.c.height); } }
    this.pos.needsUpdate = this.tru.needsUpdate = this.uv.needsUpdate = true; this.own.uCR.value.copy(R); this.own.uCU.value.copy(Q); this.own.uCT.value.copy(T);
    // the shadow drawing, upright and small
    const a = az / D2, vs: View = { right: [Math.cos(a), 0, -Math.sin(a)], up: [0, 1, 0], toward: [Math.sin(a), 0, Math.cos(a)], az, pitch: 0 }, ps = place(vs, b, 1, 0, 0), sp = J.flatMap((q) => { const r = ps(q); return [r[0], r[1]]; });
    if (first || moved(this.lastS ?? [], sp, TH / k) > 2.5) { this.lastS = sp; const g = this.sil.g; g.setTransform(1, 0, 0, 1, 0, 0); g.clearRect(0, 0, 384, 384); g.save(); drawFigure(g, TH / k, 192, 384 - 0.1 * TH, this.wear, b, vs, 0, this.held(t, b)); g.restore(); this.sil.t.needsUpdate = true; }
  }
  /** direction of the key light on the screen, for the drawn half-tone */
  private ink(L: Light, lamps: Lamp[], b: Bones, R: THREE.Vector3, Q: THREE.Vector3): number {
    const lum = (h: string) => { const c = new THREE.Color(h); return 0.3 * c.r + 0.6 * c.g + 0.1 * c.b; }, s = sunDir(L).multiplyScalar(L.sun.I * lum(L.sun.col)), c = v3(b.chest);
    for (const l of lamps) { if (l.I <= 0) continue; const d = v3(l.at).sub(c), r2 = d.lengthSq() + 0.15; d.normalize(); let w = (l.I * lum(l.col)) / r2; if (l.cone) { const q = v3(l.cone.to).sub(v3(l.at)).normalize().dot(d) * -1; w *= THREE.MathUtils.smoothstep(q, Math.cos((l.cone.ang * Math.PI) / 360), Math.cos((l.cone.ang * Math.PI) / 520)); } s.addScaledVector(d, w); }
    s.addScaledVector(UP, 0.12 * s.length() + 1e-4); return Math.atan2(-s.dot(Q), s.dot(R));
  }
}
