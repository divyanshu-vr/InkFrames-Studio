// ORGANIC FORMS (owner SETS-B): modelled, bevelled, slightly irregular geometry for hand-made architecture and props,
// so sets read as sculpted toy-like forms under soft light instead of primitives:
//   roundBox  - box with rounded edges and corners (ellipsoidal corner radii per axis), dense rows at the edges, a
//               low-frequency "hand-plastered" wobble along the normal (normals follow it), batter (wider at the base),
//               flat bottom, box uv in metres (seamless enough for mud / plaster / wood);
//   logGeo    - irregular round log (beam ends, posts) with smooth normals;
//   thatchSlab - thick sloped thatch with straw-bundle ridges, a rounded eave lip and a sag;
//   coneThatch - conical thatch roof with thickness, overhang and a top knot (huts, haystacks);
//   blobGeo   - lumpy rounded mound (clay hearth, heaps, sacks).
// All pure functions of their arguments (seeded noise): deterministic.
import * as THREE from "three";

const fract = (x: number) => x - Math.floor(x);
const h3 = (x: number, y: number, z: number, s: number) => fract(Math.sin(x * 127.1 + y * 311.7 + z * 74.7 + s * 19.19) * 43758.5453);
const fade = (t: number) => t * t * t * (t * (t * 6 - 15) + 10);
const lerp = (a: number, b: number, t: number) => a + (b - a) * t;
/** smooth 3D value noise in [0, 1] */
export const vnoise = (x: number, y: number, z: number, s = 0) => {
  const xi = Math.floor(x), yi = Math.floor(y), zi = Math.floor(z), xf = fade(x - xi), yf = fade(y - yi), zf = fade(z - zi);
  const c = (dx: number, dy: number, dz: number) => h3(xi + dx, yi + dy, zi + dz, s);
  return lerp(
    lerp(lerp(c(0, 0, 0), c(1, 0, 0), xf), lerp(c(0, 1, 0), c(1, 1, 0), xf), yf),
    lerp(lerp(c(0, 0, 1), c(1, 0, 1), xf), lerp(c(0, 1, 1), c(1, 1, 1), xf), yf), zf);
};
/** two-octave noise in [-1, 1] */
export const fbm = (x: number, y: number, z: number, s = 0) => (vnoise(x, y, z, s) * 0.68 + vnoise(x * 2.13, y * 2.13, z * 2.13, s + 7) * 0.32) * 2 - 1;

/** sorted coordinates along one axis from -H to H: three rows inside each rounding band, `step` m in between */
const axisCoords = (H: number, R: number, step: number, roundLo = true) => {
  const out: number[] = [];
  const mid0 = roundLo ? -H + R : -H, mid1 = H - R;
  if (roundLo) out.push(-H, -H + R * 0.36, -H + R * 0.7);
  const n = Math.max(1, Math.ceil((mid1 - mid0) / step));
  for (let i = 0; i <= n; i++) out.push(mid0 + ((mid1 - mid0) * i) / n);
  out.push(H - R * 0.7, H - R * 0.36, H);
  return out;
};

