// One canvas = one World: the shared sky (5-stop gradient shader + stars), sun key and fog per light preset (lights.ts,
// registry; the film's light names: looks.ts), the places (sets/*, built lazily on first use, only the current one
// visible), lamp glows fed to the shaders, the cast (stage.ts -> scenes/*) as lit cards + effects and the coin system
// (coins.ts, inherited, idle unless a scene calls it: the casket's gold).
// update(id, f) is a pure function of the shot and the frame.
// Hooks: SetInstance.dim(fr) scales the world light per frame; SetModule.SKY "own" hides the shared sky, SetModule.FAR
// sets the camera far plane; Coins.update(fr) runs after the set and the cast.
// THE SUN IS CAMERA-RELATIVE AND FROZEN PER JOINED RUN OF SHOTS (story.ts camSeg / shots.ts runOf): a JOIN never
// relights, and a time of day changes only through a time dissolve between two lights (looks.ts).
import * as THREE from "three";
import { GLTFLoader } from "three/examples/jsm/loaders/GLTFLoader.js";
import { staticFile } from "remotion";
import { Kit, Ray, V, setSight } from "./build";
import { ctex, cloudHD } from "./paint";
import { Pen } from "./toon";
import { lightOf, lookOf, LightName, LightPreset } from "./lights";
import "./looks"; // the film's light names (cy_*, lake_*, court_*) -> presets
import { TONE, CHAR, GLOW, MAXG, untone } from "./shade";
import { CARD_K } from "./cardshade";
import { NOINK } from "./ink";
import { Pool, Actor, Fx, Stage, newStage, setCastLight, cardGeo, SU } from "./cast";
import type { SilverRect } from "./cast";
import { SHOTS, shotById, camAt, camSeg, FOREGROUND, ShotDef, Cam, FPS } from "./story";
import { Foregrounds } from "./transit";
import { ORBITS } from "./camkit";
import type { LayerAs } from "./transit";
import { stage } from "./stage";
import { SET_MODULES, KENNEY_ALL } from "./sets/index";
import type { SetName, SetInstance, View, GlowPoint, SetFrame } from "./sets/types";
import { setWaterLook } from "./water";
import { Coins } from "./coins";
import { HorseRig, loadHorse } from "./animals";
import { lookFrame, loadEnvs } from "./env";

/** camera far plane when the set does not ask for another (SetModule.FAR) */
export const FAR_DEFAULT = 1500;

// ---------------- assets ----------------
let kitP: Promise<Kit> | null = null;
export const loadKit = () => {
  if (!kitP) {
    const loader = new GLTFLoader();
    kitP = Promise.all([Promise.all(KENNEY_ALL().map((n) => loader.loadAsync(staticFile(`queen/kenney/${n}.glb`)).then((g) => [n, g.scene] as const).catch(() => [n, null] as const))), loadEnvs(), loadHorse()])
      .then(([list]) => Object.fromEntries(list.filter((e) => e[1]).map(([n, s]) => [n, s!])) as Kit);
  }
  return kitP;
};

const discTex = () => ctex("sunDisc", 128, 128, (g) => {
  const gr = g.createRadialGradient(64, 64, 58, 64, 64, 64); gr.addColorStop(0, "rgba(255,255,255,1)"); gr.addColorStop(1, "rgba(255,255,255,0)");
  g.fillStyle = gr; g.fillRect(0, 0, 128, 128);
});
const haloTex = () => ctex("sunHalo", 256, 256, (g) => {
  const im = g.createImageData(256, 256);
  for (let y = 0; y < 256; y++) for (let x = 0; x < 256; x++) {
    const u = Math.hypot(x - 127.5, y - 127.5) / 128;
    const a = (0.55 * Math.exp(-((u / 0.25) ** 2)) + 0.35 * Math.exp(-((u / 0.6) ** 2))) * (1 - Math.min(1, Math.max(0, (u - 0.8) / 0.2)));
    const i = (y * 256 + x) * 4; im.data[i] = im.data[i + 1] = im.data[i + 2] = 255; im.data[i + 3] = Math.round(255 * Math.min(1, a));
  }
  g.putImageData(im, 0, 0);
});

