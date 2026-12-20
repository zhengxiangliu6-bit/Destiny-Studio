'use strict';
// All positions use tropical longitude. Decorative radii provide room for conjunctions.
const PI = Math.PI,
  rad = PI / 180,
  gold = '#ffe0a2',
  blue = '#a2cef7';
function xy(a, r) {
  return [Math.cos(a * rad) * r, Math.sin(a * rad) * r];
}
function at(a, r) {
  return xy(a, r)
    .map((n) => n.toFixed(2))
    .join(' ');
}
function ring(r, opacity = 0.5, width = 1, stroke = gold, dash = '') {
  return `<circle r="${r}" fill="none" stroke="${stroke}" opacity="${opacity}" stroke-width="${width}" stroke-dasharray="${dash || 'none'}"/>`;
}
const line = (p, q, color = gold, o = 0.5, w = 1) =>
  `<path d="M${p}L${q}" fill="none" stroke="${color}" stroke-opacity="${o}" stroke-width="${w}"/>`;
const place = (x, y, html) => `<g transform="translate(${x} ${y})">${html}</g>`;
const pole = (a, r, html) => place(...xy(a, r), html);
const point = (r = 2, c = gold) => `<circle r="${r}" fill="${c}"/>`;
function star(r, c = '#fff3cc', halo = true) {
  return `${halo ? `<circle r="${r * 2}" fill="url(#bloom)"/>` : ''}<path transform="scale(${r / 10})" d="M0-11 Q1-1 10 0 Q1 1 0 11 Q-1 1 -10 0 Q-1-1 0-11" fill="${c}"/>`;
}
function engraving(n, a, b, opacity = 0.5, width = 1, skip = 0) {
  let d = '';
  for (let i = 0; i < n; i++)
    if (!skip || i % skip) d += `M${at((i * 360) / n, a)}L${at((i * 360) / n, b)}`;
  return `<path d="${d}" stroke="${gold}" stroke-opacity="${opacity}" stroke-width="${width}"/>`;
}
function type(x, y, s, size = 18, color = gold, cls = '') {
  return `<text x="${x}" y="${y}" font-size="${size}" text-anchor="middle" dominant-baseline="central" fill="${color}" class="${cls}">${s}</text>`;
}
function target(id, name, content, x = 0, y = 0) {
  return `<g class="target" data-id="${id}" role="button" aria-label="${name}" tabindex="0" transform="translate(${x} ${y})"><g class="upright">${content}</g></g>`;
}
function shade(id, stops) {
  return `<radialGradient id="${id}">${stops.map(([pos, c, o]) => `<stop offset="${pos}%" stop-color="${c}" stop-opacity="${o}"/>`).join('')}</radialGradient>`;
}
function defs() {
  return `<defs>
    <filter id="knockout" color-interpolation-filters="sRGB" x="0" y="0" width="100%" height="100%"><feColorMatrix type="matrix" values="1 0 0 0 0  0 1 0 0 0  0 0 1 0 0  4 4 4 0 0"/></filter>
    ${shade('bloom', [
      [0, '#fffbee', 1],
      [10, '#ffe2a8', 0.95],
      [26, '#ffbc54', 0.43],
      [53, '#ff9b42', 0.12],
      [100, '#ff9c45', 0],
    ])}
    ${shade('indigo', [
      [0, '#fff', 1],
      [10, '#b2edff', 0.9],
      [29, '#859fff', 0.4],
      [100, '#6477ff', 0],
    ])}
    ${shade('glass', [
      [0, '#1e2145', 0.4],
      [50, '#030c27', 0.45],
      [78, '#0b132b', 0.8],
      [84, '#1c243d', 0.7],
      [93, '#0d152c', 0.63],
      [99, '#8d7347', 0.2],
      [100, '#ffc273', 0.38],
    ])}
    ${shade('lens', [
      [0, '#ffffef', 1],
      [24, '#ffedbb', 0.9],
      [46, '#eeaa52', 0.45],
      [100, '#dc8439', 0],
    ])}
    <linearGradient id="alloy" x1="0%" x2="90%" y1="0%" y2="100%">
      <stop stop-color="#956734"/><stop offset=".22" stop-color="#fff0c5"/><stop offset=".43" stop-color="#d09758"/><stop offset=".63" stop-color="#ffedb3"/><stop offset=".84" stop-color="#b18046"/><stop offset="1" stop-color="#f6d99c"/>
    </linearGradient>
  </defs>`;
}
function pointer() {
  return `<g transform="translate(0 -360)">
    <path d="M-54 4 Q-18 1 0-28 Q18 1 54 4 M-32 1L0-18 32 1" fill="#171725" fill-opacity=".55" stroke="url(#alloy)" stroke-width="1.1"/>
    <path d="M0-44 L8-6 0 18 -8-6Z" fill="#221b2a" stroke="${gold}" stroke-width="1.35"/>
    <path d="M0-34L3-7 0 9 -3-7Z" fill="url(#alloy)"/>
    ${place(0, -6, star(13))}${place(0, -46, point(1.9))}
  </g>`;
}
function frame() {
  let out =
    `<circle r="360" fill="url(#glass)"/>` +
    ring(376, 0.3, 0.9) +
    ring(369, 0.6, 1.6, gold, '1 6') +
    ring(362, 0.63, 1.1) +
    ring(357, 0.96, 2.6, 'url(#alloy)') +
    ring(352, 0.75) +
    ring(345, 0.44, 0.8) +
    engraving(360, 352, 347, 0.52, 0.85, 5) +
    engraving(72, 352, 341, 0.82, 1.4) +
    ring(338, 0.78, 1.1) +
    ring(281, 0.85, 1.5, 'url(#alloy)') +
    ring(276, 0.65) +
    ring(270, 0.6, 1.5, gold, '1.2 5.6');
  for (let i = 0; i < 12; i++) {
    const a = i * 30;
    out += `<g transform="rotate(${a})">
      <path d="M-6-364L0-376 6-364 0-352Z" fill="#141931" stroke="${gold}" stroke-width="1.2"/>
      ${place(0, -364, i % 3 ? star(5) : point())}
      ${place(92, -343, point(2))}${place(-92, -343, point(2))}
      <path d="M-75-355Q-46-360-35-365L-12-365 M75-355Q46-360 35-365L12-365" stroke="${gold}" stroke-opacity=".65" fill="none"/>
      ${i % 3 === 0 ? pointer() : ''}
    </g>`;
  }
  return out;
}
function zodiacIcon(i, size = 37, color = '#ffe3b2') {
  return `<path d="${zodiacArt[i]}" transform="scale(${size / 48}) translate(-24 -24)" stroke="${color}" fill="none" stroke-width="2.45" stroke-linecap="round" stroke-linejoin="round"/>`;
}
function zodiacBand(offset) {
  let out = '';
  for (let i = 0; i < 12; i++) {
    const a = offset - 30 * i;
    out += line(at(a, 276), at(a, 339), gold, 0.47) + pole(a, 281, point(2.6)) + pole(a, 338, point(2));
    out += pole(a - 6, 310, point(1.25)) + pole(a - 24, 310, point(1.25));
    out += target(
      'z' + i,
      signNames[i] + '座',
      `<circle fill="transparent" r="34"/>${ring(25, 1, 1.1, gold).replace('<circle', '<circle class="chosen"')}${zodiacIcon(i, 36)}`,
      ...xy(a - 15, 310),
    );
  }
  return out;
}
function compass() {
  let rays = '';
  for (let i = 0; i < 8; i++) {
    const l = i % 2 ? 44 : 79;
    rays += `<g transform="rotate(${i * 45})"><path d="M0 0L-7-11L0 -${l}L7-11Z" stroke="#ffdea0" stroke-width=".8" fill="#ffdf9c" fill-opacity=".3"/><path d="M0 0L0 -${l}L6-10Z" fill="url(#alloy)"/></g>`;
  }
  return `<g class="compass">${ring(60, 0.28)}${ring(48, 0.38)}${engraving(72, 52, 55, 0.6)}${ring(33, 0.55)}
    ${rays}<circle r="89" fill="url(#bloom)" class="breath"/>${star(33)}${point(6, '#fffefa')}</g>`;
}
// The sprite atlas is clipped per-cell. Using a shared source keeps every chapter independent of network assets.
function sphere(i, size) {
  const n = size / 2;
  return `<svg overflow="hidden" width="${size}" height="${size}" x="${-n}" y="${-n}" viewBox="${(i % 4) * 180} ${Math.floor(i / 4) * 180} 180 180" class="sphere">
    <image filter="url(#knockout)" href="planets.webp" width="720" height="540" preserveAspectRatio="none"/>
  </svg>`;
}
function planet(i, key, size, title, sub = '') {
  const glow = [0, 2, 3, 4, 5, 6].includes(i) ? 'bloom' : 'indigo';
  return `<circle r="${Math.max(35, size * 0.6)}" fill="transparent"/>
    <circle r="${size * 0.94}" fill="url(#${glow})" opacity="${i === 0 ? 0.94 : 0.43}"/>
    <g class="chosen">${ring(size * 0.61, 0.88, 1.25)}${ring(size * 0.69, 0.85, 1.2, gold, '1 4')}${pole(270, size * 0.61, star(5))}</g>
    ${sphere(i, size)}${title ? type(0, size * 0.49 + 12, title, 18, '#fff4dd', 'planet-label') : ''}
    ${sub ? type(0, size * 0.49 + 36, sub, 17, '#e2ca9d') : ''}`;
}
function aspectList(c) {
  const result = [],
    entries = Object.entries(c.planets);
  entries.forEach(([n, p], i) =>
    entries.slice(i + 1).forEach(([m, q]) => {
      const dist = Math.abs(((p.longitude - q.longitude + 540) % 360) - 180);
      for (const a of [0, 60, 90, 120, 180])
        if (Math.abs(dist - a) <= (a === 60 ? 4 : 6)) {
          result.push({ n, m, a, orb: Math.abs(dist - a) });
          break;
        }
    }),
  );
  return result.sort((a, b) => a.orb - b.orb);
}
function natalWheel(c) {
  const offset = 180 + c.asc;
  const sizes = [64, 53, 34, 44, 43, 61, 79, 40, 39, 34],
    radii = [183, 184, 230, 222, 151, 153, 222, 138, 214, 217];
  const planets = Object.entries(c.planets);
  // Keep the actual angular markers fixed even when a label needs to shift.
  const placed = {};
  planets.forEach(([key, p], i) => {
    const a = offset - p.longitude;
    let best = null;
    for (const shift of [0, -4, 4, -9, 9, -15, 15, -22, 22, -30, 30])
      for (const radius of [radii[i], 221, 139, 183, 103]) {
        const [x, y] = xy(a + shift, radius);
        const cost =
          Math.abs(shift) * 3 +
          Math.abs(radius - radii[i]) * 0.15 +
          Object.values(placed).reduce(
            (tot, q) => tot + Math.pow(Math.max(0, 83 - Math.hypot(x - q.x, (y - q.y) * 0.85)), 2),
            0,
          );
        if (!best || cost < best.cost) best = { x, y, cost, a };
      }
    placed[key] = best;
  });
  let s = frame() + zodiacBand(offset);
  s +=
    ring(224, 0.34, 0.95) +
    ring(181, 0.24, 1.1) +
    ring(138, 0.45, 0.9, gold, '2.5 5') +
    ring(92, 0.28, 0.85);
  for (let i = 0; i < 12; i++) {
    const a = offset - 30 * i;
    s += line(at(a, 236), at(a, 269), gold, 0.27) + pole(a, 269, star(3.8));
  }
  for (let i = 0; i < 36; i++) s += pole(i * 10, 181, point(i % 3 ? 1.3 : 2.3));
  s += '<g class="aspects">';
  for (const { n, m, a } of aspectList(c)) {
    const u = placed[n],
      v = placed[m];
    s += line([u.x, u.y], [v.x, v.y], a === 90 || a === 180 ? '#f9a47d' : '#96ceff', 0.46, 1.15);
  }
  s += '</g>';
  for (const { x, y, a } of Object.values(placed)) {
    s += line([x, y], at(a, 276), gold, 0.53, 1) + pole(a, 274, star(5));
  }
  s += compass();
  planets.forEach(([k], i) => {
    const { x, y } = placed[k];
    s += target(k, label(k), planet(i, k, sizes[i], label(k)), x, y);
  });
  return s;
}
