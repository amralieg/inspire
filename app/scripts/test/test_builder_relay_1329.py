import os, sys, unittest
from unittest import mock
sys.path.insert(0, os.path.dirname(os.path.dirname(os.path.abspath(__file__))))
import builder_sweep as sweep

class T(unittest.TestCase):
    def test_req_1329_every_blocked_or_waiting_builder_is_relayed_once(self):
        rows = [{"id": "walk574i", "state": "WAITING"}, {"id": "b", "state": "DONE"}, {"id": "c", "state": "BLOCKED"}]
        self.assertEqual(sweep.relay_all(rows, 0, "c87"), ["relay to c87: walk574i WAITING", "relay to c87: c BLOCKED"])

    def test_req_1329_report_relays_through_relay_all(self):
        rows = [{"id": "walk574i", "state": "WAITING"}, {"id": "b", "state": "DONE"}, {"id": "c", "state": "BLOCKED"}]
        out = sweep.report({"builders": rows, "relay_to": "c87"}, 0)
        self.assertEqual([m for m in out if m.startswith("relay to")], ["relay to c87: walk574i WAITING", "relay to c87: c BLOCKED"])
        with mock.patch.object(sweep, "relay_all", return_value=["relay sentinel"]) as m:
            out = sweep.report({"builders": rows, "relay_to": "c87"}, 0)
        m.assert_called_once_with(rows, 0, "c87")
        self.assertIn("relay sentinel", out)


if __name__ == "__main__":
    unittest.main()
