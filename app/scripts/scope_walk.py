"""Python port of scopeWalk.mjs: the Data groups / First run checks of a walk.

Runs wherever Python Playwright runs (a serverless job), no Node needed. Labels are read from
the frontend sources so they cannot drift from the screen.
"""
import re
from pathlib import Path

FRONTEND_LIB = Path(__file__).resolve().parent.parent / 'frontend' / 'src' / 'lib'


def _const(file, pattern):
    return re.search(pattern, (FRONTEND_LIB / file).read_text()).group(1)


RUN_LABEL = _const('runScope.js', r"export const FIRST_RUN_LABEL = '([^']+)'")
FIRST_RUN_STEP_LABEL = _const('implementWizard.js', r"export const FIRST_RUN_STEP = \{[^}]*?label: '([^']+)'")
GROUPING_STEP_LABEL = _const('implementWizard.js', r"export const GROUPING_STEP = \{[^}]*?label: '([^']+)'")
START_MVP_LABEL = _const('implementWizard.js', r"export const START_MVP_LABEL = '([^']+)'")
PROFILE_ROUTE = _const('groupingProfile.js', r"export const GROUPING_PROFILE_ROUTE = '([^']+)'")
SCOPE_WALK_READS = {f'POST {PROFILE_ROUTE}'}
DATA_RESULTS_LABEL = 'Data & results'
RECORDS_RE = re.compile(r'^(All )?[\d,]+ records?\b|· [\d,]+ records?\b')
SCOPE_WORDS_RE = re.compile(r'\b(All records|records?|groups?|days?)\b')
EVERYTHING_RE = re.compile(r'^(Everything|The last \d+ days|A recent period)\b')


def profile_watch(page):
    """Remember the last good Data groups profile the page read."""
    seen = {'profile': None}

    def on_response(resp):
        if resp.request.method != 'POST' or resp.url.split('?')[0].split('://', 1)[-1].split('/', 1)[-1] != PROFILE_ROUTE.lstrip('/') or resp.status >= 300:
            return
        try:
            seen['profile'] = resp.json()
        except Exception:
            seen['profile'] = None

    page.on('response', on_response)
    return seen


def _check(items, name, run):
    try:
        got = run()
        items.append({'check': name, 'ok': got['ok'], 'detail': got.get('detail', '')})
    except Exception as err:
        items.append({'check': name, 'ok': False, 'detail': str(err).split('\n')[0][:200]})


def _pending(items, name, why):
    items.append({'check': name, 'ok': None, 'detail': why})


def _choices_of(group):
    labels = group.locator('label:has(input[type="radio"])')
    texts = [' '.join(t.split()) for t in labels.all_inner_texts()]
    checked = labels.evaluate_all('els => els.map((el) => el.querySelector(\'input[type="radio"]\').checked)')
    return [{'text': t, 'checked': c} for t, c in zip(texts, checked)]


def check_wizard_steps(steps, profile, grouping_shown=False):
    if not profile:
        return [{'check': 'the table profile', 'ok': None, 'detail': 'the wizard never read a Data groups profile, so nothing can be compared'}]
    applies = bool(profile.get('applies'))
    joined = ' > '.join(steps)
    after_data = DATA_RESULTS_LABEL in steps and GROUPING_STEP_LABEL in steps and steps.index(GROUPING_STEP_LABEL) == steps.index(DATA_RESULTS_LABEL) + 1
    prior = max(steps.index(DATA_RESULTS_LABEL) if DATA_RESULTS_LABEL in steps else -1, steps.index(GROUPING_STEP_LABEL) if GROUPING_STEP_LABEL in steps else -1)
    first = steps.index(FIRST_RUN_STEP_LABEL) if FIRST_RUN_STEP_LABEL in steps else -1
    return [
        {'check': 'the wizard asks Data groups whenever the technique works in groups', 'ok': grouping_shown == applies, 'detail': f'applies {applies}, asked {grouping_shown}'},
        {'check': f'{GROUPING_STEP_LABEL} is a step of its own right after Data & results exactly when the technique works in groups',
         'ok': (GROUPING_STEP_LABEL in steps) == applies and (not applies or after_data), 'detail': joined},
        {'check': f'{FIRST_RUN_STEP_LABEL} comes right after {GROUPING_STEP_LABEL} or Data & results', 'ok': first == prior + 1, 'detail': joined},
    ]


