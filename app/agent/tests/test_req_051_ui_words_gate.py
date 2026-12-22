import importlib.util
import pathlib

def load(name):
    p = pathlib.Path(__file__).resolve().parents[2] / "scripts" / (name + ".py")
    s = importlib.util.spec_from_file_location(name, p)
    m = importlib.util.module_from_spec(s)
    s.loader.exec_module(m)
    return m


g = load("ui_words_gate")


def test_req_051_fraud_words_are_flagged_and_matching_words_pass():
    assert g.fraud_hits('<button>Not a ring</button> <b>Investigate</b> label="Block"') == ["Not a ring", "Investigate", "Block"]
    assert g.fraud_hits("<button>Merge</button> <button>Keep separate</button> <button>Accept</button>") == []


def test_req_051_scan_reports_file(tmp_path):
    (tmp_path / "a.jsx").write_text("<button>Investigate</button>")
    (tmp_path / "b.jsx").write_text("<button>Merge</button>")
    out = g.scan(tmp_path, g.fraud_hits)
    assert len(out) == 1 and out[0].startswith(str(tmp_path / "a.jsx"))
