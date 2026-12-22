import subprocess
import sys
from pathlib import Path

sys.path.insert(0, str(Path(__file__).resolve().parents[3] / "scripts"))
import governor_checks as g  # noqa: E402


def commit(repo, text):
    f = repo / "app/docs/requirements/ledger.md"
    f.parent.mkdir(parents=True, exist_ok=True)
    f.write_text(text)
    subprocess.run(["git", "-C", str(repo), "add", "."], check=True)
    subprocess.run(["git", "-C", str(repo), "-c", "user.name=t", "-c", "user.email=t@t", "commit", "-qm", "l"], check=True)


def test_rows_that_became_done_features_since_the_deadline_are_listed_and_named_rows_count(tmp_path):
    subprocess.run(["git", "init", "-q", str(tmp_path)], check=True)
    commit(tmp_path, "| REQ-1 | a | OPEN | feature |\n")
    commit(tmp_path, "| REQ-1 | a | DONE | feature |\n| REQ-2 | b | DONE | issue |\n")
    assert g.done_since(str(tmp_path), "1 hour ago") == ["REQ-1"]
    assert g.done_since(str(tmp_path), "1 hour ago", counts=("REQ-608",)) == ["REQ-1", "REQ-608"]
    assert g.done_since(str(tmp_path), "1 hour ago", kind="issue") == ["REQ-2"]
