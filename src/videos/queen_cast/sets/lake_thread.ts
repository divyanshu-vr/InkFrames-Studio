// THE GOLD THREAD (owner SETS-LAKE): the lamp's light on the water, drawn by hand, not a ruler line. (QA round: the
// path is a spline through hand-placed screen points from the lamp's reflection column to the man; FX goldThread()
// draws it as a chain of uneven glints and brush dabs sitting on the ripples. ThreadRibbon, the earlier painted
// stroke, is kept here but the set no longer uses it.) The user (phase-B notes): "the light coming from the lamp is a straight line, which feels very AI-generated ...
// like it's hand-drawn, a light curve". So:
//   - THE CURVE is designed IN SCREEN SPACE through the NIGHT lens (a gentle, slightly irregular S from under the lamp
//     to just in front of the man) and each point is unprojected onto the water. In NIGHT it is exactly the drawn S;
//     every other lens (night_lamp, the tile view) sees the same stroke lying on the water.
//   - THE RIBBON is a tapered brush stroke: uneven thickness, pointed ends, broken into dashes; brightest near the man
//     and at the lamp end; it BOILS (the redraw wobble of hand animation, a new drawing on twos) and a slow shimmer
//     runs down it toward him. Unlit HDR gold, additive, NOINK, on the water (faces up only: the mirror never sees it).
//   - The glints on it are FX's goldThread() (fx_khichdi.ts, body: false), and the travelling spark of shot 16 runs
//     along the SAME polyline: lake.ts registers it with registerThreadPath() (fx_khichdi.ts).
// Pure geometry + one ShaderMaterial; no per-frame state (uniforms are written from the frame's time).
import * as THREE from "three";
import { NOINK } from "../ink";
import { axes, ASPECT } from "./masters";
import type { View, V3 } from "./types";

/** the stroke's design in the NIGHT frame: hand-placed points (% of the frame, y from the top), lamp end first. The
 *  curve runs through them (Catmull-Rom), evenly in screen length. (QA round: it starts IN the lamp's own reflection
 *  column on the water and meanders across to just in front of the man: a visible S, never a ruler line.) */
export type ThreadDesign = { pts: [number, number][] };
/** the ribbon's half-width in px (1080 wide) that the mesh covers (ThreadRibbon only) */
const HALF = 13;
/** how far the stroke floats over the water at depth d (m): 2 cm near, ~0.75 m at 420 m (the depth buffer cannot tell
 *  3 cm from the water out there). The unprojection solves for this lifted plane, so the screen design stays exact. */
const LIFT0 = 0.02, LIFTK = 0.0018;

