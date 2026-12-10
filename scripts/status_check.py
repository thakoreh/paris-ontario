#!/usr/bin/env python3
"""Paris Pulse status strip checker.

Writes the four status lanes (power, weather, river, water) as standing
notices tagged "status-strip" that the front page renders as a slim
strip. Official sources only; a lane is only written when its state was
actually established, and every lane expires 36 hours after the check so
a stopped pipeline makes the strip disappear rather than go stale.

Automated lanes:
- river: the GRCA flood messages page. If a listed item is a flood
  message (warning, watch, or watershed conditions statement), the lane
  carries its title; if the listing parses and none is a flood message,
  the lane says so. Unparseable pages write nothing.
- power: the GrandBridge planned outages page. A Paris mention means
  planned work is listed for Paris; no mention means none is listed.
  The lane never invents streets, dates or times.

Set lanes (the daily run verifies these with judgment and calls --set):
- weather: Environment Canada alerts for Paris, Ontario.
- water: County of Brant water notices.

Dry-run by default; --publish writes, --set LANE "text" [--url URL]
[--severity info|important|urgent] sets one lane (implies publish).
"""
import argparse
import datetime as dt
import html as html_lib
import re
import sys
import urllib.request

try:
    from scripts.official_publisher import Supabase, clean
    from scripts.standing_deadlines import load_env
except ModuleNotFoundError:
    from official_publisher import Supabase, clean
    from standing_deadlines import load_env

UTC = dt.timezone.utc
COMMUNITY_ID = '00000000-0000-4000-8000-000000000001'
USER_AGENT = 'ParisPulseBot/1.0 (+https://parispulse.ca)'
STATUS_EXPIRY_HOURS = 36

SOURCES = {
    'grandbridge': {
        'id': 'cb444444-4444-4444-8444-444444444444',
        'name': 'GrandBridge Energy Planned Outages',
        'organization': 'GrandBridge Energy',
        'url': 'https://grandbridgeenergy.com/outages-safety/planned-outages-work/',
    },
    'eccc': {
        'id': 'cb555555-5555-4555-8555-555555555555',
        'name': 'Environment Canada Weather Alerts',
        'organization': 'Environment and Climate Change Canada',
        'url': 'https://weather.gc.ca/',
    },
    'grca': {
        'id': 'cb666666-6666-4666-8666-666666666666',
        'name': 'GRCA Flood Messages',
        'organization': 'Grand River Conservation Authority',
        'url': 'https://www.grandriver.ca/news/flood-messages/',
    },
    'county': {
        'id': 'cb111111-1111-4111-8111-111111111111',
        'name': 'County of Brant News',
        'organization': 'County of Brant',
        'url': 'https://www.brant.ca/news/',
    },
}

LANES = {
    'power': {'source': 'grandbridge', 'category': 'outage',
              'url': SOURCES['grandbridge']['url']},
    'weather': {'source': 'eccc', 'category': 'storm',
                'url': SOURCES['eccc']['url']},
    'river': {'source': 'grca', 'category': 'storm',
              'url': SOURCES['grca']['url']},
    'water': {'source': 'county', 'category': 'public_notice',
              'url': 'https://www.brant.ca/water-wastewater-and-stormwater/'},
}

FLOOD_TITLE = re.compile(
    r'(flood warning|flood watch|watershed conditions statement|flood message)',
    re.IGNORECASE)


def fetch(url):
    req = urllib.request.Request(url, headers={'User-Agent': USER_AGENT})
    with urllib.request.urlopen(req, timeout=30) as res:
        return res.read().decode('utf-8', errors='replace')


def plain_text(html):
    text = re.sub(r'<script.*?</script>|<style.*?</style>', ' ', html, flags=re.S | re.I)
    text = re.sub(r'<[^>]+>', ' ', text)
    return re.sub(r'\s+', ' ', html_lib.unescape(text)).strip()


def grca_lane(html):
    """Return (text, severity) for the river lane, or None if unparseable."""
    # News items on the flood messages page link to /news/posts/<slug>/;
    # navigation links (including the GRCA Flood Messages X page link)
    # must never be mistaken for a listed message.
    anchors = re.findall(r'<a[^>]+href="([^"]*/news/posts/[^"]*)"[^>]*>(.*?)</a>',
                         html, flags=re.S | re.I)
    titles = [clean(re.sub(r'<[^>]+>', ' ', a)) for _, a in anchors]
    titles = [t for t in titles if t and len(t) > 12]
    if not titles:
        return None
    for title in titles:
        if FLOOD_TITLE.search(title):
            severity = 'urgent' if 'warning' in title.lower() else 'important'
            return (f'GRCA flood message in effect: {title}.', severity)
    return ('No GRCA flood messages in effect for the Grand River.', 'info')


