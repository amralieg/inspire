import os
import re

ROOT = os.path.dirname(os.path.dirname(os.path.abspath(__file__)))
SELF = os.path.abspath(__file__)
HIDDEN_MASTER = re.compile("PYSPARK" + "_SUBMIT_ARGS|--" + "master|PYSPARK" + "_MASTER|SPARK" + "_MASTER|(?<![\w.])local" + r"\[[0-9*]")


def test_no_python_site_hides_a_local_spark_master():
    hits = []
    for base, dirs, files in os.walk(ROOT):
        dirs[:] = [d for d in dirs if d not in ("node_modules", "__pycache__", ".git")]
        for name in files:
            path = os.path.join(base, name)
            if name.endswith(".py") and os.path.abspath(path) != SELF:
                with open(path, encoding="utf-8", errors="replace") as fh:
                    hits += [f"{os.path.relpath(path, ROOT)}:{n}" for n, line in enumerate(fh, 1) if HIDDEN_MASTER.search(line)]
    assert not hits, hits
