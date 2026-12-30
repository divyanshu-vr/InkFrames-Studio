// HALL: shots 14, 15 (hall_dark: MATCH 2 in from the yard camera's rectangle; 1913, the film is a hit; four years
// later the same cook plays Rama and Sita, on the screen), 17, 18 (silent films; on stage men always played the
// women) and 19 (TIME 20 into hall_today: the school annual day, somebody's son as the queen, nobody laughing).
// Owner SCENE-HALL (FOUNDATION: final cameras and lenses, PLACEHOLDER staging, the screen's SILVER rectangle).
//   14-15  the hall master exact at MATCH 2's centre (pinned), then ONE push (1.25x) to `hall_screen` in 15
//   17-19  ONE slow hold on the master through the join and the time dissolve, then a 1.25x push toward the
//          schoolboy queen's face; IRIS 2 closes on it
// STAGING-HALL-2 (round 3, 2026-11-23): the house on the set's own seats (CHAIRS_1913 cane chairs, the plank bench,
// CHAIRS_TODAY_*), the musicians on their marks, the heart man IS the cougher (he springs up in profile for both),
// the footlights lit on "stage".
// HALL-FIX (round 4): nobody appears or disappears; the hero, his neighbour and the boy stand on their marks from
// 14's first frame to 18's end and react by moving; 17's camera is already creeping through its crossfade.
import type { Key, Dof } from "../camkit";
import { LENS_PX } from "../camkit";
import type { ShotDef } from "../shots";
import type { Stage, CamInfo } from "../cast";
import { shotByLabel, BEATS, COUGH_T } from "../shots";
import { V, hold, creep, push, SLOW } from "./shotkit";
import { pulledBack } from "../sets/masters";
import { screenW, screenH, ROLL, CHAIRS_1913, CHAIRS_TODAY_FRONT, CHAIRS_TODAY_BACK } from "../sets/cinema";
import { EYE } from "../sets/qmasters";
import { MK, camOf, silverRect } from "./qblock";
import { PT, act, back, special, ramp } from "./kit";
import type { Put } from "./kit";
import { track } from "./anim";
import type { Act } from "./anim";
import { Q, audience, parent, wingLady, crownSlip } from "../qcast";
import type { Char } from "../rcast";
import type { Outfit } from "../toon";
import type { TOutfit } from "../dress";
import { FPS } from "../timing";
import { step16, silverRectOf } from "../silver";
import { propCard } from "../props";
import { puffs } from "../fx2";
import type { V3 } from "../sets/types";
import { silhouette, silHand, phoneGlow, look1913, lookToday, backdrop, flash, marigold, notes, footlights } from "./hall_aud";
import type { SilPose, Sil, Drop } from "./hall_aud";

const S14 = shotByLabel("14"), S15 = shotByLabel("15"), S17 = shotByLabel("17"), S19 = shotByLabel("19");
const HALL = V("hall", "hall");
const P15 = S15.a + 50, D15 = 150;
// exact at MATCH 2's centre (14's start, where the pin freezes it), creeping in after
const cam1415 = push(creep(HALL, S14.a, [[S14.a, SLOW / 2], [S14.a + 30, SLOW / 20]]),hold(V("hall", "hall_screen"), P15 + D15, SLOW / 2), P15, D15);
const KID = MK("hall", "kidQueen"), KID_FACE: V3 = [KID[0], KID[1] + EYE.kid, KID[2]];
const P19 = S19.a + 20, D19 = 120;
// 17 eases in: already creeping at SLOW through the 20 f crossfade out of 16, gliding down to the long hold's SLOW / 2
const cam1719 = push(creep(HALL, P19, [[S17.a - 12, SLOW], [S17.a + 45, SLOW / 2]]),hold(pulledBack(HALL, KID_FACE, 0.8), P19 + D19, SLOW / 2), P19, D19);
export const CAMS: Record<number, Key[]> = {
  14: [{ f: S14.a, s: cam1415 }], 15: [{ f: S15.a, s: cam1415 }],
  17: [{ f: S17.a, s: cam1719 }], 18: [{ f: shotByLabel("18").a, s: cam1719 }], 19: [{ f: S19.a, s: cam1719 }],
};
export const DOF: Dof[] = [{ f: S14.a, cInf: LENS_PX.master }, { f: S17.a, cInf: LENS_PX.master }];

