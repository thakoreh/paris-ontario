import datetime as dt
import unittest

from scripts import standing_deadlines as sd

VALID_CATEGORIES = {
    'roads', 'construction', 'planning', 'recreation', 'facility', 'event',
    'transit', 'downtown', 'public_notice', 'waste', 'storm', 'outage',
    'emergency', 'other',
}


class FakeDb:
    def __init__(self, existing_ids=()):
        self.existing_ids = set(existing_ids)
        self.calls = []

    def request(self, table, params='', method='GET', payload=None):
        self.calls.append((table, method, payload))
        if method == 'GET':
            wanted = params.split('id=eq.')[-1]
            return [{'id': wanted}] if wanted in self.existing_ids else []
        return [payload]


class StandingDeadlinesTest(unittest.TestCase):
    def test_rows_are_well_formed(self):
        slugs = set()
        for row in sd.ROWS:
            self.assertNotIn(row['slug'], slugs)
            slugs.add(row['slug'])
            self.assertIn(row['category'], VALID_CATEGORIES)
            self.assertTrue(row['official_url'].startswith('https://'))
            parsed = dt.datetime.fromisoformat(row['deadline_at'])
            self.assertIsNotNone(parsed.tzinfo)
            self.assertGreater(len(row['description']), 40)

    def test_ids_are_deterministic(self):
        self.assertEqual(sd.row_id('woodslee-linear-park-survey-closes-2026'),
                         sd.row_id('woodslee-linear-park-survey-closes-2026'))
        ids = {sd.row_id(row['slug']) for row in sd.ROWS}
        self.assertEqual(len(ids), len(sd.ROWS))

    def test_the_december_and_january_dates_from_the_audit(self):
        by_slug = {row['slug']: row for row in sd.ROWS}
        self.assertEqual(by_slug['woodslee-linear-park-survey-closes-2026']['deadline_at'],
                         '2026-12-18T23:59:00-05:00')
        self.assertEqual(by_slug['winter-guide-release-2026']['deadline_at'],
                         '2026-12-17T23:59:59-05:00')
        self.assertEqual(by_slug['winter-program-registration-2027']['deadline_at'],
                         '2027-01-04T18:00:00-05:00')
        self.assertEqual(by_slug['summer-camp-registration-2027']['deadline_at'],
                         '2027-01-11T18:00:00-05:00')
        self.assertEqual(
            by_slug['woodslee-linear-park-survey-closes-2026']['official_url'],
            'https://engagebrant.ca/woodsleepark/surveys/park-expansion-survey',
        )
        self.assertEqual(len(sd.TAX_DATES_2026), 4)

    def test_upsert_inserts_then_updates(self):
        now = dt.datetime(2026, 12, 9, tzinfo=dt.timezone.utc)
        row = sd.ROWS[4]
        db = FakeDb()
        self.assertEqual(sd.upsert(db, row, now), 'inserted')
        db2 = FakeDb(existing_ids={sd.row_id(row['slug'])})
        self.assertEqual(sd.upsert(db2, row, now), 'updated')
        body = db2.calls[-1][2]
        self.assertEqual(body['source_id'], sd.COUNTY_SOURCE_ID)
        self.assertFalse(body['is_sample'])
        self.assertIsNotNone(body['verified_at'])


if __name__ == '__main__':
    unittest.main()
