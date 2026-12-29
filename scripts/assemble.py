"""Assemble both clients and prepare the MCP inputs from the same reviewed sources."""
from pathlib import Path
import argparse, csv, hashlib, json, shutil, zipfile, re
ROOT=Path(__file__).resolve().parents[1]
A=ROOT/'android/app/src/main/assets'
W=ROOT/'web/dist'
M=ROOT/'mcp'
SRC=ROOT/'shared/static'
PRIVATE_HASH="8d601a9dd7603d2bf80c35efac6e1d3ae8dd4e7b09632b321d144d52988fd277"
def package(data):
 return (json.dumps(data,ensure_ascii=False,separators=(',',':'))+'\n').encode()
def course():
 topics=list(json.loads((SRC/'data/study.json').read_text())['reviews'])
 result=[]
 for row in csv.reader((ROOT/'shared/content/concepts.psv').read_text().splitlines(),delimiter='|'):
  if not row or row[0].startswith('#'):continue
  t,svg,ti,te,fi,fe,wi,we=row
  i=int(t)
  statements=[]
  for ok,it,en in [(True,ti,te),(False,fi,fe)]:
   statements.append(dict(number=str(80000+i*2+int(not ok)), italian_text=it, english_translation=en,
      answer='VERO' if ok else 'FALSO',explanation_it=wi,explanation=we,official=False))
  result.append(dict(id=90000+i,topic=topics[i],
     image='domandeb_images/'+svg+'.svg' if svg!='-' else None,statements=statements))
 assert [c['topic'] for c in result]==topics and len(topics)==25
 return result
def patch(path,original,repl):
 s=path.read_text()
 if original not in s:raise RuntimeError('Source marker missing in '+str(path)+' '+original[:45])
 path.write_text(s.replace(original,repl))
def sync(dest,overlay):
 # These are generated folders. Refuse symlinks, never delete an arbitrary path.
 if dest.is_symlink() or not dest.resolve().is_relative_to(ROOT):raise RuntimeError(str(dest))
 if dest.exists():shutil.rmtree(dest)
 shutil.copytree(SRC,dest)
 shutil.copytree(ROOT/overlay,dest,dirs_exist_ok=True)
def assemble(private=None,clients_only=False):
 if private:
  if hashlib.sha256(private.read_bytes()).hexdigest()!=PRIVATE_HASH:raise ValueError('Unrecognised private source pack')
  if private.resolve().is_relative_to(ROOT):raise ValueError('Keep private material outside the repository')
  with zipfile.ZipFile(private) as z:
   extras={name:z.read('Guida/app/src/main/assets/'+name) for name in ['plates.js','data/study.json','data/bank.json','data/TT2112.pdf','data/figures.json','data/audit.json']}
 else:
  official=json.loads((ROOT/'shared/content/official-questions.json').read_text())
  extras={'data/bank.json':package(official+course()),'data/audit.json':(ROOT/'shared/content/official-source.json').read_bytes()}
 for dest,overlay in [(A,'android/ui'),(W,'web/ui')]:
  sync(dest,overlay)
  for key,value in extras.items():(dest/key).write_bytes(value)
  if not private:
   patch(dest/'app.js','The complete Android source accompanies the installer in Guida-Android-Source.zip.',"<a href='https://github.com/kumarpawar1/guida/releases' rel='noopener'>Download source · Codice sorgente</a>") if dest==A else None
   if dest==A:
    patch(dest/'journey-pdf.js','if(db.sources.tt.url!==baseLink)',"return note('Download the official TT2112 and follow the field guide. A blank form is not bundled with Community. Use the web edition to fill your own matching copy.~Scarica il TT2112 dal Portale. Nella versione web puoi compilare la tua copia compatibile.')+links(['tt']);\n  if(db.sources.tt.url!==baseLink)")
    patch(dest/'journey.js','Fill TT2112~Compila TT2112','Get TT2112~Scarica TT2112')
   else:
    patch(dest/'journey-pdf.js',"return box('TT2112 · B',","return box('TT2112 · B',links(['tt'])+note('Choose your own blank TT2112 downloaded from the Portal. The template is checked and filled locally.~Seleziona il TT2112 vuoto scaricato dal Portale. Verifica e compilazione avvengono sul dispositivo.')+'<input id=\"j-f-template\" type=\"file\" accept=\"application/pdf\" aria-label=\"TT2112 PDF\">'+")
    patch(dest/'journey-pdf.js',"window.OFFLINE?LicenceBrowser.from64(window.OFFLINE.tt2112):await (await fetch('data/TT2112.pdf')).arrayBuffer()","await localTemplate()")
    patch(dest/'journey-pdf.js','async function create(ctx){',"""async function localTemplate(){
  const f=document.getElementById('j-f-template')?.files?.[0];
  if(!f||f.size>3000000)throw Error('TT2112');
  const bytes=await f.arrayBuffer();
  const sum=Array.from(new Uint8Array(await crypto.subtle.digest('SHA-256',bytes)),b=>b.toString(16).padStart(2,'0')).join('');
  if(sum!=='9a800dd1b8b122a5cef979a733367a926957e1d21121d01d5850de53785f8d1b')throw Error('TT2112');
  return bytes
 }
 async function create(ctx){""")
  (dest/'data/edition.json').write_bytes(package({'edition':'personal' if private else 'community','version':'5.0.0','officialBank':True,'officialQuestions':7020,'additionalPractice':0 if private else 50}))
  if not private:patch(dest/'core.js',"STORE='guida.v1'","STORE='guida.community.v1'")
 if not private:patch(W/'journey-browser.js',"dbName='guida.licence.v1'","dbName='guida.community.licence.v1'")
 if clients_only:return
 (M/'data').mkdir(exist_ok=True)
 for file in ['art','catalog.json']:
  entry=M/'data'/file
  if entry.is_dir():shutil.rmtree(entry)
  elif entry.exists():entry.unlink()
 for folder in [M/'dist',ROOT/'web/regulations']:
  if folder.is_dir():shutil.rmtree(folder)
 shutil.copytree(ROOT/'docs/regulations',ROOT/'web/regulations')
 shutil.copy(A/'flow.js',M/'src/flow.js')
 for name in ('coach-core.js','scenarios.js'):shutil.copy(A/name,M/'src'/name)
 shutil.copy(A/'data/journey.json',M/'data/journey.json')
 print('Prepared',('personal' if private else 'community'),'web, Android and MCP inputs')
if __name__=='__main__':
 parser=argparse.ArgumentParser()
 parser.add_argument('--personal-pack',type=Path,help='Private, never deploy this output')
 parser.add_argument('--clients-only',action='store_true')
 args=parser.parse_args()
 assemble(args.personal_pack,args.clients_only)

