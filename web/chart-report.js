'use strict';

// All counts use the same ten bodies and aspect rules as the dial. Descriptions
// below interpret the counts, but are never used to compute or rank a position.
const ChartReport = (() => {
  const elements = ['火', '土', '风', '水'];
  const modes = ['开创', '固定', '变动'];
  const polarity = ['阳性', '阴性'];
  const goal = [
    '亲手做出第一个版本',
    '把成果变成能长期保留的东西',
    '弄懂原理，再把它讲给别人听',
    '给在意的人一个能安心停留的地方',
    '留下一个有个人风格的作品',
    '把一件难办的事整理到别人也能接手',
    '让不同立场的人愿意坐下来谈',
    '看清问题背后真正的动机',
    '亲自试试以前只听说过的生活',
    '把一个长远目标分成做得到的阶段',
    '和一群人试出不同的办法',
    '让说不清的感受有一个出口',
  ];
  const needs = [
    '可以直接说出不满，当场得到回应',
    '有一段不被打乱的日常',
    '能把心里的疑问说出来，听到另一种想法',
    '身边的人记得你的小习惯',
    '付出的心思被人具体地看见',
    '眼下的事有了清楚的次序',
    '双方都愿意解释自己的立场',
    '难以启齿的话也能被对方守住',
    '能暂时走开，换个角度再想',
    '知道谁会兑现承诺，哪些事自己能安排',
    '可以保留自己的空间和不同意见',
    '感受先被听见，不必马上给出理由',
  ];
  const start = [
    '先动手试一次',
    '看看手头的条件能维持多久',
    '四处打听，摸清来龙去脉',
    '先照顾到同伴的感受',
    '主动站出来带头',
    '把遗漏的细节补上',
    '先听双方怎么说',
    '观察谁值得信任',
    '先问还有没有别的路',
    '先算时间和责任',
    '指出一个可以改掉的惯例',
    '顺着当时的气氛回应',
  ];
  const modeInLife = ['把事情开个头', '把一件事持续做下去', '根据变化重新安排先后'];
  const tryElement = [
    '做一次成本很低的小试验',
    '给自己定下具体的时间和完成标准',
    '请一个人用他的话复述你的想法',
    '听完对方的感受再给方案',
  ];
  const examplePlaces = [
    '刚进一个陌生团队',
    '商量自己的时间值多少',
    '给别人解释复杂信息',
    '和家人商量居住安排',
    '公开一件自己做的作品',
    '分配每天重复的工作',
    '和一个人谈清双方的角色',
    '分摊一笔共同支出',
    '为一次进修腾出时间',
    '向别人展示工作成果',
    '决定是否加入一个团队',
    '给自己留出独处时间',
  ];
  // Read the destination through the question that led us there. For example,
  // the seventh can describe a client in one section and a partner in another.
  const contributions = [
    '你亲自作出的一次关键决定',
    '别人愿意反复付费的一项技能',
    '你把复杂信息讲清楚的一次交接',
    '你为团队建立的稳定工作条件',
    '你独立构思并完成的作品',
    '你让一项重复工作少出错的办法',
    '你和客户把分歧谈成明确约定的过程',
    '你替团队理清权限和共同责任的一次安排',
    '你把新学的方法用到现场的经历',
    '你从定目标到承担结果的全过程',
    '你协调不同团队完成的任务',
    '你在问题发生前做的幕后排查',
  ];
  const costs = [
    '必须由你本人在场的时间',
    '维护设备和更新工具的费用',
    '解释需求、沟通和修改的时间',
    '工作占用的居住空间和家庭时间',
    '没有被采用的草稿和试做',
    '日常维护和恢复精力所需的时间',
    '协调双方计划的精力',
    '替别人垫付或共同承担的成本',
    '查资料和学习新技能的投入',
    '交付后仍需承担的责任',
    '维持团队协作的时间',
    '等待、排查和收尾的时间',
  ];
  const affection = [
    '直截了当地说想见你',
    '记住你喜欢的口味',
    '把刚发现的趣事讲给你听',
    '在你疲惫时替你留一份饭',
    '当着朋友的面认真夸你',
    '悄悄解决你嫌麻烦的小事',
    '做决定前先问你的想法',
    '替你守住一段私下的谈话',
    '邀请你一起尝试新鲜事',
    '把答应的事写进日程并兑现',
    '尊重你和大家不一样的选择',
    '听完你的心事再陪你安静一会儿',
  ];
  const together = [
    '亲近以后，你还敢不敢说「今天我想自己去」',
    '共同买一样东西时，谁来提预算',
    '一次误会之后，谁会先问「我刚才听懂你了吗」',
    '两个人回到家，想先聊聊天还是先安静一会儿',
    '约会时，两个人有没有机会轮流安排自己喜欢的事',
    '一趟旅行里，从订票到收拾行李，谁在记着这些琐事',
    '两个人都不肯让步时，会怎样做决定',
    '涉及共同支出时，哪些决定需要先商量',
    '一个人想去外地学习时，另一个人会怎么回应',
    '一方忙到很晚时，双方期待怎样保持联系',
    '朋友临时约你们出门时，两个人能不能做不同选择',
    '一个人需要独处时，能否说清什么时候再聊',
  ];
  const actions = {
    Sun: '把自己的目标说清楚',
    Moon: '确认自己的感受被理解',
    Mercury: '把含糊的信息问清楚',
    Venus: '照顾彼此的喜好',
    Mars: '直接采取行动',
    Jupiter: '试试更大的可能性',
    Saturn: '把责任和期限说具体',
    Uranus: '保留尝试新做法的空间',
    Neptune: '为理想中的做法留点余地',
    Pluto: '弄清谁握有决定权',
  };
  const signOf = (lon) => Math.floor(lon / 30);
  const positions = (c) => namesOfPlanets.map((k) => [k, signOf(c.planets[k].longitude)]);
  const names = (keys) => keys.map(label).join('、');
  const slots = (c, labels) => {
    const groups = labels.map((name) => ({ name, keys: [] }));
    for (const [k, s] of positions(c)) groups[s % labels.length].keys.push(k);
    const rows = groups.map((g) => ({ ...g, n: g.keys.length }));
    const extremes = (fn) => rows.filter((g) => g.n === fn(...rows.map((q) => q.n)));
    return { rows, high: extremes(Math.max), low: extremes(Math.min) };
  };
  const pairName = (x) => label(x.n) + aspects[x.a] + label(x.m);
  const sep = (c, x) => Math.abs(((c.planets[x.n].longitude - c.planets[x.m].longitude + 540) % 360) - 180);
  const angleNote = (c, x) =>
    pairName(x) +
    '，实际夹角 ' +
    sep(c, x).toFixed(2) +
    '°，与 ' +
    x.a +
    '° 相差 ' +
    x.orb.toFixed(2) +
    '°。';
  const comparable = (c, x) => [c.planets[x.n].whole_sign_house, c.planets[x.m].whole_sign_house];
  function patterns(c, pairs) {
    const map = new Map(pairs.map((p) => [[p.n, p.m].sort().join('/'), p.a]));
    const angle = (a, b) => map.get([a, b].sort().join('/'));
    const rows = [];
    const keys = namesOfPlanets;
    for (let i = 0; i < keys.length; i++)
      for (let j = i + 1; j < keys.length; j++)
        for (let k = j + 1; k < keys.length; k++) {
          const bodies = [keys[i], keys[j], keys[k]];
          const opposite = bodies.map((_, n) => angle(bodies[(n + 1) % 3], bodies[(n + 2) % 3]));
          if (opposite.every((a) => a === 120))
            rows.push({ title: '大三角', keys: bodies, explain: '三组相互连接的三分相。' });
          if (opposite.includes(180) && opposite.filter((a) => a === 90).length === 2) {
            const apex = bodies[opposite.indexOf(180)];
            rows.push({
              title: 'T 三角',
              keys: bodies,
              explain: label(apex) + '分别与一组对分相的两端形成四分相。',
            });
          }
        }
    for (let i = 0; i < 12; i++) {
      const keys = positions(c)
        .filter(([, s]) => s === i)
        .map(([k]) => k);
      if (keys.length >= 3)
        rows.push({
          title: signNames[i] + '座集中',
          keys,
          explain: '同一星座有三颗或以上行星。是否合相另按夹角判断。',
        });
    }
    return rows;
  }
  function facts(c) {
    const pairs = aspectList(c);
    const ruler = rulers[signOf(c.asc)];
    const groups = { elements: slots(c, elements), modes: slots(c, modes), polarity: slots(c, polarity) };
    return {
      ...groups,
      ruler,
      pairs,
      patterns: patterns(c, pairs),
      support: pairs.filter((v) => v.a === 60 || v.a === 120),
      friction: pairs.filter((v) => v.a === 90 || v.a === 180),
      same: pairs.filter((v) => v.a === 0),
    };
  }
  function caution(s) {
    const list = [];
    if (!['档案记录', '示例时间'].includes(s.birth.certainty)) list.push('时间来自回忆或估计');
    if (signDistance(s.data.natal.asc) < 1) list.push('上升距换座不足 1°');
    return list.length ? list.join('，') + '。上升、宫位及据此推算的年份请暂作参考。' : '';
  }
  function overview(c) {
    const a = signOf(c.asc),
      u = signOf(c.planets.Sun.longitude),
      m = signOf(c.planets.Moon.longitude);
    const heading = '太阳' + signNames[u] + ' · 月亮' + signNames[m] + ' · 上升' + signNames[a];
    const shared = u === m;
    return {
      heading,
      scene:
        '和别人第一次合作，你可能会' +
        start[a] +
        '。如果能一直做下去，你希望' +
        goal[u] +
        '。' +
        (shared ? '这份动力和你需要的支持有相通之处。' : '等事情忙完，') +
        '让你松一口气的，往往是' +
        needs[m] +
        '。',
      reason:
        '上升' +
        signName(c.asc) +
        '看进入情境时的反应。太阳' +
        signName(c.planets.Sun.longitude) +
        '落第 ' +
        c.planets.Sun.whole_sign_house +
        ' 宫，指向想投入的事。月亮' +
        signName(c.planets.Moon.longitude) +
        '落第 ' +
        c.planets.Moon.whole_sign_house +
        ' 宫，补充你需要怎样的回应。',
      challenge: '如果在熟人面前你会改变做法，最先表现出来的那一面，可能只是适应环境的方式。',
      test: '回想上一次你说“可以”的时候。答应的理由和事后感到满意的理由一样吗？',
    };
  }
  function distribution(f) {
    const list = (rows) => rows.map((v) => v.name).join('、');
    const { high, low } = f.elements;
    const leading = high.map((r) => elements.indexOf(r.name));
    const response = ['先试一次', '先看成本和条件', '先找人讨论', '先留意人的反应'];
    const message = leading.map((i) => response[i]).join('、');
    const m = f.modes.high;
    const counts = high.length === 1 ? list(high) + '象最多' : list(high) + '并列最多';
    const thin = low.map((r) => r.name).join('、') + '象' + (low.length > 1 ? '并列' : '') + '最少';
    return {
      title: counts + ' · ' + high[0].n + '/10',
      insight:
        '碰到新问题时，' +
        message +
        (high.length > 1 ? '，这几种起点都值得对照。' : '可能是比较熟悉的起点。') +
        '再看做事的节奏，可以观察自己是否更习惯' +
        m.map((v) => modeInLife[modes.indexOf(v.name)]).join('或') +
        '。',
      detail:
        counts +
        '，' +
        (high.length > 1 ? '各' : '') +
        high[0].n +
        ' 颗。' +
        thin +
        '，' +
        (low.length > 1 ? '各' : '') +
        low[0].n +
        ' 颗。' +
        '按开创、固定、变动统计为 ' +
        f.modes.rows.map((r) => r.n).join(' / ') +
        '，阳性与阴性为 ' +
        f.polarity.rows.map((v) => v.n).join(' / ') +
        '。仅统计十星，每颗等权。',
      counter: '落点少的元素也可能包含太阳或月亮。数量不能衡量能力，也不能判断内向或外向。',
      task:
        '下次卡住时，换一个步骤试试。' +
        low.map((v) => tryElement[elements.indexOf(v.name)]).join('，或') +
        '。',
    };
  }
  function aspectStory(c, x) {
    const [h1, h2] = comparable(c, x);
    const scene =
      h1 === h2
        ? '在「' + houseThemes[h1 - 1] + '」里'
        : '在「' + houseThemes[h1 - 1] + '」与「' + houseThemes[h2 - 1] + '」之间';
    const wording = {
      0: [
        '这两件事可能同时冒出来',
        '同一天发生的两种反应，也可能来自不同的需要。',
        '各给这两个需要留一句话，再看看先回应哪一个。',
      ],
      60: [
        '前一件事可能给后一件事创造机会',
        '有条件配合，也需要有人主动开口。',
        '挑一个小任务，把两件事安排在同一轮尝试里。',
      ],
      90: [
        '同时做到这两点，常要先排次序',
        '也可能只是那一次的期限太紧。',
        '先列出今天必须决定的部分，给其余部分约个复盘时间。',
      ],
      120: [
        '其中一个动作可能自然地带出另一个',
        '太顺手的事有时会让人跳过检查。',
        '把上次顺利完成的过程讲给别人听，找出能重复的一步。',
      ],
      180: [
        '两种需要可能轮流占据注意力',
        '各自的优先级会随场合改变。',
        '把两个目标放在同一张纸上，分别写出一个不能让步的条件。',
      ],
    }[x.a];
    return {
      title: pairName(x),
      insight: scene + '，你可能既想' + actions[x.n] + '，也想' + actions[x.m] + '。' + wording[0] + '。',
      detail:
        angleNote(c, x) +
        '对应的场景可以是' +
        [...new Set([h1, h2])].map((h) => examplePlaces[h - 1]).join('和') +
        '。',
      counter: wording[1],
      task: wording[2],
    };
  }
  // One card = one question, a checkable basis, an alternative and a small experiment.
  function chapters(s, p, topicCard) {
    const c = s.data.natal,
      f = facts(c),
      core = overview(c),
      d = distribution(f),
      ps = c.planets;
    const ref = (k) => [
      k,
      label(k) + ' · ' + signName(ps[k].longitude) + ' · ' + ps[k].whole_sign_house + ' 宫',
    ];
    const house = (h) => ['h' + h, '第 ' + h + ' 宫 · ' + houseThemes[h - 1]];
    function item(key, title, insight, detail, refs, counter, task, extra = {}) {
      const unique = refs.filter(([k], i) => i === refs.findIndex(([j]) => k === j));
      return {
        key,
        title,
        insight,
        detail,
        anchor: unique[0]?.[0],
        evidence: unique.map((v) => v[1]),
        anchors: unique.map((v) => v[0]),
        counter,
        task,
        ...extra,
      };
    }
    const cards = [
      {
        ...topicCard,
        key: 'topic',
        counter: '如果这个场景并不熟悉，先保留分歧。环境、分工和实际机会也会改变表现。',
        task: Journey.topic(s).task,
      },
      item(
        'core',
        '你怎样开始，又为什么留下',
        core.scene,
        core.reason,
        [ref('Sun'), ref('Moon'), ['h1', '上升 · ' + pos(c.asc)]],
        core.challenge,
        core.test,
      ),
    ];
    function addPair(key, title, x) {
      if (!x) return;
      const a = aspectStory(c, x);
      cards.push(
        item(key, title + ' · ' + a.title, a.insight, a.detail, [ref(x.n), ref(x.m)], a.counter, a.task, {
          pair: x.n + '-' + x.m,
        }),
      );
    }
    const nearest = f.pairs[0];
    addPair('nearest', '十星间最接近精确角度', nearest);
    const bodies = f.elements.high.map((v) => v.keys[0]).filter(Boolean);
    cards.push(
      item('balance', d.title, d.insight, d.detail, bodies.map(ref), d.counter, d.task, {
        distribution: true,
      }),
    );
    // A geometric minimum is not a personality ranking. Prefer a personal planet
    // for the next two lenses, never repeat the same aspect as a second finding.
    const personal = (x) =>
      [x.n, x.m].some((k) => ['Sun', 'Moon', 'Mercury', 'Venus', 'Mars', p.k].includes(k));
    const another = (xs) => xs.find((x) => x !== nearest && personal(x)) || xs.find((x) => x !== nearest);
    addPair('strength', '一项可复用的长处', another(f.support));
    addPair('tension', '可能反复遇到的取舍', another(f.friction));
    const ruler = ps[f.ruler];
    cards.push(
      item(
        'ruler',
        '初见之后，习惯把力气放在哪里',
        '从上升' +
          signName(c.asc) +
          '的守护星' +
          label(f.ruler) +
          '看，进入新环境后，你可能很快关注「' +
          houseThemes[ruler.whole_sign_house - 1] +
          '」。' +
          PlacementGuide.read(ruler.whole_sign_house, f.ruler).summary,
        '这里用传统守护星连接第一宫与第 ' +
          ruler.whole_sign_house +
          ' 宫。' +
          PlacementGuide.read(ruler.whole_sign_house, f.ruler).detail,
        [house(1), ref(f.ruler)],
        caution(s) || '初见时采取的策略，未必也是熟悉以后的偏好。',
        '比较上次第一次见面和第三次见面，你主动提起的话题变了没有？',
      ),
    );
    const h = (k) => ps[k].whole_sign_house;
    cards.push(
      item(
        'daily',
        '日常里，想清楚和动手的节奏',
        '要开始一件新任务，你可能先用' +
          signName(ps.Mercury.longitude) +
          '水星的方式' +
          signStyle[signOf(ps.Mercury.longitude)] +
          '。真正去做时，火星更倾向于' +
          signStyle[signOf(ps.Mars.longitude)] +
          '。',
        PlacementGuide.read(h('Mercury'), 'Mercury').summary +
          PlacementGuide.read(h('Mars'), 'Mars').summary,
        [ref('Mercury'), ref('Mars')],
        '流程很固定的工作里，团队要求可能比个人习惯更影响节奏。',
        '选一件最近拖延的事，分清还缺一条信息，还是只差一次五分钟的尝试。',
      ),
    );
    const love = Insights.lens(s, 7),
      career = Insights.lens(s, 10),
      resources = Insights.lens(s, 2);
    cards.push(
      item(
        'relationship',
        '喜欢的方式，和一起相处的方式',
        '有人' +
          affection[signOf(ps.Venus.longitude)] +
          '，你会觉得被在意吗？' +
          '再想想相处久了，' +
          together[love.dest - 1] +
          '？',
        '金星在' +
          signName(ps.Venus.longitude) +
          '，这里用它描述你容易留意到的好意。' +
          '第七宫看双方怎样配合。' +
          love.route +
          love.interpretation,
        [ref('Venus'), house(7), ref(love.k)],
        '你欣赏的特质，有时和一起生活时看重的条件不同。',
        '想一次舒服的相处。让你放松的是对方表达喜欢的方式，还是两个人分担了事情？',
      ),
    );
    cards.push(
      item(
        'work',
        '被看见的成果，容易漏算的投入',
        '写一份作品集时，你可以试着讲讲' +
          contributions[career.dest - 1] +
          '。' +
          '如果下次还要做，别漏算' +
          costs[resources.dest - 1] +
          '。',
        '第十宫看别人如何认识你的工作。' +
          career.route +
          '第二宫看你能调动的资源。' +
          resources.route +
          (career.dest === resources.dest
            ? '两条线索落在同一宫。让人认可你的那部分工作，也值得单独算清投入。'
            : '') +
          '再从天顶' +
          signName(c.mc) +
          '想一想，这项成果有没有帮你' +
          goal[signOf(c.mc)] +
          '？',
        [house(10), ref(career.k), house(2), ref(resources.k), ['z' + signOf(c.mc), '天顶 · ' + pos(c.mc)]],
        '一件事让你有成就感，不代表现实中已有付费需求。还要看具体的工作条件和反馈。',
        '从上次得到认可的成果里，圈出别人能够说清、下次也需要的一项贡献。',
      ),
    );
    if (c.nodes?.north && c.nodes?.south) {
      const n = c.nodes.north,
        o = c.nodes.south;
      cards.push(
        item(
          'growth',
          '从习惯的角色，走向一次新尝试',
          '如果你在「' +
            houseThemes[o.whole_sign_house - 1] +
            '」里已有熟悉的办法，可以把一小部分注意力转向「' +
            houseThemes[n.whole_sign_house - 1] +
            '」。',
          '这里把南交点看作熟悉的反应，把北交点当作可以练习的方向。土星带来另一个问题。' +
            PlacementGuide.read(h('Saturn'), 'Saturn').summary,
          [
            ['h' + o.whole_sign_house, '南交点 · ' + pos(o.longitude)],
            ['h' + n.whole_sign_house, '北交点 · ' + pos(n.longitude)],
            ref('Saturn'),
          ],
          '两端来自同一条轴线，互为对面。它们不能独立证明一种人生任务。',
          '下次遇到「' +
            examplePlaces[n.whole_sign_house - 1] +
            '」的情形，换一种做法，观察自己是否更自在。',
        ),
      );
    }
    const themes = { 事业: 0, 财富: 1, 感情: 2, 家庭: 3 };
    const topic = cards[0];
    topic.depth =
      themes[s.focus] === undefined
        ? [...ReadingDepth.houseInfo(c, p.h), ReadingDepth.timeLord(c, p.k)]
        : ReadingDepth.theme(c, themes[s.focus]).slice(0, 6);
    for (const card of cards.slice(1)) {
      if (card.pair) {
        const pair = f.pairs.find((x) => x.n + '-' + x.m === card.pair);
        if (pair) card.depth = [ReadingDepth.aspect(c, pair)];
      } else if (card.key === 'core')
        card.depth = [...ReadingDepth.profile(c), ...ReadingDepth.structure(c)];
      else if (card.key === 'ruler') card.depth = ReadingDepth.planet(c, f.ruler, { links: false });
      else if (card.key === 'daily')
        card.depth = ['Mercury', 'Mars'].flatMap((k) =>
          ReadingDepth.planet(c, k, { links: false }).slice(0, 2),
        );
      else if (card.key === 'relationship') card.depth = ReadingDepth.theme(c, 2);
      else if (card.key === 'work') card.depth = ReadingDepth.theme(c, 0);
      else if (card.key === 'growth') card.depth = ReadingDepth.nodes(c);
      else if (card.key === 'balance')
        card.depth = [
          ReadingDepth.section(
            '三个统计维度',
            '元素说的是传统归类的表达倾向：火偏主动，土偏落实，风偏交流，水偏感受。模式区分开创、维持、调整。阴阳是星座的传统分类，与性别、能力和好坏无关。',
          ),
          ReadingDepth.section(
            '哪些结构值得核对',
            f.patterns.length
              ? f.patterns.map((x) => x.title + '（' + names(x.keys) + '）：' + x.explain).join('；')
              : '按当前容许度未检出大三角、T 三角或同座三颗以上行星的结构。还可以继续阅读实际存在的两星相位。',
          ),
        ];
    }
    return cards;
  }
  function responseKey(s, card) {
    // Only the theme and its selected personal aspects depend on the chosen path.
    return ['topic', 'strength', 'tension'].includes(card.key)
      ? card.key + ':' + Object.keys(Journey.topics).indexOf(s.focus)
      : card.key;
  }
  function responses(s, cards) {
    return cards.flatMap((card) => {
      const value = s.journey.reactions?.[responseKey(s, card)];
      return value
        ? [{ title: card.title, interpretation: card.insight, response: Journey.opinions[value] }]
        : [];
    });
  }
  return {
    responseKey,
    responses,
    overview,
    facts,
    caution,
    distribution,
    aspectStory,
    angleNote,
    chapters,
    names,
    goal,
    needs,
  };
})();
