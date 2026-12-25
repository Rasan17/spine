# Version 1.6: what was checked

| Part | Check | Result |
|---|---|---|
| C1 to C2 motion | 4 fixations, 4 bending directions, rebuilt in CalculiX 2.23 with solid rods (results-calculix-1.6.txt) | Motion within 0.2%, rod stress within 0.7%, screw bending within 0.2% |
| C1 to C2 motion | C1 lateral mass and C2 pedicle screws against 7 cadavers (Daniel 2017) | Model 38 / 18 / 3% of normal, cadavers 41 / 21 / 8% (flexion-extension / side bending / rotation) |
| C1 to C2 motion in degrees | Robertson 2012: 4.0 / 1.4 / 1.4. Li 2020, no crosslink: 2.1 / 1.3 / 3.2 | Model 8.5 / 1.2 / 1.3. Too much flexion-extension |
| C2 laminar, pars and transarticular screws | No cadaver figures compared | Direction only. Laminar screws held side bending less well with a broken peg (Dmitriev 2009) and transarticular screws held side bending and rotation best (Richter 2002), as in the model. The amounts are not checked |
| Artery and nerve root distances | test-safety.js | Usual screws clear by 1 mm or more; misplaced screws are caught |
| Loosening load | 334 N for 6 mm, +36% for the largest screws (Viezens 2021), 60% in weak bone (Weiser 2017), 1.9 times with cement (Bostelmann 2017, given there as cycles, not load) | Inputs, so agreement is not a test |
| Endplate under a cage | 1764 ± 966 N lumbar (Kwon 2016), 720 N neck (Lu 2019) | Inputs, so agreement is not a test |

## Limits

- The peg injury itself is taken from Daniel 2017. The fixation was not adjusted to match any study.
- CalculiX uses the app's own stiffness for bone, joints and screw heads. It checks that the equations are solved correctly, not that those values are right.
- Loosening and endplate results compare one daily load with one breaking or loosening load. They give no time to failure and no sinking distance.
- "What if every screw had worked loose" leaves 20% of the grip. That figure is assumed.
- Artery and nerve root paths are averages, not a patient's.

## Still not assessed, and why

| Injury | Reason |
|---|---|
| C1 ring, C2 body, hangman's and peg types I and III | No usable cadaver motion data found to set the injury and to check the fixation |
| Sacrum | Published tests measure shift of the whole pelvis under load, which this model does not contain |
| Verdict for peg type II and transverse ligament tears | Healing and movement of the peg decide the outcome; only C1 to C2 motion is given |

DOIs are in the reference list of index.html, numbers 79 to 98. Most were read as abstracts.
