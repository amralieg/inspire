import sys

sys.path.insert(0, __file__.rsplit("/", 1)[0])
from ledger_row_check import row_states  # noqa: E402


def new_done(before_text, after_text, minimum=1):
    before, after = row_states(before_text), row_states(after_text)
    fresh = sorted(r for r, s in after.items() if s == "DONE" and before.get(r) != "DONE")
    return fresh if len(fresh) >= minimum else []


if __name__ == "__main__":
    fresh = new_done(open(sys.argv[1], encoding="utf-8").read(), open(sys.argv[2], encoding="utf-8").read())
    print("\n".join(fresh) or "no new DONE row")
    sys.exit(0 if fresh else 1)
