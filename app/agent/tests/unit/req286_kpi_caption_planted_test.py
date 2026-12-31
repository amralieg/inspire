import os
import sys

from v140_implement_test import _churn_page

SERVER = os.path.join(os.path.dirname(os.path.dirname(os.path.dirname(os.path.abspath(__file__)))), "agent", "app_shell", "server")
if SERVER not in sys.path:
    sys.path.insert(0, SERVER)

import shell_core  # noqa: E402
import shell_sql  # noqa: E402

NOTE = "Stores on the list at the latest run"


def serves_every_kpi_note(public_page, agent_ns):
    page = _churn_page(agent_ns)
    page["kpis"][0]["caption"] = NOTE
    return public_page(page)["kpis"][0].get("caption") == NOTE


def test_req286_planted_public_page_that_drops_the_caption_is_caught(agent_ns):
    def drops_caption(page):
        out = shell_core.public_page(page)
        out["kpis"] = [{k: v for k, v in kpi.items() if k != "caption"} for kpi in out["kpis"]]
        return out

    assert not serves_every_kpi_note(drops_caption, agent_ns)


def test_req286_kept_real_public_page_serves_the_caption_and_the_spec_bounds_its_length(agent_ns):
    assert serves_every_kpi_note(shell_core.public_page, agent_ns)
    page = _churn_page(agent_ns)
    page["kpis"][0]["caption"] = "x" * (shell_sql.TEXT_LIMITS["caption"] + 1)
    assert [p for p in shell_sql.spec_problems(page) if "caption" in p]
