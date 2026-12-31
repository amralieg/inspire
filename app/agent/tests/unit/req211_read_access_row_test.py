"""REQ-211: the Build card must not say the App needs read access when the audience holds every read grant.

must-keep: the real DatabricksInspire._implement_app_audience_unread (notebook, via the agent_ns fixture).
must-fail: a stub that lists every grant as unread (the defect) is caught by the same checker.
"""
import logging

from rc2_fix_read_access_card_test import AMR, AUDIENCE, HELD_ROWS, NOTHING_HELD_ROWS, VIEW


def card_says_needs_read_access(unread_fn):
    return bool(unread_fn([VIEW], AUDIENCE))


def stub_every_grant_unread(views, audience):
    """The defect: every grant an audience could need is recorded as unread, held or not."""
    return {v: {"owner": "go/inspire", "grants": [f"GRANT SELECT ON TABLE `{v}` TO `{AMR}`"]} for v in views}


def real(agent_ns, rows):
    cls = agent_ns["DatabricksInspire"]
    obj = cls.__new__(cls)
    obj.logger = logging.getLogger("req211-row")
    obj._implement_access_rows = lambda view: rows
    obj._implement_principal_groups = lambda name: []
    return obj._implement_app_audience_unread


def test_must_keep_held_grants_give_no_needs_read_access_and_a_real_gap_still_does(agent_ns):
    assert not card_says_needs_read_access(real(agent_ns, HELD_ROWS))
    assert card_says_needs_read_access(real(agent_ns, NOTHING_HELD_ROWS))


def test_must_fail_planted_every_grant_unread_is_caught():
    assert card_says_needs_read_access(stub_every_grant_unread), "held grants must not leave the card saying read access is needed"
