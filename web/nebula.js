'use strict';
// Build a soft noise field once. A small canvas holds the veil, a second mask
// restores earlier openings when returning to a chapter. No per-frame noise work.
const calm = matchMedia('(prefers-reduced-motion: reduce)');
const fog = (() => {
  const canvas = $('mist'),
    ctx = canvas.getContext('2d'),
    n = 400;
  canvas.width = canvas.height = n;
  let seed = 9383;
  const rnd = () => {
    seed = (seed * 16807) % 2147483647;
    return seed / 2147483647;
  };
  for (let i = 0; i < 95; i++) {
    const s = document.createElement('i'),
      r = 1 + rnd() * 1.95;
    if (i % 9 === 0) s.className = 'flare';
    s.style.cssText = `left:${rnd() * 100}%;top:${rnd() * 93}%;height:${r}px;width:${r}px;animation-duration:${2 + rnd() * 5}s;animation-delay:-${rnd() * 6}s`;
    $('sparkles').append(s);
  }
  const grid = Float32Array.from({ length: 65536 }, rnd);
  function noise(x, y) {
    const a = Math.floor(x),
      b = Math.floor(y),
      k = (a & 255) + 256 * (b & 255);
    let u = x - a,
      v = y - b;
    u = u * u * (3 - 2 * u);
    v = v * v * (3 - 2 * v);
    const f = (i) => grid[i & 65535] * (1 - u) + grid[(i + 1) & 65535] * u;
    return f(k) * (1 - v) + f(k + 256) * v;
  }
  let image;
  function build() {
    image = ctx.createImageData(n, n);
    for (let y = 0, i = 0; y < n; y++)
      for (let x = 0; x < n; x++, i += 4) {
        const d = Math.hypot(x - 200, y - 200) / 200;
        const a = x / 65 + 1.7 * noise(x / 123, y / 148),
          b = y / 70 + 1.4 * noise(y / 124, x / 137);
        let t = 0;
        for (let s = 1; s <= 32; s *= 2) t += (noise(a * s, b * s) * 0.5) / Math.pow(s, 0.86);
        const q = Math.min(1, Math.max(0, (t - 0.37) * 2.4));
        image.data[i] = 100 + q * 110;
        image.data[i + 1] = 125 + q * 40;
        image.data[i + 2] = 238;
        image.data[i + 3] = Math.floor(q * q * 145 * Math.min(1, d * 2.4));
      }
  }
  function wipe(x, y, r) {
    const g = ctx.createRadialGradient(x, y, 0, x, y, r);
    g.addColorStop(0, '#000');
    g.addColorStop(0.32, '#000d');
    g.addColorStop(1, '#0000');
    ctx.globalCompositeOperation = 'destination-out';
    ctx.fillStyle = g;
    ctx.fillRect(x - r, y - r, 2 * r, 2 * r);
    ctx.globalCompositeOperation = 'source-over';
  }
  let trail = null,
    marks;
  function paint(saved) {
    marks = saved;
    trail = null;
    if (!image) build();
    ctx.putImageData(image, 0, 0);
    if (marks.length === 300) ctx.clearRect(0, 0, n, n);
    else for (const pair of marks) wipe(pair[0], pair[1], 63);
  }
  function clear(clientX, clientY, burst = false) {
    if (!marks || !$('clouds').checked) return;
    const r = canvas.getBoundingClientRect(),
      x = ((clientX - r.left) * n) / r.width,
      y = ((clientY - r.top) * n) / r.height;
    if (!burst && trail && Math.hypot(trail[0] - x, trail[1] - y) < 9) return;
    trail = [Math.round(x), Math.round(y)];
    if (marks.length < 300) marks.push(trail);
    wipe(x, y, burst ? 95 : 63);
    if (marks.length === 300) ctx.clearRect(0, 0, n, n);
    if (!calm.matches) {
      const p = document.createElement('b');
      p.style.cssText = `position:absolute;pointer-events:none;z-index:4;left:${clientX}px;top:${clientY}px;border-radius:50%;width:4px;height:4px;background:#fff5d5;box-shadow:1px 1px 6px #f9d598,-6px 8px 12px #e5ae60,5px -8px 8px #e9d9ff`;
      $('app').append(p);
      p.animate(
        [
          { opacity: 0.9 },
          { transform: `translate(${rnd() * 46 - 23}px,-${20 + 30 * rnd()}px) scale(.1)`, opacity: 0 },
        ],
        { duration: 600 },
      ).onfinish = () => p.remove();
    }
  }
  return { paint, clear };
})();

