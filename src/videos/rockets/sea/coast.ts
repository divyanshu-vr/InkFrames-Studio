// ROCKETS FORK (owner SETS-WORLD): copied unchanged from src/videos/colachel_lab/coast.ts (the Colachel look-dev the user
// approved; procedural ship v2 = shorts/rockets/research/SHIP_V2.md), only the imports point at this engine. Keep it
// deterministic and frame-driven: no clocks, no Math.random, nothing carried between frames.
//
// The Colachel coast for the look-dev: a sand beach that meets the ocean's shoreline function (shore.ts), a belt of
// coconut palms (Kenney Pirate Kit CC0 palms, instanced, leaning seaward), a rolling green hinterland of groves, and
// three hazy ridges of the Western Ghats (pre-hazed colours, no fog) so the horizon is never empty.
import * as THREE from "three";
import { twoTone } from "../shade";
import { rng } from "../paint";
import { coastZ } from "./shore";

const hex = (h: string) => new THREE.Color(h);
const V = (x: number, y: number, z: number) => new THREE.Vector3(x, y, z);

/** beach cross-profile: [seaward distance m, height m, colour] (positive distance = in the sea) */
const PROFILE: [number, number, string][] = [
  [60, -2.6, "#b9a477"], [22, -1.0, "#c7b07e"], [6, -0.2, "#cdb688"], [1, 0.12, "#d6c08f"], [-4, 0.35, "#e9d7a6"],
  [-14, 0.75, "#f2e3b6"], [-32, 1.3, "#f3e6bc"], [-52, 1.9, "#e6d8a8"], [-70, 2.4, "#9aa45c"], [-95, 2.9, "#6e9446"],
  [-150, 3.6, "#5d873c"], [-260, 5.2, "#4f7a35"],
];

const n2 = (x: number, z: number) => Math.sin(x * 0.0071 + 1.1) * Math.cos(z * 0.0093 + 0.4) + 0.5 * Math.sin(x * 0.019 + z * 0.013 + 2.3);

export type PalmSrc = { geo: THREE.BufferGeometry; mat: THREE.Material; h: number };

