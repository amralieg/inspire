import os, sys, unittest

SCRIPTS = os.path.join(os.path.dirname(os.path.dirname(os.path.dirname(os.path.abspath(__file__)))), "scripts")
sys.path.insert(0, SCRIPTS)
sys.path.insert(0, os.path.join(SCRIPTS, "test"))
from test_c171_o01_relay_rows import T as RelayRows  # noqa: E402


class T(RelayRows):
    pass


if __name__ == "__main__":
    unittest.main()
