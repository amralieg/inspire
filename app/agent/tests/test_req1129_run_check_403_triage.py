import pathlib
import sys

sys.path.insert(0, str(pathlib.Path(__file__).resolve().parents[2] / "scripts"))
import run_check_403_triage  # noqa: E402


def test_403_classified_as_grant_gap_or_defect():
    d = {"failures": [{"step": "run/check"}], "tables": ["t"], "persona_grants": {"t": []}}
    assert run_check_403_triage.triage_403(d) == ["run/check: grant gap, persona lacks SELECT on t"]
    assert run_check_403_triage.triage_403(dict(d, persona_grants={"t": ["SELECT"]})) == ["run/check: backend defect, file it"]
