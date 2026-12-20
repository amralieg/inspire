"""REQ-071: the commit-message guard catches a real long number before it reaches dev and keeps every legitimate message."""
import pathlib
import subprocess
import sys

APP = pathlib.Path(__file__).resolve().parents[3]
sys.path.insert(0, str(APP / "scripts"))
import commit_msg_guard as guard  # noqa: E402


RUN_ID = "4858" + "17263" + "109290"  # pieces: this file adds no real-looking long number to the tree the scan reads
BODY_ID = "1003" + "428182" + "149787"


def git(repo, *args):
    subprocess.run(["git", "-C", str(repo), "-c", "user.email=t@example.test", "-c", "user.name=t", *args], check=True, capture_output=True)


def repo_with(tmp_path, *messages):
    git(tmp_path, "init", "-q", "-b", "dev")
    git(tmp_path, "commit", "-q", "--allow-empty", "-m", f"base {RUN_ID}")  # already on dev: never read
    git(tmp_path, "tag", "base")
    for m in messages:
        git(tmp_path, "commit", "-q", "--allow-empty", "-m", m)
    return guard.check(str(tmp_path), "base", "HEAD")


def test_must_fail_a_real_run_id_in_a_new_commit_subject(tmp_path):
    bad = repo_with(tmp_path, f"docs: ledger re-cites proof as my-aws run {RUN_ID} at 79bd4e868 (REQ-1470)")
    assert [found for _, found in bad] == [[RUN_ID]]


def test_must_fail_a_long_number_in_the_body(tmp_path):
    assert repo_with(tmp_path, f"app: fix (REQ-1)\n\nproof: run {BODY_ID}\n\nCo-authored-by: Isaac <no-reply@databricks.com>")


def test_must_keep_ids_shas_short_numbers_and_synthetic_ones(tmp_path):
    ok = ["app: fix (REQ-071 REQ-1534)", "docs: result at 6e77f96bd214 and 8a846111e", "test: 12345678901234 is 14 digits",
          "test: placeholder " + "1" * 15 + " and " + "1234567890" + "123456789", "agent: sha " + "1234567890" + "123456abcdef is hex, not a bare number"]
    assert repo_with(tmp_path, *ok) == []


def test_the_merge_check_runs_the_guard():
    assert "commit_msg_guard.py" in (APP / "scripts" / "premerge-check.sh").read_text()
