import os, sys, unittest
sys.path.insert(0, os.path.dirname(os.path.dirname(os.path.abspath(__file__))))
from runtime_install_check import offenders


def nb(*srcs):
    return {"cells": [{"cell_type": "code", "source": [s]} for s in srcs]}


class RuntimeInstallCheck(unittest.TestCase):
    def test_req_1480_planted_install_caught_clean_notebook_passes(self):
        self.assertEqual(offenders(nb("x = 1", "%pip install foo")), [1])
        self.assertEqual(offenders(nb("import os\nprint('pip')", "y = 2")), [])
        md = {"cells": [{"cell_type": "markdown", "source": ["pip install foo"]}]}
        self.assertEqual(offenders(md), [])


if __name__ == "__main__":
    unittest.main()
