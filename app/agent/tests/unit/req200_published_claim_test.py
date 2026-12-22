def test_req_200_an_app_recorded_ready_with_no_published_id_is_not_published(agent_ns):
    unpublished = agent_ns["implement_unpublished"]
    status = {"app": {"state": "ready"}}
    assert unpublished(["app"], status, {}, 2, {"app": ""}) is True
    assert unpublished(["app"], status, {}, 2, {"app": "app-1"}) is False
    assert unpublished(["app"], status, {}, 2) is False


def test_req_200_the_status_names_what_was_not_published(agent_ns):
    text = agent_ns["implement_unmet_published_text"]
    unmet = [{"part": "app", "requirement": "r", "evidence": "e"}]
    assert " is published with " not in text(unmet, 2, not agent_ns["implement_unpublished"](["app"], {"app": {"state": "ready"}}, {}, 2, {"app": ""}))
