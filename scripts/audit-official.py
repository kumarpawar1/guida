"""Independently verify the shipped question index against the original Ministry PDF.
Usage: python scripts/audit-official.py /path/to/Conseguimento-A-B-Italiano.pdf
Install the optional, versioned audit dependencies from tests/audit-requirements.txt.
The input PDF is used locally and is not included in the repository or release.
"""
from pathlib import Path
import argparse
import fitz, json, re, hashlib, base64, collections, unicodedata, io
from PIL import Image
P=Path(__file__).resolve().parents[1]/'shared/content'
parser=argparse.ArgumentParser(description=__doc__)
parser.add_argument('pdf',type=Path)
args=parser.parse_args()
metadata=json.loads((P/'official-source.json').read_text())
assert hashlib.sha256(args.pdf.read_bytes()).hexdigest()==metadata['pdf_sha256'],'Unrecognized Ministry PDF edition; re-audit before updating metadata.'
doc=fitz.open(args.pdf)
official={}; files={}; raw_cache={}; page_errors=[]; unique_images=collections.Counter()
def digest(s):return hashlib.sha256(s).hexdigest()
for i,page in enumerate(doc):
 d=page.get_text('dict')
 lines=[]
 for b in d['blocks']:
  if b['type']!=0:continue
  for line in b['lines']:
   text=''.join(s['text'] for s in line['spans']).strip()
   if text:lines.append((line['bbox'],text))
 words=page.get_text('words')
 ids=sorted((w[1],w[4]) for w in words if w[0]<35 and re.fullmatch(r'\d{5}',w[4]))
 answers=sorted((w[1],w[4]) for w in words if 345<w[0]<435 and w[4] in ('VERO','FALSO'))
 # per-row question and image alignment is independent of upstream ordering
 images=[b for b in d['blocks'] if b['type']==1 and b['bbox'][0]>440]
 if len(ids)!=len(answers):page_errors.append((i,'count',len(ids),len(answers)))
 for k,(y,n) in enumerate(ids):
  if n in official:raise ValueError(n)
  end=ids[k+1][0]-2 if k+1<len(ids) else 830
  keys=[a for ay,a in answers if abs(ay-y)<3]
  candidates=sorted((round(w[1],1),w[0],w[4]) for w in words if 70<w[0]<354.9 and y-2<=w[1]<end)
  fragments=[]; last=y
  for yy in sorted({v[0] for v in candidates}):
   line=[v for v in candidates if v[0]==yy]
   if yy-last>11 or not 76.5<=line[0][1]<=79:break
   if ' '.join(v[2] for v in line).startswith('Testo domanda'):break
   fragments.extend(line);last=yy
  matching=[b for b in images if abs(b['bbox'][1]-y)<4]
  if len(keys)!=1 or not fragments or len(matching)>1:page_errors.append((i,n,len(keys),len(fragments),len(matching)))
  if len(keys)!=1 or not fragments:continue
  im=None
  if len(matching)==1:
   b=matching[0]; data=b['image']; ext=b['ext']
   # Decode original pixels and write stable PNG, excluding the unrelated header logo.
   raw=digest(data)
   if raw not in raw_cache:
    # Preserve the embedded JPEG / PNG bytes. Only unsupported formats are
    # losslessly encoded as PNG. No resampling, labelling or generated content.
    if ext not in ('jpeg','png','gif'):
     with Image.open(io.BytesIO(data)) as img:
      buf=io.BytesIO();img.convert('RGB').save(buf,format='PNG');data=buf.getvalue()
     ext='png'
    im=digest(data);raw_cache[raw]=im;files[im]='data:image/'+ext+';base64,'+base64.b64encode(data).decode()
   im=raw_cache[raw]
  official[n]={'page':i+1,'text':' '.join(t for _,_,t in fragments),'answer':keys[0],'image':im}
 print('.',end='',flush=True) if i%100==0 else None
print('\nExtracted',len(official),'images',sum(bool(x['image']) for x in official.values()),'unique',len(files),'errors',len(page_errors),page_errors[:15])
assert len(official)==metadata['questions'] and not page_errors
assert sum(bool(r['image']) for r in official.values())==metadata['illustrated_questions']
assert len(files)==metadata['distinct_exam_images']
index=json.loads((P/'official-index.json').read_text())
assert index.keys()==official.keys()
for n,r in official.items():
 normalized=''.join(c.lower() for c in unicodedata.normalize('NFKC',r['text']) if c.isalnum())
 assert index[n]=={'text_sha256':digest(normalized.encode()),'answer':r['answer'],'page':r['page'],'image_sha256':r['image']},n
print('PASS independent ministry PDF audit:',len(index),'IDs, normalized wording, correct answers, source pages and exact image hashes')
