// "The Sultan Who Minted His Own Problem" (Ink Frames short #2): four places (hall, village, school, fort), flat
// cartoon characters in an inked 3D world, the multi-set engine forked from the Diwali short.
// Post chain: InkPass -> MOTION BLUR (motionblur.ts, CAMERA; pass-through stub) -> lens blur pre + main -> [bloom
// (emissive only) + NEUTRAL tone mapping + colour grade] (one merged EffectPass), MSAA 4. Every pixel-sized parameter
// is specified at 1080x1920 and scaled with the output size. Place changes dissolve between TWO persistent canvases
// (transit.ts layersAt); captions (full word-by-word, user choice) are a 2D overlay timed to the aligned words; the
// voice (public/tughlaq/voice.wav) plays until the sound mix replaces it. Length = TOTAL (from the words).
import React, { useEffect, useMemo, useState } from "react";
import * as THREE from "three";
import { AbsoluteFill, Audio, continueRender, delayRender, getInputProps, getStaticFiles, staticFile, useCurrentFrame } from "remotion";
import { ThreeCanvas } from "@remotion/three";
import { useThree } from "@react-three/fiber";
import { EffectComposer } from "@react-three/postprocessing";
import { BlendFunction, BloomEffect, ToneMappingEffect, ToneMappingMode } from "postprocessing";
import { World, loadKit } from "./world";
import { InkPass, noInkFallback } from "./ink";
import { LensBlur, GrainEffect } from "./lensblur";
import { MotionBlurEffect } from "./motionblur";
import { GradeEffect, GRADES, GRADE_STRENGTH, gradeFor } from "./grade";
import { Kit } from "./build";
import { TOTAL, SHOTS, layersAt, dofAt, camAt } from "./story";
import type { Cam } from "./story";
import type { SetName, View } from "./sets/types";
import type { LightName } from "./lights";
import { SET_MODULES } from "./sets/index";
import { Captions } from "./Captions";

export const TUGHLAQ_FRAMES = TOTAL;

/** A/B switches for test stills only (inputProps `{ post: { ink: false, ... } }`); everything is on by default. */
type PostToggles = { ink: boolean; mblur: boolean; lens: boolean; pre: boolean; bloom: boolean; grade: boolean; grain: boolean; captions: boolean; voice: boolean; dpr?: number };
const toggles = (): PostToggles => ({ ink: true, mblur: true, lens: true, pre: true, bloom: true, grade: true, grain: false, captions: true, voice: true,
  ...((getInputProps() as { post?: Partial<PostToggles> }).post ?? {}) });

/** bloom for emissive sources only; its MIP chain always starts at 540x960-equivalent so glows keep their size */
const makeBloom = () => {
  const b = new BloomEffect({ blendFunction: BlendFunction.ADD, intensity: 0.55, luminanceThreshold: 1.0, luminanceSmoothing: 0.2, mipmapBlur: true, levels: 6, radius: 0.62 });
  const mip = b.mipmapBlurPass;
  const setSize = mip.setSize.bind(mip);
  mip.setSize = (w: number, h: number) => setSize(Math.round((1920 * w) / Math.max(h, 1)), 1920);
  return b;
};

const fwd = new THREE.Vector3(), fpt = new THREE.Vector3();

const useKit = () => {
  const [kit, setKit] = useState<Kit | null>(null);
  const [handle] = useState(() => delayRender("tughlaq kit"));
  useEffect(() => { loadKit().then((k) => { setKit(k); continueRender(handle); }); }, [handle]);
  return kit;
};

/** the post chain + per-frame lens/grade drive, shared by the film and the set preview */
const usePost = (light: LightName) => {
  const { camera, scene, size } = useThree();
  const on = useMemo(toggles, []);
  const fx = useMemo(() => ({
    ink: new InkPass(scene, camera as THREE.PerspectiveCamera),
    mblur: new MotionBlurEffect(),
    lens: new LensBlur({ maxCoC: 24, nearScale: 1.2 }),
    bloom: makeBloom(),
    tone: new ToneMappingEffect({ mode: ToneMappingMode.NEUTRAL }),
    grade: new GradeEffect(GRADES.day, GRADE_STRENGTH.day),
    grain: new GrainEffect({ amount: 0.025, cellPx: 1.5 }),
  }), [camera, scene]);
  // fiber v8 marks <primitive dispose={null}> objects by setting obj.dispose = null, so call the class method itself
  useEffect(() => () => InkPass.prototype.dispose.call(fx.ink), [fx]);
  const post = useMemo(() => (
    // @react-three/postprocessing 2.x types children as non-null elements: drop the disabled passes
    <EffectComposer multisampling={4}>
      {[
        on.ink ? <primitive key="ink" object={fx.ink} dispose={null} /> : null,
        // HOOK (CAMERA): the one extra full-screen pass, after the ink and before the lens blur
        on.mblur ? <primitive key="mblur" object={fx.mblur} dispose={null} /> : null,
        on.lens && on.pre ? <primitive key="pre" object={fx.lens.pre} dispose={null} /> : null,
        on.lens ? <primitive key="lens" object={fx.lens.main} dispose={null} /> : null,
        on.bloom ? <primitive key="bloom" object={fx.bloom} dispose={null} /> : null,
        <primitive key="tone" object={fx.tone} dispose={null} />,
        on.grade ? <primitive key="grade" object={fx.grade} dispose={null} /> : null,
        on.grain ? <primitive key="grain" object={fx.grain} dispose={null} /> : null,
      ].filter((e): e is React.JSX.Element => e !== null)}
    </EffectComposer>
  ), [fx, on]);
  gradeFor(fx.grade, light);
  return { fx, post, camera: camera as THREE.PerspectiveCamera, scene, heightPx: size.height };
};

