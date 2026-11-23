// "The Fireworks in America's Anthem" (Mysore rockets, Ink Frames short #3): the Pollilur plain 1780, a chart stage, a
// modern kitchen, Seringapatam 1799, the sea (East Indiaman), Woolwich, Fort McHenry 1814 and a stadium; flat cartoon
// characters in a 3D world, the multi-set engine forked from the Tughlaq short (src/videos/tughlaq, untouched).
// Post chain: InkPass (per-set preset: SetModule.INK) -> MOTION BLUR (motionblur.ts, CAMERA) -> lens blur pre + main ->
// [bloom (emissive only) + NEUTRAL tone mapping + colour grade], MSAA 4. Every pixel-sized parameter is specified at
// 1080x1920 and scaled with the output size. Shot changes crossfade between TWO persistent canvases (transit.ts
// layersAt); four are hard cuts (shots.ts CUTS). Captions (full word-by-word, user choice) are a 2D overlay timed to
// the aligned words; the voice (public/rockets/voice.wav) plays until the sound mix replaces it. Length = TOTAL.
// PREVIEW MODE (inputProps {"preview": true}, and the Remotion Studio unless {"preview": false}): a shot label in the
// top-left corner (plan label, set, light, frame). Never in a final render.
import React, { useEffect, useMemo, useState } from "react";
import * as THREE from "three";
import { AbsoluteFill, Audio, continueRender, delayRender, getInputProps, getRemotionEnvironment, getStaticFiles, staticFile, useCurrentFrame } from "remotion";
import { ThreeCanvas } from "@remotion/three";
import { useThree } from "@react-three/fiber";
import { EffectComposer } from "@react-three/postprocessing";
import { BlendFunction, BloomEffect, ToneMappingEffect, ToneMappingMode } from "postprocessing";
import { World, loadKit, FAR_DEFAULT } from "./world";
import { InkPass, noInkFallback } from "./ink";
import { LensBlur, GrainEffect } from "./lensblur";
import { MotionBlurEffect } from "./motionblur";
import { GradeEffect, GRADES, GRADE_STRENGTH, gradeFor } from "./grade";
import { Kit } from "./build";
import { TOTAL, FPS, shotById, layersAt, shotAt, dofAt, camAt } from "./story";
import type { Cam } from "./story";
import type { SetName, View } from "./sets/types";
import type { LightName } from "./lights";
import { SET_MODULES } from "./sets/index";
import { Captions } from "./Captions";

export const ROCKETS_FRAMES = TOTAL;

/** A/B switches for test stills only (inputProps `{ post: { ink: false, ... } }`); everything is on by default. */
type PostToggles = { ink: boolean; mblur: boolean; lens: boolean; pre: boolean; bloom: boolean; grade: boolean; grain: boolean; captions: boolean; voice: boolean; dpr?: number };
const toggles = (): PostToggles => ({ ink: true, mblur: true, lens: true, pre: true, bloom: true, grade: true, grain: false, captions: true, voice: true,
  ...((getInputProps() as { post?: Partial<PostToggles> }).post ?? {}) });

/** preview mode: {"preview": true} (review renders, specialists' stills), or the Studio unless {"preview": false} */
const previewMode = () => {
  const p = (getInputProps() as { preview?: boolean }).preview;
  if (p !== undefined) return !!p;
  try { return getRemotionEnvironment().isStudio; } catch { return false; }
};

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
  const [handle] = useState(() => delayRender("rockets kit"));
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
  const s = shotById(id);
  const { fx, post, camera: cam, scene, heightPx } = usePost(s.light);
  const world = useMemo(() => new World(kit), [kit]);
  fx.ink.usePreset(SET_MODULES[s.set].INK);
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
// The far plane is set per frame by world.ts (SetModule.FAR); the canvas only needs a start value.
const ShotView: React.FC<{ id: number; kit: Kit; alpha: number; active: boolean }> = ({ id, kit, alpha, active }) => (
  <AbsoluteFill style={{ opacity: active ? alpha : 0 }}>
    <ThreeCanvas width={1080} height={1920} {...(dprOverride() ? { dpr: dprOverride() } : {})} shadows="variance" gl={GL} camera={{ fov: 40, near: 0.1, far: FAR_DEFAULT }}>
      {active ? <Inner id={id} kit={kit} /> : null}
    </ThreeCanvas>
  </AbsoluteFill>
);

