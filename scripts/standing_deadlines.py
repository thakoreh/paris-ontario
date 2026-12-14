#!/usr/bin/env python3
"""Standing deadline rows for the Paris Pulse Dates Box.

These are hand-verified dates from official County of Brant pages that no
feed carries: property tax instalments, EngageBrant consultation closings,
and recreation registration openings. The audit trail for every row is the
information gap audit of 2026-12-09 (~/workspace/paris-pulse-daily/
information-gap-audit-2026-12-09.md), which verified each date on the
official page named in official_url.

Rows are upserted by a deterministic UUID (uuid5 of the row slug), so
re-running is safe and updates a row in place. Tax instalments are
republished by the County every January: when the new year's dates post,
update TAX_DATES and re-run; rows whose dates have passed stop rendering
on the site by design (the deadlines gate hides past dates).

Dry-run by default. Pass --publish to write, using the same Supabase
credentials file as the official publisher (.env.local).
"""
import argparse
import datetime as dt
import json
import os
from pathlib import Path
import sys
import uuid

try:
    from scripts.official_publisher import Supabase
except ModuleNotFoundError:
    from official_publisher import Supabase

UTC = dt.timezone.utc
TORONTO = dt.timezone(dt.timedelta(hours=-5))  # EST; EDT offsets set per row
COMMUNITY_ID = '00000000-0000-4000-8000-000000000001'
COUNTY_SOURCE_ID = 'cb111111-1111-4111-8111-111111111111'
NAMESPACE = uuid.UUID('7c1e5a20-9b8f-4e6d-a3c1-2f4b5d6e7a80')

TAX_URL = 'https://www.brant.ca/property-taxes/paying-your-tax-bill/'
GUIDE_URL = 'https://www.brant.ca/guide'
WOODSLEE_SURVEY_URL = 'https://engagebrant.ca/woodsleepark/surveys/park-expansion-survey'

# Verified on the County tax page for 2026 (gap audit item 1). The page
# does not label interim versus final instalments. Re-verify each January.
TAX_DATES_2026 = ['2026-02-27', '2026-04-30', '2026-07-31', '2026-09-29']


def _tax_rows():
    rows = []
    for i, day in enumerate(TAX_DATES_2026, start=1):
        rows.append({
            'slug': f'property-tax-instalment-{i}-2026',
            'title': f'Property tax instalment {i} due',
            'description': (
                'County of Brant property tax instalment due date. Penalty and '
                'interest of 1.25 percent monthly apply to unpaid balances. '
                'The County tax page lists four instalments a year and does '
                'not label them interim or final.'
            ),
            'category': 'public_notice',
            'deadline_at': f'{day}T23:59:00-05:00',
            'official_url': TAX_URL,
        })
    return rows


ROWS = _tax_rows() + [
    {
        'slug': 'woodslee-linear-park-survey-closes-2026',
        'title': 'Woodslee Linear Park survey closes',
        'description': (
            'Last day to answer the County survey on the Woodslee Linear '
            'Park Expansion in Paris, the park near Hartley Avenue. The '
            'survey asks about play equipment, seating, shade and other amenities.'
        ),
        'category': 'planning',
        'deadline_at': '2026-12-18T23:59:00-05:00',
        'official_url': WOODSLEE_SURVEY_URL,
    },
    {
        'slug': 'winter-guide-release-2026',
        'title': '2027 Winter Guide releases',
        'description': (
            'The County of Brant 2027 Winter Guide publishes today: winter '
            'program listings, schedules and fees for Paris facilities, '
            'ahead of registration in January.'
        ),
        'category': 'recreation',
        # The source gives a date, not a release time. Retain the row for
        # the local day; the UI and calendar export show a date without a clock.
        'deadline_at': '2026-12-17T23:59:59-05:00',
        'official_url': GUIDE_URL,
    },
    {
        'slug': 'winter-program-registration-2027',
        'title': 'Winter program registration opens',
        'description': (
            'Registration for County of Brant winter programs opens at '
            '6:00 pm, through COB Connect (ActiveNet). Check your account '
            'and find activity numbers in the guide before registration opens.'
        ),
        'category': 'recreation',
        'deadline_at': '2027-01-04T18:00:00-05:00',
        'official_url': GUIDE_URL,
    },
    {
        'slug': 'summer-camp-registration-2027',
        'title': 'Summer camp registration opens',
        'description': (
            'Registration for County of Brant summer camps opens at '
            '6:00 pm, through COB Connect (ActiveNet).'
        ),
        'category': 'recreation',
        'deadline_at': '2027-01-11T18:00:00-05:00',
        'official_url': GUIDE_URL,
    },
    {
        'slug': 'dog-licence-renewal-2027',
        'title': 'Dog licence renewal due',
        'description': (
            'Every dog in the County of Brant needs a licence, renewed '
            'each year on or before March 31. The fee is $27 for a spayed '
            'or neutered dog and $43 otherwise, with a $24 late penalty '
            'after the deadline. Renewal is online through the County.'
        ),
        'category': 'public_notice',
        'deadline_at': '2027-03-31T23:59:00-04:00',
        'official_url': 'https://www.brant.ca/dog',
    },
]


def row_id(slug):
    return str(uuid.uuid5(NAMESPACE, 'paris-pulse-deadline:' + slug))


def payload(row, now):
    return {
        'id': row_id(row['slug']),
        'community_id': COMMUNITY_ID,
        'title': row['title'],
        'description': row['description'],
        'category': row['category'],
        'starts_at': row.get('starts_at'),
        'deadline_at': row['deadline_at'],
        'official_url': row['official_url'],
        'latitude': None,
        'longitude': None,
        'source_id': COUNTY_SOURCE_ID,
        'verified_at': now.astimezone(UTC).isoformat(),
        'is_sample': False,
    }


def load_env():
    env_file = Path(__file__).resolve().parent.parent / '.env.local'
    values = {}
    if env_file.exists():
        for line in env_file.read_text().splitlines():
            if '=' in line and not line.lstrip().startswith('#'):
                key, _, value = line.partition('=')
                values[key.strip()] = value.strip().strip('"').strip("'")
    url = values.get('NEXT_PUBLIC_SUPABASE_URL') or os.environ.get('NEXT_PUBLIC_SUPABASE_URL')
    key = values.get('SUPABASE_SERVICE_ROLE_KEY') or os.environ.get('SUPABASE_SERVICE_ROLE_KEY')
    if not url or not key:
        raise SystemExit('Missing Supabase credentials in .env.local')
    return Supabase(url, key)


def upsert(db, row, now):
    body = payload(row, now)
    existing = db.request('deadlines', f"select=id&id=eq.{body['id']}")
    if existing:
        db.request('deadlines', f"id=eq.{body['id']}", method='PATCH', payload=body)
        return 'updated'
    db.request('deadlines', '', method='POST', payload=body)
    return 'inserted'


def main(argv=None):
    parser = argparse.ArgumentParser(description=__doc__)
    parser.add_argument('--publish', action='store_true', help='Write rows (default is a dry run)')
    args = parser.parse_args(argv)
    now = dt.datetime.now(UTC)
    if not args.publish:
        for row in ROWS:
            body = payload(row, now)
            print(f"would upsert {body['id']}  {row['deadline_at']}  {row['title']}")
        print(f'{len(ROWS)} standing deadline rows (dry run)')
        return 0
    db = load_env()
    results = {}
    for row in ROWS:
        results[row['slug']] = upsert(db, row, now)
    print(json.dumps(results, indent=2))
    return 0


if __name__ == '__main__':
    sys.exit(main())
