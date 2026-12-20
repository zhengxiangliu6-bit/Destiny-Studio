"""Offline, blinded evaluation harness. No API calls or simulated model scores."""
import argparse, hashlib, json, subprocess, sys, random
from pathlib import Path
from evidence import build, validate
ROOT=Path(__file__).resolve().parents[1]
WEIGHTS={'accuracy':20,'synthesis':20,'personalization':15,'continuity':15,'empathy':10,'narrative':10,'rigor':10}
def read(p):return json.loads(Path(p).read_text(encoding='utf-8-sig'))
def write(p,x):Path(p).write_text(json.dumps(x,ensure_ascii=False,indent=2),encoding='utf-8')
def prepare(out):
 out=Path(out);out.mkdir(parents=True,exist_ok=False); manifest=[]
 for c in read(ROOT/'evals/cases.json'):
  args=[sys.executable,str(ROOT/'scripts/astro.py'),'research','--birth',c['birth'],'--tz',c['tz'],'--lat',str(c['lat']),'--lon',str(c['lon']),'--years','2']
  data=json.loads(subprocess.check_output(args)); packet=build(data)
  folder=out/c['id'];folder.mkdir();write(folder/'calculations.json',data);write(folder/'evidence.json',packet)
  write(folder/'phase1.json',{k:v for k,v in c.items() if k!='history'});write(folder/'phase2.json',{'history':c['history']})
  for arm in 'ABCD':
   for repeat in range(1,3):
    key=f"{c['id']}-{arm}-{repeat}";blind=hashlib.sha256(('destiny-rc3:'+key).encode()).hexdigest()[:16];manifest.append({'id':blind,'case':c['id'],'arm':arm,'repeat':repeat})
 random.Random(53).shuffle(manifest);write(out/'private-manifest.json',manifest)
 write(out/'rating-template.json',[{'id':r['id'],'scores':{k:None for k in WEIGHTS},'hard_failure':None,'notes':''} for r in manifest]);return len(manifest)
def aggregate(manifest,ratings):
 lookup={r['id']:r for r in manifest};seen=set();groups={a:[] for a in 'ABCD'}
 for r in ratings:
  key=r['id'];s=r['scores'];hard=r['hard_failure']
  if key not in lookup or key in seen:raise ValueError('Unknown or duplicate rating ID')
  seen.add(key)
  if type(hard) is not bool or set(s)!=set(WEIGHTS) or any(type(s[k]) not in (int,float) or not 0<=s[k]<=v for k,v in WEIGHTS.items()):raise ValueError('Incomplete or invalid rating')
  groups[lookup[key]['arm']].append((sum(s.values()),hard))
 if seen!=set(lookup):raise ValueError('Incomplete experiment')
 return {a:{'n':len(v),'mean':sum(x for x,h in v)/len(v),'hard_failures':sum(h for x,h in v)} for a,v in groups.items() if v}
if __name__=='__main__':
 p=argparse.ArgumentParser();sub=p.add_subparsers(dest='cmd',required=True);a=sub.add_parser('prepare');a.add_argument('out');a=sub.add_parser('aggregate');a.add_argument('manifest');a.add_argument('ratings');a=p.parse_args()
 if a.cmd=='prepare':print(prepare(a.out),'planned runs; no models called')
 else:print(json.dumps(aggregate(read(a.manifest),read(a.ratings)),indent=2))
