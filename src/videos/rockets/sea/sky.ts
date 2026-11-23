// ROCKETS FORK (owner SETS-WORLD): copied unchanged from src/videos/colachel_lab/sky.ts (the Colachel look-dev the user
// approved; procedural ship v2 = shorts/rockets/research/SHIP_V2.md), only the imports point at this engine. Keep it
// deterministic and frame-driven: no clocks, no Math.random, nothing carried between frames.
//
// Sky for the colachel look-dev: the engine's 5-stop gradient dome (same stops the ocean reflects), a sun disc + halo
// (HDR, blooms) and painted cumulus cards (paint.ts cloudHD) in a ring around the lens. All NOINK, no fog.
import * as THREE from "three";
import { ctex, rng } from "../paint";
import { untone } from "../shade";
import { NOINK } from "../ink";

export type SkyLook = { c: string[]; e: number[]; cloud: { lit: string; mid: string; shade: string }; clouds: number; sun: string; sunSize: number };

const discTex = () => ctex("colSunDisc", 128, 128, (g) => {
  const gr = g.createRadialGradient(64, 64, 56, 64, 64, 64); gr.addColorStop(0, "rgba(255,255,255,1)"); gr.addColorStop(1, "rgba(255,255,255,0)");
  g.fillStyle = gr; g.fillRect(0, 0, 128, 128);
});
const haloTex = () => ctex("colSunHalo", 256, 256, (g) => {
  const im = g.createImageData(256, 256);
  for (let y = 0; y < 256; y++) for (let x = 0; x < 256; x++) {
    const u = Math.hypot(x - 127.5, y - 127.5) / 128;
    const a = (0.5 * Math.exp(-((u / 0.22) ** 2)) + 0.3 * Math.exp(-((u / 0.6) ** 2))) * (1 - Math.min(1, Math.max(0, (u - 0.8) / 0.2)));
    const i = (y * 256 + x) * 4; im.data[i] = im.data[i + 1] = im.data[i + 2] = 255; im.data[i + 3] = Math.round(255 * Math.min(1, a));
  }
  g.putImageData(im, 0, 0);
});


/** crisp toon cumulus (the reference's puffy clouds): clean lobed silhouette in the belly tone, a mid band and a lit
 *  crown offset up-left, a flat bottom; only a 1.5 px edge softening */
const cloudToon = (seed: number, pal: { lit: string; mid: string; shade: string }) => ctex(`colCloud_${pal.lit}_${seed}`, 1024, 512, (g) => {
  const r = rng(seed * 7919 + 31), W = 1024, base = 410, TAU = Math.PI * 2;
  const n = 5 + Math.floor(r() * 4), lobes: { x: number; y: number; r: number }[] = [];
  for (let i = 0; i < n; i++) { const t = (i + 0.5) / n, rad = (55 + 120 * Math.sin(Math.PI * t) ** 0.9) * (0.8 + 0.35 * r()); lobes.push({ x: 140 + t * 744 + (r() - 0.5) * 50, y: base - rad * (0.35 + 0.3 * r()), r: rad }); }
  for (let i = 0; i < Math.floor(n / 2) + 1; i++) { const t = 0.25 + 0.5 * r(), rad = 60 + 60 * r(); lobes.push({ x: 140 + t * 744, y: base - 150 - rad * (0.3 + 0.4 * r()), r: rad }); }
  const layer = (dx: number, dy: number, k: number, col: string) => {
    g.save(); g.filter = "blur(1.5px)"; g.fillStyle = col; g.beginPath();
    for (const l of lobes) { const x = l.x + dx * l.r, y = l.y + dy * l.r; g.moveTo(x + l.r * k, y); g.arc(x, y, l.r * k, 0, TAU); }
    g.fill(); g.restore();
  };
  layer(0, 0, 1.0, pal.shade);
  layer(-0.05, -0.16, 0.86, pal.mid);
  layer(-0.11, -0.3, 0.66, pal.lit);
  g.globalCompositeOperation = "destination-in";
  g.fillStyle = "#000"; g.fillRect(0, 0, W, base);
  g.globalCompositeOperation = "source-over";
});

/** cloud placements: [azimuth deg (0 = -z, the coast), distance m, height m, width m] (seeded by hand, deterministic) */
const CLOUDS: [number, number, number, number][] = [
  [-38, 2600, 260, 900], [-12, 3000, 330, 1250], [14, 2500, 230, 760], [36, 2900, 300, 1050], [-62, 2400, 210, 700],
  [58, 2300, 250, 820], [-22, 1900, 520, 640], [27, 2000, 610, 700], [3, 2300, 760, 820], [-48, 1700, 760, 560],
  [80, 2200, 380, 900], [-85, 2300, 420, 860], [120, 2400, 300, 900], [-125, 2400, 330, 950], [165, 2500, 280, 900],
  [-160, 2600, 350, 1000], [100, 1800, 820, 700], [-105, 1900, 900, 760],
];

