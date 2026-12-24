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
    const camera = instrument.camera;
    const r = (camera ? $('stage') : canvas).getBoundingClientRect();
    const px = (clientX - r.left) / r.width - 0.5,
      py = (clientY - r.top) / r.height - 0.5;
    const hit = camera ? camera.toPlane(px * 840, py * 840) : { x: px * 840, y: py * 840 };
    const x = (hit.x / 840 + 0.5) * n,
      y = (hit.y / 840 + 0.5) * n;
    if (!Number.isFinite(x + y) || Math.hypot(x - n / 2, y - n / 2) > n * 0.68) return;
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
  const root = $('stage'),
    pointers = new Map(),
    clamp = SkyGeometry.clamp;
  const startPitch = 34;
  let yaw = 0,
    tilt = 0,
    zoom = 1,
    frame = 0,
    dragged = false,
    pinch = 0,
    flat = false;
  let speed = 0,
    lastFrame = 0,
    transition = null;

  function draw() {
    const isNatal = instrument.active;
    if (isNatal) instrument.draw(SkyGeometry.camera(yaw, tilt, zoom));
    else {
      root.style.setProperty('--yaw', yaw + 'deg');
      root.style.setProperty('--tilt', tilt + 'deg');
      root.style.setProperty('--scale', zoom);
    }
    $('scale').value = Math.round(zoom * 100);
  }
  function step(now) {
    frame = 0;
    const dt = clamp(now - lastFrame, 0, 42);
    lastFrame = now;
    if (transition) {
      const t = clamp((now - transition.start) / 400, 0, 1);
      tilt = transition.from + (transition.to - transition.from) * (1 - (1 - t) ** 3);
      if (transition.delta !== undefined) yaw = transition.yaw + transition.delta * (1 - (1 - t) ** 3);
      if (t === 1) transition = null;
    }
    if (!pointers.size && speed) {
      yaw += speed * dt;
      speed *= Math.exp(-dt / 178);
      if (Math.abs(speed) < 0.005) speed = 0;
    }
    draw();
    if (transition || (!pointers.size && speed)) schedule();
  }
  function schedule() {
    if (!frame) frame = requestAnimationFrame(step);
  }
  function stop() {
    speed = 0;
  }
  function scale(z) {
    zoom = clamp(z, 0.75, 1.45);
    schedule();
  }
  function reset() {
    stop();
    transition = null;
    dragged = false;
    yaw = 0;
    tilt = !flat && instrument.active ? startPitch : 0;
    zoom = 1;
    draw();
  }
  function separation() {
    const [a, b] = [...pointers.values()];
    return Math.hypot(a.x - b.x, a.y - b.y);
  }
  function pick(e) {
    const target = e.target.closest('[data-id],[data-pick]');
    return target?.dataset.id || target?.dataset.pick;
  }

  root.addEventListener('pointerdown', (e) => {
    if (e.button !== 0) return;
    stop();
    if (transition) {
      tilt = transition.to;
      transition = null;
      schedule();
    }
    if (!pointers.size) dragged = false;
    pointers.set(e.pointerId, { x: e.clientX, y: e.clientY, t: e.timeStamp });
    if (pointers.size === 2) {
      pinch = separation();
      dragged = true;
    }
    fog.clear(e.clientX, e.clientY, true);
  });
  root.addEventListener('pointermove', (e) => {
    const p = pointers.get(e.pointerId);
    if (!p) return;
    const dx = e.clientX - p.x,
      dy = e.clientY - p.y;
    if (!dragged && Math.hypot(dx, dy) < (e.pointerType === 'touch' ? 7 : 4)) return;
    if (!dragged) instrument.hover(null);
    dragged = true;
    if (!root.hasPointerCapture(e.pointerId)) root.setPointerCapture(e.pointerId);
    root.classList.add('dragging');
    const dt = clamp(e.timeStamp - p.t, 8, 100);
    p.x = e.clientX;
    p.y = e.clientY;
    p.t = e.timeStamp;
    fog.clear(p.x, p.y);
    if (pointers.size > 1) {
      const d = separation();
      scale((zoom * d) / Math.max(1, pinch));
      pinch = d;
      speed = 0;
      return;
    }
    const size = root.clientWidth;
    const move = (dx * 222) / size;
    yaw += move;
    if (!flat) {
      const next = tilt - (dy * 118) / size;
      tilt = instrument.active ? clamp(next, 0, 63) : clamp(next, -42, 54);
    }
    if (instrument.active && !calm.matches) speed = clamp(0.68 * speed + (0.32 * move) / dt, -0.39, 0.39);
    schedule();
  });
  function end(e) {
    if (e.type === 'lostpointercapture' && e.target !== root) return;
    const p = pointers.get(e.pointerId);
    if (!p) return;
    pointers.delete(e.pointerId);
    if (e.type !== 'pointerup' || e.timeStamp - p.t > 74 || !dragged || pointers.size) stop();
    if (!pointers.size) {
      root.classList.remove('dragging');
      if (speed) {
        lastFrame = performance.now();
        schedule();
      }
    }
  }
  for (const event of ['pointerup', 'pointercancel', 'lostpointercapture', 'pointerleave'])
    root.addEventListener(event, end);
  root.addEventListener(
    'wheel',
    (e) => {
      if (!e.ctrlKey) {
        e.preventDefault();
        stop();
        scale(zoom - e.deltaY * 0.0009);
      }
    },
    { passive: false },
  );
  root.addEventListener('click', (e) => {
    const id = pick(e);
    if (!dragged || e.detail === 0) {
      if (id) selectStar(id);
      else if (instrument.active && selected) selectStar(null);
    }
  });
  root.addEventListener('pointerover', (e) => {
    if (e.pointerType !== 'touch' && !pointers.size && !speed) instrument.hover(pick(e));
  });
  root.addEventListener('pointerleave', () => instrument.hover(null));
  root.addEventListener('focusin', (e) => {
    stop();
    instrument.hover(pick(e));
  });
  root.addEventListener('focusout', () => instrument.hover(null));
  root.addEventListener('keydown', (e) => {
    if (['Enter', ' '].includes(e.key) && e.target.matches('.target')) {
      e.preventDefault();
      selectStar(e.target.dataset.id);
      return;
    }
    if (!instrument.active) return;
    const delta = { ArrowUp: 1, ArrowDown: -1 }[e.key];
    if (delta && !flat) {
      e.preventDefault();
      transition = null;
      tilt = clamp(tilt + delta * 6, 0, 63);
      schedule();
    }
  });
  $('scale').oninput = (e) => scale(e.target.value / 100);
  function viewLabel() {
    const name = flat ? '切换至立体视角' : '切换至平面视角';
    $('viewFlat').textContent = name;
    $('viewMode').setAttribute('aria-label', name);
    $('viewMode').title = name;
    $('modeName').textContent = flat ? '立体' : '俯视';
  }
  function changePitch() {
    flat = !flat;
    stop();
    const to = flat ? 0 : startPitch;
    viewLabel();
    if (calm.matches) {
      transition = null;
      tilt = to;
    } else transition = { from: tilt, to, start: performance.now() };
    schedule();
  }
  $('viewFlat').onclick = changePitch;
  $('viewMode').onclick = changePitch;
  function home() {
    if (instrument.active) {
      flat = false;
      viewLabel();
    }
    reset();
  }
  function pointAt(angle) {
    if (!instrument.active || !Number.isFinite(angle) || pointers.size) return;
    stop();
    const delta = SkyGeometry.wrap(72 - angle - yaw + 180) - 180;
    const to = flat ? 0 : Math.min(tilt, 32);
    if (calm.matches) {
      transition = null;
      yaw += delta;
      tilt = to;
    } else transition = { from: tilt, to, start: performance.now(), delta, yaw };
    schedule();
  }
  return { reset, home, stop, pointAt };
})();
