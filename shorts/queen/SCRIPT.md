# "The Queen Had a Moustache": script v3.1 (2026-11-23, fact-checked; APPROVED and VOICED by the user)
**Voice:** LOCKED, see voice/voice.LOCKED.md (74.33 s). The user added a COUGH between "and" and "Sita." in line 14: a sound, no caption. On screen the audience coughs in shock; the actor never does.
5th Ink Frames short. Folder and engine name: `queen`.
Written to the skill formula (STYLE_BIBLE "Script formula" + "Hook / gotcha mechanics", study/ricks/STUDY.md) with the India signal in the hook.
Chain test: every line joins the one before it with *but*, *so* or *because* (the user's note of 2026-11-19).
246 words, about 74 s at our post-PSOLA pace (3.33 w/s). The cap is 75 s.
Facts: research/FACTCHECK.md (short-research), plus the main thread's own reading of the article texts for the hook, the gotcha and the explanation.

## What this is, honestly
- **History, told from secondary sources.** The story comes from Bapu Watve's biography of Phalke (2012), Phalke's own interview in Kesari (19 Aug 1913) and film histories (Dwyer 2006, Majumdar 2009). We read them as quoted in reference articles, not the books themselves.
- **The film:** Raja Harishchandra, made in 1912 at Phalke's bungalow in Dadar, Bombay, and at Vangani village. It opened on 3 May 1913 at the Coronation Cinema, Girgaon, and ran 23 days, a long run for the time.
- **"India's first feature film"** is the Government of India's position and the usual one. A few historians give that place to Shree Pundalik (1912), a filmed stage play shot by a British cameraman and processed in London. Expect that comment.
- **The cook:** Krishna Hari, known as Anna Salunke, born about 1897, so he was about fifteen. Sources say "cook" or "waiter"; pay ten rupees a month, raised to fifteen.
- **The moustache:** male actors playing women, Salunke among them, would not shave, because shaving it was a rite performed after the death of one's father. Phalke had to persuade the actors and their fathers.
- **The double role:** in Lanka Dahan (1917) Salunke played both Rama and Sita, and is credited with Indian cinema's first double role (Majumdar 2009). No source says the two shared a shot, so we never show them in one film frame.
- **The first actresses** came the same year: Durgabai Kamat and her daughter Kamlabai Gokhale in Phalke's next film, Mohini Bhasmasur (November 1913).

## Script v3.1 (canonical text, used for captions)
<!-- S:BEGIN -->
1. India's first film heroine had to shave off his moustache.
2. Bombay, 1912. Dadasaheb Phalke is shooting India's first feature film.
3. He's got a camera. He's got a king. Now he needs a queen.
4. But back then, no respectable family lets a woman act.
5. So he asks Bombay's dancing girls. Even they refuse. He's told: pay a fortune... or marry her.
6. Phalke is already married.
7. Stuck, he stops at a restaurant for tea.
8. But he doesn't even touch it. He's staring at the cook. Slim. Delicate hands. Found my queen.
9. The cook says yes, for five extra rupees a month. But he won't shave.
10. Because back then, a son shaved his moustache to mourn his father.
11. And his father is very much alive. Shave? Over my dead body.
12. So Phalke sits down and wins the father over.
13. Off comes the moustache. The camera rolls. And in 1913, the film is a hit.
14. Then something weird happens. Four years later, Phalke films a Ramayana story, and the same cook plays Rama... and Sita.
15. Wait, what?
16. Indian cinema's first double role: a husband and his wife. One man.
17. You see, films were silent, so no voice gave him away. And on India's stage, men had always played the women.
18. Ever been to a boys' school annual day? Somebody's son always plays the queen, and by scene two, nobody's laughing.
19. So next time you stop for chai, take a good look at the cook. He might be India's next heroine.
<!-- S:END -->

## ElevenLabs version (paste this; same words + 6 tags; years spelled out)
[playful] India's first film heroine had to shave off his moustache.
Bombay, nineteen-twelve. Dadasaheb Phalke is shooting India's first feature film.
He's got a camera. He's got a king. Now he needs a queen.
But back then, no respectable family lets a woman act.
So he asks Bombay's dancing girls. Even they refuse. He's told: pay a fortune... or marry her.
[sighing] Phalke is already married.
Stuck, he stops at a restaurant for tea.
But he doesn't even touch it. He's staring at the cook. Slim. Delicate hands. [softly] Found my queen.
The cook says yes, for five extra rupees a month. But he won't shave.
Because back then, a son shaved his moustache to mourn his father.
And his father is very much alive. [angry] Shave? Over my dead body.
So Phalke sits down and wins the father over.
Off comes the moustache. The camera rolls. And in nineteen-thirteen, the film is a hit.
Then something weird happens. Four years later, Phalke films a Ramayana story, and the same cook plays Rama... and Sita.
[pause] Wait, what?
Indian cinema's first double role: a husband and his wife. One man.
You see, films were silent, so no voice gave him away. And on India's stage, men had always played the women.
Ever been to a boys' school annual day? Somebody's son always plays the queen, and by scene two, nobody's laughing.
[chuckling] So next time you stop for chai, take a good look at the cook. He might be India's next heroine.

**Pronunciation, if ElevenLabs stumbles (that take only):** Dadasaheb "Daa-daa-saa-heb"; Phalke "Faal-kay"; Ramayana "Raa-maa-yun"; Sita "See-taa".
**After recording:** voice_trim.py, then voice_psola.py --tempo 1.10, then transcribe.py for words.json (the approved recipe).

## Chain test
| line | joins the one before with |
|---|---|
| 1 → 2-3 | the hook, then the need: "he needs a queen" |
| 3 → 4 | **but** no family lets a woman act |
| 4 → 5 | **so** he asks the dancing girls; even they refuse (a fortune or marriage) |
| 5 → 6-7 | he is married, **so**, stuck, he stops for tea |
| 7 → 8 | **but** he never drinks it: the cook |
| 8 → 9 | the cook says yes, **but** he won't shave |
| 9 → 10-11 | **because** of the mourning custom, and his father is alive |
| 11 → 12 | **so** Phalke wins the father over |
| 12 → 13 | the moustache comes off, the camera rolls, the film is a hit |
| 13 → 14-16 | **then** the same cook plays Rama and Sita (Wait, what?) |
| 16 → 17-18 | **you see**, why audiences accepted it: silent film and the stage; the school annual day |
| 18 → 19 | **so** the chai callback; ends on the hook's word, "heroine" |

## Formula map
| formula step | line |
|---|---|
| Hook: one weird act, "India" in it, the "his" gotcha | 1 |
| Setting, India again (Bombay, India's first feature film) | 2-3 |
| The world says no; a real joke (a fortune or marriage; "already married") | 4-6 |
| Calm hero: "doesn't even touch it" + three-word line | 7-8 |
| Doubter with authority + in-character line: the father, "Over my dead body" (a pun on the real custom) | 10-11 |
| "Something weird happens" + the time step (four years later) | 14 |
| **Wait, what?**: one man as Rama AND Sita | 15-16 |
| "You see," + everyday analogy (the boys' school annual day) | 17-18 |
| Payoff: an everyday-India callback (chai), ends on "heroine" | 19 |

## Facts (line by line)
| line | claim | source | status |
|---|---|---|---|
| 1 | The female lead of India's first feature film was a man, Anna Salunke, as Queen Taramati | Scroll (2017); The Quint (2018); cast list via Watve | OK. One 1962 source names Pandurang Sane for a female part; surviving footage may be from the 1917 remake |
| 1, 9 | He would not shave his moustache | Phalke's interview, Kesari, 19 Aug 1913, and Watve 2012 p.42, as cited in the reference article (read by the main thread) | OK, second-hand |
| 2 | Shot in 1912 in Bombay; India's first feature film | Watve; Government of India position | OK. Rival claim: Shree Pundalik (1912) |
| 4 | No woman would act in it | Upperstall (Bali 2015); Open (2013) | OK |
| 5 | "Dancing girls" refused | reference article on Salunke: "even prostitutes and dancing girls refused" | OK. Most sources say "prostitutes"; we use the gentler of the two words in the source |
| 5 | "Pay a fortune... or marry her" | "He was asked either to pay a high salary or to marry the woman" (Watve 2012 p.39, as cited) | OK. The source does not say who asked, so the script says "He's told" |
| 6 | Phalke was married | married Saraswatibai in 1902 | OK. She also refused to act for him (1962 source) |
| 7 | He was having tea at a restaurant on Grant Road | Watve 2012 p.39, as cited (read by the main thread) | OK, second-hand |
| 8 | A cook, slim, slender hands | Upperstall: "a cook, with slender features and hands" | OK. Some sources say waiter |
| 9 | Five extra rupees a month | ten rupees raised to fifteen (Dwyer 2006 p.23 and others, as cited) | OK, second-hand |
| 10 | Shaving the moustache was a rite after one's father's death | Kesari 1913; Parkes, Laungani and Young, Death and Bereavement Across Cultures (2015) pp.66-67, as cited | OK, second-hand |
| 11-12 | His father was alive; Phalke won him over | "Phalke persuaded the actors and their fathers to have the moustaches shaved" (Watve p.42, as cited) | OK. The source speaks of the actors as a group, Salunke named among them |
| 13 | A hit in 1913 | opened 3 May 1913; house-full first week, extended; 23 days in all | OK. One account says the first two or three days were slow |
| 14 | 1917; Salunke played Rama and Sita in Lanka Dahan | reference article citing the Dadasaheb Phalke Academy; first shown 17 Sep 1917 in Poona | OK |
| 16 | Credited as Indian cinema's first double role | Neepa Majumdar, Wanted Cultured Ladies Only! (2009) p.224, as cited | OK, second-hand |
| 17 | Films were silent | standard | OK |
| 17 | Men played the women's roles on the Indian stage | Tribune (Chowdhry 2024): "an established convention in most pre-modern traditions of theatre and dance in South Asia"; Parsi, Gujarati and Marathi theatres | OK |
| 11, 8 | Invented lines | "Shave? Over my dead body"; "Found my queen" | ours, marked as dramatisation in UPLOAD.md |

## Kept out of the script (for UPLOAD.md and comment replies)
- By 1917 Salunke had grown muscular, and the audience could see his biceps as Sita (cited to Majumdar 2009). Left out: we make no joke about Sita.
- When Rama appeared on screen in Bombay, viewers took off their shoes (Ghosh 2011, as cited).
- Phalke's wife mixed the developing chemicals, held white bed sheets as light reflectors for hours and cooked for a unit of 60-70 people (Live History India, 2018).
- Villagers at Vangani were frightened by a troupe in costume carrying swords and spears.
- The first actresses: Durgabai Kamat and Kamlabai Gokhale, November 1913.

## Sensitive points
- Rama and Sita: shown only as a 1917 film on a screen, with respect. No joke rests on them.
- The women of line 5: light, dignified, no sneer; they set the terms.
- The custom of line 10: no religious word in the script; no funeral in the picture.
- Salunke: the sources' word "effeminate" is not used; the script says "slim, delicate hands". Nothing is implied about him beyond the job.
