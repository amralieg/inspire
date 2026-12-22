import json
import re
import sys
from datetime import datetime

MAX_GAP_MINUTES = 12


def beats(text):
    return [json.loads(l) for l in text.splitlines() if l.strip()]


def stamp(b):
    return datetime.fromisoformat(b["ts"].replace("Z", "+00:00"))


def beat_without_sha(text):
    return [b["ts"] for b in beats(text) if b.get("kind") == "report" and not re.search(r"\b[0-9a-f]{7,40}\b", b.get("text", ""))]


def due_without_beat(text):
    out = []
    for b in beats(text):
        if b.get("kind") == "due" and not any(x.get("kind") == "report" and x.get("for") == b["id"] and stamp(x) <= stamp(b) for x in beats(text)):
            out.append(b["id"])
    return out


def sweep_without_action(text):
    return ["X" for b in beats(text) if b.get("kind") == "sweep" and re.search(r"DONE|BLOCKED", b.get("text", "")) and not b.get("acted")]


def sweep_gap(text):
    sw = [stamp(b) for b in beats(text) if b.get("kind") == "sweep"]
    return ["X" for a, c in zip(sw, sw[1:]) if (c - a).total_seconds() > MAX_GAP_MINUTES * 60]


def sweep_number_skipped(text):
    n = [b["n"] for b in beats(text) if b.get("kind") == "sweep"]
    return ["X" for a, c in zip(n, n[1:]) if c != a + 1]


def sweep_without_time(text):
    return ["X" for b in beats(text) if b.get("kind") == "sweep" and not b.get("ts")]


def main(argv):
    flags = []
    if len(argv) > 1:
        text = open(argv[1]).read()
        for check in (beat_without_sha, due_without_beat, sweep_without_action, sweep_gap, sweep_number_skipped, sweep_without_time):
            flags += [f"{check.__name__}: {x}" for x in check(text)]
    print("\n".join(flags))
    return 1 if flags else 0


if __name__ == "__main__":
    sys.exit(main(sys.argv))