// ---------------- STAGING ----------------
const L2 = 2 / 30, T = (k: string) => BEATS[k];
const SCR = PT("hall", "screen"), CX = SCR[0], SCR_Y0 = SCR[1] - screenH / 2;
const AUD0 = MK("hall", "aud0"), AUD5 = MK("hall", "aud5");
/** the seat tops (sets/cinema SEAT_Y); a back view on a cane chair sits just in front of its hoop back (the hoop hides
 *  the lower back); on the bench just in front of its near edge; a stood-up profile a step nearer still */
const SEAT = AUD0[1] - 0.02, ZF = AUD0[2] + 0.1, BENCH_Z = AUD5[2] - 0.08, ZB = BENCH_Z + 0.18;
/** today: the monobloc back row (sets/cinema BACKROW_TODAY_Z) and the parents standing in its gaps */
const ZT_ROW = AUD5[2] - 0.22, ZT = ZT_ROW + 0.13, ZP = ZT_ROW + 0.07;
/** the film on the cloth: the painted backdrop and the actor's feet just in front of it */
const DROP: V3 = [CX, SCR_Y0, SCR[2] + 0.08], ON: V3 = [CX, SCR_Y0 + 0.02, SCR[2] + 0.14];
const HARM = MK("hall", "harmonium"), TABLA = MK("hall", "tabla");
/** the boy standing on the bench (s 1.05: in the push his eyes ~60 %, head top ~51 %, under Sita); bareheaded */
const BOY: Char = { ...audience(5), id: "audBoy", o: { ...(audience(5).o as TOutfit), build: "kid", moustache: undefined, hat: undefined, tx: undefined, name: "audBoy" } as Outfit, okey: "audBoy", s: 1.05 };
/** the HERO of the house: the heart man of 14 IS the cougher of 15 (a dark maroon pagdi); his NEIGHBOUR thumps his
 *  back (a black cap). Dark headgear: see the TRAP at the standees */
const HERO: Char = { ...audience(0), id: "audHero", o: { ...(audience(0).o as TOutfit), tx: { b: { turban: { k: "flat", col: "#5a2424", bold: true } } }, name: "audHero" } as Outfit, okey: "audHero", s: 1.04 };
const NEIGH: Char = { ...audience(7), id: "audNeigh", o: { ...(audience(7).o as TOutfit), hat: "topi", hatCol: "#1d1b20", name: "audNeigh" } as Outfit, okey: "audNeigh", s: 1.0 };
const t0Of = (label: string) => shotByLabel(label).a / FPS;

const put = (out: Stage, cam: CamInfo, t: number, x: Put) => act(out, cam, t, { idle: "extra", noBlob: true, ...x });
const side = (out: Stage, cam: CamInfo, t: number, who: Char, p: V3, dir: 1 | -1, a: Act) =>
  put(out, cam, t, { who, p, a: { sideView: true, sideMode: "stand", ...a }, mirror: dir < 0, shadow: false });
const card = (out: Stage, cam: CamInfo, name: string, p: V3) => { const c = propCard(name); out.places.push(special(cam, c.key, c.card, c.draw, p[0], p[1], p[2], c.s)); };

/** the film on the screen (actors step at 16 fps): the queen's appeal (14, 15, 17), the splice to the Ramayana forest,
 *  Rama on "Rama", Sita under her tree on "Sita" (the same face; the actor never coughs, never looks at the hall) */
