// COURTYARD: the paved inner court of Birbal's house in the palace city (masters TALL and TALK; winter morning, blue
// hour, and the "today" re-dress of the last shot). Owner SETS-COURTYARD. PHASE B = POLISH (dressing, carved detail,
// the FX hookup, the three lights); the blocking (phase A) was approved by the user.
// Specs: shorts/birbal/research/VISUAL_REFS.md §2a (architecture, materials, dressing), §3.1-3.4 (pot, rig, fire, lamp),
// §3.7 (today). Builders: sets/courtyard_kit.ts (architecture, rig, ridge), sets/courtyard_dress.ts (period props),
// sets/courtyard_today.ts (the building site). Lights cy_morning / cy_noon / cy_sunset / cy_blue / cy_today:
// sets/courtyard_looks.ts (noon and sunset light the HOME frame, tall_close, in shots 9a and 9b: v2.4).
//
// Axes (m, +y up, paving y = 0): the camera of the master frames stands on +z and looks along -z, so +x is SCREEN
// RIGHT. The hearth is the origin.
//
// THE TALL MASTER IS COMPOSED TO NUMBERS (sets/masters.ts RHYME; VISUAL_PLAN §3): ground line at 64 % of the frame
// height, the fire at 60 %, the pot's centre at 12 % and 30 % of the frame wide, the lamp dot at (82 %, 35 %). The
// camera is LEVEL and side-on, so those percentages are plain proportions of a 2.83 x 5.04 m frame at the hearth:
//   lens height 0.705 m; fire (flame centre) 0.20 m; pot centre 2.62 m, pot 0.85 m across; the frame's top edge is at
//   3.22 m, so the tripod's knot (3.34 m) and its crown of tips are just above the frame: the pot fills the top.
//
// THE PICTURE, left to right (how every line was placed; all in % of the TALL frame):
//   LEFT   the house: a verandah of square pillars and stacked brackets under a deep sloping eave, a carved beam, a flat
//          roof whose parapet line sits at 27.5 % (the emperor's turban top and plume clear it, his FACE reads against
//          the verandah's shade), a small domed kiosk on the rear roof; in the morning a shawl drying over the parapet,
//          two parakeets and the peacock on it. Grain baskets, dung cakes and a winnowing tray on the verandah plinth.
//   MID    the house's end wall right behind the hearth (38-56 %) holds a dark teak door (42-53 %, 39-55 %): the smoke
//          thread, the flame and the bamboo read against it; the pot hangs against open sky above the roofline.
//   RIGHT  a raised terrace (1.42 m) whose plain dressed front is the calm ground behind Birbal's head: its edge sits at
//          38.6 %, above his turban and below the lamp (82 %, 35 %); the guest's charpai stands on it; over it the
//          palace ridge with the lamp window; a neem limb closes the top right corner; a bamboo ladder leans on the
//          terrace at the right edge, water jars stand at its foot.
//   FRONT  the paving, calm round the captions (70.5 %); a brass lota and tray at the bottom left, a grinding stone at
//          the bottom right.
// THE RIG: three slim rope-lashed bamboos. All three feet stand BEHIND the plane of the cast (z < 0), so a character
// card always passes in front of a cane, and their screen positions (0.34 m either side of the hearth at the ground,
// converging on the pot) clear every face in tall, talk, laugh_cu and pay. Nothing stands under the pot but the fire.
// The pot hangs in a knotted rope sling (a tail hangs from the knot under it) and sways a hair about the knot.
// THE FIRE is fx_khichdi.twigFire (FX owner): flame, embers, the smoke thread that gives up halfway, its own warm light.
// TODAY (19b) the same frame: the house a concrete frame with brick infill and a netted bamboo scaffold, the terrace a
// half-plastered brick plinth, the tripod two scaffold uprights whose top ledger holds the builders' black evil-eye pot
// (the SAME pot, same place), a gas stove with a pan where the fire was (the flame on the fire's spot), a red cylinder,
// cement bags where the woodpile was (the cat's seat), brick stacks, a sand heap, a mortar pan and shovel, overhead
// wires, a scooter under the frame, the WORK IN PROGRESS board on the scaffold. No other writing, no brands.
import * as THREE from "three";
import { Batch, V, quad } from "../build";
import { NOINK } from "../ink";
import { twigFire, lampDot } from "../fx_khichdi";
import { standIns } from "./standins";
import { RHYME, levelView, atScreen } from "./masters";
import { rbox, mtx } from "./setsa_kit";
import type { AddFn } from "./setsa_kit";
import type { SetModule, SetInstance, SetCtx, SetFrame, V3, View } from "./types";
import * as K from "./courtyard_kit";
import * as D from "./courtyard_dress";
import * as T from "./courtyard_today";
import "./courtyard_looks";

