import importlib.util
import json
import pathlib

SPEC = importlib.util.spec_from_file_location("conduct_check", pathlib.Path(__file__).resolve().parents[2] / "scripts" / "conduct_check.py")
cc = importlib.util.module_from_spec(SPEC)
SPEC.loader.exec_module(cc)


def test_a_finished_run_is_closed_archived_and_its_result_recorded():
    run = {"id": "r1", "state": "SUCCESS"}
    assert cc.finished_runs({"runs": [run]}) == ["finished run r1 is not closed", "finished run r1 is not archived", "finished run r1 has no result recorded"]
    assert cc.finished_runs({"runs": [{**run, "closed": 1, "archived": 1, "result_recorded": 1}]}) == []
    assert cc.finished_runs({"runs": [{"id": "r2", "state": "RUNNING"}]}) == []
