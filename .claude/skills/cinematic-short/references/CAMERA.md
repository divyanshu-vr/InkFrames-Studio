# Camera: the words and what they do

`camera.ts` takes a shot the way a director says it. "Close-up on the signalman, low angle, from his left front, 50 mm, slow push-in" is:

```ts
shot({ on: face, size: go(262, 330, 1.4, 0.98), az: 200, el: -7, mm: 50, at: [0, 0.24] })
```

A **move** is a number that changes over time (`go(from frame, to frame, a, b)`), so any two moves combine.

## Size: how close we are to the feeling

| Word | `size` | Use it for |
|---|---|---|
| **ECU** insert | .6 | one thing that matters: a flame, a hand on a switch, an eye |
| **CU** close-up | 1.05 | a decision, a reaction. The face is the shot |
| **MCU** | 1.4 | speaking, reading, thinking |
| **MS** medium | 1.8 | hands and face together: doing something |
| **MLS / FS** full | 2.2 / 2.9 | body language, walking, two people |
| **LS** long | 5.5 | a person in a place; loneliness, arrival |
| **ELS** establishing | 14 | where we are, how small they are |

The number is the height of the picture in metres at the subject. Our heads are 0.6 m, so these are wider than for a filmed actor.

## Angle: who has the power

| Word | Call | Effect |
|---|---|---|
| **Eye level** | `el: 0` | equal; we stand with them |
| **Low angle** | `el: -8` to `-20` | strength, threat, pride |
| **High angle** | `el: 15` to `40` | weakness, being watched |
| **Bird's-eye** | `el: 75` | a map, a plan, fate |
| **OTS** over the shoulder | `from` behind one person, `on` the other | two people in one relation |
| **POV** | `from` = the eyes of a person | we are them |
| **Dutch angle** | `roll: 3` to `8` | something is wrong; use it once a film |
| **Ground or rail level** | `from` with y near the floor | speed, danger, scale |

## Lens: how the space feels

`mm: 24` wide, near things loom, for ground level and machines. `35` natural. `50` faces. `85` a portrait with a melted background. `135` watching from far away.
`stop: 1.4` is the shallow look of the style; `4` when two people at different distances must both be read.
**Rack focus**: `sharp` moves from one point to another (`goPt`), and the eye follows it.

## Move: only for a reason

| Word | Call | Reason to use it |
|---|---|---|
| **Push-in** | `size` shrinks | a thought lands, pressure grows |
| **Pull-back** | `size` grows | the truth is bigger than we knew; loneliness |
| **Arc** | `az` turns | a decision turns; the world turns round a person |
| **Tracking** | `on` walks, `az` fixed | we go with them |
| **Crane** | `from` or `el` rises | arrival, ending, a crowd revealed |
| **Pan / tilt** | `from` stands, `on` travels | connects two things |
| **Reveal** | the camera slides out from behind something near | a new fact |
| **Dolly zoom** | `size` fixed, `mm` changes | the floor goes away under someone; once a film |
| **Handheld** | `hand: .1` breathing, `.35` alert, `.9` chaos | how safe it feels |
| **Shake** | `shake`, `shakePt` | a blow: a door, a blast, a train |
| **Whip bridge** | `{ d: 12, whip: true }` in the cut list | fly to the next station without a cut |

Give every shot some movement, even if it is only a 5 % push-in with `hand: .1`. In the reference a truly still camera is 1 to 17 % of the film.

## Join: cut or fly

- **Hard cut** on action: the move starts in one shot and ends in the next. Cut when time, place or side changes, or when a fact should hit.
- **Whip bridge**, about 10 to 18 frames: stay in the same place and moment, change the subject. The camera flies in a straight line between the two stations, so whatever stands there crosses the lens. Put **every frame** of the flight on one sheet (`w: 240`), and lift the path with `over` (metres) until no head is in it. A post that wipes the lens for two frames is film; a face smeared across five is a fault.
- **Smooth bridge**, 18 to 24 frames without `whip`: a thought leads from one thing to the next.
- **Match cut:** same shape, same place in the frame, new world.
- **Smash to black:** the end of part 1.
- Cross the line between two people only by moving across it on screen, never by a cut.

## Rhythm, measured

`scripts/cine-check.mjs` prints your film beside these numbers.

| | reference | our proof film |
|---|---|---|
| one hard cut every | 4 - 6.5 s | 5.0 s |
| one bridge every | 3.7 - 6 s | 3.8 s |
| pan, pixels a frame (middle / upper quarter / top tenth) | 4.3-8.9 / 11-18 / 21-36 | 3.2 / 11.4 / 23.9 |
| zoom, % a frame (middle / top tenth) | .43-1.25 / 1.9-4.5 | .59 / 2.1 |
| roll, degrees a frame, top tenth | .3-.7 | .06 |

This replaces the "at most 4 hard cuts, calm camera" rule of the painted cartoon style: here the camera is mostly gentle (about two thirds of all frames), with short fast flights between stations. The fast tenth is what feels like cinema; the gentle two thirds is what keeps it readable.

## How the reference tells a story with it

Twelve devices seen again and again. Pick by need, not by order.

1. Something moves in the **first frame**. No fade-in, no title.
2. **Insert first, face second**: a hand on a lever, then who it belongs to.
3. **Feet, then tilt to the eyes** for someone who has decided something.
4. The **hero machine or building from below**, wide lens, coming at us.
5. **Rail-level or road-level POV** for speed.
6. **Bird's-eye** when the story needs a map; people become counters on a board.
7. **Foreground wipe**: a near object crosses the lens and hides a change.
8. **Crane up** from one person to how many they are.
9. **Time-lapse** (sun, stars, shadows racing) for waiting.
10. **Whiteout in fog or snow** as a breath between chapters.
11. **The empty frame**: the person has left, the camera stays. The strongest picture of a loss, and it shows no harm to anyone.
12. **Analogy in its own palette**: the explanation happens in a clean, differently coloured world, then we fly back.

## Framing for a phone

- The face that acts sits at `at: [x, .2]` to `[x, .5]`; captions own the band around y -.4.
- Look room: leave space on the side a person looks or walks towards.
- In a shot shorter than 2 s the subject is within the middle half of the frame.
- `cine-check` prints every face position and warns when a face runs into the captions.