/** preview-mode shot label: plan label, set, light, film frame and time (sizes at 1080 wide, scaled) */
const ShotLabel: React.FC<{ f: number }> = ({ f }) => {
  const s = shotAt(f), L = layersAt(f), over = L[1] ? shotById(L[1].id) : null;
  return (
    <AbsoluteFill style={{ pointerEvents: "none" }}>
      <div style={{ position: "absolute", left: "3%", top: "2.2%", padding: "0.6% 1.6%", borderRadius: 10, background: "rgba(10,8,14,0.62)",
        color: "#fff", fontFamily: "'Arial Black', Arial, sans-serif", fontSize: 38, lineHeight: 1.2, transformOrigin: "0 0" }}>
        <div>SHOT {s.label}{over ? ` → ${over.label}` : ""}</div>
        <div style={{ fontSize: 24, fontFamily: "Arial, sans-serif", fontWeight: 700, opacity: 0.9 }}>{s.set} · {s.light} · f{f} · {(f / FPS).toFixed(2)} s</div>
      </div>
    </AbsoluteFill>
  );
};

/** the voice plays from public/rockets/voice.wav when it exists (the sound mix replaces it in the final mux) */
const VOICE = "rockets/voice.wav";
const hasVoice = () => { try { return getStaticFiles().some((s) => s.name === VOICE); } catch { return false; } };

export const RocketsShort: React.FC = () => {
  const f = useCurrentFrame();
  const kit = useKit();
  const on = useMemo(toggles, []);
  const voice = useMemo(() => on.voice && hasVoice(), [on]);
  const label = useMemo(previewMode, []);
  if (!kit) return null;
  const L = layersAt(f), base = L[0], over = L[1];
  return (
    <AbsoluteFill style={{ background: "#1b1520" }}>
      <ShotView key="base" id={base.id} kit={kit} alpha={1} active />
      <ShotView key="over" id={over ? over.id : base.id} kit={kit} alpha={over ? over.alpha : 0} active={!!over} />
      {on.captions && <Captions />}
      {label && <ShotLabel f={f} />}
      {voice && <Audio src={staticFile(VOICE)} />}
    </AbsoluteFill>
  );
};

// ---------------- set preview (for the set owners: one set, one light, one view, story time t) ----------------
export type PreviewProps = { set: SetName; light?: LightName; view: string | View; t?: number };
const PreviewInner: React.FC<{ kit: Kit; p: Required<PreviewProps> }> = ({ kit, p }) => {
  const { fx, post, camera: cam, scene, heightPx } = usePost(p.light);
  const mod = SET_MODULES[p.set] ?? SET_MODULES.plain;
  const view: View = typeof p.view === "string" ? mod.VIEWS[p.view] ?? mod.VIEWS.default : p.view;
  const world = useMemo(() => new World(kit, [view]), [kit, view]);
  fx.ink.usePreset(mod.INK);
  const target = world.preview(p.set, p.light, view, p.t, cam, scene);
  noInkFallback(world.root);
  cam.getWorldDirection(fwd);
  fx.lens.focus = Math.max(0.3, fpt.copy(target).sub(cam.position).dot(fwd));
  fx.lens.cInf = 0;
  const c: Cam = { pos: view.pos, look: view.look, fov: view.fov ?? 40, roll: view.roll ?? 0 };
  fx.mblur.setMotion(c, c, heightPx);
  return (<><primitive object={world.root} dispose={null} />{post}</>);
};
export const RocketsPreview: React.FC = () => {
  const kit = useKit();
  const p = getInputProps() as unknown as Partial<PreviewProps>;
  if (!kit) return null;
  const set: SetName = p.set && SET_MODULES[p.set] ? p.set : "plain";
  const light: LightName = p.light ?? SET_MODULES[set].LIGHT ?? "day";
  return (
    <AbsoluteFill style={{ background: "#1b1520" }}>
      <ThreeCanvas width={1080} height={1920} {...(dprOverride() ? { dpr: dprOverride() } : {})} shadows="variance" gl={GL} camera={{ fov: 40, near: 0.1, far: FAR_DEFAULT }}>
        <PreviewInner kit={kit} p={{ set, light, view: p.view ?? "default", t: p.t ?? SET_MODULES[set].T ?? 0 }} />
      </ThreeCanvas>
    </AbsoluteFill>
  );
};
