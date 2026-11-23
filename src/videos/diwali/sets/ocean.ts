// KSHIRA SAGARA, the cosmic ocean of milk (shot 8, light "cosmic"): a pastel milky sea with soft rolling swells
// (vertex-animated, calm in a ring around the lotus so the floating pads stay put), the giant pink lotus Lakshmi
// stands on, two lily pads for the Gaja elephants (behind her, either side), and far back Mount Mandara with the
// serpent Vasuki coiled round it (the churning) among pastel clouds.
// Beat ("the goddess of wealth who rose from the churning ocean"): the bud surfaces on "goddess" and opens round
// Lakshmi by "who" (the stage reveals her on "wealth"); on "rose" the whole flower surges up out of the milk on its
// stem with a splash ring (the stage's camera rises with it). lotusAt(t) gives the pod top where Lakshmi stands.
import * as THREE from "three";
import { Batch, lam, V } from "../build";
import { NOINK } from "../ink";
import { twoTone } from "../shade";
import { hh, clamp01, smooth } from "../timing";
import { ctex, rng, cloudHD } from "../paint";
import { oceanMaterial, OCEAN_U, swellAt } from "../water";
import { wtx, lazy, TRS, lathe, curve, flat } from "./temples";
import { GiantLotus, lilyPad, pondLotus } from "./lotus";
import type { SetModule, SetInstance, SetCtx, V3, GlowPoint } from "./types";

// ---------------- timing (words, lazily) ----------------
const LEAD = 2 / 30;
/** word-tied beat times of the ocean shot (story seconds) */
export const oceanT = lazy(() => {
  const goddess = wtx("goddess", "lakshmi", 20.66), wealth = wtx("wealth", "goddess", 21.04), who = wtx("who", "wealth", 21.22);
  const rose = wtx("rose", "goddess", 21.4), churning = wtx("churning", "rose", 21.98), ocean = wtx("ocean", "rose", 22.3);
  return {
    goddess, wealth, who, rose, churning, ocean,
    riseA: goddess - 0.32, riseB: wealth + 0.06,   // the bud surfaces and settles afloat
    openA: goddess + 0.06, openB: who + 0.12,      // the petals open round Lakshmi
    surgeA: rose - LEAD - 0.04, surgeB: rose + 0.5, // "rose": the flower surges up out of the milk on its stem
  };
});
const TT = oceanT;
const SINK = -4.4;                  // lotus base depth before it rises
const FLOAT = 0.12;                 // lotus base height once afloat
const SURGE = 1.35;                 // how far the flower rises out of the milk on "rose"
const calm = (x: number, z: number) => { const r = Math.hypot(x, z); return smooth((r - 11) / 16) * (1 - smooth((r - 55) / 23)); };
/** ease-out with a small (~4 %) overshoot */
const backOut = (s: number) => { const u = clamp01(s) - 1; return 1 + 2 * u * u * u + u * u; };
const lotusPose = (t: number) => {
  const T = TT(), a = clamp01((t - T.riseA) / (T.riseB - T.riseA));
  const k = 1 - Math.pow(1 - a, 3) + 0.05 * Math.sin(Math.PI * a) * (1 - a);
  const surge = SURGE * backOut((t - T.surgeA) / (T.surgeB - T.surgeA));
  const y = SINK + (FLOAT - SINK) * k + surge + 0.04 * Math.sin(t * 1.4) * a;
  const open = smooth((t - T.openA) / (T.openB - T.openA));
  return { y, open, surge: surge / SURGE };
};
const LOTUS_S = 0.7;                // giant lotus scale: ~6.6 m across when open
const POD_TOP = 0.64 * 0.75 * LOTUS_S;
/** pod top (where Lakshmi stands), the petals' opening 0..1 and the surge 0..1; under the milk (y < 0) early on */
export const lotusAt = (t: number): { p: V3; open: number; surge: number } => { const l = lotusPose(t); return { p: [0, l.y + POD_TOP, 0], open: l.open, surge: l.surge }; };

