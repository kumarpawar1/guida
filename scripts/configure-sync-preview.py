"""Configure a separate synthetic pilot web output; never edits source or production defaults."""
from pathlib import Path
from urllib.parse import urlparse
import argparse, json, re
root=Path(__file__).resolve().parents[1]
parser=argparse.ArgumentParser()
parser.add_argument('--endpoint',required=True,help='Exact approved HTTPS Worker origin (no paths, query or secrets)')
parser.add_argument('--chunked-v2',action='store_true',help='Opt in to the separate 5 MiB synthetic protocol')
parser.add_argument('--confirm-synthetic-pilot',action='store_true',required=True)
args=parser.parse_args()
u=urlparse(args.endpoint)
if u.scheme!='https' or not re.fullmatch(r'[a-z0-9](?:[a-z0-9.-]*[a-z0-9])?',u.netloc) or u.path or u.params or u.query or u.fragment or not u.hostname.endswith('.workers.dev'):
 raise SystemExit('Expected exact HTTPS workers.dev origin')
dist=root/'web/dist'
cfg=dist/'sync-config.js'
assert cfg.is_file() and "endpoint:''" in cfg.read_text() and json.loads((dist/'data/edition.json').read_text())['edition']=='community'
for f in (dist/'index.html',dist/'_headers'):
 text=f.read_text(); assert text.count("connect-src 'self';")==1
 f.write_text(text.replace("connect-src 'self';","connect-src 'self' "+args.endpoint+";"))
cfg.write_text('/* AGPL-3.0-or-later; closed synthetic pilot configuration. */\nconst GuidaSyncConfig=Object.freeze({endpoint:'+json.dumps(args.endpoint)+',protocol:'+json.dumps('chunked-v2' if args.chunked_v2 else 'v1')+'});\n')
print('Synthetic pilot staged. Run build-web.sh again to fingerprint the output; do not deploy without review.')
