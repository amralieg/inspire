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
    def test_received_then_go_then_cron_deleted(self):
        base = {"compactions": 5, "rolled": True}
        step = lambda **k: run({"builders": [], "handover": {**base, **k}})
        self.assertIn("handover: wait for RECEIVED", step())
        self.assertIn("handover: send GO", step(received=True))
        self.assertIn("handover: delete old cron", step(received=True, go_sent=True))
        self.assertIn("handover: wait for GO ACK", step(received=True, go_sent=True, old_cron_deleted=True))


if __name__ == "__main__":
    unittest.main()
