# Visual spec: "Birbal's khichdi" at Akbar's Fatehpur Sikri, c. 1580 (visual research, 2026-11-13)
**Refs:** `shorts/birbal/refs/<topic>/`, each with SOURCES.md (file, URL, licence, what it shows, date) and `_sheet.jpg` (contact sheet). 85 files.
- **Topics:** fatehpur_sikri (19), akbar (10), birbal (5), costume (9), cooking (11), night_lake (11), winter_court (4), modern_callback (6), india_signal (10).
- `*_copyright` = copyrighted image, look only. `*_AVOID_LOOKALIKE` = kept as a warning. CC BY-NC files say so in the name; treat every photo as look-only anyway.
- **Tags:** **D** = documented, with the source named. **R** = our reconstruction. **L** = evidence later than the scene (the date is given). "Unverified" = I believe it but did not read the source today.
- **Colours:** "measured" hexes were sampled from the refs with k-means (`tools/palette.py`; aged paper and varnish push paintings toward yellow-brown). "Toon" hexes are pushed toward the channel's saturated toy look. Skin and ink follow the skill standard (cream bean heads, plum ink #241726).
- **Works with:** `research/FACTCHECK.md` (tale variants, history, physics, sensitivity) and `VISUAL_PLAN.md` v2 (the five masters TALL, TALK, BANK, NIGHT, COURT). This file refines sets, props, costume and palettes for those masters. Where I disagree with the plan it says **Plan note**.
- **Tools:** `shorts/birbal/tools/`: `commons_search.py`, `museum_search.py` (candidate sheets), `pick_file.py` + `picks_*.txt` (what was chosen and why), `fetch_refs.py` (download + SOURCES.md), `make_sheets.py`, `palette.py` + `palette_jobs_*.txt` (the measurements below), `patch_manifest.py`.

