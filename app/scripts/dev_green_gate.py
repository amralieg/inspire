import json
import os
import subprocess
import sys

REQUIRED = ("py", "backend", "shell", "frontend")


def reds(results):
    return sorted(name for name, code in results.items() if code != 0)


def git(repo, *args):
    return subprocess.run(["git", "-C", repo] + list(args), stdout=subprocess.PIPE, text=True, check=True).stdout.strip()


def default_path(repo="."):
    path = git(repo, "rev-parse", "--git-path", "dev_green_results.json")
    return path if os.path.isabs(path) else os.path.join(os.path.abspath(repo), path)


def write_results(path, sha, suites, runs):
    with open(path, "w", encoding="utf-8") as f:
        json.dump({"sha": sha, "suites": suites, "runs": runs}, f, sort_keys=True)


def problems(data, sha):
    if not isinstance(data, dict) or not isinstance(data.get("suites"), dict):
        return ["results file has no sha and suites: run `python3 scripts/serverless_ci.py gate` on the merge commit"]
    out = []
    if data.get("sha") != sha:
        out.append("results are for %s, not %s" % (str(data.get("sha"))[:8], sha[:8]))
    out += ["suite %s has no results" % s for s in REQUIRED if s not in data["suites"]]
    out += ["suite %s has no run ids" % s for s in REQUIRED if not (data.get("runs") or {}).get(s)]
    bad = reds(data["suites"])
    return out + (["dev red: " + ", ".join(bad)] if bad else [])


def main(argv):
    repo = argv[2] if len(argv) > 2 else "."
    sha = git(repo, "rev-parse", "HEAD")
    path = argv[1] if len(argv) > 1 and argv[1] else default_path(repo)
    if not os.path.exists(path):
        print("dev green unproven: %s missing, run `python3 scripts/serverless_ci.py gate` on %s" % (path, sha[:8]))
        return 1
    found = problems(json.load(open(path, encoding="utf-8")), sha)
    print("; ".join(found) if found else "dev green")
    return 1 if found else 0


if __name__ == "__main__":
    sys.exit(main(sys.argv))
