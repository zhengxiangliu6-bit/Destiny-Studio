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
  hint(box, '平交点用月球轨道与黄道交点的平均位置，单独列出，不计入十星落宫数。');
}
// Both entry points use one interpretation. The chart decides the house.
function placementCard(key, point, chart = null) {
  const h = point.whole_sign_house,
    reading = PlacementGuide.read(h, key);
  return {
    tab: label(key),
    title: label(key) + '落第 ' + h + ' 宫',
    anchor: key,
    inspect: key,
    insight: reading.summary,
    detail: reading.detail,
    evidence: [pos(point.longitude), PlacementGuide.house(h).topic],
    anchors: [key, 'h' + h],
    question: placementQuestion(h, key),
    depth: chart
      ? ReadingDepth.planet(chart, key, { links: false }).filter((x) => x.title !== '落宫如何表现')
      : [],
    factors: [
      [label(key), planetGuide[key]],
      ['第 ' + h + ' 宫', PlacementGuide.house(h).about],
      [signName(point.longitude), signStyle[Math.floor(point.longitude / 30)] + '。'],
    ],
  };
}
function readingNotes(p, card) {
  const notes = fold(p, card.factors ? '怎么看这个落点' : '举例与思考');
  notes.classList.add('placementNotes');
  if (card.factors) {
    const path = node('dl', undefined, notes, 'guidePath');
    for (const [name, context] of card.factors) {
      node('dt', name, path);
      node('dd', context, path);
    }
  } else if (card.example) desc(notes, card.example);
  if (card.question) node('blockquote', card.question, notes);
}
function planetStory(p, c, k, v) {
  const reading = placementCard(k, v, c);
  lead(p, reading.insight);
  desc(p, reading.detail);
  ReportView.depth(p, reading.depth);
  readingNotes(p, reading);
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

// A house is the subject of the entire trail. A highlighted body is only a lens on it.
const houseQuestions = [
  '在一个陌生的场合，你通常会先做什么？',
  '最近哪一项技能，让你多了一个选择？',
  '最近有哪件难懂的事，被你讲明白了？',
  '回到家，哪个小习惯最让你安心？',
  '上一次玩到忘了时间，你在做什么？',
  '哪一个日常步骤，最值得重新安排？',
  '上一次合作顺利时，你们是如何分工的？',
  '和人共同承担责任时，你最想先说清什么？',
  '哪次学习或远行，改变了你看问题的方式？',
  '你希望别人通过哪件作品认识你？',
  '哪个共同目标让你愿意和一群人长期合作？',
  '独处时做什么，会让你有余力重新出发？',
];
const lifeScenes = [
  '初次见面',
  '支配自己的钱和时间',
  '交流与学习',
  '在家生活',
  '做喜欢的事',
  '安排日常工作',
  '和人商量决定',
  '共同分担开销',
  '进修或远行',
  '承担职业责任',
  '参与一个团体',
  '独处休整',
];

// Per-house prompts follow the ten bodies in namesOfPlanets. Each prompt asks for
// a concrete memory or choice and leaves room for the reader to disagree.
const housePrompts = [
  [
    '初次见面，哪一句自我介绍最像你自己？',
    '在陌生场合，什么小细节能让你放松下来？',
    '遇到新朋友，你通常从哪个话题聊起？',
    '哪一种打扮或举止最能表达你的喜好？',
    '第一次见面就有人越界时，你会怎么回应？',
    '试过哪个新角色后，你发现自己还可以这样生活？',
    '哪种初见时的拘谨，后来靠练习慢慢化开了？',
    '别人对你的第一印象，哪一点最让你意外？',
    '你希望别人看到的样子，和你自在时的样子有多接近？',
    '经历过哪次改变，你开始用不同的方式介绍自己？',
  ],
  [
    '哪项自己挣来的成果，让你最有自主感？',
    '什么东西手边有一份，你心里就踏实一些？',
    '上一次给自己的劳动开价时，你怎样说明它的价值？',
    '回想一笔花得很值得的钱，你真正喜欢的是什么？',
    '哪次你主动争取到了应得的报酬或时间？',
    '哪一次学习，让一项爱好变成了能用的本事？',
    '哪项本事是你花了很长时间才积累起来的？',
    '你有过哪种不按常规使用现有资源的好办法？',
    '你向往的生活里，哪些体验已经触手可及？',
    '哪件曾经舍不得放手的东西，现在对你不再重要？',
  ],
  [
    '哪次发言让你觉得，自己终于把立场说清了？',
    '听到怎样的一句话，你会觉得自己被理解了？',
    '你最近用过哪个例子，把复杂的事讲明白了？',
    '你喜欢和谁聊天，喜欢对方怎样回应你？',
    '意见相左时，哪句话帮你把争执变成了讨论？',
    '哪次闲聊意外打开了一个你想继续研究的题目？',
    '哪个反复练过的表达技巧，最近派上了用场？',
    '哪个看似离题的问题，帮你换了一个思路？',
    '最近哪次沟通里，你事后才发现双方想象的画面不同？',
    '哪次谈话改变了你对一件旧事的理解？',
  ],
  [
    '家里哪一处布置，是你亲自拿主意的？',
    '哪个熟悉的声音或气味，会让你有回家的感觉？',
    '家人之间有哪件事，讲清楚以后轻松了很多？',
    '哪种一起度过的日常时光，让家变得可爱？',
    '在家里，什么时间或空间你希望能自己安排？',
    '哪段家庭经历拓宽了你对生活方式的想象？',
    '家里哪份长期分工，值得大家重新商量？',
    '你在自己的住处，改掉了哪条从小习惯的规矩？',
    '理想中的家，有哪一个细节现在就能实现？',
    '你决定把哪种从小熟悉的家庭模式留在过去？',
  ],
  [
    '哪件作品让你一眼就能认出自己的风格？',
    '情绪变化时，你喜欢用哪种方式把它表达出来？',
    '最近哪个随口说出的点子，值得动手做个小样？',
    '什么爱好让你愿意慢下来，仔细欣赏一个细节？',
    '玩得最投入的那一次，是什么挑战点燃了你的兴致？',
    '哪次抱着玩一玩的心态，意外学会了一项本领？',
    '哪种枯燥的基本功，后来让你创作得更自由？',
    '上一次你故意打破惯例，作品发生了什么变化？',
    '脑海里那件还没完成的作品，哪个画面最值得先做出来？',
    '哪一次创作，让你重新理解了一段很在意的经历？',
  ],
  [
    '日常工作里，哪一环最能体现你的判断力？',
    '忙完一段工作后，什么小习惯最能帮你缓一缓？',
    '哪件重复解释的事，写成清单就能轻松许多？',
    '工作环境里哪个小变化，能让一天过得更舒服？',
    '面对堆在一起的任务，你通常先动手解决哪一件？',
    '哪次平常的工作，教会了你一件可以迁移到别处的事？',
    '哪项日常练习，你找到了能长期坚持的节奏？',
    '如果能改掉一个重复步骤，你会从哪里动手？',
    '哪一项含糊的任务，最需要和对方确认完成标准？',
    '哪项习惯过去很管用，如今已经可以放下了？',
  ],
  [
    '最近一次共同决定里，你自己的意愿表达清楚了吗？',
    '相处时，对方怎样回应会让你更有安全感？',
    '哪次合作里，双方把各自的期待谈清楚了？',
    '哪一种看似平常的体贴，在你心里很有分量？',
    '你最近一次对亲近的人说「不」，是为了守住什么？',
    '与谁共事之后，你开始愿意尝试以前不敢做的事？',
    '哪一项长期约定，你希望双方重新确认？',
    '关系中，你希望给彼此留出怎样的独立空间？',
    '对一个人的期待里，哪些有过双方明确的约定？',
    '你和对方意见不同时，通常由谁做最后的决定？',
  ],
  [
    '共同管理一件事时，你最希望保留哪项决定权？',
    '和人分担压力时，怎样的回应会让你安心？',
    '共同承担的费用里，哪一笔最需要双方说清楚？',
    '当你们都觉得分配公平时，各自看重的是什么？',
    '当别人的请求超出你的能力时，你怎么说明界限？',
    '哪次共享资源，让双方都能尝试以前做不到的事？',
    '你们怎样记录彼此承诺要承担的那一份责任？',
    '哪种新的分工方式，可能让双方都更自在？',
    '你以为彼此默认的约定，有哪些值得再确认一次？',
    '哪次重新分配责任，让你们的关系有了变化？',
  ],
  [
    '哪个自己选的方向，改变了你对未来的想象？',
    '远离熟悉环境时，你会随身带上什么？',
    '哪条新知识，让你想回头查查原来的说法？',
    '一座陌生城市里，你最容易被什么吸引？',
    '想学很久的一件事，你是怎样迈出第一步的？',
    '最近一次改变看法，是因为读了什么或遇见了谁？',
    '学习一门难懂的东西时，哪个方法最能帮你坚持？',
    '你从什么时候开始质疑一个曾经深信的观点？',
    '你向往的远方，有哪些细节来自亲眼所见？',
    '什么经历让你愿意修正一个很重要的信念？',
  ],
  [
    '如果只能展示一件工作成果，你会选哪一件？',
    '怎样的工作节奏，能给你留出照顾自己的空间？',
    '哪次讲解，让别人真正理解了你的专业价值？',
    '你希望自己的作品给使用者留下怎样的感受？',
    '哪个职业机会，是你主动开口争取来的？',
    '哪次接触新领域，让你重新考虑了职业方向？',
    '你愿意用接下来一年的时间，把哪项本领练扎实？',
    '你曾用什么新方法，解决过工作中的老问题？',
    '向往的职位里，你已经了解哪些真实的日常工作？',
    '遇到责任和权限不匹配时，你希望如何重新分工？',
  ],
  [
    '在团队里，哪一次你感到自己的贡献被看见了？',
    '哪群人让你觉得，可以放心地做自己？',
    '你分享过的哪条信息，后来帮到了伙伴？',
    '和什么样的人一起做事，会让你格外享受过程？',
    '为了群体里哪件事，你愿意率先站出来？',
    '朋友曾帮你看到过哪个原本没想到的可能？',
    '哪项共同约定，让一个团队合作得更长久？',
    '在团体里说出不同意见时，后来发生了什么？',
    '你和同伴想象中的成功，具体指向同一个结果吗？',
    '哪一次团队变化，让你重新思考了自己想扮演的角色？',
  ],
  [
    '没有人对你提要求时，你最想把时间留给什么？',
    '独处时，哪种感受会慢慢浮现出来？',
    '哪件事只有安静写下来，你才理清了头绪？',
    '独自一人时，你会留给自己哪种小小的享受？',
    '什么时候你会主动推掉安排，留一段时间给自己？',
    '哪段安静的日子，改变了你对一件事的看法？',
    '休息时，你最难暂时放下的是哪一项责任？',
    '暂时离开日常节奏时，你冒出过什么新点子？',
    '哪种想象或创作，能让你在独处时慢慢放松？',
    '最近你决定不再反复琢磨哪件旧事？',
  ],
];
function placementQuestion(h, key) {
  return housePrompts[h - 1][namesOfPlanets.indexOf(key)];
}

function houseTrail(c, h) {
  const { sign, planets } = SkyGeometry.house(c, h);
  const ruler = rulers[sign],
    lord = c.planets[ruler],
    destination = lord.whole_sign_house;
  const source = 'h' + h,
    area = houseThemes[h - 1],
    signLabel = signNames[sign] + '座';
  const guide = PlacementGuide.house(h);
  const residents = planets.map(([key, point]) => placementCard(key, point, c));
  const cards = [
    {
      tab: '本宫',
      anchor: source,
      title: guide.topic,
      insight: guide.about,
      evidence: [signLabel],
      anchors: ['z' + sign],
      detail: planets.length
        ? ''
        : '这张盘的十颗星体都在其他宫位，这一宫称为空宫。这个领域依然重要。它的宫主星是' +
          label(ruler) +
          '，落在第 ' +
          destination +
          ' 宫，可以从那里继续读。',
      depth: ReadingDepth.houseInfo(c, h),
      residents,
      example: guide.example,
      question: houseQuestions[h - 1],
    },
    ...residents,
  ];
  const same = destination === h;
  cards.push({
    tab: '宫主 · ' + label(ruler),
    anchor: ruler,
    title: same ? '宫主星留在本宫' : area + '与' + houseThemes[destination - 1],
    insight:
      signLabel +
      '由' +
      label(ruler) +
      '守护。这张盘里，' +
      label(ruler) +
      '落在第 ' +
      destination +
      ' 宫。',
    evidence: ['第 ' + h + ' 宫', pos(lord.longitude), ...(same ? [] : ['第 ' + destination + ' 宫'])],
    anchors: [source, ruler, ...(same ? [] : ['h' + destination])],
    detail: same
      ? label(ruler) + '兼具落星和宫主星两种身份。' + PlacementGuide.read(h, ruler).summary
      : '第 ' +
        h +
        ' 宫的主题可以联系到「' +
        houseThemes[destination - 1] +
        '」。' +
        '结合' +
        label(ruler) +
        '在第 ' +
        destination +
        ' 宫的象征来看，' +
        PlacementGuide.read(destination, ruler).summary,
    question: same
      ? '关于「' + area + '」，你想保留哪个习惯，又想改变哪一个？'
      : '你' + lifeScenes[destination - 1] + '时，有没有哪一刻让你重新思考「' + area + '」？',
    depth: [
      ReadingDepth.section('宫主的具体表达', ReadingDepth.lordText(c, h)),
      ...ReadingDepth.planet(c, ruler, { links: false }).filter((x) => x.title === '传统尊贵'),
    ],
    inspect: ruler,
    destination: same ? null : destination,
  });
  return cards;
}
