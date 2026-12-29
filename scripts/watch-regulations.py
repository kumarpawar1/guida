"""Read-only change detector: digest official publications, never change legal rules.
A changed digest is a request for human review, not a confirmed legal amendment.
"""
import argparse, concurrent.futures, datetime, hashlib, html.parser, json, re, urllib.parse, urllib.request
from pathlib import Path
ROOT=Path(__file__).resolve().parents[1]
J=json.loads((ROOT/'shared/static/data/journey.json').read_text())
O=json.loads((ROOT/'shared/content/official-source.json').read_text())
BASE=ROOT/'docs/regulations/watch/baseline.json'
KEYS=('mit','docs','process','med','tt','pay','payhelp','office','quiz','eight','gazette','newText','examNotice','vehicle')
SOURCES={k:J['sources'][k]['url'] for k in KEYS}
SOURCES.update({'official_pdf':O['source'],'official_index':'https://www.ilportaledellautomobilista.it/web/portale-automobilista/listati-quiz-patenti'})
HOSTS={'mit.gov.it','www.mit.gov.it','www.dgtno.it','www.ilportaledellautomobilista.it','www.gazzettaufficiale.it'}
def allowed(url):
 u=urllib.parse.urlsplit(url)
 return u.scheme=='https' and u.hostname in HOSTS and not u.username and not u.password and u.port in (None,443)
class Redirect(urllib.request.HTTPRedirectHandler):
 def redirect_request(self,req,fp,code,msg,headers,newurl):
  if not allowed(newurl):raise ValueError('redirect outside official allowlist')
  return super().redirect_request(req,fp,code,msg,headers,newurl)
class Visible(html.parser.HTMLParser):
 def __init__(self):super().__init__(convert_charrefs=True);self.skip=0;self.parts=[];self.links=[]
 def handle_starttag(self,tag,attrs):
  if tag in ('script','style','noscript','svg'):self.skip+=1
  if tag=='a' and not self.skip:
   href=dict(attrs).get('href','')
   if ('.pdf' in href.lower() or 'documenti' in href.lower()) and not href.startswith(('javascript:','data:')):self.links.append(href)
 def handle_endtag(self,tag):
  if tag in ('script','style','noscript','svg') and self.skip:self.skip-=1
 def handle_data(self,data):
  if not self.skip:self.parts.append(data)
def fingerprint(data,ctype):
 if data.startswith(b'%PDF-'):return hashlib.sha256(data).hexdigest(),'pdf-bytes'
 if 'html' not in ctype.lower():raise ValueError('unsupported response format')
 p=Visible();p.feed(data.decode('utf-8','replace'))
 text=' '.join(' '.join(p.parts).split())
 if len(text)<100:raise ValueError('short or empty page')
 return hashlib.sha256((text+'\n'+'\n'.join(sorted(set(p.links)))).encode()).hexdigest(),'visible-text-and-document-links'
def inspect(item):
 key,url=item
 try:
  if not allowed(url):raise ValueError('URL not allowlisted')
  with urllib.request.build_opener(Redirect()).open(urllib.request.Request(url,headers={'User-Agent':'Guida public-source change monitor (github.com/kumarpawar1/guida)','Accept':'text/html,application/pdf'}),timeout=30) as r:
   if not allowed(r.geturl()):raise ValueError('final URL not allowlisted')
   data=r.read(40*1024*1024+1)
   if len(data)>40*1024*1024:raise ValueError('response larger than 40 MiB')
   digest,method=fingerprint(data,r.headers.get('Content-Type',''))
   return key,{'url':url,'sha256':digest,'method':method}
 except Exception as e:return key,{'url':url,'error':type(e).__name__}
def compare(base,observed):
 return {k:{**v,'status':'unavailable' if 'error'in v else 'baseline-needed' if k not in base else 'unchanged' if (v['sha256'],v['method'],v['url'])==tuple(base[k].get(x) for x in ('sha256','method','url')) else 'changed'} for k,v in observed.items()}
def main():
 a=argparse.ArgumentParser(description=__doc__);a.add_argument('--output',type=Path,required=True);a.add_argument('--snapshot',action='store_true',help='Write candidate baseline for human review only');args=a.parse_args()
 base=json.loads(BASE.read_text())['sources'] if BASE.exists() else {'official_pdf':{'url':O['source'],'sha256':O['pdf_sha256'],'method':'pdf-bytes'}}
 with concurrent.futures.ThreadPoolExecutor(max_workers=4) as pool:observed=dict(pool.map(inspect,SOURCES.items()))
 result=compare(base,observed)
 args.output.parent.mkdir(exist_ok=True,parents=True)
 doc={'observed_utc':datetime.datetime.now(datetime.timezone.utc).isoformat(),'meaning':'Digest differences and failures require manual review; no regulatory conclusion or changes.','sources':{k:v for k,v in observed.items() if 'error'not in v} if args.snapshot else result}
 args.output.write_text(json.dumps(doc,indent=2,sort_keys=True)+'\n')
 print(json.dumps({k:v['status'] for k,v in result.items()},indent=2))
if __name__=='__main__':main()