/** every lens position that films `set`: centre, sides and top of frame (blockers there are left out by build.ts) */
const sightLines = (set: SetName, extra: View[] = []): Ray[] => {
  const out: Ray[] = [];
  const push = (c: Cam) => {
    const o = V(...c.pos), look = V(...c.look), fw = look.clone().sub(o), len = fw.length();
    fw.normalize();
    const rt = fw.clone().cross(V(0, 1, 0)).normalize(), up = rt.clone().cross(fw);
    const ty = Math.tan((c.fov * Math.PI) / 360), tx = ty * (9 / 16);
    for (const [sx, sy] of [[0, 0], [-0.6, 0], [0.6, 0], [0, 0.6], [0, -0.4]])
      out.push({ o, d: fw.clone().addScaledVector(rt, sx * tx).addScaledVector(up, sy * ty), len, core: sx === 0 && sy === 0 });
  };
  // fly-through frames (Cam.cull === false) never cull: the lens passes pillars / doorways on purpose
  for (const s of SHOTS) if (s.set === set) for (let f = s.a - 8; f < s.b + 8; f += 3) { const c = camAt(s.id, Math.max(0, f)); if (c.cull !== false) push(c); }
  for (const v of extra) push({ pos: v.pos, look: v.look, fov: v.fov ?? 40, roll: 0 });
  return out;
};

const STAR_N = 1400;
export class World {
  root = new THREE.Group();
  /** the SILVER rectangles the stage asked for this frame (Queen.tsx hands them to the SilverEffect) */
  silver: SilverRect[] = [];
  private kit: Kit;
  private sets = new Map<SetName, SetInstance>();
  private pool = new Pool();
  private actors: Actor[] = [];
  private fxs: Fx[] = [];
  private hemi: THREE.HemisphereLight; private sun: THREE.DirectionalLight;
  private sky: THREE.Mesh; private skyMat: THREE.ShaderMaterial;
  private stars: THREE.Points; private starMat: THREE.PointsMaterial;
  private fog = new THREE.Fog("#bccbec", 25, 420);
  private sunDisc: THREE.Sprite; private sunHalo: THREE.Sprite;
  private sunCache = new Map<number, THREE.Vector3>();
  private cloudMaps = new Map<LightName, THREE.Texture[]>();
  private clouds: THREE.Mesh[] = [];
  private fg = new Foregrounds(FOREGROUND);
  private frustum = new THREE.Frustum();
  private m4 = new THREE.Matrix4(); private v = new THREE.Vector3(); private sph = new THREE.Sphere();
  private previewViews: View[] = [];
  /** the coin system of this canvas (coins.ts, inherited from Tughlaq: gold coins, dust motes; the casket's gold) */
  readonly coins = new Coins();
  /** the 3D horses of this canvas (animals.ts, owner CAST): scenes place them with horseCue() */
  readonly horses = new HorseRig();

