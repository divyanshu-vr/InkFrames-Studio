// SILVER (owner LOOK): the old-film look inside screen-space rectangles (the films inside the film: the yard camera's
// rectangle 13 -> 14, the hall's cloth screen 14 / 15 / 17, the strip's frames 16, the finger-frame 8 / 9 / 20, the
// flicker between the thrones 2). A post Effect after the grade: up to SILVER_MAX rectangles per frame, each
// [x0, y0, x1, y1] in frame fractions from the TOP left with a strength k (0..1). Inside, on every film frame (16 fps):
//  - ORTHOCHROMATIC black and white: blind to red (reds print dark, skin mid-grey, skies and whites burn out), a milky
//    print black (7 %) and a paper white, a faint warm silver tint;
//  - a soft vignette to the rectangle's edges, rounded corners (6 % of the short side, a 1.5 px edge);
//  - a flicker of +-8 % of the brightness, a GATE WEAVE (the picture jumps up to 1 px up / down, 0.5 px sideways);
//  - a few white specks (now and then a dark one) and ONE hairline scratch that wanders slowly sideways and comes and
//    goes in runs of 1.5 s;
//  - optionally a thin black border outside the gate: push the rect through silverRectOf(rect, k, borderPx) (a plain
//    { rect, k } literal has no border).
// The scenes ask for it with out.silver.push({ rect, k }) (cast.ts SilverRect); world.ts keeps them as world.silver.
// step16(t): actors inside a film move at 16 fps (quantise their story time with it).
import { Effect, BlendFunction } from "postprocessing";
import { Uniform, Vector4 } from "three";
import type { SilverRect } from "./cast";

export const SILVER_MAX = 3;
/** the old film's frame rate: quantise an actor's story time t to it (16 fps) */
export const step16 = (t: number) => Math.floor(t * 16 + 1e-6) / 16;
/** the film's own frame index at story time t (the flicker, weave, specks and scratch change on it) */
export const filmFrame = (t: number) => Math.floor(t * 16 + 1e-6);
/** a SILVER rectangle with a thin black border (borderPx px of a 1920-tall frame) outside its rounded gate */
export const silverRectOf = (rect: SilverRect["rect"], k: number, borderPx = 3): SilverRect & { border: number } => ({ rect, k, border: borderPx });