export type RoundOpts = {
  /** rounding radius of the vertical edges (x and z) and of the top edges (y) */
  r?: number; rTop?: number;
  /** wobble amplitude (m) and spatial frequency (1/m) of the hand-made irregularity; seed */
  wob?: number; freq?: number; seed?: number;
  /** batter: extra width at the base as a fraction (mud walls are wider below) */
  batter?: number;
  /** uv metres per texture tile; uv offset (so neighbouring blocks do not repeat) */
  tile?: number; uo?: number;
  /** grid step in the flat parts (m) */
  step?: number;
  /** keep the bottom face (default false: blocks stand on the ground) */
  bottom?: boolean;
};
/** organic rounded box: base at y = 0, centred on x / z */
export const roundBox = (w: number, h: number, d: number, o: RoundOpts = {}) => {
  const Hx = w / 2, Hy = h / 2, Hz = d / 2;
  const R = [Math.min(o.r ?? 0.08, Hx * 0.95), Math.min(o.rTop ?? o.r ?? 0.08, h * 0.95), Math.min(o.r ?? 0.08, Hz * 0.95)];
  const step = o.step ?? 0.4, wob = o.wob ?? 0, freq = o.freq ?? 0.9, seed = o.seed ?? 0, tile = o.tile ?? 4, uo = o.uo ?? 0, bat = o.batter ?? 0;
  const cx = axisCoords(Hx, R[0], step), cy = axisCoords(Hy, R[1], step, false), cz = axisCoords(Hz, R[2], step);
  const g = new THREE.BoxGeometry(2, 2, 2, cx.length - 1, cy.length - 1, cz.length - 1);
  const P = g.attributes.position as THREE.BufferAttribute, N = g.attributes.normal as THREE.BufferAttribute, UV = g.attributes.uv as THREE.BufferAttribute;
  const remap = (v: number, c: number[]) => c[Math.round(((v + 1) / 2) * (c.length - 1))];
  const lim = [Hx - R[0], Hy - R[1], Hz - R[2]];
  const v = [0, 0, 0], q = [0, 0, 0], e = [0, 0, 0];
  const disp = (x: number, y: number, z: number) => wob * fbm(x * freq + 13.1, y * freq * 0.7 + 4.2, z * freq + 7.7, seed);
  for (let i = 0; i < P.count; i++) {
    v[0] = remap(P.getX(i), cx); v[1] = remap(P.getY(i), cy); v[2] = remap(P.getZ(i), cz);
    const nx0 = N.getX(i), ny0 = N.getY(i), nz0 = N.getZ(i);
    // box uv from the original face, in metres
    let u = 0, vv = 0;
    if (Math.abs(nx0) > 0.5) { u = nx0 > 0 ? -v[2] : v[2]; vv = v[1] + Hy; }
    else if (Math.abs(nz0) > 0.5) { u = nz0 > 0 ? v[0] : -v[0]; vv = v[1] + Hy; }
    else { u = v[0]; vv = v[2]; }
    UV.setXY(i, (u + uo) / tile, vv / tile);
    // rounding (no rounding at the bottom in y)
    let L = 0;
    for (let a = 0; a < 3; a++) {
      const l = a === 1 && v[1] < 0 ? Hy : lim[a];
      q[a] = Math.max(-l, Math.min(l, v[a])); e[a] = (v[a] - q[a]) / R[a]; L += e[a] * e[a];
    }
    L = Math.sqrt(L);
    let px = v[0], py = v[1], pz = v[2], nx = nx0, ny = ny0, nz = nz0;
    if (L > 1e-6) {
      px = q[0] + (e[0] / L) * R[0]; py = q[1] + (e[1] / L) * R[1]; pz = q[2] + (e[2] / L) * R[2];
      nx = e[0] / L / R[0]; ny = e[1] / L / R[1]; nz = e[2] / L / R[2];
      const nl = Math.hypot(nx, ny, nz); nx /= nl; ny /= nl; nz /= nl;
    }
    // batter: wider at the base
    const kb = 1 + bat * (1 - (py + Hy) / (2 * Hy));
    px *= kb; pz *= kb;
    py += Hy;
    if (wob > 0 && py > 0.001) {
      const d0 = disp(px, py, pz), k = 0.02;
      const gx = (disp(px + k, py, pz) - d0) / k, gy = (disp(px, py + k, pz) - d0) / k, gz = (disp(px, py, pz + k) - d0) / k;
      const gn = gx * nx + gy * ny + gz * nz;
      px += nx * d0; py += ny * d0; pz += nz * d0;
      nx -= gx - gn * nx; ny -= gy - gn * ny; nz -= gz - gn * nz;
      const nl = Math.hypot(nx, ny, nz); nx /= nl; ny /= nl; nz /= nl;
    }
    P.setXYZ(i, px, py, pz); N.setXYZ(i, nx, ny, nz);
  }
  if (!o.bottom) { // drop the bottom face (group order +x -x +y -y +z -z)
    const gr = g.groups[3], idx = g.index!;
    const keep: number[] = [];
    for (let k = 0; k < idx.count; k++) if (k < gr.start || k >= gr.start + gr.count) keep.push(idx.getX(k));
    g.setIndex(keep);
  }
  g.clearGroups();
  return g;
};

