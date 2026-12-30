"""Offline-only free-quota dashboard report. Supply aggregate dashboard readings; no API calls."""
import argparse, json, math
from pathlib import Path
DEFAULT_LIMITS={
 'worker_requests_day':100000,'worker_cpu_ms_invocation':10,
 'd1_reads_day':5000000,'d1_writes_day':100000,'d1_database_bytes':500000000,
 'd1_account_bytes':5000000000,'d1_databases':10,'sync_channels':500,
 'backup_envelope_bytes':786432,'pages_builds_month':500,
 'codespaces_core_hours_month':120,'codespaces_storage_gb_month':15,
}
def assess(metrics,limits=DEFAULT_LIMITS):
 rows=[]
 for name,limit in limits.items():
  value=metrics.get(name)
  if value is None:
   rows.append({'metric':name,'limit':limit,'status':'unverified'});continue
  if isinstance(value,bool) or not isinstance(value,(int,float)) or not math.isfinite(value) or value<0:
   raise ValueError(f'Invalid value: {name}')
  ratio=value/limit
  status='stop' if ratio>=1 else 'restrict' if ratio>=.85 else 'review' if ratio>=.7 else 'monitor' if ratio>=.5 else 'normal'
  rows.append({'metric':name,'value':value,'limit':limit,'percent':round(100*ratio,2),'status':status})
 return rows
if __name__=='__main__':
 p=argparse.ArgumentParser(description=__doc__);p.add_argument('metrics',type=Path,help='JSON object with aggregate values from dashboard. Missing metrics are unverified.')
 p.add_argument('--self-test',action='store_true');args=p.parse_args()
 if args.self_test:
  assert [r['status'] for r in assess({'a':49,'b':50,'c':70,'d':85,'e':100,'f':0},{k:100 for k in 'abcdefg'})]==['normal','monitor','review','restrict','stop','normal','unverified'];print('PASS quota thresholds')
 else:
  data=json.loads(args.metrics.read_text());assert isinstance(data,dict)
  assert set(data)<=set(DEFAULT_LIMITS),'Unknown metric; do not include identifiers, tokens or personal data.'
  print(json.dumps({'limits':'published free-plan planning values; confirm account limits; no billing guarantee','metrics':assess(data)},indent=2))
