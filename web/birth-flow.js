'use strict';

// Keep the three steps in the same form. A review is tied to the exact values
// submitted; changing anything invalidates it before a full chart can replace state.
const BirthFlow = (() => {
  function open() {
    const p = panel('出生日期和时间', '01 / 03 · 出生资料');
    const form = node('form', undefined, p);
    form.id = 'birth';
    form.autocomplete = 'off';
    form.innerHTML = `
    <div data-step="0">
      <label>公历出生日期与当地时间<input name="birth" type="datetime-local" min="1800-01-01T00:00" max="2099-12-31T23:59" required></label>
      <label class="check"><input type="checkbox" name="unknown">只知道日期，不知道几点</label>
      <div id="knownFields" class="fields">
        <label>时间来源<select name="certainty"><option>家人回忆</option><option>档案记录</option><option>估计</option></select></label>
        <label>探索起始年<input name="year" type="number" min="1900" max="2100" required></label>
      </div>
      <p class="muted" id="timeHelp"></p>
    </div>
    <div data-step="1">
      <label>出生地点<select name="city"><option value="">选择城市中心或手动输入坐标</option></select></label>
      <details id="coordinates"><summary>手动输入坐标和时区</summary>
        <div class="fields" id="coordinatesFields">
          <label>纬度 · 北为正<input type="number" name="lat" step="any" min="-65.99999" max="65.99999" required placeholder="例如 31.23"></label>
          <label>经度 · 东为正<input type="number" name="lon" step="any" min="-180" max="180" required placeholder="例如 121.47"></label>
        </div>
        <label>当地时区<input name="tz" value="Asia/Shanghai" required></label>
      </details>
      <details id="foldChoice"><summary>夏令时重复时刻</summary>
        <label>钟表时间出现两次时<select name="fold"><option value="">自动检测</option><option value="0">第一次</option><option value="1">第二次</option></select></label>
      </details>
      <p class="muted" id="locationHelp"></p>
    </div>
    <div data-step="2"></div>`;
    const f = form.elements,
      coords = $('coordinates'),
      slots = [...form.querySelectorAll('[data-step]')];
    const actions = cmd(form),
      back = button(actions, '上一步', () => show(step - 1), 'subtle');
    const submit = node('button', '下一步', actions, 'primary');
    submit.type = 'submit';
    const sampleButton = button(actions, '使用示例星盘', startSample, 'subtle');
    let step = 0,
      review = null;
    f.year.value = new Date().getFullYear();
    for (const name of Object.keys(cities)) node('option', name, f.city).value = name;
    if (!state.demo)
      for (const k of ['birth', 'lat', 'lon', 'tz', 'certainty', 'year', 'fold'])
        f[k].value = state.birth[k] ?? '';
    function updateMode() {
      const limited = f.unknown.checked;
      const original = f.birth.value,
        stamp = original.slice(0, 10);
      f.birth.type = limited ? 'date' : 'datetime-local';
      f.birth.min = '1800-01-01' + (limited ? '' : 'T00:00');
      f.birth.max = '2099-12-31' + (limited ? '' : 'T23:59');
      f.birth.value = limited ? stamp : original.includes('T') ? original : '';
      $('knownFields').hidden = $('coordinatesFields').hidden = $('foldChoice').hidden = limited;
      $('timeHelp').textContent = limited
        ? '只看这一天内的行星星座范围。不会代填出生时刻、推算上升、宫位或生日年。'
        : '按出生地当时钟表上的时间填写。来源和精度会影响解读中怎样使用上升与宫位。';
      $('locationHelp').textContent = limited
        ? '日期速览只使用当地日期和时区，可以直接修改时区。'
        : '城市使用中心坐标。出生在附近区县时，可以展开修改。';
      for (const k of ['lat', 'lon', 'year', 'fold', 'certainty']) f[k].disabled = limited;
      locationText();
    }
    function locationText() {
      coords.querySelector('summary').textContent = f.unknown.checked
        ? '核对时区 · ' + f.tz.value
        : f.lat.value && f.lon.value
          ? f.lat.value + '°, ' + f.lon.value + '° · ' + f.tz.value + ' · 修改'
          : '手动输入坐标和时区';
    }
    function show(n) {
      step = n;
      if (n < 2) review = null;
      slots.forEach((slot, i) => (slot.hidden = i !== n));
      $('eyebrow').textContent = '0' + (n + 1) + ' / 03 · 出生资料';
      $('panelTitle').textContent = ['出生日期和时间', '出生地点', '核对排盘资料'][n];
      back.hidden = n === 0;
      sampleButton.hidden = n !== 0;
      submit.textContent = [
        '继续填写出生地点',
        '核对资料',
        f.unknown.checked ? '生成日期速览' : '生成我的星盘',
      ][n];
      $('status').textContent = '';
      $('content').scrollTop = 0;
    }
    function collect() {
      const tz = f.tz.value.trim();
      if (!tz) throw Error('请填写出生地时区。');
      try {
        new Intl.DateTimeFormat('en', { timeZone: tz });
      } catch {
        throw Error('请填写有效时区，如 Asia/Shanghai。');
      }
      if (f.unknown.checked) return { mode: 'day', birth: f.birth.value, tz };
      const b = {
        birth: f.birth.value,
        tz,
        lat: Number(f.lat.value),
        lon: Number(f.lon.value),
        certainty: f.certainty.value,
        fold: f.fold.value === '' ? null : Number(f.fold.value),
        year: Number(f.year.value),
      };
      checkBirth(b);
      return b;
    }
    function confirmation(b, utc) {
      const page = slots[2],
        limited = b.mode === 'day';
      page.replaceChildren();
      lead(page, b.birth.replace('T', ' ') + ' · ' + (limited ? '时刻未知' : b.certainty));
      if (!limited)
        desc(
          page,
          '世界时 ' +
            new Date(utc).toISOString().slice(0, 19).replace('T', ' ') +
            ' UTC' +
            (b.fold === null ? '' : b.fold === 0 ? ' · 第一次' : ' · 第二次'),
        );
      desc(
        page,
        (f.city.value || '手动填写') +
          ' · ' +
          b.tz +
          (limited ? '' : ' · 纬度 ' + b.lat + '° / 经度 ' + b.lon + '°'),
      );
      if (!limited) desc(page, '探索起始年 ' + b.year + ' · 热带黄道 · 整宫制 · 平交点');
      hint(
        page,
        limited
          ? '将用浏览器里的 Astronomy Engine 分时取样，保留换座的可能。此速览不覆盖现有档案。'
          : (browserChart ? 'Astronomy Engine · 浏览器内计算。' : 'Swiss Ephemeris · 本机计算。') +
              '确认后先查看本地结果，使用 AI 需另外授权。',
      );
      const edits = cmd(page);
      button(edits, '修改生辰', () => show(0), 'subtle');
      button(edits, '修改地点', () => show(1), 'subtle');
    }
    f.unknown.onchange = updateMode;
    f.city.onchange = () => {
      if (!f.city.value) {
        coords.open = true;
        return;
      }
      const [lat, lon, tz = 'Asia/Shanghai'] = cities[f.city.value];
      f.lat.value = lat;
      f.lon.value = lon;
      f.tz.value = tz;
      coords.open = false;
      locationText();
    };
    for (const k of ['lat', 'lon', 'tz'])
      f[k].oninput = () => {
        f.city.value = '';
        locationText();
      };
    // Validate only visible controls. No placeholder hour ever enters the regular study.
    form.noValidate = true;
    form.onsubmit = async (e) => {
      e.preventDefault();
      if (busy || submit.disabled) return;
      $('status').textContent = '';
      for (const input of slots[step].querySelectorAll('input,select')) {
        if (!input.checkValidity()) {
          if (coords.contains(input)) coords.open = true;
          input.reportValidity();
          return;
        }
      }
      if (step === 0) return show(1);
      submit.disabled = back.disabled = true;
      try {
        const b = collect();
        if (step === 1 || JSON.stringify(b) !== review) {
          let utc;
          if (b.mode !== 'day') {
            await runtimeReady;
            utc = (
              browserChart
                ? await computeInBrowser({ ...b, mode: 'verify' })
                : await post('/api/birth-check', b)
            ).utc;
          }
          if (!form.isConnected || JSON.stringify(collect()) !== JSON.stringify(b)) return;
          review = JSON.stringify(b);
          confirmation(b, utc);
          show(2);
          return;
        }
        if (b.mode === 'day') {
          $('status').textContent = '正在核对当天各时段的星座…';
          const result = await computeInBrowser(b);
          if (form.isConnected) dayReading(b, result, () => panelBack());
          return;
        }
        await runStudy(b);
      } catch (error) {
        if (!form.isConnected) return;
        if (/歧义|时间重复/.test(error.message)) $('foldChoice').open = true;
        if (/时区/.test(error.message)) coords.open = true;
        $('status').textContent = error.message;
      } finally {
        submit.disabled = back.disabled = false;
      }
    };
    function panelBack() {
      panel('出生日期和时间').append(form);
      show(0);
    }
    updateMode();
    show(0);
  }
  function dayReading(b, result, back) {
    const p = panel('这一天的星体落点', '日期速览 · 不使用假定时刻');
    const list = result.signs;
    lead(p, b.birth + ' · ' + b.tz);
    for (const [k, words] of [
      ['Sun', ChartReport.goal],
      ['Moon', ChartReport.needs],
    ]) {
      const possible = list[k];
      heading(p, label(k) + ' · ' + possible.map(signName).join(' / '));
      if (possible.length === 1) {
        desc(
          p,
          (k === 'Sun' ? '可以从这个愿望理解太阳的象征。' : '可以从这种需要理解月亮的象征。') +
            words[zodiac.indexOf(possible[0])] +
            '。',
        );
      } else desc(p, '当天取样跨过星座边界。没有更具体的时刻，先保留两种可能。');
    }
    table(
      fold(p, '查看十颗行星'),
      ['行星', '当天取样出现的星座'],
      namesOfPlanets.map((k) => [label(k), list[k].map(signName).join(' / ')]),
    );
    hint(
      p,
      '按出生地日期约每 15 分钟取样，包含当天起止附近的时刻。极短的边界变化仍可能遗漏。未计算上升、天顶、宫位或依赖时刻的周期。',
    );
    hint(p, '本次速览只在当前面板显示，不写入七章，不发送给 AI。');
    button(cmd(p), '补充或修改生辰', back, 'primary');
  }
  return { open };
})();
