"""Opt-in browser smoke test. Start the local server first. Uses a fresh browser,
fictional records, and a stub for every DeepSeek endpoint. No real API key.
"""
from pathlib import Path
import json
import os
from playwright.sync_api import sync_playwright


def click(page, text):
    page.get_by_text(text, exact=True).first.click()


def test_chapters(page):
    page.locator('#sampleStart').click()
    page.locator('[data-topic="事业"]').click()
    for chapter in range(6):
        assert page.evaluate('stage') == chapter
        for _ in range(7):
            if page.locator('.responses .note').count():
                break
            if page.locator('.agePicker').count():
                page.locator('.agePicker input').press('Home')
                assert '0 岁' in page.locator('.agePicker').inner_text()
                click(page, '回到参考日')
            if page.locator('.windows').count():
                click(page, '一年')
            if chapter == 0 and page.locator('[data-evidence="h10"]').count():
                page.locator('[data-evidence="h10"]').first.click()
                assert '第 10 宫' in page.locator('#content').inner_text()
                page.locator('#closePanel').click()
            page.locator('#continueStory').click()
        page.locator('.responses .note').wait_for()
        if chapter == 4:
            assert '一年' in page.locator('#story .reading').inner_text()
        page.locator('.responses button').nth(1).click()
        if not chapter:
            click(page, '写手记')
            page.locator('#content textarea').fill('私人手记')
            click(page, '保存')
        page.locator('#continueStory').click()
    assert page.evaluate('stage') == 6
    page.locator('#openBook').click()
    page.locator('.pageActions button').last.click()
    assert '私人手记' in page.locator('.folio').inner_text()
    click(page, '回到本命星盘')
    click(page, '返回人生之书')
    assert '私人手记' in page.locator('.folio').inner_text()
    assert page.evaluate('localStorage.length') == 0


def test_study(page, sent):
    page.locator('#create').click()
    page.locator('#birth [name=birth]').fill('1997-06-13T07:20')
    page.locator('#birth [name=year]').fill('2026')
    click(page, '继续填写出生地点')
    page.locator('#birth [name=province]').select_option('330000')
    page.locator('#birth [name=city]').select_option('330100')
    click(page, '核对资料')
    page.get_by_text('世界时 1997-06-12 23:20:00 UTC', exact=True).wait_for()
    page.locator('#birth [type=submit]').click()
    page.locator('[data-topic="财富"]').click(timeout=30000)
    assert page.evaluate('isLocal && !state.demo && state.data.natal.planets.Sun.longitude > 0')
    click(page, '为什么这样读')
    click(page, '从第 2 宫看起')
    page.locator('#story .skyLink').first.click()
    assert '第二宫' in page.locator('#content').inner_text()
    page.locator('#closePanel').click()
    page.locator('#continueStory').wait_for()
    page.locator('#nav button').nth(3).click()
    page.locator('#story .skyLink').first.click()
    assert not page.locator('#content blockquote').count()
    page.locator('#content textarea').fill('不传这条回忆')
    click(page, '揭示对照问题')
    page.locator('#content select').last.select_option('mismatch')
    click(page, '记入本次探索')
    assert page.evaluate('localStorage.length') == 0
    page.locator('#archiveToggle').click()
    page.locator('#content .check input').first.check()
    page.reload()
    page.locator('#resume').click()
    click(page, '恢复上次探索')
    page.locator('#app[data-scene="3"]').wait_for(timeout=30000)
    assert page.evaluate("saveHere && state.history[0].result==='mismatch'")
    for i in [1, 2, 4, 5, 6]:
        page.locator('#nav button').nth(i).click()
    page.locator('#openBook').click()
    click(page, '整理与导出')
    page.locator('#content .check input').nth(3).uncheck()
    for action in ['保存离线书籍', '保存 Markdown']:
        with page.expect_download() as file:
            click(page, action)
        text = file.value.path().read_text(encoding='utf-8')
        assert '人生之书' in text and '不传这条回忆' not in text and '<script' not in text
    page.locator('#closePanel').click()
    page.locator('#composeBook').click()
    assert not sent
    page.locator('.aiExploreControls input[type=checkbox]').last.check()
    click(page, '生成人生之书')
    click(page, '进入 AI 书页')
    assert '模拟解读' in page.locator('.folio').inner_text()
    assert len(sent) == 1 and '不传这条回忆' not in str(sent)
    assert 4 in sent[0]['payload']['excluded_chapters']


def test_archive(page):
    sample = json.loads((Path(__file__).parents[1] / 'web' / 'sample.json').read_text(encoding='utf-8'))
    data = dict(version=1, demo=True, birth=sample['birth'], history={}, messages={},
                stage=2, unlocked=3, focus='家庭')
    page.locator('#archiveFile').set_input_files({
        'name': 'v1.json', 'mimeType': 'application/json', 'buffer': json.dumps(data).encode()
    })
    page.locator('#app[data-scene="2"]').wait_for()
    assert page.evaluate('state.version===2 && state.focus==="家庭" && !saveHere')


def run():
    base = 'http://127.0.0.1:' + str(int(os.getenv('DESTINY_TEST_PORT', '8765'))) + '/'
    errors, sent = [], []

    def mock(route):
        if route.request.url.endswith('/config'):
            return route.fulfill(json=dict(configured=True, storage='secure', model='deepseek-flash'))
        if not route.request.url.endswith('/explore'):
            errors.append('unexpected API request')
            return route.abort()
        sent.append(route.request.post_data_json)
        sections = [dict(title='要点'+str(i), insight='模拟解读', detail='说明', question='问题',
                         anchor='b1', anchors=['b1'], evidence=['本命盘']) for i in range(5)]
        route.fulfill(json=dict(text='模拟成书', sections=sections, truncated=False,
                                model='deepseek-flash', usage={}, elapsed_ms=0))

    with sync_playwright() as pw:
        browser = pw.chromium.launch(executable_path=os.getenv('CHROMIUM_EXECUTABLE'))
        for w, h, task in [(390, 844, test_study), (1440, 900, test_chapters),
                           (320, 568, test_chapters), (390, 844, test_chapters), (960, 640, test_archive)]:
            page = browser.new_page(viewport=dict(width=w, height=h), reduced_motion='reduce',
                                    locale='zh-CN', has_touch=w < 500)
            page.on('pageerror', lambda error: errors.append(str(error)))
            page.route('**/api/deepseek/**', mock)
            page.set_default_timeout(9000)
            page.goto(base)
            page.wait_for_function('!!window.document.querySelector("#sampleStart:not(:disabled)")')
            if task is test_study:
                task(page, sent)
            else:
                task(page)
            assert not errors, errors
            page.close()
            print('OK', task.__name__, w, h, flush=True)
        assert len(sent) == 1
        browser.close()


if __name__ == '__main__':
    run()
