"""REQ-210: a published Genie space / App page / dashboard never names the build's __candidate view; it names the live view."""
import json
import logging

VIEW = "cat_a._inspire.cat_a__sales__n05_u02__implement_scope"
CANDIDATE = VIEW + "__candidate"
SOURCE = "cat_a._inspire.cat_a__sales_raw"
BODY = f"SELECT amount FROM {SOURCE}"


def _obj(agent_ns):
    quote = agent_ns["inspire_quote_identifier"]
    scope = {"table": SOURCE, "columns": ["amount"], "rows": [], "where": "", "source": f"({BODY})", "view": VIEW,
             "view_ref": ".".join(quote(p) for p in VIEW.split(".")), "view_sql": agent_ns["inspire_owned_view_sql"](VIEW, BODY),
             "ready": False, "pattern": None}
    scopes = {agent_ns["inspire_table_scope_key"](SOURCE): scope}
    obj = agent_ns["DatabricksInspire"].__new__(agent_ns["DatabricksInspire"])
    obj.logger = logging.getLogger("req210")
    obj._implement_build_scopes = lambda context: scopes
    return obj


def test_req210_published_outputs_name_the_live_view_not_the_candidate(agent_ns):
    obj = _obj(agent_ns)
    ref = ".".join(agent_ns["inspire_quote_identifier"](p) for p in CANDIDATE.split("."))
    context = {"uc_id": "N05-U02", "use_case": {"No": "N05-U02"}}
    outputs = {
        "genie": {"data_sources": {"tables": [{"identifier": CANDIDATE}]}, "instructions": {"text": [f"Use {CANDIDATE}"]}},
        "page": {"id": "n05_u02", "datasets": [{"name": "kpi", "sql": f"SELECT SUM(amount) FROM {ref}"}]},
        "dashboard": {"datasets": [{"name": "kpi", "query": f"SELECT amount FROM {ref}"}]},
    }
    for name, value in outputs.items():
        fixed = json.dumps(obj._implement_live_names(context, value))
        assert "__candidate" not in fixed, f"{name} still names the candidate view"
        assert "implement_scope" in fixed, f"{name} lost the live view"
