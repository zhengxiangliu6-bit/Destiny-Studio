// Run the browser worker without a DOM or any network access.
const assert = require('node:assert/strict');
const test = require('node:test');
const sample = require('../web/sample.json');
global.importScripts = () => {
  global.Astronomy = require('../web/vendor/astronomy.min.js');
};
require('../web/browser-study.js');

global.fetch = async (path) => {
  assert.equal(path, 'review-prompts.json');
  return { ok: true, json: async () => require('../web/review-prompts.json') };
};
async function calculate(fields) {
  let result;
  global.postMessage = (value) => {
    result = value;
  };
  await global.onmessage({ data: { ...sample.birth, ...fields } });
  return result;
}

test('sample longitudes and calendar cycles agree with the Python fixture', async () => {
  const { study: actual, error } = await calculate({});
  assert.ok(!error, error);
  const expected = sample.data;
  for (const k of ['asc', 'mc', 'fortune', 'spirit']) {
    assert.ok(Math.abs(actual.natal[k] - expected.natal[k]) < 0.01, k);
  }
  for (const [k, p] of Object.entries(actual.natal.planets)) {
    const q = expected.natal.planets[k];
    assert.ok(Math.abs(p.longitude - q.longitude) < 0.01, k);
    assert.equal(p.whole_sign_house, q.whole_sign_house);
  }
  for (const node of ['north', 'south']) {
    const n = actual.natal.nodes[node],
      ref = expected.natal.nodes[node];
    assert.ok(Math.abs(n.longitude - ref.longitude) < 0.01);
    assert.equal(n.whole_sign_house, ref.whole_sign_house);
  }
  for (const [name, p] of Object.entries(actual.natal.planets)) {
    assert.equal(p.speed < 0, expected.natal.planets[name].speed < 0);
  }
  assert.deepEqual(
    actual.hypotheses.map((h) => h.claim),
    expected.hypotheses.map((h) => h.claim),
  );
  assert.equal(actual.transits.length, expected.transits.length);
  assert.equal(actual.progressions.length, expected.progressions.length);
  assert.deepEqual(
    actual.hypotheses.map((x) => x.period),
    expected.hypotheses.map((x) => x.period),
  );
  assert.deepEqual(
    actual.cycles.firdaria.map((t) => t.lord),
    expected.cycles.firdaria.map((t) => t.lord),
  );
  for (const key of ['fortune', 'spirit']) {
    const list = actual.cycles.zr_l2[key];
    assert.equal(list.length, expected.cycles.zr_l2[key].length);
    assert.ok(list.slice(1).every((x, i) => x.start === list[i].end));
  }
});
test('reject invalid wall time and request a choice on a repeated hour', async () => {
  const tz = 'America/New_York';
  assert.match((await calculate({ tz, birth: '2021-03-14T02:30' })).error, /不存在/);
  assert.match((await calculate({ tz, birth: '2021-11-07T01:30' })).error, /重复/);
});

test('civil-day preview samples a short and a long day without leaking assumed angles or houses', async () => {
  const tz = 'America/New_York';
  for (const [birth, hours] of [
    ['2021-03-14', 23],
    ['2021-11-07', 25],
  ]) {
    const { study, error } = await calculate({ mode: 'day', birth, tz });
    assert.ok(!error, error);
    assert.equal(study.minutes, hours * 60);
    assert.equal(Object.keys(study.signs).length, 10);
    assert.doesNotMatch(JSON.stringify(study), /asc|mc|house|profection|UTC|utc|longitude/);
  }
  const skipped = await calculate({ mode: 'day', birth: '2011-12-30', tz: 'Pacific/Apia' });
  assert.match(skipped.error, /不存在/);
});
test('date-only reading retains sign changes, including both possible solar signs', async () => {
  const res = await calculate({ mode: 'day', birth: '2000-03-20', tz: 'UTC' });
  assert.deepEqual(res.study.signs.Sun, ['Pisces', 'Aries']);
});
test('birth review and browser calculation agree on DST and the actual UTC birth', async () => {
  const res = await calculate({ mode: 'verify' });
  assert.equal(Date.parse(res.study.utc), Date.parse(sample.data.natal.utc));
  const ambiguous = { mode: 'verify', birth: '2021-11-07T01:30', tz: 'America/New_York' };
  assert.match((await calculate(ambiguous)).error, /重复/);
  const f = await calculate({ ...ambiguous, fold: 0 }),
    g = await calculate({ ...ambiguous, fold: 1 });
  assert.equal(Date.parse(g.study.utc) - Date.parse(f.study.utc), 3600000);
});
