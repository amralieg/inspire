#!/usr/bin/env python3
import sys

from ci_status import Unreadable, fetch_jobs, http_get, verdict


def ready_to_land(repo, shas, token=None, get=http_get):
    ready, waiting = [], {}
    for sha in shas:
        try:
            v = verdict(fetch_jobs(repo, sha, token, get))
        except Unreadable as e:
            v = "UNREADABLE (%s)" % e
        if v == "PASS":
            ready.append(sha)
        else:
            waiting[sha] = v
    return ready, waiting


def main(argv):
    if len(argv) < 2:
        print("usage: land_ready.py OWNER/NAME SHA [SHA...]")
        return 2
    ready, waiting = ready_to_land(argv[0], argv[1:])
    print("\n".join(["LAND " + s for s in ready] + ["WAIT %s %s" % kv for kv in waiting.items()]))
    return 0 if ready else 1


if __name__ == "__main__":
    sys.exit(main(sys.argv[1:]))
