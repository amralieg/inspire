from v140_implement_test import _churn_page

NOTE = "Stores on the list at the latest run"
ASK = {"ask": "Add a plain note under each KPI that says what it counts", "check": {"kind": "text", "value": NOTE}}


def _verdict(agent_ns, page):
    seen = agent_ns["implement_page_seen"](page)
    return agent_ns["implement_vibes_checked"](ASK, "app", page, seen, None, None, "App page")


def test_req286_the_checklist_reads_the_kpi_note_and_marks_the_ask_met(agent_ns):
    page = _churn_page(agent_ns)
    page["kpis"][0]["caption"] = NOTE
    seen = agent_ns["implement_page_seen"](page)
    assert any(NOTE in line for element in seen.values() for line in element["lines"]), "the judge reads the KPI caption"
    status, evidence = _verdict(agent_ns, page)
    assert status == "done" and NOTE in evidence


def test_req286_a_kpi_without_its_note_leaves_the_ask_unmet(agent_ns):
    page = _churn_page(agent_ns)
    page["kpis"][0].pop("caption", None)
    status, evidence = _verdict(agent_ns, page)
    assert status == "missing" and NOTE in evidence
