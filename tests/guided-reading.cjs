const test = require('node:test');
const assert = require('node:assert/strict');
const vm = require('node:vm');
const { readFileSync } = require('node:fs');
const { join } = require('node:path');
const sample = require('../web/sample.json');
global.SkyGeometry = require('../web/geometry.js');
global.StudyTools = require('../web/study-tools.js');
const { build } = require('../web/ai-context.js');

// Exercise the same lexicon, whole-sign lookup and imagery functions used by the browser.
const context = vm.createContext({ SkyGeometry, document: { querySelectorAll: () => [] } });
for (const file of ['icons', 'chart', 'placement-guide', 'visual', 'field-guide', 'reading-depth']) {
  const source = readFileSync(join(__dirname, '../web', file + '.js'), 'utf8');
  vm.runInContext(source, context, { filename: file });
}
const { houseTrail, themeRuler, paths } = context;
const state = { ...sample, focus: '事业', history: {}, messages: {}, visited: [0] };
const chart = sample.data.natal;

test('each of twelve trails shows exactly the residents, the traditional lord and a usable destination', () => {
  const before = JSON.stringify(chart);
  const lords = 'Venus Mars Jupiter Saturn Saturn Jupiter Mars Venus Mercury Moon Sun Mercury'.split(' ');
  for (let h = 1; h <= 12; h++) {
    const cards = houseTrail(chart, h);
    assert.equal(cards[0].anchor, 'h' + h);
    assert.deepEqual(
      Array.from(cards.slice(1, -1), (c) => c.anchor),
      SkyGeometry.house(chart, h).planets.map((p) => p[0]),
    );
    const lord = lords[h - 1];
    assert.equal(cards.at(-1).anchor, lord);
    const destination = chart.planets[lord].whole_sign_house;
    assert.equal(cards.at(-1).destination, destination === h ? null : destination);
    for (const c of cards) {
      assert.ok(c.title && c.tab && c.insight && c.question);
      assert.equal(c.evidence.length, c.anchors.length);
      assert.ok(c.anchors.every((a) => SkyGeometry.numberFor(chart, a)));
    }
  }
  assert.equal(JSON.stringify(chart), before);
});

test('the demo follows Neptune, Uranus and Saturn to house nine, and the empty house two to Mars', () => {
  const trail = houseTrail(chart, 5);
  assert.deepEqual(
    Array.from(trail, (c) => c.anchor),
    ['h5', 'Neptune', 'Uranus', 'Saturn'],
  );
  assert.deepEqual(Array.from(trail.at(-1).anchors), ['h5', 'Saturn', 'h9']);
  assert.match(trail[1].factors[0][1], /现代占星/);
  assert.match(trail[1].insight, /创作灵感/);
  assert.match(trail[2].insight, /打破惯例/);
  const empty = houseTrail(chart, 2);
  assert.equal(empty.length, 2);
  assert.match(empty[0].detail, /空宫/);
  assert.equal(empty[1].anchor, 'Mars');
  assert.equal(empty[1].destination, 3);
});

test('a lord in its own house never offers an endless link back to itself', () => {
  const c = structuredClone(chart);
  Object.assign(c.planets.Venus, { whole_sign_house: 1, longitude: 190 });
  const end = houseTrail(c, 1).at(-1);
  assert.equal(end.destination, null);
  assert.match(end.title, /本宫/);
  assert.deepEqual(Array.from(end.anchors), ['h1', 'Venus']);
});

test('topic images come from the chart and the selected topic reaches the model even after switching', () => {
  const guide = [0, 1, 2, 3].map((i) => themeRuler(chart, i));
  assert.deepEqual(guide, ['Moon', 'Mars', 'Mars', 'Saturn']);
  assert.match(paths(sample.data), /财富 · 火星/);
  const other = { ...chart, asc: 1 };
  assert.equal(themeRuler(other, 1), 'Venus');
  assert.notEqual(paths({ natal: other }), paths(sample.data));
  assert.equal(build(state, 5, 'p1').focus, '财富');
  assert.equal(build(state, 5, 'p1').selection.theme, '财富');
  assert.equal(build(state, 5, null).selection.id, 'p0');
  assert.equal(state.focus, '事业');
});

