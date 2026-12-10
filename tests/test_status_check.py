import datetime as dt
import unittest

from scripts import status_check as sc

GRCA_CLEAR = """
<html><body>
<a href="/news/posts/grca-consolidating-its-x-accounts/">GRCA consolidating its X accounts</a>
<a href="/news/posts/spring-programs/">Spring programs at Apps Mills are open</a>
<a href="https://twitter.com/grca_flood_msg">GRCA Flood Messages "X" page</a>
</body></html>
"""

GRCA_WARNING = """
<html><body>
<a href="/news/posts/flood-warning-dec-9/">Flood Warning: Grand River watershed, December 9</a>
<a href="/news/posts/other/">GRCA consolidating its X accounts</a>
</body></html>
"""

GB_CLEAR = "<html><body>" + ("Planned work in Brantford and Burford this month. " * 30) + "</body></html>"
GB_PARIS = "<html><body>" + ("Planned outage work in Paris on Grand River Street. " * 30) + "</body></html>"


class FakeDb:
    def __init__(self, existing=()):
        self.existing = list(existing)
        self.calls = []

    def request(self, table, params='', method='GET', payload=None):
        self.calls.append((table, method, payload))
        if method == 'GET':
            return self.existing
        return [payload]


class StatusCheckTest(unittest.TestCase):
    def test_grca_clear_and_warning(self):
        self.assertEqual(sc.grca_lane(GRCA_CLEAR)[1], 'info')
        text, severity = sc.grca_lane(GRCA_WARNING)
        self.assertEqual(severity, 'urgent')
        self.assertIn('Flood Warning', text)

    def test_grca_unparseable(self):
        self.assertIsNone(sc.grca_lane('<html></html>'))

    def test_grandbridge_paris_detection(self):
        self.assertEqual(sc.grandbridge_lane(GB_CLEAR)[1], 'info')
        self.assertEqual(sc.grandbridge_lane(GB_PARIS)[1], 'important')
        self.assertIsNone(sc.grandbridge_lane('<p>tiny</p>'))

    def test_lane_payload_shape(self):
        now = dt.datetime(2026, 12, 9, 12, 0, tzinfo=dt.timezone.utc)
        body = sc.lane_payload('river', 'No GRCA flood messages in effect for the Grand River.',
                               'info', None, now)
        self.assertEqual(body['external_id'], 'status:river')
        self.assertEqual(body['slug'], 'status-river')
        self.assertEqual(body['verification_status'], 'verified')
        self.assertIn('status-strip', body['tags_json'])
        expires = dt.datetime.fromisoformat(body['expires_at'])
        self.assertEqual((expires - now).total_seconds(), 36 * 3600)

    def test_upsert_insert_and_update(self):
        now = dt.datetime(2026, 12, 9, tzinfo=dt.timezone.utc)
        db = FakeDb()
        self.assertEqual(sc.upsert_lane(db, 'power', 'x', 'info', None, now), 'inserted')
        db2 = FakeDb(existing=[{'id': 'abc'}])
        self.assertEqual(sc.upsert_lane(db2, 'power', 'x', 'info', None, now), 'updated')


if __name__ == '__main__':
    unittest.main()
