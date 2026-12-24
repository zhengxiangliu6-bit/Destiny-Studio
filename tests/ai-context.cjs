const assert = require('node:assert/strict');
const test = require('node:test');
global.SkyGeometry = require('../web/geometry.js');
global.StudyTools = require('../web/study-tools.js');
const { build } = require('../web/ai-context.js');
const sample = require('../web/sample.json');
const state = {
  ...sample,
  demo: true,
  focus: '财富',
  visited: [0, 1, 2, 3, 4, 5, 6],
  messages: {
    0: [
      { role: 'user', text: '我的问题' },
      { role: 'assistant', text: '此前解读' },
    ],
  },
  history: { 0: { result: 'mismatch', experience: '测试反例' } },
};
test('the seven chapters carry relevant selections, never credential configuration', () => {
  const ids = ['h5', 'f2', 'l0-1', 'm0', 'y2', 'p1', 'b7'];
  const data = ids.map((id, i) =>
    build({ ...state, key: 'SECRET' }, i, id, { includeMemories: true, includePrior: true }),
  );
  assert.equal(data[0].selection.house.number, 5);
  assert.deepEqual(
    data[0].selection.house.planets.map((x) => x[0]),
    ['Neptune', 'Uranus'],
  );
  assert.equal(data[1].selection.major.lord, sample.data.cycles.firdaria[2].lord);
  assert.equal(data[2].selection.lot, 'fortune');
  assert.equal(data[3].selection.memory.result, 'mismatch');
  assert.equal(data[4].selection.year, sample.birth.year + 2);
  assert.ok(data[4].transits.every((x) => x.utc_date.startsWith(String(sample.birth.year + 2))));
  assert.equal(data[5].selection.theme, '财富');
  const final = data[6];
  for (const k of [
    'firdaria',
    'profections',
    'overlaps',
    'zr_l1',
    'zr_l2',
    'retrospective',
    'transits',
    'progressions',
    'themes',
    'coverage',
  ])
    assert.ok(final[k], k);
  assert.equal(final.coverage[0].ai_answered, true);
  assert.equal(final.coverage[1].ai_answered, false);
  assert.equal(final.retrospective[0].result, 'mismatch');
  assert.ok(final.retrospective.slice(1).every((x) => x.result === 'unknown'));
  for (const packet of data) {
    const json = JSON.stringify(packet);
    assert.ok(json.length < 100000);
    assert.ok(!json.includes('SECRET'));
    assert.ok(!Object.hasOwn(packet, 'birth'));
    assert.ok(!Object.hasOwn(packet.natal, 'utc'));
  }
});
test('large previous chats are bounded and do not mutate original data', () => {
  const s = structuredClone(state);
  s.messages = Object.fromEntries(
    Array.from({ length: 7 }, (_, i) => [
      i,
      Array.from({ length: 25 }, () => ({ role: 'assistant', text: '长'.repeat(6000) })),
    ]),
  );
  const snapshot = JSON.stringify(s);
  const payload = build(s, 6, null, { includePrior: true, includeMemories: true });
  assert.ok(JSON.stringify(payload).length < 100000);
  assert.equal(JSON.stringify(s), snapshot);
});
test('current time uses the birth zone and changes exactly on a birthday', () => {
  const before = StudyTools.timeline(state, new Date('2026-09-06T01:12:59Z'));
  const after = StudyTools.timeline(state, new Date('2026-09-06T01:13:00Z'));
  assert.equal(before.annual.age, 24);
  assert.equal(after.annual.age, 25);
  assert.equal(after.annual.house, 2);
  const reference = StudyTools.timeline(state, new Date('2040-01-01T00:00:00Z'));
  assert.equal(reference.today, false);
  assert.equal(reference.time, '2026-01-01T00:00:00');
  assert.equal(reference.annual.age, 24);
});
test('major, minor and lots use half-open civil time intervals', () => {
  const c = sample.data.cycles;
  for (const rows of [c.firdaria, c.firdaria[0].subperiods, c.zr_l1.fortune, c.zr_l2.spirit]) {
    assert.equal(StudyTools.at(rows, rows[1].start), 1);
    assert.equal(StudyTools.at(rows, rows.at(-1).end), -1);
  }
  const s = { ...state, birth: { ...state.birth, year: 2011 } };
  assert.equal(StudyTools.timeline(s, new Date('2011-03-01T00:00:00Z')).major, 'Sun');
  assert.equal(StudyTools.timeline(s, new Date('2011-12-01T00:00:00Z')).major, 'Venus');
});
test('scope prevents other houses, other years and unrequested chapters from resurfacing', () => {
  const sc = (x) => StudyTools.scope(state, 0, x);
  const history = [
    { role: 'assistant', scope: 'h5' },
    { role: 'assistant', scope: 'h7' },
  ];
  assert.equal(StudyTools.latest(history, sc('h5')), 0);
  assert.equal(StudyTools.latest(history, sc('h2')), -1);
  assert.equal(sc('z10'), sc('h5'));
  assert.equal(StudyTools.latest(history, 'y1'), -1);
  assert.equal(StudyTools.scope(state, 6, 'b2'), 'book');
});
test('private notes and prior chapters are opt-in and restricted to the chosen scope', () => {
  const s = structuredClone(state);
  s.history[1] = { experience: '其他年份', result: 'broad', revealed: true };
  s.messages[0] = [{ role: 'assistant', text: '其他宫位', scope: 'h5' }];
  const dump = (stage, id, options) => JSON.stringify(build(s, stage, id, options));
  for (let i = 0; i < 7; i++) {
    const text = dump(i, null);
    assert.doesNotMatch(text, /测试反例|其他年份|其他宫位/);
  }
  assert.doesNotMatch(dump(0, 'h2', { includePrior: true }), /其他宫位/);
  assert.match(dump(0, 'h5', { includePrior: true }), /其他宫位/);
  const selected = dump(3, 'm0', { includeMemories: true });
  assert.match(selected, /测试反例/);
  assert.doesNotMatch(selected, /其他年份/);
  assert.doesNotMatch(dump(4, 'y2', { includeMemories: true }), /测试反例|其他年份/);
  assert.match(dump(6, null, { includePrior: true, includeMemories: true }), /其他年份/);
  s.history[0].revealed = false;
  assert.equal(build(s, 3, 'm0').selection.memory.claim, undefined);
});
test('preserve original questions across a recalculation without trusting arbitrary fields', () => {
  const s = structuredClone(state);
  s.data.hypotheses[0].claim = '旧版已冻结的问题';
  s.data.hypotheses[0].extra = 'ignore';
  const restored = StudyTools.restoreQuestions(s, []);
  assert.equal(restored[0].claim, '旧版已冻结的问题');
  assert.equal(restored[0].extra, undefined);
  assert.ok(restored[0].archived);
  s.data.hypotheses[0].period = '<bad>';
  assert.throws(() => StudyTools.restoreQuestions(s, []));
});

test('draft or blank memories cannot become positive matches in the book or an AI request', () => {
  for (const result of ['concrete', 'mixed', 'broad']) {
    const s = structuredClone(state);
    s.history[0] = { experience: '  ', result, revealed: true };
    assert.equal(StudyTools.verdict(s.history[0]), 'unknown');
    assert.equal(build(s, 3, 'm0').selection.memory.result, 'unknown');
    s.history[0].experience = '一条记录';
    assert.equal(StudyTools.verdict(s.history[0]), result);
    s.history[0].revealed = false;
    assert.equal(StudyTools.verdict(s.history[0]), 'unknown');
  }
  assert.equal(StudyTools.verdict({ experience: '', result: 'mismatch' }), 'mismatch');
});
test('annual profections can continue beyond the first 75 years without inventing a new major', () => {
  const s = structuredClone(state);
  s.birth.year = 2076;
  const after = StudyTools.timeline(s, new Date('2076-09-06T01:13:00Z'));
  assert.equal(after.major, null);
  assert.equal(after.minor, null);
  assert.equal(after.index, -1);
});