export class Coast {
  readonly root = new THREE.Group();
  /** kind "kerala" (the Colachel look-dev: rolling groves, three Western Ghats ridges) or "madras" (SETS-WORLD, shot
   *  14b: the low flat Coromandel shore, no hills on the horizon, denser palms) */
  constructor(palms: PalmSrc[], o: { x0?: number; x1?: number; seed?: number; kind?: "kerala" | "madras" } = {}) {
    const flat = o.kind === "madras";
    const x0 = o.x0 ?? -7000, x1 = o.x1 ?? 7000, r = rng(o.seed ?? 5);
    // ---- beach + near hinterland strip (vertex colours) ----
    const nx = Math.round((x1 - x0) / 12) + 1, np = PROFILE.length;
    const pos = new Float32Array(nx * np * 3), colA = new Float32Array(nx * np * 3), idx: number[] = [];
    for (let i = 0; i < nx; i++) {
      const x = x0 + ((x1 - x0) * i) / (nx - 1), cz = coastZ(x);
      for (let j = 0; j < np; j++) {
        const [d, y, c] = PROFILE[j], o3 = (i * np + j) * 3, wob = j >= 8 ? 0.6 * n2(x, cz - d) : 0;
        pos[o3] = x; pos[o3 + 1] = y + wob; pos[o3 + 2] = cz + d;
        const cc = hex(c).multiplyScalar(1 + 0.05 * Math.sin(x * 0.05 + j));
        colA[o3] = cc.r; colA[o3 + 1] = cc.g; colA[o3 + 2] = cc.b;
      }
    }
    for (let i = 0; i < nx - 1; i++) for (let j = 0; j < np - 1; j++) {
      const a = i * np + j, b = a + np;
      idx.push(a, a + 1, b, b, a + 1, b + 1);
    }
    const g = new THREE.BufferGeometry();
    g.setAttribute("position", new THREE.BufferAttribute(pos, 3)); g.setAttribute("color", new THREE.BufferAttribute(colA, 3));
    g.setIndex(idx); g.computeVertexNormals();
    const beach = new THREE.Mesh(g, twoTone(new THREE.MeshLambertMaterial({ vertexColors: true }), 1, { rough: 0.95 }));
    beach.receiveShadow = true;
    this.root.add(beach);
    // ---- hinterland: rolling groves from 260 m to 2.4 km behind the beach ----
    {
      const nX = 220, nZ = 40, P = new Float32Array(nX * nZ * 3), C = new Float32Array(nX * nZ * 3), I: number[] = [];
      for (let i = 0; i < nX; i++) for (let j = 0; j < nZ; j++) {
        const x = x0 + ((x1 - x0) * i) / (nX - 1), back = 255 + 2200 * (j / (nZ - 1)) ** 1.3, z = coastZ(x) - back;
        const hill = flat ? 5 + (back - 255) * 0.004 + 4 * Math.max(0, n2(x * 1.3, z * 1.1))
          : 6 + (back - 255) * 0.045 + 48 * Math.max(0, n2(x * 1.3, z * 1.1)) + 30 * Math.sin(x * 0.0023 + 0.7) ** 2;
        const o3 = (i * nZ + j) * 3;
        P[o3] = x; P[o3 + 1] = hill; P[o3 + 2] = z;
        const k = 0.5 + 0.5 * Math.sin(x * 0.031 + z * 0.027) * Math.cos(x * 0.011 - z * 0.019);
        const cc = hex("#3f6e30").lerp(hex("#6a9a42"), k * 0.8);
        C[o3] = cc.r; C[o3 + 1] = cc.g; C[o3 + 2] = cc.b;
      }
      for (let i = 0; i < nX - 1; i++) for (let j = 0; j < nZ - 1; j++) { const a = i * nZ + j, b = a + nZ; I.push(a, b, a + 1, b, b + 1, a + 1); }
      const hg = new THREE.BufferGeometry();
      hg.setAttribute("position", new THREE.BufferAttribute(P, 3)); hg.setAttribute("color", new THREE.BufferAttribute(C, 3));
      hg.setIndex(I); hg.computeVertexNormals();
      const hills = new THREE.Mesh(hg, twoTone(new THREE.MeshLambertMaterial({ vertexColors: true }), 1, { rough: 0.95, wrap: 0.3 }));
      hills.receiveShadow = true;
      this.root.add(hills);
    }
    // ---- the Western Ghats: three ridges, pre-hazed (fog off) ----
    const ridge = (back: number, hMax: number, col: string, seed: number) => {
      const n = 300, P: number[] = [], I: number[] = [];
      for (let i = 0; i < n; i++) {
        const x = -16000 + (32000 * i) / (n - 1), s = seed * 1.7;
        const h = hMax * (0.45 + 0.3 * Math.sin(x * 0.00031 + s) + 0.18 * Math.sin(x * 0.0011 + 2 * s) + 0.07 * Math.sin(x * 0.0041 + 3 * s));
        P.push(x, -50, COAST_BACK - back, x, Math.max(20, h), COAST_BACK - back);
      }
      for (let i = 0; i < n - 1; i++) { const a = i * 2; I.push(a, a + 2, a + 1, a + 1, a + 2, a + 3); }
      const rg = new THREE.BufferGeometry();
      rg.setAttribute("position", new THREE.Float32BufferAttribute(P, 3)); rg.setIndex(I);
      const m = new THREE.Mesh(rg, new THREE.MeshBasicMaterial({ color: col, fog: false, side: THREE.DoubleSide }));
      m.renderOrder = -0.7;
      this.root.add(m);
    };
    if (!flat) {
      ridge(4200, 520, "#7f9cc8", 1);
      ridge(7600, 980, "#97b1d6", 2);
      ridge(10500, 1500, "#b0c6e2", 3);
    } else ridge(9000, 70, "#b9cbe2", 4); // the far plain's faint tree line
    // ---- palms: instanced, seaward lean, denser near the beach ----
    if (palms.length) {
      const per: THREE.Matrix4[][] = palms.map(() => []);
      const q = new THREE.Quaternion(), e = new THREE.Euler(), m = new THREE.Matrix4();
      for (let x = x0 * 0.45; x < x1 * 0.45; x += (flat ? 4.5 : 5.5) + r() * 7) {
        const rows = 1 + Math.floor(r() * (flat ? 4.2 : 3.2));
        for (let k = 0; k < rows; k++) {
          const back = 58 + Math.pow(r(), 1.6) * 170 + k * 18, z = coastZ(x) - back, xx = x + (r() - 0.5) * 6;
          const v = Math.floor(r() * palms.length), P0 = palms[v];
          const h = 13 + r() * 12, s = h / P0.h;
          // the bent model leans toward local -x: turn it so it leans to the sea (+z) with some scatter
          e.set(0, -Math.PI / 2 + (r() - 0.5) * 1.3, 0); q.setFromEuler(e);
          m.compose(V(xx, 2.4 + 0.004 * (back - 58), z), q, V(s, s * (0.95 + 0.1 * r()), s));
          per[v].push(m.clone());
        }
      }
      palms.forEach((p, v) => {
        const im = new THREE.InstancedMesh(p.geo, p.mat, per[v].length);
        per[v].forEach((mm, i) => im.setMatrixAt(i, mm));
        im.instanceMatrix.needsUpdate = true;
        im.castShadow = false; im.receiveShadow = true; im.frustumCulled = false;
        this.root.add(im);
      });
    }
  }
}
const COAST_BACK = coastZ(0);
