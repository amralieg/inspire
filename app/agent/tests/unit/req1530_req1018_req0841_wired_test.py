import json
import shutil
import sys
from datetime import datetime, timezone
from pathlib import Path

SCRIPTS = Path(__file__).resolve().parents[3] / "scripts"
sys.path.insert(0, str(SCRIPTS))
import conduct_check as C  # noqa: E402
import ci_proof_gate  # noqa: E402
import dev_ci_green  # noqa: E402
import evidence_lines_check  # noqa: E402
import ledger_conduct_check as L  # noqa: E402

FIXTURE = SCRIPTS / "test" / "conduct_fixture"
RED = [{"status": "completed", "conclusion": "failure", "headSha": "a" * 40}] * 200


def test_req1530_no_green_run_flags_ci_only_done_rows_and_a_green_run_clears_them():
    ledger = "| REQ-1 | Urgent | Important | DONE |  | CI run green on dev |\n| REQ-2 | Urgent | Important | DONE |  | walked live, CI green |\n"
    assert ci_proof_gate.violations(RED, ledger) == ["REQ-1"]
    assert ci_proof_gate.violations(RED[:-1] + [{"conclusion": "success"}], ledger) == []
    assert dev_ci_green.problems(RED) == ["0 of the last 200 dev CI runs succeeded"]


def test_req1530_req1018_gates_are_wired_into_the_entry_and_fire_on_the_fixture(tmp_path):
    found = C.gates(FIXTURE, now=2_000_000_000)
    assert found["dev_ci_green"] and found["ci_proof_gate"] == ["REQ-9004 closed on CI evidence while dev CI has no green run"]
    assert found["evidence_lines_check"] == ["REQ-9004: no evidence line"]
    shutil.copytree(FIXTURE, tmp_path / "f")
    state = json.loads((tmp_path / "f" / "state.json").read_text())
    state["dev_ci_runs"][-1] = {"conclusion": "success"}
    state["evidence"] = {"tsv": "REQ-9004\tCODED\tabc1234\ta/b.py:3\tdone", "rows": ["REQ-9004"]}
    (tmp_path / "f" / "state.json").write_text(json.dumps(state))
    quiet = C.gates(tmp_path / "f", now=2_000_000_000)
    assert quiet["ci_proof_gate"] == [] and quiet["evidence_lines_check"] == []


def test_req1018_open_row_past_its_stated_deadline_is_flagged_and_the_check_is_registered():
    row = "| REQ-1018 | 2026-12-14T17:00Z | opus800 pushes evidence and reports by 17:30Z | OPEN |  |  | In Progress |\n"
    at = lambda h, m: datetime(2026, 12, 14, h, m, tzinfo=timezone.utc)
    assert L.open_past_deadline(row, at(18, 0)) == ["REQ-1018"]
    assert L.open_past_deadline(row, at(17, 10)) == []
    assert L.open_past_deadline(row.replace("| OPEN |", "| DONE |"), at(23, 0)) == []
    assert L.open_past_deadline in L.CHECKS


def test_req0841_rerun_403_while_app_free_is_flagged_through_the_event_gate(tmp_path):
    events = [{"t": "2026-12-13T13:45Z", "kind": "rerun_failed_403", "id": "mvpfix7b"}, {"t": "2026-12-13T13:50Z", "kind": "app_free"}]
    assert any("mvpfix7b" in v for v in C.violations(events, rerun_blocked_app_free=None))
    assert C.violations(events[:1], rerun_blocked_app_free=None) == []
    (tmp_path / "events.jsonl").write_text("\n".join(json.dumps(e) for e in events))
    assert any("REQ-0841" in v for v in C.event_gate(tmp_path))