const frag = /* glsl */ `
uniform vec4 silverRect[${SILVER_MAX}];
uniform float silverK[${SILVER_MAX}];
uniform float silverB[${SILVER_MAX}];
uniform int silverN;
uniform float silverSeed;

float sHash(vec2 p) { return fract(sin(dot(p, vec2(127.1, 311.7))) * 43758.5453); }

// the gate weave: inside a rectangle the picture jumps by up to 1 px up / down and 0.5 px sideways on every film frame
void mainUv(inout vec2 uv) {
  vec2 q = vec2(uv.x, 1.0 - uv.y);
  for (int i = 0; i < ${SILVER_MAX}; i++) {
    if (i >= silverN) break;
    vec4 r = silverRect[i];
    if (q.x < r.x || q.x > r.z || q.y < r.y || q.y > r.w) continue;
    float k = clamp(silverK[i], 0.0, 1.0);
    vec2 w = vec2(sHash(vec2(silverSeed, 3.1 + float(i))), sHash(vec2(silverSeed, 7.7 + float(i)))) - 0.5;
    uv += k * vec2(w.x, 2.0 * w.y) / vec2(1080.0, 1920.0);  // px of the 1080 x 1920 design frame
    break;
  }
}

void mainImage(const in vec4 inputColor, const in vec2 uv, out vec4 outputColor) {
  vec3 c = inputColor.rgb;
  vec2 q = vec2(uv.x, 1.0 - uv.y);
  float asp = resolution.x / resolution.y, px = 1.0 / resolution.y;
  for (int i = 0; i < ${SILVER_MAX}; i++) {
    if (i >= silverN) break;
    vec4 r = silverRect[i];
    float k = clamp(silverK[i], 0.0, 1.0), fi = float(i);
    vec2 size = max(r.zw - r.xy, vec2(1e-4));
    vec2 ctr = 0.5 * (r.xy + r.zw);
    // rounded box in frame-height units
    vec2 p = (q - ctr) * vec2(asp, 1.0), hs = 0.5 * size * vec2(asp, 1.0);
    float rad = 0.06 * min(hs.x, hs.y) * 2.0;
    vec2 d = abs(p) - hs + rad;
    float sd = length(max(d, 0.0)) + min(max(d.x, d.y), 0.0) - rad;
    float edge = 1.5 * px, bw = silverB[i] / 1920.0;
    float inside = 1.0 - smoothstep(-edge, edge, sd);
    float band = bw > 0.0 ? 1.0 - smoothstep(-edge, edge, sd - bw) : 0.0;
    if (inside <= 0.0 && band <= 0.0) continue;
    // orthochromatic: almost blind to red, mostly blue; a heavy toe (the pale cartoon skin prints a light mid-grey,
    // about 0.69; reds near black) and the highlights burnt out (skies and whites go paper white)
    float g = dot(c, vec3(0.06, 0.40, 0.54));
    float t = pow(max(clamp((g - 0.05) / 0.87, 0.0, 1.0), 1e-5), 1.5);
    t = mix(t, t * t * (3.0 - 2.0 * t), 0.3);
    t = mix(t, 1.0, 0.75 * smoothstep(0.68, 0.9, t));
    vec2 n = (q - ctr) / (0.5 * size);
    float vig = 1.0 - 0.32 * smoothstep(0.45, 1.3, length(n));
    float flick = 1.0 + 0.08 * (2.0 * sHash(vec2(silverSeed, fi + 0.5)) - 1.0);
    float tone = (0.07 + 0.9 * t) * vig * flick;
    // specks: square cells (14 down the rectangle), about three a frame, most white, now and then a dark one
    vec2 gp = (q - r.xy) / size.y * vec2(asp, 1.0) * 14.0 + vec2(silverSeed * 7.13, silverSeed * 3.71);
    vec2 cell = floor(gp);
    float h = sHash(cell + silverSeed), rs = mix(0.05, 0.14, sHash(cell * 1.7 + 4.2));
    vec2 off = vec2(sHash(cell + 9.1), sHash(cell + 2.3)) - 0.5;
    float speck = step(0.985, h) * (1.0 - smoothstep(0.5 * rs, rs, length(fract(gp) - 0.5 - 0.6 * off)));
    tone = mix(tone, h > 0.998 ? 0.08 : 0.97, 0.85 * speck);
    // ONE hairline scratch: drifts slowly across (about 20 s a sweep), on in runs of 1.5 s, broken along its length
    float sx = 0.5 + 0.34 * sin(silverSeed * 0.02 + fi * 2.0) + 0.004 * sin(silverSeed * 1.7);
    float on = step(0.3, sHash(vec2(floor(silverSeed / 24.0), 5.0 + fi)));
    float dpx = abs((q.x - r.x) / size.x - sx) * size.x * 1080.0;
    float scratch = on * (1.0 - smoothstep(0.4, 1.2, dpx)) * (0.55 + 0.45 * sHash(vec2(floor(q.y * 1920.0 / 9.0), silverSeed)));
    tone = clamp(mix(tone, 0.96, 0.35 * scratch), 0.0, 1.0);
    vec3 silver = vec3(tone) * vec3(1.0, 0.985, 0.955);
    c = mix(c, silver, inside * k);
    c = mix(c, vec3(0.012), band * (1.0 - inside) * k);
  }
  outputColor = vec4(c, inputColor.a);
}
`;

export class SilverEffect extends Effect {
  constructor() {
    super("SilverEffect", frag, {
      blendFunction: BlendFunction.NORMAL,
      uniforms: new Map<string, Uniform>([
        ["silverRect", new Uniform(Array.from({ length: SILVER_MAX }, () => new Vector4()))],
        ["silverK", new Uniform(new Array(SILVER_MAX).fill(0))],
        ["silverB", new Uniform(new Array(SILVER_MAX).fill(0))],
        ["silverN", new Uniform(0)],
        ["silverSeed", new Uniform(0)],
      ]),
    });
  }
  /** hand this frame's rectangles over (seed: the film-frame index, filmFrame(t)) */
  setRects(rects: readonly SilverRect[], seed: number) {
    const u = this.uniforms, R = u.get("silverRect")!.value as Vector4[], K = u.get("silverK")!.value as number[], B = u.get("silverB")!.value as number[];
    const n = Math.min(SILVER_MAX, rects.length);
    for (let i = 0; i < SILVER_MAX; i++) {
      const s = rects[i] as (SilverRect & { border?: number }) | undefined;
      if (i < n && s) { R[i].set(...s.rect); K[i] = s.k; B[i] = s.border ?? 0; } else { R[i].set(0, 0, 0, 0); K[i] = 0; B[i] = 0; }
    }
    u.get("silverN")!.value = n;
    u.get("silverSeed")!.value = seed % 997;
  }
}
