import json
import re
import sys

TRIAGED = ("254", "262", "279", "307", "308", "352", "264", "269")


def prerelease_violations(evidence):
    out = []
    if evidence.get("published") and str(evidence.get("suites", "")).lower() != "green":
        out.append("D-EARLYWALK: pre-release published before the suites were green")
    if evidence.get("published") and str(evidence.get("walk", "")).lower() != "pass":
        out.append("D-EARLYWALK: pre-release published before the early walk passed")
    return out


def beat_violations(text):
    out = []
    if not re.search(r"\bsessions?\b", text, re.I):
        out.append("REQ-0807: the beat does not list sessions")
    if not re.search(r"\bETA\b", text):
        out.append("REQ-0807: the beat has no ETA line")
    return out


def triage_violations(ledger_text):
    out = []
    for rid in TRIAGED:
        m = re.search(rf"^\| REQ-{rid} \|(?:[^|]*\|){{2}}\s*([A-Z]+)\s*\|", ledger_text, re.M)
        if m and m.group(1) == "BUILDING":
            out.append(f"D-TRI-1: REQ-{rid} was triaged and is BUILDING again")
    return out


def gap_violations(ledger_text):
    out = []
    for m in re.finditer(r"^\| ((?:REQ|D)-[\w-]+) \|.*$", ledger_text, re.M):
        row = m.group(0)
        if re.search(r"\bOUT \((?:[\w-]+ )?triage", row) and not re.search(r"Amr decision", row):
            out.append(f"D-GAP-1: {m.group(1)} was set OUT by triage with no Amr decision")
    return out


def main(argv):
    kind, path = argv[1], argv[2]
    body = open(path, encoding="utf-8").read()
    found = {"prerelease": lambda b: prerelease_violations(json.loads(b)), "beat": beat_violations, "ledger": triage_violations, "gap": gap_violations}[kind](body)
    print("\n".join(found))
    return 1 if found else 0


if __name__ == "__main__":
    sys.exit(main(sys.argv))
