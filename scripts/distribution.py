"""Build installable local-agent extension, dependency inventory and release checksums."""
from pathlib import Path
import hashlib, json, zipfile, shutil
import importlib.metadata as md
root=Path(__file__).resolve().parents[1]
out=root/'out'
m=root/'mcp'
out.mkdir(exist_ok=True)
assert json.loads((root/'web/dist/data/edition.json').read_text())['edition']=='community'
assert len(json.loads((m/'data/catalog.json').read_text())['rows'])==7070
with zipfile.ZipFile(out/'Guida-Community.mcpb','w',compression=zipfile.ZIP_DEFLATED) as z:
 for name in ['manifest.json','README.md','LICENSE','icon.png','dist/server.cjs','data','ui','notices','skills']:
  item=m/name
  for f in sorted(item.rglob('*')) if item.is_dir() else [item]:
   if f.is_file():z.write(f,str(f.relative_to(m)))
with zipfile.ZipFile(out/'Guida-Community.mcpb') as z:
 assert z.testzip() is None and json.loads(z.read('manifest.json'))['server']['entry_point'] in z.namelist()
shutil.copy2(root/'web/dist/Guida.zip',out/'Guida-Web.zip')
components=[]
# Distinct source paths keep the MCP and dependency-rebuild inventories traceable.
for prefix,lock in [('mcp',m/'package-lock.json'),('vendor',root/'packaging/vendor/package-lock.json'),('worker-tests',root/'sync/worker/package-lock.json'),('cloudflare-tools',root/'packaging/cloudflare/package-lock.json')]:
 for path,d in json.loads(lock.read_text())['packages'].items():
  if not path:continue
  name=path.split('node_modules/')[-1];ver=d['version']
  item={'type':'library','name':name,'version':ver,'scope':'optional' if d.get('optional') or d.get('dev') or (prefix=='vendor' and ('esbuild' in name)) else 'required',
   'purl':'pkg:npm/'+name.replace('@','%40')+'@'+ver,'bom-ref':prefix+':'+path}
  licence=d.get('license')
  if licence:item['licenses']=[{'license':{'name':licence}}]
  components.append(item)
for lib,version,licence in [('android-gradle-plugin','8.11.1','Apache-2.0'),('gradle','8.13','Apache-2.0'),('junit','4.13.2','EPL-1.0'),('Lucide','0.468.0','ISC AND MIT'),('DM Sans','variable','OFL-1.1')]:
 components.append(dict(type='library',name=lib,version=version,licenses=[{'license':{'name':licence}}]))
obj={'bomFormat':'CycloneDX','specVersion':'1.5','version':1,'metadata':{'component':{'name':'Guida Community','type':'application','version':'5.0.1'}},'components':components}
(out/'sbom.cdx.json').write_text(json.dumps(obj,indent=2)+'\n')
print('Inventory',len(components),'components')

