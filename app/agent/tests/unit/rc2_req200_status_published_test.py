"""REQ-200: a build that ends failed (App not published) never says "published" in its status message."""


def test_a_failed_build_never_says_it_is_published(agent_ns):
    said = "v2 is published with 1 unmet ask (not met or could not be checked), the rest of the vibe is in place: x"
    out = agent_ns["implement_status_honest"]("failed", said)
    assert " is published with " not in out and "v2 is not fully published, with 1 unmet ask" in out


def test_a_ready_build_keeps_its_published_wording(agent_ns):
    said = "v2 is published with 1 unmet ask"
    assert agent_ns["implement_status_honest"]("ready_with_warnings", said) == said
