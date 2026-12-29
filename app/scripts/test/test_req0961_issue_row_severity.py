import os, sys, unittest
sys.path.insert(0, os.path.dirname(os.path.dirname(os.path.abspath(__file__))))
import ledger_issue_severity_check as chk

TEXT = chk.LEDGER.read_text(encoding="utf-8")


class IssueRowSeverity(unittest.TestCase):
    def test_req0961_the_installer_missed_grant_issue_row_exists_with_a_severity(self):
        self.assertEqual(chk.severity_failures(TEXT, ["REQ-0961"]), [])
        cells = chk.issue_rows(TEXT)["REQ-0961"]
        self.assertEqual(cells[-2], "issue")
        self.assertIn(cells[-1], chk.SEVERITIES)
        self.assertIn("missed-grant", cells[2])

    def test_req0961_a_missing_row_is_flagged(self):
        stripped = "\n".join(l for l in TEXT.splitlines() if not l.startswith("| REQ-0961 |"))
        self.assertEqual(chk.severity_failures(stripped, ["REQ-0961"]), ["REQ-0961: ledger row is missing"])

    def test_req0961_an_issue_row_without_a_valid_severity_is_flagged(self):
        lines = [l.replace("| issue | High |", "| issue | Urgent |") if l.startswith("| REQ-0961 |") else l for l in TEXT.splitlines()]
        found = chk.severity_failures("\n".join(lines), ["REQ-0961"])
        self.assertEqual(found, ["REQ-0961: issue row has severity 'Urgent'"])

    def test_req0961_a_non_issue_row_is_flagged(self):
        lines = [l.replace("| issue | High |", "| feature | High |") if l.startswith("| REQ-0961 |") else l for l in TEXT.splitlines()]
        self.assertIn("REQ-0961: row is not an issue row", chk.severity_failures("\n".join(lines), ["REQ-0961"]))


if __name__ == "__main__":
    unittest.main()
