import hashlib
import json
import os
import re
import sys


def stale_pins(pins, root):
    bad = []
    for name, pin in sorted(pins.items()):
        path = os.path.join(root, pin["repo"])
        try:
            with open(path, "rb") as handle:
                data = handle.read()
        except OSError:
            bad.append(f"{name}: {pin['repo']} is missing")
            continue
        if (hashlib.sha256(data).hexdigest(), len(data)) != (pin["sha256"], pin["size"]):
            bad.append(f"{name}: {pin['repo']} is not the pinned build")
    return bad


def main(lib_path, root):
    with open(lib_path, encoding="utf-8") as handle:
        match = re.search(r"^INSPIRE_NOTEBOOK_ASSETS = (\{.*\})$", handle.read(), re.M)
    bad = stale_pins(json.loads(match.group(1)), root) if match else ["no INSPIRE_NOTEBOOK_ASSETS line"]
    print("\n".join(bad) or "OK")
    return 1 if bad else 0


if __name__ == "__main__":
    sys.exit(main(sys.argv[1], sys.argv[2]))
