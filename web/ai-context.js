'use strict';
// Chapter-specific context, with bounded excerpts and no credential or raw birth address.
const AIContext = (() => {
  const between = (x, year, end = year + 10) =>
    +x.start.slice(0, 4) <= end && (!x.end || +x.end.slice(0, 4) >= year);
  const notes = (messages, stage) =>
    Array.from({ length: 7 }, (_, i) => ({
      chapter: i + 1,
      recent: (messages[i] || []).slice(-(i === stage ? 6 : 2)).map((m) => ({
        role: m.role,
        text: m.text.slice(0, i === stage ? 2400 : 1800),
      })),
    })).filter((x) => x.recent.length);
  function build(state, stage, selected) {
    const d = state.data,
      c = d.natal,
      year = state.birth.year;
    const { utc, placidus_cusps, ...natal } = c;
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
        Object.entries(d.evidence?.facts || {}).filter(([key]) => /^(house|aspect|angle):/.test(key)),
      ),
      visited: state.visited.map((i) => i + 1),
      prior: notes(state.messages, stage),
    };
    if (stage === 0 && selected) {
      const n = SkyGeometry.numberFor(c, selected);
      selection.house = n ? SkyGeometry.house(c, n) : null;
      if (c.planets[selected]) selection.planet = c.planets[selected];
    }
    const all = stage === 6;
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
    if (stage >= 3) {
      const i = stage === 3 && selected ? +selected.slice(1) : null;
      payload.retrospective = d.hypotheses.map((h, j) => ({
        ...h,
        result: state.history[j]?.result || 'unknown',
        experience: (state.history[j]?.experience || '').slice(0, 1800),
      }));
      if (i !== null) selection.memory = payload.retrospective[i];
    }
    if (stage >= 4) {
      const y = stage === 4 && selected ? year + +selected.slice(1) : null;
      if (y !== null) selection.year = y;
      payload.progressions = d.progressions.filter((x) => y === null || +x.date.slice(0, 4) === y);
      payload.transits = d.transits
        .filter((x) => y === null || +x.utc_date.slice(0, 4) === y)
        .map(({ utc_date, planet, target, aspect }) => ({ utc_date, planet, target, aspect }));
    }
    if (stage >= 5) {
      payload.themes = d.evidence?.themes || {};
      if (stage === 5 && selected) selection.theme = ['事业', '财富', '感情', '家庭'][+selected.slice(1)];
    }
    payload.coverage = Array.from({ length: 6 }, (_, i) => ({
      chapter: i + 1,
      visited: state.visited.includes(i),
      ai_answered: (state.messages[i] || []).some((m) => m.role === 'assistant'),
    }));
    return payload;
  }
  return { build };
})();
if (typeof module !== 'undefined') module.exports = AIContext;
