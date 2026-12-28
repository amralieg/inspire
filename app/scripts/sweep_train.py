#!/usr/bin/env python3
import argparse, collections, concurrent.futures as cf, json, os, re, subprocess, sys

LEDGER = "app/docs/requirements/ledger.md"
CLOSED = {"DONE", "SUPERSEDED", "CODED"}
SEVS = ["Critical", "High", "Medium", "Low", "Very Low"]
SHA = re.compile(r"\b[0-9a-f]{7,40}\b")
TEST = re.compile(r"[\w./-]*(?:test_[\w-]+\.py|[\w-]+\.test\.m?js)")
COLS = 11
STATE, EVID, KIND, SEV = 3, 5, 9, 10


def git(root, *args, inp=None):
    return subprocess.run(["git", "-C", root, *args], input=inp, capture_output=True, text=True).stdout


def split_row(line):
    return [c.strip() for c in line.strip().strip("|").split(" | ")]


def join_row(cells):
    return "| " + " | ".join(cells) + " |"


def read_rows(path):
    rows = []
    for i, line in enumerate(open(path, encoding="utf-8").read().split("\n")):
        if re.match(r"\| [A-Za-z][\w-]* \|", line):
            cells = split_row(line)
            if len(cells) == COLS and cells[0] != "REQ":
                rows.append((i, cells))
    return rows


def is_open(cells):
    first = re.split(r"[\s(]", cells[STATE], 1)[0].upper()
    return first not in CLOSED


def bucket(cells):
    kind, sev = cells[KIND], cells[SEV]
    if kind == "feature":
        return "feature"
    if kind == "issue" and sev in SEVS:
        return sev
    return "other-" + (kind or "unknown") + ("" if sev in ("-", "") else "-" + sev)


def resolve(root, tokens):
    out = {}
    if not tokens:
        return out
    res = git(root, "cat-file", "--batch-check", inp="\n".join(tokens) + "\n").split("\n")
    for tok, line in zip(tokens, res):
        parts = line.split()
        if len(parts) == 3 and parts[1] == "commit":
            out[tok] = parts[0]
    return out


def req_pattern(req):
    d = re.sub(r"\D", "", req)
    if not d or not req.upper().startswith("REQ"):
        return re.compile(r"(?!)")
    n = int(d)
    return re.compile(r"req[-_ ]?0*%d(?!\d)" % n, re.I)


def classify(root, ref, ledger, reqmap):
    rows = read_rows(os.path.join(root, ledger))
    train = set(git(root, "rev-list", ref).split())
    tree = set(git(root, "ls-tree", "-r", "--name-only", ref).split("\n"))
    base = {os.path.basename(p): p for p in sorted(tree, reverse=True)}
    remote = {l.split()[0]: None for l in git(root, "for-each-ref", "--format=%(refname:short)", "refs/remotes/origin").split("\n") if l.strip()}
    tokens = set()
    for _, c in rows:
        if is_open(c):
            tokens.update(SHA.findall(c[EVID] + " " + c[4]))
    for v in reqmap.values():
        tokens.update(v.get("rc2", []))
    full = resolve(root, sorted(tokens))
    off_train = {}
    result = {}
    for i, c in rows:
        if not is_open(c):
            continue
        req = c[0]
        m = reqmap.get(req, {})
        shas = set(m.get("rc2", [])) | set(SHA.findall(c[EVID] + " " + c[4]))
        fulls = sorted({full[s] for s in shas if s in full})
        on_train = [s for s in fulls if s in train]
        tests = []
        for t in dict.fromkeys(TEST.findall(c[EVID])):
            p = t if t in tree else base.get(os.path.basename(t))
            if p:
                tests.append(p)
        pat = req_pattern(req)
        cited_ok = [p for p in tests if pat.search(p) or pat.search(git(root, "show", "%s:%s" % (ref, p)))]
        if on_train or cited_ok:
            cls, branch = "CODE-ON-TRAIN", ""
        else:
            br = ""
            for s in fulls:
                if s not in off_train:
                    cont = [b.split("/", 1)[1] for b in git(root, "branch", "-r", "--contains", s).split() if "/" in b and b != "origin/HEAD" and not b.endswith("/c164") and "->" not in b]
                    off_train[s] = sorted(cont)
                if off_train[s]:
                    br = off_train[s][0]
                    break
            if not br:
                for b in m.get("branches", []):
                    if "origin/" + b in remote:
                        br = b
                        break
            cls, branch = ("CODE-ON-BRANCH", br) if br else ("NO-CODE", "")
        result[i] = {"req": req, "i": i, "cells": c, "cls": cls, "branch": branch, "tests": tests, "train_sha": (on_train or [""])[0]}
    return result


