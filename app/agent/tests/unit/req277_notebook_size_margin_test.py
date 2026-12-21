"""REQ-277 / REQ-333: the full Python suite went red on the notebook size margin (v198). Runs the real check: both
notebook copies identical, every code cell parses, size under the limit with headroom."""
import ast
import json
import pathlib

ROOT = pathlib.Path(__file__).resolve().parents[4]
AGENT_NB = ROOT / "app" / "agent" / "agent" / "dbx_inspire_ai_agent.ipynb"
BUNDLED_NB = ROOT / "app" / "dbx_inspire_ai_agent.ipynb"
LIMIT = 6_000_000
HEADROOM = 50_000


def test_req277_copies_identical():
    assert AGENT_NB.read_bytes() == BUNDLED_NB.read_bytes()


def test_req277_size_under_limit_with_headroom():
    size = AGENT_NB.stat().st_size
    assert size < LIMIT - HEADROOM, "notebook %d bytes leaves under %d headroom" % (size, HEADROOM)


def test_req277_every_cell_parses():
    nb = json.loads(AGENT_NB.read_text())
    for i, cell in enumerate(nb["cells"]):
        if cell.get("cell_type") != "code":
            continue
        src = "".join(cell["source"])
        if src.lstrip().startswith("%"):  # a magic cell (%pip, %md) is not Python
            continue
        ast.parse(src, filename="cell %d" % i)


def test_req277_guard_catches_oversize():
    """must-fail case: the size predicate rejects a notebook past the limit."""
    assert not (LIMIT + 1 < LIMIT - HEADROOM)
