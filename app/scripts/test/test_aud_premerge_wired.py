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


if __name__ == "__main__":
    unittest.main()