const film = (out: Stage, cam: CamInfo, t: number, id: number) => {
  const ts = step16(t), ram = T("15.ramayana") - L2, rama = T("15.rama") - L2, sita = T("15.sita") - L2;
  let drop: Drop = "palace", who: Char | null = Q.queen;
  let a: Act = { pose: "appeal", k: 0.62 + 0.38 * Math.sin(ts * 2.3), lookY: -1, expr: "devotion" };
  if (id === 15 && t >= ram) { drop = "forest"; who = null; }
  if (id === 15 && t >= rama) { who = Q.rama; a = { expr: "serene", look: 0, lookY: -0.1, tilt: 2 * Math.sin(ts * 1.1) }; }
  if (id === 15 && t >= sita) { drop = "tree"; who = Q.sita; a = { expr: "serene", lookY: -0.15, tilt: 4 }; }
  if (id === 17) a = { ...a, talk: ts >= T("17.films") - 0.05 && ts < T("17.away") + 0.15 ? "mime" : undefined };
  const jump = id === 15 && t >= ram && t < ram + 2 / FPS ? 0.1 : 0;
  backdrop(out, cam, drop, [DROP[0], DROP[1] + jump, DROP[2]], screenW);
  if (who) put(out, cam, ts, { who, p: [ON[0], ON[1] + jump, ON[2]], a, yaw: 0, shadow: false });
  if (jump) flash(out, SCR, screenW, screenH);
};

/** the musicians on their marks (the stage's front left, under the screen): harmonium (pumping) and tabla; 17 on
 *  "voice" one big sad chord + notes */
const band = (out: Stage, cam: CamInfo, t: number, id: number) => {
  const voice = T("17.voice") - L2, big = id === 17 && t >= voice;
  const kb = big ? ramp(t, voice, voice + 0.3) * (1 - ramp(t, voice + 1.5, voice + 1.9)) : 0;
  put(out, cam, t, { who: Q.harmonium, p: HARM, a: { mode: "cross", pose: "fan", k: (t * (1.3 - 0.6 * kb)) % 1, amp: 1 + 0.9 * kb,
    expr: kb > 0.2 ? "sad" : "smile_closed", lean: -7 * kb, nod: 0.25 * kb, lookY: kb > 0.2 ? -0.4 : 0.2 } });
  card(out, cam, "harmonium", [HARM[0], HARM[1], HARM[2] + 0.18]);
  put(out, cam, t, { who: Q.tabla, p: TABLA, a: { mode: "cross", pose: "drum", k: (t * 2.4) % 1, expr: "smile", look: -0.4, lookY: 0.3 } });
  card(out, cam, "tabla", [TABLA[0], TABLA[1], TABLA[2] + 0.18]);
  if (id === 17) notes(out, [HARM[0] + 0.1, 1.45, HARM[2] + 0.3], t, voice, 3, 0.22, true);
};

/** the 1913 house from behind, on the set's seats. Cane chairs CHAIRS_1913 (the second, dx -0.6, stays EMPTY: it is in
 *  front of the band); the bench's left half stays clear for the band too. clap "lo" = hands at the chin (in front of
 *  a face that matters) */
type Seat = { dx: number; z: number; look: number; clap: "hi" | "lo"; i: number };
const FR = (n: number, look: number, clap: Seat["clap"], i: number): Seat => ({ dx: CHAIRS_1913[n], z: ZF, look, clap, i });
const BN = (dx: number, look: number, clap: Seat["clap"], i: number): Seat => ({ dx, z: ZB, look, clap, i });
const H13 = { a: FR(0, 2, "hi", 0), b1: FR(2, 4, "lo", 2), c: FR(3, 6, "lo", 3), e: FR(4, 3, "hi", 5), e2: BN(1.02, 1, "hi", 7) } as const;
/** silhouette sizes: the chairs in front of the boy (b1) and of the standees (c) hold kids, so those read to the hips */
const SIL_S: Partial<Record<keyof typeof H13, number>> = { b1: 0.8, c: 0.8 };
type Who1913 = keyof typeof H13;
const seatOf = (w: Who1913, dy = 0): V3 => { const s = H13[w]; return [CX + s.dx, SEAT + dy, s.z]; };

/** the crowd's shared beat: the gasp and the claps on "hit" (14), hands folded for Rama, a jolt on each cough burst,
 *  the start on "Sita" (15); a quiet sway in 17-18. Nobody rises into view, nobody leaves */
