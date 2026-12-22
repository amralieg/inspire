import os
import sys

TESTS = os.path.dirname(os.path.abspath(__file__))
if TESTS not in sys.path:
    sys.path.insert(0, TESTS)

from v211_genie_agent_test import AgentWorkspace, FakeLLM, agent_shell, ask, said, tool_call, topic_of  # noqa: E402

SOURCE = "cat_a._inspire.trips"
SCOPE = {"scope": "records", "table": SOURCE, "records": 1000, "key": "trip_id"}
QUESTION = "How many trips were there between 2016-02-01 and 2016-02-07?"
COUNT_SQL = "SELECT COUNT(*) AS trips FROM cat_a._inspire.trips_scored WHERE trip_date BETWEEN '2016-02-01' AND '2016-02-07'"


class CountWorkspace(AgentWorkspace):
    def genie_message(self, space, conversation, message, row_limit=50):
        self.genie.append((space, conversation, message, row_limit))
        return {"state": "done", "text": "", "sql": COUNT_SQL, "columns": [{"name": "trips", "type": "INT"}],
                "rows": [{"trips": 4}], "truncated": False}


def sampled_shell(tmp_path, llm, ws=None):
    s, _ws, _made = agent_shell(tmp_path, ws=(ws or CountWorkspace)(llm=llm))
    s.genie_scope = lambda ws, who, page: SCOPE
    return s


def test_a_genie_count_over_a_sampled_scope_says_it_is_the_first_run_sample_and_its_records(tmp_path):
    llm = FakeLLM([tool_call("ask_genie", {"question": QUESTION}), said("There were 4 trips (sample-based).")], related=topic_of)
    turn = ask(sampled_shell(tmp_path, llm), QUESTION)
    assert turn["answer"].endswith("Counted over the first-run sample of 1,000 records."), turn["answer"]


def test_a_count_answered_from_the_page_with_no_genie_call_names_the_first_run_sample(tmp_path):
    llm = FakeLLM([said("There are 1,000 trips in the current results.")], related=topic_of)
    turn = ask(sampled_shell(tmp_path, llm, AgentWorkspace), "How many trips are there in total?")
    assert turn["answer"].endswith("Counted over the first-run sample of 1,000 records."), turn["answer"]
