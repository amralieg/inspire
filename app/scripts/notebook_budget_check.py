import argparse
import subprocess
import sys

NOTEBOOK = "app/agent/agent/dbx_inspire_ai_agent.ipynb"
GROWTH_BUDGET = 100_000


def violations(base_size, new_size, budget=GROWTH_BUDGET):
    grew = new_size - base_size
    if grew > budget:
        return [f"notebook grew {grew} bytes, over the {budget} byte budget"]
    return []


def size_at(repo, rev):
    out = subprocess.run(["git", "-C", repo, "cat-file", "-s", f"{rev}:{NOTEBOOK}"], capture_output=True, text=True)
    return int(out.stdout) if out.returncode == 0 else 0


def main(argv=None):
    p = argparse.ArgumentParser()
    p.add_argument("--repo", default=".")
    p.add_argument("--base", default="HEAD^1")
    p.add_argument("--rev", default="HEAD")
    a = p.parse_args(argv)
    found = violations(size_at(a.repo, a.base), size_at(a.repo, a.rev))
    for line in found:
        print(line)
    return 1 if found else 0


if __name__ == "__main__":
    sys.exit(main())