const crowd = (t: number, s: Seat, id: number): { pose: SilPose; dy: number } => {
  const i = s.i;
  let pose: SilPose = "still", dy = 0.008 * Math.sin(t * 1.3 + i * 1.9);
  if (id === 14 || id === 15) {
    const hit = T("14.hit") - L2, rama = T("15.rama") - L2, sita = T("15.sita") - L2;
    if (t >= hit && t < hit + 0.3) dy += 0.06 * Math.sin(((t - hit) / 0.3) * Math.PI);
    if (t >= hit + 0.05 + 0.03 * (i % 3) && t < 47.1 + 0.12 * (i % 3)) {
      const alt = Math.floor((t - hit) * 9 + i) % 2 === 1;
      pose = s.clap === "hi" ? (alt ? "clap1" : "clap0") : alt ? "low1" : "low0";
    }
    if (t >= rama + 0.03 * (i % 4) && t < COUGH_T.bursts[0] - L2) pose = "pray"; // the cough jolts the hands down
    for (const b of COUGH_T.bursts) if (t >= b - L2 && t < b + 0.16) dy += 0.045 * Math.sin(((t - b + L2) / 0.22) * Math.PI);
    if (t >= sita) dy = 0.06 * ramp(t, sita, sita + 0.07);
  }
  return { pose, dy };
};

/** HALL-FIX (round 4, the user's note): NOBODY appears or disappears in the hall. Everyone who reacts is on his mark
 *  from the first frame of 14 to the end of 18 and reacts by MOVING: the two STANDEES on the cheap floor between the
 *  bench and the stage lip, in profile facing the screen (left), and the BOY standing on the bench (back view; he
 *  turns round on "Sita" and back).
 *  TRAP (geometry): only this near the stage is a standing face above 62 % in the push (the hero's eyes ~60 %); their
 *  crowns then cross the screen's bottom edge in the master (the SILVER rectangle has no depth), so they wear DARK
 *  headgear, which reads the same in silver. The bench hides their legs. */
const SZ = -4.4;
// the hero stands clear of the boy's big head (right of it in every framing); the neighbour a step nearer us, on his right
const HERO_P: V3 = [CX + 0.58, 0, SZ], NEIGH_P: V3 = [CX + 0.86, 0, SZ + 0.2], BOY_P: V3 = [CX + 0.02, SEAT, BENCH_Z + 0.05];
/** 16 hides the reset: from here (story s) the house watches again, unfrozen, on the same marks */
const RESET = () => t0Of("17") - 1.2;

/** THE HERO: the heart man of 14 IS the cougher of 15. "hit": the hand comes up to his heart; Rama: palms together;
 *  each cough burst one hack in profile (k runs one cycle per burst gap); "Sita": the shock, his hand cupped, frozen */
const hero = (out: Stage, cam: CamInfo, t: number, id: number) => {
  const hit = T("14.hit"), rama = T("15.rama"), sitaW = T("15.sita"), sita = sitaW - L2, [b1, b2] = COUGH_T.bursts, H = HERO.s ?? 1;
  side(out, cam, t, HERO, HERO_P, -1, track(t, [
    { t: hit - 0.04, a: { expr: "awe", sideArm: "hold", lookY: -0.5, brow: 0.4 }, dur: 4 },
    { t: hit + 0.3, a: { expr: "devotion", lean: 6, lookY: -0.6 } },
    { t: 46.95, a: { expr: "smile_closed", lean: 2, lookY: -0.4 } },
    { t: 47.5, a: { sideArm: undefined, lean: 0, brow: 0 }, dur: 10 },
    { t: rama + 0.05, a: { expr: "devotion", sideArm: "namaste", lookY: -0.5 }, dur: 8 },
    { t: b1, a: { expr: "puffed", sideArm: "cough", k: 0, rate: 1 / (b2 - b1), bend: 8, lookY: 0.2, brow: 0.3 }, dur: 3 },
    { t: b1 + 0.18, a: { expr: "pained", bend: 4 } },
    { t: b2, a: { expr: "puffed", bend: 9 }, dur: 2 },
    { t: sitaW, a: { expr: "shock", sideArm: "cup", rate: 0, k: 0.5, bend: 0, lookY: -0.45, brow: 0.7, freeze: sita + 0.25 }, dur: 3 },
    { t: RESET(), a: { expr: "smile_closed", sideArm: undefined, k: 0, brow: 0, lookY: -0.45, freeze: 1e9 } },
    { t: ROLL.t0 + 0.3, a: { expr: "awe", lookY: -0.3 } },
    { t: T("18.women") + 0.2, a: { expr: "grin" } },
  ], { expr: "smile_closed", lookY: -0.45 }, [{ t: hit, kind: "jolt", amp: 1.1 }, { t: b1, kind: "jolt", amp: 1.3 }, { t: b2, kind: "jolt", amp: 1.3 }]));
  // a short puff out of his mouth on each hack (facing left)
  if (id === 15) for (const [i, b] of [b1, b2].entries()) puffs(out, [HERO_P[0] - 0.24 * H, EYE.stand * H - 0.14, HERO_P[2] + 0.05], 0.13, t, b - 0.04, { seed: 3 + i, n: 5, dur: 0.42 });
};

