'use strict';

// The opening orrery is decorative. No personal or demo data is displayed before a choice.
function openingSky() {
  let band = '',
    rays = '',
    orbits = '';
  for (let i = 0; i < 12; i++) {
    const angle = -90 + i * 30;
    band += pole(angle, 297, zodiacIcon(i, 38, 'url(#alloy)'));
    band += line(at(angle + 15, 267), at(angle + 15, 329), gold, 0.62);
    band += pole(angle + 15, 264, point(2.7));
    band += pole(angle, 350, star(i % 3 ? 5 : 11));
    rays += line(at(angle + 15, 115), at(angle + 15, 233), gold, 0.36);
    rays += line(at(angle, 202), at(angle + 120, 202), gold, 0.32);
    rays += pole(angle, 202, i % 2 ? star(6) : point(3));
    if (i % 3 === 0) band += '<g transform="rotate(' + i * 30 + ')">' + pointer() + '</g>';
  }
  for (const a of [-32, 37]) {
    orbits += `<ellipse transform="rotate(${a})" rx="426" ry="141" fill="none" stroke="url(#alloy)" stroke-width="1.15" opacity=".64"/>`;
  }
  const satellites = [
    [301, -198, 1, 95],
    [-295, 202, 6, 146],
    [183, 161, 5, 76],
    [-131, -147, 8, 64],
  ];
  $('orrery').innerHTML = `<svg viewBox="-434 -434 868 868" focusable="false">
    ${defs()}
    ${ring(384, 0.35, 1, gold, '1 7')}${ring(364, 0.5)}${ring(358, 0.55, 1.3, gold, '2 6')}
    <circle r="330" fill="url(#glass)" opacity=".74"/>
    ${ring(351, 0.9, 1.2, 'url(#alloy)')}${ring(344, 0.93, 2, 'url(#alloy)')}${ring(328, 0.77)}
    ${ring(268, 0.75, 1.5, 'url(#alloy)')}${ring(261, 0.45)}${ring(241, 0.45, 1, gold, '1 6')}
    <g class="orbit-markings">${engraving(360, 332, 341, 0.7, 1, 5)}${engraving(72, 329, 344, 0.95, 1.3)}</g>
    ${band}${ring(202, 0.58)}${ring(196, 0.32)}${rays}${orbits}
    ${ring(134, 0.73)}${ring(126, 0.52)}${engraving(144, 132, 139, 0.7)}
    <circle r="188" fill="url(#bloom)" class="breath"/>
    <circle r="94" fill="#050713"/>${sphere(11, 288)}
    ${place(-65, -65, star(24))}${place(66, 64, star(9))}
    ${satellites.map(([x, y, i, r]) => place(x, y, point(r * 0.35, '#08112b') + sphere(i, r))).join('')}
    ${place(-311, -266, star(15))}${place(229, 289, star(14))}
  </svg>`;
}

