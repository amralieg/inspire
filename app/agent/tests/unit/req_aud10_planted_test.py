"""REQ-AUD-10: a failed App tile recovers by itself. Must-keep on the real shell; must-fail on a temp copy of shell_core whose self_fix does nothing."""
import importlib.util
import os

import shell_core
from aud10_self_fix_test import KEY, _fixed

ERR = "[UNRESOLVED_COLUMN.WITH_SUGGESTION] column nope cannot be resolved"
HEAD = "    def self_fix(self, ws, who, page: dict, jobs: dict, done: dict, errors: dict, rebuild) -> dict:\n"


def _broken_shell_core(tmp_path):
    src = open(shell_core.__file__, encoding="utf-8").read()
    assert HEAD in src
    path = os.path.join(str(tmp_path), "shell_core_planted.py")
    with open(path, "w", encoding="utf-8") as handle:
        handle.write(src.replace(HEAD, "    def self_fix(self, *args, **kwargs):\n        return {}\n\n" + HEAD.replace("self_fix", "_unused_self_fix")))
    spec = importlib.util.spec_from_file_location("shell_core_planted", path)
    mod = importlib.util.module_from_spec(spec)
    spec.loader.exec_module(mod)
    return mod


def test_req_aud_10_must_keep_a_broken_read_recovers_by_itself(tmp_path):
    shell, page, calls, rebuild, errors = _fixed(tmp_path, ERR)
    done = {}
    assert shell.self_fix(None, "u", page, {}, done, errors, rebuild) == {"kpi:total_loss": "said"}
    assert KEY not in errors and done[KEY] == {"rows": [{"fixed": 1}]} and calls["repair"] == 1


def test_req_aud_10_must_fail_a_shell_without_self_fix_leaves_the_tile_broken(tmp_path, monkeypatch):
    planted = _broken_shell_core(tmp_path)
    monkeypatch.setattr("settings_write_path_test.shell_core", planted)  # _shell builds the Shell from this module
    (tmp_path / "p").mkdir()
    shell, page, calls, rebuild, errors = _fixed(tmp_path / "p", ERR)
    done = {}
    assert type(shell).__module__ == "shell_core_planted"
    assert shell.self_fix(None, "u", page, {}, done, errors, rebuild) == {}
    assert KEY in errors and not done and calls["repair"] == 0, "the planted copy never repairs: the tile stays broken"
