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
def natal(dt, lat, lon):
    j = jd(dt)
    cusps, angles = swe.houses(j, lat, lon, b'P')
    asc, mc = angles[:2]

    def point(x):
        return {'longitude': x, 'sign': SIGNS[sign(x)],
                'whole_sign_house': (sign(x) - sign(asc)) % 12 + 1}

    planets = {}
    for name, planet in PLANETS.items():
        coords = swe.calc_ut(j, planet, swe.FLG_MOSEPH | swe.FLG_SPEED)[0]
        x = coords[0] % 360
        planets[name] = {**point(x), 'dignity': dignity(name, x), 'speed': coords[3]}
    sun, moon = (planets[n]['longitude'] for n in ('Sun', 'Moon'))
    night = (sun - asc) % 360 < 180
    fortune = (asc + (sun - moon if night else moon - sun)) % 360
    north = pos(j, swe.MEAN_NODE)
    return {'utc': dt.astimezone(UTC).isoformat(), 'ephemeris': 'Moshier',
            'zodiac': 'tropical', 'sect': 'night' if night else 'day', 'asc': asc, 'mc': mc,
            'placidus_cusps': cusps, 'planets': planets,
            'nodes': {'method': 'mean', 'north': point(north), 'south': point((north + 180) % 360)},
            'fortune': fortune, 'spirit': (2 * asc - fortune) % 360}


def cycles(dt, chart, through_age=75):
    daytime = [('Sun', 10), ('Venus', 8), ('Mercury', 13), ('Moon', 9),
               ('Saturn', 11), ('Jupiter', 12), ('Mars', 7)]
    sequence = daytime if chart['sect'] == 'day' else daytime[3:] + daytime[:3]
    names = [name for name, _ in daytime]
    age = 0
    firdaria = []
    for lord, years in sequence + [('North Node', 3), ('South Node', 2)]:
        start = anniversary(dt, age)
        age += years
        end = anniversary(dt, age)
        item = {'lord': lord, 'start': start.isoformat(), 'end': end.isoformat()}
        if lord in names:
            first = names.index(lord)
            boundaries = [(start + (end - start) * i / 7).isoformat() for i in range(8)]
            item['subperiods'] = [
                {'lord': names[(first + i) % 7], 'start': boundaries[i], 'end': boundaries[i + 1]}
                for i in range(7)
            ]
        firdaria.append(item)

    profections = []
    for age in range(max(75, through_age) + 1):
        zodiac = (sign(chart['asc']) + age) % 12
        profections.append({'age': age, 'start': anniversary(dt, age).isoformat(),
                            'house': age % 12 + 1, 'sign': SIGNS[zodiac], 'lord': RULERS[zodiac]})

    zr = {}
    durations = [15, 8, 20, 25, 19, 20, 8, 15, 12, 27, 30, 12]
    for key in ('fortune', 'spirit'):
        t = dt
        rows = []
        for i in range(12):
            zodiac = (sign(chart[key]) + i) % 12
            end = t + timedelta(days=durations[zodiac] * 360)
            rows.append({'sign': SIGNS[zodiac], 'start': t.isoformat(), 'end': end.isoformat()})
            t = end
        zr[key] = rows
    return {'firdaria': firdaria, 'profections': profections, 'zr_l1': zr,
            'zr_l2_status': 'not implemented'}


def _crossing_time(lo, hi, body, origin, old):
    for _ in range(20):
        mid = (lo + hi) / 2
        delta = (pos(mid, body) - origin + 180) % 360 - 180
        if (delta < 0) == (old < 0):
            lo = mid
        else:
            hi = mid
    year, month, day, hours = swe.revjul((lo + hi) / 2)
    return datetime(year, month, day, tzinfo=UTC) + timedelta(hours=hours)


def transits(dt, chart, start, years, *, until=None, past=False):
    """Find crossings of multiples of 90 degrees in [start, end) using a daily scan."""
    targets = {name: p['longitude'] for name, p in chart['planets'].items()}
    targets.update(ASC=chart['asc'], MC=chart['mc'])
    scan_planets = ['Jupiter', 'Saturn', 'Uranus']
    if past:
        targets = {k: targets[k] for k in ('Sun', 'Moon', 'Jupiter', 'Saturn', 'ASC', 'MC')}
    else:
        scan_planets.extend(['Neptune', 'Pluto'])

    t = start.astimezone(UTC)
    end = until or anniversary(t, years)
    hits = []
    last_j = jd(t)
    previous = {name: pos(last_j, PLANETS[name]) for name in scan_planets}
    while t < end:
        next_time = min(t + timedelta(days=1), end)
        j = jd(next_time)
        for name in scan_planets:
            body = PLANETS[name]
            current = pos(j, body)
            last, previous[name] = previous[name], current
            for target, y in targets.items():
                # The five slow bodies move much less than 45 degrees per day.
                # Folding to [-45, 45) tests all four angles in a single pass.
                old = (last - y + 45) % 90 - 45
                delta = (current - y + 45) % 90 - 45
                if old == 0:
                    exact = t
                elif old * delta >= 0 or abs(delta - old) >= 10:
                    continue
                else:
                    angle = round((last - y) / 90) * 90
                    exact = _crossing_time(last_j, j, body, y + angle, old)
                if start <= exact < end:
                    angle = round((last - y) / 90) * 90 % 360
                    hits.append({'utc_date': exact.date().isoformat(), 'utc_time': exact.isoformat(),
                                 'planet': name, 'target': target, 'aspect': min(angle, 360 - angle),
                                 'precision': 'numerical crossing; daily scan may miss tangencies'})
        t, last_j = next_time, j
    return sorted(hits, key=lambda hit: hit['utc_time'])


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
