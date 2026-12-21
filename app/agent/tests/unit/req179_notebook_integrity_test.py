"""REQ-179: a merge never loses earlier behaviour through a whole-notebook checkout. The notebook is the library byte for byte,
every generated notebook is current, both copies are identical, every code cell parses, and each stays under the size limit."""
import ast
import json
import os
import subprocess
import sys

APP = os.path.dirname(os.path.dirname(os.path.dirname(os.path.dirname(os.path.abspath(__file__)))))
AGENT = os.path.join(APP, "agent", "agent")
LIMIT = 6_000_000


def _notebook(path):
    with open(path, encoding="utf-8") as handle:
        return json.load(handle)


def test_the_generated_notebooks_are_current_with_the_library():
    done = subprocess.run([sys.executable, os.path.join(AGENT, "gen_notebooks.py"), "check"], capture_output=True, text=True)
    assert done.returncode == 0, done.stdout + done.stderr


def test_the_bundled_copy_is_byte_identical_and_under_the_limit():
    one, two = os.path.join(AGENT, "dbx_inspire_ai_agent.ipynb"), os.path.join(APP, "dbx_inspire_ai_agent.ipynb")
    with open(one, "rb") as a, open(two, "rb") as b:
        first, second = a.read(), b.read()
    assert first == second
    assert len(first) < LIMIT


def test_code_cell_one_is_the_library_and_every_code_cell_parses():
    cells = _notebook(os.path.join(AGENT, "dbx_inspire_ai_agent.ipynb"))["cells"]
    code = [c for c in cells if c["cell_type"] == "code"]
    with open(os.path.join(AGENT, "inspire_lib.py"), encoding="utf-8") as handle:
        library = handle.read()
    assert "".join(code[0]["source"]).rstrip("\n") == library.rstrip("\n")
    for cell in code:
        ast.parse("".join(cell["source"]))
