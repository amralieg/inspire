import json
import subprocess
from pathlib import Path

APP = Path(__file__).resolve().parents[3]
NEEDS_JS = APP / "backend" / "lib" / "implementNeeds.js"


def _backend():
    script = "const n=require(process.argv[1]);console.log(JSON.stringify({source:n.IMPLEMENT_SOURCE_NEEDS,read:n.IMPLEMENT_READ_NEEDS,traverse:n.IMPLEMENT_TRAVERSE_PRIVILEGES,notInAll:n.IMPLEMENT_NOT_IN_ALL_PRIVILEGES}))"
    out = subprocess.run(["node", "-e", script, str(NEEDS_JS)], capture_output=True, text=True, check=True).stdout
    return json.loads(out)


def _listify(needs):
    return [[p, level, list(path)] for p, level, path in needs]


def test_notebook_source_needs_equal_the_backend_source_needs(agent_ns):
    backend = _backend()
    assert _listify(agent_ns["IMPLEMENT_SOURCE_NEEDS"]) == backend["source"]
    assert _listify(agent_ns["IMPLEMENT_READ_NEEDS"]) == backend["read"]
    assert list(agent_ns["IMPLEMENT_TRAVERSE_PRIVILEGES"]) == backend["traverse"]
    assert list(agent_ns["IMPLEMENT_NOT_IN_ALL_PRIVILEGES"]) == backend["notInAll"]