  constructor(kit: Kit, previewViews: View[] = []) {
    this.kit = kit;
    this.previewViews = previewViews;
    const R = this.root;
    this.coins.build(kit);
    R.add(this.coins.group);
    R.add(this.horses.group);
    this.skyMat = new THREE.ShaderMaterial({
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
    this.sky = new THREE.Mesh(new THREE.SphereGeometry(1100, 48, 24), this.skyMat);
    this.sky.renderOrder = -1; this.sky.frustumCulled = false; this.sky.layers.set(NOINK);
    R.add(this.sky);
    // stars: a fixed seeded dome (upper sky only), tiny warm-white points, faded toward the horizon glow
    const sp = new Float32Array(STAR_N * 3), sc = new Float32Array(STAR_N * 3);
    for (let i = 0; i < STAR_N; i++) {
      const a = ((((Math.sin(i * 12.9898) * 43758.5453) % 1) + 1) % 1) * Math.PI * 2;
      const u = (((Math.sin(i * 78.233) * 43758.5453) % 1) + 1) % 1, el = Math.asin(0.12 + 0.88 * u);
      sp.set([Math.cos(a) * Math.cos(el) * 1000, Math.sin(el) * 1000, Math.sin(a) * Math.cos(el) * 1000], i * 3);
      const b = 0.45 + 0.55 * ((((Math.sin(i * 3.7) * 9631.17) % 1) + 1) % 1) * u;
      sc.set([b, b * 0.97, b * 0.9], i * 3);
    }
    const sg = new THREE.BufferGeometry();
    sg.setAttribute("position", new THREE.BufferAttribute(sp, 3)); sg.setAttribute("color", new THREE.BufferAttribute(sc, 3));
    this.starMat = new THREE.PointsMaterial({ size: 2.2, sizeAttenuation: false, vertexColors: true, transparent: true, depthWrite: false, fog: false });
    this.stars = new THREE.Points(sg, this.starMat);
    this.stars.renderOrder = -0.9; this.stars.frustumCulled = false; this.stars.layers.set(NOINK);
    R.add(this.stars);
    this.sunDisc = new THREE.Sprite(new THREE.SpriteMaterial({ map: discTex(), color: new THREE.Color(6.0, 4.4, 2.4), fog: false, depthWrite: false }));
    this.sunHalo = new THREE.Sprite(new THREE.SpriteMaterial({ map: haloTex(), color: new THREE.Color(1, 1, 1), fog: false, depthWrite: false, depthTest: true,
      transparent: true, blending: THREE.AdditiveBlending }));
    this.sunDisc.renderOrder = -0.5; this.sunHalo.renderOrder = 5;
    for (const m of [this.sunDisc, this.sunHalo]) { m.frustumCulled = false; m.layers.set(NOINK); R.add(m); }
    this.hemi = new THREE.HemisphereLight("#cfe6ff", "#6c5c8c", 1.1);
    this.sun = new THREE.DirectionalLight("#fff0d6", 2.6);
    this.sun.castShadow = true;
    this.sun.shadow.mapSize.set(4096, 4096);
    R.add(this.hemi, this.sun, this.sun.target);
    for (let i = 0; i < 9; i++) {
      const a = (i / 9) * Math.PI * 2 + 0.3, d = 620 + (i % 3) * 60;
      const m = new THREE.Mesh(new THREE.PlaneGeometry(1, 1), new THREE.MeshBasicMaterial({ color: new THREE.Color(1.1, 1.1, 1.1), transparent: true, depthWrite: false, fog: false }));
      const w = 130 + (i % 4) * 30;
      m.position.set(Math.cos(a) * d, 120 + (i % 4) * 38, Math.sin(a) * d); m.scale.set(w, w / 2, 1);
      m.layers.set(NOINK);
      this.clouds.push(m); R.add(m);
    }
    R.add(this.fg.root); // foreground framing objects / wipes (transit.ts), built on first use
  }

  private cloudsFor(light: LightName) {
    let m = this.cloudMaps.get(light);
    if (!m) { m = [0, 1, 2, 3].map((k) => cloudHD(k, lookOf(light).cloud)); this.cloudMaps.set(light, m); }
    return m;
  }

  private lru: SetName[] = [];
  /** build the set on first use; only `name` is visible afterwards. At most 2 sets stay built per canvas (Remotion
   *  renders contiguous frame ranges, so a tab walks through the places in order): evicted sets free their geometry
   *  (materials and painted textures are shared caches and stay). */
  private useSet(name: SetName) {
    let s = this.sets.get(name);
    this.lru = [name, ...this.lru.filter((n) => n !== name)];
    while (this.lru.length > 2) {
      const old = this.lru.pop()!, os = this.sets.get(old);
      if (os) {
        os.root.traverse((o) => { const m = o as THREE.Mesh; if (m.geometry) m.geometry.dispose(); });
        this.root.remove(os.root); this.sets.delete(old);
      }
    }
    if (!s) {
      const rays = sightLines(name, this.previewViews);
      setSight(rays);
      s = SET_MODULES[name].build({ kit: this.kit, rays });
      setSight([]);
      this.sets.set(name, s);
      this.root.add(s.root);
    }
    for (const [n, x] of this.sets) x.root.visible = n === name;
    return s;
  }

  /** camera-relative sun, frozen per shot (or per preview key) */
  private shotSun(key: number, views: Cam[], L: LightPreset) {
    let v = this.sunCache.get(key);
    if (v) return v;
    let fx = 0, fz = 0;
    for (const c of views) { const x = c.look[0] - c.pos[0], z = c.look[2] - c.pos[2], n = Math.hypot(x, z) || 1; fx += x / n; fz += z / n; }
    const n = Math.hypot(fx, fz) || 1; fx /= n; fz /= n;
    const az = THREE.MathUtils.degToRad(L.az), el = THREE.MathUtils.degToRad(L.el);
    const hx = fx * Math.cos(az) - fz * Math.sin(az), hz = fz * Math.cos(az) + fx * Math.sin(az);
    v = new THREE.Vector3(hx * Math.cos(el), Math.sin(el), hz * Math.cos(el)).normalize();
    this.sunCache.set(key, v);
    return v;
  }

  private actor(i: number) { while (this.actors.length <= i) this.actors.push(new Actor(this.root)); return this.actors[i]; }
  private fx(i: number) { while (this.fxs.length <= i) this.fxs.push(new Fx(this.root)); return this.fxs[i]; }

  /** a shot of the film */
  /** `as`: a STAGED time dissolve layer (transit.ts LayerAs): its light, the shot whose staging it shows, and the light
   *  each set group is dressed by (SetFrame.dress); camera and sun stay this shot's */
  update(id: number, f: number, cam: THREE.PerspectiveCamera, scene: THREE.Scene, as?: LayerAs) {
    const s = shotById(id), sg = camSeg(id, f);
    // the sun's heading is the mean heading of the whole joined run this shot belongs to (frozen: a join never relights);
    // a run holding an ORBIT (shot 5) takes its first lens's heading instead: the mean of a half circle is arbitrary, and
    // the sun must stay put in the WORLD while the lens goes round (its override az is set against that first lens)
    const views: Cam[] = [];
    if (!this.sunCache.has(sg.key * 100)) {
      if (ORBITS.some((o) => o.f0 < sg.b && o.f1 > sg.a)) views.push(camAt(sg.ids[0], sg.a));
      else for (const sid of sg.ids) { const sh = shotById(sid); for (let k = sh.a; k < sh.b; k += 3) views.push(camAt(sid, k)); }
    }
    return this.frame(s.set, as?.light ?? s.light, id, f, camAt(id, f), views, sg.key * 100, cam, scene, s, sg.sun, as ? shotById(as.stage) : undefined, as?.dress);
  }
  /** set preview (QueenPreview composition): one set, one light, one fixed view, story time t */
  preview(set: SetName, light: LightName, view: View, t: number, cam: THREE.PerspectiveCamera, scene: THREE.Scene) {
    const c: Cam = { pos: view.pos, look: view.look, fov: view.fov ?? 40, roll: view.roll ?? 0 };
    return this.frame(set, light, 0, Math.round(t * FPS), c, [c], -1, cam, scene, null);
  }

  private frame(setName: SetName, light: LightName, id: number, f: number, c: Cam, views: Cam[], sunKey: number,
    cam: THREE.PerspectiveCamera, scene: THREE.Scene, shot: ShotDef | null, sunOver?: { az?: number; el?: number }, stageShot?: ShotDef, dress?: SetFrame["dress"]) {
    const t = f / FPS, K = lookOf(light), L0 = lightOf(light);
    const L = sunOver ? { ...L0, az: sunOver.az ?? L0.az, el: sunOver.el ?? L0.el } : L0;
    const mod = SET_MODULES[setName], ownSky = mod.SKY === "own";
    cam.position.set(...c.pos); cam.up.set(0, 1, 0); cam.lookAt(...c.look); cam.rotateZ(c.roll);
    cam.fov = c.fov; cam.near = 0.1; cam.far = mod.FAR ?? FAR_DEFAULT; cam.updateProjectionMatrix(); cam.updateMatrixWorld();
    const focus = V(...c.look), dist = cam.position.distanceTo(focus);
    cam.layers.enable(NOINK);
    const set = this.useSet(setName);
    // ---- light rig ----
    const sunDir = this.shotSun(sunKey === -1 ? -1e6 - Math.round(c.pos[0] * 7 + c.pos[2] * 13) : sunKey, views, L);
    this.hemi.color.set(L.sky); this.hemi.groundColor.set(L.ground); this.hemi.intensity = L.hemiI;
    this.sun.color.set(L.sunCol); this.sun.intensity = L.sunI;
    let Rr = THREE.MathUtils.clamp(dist * 1.15 + 7, 12, L.el < 12 ? 300 : 95);
    if (L.el < 12) Rr = Math.max(Rr, 30);
    this.sun.position.copy(focus).addScaledVector(sunDir, 220); this.sun.target.position.copy(focus);
    const sc = this.sun.shadow.camera;
    sc.left = -Rr; sc.right = Rr; sc.top = Rr; sc.bottom = -Rr; sc.near = 20; sc.far = 480; sc.updateProjectionMatrix();
    this.sun.shadow.bias = L.bias; this.sun.shadow.normalBias = L.normalBias * (Rr / 12);
    // SetModule.CARD_SHADOWS false: the cards (NOINK) stay out of the sun's shadow map. Under VSM three draws every
    // shadow RECEIVER into the map, so cards shade the sun even with castShadow off. They still receive. (Any mask
    // bit above 0 makes three use this mask; 1 = the default: the camera's layers.)
    sc.layers.mask = mod.CARD_SHADOWS === false ? ~(1 << NOINK) : 1;
    // the frame the set and the cast see (built before the light so the set's dim() hook can read it)
    const right = V(0, 0, 0).setFromMatrixColumn(cam.matrixWorld, 0);
    const info = { pos: cam.position, right, sun: sunDir };
    const out: Stage = newStage();
    const fr: SetFrame = { id, f, t, light, cam, info, out, dress };
    // optional per-frame dimming by the set (SetInstance.dim: 1 = normal); characters are dimmed a bit less
    const dimK = Math.max(0, set.dim?.(fr) ?? 1);
    TONE.uLitCol.value.set(...L.lit).multiplyScalar(dimK); TONE.uShadeCol.value.set(...L.shade).multiplyScalar(dimK); TONE.uShadeLift.value.set(...L.lift).multiplyScalar(dimK);
    TONE.uLambert.value = L.lambert; TONE.uSideK.value = L.sideK; TONE.uTerm.value = L.term; TONE.uBounce.value.set(...K.bounce); TONE.uSat.value = K.sat;
    CHAR.uCharTint.value.set(...L.charTint).multiplyScalar(Math.sqrt(dimK)); CHAR.uCharShade.value = L.charShade; CHAR.uGrad.value = L.charGrad;
    CHAR.uBodyGrad.value = L.bodyGrad; CHAR.uSideTint.value.set(...L.sideTint);
    CARD_K.uGlowCard.value = L.glowCard;
    // ---- sky, stars, fog, sun disc, clouds, water ----
    const su = this.skyMat.uniforms;
    K.sky.c.forEach((h, i) => untone(h, su["c" + i].value));
    const e = K.sky.e.map((deg) => THREE.MathUtils.degToRad(deg));
    su.e.value.set(e[1], e[2], e[3], e[4]);
    this.sky.position.copy(cam.position);
    this.stars.position.copy(cam.position);
    // a set with its own sky (SetModule.SKY "own": the sea) hides the shared dome, stars, sun disc and cloud cards
    this.sky.visible = !ownSky;
    this.stars.visible = !ownSky && (K.stars ?? 0) > 0; this.starMat.opacity = K.stars ?? 0;
    untone(L.fog, this.fog.color); this.fog.near = L.fogNear; this.fog.far = L.fogFar;
    scene.fog = this.fog; scene.background = null;
    const showSun = !ownSky && L.sunDisc !== "#000000" && L.el < 30;
    this.sunDisc.visible = this.sunHalo.visible = showSun;
    if (showSun) {
      this.sunDisc.position.copy(cam.position).addScaledVector(sunDir, 900);
      this.sunDisc.scale.setScalar(2 * 900 * Math.tan(THREE.MathUtils.degToRad(1.7)));
      this.sunHalo.position.copy(this.sunDisc.position); this.sunHalo.scale.setScalar(2 * 900 * Math.tan(THREE.MathUtils.degToRad(24)));
      (this.sunHalo.material as THREE.SpriteMaterial).color.set(L.sunDisc).multiplyScalar(0.7);
    }
    const cm = this.cloudsFor(light);
    for (let i = 0; i < this.clouds.length; i++) {
      const m = this.clouds[i], mat = m.material as THREE.MeshBasicMaterial;
      m.lookAt(cam.position.x, m.position.y, cam.position.z);
      mat.map = cm[i % 4]; mat.needsUpdate = true;
      m.visible = !ownSky && (K.clouds ?? light !== "night");
    }
    setWaterLook(light, t);
    // ---- foreground framing objects ----
    this.fg.update(this.kit, shot, f);
    // ---- set + cast + coins ----
    setCastLight(light, sunDir);
    set.update(fr);
    if (shot) stage(stageShot ?? shot, t, f, info, out);
    this.silver = out.silver;
    this.coins.update({ ...fr, set: setName });
    this.horses.update(fr);
    // ---- lamp glows: the MAXG nearest to the focus, in view space ----
    const glows: GlowPoint[] = [...(set.glows?.(fr) ?? []), ...out.glows];
    const near = focus.clone().lerp(cam.position, 0.35);
    glows.sort((a, b) => near.distanceToSquared(this.v.set(...a.p)) - near.distanceToSquared(this.v.set(...b.p)));
    const n = Math.min(MAXG, glows.length);
    // glows near the cutoff fade by their distance to the first dropped one, so nothing pops as the lens moves
    const dCut = glows.length > MAXG ? near.distanceTo(this.v.set(...glows[MAXG].p)) : Infinity;
    for (let i = 0; i < n; i++) {
      const g = glows[i], d = near.distanceTo(this.v.set(...g.p));
      const fade = dCut === Infinity ? 1 : Math.min(1, Math.max(0, (dCut - d) / (0.3 * dCut + 1e-3)));
      GLOW.uGlowPos.value[i].set(...g.p).applyMatrix4(cam.matrixWorldInverse);
      GLOW.uGlowCol.value[i].set(...g.col).multiplyScalar(L.glow * fade);
      GLOW.uGlowR.value[i] = Math.max(0.05, g.r);
    }
    GLOW.uGlowN.value = L.glow > 0 ? n : 0;
    lookFrame({ scene, light, L, dimK, sun: this.sun, sunDir, shadowR: Rr });
    // ---- cards + fx ----
    this.frustum.setFromProjectionMatrix(this.m4.multiplyMatrices(cam.projectionMatrix, cam.matrixWorldInverse));
    let ai = 0;
    const used: Actor[] = [];
    for (const p of out.places) {
      const sc2 = p.scale ?? 1;
      // custom cards (cloak 23 m, effigy, elephants) can reach far from their anchor: cull on the whole card
      const rad = p.card ? Math.hypot(p.card[0], p.card[1]) * SU * sc2 : 3.5 * sc2;
      if (!this.frustum.intersectsSphere(this.sph.set(this.v.set(p.x, p.y + (p.card ? 0 : 1.1 * sc2), p.z), rad))) continue;
      const a = this.actor(ai++);
      const [w, h, k] = p.size ?? [300, 500, 0.5];
      a.r = this.pool.req(p.key, w, h, k, p.draw);
      a.mesh.geometry = p.card ? cardGeo(...p.card) : a.base;
      a.mesh.visible = true;
      a.mesh.position.set(p.x, p.y, p.z);
      a.mesh.rotation.set(0, p.yaw ?? Math.atan2(cam.position.x - p.x, cam.position.z - p.z), p.roll ?? 0);
      a.mesh.scale.set((p.mirror ? -sc2 : sc2) * (p.sx ?? 1), sc2 * (p.sy ?? 1), sc2);
      a.mesh.castShadow = p.shadow ?? L.actorShadow;
      (a.mat.userData.headV as { value: number }).value = p.headV ?? (p.card ? 2 : 0.58);
      used.push(a);
    }
    for (let i = ai; i < this.actors.length; i++) this.actors[i].mesh.visible = false;
    let fi = 0;
    const fused: Fx[] = [];
    for (const p of out.fx) {
      if (!this.frustum.intersectsSphere(this.sph.set(this.v.set(p.x, p.y, p.z), Math.max(p.w, p.h)))) continue;
      const e = this.fx(fi++);
      e.r = this.pool.req(p.key, p.cw, p.ch, 1, p.draw);
      e.use(p.mode ?? (p.soft ? "soft" : "cut"), p.gain ?? 1);
      e.mesh.visible = true;
      e.mesh.position.set(p.x, p.y, p.z);
      if (p.flat) e.mesh.rotation.set(-Math.PI / 2, 0, p.rot ?? 0);
      else if (p.yawOnly) e.mesh.rotation.set(0, Math.atan2(cam.position.x - p.x, cam.position.z - p.z), p.rot ?? 0);
      else { e.mesh.quaternion.copy(cam.quaternion); e.mesh.rotateZ(p.rot ?? 0); }
      e.mesh.scale.set(p.w, p.h, 1);
      fused.push(e);
    }
    for (let i = fi; i < this.fxs.length; i++) this.fxs[i].mesh.visible = false;
    this.pool.flush();
    for (const a of used) a.bind();
    for (const e of fused) e.bind();
    return focus;
  }
}
export { Pen };
