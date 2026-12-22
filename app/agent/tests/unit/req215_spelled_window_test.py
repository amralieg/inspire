import datetime
import pathlib
import sys

_server = str(pathlib.Path(__file__).resolve().parents[2] / "agent" / "app_shell" / "server")
if _server not in sys.path:
    sys.path.insert(0, _server)

import shell_agent  # noqa: E402

AS_OF = "2024-05-17"
TODAY = "2026-12-22"


def test_spelled_thirteen_weeks_is_rewritten_into_dates():
    out = shell_agent.genie_question("What were sales in the last thirteen weeks?", AS_OF, TODAY)
    assert "thirteen" not in out and "between 2024-02-17 and 2024-05-17" in out


def test_spelled_eighteen_months_matches_the_digit_form():
    spelled = shell_agent.genie_question("sales over the last eighteen months", AS_OF, TODAY)
    digits = shell_agent.genie_question("sales over the last 18 months", AS_OF, TODAY)
    assert spelled == digits


def test_fresh_data_leaves_the_question_unchanged():
    q = "sales in the last thirteen weeks"
    assert shell_agent.genie_question(q, TODAY, TODAY) == q
