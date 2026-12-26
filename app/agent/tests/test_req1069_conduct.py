import pathlib
import sys

sys.path.insert(0, str(pathlib.Path(__file__).resolve().parents[2] / "scripts"))
import conduct_check as C

def test_finish_by():
    rows = [{"id": "R1", "state": "OPEN"}, {"id": "R2", "state": "DONE"}]
    assert C.CHECKS["finish_by"]([], {"rows": rows, "eta": "2026-12-30", "now": "2026-12-20", "deadline": "2026-12-31"}) == []
    out = C.CHECKS["finish_by"]([], {"rows": rows, "eta": None, "now": "2027-01-01", "deadline": "2026-12-31"})
    assert out == ["ETA unknown with 1 open rows", "R1 open past 2026-12-31"]
