"""REQ-179: a merge must not leave the agent notebook damaged (a whole-file checkout lost lane behaviour).

The agent notebook's implementation cell is the same text as inspire_lib.py, and the App bundle is a byte copy of the agent
notebook. The check runs on the real files and on planted bad copies: a copy that differs, a cell that does not parse, and an
implementation that lost definitions its twin still has.
"""
import ast
import json
import os
import shutil

from _nbload import strip_magic_lines

HERE = os.path.dirname(os.path.abspath(__file__))
APP = os.path.dirname(os.path.dirname(HERE))
PRIMARY = os.path.join(APP, "agent", "agent", "dbx_inspire_ai_agent.ipynb")
BUNDLED = os.path.join(APP, "dbx_inspire_ai_agent.ipynb")
LIB = os.path.join(APP, "agent", "agent", "inspire_lib.py")
IMPL = 1


def _defs(src):
    return {n.name for n in ast.parse(strip_magic_lines(src)).body if isinstance(n, (ast.FunctionDef, ast.ClassDef))}


def problems(primary, bundled, lib):
    out = []
    a, b = open(primary, "rb").read(), open(bundled, "rb").read()
    if a != b:
        out.append("bundled copy differs from the agent notebook")
    cells = json.loads(a.decode("utf-8"))["cells"]
    for i, cell in enumerate(cells):
        if cell.get("cell_type") == "code":
            try:
                ast.parse(strip_magic_lines("".join(cell["source"])))
            except SyntaxError:
                out.append(f"cell {i} does not parse")
    impl, lib_src = "".join(cells[IMPL]["source"]), open(lib, encoding="utf-8").read()
    if impl != lib_src:
        try:
            lost = sorted(_defs(lib_src) - _defs(impl))
        except SyntaxError:
            lost = []
        out.append(f"implementation cell differs from inspire_lib.py; definitions missing from the notebook: {lost[:5]}")
    return out


def _plant(tmp_path, mutate):
    nb = json.load(open(PRIMARY, encoding="utf-8"))
    mutate(nb["cells"])
    p = tmp_path / "nb.ipynb"
    p.write_text(json.dumps(nb), encoding="utf-8")
    q = tmp_path / "bundled.ipynb"
    shutil.copy(p, q)
    return str(p), str(q)


def test_the_real_files_are_intact():
    assert problems(PRIMARY, BUNDLED, LIB) == []


def test_a_diverged_bundle_is_caught(tmp_path):
    bad = tmp_path / "b.ipynb"
    shutil.copy(BUNDLED, bad)
    with open(bad, "ab") as fh:
        fh.write(b" ")
    assert any("bundled copy differs" in x for x in problems(PRIMARY, str(bad), LIB))


def test_a_cell_that_does_not_parse_is_caught(tmp_path):
    p, q = _plant(tmp_path, lambda cells: cells[IMPL].update(source=["def broken(:\n"]))
    assert any("does not parse" in x for x in problems(p, q, LIB))


def test_an_implementation_that_lost_a_lane_definition_is_caught(tmp_path):
    def drop(cells):
        src = "".join(cells[IMPL]["source"])
        name = sorted(_defs(src))[0]
        cells[IMPL]["source"] = [src.replace(f"def {name}(", f"def {name}_gone(", 1).replace(f"class {name}", f"class {name}_gone", 1)]

    p, q = _plant(tmp_path, drop)
    found = problems(p, q, LIB)
    assert any("definitions missing" in x and "[]" not in x.split("missing from the notebook:")[1] for x in found), found
