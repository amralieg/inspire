import os
import sys
from datetime import datetime, timezone

sys.path.insert(0, os.path.join(os.path.dirname(os.path.abspath(__file__)), ".."))

import ledger_conduct_check as lc

HEAD = "| id | asked | ask | state | lane | evidence | check | scope |\n"
NOW = datetime(2026, 12, 17, 12, 0, tzinfo=timezone.utc)


def test_REQ1345_an_open_waiting_relay_older_than_a_day_is_flagged():
    rows = lc.parse_ledger(HEAD + "| REQ-9301 | 2026-12-15T22:04Z | walk WAITING relay: watch reruns | OPEN | C90 | note | In Progress | scope |")
    assert lc.stale_relays(rows, NOW) == [("REQ-9301", "stale_relay")]


def test_REQ1345_a_fresh_relay_a_closed_relay_and_an_unparsable_date_pass():
    rows = lc.parse_ledger(HEAD + "| REQ-9302 | 2026-12-17T10:00Z | walk WAITING relay | OPEN | C90 | note | In Progress | scope |\n"
                           "| REQ-9303 | 2026-12-15 | walk WAITING relay | DONE | C90 | note | Done | scope |\n"
                           "| REQ-9304 | unknown | walk WAITING relay | OPEN | C90 | note | In Progress | scope |")
    assert lc.stale_relays(rows, NOW) == []
    assert lc.stale_relays in lc.CHECKS
