// Camera motion blur for whip pans, whip tilts, snap zooms and fly-throughs (owned by CAMERA): ONE full-screen pass in
// the composer, after the ink pass and before the lens blur (Rockets.tsx usePost: ink -> MOTION BLUR -> lens pre ->
// lens main -> bloom -> tone map -> grade). CONVOLUTION + DEPTH effect (its own EffectPass with the depth texture).
//
// OFF BY DEFAULT (the calm grammar, BRIEF §2: no motion-blur smears; the storm-oil reference's quick arcs are crisp).
// A frame is blurred only when its camera asks for it: Cam.blur (0..1, default BLUR_DEFAULT = 0). camkit's DRAMA moves
// set it on their own frames (whip, whipKey, snapZoom, snapIn); every push, drift, glide, arc, crane, follow and
// match-dissolve stays sharp. The whiteout (Cam.flash) and the tracked-object disc work as before.
//
// How it works. setMotion(now, prev, heightPx, whip) gets this frame's camera, the camera of frame f - 1 (pure camAt)
// and { camAt, id, f } (the shot's whole camera path, to see the move this frame belongs to).
//  1. Gate: the picture's motion between the two cameras (camkit screenMotion, px at 1080 x 1920) switches the blur
//     on only for FAST moves: 0 below `lo` (22 px/f: every glide, push and orbit stays crisp), full above `hi` (60 px/f:
//     whips, snap zooms, the crane burst), and off for a jump above `cutPx` (a cut is never smeared).
//  2. Whips stay readable (review v1: long smears hid the key nouns). A WHIP is the run of frames round f whose motion
//     passes `lo`. Only its CORE (WHIP.core consecutive frames with the most motion) gets the full blur; the rest of
//     the run eases down to WHIP.light, so no whip shows more than ~8 strongly smeared frames, and the blur ramps in and
//     out over WHIP.ramp frames at the run's ends (it never pops on at a burst's first frame). whipEnvelope(): pure,
//     from the speeds of the frames round f (memoised per shot and frame).
//  3. Length: the smear of a frame moving v px/f is soft-capped, maxPx * (1 - exp(-shutter * v / maxPx)): a 180 deg
//     film shutter (0.5 v) for moderate moves, saturating near maxPx (64 px at 1920) for the 200-600 px/f whips, so
//     shapes stay legible. Any single pixel (near things under translation) is capped at `maxLen` of the height.
//  4. Per pixel: the depth buffer gives the view-space point, which is re-projected into the previous frame's camera
//     (one mat4: prev projection x prev view x this camera's world matrix) -> the pixel's own screen motion. Pans and
//     tilts smear evenly, dollies and zooms smear radially, near things smear more than far ones under translation.
//  5. The colour is averaged along that motion x the frame's amount (steps 1-3), centred on the pixel, with up to 48
//     taps (about one per 1.5 output px, so 2K gets more taps and the same look). Blur lengths are fractions of the
//     frame, so stills at --scale 0.5 and the 1.333 final match.
//  6. Cam.track (the coin a follow or a match-dissolve is locked on) stays SHARP: inside its screen disc, at its depth,
//     the blur fades out, and its pixels never smear into the background (the eye tracks it, like a real pan).
//  7. Cam.flash: the sky-to-sky whiteout (transit.ts), mixed toward a warm HDR white BEFORE bloom, so it glows.
// Never named update(): postprocessing calls Effect.update(renderer, inputBuffer, dt) itself.
import { Effect, EffectAttribute, BlendFunction } from "postprocessing";
import { Uniform, Matrix4, PerspectiveCamera, Vector2, Vector3, Vector4 } from "three";
import type { Cam } from "./camkit";
import { ASPECT, screenMotion, project } from "./camkit";

const MAXS = 48;
/** the blur gain of a camera that does not ask (Cam.blur undefined): 0 = the calm grammar never smears */
export const BLUR_DEFAULT = 0;
/** depths (x the look distance) at which the gate measures the picture's motion: the subject plane, nearer and
 *  farther set dressing, and the sky */
