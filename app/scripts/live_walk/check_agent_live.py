# Live check of REQ-414 and REQ-415 on the INSTALLED agent notebook, on serverless (real Spark, real workspace). No LLM call, no table write.
# usage: check_agent_live.py <installed inspire_lib.py workspace path> (the installed agent code, sha-pinned by the installed notebooks)
import json, logging, sys, re, io
from databricks.sdk import WorkspaceClient
from databricks.sdk.service.workspace import ExportFormat
from databricks.sdk.runtime import spark, dbutils

path = sys.argv[1]
out = {"lib": path, "rows": {}}
w = WorkspaceClient()
import base64, hashlib
raw = base64.b64decode(w.workspace.export(path, format=ExportFormat.AUTO).content)
out["lib_sha256"] = hashlib.sha256(raw).hexdigest()
src = raw.decode("utf-8")
ns = {"__name__": "inspire_live_check", "spark": spark, "dbutils": dbutils}
exec(compile(src, "installed_agent_cell1", "exec"), ns)
print("notebook cell loaded:", len(src), "chars")

# REQ-415: one documented minimal call per AI function, classified; cached per workspace; unknown never cached.
log = logging.getLogger("req415"); logging.basicConfig(level=logging.INFO)
first = ns["probe_ai_functions"](spark, log, workspace_key="c104w34-live", api=ns["_workspace_api_client"]())
second = ns["probe_ai_functions"](spark, log, workspace_key="c104w34-live", api=ns["_workspace_api_client"]())
valid = {"available", "unavailable", "unknown"}
print("PROBE", json.dumps(first, sort_keys=True))
out["rows"]["REQ-415"] = {"first": first, "second": second,
    "ok": bool(first) and all(v in valid for v in first.values()) and all(second.get(k) == v for k, v in first.items() if v != "unknown")}
unavail = [k for k, v in first.items() if v != "available"]
sentence = ns["ai_function_fallback_sentence"](list(first))
out["rows"]["REQ-415"]["fallback_sentence_names_only_missing"] = all((k in sentence) == (k in unavail) or k not in sentence for k in first) and ("ai_query" in sentence) == bool(unavail)
out["rows"]["REQ-415"]["ok"] = out["rows"]["REQ-415"]["ok"] and out["rows"]["REQ-415"]["fallback_sentence_names_only_missing"]

# REQ-414: the eleven AI-native kinds, proposed only when a label column exists.
AI = ["watch_act_agent", "exception_workflow_agent", "outreach_agent", "root_cause_agent", "written_commentary", "taxonomy_mapping",
      "lookalikes", "cross_domain_assistant", "entity_matching_ai", "next_best_action_ai", "data_agent_ai"]
reg = {k["id"]: k for k in ns["_inspire_kinds"]()["kinds"]}
cls = ns["DatabricksInspire"]
def detect(cols):
    obj = cls.__new__(cls); obj.logger = logging.getLogger("req414")
    meta = {"c.s.orders": {"columns": {c: {"type": t, "comment": ""} for c, t in cols.items()}}}
    return {k["kind"] for k in obj.detect_supported_kinds(meta, {}, log=False)}
base = {"customer_id": "BIGINT", "order_id": "BIGINT", "amount": "DOUBLE", "created_at": "TIMESTAMP", "channel": "STRING", "region": "STRING"}
with_label = dict(base, offer_outcome="STRING", handled_by_team="STRING", customer_name="STRING")
no_label = dict(base)
got_with, got_without = detect(with_label), detect(no_label)
out["rows"]["REQ-414"] = {"registered": [k for k in AI if k in reg], "missing": [k for k in AI if k not in reg],
    "proposed_with_label": sorted(got_with & set(AI)), "proposed_without_label": sorted(got_without & set(AI)),
    "ok": all(k in reg for k in AI) and not (got_without & set(AI)) and bool(got_with & set(AI))}
print("RESULT", json.dumps(out, sort_keys=True, default=str))
