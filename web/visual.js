'use strict';
const namesOfPlanets = Object.keys(cn).slice(0, 10);
const meanings = {
  Sun: ['自我与方向', '什么事让你觉得自己做了选择？'],
  Moon: ['感受与安全感', '你累的时候，最想回到哪里？'],
  Mercury: ['思考与表达', '你最擅长把什么事讲明白？'],
  Venus: ['喜好与关系', '哪一种相处方式让你感到自在？'],
  Mars: ['行动与界限', '你会为了什么主动站出来？'],
  Jupiter: ['信念与成长', '哪一次尝试让你看见了更大的世界？'],
  Saturn: ['责任与时间', '哪一件事值得你慢慢练习？'],
  Uranus: ['自由与改变', '有哪条旧规则你想重新思考？'],
  Neptune: ['想象与理想', '你心中的理想，哪些已经有了实感？'],
  Pluto: ['转变与取舍', '你准备放下哪一种习惯？'],
};
const houseThemes = [
  '自我呈现',
  '个人资源',
  '学习沟通',
  '家庭根基',
  '创造乐趣',
  '日常工作',
  '亲密合作',
  '共享资源',
  '远行深造',
  '事业方向',
  '群体愿景',
  '独处休整',
];
// Offline reference: houses represent life domains; planets represent symbolic functions.
const houseGuide = [
  '外在气质、身体形象、行动起点与看待世界的方式。',
  '个人收入、财物、技能、自我价值与资源管理。',
  '日常学习、表达、信息交流、手足与近距离出行。',
  '家庭、成长环境、私人空间、归属感与内在根基。',
  '创造力、兴趣、恋爱体验、玩乐与自我表达。',
  '日常工作、习惯、服务、技能磨练与生活照料。',
  '伴侣、合作、契约，以及如何与他人建立平等关系。',
  '共享资金、债务、信任、亲密界限与深层转变。',
  '高等学习、远行、世界观、信念与跨文化探索。',
  '职业方向、社会角色、责任、声誉与长期目标。',
  '朋友、组织、社会网络、共同理想与群体资源。',
  '独处、幕后活动、休整、内在反思与难觉察的习惯。',
];
const planetGuide = {
  Sun: '象征意志、身份认同与主动选择的方向。',
  Moon: '象征情绪反应、习惯、本能需求与安全感。',
  Mercury: '象征学习、思考、信息处理、语言与沟通。',
  Venus: '象征喜好、审美、价值感、吸引力与相处方式。',
  Mars: '象征行动力、欲望、竞争、勇气与界限。',
  Jupiter: '象征扩展、学习、信念、成长与机会意识。',
  Saturn: '象征规则、限制、责任、纪律与长期积累。',
  Uranus: '现代占星中象征独立、创新、改变与打破常规。',
  Neptune: '现代占星中象征想象、理想、共情与模糊的界限。',
  Pluto: '现代占星中象征深层转变、权力、失去与重建。',
};
const rulers = 'Mars Venus Mercury Moon Sun Mercury Venus Mars Jupiter Saturn Saturn Jupiter'.split(' ');
const aspects = { 0: '合相', 60: '六合', 90: '四分', 120: '三分', 180: '对分' };
const zodiacKeys = ['fortune', 'spirit'];
const lotNames = ['福点', '精神点'];
const titles = Object.values(themes);
const upright = (s) => '<g class="upright-fixed">' + s + '</g>';
function hub(title, sub = '') {
  return (
    ring(112, 0.45) +
    ring(102, 0.75, 1, gold, '1 4') +
    pole(-90, 73, star(13)) +
    upright(type(0, -9, title, 32, '#ffedc8') + type(0, 34, sub, 18, blue)) +
    pole(90, 73, star(6))
  );
}
function dial(inner = '') {
  return frame() + engraving(120, 280, 268, 0.48) + ring(250, 0.43) + ring(184, 0.28) + inner;
}
function marker(id, text, x, y, col = gold, sz = 23) {
  return target(
    id,
    text,
    `<circle r="38" fill="transparent"/><g class="chosen">${ring(29, 0.85, 1.2, col)}${ring(34, 0.8, 1, col, '1 4')}</g>
    ${ring(17, 0.56, 1.2, col)}${star(12, col)}${type(0, 40, text, sz, col)}`,
    x,
    y,
  );
}
function clock(d) {
  let html = dial(hub('法达主限', '选择主星'));
  d.cycles.firdaria.forEach(({ start, lord }, i) => {
    const a = i * 40 - 90,
      k = namesOfPlanets.indexOf(lord),
      name = label(lord);
    html +=
      line(at(a, 114), at(a, 183), gold, 0.58) +
      pole(a, 309, upright(type(0, 0, date(start).slice(0, 4), 23)));
    html += target(
      'f' + i,
      name,
      k >= 0
        ? planet(k, lord, 68, name)
        : ring(23, 0.9) + star(16, i === 7 ? gold : blue) + type(0, 46, name, 21),
      ...xy(a, 214),
    );
  });
  return html;
}
function twin(d) {
  let html = frame() + compass();
  zodiacKeys.forEach((k, row) => {
    const r = row ? 157 : 252,
      col = row ? '#abd5ff' : gold;
    html += ring(r, 0.6, 1.5, col) + ring(r - 11, 0.55, 1, col, '1 5');
    d.cycles.zr_l1[k].forEach(({ sign, start }, i) => {
      const a = i * 30 - 90 + row * 15;
      html += target(
        'l' + row + '-' + i,
        lotNames[row] + ' ' + signName(sign),
        `<circle r="31" fill="#0e1730" stroke="${col}" stroke-opacity=".62"/><g class="chosen">${ring(37, 0.96, 1.4, col)}</g>` +
          zodiacIcon(zodiac.indexOf(sign), 35, col),
        ...xy(a, r),
      );
      if (!row) html += pole(a, 310, upright(type(0, 0, date(start).slice(0, 4), 20)));
    });
  });
  return html;
}
function memory(d) {
  const stars = [
    [-248, 42],
    [-194, -99],
    [-81, -152],
    [-62, -18],
    [60, 50],
    [101, -94],
    [209, -149],
    [250, -4],
  ];
  let html = frame() + ring(222, 0.3, 1, gold, '2 9') + ring(126, 0.3, 1, gold, '2 9');
  const events = d.hypotheses;
  if (!events.length) return html + hub('回望', '暂无往年记录');
  for (let i = 1; i < events.length; i++) html += line(stars[i - 1], stars[i], gold, 0.75, 1.8);
  events.forEach((h, i) => {
    const marked =
      state.history[i]?.experience || (state.history[i]?.result && state.history[i].result !== 'unknown');
    html += marker('m' + i, h.period, ...stars[i], marked ? '#b6ffdd' : gold);
  });
  return (
    html + place(0, 156, upright(star(27) + type(0, 61, '岁 月 留 痕', 25))) + pole(-90, 307, sphere(1, 72))
  );
}
function future(d) {
  let html = dial(hub('十年行运', '选择年份'));
  for (let i = 0; i < 10; i++) {
    const a = -90 + i * 36,
      r = i % 2 ? 182 : 219;
    const year = state.birth.year + i;
    html += line(at(a, r + 14), at(a, 337), blue, 0.48);
    const hits = d.transits.filter((t) => t.utc_date.startsWith(String(year)));
    for (let j = 0; j < Math.min(hits.length, 20); j++) {
      html += pole(a - 12 + j * 1.2, 286 + (j % 3) * 12, point(2 + (j % 3) * 0.6, '#a8deff'));
    }
    html += marker('y' + i, year, ...xy(a, r), i % 2 ? gold : '#c5e6ff', 24);
  }
  return html;
}
const themeHouses = [[10], [2, 8, 11], [7], [4]];
function themeRuler(c, i) {
  return rulers[SkyGeometry.house(c, themeHouses[i][0]).sign];
}
function paths(d) {
  let html = frame() + compass() + ring(210, 0.32) + ring(150, 0.5, 0.9, blue, '2 8');
  titles.forEach((title, i) => {
    const k = namesOfPlanets.indexOf(themeRuler(d.natal, i));
    const a = i * 90 - 90,
      c = [gold, '#b7ffdf', '#ffc5da', '#bcd8ff'][i];
    html += line(at(a, 83), at(a, 126), c) + pole(a, 307, star(10, c));
    html += target(
      'p' + i,
      title + ' · ' + label(namesOfPlanets[k]),
      ring(85, 0.55, 1.2, c) +
        ring(91, 0.75, 1, c, '1 5') +
        planet(k, '', 96, '') +
        type(0, 62, titles[i], 24, c),
      ...xy(a, 193),
    );
  });
  return html;
}
function book() {
  let html = frame() + pole(270, 177, sphere(11, 151)) + pole(90, 192, star(19));
  for (const flip of [1, -1]) {
    html += `<g transform="scale(${flip} 1)" stroke="url(#alloy)" fill="#141c37">
    <path d="M0-41Q122-87 260-51V138Q109 103 0 156Z" stroke-width="4"/>
    <path d="M0-42Q97-108 245-71V126Q107 95 0 148Z" stroke-width="1.5"/>
    <path d="M0-48Q96-114 235-92V114Q103 90 0 144Z" stroke-width="2"/>
    <path d="M19-44Q100-97 219-78V97Q116 78 19 118Z" fill="#1c2542" stroke-width=".75"/>
    </g>`;
  }
  html += target(
    'b0',
    '翻开书页',
    `<rect x="-245" y="-76" width="490" height="228" fill="transparent"/>` +
      place(-117, 10, ring(63) + ring(68, 0.7, 1, gold, '2 3') + star(41)) +
      type(120, -9, '命运之书', 27) +
      type(120, 33, '点击翻开', 18, blue),
  );
  for (let i = 0; i < 7; i++) {
    const a = 225 + 15 * i;
    html += target(
      'b' + (i + 1),
      chapterTitles[i],
      point(27, 'transparent') + type(0, 1, pad(i + 1), 22),
      ...xy(a, 307),
    );
  }
  return html;
}
function scene(d) {
  return [() => natalWheel(d.natal), clock, twin, memory, future, paths, book][stage](d);
}
function focusText(id) {
  const d = state.data,
    i = +id.slice(1);
  if (stage === 0 && /^[hz]/.test(id)) {
    const h = SkyGeometry.house(d.natal, SkyGeometry.numberFor(d.natal, id));
    const heading = id.startsWith('z') ? signNames[h.sign] + '座' : '第 ' + h.number + ' 宫';
    const subtitle = id.startsWith('z') ? '第 ' + h.number + ' 宫' : signNames[h.sign] + '座';
    return [
      heading,
      subtitle + ' · ' + houseThemes[h.number - 1],
      h.planets.length
        ? ''
        : '空宫 · 宫主星' +
          label(rulers[h.sign]) +
          '落第 ' +
          d.natal.planets[rulers[h.sign]].whole_sign_house +
          ' 宫',
      '宫位解读',
    ];
  }
  if (meanings[id]) {
    const p = d.natal.planets[id];
    return [label(id), pos(p.longitude) + ' · 第 ' + p.whole_sign_house + ' 宫', meanings[id][1], '落点解读'];
  }
  if (stage === 1) {
    const t = d.cycles.firdaria[i];
    return [
      label(t.lord) + '主限',
      months(t.start) + ' — ' + months(t.end),
      t.subperiods ? '沿着七个副限读下去。' : '交点主限没有细分副限。',
      '阅读周期',
    ];
  }
  if (stage === 2) {
    const [j, k] = id.slice(1).split('-').map(Number),
      t = d.cycles.zr_l1[zodiacKeys[j]][k];
    return [lotNames[j] + '轨迹', signName(t.sign), months(t.start) + ' — ' + months(t.end), '阅读轨迹'];
  }
  if (stage === 3)
    return [d.hypotheses[i].period + ' 年', '记忆星图', '那年，什么变化让你印象最深？', '写下记忆'];
  if (stage === 4) {
    const y = state.birth.year + i,
      hits = d.transits.filter((x) => x.utc_date.startsWith(String(y)));
    return [y + ' 年', '行运 · 次限推运', `这一年共记录到 ${hits.length} 次相位交会。`, '查看星象'];
  }
  if (stage === 5)
    return [
      titles[i],
      ['第十宫', '第二、八、十一宫', '第七宫', '第四宫'][i] + ' · 起点宫主星' + label(themeRuler(d.natal, i)),
      [
        '你想因为什么被人记住？',
        '哪些资源让你更有选择？',
        '什么关系让你能坦然表达？',
        '什么地方让你感到安心？',
      ][i],
      '查看主线',
    ];
  return [chapterTitles[Math.max(0, i - 1)], '命运之书', '阅读这一章的记录。', '翻开书页'];
}
