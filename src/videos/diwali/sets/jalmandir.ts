// JAL MANDIR, Pawapuri (shots 19-20): a white marble temple on a square platform in a lotus pond, joined to the
// shore by a long, low arched causeway. Temple: arcaded front pavilion (five cusped arches, small domes, corner
// chhatris), sanctum crowned by a Nagara shikhara with four sub-spires and corner domes, kiosks at the platform
// corners, bathing steps at the front. Night: the marble is softly floodlit (warm white from below, cool above);
// the pond is a still planar mirror with lotus pads and pink / white flowers.
// Story: "attained nirvana" (stage draws Mahavira's glow); "the light of knowledge had left the world" -> dim(t)
// lowers the temple lights; "so eighteen kings lit lamps instead" -> the parapet lamps ignite in a ripple from the
// shore to the temple, mirrored in the water. All word times come from timing.ts (lazily).
import * as THREE from "three";
import { Batch, lam, V, boxGeo, prop } from "../build";
import { Diyas, DiyaSpec } from "../lamps";
import { hh, clamp01, smooth } from "../timing";
import { rng } from "../paint";
import { MirrorWater } from "../water";
import { wtx, lazy, TRS, dome, finial, shikhara, chhatri, arcadeGeo, kanguraGeo, floodMat, floodOf, stoneTex, lathe, ChhatriMats } from "./temples";
import { pondLotus, lilyPad } from "./lotus";
import type { SetModule, SetInstance, SetCtx, V3, GlowPoint } from "./types";

const PY = 1.6;                 // platform / causeway deck height (water at 0)
const CX0 = 15, CX1 = 105;      // causeway from the platform edge to the shore
const CZ0 = -0.5, CZ1 = 4.5;    // causeway width (centre z 2)
const SHORE_Z = 66;             // the near (+z) bank the wide shot is filmed from

// ---------------- timing (words, lazily) ----------------
const TT = lazy(() => {
  const from = "nirvana";
  const light = wtx("light", from, 47.0), world = wtx("world", from, 48.14);
  const kings = wtx("kings", from, 49.06), lamps = wtx("lamps", "kings", 49.62);
  const n18 = wtx("18", from, 48.64), instead = wtx("instead", "kings", 49.94), nirvana = wtx("nirvana", "Mahavira", 46.26);
  const L = 2 / 30;
  // the eighteen kings light their diyas one after another from the shore to the temple: the first on "18", the
  // last just before "lamps" ends; the parapet lamps beside each king ignite with him and the ripple runs on along
  // the causeway to reach the temple before "instead"
  return { dimA: light - 0.08, dimB: world + 0.25, lampA: n18 - L, lampB: instead - L, kingA: n18 - L, kingB: lamps + 0.12, nirvA: nirvana - L };
});
/** 0 = temple fully lit .. 1 = the light has left the world (rises over "The light of knowledge had left the world",
 *  eases back to 0.4 while the eighteen kings' lamps ignite) */
export const dim = (t: number) => {
  const T = TT();
  return smooth((t - T.dimA) / (T.dimB - T.dimA)) * (1 - 0.6 * smooth((t - T.lampA) / (T.lampB - T.lampA + 0.5)));
};
// ---------------- the eighteen kings ----------------
/** the kings stand in one file on the causeway (shore end first), facing the lens */
export const KING_X0 = 96, KING_DX = 2.7, KING_Z = 1.2;
const KX = (i: number) => KING_X0 - KING_DX * i;
/** story time king i (0 = nearest the shore) lights his diya: gaps shrink as the ripple speeds away (4 f, 3 f ... 1 f) */
export const kingLitAt = (i: number) => { const T = TT(); return T.kingA + (T.kingB - T.kingA) * Math.pow(Math.min(17, Math.max(0, i)) / 17, 0.7); };
/** ignition time of a causeway lamp at x: the kings' ripple (interpolated between kings), on to the temple by lampB */
const rippleAt = (x: number) => {
  const T = TT(), k = (KING_X0 - x) / KING_DX;
  if (k <= 0) return kingLitAt(0) - 0.08 * clamp01((x - KING_X0) / (CX1 - KING_X0));
  if (k >= 17) return kingLitAt(17) + (T.lampB - kingLitAt(17)) * clamp01((KX(17) - x) / (KX(17) - CX0));
  const i = Math.floor(k), u = k - i;
  return kingLitAt(i) + (kingLitAt(i + 1) - kingLitAt(i)) * u;
};