export class Sky {
  readonly root = new THREE.Group();
  private mat: THREE.ShaderMaterial;
  private dome: THREE.Mesh;
  private disc: THREE.Sprite; private halo: THREE.Sprite;
  private clouds: THREE.Mesh[] = [];
  private palKey = "";
  constructor() {
    this.mat = new THREE.ShaderMaterial({
      uniforms: { c0: { value: new THREE.Color() }, c1: { value: new THREE.Color() }, c2: { value: new THREE.Color() },
        c3: { value: new THREE.Color() }, c4: { value: new THREE.Color() }, e: { value: new THREE.Vector4() } },
      vertexShader: "varying vec3 vP; void main(){ vP = normalize(position); gl_Position = projectionMatrix * modelViewMatrix * vec4(position, 1.0); }",
      fragmentShader: `uniform vec3 c0, c1, c2, c3, c4; uniform vec4 e; varying vec3 vP;
        void main(){ float el = asin(clamp(normalize(vP).y, -1.0, 1.0));
          vec3 c = mix(c0, c1, smoothstep(0.0, e.x, el));
          c = mix(c, c2, smoothstep(e.x, e.y, el));
          c = mix(c, c3, smoothstep(e.y, e.z, el));
          c = mix(c, c4, smoothstep(e.z, e.w, el));
          gl_FragColor = vec4(c, 1.0); }`,
      side: THREE.BackSide, depthWrite: false, fog: false,
    });
    this.dome = new THREE.Mesh(new THREE.SphereGeometry(14000, 48, 24), this.mat);
    this.dome.renderOrder = -1; this.dome.frustumCulled = false; this.dome.layers.set(NOINK);
    this.root.add(this.dome);
    this.disc = new THREE.Sprite(new THREE.SpriteMaterial({ map: discTex(), color: new THREE.Color(7, 6.2, 4.6), fog: false, depthWrite: false }));
    this.halo = new THREE.Sprite(new THREE.SpriteMaterial({ map: haloTex(), color: new THREE.Color(1, 1, 1), fog: false, depthWrite: false, transparent: true, blending: THREE.AdditiveBlending }));
    this.disc.renderOrder = -0.5; this.halo.renderOrder = 5;
    for (const s of [this.disc, this.halo]) { s.frustumCulled = false; s.layers.set(NOINK); this.root.add(s); }
    for (let i = 0; i < CLOUDS.length; i++) {
      const m = new THREE.Mesh(new THREE.PlaneGeometry(1, 1), new THREE.MeshBasicMaterial({ color: new THREE.Color(1.05, 1.05, 1.05), transparent: true, depthWrite: false, fog: false }));
      m.layers.set(NOINK); m.renderOrder = -0.8; m.frustumCulled = false;
      this.clouds.push(m); this.root.add(m);
    }
  }
  update(lens: THREE.Vector3, sunDir: THREE.Vector3, k: SkyLook, t: number) {
    const u = this.mat.uniforms;
    k.c.forEach((h, i) => untone(h, u["c" + i].value));
    const e = k.e.map((d) => THREE.MathUtils.degToRad(d));
    u.e.value.set(e[1], e[2], e[3], e[4]);
    this.dome.position.copy(lens);
    const showSun = sunDir.y > -0.02;
    this.disc.visible = this.halo.visible = showSun;
    this.disc.position.copy(lens).addScaledVector(sunDir, 12000);
    this.disc.scale.setScalar(2 * 12000 * Math.tan(THREE.MathUtils.degToRad(k.sunSize)));
    this.halo.position.copy(this.disc.position); this.halo.scale.setScalar(2 * 12000 * Math.tan(THREE.MathUtils.degToRad(20)));
    (this.halo.material as THREE.SpriteMaterial).color.set(k.sun).multiplyScalar(0.55);
    const key = JSON.stringify(k.cloud);
    const maps = [0, 1, 2, 3, 4, 5].map((s) => cloudToon(s + 11, k.cloud));
    this.clouds.forEach((m, i) => {
      const [az, d, h, w] = CLOUDS[i], a = THREE.MathUtils.degToRad(az);
      // clouds drift slowly with the monsoon wind (deterministic in t)
      m.position.set(lens.x + Math.sin(a) * d + t * 1.2, h, lens.z - Math.cos(a) * d);
      m.scale.set(w, w / 2, 1);
      m.lookAt(lens.x, h * 0.6, lens.z);
      const mat = m.material as THREE.MeshBasicMaterial;
      if (this.palKey !== key) { mat.map = maps[i % maps.length]; mat.needsUpdate = true; }
      m.visible = i < k.clouds;
    });
    this.palKey = key;
  }
}
