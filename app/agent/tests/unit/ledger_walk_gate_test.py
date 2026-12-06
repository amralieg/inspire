"""REQ-829, REQ-671: ledger_publish --check fails while an in-scope row is walked AMBER or RED without an owner and a re-queue brief."""
import importlib.util
import pathlib

APP = pathlib.Path(__file__).resolve().parents[3]  # app/
# Own module instance, so this file cannot pre-empt the private-names setup of ledger_leak_gate_test.py.
_spec = importlib.util.spec_from_file_location("ledger_publish_walk", APP / "scripts" / "ledger_publish.py")
lp = importlib.util.module_from_spec(_spec)
_spec.loader.exec_module(lp)


def row(evidence, lane="lane-x", release="RC2"):
    return f"| REQ-1 | 2026-12-01 | ask | OPEN | {lane} | {evidence} | check | {release} |"


def test_amber_without_owner_fails():
    assert len(lp.walk_gate_failures(row("Walk AMBER w1 2026-12-02", lane=""))) == 1
    assert len(lp.walk_gate_failures(row("Walk RED w1 2026-12-02 Re-queue: W49", lane=""))) == 1
    assert len(lp.walk_gate_failures(row("Walk AMBER w1 2026-12-02"))) == 1  # owner but no brief


def test_amber_with_owner_and_brief_passes():
    assert lp.walk_gate_failures(row("Walk AMBER w1 2026-12-02; Re-queue: W49_gate.md")) == []


def test_green_and_untagged_and_out_of_scope_pass():
    assert lp.walk_gate_failures(row("Walk GREEN w1 2026-12-02", lane="")) == []
    assert lp.walk_gate_failures(row("old evidence, no walk tag", lane="")) == []
    assert lp.walk_gate_failures(row("Walk AMBER w1 2026-12-02", lane="", release="not in RC2 scope")) == []
    assert lp.walk_of("Walk AMBER w1 2026-12-02") == ("AMBER", "w1", "2026-12-02")


def test_check_exit_code(tmp_path, monkeypatch, capsys):
    out = tmp_path / "ledger.md"
    out.write_text(row("Walk AMBER w1 2026-12-02", lane=""), encoding="utf-8")
    monkeypatch.setattr(lp, "OUT", out)
    assert lp.main(["--check"]) == 1
    out.write_text(row("Walk GREEN w1 2026-12-02"), encoding="utf-8")
    assert lp.main(["--check"]) == 0
