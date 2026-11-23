# "Birbal's Khichdi": script v1 (2026-11-13, fact-checked; waiting for the user's OK before voice)
Written to the skill formula (STYLE_BIBLE "Script formula" + "Hook / gotcha mechanics", study/ricks/STUDY.md, SCRIPT_example.md) with the India signal in the hook.
Every line is covered by research/FACTCHECK.md (19 versions of the tale compared; the claim table is section 9).
244 words, about 73 s at our post-PSOLA pace (rockets ran 3.35 w/s). The cap is 75 s.

## What this is, honestly
- **A folk tale, not history.** No record from Akbar's time has this story, and no writer of his day records a single Birbal joke. The oldest recorded Akbar-Birbal jokes are from 1745. The earliest print of this tale found is Gujarati 1928 and Hindi 1937; it has been in NCERT's Class 3 Hindi reader since 1979. Line 2 says "legend" in the first six seconds.
- **The same plot is told elsewhere:** of Nasreddin Hodja in Turkey (a candle and a cauldron), of Gopal Bhar in Bengal, and in Ethiopia ("The Fire on the Mountain").
- **The physics is real.** Radiant heat from a small flame falls with the square of the distance. A candle-size lamp gives about 77 W, of which about 17 % is radiant, so about 0.1 mW/m² reaches a man 100 m away. A full moon gives 0.5-3 mW/m². So beyond about 20-60 m, a lamp warms you less than a full moon does. (The picture must show a full moon.)
- **The idiom is Hindi:** बीरबल की खिचड़ी, in print by 1931, used in the UP Assembly in 1957 ("you too are cooking Birbal's khichdi"), and in Hindi headlines in 2021-2026 for work that drags on and never finishes. The script says "Hindi speakers", not "all of India".
- **The real people.** Birbal (born Mahesh Das, 1528-1586) was Akbar's courtier, poet and envoy, with the title Raja and the rank of commander of 2,000. "Minister" is the traditional English label, not a job he held. Akbar (ruled 1556-1605) wore a moustache and no beard, and had a mole by his left nostril.
- **The setting.** A real lake, two miles long, lay below the palace ridge at Fatehpur Sikri (Monserrate, 1580-82). Agra's January nights average 7.4 °C, so the lake is "ice-cold" as a figure of speech; nothing freezes and we draw no ice.

## Script v1 (canonical text, used for captions)
1. An Indian minister hung his cooking pot ten feet above the fire... and waited.
2. The legend starts with a dare.
3. One North Indian winter, Emperor Akbar offers a thousand gold coins to anyone who'll stand in his ice-cold lake till sunrise.
4. A poor man wades in. At midnight, he's shivering. By dawn, he's blue, but still standing.
5. How? By staring at one tiny lamp in a far-off palace window.
6. And the court pounces. Aha! That lamp kept you warm. No gold.
7. Next morning, something weird happens: the emperor's smartest minister, Birbal, skips court.
8. I'll come when my khichdi is cooked.
9. At noon, it's still cooking. At sunset, still cooking.
10. The court is delighted. India's cleverest man, beaten by dal.
11. So the emperor marches over. And finds this.
12. Birbal! Are you cooking it, or hiding it from the cat?
13. But Birbal doesn't even look up. Give it time.
14. It'll never cook up there!
15. Why not, Majesty? My fire is closer than your lamp was.
16. He's right. From across a lake, a lamp warms you less than the full moon. Wait, what?
17. You see, heat spreads thin. Ever sat by a bonfire? Twice as far away, you get a quarter of the heat. Ten times as far, a hundredth.
18. Akbar looks at the pot. Then at the fire. Then he laughs, and pays the man every coin.
19. And to this day, when a job drags on forever, Hindi speakers ask: are you cooking Birbal ki khichdi?

## ElevenLabs version (paste this; same words + 6 tags)
[playful] An Indian minister hung his cooking pot ten feet above the fire... and waited.
The legend starts with a dare.
One North Indian winter, Emperor Akbar offers a thousand gold coins to anyone who'll stand in his ice-cold lake till sunrise.
A poor man wades in. At midnight, he's shivering. By dawn, he's blue, but still standing.
How? By staring at one tiny lamp in a far-off palace window.
And the court pounces. [excited] Aha! That lamp kept you warm. No gold.
Next morning, something weird happens: the emperor's smartest minister, Birbal, skips court.
I'll come when my khichdi is cooked.
At noon, it's still cooking. At sunset, still cooking.
The court is delighted. India's cleverest man, beaten by dal.
So the emperor marches over. And finds this.
[scoffing] Birbal! Are you cooking it, or hiding it from the cat?
But Birbal doesn't even look up. [bored] Give it time.
It'll never cook up there!
Why not, Majesty? My fire is closer than your lamp was.
He's right. From across a lake, a lamp warms you less than the full moon. [pause] Wait, what?
You see, heat spreads thin. Ever sat by a bonfire? Twice as far away, you get a quarter of the heat. Ten times as far, a hundredth.
Akbar looks at the pot. Then at the fire. Then he laughs, and pays the man every coin.
[chuckling] And to this day, when a job drags on forever, Hindi speakers ask: are you cooking Birbal ki khichdi?

