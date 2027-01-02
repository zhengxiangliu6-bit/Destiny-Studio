"""Mock HTTP transport tests; neither secrets nor paid requests needed."""
import json
import unittest
from unittest.mock import patch
import httpx
from fastapi.testclient import TestClient
from app import app
from deepseek import URL
from credential_store import CredentialStore
from pathlib import Path
from reading_sources import catalogue

KEY = 'fictional-test-credential'
BASE = {'key': KEY, 'model': 'deepseek-flash', 'consent': True}


class FakeVault:
    def __init__(self): self.data = {}
    def get_password(self, service, account): return self.data.get((service, account))
    def set_password(self, service, account, value): self.data[(service, account)] = value
    def delete_password(self, service, account): del self.data[(service, account)]


CARD = {'title': '主题', 'insight': '象征发现', 'detail': '依据的解释',
        'evidence': ['E1'], 'question': '你如何理解？', 'anchor': 'h5'}


class DeepSeekTests(unittest.TestCase):
    def setUp(self):
        self.client = TestClient(app)
        self.calls = []
        self.vault = FakeVault()
        self.store = CredentialStore(lambda: self.vault)
        self.storage_patch = patch('deepseek.credentials', self.store)
        self.storage_patch.start()
        self.addCleanup(self.storage_patch.stop)
        self.reply = {'choices': [{'message': {'content': '连接成功', 'reasoning_content': 'private'}, 'finish_reason': 'stop'}],
                      'usage': {'prompt_tokens': 10, 'completion_tokens': 3, 'total_tokens': 13}}
        self.code = 200
        self.failure = None
        original = httpx.AsyncClient

        def handle(req):
            self.calls.append(req)
            if self.failure:
                raise self.failure('test', request=req)
            return httpx.Response(self.code, json=self.reply)
        self.patch = patch('deepseek.httpx.AsyncClient',
                           side_effect=lambda **kw: original(transport=httpx.MockTransport(handle), **kw))
        self.patch.start()
        self.addCleanup(self.patch.stop)

    def test_connection_only_sends_fixed_prompt(self):
        response = self.client.post('/api/deepseek/test', json={**BASE, 'birth': 'private birthday'})
        self.assertEqual(response.status_code, 200)
        call, = self.calls
        self.assertEqual(str(call.url), URL)
        self.assertEqual(call.headers['authorization'], 'Bearer ' + KEY)
        body = json.loads(call.content)
        self.assertEqual(body['model'], 'deepseek-flash')
        self.assertEqual(body['max_tokens'], 64)
        self.assertEqual(body['thinking'], {'type': 'disabled'})
        self.assertNotIn('private birthday', call.content.decode())
        self.assertNotIn(KEY, call.content.decode())
        self.assertNotIn(KEY, response.text)
        self.assertNotIn('reasoning_content', response.text)
        self.assertEqual(response.json()['usage']['total_tokens'], 13)

    def test_chart_portrait_scope_sources_and_data_minimization(self):
        chart = json.loads((Path(__file__).parents[1] / 'web/sample.json').read_text(encoding='utf-8'))['data']['natal']
        payload = {
            'purpose': 'portrait', 'natal': chart, 'focus': '事业',
            'selection': {'house': 10, 'lord': 'Moon', 'lord_house': 7},
            'visual_targets': [
                {'anchor': key, 'label': label} for key, label in
                [('h10', '第十宫'), ('Moon', '月亮'), ('Sun', '太阳'), ('h1', '第一宫'), ('Jupiter', '木星')]
            ],
            'prior': 'private conversation', 'history': 'private dates', 'journey': 'private notes',
        }
        def send(refs, stage=1, consent=True, repeat=False):
            cards = [{**CARD, 'evidence': [ref], 'insight': '同一段' if repeat else '解读' + str(i)}
                     for i, ref in enumerate(refs)]
            self.reply['choices'][0]['message']['content'] = json.dumps({'sections': cards})
            return self.client.post('/api/deepseek/explore', json={
                **BASE, 'stage': stage, 'consent': consent, 'payload': payload})
        table = catalogue(payload, 1)
        def ref(target, prefix=None):
            return next(k for k, v in table.items() if v['target'] == target
                        and (prefix is None or v['label'].startswith(prefix)))
        valid = [ref('h10', '第 10 宫主'), ref('Sun'), ref('Moon'), ref('Jupiter')]
        self.assertEqual(send(valid, stage=3).status_code, 400)
        self.assertEqual(send(valid, consent=False).status_code, 400)
        self.assertFalse(self.calls)
        result = send(valid)
        self.assertEqual(result.status_code, 200, result.text)
        self.assertEqual(result.json()['sections'][0]['anchor'], 'h10')
        self.assertEqual(result.json()['notice'], '')
        self.assertNotIn('private', self.calls[-1].content.decode())
        self.assertNotIn(chart['utc'], self.calls[-1].content.decode())
        self.assertIn('全盘初读', json.loads(self.calls[-1].content)['messages'][0]['content'])
        for invalid in (valid[:2], [valid[0], valid[0], valid[1], valid[1]], ['E9999'] * 4):
            self.assertEqual(send(invalid).status_code, 502)
        self.assertEqual(send(valid, repeat=True).status_code, 502)

        # Harmless presentation variations and one invalid card must not throw
        # away the three grounded, distinct cards. No fabricated reference survives.
        result = send([valid[0].lower(), '[' + valid[1] + ']', {'id': valid[2]}, 'E9999'])
        self.assertEqual(result.status_code, 200, result.text)
        self.assertEqual(len(result.json()['sections']), 3)
        self.assertIn('已舍弃', result.json()['notice'])
        self.assertNotIn('E9999', result.text)
        self.assertIn('仅保留部分解读', send(valid[:3]).json()['notice'])

        # No visual icon is required for a valid, calculated theme reference.
        payload['visual_targets'] = []
        result = send(valid)
        self.assertEqual(result.status_code, 200, result.text)
        self.assertEqual(result.json()['notice'], '')
        self.assertEqual(result.json()['sections'][0]['anchor'], '')

        # Missing theme coverage is explicitly partial, rather than falsely complete.
        result = send([ref('Sun'), ref('Jupiter'), ref('Saturn'), ref('Mars')])
        self.assertEqual(result.status_code, 200, result.text)
        self.assertIn('主题的依据未覆盖', result.json()['notice'])

        # A fenced JSON response and a joined string of known reference IDs
        # are recoverable without a second paid request.
        cards = [{**CARD, 'insight': str(i), 'evidence': k, 'question': None}
                 for i, k in enumerate(valid)]
        cards[0]['evidence'] = valid[0] + '、' + valid[1]
        self.reply['choices'][0]['message']['content'] = ' ```json\n' + json.dumps({'sections': cards}) + '\n``` '
        before = len(self.calls)
        r = self.client.post('/api/deepseek/explore', json={**BASE, 'stage': 1, 'payload': payload})
        self.assertEqual(r.status_code, 200, r.text)
        self.assertEqual(len(self.calls), before + 1)
        self.assertEqual(len(r.json()['sections'][0]['evidence']), 2)
        self.assertEqual(r.json()['sections'][0]['question'], '')


    def test_each_chapter_and_final_report(self):
        chart = json.loads((Path(__file__).parents[1] / 'web/sample.json').read_text(encoding='utf-8'))['data']['natal']
        for stage in range(1, 8):
            with self.subTest(stage=stage):
                self.reply['choices'][0]['message']['content'] = json.dumps({'sections':[CARD]*(5 if stage == 7 else 3)})
                response = self.client.post('/api/deepseek/explore', json={
                    **BASE, 'stage': stage, 'question': '问题', 'payload': {'natal': chart,
                        'selection': {'id': 'h5'},'visual_targets':[{'anchor':'h5','label':'第五宫'}]}})
                self.assertEqual(response.status_code, 200)
                body = json.loads(self.calls[-1].content)
                self.assertEqual(body['max_tokens'], 3600 if stage == 7 else 2200)
                self.assertEqual(body['response_format'], {'type':'json_object'})
                self.assertEqual(len(response.json()['sections']), 5 if stage == 7 else 3)
                sources = json.loads(body['messages'][1]['content'])['sources']
                self.assertIn('依据：' + sources['E1']['label'], response.json()['text'])
                if stage != 7:
                    self.assertEqual(response.json()['sections'][0]['anchor'], 'h5')
                self.assertIn('h5', body['messages'][1]['content'])
                self.assertIn('问题', body['messages'][1]['content'])
                if stage == 7:
                    self.assertIn('人生之书', body['messages'][0]['content'])
                    self.assertIn('未探索', body['messages'][0]['content'])

    def test_no_consent_no_calls(self):
        for endpoint, extra in [('test', {}), ('explore', {'stage': 7, 'payload': {}})]:
            self.assertEqual(self.client.post('/api/deepseek/' + endpoint,
                json={**BASE, 'consent': False, **extra}).status_code, 400)
        self.assertEqual(self.calls, [])

    def test_safe_validation_no_key_leak(self):
        for data in ({**BASE, 'model': 'invalid'}, {**BASE, 'key': KEY*50},
                     {**BASE, 'key': KEY+'\ninternal'}):
            r = self.client.post('/api/deepseek/test', json=data)
            self.assertIn(r.status_code, (400, 422))
            self.assertNotIn(KEY, r.text)
        self.assertFalse(self.calls)

    def test_errors_are_actionable_and_do_not_echo_body(self):
        for code, expected in [(401, 'API Key'), (402, '余额'), (429, '频繁'), (503, '繁忙')]:
            self.code, self.reply = code, {'error': KEY}
            r = self.client.post('/api/deepseek/test', json=BASE)
            self.assertEqual(r.status_code, 502)
            self.assertIn(expected, r.json()['detail'])
            self.assertNotIn(KEY, r.text)
        self.failure = httpx.ReadTimeout
        self.assertIn('超时', self.client.post('/api/deepseek/test', json=BASE).json()['detail'])

    def test_truncated_and_empty_reply(self):
        self.reply['choices'][0]['finish_reason'] = 'length'
        r = self.client.post('/api/deepseek/test', json=BASE)
        self.assertTrue(r.json()['truncated'])
        self.reply['choices'][0]['message']['content'] = ''
        self.assertEqual(self.client.post('/api/deepseek/test', json=BASE).status_code, 502)

    def test_foreign_origin_and_oversized_context(self):
        r = self.client.post('/api/deepseek/test', json=BASE,
                             headers={'Origin':'https://foreign.example'})
        self.assertEqual(r.status_code, 403)
        r = self.client.post('/api/deepseek/explore', json={**BASE, 'stage': 7,
                             'payload': {'data':'x'*100001}})
        self.assertEqual(r.status_code, 400)
        self.assertFalse(self.calls)

    def test_saved_config_survives_store_restart_and_never_reads_back_key(self):
        r = self.client.post('/api/deepseek/config', json={'key': KEY, 'model': 'deepseek-v4-pro'})
        self.assertEqual(r.json(), {'configured': True, 'model': 'deepseek-v4-pro', 'storage': 'secure'})
        self.assertNotIn(KEY, r.text)
        with patch('deepseek.credentials', CredentialStore(lambda: self.vault)):
            status = self.client.get('/api/deepseek/config')
            self.assertNotIn(KEY, status.text)
            self.assertTrue(status.json()['configured'])
            r = self.client.post('/api/deepseek/test', json={'consent': True})
            self.assertEqual(r.status_code, 200)
            self.assertEqual(self.calls[-1].headers['authorization'], 'Bearer ' + KEY)
            self.assertEqual(json.loads(self.calls[-1].content)['model'], 'deepseek-v4-pro')
            self.assertFalse(self.client.delete('/api/deepseek/config').json()['configured'])
        self.assertFalse(self.store.status()['configured'])

    def test_unavailable_vault_never_reports_temporary_save(self):
        with patch('deepseek.credentials', CredentialStore(lambda: None)):
            r = self.client.post('/api/deepseek/config', json={'key': KEY})
            self.assertEqual(r.status_code, 503)
            self.assertNotIn(KEY, r.text)
            self.assertFalse(self.client.get('/api/deepseek/config').json()['configured'])
            self.assertEqual(self.client.post('/api/deepseek/test', json={'consent': True}).status_code, 400)
            self.assertFalse(self.calls)

    def test_invalid_card_output_is_not_rendered_as_chat(self):
        for content in ('plain chat', '{"sections":[]}', '{"sections":[1,2,3]}'):
            self.reply['choices'][0]['message']['content'] = content
            r = self.client.post('/api/deepseek/explore', json={**BASE, 'stage': 1, 'payload': {'visual_targets':[{'anchor':'h5','label':'第五宫'}]}})
            self.assertEqual(r.status_code, 502)
            self.assertNotIn(content, r.text)

    def test_config_cross_origin(self):
        r = self.client.post('/api/deepseek/config', json={'key': KEY},
                             headers={'Origin':'https://foreign.example'})
        self.assertEqual(r.status_code, 403)
        self.assertFalse(self.store.status()['configured'])

    def test_bad_citations_rejected_and_model_cannot_steer_unrelated_anchor(self):
        payload = {'visual_targets': [{'anchor': 'h2', 'label': '第二宫'}, {'anchor':'h5','label':'第五宫'}]}
        for bad in ('E999', '火星位于第一宫'):
            self.reply['choices'][0]['message']['content'] = json.dumps({'sections':[dict(CARD,evidence=[bad])]*3})
            r = self.client.post('/api/deepseek/explore', json={**BASE,'stage':1,'payload':payload})
            self.assertEqual(r.status_code, 502)
            self.assertNotIn(bad, r.text)
        self.reply['choices'][0]['message']['content'] = json.dumps({'sections':[CARD]*3})
        r = self.client.post('/api/deepseek/explore', json={**BASE,'stage':1,'payload':payload})
        self.assertEqual(r.json()['sections'][0]['anchor'], 'h2')
        self.assertEqual(r.json()['sections'][0]['evidence'], ['第二宫'])

    def test_invalid_candidate_does_not_replace_existing_credential(self):
        self.store.save(KEY, 'deepseek-flash')
        self.code = 401
        r = self.client.post('/api/deepseek/test',json={**BASE,'key':'fictional-candidate'})
        self.assertEqual(r.status_code,502)
        self.assertEqual(self.store.read()[0][0],KEY)

    def test_storage_failure_does_not_report_success_or_expose_secret(self):
        with patch.object(self.vault,'set_password',side_effect=RuntimeError(KEY)):
            r=self.client.post('/api/deepseek/config',json={'key':KEY})
            self.assertEqual(r.status_code,503)
            self.assertNotIn(KEY,r.text)
        self.store.save(KEY,'deepseek-flash')
        with patch.object(self.vault,'delete_password',return_value=None):
            self.assertEqual(self.client.delete('/api/deepseek/config').status_code,503)
            self.assertTrue(self.store.status()['configured'])
        with patch.object(self.vault,'get_password',side_effect=RuntimeError(KEY)):
            self.assertEqual(self.client.get('/api/deepseek/config').json()['storage'],'locked')
            self.assertEqual(self.client.post('/api/deepseek/config',json={'key':KEY}).status_code,503)

    def test_no_consent_or_no_sources_costs_nothing(self):
        r=self.client.post('/api/deepseek/explore',json={**BASE,'stage':3,'payload':{}})
        self.assertEqual(r.status_code,400)
        self.assertFalse(self.calls)

    def test_structure_and_local_dates_are_supported_and_excludable(self):
        path = Path(__file__).parents[1] / 'web/sample.json'
        d = json.loads(path.read_text(encoding='utf8'))['data']
        labels = [x['label'] for x in catalogue(d, 1).values()]
        self.assertTrue(any('四元素' in x and '火 4' in x and '风 4' in x for x in labels))
        self.assertTrue(any('十星最小偏差' in x and '水星三分海王星' in x for x in labels))
        d['birthday_window'] = {'age': 25, 'groups': [
            {'planet': 'Jupiter', 'target': 'Sun', 'aspect': 90, 'dates': ['2027-01-01']}]}
        d['timing'] = {'index': 2}
        self.assertTrue(any('出生地日期 2027-01-01' in x['label'] for x in catalogue(d, 2).values()))
        d['excluded_chapters'] = [1, 5]
        self.assertFalse(any('出生地日期' in x['label'] or '十星' in x['label'] for x in catalogue(d, 7).values()))

    def test_source_catalogue_points_to_actual_book_chapters(self):
        d=json.loads((Path(__file__).parents[1] / 'web/sample.json').read_text(encoding='utf-8'))['data']
        d['visual_targets']=[{'anchor':f'b{i}','label':str(i)} for i in range(1,8)]
        d['chart_facts']=d['evidence']['facts']
        d['retrospective']=[{'period':'2007','result':'mismatch'}]
        table=list(catalogue(d,7).values())
        self.assertTrue(any(s['anchor']=='b1' and '平北交点' in s['label'] for s in table))
        self.assertTrue(any(s['anchor']=='b4' and '不符合' in s['label'] for s in table))
        self.assertTrue(any(s['anchor']=='b5' and 'UTC' in s['label'] for s in table))

    def test_book_evidence_respects_exclusions_even_with_extra_data(self):
        d = json.loads((Path(__file__).parents[1] / 'web/sample.json').read_text(encoding='utf-8'))['data']
        d['visual_targets'] = [{'anchor': f'b{i}', 'label': str(i)} for i in range(1, 8)]
        d['retrospective'] = [{'period': '2007', 'result': 'mismatch'}]
        d['excluded_chapters'] = [1, 3, 4]
        table = list(catalogue(d, 7).values())
        self.assertTrue(any(s['anchor'] == 'b5' for s in table))
        self.assertFalse(any(s['anchor'] in ('b1', 'b3', 'b4') for s in table))
        d['excluded_chapters'] = [8]
        with self.assertRaises(ValueError):
            catalogue(d, 7)

    def test_lot_and_theme_sources_link_to_their_calculated_targets(self):
        d = json.loads((Path(__file__).parents[1] / 'web/sample.json').read_text(encoding='utf-8'))['data']
        d['themes'] = d['evidence']['themes']
        d['zr_l2'] = d['cycles']['zr_l2']
        d['visual_targets'] = [{'anchor': k, 'label': k} for k in ['p1', 'l0-0', 'b6']]
        third = list(catalogue(d, 3).values())
        self.assertTrue(any(s['anchor'] == 'l0-0' and '福点 L2' in s['label'] for s in third))
        for stage, anchor in [(6, 'p1'), (7, 'b6')]:
            sources = list(catalogue(d, stage).values())
            self.assertTrue(any(s['anchor'] == anchor and '财富 · 第 8 宫主' in s['label'] for s in sources))
