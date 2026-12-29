import importlib.util
from pathlib import Path
s=importlib.util.spec_from_file_location('watch',Path(__file__).resolve().parents[1]/'scripts/watch-regulations.py');m=importlib.util.module_from_spec(s);s.loader.exec_module(m)
assert m.allowed('https://www.mit.gov.it/test')
assert not m.allowed('https://www.mit.gov.it.example.org/test')
assert not m.allowed('http://www.mit.gov.it/test')
a=m.fingerprint(b'<html><script>noise</script>'+b'Public content '*20+b'</html>','text/html')
b=m.fingerprint(b'<html><script>new clock</script>'+b'Public content '*20+b'</html>','text/html')
assert a==b
c=m.fingerprint(b'<html>'+b'Public content updated '*20+b'</html>','text/html');assert c!=a
base={'x':{'url':'https://www.mit.gov.it/test','sha256':a[0],'method':a[1]}}
result=m.compare(base,{'x':{**base['x'],'sha256':c[0]},'y':{'error':'TimeoutError'}});assert result['x']['status']=='changed' and result['y']['status']=='unavailable'
print('PASS monitor host allowlist, deterministic HTML, digest change and unavailable state')
