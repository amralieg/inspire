CASES = [
    (["app", "genie_space"], {"app": {"state": "ready"}, "genie_space": {"state": "failed", "error": "x"}}, {}, [], "ready_with_warnings"),
    (["app", "alert"], {"app": {"state": "ready"}, "alert": {"state": "failed", "error": "x"}}, {}, [], "ready_with_warnings"),
    (["app"], {"app": {"state": "failed", "error": "x"}}, {"app": "not published"}, [], "failed"),
    (["app"], {"app": {"state": "ready"}}, {}, [], "ready"),
]


def _wrong(final_status):
    return [c[0] for c in CASES if final_status(c[0], c[1], c[2], 4, c[3]) != c[4]]


def test_d_incomplete_must_keep_missing_outputs_and_unpublished_apps_get_their_status(agent_ns):
    assert _wrong(agent_ns["implement_final_status"]) == []


def test_d_incomplete_must_fail_a_status_that_calls_a_missing_output_ready_is_caught(agent_ns):
    real = agent_ns["implement_final_status"]

    def ignores_missing(asked, asset_status, held, version, warnings):
        return "ready" if real(asked, asset_status, held, version, warnings) == "ready_with_warnings" and not warnings else real(
            asked, asset_status, held, version, warnings)

    assert _wrong(ignores_missing) != []