// ---------------- views + marks ----------------
// The elephants stand behind Lakshmi either side (heads toward her, rears cropped by the 9:16 frame); with the lens
// at ~3 m their raised trunks rise beside her shoulders and Mandara + Vasuki fill the sky above her halo.
const PADX = 3.0, PADZ = -6.0, PADR = 2.3;
/** the elephants' pads rise this far with the flower's surge (stage: elephant feet at mark y + PAD_SURGE x surge) */
export const PAD_SURGE = 1.15;
const VIEWS = {
  default: { pos: [0, 2.75, 10.2] as V3, look: [0, 1.95, 0] as V3, fov: 40 },
  /** the flower afloat: Lakshmi's face ~41 % down the frame, the elephants' heads either side, Mandara above */
  rise_a: { pos: [0, 2.75, 10.2] as V3, look: [0, 1.95, 0] as V3, fov: 40 },
  /** after the surge: the lens has risen with her (face ~36 %, crown ~25 %) */
  rise_b: { pos: [0, 3.45, 9.6] as V3, look: [0, 3.0, 0] as V3, fov: 36 },
  rise: { pos: [0, 2.75, 10.2] as V3, look: [0, 1.95, 0] as V3, fov: 40 },
  wide: { pos: [0, 8.5, 27] as V3, look: [0, 4.2, -3] as V3, fov: 50 },
};
const MARKS: Record<string, V3> = { elephantL: [-PADX, 0.16, PADZ], elephantR: [PADX, 0.16, PADZ], lakshmi: [0, FLOAT + POD_TOP, 0] };

/** painted-swell clock for the calm ring round the lotus */
const RIP_T = { value: 0 };

// ---------------- far scenery ----------------
const MZ = -430, MX = -18;          // Mount Mandara (fog off; hazy pastel colours instead: it sits beyond the fog far)
const hazy = (key: string, col: string) => {
  const m = twoTone(new THREE.MeshLambertMaterial({ color: col, fog: false }), 0.8);
  m.name = key; return m;
};
const snakeTex = () => ctex("oc_vasuki", 512, 128, (g) => {
  g.fillStyle = "#43a39c"; g.fillRect(0, 0, 512, 128);
  g.fillStyle = "#f3e2b8"; g.fillRect(0, 48, 512, 32);                              // belly stripe
  g.fillStyle = "rgba(255,240,200,0.45)"; for (let x = 6; x < 512; x += 12) g.fillRect(x, 52, 2, 24);
  for (let x = 0; x < 512; x += 40) for (const y of [16, 112]) {                     // diamond back pattern
    g.fillStyle = "#3f8790"; g.beginPath(); g.moveTo(x, y); g.lineTo(x + 20, y - 12); g.lineTo(x + 40, y); g.lineTo(x + 20, y + 12); g.closePath(); g.fill();
    g.fillStyle = "#9fd6c8"; g.beginPath(); g.moveTo(x + 12, y); g.lineTo(x + 20, y - 5); g.lineTo(x + 28, y); g.lineTo(x + 20, y + 5); g.closePath(); g.fill();
  }
});
/** b: static far hills; spin: Mount Mandara + Vasuki (built in world coordinates into a group that turns about the
 *  mountain's axis: the churning) */
