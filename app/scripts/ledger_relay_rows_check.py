import re
import sys

RELAY_ASK = re.compile(
    r"^(?:builder report\b|relays?:|refill\b|heartbeat\b|status:|session-rollover:|\(?governor \d+\b|c\d+ (?:go ack|to c\d+\b)|\(\d\) \w+\d+ |walk\w*\d\w*[: ]|\(\w+ evidence\)|(?:not )?urgent$|important$|log the .{0,80} as an issue|go from\b|governor strike\b|selfwake\b|req-\d+ r\d+ is in walk|grant done\b|empty amr-asks|sweep the queue\b)",
    re.I,
)
ROW = re.compile(r"^\| (REQ|D)-\S+ \| ")


def relay_rows(ledger_text):
    bad = []
    for number, line in enumerate(ledger_text.splitlines(), 1):
        if not ROW.match(line):
            continue
        cells = line[2:-2].split(" | ")
        if len(cells) > 2 and RELAY_ASK.search(cells[2].strip()):
            bad.append((number, cells[0]))
    return bad


def main(argv):
    path = argv[1] if len(argv) > 1 else "docs/requirements/ledger.md"
    with open(path, encoding="utf-8") as handle:
        bad = relay_rows(handle.read())
    for number, req in bad:
        print(f"{path}:{number}: {req} is a builder or relay status report, not an ask")
    return 1 if bad else 0


if __name__ == "__main__":
    sys.exit(main(sys.argv))