/** irregular round log along +x from 0 to len (radius r, wobble), smooth normals */
export const logGeo = (r: number, len: number, seed = 0, wob = 0.12) => {
  const g = new THREE.CylinderGeometry(r, r, len, 10, Math.max(2, Math.round(len / 0.25)), false);
  const p = g.attributes.position as THREE.BufferAttribute;
  for (let i = 0; i < p.count; i++) {
    const x = p.getX(i), y = p.getY(i), z = p.getZ(i), a = Math.atan2(z, x), k = 1 + wob * fbm(Math.cos(a) * 1.5, y * 2.2, Math.sin(a) * 1.5, seed);
    p.setXYZ(i, x * k, y, z * k);
  }
  g.computeVertexNormals();
  return g.rotateZ(-Math.PI / 2).translate(len / 2, 0, 0);
};

/** lumpy rounded mound of radius r and height h (a squashed sphere half with noise): hearths, heaps, rocks */
export const blobGeo = (r: number, h: number, seed = 0, lump = 0.12, seg = 20) => {
  const g = new THREE.SphereGeometry(1, seg, Math.round(seg * 0.6), 0, Math.PI * 2, 0, Math.PI / 2);
  const p = g.attributes.position as THREE.BufferAttribute;
  for (let i = 0; i < p.count; i++) {
    const x = p.getX(i), y = p.getY(i), z = p.getZ(i), k = 1 + lump * fbm(x * 1.7, y * 1.7, z * 1.7, seed);
    p.setXYZ(i, x * r * k, y * h * k, z * r * k);
  }
  g.computeVertexNormals();
  return g;
};

/** thick sloped thatch: from the back edge (y = 0, z = 0) down to the eave (y = -drop, z = len), width w (x centred),
 *  thickness th; straw-bundle ridges across the width, a slight sag, a rounded eave lip. uv: u across (m / 1.5),
 *  v along the profile (m / 1.5). Double-sided material recommended. */
export const thatchSlab = (w: number, len: number, drop: number, th: number, seed = 0, bundle = 0.42) => {
  const nu = Math.max(8, Math.round(w / 0.12)), prof: [number, number][] = [];
  const nv = 12, L = Math.hypot(len, drop);
  for (let j = 0; j <= nv; j++) { const t = j / nv; prof.push([t * len, -t * drop - Math.sin(t * Math.PI) * drop * 0.06]); }
  // rounded eave: half circle from the top surface round to the bottom surface
  const [ez, ey] = prof[nv], sl = Math.atan2(drop, len);
  const lip: [number, number][] = [];
  for (let k = 1; k < 6; k++) { const a = (k / 6) * Math.PI; lip.push([ez + Math.sin(a) * th * 0.55 * Math.cos(sl), ey - th / 2 + Math.cos(a) * th / 2]); }
  const bottom = prof.slice().reverse().map(([z, y]) => [z, y - th] as [number, number]);
  const curve = [...prof, ...lip, ...bottom];
  const pos: number[] = [], uv: number[] = [], idx: number[] = [];
  let acc = 0;
  const vacc: number[] = [0];
  for (let j = 1; j < curve.length; j++) { acc += Math.hypot(curve[j][0] - curve[j - 1][0], curve[j][1] - curve[j - 1][1]); vacc.push(acc); }
  for (let j = 0; j < curve.length; j++) {
    const [z, y] = curve[j], onTop = j <= nv;
    for (let i = 0; i <= nu; i++) {
      const u = i / nu, x = -w / 2 + u * w;
      const ridge = onTop ? 0.035 * Math.pow(Math.abs(Math.cos((x / bundle) * Math.PI)), 0.6) : 0;
      const n = 0.025 * fbm(x * 1.3, y * 1.3, z * 1.3, seed);
      pos.push(x, y + ridge + n, z + (j > nv ? 0 : 0));
      uv.push(x / 1.5, vacc[j] / 1.5);
    }
  }
  const W = nu + 1;
  for (let j = 0; j < curve.length - 1; j++) for (let i = 0; i < nu; i++) { const a = j * W + i, b = a + W; idx.push(a, b, a + 1, a + 1, b, b + 1); }
  const g = new THREE.BufferGeometry();
  g.setAttribute("position", new THREE.Float32BufferAttribute(pos, 3)); g.setAttribute("uv", new THREE.Float32BufferAttribute(uv, 2)); g.setIndex(idx);
  g.computeVertexNormals();
  void L;
  return g;
};

