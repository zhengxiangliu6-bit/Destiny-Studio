"""Optional real Chromium smoke test: pip install playwright; set CHROMIUM_PATH."""
import os,sys,tempfile,json
from pathlib import Path
from playwright.sync_api import sync_playwright
ROOT=Path(__file__).resolve().parents[1];sys.path.insert(0,str(ROOT/'scripts'))
from experience import experience
from session import advance,import_history,save,load
with tempfile.TemporaryDirectory() as d:
 p=Path(d);data=json.loads((ROOT/'examples/demo-data.json').read_text(encoding="utf-8"));s=dict(stage=1,completed=[],narratives={},hypotheses=[])
 for n in range(1,4):advance(s,n,{'narrative':f'虚构章节 {n}'})
 s['hypotheses']=[{'period':'2010','claim':'测试假设','criterion':'测试','alternative':'无事件'}]
 report=p/'report.html';report.write_text(experience(data,s),encoding='utf8');errors=[];requests=[]
 with sync_playwright() as w:
  b=w.chromium.launch(executable_path=os.getenv('CHROMIUM_PATH','/usr/bin/chromium'),args=['--no-sandbox']);page=b.new_page(accept_downloads=True);page.on('pageerror',lambda e:errors.append(str(e)));page.on('request',lambda r:requests.append(r.url));page.goto(report.as_uri());page.get_by_role('button',name='太阳',exact=True).click();assert '黄经' in page.locator('.detail').first.inner_text();assert page.locator('[data-step="4"]').is_disabled();page.locator('[data-step="1"]').click();page.locator('.timeline button').first.click();assert '至' in page.locator('.timeline + .detail').inner_text();page.locator('[data-step="3"]').click();page.get_by_label('经历 1').fill('虚构经历');page.locator('#draft-consent').check();page.get_by_role('button',name='保存草稿').click();page.get_by_label('经历 1').fill('');page.get_by_role('button',name='恢复草稿').click();assert page.get_by_label('经历 1').input_value()=='虚构经历'
  with page.expect_download() as dl:page.get_by_role('button',name='导出经历 JSON').click()
  dl.value.save_as(p/'history.json');import_history(s,load(p/'history.json'));advance(s,4,{'narrative':'回溯','results':['unknown']});save(p/'session.json',s);s=load(p/'session.json');report.write_text(experience(data,s),encoding='utf8');page.reload();assert not page.locator('[data-step="4"]').is_disabled();page.locator('[data-step="3"]').click();assert page.get_by_label('经历 1').input_value()=='虚构经历'
  for n in range(5,8):advance(s,n,{'narrative':f'虚构章节 {n}'})
  report.write_text(experience(data,s),encoding='utf8');page.reload();page.locator('[data-step="6"]').click();assert '虚构章节 7' in page.locator('section:visible article').inner_text();assert not errors,errors;assert not any(u.startswith(('http:','https:')) for u in requests);b.close()
print('PASS: real Chromium, navigation, planet, timeline, draft, export/import, resume, final chapter, no network')
