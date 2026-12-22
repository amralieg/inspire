import sys
from pathlib import Path

sys.path.insert(0, str(Path(__file__).resolve().parents[3] / "scripts"))
import ledger_done_evidence as g  # noqa: E402

BAD = "| REQ-1 | 2026-12-14 | ask | DONE |  | State as recorded: Done |\n"
GOOD = "| REQ-2 | 2026-12-14 | ask | DONE | b901612ae walked live on build 1.5.3, 1440x900 |\n"
OPEN = "| REQ-3 | 2026-12-14 | ask | BUILDING | C71 |\n"


def test_a_done_row_without_sha_and_walk_is_reported():
    assert g.done_without_evidence(BAD + GOOD + OPEN) == ["REQ-1"]


def test_must_keep_walked_done_rows_and_open_rows_pass_and_ids_filter():
    assert g.done_without_evidence(GOOD + OPEN) == []
    assert g.done_without_evidence(BAD, {"REQ-9"}) == []
