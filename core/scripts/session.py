"""Local session lifecycle. Explicit user consent required before invoking writes."""
import argparse,json,os,tempfile
from pathlib import Path

def load(path):
 return json.loads(Path(path).read_text(encoding='utf-8-sig'))
def save(path,data):
 p=Path(path); p.parent.mkdir(parents=True,exist_ok=True)
 fd,tmp=tempfile.mkstemp(dir=p.parent,prefix='.session-')
 try:
  with os.fdopen(fd,'w',encoding='utf-8') as f: json.dump(data,f,ensure_ascii=False,indent=2)
  os.replace(tmp,p)
 finally:
  if os.path.exists(tmp):os.unlink(tmp)
def advance(s,stage,payload):
 if stage!=s['stage'] or stage in s['completed']:raise ValueError('Unexpected stage')
 if not isinstance(payload.get('narrative'),str) or not payload['narrative'].strip():raise ValueError('Narrative required')
 if stage==4:
  if not s.get('hypotheses'):raise ValueError('Freeze hypotheses first')
  results=payload.get('results',[])
  if len(results)!=len(s['hypotheses']) or any(r not in ['concrete','broad','mismatch','mixed','unknown'] for r in results):raise ValueError('Classify every hypothesis')
  for h,r in zip(s['hypotheses'],results):h['result']=r
  s['history']=payload.get('history',s.get('history_draft',[]))
 s['narratives'][str(stage)]=payload['narrative'];s['completed'].append(stage);s['stage']=min(7,stage+1);return s

def import_history(s, rows):
 if s['stage']!=4 or not s.get('hypotheses'):raise ValueError('Stage 4 with frozen hypotheses required')
 if not isinstance(rows,list) or len(rows)!=len(s['hypotheses']):raise ValueError('History count mismatch')
 for h,r in zip(s['hypotheses'],rows):
  if not isinstance(r,dict) or r.get('period')!=h['period'] or not isinstance(r.get('experience'),str):raise ValueError('History period or text mismatch')
 s['history_draft']=rows
 return s

def main():
 p=argparse.ArgumentParser();p.add_argument('action',choices=['init','status','freeze','complete','import-history']);p.add_argument('session');p.add_argument('--input');p.add_argument('--stage',type=int);a=p.parse_args()
 if a.action=='init':
  if Path(a.session).exists():p.error('Session already exists')
  b=load(a.input)
  if not all(k in b for k in ['local_time','timezone','latitude','longitude','certainty']):p.error('Incomplete birth data')
  s=dict(stage=1,birth=b,hypotheses=[],history=[],completed=[],narratives={},limitations=[])
 elif a.action=='status':
  print(json.dumps(load(a.session),ensure_ascii=False,indent=2));return
 else:
  s=load(a.session);data=load(a.input)
  if a.action=='freeze':
   if s['stage']!=4 or s['hypotheses']:p.error('Hypotheses can only be frozen once at stage 4')
   if not isinstance(data,list) or not data or any(not all(k in h for k in ['period','claim','criterion','alternative']) for h in data):p.error('Incomplete hypotheses')
   s['hypotheses']=data
  elif a.action=='import-history':s=import_history(s,data)
  else:s=advance(s,a.stage,data)
 save(a.session,s);print(json.dumps({'stage':s['stage'],'completed':s['completed']}))
if __name__=='__main__':main()