const Inner: React.FC<{ id: number; kit: Kit }> = ({ id, kit }) => {
  const f = useCurrentFrame();
  const s = SHOTS[id - 1];
  const { fx, post, camera: cam, scene, heightPx } = usePost(s.light);
  const world = useMemo(() => new World(kit), [kit]);
  const target = world.update(id, f, cam, scene);
  noInkFallback(world.root);
  const d = dofAt(f);
  cam.getWorldDirection(fwd);
  if (d.focus) fpt.set(...d.focus(f)); else fpt.copy(target);
  fx.lens.focus = Math.max(0.3, fpt.sub(cam.position).dot(fwd));
  fx.lens.cInf = d.cInf;
  fx.mblur.setMotion(camAt(id, f), camAt(id, f - 1), heightPx, { camAt, id, f });
  fx.grain.seed = f;
  return (<><primitive object={world.root} dispose={null} />{post}</>);
};

const dprOverride = () => (getInputProps() as { post?: { dpr?: number } }).post?.dpr;
const GL = { antialias: false, stencil: false, powerPreference: "high-performance" as const, toneMappingExposure: 1.0 };
// Two canvases stay mounted for the whole render (base + dissolve overlay): mounting a canvas per dissolve created a
// new WebGL context each time, the old ones were never released, and Chrome's context limit killed the render. The
// overlay renders nothing (an empty scene, just a clear) outside dissolves; its World and sets persist across them.
const ShotView: React.FC<{ id: number; kit: Kit; alpha: number; active: boolean }> = ({ id, kit, alpha, active }) => (
  <AbsoluteFill style={{ opacity: active ? alpha : 0 }}>
    <ThreeCanvas width={1080} height={1920} {...(dprOverride() ? { dpr: dprOverride() } : {})} shadows="variance" gl={GL} camera={{ fov: 40, near: 0.1, far: 1500 }}>
      {active ? <Inner id={id} kit={kit} /> : null}
    </ThreeCanvas>
  </AbsoluteFill>
);

/** the voice plays from public/tughlaq/voice.wav when it exists (the sound mix replaces it in the final mux) */
const VOICE = "tughlaq/voice.wav";
const hasVoice = () => { try { return getStaticFiles().some((s) => s.name === VOICE); } catch { return false; } };

export const TughlaqShort: React.FC = () => {
  const f = useCurrentFrame();
  const kit = useKit();
  const on = useMemo(toggles, []);
  const voice = useMemo(() => on.voice && hasVoice(), [on]);
  if (!kit) return null;
  const L = layersAt(f), base = L[0], over = L[1];
  return (
    <AbsoluteFill style={{ background: "#1b1520" }}>
      <ShotView key="base" id={base.id} kit={kit} alpha={1} active />
      <ShotView key="over" id={over ? over.id : base.id} kit={kit} alpha={over ? over.alpha : 0} active={!!over} />
      {on.captions && <Captions />}
      {voice && <Audio src={staticFile(VOICE)} />}
    </AbsoluteFill>
  );
};

// ---------------- set preview (for the set owners: one set, one light, one view, story time t) ----------------
export type PreviewProps = { set: SetName; light?: LightName; view: string | View; t?: number };
const PreviewInner: React.FC<{ kit: Kit; p: Required<PreviewProps> }> = ({ kit, p }) => {
  const { fx, post, camera: cam, scene, heightPx } = usePost(p.light);
  const mod = SET_MODULES[p.set] ?? SET_MODULES.hall;
  const view: View = typeof p.view === "string" ? mod.VIEWS[p.view] ?? mod.VIEWS.default : p.view;
  const world = useMemo(() => new World(kit, [view]), [kit, view]);
  const target = world.preview(p.set, p.light, view, p.t, cam, scene);
  noInkFallback(world.root);
  cam.getWorldDirection(fwd);
  fx.lens.focus = Math.max(0.3, fpt.copy(target).sub(cam.position).dot(fwd));
  fx.lens.cInf = 0;
  const c: Cam = { pos: view.pos, look: view.look, fov: view.fov ?? 40, roll: view.roll ?? 0 };
  fx.mblur.setMotion(c, c, heightPx);
  return (<><primitive object={world.root} dispose={null} />{post}</>);
};
export const TughlaqPreview: React.FC = () => {
  const kit = useKit();
  const p = getInputProps() as unknown as Partial<PreviewProps>;
  if (!kit) return null;
  const set: SetName = p.set && SET_MODULES[p.set] ? p.set : "hall";
  const light: LightName = p.light ?? SET_MODULES[set].LIGHT ?? "day";
  return (
    <AbsoluteFill style={{ background: "#1b1520" }}>
      <ThreeCanvas width={1080} height={1920} {...(dprOverride() ? { dpr: dprOverride() } : {})} shadows="variance" gl={GL} camera={{ fov: 40, near: 0.1, far: 1500 }}>
        <PreviewInner kit={kit} p={{ set, light, view: p.view ?? "default", t: p.t ?? 0 }} />
      </ThreeCanvas>
    </AbsoluteFill>
  );
};
