"""REQ-071, REQ-1454: the CI leak step reads commit messages only for commits not yet on dev.

A fake scanner stands in for the secret one: its output follows the real report (one counted line per section, hit lines indented),
and it reports 6 message hits when asked against main (all of dev's history) and none against dev.
"""
import pathlib
import subprocess
import sys

import yaml

APP = pathlib.Path(__file__).resolve().parents[3]  # app/
sys.path.insert(0, str(APP / "scripts"))
import leak_scan_ci  # noqa: E402

FAKE = '''
import os, sys
base = sys.argv[2]
added = int(os.environ.get("ADDED", "0"))
msgs = {"origin/main": 6, "prev": int(os.environ.get("NEW_MSGS", "0"))}.get(base, 0)
print(f"{sys.argv[1]} diff vs {base} (added lines): {added} hit(s)")
print(f"{sys.argv[1]} new non-synthetic 15-19 digit numbers: 0")
print(f"{sys.argv[1]} untracked files (0): 0 hit(s)")
print(f"{sys.argv[1]} unpushed commit messages: {msgs} hit(s)")
sys.exit(1 if added or msgs else 0)
'''


def verdict(tmp_path, monkeypatch, message_base, **env):
    scanner = tmp_path / "scan.py"
    scanner.write_text(FAKE)
    for key, value in env.items():
        monkeypatch.setenv(key, str(value))
    return leak_scan_ci.verdict(str(scanner), "ws", "origin/main", message_base)[0]


def test_history_already_on_dev_is_not_read_but_a_new_message_hit_still_fails(tmp_path, monkeypatch):
    assert verdict(tmp_path, monkeypatch, None) is False, "against main alone, dev's own history is the 6 hits"
    assert verdict(tmp_path, monkeypatch, "prev") is True
    assert verdict(tmp_path, monkeypatch, "prev", NEW_MSGS=1) is False, "a planted message hit on a new commit is caught"


def test_a_tree_hit_fails_whatever_the_message_base_is(tmp_path, monkeypatch):
    assert verdict(tmp_path, monkeypatch, "prev", ADDED=2) is False


def test_a_scanner_that_fails_without_a_counted_hit_fails_closed(tmp_path):
    scanner = tmp_path / "scan.py"
    scanner.write_text("import sys\nprint('Traceback: boom')\nsys.exit(2)\n")
    assert leak_scan_ci.verdict(str(scanner), "ws", "origin/main", "prev")[0] is False
    scanner.write_text("print('nothing')\n")
    assert leak_scan_ci.verdict(str(scanner), "ws", "origin/main", "prev")[0] is False


def test_the_ci_leak_step_runs_the_wrapper_with_a_message_base():
    workflow = yaml.safe_load((APP.parent / ".github" / "workflows" / "ci.yml").read_text())
    step = next(s for s in workflow["jobs"]["checks"]["steps"] if s.get("name", "").startswith("leak scan"))
    assert "leak_scan_ci.py" in step["run"] and "origin/main" in step["run"] and "MESSAGE_BASE" in step["run"]


def test_the_published_ledger_carries_no_scratch_catalog_app_or_person_names():
    """REQ-071: ledger rows quoted scratch catalogs, App ids and a sign-in handle, so the tree diff against main stayed red."""
    import re
    handle = "amr" + "[._]?" + "ali(?!eg)"  # pieces, so this file adds no name to the diff it guards
    shapes = re.compile(handle + r"|\bapp-[a-z0-9]{6}\b|/Workspace/" + "Users/")
    ledger = (APP / "docs" / "requirements" / "ledger.md").read_text().splitlines()
    assert [i + 1 for i, line in enumerate(ledger) if shapes.search(line)] == []


TREE_FAKE = '''
import os, sys
base = sys.argv[2]
old = int(os.environ.get("OLD_TREE", "0")) if base == "origin/main" else 0
new = int(os.environ.get("NEW_TREE", "0")) if base == "prev" else 0
print(f"{sys.argv[1]} diff vs {base} (added lines): {old + new} hit(s)")
print(f"{sys.argv[1]} new non-synthetic 15-19 digit numbers: {old + new}")
print(f"{sys.argv[1]} untracked files (0): 0 hit(s)")
print(f"{sys.argv[1]} unpushed commit messages: 0 hit(s)")
sys.exit(1 if old + new else 0)
'''


def tree_verdict(tmp_path, monkeypatch, message_base, **env):
    scanner = tmp_path / "tree_scan.py"
    scanner.write_text(TREE_FAKE)
    for key, value in env.items():
        monkeypatch.setenv(key, str(value))
    return leak_scan_ci.verdict(str(scanner), "ws", "origin/main", message_base)[0]


def test_REQ_071_tree_lines_already_on_dev_are_not_rescanned_but_a_new_added_line_still_fails(tmp_path, monkeypatch):
    """Lines added to dev were scanned at their own push; diffing dev against main re-reads them forever."""
    assert tree_verdict(tmp_path, monkeypatch, None, OLD_TREE=52) is False, "against main alone, dev's earlier additions are hits"
    assert tree_verdict(tmp_path, monkeypatch, "prev", OLD_TREE=52) is True
    assert tree_verdict(tmp_path, monkeypatch, "prev", OLD_TREE=52, NEW_TREE=1) is False, "a planted hit in a new line is caught"
