import importlib.util
import os

SCRIPTS = os.path.join(os.path.dirname(os.path.dirname(os.path.dirname(os.path.abspath(__file__)))), "scripts")


def test_the_node_runner_gives_ui_tests_more_than_120_s():
    spec = importlib.util.spec_from_file_location("serverless_ci_runner", os.path.join(SCRIPTS, "serverless_ci_runner.py"))
    mod = importlib.util.module_from_spec(spec)
    spec.loader.exec_module(mod)
    assert mod.NODE_TEST_TIMEOUT_MS > 120000
    assert '"--test-timeout=%d" % NODE_TEST_TIMEOUT_MS' in open(os.path.join(SCRIPTS, "serverless_ci_runner.py")).read()
