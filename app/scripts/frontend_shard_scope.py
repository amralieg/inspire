import io
import json
import os
import pathlib
import posixpath
import re
import subprocess
import sys
import tarfile

sys.path.insert(0, os.path.dirname(os.path.abspath(__file__)))
from serverless_ci_runner import DURATIONS_PATH, balanced_shard, select_paths, suite_shard_count  # noqa: E402

SOURCE = re.compile(r"\.(?:mjs|js|jsx|ts|tsx|json|css)$")
IMPORT = re.compile(r"""(?:from|import|require)\s*\(?\s*['"](\.[^'"]+)['"]""")
GREEN = re.compile(r"\b(?:PASS|PASSED|green|SUCCESS)\b", re.I)
RUN_ID = re.compile(r"\b\d{9,}\b")


def _git(repo, *args):
    p = subprocess.run(["git", "-C", repo] + list(args), stdout=subprocess.PIPE, stderr=subprocess.PIPE, check=True)
    return p.stdout


def _tree(repo, rev):
    return _git(repo, "ls-tree", "-r", "--name-only", rev).decode().splitlines()


def _texts(repo, rev):
    out = {}
    with tarfile.open(fileobj=io.BytesIO(_git(repo, "archive", rev, "app/frontend", "app/backend")), mode="r:") as tar:
        for m in tar:
            if m.isfile() and SOURCE.search(m.name) and "node_modules" not in m.name and "/dist/" not in m.name:
                out[m.name] = tar.extractfile(m).read().decode("utf-8", "replace")
    return out


def _resolve(importer, spec, known):
    base = posixpath.normpath(posixpath.join(posixpath.dirname(importer), spec))
    for cand in [base] + [base + e for e in (".mjs", ".js", ".jsx", ".ts", ".tsx", ".json")] + [base + "/index" + e for e in (".mjs", ".js", ".jsx")]:
        if cand in known:
            return cand
    return None


def _mentions(changed):
    pats = []
    for c in changed:
        stem = posixpath.basename(c).split(".")[0]
        if stem in ("index", "package", "package-lock"):
            pats.append(re.compile(re.escape(posixpath.dirname(c).split("/")[-1] + "/" + stem) + r"\b"))
        else:
            pats.append(re.compile(r"(?<![\w.])" + re.escape(stem) + r"(?![\w])"))
    return pats


def affected_tests(texts, changed, tests):
    pats = _mentions(changed)
    hit = set(c for c in changed if c in texts) | set(changed)
    for path, text in texts.items():
        if path not in hit and any(p.search(text) for p in pats):
            hit.add(path)
    edges = {p: {r for s in IMPORT.findall(t) for r in [_resolve(p, s, texts)] if r} for p, t in texts.items()}
    grew = True
    while grew:
        grew = False
        for p, deps in edges.items():
            if p not in hit and deps & hit:
                hit.add(p)
                grew = True
    return sorted(t for t in tests if t in hit)


def frontend_shards(repo, base, head, durations=None):
    """The frontend shards k/n whose test files import or mention any file changed between base and head, split exactly as serverless_ci.py splits them at head."""
    changed = [c for c in _git(repo, "diff", "--name-only", base, head).decode().splitlines() if "/dist/" not in c]
    paths = _tree(repo, head)
    tests = select_paths(paths, "frontend", "")
    if durations is None:
        try:
            durations = {k: float(v) for k, v in json.loads(_git(repo, "show", "%s:%s" % (head, DURATIONS_PATH))).items()}
        except (subprocess.CalledProcessError, ValueError, TypeError):
            durations = {}
    n = suite_shard_count("frontend", tests, durations)
    hit = set(affected_tests(_texts(repo, head), changed, tests)) | {c for c in changed if c in tests}
    return ["%d/%d" % (k, n) for k in range(1, n + 1) if hit & set(balanced_shard(tests, k, n, durations))]


def unproven(shards, results_text):
    green = [l for l in (results_text or "").splitlines() if GREEN.search(l) and RUN_ID.search(l)]
    return [s for s in shards if not any(re.search(r"(?<![\d/])" + re.escape(s) + r"(?![\d/])", l) for l in green)]


def main(argv):
    repo, rev, results = argv[1], argv[2], argv[3] if len(argv) > 3 else ""
    shards = frontend_shards(repo, rev + "^1", rev)
    text = pathlib.Path(results).read_text(encoding="utf-8") if results and os.path.exists(results) else ""
    bad = unproven(shards, text)
    print("frontend shards %s: %s" % (",".join(shards) or "none", ("unproven " + ",".join(bad)) if bad else "all proven"))
    return 1 if bad else 0


if __name__ == "__main__":
    sys.exit(main(sys.argv))