/** conical thatch roof: eave radius r at y = 0 rising to the apex at height h, thickness th, rounded eave, ridged
 *  straw courses, a bound top knot. Base centred at the origin. */
export const coneThatch = (r: number, h: number, th = 0.18, seed = 0) => {
  const seg = 28, rows = 10, pos: number[] = [], uv: number[] = [], idx: number[] = [];
  const prof: [number, number][] = [];
  for (let j = 0; j <= rows; j++) { const t = j / rows; prof.push([r * (1 - t) * (1 + 0.04 * Math.sin(t * Math.PI)), h * t]); }
  const lip: [number, number][] = [];
  for (let k = 1; k < 5; k++) { const a = (k / 5) * Math.PI; lip.push([r + Math.sin(a) * th * 0.45, -th / 2 + Math.cos(a) * th / 2]); }
  const under = prof.slice(0, 6).reverse().map(([rr, y]) => [rr - th * 0.4, y - th] as [number, number]);
  const curve = [...prof.slice().reverse(), ...lip, ...under];
  // curve runs apex -> eave -> lip -> underside
  let acc = 0; const vacc = [0];
  for (let j = 1; j < curve.length; j++) { acc += Math.hypot(curve[j][0] - curve[j - 1][0], curve[j][1] - curve[j - 1][1]); vacc.push(acc); }
  for (let j = 0; j < curve.length; j++) for (let i = 0; i <= seg; i++) {
    const a = (i / seg) * Math.PI * 2, [rr0, y0] = curve[j], course = j <= rows ? 0.03 * Math.abs(Math.sin(y0 / 0.28 * Math.PI)) : 0;
    const rr = Math.max(0.001, rr0 + course + 0.03 * fbm(Math.cos(a) * 2, y0 * 2, Math.sin(a) * 2, seed));
    pos.push(Math.cos(a) * rr, y0, Math.sin(a) * rr); uv.push((i / seg) * r * 2, vacc[j] / 1.2);
  }
  const W = seg + 1;
  for (let j = 0; j < curve.length - 1; j++) for (let i = 0; i < seg; i++) { const a = j * W + i, b = a + W; idx.push(a, a + 1, b, a + 1, b + 1, b); }
  const g = new THREE.BufferGeometry();
  g.setAttribute("position", new THREE.Float32BufferAttribute(pos, 3)); g.setAttribute("uv", new THREE.Float32BufferAttribute(uv, 2)); g.setIndex(idx);
  g.computeVertexNormals();
  return g;
};

/** organic cylinder wall (round hut, well, grain bin): radius r, height h, open top / bottom, wobble */
export const roundWall = (r: number, h: number, seed = 0, wob = 0.03, batter = 0.05) => {
  const g = new THREE.CylinderGeometry(r, r * (1 + batter), h, 32, Math.max(3, Math.round(h / 0.35)), true).translate(0, h / 2, 0);
  const p = g.attributes.position as THREE.BufferAttribute, uv = g.attributes.uv as THREE.BufferAttribute;
  for (let i = 0; i < p.count; i++) {
    const x = p.getX(i), y = p.getY(i), z = p.getZ(i), a = Math.atan2(z, x), k = 1 + (wob / r) * fbm(Math.cos(a) * 1.4, y * 0.9, Math.sin(a) * 1.4, seed);
    p.setXYZ(i, x * k, y, z * k);
    uv.setXY(i, uv.getX(i) * (2 * Math.PI * r) / 4, y / 4);
  }
  g.computeVertexNormals();
  return g;
};
