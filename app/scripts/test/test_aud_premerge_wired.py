import os, subprocess, tempfile, unittest
from pathlib import Path

SCRIPTS = Path(__file__).resolve().parent.parent
PREMERGE = (SCRIPTS / "premerge-check.sh").read_text()


class AudChecksWired(unittest.TestCase):
    def test_premerge_runs_deck_and_legal_checks(self):
        self.assertIn('scripts/deck_check.py "$DECK_PPTX"', PREMERGE)
        self.assertIn('scripts/legal_doc_check.py "$LEGAL_DOC"', PREMERGE)

    def test_wired_legal_line_rejects_a_bad_document(self):
        line = next(l for l in PREMERGE.splitlines() if "legal_doc_check.py" in l)
        with tempfile.TemporaryDirectory() as t:
            doc = Path(t, "d.txt")
            doc.write_text("nothing relevant")
            script = "set -e\ncd %s\nLEGAL_DOC=%s\n%s\n" % (SCRIPTS.parent, doc, line)
            r = subprocess.run(["bash", "-c", script], capture_output=True, text=True)
            self.assertNotEqual(r.returncode, 0)
            self.assertIn("LEGAL: missing", r.stdout)

    def test_premerge_runs_both_generated_notebook_pin_checks(self):
        self.assertIn("python3 app_shell/embed.py check", PREMERGE)
        self.assertIn("python3 gen_notebooks.py check", PREMERGE)

    def test_wired_pin_check_line_fails_on_a_stale_pin(self):
        line = next(l for l in PREMERGE.splitlines() if "embed.py check" in l)
        with tempfile.TemporaryDirectory() as t:
            work = Path(t, "app")
            subprocess.run(["cp", "-r", str(SCRIPTS.parent / "agent"), str(work.parent / "agent")], check=True)
            lib = work.parent / "agent" / "agent" / "inspire_lib.py"
            lib.write_text(lib.read_text() + "\n# drift\n")
            script = "set -e\ncd %s\n%s\n" % (work.parent, line)
            r = subprocess.run(["bash", "-c", script], capture_output=True, text=True)
            self.assertNotEqual(r.returncode, 0)

    def test_failing_green_gate_runs_last_so_every_other_check_still_runs(self):
        with tempfile.TemporaryDirectory() as t:
            root = Path(t)
            (root / "app/scripts").mkdir(parents=True)
            (root / "app/scripts/test").mkdir()
            (root / "app/agent/agent").mkdir(parents=True)
            (root / "app/scripts/premerge-check.sh").write_text(PREMERGE)
            (root / "bin").mkdir()
            log = root / "calls.log"
            for name in ("python3", "node"):
                stub = root / "bin" / name
                stub.write_text('#!/usr/bin/env bash\necho "$0 $*" >> %s\ncase "$*" in *dev_green_gate.py*) exit 1;; esac\n' % log)
                stub.chmod(0o755)
            env = {k: v for k, v in os.environ.items() if k not in ("DEV_GREEN_RESULTS", "CONDUCT_STATE")}
            env["PATH"] = "%s:%s" % (root / "bin", env["PATH"])
            r = subprocess.run(["bash", str(root / "app/scripts/premerge-check.sh")], capture_output=True, text=True, env=env)
            calls = log.read_text().splitlines()
            self.assertEqual(r.returncode, 1)
            self.assertTrue(any("merge_decided_tests_guard.py" in c for c in calls))
            self.assertTrue(any("embed.py check" in c for c in calls))
            self.assertTrue(any("gen_notebooks.py check" in c for c in calls))
            self.assertIn("dev_green_gate.py --require-shards", calls[-1])


if __name__ == "__main__":
    unittest.main()
