// Night-rain FX for the colachel / rockets look-dev: rain streaks around the lens and Congreve rockets fired from a
// ship's side scuttles (HDR head, tapered glowing trail facing the lens, muzzle flash, smoke puffs). Everything is a
// pure function of story time t (seeded per streak / rocket); all on NOINK. rocketsAt() also returns the glow points
// the lab feeds into the engine's GLOW uniforms, so the red glare lights the hull and sails.
import * as THREE from "three";
import { ctex } from "../tughlaq/paint";
import { NOINK } from "../tughlaq/ink";

const hash = (i: number) => { const x = Math.sin(i * 127.1 + 311.7) * 43758.5453; return x - Math.floor(x); };
const puffTex = () => ctex("colPuff", 128, 128, (g) => {
  const gr = g.createRadialGradient(64, 64, 4, 64, 64, 62);
  gr.addColorStop(0, "rgba(255,255,255,0.95)"); gr.addColorStop(0.5, "rgba(255,255,255,0.45)"); gr.addColorStop(1, "rgba(255,255,255,0)");
  g.fillStyle = gr; g.fillRect(0, 0, 128, 128);
});

const RAIN_N = 7000, RAIN_BOX = 36, RAIN_H = 30;
const ROCKETS = 7, TRAIL_N = 26, SMOKE_N = 22;
type Rocket = { head: THREE.Sprite; flash: THREE.Sprite; trail: THREE.Mesh; smoke: THREE.Points };

export type Glow = { p: THREE.Vector3; col: [number, number, number]; r: number };