// ---------------- views + marks ----------------
const VIEWS = {
  default: { pos: [-14, 2.2, 70] as V3, look: [5, 8, 0] as V3, fov: 40 },
  temple_wide: { pos: [-14, 2.2, 70] as V3, look: [5, 8.5, 0] as V3, fov: 40 },
  /** Mahavira inside the central arch: face ~36 % down, halo top ~25 %, hands in his lap ~53 % (s 1.2) */
  mahavira_ms: { pos: [0, PY + 1.15, 16.4] as V3, look: [0, PY + 0.4, 11.2] as V3, fov: 38 },
  /** eye level on the causeway, 1.2 m beside the file of kings: the nearest king (7 m) stands right of centre (face
   *  ~9 % of the frame), the file recedes diagonally to the temple at the vanishing point, both parapets converge */
  causeway_low: { pos: [103, PY + 1.85, KING_Z + 1.2] as V3, look: [83.04, PY + 0.8, KING_Z - 0.4] as V3, fov: 40 },
};
const MARKS: Record<string, V3> = { mahavira: [0, PY, 11.2] };
const MAHA = new THREE.Vector3(0, PY + 0.6, 11.2);
/** the close shot of Mahavira: the lens is within ~8 m of him (the wide films from 60+ m) */
const inMS = (cam: THREE.Camera) => cam.position.distanceTo(MAHA) < 8;
for (let i = 1; i <= 18; i++) MARKS["king" + i] = [KX(i - 1), PY, KING_Z];

// ---------------- materials ----------------
const marble = () => stoneTex("jm_marble", "#f4efe8", "#d9d1c6", 1.2, 0.6, 9, 0.025);
const FL: [string, string] = ["#ffdcb4", "#c6cfff"];
const FDIR: [number, number, number] = [0.22, 0.12, 0.97];
const mMarble = () => floodMat("jm_marble", { map: marble() }, FL[0], FL[1], 0, 26, 0.5, FDIR, 0.4);
const mWhite = () => floodMat("jm_white", { color: "#f8f4ee" }, FL[0], FL[1], 0, 26, 0.5, FDIR, 0.35);
const mDome = () => floodMat("jm_dome", { color: "#fbf8f3" }, FL[0], FL[1], 4, 26, 0.55, FDIR, 0.25);
const mGold = () => floodMat("jm_gold", { color: "#e2b45a" }, "#ffcc80", "#ffd890", 0, 30, 0.45);
/** warm lamp-lit interior behind the arches (self-lit: the sanctum's lamps) */
const mInner = () => floodMat("jm_inner", { color: "#f2d2a0" }, "#ffd08a", "#ffa868", PY, PY + 6, 0.95);
/** close-shot scale of the flood gain (MS_K) and the albedo (MS_C) per temple material [marble, white, dome, gold,
 *  inner], and the warm floor pool round Mahavira */
const MS_K = [0.3, 0.3, 1, 1, 0.22], MS_C = [0.32, 0.32, 1, 1, 0.22];
/** close shot: the sanctum wall's albedo (linear): a deep amber, so it reads warm-dark under the cool moon key */
const MS_INNER = new THREE.Color(0.24, 0.072, 0.021);
const MS_POOL: V3 = [1.35, 0.72, 0.28];
/** causeway stone: plain two-tone marble (no flood: the lamps light it) */
const mCause = () => lam("jm_cause", () => ({ map: stoneTex("jm_cause", "#cfc6ba", "#a99f92", 1.2, 0.6, 5, 0.03) }));

