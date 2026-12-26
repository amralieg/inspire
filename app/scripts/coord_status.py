#!/usr/bin/env python3
import json
import sys


def route_walk_cmds(session, row, state, viewports=("desktop", "laptop")):
    if state != "Finished":
        return []
    return [f"node route_walk.mjs --session {session} {row} --viewport {v}" for v in viewports]


def main(argv=None):
    args = argv if argv is not None else sys.argv[1:]
    data = json.load(open(args[0])) if args else json.load(sys.stdin)
    cmds = route_walk_cmds(data["session"], data["row"], data["state"])
    print("\n".join(cmds))
    return 0 if cmds else 1


if __name__ == "__main__":
    sys.exit(main())
