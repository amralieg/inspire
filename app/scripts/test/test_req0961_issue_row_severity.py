import os, pathlib, subprocess, sys, tempfile, unittest
sys.path.insert(0, os.path.dirname(os.path.dirname(os.path.abspath(__file__))))
import conduct_check as C
import ledger_conduct_check as L

LEDGER = pathlib.Path(__file__).resolve().parents[2] / "docs" / "requirements" / "ledger.md"
TEXT = LEDGER.read_text(encoding="utf-8")


def gate_for(text):
    with tempfile.TemporaryDirectory() as d:
        pathlib.Path(d, "ledger.md").write_text(text, encoding="utf-8")
        return C.gates(pathlib.Path(d))["ledger_conduct_check"]


def swap(req, old, new):
    return "\n".join(l.replace(old, new) if l.startswith(f"| {req} |") else l for l in TEXT.splitlines())


class IssueRowSeverity(unittest.TestCase):
    def test_req0961_real_ledger_passes_the_severity_check(self):
        self.assertEqual([v for v in gate_for(TEXT) if "issue_without_valid_severity" in v], [])

    def test_req0961_the_missed_grant_issue_row_is_an_issue_with_a_severity(self):
        cells = [c.strip() for c in next(l for l in TEXT.splitlines() if l.startswith("| REQ-0961 |")).strip().strip("|").split("|")]
        self.assertEqual(cells[-2], "issue")
        self.assertIn(cells[-1], L.SEVERITIES)
        self.assertIn("missed-grant", " ".join(cells))

    def test_req0961_an_invalid_severity_fails_the_ledger_gate(self):
        sev = next(r for r in L.rows(TEXT) if r[0] == "REQ-0961")[-1]
        found = gate_for(swap("REQ-0961", f"| issue | {sev} |", "| issue | Urgent |"))
        self.assertEqual([v for v in found if "REQ-0961" in v], ["issue_without_valid_severity: REQ-0961: issue row has severity 'Urgent'"])

    def test_req0961_a_missing_severity_fails_the_ledger_gate(self):
        sev = next(r for r in L.rows(TEXT) if r[0] == "REQ-0961")[-1]
        found = gate_for(swap("REQ-0961", f"| issue | {sev} |", "| issue |  |"))
        self.assertEqual([v for v in found if "REQ-0961" in v], ["issue_without_valid_severity: REQ-0961: issue row has severity ''"])

    def test_req0961_the_ledger_gate_leaves_ledger_publish_unloaded(self):
        code = "import sys, pathlib, tempfile; import conduct_check as C; d = tempfile.mkdtemp(); pathlib.Path(d, 'ledger.md').write_text(sys.stdin.read()); C.gates(pathlib.Path(d)); print('ledger_publish' in sys.modules)"
        out = subprocess.run([sys.executable, "-c", code], input=TEXT, cwd=os.path.dirname(os.path.dirname(os.path.abspath(__file__))), capture_output=True, text=True)
        self.assertEqual(out.stdout.strip(), "False", out.stderr)


if __name__ == "__main__":
    unittest.main()
