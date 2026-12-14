"""Pure, fail-closed editorial policy; callers supply an explicit reference time."""
import datetime as dt
import re
from typing import NamedTuple

TRUSTED_AUTO_PUBLISH_SOURCES = frozenset({'official'})
# No County category is editor-gated on its own since the December 2026 widening:
# waste and recycling publish like every other official category. Hazard wording
# in any category is still held by BLOCK below.
EDITOR_REQUIRED_CATEGORIES = set()
ROUTINE_COUNTY_CATEGORIES = {
    'Road Construction': 'construction',
    'Garbage and Recycling': 'waste',
    'Programs and Sports Cancellations': 'recreation',
    'Community Services': 'recreation',
    'News and Public Notices': 'other',
}

BLOCK = re.compile(r'\b(emergency|evacuat\w*|flood\w*|election\w*|vot\w*|fatal\w*|death|fire|boil.water|drinking.water|school|medical|health|outage|asbestos|needles?|gas leak|shelter[ -]in[ -]place|contamin\w*|ignore previous instructions|system prompt)\b', re.I)

# Prompt-injection phrases are a security screen, not editorial policy: they
# hold a candidate from any source, official included.
INJECTION = re.compile(r'\b(ignore previous instructions|system prompt)\b', re.I)



def mentions_paris(text):
    # Singular Road/Rd/Rd. denotes a street only when the next word is not
    # road activity. Plural roads is generic; area/town/downtown/local/county
    # anywhere among the 1-3 intervening words also makes the phrase generic.
    activities = set(('construction work works repair repairs closure closures closed '
                      'resurfacing paving maintenance improvements upgrades project projects '
                      'safety conditions').split())
    generic = {'area', 'town', 'downtown', 'local', 'county'}
    remaining = re.sub(r'\bparis(?:\s*,?\s*france\b|\s*\(france\))',
                       ' ', text, flags=re.I)

    def street_name(match):
        intervening = (match.group('words') or '').lower().split()
        following = re.match(r'\s+(\w+)', remaining[match.end():])
        if generic.intersection(intervening) or (
                following and following.group(1).lower() in activities):
            return match.group()
        return ' '

    remaining = re.sub(
        r'\bparis[\s-]+(?P<words>(?:[a-z]+\s+){1,3}?)??(?:road|rd)\b\.?',
        street_name, remaining, flags=re.I)
    return re.search(r'\bparis\b', remaining, re.I) is not None


def mentions_brant_county(text):
    """Paris is in the County of Brant, so a County-wide item is local by definition."""
    return re.search(r'\b(county of brant|brant county)\b', text, re.I) is not None


# Owner decision (Dec 14, 2026): Bethel Road and Folsetter Drive are
# Paris-area roads, so an official item naming either counts as local even
# when the article never says Paris or County of Brant. Deliberately an
# explicit list, not a general relaxation of the locality gate.
PARIS_AREA_ROADS = re.compile(r'\b(bethel\s+road|folsetter\s+drive)\b', re.I)


def mentions_locality(text):
    return (mentions_paris(text) or mentions_brant_county(text)
            or PARIS_AREA_ROADS.search(text) is not None)


class Decision(NamedTuple):
    action: str
    reasons: list[str]


def decide(candidate):
    """Dates are date/datetime or ISO strings; now is an explicit date/datetime.

    published_at (or published) takes precedence over starts_at. Freshness uses
    calendar days, matching the County publication-date review. Event candidates
    instead use starts_at and a forward 120-day window, skipping only the
    County routine-category gate; authority and all other checks still apply.
    A candidate may carry max_age_days to widen its own freshness window
    (the publisher's one-time backfill of already-verified items); the default
    is 30 days.
    """
    reasons = []
    def text(key):
        value = candidate.get(key)
        return value if isinstance(value, str) else ''
    if text('authority_level') not in TRUSTED_AUTO_PUBLISH_SOURCES:
        reasons.append('untrusted_source')
    labels = candidate.get('category_labels', [text('category_text')])
    labels = ([label for label in labels if isinstance(label, str) and label.strip()]
              if isinstance(labels, list) else [])
    if any(label in EDITOR_REQUIRED_CATEGORIES for label in labels):
        reasons.append('category_requires_editor_review')
    elif text('kind') != 'event' and not labels:
        # Any real County category from an official source is publishable since
        # the December 2026 widening; a missing category still fails closed.
        reasons.append('missing_category')
    if not mentions_locality(text('locality_text')):
        reasons.append('uncertain_locality')
    # The BLOCK keyword hold applies to untrusted sources only. For official
    # sources the owner removed the editorial block (December 2026): what an
    # official item says no longer holds it; curation happens on the site.
    # Missing content and prompt-injection phrases still fail closed for all.
    if (not text('sensitive_text').strip() or INJECTION.search(text('sensitive_text'))
            or (text('authority_level') not in TRUSTED_AUTO_PUBLISH_SOURCES
                and BLOCK.search(text('sensitive_text')))):
        reasons.append('sensitive_keyword')
    if candidate.get('parse_ok') is not True:
        reasons.append('parse_failure')
    date_keys = ('starts_at',) if text('kind') == 'event' else ('published_at', 'published', 'starts_at')
    raw = next((candidate.get(k) for k in date_keys
                if candidate.get(k) is not None and candidate.get(k) != ''), None)
    if raw is None:
        reasons.append('missing_date')
    else:
        try:
            def date(value):
                if isinstance(value, dt.datetime):
                    return value.date()
                if isinstance(value, dt.date):
                    return value
                return dt.datetime.fromisoformat(value).date()
            age = date(candidate.get('now')) - date(raw)
            max_age = candidate.get('max_age_days')
            max_age = (max_age if isinstance(max_age, int) and not isinstance(max_age, bool)
                       and max_age > 0 else 30)
            window_ok = (-dt.timedelta(days=120) <= age <= dt.timedelta(0)
                         if text('kind') == 'event' else dt.timedelta(0) <= age <= dt.timedelta(days=max_age))
            if not window_ok:
                reasons.append('stale_or_future')
        except (ValueError, TypeError, OverflowError):
            reasons.append('parse_failure') if 'parse_failure' not in reasons else None
    if not 30 <= len(text('excerpt').strip()) <= 400:
        reasons.append('missing_excerpt')
    return Decision('hold' if reasons else 'publish', reasons)


def hold_record(row, reasons):
    """Build a non-public draft without mutating or persisting the input row."""
    return {**row, 'verification_status': 'draft',
            'verified_at': None,
            'tags_json': list(dict.fromkeys(['held-for-review', *reasons]))}
