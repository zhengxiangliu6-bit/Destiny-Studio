"""Opt-in browser smoke test for the birth form; no AI requests or real credentials."""
import os
from playwright.sync_api import sync_playwright


def run():
    base = 'http://127.0.0.1:' + str(int(os.getenv('DESTINY_TEST_PORT', '8765'))) + '/'
    with sync_playwright() as pw:
        browser = pw.chromium.launch(executable_path=os.getenv('CHROMIUM_EXECUTABLE'),
                                    args=['--no-sandbox', '--disable-dev-shm-usage'])
        for width in (390, 1280):
            page = browser.new_page(viewport={'width': width, 'height': 844}, reduced_motion='reduce')
            errors = []
            page.on('pageerror', lambda e: errors.append(str(e)))
            page.route('**/api/deepseek/**', lambda r: r.abort())
            page.goto(base)
            page.locator('#create').click()
            field = lambda name: page.locator(f'#birth [name={name}]')
            field('birth').fill('1997-06-13T07:20')
            field('year').fill('2026')
            page.get_by_text('继续填写出生地点', exact=True).click()
            field('province').select_option('350000')
            field('city').select_option('350500')
            field('district').select_option('350583')
            assert field('lat').input_value() == '24.9612'
            assert field('lon').input_value() == '118.3849'
            field('placeQuery').fill('福建泉州市南安')
            field('placeMatches').select_option('350583')
            assert field('province').input_value() == '350000'
            assert field('city').input_value() == '350500'
            assert field('district').input_value() == '350583'
            page.get_by_text('核对资料', exact=True).click()
            page.get_by_text('世界时 1997-06-12 23:20:00 UTC', exact=True).wait_for()
            assert '福建省 · 泉州市 · 南安市' in page.locator('#content').inner_text()
            page.get_by_text('修改地点', exact=True).click()
            field('province').select_option('810000')
            field('city').select_option('810001')
            assert field('tz').input_value() == 'Asia/Hong_Kong'
            field('province').select_option('710000')
            field('placeQuery').fill('台北信义')
            field('placeMatches').select_option('tw63000020')
            assert field('tz').input_value() == 'Asia/Taipei'
            page.locator('#coordinates summary').click()
            field('lat').fill('25.03')
            assert field('province').input_value() == ''
            assert field('lat').input_value() == '25.03'
            assert not errors, errors
            print('OK birth picker', width, flush=True)
            page.close()
        browser.close()


if __name__ == '__main__':
    run()
