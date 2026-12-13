#!/usr/bin/env python3
"""Python port of offline-walk.mjs for Databricks serverless (no Node, no Mac).

Usage: INSPIRE_URL=<App URL> OUT=<folder> [DATABRICKS_TOKEN=<token> | DATABRICKS_PROFILE=<profile>] python3 scripts/offline_walk.py
Walks Home, Header pages, Setup, Start, Launch, the Start MVP wizard (Data groups and First run checks),
Run and Monitor, and writes offline_walk.json like the Mac walker. Review, Build, Demo and MVP App
sections still need showcaseRecorder.mjs and stay in offline-walk.mjs.
"""
import json
import os
import re
import subprocess
import sys
import time
from pathlib import Path
from urllib.parse import urlparse

from playwright.sync_api import sync_playwright

sys.path.insert(0, str(Path(__file__).resolve().parent))
import scope_walk as sw  # noqa: E402

WAIT = 120000


def need(name):
    value = os.environ.get(name, '').strip()
    if not value:
        sys.exit(f'Set {name}. Usage: INSPIRE_URL=<App URL> OUT=<folder> DATABRICKS_TOKEN=<token> python3 scripts/offline_walk.py')
    return value


def token_of():
    if os.environ.get('DATABRICKS_TOKEN', '').strip():
        return os.environ['DATABRICKS_TOKEN'].strip()
    out = subprocess.run(['databricks', 'auth', 'token', '-p', need('DATABRICKS_PROFILE'), '-o', 'json'], capture_output=True, text=True, check=True).stdout
    return json.loads(out)['access_token']


