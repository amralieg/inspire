import base64
import glob
import os
import re
import subprocess
import sys

LEAK = re.compile(r"databricks\.com|azuredatabricks|@databricks|amr\.ali|1792812930|1792746925|0ece1cdc|npm-proxy|artifactory|2c092a21|"
                  r"dbc-[0-9a-f]{8}|3642885996758754|amrali_semunity|c701c0d6|c69c19b9|638128028477681|75568038605119|163364877323828|"
                  r"898700280759576|275967019732949|p50o0f|913515870046311|329472651700875|460967468703246|455353987182420|"
                  r"7255309659604207916|2026819886730595611|455833146821048|\bmy-(?:uae|adp|gcp|aws)\b|logfood|semtel_semunity|"
                  r"\bdapi[0-9a-f]{32}\b|\bdose[0-9a-f]{32}\b|\bgh[pousr]_[A-Za-z0-9]{30,}|\bgithub_pat_[A-Za-z0-9_]{40,}|\bsk-[A-Za-z0-9_-]{20,}|"
                  r"\badb-[0-9]{6,}\.[0-9]+\b|\bdbc-[0-9a-f]{4}|\bEmirates\b|\bEtisalat\b|\bMehdi\b|\bFAB\b|"
                  r"(?<![A-Za-z0-9._%+-])[A-Za-z0-9][A-Za-z0-9._%+-]{0,63}@(?!example\.(?:com|org|net)\b)[A-Za-z0-9-]{1,63}(?:\.[A-Za-z0-9-]{1,63}){0,4}\.[A-Za-z]{2,24}\b|"
                  r"(?<!/Workspace)/Users/[A-Za-z][A-Za-z0-9._-]*(?![A-Za-z0-9._@%+-])|/home/[a-z][a-z0-9._-]*/")
BENIGN = {"https://adb-xxxx.xx.azuredatabricks.net", "Co-authored-by: Isaac <<ISAAC_NOREPLY>>"}
LIMIT = int(os.environ.get("LEAK_SCAN_LIMIT", "8"))
LONG = re.compile(r"(?<![0-9A-Za-z.])[1-9][0-9]{14,18}(?![0-9A-Za-z])")


def synthetic(num):
    return len(set(num)) <= 4 or "123456789" in num or num in {"9007199254740992", "9007199254740993"}


def git(repo, *args, ok=(0,)):
    done = subprocess.run(["git", "-C", repo, *args], capture_output=True, text=True)
    if done.returncode not in ok:
        print(f"leak_scan: git {' '.join(args[:2])} failed in {repo}: {(done.stderr or done.stdout).strip()[:300]}")
        sys.exit(2)
    return done.stdout


def new_long_numbers(repo, base, added):
    seen = set(git(repo, "grep", "-h", "-I", "-o", "-E", "[1-9][0-9]{14,18}", base, "--", ".",
                   ":(exclude)app/backend/notebook_bundle.js", ok=(0, 1)).split())
    found = sorted({m.group(0) for m in LONG.finditer(added)} - seen)
    flagged = [n for n in found if not synthetic(n)]
    print(f"{repo} new non-synthetic 15-19 digit numbers: {len(flagged)}")
    for n in flagged[:LIMIT]:
        at = added.find(n)
        print("   ", added[max(0, at - 60):at + len(n) + 40].replace("\n", " "))
    return len(flagged)


def hits(label, text):
    found = []
    for m in LEAK.finditer(text):
        line = text[max(0, m.start() - 60):m.end() + 60].replace("\n", " ")
        if not any(b in line for b in BENIGN):
            found.append(line)
    print(f"{label}: {len(found)} hit(s)")
    for line in found[:LIMIT]:
        print("   ", line)
    return len(found)


total = 0
if len(sys.argv) % 2 == 0:
    print("usage: leak_scan.py <repo> <base> [<repo> <base> ...]")
    sys.exit(2)
lanes = list(zip(sys.argv[1::2], sys.argv[2::2]))
for repo, base in lanes or (("/tmp/inspire_implement/wt/integ", "HEAD"), ("/tmp/inspire_implement/wt/wizard", "origin/impl-wizard")):
    git(repo, "rev-parse", "--verify", f"{base}^{{commit}}")
    diff = git(repo, "diff", base, "--", ".", ":(exclude)app/backend/notebook_bundle.js")
    added = "\n".join(l for l in diff.splitlines() if l.startswith("+") and not l.startswith("+++"))
    total += hits(f"{repo} diff vs {base} (added lines)", added)
    total += new_long_numbers(repo, base, added)
    new = [p for p in subprocess.run(["git", "-C", repo, "ls-files", "--others", "--exclude-standard", "--", ".", ":(exclude,glob)**/node_modules",
                                      ":(exclude,glob)**/node_modules/**"], capture_output=True, text=True, check=True).stdout.split()
           if not os.path.islink(f"{repo}/{p}")]
    untracked = "\n".join(open(f"{repo}/{p}", encoding="utf-8", errors="replace").read() for p in new)
    total += hits(f"{repo} untracked files ({len(new)})", untracked)
    total += new_long_numbers(repo, base, untracked)
    log = git(repo, "log", f"{base}..HEAD", "--format=%B")
    total += hits(f"{repo} unpushed commit messages", log)
    nb = f"{repo}/agent/dbx_inspire_ai_agent.ipynb"
    if lanes and os.path.exists(nb):
        total += hits(f"{repo} notebook", open(nb, encoding="utf-8").read())
if lanes:
    sys.exit(1 if total else 0)
bundle = open("/tmp/inspire_implement/wt/wizard/app/backend/notebook_bundle.js").read()
blob = max(re.findall(r"[A-Za-z0-9+/=]{10000,}", bundle), key=len)
total += hits("decoded notebook bundle", base64.b64decode(blob).decode("utf-8", "replace"))
for path in glob.glob("/tmp/inspire_implement/wt/wizard/app/frontend/dist/**/*", recursive=True):
    if path.endswith((".js", ".css", ".html")):
        total += hits(path.rsplit("/", 1)[-1], open(path, encoding="utf-8", errors="replace").read())
total += hits("installer_workspace.py", open("/tmp/inspire_implement/wt/wizard/installer_workspace.py").read())
total += hits("integ notebook", open("/tmp/inspire_implement/wt/integ/agent/dbx_inspire_ai_agent.ipynb").read())
sys.exit(1 if total else 0)
