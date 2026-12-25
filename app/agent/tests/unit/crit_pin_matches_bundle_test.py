import hashlib
import json
import pathlib
import re
import sys

import pytest

ROOT = pathlib.Path(__file__).resolve().parents[3]
sys.path.insert(0, str(ROOT / "agent" / "agent" / "app_shell"))
import embed

LIBS = [ROOT / "agent" / "agent" / "inspire_lib.py", ROOT / "inspire_lib.py"]
NOTEBOOKS = [ROOT / "agent" / "agent" / "dbx_inspire_ai_agent.ipynb", ROOT / "dbx_inspire_ai_agent.ipynb"]
THIN = [(lib.parent / f"inspire_{name}.ipynb", lib) for lib in LIBS for name in ("discover", "generate")]
THIN_PIN = re.compile(r'INSPIRE_LIB_SHA256\s*=\s*"([0-9a-f]{64})"')


def _drift(held, actual):
    return sorted(name for name, pin in actual.items() if held.get(name) != pin)


def _thin_pin(notebook):
    text = "".join("".join(cell["source"]) for cell in json.loads(notebook.read_text(encoding="utf-8"))["cells"] if cell["cell_type"] == "code")
    return THIN_PIN.search(text).group(1)


def _pinned(path):
    text = path.read_text(encoding="utf-8")
    if path.suffix == ".ipynb":
        text = "".join("".join(cell["source"]) for cell in json.loads(text)["cells"] if cell["cell_type"] == "code")
    line = next(line for line in text.splitlines() if line.startswith(embed.CONSTANT))
    return json.loads(line[len(embed.CONSTANT):])


@pytest.mark.parametrize("path", LIBS + NOTEBOOKS, ids=lambda p: str(p.relative_to(ROOT)))
def test_every_pinned_artifact_size_and_sha256_is_the_bytes_in_the_repo(path):
    assert _drift(_pinned(path), embed.pins()) == []


@pytest.mark.parametrize("notebook,lib", THIN, ids=lambda p: str(p.relative_to(ROOT)))
def test_every_thin_notebook_pins_the_sha256_of_the_lib_beside_it(notebook, lib):
    assert _thin_pin(notebook) == hashlib.sha256(lib.read_bytes()).hexdigest()


@pytest.mark.parametrize("path", LIBS + NOTEBOOKS, ids=lambda p: str(p.relative_to(ROOT)))
def test_a_planted_drift_in_any_one_asset_pin_is_caught_and_the_rest_are_kept(path):
    held, actual = _pinned(path), embed.pins()
    assert _drift(held, actual) == []
    for name in actual:
        planted = {**held, name: {**held[name], "sha256": "0" * 64}}
        assert _drift(planted, actual) == [name]


def test_a_planted_drift_in_a_thin_notebook_pin_is_caught_and_the_lib_it_was_made_from_is_kept(tmp_path):
    notebook, lib = THIN[0]
    good = notebook.read_text(encoding="utf-8")
    planted = tmp_path / notebook.name
    planted.write_text(good.replace(_thin_pin(notebook), "0" * 64), encoding="utf-8")
    sha = hashlib.sha256(lib.read_bytes()).hexdigest()
    assert _thin_pin(planted) != sha and _thin_pin(notebook) == sha
