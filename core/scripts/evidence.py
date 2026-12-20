"""Deterministic evidence index, not an event prediction engine."""
import json,argparse
from pathlib import Path
from astro import SIGNS,RULERS,sign
THEMES={'career':([10],['Mars','Saturn']),'wealth':([2,8,11],['Venus','Jupiter']),'relationship':([7],['Venus','Moon']),'family':([4],['Moon'])}

def build(data):
 c=data['natal']; ps=c['planets']; asc=sign(c['asc']); facts={}; themes={}
 def add(key,value):
  facts[key]=value;return key
 for n,p in ps.items():add('planet:'+n,p)
 for h in range(1,13):
  s=(asc+h-1)%12; lord=RULERS[s];add(f'house:{h}',{'system':'whole_sign','sign':SIGNS[s],'lord':lord,'lord_position':ps[lord]})
 add('angle:MC',c['mc']);add('angle:ASC',c['asc'])
 for theme,(houses,planets) in THEMES.items():
  refs=[f'house:{h}' for h in houses]; names=set(planets)|{facts[r]['lord'] for r in refs}; refs+=['planet:'+n for n in sorted(names)]
  if theme=='career':refs+=['angle:MC']
  years={}
  for i,t in enumerate(data.get('transits',[])):
   if t['target'] in names or (theme=='career' and t['target']=='MC'):
    k=add(f'transit:{i}',t);years.setdefault(t['utc_date'][:4],[]).append(k)
  themes[theme]={'natal_refs':refs,'year_refs':years,'required_context':{'career':'实际技能、工作及客户资源','wealth':'实际收入、负债与支出','relationship':'实际关系状态及双方意愿','family':'本人确认的家庭情况'}[theme]}
 return {'facts':facts,'themes':themes,'limitations':['传统象征不是科学预测','同一行星及相关技法不构成独立验证','未扫描的相位不代表不存在']}

def validate(packet,report):
 errors=[]
 for theme in THEMES:
  item=report.get(theme)
  if not isinstance(item,dict):errors.append(f'{theme}: missing');continue
  refs=item.get('refs',[]); allowed=set(packet['themes'][theme]['natal_refs'])|{r for rs in packet['themes'][theme]['year_refs'].values() for r in rs}
  if not isinstance(refs,list) or not refs or any(not isinstance(r,str) or r not in allowed for r in refs):errors.append(f'{theme}: invalid evidence refs')
  for k in ('interpretation','counterpoint','uncertainty','action'):
   if not isinstance(item.get(k),str) or not item[k].strip():errors.append(f'{theme}: missing {k}')
 return errors
if __name__=='__main__':
 p=argparse.ArgumentParser();p.add_argument('data');p.add_argument('--report');a=p.parse_args();read=lambda x:json.loads(Path(x).read_text(encoding='utf-8-sig'));packet=build(read(a.data))
 if a.report:
  errors=validate(packet,read(a.report));print(json.dumps({'errors':errors},ensure_ascii=False));raise SystemExit(bool(errors))
 print(json.dumps(packet,ensure_ascii=False,indent=2))
