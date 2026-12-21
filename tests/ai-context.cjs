const assert = require('node:assert/strict');
const test = require('node:test');
global.SkyGeometry = require('../web/geometry.js');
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
  const data = ids.map((id, i) => build({ ...state, key: 'SECRET' }, i, id));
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
  const payload = build(s, 6, null);
  assert.ok(JSON.stringify(payload).length < 100000);
  assert.equal(JSON.stringify(s), snapshot);
});
