import json, os, sys, tempfile, unittest, pathlib
sys.path.insert(0, os.path.dirname(os.path.dirname(os.path.abspath(__file__))))
import conduct_check


class T(unittest.TestCase):
    def folder(self, ledger, beat, report=""):
        d = pathlib.Path(tempfile.mkdtemp())
        (d / "ledger.md").write_text(ledger)
        (d / "beat.txt").write_text(beat)
        (d / "walk_report.md").write_text(report)
        return d

    def test_req_1224_beat_citing_an_id_with_no_ledger_row_fails_the_gate(self):
        d = self.folder("| REQ-C65-001 | d | t | OPEN | e | f | g | h |\n", "walked REQ-C65-005 and REQ-C65-001")
        self.assertEqual([v for v in conduct_check.gates(d)["coord_conduct_check"] if "REQ-1224" in v],
                         ["REQ-1224 REQ-C65-005 is referenced but has no row text in the ledger"])

    def test_req_1224_walk_report_citation_with_a_row_passes(self):
        d = self.folder("| REQ-C65-005 | d | t | OPEN | e | f | g | h |\n", "", "REQ-C65-005 R01 PASS")
        self.assertEqual([v for v in conduct_check.gates(d)["coord_conduct_check"] if "REQ-1224" in v], [])


if __name__ == "__main__":
    unittest.main()
