import re
import sys

REF = re.compile(r"\bREQ-[A-Z]\d+-\d+\b")
ROW = re.compile(r"^\|\s*(REQ-[A-Za-z0-9-]+)\s*\|", re.M)


def unrowed(ledger_text: str, texts: dict) -> dict:
    rows = set(ROW.findall(ledger_text))
    found = {}
    for name, text in texts.items():
        ids = sorted(set(REF.findall(text)) - rows)
        if ids:
            found[name] = ids
    return found


def main(argv) -> int:
    with open(argv[1], encoding="utf-8") as f:
        ledger = f.read()
    texts = {}
    for path in argv[2:]:
        with open(path, encoding="utf-8", errors="replace") as f:
            texts[path] = f.read()
    found = unrowed(ledger, texts)
    for name, ids in found.items():
        print(f"{name}: no ledger row for {', '.join(ids)}")
    return 1 if found else 0


if __name__ == "__main__":
    sys.exit(main(sys.argv))