def grandbridge_lane(html):
    """Return (text, severity) for the power lane, or None if unparseable."""
    text = plain_text(html)
    if len(text) < 500:
        return None
    if re.search(r'\bParis\b', text):
        return ('Planned power work is listed for Paris on the GrandBridge '
                'planned outages page.', 'important')
    return ('No planned power outages listed for Paris.', 'info')


def ensure_source(db, key):
    src = SOURCES[key]
    existing = db.request('official_sources', f"select=id&id=eq.{src['id']}")
    if existing:
        return
    db.request('official_sources', '', method='POST', payload={
        'id': src['id'],
        'community_id': COMMUNITY_ID,
        'name': src['name'],
        'organization': src['organization'],
        'source_type': 'website',
        'url': src['url'],
        'description': f"Official status source for the Paris Pulse status strip: {src['name']}.",
        'authority_level': 'official',
        'ingestion_type': 'html',
        'ingestion_enabled': True,
        'refresh_interval_minutes': 1440,
        'active': True,
    })


def lane_payload(lane, text, severity, url, now):
    meta = LANES[lane]
    source = SOURCES[meta['source']]
    return {
        'community_id': COMMUNITY_ID,
        'source_id': source['id'],
        'external_id': f'status:{lane}',
        'title': f'Status: {lane}',
        'slug': f'status-{lane}',
        'summary': text,
        'body': text,
        'category': meta['category'],
        'severity': severity,
        'official_url': url or meta['url'],
        'published_at': now.astimezone(UTC).isoformat(),
        'retrieved_at': now.astimezone(UTC).isoformat(),
        'verified_at': now.astimezone(UTC).isoformat(),
        'expires_at': (now + dt.timedelta(hours=STATUS_EXPIRY_HOURS)).astimezone(UTC).isoformat(),
        'city': 'Paris',
        'tags_json': ['status-strip', f'status:{lane}'],
        'verification_status': 'verified',
        'confidence_score': 1,
        'is_sample': False,
    }


def upsert_lane(db, lane, text, severity, url, now):
    body = lane_payload(lane, text, severity, url, now)
    import urllib.parse
    q = urllib.parse.urlencode({'select': 'id', 'external_id': f"eq.status:{lane}",
                                'source_id': f"eq.{body['source_id']}"})
    existing = db.request('notices', q)
    if existing:
        db.request('notices', f"id=eq.{existing[0]['id']}", method='PATCH', payload=body)
        return 'updated'
    db.request('notices', '', method='POST', payload=body)
    return 'inserted'


def automated_lanes():
    results = {}
    try:
        results['river'] = grca_lane(fetch(SOURCES['grca']['url']))
    except Exception:
        results['river'] = None
    try:
        results['power'] = grandbridge_lane(fetch(SOURCES['grandbridge']['url']))
    except Exception:
        results['power'] = None
    return results


def main(argv=None):
    parser = argparse.ArgumentParser(description=__doc__)
    parser.add_argument('--publish', action='store_true', help='Write lanes (default dry run)')
    parser.add_argument('--set', dest='set_lane', choices=['weather', 'water'],
                        help='Set one agent-verified lane')
    parser.add_argument('--text', help='Lane text for --set')
    parser.add_argument('--url', help='Official URL for --set')
    parser.add_argument('--severity', default='info',
                        choices=['info', 'useful', 'important', 'urgent'])
    args = parser.parse_args(argv)
    now = dt.datetime.now(UTC)

    if args.set_lane:
        if not args.text:
            parser.error('--set needs --text')
        if not args.publish:
            print(f"would set {args.set_lane}: {args.text}")
            return 0
        db = load_env()
        ensure_source(db, LANES[args.set_lane]['source'])
        print(args.set_lane, upsert_lane(db, args.set_lane, args.text,
                                         args.severity, args.url, now))
        return 0

    lanes = automated_lanes()
    for lane, result in lanes.items():
        if result is None:
            print(f'{lane}: check failed, lane left unchanged')
            continue
        text, severity = result
        if not args.publish:
            print(f'would set {lane} [{severity}]: {text}')
            continue
        db = load_env()
        ensure_source(db, LANES[lane]['source'])
        print(lane, upsert_lane(db, lane, text, severity, None, now))
    return 0


if __name__ == '__main__':
    sys.exit(main())
