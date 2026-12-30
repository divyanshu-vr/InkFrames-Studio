// SET: a small-town railway platform (invented place, no real station). Platform top is y = 0, its edge is the line x = 0,
// the platform lies on +x, the track on -x, trains come from -z. Stations along it for the camera: the canopy with lamps
// and columns (z -15..10), the open wet platform with one lamp post (z -30..-15), the track bed, the office door.
import * as THREE from "three";
import { ball, bar, beam, bench, box, cable, column, corrugated, crate, cut, cyl, group, join, lathe, many, milkcan, pole, put, rng, shadeLamp, signal, solid, track, trunk, tube, type Copy } from "../kit";
import { gloss, glow, painted, pbr } from "../mat";
import type { Lamp, V3 } from "../film";

const H = Math.PI / 2;
export const RAIL_Y = -0.735; // top of the rail
export const TRACK_X = -1.76;
/** the lamps of the set, in a fixed order; I and colour may be changed per shot, the number may not */
export const LAMPS: Lamp[] = [
  { at: [3.0, 2.93, -2.6], col: "#ffb468", I: 46, r: 0.05, shadow: true, cone: { to: [3.0, 0, -2.6], ang: 150, pen: 0.5 }, fog: 0 },
  { at: [3.0, 2.93, -11.0], col: "#ffb468", I: 46, r: 0.05, shadow: true, cone: { to: [3.0, 0, -11.0], ang: 150, pen: 0.5 }, fog: 0 },
  { at: [1.5, 3.72, -21.0], col: "#ffc27a", I: 90, r: 0.07, shadow: true, cone: { to: [1.5, 0, -20.4], ang: 156, pen: 0.4 }, fog: 0 },
];
/** soft halos in the fog for the same three lamps (points without shadow) */
export const HALOS: Lamp[] = LAMPS.map((l) => ({ at: [l.at[0], l.at[1] - 0.03, l.at[2]] as V3, col: l.col, I: 7, fog: 4.5 }));

