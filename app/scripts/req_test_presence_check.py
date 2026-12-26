import pathlib


def check(spec):
    texts = [p.read_text(encoding="utf-8", errors="ignore") for d in spec["test_dirs"] for p in pathlib.Path(d).rglob("*") if p.is_file()]
    return [f"{r}: no test names it" for r in spec["reqs"] if not any(r in t for t in texts)]


def main(argv):
    import json
    problems = check(json.load(open(argv[0])))
    print("\n".join(problems) or "OK")
    return 1 if problems else 0


if __name__ == "__main__":
    import sys
    sys.exit(main(sys.argv[1:]))
