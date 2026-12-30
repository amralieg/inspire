import sys


def unproven(merges, remote_shas, deadline):
    bad = []
    for m in merges:
        if m["sha"] not in remote_shas:
            bad.append(f"{m['branch']}: sha {m['sha']} not on the remote")
        elif m["at"] > deadline:
            bad.append(f"{m['branch']}: merged after {deadline}")
    return bad


def missing_branches(required, merges):
    done = {m["branch"] for m in merges}
    return [f"{b}: not merged" for b in required if b not in done]


def violations(data):
    return missing_branches(data["required"], data["merges"]) + unproven(data["merges"], set(data["remote_shas"]), data["deadline"])


if __name__ == "__main__":
    import json
    bad = violations(json.load(open(sys.argv[1], encoding="utf-8")))
    print("\n".join(bad) or "OK")
    sys.exit(1 if bad else 0)
