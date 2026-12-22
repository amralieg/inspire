import pathlib
import sys

sys.path.insert(0, str(pathlib.Path(__file__).resolve().parents[2] / "scripts"))
import governor_check as g  # noqa: E402


def test_open_rows_that_do_not_wait_on_the_question_and_have_a_builder_pass():
    rows = [{"id": "leak", "state": "OPEN"}, {"id": "REQ-513", "state": "BUILDING"}, {"id": "REQ-9", "state": "OPEN", "depends_on": ["v176"]}, {"id": "REQ-8", "state": "DONE"}]
    assert g.independent_work_violations(rows, "v176", [{"row": "leak", "state": "running"}, {"row": "REQ-513", "state": "running"}]) == []


def test_an_open_row_that_does_not_wait_on_the_question_and_has_no_running_builder_is_flagged():
    rows = [{"id": "leak", "state": "OPEN"}, {"id": "REQ-513", "state": "OPEN"}, {"id": "REQ-9", "state": "OPEN", "depends_on": ["v176"]}]
    out = g.independent_work_violations(rows, "v176", [{"row": "leak", "state": "done"}])
    assert out == ["leak: does not depend on v176 and has no running builder", "REQ-513: does not depend on v176 and has no running builder"]
