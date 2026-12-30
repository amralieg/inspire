"""REQ-065: each guard has a must-keep case on the real shell and a must-fail case on a planted broken stub."""
import os
import sys

import pytest

HERE = os.path.dirname(os.path.abspath(__file__))
sys.path.insert(0, HERE)

from v261_siblings_test import ROWS, _Shell, shell_core  # noqa: E402


SETTINGS = {"siblings": [], "siblings_table": "main.inspire.__inspire_implement"}


def _siblings_fresh_and_complete(shell):
    items = shell_core.Shell.siblings(shell, {})
    assert shell.ttls and max(shell.ttls) <= 60, "sibling list cached longer than a minute"
    assert [s["use_case_id"] for s in items] == ["N05-U02", "N07-U03"], "sibling list misses delivered use cases"


def test_req065_must_keep_the_real_siblings_read_is_fresh_and_lists_every_delivered_case():
    _siblings_fresh_and_complete(_Shell(SETTINGS, rows=ROWS))


def test_req065_must_fail_a_stale_ten_minute_cache_is_caught():
    stale = _Shell(SETTINGS, rows=ROWS)
    real_run = stale.run
    stale.run = lambda ws, who, sql, params, limit, ttl=0, queued=False: real_run(ws, who, sql, params, limit, 600, queued)
    with pytest.raises(AssertionError, match="cached longer"):
        _siblings_fresh_and_complete(stale)


def test_req065_must_fail_a_list_that_drops_the_other_apps_is_caught():
    class Narrow(_Shell):
        def run(self, *args, **kwargs):  # planted: only this App's pages, no siblings from other Apps
            super().run(*args, **kwargs)
            return {"rows": []}

    with pytest.raises(AssertionError, match="misses delivered"):
        _siblings_fresh_and_complete(Narrow(SETTINGS, rows=ROWS))
