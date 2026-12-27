import os
import re
import sys

APP = os.path.dirname(os.path.dirname(os.path.dirname(os.path.abspath(__file__))))
sys.path.insert(0, os.path.join(APP, "scripts"))
import builder_sweep as B
import conduct_check as C

NOW = 10_000


def test_must_fail_c171_u06_untagged_builders_are_not_feature_builders():
    untagged = [{"id": i, "state": "running", "started": 0, "last_push": NOW} for i in "abcd"]
    assert B.below_feature_floor(untagged, NOW) == 4
    assert B.below_floor(untagged, NOW, 6) == 2


def test_must_fail_c171_b15r4_ttfuc_baseline_has_one_definition():
    lib = open(os.path.join(APP, "agent", "agent", "inspire_lib.py"), encoding="utf-8").read()
    src = open(os.path.join(APP, "scripts", "conduct_check.py"), encoding="utf-8").read()
    base = int(re.search(r"^TTFUC_BASELINE_SECONDS = (\d+)", lib, re.M).group(1))
    assert C.TTFUC_BASELINE_S == base
    assert not re.search(r"^TTFUC_BASELINE_S = \d+", src, re.M)


def test_must_fail_c170_b19_conduct_check_test_has_no_inline_imports():
    t = open(os.path.join(APP, "scripts", "test", "test_conduct_check.py"), encoding="utf-8").read()
    assert not re.search(r"^\s+import ", t, re.M)
