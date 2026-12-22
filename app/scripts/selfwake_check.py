import re
import sys

KV = re.compile(r"(\w+)=(\S*)")


def parse(text):
    sweeps = []
    for n, line in enumerate(text.splitlines(), 1):
        m = re.match(r"\s*sweep\s+(\d\d):(\d\d)Z\b(.*)$", line)
        if m:
            sweeps.append((n, int(m.group(1)) * 60 + int(m.group(2)), dict(KV.findall(m.group(3)))))
    return sweeps


def violations(text, now=None):
    found = []
    sweeps = parse(text)
    for n, at, f in sweeps:
        if f.get("scouts") != "1":
            found.append((n, f"sweep uses {f.get('scouts', 'no')} scouts, needs exactly one"))
        acted = set(filter(None, f.get("acted", "").split(",")))
        for b in filter(None, f.get("done", "").split(",")):
            if b not in acted:
                found.append((n, f"DONE builder {b} not acted on"))
        for b in filter(None, f.get("blocked", "").split(",")):
            if b not in acted:
                found.append((n, f"BLOCKED builder {b} not acted on"))
        for b in filter(None, f.get("stalled", "").split(",")):
            if b not in acted:
                found.append((n, f"stalled builder {b} not acted on"))
        if f.get("model") != "haiku":
            found.append((n, f"sweep model {f.get('model', 'none')}, needs haiku"))
        if f.get("paused") != "no":
            found.append((n, "sweep paused or stopped work"))
    for (_, a, _), (n, b, _) in zip(sweeps, sweeps[1:]):
        if b - a > 10:
            found.append((n, f"{b - a} min since the previous sweep, limit 10"))
    if now and sweeps:
        h, m = now.rstrip("Z").split(":")
        if int(h) * 60 + int(m) - sweeps[-1][1] > 10:
            found.append((sweeps[-1][0], f"latest sweep is over 10 min before {now}"))
    return found


def main(argv):
    bad = 0
    now = None
    if "--now" in argv:
        i = argv.index("--now")
        now = argv[i + 1]
        argv = argv[:i] + argv[i + 2:]
    for path in argv:
        with open(path) as fh:
            for n, msg in violations(fh.read(), now):
                print(f"{path}:{n}: {msg}")
                bad = 1
    return bad


if __name__ == "__main__":
    sys.exit(main(sys.argv[1:]))
