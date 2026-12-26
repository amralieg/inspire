import importlib.util
import pathlib


APP = pathlib.Path(__file__).resolve().parents[3]
_spec = importlib.util.spec_from_file_location("ledger_publish_req760c27", APP / "scripts" / "ledger_publish.py")
lp = importlib.util.module_from_spec(_spec)
_spec.loader.exec_module(lp)


def test_rc_handover_table_lists_proof_and_blocks_incomplete_rows():
    source = "\n".join([
        "| REQ-1 | 2026-12-01 (Amr, inbox line 17598) | exact ask | DONE | lane | dev abcdef123; Walk GREEN w7 2026-12-02; screenshot: shots/REQ-1.png | check |",
        "| REQ-2 | 2026-12-01 (Amr, inbox line 18402) | changed ask | DONE | lane | Walk GREEN w8 2026-12-02; screenshot: shots/REQ-2.png; Deviation: shorter copy; Reason: accessibility | check |",
    ])
    markdown, _ = lp.build(source, {"REQ-1", "REQ-2"}, set())
    assert "| Inbox line | REQ | SHA on dev | Walk verdict | Screenshot | Deviation |" in markdown
    assert "| 17598 | REQ-1 | abcdef123 | GREEN | shots/REQ-1.png | - |" in markdown
    assert lp.handover_gate_failures(markdown) == ["REQ-2: missing SHA on dev"]
