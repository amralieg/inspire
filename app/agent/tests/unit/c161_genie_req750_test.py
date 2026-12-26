from pathlib import Path


def test_req750_eta_reporting_uses_utc_clock_times_and_explains_moves():
    rules = (Path(__file__).parents[4] / "CLAUDE.md").read_text()
    eta_rule = next(line for line in rules.splitlines() if line.startswith("ETA (REQ-AUD-17):"))

    assert 'UTC clock time (for example, "ETA DONE 18:40Z")' in eta_rule
    assert "previous UTC clock time and the reason it moved" in eta_rule
    assert "minutes" not in eta_rule
    assert "written as unknown" not in eta_rule