const GATE_DEPTHS = [0.5, 1, 2.5, Infinity];
/** whip shaping: `core` frames of full blur per whip, `light` (fraction) elsewhere in it, `ramp` frames in and out at
 *  its ends; `span` frames each way bound the search for the whip's run */
export const WHIP = { core: 6, light: 0.3, ramp: 3, span: 60 };
/** the shot's camera path, for the whip envelope (story.ts camAt and the shot id / film frame being drawn) */
export type WhipPath = { camAt: (id: number, f: number) => Cam; id: number; f: number };
/** 0..1, the share of the blur frame f gets inside its whip, from the gate speeds v(g) of the frames round it (pure):
 *  0 off a whip; 1 on its core (the WHIP.core consecutive frames with the most motion), easing to WHIP.light away
 *  from it (0.64, 0.47, 0.38 .. at 1, 2, 3 .. frames), times a ramp over WHIP.ramp frames at the run's ends */
export const whipEnvelope = (v: (g: number) => number, f: number, lo: number, o = WHIP): number => {
  if (!(v(f) > lo)) return 0;
  let r0 = f, r1 = f;
  while (r0 > f - o.span && v(r0 - 1) > lo) r0--;
  while (r1 < f + o.span && v(r1 + 1) > lo) r1++;
  const n = Math.min(o.core, r1 - r0 + 1);
  let c0 = r0, best = -Infinity;
  for (let a = r0; a + n - 1 <= r1; a++) {
    let sum = 0;
    for (let g = a; g < a + n; g++) sum += v(g);
    if (sum > best + 1e-6) { best = sum; c0 = a; }
  }
  const d = Math.max(0, c0 - f, f - (c0 + n - 1));
  const e = d === 0 ? 1 : o.light + (1 - o.light) * Math.exp(-d / 1.4);
  return e * Math.min(1, (f - r0 + 1) / o.ramp, (r1 - f + 1) / o.ramp);
};
/** per camAt function: cameras and gate speeds by "id:f" (pure functions of the frame, so caching is exact) */
const MEMO = new WeakMap<WhipPath["camAt"], { cams: Map<string, Cam>; speeds: Map<string, number> }>();
/** the gate speed (px/f at 1080 x 1920) of shot `id` between frames g - 1 and g; 0 for a cut */
export const gateSpeed = (camAt: WhipPath["camAt"], id: number, g: number, cutPx = 600): number => {
  let m = MEMO.get(camAt);
  if (!m) MEMO.set(camAt, (m = { cams: new Map(), speeds: new Map() }));
  const key = `${id}:${g}`, hit = m.speeds.get(key);
  if (hit !== undefined) return hit;
  if (m.cams.size > 20000) m.cams.clear();
  if (m.speeds.size > 20000) m.speeds.clear();
  const cams = m.cams, cam = (h: number): Cam => {
    const k = `${id}:${h}`;
    let c = cams.get(k);
    if (!c) cams.set(k, (c = camAt(id, h)));
    return c;
  };
  const a = cam(g - 1), b = cam(g), v = screenMotion(a, b) > cutPx ? 0 : screenMotion(a, b, GATE_DEPTHS);
  m.speeds.set(key, v);
  return v;
};
const frag = /* glsl */ `
uniform float amount;   // shutter x gate x strength (0 = off): fraction of the last frame's motion that is smeared
uniform mat4 reproj;    // this camera's view space -> previous frame's clip space
uniform vec2 tanH;      // (tan(fov/2) * aspect, tan(fov/2)) of this camera
uniform float maxLen;   // longest smear, fraction of the output height
uniform vec4 keep;      // tracked object: xy uv, z radius (fraction of the height), w view depth (m); w <= 0: none
uniform float flash;    // whiteout 0..1
uniform vec3 flashCol;  // linear HDR white of the whiteout

vec2 motionAt(const in vec2 uv, const in float depth) {
  float z = getViewZ(depth);                       // negative in front of the lens
  vec3 v = vec3((uv * 2.0 - 1.0) * tanH * (-z), z);
  vec4 p = reproj * vec4(v, 1.0);
  if (p.w <= 1e-4) return vec2(0.0);               // behind the previous lens: no reliable motion
  return uv - (p.xy / p.w * 0.5 + 0.5);
}
float keepAt(const in vec2 uv, const in float dist) {   // 1 = this pixel is the tracked object
  if (keep.w <= 0.0) return 0.0;
  vec2 d = (uv - keep.xy) * vec2(resolution.x / resolution.y, 1.0);
  float inDisc = 1.0 - smoothstep(keep.z * 1.05, keep.z * 1.5, length(d));
  float atDepth = 1.0 - smoothstep(0.12, 0.3, abs(dist - keep.w) / keep.w);
  return inDisc * atDepth;
}
void mainImage(const in vec4 inputColor, const in vec2 uv, const in float depth, out vec4 outputColor) {
  vec3 col = inputColor.rgb;
  if (amount > 0.0) {
    vec2 m = motionAt(uv, depth) * amount;
    vec2 mpx = m * resolution;
    float L = length(mpx), Lmax = maxLen * resolution.y;
    if (L > Lmax) { m *= Lmax / L; L = Lmax; }
    float sharp = keepAt(uv, -getViewZ(depth));
    m *= 1.0 - sharp; L *= 1.0 - sharp;
    if (L > 0.75) {
      int n = int(clamp(ceil(L / 1.5), 3.0, float(MAXS)));
      vec3 acc = vec3(0.0); float wsum = 0.0;
      for (int i = 0; i < MAXS; i++) {
        if (i >= n) break;
        float t = (float(i) + 0.5) / float(n) - 0.5;  // centred shutter
        vec2 suv = clamp(uv + m * t, texelSize * 0.5, 1.0 - texelSize * 0.5);
        float w = 1.0 - 0.35 * abs(2.0 * t);          // slightly soft ends: no hard double edges on long smears
        if (keep.w > 0.0) w *= 1.0 - keepAt(suv, -getViewZ(readDepth(suv)));  // the tracked object never smears outward
        acc += texture2D(inputBuffer, suv).rgb * w; wsum += w;
      }
      if (wsum > 1e-3) col = mix(col, acc / wsum, clamp(wsum / (0.6 * float(n)), 0.0, 1.0));
    }
  }
  // the whiteout spares the locked object: the coin stays solid while the world around it blooms to white
  if (flash > 0.0) col = mix(col, flashCol, flash * (1.0 - 0.85 * keepAt(uv, -getViewZ(depth))));
  outputColor = vec4(col, inputColor.a);
}`;