const px2pct = (px: number) => (px / 1080) * 100;
const cache = new WeakMap<ThreadDesign, { P: [number, number][]; L: number[] }>();
/** the design sampled densely in px (1080 x 1920) with its cumulative length */
const dense = (D: ThreadDesign) => {
  let c = cache.get(D);
  if (c) return c;
  const Q = D.pts.map(([x, y]) => [x * 10.8, y * 19.2] as [number, number]), P: [number, number][] = [], L: number[] = [0];
  const at = (i: number) => Q[Math.max(0, Math.min(Q.length - 1, i))];
  for (let i = 0; i < Q.length - 1; i++) for (let k = 0; k < 40; k++) {
    const u = k / 40, p0 = at(i - 1), p1 = at(i), p2 = at(i + 1), p3 = at(i + 2), u2 = u * u, u3 = u2 * u;
    const f = (a: number, b: number, c2: number, d: number) => 0.5 * (2 * b + (-a + c2) * u + (2 * a - 5 * b + 4 * c2 - d) * u2 + (-a + 3 * b - 3 * c2 + d) * u3);
    P.push([f(p0[0], p1[0], p2[0], p3[0]), f(p0[1], p1[1], p2[1], p3[1])]);
  }
  P.push(Q[Q.length - 1]);
  for (let i = 1; i < P.length; i++) L.push(L[i - 1] + Math.hypot(P[i][0] - P[i - 1][0], P[i][1] - P[i - 1][1]));
  c = { P, L }; cache.set(D, c);
  return c;
};
/** the screen point (px of a 1080 x 1920 frame) s = 0..1 along the stroke, by screen length */
const strokeAt = (D: ThreadDesign, s: number) => {
  const { P, L } = dense(D), x = Math.max(0, Math.min(1, s)) * L[L.length - 1];
  let i = 1;
  while (i < L.length - 1 && L[i] < x) i++;
  const f = (x - L[i - 1]) / Math.max(1e-6, L[i] - L[i - 1]);
  return { x: P[i - 1][0] + (P[i][0] - P[i - 1][0]) * f, y: P[i - 1][1] + (P[i][1] - P[i - 1][1]) * f };
};
/** unproject screen point (px of a 1080 x 1920 frame) through view v onto the lifted water plane at height water */
const onWater = (v: View, X: number, Y: number, water: number): V3 => {
  const A = axes(v), a = ((X / 10.8 - 50) / 50) * A.T * ASPECT, b = ((50 - Y / 19.2) / 50) * A.T;
  const d: V3 = [A.F[0] + A.X[0] * a + A.Y[0] * b, A.F[1] + A.X[1] * a + A.Y[1] * b, A.F[2] + A.X[2] * a + A.Y[2] * b];
  // P.y = pos.y + k d.y = water + LIFT0 + LIFTK k  (k = depth along the view axis, since F.d = 1 for this ray)
  const k = (water + LIFT0 - v.pos[1]) / (d[1] - LIFTK);
  return [v.pos[0] + d[0] * k, v.pos[1] + d[1] * k, v.pos[2] + d[2] * k];
};
/** THE THREAD'S POLYLINE on the water (n + 1 points, from under the lamp to just in front of the man): the spark and
 *  the glints follow it */
export const threadPolyline = (v: View, D: ThreadDesign, water: number, n = 72): V3[] => {
  const out: V3[] = [];
  for (let i = 0; i <= n; i++) { const p = strokeAt(D, i / n); out.push(onWater(v, p.x, p.y, water)); }
  return out;
};

const VERT = `
varying vec2 vUv;
void main() { vUv = uv; gl_Position = projectionMatrix * modelViewMatrix * vec4(position, 1.0); }`;
const FRAG = `
uniform float uThT, uThBoil, uThK, uThHalf;
uniform vec3 uThGold, uThHot;
varying vec2 vUv;
float th1(float n) { return fract(sin(n * 127.1 + 3.7) * 43758.5453); }
float thn(float x) { float i = floor(x), f = fract(x); f = f * f * (3.0 - 2.0 * f); return mix(th1(i), th1(i + 1.0), f); }
void main() {
  float s = vUv.x, v = vUv.y * uThHalf;              // s: 0 at the lamp end .. 1 at the man; v: px across the stroke
  float b = uThBoil, rb = th1(b * 1.37);              // a new drawing on twos
  // the redrawn line drifts a little across itself (px) and its thickness changes a little with every drawing
  float c = (thn(s * 11.0 + rb * 9.0) - 0.5) * 1.3 + (thn(s * 31.0 + rb * 23.0) - 0.5) * 0.5;
  float taper = smoothstep(0.0, 0.05, s) * (1.0 - smoothstep(0.93, 1.0, s));
  float base = mix(2.5, 1.75, smoothstep(0.02, 0.45, s)) + 1.7 * smoothstep(0.5, 0.95, s);
  float uneven = 0.6 + 0.8 * mix(thn(s * 8.0 + 4.0), thn(s * 8.0 + 4.0 + rb * 5.0), 0.3);
  // the brush presses and lifts along each dash: thick in its middle, thin at its ends
  float cell = s * 19.0 + 0.6 * thn(s * 3.0 + 1.0), gapN = thn(cell + 2.0 + rb * 0.5), inCell = fract(cell);
  float press = 0.78 + 0.22 * sin(3.14159 * inCell);
  float w = base * uneven * press * taper;            // half-width in px
  // dashes: the stroke breaks where the brush skipped (more often far away, now and then near him)
  float gapT = mix(0.17, 0.08, smoothstep(0.55, 0.95, s));
  float dash = smoothstep(gapT - 0.05, gapT + 0.05, gapN);
  float dv = abs(v - c);
  float core = (1.0 - smoothstep(w * 0.5, w + 0.5, dv)) * dash;
  float glow = exp(-pow(dv / (w * 2.2 + 1.2), 2.0)) * dash * taper;
  // brightest at the lamp end and near him; a slow shimmer runs toward him; every dash twinkles on its own beat
  float I = 0.85 + 0.75 * exp(-s * 8.0) + 0.9 * smoothstep(0.55, 1.0, s);
  float sh = 0.78 + 0.22 * sin(6.2832 * (s * 2.6 - uThT * 0.11));
  float tw = 0.84 + 0.16 * sin(uThT * (1.3 + th1(floor(cell)) * 1.7) + 6.2832 * th1(floor(cell) + 7.0));
  vec3 col = mix(uThGold, uThHot, clamp(core * smoothstep(0.6, 1.0, s) * 0.8, 0.0, 1.0));
  float a = (core * 1.05 + glow * 0.07) * I * sh * tw * uThK;
  gl_FragColor = vec4(col * a, 1.0);
}`;