/** THE NEIGHBOUR (behind the hero, a step nearer us so his hand reads over the hero's back): waves at the screen on
 *  "hit", palms together for Rama, THUMPS the hero's back on each hack, the shock on "Sita" */
const neigh = (out: Stage, cam: CamInfo, t: number) => {
  const hit = T("14.hit"), rama = T("15.rama"), sitaW = T("15.sita"), sita = sitaW - L2, [b1, b2] = COUGH_T.bursts;
  side(out, cam, t, NEIGH, NEIGH_P, -1, track(t, [
    { t: hit + 0.06, a: { expr: "grin", sideArm: "wave", rate: 2.2, lookY: -0.5 }, dur: 4 },
    { t: 47.3, a: { expr: "smile", sideArm: undefined, rate: 0, k: 0, lookY: -0.4 }, dur: 8 },
    { t: rama + 0.15, a: { expr: "devotion", sideArm: "namaste", lookY: -0.45 }, dur: 8 },
    { t: b1 + 0.06, a: { expr: "nervous", sideArm: "out", bend: 6, lookY: 0.1 }, dur: 3 },
    { t: b1 + 0.17, a: { bend: 22 }, dur: 2 }, { t: b1 + 0.27, a: { bend: 4 }, dur: 3 },
    { t: b2, a: { bend: 22 }, dur: 2 }, { t: b2 + 0.1, a: { bend: 6 }, dur: 3 },
    { t: sitaW, a: { expr: "shock", bend: 12, lookY: -0.4, brow: 0.7, freeze: sita + 0.25 }, dur: 3 },
    { t: RESET(), a: { expr: "smile_closed", sideArm: undefined, bend: 0, brow: 0, lookY: -0.4, freeze: 1e9 } },
    { t: T("18.women") + 0.1, a: { expr: "smile" } },
  ], { expr: "smile_closed", lookY: -0.4 }, [{ t: b1 + 0.17, kind: "jolt", amp: 0.6 }, { t: b2, kind: "jolt", amp: 0.6 }]));
};

/** THE BOY stands on the bench all along (a kid up to see; back view): a hop on "hit"; on "Sita" he TURNS round to us
 *  (back, profile 3 f, front with the shock, profile 3 f, back: clean swaps as in turnable), then freezes to the cut */
const boy = (out: Stage, cam: CamInfo, t: number, id: number) => {
  const hit = T("14.hit"), sita = T("15.sita") - L2, u = t - sita;
  const a = track(t, [
    { t: hit + 0.04, a: { hop: 0.05 }, dur: 4 }, { t: hit + 0.24, a: { hop: 0 }, dur: 5 },
    { t: sita + 0.04, a: { expr: "shock", brow: 0.7 }, dur: 2 },
    { t: RESET(), a: { expr: "neutral", brow: 0, freeze: 1e9 } },
  ], { mode: "stand", expr: "neutral" });
  const turning = id === 15 && u >= 0.04 && u < 0.62;
  if (!turning) { back(out, cam, t, BOY, BOY_P, id === 15 && u >= 0.62 ? { ...a, freeze: sita + 0.66 } : a, { noBlob: true, shadow: false }); return; }
  if (u < 0.14 || u >= 0.52) { side(out, cam, t, BOY, BOY_P, -1, a); return; }
  put(out, cam, t, { who: BOY, p: BOY_P, a: { ...a, lookAt: "cam" }, shadow: false });
};

