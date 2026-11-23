// The people of "Birbal's Khichdi" as data (owned by CAST): the six courtiers, the lake guards, the palace guards, the
// casket bearers and the townsfolk of Fatehpur Sikri, one winter about 1580. Every look is an Outfit for bodyFront /
// bodySide (toon.ts) plus this film's costume extensions in Outfit.tx.b (dress.ts BDress), drawn by dress.ts in BOTH
// views. Colours and garments: shorts/birbal/research/VISUAL_REFS.md §4 and §5.
// Rules that hold for every builder here (VISUAL_PLAN §8, VISUAL_REFS §6):
//   - ONE skin range for everyone (SKIN_IN, the Ink Frames cream range). The court uses the whole range; the poor man,
//     the guards, the bearers and the townsfolk sit in its lighter half: nobody is drawn darker than the court.
//   - Nobody is marked by religion, caste or trade: no caps, threads, sect marks, bundles or tools. Dress, turban
//     windings and beards are mixed so that no group reads as "the rivals".
//   - No writing anywhere. Winter: everyone is covered (shawls, padded coats, quilts).
// Pure functions of their inputs; a builder depends only on i modulo its look count, so the card cache key (rcast.ts
// okey) always matches the look. (The foundation's placeholder builders live on, frozen, in faceref.ts.)
import type { TOutfit, BTurban } from "./dress";
import { mix } from "./toonbase";

/** near-white to warm cream faces (the reference channel's range: all land at luma >= ~0.82), lightest first by luma:
 *  0, 3, 1, 2, 4 */
export const SKIN_IN = ["#ffe8d2", "#fbdcbc", "#f7d2ae", "#fae3c8", "#f2c9a2"] as const;
/** the lighter half of the range: the poor man, guards, bearers and townsfolk draw from it */
export const SKIN_LIGHT = [SKIN_IN[0], SKIN_IN[3], SKIN_IN[1]] as const;
export const HAIR = ["#231a26", "#2e2028", "#1c1620", "#3a2a24"] as const;
/** barefoot: the foot strokes in a deeper skin tone */
export const bare = (skin: string) => mix(skin, "#8a5a3a", 0.42);
export const JUTI = "#6b4a2f";
/** undyed cotton, its shade, and the dyes of ordinary cloth (VISUAL_REFS §4 "Townsfolk") */
export const CLOTH = { undyed: "#ede6d8", grey: "#cfc8ba", indigo: "#3f5f8a", madder: "#a8382e", turmeric: "#c9a23a", wool: "#8a7f72", brown: "#7a5a3c", olive: "#6f7a3a", rust: "#a2473b" } as const;
/** look counts per crowd kind (the card cache key cycles with them) */
export const LOOKS = { court: 6, lake: 3, guard: 4, bearer: 2, town: 8 } as const;
const GREYB = "#d9d5dc";

// ---------------- the court (they STAND; only the emperor sits) ----------------
type CourtSpec = { build: TOutfit["build"]; s: number; coat: string; sash: string; shawl?: string; shawlBd?: string; turban: BTurban; stache: "thin" | "big" | "curl"; bd?: "goatee" | "short" | "full"; bdCol?: string; skin: number; hem: number; fur?: string; quilt?: string };
/** 0-2 are the front three (one tall and thin, one round, one tiny), 3-5 stand behind. Jewel colours that are never the
 *  emperor's saffron and never the hall's red sandstone; different turban windings; beards mixed in. */
