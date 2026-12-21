"""REQ-1228: GET /api/app (shell_core app_info) answered HTTP 500 on a deployed generated App; it must answer 200 with the pages and options."""
import json
from v141_app_shell_test import shell, call  # noqa: F401


def test_get_api_app_answers_200_with_pages_and_no_sql(tmp_path):
    """Fail-pre: the stale shell raised in app_info (500). Must-keep: 200, pages listed, no SQL text leaks."""
    s, _sp, _user, _made = shell(tmp_path)
    status, info = call(s, "GET", "app", headers={"x-forwarded-email": "a@example.com"})
    assert status == 200, (status, info)
    assert info["pages"] and "options" in info
    assert "SELECT" not in json.dumps(info)


def test_get_api_app_without_a_user_header_does_not_raise(tmp_path):
    """Same class: a request with no forwarded identity must not turn into a 500 either."""
    s, _sp, _user, _made = shell(tmp_path)
    status, _info = call(s, "GET", "app")
    assert status < 500, status
