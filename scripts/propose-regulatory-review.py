"""Trusted scheduled job: propose a digest-only observation PR, never edit rules."""
import json, os, re, subprocess, sys
from pathlib import Path
assert os.environ.get('GITHUB_ACTIONS')=='true' and os.environ.get('GITHUB_REF')=='refs/heads/main'
report=json.loads(Path(sys.argv[1]).read_text())
changes={k:v for k,v in report['sources'].items() if v['status'] in ('changed','baseline-needed','unavailable')}
if not changes:print('No source changes or access failures');raise SystemExit(0)
assert all(re.fullmatch(r'[A-Za-z0-9_]+',k) for k in changes)
def run(*a,check=True):return subprocess.run(a,check=check,text=True,stdout=subprocess.PIPE).stdout.strip()
open_pr=json.loads(run('gh','pr','list','--state','open','--json','headRefName','--limit','50'))
if any(x['headRefName'].startswith('review/regulatory-') for x in open_pr):print('An observation PR is already awaiting review');raise SystemExit(0)
rid=os.environ['GITHUB_RUN_ID'];assert rid.isdigit()
branch='review/regulatory-'+rid
path=Path('docs/regulations/watch/pending-observation.json')
# Only public ids, fixed statuses and digests; never carry fetched page text or a new URL.
path.write_text(json.dumps({'run_id':rid,'status':'review-required','sources':{k:{'status':v['status'],'sha256':v.get('sha256'),'method':v.get('method')} for k,v in changes.items()}},indent=2)+'\n')
body='A monitored official source changed, needs a baseline, or is temporarily unavailable. Review the scheduled run artifact and check the official publication, jurisdiction, legal status and effective date. This PR changes only observed source digests, not rules, fees, questions or deadlines. Do not merge as a verified regulatory update.'
run('git','config','user.name','guida-source-watch[bot]');run('git','config','user.email','guida-source-watch[bot]@users.noreply.github.com')
run('git','switch','-c',branch);run('git','add',str(path));run('git','commit','-m','Observe official source changes; require review')
run('gh','auth','setup-git')
try:
 run('git','push','origin',branch)
 print(run('gh','pr','create','--head',branch,'--base','main','--title','Review official driving source observations','--body',body))
except subprocess.CalledProcessError:
 print('Repository settings prevented an automatic review PR.')
 print(run('gh','issue','create','--title','Review official driving source observations','--body',body+' Run ID: '+rid))
