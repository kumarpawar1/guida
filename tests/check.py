"""Validate generated course, licensing boundary, quiz key uniqueness and cross-client parity."""
from pathlib import Path
import base64, json, zipfile, re, sys, hashlib, unicodedata
from jsonschema import Draft202012Validator,FormatChecker
from urllib.parse import urlparse
root=Path(__file__).resolve().parents[1]
a=root/'android/app/src/main/assets'
w=root/'web/dist'
def load(rel):return json.loads((w/rel).read_text())
def data(k):return load('data/'+k+'.json')
for f in (root/'shared/static').rglob('*'):
 if f.is_file():
  rel=f.relative_to(root/'shared/static')
  assert (w/rel).read_bytes()==(a/rel).read_bytes(),rel
for rel in ['data/bank.json','data/audit.json','data/edition.json']:
 assert (w/rel).read_bytes()==(a/rel).read_bytes(),rel
for name in ['bank','journey']:
 schema=json.loads((root/f'shared/schemas/{name}.schema.json').read_text())
 Draft202012Validator.check_schema(schema)
 Draft202012Validator(schema,format_checker=FormatChecker()).validate(data(name))
j=data('journey')
assert j['verified']<j['reviewAfter']
assert [s['id'] for s in j['steps']]==list(range(1,20))
for s in j['steps']:
 assert all(i<s['id'] for i in s['after'])
 assert all(i in j['sources'] for i in s['sources'])
 assert all(i in j['items'] for i in s['documents'])
for src in j['sources'].values():assert urlparse(src['url']).scheme=='https',src['title']
assert len({f['id'] for f in j['fees']})==len(j['fees'])
assert (root/'mcp/src/flow.js').read_bytes()==(w/'flow.js').read_bytes()
assert (root/'mcp/data/journey.json').read_bytes()==(a/'data/journey.json').read_bytes()
for filename in ('app.js','videos.js','practice.js'):
 assert data('edition')['version'] in (a/filename).read_text(), 'Inconsistent Android version in '+filename
if '--public' in sys.argv:
 for client in (a,w):
  assert 'github.com/kumarpawar1/guida' in (client/'app.js').read_text()
fig=data('figures')
ids=set();study=data('study')
for group in data('bank'):
 assert not group['image'] or group['image'] in fig
 assert group['topic'] in study['reviews']
 for row in group['statements']:
  assert row['number'] not in ids
  ids.add(row['number'])
  for f in ['explanation','explanation_it','english_translation','italian_text']:assert row[f].strip()
assert len(data('videos'))==31 and sum(len(v['chapters']) for v in data('videos'))==265
for v in data('videos'):
 assert re.fullmatch('[a-zA-Z0-9_-]{11}',v['id'])
 times=[x[0] for x in v['chapters']]
 assert times==sorted(set(times)) and 0<=times[0]<=times[-1]<v['duration']
 assert all(c[1].strip() and c[2].strip() for c in v['chapters'])
for img in load('manifest.webmanifest')['icons']:
 p=w/img['src']
 assert p.is_file() and p.read_bytes()[:4]==b'\x89PNG'
if '--public' in sys.argv:
 assert data('edition')['edition']=='community'
 official=[r for g in data('bank') for r in g['statements'] if r.get('official',True)]
 assert len(official)==7020 and len(ids)==7070 and sum(bool(r['exam_image']) for r in official)==3919
 assert len({r['exam_image'] for r in official if r['exam_image']})==407
 assert not any(w.rglob('*.pdf'))
 assert set(fig)==set(json.loads((root/'shared/FIGURES.json').read_text()))
 registry=json.loads((root/'shared/FIGURES.json').read_text())
 for k,src in fig.items():
  b=base64.b64decode(src.split(',')[1],validate=True)
  assert hashlib.sha256(b).hexdigest()==registry[k]['sha256'],k
  if src.startswith('data:image/svg+xml;base64,'):
   assert not re.search(rb'<script|<foreignObject|javascript:|<!ENTITY',b,re.I),k
  else:
   assert src.startswith(('data:image/png;base64,','data:image/jpeg;base64,','data:image/gif;base64,')),k
   assert 'official exam image' in registry[k]['basis'],k
 source_index=json.loads((root/'shared/content/official-index.json').read_text())
 assert len(source_index)==7020 and set(source_index)=={r['number'] for r in official}
 for r in official:
  expected=source_index[r['number']]
  normalized=''.join(c.lower() for c in unicodedata.normalize('NFKC',r['italian_text']) if c.isalnum())
  assert hashlib.sha256(normalized.encode()).hexdigest()==expected['text_sha256']
  assert r['answer']==expected['answer'] and r['source_page']==expected['page']
  if r['exam_image']:
   assert 'official exam image' in registry[r['exam_image']]['basis'],r['number']
   assert registry[r['exam_image']]['sha256']==expected['image_sha256'],r['number']
  else:assert expected['image_sha256'] is None

 assert len(json.loads((root/'shared/content/figure-audit.json').read_text())['records'])==541
 assert hashlib.sha256((root/'shared/content/official-questions.json').read_bytes()).hexdigest()==data('audit')['quiz_entries_sha256']

 with zipfile.ZipFile(w/'Guida.zip') as z:
  assert z.testzip() is None
  assert not any(x.lower().endswith(('.pdf','.apk','.keystore','.jks')) for x in z.namelist())
  assert z.read('dist/data/bank.json')==(w/'data/bank.json').read_bytes()
  assert z.read('dist/data/figures.json')==(w/'data/figures.json').read_bytes()
  assert b'<script src=' not in z.read('Guida.html')
for rel in ['data/words.json','data/videos.json','flow.js']+(['data/study.json'] if '--public' in sys.argv else []):
 assert (w/rel).read_bytes()==(root/'shared/static'/rel).read_bytes()
print('PASS',len(ids),'IDs,',len(fig),'pictures, 31 video lessons, 265 chapters, 19 stages,',len(j['sources']),'sources and cross-client parity')

