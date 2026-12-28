"""Inspect the actual Git index and its exported source, never the owner's documents."""
import re,zipfile,subprocess,pathlib,hashlib,sys,json
from pathlib import Path
src=Path(__file__).resolve().parents[1]
def git(*args):return subprocess.check_output(['git',*args],cwd=src)
paths=[x.decode() for x in git('ls-files','-z').split(b'\0') if x]
forbidden=re.compile(r'(?i)(^|/)(?:\.env[^/]*|node_modules|\.openai|private|\.gradle|local\.properties|credentials[^/]*|bank\.json|catalog\.json|dist|build|art|[^/]*\.(?:apk|aab|mcpb|patente|keystore|jks|pfx|p12|zip|pdf|key|pem|ics|log|db|sqlite|sqlite3|sql\.gz))(/|$)')
secret=re.compile(rb'-----BEGIN (?:[A-Z]+ )?PRIVATE KEY-----|(?<![A-Za-z0-9])(?:github_pat_[A-Za-z0-9_]{55,}|gh[pousr]_[A-Za-z0-9_]{28,}|AKIA[A-Z0-9]{16}|sk-(?:proj-)?[A-Za-z0-9_-]{35,}|AIza[A-Za-z0-9_-]{35})|https?://[^\s/:]+:[^\s/@]{7,}@|libfile_[a-z0-9]{24,}|\.chatgpt\.site',re.I)
for p in paths:
 assert not forbidden.search(p),p
 f=src/p
 assert not f.is_symlink() and f.is_file() and f.stat().st_size<10*1024**2,p
 data=f.read_bytes()
 if secret.search(data):raise SystemExit('Review sensitive pattern in '+p)
 if p.startswith('.github/workflows/'):
  t=data.decode()
  assert 'pull_request_target:' not in t and 'write-all' not in t
  for provider in re.findall(r'uses:\s*([^\s#]+)',t):
   assert re.fullmatch(r'actions/[a-z-]+@[0-9a-f]{40}',provider),provider
for path in ('LICENSE','NOTICE.md','SECURITY.md','AGENTS.md','docs/PHONE.md','CODE_OF_CONDUCT.md','CONTRIBUTING.md'):
 assert path in paths and (src/path).stat().st_size>100,path
if '--index' in sys.argv:
 assert not git('diff','--name-only').strip(),'Unstaged changes'
print('PASS public boundary and secret patterns in',len(paths),'files')

