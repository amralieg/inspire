import os
import unittest

SCRIPT_TESTS = os.path.join(os.path.dirname(__file__), "..", "..", "scripts", "test")
FILES = ("test_coord_state_producer.py", "test_coord_conduct_check.py", "test_conduct_check.py", "test_builder_relay_1323.py", "test_builder_relay_1327.py", "test_builder_relay_1328.py", "test_builder_relay_1329.py")


def test_producer_relay_and_conduct_script_tests_pass():
    suite = unittest.TestSuite()
    for name in FILES:
        suite.addTests(unittest.defaultTestLoader.discover(SCRIPT_TESTS, pattern=name, top_level_dir=SCRIPT_TESTS))
    result = unittest.TextTestRunner(verbosity=0).run(suite)
    assert result.testsRun >= 40 and result.wasSuccessful()
