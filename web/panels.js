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
  $('panel').classList.remove('guided');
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
function natalData(p, k) {
  const c = state.data.natal,
    entries = Object.entries(c.planets),
    links = aspectList(c);
  if (k && /^[zh]/.test(k)) {
    const { sign: i, number: h, planets: found } = SkyGeometry.house(c, SkyGeometry.numberFor(c, k));
    lead(p, `第 ${h} 宫 · ${houseThemes[h - 1]}`);
    node('p', houseGuide[h - 1], p, 'houseDefinition');
    desc(
      p,
      `${signNames[i]}座的传统宫主星是${label(rulers[i])}，它落在第 ${c.planets[rulers[i]].whole_sign_house} 宫。`,
    );
    heading(p, found.length ? '本宫落星 · ' + found.length : '空宫');
    if (found.length)
      for (const [key, v] of found) {
        const row = button(p, '', () => openReading(key), 'planetGuideRow');
        const orb = node('span', undefined, row, 'guideOrb');
        orb.innerHTML =
          '<svg viewBox="-32 -32 64 64" aria-hidden="true">' +
          sphere(namesOfPlanets.indexOf(key), 64) +
          '</svg>';
        const words = node('span', undefined, row);
        node('strong', label(key) + ' · ' + pos(v.longitude), words);
        node('small', planetGuide[key], words);
      }
    else hint(p, '空宫不代表这个领域不存在或运气不好。仍可观察宫主星的位置与相位。');
    button(p, '查看' + label(rulers[i]), () => openReading(rulers[i]), 'primary');
  } else if (k) {
    const v = c.planets[k],
      house = v.whole_sign_house,
      i = namesOfPlanets.indexOf(k);
    const portrait = node('div', undefined, p, 'portrait');
    portrait.innerHTML = `<svg viewBox="-82 -82 164 164">${defs().replaceAll('knockout', 'port')}${ring(74, 0.55)}${ring(66, 0.7, 1, gold, '1 4')}${sphere(i, 121).replace('knockout', 'port')}</svg>`;
    lead(p, `${pos(v.longitude)} · 第 ${house} 宫`);
    desc(
      p,
      `${planetGuide[k]} 落在第 ${house} 宫，可以结合「${houseThemes[house - 1]}」理解这一象征功能。`,
    );
    node('blockquote', meanings[k][1], p);
    const related = links.filter((t) => [t.m, t.n].includes(k));
    if (related.length)
      table(
        p,
        ['关联星体', '相位', '容许度'],
        related.map((t) => [
          label(t.m === k ? t.n : t.m),
          aspects[t.a] + ' ' + t.a + '°',
          t.orb.toFixed(2) + '°',
        ]),
      );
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
    const houseList = fold(p, '十二宫落星一览 · 整宫制');
    for (let h = 1; h <= 12; h++) {
      const row = SkyGeometry.house(c, h);
      const b = button(
        houseList,
        '第 ' + h + ' 宫 · ' + signNames[row.sign] + '座',
        () => {
          $('panel').close();
          if (selected !== 'h' + h) selectStar('h' + h);
        },
        'row',
      );
      node('span', row.planets.map(([k]) => label(k)).join('、') || '空宫', b);
    }
    heading(p, '选择一颗星，阅读它的落点');
    for (const [name, v] of entries) {
      const b = button(p, '', () => openReading(name), 'row planet-row');
      node('span', label(name), b);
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
  const selectedIndex = id
    ? +id.slice(1)
    : Math.max(
        0,
        ms.findIndex((m) => +m.start.slice(0, 4) <= ref && +m.end.slice(0, 4) > ref),
      );
  tabs(
    p,
    ms.map((m) => label(m.lord)),
    selectedIndex,
    (i, sub) => {
      readingFocus = 'f' + i;
      const m = ms[i];
      lead(sub, label(m.lord) + '主限');
      desc(sub, date(m.start) + ' 至 ' + date(m.end));
      if (m.subperiods)
        table(
          sub,
          ['副限', '开始', '结束'],
          m.subperiods.map((x) => [label(x.lord), date(x.start), date(x.end)]),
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
function lotData(p, id) {
  const d = state.data,
    c = d.natal;
  lead(p, '福点 · ' + pos(c.fortune));
  desc(p, '精神点 · ' + pos(c.spirit));
  hint(
    p,
    c.sect === 'night'
      ? '夜盘以「上升 ＋ 太阳 − 月亮」求福点，精神点对调日月。'
      : '日盘以「上升 ＋ 月亮 − 太阳」求福点，精神点对调日月。',
  );
  const [which, index] = id ? id.slice(1).split('-').map(Number) : [0, 0];
  tabs(p, lotNames, which, (row, inner) => {
    const key = zodiacKeys[row],
      list = d.cycles.zr_l1[key];
    tabs(
      inner,
      list.map((t) => signName(t.sign)),
      row === which ? index : 0,
      (i, q) => {
        readingFocus = 'l' + row + '-' + i;
        const t = list[i];
        desc(q, signName(t.sign) + ' · ' + date(t.start) + ' 至 ' + date(t.end));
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
  if (!list.length) return hint(p, '没有扫描到可供回顾的往年相位。');
  hint(p, '年份和问题在记录经历前已经确定。没有印象时可以保留“未知”。');
  tabs(
    p,
    list.map((t) => t.period),
    id ? +id.slice(1) : 0,
    (i, q) => {
      readingFocus = 'm' + i;
      const h = list[i],
        old = state.history[i] || { result: 'unknown', experience: '' };
      lead(q, h.period + ' 年');
      desc(q, h.claim);
      hint(q, transitText(h.event) + ' · UTC');
      const a = node('textarea', undefined, q);
      a.setAttribute('aria-label', '这一年的实际经历');
      a.placeholder = '这一年发生了什么？也可以留空。';
      a.value = old.experience;
      a.maxLength = 5000;
      const change = () => {
        state.history[i] = { experience: a.value, result: sel.value };
        renderSky();
      };
      const sel = choice(q, '与你记得的情况相比', reviews, old.result, change);
      a.oninput = () => {
        state.history[i] = { experience: a.value, result: sel.value };
      };
      a.onchange = change;
      hint(q, h.criterion + '。也可能源于' + h.alternative + '。');
      button(
        q,
        '记入本次探索',
        () => {
          change();
          $('panel').close();
          notice('已记入本次探索，导出档案可保留记录');
        },
        'primary',
      );
      hint(q, '只保留在本次页面中，刷新前请导出档案。');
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
      readingFocus = 'y' + i;
      const y = String(state.birth.year + i),
        r = d.progressions.find((x) => x.date.startsWith(y));
      if (r) {
        lead(q, y + ' 年 · 次限推运');
        desc(q, '太阳 ' + pos(r.secondary.Sun) + '　月亮 ' + pos(r.secondary.Moon));
        hint(q, r.date + ' · 太阳弧 ' + r.solar_arc.toFixed(2) + '°');
      }
      const hits = d.transits.filter((t) => t.utc_date.startsWith(y));
      heading(q, '行运相位');
      if (hits.length)
        table(
          q,
          ['日期 · UTC', '行运星', '本命点', '相位'],
          hits.map((t) => [
            t.utc_date,
            label(t.planet),
            label(t.target),
            aspects[t.aspect] + ' ' + t.aspect + '°',
          ]),
        );
      else hint(q, '这一年没有扫描到所选相位。');
    },
  );
  hint(p, '逐日扫描木星至冥王星的合相、四分和对分，可能遗漏相切。日期表示相位位置，无法预言生活事件。');
}
const themeHouses = [[10], [2, 8, 11], [7], [4]];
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
  tabs(p, titles, id ? +id.slice(1) : 0, (i, q) => {
    readingFocus = 'p' + i;
    const topic = focusText('p' + i);
    lead(q, topic[2]);
    const descriptions = [
      '选一件你愿意重复做、也能让别人看见成果的事。',
      '回顾一笔让你觉得有价值的开销，它满足了什么需要？',
      '回想一次被理解的时刻，你们当时怎样表达？',
      '想想你希望从家里保留什么，又希望重新定义什么。',
    ];
    desc(q, descriptions[i]);
    heading(q, '宫主星与落点');
    table(
      q,
      ['起点', '宫主星', '落点'],
      themeHouses[i].map((h) => houseData(c, h)),
    );
    if (i === 0) desc(q, '天顶 · ' + pos(c.mc));
    const refs = d.evidence?.themes[Object.keys(themes)[i]]?.natal_refs || [];
    const extras = refs.filter((x) => x.startsWith('planet:')).map((x) => x.slice(7));
    const targets = new Set([
      ...themeHouses[i].map((h) => rulers[(Math.floor(c.asc / 30) + h - 1) % 12]),
      ...extras,
      ...[['Mars', 'Saturn'], ['Venus', 'Jupiter'], ['Venus', 'Moon'], ['Moon']][i],
    ]);
    for (const n of targets) {
      const v = c.planets[n];
      desc(q, label(n) + ' · ' + pos(v.longitude) + ' · 第 ' + v.whole_sign_house + ' 宫');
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
function openReading(id) {
  readingFocus = id;
  const p = panel(
    stage === 0 && id ? focusText(id)[0] : shortTitles[stage],
    'CHAPTER ' + pad(stage + 1) + '  /  07',
  );
  if (isLocal) {
    const a = button(
      p,
      stage === 6 ? '✧  AI 综合解读' : '✧  与 AI 探索此处',
      () => guidePanel(readingFocus),
      'aiEntry',
    );
    a.title = '使用当前章节和落点作为上下文';
  }
  [natalData, clockData, lotData, memoryData, yearData, pathData, bookData][stage](p, id);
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
function pageText(i) {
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
  if (i === 1)
    for (const m of d.cycles.firdaria)
      text.push(label(m.lord) + '主限　' + date(m.start) + ' 至 ' + date(m.end));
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
          hits.length +
          ' 次',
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
  if (state.messages[i]?.length)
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
  const mark =
    '# 命运之书\n\n' +
    chapterTitles.map((n, i) => '## ' + pad(i + 1) + '　' + n + '\n\n' + pageText(i)).join('\n\n');
  if (!html) return download('destiny-book.md', mark, 'text/markdown');
  const doc = document.implementation.createHTMLDocument('命运之书');
  const meta = doc.createElement('meta');
  meta.setAttribute('charset', 'UTF-8');
  doc.head.prepend(meta);
  node(
    'style',
    'body{color:#f9e0b4;background:#0a1024;margin:2em auto;max-width:48em;padding:0 2em;font:18px/1.8 serif}h2{margin-top:2em;border-top:1px solid #675a49;padding-top:1em}p{color:#e2e5f1;white-space:pre-wrap;overflow-wrap:anywhere}',
    doc.head,
  );
  node('h1', '命运之书', doc.body);
  chapterTitles.forEach((title, i) => {
    node('h2', pad(i + 1) + '　' + title, doc.body);
    node('p', pageText(i), doc.body);
  });
  download('destiny-book.html', '<!doctype html>' + doc.documentElement.outerHTML, 'text/html');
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
    node('p', pageText(i), main, 'bookText');
    num.textContent = pad(i + 1) + ' / 07';
    prev.disabled = i === 0;
    next.disabled = i === 6;
    p.scrollTop = 0;
  }
  flip(i);
  hint(p, '导出包含出生资料、回顾和向导对话，请妥善保管。');
  const acts = cmd(p);
  button(acts, '导出 Markdown', () => exportBook(false));
  button(acts, '导出离线 HTML', () => exportBook(true));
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
  if (isLocal) return post('/api/study', b);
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
  return Object.keys(state.history).length > 0 || Object.values(state.messages).some((m) => m.length);
}
function replaceAllowed() {
  return !hasNotes() || confirm('继续将替换本次记录。若尚未导出，可先取消并前往探索档案。');
}
async function runStudy(b, old) {
  if (busy || !replaceAllowed()) return;
  busy = true;
  $('status').textContent = '正在推算星体与周期，请稍候…';
  try {
    const demo =
      old?.demo === true && ['birth', 'tz', 'lat', 'lon', 'year'].every((k) => sample.birth[k] === b[k]);
    const d = demo ? sample.data : await calculate(b),
      s = fresh(b, d, demo);
    if (old) {
      s.focus = ['整体', ...titles].includes(old.focus) ? old.focus : '整体';
      s.unlocked = old.unlocked;
      s.stage = old.stage ?? old.unlocked;
      s.visited = Array.from(new Set(old.visited || Array.from({ length: old.unlocked + 1 }, (_, i) => i)));
      for (let i = 0; i < 7; i++) {
        const messages = old.messages[i];
        if (Array.isArray(messages))
          s.messages[i] = messages
            .filter((v) => v && ['assistant', 'user'].includes(v.role) && typeof v.text === 'string')
            .map(({ role, text, truncated, sections, cardIndex }) => ({
              role,
              text,
              ...(truncated ? { truncated: true } : {}),
              ...(validSections(sections)
                ? {
                    sections,
                    cardIndex: Number.isInteger(cardIndex)
                      ? Math.min(Math.max(cardIndex, 0), sections.length - 1)
                      : 0,
                  }
                : {}),
            }));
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
        if (d.hypotheses[j]) s.history[j] = { experience: v.experience, result: v.result };
        else throw Error('回顾年份不一致，请使用原来的计算环境恢复。当前记录没有改动。');
      }
    }
    busy = false;
    clearModel();
    setStudy(s);
    notice(old ? '已恢复探索档案' : '已生成你的星盘');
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
  const p = panel('我的星盘', 'BIRTH CHART');
  hint(
    p,
    isLocal
      ? '出生资料交给本机计算，默认不保存。'
      : '出生资料在浏览器中计算。采用 Astronomy Engine，与本机版在交界附近可能略有差异。',
  );
  const form = node('form', undefined, p);
  form.id = 'birth';
  form.autocomplete = 'off';
  form.innerHTML = `<label>出生日期与当地时间<input name="birth" type="datetime-local" min="1800-01-01T00:00" max="2099-12-31T23:59" required></label>
    <label>出生地点<select name="city"><option value="">选择城市中心或手动输入坐标</option></select></label>
    <div class="fields">
      <label>纬度 · 北为正<input type="number" name="lat" inputmode="decimal" step="any" min="-65.99999" max="65.99999" required placeholder="例如 31.23"></label>
      <label>经度 · 东为正<input type="number" name="lon" inputmode="decimal" step="any" min="-180" max="180" required placeholder="例如 121.47"></label>
    </div>
    <label>当地时区<input name="tz" value="Asia/Shanghai" required></label>
    <div class="fields"><label>时间来源<select name="certainty"><option>家人回忆</option><option>档案记录</option><option>估计</option></select></label>
    <label>探索起始年<input name="year" type="number" min="1900" max="2100" required></label></div>
    <details><summary>夏令时重复时间</summary><label>钟表时间出现两次时<select name="fold"><option value="">自动检测</option><option value="0">第一次</option><option value="1">第二次</option></select></label></details>`;
  const f = form.elements;
  f.year.value = new Date().getFullYear();
  Object.keys(cities).forEach((name) => node('option', name, f.city));
  f.city.onchange = () => {
    if (!f.city.value) return;
    const [lat, lon, tz = 'Asia/Shanghai'] = cities[f.city.value];
    f.lat.value = lat;
    f.lon.value = lon;
    f.tz.value = tz;
  };
  for (const k of ['lat', 'lon', 'tz']) f[k].oninput = () => (f.city.value = '');
  if (!state.demo)
    for (const k of ['birth', 'lat', 'lon', 'tz', 'certainty', 'year', 'fold'])
      f[k].value = state.birth[k] ?? '';
  hint(form, '城市中心是近似位置。请核对经纬度和时区，时间偏差会影响上升与宫位。');
  const actions = cmd(form),
    submit = node('button', '生成我的星盘', actions, 'primary');
  submit.type = 'submit';
  button(actions, '使用示例星盘', () => {
    if (!busy && replaceAllowed()) {
      clearModel();
      setStudy(fresh(sample.birth, sample.data, true));
    }
  });
  form.onsubmit = async (e) => {
    e.preventDefault();
    if (busy) return;
    const b = Object.fromEntries(new FormData(form));
    delete b.city;
    for (const k of ['lat', 'lon', 'year']) b[k] = Number(b[k]);
    b.tz = b.tz.trim();
    b.fold = b.fold === '' ? null : Number(b.fold);
    submit.disabled = true;
    await runStudy(b);
    submit.disabled = false;
  };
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
  hint(p, '资料只在当前页面中保留。档案包含出生信息、回顾与对话，请妥善保管。');
  const acts = cmd(p);
  button(
    acts,
    '导出档案',
    () => download('destiny-session.json', JSON.stringify(state, null, 2), 'application/json'),
    'primary',
  );
  const input = node('input', undefined, p);
  input.type = 'file';
  input.accept = '.json';
  input.hidden = true;
  button(acts, '恢复档案', () => input.click());
  input.onchange = async () => {
    try {
      const f = input.files[0];
      if (!f) return;
      if (f.size > 5000000) throw Error('请选择小于 5 MB 的档案文件。');
      const o = JSON.parse(await f.text()),
        valid = (i) => Number.isInteger(i) && i >= 0 && i <= 6;
      if (
        o?.version !== 1 ||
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
      );
    } catch (e) {
      $('status').textContent = e.message;
    } finally {
      input.value = '';
    }
  };
  button(
    p,
    '清除本次记录',
    () => {
      if (!busy && confirm('清除当前页面中的资料并返回示例星盘？')) location.reload();
    },
    'subtle',
  );
}
let credentials = {};
function clearModel() {
  credentials = {};
}
function legacyGuidePanel() {
  const p = panel('探索向导', 'GUIDE  /  ' + pad(stage + 1));
  lead(p, chapterTitles[stage]);
  const help = [
    '左右拖动旋转，上下拖动倾斜。点击宫号或扇区查看落星，点击星体可查看具体位置。使用滚轮或双指缩放。左下角可在俯视和立体视角之间切换。',
    '点选表盘上的主星，查看对应的主限与副限。再将日期与年度小限对照。',
    '外环从福点出发，内环从精神点出发。选中任意星座，可以往下读一层时间周期。',
    '每颗星对应一年。你可以记录具体事件，也可以留下不符合或记不清的地方。',
    '点选年份，查看该年的行运与次限。日期列使用世界时，星象无法预测具体事件。',
    '选择一条人生主线，把宫主星和落点当作问题的起点，再联系实际经历。',
    '点书页阅读章节，或导出一份离线阅读的命运之书。若要下次继续编辑，请在探索档案中导出 JSON。',
  ];
  desc(p, help[stage]);
  const acts = cmd(p);
  button(acts, copy[stage][2], () => openReading(selected), 'primary');
  if (state.demo) button(acts, '生成我的星盘', birthPanel);
  heading(p, '操作提示');
  desc(p, '使用左右方向键切换章节。按 Esc 关闭详情或取消选中。显示选项可调整视角、缩放与云雾。');
  hint(p, '占星仅供象征性探索，不构成科学预测。');
  const chat = node('div', undefined, p);
  function redraw() {
    chat.replaceChildren();
    for (const m of state.messages[stage] || []) {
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
    <label class="check"><input type="checkbox" id="consent">我同意将星盘、当前章节数据、相关回顾记录和对话发送给所选模型服务商。服务商可能留存数据，密钥不写入档案。</label>`;
  for (const id of ['provider', 'endpoint', 'model', 'key']) {
    const el = $(id);
    el.value = credentials[id] ?? el.value;
    el.oninput = () => {
      credentials[id] = el.value;
      $('consent').checked = false;
      if (id === 'provider' || id === 'endpoint') {
        $('endpoint').parentElement.hidden = $('provider').value !== 'custom';
        if (id === 'provider') $('key').value = credentials.key = '';
      }
    };
  }
  $('endpoint').parentElement.hidden = $('provider').value !== 'custom';
  choice(
    p,
    '关注方向',
    Object.fromEntries(['整体', ...titles].map((t) => [t, t])),
    state.focus,
    (s) => (state.focus = s),
  );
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
      const d = state.data,
        year = state.birth.year;
      const payload = {
        natal: d.natal,
        certainty: state.birth.certainty,
        focus: state.focus,
        selected,
        prior: Object.entries(state.messages).map(([k, v]) => [
          k,
          v.slice(-2).map((m) => ({ ...m, text: m.text.slice(0, 4000) })),
        ]),
      };
      if (stage === 1)
        Object.assign(payload, {
          firdaria: d.cycles.firdaria,
          profections: d.cycles.profections,
          overlaps: d.overlaps.filter(
            (x) => +x.end.slice(0, 4) >= year && +x.start.slice(0, 4) <= year + 10,
          ),
        });
      if (stage === 2) payload.zr = d.cycles.zr_l1;
      if (stage === 3 || stage >= 5)
        Object.assign(payload, { history: state.history, hypotheses: d.hypotheses });
      if (stage >= 4) Object.assign(payload, { transits: d.transits, progressions: d.progressions });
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
          { role: 'user', text: question || '解读本章' },
          { role: 'assistant', text: res.text || '模型未返回正文' },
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
    $('panel').classList.remove('guided');
    $('content').replaceChildren();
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
  '请整合前六章，生成我的命运之书，标明未完成的探索。',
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
function guidePanel(id = selected) {
  // Event handlers may call the guide with a MouseEvent.
  if (id !== null && typeof id !== 'string') id = selected;
  if (!isLocal) return legacyGuidePanel();
  if (busy) return;
  const current = stage;
  const p = panel(current === 6 ? '命运之书 · AI' : '星语向导', 'DEEPSEEK / ' + pad(current + 1));
  lead(p, current === 6 ? '汇聚你的七章探索' : chapterTitles[current]);
  if (id && current !== 6) hint(p, '正在探索 · ' + focusText(id)[0]);
  if (state.demo) hint(p, '当前使用虚构示例星盘。');
  if (current === 6) {
    const strip = node('div', undefined, p, 'aiCoverage');
    for (let i = 0; i < 6; i++) {
      const done = (state.messages[i] || []).some((m) => m.role === 'assistant');
      const mark = node('span', shortTitles[i], strip, done ? 'complete' : '');
      mark.title = done ? '已有 AI 解读' : '尚无 AI 解读';
      mark.setAttribute('aria-label', shortTitles[i] + '：' + mark.title);
    }
    hint(p, '综合报告包含前六章已记录的内容。尚无对话的章节会标明缺失，你仍可生成报告。');
  }
  $('panel').classList.add('guided');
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
    () => {
      deepseekSettings.tested = null;
    },
  );
  const storage = hint(settings, '正在检查本机凭据…');
  const testStatus = node('p', '', settings, 'aiTestStatus');
  testStatus.setAttribute('role', 'status');
  const actions = cmd(settings);
  button(actions, '保存配置', async () => {
    lock(true);
    try {
      await saveConfig();
      testStatus.textContent = '配置已保存。';
    } catch (e) {
      testStatus.textContent = e.message;
    } finally {
      lock(false);
    }
  });
  button(
    actions,
    '测试连接',
    async () => {
      lock(true);
      testStatus.textContent = '正在请求 DeepSeek…';
      try {
        if (key.value.trim() || model.value !== deepseekSettings.model) await saveConfig();
        if (!configured()) return;
        const res = await post('/api/deepseek/test', { consent: true });
        deepseekSettings.tested = '连接成功 · ' + usageText(res);
        testStatus.textContent = deepseekSettings.tested;
        testStatus.classList.add('success');
      } catch (e) {
        deepseekSettings.tested = null;
        testStatus.textContent = e.message;
      } finally {
        lock(false);
      }
    },
    'primary',
  );
  button(actions, '清除密钥', async () => {
    lock(true);
    try {
      const r = await fetch('/api/deepseek/config', { method: 'DELETE' });
      const v = await r.json();
      if (!r.ok) throw Error(v.detail || '无法清除密钥');
      key.value = '';
      deepseekSettings.tested = null;
      showConfig(v);
      testStatus.textContent = '已清除 DeepSeek 密钥。';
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
  }
  function showConfig(v) {
    Object.assign(deepseekSettings, v);
    model.value = v.model;
    key.placeholder = v.configured ? '已配置 · 留空保持现有密钥' : '粘贴你的 API Key';
    storage.textContent = v.configured
      ? v.storage === 'secure'
        ? '已保存在系统凭据管理器 · 重启后仍可使用'
        : '系统凭据不可用 · 密钥仅保留在本次本机服务运行期间'
      : '尚未配置。保存后可跨页面使用；连接测试只发送固定短句，可能收费。';
    settings.querySelector('summary').textContent = v.configured
      ? 'DeepSeek · 已配置'
      : 'DeepSeek 设置与连接测试';
  }
  const chat = node('div', undefined, p, 'aiConversation');
  const askFold = fold(p, '提问与本章授权');
  askFold.open = !(state.messages[current] || []).some((m) => m.role === 'assistant');
  if (!askFold.open) askFold.querySelector('summary').textContent = '继续提问';
  const options = node('div', undefined, askFold, 'aiExploreControls');
  const defaultQuestion =
    id && current !== 6
      ? '请以「' + focusText(id)[0] + '」为当前探索重点。' + aiPrompts[current]
      : aiPrompts[current];
  node('p', defaultQuestion, options, 'aiPrompt');
  choice(
    options,
    '关注方向',
    Object.fromEntries(['整体', ...titles].map((t) => [t, t])),
    state.focus,
    (value) => (state.focus = value),
  );
  const question = node('textarea', undefined, options);
  question.maxLength = 4000;
  question.rows = 3;
  question.placeholder = '也可以写下你自己的问题…';
  question.setAttribute('aria-label', '向导提问');
  const consentLabel = node('label', undefined, options, 'check');
  const consent = node('input', undefined, consentLabel);
  consent.type = 'checkbox';
  consentLabel.append(
    document.createTextNode(
      '同意将星盘计算数据、当前章节、相关回顾及对话发送至 DeepSeek。本章请求可能产生费用，服务商可能留存内容。',
    ),
  );
  const controls = cmd(options);
  const ask = button(
    controls,
    current === 6 ? '生成命运之书' : '开始 AI 解读',
    async () => {
      if (busy || !configured()) return;
      if (!consent.checked) {
        $('status').textContent = '请先确认本章数据传输授权。';
        consent.focus();
        return;
      }
      const q = question.value.trim() || defaultQuestion;
      lock(true);
      ask.textContent = '星语向导正在解读…';
      $('status').textContent = '正在读取当前章节资料，请稍候。';
      try {
        const payload = AIContext.build(state, current, id);
        payload.visual_targets = [
          ...new Set([...$('stage').querySelectorAll('[data-id]')].map((el) => el.dataset.id)),
        ].map((anchor) => ({ anchor, label: focusText(anchor).slice(0, 2).join(' · ') }));
        const result = await post('/api/deepseek/explore', {
          consent: true,
          stage: current + 1,
          payload,
          question: q,
        });
        (state.messages[current] ??= []).push(
          { role: 'user', text: q },
          { role: 'assistant', text: result.text, sections: result.sections, truncated: result.truncated },
        );
        question.value = '';
        askFold.open = false;
        askFold.querySelector('summary').textContent = '继续提问';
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
        ask.textContent = current === 6 ? '继续完善报告' : '继续 AI 解读';
      }
    },
    'primary',
  );
  button(cmd(p), current === 6 ? '阅读并导出命运之书' : '继续下一章', () => {
    if (busy) return;
    if (current === 6) return openReading('b7');
    $('panel').close();
    go(current + 1);
  });
  button(p, '其他模型与使用说明', legacyGuidePanel, 'subtle');
  button(p, '返回本章资料', () => openReading(id), 'subtle');
  function configured() {
    if (deepseekSettings.configured && !key.value.trim() && model.value === deepseekSettings.model)
      return true;
    settings.open = true;
    key.focus();
    testStatus.textContent = '请先保存配置或测试连接。';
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
    const last = messages[messages.length - 1];
    if (!last) return;
    if (validSections(last.sections)) {
      const cards = last.sections;
      const reader = node('section', undefined, chat, 'guidedReader');
      const stars = node('nav', undefined, reader, 'readingStars');
      stars.setAttribute('aria-label', '解读段落');
      const body = node('div', undefined, reader, 'guidedCard');
      const nav = cmd(reader);
      let index = Math.min(last.cardIndex || 0, cards.length - 1);
      function reveal(n, scroll = false) {
        index = n;
        last.cardIndex = n;
        const c = cards[n];
        body.replaceChildren();
        [...stars.children].forEach((el, i) => {
          el.classList.toggle('passed', i <= n);
          el.setAttribute('aria-current', i === n ? 'step' : 'false');
        });
        node('small', '星语 · ' + (n + 1) + ' / ' + cards.length, body, 'readingCount');
        const anchor = findReadingAnchor(c.anchor) || findReadingAnchor(id);
        if (anchor) {
          emphasizeReadingAnchor(anchor);
          const target = node('div', undefined, body, 'readingTarget');
          if (current === 0 && namesOfPlanets.includes(anchor)) {
            const orb = node('span', undefined, target, 'guideOrb');
            orb.innerHTML =
              '<svg viewBox="-32 -32 64 64" aria-hidden="true">' +
              sphere(namesOfPlanets.indexOf(anchor), 64) +
              '</svg>';
          }
          node('span', focusText(anchor)[0], target);
        } else resetReadingAnchor();
        node('h2', c.title, body);
        node('p', c.insight, body, 'guidedInsight');
        const evidence = node('div', undefined, body, 'evidenceChips');
        c.evidence.forEach((v) => node('span', v, evidence));
        node('p', c.detail, body, 'guidedDetail');
        if (c.question) node('blockquote', c.question, body);
        prev.disabled = n === 0;
        next.disabled = n === cards.length - 1;
        next.textContent = n === cards.length - 1 ? '本次探索完成' : '点亮下一段';
        body.classList.remove('cardReveal');
        void body.offsetWidth;
        body.classList.add('cardReveal');
        if (scroll) reader.scrollIntoView({ block: 'start', behavior: calm.matches ? 'auto' : 'smooth' });
      }
      cards.forEach((c, i) => {
        const b = button(stars, '✧', () => reveal(i, true));
        b.setAttribute('aria-label', '第 ' + (i + 1) + ' 段：' + c.title);
      });
      const prev = button(nav, '上一段', () => reveal(index - 1, true));
      const next = button(nav, '点亮下一段', () => reveal(index + 1, true), 'primary');
      reveal(index);
    } else {
      const old = fold(chat, '阅读旧版完整解读');
      node('p', last.text, old, 'bookText');
    }
    if (messages.length > 2) {
      const history = fold(chat, '此前的探索记录');
      for (const m of messages.slice(0, -2)) {
        heading(history, m.role === 'user' ? '我的提问' : '星语向导');
        node('p', m.text, history, 'bookText');
      }
    }
  }
  showConfig(deepseekSettings);
  settings.open = !deepseekSettings.configured;
  redraw();
  fetch('/api/deepseek/config', { cache: 'no-store' })
    .then(async (r) => {
      if (!r.ok) throw Error('无法读取配置，请确认已启动最新版服务。');
      return r.json();
    })
    .then((v) => {
      if (!settings.isConnected || busy || key.value) return;
      showConfig(v);
      settings.open = !v.configured;
      testStatus.textContent = deepseekSettings.tested || '';
    })
    .catch((e) => {
      if (settings.isConnected) {
        settings.open = true;
        testStatus.textContent = e.message;
      }
    });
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
        c.evidence.every((x) => typeof x === 'string'),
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
  instrument.show(id);
  for (const el of $('stage').querySelectorAll('[data-id]')) {
    if (el.dataset.id === id) el.classList.add('reading-lit');
  }
}
