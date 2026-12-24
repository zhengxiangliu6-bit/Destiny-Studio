'use strict';
// The zodiac is a set of engraved paths on a common 48-unit grid.
// No dependency on system astrological fonts or emoji presentation.
const zodiacArt = [
  'M24 42V22C24 2 4 1 5 15Q5 22 12 22M24 22C24 2 44 1 43 15Q43 22 36 22',
  'M6 5C10 13 14 17 24 17S38 13 42 5M24 17a13 13 0 1 0 .1 0Z',
  'M7 6Q24 13 41 6M7 42Q24 35 41 42M15 9Q17 24 15 39M33 9Q31 24 33 39',
  'M42 14Q27 4 12 13C2 19 9 31 17 26C25 21 20 11 12 13M6 34Q21 44 36 35C46 29 39 17 31 22C23 27 28 37 36 35',
  'M15 24a8 8 0 1 0 .1 0M19 25C7 4 33-2 35 13C36 20 25 30 30 38Q34 44 42 36',
  'M3 10Q9 7 9 15V34M9 17Q19 1 19 15V34M19 17Q29 1 29 16V27Q30 38 43 41M24 42C37 36 48 12 38 11Q33 10 29 20',
  'M5 37H43M5 29H17C7 18 15 9 24 9S41 18 31 29H43',
  'M3 8Q9 6 9 13V33M9 16Q19 0 19 14V33M19 16Q29 0 29 14V29Q29 39 43 37M37 31L43 37L36 43',
  'M7 41L40 8M23 8H40V25M9 22L26 39',
  'M3 12Q11 5 14 16L19 33L27 10Q30 4 30 19V28C30 41 45 37 42 28C39 19 29 25 26 33Q23 42 15 42',
  'M3 20L13 13L17 20L28 13L32 20L43 13M3 34L13 27L17 34L28 27L32 34L43 27',
  'M9 5Q28 24 9 43M39 5Q20 24 39 43M6 24H42',
];
const art = {
  person: 'M4 21v-1a7 5 0 0 1 14 0v1M15 8a4 4 0 1 1-8 0 4 4 0 0 1 8 0M20 3v5m-2.5-2.5h5',
  chevron: 'm6 9 6 6 6-6',
  book: 'M12 6C9 4 6 4 2 4v15q6-1 10 2 4-3 10-2V4q-6 0-10 2v15M5 8q2 0 4 1m6 0q2-1 4-1',
  mute: 'M3 9h4l6-5v16l-6-5H3ZM17 10l5 5m0-5-5 5',
  sound: 'M3 9h4l6-5v16l-6-5H3ZM16 8q4 4 0 8m3-11q6 7 0 14',
  expand: 'M3 9V4h5m8 0h5v5M3 15v5h5m8 0h5v-5',
  shrink: 'M8 4v5H3m18 0h-5V4M3 15h5v5m8 0v-5h5',
  drag: 'M2 5h8m-5-3L2 5l3 3M14 5h8m-3-3 3 3-3 3M10 14V8q0-3 3-2v6q0-3 3-1 0-2 3 0 3-1 3 2v3l-3 6H10L4 15q1-3 3-1l3 2',
  layers: 'm12 3 10 5-10 5L2 8zM2 12l10 5 10-5M2 16l10 5 10-5',
  guide: 'M12 1l2.5 8.5L23 12l-8.5 2.5L12 23l-2.5-8.5L1 12l8.5-2.5ZM4 2v5M1.5 4.5h5M20 17v5m-2.5-2.5h5',
  star: 'M12 1l2.3 8.7L23 12l-8.7 2.3L12 23l-2.3-8.7L1 12l8.7-2.3ZM5 5l3 3m8 8 3 3M5 19l3-3m8-8 3-3',
  close: 'M6 6l12 12M18 6 6 18',
  reset: 'M3 10a9 9 0 1 1 2 8M3 4v6h6M12 9v6m-3-3h6',
  prev: 'm14 5-7 7 7 7',
  next: 'm10 5 7 7-7 7',
  orbit: 'M12 4a8 8 0 1 0 .1 0M4 11C-5 24 22 13 23 7q.4-3-5-1',
};
function icon(key) {
  return `<svg class="ico" viewBox="0 0 24 24" aria-hidden="true" fill="none" stroke="currentColor" stroke-width="1.5" stroke-linecap="round" stroke-linejoin="round"><path d="${art[key]}"/></svg>`;
}
const $ = (id) => document.getElementById(id);
document.querySelectorAll('[data-icon]').forEach((el) => (el.innerHTML = icon(el.dataset.icon)));
const cn = {
  Sun: '太阳',
  Moon: '月亮',
  Mercury: '水星',
  Venus: '金星',
  Mars: '火星',
  Jupiter: '木星',
  Saturn: '土星',
  Uranus: '天王星',
  Neptune: '海王星',
  Pluto: '冥王星',
  'North Node': '北交点',
  'South Node': '南交点',
  ASC: '上升点',
  MC: '天顶',
};
const signNames = '白羊 金牛 双子 巨蟹 狮子 处女 天秤 天蝎 射手 摩羯 水瓶 双鱼'.split(' ');
const zodiac =
  'Aries Taurus Gemini Cancer Leo Virgo Libra Scorpio Sagittarius Capricorn Aquarius Pisces'.split(' ');
const signName = (s) =>
  signNames[typeof s === 'number' ? Math.floor(s / 30) % 12 : zodiac.indexOf(s)] + '座';
const label = (x) => cn[x] || x;
const pad = (n) => String(n).padStart(2, '0');
const degrees = (x) => `${Math.floor(x % 30)}°${pad(Math.floor((x % 1) * 60))}′`;
const pos = (x) => signName(x) + ' ' + degrees(x);
const date = (x) => x.slice(0, 10);
const months = (x) => x.slice(0, 7).replace('-', '.');
const themes = { career: '事业', wealth: '财富', relationship: '感情', family: '家庭' };
const chapterTitles = [
  '命运的起点',
  '时间的秘密',
  '人生的轨迹',
  '回望来时的路',
  '未来的天空',
  '人生的方向',
  '人生之书',
];
const shortTitles = ['本命星盘', '时间之轮', '双星轨迹', '记忆星图', '未来星象', '人生主线', '人生之书'];
const copy = [
  ['在你诞生的那一刻，', '星辰曾为你排列成图。', '解读星盘'],
  ['拨动时间之轮，', '看看每段岁月的主星。', '查看时间周期'],
  ['沿着福点与精神点，', '对照环境与主动选择。', '查看双轨'],
  ['点亮过去的年份，', '把记得的事写进星图。', '记录往事'],
  ['在未来十年的刻度上，', '看看行星何时相遇。', '查看年度星象'],
  ['事业、财富、感情与家庭，', '你想先探索哪一条？', '探索人生主线'],
  ['走过的星图与记忆，', '都在这本书里。', '翻开人生之书'],
];
