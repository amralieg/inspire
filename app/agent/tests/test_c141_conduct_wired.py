import importlib.util, pathlib, sys

ROOT = pathlib.Path(__file__).resolve().parents[3]
spec = importlib.util.spec_from_file_location("ledger_publish", ROOT / "app/scripts/ledger_publish.py")
lp = importlib.util.module_from_spec(spec)
spec.loader.exec_module(lp)

BAD = "| REQ-9001 | d | ask | BUILDING |  | ev | acc |\n"
GOOD = "| REQ-9002 | d | ask | DONE | none | ev | acc |\n"


def run(tmp_path, row, *flags):
    out = tmp_path / "ledger.md"
    out.write_text(row, encoding="utf-8")
    return lp.main(["--check", "--out", str(out), *flags])


def test_conduct_flag_fails_a_building_row_with_no_lane(tmp_path, capsys):
    assert run(tmp_path, BAD, "--conduct") == 1
    assert "REQ-9001" in capsys.readouterr().out


def test_conduct_flag_keeps_a_done_row(tmp_path):
    assert run(tmp_path, GOOD, "--conduct") == 0


def test_without_the_flag_the_check_is_unchanged(tmp_path):
    assert run(tmp_path, BAD) == 0
