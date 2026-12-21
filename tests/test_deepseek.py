"""Mock HTTP transport tests; neither secrets nor paid requests needed."""
import json
import unittest
from unittest.mock import patch
import httpx
from fastapi.testclient import TestClient
from app import app
from deepseek import URL
from credential_store import CredentialStore, SERVICE, ACCOUNT

KEY = 'fictional-test-credential'
BASE = {'key': KEY, 'model': 'deepseek-flash', 'consent': True}


class FakeVault:
    def __init__(self): self.data = {}
    def get_password(self, service, account): return self.data.get((service, account))
    def set_password(self, service, account, value): self.data[(service, account)] = value
    def delete_password(self, service, account): del self.data[(service, account)]


CARD = {'title': '主题', 'insight': '象征发现', 'detail': '依据的解释',
        'evidence': ['第五宫'], 'question': '你如何理解？', 'anchor': 'h5'}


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

    def test_each_chapter_and_final_report(self):
        for stage in range(1, 8):
            with self.subTest(stage=stage):
                self.reply['choices'][0]['message']['content'] = json.dumps({'sections':[CARD]*(5 if stage == 7 else 3)})
                response = self.client.post('/api/deepseek/explore', json={
                    **BASE, 'stage': stage, 'question': '问题', 'payload': {'selection': {'id': 'h5'}}})
                self.assertEqual(response.status_code, 200)
                body = json.loads(self.calls[-1].content)
                self.assertEqual(body['max_tokens'], 3600 if stage == 7 else 2200)
                self.assertEqual(body['response_format'], {'type':'json_object'})
                self.assertEqual(len(response.json()['sections']), 5 if stage == 7 else 3)
                self.assertIn('依据：第五宫', response.json()['text'])
                self.assertIn('h5', body['messages'][1]['content'])
                self.assertIn('问题', body['messages'][1]['content'])
                if stage == 7:
                    self.assertIn('命运之书', body['messages'][0]['content'])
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

    def test_session_fallback(self):
        with patch('deepseek.credentials', CredentialStore(lambda: None)):
            r = self.client.post('/api/deepseek/config', json={'key': KEY})
            self.assertEqual(r.json()['storage'], 'session')
            self.assertNotIn(KEY, r.text)
            self.assertEqual(self.client.post('/api/deepseek/test', json={'consent': True}).status_code, 200)
            self.assertFalse(self.client.delete('/api/deepseek/config').json()['configured'])
        self.assertFalse(CredentialStore(lambda: None).status()['configured'])

    def test_invalid_card_output_is_not_rendered_as_chat(self):
        for content in ('plain chat', '{"sections":[]}', '{"sections":[1,2,3]}'):
            self.reply['choices'][0]['message']['content'] = content
            r = self.client.post('/api/deepseek/explore', json={**BASE, 'stage': 1, 'payload': {}})
            self.assertEqual(r.status_code, 502)
            self.assertNotIn(content, r.text)

    def test_config_cross_origin(self):
        r = self.client.post('/api/deepseek/config', json={'key': KEY},
                             headers={'Origin':'https://foreign.example'})
        self.assertEqual(r.status_code, 403)
        self.assertFalse(self.store.status()['configured'])
