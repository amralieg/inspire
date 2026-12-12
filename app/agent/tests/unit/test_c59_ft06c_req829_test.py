"""REQ-829 (c59 ft06c): "ledger_publish --check rule": --check fails while an RC2 row is walked AMBER or RED without a lane owner AND a re-queue brief.

Strict criterion on the real ledger layout: dash placeholders count as no owner, the last walk tag wins, and the exit code follows.
"""
import importlib.util
import pathlib

APP = pathlib.Path(__file__).resolve().parents[3]  # app/
_spec = importlib.util.spec_from_file_location("ledger_publish_ft06c", APP / "scripts" / "ledger_publish.py")
lp = importlib.util.module_from_spec(_spec)
_spec.loader.exec_module(lp)


def row(evidence, lane="lane-x", release="RC2"):
    return f"| REQ-1 | 2026-12-01 | ask | OPEN | {lane} | {evidence} | check | {release} |"


def test_req829_check_blocks_unowned_or_unqueued_walks_and_follows_last_tag(tmp_path, monkeypatch):
    for placeholder in ("-", "—"):
        assert len(lp.walk_gate_failures(row("Walk RED w2 2026-12-03 Re-queue: B1", lane=placeholder))) == 1, placeholder
    assert len(lp.walk_gate_failures(row("Walk AMBER w1 2026-12-02; Walk RED w2 2026-12-03"))) == 1  # last tag wins, no brief
    assert lp.walk_gate_failures(row("Walk RED w1 2026-12-02; Walk GREEN w2 2026-12-03", lane="")) == []
    out = tmp_path / "ledger.md"
    monkeypatch.setattr(lp, "OUT", out)
    out.write_text(row("Walk RED w2 2026-12-03 Re-queue: B1", lane="—"), encoding="utf-8")
    assert lp.main(["--check"]) == 1
    out.write_text(row("Walk RED w2 2026-12-03 Re-queue: B1"), encoding="utf-8")
    assert lp.main(["--check"]) == 0
