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
    def test_running_count_against_six(self):
        now = time.time()
        live = lambda n: [{"id": f"b{i}", "state": "run", "last_push": now} for i in range(n)]
        self.assertIn("running 6/6", run({"builders": live(6)}))
        self.assertIn("running 4/6, missing 2", run({"builders": live(4)}))


if __name__ == "__main__":
    unittest.main()
