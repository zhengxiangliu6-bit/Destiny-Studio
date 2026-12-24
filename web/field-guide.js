'use strict';
// Short symbolic prompts. Numeric positions and dates always come from the calculation.
const signStyle = [
  '直接尝试，边行动边调整',
  '寻找稳定、可触摸的体验',
  '交换信息，比较不同思路',
  '照料熟悉的人和事，建立归属感',
  '通过创作和表现让自己被看见',
  '梳理细节，把想法变成步骤',
  '权衡立场，在协商中找到平衡',
  '深入理解动机，建立信任',
  '走出熟悉的范围，寻找更大的意义',
  '设定边界，通过持续积累接近目标',
  '质疑惯例，与同伴尝试新方法',
  '感受氛围，在想象中寻找连接',
];
const signDistance = (x) => Math.min(x % 30, 30 - (x % 30));
function motion(p) {
  if (!Number.isFinite(p.speed)) return '';
  if (Math.abs(p.speed) < 0.001) return '近停滞';
  return p.speed < 0 ? '逆行' : '顺行';
}
function bodyTitle(key, p) {
  return label(key) + (motion(p) === '逆行' ? ' ℞' : '');
}
function sensitivity(p, c) {
  const near = signDistance(c.asc) < 1;
  const estimated = !['档案记录', '示例时间'].includes(state.birth.certainty);
  if (near || estimated) {
    const ruler = rulers[Math.floor(c.asc / 30)];
    hint(
      p,
      (near ? '上升点距星座边界不足 1°。' : '出生时间来自回忆或估计。') +
        '时间或坐标有偏差时，整宫归属和宫主星可能改变。当前命主星为' +
        label(ruler) +
        '。',
    );
  }
}
function nodeAxis(p, c, house) {
  if (!c.nodes) return;
  const axis = [
    ['north', '北交点', '可尝试的新方向'],
    ['south', '南交点', '较熟悉的应对方式'],
  ];
  const rows = axis.filter(([key]) => !house || c.nodes[key].whole_sign_house === house);
  if (!rows.length) return;
  const box = house ? node('div', undefined, p, 'axisBlock') : fold(p, '南北交点 · 平交点');
  for (const [key, name, meaning] of rows) {
    const pt = c.nodes[key];
    const row = button(box, '', () => openReading('h' + pt.whole_sign_house), 'guideLine');
    node('strong', name + ' · ' + pos(pt.longitude) + ' · 第 ' + pt.whole_sign_house + ' 宫', row);
    node('span', meaning + ' · ' + houseThemes[pt.whole_sign_house - 1], row);
    if (house) row.disabled = true;
  }
  hint(box, '平交点是月球轨道与黄道的几何交点，单独列出，不计入十星落宫数。');
}
function planetStory(p, c, k, v) {
  const house = v.whole_sign_house,
    sign = Math.floor(v.longitude / 30);
  const triptych = node('dl', undefined, p, 'guidePath');
  for (const [name, context] of [
    [label(k), planetGuide[k]],
    [signName(v.longitude), signStyle[sign] + '。'],
    ['第 ' + house + ' 宫', houseGuide[house - 1]],
  ]) {
    node('dt', name, triptych);
    node('dd', context, triptych);
  }
  node('blockquote', '在「' + houseThemes[house - 1] + '」里，' + meanings[k][1], p);
  if (Number.isFinite(v.speed)) {
    const dir = motion(v);
    hint(
      p,
      dir +
        ' · 地心黄经日速度 ' +
        v.speed.toFixed(4) +
        '°' +
        (dir === '逆行' ? '。逆行指视运动方向，无吉凶含义。' : ''),
    );
  }
  if (signDistance(v.longitude) < 0.1) hint(p, '这颗星接近换座，建议核对出生时刻。');
  sensitivity(p, c);
}
function activeClock(p, t) {
  const tile = node('section', undefined, p, 'cycleNow');
  const title = (t.today ? '此刻' : '探索起点') + ' · ' + t.time.replace('T', ' ').slice(0, 16);
  node('small', title + ' · ' + state.birth.tz, tile);
  const primary = t.major
    ? label(t.major) + '主限' + (t.minor ? ' · ' + label(t.minor.lord) + '副限' : '')
    : '已超出首轮法达的 75 年范围';
  node('strong', primary, tile);
  if (t.annual)
    node(
      'span',
      t.annual.age + ' 岁 · 第 ' + t.annual.house + ' 宫年 · 年主星' + label(t.annual.lord),
      tile,
    );
  if (t.minor) node('span', '副限至 ' + t.minor.end.slice(0, 16).replace('T', ' '), tile);
  if (t.annual) node('span', '小限至 ' + t.annual.end.slice(0, 16).replace('T', ' '), tile);
}
