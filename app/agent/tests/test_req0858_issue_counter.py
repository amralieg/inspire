import json
import pathlib
import sys

sys.path.insert(0, str(pathlib.Path(__file__).resolve().parents[2] / "scripts"))
import issue_counter  # noqa: E402


def _run(tmp, data):
    p = pathlib.Path(tmp) / "in.json"
    p.write_text(json.dumps(data))
    return issue_counter.main([str(p)])


def test_lowercase_class_rows_are_counted_with_severity(tmp):
    rows = [{"class": "issue", "severity": "Critical"}, {"class": "ISSUE", "severity": "High"}, {"class": "feature", "severity": "High"}]
    assert issue_counter.check(rows) == {"Critical": 1, "High": 1}
    p = pathlib.Path(tmp) / "in.json"
    p.write_text(json.dumps(rows))
    assert issue_counter.main([str(p)]) == 0
