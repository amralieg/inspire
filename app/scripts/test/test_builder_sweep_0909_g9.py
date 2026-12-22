import io, json, os, sys, tempfile, time, unittest
from contextlib import redirect_stdout
sys.path.insert(0, os.path.dirname(os.path.dirname(os.path.abspath(__file__))))
import builder_sweep as sweep


def run(data):
    with tempfile.NamedTemporaryFile("w", suffix=".json", delete=False) as f:
        json.dump(data, f)
    out = io.StringIO()
    with redirect_stdout(out):
        sweep.main([f.name])
    os.unlink(f.name)
    return out.getvalue()


class T(unittest.TestCase):
    def test_ack_completes_handover(self):
        h = {"compactions": 5, "rolled": True, "received": True, "go_sent": True, "old_cron_deleted": True}
        self.assertIn("handover: wait for GO ACK", run({"builders": [], "handover": h}))
        self.assertIn("handover: handover complete", run({"builders": [], "handover": {**h, "ack": True}}))


if __name__ == "__main__":
    unittest.main()
