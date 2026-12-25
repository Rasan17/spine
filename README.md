# Spine fixation studio

Version 1.6.2, 25 December 2026. Model of spinal fracture fixation, occiput to sacrum.

**Open the app: https://rasan17.github.io/spine/**

**For education and research only. Not validated. Not for clinical use or clinical decision-making.**

Concept, clinical question and direction: Ganesalingam Narenthiran MB ChB FEBNS FRCS(SN), neurosurgeon, g.narenthiran@gmail.com. Modelling code written with Claude (Anthropic). Some features come from an earlier simulator made with ChatGPT.

**© 2026 Ganesalingam Narenthiran. All rights reserved.** See COPYRIGHT.txt.

When the version changes, update index.html, `VERSION` in app.js, CITATION.cff and this file.

| File | What it holds |
|---|---|
| index.html | Page, styles, methods and references |
| model.js | Biomechanics: stiffness, fracture, rods, screws, scores, checks |
| fractures.js | Fractures that are drawn and classified but not calculated: C1, C2, sacrum, A0 and facet types, with the reason and published guidance |
| approaches.js | Established ways to treat each fracture, with when, when not, references and what to draw |
| anatomy.js | Procedural vertebra and fracture-fragment shapes |
| app.js | 3D view and controls |
| measure.js | Reads the CT export or STL files and measures each vertebra |
| slicer_export.py | Run in 3D Slicer to export segmented vertebrae |
| slicer-script.js | Copy of that script for the page; rebuild with `python3 build-script.py` |
| test-import.js | `node test-import.js` imports a synthetic spine of known shape and compares |
| test-regions.js | `node test-regions.js` checks default screws at every level and solves each example region |
| test-fractures.js | `node test-fractures.js` solves every type at every level and checks that types without an analysis give no result |
| test-front.js | `node test-front.js` compares the front plate, cages, front-and-back fixation and transfacet screws with published cadaver tests |
| test-screws.js | `node test-screws.js` checks core, thread, taper and head settings, and that the usual screw is unchanged |
| test-safety.js | `node test-safety.js` checks artery and root distances, loosening, endplates and C1 to C2 motion |
| test-approaches.js | `node test-approaches.js` draws every approach for every fracture at every level, and checks that the special implants stay in bone |
| test-model.js | `node test-model.js` prints every fracture type against every construct |

You can also open index.html in a browser (needs internet for three.js and the font).
Calibration values and pass marks are at the top of model.js and in `springs()`, `implants()` and `checks()`.

Levels are in `ALL` in model.js; `setRange(top, bottom)` fills `L` with the chosen region. The axial and sagittal planner, the pinned plan and the CSV export are in app.js, each under its own heading.

The CSV needs the `downloads` capability when the page runs as an artifact. Opened as a file or from a local server it uses an ordinary download.

`verification/` holds the checks against CalculiX and published cadaver tests, with their results.

## Which fractures are calculated

| Level | Calculated | Drawn and classified only, no stability result |
|---|---|---|
| C1 | None | Gehweiler (Jefferson) 1 to 5, transverse ligament tear, C1 on C2 dislocation |
| C2 | None | Peg I, IIA, IIB, IIC, III; hangman's I, II, IIa, III, atypical; body of C2 |
| C3 to C7 | AO A1 to A4, B1, B2 (three patterns), B3, C | AO A0, F1 to F4 |
| T1 to L5 | AO A1 to A4, B1, B2 (three patterns), B3, C | AO A0 |
| Sacrum | None | AO sacral A1 to A3, B1 to B3, C0 to C3 |

The app gives the reason beside each fracture it cannot assess. Fractures of the occipital condyles are not included.

## Approaches and screw types

The Surgery tab lists established options for each fracture: from the front, from behind, both, or without surgery. The labels Often used, Alternative and Usually avoided are this app's reading of the cited sources, not a guideline.

| Level | Screw types |
|---|---|
| C1 | Lateral mass, through the arch |
| C2 | Pedicle, pars, laminar, transarticular C1–2 |
| C3 to C6 | Lateral mass, pedicle, transfacet |
| C7 | Pedicle, lateral mass, laminar, transfacet to T1 |
| T1 to S1 | Pedicle |

Front plate and cages are calculated from C3 to L5. Peg screws, the C1 bar and the pelvic screws are only drawn. The vertebral arteries and nerve roots follow average paths, not a patient’s.

## Screw properties

| Property | Can be set for | Changes the results |
|---|---|---|
| Length, outer diameter | Each screw | Yes: hold and bending |
| Inner (core) diameter | Each screw, 50 to 85% of the outer diameter | Yes: bending, stiffness, and an estimate of hold |
| Core shape, cylindrical or tapered | Each screw | Yes: bending. No credit for hold |
| Thread spacing (pitch) | Each screw | No, drawn only. Published pull-out tests disagree |
| Head: fixed angle, polyaxial, uniplanar | All screws or each screw | Yes: stiffness |

Evidence and checks are in `verification/SCREWS.md`.

## Safety and longer-term checks

| Part | What the app gives | What it does not give |
|---|---|---|
| Vertebral artery, C1 to C7, and nerve roots, C4 to L5 | Distance from each screw, with an example of a high-riding artery at C2 | A patient's own anatomy |
| Screw loosening, T1 to L5 | Load as a share of the load that loosened screws in tests, and a what-if with every screw loose | Time to loosening |
| Endplate under a cage | Load as a share of the breaking load | How far the cage sinks |
| C1 to C2 motion, peg type II and transverse ligament tears | Motion left, against normal | A stability verdict |

Evidence and checks are in `verification/SAFETY.md`.

## Colours of the rods and screws

Rods are coloured by stress and screws by bending stress, as a share of the assumed limit: grey near 0%, yellow-green about 50%, amber about 80% (caution), red-orange 100% or more (fail). A selected screw keeps a turquoise head. Screw hold in bone is not shown by colour. Untick Display, Colour rods and screws by stress, to turn this off. The limits are assumptions, not clinical thresholds.

## Moving the model

| | Mouse | Mac trackpad | Phone or tablet |
|---|---|---|---|
| Turn | Left-button drag | Click and drag | One finger |
| Pan | Right-button drag, or Shift and drag | Shift or ⌘ and drag | Two fingers together |
| Zoom | Scroll wheel | Two fingers up or down, or pinch | Pinch |

Centre it brings the fracture back to the middle and keeps the angle and zoom. Fit all shows the whole spine. The How to move button in the app shows the same guide.