const buildMandara = (b: Batch, spin: Batch) => {
  // mountain: faceted rounded peak (flat normals: two-tone lit / shade planes like the reference rocks)
  const H = 125, R = 42, pts: [number, number][] = [];
  for (let i = 0; i <= 16; i++) {
    const s = i / 16, rr = R * Math.pow(1 - Math.pow(s, 1.6), 0.62) * (1 + 0.05 * Math.sin(i * 2.7));
    pts.push([Math.max(rr, 0.01), H * s]);
  }
  pts.push([0, H]);
  const mg = flat(lathe(pts, 14));
  spin.add(mg, hazy("oc_rock", "#b98cc6"), TRS(MX, -2, MZ));
  for (const [dx, dz, s] of [[-110, 40, 0.45], [100, 30, 0.4], [-190, -60, 0.6], [180, -40, 0.55]] as const)
    b.add(mg, hazy("oc_rock2", "#cba4d2"), TRS(MX + dx, -2, MZ + dz, dx * 0.1, s, s * 0.8, s));
  // Vasuki: 3 coils round the mountain, rising; head with hood at the top, tail into the sea
  const coil: THREE.Vector3[] = [];
  const N = 120;
  for (let i = 0; i <= N; i++) {
    const s = i / N, y = 20 + s * 62, a = s * Math.PI * 2 * 2.2 - 1.0;
    const rm = R * Math.pow(1 - Math.pow(y / H, 1.6), 0.62) + 9;
    coil.push(V(MX + Math.sin(a) * rm, y, MZ + Math.cos(a) * rm));
  }
  const top = coil[coil.length - 1], bot = coil[0];
  // head end: the neck dips off the top coil and the hood rears beside the peak, spread toward the sea (kept low enough
  // to sit whole inside the top right of rise_a / rise_b); the tail end slides down into the milk
  const headEnd = new THREE.CatmullRomCurve3([top, V(top.x + 18, top.y + 6, top.z + 22), V(MX + 46, 64, MZ + 40), V(MX + 50, 70, MZ + 46)]);
  const tailEnd = new THREE.CatmullRomCurve3([bot, V(bot.x - 40, bot.y - 10, bot.z + 26), V(bot.x - 120, 8, bot.z + 40), V(bot.x - 190, -6, bot.z + 46)]);
  const snake = hazy("oc_snake", "#ffffff");
  (snake as THREE.MeshLambertMaterial).map = snakeTex();
  spin.add(new THREE.TubeGeometry(new THREE.CatmullRomCurve3(coil), 240, 8.5, 16, false), snake);
  spin.add(new THREE.TubeGeometry(headEnd, 80, 8.0, 14, false), snake);
  spin.add(new THREE.TubeGeometry(tailEnd, 80, 7.2, 14, false), snake);
  const hp = headEnd.getPoint(1);
  const hoodG = new THREE.SphereGeometry(1, 24, 16).scale(17, 21, 4.5);
  spin.add(hoodG, hazy("oc_hood", "#3a9a96"), new THREE.Matrix4().compose(V(hp.x, hp.y + 6, hp.z - 2), new THREE.Quaternion().setFromEuler(new THREE.Euler(-0.15, -0.25, 0)), V(1, 1, 1)));
  const hoodIn = new THREE.SphereGeometry(1, 20, 14).scale(11, 15, 2.5);
  spin.add(hoodIn, hazy("oc_hoodIn", "#f2d8a4"), new THREE.Matrix4().compose(V(hp.x - 0.6, hp.y + 4, hp.z + 1.8), new THREE.Quaternion().setFromEuler(new THREE.Euler(-0.15, -0.25, 0)), V(1, 1, 1)));
  spin.add(new THREE.SphereGeometry(1, 16, 12).scale(7.5, 6, 10), hazy("oc_head", "#45a29a"), TRS(hp.x - 1.5, hp.y + 17, hp.z + 6));
};

// ---------------- sparkles ----------------
const SPK_VS = /* glsl */ `
attribute float aBorn; attribute float aSeed;
uniform float uTime; uniform float uPx; uniform float uRise; uniform float uT0; uniform float uDur;
varying float vA;
void main() {
  float age = uTime - (uT0 + aBorn * uDur), life = 0.7 + aSeed * 0.7;
  float k = clamp(age / life, 0.0, 1.0);
  vA = (age > 0.0 && age < life) ? sin(3.14159 * k) : 0.0;
  vec3 p = position + vec3(0.0, uRise + age * (0.6 + aSeed), 0.0);
  vec4 mv = modelViewMatrix * vec4(p, 1.0);
  gl_Position = projectionMatrix * mv;
  gl_PointSize = vA > 0.0 ? (0.05 + 0.06 * aSeed) * uPx / max(-mv.z, 0.1) * (0.6 + 0.4 * vA) : 0.0;
}`;
const SPK_FS = /* glsl */ `
uniform sampler2D uMap; uniform vec3 uCol;
varying float vA;
void main() {
  vec4 t = texture2D(uMap, gl_PointCoord);
  if (t.a * vA < 0.01) discard;
  gl_FragColor = vec4(uCol * t.a * vA, 1.0);
}`;
const starTex = () => ctex("oc_star", 64, 64, (g) => {
  const gr = g.createRadialGradient(32, 32, 0, 32, 32, 32); gr.addColorStop(0, "rgba(255,255,255,1)"); gr.addColorStop(0.25, "rgba(255,255,255,0.5)"); gr.addColorStop(1, "rgba(255,255,255,0)");
  g.fillStyle = gr; g.fillRect(0, 0, 64, 64);
  g.fillStyle = "rgba(255,255,255,0.9)";
  g.beginPath(); g.moveTo(32, 0); g.lineTo(35, 29); g.lineTo(64, 32); g.lineTo(35, 35); g.lineTo(32, 64); g.lineTo(29, 35); g.lineTo(0, 32); g.lineTo(29, 29); g.closePath(); g.fill();
});

