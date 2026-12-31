const test = require('node:test');
const assert = require('node:assert/strict');
const vm = require('node:vm');
const { readFileSync } = require('node:fs');
const { join } = require('node:path');
const sample = require('../web/sample.json');
const SkyGeometry = require('../web/geometry.js');
const StudyTools = require('../web/study-tools.js');
const context = vm.createContext({
  SkyGeometry,
  StudyTools,
  document: { querySelectorAll: () => [] },
  validSections: (v) => Array.isArray(v) && v.length,
});
for (const name of [
  'icons',
  'chart',
  'placement-guide',
  'visual',
  'field-guide',
  'reading-depth',
  'chart-report',
  'insights',
  'journey',
  'life-book',
  'ai-context',
]) {
  vm.runInContext(readFileSync(join(__dirname, '../web', name + '.js'), 'utf8'), context, {
    filename: name,
  });
}
const {
  Journey: J,
  LifeBook: B,
  AIContext: A,
} = vm.runInContext('({Journey,LifeBook,AIContext})', context);
const now = new Date('2026-04-05T12:00:00Z');
const fresh = () => ({
  ...structuredClone(sample),
  history: {},
  messages: {},
  demo: true,
  focus: '事业',
  visited: [0, 1, 2, 3, 4, 5, 6],
  journey: J.fresh(),
});
test('seven routes connect the whole chart, house, its real lord, and all six introductions', () => {
  const s = fresh();
  const unchanged = JSON.stringify(s.data);
  for (const [focus, house] of Object.entries({
    整体: 1,
    事业: 10,
    财富: 2,
    自我: 1,
    感情: 7,
    家庭: 4,
    回顾: 4,
  })) {
    s.focus = focus;
    const c = J.chapters(s, now);
    assert.equal(c.length, 6);
    for (const [i, chapter] of c.entries()) {
      assert.ok(chapter.steps.length >= 2 && chapter.finding && chapter.why && chapter.bridge);
      assert.doesNotMatch(JSON.stringify(chapter), /undefined|NaN|\[object Object\]/);
      s.journey.ratings[i] = 'no';
      assert.notEqual(J.transition(s, i, chapter), chapter.bridge);
    }
    const { k, dest } = J.link(s.data.natal, house);
    assert.equal(dest, s.data.natal.planets[k].whole_sign_house);
    assert.equal(c[0].steps[2].ids[0], 'h' + house);
    assert.ok(c[0].steps[4].ids.includes(k));
    assert.equal(c[0].steps[0].badges.join(','), 'Sun,Moon,h1');
    assert.ok(c[0].steps.find((v) => v.pair).ids.every((k) => s.data.natal.planets[k]));
    assert.equal(c[2].steps[0].ids.length, 2);
    if (focus === '财富') assert.equal(c[5].steps[1].ids[0], 'p1');
  }
  assert.equal(JSON.stringify(s.data), unchanged);
});
test('UTC window clamps month ends, excludes end, and prefers the chosen ruler', () => {
  const s = fresh();
  s.birth.year = 2028;
  const event = (utc_date, target) => ({ utc_date, aspect: 90, planet: 'Jupiter', target });
  s.data.transits = [
    event('2027-11-29', 'Moon'),
    event('2027-11-30', 'Sun'),
    event('2028-02-28', 'Moon'),
    event('2028-02-29', 'Moon'),
  ];
  const d = new Date('2027-11-30T10:00:00Z');
  s.birth.year = 2027;
  const t = J.windowOf(s, 3, d);
  assert.equal(t.from, '2027-11-30');
  assert.equal(t.end, '2028-02-29');
  assert.equal(t.rows.length, 2);
  assert.equal(t.pick.utc_date, '2028-02-28');
  assert.equal(t.id, 'y1');
  s.journey.months = 12;
  assert.match(J.chapters(s, d)[4].finding, /一年/);
  s.data.transits = [];
  assert.match(J.chapters(s, d)[4].finding, /没有/);
});
test('unavailable historical cycles and zero memories are explained without phantom events', () => {
  const s = fresh();
  s.birth.year = 2095;
  s.data.hypotheses = [];
  s.data.transits = [];
  const cc = J.chapters(s, now);
  assert.match(cc[1].finding, /没有覆盖/);
  assert.equal(cc[3].steps[0].ids.length, 0);
  assert.match(cc[3].steps[0].text, /暂时没有/);
  assert.doesNotMatch(JSON.stringify(cc), /undefined|NaN/);
});
test('notes, counterexamples, chat and future letter have independent consent boundaries', () => {
  const s = fresh();
  s.history[0] = { result: 'mismatch', experience: '私密往事', revealed: true, notedFirst: true };
  s.journey.notes[2] = '私密手记';
  s.journey.ratings[2] = 'no';
  s.journey.signoff = '私人信';
  s.messages[2] = [{ role: 'user', text: '我的对话' }];
  s.messages[6] = [{ role: 'user', text: '旧书稿' }];
  const base = JSON.stringify(A.build(s, 6, null));
  assert.doesNotMatch(base, /私密|私人信|我的对话|旧书稿|不像我|不符合/);
  const notes = JSON.stringify(A.build(s, 6, null, { includeNotes: true }));
  assert.match(notes, /私密手记/);
  assert.match(notes, /不像我/);
  assert.doesNotMatch(notes, /私密往事|我的对话|旧书稿|私人信/);
  const opts = { includeMemories: true, includeNotes: true, includePrior: true };
  const b = A.build(s, 6, null, opts);
  assert.equal(b.retrospective[0].result, 'mismatch');
  assert.equal(b.prior[0].recent[0].text, '我的对话');
  assert.doesNotMatch(JSON.stringify(b), /私人信|旧书稿/);
  s.journey.excluded = [2, 3];
  const limited = A.build(s, 6, null, opts);
  assert.doesNotMatch(JSON.stringify(limited), /私密|私人信|我的对话|旧书稿|不像我|不符合/);
  assert.ok(!limited.zr_l1 && !limited.retrospective);
  const book = JSON.stringify(B.contents(s, now));
  assert.doesNotMatch(book, /私密|我的对话|旧书稿/);
  assert.match(book, /私人信/);
});
test('a skipped chapter cannot masquerade as a completed reading or enter the book brief', () => {
  const s = fresh();
  s.visited = [0, 6];
  s.journey.finished = [0];
  s.journey.notes[5] = 'skip-me';
  const b = A.build(s, 6, null, { includeNotes: true });
  assert.equal(b.journey.length, 1);
  assert.equal(b.journey[0].status, '已小结');
  assert.equal(b.coverage.length, 1);
  assert.ok(!b.transits && !b.themes && !b.profections && !b.zr_l2);
  assert.doesNotMatch(JSON.stringify(b), /skip-me/);
  assert.equal(B.contents(s, now).length, 3);
});
test('do not reveal a blind question prematurely, report a mismatch verbatim in the local book', () => {
  const s = fresh();
  s.history[0] = { experience: '来自过去', result: 'unknown', revealed: false };
  assert.equal(A.build(s, 3, 'm0').selection.memory.claim, undefined);
  assert.match(JSON.stringify(B.contents(s, now)), /尚未揭示/);
  Object.assign(s.history[0], { revealed: true, result: 'mismatch' });
  const local = B.contents(s, now);
  assert.match(JSON.stringify(local), /不符合/);
  assert.match(J.transition(s, 3, J.chapters(s, now)[3]), /不符合/);
});
test('an edited manuscript keeps old responses in the archive but removes stale AI pages', () => {
  const s = fresh();
  const parts = [
    {
      anchor: 'b2',
      title: '书页',
      insight: '旧解读',
      detail: '内容',
      question: '问题',
      evidence: ['一条依据'],
    },
  ];
  s.messages[6] = [{ role: 'assistant', revision: 0, sections: parts }];
  assert.equal(B.contents(s, now)[1].source, 1);
  s.journey.revision++;
  assert.doesNotMatch(JSON.stringify(B.contents(s, now)), /旧解读/);
  assert.equal(s.messages[6].length, 1);
});
test('old archives start safely, new archives validate steps, length, periods and exclusions', () => {
  assert.equal(J.restore().steps.length, 7);
  const input = {
    months: 0,
    steps: [1, 999, 2, -1],
    page: 100,
    notes: { 1: 'a'.repeat(601) },
    ratings: { 0: 'no', 2: 'other' },
    finished: [6, 4, 4, 0, -1],
    excluded: [2, 5, 6],
    signoff: 'letter',
    revision: 3,
  };
  const j = J.restore(input);
  assert.equal(j.steps.join(','), '1,0,2,0,0,0,0');
  assert.equal(j.finished.join(','), '4,0');
  assert.equal(j.excluded.join(','), '2,5');
  assert.equal(j.notes[1].length, 600);
  assert.equal(j.ratings[0], 'no');
  assert.ok(!j.ratings[2]);
  assert.equal(j.months, 0);
  assert.equal(j.signoff, 'letter');
  assert.equal(j.revision, 3);
  assert.equal(J.restore({ months: 100 }).months, 3);
});

