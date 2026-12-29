import os
import sys

ROOT = os.path.dirname(os.path.dirname(os.path.dirname(os.path.abspath(__file__))))
SERVER = os.path.join(ROOT, "agent", "app_shell", "server")
if SERVER not in sys.path:
    sys.path.insert(0, SERVER)

import shell_agent  # noqa: E402
from rc2_ask_scope_test import SCOPE_SOURCES, forecast_page, forecast_shell  # noqa: E402
from v211_genie_agent_test import FakeLLM, ask, said  # noqa: E402


def test_req_212_the_off_scope_refusal_is_polite_not_the_terse_old_line(tmp_path):
    assert shell_agent.OFF_TOPIC == "Sorry, I can only help with questions about this use case."
    llm = FakeLLM([said("ok")], related=lambda body: False)
    turn = ask(forecast_shell(tmp_path, llm, SCOPE_SOURCES), "What is the weather in Paris?", page=forecast_page()["id"])
    assert turn["answer"].startswith("Sorry, I can only help with questions about this use case. Try asking")
    assert "This is not related to this use case." not in turn["answer"]
    assert len([line for line in turn["answer"].split("\n") if line.startswith("- ") and line.endswith("?")]) >= 2

