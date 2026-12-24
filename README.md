# Spine fixation studio

Version 1.1, 24 December 2026. Model of spinal fracture fixation, occiput to sacrum.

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
