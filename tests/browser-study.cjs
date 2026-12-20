// Run the browser worker without a DOM or any network access.
const assert = require('node:assert/strict');
const test = require('node:test');
const sample = require('../web/sample.json');
global.importScripts = () => {
  global.Astronomy = require('../web/vendor/astronomy.min.js');
};
require('../web/browser-study.js');

function calculate(fields) {
  let result;
  global.postMessage = (value) => {
    result = value;
  };
  global.onmessage({ data: { ...sample.birth, ...fields } });
  return result;
}

test('sample longitudes and calendar cycles agree with the Python fixture', () => {
  const { study: actual, error } = calculate({});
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
test('reject invalid wall time and request a choice on a repeated hour', () => {
  const tz = 'America/New_York';
  assert.match(calculate({ tz, birth: '2021-03-14T02:30' }).error, /不存在/);
  assert.match(calculate({ tz, birth: '2021-11-07T01:30' }).error, /重复/);
});
