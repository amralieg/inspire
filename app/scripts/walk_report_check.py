import os
import re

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


def violations(report):
    modes = mode_ids(open(MODES_FILE, encoding="utf-8").read())
    return [f"{m}: no_walk_section_with_screenshot" for m in missing_modes(modes, report)] + ([] if modes else ["modes.js lists no modes"])
