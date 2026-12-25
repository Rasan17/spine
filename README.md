# Spine fixation studio

Version 1.2.3, 25 December 2026. Model of spinal fracture fixation, occiput to sacrum.

**Open the app: https://rasan17.github.io/spine/**

**For education and research only. Not validated. Not for clinical use or clinical decision-making.**

Concept, clinical question and direction: Ganesalingam Narenthiran MB ChB FEBNS FRCS(SN), neurosurgeon, g.narenthiran@gmail.com. Modelling code written with Claude (Anthropic). Some features come from an earlier simulator made with ChatGPT.

**© 2026 Ganesalingam Narenthiran. All rights reserved.** See COPYRIGHT.txt.

When the version changes, update index.html, `VERSION` in app.js, CITATION.cff and this file.

| File | What it holds |
|---|---|
| index.html | Page, styles, methods and references |
| model.js | Biomechanics: stiffness, fracture, rods, screws, scores, checks |
| anatomy.js | Procedural vertebra and fracture-fragment shapes |
| app.js | 3D view and controls |
| measure.js | Reads the CT export or STL files and measures each vertebra |
| slicer_export.py | Run in 3D Slicer to export segmented vertebrae |
| slicer-script.js | Copy of that script for the page; rebuild with `python3 build-script.py` |
| test-import.js | `node test-import.js` imports a synthetic spine of known shape and compares |
| test-regions.js | `node test-regions.js` checks default screws at every level and solves each example region |
| test-model.js | `node test-model.js` prints every fracture type against every construct |

You can also open index.html in a browser (needs internet for three.js and the font).
Calibration values and pass marks are at the top of model.js and in `springs()`, `implants()` and `checks()`.

Levels are in `ALL` in model.js; `setRange(top, bottom)` fills `L` with the chosen region. The axial and sagittal planner, the pinned plan and the CSV export are in app.js, each under its own heading.

The CSV needs the `downloads` capability when the page runs as an artifact. Opened as a file or from a local server it uses an ordinary download.

`verification/` holds the checks against CalculiX and published cadaver tests, with their results.

## Colours of the rods and screws

Rods are coloured by stress and screws by bending stress, as a share of the assumed limit: grey near 0%, yellow-green about 50%, amber about 80% (caution), red-orange 100% or more (fail). A selected screw keeps a turquoise head. Screw hold in bone is not shown by colour. Untick Display, Colour rods and screws by stress, to turn this off. The limits are assumptions, not clinical thresholds.

## Moving the model

| | Mouse | Mac trackpad | Phone or tablet |
|---|---|---|---|
| Turn | Left-button drag | Click and drag | One finger |
| Pan | Right-button drag, or Shift and drag | Shift or ⌘ and drag | Two fingers together |
| Zoom | Scroll wheel | Two fingers up or down, or pinch | Pinch |

Centre it brings the fracture back to the middle and keeps the angle and zoom. Fit all shows the whole spine. The How to move button in the app shows the same guide.
