// Cast review sheet of the Mysore rockets short (composition RocketsCast, owned by CAST): a grid of design cards on a lilac
// ground (inputProps: page, cols, rows, only = name filter, bg). The cards come from sheet.ts.
// Second mode, inputProps.horse3d = { t, yaw, gait, expr, look, blink, rider, sack, cam: [x, y, z], at: [x, y, z],
//   fov }: a 1080 x 1920 three.js test of the 3D horse (animals.ts HorseRig + horseCue) on a sunny ground with the
//   world ink and the neutral tone map, its overlay cards (cartoon eye, rider) through cast.ts's card machinery. It is
//   how CAST checks the 3D path without touching main's world.ts. Rockets additions: coats / cloths (the Mysore
//   cavalry: ["bay", "white", "dark"], rider = R.cavalry), elephant: { gait, rider, mahout, parasol, canopy,
//   riderPose: "letter" | "flick" | "up" } (elephantCue: Hyder in the howdah between the body card and the near wall),
//   bullocks: n (bullockCue). E.g.
//   node scripts/still.mjs src/sandboxes/rockets_cast/index.tsx RocketsCast out/rockets/cast/e3d_ '[{"name":"cu","props":{"horse3d":{"t":0.4,"elephant":{"gait":"idle"},"cam":[0.5,3.3,3.4],"at":[0.25,3.0,0]}}}]'
import React, { useEffect, useMemo, useRef, useState } from "react";
import * as THREE from "three";
import { AbsoluteFill, continueRender, delayRender, getInputProps } from "remotion";
import { ThreeCanvas } from "@remotion/three";
import { useThree } from "@react-three/fiber";
import { EffectComposer } from "@react-three/postprocessing";
import { ToneMappingEffect, ToneMappingMode } from "postprocessing";
import { Pen } from "./toon";
import { SHEET } from "./sheet";
import { HorseRig, horseCue, loadHorse, Gait, elephantCue, bullockCue } from "./animals";
import type { HorseCoat } from "./animals";
import type { FrontOpts } from "./toon";
import { R, crowd } from "./rcast";
import { staffCard } from "./props";
import { act } from "./scenes/kit";
import { Pool, Actor, Stage, newStage, setCastLight, cardGeo, SU } from "./cast";
import { InkPass, NOINK } from "./ink";
import { twoTone } from "./shade";
import type { SetFrame, V3 } from "./sets/types";

type HorseTestCfg = { t?: number; yaw?: number; gait?: Gait; expr?: "calm" | "sideEye" | "shock" | "smug" | "sleepy"; look?: number; blink?: number;
  rider?: boolean; sack?: boolean; cam?: V3; at?: V3; fov?: number; horses?: number; headTurn?: number; earFlick?: number; eyeK?: number; lookAt?: V3;
  /** rockets: the horses' coats / cloths (cycled per horse), the Mysore cavalryman as the rider */
  coats?: HorseCoat[]; cloths?: string[];
  /** rockets: stage the elephant (elephantCue: Hyder in the howdah, the mahout, the parasol) instead of horses */
  elephant?: { gait?: "walk" | "idle"; rider?: boolean; mahout?: boolean; parasol?: boolean; canopy?: boolean; riderPose?: "letter" | "flick" | "up" };
  /** rockets: stage this many bullocks (bullockCue) beside the horses / elephant */
  bullocks?: number;
  /** rockets: a file of rocket men with the ten-foot staff (act() + props.ts staffCard()), marching in profile
   *  (sideView, default) or toward the lens; fire = standing with "rocketFire" instead (the bamboo trailing behind);
   *  tall: false = the old card (before); highlander = one for scale; dx / dz = spacing (m, default 1.05 / 0.12) */
  staffFile?: { n?: number; sideView?: boolean; fire?: boolean; tall?: boolean; highlander?: boolean; dx?: number; dz?: number };
  /** rockets: the officer's calm sip at this k (0 cup on the saucer .. 1 at the lips): MOTION's "sip" pose with props.ts
   *  "teaCup" (main hand) + "saucer" (other hand) */
  sip?: number };
type P = { page?: number; cols?: number; rows?: number; only?: string[]; bg?: string; horse3d?: HorseTestCfg };

export const RocketsCast: React.FC = () => {
  const p = getInputProps() as P;
  if (p.horse3d) return <HorseTest cfg={p.horse3d} />;
  return <Sheet p={p} />;
};

