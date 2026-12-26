import re
from pathlib import Path


ROOT = Path(__file__).resolve().parents[3]


def test_failed_build_has_one_report_action_and_one_choice_set():
    wizard = (ROOT / "frontend/src/lib/implementWizard.js").read_text(encoding="utf-8")
    progress = (ROOT / "frontend/src/components/MvpProgress.jsx").read_text(encoding="utf-8")
    choices = re.search(r"export function failureChoices\([\s\S]+?\n}\n", wizard).group(0)
    assert "id: 'report'" not in choices
    assert progress.count("{diagnostics?.actions}") == 1
