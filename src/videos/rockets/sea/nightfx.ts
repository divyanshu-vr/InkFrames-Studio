// Night-rain FX (owner SETS-WORLD; from the Colachel look-dev src/videos/colachel_lab/fx_night.ts, approved by the user
// with ship v2): FOR THE McHENRY SET (sets/mchenry.ts via sea/seaworld.ts). Seeded rain streaks in a box that follows
// the lens. Pure function of story time t (seeded per streak); all on NOINK.
// The placeholder Congreve salvo that used to fire from the scuttles here is RETIRED (2026-11-08, FX's request): the
// rockets, their glow points and the red glare now belong to FX-ROCKETS (rocketfx.ts salvo / glareSky / glareRain,
// staged by the anthem scene). update() keeps its signature (the stage still passes the scuttle muzzles and the aim) and
// returns no glows, so the set's own lighting runs without rocket light.
import * as THREE from "three";
import { NOINK } from "../ink";

const hash = (i: number) => { const x = Math.sin(i * 127.1 + 311.7) * 43758.5453; return x - Math.floor(x); };

const RAIN_N = 7000, RAIN_BOX = 36, RAIN_H = 30;

export type Glow = { p: THREE.Vector3; col: [number, number, number]; r: number };

export class NightFx {
  readonly root = new THREE.Group();
  private rain: THREE.LineSegments;
  constructor() {
    const g = new THREE.BufferGeometry();
    g.setAttribute("position", new THREE.BufferAttribute(new Float32Array(RAIN_N * 6), 3));
    this.rain = new THREE.LineSegments(g, new THREE.LineBasicMaterial({ color: new THREE.Color(0.62, 0.7, 0.82), transparent: true, opacity: 0.32, depthWrite: false, fog: false }));
    this.rain.frustumCulled = false; this.rain.layers.set(NOINK); this.rain.renderOrder = 8;
    this.root.add(this.rain);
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
  /** the rain for this frame; returns no glow points (the salvo and its glare are FX-ROCKETS' now). The muzzles, aim and
   *  timing are still passed by the stage (unused) so FX or a scene can read them from SeaStage if needed. */
  update(t: number, cam: THREE.PerspectiveCamera, _muzzles: { p: THREE.Vector3; n: THREE.Vector3 }[], _target: THREE.Vector3, _o: { t0?: number; period?: number; target?: unknown } = {}): Glow[] {
    this.updateRain(t, cam.position);
    return [];
  }
}
