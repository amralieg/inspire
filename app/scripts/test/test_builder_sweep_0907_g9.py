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
    def test_five_compactions_force_rollover_then_wait_for_received(self):
        self.assertIn("handover: rollover", run({"builders": [], "handover": {"compactions": 5}}))
        self.assertNotIn("handover", run({"builders": [], "handover": {"compactions": 2}}))
        self.assertIn("handover: wait for RECEIVED", run({"builders": [], "handover": {"compactions": 5, "rolled": True}}))


if __name__ == "__main__":
    unittest.main()
