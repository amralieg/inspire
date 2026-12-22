import pathlib
import subprocess
import sys
import tempfile
import unittest

SCRIPT = pathlib.Path(__file__).resolve().parent.parent / "selfwake_check.py"


def run(text, *args):
    with tempfile.NamedTemporaryFile("w", suffix=".txt", delete=False) as fh:
        fh.write(text)
    return subprocess.run([sys.executable, str(SCRIPT), fh.name, *args], capture_output=True, text=True)


def sweep(at="17:40Z", **kw):
    f = dict(scouts="1", model="haiku", done="", blocked="", stalled="", acted="", paused="no")
    f.update(kw)
    return f"sweep {at} " + " ".join(f"{k}={v}" for k, v in f.items()) + "\n"


class Selfwake(unittest.TestCase):
    def ok(self, text):
        r = run(text)
        self.assertEqual((r.returncode, r.stdout), (0, ""))

    def bad(self, text, needle):
        r = run(text)
        self.assertEqual(r.returncode, 1)
        self.assertIn(needle, r.stdout)

    def test_one_scout(self):
        self.ok(sweep())
        self.bad(sweep(scouts="2"), "needs exactly one")
        self.bad(sweep(scouts="0"), "needs exactly one")

    def test_act_on_done(self):
        self.ok(sweep(done="a", acted="a"))
        self.bad(sweep(done="a,b", acted="a"), "DONE builder b not acted on")

    def test_act_on_blocked(self):
        self.ok(sweep(blocked="c", acted="c"))
        self.bad(sweep(blocked="c", acted=""), "BLOCKED builder c not acted on")

    def test_act_on_stall(self):
        self.ok(sweep(stalled="d", acted="d"))
        self.bad(sweep(stalled="d", acted="a"), "stalled builder d not acted on")

    def test_never_pause(self):
        self.bad(sweep(paused="yes"), "paused or stopped work")

    def test_ten_minute_cadence(self):
        self.ok(sweep("17:40Z") + sweep("17:50Z"))
        self.bad(sweep("17:40Z") + sweep("18:00Z"), "20 min since the previous sweep")

    def test_haiku_scout(self):
        self.bad(sweep(model="opus"), "needs haiku")

    def test_latest_sweep_fresh(self):
        self.assertEqual(run(sweep("17:40Z"), "--now", "17:48Z").returncode, 0)
        r = run(sweep("17:40Z"), "--now", "18:05Z")
        self.assertEqual(r.returncode, 1)
        self.assertIn("latest sweep is over 10 min", r.stdout)


if __name__ == "__main__":
    unittest.main()
