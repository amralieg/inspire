"""REQ-061: each guard has a must-keep case on the real shell and a must-fail case on a planted broken stub."""
import os
import sys

import pytest

HERE = os.path.dirname(os.path.abspath(__file__))
sys.path.insert(0, HERE)
sys.path.insert(0, os.path.join(os.path.dirname(HERE), "..", "agent", "app_shell", "server"))

import shell_core  # noqa: E402
from c47pin_req061_test import _target  # noqa: E402
from settings_write_path_test import READ_ONLY, _shell, _spy  # noqa: E402


def _save_uses_app_identity(shell, sp, user_ws):
    body = _target(shell, user_ws, shell.pages[0])
    calls = _spy(shell)
    shell.save_setting({}, body)
    assert calls and all(ws is sp for ws in calls), "target written with the read-only viewer session"


def test_req061_must_keep_the_real_shell_writes_the_target_as_the_app(tmp_path):
    shell, sp, user_ws = _shell(str(tmp_path))
    _save_uses_app_identity(shell, sp, user_ws)


def test_req061_must_fail_a_shell_that_writes_with_the_viewer_session_is_caught(tmp_path):
    shell, sp, user_ws = _shell(str(tmp_path))

    def viewer_write(headers, body):  # planted: the pre-fix behaviour, the viewer session runs the write
        shell.execute(user_ws, "insert into t values (1)", [], 0)

    shell.save_setting = viewer_write
    with pytest.raises(AssertionError, match="read-only viewer session"):
        _save_uses_app_identity(shell, sp, user_ws)


def test_req061_must_keep_a_read_only_refusal_hides_the_raw_error(tmp_path):
    shell, _sp, user_ws = _shell(str(tmp_path))
    body = _target(shell, user_ws, shell.pages[0])
    _spy(shell, failure=READ_ONLY)
    with pytest.raises(shell_core.HttpError) as caught:
        shell.save_setting({}, body)
    assert "ModifyTable" not in caught.value.message
