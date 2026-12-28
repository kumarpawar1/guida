"""Fingerprint the deployable course and generate the static-only service worker."""
from pathlib import Path
import json, hashlib, shutil
root=Path(__file__).resolve().parents[1]
dist=root/'web/dist'
template=(root/'web/service-worker.in').read_text()
files=sorted(p.relative_to(dist).as_posix() for p in dist.rglob('*') if p.is_file()
  and p.name not in {'sw.js','404.html','_headers','.nojekyll','Guida.zip'} and p.suffix not in {'.zip','.apk','.map'})
h=hashlib.sha256(template.encode())
for f in files:
 h.update(f.encode()+b'\0'+hashlib.sha256((dist/f).read_bytes()).digest())
assert {'index.html','data/bank.json','data/journey.json','manifest.webmanifest','pdf-lib.js','pwa.js'}<=set(files)
worker=template.replace('__VERSION__',h.hexdigest()[:20]).replace('__FILES__',json.dumps(files))
(dist/'sw.js').write_text(worker)
(dist/'.nojekyll').touch()
print(len(files),'precache assets,',sum((dist/f).stat().st_size for f in files),'bytes',h.hexdigest()[:20])
