"""Run with python -m unittest discover -s tests -v from the repository root."""
import json
import unittest
from pathlib import Path

from fastapi.testclient import TestClient

from app import app

ROOT = Path(__file__).resolve().parents[1]


class StudioTests(unittest.TestCase):
    @classmethod
    def setUpClass(cls):
        cls.client = TestClient(app)
        cls.sample = json.loads((ROOT / 'web/sample.json').read_text(encoding='utf8'))

    def test_demo_matches_study(self):
        res = self.client.post('/api/study', json=self.sample['birth'])
        self.assertEqual(res.status_code, 200)
        self.assertEqual(res.json(), self.sample['data'])

    def test_local_assets(self):
        for name in ('/', '/sky.webp', '/planets.webp', '/web-does-not-exist',
                     '/chart.js', '/browser-study.js', '/vendor/astronomy.min.js'):
            response = self.client.get(name)
            self.assertEqual(response.status_code, 404 if 'not-exist' in name else 200)
            self.assertEqual(response.headers['cache-control'], 'no-store')

    def test_no_remote_model_without_consent(self):
        res = self.client.post('/api/dialogue', json=dict(
            stage=1, endpoint='glm', model='example', key='dummy', payload={}))
        self.assertEqual(res.status_code, 400)

    def test_foreign_origin(self):
        response = self.client.post('/api/study', json=self.sample['birth'],
                                    headers={'Origin': 'https://invalid.example'})
        self.assertEqual(response.status_code, 403)

    def test_invalid_time(self):
        params = dict(self.sample['birth'], birth='2021-03-14T02:30', tz='America/New_York')
        response = self.client.post('/api/study', json=params)
        self.assertEqual(response.status_code, 400)
        self.assertIn('不存在', response.json()['detail'])

    def test_ambiguous_time(self):
        params = dict(self.sample['birth'], birth='2021-11-07T01:30', tz='America/New_York')
        response = self.client.post('/api/study', json=params)
        self.assertEqual(response.status_code, 400)
        self.assertIn('歧义', response.json()['detail'])

