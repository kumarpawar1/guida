# SPDX-License-Identifier: AGPL-3.0-or-later
"""Make a single-file study edition and the complete corresponding source ZIP."""
from pathlib import Path
from base64 import b64encode
from zipfile import ZipFile, ZIP_DEFLATED
import json,re
dist=Path('dist')
def inline(f,mime):
 return 'data:'+mime+';base64,'+b64encode((dist/f).read_bytes()).decode()
def read(f):return (dist/f).read_text(encoding="utf-8")
def js_safe(s):return re.sub('</script',r'<\\/script',s,flags=re.I)
def page():
 html=read('index.html').replace('<script src="pwa.js"></script>','').replace('<link rel="apple-touch-icon" href="assets/icon-192.png">','').replace('<link rel="manifest" href="manifest.webmanifest">','')
 # The standalone ZIP inlines its scripts and never runs a service worker.
 html=re.sub(r'<meta http-equiv="Content-Security-Policy" content="[^"]+">', '', html)
 html=html.replace('<link rel="stylesheet" href="styles.css">','<style>'+read('styles.css')+'\n'+read('videos.css')+'\n'+read('atlas.css')+'\n'+read('journey.css')+'</style>')
 html=html.replace('<link rel="stylesheet" href="videos.css">','')
 html=html.replace('<link rel="stylesheet" href="atlas.css">','')
 html=html.replace('<link rel="stylesheet" href="journey.css">','')
 data={key:json.loads(read('data/'+key+'.json')) for key in ('bank','words','study','figures','videos','journey')}
 if (dist/'data/TT2112.pdf').is_file():data['tt2112']=b64encode((dist/'data/TT2112.pdf').read_bytes()).decode()
 raw=json.dumps(data,ensure_ascii=False,separators=(',',':')).replace('<',r'\u003c')
 html=re.sub('<script src="([^"]+)"></script>',lambda m:'<script>'+js_safe(read(m[1]))+'</script>',html)
 html=html.replace('<script>', '<script>'+js_safe(read('pdf-lib.js'))+'</script><script>',1)
 html=html.replace('<script>', '<script>window.OFFLINE='+raw+';</script>\n<script>',1)
 for path,mime in [('assets/dm-sans.woff2','font/woff2'),('assets/guida.svg','image/svg+xml'),('assets/lake.webp','image/webp')]:
  html=html.replace(path,inline(path,mime))
 for path in ['legal/','assets/OFL.txt','data/audit.json']:
  html=html.replace('href="'+path,'href="dist/'+path)
 assert '<script src' not in html and 'href="styles.css"' not in html
 return html
if __name__=='__main__':
 target=dist/'Guida.zip'
 included=['pwa.js','sw.js','index.html','styles.css','manifest.webmanifest','base.js','core.js','coach-core.js','scenarios.js','coach.js','icons.js','ui.js','study-storage.js','sync-client.js','sync-config.js','sync-preview.js','practice.js','app.js','learn.js','backup.js','memory.js','tutor.js','drill.js','phrases.js','gallery.js','plates.js','videos.css','videos.js','video-links.js','atlas.js','atlas-data.js','atlas-art.js','atlas.css','flow.js','journey-browser.js','journey.js','journey-pdf.js','journey.css','pdf-lib.js']
 with ZipFile(target,'w',compression=ZIP_DEFLATED,compresslevel=7) as z:
  z.writestr('Guida.html',page())
  for f in [Path('README.md'),Path('LICENSE'),*sorted(Path('scripts').glob('*.py')),*sorted(Path('scripts').glob('*.mjs')),*sorted(Path('scripts').glob('*.sh')),*sorted(Path('scripts').glob('*.cjs')),*(dist/name for name in included)]:
   z.write(f)
  # Include editable client inputs for AGPL redistribution.
  for folder in ('web/ui','web/scripts','scripts','shared/content','shared/static','docs/regulations','shared/schemas','android/ui','tests'):
   for path in sorted((Path('..')/folder).rglob('*')):
    if path.is_file() and '__pycache__' not in path.parts:z.write(path,'source/'+str(path.relative_to('..')))
  for path in ['web/service-worker.in','LICENSE','README.md','NOTICE.md','shared/FIGURES.json','web/README.md','web/LICENSE']:
   f=Path('..')/path
   if f.exists():z.write(f,'source/'+path)
  for f in sorted(Path('regulations').rglob('*')):
   if f.is_file():z.write(f)
  for sub in ['assets','legal','data']:
   for f in sorted((dist/sub).iterdir()):
    if f.is_file():z.write(f)
 with ZipFile(target) as z:
  assert z.testzip() is None
  print('Verified',len(z.namelist()),'files in',target,target.stat().st_size,'bytes')

