"""REQ-1228: GET /api/app on a generated-App shell answers 200 with a JSON object (it answered HTTP 500 on a stale shell), for every settings shape a build writes."""
import copy

import pytest

from v141_app_shell_test import SETTINGS, call, shell


def _without(*keys):
    return {k: v for k, v in copy.deepcopy(SETTINGS).items() if k not in keys}


VARIANTS = {
    "full": SETTINGS,
    "no_genie": _without("genie"),
    "no_jobs": _without("jobs"),
    "no_admin": _without("admin"),
    "no_options": _without("options"),
    "sp_auth_missing": _without("auth"),
}


@pytest.mark.parametrize("name", sorted(VARIANTS))
def test_req1228_app_info_answers_200_json_object(tmp_path, name):
    s, _sp, _user, _made = shell(tmp_path, settings=VARIANTS[name])
    status, info = call(s, "GET", "app", headers={"x-forwarded-email": "a@example.com"})
    assert status == 200, f"{name}: GET /api/app answered {status}: {str(info)[:200]}"
    assert isinstance(info, dict) and info.get("pages"), f"{name}: body is not the app info object"


def test_req1228_app_info_without_a_signed_in_user_is_not_a_500(tmp_path):
    s, _sp, _user, _made = shell(tmp_path)
    status, info = call(s, "GET", "app")
    assert status < 500, f"GET /api/app answered {status} with no user header: {str(info)[:200]}"
