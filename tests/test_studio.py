"""Run with python -m unittest discover -s tests -v from the repository root."""
import json
import unittest
from unittest.mock import patch
from pathlib import Path

from fastapi.testclient import TestClient

from app import app

ROOT = Path(__file__).resolve().parents[1]


class StudioTests(unittest.TestCase):
    @classmethod
    def setUpClass(cls):
        cls.client = TestClient(app)
        cls.sample = json.loads((ROOT / 'web/sample.json').read_text(encoding='utf8'))

    def test_preflight_shares_clock_and_fold_with_full_chart(self):
        birth = self.sample['birth']
        preview = self.client.post('/api/birth-check', json=birth)
        self.assertEqual(preview.status_code, 200)
        self.assertEqual(preview.json(), {'utc': self.sample['data']['natal']['utc']})
        conflict = dict(birth, birth='2021-11-07T01:30', tz='America/New_York')
        self.assertEqual(self.client.post('/api/birth-check', json=conflict).status_code, 400)
        for fold, hour in [(0, '05'), (1, '06')]:
            res = self.client.post('/api/birth-check', json=dict(conflict, fold=fold))
            self.assertIn('T' + hour + ':30', res.json()['utc'])

    def test_demo_matches_study(self):
        res = self.client.post('/api/study', json=self.sample['birth'])
        self.assertEqual(res.status_code, 200)
        self.assertEqual(res.json(), self.sample['data'])

    def test_browser_chart_fallback_preserves_local_service(self):
        with patch('app.NATIVE_AVAILABLE', False):
            self.assertEqual(self.client.get('/api/runtime').json()['engine'], 'browser')
            res = self.client.post('/api/study', json=self.sample['birth'])
            self.assertEqual(res.status_code, 503)
            self.assertIn('浏览器', res.json()['detail'])
            self.assertEqual(self.client.get('/insights.js').status_code, 200)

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


    def test_api_requires_local_peer_and_same_origin(self):
        for headers in [{'Origin': 'https://testserver'}, {'Sec-Fetch-Site':'cross-site'}]:
            self.assertEqual(self.client.get('/api/deepseek/config',headers=headers).status_code,403)
        res=self.client.get('/')
        self.assertIn("frame-ancestors 'none'",res.headers['content-security-policy'])
        self.assertEqual(res.headers['referrer-policy'],'no-referrer')
        self.assertEqual(res.headers['x-frame-options'],'DENY')

    def test_invalid_fold_and_calendar_date(self):
        params=dict(self.sample['birth'],fold=2)
        self.assertEqual(self.client.post('/api/study',json=params).status_code,422)
        params=dict(self.sample['birth'],birth='2001-02-29T12:00')
        self.assertEqual(self.client.post('/api/study',json=params).status_code,400)

    def test_review_sampling_includes_early_and_recent_history(self):
        h=self.sample['data']['hypotheses']
        self.assertEqual(len(h),8)
        self.assertTrue(int(h[-1]['period'])-int(h[0]['period'])>10)
        self.assertTrue(all(row['claim'].startswith(row['event']['utc_date'][:7]) for row in h))
        self.assertEqual([row['period'] for row in h],sorted(set(row['period'] for row in h)))

    def test_natal_uses_mean_node_as_point_not_eleventh_planet(self):
        res=self.client.post('/api/natal',json=self.sample['birth']).json()['natal']
        self.assertEqual(len(res['planets']),10)
        self.assertEqual(res['nodes']['method'],'mean')
        a,b=res['nodes']['north'],res['nodes']['south']
        self.assertAlmostEqual((a['longitude']-b['longitude'])%360,180)
        self.assertEqual((a['whole_sign_house']-b['whole_sign_house'])%12,6)
        self.assertTrue(any(p['speed']<0 for p in res['planets'].values()))

    def test_no_review_before_sixth_birthday(self):
        from app import review_questions
        from datetime import datetime,timezone
        start=datetime(2026,1,1,tzinfo=timezone.utc)
        self.assertEqual(review_questions(start.replace(year=2023),self.sample['data']['natal'],start),[])

    def test_real_loopback_and_remote_peer_are_distinguished(self):
        from asyncio import run
        import httpx

        async def check(peer):
            transport = httpx.ASGITransport(app=app, client=(peer, 40000))
            base = 'http://127.0.0.1:8765'
            async with httpx.AsyncClient(transport=transport, base_url=base) as client:
                return await client.post('/api/natal', json=self.sample['birth'], headers={'Origin': base})

        self.assertEqual(run(check('127.0.0.1')).status_code, 200)
        self.assertEqual(run(check('192.0.2.1')).status_code, 403)

    def test_old_chart_has_annual_lord_but_no_second_firdaria(self):
        from app import Study, calculate
        d = calculate(Study(**dict(self.sample['birth'], birth='1925-08-15T12:00')))
        self.assertEqual(d['cycles']['firdaria'][-1]['end'][:4], '2000')
        self.assertEqual(d['cycles']['profections'][101]['house'], 6)
        self.assertGreater(int(d['cycles']['profections'][-1]['start'][:4]), 2035)

    def test_future_scan_cannot_start_before_birth_in_western_hemisphere(self):
        params = dict(self.sample['birth'], birth='2025-12-31T23:30', tz='America/New_York')
        self.assertEqual(self.client.post('/api/study', json=params).status_code, 400)

    def test_transit_includes_left_boundary_once_and_excludes_right_boundary(self):
        from datetime import datetime, timedelta, timezone
        from unittest.mock import patch
        from astro import jd, transits

        t = datetime(2020, 1, 1, tzinfo=timezone.utc)
        chart = {'planets': {'Sun': {'longitude': 40}}, 'asc': 113, 'mc': 190}
        with patch('astro.pos', side_effect=lambda j, body: 40 + (j - jd(t)) * 0.1):
            before = transits(t, chart, t - timedelta(hours=6), 1, until=t)
            after = transits(t, chart, t, 1, until=t + timedelta(days=2))
        self.assertEqual(before, [])
        self.assertEqual(len(after), 5)
        self.assertTrue(all(h['utc_time'] == t.isoformat() for h in after))
