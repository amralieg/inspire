"""Duration-balanced CI shards: LPT bin-packing by per-file seconds, the median for unknown files.
usage: ci_split.py SECONDS_JSON SHARD(0-based) SHARDS FILE...   prints this shard's files, one per line."""
import json, os, statistics, sys


def split(names, seconds, shards):
    """Return `shards` lists of names; ties break on bin index and name so every shard computes the same split."""
    default = statistics.median(seconds.values())
    sec = lambda n: seconds.get(os.path.basename(n), default)
    bins = [[0.0, i, []] for i in range(shards)]
    for name in sorted(set(names), key=lambda n: (-sec(n), n)):
        low = min(bins, key=lambda b: (b[0], b[1]))
        low[0] += sec(name)
        low[2].append(name)
    return [(b[0], sorted(b[2])) for b in bins]


if __name__ == "__main__":
    path, shard, shards, *names = sys.argv[1:]
    total, mine = split(names, json.load(open(path)), int(shards))[int(shard)]
    print(f"shard {shard}: {len(mine)} of {len(names)} files, {total:.0f} s measured", file=sys.stderr)
    print("\n".join(mine))
