import re
import sys

ROW = re.compile(r"^\|\s*(REQ-[\w-]+)\s*\|(.*)\|\s*$")
DUP = re.compile(r"duplicate of (REQ-\d+)", re.I)


def parse_rows(text):
    rows = {}
    for line in text.splitlines():
        m = ROW.match(line)
        if m:
            cells = [c.strip() for c in m.group(2).split("|")]
            rows[m.group(1)] = {"state": next((c for c in cells if c in STATES), ""), "text": m.group(2)}
    return rows


STATES = {"OPEN", "BUILDING", "LOCAL", "DEV", "DONE", "BLOCKED", "OUT", "SUPERSEDED"}


def duplicate_violations(rows):
    out = []
    for rid, row in sorted(rows.items()):
        m = DUP.search(row["text"])
        if row["state"] == "DONE" and m and rows.get(m.group(1), {}).get("state") != "DONE":
            out.append(f"{rid}: DONE as duplicate of {m.group(1)} which is not DONE")
    return out


def walk_viewport_violations(rows):
    out = []
    for rid, row in sorted(rows.items()):
        text = row["text"]
        if row["state"] == "DONE" and re.search(r"live walk", text, re.I) and not ("1440x900" in text and "1280x800" in text):
            out.append(f"{rid}: live walk without both viewports 1440x900 and 1280x800")
    return out


def bare_done_violations(rows):
    out = []
    for rid, row in sorted(rows.items()):
        cells = [c.strip() for c in row["text"].split("|")]
        if row["state"] == "DONE" and not re.search(r"[0-9a-f]{7,40}|walk|test|duplicate|superseded", row["text"], re.I) and "Done" in cells:
            out.append(f"{rid}: DONE with no SHA, test or walk")
    return out


if __name__ == "__main__":
    found = duplicate_violations(parse_rows(open(sys.argv[1]).read()))
    print("\n".join(found))
    sys.exit(1 if found else 0)
