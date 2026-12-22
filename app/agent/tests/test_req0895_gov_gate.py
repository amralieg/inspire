import pathlib
import sys

sys.path.insert(0, str(pathlib.Path(__file__).resolve().parents[2] / "scripts"))
import gov_gates as G


def test_merge_deadline():
    import pytest
    assert G.merge_deadline(10, 5, False) == "WAITING"
    assert G.merge_deadline(10, 20, True) == "ON_DEV"
    assert G.merge_deadline(10, 20, False, "lint", "b1") == "OVERDUE lint fix=b1"
    with pytest.raises(ValueError):
        G.merge_deadline(10, 20, False, "lint")