def check_scope(root, profile, part='both'):
    items = []
    grouping = root.get_by_role('group', name='Data groups', exact=True)
    first_run = root.get_by_role('group', name=RUN_LABEL, exact=True)
    if not profile:
        _pending(items, 'the table profile', 'the page never read a Data groups profile, so nothing can be compared')
        return items
    applies = bool(profile.get('applies'))
    if part != 'first_run':
        def shown():
            n = grouping.count() > 0
            return {'ok': n == applies, 'detail': f'applies {applies}, shown {n}'}
        _check(items, 'Data groups is shown whenever the technique works in groups', shown)
    if part != 'first_run' and applies and grouping.count():
        def recommends():
            marked = grouping.get_by_text('Recommended').count()
            rec = profile.get('recommended')
            expected = len(rec) > 0 if isinstance(rec, list) else bool(rec)
            return {'ok': (marked > 0) == expected, 'detail': f'{marked} marked, profile recommends {expected}'}
        _check(items, 'Inspire recommends grouping columns', recommends)

        def small():
            said = grouping.get_by_text(re.compile('moves up a level')).count()
            ex = profile.get('example') or {}
            expected = bool(isinstance(ex.get('small_groups'), list) and ex['small_groups'])
            return {'ok': (said > 0) == expected, 'detail': f'said {said > 0}, the profile names a small group {expected}'}
        _check(items, 'a group too small moves up a level', small)
        _check(items, 'the whole data as one group is always offered', lambda: {'ok': grouping.get_by_role('radio', name='Whole data as one group').count() == 1})
        _check(items, 'no custom SQL is offered', lambda: {'ok': grouping.get_by_role('radio', name=re.compile('custom|sql', re.I)).count() == 0 and grouping.locator('textarea').count() == 0})
    if part != 'grouping' and first_run.count():
        choices = _choices_of(first_run)

        def never_everything():
            picked = next((c for c in choices if c['checked']), None)
            everything = bool(picked) and bool(EVERYTHING_RE.match(picked['text']))
            return {'ok': bool(picked) and not everything, 'detail': f"{profile.get('records')} records, picked {picked['text'][:60] if picked else 'none'}"}
        _check(items, 'Everything is never the default First run', never_everything)

        def counts():
            missing = [c for c in choices if not RECORDS_RE.search(c['text'])]
            return {'ok': bool(choices) and not missing, 'detail': f"no count on {', '.join(m['text'][:40] for m in missing)}" if missing else f'{len(choices)} choices'}
        _check(items, 'each First run choice states its record count', counts)
    return items


def check_run_scope(page):
    items = []
    region = page.get_by_role('region', name=f'Data groups and {RUN_LABEL} of this use case')
    if not region.count():
        _pending(items, 'the Run tab Data groups and First run', 'this page has no scope settings')
        return items
    first_run = region.get_by_role('group', name=RUN_LABEL, exact=True)
    picked = next((c for c in _choices_of(first_run) if c['checked']), None) if first_run.count() else None
    everything_chosen = bool(picked) and bool(re.match(r'^Everything\b', picked['text']))

    def offered():
        o = region.get_by_role('button', name='Run on everything').count() > 0
        return {'ok': o == (not everything_chosen), 'detail': f'offered {o}, scope is everything {everything_chosen}'}
    _check(items, 'Run on everything is offered while the First run scope holds', offered)

    def last_run():
        last = region.get_by_text(re.compile(r'^Last run:'))
        if not last.count():
            return {'ok': True, 'detail': 'no run yet'}
        text = last.first.inner_text()
        return {'ok': bool(SCOPE_WORDS_RE.search(text)), 'detail': text[:120]}
    _check(items, 'the last run states its scope', last_run)
    return items
