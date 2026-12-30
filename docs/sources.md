# Sources

Every number used by the simulation and every historical claim in the texts, where it comes from, and what the page really says.
Pages about numbers were opened and read on 2026-12-23, pages about history on 2026-12-24. **Estimate** = chosen by us; there is no direct source for that exact number.

## Galileo: the world

| Value used | Source | What the source says |
|---|---|---|
| Gravity 9.81 m/s² | [NIST, standard acceleration of gravity](https://physics.nist.gov/cgi-bin/cuu/Value?gn) | "9.806 65 m s⁻²" (exact by definition). We round to 9.81. |
| Air density 1.225 kg/m³ | [Wikipedia, International Standard Atmosphere](https://en.wikipedia.org/wiki/International_Standard_Atmosphere) | 1.2250 kg/m³ at sea level, 15 °C, 101 325 Pa. Secondary source. A web search excerpt of a NASA teaching page showed 1.229; that page was not opened. |

## Galileo: the objects

### Cannonball (cast-iron 6-pound shot)
| Value used | Source | What the source says |
|---|---|---|
| 2.722 kg, 88.6 mm | [A. R. Collins, Cannonballs](https://arc.id.au/Cannonballs.html) | Table 1: a 6 lb cast-iron ball has a diameter of 3.49 in, using a density of 0.2682 lb/in³. 6 lb = 2.722 kg, 3.49 in = 88.6 mm. |
| Drag coefficient 0.47 | See "Drag of a ball" | |
| Bounce 0.03 | **Estimate** | A heavy ball digs into soil or paving. No measurement found. |

The choice of a 6-pound shot is ours. We do not claim that Galileo used this size.

### Musket ball (lead)
| Value used | Source | What the source says |
|---|---|---|
| 31.75 g, 17.5 mm | [American Society of Arms Collectors, Colonial Era Firearm Bullet Performance (PDF)](https://americansocietyofarmscollectors.org/wp-content/uploads/2024/07/I-Roundball-Shooting-Phase-1-Report-Revised-3-20-24.pdf) | Cartridges dated 1777: calibre ".69-inch (17.5mm)", average ball weight "490 grains (31.75 grams)". The report adds that the calibre was apparently not formally measured. |
| Drag coefficient 0.47 | See "Drag of a ball" | |
| Bounce 0.05 | **Estimate** | Lead is soft and flattens. No measurement found. |

Cross-check: a lead ball of 0.69 in at 0.4097 lb/in³ ([density from Korns](https://korns.org/gunsmiths/misc-files-1262020/Lead-balls-per-pound-392025.htm)) weighs about 493 grains.
This is an 18th-century ball, not one from Galileo's time.

### Apple
| Value used | Source | What the source says |
|---|---|---|
| 182 g, 76.2 mm | [USDA FoodData Central, food 171688](https://fdc.nal.usda.gov/food-details/171688/nutrients) (read through the USDA data API) | Portion "medium (3" dia)" = 182 g. 3 in = 76.2 mm. |
| Drag coefficient 0.47 | **Estimate** | An apple is treated as a ball. No measurement found. |
| Bounce 0.1 | **Estimate** | After a fall from this height a real apple would burst. No usable measurement found. |

### Basketball (size 7)
| Value used | Source | What the source says |
|---|---|---|
| 600 g, 760 mm around (241.9 mm across) | [FIBA Official Basketball Rules 2026, Equipment (PDF)](https://assets.fiba.basketball/image/upload/documents-corporate-fiba-official-rules-2026-equipment-v1-0.pdf) | Table 1, size 7: circumference 750–770 mm, weight 580–620 g. We use the middle. |
| Drag coefficient 0.24 | [C. Clanet, Sports Ballistics, Annu. Rev. Fluid Mech. 2015 (PDF)](https://yakari.polytechnique.fr/Django-pub/documents/clanet2015rp-1pp.pdf) | Table 1: 24 cm, 650 g, terminal speed 31 m/s measured in a vertical wind tunnel, drag coefficient 0.24. |
| Bounce 0.65 | **Estimate**, lowered from the FIBA value | The FIBA PDF above: dropped from 1,800 mm it must rebound to 1,035–1,085 mm, which gives about 0.77. We lower it because the impact here is about four times faster and our hops have no air drag. |

The drag of a ball drops sharply at high speed. 0.24 belongs to the fast part of the fall; in the slow first second the real value is nearer 0.5,
so the real ball falls slightly later than ours. Real drops support a low value: [de Silva and others, Discovery of Physics from Data](https://arxiv.org/pdf/1906.07906)
dropped two basketballs from a bridge about 35 m high and list top speeds of 24.80 and 25.06 m/s, close to a fall without air. They add that the footage was shaky and the height uncertain.

### Table tennis ball
| Value used | Source | What the source says |
|---|---|---|
| 2.7 g, 40 mm | [Wikipedia, Table tennis](https://en.wikipedia.org/wiki/Table_tennis), citing the ITTF rules | "a sphere having a mass of 2.7 grams" and "a diameter of 40 millimetres". The ITTF rule book itself could not be opened. |
| Drag coefficient 0.36 | Clanet 2015, as above | Table 1: 4.0 cm, 2.50 g, terminal speed 10 m/s, drag coefficient 0.36. Our ball gets 9.8 m/s. |
| Bounce 0.7 | **Estimate**, lowered from the rule value | Same Wikipedia page: dropped from 30.5 cm onto steel it rebounds to 24–26 cm, about 0.9. We lower it because the impact is faster, the ground is not steel, and our hops have no air drag. |

### Feather (flight feather about 25 cm long)
| Value used | Source | What the source says |
|---|---|---|
| 0.5 g | [Jenni and others 2020, Determinants and constraints of feather growth](https://doi.org/10.1371/journal.pone.0231925) (full text read through Europe PMC) | Table 3, longest primary of 27 species: log(feather mass) = −4.222 + 2.895·log(feather length), R² 0.986. With mg and mm (the units the paper uses for mass per length) and base-10 logarithms (our reading), 250 mm gives about 0.52 g. |
| Length 25 cm | **Estimate** | Our choice of a feather. The paper covers 55–571 mm. |
| Frontal area 26 cm² | **Estimate** | Vane about 22 × 3 cm with rounded ends is about 53 cm² seen flat; halved because a falling feather tilts and tumbles. |
| Drag coefficient 1.28 | **Estimate** based on [NASA, Shape Effects on Drag](https://www.nasa.gov/aeronautics/aeronautics-stem/bga/shape-effects-on-drag/) | "A flat plate has Cd = 1.28." We treat the feather as a flat plate. |
| Bounce 0 | **Estimate** | It settles where it lands. |

No measured falling speed of a single feather was found. Ours reaches about 1.5 m/s. A real one sways and spins, and its time differs from drop to drop.

## Drag of a ball
0.47 is used for the cannonball, musket ball and apple.
- [NASA, Shape Effects on Drag](https://www.nasa.gov/aeronautics/aeronautics-stem/bga/shape-effects-on-drag/): a sphere ranges from 0.07 to 0.5 and depends strongly on the Reynolds number (a measure of speed times size).
- [Discovery of Physics from Data](https://arxiv.org/pdf/1906.07906): balls with Reynolds numbers below 10⁵ are expected to have drag coefficients of about 0.5.
- [Wikipedia, Drag coefficient](https://en.wikipedia.org/wiki/Drag_coefficient): lists 0.47 for a rough sphere.

At landing from 45 m our cannonball reaches a Reynolds number of about 1.7 × 10⁵, a little above that limit. It is so heavy that this hardly changes its time.

## What the simulation leaves out
- The buoyancy of air (matters most for the table tennis ball).
- The change of the drag coefficient with speed: one constant per object.
- Wind, spin and tumbling. Air drag during the small bounces after landing.

## Galileo: the history

All pages in this part were opened and read on 2026-12-24. "Primary" = the words of the person themselves, sometimes in translation.

### What Aristotle said
| Claim | Source | What the source says |
|---|---|---|
| "Time in inverse proportion to weight" really is in the text | [Aristotle, On the Heavens, book I, part 6](https://classics.mit.edu/Aristotle/heavens.1.i.html) (primary, English) | "a weight which is as great and more moves the same distance in a less time, the times being in inverse proportion to the weights. For instance, if one weight is twice another, it will take half as long over a given movement." It is a step in an argument that no body can be infinitely heavy, not a report of a test. |
| He repeats it for lead and gold | [On the Heavens, book IV, part 2](https://classics.mit.edu/Aristotle/heavens.4.iv.html) (primary) | "the downward movement of a mass of gold or lead, or of any other body endowed with weight, is quicker in proportion to its size." |
| He appeals to what one sees, and knows that the medium matters | [Physics, book IV, part 8](https://classics.mit.edu/Aristotle/physics.4.iv.html) (primary) | "We see that bodies which have a greater impulse either of weight or of lightness, if they are alike in other respects, move faster over an equal space, and in the ratio which their magnitudes bear to each other." Things also move faster through a thinner medium. He argues that in a void all would move equally fast, and takes that as a reason why there is no void. |
| Aristotle lived 384–322 BCE | [Stanford Encyclopedia of Philosophy, Aristotle](https://plato.stanford.edu/entries/aristotle/) | Dates in the first line; his works "shaped centuries of philosophy from Late Antiquity through the Renaissance". |

He never gave our numbers. The imagined world on the page (steady speed, exactly proportional to weight) is our simple reading.

### How long it was believed
Not without doubt: do not write "nobody questioned it for 2,000 years".
| Claim | Source | What the source says |
|---|---|---|
| Philoponus, 6th century, rejected it from observation | [Philoponus, Commentary on Aristotle's Physics, in a reader](https://erenow.org/common/history-philosophy-science-reader/22.php) (primary, English; dated there 517) | "this is completely erroneous … if you let fall from the same height two weights of which one is many times as heavy as the other, you will see that the ratio of the times required for the motion does not depend on the ratio of the weights, but that the difference in time is a very small one." |
| Second source, his dates | [Stanford Encyclopedia, John Philoponus](https://plato.stanford.edu/entries/philoponus/) | Lived about 490 to 570, Alexandria. Repudiates the view "by appealing to the same kind of experiment that Galileo was to carry out centuries later (In Phys. 682–84)". |
| Medieval scholars worked inside the Aristotelian frame and changed parts of it | [Encyclopedia.com, Aristotelian Physics, Impetus Theory, and the Mean Speed Theorem](https://www.encyclopedia.com/science/encyclopedias-almanacs-transcripts-and-maps/aristotelian-physics-impetus-theory-and-mean-speed-theorem) | Medieval accounts "were developed within an Aristotelian framework"; these efforts "progressively undermined" some of his tenets. States that Aristotle held speeds "directly proportional to their weight". |
| Italians doubted it before Galileo | [Wikipedia, Leaning Tower experiment](https://en.wikipedia.org/wiki/Galileo%27s_Leaning_Tower_of_Pisa_experiment) | By 1544, according to Benedetto Varchi, at least two Italians had disproved it by test. Secondary; not checked further, not used on the page. |

No page gives an exact end or length for the belief. "Around two thousand years" is only the distance from Aristotle to Galileo.

### Stevin at Delft
| Claim | Source | What the source says |
|---|---|---|
| Two lead balls, one ten times heavier, 30 feet, onto a board, one sound; with Jan Cornets de Groot | [The Principal Works of Simon Stevin, vol. I (PDF, 16 MB)](https://dwc.knaw.nl/pub/bronnen/Simon_Stevin-%5bI%5d_The_Principal_Works_of_Simon_Stevin,_Mechanics.pdf) (primary, Dutch with English) | "two spheres of lead, the one ten times larger and heavier than the other, and drop them together from a height of 30 feet on to a board … they fall together on to the board so simultaneously that their two sounds seem to be one and the same rap". In the 1586 volume. A tuft of cotton hair, however, took at least 25 times longer than a packet of it. |
| Place Delft, year 1586 | [MacTutor, Simon Stevin](https://mathshistory.st-andrews.ac.uk/Biographies/Stevin/) | "in 1586 (3 years before Galileo) he reported that different weights fell a given distance in the same time"; dropped "thirty feet from the church tower in Delft". |

**Disagreement:** 1586 is the year of the book; the day of the test is not known. Pages name different parts of the volume (Weeghconst, Weeghdaet, Waterwicht); the
volume holds several treatises and an appendix, so we only say "a book printed in 1586". The passage itself does not name the tower.

### Galileo and the tower of Pisa
| Claim | Source | What the source says |
|---|---|---|
| The story comes from Viviani | [Viviani, Racconto istorico della vita di Galileo, Liber Liber](https://liberliber.it/autori/autori-v/vincenzo-viviani/racconto-istorico-della-vita-di-galileo/) (primary, Italian; text file read) | Bodies "dell'istessa materia, disegualmente gravi" all move with equal speed, "dimostrando ciò con replicate esperienze, fatte dall'altezza del Campanile di Pisa con l'intervento delli altri lettori e filosofi e di tutta la scolaresca" (repeated trials, before the other teachers, philosophers and all the students). |
| Written 1654, printed 1717; Viviani helped Galileo from October 1639 | [Museo Galileo, Vincenzo Viviani](https://catalogue.museogalileo.it/biography/VincenzoViviani.html) and [its page on the Racconto](https://catalogue.museogalileo.it/indepth/RaccontoIstoricoVitaGalileoByViviani.html) | As stated; a letter to Prince Leopold de' Medici dated 29 April 1654. |
| Historians doubt it; Galileo never tells it | [Nature news, 17 June 2005](https://www.nature.com/news/2005/050613/full/news050613-10.html) | "historians have long doubted that Galileo ever really performed the experiment"; "there is no account by Galileo himself"; "Probably not." |
| Not everybody doubts it | Wikipedia page above | Stillman Drake argues it took place more or less as Viviani said, as a demonstration for students. [Vergara Caffarelli, Galileo e Pisa (PDF, Italian)](https://www.vergaracaffarelli.it/styled-14/files/1992-galileo-e-pisa-0028lezione-galileiana0029.pdf) holds that he did test "ex alta turri" (from a high tower). |
| Somebody else did drop balls at Pisa | Vergara Caffarelli, as above, quoting a letter from Vincenzo Renieri to Galileo, 13 March 1641 | From the cathedral bell tower a lead cannonball beat a lead musket ball by "un buon palmo" (a good hand's breadth). One source only, not used on the page. |

Conclusion for the page: **not certain, probably a legend or at least embellished**. Never "Galileo dropped balls from the tower".

### Galileo's own argument
| Claim | Source | What the source says |
|---|---|---|
| Tying two stones together; First Day of *Two New Sciences* (1638) | [Two New Sciences, First Day, Crew and de Salvio](https://galileoandeinstein.phys.virginia.edu/tns_draft/tns_061to108.html) (primary, English) | The quick stone is held back by the slow one, so the pair is slower than the big stone; but the pair is heavier, so it should be faster. "from your assumption that the heavier body moves more rapidly than the lighter one, I infer that the heavier body moves more slowly." |
| His character has tested it | Same page | Sagredo: a cannonball of 100 or 200 pounds "will not reach the ground by as much as a span ahead of a musket ball weighing only half a pound" from 200 cubits. |
| All fall alike without resistance | Same page | "in a medium totally devoid of resistance all bodies would fall with the same speed." |
| Second source for the argument | [Stanford Encyclopedia, Galileo](https://plato.stanford.edu/entries/galileo/) | Describes it as a thought experiment against speed proportional to weight. **It says "First Day of the Dialogue"; the text itself is in *Two New Sciences***. We follow the primary text. The Nature page gives 1638. |

### Apollo 15
| Claim | Source | What the source says |
|---|---|---|
| David Scott, hammer and feather, same time | [NASA, Apollo 15 Hammer-Feather Drop](https://nssdc.gsfc.nasa.gov/planetary/lunar/apollo_15_feather_drop.html) | End of the last moon walk; 1.32 kg hammer, falcon feather, about 1.6 m; they "strike the lunar surface simultaneously". The report's 0.03 kg for the feather is called too high by the page. |
| 1971 | [NASA, Apollo 15](https://nssdc.gsfc.nasa.gov/planetary/lunar/apollo15info.html) | Landed on the Moon 30 July 1971, back on Earth 7 August 1971. The day of the drop was not confirmed, so we give only the year. |

### Einstein
| Claim | Source | What the source says |
|---|---|---|
| Equal falling is a starting point of general relativity | [Einstein, Relativity: The Special and General Theory, parts 19 and 20](https://www.gutenberg.org/ebooks/30155) (primary, English) | "a piece of lead and a piece of wood fall in exactly the same manner in a gravitational field (in vacuo)". The thought of the man in the pulled chest "rests on the fundamental property of the gravitational field of giving all bodies the same acceleration". |
| 1907, "happiest thought" | [Lawrence Berkeley Laboratory teaching page](https://aether.lbl.gov/www/classes/p10/gr/Thehappiestthoughtofmylife.html) | In 1920 Einstein said the thought came while writing his 1907 paper: for somebody freely falling from a roof there is, close by, no gravitational field. |

**Could not be opened, so not cited:** Physics World, the Liberty Fund edition of *Two New Sciences*, the Apollo Lunar Surface Journal, the AMNH page on Einstein.

## Galileo: four places, Apollo 15, vacuum chamber, and sound (3B)

All pages cited as opened in this section were downloaded and read on **2026-12-25**. Items that could not be verified from an opened page are marked clearly below.

### Earth, Moon, and Mars: gravity and air

| Fact / value | Unit | Source (opened 2026-12-25) | Short exact quote |
|---|---|---|---|
| Earth standard acceleration of gravity: `9.80665` (we round to `9.81`) | m/s² | [NIST, standard acceleration of gravity](https://physics.nist.gov/cgi-bin/cuu/Value?gn) (already listed above, 2026-12-23); re-confirmed on [NASA NSSDCA, Earth Fact Sheet](https://nssdc.gsfc.nasa.gov/planetary/factsheet/earthfact.html) (updated 15 Nov 2024) | "The standard acceleration of gravity for Earth is defined (CODATA 2018) as 9.80665 m/s² (exact)." |
| Earth air density at sea level (model/reference): `1.2250` (standard atmosphere) vs `1.217` (NSSDCA mean) | kg/m³ | [NASA NSSDCA, Earth Fact Sheet](https://nssdc.gsfc.nasa.gov/planetary/factsheet/earthfact.html) (updated 15 Nov 2024); [Wikipedia, U.S. Standard Atmosphere](https://en.wikipedia.org/wiki/U.S._Standard_Atmosphere) (secondary, citing 1976 standard); [Wikipedia, International Standard Atmosphere](https://en.wikipedia.org/wiki/International_Standard_Atmosphere) (already listed above, 2026-12-23) | NSSDCA: "Surface pressure: 1014 mb" and "Surface density: 1.217 kg/m³" (average temp 15 °C). Wikipedia (*U.S. Standard Atmosphere*): "P = 101325 Pa", "T = 15 °C = 288.15 K", "ρ = 1.225 0 kg/m³", "g = 9.80665 m/s²". |
| Moon surface gravity / surface acceleration: `1.62` (ratio to Earth `0.165`) | m/s² | [NASA NSSDCA, Moon Fact Sheet](https://nssdc.gsfc.nasa.gov/planetary/factsheet/moonfact.html) (updated 11 Jan 2024) | "Surface gravity (m/s²): 1.62" / "Surface acceleration (m/s²): 1.62" |
| Moon has practically no atmosphere | bar, torr, kg, particles/cm³ | [NASA NSSDCA, Moon Fact Sheet](https://nssdc.gsfc.nasa.gov/planetary/factsheet/moonfact.html) (updated 11 Jan 2024); [NASA NSSDCA, Apollo 15 Hammer-Feather Drop](https://nssdc.gsfc.nasa.gov/planetary/lunar/apollo_15_feather_drop.html) (updated 31 Mar 2023) | "Total mass of atmosphere: ~25,000 kg"; "Surface pressure (night): 3 x 10⁻¹⁵ bar (2 x 10⁻¹² torr)"; "Abundance at surface: 2 x 10⁵ particles/cm³"; Apollo 15 page: "Because they were essentially in a vacuum, there was no air resistance". |
| Mars surface gravity: mean `3.73` (equator `3.69`, pole `3.73`; ratio to Earth `0.380`) | m/s² | [NASA NSSDCA, Mars Fact Sheet](https://nssdc.gsfc.nasa.gov/planetary/factsheet/marsfact.html) (updated 19 May 2025) | "Surface gravity (mean) (m/s²): 3.73"; "Surface acceleration (eq) (m/s²): 3.69"; "Surface acceleration (pole) (m/s²): 3.73" |
| Mars surface air density: `~0.016 ± 0.006` (range roughly `0.010` to `0.022`) | kg/m³ | [NASA NSSDCA, Mars Fact Sheet](https://nssdc.gsfc.nasa.gov/planetary/factsheet/marsfact.html) (updated 19 May 2025) | "Surface density: ~0.016 +/- 0.006 kg/m³"; "Surface pressure: 6.36 mb at mean radius (variable from 4.0 to 8.7 mb depending on season)" |

**Notes / discrepancies:**
- **Mars air density:** The live NSSDCA *Mars Fact Sheet* (updated 19 May 2025) gives `~0.016 +/- 0.006 kg/m³`. An older revision seen only in search snippets showed `~0.020 kg/m³`, which is still within the `0.016 ± 0.006` range. The simulation uses 3.73 m/s² and 0.016 kg/m³.
- **Earth air density `1.225` kg/m³:** The official NTRS report *U.S. Standard Atmosphere, 1976* ([citation metadata](https://ntrs.nasa.gov/api/citations/19770009539), NASA-TM-X-74335 / NOAA-S/T-76-1562) exists and opened, but its scanned OCR text file (`19770009539.txt`) was garbled and the table value `1.2250` could **not** be read cleanly from it. The NASA Glenn `atmosmet.html` page returned HTTP 500. Thus `1.2250 kg/m³` is currently sourced from Wikipedia (*International Standard Atmosphere* and *U.S. Standard Atmosphere*), while the opened institutional NSSDCA *Earth Fact Sheet* gives `1.217 kg/m³` (at 1014 mb, 15 °C).

### Apollo 15 hammer-and-feather drop (details and exact words)

| Item | Value / detail | Source (opened 2026-12-25) | Short exact quote |
|---|---|---|---|
| Who dropped them | Commander David R. Scott | [NASA NSSDCA, Apollo 15 Hammer-Feather Drop](https://nssdc.gsfc.nasa.gov/planetary/lunar/apollo_15_feather_drop.html) (updated 31 Mar 2023) | "At the end of the last Apollo 15 moon walk, Commander David Scott (pictured above) performed a live demonstration for the television cameras." |
| Mass of hammer | `1.32` kg (aluminum geological hammer) | Same NSSDCA page (quoting Joe Allen, NASA SP-289, p. 2-11) | "A heavy object (a 1.32-kg aluminum geological hammer)" |
| Mass of feather | Reported as `0.03` kg in NASA SP-289; **flagged as too high** (typical `0.0003`–`0.003` kg / `0.3`–`3` g) | Same NSSDCA page | "and a light object (a 0.03-kg* falcon feather)"; footnote: "(* the 0.03-kg value is too high, typical feathers have masses between 0.0003 and 0.003 kg (0.3 - 3 grams), this may be due to a typo in the report.)" |
| Drop height | Approximately `1.6` m | Same NSSDCA page | "were released simultaneously from approximately the same height (approximately 1.6 m)" |
| When | End of the third (last) moonwalk, 1971; mission landed 30 July 1971, returned 7 August 1971. **Day `August 2, 1971`** comes from Wikipedia (secondary, citing ALSJ). | [NASA NSSDCA, Apollo 15](https://nssdc.gsfc.nasa.gov/planetary/lunar/apollo15info.html); [NASA History, *50 Years Ago: Apollo 15 on the Moon at Hadley-Apennine*](https://www.nasa.gov/history/50-years-ago-apollo-15-on-the-moon-at-hadley-apennine/); [Wikipedia, Apollo 15](https://en.wikipedia.org/wiki/Apollo_15) | NSSDCA: "During the final minutes of the third extravehicular activity". Wikipedia: "Mission Control in Houston during the third Apollo 15 EVA, August 2, 1971" and "issued on August 2, the current date … Scott then performed an experiment in view of the television camera, using a falcon feather and hammer". |
| Exact words spoken before the drop | David Scott's live remarks | [NASA History, *50 Years Ago: Apollo 15 on the Moon at Hadley-Apennine*](https://www.nasa.gov/history/50-years-ago-apollo-15-on-the-moon-at-hadley-apennine/) | "Well, in my left hand, I have a feather; in my right hand, a hammer. And I guess one of the reasons we got here today was because of a gentleman named Galileo, a long time ago, who made a rather significant discovery about falling objects in gravity fields. And we thought where would be a better place to confirm his findings than on the Moon. And so we thought we’d try it here for you. The feather happens to be, appropriately, a falcon feather for our Falcon. And I’ll drop the two of them here and, hopefully, they’ll hit the ground at the same time." |
| Exact words spoken after landing | David Scott's live remarks | Same NASA History page | "How about that! Which proves that Mr. Galileo was correct in his findings." |
| Seen to land together? | Yes | Both NSSDCA (NASA SP-289) and NASA History pages above | NSSDCA: "Within the accuracy of the simultaneous release, the objects were observed to undergo the same acceleration and strike the lunar surface simultaneously". NASA History: "As the hammer and feather hit the lunar dust at the same time". |

**Could not be opened directly:** Apollo Lunar Surface Journal (`apollojournals.org/alsj/a15/a15.clsout3.html` timed out; Wayback returned HTTP 429).

### Large vacuum chamber: NASA Space Power Facility

| Item | Value / detail | Source (opened 2026-12-25) | Short exact quote |
|---|---|---|---|
| Facility & location | Space Power Facility (Space Environments Complex), NASA Glenn Research Center, Sandusky, Ohio; began operations `1969` | [NASA Glenn, Space Environments Complex](https://www.nasa.gov/centers-and-facilities/glenn/space-environments-complex/) (29 Mar 2025) | "The $28.4-million facility, which began operations in 1969, is the largest high vacuum chamber ever built." |
| Size | Diameter `30.5 m` (`100 ft`), height `37.2 m` (`122 ft`), volume `22,653 m³` (body text on the same page also mentions `120 feet high`) | Same NASA Glenn page | "Largest vacuum chamber in the world : 30.5 m (100 ft) diameter, 37.2 m (122 ft) height, 22,653 m³ volume" |
| Vacuum capability (minimum pressure) | `< 4×10⁻⁶ Torr` in `< 8 hours` (about `5.3×10⁻⁴ Pa`) | Same NASA Glenn page | "Achieves vacuum < 4×10⁻⁶ Torr in < 8 hours" |
| Cross-check | `100 ft` (30 m) diameter, `122 ft` (37 m) high, sustains `10⁻⁶ torr` (`130 μPa`) | [Wikipedia, Space Power Facility](https://en.wikipedia.org/wiki/Space_Power_Facility) | "It stands 122 feet (37 m) high and 100 feet (30 m) in diameter … The facility can sustain a high vacuum (10⁻⁶ torr, 130 μPa)" |
| Bowling ball and feathers demo (BBC Two *Human Universe*, Episode 4) | **Broadcast window verified as Oct–Nov 2014**; **exact drop/filming date and exact remaining pressure during the shoot NOT verified in an opened page.** | [Wikipedia, Human Universe](https://en.wikipedia.org/wiki/Human_Universe) (only confirms broadcast window `7 October 2014 – 4 November 2014`) | "Human Universe is a British television series broadcast on BBC Two, presented by Professor Brian Cox … Release: 7 October 2014 – 4 November 2014" |

**Not verified from an opened page:** The NASA Space Environments Complex page and Wikipedia *Space Power Facility* do **not** mention the bowling ball and feathers drop. Articles on ScienceAlert and Discover Magazine returned HTTP 403 when fetched. Therefore, the specific claims from search summaries (exact broadcast date 28 Oct 2014, "30 tonnes of air removed leaving about 2 grams", and the exact pressure during that filming) are **not verified** here and should not be stated as exact figures on the site unless an accessible source is opened.

### Sound in a vacuum and sound on Mars

| Item | Detail | Source (opened 2026-12-25) | Short exact quote |
|---|---|---|---|
| Why no sound travels in a vacuum | Sound is a pressure wave that needs a material medium (like air or water); in a vacuum there is no material to carry it | [NASA Cosmicopia (archived, GSFC), Q&A: Sound in Space / Tuning Fork in Space](https://science.gsfc.nasa.gov/attic/cosmicopia.gsfc.nasa.gov/qa_sp_en.html) | Dr. Eric Christian (Sep 2001): "Sound is caused by pressure waves in air (or something else, sound can go through water, for example). If there is no material (called a vacuum), there is no way for sound to travel, so you can't talk." Dr. Nick Sterling (Mar 2007): "with no air molecules around, it would not produce a sound that the astronaut could hear." |
| Sound on Mars is quieter / fainter (Perseverance microphones) | Thin Martian air (about 100× less dense than Earth's) carries sound poorly, giving a softer, more muffled signal | [NASA Science, Perseverance — Sounds of Mars](https://science.nasa.gov/mission/mars-2020-perseverance/sounds-of-mars/) | "If you were standing on Mars, you’d hear a quieter, more muffled version of what you’d hear on Earth, and you’d wait slightly longer to hear it." And: "The sound level you'd hear would be automatically lower on Mars. The Martian atmosphere is about 100 times less dense than on Earth -- that is, there’s just a lot less of it. That affects how sound waves travel from the source to the detector, resulting in a softer signal. On Mars you’d have to be much closer to the source of a sound to hear it at the same volume as you would on Earth." |
| Speed of sound on Mars (Perseverance SuperCam microphone) | Low-pitched: `~240 m/s` (`537 mph`); higher-pitched: `~250 m/s` (`559 mph`); vs Earth `343 m/s` (`767 mph`) | [NASA, *What Sounds Captured by NASA's Perseverance Rover Reveal About Mars*](https://www.nasa.gov/solar-system/what-sounds-captured-by-nasas-perseverance-rover-reveal-about-mars/) | "On Earth, sounds typically travel at 767 mph (343 meters per second). But on Mars, low-pitched sounds travel at about 537 mph (240 meters per second), while higher-pitched sounds move at 559 mph (250 meters per second)." |
| Perseverance microphone context | Two commercial microphones (SuperCam mast mic + chassis EDL mic) | [NASA JPL, *Hear Sounds From Mars Captured by NASA's Perseverance Rover*](https://www.nasa.gov/centers-and-facilities/jpl/hear-sounds-from-mars-captured-by-nasas-perseverance-rover/) (18 Oct 2021) | Page opened cleanly; documents the SuperCam and chassis microphones and recordings. |

## Eratosthenes

Pages below were opened and read on 2026-12-24; additional history and follow-up pages were opened and read on 2026-12-25. Secondary sources are used where the ancient text itself could not be opened.

| Value or claim | Source | What the source says |
|---|---|---|
| 5,000 stadia between Syene and Alexandria; well lit to the bottom at midsummer noon | [Pliny the Elder, *Natural History*, book II (attalus.org)](https://www.attalus.org/translate/pliny_hn2c.html) (primary, English; read 2026-12-24, re-checked 2026-12-25) | "at the town of Syene, 5000 stades South of Alexandria, at noon in midsummer no shadow is cast, and that in a well made for the sake of testing this the light reaches to the bottom" |
| 252,000 stadia (later rounded figure) | Same Pliny page | "as 252,000 stades, a measurement that by Roman reckoning makes 31,500 miles" |
| 250,000 stadia and 7°12′ (7.2°), 3rd century BCE librarian at Alexandria, lost treatise preserved via later authors | [MacTutor, Eratosthenes](https://mathshistory.st-andrews.ac.uk/Biographies/Eratosthenes/) (read 2026-12-24, re-checked 2026-12-25) | Born "276 BC", died "194 BC" in "Alexandria, Egypt"; "some details of these calculations appear in works by other authors such as Cleomedes, Theon of Smyrna and Strabo"; "he gave the length of the circumference of the Earth as 250,000 stadia"; "obtained the value of 7°12'"; discusses "157.2 metres for the stadium as some have deduced from values given by Pliny" and "166.7 metres ... as Gulbekian suggests". |
| Curved shadow on the Moon during eclipses; earlier mathematicians estimated 400,000 stadia | [Aristotle, *On the Heavens*, book II, part 14](https://classics.mit.edu/Aristotle/heavens.2.ii.html) (primary, English; read 2026-12-25) | "in eclipses the outline is always curved: and, since it is the interposition of the earth that makes the eclipse, the form of this line will be caused by the form of the earth's surface, which is therefore spherical." And: "Also, those mathematicians who try to calculate the size of the earth's circumference arrive at the figure 400,000 stades." |
| 5,000 stadia, 1/50 of a circle, and Greek thinkers already took the Earth to be round (summarising Cleomedes) | [Wikipedia, History of geodesy](https://en.wikipedia.org/wiki/History_of_geodesy) (read 2026-12-24, re-checked 2026-12-25) | "After the 5th century BC, just a few Greek writers of repute thought the world was anything but round."; "Cleomedes assumes that the distance between Syene and Alexandria was 5,000 stadia (a figure that was checked yearly by professional bematists, mensores regii)"; "about 7.2°, or 1/50th the circumference of a circle. Taking the Earth as spherical, the Earth's circumference would be fifty times the distance between Alexandria and Syene, that is 250,000 stadia." |
| Short stadion 157.5 m (39,375 km for 250,000 stadia) | Same Wikipedia page, History of geodesy | "Since 1 Egyptian stadium is equal to 157.5 metres, the result is 39,375 km, which is 1.4% less than the real number, 39,941 km." |
| Syene north of the Tropic of Cancer, 3° east of Alexandria; 252,000 and 259,200 stadia in later sources | [Wikipedia, Eratosthenes](https://en.wikipedia.org/wiki/Eratosthenes) (read 2026-12-25) | "The distance between Alexandria and Syene was reported to be about 5,000 stadia, as measured by professional bematists. Eratosthenes multiplied this number by 50 and arrived at a total of roughly 250,000 stadia"; "Roman sources of the 1st century CE altered the distance to 252,000 stadia, which was altered again in the 4th century CE to 259,200 stadia"; "In fact Syene is 1° north of the Tropic and 3° east of Alexandria." |
| Stadion length estimates (150–210 m, Attic 185 m, Firsov 157.7 m) | [Wikipedia, Stadion (unit)](https://en.wikipedia.org/wiki/Stadion_(unit)) (read 2026-12-24, re-checked 2026-12-25) | "historians estimate it at between 150 and 210 m (490 and 690 ft), with perhaps something of a convergence around the 185 metres (607 ft) length of an Attic stade." Also cites Lev Vasilevich Firsov's average of "about 157.7 metres (172.5 yd)". |
| Earth's polar (meridional) circumference 40,007.863 km | [Wikipedia, Earth's circumference](https://en.wikipedia.org/wiki/Earth%27s_circumference) (read 2026-12-24, re-checked 2026-12-25) | "The polar circumference equals 40,007.863 km (24,859.734 mi) and corresponds to the perimeter of an ellipse" (equatorial circumference listed as "40,075.017 km"). Also: "Syene was actually north of the tropic by something less than a degree. ... Syene was actually about 3 degrees of longitude east of Alexandria." |
| Willebrord Snellius measured an arc by triangulation in the Netherlands (1615, book 1617) | [Wikipedia, Willebrord Snellius](https://en.wikipedia.org/wiki/Willebrord_Snellius) (read 2026-12-25) | "In 1615, Snellius, became the first known surveyor since Eratosthenes in 3rd century BC Ptolemaic Egypt to use triangulation to make a large-scale arc measurement to determine the Earth's circumference." Book published in "1617" (*Eratosthenes Batavus*). |
| Jean Picard measured one degree along the Paris Meridian (1669–1670); 0.44% below modern value; used by Newton | [Wikipedia, Jean Picard](https://en.wikipedia.org/wiki/Jean_Picard) (read 2026-12-25) | "Picard was the first to measure the size of the Earth with notable accuracy in a 1669–1670 arc measurement survey"; "a figure later used by Isaac Newton in developing his theory of universal gravitation. Modern measurements put the polar radius about 6,357 km (3,950 mi), meaning Picard's result was only 0.44% lower than today's accepted value." |

**Disagreements between pages:**
- **250,000 vs 252,000 stadia:** MacTutor and Wikipedia (*History of geodesy*) give 250,000 stadia; Pliny gives 252,000 stades (and Wikipedia *Eratosthenes* also notes 259,200 stadia in 4th-century CE sources). We mention both 250,000 and 252,000 in the story.
- **Length of a stadion:** Wikipedia (*Stadion (unit)*) gives a historian estimate of 150–210 m with convergence around 185 m (Attic) and Firsov's 157.7 m; *History of geodesy* uses 157.5 m (Egyptian); MacTutor cites 157.2 m and 166.7 m. We therefore give the range 157–185 m (about 39,000–46,000 km) rather than picking one value.
- **Syene north of the Tropic of Cancer:** Wikipedia (*Eratosthenes*) says "1° north of the Tropic", whereas Wikipedia (*Earth's circumference*) says "something less than a degree" (and the actual difference in Hellenistic times, ~24.09° − 23.73° = 0.36°, is well under 1°). We write only "a little north" / "hơi chếch lên phía bắc".
- **"First known" measurement:** Wikipedia (*Eratosthenes*) calls him "the first known person to calculate the Earth's circumference", whereas Aristotle (*On the Heavens*, II.14, 4th century BCE) already mentions mathematicians who arrived at 400,000 stades. We therefore do **not** call Eratosthenes the "first".
- **Year of Snellius's measurement:** Wikipedia (*Willebrord Snellius*) gives 1615 for the survey (and 1617 for the book), while Wikipedia (*Earth's circumference*) gives 1617. We cite 1615 for when he made the measurement.
- **Real polar circumference:** Wikipedia (*History of geodesy*) states 39,941 km, whereas Wikipedia (*Earth's circumference*) gives 40,007.863 km (polar). We use 40,008 km in "Dig deeper" and "about 40,000" in the story.

**Could not be opened, so not cited:** Cleomedes' original text (*On the Circular Motions of the Celestial Bodies*, I.7) and Engels (1985) in *American Journal of Philology*.

## Newton and the prism

All sources below were **opened and read directly** on 2026-12-26. Disputed stories and often-told links are labelled honestly in the lesson text.

| Value or claim | Source | What the source says |
|---|---|---|
| Procured a triangular glass prism in early 1666 | [Newton Project, *Phil. Trans.* No. 80 (`NATP00006`)](https://www.newtonproject.ox.ac.uk/view/texts/normalized/NATP00006) (primary) | "in the beginning of the Year 1666 ... I procured me a Triangular glass-Prisme, to try therewith the celebrated Phænomena of Colours." |
| Letter dated 6 Feb 1671/72; published in *Phil. Trans.* No. 80 (19 Feb 1671/72) | Same `NATP00006` | "from Cambridge, Febr. 6. 16 71/72" / "PHILOSOPHICAL TRANSACTIONS. February 19. 16 71/72." |
| Earlier belief that glass modifies white light | Same `NATP00006` | "not Qualifications of Light, deriv'd from Refractions of natural Bodies, (as 'tis generally believed;)" |
| *Experimentum Crucis* (two boards ~12 feet apart, two prisms) | Same `NATP00006` | "I took two boards ... at about 12 feet distance ... Then I placed another Prisme behind this second board..." |
| Seven colours divided like a musical chord / scale | [Newton Project, *Opticks*, Book I, Part II (`NATP00034`)](https://www.newtonproject.ox.ac.uk/view/texts/normalized/NATP00034) (primary) | Prop. III: "divided after the manner of a musical Chord ... (red, orange, yellow, green, blue, indico, violet)". Prop. VI: "seven parts ... proportional to the seven musical Tones or Intervals of the eight Sounds". |
| Plague closure and Woolsthorpe (summer 1665 – March 1667) | [Newton Project, *His life and work at a glance*](https://www.newtonproject.ox.ac.uk/his-life-and-work-at-a-glance) | "Remains in Woolsthorpe until March 1667, apart from a short stay in Cambridge in spring 1666 which is cut short by a recurrence of the plague." |
| Hooke's critique and quarrel until 1703; *Opticks* 1704 | [`NATP00005`](https://www.newtonproject.ox.ac.uk/view/texts/normalized/NATP00005), [`NATP00028`](https://www.newtonproject.ox.ac.uk/view/texts/normalized/NATP00028), and [Newton Project timeline](https://www.newtonproject.ox.ac.uk/his-life-and-work-at-a-glance) | Quarrel ran until Hooke's death in 1703; *Opticks* published in 1704. That Newton waited for Hooke's death is framed as "often told". |
| Stourbridge Fair prism claim (August 1665) — disputed | [Newton Project, Conduitt draft (`THEM00167`)](https://www.newtonproject.ox.ac.uk/view/texts/normalized/THEM00167) | "In August 1665 Sir I. bought a prism at Sturbridge fair to try some experiments upon Descartes's book of colours" (margin note notes *Phil. Trans.* says 1666). |
| Stourbridge Fair cancelled in 1665 due to plague | [Capturing Cambridge (Museum of Cambridge)](https://capturingcambridge.org/barnwell/stourbridge-sturbridge-fair/) | Quotes Diary of Samuel Newton (1 Sep 1665): "Posted up in Cambridge the Kings Proclamation, that Sturbridge fayre should not this yeare be kept because of the great Plague at London". |
| Reflecting telescope (1668 first model, 1671 shown, 1672 FRS) | [The Royal Society (`RS.8462`)](https://pictures.royalsociety.org/image-rs-8462) | "Newton built his first reflecting telescope in 1668, this is his second model. ... first shown at the Royal Society in 1671 ... elected a Fellow of the Royal Society in 1672". |
| Newton's error on lenses & Dollond's achromatic doublet (1758) | [Linda Hall Library: John Dollond](https://www.lindahall.org/about/news/scientist-of-the-day/john-dollond/) | "Newton and many others thought that it was an irremediable defect ... Dollond experimented with ... flint glass and crown glass, and by 1758 had come up with an 'achromatic doublet'". |
| Fraunhofer lines & Kirchhoff (1859) | [ESA SOHO](https://sci.esa.int/web/soho/-/27924-soho-s-guidebook-to-the-sun-s-extreme-ultraviolet-light) | "Joseph Fraunhofer in Bavaria charted hundreds of lines. In 1859 Gustav Kirchhoff ... realised that the spectral lines were due to absorption of visible light by atoms and ions of various elements in the Sun's atmosphere." |
| Bunsen and Kirchhoff spectroscope (1859), cesium & rubidium (1860) | [Science History Institute](https://sciencehistory.org/education/scientific-biographies/robert-bunsen-and-gustav-kirchhoff/) | "In 1860 Robert Bunsen and Gustav Kirchhoff discovered two alkali metals, cesium and rubidium, with the aid of the spectroscope they had invented the year before." |
| Unique spectrum "fingerprint" for reading stars | [ESA/Webb](https://esawebb.org/about/general/spectroscopy-with-webb/) | "Light from each chemical element has a unique spectrum, like a fingerprint. The spectrum’s pattern is analysed by astronomers to decipher which atoms and molecules are present". |

## Home page

Pages below were opened and read on 2026-12-25 to check the six years displayed in `src/home/catalogue.ts`.

| Stop | Year in `catalogue.ts` | What happened in it | Source | Short exact quotation | Assessment |
|---|---|---|---|---|---|
| Eratosthenes | `-240` (written as `3rd century BC`) | Eratosthenes became the third librarian at Alexandria around 240 BC; his lost treatise *On the measurement of the Earth* is usually placed in this period. | [MacTutor, Eratosthenes](https://mathshistory.st-andrews.ac.uk/Biographies/Eratosthenes/) | "On the death of Callimachus in about 240 BC, Eratosthenes became the third librarian at Alexandria" | **Weak / approximate.** The source dates his appointment as librarian to about 240 BC, not the exact year of the circumference calculation itself. The lost treatise means the exact year is unknown; "about 240 BC" is acceptable only as a rough anchor. |
| Galileo | `1590` (`about 1590`) | During his Pisan professorship, Galileo drafted his early anti-Aristotelian manuscripts *De motu* (*On Motion*) around 1590. Viviani's later account (written 1654, printed 1717) places the alleged Leaning Tower demonstration in this period. | [Stanford Encyclopedia of Philosophy, Galileo](https://plato.stanford.edu/entries/galileo/) | "Galileo began his critique of Aristotle in manuscript treatises he drafted around 1590, the later version of which has been given the title *De motu* (*On Motion*)." | **Acceptable with qualifier.** "about 1590" matches *De motu*, though the tower drop itself is probably a legend (see "Galileo and the tower of Pisa" above), and *Two New Sciences* was published in 1638. |
| Newton | `1666` (`1666`) | Newton obtained a triangular glass prism and began his experiments on the refraction and colours of sunlight. He later published the account in *Philosophical Transactions* No. 80 (February 1672). | [The Newton Project, NATP00006](https://www.newtonproject.ox.ac.uk/view/texts/normalized/NATP00006) (primary) | "in the beginning of the Year 1666 (at which time I applyed my self to the grinding of Optick glasses of other figures than Spherical,) I procured me a Triangular glass-Prisme, to try therewith the celebrated Phænomena of Colours." | **Strong.** Exact year given by Newton himself in his first published paper (1672). |
| Young | `1801` (`1801`) | Thomas Young gave his Bakerian Lecture *On the Theory of Light and Colours* (November 1801, published 1802), introducing the wave principle of optical interference. | [Wikipedia, Double-slit experiment](https://en.wikipedia.org/wiki/Double-slit_experiment); [Wikipedia, Young's interference experiment](https://en.wikipedia.org/wiki/Young%27s_interference_experiment) | "This type of experiment was first described by Thomas Young in 1801 when making his case for the wave behavior of visible light." / "The 1801 lecture, 'On the Theory of Light and Colours' described various interference phenomena and was published in 1802." | **Acceptable, slightly loose for "two slits".** His 1801 lecture introduced interference; the classic sunlight, pinhole and card demonstrations followed in 1803 (published 1804), and the two-aperture diagram appeared in his 1807 book. |
| Mendel | `1865` (`1865`) | Mendel presented *Versuche über Pflanzen-Hybriden* (*Experiments on Plant Hybridization*) to the Natural History Society of Brünn on 8 February and 8 March 1865. The experiments themselves ran 1856–1863, and the printed paper appeared in 1866. | [Wikipedia, Gregor Mendel](https://en.wikipedia.org/wiki/Gregor_Mendel); [Wikipedia, Experiments on Plant Hybridization](https://en.wikipedia.org/wiki/Experiments_on_Plant_Hybridization) | "at two meetings of the Natural History Society of Brno in Moravia on 8 February and 8 March 1865." | **Strong.** Exact year of his presentation (with publication in 1866 and pea trials in 1856–1863). |
| Rutherford | `1909` (`1909`) | Hans Geiger and Ernest Marsden, working in Rutherford's laboratory at Manchester, published their alpha-particle scattering experiment (*On a Diffuse Reflection of the α-Particles*, *Proc. R. Soc. A* 82, 495–500). Rutherford proposed the nuclear atom model in 1911. | [Wikipedia, Rutherford scattering experiments](https://en.wikipedia.org/wiki/Rutherford_scattering_experiments) | "These results were published in a 1909 paper, *On a Diffuse Reflection of the α-Particles*, where Geiger and Marsden described the experiment by which they proved that alpha particles can indeed be scattered by more than 90°." | **Strong for the experiment.** Worth noting for the future page: the 1909 paper was by Geiger and Marsden; Rutherford's nuclear-atom interpretation (*Philosophical Magazine* 21, 669–688) was published in 1911. |

**Notes on the years:**
- **`-240` (Eratosthenes):** Only his appointment as librarian is dated to about 240 BC; the year of the measurement is not recorded. So the page says "3rd century BC", and -240 is only the place on the time line.
- **`1590` (Galileo):** Approximate date of *De motu*; the Leaning Tower drop itself is uncertain/likely legendary, and *Two New Sciences* is 1638.
- **`1801` (Young):** Accurate for the first Bakerian Lecture on interference, though the card/pinhole demonstrations are 1803 and the two-aperture illustration is 1807.
- **`1865` (Mendel):** Presentation year; experiments ran 1856–1863 and publication was 1866.
- **`1909` (Rutherford):** Experiment/paper year (Geiger & Marsden); Rutherford's theoretical nuclear model was 1911.

**Could not be opened directly (HTTP 403/503/timeout), so not cited:** Royal Society Publishing (`10.1098/rspa.1909.0054`), APS News (`thomas-young-double-slit`), ESP PDF (`gm-65.pdf`), and Nature news (`news050613-10.html`).

## Young and the two slits

Verified via `search_web` on 2026-12-30. Primary papers were matched by DOI and publication record; exact secondary quotes came from search snippets (not full-text PDF downloads). **Unverified** notes mark details that need direct page opening before citing exact day/page numbers.

### History (EN / VI summary)
- **EN:** Thomas Young did not present a modern two-slit bench in 1801. His 1801 Bakerian Lecture (published 1802) introduced the principle of wave interference. In his 1803 Bakerian Lecture (published 1804), he split a narrow sunbeam with a thin slip of card (about 1/30 inch wide) and showed internal fringes vanished when one side was blocked. The familiar two-aperture diagram and water-ripple analogy appeared in his 1807 lectures.
- **VI:** Thomas Young không làm bộ hai khe như sách giáo khoa ngay năm 1801. Bài giảng Bakerian 1801 (in năm 1802) mới nêu nguyên lý giao thoa sóng. Đến bài giảng năm 1803 (in năm 1804), ông dùng một mảnh bìa mỏng (rộng khoảng 1/30 inch) chặn giữa tia nắng hẹp và thấy các vạch trong bóng biến mất khi che một bên. Hình vẽ hai lỗ và phép ví như gợn sóng mặt nước xuất hiện trong bộ bài giảng năm 1807 của ông.

| Value or claim | Source | What the source says |
|---|---|---|
| 1801 Bakerian Lecture (*On the Theory of Light and Colours*), read 12 Nov 1801, printed 1802 (*Phil. Trans.* Vol. 92, pp. 12–48) | [Royal Society Publishing (`10.1098/rstl.1802.0004`)](https://doi.org/10.1098/rstl.1802.0004) | Introduced the principle of interference and argued for the wave theory of light (plus trichromatic color vision). |
| 1803 Bakerian Lecture (*Experiments and Calculations Relative to Physical Optics*), read 24 Nov 1803, printed 1804 (*Phil. Trans.* Vol. 94, pp. 1–16) | [Royal Society Publishing (`10.1098/rstl.1804.0001`)](https://doi.org/10.1098/rstl.1804.0001) | Formally stated the "general law of interference"; in a darkened room, placed "a slip of card, about one-thirtieth of an inch in breadth" in a needle-hole sunbeam and saw parallel fringes inside the shadow that vanished when one side was blocked. |
| 1807 *A Course of Lectures on Natural Philosophy and the Mechanical Arts* | Secondary records ([Wikipedia, Double-slit experiment](https://en.wikipedia.org/wiki/Double-slit_experiment); `wikimedia.org`, `researchgate.net` search snippets) | Plate XXX, Figure 442 depicts two apertures emitting circular waves that form alternating bright and dark fringes; also uses the water-wave / two-stones-in-a-pond analogy. |
| Huygens' wave theory (1690) vs Newton's corpuscular theory | [Encyclopædia Britannica](https://www.britannica.com/science/Huygens-principle) (search redirect) / *Traité de la lumière* (1690) | Huygens proposed light as pulses in an ether with secondary spherical wavelets; Newton's particle theory dominated the 18th century due to Newton's authority. |
| Hostile *Edinburgh Review* attacks by Henry Brougham (Jan 1803 & Oct 1804) | Secondary scholarly quotes (`sciper.org`, `fortnightlyreview.co.uk`, `openbookpublishers.com` snippets) | Called the 1801 paper "destitute of every species of merit" and the 1803 paper "more fancies, more blunders, more unfounded hypotheses … from the fertile, yet fruitless, brain of the same eternal Dr Young." |
| Fresnel's wave memoir & Arago–Poisson spot (1818 French Academy competition) | [Encyclopædia Britannica](https://www.britannica.com/science/Arago-spot) (search redirect); [Wikipedia, Arago spot](https://en.wikipedia.org/wiki/Arago_spot) | Poisson deduced from Fresnel's math that a bright spot should appear at the center of a circular disc's shadow; Arago tested it and saw the bright spot, vindicating wave theory. (**Unverified:** exact 1819 award date not printed in returned snippet.) |
| Maxwell's electromagnetic theory of light (read 8 Dec 1864, published 1865, *Phil. Trans.* Vol. 155, pp. 459–512) | [Royal Society Publishing](https://royalsocietypublishing.org/) (search record for *A Dynamical Theory of the Electromagnetic Field*) | Concluded "light itself … is an electromagnetic disturbance in the form of waves propagated through the electromagnetic field according to electromagnetic laws." |
| Single-electron / matter-wave double-slit experiments | *Physics World* overview (search redirect) & *Nature* 1999 (`nih.gov` record) | Claus Jönsson (1961) performed the first electron double/multi-slit experiment; Akira Tonomura's team (1989) built up fringes one electron at a time; Anton Zeilinger's team (1999) observed interference with $\text{C}_{60}$ fullerene molecules. (**Unverified:** exact journal volume/page numbers for 1961 and 1989.) |

### Physics & optics values

| Value or formula | Source | What the source says |
|---|---|---|
| Visible spectrum overall: **380–700 nm** (NASA) / **~400–700 nm** (Britannica) | [NASA Science, Visible Light](https://science.nasa.gov/) (search redirect); Encyclopædia Britannica | Violet ~380–450 nm (shortest wavelength), green ~495–570 nm (eye peak ~550 nm), red ~620–700 nm (longest wavelength). |
| Fraunhofer double-slit intensity: $I(\theta) = I_0 \cos^2\!\left(\frac{\pi d \sin\theta}{\lambda}\right) \left(\frac{\sin(\pi a \sin\theta / \lambda)}{\pi a \sin\theta / \lambda}\right)^2$ | OpenStax *University Physics Volume 3*, Ch. 4 (*Diffraction*) | Combines rapid two-slit interference ($\cos^2\alpha$, $\alpha = \pi d \sin\theta / \lambda$) with the single-slit diffraction envelope ($(\sin\beta / \beta)^2$, $\beta = \pi a \sin\theta / \lambda$). |


## Mendel and the peas

Verified via `search_web` on 2026-12-30.

### History (EN / VI summary)
- **EN:** Between 1856 and 1863, Gregor Mendel grew roughly 28,000 pea plants (*Pisum sativum*) in his monastery garden in Brünn (now Brno, Czech Republic). He presented *Versuche über Pflanzen-Hybriden* in two lectures in February and March 1865 and published it in 1866. His work was largely overlooked until 1900, when Hugo de Vries, Carl Correns, and Erich von Tschermak independently rediscovered it. In 1936, statistician Ronald Fisher analyzed Mendel's published counts and argued they fit theoretical 3:1 ratios surprisingly closely ("too good to be true"), sparking an ongoing debate about unconscious bias, experimental design, and data presentation rather than simple fraud.
- **VI:** Từ năm 1856 đến 1863, Gregor Mendel trồng khoảng 28.000 cây đậu Hà Lan (*Pisum sativum*) trong vườn tu viện ở Brünn (nay là Brno, Cộng hoà Séc). Ông trình bày công trình *Versuche über Pflanzen-Hybriden* trong hai buổi họp tháng 2 và tháng 3 năm 1865 và đăng báo năm 1866. Công trình gần như bị lãng quên cho tới năm 1900, khi Hugo de Vries, Carl Correns và Erich von Tschermak độc lập tìm lại được. Năm 1936, nhà thống kê học Ronald Fisher phân tích các con số Mendel công bố và cho rằng chúng khớp tỉ lệ 3:1 gần đến mức khó tin, mở ra cuộc tranh luận kéo dài về thiên lệch vô thức, cách thiết kế thí nghiệm và cách trình bày số liệu.

| Value or claim | Source | What the source says |
|---|---|---|
| Experiments 1856–1863, ~28,000 pea plants | [NHGRI / genome.gov](https://www.genome.gov/); [John Innes Centre](https://www.jic.ac.uk/) (search snippets) | Mendel cultivated and scored tens of thousands (~28,000) of *Pisum sativum* plants over roughly eight years in the monastery garden. |
| Lectures Feb & Mar 1865; published 1866 (*Versuche über Pflanzen-Hybriden*) | [Electronic Scholarly Publishing](https://www.esp.org/); [Wikipedia](https://en.wikipedia.org/wiki/Experiments_on_Plant_Hybridization) | Read before the Natural History Society of Brünn in Feb–Mar 1865, printed in 1866. |
| Seed colour (yellow vs green) F2 count: **6,022 yellow : 2,001 green** (total **8,023**, ratio **3.01 : 1**) from 258 plants | [NIH / PubMed Central](https://www.ncbi.nlm.nih.gov/pmc/) (search snippet quoting Mendel 1866) | Dominant yellow to recessive green cotyledon colour in F2. |
| Seed shape (round vs wrinkled) F2 count: **5,474 round : 1,850 wrinkled** (total **7,324**, ratio **2.96 : 1**) | [Brown University](https://www.brown.edu/) (search snippet) | Dominant round to recessive wrinkled seed shape in F2. |
| 1900 rediscovery by Hugo de Vries, Carl Correns, Erich von Tschermak | [Wikipedia, Gregor Mendel](https://en.wikipedia.org/wiki/Gregor_Mendel); [NIH / PMC](https://www.ncbi.nlm.nih.gov/pmc/) | Three European botanists independently rediscovered Mendel's laws in 1900, 16 years after his death (1884). |
| 1936 Fisher controversy (*"Has Mendel's work been rediscovered?"*, *Annals of Science*) | [Wikipedia, Mendel–Fisher controversy](https://en.wikipedia.org/wiki/Mendel%E2%80%93Fisher_controversy); [University of Adelaide](https://www.adelaide.edu.au/) | Fisher applied chi-square tests and concluded Mendel's deviations from expected ratios were unusually small ("too good to be true"). Later authors (e.g. Sewall Wright, A.W.F. Edwards) debated unconscious bias, stopping rules, and progeny-test variance. |

### Physics / genetics rule

Each parent carries two discrete alleles (`Y` dominant yellow, `y` recessive green). Each gamete receives one allele chosen independently at random with probability 1/2 from each parent. Offspring phenotype is yellow for `YY`, `Yy`, or `yY`, and green for `yy`. Under blending inheritance (the imagined pre-Mendelian world), crossing yellow and green would produce an intermediate yellow-green colour that stays blended rather than reappearing pure green in F2.

## Rutherford and the gold foil

Verified via `search_web` on 2026-12-30.

### History (EN / VI summary)
- **EN:** In 1909, Hans Geiger and undergraduate Ernest Marsden, working under Ernest Rutherford at the University of Manchester, measured alpha particles reflected backward by thin metal foils (*Proceedings of the Royal Society* A, Vol. 82, pp. 495–500, July 1909). For a platinum reflector, roughly 1 in 8,000 incident alpha particles bounced back by more than 90°. This contradicted J.J. Thomson's "plum pudding" model, in which positive charge was spread smoothly across the whole atom. In May 1911, Rutherford published the nuclear model (*Philosophical Magazine*, Series 6, Vol. 21, pp. 669–688), deriving the scattering distribution proportional to $1/\sin^4(\theta/2)$. In 1913, Geiger and Marsden confirmed those laws in detail across metals and thicknesses. Decades later (Cambridge, 1936; printed 1938), Rutherford recalled the shock as firing a 15-inch shell at a piece of tissue paper and having it bounce back.
- **VI:** Năm 1909, Hans Geiger và sinh viên Ernest Marsden, làm việc dưới sự hướng dẫn của Ernest Rutherford tại Đại học Manchester, đo các hạt alpha bị phản xạ ngược lại bởi các lá kim loại mỏng (*Proceedings of the Royal Society* A, Tập 82, tr. 495–500, tháng 7/1909). Với tấm bạch kim (platinum), cứ khoảng 8.000 hạt alpha bắn vào thì có chừng 1 hạt bật ngược hơn 90°. Kết quả này trái hẳn với mẫu "bánh mận" của J.J. Thomson, nơi điện tích dương trải đều khắp nguyên tử. Tháng 5/1911, Rutherford công bố mẫu nguyên tử có hạt nhân (*Philosophical Magazine*, Tập 21, tr. 669–688), suy ra quy luật phân bố tán xạ tỉ lệ với $1/\sin^4(\theta/2)$. Năm 1913, Geiger và Marsden đo đạc kiểm chứng chi tiết các quy luật đó. Nhiều năm sau (tại Cambridge năm 1936, in năm 1938), Rutherford ví cú sốc ấy giống như bắn một viên đạn pháo 15 inch vào tờ giấy lụa rồi nó bật ngược lại trúng mình.

| Value or claim | Source | What the source says |
|---|---|---|
| Geiger & Marsden (1909), *"On a Diffuse Reflection of the α-Particles"*, *Proc. R. Soc.* A 82(557), pp. 495–500 (31 July 1909) | [UFRJ PDF snippet](https://www.ufrj.br/) & bibliographic records | Quotes: "about 1 in 8000 was reflected" off a platinum reflector under the described conditions. |
| Rutherford (May 1911), *"The Scattering of α and β Particles by Matter and the Structure of the Atom"*, *Phil. Mag.* Series 6, Vol. 21, pp. 669–688 | [Wikipedia, Rutherford scattering](https://en.wikipedia.org/wiki/Rutherford_scattering); [University of Tübingen](https://www.uni-tuebingen.de/) | Proposed concentrated positive central charge (nucleus) and derived $1/\sin^4(\theta/2)$ scattering law. |
| Geiger & Marsden (1913), *"The Laws of Deflexion of α Particles through Large Angles"*, *Phil. Mag.* | [Wikipedia, Rutherford scattering](https://en.wikipedia.org/wiki/Rutherford_scattering) | Verified dependence on angle, foil thickness, atomic weight, and alpha velocity. |
| "15-inch shell at a piece of tissue paper" quote (1936 Cambridge lecture, published 1938 in *Background to Modern Science*) | [Internet Archive](https://archive.org/); [Today in Science](https://todayinsci.com/) | Rutherford recalled the 1909 backscattering as "almost as incredible as if you fired a 15-inch shell at a piece of tissue paper and it came back and hit you." |
| Scale: atom radius ~ $10^{-10}$ m; gold nucleus radius ~ $7 \times 10^{-15}$ m (roughly 10,000–20,000× smaller in diameter) | [Wikipedia, Rutherford scattering](https://en.wikipedia.org/wiki/Rutherford_scattering) | Virtually all atomic mass sits inside a tiny dense core; the nucleus is drawn far larger than true scale in this simulation. |

### Physics formula

Classical hyperbolic Coulomb scattering of an alpha particle (charge $+2e$, mass $m_\alpha$) off a fixed gold nucleus (charge $+Ze$, $Z = 79$):
$$\tan\!\left(\frac{\theta}{2}\right) = \frac{d_0}{2b}, \qquad d_0 = \frac{2 Z e^2}{4\pi\varepsilon_0 E_k}$$
where $b$ is the impact parameter (sideways offset from the nucleus) and $d_0$ is the distance of closest approach for a head-on collision ($b = 0$, $\theta = 180^\circ$). Exact trajectory in polar coordinates $(r, \phi)$ follows the hyperbola with eccentricity $\varepsilon = \sqrt{1 + (2b/d_0)^2}$. For the imagined Thomson "plum pudding" sphere of uniform charge radius $R$, the maximum deflection from a single gold atom is tiny (a fraction of a degree), so alpha particles pass nearly straight through.