/** the THREE camera exactly as world.ts poses it for a Cam */
const pose = (c: PerspectiveCamera, s: Cam, aspect: number) => {
  c.position.set(...s.pos); c.up.set(0, 1, 0); c.lookAt(...s.look); c.rotateZ(s.roll);
  c.fov = s.fov; c.aspect = aspect; c.near = 0.1; c.far = 1500; c.updateProjectionMatrix(); c.updateMatrixWorld(true);
};

export class MotionBlurEffect extends Effect {
  /** fraction of a frame's motion that is smeared for moderate moves (0.5 = 180 deg shutter) */
  shutter = 0.5;
  /** the smear's soft ceiling, px at 1920 high: fast whips saturate near it (shapes stay legible) */
  maxPx = 64;
  /** gate, px of motion per frame at 1080 x 1920: no blur below lo, full above hi, none above cutPx (a cut) */
  lo = 22; hi = 60; cutPx = 600;
  /** last frame's numbers (for tests and logs): picture motion px/f, gate 0..1, whip envelope 0..1, smear px at 1920 */
  last = { speed: 0, gate: 0, whip: 1, len: 0 };
  private now = new PerspectiveCamera(); private prev = new PerspectiveCamera();
  private m = new Matrix4(); private aspect = ASPECT; private gain = 1;
  constructor() {
    super("MotionBlurEffect", frag, {
      blendFunction: BlendFunction.NORMAL,
      attributes: EffectAttribute.CONVOLUTION | EffectAttribute.DEPTH,
      defines: new Map<string, string>([["MAXS", String(MAXS)]]),
      uniforms: new Map<string, Uniform>([
        ["amount", new Uniform(0)], ["reproj", new Uniform(new Matrix4())], ["tanH", new Uniform(new Vector2(1, 1))],
        ["maxLen", new Uniform(0.05)], ["keep", new Uniform(new Vector4(0, 0, 0, -1))],
        ["flash", new Uniform(0)], ["flashCol", new Uniform(new Vector3(1.45, 1.4, 1.3))],
      ]),
    });
  }
  /** global multiplier on the blur (1 = default, 0 = off) */
  set strength(v: number) { this.gain = v; }
  get strength() { return this.gain; }
  /** longest smear of any pixel, fraction of the frame height (default 0.05 = 96 px at 1920) */
  set maxLen(v: number) { this.uniforms.get("maxLen")!.value = v; }
  setSize(width: number, height: number) { if (width > 0 && height > 0) this.aspect = width / height; }
  /** per frame: the camera now and one frame earlier (camAt(id, f), camAt(id, f - 1): pure, so out-of-order rendering
   *  stays deterministic), the output height in px (blur lengths are fractions of the frame, so the look does not
   *  change with the output size; heightPx only scales the tap count through the shader's resolution) and the shot's
   *  path (whip: { camAt, id, f }) for the whip envelope (without it every fast frame gets its full blur). */
  setMotion(now: Cam, prev: Cam, heightPx: number, whip?: WhipPath) {
    void heightPx;
    const U = this.uniforms;
    // the camera's own blur gain (opt-in, 0..1): skip the gate maths entirely for the calm grammar's frames
    const ask = Math.max(0, Math.min(1, now.blur ?? BLUR_DEFAULT));
    if (ask <= 0) {
      this.last = { speed: 0, gate: 0, whip: 0, len: 0 };
      U.get("amount")!.value = 0;
      U.get("flash")!.value = Math.max(0, Math.min(1, now.flash ?? 0));
      this.keepOf(now);
      return;
    }
    const cut = screenMotion(prev, now) > this.cutPx, speed = cut ? 0 : screenMotion(prev, now, GATE_DEPTHS);
    const g = cut ? 0 : Math.max(0, Math.min(1, (speed - this.lo) / (this.hi - this.lo)));
    const gate = g * g * (3 - 2 * g);
    const env = gate > 0 && whip ? whipEnvelope((h) => (h === whip.f ? speed : gateSpeed(whip.camAt, whip.id, h, this.cutPx)), whip.f, this.lo) : 1;
    // the smear of the frame's motion, soft-capped near maxPx (as a share of that motion)
    const share = speed > 1e-6 ? (this.maxPx * (1 - Math.exp((-this.shutter * speed) / this.maxPx))) / speed : this.shutter;
    const amount = this.gain * share * gate * env * ask, flash = Math.max(0, Math.min(1, now.flash ?? 0));
    this.last = { speed, gate, whip: env, len: amount * speed };
    U.get("amount")!.value = amount;
    U.get("flash")!.value = flash;
    const t = this.keepOf(now);
    if (amount <= 0) return;
    pose(this.now, now, this.aspect); pose(this.prev, prev, this.aspect);
    this.m.multiplyMatrices(this.prev.projectionMatrix, this.prev.matrixWorldInverse).multiply(this.now.matrixWorld);
    (U.get("reproj")!.value as Matrix4).copy(this.m);
    (U.get("tanH")!.value as Vector2).set(t * this.aspect, t);
  }
  /** the tracked object (kept sharp in the blur, spared by the whiteout); returns tan(fov / 2) */
  private keepOf(now: Cam) {
    const t = Math.tan((now.fov * Math.PI) / 360), k = this.uniforms.get("keep")!.value as Vector4;
    const q = now.track ? project(now, now.track) : null;
    if (q && q.z > 0.05) k.set(q.x * 0.5 + 0.5, q.y * 0.5 + 0.5, Math.max(0.004, (now.trackR ?? 0.08) / (q.z * t)) * 0.5, q.z);
    else k.set(0, 0, 0, -1);
    return t;
  }
}
