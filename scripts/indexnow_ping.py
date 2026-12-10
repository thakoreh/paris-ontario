#!/usr/bin/env python3
"""IndexNow ping for newly published Paris Pulse pages.

The site publishes new notice and deadline pages daily, and the sitemap
only helps crawlers that come looking. IndexNow pushes the new URLs to
participating search engines (Bing, and through it ChatGPT search) the
moment they are live. Google does not support IndexNow; Google discovery
rides the dynamic sitemap and the home page feed instead.

Run this AFTER the deploy that carries the new pages, so every URL in
the ping is already reachable. The daily update run does exactly that.

The key below must match the key file served at
https://parispulse.ca/<key>.txt (public/<key>.txt in this repo); a test
keeps the two in sync.

Dry-run by default: prints the URLs it would send. Pass --publish to
send, using the same Supabase credentials file as the official
publisher (.env.local) to find what was published in the window.
"""
import argparse
import datetime as dt
import json
import sys
import urllib.parse
import urllib.request
from pathlib import Path

sys.path.insert(0, str(Path(__file__).resolve().parent))

try:
    from scripts.standing_deadlines import load_env
except ModuleNotFoundError:
    from standing_deadlines import load_env

HOST = 'parispulse.ca'
BASE = f'https://{HOST}'
KEY = '1333293f738e58d71ce50e92163ec1ab'
KEY_LOCATION = f'{BASE}/{KEY}.txt'
ENDPOINT = 'https://api.indexnow.org/indexnow'
MAX_URLS = 10000


def collect_urls(db, since):
    """Public URLs for notices and deadlines first published at or after
    `since` (an aware datetime), plus the home page, which changes with
    every publish. Mirrors the sitemap's own gates: verified notices and
    verified deadlines only."""
    stamp = since.astimezone(dt.timezone.utc).isoformat()
    urls = [BASE + '/']
    q = urllib.parse.urlencode({
        'select': 'slug',
        'verification_status': 'eq.verified',
        'created_at': 'gte.' + stamp,
        'order': 'created_at.asc',
        'limit': MAX_URLS,
    })
    for row in db.request('notices', q):
        urls.append(f"{BASE}/notice/{urllib.parse.quote(row['slug'], safe='')}")
    q = urllib.parse.urlencode({
        'select': 'id',
        'verified_at': 'not.is.null',
        'created_at': 'gte.' + stamp,
        'order': 'created_at.asc',
        'limit': MAX_URLS,
    })
    for row in db.request('deadlines', q):
        urls.append(f"{BASE}/deadline/{urllib.parse.quote(str(row['id']), safe='')}")
    # De-duplicate, keeping order.
    return list(dict.fromkeys(urls))


def build_payload(urls):
    return {
        'host': HOST,
        'key': KEY,
        'keyLocation': KEY_LOCATION,
        'urlList': urls,
    }


def post_indexnow(urls, opener=urllib.request.urlopen):
    req = urllib.request.Request(
        ENDPOINT,
        data=json.dumps(build_payload(urls)).encode(),
        method='POST',
        headers={'Content-Type': 'application/json; charset=utf-8'},
    )
    with opener(req, timeout=30) as res:
        return res.status


def main(argv=None):
    parser = argparse.ArgumentParser(description=__doc__)
    parser.add_argument('--since-hours', type=float, default=26,
                        help='collect items published within this many hours (default 26)')
    parser.add_argument('--url', action='append', default=[],
                        help='explicit URL to include (repeatable); skips the database lookup when only URLs are given')
    parser.add_argument('--publish', action='store_true',
                        help='actually send the ping (default is a dry run)')
    args = parser.parse_args(argv)

    if args.url:
        urls = list(dict.fromkeys([BASE + '/'] + args.url))
    else:
        since = dt.datetime.now(dt.timezone.utc) - dt.timedelta(hours=args.since_hours)
        urls = collect_urls(load_env(), since)

    print(f'{len(urls)} URL(s) for IndexNow:')
    for url in urls:
        print(' ', url)
    if not args.publish:
        print('Dry run only. Pass --publish to send.')
        return 0
    status = post_indexnow(urls)
    print(f'IndexNow answered HTTP {status}.')
    return 0 if status in (200, 202) else 1


if __name__ == '__main__':
    raise SystemExit(main())
