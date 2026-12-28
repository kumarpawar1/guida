"""Static Guida server with project security headers and a local live-reload mode."""
from http.server import SimpleHTTPRequestHandler,ThreadingHTTPServer
import os,subprocess,time,threading,functools,argparse
from pathlib import Path
src=Path(__file__).resolve().parents[1]
os.chdir(src)
parser=argparse.ArgumentParser()
parser.add_argument('--watch',action='store_true')
parser.add_argument('--port',type=int,default=4173)
parser.add_argument('--host',default='127.0.0.1')
args=parser.parse_args()
revision=0
def watch():
 global revision
 previous=None
 while True:
  current={str(f):f.stat().st_mtime_ns for d in ['web/ui','shared/static','shared/content'] for f in Path(d).rglob('*') if f.is_file()}
  if previous and current!=previous:
   if not subprocess.call(['python3','scripts/assemble.py','--clients-only']) and not subprocess.call(['bash','scripts/build-web.sh']):
    revision+=1
  previous=current
  time.sleep(1)
class Handler(SimpleHTTPRequestHandler):
 def log_message(self,*a):pass
 def list_directory(self):self.send_error(404)
 def end_headers(self):
  for line in Path('web/ui/_headers').read_text().splitlines():
   if line.startswith('  '):self.send_header(*line.strip().split(': ',1))
  super().end_headers()
 def do_GET(self):
  if args.watch and self.path in ('/','/index.html','/reload.js','/revision'):
   if self.path=='/revision':raw=str(revision);mime='text/plain'
   elif self.path=='/reload.js':
    raw='setInterval(async()=>{if(await (await fetch("./revision")).text()!=="'+str(revision)+'")location.reload()},1500)'
    mime='text/javascript'
   else:
    raw=Path('web/dist/index.html').read_text().replace('src="pwa.js"','src="reload.js"')
    mime='text/html; charset=utf-8'
   self.send_response(200);self.send_header('Content-Type',mime);self.end_headers();self.wfile.write(raw.encode());return
  super().do_GET()
if args.watch:threading.Thread(target=watch,daemon=True).start()
ThreadingHTTPServer((args.host,args.port),functools.partial(Handler,directory='web/dist')).serve_forever()
