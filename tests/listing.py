"""Validate store listing and prove it refers to the current native build."""
from pathlib import Path
import hashlib, re, yaml
root=Path(__file__).resolve().parents[1]
code=re.search(r'versionCode\s+(\d+)', (root/'android/app/build.gradle').read_text()).group(1)
version=re.search(r"versionName\s+'([^']+)'", (root/'android/app/build.gradle').read_text()).group(1)
icon=hashlib.sha256((root/'shared/static/assets/icon-512.png').read_bytes()).digest()
for locale in ('en-US','it-IT'):
 base=root/'fastlane/metadata/android'/locale
 for name,lim in [('title.txt',50),('short_description.txt',80),('full_description.txt',4000),(f'changelogs/{code}.txt',500)]:
  assert 0<len((base/name).read_text().strip())<=lim, (locale,name)
 assert hashlib.sha256((base/'images/icon.png').read_bytes()).digest()==icon
metadata=yaml.safe_load((root/'packaging/fdroid/org.guida.patenteb.community.yml.example').read_text())
b=metadata['Builds'][-1]
assert str(b['versionCode'])==code and str(b['versionName'])==version and b['commit']==f'v{version}'
assert b['disable'] and metadata['AutoUpdateMode']=='None' and metadata['UpdateCheckMode']=='None'
print('PASS bilingual Fastlane metadata, icon identity, version code and disabled F-Droid draft')
