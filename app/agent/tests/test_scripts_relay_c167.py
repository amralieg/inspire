import os
import unittest

SCRIPT_TESTS = os.path.join(os.path.dirname(__file__), "..", "..", "scripts", "test")
FILES = ("test_builder_relay_1323.py", "test_builder_relay_1327.py", "test_builder_relay_1328.py", "test_builder_relay_1329.py", "test_builder_relay_1330.py", "test_coord_conduct_check.py")


def test_relay_and_conduct_script_tests_pass():
    suite = unittest.TestSuite()
    for name in FILES:
        suite.addTests(unittest.defaultTestLoader.discover(SCRIPT_TESTS, pattern=name, top_level_dir=SCRIPT_TESTS))
    result = unittest.TextTestRunner(verbosity=0).run(suite)
    assert result.testsRun >= 9 and result.wasSuccessful()