// ---------------- the temple ----------------
const buildTemple = (b: Batch) => {
  const mm = mMarble(), mw = mWhite(), md = mDome(), mg = mGold();
  const cm: ChhatriMats = { base: mw, pillar: mw, dome: md, gold: mg };
  // platform: plinth walls, top moulding, bathing steps at the front. The moulding stops 2 cm under the floor (a
  // coplanar top z-fights with the plinth floor across the whole close shot)
  b.add(boxGeo(V(-15, -1, -15), V(15, PY, 15), 4), mm);
  b.add(boxGeo(V(-15.2, PY - 0.25, -15.2), V(15.2, PY - 0.02, 15.2), 4), mw);
  for (let k = 0; k < 6; k++) b.add(boxGeo(V(-5, -1, 15 + k * 0.45), V(5, PY - (k + 1) * 0.27, 15.45 + k * 0.45), 4), mm);
  // parapet (jaali balustrade) with gaps for the steps (front) and the causeway (+x)
  const rail = (x0: number, z0: number, x1: number, z1: number) => {
    b.add(boxGeo(V(Math.min(x0, x1), PY, Math.min(z0, z1)), V(Math.max(x0, x1), PY + 0.8, Math.max(z0, z1)), 2), mw);
    b.add(boxGeo(V(Math.min(x0, x1) - 0.05, PY + 0.8, Math.min(z0, z1) - 0.05), V(Math.max(x0, x1) + 0.05, PY + 0.92, Math.max(z0, z1) + 0.05), 2), mw);
  };
  rail(-14.9, 14.7, -5, 14.9); rail(5, 14.7, 14.9, 14.9);           // front, both sides of the steps
  rail(-14.9, -14.9, 14.9, -14.7);                                    // back
  rail(-14.9, -14.9, -14.7, 14.9);                                    // left
  rail(14.7, -14.9, 14.9, CZ0 - 0.1); rail(14.7, CZ1 + 0.1, 14.9, 14.9); // right, gap for the causeway
  for (const [x, z] of [[-13, -13], [13, -13], [-13, 13], [13, 13]]) chhatri(b, cm, x, PY, z, 3.6, { kind: "onion" });
  // sanctum block + cornice
  b.add(boxGeo(V(-6.5, PY, -10), V(6.5, PY + 8, 1), 4), mm);
  b.add(boxGeo(V(-6.9, PY + 7.7, -10.4), V(6.9, PY + 8.2, 1.4), 2), mw);
  b.add(kanguraGeo(13.8, 0.5, 0.25, 0.55, 0.3), mw, TRS(-6.9, PY + 8.2, 1.15));
  // front pavilion: arcade walls (front 5 arches, sides 2), interior, roof slab, kangura, domes, corner kiosks
  const front = arcadeGeo(18, 5.8, 0.6, 5, { span: 2.5, spring: 2.9, rise: 1.55, cusps: 5, cd: 0.16 });
  b.add(front, mm, TRS(-9, PY, 7.4));
  for (const s of [-1, 1]) {
    const side = arcadeGeo(6.4, 5.8, 0.6, 2, { span: 2.3, spring: 2.9, rise: 1.45, cusps: 5, cd: 0.15 });
    b.add(side, mm, new THREE.Matrix4().compose(V(s < 0 ? -9 : 8.4, PY, 8.0), new THREE.Quaternion().setFromAxisAngle(V(0, 1, 0), Math.PI / 2), V(1, 1, 1)));
  }
  b.add(boxGeo(V(-8.4, PY, 1.0), V(8.4, PY + 5.8, 1.2), 2), mInner());       // dark interior wall behind the arches
  b.add(boxGeo(V(-9.35, PY + 5.8, 1.0), V(9.35, PY + 6.3, 8.35), 2), mw);    // roof slab / chhajja
  b.add(kanguraGeo(18.7, 0.45, 0.25, 0.6, 0.32), mw, TRS(-9.35, PY + 6.3, 8.1));
  for (const x of [-4.2, 0, 4.2]) { dome(b, md, x, PY + 6.3, 5.6, 1.35, 1.9, "onion"); finial(b, mg, x, PY + 8.1, 5.6, 0.9); }
  for (const s of [-1, 1]) {
    chhatri(b, cm, s * 7.7, PY + 6.3, 6.6, 2.3, { kind: "hemi" });
    b.add(lathe([[0, 0], [2.0, 0], [2.0, 1.0], [0, 1.0]], 24), mw, TRS(s * 7.4, PY + 6.3, 2.6));
    dome(b, md, s * 7.4, PY + 7.3, 2.6, 1.9, 2.6, "onion"); finial(b, mg, s * 7.4, PY + 9.8, 2.6, 1.1);
  }
  // shikhara cluster on the sanctum
  const sy = PY + 8.2, sz = -4.5;
  shikhara(b, md, mg, 0, sy, sz, 9.0, 12.5, { tiers: 11, topR: 0.3 });
  for (const [dx, dz] of [[0, 4.6], [0, -4.6], [4.6, 0], [-4.6, 0]]) shikhara(b, md, mg, dx, sy, sz + dz, 3.5, 5.6, { tiers: 5 });
  for (const [dx, dz] of [[-5.4, -4.9], [5.4, -4.9], [-5.4, 4.3], [5.4, 4.3]]) { dome(b, md, dx, sy, sz + dz, 1.2, 1.6, "hemi"); finial(b, mg, dx, sy + 1.55, sz + dz, 0.8); }
};

