// The court's LIGHT KIT (owner SETS-COURT): the visible sun shaft that comes through a jali, and the dust in it.
// - JaliBeam: a volumetric beam (an additive box marched in its own unit space, like setsa_kit Shafts) that carries the
//   jali's own pattern: every sample maps back to the opening, reads the jali texture there (blurred), so the beam is a
//   bundle of soft rays, one per hole. Its density fades through the FACE BAND (world height), so a shaft that crosses
//   the standing court never veils a face: it shows above the turbans and below the faces, and the eye joins the two.
// - motes(): dust specks drifting inside a beam (unlit additive fx cards; deterministic in t).
// The real light on the floor and the cushion is the sun through the real opening (shadow map; the cards are kept out
// of it by SetModule.CARD_SHADOWS). Each canvas writes its own uniforms in update() and again in onBeforeRender.
import * as THREE from "three";
import { NOINK } from "../ink";
import { hh } from "../timing";
import type { Stage } from "../cast";
import type { Pen } from "../toon";
import type { V3 } from "./types";

const V = (a: V3) => new THREE.Vector3(...a);

/** an opening the beam starts at: corner o, edge e1 (across), edge e2 (up or along), world units */
export type BeamOpening = { o: V3; e1: V3; e2: V3 };
export type BeamOpts = {
  /** linear HDR colour x strength */
  col: V3; k: number;
  /** the beam stops at this floor height (m) and at most this long (m) */
  floor: number; maxLen: number;
  /** the jali texture and its repeats across the opening (u along e1, v along e2); null = an open window */
  jali?: THREE.Texture | null; rep?: [number, number];
  /** how soft the rays are (texture LOD bias; 0 = sharp holes) */
  blur?: number;
  /** the face band (world y): density x faceK between y1 and y2, eased in over y0..y1 and out over y2..y3 */
  band?: [number, number, number, number]; faceK?: number;
  /** density along the beam: [at the opening, at the floor end] */
  ends?: [number, number];
  /** edge feather (share of the beam's width that fades out on each side; 0.5 = a soft elliptical haze) */
  feather?: number;
  /** how much of the jali's ray pattern shows (0 = an even haze, 1 = every hole a ray) */
  rayK?: number;
};

const VS = /* glsl */ `
varying vec3 vU; varying vec3 vW;
void main() {
  vU = position + 0.5;
  vec4 w = modelMatrix * vec4(position, 1.0);
  vW = w.xyz;
  gl_Position = projectionMatrix * viewMatrix * w;
}`;
const FS = /* glsl */ `
uniform vec3 uCamU; uniform vec3 uCol; uniform float uK; uniform float uFloor; uniform float uTime;
uniform sampler2D uJali; uniform float uHasJali; uniform vec2 uRep; uniform float uBlur;
uniform vec4 uBand; uniform float uFaceK; uniform vec2 uEnds; uniform float uFeather; uniform float uRayK;
varying vec3 vU; varying vec3 vW;
void main() {
  vec3 ro = uCamU, rd = vU - uCamU;
  vec3 inv = 1.0 / (rd + vec3(1e-6));
  vec3 t0 = (vec3(0.0) - ro) * inv, t1 = (vec3(1.0) - ro) * inv;
  vec3 tmn = min(t0, t1), tmx = max(t0, t1);
  float tn = max(max(tmn.x, tmn.y), max(tmn.z, 0.0));
  float tf = min(min(tmx.x, tmx.y), tmx.z);
  float dy = vW.y - cameraPosition.y;
  if (abs(dy) > 1e-5) { float tp = (uFloor - cameraPosition.y) / dy; if (dy < 0.0) tf = min(tf, tp); else tn = max(tn, tp); }
  if (tf <= tn) discard;
  float L = length(vW - cameraPosition) * (tf - tn);
  float acc = 0.0;
  const int N = 28;
  for (int i = 0; i < N; i++) {
    float tt = mix(tn, tf, (float(i) + 0.5) / float(N));
    vec3 p = ro + rd * tt;
    float yw = cameraPosition.y + dy * tt;
    // a feathered haze: soft shoulders on every side and a rounded (elliptical) cross-section
    float ea = smoothstep(0.0, uFeather, p.x) * smoothstep(1.0, 1.0 - uFeather, p.x);
    float eb = smoothstep(0.0, uFeather, p.y) * smoothstep(1.0, 1.0 - uFeather, p.y);
    vec2 q = p.xy * 2.0 - 1.0;
    float round_ = clamp(1.0 - dot(q, q) * 0.5, 0.0, 1.0);
    float es = smoothstep(0.0, 0.05, p.z) * mix(uEnds.x, uEnds.y, p.z);
    float holes = 1.0;
    if (uHasJali > 0.5) holes = mix(1.0, 1.0 - textureLod(uJali, vec2(p.x * uRep.x, p.y * uRep.y), uBlur).a, uRayK);
    float dust = 0.7 + 0.3 * sin(p.x * 23.0 + p.z * 7.0 + uTime * 0.21) * sin(p.y * 17.0 - p.z * 5.0 - uTime * 0.13);
    float band = smoothstep(uBand.x, uBand.y, yw) * (1.0 - smoothstep(uBand.z, uBand.w, yw));
    acc += ea * eb * round_ * es * holes * dust * mix(1.0, uFaceK, band);
  }
  acc *= L / float(N);
  gl_FragColor = vec4(uCol * (uK * acc), 1.0);
}`;

