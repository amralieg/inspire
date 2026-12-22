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
    def test_run_post_has_id_state_due(self):
        self.assertIn("run post: R7 RUNNING due 11:30Z", run({"builders": [], "run_post": {"run_id": "R7", "state": "RUNNING", "due": "11:30Z"}}))
        self.assertIn("run post: missing due", run({"builders": [], "run_post": {"run_id": "R7", "state": "RUNNING"}}))


if __name__ == "__main__":
    unittest.main()
