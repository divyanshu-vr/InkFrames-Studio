// THE HALL'S LIGHT KIT (owner SETS-HALL): the projector's beam from the booth at the back of the hall to the cloth
// screen, and the dust that drifts in it.
// - ProjectorBeam: a volumetric haze (an additive box marched in its own unit space, after court_light JaliBeam). The
//   box is a sheared parallelepiped: e1 / e2 = the screen's width / height, e3 = lens -> screen centre; inside it the
//   beam is a FRUSTUM (the cross-section grows from s0 at the lens to the whole screen at the far end). The haze is soft
//   on every side (a feathered rounded-rectangle section, a brighter core), carries faint streaks fixed in the beam's
//   section (the film's image: they radiate from the lens) and slow smoke, fades out before the screen (so the film
//   is not veiled) and flickers with the projector's shutter (16 fps). NO hard shaft: the brief's soft-light rule.
// - beamMotes(): dust specks drifting in the beam (unlit additive fx cards; deterministic in t).
import * as THREE from "three";
import { NOINK } from "../ink";
import { hh } from "../timing";
import type { Stage } from "../cast";
import type { Pen } from "../toon";
import type { V3 } from "./types";

const VS = /* glsl */ `
varying vec3 vU; varying vec3 vW;
void main() {
  vU = position + 0.5;
  vec4 w = modelMatrix * vec4(position, 1.0);
  vW = w.xyz;
  gl_Position = projectionMatrix * viewMatrix * w;
}`;
const FS = /* glsl */ `
uniform vec3 uCamU; uniform vec3 uCol; uniform float uK; uniform float uTime; uniform float uS0; uniform float uFeather;
uniform vec2 uEnds;
varying vec3 vU; varying vec3 vW;
void main() {
  vec3 ro = uCamU, rd = vU - uCamU;
  vec3 inv = 1.0 / (rd + vec3(1e-6));
  vec3 t0 = (vec3(0.0) - ro) * inv, t1 = (vec3(1.0) - ro) * inv;
  vec3 tmn = min(t0, t1), tmx = max(t0, t1);
  float tn = max(max(tmn.x, tmn.y), max(tmn.z, 0.0));
  float tf = min(min(tmx.x, tmx.y), tmx.z);
  if (tf <= tn) discard;
  float L = length(vW - cameraPosition) * (tf - tn);
  float acc = 0.0;
  const int N = 32;
  for (int i = 0; i < N; i++) {
    float tt = mix(tn, tf, (float(i) + 0.5) / float(N));
    vec3 p = ro + rd * tt;
    float w = p.z, s = mix(uS0, 1.0, w);
    vec2 q = (p.xy - 0.5) / (0.5 * s);
    vec2 a = abs(q);
    // a rounded rectangle (the 4:3 gate), feathered wide: the beam has no edge you could draw
    float e = pow(pow(a.x, 4.0) + pow(a.y, 4.0), 0.25);
    float sect = 1.0 - smoothstep(1.0 - uFeather, 1.0, e);
    float core = 0.5 + 0.5 * (1.0 - smoothstep(0.0, 1.1, dot(q, q)));
    // the film's image as faint streaks (constant along a ray from the lens) and slow drifting smoke
    float rays = 0.74 + 0.26 * sin(q.x * 6.3 + 1.4 * sin(q.y * 2.7)) * sin(q.y * 4.6 + q.x * 1.9 + 0.7);
    float smoke = 0.72 + 0.28 * sin(w * 23.0 + q.x * 3.1 + uTime * 0.37) * sin(q.y * 3.7 - w * 13.0 - uTime * 0.23);
    float ends = smoothstep(0.0, uEnds.x, w) * (1.0 - smoothstep(uEnds.y, 1.0, w));
    // the same light through a smaller section near the lens: denser there
    float dens = min(pow(1.0 / s, 1.2), 5.0);
    acc += sect * core * rays * smoke * ends * dens;
  }
  acc *= L / float(N);
  gl_FragColor = vec4(uCol * (uK * acc), 1.0);
}`;

export type BeamOpts = {
  /** linear colour; k = density scale (the added light ~ k x metres of beam crossed) */
  col: V3; k: number;
  /** the section at the lens as a share of the screen's (0.04 = a small lens) */
  s0?: number;
  /** share of the section's half-width that fades out at its edge (0.5 = half the beam is shoulder) */
  feather?: number;
  /** fade in over [0, ends[0]] from the lens, fade out over [ends[1], 1] before the screen */
  ends?: [number, number];
};

