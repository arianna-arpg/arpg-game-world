"""Produce small offline 3D references without copying the model library."""
import base64
import io
import json
import sys
from pathlib import Path
from PIL import Image

library = Path(sys.argv[1])
rows = json.load(sys.stdin)
refs = {}
for row in rows:
    with Image.open(library / row['preview']) as image:
        image.thumbnail((236, 188), Image.Resampling.LANCZOS)
        buffer = io.BytesIO()
        image.convert('RGB').save(buffer, 'WEBP', quality=83, method=4)
    refs[row['id']] = 'data:image/webp;base64,' + base64.b64encode(buffer.getvalue()).decode('ascii')
json.dump(refs, sys.stdout, separators=(',', ':'))
