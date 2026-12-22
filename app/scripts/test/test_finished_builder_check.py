import os, sys, unittest
sys.path.insert(0, os.path.dirname(os.path.dirname(os.path.abspath(__file__))))
import finished_builder_check


class T(unittest.TestCase):
    def test_flags(self):
        self.assertEqual(finished_builder_check.unclosed([{'id':'b1','state':'DONE'}]), ["b1: DONE but still open, close it"])

    def test_keeps(self):
        self.assertEqual(finished_builder_check.unclosed([{'id':'b1','state':'DONE','closed':True},{'id':'b2','state':'RUNNING'}]), [])

    def test_main_exit(self):
        import json, tempfile
        with tempfile.NamedTemporaryFile("w", suffix=".json", delete=False) as f:
            json.dump({'builders':[{'id':'b1','state':'WAITING'}]}, f)
        self.assertEqual(finished_builder_check.main(["x", f.name]), 1)
        os.unlink(f.name)


if __name__ == "__main__":
    unittest.main()
