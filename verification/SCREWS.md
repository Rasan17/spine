# Screw properties: what was checked

## In CalculiX 2.23

| Check | Result | File |
|---|---|---|
| 8 constructs, 5 loads: front plates, cages, transfacet screws, changed cores, mixed heads | Motion within 1.5%, plate and rod stress and screw bending within 2% | results-calculix-1.5.txt |
| Same screw bent as a solid threaded titanium part, 5 threaded shapes | Highest stress 0.95 to 1.02 times the app's value; stiffness 10 to 21% higher than the app's, because the app ignores the thread | results-screw.txt |

The first check shows that the equations are solved correctly. It uses the app's own stiffness for bone, cages, plate screws and screw heads, so it does not test those values. The thread in the second check is made of rings rather than a spiral, on a coarse mesh, so local stress at the thread root is approximate.

## Pull-out against published tests

| Property | Published | App |
|---|---|---|
| Thread formula | Pull-out followed 0.5 + 0.577 × depth / pitch; slope 1.05, R² 0.947 (Chapman 1996) | Used for core diameter only |
| Smaller core | More hold (Chao 2008). More in 0.15 g/ml foam, no difference in 0.22 (Asnis 1996) | 3.6 mm core in a 6 mm screw +10%; 5.0 mm core −13% |
| Finer thread | More hold (Chapman 1996, Asnis 1996). No clear trend, 1 to 1.75 mm (Ricci 2010). The middle of 1.5, 2.1 and 2.8 mm held best (Addevico 2020) | **Left out. Drawn only** |
| Tapered core | More hold: 17% in pig vertebrae, P<.10 (Abshire 2001); also Chao 2008 | No credit given |
| Tapered 4.0 to 2.5 mm neck screw against a 3.5 mm cylindrical one | 450 against 495 N, ratio 0.91, not significant (Jaipanya 2025) | 0.83, using mean diameters. With thread spacing included it would be 0.98 |
| Head | Fixed heads allowed less flexion and extension than polyaxial, one level above and below (Wang 2012) | Same direction. The amount is assumed |

The amount of change with core diameter comes from one formula fitted in foam. It has not been checked in human bone here. Full texts were not available for most of these papers, so the comparison uses their abstracts.

DOIs are in the reference list of index.html, numbers 71 to 78.
