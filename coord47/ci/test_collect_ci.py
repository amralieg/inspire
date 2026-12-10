"""python3 test_collect_ci.py : a run missing from runs.jsonl is located from its task parameters."""
import json, os, sys, tempfile
sys.path.insert(0, os.path.dirname(os.path.abspath(__file__)))
from collect_ci import locate
run = {"tasks": [{"spark_python_task": {"parameters": ["abc123", "frontend", "1", "64", "/W/results/abc123_T_x-fullc0a4", "/W/results/abc123_T_x-fullc0a4/ci"]}}]}
with tempfile.NamedTemporaryFile("w", suffix=".jsonl", delete=False) as f:
    f.write(json.dumps({"run_id": 7, "sha": "def", "label": "L", "results": "/W/r7"}) + "\n")
assert locate("7", run, f.name)["results"] == "/W/r7"
rec = locate("996854930483072", run, f.name)
assert (rec["sha"], rec["results"]) == ("abc123", "/W/results/abc123_T_x-fullc0a4"), rec
os.unlink(f.name); print("ok")
