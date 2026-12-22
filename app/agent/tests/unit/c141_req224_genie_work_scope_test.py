import os
import sys

ROOT = os.path.dirname(os.path.dirname(os.path.dirname(os.path.abspath(__file__))))
SERVER = os.path.join(ROOT, "agent", "app_shell", "server")
if SERVER not in sys.path:
    sys.path.insert(0, SERVER)

import shell_agent  # noqa: E402

WORK = "The Work list counts only open records (New or In progress, not held back, checked), so the two numbers can differ."


def answer(sql, scope):
    genie = [{"sql": sql, "rows": [{"n": 182}], "scope": scope, "columns": ["n"]}]
    return shell_agent.finish_text("There are 182 duplicate customer records.", genie=genie, rows=1)


def test_a_whole_table_genie_count_on_a_work_page_says_what_the_work_list_counts():
    text = answer("SELECT COUNT(*) AS n FROM `cat`.`sch`.`duplicate_customers`", {"work": True})
    assert "Counted over the whole" in text
    assert text.endswith(WORK)


def test_a_genie_count_filtered_to_open_work_needs_no_work_line():
    sql = "SELECT COUNT(*) AS n FROM `cat`.`sch`.`duplicate_customers` WHERE action_status IN ('New', 'In progress')"
    assert WORK not in answer(sql, {"work": True})


def test_a_page_without_a_work_list_keeps_the_plain_line():
    text = answer("SELECT COUNT(*) AS n FROM `cat`.`sch`.`sales`", {})
    assert "Counted over the whole" in text and WORK not in text
