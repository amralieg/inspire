import re
import sys

CLASSES = {"CODED", "BLOCKED-RUN", "BLOCKED-AMR"}
SHA = re.compile(r"^[0-9a-f]{7,40}$")
FILE_LINE = re.compile(r"^[\w./-]+:\d+$")
AMR_ITEM = re.compile(r"amr-asks\s*(item\s*)?#?\d+", re.I)


def check_line(fields):
    if len(fields) != 5:
        return "needs 5 tab-separated fields"
    row, cls, sha, file_line, reason = (f.strip() for f in fields)
    if cls not in CLASSES:
        return f"class {cls or 'empty'} is not one of {sorted(CLASSES)}"
    if not FILE_LINE.match(file_line):
        return "no repo-relative file:line"
    if cls == "CODED" and not SHA.match(sha):
        return "CODED needs a commit SHA"
    if cls == "BLOCKED-AMR" and not AMR_ITEM.search(reason):
        return "BLOCKED-AMR needs an amr-asks item number"
    if cls == "BLOCKED-RUN" and len(reason.split()) < 4:
        return "BLOCKED-RUN needs the reason no code change can satisfy the row"
    return ""


def check(tsv_text, rows):
    by_row = {}
    for raw in tsv_text.splitlines():
        fields = raw.split("\t")
        if fields and fields[0].strip():
            by_row[fields[0].strip()] = fields
    problems = []
    for row in rows:
        if row not in by_row:
            problems.append(f"{row}: no evidence line")
            continue
        why = check_line(by_row[row])
        if why:
            problems.append(f"{row}: {why}")
    return problems


def main(argv):
    problems = check(open(argv[0], encoding="utf-8").read(), argv[1:])
    for p in problems:
        print(p)
    return 1 if problems else 0


if __name__ == "__main__":
    sys.exit(main(sys.argv[1:]))
