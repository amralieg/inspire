import pathlib

OLD = "value at stake"


def check(spec):
    out = []
    for f in spec["files"]:
        for n, line in enumerate(pathlib.Path(f).read_text(encoding="utf-8", errors="ignore").splitlines(), 1):
            if OLD in line.lower():
                out.append(f"{f}:{n}: old phrase left")
    return out


def main(argv):
    import json
    problems = check(json.load(open(argv[0])))
    print("\n".join(problems) or "OK")
    return 1 if problems else 0


if __name__ == "__main__":
    import sys
    sys.exit(main(sys.argv[1:]))
