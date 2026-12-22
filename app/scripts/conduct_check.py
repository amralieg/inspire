import json, sys

OPUS_CAP_PER_H = 8.0


def opus_over_cap(opus_per_h, cap=OPUS_CAP_PER_H):
    return opus_per_h > cap


def cutoff_missed(posted_at, cutoff):
    return posted_at is None or posted_at > cutoff


def haiku_gap(lookup_batches, scout_batches):
    return [i for i, size in enumerate(lookup_batches) if size >= 3 and i not in scout_batches]


BURN_CAP_PER_H = 16.0


def pause_pick(burn_per_h, builders, cap=BURN_CAP_PER_H):
    if burn_per_h <= cap or not builders:
        return None
    return max(builders, key=builders.get)


def untriaged(failures, triage):
    return [f for f in failures if not (triage.get(f, {}).get("fix") or triage.get(f, {}).get("defect"))]


NOTES_MAX_AGE_MIN = 30


def notes_stale(last_beat_min, now_min, max_age=NOTES_MAX_AGE_MIN):
    return now_min - last_beat_min > max_age


def overrun_open(builders):
    return [b["id"] for b in builders if b["elapsed"] > b["budget"] and not b.get("closed")]


def replacement_without_reuse(pairs):
    return [new for new, old in pairs if not new.get("reuses_install") and old.get("installed")]


def misplaced(placements, load, allowed, limit=2.0):
    if not any(v >= limit for v in load.values()):
        return []
    return [b for b, w in placements.items() if w not in allowed]


def unmerged_done(done, merged):
    return [sha for sha in done if sha not in merged]


def unowned_rows(rows):
    return [r["id"] for r in rows if not r.get("owner")]


import re

RC_ETA_RE = re.compile(r"RC ETA: \S+ / features open \d+/463 / Critical \d+ / High \d+ / basis: .+")


def beat_missing_eta(text):
    return not any(RC_ETA_RE.fullmatch(line.strip()) for line in text.splitlines())



def main(argv=None):
    data = json.load(open((argv or sys.argv[1:])[0]))
    bad = []
    if opus_over_cap(data.get("opus_per_h", 0)):
        bad.append("opus spend over cap")
    if notes_stale(data.get("last_beat_min", 0), data.get("now_min", 0)):
        bad.append("notes beat stale")
    if untriaged(data.get("failures", []), data.get("triage", {})):
        bad.append("failure without fix or defect")
    if haiku_gap(data.get("lookup_batches", []), set(data.get("scout_batches", []))):
        bad.append("lookup batch not sent to scout")
    print("\n".join(bad))
    return 1 if bad else 0


if __name__ == "__main__":
    sys.exit(main())