const progressKey = 'destiny-studio.session.v2';
let saveHere = false;
const atHome = () => $('app').classList.contains('cover-mode');
function archiveData() {
  return { ...state, data: { hypotheses: state.data.hypotheses } };
}
function startSample() {
  if (!busy && replaceAllowed()) {
    clearModel();
    setStudy(fresh(sample.birth, { ...sample.data }, true), true);
  }
}
function persist() {
  if (!saveHere || !state) return;
  try {
    const data = JSON.stringify(archiveData());
    if (new Blob([data]).size > 5000000) throw Error();
    localStorage.setItem(progressKey, data);
  } catch {
    saveHere = false;
    notice('浏览器空间不足或不可用，自动保存已暂停。请导出档案。');
  }
}
function revise() {
  state.journey.revision++;
  state.journey.page = 0;
  persist();
}
function forgetProgress() {
  saveHere = false;
  try {
    localStorage.removeItem(progressKey);
  } catch {
    notice('无法清除此浏览器中的进度，请检查网站存储权限。');
    return false;
  }
  return true;
}
function offerResume() {
  let saved;
  try {
    saved = localStorage.getItem(progressKey);
  } catch {
    return;
  }
  if (!saved) return;
  $('resume').hidden = false;
  $('resume').textContent = '恢复此浏览器中的进度';
  $('resume').onclick = async () => {
    const p = panel('继续探索', 'DESTINY STUDIO');
    desc(p, '此浏览器有一份本地档案。恢复后将继续在此设备保存进度。');
    button(
      cmd(p),
      '恢复上次探索',
      async () => {
        try {
          await loadArchive(JSON.parse(localStorage.getItem(progressKey)), true);
        } catch (e) {
          archiveError(e);
        }
      },
      'primary',
    );
    button(
      p,
      '删除已保存档案',
      () => {
        if (confirm('删除此浏览器中保存的探索档案？') && forgetProgress()) {
          $('resume').hidden = true;
          $('panel').close();
        }
      },
      'subtle',
    );
  };
}
function localOptions(p) {
  const check = node('label', undefined, p, 'check'),
    box = node('input', undefined, check);
  box.type = 'checkbox';
  box.checked = saveHere;
  check.append('在此浏览器自动保存本次探索');
  hint(p, '开启后将出生资料、笔记和对话保存在此设备，使用该浏览器的人可查看。关闭即删除这份本地进度。');
  box.onchange = () => {
    if (box.checked) {
      try {
        if (localStorage.getItem(progressKey) && !confirm('覆盖此设备原来保存的档案？'))
          return (box.checked = false);
      } catch {
        box.checked = false;
        return notice('浏览器不支持保存。');
      }
      saveHere = true;
      persist();
      box.checked = saveHere;
    } else forgetProgress();
  };
}
window.addEventListener('pagehide', persist);
function setTopic(value) {
  if (value === state.focus || !Object.hasOwn(Journey.topics, value)) return;
  state.focus = value;
  const j = state.journey;
  // Responses belong to the actual reading shown. Do not transfer a prior reaction to a new theme.
  for (const i of [0, 4, 5]) {
    j.steps[i] = 0;
    delete j.ratings[i];
    j.finished = j.finished.filter((n) => n !== i);
  }
  revise();
}
function chooseTopic(first = false) {
  if (busy || atHome()) return;
  const p = panel(
    first ? '你的星盘初读' : '你最想了解什么？',
    state.demo ? '虚构示例 · 本地计算' : '我的星盘 · 本地计算',
  );
  $('panel').classList.add('choices');
  if (first) ReportView.welcome(p, state);
  hint(
    p,
    first ? '接下来，选一个你想看懂的生活问题。' : '切换会更新本命、未来和方向三章的导读及评价，手记保留。',
  );
  let startWithAI;
  if (isLocal) {
    const check = node('label', undefined, p, 'check introMode');
    startWithAI = node('input', undefined, check);
    startWithAI.type = 'checkbox';
    startWithAI.id = 'portraitFirst';
    check.append('先用 DeepSeek 读全盘');
    node('small', '选好方向后单独授权，随时可改看本地解读。', check);
  }
  if (state.demo) hint(p, '虚构示例与个人盘使用同一套解读规则。这里的星位和例子不代表你本人。');
  else hint(p, '排盘引擎 · ' + state.data.natal.ephemeris + '。模型只解读已算出的落点。');
  const list = node('div', undefined, p, 'topicList');
  for (const [key, v] of Object.entries(Journey.topics)) {
    const b = button(list, '', () => {
      setTopic(key);
      $('panel').close();
      state.journey.steps[0] = 0;
      go(0);
      if (startWithAI?.checked) guidePanel(null, 'portrait');
    });
    b.dataset.topic = key;
    b.setAttribute('aria-pressed', String(state.focus === key));
    const words = node('span', undefined, b);
    node('strong', v.name, words);
    node('small', v.ask, words);
    b.insertAdjacentHTML('beforeend', icon('next'));
  }
  if (!first) button(p, '留在当前章节', () => $('panel').close(), 'subtle');
}

