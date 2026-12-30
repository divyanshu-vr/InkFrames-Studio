# Human: people who happen to be drawn

`human.ts` turns a **score** into a moving skeleton: where to go, where to look, what the hands do, how it feels. The score is what an actor gets. The engine already does what every body does by itself.

| The body does this by itself | You write this |
|---|---|
| planted feet, weight on the standing leg, hips against shoulders, arms against legs | where they go, how fast, when |
| eyes first, head 2-3 frames later, then chest, then feet | what catches their eye |
| slow in, slow out, hands on arcs | what the hands do and when they touch something |
| breath, blinks, small eye jumps, never perfectly still | calm or out of breath |

## Write the score in this order

1. **Why.** One sentence: what does this person want in this shot? If there is no answer, they are furniture; cut them or give them work.
2. **Eyes** (`look`). A thought is visible as a look: towards the thing, away from it, down when it hurts. Two or three looks a shot.
3. **Body** (`pose`): leaning in is wanting, leaning back is fearing, `slump` is defeat, `weight` on one leg is waiting.
4. **Hands** (`L`, `R`, `hands`): always busy with something real. Holding, hiding, wiping, gripping the other hand.
5. **Feet** (`move`, `turn`) last, and only when the thought needs them to move.
6. **Face** (`face`) on top. If the pose already says it, choose the quieter face.

## A reaction, frame by frame (30 fps)

| Frame | What happens |
|---|---|
| 0 | the thing happens; nothing moves yet |
| 5-7 | the eyes jump to it |
| 8-10 | the head follows; often a blink |
| 10-16 | a breath in; the shoulders rise a little |
| 14-24 | the face changes, the hands stop what they were doing |
| 20-40 | the body decides: a step, a turn, a lean |

Surprise is fast and then **still**. Give a big moment 15 to 25 frames of holding before the next action. Grief is slow and late: the hands stop first, the face changes last.

## Numbers that read as human

- **Walk** .8 m/s strolling or old, 1.25 normal, 1.7 in a hurry. **Run** 2.4 jog, 3.4 fast. A child is `k: 0.74`.
- **Body space** for hand goals, in metres of an adult: x = the actor's **left**, y up, z forward. Belt y .73, chest .9, chin 1.1. A thing held to read: `[0.1, 0.93, 0.33]`. A lantern carried: `[0.32, 0.97, 0.22]`.
- A reach takes 10-16 frames, a raised arm 12, a turn on the spot 14-18, a slow look 9-11.
- The fastest hand in the proof film moves at 3.1 m/s. `cine-check` warns above 6.5: nobody's hand does that.
- The arms are 0.49 m long and the head is 0.6 m wide and high, so a hand cannot reach over the head. Raise things **beside** the head: `[0.47, 1.4, 0.16]`.
- **Handing over** a thing: the taker's goal is the giver's hand, `(f) => KID.at(f).ha[1]`. The check measures the gap; under 8 cm reads as touching.
- Held things: flat ones (letter, coin, book) are drawn with the figure, `HeldDraw` in `cast.ts`. Round or lit ones (lantern, pot, weapon) are 3D and follow `actor.hand(i)`.

## Two people

- They never do the same thing at the same time. One acts, one receives; then it changes over.
- The listener carries the scene: write their looks first.
- Distance is the relationship: under 0.8 m trust or threat, 1.2 m talk, 3 m strangers.
- Different `seed` for everyone, or they breathe and blink together.

## Groups

Three people with a score each, and the rest as shapes further back, read as a crowd. Start their moves 3 to 9 frames apart, and give each a slightly different reason to look.

## Faults seen, and the cure

| You see | Cure |
|---|---|
| a hand covers the mouth or chin | the camera is low, so near things climb: lower the hand goal 5-10 cm and move it out |
| a lamp or fist hides the face in a wave | put the middle of the swing beside the head, not in front |
| pointed "ballet" feet | the camera looks steeply down at the shoes: lower the camera or frame above the knee |
| an eye or a mouth sits on the hair | the look asks for more than a neck can give (the head stops 74 degrees from the chest): add a `turn` of the body. Someone who hears danger behind them turns all the way round |
| a frightened person looks sulky | `sad` has half-closed eyes. Fear is `nervous`: open eyes, wavy mouth. Sorrow comes after it |
| two actors overlap into one shape | move the camera sideways until there is air between their heads |
| a gesture that looks mechanical | the eyes did not lead: add a `look` 6-8 frames before the hand |
| an endless loop when the film loads | an actor's `look` asked for the same actor's own pose; use angles `[left, up]` |

Look at the **cast sheet** before anyone enters a scene: every turn, walk, run, sit, reach, with the hat on, and once with the `shock` face.

## Harm on screen

For grave stories the picture follows the script's rules (`series-script`, section 6): show the moment before and the moment after, the hands that helped, the empty place. No wounds, no bodies, no attacker as a hero shot. The camera stays with the people it happened to.
