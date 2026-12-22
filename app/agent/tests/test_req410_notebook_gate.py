import json
import pathlib
import sys
import tempfile

sys.path.insert(0, str(pathlib.Path(__file__).resolve().parents[2] / "scripts"))
import notebook_gate  # noqa: E402


def _nb(path, *cells):
    path.write_text(json.dumps({"cells": [{"cell_type": "code", "source": c.splitlines(True)} for c in cells]}))
    return str(path)


def test_two_identical_parsing_notebooks_pass():
    d = pathlib.Path(tempfile.mkdtemp())
    a, b = _nb(d / "a.ipynb", "x = 1\n", "%pip install q\n"), _nb(d / "b.ipynb", "x = 1\n", "%pip install q\n")
    assert notebook_gate.problems([a, b]) == []


def test_a_cell_that_does_not_parse_is_named_by_file_and_cell():
    d = pathlib.Path(tempfile.mkdtemp())
    a = _nb(d / "a.ipynb", "x = 1\n", "def (:\n")
    out = notebook_gate.problems([a])
    assert len(out) == 1 and "a.ipynb" in out[0] and "cell 2" in out[0]


def test_copies_that_differ_and_a_missing_file_are_each_reported_without_a_crash():
    d = pathlib.Path(tempfile.mkdtemp())
    a, b = _nb(d / "a.ipynb", "x = 1\n"), _nb(d / "b.ipynb", "x = 2\n")
    assert any("not identical" in p for p in notebook_gate.problems([a, b]))
    assert any("cannot be read" in p for p in notebook_gate.problems([str(d / "none.ipynb")]))


def test_a_notebook_over_the_size_limit_is_reported():
    d = pathlib.Path(tempfile.mkdtemp())
    a = _nb(d / "a.ipynb", "x = 1\n")
    assert any("over" in p for p in notebook_gate.problems([a], limit=10))


def test_a_continuation_line_starting_with_not_equal_is_not_a_shell_escape():
    d = pathlib.Path(tempfile.mkdtemp())
    a = _nb(d / "a.ipynb", "x = (1\n     != 2)\n!ls\n")
    assert notebook_gate.problems([a]) == []
