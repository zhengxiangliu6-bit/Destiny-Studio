'use strict';

// Derive the guided reading, the book and the model brief from one set of chart facts.
// A slide points to an existing scene target. Reflections never change calculated facts.
const Journey = (() => {
  const topics = {
    整体: {
      name: '完整探索',
      h: 1,
      ask: '一张星盘，怎样读出自己的轮廓？',
      task: '写下一个不熟悉你的人很难发现的优点。',
    },
    自我: {
      name: '认识自己',
      h: 1,
      ask: '初见的你，和独处时一样吗？',
      task: '向一位朋友问问初见你的感受，和自己的印象对照。',
    },
    事业: {
      name: '事业方向',
      h: 10,
      ask: '你希望别人通过什么认识你的工作？',
      task: '挑一件做完还想继续的工作，分清是任务、同伴还是结果吸引你。',
    },
    财富: {
      name: '金钱与资源',
      h: 2,
      ask: '什么让你感到生活有了余地？',
      task: '回想一次让你有了选择的经历，写下当时能用的技能、时间和支持。',
    },
    感情: {
      name: '亲密关系',
      h: 7,
      ask: '两个人靠近时，你最在意什么？',
      task: '回想一次舒服的相处，写下当时彼此做对了什么。',
    },
    家庭: {
      name: '家庭与归属',
      h: 4,
      ask: '什么让一个地方有了家的感觉？',
      task: '找出一个你想延续的家庭习惯，以及一个想重新安排的习惯。',
    },
    回顾: {
      name: '回顾人生',
      h: 4,
      ask: '回望来路时，什么让你记得最久？',
      task: '找一张旧照片，写下那时你已经拥有、却还没意识到的能力。',
    },
  };
  const verdictNames = {
    mismatch: '不符合',
    broad: '部分符合',
    concrete: '具体符合',
    mixed: '有出入',
    unknown: '无法判断',
  };
  const topic = (s) => (Object.hasOwn(topics, s.focus) ? topics[s.focus] : topics.整体);
  const area = (h) => houseThemes[h - 1];
  const theme = (k) =>
    meanings[k]?.[0] ||
    { ASC: '自我呈现', MC: '事业方向', 'North Node': '新方向', 'South Node': '熟悉的经验' }[k] ||
    '个人选择';
  const houseOf = (c, k) => c.planets[k].whole_sign_house;
  const card = (title, text, ids = [], extra = {}) => ({ title, text, ids: ids.filter(Boolean), ...extra });
  const atSign = (c, lon) => SkyGeometry.wrap(Math.floor(lon / 30) - Math.floor(c.asc / 30), 12) + 1;
  const lordOf = (c, h) => rulers[SkyGeometry.house(c, h).sign];
  const sentence = (c, key) => PlacementGuide.read(houseOf(c, key), key).summary;
  const link = (c, h) => {
    const k = lordOf(c, h),
      dest = houseOf(c, k);
    return {
      h,
      k,
      dest,
      route: `第 ${h} 宫由${label(k)}守护，${label(k)}落在${h === dest ? '本宫' : '第 ' + dest + ' 宫'}。`,
      connection:
        h === dest
          ? `「${area(h)}」可以直接从${theme(k)}来理解。`
          : `可以把「${area(h)}」和「${area(dest)}」放在一起看。`,
    };
  };
  function natal(s) {
    const c = s.data.natal,
      t = topic(s),
      { h, k, dest, route, connection } = link(c, t.h);
    const a = houseOf(c, 'Sun'),
      b = houseOf(c, 'Moon'),
      base = SkyGeometry.house(c, h);
    const main = base.planets.find(([id]) => id !== k)?.[0] || k;
    const placements = base.planets.length
      ? `这里有${base.planets.map(([id]) => label(id)).join('、')}。`
      : `这里是空宫，可以沿着守护它的${label(k)}继续读。`;
    const character = '初到陌生环境，你可能先' + signStyle[Math.floor(c.asc / 30)] + '。';
    const reading = sentence(c, 'Sun') + sentence(c, 'Moon');
    const source = c.planets[main];
    const pair = aspectList(c).find(({ n, m }) => [n, m].includes(k)) || aspectList(c)[0];
    const steps = [
      card('你的星盘初印象', character + reading, [], {
        next: '为什么这样读',
        badges: ['Sun', 'Moon', 'h1'],
      }),
      card(
        '三处落点，三种视角',
        '上升' +
          signName(c.asc) +
          '看初见的样子。太阳落第 ' +
          a +
          ' 宫，看你怎样在「' +
          area(a) +
          '」中找到方向。' +
          (a === b
            ? '月亮也在这里，侧重你需要的安全感。'
            : '月亮落第 ' + b + ' 宫，想想「' + area(b) + '」如何牵动你的感受。'),
        ['Sun', 'Moon', 'h1'],
        { next: '从第 ' + h + ' 宫看起' },
      ),
      card('第 ' + h + ' 宫 · ' + area(h), t.ask + PlacementGuide.house(h).about + placements, ['h' + h], {
        next: '读懂' + label(main) + '的落点',
      }),
      card(
        label(main) + '在' + signName(source.longitude),
        label(main) + planetGuide[main] + '落在第 ' + houseOf(c, main) + ' 宫，' + sentence(c, main),
        [main],
        { next: '追踪宫主星' },
      ),
      card(
        '两处线索的连接',
        route + connection + (main === k ? houseQuestions[dest - 1] : sentence(c, k)),
        ['h' + h, k],
        { next: pair ? '看看星体之间的线' : '本章小结' },
      ),
    ];
    if (pair) {
      const { n, m, a, orb } = pair;
      const note =
        a === 0
          ? '像是同时响起，常被放在一处理解'
          : a === 180
            ? '像站在两端，适合分别听听它们的需要'
            : a === 90
              ? '有时会相互牵制，值得观察你怎样协调两者'
              : '可能彼此支持，可以试着找一次两者配合的经历';
      steps.push(
        card(
          label(n) + aspects[a] + label(m),
          `两颗星的夹角接近 ${a}°，相差 ${orb.toFixed(1)}°。传统读法中，「${theme(n)}」和「${theme(m)}」${note}。`,
          [n, m],
          { pair: n + '-' + m },
        ),
      );
    }
    return {
      steps,
      finding: `${route}${connection}`,
      bridge: '这张图固定在你出生的那一刻。走到现在，是哪一宫的主题？',
      why: `整宫制从上升星座数起。第 ${h} 宫在${signNames[base.sign]}座，传统守护星是${label(k)}。`,
    };
  }
  function clock(s, t) {
    const c = s.data.natal,
      annual = t.annual,
      a = t.index >= 0 ? 'f' + t.index : null,
      k = annual?.lord;
    const main = t.major
      ? `${label(t.major)}主限${t.minor ? '、' + label(t.minor.lord) + '副限' : ''}`
      : '首轮法达范围之外';
    const brief = annual
      ? `${annual.age} 岁这一年走到第 ${annual.house} 宫，主题是「${area(annual.house)}」。`
      : '当前资料没有覆盖这个生日年。';
    const meaning = k
      ? `这个生日年的主星是${label(k)}，它在本命第 ${houseOf(c, k)} 宫。${sentence(c, k)}`
      : '可以先用时间轮查看有记录的年份。';
    const major = t.major
      ? `参考日处于${main}。主限看较长一段时间的「${theme(t.major)}」${t.minor ? '，副限再加上「' + theme(t.minor.lord) + '」的视角' : '，这段交点主限没有副限'}。`
      : '本盘只计算出生起首轮 75 年的法达。你可以回看旧周期，或单独读下一页的生日年。';
    return {
      steps: [
        card(
          '这一年，看哪一宫？',
          `第一章看出生时的天空。现在把时间拨到 ${date(t.time)}，按生日每年向前数一宫。${brief}`,
          [a],
          { next: '看看更长的周期', slider: true },
        ),
        card('一段岁月的主星', major, [a], { next: '回到本命落点' }),
        card(k ? label(k) + '带回的线索' : '生日年的刻度', meaning, [a], { natal: k }),
      ],
      finding: brief + (annual ? `年主星${label(k)}连接本命第 ${houseOf(c, k)} 宫。` : ''),
      bridge: '如果环境能给你的，恰好和你想做的不同呢？下一章把两条轨迹分开看看。',
      why: '法达按昼夜盘分配时间主星。年度小限从出生时的第一宫起算，每逢生日换宫，每十二年走完一圈。',
    };
  }
  function lots(s, t) {
    const c = s.data.natal,
      same = StudyTools.sharedLotSign(c);
    const cards = zodiacKeys.map((key, i) => {
      const index = t.lotIndices[i],
        row = s.data.cycles.zr_l1[key][index];
      if (!row)
        return card(
          lotNames[i] + '的起点',
          `这张盘的${lotNames[i]}在${pos(c[key])}。参考时刻已超出第一层轨迹的范围。`,
          ['l' + i + '-0'],
        );
      const h = atSign(c, zodiac.indexOf(row.sign) * 30);
      const sub = s.data.cycles.zr_l2[key].find(
        (r) => r.parent === row.sign && StudyTools.at([r], t.time) === 0,
      );
      const subnote = sub ? `再细看，这段中的小周期落在${signName(sub.sign)}。` : '';
      return card(
        i ? '内环 · 主动选择' : '外环 · 可用条件',
        `${lotNames[i]}这段走到${signName(row.sign)}，对应本命第 ${h} 宫。${i ? '如果把主动权放回自己手中，在「' + area(h) + '」上，你愿意先试什么？' : '从「' + area(h) + '」想一想，已经有哪些条件可以借力？'}${subnote}`,
        ['l' + i + '-' + index],
        { natal: 'h' + h },
      );
    });
    const finding = same
      ? '福点和精神点同在' + signName(c.fortune) + '，两张时间表重合。你仍可以分别写下可用条件和主动选择。'
      : `福点从${signName(c.fortune)}出发，精神点从${signName(c.spirit)}出发。一个看环境，一个看选择。`;
    return {
      steps: [
        card(
          '环境与选择',
          '时间之轮给了一个生日年。现在看两条贯穿更久的轨迹，外环的福点代表所处条件，内环的精神点代表主动选择。',
          cards.flatMap((x) => x.ids),
          { next: '沿外环看福点' },
        ),
        ...cards,
      ],
      finding,
      bridge: '想起一次你做过的选择了吗？下一章先由你来讲，再揭开预先写好的问题。',
      why: '黄道释放从日月和上升点推算的两个位置起步，再按星座分配周期。本盘用 360 日年和 30 日月。两条轨迹来自同一张盘。',
    };
  }
  function memories(s) {
    return s.data.hypotheses.flatMap((h, i) => {
      const r = s.history[i];
      if (!r || (!r.experience?.trim() && !r.revealed)) return [];
      return [
        {
          id: 'm' + i,
          year: h.period,
          text: r.experience?.trim() || '',
          seen: !!r.revealed,
          verdict: StudyTools.verdict(r),
          answer: r.revealed ? verdictNames[StudyTools.verdict(r)] : '尚未揭示',
        },
      ];
    });
  }
  function memory(s) {
    const list = s.data.hypotheses,
      entries = memories(s),
      recent = entries.at(-1);
    const first = list.findIndex((_, i) => !s.history[i]?.revealed);
    const id = list.length ? 'm' + (first < 0 ? 0 : first) : null;
    const finding = entries.length
      ? entries.map((r) => r.year + ' 年 · ' + r.answer).join('，') + '。这些是你对往事的判断。'
      : '这次还没有记录往事。没有记录的年份，留给以后补写。';
    return {
      steps: [
        card(
          '还记得那一年吗？',
          list.length
            ? '先把星盘放在一旁。选一个年份，写下具体发生过的事，再揭开那年预先选定的问题。你也可以跳过，保留空白。'
            : '回顾从六岁起算，这张盘暂时没有可选年份。可以继续读下一章。',
          [id],
          { memory: true, next: entries.length ? '回看我的记录' : '先读对照方法' },
        ),
        card(
          recent ? '你记下的岁月' : '怎样读一段回忆',
          recent
            ? finding
            : '只记得年份就保留大致印象。月份与经历都能对应，再选具体符合。不同的地方也值得保留，回顾无法证明占星能预测事件。',
          [recent?.id || id],
          { memory: true },
        ),
      ],
      finding,
      bridge: '过去有了你的注解。带着这些经验，看看接下来有哪些可以留意的时间段。',
      why: '年份来自事先计算的相位，记录前看不到对照问题。空白和反例都会保留。',
    };
  }
  // Calendar month addition clamped at month ends. Windows are half-open UTC dates.
  function addMonths(ymd, n) {
    const [y, m, d] = ymd.split('-').map(Number);
    return new Date(Date.UTC(y, m - 1 + n, Math.min(d, new Date(Date.UTC(y, m + n, 0)).getUTCDate())))
      .toISOString()
      .slice(0, 10);
  }
  function windowOf(s, months, now = new Date()) {
    const origin = s.birth.year + '-01-01',
      until = s.birth.year + 10 + '-01-01';
    const active = StudyTools.reference(s.birth, now).today;
    const from = active && date(now.toISOString()) >= origin ? date(now.toISOString()) : origin;
    const end = months ? addMonths(from, months) : until;
    const rows = s.data.transits.filter((x) => x.utc_date >= from && x.utc_date < end);
    const k = lordOf(s.data.natal, topic(s).h);
    const pick = rows.find((x) => x.target === k) || rows[0];
    const id = 'y' + (Number((pick?.utc_date || from).slice(0, 4)) - s.birth.year);
    return { from, end, pick, rows, id };
  }
  function transitMeaning(event) {
    if (!event) return '这个窗口没有扫描到所选相位。可以拉长时间范围，生活仍由现实中的选择展开。';
    const a = theme(event.planet),
      b = theme(event.target);
    const relation = event.aspect === 0 ? '相遇' : event.aspect === 90 ? '形成直角' : '彼此相对';
    const prompt =
      a === b ? `再看一次「${a}」，最近你的想法有什么改变？` : `当「${a}」遇到「${b}」，你更想照顾哪一边？`;
    return `${event.utc_date}，${label(event.planet)}与本命${label(event.target)}${relation}。${prompt}`;
  }
  function future(s, now) {
    const span = s.journey?.months ?? 3;
    const period = span === 3 ? '三个月' : span === 12 ? '一年' : '余下研究期';
    const w = windowOf(s, span, now),
      r = s.data.progressions[0],
      k = lordOf(s.data.natal, topic(s).h);
    return {
      steps: [
        card(
          '下一段时间',
          '行运把移动中的星体与出生那一刻对照。先看三个月，再拉远到一年或更久。光点标记角度交会的日期，无法预告具体事件。',
          [w.id],
          { next: '读一段行运' },
        ),
        card('行星的交会', transitMeaning(w.pick), [w.id], { window: true, next: '看内在节奏' }),
        card(
          '每一年，走一天',
          `次限推运用出生后一天象征人生一年。${r.date} 的快照里，次限月亮在${signName(r.secondary.Moon)}。可以留意自己对「${signStyle[Math.floor(r.secondary.Moon / 30)]}」的感受。`,
          ['y0'],
        ),
      ],
      finding: w.pick
        ? `从 ${w.from} 起的${period}里，选取 ${w.pick.utc_date} 的${label(w.pick.planet)}${aspects[w.pick.aspect]}本命${label(w.pick.target)}，用来观察「${theme(w.pick.target)}」。`
        : period + '内没有找到相位交会，保留这份空白。',
      bridge: '时间给了你一些问题。下一章把它们带回工作、资源、关系和家庭，挑一件值得尝试的小事。',
      why: `按 UTC 日期扫描，优先看本命第 ${topic(s).h} 宫的宫主星${label(k)}。没有相关交会时展示窗口内最早一条。同组行星可反复经过，逐日扫描可能遗漏相切。`,
    };
  }
  function pathsFor(s, t) {
    const chart = s.data.natal,
      f = topic(s);
    const i = titles.indexOf(s.focus),
      order = [0, 1, 2, 3];
    if (i >= 0) order.unshift(...order.splice(i, 1));
    const [first, second] = order;
    const themeCard = (j) => {
      const { h, k, dest, route } = link(chart, themeHouses[j][0]);
      return card(
        h === dest ? titles[j] + '的起点' : titles[j] + '与' + area(dest),
        route + sentence(chart, k) + houseQuestions[h - 1],
        ['p' + j],
        { natal: k },
      );
    };
    const prefix = t.annual ? '生日年把「' + area(t.annual.house) + '」放到眼前。' : '';
    const k = lordOf(chart, f.h);
    const finding =
      link(chart, f.h).route + '可以从「' + area(houseOf(chart, k)) + '」想起一件具体的事。' + f.task;
    return {
      steps: [
        card(
          '把线索放回生活',
          prefix +
            `回到「${f.name}」，第一章的${label(k)}落在第 ${houseOf(chart, k)} 宫。${sentence(chart, k)}`,
          ['p' + first],
          { next: '先看' + titles[first] },
        ),
        themeCard(first),
        themeCard(second),
        card('留一个小行动', f.task, [], { next: '收好这条线索' }),
      ],
      finding,
      bridge: '你可以把认同的部分留下，也可以不同意。翻开最后一章，看看这些片段怎样写成你的书。',
      why: '事业从第十宫开始，财富连到第二、八和十一宫，感情从第七宫开始，家庭从第四宫开始。点击盘上任一主题都可以继续看。',
    };
  }
  function chapters(s, now = new Date()) {
    const t = StudyTools.timeline(s, now);
    return [natal(s), clock(s, t), lots(s, t), memory(s), future(s, now), pathsFor(s, t)];
  }
  function fresh() {
    return {
      months: 3,
      steps: Array(7).fill(0),
      finished: [],
      notes: {},
      ratings: {},
      excluded: [],
      page: 0,
      signoff: '',
      revision: 0,
    };
  }
  function restore(data) {
    const j = fresh();
    if (!data || typeof data !== 'object') return j;
    if ([0, 3, 12].includes(data.months)) j.months = data.months;
    const page = (x) => Number.isInteger(x) && x >= 0 && x < 7;
    const part = (x) => page(x) && x < 6;
    for (let i = 0; i < 7; i++) {
      if (Number.isInteger(data.steps?.[i]) && data.steps[i] >= 0 && data.steps[i] <= 6)
        j.steps[i] = data.steps[i];
      const v = data.notes?.[i];
      if (typeof v === 'string' && v.trim()) j.notes[i] = v.trim().slice(0, 600);
      if (['yes', 'no', 'unsure'].includes(data.ratings?.[i])) j.ratings[i] = data.ratings[i];
    }
    for (const k of ['finished', 'excluded'])
      if (Array.isArray(data[k])) j[k] = [...new Set(data[k].filter(part))];
    if (typeof data.signoff === 'string') j.signoff = data.signoff.slice(0, 1200);
    if (Number.isInteger(data.page) && data.page >= 0 && data.page < 20) j.page = data.page;
    if (Number.isSafeInteger(data.revision) && data.revision >= 0) j.revision = data.revision;
    return j;
  }
  const opinions = { yes: '有共鸣', no: '不像我', unsure: '还不确定' };
  // No text authored by the user, self-rating or past verdict goes to a remote model by default.
  function brief(s, i, includeNotes = false) {
    if (!s.journey) return [];
    const j = s.journey;
    return chapters(s).flatMap((c, n) => {
      if (n > i || (i === 6 && j.excluded.includes(n)) || !s.visited.includes(n)) return [];
      const step = Math.min(j.steps[n], c.steps.length);
      const done = j.finished.includes(n);
      const current = c.steps[step];
      return [
        {
          chapter: n + 1,
          status: done ? '已小结' : '探索中',
          reading:
            n === 3
              ? '先记录经历，再与事先固定的问题对照。'
              : done
                ? c.finding
                : current?.text || c.steps[0].text,
          ...(includeNotes && j.ratings[n] ? { response: opinions[j.ratings[n]] } : {}),
          ...(includeNotes && j.notes[n] ? { note: j.notes[n] } : {}),
        },
      ];
    });
  }
  function transition(s, i, chapter) {
    const rating = s.journey.ratings[i];
    if (rating === 'no')
      return [
        '先把这条解释放在一边。接下来换个角度，看看你这一年在意什么。',
        '生日年的描述和你有距离。下一章从你能用的条件和想做的事分别看。',
        '两条轨迹没有说中你的感受。下一章让你先讲，再看星图怎么说。',
        '不用把往事往问题里套。下一章可以只选一个值得观察的日期。',
        '先放下时间表。回到生活中，什么才是你真正想试的？',
        '这份不同意见会留在你的书里。你也可以自己写下更合适的方向。',
      ][i];
    if (i === 3 && memories(s).some((m) => m.verdict === 'mismatch'))
      return '这段不符合的回忆值得保留。下一章只用日期提出问题，答案留给现实。';
    if (rating === 'yes' && i === 0) return '刚才这条线索有些熟悉。走到现在，这个生日年也会提到同一宫吗？';
    if (rating === 'unsure') return '先把它记作待观察。' + chapter.bridge;
    return chapter.bridge;
  }
  return {
    topics,
    topic,
    transition,
    chapters,
    memories,
    windowOf,
    transitMeaning,
    fresh,
    restore,
    brief,
    opinions,
    link,
    theme,
  };
})();
