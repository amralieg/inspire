import json
import pathlib
import sys

import pytest

ROOT = pathlib.Path(__file__).resolve().parents[3]
sys.path.insert(0, str(ROOT / "agent" / "agent" / "app_shell"))
import embed

LIBS = [ROOT / "agent" / "agent" / "inspire_lib.py", ROOT / "inspire_lib.py"]
NOTEBOOKS = [ROOT / "agent" / "agent" / "dbx_inspire_ai_agent.ipynb", ROOT / "dbx_inspire_ai_agent.ipynb"]


def _pinned(path):
    text = path.read_text(encoding="utf-8")
    if path.suffix == ".ipynb":
        text = "".join("".join(cell["source"]) for cell in json.loads(text)["cells"] if cell["cell_type"] == "code")
    line = next(line for line in text.splitlines() if line.startswith(embed.CONSTANT))
    return json.loads(line[len(embed.CONSTANT):])


@pytest.mark.parametrize("path", LIBS + NOTEBOOKS, ids=lambda p: str(p.relative_to(ROOT)))
def test_every_pinned_artifact_size_and_sha256_is_the_bytes_in_the_repo(path):
    held = _pinned(path)
    for name, actual in embed.pins().items():
        assert held.get(name) == actual, (path.name, name, held.get(name), actual)