/** the ribbon: a strip of 2 x (n + 1) vertices laid on the water along the designed stroke, `HALF` px wide each side */
export class ThreadRibbon {
  readonly mesh: THREE.Mesh;
  readonly U = {
    uThT: { value: 0 }, uThBoil: { value: 0 }, uThK: { value: 1 }, uThHalf: { value: HALF },
    uThGold: { value: new THREE.Color(1.55, 0.98, 0.34) }, uThHot: { value: new THREE.Color(2.4, 1.85, 1.0) },
  };
  constructor(v: View, D: ThreadDesign, water: number, n = 220) {
    const pos: number[] = [], uv: number[] = [], idx: number[] = [];
    for (let i = 0; i <= n; i++) {
      const s = i / n, p = strokeAt(D, s), e = 1e-3, q = strokeAt(D, Math.min(1, s + e)), r = strokeAt(D, Math.max(0, s - e));
      const tx = q.x - r.x, ty = q.y - r.y, l = Math.hypot(tx, ty) || 1, nx = -ty / l, ny = tx / l;
      for (const side of [-1, 1]) {
        const w = onWater(v, p.x + nx * HALF * side, p.y + ny * HALF * side, water);
        pos.push(w[0], w[1], w[2]); uv.push(s, side);
      }
      if (i < n) { const a = i * 2; idx.push(a, a + 2, a + 1, a + 1, a + 2, a + 3); }
    }
    const g = new THREE.BufferGeometry();
    g.setAttribute("position", new THREE.Float32BufferAttribute(pos, 3)); g.setAttribute("uv", new THREE.Float32BufferAttribute(uv, 2)); g.setIndex(idx);
    // the triangles must face UP (the mirror camera looks at their backs and culls them): flip the winding if not
    g.computeVertexNormals();
    const nrm = g.attributes.normal as THREE.BufferAttribute;
    if (nrm.getY(Math.floor(nrm.count / 2)) < 0) { for (let k = 0; k < idx.length; k += 3) { const t = idx[k + 1]; idx[k + 1] = idx[k + 2]; idx[k + 2] = t; } g.setIndex(idx); g.computeVertexNormals(); }
    const m = new THREE.ShaderMaterial({
      uniforms: this.U, vertexShader: VERT, fragmentShader: FRAG, transparent: true, depthWrite: false, blending: THREE.AdditiveBlending,
      side: THREE.FrontSide, fog: false, polygonOffset: true, polygonOffsetFactor: -2, polygonOffsetUnits: -60,
    });
    this.mesh = new THREE.Mesh(g, m);
    this.mesh.layers.set(NOINK); this.mesh.renderOrder = 2; this.mesh.frustumCulled = false;
  }
  /** per frame: t (s), k = strength 0..1 (first light pales it a little) */
  update(t: number, k = 1) {
    this.U.uThT.value = t; this.U.uThBoil.value = Math.floor(t * 15 + 1e-4); this.U.uThK.value = k;
  }
}
export { px2pct };