const Sheet: React.FC<{ p: P }> = ({ p }) => {
  const ref = useRef<HTMLCanvasElement>(null);
  const [h] = useState(() => delayRender("cast sheet"));
  const cols = p.cols ?? 5, rows = p.rows ?? 2, page = p.page ?? 0;
  const items = (p.only ? SHEET.filter((s) => p.only!.some((o) => s.name.includes(o))) : SHEET).slice(page * cols * rows, (page + 1) * cols * rows);
  useEffect(() => {
    const cv = ref.current!, g = cv.getContext("2d")!;
    g.fillStyle = p.bg ?? "#d9d2ee"; g.fillRect(0, 0, cv.width, cv.height);
    const cw = cv.width / cols, ch = cv.height / rows;
    items.forEach((it, i) => {
      const [w, hh] = it.size ?? [600, 1000], k = Math.min(cw / w, (ch - 40) / hh);
      const x = (i % cols) * cw + (cw - w * k) / 2, y = Math.floor(i / cols) * ch + 4;
      g.save(); g.beginPath(); g.rect((i % cols) * cw, Math.floor(i / cols) * ch, cw, ch - 34); g.clip();
      g.setTransform(k, 0, 0, k, x, y);
      it.draw(new Pen(g));
      g.restore(); g.setTransform(1, 0, 0, 1, 0, 0);
      g.fillStyle = "#241726"; g.font = "bold 26px sans-serif"; g.textAlign = "center";
      g.fillText(it.name, (i % cols) * cw + cw / 2, Math.floor(i / cols) * ch + ch - 10);
    });
    continueRender(h);
  }, []);
  return (<AbsoluteFill style={{ background: "#fff" }}><canvas ref={ref} width={3000} height={2400} style={{ width: "100%", height: "100%" }} /></AbsoluteFill>);
};