const audience1913 = (out: Stage, cam: CamInfo, t: number, id: number) => {
  const hit = T("14.hit"), in1415 = id === 14 || id === 15;
  const sil = (w: Who1913, o: Partial<Sil> = {}) => {
    const s = H13[w], c = crowd(t, s, id);
    silhouette(out, cam, seatOf(w, c.dy), { look: look1913(s.look), pose: c.pose, ...(SIL_S[w] ? { s: SIL_S[w] } : {}), ...o });
  };
  sil("a"); sil("e"); sil("c"); sil("b1");
  // the FLOWER (14): e2 at the bench's right end winds up just before "hit", throws just after it; a marigold arcs to
  // the screen
  const rel = hit + 0.1, throwing = in1415 && t >= hit - 0.15 && t < rel + 0.3;
  sil("e2", throwing ? { pose: "throw", flower: t < rel } : {});
  if (in1415) marigold(out, silHand(seatOf("e2"), { look: look1913(H13.e2.look), pose: "throw" }), [CX + 0.3, 2.35, SCR[2] + 0.2], t, rel, 0.75, 0.6);
  hero(out, cam, t, id); neigh(out, cam, t); boy(out, cam, t, id);
};

/** 18: the stage after the roll-up: the heroine (a man) sings with hands out on "men"; two "ladies" wait in front of
 *  the right wing (the musicians hold the left), one straightens his plait on "women"; the footlights come up on
 *  "stage" (the set's 9 oil lamps: the flames sit on their burners) */
const play = (out: Stage, cam: CamInfo, t: number) => {
  footlights(out, t, T("18.stage") - L2, CX - 1.6, HARM[1] + 0.068, -4.57, 9, 0.4);
  if (t < ROLL.t0) return; // behind the film until the cloth rolls (their feet showed under it)
  const her = MK("hall", "heroine");
  put(out, cam, t, { who: Q.heroine, p: her, idle: "hero", a: track(t, [
    { t: ROLL.t0, a: { pose: "appeal", k: 0.25, expr: "smile_closed", lookY: 0 } },
    { t: T("18.men"), a: { pose: "appeal", k: 1, expr: "devotion", lookY: -1, talk: "mime" } },
    { t: T("18.women") + 0.25, a: { talk: false, k: 0.7 } },
  ]) });
  const w0 = MK("hall", "wing1"), w1 = MK("hall", "wing2");
  put(out, cam, t, { who: wingLady(0), p: w0, a: track(t, [{ t: ROLL.t0, a: { expr: "smile_closed", look: -0.5 } }, { t: T("18.women") + 0.1, a: { look: 0.6, expr: "smile" } }]) });
  const s1 = wingLady(1).s ?? 1;
  put(out, cam, t, { who: wingLady(1), p: w1, a: track(t, [
    { t: ROLL.t0, a: { expr: "neutral", look: -0.6 } },
    { t: T("18.women"), a: { expr: "smug", tilt: 8, look: 0.4, reach: { side: 1, at: [w1[0] + 0.16, w1[1] + 1.25 * s1, w1[2]], amt: 1 } } },
  ]) });
};

/** 19 today: the boys on the cardboard palace (the queen's paper crown slips, he scowls; on "scene two" his big line
 *  with the appeal); the parents on the plastic chairs from behind, phones up (still from "scene two"); the mother
 *  waves on "son" and the father films, then wipes his eye on "laughing", standing in the back row's gaps.
 *  IRIS 2 closes on the kidQueen's face: he keeps his mark. */
