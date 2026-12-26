import importlib.util
import pathlib


APP = pathlib.Path(__file__).resolve().parents[3]
SPEC = importlib.util.spec_from_file_location("ledger_publish_req759", APP / "scripts" / "ledger_publish.py")
LP = importlib.util.module_from_spec(SPEC)
SPEC.loader.exec_module(LP)


def row(evidence):
    return f"| REQ-759 | 2026-12-01 | ask | OPEN | coordinator | {evidence} | check | RC2 |  |"


def test_each_declared_comment_needs_a_verdict_and_screenshot():
    missing = row("Amr comment DISC-1; Amr comment DISC-2; Audit DISC-1 MET screenshot:disc-1.png")
    no_shot = row("Amr comment DISC-1; Audit DISC-1 NOT MET")
    assert any("DISC-2" in failure for failure in LP.audit_comment_failures(missing))
    assert any("DISC-1" in failure and "screenshot" in failure for failure in LP.audit_comment_failures(no_shot))


def test_each_not_met_comment_needs_its_own_green_rc_catalog_check():
    unchecked = row("Amr comment DISC-1; Audit DISC-1 NOT MET screenshot:audit-1.png")
    wrong_comment = row("Amr comment DISC-1; Audit DISC-1 NOT MET screenshot:audit-1.png; RC catalog DISC-2 GREEN screenshot:rc-2.png")
    checked = row("Amr comment DISC-1; Audit DISC-1 NOT MET screenshot:audit-1.png; RC catalog DISC-1 GREEN screenshot:rc-1.png")
    assert any("DISC-1" in failure and "RC catalog" in failure for failure in LP.audit_comment_failures(unchecked))
    assert any("DISC-1" in failure and "RC catalog" in failure for failure in LP.audit_comment_failures(wrong_comment))
    assert LP.audit_comment_failures(checked) == []


def test_met_comment_does_not_need_an_rc_recheck():
    complete = row("Amr comment DISC-1; Audit DISC-1 MET screenshot:audit-1.png")
    assert LP.audit_comment_failures(complete) == []
