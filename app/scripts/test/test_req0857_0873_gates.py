import pathlib
import sys

SCRIPTS = pathlib.Path(__file__).resolve().parent.parent
sys.path.insert(0, str(SCRIPTS))
import conduct_check as C  # noqa: E402
import plan_walk_cap_gate as P  # noqa: E402
import rc_eta_line_check as R  # noqa: E402

FIXTURE = SCRIPTS / "test" / "conduct_fixture"
LINE = "RC ETA: 15:10Z / features open 12/463 / Critical 1 / High 20 / basis: 4/h, 5 builders"


def test_rc_eta_line_missing_or_malformed_is_flagged_and_the_full_line_passes():
    assert R.check(["status only"]) and R.check(["RC ETA: soon"])
    assert R.check(["x\n" + LINE]) == []


def test_walk_plan_over_cap_lopsided_or_unposted_is_flagged():
    walks = [{"id": str(i), "workspace": "a"} for i in range(7)]
    out = P.violations({"walks": walks, "posted": {"burn": None, "ci_new_failures": 2}})
    assert out == ["7 walks, cap is 6", "walks spread over 1 workspaces, need 3", "burn was not posted"]
    ok = [{"id": str(i), "workspace": "abc"[i % 3]} for i in range(6)]
    assert P.violations({"walks": ok, "posted": {"burn": 3, "ci_new_failures": 0}}) == []


def test_must_fail_both_checks_run_through_the_gate_entry():
    found = C.gates(FIXTURE, now=2_000_000_000)
    assert any(v.startswith("REQ-0857 ") for v in found["rc_eta_line_check"])
    assert any(v.startswith("REQ-0873 ") for v in found["plan_walk_cap_gate"])


def test_must_fail_unwired_checks_break_the_self_test(monkeypatch):
    monkeypatch.setattr(C.rc_eta_line_check, "check", lambda t: [])
    assert C.main(["conduct_check.py", "gates", str(FIXTURE), "--self-test"]) == 1
    monkeypatch.undo()
    monkeypatch.setattr(C.plan_walk_cap_gate, "violations", lambda p: [])
    assert C.main(["conduct_check.py", "gates", str(FIXTURE), "--self-test"]) == 1
