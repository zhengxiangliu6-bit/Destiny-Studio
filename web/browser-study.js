'use strict';
// Static deployment only. Use an isolated worker so input stays on the device
// and the multi-year scan never stalls the chart. The Python server is unchanged.
importScripts('vendor/astronomy.min.js');
const A = Astronomy,
  day = 86400000,
  deg = Math.PI / 180;
const names = 'Sun Moon Mercury Venus Mars Jupiter Saturn Uranus Neptune Pluto'.split(' ');
const signs =
  'Aries Taurus Gemini Cancer Leo Virgo Libra Scorpio Sagittarius Capricorn Aquarius Pisces'.split(' ');
const rulers = 'Mars Venus Mercury Moon Sun Mercury Venus Mars Jupiter Saturn Saturn Jupiter'.split(' ');
const zodiac = (x) => Math.floor(x / 30);
const norm = (x) => ((x % 360) + 360) % 360;
const iso = (t) => new Date(t).toISOString();
const ymd = (t) => iso(t).slice(0, 10);
function anniversary(t, n) {
  const d = new Date(t),
    m = d.getUTCMonth();
  d.setUTCFullYear(d.getUTCFullYear() + n);
  if (m !== d.getUTCMonth()) d.setUTCDate(0);
  return +d;
}
function localUTC(b, local) {
  const f = new Intl.DateTimeFormat('sv-SE', {
    timeZone: b.tz,
    year: 'numeric',
    month: '2-digit',
    day: '2-digit',
    hour: '2-digit',
    minute: '2-digit',
    second: '2-digit',
    hourCycle: 'h23',
  });
  const asLocal = (t) => Date.parse(f.format(new Date(t)).replace(' ', 'T') + 'Z');
  const offsets = new Set([-day, 0, day].map((x) => asLocal(local + x) - local - x));
  const matches = Array.from(offsets, (x) => local - x)
    .filter((t) => asLocal(t) === local)
    .sort((a, b) => a - b);
  if (!matches.length) throw Error('该时区不存在这个钟表时间，请检查夏令时。');
  if (matches.length > 1 && b.fold == null) throw Error('当地时间重复，请选择夏令时的第一次或第二次。');
  return matches[b.fold || 0] ?? matches[0];
}
function long(time, k) {
  return A.Ecliptic(A.GeoVector(k, time, true)).elon;
}
function planetsAt(t) {
  const time = A.MakeTime(new Date(t));
  return Object.fromEntries(names.map((k) => [k, long(time, k)]));
}
function chart(t, b) {
  const time = A.MakeTime(new Date(t)),
    lst = (A.SiderealTime(time) * 15 + b.lon) * deg,
    e = A.e_tilt(time).tobl * deg;
  const asc = norm(
    Math.atan2(Math.cos(lst), -(Math.sin(lst) * Math.cos(e) + Math.tan(b.lat * deg) * Math.sin(e))) / deg,
  );
  const mc = norm(Math.atan2(Math.sin(lst), Math.cos(lst) * Math.cos(e)) / deg);
  const raw = planetsAt(t),
    night = norm(raw.Sun - asc) < 180;
  const fortune = norm(asc + (raw.Sun - raw.Moon) * (night ? 1 : -1));
  const planets = {};
  names.forEach((n, i) => {
    const x = raw[n],
      s = zodiac(x),
      ex = [0, 1, 5, 11, 9, 3, 6][i],
      dignity = [];
    if (i < 7) {
      if (rulers[s] === n) dignity.push('domicile');
      if (ex === s) dignity.push('exaltation');
      if (rulers[(s + 6) % 12] === n) dignity.push('detriment');
      if ((ex + 6) % 12 === s) dignity.push('fall');
    }
    planets[n] = {
      longitude: x,
      sign: signs[s],
      whole_sign_house: ((s - zodiac(asc) + 12) % 12) + 1,
      dignity: i < 7 ? dignity : null,
    };
  });
  return {
    utc: iso(t),
    asc,
    mc,
    planets,
    sect: night ? 'night' : 'day',
    fortune,
    spirit: norm(2 * asc - fortune),
    ephemeris: 'Astronomy Engine',
    zodiac: 'tropical',
  };
}
function cycles(c, t) {
  // Calendar steps use civil time, not UTC birthdays. Only dates enter the interface.
  const local = (d) => iso(d).slice(0, 19);
  const order = [
    'Sun',
    'Venus',
    'Mercury',
    'Moon',
    'Saturn',
    'Jupiter',
    'Mars',
    'North Node',
    'South Node',
  ];
  const years = [10, 8, 13, 9, 11, 12, 7, 3, 2],
    firdaria = [],
    profections = [],
    overlaps = [];
  let age = 0;
  for (let i = 0; i < 9; i++) {
    const j = i < 7 ? (i + (c.sect === 'day' ? 0 : 3)) % 7 : i;
    const start = anniversary(t, age),
      end = anniversary(t, (age += years[j])),
      m = { lord: order[j], start: local(start), end: local(end) };
    if (i < 7)
      m.subperiods = Array.from({ length: 7 }, (_, k) => ({
        lord: order[(j + k) % 7],
        start: local(start + ((end - start) * k) / 7),
        end: local(start + ((end - start) * (k + 1)) / 7),
      }));
    firdaria.push(m);
  }
  for (let age = 0; age < 76; age++) {
    const z = (zodiac(c.asc) + age) % 12;
    profections.push({
      age,
      house: (age % 12) + 1,
      sign: signs[z],
      lord: rulers[z],
      start: local(anniversary(t, age)),
    });
  }
  for (const m of firdaria)
    for (const s of m.subperiods || [])
      for (const p of profections.slice(0, -1)) {
        const start = s.start > p.start ? s.start : p.start,
          end = s.end < profections[p.age + 1].start ? s.end : profections[p.age + 1].start;
        if (start < end)
          overlaps.push({ major: m.lord, sub: s.lord, annual: p.lord, age: p.age, start, end });
      }
  const duration = [15, 8, 20, 25, 19, 20, 8, 15, 12, 27, 30, 12],
    zr_l1 = {},
    zr_l2 = {};
  for (const k of ['fortune', 'spirit']) {
    let t0 = t;
    zr_l1[k] = [];
    zr_l2[k] = [];
    for (let i = 0; i < 12; i++) {
      const z = (zodiac(c[k]) + i) % 12,
        end = t0 + duration[z] * 360 * day;
      zr_l1[k].push({ sign: signs[z], start: local(t0), end: local(end) });
      for (let j = 0; t0 < end; j++) {
        const s = (z + j + (j >= 12 ? 6 : 0)) % 12,
          t1 = Math.min(end, t0 + duration[s] * 30 * day);
        zr_l2[k].push({
          parent: signs[z],
          sign: signs[s],
          start: local(t0),
          end: local(t1),
          loosening: j === 12,
        });
        t0 = t1;
      }
    }
  }
  return { cycles: { firdaria, profections, zr_l1, zr_l2 }, overlaps };
}
function scan(start, end, c, past) {
  const planets = past ? names.slice(5, 8) : names.slice(5);
  const keys = past ? ['Sun', 'Moon', 'Jupiter', 'Saturn', 'ASC', 'MC'] : [...names, 'ASC', 'MC'];
  const targets = keys.map((k) => c.planets[k]?.longitude ?? c[k.toLowerCase()]);
  const hits = [],
    byYear = new Map(),
    prev = {};
  const delta = (x, y) => (norm(x - y + 45) % 90) - 45;
  const value = (t, k) => long(A.MakeTime(new Date(t)), k);
  for (let t = start; t <= end; t += day) {
    const time = A.MakeTime(new Date(t));
    for (const planet of planets) {
      const current = long(time, planet),
        last = prev[planet];
      prev[planet] = current;
      if (last === undefined) continue;
      for (let i = 0; i < targets.length; i++) {
        const y = targets[i],
          a = delta(last, y),
          b = delta(current, y);
        if (a * b > 0 || Math.abs(b - a) > 2 || a === 0) continue;
        let lo = t - day,
          hi = t;
        for (let j = 0; j < 18; j++) {
          const mid = (lo + hi) / 2;
          if (delta(value(mid, planet), y) * a > 0) lo = mid;
          else hi = mid;
        }
        const angular = Math.round(norm(current - y) / 90) * 90,
          hit = {
            planet,
            target: keys[i],
            utc_time: iso(hi),
            utc_date: ymd(hi),
            aspect: Math.min(angular, 360 - angular),
          };
        if (past) {
          const year = new Date(hi).getUTCFullYear();
          if (!byYear.has(year)) byYear.set(year, hit);
        } else hits.push(hit);
      }
    }
  }
  return past ? [...byYear.values()] : hits;
}
function study(b) {
  const t = Date.parse(b.birth + 'Z'),
    utc = localUTC(b, t),
    start = Date.UTC(b.year, 0, 1);
  if (start < utc) throw Error('起始年须晚于出生年。');
  const natal = chart(utc, b);
  const progressions = Array.from({ length: 11 }, (_, i) => {
    const when = anniversary(start, i),
      age = (when - utc) / day / 365.2422,
      secondary = planetsAt(utc + age * day);
    const solar_arc = norm(secondary.Sun - natal.planets.Sun.longitude);
    const directed = Object.fromEntries(
      names.map((n) => [n, norm(natal.planets[n].longitude + solar_arc)]),
    );
    return {
      date: ymd(when),
      age,
      secondary,
      solar_arc,
      directed: { ...directed, ASC: norm(natal.asc + solar_arc), MC: norm(natal.mc + solar_arc) },
    };
  });
  const transits = scan(start, anniversary(start, 10), natal, false);
  const past = scan(Math.max(utc, anniversary(start, -25)), start, natal, true);
  const hypotheses = past
    .slice(-8)
    .map((event) => ({
      period: event.utc_date.slice(0, 4),
      event,
      claim: '这一年，学习、工作、家庭或关系发生过重要变化吗？',
      criterion: '记录事件和大致时间。只有感受时可选宽泛符合。',
      alternative: '环境改变、成长或偶然事件',
    }));
  return { natal, progressions, transits, hypotheses, ...cycles(natal, t) };
}
globalThis.onmessage = ({ data }) => {
  try {
    postMessage({ study: study(data) });
  } catch (error) {
    postMessage({ error: error.message });
  }
};
