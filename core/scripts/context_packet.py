"""Deterministic natal context; explicit experimental orb convention."""
import argparse,json
from pathlib import Path
from astro import sign,RULERS
from evidence import build

def context(data):
    packet=build(data); ps=data['natal']['planets']; aspects=[]
    for i,(a,p) in enumerate(ps.items()):
        for b,q in list(ps.items())[i+1:]:
            sep=abs((p['longitude']-q['longitude']+180)%360-180)
            for angle,orb in [(0,6),(60,4),(90,6),(120,6),(180,6)]:
                if abs(sep-angle)<=orb:
                    key=f'aspect:{a}:{b}'; packet['facts'][key]={'planets':[a,b],'angle':angle,'separation':round(sep,4),'orb':round(abs(sep-angle),4),'max_orb':orb}; aspects.append(key);break
    for theme,t in packet['themes'].items():
        names={r.split(':')[1] for r in t['natal_refs'] if r.startswith('planet:')}
        chains={}
        for r in t['natal_refs']:
            if not r.startswith('house:'):continue
            n=packet['facts'][r]['lord']; chain=[]
            for _ in range(4):
                if n in chain:break
                chain.append(n); n=RULERS[sign(ps[n]['longitude'])]
            chains[r]={'chain':chain,'cycle':n in chain}
        t['dispositor_chains']=chains
        t['aspect_refs']=[k for k in aspects if names.intersection(packet['facts'][k]['planets'])]
    packet['limitations'].append('Natal aspect orbs are fixed experimental conventions, not validated predictive weights.')
    return packet
if __name__=='__main__':
    p=argparse.ArgumentParser();p.add_argument('data');a=p.parse_args();print(json.dumps(context(json.loads(Path(a.data).read_text(encoding='utf-8-sig'))),ensure_ascii=False,indent=2))