const I = vm.runInContext('Insights', context);
test('local reading connects actual placements with everyday examples on every path', () => {
  const s = fresh(),
    chapters = J.chapters(s, now);
  assert.match(chapters[0].finding, /第 10 宫.*月亮.*第 7 宫.*客户/);
  assert.match(chapters[0].insights[0].detail, /木星在第 10 宫/);
  assert.equal(chapters[0].insights[0].anchors[0], 'h10');
  assert.ok(chapters[0].insights[0].anchors.includes('Jupiter'));
  assert.ok(chapters[0].insights[0].anchors.includes('Moon'));
  const stories = new Set();
  for (const focus of Object.keys(J.topics)) {
    s.focus = focus;
    const all = J.chapters(s, now);
    stories.add(all[0].finding);
    for (const { insights } of all) {
      assert.ok(insights.length);
      for (const card of insights) {
        assert.ok(card.insight && card.detail && card.title);
        assert.equal(card.anchors.length, card.evidence.length);
        assert.doesNotMatch(JSON.stringify(card), /undefined|NaN/);
      }
    }
  }
  assert.equal(stories.size, 7);
});
test('the same local logic is applied to new and example charts, including an empty house', () => {
  const s = fresh(),
    c = s.data.natal,
    before = J.chapters(s, now)[0];
  s.demo = false;
  assert.equal(J.chapters(s, now)[0].finding, before.finding);
  const h = Array.from({ length: 12 }, (_, n) => n + 1).find(
    (h) => !SkyGeometry.house(c, h).planets.length,
  );
  assert.match(I.portrait(s, I.lens(s, h))[0].detail, /空宫.*守护/);
  c.planets.Moon.whole_sign_house = 6;
  assert.notEqual(J.chapters(s, now)[0].finding, before.finding);
});
test('only revealed questions enter local review cards', () => {
  const s = fresh();
  s.history[0] = { experience: 'private text', result: 'mismatch', revealed: false };
  const before = J.chapters(s, now)[3].insights;
  assert.equal(before.length, 1);
  s.history[0].revealed = true;
  const after = J.chapters(s, now)[3].insights;
  assert.equal(after.length, 2);
  assert.match(after[0].insight, /不符合 1/);
  assert.ok(!JSON.stringify(before).includes(after[1].insight));
  assert.doesNotMatch(JSON.stringify(after), /private text/);
});
test('full-chart request includes derived facts but no raw birth data or previous writing', () => {
  const s = fresh();
  s.journey.notes[0] = 'private-note';
  s.messages[0] = [{ role: 'assistant', text: 'private-message' }];
  s.history[0] = { experience: 'private-history', revealed: true, result: 'mismatch' };
  for (const engine of ['native', 'browser']) {
    if (engine === 'browser') delete s.data.evidence;
    const payload = A.portrait(s);
    assert.equal(payload.selection.lord, 'Moon');
    assert.equal(payload.selection.house, 10);
    assert.equal(payload.chart_facts['house:10'].lord, 'Moon');
    assert.ok(Object.keys(payload.chart_facts).some((k) => k.startsWith('aspect:')));
    assert.doesNotMatch(
      JSON.stringify(payload),
      /private-|2001-09|Asia\/Shanghai|prior|journey|retrospective|placidus_cusps|"utc"/,
    );
    assert.ok(A.build(s, 5, 'p0').themes);
  }
});
test('cached portrait is local to its theme, chart and time quality', () => {
  const s = fresh(),
    message = {
      role: 'assistant',
      scope: I.portraitScope(s),
      portraitKey: I.portraitKey(s),
      sections: [{ insight: '阅读记录' }],
    };
  s.messages[0] = [message];
  assert.equal(I.cachedPortrait(s), message);
  s.focus = '家庭';
  assert.equal(I.cachedPortrait(s), undefined);
  s.focus = '事业';
  s.birth.certainty = '估计';
  assert.equal(I.cachedPortrait(s), undefined);
  s.birth.certainty = sample.birth.certainty;
  s.data.natal.asc += 1;
  assert.equal(I.cachedPortrait(s), undefined);
});

