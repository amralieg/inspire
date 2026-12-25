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


def test_req210_every_spelling_of_the_candidate_view_in_a_published_genie_space_becomes_live(agent_ns):
    obj = _obj(agent_ns)
    schema, short = VIEW.split(".")[1], VIEW.split(".")[2]
    space = {"data_sources": {"tables": [{"identifier": f"{schema}.{short}__candidate"}]},
             "instructions": {"text_instructions": [{"content": [f"Use `{short}__candidate` and {short.upper()}__CANDIDATE"]}]},
             "config": {"sample_questions": [{"question": ["Total?"], "sql": [f"SELECT SUM(amount) FROM `{schema}`.`{short}__candidate`"]}]}}
    published = json.dumps(obj._implement_live_names({"uc_id": "N05-U02", "use_case": {"No": "N05-U02"}}, space))
    assert "__candidate" not in published.lower(), published
    assert f"{schema}.{short}" in published


def test_req210_the_kpi_page_read_from_a_stored_snapshot_names_live_views(agent_ns):
    obj = _obj(agent_ns)
    ref = ".".join(agent_ns["inspire_quote_identifier"](p) for p in CANDIDATE.split("."))
    page = {"id": "n05_u02", "datasets": [{"name": "kpi", "sql": f"SELECT SUM(amount) FROM {ref}"}], "charts": [{"id": "c1", "dataset": "kpi"}]}
    obj._implement_snapshot = lambda key, name, version: {"artifact": page}
    context = {"uc_id": "N05-U02", "key": (1, "N05-U02", 3), "use_case": {"No": "N05-U02"},
               "asset_status": {"app": {"state": "ready", "spec_version": 2, "snapshot": True}}}
    assert "__candidate" not in json.dumps(obj._implement_genie_kpi_page(context))
