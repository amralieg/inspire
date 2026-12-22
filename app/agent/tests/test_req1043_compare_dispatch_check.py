import pathlib
import sys

sys.path.insert(0, str(pathlib.Path(__file__).resolve().parents[2] / "scripts"))
import compare_dispatch_check  # noqa: E402

E = [{"kind": "compare", "workspace": "other", "at": "18:41"}, {"kind": "compare", "workspace": "scratch", "at": "18:30"}]


def test_compare_before_deadline_or_wrong_workspace_flagged_and_sent_kept():
    assert compare_dispatch_check.undispatched(E, "scratch", "18:40") == ["no compare sent to scratch since 18:40"]
    assert compare_dispatch_check.undispatched(E + [{"kind": "compare", "workspace": "scratch", "at": "18:45"}], "scratch", "18:40") == []
