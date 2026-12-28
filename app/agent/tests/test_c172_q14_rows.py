import json
import pathlib
import sys
import tempfile
import unittest
from datetime import datetime

sys.path.insert(0, str(pathlib.Path(__file__).resolve().parents[2] / "scripts"))

import conduct_check as C
from coord_conduct_check import violations


class C172Q14(unittest.TestCase):
    def test_req0939_selfwake_sweep_that_saw_done_builder_must_act(self):
        v = violations({"sweep_builders": [{"name": "b", "state": "done"}], "crons": [{"name": "SELFWAKE"}]})
        self.assertTrue(any("REQ-0939" in x for x in v))
        self.assertEqual(violations({"sweep_builders": [{"name": "b", "state": "done", "acted": True}]}), [])

    def test_req0959_builder_ceiling_names_do_not_refill(self):
        live = [{"name": n, "state": "running", "run_id": "r"} for n in "ab"]
        v = violations({"max_builders": 1, "builders": live})
        self.assertTrue(any("REQ-0959" in x and "do not refill" in x for x in v))
        self.assertEqual(violations({"max_builders": 2, "builders": live}), [])

    def test_req0839_req0840_down_session_needs_revive_and_delivery(self):
        down = [{"kind": "session_down", "id": "s1"}]
        self.assertIn("never revived", C.down_without_revive_delivery(down, None)[0])
        revived = down + [{"kind": "revived", "id": "s1"}]
        self.assertIn("no delivery", C.down_without_revive_delivery(revived, None)[0])
        self.assertEqual(C.down_without_revive_delivery(revived + [{"kind": "delivered", "id": "s1"}], None), [])

    def test_req0839_req0840_gate_runs_through_event_gate(self):
        with tempfile.TemporaryDirectory() as d:
            (pathlib.Path(d) / "events.jsonl").write_text(json.dumps({"t": "2026-12-13T13:27Z", "kind": "session_down", "id": "s1"}) + "\n")
            self.assertTrue(any("REQ-0840" in x for x in C.event_gate(pathlib.Path(d))))

    def test_req0840_emit_revived_sets_delivery_milestone_that_the_clock_gate_fires_on(self):
        with tempfile.TemporaryDirectory() as d:
            at = datetime(2026, 12, 13, 13, 36)
            C.emit(d, "revived", {"id": "s1"}, now=at)
            ms = json.loads((pathlib.Path(d) / "state.json").read_text())["milestones"]
            self.assertEqual([(m["name"], m["done"]) for m in ms], [("deliver:s1", False)])
            late = ms[0]["deadline_at"] + 1
            self.assertTrue(any("REQ-0931 milestone deliver:s1" in x for x in C.gates(d, now=late)["coord_conduct_check"]))
            C.emit(d, "delivered", {"id": "s1"}, now=at)
            self.assertFalse(any("REQ-0931" in x for x in C.gates(d, now=late)["coord_conduct_check"]))


if __name__ == "__main__":
    unittest.main()