// ---------------- causeway + shore ----------------
const buildCauseway = (b: Batch) => {
  const mm = mCause(), mw = mCause();
  const body = arcadeGeo(CX1 - CX0, PY + 1, CZ1 - CZ0, 28, { span: 2.05, spring: 0.55, rise: 1.05 });
  b.add(body, mm, new THREE.Matrix4().makeTranslation(CX0, -1, CZ0));
  b.add(boxGeo(V(CX0, PY - 0.2, CZ0 - 0.12), V(CX1, PY + 0.02, CZ1 + 0.12), 4), mw);       // deck lip
  for (const [z0, z1] of [[CZ0, CZ0 + 0.28], [CZ1 - 0.28, CZ1]]) {
    b.add(boxGeo(V(CX0, PY, z0), V(CX1, PY + 0.72, z1), 2), mm);                           // parapet
    b.add(boxGeo(V(CX0, PY + 0.72, z0 - 0.05), V(CX1, PY + 0.82, z1 + 0.05), 2), mw);      // coping
    for (let x = CX0 + 1.6; x < CX1 - 0.5; x += 3.2) b.add(boxGeo(V(x - 0.2, PY, z0 - 0.06), V(x + 0.2, PY + 1.05, z1 + 0.06), 1), mw);
  }
  // shore gate: two piers, cusped arch, little dome
  const gx = CX1 + 0.5;
  b.add(arcadeGeo(8, 7, 1.6, 1, { span: 4.2, spring: 3.4, rise: 2.4, cusps: 5, cd: 0.25 }), mm,
    new THREE.Matrix4().compose(V(gx, PY - 0.2, CZ1 + 1.5), new THREE.Quaternion().setFromAxisAngle(V(0, 1, 0), Math.PI / 2), V(1, 1, 1)));
  b.add(kanguraGeo(8.4, 0.5, 1.8, 0.6, 0.35), mw, new THREE.Matrix4().compose(V(gx - 0.1, PY + 6.8, CZ1 + 1.7), new THREE.Quaternion().setFromAxisAngle(V(0, 1, 0), Math.PI / 2), V(1, 1, 1)));
  dome(b, mDome(), gx + 0.8, PY + 6.8, 2, 1.6, 2.4, "onion"); finial(b, mGold(), gx + 0.8, PY + 9.1, 2, 1.0);
  // banks around the pond: low stone edge + ground
  const bank = lam("jm_bank", () => ({ map: stoneTex("jm_bank", "#c8b8a2", "#9e8e7a", 1.2, 0.5, 0, 0.04) }));
  const ground = lam("jm_ground", () => ({ color: "#5d6b4a" }));
  b.add(boxGeo(V(-320, -1, SHORE_Z), V(420, 0.8, SHORE_Z + 2.5), 4), bank);
  b.add(boxGeo(V(-320, -1, SHORE_Z + 2.5), V(420, 0.75, SHORE_Z + 200), 8), ground);
  b.add(boxGeo(V(CX1, -1, -260), V(CX1 + 2.5, 0.8, SHORE_Z), 4), bank);
  b.add(boxGeo(V(CX1 + 2.5, -1, -260), V(420, 0.75, SHORE_Z), 8), ground);
  b.add(boxGeo(V(-320, -1, -262), V(CX1, 0.8, -260), 4), bank);
  b.add(boxGeo(V(-320, -1, -460), V(420, 0.75, -262), 8), ground);
  b.add(boxGeo(V(-322, -1, -262), V(-320, 0.8, SHORE_Z), 4), bank);
};

