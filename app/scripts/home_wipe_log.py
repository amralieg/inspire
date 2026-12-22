import json


def record(path, home, cause, actor, now):
    line = json.dumps({"event": "home_wiped", "home": home, "cause": cause or "unknown", "actor": actor or "unknown", "at": now})
    with open(path, "a") as f:
        f.write(line + "\n")
    return line
