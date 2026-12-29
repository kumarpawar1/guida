"""Create local, ID-only prioritised review queue for bilingual course content.
Mechanical checks are not a linguistic certification. Never auto-correct the bank.
"""
import json,re,sys,unicodedata
from decimal import Decimal
from pathlib import Path
ROOT=Path(__file__).resolve().parents[1]
def normal(s):return ' '.join(unicodedata.normalize('NFKC',s).casefold().split())
def audit(groups):
 out=[]
 for g in groups:
  for q in g['statements']:
   it,en=q['italian_text'],q['english_translation']
   issues=[]
   if not all(q.get(k,'').strip() for k in ('italian_text','english_translation','explanation','explanation_it')):issues.append('missing-text')
   if normal(it)==normal(en):issues.append('identical-language')
   if not re.search(r'[a-zA-Z]',en):issues.append('no-latin-english-text')
   # Flag numeric discrepancies; translation may legitimately spell out units.
   # Decimal/clock punctuation and leading zeros are locale conventions.
   # Unit conversions still remain review cues; no text is auto-corrected.
   nums=lambda s:{Decimal(n.replace(',','.').replace(':','.')) for n in re.findall(r'(?<!\w)\d+(?:[.,:]\d+)?',s)}
   if nums(it)!=nums(en):issues.append('numeric-review')
   if re.search(r'\b(non|mai|vietat\w*|eccetto|salvo|purché|soltanto)\b',it,re.I):issues.append('high-risk-wording')
   if len(en)>4*max(1,len(it)) or len(it)>4*max(1,len(en)):issues.append('length-review')
   if issues:out.append({'id':q['number'],'topic':g['topic'],'checks':issues})
 return sorted(out,key=lambda q:(-len(q['checks']),q['id']))
if __name__=='__main__':
 groups=json.loads((ROOT/'shared/content/official-questions.json').read_text())
 rows=audit(groups);dest=Path(sys.argv[1]) if len(sys.argv)>1 else ROOT/'reports/translation-review.json'
 dest.parent.mkdir(exist_ok=True,parents=True);dest.write_text(json.dumps({'purpose':'Review cues, not verified errors. Human bilingual review pending.','official_count':sum(len(g['statements']) for g in groups),'queue':rows},ensure_ascii=False,indent=2)+'\n')
 print('Review cues for',len(rows),'questions; definitive corrections require bilingual review')
