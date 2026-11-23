// Ground mist: soft flat bands that lie low over water or a courtyard wall and breathe (the DawnMist piece of the
// rockets short's Fort McHenry stage, src/videos/rockets/sea/mchfort.ts, made placeable). Kit file: read-only for
// everyone but main; copy it into your own kit to change it. Unlit, NOINK, no fog: tint it per light with `color`.
// The lake uses it to hide the waterline of the man standing neck-deep (VISUAL_PLAN §10).
import * as THREE from "three";
import { ctex } from "../paint";
import { NOINK } from "../ink";
import type { V3 } from "./types";

const hash = (i: number, s: number) => { const v = Math.sin(i * 127.1 + s * 311.7) * 43758.5453; return v - Math.floor(v); };
export type MistOpts = {
  /** centre of the field (bands are spread over +-spread[0] in x and +-spread[1] in z around it) */
  at: V3; spread: [number, number];
  /** number of bands, their width range (m), height range (m), height of their centres above `at` (m) */
  n?: number; w?: [number, number]; h?: [number, number]; lift?: [number, number];
  /** base opacity (it breathes +-30 % around it) */
  opacity?: number;
  seed?: number;
  /** (SETS-LAKE round 3) a slow drift across the field (m/s along +x; each band at its own speed): a band that leaves
   *  one side of the field fades out and comes back in at the other. Default 0: the old gentle sway in place. */
  drift?: number;
};
export class Mist {
  readonly root = new THREE.Group();
  private bands: THREE.Mesh[] = [];
  private base: number;
  private drift: number;
  private cx: number;
  private span: number;
  constructor(o: MistOpts) {
    const tex = ctex("mistBand", 512, 128, (g) => {
      const gr = g.createLinearGradient(0, 0, 0, 128); gr.addColorStop(0, "rgba(255,255,255,0)"); gr.addColorStop(0.55, "rgba(255,255,255,0.75)"); gr.addColorStop(1, "rgba(255,255,255,0)");
      g.fillStyle = gr; g.fillRect(0, 0, 512, 128);
      const fx = g.createLinearGradient(0, 0, 512, 0); fx.addColorStop(0, "rgba(0,0,0,1)"); fx.addColorStop(0.15, "rgba(0,0,0,0)"); fx.addColorStop(0.85, "rgba(0,0,0,0)"); fx.addColorStop(1, "rgba(0,0,0,1)");
      g.globalCompositeOperation = "destination-out"; g.fillStyle = fx; g.fillRect(0, 0, 512, 128);
    });
    const n = o.n ?? 10, w = o.w ?? [8, 20], h = o.h ?? [0.5, 1.1], lift = o.lift ?? [0.1, 0.5], sd = o.seed ?? 0;
    this.base = o.opacity ?? 0.4;
    this.drift = o.drift ?? 0; this.cx = o.at[0]; this.span = Math.max(1, 2 * o.spread[0] + (o.w ?? [8, 20])[1]);
    for (let i = 0; i < n; i++) {
      const m = new THREE.Mesh(new THREE.PlaneGeometry(1, 1), new THREE.MeshBasicMaterial({ map: tex, color: new THREE.Color(1, 1, 1), transparent: true, opacity: this.base, depthWrite: false, fog: false }));
      m.scale.set(w[0] + hash(i, 1 + sd) * (w[1] - w[0]), h[0] + hash(i, 2 + sd) * (h[1] - h[0]), 1);
      m.position.set(o.at[0] + (hash(i, 3 + sd) - 0.5) * 2 * o.spread[0], o.at[1] + lift[0] + hash(i, 4 + sd) * (lift[1] - lift[0]), o.at[2] + (hash(i, 5 + sd) - 0.5) * 2 * o.spread[1]);
      m.userData.x0 = m.position.x;
      m.layers.set(NOINK); m.renderOrder = 4; m.frustumCulled = false; this.root.add(m); this.bands.push(m);
    }
  }
  /** per frame: face the lens (yaw only), drift a little, breathe. color = linear RGB tint (HDR allowed), k = density 0..1 */
  update(t: number, lens: THREE.Vector3, visible = true, color: [number, number, number] = [1, 0.95, 0.9], k = 1) {
    this.root.visible = visible && k > 0.01;
    if (!this.root.visible) return;
    this.bands.forEach((m, i) => {
      let edge = 1;
      if (this.drift) {
        const S = this.span, v = this.drift * (0.7 + 0.6 * hash(i, 9)), d = (((m.userData.x0 as number) - this.cx + S / 2 + v * t) % S + S) % S - S / 2;
        m.position.x = this.cx + d; edge = 1 - Math.pow(Math.abs(d) / (S / 2), 4);
      } else m.position.x = (m.userData.x0 as number) + 0.6 * Math.sin(t * 0.11 + i * 1.7);
      m.lookAt(lens.x, m.position.y, lens.z);
      const mat = m.material as THREE.MeshBasicMaterial;
      mat.color.setRGB(color[0], color[1], color[2]);
      mat.opacity = this.base * k * edge * (0.8 + 0.3 * Math.sin(t * 0.3 + i));
    });
  }
}
