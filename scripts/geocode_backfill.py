#!/usr/bin/env python3
"""Backfill coordinates for published notices that state a civic
address but carry none.

The publisher geocodes new rows as they are written; this one-off
helper applies the same extraction and Photon geocoding to the
existing rows so Near Your Home ranking covers the archive too. Only
rows whose body states an address and whose geocode lands inside the
County of Brant box are touched; everything else is reported and left
alone. Dry run by default; pass --publish to write.

    python3 scripts/geocode_backfill.py [--publish]
"""
import importlib.util
import pathlib
import sys

ROOT = pathlib.Path(__file__).resolve().parent.parent
spec = importlib.util.spec_from_file_location(
    'official_publisher', ROOT / 'scripts' / 'official_publisher.py')
publisher = importlib.util.module_from_spec(spec)
spec.loader.exec_module(publisher)
deadlines_spec = importlib.util.spec_from_file_location(
    'standing_deadlines', ROOT / 'scripts' / 'standing_deadlines.py')
standing = importlib.util.module_from_spec(deadlines_spec)
deadlines_spec.loader.exec_module(standing)


def main():
    publish = '--publish' in sys.argv
    db = standing.load_env()
    rows = db.request(
        'notices',
        params=('select=id,title,body,latitude'
                '&latitude=is.null&verification_status=eq.verified'
                '&order=published_at.desc&limit=200'),
    ) or []
    updated = skipped = 0
    for row in rows:
        address = publisher.extract_address((row.get('title') or '') + ' ' + (row.get('body') or ''))
        if not address:
            skipped += 1
            continue
        point = publisher.geocode(address)
        if not point:
            skipped += 1
            print(f'no in-county geocode: {row["title"][:60]} ({address})')
            continue
        if publish:
            db.request('notices', params=f'id=eq.{row["id"]}', method='PATCH',
                       payload={'latitude': point[0], 'longitude': point[1]})
        updated += 1
        print(f'{"updated" if publish else "would update"}: {row["title"][:60]} -> {point}')
    print(f'{len(rows)} rows without coordinates: {updated} geocoded, {skipped} skipped')
    return 0


if __name__ == '__main__':
    raise SystemExit(main())