def test_line(root, ref, path, req):
    text = git(root, "show", "%s:%s" % (ref, path)).split("\n")
    pat = req_pattern(req)
    for n, l in enumerate(text, 1):
        if pat.search(l) and re.search(r"def test|\bit\(|\btest\(", l):
            return n
    for n, l in enumerate(text, 1):
        if re.search(r"def test_", l):
            return n
    return 1


def run_test(root, path, timeout):
    if not path.endswith(".py"):
        return None
    try:
        r = subprocess.run([sys.executable, "-m", "pytest", "-q", "-x", "-p", "no:cacheprovider", path], cwd=root, capture_output=True, timeout=timeout)
        return r.returncode == 0
    except subprocess.TimeoutExpired:
        return False


def sweep(root, ref, ledger, reqmap_path, write, timeout, jobs):
    reqmap = json.load(open(reqmap_path)) if reqmap_path and os.path.exists(reqmap_path) else {}
    res = classify(root, ref, ledger, reqmap)
    head = git(root, "rev-parse", "--short=10", ref).strip()
    coded = {}
    if write:
        files = sorted({p for r in res.values() if r["cls"] == "CODE-ON-TRAIN" for p in r["tests"]})
        with cf.ThreadPoolExecutor(jobs) as ex:
            ok = dict(zip(files, ex.map(lambda p: run_test(root, p, timeout), files)))
        for key, r in res.items():
            req = r["req"]
            if r["cls"] != "CODE-ON-TRAIN":
                continue
            good = [p for p in r["tests"] if ok.get(p)]
            if good:
                coded[key] = "%s:%d @ %s" % (good[0], test_line(root, ref, good[0], req), head)
        path = os.path.join(root, ledger)
        lines = open(path, encoding="utf-8").read().split("\n")
        for key, ev in coded.items():
            r = res[key]
            cells = list(r["cells"])
            cells[STATE] = "CODED"
            cells[EVID] = ev + (" / " + cells[EVID] if cells[EVID] else "")
            lines[r["i"]] = join_row(cells)
        open(path, "w", encoding="utf-8").write("\n".join(lines))
    return res, coded


def table(res, coded):
    cnt = collections.defaultdict(collections.Counter)
    for key, r in res.items():
        b = bucket(r["cells"])
        cnt[b]["OPEN"] += 1
        cnt[b][r["cls"]] += 1
        if key in coded:
            cnt[b]["CODED"] += 1
    order = ["feature"] + SEVS + sorted(k for k in cnt if k.startswith("other-"))
    out = []
    for b in order:
        c = cnt[b]
        out.append("%s | %d | %d | %d | %d | %d" % (b, c["OPEN"], c["CODE-ON-TRAIN"], c["CODE-ON-BRANCH"], c["NO-CODE"], c["CODED"]))
    tot = collections.Counter()
    for c in cnt.values():
        tot.update(c)
    out.append("TOTAL | %d | %d | %d | %d | %d" % (tot["OPEN"], tot["CODE-ON-TRAIN"], tot["CODE-ON-BRANCH"], tot["NO-CODE"], tot["CODED"]))
    seen = set()
    for r in sorted(res.values(), key=lambda x: (int(re.sub(r"\D", "", x["req"]) or 0), x["req"])):
        if r["cls"] == "CODE-ON-BRANCH" and r["req"] not in seen:
            seen.add(r["req"])
            out.append("CODE-ON-BRANCH %s %s" % (r["req"], r["branch"]))
    return out


def main(argv=None):
    ap = argparse.ArgumentParser()
    ap.add_argument("--root", default=os.getcwd())
    ap.add_argument("--ref", default="origin/train/c164")
    ap.add_argument("--ledger", default=LEDGER)
    ap.add_argument("--req-map", default=os.path.expanduser("~/g51/req-map.json"))
    ap.add_argument("--write", action="store_true")
    ap.add_argument("--timeout", type=int, default=60)
    ap.add_argument("--jobs", type=int, default=8)
    ap.add_argument("--out")
    a = ap.parse_args(argv)
    res, coded = sweep(a.root, a.ref, a.ledger, a.req_map, a.write, a.timeout, a.jobs)
    lines = table(res, coded)
    text = "\n".join(lines) + "\n"
    if a.out:
        open(a.out, "w").write(text)
    sys.stdout.write(text)


if __name__ == "__main__":
    main()
