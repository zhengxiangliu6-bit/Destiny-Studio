"""Create short citation labels from the current chart, independently of model prose."""
from itertools import combinations
from math import isfinite
import re
import unicodedata

BODIES = dict(zip(
    'Sun Moon Mercury Venus Mars Jupiter Saturn Uranus Neptune Pluto ASC MC'.split(),
    '太阳 月亮 水星 金星 火星 木星 土星 天王星 海王星 冥王星 上升点 天顶'.split()))
BODIES.update({'North Node': '北交点', 'South Node': '南交点'})
SIGNS = '白羊 金牛 双子 巨蟹 狮子 处女 天秤 天蝎 射手 摩羯 水瓶 双鱼'.split()
SIGN_IDS = 'Aries Taurus Gemini Cancer Leo Virgo Libra Scorpio Sagittarius Capricorn Aquarius Pisces'.split()
THEMES = {'career': '事业', 'wealth': '财富', 'relationship': '感情', 'family': '家庭'}
ASPECT = {0: '合相', 60: '六合', 90: '四分', 120: '三分', 180: '对分'}
RULERS = 'Mars Venus Mercury Moon Sun Mercury Venus Mars Jupiter Saturn Saturn Jupiter'.split()
VERDICTS = {'unknown': '未知', 'concrete': '具体符合', 'broad': '宽泛符合',
            'mixed': '混合', 'mismatch': '不符合'}


def position(x):
    if not (isinstance(x, (int, float)) and isfinite(x) and 0 <= x < 360):
        raise ValueError('invalid longitude')
    return f'{SIGNS[int(x // 30)]}座 {int(x % 30)}°{int((x % 1) * 60):02}′'


