import os, sys, tempfile, unittest
sys.path.insert(0, os.path.dirname(os.path.dirname(os.path.abspath(__file__))))
from redact_owner_check import cell_offenders, scan


class RedactOwnerCheck(unittest.TestCase):
    def test_d_redact_value_name_only_inside_the_owner(self):
        nb = {"cells": [{"source": ["x = INSPIRE_REDACTED_VALUE"]}, {"source": ["INSPIRE_REDACTED_VALUE = 'a'\ninspire_is_redacted = 1"]}]}
        self.assertEqual(cell_offenders(nb), [0])
        with tempfile.TemporaryDirectory() as d:
            open(os.path.join(d, "inspire_lib.py"), "w").write("INSPIRE_REDACTED_VALUE = 'a'")
            open(os.path.join(d, "consumer.py"), "w").write("print(INSPIRE_REDACTED_VALUE)")
            self.assertEqual(scan(d), [os.path.join(d, "consumer.py")])


if __name__ == "__main__":
    unittest.main()
