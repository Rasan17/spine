import json
py = open('slicer_export.py').read()
open('slicer-script.js', 'w').write('/* Copy of slicer_export.py, so that the page can offer it. Rebuild with: python3 build-script.py */\nconst SLICER_SCRIPT = ' + json.dumps(py, ensure_ascii=False).replace('</', '<\\/') + ';\n')
