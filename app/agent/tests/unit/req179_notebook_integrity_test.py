"""REQ-179: a merge must not leave the agent notebook damaged (whole-file checkout lost lane behaviour).

The integrity check runs on the real notebook pair and on planted bad copies: both copies byte-identical,
every code cell parses, each file under the size limit, and the implementation cell keeps its definitions.
"""
import ast
import json
import os
import shutil

from _nbload import strip_magic_lines

HERE = os.path.dirname(os.path.abspath(__file__))
AGENT_DIR = os.path.dirname(os.path.dirname(HERE))
APP_DIR = os.path.dirname(AGENT_DIR)
PRIMARY = os.path.join(AGENT_DIR, "agent", "dbx_inspire_ai_agent.ipynb")
BUNDLED = os.path.join(APP_DIR, "dbx_inspire_ai_agent.ipynb")
LIMIT = 6_000_000


def problems(primary, bundled):
    out = []
    with open(primary, "rb") as fh:
        a = fh.read()
    with open(bundled, "rb") as fh:
        b = fh.read()
    if a != b:
        out.append("copies differ")
    for name, raw in (("primary", a), ("bundled", b)):
        if len(raw) >= LIMIT:
            out.append(f"{name} over size limit")
    nb = json.loads(a.decode("utf-8"))
    n_defs = 0
    for i, cell in enumerate(nb["cells"]):
        if cell.get("cell_type") != "code":
            continue
        src = "".join(cell["source"])
        try:
            tree = ast.parse(strip_magic_lines(src))
        except SyntaxError:
            out.append(f"cell {i} does not parse")
            continue
        n_defs += sum(isinstance(n, (ast.FunctionDef, ast.ClassDef)) for n in tree.body)
    if n_defs < 100:
        out.append(f"only {n_defs} top-level definitions (implementation lost)")
    return out


def test_the_real_notebook_pair_is_intact():
    assert problems(PRIMARY, BUNDLED) == []


def test_a_planted_diverged_copy_is_caught(tmp_path):
    bad = tmp_path / "b.ipynb"
    shutil.copy(BUNDLED, bad)
    with open(bad, "ab") as fh:
        fh.write(b" ")
    assert "copies differ" in problems(PRIMARY, str(bad))


def test_a_planted_syntax_error_cell_is_caught(tmp_path):
    nb = json.load(open(PRIMARY, encoding="utf-8"))
    idx = next(i for i, c in enumerate(nb["cells"]) if c.get("cell_type") == "code")
    nb["cells"][idx]["source"] = ["def broken(:\n"]
    p = tmp_path / "p.ipynb"
    q = tmp_path / "q.ipynb"
    for f in (p, q):
        f.write_text(json.dumps(nb), encoding="utf-8")
    assert any("does not parse" in x for x in problems(str(p), str(q)))


def test_a_planted_emptied_implementation_is_caught(tmp_path):
    nb = json.load(open(PRIMARY, encoding="utf-8"))
    for c in nb["cells"]:
        if c.get("cell_type") == "code":
            c["source"] = ["x = 1\n"]
    p = tmp_path / "p.ipynb"
    q = tmp_path / "q.ipynb"
    for f in (p, q):
        f.write_text(json.dumps(nb), encoding="utf-8")
    assert any("definitions" in x for x in problems(str(p), str(q)))
