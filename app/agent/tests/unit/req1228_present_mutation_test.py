"""REQ-1228 (PRESENT): GET /api/app never answers HTTP 500 because one live read (the sibling use-case list) fails.
must-keep: the live read raises, the App answers 200 with the build-time list. must-fail: the same check run against a
shell whose siblings read is not guarded (the old behaviour) is caught by the check."""
import os
import sys

import pytest

HERE = os.path.dirname(os.path.abspath(__file__))
if HERE not in sys.path:
    sys.path.insert(0, HERE)

from v141_app_shell_test import SETTINGS, call, shell  # noqa: E402

BUILD_TIME = [{"use_case_id": "n09_u01", "title": "Built earlier"}]


def _shell_with_failing_live_read(tmp_path):
    settings = dict(SETTINGS, siblings_table="main.s.use_cases", siblings=BUILD_TIME)
    s, sp_ws, user_ws, _made = shell(tmp_path, settings)

    def boom(*_args, **_kwargs):
        raise RuntimeError("warehouse unreachable")

    sp_ws.run_sql = user_ws.run_sql = boom
    return s


def _check_answers_200_with_fallback(s):
    status, info = call(s, "GET", "app", headers={"x-forwarded-email": "a@example.com"})
    assert status == 200, f"GET /api/app answered {status}: {info}"
    assert info["siblings"] == BUILD_TIME


def test_a_failing_live_read_still_answers_200_with_the_build_time_list(tmp_path):
    _check_answers_200_with_fallback(_shell_with_failing_live_read(tmp_path))


def test_planted_unguarded_siblings_read_is_caught(tmp_path, monkeypatch):
    s = _shell_with_failing_live_read(tmp_path)

    def unguarded(self, headers):
        ws, who = self.session(headers)
        return self.run(ws, who, "SELECT 1", [], 1, 1, queued=True)["rows"]

    monkeypatch.setattr(type(s), "siblings", unguarded)
    with pytest.raises((AssertionError, RuntimeError))  # the unguarded read escapes handle(): the server answers HTTP 500:
        _check_answers_200_with_fallback(s)
