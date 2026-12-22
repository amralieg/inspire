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