**Pronunciation, if ElevenLabs stumbles (for that take only):**
- khichdi: type "khich-dee" (two syllables, stress on the first; never "kich-a-dee").
- Birbal: "Beer-bul". Akbar: "Uk-bur".

After the take: voice_trim.py → voice_psola.py --tempo 1.10 → voice_gapcut.py → transcribe (raise the tempo up to 1.17 only if it runs over 75 s).

## Formula map
| formula step | line |
|---|---|
| Hook: one weird action, past tense, "Indian" in it | 1 |
| Honest legend framing | 2 |
| Stakes and setting in one line, present tense, India again | 3 |
| Time ladder 1 | 4 |
| The world proves the doubters right (the court wins) | 6 |
| Turn phrase: "something weird happens" | 7 |
| Time ladder 2 | 9 |
| Sarcastic aside from the doubters' side | 10 |
| Doubter with authority, in-character insult that is a joke | 12, 14 |
| Calm hero: "doesn't even look up" + a three-word line | 13 |
| The punchline that the first half set up | 15 |
| The real gotcha fact + "Wait, what?" | 16 |
| "You see," + everyday analogy ("Ever…?") | 17 |
| Payoff: the doubter laughs and pays | 18 |
| Callback to everyday India, ends on the punch word | 19 |

## Why the lines are the way they are
| Line | Choice | Why |
|---|---|---|
| order | The pot hook first, then the story in order | The script doctor's call. Told from the emperor's side with a flashback, Birbal's best line arrived before the viewer knew about the lamp, so it was a riddle. In order, the dare gives stakes by second five and the unfair ruling gives the viewer a grudge. |
| 1 | "ten feet" | My number. The versions say "a few feet", "five feet", "a very tall bamboo" and "20-25 cubits" (9-11 m). Ten feet sits inside that range. |
| 3 | "a thousand gold coins" | Common in modern English retellings. Others say 20, 100, 500 or 50,000. |
| 3 | "ice-cold lake" | Lake, pond and Yamuna split evenly across versions. "Ice-cold" is a figure of speech (Amar Chitra Katha uses it too). Not "frozen", not "freezing". |
| 4, 18 | "a poor man" | The majority modern wording, and what NCERT prints today. Old prints say "a poor Brahmin"; three recent ones say "washerman". Both bring a caste question the tale does not need. |
| 6 | "the court pounces" | In 12 of 19 versions Akbar himself refuses; in 5 a courtier puts him up to it. The picture shows both: courtiers point, Akbar nods and waves the chest away. |
| 8-10 | messenger, noon, sunset, gloating court | The messenger is in most versions. The noon/sunset ladder and the gloating are my staging, in the spirit of the sources. |
| 12 | "hiding it from the cat" | My joke. Indian kitchens really hung food pots high in a rope sling (a chheenka) to keep them from cats. It gives the film a cat as a running gag. |
| 14 | "never cook" | Literally true: ten feet above a small fire the air is only 3-10 °C warmer. ("Never get warm" would be false.) |
| 15 | Birbal's line | The sources say "the same way the man got heat from a lamp". Same logic, sharper. |
| 16 | "less than the full moon" | True beyond about 20-60 m, with a full moon up. See the physics note above. |
| 17 | quarter, hundredth | The inverse-square law: 2² = 4, 10² = 100. It describes the glow you feel beside a fire, which is what the lamp sends across the lake. |
| 19 | "Hindi speakers ask: are you cooking…" | This is how the idiom is used (बीरबल की खिचड़ी पका रहे हो?). No proof was found of it as an idiom outside Hindi. |

## Spare lines (if you want a swap)
- **Line 12, the insult:** "In my empire, Birbal, we hang thieves. Not dinner." · "Who is that for, Birbal? Us, or the crows?" · "Birbal! Have your pot and your fire had a quarrel?"
- **Line 10, the gloat:** "His rivals love it. He can answer any riddle except dinner."
- **Line 19, the ending:** "True story? Almost certainly not. But any job that drags on forever still has a name in Hindi: Birbal ki khichdi."
- **First trim if the voice runs long:** cut "The court is delighted." from line 10 (4 words).

## For the pinned comment and replies (all sourced in FACTCHECK.md)
- Akbar's own kitchen recipe for khichdi was one-third ghee: equal weights of rice, dal and ghee (Ain-i-Akbari, Ain 24).
- Akbar chilled his drinks with saltpetre, a gunpowder ingredient.
- North Indians made ice on nights that never froze, in shallow clay pans that radiated their heat to the clear sky: this video's physics run backwards.
- The court was playing cards beside the real lake below Fatehpur Sikri when its dam burst (1582 or 1584).
- After Birbal died in 1586, people kept reporting him alive, and Akbar sent an officer to check.