const lens = (() => {
  const stage = $('stage'),
    pointers = new Map();
  let yaw = 0,
    tilt = 0,
    zoom = 1,
    frame = 0,
    dragged = false,
    pinch = 0,
    flat = false;
  function sync() {
    frame = 0;
    stage.style.setProperty('--yaw', yaw + 'deg');
    stage.style.setProperty('--tilt', tilt + 'deg');
    stage.style.setProperty('--scale', zoom);
    $('scale').value = Math.round(zoom * 100);
  }
  function schedule() {
    if (!frame) frame = requestAnimationFrame(sync);
  }
  function scale(z) {
    zoom = Math.max(0.75, Math.min(1.45, z));
    schedule();
  }
  function reset() {
    yaw = 0;
    tilt = 0;
    scale(1);
  }
  function separation() {
    const [a, b] = [...pointers.values()];
    return Math.hypot(a.x - b.x, a.y - b.y);
  }
  stage.addEventListener('pointerdown', (e) => {
    if (e.button !== 0) return;
    if (!pointers.size) dragged = false;
    pointers.set(e.pointerId, { x: e.clientX, y: e.clientY });
    if (pointers.size === 2) {
      pinch = separation();
      dragged = true;
    }
    fog.clear(e.clientX, e.clientY, true);
  });
  stage.addEventListener('pointermove', (e) => {
    const p = pointers.get(e.pointerId);
    if (!p) return;
    const dx = e.clientX - p.x,
      dy = e.clientY - p.y;
    if (!dragged && Math.hypot(dx, dy) < 4) return;
    dragged = true;
    if (!stage.hasPointerCapture(e.pointerId)) stage.setPointerCapture(e.pointerId);
    stage.classList.add('dragging');
    p.x = e.clientX;
    p.y = e.clientY;
    fog.clear(p.x, p.y);
    if (pointers.size === 2) {
      const d = separation();
      scale((zoom * d) / Math.max(1, pinch));
      pinch = d;
      return;
    }
    yaw += (dx * 235) / stage.clientWidth;
    if (!flat) tilt = Math.min(54, Math.max(-42, tilt - (dy * 110) / stage.clientHeight));
    schedule();
  });
  function end(e) {
    pointers.delete(e.pointerId);
    if (!pointers.size) stage.classList.remove('dragging');
  }
  for (const name of ['pointerup', 'pointercancel', 'lostpointercapture', 'pointerleave'])
    stage.addEventListener(name, end);
  stage.addEventListener(
    'wheel',
    (e) => {
      if (!e.ctrlKey) {
        e.preventDefault();
        scale(zoom - e.deltaY * 0.0009);
      }
    },
    { passive: false },
  );
  $('wheel').addEventListener('click', (e) => {
    const el = e.target.closest('.target');
    if (el && (!dragged || e.detail === 0)) selectStar(el.dataset.id);
  });
  $('wheel').addEventListener('keydown', (e) => {
    if (['Enter', ' '].includes(e.key) && e.target.matches('.target')) {
      e.preventDefault();
      selectStar(e.target.dataset.id);
    }
  });
  $('scale').oninput = (e) => scale(e.target.value / 100);
  $('viewFlat').onclick = () => {
    flat = !flat;
    $('viewFlat').textContent = flat ? '切换至立体视角' : '切换至平面视角';
    reset();
  };
  return { reset };
})();
