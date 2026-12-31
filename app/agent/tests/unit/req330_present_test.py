"""REQ-330 (PRESENT): an Ask answer shows the Genie columns and rows as the one table, headers over their own values, no second copy
(the model's own misaligned table or a raw tab dump), and no relay wording ("Asked Genie: ...") in the answer text.

must-keep: the real finish_text and the real turn path leave no '|' table, tab dump or relay wording in the answer text, and the Genie
columns stay as Genie wrote them.
must-fail: with shell_agent.drop_tables swapped (monkeypatch, never in src) for a stub that keeps the text as is, finish_text keeps the
model's misaligned table and the tab dump beside the Genie table, so the check below fails on it."""
import shell_agent
from f12_genie_answer_test import COLUMNS, MISALIGNED, ROWS, FourColumns, agent_shell, ask, said, tool_call, topic_of, FakeLLM

TAB_DUMP = MISALIGNED + "\n\nProduct\tRevenue\nProduct A\t3.0\nProduct B\t12.43"
QUESTION = "Split the gap by product for F-101"
GENIE = [{"columns": COLUMNS, "rows": ROWS, "truncated": False, "sql": "SELECT product_name FROM t"}]


def test_req330_must_keep_one_table_headers_over_their_values_and_no_relay_wording(tmp_path):
    llm = FakeLLM([tool_call("ask_genie", {"question": QUESTION}), said(TAB_DUMP)], related=topic_of)
    s, _ws, _made = agent_shell(tmp_path, ws=FourColumns(llm=llm))
    turn = ask(s, QUESTION)
    assert [c["name"] for c in turn["genie"]["columns"]] == [c["name"] for c in COLUMNS]
    assert "|" not in turn["answer"] and "\t" not in turn["answer"] and "$3.00" not in turn["answer"]
    assert "Asked Genie" not in turn["answer"] and turn["steps"][0]["text"].startswith("Asked Genie: ")
    text = shell_agent.finish_text(TAB_DUMP, QUESTION, genie=GENIE, rows=len(ROWS))
    assert "|" not in text and "\t" not in text


def test_req330_must_fail_a_stub_that_keeps_the_models_text_shows_a_second_misaligned_table(monkeypatch):
    monkeypatch.setattr(shell_agent, "drop_tables", lambda text, genie=None: text)
    text = shell_agent.finish_text(TAB_DUMP, QUESTION, genie=GENIE, rows=len(ROWS))
    assert "|" in text and "$3.00" in text, "the planted stub is the REQ-330 defect: a second, misaligned table"


def test_req330_a_tab_separated_result_without_genie_rows_is_a_table_with_headers_and_rows_not_tab_text():
    dump = "Region\tRevenue\nEast\t120\nWest\t40"
    text = shell_agent.finish_text(f"Revenue by region.\n\n{dump}", "Revenue by region?", genie=[], rows=0)
    assert "\t" not in text
    lines, found = shell_agent.markdown_tables(text)
    assert len(found) == 1
    _start, _end, head, body = found[0]
    assert shell_agent.table_cells(head) == ["Region", "Revenue"]
    assert [shell_agent.table_cells(r) for r in body] == [["East", "120"], ["West", "40"]]


RAW_RESULT = {"statement_response": {"statement_id": "s1", "status": {"state": "SUCCEEDED"},
                                     "manifest": {"schema": {"column_count": 2, "columns": [{"name": "Region"}, {"name": "Revenue"}]}},
                                     "result": {"data_array": [["East", "120"], ["West", "40"]]}}}
RAW_ROWS = [{"Region": "East", "Revenue": "120"}, {"Region": "West", "Revenue": "40"}]


def panel_text(text, columns, rows):
    import types
    import shell_core

    class Ws:
        def genie_message(self, space, conversation, message, row_limit=50):
            return {"state": "done", "text": text, "sql": "SELECT Region, Revenue FROM t", "columns": columns, "rows": rows, "truncated": False,
                    "question": "Revenue by region?"}

    shell = types.SimpleNamespace(genie_page=lambda page: {}, genie_space=lambda page: "sp", workspace=lambda headers: (Ws(), "me"),
                                  genie_scope=lambda ws, who, page: {})
    return shell_core.Shell.genie_message(shell, {}, {"conversation_id": "c1", "message_id": "m1"})["text"]


def test_req330_a_genie_text_attachment_holding_the_raw_statement_response_is_never_shown_beside_the_genie_rows():
    import json
    text = panel_text("Revenue by region.\n\n" + json.dumps(RAW_RESULT), [{"name": "Region"}, {"name": "Revenue"}], RAW_ROWS)
    assert text.startswith("Revenue by region.")
    for raw in ("statement_response", "data_array", "manifest", "{", '"East"'):
        assert raw not in text, text


def test_req330_a_raw_json_result_without_genie_rows_is_a_table_with_headers_and_rows_not_json():
    import json
    for payload in (json.dumps(RAW_RESULT, indent=2), json.dumps(RAW_ROWS), "```json\n" + json.dumps(RAW_ROWS, indent=2) + "\n```"):
        text = shell_agent.finish_text(f"Revenue by region.\n\n{payload}", "Revenue by region?", genie=[], rows=0)
        assert "{" not in text and "[" not in text and "```" not in text, text
        _lines, found = shell_agent.markdown_tables(text)
        assert len(found) == 1, text
        _start, _end, head, body = found[0]
        assert shell_agent.table_cells(head) == ["Region", "Revenue"]
        assert [shell_agent.table_cells(r) for r in body] == [["East", "120"], ["West", "40"]]


def test_req330_json_looking_words_in_an_answer_are_kept():
    text = shell_agent.finish_text("See [1] and [the guide](http://x) for {details}.", "Why?", genie=[], rows=0)
    assert "[1]" in text and "[the guide](http://x)" in text and "{details}" in text
