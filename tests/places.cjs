const test=require('node:test'), assert=require('node:assert/strict');
const rows=require('../web/places-data.js'), p=require('../web/places.js');
test('local place snapshot: provinces, unique codes, valid coordinates and hierarchy',()=>{
  assert.equal(rows.filter(r=>r[3]==='province').length,34);
  assert.equal(new Set(rows.map(r=>r[0])).size,rows.length);
  assert.ok(rows.length>3500);
  for(const [id,parent,name,level,lat,lon] of rows){
    assert.ok(name && Number.isFinite(lat) && Number.isFinite(lon) && Math.abs(lat)<66 && Math.abs(lon)<=180, id);
    assert.ok(!parent || p.get(parent),id);
    assert.ok(p.path(id).length<=3,id);
  }
});
test('search supports county names and full names, preserves duplicate locations',()=>{
  assert.equal(p.search('福建泉州南安').matches[0].id,'350583');
  assert.equal(p.search('南安市').matches[0].id,'350583');
  assert.equal(p.label('350583'),'福建省 · 泉州市 · 南安市');
  assert.equal(p.get('350583').lat,24.9612);
  assert.equal(p.get('350583').lon,118.3849);
  assert.ok(p.search('鼓楼区').matches.filter(x=>x.name==='鼓楼区').length>1);
  assert.equal(p.search('台北信义').matches[0].name,'信義區');
  assert.equal(p.search('不存在的地区zz').total,0);
  assert.equal(p.search('福建',10).matches.length,10);
});
test('local timezones cover mainland, Hong Kong, Macau, Taiwan and international fallback',()=>{
  assert.equal(p.timezone('350583'),'Asia/Shanghai');
  assert.equal(p.timezone('810001'),'Asia/Hong_Kong');
  assert.equal(p.timezone('820001'),'Asia/Macau');
  assert.equal(p.timezone(p.search('台北信义').matches[0].id),'Asia/Taipei');
  assert.equal(p.timezone('SG'),'Asia/Singapore');
  assert.ok(p.children('110000').some(x=>x.name==='东城区'));
  assert.equal(p.path('110101').length,2);
});
