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
