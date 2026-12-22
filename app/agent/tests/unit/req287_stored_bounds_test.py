import importlib.util
import os
import sys

ROOT = os.path.dirname(os.path.dirname(os.path.dirname(os.path.abspath(__file__))))
SERVER = os.path.join(ROOT, "agent", "app_shell", "server")
if SERVER not in sys.path:
    sys.path.insert(0, SERVER)

import shell_core  # noqa: E402

PAGE = {"id": "p1", "filters": [{"id": "d", "type": "date_range"}, {"id": "s", "type": "select"}], "default_range": {"d": {"low": "2024-01-01", "high": "2024-12-31"}}}
ANSWER = {("filter", "d"): {"rows": [{"low": "2024-01-01", "high": "2024-12-31"}]}}


def planted(tmp_path):
    source = open(shell_core.__file__, encoding="utf-8").read()
    marker = 'return {("filter", i): {"rows": [{"low": stored[i]["low"], "high": stored[i]["high"]}]} for i in dated}'
    assert marker in source
    path = tmp_path / "shell_core_planted.py"
    path.write_text(source.replace(marker, "return {}"), encoding="utf-8")
    spec = importlib.util.spec_from_file_location("shell_core_planted", path)
    module = importlib.util.module_from_spec(spec)
    spec.loader.exec_module(module)
    return module


def test_the_publish_stored_range_answers_the_first_load_without_a_scan():
    assert shell_core.stored_bounds(PAGE) == ANSWER
    holder = type("H", (), {"fresh_bounds": {}})()
    assert shell_core.Shell.known_bounds(holder, PAGE) == ANSWER
    holder.fresh_bounds = {"p1": {"fresh": 1}}
    assert shell_core.Shell.known_bounds(holder, PAGE) == {"fresh": 1}


def test_a_page_without_a_full_stored_range_still_scans():
    assert shell_core.stored_bounds({**PAGE, "default_range": {"d": {"low": "2024-01-01"}}}) == {}
    assert shell_core.stored_bounds({**PAGE, "default_range": {}}) == {}


def test_a_stub_that_drops_the_stored_range_is_caught(tmp_path):
    assert planted(tmp_path).stored_bounds(PAGE) != ANSWER
