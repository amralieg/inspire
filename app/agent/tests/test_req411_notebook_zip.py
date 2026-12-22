import json
import pathlib
import sys
import tempfile
import zipfile

sys.path.insert(0, str(pathlib.Path(__file__).resolve().parents[2] / "scripts"))
import notebook_gate  # noqa: E402


def _nb(path, code):
    path.write_text(json.dumps({"cells": [{"cell_type": "code", "source": [code]}]}))
    return str(path)


def test_a_clean_notebook_is_zipped_and_the_zip_holds_it():
    d = pathlib.Path(tempfile.mkdtemp())
    nb, out = _nb(d / "n.ipynb", "x = 1\n"), str(d / "n.zip")
    assert notebook_gate.zip_if_clean([nb], out) == []
    with zipfile.ZipFile(out) as z:
        assert z.namelist() == ["n.ipynb"]


def test_a_notebook_that_fails_the_gate_is_not_zipped():
    d = pathlib.Path(tempfile.mkdtemp())
    nb, out = _nb(d / "n.ipynb", "def (:\n"), d / "n.zip"
    assert notebook_gate.zip_if_clean([nb], str(out)) != []
    assert not out.exists()
