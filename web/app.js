'use strict';
let state = null,
  stage = 0,
  selected = null,
  sample,
  busy = false;
const isLocal =
  document.documentElement.dataset.engine !== 'browser' &&
  ['127.0.0.1', 'localhost'].includes(location.hostname);
// The Python service can supply AI even on Windows without a native ephemeris wheel.
let browserChart = !isLocal;
const runtimeReady = isLocal
  ? fetch('/api/runtime', { cache: 'no-store' })
      .then(async (r) => {
        if (r.ok) browserChart = (await r.json()).engine === 'browser';
      })
      .catch(() => {})
  : Promise.resolve();
const audioScene = (() => {
  let ctx,
    bus,
    active = false;
  function tone(f, delay, hold, volume) {
    const start = ctx.currentTime + delay,
      osc = ctx.createOscillator(),
      gain = ctx.createGain();
    osc.frequency.value = f;
    osc.connect(gain);
    gain.connect(bus);
    gain.gain.setValueAtTime(0, start);
    gain.gain.linearRampToValueAtTime(volume, start + 0.12);
    gain.gain.exponentialRampToValueAtTime(0.0001, start + hold);
    osc.start(start);
    osc.stop(start + hold);
  }
  function chime(n = 0) {
    if (!active) return;
    const f = [293.66, 329.63, 440, 493.88, 587.33][n % 5];
    tone(f, 0, 3, 0.065);
    tone(1.5 * f, 0.14, 2, 0.025);
  }
  function toggle() {
    if (!window.AudioContext) return notice('当前浏览器不支持音效');
    if (!ctx) {
      ctx = new AudioContext();
      bus = ctx.createGain();
      bus.gain.value = 0;
      bus.connect(ctx.destination);
      [73.42, 110, 146.83, 147.01, 220, 293.66].forEach((f, i) => {
        const o = ctx.createOscillator(),
          g = ctx.createGain();
        o.frequency.value = f;
        g.gain.value = 0.018 / (1 + i * 0.4);
        o.connect(g);
        g.connect(bus);
        o.start();
      });
    }
    active = !active;
    ctx.resume();
    bus.gain.setTargetAtTime(active ? 0.7 : 0, ctx.currentTime, 0.15);
    $('sound').innerHTML = icon(active ? 'sound' : 'mute');
    $('sound').setAttribute('aria-pressed', String(active));
    $('sound').setAttribute('aria-label', ($('sound').title = active ? '关闭星空音效' : '开启星空音效'));
    chime(stage);
  }
  document.addEventListener('visibilitychange', () => {
    if (ctx && active) document.hidden ? ctx.suspend() : ctx.resume();
  });
  return { toggle, chime };
})();
let noticeTimer;
function notice(text) {
  $('notice').hidden = false;
  $('notice').textContent = text;
  clearTimeout(noticeTimer);
  noticeTimer = setTimeout(() => ($('notice').hidden = true), 3500);
}
function fresh(birth, data, demo = false) {
  return {
    version: 2,
    journey: Journey.fresh(),
    birth,
    data,
    demo,
    unlocked: 0,
    stage: 0,
    history: {},
    messages: {},
    focus: '整体',
    reveals: {},
    visited: [],
  };
}
function setStudy(s, introduce = false, remember = false) {
  state = s;
  saveHere = remember;
  $('profileName').textContent = s.demo ? '示例星盘' : '我的星盘';
  $('app').classList.remove('cover-mode');
  $('orrery').replaceChildren();
  if ($('panel').open) $('panel').close();
  go(s.stage || 0);
  if (introduce) chooseTopic(true);
}
function selectStar(id) {
  if (!state || busy) return;
  lens.stop();
  if (id && stage === 6) return LifeBook.open(id);
  if (id && !findReadingAnchor(id)) return;
  if (id && selected === id) return openReading(id);
  $('stage').querySelector('.selected')?.classList.remove('selected');
  selected = id;
  stageLights(id ? [id] : []);
  if (id) {
    const el = $('stage').querySelector(`[data-id="${id}"]`);
    el.classList.add('selected');
    const r = el.getBoundingClientRect();
    fog.clear(r.x + r.width / 2, r.y + r.height / 2, true);
    audioScene.chime(id.charCodeAt(0));
  }
  tellStory();
}
function renderSky() {
  $('wheel').innerHTML = defs() + scene(state.data);
  instrument.mount(stage === 0 ? state.data.natal : null);
  $('wheel').setAttribute('aria-label', shortTitles[stage]);
  $('wheel').querySelector(`[data-id="${selected}"]`)?.classList.add('selected');
}
function go(n) {
  if (!state || busy || n < 0 || n > 6) return;
  readingReturn = null;
  stage = n;
  state.stage = n;
  state.unlocked = Math.max(n, state.unlocked);
  if (!state.visited.includes(n)) {
    state.visited.push(n);
    if (n < 6 && state.messages[6]?.length && !state.journey.excluded.includes(n)) revise();
  }
  selected = null;
  $('options').hidden = true;
  $('viewOptions').setAttribute('aria-expanded', 'false');
  audioScene.chime(n);
  $('viewMode').hidden = n !== 0;
  for (const [i, el] of [...$('nav').children].entries()) {
    if (i === n) el.setAttribute('aria-current', 'step');
    else el.removeAttribute('aria-current');
  }
  $('prev').hidden = n === 0;
  $('nextLabel').textContent = n === 6 ? '阅读全书' : '下一段';
  $('gesture').textContent = [
    '左右旋转 · 上下倾斜 · 点选宫位',
    '点选主星 · 查看周期',
    '外环福点 · 内环精神点',
    '点选年份 · 记录往事',
    '点选年份 · 查看相位',
    '点选星体 · 探索主线',
    '轻触书页 · 阅读记录',
  ][n];
  $('labels').parentElement.hidden = n !== 0;
  $('aspects').parentElement.hidden = n !== 0;
  $('land').style.filter = [
    'none',
    'hue-rotate(18deg)',
    'hue-rotate(-15deg)',
    'hue-rotate(32deg)',
    'hue-rotate(-20deg)',
    'hue-rotate(8deg)',
    'sepia(.16)',
  ][n];
  renderSky();
  lens.reset();
  fog.paint((state.reveals[n] ??= []));
  tellStory(true);
  if (!calm.matches) {
    $('projection').animate(
      [
        { opacity: 0.2, transform: 'scale(.91) rotate(-5deg)' },
        { opacity: 1, transform: 'none' },
      ],
      { duration: 700, easing: 'cubic-bezier(.17,.7,.14,1)' },
    );
    $('mist').animate(
      n === 0
        ? [{ opacity: 0.25 }, { opacity: 0.82 }]
        : [
            { opacity: 1, transform: 'scale(1.6)' },
            { opacity: 1, transform: 'scale(1)' },
          ],
      { duration: 1200, easing: 'ease-out' },
    );
  }
}
shortTitles.forEach((t, i) => {
  const b = document.createElement('button');
  b.innerHTML = `<span class="mark" aria-hidden="true"></span><span>${t}</span>`;
  b.setAttribute('aria-label', '第' + (i + 1) + '章 ' + t);
  b.title = t;
  b.onclick = () => go(i);
  $('nav').append(b);
});
$('prev').onclick = () => previousStory();
$('next').onclick = () => advanceStory();
$('home').onclick = () => {
  if (!state || atHome()) return;
  $('app').classList.add('cover-mode');
  $('wheel').replaceChildren();
  instrument.mount(null);
  openingSky();
  $('resume').hidden = false;
  $('resume').textContent = '继续本次探索 · ' + shortTitles[stage];
  $('resume').onclick = () => setStudy(state, false, saveHere);
};
$('topic').onclick = () => chooseTopic();
$('profile').onclick = () => state && birthPanel();
$('archiveToggle').onclick = () => state && archivePanel();
$('guide').onclick = () => state && guidePanel(selected || currentAnchor());
if (isLocal) {
  $('guide').setAttribute('aria-label', 'AI 向导与模型设置');
  $('guide').title = 'AI 向导与模型设置';
  $('guide').lastElementChild.textContent = 'AI 向导';
}
$('closePanel').onclick = () => {
  if (!busy) $('panel').close();
};
$('panel').onclick = (e) => {
  if (!busy && e.target === $('panel') && e.clientX < $('panel').getBoundingClientRect().left)
    $('panel').close();
};
$('viewReset').onclick = () => {
  if (!state) return;
  selectStar(null);
  lens.home();
  fog.paint((state.reveals[stage] = []));
  notice('已恢复初始视角');
};
$('sound').onclick = audioScene.toggle;
if (!document.fullscreenEnabled) $('expand').hidden = true;
$('expand').onclick = async () => {
  try {
    if (document.fullscreenElement) await document.exitFullscreen();
    else await document.documentElement.requestFullscreen();
  } catch {
    notice('当前窗口无法进入全屏');
  }
};
document.addEventListener('fullscreenchange', () => {
  const full = Boolean(document.fullscreenElement);
  $('expand').innerHTML = icon(full ? 'shrink' : 'expand');
  $('expand').setAttribute('aria-label', ($('expand').title = full ? '退出全屏' : '全屏'));
});
function options(show) {
  $('options').hidden = !show;
  $('viewOptions').setAttribute('aria-expanded', String(show));
}
$('viewOptions').onclick = () => options($('options').hidden);
for (const k of ['labels', 'aspects', 'clouds'])
  $(k).onchange = (e) => ($('app').dataset[k] = e.target.checked ? 'on' : 'off');