def structure_sources(ps):
    """Match the ten bodies, unweighted counts and orb limits on the chart."""
    keys = list(BODIES)[:10]
    if not all(k in ps for k in keys):
        return
    lon = {k: ps[k]['longitude'] for k in keys}
    for title, labels in [('四元素', ['火', '土', '风', '水']),
                          ('三模式', ['开创', '固定', '变动']), ('阴阳', ['阳', '阴'])]:
        counts = [0] * len(labels)
        for angle in lon.values():
            counts[int(angle // 30) % len(labels)] += 1
        values = '、'.join(f'{name} {n}' for name, n in zip(labels, counts))
        yield f'十星等权 · {title} · {values}', ''
    pairs = []
    for a, b in combinations(keys, 2):
        delta = abs((lon[a] - lon[b] + 180) % 360 - 180)
        for exact in ASPECT:
            orb = abs(delta - exact)
            if orb <= (4 if exact == 60 else 6):
                pairs.append((orb, a, b, exact))
    if pairs:
        # Stable minimum uses chart order for equal distances, independent of the selected topic.
        gap, a, b, exact = min(pairs, key=lambda r: r[0])
        yield f'十星最小偏差 · {BODIES[a]}{ASPECT[exact]}{BODIES[b]} · 相差 {gap:.2f}°', a


def catalogue(data, stage):
    targets = {v['anchor']: v['label'] for v in data.get('visual_targets', [])
               if isinstance(v, dict) and isinstance(v.get('anchor'), str) and
               isinstance(v.get('label'), str) and len(v['label']) <= 120}
    sources = {}

    excluded = data.get('excluded_chapters', []) if stage == 7 else []
    if not isinstance(excluded, list) or any(type(n) is not int or not 1 <= n <= 6 for n in excluded):
        raise ValueError('invalid chapter selection')

    def add(text, anchor='', chapter=1):
        if chapter in excluded:
            return
        if stage == 7:
            anchor = 'b' + str(chapter)
        sources['E' + str(len(sources) + 1)] = {
            'label': text, 'anchor': anchor if anchor in targets else '', 'target': anchor}

    # Full-chart readings cite computed facts, not display-only labels.
    if stage != 7 and data.get("purpose") != "portrait":
        for key, name in targets.items():
            add(name, key)

    c = data.get('natal', {})
    ps = c.get('planets', {})
    if 'asc' in c:
        asc = int(c['asc'] // 30)
        add('上升 · ' + position(c['asc']), 'h1')
        add('天顶 · ' + position(c['mc']), 'h' + str((int(c['mc'] // 30) - asc) % 12 + 1))
        for h in range(1, 13):
            lord = RULERS[(asc + h - 1) % 12]
            add(f"第 {h} 宫主{BODIES[lord]} · 落第 {ps[lord]['whole_sign_house']} 宫", f'h{h}')
        for k, v in ps.items():
            move = ' · 逆行' if v.get('speed', 0) < -0.001 else ''
            add(f"{BODIES[k]} · {position(v['longitude'])} · 第 {v['whole_sign_house']} 宫{move}", k)
        for k, name in [('north', '平北交点'), ('south', '平南交点')]:
            if k in c.get('nodes', {}):
                n = c['nodes'][k]
                add(f"{name} · {position(n['longitude'])} · 第 {n['whole_sign_house']} 宫",
                    f"h{n['whole_sign_house']}")
        for key, fact in data.get('chart_facts', {}).items():
            if key.startswith('aspect:'):
                a, b = fact['planets']
                add(f"{BODIES[a]}{ASPECT[fact['angle']]}{BODIES[b]} · 容许度 {fact['orb']:.2f}°", a)

        if stage in (1, 6, 7) and 1 not in excluded:
            for text, anchor in structure_sources(ps):
                add(text, anchor)

    timing = data.get('timing') or {}
    if timing.get('annual'):
        annual = timing['annual']
        add(f"{annual['age']} 岁 · 第 {annual['house']} 宫年 · {BODIES[annual['lord']]}",
            'f' + str(timing['index']), 2)
    if timing.get('minor'):
        minor = timing['minor']
        add(f"{BODIES[timing['major']]} / {BODIES[minor['lord']]} · "
            f"{minor['start'][:10]} 至 {minor['end'][:10]}", 'f' + str(timing['index']), 2)
    window = data.get('birthday_window')
    if window and stage in (2, 7) and 2 not in excluded and (stage == 2 or 5 not in excluded):
        for event in window.get('groups', [])[:4]:
            dates = '、'.join(event['dates'])
            pair = BODIES[event['planet']] + ASPECT[event['aspect']] + BODIES[event['target']]
            add(f"{window['age']} 岁生日年 · {pair} · 出生地日期 {dates}", 'f' + str(timing['index']), 2)
    for ring, (k, name) in enumerate([('fortune', '福点'), ('spirit', '精神点')]):
        if k in c and stage in (3, 7):
            origin = int(c[k] // 30)
            add(f'{name} · {position(c[k])}', f'l{ring}-0', 3)
            for level in (1, 2):
                for row in data.get('zr_l' + str(level), {}).get(k, []):
                    sign = SIGNS[SIGN_IDS.index(row['sign'])]
                    parent = row.get('parent', row['sign'])
                    slot = (SIGN_IDS.index(parent) - origin) % 12
                    add(f"{name} L{level} · {sign}座 · {row['start'][:10]} 至 {row['end'][:10]}",
                        f'l{ring}-{slot}', 3)
    for row in data.get('retrospective', []):
        add(f"{row['period']} 年 · 自评{VERDICTS[row['result']]}", row.get('id', ''), 4)
    year = data.get('reference_year', 0)
    for row in data.get('progressions', []):
        add(f"{row['date']} · 次限月亮 {position(row['secondary']['Moon'])}",
            'y' + str(int(row['date'][:4]) - year), 5)
    for row in data.get('transits', []):
        add(f"{row['utc_date']} UTC · {BODIES[row['planet']]}{ASPECT[row['aspect']]}{BODIES[row['target']]}",
            'y' + str(int(row['utc_date'][:4]) - year), 5)
    if stage in (6, 7) and 'asc' in c:
        for index, (theme, name) in enumerate(THEMES.items()):
            for ref in data.get('themes', {}).get(theme, {}).get('natal_refs', []):
                if not ref.startswith('house:'):
                    continue
                house = int(ref.split(':')[1])
                lord = RULERS[(asc + house - 1) % 12]
                add(f"{name} · 第 {house} 宫主{BODIES[lord]}落第 {ps[lord]['whole_sign_house']} 宫",
                    f'p{index}', 6)
    if stage == 7:
        for row in data.get('coverage', []):
            part = row['chapter']
            status = '已有 AI 解读' if row['ai_answered'] else ('仅到访' if row['visited'] else '尚未到访')
            add(f'第 {part} 章 · {status}', chapter=part)
    return sources


def evidence_id(ref, sources):
    # Normalize presentation only. Never make up a missing source or accept a
    # paraphrase as if it were a verified chart fact.
    if isinstance(ref, dict) and set(ref) == {'id'}:
        ref = ref['id']
    if not isinstance(ref, str):
        raise ValueError('invalid reference')
    ref = unicodedata.normalize('NFKC', ref).strip()
    if ref in sources:
        return ref
    for key, source in sources.items():
        if unicodedata.normalize('NFKC', source['label']).strip() == ref:
            return key
    match = re.fullmatch(r'\[?\s*[eE]\s*0*(\d{1,6})\s*\]?', ref)
    if match:
        key = 'E' + str(int(match[1]))
        if key in sources:
            return key
    # Accept ID followed by its exact canonical label, not an invented gloss.
    match = re.fullmatch(r'\[?([eE]\d{1,6})\]?\s*[:：]\s*(.+)', ref)
    if match:
        key = 'E' + str(int(match[1][1:]))
        if key in sources and unicodedata.normalize('NFKC', sources[key]['label']) == match[2].strip():
            return key
    raise ValueError('unknown reference')


def resolve_card(item, sources, *, include_refs=False):
    """Only known labels can become evidence. Untrusted model anchors never drive the UI."""
    if not isinstance(item, dict):
        raise ValueError('invalid card')
    card = {}
    for name, maxlen in [('title', 60), ('insight', 180), ('detail', 500), ('question', 150)]:
        value = item.get(name, '')
        if name == 'question' and value is None:
            value = ''
        if not isinstance(value, str) or len(value) > maxlen or (name != 'question' and not value.strip()):
            raise ValueError('invalid text')
        card[name] = value.strip()
    refs = item.get('evidence')
    if isinstance(refs, str):
        # A string containing several IDs is a common harmless JSON shape variation.
        normalized = unicodedata.normalize('NFKC', refs).strip()
        if re.fullmatch(r'\[?\s*[eE]\s*\d+\s*\]?(?:[\s,，、;；]+\[?\s*[eE]\s*\d+\s*\]?)*', normalized):
            refs = re.findall(r'[eE]\s*\d+', normalized)
        else:
            refs = [refs]
    if not isinstance(refs, list) or not 1 <= len(refs) <= 3:
        raise ValueError('invalid evidence list')
    ids = list(dict.fromkeys(evidence_id(ref, sources) for ref in refs))
    matches = [sources[key] for key in ids]
    card['evidence'] = [v['label'] for v in matches]
    card['anchors'] = list(dict.fromkeys(v['anchor'] for v in matches if v['anchor']))
    card['anchor'] = next(iter(card['anchors']), '')
    if include_refs:
        card['_refs'] = ids
    return card
