import importlib.util
import pathlib

APP = pathlib.Path(__file__).resolve().parents[3]
_spec = importlib.util.spec_from_file_location("ledger_publish_req760c27", APP / "scripts" / "ledger_publish.py")
lp = importlib.util.module_from_spec(_spec)
_spec.loader.exec_module(lp)


def source(req, evidence):
    return f"| {req} | inbox line 17598 | exact ask | OPEN | coordinator | {evidence} | open and verify |"


def test_handover_table_lists_every_scoped_ask_and_blocks_incomplete_evidence():
    complete = "SHA on dev: abc123def; Walk GREEN w7 2026-12-26; Screenshot: shots/REQ-1.png; Deviation: none"
    incomplete = "SHA on dev: abc123def; Walk GREEN w8 2026-12-26; Deviation: none"
    markdown, _ = lp.build("\n".join((source("REQ-1", complete), source("REQ-2", incomplete))), {"REQ-1", "REQ-2"}, set())
    assert "| Inbox line | REQ | SHA on dev | Walk verdict | Screenshot | Deviation |" in markdown
    assert "| 17598 | REQ-1 | abc123def | GREEN | shots/REQ-1.png | none |" in markdown
    assert "| 17598 | REQ-2 | abc123def | GREEN |  | none |" in markdown
    assert lp.handover_gate_failures(markdown) == ["REQ-2: hand-over blocked: missing screenshot"]