export const SET: SetModule = {
  name: "ocean",
  KENNEY: [],
  VIEWS,
  MARKS,
  build: (_ctx: SetCtx): SetInstance => {
    const root = new THREE.Group(), b = new Batch(), r = rng(91);
    // ---- the sea: dense grid near the lotus (swells), flat far ring (normals only) ----
    const sea = oceanMaterial("#f5ddd0", "#cc6aa0", "#e6a6bd");
    const prev = sea.onBeforeCompile;
    sea.onBeforeCompile = (sh, rr) => {
      prev.call(sea, sh, rr);
      sh.uniforms.uRipT = RIP_T;
      sh.vertexShader = sh.vertexShader.replace("vec3 transformed = vec3(position.x, position.y + swH, position.z);",
        "float swR = length(position.xz); float swF = smoothstep(11.0, 27.0, swR) * (1.0 - smoothstep(55.0, 78.0, swR));\n vec3 transformed = vec3(position.x, position.y + swH * swF, position.z);");
      // the calm ring (flat, so the pads stay put) gets painted swells instead: rings running out from the lotus with
      // trough / crest shading and a thin white foam line on each crest (else it reads as a featureless fog band)
      sh.fragmentShader = sh.fragmentShader.replace("#include <common>", "#include <common>\nuniform float uRipT;").replace(
        "diffuseColor.rgb = mix(oc, uFa, smoothstep(40.0, 260.0, od));", `{
    float cr = length(vOW.xz), ck = 1.0 - smoothstep(12.0, 26.0, cr), an = atan(vOW.z, vOW.x);
    float ph = cr * 1.25 - uRipT * 1.7 + 0.55 * sin(an * 3.0 + cr * 0.35) + 0.3 * sin(an * 7.0 - cr * 0.8);
    float sw = sin(ph);
    oc = mix(oc, mix(uTr, uCr, smoothstep(-0.85, 0.85, sw)), 0.85 * ck);
    oc = mix(oc, vec3(1.0), 0.85 * ck * smoothstep(0.9, 0.95, sw));
  }
  diffuseColor.rgb = mix(oc, uFa, smoothstep(40.0, 260.0, od));`);
    };
    sea.customProgramCacheKey = () => "ocean4calmrip";
    const near = new THREE.PlaneGeometry(260, 260, 320, 320).rotateX(-Math.PI / 2);
    const nm = new THREE.Mesh(near, sea); nm.layers.set(NOINK); nm.receiveShadow = true; nm.frustumCulled = false; root.add(nm);
    const farG = new THREE.RingGeometry(120, 2400, 128, 8).rotateX(-Math.PI / 2);
    const fm = new THREE.Mesh(farG, sea); fm.layers.set(NOINK); fm.position.y = -0.06; fm.frustumCulled = false; root.add(fm);
    // ---- giant lily pads for the elephants: they surge up on their own stems with the flower on "rose" (else the
    //      open lotus, risen 1.35 m, would hide the elephants behind it) ----
    const pb = new Batch();
    const stemM = lam("oc_stem", () => ({ color: "#3f9a46", emissive: new THREE.Color(0.02, 0.07, 0.02) }));
    const padGroups = [-1, 1].map((s) => {
      const g = new THREE.Group(), gb = new Batch();
      lilyPad(gb, s * (PADX + 0.4), 0.06, PADZ, PADR, s < 0 ? -0.4 : Math.PI + 0.4, s < 0 ? 0.2 : 0.8);
      gb.add(lathe([[0.3, -4.5], [0.24, -1.2], [0.3, -0.1], [0.6, 0.05], [0, 0.05]], 14), stemM, TRS(s * (PADX + 0.4), 0, PADZ));
      gb.build(g); root.add(g);
      return g;
    });
    // smaller pads and pond lotuses dot the milk BEHIND and beside the flower (never between the lens and Lakshmi:
    // a pad near the lens turns into a green blob at the frame edge)
    for (let i = 0; i < 12; i++) {
      const a = r() * Math.PI * 2, d = 5 + r() * 12, x = Math.cos(a) * d, z = Math.sin(a) * d * 0.7 - 3;
      if (z > -1.5 && Math.abs(x) < 6) continue;
      lilyPad(pb, x, 0.05, z, 0.8 + r() * 1.1, r() * 6.28, r());
    }
    for (let i = 0; i < 7; i++) {
      const a = 3.6 + i * 0.37, d = 8 + (i % 3) * 3.5, x = Math.cos(a) * d * (i % 2 ? 1 : -1), z = Math.sin(a) * d * 0.8 - 2;
      pondLotus(pb, x, 0.04, z, 2.6 + (i % 2), 0.7 + 0.1 * (i % 3), i % 3 ? "pink" : "white", a);
    }
    pb.build(root);
    // ---- Mandara + Vasuki (the mountain and the serpent turn slowly about its axis: the churning) ----
    const spinB = new Batch(), spinG = new THREE.Group(), spinIn = new THREE.Group();
    spinG.position.set(MX, 0, MZ); spinIn.position.set(-MX, 0, -MZ); spinG.add(spinIn); root.add(spinG);
    buildMandara(b, spinB);
    b.build(root); spinB.build(spinIn);
    const snakeMap = snakeTex();
    // pastel cloud banks round the mountain (NOINK sprites, unfogged)
    const pal = { lit: "#fff6ee", mid: "#ffc4dc", shade: "#bb90e0" };
    for (let i = 0; i < 9; i++) {
      const m = new THREE.Mesh(new THREE.PlaneGeometry(1, 1), new THREE.MeshBasicMaterial({ map: cloudHD(i % 4, pal), transparent: true, depthWrite: false, fog: false, color: new THREE.Color(1.05, 1.02, 1.04) }));
      const x = MX + (i - 4) * 78 + (hh(i, 3) - 0.5) * 40, y = 6 + hh(i, 4) * 26 + (Math.abs(i - 4) > 2 ? 30 * hh(i, 7) : 0), w = 100 + hh(i, 5) * 80;
      m.position.set(x, y, MZ + 50 + hh(i, 6) * 60); m.scale.set(w, w / 2, 1); m.layers.set(NOINK); m.renderOrder = -0.4;
      root.add(m);
    }
    // ---- the lotus (+ its thick stem, which only shows when the flower surges out of the milk) ----
    const lotus = new GiantLotus(LOTUS_S);
    const stem = new THREE.Mesh(lathe([[0.32, -6.5], [0.26, -3], [0.22, -0.7], [0.27, -0.3], [0.48, -0.06], [0, -0.06]], 18), stemM);
    stem.castShadow = true; stem.receiveShadow = true;
    lotus.group.add(stem);
    root.add(lotus.group);
    // foam ring where the lotus breaks the surface
    const foamT = ctex("oc_foam", 256, 256, (g) => {
      const gr = g.createRadialGradient(128, 128, 60, 128, 128, 128);
      gr.addColorStop(0, "rgba(255,255,255,0)"); gr.addColorStop(0.55, "rgba(255,255,255,0.95)"); gr.addColorStop(0.75, "rgba(255,248,250,0.6)"); gr.addColorStop(1, "rgba(255,255,255,0)");
      g.fillStyle = gr; g.fillRect(0, 0, 256, 256);
    });
    const foam = new THREE.Mesh(new THREE.PlaneGeometry(1, 1).rotateX(-Math.PI / 2), new THREE.MeshBasicMaterial({ map: foamT, transparent: true, depthWrite: false, color: new THREE.Color(1.15, 1.12, 1.14) }));
    foam.layers.set(NOINK); foam.renderOrder = 3; root.add(foam);
    const collar = new THREE.Mesh(foam.geometry, (foam.material as THREE.MeshBasicMaterial).clone());
    collar.layers.set(NOINK); collar.renderOrder = 3; root.add(collar);
    // sparkles: born while the petals open and the flower surges, drifting up round it (small and few: big ones turn
    // into soft bokeh discs under the lens blur and veil the goddess)
    const NS = 90, sp = new Float32Array(NS * 3), born = new Float32Array(NS), seed = new Float32Array(NS);
    // (seeds in front of her, |x| < 1.3 and z > -0.8, are skipped: under the lens blur they turn into soft discs on her
    // hands, saree and face)
    for (let i = 0, j = 0; i < NS; i++, j++) {
      let a = hh(j, 1) * Math.PI * 2, d = 1.4 + hh(j, 2) * 3.4;
      while (Math.abs(Math.cos(a) * d) < 1.3 && Math.sin(a) * d * 0.8 - 0.6 > -0.8) { j++; a = hh(j, 1) * Math.PI * 2; d = 1.4 + hh(j, 2) * 3.4; }
      sp.set([Math.cos(a) * d, 0.3 + hh(j, 3) * 2.6, Math.sin(a) * d * 0.8 - 0.6], i * 3); born[i] = hh(j, 4); seed[i] = hh(j, 5);
    }
    const sg = new THREE.BufferGeometry();
    sg.setAttribute("position", new THREE.BufferAttribute(sp, 3)); sg.setAttribute("aBorn", new THREE.BufferAttribute(born, 1)); sg.setAttribute("aSeed", new THREE.BufferAttribute(seed, 1));
    const SU = { uTime: { value: 0 }, uPx: { value: 2600 }, uRise: { value: 0 }, uT0: { value: 0 }, uDur: { value: 1 }, uMap: { value: starTex() }, uCol: { value: new THREE.Vector3(2.8, 2.4, 1.8) } };
    const spk = new THREE.Points(sg, new THREE.ShaderMaterial({ uniforms: SU, vertexShader: SPK_VS, fragmentShader: SPK_FS, transparent: true, depthWrite: false, blending: THREE.AdditiveBlending, fog: false }));
    spk.frustumCulled = false; spk.layers.set(NOINK); spk.renderOrder = 7;
    spk.onBeforeRender = (rd, _s, cam) => { const rt = rd.getRenderTarget(), H = rt ? rt.height : rd.domElement.height; SU.uPx.value = H / (2 * Math.tan(THREE.MathUtils.degToRad((cam as THREE.PerspectiveCamera).fov ?? 40) / 2)); };
    root.add(spk);
    void lam;
    return {
      root,
      update: (fr) => {
        const t = fr.t, T = TT();
        OCEAN_U.uSwT.value = t; OCEAN_U.uSwK.value = 1; RIP_T.value = t;
        // the churning: Mandara turns (0.1 rad/s, square to the camera at "wealth") and Vasuki's scales slide along
        spinG.rotation.y = 0.1 * (t - T.wealth); spinG.updateMatrixWorld(true);
        snakeMap.offset.x = -0.05 * t;
        const L = lotusPose(t);
        lotus.group.position.set(0, L.y, 0);
        lotus.group.rotation.y = 0.15 * Math.sin(t * 0.4);
        lotus.set(L.open, t);
        lotus.group.updateMatrixWorld(true);
        for (const g of padGroups) g.position.y = PAD_SURGE * L.surge;
        // foam: a soft collar where the bud breaks the surface; on "rose" a splash ring races out as the flower
        // surges up, and a small collar stays round the stem
        const surf = clamp01((L.y - SINK + 1.2) / (FLOAT - SINK + 1.2)), sg2 = clamp01((t - T.surgeA) / 0.85);
        foam.visible = surf > 0.55 && sg2 < 1;
        const fr2 = sg2 > 0 ? 2.4 + 4.6 * (1 - (1 - sg2) * (1 - sg2)) : 2.0 + 0.5 * smooth((t - T.riseA) / 0.8);
        foam.scale.set(fr2 * 2, 1, fr2 * 2); foam.position.set(0, 0.08, 0);
        (foam.material as THREE.MeshBasicMaterial).opacity = 0.85 * (1 - sg2 * sg2);
        collar.visible = sg2 > 0.15;
        collar.scale.set(2.2, 1, 2.2); collar.position.set(0, 0.07, 0);
        (collar.material as THREE.MeshBasicMaterial).opacity = 0.8 * smooth((sg2 - 0.15) / 0.4);
        // sparkles: births spread over the opening and the surge (born attribute 0..1 maps onto openA .. surgeB + 0.4)
        SU.uTime.value = t; SU.uT0.value = T.openA - 0.1; SU.uDur.value = T.surgeB + 0.4 - T.openA;
        SU.uRise.value = L.y;
        void swellAt;
      },
      glows: (fr): GlowPoint[] => { const l = lotusAt(fr.t); return [{ p: [l.p[0], l.p[1] + 1, l.p[2]], col: [0.8, 0.55, 0.6], r: 6 }]; },
    };
  },
};
