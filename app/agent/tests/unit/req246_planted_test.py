def _performance_removal(resolve):
    return resolve("Remove the Performance page", "decision_queue")


def test_req246_must_keep_the_real_resolver_drops_the_performance_nav_item(agent_ns):
    assert _performance_removal(agent_ns["implement_app_removals"]) == (["performance"], ["Performance"], [], [])


def test_req246_must_fail_a_resolver_that_leaves_performance_in_the_nav_is_caught(agent_ns):
    def leaves_nav(text, layout):
        return [], [], [], []

    assert _performance_removal(leaves_nav) != (["performance"], ["Performance"], [], [])
