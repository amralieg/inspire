import subprocess
import sys
from pathlib import Path

sys.path.insert(0, str(Path(__file__).resolve().parents[1]))
import ledger_lag_check as c

LEDGER = "\n".join([
    "| REQ | Asked | Ask | State |",
    "| REQ-057 | t | a | OPEN | x |",
    "| REQ-140 | t | a | BUILDING | x |",
    "| REQ-267 | t | a | OPEN | x |",
    "| REQ-570 | t | a | OPEN | x |",
    "| REQ-001 | t | a | DONE | x |",
    "| C167-LEDGER-LAG | t | a | BUILDING | fix/c167-lag |",
])
SUBJECTS = ["agent: REQ-57 fix the thing", "agent: REQ-140, REQ-1 merge", "chore: REQ-001 tidy", "docs: nothing"]


def test_open_row_named_in_commit_subject_is_flagged_and_longer_ids_are_not_confused():
    assert c.lagging(LEDGER, SUBJECTS) == ["REQ-057", "REQ-140"]


def test_result_file_claims_flag_only_fixed_or_done_already_lines():
    results = "REQ-267 | FIXED | abc\nREQ-570 | BLOCKED | x\nC167-LEDGER-LAG DONE-ALREADY\n"
    assert c.lagging(LEDGER, [], results) == ["C167-LEDGER-LAG", "REQ-267"]


def test_clean_ledger_exits_zero_and_lagging_exits_one(tmp_path):
    repo = tmp_path / "r"
    repo.mkdir()
    env = ["git", "-C", str(repo), "-c", "user.name=t", "-c", "user.email=t@t"]
    subprocess.run(env[:3] + ["init", "-q"], check=True)
    subprocess.run(env + ["commit", "-q", "--allow-empty", "-m", "agent: REQ-267 fixed"], check=True)
    (tmp_path / "l.md").write_text(LEDGER)
    assert c.main(["--ledger", str(tmp_path / "l.md"), "--repo", str(repo)]) == 1
    (tmp_path / "ok.md").write_text("| REQ-267 | t | a | DONE | x |\n")
    assert c.main(["--ledger", str(tmp_path / "ok.md"), "--repo", str(repo)]) == 0
