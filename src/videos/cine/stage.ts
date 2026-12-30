// THE STAGE of the proof film: builds the set, the train, the actors and the air once, then poses them for any moment.
import { Actor } from "./card";
import { CAST, telegram } from "./cast";
import { Film, type Shot, type V3 } from "./film";
import { Puffs, plume, type Puff } from "./fx";
import type { Human } from "./human";
import { lantern as lanternModel } from "./kit";
import { train } from "./loco";
import { HALOS, LAMPS, station } from "./sets/station";
import { BLACK, CAMERA, headlight, KID, lantern, lightAt, MAN, PAPER, RAIL_Y, trainZ, TRACK_X, trainGlow } from "./story";

/** warm breath in cold air: a small cloud at every breath out */
const breath = (t: number, h: Human, from: number): Puff[] => {
  const o: Puff[] = [], b = h.at(t), rate = 0.24 + 1.31 * b.puff, T = 30 / rate, seed = h.s.seed ?? 1;
  for (let i = Math.floor((t - 45) / T); i <= t / T; i++) { const f0 = (i + 0.6) * T; if (f0 < from || f0 > t) continue; const e = h.at(f0), a = (e.headYaw * Math.PI) / 180, m: V3 = [e.neck[0] + Math.sin(a) * 0.2 * e.k, e.neck[1] + 0.1 * e.k, e.neck[2] + Math.cos(a) * 0.2 * e.k]; o.push(...plume(t, { at: () => m, from: f0, to: f0 + 0.36 * T, rate: 14, life: 0.95, v: [Math.sin(a) * 1.1, -0.12, Math.cos(a) * 1.1], drag: 3.2, rise: 0.12, r0: 0.025, grow: 0.15, a: 0.05 + 0.1 * e.puff, w: 0.9, spread: 0.12, seed: seed * 50 + i })); }
  return o;
};
export const film = (R: Film) => {
  const set = station(), T = train(), man = new Actor(R, CAST.SIGNALMAN, MAN.s, (t) => (t >= PAPER.given ? [telegram(1, t > PAPER.crushed + 4 ? 0.5 : 1)] : [])), kid = new Actor(R, CAST.BOY, KID.s, (t) => (t < PAPER.given ? [telegram(1)] : [])), lamp = lanternModel(), air = new Puffs(320);
  R.scene.add(set.g, T.g, man.group, kid.group, lamp.g, air.mesh);
  return (frame: number): Shot => {
    const { cam } = CAMERA.at(frame), L = lightAt(frame), dark = frame >= BLACK;
    const lampsAt = (t: number) => [...LAMPS, headlight(t, T.lampAt), lantern(t), trainGlow(t), ...HALOS], lamps = lampsAt(frame);
    return {
      cam, light: L, lamps, mirror: 0, fade: dark ? 0 : 1, N: dark ? 1 : undefined,
      update: (t, c) => {
        const now = lampsAt(t); now.forEach((q, k) => Object.assign(lamps[k], { at: q.at, I: q.I, cone: q.cone, col: q.col, fog: q.fog }));
        const z = trainZ(t); T.g.visible = z > -110; T.g.position.set(TRACK_X, RAIL_Y, z); T.run(t * 0.567);
        const own = lamps.filter((q) => q.shadow || q.I > 0); man.update(t, L, own, { near: 0.1 }); kid.update(t, L, own);
        const h = man.hand(0), h0 = MAN.at(t - 2).ha[0], b = man.b.ha[0]; lamp.g.position.set(...h); lamp.g.rotation.set(-(b[2] - h0[2]) * 2.6, (man.b.chestYaw * Math.PI) / 180 + Math.PI, (b[0] - h0[0]) * 2.6 + 0.03 * Math.sin(t * 0.23)); // it swings behind the hand
        const near = z > -75 && t > 280, at = (p: V3) => (f: number): V3 => [TRACK_X + p[0], RAIL_Y + p[1], trainZ(f) + p[2]];
        air.set([...breath(t, MAN, 0), ...breath(t, KID, 60),
          ...(near ? [...plume(t, { at: at(T.chimney), rate: 13, life: 2.6, v: [0, 4.2, 6], drag: 1.1, rise: 0.7, r0: 0.32, grow: 0.95, a: 0.7, w: 1 }), ...plume(t, { at: at(T.cocks), rate: 22, life: 1.3, v: [2.6, 0.1, 5], drag: 2.4, rise: 0.5, r0: 0.12, grow: 0.62, a: 0.42, w: 0.85, seed: 5 }), ...plume(t, { at: at([-T.cocks[0], T.cocks[1], T.cocks[2]]), rate: 16, life: 1.2, v: [-2.6, 0.1, 5], drag: 2.4, rise: 0.5, r0: 0.12, grow: 0.62, a: 0.4, w: 0.85, seed: 8 })] : [])], c.position);
      },
    };
  };
};
