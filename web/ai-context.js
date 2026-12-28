'use strict';
// Chapter-specific context, with bounded excerpts and no credential or raw birth address.
const AIContext = (() => {
  const between = (x, year, end = year + 10) =>
    +x.start.slice(0, 4) <= end && (!x.end || +x.end.slice(0, 4) >= year);
  function notes(state, stage, selected, includePrior) {
    if (!includePrior) return [];
    const key = StudyTools.scope(state, stage, selected);
    return Array.from({ length: 7 }, (_, i) => {
      const relevant = (state.messages[i] || []).filter(
        (m) => stage === 6 || (i === stage && (m.scope || 'overview') === key),
      );
      return {
        chapter: i + 1,
        recent: relevant
          .slice(-(i === stage ? 4 : 2))
          .map((m) => ({ role: m.role, text: m.text.slice(0, 1800) })),
      };
    }).filter((x) => x.recent.length);
  }
  // The bundled JS engine returns raw chart data. Use the same aspects shown on the dial.
  function browserEvidence(c) {
    const facts = {};
    for (let h = 1; h <= 12; h++) {
      const sign = SkyGeometry.house(c, h).sign,
        lord = rulers[sign];
      facts['house:' + h] = {
        system: 'whole_sign',
        sign: zodiac[sign],
        lord,
        lord_position: c.planets[lord],
      };
    }
    for (const { n, m, a, orb } of aspectList(c))
      facts['aspect:' + n + ':' + m] = { planets: [n, m], angle: a, orb };
    const byTheme = {};
    Object.keys(themes).forEach((key, i) => {
      const refs = themeHouses[i].flatMap((h) => ['house:' + h, 'planet:' + facts['house:' + h].lord]);
      byTheme[key] = { natal_refs: [...new Set(refs)] };
    });
    return { facts, themes: byTheme };
  }
  function build(
    state,
    stage,
    selected,
    { includeMemories = false, includePrior = false, includeNotes = false } = {},
  ) {
    selected = StudyTools.focus(state, stage, selected);
    const d = state.data,
      c = d.natal,
      year = state.birth.year;
    const { utc, placidus_cusps, ...natal } = c;
    const evidence = d.evidence || browserEvidence(c);
    const selection = { id: selected || null };
    const payload = {
      chapter: stage + 1,
      reference_year: year,
      time_certainty: state.birth.certainty,
      demo: state.demo,
      focus: state.focus,
      selection,
      natal,
      chart_facts: Object.fromEntries(
        Object.entries(evidence.facts || {}).filter(([key]) => /^(house|aspect|angle):/.test(key)),
      ),
      visited: state.visited.map((i) => i + 1),
      prior: notes(state, stage, selected, includePrior),
    };
    if (stage === 0 && selected) {
      const n = SkyGeometry.numberFor(c, selected);
      selection.house = n ? SkyGeometry.house(c, n) : null;
      if (c.planets[selected]) selection.planet = c.planets[selected];
    }
    const all = stage === 6;
    const excluded =
      all && state.journey
        ? [0, 1, 2, 3, 4, 5].filter((i) => state.journey.excluded.includes(i) || !state.visited.includes(i))
        : [];
    const inBook = (i) => !excluded.includes(i);
    if (state.journey) {
      payload.journey = Journey.brief(state, stage, includeNotes);
      if (all) {
        payload.excluded_chapters = excluded.map((i) => i + 1);
        payload.visited = payload.visited.filter((n) => inBook(n - 1));
        payload.prior = payload.prior.filter((x) => x.chapter < 7 && inBook(x.chapter - 1));
      }
    }
    if (stage === 1 || stage === 2 || stage >= 5) payload.timing = StudyTools.timeline(state);
    if ((stage === 1 || (all && inBook(1) && inBook(4))) && payload.timing?.annual) {
      const window = StudyTools.birthdayWindow(state, payload.timing.annual.age);
      if (window)
        payload.birthday_window = {
          age: window.age,
          coverage: window.coverage,
          groups: window.groups.slice(0, 4),
        };
    }
    if (stage === 1 || stage === 5 || all) {
      const chosen = stage === 1 && selected ? d.cycles.firdaria[+selected.slice(1)] : null;
      payload.firdaria = d.cycles.firdaria.filter((x) => between(x, year) || x === chosen);
      payload.profections = d.cycles.profections.filter(
        (x) => +x.start.slice(0, 4) >= year - 1 && +x.start.slice(0, 4) <= year + 10,
      );
      payload.overlaps = d.overlaps.filter((x) => between(x, year));
      if (chosen) selection.major = chosen;
    }
    if (stage === 2 || all) {
      payload.shared_lot_sign = StudyTools.sharedLotSign(c);
      const [which, index] = selected && stage === 2 ? selected.slice(1).split('-').map(Number) : [];
      const k = ['fortune', 'spirit'][which],
        chosen = k ? d.cycles.zr_l1[k]?.[index] : null;
      if (chosen) Object.assign(selection, { lot: k, period: chosen });
      for (const level of ['zr_l1', 'zr_l2']) {
        payload[level] = {};
        for (const lot of ['fortune', 'spirit']) {
          payload[level][lot] = (d.cycles[level]?.[lot] || []).filter(
            (x) =>
              between(x, year) || (lot === k && chosen && x.start < chosen.end && x.end > chosen.start),
          );
        }
      }
    }
    if (stage === 3 || (stage >= 5 && includeMemories && inBook(3))) {
      const i = stage === 3 && selected ? +selected.slice(1) : null;
      payload.retrospective = d.hypotheses.map((h, j) => {
        const record = state.history[j];
        const seen = record?.revealed ?? !!record;
        return {
          id: 'm' + j,
          period: h.period,
          ...(seen
            ? {
                claim: h.claim,
                event: h.event,
                archived: !!h.archived,
                notedFirst: record?.notedFirst ?? null,
              }
            : {}),
          result: StudyTools.verdict(record),
          experience:
            includeMemories && (i === null || i === j) ? (record?.experience || '').slice(0, 1800) : '',
        };
      });
      if (i !== null) {
        selection.memory = payload.retrospective[i];
        payload.retrospective = payload.retrospective.filter((entry) => entry === selection.memory);
      }
    }
    if (stage >= 4) {
      const y = stage === 4 && selected ? year + +selected.slice(1) : null;
      if (y !== null) selection.year = y;
      payload.progressions = d.progressions
        .slice(0, 10)
        .filter((x) => y === null || +x.date.slice(0, 4) === y)
        .map(({ date, secondary, solar_arc }) => ({ date, secondary, solar_arc }));
      payload.transits = d.transits
        .filter((x) => y === null || +x.utc_date.slice(0, 4) === y)
        .map(({ utc_date, planet, target, aspect }) => ({ utc_date, planet, target, aspect }));
    }
    if (stage >= 5) {
      payload.themes = Object.fromEntries(
        Object.entries(evidence.themes || {}).map(([name, { year_refs, ...theme }]) => [name, theme]),
      );
      if (stage === 5 && selected) {
        selection.theme = StudyTools.themeNames[+selected.slice(1)];
        payload.focus = selection.theme;
      }
    }
    payload.coverage = Array.from({ length: 6 }, (_, i) => ({
      chapter: i + 1,
      visited: state.visited.includes(i),
      ai_answered: (state.messages[i] || []).some((m) => m.role === 'assistant'),
    }));
    if (all && state.journey) {
      payload.coverage = payload.coverage.filter((row) => inBook(row.chapter - 1));
      if (!inBook(1)) {
        for (const k of ['firdaria', 'profections', 'overlaps']) delete payload[k];
        payload.timing = { time: payload.timing.time, today: payload.timing.today };
      }
      if (!inBook(2)) {
        for (const k of ['zr_l1', 'zr_l2', 'shared_lot_sign']) delete payload[k];
        delete payload.timing.lotIndices;
      }
      if (!inBook(4)) for (const k of ['transits', 'progressions']) delete payload[k];
      if (!inBook(5)) delete payload.themes;
    }
    // Avoid accidental oversized requests. Keep the chart intact; discard older excerpts first.
    while (JSON.stringify(payload).length > 89000 && payload.prior.length) {
      payload.prior.shift();
      payload.omitted_earlier_excerpts = true;
    }
    return payload;
  }
  function portrait(state) {
    // Dedicated first reading. Do not feed boilerplate, dates, prior text or private memories to the model.
    const { natal, chart_facts, demo, focus, time_certainty } = build(state, 0, null);
    const { h, k, dest } = Journey.link(state.data.natal, Journey.topic(state).h);
    const accuracy = ['档案记录', '家人回忆', '估计', '示例时间'].includes(time_certainty)
      ? time_certainty
      : '估计';
    return {
      purpose: 'portrait',
      chapter: 1,
      natal,
      chart_facts,
      demo,
      focus,
      time_certainty: accuracy,
      selection: { id: null, house: h, lord: k, lord_house: dest },
    };
  }
  return { build, portrait };
})();
if (typeof module !== 'undefined') module.exports = AIContext;