const COURT: CourtSpec[] = [
  // tall and thin: amethyst, a pale shawl, a tall turban, a pointed chin beard
  { build: "adult", s: 1.04, coat: "#6a3d6e", sash: "#d9c27a", shawl: "#e9dfb6", shawlBd: "#6a3d6e", turban: { k: "peak", col: "#f1ece0", col2: "#6a3d6e", s: 1.06 }, stache: "thin", bd: "goatee", skin: 0, hem: 0.2 },
  // round: emerald, a crimson sash, a rolled turban on a red cap, a curled moustache
  { build: "big", s: 0.9, coat: "#2e7d4f", sash: "#a8382e", turban: { k: "roll", col: "#f1e6c8", col2: "#a8382e" }, stache: "curl", skin: 4, hem: 0.22 },
  // tiny: sapphire, a rose turban wound on a slant
  { build: "small", s: 1.02, coat: "#2f4f8f", sash: "#e0b341", shawl: "#d98aa0", shawlBd: "#f1e6c8", turban: { k: "slant", col: "#c2607a", s: 1.08 }, stache: "big", skin: 2, hem: 0.16 },
  // the old one: white jama, a grey-lilac shawl, a white beard
  { build: "elder", s: 1.0, coat: "#ede6d8", sash: "#928985", shawl: "#b9b0c4", shawlBd: "#6a5a80", turban: { k: "flat", col: "#f4f1ea", edge: "#c9a23a" }, stache: "big", bd: "full", bdCol: GREYB, skin: 3, hem: 0.18 },
  // the cold one: a teal padded coat with a fur collar
  { build: "stout", s: 0.98, coat: "#1f7f86", sash: "#c9a23a", turban: { k: "tight", col: "#e6d2a0", col2: "#1f7f86" }, stache: "big", skin: 1, hem: 0.3, fur: "#cdbfa6", quilt: "#17666c" },
  // the quiet one: deep rose, an indigo turban, a trimmed beard
  { build: "adult", s: 1.04, coat: "#b0476a", sash: "#263a6b", shawl: "#e9e0cc", shawlBd: "#263a6b", turban: { k: "slant", col: "#33508a", stripe: "#e0b341" }, stache: "big", bd: "short", skin: 3, hem: 0.2 },
];
/** the card scale of courtier k (rcast.ts) */
export const courtScale = (k: number) => COURT[((k % 6) + 6) % 6].s;
export const courtLook = (i: number): TOutfit => {
  const k = ((i % LOOKS.court) + LOOKS.court) % LOOKS.court, c = COURT[k], skin = SKIN_IN[c.skin], hair = HAIR[k % HAIR.length];
  return {
    name: `court${k}`, skin, hair, build: c.build, top: "jacket", jacket: c.coat, pants: "#efe9dc", lowerCol: c.coat, boots: JUTI,
    hat: "akTurban", moustache: c.bdCol ?? hair, stache: c.stache,
    tx: {
      bd: c.bd ? { k: c.bd, col: c.bdCol ?? mix(hair, "#7a6268", 0.25) } : undefined,
      b: {
        turban: c.turban,
        coat: { hem: c.hem, edge: mix(c.coat, "#ffffff", 0.5), hemBand: mix(c.coat, "#ffffff", 0.42), sash: { col: c.sash, knot: k % 2 ? "front" : "side", ends: k % 2 ? mix(c.sash, "#ffffff", 0.5) : undefined }, fur: c.fur, quilt: c.quilt },
        shawl: c.shawl ? { k: "shoulders", col: c.shawl, border: c.shawlBd } : undefined,
      },
    },
  };
};

// ---------------- guards ----------------
/** the three LAKE GUARDS: round bundles on a winter night. Padded knee coats in rust and olive, a shawl pulled over
 *  turban and ears, 0 also has a quilt round his shoulders (he is the toasty one at one pace), 2 has the drip on his
 *  nose (the blue one at ten paces). Spears are hand props ("spear"). */
export const lakeGuardLook = (i: number): TOutfit => {
  const k = ((i % LOOKS.lake) + LOOKS.lake) % LOOKS.lake, skin = SKIN_LIGHT[k], hair = HAIR[(k + 1) % HAIR.length];
  const coat = [CLOTH.rust, CLOTH.olive, "#8a5a4a"][k], cowlC = [CLOTH.wool, "#b9a27e", "#6e7488"][k], cowlB = ["#5a5048", "#7a5a3c", "#3f4660"][k];
  return {
    name: `lakeGuard${k}`, skin, hair, build: k === 0 ? "stout" : "adult", top: "jacket", jacket: coat, pants: "#e6dfd0", lowerCol: coat, boots: JUTI,
    hat: "akTurban", moustache: hair, stache: k === 1 ? "curl" : "big",
    tx: { b: {
      turban: { k: "tight", col: ["#e6dccb", "#c9a23a", "#d8d2c4"][k] },
      coat: { hem: 0.58, quilt: mix(coat, "#241726", 0.3), edge: mix(coat, "#ffffff", 0.45), sash: { col: [CLOTH.indigo, CLOTH.madder, CLOTH.wool][k], knot: "side" } },
      shawl: { k: "cowl", col: cowlC, border: cowlB },
      shawl2: k === 0 ? { k: "quilt", col: "#b7604a", stitch: "#8a3f30", border: "#e3c98a" } : undefined,
      drip: k === 2,
    } },
  };
};
/** the PALACE GUARDS at the court's pillars: a quilted knee coat, a sash, a tight turban, a sword at the hip (no mail
 *  and no helmets: this is a palace, not a battlefield) */
