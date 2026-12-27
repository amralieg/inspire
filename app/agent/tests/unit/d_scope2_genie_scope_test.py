def _method(agent_ns):
    for value in agent_ns.values():
        if isinstance(value, type) and "_implement_held_fact" in vars(value):
            return vars(value)["_implement_held_fact"]
    raise AssertionError("no class defines _implement_held_fact")


class _Self:
    def _implement_app_shell(self):
        return None, {"shell_sql": type("S", (), {"HELD_BACK": "Held back", "HELD_MEANING": "Held back records are kept off the list."})}


def test_genie_is_told_open_work_is_the_checked_not_held_back_scope_with_or_without_a_holdout(agent_ns):
    # D-SCOPE2: Genie counts the same scope as the App: data_quality_flag 'ok', not held back; the rest is counted separately.
    held = _method(agent_ns)
    for spec in ({}, {"holdout": {"enabled": True, "share": 0.1}}):
        text = held(_Self(), {"spec": spec})
        assert "data_quality_flag = 'ok'" in text and "held_back = FALSE" in text, text
        assert "could not be checked and is never open work" in text and "about all candidates" in text, text