/** a visible sun shaft from one opening; update() aims it along this frame's sun and fades it with `gain` */
export class JaliBeam {
  mesh: THREE.Mesh; mat: THREE.ShaderMaterial; on = false;
  private inv = new THREE.Matrix4(); private key = ""; private v = new THREE.Vector3();
  private cu = new THREE.Vector3(); private col = new THREE.Vector3(); private time = 0;
  constructor(private op: BeamOpening, private o: BeamOpts) {
    const blank = new THREE.DataTexture(new Uint8Array([0, 0, 0, 0]), 1, 1); blank.needsUpdate = true;
    this.mat = new THREE.ShaderMaterial({
      uniforms: {
        uCamU: { value: new THREE.Vector3() }, uCol: { value: new THREE.Vector3(...o.col) }, uK: { value: o.k }, uFloor: { value: o.floor }, uTime: { value: 0 },
        uJali: { value: o.jali ?? blank }, uHasJali: { value: o.jali ? 1 : 0 }, uRep: { value: new THREE.Vector2(...(o.rep ?? [1, 1])) }, uBlur: { value: o.blur ?? 2 },
        uBand: { value: new THREE.Vector4(...(o.band ?? [-10, -9, -8, -7])) }, uFaceK: { value: o.faceK ?? 1 }, uEnds: { value: new THREE.Vector2(...(o.ends ?? [1, 0.35])) },
        uFeather: { value: o.feather ?? 0.12 }, uRayK: { value: o.rayK ?? 1 },
      },
      vertexShader: VS, fragmentShader: FS, transparent: true, depthWrite: false, depthTest: true,
      blending: THREE.AdditiveBlending, fog: false, side: THREE.FrontSide,
    });
    this.mesh = new THREE.Mesh(new THREE.BoxGeometry(1, 1, 1), this.mat);
    this.mesh.matrixAutoUpdate = false; this.mesh.frustumCulled = false; this.mesh.renderOrder = 6; this.mesh.layers.set(NOINK); this.mesh.visible = false;
    // two canvases share this mesh's material only if they share the set instance: they do not (one World per canvas),
    // but write the per-frame values again here anyway (BRIEF §7)
    this.mesh.onBeforeRender = () => this.apply();
  }
  private apply() {
    const u = this.mat.uniforms;
    (u.uCamU.value as THREE.Vector3).copy(this.cu); (u.uCol.value as THREE.Vector3).copy(this.col); u.uTime.value = this.time;
    const inside = this.cu.x > 0 && this.cu.x < 1 && this.cu.y > 0 && this.cu.y < 1 && this.cu.z > 0 && this.cu.z < 1;
    const side = inside ? THREE.BackSide : THREE.FrontSide;
    if (this.mat.side !== side) { this.mat.side = side; this.mat.needsUpdate = true; }
  }
  /** sun = world direction TOWARD the sun; cam = the lens position; gain 0..1 */
  update(sun: THREE.Vector3 | undefined, cam: THREE.Vector3, t: number, gain = 1) {
    if (!sun || sun.y < 0.03 || gain < 0.001) { this.mesh.visible = false; return; }
    const key = `${sun.x.toFixed(4)},${sun.y.toFixed(4)},${sun.z.toFixed(4)}`;
    if (key !== this.key) {
      this.key = key;
      const d = sun.clone().negate().normalize(), { o, e1, e2 } = this.op;
      const n = V(e1).cross(V(e2)).normalize();
      // the beam leaves the opening on the side away from the sun
      this.on = Math.abs(n.dot(d)) > 0.05;
      const top = Math.max(o[1], o[1] + e1[1], o[1] + e2[1], o[1] + e1[1] + e2[1]) - this.o.floor;
      const len = Math.min(this.o.maxLen, (top / Math.max(0.05, -d.y)) * 1.04);
      const M = new THREE.Matrix4().makeBasis(V(e1), V(e2), d.clone().multiplyScalar(len));
      M.setPosition(V(o).addScaledVector(V(e1), 0.5).addScaledVector(V(e2), 0.5).addScaledVector(d, len * 0.5));
      this.mesh.matrix.copy(M); this.mesh.matrixWorldNeedsUpdate = true;
      this.inv.copy(M).invert();
    }
    this.mesh.visible = this.on;
    if (!this.on) return;
    this.cu.copy(cam).applyMatrix4(this.inv).addScalar(0.5);
    this.col.set(this.o.col[0] * gain, this.o.col[1] * gain, this.o.col[2] * gain);
    this.time = t;
    this.apply();
  }
  /** the beam's unit-cube -> world matrix (the box spans -0.5..0.5) */
  box(): THREE.Matrix4 | null { return this.on ? this.mesh.matrix : null; }
}

