#!/usr/bin/env python3
"""Paris Pulse manual-source checker.

The source registry (official_sources) carries reference sources that no
ingester covers: library hours, transit, the BIA, the fairgrounds, the
GRCA flood-messages page, the Municipal511 and GrandBridge outage maps,
and similar. docs/content-pipeline.md budgets them as a manual weekly
review, but until now nothing performed or recorded that review, so their
last_checked_at stamps froze at seed time and the homepage permanently
showed "Some sources are overdue".

This script performs the review mechanically and honestly: it fetches
each active source that automated ingestion does not cover
(ingestion_enabled is false), verifies the page actually loads, and only
then records the check, mirroring scheduled_ingest.SourceChecks.record:
last_checked_at always moves to the real check time, last_success_at
only when the fetch succeeded, plus one ingestion_runs audit row.

A fetch counts as success on HTTP 200 with a non-trivial body. For the
JS map sources (Municipal511, GrandBridge) that verifies link health,
which is exactly what the weekly review promises; it is not a claim
about the underlying map data.

Usage:
  python3 scripts/source_check.py --env-file ~/workspace/paris-pulse/.env.local
  python3 scripts/source_check.py --env-file <path> --dry-run
"""
import argparse
import datetime as dt
import json
import re
import sys
import urllib.parse
import urllib.request
from pathlib import Path

try:
    from scripts.official_publisher import Supabase, load_env
except ModuleNotFoundError:
    from official_publisher import Supabase, load_env

UTC = dt.timezone.utc
USER_AGENT = 'ParisPulseBot/1.0 (+https://parispulse.ca)'
MIN_BODY_BYTES = 200
MAX_READ = 512_000


def fetch(url):
    """Return (status, final_url, title, snippet, nbytes) or raise."""
    req = urllib.request.Request(url, headers={'User-Agent': USER_AGENT})
    with urllib.request.urlopen(req, timeout=25) as res:
        status = res.status
        final_url = res.geturl()
        raw = res.read(MAX_READ)
    text = raw.decode('utf-8', errors='replace')
    title_match = re.search(r'<title[^>]*>(.*?)</title>', text, re.I | re.S)
    title = re.sub(r'\s+', ' ', title_match.group(1)).strip() if title_match else ''
    visible = re.sub(r'<script.*?</script>|<style.*?</style>', ' ', text, flags=re.I | re.S)
    visible = re.sub(r'<[^>]+>', ' ', visible)
    snippet = re.sub(r'\s+', ' ', visible).strip()[:160]
    return status, final_url, title, snippet, len(raw)


def main(argv=None):
    parser = argparse.ArgumentParser(description=__doc__)
    parser.add_argument('--env-file', required=True)
    parser.add_argument('--dry-run', action='store_true',
                        help='Fetch and report only; write nothing.')
    args = parser.parse_args(argv)

    env = load_env(Path(args.env_file))
    db = Supabase(env['NEXT_PUBLIC_SUPABASE_URL'], env['SUPABASE_SERVICE_ROLE_KEY'])
    q = urllib.parse.urlencode({
        'select': 'id,name,url,active,ingestion_enabled',
        'active': 'eq.true', 'ingestion_enabled': 'eq.false', 'order': 'name'})
    sources = db.request('official_sources', q)

    results = []
    for source in sources:
        started = dt.datetime.now(UTC)
        outcome = {'name': source['name'], 'url': source['url'],
                   'started_at': started.isoformat()}
        try:
            status, final_url, title, snippet, nbytes = fetch(source['url'])
            outcome.update(http_status=status, final_url=final_url,
                           title=title, snippet=snippet, bytes=nbytes)
            outcome['success'] = status == 200 and nbytes >= MIN_BODY_BYTES
            if not outcome['success']:
                outcome['error'] = f'HTTP {status} or body too small ({nbytes} bytes)'
        except Exception as exc:  # noqa: BLE001 - report, never stamp success
            outcome.update(success=False, error=f'{type(exc).__name__}: {exc}'[:300])
        completed = dt.datetime.now(UTC)
        outcome['completed_at'] = completed.isoformat()
        if not args.dry_run:
            stamp = {'last_checked_at': completed.isoformat()}
            if outcome['success']:
                stamp['last_success_at'] = completed.isoformat()
            db.request('official_sources',
                       urllib.parse.urlencode({'id': 'eq.' + source['id']}),
                       method='PATCH', payload=stamp)
            db.request('ingestion_runs', method='POST', payload={
                'source_id': source['id'], 'started_at': started.isoformat(),
                'completed_at': completed.isoformat(),
                'status': 'success' if outcome['success'] else 'failed',
                'records_found': 1 if outcome['success'] else 0,
                'records_created': 0, 'records_updated': 0,
                'records_failed': 0 if outcome['success'] else 1,
                'error_message': None if outcome['success'] else outcome['error'][:400],
            })
            outcome['recorded'] = True
        results.append(outcome)
        print(json.dumps(outcome, ensure_ascii=False))
    failed = [r for r in results if not r['success']]
    print(json.dumps({'checked': len(results), 'succeeded': len(results) - len(failed),
                      'failed': [r['name'] for r in failed], 'dry_run': args.dry_run}))
    return 1 if failed else 0


if __name__ == '__main__':
    raise SystemExit(main())
