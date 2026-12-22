import importlib.util
import json
import pathlib

ROOT = pathlib.Path(__file__).resolve().parents[3]
spec = importlib.util.spec_from_file_location("ledger_publish", ROOT / "app/scripts/ledger_publish.py")
lp = importlib.util.module_from_spec(spec)
spec.loader.exec_module(lp)

OK = {"counts": {"live": 1}, "sessions": ["a"], "eta": "04:30Z", "eta_cause": "rate"}
BAD = {
    "null count": {**OK, "counts": {"done": None}},
    "no sessions": {**OK, "sessions": []},
    "no eta cause": {**OK, "eta_cause": ""},
    "done report": {**OK, "done_reports": [{"sha": "abc", "merged": True}]},
    "merge": {**OK, "merge": {"new_failures": 2, "merged": True}},
    "idle": {**OK, "sessions": [{"id": "x", "state": "idle", "idle_min": 39}]},
    "run": {**OK, "runs": [{"id": "r", "state": "SUCCESS"}]},
    "predecessor": {**OK, "sessions": [{"id": "p", "rolled_over": True, "closed": True}]},
    "walk": {**OK, "walk_steps": [{"name": "w", "kind": "grant"}]},
}


def run(tmp_path, beat):
    out = tmp_path / "ledger.md"
    out.write_text("| REQ-9002 | d | ask | DONE | none | ev | acc |\n", encoding="utf-8")
    beats = tmp_path / "beats.jsonl"
    beats.write_text(json.dumps(beat) + "\n", encoding="utf-8")
    return lp.main(["--check", "--conduct", "--out", str(out), "--beats", str(beats)])


def test_every_beat_check_fails_through_the_publisher_and_a_good_beat_passes(tmp_path):
    for name, beat in BAD.items():
        assert run(tmp_path, beat) == 1, name
    assert run(tmp_path, OK) == 0