def walk(inspire_url, out, token, chrome=None):
    origin = '{0.scheme}://{0.netloc}'.format(urlparse(inspire_url))
    sections, scope, blocked, outside = [], [], [], []
    errors = {'pageErrors': [], 'consoleErrors': []}
    with sync_playwright() as p:
        browser = p.chromium.launch(executable_path=chrome) if chrome else p.chromium.launch()
        context = browser.new_context(viewport={'width': 1440, 'height': 1000}, extra_http_headers={'Authorization': f'Bearer {token}'})
        context.set_default_timeout(10000)
        page = context.new_page()
        where = {'now': 'start'}

        def guard(route):
            req = route.request
            if urlparse(req.url).netloc != urlparse(origin).netloc and not req.url.startswith(('data:', 'blob:')):
                outside.append({'page': where['now'], 'host': urlparse(req.url).netloc, 'path': urlparse(req.url).path, 'initiator': req.resource_type})
            if req.url.startswith(origin + '/api/') and req.method != 'GET' and f'{req.method} {urlparse(req.url).path}' not in sw.SCOPE_WALK_READS:
                blocked.append(f'{req.method} {urlparse(req.url).path}')
                return route.fulfill(status=200, content_type='application/json', body='{}')
            return route.continue_()
        context.route('**/*', guard)
        page.on('pageerror', lambda e: errors['pageErrors'].append({'page': where['now'], 'error': str(e)[:300]}))
        page.on('console', lambda m: m.type == 'error' and errors['consoleErrors'].append({'page': where['now'], 'error': m.text[:300]}))
        seen = sw.profile_watch(page)
        settle = lambda: page.wait_for_load_state('networkidle')  # noqa: E731

        def section(name, run):
            where['now'] = name
            started = time.time()
            try:
                detail = run() or ''
                sections.append({'name': name, 'ok': True, 'detail': detail, 'seconds': round(time.time() - started)})
            except Exception as err:
                Path(out).mkdir(parents=True, exist_ok=True)
                try:
                    page.screenshot(path=str(Path(out) / (re.sub(r'[^A-Za-z0-9]+', '_', name) + '.png')))
                except Exception:
                    pass
                sections.append({'name': name, 'ok': False, 'detail': str(err).split('\n')[0][:300], 'seconds': round(time.time() - started)})

        def home():
            page.goto(f'{inspire_url}/', wait_until='domcontentloaded', timeout=WAIT)
            page.get_by_role('button', name='Get Started').first.wait_for(timeout=WAIT)
            settle()

        def header():
            bar = page.locator('header, nav').first
            labels = list(dict.fromkeys(t.strip() for t in bar.get_by_role('button').or_(bar.get_by_role('link')).all_inner_texts() if t.strip()))
            opened = []
            for label in labels:
                where['now'] = f'Header {label}'
                item = bar.get_by_role('button', name=label, exact=True).or_(bar.get_by_role('link', name=label, exact=True))
                if not item.count():
                    continue
                item.first.click()
                settle()
                opened.append(f'{label} {page.evaluate("() => location.hash || location.pathname")}')
            home()
            return ', '.join(opened)

        def setup():
            page.get_by_role('button', name='Workspace setup').click()
            settle()
            steps = 1
            while steps < 8:
                nxt = page.get_by_role('button', name='Continue')
                if not nxt.count() or nxt.is_disabled():
                    break
                nxt.click()
                settle()
                steps += 1
            home()
            return f'{steps} steps'

        def start():
            page.get_by_role('button', name='Get Started').first.click()
            settle()
            try:
                page.locator('main [data-run]').first.wait_for(timeout=WAIT)
            except Exception:
                pass
            settle()
            return f"{page.locator('main [data-run]').count()} runs"

        def launch():
            page.get_by_role('button', name=re.compile('I have data')).first.click()
            page.get_by_label('Generation Path').wait_for(timeout=60000)
            settle()
            return 'opened, nothing launched'

        def wizard():
            start_btn = page.get_by_role('button', name=sw.START_MVP_LABEL)
            if not start_btn.count():
                return 'no use case without an MVP'
            start_btn.first.click()
            dialog = page.get_by_role('dialog').first
            dialog.wait_for()
            settle()
            steps, grouping_shown = [], False
            for _ in range(10):
                try:
                    step = re.sub(r'^\d+\.\s*', '', page.locator('[aria-current="step"]').first.inner_text().strip())
                except Exception:
                    step = '?'
                steps.append(step)
                if step == sw.GROUPING_STEP_LABEL:
                    grouping_shown = dialog.get_by_role('group', name='Data groups', exact=True).count() > 0
                if step in (sw.GROUPING_STEP_LABEL, sw.FIRST_RUN_STEP_LABEL):
                    part = 'grouping' if step == sw.GROUPING_STEP_LABEL else 'first_run'
                    scope.extend({'where': f'wizard {step}', **c} for c in sw.check_scope(dialog, seen['profile'], part=part))
                nxt = page.get_by_role('button', name='Next', exact=True)
                if not nxt.count() or nxt.is_disabled():
                    break
                nxt.click()
                settle()
            page.keyboard.press('Escape')
            settle()
            scope.extend({'where': 'wizard', **c} for c in sw.check_wizard_steps(steps, seen['profile'], grouping_shown))
            return f"steps {' > '.join(steps)}, not started"

        def monitor():
            page.get_by_role('button', name=re.compile('^monitor$', re.I)).first.click()
            page.get_by_role('heading', name='Monitor', exact=True).wait_for(timeout=WAIT)
            settle()
            return 'opened'

        try:
            for name, run in (('Home', home), ('Header pages', header), ('Setup', setup), ('Start', start), ('Launch', launch), ('Start MVP wizard', wizard), ('Monitor', monitor)):
                section(name, run)
        finally:
            browser.close()
    report = {'inspire': origin, 'mvpApps': [], 'sections': sections, 'scope': scope, 'blocked': sorted(set(blocked)), 'outside': outside, **errors}
    Path(out).mkdir(parents=True, exist_ok=True)
    text = re.sub(re.escape(token), '[redacted]', json.dumps(report, indent=1))
    (Path(out) / 'offline_walk.json').write_text(text + '\n')
    return report


if __name__ == '__main__':
    rep = walk(need('INSPIRE_URL').rstrip('/'), need('OUT'), token_of(), os.environ.get('CHROME_PATH'))
    print(f"[offline] scope checks: {sum(c['ok'] is True for c in rep['scope'])} passed, {sum(c['ok'] is False for c in rep['scope'])} failed, {sum(c['ok'] is None for c in rep['scope'])} not checkable")
    print(f"[offline] {len(rep['outside'])} outside requests, {len(rep['pageErrors'])} page errors, {len(rep['consoleErrors'])} console errors, {sum(not s['ok'] for s in rep['sections'])} of {len(rep['sections'])} sections failed")
