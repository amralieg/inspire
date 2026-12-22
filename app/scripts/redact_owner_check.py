import json, os, sys

NAME = "INSPIRE_REDACTED_VALUE"
OWNERS = ("inspire_lib.py", "shell_redact.py")
SKIP = ("node_modules", "dist", "demos", "tests", "test", ".git")


def cell_offenders(notebook):
    out = []
    for i, cell in enumerate(notebook.get("cells", [])):
        src = "".join(cell.get("source", []))
        if NAME in src and "inspire_is_redacted" not in src:
            out.append(i)
    return out


def scan(root):
    bad = []
    for d, dirs, files in os.walk(root):
        dirs[:] = [x for x in dirs if x not in SKIP]
        for f in files:
            p = os.path.join(d, f)
            if f.endswith(".py") and f not in OWNERS:
                if NAME in open(p, errors="ignore").read():
                    bad.append(p)
            elif f.endswith(".ipynb"):
                for i in cell_offenders(json.load(open(p))):
                    bad.append(f"{p}#cell{i}")
    return sorted(bad)


def main(argv):
    bad = scan(argv[1])
    for b in bad:
        print(f"{b}: references {NAME} outside the redaction owner")
    return 1 if bad else 0


if __name__ == "__main__":
    sys.exit(main(sys.argv))
