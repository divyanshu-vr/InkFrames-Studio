---
name: series-script
description: Write the script for an Ink Frames multi-part short (part 1 ends on a cliffhanger, part 2 is posted later) about Indian history, including grave subjects such as terrorist attacks, massacres and disasters. Uses a light four-step story loop (stakes, big question, head fake, re-hook) on top of the house script rules. Use when the user asks for a script in parts, a series, "part 2", a cliffhanger, the story loop or dopamine loop, or any script about an attack or tragedy. Script only; voice and picture belong to the production skill.
---

# Series script

One true Indian story, told in two parts. Each part is worth watching alone, and part 1 leaves one real question that part 2 answers.

The main thread writes the script. `short-research` gathers the facts. Nothing goes to voice before the user approves every part.

Read first:
- `.claude/skills/cartoon-3d-short/references/STYLE_BIBLE.md`, "Script formula" and "Hook / gotcha mechanics": the house voice.
- [references/EXAMPLE_sweet_basket.md](references/EXAMPLE_sweet_basket.md): a two-parter with its tables. It shows the method only; the user is not making that story, so do not pitch it.

Where this skill and the house formula disagree, this skill wins.

## 1. Pick the tone first

| Tone | Use it for | Voice |
|---|---|---|
| **LIGHT** | escapes, tricks, inventions, odd facts | the house voice: jokes, "Wait, what?", "You see," + an everyday analogy |
| **GRAVE** | people were killed or abused, at any date; or the victims' families are alive | plain, calm, exact; section 6 applies in full |

If unsure, it is GRAVE. The tone is the same in every part.

## 2. Can this story be split?

Answer all four in one line each. If any answer is no, tell the user and write a single short instead.

1. **Is there a real break?** A moment where one problem ends and a new one begins *because of it*.
2. **Does part 1 pay off alone?** It answers the question its own hook asked. A viewer who never sees part 2 must not feel cheated.
3. **Is part 2 at least as strong?** It has its own hook, its own turn, and the best fact or image of the series.
4. **Is the answer to the cliffhanger true, sourced and surprising?** If the answer is "nothing much", there is no cliffhanger.

Two parts is the default. Use three only if there are two real breaks. Never stretch one short into two.

## 3. The loop, used lightly

| Step | What it does | In our stories |
|---|---|---|
| **Stakes** | makes them care | one person to root for, what they can lose, and why it must happen now |
| **Big question** | makes them curious | enough context that the viewer asks it themselves; the narrator rarely says it aloud |
| **Head fake** | breaks the prediction | the facts lead them to expect A; what really happened is B |
| **Re-hook** | opens the next question | the answer itself causes the next problem |

Budget per part:
- **One main question**, opened by line 2.
- **At most two small questions** inside it.
- **One head fake.** It is the part's "Wait, what?" moment.
- **At most one planted object**: something shown early that matters later (a bracelet, a key, a phone call).

The story comes first. If a loop step makes a line feel forced, delete the step. These still hold:
- **Chain test:** every line joins the one before it with *but*, *so* or *because*. A re-hook that needs "meanwhile, somewhere else" is a different story.
- **The narrator never lies.** A head fake may show what people saw or believed at the time ("the guards see him in bed"). It may not state something false as fact.
- **No empty teasing:** never "you won't believe", "wait till the end", "what happened next will shock you".

## 4. Shape of each part

60-75 s and about 200-247 words per part, at 3.33 words/s after the voice speed-up.

**Part 1**
1. Hook: one weird or striking act, 6-12 words, with "India" or "Indian" in it. It must not give away the ending of part 1 or the answer to the cliffhanger.
2. Setting and stakes.
3. Escalation, where the viewer starts to expect A.
4. Head fake: B.
5. Payoff of part 1's own question.
6. Cliffhanger: the payoff causes a new problem. One or two lines.

**Part 2 (and any later part)**
1. A new hook that works for someone who never saw part 1. Not "Last time...".
2. Recap in one line of at most 15 words, told as part of the story.
3. Straight into the cliffhanger's problem. Answer it by the middle, not in the last line.
4. A second turn that is bigger than part 1's.
5. The final payoff closes every open question and calls back to part 1's hook.

**Ending line of part 1**
- LIGHT: the cliffhanger question, then at most three words, such as "Part two's next." Say a day only if the user has given one.
- GRAVE: the last fact, then silence. "Part 2" appears on screen only.
- Follow requests go on the end card and in the pinned comment, not in the voice.

### Cliffhangers that work
| Type | Shape |
|---|---|
| Impossible sight | he has escaped, yet someone is lying in his bed |
| The trap closes | the plan worked, and that is exactly what puts the next person in danger |
| Survival | a person we have come to know is in real danger, and we do not yet know if they live |
| The decision | one person must choose, and both choices cost something |
| The missing piece | the evidence says one thing, and one detail does not fit |
| The reversal of roles | the person who laughed now needs help |

