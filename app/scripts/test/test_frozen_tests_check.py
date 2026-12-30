import os, subprocess, sys, tempfile, unittest
S = os.path.join(os.path.dirname(__file__), "..", "frozen_tests_check.py")
PY = "app/agent/tests/test_x.py"
JS = "app/frontend/test/x.test.mjs"
PY_BODY = "import pytest\n\ndef test_a():\n    assert 1 == pytest.approx(1, rel=0.01)\n"
JS_BODY = "import test from 'node:test';\ntest('a', { timeout: 5000 }, () => {});\n"


def run(root, *a):
    return subprocess.run([sys.executable, S, "--root", root, *a], capture_output=True, text=True)


class FrozenTestsCheck(unittest.TestCase):
    def setUp(self):
        self.d = tempfile.mkdtemp()
        for rel, body in ((PY, PY_BODY), (JS, JS_BODY)):
            os.makedirs(os.path.join(self.d, os.path.dirname(rel)), exist_ok=True)
            open(os.path.join(self.d, rel), "w").write(body)
        os.makedirs(os.path.join(self.d, "app/tests/acceptance"))
        self.assertEqual(run(self.d, "--freeze", PY, JS).returncode, 0)

    def edit(self, rel, old, new):
        p = os.path.join(self.d, rel)
        text = open(p).read().replace(old, new)
        open(p, "w").write(text)

    def test_must_keep_unchanged_frozen_tests_pass(self):
        r = run(self.d)
        self.assertEqual(r.returncode, 0, r.stdout)

    def test_must_fail_changed_hash(self):
        self.edit(PY, "1 ==", "1  ==")
        r = run(self.d)
        self.assertEqual(r.returncode, 1)
        self.assertIn("hash changed", r.stdout)

    def test_must_fail_missing_file(self):
        os.remove(os.path.join(self.d, JS))
        self.assertIn("missing", run(self.d).stdout)

    def test_must_fail_skip_xfail_only_even_when_rehashed(self):
        for rel, old, new in ((PY, "def test_a", "@pytest.mark.skip\ndef test_a"), (PY, "def test_a", "@pytest.mark.xfail\ndef test_a"), (JS, "test('a'", "test.only('a'"), (JS, "{ timeout", "{ skip: 'x', timeout")):
            self.setUp()
            self.edit(rel, old, new)
            self.rehash(rel)
            r = run(self.d)
            self.assertEqual(r.returncode, 1, (new, r.stdout))
            self.assertIn("gained a skip", r.stdout)

    def test_must_fail_raised_timeout_or_tolerance_even_when_rehashed(self):
        for rel, old, new, word in ((JS, "5000", "50000", "timeout raised"), (PY, "rel=0.01", "rel=0.5", "tolerance raised")):
            self.setUp()
            self.edit(rel, old, new)
            self.rehash(rel)
            r = run(self.d)
            self.assertEqual(r.returncode, 1, r.stdout)
            self.assertIn(word, r.stdout)

    def test_repo_frozen_tests_unchanged(self):
        sys.path.insert(0, os.path.dirname(S))
        import frozen_tests_check
        self.assertEqual(frozen_tests_check.main([]), 0)

    def rehash(self, rel):
        import hashlib
        f = os.path.join(self.d, "app/tests/acceptance/FROZEN.sha256")
        h = hashlib.sha256(open(os.path.join(self.d, rel), "rb").read()).hexdigest()
        lines = [f"{h}  {rel}" if l.endswith("  " + rel) and not l.startswith("#") else l for l in open(f).read().splitlines()]
        open(f, "w").write("\n".join(lines) + "\n")


if __name__ == "__main__":
    unittest.main()