// ---------------- the tall master, from the rhyme numbers ----------------
/** the pot is 0.85 m across (VISUAL_PLAN: cartoon scale) and 30 % of the frame wide: that fixes the frame */
export const POT_D = 0.85;
const FOV = 36;
/** frame width / height (m) at the hearth plane z = 0 */
const FW = POT_D / (RHYME.potW / 100), FH = (FW * 16) / 9;
/** height of the frame's centre: the ground line (y = 0) sits at RHYME.ground % */
const YC = ((RHYME.ground - 50) / 100) * FH;
const yAt = (pct: number) => YC + ((50 - pct) / 100) * FH;
const TALL: View = levelView(FW, 0, YC, FOV);
const CAM_Z = TALL.pos[2];
/** the height at depth z that covers, in TALL, the same screen line as height y at depth z0 (a level lens) */
const sameLine = (y: number, z0: number, z: number) => YC + ((y - YC) * (CAM_Z - z)) / (CAM_Z - z0);
/** the tripod's knot: above the pot's lid, just over the frame's top edge */
const APEX_Y = yAt(RHYME.pot[1]) + 0.72;
/** the raised terrace on the right (the charpai stands on it). Its edge is at 38.6 % of the TALL frame: clear above
 *  Birbal's turban (40.8 %) and below the lamp's halo (36 %), so its plain front is the whole ground of his head.
 *  The guest's charpai stands well back on it (z -4.6), so in TALK he sits below the pot and left of the lamp.
 *  x0 = its left end (just right of the house's end wall), z = its front, back = its back (the boundary) */
const TERRACE = { x0: 0.3, y: 1.45, z: -2.3, back: -5.9 };
/** the house: pillar line, plinth, the head of the pillars, the parapet's top, the end pier's right face */
const HOUSE = { z: -5.3, plinth: 0.32, head: 1.9, beam: 2.2, roof: 2.4, top: 2.6, x1: 0.3, pier0: -0.55, back: -7.0 };
/** the teak door in the end wall, behind the hearth (the smoke thread rises in front of it) */
const DOOR = { x0: -0.36, x1: 0.14, y0: HOUSE.plinth, y1: 1.62 };
const COT_H = 0.42;

// ---------------- the contract ----------------
/** props and FX spots. fire = the CENTRE OF THE FLAME (the hearth stones are under it at y = 0); potHang = the pot's
 *  centre; tripodApex = the rope knot of the three bamboos (above the frame in `tall`); cat = where the cat sits (the
 *  top of the woodpile); lampWindow = the palace window with the lamp dot; charpai = the middle of the bed's top;
 *  casket = where the casket is held in the payment shot; board = the bottom centre of the "today" board (it hangs
 *  on the scaffolding between the two figures). */
export const POINTS: Record<string, V3> = {
  fire: [0, yAt(RHYME.fire[1]), 0],
  potHang: [0, yAt(RHYME.pot[1]), 0],
  tripodApex: [0, APEX_Y, 0],
  woodpile: [-0.435, 0, 0.14],
  cat: [-0.435, 0.72, 0.14],
  lampWindow: atScreen(TALL, RHYME.lamp, 200),
  charpai: [0.55, TERRACE.y + COT_H, -4.6],
  casket: [0.02, 1.02, 1.0],
  board: [0.03, 1.33, -0.06],
};
/** where the cast stands (feet). Front-on or profile only (cards have no back view): Birbal squats in profile facing
 *  screen left, the emperor stands in profile facing right. */
export const MARKS: Record<string, V3> = {
  /** squatting right of the fire */
  birbal: [0.72, 0, 0.05],
  /** standing left of the fire, behind the woodpile's left end (shots 11-18a) */
  emperor: [-0.82, 0, 0.05],
  /** off frame left: where he strides in from (shot 11) */
  emperorEnter: [-2.7, 0, 0.05],
  /** sitting on the near end of the charpai on the terrace, under a quilt (from shot 12) */
  poorMan: [0.65, TERRACE.y + COT_H, -4.0],
  /** the payment two-shot (18c), a metre nearer the lens than the fire */
  payEmperor: [-0.52, 0, 1.0], payMan: [0.56, 0, 1.0], casketBearer: [-1.35, 0, 1.15],
  /** today (19b): the house owner stands where the emperor stood, the contractor squats where Birbal sat */
  owner: [-0.82, 0, 0.05], contractor: [0.72, 0, 0.05],
};
export const VIEWS: Record<string, View> = {
  default: TALL,
  /** THE TALL MASTER (shots 1, 11, 15, 18a, 19): fire low, pot high, the lamp dot on the right */
  tall: TALL,
  /** the hook's start, 2.2x tighter: Birbal in profile (eyes near 36 %, the fire at 65 %), the teak door and red sandstone
   *  behind, the peacock on the roofline */
  tall_close: levelView(FW / 2.2, 0.4, 0.54, FOV),
  /** shot 11's start, 1.35x tighter and lower: both men in frame, the pot just above the frame until the reveal */
  tall_arrive: levelView(FW / 1.35, -0.08, 0.3, FOV),
  /** THE TALK MASTER (12-14): a side-on two-shot on a longer lens (the far lamp moves out to the right edge, the guest
   *  on the charpai sits clear between the bamboo and the lamp); heads about 25 % of the frame wide */
  talk: levelView(2.2, -0.07, 0.955, 30),
  /** 18b: the emperor's face, eyes at 38 % of the height; a long lens (21 deg) puts the far lamp out of frame, so no
   *  glowing dot sits beside his face; the left bamboo runs up the right edge, well clear of it */
  laugh_cu: levelView(1.42, -0.8, 1.14, 21),
  /** 18c: the payment two-shot (both turbans stay in frame through a 10 % creeping push), the pot still overhead */
  pay: { pos: [0.02, 1.14, 6.3], look: [0.02, 1.26, 1.0], fov: FOV },
};