/** the projector's beam: lens -> a w x h screen centred at c (the screen faces +z) */
export class ProjectorBeam {
  mesh: THREE.Mesh; mat: THREE.ShaderMaterial;
  readonly M = new THREE.Matrix4(); private inv = new THREE.Matrix4();
  private cu = new THREE.Vector3(); private col = new THREE.Vector3(); private time = 0; private s0: number;
  constructor(lens: V3, c: V3, w: number, h: number, private o: BeamOpts) {
    this.s0 = o.s0 ?? 0.05;
    const e3 = new THREE.Vector3(c[0] - lens[0], c[1] - lens[1], c[2] - lens[2]);
    this.M.makeBasis(new THREE.Vector3(w, 0, 0), new THREE.Vector3(0, h, 0), e3);
    this.M.setPosition(lens[0] + e3.x * 0.5, lens[1] + e3.y * 0.5, lens[2] + e3.z * 0.5);
    this.inv.copy(this.M).invert();
    this.mat = new THREE.ShaderMaterial({
      uniforms: {
        uCamU: { value: new THREE.Vector3() }, uCol: { value: new THREE.Vector3(...o.col) }, uK: { value: o.k }, uTime: { value: 0 },
        uS0: { value: this.s0 }, uFeather: { value: o.feather ?? 0.5 }, uEnds: { value: new THREE.Vector2(...(o.ends ?? [0.25, 0.86])) },
      },
      vertexShader: VS, fragmentShader: FS, transparent: true, depthWrite: false, depthTest: true,
      blending: THREE.AdditiveBlending, fog: false, side: THREE.FrontSide,
    });
    this.mesh = new THREE.Mesh(new THREE.BoxGeometry(1, 1, 1), this.mat);
    this.mesh.matrixAutoUpdate = false; this.mesh.matrix.copy(this.M); this.mesh.frustumCulled = false;
    this.mesh.renderOrder = 6; this.mesh.layers.set(NOINK); this.mesh.visible = false;
    this.mesh.onBeforeRender = () => this.apply();
  }
  private apply() {
    const u = this.mat.uniforms;
    (u.uCamU.value as THREE.Vector3).copy(this.cu); (u.uCol.value as THREE.Vector3).copy(this.col); u.uTime.value = this.time;
    const c = this.cu, inside = c.x > 0 && c.x < 1 && c.y > 0 && c.y < 1 && c.z > 0 && c.z < 1;
    const side = inside ? THREE.BackSide : THREE.FrontSide;
    if (this.mat.side !== side) { this.mat.side = side; this.mat.needsUpdate = true; }
  }
  /** cam = the lens position this frame; gain 0..1 (0 hides the beam) */
  update(cam: THREE.Vector3, t: number, gain: number) {
    this.mesh.visible = gain > 0.001;
    if (!this.mesh.visible) return;
    this.cu.copy(cam).applyMatrix4(this.inv).addScalar(0.5);
    this.col.set(this.o.col[0] * gain, this.o.col[1] * gain, this.o.col[2] * gain);
    this.time = t;
    this.apply();
  }
  /** a world point in the beam: w along it (0 lens, 1 screen), qx / qy across it (-1..1 of its section there) */
  at(w: number, qx: number, qy: number, out: THREE.Vector3) {
    const s = this.s0 + (1 - this.s0) * w;
    return out.set(qx * 0.5 * s, qy * 0.5 * s, w - 0.5).applyMatrix4(this.M);
  }
}

const drawMote = (p: Pen) => {
  const g = p.g, gr = g.createRadialGradient(32, 32, 0, 32, 32, 30);
  gr.addColorStop(0, "rgba(255,255,255,1)"); gr.addColorStop(0.3, "rgba(255,255,255,0.5)"); gr.addColorStop(1, "rgba(255,255,255,0)");
  g.fillStyle = gr; g.fillRect(0, 0, 64, 64);
};
const mv = new THREE.Vector3();
const smooth = (a: number, b: number, x: number) => { const k = Math.min(1, Math.max(0, (x - a) / (b - a))); return k * k * (3 - 2 * k); };
/** dust in the beam: n specks between w0 and w1 along it, rising very slowly (warm air), swaying, twinkling as they
 *  turn in the light; each fades in and out at the beam's edge so none pops */
export const beamMotes = (out: Stage, beam: ProjectorBeam, t: number, o: { n: number; seed: number; gain: number; size?: number; w0?: number; w1?: number }) => {
  if (o.gain <= 0.001) return;
  const w0 = o.w0 ?? 0.5, w1 = o.w1 ?? 0.95;
  for (let i = 0; i < o.n; i++) {
    const ph = hh(i, o.seed + 3) * 6.283, sp = 0.6 + 0.8 * hh(i, o.seed + 4);
    const w = w0 + (w1 - w0) * hh(i, o.seed + 2) + 0.01 * Math.sin(t * 0.17 * sp + ph);
    const qx = -0.85 + 1.7 * hh(i, o.seed) + 0.07 * Math.sin(t * 0.29 * sp + ph);
    const qy = -0.85 + 1.7 * ((hh(i, o.seed + 1) + t * 0.006 * sp) % 1) + 0.05 * Math.sin(t * 0.23 * sp + ph * 1.7);
    const edge = (1 - smooth(0.6, 0.85, Math.abs(qx))) * (1 - smooth(0.6, 0.85, Math.abs(qy)));
    if (edge <= 0.01) continue;
    beam.at(w, qx, qy, mv);
    const tw = 0.2 + 0.8 * Math.pow(0.5 + 0.5 * Math.sin(t * (1.0 + sp) + ph * 3.1), 3);
    const s = (o.size ?? 0.02) * (0.7 + 0.6 * hh(i, o.seed + 5));
    out.fx.push({ key: "hlMote", cw: 64, ch: 64, draw: drawMote, x: mv.x, y: mv.y, z: mv.z, w: s, h: s, mode: "add", gain: o.gain * tw * edge });
  }
};