const drawMote = (p: Pen) => {
  const g = p.g, gr = g.createRadialGradient(32, 32, 0, 32, 32, 30);
  gr.addColorStop(0, "rgba(255,255,255,1)"); gr.addColorStop(0.25, "rgba(255,255,255,0.55)"); gr.addColorStop(1, "rgba(255,255,255,0)");
  g.fillStyle = gr; g.fillRect(0, 0, 64, 64);
};
const mv = new THREE.Vector3();
/** dust motes in a beam box: n specks, each drifting slowly and twinkling as it turns in the light; skipped below
 *  `floor` and inside the face band [y0, y1] (no speck on a face) */
export const motes = (out: Stage, box: THREE.Matrix4 | null, t: number, o: { n: number; seed: number; gain: number; size?: number; floor?: number; band?: [number, number] }) => {
  if (!box || o.gain <= 0.001) return;
  const band = o.band ?? [99, 99];
  for (let i = 0; i < o.n; i++) {
    const u = 0.12 + 0.76 * hh(i, o.seed), v = 0.12 + 0.76 * hh(i, o.seed + 1), w0 = hh(i, o.seed + 2);
    const ph = hh(i, o.seed + 3) * 6.283, sp = 0.6 + 0.8 * hh(i, o.seed + 4);
    // a slow fall along the beam and a lazy sideways sway
    const w = (w0 + t * 0.006 * sp) % 1;
    mv.set(u - 0.5 + 0.04 * Math.sin(t * 0.35 * sp + ph), v - 0.5 + 0.035 * Math.sin(t * 0.27 * sp + ph * 1.7), w - 0.5).applyMatrix4(box);
    if (mv.y < (o.floor ?? 0.08) || (mv.y > band[0] && mv.y < band[1])) continue;
    const tw = 0.25 + 0.75 * Math.pow(0.5 + 0.5 * Math.sin(t * (1.1 + sp) + ph * 3.1), 3);
    const s = (o.size ?? 0.022) * (0.7 + 0.6 * hh(i, o.seed + 5));
    out.fx.push({ key: "ctMote", cw: 64, ch: 64, draw: drawMote, x: mv.x, y: mv.y, z: mv.z, w: s, h: s, mode: "add", gain: o.gain * tw });
  }
};
