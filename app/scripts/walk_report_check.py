import os
import re
import sys

MODES_FILE = os.path.join(os.path.dirname(os.path.abspath(__file__)), "..", "agent", "agent", "app_shell", "web", "src", "modes.js")


def mode_ids(text):
    block = re.search(r"export const MODES = Object\.freeze\(\{(.*?)\n\}\);", text, re.S)
    return re.findall(r"id: '([\w-]+)'", block.group(1)) if block else []


def missing_modes(modes, report):
    out = []
    for mode in modes:
        section = re.search(rf"^#+\s*{re.escape(mode)}\b(.*?)(?=^#+\s|\Z)", report, re.S | re.M | re.I)
        if not section or not re.search(r"!\[[^\]]*\]\([^)]+\.png\)", section.group(1)):
            out.append(mode)
    return out


def main(argv):
    with open(MODES_FILE, encoding="utf-8") as f:
        modes = mode_ids(f.read())
    with open(argv[1], encoding="utf-8") as f:
        gaps = missing_modes(modes, f.read())
    for mode in gaps:
        print(f"{mode}\tno_walk_section_with_screenshot")
    return 1 if gaps or not modes else 0


if __name__ == "__main__":
    sys.exit(main(sys.argv))
