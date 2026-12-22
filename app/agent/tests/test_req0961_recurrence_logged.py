import importlib.util
import json
import os

SCRIPTS = os.path.join(os.path.dirname(os.path.dirname(os.path.dirname(os.path.abspath(__file__)))), "scripts")
spec = importlib.util.spec_from_file_location("coordinator_conduct_check", os.path.join(SCRIPTS, "coordinator_conduct_check.py"))
cc = importlib.util.module_from_spec(spec)
spec.loader.exec_module(cc)


def _run(tmp_path, recurrences):
    path = tmp_path / "s.json"
    path.write_text(json.dumps({"now": "2026-12-14T13:02:00Z", "recurrences": recurrences}))
    return cc.main([str(path)])


def test_req0961_an_installer_missed_grant_recurrence_with_no_issue_row_is_a_violation(tmp_path, capsys):
    assert _run(tmp_path, [{"id": "installer-missed-grant"}]) == 1
    assert "VIOLATION installer-missed-grant" in capsys.readouterr().out
    assert _run(tmp_path, [{"id": "installer-missed-grant", "issue": "REQ-0961"}]) == 1
    assert _run(tmp_path, [{"id": "installer-missed-grant", "issue": "REQ-0961", "severity": "Urgent"}]) == 1


def test_req0961_a_recurrence_logged_as_an_issue_with_a_severity_passes(tmp_path):
    assert _run(tmp_path, [{"id": "installer-missed-grant", "issue": "REQ-0961", "severity": "High"}]) == 0
    assert _run(tmp_path, []) == 0
