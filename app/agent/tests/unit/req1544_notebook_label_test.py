import json
import os
import re

ROOT = os.path.join(os.path.dirname(__file__), "..", "..", "..")
OLD = re.compile(r"generate[ _-]?docs?\b|generate documents", re.I)


def _markdown(path):
    with open(os.path.join(ROOT, path), encoding="utf-8") as handle:
        cells = json.load(handle)["cells"]
    return "\n".join("".join(c["source"]) for c in cells if c["cell_type"] == "markdown")


def test_the_notebook_names_the_documents_wizard_strategy_docs_in_both_copies():
    for path in ("agent/agent/dbx_inspire_ai_agent.ipynb", "dbx_inspire_ai_agent.ipynb"):
        text = _markdown(path)
        assert not OLD.search(text), path
        assert "Strategy Docs wizard" in text, path