let guideTarget = null;
const currentAnchor = () => (stage === 6 ? null : guideTarget);
function stageLights(ids = [], pair = null, rotate = false) {
  const safe = ids.filter((x) => findReadingAnchor(x));
  guideTarget = safe[0] || null;
  instrument.show(guideTarget, safe.slice(1));
  for (const el of $('stage').querySelectorAll('[data-id]')) {
    el.classList.toggle('beacon', safe.includes(el.dataset.id));
    el.classList.toggle('selected', el.dataset.id === selected);
  }
  const ring = $('wheel').querySelector('.aspects');
  ring?.classList.toggle('tracing', !!pair);
  ring
    ?.querySelectorAll('[data-pair]')
    .forEach((el) => el.classList.toggle('traced', el.dataset.pair === pair));
  if (stage === 0 && guideTarget && rotate) {
    const c = state.data.natal,
      n = SkyGeometry.numberFor(c, guideTarget);
    if (n) lens.pointAt(SkyGeometry.house(c, n).angle);
  }
}
function turn(index) {
  if (busy || stage === 6) return;
  const j = state.journey;
  const end = Journey.chapters(state)[stage].steps.length;
  selected = null;
  j.steps[stage] = Math.min(end, Math.max(0, index));
  if (j.steps[stage] === end && !j.finished.includes(stage)) {
    j.finished.push(stage);
    revise();
  }
  tellStory(true);
}
function advanceStory() {
  if (selected) return selectStar(null);
  if (stage === 6) return LifeBook.open();
  if (state.journey.steps[stage] >= Journey.chapters(state)[stage].steps.length) return go(stage + 1);
  turn(state.journey.steps[stage] + 1);
}
function previousStory() {
  if (selected) return selectStar(null);
  if (state.journey.steps[stage]) turn(state.journey.steps[stage] - 1);
  else go(stage - 1);
}
function storyButton(p, label, fn, cls = 'nextStory') {
  const b = button(p, label, fn, cls);
  b.insertAdjacentHTML('beforeend', icon('next'));
  return b;
}
// Close an evidence detour at the exact guide step or book page that opened it.
let readingReturn = null;
function inspectFromGuide(id) {
  if (selected === null) readingReturn = { stage };
  openReading(id);
}
function skyLink(p, id, caption) {
  if (!findReadingAnchor(id)) return;
  const b = button(p, '', () => inspectFromGuide(id), 'skyLink');
  b.dataset.evidence = id;
  const i = namesOfPlanets.indexOf(id);
  if (i !== -1) {
    const dot = node('span', undefined, b, 'tinyStone');
    dot.innerHTML = '<svg viewBox="-32 -32 64 64" aria-hidden="true">' + sphere(i, 64) + '</svg>';
  }
  node('span', caption || focusText(id)[0], b);
  b.insertAdjacentHTML('beforeend', icon('next'));
  return b;
}
function mood(p, chapter) {
  const j = state.journey;
  const row = node('div', undefined, p, 'responses');
  for (const [value, text] of Object.entries(Journey.opinions)) {
    const b = button(row, text, () => {
      if (j.ratings[chapter] === value) delete j.ratings[chapter];
      else j.ratings[chapter] = value;
      revise();
      tellStory();
    });
    b.setAttribute('aria-pressed', String(j.ratings[chapter] === value));
  }
  button(row, j.notes[chapter] ? '编辑手记' : '写手记', () => editNote(chapter), 'note');
}
function editNote(i, after) {
  const j = state.journey,
    letter = i === 6;
  const p = panel(letter ? '写给未来的自己' : shortTitles[i] + ' · 我的手记', '人生之书');
  const a = node('textarea', undefined, p);
  a.maxLength = letter ? 1200 : 600;
  a.rows = 6;
  a.placeholder = letter ? '下一次翻开这本书时，我想提醒自己……' : '哪些和你相符，哪些你有不同看法？';
  a.setAttribute('aria-label', letter ? '给未来的信' : '我的手记');
  a.value = letter ? j.signoff : j.notes[i] || '';
  hint(
    p,
    letter
      ? '这封信保留在个人档案和书中，不会发给 AI。清空后保存即可删除。'
      : '只有另外勾选授权，章节手记才会发给 AI。留空后保存可删除。',
  );
  button(
    cmd(p),
    '保存',
    () => {
      if (letter) j.signoff = a.value.trim();
      else if (a.value.trim()) j.notes[i] = a.value.trim();
      else delete j.notes[i];
      if (letter) persist();
      else revise();
      if (after) after();
      else $('panel').close();
    },
    'primary',
  );
  a.focus();
}
function previewAge(p) {
  const rows = state.data.cycles.profections;
  const t = StudyTools.timeline(state),
    labelEl = node('label', undefined, p, 'agePicker');
  const text = node('span', undefined, labelEl),
    slider = node('input', undefined, labelEl);
  slider.type = 'range';
  slider.min = 0;
  slider.max = rows.length - 2;
  slider.value = t.annual?.age || 0;
  slider.setAttribute('aria-label', '查看不同年龄的生日年');
  const copy = p.querySelector('.reading'),
    original = copy.textContent;
  function change() {
    const r = rows[Number(slider.value)];
    copy.textContent =
      r.age === t.annual?.age
        ? original
        : '回看或预览 · ' +
          date(r.start) +
          ' 至 ' +
          date(rows[r.age + 1].start) +
          '。第 ' +
          r.house +
          ' 宫看「' +
          houseThemes[r.house - 1] +
          '」。' +
          houseQuestions[r.house - 1];

    if (r.age !== t.annual?.age) {
      const dest = state.data.natal.planets[r.lord].whole_sign_house;
      copy.textContent +=
        ' 年主星' + label(r.lord) + '落第 ' + dest + ' 宫。' + PlacementGuide.read(dest, r.lord).summary;
    }
    const f = StudyTools.at(state.data.cycles.firdaria, r.start);
    const desc = f >= 0 ? ' · ' + label(state.data.cycles.firdaria[f].lord) + '主限' : '';
    text.textContent = r.age + ' 岁生日 · 第 ' + r.house + ' 宫 · ' + label(r.lord) + '年' + desc;
    slider.setAttribute('aria-valuetext', text.textContent);
    const links = p.querySelector('.storyLinks');
    links.replaceChildren();
    if (f >= 0) skyLink(links, 'f' + f);
    stageLights(f >= 0 ? ['f' + f] : []);
  }
  if (t.annual) change();
  else text.textContent = '参考日超出时间轮范围，滑动以回看生日年。';
  const restore = button(
    labelEl.parentElement,
    '回到参考日',
    () => {
      if (t.annual) {
        slider.value = t.annual.age;
        change();
      } else tellStory();
      restore.hidden = true;
    },
    'quiet',
  );
  const years = button(
    p,
    '看这一轮生日年与行运',
    () => ReportView.yearPanel(Number(slider.value)),
    'quiet',
  );
  years.id = 'birthdayCycle';
  years.hidden = !t.annual;
  restore.hidden = true;
  slider.oninput = () => {
    years.hidden = false;
    change();
    restore.hidden = Number(slider.value) === t.annual?.age;
  };
}
function forecast(p, body, links) {
  const periods = node('div', undefined, p, 'responses windows');
  function show(n) {
    const j = state.journey;
    if (j.months !== n) {
      j.months = n;
      delete j.ratings[4];
      j.finished = j.finished.filter((i) => i !== 4);
      revise();
    }
    const w = Journey.windowOf(state, n);
    stageLights([w.id]);
    body.textContent = Journey.transitMeaning(w.pick);
    links.replaceChildren();
    if (w.pick)
      skyLink(links, w.id, label(w.pick.planet) + aspects[w.pick.aspect] + '本命' + label(w.pick.target));
    else skyLink(links, w.id, '查看起始年份');
    let old = periods.nextElementSibling;
    if (!old) old = node('small', undefined, p, 'rangeNote');
    old.textContent =
      w.from + ' 至 ' + date(new Date(Date.parse(w.end) - 86400000).toISOString()) + ' · UTC';
    [...periods.children].forEach((el, i) => el.setAttribute('aria-pressed', String([3, 12, 0][i] === n)));
  }
  ['三个月', '一年', '全部余期'].forEach((l, i) => button(periods, l, () => show([3, 12, 0][i])));
  show(state.journey.months);
}
function selectedStory(root) {
  const id = selected;
  const [title, a, b, action] = focusText(id);
  const byHouse = stage === 0 && /^[hz]/.test(id);
  const row = node('div', undefined, root, 'selectedTitle');
  if (byHouse) {
    const h = SkyGeometry.numberFor(state.data.natal, id);
    const step = (delta) => () => selectStar('h' + (SkyGeometry.wrap(h + delta - 1, 12) + 1));
    const prev = button(row, '', step(-1), 'round');
    prev.innerHTML = icon('prev');
    prev.setAttribute('aria-label', '上一宫');
    node('h2', title, row);
    const next = button(row, '', step(1), 'round');
    next.innerHTML = icon('next');
    next.setAttribute('aria-label', '下一宫');
  } else node('h2', title, row);
  const copy = node('div', undefined, root);
  copy.id = 'copy';
  node('strong', a, copy);
  if (byHouse) {
    const h = SkyGeometry.house(state.data.natal, SkyGeometry.numberFor(state.data.natal, id));
    node('p', PlacementGuide.house(h.number).about, copy, 'reading');
    const links = node('div', undefined, copy, 'storyLinks');
    if (h.planets.length) for (const [key] of h.planets) skyLink(links, key);
    else skyLink(links, rulers[h.sign], b);
  } else {
    let text = b;
    if (stage === 1) {
      const m = state.data.cycles.firdaria[+id.slice(1)];
      text = '这段时间从「' + Journey.theme(m.lord) + '」入手。' + (meanings[m.lord]?.[1] || b);
    }
    if (stage === 2)
      text += id[1] === '0' ? ' · 此时可以留意环境提供的条件。' : ' · 此时可以留意想主动投入的事。';
    if (stage === 4) {
      const event = state.data.transits.find(
        (x) => Number(x.utc_date.slice(0, 4)) === state.birth.year + Number(id.slice(1)),
      );
      text = Journey.transitMeaning(event);
    }
    if (stage === 5) text = Insights.lens(state, themeHouses[+id.slice(1)][0]).example;
    node('p', text, copy, 'reading placementBrief');
  }
  const actions = node('div', undefined, root, 'storyActions');
  storyButton(actions, action, () => openReading(id)).id = 'read';
  button(actions, '回到导读', () => selectStar(null), 'quiet').id = 'back';
}
function localReading(chapter, start = 0) {
  if (busy) return;
  readingReturn = { stage };
  const p = panel(shortTitles[stage], (state.demo ? '虚构示例' : '我的星盘') + ' · 本地解读');
  $('panel').classList.add('guided');
  renderCards(p, { sections: chapter.insights, cardIndex: start, local: true }, null);
  desc(fold(p, '这些依据是怎样算的'), chapter.why);
  if (stage === 0) {
    button(
      p,
      '阅读完整本命报告',
      () => ReportView.fullNatal(state, () => localReading(chapter, start)),
      'primary',
    );
    ReportView.basis(p, state);
  }
  const actions = cmd(p);
  button(actions, '回到导读', () => $('panel').close(), 'subtle');
  if (isLocal)
    button(
      actions,
      stage === 0 ? 'AI 全盘解读' : '与 AI 深入这一章',
      () => guidePanel(null, stage === 0 ? 'portrait' : 'chapter'),
      'subtle',
    );
}
function insightActions(parent, chapter) {
  const strip = node('div', undefined, parent, 'insightActions');
  const inspect = button(
    strip,
    stage === 0 ? '读懂这张盘' : '看解读与依据',
    () => localReading(chapter),
    'readInsights',
  );
  inspect.id = 'readInsights';
  inspect.insertAdjacentHTML('beforeend', icon('next'));
  const cached = stage === 0 && Insights.cachedPortrait(state);
  if (isLocal || cached) {
    const text = stage === 0 ? (cached ? '重读 AI 初读' : 'AI 全盘解读') : 'AI 深读本章';
    const b = button(
      strip,
      text,
      () => {
        if (!isLocal && cached) {
          const p = panel('全盘初读', 'AI · 已保存');
          $('panel').classList.add('guided');
          return renderCards(p, cached, null);
        }
        guidePanel(null, stage === 0 ? 'portrait' : 'chapter');
      },
      'askInsights',
    );
    b.id = 'aiInsights';
  }
}
function tellStory(rotate = false) {
  const j = state.journey,
    root = $('story');
  $('dock').replaceChildren();
  $('app').dataset.scene = stage;
  $('topicName').textContent = Journey.topic(state).name;
  root.replaceChildren();
  $('journey').scrollTop = 0;
  for (const [i, el] of [...$('nav').children].entries()) {
    el.classList.toggle('completed', j.finished.includes(i));
  }
  const head = node('div', undefined, root, 'storyTop');
  node('span', pad(stage + 1) + ' / 07', head);
  node('span', shortTitles[stage], head);
  const backLabel = selected ? '回到导读' : j.steps[stage] ? '上一段' : '上一章';
  $('prev').hidden = !stage && !selected && !j.steps[stage];
  $('prev').setAttribute('aria-label', backLabel);
  $('prev').title = backLabel;
  if (stage === 6) {
    stageLights(['b0']);
    LifeBook.intro(root);
  } else {
    const chapters = Journey.chapters(state);
    const chapter = chapters[stage],
      cards = chapter.steps;
    const index = (j.steps[stage] = Math.min(j.steps[stage], cards.length));
    const summary = index === cards.length;
    const c = cards[index];
    $('nextLabel').textContent = selected
      ? '回到导读'
      : summary
        ? '下一章'
        : index === cards.length - 1
          ? '本章小结'
          : '下一段';
    if (selected) {
      stageLights([selected]);
      selectedStory(root);
    } else {
      const portrait = stage === 0 && index === 0 ? Insights.cachedPortrait(state)?.sections[0] : null;
      const lit = summary ? chapter.insights[0].anchors : portrait?.anchors || c?.ids || [];
      stageLights(lit, c?.pair, rotate);
      const progress = node('div', undefined, head, 'storyDots');
      for (let i = 0; i <= cards.length; i++) {
        const dot = button(progress, '', () => turn(i));
        dot.setAttribute('aria-label', cards[i]?.title || '本章小结');
        dot.title = dot.getAttribute('aria-label');
        dot.setAttribute('aria-current', i === index ? 'step' : 'false');
        dot.classList.toggle('passed', index >= i);
      }
      node('h2', summary ? '本章小结' : portrait ? 'AI · ' + portrait.title : c.title, root);
      const body = node('p', summary ? chapter.finding : portrait?.insight || c.text, root, 'reading');
      if (summary || index === 0) insightActions(root, chapter);
      if (summary) {
        mood(root, stage);
        node('p', Journey.transition(state, stage, chapter), root, 'bridge');
      } else {
        const links = node('div', undefined, root, 'storyLinks');
        if (portrait) {
          for (const id of new Set(portrait.anchors || [portrait.anchor])) if (id) skyLink(links, id);
        } else if (c.badges) {
          const chart = state.data.natal;
          for (const key of c.badges) {
            const name =
              key === 'h1'
                ? '上升' + signName(chart.asc)
                : label(key) + signName(chart.planets[key].longitude);
            skyLink(links, key, name);
          }
        } else if (c.memory) {
          if (c.ids[0])
            skyLink(
              links,
              c.ids[0],
              index === 0 ? '写下 ' + focusText(c.ids[0])[0] + '的回忆' : '查看这段回忆',
            );
        } else if (!c.window) {
          for (const key of c.ids)
            skyLink(links, key, stage === 2 ? focusText(key).slice(0, 2).join(' · ') : null);
        }
        if (c.slider) previewAge(root);
        if (c.window) forecast(root, body, links);
        if (c.natal) button(links, '回看本命落点', () => revisit(0, c.natal), 'skyLink');
        if (
          stage === 0 &&
          index === 0 &&
          (!['档案记录', '示例时间'].includes(state.birth.certainty) ||
            signDistance(state.data.natal.asc) < 1)
        )
          node('small', '时间或坐标有偏差时，上升与宫位可能改变。', root, 'rangeNote');
      }
      const actions = node('div', undefined, root, 'storyActions');
      if (index > 0) {
        const prev = button(actions, '', previousStory, 'round');
        prev.innerHTML = icon('prev');
        prev.setAttribute('aria-label', '上一段导读');
      }
      const next = storyButton(
        actions,
        summary ? '进入' + shortTitles[stage + 1] : c.next || '本章小结',
        advanceStory,
      );
      next.id = 'continueStory';
      const more = node('div', undefined, root, 'storyMore');
      button(
        more,
        stage === 0
          ? '十二宫与星体'
          : ['周期详表', '双轨详表', '记录往事', '逐年查看', '四个方向'][stage - 1],
        () => inspectFromGuide(null),
        'quiet',
      ).id = 'read';
      button(more, '怎么看这章', () => explain(chapter), 'quiet');
    }
  }
  dockActions();
  if (!calm.matches && rotate)
    root.animate(
      [
        { opacity: 0.15, transform: 'translateY(7px)' },
        { opacity: 1, transform: 'none' },
      ],
      { duration: 360, easing: 'ease-out' },
    );
  persist();
}
function explain(chapter) {
  const p = panel(chapterTitles[stage], shortTitles[stage]);
  lead(p, chapter.finding);
  desc(p, chapter.why);
  button(p, '看解读与依据', () => localReading(chapter), 'primary');
  for (const step of chapter.steps) {
    heading(p, step.title);
    desc(p, step.text);
    for (const id of step.ids)
      button(p, focusText(id)[0] + ' · 看依据', () => inspectFromGuide(id), 'subtle');
  }
  hint(p, '占星提供的是象征性读法。你可以保留不同意见，自己的经历由你判断。');
  button(cmd(p), '回到星图', () => $('panel').close(), 'primary');
}
function revisit(chapter, id, backToBook = false) {
  const from = stage;
  go(chapter);
  readingReturn = { stage: from, book: backToBook };
  openReading(findReadingAnchor(id));
  const bar = node('div', undefined, null, 'cmd returnTrail');
  button(bar, '返回' + shortTitles[from], () => $('panel').close());
  $('content').prepend(bar);
}

// The main story action is always reachable, including with large text and compact screens.
const pocket = matchMedia('(max-aspect-ratio:11/10), (max-height:550px) and (orientation:landscape)');
function dockActions() {
  const dock = $('dock');
  const actions = $('story').querySelector('.storyActions');
  if (pocket.matches && actions) dock.append(actions);
}
pocket.addEventListener('change', () => {
  if (state && !atHome()) tellStory();
});
