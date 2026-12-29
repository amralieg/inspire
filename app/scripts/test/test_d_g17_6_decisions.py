import pathlib
import re

APP = pathlib.Path(__file__).resolve().parents[2]
LEDGER = (APP / "docs" / "requirements" / "ledger.md").read_text(encoding="utf-8")


def row(req):
    return next(l for l in LEDGER.splitlines() if l.startswith(f"| {req} |"))


def test_4h_req_437_is_superseded_by_req_544_and_544_is_done():
    r437, r544 = row("REQ-437"), row("REQ-544")
    assert re.search(r"\| SUPERSEDED \|", r437)
    assert "REQ-544" in r437 and "D-G17-6" in r437
    assert re.search(r"\| DONE \|", r544)


def test_4d_the_v144_empty_target_loop_is_kept_as_decided():
    lines = (APP / "agent" / "tests" / "unit" / "v144_contract_test.py").read_text(encoding="utf-8").splitlines()
    i = next(n for n, l in enumerate(lines) if l.startswith("def test_a_run_never_adds_the_action_columns_every_table_this_version_builds_has"))
    assert lines[i + 1].strip() == "for target in ():"


def test_req_645_is_done_and_the_app_token_sends_access_requests():
    assert re.search(r"\| DONE \|", row("REQ-645"))
    assert "REQ-645" in (APP / "backend" / "lib" / "accessRequest.js").read_text(encoding="utf-8")


def test_d_g17_6_row_names_each_of_the_eight_decisions():
    r = row("D-G17-6")
    for k in ("4a", "4b", "4c", "4d", "4e", "4f", "4g", "4h"):
        assert re.search(rf"\b{k}\b", r), k