// ---------------- the 3D horse test ----------------
const HorseTest: React.FC<{ cfg: HorseTestCfg }> = ({ cfg }) => {
  const [ok, setOk] = useState(false);
  const [h] = useState(() => delayRender("horse test"));
  useEffect(() => { loadHorse().then(() => { setOk(true); continueRender(h); }); }, [h]);
  if (!ok) return null;
  return (
    <AbsoluteFill style={{ background: "#9cc4ee" }}>
      <ThreeCanvas width={1080} height={1920} shadows gl={{ antialias: false, stencil: false }} camera={{ fov: cfg.fov ?? 34, near: 0.1, far: 500 }}>
        <HorseScene cfg={cfg} />
      </ThreeCanvas>
    </AbsoluteFill>
  );
};
const HorseScene: React.FC<{ cfg: HorseTestCfg }> = ({ cfg }) => {
  const { camera, scene } = useThree();
  const cam = camera as THREE.PerspectiveCamera;
  const w = useMemo(() => {
    const root = new THREE.Group(), rig = new HorseRig(), pool = new Pool(), actors: Actor[] = [];
    root.add(rig.group);
    const ground = new THREE.Mesh(new THREE.PlaneGeometry(60, 60).rotateX(-Math.PI / 2), twoTone(new THREE.MeshLambertMaterial({ color: new THREE.Color("#d6c29a") })));
    ground.receiveShadow = true; root.add(ground);
    const wall = new THREE.Mesh(new THREE.BoxGeometry(14, 3, 0.4), twoTone(new THREE.MeshLambertMaterial({ color: new THREE.Color("#b8976a") })));
    wall.position.set(0, 1.5, -4); wall.castShadow = true; wall.receiveShadow = true; root.add(wall);
    const hemi = new THREE.HemisphereLight("#cfe6ff", "#6c5c8c", 1.1), sun = new THREE.DirectionalLight("#fff0d6", 2.6);
    sun.castShadow = true; sun.shadow.mapSize.set(2048, 2048);
    const sc = sun.shadow.camera; sc.left = -8; sc.right = 8; sc.top = 8; sc.bottom = -8; sc.near = 1; sc.far = 80;
    sun.position.set(6, 12, 8); sun.target.position.set(0, 0, 0);
    root.add(hemi, sun, sun.target);
    return { root, rig, pool, actors, sun };
  }, []);
  const ink = useMemo(() => new InkPass(scene, cam), [scene, cam]);
  const tone = useMemo(() => new ToneMappingEffect({ mode: ToneMappingMode.NEUTRAL }), []);
  // camera
  const cp = cfg.cam ?? [4.2, 1.5, 3.2], at = cfg.at ?? [0, 1.05, 0];
  cam.position.set(...cp); cam.up.set(0, 1, 0); cam.lookAt(...at); cam.fov = cfg.fov ?? 34; cam.near = 0.1; cam.far = 500; cam.updateProjectionMatrix(); cam.updateMatrixWorld();
  cam.layers.enable(NOINK);
  const sunDir = w.sun.position.clone().normalize();
  setCastLight("day", sunDir);
  // one frame: the scene "stages" the horse(s), the rig poses them and adds the overlay cards
  const out: Stage = newStage();
  const right = new THREE.Vector3().setFromMatrixColumn(cam.matrixWorld, 0), info = { pos: cam.position, right, sun: sunDir };
  const E = cfg.elephant, n = E || cfg.staffFile || cfg.sip !== undefined ? 0 : cfg.horses ?? 1;
  if (cfg.sip !== undefined) act(out, info, cfg.t ?? 0, { who: R.officer, p: [0, 0, 0], a: { pose: "sip", hold: "teaCup", hold2: "saucer", k: cfg.sip, expr: "smug" } });
  for (let i = 0; i < n; i++) horseCue(out, info, {
    p: [i * 2.4 - (n - 1) * 1.2, 0, -i * 0.6], yaw: cfg.yaw ?? Math.PI / 2, t: (cfg.t ?? 0) + i * 0.37, gait: cfg.gait ?? "walk", expr: cfg.expr ?? "sideEye",
    look: cfg.look, lookAt: cfg.lookAt, blink: cfg.blink, sack: cfg.sack, rider: cfg.rider ? (cfg.coats ? R.cavalry : R.mahout) : undefined, riderSo: { expr: "smug" }, riderFo: { expr: "smug" },
    headTurn: cfg.headTurn, earFlick: cfg.earFlick, eyeK: cfg.eyeK, coat: cfg.coats?.[i % cfg.coats.length], cloth: cfg.cloths?.[i % cfg.cloths.length],
  });
  if (E) {
    const rf: FrontOpts = E.riderPose === "flick" ? { pose: "flick", k: 0.6, expr: "deadpan", lookY: 0.6 } : E.riderPose === "up" ? { pose: "hold", hold: "letter", expr: "smug", lookY: -0.8, brow: 3 } : { pose: "hold", hold: "letter", expr: "deadpan", lookY: 0.7 };
    elephantCue(out, info, { p: [0, 0, 0], yaw: cfg.yaw ?? Math.PI / 2, t: cfg.t ?? 0, gait: E.gait ?? "idle", expr: cfg.expr ?? "calm", look: cfg.look, blink: cfg.blink,
      rider: E.rider === false ? undefined : R.hyder, riderFo: rf, mahout: E.mahout === false ? undefined : R.mahout, parasol: E.parasol, canopy: E.canopy });
  }
  if (cfg.staffFile) {
    const SF = cfg.staffFile, nf = SF.n ?? 6, t = cfg.t ?? 0;
    for (let i = 0; i < nf; i++) {
      const ph = (t * 1.6 + i * 0.37) % 1, kk = (t * 0.9 + i * 0.21) % 1;
      const pl = act(out, info, t, { who: crowd(i, "rocket"), p: [(i - (nf - 1) / 2) * (SF.dx ?? 1.05), 0, -i * (SF.dz ?? 0.12)], idle: "extra",
        a: SF.fire ? (SF.sideView === false ? { pose: "hold", hold: "rocketFire", expr: "fierce" } : { sideView: true, sideArm: "hold", hold: "rocketFire", expr: "fierce" })
          : SF.sideView === false ? { mode: "march", phase: ph, hold: "rocketStaff", k: kk, expr: "neutral" } : { sideView: true, sideMode: "walk", sideArm: "hold", hold: "rocketStaff", phase: ph, k: kk, expr: "neutral" } });
      if (SF.tall !== false) staffCard(pl);
    }
    if (SF.highlander) act(out, info, t, { who: R.highlander, p: [((nf - 1) / 2) * (SF.dx ?? 1.05) + 1.3, 0, 0.5], a: { pose: "raise", hold: "spyglass", expr: "laugh" } });
  }
  for (let i = 0; i < (cfg.bullocks ?? 0); i++) bullockCue(out, info, { p: [-3.2 - i * 0.9, 0, -2.4 - i * 1.6], yaw: cfg.yaw ?? Math.PI / 2, t: (cfg.t ?? 0) + i * 0.4, gait: cfg.gait === "walk" ? "walk" : "idle", yoke: i % 2 === 0, blanket: i % 2 ? "#26232a" : undefined });
  const fr: SetFrame = { id: 0, f: Math.round((cfg.t ?? 0) * 30), t: cfg.t ?? 0, light: "day", cam, info, out };
  w.rig.update(fr);
  // the overlay cards (cast.ts machinery, as world.ts does it)
  let ai = 0;
  for (const pl of out.places) {
    while (w.actors.length <= ai) w.actors.push(new Actor(w.root));
    const a = w.actors[ai++], sc2 = pl.scale ?? 1, [cw, ch, k] = pl.size ?? [300, 500, 0.5];
    a.r = w.pool.req(pl.key, cw, ch, k, pl.draw);
    a.mesh.geometry = pl.card ? cardGeo(...pl.card) : a.base;
    a.mesh.visible = true; a.mesh.position.set(pl.x, pl.y, pl.z);
    a.mesh.rotation.set(0, pl.yaw ?? Math.atan2(cam.position.x - pl.x, cam.position.z - pl.z), pl.roll ?? 0);
    a.mesh.scale.set((pl.mirror ? -sc2 : sc2) * (pl.sx ?? 1), sc2 * (pl.sy ?? 1), sc2);
    a.mesh.castShadow = pl.shadow ?? true;
    const hv = a.mat.userData.headV as { value: number } | undefined;
    if (hv) hv.value = pl.headV ?? (pl.card ? 2 : 0.58);
  }
  for (let i = ai; i < w.actors.length; i++) w.actors[i].mesh.visible = false;
  w.pool.flush();
  for (const a of w.actors.slice(0, ai)) a.bind();
  void SU;
  return (<>
    <primitive object={w.root} dispose={null} />
    <EffectComposer multisampling={4}>
      <primitive object={ink} dispose={null} />
      <primitive object={tone} dispose={null} />
    </EffectComposer>
  </>);
};