const today = (out: Stage, cam: CamInfo, t: number) => {
  const m = (n: string) => MK("hall", n), sc = T("19.scene"), t19 = t0Of("19");
  // the king and the guard stand a little in from their marks: on the marks the standing parents' heads sat under
  // their faces (the parents' gaps line up with them)
  const IN = 0.22, king = m("kidKing"), guard = m("kidGuard");
  put(out, cam, t, { who: Q.kidKing, p: [king[0] + IN, king[1], king[2]], a: track(t, [
    { t: t19, a: { expr: "proud", pose: "hips", look: 0.3 } },
    { t: T("19.queen"), a: { look: 0.6, expr: "smug" } },
    { t: sc, a: { look: 0.5, expr: "proud" } },
  ]) });
  put(out, cam, t, { who: Q.kidGuard, p: [guard[0] - IN, guard[1], guard[2]], a: track(t, [
    { t: t19, a: { expr: "fierce", pose: "hold", hold: "foilSword", look: -0.4 } },
    { t: sc + 0.2, a: { expr: "nervous", look: -0.6 } },
  ]) });
  const slip = 14 + 12 * ramp(t, t19 + 0.5, sc - 0.2);
  put(out, cam, t, { who: crownSlip(slip), p: m("kidQueen"), idle: "hero", a: track(t, [
    { t: t19, a: { expr: "hmph", pose: "armsCrossed", lookY: 0.1 } },
    { t: T("19.queen"), a: { expr: "hmph", look: -0.3, lookY: -0.2 } },
    { t: sc, a: { expr: "sad", pose: "appeal", k: 1, lookY: -1, look: 0, talk: "mime" } },
  ], {}, [{ t: T("19.queen"), kind: "eyeroll", amp: 1 }]) });
  // the plastic chairs: the front row all phones up, the back row two phones (held outward: never over the queen)
  const still = t >= sc - L2;
  const row = (dxs: number[], z: number, spec: [number, SilPose | null][], seed: number) => dxs.forEach((dx, i) => {
    const [k, pose] = spec[i], j = still ? 0 : 0.01 * Math.sin(t * 8.5 + i * 2.1 + seed), o: Sil = { look: lookToday(k), pose: pose ?? "still" };
    const p: V3 = [CX + dx + j, SEAT + 0.6 * j + (pose ? 0 : 0.006 * Math.sin(t * 1.4 + i)), z];
    silhouette(out, cam, p, o);
    if (pose) phoneGlow(out, silHand(p, o));
  });
  row(CHAIRS_TODAY_FRONT, ZF, [[3, "phoneR"], [2, "phoneR"], [0, "phoneL"], [1, "phoneL"]], 0);
  row(CHAIRS_TODAY_BACK, ZT, [[1, null], [3, "phoneL"], [0, "phoneR"], [2, null]], 1.3);
  // the waving MOTHER (facing the stage centre, right) and the filming FATHER (facing left) in the back row's gaps
  const son = T("19.son"), mum = parent(0), gap = 0.66;
  side(out, cam, t, mum, [CX - gap, 0, ZP], 1, track(t, [
    { t: t19, a: { expr: "smile", sideArm: "hold", lookY: -0.3 } },
    { t: son, a: { expr: "grin", sideArm: "wave", rate: 2.4, hop: 0.05 } },
    { t: son + 0.9, a: { expr: "smile", sideArm: "hold", rate: 0, hop: 0 } },
    { t: sc, a: { expr: "devotion", lookY: -0.4 } },
  ]));
  // the father: the phone up filming; on "laughing" he turns from it and wipes his eye (front view: the palm to his
  // brow, the phone kept in the other hand)
  const dad = parent(1);
  side(out, cam, t, dad, [CX + gap, 0, ZP], -1, track(t, [
    { t: t19, a: { expr: "smile", sideArm: "aim", hold: "phone", k: -0.08, lookY: -0.3 } },
    { t: sc, a: { expr: "proud" } },
    { t: T("19.laughing"), a: { sideView: false, pose: "salute", side: 1, hold: null, hold2: "phone", expr: "devotion", nod: 0.25 }, snap: true },
  ]));
};

export const stage = (shot: ShotDef, t: number, f: number, cam: CamInfo, out: Stage) => {
  const id = shot.id;
  if (id === 19) { today(out, cam, t); return; }
  audience1913(out, cam, t, id);
  band(out, cam, t, id);
  if (id === 18) play(out, cam, t);
  const filmOn = id === 14 || id === 15 || (id === 17 || id === 18) && t < ROLL.t0;
  if (filmOn) {
    film(out, cam, t, id);
    out.silver.push(silverRectOf(silverRect(camOf(CAMS[id], id, f), PT("hall", "screen"), screenW, screenH), 1, 3));
  }
};
