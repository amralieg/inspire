import json
import pathlib
import sys
import tempfile
import unittest

sys.path.insert(0, str(pathlib.Path(__file__).resolve().parent.parent))
import conduct_check as C  # noqa: E402

HEAD = "| ID | Date | Ask | State | x |\n"


class GateEntry(unittest.TestCase):
    def folder(self):
        return pathlib.Path(tempfile.mkdtemp())

    def events_gate(self, events, check=None):
        d = self.folder()
        (d / "events.jsonl").write_text("".join(json.dumps(e) + "\n" for e in events))
        (d / "conduct.json").write_text(json.dumps({"check": check or {}}))
        return C.gates(d)["conduct_check"]

    def ledger_gate(self, row):
        d = self.folder()
        (d / "conduct.json").write_text(json.dumps({"today": "2026-12-20"}))
        (d / "ledger.md").write_text(HEAD + row)
        return C.gates(d)["walk_row_check"]

    def test_must_fail_REQ_1158_one_viewport_walk_report_flagged_by_the_gate_entry(self):
        one = {"t": "2026-12-15T10:10Z", "kind": "walk_report", "id": "fixttfucw03b", "viewports": ["1440x900"]}
        self.assertIn("fixttfucw03b: walked at 1440x900, owes 1280x800", self.events_gate([one]))
        both = dict(one, viewports=["1440x900", "1280x800"])
        self.assertFalse([l for l in self.events_gate([both]) if "owes" in l])

    def test_must_fail_REQ_1160_waiting_walk_never_resumed_flagged_by_the_gate_entry(self):
        waiting = {"t": "2026-12-15T10:10Z", "kind": "walk_waiting", "id": "walk634m"}
        self.assertIn("walk634m: waiting at 2026-12-15T10:10Z, no resume within 10 min", self.events_gate([waiting], {"waiting_walk_stalled": 10}))
        resumed = [waiting, {"t": "2026-12-15T10:15Z", "kind": "walk_resume", "id": "walk634m"}]
        self.assertFalse([l for l in self.events_gate(resumed, {"waiting_walk_stalled": 10}) if "no resume" in l])

    def test_must_fail_REQ_1206_relay_not_walked_flagged_by_the_gate_entry(self):
        flagged = self.ledger_gate("| REQ-1206 | 2026-12-15 | Relay walkf585 WAITING install (REQ-585/620 not walked) | BUILDING | In Progress |\n")
        self.assertIn("REQ-1206: walk-waiting-past-age", flagged)
        self.assertIn("REQ-1206: walk-rows-not-walked", flagged)
        self.assertEqual(self.ledger_gate("| REQ-1206 | 2026-12-20 | Relay install (REQ-585/620 walked) | BUILDING | In Progress |\n"), [])


if __name__ == "__main__":
    unittest.main()
