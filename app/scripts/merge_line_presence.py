import subprocess
import sys


def missing_lines(lane_added, merged_text):
    present = {line.strip() for line in merged_text.splitlines()}
    return [line for line in lane_added if line.strip() and line.strip() not in present]


def added_lines(base, lane, path):
    diff = subprocess.run(["git", "diff", "-U0", f"{base}...{lane}", "--", path], capture_output=True, text=True, check=True).stdout
    return [line[1:] for line in diff.splitlines() if line.startswith("+") and not line.startswith("+++")]


if __name__ == "__main__":
    base, lane, path = sys.argv[1:4]
    gone = missing_lines(added_lines(base, lane, path), open(path, encoding="utf-8").read())
    print("\n".join(gone) or "OK")
    sys.exit(1 if gone else 0)
