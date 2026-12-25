# Front plate and cages against cadaver tests

Run `node test-front.js` for the current numbers. Motion left, as % of the intact spine.

Three values in `model.js` were adjusted by hand until the neck results matched: `FK` (hold of a front plate screw), `FT` (its resistance to tilting) and `FJ` (hold of a screw across a facet joint). The neck rows are therefore a fit, not an independent test. The L1 rows were compared afterwards.

| Test | Published | Model |
|---|---|---|
| One-level neck corpectomy, graft and plate (Doğan 2008) | 30 | 33 |
| The same with rods behind (Doğan 2008) | below 5 | 8 |
| Torn C5/6 joint, disc cage and plate (Koh 2001, Duggal 2005, Riesenburger 2012) | 63 to 89 | 64 |
| Torn C5/6 joint, lateral mass screws (same sources) | 17 to 34 | 20 |
| Transfacet screws, flexion-extension / bending / rotation (Tong 2016) | 22 / 9 / 11 | 12 / 11 / 14 |
| Lateral mass rods, same test (Tong 2016) | 9 / 8 / 22 | 8 / 8 / 18 |
| Unstable L1 burst, order of stiffness (Kallemeier 2008) | front and back, back with strut, back, front only | same |

Known gaps:

- Rotation at L1. In the cadavers, back-only and front-only fixation both rotated more than intact, and front-and-back reached intact. The model gives 86%, 141% and 55%, so it overstates fixation from behind.
- Transfacet screws hold flexion-extension better in the model than in the cadavers.
- Cages do not sink into the endplates, and plate screws do not loosen over time.
- C1, C2 and sacral implants are drawn only.

DOIs are in the reference list of index.html, numbers 51 to 55 and 70.
