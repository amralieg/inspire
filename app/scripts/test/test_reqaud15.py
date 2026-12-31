import os, sys, tempfile, unittest
sys.path.insert(0, os.path.dirname(os.path.dirname(os.path.abspath(__file__))))
import legal_doc_check as L

GOOD = ("The AI runs only inside the Databricks perimeter. The licence covers initially 20 clients. "
        "Defects are tracked as repo issues at github.com/databricks-industry-solutions/inspire-ai.")


class ReqAud15(unittest.TestCase):
    def test_a_conforming_document_passes(self):
        self.assertEqual(L.problems(GOOD, ["Rivalco"]), [])

    def test_each_missing_clause_is_flagged(self):
        self.assertEqual(len(L.problems("Nothing here.")), 4)

    def test_a_customer_list_a_data_metadata_split_and_a_competitor_are_flagged(self):
        bad = GOOD + " See the customer list. Data vs metadata rules differ. Rivalco is slower."
        self.assertEqual(L.problems(bad, ["Rivalco"]), ["contains a customer list", "contains a data versus metadata distinction", "names competitor Rivalco"])

    def test_main_reports_through_the_exit_code(self):
        with tempfile.TemporaryDirectory() as t:
            p = os.path.join(t, "d.txt")
            open(p, "w").write("Nothing here.")
            self.assertEqual(L.main([p]), 1)
            open(p, "w").write(GOOD)
            self.assertEqual(L.main([p]), 0)
