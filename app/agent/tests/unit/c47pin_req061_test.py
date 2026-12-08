"""REQ-061: saving the KPI target works (it was a 502 ModifyTable read-only error)."""
import pytest

import shell_core
from settings_write_path_test import READ_ONLY, _shell, _spy


def _target(shell, user_ws, page):
    setting = {"name": "kpi_target_value", "kind": "number", "source": "app", "value": "", "editable": True}
    shell.setting_change = lambda headers, data: (page, user_ws, "user:a", setting, "90", None, set(), [setting])
    shell.editor = lambda headers: "a@example.com"
    shell.settings_view = lambda headers, ident: {"settings": []}
    shell.forget = lambda: None
    return {"page": page["id"], "name": "kpi_target_value", "value": "90", "was": "", "note": ""}


def test_req061_the_target_is_written_by_the_app_identity_and_the_save_succeeds(tmp_path):
    shell, sp, user_ws = _shell(str(tmp_path))
    body = _target(shell, user_ws, shell.pages[0])
    calls = _spy(shell)
    shell.save_setting({}, body)
    assert calls and all(ws is sp for ws in calls), "the viewer session is read-only, so the App identity writes the target"


def test_req061_a_read_only_refusal_is_a_plain_403_with_no_raw_modifytable_text(tmp_path):
    shell, _sp, user_ws = _shell(str(tmp_path))
    body = _target(shell, user_ws, shell.pages[0])
    _spy(shell, failure=READ_ONLY)
    with pytest.raises(shell_core.HttpError) as caught:
        shell.save_setting({}, body)
    assert caught.value.status == 403 and "ModifyTable" not in caught.value.message