test('same-sign lots are flagged in both the timing chapter and summary', () => {
  const s = structuredClone(state);
  s.data.natal.spirit = s.data.natal.fortune + 1;
  for (const stage of [2, 6]) {
    assert.equal(build(s, stage, null).shared_lot_sign, true);
    assert.equal(build(state, stage, null).shared_lot_sign, false);
  }
});
test('repeat passes stay together with all original UTC dates', () => {
  const hits = sample.data.transits.filter((t) => t.utc_date.startsWith('2026'));
  const groups = StudyTools.transitGroups(hits);
  assert.equal(hits.length, 11);
  assert.equal(groups.length, 9);
  assert.equal(groups.flatMap((g) => g.dates).length, hits.length);
  assert.deepEqual(
    groups.find((g) => g.planet === 'Jupiter' && g.target === 'Moon' && g.aspect === 90).dates,
    ['2026-01-24', '2026-04-25'],
  );
});
test('an archived question stays linked to its original year even with only chat and no note', () => {
  const s = { ...state, messages: { 3: [{ role: 'assistant', text: '既有对话', scope: 'm0' }] } };
  const restored = StudyTools.restoreQuestions(s, []);
  assert.equal(restored[0].archived, true);
  assert.equal(restored[0].period, s.data.hypotheses[0].period);
});
test('all ten body symbols have a distinct situated prompt for every house', () => {
  const keys = [
    'Sun',
    'Moon',
    'Mercury',
    'Venus',
    'Mars',
    'Jupiter',
    'Saturn',
    'Uranus',
    'Neptune',
    'Pluto',
  ];
  const prompts = new Set();
  for (let h = 1; h <= 12; h++) {
    for (const key of keys) {
      const question = context.placementQuestion(h, key);
      assert.match(question, /？$/);
      prompts.add(question);
    }
  }
  assert.equal(prompts.size, 120);
  assert.match(houseTrail(chart, 5)[1].question, /作品/);
  assert.match(houseTrail(chart, 5)[2].question, /打破惯例/);
});

test('each house explains its field and gives a concrete example, even when empty', () => {
  const domains = [
    '外在气质',
    '收入',
    '信息',
    '家庭',
    '恋爱',
    '每天',
    '伴侣',
    '借贷',
    '高等教育',
    '职业',
    '朋友',
    '独处',
  ];
  const examples = new Set();
  for (let h = 1; h <= 12; h++) {
    const [intro] = houseTrail(chart, h);
    assert.ok(intro.insight.includes(domains[h - 1]), 'house ' + h);
    assert.match(intro.insight, /宫看/);
    assert.ok(intro.example.length >= 20);
    examples.add(intro.example);
    assert.equal(intro.residents.length, SkyGeometry.house(chart, h).planets.length);
    if (!intro.residents.length) assert.match(intro.detail, /空宫.*宫主星/);
  }
  assert.equal(examples.size, 12);
});

