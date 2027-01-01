'use strict';
function node(tag, text, parent, cls) {
  const el = document.createElement(tag);
  if (text !== undefined) el.textContent = text;
  if (cls) el.className = cls;
  parent?.append(el);
  return el;
}
function panel(title, sub = 'DESTINY STUDIO') {
  resetReadingAnchor();
  $('panel').classList.remove('guided', 'choices', 'reader');
  const root = $('content');
  root.replaceChildren();
  root.scrollTop = 0;
  $('panelTitle').textContent = title;
  $('eyebrow').textContent = sub;
  $('status').textContent = '';
  if (!$('panel').open) $('panel').showModal();
  return root;
}
function button(parent, title, fn, cls = '') {
  const b = node('button', title, parent, cls);
  b.type = 'button';
  b.onclick = fn;
  return b;
}
function table(p, heads, rows) {
  const wrap = node('div', undefined, p, 'scroll'),
    el = node('table', undefined, wrap);
  const h = el.createTHead().insertRow();
  heads.forEach((s) => node('th', s, h));
  const body = el.createTBody();
  for (const row of rows) {
    const tr = body.insertRow();
    row.forEach((s) => node('td', s, tr));
  }
}
function fold(p, s) {
  const details = node('details', undefined, p);
  node('summary', s, details);
  return details;
}
function tabs(parent, items, i, fn) {
  const bar = node('div', undefined, parent, 'switches');
  const inner = node('div', undefined, parent);
  function update(j) {
    [...bar.children].forEach((b, k) => b.setAttribute('aria-pressed', String(j === k)));
    inner.replaceChildren();
    fn(j, inner);
  }
  items.forEach((item, j) => button(bar, item, () => update(j)));
  update(i);
}
const heading = (p, s) => node('h3', s, p);
const desc = (p, s) => node('p', s, p);
const hint = (p, s) => node('p', s, p, 'muted');
const lead = (p, s) => node('p', s, p, 'lead');
const cmd = (p) => node('div', undefined, p, 'cmd');
const dignityNames = { domicile: '入庙', exaltation: '擢升', detriment: '失势', fall: '落陷' };
const reviews = {
  unknown: '未知',
  concrete: '具体符合',
  broad: '宽泛符合',
  mismatch: '不符合',
  mixed: '混合',
};
function choice(p, title, items, initial, change) {
  const l = node('label', title, p),
    sel = node('select', undefined, l);
  for (const [k, v] of Object.entries(items)) node('option', v, sel).value = k;
  sel.value = initial;
  sel.onchange = () => change(sel.value);
  return sel;
}
function natalData(p, k, back) {
  const c = state.data.natal,
    entries = Object.entries(c.planets),
    links = aspectList(c);
  if (k && /^[zh]/.test(k)) {
    const h = SkyGeometry.numberFor(c, k);
    $('panel').classList.add('guided');
    const trail = { sections: houseTrail(c, h), cardIndex: back?.resume || 0 };
    const point = Insights.lens(state, h);
    const intro = trail.sections[0];
    if (intro.residents?.length) intro.detail = point.route;
    intro.detail += [2, 4, 7, 10].includes(h) ? point.example : point.interpretation;
    trail.sections.at(-1).detail += ' ' + point.interpretation;
    renderCards(p, trail, 'h' + h, h);
    if (back?.house && back.house !== h)
      button(
        p,
        '返回第 ' + back.house + ' 宫',
        () => openReading('h' + back.house, { resume: back.index }),
        'subtle',
      );
    nodeAxis(p, c, h);
    sensitivity(p, c);
    return;
  } else if (k) {
    const v = c.planets[k],
      house = v.whole_sign_house,
      i = namesOfPlanets.indexOf(k);
    if (back?.house)
      button(
        p,
        '返回第 ' + back.house + ' 宫导读',
        () => openReading('h' + back.house, { resume: back.index }),
        'subtle',
      );
    $('panel').classList.add('guided');
    emphasizeReadingAnchor(k);
    const header = node('div', undefined, p, 'placementHeader');
    const portrait = node('div', undefined, header, 'portrait');
    portrait.innerHTML = `<svg viewBox="-82 -82 164 164">${defs().replaceAll('knockout', 'port')}${ring(74, 0.55)}${ring(66, 0.7, 1, gold, '1 4')}${sphere(i, 121).replace('knockout', 'port')}</svg>`;
    const words = node('div', undefined, header);
    node('strong', PlacementGuide.house(house).topic, words);
    node('span', pos(v.longitude) + ' · ' + motion(v), words);
    planetStory(p, c, k, v);
    const related = links.filter((t) => [t.m, t.n].includes(k));
    if (related.length) {
      const near = related[0];
      node('h3', label(near.n) + aspects[near.a] + label(near.m), p);
      desc(p, ReadingDepth.aspect(c, near).text);
      if (related.length > 1)
        ReportView.depth(
          p,
          related.slice(1).map((x) => ReadingDepth.aspect(c, x)),
        );
      table(
        fold(p, '与其他行星的相位 · ' + related.length),
        ['关联星体', '相位', '容许度'],
        related.map((t) => [
          label(t.m === k ? t.n : t.m),
          aspects[t.a] + ' ' + t.a + '°',
          t.orb.toFixed(2) + '°',
        ]),
      );
    }
    button(p, '查看第 ' + house + ' 宫', () => openReading('h' + house), 'subtle');
    node('br', undefined, p);
    button(p, '全部星体', () => openReading(null), 'subtle');
  } else {
    lead(p, `太阳${signName(c.planets.Sun.longitude)} · 月亮${signName(c.planets.Moon.longitude)}`);
    desc(p, `上升${pos(c.asc)}　天顶${pos(c.mc)}`);
    hint(
      p,
      `${c.sect === 'night' ? '夜盘' : '日盘'} · 热带黄道 · 整宫制 · ${c.ephemeris} · ${state.birth.certainty}`,
    );
    if (state.demo) button(p, '生成我的星盘', birthPanel, 'primary');
    button(p, '阅读完整本命报告', () => ReportView.fullNatal(state, () => openReading(null)), 'primary');
    heading(p, '从你关心的事出发');
    const topics = node('div', undefined, p, 'switches');
    titles.forEach((title, i) =>
      button(topics, title, () => {
        setTopic(title);
        openReading('h' + themeHouses[i][0]);
      }),
    );
    const houseList = fold(p, '十二宫分别看什么');
    houseList.classList.add('houseIndex');
    for (let h = 1; h <= 12; h++) {
      const row = SkyGeometry.house(c, h);
      const b = button(houseList, '', () => openReading('h' + h), 'guideLine');
      node('strong', '第 ' + h + ' 宫 · ' + PlacementGuide.house(h).topic, b);
      const residents = row.planets.map(([key]) => label(key)).join('、');
      node(
        'span',
        signNames[row.sign] + '座 · ' + (residents || '空宫，宫主星为' + label(rulers[row.sign])),
        b,
      );
    }
    const ruler = rulers[Math.floor(c.asc / 30)];
    button(
      p,
      '命主星 · ' + label(ruler) + ' · 第 ' + c.planets[ruler].whole_sign_house + ' 宫',
      () => openReading(ruler),
      'row',
    );
    sensitivity(p, c);
    nodeAxis(p, c);
    heading(p, '选择一颗星，阅读它的落点');
    for (const [name, v] of entries) {
      const b = button(p, '', () => openReading(name), 'row planet-row');
      node('span', bodyTitle(name, v), b);
      node('span', pos(v.longitude), b);
      node('span', '第 ' + v.whole_sign_house + ' 宫', b);
      b.insertAdjacentHTML('beforeend', icon('next'));
    }
    table(
      fold(p, '精确位置与传统尊贵'),
      ['星体', '黄经', '传统尊贵'],
      entries.map(([n, v]) => [
        label(n),
        v.longitude.toFixed(4) + '°',
        v.dignity?.map((t) => dignityNames[t]).join('、') || '—',
      ]),
    );
    hint(p, '℞ 表示逆行。主要相位的容许度为 6°，六合为 4°。');
    table(
      fold(p, '主要相位'),
      ['星体', '相位', '容许度'],
      links.map((t) => [
        label(t.n) + ' · ' + label(t.m),
        aspects[t.a] + ' ' + t.a + '°',
        t.orb.toFixed(2) + '°',
      ]),
    );
  }
  hint(
    p,
    '星盘按整宫制划分十二宫。细线末端的光点标记实际黄经，星体高度、大小与间距为视觉示意。占星解读仅供自我探索。',
  );
}
function clockData(p, id) {
  const d = state.data,
    ms = d.cycles.firdaria,
    ref = state.birth.year;
  const current = StudyTools.timeline(state);
  activeClock(p, current);
  const selectedIndex = id ? +id.slice(1) : current.index;
  if (selectedIndex < 0) hint(p, '下方仅列出首轮历史区间，不重复推演法达。');
  tabs(
    p,
    ms.map((m) => label(m.lord)),
    selectedIndex < 0 ? ms.length - 1 : selectedIndex,
    (i, sub) => {
      setReadingFocus(selectedIndex < 0 && i === ms.length - 1 ? null : 'f' + i);
      const m = ms[i];
      lead(sub, label(m.lord) + '主限');
      desc(sub, date(m.start) + ' 至 ' + date(m.end));
      if (meanings[m.lord]) hint(sub, meanings[m.lord][0] + ' · ' + meanings[m.lord][1]);
      ReportView.depth(sub, [ReadingDepth.timeLord(d.natal, m.lord)]);
      if (current.major === m.lord && current.minor)
        ReportView.depth(sub, [ReadingDepth.timeLord(d.natal, current.minor.lord)]);
      if (m.subperiods)
        table(
          sub,
          ['副限', '开始', '结束'],
          m.subperiods.map((x) => [
            label(x.lord) + (current.minor === x ? ' · 所在期' : ''),
            x.start.slice(0, 16).replace('T', ' '),
            x.end.slice(0, 16).replace('T', ' '),
          ]),
        );
      else hint(sub, '交点主限没有副限。');
    },
  );
  table(
    fold(p, '年度小限 · 按生日计算'),
    ['年龄', '生日年开始', '宫位', '主星'],
    d.cycles.profections.map((x) => [x.age, date(x.start), x.house, label(x.lord)]),
  );
  table(
    fold(p, '法达与年度小限交集'),
    ['主限 / 副限', '年主星', '开始', '结束'],
    d.overlaps
      .filter((x) => +x.end.slice(0, 4) >= ref && +x.start.slice(0, 4) < ref + 10)
      .map((x) => [label(x.major) + ' / ' + label(x.sub), label(x.annual), date(x.start), date(x.end)]),
  );
}
const lotNote = '两点落在同一星座。这套算法从星座起算，两条轨迹的时间表相同，只换一个角度来读。';
function lotData(p, id) {
  const d = state.data,
    c = d.natal;
  lead(p, '福点 · ' + pos(c.fortune));
  desc(p, '精神点 · ' + pos(c.spirit));
  if (StudyTools.sharedLotSign(c)) desc(p, lotNote);
  hint(
    p,
    c.sect === 'night'
      ? '夜盘以「上升 ＋ 太阳 − 月亮」求福点，精神点对调日月。'
      : '日盘以「上升 ＋ 月亮 − 太阳」求福点，精神点对调日月。',
  );
  const now = StudyTools.timeline(state);
  const [which, index] = id ? id.slice(1).split('-').map(Number) : [0, now.lotIndices[0]];
  hint(p, '福点侧重所处环境和可用条件，精神点侧重主动选择。两者都属于传统象征。');
  tabs(p, lotNames, which, (row, inner) => {
    const key = zodiacKeys[row],
      list = d.cycles.zr_l1[key];
    tabs(
      inner,
      list.map((t) => signName(t.sign)),
      Math.max(0, row === which ? index : now.lotIndices[row]),
      (i, q) => {
        setReadingFocus('l' + row + '-' + i);
        if (now.lotIndices[row] < 0) hint(q, '参考时刻已超出展示范围，下方为历史区间。');
        const t = list[i];
        desc(q, signName(t.sign) + ' · ' + date(t.start) + ' 至 ' + date(t.end));
        const h = SkyGeometry.wrap(zodiac.indexOf(t.sign) - Math.floor(c.asc / 30), 12) + 1;
        ReportView.depth(q, [ReadingDepth.section('这段轨迹涉及的领域', ReadingDepth.lordText(c, h))]);

        const second = d.cycles.zr_l2[key].filter((x) => x.parent === t.sign);
        const current = StudyTools.at(second, now.time);
        if (current >= 0)
          hint(
            q,
            (now.today ? '当前' : '探索起点') +
              '第二层 · ' +
              signName(second[current].sign) +
              '，至 ' +
              date(second[current].end),
          );
        table(
          q,
          ['第二层', '开始', '结束', '松绑'],
          d.cycles.zr_l2[key]
            .filter((x) => x.parent === t.sign)
            .map((x) => [signName(x.sign), date(x.start), date(x.end), x.loosening ? '是' : '—']),
        );
      },
    );
    table(
      fold(inner, '第一层全部周期'),
      ['星座', '开始', '结束'],
      list.map((x) => [signName(x.sign), date(x.start), date(x.end)]),
    );
  });
  hint(p, '黄道释放采用 360 日年和 30 日月的实验约定。两条轨迹来自同一张盘。');
}
function transitText(x) {
  return `${x.utc_date} · ${label(x.planet)}${aspects[x.aspect]}${label(x.target)} (${x.aspect}°)`;
}
function memoryData(p, id) {
  const list = state.data.hypotheses;
  if (!list.length) return hint(p, '回顾从六岁起算，所选区间暂无可供对照的记录。');
  hint(p, '先写下你记得的事，再看这一年的对照问题。可以保留空白和反例。');
  const method = fold(p, '这些年份是如何选出的？');
  hint(
    method,
    list[0].archived
      ? '这份档案沿用导出时的问题和相位，避免重算后改变原有对照。'
      : '从六岁起，最多回看 25 年。把有相位的年份分散取样，最多八年。逐年轮换参考月份，取最接近该月份的相位。',
  );
  hint(method, '问题根据本命点预先选定。回忆可能受提示和选择偏差影响，不能据此检验占星的预测能力。');
  tabs(
    p,
    list.map((t) => t.period),
    id ? +id.slice(1) : 0,
    (i, q) => {
      setReadingFocus('m' + i);
      const h = list[i],
        old = state.history[i];
      lead(q, h.period + ' 年');
      const a = node('textarea', undefined, q);
      a.setAttribute('aria-label', '这一年的实际经历');
      a.placeholder = '先记下月份和一件具体的事。想不起来也没关系。';
      a.value = old?.experience || '';
      a.maxLength = 5000;
      const inspect = node('div', undefined, q);
      const action = button(q, '揭示对照问题', () => reveal(true), 'primary');
      const entry = {
        experience: a.value,
        result: StudyTools.verdict(old),
        revealed: !!old?.revealed,
        notedFirst: old?.notedFirst ?? null,
      };
      function record() {
        entry.experience = a.value;
        const result = StudyTools.verdict(entry);
        state.history[i] = { ...entry, result };
        revise();
        const star = $('wheel').querySelector('[data-id="m' + i + '"]');
        star?.classList.toggle('recorded', !!entry.experience.trim() || result !== 'unknown');
      }
      a.oninput = record;
      function reveal(manual) {
        if (manual) {
          entry.revealed = true;
          entry.notedFirst = !!a.value.trim();
          record();
        }
        action.hidden = true;
        node('blockquote', h.claim, inspect);
        hint(inspect, transitText(h.event) + ' · UTC' + (h.archived ? ' · 档案原题' : ''));
        const sel = choice(inspect, '与你记得的情况相比', reviews, entry.result, (value) => {
          entry.result = value;
          record();
        });
        hint(inspect, h.criterion + '。也可能源于' + h.alternative + '。');
        button(
          inspect,
          '记入本次探索',
          () => {
            if (!a.value.trim() && ['concrete', 'broad', 'mixed'].includes(sel.value)) {
              $('status').textContent = '请补充用于对照的经历，或将结果保留为未知。';
              return;
            }
            record();
            $('panel').close();
            selected = null;
            notice('已记入本次探索');
          },
          'primary',
        );
      }
      if (entry.revealed) reveal(false);
      hint(q, saveHere ? '已开启此浏览器自动保存。' : '仅保留在当前页面，刷新前请导出档案。');
    },
  );
}
function yearData(p, id) {
  const d = state.data;
  tabs(
    p,
    Array.from({ length: 10 }, (_, i) => state.birth.year + i),
    id ? +id.slice(1) : 0,
    (i, q) => {
      setReadingFocus('y' + i);
      const y = String(state.birth.year + i),
        r = d.progressions.find((x) => x.date.startsWith(y));
      if (r) {
        lead(q, y + ' 年 · 次限推运');
        desc(q, '太阳 ' + pos(r.secondary.Sun) + '　月亮 ' + pos(r.secondary.Moon));
        hint(q, r.date + ' · 太阳弧 ' + r.solar_arc.toFixed(2) + '°');
      }
      const hits = d.transits.filter((t) => t.utc_date.startsWith(y));
      const pick = Journey.windowOf(state, state.journey.months).pick;
      if (pick && pick.utc_date.startsWith(y)) {
        heading(q, '你在导读中看到的交会');
        desc(q, Journey.transitMeaning(pick));
        ReportView.depth(q, ReadingDepth.transit(d.natal, pick));
      }
      heading(q, '行运相位');
      if (hits.length) {
        const groups = StudyTools.transitGroups(hits);
        desc(q, groups.length + ' 组相位，共 ' + hits.length + ' 次交会。');
        const repeats = groups.filter((t) => t.dates.length > 1);
        if (repeats.length) {
          hint(q, '同一组相位可在顺行、逆行中反复出现，次数不代表事件数量。');
          const rep = fold(q, '往返经过的相位 · ' + repeats.length + ' 组');
          for (const item of repeats) {
            heading(rep, label(item.planet) + aspects[item.aspect] + '本命' + label(item.target));
            desc(rep, item.dates.join('　') + ' UTC');
          }
        }
        const interpreted = fold(q, '逐组解读本年所有行运');
        for (const g of groups) {
          const title = label(g.planet) + aspects[g.aspect] + '本命' + label(g.target);
          const detail = fold(interpreted, title);
          desc(detail, g.dates.join('、') + ' UTC');
          desc(detail, Insights.crossing(g));
          ReportView.depth(detail, ReadingDepth.transit(d.natal, g));
        }
        table(
          fold(q, '按日期查看全部交会'),
          ['日期 · UTC', '行运星', '本命点', '相位'],
          hits.map((t) => [
            t.utc_date,
            label(t.planet),
            label(t.target),
            aspects[t.aspect] + ' ' + t.aspect + '°',
          ]),
        );
      } else hint(q, '这一年没有扫描到所选相位。');
    },
  );
  hint(p, '逐日扫描木星至冥王星的合相、四分和对分，可能遗漏相切。日期表示相位位置，无法预言生活事件。');
}
function houseData(c, h) {
  const i = (Math.floor(c.asc / 30) + h - 1) % 12,
    n = rulers[i],
    v = c.planets[n];
  return [
    h + ' 宫 · ' + signNames[i] + '座',
    label(n),
    signName(v.longitude) + ' · ' + v.whole_sign_house + ' 宫',
  ];
}
function pathData(p, id) {
  const d = state.data,
    c = d.natal;
  id = StudyTools.focus(state, 5, id);
  tabs(p, titles, id ? +id.slice(1) : 0, (i, q) => {
    setReadingFocus('p' + i);
    const topic = focusText('p' + i);
    lead(q, topic[2]);
    const thread = Insights.thread(state, i);
    desc(q, thread.insight);
    desc(q, thread.detail);

    hint(q, '图上的' + label(themeRuler(c, i)) + '是第 ' + themeHouses[i][0] + ' 宫的传统宫主星。');
    heading(q, '宫主星与落点');
    const houses = [
      [10, 6],
      [2, 8, 11],
      [7, 5],
      [4, 1],
    ][i];
    table(
      q,
      ['起点', '宫主星', '落点'],
      houses.map((h) => houseData(c, h)),
    );
    if (i === 0) desc(q, '天顶 · ' + pos(c.mc));
    const refs = d.evidence?.themes[Object.keys(themes)[i]]?.natal_refs || [];
    const extras = refs.filter((x) => x.startsWith('planet:')).map((x) => x.slice(7));
    const targets = new Set([
      ...houses.map((h) => rulers[(Math.floor(c.asc / 30) + h - 1) % 12]),
      ...extras,
      ...[['Mars', 'Saturn'], ['Venus', 'Jupiter'], ['Venus', 'Moon'], ['Moon']][i],
    ]);
    for (const n of targets) {
      const v = c.planets[n];
      const note = fold(q, label(n) + ' · ' + pos(v.longitude) + ' · 第 ' + v.whole_sign_house + ' 宫');
      const reading = PlacementGuide.read(v.whole_sign_house, n);
      lead(note, reading.summary);
      desc(note, reading.detail);
      ReportView.depth(
        note,
        ReadingDepth.planet(c, n, { links: false }).filter((x) => x.title !== '落宫如何表现'),
      );
    }
    const hits = d.transits.filter((t) => targets.has(t.target) || (i === 0 && t.target === 'MC'));
    if (hits.length)
      table(
        fold(q, '相关行运'),
        ['日期 · UTC', '行运', '相位', '本命'],
        hits.map((t) => [t.utc_date, label(t.planet), aspects[t.aspect], label(t.target)]),
      );
    hint(q, '解读用于整理想法。涉及金钱、职业与关系的决定，请结合现实条件判断。');
  });
}
let readingFocus = null;
function setReadingFocus(id) {
  readingFocus = id;

  if (stage !== 6 && selected !== id && !busy) selectStar(id);
}
function openReading(id, back) {
  if (stage === 6 && !back?.appendix) return LifeBook.open(id);
  setReadingFocus(id);
  const p = panel(
    stage === 0 && id
      ? state.data.natal.planets[id]
        ? placementCard(id, state.data.natal.planets[id]).title
        : focusText(id)[0]
      : back?.appendix
        ? '完整研究资料'
        : shortTitles[stage],
    'CHAPTER ' + pad(stage + 1) + '  /  07',
  );
  const house = stage === 0 && /^[hz]/.test(id) ? SkyGeometry.numberFor(state.data.natal, id) : null;
  if (stage > 0 && stage < 6) {
    $('panel').classList.add('guided');
    const guide = Journey.chapters(state)[stage];
    desc(fold(p, '这一章怎么看'), guide.why);
  }
  if (stage === 0 && id) natalData(p, id, back);
  if (isLocal) {
    const a = button(
      p,
      house ? '用 AI 解读第 ' + house + ' 宫' : stage === 6 ? '✧  AI 综合解读' : '✧  与 AI 探索此处',
      () => guidePanel(readingFocus),
      'aiEntry',
    );
    a.title = '使用当前章节和落点作为上下文';
  }
  if (stage !== 0 || !id)
    [natalData, clockData, lotData, memoryData, yearData, pathData, bookData][stage](p, id, back);
  if (!isLocal && stage !== 6) button(p, '探索向导', () => guidePanel(id), 'subtle');
}
function download(name, text, type) {
  const url = URL.createObjectURL(new Blob([text], { type: type + ';charset=utf-8' }));
  const a = node('a');
  a.href = url;
  a.download = name;
  a.click();
  setTimeout(() => URL.revokeObjectURL(url), 2000);
}
// Local interpretations stay out of the AI request, archived messages and numeric chart.
function chartReadings(chart) {
  return Array.from({ length: 12 }, (_, index) => {
    const h = index + 1,
      info = PlacementGuide.house(h),
      { planets, sign } = SkyGeometry.house(chart, h);
    const text = [info.about, ...ReadingDepth.houseInfo(chart, h).map((x) => x.title + ' · ' + x.text)];
    for (const [key] of planets) {
      const { summary, detail } = PlacementGuide.read(h, key);
      text.push(
        label(key) + '落第 ' + h + ' 宫 · ' + summary + detail,
        ...ReadingDepth.planet(chart, key).map((x) => x.title + ' · ' + x.text),
      );
    }
    if (!planets.length) {
      const key = rulers[sign];
      text.push('空宫 · 宫主星' + label(key) + '落第 ' + chart.planets[key].whole_sign_house + ' 宫。');
    }
    return { heading: '第 ' + h + ' 宫 · ' + info.topic, text };
  });
}
function pageText(i, withLog = true) {
  const d = state.data,
    c = d.natal,
    ref = state.birth.year,
    text = [];
  if (i === 0) {
    text.push(
      state.birth.birth.replace('T', ' ') + ' · ' + state.birth.tz + ' · ' + state.birth.certainty,
      c.ephemeris + ' · 热带黄道 · 整宫制 · ' + (c.sect === 'night' ? '夜盘' : '日盘'),
      '上升 ' + pos(c.asc) + '　天顶 ' + pos(c.mc),
      ...Object.entries(c.planets).map(
        ([n, v]) => label(n) + '　' + pos(v.longitude) + ' · 第 ' + v.whole_sign_house + ' 宫',
      ),
    );
  }
  if (i === 0 && c.nodes) {
    for (const [k, name] of [
      ['north', '北交点'],
      ['south', '南交点'],
    ]) {
      const pt = c.nodes[k];
      text.push(name + '（平） ' + pos(pt.longitude) + ' · 第 ' + pt.whole_sign_house + ' 宫');
    }
    text.push(
      '逆行星体 · ' +
        (Object.keys(c.planets)
          .filter((k) => motion(c.planets[k]) === '逆行')
          .map(label)
          .join('、') || '无'),
    );
  }
  if (i === 1) {
    const current = StudyTools.timeline(state);
    text.push('参照时刻 · ' + current.time.replace('T', ' ').slice(0, 16) + ' · ' + state.birth.tz);
    if (current.major)
      text.push(
        label(current.major) + '主限' + (current.minor ? ' · ' + label(current.minor.lord) + '副限' : ''),
      );
    else text.push('已超出首轮法达的 75 年范围。');
    if (current.annual)
      text.push(
        current.annual.age +
          ' 岁 · 第 ' +
          current.annual.house +
          ' 宫年 · 年主星' +
          label(current.annual.lord),
      );
    for (const m of d.cycles.firdaria)
      text.push(label(m.lord) + '主限　' + date(m.start) + ' 至 ' + date(m.end));
  }
  if (i === 2 && StudyTools.sharedLotSign(c)) text.push(lotNote);
  if (i === 2)
    zodiacKeys.forEach((k, j) => {
      text.push(
        lotNames[j] + ' · ' + pos(c[k]),
        ...d.cycles.zr_l1[k]
          .filter((q) => +q.end.slice(0, 4) >= ref && +q.start.slice(0, 4) <= ref + 10)
          .map((q) => signName(q.sign) + '　' + date(q.start) + ' 至 ' + date(q.end)),
      );
    });
  if (i === 3) {
    const counts = {};
    d.hypotheses.forEach((h, k) => {
      const v = state.history[k],
        kind = reviews[v?.result || 'unknown'];
      counts[kind] = (counts[kind] || 0) + 1;
      text.push(h.period + ' · ' + kind + '　' + (v?.experience || '未填写'));
      if (v?.revealed) text.push('对照问题　' + h.claim, transitText(h.event) + ' · UTC');
    });
    text.unshift(
      Object.entries(counts)
        .map(([a, b]) => a + ' ' + b)
        .join(' · ') || '暂无回顾记录',
    );
  }
  if (i === 4) {
    text.push('逐年次限快照 · 行运日期以 UTC 表示');
    for (const q of d.progressions.slice(0, 10)) {
      const hits = d.transits.filter((t) => t.utc_date.startsWith(q.date.slice(0, 4)));
      text.push(
        q.date +
          '　次限太阳 ' +
          pos(q.secondary.Sun) +
          ' · 月亮 ' +
          pos(q.secondary.Moon) +
          '　行运相位 ' +
          StudyTools.transitGroups(hits).length +
          ' 组 · ' +
          hits.length +
          ' 次交会',
      );
    }
  }
  if (i === 5)
    themeHouses.forEach((houses, j) =>
      text.push(titles[j] + '　' + houses.map((h) => houseData(c, h).join(' · ')).join(' / ')),
    );
  if (i === 6)
    text.push(
      `已到访 ${state.visited.length} 章。关注方向为${state.focus}。`,
      '星体与周期是计算结果，往事由你记录，解读仅供象征性探索。',
    );
  if (withLog && i === 0) {
    text.push('', '本盘落星解读 · 占星象征，仅供参考');
    for (const item of chartReadings(c)) text.push('', item.heading, ...item.text);
  }
  if (withLog && state.messages[i]?.length)
    text.push(
      '',
      '探索向导 · 对话记录',
      ...state.messages[i].map(
        (m) =>
          (m.role === 'user' ? '我　' : '向导　') + m.text + (m.truncated ? '（正文达到输出上限）' : ''),
      ),
    );
  return text.join('\n');
}
function exportBook(html) {
  if (!html) {
    // Encode free text as Markdown text, including imported prompts and model answers.
    const escape = (v) => v.replace(/[\\`*_{}[\]()#+!|~<>]/g, '\\$&');
    const mark =
      '# 命运星图 · 完整研究资料\n\n' +
      chapterTitles
        .map((n, i) => '## ' + pad(i + 1) + '　' + n + '\n\n' + escape(pageText(i)))
        .join('\n\n');
    return download('destiny-research.md', mark, 'text/markdown');
  }
  const doc = document.implementation.createHTMLDocument('命运星图 · 完整研究资料');
  const meta = doc.createElement('meta');
  meta.setAttribute('charset', 'UTF-8');
  doc.head.prepend(meta);
  const view = node('meta', undefined, doc.head);
  view.name = 'viewport';
  view.content = 'width=device-width, initial-scale=1';
  node(
    'style',
    'body{color:#f9e0b4;background:#0a1024;margin:2em auto;max-width:48em;padding:0 5vw;font:18px/1.8 serif;overflow-wrap:anywhere}article{padding:.5em 1.2em;margin:1em 0;border:1px solid #675a49;border-radius:14px;background:#121a31}article small{color:#f2cd8d}blockquote{margin:.7em 0;color:#f9e0b4}h2{margin-top:2em;border-top:1px solid #675a49;padding-top:1em}p{color:#e2e5f1;white-space:pre-wrap;overflow-wrap:anywhere}',
    doc.head,
  );
  node('h1', '命运星图 · 完整研究资料', doc.body);
  chapterTitles.forEach((title, i) => {
    node('h2', pad(i + 1) + '　' + title, doc.body);
    node('p', pageText(i, false), doc.body);
    if (i === 0) {
      const local = fold(doc.body, '本盘落星解读 · 占星象征，仅供参考');
      for (const item of chartReadings(state.data.natal)) {
        const section = node('article', undefined, local);
        node('h3', item.heading, section);
        for (const paragraph of item.text) node('p', paragraph, section);
      }
    }
    for (const m of state.messages[i] || []) {
      if (m.role === 'assistant' && validSections(m.sections)) {
        for (const c of m.sections) {
          const block = node('article', undefined, doc.body);
          node('h3', c.title, block);
          node('p', c.insight, block);
          node('small', c.evidence.join('　·　'), block);
          node('p', c.detail, block);
          if (c.question) node('blockquote', c.question, block);
        }
      } else node('p', (m.role === 'user' ? '我　' : '向导　') + m.text, doc.body);
    }
  });
  download('destiny-research.html', '<!doctype html>' + doc.documentElement.outerHTML, 'text/html');
}
function renderCards(chat, last, id, house = null) {
  const cards = last.sections;
  const reader = node('section', undefined, chat, 'guidedReader');
  const directory =
    last.local && cards.length > 5 ? fold(reader, '阅读目录 · ' + cards.length + ' 段') : null;
  const stars = node('nav', undefined, directory || reader, 'readingStars');
  if (directory) stars.classList.add('houseSteps');
  if (house) stars.classList.add('houseSteps');
  stars.setAttribute('aria-label', house ? '宫位导读' : '解读段落');
  const body = node('div', undefined, reader, 'guidedCard');
  body.setAttribute('aria-live', 'polite');
  const nav = cmd(reader);
  const browse = cmd(reader);
  let index = Math.min(last.cardIndex || 0, cards.length - 1);
  function reveal(n, scroll = false) {
    index = n;
    if (directory) directory.open = false;
    last.cardIndex = n;
    const c = cards[n];
    body.replaceChildren();
    [...stars.children].forEach((el, i) => {
      el.classList.toggle('passed', i <= n);
      el.setAttribute('aria-current', i === n ? 'step' : 'false');
    });
    const line = node('div', undefined, body, 'readingHeader');
    const heading = house
      ? n === 0
        ? '宫位含义'
        : c.factors
          ? '落宫解读'
          : '传统宫主星'
      : last.local
        ? '本地解读'
        : 'AI 解读';
    node('small', heading + ' · ' + (n + 1) + ' / ' + cards.length, line, 'readingCount');
    const anchor = findReadingAnchor(c.anchor) || findReadingAnchor(id);
    const target = node('div', undefined, line, 'readingTarget');
    function light(point) {
      target.replaceChildren();
      if (!point) return resetReadingAnchor();
      emphasizeReadingAnchor(point);
      if (last.local && c.anchors?.length > 1 && point === anchor) {
        const pair = stage === 0 ? c.pair || null : null;
        stageLights(c.anchors, pair, true);
      }
      if (stage === 0 && namesOfPlanets.includes(point)) {
        const orb = node('span', undefined, target, 'guideOrb');
        orb.innerHTML =
          '<svg viewBox="-32 -32 64 64" aria-hidden="true">' +
          sphere(namesOfPlanets.indexOf(point), 64) +
          '</svg>';
      }
      node('span', focusText(point)[0], target);
    }
    light(anchor);
    node('h2', c.title, body);
    node('p', c.insight, body, 'guidedInsight');
    const evidence = node('div', undefined, body, 'evidenceChips');
    c.evidence.forEach((v, j) => {
      const point = findReadingAnchor(c.anchors?.[j]);
      if (!point) return node('span', v, evidence);
      const b = button(evidence, v, () => {
        light(point);
        for (const peer of evidence.querySelectorAll('button'))
          peer.setAttribute('aria-pressed', String(peer === b));
      });
      b.setAttribute('aria-pressed', String(point === anchor));
      b.title = '在星图上查看' + focusText(point)[0];
    });
    if (c.key) node('h3', '从哪里看出来', body);
    if (c.detail) node('p', c.detail, body, 'guidedDetail');
    if (last.local || house) ReportView.depth(body, c.depth);
    if (c.key) ReportView.explain(body, c);
    if (house && c.residents?.length) {
      const group = node('div', undefined, body, 'placementRows');
      node('small', '本宫落星 · ' + c.residents.length, group);
      for (const [i, resident] of c.residents.entries()) {
        const row = button(group, '', () => reveal(i + 1, true), 'placementRow');
        const orb = node('span', undefined, row, 'guideOrb');
        orb.innerHTML =
          '<svg viewBox="-32 -32 64 64" aria-hidden="true">' +
          sphere(namesOfPlanets.indexOf(resident.anchor), 64) +
          '</svg>';
        const text = node('span', undefined, row);
        node('strong', resident.title, text);
        node('span', resident.insight, text);
        row.insertAdjacentHTML('beforeend', icon('next'));
      }
    }
    if (house && (c.factors || c.example)) readingNotes(body, c);
    else if (c.question) node('blockquote', c.question, body);
    if (isLocal && !house && stage < 6 && chat.isConnected && chat.closest('#content'))
      ReportView.follow(body, c, n, last.local);
    prev.disabled = n === 0;
    const end = n === cards.length - 1;
    next.disabled = end && !house && !last.local;
    next.textContent = house
      ? end
        ? c.destination
          ? '前往第 ' + c.destination + ' 宫'
          : '回看本宫'
        : '读' + cards[n + 1].tab
      : end
        ? last.local
          ? '回到导读'
          : '本次探索完成'
        : directory
          ? '下一段 · ' + cards[n + 1].title
          : '点亮下一段';
    next.onclick = () => {
      if (!end) reveal(n + 1, true);
      else if (house && c.destination) openReading('h' + c.destination, { house, index: n });
      else if (house) reveal(0, true);
      else if (last.local) $('panel').close();
    };
    browse.replaceChildren();
    if (house && c.inspect)
      button(
        browse,
        '查看' + label(c.inspect) + '的相位与落点',
        () => openReading(c.inspect, { house, index: n }),
        'subtle',
      );
    browse.hidden = !browse.children.length;
    body.classList.remove('cardReveal');
    void body.offsetWidth;
    body.classList.add('cardReveal');
    if (scroll) reader.scrollIntoView({ block: 'start', behavior: calm.matches ? 'auto' : 'smooth' });
  }
  cards.forEach((c, i) => {
    const b = button(stars, house ? c.tab : directory ? i + 1 + ' · ' + c.title : '✧', () =>
      reveal(i, true),
    );
    b.setAttribute('aria-label', (house ? c.tab + ' · ' : '') + '第 ' + (i + 1) + ' 段 · ' + c.title);
  });
  const prev = button(nav, '上一段', () => reveal(index - 1, true));
  const next = button(nav, '点亮下一段', null, 'primary');
  reveal(index);
}
function bookData(p, id) {
  const start = Math.max(0, id ? +id.slice(1) - 1 : 0);
  let i = start;
  const main = node('div', undefined, p);
  const controls = cmd(p),
    prev = button(controls, '上一页', () => flip(i - 1)),
    num = node('span', '', controls),
    next = button(controls, '下一页', () => flip(i + 1));
  function flip(index) {
    i = index;
    main.replaceChildren();
    lead(main, chapterTitles[i]);
    resetReadingAnchor();
    const messages = state.messages[i] || [];
    const latest = messages.findLastIndex((m) => m.role === 'assistant' && validSections(m.sections));
    $('panel').classList.toggle('guided', latest >= 0);
    if (latest >= 0) {
      renderCards(main, messages[latest], 'b' + (i + 1));
      const facts = fold(main, '本章资料');
      node('p', pageText(i, false), facts, 'bookText');
    } else node('p', pageText(i, false), main, 'bookText');
    if (messages.length) {
      const log = fold(main, '查看本章完整对话');
      for (const m of messages) {
        heading(log, m.role === 'user' ? '我的提问' : '星语向导');
        node('p', m.text, log, 'bookText');
      }
    }
    if (i === 0) {
      const reference = fold(main, '本盘落星解读 · 按宫位查看');
      for (const line of chartReadings(state.data.natal)) {
        const section = fold(reference, line.heading);
        for (const paragraph of line.text) desc(section, paragraph);
      }
    }
    num.textContent = pad(i + 1) + ' / 07';
    prev.disabled = i === 0;
    next.disabled = i === 6;
    p.scrollTop = 0;
  }
  flip(i);
  hint(p, '这里将导出全部出生资料、回顾和向导对话，包含未收录的章节。请妥善保管。');
  const acts = cmd(p);
  button(acts, '全部资料 Markdown', () => exportBook(false));
  button(acts, '全部资料 HTML', () => exportBook(true));
}
function checkBirth(b) {
  if (
    !b ||
    typeof b.birth !== 'string' ||
    !/^\d{4}-\d\d-\d\dT\d\d:\d\d(:\d\d)?$/.test(b.birth) ||
    !Number.isFinite(Date.parse(b.birth + 'Z')) ||
    new Date(b.birth + 'Z').toISOString().slice(0, b.birth.length) !== b.birth
  )
    throw Error('请检查出生日期和时间。');
  if (
    +b.birth.slice(0, 4) < 1800 ||
    !Number.isInteger(b.year) ||
    b.year < 1900 ||
    b.year > 2100 ||
    b.year <= +b.birth.slice(0, 4)
  )
    throw Error('请检查出生年。探索起始年须晚于出生年，并介于 1900 和 2100 年之间。');
  if (!Number.isFinite(b.lat) || Math.abs(b.lat) >= 66 || !Number.isFinite(b.lon) || Math.abs(b.lon) > 180)
    throw Error('请检查坐标，纬度需在南北纬 66° 以内。');
  if (typeof b.tz !== 'string' || !b.tz.trim() || ![0, 1, null].includes(b.fold ?? null))
    throw Error('请检查时区与夏令时。');
  try {
    new Intl.DateTimeFormat('en', { timeZone: b.tz });
  } catch {
    throw Error('时区无效。请使用 Asia/Shanghai 等 IANA 时区。');
  }
}
async function post(url, data) {
  const r = await fetch(url, {
    method: 'POST',
    headers: { 'Content-Type': 'application/json' },
    body: JSON.stringify(data),
  });
  if (r.status === 404 || r.status === 405) throw Error('本地接口未启动，请从项目的启动脚本运行。');
  const v = await r.json();
  if (!r.ok) throw Error(typeof v.detail === 'string' ? v.detail : '请检查输入格式。');
  return v;
}
async function calculate(b) {
  checkBirth(b);
  await runtimeReady;
  if (!browserChart) return post('/api/study', b);
  return computeInBrowser(b);
}
function computeInBrowser(b) {
  return new Promise((resolve, reject) => {
    const worker = new Worker('browser-study.js');
    const timer = setTimeout(() => {
      worker.terminate();
      reject(Error('推算超时，请重试。'));
    }, 60000);
    worker.onmessage = ({ data }) => {
      clearTimeout(timer);
      worker.terminate();
      if (data.error) reject(Error(data.error));
      else resolve(data.study);
    };
    worker.onerror = () => {
      clearTimeout(timer);
      worker.terminate();
      reject(Error('浏览器计算模块未能启动，请刷新后重试。'));
    };
    worker.postMessage(b);
  });
}
function hasNotes() {
  return (
    !!state.journey.signoff ||
    state.journey.revision > 0 ||
    Object.keys(state.history).length > 0 ||
    Object.values(state.messages).some((m) => m.length)
  );
}
function replaceAllowed() {
  return !hasNotes() || confirm('继续将替换本次记录。若尚未导出，可先取消并前往探索档案。');
}
async function runStudy(b, old, remember = false) {
  if (busy || !replaceAllowed()) return;
  busy = true;
  $('status').textContent = '正在推算星体与周期，请稍候…';
  try {
    const demo =
      old?.demo === true && ['birth', 'tz', 'lat', 'lon', 'year'].every((k) => sample.birth[k] === b[k]);
    const d = demo ? { ...sample.data } : await calculate(b),
      s = fresh(b, d, demo);
    if (old) {
      d.hypotheses = StudyTools.restoreQuestions(old, d.hypotheses);
      s.focus = Object.hasOwn(Journey.topics, old.focus) ? old.focus : '整体';
      s.journey = Journey.restore(old.journey);
      s.unlocked = old.unlocked;
      s.stage = old.stage ?? old.unlocked;
      s.visited = Array.from(new Set(old.visited || Array.from({ length: old.unlocked + 1 }, (_, i) => i)));
      for (let i = 0; i < 7; i++) {
        const messages = old.messages[i];
        if (Array.isArray(messages))
          s.messages[i] = messages
            .filter((v) => v && ['assistant', 'user'].includes(v.role) && typeof v.text === 'string')
            .map((v) => {
              const { role, text, truncated, sections, cardIndex, scope } = v;
              return {
                role,
                text,
                ...(Number.isSafeInteger(v.revision) ? { revision: v.revision } : {}),
                ...(typeof v.portraitKey === 'string' && v.portraitKey.length < 900
                  ? { portraitKey: v.portraitKey }
                  : {}),
                ...(typeof scope === 'string' && /^[a-zA-Z0-9-]{1,25}$/.test(scope) ? { scope } : {}),
                ...(truncated ? { truncated: true } : {}),
                ...(validSections(sections)
                  ? {
                      sections,
                      cardIndex: Number.isInteger(cardIndex)
                        ? Math.min(Math.max(cardIndex, 0), sections.length - 1)
                        : 0,
                    }
                  : {}),
              };
            });
        const marks = old.reveals?.[i];
        if (Array.isArray(marks))
          s.reveals[i] = marks
            .slice(0, 300)
            .filter((a) => Array.isArray(a) && a.length === 2 && a.every(Number.isFinite));
      }
      // Relink by year, so a changed crossing near New Year cannot shift a memory.
      for (const [i, v] of Object.entries(old.history)) {
        if (!v || typeof v.experience !== 'string' || !Object.hasOwn(reviews, v.result)) continue;
        const y = old.data?.hypotheses?.[i]?.period;
        const j = y ? d.hypotheses.findIndex((h) => h.period === y) : Number(i);
        if (d.hypotheses[j])
          s.history[j] = {
            experience: v.experience,
            result: StudyTools.verdict(v),
            revealed: v.revealed !== false,
            notedFirst: typeof v.notedFirst === 'boolean' ? v.notedFirst : null,
          };
        else throw Error('回顾年份不一致，请使用原来的计算环境恢复。当前记录没有改动。');
      }
    }
    busy = false;
    clearModel();
    setStudy(s, !old, remember);
    if (old) notice('已恢复探索档案');
  } catch (err) {
    $('status').textContent = err.message;
    if (!$('panel').open) notice(err.message);
  } finally {
    busy = false;
  }
}
const cities = {
  北京: [39.9042, 116.4074],
  上海: [31.2304, 121.4737],
  广州: [23.1291, 113.2644],
  深圳: [22.5431, 114.0579],
  杭州: [30.2741, 120.1551],
  南京: [32.0603, 118.7969],
  成都: [30.5728, 104.0668],
  重庆: [29.563, 106.5516],
  武汉: [30.5928, 114.3055],
  西安: [34.3416, 108.9398],
  '福建 · 福州': [26.0745, 119.2965],
  '福建 · 厦门': [24.4798, 118.0894],
  '福建 · 泉州': [24.8741, 118.6757],
  '福建 · 南安': [24.9612, 118.3849],
  '福建 · 德化': [25.49, 118.24],
  香港: [22.3193, 114.1694, 'Asia/Hong_Kong'],
  台北: [25.033, 121.5654, 'Asia/Taipei'],
  新加坡: [1.3521, 103.8198, 'Asia/Singapore'],
};
function birthPanel() {
  BirthFlow.open();
}
function archivePanel() {
  const p = panel('探索档案', 'ARCHIVE');
  lead(p, state.demo ? '示例星盘' : '我的星盘');
  desc(p, state.birth.birth.replace('T', ' ') + ' · ' + state.birth.tz);
  hint(p, `${state.birth.lat}°, ${state.birth.lon}°　${state.data.natal.ephemeris}`);
  button(p, '更换出生资料', birthPanel, 'subtle');
  heading(p, `已探索 ${state.visited.length} / 7 章`);
  chapterTitles.forEach((s, i) => {
    const b = button(
      p,
      pad(i + 1) + '　' + s,
      () => {
        if (!busy) {
          $('panel').close();
          go(i);
        }
      },
      'row',
    );
    node('span', stage === i ? '所在章节' : state.visited.includes(i) ? '已到访' : '', b);
  });
  heading(p, '保留进度');
  localOptions(p);
  hint(p, '导出的档案包含出生信息、回顾与对话，请妥善保管。');
  const acts = cmd(p);
  button(
    acts,
    '导出档案',
    () => download('destiny-session.json', JSON.stringify(archiveData(), null, 2), 'application/json'),
    'primary',
  );
  button(acts, '恢复档案', () => $('archiveFile').click());
  button(
    p,
    '清除本次记录',
    () => {
      if (
        !busy &&
        confirm(
          saveHere ? '清除本次资料和浏览器保存的进度并返回首页？' : '清除当前页面中的资料并返回首页？',
        )
      ) {
        if (!saveHere || forgetProgress()) location.reload();
      }
    },
    'subtle',
  );
}
let credentials = {};
function clearModel() {
  credentials = {};
}
function focusControl(parent, chapter, id, onChange) {
  if (chapter === 5 && id) {
    hint(parent, '关注方向 · ' + titles[+id.slice(1)] + '。可回到星图切换主线。');
    return;
  }
  choice(
    parent,
    '关注方向',
    Object.fromEntries(Object.keys(Journey.topics).map((t) => [t, t])),
    state.focus,
    (value) => {
      setTopic(value);
      onChange();
    },
  );
}
function legacyGuidePanel() {
  const id = StudyTools.focus(state, stage, selected);
  const scope = StudyTools.scope(state, stage, id);
  const p = panel('探索向导', 'GUIDE  /  ' + pad(stage + 1));
  lead(p, chapterTitles[stage]);
  const help = [
    '左右拖动旋转，上下拖动倾斜。点击宫号或扇区查看落星，点击星体可查看具体位置。使用滚轮或双指缩放。左下角可在俯视和立体视角之间切换。',
    '点选表盘上的主星，查看对应的主限与副限。再将日期与年度小限对照。',
    '外环从福点出发，内环从精神点出发。选中任意星座，可以往下读一层时间周期。',
    '每颗星对应一年。你可以记录具体事件，也可以留下不符合或记不清的地方。',
    '点选年份，查看该年的行运与次限。日期列使用世界时，星象无法预测具体事件。',
    '选择一条人生主线，把宫主星和落点当作问题的起点，再联系实际经历。',
    '点书页阅读章节，或导出一份离线阅读的人生之书。若要下次继续编辑，请在探索档案中导出 JSON。',
  ];
  desc(p, help[stage]);
  const acts = cmd(p);
  button(acts, copy[stage][2], () => openReading(selected), 'primary');
  if (state.demo) button(acts, '生成我的星盘', birthPanel);
  heading(p, '操作提示');
  desc(p, '使用左右方向键切换段落。按 Esc 关闭详情或取消选中。显示选项可调整视角、缩放与云雾。');
  hint(p, '占星仅供象征性探索，不构成科学预测。');
  const chat = node('div', undefined, p);
  function redraw() {
    chat.replaceChildren();
    for (const m of (state.messages[stage] || []).filter((m) => (m.scope || 'overview') === scope)) {
      node('h3', m.role === 'user' ? '我的问题' : '向导解读', chat);
      node('p', m.text, chat, 'bookText');
    }
  }
  redraw();
  if (!isLocal) {
    hint(p, '此版本使用浏览器内的计算和预设解读。可导出档案，在本机 Python 版中接入 AI 向导。');
    return;
  }
  heading(p, '与 AI 向导对话');
  const settings = fold(p, '模型设置与传输授权');
  settings.innerHTML += `<label>服务商<select id="provider"><option value="glm">GLM</option><option value="qwen">Qwen</option><option value="deepseek">DeepSeek</option><option value="openai">OpenAI</option><option value="custom">自定义 HTTPS</option></select></label>
    <label hidden>完整接口地址<input id="endpoint" placeholder="https://…/chat/completions"></label>
    <label>模型 ID<input id="model" autocomplete="off"></label>
    <label>API Key<input id="key" type="password" autocomplete="off"></label>
    <label class="check"><input type="checkbox" id="sendPrior">附上相关的对话摘录</label>
    <label class="check"><input type="checkbox" id="sendMemory">附上回顾原文（每年最多 1800 字）</label>
    <label class="check"><input type="checkbox" id="consent">我同意将星盘、当前章节数据（第四章含已揭示问题与自评）、提问及勾选内容发送给所选模型服务商。服务商可能收费并留存数据。</label>`;
  $('sendMemory').parentElement.hidden = stage !== 3 && stage < 5;
  for (const box of [$('sendPrior'), $('sendMemory')]) box.onchange = () => ($('consent').checked = false);
  for (const id of ['provider', 'endpoint', 'model', 'key']) {
    const el = $(id);
    el.value = credentials[id] ?? el.value;
    el.oninput = () => {
      credentials[id] = el.value;
      $('consent').checked = false;
      if (id === 'provider' || id === 'endpoint') {
        $('endpoint').parentElement.hidden = $('provider').value !== 'custom';
        $('key').value = credentials.key = '';
      }
    };
  }
  $('endpoint').parentElement.hidden = $('provider').value !== 'custom';
  focusControl(p, stage, id, () => {
    $('consent').checked = false;
  });
  const input = node('textarea', undefined, p);
  input.placeholder = '写下想进一步了解的问题，也可以留空。';
  input.maxLength = 4000;
  input.setAttribute('aria-label', '向导提问');
  const ask = button(
    p,
    '请求 AI 解读',
    async () => {
      if (busy) return;
      if (!$('key').value || !$('model').value || !$('consent').checked) {
        settings.open = true;
        settings.scrollIntoView({ block: 'nearest' });
        $('status').textContent = '请先配置模型并授权本次传输。';
        return;
      }
      const payload = AIContext.build(state, stage, id, {
        includePrior: $('sendPrior').checked,
        includeMemories: $('sendMemory').checked,
      });
      $('consent').checked = false;
      busy = ask.disabled = true;
      $('status').textContent = '向导正在思考…';
      const question = input.value;
      try {
        const res = await post('/api/dialogue', {
          stage: stage + 1,
          endpoint: $('provider').value === 'custom' ? $('endpoint').value : $('provider').value,
          model: $('model').value,
          key: $('key').value,
          consent: true,
          question,
          payload,
        });
        (state.messages[stage] ??= []).push(
          { role: 'user', text: question || '解读本章', scope },
          { role: 'assistant', text: res.text || '模型未返回正文', scope },
        );
        redraw();
        input.value = '';
        chat.scrollIntoView({ block: 'start' });
        $('status').textContent = res.usage?.total_tokens
          ? '使用 ' + res.usage.total_tokens + ' tokens'
          : '解读完成';
      } catch (e) {
        $('status').textContent = e.message;
      } finally {
        busy = ask.disabled = false;
      }
    },
    'primary',
  );
}
$('panel').addEventListener('cancel', (e) => {
  if (busy) e.preventDefault();
});
$('panel').addEventListener('close', () => {
  if (!busy && !$('panel').open) {
    resetReadingAnchor();
    const bookmark = readingReturn;
    readingReturn = null;
    $('panel').classList.remove('guided', 'choices', 'reader');
    $('content').replaceChildren();
    if (!state || atHome()) return;
    if (bookmark) {
      selected = null;
      if (bookmark.stage !== stage) go(bookmark.stage);
      else tellStory(true);
      if (bookmark.book) LifeBook.open();
    } else tellStory();
  }
});

// The API credential is deliberately separate from state and from exported archives.
// The browser receives status only, never a stored key.
const deepseekSettings = {
  configured: false,
  storage: 'unavailable',
  model: 'deepseek-flash',
  tested: null,
};
const aiPrompts = [
  '结合这张盘，我最值得探索的性格与人生课题是什么？',
  '结合当前主限、副限、小限，哪些主题值得留意？',
  '福点和精神点的周期有什么差异？',
  '请逐项对照我的经历，指出符合、反例和未知。按实际记录判断。',
  '请解读所选年份的行运和次限主题，给出对应依据。',
  '从当前关注方向出发，结合我的真实经历提出可实践的思考方向。',
  '请整合前六章，生成我的人生之书，标明未完成的探索。',
];
function usageText(res) {
  return [
    res.model,
    (res.elapsed_ms / 1000).toFixed(1) + ' 秒',
    Number.isInteger(res.usage?.total_tokens) ? res.usage.total_tokens + ' tokens' : '服务未返回用量',
    res.truncated ? '正文达到输出上限，可继续追问' : '',
  ]
    .filter(Boolean)
    .join(' · ');
}
function guidePanel(id = selected, mode = 'chapter', follow = null) {
  // Event handlers may call the guide with a MouseEvent.
  if (id !== null && typeof id !== 'string') id = selected;
  if (!isLocal) return legacyGuidePanel();
  if (busy) return;
  const current = stage,
    portrait = mode === 'portrait' && current === 0;
  id = portrait ? null : StudyTools.focus(state, current, id);
  const scope = portrait ? Insights.portraitScope(state) : StudyTools.scope(state, current, id);
  if (current === 6 && !state.visited.some((i) => i < 6 && !state.journey.excluded.includes(i))) {
    LifeBook.settings();
    $('status').textContent = '请先收录至少一章，再生成 AI 书页。';
    return;
  }
  const p = panel(
    portrait ? 'AI 全盘初读' : current === 6 ? '人生之书 · AI' : '星语向导',
    'DEEPSEEK / ' + pad(current + 1),
  );
  lead(
    p,
    portrait
      ? Journey.topic(state).name + ' · 从整体到落点'
      : current === 6
        ? '汇聚你的七章探索'
        : chapterTitles[current],
  );
  if (portrait) {
    hint(p, '星盘已经算好。AI 将结合日月上升、宫主星和相位，分段解释你的主题。模型不会改动星位。');
    button(p, '直接阅读本地解读', () => localReading(Journey.chapters(state)[0]), 'subtle');
  }
  if (id && current !== 6) hint(p, '正在探索 · ' + focusText(id).slice(0, 2).join(' · '));
  if (state.demo) hint(p, '当前使用虚构示例星盘。');
  if (current === 6) {
    const strip = node('div', undefined, p, 'aiCoverage');
    for (let i = 0; i < 6; i++) {
      if (state.journey.excluded.includes(i) || !state.visited.includes(i)) continue;
      const done = state.journey.finished.includes(i);
      const mark = node('span', shortTitles[i], strip, done ? 'complete' : '');
      mark.title = done ? '已读小结' : state.visited.includes(i) ? '探索中' : '未到访';
      mark.setAttribute('aria-label', shortTitles[i] + '：' + mark.title);
    }
    hint(
      p,
      '以本命盘计算数据为基础，只综合上方已收录的章节。手记与回应、回顾和对话需分别勾选。给未来的信始终留在本地。',
    );
  }
  $('panel').classList.add('guided');
  if (findReadingAnchor(id)) emphasizeReadingAnchor(id);
  const settings = fold(p, 'DeepSeek 设置与连接测试');
  settings.classList.add('aiSettings');
  const keyLabel = node('label', '本机 API Key', settings);
  const key = node('input', undefined, keyLabel);
  key.type = 'password';
  key.autocomplete = 'off';
  key.spellcheck = false;
  key.maxLength = 500;
  const model = choice(
    settings,
    '模型',
    {
      'deepseek-flash': 'DeepSeek Flash · 日常探索',
      'deepseek-v4-pro': 'DeepSeek V4 Pro · 深度解读',
    },
    deepseekSettings.model,
    clearTest,
  );
  const storage = hint(settings, '正在检查本机凭据…');
  hint(settings, '推荐在 CMD 运行 start.cmd --configure-key，仅在本机后台配置一次。测试只发送固定短句，可能产生少量费用。');
  const testStatus = node('p', '', settings, 'aiTestStatus');
  testStatus.setAttribute('role', 'status');
  function clearTest() {
    deepseekSettings.tested = null;
    testStatus.textContent = '';
    testStatus.classList.remove('success');
    consent.checked = false;
    testButton.textContent =
      key.value.trim() || model.value !== deepseekSettings.model ? '测试并保存' : '测试连接';
  }
  key.oninput = clearTest;
  const actions = cmd(settings);
  const saveButton = button(actions, '直接保存（不测试）', async () => {
    lock(true);
    try {
      await saveConfig();
      testStatus.textContent = '配置已经保存，尚未验证连接。';
    } catch (e) {
      testStatus.textContent = e.message;
    } finally {
      lock(false);
    }
  });
  const testButton = button(
    actions,
    '测试连接',
    async () => {
      lock(true);
      testStatus.textContent = '正在请求 DeepSeek…';
      try {
        const candidate = key.value.trim();
        if (!candidate && !deepseekSettings.configured) {
          testStatus.textContent = '请先填写自己的 DeepSeek API Key。';
          return;
        }
        const changed = !!candidate || model.value !== deepseekSettings.model;
        const res = await post('/api/deepseek/test', {
          consent: true,
          model: model.value,
          ...(candidate ? { key: candidate } : {}),
        });
        if (changed) await saveConfig();
        deepseekSettings.tested = '连接成功 · ' + usageText(res);
        testStatus.textContent = deepseekSettings.tested;
        testStatus.classList.add('success');
      } catch (e) {
        deepseekSettings.tested = null;
        testStatus.classList.remove('success');
        testStatus.textContent = e.message;
      } finally {
        lock(false);
      }
    },
    'primary',
  );
  const clearButton = button(actions, '清除密钥', async () => {
    lock(true);
    try {
      const r = await fetch('/api/deepseek/config', { method: 'DELETE' });
      const v = await r.json();
      if (!r.ok) throw Error(v.detail || '无法清除密钥');
      key.value = '';
      deepseekSettings.tested = null;
      showConfig(v);
      consent.checked = false;
      testStatus.classList.remove('success');
      testStatus.textContent = '已清除当前 DeepSeek 配置。';
    } catch (e) {
      testStatus.textContent = e.message;
    } finally {
      lock(false);
    }
  });
  async function saveConfig() {
    const value = key.value.trim();
    const v = await post('/api/deepseek/config', { model: model.value, ...(value ? { key: value } : {}) });
    key.value = '';
    deepseekSettings.tested = null;
    testStatus.classList.remove('success');
    showConfig(v);
    consent.checked = false;
  }
  function showConfig(v) {
    Object.assign(deepseekSettings, v);
    testButton.textContent = '测试连接';
    model.value = v.model;
    key.placeholder = v.configured ? '已配置 · 留空保持现有密钥' : '粘贴你的 API Key';
    storage.textContent = v.configured
      ? v.storage === 'secure'
        ? '已保存在系统凭据管理器 · 重启后仍可使用'
        : '系统凭据不可用 · 密钥仅保留在本次本机服务运行期间'
      : v.storage === 'locked'
        ? '系统凭据暂不可读，请检查凭据管理器。'
        : v.storage === 'unavailable'
          ? '安全存储不可用，不能持久保存。请在 CMD 运行 start.cmd --repair 后重试。'
          : '尚未配置。可在 CMD 中安全配置一次，或在这里直接保存。';
    settings.querySelector('summary').textContent = v.configured
      ? 'DeepSeek · 已配置'
      : 'DeepSeek 设置与连接测试';
  }
  const chat = node('div', undefined, p, 'aiConversation');
  const askFold = fold(p, portrait ? '本次全盘初读授权' : '提问与本章授权');
  askFold.open = portrait
    ? !Insights.cachedPortrait(state)
    : !!follow ||
      StudyTools.latest(state.messages[current] || [], scope) < 0 ||
      (current === 6 && !LifeBook.currentAI(state));
  if (!askFold.open)
    askFold.querySelector('summary').textContent = portrait ? '重新生成 · 另行授权' : '继续提问';
  const options = node('div', undefined, askFold, 'aiExploreControls');
  const defaultQuestion = portrait
    ? '结合「' +
      Journey.topic(state).name +
      '」，先给出全盘印象，再逐步解释这些判断来自哪里，并举出日常场景。'
    : id && current !== 6
      ? '请以「' + focusText(id)[0] + '」为当前探索重点。' + aiPrompts[current]
      : aiPrompts[current];
  node('p', follow ? '围绕选中的这一段继续。可修改或删除下方引文。' : defaultQuestion, options, 'aiPrompt');
  if (!portrait)
    focusControl(options, current, id, () => {
      consent.checked = false;
    });
  const question = node('textarea', undefined, options);
  question.hidden = portrait;
  if (follow) question.value = follow.text;
  question.maxLength = 4000;
  question.rows = 3;
  question.placeholder = '也可以写下你自己的问题…';
  question.setAttribute('aria-label', '向导提问');
  function optionalContext(text, visible) {
    const l = node('label', undefined, options, 'check');
    const box = node('input', undefined, l);
    box.type = 'checkbox';
    l.append(document.createTextNode(text));
    l.hidden = portrait || !visible;
    box.onchange = () => {
      consent.checked = false;
    };
    return box;
  }
  const memories = optionalContext(
    current === 3 && id ? '附上所选年份的回顾原文（最多 1800 字）' : '附上回顾记录（每年最多 1800 字）',
    (current === 3 || current === 5 || (current === 6 && !state.journey.excluded.includes(3))) &&
      Object.values(state.history).some((x) => x.experience?.trim() || x.result !== 'unknown'),
  );
  const prior = optionalContext(
    current === 6 ? '附上已选章节对话摘录（可能含私密经历）' : '附上这个落点此前的对话摘录',
    current === 6
      ? Object.entries(state.messages).some(
          ([i, x]) => i < 6 && !state.journey.excluded.includes(+i) && x.length,
        )
      : StudyTools.latest(state.messages[current] || [], scope) >= 0,
  );
  const notes = optionalContext(
    '附上已选章节的手记、回应和逐段反馈',
    Journey.brief(state, current, true).some((x) => x.note || x.response || x.reactions?.length),
  );
  const consentLabel = node('label', undefined, options, 'check');
  const consent = node('input', undefined, consentLabel);
  consent.type = 'checkbox';
  consentLabel.append(
    document.createTextNode(
      portrait
        ? '同意仅发送本命盘计算结果、时间可靠度、示例标记、所选主题和以上问题至 DeepSeek。本次不附回忆、手记或对话。星位可能反推出出生时间，服务商可能收费并留存数据。'
        : '同意将星盘计算数据、本章资料' +
            (current === 3 ? '（含已揭示问题与自评）' : '') +
            '、提问及所勾选的内容发送至 DeepSeek。服务商可能收费并留存内容。',
    ),
  );
  question.oninput = () => {
    consent.checked = false;
  };
  const controls = cmd(options);
  const ask = button(
    controls,
    portrait ? '生成全盘初读' : current === 6 ? '生成人生之书' : '开始 AI 解读',
    async () => {
      if (busy || !configured()) return;
      if (!consent.checked) {
        $('status').textContent = '请先确认本章数据传输授权。';
        consent.focus();
        return;
      }
      const q = portrait ? defaultQuestion : question.value.trim() || defaultQuestion;
      consent.checked = false;
      lock(true);
      ask.textContent = '星语向导正在解读…';
      $('status').textContent = '正在读取当前章节资料，请稍候。';
      try {
        const payload = portrait
          ? AIContext.portrait(state)
          : AIContext.build(state, current, id, {
              includeNotes: notes.checked,
              includeMemories: memories.checked,
              includePrior: prior.checked,
            });
        payload.visual_targets = [
          ...new Set([...$('stage').querySelectorAll('[data-id]')].map((el) => el.dataset.id)),
        ]
          .filter((anchor) => current !== 6 || !payload.excluded_chapters.includes(Number(anchor.slice(1))))
          .map((anchor) => ({ anchor, label: focusText(anchor).slice(0, 2).join(' · ') }));
        const result = await post('/api/deepseek/explore', {
          consent: true,
          stage: current + 1,
          payload,
          question: q,
        });
        (state.messages[current] ??= []).push(
          { role: 'user', text: q, scope },
          {
            role: 'assistant',
            text: result.text,
            sections: result.sections,
            revision: state.journey.revision,
            ...(portrait ? { portraitKey: Insights.portraitKey(state) } : {}),
            scope,
            truncated: result.truncated,
          },
        );
        if (current !== 6) revise();
        else {
          state.journey.page = 1;
          persist();
        }
        question.value = '';
        if (current !== 6 && !portrait) prior.parentElement.hidden = false;
        askFold.open = false;
        askFold.querySelector('summary').textContent = portrait ? '重新生成 · 另行授权' : '继续提问';
        settings.open = false;
        redraw();
        chat.scrollIntoView({
          block: 'start',
          behavior: calm.matches ? 'auto' : 'smooth',
        });
        $('status').textContent = '解读完成 · ' + usageText(result);
      } catch (e) {
        $('status').textContent = e.message;
      } finally {
        lock(false);
        ask.textContent = portrait ? '生成全盘初读' : current === 6 ? '继续完善报告' : '继续 AI 解读';
      }
    },
    'primary',
  );
  if (Number.isInteger(follow?.back))
    button(
      cmd(p),
      '回到刚才那一段',
      () => localReading(Journey.chapters(state)[stage], follow.back),
      'subtle',
    );
  button(cmd(p), portrait ? '回到第一章' : current === 6 ? '阅读并导出人生之书' : '继续下一章', () => {
    if (busy) return;
    if (portrait) return $('panel').close();
    if (current === 6) return LifeBook.open(LifeBook.currentAI(state) ? 'b7' : 'b0');
    $('panel').close();
    go(current + 1);
  });
  button(p, '其他模型与使用说明', legacyGuidePanel, 'subtle');
  if (!portrait) button(p, '返回本章资料', () => openReading(id), 'subtle');
  function configured() {
    if (!configReady) return false;
    if (deepseekSettings.configured && !key.value.trim() && model.value === deepseekSettings.model)
      return true;
    settings.open = true;
    key.focus();
    testStatus.textContent = '请先保存配置或测试连接。';
    settings.scrollIntoView({ block: 'nearest' });
    return false;
  }
  function lock(on) {
    busy = on;
    for (const el of p.querySelectorAll('button,input,select,textarea')) {
      if (on) {
        el.dataset.wasDisabled = String(el.disabled);
        el.disabled = true;
      } else if ('wasDisabled' in el.dataset) {
        el.disabled = el.dataset.wasDisabled === 'true';
        delete el.dataset.wasDisabled;
      }
    }
    $('closePanel').disabled = on;
  }
  function redraw() {
    chat.replaceChildren();
    const messages = state.messages[current] || [];
    const indexInLog = portrait
      ? messages.indexOf(Insights.cachedPortrait(state))
      : StudyTools.latest(messages, scope);
    const last = messages[indexInLog];
    if (current === 6 && last && last.revision !== state.journey.revision)
      hint(chat, '以下为此前的 AI 版本，不会收入当前书稿。');
    if (last && validSections(last.sections)) {
      if (portrait) hint(chat, '已保留本次全盘初读。翻页和重读无需再次调用模型。');
      if (current === 6 && last.revision === state.journey.revision)
        button(cmd(chat), '进入 AI 书页', () => LifeBook.open('b7'), 'primary');
      renderCards(chat, last, id);
    } else if (last) {
      const old = fold(chat, '阅读旧版完整解读');
      node('p', last.text, old, 'bookText');
    }
    const others = messages.filter((m, i) => i !== indexInLog && i !== indexInLog - 1);
    if (last && messages[indexInLog - 1]?.role === 'user') {
      node('p', messages[indexInLog - 1].text, fold(chat, '查看这次提问'), 'bookText');
    }
    if (others.length && !portrait) {
      const history = fold(chat, '本章其他探索记录');
      for (const m of others) {
        heading(history, m.role === 'user' ? '我的提问' : '星语向导');
        node('p', m.text, history, 'bookText');
      }
    }
  }
  let configReady = false;
  const reloadButton = button(actions, '重新读取本机配置', loadConfig, 'subtle');
  async function loadConfig() {
    if (busy) return;
    configReady = false;
    const fields = [key, model, saveButton, testButton, clearButton, ask, reloadButton];
    fields.forEach((el) => { el.disabled = true; });
    settings.querySelector('summary').textContent = 'DeepSeek · 正在检查本机凭据';
    storage.textContent = '正在检查本机凭据…';
    testStatus.textContent = '';
    try {
      const r = await fetch('/api/deepseek/config', { cache: 'no-store' });
      if (!r.ok) throw Error('无法读取配置，请确认已启动最新版服务。');
      const v = await r.json();
      if (!settings.isConnected) return;
      // Only the server's confirmed status is authoritative.
      if (v.model !== deepseekSettings.model || v.configured !== deepseekSettings.configured)
        deepseekSettings.tested = null;
      showConfig(v);
      configReady = true;
      settings.open = !v.configured && !(portrait && Insights.cachedPortrait(state));
      testStatus.textContent = deepseekSettings.tested || '';
    } catch {
      if (settings.isConnected) {
        settings.open = true;
        storage.textContent = '无法确认本机配置。请检查服务是否运行，再重新读取，不必重新输入 Key。';
        settings.querySelector('summary').textContent = 'DeepSeek · 配置状态未确认';
      }
    } finally {
      fields.forEach((el) => { el.disabled = !configReady; });
      reloadButton.disabled = false;
    }
  }
  settings.open = false;
  redraw();
  loadConfig();
}
function validSections(v) {
  return (
    Array.isArray(v) &&
    v.length > 0 &&
    v.length <= 7 &&
    v.every(
      (c) =>
        c &&
        ['title', 'insight', 'detail', 'question', 'anchor'].every((k) => typeof c[k] === 'string') &&
        Array.isArray(c.evidence) &&
        c.evidence.length <= 3 &&
        c.evidence.every((x) => typeof x === 'string') &&
        (!c.anchors || (Array.isArray(c.anchors) && c.anchors.every((x) => typeof x === 'string'))),
    )
  );
}
function findReadingAnchor(id) {
  if (!id) return null;
  return [...$('stage').querySelectorAll('[data-id]')].some((el) => el.dataset.id === id) ? id : null;
}
function resetReadingAnchor() {
  if (!$('panel').classList.contains('guided')) return;
  $('stage')
    .querySelectorAll('.reading-lit')
    .forEach((el) => el.classList.remove('reading-lit'));
  instrument.show(selected);
}
function emphasizeReadingAnchor(id) {
  resetReadingAnchor();
  stageLights([id], null, true);
  for (const el of $('stage').querySelectorAll('[data-id]')) {
    if (el.dataset.id !== id) continue;
    el.classList.add('reading-lit');
    if (stage === 0 && namesOfPlanets.includes(id) && !calm.matches) {
      const rect = el.getBoundingClientRect();
      fog.clear(rect.x + rect.width / 2, rect.y + rect.height / 2);
    }
  }
}

async function importFile(input) {
  try {
    const f = input.files[0];
    if (!f) return;
    if (f.size > 5000000) throw Error('请选择小于 5 MB 的档案文件。');
    await loadArchive(JSON.parse(await f.text()), false);
  } catch (e) {
    archiveError(e);
  } finally {
    input.value = '';
  }
}
async function loadArchive(o, remember) {
  const valid = (i) => Number.isInteger(i) && i >= 0 && i <= 6;
  if (
    ![1, 2].includes(o?.version) ||
    !o.messages ||
    !o.history ||
    !valid(o.unlocked) ||
    !valid(o.stage ?? o.unlocked) ||
    (o.visited && (!Array.isArray(o.visited) || !o.visited.every(valid)))
  )
    throw Error('档案格式不支持。');
  checkBirth(o.birth);
  const { birth, tz, lat, lon, year, fold, certainty } = o.birth;
  await runStudy(
    { birth, tz, lat, lon, year, fold: fold ?? null, certainty: String(certainty || '估计') },
    o,
    remember,
  );
}
function archiveError(e) {
  const message = e instanceof SyntaxError ? '档案格式错误，请选择有效的 JSON 文件。' : e.message;
  if ($('panel').open) $('status').textContent = message;
  else notice(message);
}
