'use strict';

// An event-driven 3D astrolabe. The engraved plate can be composited as
// one plane. Its turned metal rim, raised planets and central gimbal use
// the same perspective camera and are updated only when the view changes.
const instrument = (() => {
  const root = $('stage'),
    sky = $('sky'),
    plate = $('wheel'),
    base = $('plinth');
  let chart = null,
    view = null,
    unit = 1,
    houses = [],
    bodies = [],
    hub = null,
    liftFrame = 0;
  const rimLayers = [
    [354, -53, 'url(#edgeDark)'],
    [360, -49, 'url(#metal)'],
    [362, -44, '#3f302c'],
    [363, -40, 'url(#metal)'],
    [360, -36, '#221e2c'],
    [359, -33, 'url(#metal)'],
    [359, -29, 'url(#flute)'],
    [359, -10, 'url(#metal)'],
    [359, -7, '#563e31'],
    [361, -5, 'url(#metal)'],
    [361, -1, '#111830'],
  ];
  const round = (x) => Math.round(100 * x) / 100;
  const put = (el, q, scale = 1) =>
    el.setAttribute('transform', `translate(${round(q.x)} ${round(q.y)}) scale(${round(scale)})`);
  const pathPoint = (p) => round(p.x) + ' ' + round(p.y);
  function metal(id, colors) {
    return `<linearGradient id="${id}">${colors.map((color, i) => `<stop offset="${(100 * i) / (colors.length - 1)}%" stop-color="${color}"/>`).join('')}</linearGradient>`;
  }
  function buildEdge() {
    base.innerHTML =
      `<defs>
      ${metal('metal', ['#352331', '#dfa358', '#ffedb9', '#aa6932', '#dba75c', '#54312c', '#af753c', '#ffe8a7', '#935334', '#302135'])}
      ${metal('edgeDark', ['#100f24', '#6c443d', '#151427', '#362434', '#151326'])}
      ${metal('flute', ['#140f20', '#71452d', '#422d2d', '#291b26', '#64422c', '#171229'])}
    </defs>` +
      rimLayers.map(([, , fill]) => `<ellipse cx="0" fill="${fill}"/>`).join('') +
      '<path fill="none" stroke="#f8d58c" stroke-width="1.35" opacity=".47"/><path fill="#ffe9b3"/>';
  }
  function drawEdge(camera) {
    // At shallow angles the bottom is hidden. Keep the brass backing in place.
    const elements = base.children;
    rimLayers.forEach(([radius, z], i) => {
      const ellipse = camera.rim(radius, z);
      for (const field of ['cy', 'rx', 'ry']) elements[i + 1].setAttribute(field, round(ellipse[field]));
    });
    let d = '',
      gems = '';
    for (let i = 0; i < 180; i++) {
      const a = i * 2;
      if (Math.sin((a + camera.yaw) * rad) < Math.min(1, 359 / (1050 * camera.s))) continue;
      const p = camera.polar(a, 359, -29),
        q = camera.polar(a, 359, -11);
      d += `M${pathPoint(p)}L${pathPoint(q)}`;
      if (i % 15 === 0) {
        const m = camera.polar(a, 359, -20);
        const size = 4 * camera.zoom;
        gems += `M${pathPoint(m)}m-${size},0l${size},-${size} ${size},${size} -${size},${size}Z`;
      }
    }
    elements[rimLayers.length + 1].setAttribute('d', d);
    elements[rimLayers.length + 2].setAttribute('d', gems);
  }

  function buildFace() {
    const labelGroups = houses.map(({ number, angle, sign }) => {
      const numberArt = `<circle r="23" fill="transparent"/><circle class="medallion" r="16.8"/>
        ${type(0, 0.4, number, 22, '#ffeccc', 'houseDigit')}`;
      return (
        target('h' + number, '第' + number + '宫 · ' + houseThemes[number - 1], numberArt) +
        target(
          'z' + sign,
          signNames[sign] + '座',
          `<circle r="22" fill="transparent"/>${zodiacIcon(sign, 36)}`,
        )
      );
    });
    const stars = bodies.map((b) =>
      target(
        b.key,
        label(b.key),
        planet(b.i, b.key, b.size, '') + type(0, 0, label(b.key), 18, '#fff8e7', 'planet-label'),
      ),
    );
    sky.innerHTML = `<g id="feet" aria-hidden="true">${bodies
      .map(
        (b) => `<g>
      <ellipse rx="${b.size * 0.39}" ry="${b.size * 0.16}" fill="#030416" opacity=".72"/>
      <path fill="none" stroke="#f6cf91" stroke-width="1.2"/>
      <g>${star(5.7)}</g></g>`,
      )
      .join('')}</g>
      <g id="gimbal" aria-hidden="true"><path/><path/><path/><g>${compass()}</g></g>
      <path id="rails" fill="none" stroke="#d3b46f" stroke-opacity=".7" stroke-width="1" aria-hidden="true"/><g id="stones">${stars.join('')}</g><g id="marks">${labelGroups.join('')}</g>`;
    hub = $('gimbal');
    for (const h of houses) {
      h.sector = plate.querySelector(`[data-house="${h.number}"]`);
      h.num = sky.querySelector(`[data-id="h${h.number}"]`);
      h.signEl = sky.querySelector(`[data-id="z${h.sign}"]`);
      h.num.classList.add('houseKey');
      h.num.setAttribute('aria-pressed', 'false');
      h.signEl.classList.add('signKey');
      const names = h.planets.map(([name]) => label(name));
      h.num.setAttribute('aria-description', signNames[h.sign] + '座 · ' + (names.join('、') || '空宫'));
    }
    bodies.forEach((b, i) => {
      b.el = $('stones').children[i];
      b.text = b.el.querySelector('text');
      b.lift = 0;
      b.active = false;
      b.dense = houses[b.number - 1].planets.length >= 4;
      b.el.classList.toggle('packed', b.dense);
      b.foot = $('feet').children[i];
      b.el.dataset.house = b.number;
      b.el.setAttribute('aria-description', '第' + b.number + '宫');
      // Bloom and selection rings are optical effects; only the sphere, label
      // and a finger-sized disc around them intercept taps on a house.
      b.el.querySelector('.upright > circle').setAttribute('r', Math.max(b.dense ? 21 : 28, b.size * 0.46));
    });
  }

  function drawGimbal(cam, depth) {
    const center = cam.project(0, 0, 38 * depth);
    put(hub.lastElementChild, center, center.scale * 0.8);
    for (let i = 0; i < 3; i++) {
      let wire = '';
      const a = i * 2.0944,
        spin = cam.yaw * rad * 0.28;
      for (let j = 0; j <= 52; j++) {
        const t = (j * 2 * Math.PI) / 52;
        const x = 70 * Math.cos(t),
          y = 36 * Math.sin(t);
        const q = cam.project(
          x * Math.cos(a) - y * Math.sin(a),
          x * Math.sin(a) + y * Math.cos(a),
          (38 + 35 * Math.sin(t + spin)) * depth,
        );
        wire += (j ? 'L' : 'M') + pathPoint(q);
      }
      hub.children[i].setAttribute('d', wire);
    }
  }

  // Choose an uncluttered label position while the globes retain their
  // physical coordinates. Resolve text against other labels and the number ring.
  function labelBodies(cam, obstacles) {
    const compact = unit < 0.6;
    for (const b of [...bodies].sort((a, b) => Number(b.active) - Number(a.active))) {
      const { q } = b,
        size = b.size * b.factor,
        font = (compact ? 24 : 18) * cam.zoom;
      const half = label(b.key).length * 0.55 * font,
        near = size * (b.i === 6 ? 0.37 : 0.42) + font * 0.7;
      let choice;
      for (const [dx, dy] of [
        [0, near],
        [0, -near],
        [near + half, 0],
        [-near - half, 0],
        [half * 0.85, near],
        [-half * 0.85, near],
        [half * 0.85, -near],
        [-half * 0.85, -near],
      ]) {
        const x = q.x + dx,
          y = q.y + dy;
        let cost = 0;
        for (const item of obstacles) {
          if (item.body === b) continue;
          const w = half + item.w + 3 - Math.abs(x - item.x),
            h = font * 0.6 + item.h + 2 - Math.abs(y - item.y);
          if (w > 0 && h > 0) cost += w * h;
        }
        if (!choice || cost < choice.cost) choice = { dx, dy, x, y, cost };
        if (cost === 0) break;
      }
      const hidden = choice.cost > font * font * 0.12 && (!b.active || b.dense);
      b.text.classList.toggle('crowded', hidden);
      const f = cam.zoom / b.factor;
      b.text.setAttribute('x', round(choice.dx / b.factor));
      b.text.setAttribute('y', round(choice.dy / b.factor));
      b.text.style.fontSize = round((compact ? 24 : 18) * f) + 'px';
      if (!hidden) obstacles.push({ x: choice.x, y: choice.y, w: half, h: font * 0.6 });
    }
  }
  function draw(cam) {
    if (!chart) return;
    const cameraChanged = view !== cam;
    view = cam;
    const depth = Math.min(1, cam.tilt / 24);
    if (cameraChanged) {
      plate.style.transform = cam.planeTransform(unit);
      $('mist').style.transform = cam.planeTransform(unit);
      drawEdge(cam);
      drawGimbal(cam, depth);
    }
    const obstacles = [];
    const center = cam.project(0, 0, 38 * depth);
    obstacles.push({ ...center, w: 43 * cam.zoom, h: 43 * cam.zoom });
    let rails = '';
    for (const h of houses) {
      const { anchor, number: p, sign: q, f, g } = cam.badges(h.angle);
      if (cameraChanged) {
        put(h.num, p, f);
        put(h.signEl, q, g);
      }
      if (Math.hypot(p.x - anchor.x, p.y - anchor.y) > 11 * cam.zoom) {
        rails += 'M' + pathPoint(anchor) + 'L' + pathPoint(p);
      }
      obstacles.push({ ...p, w: 20 * f, h: 20 * f }, { ...q, w: 16 * g, h: 16 * g });
    }
    if (cameraChanged) $('rails').setAttribute('d', rails);
    const projected = SkyGeometry.portraits(
      bodies,
      cam,
      obstacles.map(({ x, y, w }) => ({ x, y, r: w })),
    );
    for (const b of bodies) {
      const foot = cam.project(b.x, b.y),
        pin = cam.polar(b.angle, 228);
      const q = projected[b.i],
        f = q.factor;
      put(b.el, q, f);
      b.q = q;
      b.factor = f;
      const [shadow, leader, mark] = b.foot.children;
      shadow.setAttribute(
        'transform',
        `translate(${pathPoint(foot)}) scale(${foot.scale} ${foot.scale * cam.c})`,
      );
      leader.setAttribute('d', `M${pathPoint(pin)}L${pathPoint(foot)}L${pathPoint(q)}`);
      put(mark, pin, pin.scale);
      obstacles.push({ ...q, w: b.size * f * 0.43, h: b.size * f * 0.38, body: b });
    }
    labelBodies(cam, obstacles);
    // Painter's order when lines of sight cross at steep camera pitches.
    const ordered = [...bodies].sort((a, b) => a.q.depth - b.q.depth);
    const group = $('stones');
    ordered.forEach(({ el }, i) => {
      if (group.children[i] !== el) {
        if (group.moveBefore) group.moveBefore(el, group.children[i]);
        else group.insertBefore(el, group.children[i]);
      }
    });
  }
  // Animate only the affected levels. A new selection begins at the current
  // height, even if the previous one has not yet settled.
  function liftPlanets() {
    cancelAnimationFrame(liftFrame);
    const start = performance.now();
    const animate = !calm.matches && bodies.some((b) => b.from !== Number(b.active));
    function tick(now) {
      const t = animate ? SkyGeometry.clamp((now - start) / 285, 0, 1) : 1;
      for (const b of bodies) b.lift = b.from + (Number(b.active) - b.from) * (1 - (1 - t) ** 3);
      if (view) draw(view);
      liftFrame = t < 1 ? requestAnimationFrame(tick) : 0;
    }
    tick(start);
  }
  function show(id, others = []) {
    if (!chart) return;
    const number = SkyGeometry.numberFor(chart, id);
    const additional = others.map((k) => SkyGeometry.numberFor(chart, k));
    for (const h of houses) {
      const on = number === h.number || additional.includes(h.number);
      for (const el of [h.sector, h.num, h.signEl]) el.classList.toggle('lit', on);
      h.num.setAttribute('aria-pressed', String(on));
    }
    for (const b of bodies) {
      const lit =
        others.includes(b.key) || (!!number && (chart.planets[id] ? b.key === id : b.number === number));
      b.from = b.lift;
      b.active = lit;
      b.el.classList.toggle('lit', lit);
      b.foot.classList.toggle('lit', lit);
      b.el.classList.toggle('dim', !!number && !lit);
      b.foot.classList.toggle('dim', !!number && !lit);
    }
    plate.classList.toggle('studying', !!number);
    liftPlanets();
  }
  function hover(id) {
    if (!chart) return;
    const n = SkyGeometry.numberFor(chart, id);
    for (const h of houses) {
      h.sector.classList.toggle('warm', n === h.number);
      h.num.classList.toggle('warm', n === h.number);
    }
  }
  function mount(natal) {
    cancelAnimationFrame(liftFrame);
    chart = natal;
    view = null;
    root.classList.toggle('natal', !!chart);
    sky.replaceChildren();
    base.replaceChildren();
    plate.style.removeProperty('transform');
    $('mist').style.removeProperty('transform');
    plate.classList.remove('studying');
    houses = [];
    bodies = [];
    hub = null;
    if (!chart) return;
    unit = root.clientWidth / 840;
    houses = Array.from({ length: 12 }, (_, i) => SkyGeometry.house(chart, i + 1));
    bodies = SkyGeometry.layout(chart);
    buildEdge();
    buildFace();
  }
  new ResizeObserver(() => {
    unit = root.clientWidth / 840;
    if (view) draw(SkyGeometry.camera(view.yaw, view.tilt, view.zoom));
  }).observe(root);
  return {
    draw,
    mount,
    show,
    hover,
    get camera() {
      return view;
    },
    get active() {
      return !!chart;
    },
  };
})();
