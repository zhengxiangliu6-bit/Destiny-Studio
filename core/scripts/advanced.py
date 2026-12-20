"""Explicit experimental conventions; no event prediction."""
from astro import *

def releasing_l2(c):
 durations=[15,8,20,25,19,20,8,15,12,27,30,12]; result={}
 for lot,periods in c['zr_l1'].items():
  rows=[]
  for parent in periods:
   t=datetime.fromisoformat(parent['start']); end=datetime.fromisoformat(parent['end']); s=SIGNS.index(parent['sign']); z=s; visited=0
   while t<end:
    e=min(end,t+timedelta(days=30*durations[z])); rows.append({'parent':parent['sign'],'sign':SIGNS[z],'start':t.isoformat(),'end':e.isoformat(),'loosening':visited==12}); t=e; visited+=1; z=(s+6)%12 if visited==12 else (z+1)%12
  result[lot]=rows
 return result

def progressions(dt,chart,start,years):
 rows=[]; birth=jd(dt); natal_sun=chart['planets']['Sun']['longitude']
 for year in range(years+1):
  t=anniversary(start,year); age=(jd(t)-birth)/365.2422
  if age<0: continue
  j=birth+age; p={n:pos(j,v) for n,v in PLANETS.items()}; arc=(p['Sun']-natal_sun)%360
  rows.append({'date':t.date().isoformat(),'age':age,'secondary':p,'solar_arc':arc,'directed':{n:(v['longitude']+arc)%360 for n,v in chart['planets'].items()}|{'ASC':(chart['asc']+arc)%360,'MC':(chart['mc']+arc)%360}})
 return rows
