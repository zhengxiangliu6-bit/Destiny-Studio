import argparse, json, math
from datetime import datetime, timedelta, timezone
from zoneinfo import ZoneInfo
import swisseph as swe
PLANETS={'Sun':swe.SUN,'Moon':swe.MOON,'Mercury':swe.MERCURY,'Venus':swe.VENUS,'Mars':swe.MARS,'Jupiter':swe.JUPITER,'Saturn':swe.SATURN,'Uranus':swe.URANUS,'Neptune':swe.NEPTUNE,'Pluto':swe.PLUTO}
SIGNS='Aries Taurus Gemini Cancer Leo Virgo Libra Scorpio Sagittarius Capricorn Aquarius Pisces'.split()
RULERS='Mars Venus Mercury Moon Sun Mercury Venus Mars Jupiter Saturn Saturn Jupiter'.split()
DIGN={'Sun':([4],0),'Moon':([3],1),'Mercury':([2,5],5),'Venus':([1,6],11),'Mars':([0,7],9),'Jupiter':([8,11],3),'Saturn':([9,10],6)}
UTC=timezone.utc

def jd(dt):
 d=dt.astimezone(UTC); return swe.julday(d.year,d.month,d.day,d.hour+d.minute/60+d.second/3600)
def pos(j,p): return swe.calc_ut(j,p,swe.FLG_MOSEPH)[0][0]%360
def sign(x): return int(x%360//30)
def dignity(n,x):
 if n not in DIGN:return None
 homes,ex=DIGN[n]; s=sign(x); return [k for k,v in [('domicile',s in homes),('exaltation',s==ex),('detriment',s in [(h+6)%12 for h in homes]),('fall',s==(ex+6)%12)] if v]
def anniversary(d,n):
 try:return d.replace(year=d.year+n)
 except ValueError:return d.replace(year=d.year+n,day=28)
def natal(dt,lat,lon):
 j=jd(dt); cusps,angles=swe.houses(j,lat,lon,b'P'); asc,mc=angles[:2]; ps={n:pos(j,p) for n,p in PLANETS.items()}; night=(ps['Sun']-asc)%360<180
 fortune=(asc+(ps['Sun']-ps['Moon'] if night else ps['Moon']-ps['Sun']))%360; spirit=(2*asc-fortune)%360
 return {'utc':dt.astimezone(UTC).isoformat(),'ephemeris':'Moshier','zodiac':'tropical','sect':'night' if night else 'day','asc':asc,'mc':mc,'placidus_cusps':cusps,'planets':{n:{'longitude':x,'sign':SIGNS[sign(x)],'whole_sign_house':(sign(x)-sign(asc))%12+1,'dignity':dignity(n,x)} for n,x in ps.items()},'fortune':fortune,'spirit':spirit}
def cycles(dt,chart):
 day=[('Sun',10),('Venus',8),('Mercury',13),('Moon',9),('Saturn',11),('Jupiter',12),('Mars',7)]; seq=day if chart['sect']=='day' else day[3:]+day[:3]; seq=seq+[('North Node',3),('South Node',2)]; age=0; f=[]
 for n,d in seq:
  start,end=anniversary(dt,age),anniversary(dt,age+d); item={'lord':n,'start':start.isoformat(),'end':end.isoformat()}; age+=d
  if n in [x[0] for x in day]:
   names=[x[0] for x in day]; i=names.index(n); item['subperiods']=[{'lord':names[(i+k)%7],'start':(start+(end-start)*k/7).isoformat(),'end':(start+(end-start)*(k+1)/7).isoformat()} for k in range(7)]
  f.append(item)
 prof=[{'age':a,'start':anniversary(dt,a).isoformat(),'house':a%12+1,'sign':SIGNS[(sign(chart['asc'])+a)%12],'lord':RULERS[(sign(chart['asc'])+a)%12]} for a in range(76)]
 zr={}; durations=[15,8,20,25,19,20,8,15,12,27,30,12]
 for key in ['fortune','spirit']:
  s=sign(chart[key]); t=dt; rows=[]
  for k in range(12):
   z=(s+k)%12; e=t+timedelta(days=durations[z]*360); rows.append({'sign':SIGNS[z],'start':t.isoformat(),'end':e.isoformat()}); t=e
  zr[key]=rows
 return {'firdaria':f,'profections':prof,'zr_l1':zr,'zr_l2_status':'not implemented'}
def transits(dt,chart,start,years):
 targets={n:v['longitude'] for n,v in chart['planets'].items()}; targets.update(ASC=chart['asc'],MC=chart['mc']); t=start; end=anniversary(start,years); hits=[]; prev={}
 while t<=end:
  j=jd(t)
  for n in ['Jupiter','Saturn','Uranus','Neptune','Pluto']:
   x=pos(j,PLANETS[n])
   for target,y in targets.items():
    for a in [0,90,180,270]:
     delta=(x-y-a+180)%360-180; key=(n,target,a); old=prev.get(key)
     if old is not None and ((old<0<=delta) or (old>0>=delta)) and abs(delta-old)<10: 
      lo=j-1; hi=j
      for _ in range(20):
       mid=(lo+hi)/2; v=(pos(mid,PLANETS[n])-y-a+180)%360-180
       if (v<0)==(old<0):lo=mid
       else:hi=mid
      yy,mm,dd,hh=swe.revjul((lo+hi)/2); exact=datetime(yy,mm,dd,tzinfo=UTC)+timedelta(hours=hh)
      hits.append({'utc_date':exact.date().isoformat(),'utc_time':exact.isoformat(),'planet':n,'target':target,'aspect':min(a,360-a),'precision':'numerical crossing; daily scan may miss tangencies'})
     prev[key]=delta
  t+=timedelta(days=1)
 return hits

def main():
 p=argparse.ArgumentParser(); p.add_argument('command',choices=['natal','transits','research']); p.add_argument('--birth',required=True); p.add_argument('--tz',required=True); p.add_argument('--lat',type=float,required=True); p.add_argument('--lon',type=float,required=True); p.add_argument('--fold',type=int,choices=[0,1]); p.add_argument('--start',default='2027-01-01'); p.add_argument('--years',type=int,default=10); a=p.parse_args(); local=datetime.fromisoformat(a.birth)
 if local.tzinfo or not -66<a.lat<66 or not -180<=a.lon<=180 or not 1<=a.years<=20: p.error('Use naive local time, latitude within (-66,66), valid longitude and 1–20 years')
 z=ZoneInfo(a.tz); candidates=[local.replace(tzinfo=z,fold=f) for f in [0,1]]; valid=[d for d in candidates if d.astimezone(UTC).astimezone(z).replace(tzinfo=None)==local]
 if not valid:p.error('Nonexistent local time')
 if len(valid)==2 and valid[0].utcoffset()!=valid[1].utcoffset() and a.fold is None:p.error('Ambiguous local time; specify --fold 0 or 1')
 dt=local.replace(tzinfo=z,fold=a.fold or 0); c=natal(dt,a.lat,a.lon)
 from advanced import releasing_l2, progressions
 cy=cycles(dt,c); cy['zr_l2']=releasing_l2(cy); cy.pop('zr_l2_status',None)
 start=datetime.fromisoformat(a.start).replace(tzinfo=UTC)
 result={'natal':c,'cycles':cy}
 if a.command!='natal':result.update(transits=transits(dt,c,start,a.years),progressions=progressions(dt,c,start,a.years))
 print(json.dumps(result,ensure_ascii=False,indent=2))
if __name__=='__main__':main()
