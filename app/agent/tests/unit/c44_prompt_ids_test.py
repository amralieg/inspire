"""REQ-811: model prompt examples use the AIxxxUCyyy id form, never the old AIxx-UCyy."""
import json
import re
from pathlib import Path

AGENT = Path(__file__).resolve().parents[2] / "agent"
OLD = re.compile(r"AI\d{2}-UC\d{2}")


def test_prompts_json_has_no_old_ids():
    prompts = json.loads((AGENT / "app_shell" / "prompts.json").read_text())
    bad = [k for k, v in prompts.items() if isinstance(v, str) and OLD.search(v)]
    assert not bad, bad


def test_inspire_lib_prompt_templates_have_no_old_ids():
    bad = [
        n for n, line in enumerate((AGENT / "inspire_lib.py").read_text().splitlines(), 1)
        if OLD.search(line) and not line.lstrip().startswith("#")
    ]
    assert not bad, bad
