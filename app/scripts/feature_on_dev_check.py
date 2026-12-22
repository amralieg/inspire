import sys


CAP = 14


def not_on_dev(data):
    out = [f"{f['id']}: verified {f['sha']} not on dev" for f in data["done"] if f["sha"] not in set(data["dev_shas"])]
    free = CAP - data["live_builders"]
    if free > 0:
        out.append(f"{free} of {CAP} slots not refilled")
    return out


if __name__ == "__main__":
    import json
    bad = not_on_dev(json.load(open(sys.argv[1], encoding="utf-8")))
    print("\n".join(bad) or "OK")
    sys.exit(1 if bad else 0)
