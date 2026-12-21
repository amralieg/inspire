"""REQ-1168: the CI leak step's exit code (what turns a push red) for the leak-scan hit the fixdevci2 report named.

The row is already satisfied on dev (REQ-071, REQ-1454 wrapper); this runs the command-line path (main) end to end with a fake scanner.
"""
import pathlib
import sys

APP = pathlib.Path(__file__).resolve().parents[3]  # app/
sys.path.insert(0, str(APP / "scripts"))
import leak_scan_ci  # noqa: E402

FAKE = '''
import os, sys
base = sys.argv[2]
msgs = {"origin/main": 6, "prev": int(os.environ.get("NEW_MSGS", "0"))}.get(base, 0)
print(f"{sys.argv[1]} diff vs {base} (added lines): 0 hit(s)")
print(f"{sys.argv[1]} unpushed commit messages: {msgs} hit(s)")
sys.exit(1 if msgs else 0)
'''


def exit_code(tmp_path, monkeypatch, capsys, **env):
    scanner = tmp_path / "scan.py"
    scanner.write_text(FAKE)
    for key, value in env.items():
        monkeypatch.setenv(key, str(value))
    code = leak_scan_ci.main(["leak_scan_ci.py", str(scanner), "ws", "origin/main", "prev"])
    capsys.readouterr()
    return code


def test_req1168_a_push_with_only_history_already_on_dev_exits_zero(tmp_path, monkeypatch, capsys):
    assert exit_code(tmp_path, monkeypatch, capsys) == 0


def test_req1168_a_new_commit_message_hit_exits_one(tmp_path, monkeypatch, capsys):
    assert exit_code(tmp_path, monkeypatch, capsys, NEW_MSGS=2) == 1
