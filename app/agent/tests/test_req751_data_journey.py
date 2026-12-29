"""REQ-751: the use case docs carry the data journey from emission to decision (own tables only); the executive part has none."""
import json
import os
import sys
import types

import pytest

HERE = os.path.dirname(os.path.abspath(__file__))
UNIT = os.path.join(HERE, "unit")
if UNIT not in sys.path:
    sys.path.insert(0, UNIT)

from v120_artifacts_support import make_uc  # noqa: E402
from v120_docs_design_test import markdown_catalog, portfolio, summary  # noqa: E402
from v120_modes_context_test import make_obj  # noqa: E402

JOURNEY = [
    {"step": "Point of sale emits sales events", "databricks_feature": "Auto Loader", "tables": ["main.s.sales"]},
    {"step": "Clean and join sales to stores", "databricks_feature": "Lakeflow Declarative Pipelines", "tables": ["main.s.sales", "main.s.planted_unknown"]},
    {"step": "Train the demand model", "databricks_feature": "MLflow", "tables": ["main.s.sales"]},
    {"step": "Planner asks questions of the results", "databricks_feature": "Genie", "tables": ["main.s.sales"]},
    {"step": "The COO approves the reorder in the App", "databricks_feature": "Databricks Apps", "tables": []},
]


@pytest.fixture(autouse=True)
def _import_format(agent_ns, monkeypatch):
    monkeypatch.setattr(agent_ns["workspace"], "ImportFormat", types.SimpleNamespace(AUTO="AUTO"), raising=False)


def _written(agent_ns):
    def responder(prompt_name, prompt_vars, skip_cache):
        return json.dumps([{"No": "N01-U01", "Solution": "Rank `qty` by `id`.", "Business Value": "Full value.",
                            "High Level Design": "Sum `qty` per `id`.", "data_journey": JOURNEY}])
    obj = make_obj(agent_ns, responder)
    obj._business_column_details_global = [("main", "s", "sales", "id", "bigint", ""), ("main", "s", "sales", "qty", "double", "")]
    uc = make_uc("N01-U01", text_detail="compact")
    obj._write_full_text([uc])
    return uc


def test_docs_have_data_journey_with_own_tables(agent_ns):
    uc = _written(agent_ns)
    assert uc["text_detail"] == "full"
    grouped = portfolio()
    grouped["Sales"][0].update({"Data Journey": uc.get("Data Journey")})
    _, md = markdown_catalog(agent_ns, grouped, summary())
    assert "Data journey" in md
    body = md[md.index("Data journey"):]
    steps = [line for line in body.splitlines() if line[:3] in ("1. ", "2. ", "3. ", "4. ", "5. ")]
    assert len(steps) >= 4 and "approves the reorder" in steps[-1]
    assert "planted_unknown" not in md
    assert "flowchart" in md and "main.s.sales" in md


def test_exec_pptx_has_no_data_journey(agent_ns):
    uc = _written(agent_ns)
    grouped = portfolio()
    grouped["Sales"][0].update({"Data Journey": uc.get("Data Journey")})
    _, md = markdown_catalog(agent_ns, grouped, summary())
    assert "Data journey" not in md[:md.index("Use Cases by Business Domain")]
    assert "Data journey" not in summary()["Executive"]


def test_mermaid_step_with_quotes_stays_valid(agent_ns):
    grouped = portfolio()
    grouped["Sales"][0].update({"Data Journey": [{"step": 'Store "A" emits sales', "databricks_feature": "", "tables": []},
                                                  {"step": "Owner decides", "databricks_feature": "", "tables": []}]})
    _, md = markdown_catalog(agent_ns, grouped, summary())
    flow = md[md.index("flowchart LR"):].split("```")[0]
    assert 'S1["Store \'A\' emits sales"]' in flow


def test_full_text_prompt_makes_the_journey_cover_ingest_transform_model_or_genie_and_app(agent_ns):
    sent = []

    def responder(prompt_name, prompt_vars, skip_cache):
        sent.append(prompt_name)
        return json.dumps([])
    obj = make_obj(agent_ns, responder)
    obj._business_column_details_global = [("main", "s", "sales", "id", "bigint", ""), ("main", "s", "sales", "qty", "double", "")]
    obj._write_full_text([make_uc("N01-U01", text_detail="compact")])
    assert sent
    with open(os.path.join(HERE, "..", "agent", "app_shell", "prompts.json"), encoding="utf-8") as fh:
        prompt = json.load(fh)["USE_CASE_FULL_TEXT_PROMPT"]
    rule = prompt[prompt.index("**Data journey**"):].split("\n")[0].lower()
    for stage in ("ingest", "transform", "model", "genie", "app"):
        assert stage in rule, stage
    assert rule.index("ingest") < rule.index("transform") < rule.index("app")
