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
