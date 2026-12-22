import importlib.util, pathlib
_p = pathlib.Path(__file__).resolve().parents[2] / "scripts" / "coord_status.py"
def _m():
    s = importlib.util.spec_from_file_location("coord_status", _p)
    m = importlib.util.module_from_spec(s)
    s.loader.exec_module(m)
    return m


def test_manifest_mismatches():
    m = _m()
    man = {"assets.tar": "aa", "app.zip": "bb", "installer.py": "cc"}
    assert m.manifest_mismatches(man, {"assets.tar": "aa", "app.zip": "xx"}) == ["app.zip: sha256 differs", "installer.py: missing"]
    assert m.manifest_mismatches(man, dict(man)) == []
