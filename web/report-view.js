'use strict';

// These views use the existing reader, disclosure, table and dial controls.
const ReportView = (() => {
  function distribution(p, f) {
    const rows = [...f.elements.rows, ...f.modes.rows, ...f.polarity.rows];
    table(
      p,
      ['分类', '颗数', '对应星体'],
      rows.map((r) => [
        r.name + (f.elements.rows.includes(r) ? '象' : ''),
        r.n + ' / 10',
        ChartReport.names(r.keys) || '无',
      ]),
    );
    hint(p, '阴阳是星座分类。每一组都用同样的十颗行星，三组比例不能相加。');
  }
  function basis(p, s) {
    const c = s.data.natal,
      f = ChartReport.facts(c);
    const panel = fold(p, '核对星盘 · 时间、落点与计算规则');
    panel.id = 'reportBasis';
    const utc = new Date(c.utc).toISOString().slice(0, 19).replace('T', ' ');
    desc(panel, s.birth.birth.replace('T', ' ') + ' · ' + s.birth.tz + ' → ' + utc + ' UTC');
    hint(
      panel,
      '纬度 ' +
        s.birth.lat +
        '° · 经度 ' +
        s.birth.lon +
        '° · ' +
        s.birth.certainty +
        ' · ' +
        c.ephemeris +
        ' · 热带黄道 · 整宫制 · 平交点',
    );
    desc(panel, '上升 ' + pos(c.asc) + ' · 天顶 ' + pos(c.mc) + ' · 命主星 ' + label(f.ruler));
    hint(panel, '整宫制从上升星座的 0° 起算第一宫。天顶按实际角度单列，可以落在第十宫之外。');
    const places = fold(panel, '十星与十二宫');
    table(
      places,
      ['行星', '位置', '宫位'],
      namesOfPlanets.map((k) => [label(k), pos(c.planets[k].longitude), c.planets[k].whole_sign_house]),
    );
    table(
      places,
      ['宫位与起点', '落星', '宫主去向'],
      Array.from({ length: 12 }, (_, i) => {
        const h = SkyGeometry.house(c, i + 1),
          link = Journey.link(c, i + 1);
        return [
          i + 1 + ' · ' + signNames[h.sign] + '座 0°',
          ChartReport.names(h.planets.map((x) => x[0])) || '空宫',
          label(link.k) + ' → ' + link.dest + ' 宫',
        ];
      }),
    );
    distribution(fold(panel, '元素、模式与阴阳分布'), f);
    const network = fold(panel, '结构与相位 · ' + f.pairs.length + ' 组');
    desc(
      network,
      '六合和三分 ' +
        f.support.length +
        ' 组，四分和对分 ' +
        f.friction.length +
        ' 组，合相 ' +
        f.same.length +
        ' 组。',
    );
    for (const row of f.patterns) {
      heading(network, row.title + ' · ' + ChartReport.names(row.keys));
      desc(network, row.explain);
    }
    if (!f.patterns.length) hint(network, '此盘未检出大三角、T 三角或同星座三颗以上行星。');
    hint(
      network,
      '按实际夹角与标准角度的差值从小到大排列。六合允许相差 4°，合相、四分、三分、对分允许相差 6°。只比较十颗行星，接近精确不代表对人生影响更大。',
    );
    table(
      network,
      ['两颗星', '相位', '差值'],
      f.pairs.map((x) => [
        label(x.n) + ' · ' + label(x.m),
        aspects[x.a] + ' ' + x.a + '°',
        x.orb.toFixed(2) + '°',
      ]),
    );
  }
  function depth(p, sections = []) {
    if (!sections.length) return;
    const content = node('section', undefined, p, 'readingDepth');
    for (const item of sections) {
      heading(content, item.title);
      desc(content, item.text);
    }
  }
  function fullNatal(s, back = null) {
    const c = s.data.natal;
    const p = panel('完整本命报告', '本地规则解读 · 无需 AI');
    $('panel').classList.add('guided');
    if (back) button(p, '返回本章解读', back, 'subtle');
    else
      button(
        p,
        '返回星盘',
        () => {
          if (stage === 0 && !atHome()) chooseTopic(true);
          else $('panel').close();
        },
        'subtle',
      );
    lead(p, '性格、资源、关系与人生方向');
    hint(p, '以下为占星传统象征和现代解释的本地组合。用于自我探索，不能证明性格或预言现实事件。');
    if (ChartReport.caution(s)) hint(p, ChartReport.caution(s));
    depth(p, ReadingDepth.profile(c));
    const f = ChartReport.facts(c);
    const structure = fold(p, '本命结构与传统尊贵');
    desc(structure, ChartReport.distribution(f).detail);
    distribution(structure, f);
    for (const pattern of f.patterns)
      desc(structure, pattern.title + ' · ' + ChartReport.names(pattern.keys) + '。' + pattern.explain);
    depth(structure, ReadingDepth.structure(c));
    for (const k of namesOfPlanets) {
      const ds = ReadingDepth.planet(c, k, { links: false }).filter((x) => x.title === '传统尊贵');
      if (ds.length)
        depth(
          structure,
          ds.map((x) => ({ ...x, title: label(k) + ' · ' + x.title })),
        );
    }
    heading(p, '按生活领域深入');
    ReadingDepth.topics.forEach((t, i) => {
      const group = fold(p, t.title);
      depth(group, ReadingDepth.theme(c, i));
    });
    const planets = fold(p, '十颗行星 · 落座、落宫、守护与相位');
    for (const k of namesOfPlanets) {
      const v = c.planets[k];
      depth(
        fold(planets, label(k) + ' · ' + pos(v.longitude) + ' · 第 ' + v.whole_sign_house + ' 宫'),
        ReadingDepth.planet(c, k),
      );
    }
    const houses = fold(p, '十二宫 · 宫位、落星与宫主');
    for (let h = 1; h <= 12; h++) {
      const q = fold(houses, '第 ' + h + ' 宫 · ' + PlacementGuide.house(h).topic);
      depth(q, ReadingDepth.houseInfo(c, h));
      for (const [k, v] of SkyGeometry.house(c, h).planets) {
        depth(fold(q, label(k) + ' · ' + pos(v.longitude)), ReadingDepth.planet(c, k, { links: false }));
      }
    }
    const network = fold(p, '全部主要相位 · ' + f.pairs.length + ' 组');
    depth(
      network,
      f.pairs.map((x) => ReadingDepth.aspect(c, x)),
    );
    if (!f.pairs.length) hint(network, '在当前容许度内没有检出主要相位。');
    depth(fold(p, '成长方向与南北交点'), ReadingDepth.nodes(c));
    basis(p, s);
    button(
      p,
      '保存完整报告（Markdown）',
      () => {
        const sections = [
          ...ReadingDepth.profile(c),
          ...ReadingDepth.structure(c),
          ChartReport.distribution(f),
          ...ReadingDepth.topics.flatMap((t, i) => [
            ReadingDepth.section(t.title, t.guide),
            ...ReadingDepth.theme(c, i),
          ]),
          ...namesOfPlanets.flatMap((k) => [
            ReadingDepth.section(
              label(k) + ' · ' + pos(c.planets[k].longitude),
              '本命第 ' + c.planets[k].whole_sign_house + ' 宫',
            ),
            ...ReadingDepth.planet(c, k),
          ]),
          ...Array.from({ length: 12 }, (_, i) => [
            ReadingDepth.section('第 ' + (i + 1) + ' 宫', PlacementGuide.house(i + 1).about),
            ...ReadingDepth.houseInfo(c, i + 1),
          ]).flat(),
          ...ReadingDepth.nodes(c),
        ];
        download(
          'destiny-natal-report.md',
          '# 完整本命报告\n\n' +
            s.birth.birth +
            ' · ' +
            s.birth.tz +
            ' · ' +
            c.ephemeris +
            ' · 热带黄道 · 整宫制\n\n占星象征仅供反思，不用于预测或现实决策。\n\n' +
            sections.map((x) => '## ' + x.title + '\n\n' + (x.text || x.detail)).join('\n\n'),
          'text/markdown',
        );
      },
      'subtle',
    );
  }
  function welcome(p, s) {
    const c = s.data.natal,
      core = ChartReport.overview(c),
      warning = ChartReport.caution(s);
    lead(p, core.heading);
    desc(p, core.scene);
    const cprofile = ReadingDepth.profile(c);
    depth(p, cprofile.slice(0, 2));
    button(p, '阅读完整本命报告（无需 AI）', () => fullNatal(s), 'primary');
    if (warning) hint(p, warning);
    const proof = fold(p, '这段初读是怎么得出的？');
    desc(proof, core.reason);
    hint(proof, core.challenge);
    const f = ChartReport.facts(c);
    if (f.pairs.length)
      desc(proof, ChartReport.angleNote(c, f.pairs[0]) + '这是本盘十星中最接近精确角度的一组。');
    desc(proof, ChartReport.distribution(f).detail);
    basis(p, s);
  }
  function explain(p, card) {
    if (card.distribution) distribution(fold(p, '查看每组的星体'), ChartReport.facts(state.data.natal));
    if (card.counter) hint(fold(p, '还有别的可能吗？'), card.counter);
    if (card.task && card.key) {
      heading(p, '下一次可以试试');
      desc(p, card.task);
    }
    const reactions = state.journey.reactions;
    const key = ChartReport.responseKey(state, card);
    const box = node('div', undefined, p, 'responses');
    box.setAttribute('role', 'group');
    box.setAttribute('aria-label', '这一段与你的经历相符吗');
    function update() {
      for (const child of box.children)
        child.setAttribute('aria-pressed', String(child.dataset.reaction === reactions[key]));
    }
    for (const [value, text] of Object.entries(Journey.opinions)) {
      const b = button(box, text, () => {
        if (reactions[key] === value) delete reactions[key];
        else reactions[key] = value;
        update();
        revise();
      });
      b.dataset.reaction = value;
    }
    update();
  }
  function follow(p, card, index, local) {
    const group = fold(p, '围绕这一段追问');
    hint(group, '选一个问题会先打开可编辑的提问。确认授权前不会发送。');
    const prompts = [
      ['为什么这样读？', '请把判断拆成两三步，用盘上的实际位置逐步说明。'],
      ['哪些地方可能不符合？', '有哪些相反线索或其他解释？给一个能区分它们的现实例子。'],
      ['放到生活里呢？', '结合一个日常情境，给出两种可能的反应和一个可以尝试的小行动。'],
    ];
    for (const [title, query] of prompts)
      button(
        group,
        title,
        () => {
          const point = findReadingAnchor(card.anchor) || null;
          const text =
            '这段解读写道「' + card.insight + '」\n所引依据为 ' + card.evidence.join('、') + '。\n' + query;
          guidePanel(point, 'chapter', { text, back: local ? index : null });
        },
        'subtle',
      );
  }
  function yearPanel(age) {
    const s = state,
      rows = s.data.cycles.profections;
    const w = StudyTools.birthdayWindow(s, age);
    if (!w) return;
    const root = panel('从这次生日到下一次', '年度小限 · 出生地时间');
    const point = s.data.natal.planets[w.lord];
    const first = age - (age % 12),
      last = Math.min(first + 11, rows.length - 2);
    lead(root, age + ' 岁 · 第 ' + w.house + ' 宫 · ' + houseThemes[w.house - 1]);
    desc(root, w.start.replace('T', ' ') + ' 至 ' + w.end.replace('T', ' ') + ' · ' + s.birth.tz);
    desc(
      root,
      '年主星' +
        label(w.lord) +
        '在' +
        signName(point.longitude) +
        '第 ' +
        point.whole_sign_house +
        ' 宫。' +
        PlacementGuide.read(point.whole_sign_house, w.lord).summary,
    );
    depth(root, [ReadingDepth.timeLord(s.data.natal, w.lord)]);
    const warning = ChartReport.caution(s);
    if (warning) hint(root, warning);
    const choices = fold(root, '切换这一轮的生日年 · ' + first + ' 至 ' + last + ' 岁');
    for (let i = first; i <= last; i++) {
      const v = rows[i];
      const b = button(
        choices,
        v.start.slice(0, 4) +
          ' 年生日 · ' +
          i +
          ' 岁 · ' +
          houseThemes[v.house - 1] +
          ' · ' +
          label(v.lord),
        () => yearPanel(i),
        'row',
      );
      b.setAttribute('aria-pressed', String(i === age));
    }
    heading(root, '与本命盘的交会');
    desc(root, Insights.yearNote(w));
    if (w.groups.length) {
      desc(root, Insights.crossing(w.groups[0]));
      table(
        fold(root, '核对所有交会 · 出生地日期'),
        ['行运与本命', '日期'],
        w.groups.map((v) => [label(v.planet) + aspects[v.aspect] + label(v.target), v.dates.join('、')]),
      );
    }
    hint(
      root,
      '生日年用出生地钟表时间划分。第五章按 UTC 日期展示，同一相位可能相差一天。组数只说明已扫描到的交会，不给年份打分。',
    );
    hint(root, '这里只预览年份。小结、AI 和人生之书仍使用原参考日。');
    button(cmd(root), '回到时间之轮', () => $('panel').close(), 'primary');
  }
  return { basis, welcome, distribution, explain, follow, yearPanel, depth, fullNatal };
})();
