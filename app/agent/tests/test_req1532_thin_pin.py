"""REQ-1532: every shipped thin notebook pins the sha256 of the shipped inspire_lib.py.

Reads only files that exist on every dev commit (both notebook copies and both library copies), so it
fails on a stale pin and never errors on a missing file.
"""
import hashlib
import json
import pathlib
import re

import pytest

from _samebytes import first_difference

APP = pathlib.Path(__file__).resolve().parents[2]
PIN = re.compile(r'INSPIRE_LIB_SHA256\s*=\s*"([0-9a-f]{64})"')
LIBS = (APP / "inspire_lib.py", APP / "agent" / "agent" / "inspire_lib.py")
NOTEBOOKS = tuple(base / f"inspire_{kind}.ipynb" for base in (APP, APP / "agent" / "agent") for kind in ("discover", "generate"))


def _pins(path):
    nb = json.loads(path.read_text(encoding="utf-8"))
    return [m.group(1) for c in nb["cells"] if c["cell_type"] == "code" for m in PIN.finditer("".join(c["source"]))]


def test_libs_are_identical():
    diff = first_difference(LIBS[0].read_bytes(), LIBS[1].read_bytes())
    assert not diff, diff


def test_every_thin_notebook_pin_equals_shipped_lib_sha256():
    want = hashlib.sha256(LIBS[0].read_bytes()).hexdigest()
    got = {str(p.relative_to(APP)): _pins(p) for p in NOTEBOOKS}
    assert got == {k: [want] for k in got}, f"expected pin {want}, found {got}"


REPO = APP.parent
BYTE_COPIES = (
    ("app/agent/agent/app_shell/web/src/valueDisclaimer.json", "app/backend/lib/valueDisclaimer.json"),
    ("app/agent/agent/app_shell/web/src/aiWording.js", "app/frontend/src/lib/aiWording.js"),
    ("app/agent/agent/app_shell/web/src/placeholders.js", "app/frontend/src/lib/placeholderWords.js"),
    ("app/frontend/public/inspire-agent.jpg", "app/frontend/dist/inspire-agent.jpg"),
    ("app/frontend/public/hero-vision.jpg", "app/frontend/dist/hero-vision.jpg"),
    ("app/frontend/public/databricks-logo.png", "app/frontend/dist/databricks-logo.png"),
    ("app/frontend/public/favicon.svg", "app/frontend/dist/favicon.svg"),
    ("app/frontend/public/THIRD_PARTY_NOTICES.txt", "app/frontend/dist/THIRD_PARTY_NOTICES.txt"),
)


@pytest.mark.parametrize("source,copy", BYTE_COPIES)
def test_every_byte_copy_equals_its_source(source, copy):
    diff = first_difference((REPO / copy).read_bytes(), (REPO / source).read_bytes())
    assert not diff, f"{copy} drifted from {source}: {diff}"

