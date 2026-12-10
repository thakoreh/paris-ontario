import datetime as dt
import importlib.util
import json
import pathlib
import unittest

SCRIPT = pathlib.Path(__file__).resolve().parents[1] / 'scripts' / 'official_publisher.py'
spec = importlib.util.spec_from_file_location('official_publisher_geo', SCRIPT)
assert spec is not None and spec.loader is not None
publisher = importlib.util.module_from_spec(spec)
spec.loader.exec_module(publisher)

NOW = dt.datetime(2026, 9, 28, 12, tzinfo=dt.timezone.utc)
URL = 'https://www.brant.ca/news-and-notices/posts/paris-library-closure/'
ARTICLE = '''<h1 class="heading main base-heading">Paris library branch work</h1>
<section class="content component meta gs-news-details-meta"><span class="gs-news-details-date">Sep 28, 2026</span>
<a title="Road Construction">Road Construction</a></section>
<div class="text base-text"><p>The Paris branch at 12 William Street in Paris will close Monday for roof work.</p><p>See the County notice for details and dates.</p></div>'''

PHOTON_PARIS = json.dumps({
    'features': [{
        'properties': {'country': 'Canada', 'state': 'Ontario', 'name': 'William Street'},
        'geometry': {'coordinates': [-80.3839, 43.1931]},
    }],
})
PHOTON_FAR_AWAY = json.dumps({
    'features': [{
        'properties': {'country': 'Canada', 'state': 'Ontario', 'name': 'William Street'},
        'geometry': {'coordinates': [-79.3832, 43.6532]},
    }],
})


class GeocodingTests(unittest.TestCase):
    def test_extract_address_finds_civic_address(self):
        self.assertEqual(
            publisher.extract_address('The branch at 12 William Street in Paris will close.'),
            '12 William Street')
        self.assertIsNone(publisher.extract_address('Road work on Main Street this week.'))
        self.assertIsNone(publisher.extract_address('No address here at all.'))

    def test_geocode_accepts_in_county_match(self):
        point = publisher.geocode('12 William Street', lambda url: PHOTON_PARIS)
        self.assertEqual(point, (43.1931, -80.3839))

    def test_geocode_rejects_out_of_county_match(self):
        self.assertIsNone(publisher.geocode('12 William Street', lambda url: PHOTON_FAR_AWAY))

    def test_geocode_swallows_failures(self):
        def boom(url):
            raise OSError('network down')
        self.assertIsNone(publisher.geocode('12 William Street', boom))
        self.assertIsNone(publisher.geocode('12 William Street', lambda url: 'not json'))

    def test_review_sets_coordinates_from_stated_address(self):
        row = publisher.review(
            URL, lambda u: ARTICLE, NOW,
            geocoder=lambda address: publisher.geocode(address, lambda url: PHOTON_PARIS))
        self.assertEqual(row['latitude'], 43.1931)
        self.assertEqual(row['longitude'], -80.3839)
        self.assertIn('geocoded', row['tags_json'])

    def test_review_without_address_keeps_null_coordinates(self):
        page = ARTICLE.replace('at 12 William Street in Paris ', '')
        row = publisher.review(
            URL, lambda u: page, NOW,
            geocoder=lambda address: self.fail('geocoder must not be called'))
        self.assertIsNone(row['latitude'])
        self.assertIsNone(row['longitude'])


if __name__ == '__main__':
    unittest.main()