document.addEventListener('pointerdown', (e) => {
  if (!e.target.closest('#options,#viewOptions')) options(false);
});
document.addEventListener('keydown', (e) => {
  if (
    !state ||
    atHome() ||
    $('panel').open ||
    e.altKey ||
    e.ctrlKey ||
    e.metaKey ||
    e.target.matches('input,textarea,select,summary')
  )
    return;
  if (e.key === 'Escape') {
    if (!$('options').hidden) options(false);
    else selectStar(null);
  }
  if (e.key === 'ArrowRight') advanceStory();
  if (e.key === 'ArrowLeft') previousStory();
});
openingSky();
Promise.all([fetch('sample.json').then((r) => r.json()), runtimeReady])
  .then(([s]) => {
    sample = s;
    state = fresh(s.birth, s.data, true);
    $('create').disabled = $('sampleStart').disabled = false;
    $('create').onclick = birthPanel;
    $('sampleStart').onclick = startSample;
    $('restoreHome').onclick = () => $('archiveFile').click();
    $('archiveFile').onchange = () => importFile($('archiveFile'));
    offerResume();
  })
  .catch((e) => {
    console.error(e);
    $('create').disabled = false;
    $('create').textContent = '重新载入';
    $('create').onclick = () => location.reload();
    notice('加载失败，请从本机服务打开星图。');
  });
