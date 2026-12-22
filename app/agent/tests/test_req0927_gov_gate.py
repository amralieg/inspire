import pathlib
import sys

sys.path.insert(0, str(pathlib.Path(__file__).resolve().parents[2] / "scripts"))
import gov_gates as G


def test_due_status():
    assert G.due_status(11, 12, "BUILDING") == "OVERDUE"
    assert G.due_status(11, 10, "BUILDING") == "DUE"
    assert G.due_status(11, 12, "DONE") == "DONE"