## Top 5 visual ideas (ranked; details in the sections below)
1. **Hang the pot the Indian way: a rope sling on a lashed bamboo tripod.** Three bamboos tied at the top with rope, the pot hanging in a knotted jute sling (chhinka / sikhar, `ck_13`): the same sling every Indian knows from the dahi-handi. A thread of smoke climbs from the twig fire and gives up halfway. Old kitchen soot on the pot's belly, never any steam. It makes the tall master read as Indian before a face is seen.
2. **Make the far shore the real lake side of Sikri.** Monserrate saw a lake "two miles long and half a mile wide" below the town in 1580-82. On that side stood the Hathi Pol, the gate with two stone elephants; Akbar's own painters show a Sikri gate with two elephants whose raised trunks entwine over the arch (`co_04`). Below it, at the water's edge, stood the tusk-studded Hiran Minar (`fs_18`, `fs_20`). Put both on the NIGHT ridge under the lamp window. Paint the night as Mughal painters did: teal-black sky, readable figures, one warm source (`nl_07` Payag; `ak_05`).
3. **Let the light be the clock in court.** One locked COURT frame, three light states: a cool low shaft from the east, a steep white shaft at noon, a long orange shaft from the west. At sunset attendants carry in candles on tall stands: the Ain-i-Akbari says twelve were brought to Akbar every evening. The messenger salutes with the kornish (right palm to forehead, head bent), more winded each time. Braziers are low trays of coals on the floor (`wc_01`), not urns.
4. **India in two seconds, with period licence.** A peacock on the roofline (there is one on the palace roof in the Akbarnama's 1577 court scene, `ak_02`, and two in `is_09`), green parakeets on red sandstone (`is_08`), pigeons wheeling over the palace (Akbar kept and flew pigeons), a neem, a charpai, a tulsi pedestal. All sit in the tall master without adding a move. Use a mango-leaf door string, not marigolds (see 0.9).
5. **The loop: the pot is still up there as the builder's black pot.** Indian building sites hang a black clay pot with a painted face on the unfinished frame against the evil eye (nazar-battu). Dissolve Birbal's pot into that pot, the three bamboos into scaffolding with the same rope lashing (`mc_01`), and stand a "WORK IN PROGRESS / INCONVENIENCE REGRETTED" board in the dust (`mc_07`). R: a living folk custom, shown neutrally. No ref photo saved for the pot itself: see open questions.

---

## 0. Story facts that change the pictures
FACTCHECK.md covers the tale and the history. These are the points that change what we draw.

**0.1 Nothing in the plot is history; everything in the world can be.** The tale is in print from 1928 (FACTCHECK §2). So the pictures should be exact about 1580 and loose about the plot. Never caption a picture as a real event.

**0.2 Date and place.** Fatehpur Sikri was the capital from about 1571 to 1585; Birbal died in February 1586 (D, FACTCHECK §3). The safest year for our skyline is **c. 1580**:
- Buland Darwaza was added about 1576-77 (D, Wikipedia "Fatehpur Sikri"; other sources give 1573-75 or cite its 1601 inscription). Before 1577, leave it out. In any year keep it far and small (`fs_21`).
- Ibadat Khana 1575, Anup Talao 1576, the lake dams about 1579 (D, FACTCHECK §4).
- The palace sits on a ridge about 3 km long and about 40 m high, walled on three sides, with the lake on the fourth (D, Wikipedia). The city is about 37 km west of Agra.

**0.3 What did not exist yet.**
- Taj Mahal (1632-53), Delhi's Red Fort (1639-48), white marble with inlaid flowers, bulbous marble domes, baluster columns, curved "bangla" roofs, rows of cusped arches: all Shah Jahan, two generations late.
- Sikri's palace buildings are **post-and-lintel**: square pillars, stacked brackets, flat stone roofs, deep sloping eaves (chhajja), small domed kiosks (chhatri) on the corners (`fs_01`, `fs_04`, `fs_08`, `fs_09`). Pointed arches belong to the mosque and gates. Domes are low and plastered white (`fs_10`).
- The one white marble building, Salim Chishti's tomb, got its marble casing and screens later (unverified: commonly dated to about 1606). Keep marble out of frame. Use its jali *pattern* in red stone (`fs_16`, `wc_04`).

**0.4 Akbar.** D, Monserrate (at Sikri 1580-82) and Jahangir, quoted in FACTCHECK §3.2: moustache and **no beard**; uncut hair gathered into a turban; broad shoulders; head carried tilted to his right; a mole by the left nostril; silk with gold embroidery; a knee-length coat; ankle boots; pearls. In 1580 he was 38.
- Monserrate on his seat: "He generally sits, with crossed legs, upon a couch covered with scarlet rugs" (D, Hoyland translation, via franpritchett.com). So: a low throne-couch, not a chair.
- Paintings made in his last years show the same: a low hexagonal or square gold throne-platform with a big round bolster, under a red or orange cloth canopy on four poles (`ak_06`, `ak_09`, `ak_05`).
- The haloed, white-robed old Akbar (`ak_10`, c. 1630) is a memorial image. Use it for the face shape only. No halo.

**0.5 Birbal.** Born 1528, so he was **14 years older than Akbar**: about 52 in 1580 (D, FACTCHECK §3.1). Popular art makes him the younger, plumper man.
- **I found no portrait made in his lifetime.** What exists is late:
  - British Library Add.Or.4429, "Rajah Beer Bur", 1800-1825 (not downloaded: the BL image site did not answer).
  - The Wikipedia infobox picture, dated 1800-1885 (`bb_01`): moustache, small flat turban, salmon jama over a yellow pleated skirt, pearls. No tilak.
  - V&A IS.26-1990, by Nandalal of Jaipur, c. 1890 (`bb_02`): a short grey **beard**, white tunic, mauve trousers, a sword. No tilak.
  - Free Library of Philadelphia, Lewis M 271 and Lewis M 467 (the second shows him seated with bow and arrow): undated in the catalogue page I could read; the image server kept timing out. Open question.
- So the tilak, the big red turban and the dhoti (`bb_04`, `bb_05`, `bb_06`) are 20th-century convention. They are what the audience expects, not evidence.
- What a Hindu-born courtier of Akbar really wore at court is shown by the portrait of Tansen, c. 1585-90 (`co_01`, D): a long white muslin jama, a long white shawl over both shoulders, a small flat turban, a bead necklace, a moustache.
- **Recommendation (agrees with the plan):** small turban, plain cream jama, thick shawl, moustache with some grey, no tilak. If the user wants a tilak for recognition, make it one small red dot. Never the U-shaped or three-line marks: those name a sect.

**0.6 The court stands.** In every Akbar-period court picture the courtiers stand in rows with hands crossed at the waist or resting on a staff; only the emperor sits (`ak_02`, `ak_06`, `ak_07`, `ak_09`). At night debates people sit on the carpet (`ak_05`).
- **Plan note:** the "empty cushion, still dented" is our invention (R). It is a good picture. To keep it honest, make it a small floor bolster at the foot of the throne platform, where a favourite might be allowed to sit. Do not give every courtier a cushion.
- The salutation is the **kornish**: the palm of the right hand on the forehead, head bent (D, Ain-i-Akbari, Book 2, on court salutations; unverified wording). Not a European bow, not a military salute.

**0.7 The lake is real, and it has landmarks.** D, FACTCHECK §4 and Rezavi's "Golabi" essay: a dammed lake north-west of the ridge, "below the town"; on its bank Akbar built "a minar" and a polo ground and held elephant fights there.
- **Hiran Minar:** a round tower studded with stone tusks, with a lantern kiosk on top (`fs_18`). Commonly given as about 21 m high (unverified).
- **Hathi Pol:** the Elephant Gate above the lake. Two stone elephants, about 3.7 m high, flanked it; their heads and trunks are gone today (D, several guides; `fs_19` is the gate now).
  - The Akbarnama page on the building of the city (`co_04`, D, c. 1590-95) shows a gateway with an elephant on a pedestal at each side, trunks raised and **entwined over the arch**. They are painted like living animals: grey, with orange saddle-cloths, bells and leg chains. That this is the Hathi Pol is my reading (open question 9).
  - For the model: grey stone elephants on pedestals, trunks meeting. The cloths can be carved or painted, or left off.
- Many retellings say "the Yamuna". There is no river at Sikri. Lake is right for our setting.
- **No ice, no snow** (FACTCHECK §4). Draw fog instead: it is the true look of a North Indian winter night (`fs_07`, `nl_12`).

**0.8 Light at Akbar's court.** D, Ain-i-Akbari Book 1, A'in 18 "Illuminations" (Blochmann translation, read in summary on franpritchett.com):
- At sunset attendants bring **twelve white candles on gold and silver candlesticks**, and a singer holding a candle sings.
- Torches (mashal) burn inside and outside the palace. The number of lamp wicks follows the moon: more on dark nights, fewer near full moon.
- For the royal camp there was the **akas-diya**: a pole "upwards of forty yards high", held by sixteen ropes, with a big lantern on top to guide people in. That is a lamp on a pole at Akbar's own court. It is described for the camp, so putting one above the palace is R. Optional: it would rhyme with the pot on the pole.
- No kerosene or hurricane lanterns, no lamp chimneys, no matches. Flames are open clay or brass lamps (`nl_11`, `nl_14`), candles (in `ak_05` they stand on the floor under pale bell-shaped shades) and torches.

**0.9 Things that had not reached Akbar's India (or his court).**
- **Tobacco and the hookah:** brought to court about 1604-05 (unverified date; the story of Asad Beg is standard). No hookah in any 1580 frame.
- **Tea** as a drink; **chillies, tomatoes, potatoes, maize** (New World crops).
- **Marigolds** (Tagetes) are also New World plants. I could not confirm them in North India by 1580. Use jasmine strings and a mango-leaf door string in 1580, and save marigolds (`is_07`) for the modern shot.
- Chairs, spectacles, buttons down a coat front, the long sherwani, the big Rajasthani turban with a tail.

**0.10 The prize is small and heavy.** A gold mohur weighed about 10.9 g (D, coin catalogues via CoinWeek and Mintage World). A thousand weigh about **11 kg** and would fill about one litre: a casket the size of a brick, or a cloth purse on a tray.
- **Plan note:** a waist-high platform with a small, clearly heavy casket on it is both true and funnier than a pirate chest.
- Mohurs of these years were **round and square** (`ak_13` round, Agra 1573-74; `ak_12` square, 1578-80). Square ones were new in about 1577-80 (D).
- Their legends are the Islamic creed and the caliphs' names. **Never copy or imitate the writing.** See 3.5.

**0.11 Khichdi.** The Ain's recipe is equal weights of rice, split dal and ghee (D, FACTCHECK §6). So the real thing is rich and golden (`ck_09`), with no red chilli, tomato or potato. Raw ingredients as props: rice and moong dal in coiled baskets (`ck_06`), a ghee pot, a lump of rock salt.

**0.12 Bamboo scaffolding is the modern half of the joke.** Akbar's own building site, as his painters drew it, used plank ramps, baskets and a hoisting wheel (`ak_04`, `co_04`, D). The lashed bamboo lattice belongs to the "today" shot (`mc_01`-`mc_03`).
- One thing has not changed in 430 years: in `co_04` women carry pans of mortar on their heads up the ramp, exactly as on an Indian site today. A woman with a head-load crossing the last shot would be a true echo.
- The same page has a bare winter tree behind the wall: licence for a leafless tree in our winter frames.

**0.13 Who the messenger is.** Akbar's infantry included the Mewras, "natives of Mewat, famous as runners" (Ain-i-Akbari Book 2, on the infantry; **from memory, unverified today**). If it checks out, our messenger is a runner, not a palace guard: lighter dress, no armour.

---

## 1. India signals for the first 2.5 s (ranked)
1. **Red sandstone kiosks on the skyline** over the courtyard wall: the stepped Panch Mahal (`fs_08`, the most recognisable Sikri outline) and the four corner kiosks of the Diwan-i-Khas (`fs_01`). Hazy rose silhouettes in the morning (`fs_22` for the outline).
2. **A peacock on the wall** in profile, train hanging over the edge (`is_01`). Period licence: `ak_02`, `is_09`, and a night version in `is_02`.
3. **The pot in a rope sling** on bamboo (`ck_13`). See 3.1.
4. **A squatting man in a shawl and small turban fanning a twig fire.** The heel-squat itself reads as South Asian (`co_09`, `ck_05`).
5. **Green parakeets on red stone** (`is_08`): the strongest free colour contrast in the set.
6. **Charpai, lota, neem, tulsi pedestal** (`is_04`, `is_05`, `is_11`, `is_12`). Strong for Indian viewers, weak alone for others.
7. **Pigeons wheeling over the palace.** Akbar's pigeon-flying has its own chapter in the Ain (unverified chapter number), and Monserrate mentions the pigeon-cotes (D). Cheap: a flock of dots.
8. **A house crow** on the rim of the pot or the wall (`is_10`: grey neck, not an all-black raven).

**Never in these seconds:** the Taj, a white dome, a tricolour, saffron or green flags, a snake charmer, an elephant in a private courtyard, namaste hands on Akbar.

---

## 2. Sets
All three are built only for the plan's master frames.

### 2a. The courtyard (masters TALL and TALK; morning, blue hour, "today")
**What it is (R):** the paved inner court of a nobleman's house in the palace city. It copies no real building. Its vocabulary comes from the house called Birbal's (`fs_10`, `fs_11`), the Khwabgah (`fs_09`) and the Haram Sara walls (`fs_13`).

**Architecture, rough sizes (R unless tagged):**
- Court floor about 12 m wide by 10 m deep. Paving of pinkish-buff sandstone slabs about 60 x 90 cm with open joints (`fs_01` foreground).
- Back wall 3.2 m high: plain coursed red sandstone with one carved band at 2.2 m, a 60 cm sloping eave on stacked brackets, and a row of small cusped lamp niches about 30 cm wide (`fs_13`).
- Stage left: a verandah three bays wide and 3 m high. Square pillars 30 cm thick, bracket capitals (`fs_04`), flat roof with a low pierced parapet. One door of dark teak with brass bosses.
- One corner kiosk on the roof: four pillars, a deep eave, a low white-plastered dome (`fs_10`, measured dome #EDE9D7). Sikri kiosks are about 2.5-3 m across.
- A neem tree behind the back wall, its branch reaching over the right side (`is_11`).
- **What closes the horizon:** over the wall, the palace on the ridge. Nearest and largest is the Panch Mahal: five open storeys of 84, 56, 20, 12 and 4 columns, about 20 m to the top kiosk (column counts are the usual guide-book figures, unverified). Then the Diwan-i-Khas, a box about 13 m square with four kiosks (size unverified). Flat-roofed ranges join them. Winter haze and thin mist take the base. The lamp window sits in the upper storey of the right-hand pavilion.
- **Sun:** in winter the sun rises in the south-east and stays low. Put the palace to the east of the courtyard: in the morning the skyline is a hazy rose silhouette with a pale sun behind it; at dusk the last light from behind camera paints it orange-red while the courtyard is already in shade. That gives the plan's two looks with no cheating.

**Materials, measured:**
| Surface | Winter-morning haze (`fs_01`) | Clear midday (`fs_10`) | Sunset (`fs_23`) | Toon |
|---|---|---|---|---|
| Red sandstone, lit | #BB7C61 | #EAB28E | #E2AE5D / #CF863A | #D9795A |
| mid | #A2624B | #C98A69 | #96602D | #B5553F |
| shade | #633C30 | #754632 | #6A3919 / #4F230C | #7C3528 |
| recess | #32221E | #2F160D | #341204 | #3E1B17 |
| Paving | #AD8772 | #D8C7AE | | #D9B79C, joints #A9806B |
| Sky | #9EABB7 | #C4E1FB | glow #D2AD8A over grey #70726F (`fs_22`) | see section 5 |
- Carved wall in soft light (`fs_13`): #DCB2A5 / #BC8F82 / #956A62 / #64433C. Sunlit brackets (`fs_04`): #F0A48A / #D66E52 / #A44937 / #622419.
- Akbar's painters drew this stone as salmon-buff: #C5A47B / #A48770 / #866653, with white plaster #D8CAC0 (`ak_01`, `ak_02`). That is licence to keep our stone light and rosy, not brown.
- **Moonlit stone (R, derived from the clear-day values by desaturating and cooling):** lit #40455C, mid #353748, shade #1D1D25, plaster #495678. For phone legibility lift to #5A6088 / #3E4263 / #23263C.

**Dressing props (fill every edge; all R placement, period-safe):**
1. Charpai with a folded quilt and a bolster (`is_04`). The poor man sleeps here at blue hour.
2. Woodpile: a bundle of thin dry sticks tied at the middle (`ck_14`), plus split logs. The cat's seat.
3. A neat stack of dung-cake fuel discs by the wall (unreferenced; the everyday North Indian fuel).
4. Bamboo ladder leaning on the tripod or wall: it explains how the pot got up there.
5. Two spare bamboo poles against the wall (`ck_11`).
6. Brass lota (`is_05`; ours warm brass #C9A043) and a brass tray.
7. Three clay water jars on a wooden stand, one with a clay cup as a lid (`ck_06` for jar shapes).
8. Coiled baskets of rice and yellow split dal, a small ghee pot, a rock-salt lump (`ck_06`, `ck_09`).
9. Grinding stone and roller; a winnowing tray leaning on the wall.
10. A three-stone hearth with yesterday's ash, the proper place to cook, standing unused in the corner (`ck_03`). A quiet joke.
11. Tulsi pedestal: a square masonry stand about 1 m high with a planter top (`is_12`). Background only, never touched, never a gag.
12. Lamp niches in the wall, each with a clay lamp, unlit by day (`nl_14`, `fs_13`).
13. Mango-leaf string over the door (unreferenced, period-safe). No marigolds in 1580.
14. A cloth awning on two poles over the verandah bay, striped red and cream (`ck_02`, `ak_09` for cloth canopies).
15. A low wooden stool, a pair of slippers left at the verandah step.
16. Peacock on the wall (`is_01`), two parakeets on a bracket (`is_08`), the crow, sparrows on the paving.
17. A rope and a bucket by a small stone water trough.
18. Winter: a second shawl drying over the parapet; dew dark on the paving joints; a breath puff from Birbal.

**Light sources:**
- Morning: sun low at stage right-back, behind the skyline; cool bounce from the sky. The twig fire is the only orange.
- Blue hour: the fire from below; two wall-niche lamps as dots; the palace lamp over the wall; first stars. The pot is a dark disc against a violet sky.
- When Akbar arrives (if torch-bearers survive the cut): two torches at frame left, never between camera and faces.

### 2b. The court (master COURT; morning, noon, sunset)
**What it is:** an audience hall of the palace. Two honest choices:
- **Pillared verandah hall (safe, R):** like the Diwan-i-Am pavilion (`fs_05`) or the Khwabgah (`fs_09`) closed with jali screens. Recommended for the plan's side-on frame.
- **The Diwan-i-Khas with its central pillar (premium, `fs_02`, `fs_03`):** a single tall room; a carved pillar opens into 36 serpentine brackets carrying a round platform, with four stone bridges to the corner galleries. Tradition seats Akbar on the platform; scholars doubt it. **Do not seat him up there.** Use the pillar as the huge thing behind his throne: in 9:16 it frames him like a stone tree. It is the most recognisable interior in Mughal architecture and no other channel will have it.

**Build spec (R; sizes are approximate and unverified):**
- Room about 9 m square inside, about 9 m high, with a gallery at about 4.5 m. Walls of red sandstone, carved in bands; a row of niches at head height.
- Pillar: square base 0.9 m, octagonal shaft, bracket capital flaring to a platform about 3 m across at gallery level.
- Throne: a platform about 1.6 m square and 35 cm high, covered with a scarlet rug (D, Monserrate), with a low gilded rail on three sides, a large round bolster behind and two small ones (`ak_06`, `ak_09`). Over it a cloth canopy on four thin poles, red or orange with a gold fringe.
- Floor: stone, with one large carpet in indigo and crimson under the throne and a runner where the courtiers stand (`ak_05`, `ak_09`).
- Openings: a doorway in each wall and pierced jali screens above. Jali pattern: hexagons and six-point stars (`fs_16`, `wc_04`). The shafts come through these.
- Interior colour, measured (`fs_02`, `fs_03`): the stone glows orange-red in bounce light: #E0765B / #C65539 / #A1422D / #762A1A / #340E08. Openings burn out to #EABAA1. Jali in silhouette (`fs_16`, `wc_04`): bars #0D0503, holes #B7AAA7 to #D2D5DB.

**Dressing props:**
1. Two low tray braziers of glowing coals on short feet, one near the courtiers' row, one near the throne (`wc_01`; round versions in the winter-month paintings `wc_02`, `wc_03`).
2. The empty floor bolster in its shaft of light (see 0.6).
3. Fly-whisk bearer behind the throne with a yak-tail whisk or a bound peacock-feather fan (`ak_09`, `ak_06`).
4. Tall candlesticks, unlit until sunset (`ak_05` shows candles under bell-shaped shades on the floor).
5. A scribe's low desk, pen case and paper rolls (blank).
6. Trays with covered dishes and long-necked flasks in the wall niches (`ak_06` background).
7. A staff-bearer at the door with a tall plain staff (`ak_09`, right edge).
8. Shoes left at the edge of the carpet.
9. Shawls: every courtier has one over the shoulders or the head.
10. A sword and shield hung on a pillar hook; spears stacked by the door.
11. A water-clock bowl and a small gong for the time jumps (unverified for Akbar's court; cut if the fact-checker objects).
12. Dust motes in the shafts; breath puffs in the morning state only.
13. Pigeons on the gallery rail.

**Light sources and the three states:**
- Morning: one shaft, low, from screen left (east), cool white; braziers bright; breath shows.
- Noon: shaft steep and short, nearly white; braziers dimmer.
- Sunset: shaft long and orange from screen right (west), climbing the far wall; then the candles come in.
- The shaft should cross the empty bolster in all three states: that is the clock.

### 2c. The lake (masters BANK and NIGHT; dusk, midnight, first light, sunrise)
**What it is (D for the place, R for the staging):** the north-west foot of the ridge. See 0.7.

**Build spec:**
- **Ridge across the water:** a long low scarp, about 40 m high in life. In the tall NIGHT frame give it about 12 % of the frame height. On it, from the right:
  - The pavilion with the lamp window (R): two storeys of pillared verandahs and a kiosk (`fs_09`). The lamp sits in an upper bay.
  - **Hathi Pol:** a plain gate tower with battlements (`fs_19`), and in front of it the two stone elephants, trunks up and touching (`co_04`). About a quarter of the tower's height.
  - A long caravanserai wall with small arches, stepping down the slope (`fs_20`).
  - **Hiran Minar** standing apart near the water: a tapering round tower on an octagonal base, bristling with tusks, with a small lantern kiosk (`fs_18`).
- **Near bank:** pale sand and dried mud, a few stone steps into the water (R), reed clumps, one babul or neem.
- **Water:** flat. Lakes here do not freeze. Ground mist lies on it at night and thickens to fog at dawn (`fs_07`, `nl_12`).
  - Measured water by day, from the palace's own tank (`fs_06`, Anup Talao, clear sky): #34516A / #19354D with warm stone reflections #9F8262. In fog (`fs_07`): #929A90. The Anup Talao itself is an ornamental pool inside the palace court: too small and too near the lamps for this story (FACTCHECK §4).
- Scale check: Monserrate's lake was half a mile wide. A lamp on the far ridge is 600-800 m from the man. That is why it must be drawn as a dot with a halo (plan: 12 px core, 45 px halo).

**Dressing props:**
1. The guards' bonfire: a cone of logs about 60 cm across, flames to a man's waist, sparks, a spare woodpile (`ck_14`), a pan of embers.
2. Spears stuck upright in the sand; round shields leaning on them; a quilt and a water skin.
3. The royal canopy for the dusk scene: red cloth on four poles with a carpet and a bolster (`ak_09`, `ck_01`).
4. The prize: the small casket on a draped stand (3.5).
5. Kettledrums on a stand for the announcement (`co_05`).
6. Torches on poles at the canopy (`co_12`).
7. Reeds and bulrushes in clumps; dry lotus stalks; a half-sunk log.
8. The frog on a stone at the water's edge (`nl_03`).
9. Water birds as dots on the far water at dawn; an egret; a line of cranes high up (`nl_12`).
10. A small plank boat pulled up on the sand (`nl_06` shows boats on a night lake).
11. The poor man's shawl and slippers folded on the top step: what he is not wearing.
12. Footprints leading into the water.
13. Elephant and horse silhouettes with the royal party at dusk (`ak_01`).
14. Stars: a winter sky is dense with them once the moon is small in frame; the moon itself per the plan.
15. The gold thread of the lamp on the water (painted, as the plan says).

**Light sources:**
- Dusk: last sun on the ridge only; the bank in blue shade; torches at the canopy.
- Midnight: full moon high (winter full moons ride high), cool key from above; the bonfire warms a pool of sand about 3 m across and the guards' fronts; the lamp dot; nothing warm reaches the man.
- First light: a rose line behind the ridge; mist rising.
- Sunrise: a low peach sun through fog (`nl_12`).
- **How Mughal painters did night (use it):** the sky goes dark but people stay readable. Akbar's own workshop, c. 1560: flat black ground, blue sky strip, figures in full colour (`nl_01`). Around 1605: blue-grey sky with a moon and stars, candles on the floor (`ak_05`). Payag, c. 1640: real firelight on faces from one small flame (`nl_07`). Black water drawn with pale swirl lines and silver fish (`nl_02`). So our indigo-and-one-warm-dot look is not only a modern grade; it has a Mughal pedigree.

---

## 3. Hero props
### 3.1 The pot
- **Shape:** a round-bellied cooking pot with a short neck, a rolled lip and a shallow dished lid (`ck_04` clay, `ck_05` metal, `ck_02` and `ck_01` in period paintings).
- **Clay or metal?**
  - A clay handi is the popular picture and the word in the Hindi versions ("handi"). In use it goes matt black below and stays terracotta near the rim (`ck_04`).
  - A tinned-copper degchi is what a courtier's kitchen used; it reads silver-white with a copper lip (`ck_05`, measured body #D1C9C1, copper #B36621).
  - **Recommendation:** clay, blackened on the lower two-thirds, terracotta at the neck. Red clay against red sandstone would vanish, but our pot is seen against sky, and the black belly gives the plan's "black disc overhead". It also turns into the builder's black pot in the last shot with no redesign.
- **Size:** real 30-35 cm across; plan scale 0.85 m.
- **Toon colours:** soot #2B2526, soot highlight #4A4244, terracotta neck #B5553F, lid #8C4630, a chalk-white ring of dried overflow at the lip #E9DFD0 (reads as "used pot").
- **Never:** steam, bubbles, a rattling lid. A trickle of condensation is fine at dawn.

### 3.2 The bamboo rig
**Recommended: a tripod of three bamboos (R; the sources say only "a tall bamboo", FACTCHECK §1.1).**
- Poles: three culms about 4.4 m long and 7-9 cm thick (draw 12 cm), nodes every 30-40 cm, straw-yellow with grey weathering. Toon: #D6B56B, nodes #9C7A3F, shade #8E7740.
- Joint: the three crossed about 35 cm below their tips and bound with ten to twelve turns of jute or munj-grass rope, then two or three turns between the poles to tighten. The tips splay above the knot like a crown. This is the same joint as the washerman's drying-line tripods (`co_11`) and every scaffold in `mc_01`.
- Feet: about 1.8 m apart, each set in a ring of three bricks or tied by a rope triangle on the ground so they cannot slide.
- Apex about 4.0 m; the sling hangs 55 cm; the pot's base is at about 3.05 m: ten feet. (Plan scale: twice a standing figure.)
- **The sling (chhinka):** a rope ring under the knot, six cords knotted into a net around the pot's belly, a tail with a tassel (`ck_13`). Plain jute #B08A55, knots #6E5232. Rope is safe near this fire, which is the joke. A chain would also be believable but reads less Indian.
- A bamboo ladder leans against one leg.
- **Why not a single pole with a cross-arm:** it reads as a gallows or a well-sweep, and it cannot stand without stay ropes. If the user wants "one pole" as the sources say, stand one bamboo with three stay ropes pegged to the ground: then it echoes the Ain's sky-lamp pole (0.8).
- **Sacred look-alike to avoid:** a pot on a three-stick tripod set over a small shrine, dripping water, is a real devotional object (`ck_12_..._AVOID_LOOKALIKE`). Keep only fire and ash under our pot: no stone, no flowers, no drip, no red thread on the pot.

### 3.3 The tiny fire
- Three or four finger-thick twigs and two pieces of dung-cake on three small stones, or on bare paving with a scorch ring. Flame no higher than 12-15 cm (`ck_03` for a real small cooking fire).
- A single smoke thread, grey-white #D8D4CC, rising straight in still winter air and fading at about half the height of the rig.
- Colours: core #FFF3C4, body #FFB347, tips #FF7A2A, embers #C8352B, ash #B9B2A8.
- Not a square pit, no ladle of ghee, no offerings: it must not read as a sacred fire.
- Birbal's fan: a spade-shaped hand fan of plaited palm leaf with a bound edge and a short handle (no ref found; R). Straw #D8C58A.

### 3.4 The palace lamp
- In life: a clay or brass oil lamp with a cotton wick, flame 2-3 cm (`nl_11`), standing in a wall niche (`nl_14`, `fs_13`).
- On screen: a dot with a halo in an upper window of the ridge pavilion, flickering slowly, with a short broken reflection on the water. Core #FFE9A8, halo #FFB347 at about 25 %.
- Close insert, if needed: a small cusped niche in red stone, the lamp, a moth.
- Optional variant: a lantern on a tall roped pole above the palace (the akas-diya, 0.8). R for the palace.

### 3.5 The gold: casket and coins
- **Casket:** about 30 x 20 x 18 cm, dark wood with brass straps, a domed or flat hinged lid and a ring handle; two men carry it on a pole because it is heavy (R). A later Mughal painting shows a red chest with brass fittings (`nl_04`, L, c. 1700). Toon: wood #5E3B26, brass #C9A043, red lining #A32B2F.
- Alternative: a red cloth purse tied at the neck on a brass tray under a cloth cover (the usual way money was presented; unverified for this period).
- **Coins:** thick, slightly irregular, hand-struck. Round about 22-25 mm, square about 18-20 mm (`ak_13`, `ak_12`). Mix about one square to four round. Draw them at twice life size.
- **Safe ornament (no writing):** a beaded border; inside it, on round coins a plain raised ring with a four-petal knot in the centre; on square coins a lozenge frame with a dot in each corner. Nothing that looks like lines of letters, no wavy "script" filler.
- Gold: #E8C14A, shade #B8892B, sparkle #FFF1B0.

### 3.6 The bonfire
- A cone of five or six logs and a bed of embers, flames to waist height, sparks rising and dying within a metre.
- Its light must visibly stop: a warm pool on the sand, falling off to nothing well before the water. That is the plan's tile picture.
- Guards sit close with hands out, quilts on their shoulders (`nl_07` for the composition, `mc_06` for the modern echo).

### 3.7 The modern pot and board
- The builder's black pot: a round black clay pot hung by a rope from the scaffolding, a simple fierce face painted in white, sometimes with an old shoe or a lemon-and-chilli string. Draw the pot and the face only. R (folk custom).
- The scaffold: bamboo uprights and ledgers crossed and bound with rope, no clamps, slightly wavy (`mc_01`, `mc_02`); a green net; on an old domed building it looks like `mc_03`. A real bonus: the 2013 photo of Hiran Minar has bamboo scaffolding up its side (`fs_18`), so "bamboo on a Mughal tower" is not even invented.
- The unfinished house: bare concrete columns and a slab with rusty rods sticking up for a floor that never comes (`mc_05`).
- The board: red letters on white, propped on rubble (`mc_07`): "WORK IN PROGRESS" over "INCONVENIENCE REGRETTED". A Hindi line, "कार्य प्रगति पर है", is the phrase on real boards. Real modern words are fine here; the no-writing rule is for the period scenes.

---

## 4. Cast sheets
Faces use the channel's cream skin and plum ink. Identity is costume, headgear, moustache, silhouette and one prop.

**Birbal (about 52).** Silhouette: a small soft cone, squatting on his heels with the shawl over both shoulders; standing, he is a head shorter than Akbar. Headgear: a small, flat, tightly wound turban of Akbar's time, worn low (`co_01`, `ak_02`), in muted madder red so the audience still gets its "red turban". Garment: a plain cream jama to the shin with long narrow sleeves, tied at the side (`co_01`); at home a thick camel-coloured shawl with a narrow border. Bare feet or flat slippers left nearby. Moustache neat, black with grey. No tilak (0.5). Colours: jama #F3EBDD, shawl #C9A36B with border #A8382E, turban #B3392B with a thin gold edge #E0B341. Prop: the palm-leaf fan. Gesture: fanning three slow strokes and feeding one twig, eyes half shut; one raised finger. Refs: `co_01` (dress), `co_09` and `ck_05` (the squat), `bb_01`/`bb_02` (what later painters imagined), `bb_04`-`bb_06` (what the audience expects).

**Emperor Akbar (38).** Silhouette: a wide square top, shoulders broader than his turban, head tilted to his right (D), feet apart in ankle boots (D). Headgear: the small flat Akbari turban, orange-red with gold stripes, a jewelled pin at the front and one upright dark plume (`ak_05`, `ak_06`, `ak_10`; the plume is the plan's mood gag). Garment: a saffron-yellow silk jama with small gold sprigs, knee-length for riding (D, Monserrate; yellow as in `ak_05`), tied on his right; a green sash with gold ends knotted at the front (`ak_05`, `ak_10`); a dagger in the sash; two strings of pearls; in winter a short fur-edged or quilted over-coat or a doubled shawl. Moustache only, thick and drooping. Colours: jama #E8B33A, sprigs #C98A1E, sash #3C7A4E, turban #D4552B, boots #7A3B2A, pearls #F4EFE2. Prop: a fly-whisk bearer in court; outdoors, a short riding crop or nothing. Gesture: fingers drumming on the bolster; the face-scrunching laugh Monserrate describes. Never a beard, a halo, a crown, a sceptre or a chair.

**The messenger (a runner).** Silhouette: a forward-leaning diagonal, coat skirts tucked into the belt, bare shins. Headgear: a tight small turban with a short tail. Garment: knee-length quilted coat in burnt orange (`ak_09`, lower centre; `co_03`), white drawers, a blue sash, a cloth bag on a strap. Colours: #D46D28, #EDE6D8, #3F5F8A. Prop: a plain staff with a brass cap. Gesture: skids to a stop, kornish with the right palm on the forehead, panting; then the plan's stirring mime, slower each time.

**Courtiers (five or six; two are the gloating pair).** All wear the jama with a sash and a shawl; small turbans in different windings; no spectacles. Mix the dress so no group is "the rivals" (FACTCHECK §8). Pastel jamas are right for the period (`ak_02`, measured accents: yellow #C3A875, orange #AA542B, grey-lilac #928985).
- *Gloater A:* tall and thin, plum jama #6A3D6E, pale yellow shawl, a pointed chin-beard; prop: a string of beads he clicks; gesture: a smirk behind the back of his hand.
- *Gloater B:* short and round, lime-yellow jama #C9B040 with a red sash #A8382E, moustache curled up; gesture: silent belly laugh, elbow in A's ribs.
- *The scribe:* old, white-bearded, white jama, a pen case in his sash and a blank roll; gesture: writes down everything, even the stirring mime.
- *The cold one:* a noble in a padded coat with a fur collar, hands over the brazier, a drip on his nose.
- *The Rajput noble:* saffron turban wound flat, moustache, a push-dagger in his sash, a shield on his back (`ak_02`); gesture: strokes his moustache and does not laugh until Akbar does.
- *The whisk-bearer:* a youth behind the throne; yawns wider at each time jump.

**The poor man.** (Brief: "washerman". FACTCHECK §1.4 and the plan say "a poor man": follow them; no laundry bundle, no sacred thread, no cap.) Silhouette: thin and upright; in the water only head and shoulders. Headgear: a small loose wrap of undyed cloth. Garment: a short dhoti tucked above the knee (`nl_02` is a period picture of exactly this figure at dark water; `co_10`, `co_11` for the tuck and the working body, L); a thin cotton shawl he leaves on the steps. Colours: cloth #EDE6D8, shade #BEB5A5; his head wrap pale so the moon picks it out and the lamp stays the only warm thing. Prop: none; his folded shawl and slippers on the bank. Gesture: arms crossed on his chest, chin lifted, eyes fixed on the dot; afterwards both palms open to receive the purse, then pressed to his chest. He is never the butt of a gag.

**Two (or three) lake guards.** Silhouette: round bundles, quilts over padded coats, shawls wrapped over turban and ears (the North Indian winter look, `mc_06`). Garment: knee-length quilted coats in rust and olive, white drawers, slippers (`co_03` for cut; `wc_01` for padded coats, measured red #A2473B, rose #B78A7D). Prop: spears stuck in the sand, small round shields. Gesture: palms to the fire, a toasty grin; one nods off.

**Townsfolk and bearers.** Ordinary men of Akbar's first decades wear a plain knee-length coat or just a dhoti and shoulder cloth, a small turban, bare lower legs (`co_07`, D, c. 1560; workmen in `co_04`). Colours: undyed cotton #EDE6D8, indigo #3F5F8A, madder #A8382E, turmeric #C9A23A. Women at the edge of the crowd: a long gathered skirt, a short bodice and a head-veil (`nl_01`, D, c. 1560); labouring women wear a plain waist-cloth and a head-cloth (`co_04`). No one in the crowd carries a trade or caste marker.

**Torch-bearers (if kept; the review suggests cutting them).** Short tunic, bare calves, turban; a pole torch with a rag head in one hand and a spouted oil can in the other (`co_12`, L). Colours: red tunic #932E26, white drawers. Gesture: holds the torch high and leans away from its sparks.

**Herald / drummer.** A kettledrum man from the palace band (`co_05`, D): orange or green coat, turban, a pair of small kettledrums on a stand or one at his hip, two curved sticks. Colours: #CB7E2B, #924F37, drums copper #B36621 with white skins. Gesture: three strokes, then one hand cupped at his mouth. No scroll, no writing.

**Crow.** A house crow: glossy black face, wings and tail, soft grey neck and breast, heavy bill (`is_10`). Colours: #1E2329, grey #6F757A. It lands on the rim of the cold pot, looks in, looks at Birbal, leaves.

**Frog.** Small, squat, green with darker spots and a pale throat, as Akbar's painters drew one in about 1560 (`nl_03`). Colours: #5E8F3A, spots #3F6A2A, throat #D8D6A8. It sits at the waterline near the man and puffs one breath-cloud.

**The cat (from the plan).** A lean, long-legged street tabby, grey-brown with dark stripes. No ref saved. R.

**Today: the contractor.** Birbal's double: the same squat, the same screen position, the same moustache, a hand fan or a folded newspaper used as one. Checked shirt, grey trousers, sandals, a yellow helmet pushed back, a phone, a glass of tea (tea is right for today). Colours: shirt #3F6FA8 / #F1EDE4, helmet #F2C230. Gesture: one raised finger, "two minutes".

**Today: the customer.** Akbar's double: broad shoulders, head tilted to the right, standing where the emperor stood. The plan makes her a house owner in a sari with a phone; a saffron-yellow sari would echo the emperor's coat. Colours: #E8B33A with a green border #3C7A4E. Gesture: foot tapping, eyebrow up. No brand names, party flags, religious stickers or real company boards anywhere in this shot.

---

## 5. Palettes per scene
Toon swatches, built from the measurements in 2a and the refs named. Orange is reserved for fire, lamp, coins and firelit faces (plan rule).

| Scene | Sky / air | Architecture and ground | Accents | Warm |
|---|---|---|---|---|
| **Winter-morning courtyard** (`fs_01`, `fs_07`) | top #8FA9C4, horizon haze #EBD9CC, mist #E9E3E0, sun disc #FFE9B8 | stone lit #C98068, shade #7A4A45, far skyline #C7A29C to #B58079, paving #C9A995, long shadows #6E4A52 | shawls cream #F3EBDD, neem #909D42 / #5F6C29, parakeet #6FAE3A, peacock neck #1F5FA8 | twig fire #FFB347 only |
| **Court, morning shaft** (`fs_02`, `wc_04`) | shaft #FFF4DC, dust #F6E3C8 | stone #A1422D, deep #4A1A14, floor #8A4A3C, carpet indigo #263A6B and crimson #A32B2F | jamas #C3A875, #6A3D6E, #C9B040, #EDE6D8; canopy #D4472B, gold #E3B03A | brazier coals #FF7A2A / #FFC45A |
| **Court, noon** | shaft #FFFDF0, short and steep | stone lifts to #C65539, shade #762A1A | same, flatter | braziers low #C8552B |
| **Court, sunset** (`fs_23`) | shaft #FF9A3C, long | stone lit #E2AE5D / #CF863A, shade #4F230C | long blue-violet shadows #3B2A4A | candles #FFE9A8, braziers #FF7A2A |
| **Lake, dusk** (`fs_22`) | top #3E4F7A, band #E0A070 at the ridge | ridge in last light #D9795A, its shade #7C3528; bank in shade #5E6A86; water #4C6485 | canopy red #C6402B, torches | coins #E8C14A, torches #FFB347 |
| **Blue-hour courtyard with firelight** | top #2B3A67, low #6A5A8E, first stars #DDE6FF | walls #4A3F66, lit side of faces and bamboo #E9A66B, paving #3B3552, skyline #5A4A70 | pot disc #1E1A22, breath #FFFFFF at 50 % | fire #FFB347, core #FFF3C4; lamp dot over the wall #FFE9A8 |
| **Moonlit lake** (`nl_07`, `ak_05`, `co_12`) | top #0E1630, low #24365E, moon #F4F1E1, moon halo #B9C8E6, stars #DDE6FF | ridge #1B2238, moonlit edges #5A6088, sand #7C86A6, water #101C36, mist #7C8FB0 at 35 % | reeds #0F1A2A, the man's cloth #C9CCDA, silver path #C9D6EA | **one dot:** lamp #FFE9A8, halo #FFB347; bonfire #FF7A2A / #FFD25A / #FFF3C4, its sand pool #8A5A3C |
| **Dawn at the lake** (`nl_12`, `fs_07`) | top #BFC7DA, horizon #F6C9A6, sun #FFE1B0, fog #EADFD6 | ridge #9A7F7B fading to #CDBDB6, water #C9A98C with sun path #F2D2A8, sand #B9A792 | egret white, lilac shadows #8C7FA0 | sun path only; the dead bonfire is grey #8A8580 |
| **Today** (`mc_01`, `mc_02`, `mc_05`) | hazy sky #A9C8E6, horizon #E6DCC8 | cement #A9A39A, shade #6E6A64, raw brick #B5553F, bamboo #C9B079, dust #C8BFB6 | safety net #2E8B57, tarp #2D6FB7, helmet #F2C230, board red #D8342B on #F4F1EA, the black pot #1E1A22 | none, or a tea-stall flame |

**Measured night values, for grading reference** (paintings are aged, so these are browner than their makers meant):
- Akbar's workshop, c. 1560 (`nl_01`): sky strip #6C80A0, black ground #43464A, pavilion red #B34C46. Black water (`nl_02`): #424241 / #4F4F4D, swirl lines #67645F.
- Ibadat Khana night, c. 1605 (`ak_05`): sky #4C677E, moon and dome #BDB4A7.
- Payag, c. 1640 (`nl_07`): sky #47606B to #14191E, ground #3B3938 / #2A292C, firelit cloth and faces #7F746A / #705B49.
- Procession, c. 1740 (`nl_09`): sky #1E222D, fireworks gold #BE9E6C. Procession, 19th c. (`co_12`): sky #525A64 to #252A2C, torch-bearers' red #932E26.
- Lamps across a lake, c. 1760 (`nl_06`): water #5A544B to #9B8676 (aged); moon terrace (`nl_05`): sky #34322D / #4A4635.
- Winter dawn lake, photo (`nl_12`): sky #E5BC9B / #CFAE93, tree line #5F5145, water #A5866A, sun path #D0A775.
- Winter fog, photo (`fs_07`): #F1F7FA / #ABB2BA / #7A8190, far stone #AA8E8D / #856E71, water #929A90, algae #6E795B.
- Lamp-niche wall in sun (`nl_14`): #EB5E38 / #B54031 / #8A2D26. Khichdi (`ck_09`): #BC9C25. Firewood (`ck_14`): #AB8D49 / #775025. Marigold (`is_07`): #F98006 / #D75508.

---

## 6. Avoid list
**Anachronisms**
- Taj Mahal, white marble domes, inlaid marble flowers, baluster columns, curved bangla roofs, rows of cusped arches (0.3).
- A beard on Akbar; a crown, halo, sceptre or chair for him; the Peacock Throne (1635).
- Hookah or pipe, tea, chillies, tomatoes, potatoes, maize; marigolds in 1580 (unconfirmed, so avoid).
- Glass lanterns, matches, spectacles, clocks with dials, printed paper, buttons, the long 19th-century coat, big Rajasthani turbans with tails, British-era palace-guard uniforms (the 1912 mace-bearer look).
- Bamboo scaffolding on Mughal buildings: Akbar's site used ramps and planks.
- Ice, snow or frost on the lake.
- The pachisi board court (dated to the 17th century by many, per Wikipedia) and a caption calling any building "Birbal's house".

**Cliches**
- A pirate chest overflowing with coins; a jewelled goblet in Akbar's hand; snake charmers; elephants indoors; a turban jewel the size of an egg on Birbal.
- A golden "Arabian Nights" palace with onion domes and crescent finials.
- Sitar-and-tabla mickey-mousing is an audio matter, but the same applies: Sikri is sandstone and winter, not a bazaar postcard.

**Religious and cultural care**
- **No writing, real or fake, in the period scenes:** not on coins, scrolls, banners, the casket or walls. Akbar's coin legends are the creed; pseudo-Persian or pseudo-Devanagari squiggles are both wrong and risky.
- The twig fire must not look like a sacred fire, and the rig must not look like the drip-pot over a shrine (`ck_12`).
- The tulsi pedestal is background only. No lamp, mosque, temple, bell or prayer becomes a joke or the lamp of the story. The lamp is a palace lamp.
- No tilak on Birbal (or one small dot at most); no sect marks on anyone; no prayer caps or sacred threads used as identity tags.
- The gloating courtiers are not marked by religion; no "Mulla Do-Piyaza".
- The poor man carries no caste or trade marker and is never humiliated. He is paid in full, in frame.
- Akbar is wrong, then fair. No tyrant poses, no cowardice, no drunkenness.
- All characters share the channel's skin range: do not make the poor man or the guards darker than the court.
- Today: no brand names, political colours or posters, religious flags, real company or municipal names; the black pot is drawn plainly, not mocked.

---

## 7. Open questions for the fact-checker
1. **A lifetime portrait of Birbal:** does one exist? Check the two Free Library of Philadelphia sheets (Lewis M 271, Lewis M 467, on OPenn) for dates, and the British Library's Add.Or.4429. Is any figure in the Akbarnama paintings securely identified as Birbal?
2. **The Mewra runners:** confirm the Ain-i-Akbari passage (Book 2, the chapter on the infantry) and its wording.
3. **Kornish and taslim:** confirm the Ain's description of the court salutations, and that courtiers stood (the paintings say so; a text would be better).
4. **Twelve candles at sunset and the akas-diya:** I read these in a summary of Blochmann's A'in 18, not the page itself. Confirm the wording and that the sky-lamp pole is described for the camp only.
5. **Marigolds:** were Tagetes grown in North India by 1580? And was tobacco truly absent from court until 1604-05?
6. **Buland Darwaza:** which date do we trust (1573-75, 1576-77, or the 1601 inscription)? It decides whether the gate may appear in a 1580 skyline.
7. **Salim Chishti's tomb:** when was the marble casing and the marble jali added?
8. **Sizes:** Diwan-i-Khas (about 13 m square?), the central pillar and platform, Panch Mahal's height and column counts, Hiran Minar (about 21 m?), the Hathi Pol elephants (about 3.7 m?).
9. **Hathi Pol elephants:** the Akbarnama page (V&A IS.2:86-1896, by Tulsi) shows the trunks meeting over the gate. Does the V&A record name the gate, and when and by whom were the statues broken? (Guides blame Aurangzeb's men; do not say so on screen.)
10. **A purse or a casket?** How were 1,000 mohurs actually handed over at Akbar's court (a tied purse of a fixed number on a tray is the later custom)?
11. **Water-clock and gong:** was time struck at Akbar's court by a gong-keeper? If not, drop prop 11 in 2b.
12. **Jama tied left or right:** the Met's catalogue says Akbar ordered the court coat tied on the right; the "Hindus left, Muslims right" rule is widely repeated but I found no scholarly source. Until confirmed, tie every jama the same way and make nothing of it.
13. **The builder's black pot:** is "nazar-battu" the right everyday word across North India, and is the custom common enough in the Hindi belt to read at once? We have no reference photo of one: the user or the build agent should supply one before modelling.
14. **Which direction did the lake lie from the palace windows?** I have placed it north-west below the Hathi Pol and Hiran Minar (Rezavi; Smith). Confirm that an upper window of the palace proper could be seen from the water, or keep the lamp in the gate-side pavilion.
