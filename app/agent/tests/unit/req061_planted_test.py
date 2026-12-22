from settings_write_path_test import _shell, _spy
from c47pin_req061_test import _target


def _writers(tmp_path, planted):
    shell, sp, user_ws = _shell(str(tmp_path))
    body = _target(shell, user_ws, shell.pages[0])
    calls = _spy(shell)
    if planted:
        shell.write_saved = lambda ws, table, sql, params: shell.execute(ws, sql, params, 1, delta=True)
    shell.save_setting({}, body)
    return calls, sp


def test_req061_must_keep_the_real_save_writes_as_the_app_identity(tmp_path):
    calls, sp = _writers(tmp_path, planted=False)
    assert calls and all(ws is sp for ws in calls)


def test_req061_must_fail_a_save_that_writes_as_the_viewer_is_caught(tmp_path):
    calls, sp = _writers(tmp_path, planted=True)
    assert calls and not all(ws is sp for ws in calls)
