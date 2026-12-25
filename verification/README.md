# Checking the studio against other software
Copy these files to a scratch folder. Make `model_open.js` there: a copy of `../model.js` whose `root.Spine={` line also exports
`stack,rejoin,springs,implants,assemble,back,force,move,rotOf,carry,LOADS`. Then:
- `node dump.js && python3 ccxrun.py`: rebuilds 7 constructs in CalculiX (the copy inside FreeCAD) with solid rods, 5 loads each
- `node dump14.js && python3 ccxrun.py`: the same for 8 constructs with front plates, cages, transfacet screws, changed cores and mixed heads; needs `../fractures.js` too
- `python3 screw.py`: one threaded screw as solid titanium, against the core-only bending used in the app
- `node dump2.js && python3 nl.py`: independent solution with large rotations
- `node sens.js`: 400 runs with five assumed values up to 1.5 times too high or too low
- `node zhao.js`: the Zhao 2015 cadaver set-up
These show that the equations are solved correctly. They do not validate the assumed tissue stiffness.
