"""REQ-260: the reason a missed publish writes into the person's checklist is plain words: no GRANT command, no table name."""

BLOCK = ("the App could not be given read access to 1 source table, so go/inspire did not deploy the App: for source table 1, ask your data owner "
         "to run: GRANT SELECT ON TABLE `main`.`s`.`orders` TO `app-sp`. Grant it, then build again")


def _status():
    return {"app": {"state": "failed"}, "app:page:p1": {"vibes_checks": [{"status": "done", "evidence": "ok"}]}}


def test_a_missed_publish_reason_shows_no_grant_command_or_table(agent_ns):
    status = _status()
    agent_ns["implement_publish_missed"](status, "app", 3, BLOCK)
    evidence = status["app:page:p1"]["vibes_checks"][0]["evidence"]
    assert "publishing the App failed" in evidence, evidence
    for bad in ("GRANT", "main.s.orders", "`orders`", "app-sp"):
        assert bad not in evidence, evidence


def test_a_plain_reason_is_kept(agent_ns):
    status = _status()
    agent_ns["implement_publish_missed"](status, "app", 3, "the layout did not fit")
    assert "the layout did not fit" in status["app:page:p1"]["vibes_checks"][0]["evidence"]
