"""c46: a kept layout whose companion views are left out (the run wrote none yet) must not make the page check demand that the page read them.

The App build kept monitor_triage with the __signal view left out, yet the page check still said "the signal_band section reads
<result>__signal; point its dataset at that table" while the unwritten-table check forbade reading it, so Genie failed all rounds."""
import json
import os
import sys

ROOT = os.path.dirname(os.path.dirname(os.path.dirname(os.path.abspath(__file__))))
SHELL = os.path.join(ROOT, "agent", "app_shell")
if os.path.join(SHELL, "server") not in sys.path:
    sys.path.insert(0, os.path.join(SHELL, "server"))

import shell_sql  # noqa: E402


def _page():
    with open(os.path.join(SHELL, "examples", "monitor_triage.json"), encoding="utf-8") as handle:
        page = json.load(handle)
    for dataset in page["datasets"]:
        dataset["sql"] = dataset["sql"].replace("__signal", "__other")
    return page


def test_left_out_companion_is_not_demanded_by_the_contract(agent_ns):
    page = _page()
    result = page["result_table"]
    assert any("__signal" in p for p in shell_sql.contract_problems(page))
    left = agent_ns["implement_left_out_companions"](shell_sql, page, [result])
    assert f"{result}__signal" in left
    assert not any("__signal" in p for p in shell_sql.contract_problems(page, left))
    assert agent_ns["implement_left_out_companions"](shell_sql, page, [result, f"{result}__signal"]).count(f"{result}__signal") == 0


def test_check_script_carries_the_left_out_companions(agent_ns):
    shell = agent_ns["implement_app_shell_payload"](agent_ns["inspire_notebook_asset"]("app_shell"))["files"]
    files = agent_ns["implement_app_check_files"](shell, False, left_out=["a.b.c__signal"])
    assert "['a.b.c__signal']" in files[".inspire_check/check_page.py"]
