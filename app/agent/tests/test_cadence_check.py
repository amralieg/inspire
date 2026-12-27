import json
import pathlib
import sys

sys.path.insert(0, str(pathlib.Path(__file__).resolve().parents[2] / "scripts"))
import cadence_check as K  # noqa: E402
import conduct_check as C  # noqa: E402

FIXTURE = pathlib.Path(__file__).resolve().parents[2] / "scripts" / "test" / "conduct_fixture"


def test_must_fail_REQ_0890_a_beat_gap_over_30_minutes_or_stale_last_beat_is_flagged():
    assert K.gaps(["2026-12-14T00:00Z", "2026-12-14T00:29Z"], 30) == []
    assert len(K.gaps(["2026-12-14T00:00Z", "2026-12-14T00:31Z"], 30)) == 1
    assert len(K.gaps(["2026-12-14T00:00Z"], 30, now=1797206400 + 7200)) == 1


def test_must_fail_REQ_0899_REQ_0900_REQ_0906_a_selfwake_gap_over_10_minutes_is_flagged():
    assert K.gaps(["2026-12-14T01:00Z", "2026-12-14T01:10Z"], 10) == []
    assert len(K.gaps(["2026-12-14T01:00Z", "2026-12-14T01:11Z"], 10)) == 1


def test_must_fail_REQ_0889_a_failure_without_fix_or_defect_or_rerun_without_fix_is_flagged():
    assert K.failures([{"id": "a", "fix_commit": "abc"}, {"id": "b", "defect_id": "D-1"}]) == []
    assert len(K.failures([{"id": "c"}])) == 1
    assert len(K.failures([{"id": "d", "fix_commit": "abc", "rerun_without_fix": True}])) == 1


def test_must_fail_the_cadence_and_triage_gates_run_through_conduct_check_gates():
    found = C.gates(FIXTURE, now=2_000_000_000)
    for g in ("beat_cadence", "selfwake_cadence", "failure_triage"):
        assert found[g], g
    assert json.loads((FIXTURE / "state.json").read_text())["failures"]
