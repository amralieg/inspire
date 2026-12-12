"""REQ-AUD-10: when an App read fails, the model is handed the actual error, the failing SQL and the columns, and its answer never shows a raw error."""
import json
import os
import sys

ROOT = os.path.dirname(os.path.dirname(os.path.dirname(os.path.abspath(__file__))))
SERVER = os.path.join(ROOT, "agent", "app_shell", "server")
if SERVER not in sys.path:
    sys.path.insert(0, SERVER)

import shell_agent  # noqa: E402

ERROR = "[UNRESOLVED_COLUMN.WITH_SUGGESTION] A column cannot be resolved: `nope_col_77`"


def _agent(content):
    agent = shell_agent.Agent(None, executor=object())
    seen = []

    def complete(ws, who, turn, body, timeout=60):
        seen.append(body)
        return {"content": content}

    agent.complete = complete
    return agent, seen


def test_req_aud_10_the_model_is_given_the_error_the_sql_and_the_columns():
    agent, seen = _agent(json.dumps({"sql": "SELECT 1 AS a", "said": "A column was renamed, so this part now reads its new name."}))
    sql, said = agent.repair_sql(None, "u", "p1", ERROR, "SELECT nope_col_77 FROM main.x.y", {"main.x.y": ["a", "b"]})
    prompt = seen[0]["messages"][1]["content"]
    assert "nope_col_77" in prompt and "UNRESOLVED_COLUMN" in prompt and "FROM main.x.y" in prompt and '"a","b"' in prompt
    assert sql == "SELECT 1 AS a" and said.startswith("A column was renamed")


def test_req_aud_10_a_raw_error_in_the_models_note_is_replaced_by_the_plain_line():
    agent, _seen = _agent(json.dumps({"sql": "SELECT 1", "said": "Fixed [UNRESOLVED_COLUMN.WITH_SUGGESTION] now"}))
    _sql, said = agent.repair_sql(None, "u", "p1", ERROR, "SELECT 1", {})
    assert said == shell_agent.REPAIR_SAID
