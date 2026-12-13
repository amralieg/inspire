"""REQ-615: the walkers run on Databricks serverless, so the Mac walk scripts have a Python port.

The port is driven against a fixture page shaped like the Data groups and First run screens.
"""
import importlib.util
import os
import re
from pathlib import Path

import pytest

sync_api = pytest.importorskip('playwright.sync_api')

SCRIPTS = Path(__file__).resolve().parents[3] / 'scripts'
CHROME = next((p for p in (os.environ.get('CHROME_PATH'), '/usr/bin/google-chrome') if p and Path(p).exists()), None)


def load(name):
    spec = importlib.util.spec_from_file_location(name, SCRIPTS / f'{name}.py')
    mod = importlib.util.module_from_spec(spec)
    spec.loader.exec_module(mod)
    return mod


PROFILE = {'records': 48210, 'applies': True, 'recommended': ['region'], 'example': {'small_groups': [{'value': 'Cyprus'}]}}


def screen(first_run_default='Groups', counts=True):
    n = (lambda s: f'{s} · 48,210 records') if counts else (lambda s: s)
    choices = ['Everything', 'Groups', 'A recent period']
    radios = ''.join(f'<label><input type="radio" name="fr" {"checked" if c == first_run_default else ""}>{n(c)}</label>' for c in choices)
    return f'''<fieldset role="group" aria-label="Data groups"><span>Recommended</span><p>Cyprus moves up a level</p>
      <label><input type="radio" name="g" aria-label="Whole data as one group">Whole data as one group</label></fieldset>
    <div role="group" aria-label="First run">{radios}</div>'''


@pytest.fixture()
def page():
    with sync_api.sync_playwright() as p:
        browser = p.chromium.launch(executable_path=CHROME) if CHROME else p.chromium.launch()
        yield browser.new_page()
        browser.close()


def verdicts(items):
    return {i['check']: i['ok'] for i in items}


def test_good_screen_passes_every_scope_check(page):
    walk = load('scope_walk')
    page.set_content(screen())
    got = verdicts(walk.check_scope(page, PROFILE))
    assert got and all(v is True for v in got.values()), got


def test_bad_screen_fails_the_first_run_checks(page):
    walk = load('scope_walk')
    page.set_content(screen(first_run_default='Everything', counts=False))
    got = verdicts(walk.check_scope(page, PROFILE))
    assert got['Everything is never the default First run'] is False
    assert got['each First run choice states its record count'] is False


def test_no_profile_is_not_checkable(page):
    walk = load('scope_walk')
    page.set_content(screen())
    assert [i['ok'] for i in walk.check_scope(page, None)] == [None]


def test_wizard_steps_order(page):
    walk = load('scope_walk')
    ok = ['Data & results', walk.GROUPING_STEP_LABEL, walk.FIRST_RUN_STEP_LABEL]
    assert all(c['ok'] for c in walk.check_wizard_steps(ok, PROFILE, grouping_shown=True))
    bad = ['Data & results', walk.FIRST_RUN_STEP_LABEL]
    assert not all(c['ok'] for c in walk.check_wizard_steps(bad, PROFILE, grouping_shown=True))


def test_labels_come_from_the_frontend_sources():
    walk = load('scope_walk')
    assert (walk.RUN_LABEL, walk.GROUPING_STEP_LABEL, walk.PROFILE_ROUTE) == ('First run', 'Data groups', '/api/grouping/profile')
    assert re.search(r'POST /api/', next(iter(walk.SCOPE_WALK_READS)))


FIXTURE_HOME = '''<header><button>Help</button></header><main><button onclick="fetch('/api/danger',{method:'POST'})">Get Started</button>
<button>Workspace setup</button><button>I have data</button><span data-run>r</span><label>Generation Path<input></label></main>'''


def test_python_walker_walks_a_fixture_app_and_writes_the_report(tmp_path):
    import http.server
    import json
    import threading

    class Handler(http.server.BaseHTTPRequestHandler):
        def do_GET(self):
            body = FIXTURE_HOME.encode()
            self.send_response(200)
            self.send_header('Content-Type', 'text/html')
            self.end_headers()
            self.wfile.write(body)

        def log_message(self, *_):
            pass

    server = http.server.ThreadingHTTPServer(('127.0.0.1', 0), Handler)
    threading.Thread(target=server.serve_forever, daemon=True).start()
    try:
        walker = load('offline_walk')
        report = walker.walk(f'http://127.0.0.1:{server.server_port}', str(tmp_path), 'secret-token-123', CHROME)
    finally:
        server.shutdown()
    written = (tmp_path / 'offline_walk.json').read_text()
    assert 'secret-token-123' not in written
    by_name = {s['name']: s for s in json.loads(written)['sections']}
    assert by_name['Home']['ok'] and by_name['Header pages']['ok'], by_name
    assert by_name['Launch']['ok'], by_name['Launch']
    assert report['mvpApps'] == [] and 'scope' in report
