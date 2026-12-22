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
    def test_each_builder_line_names_req_and_kind(self):
        now = time.time()
        out = run([{"id": "b1", "state": "run", "last_push": now, "req": "REQ-5", "kind": "issue"},
                   {"id": "b2", "state": "run", "last_push": now, "req": "REQ-6", "kind": "feature"}])
        self.assertIn("b1 [REQ-5 issue]: LIVE", out)
        self.assertIn("b2 [REQ-6 feature]: LIVE", out)


if __name__ == "__main__":
    unittest.main()
