'use strict';

// Camera space uses the same units as the SVG engraving. +z points to the
// observer. The plate, the machined edge and the raised markers share a lens.
const SkyGeometry = (() => {
  const rad = Math.PI / 180;
  const distance = 1050;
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
  const radii = [164, 166, 197, 173, 136, 119, 184, 120, 184, 199];
  const heights = [59, 42, 26, 38, 32, 48, 52, 23, 41, 25];
  const sizes = [65, 52, 34, 45, 42, 60, 76, 40, 38, 34];
  const wrap = (n, m = 360) => ((n % m) + m) % m;
  const clamp = (x, lo, hi) => Math.min(hi, Math.max(lo, x));

  function house(chart, number) {
    const sign = wrap(Math.floor(chart.asc / 30) + number - 1, 12);
    // Displaced portraits, screen position and camera rotation never determine membership.
    const planets = Object.entries(chart.planets)
      .filter(([, p]) => p.whole_sign_house === number)
      .sort((a, b) => a[1].longitude - b[1].longitude);
    return { number, sign, planets, angle: 180 + chart.asc - 30 * sign - 15 };
  }
  function numberFor(chart, id) {
    if (!id) return 0;
    if (/^h([1-9]|1[012])$/.test(id)) return +id.slice(1);
    if (/^z([0-9]|1[01])$/.test(id)) return wrap(+id.slice(1) - Math.floor(chart.asc / 30), 12) + 1;
    return chart.planets[id]?.whole_sign_house || 0;
  }
  function layout(chart) {
    const placed = [];
    keys.forEach((key, i) => {
      const planet = chart.planets[key];
      const angle = 180 + chart.asc - planet.longitude,
        number = planet.whole_sign_house;
      const offset = planet.longitude % 30;
      let best;
      // Search in the planet's own sector first. A leader always points
      // back to the unshifted ecliptic angle, including in a conjunction.
      for (const shift of [0, 4, -4, 9, -9, 14, -14, 19, -19, 24, -24]) {
        if (shift && (offset - shift < 1 || offset - shift > 29)) continue;
        const a = (angle + shift) * rad;
        for (const radius of [radii[i], 199, 140, 101, 174]) {
          const x = radius * Math.cos(a),
            y = radius * Math.sin(a);
          let cost = Math.abs(shift) * 4 + Math.abs(radius - radii[i]) * 0.21;
          for (const q of placed) {
            const gap = Math.hypot(x - q.x, (y - q.y) * 0.84);
            cost += Math.max(0, (sizes[i] + q.size) * 0.37 + 29 - gap) ** 2;
          }
          if (!best || cost < best.cost) best = { x, y, cost };
        }
      }
      placed.push({ i, key, number, angle, x: best.x, y: best.y, z: heights[i], size: sizes[i] });
    });
    return placed;
  }

  function camera(yaw, tilt, zoom = 1) {
    const s = Math.sin(tilt * rad),
      c = Math.cos(tilt * rad);
    const u = Math.cos(yaw * rad),
      v = Math.sin(yaw * rad);
    const dy = (-zoom * 348 * 348 * s * c) / distance;
    // Rotate around z, then pitch about the horizontal axis and divide by depth.
    function eye(x, y, z = 0) {
      const depth = y * s + z * c,
        scale = (zoom * distance) / (distance - depth);
      return { x: x * scale, y: (y * c - z * s) * scale + dy, depth, scale };
    }
    function project(x, y, z = 0) {
      return eye(u * x - v * y, v * x + u * y, z);
    }
    function polar(angle, r, z = 0) {
      return project(r * Math.cos(angle * rad), r * Math.sin(angle * rad), z);
    }
    // The far side foreshortens rapidly. The two upright badges share a
    // radial line, but never a tap target. Raise that rail at steep angles.
    function badges(angle) {
      const anchor = polar(angle, 256),
        edge = polar(angle, 309);
      const dx = edge.x - anchor.x,
        dy = edge.y - anchor.y;
      const length = Math.hypot(dx, dy);
      const f = 0.65 * zoom + 0.35 * anchor.scale,
        g = 0.35 * zoom + 0.65 * edge.scale;
      const rise = Math.max(0, (tilt - 34) * 1.38) * Math.max(0, -Math.sin(rad * (angle + yaw))) * zoom;
      const gap = Math.max(length, 23 * f + 23 * g);
      const at = (t) => ({ x: anchor.x + (dx * t) / length, y: anchor.y + (dy * t) / length });
      return { anchor, number: at(rise), sign: at(rise + gap), f, g };
    }
    // Exact ellipse of a circular rim, including the perspective centre shift.
    function rim(r, z) {
      const h = distance - z * c,
        a = h * h - r * r * s * s;
      const y = (r * r * c * s - z * s * h) / a;
      return {
        cy: dy + zoom * distance * y,
        rx: (zoom * distance * r) / Math.sqrt(a),
        ry: (zoom * distance * r * (distance * c - z)) / a,
      };
    }
    function planeTransform(unit) {
      return `translateY(${dy * unit}px) scale(${zoom}) perspective(${unit * distance}px) rotateX(${tilt}deg) rotateZ(${yaw}deg)`;
    }
    // Invert at z=0 to map a touch through the camera to the cloud layer.
    function toPlane(x, y) {
      const ny = (y - dy) / zoom;
      const ry = ny / (c + (ny * s) / distance);
      const rx = (x * (1 - (ry * s) / distance)) / zoom;
      return { x: rx * u + ry * v, y: ry * u - rx * v };
    }
    return { project, polar, badges, eye, rim, planeTransform, toPlane, tilt, yaw, zoom, s, c };
  }
  // Screen-space separation only moves the portraits. The actual contacts on
  // the degree ring and each portrait's foot in the sector remain fixed.
  function portraits(bodies, cam, fixed) {
    const depth = Math.min(1, cam.tilt / 24);
    const result = bodies.map((b) => {
      const q = cam.project(b.x, b.y, (b.z + b.lift * 17) * depth);
      const size = q.scale * (1 + b.lift * 0.11) * (1 - Math.max(0, cam.tilt - 38) * 0.004);
      const factor = b.dense ? size * clamp(39 / b.size, 0.61, 0.93) : size;
      return { ...q, factor, r: Math.max(17 * cam.zoom, b.size * factor * 0.43) + 3 * cam.zoom };
    });
    // Rebuild from the camera every time to avoid drift during spin or zoom.
    function separate(a, b, mobile) {
      const dx = a.x - b.x,
        dy = a.y - b.y;
      const sum = a.r + b.r;
      if (dx * dx + dy * dy >= sum * sum) return false;
      const d = Math.hypot(dx, dy),
        push = (sum - d) * (mobile ? 0.5 : 1);
      const x = d ? (dx * push) / d : push,
        y = d ? (dy * push) / d : 0;
      a.x += x;
      a.y += y;
      if (mobile) {
        b.x -= x;
        b.y -= y;
      }
      return push > 0.1;
    }
    for (let i = 0; i < 16; i++) {
      let changed = false;
      for (let j = 0; j < result.length; j++) {
        const a = result[j];
        for (let k = 0; k < j; k++) if (separate(a, result[k], true)) changed = true;
        for (const other of fixed) if (separate(a, other, false)) changed = true;
      }
      if (!changed) break;
    }
    return result;
  }
  return { camera, house, numberFor, layout, portraits, wrap, clamp };
})();
if (typeof module !== 'undefined') module.exports = SkyGeometry;
