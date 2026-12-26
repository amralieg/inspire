import json
import pathlib
import sys

sys.path.insert(0, str(pathlib.Path(__file__).resolve().parents[2] / "scripts"))
import req_test_presence_check  # noqa: E402


def _run(tmp_path, data):
    p = pathlib.Path(tmp_path) / "in.json"
    p.write_text(json.dumps(data))
    return req_test_presence_check.main([str(p)])


def test_req_without_a_test_naming_it_is_flagged_and_covered_req_kept(tmp_path):
    d = pathlib.Path(tmp_path) / "tests"
    d.mkdir()
    (d / "t.test.js").write_text("test('REQ-125: split resizes')")
    assert req_test_presence_check.check({"test_dirs": [str(d)], "reqs": ["REQ-125", "REQ-464"]}) == ["REQ-464: no test names it"]
    assert _run(tmp_path, {"test_dirs": [str(d)], "reqs": ["REQ-464"]}) == 1
    assert _run(tmp_path, {"test_dirs": [str(d)], "reqs": ["REQ-125"]}) == 0