export const palaceGuardLook = (i: number): TOutfit => {
  const k = ((i % LOOKS.guard) + LOOKS.guard) % LOOKS.guard, skin = SKIN_LIGHT[k % 3], hair = HAIR[k % HAIR.length], coat = k % 2 ? "#7a5a3c" : "#8f3b34";
  return {
    name: `guard${k}`, skin, hair, build: k === 3 ? "big" : "adult", top: "jacket", jacket: coat, pants: "#e6dfd0", lowerCol: coat, boots: JUTI,
    hat: "akTurban", moustache: hair, stache: "big",
    tx: { scabbard: true, bd: k === 2 ? { k: "short", col: mix(hair, "#7a6268", 0.25) } : undefined,
      b: { turban: { k: "tight", col: k % 2 ? "#e6dccb" : "#d8c9a0", tail: true }, coat: { hem: 0.56, quilt: mix(coat, "#241726", 0.28), edge: "#d9c08a", sash: { col: k % 2 ? CLOTH.madder : CLOTH.indigo, knot: "side" } } } },
  };
};

// ---------------- bearers and townsfolk ----------------
/** the two CASKET BEARERS: a plain knee coat, a small turban, a cloth round the shoulders. The casket rides on a pole
 *  between them (props.ts PROP_CARDS.casketPole). */
export const bearerLook = (i: number): TOutfit => {
  const k = ((i % LOOKS.bearer) + LOOKS.bearer) % LOOKS.bearer, skin = SKIN_LIGHT[k + 1], hair = HAIR[k + 1], coat = k ? CLOTH.indigo : "#d8cdb8";
  return {
    name: `bearer${k}`, skin, hair, build: k ? "adult" : "stout", top: "jacket", jacket: coat, pants: skin, lowerCol: coat, boots: bare(skin),
    hat: "akTurban", moustache: hair, stache: k ? "thin" : "big",
    tx: { b: { turban: { k: "tight", col: k ? "#d8cdb8" : CLOTH.madder }, coat: { hem: 0.66, sash: { col: k ? CLOTH.madder : CLOTH.indigo, knot: "side" } }, shawl: { k: "wrap", col: k ? "#cfc6b4" : "#b9a88a" } } },
  };
};
/** TOWNSFOLK on the bank in winter cloth. Even = a man (a knee coat or a dhoti with a wrap, a small turban), odd = a
 *  woman (a long gathered skirt, a bodice, a head-veil, a shawl). No trade or caste markers on anyone. */
export const townLook = (i: number): TOutfit => {
  const k = ((i % LOOKS.town) + LOOKS.town) % LOOKS.town, skin = SKIN_LIGHT[k % 3], hair = HAIR[k % HAIR.length];
  if (k % 2 === 0) {
    const m = k / 2, coat = [CLOTH.undyed, CLOTH.indigo, CLOTH.turmeric, "#b9ad98"][m], dhoti = m === 3;
    const turban: BTurban = { k: (["loose", "tight", "slant", "loose"] as const)[m], col: [CLOTH.madder, CLOTH.undyed, CLOTH.indigo, CLOTH.turmeric][m] };
    if (dhoti) return {
      name: `town${k}`, skin, hair, build: "adult", top: "bare", jacket: skin, lower: "dhoti", lowerCol: CLOTH.undyed, pants: skin, boots: bare(skin),
      hat: "akTurban", moustache: hair, stache: "big", tx: { b: { turban, shawl: { k: "quilt", col: "#7f8a66", stitch: "#5f6a4a", border: "#d8cdb0" } } },
    };
    return {
      name: `town${k}`, skin, hair, build: m === 2 ? "stout" : "adult", top: "jacket", jacket: coat, pants: skin, lowerCol: coat, boots: bare(skin),
      hat: "akTurban", moustache: hair, stache: m % 2 ? "thin" : "big",
      tx: { b: { turban, coat: { hem: 0.62, sash: { col: [CLOTH.indigo, CLOTH.madder, "#7a5a3c"][m], knot: "side" } }, shawl: { k: m === 1 ? "shoulders" : "wrap", col: [CLOTH.wool, "#d8cdb8", "#8a5a4a"][m], border: m === 1 ? CLOTH.madder : undefined } } },
    };
  }
  const w = (k - 1) / 2, skirt = [CLOTH.indigo, "#7a2d3e", "#2d5f5a", CLOTH.madder][w], veil = [CLOTH.turmeric, "#d8cdb8", CLOTH.madder, "#e8dcc0"][w], bodice = ["#a8382e", "#3f5f8a", "#c9a23a", "#2d5f5a"][w];
  return {
    name: `town${k}`, skin, hair, top: "blouse", jacket: bodice, lower: "skirt", lowerCol: skirt, border: mix(skirt, "#f1e6c8", 0.6),
    pants: skin, boots: bare(skin), bangles: "#e3b03a",
    tx: { odhni: { col: veil, dots: mix(veil, "#ffffff", 0.35), border: mix(veil, "#241726", 0.3) }, b: { shawl: w % 2 ? { k: "shoulders", col: [CLOTH.wool, "#b9a27e"][(w - 1) / 2], border: "#5a5048" } : undefined } },
  };
};
