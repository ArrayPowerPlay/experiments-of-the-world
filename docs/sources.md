# Sources

Every number used by the simulation, where it comes from, and what the page really says.
All pages were opened and read on 2026-12-23. **Estimate** = chosen by us; there is no direct source for that exact number.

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
