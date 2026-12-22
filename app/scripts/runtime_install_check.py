import json, re, sys

PATTERN = re.compile(r"(^|\n)\s*(%pip|!pip|%conda)\b|\bpip3?\s+install\b|\bsubprocess\b[^\n]*\bpip\b")


def offenders(notebook):
    out = []
    for i, cell in enumerate(notebook.get("cells", [])):
        if cell.get("cell_type") != "code":
            continue
        src = "".join(cell.get("source", []))
        if PATTERN.search(src):
            out.append(i)
    return out


def main(argv):
    bad = offenders(json.load(open(argv[1])))
    for i in bad:
        print(f"{argv[1]}: cell {i} installs packages at run time")
    return 1 if bad else 0


if __name__ == "__main__":
    sys.exit(main(sys.argv))
