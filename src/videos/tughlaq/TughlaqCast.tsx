// Cast review sheet of the Tughlaq short (composition TughlaqCast, owned by CAST): a grid of design cards on a lilac
// ground (inputProps: page, cols, rows, only = name filter, bg). The cards come from sheet.ts.
// Second mode, inputProps.horse3d = { t, yaw, gait, expr, look, blink, rider, sack, cam: [x, y, z], at: [x, y, z],
//   fov }: a 1080 x 1920 three.js test of the 3D horse (animals.ts HorseRig + horseCue) on a sunny ground with the
//   world ink and the neutral tone map, its overlay cards (cartoon eye, rider) through cast.ts's card machinery. It is
//   how CAST checks the 3D path without touching main's world.ts.
import React, { useEffect, useMemo, useRef, useState } from "react";
import * as THREE from "three";
import { AbsoluteFill, continueRender, delayRender, getInputProps } from "remotion";
import { ThreeCanvas } from "@remotion/three";
import { useThree } from "@react-three/fiber";
import { EffectComposer } from "@react-three/postprocessing";
import { ToneMappingEffect, ToneMappingMode } from "postprocessing";
import { Pen } from "./toon";
import { SHEET } from "./sheet";
import { HorseRig, horseCue, loadHorse, Gait } from "./animals";
import { T } from "./tcast";
import { Pool, Actor, Stage, newStage, setCastLight, cardGeo, SU } from "./cast";
import { InkPass, NOINK } from "./ink";
import { twoTone } from "./shade";
import type { SetFrame, V3 } from "./sets/types";

type HorseTestCfg = { t?: number; yaw?: number; gait?: Gait; expr?: "calm" | "sideEye" | "shock" | "smug" | "sleepy"; look?: number; blink?: number;
  rider?: boolean; sack?: boolean; cam?: V3; at?: V3; fov?: number; horses?: number; headTurn?: number; earFlick?: number; eyeK?: number; lookAt?: V3 };
type P = { page?: number; cols?: number; rows?: number; only?: string[]; bg?: string; horse3d?: HorseTestCfg };

export const TughlaqCast: React.FC = () => {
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
  const n = cfg.horses ?? 1;
  for (let i = 0; i < n; i++) horseCue(out, info, {
    p: [i * 2.4 - (n - 1) * 1.2, 0, -i * 0.6], yaw: cfg.yaw ?? Math.PI / 2, t: (cfg.t ?? 0) + i * 0.37, gait: cfg.gait ?? "walk", expr: cfg.expr ?? "sideEye",
    look: cfg.look, lookAt: cfg.lookAt, blink: cfg.blink, sack: cfg.sack, rider: cfg.rider ? T.trader : undefined, riderSo: { expr: "smug" }, riderFo: { expr: "smug" },
    headTurn: cfg.headTurn, earFlick: cfg.earFlick, eyeK: cfg.eyeK,
  });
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