test('every planet-house pair gives an interpretation and example before the optional question', () => {
  const summaries = new Set(),
    explanations = new Set();
  for (let h = 1; h <= 12; h++) {
    for (const key of Object.keys(chart.planets)) {
      const c = structuredClone(chart);
      const sign = SkyGeometry.house(c, h).sign;
      const point = c.planets[key];
      Object.assign(point, { whole_sign_house: h, longitude: sign * 30 + 3 });
      const trail = houseTrail(c, h);
      const fromHouse = trail.slice(1, -1).find((card) => card.anchor === key);
      const direct = context.placementCard(key, point, c);
      assert.deepEqual(fromHouse, direct);
      assert.equal(trail[0].residents.find((card) => card.anchor === key).insight, direct.insight);
      assert.equal(direct.anchors[1], 'h' + h);
      assert.ok(direct.title.endsWith('落第 ' + h + ' 宫'));
      assert.ok(direct.insight.length >= 10 && direct.detail.length >= 30);
      assert.doesNotMatch(direct.insight + direct.detail, /？|undefined|必然|注定|一定会/);
      assert.match(direct.question, /？$/);
      summaries.add(direct.insight);
      explanations.add(direct.detail);
    }
  }
  assert.equal(summaries.size, 120);
  assert.equal(explanations.size, 120);
});
test('a resident lord differs from a lord living elsewhere and a sign never changes membership', () => {
  const empty = houseTrail(chart, 2);
  assert.equal(empty[0].residents.length, 0);
  assert.match(empty[0].detail, /火星.*第 3 宫/);
  const h5 = houseTrail(chart, SkyGeometry.numberFor(chart, 'z10'));
  assert.equal(h5[0].residents.length, 2);
  assert.ok(h5[0].residents.every((c) => c.anchor !== 'Saturn'));
  assert.equal(h5.at(-1).anchor, 'Saturn');
  assert.equal(h5.at(-1).destination, 9);
});

const D = vm.runInContext('ReadingDepth', context);
test('all 120 sign readings are distinct and body-specific, in addition to the existing house corpus', () => {
  const values = [];
  for (const k of Object.keys(chart.planets)) {
    for (let i = 0; i < 12; i++) {
      const c = structuredClone(chart);
      c.planets[k].longitude = i * 30 + 3;
      const text = D.body(k, c.planets[k]);
      assert.ok(text.length >= 38, k + ' ' + i);
      values.push(text);
      const sections = D.planet(c, k);
      assert.equal(sections[0].text.startsWith(text), true);
      assert.ok(sections.some((x) => x.title === '守护星与表达条件'));
      assert.doesNotMatch(JSON.stringify(sections), /undefined|NaN/);
    }
  }
  assert.equal(new Set(values).size, 120);
});
test('every distinct planet pair has a topic for every supported aspect, independent of order', () => {
  const keys = Object.keys(chart.planets);
  const values = new Set();
  for (let i = 0; i < keys.length; i++)
    for (let j = i + 1; j < keys.length; j++) {
      const n = keys[i],
        m = keys[j],
        topic = D.aspect(chart, { n, m, a: 0, orb: 1 }).text.split('。')[0];
      values.add(topic);
      for (const a of [0, 60, 90, 120, 180]) {
        const v = D.aspect(chart, { n, m, a, orb: 1 });
        const reversed = D.aspect(chart, { n: m, m: n, a, orb: 1 });
        assert.match(reversed.text, new RegExp(topic.replace(/[.*+?^${}()|[\]\\]/g, '\\$&')));
        assert.doesNotMatch(v.text, /undefined|NaN/);
      }
    }
  assert.equal(values.size, 45);
});
test('full local report follows the actual chart and produces meaningful depth without mutating it', () => {
  const c = structuredClone(chart),
    before = JSON.stringify(c);
  const sections = [
    ...D.profile(c),
    ...D.structure(c),
    ...Object.keys(c.planets).flatMap((k) => D.planet(c, k)),
    ...Array.from({ length: 12 }, (_, i) => D.houseInfo(c, i + 1)).flat(),
    ...D.topics.flatMap((t, i) => D.theme(c, i)),
    ...D.nodes(c),
  ];
  assert.ok(sections.length > 95);
  assert.ok(sections.reduce((n, s) => n + s.text.length, 0) > 10000);
  assert.doesNotMatch(JSON.stringify(sections), /undefined|NaN/);
  assert.equal(JSON.stringify(c), before);
  const old = D.theme(c, 0)[1].text;
  c.planets.Moon.whole_sign_house = 10;
  assert.notEqual(D.theme(c, 0)[1].text, old);
});
