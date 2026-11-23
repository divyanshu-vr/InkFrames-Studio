// Colachel look-dev composition (1080x1920, 30 fps): one ship option x one shot x one light, rendered through the
// engine's post chain (ink/AO -> lens blur -> bloom -> Neutral tone map -> grade, MSAA 4).
// inputProps: { ship: "proc" | "pinnace" | "quaternius" | "kenney" | "none", shot: "wide" | "bow" | "broad" | "hull" |
//   "ocean", light?: "day" | "storm", t0?: frames added to the frame clock, ink?: "heavy" | "soft" | "off",
//   post?: { ao?, vol? ... } (read by ink.ts) }
import React, { useEffect, useMemo, useState } from "react";
import * as THREE from "three";
import { AbsoluteFill, continueRender, delayRender, getInputProps, staticFile, useCurrentFrame } from "remotion";
import { ThreeCanvas } from "@remotion/three";
import { useThree } from "@react-three/fiber";
import { EffectComposer } from "@react-three/postprocessing";
import { BlendFunction, BloomEffect, ToneMappingEffect, ToneMappingMode } from "postprocessing";
import { GLTFLoader } from "three/examples/jsm/loaders/GLTFLoader.js";
import { InkPass } from "../tughlaq/ink";
import type { InkOptions } from "../tughlaq/ink";
import { LensBlur } from "../tughlaq/lensblur";
import { GradeEffect, GRADES, gradeFor } from "../tughlaq/grade";
import { loadEnvs } from "../tughlaq/env";
import { LabWorld, LIGHT_NAME } from "./labworld";
import type { LabAssets, LabLight } from "./labworld";
import { loadGlbShip } from "./ship_glb";

export const LAB_FRAMES = 300;

/** outline presets: heavy = the reference's comic ink on the ship (treated like a character); soft = the engine's
 *  LOOK v2 world contour; off */
const INK: Record<string, InkOptions> = {
  heavy: { color: "#0d0a0b", strength: 1, widthNear: 7.5, widthFar: 5.0, distNear: 10, distFar: 180, creaseScale: 0.62, depthLo: 0.012, depthHi: 0.04,
    angleLo: 34, angleHi: 50, concaveGain: 0.4, farOpacity: 0.9, fadeNear: 700, fadeFar: 1600, selfInk: 0, selfMul: 0.5 },
  soft: {},
  off: { strength: 0 },
};

const makeBloom = () => {
  const b = new BloomEffect({ blendFunction: BlendFunction.ADD, intensity: 0.5, luminanceThreshold: 1.0, luminanceSmoothing: 0.2, mipmapBlur: true, levels: 6, radius: 0.62 });
  const mip = b.mipmapBlurPass, setSize = mip.setSize.bind(mip);
  mip.setSize = (w: number, h: number) => setSize(Math.round((1920 * w) / Math.max(h, 1)), 1920);
  return b;
};
const PALMS = ["colachel/lab/palm-detailed-bend.glb", "colachel/lab/palm-detailed-straight.glb", "colachel/lab/palm-bend.glb"];
const useAssets = (ship: string) => {
  const [a, setA] = useState<LabAssets | null>(null);
  const [h] = useState(() => delayRender("colachel lab assets"));
  useEffect(() => {
    const gl = new GLTFLoader();
    Promise.all([
      loadEnvs(),
      Promise.all(PALMS.map((p) => gl.loadAsync(staticFile(p)).then((g) => g.scene as THREE.Group))),
      ship === "proc" || ship === "none" || ship.startsWith("v2") ? Promise.resolve(null) : loadGlbShip(ship),
    ]).then(([, palms, s]) => { setA({ palms, ships: { [ship]: s } }); continueRender(h); })
      .catch((e) => { console.error("colachel lab assets", e); continueRender(h); });
  }, [h, ship]);
  return a;
};

const fwd = new THREE.Vector3();
const Inner: React.FC<{ a: LabAssets; ship: string; shot: string; light: LabLight; t0: number; ink: string }> = ({ a, ship, shot, light, t0, ink }) => {
  const f = useCurrentFrame();
  const { camera, scene } = useThree();
  const cam = camera as THREE.PerspectiveCamera;
  const fx = useMemo(() => ({
    ink: new InkPass(scene, cam, INK[ink] ?? INK.heavy),
    lens: new LensBlur({ maxCoC: 24, nearScale: 1.2 }),
    bloom: makeBloom(),
    tone: new ToneMappingEffect({ mode: ToneMappingMode.NEUTRAL }),
    grade: new GradeEffect(GRADES.day, 1),
  }), [cam, scene, ink]);
  useEffect(() => () => InkPass.prototype.dispose.call(fx.ink), [fx]);
  const post = useMemo(() => (
    <EffectComposer multisampling={4}>
      <primitive object={fx.ink} dispose={null} />
      <primitive object={fx.lens.pre} dispose={null} />
      <primitive object={fx.lens.main} dispose={null} />
      <primitive object={fx.bloom} dispose={null} />
      <primitive object={fx.tone} dispose={null} />
      <primitive object={fx.grade} dispose={null} />
    </EffectComposer>
  ), [fx]);
  const world = useMemo(() => new LabWorld(a, { ship, shot, light, t0 }), [a, ship, shot, light, t0]);
  const sh = world.update(f, cam, scene);
  gradeFor(fx.grade, LIGHT_NAME[light]);
  cam.getWorldDirection(fwd);
  fx.lens.focus = Math.max(0.3, (sh.focus ?? sh.look).clone().sub(cam.position).dot(fwd));
  fx.lens.cInf = sh.cInf;
  return (<><primitive object={world.root} dispose={null} />{post}</>);
};

const GL = { antialias: false, stencil: false, powerPreference: "high-performance" as const, toneMappingExposure: 1.0 };
export const ColachelLab: React.FC = () => {
  const p = getInputProps() as { ship?: string; shot?: string; light?: LabLight; t0?: number; ink?: string };
  const ship = p.ship ?? "proc", shot = p.shot ?? "wide", light: LabLight = p.light ?? "day", t0 = p.t0 ?? 0, ink = p.ink ?? "heavy";
  const a = useAssets(ship);
  if (!a) return null;
  return (
    <AbsoluteFill style={{ background: "#9fd4f5" }}>
      <ThreeCanvas width={1080} height={1920} shadows="variance" gl={GL} camera={{ fov: 50, near: 0.1, far: 30000 }}>
        <Inner a={a} ship={ship} shot={shot} light={light} t0={t0} ink={ink} />
      </ThreeCanvas>
    </AbsoluteFill>
  );
};
