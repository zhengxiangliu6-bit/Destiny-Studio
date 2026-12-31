'use strict';

// Each theme reads a different question through the actual destination of its house ruler.
// Keep these examples separate from the astronomical record. They never contribute events.
const Insights = (() => {
  const work = [
    '你可能更享受亲自定方向、为结果署名的工作。接下一项任务时，先谈清自己能做哪些决定。',
    '职业满足感可能来自一项能被清楚定价的本领。可以用同一个项目，对照别人愿意为什么付费、你实际投入了多少时间。',
    '把复杂的事讲清楚，可能就是你的工作成果。交接记录、操作手册或技术演示，都能让这种能力被看见。',
    '工作能否长久，可能和你怎样安排生活空间有关。同一份工作，通勤、轮班和能否安静休息都值得一起比较。',
    '你可能在做出一件有个人风格的作品时更投入。与其只写自己参与过什么，可以展示一次从草稿到成品的选择。',
    '你可能擅长把反复出现的小问题变成稳定的流程。记录一次排查前后的差别，容易让日常贡献更清楚。',
    '你的专业能力可能在和具体的人一起解决问题时最容易被看见。比如把客户一句模糊的要求，变成双方都认可的交付标准。',
    '处理别人交给你的资源，可能比单独完成任务更考验你。共同预算、权限交接和责任边界都值得提前说清。',
    '持续学习和职业发展可能连在一起。把刚学会的方法用在一次真实项目里，再看你更喜欢研究、教学还是应用。',
    '你可能很看重自己对结果的决定权。比较两个岗位时，留意谁能定目标、谁承担责任，以及两者是否相配。',
    '你可能在有共同目标的团队里得到更多发挥空间。一次跨部门协作，比岗位名称更能说明你能让哪些人一起做成事。',
    '你可能做了不少外人看不见的工作。把一次提前发现问题的经过写下来，能让幕后贡献也有可讨论的证据。',
  ];
  const money = [
    '谈报酬时，你怎样介绍自己的本领可能很关键。把做过的事、解决的问题和最终成果写成三句话。',
    '稳定感可能来自知道自己手里有哪些资源。分别列出可支配的时间、熟练的技能和已有工具，看看哪项一直被低估。',
    '你可能把整理信息、解释或沟通当成顺手帮忙。回看一次委托，算上澄清需求和修改的时间，才看得见完整工作量。',
    '个人资源可能常和家里的安排交织。把自己的固定开销、共同支出和自愿承担的部分分开记录，会更容易谈边界。',
    '创作的快乐和作品的定价是两个问题。试着给一次创作记下材料、时间和修改次数，看看哪些付出容易被忽略。',
    '收入感受可能和每天付出的精力紧密相连。比较两份工作时，把准备、通勤和下班后需要恢复的时间也算进去。',
    '资源议题可能在协商中最具体。遇到合作，先把交付范围、修改次数和结算时间写清楚，避免双方理解不同。',
    '自己的钱和共同责任容易被放在同一本账里。把个人可用部分和代管、共担的部分单列，更容易看清边界。',
    '长期学习可能占用不少时间与资源。回顾上一次课程，分清你真正用到的技能和仅仅得到的证书。',
    '你可能习惯用职位衡量自己的价值。对照一次实际交付，看看承担的责任、付出的时间和得到的认可是否相称。',
    '别人如何知道你能解决什么问题，可能影响你感受到的机会。回想一次转介绍，找出对方真正认可的能力。',
    '容易漏算的可能是那些没有单独列出的成本。复盘一个项目时，把等待、返工和收尾也记进去。',
  ];
  const bonds = [
    '亲近别人时，能不能保留自己的做法，可能影响你的舒适感。试着在商量行程时，先说一个自己的真实偏好。',
    '被重视的感觉可能来自对方怎样安排时间和资源。一起讨论一次日常开销，能看出你们各自如何表达在意。',
    '你可能更在意平日里能不能把话说完。一次误会后，先复述对方的意思，再说自己的需要。',
    '一段关系里的安全感可能落实在日常起居中。回家后想独处一会儿还是先聊一天的事，两个人的习惯值得明说。',
    '共享乐趣可能让你感到靠近。回看一次相处轻松的约会，留意两个人当时是否都能自由表达喜好。',
    '关系的温度可能藏在琐事里。比起笼统地说彼此照顾，更具体的是谁记得采购、安排时间和收尾。',
    '你可能特别在意两个人能否平等协商。发生分歧时，留意是轮流作决定，还是总有一方在让步。',
    '信任可能体现在能否谈那些不太好开口的事。保留私人空间、共同承担责任和事前征求同意，都属于亲密的一部分。',
    '你可能喜欢从伴侣身上看到不同的生活方式。一起讨论一次远行或进修计划，能看出各自想怎样成长。',
    '相处方式可能会受到双方工作节奏的影响。提前谈清忙碌时怎样联系，比临时猜测对方的态度更有用。',
    '朋友般的默契可能对你很重要。共同目标会拉近距离，也要给两个人留一点没有任务的相处时间。',
    '你可能需要安静下来才知道自己有什么感受。先说明需要多久独处、何时再谈，可以让对方少一点猜测。',
  ];
  const roots = [
    '归属感可能和能否按自己的方式生活有关。试着区分家人的习惯和自己真正想延续的习惯。',
    '家带来的踏实感可能和手上能自由支配的资源相连。共同开销中哪些由大家决定，哪些属于个人，可以分开谈。',
    '熟悉感可能来自日常交流。回想一次让你安心的电话，留意对方说了什么、又给你留下了多少表达空间。',
    '你可能很在意有一块能自己安排的地方。想想搬到新住处后，你最先整理的是哪个角落。',
    '归属感也可能来自一起玩、一起做东西的时刻。挑一件小时候喜欢的活动，看看现在还愿不愿意保留。',
    '家里的安稳可能需要很多重复劳动。把谁在记事、准备和收尾说清楚，比一句互相体谅更具体。',
    '家的样子可能在一次次协商里形成。共同生活时，作息、访客和独处时间都值得事先讨论。',
    '家庭与共同责任可能连得很紧。先分清愿意帮忙、长期承诺和需要大家一起决定的事情。',
    '离开熟悉的地方可能让你重新认识家。回想一次外出求学或旅行，哪种习惯依旧让你感到安定？',
    '工作上的选择可能总会牵动住在哪里、怎样照顾家人。把职业期待和日常生活分别写下来，较容易看到取舍。',
    '归属感也可能来自一起生活过的朋友或伙伴。留意哪些关系能让你自在地求助，也愿意提供支持。',
    '安静独处可能是你在家恢复精力的重要方式。试着给自己留一小段无需回应任何人的时间。',
  ];
  const scenes = [
    '刚到一个陌生团队时谁先开口',
    '时间和技能怎样定价',
    '怎么把复杂信息讲明白',
    '回到住处怎样放松',
    '什么时候能自由创作',
    '谁把日常流程整理好',
    '两个人如何约定分工',
    '共同的开销和责任归谁',
    '一次学习怎样改变原有看法',
    '哪些成果能代表自己的工作',
    '怎样和一群人达成共同目标',
    '独处时如何恢复精力',
  ];
  const verbs = {
    Sun: '明确自己想要的结果',
    Moon: '察觉人和环境带来的感受',
    Mercury: '先把信息和条件问清楚',
    Venus: '找到自己喜欢、彼此也能接受的方式',
    Mars: '付诸行动并守住界限',
    Jupiter: '看到更大的可能性',
    Saturn: '把承诺落实成长期能承担的安排',
    Uranus: '打破已经不合用的惯例',
    Neptune: '想象一种更理想的状态',
    Pluto: '重新分配时间、精力和决定权',
    MC: '选择希望被看见的成果',
    ASC: '决定如何迈出第一步',
    'North Node': '尝试陌生的方向',
    'South Node': '重新使用熟悉的经验',
  };
  const action = (key) => verbs[key] || '观察当下的选择';
  function relationship(pair) {
    const x = action(pair.n),
      y = action(pair.m);
    const joint = {
      0: '两种需要容易同时出现。试着把它们分别说清，才知道当下在回应哪一种。',
      60: '两者有配合的余地，尤其在你有意识地把它们安排在同一件事里时。',
      90: '两种需要有时会争抢先后。先区分当下最急的事和更重要的事，再决定次序。',
      120: '两者可能配合得很自然。习以为常的做法，也可能是你有能力教给别人的经验。',
      180: '两边的需要可能轮流占上风。做一次重要选择时，分别写下两边希望保留的条件。',
    }[pair.a];
    return label(pair.n) + '让你留意如何' + x + '，' + label(pair.m) + '则关系到如何' + y + '。' + joint;
  }
  const row = (title, insight, detail, refs = [], question = '') => ({
    title,
    insight,
    detail,
    question,
    anchor: refs[0]?.[0] || '',
    anchors: refs.map((r) => r[0]),
    evidence: refs.map((r) => r[1]),
  });
  const houseRef = (h) => ['h' + h, '第 ' + h + ' 宫 · ' + houseThemes[h - 1]];
  const planetRef = (c, k) => [
    k,
    label(k) + ' · ' + signName(c.planets[k].longitude) + ' · ' + c.planets[k].whole_sign_house + ' 宫',
  ];
  function lens(s, h = Journey.topic(s).h) {
    const c = s.data.natal,
      path = Journey.link(c, h),
      { dest, k } = path;
    const source = { 10: work, 2: money, 7: bonds, 4: roots }[h];
    let example = source ? source[dest - 1] : PlacementGuide.read(dest, k).detail;
    if (h === 4 && s.focus === '回顾')
      example = '回想一段熟悉的生活，先看' + scenes[dest - 1] + '。' + example;
    if (h === 1 && s.focus === '自我')
      example =
        '可以从一个小场景认识自己，比如' + scenes[dest - 1] + '。' + PlacementGuide.read(dest, k).summary;
    const sign = Math.floor(c.planets[k].longitude / 30);
    const interpretation =
      label(k) + '在' + signNames[sign] + '座，做法上可以留意自己怎样' + signStyle[sign] + '。';
    return { ...path, example, interpretation };
  }
  function portrait(s, p) {
    const c = s.data.natal,
      area = SkyGeometry.house(c, p.h);
    const focus = Journey.topic(s),
      first = area.planets.find(([k]) => k !== p.k)?.[0] || area.planets[0]?.[0];
    const loc = first
      ? label(first) + '在第 ' + p.h + ' 宫。' + PlacementGuide.read(p.h, first).summary
      : '第 ' + p.h + ' 宫没有十颗主要星体落入。空宫也有守护星，仍然可以读出它与其他生活领域的联系。';
    const facts = [houseRef(p.h), planetRef(c, p.k)];
    if (first && first !== p.k) facts.push(planetRef(c, first));
    const topic = row(focus.name + ' · 从哪里看起', p.example, loc + p.route + p.interpretation, facts);
    return ChartReport.chapters(s, p, topic);
  }
  function yearNote(window) {
    if (!window || window.coverage === 'none') return '这个生日年在行运扫描范围之外，仍可单独阅读年主星。';
    const limit = window.coverage === 'partial' ? '扫描仅覆盖这个生日年的部分日期。' : '';
    const first = window.groups[0];
    if (!first) return limit + '已扫描时段内未检出所选相位。';
    return (
      limit +
      '共 ' +
      window.groups.length +
      ' 组。' +
      (first.target === window.lord
        ? '先看涉及年主星的一组。'
        : '先看涉及日月或轴点的相位，再按日期排列。') +
      label(first.planet) +
      aspects[first.aspect] +
      '本命' +
      label(first.target) +
      '，出生地日期 ' +
      first.dates.join('、') +
      '。' +
      (first.dates.length > 1 ? '同组重复经过只计一次。' : '')
    );
  }
  function periods(s, t) {
    const c = s.data.natal,
      r = t.annual,
      major = s.data.cycles.firdaria[t.index],
      minor = t.minor;
    const anchor = major ? 'f' + t.index : '';
    const result = [];
    if (r) {
      const dest = c.planets[r.lord].whole_sign_house;
      const interval = date(r.start) + ' 至 ' + date(r.end);
      result.push(
        row(
          '这个生日年的重点',
          r.age +
            ' 岁的第 ' +
            r.house +
            ' 宫年关注「' +
            houseThemes[r.house - 1] +
            '」。年主星' +
            label(r.lord) +
            '落在本命第 ' +
            dest +
            ' 宫。' +
            PlacementGuide.read(dest, r.lord).summary,
          '从 ' +
            interval +
            '，可以拿一个具体场景来对照，比如' +
            scenes[dest - 1] +
            '。' +
            PlacementGuide.read(dest, r.lord).detail,
          [
            [anchor, interval],
            [anchor, '第 ' + r.house + ' 宫 · ' + label(r.lord) + '年'],
          ],
        ),
      );
      result.at(-1).depth = [
        ReadingDepth.section(
          '年度小限所强调的生活领域',
          ReadingDepth.house(r.house)[0] + ReadingDepth.house(r.house)[1],
        ),
        ReadingDepth.timeLord(c, r.lord),
      ];
      const topic = Journey.topic(s);
      const topicLord = Journey.link(c, topic.h);
      const compare =
        topicLord.dest === dest
          ? '第一章的' +
            label(topicLord.k) +
            '和年主星' +
            label(r.lord) +
            '都指向第 ' +
            dest +
            ' 宫。同一件事可以从长期需要和今年的选择两个角度理解。'
          : '第一章从「' +
            topic.name +
            '」追到第 ' +
            topicLord.dest +
            ' 宫，年主星则落在第 ' +
            dest +
            ' 宫。可以对照两件事，' +
            scenes[topicLord.dest - 1] +
            '，以及' +
            scenes[dest - 1] +
            '。';
      const test =
        {
          事业: '挑一个近期的工作机会，分别记下能交付什么、对方能提供什么条件。两个答案里，哪一个影响了你最后的决定？',
          财富: '翻看最近一次让你觉得值得的支出。你看重的是买到的东西，还是它替你省下的时间？',
          感情: '回想最近一次临时改计划。你开口时更希望对方理解感受，还是一起想办法？',
          家庭: '回想一件家人都在意的小事。谁来做、谁来决定、谁能休息，这三件事是怎样分配的？',
        }[s.focus] || topic.task;
      result.push(
        row('接回「' + topic.name + '」', compare, test, [[anchor, '年主星 · ' + label(r.lord)]]),
      );
      result.at(-1).depth = [
        ReadingDepth.section('本命主题', ReadingDepth.lordText(c, topic.h)),
        ReadingDepth.section('此年回到什么地方', ReadingDepth.lordText(c, r.house)),
      ];
      const window = StudyTools.birthdayWindow(s, r.age);
      if (window?.groups.length) {
        const event = window.groups[0];
        result.push(
          row(
            '同一个生日年，慢行星在触及什么',
            yearNote(window),
            crossing(event) + ' 相位是角度关系，无法据此确定事件或评价这一年的好坏。',
            [[anchor, '第 ' + r.house + ' 宫年 · ' + label(r.lord)]],
          ),
        );
      }
      if (window?.groups.length) result.at(-1).depth = ReadingDepth.transit(c, window.groups[0]);
    }
    if (major) {
      const until = minor?.end || major.end;
      const link = minor
        ? '这段副限用' + label(minor.lord) + '的角度来看，侧重' + action(minor.lord) + '。'
        : '这段交点主限没有细分副限。';
      const same =
        minor?.lord === r?.lord && r
          ? '副限和年主星相同，可以把两条线索合起来读一次，不能把它们当成两次独立验证。'
          : '主限看长期关注的事，生日年与副限提供更短的观察范围。';
      result.push(
        row(
          '长期方向和近期变化',
          label(major.lord) + '主限侧重' + action(major.lord) + '。' + link,
          '本段从 ' + date(minor?.start || major.start) + ' 持续至 ' + date(until) + '。' + same,
          [
            [anchor, label(major.lord) + '主限 · ' + date(major.start) + ' 起'],
            ...(minor ? [[anchor, label(minor.lord) + '副限']] : []),
          ],
        ),
      );
      result.at(-1).depth = [
        ReadingDepth.timeLord(c, major.lord),
        ...(minor && minor.lord !== major.lord ? [ReadingDepth.timeLord(c, minor.lord)] : []),
      ];
    }
    return result.length
      ? result
      : [
          row(
            '时间范围',
            '当前资料没有覆盖这个生日年。',
            '时间轮只画出已有的周期。切换参考年份时，检查出生地时区和生日边界。',
          ),
        ];
  }
  function tracks(s, t) {
    const c = s.data.natal;
    const info = zodiacKeys.map((key, i) => {
      const index = t.lotIndices[i],
        unit = s.data.cycles.zr_l1[key][index];
      if (!unit) return null;
      const sub = s.data.cycles.zr_l2[key].find(
        (u) => u.parent === unit.sign && StudyTools.at([u], t.time) === 0,
      );
      const h = SkyGeometry.wrap(zodiac.indexOf(unit.sign) - Math.floor(c.asc / 30), 12) + 1;
      const id = 'l' + i + '-' + index;
      const name = lotNames[i] + ' · ' + signName(unit.sign) + ' · 第 ' + h + ' 宫';
      return {
        h,
        tag: [id, name],
        card: {
          ...row(
            name,
            (i ? '主动选择的部分，可以从' : '已经具备的条件，可以从') +
              '「' +
              houseThemes[h - 1] +
              '」看起。' +
              PlacementGuide.house(h).example,
            '这段主周期从 ' +
              date(unit.start) +
              ' 到 ' +
              date(unit.end) +
              '。' +
              (sub
                ? '其中 ' +
                  date(sub.start) +
                  ' 至 ' +
                  date(sub.end) +
                  ' 的小周期在' +
                  signName(sub.sign) +
                  '，可以观察自己如何' +
                  signStyle[zodiac.indexOf(sub.sign)] +
                  '。'
                : ''),
            [[id, name]],
          ),
          depth: [
            ReadingDepth.section(
              i ? '精神点：意志的象征' : '福点：生活条件的象征',
              (i
                ? '精神点用于讨论意图、决定与主动追求。'
                : '福点用于讨论身体经验、生活条件与可用的资源。') +
                ' 本段可结合' +
                ReadingDepth.house(h)[2] +
                '。黄道释放把希腊化时期的星座周期系统应用于这两个黄经点；不能预测具体事件。',
            ),
            ReadingDepth.section('此阶段星座的守护星', ReadingDepth.lordText(c, h)),
            ...(sub ? [ReadingDepth.timeLord(c, rulers[zodiac.indexOf(sub.sign)])] : []),
          ],
        },
      };
    });
    const [a, b] = info;
    if (!a || !b)
      return [
        row(
          '回到两条轨迹的起点',
          '福点起于' + signName(c.fortune) + '，精神点起于' + signName(c.spirit) + '。',
          '参考日超出了至少一条主周期的展示范围，不能对照当时的两条轨迹。',
          [
            ['l0-0', '福点'],
            ['l1-0', '精神点'],
          ],
        ),
      ];
    const equal = a.h === b.h;
    const result = equal
      ? '两条轨迹此刻都指向「' +
        houseThemes[a.h - 1] +
        '」。可以把同一件事分开看，哪些条件本来就有，哪些改变出自自己的选择。'
      : '这一阶段，福点指向「' +
        houseThemes[a.h - 1] +
        '」，精神点指向「' +
        houseThemes[b.h - 1] +
        '」。前者可以盘点现成条件，后者可以挑一个自己能推动的变化。';
    return [
      row(
        '两条轨迹放在一起',
        result,
        (StudyTools.sharedLotSign(c)
          ? '两点从同一星座起步，所以时间表重合。'
          : '福点和精神点的起点分别是' + signName(c.fortune) + '和' + signName(c.spirit) + '。') +
          (equal
            ? '以「' + scenes[a.h - 1] + '」为例。先列出现有条件，再选出一件自己可以改变的事。'
            : '例如，先观察' + scenes[a.h - 1] + '，再看' + scenes[b.h - 1] + '。'),
        [a.tag, b.tag],
      ),
      a.card,
      b.card,
    ];
  }
  function past(s) {
    const records = Journey.memories(s),
      list = s.data.hypotheses,
      seen = records.filter((x) => x.seen);
    if (!seen.length)
      return [
        row(
          '先保留自己的记忆',
          list.length
            ? '本盘选出 ' +
                list.length +
                ' 个年份，从 ' +
                list[0].period +
                ' 年到 ' +
                list.at(-1).period +
                ' 年。先写一件事和大致月份，揭示以后才会出现对应的星象和问题。'
            : '没有满足回顾条件的年份。这一页可以留白。',
          '例如记得九月入学，但记不清具体哪天，就只写到九月。只记得年份时，不能当作月份也相符。',
          list.length ? [['m0', list[0].period + ' 年']] : [],
        ),
      ];
    const count = (k) => seen.filter((v) => v.verdict === k).length;
    const checks = seen.map((m) => {
      const item = list[Number(m.id.slice(1))],
        e = item.event;
      const note = {
        mismatch: '保留原来的反例。换一个更宽泛的解释会改变当时的问题。',
        concrete: '你认为时间和事件均符合。要了解当时为什么发生这件事，仍需看现实条件。',
        broad: '有部分相似之处，月份或细节尚不够具体。',
        mixed: '保留相符和有出入的两个部分，不将其合并为命中。',
        unknown: '信息不足，保持未知。',
      }[m.verdict];
      return row(m.year + ' 年 · ' + m.answer, item.claim, note + ' 也可以考虑' + item.alternative + '。', [
        [m.id, e.utc_date + ' · ' + label(e.planet) + aspects[e.aspect] + label(e.target)],
      ]);
    });
    return [
      row(
        '你怎样看这些往事',
        '已揭示 ' +
          seen.length +
          ' 年。具体符合 ' +
          count('concrete') +
          '，部分符合 ' +
          count('broad') +
          '，有出入 ' +
          count('mixed') +
          '，不符合 ' +
          count('mismatch') +
          '，无法判断 ' +
          count('unknown') +
          '。',
        '这些数字只描述你留下的判断。没有揭示的年份未计入，样本也不能用来衡量预测能力。',
        checks.slice(-2).map((x) => [x.anchor, x.title]),
      ),
      ...checks,
    ];
  }
  function crossing(x) {
    if (!x) return '所选时间内没有扫描到交会，暂时无法据此提出新的时间线索。';
    const a = action(x.planet),
      b = action(x.target);
    if (x.planet === x.target)
      return (
        '同一颗星回到与本命位置形成' +
        aspects[x.aspect] +
        '的角度。可以对照前后两次处理类似事情的方式，看看自己怎样' +
        b +
        '。'
      );
    if (x.aspect === 0)
      return (
        '同一件事里，你可能既想' + a + '，也想' + b + '。把两个需要同时写进计划，看看它们是否可以共存。'
      );
    if (x.aspect === 90)
      return (
        '当你想' + a + '，同时又需要' + b + '时，容易出现取舍。可以先说清哪些条件能调整，哪些暂时动不了。'
      );
    return '一边想' + a + '，另一边要' + b + '。可以分别列出两边各自需要的支持，再比较现实里哪一步能先做。';
  }
  function horizon(s, w) {
    const span = s.journey?.months ?? 3;
    const period = span === 3 ? '三个月' : span === 12 ? '一年' : '余下研究期';
    const groups = StudyTools.transitGroups(w.rows),
      e = w.pick;
    const stamp = w.from + ' 起的' + period;
    if (!e)
      return [
        row(
          '这段时间的记录',
          stamp + '内没有找到所选行运相位。',
          '此处只扫描特定行星与合相、四分、对分角度。没有记录不代表生活中没有变化。',
          [[w.id, '查看起始年份']],
        ),
      ];
    const repeats = groups.find(
      (g) => g.planet === e.planet && g.target === e.target && g.aspect === e.aspect,
    );
    const title = label(e.planet) + aspects[e.aspect] + '本命' + label(e.target);
    const personal = Journey.link(s.data.natal, Journey.topic(s).h).k;
    const choice =
      e.target === personal
        ? '这次经过触及你所选主题的宫主星。'
        : '窗口内没有触及所选宫主星的相位，按时间先读第一组。';
    const rows = [
      row(
        '把日期放回生活',
        stamp + '内有 ' + groups.length + ' 组交会。' + e.utc_date + '，' + title + '。' + crossing(e),
        choice +
          (repeats.dates.length > 1
            ? '同组相位的日期有 ' + repeats.dates.join('、') + '，属于重复经过。'
            : '日期是角度交会的时间。') +
          ' 可以记下当天实际做过的选择，不把日期当作事件预告。',
        [
          [w.id, e.utc_date + ' · UTC'],
          [w.id, title],
        ],
      ),
    ];
    rows[0].depth = ReadingDepth.transit(s.data.natal, e);
    const other = groups.find((g) => g !== repeats);
    if (other) {
      const x = { ...other, utc_date: other.dates[0] };
      rows.push(
        row(
          '另一个观察角度',
          x.utc_date + '，' + label(x.planet) + aspects[x.aspect] + '本命' + label(x.target) + '。',
          crossing(x),
          [['y' + (Number(x.utc_date.slice(0, 4)) - s.birth.year), x.utc_date + ' · UTC']],
        ),
      );
      rows.at(-1).depth = ReadingDepth.transit(s.data.natal, x);
    }
    return rows;
  }
  function thread(s, i) {
    const h = themeHouses[i][0],
      p = lens(s, h);
    const checks = [
      [
        '第六宫看每天做的事',
        6,
        '把一周中自己愿意重复的工作和需要别人认可的成果分开列两栏。看清日常与头衔的差别，再比较岗位。',
      ],
      ['第八宫看共同承担的部分', 8, '试着把可自由支配的资源、共同承诺和别人承诺但尚未兑现的部分分开记。'],
      ['第五宫看相处的乐趣', 5, '回想一次相处开心和一次需要分工的场合，分别记下双方做了什么。'],
      ['第一宫看自己的需要', 1, '比较独处和家人团聚两种时刻，给自己保留一项由你决定的生活习惯。'],
    ];
    const [name, second, task] = checks[i],
      q = Journey.link(s.data.natal, second);
    const extra =
      i === 1 ? '第十一宫可以补看朋友与团体的支持。' + Journey.link(s.data.natal, 11).route : '';
    const at = '它的宫主星' + label(q.k) + '落在第 ' + q.dest + ' 宫。';
    const read =
      p.dest === q.dest
        ? name +
          '，它的宫主星' +
          label(q.k) +
          '也落在第 ' +
          q.dest +
          ' 宫。两条线索都指向「' +
          houseThemes[p.dest - 1] +
          '」。可以用同一个场景对照，例如' +
          scenes[p.dest - 1] +
          '。'
        : name + '，' + at + '还可观察' + scenes[q.dest - 1] + '。';
    return {
      ...row(titles[i] + ' · 两种需要', p.route + read, p.example + extra + '\n\n' + task, [
        ['p' + i, '第 ' + h + ' 宫 · ' + label(p.k)],
        ['p' + i, '第 ' + second + ' 宫 · ' + label(q.k)],
      ]),
      task,
      depth: ReadingDepth.theme(s.data.natal, i),
    };
  }
  function portraitScope(s) {
    return 'portrait-' + Object.keys(Journey.topics).indexOf(s.focus);
  }
  function portraitKey(s) {
    const c = s.data.natal;
    // Match the actual calculated positions, including the engine and birth time quality.
    return JSON.stringify([
      s.demo,
      s.focus,
      s.birth.certainty,
      c.ephemeris,
      c.asc,
      c.mc,
      ...namesOfPlanets.map((k) => c.planets[k].longitude),
      c.nodes?.north?.longitude,
    ]);
  }
  function cachedPortrait(s) {
    const scope = portraitScope(s);
    return (s.messages[0] || []).findLast(
      (m) =>
        m.role === 'assistant' &&
        m.scope === scope &&
        m.portraitKey === portraitKey(s) &&
        validSections(m.sections),
    );
  }
  return {
    portrait,
    periods,
    yearNote,
    tracks,
    past,
    horizon,
    thread,
    relationship,
    crossing,
    lens,
    portraitScope,
    portraitKey,
    cachedPortrait,
  };
})();
