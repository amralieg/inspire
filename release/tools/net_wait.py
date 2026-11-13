import datetime
import json
import os
import sys
import time

sys.path.insert(0, os.path.dirname(os.path.abspath(__file__)))
import net_watch

STALE_AFTER = 90
REPORT_EVERY = 300
STEADY_FOR = 60


def current(names):
    try:
        with open(net_watch.STATE) as f:
            state = json.load(f)
        checked = datetime.datetime.strptime(state["checked"], "%Y-%m-%dT%H:%M:%SZ").replace(tzinfo=datetime.timezone.utc)
        if (datetime.datetime.now(datetime.timezone.utc) - checked).total_seconds() <= STALE_AFTER:
            return all(state[n]["up"] for n in names)
    except (OSError, ValueError, KeyError):
        pass
    urls = net_watch.targets()
    return all(net_watch.reachable(urls[n]) for n in names)


def main():
    names = sys.argv[1:] or ["workspace", "github"]
    started = time.time()
    last_report = 0.0
    up_since = None
    while True:
        if current(names):
            up_since = up_since or time.time()
            if time.time() - up_since >= STEADY_FOR or time.time() - started < 1:
                if time.time() - started >= 1:
                    print(f"{net_watch.now()} connection back for {', '.join(names)} after {int(time.time() - started)} s")
                return 0
        else:
            up_since = None
            if time.time() - last_report >= REPORT_EVERY:
                print(f"{net_watch.now()} waiting for {', '.join(names)}, {int(time.time() - started)} s so far")
                last_report = time.time()
        time.sleep(10)


if __name__ == "__main__":
    sys.exit(main())
