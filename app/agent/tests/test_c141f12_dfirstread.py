import os
import sys

HERE = os.path.dirname(os.path.abspath(__file__))
SERVER = os.path.join(os.path.dirname(HERE), "agent", "app_shell", "server")
for path in (os.path.join(HERE, "unit"), SERVER):
    if path not in sys.path:
        sys.path.insert(0, path)

import shell_core


def page(ranges):
    return {"id": "p", "filters": [{"id": "d", "type": "date_range"}], shell_core.DEFAULT_RANGE: ranges}


class Fake(shell_core.Shell):
    def __init__(self):
        self.fresh_bounds = {}


def test_first_load_uses_the_stored_range():
    got = Fake().known_bounds(page({"d": {"low": "2024-01-01", "high": "2025-06-30"}}))
    assert got == {("filter", "d"): {"rows": [{"low": "2024-01-01", "high": "2025-06-30"}]}}


def test_an_inverted_stored_range_falls_back_to_the_scan():
    assert Fake().known_bounds(page({"d": {"low": "2025-06-30", "high": "2024-01-01"}})) == {}


def test_a_stored_range_that_is_not_a_date_falls_back_to_the_scan():
    assert Fake().known_bounds(page({"d": {"low": "None", "high": "2024-01-01"}})) == {}


def test_a_missing_range_falls_back_to_the_scan():
    assert Fake().known_bounds(page({})) == {}


def test_the_background_refresh_replaces_the_stored_range_for_the_next_load():
    shell = Fake()
    fresh = {("filter", "d"): {"rows": [{"low": "2024-01-01", "high": "2026-12-01"}]}}
    shell.bounds = lambda ws, who, p: (fresh, {})
    p = page({"d": {"low": "2024-01-01", "high": "2025-06-30"}})
    shell.refresh_bounds(None, None, p)
    assert shell.known_bounds(p) == fresh


def test_a_failed_background_refresh_keeps_the_stored_range():
    shell = Fake()
    shell.bounds = lambda ws, who, p: ({}, {("filter", "d"): "timeout"})
    p = page({"d": {"low": "2024-01-01", "high": "2025-06-30"}})
    shell.refresh_bounds(None, None, p)
    assert shell.known_bounds(p) == {("filter", "d"): {"rows": [{"low": "2024-01-01", "high": "2025-06-30"}]}}
