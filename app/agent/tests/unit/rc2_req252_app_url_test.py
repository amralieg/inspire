"""REQ-252: an App with no URL (and not hosted) is never recorded as published, so the build ends failed, not ready or ready_with_warnings."""


def test_an_app_with_no_url_is_not_published_and_the_build_fails(agent_ns):
    assert agent_ns["implement_app_without_url"]("app", {"app_name": "a", "app_url": ""}, {"backend": "x"}) is True
    status = {"app": {"state": "failed", "error": agent_ns["IMPLEMENT_APP_NO_URL"]}}
    assert agent_ns["implement_final_status"](["app"], status, {}, 2, ["some warning"]) == "failed"


def test_an_app_with_a_url_or_hosted_is_still_published(agent_ns):
    assert agent_ns["implement_app_without_url"]("app", {"app_url": "https://x.example"}, {}) is False
    assert agent_ns["implement_app_without_url"]("dashboard", {}, {}) is False