export const station = () => {
  const g = new THREE.Group(), R = rng(21);
  const slab = pbr("slab", { wet: 0.56, rough: 0.92, tint: "#d8d2c8" }), iron = pbr("iron", { tint: "#2c463c", metal: 0.35, rough: 0.62, tile: 0.9, env: 0.5, grime: [0.8, 0, 0.5] }), timber = pbr("wood", { tint: "#7d6650", env: 0.25 });
  // platform: paving, separate worn coping stones, brick face, lower ground beyond the track
  g.add(solid(box(6.9, 0.4, 76, 0.01).translate(0.5 + 3.45, -0.2, -20), slab));
  g.add(many(box(0.52, 0.17, 1.2, 0.028), pbr("slab", { tile: 1.7, wet: 0.36, tint: "#f0e8d8", rough: 0.85 }), Array.from({ length: 62 }, (_, i): Copy => ({ p: [0.25 + (R() - 0.5) * 0.02, -0.083 + (R() - 0.5) * 0.01, 17 - i * 1.215], r: [(R() - 0.5) * 0.008, (R() - 0.5) * 0.012, (R() - 0.5) * 0.014] }))));
  g.add(solid(box(0.4, 0.85, 76, 0.01).translate(0.27, -0.58, -20), pbr("brick", { grime: [1, -1, 0.7], tint: "#c9b8a8", wet: 0.1 })));
  const t = track(-150, 18, [-9, 6]); t.position.set(TRACK_X, -0.95, 0); g.add(t);
  g.add(solid(box(60, 0.4, 190, 0.01).translate(-34.6, -1.75, -60), pbr("earth", { wet: 0.3, tint: "#b8b0a4" })));
  // building wall with openings, dado, plinth
  const X = 5.7, z0 = -15.5, z1 = 11, hole = (z: number, w: number, y0: number, y1: number): [number, number][] => { const p: [number, number][] = [[z - w / 2, y0], [z + w / 2, y0]]; for (let i = 0; i <= 8; i++) { const a = (Math.PI * i) / 8; p.push([z + (Math.cos(a) * w) / 2, y1 + Math.sin(a) * w * 0.22]); } return p; };
  const doors = [-3.4, 6.2], wins = [-0.6, 3.0, -6.8, -9.6, -12.8]; const holes = [...doors.map((z) => hole(z, 1.16, 0.02, 2.2)), ...wins.map((z) => hole(z, 0.95, 0.98, 2.15))];
  g.add(solid(put(cut([[z0, 0], [z1, 0], [z1, 4.7], [z0, 4.7]], 0.42, 0, holes), [X + 0.21, 0, 0], [0, -H, 0]), pbr("plaster", { tint: "#ecd9b0", grime: [0.9, 0, 0.8], wet: 0.05, env: 0.3 })));
  const cutUp = (a: number, b: number) => [a, ...doors.flatMap((z) => [z - 0.6, z + 0.6]), b].sort((p, q) => p - q);
  const dz = cutUp(z0, z1); for (let i = 0; i < dz.length; i += 2) { const L = dz[i + 1] - dz[i], c = (dz[i] + dz[i + 1]) / 2; g.add(solid(box(0.03, 0.72, L, 0.004).translate(X - 0.012, 0.6, c), pbr("plaster", { tint: "#8c3b2c", grime: [0.9, 0, 0.5], env: 0.3, tile: 2.2 })), solid(box(0.12, 0.26, L, 0.02).translate(X - 0.05, 0.13, c), pbr("slab", { tile: 1.6, tint: "#a89f92", grime: [0.8, 0, 0.3] })), solid(box(0.06, 0.05, L, 0.012).translate(X - 0.03, 0.985, c), pbr("wood", { tint: "#5b2f22", rot: true }))); }
  // door frames, open louvred leaves, lit office; barred windows with warm panes
  const leaf = (w: number, h: number) => join(box(0.07, h, 0.04).translate(-w / 2 + 0.035, h / 2, 0), box(0.07, h, 0.04).translate(w / 2 - 0.035, h / 2, 0), ...[0.05, 0.5, 0.97].map((k) => box(w, 0.09, 0.04).translate(0, h * k, 0)), ...Array.from({ length: Math.floor(h / 0.075) }, (_, i) => put(box(w - 0.12, 0.062, 0.01, 0.003), [0, 0.1 + i * 0.075, 0], [0.7, 0, 0])));
  const green = pbr("wood", { tint: "#4f7a68", local: true, rough: 0.8, tile: 0.9, env: 0.3 }), rect = (m: THREE.Mesh, z: number, y: number, x = X + 0.34) => { m.position.set(x, y, z); m.rotation.y = -H; m.castShadow = false; return m; };
  const office = painted(512, 1024, (c) => { const s = c.createLinearGradient(0, 0, 0, 1024); s.addColorStop(0, "#d99a4e"); s.addColorStop(0.35, "#f0bd72"); s.addColorStop(0.75, "#a8642e"); s.addColorStop(1, "#4a2a18"); c.fillStyle = s; c.fillRect(0, 0, 512, 1024); c.fillStyle = "#5c3219"; c.fillRect(60, 360, 170, 420); c.fillStyle = "#7d4a26"; for (let r = 0; r < 5; r++) { c.fillRect(68, 370 + r * 82, 154, 70); c.fillStyle = "#c98a4a"; for (let i = 0; i < 9; i++) c.fillRect(74 + i * 16, 382 + r * 82 + (i % 3) * 5, 11, 54 - (i % 3) * 5); c.fillStyle = "#7d4a26"; } c.fillStyle = "#f7e6c4"; c.beginPath(); c.arc(370, 330, 62, 0, 7); c.fill(); c.strokeStyle = "#3b2011"; c.lineWidth = 12; c.stroke(); c.lineWidth = 8; c.beginPath(); c.moveTo(370, 330); c.lineTo(350, 290); c.moveTo(370, 330); c.lineTo(362, 282); c.stroke(); c.fillStyle = "#4a2814"; c.fillRect(270, 690, 242, 40); c.fillRect(290, 730, 24, 250); }, { glow: 1.5 });
  for (const z of doors) {
    g.add(solid(join(box(0.34, 2.3, 0.09).translate(X + 0.12, 1.15, z - 0.55), box(0.34, 2.3, 0.09).translate(X + 0.12, 1.15, z + 0.55), box(0.3, 0.09, 1.1).translate(X + 0.12, 2.16, z)), green), rect(solid(new THREE.PlaneGeometry(1.15, 2.6), office), z, 1.28));
    for (const s of [-1, 1]) { const l = solid(leaf(0.54, 2.1), green, [X - 0.06, 0.04, z + s * 0.58]); l.rotation.y = Math.PI + s * 0.35; l.translateX(0.27); g.add(l); }
  }
  const pane = painted(256, 256, (c) => { const s = c.createLinearGradient(0, 0, 0, 256); s.addColorStop(0, "#e7a85c"); s.addColorStop(1, "#8a5226"); c.fillStyle = s; c.fillRect(0, 0, 256, 256); }, { glow: 1.1 });
  for (const z of wins) { g.add(rect(solid(new THREE.PlaneGeometry(0.95, 1.4), pane), z, 1.65), solid(join(...[-0.44, 0, 0.44].map((q) => box(0.06, 1.45, 0.06).translate(X + 0.24, 1.65, z + q)), box(0.06, 0.06, 0.95).translate(X + 0.24, 1.62, z), box(0.06, 0.06, 0.95).translate(X + 0.24, 2.12, z)), green), solid(join(...[-0.33, -0.2, -0.07, 0.07, 0.2, 0.33].map((q) => bar([X + 0.08, 0.98, z + q], [X + 0.08, 2.36, z + q], 0.009, 6)), bar([X + 0.08, 1.4, z - 0.47], [X + 0.08, 1.4, z + 0.47], 0.009, 6)), iron), solid(box(0.3, 0.07, 1.15, 0.015).translate(X - 0.02, 0.95, z), pbr("slab", { tile: 1.2 }))); }
  // canopy: columns, plate beam, rafters, purlins, corrugated iron, saw-tooth valance
  const cz = [9.4, 5.2, 1.0, -3.2, -7.4, -11.6, -15.6], colG = column(3.28); g.add(many(colG.iron, iron, cz.map((z) => ({ p: [1.5, 0, z] as V3 })))); const rise = (x: number) => 3.36 + (x - 0.45) * 0.17;
  g.add(solid(join(beam([1.5, 3.36, 11], [1.5, 3.36, -16.3], 0.13, 0.2), beam([5.6, rise(5.6) - 0.14, 11], [5.6, rise(5.6) - 0.14, -16.3], 0.1, 0.16), ...Array.from({ length: 14 }, (_, i) => { const z = 10.6 - i * 2.05; return beam([0.42, rise(0.42) + 0.02, z], [5.7, rise(5.7) + 0.02, z], 0.07, 0.12); }), ...[0.62, 1.7, 2.8, 3.9, 5.0].map((x) => beam([x, rise(x) + 0.1, 11.1], [x, rise(x) + 0.1, -16.4], 0.06, 0.05))), timber));
  const sheet = solid(put(corrugated(27.6, 5.55), [0, 0, 0], [0, H, 0]), pbr("iron", { tint: "#8b8f8c", metal: 0.5, rough: 0.85, side: THREE.DoubleSide, wet: 0.2 }), [3.05, rise(3.05) + 0.15, -2.65]); sheet.rotation.z = Math.atan(0.17); g.add(sheet);
  const teeth: [number, number][] = [[-13.85, 0.16], [-13.85, 0]]; for (let i = 0; i < 185; i++) { const u = -13.85 + i * 0.15; teeth.push([u + 0.02, -0.09], [u + 0.075, -0.15], [u + 0.13, -0.09], [u + 0.15, 0]); } teeth.push([13.9, 0.16]);
  g.add(solid(put(cut(teeth, 0.028, 0.003), [0.4, rise(0.4) + 0.03, -2.6], [0, H, 0]), pbr("wood", { tint: "#cdbb98", rot: true, wet: 0.12 })));
  // lamps, lamp post, hanging board in Hindi and English, clock
  for (const l of LAMPS.slice(0, 2)) { const s = shadeLamp(rise(3.0) - 3.12); s.position.set(l.at[0], l.at[1] + 0.02, l.at[2]); g.add(s); }
  const p = LAMPS[2].at, sl = shadeLamp(0.02); sl.position.set(p[0], p[1] + 0.02, p[2]); g.add(sl, solid(join(lathe([[0.13, 0], [0.13, 0.18], [0.1, 0.24], [0.075, 0.5], [0.09, 0.54], [0.055, 0.6], [0.045, 2.4], [0.06, 2.43], [0.04, 2.5], [0.035, 3.5]], 18), tube([[0, 3.4, 0], [0.02, 3.9, 0.1], [0.2, 4.12, 0.3], [0.42, 4.05, 0.46], [0.5, 3.88, 0.5]], 0.02), tube([[0, 3.3, 0], [0.1, 3.5, 0.1], [0.26, 3.66, 0.27], [0.3, 3.95, 0.33]], 0.011)), iron, [p[0] - 0.5, 0, p[2] - 0.5]));
  const board = painted(1536, 512, (c) => { c.fillStyle = "#e2ad1c"; c.fillRect(0, 0, 1536, 512); const r = rng(4); for (let i = 0; i < 900; i++) { c.fillStyle = `rgba(${r() < 0.5 ? "120,80,10" : "250,220,130"},${0.05 + 0.1 * r()})`; c.fillRect(r() * 1536, r() * 512, 2 + r() * 60, 1 + r() * 5); } c.strokeStyle = "#1c1712"; c.lineWidth = 18; c.strokeRect(20, 20, 1496, 472); c.fillStyle = "#1c1712"; c.textAlign = "center"; c.textBaseline = "middle"; c.font = "bold 220px 'Nirmala UI', 'Mangal', sans-serif"; c.fillText("नीलपुर", 768, 180); c.font = "bold 150px Arial"; c.fillText("NEELPUR", 768, 390); }, { rough: 0.55 });
  const sign = group(solid(box(2.1, 0.72, 0.05, 0.012), iron), solid(new THREE.PlaneGeometry(2.04, 0.68), board, [0, 0, 0.027]), solid(new THREE.PlaneGeometry(2.04, 0.68).rotateY(Math.PI), board, [0, 0, -0.027]), solid(join(bar([-0.8, 0.36, 0], [-0.8, 0.95, 0], 0.012), bar([0.8, 0.36, 0], [0.8, 1.05, 0], 0.012)), iron)); sign.position.set(3.3, 2.62, -7.2); g.add(sign);
  const dial = painted(512, 512, (c) => { c.fillStyle = "#f3e7c8"; c.beginPath(); c.arc(256, 256, 250, 0, 7); c.fill(); c.strokeStyle = "#1a1512"; for (let i = 0; i < 60; i++) { const a = (i / 60) * 6.2832; c.lineWidth = i % 5 ? 4 : 12; c.beginPath(); c.moveTo(256 + Math.cos(a) * 238, 256 + Math.sin(a) * 238); c.lineTo(256 + Math.cos(a) * (i % 5 ? 222 : 200), 256 + Math.sin(a) * (i % 5 ? 222 : 200)); c.stroke(); } const h = (a: number, L: number, w: number) => { c.lineWidth = w; c.lineCap = "round"; c.beginPath(); c.moveTo(256, 256); c.lineTo(256 + Math.sin(a) * L, 256 - Math.cos(a) * L); c.stroke(); }; h(6.24, 120, 20); h(5.76, 185, 13); }, { glow: 0.5 });
  g.add(solid(join(put(lathe([[0, -0.09], [0.24, -0.09], [0.285, -0.07], [0.285, 0.07], [0.24, 0.09], [0, 0.09]], 36), [0, 0, 0], [H, 0, 0]), bar([0, 0.28, 0], [0, 0.95, 0], 0.016)), iron, [4.7, 2.72, 2.4]), solid(new THREE.CircleGeometry(0.235, 40), dial, [4.7, 2.72, 2.493]), solid(new THREE.CircleGeometry(0.235, 40).rotateY(Math.PI), dial, [4.7, 2.72, 2.307]));
  // luggage, benches, posters
  const on = (o: THREE.Object3D, x: number, y: number, z: number, a = 0) => { o.position.set(x, y, z); o.rotation.y = a; g.add(o); };
  on(bench(), 5.25, 0, 1.2, -H); on(bench(), 5.25, 0, -8.2, -H); on(trunk(), 3.55, 0, -5.2, 0.35); on(trunk(0.62, 0.28, 0.4, "#7a2e24"), 3.58, 0.35, -5.18, 0.55); on(milkcan(), 1.02, 0, -7.9); on(milkcan(), 1.42, 0, -8.15, 0.6); on(milkcan(), 1.12, 0, -8.42, 1.4); on(crate(), 4.9, 0, -5.3, 0.1); on(crate(0.52, 0.42, 0.46), 4.95, 0.5, -5.32, 0.32); on(crate(0.7, 0.42, 0.5), 2.0, 0, 3.7, 0.25); on(trunk(0.7, 0.3, 0.42, "#35506b"), 2.02, 0.42, 3.7, 0.5);
  g.add(solid(put(join(put(cyl(0.17, 0.17, 0.78, 22), [0, 0, 0], [0, 0, H]), put(cyl(0.12, 0.12, 0.8, 18), [0, 0, 0], [0, 0, H])), [0, 0.17, 0]), pbr("cloth", { tint: "#8a6a4a" }), [3.5, 0, -4.5]));
  const poster = (seed: number, bg: string, a: string, b: string) => painted(256, 360, (c) => { c.fillStyle = bg; c.fillRect(0, 0, 256, 360); c.fillStyle = a; c.fillRect(18, 18, 220, 60); c.fillStyle = b; for (let i = 0; i < 9; i++) c.fillRect(24, 104 + i * 26, 60 + ((seed * (i + 3) * 37) % 140), 9); });
  ([[-1.95, 1.72, "#d8cba6", "#7a1f1a", "#3a3530"], [1.75, 1.8, "#c9d3c0", "#28513f", "#3a3a33"], [-5.2, 1.75, "#e0d2ae", "#27406b", "#3b362e"]] as [number, number, string, string, string][]).forEach(([z, y, bg, a, b], i) => { const m = solid(new THREE.PlaneGeometry(0.46, 0.65), poster(i + 2, bg, a, b), [X - 0.004, y, z]); m.rotation.set(0, -H, 0.02 * (i - 1)); m.castShadow = false; g.add(m); });
  // beyond: telegraph line, signal, dark trees in the fog
  for (let i = 0; i < 6; i++) { const q = pole(); q.position.set(-5.6, -1.55, 6 - i * 22); g.add(q); } g.add(solid(join(...[0.25, 0.75].flatMap((y) => [-0.65, -0.35, 0.35, 0.65].flatMap((x) => Array.from({ length: 5 }, (_, i) => cable([-5.6 + x, 5.07 - y, 6 - i * 22 + 0.08], [-5.6 + x, 5.07 - y, -16 - i * 22 + 0.08], 0.5, 0.006))))), gloss("#15181c", 0.6, 0.4)));
  const sg = signal(); sg.g.position.set(-3.95, -1.2, -34); g.add(sg.g);
  const leafC = (s: number) => { const r = rng(s), q: THREE.BufferGeometry[] = [cyl(0.1, 0.2, 3.4, 8).translate(0, 1.7, 0)]; for (let i = 0; i < 16; i++) { const a = r() * 6.28, d = 0.5 + r() * 1.7, b = new THREE.IcosahedronGeometry(0.75 + r() * 0.75, 2); const p2 = b.attributes.position as THREE.BufferAttribute; for (let k = 0; k < p2.count; k++) { const f = 0.8 + 0.4 * Math.abs(Math.sin(p2.getX(k) * 9 + s) * Math.sin(p2.getY(k) * 8) * Math.cos(p2.getZ(k) * 10)); p2.setXYZ(k, p2.getX(k) * f, p2.getY(k) * f * 0.8, p2.getZ(k) * f); } b.computeVertexNormals(); q.push(b.translate(Math.cos(a) * d, 3.6 + r() * 2.1, Math.sin(a) * d)); } return join(q); };
  const dark = pbr("earth", { tint: "#5d6a4c", rough: 1, env: 0.2, local: true }), T: Copy[][] = [[], []]; for (let i = 0; i < 34; i++) T[i % 2].push({ p: [-11 - R() * 16, -1.7, 12 - i * 4.4 - R() * 3], r: [0, R() * 6, 0], s: 0.8 + R() * 0.7 }); T.forEach((l, i) => g.add(many(leafC(3 + i), dark, l, false)));
  for (let i = 0; i < 9; i++) T[i % 2].push({ p: [9 + R() * 9, -0.4, -24 - i * 9], r: [0, R() * 6, 0], s: 0.9 + R() * 0.6 });
  g.add(many(leafC(9), dark, Array.from({ length: 10 }, (_, i): Copy => ({ p: [9.5 + R() * 8, -0.4, -20 - i * 8], r: [0, R() * 6, 0], s: 0.9 + R() * 0.6 })), false), solid(box(40, 0.3, 140, 0.01).translate(27.3, -0.18, -70), pbr("earth", { wet: 0.3, tint: "#b8b0a4" })));
  return { g };
};