export class NightFx {
  readonly root = new THREE.Group();
  private rain: THREE.LineSegments;
  private rockets: Rocket[] = [];
  constructor() {
    const g = new THREE.BufferGeometry();
    g.setAttribute("position", new THREE.BufferAttribute(new Float32Array(RAIN_N * 6), 3));
    this.rain = new THREE.LineSegments(g, new THREE.LineBasicMaterial({ color: new THREE.Color(0.62, 0.7, 0.82), transparent: true, opacity: 0.32, depthWrite: false, fog: false }));
    this.rain.frustumCulled = false; this.rain.layers.set(NOINK); this.rain.renderOrder = 8;
    this.root.add(this.rain);
    const pt = puffTex();
    for (let k = 0; k < ROCKETS; k++) {
      const head = new THREE.Sprite(new THREE.SpriteMaterial({ map: pt, color: new THREE.Color(6, 3.2, 1.2), blending: THREE.AdditiveBlending, depthWrite: false, fog: false }));
      const flash = new THREE.Sprite(new THREE.SpriteMaterial({ map: pt, color: new THREE.Color(7, 4.5, 1.6), blending: THREE.AdditiveBlending, depthWrite: false, fog: false }));
      const tg = new THREE.BufferGeometry();
      tg.setAttribute("position", new THREE.BufferAttribute(new Float32Array(TRAIL_N * 2 * 3), 3));
      tg.setAttribute("color", new THREE.BufferAttribute(new Float32Array(TRAIL_N * 2 * 3), 3));
      const idx: number[] = []; for (let i = 0; i < TRAIL_N - 1; i++) { const a = i * 2; idx.push(a, a + 1, a + 2, a + 1, a + 3, a + 2); }
      tg.setIndex(idx);
      const trail = new THREE.Mesh(tg, new THREE.MeshBasicMaterial({ vertexColors: true, blending: THREE.AdditiveBlending, transparent: true, depthWrite: false, side: THREE.DoubleSide, fog: false }));
      const sg = new THREE.BufferGeometry(); sg.setAttribute("position", new THREE.BufferAttribute(new Float32Array(SMOKE_N * 3), 3));
      const smoke = new THREE.Points(sg, new THREE.PointsMaterial({ map: pt, color: new THREE.Color(0.2, 0.2, 0.24), size: 2.6, sizeAttenuation: true, transparent: true, opacity: 0.42, depthWrite: false, fog: false }));
      for (const o of [head, flash, trail, smoke]) { o.layers.set(NOINK); o.frustumCulled = false; this.root.add(o); }
      trail.renderOrder = 6; head.renderOrder = 7; flash.renderOrder = 7; smoke.renderOrder = 5;
      this.rockets.push({ head, flash, trail, smoke });
    }
  }
  /** rain streaks: a seeded field in a box that follows the lens, falling at 11 m/s with a wind slant */
  private updateRain(t: number, lens: THREE.Vector3) {
    const p = this.rain.geometry.attributes.position as THREE.BufferAttribute, a = p.array as Float32Array;
    const wind = new THREE.Vector3(1.8, 0, -0.9), fall = 11, len = 1.3;
    for (let i = 0; i < RAIN_N; i++) {
      const x0 = (hash(i) - 0.5) * 2 * RAIN_BOX, z0 = (hash(i + 7777) - 0.5) * 2 * RAIN_BOX, ph = hash(i + 3333) * RAIN_H;
      const y = RAIN_H - ((ph + fall * t) % RAIN_H) - 4;
      // wrap the box around the lens (the field is world-fixed, so the lens moving through it reads right)
      const x = lens.x + ((((x0 - lens.x) % (2 * RAIN_BOX)) + 3 * RAIN_BOX) % (2 * RAIN_BOX)) - RAIN_BOX;
      const z = lens.z + ((((z0 - lens.z) % (2 * RAIN_BOX)) + 3 * RAIN_BOX) % (2 * RAIN_BOX)) - RAIN_BOX;
      const o = i * 6, yy = lens.y + y;
      a[o] = x; a[o + 1] = yy; a[o + 2] = z;
      a[o + 3] = x - (wind.x * len) / fall; a[o + 4] = yy + len; a[o + 5] = z - (wind.z * len) / fall;
    }
    p.needsUpdate = true;
  }
  /** fire rockets from the scuttles (world space, already transformed); returns the glow points for this frame */
  update(t: number, cam: THREE.PerspectiveCamera, muzzles: { p: THREE.Vector3; n: THREE.Vector3 }[], target: THREE.Vector3): Glow[] {
    this.updateRain(t, cam.position);
    const glows: Glow[] = [];
    const camP = cam.position;
    // prefer the muzzles on the side facing the lens
    const facing = muzzles.filter((m) => m.n.dot(camP.clone().sub(m.p)) > 0);
    const src = facing.length ? facing : muzzles;
    this.rockets.forEach((r, k) => {
      const t0 = -0.2 + k * 0.42 + 0.08 * hash(k), tau = t - t0, LIFE = 2.6;
      const vis = src.length > 0 && tau > 0 && tau < LIFE;
      r.head.visible = r.trail.visible = r.smoke.visible = vis;
      r.flash.visible = vis && tau < 0.16;
      if (!vis) return;
      const m = src[(k * 3 + 1) % src.length];
      const dir = m.n.clone().setY(0).normalize().multiplyScalar(0.55).add(target.clone().sub(m.p).setY(0).normalize().multiplyScalar(0.45)).normalize();
      dir.y = 0.36 + 0.06 * hash(k + 9); dir.normalize();
      const wob = (s: number) => new THREE.Vector3(Math.sin(s * 7 + k) * 0.25, Math.cos(s * 5.3 + k) * 0.2, 0).multiplyScalar(s);
      const at = (s: number) => m.p.clone().addScaledVector(dir, 22 * s + 26 * s * s).add(new THREE.Vector3(0, -1.2 * s * s, 0)).add(wob(s));
      const hp = at(tau);
      r.head.position.copy(hp); r.head.scale.setScalar(0.85 + 0.2 * Math.sin(t * 40 + k));
      r.flash.position.copy(m.p).addScaledVector(m.n, 0.6); r.flash.scale.setScalar(2.4 * (1 - tau / 0.16) + 0.8);
      // trail: tapered ribbon facing the lens, white-hot at the head, orange, then dark red
      const P = r.trail.geometry.attributes.position as THREE.BufferAttribute, C = r.trail.geometry.attributes.color as THREE.BufferAttribute;
      for (let i = 0; i < TRAIL_N; i++) {
        const u = i / (TRAIL_N - 1), s = Math.max(0, tau - u * Math.min(tau, 1.1));
        const p = at(s), p2 = at(Math.max(0, s - 0.02)), d = p.clone().sub(p2).normalize(), side = d.clone().cross(camP.clone().sub(p).normalize()).normalize();
        const w = (0.17 * (1 - u) + 0.025) * (u < 0.04 ? u / 0.04 + 0.2 : 1);
        P.setXYZ(i * 2, p.x + side.x * w, p.y + side.y * w, p.z + side.z * w); P.setXYZ(i * 2 + 1, p.x - side.x * w, p.y - side.y * w, p.z - side.z * w);
        const k2 = (1 - u) ** 1.6;
        const col: [number, number, number] = [3.2 * k2 + 0.1, 1.15 * k2 ** 1.4, 0.3 * k2 ** 2.2];
        C.setXYZ(i * 2, ...col); C.setXYZ(i * 2 + 1, ...col);
      }
      P.needsUpdate = true; C.needsUpdate = true;
      // smoke along the older trail, drifting with the wind
      const S = r.smoke.geometry.attributes.position as THREE.BufferAttribute;
      // smoke: puffs shed along the trail; each drifts downwind and spreads with its age (no stacking at the muzzle)
      for (let i = 0; i < SMOKE_N; i++) {
        const born = (i / SMOKE_N) * Math.min(tau, 1.6), age = tau - born, s = born;
        const j = new THREE.Vector3(hash(k * 97 + i) - 0.5, hash(k * 31 + i + 5) - 0.5, hash(k * 53 + i + 9) - 0.5).multiplyScalar(0.6 + 1.6 * age);
        const p = at(s).add(new THREE.Vector3(0.9, 0.5, -0.5).multiplyScalar(age)).add(j);
        S.setXYZ(i, p.x, p.y, p.z);
      }
      S.needsUpdate = true;
      glows.push({ p: hp.clone(), col: [1.0, 0.42, 0.12], r: 34 });
      if (tau < 0.2) glows.push({ p: m.p.clone().addScaledVector(m.n, 2.5), col: [1.2, 0.7, 0.25], r: 10 });
    });
    return glows;
  }
}