const R = vm.runInContext('ChartReport', context);
test('all ten planets count exactly once, retaining ties and zero elements', () => {
  const s = fresh(),
    c = s.data.natal;
  const arrange = (arr) =>
    Object.keys(c.planets).forEach((k, i) => {
      c.planets[k].longitude = arr[i] * 30 + 3;
    });
  arrange([0, 1, 2, 3, 4, 5, 6, 8, 9, 10]);
  let f = R.facts(c);
  assert.equal(f.elements.high.map((e) => e.name).join('/'), '火/土/风');
  assert.match(R.distribution(f).title, /并列/);
  for (const group of [f.elements, f.modes, f.polarity]) {
    const keys = group.rows.flatMap((row) => row.keys);
    assert.equal(keys.length, 10);
    assert.equal(new Set(keys).size, 10);
    assert.equal(keys.includes('ASC'), false);
  }
  arrange([0, 0, 0, 0, 0, 0, 0, 0, 0, 0]);
  f = R.facts(c);
  assert.equal(f.elements.low.length, 3);
  assert.match(R.distribution(f).detail, /0 颗/);
  assert.equal(f.same.length, 45);
});
test('only exact networks fitting the orb limits are presented, including the T-square apex', () => {
  const c = fresh().data.natal,
    [a, b, d] = Object.keys(c.planets);
  const has = (title) =>
    R.facts(c).patterns.find((x) => x.title === title && x.keys.join() === [a, b, d].join());
  c.planets[a].longitude = 359;
  c.planets[b].longitude = 179;
  c.planets[d].longitude = 89;
  assert.match(has('T 三角').explain, /水星/);
  c.planets[d].longitude = 96;
  assert.equal(has('T 三角'), undefined);
  c.planets[b].longitude = 119;
  c.planets[d].longitude = 239;
  assert.ok(has('大三角'));
  c.planets[b].longitude = 118;
  c.planets[d].longitude = 241;
  assert.equal(
    R.facts(c).patterns.some((x) => new Set(x.keys).size !== x.keys.length),
    false,
  );
});
test('closest aspect and theme aspect are distinct concepts; local sections carry alternative readings', () => {
  const s = fresh(),
    f = R.facts(s.data.natal);
  const a = J.chapters(s, now)[0].insights;
  assert.ok(a.length >= 9);
  assert.equal(a.find((v) => v.key === 'nearest').pair, [f.pairs[0].n, f.pairs[0].m].join('-'));
  assert.equal(new Set(a.map((v) => v.key)).size, a.length);
  const pairs = a.filter((v) => v.pair);
  assert.equal(new Set(pairs.map((v) => v.pair)).size, pairs.length);
  assert.ok(a.every((v) => v.counter && v.task && v.detail && v.evidence.length > 0));
  assert.match(R.caution(s), /换座/);
  s.data.natal.asc = 195;
  assert.equal(R.caution(s), '');
  s.birth.certainty = '家人回忆';
  assert.match(R.caution(s), /估计/);
});
test('work connects the career and resource rulers without recycling a relationship reading', () => {
  const s = fresh();
  const read = () => J.chapters(s, now)[0].insights.find((x) => x.key === 'work');
  const original = read();
  assert.match(original.insight, /客户/);
  assert.match(original.insight, /沟通和修改/);
  assert.doesNotMatch(original.insight, /亲密关系/);
  assert.ok(original.evidence.some((x) => x.startsWith('天顶')));
  const career = J.link(s.data.natal, 10),
    resources = J.link(s.data.natal, 2);
  const p = s.data.natal.planets[resources.k];
  p.whole_sign_house = career.dest;
  p.longitude = SkyGeometry.house(s.data.natal, career.dest).sign * 30 + 15;
  const shared = read();
  assert.match(shared.insight, /客户/);
  assert.doesNotMatch(shared.insight, /沟通和修改/);
  assert.match(shared.detail, /同一宫/);
});
test('a disputed passage never becomes the opening claim in the book', () => {
  const s = fresh(),
    chapter = J.chapters(s, now)[0];
  s.visited = [0, 6];
  s.journey.reactions[R.responseKey(s, chapter.insights[0])] = 'no';
  const cover = () => B.contents(s, now)[0].paragraphs.join('\n');
  assert.ok(!cover().includes(chapter.steps[0].text));
  assert.match(cover(), /不像我/);
  s.visited.push(1);
  s.journey.reactions.core = 'yes';
  assert.ok(cover().includes(chapter.insights.find((v) => v.key === 'core').insight));
  s.journey.excluded = [0];
  assert.doesNotMatch(cover(), /不像我/);
});
test('per-section reactions are scoped, reversible, and excluded by default from AI', () => {
  const s = fresh(),
    topic = J.chapters(s, now)[0].insights[0];
  const key = R.responseKey(s, topic);
  s.journey.reactions[key] = 'no';
  s.journey.reactions.core = 'yes';
  const book = B.contents(s, now);
  assert.match(JSON.stringify(book), /不像我/);
  const marked = A.build(s, 6, null, { includeNotes: true }).journey[0].reactions;
  assert.equal(marked.length, 2);
  assert.equal(marked[0].response, '不像我');
  assert.equal(A.build(s, 6, null).journey[0].reactions, undefined);
  assert.doesNotMatch(JSON.stringify(A.portrait(s)), /reactions|不像我/);
  const restore = J.restore({ reactions: { ...s.journey.reactions, work: 'invalid', bad: 'yes' } });
  assert.deepEqual({ ...restore.reactions }, { ...s.journey.reactions });
  s.focus = '财富';
  assert.equal(R.responses(s, J.chapters(s, now)[0].insights).length, 1);
  s.journey.excluded = [0];
  assert.doesNotMatch(JSON.stringify(A.build(s, 6, null, { includeNotes: true })), /reactions|不像我/);
  assert.doesNotMatch(JSON.stringify(B.contents(s, now)), /不像我/);
});
test('birthday windows are local and half-open, merge repeated passes and mark truncated coverage', () => {
  const s = fresh(),
    r = s.data.cycles.profections[25];
  const hit = (at, target = r.lord) => ({
    utc_time: at,
    utc_date: at.slice(0, 10),
    planet: 'Saturn',
    target,
    aspect: 90,
  });
  s.data.transits = [
    hit('2026-09-06T01:12:59Z', 'Mars'),
    hit('2026-09-06T01:13:00Z', 'Sun'),
    hit('2026-12-31T18:00:00Z'),
    hit('2027-09-06T01:12:59Z'),
    hit('2027-09-06T01:13:00Z', 'Moon'),
  ];
  const w = StudyTools.birthdayWindow(s, 25);
  assert.equal(w.coverage, 'full');
  assert.equal(w.groups.length, 2);
  assert.equal(w.groups[0].target, r.lord);
  assert.deepEqual(w.groups[0].dates, ['2027-01-01', '2027-09-06']);
  assert.equal(StudyTools.birthdayWindow(s, 24).coverage, 'partial');
  assert.equal(StudyTools.birthdayWindow(s, 12).coverage, 'none');
  assert.equal(StudyTools.birthdayWindow(s, 75), null);
  assert.match(I.yearNote(w), /重复经过/);
  assert.equal(s.data.transits[2].utc_date, '2026-12-31');
});
test('book omits birthday transit context when either related chapter is excluded', () => {
  const s = fresh();
  assert.ok(A.build(s, 1, null).birthday_window);
  assert.ok(A.build(s, 6, null).birthday_window);
  for (const key of [1, 4]) {
    s.journey.excluded = [key];
    assert.equal(A.build(s, 6, null).birthday_window, undefined);
  }
});

test('the chapter readings include local depth tied to chart evidence, without exposing unrevealed memories', () => {
  const s = fresh(),
    all = J.chapters(s, now);
  assert.ok(all[0].insights.every((c) => c.depth?.length));
  for (const i of [1, 2, 4, 5])
    assert.ok(
      all[i].insights.some((c) => c.depth?.length),
      'chapter ' + (i + 1),
    );
  assert.ok(all[3].insights.every((c) => !c.depth));
  for (const ch of all)
    for (const card of ch.insights)
      for (const x of card.depth || []) assert.ok(x.title && x.text.length > 20);
  assert.doesNotMatch(JSON.stringify(all), /undefined|NaN/);
});
