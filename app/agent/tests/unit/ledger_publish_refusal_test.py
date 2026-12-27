import os, subprocess, sys, tempfile, unittest

SCRIPT = os.path.join(os.path.dirname(os.path.abspath(__file__)), "..", "..", "..", "scripts", "ledger_publish.py")


def run(env_extra):
    env = {k: v for k, v in os.environ.items() if k != "INSPIRE_LEDGER_PRIVATE_NAMES"}
    env.update(env_extra)
    with tempfile.TemporaryDirectory() as d:
        led, scope = os.path.join(d, "l.md"), os.path.join(d, "s.txt")
        open(led, "w").write("x\n")
        open(scope, "w").write("x\n")
        return subprocess.run([sys.executable, SCRIPT, "--ledger", led, "--scope", scope, "--out", os.path.join(d, "o.md")],
                              env=env, capture_output=True, text=True)


class LedgerPublishRefusal(unittest.TestCase):
    # D-LEAK-1: publishing without the private names file must stop before any customer name reaches the public ledger.
    def test_refuses_without_private_names(self):
        r = run({})
        self.assertEqual(r.returncode, 2)
        self.assertIn("INSPIRE_LEDGER_PRIVATE_NAMES", r.stderr)

    def test_names_file_lets_it_past_the_gate(self):
        with tempfile.NamedTemporaryFile("w", suffix=".txt", delete=False) as f:
            f.write("zzprivate\n")
        try:
            self.assertNotIn("set INSPIRE_LEDGER_PRIVATE_NAMES", run({"INSPIRE_LEDGER_PRIVATE_NAMES": f.name}).stderr)
        finally:
            os.unlink(f.name)


if __name__ == "__main__":
    unittest.main()
