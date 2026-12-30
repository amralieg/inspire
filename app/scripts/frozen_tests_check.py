import hashlib
import re
import sys
from pathlib import Path

ROOT = Path(__file__).resolve().parents[2]
FROZEN = "app/tests/acceptance/FROZEN.sha256"
SKIP = re.compile(r"\.(skip|only|todo)\s*\(|\b(skip|only|todo)\s*:\s*(?!false)|\bskip(if)?\s*\(|mark\.skip|xfail|pytest\.skip|unittest\.skip|\bit\.only|\bdescribe\.only")
TIMEOUT = re.compile(r"(?<![A-Za-z])-{0,2}timeout(?:_?ms|_?s|Ms|Seconds)?\s*[:=]?\s*\(?\s*([0-9][0-9_]*(?:\.[0-9]+)?)", re.I)
TOLERANCE = re.compile(r"\b(?:tol|tolerance|rel|abs|atol|rtol|delta|epsilon|eps|slack|margin)\s*[:=]\s*([0-9][0-9_]*(?:\.[0-9]+)?(?:e-?[0-9]+)?)", re.I)


def num(s):
    return float(s.replace("_", ""))


def limits(text):
    t = [num(m) for m in TIMEOUT.findall(text)]
    o = [num(m) for m in TOLERANCE.findall(text)]
    return len(SKIP.findall(text)), max(t, default=0.0), max(o, default=0.0)


def sha(data):
    return hashlib.sha256(data).hexdigest()


def freeze(root, paths):
    lines = []
    for p in sorted(set(paths)):
        data = (root / p).read_bytes()
        s, t, o = limits(data.decode("utf-8", "replace"))
        lines.append(f"{sha(data)}  {p}")
        lines.append(f"# limits {p} skip={s} timeout={t:g} tolerance={o:g}")
    (root / FROZEN).write_text("\n".join(lines) + "\n")


def drift(root):
    hashes, recorded, errors = {}, {}, []
    for line in (root / FROZEN).read_text().splitlines():
        if line.startswith("# limits "):
            p, *kv = line[9:].split(" ")
            recorded[p] = {k: float(v) for k, v in (x.split("=") for x in kv)}
        elif line.strip():
            h, p = line.split("  ", 1)
            hashes[p] = h
    for p, h in hashes.items():
        f = root / p
        if not f.is_file():
            errors.append(f"{p}: frozen test is missing")
            continue
        data = f.read_bytes()
        if sha(data) != h:
            errors.append(f"{p}: hash changed")
        s, t, o = limits(data.decode("utf-8", "replace"))
        r = recorded.get(p, {"skip": 0, "timeout": 0, "tolerance": 0})
        if s > r["skip"]:
            errors.append(f"{p}: gained a skip, xfail, only or todo ({s} > {r['skip']:g})")
        if t > r["timeout"]:
            errors.append(f"{p}: timeout raised ({t:g} > {r['timeout']:g})")
        if o > r["tolerance"]:
            errors.append(f"{p}: tolerance raised ({o:g} > {r['tolerance']:g})")
    return errors


def main(argv):
    root = ROOT
    if argv[:1] == ["--root"]:
        root, argv = Path(argv[1]).resolve(), argv[2:]
    if argv[:1] == ["--freeze"]:
        freeze(root, argv[1:])
        return 0
    errors = drift(root)
    for e in errors:
        print(f"FROZEN-TEST FAIL {e}")
    if not errors:
        print("frozen tests: all hashes and limits unchanged")
    return 1 if errors else 0


if __name__ == "__main__":
    sys.exit(main(sys.argv[1:]))