export const SET: SetModule = {
  name: "jalmandir",
  KENNEY: ["nature-kit/lily_small"],
  VIEWS,
  MARKS,
  build: (ctx: SetCtx): SetInstance => {
    const root = new THREE.Group(), b = new Batch(), r = rng(53);
    buildTemple(b);
    buildCauseway(b);
    // lotus pads + flowers: a big bed in front of the wide lens, smaller clusters along the causeway and the platform
    const bed = (cx: number, cz: number, rx: number, rz: number, n: number) => {
      for (let i = 0; i < n; i++) {
        const a = r() * Math.PI * 2, d = Math.sqrt(r()), x = cx + Math.cos(a) * rx * d, z = cz + Math.sin(a) * rz * d;
        if (z > SHORE_Z - 0.6 || (x > CX0 - 1 && z > CZ0 - 2.5 && z < CZ1 + 2.5)) continue;
        if (r() < 0.08) prop(b, ctx.kit, "nature-kit/lily_small", x, 0.012, z, 0.07, r() * 6.28);
        else lilyPad(b, x, 0.015 + r() * 0.01, z, 0.45 + r() * 0.75, r() * 6.28, r());
        if (r() < 0.16) pondLotus(b, x + 0.15, 0.03, z + 0.1, 1.5 + r() * 1.1, 0.55 + r() * 0.45, r() < 0.7 ? "pink" : "white", r() * 6.28);
      }
    };
    bed(-12, 56, 26, 9, 230);
    bed(26, 48, 20, 10, 120);
    bed(30, 12, 16, 6, 60);
    bed(-28, 6, 9, 12, 50);
    bed(62, -10, 26, 7, 70);
    // trees around the pond (dark night canopies) and a few distant temples' silhouettes are left to the fog
    for (let i = 0; i < 90; i++) {
      const side = i % 3, x = side === 0 ? -300 + r() * 700 : side === 1 ? CX1 + 8 + r() * 60 : -300 + r() * 700;
      const z = side === 0 ? SHORE_Z + 10 + r() * 60 : side === 1 ? -250 + r() * 300 : -270 - r() * 60;
      prop(b, ctx.kit, ["nature-kit/tree_oak", "nature-kit/tree_fat", "nature-kit/tree_default", "nature-kit/tree-high-round"][i % 4], x, 0.75, z, 9 + r() * 7, r() * 6);
    }
    b.build(root);
    // the sanctum wall behind the arches is lamp-lit from inside: no moon shadows on it (the domes' and arches'
    // shadow shapes read as mauve blotches on the warm wall in the close shot)
    root.traverse((o) => { const m = o as THREE.Mesh; if (m.isMesh && m.material === mInner()) { m.receiveShadow = false; m.castShadow = false; } });
    const water = new MirrorWater({ x0: -321, x1: CX1 + 0.2, z0: -261, z1: SHORE_Z + 0.2, y: 0, refl: [0.62, 0.93], tint: "#d6d2ee",
      wobble: 0.0012, streak: 0.0011, marks: 0.12, flow: [0.05, 0.02], chop: 0.4, speed: 0.6 });
    root.add(water.mesh);
    // lamps: two per causeway bay on both parapets (ripple from the shore), the temple parapet and steps last
    const specs: DiyaSpec[] = [];
    // one lamp on every parapet post (they read as a converging row at eye level) and one on the coping between posts
    for (const z of [CZ0 + 0.14, CZ1 - 0.14]) for (let x = CX0 + 1.6; x < CX1 - 0.3; x += 1.6) {
      const post = Math.round((x - CX0 - 1.6) / 1.6) % 2 === 0; // integer index: no float drift
      specs.push({ p: [x, PY + (post ? 1.05 : 0.82), z], on: rippleAt(x) + 0.05 * hh(Math.round(x * 10 + z), 2), s: post ? 1.6 : 1.4 });
    }
    const T = TT();
    for (let x = -14; x <= 14; x += 1.4) for (const z of [14.8, -14.8]) if (Math.abs(x) > 5.5 || z < 0) specs.push({ p: [x, PY + 0.92, z], on: T.lampB + 0.1 + 0.2 * hh(x * 7 + z, 3), s: 1.3 });
    for (let k = 0; k < 6; k++) for (let x = -4.4; x <= 4.4; x += 1.1) specs.push({ p: [x, PY - (k + 1) * 0.27, 15.2 + k * 0.45], on: T.lampB + 0.2 + 0.05 * k, s: 1.2 });
    const lamps = new Diyas(specs, { pool: [0.3, 0.13, 0.03], poolR: 0.5, flameH: 0.085 });
    root.add(lamps.group);
    const tmats = [mMarble(), mWhite(), mDome(), mGold(), mInner()], floods = tmats.map((m) => floodOf.get(m)!);
    const base = floods.map((f) => f.k.value), baseCol = tmats.map((m) => m.color.clone());
    return {
      root,
      update: (fr) => {
        water.update(fr.t); lamps.update(fr.t);
        const d = dim(fr.t), ms = inMS(fr.cam);
        // on "nirvana" the warm sanctum light behind the arches sinks as the light gathers into the beam rising from
        // Mahavira (beam contrast in the close shot); "the light ... left" then dims all
        const pre = 0.5 * smooth((fr.t - T.nirvA) / 0.7);
        // the close shot is a lamp-lit night interior: the marble floor and piers fall to cool shadow and the sanctum
        // behind the arch to a warm dark, so his glow and the beam carry the frame (the wide keeps the floodlit temple)
        floods.forEach((f, i) => { f.k.value = base[i] * (1 - 0.85 * d) * (i === 4 ? 1 - pre : 1) * (ms ? MS_K[i] : 1); });
        tmats.forEach((m, i) => (ms && i === 4 ? m.color.copy(MS_INNER).multiplyScalar(1 - 0.8 * pre) : m.color.copy(baseCol[i]).multiplyScalar((1 - 0.5 * d) * (i === 4 ? 1 - 0.45 * pre : 1) * (ms ? MS_C[i] : 1))));
      },
      glows: (fr): GlowPoint[] => {
        const near = fr.cam.getWorldDirection(new THREE.Vector3()).multiplyScalar(8).add(fr.cam.position);
        const g = lamps.glows(fr.t, near, 10, 2.2, [1.0, 0.55, 0.2]);
        // close shot: a warm pool on the floor round the meditating figure (his own glow)
        if (inMS(fr.cam)) g.push({ p: [MARKS.mahavira[0], PY + 0.4, MARKS.mahavira[2] + 0.35], col: MS_POOL, r: 2.4 });
        return g;
      },
    };
  },
};
