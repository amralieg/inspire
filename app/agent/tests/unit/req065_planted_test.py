import importlib.util
import os
import sys

SERVER = os.path.abspath(os.path.join(os.path.dirname(__file__), "..", "..", "agent", "app_shell", "server"))
if SERVER not in sys.path:
    sys.path.insert(0, SERVER)

import shell_sql

ROWS = [
    {"use_case_id": "N05-U02", "app_name": "second", "app_url": "https://second.example.com/"},
    {"use_case_id": "N04-U05", "app_name": "this", "app_url": "https://this.example.com/"},
    {"use_case_id": "N06-U01", "app_name": "third", "app_url": "https://third.example.com/"},
]


def _broken_copy(tmp_path):
    src = open(shell_sql.__file__, encoding="utf-8").read()
    old = "if not other or other in mine or other in seen"
    assert old in src
    path = tmp_path / "shell_sql_siblings_broken.py"
    path.write_text(src.replace(old, "if not other or other not in mine or other in seen"), encoding="utf-8")
    spec = importlib.util.spec_from_file_location("shell_sql_siblings_broken", path)
    mod = importlib.util.module_from_spec(spec)
    spec.loader.exec_module(mod)
    return mod


def _ids(mod):
    return [item["use_case_id"] for item in mod.sibling_items(ROWS, ["N04-U05"])]


def test_req065_must_keep_the_dropdown_lists_every_other_delivered_use_case():
    assert _ids(shell_sql) == ["N05-U02", "N06-U01"]


def test_req065_must_fail_a_copy_that_lists_only_this_page_is_caught(tmp_path):
    assert _ids(_broken_copy(tmp_path)) == ["N04-U05"]
