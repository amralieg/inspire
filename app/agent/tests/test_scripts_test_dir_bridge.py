import os
import subprocess
import sys
import warnings
import xml.etree.ElementTree as ET

TESTS = os.path.join(os.path.dirname(os.path.dirname(os.path.dirname(os.path.abspath(__file__)))), "scripts", "test")
DECIDED = "test_conduct_gates.test_must_keep_an_empty_state_folder_passes"


def test_must_keep_every_scripts_test_green_in_the_py_suite(tmp_path):
    junit = tmp_path / "scripts.xml"
    env = {k: v for k, v in os.environ.items() if not k.startswith("PYTEST_")}
    collected = subprocess.run([sys.executable, "-m", "pytest", "-p", "no:cacheprovider", "--collect-only", "-q", TESTS], capture_output=True, text=True, env=env)
    want = sum(1 for l in collected.stdout.splitlines() if "::" in l)
    r = subprocess.run([sys.executable, "-m", "pytest", "-p", "no:cacheprovider", "-q", "--junitxml=" + str(junit), TESTS], capture_output=True, text=True, env=env)
    cases = list(ET.parse(junit).getroot().iter("testcase"))
    bad = [c.get("classname") + "." + c.get("name") for c in cases if len(c)]
    ran = {c.get("classname").rsplit(".", 1)[-1] + "." + c.get("name") for c in cases if not len(c)}
    warnings.warn(f"app/scripts/test under pytest: {len(cases) - len(bad)} of {want} passed")
    assert r.returncode == 0 and not bad, r.stdout[-3000:]
    assert want > 0 and len(cases) == want, (want, len(cases))
    assert DECIDED in ran
