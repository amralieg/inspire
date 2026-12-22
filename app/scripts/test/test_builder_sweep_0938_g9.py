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
    def test_due_posts_posted_on_time_or_overdue(self):
        out = run({"builders": [], "now": "2026-12-14T11:20Z", "posts": [
            {"req": "REQ-608", "due": "2026-12-14T11:15Z", "posted_at": "2026-12-14T11:02Z"},
            {"req": "REQ-800", "due": "2026-12-14T11:30Z"},
            {"req": "REQ-900", "due": "2026-12-14T11:15Z"}]))
        self.assertIn("REQ-608 posted 2026-12-14T11:02Z", out)
        self.assertIn("REQ-800 due 2026-12-14T11:30Z: on time", out)
        self.assertIn("REQ-900 due 2026-12-14T11:15Z: OVERDUE", out)


if __name__ == "__main__":
    unittest.main()
