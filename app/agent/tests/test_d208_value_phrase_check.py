import json
import pathlib
import sys

sys.path.insert(0, str(pathlib.Path(__file__).resolve().parents[2] / "scripts"))
import value_phrase_check  # noqa: E402


def _run(tmp, data):
    p = pathlib.Path(tmp) / "in.json"
    p.write_text(json.dumps(data))
    return value_phrase_check.main([str(p)])


def test_old_phrase_left_in_a_file_is_flagged_and_clean_file_kept(tmp):
    d = pathlib.Path(tmp)
    (d / "a.txt").write_text("ok\nThe Value at Stake card\n")
    (d / "b.txt").write_text("all renamed\n")
    assert value_phrase_check.check({"files": [str(d / "a.txt"), str(d / "b.txt")]}) == [f"{d / 'a.txt'}:2: old phrase left"]
    assert _run(tmp, {"files": [str(d / "a.txt")]}) == 1
    assert _run(tmp, {"files": [str(d / "b.txt")]}) == 0
