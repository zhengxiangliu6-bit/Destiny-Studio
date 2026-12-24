'use strict';
// All cycle boundaries follow the original civil clock. Transit times use UTC separately.
const StudyTools = (() => {
  function reference(birth, now = new Date()) {
    const fmt = new Intl.DateTimeFormat('sv-SE', {
      timeZone: birth.tz,
      year: 'numeric',
      month: '2-digit',
      day: '2-digit',
      hour: '2-digit',
      minute: '2-digit',
      second: '2-digit',
      hourCycle: 'h23',
    });
    const f = Object.fromEntries(fmt.formatToParts(now).map((p) => [p.type, p.value]));
    const today = Number(f.year) === birth.year;
    const time = today
      ? f.year + '-' + f.month + '-' + f.day + 'T' + f.hour + ':' + f.minute + ':' + f.second
      : birth.year + '-01-01T00:00:00';
    return { time, today };
  }

  // Compare local fields at microsecond precision, ignoring the offset suffix.
  const civil = (value) => {
    const parts = value.match(/^(\d{4}-\d\d-\d\dT\d\d:\d\d:\d\d)(?:\.(\d+))?/);
    return parts[1] + '.' + (parts[2] || '').padEnd(6, '0').slice(0, 6);
  };
  function at(rows, time) {
    const t = civil(time);
    return rows.findIndex((item, i) => {
      const end = item.end || rows[i + 1]?.start;
      return civil(item.start) <= t && !!end && t < civil(end);
    });
  }
  function timeline(state, now) {
    const c = state.data.cycles,
      { time, today } = reference(state.birth, now);
    const index = at(c.firdaria, time),
      major = c.firdaria[index];
    const sub = major?.subperiods || [];
    const annualIndex = at(c.profections, time);
    return {
      time,
      today,
      index,
      major: major?.lord || null,
      minor: sub[at(sub, time)] || null,
      annual:
        annualIndex < 0 ? null : { ...c.profections[annualIndex], end: c.profections[annualIndex + 1].start },
      lotIndices: ['fortune', 'spirit'].map((lot) => at(c.zr_l1[lot], time)),
    };
  }
  const themeNames = ['事业', '财富', '感情', '家庭'];
  function sharedLotSign(chart) {
    return (
      Number.isFinite(chart.fortune) &&
      Number.isFinite(chart.spirit) &&
      Math.floor(chart.fortune / 30) === Math.floor(chart.spirit / 30)
    );
  }
  // Count repeated passes of the same aspect without inventing a new life event per pass.
  function transitGroups(hits) {
    const groups = new Map();
    for (const t of hits) {
      const key = [t.planet, t.target, t.aspect].join('/');
      if (!groups.has(key))
        groups.set(key, { planet: t.planet, target: t.target, aspect: t.aspect, dates: [] });
      groups.get(key).dates.push(t.utc_date);
    }
    return [...groups.values()];
  }
  function focus(state, stage, id) {
    if (id) return id;
    if (stage === 1) {
      const i = timeline(state).index;
      return i >= 0 ? 'f' + i : null;
    }
    if (stage === 2) {
      const i = timeline(state).lotIndices[0];
      return i >= 0 ? 'l0-' + i : null;
    }
    if (stage === 4) return 'y0';
    if (stage === 5 && themeNames.includes(state.focus)) return 'p' + themeNames.indexOf(state.focus);
    return null;
  }
  // Scope cached cards to their original selection. A sign and its whole-sign house are equivalent.
  function scope(state, stage, id) {
    if (stage === 6) return 'book';
    if (stage === 0 && id?.startsWith('z')) return 'h' + SkyGeometry.numberFor(state.data.natal, id);
    return id || 'overview';
  }
  function latest(messages, key) {
    return messages.findLastIndex((m) => m.role === 'assistant' && (m.scope || 'overview') === key);
  }
  // A blank note can still be a counterexample, but cannot support a match.
  function verdict(record) {
    if (!record || record.revealed === false) return 'unknown';
    if (record.result === 'mismatch') return 'mismatch';
    return record.experience?.trim() && ['concrete', 'broad', 'mixed'].includes(record.result)
      ? record.result
      : 'unknown';
  }
  function restoreQuestions(previous, fresh) {
    const hasNotes = Object.keys(previous?.history || {}).length || previous?.messages?.[3]?.length;
    if (!previous?.data?.hypotheses || !hasNotes) return fresh;
    const old = previous.data.hypotheses;
    const valid =
      Array.isArray(old) &&
      old.length <= 8 &&
      new Set(old.map((h) => h?.period)).size === old.length &&
      old.every(
        (h) =>
          h &&
          typeof h.period === 'string' &&
          /^\d{4}$/.test(h.period) &&
          [h.claim, h.criterion, h.alternative].every((s) => typeof s === 'string' && s.length <= 500) &&
          typeof h.event?.utc_date === 'string' &&
          /^\d{4}-\d\d-\d\d$/.test(h.event.utc_date) &&
          h.event.utc_date.slice(0, 4) === h.period &&
          ['Jupiter', 'Saturn', 'Uranus'].includes(h.event.planet) &&
          ['Sun', 'Moon', 'ASC', 'MC', 'Saturn', 'Jupiter'].includes(h.event.target) &&
          [0, 90, 180].includes(h.event.aspect),
      );
    if (!valid) throw Error('旧档案的回顾依据无法核实，已保留当前记录。');
    return old.map(({ period, claim, criterion, alternative, event }) => ({
      period,
      claim,
      criterion,
      alternative,
      archived: true,
      event: { utc_date: event.utc_date, planet: event.planet, target: event.target, aspect: event.aspect },
    }));
  }
  return {
    reference,
    at,
    timeline,
    focus,
    scope,
    latest,
    verdict,
    restoreQuestions,
    sharedLotSign,
    transitGroups,
    themeNames,
  };
})();
if (typeof module !== 'undefined') module.exports = StudyTools;
