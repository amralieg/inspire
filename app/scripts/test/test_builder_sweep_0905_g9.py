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
    def test_young_launch_is_live_old_one_is_stalled(self):
        now = time.time()
        out = run([{"id": "young", "state": "run", "last_push": 0, "started": now - 180},
                   {"id": "old", "state": "run", "last_push": 0, "started": now - 3000}])
        self.assertIn("young: LIVE", out)
        self.assertIn("old: STALLED", out)


if __name__ == "__main__":
    unittest.main()
