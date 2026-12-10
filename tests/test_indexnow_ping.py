import datetime as dt
import json
import unittest
from pathlib import Path

from scripts import indexnow_ping


class FakeDb:
    def __init__(self):
        self.calls = []

    def request(self, table, params=''):
        self.calls.append((table, params))
        if table == 'notices':
            return [{'slug': 'road-closure-main-street'}, {'slug': 'status-power'}]
        if table == 'deadlines':
            return [{'id': 'abc-123'}]
        raise AssertionError(table)


class IndexNowTests(unittest.TestCase):
    def test_collect_urls_builds_notice_and_deadline_urls(self):
        since = dt.datetime(2026, 12, 9, tzinfo=dt.timezone.utc)
        urls = indexnow_ping.collect_urls(FakeDb(), since)
        self.assertEqual(urls, [
            'https://parispulse.ca/',
            'https://parispulse.ca/notice/road-closure-main-street',
            'https://parispulse.ca/notice/status-power',
            'https://parispulse.ca/deadline/abc-123',
        ])

    def test_collect_urls_only_asks_for_verified_rows(self):
        db = FakeDb()
        since = dt.datetime(2026, 12, 9, tzinfo=dt.timezone.utc)
        indexnow_ping.collect_urls(db, since)
        notices_params = db.calls[0][1]
        deadlines_params = db.calls[1][1]
        self.assertIn('verification_status=eq.verified', notices_params)
        self.assertIn('verified_at=not.is.null', deadlines_params)
        self.assertIn('created_at=gte.', notices_params)

    def test_payload_shape(self):
        payload = indexnow_ping.build_payload(['https://parispulse.ca/'])
        self.assertEqual(payload['host'], 'parispulse.ca')
        self.assertEqual(payload['key'], indexnow_ping.KEY)
        self.assertEqual(
            payload['keyLocation'],
            f'https://parispulse.ca/{indexnow_ping.KEY}.txt',
        )
        self.assertEqual(payload['urlList'], ['https://parispulse.ca/'])

    def test_key_file_matches_constant(self):
        key_file = (
            Path(__file__).resolve().parent.parent
            / 'public'
            / f'{indexnow_ping.KEY}.txt'
        )
        self.assertTrue(key_file.exists(), 'IndexNow key file missing from public/')
        self.assertEqual(key_file.read_text().strip(), indexnow_ping.KEY)

    def test_post_sends_json_to_indexnow_endpoint(self):
        seen = {}

        class FakeResponse:
            status = 200

            def __enter__(self):
                return self

            def __exit__(self, *exc):
                return False

        def fake_opener(req, timeout=0):
            seen['url'] = req.full_url
            seen['body'] = json.loads(req.data.decode())
            return FakeResponse()

        status = indexnow_ping.post_indexnow(
            ['https://parispulse.ca/'], opener=fake_opener
        )
        self.assertEqual(status, 200)
        self.assertEqual(seen['url'], 'https://api.indexnow.org/indexnow')
        self.assertEqual(seen['body']['urlList'], ['https://parispulse.ca/'])


if __name__ == '__main__':
    unittest.main()
