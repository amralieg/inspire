import pathlib
import sys

sys.path.insert(0, str(pathlib.Path(__file__).resolve().parents[2] / "scripts"))
import discover_dependency_check  # noqa: E402


def test_walk_needing_discover_without_run_flagged_and_with_run_kept():
    ws = [{"name": "a", "needs_discover": True}, {"name": "b", "needs_discover": True, "discover_run": "r"}, {"name": "c", "needs_discover": False}]
    assert discover_dependency_check.no_discover_run(ws) == ["a: needs a finished Discover session, none recorded"]
