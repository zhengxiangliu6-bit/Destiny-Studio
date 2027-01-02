'use strict';

const LifeBook = (() => {
  const names = [
    '出生时的天空',
    '岁月的刻度',
    '拥有与选择',
    '那些走过的岁月',
    '下一段星轨',
    '把想法带回生活',
  ];
  const close = '写给未来的自己';
  // A self-contained chart engraving. Only numeric positions and local glyphs go into SVG.
  function seal(c) {
    let svg =
      ring(188, 0.98, 1.2) +
      ring(182, 0.6) +
      engraving(120, 174, 181, 0.67) +
      ring(143, 0.55) +
      ring(139, 0.3);
    for (let i = 1; i <= 12; i++) {
      const { angle, sign } = SkyGeometry.house(c, i);
      svg += pole(angle, 157, zodiacIcon(sign, 21));
      svg += line(at(angle - 15, 24), at(angle - 15, 143), gold, 0.32);
    }
    const angle = (k) => 180 + c.asc - c.planets[k].longitude;
    for (const a of aspectList(c))
      svg += line(
        at(angle(a.n), 117),
        at(angle(a.m), 117),
        a.a === 90 || a.a === 180 ? '#fbc381' : blue,
        0.53,
      );
    for (const key of namesOfPlanets) svg += pole(angle(key), 117, point(key === 'Sun' ? 5.8 : 3.5));
    return (
      '<svg class="seal" aria-label="本命星图，按黄经排列" viewBox="-202 -202 404 404">' +
      svg +
      star(20, gold, false) +
      '</svg>'
    );
  }
  function currentAI(s) {
    return (s.messages[6] || []).findLast(
      (m) => m.role === 'assistant' && m.revision === s.journey.revision && validSections(m.sections),
    );
  }
  function contents(s, now = new Date()) {
    const c = s.data.natal,
      j = s.journey,
      chapters = Journey.chapters(s, now),
      t = Journey.topic(s);
    const visible = (i) => s.visited.includes(i) && !j.excluded.includes(i);
    const ai = currentAI(s);
    const portrait = visible(0) ? Insights.cachedPortrait(s) : null;
    const pages = [];
    const opinions = j.ratings;
    const reactions = visible(0) ? ChartReport.responses(s, chapters[0].insights) : [];
    const dissent = reactions.some((v) => v.response === Journey.opinions.no);
    const agreed = reactions.find((v) => v.response === Journey.opinions.yes);
    const from = [0, 1, 2, 3, 4, 5].filter(visible),
      counter = from.filter((i) => opinions[i] === 'no');
    const query = counter.length
      ? '在「' +
        counter.map((i) => shortTitles[i]).join('、') +
        '」中，你留下了不同的看法。重读时，请让亲身经历优先。'
      : dissent
        ? '你给部分解读标了「不像我」。重读时，可以想想当时发生了什么，和书里的说法差在哪里。'
        : '有些描述也许熟悉，有些还需时间才能回答。你有权决定哪些值得留下。';
    const first = from.find((i) => opinions[i] === 'yes' && i !== 3);
    const time = StudyTools.timeline(s, now);
    const home = Journey.link(c, t.h);
    const annual = time.annual;
    const connection =
      visible(0) && visible(1) && annual && !dissent && opinions[0] !== 'no' && opinions[1] !== 'no'
        ? annual.house === home.dest
          ? '沿着' +
            label(home.k) +
            '找到的第 ' +
            home.dest +
            ' 宫，恰好也轮到这个生日年。两种读法都问到了「' +
            houseThemes[home.dest - 1] +
            '」。' +
            houseQuestions[home.dest - 1]
          : '从「' +
            t.name +
            '」追到的' +
            label(home.k) +
            '落在第 ' +
            home.dest +
            ' 宫，指向「' +
            houseThemes[home.dest - 1] +
            '」。把它同这个生日年的「' +
            houseThemes[annual.house - 1] +
            '」放在一起想，哪段经历同时牵动了两件事？'
        : '';
    const overview =
      dissent || (visible(0) && opinions[0] === 'no')
        ? agreed
          ? '你在「' + agreed.title + '」里找到了共鸣。' + agreed.interpretation
          : '从一段你记得最清楚的经历开始。那时你做了什么选择，为什么？'
        : first !== undefined
          ? '你在「' + shortTitles[first] + '」一章感到共鸣。' + chapters[first].finding
          : visible(0)
            ? chapters[0].steps[0].text
            : '想一想，是什么让你带着这个问题走到了这里？';
    pages.push({
      title: '人生之书',
      kicker: (s.demo ? '示例星盘' : '我的星盘') + ' · ' + t.name,
      paragraphs: [t.ask, connection || overview, query],
      cover: true,
    });
    if (ai) {
      for (const part of ai.sections) {
        const back = [part.anchor, ...(Array.isArray(part.anchors) ? part.anchors : [])].find(
          (id) => /^b[1-6]$/.test(id) && visible(Number(id[1]) - 1),
        );
        pages.push({
          title: part.title,
          kicker: 'AI 综合解读 · DeepSeek',
          ai: true,
          paragraphs: [part.insight, part.detail, part.question].filter(Boolean),
          why: part.evidence.join(' · '),
          source: back ? Number(back[1]) - 1 : undefined,
        });
      }
    }
    const memories = Journey.memories(s);
    for (const i of from) {
      let paragraphs = [],
        why = chapters[i].why;
      // Use the same interpretation and evidence the reader actually saw on the dial.
      const insights = chapters[i].insights;
      if (i === 0) {
        why += ' 时间来源为' + s.birth.certainty + '。时间或坐标有误差时，宫位可能改变。';
        const accepted = insights.find((card) => j.reactions?.[ChartReport.responseKey(s, card)] === 'yes');
        const focus = accepted || insights[0];
        const core = insights.find((card) => card.key === 'core');
        const alternate = insights.find((card) => card.key === 'tension');
        const isRejected = (card) => j.reactions?.[ChartReport.responseKey(s, card)] === 'no';
        paragraphs = [
          core !== focus && !isRejected(core) ? core.insight : '',
          !isRejected(focus) ? (accepted ? '你认同的那一段是这样的。' : '') + focus.insight : '',
          !isRejected(focus) ? focus.detail : focus.counter,
          ...(!isRejected(focus)
            ? (focus.depth || []).slice(0, 3).map((v) => v.title + '\n' + v.text)
            : []),
          ...(!isRejected(core) && focus !== core
            ? (core.depth || []).slice(0, 2).map((v) => v.title + '\n' + v.text)
            : []),
          alternate && focus !== alternate && !isRejected(alternate)
            ? '换个场景再看。' + alternate.insight
            : '',
          ...reactions
            .filter((v) => v.response !== '有共鸣' || v.title !== focus.title)
            .map((v) => '你给「' + v.title + '」的回应是「' + v.response + '」。'),
          !isRejected(focus) ? focus.task : '这条解读先放在一边，保留你自己的判断。',
        ];
        why +=
          ' ' +
          [...new Set([core, focus, alternate].filter(Boolean).flatMap((v) => v.evidence))].join(' · ');
        if (portrait) paragraphs.unshift((portrait.notice ? 'AI 部分初读（未完整） · ' : 'AI 全盘初读 · ') + portrait.sections[0].insight);
      } else if (i === 5) {
        const chosen = ['事业', '财富', '感情', '家庭'].includes(s.focus);
        paragraphs = chosen
          ? [
              insights[0].insight,
              insights[0].detail,
              ...(insights[0].depth || []).map((x) => x.title + '\n' + x.text),
            ]
          : [chapters[5].finding, ...insights.map((v) => v.detail.split('\n')[0])];
      } else if (i === 1 || i === 2) {
        paragraphs = insights.flatMap((part) =>
          [part.insight, part.detail, ...(part.depth || []).map((x) => x.title + '\n' + x.text)].filter(
            Boolean,
          ),
        );
      } else if (i === 3) {
        paragraphs = memories.length
          ? [
              insights[0].insight,
              ...memories.map(
                (m) => m.year + ' 年 · ' + m.answer + '\n' + (m.text || '这一年没有写下文字。'),
              ),
            ]
          : ['这一页留白，等你有想记录的经历时再来。'];
      } else if (i === 4) {
        paragraphs = [
          ...insights.flatMap((part) => [
            part.insight,
            part.detail,
            ...(part.depth || []).map((x) => x.title + '\n' + x.text),
          ]),
          chapters[4].steps[2].text,
        ];
      }
      if (i !== 3 && i !== 0)
        why +=
          ' ' +
          insights
            .map((v) => v.evidence.join(' · '))
            .filter(Boolean)
            .join('。');
      const response = opinions[i] ? Journey.opinions[opinions[i]] : '';
      pages.push({
        title: names[i],
        kicker: shortTitles[i] + (j.finished.includes(i) ? ' · 已读小结' : ' · 探索中'),
        paragraphs: paragraphs.filter(Boolean),
        why,
        source: i,
        note: j.notes[i],
        response,
      });
    }
    const letters = from.filter((i) => j.notes[i]);
    const closing = letters.length
      ? `你曾在「${shortTitles[letters[0]]}」里写下，\n“${j.notes[letters[0]]}”\n下一次读到这里，哪些想法会改变？`
      : '假如一年后的你翻开这本书，你最想让那时的自己记得什么？';
    pages.push({
      title: close,
      kicker: '尾声',
      paragraphs: [j.signoff || closing],
      why: '本书结合本盘计算与象征性解读。个人经历和自评由你记录，未到访的章节没有写入手记。内容仅供自我探索。',
      end: true,
    });
    return pages;
  }
  function intro(root) {
    const j = state.journey,
      active = state.visited.filter((i) => i < 6 && !j.excluded.includes(i));
    node('h2', '人生之书', root);
    const present = !!currentAI(state);
    const text = active.length
      ? `从「${Journey.topic(state).name}」出发，${active.length} 章的线索已汇集成书。你可以修改手记，保留反例，再给未来的自己写一封信。`
      : '封面已经准备好。回到任意一章读一段星盘，你的书就会多一页。';
    node('p', text, root, 'reading');
    const links = node('div', undefined, root, 'bookTrail');
    for (let i = 0; i < 6; i++) {
      const b = button(links, shortTitles[i], () => go(i));
      b.classList.toggle('included', active.includes(i));
      b.title = active.includes(i) ? '回看本章' : '前往本章';
    }
    const actions = node('div', undefined, root, 'storyActions');
    storyButton(actions, j.page ? '继续阅读' : '翻开人生之书', () => open()).id = 'openBook';
    if (isLocal)
      button(
        actions,
        present ? '重读 AI 书页' : 'AI 综合成书',
        () => (present ? open('b7') : guidePanel(null)),
        'quiet',
      ).id = 'composeBook';
    button(root, '整理书页与导出', settings, 'quiet');
    if (isLocal && !present) {
      node(
        'small',
        state.messages[6]?.length
          ? '书稿有更新，之前的 AI 版本仍在对话档案中。'
          : '本地书稿已可阅读。AI 仅在你授权后参与撰写。',
        root,
        'rangeNote',
      );
    }
  }
  function printPage(parent, page, chart) {
    const article = node('article', undefined, parent, 'folio' + (page.cover ? ' frontispiece' : ''));
    node('small', page.kicker, article);
    node('h2', page.title, article);
    if (page.cover) node('div', undefined, article, 'sealHolder').innerHTML = seal(chart);
    if (page.response) node('div', '我的回应 · ' + page.response, article, 'opinion');
    for (const text of page.paragraphs) node('p', text, article);
    if (page.note) node('blockquote', '我的手记\n' + page.note, article);
    return article;
  }
  function open(id) {
    const j = state.journey,
      chart = state.data.natal,
      pages = contents(state);
    const chapter = id ? Number(id.slice(1)) - 1 : null;
    const pageIndex =
      id === 'b0'
        ? 0
        : id === 'b7'
          ? pages.findIndex((x) => x.ai)
          : id
            ? pages.findIndex((x) => x.source === chapter && !x.ai)
            : j.page;
    if (id && pageIndex < 0 && chapter >= 0 && chapter < 6) {
      if (!state.visited.includes(chapter)) {
        const p = panel(shortTitles[chapter], '尚未到访');
        lead(p, '这章还没有读过。读一段导读，就能把它收入书中。');
        button(
          cmd(p),
          '去读这一章',
          () => {
            $('panel').close();
            go(chapter);
          },
          'primary',
        );
        button(p, '返回书稿', () => open(), 'subtle');
      } else {
        settings();
        $('status').textContent = '你未收录「' + shortTitles[chapter] + '」。勾选后可重新收入书中。';
      }
      return;
    }
    const p = panel(
      '人生之书',
      Journey.topic(state).name + ' · ' + (currentAI(state) ? '含 AI 综合解读' : '本地书稿'),
    );
    $('panel').classList.add('reader');
    const nav = node('div', undefined, p, 'contentsList');
    const inner = node('div', undefined, p, 'pageBody');
    const actions = node('div', undefined, p, 'pageActions');
    const prev = button(actions, '上一页', () => show(j.page - 1));
    const pageNo = node('span', '', actions);
    const next = button(actions, '下一页', () => show(j.page + 1));
    const menu = choice(nav, '目录', Object.fromEntries(pages.map((item, i) => [i, item.title])), 0, (v) =>
      show(Number(v)),
    );
    button(nav, '整理与导出', settings);
    if (isLocal) button(nav, 'AI 综合成书', () => guidePanel(null));
    function show(i) {
      j.page = Math.max(0, Math.min(i, pages.length - 1));
      const page = pages[j.page];
      menu.value = j.page;
      pageNo.textContent = pad(j.page + 1) + ' / ' + pad(pages.length);
      prev.disabled = !j.page;
      next.textContent = page.end ? '整理与导出' : '下一页';
      next.onclick = page.end ? settings : () => show(j.page + 1);
      inner.replaceChildren();
      const article = printPage(inner, page, chart);
      if (page.why) desc(fold(article, page.ai ? '查看 AI 引用依据' : '阅读依据'), page.why);
      if (page.source !== undefined) {
        const tools = cmd(article);
        button(tools, '回到' + shortTitles[page.source], () => revisit(page.source, null, true));
        if (!page.ai)
          button(tools, '编辑手记', () => editNote(page.source, () => open('b' + (page.source + 1))));
      }
      if (page.end)
        button(
          cmd(article),
          j.signoff ? '修改这封信' : '写给未来的自己',
          () => editNote(6, () => open()),
          'primary',
        );
      if (page.cover) button(cmd(article), '阅读下一页', () => show(1));
      inner.scrollTop = 0;
      if (!calm.matches)
        article.animate(
          [
            { opacity: 0.28, transform: 'translateY(7px)' },
            { opacity: 1, transform: 'none' },
          ],
          { duration: 350 },
        );
      persist();
    }
    show(pageIndex < 0 ? pages.length - 1 : pageIndex);
  }
  function settings() {
    const j = state.journey,
      p = panel('整理书页', '人生之书');
    lead(p, '想把哪些章节收入书中？');
    hint(
      p,
      '取消勾选会从书稿中移除对应章节和手记，档案仍保留。更改选章后，旧的 AI 综合解读会移到对话档案。',
    );
    for (let i = 0; i < 6; i++) {
      const row = node('label', undefined, p, 'check');
      const box = node('input', undefined, row);
      box.type = 'checkbox';
      box.checked = state.visited.includes(i) && !j.excluded.includes(i);
      box.disabled = !state.visited.includes(i);
      row.append(shortTitles[i] + (box.disabled ? ' · 未到访' : ''));
      box.onchange = () => {
        j.excluded = box.checked ? j.excluded.filter((n) => n !== i) : [...j.excluded, i];
        revise();
      };
    }
    button(p, '返回书稿', () => open(), 'subtle');
    heading(p, '保存一本私人藏书');
    hint(
      p,
      '含已选的手记、回忆原文、书信和有效的 AI 书页，不含完整聊天或密钥。离线 HTML 可在浏览器打印为 PDF。',
    );
    const actions = cmd(p);
    button(actions, '保存离线书籍', () => publish(true), 'primary');
    button(actions, '保存 Markdown', () => publish(false));
    heading(p, '研究资料');
    hint(p, '原始资料独立保留，包含完整出生数据和全部对话，不受上方勾选影响。');
    button(p, '查看原始资料与记录', () => openReading('b1', { appendix: true }), 'subtle');
  }
  function publish(html) {
    const pages = contents(state);
    if (!html) {
      const escape = (v) => v.replace(/[\\`*_{}[\]()#+!|~<>]/g, '\\$&');
      const text = pages
        .map(
          (page) =>
            '## ' +
            escape(page.title) +
            '\n\n' +
            [page.kicker, page.response, ...page.paragraphs, page.note, page.why]
              .filter(Boolean)
              .map(escape)
              .join('\n\n'),
        )
        .join('\n\n');
      return download('destiny-life-book.md', text, 'text/markdown');
    }
    const d = document.implementation.createHTMLDocument('人生之书');
    const charset = d.createElement('meta');
    charset.setAttribute('charset', 'UTF-8');
    d.head.prepend(charset);
    const viewport = node('meta', undefined, d.head);
    viewport.name = 'viewport';
    viewport.content = 'width=device-width, initial-scale=1';
    d.documentElement.lang = 'zh-CN';
    node(
      'style',
      `
      body{background:#081125;color:#fff3d8;font:18px/2 "Songti SC","Noto Serif CJK SC",serif;margin:0}
      article{max-width:35em;margin:6vh auto;padding:6vw 5vw;border-top:1px solid #a9814b66;overflow-wrap:anywhere}
      small,.opinion,blockquote{color:#efcb8e}h2{font-size:1.9em;letter-spacing:.09em;font-weight:400}
      p,blockquote{white-space:pre-wrap}blockquote{margin:1.5em 0;padding-left:1em;border-left:2px solid}
      .seal{width:min(55vw,310px)}.frontispiece{text-align:center}aside{font-size:.85em;opacity:.76}
      @media print{body{background:white;color:#1a2132;font-size:12pt}article{break-before:page;max-width:unset;padding:4mm 7mm;margin:0}
      .frontispiece{break-before:auto}.seal{width:82mm;filter:brightness(.55)}small,blockquote,.opinion{color:#6b5126}}`,
      d.head,
    );
    for (const page of pages) {
      const a = printPage(d.body, page, state.data.natal);
      if (page.why) node('aside', page.why, a);
    }
    download('destiny-life-book.html', '<!doctype html>' + d.documentElement.outerHTML, 'text/html');
  }
  return { intro, open, settings, contents, currentAI };
})();
