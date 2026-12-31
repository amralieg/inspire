import os
import unittest

SCRIPT_TESTS = os.path.join(os.path.dirname(__file__), "..", "..", "scripts", "test")
FILES = ("test_coord_conduct_check.py", "test_conduct_check.py", "test_builder_relay_1313.py")


def test_relay_and_conduct_script_tests_pass():
    suite = unittest.TestSuite()
    for name in FILES:
        suite.addTests(unittest.defaultTestLoader.discover(SCRIPT_TESTS, pattern=name, top_level_dir=SCRIPT_TESTS))
    result = unittest.TextTestRunner(verbosity=0).run(suite)
    assert result.testsRun >= 30 and result.wasSuccessful()


def test_every_collected_script_test_runs_and_none_is_skipped():
    suite = unittest.TestSuite()
    for name in FILES:
        found = unittest.defaultTestLoader.discover(SCRIPT_TESTS, pattern=name, top_level_dir=SCRIPT_TESTS)
        assert found.countTestCases() > 0, name
        suite.addTests(found)
    result = unittest.TextTestRunner(verbosity=0).run(suite)
    assert result.testsRun == suite.countTestCases() and not result.skipped and result.wasSuccessful()
