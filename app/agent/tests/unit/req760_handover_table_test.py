"""REQ-760-c27: the hand-over table lists every in-scope ask with SHA and walk verdict; a row without a SHA and a GREEN walk blocks it."""
import importlib.util
import pathlib

APP = pathlib.Path(__file__).resolve().parents[3]  # app/
_spec = importlib.util.spec_from_file_location("ledger_publish_handover", APP / "scripts" / "ledger_publish.py")
lp = importlib.util.module_from_spec(_spec)
_spec.loader.exec_module(lp)

SHA = "a415b6374"


def row(req, evidence, state="DEV", release="RC2", ask="(Amr, inbox line 17598) ask"):
    return f"| {req} | 2026-12-01 | {ask} | {state} | lane | {evidence} | check | {release} |"


def test_row_without_sha_or_green_walk_blocks():
    text = "\n".join([row("REQ-1", f"dev {SHA}; Walk GREEN w1 2026-12-02"), row("REQ-2", "Walk GREEN w1 2026-12-02"),
                      row("REQ-3", f"dev {SHA}"), row("REQ-4", f"dev {SHA}; Walk AMBER w1 2026-12-02; Re-queue: b")])
    table, blockers = lp.handover_table(text)
    assert [b.split(":")[0] for b in blockers] == ["REQ-2", "REQ-3", "REQ-4"]
    assert f"| 17598 | REQ-1 | {SHA} | GREEN | - |" in table


def test_complete_table_passes_and_out_of_scope_rows_are_ignored():
    text = "\n".join([row("REQ-1", f"{SHA} Walk GREEN w1 2026-12-02; Deviation: wider than asked"),
                      row("REQ-2", "nothing", release="not in RC2 scope"), row("REQ-3", "nothing", state="SUPERSEDED")])
    table, blockers = lp.handover_table(text)
    assert blockers == [] and "wider than asked" in table and "REQ-2" not in table and "REQ-3" not in table


def test_handover_exit_code(tmp_path):
    out = tmp_path / "ledger.md"
    out.write_text(row("REQ-1", "Walk GREEN w1 2026-12-02"), encoding="utf-8")
    assert lp.main(["--handover", "--out", str(out)]) == 1
    out.write_text(row("REQ-1", f"{SHA} Walk GREEN w1 2026-12-02"), encoding="utf-8")
    assert lp.main(["--handover", "--out", str(out)]) == 0


def test_premerge_check_runs_the_handover_gate():
    text = (APP / "scripts" / "premerge-check.sh").read_text(encoding="utf-8")
    assert any("ledger_publish.py --handover" in l and "HANDOVER_LEDGER" in l for l in text.splitlines())
