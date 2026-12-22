import importlib.util
import pathlib

SPEC = importlib.util.spec_from_file_location("conduct_check", pathlib.Path(__file__).resolve().parents[2] / "scripts" / "conduct_check.py")
cc = importlib.util.module_from_spec(SPEC)
SPEC.loader.exec_module(cc)

HEAD = "| REQ | Asked | Ask | State | Lane | Evidence | Live | Rel | Walk | Kind | Sev |\n|---|---|---|---|---|---|---|---|---|---|---|\n"


def test_a_building_row_with_no_live_lane_is_flagged(tmp_path):
    bad = tmp_path / "bad.md"
    bad.write_text(HEAD + "| REQ-9 | d | ask | BUILDING | lane gone | e | a | r | w | issue | Low |\n| REQ-8 | d | ask | BUILDING | lane7 | e | a | r | w | issue | Low |\n")
    assert [p for _, p in cc.ledger_problems(bad.read_text().splitlines())] == ["REQ-9: BUILDING with no live lane; re-triage it"]
    assert cc.main(["--ledger", str(bad)]) == 1
    ok = tmp_path / "ok.md"
    ok.write_text(HEAD + "| REQ-8 | d | ask | BUILDING | lane7 | e | a | r | w | issue | Low |\n")
    assert cc.main(["--ledger", str(ok)]) == 0