/** the twig fire's own warm light per look: [strength, radius m]. Small and soft by day (it must not glare in the noon
 *  sun), warmer at sunset, widest at blue hour, where it is the light of the scene. */
const FIRE_LIGHT: Record<string, [number, number]> = { cy_morning: [0.9, 1.3], cy_noon: [0.55, 1.0], cy_sunset: [1.1, 1.9], cy_blue: [1.45, 3.2] };
/** the pot's slow sway about the knot (rad): a hair, so it reads as HUNG; the same on both canvases of a dissolve */
const sway = (t: number) => 0.011 * Math.sin(t * 1.55 + 0.4) + 0.004 * Math.sin(t * 2.9 + 1.1);

// ---------------- the build ----------------
/** the two set groups a staged time dissolve changes one after the other (transit.ts LayerAs; SetFrame.dress):
 *  WALLS = the architecture and surfaces that change era (sandstone, the teak door, the paving, the palace ridge vs
 *  concrete, brick, plaster, the scaffold with its net, dust, the far town); PROPS = the dressing (the rig and the pot's
 *  sling vs the scaffold uprights and the evil-eye face, the fire vs the gas stove, jars, cot, baskets, woodpile vs
 *  cement bags, the board, the cylinder, the wires, bricks, sand). The khichdi pot and the evil-eye pot are ONE pot
 *  that never moves; only its sling and face swap (props). Each group is "today" when its light is cy_today. */
