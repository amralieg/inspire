"""REQ-317: the full Python suite is green on a clean runner. 45 failures + 3 errors came from tests that import a third-party module at the top of the
file while the environment lacked it (numpy, sqlglot). Every such import in agent/tests must be installed by the serverless runner (PIP_DEPS) or
named in agent/requirements.txt, or the runtime's own (pyspark, pandas, numpy, yaml, sklearn, scipy ship with the serverless image and are named there)."""
import ast
import pathlib
import re
import subprocess
import sys

APP = pathlib.Path(__file__).resolve().parents[2]
sys.path.insert(0, str(APP / "scripts"))
from serverless_ci_runner import PIP_DEPS  # noqa: E402

DIST = {"yaml": "pyyaml", "sklearn": "scikit-learn", "pptx": "python-pptx", "databricks": "databricks-sdk"}
IN_IMAGE = {"numpy"}  # a pandas / scikit-learn requirement, so named in requirements.txt through them


def _names(lines):
    return {re.split(r"[<>=\[;\s]", ln.strip(), 1)[0].lower().replace("_", "-") for ln in lines if ln.strip() and not ln.lstrip().startswith("#")}


def _local():
    """Every module the repo itself ships: the stem of each tracked .py file and each directory that holds one."""
    files = subprocess.run(["git", "-C", str(APP), "ls-files", "--", "*.py"], capture_output=True, text=True, check=True).stdout.split()
    return {pathlib.PurePosixPath(f).stem for f in files} | {part for f in files for part in pathlib.PurePosixPath(f).parts[:-1]}


def top_level_third_party(tests):
    std, local, found = set(sys.stdlib_module_names), _local(), {}
    for path in tests.rglob("*.py"):
        try:
            tree = ast.parse(path.read_text(errors="replace"))
        except SyntaxError:
            continue
        for node in tree.body:  # module level only: an import inside try / a function is guarded by its own skip
            mods = [a.name.split(".")[0] for a in node.names] if isinstance(node, ast.Import) else [node.module.split(".")[0]] if isinstance(node, ast.ImportFrom) and node.level == 0 and node.module else []
            for m in mods:
                if m not in std and m not in local:
                    found.setdefault(m, []).append(str(path.relative_to(APP)))
    return found


def test_req317_every_top_level_third_party_import_of_the_suite_is_installed_on_the_runner():
    provided = _names(PIP_DEPS) | _names((APP / "agent" / "requirements.txt").read_text().splitlines()) | IN_IMAGE | {"pytest"}
    missing = {m: files[:2] for m, files in top_level_third_party(APP / "agent" / "tests").items()
               if DIST.get(m, m).lower().replace("_", "-") not in provided}
    assert not missing, f"tests import modules no runner dependency list names: {missing}"


def test_req317_the_scan_sees_the_modules_that_broke_the_suite():
    seen = top_level_third_party(APP / "agent" / "tests")
    assert "sqlglot" in seen and "numpy" in seen, sorted(seen)
