'use strict';
// Selection and search are entirely local, with a stable id for duplicate names.
const ChinaPlaces = (() => {
  const rows = typeof module !== 'undefined' ? require('./places-data.js') : CHINA_PLACE_ROWS;
  const index = new Map(rows.map(([id, parent, name, level, lat, lon]) =>
    [id, {id, parent, name, level, lat, lon}]));
  const childrenIndex = new Map();
  for (const p of index.values()) {
    if (!childrenIndex.has(p.parent)) childrenIndex.set(p.parent, []);
    childrenIndex.get(p.parent).push(p);
  }
  const children = id => childrenIndex.get(id) || [];
  function path(id) {
    const out = [];
    for (let p = index.get(id); p; p = index.get(p.parent)) out.unshift(p);
    return out;
  }
  const label = id => path(id).map(p => p.name).join(' · ');
  function timezone(id) {
    const root = path(id)[0]?.id;
    return ({'810000':'Asia/Hong_Kong', '820000':'Asia/Macau', '710000':'Asia/Taipei', SG:'Asia/Singapore'})[root] || 'Asia/Shanghai';
  }
  const trad = '臺灣縣區鄉鎮園義東門連澎龍橋蘭鳳岡豐頭萬壽雙樹鹽關馬島嶺廣寧廈長陽雲銅鐵羅劍獅獨濱達寶興華國';
  const simp = '台灣县区乡镇园义东门连澎龙桥兰凤冈丰头万寿双树盐关马岛岭广宁厦长阳云铜铁罗剑狮独滨达宝兴华国';
  const map = new Map([...trad].map((c,i) => [c,[...simp][i]]));
  const norm = s => [...String(s).normalize('NFKC').toLowerCase()].map(c=>map.get(c)||c).join('')
    .replace(/灣/g,'湾').replace(/[\s·/，,、-]+/g,'');
  const short = s => norm(s).replace(/(特别行政区|维吾尔自治区|壮族自治区|回族自治区|自治区|自治州|自治县|自治旗|地区|省|市|县|区|旗|乡|镇)$/,'');
  const searchable = [...index.values()].filter(p => p.level !== 'province').map(p => {
    const parts = path(p.id);
    const aliases = parts.reduce((all, part) =>
      all.flatMap(prefix => [prefix+norm(part.name), prefix+short(part.name)]), ['']);
    return {p, aliases:[...new Set(aliases)], leaf:norm(p.name), shortLeaf:short(p.name)};
  });
  function search(query, limit=60) {
    const q=norm(query);
    if (!q) return {total:0, matches:[]};
    const matched = searchable.flatMap(e=>{
      const score = e.leaf===q || e.shortLeaf===q ? 0 :
        e.aliases.includes(q) ? 1 :
        e.leaf.startsWith(q) || e.shortLeaf.startsWith(q) ? 2 :
        e.aliases.some(alias=>alias.includes(q)) ? 3 : -1;
      return score<0?[]:[{p:e.p,score}];
    });
    matched.sort((a,b)=>a.score-b.score || a.p.id.localeCompare(b.p.id));
    return {total:matched.length,matches:matched.slice(0,limit).map(x=>x.p)};
  }
  return {get:id=>index.get(id),children,path,label,timezone,search};
})();
if(typeof module !== 'undefined') module.exports = ChinaPlaces;