const isToday = (l: string) => l === "cy_today";
const build = (_ctx: SetCtx): SetInstance => {
  const root = new THREE.Group();
  const wallsP = new THREE.Group(), wallsT = new THREE.Group(), propsP = new THREE.Group(), propsT = new THREE.Group();
  const morning = new THREE.Group(), noonG = new THREE.Group(), dusk = new THREE.Group(), rakers = new THREE.Group();
  const cot = new THREE.Group(), lampG = new THREE.Group(), shared = new THREE.Group();
  root.add(wallsP, wallsT, propsP, propsT, shared);
  wallsP.add(morning, noonG, dusk, rakers, lampG); propsP.add(cot);
  const P = POINTS, H = HOUSE;
  const M: K.StoneMats = { stone: K.stoneMat(), trim: K.trimMat() }, deep = K.deepMat(), plain = D.plainStoneMat(), band = D.carvedBandMat();
  const paving = (b: Batch, mat: THREE.Material, tile: number) => b.add(quad(V(-18, 0, 11), V(18, 0, 11), V(18, 0, -9.5), V(-18, 0, -9.5), 36 / tile, 20.5 / tile), mat);

  // =================================================================================================================
  // PERIOD WALLS
  // =================================================================================================================
  const b = new Batch(), add: AddFn = (g, m, x) => b.add(g, m, x);
  paving(b, K.paveMat(), 2.4);
  // ---- the house (left): plinth, verandah pillars with stacked brackets, carved beam, sloping eave, flat roof, parapet ----
  rbox(add, M.stone, -12, H.x1, 0, H.plinth, H.back - 2.5, H.z + 0.45, 0.03, { tile: 2.4 });
  rbox(add, M.trim, -12, H.x1 + 0.03, H.plinth - 0.07, H.plinth, H.back - 2.5, H.z + 0.49, 0.03);
  rbox(add, deep, -12, H.x1, H.plinth, H.roof, H.back - 0.3, H.back, 0, { tile: 2.4 });                  // the verandah's inner wall
  add(quad(V(-12, H.plinth, H.back + 0.004), V(H.pier0, H.plinth, H.back + 0.004), V(H.pier0, H.roof, H.back + 0.004), V(-12, H.roof, H.back + 0.004),
    (H.pier0 + 12) / 1.6, 1), D.nicheWallMat());                                                          // its lamp niches (one every 1.6 m)
  // the end wall behind the hearth, round the teak door
  const PZ0 = H.back, PZ1 = H.z + 0.14, jw = 0.11;
  rbox(add, M.stone, H.pier0, DOOR.x0 - jw, H.plinth, H.beam, PZ0, PZ1, 0.02, { tile: 2.4 });
  rbox(add, M.stone, DOOR.x1 + jw, H.x1, H.plinth, H.beam, PZ0, PZ1, 0.02, { tile: 2.4 });
  rbox(add, M.stone, DOOR.x0 - jw, DOOR.x1 + jw, DOOR.y1 + 0.26, H.beam, PZ0, PZ1, 0.01, { tile: 2.4 });
  rbox(add, M.stone, DOOR.x0, DOOR.x1, H.plinth, DOOR.y1, PZ0, PZ1 - 0.22, 0.01, { tile: 2.4 });            // behind the door
  D.teakDoor(add, M, DOOR.x0, DOOR.x1, DOOR.y0, DOOR.y1, PZ1);
  for (const x of [-2.15, -3.75, -5.35, -6.95, -8.55]) {
    K.pillar(add, M, x, H.plinth, H.z, H.head - H.plinth);
    K.brackets(add, M, x, H.head, H.z, 3, 0.5, 0.1);
  }
  for (const x of [-0.46, 0.22]) K.brackets(add, M, x, H.head, PZ1, 3, 0.5, 0.1, 0.16, false);            // corbels under the eave on the end wall
  rbox(add, M.trim, -12, H.x1 + 0.04, H.beam, H.roof, H.z - 0.18, H.z + 0.18, 0.02);                      // the beam
  D.bandBox(add, band, -12, H.x1 + 0.02, H.beam + 0.035, H.roof - 0.035, H.z + 0.2, 0.025);                // its carved face
  K.chhajja(add, M.trim, -12, H.x1 + 0.3, H.z + 0.1, H.roof + 0.02, H.z + 0.95, H.roof - 0.13);           // the deep eave
  rbox(add, M.stone, -12, H.x1, H.roof, H.roof + 0.08, H.back - 2.5, H.z + 0.2, 0.01, { tile: 2.4 });    // the roof slab
  rbox(add, M.stone, -12, H.x1 + 0.02, H.roof, H.top - 0.06, H.z - 0.16, H.z + 0.14, 0.01, { tile: 2.4 }); // the parapet
  D.bandBox(add, band, -12, H.x1, H.roof + 0.04, H.top - 0.08, H.z + 0.16, 0.015);                        // its carved band
  rbox(add, M.trim, -12, H.x1 + 0.05, H.top - 0.06, H.top, H.z - 0.2, H.z + 0.18, 0.02);
  // the small domed kiosk, on the rear upper room (its posts clear the parapet line; the dome is low, plaster, never marble)
  rbox(add, M.stone, -5.4, -1.3, H.roof, 3.3, -13, -9.6, 0.02, { tile: 2.4 });
  K.kiosk(add, M, K.flat("dome", K.C.dome, { rough: 0.9 }), -2.95, 3.3, -11, 1.0);
  // ---- the right: the raised terrace. Its plain dressed front is the ground of Birbal's head (a slim coping above
  //      his turban, a carved dado behind his feet, nothing between); the back parapet hides behind its edge ----
  rbox(add, plain, TERRACE.x0, 12, 0, TERRACE.y, TERRACE.back, TERRACE.z, 0.02, { tile: 3 });
  rbox(add, plain, TERRACE.x0 - 0.03, 12, TERRACE.y - 0.03, TERRACE.y + 0.02, TERRACE.back, TERRACE.z + 0.04, 0.015, { tile: 3 }); // a flush coping in the same stone (no bright line)
  rbox(add, M.trim, TERRACE.x0 - 0.02, 12, 0, 0.12, TERRACE.back, TERRACE.z + 0.05, 0.02);                 // a low plinth moulding
  D.bandBox(add, band, TERRACE.x0, 12, 0.15, 0.31, TERRACE.z + 0.03, 0.03);                                 // the carved dado
  rbox(add, M.stone, TERRACE.x0, 12, TERRACE.y, TERRACE.y + 0.1, TERRACE.back - 0.25, TERRACE.back, 0.02, { tile: 2.4 });
  // ---- the far palace ridge: flat-roofed ranges, the stepped five-storey pavilion, the pavilion with the lamp window ----
  const L = P.lampWindow, RM = K.ridgeMats(), BAY = 3.4;
  add(new THREE.BoxGeometry(700, 16, 60).translate(0, 4, L[2] - 50), RM.wall);                              // the scarp
  add(K.tiledBox(L[0] - 95, L[0] + 75, 12.2, 12.2 + BAY, L[2] - 22, L[2] - 14, BAY), RM.bays);                 // a long range of verandahs
  K.pavilion(add, RM, L[0], L[1] - 2.5 * BAY, L[2] - 1.0, 3, 3, BAY, 9, 2);                                  // the lamp sits in its top middle bay
  K.steppedPavilion(add, RM, L[0] - 16.5, L[1] - 3.6, L[2] - 6, 2.6);                                        // its tiers rise over the terrace edge
  K.pavilion(add, RM, L[0] + 17, L[1] - 9.2, L[2] - 8, 4, 2, BAY, 9, 1);
  K.pavilion(add, RM, L[0] - 34, L[1] - 8.6, L[2] - 10, 5, 2, BAY, 9, 2);
  b.build(wallsP);
  // the lamp dot: a 12 px core with a 45 px halo at 1080 wide (VISUAL_PLAN §5 minimum sizes), in the window's dark
  const px = (2 * 200 * Math.tan((FOV * Math.PI) / 360) * (9 / 16)) / 1080;
  const lamp = new THREE.Mesh(new THREE.SphereGeometry(6 * px, 12, 8), new THREE.MeshBasicMaterial({ color: new THREE.Color(4.2, 3.3, 1.7), fog: false }));
  const haloMat = new THREE.MeshBasicMaterial({ color: new THREE.Color(1.0, 0.62, 0.24), transparent: true, opacity: 0.3, fog: false, depthWrite: false });
  const halo = new THREE.Mesh(new THREE.CircleGeometry(22.5 * px, 28), haloMat);
  for (const m of [lamp, halo]) { m.position.set(...L); m.layers.set(NOINK); lampG.add(m); }
  halo.position.z += 0.5;
  // ---- the morning only: the peacock on the eave, two parakeets on the parapet, a shawl drying; the side verandah ----
  const peacock = K.peacockCard(), PKZ = H.z + 0.9;
  // it faces screen right, its train hangs over the verandah's shade; in the hook's first frame the whole bird stands in
  // the top left corner (an India signal before the pull-back shows the courtyard)
  // x and scale chosen (main, 2026-11-13, the user saw the train cut by a bamboo) so the bird sits CLEAR of the rig's legs
  // while the hook holds tall_close (f0-30, between the left and the back leg, >= 2 % of the frame) and on the tall
  // master (f75 on, left of the left leg, >= 2.5 %); the legs only sweep past it during the pull-back itself
  peacock.position.set(-0.58, H.roof - 0.08, PKZ); peacock.scale.set(0.6, 0.6, 0.6);
  morning.add(peacock);
  const parakeets = D.parakeetCard(), PAZ = H.z + 0.3;
  parakeets.position.set(-1.62, sameLine(H.top, H.z, PAZ), PAZ); morning.add(parakeets);
  const mb = new Batch(), madd: AddFn = (g, m, x) => mb.add(g, m, x);
  D.shawlOver(madd, -2.2, H.top + 0.005, H.z + 0.19, 0.7, 0.4);
  mb.build(morning);
  // ---- noon (the home frame, 9a): no birds in the midday glare; a block-printed quilt airs over the parapet in the
  //      top left corner of tall_close (a winter-noon habit) ----
  const nb = new Batch();
  D.quiltOver((g, m, x) => nb.add(g, m, x), -0.78, H.top + 0.005, H.z + 0.19, 0.62, 0.5);
  nb.build(noonG);
  // ---- sunset (9b): the two parakeets are back, on the eave where the peacock stood in the morning ----
  const parakeets2 = D.parakeetCard();
  parakeets2.position.set(-0.6, H.roof - 0.08, PKZ); parakeets2.scale.set(0.85, 0.85, 0.85); dusk.add(parakeets2);
  // off frame, right front: the pillars of the court's side verandah. They are never in a frame; in the low morning and
  // sunset sun their long shadows rake across the foreground paving ("long soft shadows")
  const rb = new Batch(), radd: AddFn = (g, m, x) => rb.add(g, m, x);
  for (const z of [-0.6, 0.9, 2.4, 3.9]) K.pillar(radd, M, 3.3, 0, z, 2.3, 0.3);
  rbox(radd, M.trim, 3.12, 3.48, 2.3, 2.6, -1.1, 4.6, 0.02);
  rb.build(rakers);

  // =================================================================================================================
  // PERIOD PROPS
  // =================================================================================================================
  const pb = new Batch(), padd: AddFn = (g, m, x) => pb.add(g, m, x);
  // ---- the verandah's dressing (in its shade; it stays calm behind the emperor and the cat) ----
  D.grainBasket(padd, -1.95, H.plinth, -4.7, 0.2, 0.13, "rice");
  D.grainBasket(padd, -1.55, H.plinth, -4.85, 0.17, 0.11, "dal");
  D.jar(padd, -2.55, H.plinth, -5.3, 0.62, true, 0.4);
  D.jar(padd, -2.2, H.plinth, -5.6, 0.5, true, 1.3);
  D.winnow(padd, -1.05, -4.95, 0.3);
  D.dungCakes(padd, -1.3, -4.62, 5, 0.11);
  // ---- at the terrace's foot, right of Birbal: water jars; at the right edge a bamboo ladder up to the terrace ----
  D.waterJars(padd, 1.62, TERRACE.z + 0.38, 2, 0.44);
  D.ladder(padd, [1.74, 0, TERRACE.z + 0.62], [1.68, 2.18, TERRACE.z + 0.08], 0.42);
  // ---- the rig: three slim rope-lashed bamboos; feet behind the cast's plane, a knot above the frame ----
  const A = V(...P.tripodApex);
  ([[-0.34, 0, -0.1], [0.34, 0, -0.1], [0.07, 0, -0.66]] as V3[]).forEach((f, i) => {
    const F = V(...f), a = A.clone().add(V([0, 0, 0.03][i], 0, [0.03, -0.03, 0][i])), d = a.clone().sub(F).normalize(), tip = a.clone().addScaledVector(d, 0.45);
    K.bamboo(padd, f, [tip.x, tip.y, tip.z], 0.03, 0.021);
    for (let k = 0; k < 3; k++) { const s = (k - 1) * 0.06; padd(new THREE.SphereGeometry(0.03, 8, 6).scale(1, 0.6, 1).translate(f[0] + s, 0.018, f[2] + 0.04 * (k - 1)), K.flat("footBrick", "#9a5a46", { rough: 0.95 })); } // the stones at each foot
  });
  K.lashing(padd, [A.x, A.y, A.z], [0, 1, 0], 0.062, 7, 0.022);
  K.hearth(padd);
  K.woodpile((g, m) => pb.add(g, m, mtx(P.woodpile[0], 0, P.woodpile[2])), P.cat[1], 0.33, 0.42, 2);
  // ---- the foreground: low, flat things in the bottom corners (nothing tall round the captions): a brass tray with
  //      two clay cups, a coil of rope, fallen neem leaves; the lota and the grinding stone by the water jars ----
  D.thali(padd, -0.64, 0.004, 3.9, 0.15, 0.02);
  D.cups(padd, -0.66, 0.02, 3.9);
  D.ropeCoil(padd, 0.68, 3.75, 0.16);
  D.leaves(padd, [[-0.35, 3.2, 0.4], [-0.2, 2.6, 2.1], [0.32, 3.4, 1.2], [0.5, 2.2, 2.8], [-0.55, 1.9, 0.9], [0.15, 1.6, 1.7], [-0.1, 4.3, 0.2], [0.42, 4.6, 2.4]]);
  D.lota(padd, 1.22, 0, TERRACE.z + 0.32, 0.17);
  D.grindingStone(padd, 1.3, TERRACE.z + 0.62, 0.25);
  pb.build(propsP);
  // ---- the charpai on the terrace (the guest's seat): at blue hour only (by day it would stand over Birbal's turban
  //      in the home frame); the terrace is bare in the morning, at noon and at sunset ----
  const cb = new Batch();
  K.charpai((g, m) => cb.add(g, m, mtx(P.charpai[0], P.charpai[1], P.charpai[2])), 0.8, 1.8, COT_H);
  cb.build(cot);

  // =================================================================================================================
  // SHARED BY BOTH ERAS: the pot (it NEVER moves, it only sways a hair about the knot), the neem
  // =================================================================================================================
  const { grp: pot, net: sling } = K.potInSling(POT_D, APEX_Y - P.potHang[1]);
  const pivot = new THREE.Group(); pivot.position.set(P.potHang[0], APEX_Y, P.potHang[2]); shared.add(pivot);
  pot.position.set(0, P.potHang[1] - APEX_Y, 0); pivot.add(pot);
  const face = K.potFace(POT_D); pot.add(face);
  const sb = new Batch();
  // a neem limb reaches in over the low wall from the right (it fills the top right corner and hangs into the hook's
  // first frame above Birbal); kept clear of the lamp line at 35 %
  K.neem((g, m, x) => sb.add(g, m, x), [
    [3.4, 5.5, -6.9, 0.95], [2.5, 5.35, -6.8, 0.8], [2.95, 4.85, -6.6, 0.8], [2.2, 4.55, -6.4, 0.66], [3.45, 4.25, -6.5, 0.72], [1.62, 4.25, -6.5, 0.52],
    [2.62, 4.0, -6.2, 0.56], [1.98, 3.82, -6.3, 0.44], [1.28, 4.62, -6.6, 0.4], [1.5, 3.42, -6.3, 0.36], [3.1, 3.7, -6.3, 0.5],
    [2.0, 4.95, -6.7, 0.62], [3.0, 4.35, -6.35, 0.6], [1.75, 4.6, -6.45, 0.46], [2.35, 3.7, -6.25, 0.4],
  ], [{ pts: [[4.6, 2.9, -6.7], [3.3, 3.9, -6.6], [2.2, 4.15, -6.45], [1.4, 4.45, -6.5]], r: 0.11 }, { pts: [[2.6, 4.05, -6.5], [2.0, 3.7, -6.35], [1.5, 3.5, -6.3]], r: 0.05 }],
  [[1.5, 3.3, -6.05, 0.95, 0.3], [2.0, 3.55, -6.0, 1.0, -0.4], [1.2, 4.4, -6.3, 0.9, 0.9], [2.65, 3.7, -5.95, 1.05, 0.2], [3.2, 3.45, -6.0, 1.1, -0.3], [1.65, 4.0, -6.2, 0.85, -0.8],
    [2.3, 4.2, -6.05, 0.9, 0.6], [3.5, 3.9, -6.2, 1.0, 0.5], [1.05, 4.75, -6.5, 0.8, 1.2], [2.9, 4.5, -6.1, 0.9, -0.6], [1.35, 3.6, -6.15, 0.8, -0.2], [2.45, 3.4, -6.0, 0.85, 0.75]]);
  sb.build(shared);

  // =================================================================================================================
  // TODAY WALLS: the same frame, the house half built (raw brick, bare concrete, bamboo scaffolding, a green net)
  // =================================================================================================================
  const t = new Batch(), tad: AddFn = (g, m, x) => t.add(g, m, x);
  const brick = K.brickMat(), cement = K.cementMat();
  paving(t, K.flat("dust", K.C.dust, { rough: 0.95 }), 3);
  // the house's concrete frame where the verandah stood: columns, a slab on the old parapet line, brick infill
  rbox(tad, cement, -12, H.x1 + 0.2, H.roof, H.top, H.back - 2.5, H.z + 0.3, 0.01, { tile: 1.6 });          // the slab
  for (const x of [H.pier0 + 0.15, H.x1 - 0.15, -2.15, -3.75, -5.35]) rbox(tad, cement, x - 0.15, x + 0.15, 0, H.roof, H.z - 0.15, H.z + 0.15, 0.012, { tile: 1.6 });
  rbox(tad, brick, H.pier0 + 0.3, H.x1 - 0.3, 0, H.roof, H.z - 0.12, H.z + 0.1, 0, { tile: 1.0 });           // infill between the end columns
  rbox(tad, brick, -12, H.x1, 0, H.roof, H.back - 0.25, H.back, 0, { tile: 1.0 });                           // the room's back wall
  for (const x of [-2.15, -3.75]) rbox(tad, cement, x - 0.15, x + 0.15, H.top, 6.6, H.z - 0.15, H.z + 0.15, 0.012, { tile: 1.6 }); // the floor that never comes
  const rebar = K.flat("rebar", "#5a4038", { metal: 1, rough: 0.6 });
  for (const x of [H.pier0 + 0.15, H.x1 - 0.15]) for (const [dx, dz] of [[-0.09, -0.09], [0.09, -0.09], [0.09, 0.09], [-0.09, 0.09]])
    tad(K.rodGeo([x + dx, H.top, H.z + dz], [x + dx + dx * 0.25, H.top + 0.3 + 0.06 * (dx > 0 ? 1 : 0), H.z + dz], 0.008, 0.008, 5), rebar);
  // the scaffolding of the upper floor (it stands on the slab) with its green net
  for (const x of [-1.0, -2.2, -3.4, -4.6]) K.bamboo(tad, [x, H.top, H.z + 0.42], [x + 0.03, 6.8, H.z + 0.42], 0.035, 0.028, 0.42);
  for (const y of [3.45, 4.5, 5.55]) K.bamboo(tad, [-5.4, y, H.z + 0.46], [-0.72, y + 0.03, H.z + 0.46], 0.03, 0.026, 0.42);
  for (const x of [-1.0, -2.2, -3.4]) for (const y of [3.45, 4.5, 5.55]) K.lashing(tad, [x + 0.01, y + 0.01, H.z + 0.44], [1, 0.4, 0], 0.045, 3, 0.02, K.flat("coir", "#6e5232", { rough: 0.95 }));
  tad(new THREE.PlaneGeometry(4.6, 3.75, 12, 4).translate(-3.25, 4.86, H.z + 0.36), K.netMat());
  // the right: the terrace a raw brick plinth, half plastered (the plaster is the calm ground behind the contractor)
  rbox(tad, brick, TERRACE.x0, 12, 0, TERRACE.y, TERRACE.back, TERRACE.z, 0, { tile: 1.0 });
  rbox(tad, K.plasterMat(), TERRACE.x0 + 0.02, 1.55, 0.1, TERRACE.y - 0.05, TERRACE.z, TERRACE.z + 0.025, 0.004, { tile: 1.6 });
  rbox(tad, cement, TERRACE.x0 - 0.02, 12, TERRACE.y - 0.04, TERRACE.y + 0.02, TERRACE.back, TERRACE.z + 0.03, 0.01, { tile: 1.6 });
  rbox(tad, brick, H.x1, 12, 0, TERRACE.y + 0.4, TERRACE.back - 0.3, TERRACE.back, 0, { tile: 1.0 });
  rbox(tad, brick, 0.15, 0.95, TERRACE.y, TERRACE.y + 0.5, -3.4, -2.75, 0, { tile: 1.0 });
  // the far town where the palace stood: flat roofs and water tanks in the haze
  const town = K.flat("town", "#d6cfc4", { rough: 0.95 }), town2 = K.flat("town2", "#c3bdb6", { rough: 0.95 }), tank = K.flat("tank", "#4a4c52", { rough: 0.8 });
  tad(new THREE.BoxGeometry(700, 16, 60).translate(0, 4, L[2] - 50), town2);
  [[-30, 14, 19], [-14, 10, 24.5], [-2, 12, 17.5], [10, 9, 22], [21, 12, 26], [35, 13, 20], [50, 10, 23.5]].forEach(([x, w, h], i) => {
    tad(new THREE.BoxGeometry(w, h, 12).translate(L[0] - 12 + x, h / 2, L[2] - 6 - (i % 3) * 5), i % 2 ? town : town2);
    tad(new THREE.CylinderGeometry(1.1, 1.1, 1.9, 12).translate(L[0] - 12 + x + w * 0.2, h + 1.6, L[2] - 8 - (i % 3) * 5), tank);
  });
  t.build(wallsT);

  // =================================================================================================================
  // TODAY PROPS: the scaffold where the tripod stood, the stove where the fire was, the site's clutter
  // =================================================================================================================
  const tp = new Batch(), tpd: AddFn = (g, m, x) => tp.add(g, m, x);
  // the near scaffolding where the tripod stood: two uprights behind the cast's plane, short ledgers between them,
  // and the top ledger the pot hangs from (the pot has not moved)
  const UL: V3 = [-0.22, 0, -0.12], UR: V3 = [0.28, 0, -0.12], coir = K.flat("coir", "#6e5232", { rough: 0.95 });
  K.bamboo(tpd, UL, [-0.2, 6.8, -0.12], 0.034, 0.028, 0.4);
  K.bamboo(tpd, UR, [0.29, 6.8, -0.12], 0.034, 0.028, 0.4);
  for (const y of [1.02, 2.02]) { K.bamboo(tpd, [-0.3, y, -0.17], [0.37, y + 0.02, -0.17], 0.028, 0.025, 0.4); for (const x of [-0.215, 0.283]) K.lashing(tpd, [x, y + 0.01, -0.145], [1, 0.5, 0], 0.045, 3, 0.02, coir); }
  K.bamboo(tpd, [-1.05, APEX_Y, -0.17], [1.02, APEX_Y + 0.03, -0.17], 0.03, 0.026, 0.4);
  // the cement bags (the cat's seat today); the gas stove on two bricks where the fire was, its flame on the fire's
  // spot; the red cylinder behind it, its hose to the stove
  K.cementBags((g, m) => tp.add(g, m, mtx(P.woodpile[0], 0, P.woodpile[2])), P.cat[1], 0.4);
  for (const sx of [-1, 1]) rbox(tpd, brick, sx * 0.12 - 0.115, sx * 0.12 + 0.115, 0, 0.075, -0.06, 0.06, 0.006, { tile: 0.6 });
  const burner = T.gasStove(tpd, 0, 0.075, 0);
  T.cylinder(tpd, 0.21, -0.48, 0.62, [0.2, 0.12, 0.0]);
  // brick stacks at both edges, sand bags, a shovel by the right-hand stack, a small sand heap at the bottom right, a
  // mortar pan at the bottom left, a few loose bricks (the middle of the foreground stays clear for the captions)
  T.brickStack(tpd, -1.75, -3.2, 0.75, 0.5, 7, 0.2);
  T.brickStack(tpd, 1.55, -1.85, 0.7, 0.45, 8, -0.1);
  T.sandbags(tpd, 1.2, -2.0, 2, 0.1);
  T.sandHeap(tpd, 1.15, 2.4, 0.5, 0.22, 3);
  T.tasla(tpd, -0.8, 3.6, 0.1, 0.3);
  T.phawda(tpd, 1.5, -1.45, -1.2);
  T.looseBricks(tpd, [[0.62, 3.75, 0.4, false], [0.78, 3.5, 1.9, true], [-0.95, 2.6, 0.9, false]]);
  // overhead wires across the sky (behind the pot), from the scaffold to the right
  T.wires(tpd, [[[-4.5, 4.55, -6.6], [5.5, 4.25, -7.6], 0.45], [[-4.5, 4.35, -6.5], [5.5, 4.0, -7.5], 0.4], [[-4.5, 4.75, -6.7], [5.5, 4.6, -7.7], 0.5]], 0.014);
  tp.build(propsT);
  const flame = T.gasFlame(); flame.position.set(...burner); propsT.add(flame);
  // the board hangs on the near scaffolding between the two figures (it must not cover the squatting contractor)
  const board = K.workBoard(0.86, 0.43);
  board.position.set(P.board[0], P.board[1] + 0.215, P.board[2]); board.rotation.z = -0.025; propsT.add(board);
  const hang = new Batch();
  for (const sx of [-1, 1]) hang.add(K.rodGeo([P.board[0] + sx * 0.36, P.board[1] + 0.43, P.board[2]], [P.board[0] + sx * 0.3, 2.03, -0.17], 0.007, 0.007, 5), K.ropeMat());
  hang.build(propsT);

  return {
    root,
    update: (fr: SetFrame) => {
      const wallsL = fr.dress?.walls ?? fr.light, propsL = fr.dress?.props ?? fr.light;
      const wNow = isToday(wallsL), pNow = isToday(propsL), L0 = fr.light, dawn = L0 === "cy_morning";
      wallsP.visible = !wNow; wallsT.visible = wNow; propsP.visible = !pNow; propsT.visible = pNow;
      morning.visible = dawn; noonG.visible = L0 === "cy_noon"; dusk.visible = L0 === "cy_sunset";
      rakers.visible = dawn || L0 === "cy_sunset"; cot.visible = propsL === "cy_blue";
      face.visible = pNow; sling.visible = !pNow;
      pivot.rotation.z = sway(fr.t);
      // the lamp burns from blue hour on, under a night sky (never in the morning, never by day): it goes out as the
      // sky turns to today in the staged dissolve, before the walls change
      // (main, 2026-11-13) the lamp is FX lampDot, the SAME drawing as the lake's, so it does not change colour or size
      // through MATCH 1 (the old mesh read cream-white here and orange on the lake); the mesh group stays hidden
      lampG.visible = false;
      // (v2.4) it is lit at BLUE HOUR ONLY: never in the morning, at noon, at sunset or today
      if (L0 === "cy_blue") lampDot(fr.out, fr.info, P.lampWindow, fr.t, { fov: fr.cam.fov });
      haloMat.opacity = 0.3 * (0.9 + 0.1 * Math.sin(fr.t * 2.3) * Math.sin(fr.t * 0.9 + 1.3));
      if (pNow) { // the gas flame: a steady ring with a faint flutter
        const k = 1 + 0.08 * Math.sin(fr.t * 23) * Math.sin(fr.t * 7.1 + 0.5);
        flame.scale.set(1, k, 1);
      } else {
        // THE TWIG FIRE (fx_khichdi, FX owner): flame, embers, sparks, the smoke thread that gives up halfway to the
        // pot, and its own warm light (small by day, wider at blue hour). The set draws no other fire glow.
        const fl = FIRE_LIGHT[L0] ?? FIRE_LIGHT.cy_blue;
        twigFire(fr.out, fr.info, P.fire, fr.t, { reach: 0.52 * (P.potHang[1] - 0.43), light: fl[0], glowR: fl[1] });
      }
      standIns(fr, MARKS, { birbal: 0.8, contractor: 0.8 }); // preview only: a short figure where a man squats
    },
  };
};

export const SET: SetModule = { name: "courtyard", build, VIEWS, MARKS, POINTS, KENNEY: [], LIGHT: "cy_blue", T: 45 };
