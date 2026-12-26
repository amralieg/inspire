import json
import logging
from pathlib import Path

JUNK = 'Ref: "0" | Realign Supplier Territories\nRef: "1" | Merge Duplicate Franchises\nThese are the rewritten names.'
GOOD = [{"Ref": "0", "Name": "Improve Contoso Customer Experience"}, {"Ref": "1", "Name": "Forecast Contoso Order Volume"}]
MISSES = [{"No": "1", "Name": "Improve customer experience"}, {"No": "2", "Name": "Forecast order volume"}]
LIB = Path(__file__).resolve().parents[3] / "inspire_lib.py"


class _Worker:
    def __init__(self, answers):
        self.answers = list(answers)
        self.calls = 0

    def __call__(self, **kwargs):
        self.calls += 1
        return self.answers.pop(0) if len(self.answers) > 1 else self.answers[0]


def test_req318_a_junk_answer_is_retried_and_the_retry_is_parsed_into_names(agent_ns, caplog):
    worker = _Worker([JUNK, json.dumps(GOOD)])
    with caplog.at_level(logging.WARNING):
        names = agent_ns["reask_data_filter_names"](worker, MISSES, "Contoso")
    assert worker.calls == 2
    assert names == ["Improve Contoso Customer Experience", "Forecast Contoso Order Volume"]
    assert any("re-ask attempt 1 of 2 gave no usable name" in r.getMessage() for r in caplog.records)


def test_req318_junk_twice_keeps_names_as_written_and_says_so(agent_ns, caplog):
    worker = _Worker([JUNK])
    with caplog.at_level(logging.WARNING):
        names = agent_ns["reask_data_filter_names"](worker, MISSES, "Contoso")
    assert names == [None, None] and worker.calls == 2
    assert any("no usable name after 2 attempts" in r.getMessage() for r in caplog.records)


def test_req318_must_fail_a_single_attempt_reask_loses_the_names_on_the_recorded_junk(agent_ns):
    ns = dict(agent_ns)
    src = LIB.read_text()
    start = src.index("def reask_data_filter_names")
    end = src.index("def _without_label")
    one_shot = src[start:end].replace("for attempt in (1, 2):", "for attempt in (1,):")
    assert one_shot != src[start:end]
    exec(one_shot, agent_ns)
    try:
        worker = _Worker([JUNK, json.dumps(GOOD)])
        assert agent_ns["reask_data_filter_names"](worker, MISSES, "Contoso") == [None, None]
    finally:
        exec(src[start:end], agent_ns)


def test_req318_call_site_the_discover_path_reasks_through_the_agents_worker():
    src = LIB.read_text()
    assert src.count("reask=lambda misses: reask_data_filter_names(self.ai_agent.run_worker") >= 2
