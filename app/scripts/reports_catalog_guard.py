#!/usr/bin/env python3
import importlib.util
import pathlib
import subprocess
import sys

HERE = pathlib.Path(__file__).resolve().parent
_spec = importlib.util.spec_from_file_location("ledger_publish_reports_guard", HERE / "ledger_publish.py")
lp = importlib.util.module_from_spec(_spec)
_spec.loader.exec_module(lp)


def violations(root):
    names = subprocess.run(["git", "ls-files", "reports/"], cwd=root, capture_output=True, text=True, check=True).stdout.splitlines()
    return [f"{n}:{num} ({kind})" for n in names if n
            for num, kind in lp.find_catalog_literals((pathlib.Path(root) / n).read_text(encoding="utf-8", errors="replace"))]


if __name__ == "__main__":
    found = violations(sys.argv[1] if len(sys.argv) > 1 else ".")
    print("\n".join(found))
    sys.exit(1 if found else 0)
