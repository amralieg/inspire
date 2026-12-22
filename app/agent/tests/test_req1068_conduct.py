import pathlib
import sys

sys.path.insert(0, str(pathlib.Path(__file__).resolve().parents[2] / "scripts"))
import conduct_check as C

def test_builders():
    ok = [{"id": "b%d" % i, "kind": "feature", "model": "sonnet"} for i in range(12)]
    assert C.check("builders", {"builders": ok}) == []
    assert any("only 11" in v for v in C.check("builders", {"builders": ok[:11]}))
    bad = ok[:11] + [{"id": "x", "kind": "issue", "severity": "Medium", "model": "opus"}]
    out = C.check("builders", {"builders": bad})
    assert len(out) == 2