Cut on the new problem, not in the middle of an action. Stopping mid-sentence feels like a trick.

## 5. Facts

- Fact-check **all parts before the user sees part 1 as final**. A fact that dies in part 2 can kill the cliffhanger in part 1.
- Send the claims to `short-research`. The main thread opens the source itself for the hook, the head fake, the cliffhanger and its answer.
- Every line has a row in the fact table: claim, source, status.
- If the sources disagree, the script says so ("some accounts say") or leaves the claim out.
- At most three named people per part.

## 6. GRAVE rules

These stories are close to people's hearts. The viewer should finish knowing and caring more, not feeling used.

**Before writing**, give the user a half-page topic note and wait for a yes:
- what happened, and whose story we tell. Choose someone who acted: a rescuer, a survivor, a witness, an investigator;
- the best sources: court judgment, inquiry report, official record, the person's own published words;
- what is disputed or still in court;
- who is alive and could be hurt by this;
- what we will leave out.

**In the script**
- No jokes, puns, sarcasm, "Wait, what?" or playful analogies. The head fake becomes a real wrong belief people held at the time.
- **No invented dialogue or thoughts** for real people. Use documented words only, with the source in the table. This is stricter than the LIGHT rule.
- **A real victim's survival can be the cliffhanger** (the user's decision, 2026-12-30). The danger must be real and sourced at that moment, and part 2 gives the true answer plainly, whichever way it went.
- Tell it from the side of the people who were attacked or who helped. Name an attacker only if the story cannot be followed without it. No backstory that makes them impressive, no slogans, no manifesto.
- No details that would help someone repeat it: how weapons were made or carried in, how security was beaten.
- Say who was found responsible and by whom ("the court found..."). Never blame a religion, a community or a nation's people. If a case is open, say "accused".
- Death tolls: give the source and date, and "at least" if counts differ.
- Do not describe wounds or bodies. One concrete human detail does more.
- The last line belongs to the people, not to a twist: what they did, what changed, how they are remembered.

**Hook, wrong and right** (illustrations of tone only; NOT fact-checked, do not reuse as facts)
| Wrong | Why | Right |
|---|---|---|
| "This Mumbai hotel hid a deadly secret." | sells the horror | "An Indian constable, armed with a stick, walked up to a loaded rifle." |
| "You won't believe who made it out alive..." | empty teasing about a death | "An Indian railway announcer had a microphone, and a station full of people to move." |

**For the hand-off:** note that the upload needs a check of YouTube's current rules on sensitive events, violent extremism and age limits, and on labelling realistic altered or AI-made scenes of real events. Post no such film on the event's anniversary unless the user chooses it.

## 7. Steps and files

Each part is its own film, with its own folder: `shorts/<name>1/`, `shorts/<name>2/`.

1. **Topic note** (GRAVE only). Wait for a yes.
2. **Series map** in `shorts/<name>1/SERIES.md`, before any script line: the four answers from section 2, then this table. Show it to the user.

   | | Part 1 | Part 2 |
   |---|---|---|
   | Main question | | |
   | Who we root for, what they can lose, why now | | |
   | Viewer expects A | | |
   | What happens, B | | |
   | Payoff | | |
   | Question left open | exactly one | none |

3. **Facts** for all parts: `research/FACTCHECK.md` in part 1's folder.
4. **Scripts** for all parts, each in its folder as `SCRIPT.md`: the numbered script between `<!-- S:BEGIN -->` and `<!-- S:END -->`, the ElevenLabs version, the loop table, the chain test, the fact table and the sensitive points. For GRAVE, use at most two voice tags, and only calm ones.
5. **Check** (section 8), then show the user all the parts together.
6. **Approval**, then voice. Finish part 2 before part 1 is posted, so the promise is always kept.

**Loop table**, one row per question:

| Question in the viewer's head | Opens at line | Closes at line |
|---|---|---|

## 8. Check before showing the user

Do this once, fix what fails, and report anything that still falls short.

- Word count, without line numbers: `sed -n '/S:BEGIN/,/S:END/p' SCRIPT.md | grep -v 'S:' | sed -E 's/^[0-9]+\. //' | wc -w`
- "India" or "Indian" is in line 1 of every part.
- The main question is open by line 2.
- No stretch of about 50 words (15 s) passes without a question opening, closing or turning.
- Part 1 closes its main question and leaves exactly one open. The last part leaves none.
- The hook of part 1 does not spoil its ending or part 2.
- Part 2 makes sense read alone.
- The chain test passes on every line, including the last line of part 1 to the problem in part 2.
- Every line has a fact row. Invented dialogue is marked (LIGHT) or absent (GRAVE).
- Read it aloud as one of the people in it, or their family. If any line would feel cheap to them, rewrite it.

The budgets and the 50-word limit are starting points, not measured rules. After each series is posted, compare where viewers leave with the loop table and correct them here.
