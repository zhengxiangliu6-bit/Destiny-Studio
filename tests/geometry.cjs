const test = require('node:test');
const assert = require('node:assert/strict');
const G = require('../web/geometry.js');
const chart = require('../web/sample.json').data.natal;
const near = (x, y) => assert.ok(Math.abs(x - y) < 1e-7, `expected ${x} ≈ ${y}`);

test('all 12 whole-sign sectors map to the same house as their signs and members', () => {
  const seen = new Set();
  for (let i = 1; i <= 12; i++) {
    const h = G.house(chart, i);
    assert.equal(h.sign, (6 + i - 1) % 12);
    assert.equal(G.numberFor(chart, 'h' + i), i);
    assert.equal(G.numberFor(chart, 'z' + h.sign), i);
    for (const [name, p] of h.planets) {
      assert.equal(G.numberFor(chart, name), i);
      assert.equal(Math.floor(p.longitude / 30), h.sign);
      assert.ok(!seen.has(name));
      seen.add(name);
    }
  }
  assert.equal(seen.size, 10);
  assert.deepEqual(G.house(chart, 2).planets, []);
  assert.deepEqual(
    G.house(chart, 5).planets.map(([name]) => name),
    ['Neptune', 'Uranus'],
  );
  for (const invalid of ['h0', 'h13', 'z12', null]) assert.equal(G.numberFor(chart, invalid), 0);
});

test('sign and house wrap correctly on both sides of the vernal point and exact cusps', () => {
  for (const asc of [0, 29.999999, 30, 90, 156.1, 270, 330, 359.999999]) {
    const c = { asc, planets: {} };
    for (let i = 0; i < 12; i++) {
      const sign = (i + Math.floor(asc / 30)) % 12;
      assert.equal(G.numberFor(c, 'z' + sign), i + 1);
      const h = G.house(c, i + 1);
      near(G.wrap(180 + asc - h.angle), 30 * sign + 15);
    }
  }
});

test('clustered portraits keep their sector and the unshifted longitude of every pin', () => {
  const cluster = { asc: 0, planets: {} };
  Object.keys(chart.planets).forEach((name, i) => {
    cluster.planets[name] = {
      whole_sign_house: 1,
      longitude: i === 0 ? 0 : i === 1 ? 29.99999 : 14 + i * 0.09,
    };
  });
  for (const c of [chart, cluster]) {
    const before = JSON.stringify(c);
    const bodies = G.layout(c);
    assert.equal(bodies.length, 10);
    for (const b of bodies) {
      const h = G.house(c, b.number);
      assert.ok(
        Math.abs(G.wrap((Math.atan2(b.y, b.x) * 180) / Math.PI - h.angle + 180) - 180) <= 15.00000001,
      );
      near(G.wrap(180 + c.asc - b.angle), c.planets[b.key].longitude);
      assert.ok(b.z > 0 && Math.hypot(b.x, b.y) < 228);
    }
    assert.equal(JSON.stringify(c), before);
  }
});

function everyView(check) {
  for (const yaw of [-377, -19, 0, 90, 234.56])
    for (const tilt of [0, 12, 34, 49, 63])
      for (const zoom of [0.75, 1, 1.45]) check(G.camera(yaw, tilt, zoom));
}
test('touch-to-plane inversion and cloud erasure match each inclined sector', () => {
  everyView((cam) => {
    for (let n = 1; n <= 12; n++) {
      const { angle } = G.house(chart, n);
      for (const radius of [80, 228, 256, 309, 340]) {
        const screen = cam.polar(angle, radius);
        const ground = cam.toPlane(screen.x, screen.y);
        near(ground.x, radius * Math.cos((angle * Math.PI) / 180));
        near(ground.y, radius * Math.sin((angle * Math.PI) / 180));
      }
    }
  });
});

test('top and underside of the brass rim agree with the projected disc at all angles', () => {
  everyView((cam) => {
    for (const [radius, z] of [
      [360, 0],
      [354, -53],
      [359, -29],
    ]) {
      const e = cam.rim(radius, z);
      for (let a = 0; a < 360; a += 15) {
        const q = cam.polar(a, radius, z);
        near((q.x / e.rx) ** 2 + ((q.y - e.cy) / e.ry) ** 2, 1);
      }
    }
  });
  const tilted = G.camera(0, 45, 1);
  assert.ok(tilted.project(0, 175).scale > tilted.project(0, -175).scale);
  assert.ok(tilted.project(0, 0, 60).y < tilted.project(0, 0, 0).y);
});

test('raised number and zodiac hit areas stay separate at the far edge', () => {
  everyView((cam) => {
    for (let a = 0; a < 360; a += 3) {
      const { number, sign, f, g } = cam.badges(a);
      const gap = Math.hypot(number.x - sign.x, number.y - sign.y);
      assert.ok(gap > 23 * f + 22 * g, `overlap at ${a}°, tilt ${cam.tilt}°`);
    }
  });
});

test('seven same-house bodies fan out without moving their anchors or hit targets', () => {
  const clustered = structuredClone(chart);
  Object.entries(clustered.planets)
    .slice(0, 7)
    .forEach(([, p], i) => {
      p.longitude = 180 + 14 + i * 0.12;
      p.whole_sign_house = 1;
    });
  const bodies = G.layout(clustered)
    .slice(0, 7)
    .map((b) => ({ ...b, lift: 1, dense: true }));
  const saved = JSON.stringify(bodies);
  everyView((cam) => {
    const center = cam.project(0, 0, 38 * Math.min(1, cam.tilt / 24));
    const fixed = [{ ...center, r: 43 * cam.zoom }];
    for (let n = 1; n <= 12; n++) {
      const marks = cam.badges(G.house(clustered, n).angle);
      fixed.push({ ...marks.number, r: 20 * marks.f }, { ...marks.sign, r: 16 * marks.g });
    }
    const positions = G.portraits(bodies, cam, fixed);
    for (const [i, p] of positions.entries()) {
      for (const q of [...positions.slice(0, i), ...fixed]) {
        const separation = Math.hypot(p.x - q.x, p.y - q.y) / (p.r + q.r);
        assert.ok(separation > 0.89, `separation ${separation} for pitch ${cam.tilt} and yaw ${cam.yaw}`);
      }
    }
    assert.equal(JSON.stringify(bodies), saved);
  });
});
