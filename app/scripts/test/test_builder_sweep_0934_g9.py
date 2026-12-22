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
    def test_beat_must_name_run_due_status_sha_builders(self):
        full = {"run_id": "R7", "due": "11:30Z", "status_608": "PASS", "sha": "abc1234", "builders": ["b1", "b2"]}
        self.assertIn("beat: complete, builders b1, b2", run({"builders": [], "beat": full}))
        self.assertIn("beat: missing sha, builders", run({"builders": [], "beat": {**full, "sha": "", "builders": []}}))


if __name__ == "__main__":
    unittest.main()
