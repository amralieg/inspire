import importlib.util
import os
import sys

ROOT = os.path.dirname(os.path.dirname(os.path.dirname(os.path.abspath(__file__))))
SERVER = os.path.join(ROOT, "agent", "app_shell", "server")
if SERVER not in sys.path:
    sys.path.insert(0, SERVER)

import shell_sql


def _capped(mod):
    sql = mod.capped_count("f")
    cap = mod.CAPS["count_cap"]
    return sql == f"SELECT COUNT(*) AS total FROM (SELECT 1 FROM f LIMIT {cap + 1}) AS z" and mod.counted_total({"total": 10_000_000}) == (cap, True)


def _broken_copy(tmp_path):
    src = open(shell_sql.__file__, encoding="utf-8").read()
    old = "SELECT COUNT(*) AS total FROM (SELECT 1 FROM {relation} LIMIT {int(CAPS['count_cap']) + 1}) AS z"
    assert old in src
    path = tmp_path / "shell_sql_broken.py"
    path.write_text(src.replace(old, "SELECT COUNT(*) AS total FROM {relation}"), encoding="utf-8")
    spec = importlib.util.spec_from_file_location("shell_sql_broken", path)
    mod = importlib.util.module_from_spec(spec)
    spec.loader.exec_module(mod)
    return mod


def test_req080_must_keep_the_real_count_is_capped():
    assert _capped(shell_sql)


def test_req080_must_fail_an_uncapped_count_is_caught(tmp_path):
    broken = _broken_copy(tmp_path)
    assert broken.capped_count("f") == "SELECT COUNT(*) AS total FROM f"
    assert not _capped(broken)
